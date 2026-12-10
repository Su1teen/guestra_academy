import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router";
import * as Tabs from "@radix-ui/react-tabs";
import { ChevronRight, EyeOff, MessageCircle, RotateCcw, Search, SlidersHorizontal, Undo2 } from "lucide-react";
import { useApp } from "@/store/store";
import { employerById } from "@/data/hiring";
import {
  EMPLOYMENT_LABEL,
  SEARCH_STATUS,
  candidateQueue,
  fmtSalary,
  linkState,
  unreadCount,
  vacancyCard,
  type VacancyCard,
} from "@/engine/talent";
import { Button, ButtonLink, EmptyState, cx } from "@/ui/primitives";
import { fmtDate, plural } from "@/ui/format";
import { InternalCareers } from "../careers/CareersPage";
import { EmployerMark, MatchDialog, StateTag, TabCount, VacancyDeckCard, tabCls, useSelf } from "./ui";

type Toast = { text: string; undo?: () => void } | null;

export function SeekerTalent() {
  const s = useApp();
  const act = useApp((x) => x.talentAct);
  const self = useSelf();
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") ?? "discover";
  const setTab = (v: string) => setParams(v === "discover" ? {} : { tab: v }, { replace: true });
  const [toast, setToast] = useState<Toast>(null);
  const [match, setMatch] = useState<{ appId: string; title: string; sub: string } | null>(null);

  const mine = s.applications.filter((a) => a.candidateId === self.id);
  const queue = useMemo(() => candidateQueue(s.vacancies, self, s.applications), [s.vacancies, s.applications, self]);
  const cards = useMemo(
    () =>
      s.vacancies
        .filter((v) => !v.internal && !self.talent.excludedEmployerIds.includes(v.employerId))
        .map((v) => vacancyCard(v, self, s.applications)),
    [s.vacancies, s.applications, self],
  );
  const by = (st: string) => cards.filter((c) => c.state === st);
  const incoming = by("incoming");
  const matches = cards.filter((c) => c.state === "match" || (c.state === "closed" && c.app && s.messages.some((m) => m.appId === c.app!.id)));
  const unread = mine.reduce((t, a) => t + (linkState(a, "candidate", s.vacancies.find((v) => v.id === a.vacancyId)) === "match" ? unreadCount(s.messages, a, "candidate") : 0), 0);
  const skipped = by("skipped");
  const status = SEARCH_STATUS[self.availability];

  const doAct = (c: VacancyCard, action: "interested" | "saved" | "skipped") => {
    const r = act("candidate", c.vacancy.id, self.id, action);
    if (r.matched) {
      setMatch({ appId: r.appId, title: `${c.employer.name} и вы`, sub: `${c.vacancy.title} · ${c.vacancy.place}` });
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
          ? `Отклик отправлен в ${c.employer.name}. Чат откроется, когда работодатель ответит интересом.`
          : action === "saved"
            ? "Сохранено. Работодатель об этом не узнает."
            : "Пропущено.",
      undo,
    });
  };

  return (
    <div className="animate-in">
      <header className="mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-[28px] font-extrabold tracking-tight text-ink md:text-[34px]">Работа в гостеприимстве</h1>
          <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[14.5px] text-ink-muted">
            <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
              <span className={cx("size-2 rounded-full", self.availability === "not_looking" ? "bg-ink-subtle" : "bg-emerald-500")} aria-hidden />
              {status.label}
            </span>
            <span aria-hidden>·</span>
            {self.talent.visibility === "anonymous" ? (
              <span className="inline-flex items-center gap-1.5">
                <EyeOff className="size-3.5" aria-hidden />
                для работодателей вы «{self.talent.alias}»
              </span>
            ) : (
              <span>работодатели видят ваше имя</span>
            )}
            {self.talent.excludedEmployerIds.length > 0 && (
              <>
                <span aria-hidden>·</span>
                <span>скрыто от {self.talent.excludedEmployerIds.map((id) => employerById[id]?.name).join(", ")}</span>
              </>
            )}
          </p>
        </div>
        <ButtonLink to="/skills?tab=talent" variant="secondary" icon={SlidersHorizontal}>
          Анкета и приватность
        </ButtonLink>
      </header>

      {toast && (
        <div role="status" className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-[14px] bg-ink px-4 py-3 text-[14px] text-white">
          <span>{toast.text}</span>
          <span className="flex gap-3">
            {toast.undo && (
              <button type="button" onClick={toast.undo} className="inline-flex items-center gap-1.5 font-bold text-white/90 hover:text-white">
                <Undo2 className="size-4" aria-hidden />
                Отменить
              </button>
            )}
            <button type="button" onClick={() => setToast(null)} className="font-semibold text-white/70 hover:text-white">
              Закрыть
            </button>
          </span>
        </div>
      )}

      <Tabs.Root value={tab} onValueChange={setTab}>
        <Tabs.List aria-label="Разделы Talent" className="mb-7 flex gap-6 overflow-x-auto border-b border-line">
          <Tabs.Trigger value="discover" className={tabCls}>
            Подбор
          </Tabs.Trigger>
          <Tabs.Trigger value="all" className={tabCls}>
            Все вакансии
          </Tabs.Trigger>
          <Tabs.Trigger value="activity" className={tabCls}>
            Активность
            <TabCount n={incoming.length} tone="alert" />
          </Tabs.Trigger>
          <Tabs.Trigger value="chats" className={tabCls}>
            Чаты
            <TabCount n={unread} tone="alert" />
          </Tabs.Trigger>
          <Tabs.Trigger value="inside" className={tabCls}>
            В моей компании
          </Tabs.Trigger>
        </Tabs.List>

        <Tabs.Content value="discover">
          {self.availability === "not_looking" ? (
            <EmptyState
              icon={EyeOff}
              title="Вы не участвуете в подборе"
              text="Работодатели не видят ваш профиль, а подбор вакансий выключен. Обучение и навыки доступны как обычно."
              action={<ButtonLink to="/skills?tab=talent">Включить поиск</ButtonLink>}
            />
          ) : (
            <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,560px)_minmax(0,1fr)]">
              <div>
                {queue[0] ? (
                  <>
                    <VacancyDeckCard
                      key={queue[0].vacancy.id}
                      card={queue[0]}
                      onSkip={() => doAct(queue[0], "skipped")}
                      onSave={() => doAct(queue[0], "saved")}
                      onInterest={() => doAct(queue[0], "interested")}
                    />
                    <p className="mt-3 text-center text-[13px] text-ink-subtle">
                      {queue.length > 1 ? `Ещё ${queue.length - 1} ${plural(queue.length - 1, "вакансия", "вакансии", "вакансий")} по вашим условиям` : "Это последняя подходящая вакансия"}
                    </p>
                  </>
                ) : (
                  <EmptyState
                    title="Новых вакансий по вашим условиям нет"
                    text="Мы покажем новую роль, как только она появится. Можно изменить условия или посмотреть весь список."
                    action={
                      <div className="flex flex-wrap justify-center gap-2">
                        {skipped.length > 0 && (
                          <Button variant="secondary" icon={RotateCcw} onClick={() => skipped.forEach((c) => act("candidate", c.vacancy.id, self.id, "undo"))}>
                            Вернуть пропущенные · {skipped.length}
                          </Button>
                        )}
                        <Button onClick={() => setTab("all")}>Все вакансии</Button>
                      </div>
                    }
                  />
                )}
              </div>
              <aside className="flex flex-col gap-6">
                {incoming.length > 0 && (
                  <section aria-labelledby="inc-title">
                    <h2 id="inc-title" className="mb-3 text-[17px] font-bold text-ink">
                      Вам предложили
                    </h2>
                    <ul className="flex flex-col gap-2.5">
                      {incoming.map((c) => (
                        <VacancyRow key={c.vacancy.id} c={c} />
                      ))}
                    </ul>
                  </section>
                )}
                {matches.filter((c) => c.state === "match").length > 0 && (
                  <section aria-labelledby="m-title">
                    <h2 id="m-title" className="mb-3 text-[17px] font-bold text-ink">
                      Разговоры
                    </h2>
                    <ul className="flex flex-col gap-2.5">
                      {matches
                        .filter((c) => c.state === "match")
                        .map((c) => (
                          <ChatRow key={c.app!.id} c={c} />
                        ))}
                    </ul>
                  </section>
                )}
                {by("saved").length > 0 && (
                  <section aria-labelledby="sv-title">
                    <h2 id="sv-title" className="mb-3 text-[17px] font-bold text-ink">
                      Сохранённые
                    </h2>
                    <ul className="flex flex-col gap-2.5">
                      {by("saved").map((c) => (
                        <VacancyRow key={c.vacancy.id} c={c} />
                      ))}
                    </ul>
                  </section>
                )}
              </aside>
            </div>
          )}
        </Tabs.Content>

        <Tabs.Content value="all">
          <AllVacancies cards={cards} />
        </Tabs.Content>

        <Tabs.Content value="activity">
          <Activity cards={cards} onInterest={(c) => doAct(c, "interested")} />
        </Tabs.Content>

        <Tabs.Content value="chats">
          {matches.length === 0 ? (
            <EmptyState icon={MessageCircle} title="Чатов пока нет" text="Чат открывается, когда интерес взаимный: вы откликнулись, и работодатель ответил — или наоборот." />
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
        <MatchDialog open onOpenChange={(o) => !o && setMatch(null)} appId={match.appId} title={match.title} subtitle={match.sub} anonymous={self.talent.visibility === "anonymous"} />
      )}
    </div>
  );
}

