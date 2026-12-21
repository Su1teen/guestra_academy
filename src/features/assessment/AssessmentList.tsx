import { Link, useSearchParams } from "react-router";
import { ArrowRight } from "@/ui/icons";
import * as Tabs from "@radix-ui/react-tabs";
import { useApp } from "@/store/store";
import { LEARNER_ID } from "@/data/org";
import { exams, examById } from "@/data/exams";
import { activeAssignments, examAvailability, examStatusFor, programById } from "@/engine/derive";
import { formatScore } from "@/engine/rubric";
import { EmptyState, PageHeader, Panel, StatusLabel, cx } from "@/ui/primitives";
import { dueLabel, fmtDateTime, plural } from "@/ui/format";
import { LearningNav } from "../learning/LearningNav";

export function AssessmentList({ embedded = false }: { embedded?: boolean } = {}) {
  const s = useApp();
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") ?? "available";
  const assignedExamIds = activeAssignments(s, LEARNER_ID).map((a) => ({ examId: programById[a.programId].examId, due: a.dueDate }));
  const history = s.attempts
    .filter((a) => a.personId === LEARNER_ID && a.status !== "in_progress")
    .sort((a, b) => (b.submittedAt ?? "").localeCompare(a.submittedAt ?? ""));

  const ExamRow = ({ id, due }: { id: string; due?: string }) => {
    const e = examById[id];
    const av = examAvailability(s, LEARNER_ID, id);
    const st = examStatusFor(s, LEARNER_ID, id);
    return (
      <li>
        <Link to={`/assessment/${id}`} className="group grid gap-2 px-4 py-4 transition-colors hover:bg-surface-sunken md:grid-cols-[minmax(0,1fr)_185px_150px_20px] md:items-center md:px-5">
          <span className="min-w-0">
            <span className="flex flex-wrap items-center gap-2 text-[12px] font-medium text-ink-subtle tabular">
              <span className="font-mono">{e.id}</span>
              <span>·</span>
              <span>{e.parts.map((p) => p.title.replace(/ \(.+\)/, "")).join(" + ")}</span>
            </span>
            <span className="mt-1 block text-[16px] font-bold text-ink">{e.title}</span>
            <span className="block text-[13.5px] text-ink-muted">{e.summary}</span>
          </span>
          <span className="text-[13px] text-ink-muted">
            <span className="font-semibold text-ink">Проходной {e.passScore}</span> · {e.maxAttempts} {plural(e.maxAttempts, "попытка", "попытки", "попыток")}
            {due && <span className="block text-ink-subtle">{dueLabel(due)}</span>}
          </span>
          <span className="md:text-right">{s.role === "learner" && (av.locked && st === "not_started" ? <StatusLabel status="locked" /> : <StatusLabel status={st as never} />)}</span>
          <ArrowRight className="hidden size-4 text-ink-subtle transition-transform group-hover:translate-x-0.5 group-hover:text-ink md:block" aria-hidden />
        </Link>
      </li>
    );
  };

  const tabCls = "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-4 text-[14px] font-semibold text-ink-muted transition-colors hover:text-ink data-[state=active]:bg-brand-900 data-[state=active]:text-on-brand";

  return (
    <div className="animate-in mx-auto max-w-[1180px]">
      {!embedded && <PageHeader title="Экзамены" description="Проверка знаний, практические экзамены и аттестация для получения сертификатов." />}
      {s.role === "learner" && !embedded && <LearningNav selected="checks" />}
      {embedded && <p className="mb-4 text-[14px] text-ink-muted">Проверки знаний и экзамены для получения сертификатов.</p>}
      <Tabs.Root value={tab} onValueChange={(v) => setParams({ ...(embedded ? { view: "checks" } : {}), tab: v }, { replace: true })}>
        <Tabs.List className="mb-5 no-scrollbar flex gap-1.5 overflow-x-auto" aria-label="Экзамены">
          <Tabs.Trigger value="available" className={tabCls}>
            Доступные
          </Tabs.Trigger>
          <Tabs.Trigger value="assigned" className={tabCls}>
            Назначенные
          </Tabs.Trigger>
          <Tabs.Trigger value="history" className={tabCls}>
            История
          </Tabs.Trigger>
        </Tabs.List>
        <Tabs.Content value="available">
          <Panel className="overflow-hidden">
            <ul className="divide-y divide-line">
              {exams.map((e) => (
                <ExamRow key={e.id} id={e.id} />
              ))}
            </ul>
          </Panel>
        </Tabs.Content>
        <Tabs.Content value="assigned">
          {assignedExamIds.length === 0 ? (
            <EmptyState title="Назначенных экзаменов нет" text="Экзамены назначаются вместе с программами." />
          ) : (
            <Panel className="overflow-hidden">
              <ul className="divide-y divide-line">
                {assignedExamIds.map((x) => (
                  <ExamRow key={x.examId} id={x.examId} due={x.due} />
                ))}
              </ul>
            </Panel>
          )}
        </Tabs.Content>
        <Tabs.Content value="history">
          {history.length === 0 ? (
            <EmptyState title="Попыток пока нет" text="Отправленные попытки появятся здесь вместе с баллом и статусом проверки." />
          ) : (
            <Panel className="overflow-hidden">
              <ul className="divide-y divide-line">
                {history.map((a) => (
                  <li key={a.id}>
                    <Link to={`/assessment/${a.examId}`} className="flex items-center gap-4 px-4 py-3.5 hover:bg-surface-sunken md:px-5">
                      <span className="min-w-0 flex-1">
                        <span className="block text-[15px] font-bold text-ink">{examById[a.examId].title}</span>
                        <span className="block text-[13px] text-ink-muted">{fmtDateTime(a.submittedAt)}</span>
                      </span>
                      <span className={cx("text-[15px] font-bold tabular", a.score === null && "text-ink-subtle")}>{formatScore(a.score)}</span>
                      <StatusLabel status={a.status as never} filled />
                    </Link>
                  </li>
                ))}
              </ul>
            </Panel>
          )}
        </Tabs.Content>
      </Tabs.Root>
    </div>
  );
}
