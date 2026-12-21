import { useEffect, useRef } from "react";
import { useAppearance, MASK_COLORS, resolvedTheme } from "./theme";
import { cx } from "./primitives";

/**
 * The Navigator's orb: a glass sphere with water inside (canvas).
 * Ported from mockups/liquid-glass/orb-engine.js and tuned for the app:
 * the water takes the mask colour, the highlight follows the pointer,
 * and the water reacts to what the Navigator is doing.
 *
 *  idle     — calm surface, slow breathing
 *  thinking — the water swirls and rises a little
 *  speaking — the surface pulses like a voice level
 *  happy    — little hops, the water sloshes, eyes smile (with `face`)
 *  celebrate — jumps with squash and stretch, drops splash out
 *  sleepy   — water settles low, eyes half closed (with `face`)
 *
 * `face` gives the drop two eyes: they blink, glance towards the pointer and change with the mood.
 * It is the mascot form, used in «Знакомство», the reveal and the recaps; the Coach button stays faceless.
 *
 * Pauses when off screen; draws one still frame under reduced motion.
 */
export type OrbMood = "idle" | "thinking" | "speaking" | "happy" | "celebrate" | "sleepy";

function rgb(hex: string) {
  const n = parseInt(hex.replace("#", ""), 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}
const rgba = (c: { r: number; g: number; b: number }, a: number) => `rgba(${c.r},${c.g},${c.b},${a})`;
const mix = (a: { r: number; g: number; b: number }, b: { r: number; g: number; b: number }, t: number) => ({
  r: Math.round(a.r + (b.r - a.r) * t),
  g: Math.round(a.g + (b.g - a.g) * t),
  b: Math.round(a.b + (b.b - a.b) * t),
});

export function WaterOrb({
  size = 160,
  mood = "idle",
  level = 0.42,
  className,
  label,
  interactive = true,
  face = false,
}: {
  size?: number;
  mood?: OrbMood;
  /** How full the sphere is, 0…1. */
  level?: number;
  className?: string;
  label?: string;
  /** Highlight follows the pointer and the orb leans in on hover. */
  interactive?: boolean;
  /** Mascot eyes. */
  face?: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const moodRef = useRef(mood);
  moodRef.current = mood;
  const levelRef = useRef(level);
  levelRef.current = level;
  const ap = useAppearance();
  const mask = MASK_COLORS.find((m) => m.id === ap.mask)?.hex ?? MASK_COLORS[0].hex;
  const dark = resolvedTheme(ap.theme) === "dark";

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const water = rgb(mask);
    const deep = mix(water, { r: 20, g: 40, b: 120 }, 0.45);
    const foam = mix(water, { r: 255, g: 255, b: 255 }, 0.7);

    let lx = 0.34,
      ly = 0.24,
      tx = 0.34,
      ty = 0.24,
      scale = 1,
      tScale = 1,
      fill = levelRef.current,
      energy = 0,
      raf = 0,
      visible = true;
    const phase = Math.random() * 6.28;

    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      const near = Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2)) < Math.max(260, r.width * 1.5);
      tx = near ? Math.max(0.16, Math.min(0.84, (e.clientX - r.left) / r.width)) : 0.34;
      ty = near ? Math.max(0.12, Math.min(0.8, (e.clientY - r.top) / r.height)) : 0.24;
    };
    const onEnter = () => (tScale = 1.035);
    const onLeave = () => (tScale = 1);
    const onDown = () => (tScale = 0.95);
    const onUp = () => (tScale = 1.03);
    if (interactive && !reduced) {
      window.addEventListener("pointermove", onMove, { passive: true });
      canvas.addEventListener("pointerenter", onEnter);
      canvas.addEventListener("pointerleave", onLeave);
      canvas.addEventListener("pointerdown", onDown);
      canvas.addEventListener("pointerup", onUp);
    }

    const draw = (now: number) => {
      const css = canvas.clientWidth || size;
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      const px = Math.round(css * dpr);
      // Check both sides: a fresh canvas is 300×150, so width alone can already match (e.g. 200 px at 1.5×).
      if (canvas.width !== px || canvas.height !== px) {
        canvas.width = px;
        canvas.height = px;
      }
      const w = canvas.width,
        cx0 = w / 2,
        cy0 = w / 2,
        r = w * 0.42;
      const m = moodRef.current;
      lx += (tx - lx) * 0.1;
      ly += (ty - ly) * 0.1;
      scale += (tScale - scale) * 0.14;
      const targetEnergy = m === "speaking" || m === "celebrate" ? 1 : m === "thinking" ? 0.65 : m === "happy" ? 0.55 : m === "sleepy" ? 0.04 : 0.12;
      energy += (targetEnergy - energy) * 0.06;
      const targetFill = Math.max(0.12, Math.min(0.9, levelRef.current + (m === "thinking" ? 0.06 : m === "sleepy" ? -0.1 : 0)));
      fill += (targetFill - fill) * 0.05;

      const t = now * 0.001 + phase;
      // a voice-like envelope while speaking
      const voice = m === "speaking" ? 0.55 + 0.45 * Math.abs(Math.sin(t * 7.3) * Math.sin(t * 2.9 + 1)) : 0;

      // hops: happy is a small periodic hop, celebrate a big jump with squash on landing
      let hop = 0,
        sx = 1,
        sy = 1;
      if (m === "happy" || m === "celebrate") {
        const period = m === "celebrate" ? 0.9 : 1.6;
        const ph = (t / period) % 1;
        const air = m === "celebrate" ? 0.7 : 0.35;
        if (ph < air) {
          const u = ph / air;
          hop = Math.sin(u * Math.PI) * r * (m === "celebrate" ? 0.16 : 0.07);
          sx = 1 - 0.04 * Math.sin(u * Math.PI);
          sy = 1 + 0.05 * Math.sin(u * Math.PI);
        } else {
          const u = (ph - air) / (1 - air);
          const k = Math.sin(Math.min(1, u * 3) * Math.PI) * (m === "celebrate" ? 0.09 : 0.04);
          sx = 1 + k;
          sy = 1 - k;
        }
      }
      ctx.clearRect(0, 0, w, w);
      ctx.save();
      // squash from the bottom pole, so the drop lands on its "feet"
      ctx.translate(cx0, cy0 + r);
      const breathe = 1 + Math.sin(t * 1.1) * 0.008 + voice * 0.018;
      ctx.scale(scale * breathe * sx, scale * breathe * sy);
      ctx.translate(-cx0, -cy0 - r - hop / (sy || 1));

      // 1. contact glow under the sphere
      const glow = ctx.createRadialGradient(cx0, cy0 + r * 0.6, r * 0.1, cx0, cy0 + r * 0.5, r * 1.04);
      glow.addColorStop(0, rgba(water, 0.32 + energy * 0.12));
      glow.addColorStop(0.6, rgba(deep, 0.08));
      glow.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx0, cy0 + r * 0.1, r * 1.04, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.beginPath();
      ctx.arc(cx0, cy0, r, 0, Math.PI * 2);
      ctx.clip();

      // 2. glass body
      const body = ctx.createRadialGradient(cx0 + (lx - 0.5) * r * 0.9, cy0 + (ly - 0.5) * r * 0.9, r * 0.06, cx0, cy0, r * 1.08);
      if (dark) {
        body.addColorStop(0, "#3a3d4a");
        body.addColorStop(0.4, "#16171f");
        body.addColorStop(1, "#06070b");
      } else {
        body.addColorStop(0, "#ffffff");
        body.addColorStop(0.5, "#f1f4fa");
        body.addColorStop(0.86, rgba(water, 0.16));
        body.addColorStop(1, rgba(deep, 0.26));
      }
      ctx.fillStyle = body;
      ctx.fillRect(cx0 - r, cy0 - r, r * 2, r * 2);

      // 3. water: two layered waves, swirling with energy
      const surface = cy0 + r - fill * r * 2;
      const amp = r * (0.03 + energy * 0.05 + voice * 0.06);
      const tilt = Math.sin(t * 0.6) * r * 0.04 * (0.4 + energy);
      const wave = (k: number, speed: number, off: number, a: number) => {
        ctx.beginPath();
        ctx.moveTo(cx0 - r - 4, cy0 + r + 4);
        const steps = 36;
        for (let i = 0; i <= steps; i++) {
          const u = i / steps;
          const x = cx0 - r + u * r * 2;
          const y =
            surface +
            (u - 0.5) * tilt * 2 +
            Math.sin(u * Math.PI * k + t * speed + off) * a +
            Math.cos(u * Math.PI * (k + 1.3) - t * speed * 0.7) * a * 0.45;
          ctx.lineTo(x, y);
        }
        ctx.lineTo(cx0 + r + 4, cy0 + r + 4);
        ctx.closePath();
      };
      // back wave
      wave(2.4, 1.6 + energy * 2.2, 1.7, amp * 0.8);
      ctx.fillStyle = rgba(water, dark ? 0.32 : 0.26);
      ctx.fill();
      // front wave
      wave(2.0, 2.1 + energy * 3, 0, amp);
      const liq = ctx.createLinearGradient(cx0, surface - r * 0.1, cx0, cy0 + r);
      liq.addColorStop(0, rgba(water, dark ? 0.7 : 0.62));
      liq.addColorStop(0.5, rgba(water, dark ? 0.5 : 0.42));
      liq.addColorStop(1, rgba(deep, dark ? 0.55 : 0.4));
      ctx.fillStyle = liq;
      ctx.fill();
      ctx.strokeStyle = rgba(foam, dark ? 0.6 : 0.85);
      ctx.lineWidth = Math.max(1.2, r * 0.018);
      ctx.stroke();

      // bubbles rising while thinking or speaking
      const bubbles = Math.round(energy * 7);
      for (let i = 0; i < bubbles; i++) {
        const seed = i * 1.618;
        const p = (t * (0.18 + (i % 3) * 0.05) + seed) % 1;
        const bx = cx0 + Math.sin(seed * 9 + t * 0.8) * r * 0.5;
        const by = cy0 + r * 0.85 - p * (cy0 + r * 0.85 - surface);
        if (by < surface + amp) continue;
        ctx.beginPath();
        ctx.arc(bx, by, r * (0.018 + (i % 3) * 0.008), 0, Math.PI * 2);
        ctx.fillStyle = rgba(foam, 0.55 * (1 - p * 0.6));
        ctx.fill();
      }

      // 4. caustic pool at the bottom pole
      ctx.save();
      ctx.translate(cx0 + (0.5 - lx) * r * 0.34, cy0 + r * 0.68 + Math.sin(t * 0.8) * r * 0.02);
      ctx.scale(1.25, 0.52);
      const halo = ctx.createRadialGradient(0, 0, r * 0.06, 0, 0, r * 0.7);
      halo.addColorStop(0, rgba(foam, 0.95));
      halo.addColorStop(0.32, rgba(water, 0.7 + voice * 0.2));
      halo.addColorStop(0.7, rgba(deep, 0.25));
      halo.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 5. studio softbox highlight (follows pointer)
      ctx.save();
      ctx.translate(cx0 + (lx - 0.5) * r * 0.86, cy0 - r * 0.56 + (ly - 0.25) * r * 0.4);
      ctx.rotate((lx - 0.5) * 0.45 - 0.14);
      ctx.scale(1.42, 0.76);
      const spec = ctx.createRadialGradient(0, -r * 0.06, r * 0.02, 0, 0, r * 0.56);
      spec.addColorStop(0, dark ? "rgba(255,255,255,0.8)" : "rgba(255,255,255,0.98)");
      spec.addColorStop(0.34, dark ? "rgba(255,255,255,0.3)" : "rgba(255,255,255,0.55)");
      spec.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = spec;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.56, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = "rgba(255,255,255,0.85)";
      ctx.beginPath();
      ctx.ellipse(cx0 + (lx - 0.5) * r * 0.7 - r * 0.18, cy0 - r * 0.62 + (ly - 0.25) * r * 0.25, r * 0.15, r * 0.05, -0.38, 0, Math.PI * 2);
      ctx.fill();

      // 6. inner vignette for thickness
      const vig = ctx.createRadialGradient(cx0, cy0, r * 0.6, cx0, cy0, r);
      vig.addColorStop(0, "rgba(0,0,0,0)");
      vig.addColorStop(0.84, dark ? "rgba(0,0,0,0.3)" : "rgba(18,24,42,0.05)");
      vig.addColorStop(1, dark ? "rgba(255,255,255,0.22)" : "rgba(255,255,255,0.7)");
      ctx.fillStyle = vig;
      ctx.fillRect(cx0 - r, cy0 - r, r * 2, r * 2);

      // 6b. mascot eyes
      if (face) {
        const ink = dark ? "rgba(240,244,255,0.92)" : "rgba(22,26,40,0.86)";
        const gx = (lx - 0.34) * r * 0.22;
        const gy = (ly - 0.24) * r * 0.16;
        const ey = cy0 - r * 0.02 + gy;
        const gap = r * 0.3;
        // blink: a quick close every ~4 s, offset by the orb's own phase
        const bt = (t * 1000) % 4200;
        const blink = bt < 130 ? 1 - Math.sin((bt / 130) * Math.PI) : 1;
        ctx.fillStyle = ink;
        ctx.strokeStyle = ink;
        ctx.lineCap = "round";
        for (const side of [-1, 1]) {
          const ex = cx0 + side * gap * 0.5 + gx;
          if (m === "happy" || m === "celebrate") {
            // smiling eyes: ^ ^
            ctx.lineWidth = r * 0.055;
            ctx.beginPath();
            ctx.arc(ex, ey + r * 0.04, r * 0.075, Math.PI * 1.15, Math.PI * 1.85);
            ctx.stroke();
          } else if (m === "sleepy") {
            ctx.lineWidth = r * 0.045;
            ctx.beginPath();
            ctx.moveTo(ex - r * 0.07, ey + r * 0.02);
            ctx.quadraticCurveTo(ex, ey + r * 0.07, ex + r * 0.07, ey + r * 0.02);
            ctx.stroke();
          } else {
            const h = r * (m === "thinking" ? 0.08 : 0.1) * blink;
            ctx.beginPath();
            ctx.ellipse(ex, ey, r * 0.055, Math.max(h, r * 0.012), 0, 0, Math.PI * 2);
            ctx.fill();
            // tiny catch-light
            if (blink > 0.6) {
              ctx.fillStyle = dark ? "rgba(20,24,40,0.7)" : "rgba(255,255,255,0.9)";
              ctx.beginPath();
              ctx.arc(ex + r * 0.018, ey - r * 0.03, r * 0.016, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = ink;
            }
          }
        }
        // cheeks when happy
        if (m === "happy" || m === "celebrate") {
          ctx.fillStyle = rgba(mix(water, { r: 255, g: 120, b: 140 }, 0.6), 0.35);
          for (const side of [-1, 1]) {
            ctx.beginPath();
            ctx.ellipse(cx0 + side * gap * 0.95 + gx, ey + r * 0.13, r * 0.07, r * 0.04, 0, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
      ctx.restore(); // clip

      // 7. chromatic rim
      ctx.lineWidth = Math.max(1.2, r * 0.022);
      ctx.strokeStyle = rgba(water, 0.38);
      ctx.beginPath();
      ctx.arc(cx0 - dpr * 0.5, cy0 + dpr * 0.4, r - ctx.lineWidth * 0.5, 0, Math.PI * 2);
      ctx.stroke();
      const rim = ctx.createLinearGradient(cx0 - r, cy0 - r, cx0 + r, cy0 + r);
      rim.addColorStop(0, dark ? "rgba(255,255,255,0.6)" : "rgba(255,255,255,0.96)");
      rim.addColorStop(0.4, "rgba(255,255,255,0.1)");
      rim.addColorStop(0.75, rgba(water, 0.3));
      rim.addColorStop(1, "rgba(255,255,255,0.45)");
      ctx.strokeStyle = rim;
      ctx.beginPath();
      ctx.arc(cx0, cy0, r - ctx.lineWidth * 0.4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // 8. celebrate: drops splash out of the top and fall back
      if (m === "celebrate") {
        ctx.save();
        for (let i = 0; i < 6; i++) {
          const p = (t * 0.9 + i / 6) % 1;
          const dir = (i % 2 ? 1 : -1) * (0.35 + (i % 3) * 0.22);
          const x = cx0 + dir * r * 0.9 * p;
          const y = cy0 - r * 0.55 - Math.sin(p * Math.PI) * r * 0.5 + p * p * r * 0.5 - hop;
          ctx.globalAlpha = 1 - p;
          ctx.fillStyle = rgba(water, 0.85);
          ctx.beginPath();
          ctx.arc(x, y, r * (0.04 - p * 0.015), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    };

    const loop = (now: number) => {
      if (visible && !document.hidden) draw(now);
      raf = requestAnimationFrame(loop);
    };
    let io: IntersectionObserver | undefined;
    if (reduced) {
      draw(1200);
    } else {
      io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
      io.observe(canvas);
      raf = requestAnimationFrame(loop);
    }
    return () => {
      cancelAnimationFrame(raf);
      io?.disconnect();
      window.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerenter", onEnter);
      canvas.removeEventListener("pointerleave", onLeave);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointerup", onUp);
    };
  }, [mask, dark, size, interactive, face]);

  return (
    <canvas
      ref={ref}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cx("block shrink-0 select-none", className)}
      style={{ width: size, height: size }}
    />
  );
}
