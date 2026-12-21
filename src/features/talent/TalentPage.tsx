import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router";
import * as Tabs from "@radix-ui/react-tabs";
import {
  Building2,
  ChevronRight,
  MessageCircle,
  Plus,
  Undo2,
} from "@/ui/icons";
import { useApp } from "@/store/store";
import { roleProfiles, sites } from "@/data/org";
import { skillById } from "@/data/skills";
import { STAGE_LABEL } from "@/engine/hiring";
import {
  EMPLOYMENT_LABEL,
  PERK_KEYS,
  PERK_LABEL,
  SCHEDULE_OPTIONS,
  candidateCard,
  employerQueue,
  fmtSalary,
  unreadCount,
  type CandidateCard,
} from "@/engine/talent";
import type { PerkKey } from "@/domain/types";
import { Button, ButtonLink, EmptyState, Panel, cx } from "@/ui/primitives";
import { Modal } from "@/ui/dialog";
import { EvidenceMark } from "../careers/CareersPage";
import { RoleGate } from "../business/shared";
import {
  CandidateDeckCard,
  MatchDialog,
  PerkList,
  PersonMark,
  StateTag,
  TabCount,
  tabCls,
  useCandidates,
} from "./ui";
import { SeekerTalent } from "./SeekerTalent";

/** One address, two workspaces: the employee looks for work, the manager hires for Guestra Hospitality. */
export function TalentPage() {
  const role = useApp((s) => s.role);
  if (role === "learner") return <SeekerTalent />;
  return (
    <RoleGate allow={["manager"]} title="Talent">
      <EmployerTalent />
    </RoleGate>
  );
}

/** @deprecated kept for older imports. */
export const useAllCandidates = useCandidates;

const EMPLOYER = "emp-gh";

