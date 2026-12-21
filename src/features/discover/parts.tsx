import { useState } from "react";
import { Link } from "react-router";
import type { Vacancy } from "@/domain/types";
import { FAMOUS, FAMOUS_NOTE, LEVELS, MARKET_JOBS, NEIGHBOUR_PHOTO, PROFESSIONS, type Profession, type DSphereId, type Riasec } from "@/data/discovery";
import { roleById, type RoleId } from "@/data/paths";
import { roleVacancies, salaryRange } from "@/engine/path";
import { STRENGTH_LABEL, accuracy, accuracyLabel, doneCount, isOpen, nextUnlock, type Discovery, type ProfFit } from "@/engine/discovery";
import { Button } from "@/ui/primitives";
import { ArrowRight, Check, ChevronDown, Heart, Lock } from "@/ui/icons";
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
export const money = (n: number) => `${Math.round(n / 1000)} 000 ₸`;
export const vacWord = (n: number) => (n % 10 === 1 && n % 100 !== 11 ? "вакансия" : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? "вакансии" : "вакансий");
export const profWord = (n: number) => (n % 10 === 1 && n % 100 !== 11 ? "профессия" : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? "профессии" : "профессий");

/** «Точность портрета»: сколько уровней пройдено, без процентов (DESIGN-SYSTEM §11). */
export function AccuracyMeter({ d, className }: { d: Pick<Discovery, "done">; className?: string }) {
  const a = accuracy(d);
  return (
    <div className={className}>
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-[14px] font-semibold">{accuracyLabel(a)}</p>
        <p className="text-[13px] tabular-nums text-ink-subtle">
          {doneCount(d)} из {LEVELS.length} разделов
        </p>
      </div>
      <div className="mt-2 flex gap-1" aria-hidden>
        {LEVELS.map((l) => (
          <span key={l.id} className={cx("h-1.5 rounded-full transition-colors duration-700", d.done[l.id] ? "bg-ink" : "bg-line-strong")} style={{ flex: l.weight }} />
        ))}
      </div>
    </div>
  );
}

/**
 * Дерево растёт с разделами: ствол, ветки-сферы и листья-профессии (1, мэтчи закрашены) →
 * корни-ценности (2) → плоды-сила (3) → крона-направления (4). Закрытое — пунктиром.
 */
