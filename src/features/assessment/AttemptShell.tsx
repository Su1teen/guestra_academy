import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, ArrowRight, Check, CheckCircle2, Gamepad2, LogOut, Send } from "@/ui/icons";
import { useApp } from "@/store/store";
import type { Exam, ExamAttempt } from "@/domain/types";
import { questionById } from "@/data/questions";
import { simulationById } from "@/engine/derive";
import { Button, cx } from "@/ui/primitives";
import { ConfirmDialog } from "@/ui/dialog";
import { RoleplaySession } from "../simulation/RoleplaySession";
import { finishRoleplay, useStartRun } from "../simulation/SimulationPage";
import { roleplays } from "../simulation/registry";
import { mechanicComponents } from "../simulation/mechanics";

type Step = { kind: "q"; partId: string; qid: string } | { kind: "sim"; partId: string; simId: string; title: string } | { kind: "review" };

export function buildSteps(exam: Exam): Step[] {
  const steps: Step[] = [];
  exam.parts.forEach((p) => {
    if (p.kind === "questions") p.questionIds.forEach((qid) => steps.push({ kind: "q", partId: p.id, qid }));
    else steps.push({ kind: "sim", partId: p.id, simId: p.simulationId, title: p.title });
  });
  steps.push({ kind: "review" });
  return steps;
}

function SimStep({ exam, attempt, step, onDone }: { exam: Exam; attempt: ExamAttempt; step: Extract<Step, { kind: "sim" }>; onDone: () => void }) {
  const runs = useApp((s) => s.runs);
  const linkRun = useApp((s) => s.linkRun);
  const start = useStartRun(step.simId, "exam", attempt.id);
  const runId = attempt.partRunIds[step.partId];
  const run = runs.find((r) => r.id === runId);
  const sim = simulationById[step.simId];
  const Mechanic = mechanicComponents[sim.mechanic];

  if (run && !run.finishedAt) {
    if (roleplays[step.simId])
      return (
        <RoleplaySession
          run={run}
          finishLabel="Завершить экзаменационный диалог"
          onFinish={() => {
            finishRoleplay(useApp.getState().runs.find((r) => r.id === run.id)!);
            onDone();
          }}
        />
      );
    if (Mechanic) return <Mechanic run={run} onFinished={onDone} />;
  }

  return (
    <div className="mx-auto max-w-[680px]">
      <p className="text-[13px] font-semibold text-ink-muted">Практическая часть · {exam.parts.find((p) => p.id === step.partId)?.weight}% итога</p>
      <h2 className="mt-1 font-display text-[24px] font-bold leading-snug tracking-tight">{step.title}</h2>
      <p className="mt-3 text-[15.5px] leading-relaxed text-ink">{sim.situation}</p>
      <p className="mt-2 text-[15px] leading-relaxed text-ink-muted">{sim.goal}</p>
      {run?.finishedAt ? (
        <div className="mt-6 flex items-center gap-2 rounded-[16px] bg-success-soft px-4 py-3 text-[14px] font-semibold text-success">
          <CheckCircle2 className="size-5" aria-hidden />
          Часть выполнена. Результат будет показан после отправки попытки.
        </div>
      ) : (
        <div className="mt-6 rounded-[24px] bg-surface shadow-card p-5">
          <ul className="flex flex-col gap-1.5 text-[14px] text-ink-muted">
            <li>Подсказки отключены, критерии не раскрываются до отправки.</li>
            <li>Завершённую часть нельзя пройти повторно в этой попытке.</li>
          </ul>
          <Button
            className="mt-4"
            icon={Gamepad2}
            onClick={() => {
              const id = start();
              linkRun(attempt.id, step.partId, id);
            }}
          >
            Начать практическую часть
          </Button>
        </div>
      )}
    </div>
  );
}

