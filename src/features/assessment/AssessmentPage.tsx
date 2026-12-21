import { useState } from "react";
import { Link, useParams } from "react-router";
import { AlertOctagon, BadgeCheck, BookOpen, CheckCircle2, ChevronRight, Hourglass, IdCard, Lock, Play, RotateCcw, XCircle } from "@/ui/icons";
import { useApp } from "@/store/store";
import { LEARNER_ID } from "@/data/org";
import { examById } from "@/data/exams";
import { questionById } from "@/data/questions";
import { skillById } from "@/data/skills";
import { examAvailability, programById, simulationById } from "@/engine/derive";
import { scoreQuestion } from "@/engine/exam";
import { formatScore } from "@/engine/rubric";
import type { ExamAttempt } from "@/domain/types";
import { Button, ButtonLink, EmptyState, Panel, cx } from "@/ui/primitives";
import { fmtDateTime, plural } from "@/ui/format";
import { Orb } from "@/ui/Orb";
import { AttemptShell } from "./AttemptShell";
import { CriteriaBars } from "../simulation/RubricResultView";

function ResultBanner({ a }: { a: ExamAttempt }) {
  const exam = examById[a.examId];
  const map = {
    passed: { icon: BadgeCheck, tone: "bg-success-soft text-success", title: "Экзамен сдан", text: `Результат ${formatScore(a.score)} при проходном ${exam.passScore}. Доказательство добавлено в Skills Passport.` },
    failed: {
      icon: a.critical.length ? AlertOctagon : XCircle,
      tone: "bg-danger-soft text-danger",
      title: a.critical.length ? "Не сдано: критическое нарушение" : "Не сдано",
      text: a.critical.length
        ? `${a.critical.join("; ")}. Критическое нарушение блокирует прохождение независимо от балла.`
        : exam.minPartScore && Object.values(a.partScores).some((v) => (v ?? 0) < exam.minPartScore!)
          ? `Итог ${formatScore(a.score)}, но одна из частей ниже ${exam.minPartScore}.`
          : `Итог ${formatScore(a.score)} ниже проходного балла ${exam.passScore}.`,
    },
    pending_review: { icon: Hourglass, tone: "bg-warning-soft text-warning", title: "Требуется проверка наставником", text: a.pendingReason ?? "Один из критериев не определён." },
    returned: { icon: RotateCcw, tone: "bg-warning-soft text-warning", title: "Возвращено на доработку", text: a.review?.comment || "Наставник вернул попытку." },
    in_progress: { icon: Hourglass, tone: "bg-info-soft text-info", title: "Попытка не отправлена", text: "" },
  } as const;
  const m = map[a.status];
  const Icon = m.icon;
  return (
    <div className={cx("flex items-start gap-3 rounded-[24px] px-5 py-4", m.tone)} role="status">
      <Icon className="mt-0.5 size-5 shrink-0" aria-hidden />
      <div>
        <p className="text-[16px] font-bold">{m.title}</p>
        <p className="mt-0.5 text-[14px] font-medium opacity-90">{m.text}</p>
      </div>
    </div>
  );
}