function EmployerTalent() {
  const s = useApp();
  const act = useApp((x) => x.talentAct);
  const setStatus = useApp((x) => x.setVacancyStatus);
  const candidates = useCandidates();
  const [params, setParams] = useSearchParams();
  const [toast, setToast] = useState<{
    text: string;
    undo?: () => void;
  } | null>(null);
  const [match, setMatch] = useState<{
    appId: string;
    title: string;
    sub: string;
    anon: boolean;
  } | null>(null);
  const [newOpen, setNewOpen] = useState(false);

  const own = s.vacancies.filter((v) => v.employerId === EMPLOYER);
  const vac =
    own.find((v) => v.id === params.get("vacancy")) ??
    own.find((v) => v.status === "open") ??
    own[0];
  const tab = params.get("tab") ?? "discover";
  const setTab = (t: string) =>
    setParams(
      { vacancy: vac.id, ...(t === "discover" ? {} : { tab: t }) },
      { replace: true },
    );

  const queue = useMemo(
    () => (vac.internal ? [] : employerQueue(vac, candidates, s.applications)),
    [vac, candidates, s.applications],
  );
  const related = useMemo(
    () =>
      s.applications
        .filter((a) => a.vacancyId === vac.id)
        .map((a) => candidates.find((c) => c.id === a.candidateId))
        .filter((c): c is NonNullable<typeof c> => !!c)
        .map((c) => candidateCard(vac, c, s.applications)),
    [s.applications, vac, candidates],
  );
  const by = (st: string, f?: (c: CandidateCard) => boolean) =>
    related.filter((c) => c.state === st && (!f || f(c)));
  const incoming = by("incoming");
  const unread = related.reduce(
    (t, c) =>
      t +
      (c.state === "match" && c.app
        ? unreadCount(s.messages, c.app, "employer")
        : 0),
    0,
  );

  const doAct = (
    c: CandidateCard,
    action: "interested" | "saved" | "skipped" | "declined",
  ) => {
    const r = act("employer", vac.id, c.candidate.id, action);
    const name = c.view.anonymous ? `«${c.view.name}»` : c.view.name;
    if (r.matched) {
      setMatch({
        appId: r.appId,
        title: `${name} и Guestra Hospitality`,
        sub: vac.title,
        anon: c.view.anonymous,
      });
      setToast(null);
      return;
    }
    setToast({
      text:
        action === "interested"
          ? `Интерес отправлен: ${name} увидит предложение. Чат откроется после ответа.`
          : action === "saved"
            ? `${name} в подборке. Кандидат об этом не узнает.`
            : action === "declined"
              ? `${name}: не продолжаем.`
              : "Пропущено.",
      undo: () => {
        act("employer", vac.id, c.candidate.id, "undo");
        setToast(null);
      },
    });
  };

  return (
    <div className="animate-in">
      <header className="mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="font-display text-[28px] font-bold tracking-tight text-ink md:text-[34px]">
            Подбор
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <ButtonLink
            to="/talent/chat"
            variant="secondary"
            icon={MessageCircle}
          >
            Чаты
          </ButtonLink>
          <ButtonLink
            to={`/talent/company/${EMPLOYER}`}
            variant="secondary"
            icon={Building2}
          >
            Компания
          </ButtonLink>
          <Button icon={Plus} onClick={() => setNewOpen(true)}>
            Новая вакансия
          </Button>
        </div>
      </header>

      <nav
        aria-label="Вакансии"
        className="-mx-1 mb-5 flex gap-2.5 overflow-x-auto px-1 pb-1"
      >
        {own.map((v) => {
          const n = s.applications.filter(
            (a) =>
              a.vacancyId === v.id &&
              a.candidateAction === "interested" &&
              !a.employerAction &&
              v.status === "open",
          ).length;
          const active = v.id === vac.id;
          return (
            <button
              key={v.id}
              type="button"
              aria-current={active ? "true" : undefined}
              onClick={() => setParams({ vacancy: v.id }, { replace: true })}
              className={cx(
                "flex shrink-0 flex-col items-start rounded-[18px] px-4 py-2.5 text-left transition-colors",
                active
                  ? "bg-brand-900 text-on-brand"
                  : "bg-surface shadow-card hover:bg-surface-sunken",
                v.status !== "open" && !active && "opacity-60",
              )}
            >
              <span className="flex items-center gap-2 text-[14px] font-bold">
                {v.title}
                {n > 0 && (
                  <span className="rounded-full bg-accent px-1.5 text-[11px] font-bold text-accent-ink">
                    {n}
                  </span>
                )}
              </span>
              <span
                className={cx(
                  "text-[12px]",
                  active ? "opacity-70" : "text-ink-subtle",
                )}
              >
                {v.place}
                {v.internal ? " · внутренняя" : ""}
                {v.status === "paused"
                  ? " · на паузе"
                  : v.status === "closed"
                    ? " · закрыта"
                    : ""}
              </span>
            </button>
          );
        })}
      </nav>

      <Panel className="mb-6 flex flex-col gap-3 p-4 md:flex-row md:items-center md:justify-between md:p-5">
        <div className="min-w-0">
          <p className="text-[15px] font-bold text-ink tabular">
            {fmtSalary(vac)} · {vac.shift} ·{" "}
            {EMPLOYMENT_LABEL[vac.employment].toLowerCase()} · выход{" "}
            {vac.startWhen}
          </p>
          <div className="mt-2">
            <PerkList perks={vac.perks} />
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          {vac.status === "open" ? (
            <>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => setStatus(vac.id, "paused")}
              >
                Пауза
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setStatus(vac.id, "closed")}
              >
                Закрыть вакансию
              </Button>
            </>
          ) : (
            <Button size="sm" onClick={() => setStatus(vac.id, "open")}>
              Открыть снова
            </Button>
          )}
        </div>
      </Panel>

      {toast && (
        <div
          role="status"
          className="glass mb-5 flex flex-wrap items-center justify-between gap-3 rounded-[22px] px-4 py-3 text-[14px] text-ink"
        >
          <span>{toast.text}</span>
          <span className="flex gap-3">
            {toast.undo && (
              <button
                type="button"
                onClick={toast.undo}
                className="inline-flex items-center gap-1.5 font-semibold text-ink"
              >
                <Undo2 className="size-4" aria-hidden />
                Отменить
              </button>
            )}
            <button
              type="button"
              onClick={() => setToast(null)}
              className="font-semibold text-ink-subtle hover:text-ink"
            >
              Закрыть
            </button>
          </span>
        </div>
      )}

      <Tabs.Root value={tab} onValueChange={setTab}>
        <Tabs.List
          aria-label="Работа с вакансией"
          className="mb-6 no-scrollbar flex gap-1.5 overflow-x-auto"
        >
          <Tabs.Trigger value="discover" className={tabCls}>
            Подбор
          </Tabs.Trigger>
          <Tabs.Trigger value="activity" className={tabCls}>
            Активность
            <TabCount
              n={incoming.filter((c) => !c.app?.employerAction).length + unread}
              tone="alert"
            />
          </Tabs.Trigger>
          <Tabs.Trigger value="compare" className={tabCls}>
            Сравнение
          </Tabs.Trigger>
        </Tabs.List>

        <Tabs.Content value="discover">
          {vac.status !== "open" ? (
            <EmptyState
              title={
                vac.status === "paused"
                  ? "Вакансия на паузе"
                  : "Вакансия закрыта"
              }
              text="Кандидаты не видят её в подборе. Текущие разговоры сохраняются."
            />
          ) : vac.internal ? (
            <EmptyState
              title="Внутренняя вакансия"
              text="Её видят только сотрудники Guestra Hospitality во вкладке «В моей компании». Отклики — в «Активности»."
              action={
                <Button onClick={() => setTab("activity")}>К откликам</Button>
              }
            />
          ) : (
            <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,560px)_minmax(0,1fr)]">
              <div>
                {queue[0] ? (
                  <>
                    <CandidateDeckCard
                      key={queue[0].candidate.id}
                      card={queue[0]}
                      vacancyId={vac.id}
                      onSkip={() => doAct(queue[0], "skipped")}
                      onSave={() => doAct(queue[0], "saved")}
                      onInterest={() => doAct(queue[0], "interested")}
                    />
                  </>
                ) : (
                  <EmptyState
                    title="Новых кандидатов нет"
                    text="Все подходящие специалисты просмотрены. Загляните в подборку или дождитесь новых откликов."
                    action={
                      <Button onClick={() => setTab("activity")}>
                        Активность
                      </Button>
                    }
                  />
                )}
              </div>
              {queue.length > 1 && (
                <aside aria-labelledby="next-t">
                  <h2
                    id="next-t"
                    className="mb-3 text-[17px] font-bold text-ink"
                  >
                    Далее · {queue.length - 1}
                  </h2>
                  <ul className="flex flex-col gap-2">
                    {queue.slice(1).map((c) => (
                      <CandidateRow
                        key={c.candidate.id}
                        c={c}
                        vacancyId={vac.id}
                      />
                    ))}
                  </ul>
                </aside>
              )}
            </div>
          )}
        </Tabs.Content>

        <Tabs.Content value="activity">
          <EmployerActivity
            related={related}
            vacancyId={vac.id}
            onAct={doAct}
          />
        </Tabs.Content>

        <Tabs.Content value="compare">
          <Compare
            cards={related.filter((c) =>
              ["incoming", "match", "saved", "outgoing"].includes(c.state),
            )}
            vacancyId={vac.id}
          />
        </Tabs.Content>
      </Tabs.Root>

      {match && (
        <MatchDialog
          open
          onOpenChange={(o) => !o && setMatch(null)}
          appId={match.appId}
          title={match.title}
          subtitle={match.sub}
          anonymous={match.anon}
        />
      )}
      <NewVacancy
        open={newOpen}
        onOpenChange={setNewOpen}
        onCreated={(id) => setParams({ vacancy: id }, { replace: true })}
      />
    </div>
  );
}