export function GrowthTree({ d, spheres, leaves, fresh, className }: { d: Pick<Discovery, "done">; spheres: { id: DSphereId; name: string }[]; leaves: { id: string; mutual: boolean }[]; fresh?: string; className?: string }) {
  const has = (id: keyof Discovery["done"]) => !!d.done[id];
  const g = (id: string) => (fresh === id ? "anim-grow" : "");
  const l = (id: string) => (fresh === id ? "anim-leaf" : "");
  const B = ["M120 120 C 104 98, 84 88, 60 80", "M120 112 C 136 92, 156 82, 180 76"];
  const leafPos = [[52, 68], [74, 60], [120, 40], [168, 58], [188, 70]];
  return (
    <figure className={cx("relative mx-auto w-full max-w-[300px]", className)}>
      <svg viewBox="0 0 240 170" className="w-full" role="img" aria-label={`Твоё дерево: ${spheres.map((s) => s.name).join(", ") || "пока росток"}`}>
        {/* крона-характер */}
        <circle cx="120" cy="62" r="56" className={cx("fill-none", has("directions") ? "stroke-accent" : "stroke-line", l("directions"))} strokeWidth={has("directions") ? 2.5 : 1} strokeDasharray={has("directions") ? undefined : "2 6"} />
        {/* корни-ценности */}
        {["M120 150 C 108 156, 96 158, 84 164", "M120 150 C 132 156, 144 158, 156 164"].map((p, i) => (
          <path key={p} d={p} pathLength={1} className={cx("fill-none", has("values") ? "stroke-ink" : "stroke-line-strong", has("values") && g("values"))} style={{ animationDelay: `${i * 160}ms` }} strokeWidth={has("values") ? 4 : 2} strokeDasharray={has("values") ? undefined : "4 6"} strokeLinecap="round" />
        ))}
        <ellipse cx="120" cy="152" rx="80" ry="5" className="fill-line" />
        <path d={`M120 152 L120 ${has("spark") ? 72 : 130}`} pathLength={1} className={cx("fill-none stroke-ink", g("spark"))} strokeWidth={8} strokeLinecap="round" />
        {B.map((b, i) =>
          has("spark") && spheres[i] ? (
            <path key={i} d={b} pathLength={1} className={cx("fill-none stroke-ink", g("spark"))} style={{ animationDelay: `${300 + i * 200}ms` }} strokeWidth={5} strokeLinecap="round" />
          ) : (
            <path key={i} d={b} className="fill-none stroke-line-strong" strokeWidth={2.5} strokeDasharray="5 7" strokeLinecap="round" />
          ),
        )}
        {leafPos.map(([x, y], i) => {
          const leaf = has("spark") ? leaves[i] : undefined;
          return leaf ? (
            <g key={i} className={l("spark")} style={{ animationDelay: `${i * 110}ms` }}>
              <ellipse cx={x} cy={y} rx="12" ry="8" transform={`rotate(${i % 2 ? 30 : -30} ${x} ${y})`} className={leaf.mutual ? "fill-accent" : "fill-surface stroke-ink"} strokeWidth={2} />
              {leaf.mutual && <path d={`M${x - 4} ${y - 1} a2.5 2.5 0 0 1 4 -2 a2.5 2.5 0 0 1 4 2 l-4 4 z`} className="fill-accent-ink" />}
            </g>
          ) : (
            <ellipse key={i} cx={x} cy={y} rx="12" ry="8" transform={`rotate(${i % 2 ? 30 : -30} ${x} ${y})`} className="fill-none stroke-line-strong" strokeDasharray="3 4" strokeWidth={1.5} />
          );
        })}
        {/* плоды-вакансии */}
        {[[92, 92], [150, 88]].map(([x, y], i) =>
          has("strengths") ? (
            <circle key={i} cx={x} cy={y} r="6.5" className={cx("fill-ink", l("strengths"))} style={{ animationDelay: `${200 + i * 140}ms` }} />
          ) : (
            <circle key={i} cx={x} cy={y} r="6.5" className="fill-none stroke-line-strong" strokeDasharray="3 3" strokeWidth={1.5} />
          ),
        )}
      </svg>
      {has("spark") && spheres.length > 0 && (
        <figcaption className="mt-1 flex justify-between gap-3 text-[12px] font-semibold text-ink-muted">
          <span className="max-w-[45%]">{spheres[0]?.name}</span>
          <span className="max-w-[45%] text-right">{spheres[1]?.name}</span>
        </figcaption>
      )}
    </figure>
  );
}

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
          {f.watch && <p className="mt-1.5 text-[13.5px] text-ink-subtle">На что посмотреть: {f.watch.charAt(0).toLowerCase() + f.watch.slice(1)}</p>}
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

/**
 * Что откроется дальше: с каждым уровнем больше профессий, в том числе требовательных и лучше оплачиваемых.
 * Названия скрыты (интрига), зарплата — честная, из открытых вакансий.
 */
