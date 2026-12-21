import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router";
import * as Tabs from "@radix-ui/react-tabs";
import {
  ChevronRight,
  EyeOff,
  MessageCircle,
  Search,
  SlidersHorizontal,
  X,
  Undo2,
} from "@/ui/icons";
import { useApp } from "@/store/store";
import { CoachMemory } from "../guide/CoachMemory";
import { employerById, employers } from "@/data/hiring";
import { usePath } from "../path/pathStore";
import { useDiscovery } from "../discover/discoveryStore";
import { seekerTask } from "@/engine/pipeline";
import { ApplicationTrack } from "./ApplicationTrack";
import { MatchFeed, useApply } from "./MatchFeed";
import { roleById } from "@/data/paths";
import type { Employer } from "@/domain/types";
import {
  EMPLOYMENT_LABEL,
  PERK_LABEL,
  SEARCH_STATUS,
  fmtSalary,
  unreadCount,
  vacancyCard,
  type VacancyCard,
} from "@/engine/talent";
import { parseVacancySearch, searchVacancies, SEARCH_DEPARTMENTS, type VacancySearch } from "@/engine/vacancySearch";
import { Button, EmptyState, cx } from "@/ui/primitives";
import { fmtDate, plural } from "@/ui/format";
import { InternalCareers } from "../careers/CareersPage";
import {
  EmployerMark,
  MatchDialog,
  StateTag,
  TabCount,
  VacancyTile,
  useSelf,
} from "./ui";

type Toast = { text: string; undo?: () => void } | null;

const pillTab =
  "inline-flex h-9 shrink-0 items-center rounded-full px-4 text-[14px] font-semibold text-ink-muted transition-colors hover:text-ink data-[state=active]:bg-brand-900 data-[state=active]:text-on-brand";

