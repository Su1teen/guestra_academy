import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router";
import { ArrowLeft, ArrowRight } from "@/ui/icons";
import { cx } from "@/ui/primitives";
import {
  CITIES,
  brandOf,
  cityById,
  groupOf,
  type CityId,
  type Hotel,
} from "@/data/hotels";
import { KZ_PROJ, REGIONS } from "@/data/kzRegions";
import { BrandLogo } from "./BrandLogo";

/*
 * Map of Kazakhstan by region. The whole country shows one marker per city with the number of hotels;
 * a click on a region (or its marker) flies into it: the region fills the map, its hotels appear as points
 * and are listed beside the map. Hover a point to see the name, click it for a card with the logo,
 * click the card to open the hotel's onboarding. «Весь Казахстан» flies back.
 * Hotel points sit around their city, not at the street address.
 */

export interface Area {
  id: string;
  name: string;
  regions: string[];
  cities: CityId[];
}

/** Regions that have chain hotels. Astana and Almaty are drawn as their own shapes inside their regions. */
export const AREAS: Area[] = [
  {
    id: "astana",
    name: "Астана и Акмолинская область",
    regions: ["akmola", "astana"],
    cities: ["astana", "burabay"],
  },
  {
    id: "almaty",
    name: "Алматы и Алматинская область",
    regions: ["almaty-reg", "almaty"],
    cities: ["almaty"],
  },
  {
    id: "south",
    name: "Шымкент и Туркестанская область",
    regions: ["south"],
    cities: ["shymkent", "turkistan"],
  },
  {
    id: "mangystau",
    name: "Мангистауская область",
    regions: ["mangystau"],
    cities: ["aktau"],
  },
  {
    id: "atyrau",
    name: "Атырауская область",
    regions: ["atyrau"],
    cities: ["atyrau"],
  },
  {
    id: "aktobe",
    name: "Актюбинская область",
    regions: ["aktobe"],
    cities: ["aktobe"],
  },
  {
    id: "kostanay",
    name: "Костанайская область",
    regions: ["kostanay"],
    cities: ["kostanay"],
  },
];
export const areaOfCity = (c: CityId) =>
  AREAS.find((a) => a.cities.includes(c))!;
const areaOfRegion = (r: string) => AREAS.find((a) => a.regions.includes(r));

type Box = [number, number, number, number]; // x, y, w, h in map units
type Bounds = [number, number, number, number]; // x0, y0, x1, y1

const proj = (lng: number, lat: number) =>
  [
    (lng - KZ_PROJ.lng0) * KZ_PROJ.cos * KZ_PROJ.k,
    (KZ_PROJ.lat0 - lat) * KZ_PROJ.k,
  ] as const;
const union = (ids: string[]): Bounds => {
  const bs = REGIONS.filter((r) => ids.includes(r.id)).map((r) => r.box);
  return [
    Math.min(...bs.map((b) => b[0])),
    Math.min(...bs.map((b) => b[1])),
    Math.max(...bs.map((b) => b[2])),
    Math.max(...bs.map((b) => b[3])),
  ];
};
const ALL = union(REGIONS.map((r) => r.id));

/** The view box that shows the bounds with some air, in the container's aspect ratio. */
function fit([x0, y0, x1, y1]: Bounds, aspect: number, pad: number): Box {
  let w = (x1 - x0) * (1 + pad * 2);
  let h = (y1 - y0) * (1 + pad * 2);
  if (w / h > aspect) h = w / aspect;
  else w = h * aspect;
  return [(x0 + x1) / 2 - w / 2, (y0 + y1) / 2 - h / 2, w, h];
}