export function AttemptShell({ exam, attempt, onExit }: { exam: Exam; attempt: ExamAttempt; onExit: () => void }) {
  const steps = useMemo(() => buildSteps(exam), [exam]);
  const [idx, setIdx] = useState(0);
  const [exitOpen, setExitOpen] = useState(false);
  const [submitOpen, setSubmitOpen] = useState(false);
  const setAnswer = useApp((s) => s.setAnswer);
  const submitAttempt = useApp((s) => s.submitAttempt);
  const runs = useApp((s) => s.runs);
  const step = steps[idx];

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);
  useEffect(() => {
    document.getElementById("attempt-scroll")?.scrollTo({ top: 0 });
    document.querySelector('[aria-label="Задания"] [aria-current="step"]')?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [idx]);

  const isDone = (st: Step) => {
    if (st.kind === "q") return (attempt.answers[st.qid]?.length ?? 0) > 0;
    if (st.kind === "sim") return !!runs.find((r) => r.id === attempt.partRunIds[st.partId])?.finishedAt;
    return false;
  };
  const missing = steps.filter((st) => st.kind !== "review" && !isDone(st));
  const inSim = step.kind === "sim" && (() => {
    const r = runs.find((x) => x.id === attempt.partRunIds[step.partId]);
    return r && !r.finishedAt;
  })();

  return createPortal(
    <div className="fixed inset-0 z-40 flex flex-col bg-canvas" role="dialog" aria-modal="true" aria-label={`Экзамен ${exam.title}`}>
      <header className="border-b border-line bg-canvas/85 backdrop-blur-xl">
        <div className="mx-auto flex h-[60px] max-w-[1180px] items-center gap-4 px-4 md:px-6">
          <div className="min-w-0 flex-1">
            <p className="truncate text-[15px] font-bold leading-tight">{exam.title}</p>
            <p className="text-[12.5px] text-ink-muted">
              {exam.id} · версия {exam.version} · ответы сохраняются автоматически
            </p>
          </div>
          <Button variant="ghost" size="sm" icon={LogOut} onClick={() => setExitOpen(true)}>
            Выйти
          </Button>
        </div>
        {/* step map */}
        <nav aria-label="Задания" className="mx-auto max-w-[1180px] overflow-x-auto px-4 pb-3 md:px-6">
          <ol className="flex min-w-max gap-1.5">
            {steps.map((st, i) => {
              const label = st.kind === "q" ? String(steps.slice(0, i + 1).filter((x) => x.kind === "q").length) : st.kind === "sim" ? (steps.filter((x) => x.kind === "sim").length > 1 ? `Практика ${st.simId}` : "Практика") : "Обзор";
              const done = isDone(st);
              return (
                <li key={i}>
                  <button
                    onClick={() => !inSim && setIdx(i)}
                    disabled={!!inSim}
                    aria-current={i === idx ? "step" : undefined}
                    aria-label={`${st.kind === "q" ? `Вопрос ${label}` : label}${done ? ", есть ответ" : ""}`}
                    className={cx(
                      "flex h-8 min-w-8 items-center justify-center gap-1 rounded-full px-2.5 text-[13px] font-semibold tabular transition-colors",
                      i === idx ? "bg-brand-900 text-on-brand" : done ? "bg-accent-soft text-ink" : "bg-surface-muted text-ink-muted hover:text-ink",
                    )}
                  >
                    {done && i !== idx && <Check className="size-3.5" aria-hidden />}
                    {label}
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>
      </header>

      <div id="attempt-scroll" className="flex-1 overflow-y-auto">
        <div className={cx("mx-auto px-4 py-8 md:px-6", inSim ? "max-w-[1180px]" : "max-w-[760px]")}>
          {step.kind === "q" && (() => {
            const q = questionById[step.qid];
            const selected = attempt.answers[q.id] ?? [];
            const n = steps.slice(0, idx + 1).filter((x) => x.kind === "q").length;
            const total = steps.filter((x) => x.kind === "q").length;
            return (
              <fieldset key={q.id}>
                <legend className="w-full">
                  <span className="text-[13px] font-semibold text-ink-muted tabular">
                    Вопрос {n} из {total}
                    {q.type === "multi" ? " · несколько вариантов" : q.type === "truefalse" ? " · верно или неверно" : " · один вариант"}
                  </span>
                  <span className="mt-2 block font-display text-[24px] font-bold leading-snug tracking-tight text-ink md:text-[28px]">{q.prompt}</span>
                </legend>
                <div className="mt-6 flex flex-col gap-2.5">
                  {q.options.map((o) => {
                    const on = selected.includes(o.id);
                    const type = q.type === "multi" ? "checkbox" : "radio";
                    return (
                      <label
                        key={o.id}
                        className={cx(
                          "flex cursor-pointer items-start gap-3 rounded-[20px] border-2 bg-surface px-4 py-4 text-[15.5px] leading-snug shadow-card transition-colors",
                          on ? "border-ink" : "border-transparent hover:border-line-strong",
                        )}
                      >
                        <input
                          type={type}
                          name={q.id}
                          checked={on}
                          onChange={() => {
                            const next = q.type === "multi" ? (on ? selected.filter((x) => x !== o.id) : [...selected, o.id]) : [o.id];
                            setAnswer(attempt.id, q.id, next);
                          }}
                          className="mt-1 size-4 shrink-0 accent-[var(--color-ink)]"
                        />
                        <span>{o.text}</span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            );
          })()}

          {step.kind === "sim" && <SimStep exam={exam} attempt={attempt} step={step} onDone={() => setIdx(idx)} />}

          {step.kind === "review" && (
            <div>
              <h2 className="font-display text-[26px] font-bold tracking-tight">Обзор ответов</h2>
              <p className="mt-2 text-[15px] text-ink-muted">Проверьте, что все задания выполнены. После отправки ответы изменить нельзя.</p>
              <ul className="mt-6 divide-y divide-line rounded-[24px] bg-surface shadow-card">
                {steps
                  .filter((st) => st.kind !== "review")
                  .map((st, i) => {
                    const done = isDone(st);
                    const title = st.kind === "q" ? questionById[st.qid].prompt : st.title;
                    return (
                      <li key={i}>
                        <button onClick={() => setIdx(steps.indexOf(st))} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-surface-sunken">
                          <span className="w-6 shrink-0 text-[13px] font-bold text-ink-subtle tabular">{i + 1}</span>
                          <span className="min-w-0 flex-1 truncate text-[14px] text-ink">{title}</span>
                          <span className={cx("shrink-0 text-[13px] font-semibold", done ? "text-success" : "text-warning")}>{done ? "Есть ответ" : "Не заполнено"}</span>
                        </button>
                      </li>
                    );
                  })}
              </ul>
              {missing.length > 0 && (
                <p role="alert" className="mt-4 rounded-[16px] bg-warning-soft px-4 py-3 text-[14px] font-semibold text-warning">
                  Не заполнено заданий: {missing.length}. Ответы не подставляются автоматически — незаполненные засчитываются как неверные, а невыполненная практическая часть отправит попытку на проверку.
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {!inSim && (
        <footer className="border-t border-line bg-canvas/85 backdrop-blur-xl">
          <div className="mx-auto flex h-[64px] max-w-[760px] items-center justify-between gap-3 px-4 md:px-6">
            <Button variant="secondary" icon={ArrowLeft} disabled={idx === 0} onClick={() => setIdx(idx - 1)}>
              Назад
            </Button>
            {step.kind === "review" ? (
              <Button icon={Send} onClick={() => setSubmitOpen(true)}>
                Отправить попытку
              </Button>
            ) : (
              <Button iconRight={ArrowRight} onClick={() => setIdx(idx + 1)}>
                {steps[idx + 1]?.kind === "review" ? "К обзору" : "Далее"}
              </Button>
            )}
          </div>
        </footer>
      )}

      <ConfirmDialog
        open={exitOpen}
        onOpenChange={setExitOpen}
        title="Выйти из попытки?"
        description="Ответы сохранены. Вы сможете продолжить попытку позже — она не будет отправлена."
        confirmLabel="Выйти"
        cancelLabel="Остаться"
        onConfirm={onExit}
      />
      <ConfirmDialog
        open={submitOpen}
        onOpenChange={setSubmitOpen}
        title="Отправить попытку?"
        description={
          missing.length
            ? `Не заполнено заданий: ${missing.length}. После отправки изменить ответы нельзя.`
            : "После отправки изменить ответы нельзя. Результат рассчитывается по фактическим ответам."
        }
        confirmLabel="Отправить"
        onConfirm={() => {
          submitAttempt(attempt.id);
          onExit();
        }}
      />
    </div>,
    document.body,
  );
}