/** Companies as photo tiles: who they are, how many open roles, and whether you saved them. */
function Companies({ list, wish, open }: { list: Employer[]; wish: string[]; open: VacancyCard[] }) {
  return (
    <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 xl:grid-cols-4">
      {list.map((e, i) => {
        const n = open.filter((c) => c.employer.id === e.id && c.vacancy.status === "open").length;
        return (
          <li key={e.id} className="anim-card-in" style={{ animationDelay: `${Math.min(i, 8) * 35}ms` }}>
            <Link to={`/talent/company/${e.id}`} className="group relative block aspect-square overflow-hidden rounded-[22px] bg-video-bg">
              <img src={e.photo} alt="" className="absolute inset-0 size-full object-cover transition-transform duration-500 group-hover:scale-[1.05]" />
              {wish.includes(e.id) && (
                <span className="glass absolute right-2 top-2 rounded-full px-2.5 py-1 text-[11.5px] font-semibold text-ink">В желаемых</span>
              )}
              <span className="glass absolute inset-x-1.5 bottom-1.5 rounded-[16px] px-3 py-2 text-ink">
                <span className="block truncate text-[14px] font-semibold leading-tight">{e.name}</span>
                <span className="block truncate text-[12px] text-ink-muted">
                  {e.kind} · {n ? `${n} ${plural(n, "вакансия", "вакансии", "вакансий")}` : "нет открытых"}
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function SeekerTalent() {
  const s = useApp();
  const act = useApp((x) => x.talentAct);
  const self = useSelf();
  const [params, setParams] = useSearchParams();
  const raw = params.get("tab");
  // Направления выбраны — биржа открывается с мэтчей; запрос или фильтр в адресе всегда ведёт в поиск.
  const hasDirections = useDiscovery((x) => x.directions.length > 0);
  const searching = ["q", "city", "dept", "housing", "intern", "fit"].some((k) => params.get(k));
  const tab = raw && raw !== "discover" ? raw : hasDirections && !searching ? "match" : "all";
  const setTab = (v: string) => setParams((previous) => { const next = new URLSearchParams(previous); next.set("tab", v); return next; }, { replace: true });
  const [toast, setToast] = useState<Toast>(null);
  const [match, setMatch] = useState<{
    appId: string;
    title: string;
    sub: string;
    photo: string;
    employer: Employer;
  } | null>(null);

  const cards = useMemo(
    () =>
      s.vacancies
        .filter(
          (v) =>
            !v.internal &&
            !self.talent.excludedEmployerIds.includes(v.employerId),
        )
        .map((v) => vacancyCard(v, self, s.applications)),
    [s.vacancies, s.applications, self],
  );
  const by = (st: string) => cards.filter((c) => c.state === st);
  const incoming = by("incoming");
  const matches = cards.filter(
    (c) =>
      c.state === "match" ||
      (c.state === "closed" &&
        c.app &&
        s.messages.some((m) => m.appId === c.app!.id)),
  );
  const status = SEARCH_STATUS[self.availability];

  const showMatch = (c: VacancyCard, appId: string) => {
    setMatch({ appId, title: `${c.employer.name} и вы`, sub: `${c.vacancy.title} · ${c.vacancy.place}`, photo: c.vacancy.photo, employer: c.employer });
    setToast(null);
  };
  const doAct = (c: VacancyCard, action: "saved" | "skipped") => {
    const r = act("candidate", c.vacancy.id, self.id, action);
    if (r.matched) return showMatch(c, r.appId);
    const undo = () => {
      act("candidate", c.vacancy.id, self.id, "undo");
      setToast(null);
    };
    setToast({ text: action === "saved" ? "Сохранено. Работодатель об этом не узнает." : "Пропущено.", undo });
  };
  const apply = useApply((c, r) =>
    r.matched
      ? showMatch(c, r.appId)
      : setToast({
          text: `Отклик отправлен в ${c.employer.name}. Ответ придёт в «Отклики».`,
          undo: () => {
            act("candidate", c.vacancy.id, self.id, "undo");
            setToast(null);
          },
        }),
  );

  const companies = employers.filter((e) => !self.talent.excludedEmployerIds.includes(e.id));

  return (
    <div className="animate-in">
      <header className="mb-4 flex items-center justify-between gap-3">
        <h1 className="font-display text-[28px] font-bold tracking-tight text-ink md:text-[32px]">Поиск</h1>
        <Link
          to="/skills/visibility"
          className="inline-flex h-9 items-center gap-2 rounded-full bg-surface-muted px-3.5 text-[13.5px] font-semibold text-ink-muted hover:text-ink"
          title={
            self.talent.excludedEmployerIds.length
              ? `Скрыто от ${self.talent.excludedEmployerIds.map((id) => employerById[id]?.name).join(", ")}`
              : undefined
          }
        >
          <span className={cx("size-2 rounded-full", self.availability === "not_looking" ? "bg-ink-subtle" : "bg-success")} aria-hidden />
          {self.availability === "not_looking" ? (
            status.label
          ) : self.talent.visibility === "anonymous" ? (
            <>
              <EyeOff className="size-3.5" aria-hidden />
              Вы «{self.talent.alias}»
            </>
          ) : (
            "Профиль с именем"
          )}
        </Link>
      </header>

      {toast && (
        <div role="status" className="glass fixed inset-x-3 bottom-[96px] z-40 mx-auto flex max-w-[460px] items-center gap-3 rounded-full py-2 pl-5 pr-2 text-[14px] text-ink anim-pop-in lg:bottom-8 lg:left-[240px]">
          <span className="min-w-0 flex-1 truncate">{toast.text}</span>
          {toast.undo && (
            <button type="button" onClick={toast.undo} className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-surface-muted px-3.5 font-semibold text-ink">
              <Undo2 className="size-4" aria-hidden />
              Отменить
            </button>
          )}
          <button type="button" onClick={() => setToast(null)} className="h-9 shrink-0 rounded-full px-3 font-semibold text-ink-subtle hover:text-ink">
            Закрыть
          </button>
        </div>
      )}

      <Tabs.Root value={tab} onValueChange={setTab}>
        <Tabs.List aria-label="Разделы поиска" className="no-scrollbar mb-5 flex gap-1.5 overflow-x-auto">
          <Tabs.Trigger value="match" className={pillTab}>
            Мэтчи
          </Tabs.Trigger>
          <Tabs.Trigger value="all" className={pillTab}>
            Вакансии
          </Tabs.Trigger>
          <Tabs.Trigger value="companies" className={pillTab}>
            Компании
          </Tabs.Trigger>
          <Tabs.Trigger value="activity" className={pillTab}>
            Отклики
            <TabCount n={incoming.length + by("match").filter((c) => seekerTask(c.app!)).length} tone="alert" />
          </Tabs.Trigger>
          <Tabs.Trigger value="inside" className={pillTab}>
            Моя компания
          </Tabs.Trigger>
        </Tabs.List>

        <Tabs.Content value="match">
          <MatchFeed cards={cards} onAct={doAct} onApply={apply.open} />
        </Tabs.Content>

        <Tabs.Content value="companies">
          <Companies list={companies} wish={self.talent.wishlistEmployerIds} open={cards} />
        </Tabs.Content>

        <Tabs.Content value="all">
          <AllVacancies cards={cards} />
        </Tabs.Content>

        <Tabs.Content value="activity">
          <Activity cards={cards} onInterest={apply.open} />
        </Tabs.Content>

        <Tabs.Content value="chats">
          {matches.length === 0 ? (
            <EmptyState
              icon={MessageCircle}
              title="Чатов пока нет"
              text="Чат открывается, когда интерес взаимный: вы откликнулись, и работодатель ответил — или наоборот."
            />
          ) : (
            <ul className="flex max-w-[760px] flex-col gap-2.5">
              {matches.map((c) => (
                <ChatRow key={c.app!.id} c={c} />
              ))}
            </ul>
          )}
        </Tabs.Content>

        <Tabs.Content value="inside">
          <InternalCareers />
        </Tabs.Content>
      </Tabs.Root>
      {apply.dialog}

      {match && (
        <MatchDialog
          open
          onOpenChange={(o) => !o && setMatch(null)}
          appId={match.appId}
          title={match.title}
          subtitle={match.sub}
          photo={match.photo}
          employer={match.employer}
          anonymous={self.talent.visibility === "anonymous"}
        />
      )}
    </div>
  );
}

export function VacancyRow({
  c,
  extra,
}: {
  c: VacancyCard;
  extra?: React.ReactNode;
}) {
  const v = c.vacancy;
  return (
    <li className="rounded-[20px] bg-surface shadow-card">
      <Link
        to={`/talent/vacancy/${v.id}`}
        className="group flex items-center gap-3.5 p-3.5"
      >
        <img
          src={v.photo}
          alt=""
          className="size-20 shrink-0 rounded-[14px] object-cover"
        />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[12.5px] font-semibold text-ink-subtle">
            {c.employer.name} · {v.city}
          </span>
          <span className="block text-[15.5px] leading-snug font-bold text-ink">
            {v.title}
          </span>
          <span className="block truncate text-[13px] text-ink-muted tabular">
            {fmtSalary(v)} · {v.schedule}
            {c.cond.misses.length === 0
              ? " · условия подходят"
              : ` · не подходит: ${c.cond.misses.length}`}
          </span>
        </span>
        <span className="hidden shrink-0 sm:block">
          <StateTag state={c.state} side="candidate" />
        </span>
        <ChevronRight className="size-4 shrink-0 text-ink-subtle" aria-hidden />
      </Link>
      {extra && (
        <div className="flex flex-wrap gap-2 px-4 pt-1 pb-4">
          {extra}
        </div>
      )}
    </li>
  );
}

const ChatLink = ({ c }: { c: VacancyCard }) => (
  <Link to={`/talent/chat/${c.app!.id}`} className="mt-3 inline-flex min-h-11 items-center gap-1.5 text-[14.5px] font-semibold text-ink hover:underline">
    <MessageCircle className="size-4.5" aria-hidden /> Открыть чат
  </Link>
);

function ChatRow({ c }: { c: VacancyCard }) {
  const s = useApp();
  const a = c.app!;
  const last = [...s.messages]
    .filter((m) => m.appId === a.id && m.from !== "system")
    .pop();
  const n = c.state === "match" ? unreadCount(s.messages, a, "candidate") : 0;
  return (
    <li>
      <Link
        to={`/talent/chat/${a.id}`}
        className="flex items-center gap-3.5 rounded-[20px] bg-surface p-3.5 shadow-card hover:border-line-strong"
      >
        <EmployerMark employer={c.employer} />
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline justify-between gap-2">
            <span className="truncate text-[15px] font-bold text-ink">
              {c.employer.name}
            </span>
            {last && (
              <span className="shrink-0 text-[12px] text-ink-subtle">
                {fmtDate(last.at)}
              </span>
            )}
          </span>
          <span className="block truncate text-[13px] text-ink-subtle">
            {c.vacancy.title}
          </span>
          <span
            className={cx(
              "block truncate text-[13.5px]",
              n ? "font-semibold text-ink" : "text-ink-muted",
            )}
          >
            {c.state === "closed"
              ? "Общение завершено"
              : last
                ? `${last.from === "candidate" ? "Вы: " : ""}${last.text}`
                : "Напишите первым"}
          </span>
        </span>
        {n > 0 && (
          <span
            className="grid size-6 shrink-0 place-items-center rounded-full bg-brass text-[12px] font-bold text-white"
            aria-label={`${n} непрочитанных`}
          >
            {n}
          </span>
        )}
      </Link>
    </li>
  );
}

function Row({ title, hint, cards }: { title: string; hint?: string; cards: VacancyCard[] }) {
  if (cards.length < 2) return null;
  return (
    <section aria-label={title} className="mt-9">
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h2 className="font-display text-[20px] font-bold tracking-tight text-ink md:text-[22px]">{title}</h2>
        <span className="shrink-0 text-[13px] text-ink-subtle">{hint ?? `${cards.length} ${plural(cards.length, "вакансия", "вакансии", "вакансий")}`}</span>
      </div>
      <ul className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1 md:-mx-6 md:px-6 lg:mx-0 lg:px-0">
        {cards.map((c) => (
          <VacancyTile key={c.vacancy.id} c={c} className="w-[62vw] max-w-[240px] shrink-0 snap-start sm:w-[220px]" />
        ))}
      </ul>
    </section>
  );
}

function Featured({ c }: { c: VacancyCard }) {
  const v = c.vacancy;
  return (
    <Link to={`/talent/vacancy/${v.id}`} className="group relative mb-2 block h-[260px] overflow-hidden rounded-[28px] bg-video-bg md:h-[300px]">
      <img src={v.photo} alt="" className="absolute inset-0 size-full object-cover transition-transform duration-700 group-hover:scale-[1.04]" />
      <span className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" aria-hidden />
      <span className="glass absolute left-3 top-3 rounded-full px-3 py-1 text-[12.5px] font-semibold text-ink">По твоим условиям</span>
      <span className="absolute inset-x-5 bottom-5 flex items-end justify-between gap-4 text-white">
        <span className="min-w-0">
          <span className="block truncate text-[13.5px] text-white/80">{c.employer.name}</span>
          <span className="block font-display text-[26px] font-bold leading-tight tracking-tight md:text-[32px]">{v.title}</span>
          <span className="mt-1 block text-[14px] text-white/85">
            <span className="tabular">{fmtSalary(v)}</span> · {v.city}
            {c.cond.misses.length === 0 ? ` · подходят твои условия: ${c.cond.met} из ${c.cond.total}` : ""}
          </span>
        </span>
        <span className="hidden h-11 shrink-0 items-center gap-2 rounded-full bg-white px-5 text-[14.5px] font-semibold text-black sm:inline-flex">
          Смотреть
          <ChevronRight className="size-4" aria-hidden />
        </span>
      </span>
    </Link>
  );
}

function AllVacancies({ cards }: { cards: VacancyCard[] }) {
  const [params, setParams] = useSearchParams();
  const q = params.get("q") ?? "";
  const city = params.get("city") ?? "";
  const dept = params.get("dept") ?? "";
  const housing = params.get("housing") === "1";
  const intern = params.get("intern") === "1";
  const onlyFit = params.get("fit") === "1";
  const update = (values: Record<string, string>) => {
    // Берём адрес из строки браузера: при большом списке страница отстаёт, и прошлый запрос возвращался бы обратно.
    setParams(() => {
      const next = new URLSearchParams(window.location.search);
      for (const [key, value] of Object.entries(values)) {
        if (value) next.set(key, value);
        else next.delete(key);
      }
      next.set("tab", "all");
      return next;
    }, { replace: true });
  };
  const reset = () => { setText(""); update({ q: "", city: "", dept: "", housing: "", intern: "", fit: "" }); };
  const cities = [...new Set(cards.filter((c) => c.vacancy.status === "open").map((c) => c.vacancy.city))].sort((a, b) => a.localeCompare(b, "ru"));
  const open = cards.filter((c) => c.vacancy.status === "open");
  const query = useMemo(() => parseVacancySearch(q), [q]);
  const extraCount = Number(!!city) + Number(!!dept) + Number(housing) + Number(intern) + Number(onlyFit);
  const filtering = !!(q.trim() || extraCount);
  const eligible = filtering ? searchVacancies(cards, query) : [...open].sort((a, b) => b.vacancy.openedAt.localeCompare(a.vacancy.openedAt));
  const list = eligible.filter((c) =>
    (!city || c.vacancy.city === city) &&
    (!dept || c.vacancy.departmentId === dept) &&
    (!housing || c.vacancy.perks.includes("housing")) &&
    (!intern || c.vacancy.employment === "internship") &&
    (!onlyFit || c.cond.misses.length === 0)
  );

  // Suggestions are generated from the available catalog, not fictional popular searches.
  const activeRole = usePath((p) => p.active[0]);
  const roleQuery = activeRole ? roleById[activeRole]?.title.split(" и ")[0] : undefined;
  const personalExample = roleQuery && searchVacancies(open, parseVacancySearch(roleQuery)).length > 0 ? roleQuery : undefined;
  const examples = [...new Set([personalExample, "Стажировка", "Работа с жильём", "Ресепшн 2/2", "Ресторан", "Работа в Астане", "Без опыта"].filter((example): example is string => !!example))]
    .filter((example) => searchVacancies(open, parseVacancySearch(example)).length > 0)
    .slice(0, 4);
  const fresh = [...open].sort((a, b) => b.vacancy.openedAt.localeCompare(a.vacancy.openedAt));
  const freshest = fresh[0]?.vacancy.openedAt ?? "";
  const best = [...open]
    .filter((c) => c.state === "none" || c.state === "incoming")
    .sort((a, b) => b.cond.met / b.cond.total - a.cond.met / a.cond.total || b.vacancy.salaryMax - a.vacancy.salaryMax)[0];
  const rows = [
    { title: "Новые вакансии", cards: fresh.filter((c) => c.vacancy.openedAt >= shiftDays(freshest, -2)).slice(0, 8) },
    { title: "Готовы обучать", cards: open.filter((c) => c.vacancy.trains && c.vacancy.employment !== "full") },
    { title: "С проживанием", cards: open.filter((c) => c.vacancy.perks.includes("housing")) },
  ];
  const chip = (on: boolean) => cx(
    "inline-flex min-h-11 shrink-0 items-center rounded-full px-3.5 text-[13.5px] font-semibold transition-colors",
    on ? "bg-brand-900 text-on-brand" : "bg-surface-muted text-ink-muted hover:text-ink",
  );
  const searchInput = useRef<HTMLInputElement>(null);
  const [filtersOpen, setFiltersOpen] = useState(extraCount > 0);
  // The field keeps its own text: the URL follows a moment later, and fast typing must not lose letters.
  const [text, setText] = useState(q);
  const setQuery = (value: string) => { setText(value); update({ q: value }); };
  useEffect(() => { if (document.activeElement !== searchInput.current) setText(q); }, [q]);
  const resultLabel = `${list.length} ${plural(list.length, "вакансия", "вакансии", "вакансий")}`;
  return (
    <div>
      <section aria-label="Поиск вакансий" className="mb-6">
        <form role="search" className="flex min-w-0 items-center gap-2" onSubmit={(e) => { e.preventDefault(); searchInput.current?.blur(); }}>
          <div className="relative flex min-w-0 flex-1 items-center rounded-full bg-surface shadow-card focus-within:ring-2 focus-within:ring-brand-900/30">
            <label htmlFor="vacancy-query" className="sr-only">Поиск по вакансиям</label>
            <Search className="pointer-events-none ml-4 size-5 shrink-0 text-ink-subtle" aria-hidden />
            <input
              ref={searchInput}
              id="vacancy-query"
              type="search"
              value={text}
              onChange={(e) => setQuery(e.target.value)}
              maxLength={180}
              placeholder="Что ты ищешь?"
              autoComplete="off"
              className="h-14 w-full min-w-0 appearance-none rounded-full bg-transparent px-3 text-[15px] text-ink outline-none placeholder:text-ink-subtle [&::-webkit-search-cancel-button]:hidden"
            />
            {text && <button type="button" aria-label="Очистить поиск" onClick={() => { setQuery(""); searchInput.current?.focus(); }} className="mr-1.5 grid size-11 shrink-0 place-items-center rounded-full text-ink-muted hover:bg-surface-muted hover:text-ink"><X className="size-4.5" aria-hidden /></button>}
          </div>
          <button type="button" aria-expanded={filtersOpen} aria-controls="vacancy-filters" aria-label={extraCount ? "Фильтры, выбрано " + extraCount : "Фильтры"} onClick={() => setFiltersOpen(!filtersOpen)} className={cx("flex h-14 shrink-0 items-center justify-center gap-2 rounded-full px-4 font-semibold transition-colors", extraCount ? "bg-brand-900 text-on-brand" : "bg-surface-muted text-ink")}>
            <SlidersHorizontal className="size-5 shrink-0" aria-hidden />
            <span className="hidden text-[14px] sm:inline">Фильтры</span>
            {extraCount > 0 && <span className="text-[13px] tabular">{extraCount}</span>}
          </button>
        </form>
        {filtersOpen && <div id="vacancy-filters" className="mt-3 rounded-[22px] bg-surface p-4 shadow-card">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1.5 text-[13px] font-medium text-ink-muted">Город<select aria-label="Город" value={city} onChange={(e) => update({ city: e.target.value })} className="min-h-11 w-full rounded-[14px] border border-line bg-surface px-3 text-[14px] text-ink"><option value="">Все города</option>{cities.map((c) => <option key={c} value={c}>{c}</option>)}</select></label>
            <label className="flex flex-col gap-1.5 text-[13px] font-medium text-ink-muted">Направление<select aria-label="Направление" value={dept} onChange={(e) => update({ dept: e.target.value })} className="min-h-11 w-full rounded-[14px] border border-line bg-surface px-3 text-[14px] text-ink"><option value="">Все направления</option>{SEARCH_DEPARTMENTS.map((d) => <option value={d.id} key={d.id}>{d.label}</option>)}</select></label>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" aria-pressed={onlyFit} className={chip(onlyFit)} onClick={() => update({ fit: onlyFit ? "" : "1" })}>Мои условия</button>
            <button type="button" aria-pressed={housing} className={chip(housing)} onClick={() => update({ housing: housing ? "" : "1" })}>С проживанием</button>
            <button type="button" aria-pressed={intern} className={chip(intern)} onClick={() => update({ intern: intern ? "" : "1" })}>Стажировки</button>
            {extraCount > 0 && <button type="button" className="min-h-11 rounded-full px-3 text-[13px] font-semibold text-ink-muted hover:text-ink" onClick={() => update({city:"",dept:"",fit:"",housing:"",intern:""})}>Убрать фильтры</button>}
          </div>
        </div>}
        {!filtering && !filtersOpen && examples.length > 0 && <div aria-label="Попробуй поискать" className="mt-3 flex flex-wrap gap-2">
          {examples.map((example) => <button type="button" key={example} title={example === personalExample ? "По твоему карьерному пути" : undefined} className={chip(false)} onClick={() => setQuery(example)}>{example}</button>)}
        </div>}
        {q.trim() && query.labels.length > 0 && <p className="mt-3 flex flex-wrap items-center gap-2 text-[13px] text-ink-muted"><span>Учитываю:</span>{query.labels.map((label, i) => <span key={label + i} className="rounded-full bg-surface-muted px-3 py-1.5 font-medium text-ink">{label}</span>)}</p>}
      </section>

      {!filtering && <CoachMemory context="jobs" className="mb-5" />}
      {!filtering && best && <Featured c={best} />}
      {!filtering && rows.map((r) => <Row key={r.title} {...r} />)}

      <section aria-label={filtering ? "Результаты поиска" : "Все вакансии"} className={filtering ? undefined : "mt-10"}>
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-3">
          <h2 className="font-display text-[20px] font-bold tracking-tight text-ink md:text-[22px]">{filtering ? "Результаты" : "Все вакансии"}</h2>
          {filtering && <p aria-live="polite" role="status" className="text-[13.5px] font-medium tabular text-ink-muted">{resultLabel}</p>}
          {extraCount > 0 && (!filtersOpen || !!q.trim()) && <button type="button" className="min-h-11 rounded-full px-3 text-[13.5px] font-semibold text-ink-muted hover:text-ink" onClick={reset}>Сбросить</button>}
        </div>
        {list.length === 0 ? (
          <EmptyState icon={Search} title="Ничего не нашлось" text="Попробуй короткий запрос — название роли, город или условие. Можно убрать один из фильтров." action={<Button variant="secondary" onClick={reset}>Показать все вакансии</Button>} />
        ) : filtering ? (
          <ul className="grid max-w-[1100px] grid-cols-1 gap-2.5 xl:grid-cols-2">{list.map((c) => <SearchResult key={c.vacancy.id} c={c} query={query} />)}</ul>
        ) : (
          <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 xl:grid-cols-4">
            {list.map((c) => <VacancyTile key={c.vacancy.id} c={c} />)}
          </ul>
        )}
      </section>
    </div>
  );
}

function SearchResult({ c, query }: { c: VacancyCard; query: VacancySearch }) {
  const v = c.vacancy;
  const { pathname, search } = useLocation();
  return <li className="min-w-0 rounded-[22px] bg-surface shadow-card transition-colors hover:bg-surface-sunken">
    <Link to={`/talent/vacancy/${v.id}`} state={{ fromSearch: pathname + search }} className="group flex min-h-[112px] items-center gap-3.5 rounded-[22px] p-3.5">
      <img src={v.photo} alt="" className="size-[72px] shrink-0 rounded-[14px] object-cover sm:size-20" />
      <span className="min-w-0 flex-1">
        <span className="block text-[12.5px] font-medium leading-snug text-ink-muted">{c.employer.name} · {v.city}</span>
        <span className="mt-1 block text-[16px] leading-snug font-bold text-ink">{v.title}</span>
        <span className="mt-1 block text-[14px] font-semibold tabular text-ink">{fmtSalary(v)}</span>
        <span className="mt-1 block text-[12.5px] leading-snug text-ink-muted">{[v.schedule, EMPLOYMENT_LABEL[v.employment], v.perks.includes("housing") && "Жильё", v.trains && "Обучают", ...query.perks.filter((perk) => perk !== "housing").map((perk) => PERK_LABEL[perk])].filter(Boolean).join(" · ")}</span>
      </span>
      <ChevronRight className="size-4 shrink-0 text-ink-subtle" aria-hidden />
    </Link>
  </li>;
}

function shiftDays(iso: string, d: number) {
  if (!iso) return "";
  const t = new Date(iso + "T00:00:00Z");
  t.setUTCDate(t.getUTCDate() + d);
  return t.toISOString().slice(0, 10);
}

function Activity({
  cards,
  onInterest,
}: {
  cards: VacancyCard[];
  onInterest: (c: VacancyCard) => void;
}) {
  const act = useApp((x) => x.talentAct);
  const by = (st: string) => cards.filter((c) => c.state === st);
  const live = by("match").filter((c) => c.app!.stage !== "rejected");
  const groups: {
    id: string;
    title: string;
    hint: string;
    items: VacancyCard[];
    actions?: (c: VacancyCard) => React.ReactNode;
  }[] = [
    {
      id: "incoming",
      title: "Вам предложили",
      hint: "Работодатель заинтересован. Ответьте интересом — откроется чат.",
      items: by("incoming"),
      actions: (c) => (
        <>
          <Button size="sm" onClick={() => onInterest(c)}>
            Откликнуться
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() =>
              act("candidate", c.vacancy.id, "cand-learner", "declined")
            }
          >
            Не сейчас
          </Button>
        </>
      ),
    },
    {
      id: "tasks",
      title: "Нужен твой ответ",
      hint: "",
      items: live.filter((c) => seekerTask(c.app!)),
      actions: (c) => <div className="w-full"><ApplicationTrack app={c.app!} /><ChatLink c={c} /></div>,
    },
    {
      id: "active",
      title: "В работе",
      hint: "",
      items: live.filter((c) => !seekerTask(c.app!)),
      actions: (c) => <div className="w-full"><ApplicationTrack app={c.app!} /><ChatLink c={c} /></div>,
    },
    {
      id: "outgoing",
      title: "Ждут ответа",
      hint: "Вы откликнулись. Чата нет, пока работодатель не ответит интересом.",
      items: by("outgoing"),
      actions: (c) => (
        <div className="w-full">
          <ApplicationTrack app={c.app!} />
          <Button size="sm" variant="ghost" className="mt-2 -ml-3" onClick={() => act("candidate", c.vacancy.id, "cand-learner", "undo")}>
            Отозвать отклик
          </Button>
        </div>
      ),
    },
    {
      id: "saved",
      title: "Сохранённые",
      hint: "Видны только вам.",
      items: by("saved"),
      actions: (c) => (
        <>
          <Button size="sm" onClick={() => onInterest(c)}>
            Откликнуться
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() =>
              act("candidate", c.vacancy.id, "cand-learner", "undo")
            }
          >
            Убрать
          </Button>
        </>
      ),
    },
    {
      id: "done",
      title: "Завершённые",
      hint: "Вакансия закрыта или одна из сторон не продолжила.",
      items: [...by("match").filter((c) => c.app!.stage === "rejected"), ...by("closed"), ...by("declined")],
      actions: (c) => (
        <>
          <span className="sm:hidden"><StateTag state={c.state === "match" ? "declined" : c.state} side="candidate" /></span>
          {c.app?.reply && <p className="w-full text-[14.5px] leading-snug text-ink">«{c.app.reply}»</p>}
        </>
      ),
    },
  ];
  const any = groups.some((g) => g.items.length);
  if (!any)
    return (
      <EmptyState
        title="Пока пусто"
        text="Здесь появятся предложения работодателей, ваши отклики и сохранённые вакансии."
      />
    );
  return (
    <div className="flex max-w-[860px] flex-col gap-8">
      {groups
        .filter((g) => g.items.length)
        .map((g) => (
          <section key={g.id} aria-labelledby={`g-${g.id}`}>
            <h2
              id={`g-${g.id}`}
              className="mb-3 text-[18px] font-bold text-ink"
            >
              {g.title}{" "}
              <span className="font-semibold text-ink-subtle">
                · {g.items.length}
              </span>
            </h2>
            <ul className="flex flex-col gap-2.5">
              {g.items.map((c) => (
                <VacancyRow key={c.vacancy.id} c={c} extra={g.actions?.(c)} />
              ))}
            </ul>
          </section>
        ))}
    </div>
  );
}