/** Flies the view box to the target: the centre glides, the size zooms geometrically, exponential ease-out. */
function useFlight(target: Box): Box {
  const [box, setBox] = useState(target);
  const now = useRef(target);
  const key = target.map((v) => v.toFixed(2)).join();
  useEffect(() => {
    const from = now.current;
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (
      reduce ||
      from.every((v, i) => Math.abs(v - target[i]) < 0.01) ||
      Math.abs(from[2] / from[3] - target[2] / target[3]) > 0.01
    ) {
      now.current = target;
      setBox(target);
      return;
    }
    const t0 = performance.now();
    const D = 820;
    let raf = 0;
    const step = (t: number) => {
      const p = Math.min(1, (t - t0) / D);
      const e = p === 1 ? 1 : 1 - Math.pow(2, -10 * p);
      const w = from[2] * Math.pow(target[2] / from[2], e);
      const h = from[3] * Math.pow(target[3] / from[3], e);
      const mx =
        from[0] +
        from[2] / 2 +
        (target[0] + target[2] / 2 - from[0] - from[2] / 2) * e;
      const my =
        from[1] +
        from[3] / 2 +
        (target[1] + target[3] / 2 - from[1] - from[3] / 2) * e;
      const b: Box = [mx - w / 2, my - h / 2, w, h];
      now.current = b;
      setBox(b);
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return box;
}

/** Sunflower offsets in pixels around the city, so every hotel of a busy city stays clickable. */
function spread(i: number, gap: number) {
  if (i === 0) return [0, 0];
  const r = gap * Math.sqrt(i);
  const a = i * 2.39996;
  return [Math.cos(a) * r, Math.sin(a) * r];
}

const hotelsWord = (n: number) => {
  const m10 = n % 10;
  const m100 = n % 100;
  return m10 === 1 && m100 !== 11
    ? "отель"
    : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)
      ? "отеля"
      : "отелей";
};

const TINT =
  "fill-[color-mix(in_srgb,var(--color-accent)_16%,var(--color-surface))]";
const TINT_HOT =
  "fill-[color-mix(in_srgb,var(--color-accent)_40%,var(--color-surface))]";
const TINT_CITY =
  "fill-[color-mix(in_srgb,var(--color-accent)_32%,var(--color-surface))]";

export function KzMap({
  hotels,
  current,
  area: areaProp = null,
  className,
}: {
  hotels: Hotel[];
  current?: string;
  area?: string | null;
  className?: string;
}) {
  const [area, setArea] = useState<string | null>(areaProp);
  useEffect(() => setArea(areaProp), [areaProp]);
  const [hoverArea, setHoverArea] = useState<string | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);

  const pane = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = pane.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) =>
      setSize({ w: e.contentRect.width, h: e.contentRect.height }),
    );
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const narrow = size.w > 0 && size.w < 560;
  const aspect = size.w && size.h ? size.w / size.h : 16 / 9;

  const cur = area ? AREAS.find((a) => a.id === area) : undefined;
  const target = useMemo(
    () => (cur ? fit(union(cur.regions), aspect, 0.1) : fit(ALL, aspect, 0.02)),
    [cur, aspect],
  );
  const vb = useFlight(target);
  const toScreen = (lng: number, lat: number) => {
    const [x, y] = proj(lng, lat);
    return [((x - vb[0]) / vb[2]) * size.w, ((y - vb[1]) / vb[3]) * size.h];
  };

  const go = (id: string | null) => {
    setOpen(null);
    setHover(null);
    setHoverArea(null);
    setArea(id);
  };

  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    const click = (e: PointerEvent) =>
      !pane.current?.contains(e.target as Node) && setOpen(null);
    window.addEventListener("keydown", key);
    window.addEventListener("pointerdown", click);
    return () => {
      window.removeEventListener("keydown", key);
      window.removeEventListener("pointerdown", click);
    };
  }, [open]);

  const cities = CITIES.filter((c) => hotels.some((h) => h.city === c.id));
  const inArea = cur ? hotels.filter((h) => cur.cities.includes(h.city)) : [];
  const gap = narrow ? 13 : 16;
  const countIn = (a: Area) =>
    hotels.filter((h) => a.cities.includes(h.city)).length;
  const shown =
    cur ?? (hoverArea ? AREAS.find((a) => a.id === hoverArea) : undefined);
  const count = shown ? countIn(shown) : hotels.length;

  return (
    <div className={cx("@container", className)}>
      <div className="grid items-start gap-4 @3xl:grid-cols-[minmax(0,1fr)_280px]">
        <div className="relative overflow-hidden rounded-[24px] bg-surface-sunken ring-1 ring-line">
          <div className="pointer-events-none absolute inset-x-0 top-0 z-40 flex items-center gap-2.5 p-3">
            {cur && (
              <button
                type="button"
                onClick={() => go(null)}
                className="glass pointer-events-auto inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full pl-2.5 pr-3.5 text-[13px] font-semibold text-ink shadow-card anim-pop-in hover:bg-surface"
              >
                <ArrowLeft className="size-4" aria-hidden />
                Весь Казахстан
              </button>
            )}
            <p
              aria-live="polite"
              className="min-w-0 truncate text-[13px] font-semibold text-ink-muted"
            >
              {shown ? shown.name : "Казахстан"} ·{" "}
              <span className="tabular">{count}</span> {hotelsWord(count)}
            </p>
          </div>

          <div
            ref={pane}
            className="relative aspect-[4/3] w-full select-none sm:aspect-[16/9]"
            onPointerDown={(e) => e.target === e.currentTarget && setOpen(null)}
          >
            {size.w > 0 && (
              <svg
                viewBox={vb.join(" ")}
                preserveAspectRatio="none"
                className="absolute inset-0 size-full"
                aria-hidden
              >
                {REGIONS.map((r) => {
                  const a = areaOfRegion(r.id);
                  const mine = !!cur && cur.regions.includes(r.id);
                  const isCity = r.id === "astana" || r.id === "almaty";
                  return (
                    <path
                      key={r.id}
                      d={r.d}
                      vectorEffect="non-scaling-stroke"
                      strokeWidth={isCity ? 1 : 1.5}
                      strokeLinejoin="round"
                      onPointerEnter={() => !cur && a && setHoverArea(a.id)}
                      onPointerLeave={() =>
                        !cur && setHoverArea((v) => (v === a?.id ? null : v))
                      }
                      onClick={() => !cur && a && go(a.id)}
                      className={cx(
                        "stroke-surface-sunken transition-[fill,opacity] duration-300",
                        cur
                          ? mine
                            ? isCity
                              ? TINT_CITY
                              : TINT
                            : "fill-surface-muted opacity-50"
                          : a
                            ? cx(
                                "cursor-pointer",
                                hoverArea === a.id ? TINT_HOT : TINT,
                              )
                            : "fill-surface-muted",
                      )}
                    />
                  );
                })}
              </svg>
            )}

            {/* whole country: one marker per city with its number of hotels */}
            {size.w > 0 &&
              !cur &&
              cities.map((c) => {
                const [x, y] = toScreen(c.lng, c.lat);
                const n = hotels.filter((h) => h.city === c.id).length;
                const a = areaOfCity(c.id);
                const d = Math.round(
                  Math.min(40, 20 + Math.sqrt(n) * 4) * (narrow ? 0.8 : 1),
                );
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => go(a.id)}
                    onPointerEnter={() => setHoverArea(a.id)}
                    onPointerLeave={() =>
                      setHoverArea((v) => (v === a.id ? null : v))
                    }
                    onFocus={() => setHoverArea(a.id)}
                    onBlur={() => setHoverArea(null)}
                    aria-label={`${c.name}: ${n} ${hotelsWord(n)}. Открыть область`}
                    className="group absolute z-10 -translate-x-1/2 -translate-y-1/2 rounded-full anim-pop-in"
                    style={{ left: x, top: y }}
                  >
                    <span
                      className="grid place-items-center rounded-full bg-ink font-bold tabular text-canvas shadow-[0_6px_16px_-6px_rgba(0,0,0,0.55)] ring-2 ring-surface transition-transform duration-200 group-hover:scale-110 group-focus-visible:scale-110"
                      style={{
                        width: d,
                        height: d,
                        fontSize: narrow ? 11 : 12.5,
                      }}
                    >
                      {n}
                    </span>
                    <span
                      className={cx(
                        "pointer-events-none absolute whitespace-nowrap text-[11px] font-semibold text-ink sm:text-[12.5px]",
                        c.id === "turkistan"
                          ? "right-full top-1/2 mr-1.5 -translate-y-1/2"
                          : "left-1/2 top-full mt-1 -translate-x-1/2",
                      )}
                    >
                      {c.name}
                    </span>
                  </button>
                );
              })}

            {/* one region: every hotel as a point around its city */}
            {size.w > 0 &&
              cur &&
              cur.cities.map((cid) => {
                const c = cityById[cid];
                const list = inArea
                  .filter((h) => h.city === cid)
                  .sort((a, b) =>
                    a.id === current ? -1 : b.id === current ? 1 : 0,
                  );
                const [x, y] = toScreen(c.lng, c.lat);
                const ring = gap * Math.sqrt(Math.max(0, list.length - 1)) + 10;
                return (
                  <div key={cid}>
                    <span
                      aria-hidden
                      className="pointer-events-none absolute z-[1] -translate-x-1/2 whitespace-nowrap text-[12.5px] font-semibold text-ink-muted anim-pop-in"
                      style={{ left: x, top: y + ring + 2 }}
                    >
                      {c.name}
                    </span>
                    {list.map((h, i) => {
                      const [dx, dy] = spread(i, gap);
                      const px = x + dx;
                      const py = y + dy;
                      const g = groupOf(h);
                      const isOpen = open === h.id;
                      const isCur = current === h.id;
                      const right = px > size.w * 0.6;
                      const below = py < size.h * 0.45;
                      return (
                        <div
                          key={h.id}
                          className={cx(
                            "absolute",
                            isOpen
                              ? "z-30"
                              : hover === h.id
                                ? "z-20"
                                : isCur
                                  ? "z-10"
                                  : "z-[2]",
                          )}
                          style={{ left: px, top: py }}
                        >
                          <button
                            type="button"
                            aria-label={`${h.name}, ${c.name}`}
                            aria-expanded={isOpen}
                            onPointerEnter={() => setHover(h.id)}
                            onPointerLeave={() =>
                              setHover((v) => (v === h.id ? null : v))
                            }
                            onFocus={() => setHover(h.id)}
                            onBlur={() =>
                              setHover((v) => (v === h.id ? null : v))
                            }
                            onClick={() => setOpen(isOpen ? null : h.id)}
                            className={cx(
                              "absolute -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-surface transition-transform duration-200 anim-pop-in",
                              isCur ? "size-[18px]" : "size-3",
                              (hover === h.id || isOpen) && "scale-150",
                            )}
                            style={{
                              animationDelay: `${200 + i * 20}ms`,
                              background:
                                h.status === "soon"
                                  ? "var(--color-surface)"
                                  : g.color,
                              boxShadow:
                                h.status === "soon"
                                  ? `inset 0 0 0 2.5px ${g.color}`
                                  : undefined,
                            }}
                          >
                            {isCur && (
                              <span
                                className="absolute inset-0 animate-ping rounded-full opacity-40"
                                style={{ background: g.color }}
                                aria-hidden
                              />
                            )}
                          </button>

                          {hover === h.id && !isOpen && (
                            <span className="glass pointer-events-none absolute bottom-3 left-0 -translate-x-1/2 whitespace-nowrap rounded-full px-3 py-1.5 text-[12.5px] font-semibold text-ink shadow-card anim-pop-in">
                              {h.name}
                            </span>
                          )}

                          {isOpen && !narrow && (
                            <Card
                              h={h}
                              className={cx(
                                right ? "right-2" : "left-2",
                                below ? "top-2" : "bottom-2",
                              )}
                              style={{
                                transformOrigin: `${right ? "right" : "left"} ${below ? "top" : "bottom"}`,
                              }}
                            />
                          )}
                        </div>
                      );
                    })}
                  </div>
                );
              })}

            {narrow && open && (
              <Card
                h={hotels.find((h) => h.id === open)!}
                className="bottom-2 left-1/2 -ml-[98px]"
                style={{ transformOrigin: "center bottom" }}
              />
            )}
          </div>
        </div>

        <aside
          aria-label={cur ? `Отели: ${cur.name}` : "Области с отелями"}
          className="max-h-[340px] min-w-0 overflow-y-auto @3xl:max-h-[min(70vh,540px)]"
        >
          {cur ? (
            <ul key={cur.id} className="flex flex-col gap-0.5">
              {cur.cities.flatMap((cid) =>
                inArea
                  .filter((h) => h.city === cid)
                  .map((h, i) => (
                    <li
                      key={h.id}
                      className="anim-pop-in"
                      style={{ animationDelay: `${120 + i * 25}ms` }}
                    >
                      {i === 0 && cur.cities.length > 1 && (
                        <p className="px-2 pb-1 pt-2 text-[12.5px] font-semibold text-ink-subtle">
                          {cityById[cid].name}
                        </p>
                      )}
                      <Link
                        to={`/brands/${h.id}`}
                        onPointerEnter={() => setHover(h.id)}
                        onPointerLeave={() =>
                          setHover((v) => (v === h.id ? null : v))
                        }
                        aria-current={h.id === current ? "page" : undefined}
                        className={cx(
                          "flex items-center gap-3 rounded-[16px] p-1.5 pr-3 transition-colors hover:bg-surface-muted",
                          (hover === h.id || h.id === current) &&
                            "bg-surface-muted",
                        )}
                      >
                        <BrandLogo
                          brand={h.brand}
                          size="sm"
                          className="w-[72px] shrink-0"
                        />
                        <span className="min-w-0 flex-1 text-[13.5px] font-semibold leading-snug text-ink">
                          {h.name}
                          {h.status === "soon" && (
                            <span className="font-medium text-ink-subtle">
                              {" "}
                              · скоро
                            </span>
                          )}
                          {h.id === current && (
                            <span className="font-medium text-accent-text">
                              {" "}
                              · ты здесь
                            </span>
                          )}
                        </span>
                      </Link>
                    </li>
                  )),
              )}
            </ul>
          ) : (
            <ul className="grid grid-cols-2 gap-0.5 @3xl:grid-cols-1">
              {AREAS.map((a) => (
                <li key={a.id}>
                  <button
                    type="button"
                    onClick={() => go(a.id)}
                    onPointerEnter={() => setHoverArea(a.id)}
                    onPointerLeave={() =>
                      setHoverArea((v) => (v === a.id ? null : v))
                    }
                    className={cx(
                      "flex w-full items-center justify-between gap-3 rounded-[14px] px-3 py-2.5 text-left text-[14px] font-semibold text-ink transition-colors hover:bg-surface-muted",
                      hoverArea === a.id && "bg-surface-muted",
                    )}
                  >
                    <span className="min-w-0">
                      {a.cities.map((c) => cityById[c].name).join(", ")}
                    </span>
                    <span className="shrink-0 tabular text-ink-subtle">
                      {countIn(a)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </aside>
      </div>
    </div>
  );
}

function Card({
  h,
  className,
  style,
}: {
  h: Hotel;
  className?: string;
  style?: React.CSSProperties;
}) {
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
      <span className="text-[14px] font-semibold leading-tight text-ink">
        {h.name}
      </span>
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
