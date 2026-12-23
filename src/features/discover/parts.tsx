import { isEn, lcFirst } from "@/i18n/runtime";
import { useState } from "react";
import { Link } from "react-router";
import type { Vacancy } from "@/domain/types";
import { FAMOUS, FAMOUS_NOTE, MARKET_JOBS, NEIGHBOUR_PHOTO, type Profession, type Riasec } from "@/data/discovery";
import { roleById, type RoleId } from "@/data/paths";
import { roleVacancies, salaryRange } from "@/engine/path";
import { STRENGTH_LABEL, type ProfFit } from "@/engine/discovery";
import { ArrowRight, Check, ChevronDown, Heart } from "@/ui/icons";
import { cx } from "@/ui/primitives";

export const profPhoto = (p: Profession) => (p.path ? roleById[p.id as RoleId]?.photo : NEIGHBOUR_PHOTO[p.id]) ?? "/assets/photos/service-mosaic.webp";

/** Только открытые вакансии наших ролей; город — как человек указал. Соседние профессии: вакансий у нас нет. */
export function profVacancies(p: Profession, vacancies: Vacancy[], city?: string): Vacancy[] {
  if (!p.path) return [];
  const all = roleVacancies(roleById[p.id as RoleId], vacancies);
  return city ? all.filter((v) => v.city.includes(city)) : all;
}
export const marketJobs = (p: Profession, city?: string) => MARKET_JOBS.filter((j) => j.prof === p.id && (!city || j.city === city));
/** Зарплата — только из открытых вакансий (наших и других компаний); нет вакансий — нет цифры. */
export function profPay(p: Profession, vacancies: Vacancy[]): { min: number; max: number } | null {
  const own = p.path ? salaryRange(roleById[p.id as RoleId], vacancies) : null;
  const ms = marketJobs(p);
  const mins = [...(own ? [own.min] : []), ...ms.map((j) => j.min)];
  const maxs = [...(own ? [own.max] : []), ...ms.map((j) => j.max)];
  return mins.length ? { min: Math.min(...mins), max: Math.max(...maxs) } : null;
}
export const money = (n: number) => `${Math.round(n / 1000)}${isEn ? "," : " "}000 ₸`;
export const vacWord = (n: number) => ((isEn ? n === 1 : n % 10 === 1 && n % 100 !== 11) ? "вакансия" : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? "вакансии" : "вакансий");
export const profWord = (n: number) => ((isEn ? n === 1 : n % 10 === 1 && n % 100 !== 11) ? "профессия" : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? "профессии" : "профессий");

