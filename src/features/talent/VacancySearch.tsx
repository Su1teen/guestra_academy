import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link, useLocation, useSearchParams } from "react-router";
import * as Popover from "@radix-ui/react-popover";
import { profOfVacancy } from "@/engine/jobMatch";
import { missingDocs } from "@/engine/documents";
import { EMPLOYMENT_LABEL, fmtSalary, type VacancyCard } from "@/engine/talent";
import { filterCount, filterLabel, filterQuery, filterVacancies, NO_FILTERS, parseVacancySearch, readFilters, SEARCH_DEPARTMENTS, searchVacancies, sortVacancies, type SortKey, type VacancyFilters } from "@/engine/vacancySearch";
import { roleById } from "@/data/paths";
import { useDiscovery } from "@/features/discover/discoveryStore";
import { LockBadge, useMissing } from "@/features/documents/DocsGate";
import { useDocs } from "@/features/documents/docsStore";
import { usePath } from "@/features/path/pathStore";
import { CoachMemory } from "../guide/CoachMemory";
import { Drawer } from "@/ui/dialog";
import { Button, EmptyState, cx } from "@/ui/primitives";
import { plural } from "@/ui/format";
import { useWide } from "@/ui/useMedia";
import { Bookmark, BookmarkCheck, Check, ChevronDown, ChevronRight, Lock, Search, SlidersHorizontal, X } from "@/ui/icons";
import { useSearches } from "./searchStore";
import { Featured, Row } from "./rows";
import { EmployerMark, StateTag } from "./ui";
import { VacancyBody } from "./VacancyBody";

const PAGE = 12;
const PAY = [200000, 300000, 400000, 500000];
const SORT: { v: SortKey; label: string }[] = [{ v: "fit", label: "Сначала твоё" }, { v: "new", label: "Сначала новые" }, { v: "pay", label: "Сначала дороже" }];
const TYPES = ["full", "seasonal", "internship"] as const;
const payText = (n: number) => `от ${n / 1000} тыс. ₸`;
const scheduleText = (x: string) => (x === "flexible" ? "гибкий график" : x);
const word = (n: number) => plural(n, "вакансия", "вакансии", "вакансий");

const pill = (on: boolean) =>
  cx("inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-4 text-[14.5px] font-semibold whitespace-nowrap transition-colors", on ? "bg-brand-900 text-on-brand" : "bg-surface text-ink shadow-card hover:bg-surface-sunken");