function CandidateRow({
  c,
  vacancyId,
  extra,
}: {
  c: CandidateCard;
  vacancyId: string;
  extra?: React.ReactNode;
}) {
  const s = useApp();
  const n =
    c.state === "match" && c.app
      ? unreadCount(s.messages, c.app, "employer")
      : 0;
  return (
    <li className="rounded-[20px] bg-surface shadow-card">
      <Link
        to={`/talent/candidate/${c.candidate.id}?vacancy=${vacancyId}`}
        className="flex items-center gap-3 p-3.5"
      >
        <PersonMark
          mark={c.view.mark}
          anonymous={c.view.anonymous}
          className="size-11"
        />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15px] font-bold text-ink">
            {c.view.anonymous ? `Специалист «${c.view.name}»` : c.view.name}
          </span>
          <span className="block truncate text-[13px] text-ink-muted tabular">
            {c.view.headline} · {c.req.confirmed} из {c.req.total} подтверждено
          </span>
          {c.app?.note && c.app.candidateAction === "interested" && <span className="mt-1 line-clamp-2 text-[13px] leading-snug text-ink">«{c.app.note}»</span>}
        </span>
        {n > 0 && (
          <span className="grid size-5 place-items-center rounded-full bg-brass text-[11px] font-bold text-white">
            {n}
          </span>
        )}
        <span className="hidden shrink-0 sm:block">
          <StateTag state={c.state} side="employer" />
        </span>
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

function EmployerActivity({
  related,
  vacancyId,
  onAct,
}: {
  related: CandidateCard[];
  vacancyId: string;
  onAct: (
    c: CandidateCard,
    a: "interested" | "saved" | "skipped" | "declined",
  ) => void;
}) {
  const act = useApp((x) => x.talentAct);
  const by = (st: string) => related.filter((c) => c.state === st);
  const groups: {
    id: string;
    title: string;
    hint: string;
    items: CandidateCard[];
    actions?: (c: CandidateCard) => React.ReactNode;
  }[] = [
    {
      id: "incoming",
      title: "Откликнулись",
      hint: "Кандидат заинтересован. Ответьте интересом — откроется чат.",
      items: by("incoming"),
      actions: (c) => (
        <>
          <Button size="sm" onClick={() => onAct(c, "interested")}>
            Проявить интерес
          </Button>
          {c.app?.employerAction !== "saved" && (
            <Button
              size="sm"
              variant="secondary"
              onClick={() => onAct(c, "saved")}
            >
              В подборку
            </Button>
          )}
          <Button
            size="sm"
            variant="ghost"
            onClick={() => onAct(c, "declined")}
          >
            Не подходит
          </Button>
        </>
      ),
    },
    {
      id: "match",
      title: "Взаимный интерес",
      hint: "Можно общаться. Этапы отбора фиксируйте в профиле кандидата, если они есть.",
      items: by("match"),
      actions: (c) => (
        <>
          <ButtonLink
            to={`/talent/chat/${c.app!.id}`}
            size="sm"
            icon={MessageCircle}
          >
            Чат
          </ButtonLink>
          <span className="self-center text-[12.5px] text-ink-subtle">
            {STAGE_LABEL[c.app!.stage]}
          </span>
        </>
      ),
    },
    {
      id: "outgoing",
      title: "Интерес отправлен",
      hint: "Ждём ответа кандидата.",
      items: by("outgoing"),
      actions: (c) => (
        <Button
          size="sm"
          variant="ghost"
          onClick={() => act("employer", vacancyId, c.candidate.id, "undo")}
        >
          Отозвать
        </Button>
      ),
    },
    {
      id: "saved",
      title: "Подборка",
      hint: "Видна только вам.",
      items: by("saved"),
      actions: (c) => (
        <>
          <Button size="sm" onClick={() => onAct(c, "interested")}>
            Проявить интерес
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => act("employer", vacancyId, c.candidate.id, "undo")}
          >
            Убрать
          </Button>
        </>
      ),
    },
    {
      id: "done",
      title: "Завершённые",
      hint: "Одна из сторон не продолжила или вакансия закрыта.",
      items: [...by("declined"), ...by("closed")],
    },
  ];
  if (!groups.some((g) => g.items.length))
    return (
      <EmptyState
        title="Пока пусто"
        text="Отклики, мэтчи и подборка по этой вакансии появятся здесь."
      />
    );
  return (
    <div className="flex max-w-[900px] flex-col gap-8">
      {groups
        .filter((g) => g.items.length)
        .map((g) => (
          <section key={g.id} aria-labelledby={`eg-${g.id}`}>
            <h2 id={`eg-${g.id}`} className="text-[18px] font-bold text-ink">
              {g.title}{" "}
              <span className="font-semibold text-ink-subtle">
                · {g.items.length}
              </span>
            </h2>
            <p className="mb-3 text-[13.5px] text-ink-muted">{g.hint}</p>
            <ul className="flex flex-col gap-2.5">
              {g.items.map((c) => (
                <CandidateRow
                  key={c.candidate.id}
                  c={c}
                  vacancyId={vacancyId}
                  extra={g.actions?.(c)}
                />
              ))}
            </ul>
          </section>
        ))}
    </div>
  );
}

