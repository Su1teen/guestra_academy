import { useState } from "react";
import { Link } from "react-router";
import { ArrowRight, Check, ClipboardCheck, Gamepad2 } from "@/ui/icons";
import { useApp } from "@/store/store";
import { LEARNER_ID } from "@/data/org";
import { activeAssignments, assignmentState, weekActivity } from "@/engine/derive";
import { ButtonLink, cx } from "@/ui/primitives";
import { Orb } from "@/ui/Orb";
import { dueLabel, plural } from "@/ui/format";
import { activityInfo } from "../common";

/*
 * «Учёба» — the student's learning home (docs/redesign/PLAN.md §4 «Учёба»).
 * The orb fills with liquid as the program advances; the path shows lessons, practice and the exam in program order.
 * Only navigation is merged: programs, lessons, practice and exams keep their own routes.
 */
export function LearningHero() {
  const s = useApp();
  const states = activeAssignments(s, LEARNER_ID)
    .map((a) => assignmentState(s, a))
    .sort((a, b) => a.assignment.dueDate.localeCompare(b.assignment.dueDate));
  const openOnes = states.filter((a) => a.status !== "completed" || a.exam.status !== "passed");
  const [pick, setPick] = useState<string | null>(null);
  const current = states.find((a) => a.program.id === pick) ?? openOnes[0] ?? states[0];
  const week = weekActivity(s, LEARNER_ID);
  if (!current) return null;

  const steps = [...current.activities, current.exam];
  const next = current.next ? activityInfo(current.next, s.lessons) : null;
  const examPassed = current.exam.status === "passed";

  return (
    <section aria-labelledby="now-title" className="mb-10">
      {states.length > 1 && (
        <div role="radiogroup" aria-label="Программа" className="no-scrollbar -mx-1 mb-3 flex gap-1.5 overflow-x-auto px-1">
          {states.map((a) => (
            <button
              key={a.assignment.id}
              type="button"
              role="radio"
              aria-checked={a.program.id === current.program.id}
              onClick={() => setPick(a.program.id)}
              className={cx(
                "h-9 shrink-0 rounded-full px-4 text-[13.5px] font-semibold transition-colors",
                a.program.id === current.program.id ? "bg-brand-900 text-on-brand" : "bg-surface-muted text-ink-muted hover:text-ink",
              )}
            >
              {a.program.title}
            </button>
          ))}
        </div>
      )}

      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0 rounded-[32px] bg-surface p-5 shadow-card md:p-7">
          <div className="flex items-center gap-5">
            <Orb size={96} follow className="md:!size-[112px]" label={`Пройдено ${current.done} из ${current.total}`}>
              <span className="liq" style={{ height: `${Math.max(6, current.percent)}%` }} aria-hidden />
              <span className="relative z-[4] font-display text-[22px] font-bold text-ink tabular md:text-[26px]">
                {current.done}/{current.total}
              </span>
            </Orb>
            <div className="min-w-0">
              <p className="text-[13px] font-semibold text-ink-subtle">
                {examPassed ? "Программа пройдена" : current.overdue ? <span className="text-danger">{dueLabel(current.assignment.dueDate)}</span> : dueLabel(current.assignment.dueDate)}
              </p>
              <h2 id="now-title" className="mt-0.5 font-display text-[22px] font-bold leading-tight tracking-tight text-ink md:text-[28px]">
                <Link to={`/learning/program/${current.program.id}`} className="hover:underline">
                  {current.program.title}
                </Link>
              </h2>
            </div>
          </div>

          <ol className="no-scrollbar -mx-1 mt-6 flex gap-2 overflow-x-auto px-1 pb-1" aria-label="Путь программы">
            {steps.map((a, i) => {
              const info = activityInfo(a, s.lessons);
              const done = a.kind === "exam" ? a.status === "passed" : a.status === "completed";
              const isNext = current.next && current.next.id === a.id && current.next.kind === a.kind;
              const Icon = info.icon;
              return (
                <li key={a.kind + a.id} className="w-[148px] shrink-0">
                  <Link
                    to={info.to}
                    className={cx(
                      "flex h-full flex-col rounded-[20px] p-3 transition-colors",
                      isNext ? "bg-brand-900 text-on-brand" : done ? "bg-accent-soft text-ink" : "bg-surface-muted text-ink hover:bg-line",
                    )}
                  >
                    <span className="flex items-center justify-between">
                      <span
                        className={cx(
                          "grid size-8 place-items-center rounded-full",
                          done ? "bg-accent text-accent-ink" : isNext ? "bg-on-brand/15" : "bg-surface",
                        )}
                      >
                        {done ? <Check className="size-4" weight="bold" aria-hidden /> : <Icon className="size-4" aria-hidden />}
                      </span>
                      <span className={cx("text-[11.5px] font-semibold tabular", isNext ? "opacity-70" : "text-ink-subtle")}>{i + 1}</span>
                    </span>
                    <span className="mt-3 line-clamp-2 text-[13.5px] font-semibold leading-snug">{info.title}</span>
                    <span className={cx("mt-auto pt-1.5 text-[12px]", isNext ? "opacity-70" : "text-ink-subtle")}>
                      {done ? (a.kind === "exam" ? "Сдано" : "Готово") : isNext ? "Сейчас" : info.kindLabel}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ol>

          {next && (
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <ButtonLink to={next.to} size="lg" iconRight={ArrowRight}>
                {current.done === 0 ? "Начать" : "Продолжить"}
              </ButtonLink>
              <span className="min-w-0 truncate text-[14px] text-ink-muted">{next.title}</span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-1">
          <Link to="/simulation" className="group flex flex-col justify-between rounded-[24px] bg-surface p-4 shadow-card transition-shadow hover:shadow-card-hover">
            <Gamepad2 className="size-6 text-ink" aria-hidden />
            <span className="mt-4">
              <span className="block text-[15px] font-semibold text-ink">Практика</span>
              <span className="block text-[12.5px] text-ink-subtle">Диалоги с гостем и учебная CRM</span>
            </span>
          </Link>
          <Link to="/assessment" className="group flex flex-col justify-between rounded-[24px] bg-surface p-4 shadow-card transition-shadow hover:shadow-card-hover">
            <ClipboardCheck className="size-6 text-ink" aria-hidden />
            <span className="mt-4">
              <span className="block text-[15px] font-semibold text-ink">Экзамены</span>
              <span className="block text-[12.5px] text-ink-subtle">Подтверждают навыки в профиле</span>
            </span>
          </Link>
          <div className="col-span-2 rounded-[24px] bg-surface p-4 shadow-card lg:col-span-1" aria-label={`Активность на этой неделе: ${week.activeDays} из 7 дней`}>
            <p className="text-[13px] font-semibold text-ink-subtle">
              Эта неделя · {week.activeDays} {plural(week.activeDays, "день", "дня", "дней")}
            </p>
            <ol className="mt-2.5 flex justify-between gap-1">
              {week.days.map((d) => (
                <li
                  key={d.date}
                  title={`${d.label}: ${d.count ? `${d.count} ${plural(d.count, "действие", "действия", "действий")}` : d.future ? "впереди" : "нет активности"}`}
                  className={cx(
                    "grid size-8 place-items-center rounded-full text-[11px] font-semibold",
                    d.count > 0 ? "bg-accent text-accent-ink" : d.future ? "border border-dashed border-line-strong text-ink-subtle" : "bg-surface-muted text-ink-subtle",
                  )}
                >
                  {d.label}
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
