import { useEffect, useRef } from "react";
import { Link, useSearchParams } from "react-router";
import { ArrowRight, X } from "@/ui/icons";
import { cx } from "@/ui/primitives";
import { BRANDS, CITY_FILTER, GROUPS, HOTELS, brandById, brandOf, cityById, type CityId, type GroupId, type Hotel } from "@/data/hotels";
import { BrandLogo, GroupLogo } from "./BrandLogo";
import { KzMap } from "./KzMap";

/*
 * «Бренды» (Phase 11): hotel chains in Kazakhstan. A city filter on top; with «Все города» the chains
 * are tiles, a tap opens the chain's hotels grouped by brand; with a city chosen the hotels of that
 * city are listed under their chains right away. Every hotel opens its onboarding page.
 * State lives in the URL (?city=…&group=…), so links and «Назад» keep the choice.
 */

const plural = (n: number, one: string, few: string, many: string) => {
  const m10 = n % 10;
  const m100 = n % 100;
  return m10 === 1 && m100 !== 11 ? one : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? few : many;
};
const hotelsWord = (n: number) => `${n} ${plural(n, "отель", "отеля", "отелей")}`;

export function BrandsPage() {
  const [params, setParams] = useSearchParams();
  const city = (params.get("city") as CityId | null) ?? "all";
  const group = params.get("group") as GroupId | null;
  const panel = useRef<HTMLDivElement>(null);

  const set = (k: "city" | "group", v: string | null) =>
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

  useEffect(() => {
    if (group && city === "all") panel.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [group, city]);

  const inCity = city === "all" ? HOTELS : HOTELS.filter((h) => h.city === city);
  const groups = GROUPS.filter((g) => inCity.some((h) => brandOf(h).group === g.id));
  const open = HOTELS.filter((h) => h.status === "open");

  return (
    <div className="mx-auto max-w-[1240px] pb-12">
      <header className="pt-2">
        <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-ink-subtle">Онбординг</p>
        <h1 className="mt-1 font-display text-[34px] font-bold leading-tight tracking-tight text-ink md:text-[44px]">Бренды</h1>
        <p className="mt-2 max-w-[62ch] text-[16px] leading-relaxed text-ink-muted">
          Гостиничные сети Казахстана: кто в какой сети и где работает. Выбери сеть или город — и открой онбординг отеля.
        </p>
        <p className="mt-3 text-[14px] font-semibold text-ink">
          {GROUPS.length} сетей · {BRANDS.filter((b) => HOTELS.some((h) => h.brand === b.id)).length} брендов · {hotelsWord(open.length)} работают
          <span className="font-normal text-ink-subtle"> · ещё {HOTELS.length - open.length} скоро</span>
        </p>
      </header>

      <nav aria-label="Город" className="no-scrollbar sticky top-[52px] z-20 -mx-4 mt-6 overflow-x-auto bg-canvas/80 px-4 py-2 backdrop-blur-xl lg:top-0 lg:mx-0 lg:px-0">
        <ul className="flex w-max gap-1.5">
          {[{ id: "all" as const, name: "Все города", count: HOTELS.length }, ...CITY_FILTER].map((c) => {
            const on = city === c.id;
            return (
              <li key={c.id}>
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => set("city", c.id === "all" ? null : c.id)}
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
        <>
          <ul className="mt-6 grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-3">
            {groups.map((g) => {
              const list = HOTELS.filter((h) => brandOf(h).group === g.id);
              const brands = [...new Set(list.map((h) => h.brand))];
              const on = group === g.id;
              return (
                <li key={g.id}>
                  <button
                    type="button"
                    aria-expanded={on}
                    aria-controls="group-panel"
                    onClick={() => set("group", on ? null : g.id)}
                    className={cx(
                      "group flex h-full w-full flex-col gap-3 rounded-[24px] p-2.5 text-left shadow-card transition-all duration-300 sm:gap-4 sm:rounded-[28px] sm:p-4",
                      on ? "bg-accent-soft ring-2 ring-accent" : "bg-surface hover:-translate-y-0.5 hover:shadow-[0_14px_40px_-16px_rgba(0,0,0,0.3)]",
                    )}
                  >
                    <GroupLogo group={g.id} size="lg" className="h-16 w-full sm:h-20" />
                    <span className="px-1">
                      <span className="flex flex-col gap-x-3 sm:flex-row sm:items-baseline sm:justify-between">
                        <span className="font-display text-[16px] font-bold leading-tight text-ink sm:text-[19px]">{g.name}</span>
                        <span className="shrink-0 text-[13px] font-semibold tabular text-ink-subtle">{hotelsWord(list.length)}</span>
                      </span>
                      <span className="mt-0.5 hidden text-[13px] text-ink-subtle sm:block">{g.country}</span>
                      <span className="mt-3 hidden flex-wrap gap-1 sm:flex">
                        {brands.map((b) => (
                          <span key={b} className="rounded-full bg-surface-muted px-2.5 py-1 text-[12px] font-medium text-ink">
                            {brandById[b].name}
                          </span>
                        ))}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>

          <div ref={panel} id="group-panel" className="scroll-mt-28">
            {group && <GroupPanel key={group} id={group} onClose={() => set("group", null)} />}
          </div>
        </>
      ) : (
        <div className="mt-6 flex flex-col gap-10">
          <p className="text-[15px] text-ink-muted">
            {cityById[city].name}: {hotelsWord(inCity.length)} в {groups.length} {plural(groups.length, "сети", "сетях", "сетях")}
          </p>
          {groups.map((g) => (
            <section key={g.id} aria-labelledby={`g-${g.id}`}>
              <div className="flex items-center gap-3">
                <GroupLogo group={g.id} size="sm" className="w-[120px] shrink-0" />
                <h2 id={`g-${g.id}`} className="font-display text-[21px] font-bold tracking-tight text-ink">
                  {g.name}
                </h2>
              </div>
              <HotelGrid hotels={inCity.filter((h) => brandOf(h).group === g.id)} className="mt-4" />
            </section>
          ))}
        </div>
      )}

      <section aria-labelledby="map-h" className="mt-14">
        <h2 id="map-h" className="font-display text-[26px] font-bold tracking-tight text-ink md:text-[30px]">
          На карте
        </h2>
        <p className="mt-1 text-[14px] text-ink-muted">Наведи на точку — увидишь отель. Нажми — откроется карточка, ещё раз — онбординг.</p>
        <div className="mt-5 rounded-[28px] bg-surface p-3 shadow-card sm:p-6">
          <KzMap hotels={HOTELS} city={city} />
          <Legend />
        </div>
      </section>
    </div>
  );
}

function GroupPanel({ id, onClose }: { id: GroupId; onClose: () => void }) {
  const g = GROUPS.find((x) => x.id === id)!;
  const list = HOTELS.filter((h) => brandOf(h).group === id);
  const brands = [...new Set(list.map((h) => h.brand))];
  return (
    <section aria-labelledby="gp-h" className="mt-4 rounded-[32px] bg-surface-sunken p-4 ring-1 ring-line anim-pop-in md:p-6">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <h2 id="gp-h" className="font-display text-[24px] font-bold tracking-tight text-ink">
            {g.name}
          </h2>
          <p className="mt-1 max-w-[70ch] text-[14.5px] leading-relaxed text-ink-muted">{g.lead}</p>
        </div>
        <button type="button" onClick={onClose} aria-label="Свернуть сеть" className="grid size-10 shrink-0 place-items-center rounded-full bg-surface text-ink shadow-card hover:bg-surface-muted">
          <X className="size-5" aria-hidden />
        </button>
      </div>
      <div className="mt-6 flex flex-col gap-7">
        {brands.map((b) => (
          <div key={b}>
            <p className="text-[13px] font-semibold uppercase tracking-[0.06em] text-ink-subtle">
              {brandById[b].name} · {brandById[b].segment}
            </p>
            <HotelGrid hotels={list.filter((h) => h.brand === b)} className="mt-2.5" />
          </div>
        ))}
      </div>
    </section>
  );
}

export function HotelGrid({ hotels, className }: { hotels: Hotel[]; className?: string }) {
  return (
    <ul className={cx("grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4", className)}>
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
      className="group flex h-full flex-col gap-3 rounded-[24px] bg-surface p-3 shadow-card transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_14px_40px_-16px_rgba(0,0,0,0.3)]"
    >
      <BrandLogo brand={h.brand} className="w-full" />
      <span className="flex flex-1 flex-col px-1">
        <span className="text-[15px] font-semibold leading-snug text-ink">{h.name}</span>
        <span className="mt-0.5 text-[13px] text-ink-subtle">
          {cityById[h.city].name} · {brandOf(h).segment}
        </span>
        <span className="mt-auto flex items-center justify-between gap-2 pt-3">
          {h.status === "soon" ? (
            <span className="rounded-full bg-surface-muted px-2.5 py-1 text-[12px] font-semibold text-ink">Скоро · {h.opens ?? "срок уточняется"}</span>
          ) : (
            <span className="text-[13px] font-semibold text-accent-text">Онбординг</span>
          )}
          <ArrowRight className="size-4 text-ink-subtle transition-transform group-hover:translate-x-0.5 group-hover:text-ink" aria-hidden />
        </span>
      </span>
    </Link>
  );
}

export function Legend() {
  return (
    <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 px-1 text-[12.5px] text-ink-muted">
      {GROUPS.map((g) => (
        <li key={g.id} className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-full" style={{ background: g.color }} aria-hidden />
          {g.name}
        </li>
      ))}
      <li className="inline-flex items-center gap-1.5">
        <span className="size-2.5 rounded-full bg-surface ring-2 ring-ink-subtle" aria-hidden />
        Скоро откроется
      </li>
    </ul>
  );
}
