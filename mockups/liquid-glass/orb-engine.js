// High-DPI Canvas physical optical glass orb renderer inspired by Wabi & iOS 26 Liquid Glass.
// Features Fresnel rim light, chromatic dispersion fringe, animated bottom caustic refraction,
// optional internal liquid fill meniscus, and smooth pointer-reactive studio softbox highlight.

(function (global) {
  const GG = (global.GuestraGlass = global.GuestraGlass || {});
  const AURAS = GG.AURAS || [];

function getAura(id) {
  return AURAS.find((a) => a.id === id) || AURAS[0];
}

function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

class OpticalOrbInstance {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.lx = 0.34;
    this.ly = 0.24;
    this.tx = 0.34;
    this.ty = 0.24;
    this.phase = Math.random() * Math.PI * 2;
    this.scale = 1;
    this.targetScale = 1;
    this.currentFill = parseFloat(canvas.dataset.fill ?? '0') || 0;
    this.bindEvents();
  }

  bindEvents() {
    const el = this.canvas;
    const updatePointer = (clientX, clientY) => {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const nx = Math.max(0.14, Math.min(0.86, (clientX - r.left) / r.width));
      const ny = Math.max(0.12, Math.min(0.82, (clientY - r.top) / r.height));
      this.tx = nx;
      this.ty = ny;
    };

    el.addEventListener('pointermove', (e) => updatePointer(e.clientX, e.clientY));
    el.addEventListener('pointerenter', () => {
      this.targetScale = 1.03;
    });
    el.addEventListener('pointerleave', () => {
      this.tx = 0.34;
      this.ty = 0.24;
      this.targetScale = 1;
    });
    el.addEventListener('pointerdown', () => {
      this.targetScale = 0.96;
    });
    el.addEventListener('pointerup', () => {
      this.targetScale = 1.02;
    });
  }

  render(now, globalDark) {
    const canvas = this.canvas;
    const rect = canvas.getBoundingClientRect();
    const cssSize = Math.round(rect.width || parseFloat(canvas.dataset.size) || 120);
    if (cssSize <= 0) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const targetPx = Math.round(cssSize * dpr);
    if (canvas.width !== targetPx || canvas.height !== targetPx) {
      canvas.width = targetPx;
      canvas.height = targetPx;
    }

    const ctx = this.ctx;
    const w = canvas.width;
    const h = canvas.height;
    const cx = w / 2;
    const cy = h / 2;
    const r = w * 0.455;

    // Smooth spring interpolation
    this.lx += (this.tx - this.lx) * 0.12;
    this.ly += (this.ty - this.ly) * 0.12;
    this.scale += (this.targetScale - this.scale) * 0.14;

    const targetFill = parseFloat(canvas.dataset.fill ?? '0') || 0;
    this.currentFill += (targetFill - this.currentFill) * 0.08;

    const aura = getAura(canvas.dataset.aura || 'barberry');
    const variant = canvas.dataset.variant || (globalDark ? 'obsidian' : 'obsidian');
    const isCrystal = variant === 'crystal';
    const label = canvas.dataset.label || '';
    const sublabel = canvas.dataset.sublabel || '';

    const t = now * 0.0012 + this.phase;
    const breatheX = Math.sin(t * 0.9) * 0.025;
    const breatheY = Math.cos(t * 0.7) * 0.02;

    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(this.scale, this.scale);
    ctx.translate(-cx, -cy);

    const rgb = hexToRgb(aura.hex);
    const edgeRgb = hexToRgb(aura.causticEdge);

    // 1. Subtle chromatic outer contact aura beneath sphere
    const outerGlow = ctx.createRadialGradient(
      cx,
      cy + r * 0.52,
      r * 0.1,
      cx,
      cy + r * 0.45,
      r * 1.15
    );
    outerGlow.addColorStop(0, `rgba(${rgb.r},${rgb.g},${rgb.b},${isCrystal ? 0.24 : 0.34})`);
    outerGlow.addColorStop(0.55, `rgba(${edgeRgb.r},${edgeRgb.g},${edgeRgb.b},${isCrystal ? 0.08 : 0.12})`);
    outerGlow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = outerGlow;
    ctx.beginPath();
    ctx.arc(cx, cy + r * 0.14, r * 1.15, 0, Math.PI * 2);
    ctx.fill();

    // Clip to sphere interior
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.clip();

    // 2. Base glass body (Wabi Obsidian or Refractive Crystal)
    if (isCrystal) {
      const body = ctx.createRadialGradient(
        cx + (this.lx - 0.5) * r * 0.9,
        cy + (this.ly - 0.5) * r * 0.9,
        r * 0.08,
        cx,
        cy,
        r * 1.1
      );
      body.addColorStop(0, '#FFFFFF');
      body.addColorStop(0.45, '#F0F3FA');
      body.addColorStop(0.82, `rgba(${rgb.r},${rgb.g},${rgb.b},0.22)`);
      body.addColorStop(1, `rgba(${edgeRgb.r},${edgeRgb.g},${edgeRgb.b},0.34)`);
      ctx.fillStyle = body;
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    } else {
      const body = ctx.createRadialGradient(
        cx + (this.lx - 0.5) * r * 0.85,
        cy + (this.ly - 0.5) * r * 0.85,
        r * 0.06,
        cx,
        cy,
        r * 1.05
      );
      body.addColorStop(0, '#2B2D38');
      body.addColorStop(0.35, '#13141B');
      body.addColorStop(0.76, '#08090D');
      body.addColorStop(1, '#040407');
      ctx.fillStyle = body;
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    }

    // 3. Optional internal liquid fill wave (for course/readiness progress)
    if (this.currentFill > 0.01) {
      const fillRatio = Math.max(0.05, Math.min(0.96, this.currentFill / 100));
      const surfaceY = cy + r - fillRatio * (r * 2);

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(cx - r - 4, cy + r + 4);
      const steps = 28;
      for (let i = 0; i <= steps; i++) {
        const px = cx - r + (i / steps) * (r * 2);
        const wave =
          Math.sin((i / steps) * Math.PI * 2.2 + t * 2.1) * (r * 0.042) +
          Math.cos((i / steps) * Math.PI * 3.5 - t * 1.4) * (r * 0.02);
        ctx.lineTo(px, surfaceY + wave);
      }
      ctx.lineTo(cx + r + 4, cy + r + 4);
      ctx.closePath();

      const liqGrad = ctx.createLinearGradient(cx, surfaceY - r * 0.1, cx, cy + r);
      liqGrad.addColorStop(0, `rgba(${rgb.r},${rgb.g},${rgb.b},0.48)`);
      liqGrad.addColorStop(0.45, `rgba(${rgb.r},${rgb.g},${rgb.b},0.26)`);
      liqGrad.addColorStop(1, `rgba(${edgeRgb.r},${edgeRgb.g},${edgeRgb.b},0.16)`);
      ctx.fillStyle = liqGrad;
      ctx.fill();

      // Bright optical meniscus line on the liquid surface
      ctx.strokeStyle = isCrystal ? `rgba(${rgb.r},${rgb.g},${rgb.b},0.55)` : 'rgba(255,255,255,0.45)';
      ctx.lineWidth = Math.max(1.2, r * 0.018);
      ctx.stroke();
      ctx.restore();
    }

    // 4. Signature Wabi bottom luminous caustic pool (refracted light focusing at bottom pole)
    const caustX = cx + (0.5 - this.lx + breatheX) * r * 0.36;
    const caustY = cy + r * 0.66 + breatheY * r * 0.2;

    // Outer chromatic halo ring
    ctx.save();
    ctx.translate(caustX, caustY);
    ctx.scale(1.22, 0.56);
    const halo = ctx.createRadialGradient(0, 0, r * 0.08, 0, 0, r * 0.72);
    halo.addColorStop(0, aura.causticInner);
    halo.addColorStop(0.28, aura.causticMid);
    halo.addColorStop(0.58, `rgba(${edgeRgb.r},${edgeRgb.g},${edgeRgb.b},0.58)`);
    halo.addColorStop(0.84, `rgba(${rgb.r},${rgb.g},${rgb.b},0.12)`);
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
    ctx.fill();

    // Inner dark refractive center (creates the hypnotic Wabi glass lens ring!)
    if (!isCrystal) {
      const innerCore = ctx.createRadialGradient(0, r * 0.04, 0, 0, r * 0.04, r * 0.34);
      innerCore.addColorStop(0, 'rgba(6, 7, 11, 0.88)');
      innerCore.addColorStop(0.65, 'rgba(10, 12, 20, 0.52)');
      innerCore.addColorStop(1, 'rgba(10, 12, 20, 0)');
      ctx.fillStyle = innerCore;
      ctx.beginPath();
      ctx.arc(0, r * 0.04, r * 0.34, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 5. Curved top studio softbox specular reflection (pointer-reactive!)
    const specX = cx + (this.lx - 0.5) * r * 0.88;
    const specY = cy - r * 0.58 + (this.ly - 0.25) * r * 0.4;
    ctx.save();
    ctx.translate(specX, specY);
    ctx.rotate((this.lx - 0.5) * 0.45 - 0.14);
    ctx.scale(1.42, 0.78);
    const spec = ctx.createRadialGradient(0, -r * 0.06, r * 0.02, 0, 0, r * 0.58);
    spec.addColorStop(0, isCrystal ? 'rgba(255,255,255,0.98)' : 'rgba(255,255,255,0.78)');
    spec.addColorStop(0.32, isCrystal ? 'rgba(255,255,255,0.52)' : 'rgba(255,255,255,0.28)');
    spec.addColorStop(0.7, 'rgba(255,255,255,0.05)');
    spec.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = spec;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.58, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Crisp micro specular glint dot
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,0.82)';
    ctx.beginPath();
    ctx.ellipse(
      cx + (this.lx - 0.5) * r * 0.7 - r * 0.18,
      cy - r * 0.62 + (this.ly - 0.25) * r * 0.25,
      r * 0.16,
      r * 0.055,
      -0.38,
      0,
      Math.PI * 2
    );
    ctx.fill();
    ctx.restore();

    // 6. Inner spherical shadow vignette for genuine 3D glass thickness
    const vignette = ctx.createRadialGradient(cx, cy, r * 0.62, cx, cy, r);
    vignette.addColorStop(0, 'rgba(0,0,0,0)');
    vignette.addColorStop(0.84, isCrystal ? 'rgba(18,24,42,0.06)' : 'rgba(0,0,0,0.34)');
    vignette.addColorStop(1, isCrystal ? 'rgba(255,255,255,0.65)' : 'rgba(255,255,255,0.24)');
    ctx.fillStyle = vignette;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

    ctx.restore(); // end sphere clip

    // 7. Chromatic Fresnel rim dispersion (subtle prism edge like Wabi Flutter lens)
    ctx.save();
    ctx.lineWidth = Math.max(1.2, r * 0.022);
    ctx.strokeStyle = `rgba(${rgb.r},${rgb.g},${rgb.b},0.35)`;
    ctx.beginPath();
    ctx.arc(cx - dpr * 0.5, cy + dpr * 0.4, r - ctx.lineWidth * 0.5, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = `rgba(${edgeRgb.r},${edgeRgb.g},${edgeRgb.b},0.32)`;
    ctx.beginPath();
    ctx.arc(cx + dpr * 0.5, cy - dpr * 0.4, r - ctx.lineWidth * 0.5, 0, Math.PI * 2);
    ctx.stroke();

    // Main razor-sharp specular top-left glass rim
    const rimGrad = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
    rimGrad.addColorStop(0, isCrystal ? 'rgba(255,255,255,0.96)' : 'rgba(255,255,255,0.62)');
    rimGrad.addColorStop(0.38, 'rgba(255,255,255,0.12)');
    rimGrad.addColorStop(0.75, `rgba(${rgb.r},${rgb.g},${rgb.b},0.28)`);
    rimGrad.addColorStop(1, 'rgba(255,255,255,0.45)');
    ctx.strokeStyle = rimGrad;
    ctx.lineWidth = Math.max(1.3, r * 0.022);
    ctx.beginPath();
    ctx.arc(cx, cy, r - ctx.lineWidth * 0.4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // 8. Optional centered typography inside orb (like Wabi's "78 %")
    if (label) {
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const fontSize = Math.round(r * (label.length > 4 ? 0.34 : 0.48));
      ctx.font = `600 ${fontSize}px 'Onest', system-ui, sans-serif`;
      ctx.fillStyle = isCrystal ? 'rgba(20, 22, 28, 0.88)' : 'rgba(244, 245, 250, 0.92)';
      ctx.shadowColor = isCrystal ? 'rgba(255,255,255,0.8)' : 'rgba(0,0,0,0.45)';
      ctx.shadowBlur = 12 * dpr;
      ctx.fillText(label, cx, sublabel ? cy - r * 0.1 : cy - r * 0.04);

      if (sublabel) {
        ctx.font = `500 ${Math.round(r * 0.155)}px 'Onest', system-ui, sans-serif`;
        ctx.fillStyle = isCrystal ? 'rgba(20, 22, 28, 0.56)' : 'rgba(244, 245, 250, 0.58)';
        ctx.fillText(sublabel, cx, cy + r * 0.24);
      }
      ctx.restore();
    }

    ctx.restore();
  }
}

class OrbManager {
  constructor() {
    this.instances = new Map();
    this.raf = null;
    this.dark = false;
    this.running = false;
  }

  scan(root = document) {
    const canvases = root.querySelectorAll('canvas[data-orb]');
    const active = new Set(canvases);

    for (const [el] of this.instances) {
      if (!active.has(el) || !document.contains(el)) {
        this.instances.delete(el);
      }
    }

    canvases.forEach((canvas) => {
      if (!this.instances.has(canvas)) {
        this.instances.set(canvas, new OpticalOrbInstance(canvas));
      }
    });

    if (!this.running) {
      this.start();
    }
  }

  setDark(isDark) {
    this.dark = isDark;
  }

  start() {
    this.running = true;
    const tick = (now) => {
      for (const [, inst] of this.instances) {
        if (inst.canvas.offsetParent !== null) {
          inst.render(now, this.dark);
        }
      }
      this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }
}

  GG.OrbManager = OrbManager;
})(window);
