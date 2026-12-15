import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router";
import { ArrowRight } from "@/ui/icons";
import { cx } from "@/ui/primitives";
import { CITIES, brandOf, cityById, groupOf, type CityId, type Hotel } from "@/data/hotels";
import { BrandLogo } from "./BrandLogo";

/*
 * Map of Kazakhstan drawn as a field of dots (the outline is simplified on purpose).
 * Each hotel is a point near its city: hover shows the name, a click grows the point into a card
 * with the logo, a click on the card opens the hotel's onboarding page.
 */

// simplified border, [lng, lat], clockwise from the west
const BORDER: [number, number][] = [
  [46.5, 48.4], [46.9, 49.0], [46.8, 49.6], [47.3, 50.3], [48.2, 49.9], [48.7, 50.6], [49.4, 51.1], [50.3, 51.6], [51.5, 51.6], [52.6, 51.5],
  [53.4, 51.5], [54.4, 51.2], [55.0, 50.8], [55.7, 50.6], [56.5, 51.0], [57.3, 50.9], [58.3, 51.1], [59.0, 50.7], [59.8, 50.6], [60.6, 50.9],
  [61.4, 51.2], [61.6, 51.9], [60.4, 52.2], [60.9, 52.6], [61.0, 53.0], [62.0, 53.1], [61.2, 53.4], [61.0, 53.9], [62.5, 54.0], [63.8, 54.2],
  [65.2, 54.4], [65.7, 54.6], [66.9, 54.8], [68.2, 55.0], [69.0, 55.4], [70.4, 55.2], [70.8, 55.3], [71.2, 54.8], [71.0, 54.2], [72.0, 54.2],
  [73.2, 54.0], [73.5, 53.6], [74.4, 53.5], [75.4, 54.0], [76.3, 54.3], [76.9, 54.0], [77.9, 53.3], [78.6, 52.8], [79.3, 51.9], [80.0, 51.0],
  [80.7, 51.3], [81.5, 51.0], [82.0, 50.8], [83.0, 51.0], [83.8, 50.9], [84.4, 50.3], [85.0, 50.1], [85.6, 49.6], [86.6, 49.8], [87.3, 49.1],
  [86.6, 48.5], [85.8, 48.5], [85.5, 47.1], [84.4, 47.0], [83.0, 47.2], [82.4, 45.6], [82.5, 45.2], [81.7, 45.3], [80.0, 44.9], [80.4, 44.1],
  [80.3, 42.9], [80.2, 42.1], [79.1, 42.8], [77.6, 42.95], [76.0, 42.95], [75.0, 42.9], [74.2, 43.3], [73.5, 42.5], [72.8, 42.6], [71.8, 42.8],
  [71.2, 42.7], [70.9, 42.3], [70.5, 41.8], [70.0, 41.5], [69.1, 41.4], [68.6, 40.6], [68.0, 41.0], [67.0, 41.2], [66.5, 41.9], [66.0, 42.0],
  [65.9, 43.0], [64.9, 43.7], [62.0, 43.5], [61.0, 44.4], [58.6, 45.6], [58.5, 45.0], [56.0, 45.0], [56.0, 41.3], [55.5, 41.3], [54.0, 42.3],
  [53.0, 42.1], [52.5, 41.8], [52.0, 42.8], [51.3, 43.2], [51.0, 43.6], [51.0, 44.0], [50.3, 44.4], [50.3, 44.65], [51.3, 44.9], [51.4, 45.3],
  [52.8, 45.4], [53.2, 45.4], [53.1, 46.0], [53.0, 46.6], [52.0, 46.9], [51.2, 47.0], [50.2, 46.6], [49.5, 46.4], [48.9, 46.6], [48.4, 47.4],
  [47.3, 47.7],
];

const LNG0 = 45.8;
const LAT0 = 55.8;
const K = Math.cos((48 * Math.PI) / 180);
const W = (87.8 - LNG0) * K;
const H = LAT0 - 40.2;
const px = (lng: number) => (lng - LNG0) * K;
const py = (lat: number) => LAT0 - lat;