export function Unlocks({ d, vacancies, className }: { d: Pick<Discovery, "done">; vacancies: Vacancy[]; className?: string }) {
  const opened = PROFESSIONS.filter((p) => isOpen(d, p));
  const next = nextUnlock(d);
  const top = (ps: Profession[]) => Math.max(0, ...ps.map((p) => profPay(p, vacancies)?.max ?? 0));
  const nowMax = top(opened);
  const nextMax = top(next);
  const lvl = Math.max(1, doneCount(d)) + 1;
  return (
    <div className={className}>
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-[14px] font-semibold">
          Открыто {opened.length} из {PROFESSIONS.length} {profWord(PROFESSIONS.length)}
        </p>
        {nowMax > 0 && <p className="text-[13px] text-ink-subtle">до {money(nowMax)}</p>}
      </div>
      <div className="mt-2 flex gap-[3px]" aria-hidden>
        {PROFESSIONS.map((p, i) => (
          <span key={p.id} className={cx("h-1.5 flex-1 rounded-full transition-colors duration-700", i < opened.length ? "bg-accent" : "bg-line-strong")} style={{ transitionDelay: `${i * 40}ms` }} />
        ))}
      </div>
      {next.length > 0 && (
        <div className="mt-4 rounded-[18px] border border-dashed border-line-strong p-3.5">
          <p className="flex flex-wrap items-center gap-2 text-[13.5px] font-semibold">
            <Lock className="size-4" /> Раздел {lvl} откроет ещё {next.length}
            {nextMax > nowMax && <span className="ml-auto rounded-full bg-accent px-2.5 py-0.5 text-[12.5px] font-bold text-accent-ink">до {money(nextMax)}</span>}
          </p>
          <ul className="mt-2.5 flex flex-wrap gap-1.5" aria-label="Закрытые профессии">
            {next.map((p) => (
              <li key={p.id} className="select-none rounded-full bg-surface-muted px-3 py-1.5 text-[13px] font-semibold blur-[3px]" aria-hidden>
                {p.title}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

/** «Похожий склад»: известные люди, которых зажигало то же. Вертикальные карточки; фон — сцена из их мира, не портрет. */
export function Famous({ type, className }: { type: Riasec; className?: string }) {
  return (
    <div className={className}>
      <ul className="grid grid-cols-2 gap-2.5">
        {FAMOUS[type].map((p, i) => (
          <li key={p.name} className="anim-rise relative aspect-[3/4] overflow-hidden rounded-[22px] bg-brand-900 shadow-card" style={{ animationDelay: `${250 + i * 180}ms` }}>
            <img src={p.photo} alt="" className="absolute inset-0 size-full object-cover" />
            <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-black/10" />
            <span aria-hidden className="absolute left-3 top-3 grid size-11 place-items-center rounded-full bg-white/90 font-display text-[15px] font-bold text-ink">
              {p.name
                .split(" ")
                .map((w) => w[0])
                .slice(0, 2)
                .join("")}
            </span>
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

/**
 * Одна закрытая профессия, которая тебе подходит и платит больше открытых: название размыто, зарплата видна.
 * Открывается не кнопкой, а уровнем — честно: для неё нужно знать о тебе больше.
 */
export function Teaser({ d, all, vacancies, onOpen, className }: { d: Pick<Discovery, "done">; all: ProfFit[]; vacancies: Vacancy[]; onOpen: (level: number) => void; className?: string }) {
  const openMax = Math.max(0, ...all.filter((f) => isOpen(d, f.prof)).map((f) => profPay(f.prof, vacancies)?.max ?? 0));
  const pick = all.filter((f) => !isOpen(d, f.prof) && f.strength !== "look" && (profPay(f.prof, vacancies)?.max ?? 0) > openMax)[0];
  if (!pick) return null;
  const pay = profPay(pick.prof, vacancies)!;
  return (
    <div className={cx("anim-rise relative overflow-hidden rounded-[26px] bg-brand-900 text-on-brand shadow-card", className)}>
      <img src={profPhoto(pick.prof)} alt="" className="absolute inset-0 size-full scale-110 object-cover opacity-50 blur-md" />
      <div className="relative p-5">
        <p className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[12.5px] font-bold backdrop-blur">
          <Lock className="size-3.5" /> Откроется после раздела {pick.prof.unlock}
        </p>
        <p aria-hidden className="mt-3 select-none font-display text-[26px] leading-tight font-bold blur-[7px]">
          {pick.prof.title}
        </p>
        <p className="sr-only">Название откроется после раздела {pick.prof.unlock}</p>
        <p className="mt-1 font-display text-[30px] leading-tight font-bold">до {money(pay.max)}</p>
        <p className="mt-1 text-[14.5px] opacity-85">По твоим ответам — {STRENGTH_LABEL[pick.strength].toLowerCase()}. Чтобы честно её советовать, нам нужно знать о тебе чуть больше.</p>
        <Button size="lg" variant="secondary" className="mt-4 w-full" onClick={() => onOpen(pick.prof.unlock)}>
          Ближе к ней — раздел {Math.max(1, doneCount(d)) + 1}
        </Button>
      </div>
    </div>
  );
}

/** Дорога к точке Б: четыре раздела и финиш. */
export function Road({ d, className }: { d: Pick<Discovery, "done">; className?: string }) {
  const at = doneCount(d);
  return (
    <ol className={cx("flex items-center", className)} aria-label="Дорога к точке Б">
      {LEVELS.map((l, i) => {
        const done = !!d.done[l.id];
        const here = i === at;
        return (
          <li key={l.id} className="flex flex-1 items-center" aria-current={here ? "step" : undefined}>
            <span title={l.title} className={cx("grid size-7 shrink-0 place-items-center rounded-full text-[12px] font-bold tabular-nums transition-colors duration-500", done ? "bg-ink text-canvas" : here ? "bg-accent text-accent-ink ring-4 ring-accent/25" : "bg-surface-muted text-ink-subtle")}>
              {done ? <Check className="size-3.5" /> : l.n}
            </span>
            <span className={cx("mx-1 h-0.5 flex-1 rounded-full", done ? "bg-ink" : "bg-line-strong")} />
          </li>
        );
      })}
      <li className={cx("shrink-0 rounded-full px-2.5 py-1 text-[12px] font-bold", at >= LEVELS.length ? "bg-accent text-accent-ink" : "bg-surface-muted text-ink-muted")}>Точка Б</li>
    </ol>
  );
}
