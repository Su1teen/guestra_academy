import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router";
import * as Tabs from "@radix-ui/react-tabs";
import {
  ChevronRight,
  EyeOff,
  MessageCircle,
  Search,
  Undo2,
} from "@/ui/icons";
import { useApp } from "@/store/store";
import { employerById, employers } from "@/data/hiring";
import type { Employer } from "@/domain/types";
import {
  SEARCH_STATUS,
  fmtSalary,
  unreadCount,
  vacancyCard,
  type VacancyCard,
} from "@/engine/talent";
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
  const tab = !raw || raw === "discover" ? "all" : raw;
  const setTab = (v: string) => setParams(v === "all" ? {} : { tab: v }, { replace: true });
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

  const doAct = (
    c: VacancyCard,
    action: "interested" | "saved" | "skipped",
  ) => {
    const r = act("candidate", c.vacancy.id, self.id, action);
    if (r.matched) {
      setMatch({
        appId: r.appId,
        title: `${c.employer.name} и вы`,
        sub: `${c.vacancy.title} · ${c.vacancy.place}`,
        photo: c.vacancy.photo,
        employer: c.employer,
      });
      setToast(null);
      return;
    }
    const undo = () => {
      act("candidate", c.vacancy.id, self.id, "undo");
      setToast(null);
    };
    setToast({
      text:
        action === "interested"
          ? `Отклик отправлен в ${c.employer.name}. Чат откроется после ответа.`
          : action === "saved"
            ? "Сохранено. Работодатель об этом не узнает."
            : "Пропущено.",
      undo,
    });
  };

  const companies = employers.filter((e) => !self.talent.excludedEmployerIds.includes(e.id));

  return (
    <div className="animate-in">
      <header className="mb-4 flex items-center justify-between gap-3">
        <h1 className="font-display text-[28px] font-bold tracking-tight text-ink md:text-[32px]">Поиск</h1>
        <Link
          to="/skills?tab=talent"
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
          <Tabs.Trigger value="all" className={pillTab}>
            Вакансии
          </Tabs.Trigger>
          <Tabs.Trigger value="companies" className={pillTab}>
            Компании
          </Tabs.Trigger>
          <Tabs.Trigger value="activity" className={pillTab}>
            Отклики
            <TabCount n={incoming.length} tone="alert" />
          </Tabs.Trigger>
          <Tabs.Trigger value="inside" className={pillTab}>
            Моя компания
          </Tabs.Trigger>
        </Tabs.List>

        <Tabs.Content value="companies">
          <Companies list={companies} wish={self.talent.wishlistEmployerIds} open={cards} />
        </Tabs.Content>

        <Tabs.Content value="all">
          <AllVacancies cards={cards} />
        </Tabs.Content>

        <Tabs.Content value="activity">
          <Activity cards={cards} onInterest={(c) => doAct(c, "interested")} />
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
    <li className="rounded-[16px] border border-line bg-surface shadow-card">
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
          <span className="block truncate text-[15.5px] font-bold text-ink">
            {v.title}
          </span>
          <span className="block truncate text-[13px] text-ink-muted tabular">
            {fmtSalary(v)} · {v.schedule}
            {c.cond.misses.length === 0
              ? " · условия подходят"
              : ` · не подходит: ${c.cond.misses.length}`}
          </span>
        </span>
        <StateTag
          state={c.state}
          side="candidate"
          className="hidden sm:inline-flex"
        />
        <ChevronRight className="size-4 shrink-0 text-ink-subtle" aria-hidden />
      </Link>
      {extra && (
        <div className="flex flex-wrap gap-2 border-t border-line px-3.5 py-3">
          {extra}
        </div>
      )}
    </li>
  );
}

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
        className="flex items-center gap-3.5 rounded-[16px] border border-line bg-surface p-3.5 shadow-card hover:border-line-strong"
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

function AllVacancies({ cards }: { cards: VacancyCard[] }) {
  const [q, setQ] = useState("");
  const [city, setCity] = useState("");
  const [housing, setHousing] = useState(false);
  const [intern, setIntern] = useState(false);
  const [onlyFit, setOnlyFit] = useState(false);
  const cities = [...new Set(cards.map((c) => c.vacancy.city))];
  const list = cards
    .filter((c) => c.vacancy.status === "open" || c.app)
    .filter(
      (c) =>
        !q.trim() ||
        `${c.vacancy.title} ${c.employer.name} ${c.vacancy.summary}`
          .toLowerCase()
          .includes(q.trim().toLowerCase()),
    )
    .filter((c) => !city || c.vacancy.city === city)
    .filter((c) => !housing || c.vacancy.perks.includes("housing"))
    .filter((c) => !intern || c.vacancy.employment === "internship")
    .filter((c) => !onlyFit || c.cond.misses.length === 0)
    .sort(
      (a, b) =>
        Number(a.vacancy.status !== "open") -
          Number(b.vacancy.status !== "open") ||
        b.vacancy.openedAt.localeCompare(a.vacancy.openedAt),
    );
  const chip = (on: boolean) =>
    cx(
      "h-9 rounded-full border px-3.5 text-[13.5px] font-semibold transition-colors",
      on
        ? "border-transparent bg-brand-900 text-on-brand"
        : "border-transparent bg-surface-muted text-ink-muted hover:text-ink",
    );
  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <label className="relative w-full sm:max-w-[380px] sm:flex-1">
          <span className="sr-only">Поиск по вакансиям</span>
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-subtle"
            aria-hidden
          />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Должность или работодатель"
            className="h-11 w-full rounded-full bg-surface pl-10 pr-4 text-[15px] text-ink shadow-card placeholder:text-ink-subtle"
          />
        </label>
        <label className="sr-only" htmlFor="city-f">
          Город
        </label>
        <select
          id="city-f"
          value={city}
          onChange={(e) => setCity(e.target.value)}
          className="h-9 rounded-full border-0 bg-surface-muted px-3 text-[13.5px] font-semibold text-ink-muted"
        >
          <option value="">Все города</option>
          {cities.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <button
          type="button"
          aria-pressed={onlyFit}
          className={chip(onlyFit)}
          onClick={() => setOnlyFit(!onlyFit)}
        >
          Мои условия
        </button>
        <button
          type="button"
          aria-pressed={housing}
          className={chip(housing)}
          onClick={() => setHousing(!housing)}
        >
          С проживанием
        </button>
        <button
          type="button"
          aria-pressed={intern}
          className={chip(intern)}
          onClick={() => setIntern(!intern)}
        >
          Стажировки
        </button>
      </div>
      {list.length === 0 ? (
        <EmptyState
          title="Ничего не нашлось"
          text="Попробуйте убрать фильтры или изменить запрос."
        />
      ) : (
        <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 xl:grid-cols-4">
          {list.map((c) => (
            <VacancyTile key={c.vacancy.id} c={c} />
          ))}
        </ul>
      )}
    </div>
  );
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
            Интересно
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
      id: "outgoing",
      title: "Ждут ответа",
      hint: "Вы откликнулись. Чата нет, пока работодатель не ответит интересом.",
      items: by("outgoing"),
      actions: (c) => (
        <Button
          size="sm"
          variant="ghost"
          onClick={() => act("candidate", c.vacancy.id, "cand-learner", "undo")}
        >
          Отозвать отклик
        </Button>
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
            Интересно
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
      items: [...by("closed"), ...by("declined")],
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
