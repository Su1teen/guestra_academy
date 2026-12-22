import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router";
import * as Tabs from "@radix-ui/react-tabs";
import * as Menu from "@radix-ui/react-dropdown-menu";
import {
  ChevronDown,
  ChevronRight,
  EyeOff,
  MessageCircle,
  Undo2,
} from "@/ui/icons";
import { useApp } from "@/store/store";
import { employerById, employers } from "@/data/hiring";
import { useDiscovery } from "../discover/discoveryStore";
import { seekerTask } from "@/engine/pipeline";
import { ApplicationTrack } from "./ApplicationTrack";
import { MatchFeed, useApply } from "./MatchFeed";
import { VacancySearch } from "./VacancySearch";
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
  useSelf,
} from "./ui";

/** Разделы, куда ходят реже: в меню «Ещё», адреса прежние. */
const MORE: Record<string, string> = { companies: "Компании", inside: "Моя компания", chats: "Чаты" };

type Toast = { text: string; undo?: () => void } | null;

const pillTab =
  "inline-flex h-11 shrink-0 items-center rounded-full px-2.5 sm:px-4 text-[14.5px] sm:text-[15px] font-semibold text-ink-muted transition-colors hover:text-ink data-[state=active]:bg-brand-900 data-[state=active]:text-on-brand";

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
  const more = MORE[tab];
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
    r.matched && showMatch(c, r.appId),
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
              Имя скрыто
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
        <div className="mb-5 flex items-center gap-1">
        <Tabs.List aria-label="Разделы поиска" className="no-scrollbar flex min-w-0 overflow-x-auto sm:gap-1">
          <Tabs.Trigger value="match" className={pillTab}>
            Для тебя
          </Tabs.Trigger>
          <Tabs.Trigger value="all" className={pillTab}>
            Вакансии
          </Tabs.Trigger>
          <Tabs.Trigger value="activity" className={pillTab}>
            Отклики
            <TabCount n={incoming.length + by("match").filter((c) => seekerTask(c.app!)).length} tone="alert" />
          </Tabs.Trigger>
        </Tabs.List>
        <Menu.Root>
          <Menu.Trigger className={cx("inline-flex h-11 shrink-0 items-center gap-1 rounded-full px-2.5 text-[14.5px] sm:px-4 sm:text-[15px] font-semibold", more ? "bg-brand-900 text-on-brand" : "text-ink-muted hover:text-ink")}>{more ?? "Ещё"} <ChevronDown className="size-4" aria-hidden /></Menu.Trigger>
          <Menu.Portal>
            <Menu.Content align="end" sideOffset={8} className="anim-pop-in z-40 min-w-[210px] rounded-[22px] bg-surface p-2 shadow-pop outline-none">
              {Object.entries(MORE).map(([v, l]) => <Menu.Item key={v} onSelect={() => setTab(v)} className="flex min-h-12 cursor-pointer items-center rounded-[16px] px-4 text-[15.5px] font-semibold outline-none data-highlighted:bg-surface-muted">{l}</Menu.Item>)}
            </Menu.Content>
          </Menu.Portal>
        </Menu.Root>
        </div>

        <Tabs.Content value="match">
          <MatchFeed cards={cards} onAct={doAct} onApply={apply.open} />
        </Tabs.Content>

        <Tabs.Content value="companies">
          <Companies list={companies} wish={self.talent.wishlistEmployerIds} open={cards} />
        </Tabs.Content>

        <Tabs.Content value="all">
          <VacancySearch cards={cards} onApply={apply.open} onSave={(c) => (c.state === "saved" ? act("candidate", c.vacancy.id, self.id, "undo") : doAct(c, "saved"))} />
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
