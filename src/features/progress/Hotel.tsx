import { forwardRef, useEffect, useRef, useState } from "react";
import { hotelPlan, PER_FLOOR, type Unlock } from "@/engine/hotel";
import { plural } from "@/engine/rhythm";
import { cx } from "@/ui/primitives";

/** Ночной отель человека. Чистый SVG со своими цветами: тот же рисунок уходит в картинку для сторис. */
const SKY = "#131a33", WALL = "#2b3560", EDGE = "#222a4d", DARK = "#1a2142", LIT = "#ffd479", GREEN = "#3f8f6b";
const W = 400, FH = 46, BX = 78, BW = 244;
const STARS: [number, number][] = [[28, 40], [64, 96], [112, 26], [180, 54], [246, 22], [300, 66], [352, 34], [376, 112], [40, 168], [366, 190], [22, 250]];

export const HotelArt = forwardRef<SVGSVGElement, { deeds: number; name: string; min?: number; fresh?: boolean; animate?: boolean; party?: boolean; flat?: boolean; accent?: string; className?: string; label?: string }>(function HotelArt({ deeds, name, min = 4, fresh, animate, party, flat, accent = "var(--color-accent)", className, label }, ref) {
  const p = hotelPlan(deeds, min);
  const has = (id: Unlock["id"]) => p.unlocked.includes(id);
  const h = p.floors.length * FH;
  const top = 92, ground = top + h + 58, H = ground + 34;
  // Последнее зажжённое окно подмигивает.
  const last = p.lit ? { f: p.floors.findIndex((x) => x === p.lit && x < PER_FLOOR), w: p.lit - 1 } : { f: p.floors.lastIndexOf(PER_FLOOR), w: PER_FLOOR - 1 };
  const sign = name.trim().slice(0, 12).toUpperCase() || "ОТЕЛЬ";
  let n = 0;
  return (
    <svg ref={ref} xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label ?? `Отель «${name}»: горит ${p.deeds} ${plural(p.deeds, ["окно", "окна", "окон"])}`} className={className}>
      <rect width={W} height={H} fill={SKY} />
      {STARS.filter(([, y]) => y < ground - 60).map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 3 ? 1.4 : 2.2} fill="#fff" fillOpacity={0.55} />)}
      <circle cx="338" cy="52" r="17" fill="#f4ecd2" /><circle cx="345" cy="46" r="15" fill={SKY} />
      {/* крыша и вывеска */}
      {has("pool") && <g><rect x={BX + 150} y={top - 12} width="78" height="12" rx="4" fill={accent} /><path d={`M${BX + 166} ${top - 12} v-20 m-13 0 a13 9 0 0 1 26 0 z`} stroke="#fff" strokeWidth="2.5" fill="#ff8a6b" /></g>}
      {has("flags") && [BX + 10, BX + BW - 10].map((x) => <g key={x}><path d={`M${x} ${top} V${top - 44}`} stroke="#8e98c4" strokeWidth="3" /><path d={`M${x} ${top - 44} l22 7 l-22 8 z`} fill={accent} /></g>)}
      <g className={animate ? "anim-sign" : undefined}>
        <path d={`M${W / 2 - 48} ${top} v-16 M${W / 2 + 48} ${top} v-16`} stroke="#8e98c4" strokeWidth="3" />
        <text x={W / 2} y={top - 22} textAnchor="middle" fill={p.deeds ? accent : "#59639a"} fontFamily='"Inter Tight Variable","Inter Tight",Arial,sans-serif' fontWeight="800" fontSize={sign.length > 9 ? 25 : 32} letterSpacing="3">{sign}</text>
      </g>
      <rect x={BX - 8} y={top - 2} width={BW + 16} height="10" rx="3" fill={EDGE} />
      <rect x={BX} y={top + 6} width={BW} height={ground - top - 6} fill={WALL} />
      {p.floors.map((on, i) => {
        const y = top + 16 + (p.floors.length - 1 - i) * FH;
        const built = i <= p.floors.findIndex((x) => x < PER_FLOOR) || p.floors.every((x) => x === PER_FLOOR);
        return (
          <g key={i} opacity={built ? 1 : 0.55}>
            {Array.from({ length: PER_FLOOR }, (_, k) => {
              const lit = k < on;
              const isLast = fresh && i === last.f && k === last.w;
              if (lit) n++;
              return <rect key={k} x={BX + 18 + k * 44} y={y} width="32" height="28" rx="4" fill={lit ? LIT : DARK} className={cx(lit && animate && "anim-window", isLast && "anim-window-new") || undefined} style={lit && animate ? { animationDelay: `${Math.min(n, 30) * 45}ms` } : undefined} />;
            })}
            <rect x={BX} y={y + 34} width={BW} height="3" fill={EDGE} />
          </g>
        );
      })}
      {/* вход */}
      <rect x={W / 2 - 26} y={ground - 40} width="52" height="40" rx="4" fill={p.deeds ? LIT : DARK} />
      <rect x={W / 2 - 1.5} y={ground - 40} width="3" height="40" fill={WALL} />
      {[BX + 18, BX + BW - 62].map((x) => <rect key={x} x={x} y={ground - 38} width="44" height="26" rx="4" fill={p.done ? LIT : DARK} />)}
      {has("awning") && <path d={`M${W / 2 - 44} ${ground - 44} h88 l-10 -14 h-68 z`} fill={accent} />}
      {has("trees") && [38, 58, 344, 364].map((x, i) => <g key={x}><path d={`M${x} ${ground} v-22`} stroke="#6b4a3a" strokeWidth="4" /><circle cx={x} cy={ground - 34} r={i % 2 ? 13 : 17} fill={GREEN} /></g>)}
      {has("lamps") && [W / 2 - 62, W / 2 + 62].map((x) => <g key={x}><path d={`M${x} ${ground + 10} v-34`} stroke="#8e98c4" strokeWidth="3" /><circle cx={x} cy={ground - 28} r="6" fill={LIT} /></g>)}
      <rect x="0" y={ground} width={W} height={H - ground} fill={flat ? SKY : "#0d1226"} />
      {party && [[70, 70, accent], [320, 130, LIT], [130, 34, "#ff8a6b"]].map(([x, y, c], i) => (
        <g key={i} stroke={String(c)} strokeWidth="3" strokeLinecap="round" className="anim-window-new">
          {Array.from({ length: 8 }, (_, k) => { const a = (k * Math.PI) / 4; return <path key={k} d={`M${Number(x) + Math.cos(a) * 8} ${Number(y) + Math.sin(a) * 8} L${Number(x) + Math.cos(a) * 20} ${Number(y) + Math.sin(a) * 20}`} />; })}
        </g>
      ))}
    </svg>
  );
});

/** Отель строится на глазах один раз, когда попал на экран. */
export function LiveHotel(props: { deeds: number; name: string; party?: boolean; className?: string; min?: number }) {
  const box = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect(); } }, { threshold: 0.3 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return <div ref={box}><HotelArt {...props} fresh animate={seen} key={seen ? "on" : "off"} /></div>;
}
