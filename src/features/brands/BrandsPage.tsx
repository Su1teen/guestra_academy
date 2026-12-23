import { isEn } from "@/i18n/runtime";
import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Link, useSearchParams } from "react-router";
import { ArrowLeft, ArrowRight, X } from "@/ui/icons";
import { cx } from "@/ui/primitives";
import { CITY_FILTER, CITY_PHOTOS, GROUPS, HOTELS, brandById, brandOf, cityById, groupOf, type CityId, type GroupId, type Hotel } from "@/data/hotels";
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
  return `${n} ${(isEn ? n === 1 : m10 === 1 && m100 !== 11) ? "отель" : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? "отеля" : "отелей"}`;
};

/** Runs a layout change as a view transition where the browser has one, so tiles glide to their new places. */
function morph(update: () => void) {
  const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown };
  if (!doc.startViewTransition || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return update();
  doc.startViewTransition(() => flushSync(update));
}

export function BrandsPage() {
  const [params, setParams] = useSearchParams();
  const asked = params.get("city") as CityId | null;
  const city = asked && cityById[asked] ? asked : "all";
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

      <CityPicker
        city={city}
        onPick={(id) => {
          setGroup(null);
          setUrl("city", id === "all" ? null : id);
        }}
      />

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
        <HotelRail key={city} city={city} hotels={inCity} />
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

/** Cities as photo cards in one row: the picture of the city, its name, how many hotels. */
function CityPicker({ city, onPick }: { city: CityId | "all"; onPick: (id: CityId | "all") => void }) {
  const items: { id: CityId | "all"; name: string; count: number }[] = [{ id: "all", name: "Все города", count: HOTELS.length }, ...CITY_FILTER];
  return (
    <nav aria-label="Город" className="no-scrollbar -mx-4 mt-4 snap-x scroll-px-4 overflow-x-auto px-4 py-1.5 lg:mx-0 lg:scroll-px-0 lg:px-0">
      <ul className="flex w-max gap-2.5">
        {items.map((c) => {
          const on = city === c.id;
          const photo = c.id === "all" ? undefined : CITY_PHOTOS[c.id]?.[0];
          return (
            <li key={c.id} className="snap-start">
              <button
                type="button"
                aria-pressed={on}
                onClick={() => onPick(c.id)}
                className={cx(
                  "group relative h-[88px] w-[136px] overflow-hidden rounded-[22px] text-left text-white shadow-card transition-[transform,box-shadow] duration-300 sm:h-[104px] sm:w-[168px]",
                  on ? "ring-2 ring-accent ring-offset-2 ring-offset-canvas" : "hover:-translate-y-0.5",
                )}
                style={photo ? undefined : { background: c.id === "all" ? "var(--color-ink)" : "linear-gradient(135deg, #4a5160, #1d1d1f)" }}
              >
                {photo && (
                  <img
                    src={photo.src.replace("/cities/", "/cities/thumb/")}
                    alt=""
                    loading="lazy"
                    className={cx("absolute inset-0 size-full object-cover transition-transform duration-700 group-hover:scale-105", !on && "saturate-[0.85]")}
                  />
                )}
                <span className={cx("absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-black/0 transition-opacity", on ? "opacity-100" : "opacity-90")} aria-hidden />
                <span className="absolute inset-x-3 bottom-2.5 flex items-end justify-between gap-2">
                  <span className="text-[15px] font-bold leading-tight tracking-tight sm:text-[16px]">{c.name}</span>
                  <span className="rounded-full bg-white/20 px-2 py-0.5 text-[12px] font-semibold tabular backdrop-blur">{c.count}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** The hotels of one city as a horizontal row of cards; arrows on wide screens, swipe on touch. */
function HotelRail({ city, hotels }: { city: CityId; hotels: Hotel[] }) {
  const row = useRef<HTMLUListElement>(null);
  const order = GROUPS.map((g) => g.id);
  const list = [...hotels].sort((a, b) => order.indexOf(groupOf(a).id) - order.indexOf(groupOf(b).id));
  const by = (dir: number) => row.current?.scrollBy({ left: dir * Math.max(240, row.current.clientWidth * 0.8), behavior: "smooth" });
  return (
    <section aria-label={`Отели: ${cityById[city].name}`} className="mt-5 anim-pop-in">
      <div className="flex items-center justify-between gap-3 px-0.5">
        <p className="font-display text-[22px] font-bold tracking-tight text-ink">
          {cityById[city].name} <span className="text-ink-subtle tabular">{list.length}</span>
        </p>
        {list.length > 3 && (
          <div className="hidden gap-1.5 md:flex">
            <button type="button" onClick={() => by(-1)} aria-label="Назад по списку" className="grid size-9 place-items-center rounded-full bg-surface text-ink shadow-card hover:bg-surface-muted">
              <ArrowLeft className="size-4" aria-hidden />
            </button>
            <button type="button" onClick={() => by(1)} aria-label="Дальше по списку" className="grid size-9 place-items-center rounded-full bg-surface text-ink shadow-card hover:bg-surface-muted">
              <ArrowRight className="size-4" aria-hidden />
            </button>
          </div>
        )}
      </div>
      <ul id="hotels" ref={row} className="no-scrollbar -mx-4 mt-3 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-3 pt-1 lg:mx-0 lg:scroll-px-0 lg:px-0">
        {list.map((h) => (
          <li key={h.id} className="w-[224px] shrink-0 snap-start sm:w-[248px]">
            <HotelCard h={h} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function HotelCard({ h }: { h: Hotel }) {
  return (
    <Link
      to={`/brands/${h.id}`}
      className="group flex h-full flex-col gap-3 rounded-[24px] bg-surface p-3 shadow-card transition-[transform,box-shadow] duration-300 hover:-translate-y-0.5 hover:shadow-[0_14px_40px_-16px_rgba(0,0,0,0.3)]"
    >
      <BrandLogo brand={h.brand} size="lg" className="w-full" />
      <span className="flex flex-1 flex-col px-1">
        <span className="text-[15px] font-semibold leading-snug text-ink">{h.name}</span>
        <span className="mt-0.5 text-[12.5px] text-ink-subtle">
          {groupOf(h).name}
          {h.status === "soon" && <> · скоро{h.opens ? `, ${h.opens}` : ""}</>}
        </span>
      </span>
    </Link>
  );
}