function inside(x: number, y: number) {
  let c = false;
  for (let i = 0, j = BORDER.length - 1; i < BORDER.length; j = i++) {
    const [xi, yi] = [px(BORDER[i][0]), py(BORDER[i][1])];
    const [xj, yj] = [px(BORDER[j][0]), py(BORDER[j][1])];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}

const STEP = 0.36;
const DOTS: [number, number][] = (() => {
  const out: [number, number][] = [];
  for (let y = STEP / 2; y < H; y += STEP) for (let x = STEP / 2; x < W; x += STEP) if (inside(x, y)) out.push([x, y]);
  return out;
})();

/** Points of one city spread in a small sunflower so each stays clickable. */
function spread(i: number) {
  if (i === 0) return [0, 0];
  const r = 8.5 * Math.sqrt(i);
  const a = i * 2.39996;
  return [Math.cos(a) * r, Math.sin(a) * r];
}

/** Label nudges, so names do not sit under the busiest clusters. */
const LABEL: Partial<Record<CityId, React.CSSProperties>> = {
  almaty: { marginTop: 20 },
  astana: { marginTop: 16 },
  burabay: { marginTop: -46 },
  turkistan: { marginLeft: -44, marginTop: -6 },
  shymkent: { marginLeft: 22, marginTop: 4 },
  aktau: { marginTop: 8 },
};

export function KzMap({ hotels, current, city, className }: { hotels: Hotel[]; current?: string; city?: CityId | "all"; className?: string }) {
  const [open, setOpen] = useState<string | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const [narrow, setNarrow] = useState(false); // phones: the card opens centred over the map, not next to the point
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setNarrow(e.contentRect.width < 560));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const points = useMemo(() => {
    const byCity = new Map<CityId, Hotel[]>();
    for (const h of hotels) byCity.set(h.city, [...(byCity.get(h.city) ?? []), h]);
    return [...byCity.entries()].flatMap(([c, list]) =>
      // the current hotel sits in the centre of its city
      [...list].sort((a, b) => (a.id === current ? -1 : b.id === current ? 1 : 0)).map((h, i) => {
        const ct = cityById[c];
        const [dx, dy] = spread(i).map((v) => (narrow ? v * 0.8 : v));
        return { h, x: (px(ct.lng) / W) * 100, y: (py(ct.lat) / H) * 100, dx, dy };
      }),
    );
  }, [hotels, current, narrow]);

  const cities = CITIES.filter((c) => hotels.some((h) => h.city === c.id));

  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    const click = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(null);
    window.addEventListener("keydown", key);
    window.addEventListener("pointerdown", click);
    return () => {
      window.removeEventListener("keydown", key);
      window.removeEventListener("pointerdown", click);
    };
  }, [open]);

  return (
    <div ref={box} className={cx("relative w-full select-none", className)} style={{ aspectRatio: `${W} / ${H}` }} onPointerDown={(e) => e.target === e.currentTarget && setOpen(null)}>
      <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 size-full" aria-hidden>
        {DOTS.map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r={0.085} className="fill-line-strong" />
        ))}
      </svg>

      {cities.map((c) => (
        <span
          key={c.id}
          aria-hidden
          className={cx(
            "pointer-events-none absolute -translate-x-1/2 translate-y-[18px] whitespace-nowrap text-[11px] font-semibold transition-opacity sm:text-[12.5px]",
            city && city !== "all" && city !== c.id ? "text-ink-subtle opacity-50" : "text-ink-muted",
          )}
          style={{ left: `${(px(c.lng) / W) * 100}%`, top: `${(py(c.lat) / H) * 100}%`, ...LABEL[c.id] }}
        >
          {c.name}
        </span>
      ))}

      {points.map(({ h, x, y, dx, dy }) => {
        const g = groupOf(h);
        const dim = city && city !== "all" && city !== h.city;
        const isOpen = open === h.id;
        const isCur = current === h.id;
        const right = x > 62;
        const below = y < 30;
        return (
          <div key={h.id} className={cx("absolute", isOpen ? "z-30" : hover === h.id ? "z-20" : isCur ? "z-10" : "z-[1]")} style={{ left: `${x}%`, top: `${y}%`, transform: `translate(${dx}px, ${dy}px)` }}>
            <button
              type="button"
              aria-label={`${h.name}, ${cityById[h.city].name}`}
              aria-expanded={isOpen}
              onPointerEnter={() => setHover(h.id)}
              onPointerLeave={() => setHover((v) => (v === h.id ? null : v))}
              onFocus={() => setHover(h.id)}
              onBlur={() => setHover((v) => (v === h.id ? null : v))}
              onClick={() => setOpen(isOpen ? null : h.id)}
              className={cx(
                "absolute -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-surface transition-transform duration-200 hover:scale-150 focus-visible:scale-150",
                isCur ? "size-4 sm:size-[18px]" : "size-2.5 sm:size-3",
                dim && "opacity-25",
                h.status === "soon" && "ring-[1.5px]",
              )}
              style={{ background: h.status === "soon" ? "var(--color-surface)" : g.color, boxShadow: h.status === "soon" ? `inset 0 0 0 2px ${g.color}` : undefined }}
            >
              {isCur && <span className="absolute inset-0 animate-ping rounded-full opacity-40" style={{ background: g.color }} aria-hidden />}
            </button>

            {hover === h.id && !isOpen && (
              <span className="glass pointer-events-none absolute bottom-3 left-0 -translate-x-1/2 whitespace-nowrap rounded-full px-3 py-1.5 text-[12.5px] font-semibold text-ink shadow-card anim-pop-in">
                {h.name}
              </span>
            )}

            {isOpen && !narrow && (
              <Card
                h={h}
                className={cx(right ? "right-2" : "left-2", below ? "top-2" : "bottom-2")}
                style={{ transformOrigin: `${right ? "right" : "left"} ${below ? "top" : "bottom"}` }}
              />
            )}
          </div>
        );
      })}

      {narrow && open && <Card h={hotels.find((h) => h.id === open)!} className="bottom-1 left-1/2 -ml-[98px]" style={{ transformOrigin: "center bottom" }} />}
    </div>
  );
}

function Card({ h, className, style }: { h: Hotel; className?: string; style?: React.CSSProperties }) {
  return (
    <Link
      to={`/brands/${h.id}`}
      className={cx(
        "absolute z-30 flex w-[196px] flex-col gap-2.5 rounded-[20px] bg-surface p-3 shadow-[0_18px_50px_-12px_rgba(0,0,0,0.35)] ring-1 ring-line outline-offset-2 anim-pop-in",
        className,
      )}
      style={style}
    >
      <BrandLogo brand={h.brand} className="w-full" />
      <span className="text-[14px] font-semibold leading-tight text-ink">{h.name}</span>
      <span className="text-[12.5px] text-ink-subtle">
        {cityById[h.city].name} · {brandOf(h).segment}
        {h.status === "soon" && ` · скоро`}
      </span>
      <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-accent-text">
        Онбординг
        <ArrowRight className="size-3.5" aria-hidden />
      </span>
    </Link>
  );
}