/** Одна профессия: сила совпадения словами, почему, зарплата; раскрывается — описание и вакансии. */
export function ProfRow({ f, n, liked, vacancies, city, onPath, compact }: { f: ProfFit; n?: number; liked?: boolean; vacancies: Vacancy[]; city?: string; onPath?: () => void; compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const pay = profPay(f.prof, vacancies);
  const list = profVacancies(f.prof, vacancies, city);
  const market = marketJobs(f.prof);
  const id = `prof-${f.prof.id}`;
  return (
    <li className="rounded-[22px] bg-surface shadow-card">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls={id} className="flex w-full gap-3 rounded-[22px] p-3 text-left hover:bg-surface-sunken/50 sm:p-4">
        <img src={profPhoto(f.prof)} alt="" className="size-16 shrink-0 rounded-[16px] object-cover sm:size-[72px]" />
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5 text-[12.5px] font-semibold text-ink-subtle">
            {n !== undefined && <span className="tabular-nums">{n}.</span>}
            <span>{STRENGTH_LABEL[f.strength]}</span>
            {liked && (
              <span className="inline-flex items-center gap-1 text-ink">
                · <Heart className="size-3.5 text-accent" weight="fill" /> мэтч
              </span>
            )}
          </span>
          <span className="mt-0.5 block font-display text-[17px] leading-tight font-bold tracking-tight">{f.prof.title}</span>
          {!compact && <span className="mt-0.5 block text-[13.5px] leading-snug text-ink-muted">{f.reasons[0] ?? f.prof.day}</span>}
          <span className="mt-1.5 block text-[13px] font-semibold">{pay ? `${money(pay.min)} – ${money(pay.max)}` : "Зарплата: нет данных"}</span>
        </span>
        <ChevronDown className={cx("mt-1 size-5 shrink-0 text-ink-subtle transition-transform duration-300", open && "rotate-180")} />
      </button>
      {open && (
        <div id={id} className="anim-rise border-t border-line px-4 pb-4 pt-3 sm:px-5">
          <p className="text-[15px] leading-snug">{f.prof.day}.</p>
          {f.reasons.slice(1).map((r) => (
            <p key={r} className="mt-1.5 flex gap-2 text-[13.5px] text-ink-muted">
              <Check className="mt-0.5 size-4 shrink-0" /> {r}
            </p>
          ))}
          {f.watch && <p className="mt-1.5 text-[13.5px] text-ink-subtle">На что посмотреть: {lcFirst(f.watch)}</p>}
          {f.prof.path && (
            <>
              <h4 className="mt-4 text-[13px] font-semibold text-ink-subtle">{list.length ? `В Guestra: ${list.length} ${vacWord(list.length)}${city ? ` · ${city}` : ""}` : `В Guestra вакансий${city ? ` в городе ${city}` : ""} пока нет`}</h4>
              {list.length > 0 && (
                <ul className="mt-2 flex flex-col gap-1.5">
                  {list.slice(0, 3).map((v) => (
                    <li key={v.id}>
                      <Link to={`/talent/vacancy/${v.id}`} className="flex items-center gap-3 rounded-[16px] bg-surface-muted p-2.5 hover:bg-surface-sunken">
                        <img src={v.photo} alt="" className="size-11 shrink-0 rounded-[12px] object-cover" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[14px] font-semibold">{v.title}</span>
                          <span className="block truncate text-[12.5px] text-ink-muted">
                            {v.place} · {v.city} · {v.salary}
                          </span>
                        </span>
                        <ArrowRight className="size-4 shrink-0" />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
          {market.length > 0 && (
            <>
              <h4 className="mt-4 text-[13px] font-semibold text-ink-subtle">Другие компании</h4>
              <ul className="mt-2 flex flex-col gap-1.5">
                {market.map((j) => (
                  <li key={j.id}>
                    <Link to={`/talent/vacancy/mk-${j.id}`} className="flex items-center gap-3 rounded-[16px] border border-line p-3 hover:bg-surface-sunken">
                      <span className="min-w-0 flex-1">
                        <span className="block text-[14px] font-semibold">{j.title}</span>
                        <span className="block text-[12.5px] text-ink-muted">
                          {j.company} · {j.city} · {money(j.min)} – {money(j.max)}
                        </span>
                        <span className="mt-1 block text-[13px] leading-snug">{j.summary}</span>
                      </span>
                      <ArrowRight className="size-4 shrink-0" />
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}
          {f.prof.id === "fo" && (
            <Link to="/day/fo" className="mt-3 flex h-11 w-full items-center justify-center rounded-full bg-accent text-[14.5px] font-semibold text-accent-ink">
              Попробовать один день
            </Link>
          )}
          {onPath && f.prof.path && (
            <button type="button" onClick={onPath} className="mt-3 h-11 w-full rounded-full bg-ink text-[14.5px] font-semibold text-canvas hover:opacity-90">
              Начать путь
            </button>
          )}
          {!f.prof.path && <p className="mt-3 text-[13px] text-ink-subtle">Пути в Guestra для этой профессии пока нет — только вакансии других компаний.</p>}
        </div>
      )}
    </li>
  );
}

/** «Похожий склад»: известные люди, которых зажигало то же. Вертикальные карточки с портретами. */
export function Famous({ type, className }: { type: Riasec; className?: string }) {
  return (
    <div className={className}>
      <ul className="grid grid-cols-2 gap-2.5">
        {FAMOUS[type].map((p, i) => (
          <li key={p.name} className="anim-rise relative aspect-[3/4] overflow-hidden rounded-[22px] bg-brand-900 shadow-card" style={{ animationDelay: `${250 + i * 180}ms` }}>
            <img src={p.photo} alt={p.name} className="absolute inset-0 size-full object-cover object-top" />
            <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
            <span className="absolute inset-x-0 bottom-0 p-3.5 text-white">
              <span className="block font-display text-[18px] leading-tight font-bold">{p.name}</span>
              <span className="mt-1 block text-[13px] leading-snug text-white/85">{p.fact}</span>
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-[12px] text-ink-subtle">{FAMOUS_NOTE}</p>
    </div>
  );
}