/** Поиск вакансий: строка, фильтры и список. На ПК рядом со списком открыта сама вакансия. */
export function VacancySearch({ cards, onApply, onSave }: { cards: VacancyCard[]; onApply: (c: VacancyCard) => void; onSave: (c: VacancyCard) => void }) {
  const [params, setParams] = useSearchParams();
  const f = useMemo(() => readFilters(params), [params]);
  const sort = (SORT.some((s) => s.v === params.get("sort")) ? params.get("sort") : "fit") as SortKey;
  const granted = useDocs((s) => s.granted);
  const directions = useDiscovery((s) => s.directions);
  const active = usePath((s) => s.active);
  const { saved, toggle } = useSearches();
  const wide = useWide();
  const input = useRef<HTMLInputElement>(null);
  const [sheet, setSheet] = useState(false);
  const [count, setCount] = useState(PAGE);
  // Поле держит свой текст: адрес отстаёт на миг, и быстрый набор не теряет буквы.
  const [text, setText] = useState(f.q);
  useEffect(() => { if (document.activeElement !== input.current) setText(f.q); }, [f.q]);

  const go = (next: VacancyFilters, s: SortKey = sort) => {
    const p = new URLSearchParams(filterQuery(next));
    // Хвостовой пробел нужен, пока человек печатает; в адрес он не попадает.
    p.set("tab", "all");
    if (s !== "fit") p.set("sort", s);
    setParams(p, { replace: true });
    setCount(PAGE);
  };
  const live = () => readFilters(new URLSearchParams(window.location.search));
  const patch = (x: Partial<VacancyFilters>) => go({ ...live(), ...x });
  const setQuery = (q: string) => { setText(q); patch({ q }); };
  const reset = () => { setText(""); go(NO_FILTERS); };

  const open = useMemo(() => cards.filter((c) => c.vacancy.status === "open"), [cards]);
  const isOpen = (v: VacancyCard["vacancy"]) => !missingDocs(v, granted).length;
  const mine = (v: VacancyCard["vacancy"]) => { const p = profOfVacancy(v); return !!p && ((directions as string[]).includes(p) || (active as string[]).includes(p)); };
  const query = useMemo(() => parseVacancySearch(f.q), [f.q]);
  const n = filterCount(f);
  const filtering = !!f.q.trim() || n > 0;
  const list = sortVacancies(filterVacancies(cards, f, isOpen), filtering || sort !== "fit" ? sort : "new", mine);
  const label = `${list.length} ${word(list.length)}`;
  const cities = [...new Set(open.map((c) => c.vacancy.city))].sort((a, b) => a.localeCompare(b, "ru"));
  const key = filterQuery(f);
  const isSaved = saved.includes(key);

  // Подсказки — только то, что правда находит вакансии.
  const role = active[0] ? roleById[active[0]]?.title.split(" и ")[0] : undefined;
  const examples = [...new Set([role, "Ресепшн", "Стажировка", "Работа с жильём", "Без опыта", "Работа в Астане"].filter((x): x is string => !!x))].filter((x) => searchVacancies(open, parseVacancySearch(x)).length > 0).slice(0, 4);

  const cityList = <Pick label="Город" value={f.city} all="Все города" options={cities.map((c) => ({ v: c, label: c }))} onChange={(city) => patch({ city })} />;
  const deptList = <Pick label="Направление" value={f.dept} all="Все направления" options={SEARCH_DEPARTMENTS.map((d) => ({ v: d.id, label: d.label }))} onChange={(dept) => patch({ dept })} />;
  const typeList = <Pick label="Занятость" value={f.type} all="Любая" options={TYPES.map((t) => ({ v: t, label: EMPLOYMENT_LABEL[t] }))} onChange={(type) => patch({ type: type as VacancyFilters["type"] })} />;
  const payList = <Pick label="Зарплата" value={f.pay ? String(f.pay) : ""} all="Любая" options={PAY.map((x) => ({ v: String(x), label: payText(x) }))} onChange={(x) => patch({ pay: Number(x) || 0 })} />;
  const flags: [keyof VacancyFilters & ("open" | "housing" | "train" | "fit"), string][] = [["open", "Открыты мне"], ["housing", "С проживанием"], ["train", "Обучают"], ["fit", "Мои условия"]];
  const toggles = (from: number, to?: number) => flags.slice(from, to).map(([k, t]) => (
    <button key={k} type="button" aria-pressed={f[k]} onClick={() => patch({ [k]: !f[k] })} className={pill(f[k])}>{t}</button>
  ));

  return (
    <div>
      <section aria-label="Поиск вакансий" className="mb-6">
        <form role="search" className="flex items-center rounded-full bg-surface shadow-card focus-within:ring-3 focus-within:ring-accent" onSubmit={(e) => { e.preventDefault(); input.current?.blur(); }}>
          <label htmlFor="vacancy-query" className="sr-only">Поиск по вакансиям</label>
          <Search className="pointer-events-none ml-5 size-5 shrink-0 text-ink-subtle" aria-hidden />
          <input ref={input} id="vacancy-query" type="search" enterKeyHint="search" value={text} onChange={(e) => setQuery(e.target.value)} maxLength={180} placeholder="Кем и где хочешь работать?" autoComplete="off" className="h-14 w-full min-w-0 appearance-none bg-transparent px-3 text-[16px] text-ink outline-none placeholder:text-ink-subtle [&::-webkit-search-cancel-button]:hidden" />
          {text && <button type="button" aria-label="Очистить поиск" onClick={() => { setQuery(""); input.current?.focus(); }} className="mr-1.5 grid size-11 shrink-0 place-items-center rounded-full text-ink-muted hover:bg-surface-muted hover:text-ink"><X className="size-4.5" aria-hidden /></button>}
        </form>

        <div role="group" aria-label="Фильтры" className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 py-1 md:-mx-6 md:px-6 lg:mx-0 lg:flex-wrap lg:overflow-visible lg:px-0">
          <button type="button" aria-label={n ? `Фильтры, выбрано ${n}` : "Фильтры"} aria-haspopup="dialog" onClick={() => setSheet(true)} className={cx(pill(n > 0), "lg:hidden")}>
            <SlidersHorizontal className="size-4.5" aria-hidden /> Фильтры {n > 0 && <span className="tabular-nums">{n}</span>}
          </button>
          {wide && (
            <>
              <Drop title="Город" value={f.city}>{cityList}</Drop>
              <Drop title="Направление" value={SEARCH_DEPARTMENTS.find((d) => d.id === f.dept)?.label}>{deptList}</Drop>
              <Drop title="Занятость" value={f.type && EMPLOYMENT_LABEL[f.type]}>{typeList}</Drop>
              <Drop title="Зарплата" value={f.pay ? payText(f.pay) : ""}>{payList}</Drop>
            </>
          )}
          {toggles(0, wide ? undefined : 3)}
          {wide && n > 0 && <button type="button" onClick={() => go({ ...NO_FILTERS, q: f.q })} className="min-h-11 rounded-full px-3 text-[14.5px] font-semibold text-ink-muted hover:text-ink">Убрать фильтры</button>}
        </div>

        {f.q.trim() && query.labels.length > 0 && (
          <p className="mt-2 text-[14px] text-ink-muted">Учитываю: <span className="font-semibold text-ink">{query.labels.join(", ").toLowerCase()}</span></p>
        )}
        {!filtering && (
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[14.5px]" aria-label="Попробуй поискать">
            {examples.map((x) => <button key={x} type="button" onClick={() => setQuery(x)} className="min-h-10 font-semibold text-ink-muted underline decoration-line-strong underline-offset-4 hover:text-ink">{x}</button>)}
          </div>
        )}
        {saved.length > 0 && (
          <ul aria-label="Сохранённые поиски" className="no-scrollbar -mx-4 mt-2 flex gap-2 overflow-x-auto px-4 py-1 lg:mx-0 lg:px-0">
            {saved.map((q) => {
              const x = readFilters(new URLSearchParams(q));
              const on = q === key;
              return (
                <li key={q} className={cx("flex shrink-0 items-center rounded-full", on ? "bg-accent text-accent-ink" : "bg-accent-soft")}>
                  <button type="button" aria-pressed={on} onClick={() => { setText(x.q); go(x); }} className="flex min-h-11 items-center gap-2 pl-4 text-[14px] font-semibold">
                    <Bookmark className="size-4" aria-hidden /> <span className="max-w-[24ch] truncate">{filterLabel(x)}</span> <span className="tabular-nums opacity-70">{filterVacancies(cards, x, isOpen).length}</span>
                  </button>
                  <button type="button" onClick={() => toggle(q)} aria-label={`Удалить поиск «${filterLabel(x)}»`} className="grid size-11 place-items-center rounded-full opacity-70 hover:opacity-100"><X className="size-4" /></button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {!filtering && <Showcase open={open} />}

      <section aria-label={filtering ? "Результаты поиска" : "Все вакансии"} className={filtering ? undefined : "mt-10"}>
        <div className="mb-3 flex flex-wrap items-center gap-x-2 gap-y-1">
          <h2 className="mr-auto font-display text-[22px] font-bold tracking-tight text-ink" role={filtering ? "status" : undefined} aria-live={filtering ? "polite" : undefined}>{filtering ? label : "Все вакансии"}</h2>
          {filtering && (
            <button type="button" aria-pressed={isSaved} aria-label={isSaved ? "Сохранённый поиск. Убрать" : "Сохранить поиск"} onClick={() => toggle(key)} className="inline-flex min-h-11 items-center gap-2 rounded-full px-3 text-[14.5px] font-semibold text-ink-muted hover:bg-surface-muted hover:text-ink">
              {isSaved ? <BookmarkCheck className="size-4.5" aria-hidden /> : <Bookmark className="size-4.5" aria-hidden />} <span>{isSaved ? "Сохранён" : "Сохранить"}</span>
            </button>
          )}
          <label className="relative inline-flex min-h-11 items-center rounded-full text-[14.5px] font-semibold text-ink-muted hover:bg-surface-muted hover:text-ink">
            <span className="sr-only">Порядок</span>
            <select value={!filtering && sort === "fit" ? "new" : sort} onChange={(e) => go(f, e.target.value as SortKey)} className="min-h-11 cursor-pointer appearance-none rounded-full bg-transparent pr-9 pl-3 outline-none focus-visible:ring-3 focus-visible:ring-accent">
              {SORT.filter((s) => filtering || s.v !== "fit").map((s) => <option key={s.v} value={s.v}>{s.label}</option>)}
            </select>
            <ChevronDown className="pointer-events-none absolute right-3 size-4" aria-hidden />
          </label>
        </div>
        {list.length === 0 ? (
          <EmptyState icon={Search} title="Ничего не нашлось" text="Сократи запрос или убери один фильтр." action={<Button variant="secondary" onClick={reset}>Показать все вакансии</Button>} />
        ) : (
          <Results key={wide ? "wide" : "narrow"} list={list} count={count} onMore={() => setCount(count + PAGE)} wide={wide} onApply={onApply} onSave={onSave} />
        )}
      </section>

      <Drawer open={sheet} onOpenChange={setSheet} title="Фильтры" side="bottom">
        <div className="sticky top-0 z-10 flex items-center justify-between bg-surface px-5 pt-4 pb-2">
          <h2 className="font-display text-[22px] font-bold tracking-tight">Фильтры</h2>
          <button type="button" onClick={() => setSheet(false)} aria-label="Закрыть" className="grid size-11 place-items-center rounded-full text-ink-muted hover:bg-surface-muted"><X className="size-5" /></button>
        </div>
        <div className="flex flex-col gap-6 px-5 pb-6">
          <div className="flex flex-wrap gap-2">{flags.map(([k, t]) => <button key={k} type="button" aria-pressed={f[k]} onClick={() => patch({ [k]: !f[k] })} className={cx(pill(f[k]), !f[k] && "bg-surface-muted shadow-none")}>{t}</button>)}</div>
          {([["Город", cityList], ["Направление", deptList], ["Занятость", typeList], ["Зарплата", payList]] as const).map(([t, x]) => (
            <div key={t}><h3 className="mb-2 text-[15px] font-bold">{t}</h3>{x}</div>
          ))}
        </div>
        <div className="sticky bottom-0 mt-auto flex gap-2 bg-surface/90 px-5 pt-3 pb-[max(16px,env(safe-area-inset-bottom))] backdrop-blur-xl">
          {n > 0 && <Button size="lg" variant="secondary" onClick={() => go({ ...NO_FILTERS, q: f.q })}>Убрать</Button>}
          <Button size="lg" className="flex-1" onClick={() => setSheet(false)}>{list.length ? `Показать ${label}` : "Ничего не нашлось"}</Button>
        </div>
      </Drawer>
    </div>
  );
}

/** Выбор одного значения: в выпадающем окне — список, в шторке телефона — те же строки чипами. */
function Pick({ label, value, all, options, onChange }: { label: string; value: string; all: string; options: { v: string; label: string }[]; onChange: (v: string) => void }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2 lg:flex-col lg:flex-nowrap lg:gap-0">
      {[{ v: "", label: all }, ...options].map((o) => {
        const on = o.v === value;
        return (
          <button key={o.v} type="button" role="radio" aria-checked={on} onClick={() => onChange(o.v)} className={cx("flex min-h-11 items-center gap-2 rounded-full px-4 text-left text-[14.5px] font-semibold transition-colors lg:justify-between lg:rounded-[14px] lg:px-3", on ? "bg-brand-900 text-on-brand lg:bg-surface-muted lg:text-ink" : "bg-surface-muted text-ink lg:bg-transparent lg:font-medium lg:hover:bg-surface-muted")}>
            {o.label}
            {on && <Check className="hidden size-4 lg:block" weight="bold" aria-hidden />}
          </button>
        );
      })}
    </div>
  );
}

function Drop({ title, value, children }: { title: string; value?: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger className={pill(!!value)} aria-label={value ? `${title}: ${value}` : title}>{value || title} <ChevronDown className="size-4 opacity-70" aria-hidden /></Popover.Trigger>
      <Popover.Portal>
        <Popover.Content align="start" sideOffset={8} onClick={(e) => (e.target as HTMLElement).closest('[role="radio"]') && setOpen(false)} className="anim-pop-in z-40 max-h-[min(420px,var(--radix-popover-content-available-height))] w-[260px] overflow-y-auto rounded-[22px] bg-surface p-2 shadow-pop outline-none">
          {children}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

function Showcase({ open }: { open: VacancyCard[] }) {
  const granted = useDocs((s) => s.granted);
  const fresh = [...open].sort((a, b) => b.vacancy.openedAt.localeCompare(a.vacancy.openedAt));
  const best = [...open]
    .filter((c) => (c.state === "none" || c.state === "incoming") && !missingDocs(c.vacancy, granted).length)
    .sort((a, b) => b.cond.met / b.cond.total - a.cond.met / a.cond.total || b.vacancy.salaryMax - a.vacancy.salaryMax)[0];
  return (
    <>
      <CoachMemory context="jobs" className="mb-5" />
      {best && <Featured c={best} />}
      <Row title="Новые вакансии" cards={fresh.slice(0, 8)} />
      <Row title="Начать без опыта" cards={open.filter((c) => c.vacancy.trains && c.vacancy.employment !== "full")} />
      <Row title="С проживанием" cards={open.filter((c) => c.vacancy.perks.includes("housing"))} />
    </>
  );
}

function Results({ list, count, onMore, wide, onApply, onSave }: { list: VacancyCard[]; count: number; onMore: () => void; wide: boolean; onApply: (c: VacancyCard) => void; onSave: (c: VacancyCard) => void }) {
  const [sel, setSel] = useState<string | null>(null);
  const cur = list.find((c) => c.vacancy.id === sel) ?? list[0];
  const rows = (
    <div>
      <ul className="flex flex-col gap-2.5">
        {list.slice(0, count).map((c) => <Result key={c.vacancy.id} c={c} on={wide && c === cur} onSelect={wide ? () => setSel(c.vacancy.id) : undefined} />)}
      </ul>
      {list.length > count && <Button variant="secondary" size="lg" className="mt-4 w-full" onClick={onMore}>Показать ещё {Math.min(PAGE, list.length - count)}</Button>}
    </div>
  );
  if (!wide) return rows;
  return (
    <div className="grid grid-cols-[minmax(320px,5fr)_minmax(0,7fr)] items-start gap-5">
      {rows}
      <Preview key={cur.vacancy.id} c={cur} onApply={() => onApply(cur)} onSave={() => onSave(cur)} />
    </div>
  );
}

function Result({ c, on, onSelect }: { c: VacancyCard; on: boolean; onSelect?: () => void }) {
  const v = c.vacancy;
  const { pathname, search } = useLocation();
  return (
    <li className={cx("rounded-[22px] bg-surface shadow-card outline-2 -outline-offset-2 transition-[outline-color,background-color] duration-200", on ? "outline-ink" : "outline-transparent hover:bg-surface-sunken")}>
      <Link
        to={`/talent/vacancy/${v.id}`}
        state={{ fromSearch: pathname + search }}
        aria-current={on || undefined}
        onClick={(e) => {
          if (!onSelect || e.metaKey || e.ctrlKey || e.shiftKey) return;
          e.preventDefault();
          onSelect();
        }}
        className="flex min-h-[112px] items-center gap-3.5 rounded-[22px] p-3.5"
      >
        <img src={v.photo} alt="" loading="lazy" className="size-20 shrink-0 rounded-[16px] object-cover" />
        <span className="min-w-0 flex-1">
          <span className="block text-[16.5px] leading-snug font-bold text-ink">{v.title}</span>
          <span className="block truncate text-[14px] text-ink-muted">{c.employer.name} · {v.city}</span>
          <span className="mt-1 block text-[14.5px] font-semibold tabular text-ink">{fmtSalary(v)}</span>
          <span className="mt-0.5 flex flex-wrap items-center gap-x-3 text-[13px] text-ink-muted">
            {[scheduleText(v.schedule), v.employment !== "full" && EMPLOYMENT_LABEL[v.employment], v.perks.includes("housing") && "Жильё", v.trains && "Обучают"].filter(Boolean).join(" · ")}
            <LockBadge v={v} className="text-ink" />
          </span>
        </span>
        {!onSelect && <ChevronRight className="size-4 shrink-0 text-ink-subtle" aria-hidden />}
      </Link>
    </li>
  );
}

/** Вакансия рядом со списком: прочитать и откликнуться, не теряя место. */
function Preview({ c, onApply, onSave }: { c: VacancyCard; onApply: () => void; onSave: () => void }) {
  const v = c.vacancy;
  const miss = useMissing(v);
  const free = c.state === "none" || c.state === "saved" || c.state === "skipped" || c.state === "incoming";
  return (
    <article aria-label={v.title} className="anim-fade sticky top-6 flex max-h-[calc(100dvh-48px)] flex-col overflow-hidden rounded-[28px] bg-surface shadow-card">
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <img src={v.photo} alt="" className="h-[170px] w-full object-cover" />
        <div className="p-6">
          <div className="flex items-start gap-3">
            <EmployerMark employer={c.employer} className="size-11 rounded-[12px] text-[14px]" />
            <div className="min-w-0 flex-1">
              <h3 className="font-display text-[26px] leading-tight font-bold tracking-tight">{v.title}</h3>
              <Link to={`/talent/company/${c.employer.id}`} className="text-[15px] text-ink-muted hover:text-ink hover:underline">{c.employer.name}, {v.city}</Link>
            </div>
            {!free && <StateTag state={c.state} side="candidate" />}
          </div>
          <p className="mt-4 text-[20px] font-bold tabular">{fmtSalary(v)} <span className="text-[15px] font-medium text-ink-muted">· {scheduleText(v.schedule)}</span></p>
          <div className="flex items-center gap-2 mt-5 mb-6">
            {free && <Button size="lg" icon={miss.length ? Lock : undefined} className="flex-1" onClick={onApply}>{miss.length ? "Подключить и откликнуться" : "Откликнуться"}</Button>}
            {free && (
              <button type="button" onClick={onSave} aria-pressed={c.state === "saved"} aria-label={c.state === "saved" ? "Убрать из сохранённых" : "Сохранить вакансию"} className="grid size-12 shrink-0 place-items-center rounded-full bg-surface-muted hover:bg-line">
                {c.state === "saved" ? <BookmarkCheck className="size-5" /> : <Bookmark className="size-5" />}
              </button>
            )}
            <Link to={`/talent/vacancy/${v.id}`} state={{ fromSearch: window.location.pathname + window.location.search }} className="inline-flex h-12 shrink-0 items-center rounded-full px-4 text-[15px] font-semibold text-ink-muted hover:bg-surface-muted hover:text-ink">Целиком</Link>
          </div>
          <VacancyBody v={v} />
        </div>
      </div>
    </article>
  );
}
