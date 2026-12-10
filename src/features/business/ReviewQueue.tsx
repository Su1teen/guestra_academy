import { useState } from "react";
import { Link, useSearchParams } from "react-router";
import { CheckCircle2, Inbox, RotateCcw } from "lucide-react";
import { useApp } from "@/store/store";
import type { CriterionLevel, ExamAttempt } from "@/domain/types";
import { examById } from "@/data/exams";
import { simulationById } from "@/engine/derive";
import { formatScore, rubricScore } from "@/engine/rubric";
import { computeAttempt } from "@/engine/exam";
import type { MentorLevels } from "@/store/store";
import { ConfirmDialog } from "@/ui/dialog";
import { Button, EmptyState, PageHeader, Panel, StatusLabel, cx } from "@/ui/primitives";
import { fmtDateTime } from "@/ui/format";
import { Notice, RoleGate, personById } from "./shared";

export function ReviewQueue() {
  return (
    <RoleGate allow={["manager"]} title="Очередь проверки">
      <Queue />
    </RoleGate>
  );
}

function Queue() {
  const s = useApp();
  const [params, setParams] = useSearchParams();
  const [msg, setMsg] = useState<string | null>(null);
  const pending = s.attempts.filter((a) => a.status === "pending_review").sort((a, b) => (a.submittedAt ?? "").localeCompare(b.submittedAt ?? ""));
  const done = s.attempts
    .filter((a) => a.review && !a.seeded)
    .sort((a, b) => (b.review!.at ?? "").localeCompare(a.review!.at ?? ""));
  const selId = params.get("attempt") ?? pending[0]?.id;
  const sel = pending.find((a) => a.id === selId);

  return (
    <div className="animate-in">
      <PageHeader
        title="Проверки"
        description="Попытки, где автоматическая оценка не смогла определить критерий. Оцените каждый такой критерий по шкале 0–4 рядом с доказательствами и примите решение. Первичные ответы не меняются."
      />
      {msg && <Notice onClose={() => setMsg(null)}>{msg}</Notice>}

      {pending.length === 0 ? (
        <EmptyState icon={Inbox} title="Очередь пуста" text="Новых попыток нет. Они появятся, когда автоматическая оценка не сможет определить критерий." />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
          <nav aria-label="Попытки на проверке">
            <ul className="flex flex-col gap-2">
              {pending.map((a) => {
                const p = personById(s.people, a.personId);
                return (
                  <li key={a.id}>
                    <button
                      onClick={() => setParams({ attempt: a.id }, { replace: true })}
                      aria-current={a.id === sel?.id ? "true" : undefined}
                      className={cx("w-full rounded-lg border px-4 py-3 text-left", a.id === sel?.id ? "border-brand-600 bg-brand-50/60" : "border-line bg-surface hover:border-line-strong")}
                    >
                      <span className="block font-semibold">{p?.name}</span>
                      <span className="block text-[13px] text-ink-muted">
                        {a.examId} · {examById[a.examId].title}
                      </span>
                      <span className="mt-1 block text-[12.5px] text-ink-subtle">Отправлено {fmtDateTime(a.submittedAt)}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>
          {sel ? <ReviewPanel key={sel.id} a={sel} onDone={(m) => { setMsg(m); setParams({}, { replace: true }); }} /> : <EmptyState title="Выберите попытку" />}
        </div>
      )}

      {done.length > 0 && (
        <section aria-labelledby="done" className="mt-10">
          <h2 id="done" className="mb-3 text-[18px] font-bold">
            Недавние решения
          </h2>
          <ul className="flex flex-col divide-y divide-line rounded-xl border border-line bg-surface">
            {done.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-[14px]">
                <span>
                  <Link to={`/business/people/${a.personId}`} className="font-semibold hover:underline">
                    {personById(s.people, a.personId)?.name}
                  </Link>
                  <span className="text-ink-muted">
                    {" "}
                    · {a.examId} · «{a.review!.comment}»
                  </span>
                </span>
                <span className="flex items-center gap-3">
                  <span className="font-bold tabular">{a.score === null ? "—" : formatScore(a.score)}</span>
                  <StatusLabel status={a.status === "returned" ? "returned" : a.status === "passed" ? "passed" : "failed"} />
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

export const LEVELS: Array<{ level: CriterionLevel; label: string; text: string }> = [
  { level: 0, label: "0", text: "Не выполнено или нарушает стандарт" },
  { level: 1, label: "1", text: "Попытка есть, но с существенными ошибками" },
  { level: 2, label: "2", text: "Выполнено частично, нужна доработка" },
  { level: 3, label: "3", text: "Выполнено по стандарту" },
  { level: 4, label: "4", text: "Образцово: стандарт и забота о госте" },
];

function ReviewPanel({ a, onDone }: { a: ExamAttempt; onDone: (m: string) => void }) {
  const s = useApp();
  const reviewAttempt = useApp((x) => x.reviewAttempt);
  const exam = examById[a.examId];
  const person = personById(s.people, a.personId);
  const [levels, setLevels] = useState<MentorLevels>({});
  const [comment, setComment] = useState("");
  const [confirm, setConfirm] = useState<null | "accepted" | "returned">(null);
  const [error, setError] = useState<string | null>(null);

  const linked = Object.entries(a.partRunIds)
    .map(([partId, runId]) => ({ partId, run: s.runs.find((r) => r.id === runId) }))
    .filter((x): x is { partId: string; run: NonNullable<typeof x.run> } => !!x.run);
  const open = linked.flatMap(({ run }) => (run.result?.criteria ?? []).filter((c) => c.level === null).map((c) => ({ runId: run.id, c })));
  const missing = open.filter(({ runId, c }) => levels[runId]?.[c.id] === undefined);

  // Preview with the same exam engine the store applies on acceptance.
  const preview = (() => {
    if (missing.length) return null;
    const runs = Object.fromEntries(
      linked.map(({ partId, run }) => {
        const lv = levels[run.id] ?? {};
        const criteria = (run.result?.criteria ?? []).map((c) => (c.level === null && lv[c.id] !== undefined ? { ...c, level: lv[c.id] } : c));
        return [partId, run.result ? { ...run, result: { ...run.result, criteria, score: rubricScore(criteria) } } : run];
      }),
    );
    return computeAttempt(exam, a.answers, runs);
  })();

  const setLevel = (runId: string, cid: string, level: CriterionLevel) => {
    setError(null);
    setLevels((cur) => ({ ...cur, [runId]: { ...cur[runId], [cid]: level } }));
  };

  const check = (decision: "accepted" | "returned") => {
    if (comment.trim().length < 5) return setError("Комментарий обязателен: минимум 5 символов. Сотрудник увидит его в разборе.");
    if (decision === "accepted" && missing.length) return setError(`Оцените все неопределённые критерии: осталось ${missing.length}.`);
    setError(null);
    setConfirm(decision);
  };

  return (
    <div className="flex min-w-0 flex-col gap-5">
      <Panel className="p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 className="text-[18px] font-bold">
            {person?.name} · {exam.title}
          </h2>
          <span className="text-[13px] text-ink-muted">отправлено {fmtDateTime(a.submittedAt)}</span>
        </div>
        <p className="mt-2 rounded-lg bg-warning-soft px-3.5 py-2.5 text-[14px] text-warning">{a.pendingReason ?? "Есть неопределённый критерий."}</p>
        <table className="mt-4 w-full text-[14px]">
          <caption className="sr-only">Части экзамена</caption>
          <thead className="text-left text-[12.5px] text-ink-muted">
            <tr>
              <th className="py-1.5 font-semibold">Часть</th>
              <th className="py-1.5 font-semibold">Вес</th>
              <th className="py-1.5 text-right font-semibold">Балл</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {exam.parts.map((p) => (
              <tr key={p.id}>
                <td className="py-2">{p.title}</td>
                <td className="py-2 tabular text-ink-muted">{p.weight}%</td>
                <td className="py-2 text-right font-semibold tabular">{a.partScores[p.id] === null ? <span className="text-warning">нужна оценка</span> : formatScore(a.partScores[p.id])}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>

      {linked.map(({ partId, run }) => {
        const sim = simulationById[run.simulationId];
        return (
          <Panel key={partId} className="p-5">
            <h3 className="text-[15px] font-bold">{sim.title}</h3>
            {run.messages.length > 0 && (
              <ol className="mt-3 flex flex-col gap-2 text-[14px]" aria-label="Диалог попытки">
                {run.messages
                  .filter((m) => m.from !== "system")
                  .map((m) => (
                    <li key={m.id} className={cx("max-w-[85%] rounded-lg px-3.5 py-2.5", m.from === "learner" ? "self-end bg-brand-50" : "bg-canvas")}>
                      <span className="mb-0.5 block text-[12px] font-semibold text-ink-muted">{m.from === "learner" ? person?.name : "Гость"}</span>
                      {m.text}
                    </li>
                  ))}
              </ol>
            )}
            {run.result && (
              <ul className="mt-4 flex flex-col divide-y divide-line border-t border-line text-[13.5px]">
                {run.result.criteria.map((c) => {
                  const chosen = levels[run.id]?.[c.id];
                  return (
                    <li key={c.id} className="py-3">
                      <div className="flex items-start justify-between gap-4">
                        <span>
                          <span className="font-semibold">{c.label}</span> <span className="text-ink-subtle">· {c.weight}%</span>
                          <span className="block text-ink-muted">{c.note}</span>
                          {c.evidence.length > 0 && <span className="mt-1 block text-[12.5px] italic text-ink-subtle">«{c.evidence.join("» · «")}»</span>}
                        </span>
                        {c.level !== null && <span className="shrink-0 font-semibold tabular">{c.level}/4</span>}
                      </div>
                      {c.level === null && (
                        <fieldset className="mt-2.5">
                          <legend className="mb-1.5 text-[12.5px] font-semibold text-warning">Оценка наставника</legend>
                          <div className="grid gap-1.5 sm:grid-cols-5">
                            {LEVELS.map((L) => (
                              <label
                                key={L.level}
                                className={cx(
                                  "flex cursor-pointer flex-col gap-0.5 rounded-lg border px-2.5 py-2 text-[12.5px] leading-snug",
                                  chosen === L.level ? "border-brand-600 bg-brand-50/70" : "border-line hover:border-line-strong",
                                )}
                              >
                                <span className="flex items-center gap-1.5">
                                  <input
                                    type="radio"
                                    name={`${run.id}-${c.id}`}
                                    checked={chosen === L.level}
                                    onChange={() => setLevel(run.id, c.id, L.level)}
                                    className="size-3.5 accent-[var(--color-brand-900)]"
                                  />
                                  <span className="font-bold text-ink">{L.label}</span>
                                </span>
                                <span className="text-ink-muted">{L.text}</span>
                              </label>
                            ))}
                          </div>
                        </fieldset>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>
        );
      })}

      <Panel className="p-5">
        <h3 className="text-[15px] font-bold">Решение</h3>
        <label className="mt-3 flex flex-col gap-1.5 text-[14px]">
          <span className="font-semibold">Комментарий для сотрудника</span>
          <textarea name="review-comment" value={comment} onChange={(e) => setComment(e.target.value)} rows={3} maxLength={400} className="rounded-lg border border-line-strong bg-surface px-3 py-2" placeholder="Что получилось, что доработать, на что опираться в следующий раз…" />
        </label>
        <p className="mt-3 text-[13.5px] text-ink-muted" aria-live="polite">
          {preview && preview.score !== null ? (
            <>
              Итог при принятии: <strong className="tabular text-ink">{formatScore(preview.score)}</strong> при проходном {exam.passScore} →{" "}
              {preview.status === "passed" ? "сдано" : "не сдано"}
              {preview.critical.length ? " (есть критическое нарушение)" : ""}.
            </>
          ) : open.length ? (
            `Оцените критерии без данных (${missing.length} из ${open.length} осталось), чтобы увидеть итог.`
          ) : null}
        </p>
        {error && (
          <p role="alert" className="mt-2 text-[14px] font-semibold text-danger">
            {error}
          </p>
        )}
        <div className="mt-4 flex flex-wrap gap-2">
          <Button icon={CheckCircle2} onClick={() => check("accepted")}>
            Принять
          </Button>
          <Button variant="secondary" icon={RotateCcw} onClick={() => check("returned")}>
            Вернуть на доработку
          </Button>
        </div>
      </Panel>

      <ConfirmDialog
        open={!!confirm}
        onOpenChange={(o) => !o && setConfirm(null)}
        title={confirm === "accepted" ? "Принять оценку?" : "Вернуть на доработку?"}
        description={
          confirm === "accepted"
            ? `Итог ${formatScore(preview?.score ?? null)} — ${preview?.status === "passed" ? "экзамен будет засчитан" : "экзамен не будет засчитан"}. Решение попадёт в профиль ${person?.name}.`
            : `Попытка не будет засчитана, ${person?.name} сможет пройти экзамен заново. Комментарий увидит сотрудник.`
        }
        confirmLabel={confirm === "accepted" ? "Принять" : "Вернуть"}
        onConfirm={() => {
          reviewAttempt(a.id, confirm!, comment.trim(), confirm === "accepted" ? levels : undefined);
          onDone(confirm === "accepted" ? `Оценка принята: ${person?.name}, ${exam.title}.` : `Попытка возвращена на доработку: ${person?.name}, ${exam.title}.`);
        }}
      />
    </div>
  );
}
