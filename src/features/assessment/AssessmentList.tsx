import { Link, useSearchParams } from "react-router";
import { ArrowRight } from "lucide-react";
import * as Tabs from "@radix-ui/react-tabs";
import { useApp } from "@/store/store";
import { LEARNER_ID } from "@/data/org";
import { exams, examById } from "@/data/exams";
import { activeAssignments, examAvailability, examStatusFor, programById } from "@/engine/derive";
import { formatScore } from "@/engine/rubric";
import { EmptyState, PageHeader, StatusLabel, cx } from "@/ui/primitives";
import { dueLabel, fmtDateTime, plural } from "@/ui/format";

export function AssessmentList() {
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
        <Link to={`/assessment/${id}`} className="group grid gap-2 px-4 py-4 hover:bg-canvas md:grid-cols-[minmax(0,1fr)_170px_150px_20px] md:items-center md:px-5">
          <span className="min-w-0">
            <span className="text-[12.5px] font-semibold text-ink-muted tabular">
              {e.id} · {e.parts.map((p) => p.title.replace(/ \(.+\)/, "")).join(" + ")}
            </span>
            <span className="mt-0.5 block text-[15.5px] font-bold">{e.title}</span>
            <span className="block text-[13.5px] text-ink-muted">{e.summary}</span>
          </span>
          <span className="text-[13px] text-ink-muted">
            Проходной {e.passScore} · {e.maxAttempts} {plural(e.maxAttempts, "попытка", "попытки", "попыток")}
            {due && <span className="block">{dueLabel(due)}</span>}
          </span>
          <span className="md:text-right">{s.role === "learner" && (av.locked && st === "not_started" ? <StatusLabel status="locked" /> : <StatusLabel status={st as never} />)}</span>
          <ArrowRight className="hidden size-4 text-ink-subtle md:block" aria-hidden />
        </Link>
      </li>
    );
  };

  const tabCls = "relative h-10 px-1 text-[14px] font-semibold text-ink-muted data-[state=active]:text-ink after:absolute after:inset-x-0 after:-bottom-px after:h-0.5 after:rounded-full data-[state=active]:after:bg-brand-600";

  return (
    <div className="animate-in">
      <PageHeader title="Assessment" description="Проверка знаний, практические экзамены и комплексная аттестация. Баллы рассчитываются только по фактическим ответам." />
      <Tabs.Root value={tab} onValueChange={(v) => setParams({ tab: v }, { replace: true })}>
        <Tabs.List className="mb-5 flex gap-6 border-b border-line" aria-label="Экзамены">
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
          <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
            {exams.map((e) => (
              <ExamRow key={e.id} id={e.id} />
            ))}
          </ul>
        </Tabs.Content>
        <Tabs.Content value="assigned">
          {assignedExamIds.length === 0 ? (
            <EmptyState title="Назначенных экзаменов нет" text="Экзамены назначаются вместе с программами." />
          ) : (
            <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
              {assignedExamIds.map((x) => (
                <ExamRow key={x.examId} id={x.examId} due={x.due} />
              ))}
            </ul>
          )}
        </Tabs.Content>
        <Tabs.Content value="history">
          {history.length === 0 ? (
            <EmptyState title="Попыток пока нет" text="Отправленные попытки появятся здесь вместе с баллом и статусом проверки." />
          ) : (
            <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
              {history.map((a) => (
                <li key={a.id}>
                  <Link to={`/assessment/${a.examId}`} className="flex items-center gap-4 px-4 py-3.5 hover:bg-canvas md:px-5">
                    <span className="min-w-0 flex-1">
                      <span className="block text-[15px] font-semibold">{examById[a.examId].title}</span>
                      <span className="block text-[13px] text-ink-muted">{fmtDateTime(a.submittedAt)}</span>
                    </span>
                    <span className={cx("text-[15px] font-bold tabular", a.score === null && "text-ink-subtle")}>{formatScore(a.score)}</span>
                    <StatusLabel status={a.status as never} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Tabs.Content>
      </Tabs.Root>
    </div>
  );
}
