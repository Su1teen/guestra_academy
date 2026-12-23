import { Link } from "react-router";
import { ArrowRight, ChevronRight } from "@/ui/icons";
import { useApp } from "@/store/store";
import { DEMO_TODAY, departments, MANAGER_ID, staff } from "@/data/org";
import { employerView, linkState, unreadCount } from "@/engine/talent";
import { learnerAsTalentCandidate } from "@/engine/rating";
import { ackState } from "@/engine/sop";
import { talentSeed } from "@/data/talent";
import { examById } from "@/data/exams";
import { attentionQueue, kpis, skillHeatmap } from "@/engine/business";
import { programProgress } from "@/engine/derive";
import { formatScore } from "@/engine/rubric";
import { ButtonLink, Panel, ProgressBar, SectionTitle, cx } from "@/ui/primitives";
import { dueLabel, fmtDate, fmtDateTime, plural } from "@/ui/format";
import { Initials, Kpi, deptName, personById, roleTitle, siteName } from "./shared";

export function ManagerHome() {
  const s = useApp();
  const me = staff.find((x) => x.id === MANAGER_ID)!;
  const q = attentionQueue(s);
  const k = kpis(s, {});
  const hm = skillHeatmap(s, {});
  const readiness = departments
    .map((d) => {
      const cells = hm.cells.filter((c) => c.departmentId === d.id);
      const req = cells.reduce((t, c) => t + c.required, 0);
      const conf = cells.reduce((t, c) => t + c.confirmed, 0);
      return { d, req, conf, people: s.people.filter((p) => p.departmentId === d.id).length };
    })
    .filter((x) => x.people > 0);
  const findings = s.findings.filter((f) => f.status === "open" || f.status === "recheck" || (f.status === "in_progress" && f.dueDate && f.dueDate < DEMO_TODAY));
  const acks = s.sops.map((d) => ackState(s, d)).filter((a) => a.overdue);
  const vacOf = (id: string) => s.vacancies.find((v) => v.id === id);
  const own = s.applications.filter((a) => vacOf(a.vacancyId)?.employerId === "emp-gh");
  const apps = own.filter((a) => !a.employerAction && linkState(a, "employer", vacOf(a.vacancyId)) === "incoming");
  const chats = own.filter((a) => linkState(a, "employer", vacOf(a.vacancyId)) === "match" && unreadCount(s.messages, a, "employer") > 0);
  const agreed = own.filter((a) => a.stage === "offer" && a.offer?.answer === "accepted");
  // Names respect the candidate's privacy: an anonymous candidate stays under their alias.
  const candName = (a: (typeof own)[number]) => {
    const c = a.candidateId === "cand-learner" ? learnerAsTalentCandidate(s) : talentSeed.find((x) => x.id === a.candidateId);
    if (!c) return a.candidateId;
    const v = employerView(c, a);
    return v.anonymous ? `«${v.name}»` : v.name;
  };

  type Row = { key: string; kind: string; tone: "danger" | "warning" | "neutral"; title: string; meta: string; to: string };
  const rows: Row[] = [
    ...q.pending.map((a) => ({
      key: a.id,
      kind: "Проверка",
      tone: "warning" as const,
      title: `${personById(s.people, a.personId)?.name} · ${examById[a.examId].title}`,
      meta: `${a.pendingReason ?? "Есть неопределённый критерий"} · ${fmtDateTime(a.submittedAt)}`,
      to: `/business/review?attempt=${a.id}`,
    })),
    ...findings.map((f) => ({
      key: f.id,
      kind: "Качество",
      tone: f.severity === "critical" ? ("danger" as const) : ("warning" as const),
      title: `${f.area} · ${f.description}`,
      meta: f.status === "open" ? "Нужно определить причину и ответственного" : f.status === "recheck" ? "Нужна повторная проверка" : `Действие просрочено · срок ${fmtDate(f.dueDate)}`,
      to: `/quality?finding=${f.id}`,
    })),
    ...q.overdue.map((a) => ({
      key: a.assignment.id,
      kind: "Обучение",
      tone: "danger" as const,
      title: `${personById(s.people, a.assignment.personId)?.name} · ${a.program.title}`,
      meta: `${dueLabel(a.assignment.dueDate)} · ${a.done} из ${a.total} шагов`,
      to: `/business/people/${a.assignment.personId}`,
    })),
    ...q.failed.map((a) => ({
      key: a.id,
      kind: "Экзамен",
      tone: "neutral" as const,
      title: `${personById(s.people, a.personId)?.name} · ${examById[a.examId].title}`,
      meta: `Не сдан: ${formatScore(a.score)} при проходном ${examById[a.examId].passScore}`,
      to: `/business/people/${a.personId}`,
    })),
    ...acks.map((a) => ({
      key: `ack-${a.sop.id}`,
      kind: "Стандарт",
      tone: "warning" as const,
      title: `${a.sop.code} v${a.sop.version} · ${a.sop.title}`,
      meta: `Не ознакомлены ${a.pending.length} из ${a.audience.length}: ${a.pending.map((p) => p.name).join(", ")}`,
      to: `/business/content?tab=sops`,
    })),
    ...chats.map((a) => ({
      key: `chat-${a.id}`,
      kind: "Подбор",
      tone: "neutral" as const,
      title: `${candName(a)} · ${vacOf(a.vacancyId)?.title}`,
      meta: `Новые сообщения: ${unreadCount(s.messages, a, "employer")}`,
      to: `/talent/chat/${a.id}`,
    })),
    ...agreed.map((a) => ({
      key: `offer-${a.id}`,
      kind: "Подбор",
      tone: "warning" as const,
      title: `${candName(a)} · ${vacOf(a.vacancyId)?.title}`,
      meta: "Предложение принято, оформите приём",
      to: `/talent/candidate/${a.candidateId}?vacancy=${a.vacancyId}`,
    })),
    // Отклики одной вакансии — одной строкой: десять строк подряд прятали бы остальные задачи.
    ...[...new Set(apps.map((a) => a.vacancyId))].map((id) => {
      const list = apps.filter((a) => a.vacancyId === id);
      return {
        key: `apps-${id}`,
        kind: "Подбор",
        tone: "neutral" as const,
        title: `${vacOf(id)?.title} · ${list.length} ${plural(list.length, "новый отклик", "новых отклика", "новых откликов")}`,
        meta: list.map(candName).join(", "),
        to: `/talent?vacancy=${id}&stage=new`,
      };
    }),
  ];
  const total = rows.length;

  return (
    <div className="animate-in">
      <header className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-[28px] font-bold leading-tight tracking-tight text-ink md:text-[34px]">Добрый день, {me.name.split(" ")[0]}</h1>
          <p className="mt-1 text-[15px] text-ink-muted">
            {total ? `${total} ${plural(total, "вопрос требует", "вопроса требуют", "вопросов требуют")} решения.` : "Срочных вопросов нет."}
          </p>
        </div>
        <ButtonLink to="/business" variant="secondary" iconRight={ArrowRight}>
          Сотрудники
        </ButtonLink>
      </header>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex min-w-0 flex-col gap-8">
          <section aria-labelledby="inbox">
            <SectionTitle id="inbox">Требует решения</SectionTitle>
            {rows.length === 0 ? (
              <p className="text-[14px] text-ink-muted">Срочных вопросов нет.</p>
            ) : (
              <Panel className="overflow-hidden">
                <ul className="divide-y divide-line">
                  {rows.map((r) => (
                    <li key={r.key}>
                      <Link to={r.to} className="group flex items-center gap-4 px-5 py-3.5 transition-colors hover:bg-surface-sunken/70">
                        <span
                          className={cx(
                            "w-[88px] shrink-0 text-[12.5px] font-bold",
                            r.tone === "danger" ? "text-danger" : r.tone === "warning" ? "text-warning" : "text-ink-subtle",
                          )}
                        >
                          {r.kind}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-semibold text-ink group-hover:text-brand-900">{r.title}</span>
                          <span className="mt-0.5 block truncate text-[13px] text-ink-muted">{r.meta}</span>
                        </span>
                        <ChevronRight className="size-4 shrink-0 text-ink-subtle" aria-hidden />
                      </Link>
                    </li>
                  ))}
                </ul>
              </Panel>
            )}
          </section>

          <section aria-labelledby="onb">
            <SectionTitle id="onb">Адаптация</SectionTitle>
            {q.onboarding.length === 0 ? (
              <p className="text-[14px] text-ink-muted">Новых сотрудников на адаптации нет.</p>
            ) : (
              <ul className="flex flex-col divide-y divide-line rounded-[24px] bg-surface shadow-card">
                {q.onboarding.map((p) => {
                  const progs = s.assignments.filter((a) => a.personId === p.id && !a.removed).map((a) => programProgress(s, p.id, a.programId));
                  const done = progs.reduce((t, x) => t + x.done, 0);
                  const all = progs.reduce((t, x) => t + x.total, 0);
                  return (
                    <li key={p.id}>
                      <Link to={`/business/people/${p.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-canvas/60">
                        <Initials name={p.name} />
                        <span className="min-w-0 flex-1">
                          <span className="block font-semibold">{p.name}</span>
                          <span className="block text-[13px] text-ink-muted">
                            {roleTitle(p.roleProfileId)} · {siteName(p.siteId)}
                          </span>
                        </span>
                        <span className="w-28 shrink-0 text-right text-[13px] text-ink-muted">
                          {all ? (
                            <>
                              <ProgressBar value={(done / all) * 100} label={`Адаптация ${p.name}`} />
                              <span className="mt-1 block tabular">
                                {done} из {all} уроков
                              </span>
                            </>
                          ) : (
                            "нет назначений"
                          )}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>

        <aside className="flex flex-col gap-6">
          <Panel className="p-5">
            <h2 className="text-[15px] font-bold">Показатели · обе площадки</h2>
            <div className="mt-4 grid gap-5">
              <Kpi label="Обязательное обучение завершено" value={k.completion.value} sub={`${k.completion.num} из ${k.completion.den} назначений`} />
              <Kpi label="Экзамены сданы" value={k.passRate.value} sub={`${k.passRate.num} из ${k.passRate.den} проверенных попыток`} />
              <Kpi label="Навыки ролей подтверждены" value={k.coverage.value} sub={`${k.coverage.num} из ${k.coverage.den} пар «сотрудник — навык»`} />
            </div>
            <ButtonLink to="/intelligence" variant="secondary" className="mt-5 w-full" iconRight={ArrowRight}>
              Открыть аналитику
            </ButtonLink>
          </Panel>
          <Panel className="p-5">
            <h2 className="text-[15px] font-bold">Готовность подразделений</h2>
            <p className="mt-1 text-[12.5px] text-ink-subtle">Доля подтверждённых навыков, обязательных по роли</p>
            <ul className="mt-3 flex flex-col gap-3">
              {readiness.map((r) => (
                <li key={r.d.id}>
                  <Link to={`/business?dept=${r.d.id}`} className="block rounded-md hover:bg-canvas/60">
                    <span className="flex items-baseline justify-between gap-3 text-[14px]">
                      <span className="font-semibold">{deptName(r.d.id)}</span>
                      <span className="tabular text-ink-muted">
                        {r.conf} из {r.req}
                      </span>
                    </span>
                    <ProgressBar value={r.req ? (r.conf / r.req) * 100 : 0} label={`Готовность ${r.d.name}`} className="mt-1.5" />
                  </Link>
                </li>
              ))}
            </ul>
          </Panel>
        </aside>
      </div>
    </div>
  );
}