export function VacancyRow({ c, extra }: { c: VacancyCard; extra?: React.ReactNode }) {
  const v = c.vacancy;
  return (
    <li className="rounded-[16px] border border-line bg-surface shadow-card">
      <Link to={`/talent/vacancy/${v.id}`} className="group flex items-center gap-3.5 p-3.5">
        <img src={v.photo} alt="" className="size-16 shrink-0 rounded-[12px] object-cover" />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[12.5px] font-semibold text-ink-subtle">
            {c.employer.name} · {v.city}
          </span>
          <span className="block truncate text-[15.5px] font-bold text-ink">{v.title}</span>
          <span className="block truncate text-[13px] text-ink-muted tabular">
            {fmtSalary(v)} · {v.schedule}
            {c.cond.misses.length === 0 ? " · условия подходят" : ` · не подходит: ${c.cond.misses.length}`}
          </span>
        </span>
        <StateTag state={c.state} side="candidate" className="hidden sm:inline-flex" />
        <ChevronRight className="size-4 shrink-0 text-ink-subtle" aria-hidden />
      </Link>
      {extra && <div className="flex flex-wrap gap-2 border-t border-line px-3.5 py-3">{extra}</div>}
    </li>
  );
}

function ChatRow({ c }: { c: VacancyCard }) {
  const s = useApp();
  const a = c.app!;
  const last = [...s.messages].filter((m) => m.appId === a.id && m.from !== "system").pop();
  const n = c.state === "match" ? unreadCount(s.messages, a, "candidate") : 0;
  return (
    <li>
      <Link to={`/talent/chat/${a.id}`} className="flex items-center gap-3.5 rounded-[16px] border border-line bg-surface p-3.5 shadow-card hover:border-line-strong">
        <EmployerMark employer={c.employer} />
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline justify-between gap-2">
            <span className="truncate text-[15px] font-bold text-ink">{c.employer.name}</span>
            {last && <span className="shrink-0 text-[12px] text-ink-subtle">{fmtDate(last.at)}</span>}
          </span>
          <span className="block truncate text-[13px] text-ink-subtle">{c.vacancy.title}</span>
          <span className={cx("block truncate text-[13.5px]", n ? "font-semibold text-ink" : "text-ink-muted")}>
            {c.state === "closed" ? "Общение завершено" : last ? `${last.from === "candidate" ? "Вы: " : ""}${last.text}` : "Напишите первым"}
          </span>
        </span>
        {n > 0 && (
          <span className="grid size-6 shrink-0 place-items-center rounded-full bg-brass text-[12px] font-bold text-white" aria-label={`${n} непрочитанных`}>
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
    .filter((c) => !q.trim() || `${c.vacancy.title} ${c.employer.name} ${c.vacancy.summary}`.toLowerCase().includes(q.trim().toLowerCase()))
    .filter((c) => !city || c.vacancy.city === city)
    .filter((c) => !housing || c.vacancy.perks.includes("housing"))
    .filter((c) => !intern || c.vacancy.employment === "internship")
    .filter((c) => !onlyFit || c.cond.misses.length === 0)
    .sort((a, b) => Number(a.vacancy.status !== "open") - Number(b.vacancy.status !== "open") || b.vacancy.openedAt.localeCompare(a.vacancy.openedAt));
  const chip = (on: boolean) =>
    cx("h-9 rounded-full border px-3.5 text-[13.5px] font-semibold transition-colors", on ? "border-ink bg-ink text-white" : "border-line-strong bg-surface text-ink-muted hover:text-ink");
  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <label className="relative min-w-[220px] flex-1 sm:max-w-[340px]">
          <span className="sr-only">Поиск по вакансиям</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-subtle" aria-hidden />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Должность или работодатель"
            className="h-10 w-full rounded-full border border-line-strong bg-surface pl-9 pr-4 text-[14px]"
          />
        </label>
        <label className="sr-only" htmlFor="city-f">
          Город
        </label>
        <select id="city-f" value={city} onChange={(e) => setCity(e.target.value)} className="h-9 rounded-full border border-line-strong bg-surface px-3 text-[13.5px] font-semibold text-ink-muted">
          <option value="">Все города</option>
          {cities.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <button type="button" aria-pressed={onlyFit} className={chip(onlyFit)} onClick={() => setOnlyFit(!onlyFit)}>
          Мои условия
        </button>
        <button type="button" aria-pressed={housing} className={chip(housing)} onClick={() => setHousing(!housing)}>
          С проживанием
        </button>
        <button type="button" aria-pressed={intern} className={chip(intern)} onClick={() => setIntern(!intern)}>
          Стажировки
        </button>
      </div>
      {list.length === 0 ? (
        <EmptyState title="Ничего не нашлось" text="Попробуйте убрать фильтры или изменить запрос." />
      ) : (
        <ul className="grid gap-3 lg:grid-cols-2">
          {list.map((c) => (
            <VacancyRow key={c.vacancy.id} c={c} />
          ))}
        </ul>
      )}
      <p className="mt-4 text-[13px] text-ink-subtle">
        {list.length} {plural(list.length, "вакансия", "вакансии", "вакансий")} · {EMPLOYMENT_LABEL.internship.toLowerCase()} и сезонная работа отмечены в карточке
      </p>
    </div>
  );
}

function Activity({ cards, onInterest }: { cards: VacancyCard[]; onInterest: (c: VacancyCard) => void }) {
  const act = useApp((x) => x.talentAct);
  const by = (st: string) => cards.filter((c) => c.state === st);
  const groups: { id: string; title: string; hint: string; items: VacancyCard[]; actions?: (c: VacancyCard) => React.ReactNode }[] = [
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
          <Button size="sm" variant="ghost" onClick={() => act("candidate", c.vacancy.id, "cand-learner", "declined")}>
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
        <Button size="sm" variant="ghost" onClick={() => act("candidate", c.vacancy.id, "cand-learner", "undo")}>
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
          <Button size="sm" variant="ghost" onClick={() => act("candidate", c.vacancy.id, "cand-learner", "undo")}>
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
  if (!any) return <EmptyState title="Пока пусто" text="Здесь появятся предложения работодателей, ваши отклики и сохранённые вакансии." />;
  return (
    <div className="flex max-w-[860px] flex-col gap-8">
      {groups
        .filter((g) => g.items.length)
        .map((g) => (
          <section key={g.id} aria-labelledby={`g-${g.id}`}>
            <h2 id={`g-${g.id}`} className="text-[18px] font-bold text-ink">
              {g.title} <span className="font-semibold text-ink-subtle">· {g.items.length}</span>
            </h2>
            <p className="mb-3 text-[13.5px] text-ink-muted">{g.hint}</p>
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
