import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Link, useSearchParams } from "react-router";
import { ArrowRight, X } from "@/ui/icons";
import { cx } from "@/ui/primitives";
import { CITY_FILTER, GROUPS, HOTELS, brandById, brandOf, cityById, type CityId, type GroupId, type Hotel } from "@/data/hotels";
import { BrandLogo, GroupLogo } from "./BrandLogo";
import { KzMap, areaOfCity } from "./KzMap";

/*
 * «Бренды»: hotel chains in Kazakhstan. A city filter on top. With «Все города» every chain is a tile;
 * a tap grows the tile in place into the chain's hotels, so nothing opens far below. With a city chosen
 * the city's hotels are listed under their chains right away, and the map flies to that region.
 * State lives in the URL (?city=…&group=…), so links and «Назад» keep the choice.
 */

const hotelsWord = (n: number) => {
  const m10 = n % 10;
  const m100 = n % 100;
  return `${n} ${m10 === 1 && m100 !== 11 ? "отель" : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? "отеля" : "отелей"}`;
};

/** Runs a layout change as a view transition where the browser has one, so tiles glide to their new places. */
function morph(update: () => void) {
  const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown };
  if (!doc.startViewTransition || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return update();
  doc.startViewTransition(() => flushSync(update));
}

export function BrandsPage() {
  const [params, setParams] = useSearchParams();
  const city = (params.get("city") as CityId | null) ?? "all";
  const [group, setGroup] = useState<GroupId | null>(params.get("group") as GroupId | null);
  const tiles = useRef<Partial<Record<GroupId, HTMLLIElement | null>>>({});

  const setUrl = (k: "city" | "group", v: string | null) =>
    setParams(
      (p) => {
        const n = new URLSearchParams(p);
        if (v) n.set(k, v);
        else n.delete(k);
        if (k === "city") n.delete("group");
        return n;
      },
      { replace: true, preventScrollReset: true },
    );

  const toggle = (id: GroupId) => {
    const next = group === id ? null : id;
    morph(() => setGroup(next));
    setUrl("group", next);
  };

  // keep the grown tile in view: its top lands under the city chips
  useEffect(() => {
    if (!group) return;
    const el = tiles.current[group];
    if (!el) return;
    const t = window.setTimeout(() => {
      const top = el.getBoundingClientRect().top;
      if (top < 110 || top > window.innerHeight * 0.55) el.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);
    return () => window.clearTimeout(t);
  }, [group]);

  const inCity = city === "all" ? HOTELS : HOTELS.filter((h) => h.city === city);
  const groups = GROUPS.filter((g) => inCity.some((h) => brandOf(h).group === g.id));

  return (
    <div className="mx-auto max-w-[1240px] pb-12">
      <h1 className="pt-2 font-display text-[34px] font-bold leading-tight tracking-tight text-ink md:text-[44px]">Бренды</h1>

      <nav aria-label="Город" className="no-scrollbar sticky top-[52px] z-20 -mx-4 mt-4 overflow-x-auto bg-canvas/80 px-4 py-2 backdrop-blur-xl lg:top-0 lg:mx-0 lg:px-0">
        <ul className="flex w-max gap-1.5">
          {[{ id: "all" as const, name: "Все города", count: HOTELS.length }, ...CITY_FILTER].map((c) => {
            const on = city === c.id;
            return (
              <li key={c.id}>
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => {
                    setGroup(null);
                    setUrl("city", c.id === "all" ? null : c.id);
                  }}
                  className={cx(
                    "inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-[14px] font-semibold shadow-card transition-colors",
                    on ? "bg-ink text-canvas" : "bg-surface text-ink hover:bg-surface-muted",
                  )}
                >
                  {c.name}
                  <span className={cx("tabular text-[12.5px]", on ? "text-canvas/70" : "text-ink-subtle")}>{c.count}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      {city === "all" ? (
        <ul className="mt-5 grid grid-flow-row-dense grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-3">
          {groups.map((g) => {
            const on = group === g.id;
            const n = HOTELS.filter((h) => brandOf(h).group === g.id).length;
            return (
              <li
                key={g.id}
                ref={(el) => {
                  tiles.current[g.id] = el;
                }}
                className={cx("scroll-mt-32", on && "col-span-full")}
                style={{ viewTransitionName: `chain-${g.id}`, viewTransitionClass: "chain" } as React.CSSProperties}
              >
                {on ? (
                  <ChainOpen id={g.id} onClose={() => toggle(g.id)} />
                ) : (
                  <button
                    type="button"
                    aria-expanded={false}
                    onClick={() => toggle(g.id)}
                    className="group flex h-full w-full flex-col gap-3 rounded-[24px] bg-surface p-2.5 text-left shadow-card transition-[transform,box-shadow] duration-300 hover:-translate-y-0.5 hover:shadow-[0_14px_40px_-16px_rgba(0,0,0,0.3)] sm:rounded-[28px] sm:p-3"
                  >
                    <GroupLogo group={g.id} size="lg" className="h-20 w-full sm:h-24" />
                    <span className="flex items-baseline justify-between gap-3 px-1.5 pb-1">
                      <span className="font-display text-[15px] font-bold leading-tight text-ink sm:text-[18px]">{g.name}</span>
                      <span className="shrink-0 text-[13px] font-semibold tabular text-ink-subtle">{n}</span>
                    </span>
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <div id="hotels" className="mt-5 flex flex-col gap-8">
          {groups.map((g) => (
            <section key={g.id} aria-label={g.name}>
              <GroupLogo group={g.id} size="sm" className="w-[132px]" />
              <HotelGrid hotels={inCity.filter((h) => brandOf(h).group === g.id)} className="mt-3" />
            </section>
          ))}
        </div>
      )}

      <section aria-labelledby="map-h" className="mt-14">
        <h2 id="map-h" className="font-display text-[26px] font-bold tracking-tight text-ink md:text-[30px]">
          На карте
        </h2>
        <KzMap hotels={HOTELS} area={city === "all" ? null : areaOfCity(city).id} className="mt-4" />
      </section>
    </div>
  );
}

/** A chain tile, grown: its hotels grouped by brand. */
function ChainOpen({ id, onClose }: { id: GroupId; onClose: () => void }) {
  const g = GROUPS.find((x) => x.id === id)!;
  const list = HOTELS.filter((h) => brandOf(h).group === id);
  const brands = [...new Set(list.map((h) => h.brand))];
  return (
    <section aria-label={g.name} className="rounded-[28px] bg-surface p-3 shadow-[0_20px_60px_-28px_rgba(0,0,0,0.35)] ring-1 ring-line sm:p-4">
      <div className="flex items-center gap-3 sm:gap-4">
        <GroupLogo group={g.id} size="md" className="w-[132px] shrink-0 sm:w-[168px]" />
        <p className="min-w-0 flex-1">
          <span className="block font-display text-[19px] font-bold leading-tight text-ink sm:text-[22px]">{g.name}</span>
          <span className="text-[13px] font-semibold tabular text-ink-subtle">{hotelsWord(list.length)}</span>
        </p>
        <button
          type="button"
          onClick={onClose}
          aria-expanded
          aria-label={`Свернуть ${g.name}`}
          className="grid size-10 shrink-0 place-items-center rounded-full bg-surface-muted text-ink transition-colors hover:bg-line"
        >
          <X className="size-5" aria-hidden />
        </button>
      </div>
      <div className="mt-4 flex flex-col gap-4">
        {brands.map((b) => (
          <div key={b}>
            <p className="px-1.5 text-[13px] font-semibold text-ink-subtle">{brandById[b].name}</p>
            <HotelGrid hotels={list.filter((h) => h.brand === b)} className="mt-1.5" />
          </div>
        ))}
      </div>
    </section>
  );
}

export function HotelGrid({ hotels, className }: { hotels: Hotel[]; className?: string }) {
  return (
    <ul className={cx("grid gap-2 sm:grid-cols-2 lg:grid-cols-3", className)}>
      {hotels.map((h) => (
        <li key={h.id}>
          <HotelTile h={h} />
        </li>
      ))}
    </ul>
  );
}

function HotelTile({ h }: { h: Hotel }) {
  return (
    <Link
      to={`/brands/${h.id}`}
      className="group flex h-full items-center gap-3 rounded-[20px] bg-surface-sunken p-2 pr-3 ring-1 ring-line transition-[background-color,box-shadow] duration-200 hover:bg-surface hover:shadow-card"
    >
      <BrandLogo brand={h.brand} size="sm" className="h-12 w-[92px] shrink-0" />
      <span className="min-w-0 flex-1">
        <span className="block text-[14px] font-semibold leading-snug text-ink">{h.name}</span>
        <span className="text-[12.5px] text-ink-subtle">
          {cityById[h.city].name}
          {h.status === "soon" && <> · скоро{h.opens ? `, ${h.opens}` : ""}</>}
        </span>
      </span>
      <ArrowRight className="size-4 shrink-0 text-ink-subtle transition-transform group-hover:translate-x-0.5 group-hover:text-ink" aria-hidden />
    </Link>
  );
}