function Compare({
  cards,
  vacancyId,
}: {
  cards: CandidateCard[];
  vacancyId: string;
}) {
  if (cards.length === 0)
    return (
      <EmptyState
        title="Некого сравнивать"
        text="Сравнение строится по откликам, подборке и взаимному интересу."
      />
    );
  const rows = cards[0].req.rows;
  return (
    <div>
      <Panel className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-left text-[13.5px]">
          <thead>
            <tr className="border-b border-line">
              <th
                scope="col"
                className="px-4 py-3 text-[12.5px] font-semibold text-ink-subtle"
              >
                Требование роли
              </th>
              {cards.map((c) => (
                <th key={c.candidate.id} scope="col" className="px-4 py-3">
                  <Link
                    to={`/talent/candidate/${c.candidate.id}?vacancy=${vacancyId}`}
                    className="font-bold text-ink hover:underline"
                  >
                    {c.view.anonymous ? `«${c.view.name}»` : c.view.name}
                  </Link>
                  <span className="block text-[12px] font-medium text-ink-subtle">
                    {c.view.headline}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.skillId} className="border-b border-line/70">
                <th scope="row" className="px-4 py-2.5 font-medium text-ink">
                  {skillById[r.skillId].name}
                </th>
                {cards.map((c) => (
                  <td key={c.candidate.id} className="px-4 py-2.5">
                    <EvidenceMark
                      level={
                        c.req.rows.find((x) => x.skillId === r.skillId)
                          ?.level ?? "none"
                      }
                    />
                  </td>
                ))}
              </tr>
            ))}
            <tr className="border-b border-line/70">
              <th scope="row" className="px-4 py-2.5 font-medium text-ink">
                Ожидания
              </th>
              {cards.map((c) => (
                <td
                  key={c.candidate.id}
                  className="px-4 py-2.5 text-ink-muted tabular"
                >
                  от {Math.round(c.candidate.talent.salaryMin / 1000)} тыс.
                  {c.candidate.talent.salaryFlexible ? ", обсуждаемо" : ""}
                </td>
              ))}
            </tr>
            <tr>
              <th scope="row" className="px-4 py-3 font-semibold text-ink">
                Подтверждено
              </th>
              {cards.map((c) => (
                <td
                  key={c.candidate.id}
                  className="px-4 py-3 font-bold text-ink tabular"
                >
                  {c.req.confirmed} из {c.req.total}
                  <span className="block text-[12px] font-medium text-ink-subtle">
                    {c.req.total - c.req.confirmed - c.req.practice > 0
                      ? `не оценено: ${c.req.total - c.req.confirmed - c.req.practice}`
                      : "все оценены"}
                  </span>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </Panel>
      <p className="mt-3 text-[12.5px] text-ink-subtle">
        «Не оценено» — не отказ: кандидату можно предложить обучение или
        практическую проверку. Решение принимает человек.
      </p>
    </div>
  );
}

function NewVacancy({
  open,
  onOpenChange,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onCreated: (id: string) => void;
}) {
  const create = useApp((x) => x.createVacancy);
  const [title, setTitle] = useState("");
  const [roleId, setRoleId] = useState("rp-fb");
  const [siteId, setSiteId] = useState("city");
  const [min, setMin] = useState(300000);
  const [max, setMax] = useState(380000);
  const [schedule, setSchedule] = useState("2/2");
  const [perks, setPerks] = useState<PerkKey[]>(["official", "meals"]);
  const [trains, setTrains] = useState(true);
  const [summary, setSummary] = useState("");
  const site = sites.find((x) => x.id === siteId)!;
  const role = roleProfiles.find((r) => r.id === roleId)!;
  const valid =
    title.trim().length > 2 &&
    min > 0 &&
    max >= min &&
    summary.trim().length > 10;
  const field = "h-10 rounded-[14px] border border-line-strong bg-surface px-3";
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      wide
      title="Новая вакансия"
      description="Требования к навыкам берутся из профиля роли — их видит кандидат рядом со своими подтверждениями."
      footer={
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            Отмена
          </Button>
          <Button
            disabled={!valid}
            onClick={() => {
              const id = create({
                employerId: EMPLOYER,
                title: title.trim(),
                roleProfileId: roleId,
                siteId,
                departmentId: role.departmentId,
                place: site.name,
                city: site.city,
                shift: schedule,
                schedule,
                salary: `${min}–${max} ₸`,
                salaryMin: min,
                salaryMax: max,
                perks,
                trains,
                employment: "full",
                startWhen: "по договорённости",
                summary: summary.trim(),
                photo:
                  role.departmentId === "fb"
                    ? "/assets/photos/restaurant-welcome.webp"
                    : role.departmentId === "hk"
                      ? "/assets/photos/room-check.webp"
                      : "/assets/photos/front-desk-talk.webp",
              });
              onCreated(id);
              onOpenChange(false);
              setTitle("");
              setSummary("");
            }}
          >
            Опубликовать
          </Button>
        </>
      }
    >
      <div className="grid gap-3.5 text-[14px] sm:grid-cols-2">
        <label className="flex flex-col gap-1.5 sm:col-span-2">
          <span className="font-semibold">Название</span>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Например: Супервайзер зала"
            className={field}
          />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="font-semibold">Профиль роли</span>
          <select
            value={roleId}
            onChange={(e) => setRoleId(e.target.value)}
            className={field}
          >
            {roleProfiles.map((r) => (
              <option key={r.id} value={r.id}>
                {r.title}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="font-semibold">Объект</span>
          <select
            value={siteId}
            onChange={(e) => setSiteId(e.target.value)}
            className={field}
          >
            {sites.map((x) => (
              <option key={x.id} value={x.id}>
                {x.name}, {x.city}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="font-semibold">Оплата от, ₸ на руки</span>
          <input
            type="number"
            step={10000}
            value={min}
            onChange={(e) => setMin(Number(e.target.value))}
            className={field}
          />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="font-semibold">до, ₸</span>
          <input
            type="number"
            step={10000}
            value={max}
            onChange={(e) => setMax(Number(e.target.value))}
            className={field}
          />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="font-semibold">График</span>
          <select
            value={schedule}
            onChange={(e) => setSchedule(e.target.value)}
            className={field}
          >
            {SCHEDULE_OPTIONS.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-2.5 self-end pb-2.5">
          <input
            type="checkbox"
            checked={trains}
            onChange={(e) => setTrains(e.target.checked)}
            className="size-4 accent-[var(--color-brand-900)]"
          />
          <span className="font-semibold">Готовы обучать недостающему</span>
        </label>
        <fieldset className="sm:col-span-2">
          <legend className="mb-1.5 font-semibold">Условия</legend>
          <div className="flex flex-wrap gap-2">
            {PERK_KEYS.map((p) => (
              <label
                key={p}
                className={cx(
                  "cursor-pointer rounded-full border px-3 py-1.5 text-[13px] font-semibold",
                  perks.includes(p)
                    ? "border-ink bg-ink text-on-brand"
                    : "border-line-strong text-ink-muted",
                )}
              >
                <input
                  type="checkbox"
                  className="sr-only"
                  checked={perks.includes(p)}
                  onChange={() =>
                    setPerks(
                      perks.includes(p)
                        ? perks.filter((x) => x !== p)
                        : [...perks, p],
                    )
                  }
                />
                {PERK_LABEL[p]}
              </label>
            ))}
          </div>
        </fieldset>
        <label className="flex flex-col gap-1.5 sm:col-span-2">
          <span className="font-semibold">Чем предстоит заниматься</span>
          <textarea
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            rows={3}
            className="rounded-[14px] border border-line-strong bg-surface px-3 py-2"
          />
        </label>
        <p className="text-[12.5px] text-ink-subtle sm:col-span-2">
          Требования роли «{role.title}»:{" "}
          {role.requiredSkillIds
            .map((k) => skillById[k].name.toLowerCase())
            .join(", ")}
          .
        </p>
      </div>
    </Modal>
  );
}