export function AttemptResult({ a }: { a: ExamAttempt }) {
  const exam = examById[a.examId];
  const runs = useApp((s) => s.runs);
  return (
    <div className="flex flex-col gap-6">
      <ResultBanner a={a} />
      {a.status === "passed" && Object.entries(a.skillScores).some(([, v]) => v >= 80) && (
        <section aria-label="Получено" className="anim-pop-in flex flex-col items-center rounded-[32px] bg-surface px-6 py-8 text-center shadow-card">
          <Orb size={88}>
            <span className="liq" style={{ height: "100%" }} aria-hidden />
            <BadgeCheck className="relative z-[4] size-9 text-accent-ink" weight="fill" aria-hidden />
          </Orb>
          <p className="mt-4 font-display text-[26px] font-bold tracking-tight text-ink">Получено</p>
          <ul className="mt-3 flex flex-wrap justify-center gap-1.5">
            {Object.entries(a.skillScores)
              .filter(([, v]) => v >= 80)
              .map(([k]) => (
                <li key={k} className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1.5 text-[13px] font-semibold text-accent-ink">
                  {skillById[k].name}
                </li>
              ))}
          </ul>
          <p className="mt-3 max-w-[44ch] text-[13px] text-ink-subtle">Навыки подтверждены экзаменом и видны в профиле. Это учебный сертификат, не государственная аттестация.</p>
        </section>
      )}
      <Panel className="p-5 md:p-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[13px] font-semibold text-ink-muted">Итог попытки · {fmtDateTime(a.submittedAt)}</p>
            <p className="mt-1 flex items-baseline gap-2">
              <span className="font-display text-[40px] font-bold leading-none tracking-tight tabular">{a.score === null ? "—" : formatScore(a.score)}</span>
              <span className="text-ink-muted">/ 100 · проходной {exam.passScore}</span>
            </p>
          </div>
        </div>
        <table className="mt-5 w-full text-[14px]">
          <caption className="sr-only">Баллы по частям экзамена</caption>
          <thead>
            <tr className="border-b border-line text-left text-[12.5px] text-ink-muted">
              <th className="py-2 font-semibold">Часть</th>
              <th className="py-2 text-right font-semibold">Вес</th>
              <th className="py-2 text-right font-semibold">Балл</th>
              <th className="py-2 text-right font-semibold">Вклад</th>
            </tr>
          </thead>
          <tbody>
            {exam.parts.map((p) => {
              const v = a.partScores[p.id];
              return (
                <tr key={p.id} className="border-b border-line last:border-0">
                  <td className="py-2.5 pr-3 font-semibold">{p.title}</td>
                  <td className="py-2.5 text-right tabular text-ink-muted">{p.weight}%</td>
                  <td className="py-2.5 text-right tabular">{v === null || v === undefined ? <span className="text-warning">проверка</span> : formatScore(v)}</td>
                  <td className="py-2.5 text-right tabular">{v === null || v === undefined ? "—" : formatScore((v * p.weight) / 100)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Panel>

      {Object.keys(a.skillScores).length > 0 && (
        <Panel className="p-5 md:p-6">
          <h2 className="text-[16px] font-bold">Навыки по результату</h2>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {Object.entries(a.skillScores).map(([k, v]) => (
              <li key={k} className="flex items-center justify-between gap-3 rounded-[14px] bg-surface-muted px-3 py-2 text-[14px]">
                <span>{skillById[k].name}</span>
                <span className={cx("font-bold tabular", a.status === "passed" && v >= 80 ? "text-success" : "text-ink")}>{v}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-[12.5px] text-ink-subtle">
            {a.status === "passed" ? "Подтверждено проверенной попыткой (T2). Навык ниже 80 отмечается как «в развитии»." : "Непройденная попытка сохраняется в истории и не удаляет ранее подтверждённые навыки."}
          </p>
        </Panel>
      )}

      {/* Practice parts — criteria disclosed only after submission */}
      {exam.parts
        .filter((p) => p.kind === "simulation")
        .map((p) => {
          const run = runs.find((r) => r.id === a.partRunIds[p.id]);
          if (!run?.result) return null;
          return (
            <Panel key={p.id} className="p-5 md:p-6">
              <h2 className="mb-4 text-[16px] font-bold">{p.title}: критерии</h2>
              <CriteriaBars result={run.result} />
            </Panel>
          );
        })}

      {Object.keys(a.answers).length > 0 && (
        <Panel className="p-5 md:p-6">
          <h2 className="text-[16px] font-bold">Разбор вопросов</h2>
          <ol className="mt-3 flex flex-col divide-y divide-line">
            {exam.parts
              .flatMap((p) => (p.kind === "questions" ? p.questionIds : []))
              .map((qid, i) => {
                const q = questionById[qid];
                const sc = scoreQuestion(q, a.answers[qid]);
                return (
                  <li key={qid} className="py-4 first:pt-1">
                    <div className="flex items-start gap-3">
                      {sc === 100 ? (
                        <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-success" aria-label="Верно" />
                      ) : (
                        <XCircle className="mt-0.5 size-5 shrink-0 text-danger" aria-label={sc === null ? "Нет ответа" : sc > 0 ? "Частично" : "Неверно"} />
                      )}
                      <div className="min-w-0">
                        <p className="text-[14.5px] font-semibold">
                          {i + 1}. {q.prompt}
                        </p>
                        <p className="mt-1 text-[13.5px] text-ink-muted">
                          Ваш ответ: {a.answers[qid]?.length ? q.options.filter((o) => a.answers[qid].includes(o.id)).map((o) => o.text).join("; ") : "нет ответа"}
                          {sc !== null && sc > 0 && sc < 100 ? ` · частично (${sc}%)` : ""}
                        </p>
                        <p className="mt-1 text-[13.5px] text-ink">{q.explanation}</p>
                        {q.lessonId && (
                          <Link to={`/learning/lesson/${q.lessonId}`} className="mt-1 inline-block text-[13px] font-semibold text-brand-700 hover:text-brand-900">
                            Связанный урок
                          </Link>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
          </ol>
        </Panel>
      )}
    </div>
  );
}

export function AssessmentPage() {
  const { id = "" } = useParams();
  const s = useApp();
  const startAttempt = useApp((x) => x.startAttempt);
  const [shellOpen, setShellOpen] = useState(false);
  const [shown, setShown] = useState<string | null>(null);
  const exam = examById[id];
  if (!exam) return <EmptyState title="Экзамен не найден" action={<ButtonLink to="/assessment">Все экзамены</ButtonLink>} />;

  const av = examAvailability(s, LEARNER_ID, id);
  const isLearner = s.role === "learner";
  const history = s.attempts
    .filter((a) => a.personId === LEARNER_ID && a.examId === id && a.status !== "in_progress")
    .sort((a, b) => (b.submittedAt ?? "").localeCompare(a.submittedAt ?? ""));
  const shownAttempt = history.find((a) => a.id === shown) ?? history[0];
  const inProgress = av.inProgress;
  const program = exam.programId ? programById[exam.programId] : undefined;
  const canStart = isLearner && !av.locked && !av.passed && !av.pending;

  return (
    <div className="animate-in">
      <nav aria-label="Навигация" className="mb-5 flex items-center gap-1.5 text-[13px] text-ink-muted">
        <Link to="/assessment" className="font-semibold hover:text-ink">
          Экзамены
        </Link>
        <ChevronRight className="size-3.5" aria-hidden />
        <span>{exam.id}</span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0">
          <p className="text-[13px] font-semibold text-ink-muted">
            {exam.parts.length > 2 ? "Certification Exam" : "Practice Assessment"} · {exam.id} · версия {exam.version}
          </p>
          <h1 className="mt-1 text-[26px] font-bold leading-tight md:text-[30px]">{exam.title}</h1>
          <p className="mt-3 max-w-[64ch] text-[16px] text-ink-muted">{exam.summary}</p>

          {shownAttempt ? (
            <div className="mt-8">
              <AttemptResult a={shownAttempt} />
            </div>
          ) : (
            <>
              <section className="mt-8" aria-labelledby="structure">
                <h2 id="structure" className="text-[16px] font-bold">
                  Структура
                </h2>
                <ol className="mt-3 divide-y divide-line rounded-[24px] bg-surface shadow-card">
                  {exam.parts.map((p, i) => (
                    <li key={p.id} className="flex items-center gap-4 px-4 py-3.5">
                      <span className="w-5 text-[13px] font-bold text-ink-subtle tabular">{i + 1}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[14.5px] font-semibold">{p.title}</span>
                        <span className="block text-[13px] text-ink-muted">
                          {p.kind === "questions" ? `${p.questionIds.length} ${plural(p.questionIds.length, "вопрос", "вопроса", "вопросов")}` : simulationById[p.simulationId].mechanicLabel}
                        </span>
                      </span>
                      <span className="text-[13.5px] font-semibold tabular text-ink-muted">{p.weight}%</span>
                    </li>
                  ))}
                </ol>
              </section>
              <section className="mt-6" aria-labelledby="rules">
                <h2 id="rules" className="text-[16px] font-bold">
                  Правила
                </h2>
                <ul className="mt-2 flex list-disc flex-col gap-1.5 pl-5 text-[14.5px] text-ink">
                  <li>Условие прохождения: {exam.condition}.</li>
                  <li>Подсказки недоступны; правильные ответы и критерии показываются после отправки.</li>
                  <li>Ответы сохраняются автоматически — можно выйти и продолжить.</li>
                  <li>Попыток: {exam.maxAttempts}. Тренировки в Simulation не ограничены.</li>
                </ul>
              </section>
            </>
          )}
        </div>

        <aside className="flex flex-col gap-4">
          <div className="rounded-[24px] bg-surface shadow-card p-5">
            <dl className="grid grid-cols-2 gap-3 text-[13.5px]">
              <div>
                <dt className="text-ink-muted">Проходной балл</dt>
                <dd className="font-bold tabular">{exam.passScore}/100</dd>
              </div>
              <div>
                <dt className="text-ink-muted">Время</dt>
                <dd className="font-bold">~{exam.minutes} мин</dd>
              </div>
              <div>
                <dt className="text-ink-muted">Попытки</dt>
                <dd className="font-bold tabular">
                  {av.attemptsUsed} из {exam.maxAttempts}
                </dd>
              </div>
              <div>
                <dt className="text-ink-muted">Программа</dt>
                <dd className="font-bold">{program ? <Link to={`/learning/program/${program.id}`} className="hover:text-brand-800">{program.title}</Link> : "—"}</dd>
              </div>
            </dl>
            <div className="mt-5 border-t border-line pt-4">
              {!isLearner ? (
                <p className="text-[14px] text-ink-muted">Сдача экзамена доступна в режиме «Сотрудник». Попытки сотрудников проверяются в очереди наставника.</p>
              ) : av.locked ? (
                <p className="flex items-start gap-2 text-[14px] text-ink-muted">
                  <Lock className="mt-0.5 size-4 shrink-0" aria-hidden />
                  {av.locked}
                </p>
              ) : av.passed ? (
                <p className="flex items-center gap-2 text-[14px] font-semibold text-success">
                  <BadgeCheck className="size-4" aria-hidden />
                  Экзамен сдан
                </p>
              ) : av.pending ? (
                <p className="flex items-start gap-2 text-[14px] font-semibold text-warning">
                  <Hourglass className="mt-0.5 size-4 shrink-0" aria-hidden />
                  Попытка на проверке у наставника
                </p>
              ) : (
                <Button
                  size="lg"
                  icon={Play}
                  className="w-full"
                  onClick={() => {
                    startAttempt(exam.id);
                    setShellOpen(true);
                  }}
                >
                  {inProgress ? "Продолжить попытку" : history.length ? "Пересдать" : "Начать попытку"}
                </Button>
              )}
              {canStart && history.length > 0 && !inProgress && (
                <p className="mt-2 text-center text-[12.5px] text-ink-subtle">Осталось попыток: {av.attemptsLeft}</p>
              )}
            </div>
          </div>
          {shownAttempt && (
            <div className="flex flex-col gap-2">
              <ButtonLink variant="secondary" icon={IdCard} to="/skills">
                Skills Passport
              </ButtonLink>
              {program && (
                <ButtonLink variant="secondary" icon={BookOpen} to={`/learning/program/${program.id}`}>
                  Материалы программы
                </ButtonLink>
              )}
            </div>
          )}
          {history.length > 0 && (
            <div className="rounded-[24px] bg-surface shadow-card p-4">
              <h2 className="mb-2 text-[14px] font-bold">История попыток</h2>
              <ol className="flex flex-col divide-y divide-line">
                {history.map((a, i) => (
                  <li key={a.id}>
                    <button onClick={() => setShown(a.id)} className={cx("flex w-full items-center justify-between gap-3 py-2.5 text-left text-[13.5px]", a.id === shownAttempt?.id ? "font-semibold text-ink" : "text-ink-muted hover:text-ink")}>
                      <span>
                        Попытка {history.length - i}
                        <span className="block text-[12px] text-ink-subtle">{fmtDateTime(a.submittedAt)}</span>
                      </span>
                      <span className="tabular">{a.status === "pending_review" ? "проверка" : a.status === "passed" ? `${formatScore(a.score)} · сдано` : a.status === "returned" ? "возвращено" : `${formatScore(a.score)} · не сдано`}</span>
                    </button>
                  </li>
                ))}
              </ol>
            </div>
          )}
          <p className="text-[12.5px] text-ink-subtle">Пороги и веса утверждает методист. Сертификат Guestra Academy не является государственной аттестацией.</p>
        </aside>
      </div>

      {shellOpen && inProgress && <AttemptShell exam={exam} attempt={inProgress} onExit={() => setShellOpen(false)} />}
    </div>
  );
}
