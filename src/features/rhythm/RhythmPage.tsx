import { isEn } from "@/i18n/runtime";
import { fmtDate } from "@/ui/format";
import { useState } from "react";
import { Link } from "react-router";
import { CASES } from "@/data/cases";
import { addDays, dayKey, plural, streakOf, type WeekStatus } from "@/engine/rhythm";
import { cx } from "@/ui/primitives";
import { Check, ChevronRight, Snowflake } from "@/ui/icons";
import { activeSession, MAX_SESSION_DAYS, useRhythm } from "./rhythmStore";
import { WeekRing } from "./WeekRing";
import { ReminderSheet, reminderSummary } from "./ReminderSheet";

const ddmm = (key: string) => (isEn ? fmtDate(key) : key.split("-").reverse().slice(0, 2).join("."));
const STATUS: Record<WeekStatus, string> = { closed: "закрыта", frozen: "заморозка", session: "сессия", missed: "пропуск", current: "идёт" };

/** «Ритм»: the week, the streak, the goal, reminders, session mode and the case archive. */
export function RhythmPage() {
  const r = useRhythm();
  const now = Date.now();
  const st = streakOf(r.log, r.goal, now, r.sessions);
  const session = activeSession(r.sessions, now);
  const [until, setUntil] = useState(addDays(dayKey(now), 21));
  const [sheet, setSheet] = useState(false);
  const solved = CASES.filter((c) => r.cases[c.id]).sort((a, b) => (r.cases[b.id].repeatedAt ?? r.cases[b.id].at) - (r.cases[a.id].repeatedAt ?? r.cases[a.id].at));
  const weeks = st.history.slice(-8);

  return (
    <div className="mx-auto flex max-w-[760px] flex-col gap-5 pb-16">
      <div className="flex items-end justify-between gap-3">
        <h1 className="font-display text-[34px] font-bold tracking-tight lg:text-[40px]">Ритм</h1>
        <Link to="/progress" className="mb-1.5 inline-flex h-10 items-center gap-1 rounded-full bg-surface px-4 text-[14px] font-semibold shadow-card hover:bg-surface-muted">
          Мой прогресс <ChevronRight className="size-4" aria-hidden />
        </Link>
      </div>

      <section className="flex flex-wrap items-center gap-5 rounded-[28px] bg-surface p-6 shadow-card">
        <WeekRing count={st.count} goal={st.goal} size={104} />
        <div className="min-w-0 flex-1">
          <p className="font-display text-[26px] font-bold tracking-tight">{st.closed ? "Неделя закрыта" : `Неделя: ${Math.min(st.count, st.goal)} из ${st.goal}`}</p>
          <p className="mt-1 text-[15px] text-ink-muted">
            Серия: {st.current} {plural(st.current, ["неделя", "недели", "недель"])} · лучшая: {st.best} · всего закрыто: {st.closedTotal}
          </p>
          <p className="mt-1 text-[13px] text-ink-subtle">Закрытые недели — это привычка, не квалификация.</p>
        </div>
        {weeks.length > 0 && (
          <ol aria-label="Последние недели" className="flex w-full gap-1.5">
            {weeks.map((w) => (
              <li key={w.week} className="flex flex-1 flex-col items-center gap-1" title={`Неделя с ${ddmm(w.week)}: ${STATUS[w.status]}`}>
                <span
                  className={cx(
                    "grid h-9 w-full place-items-center rounded-[10px]",
                    w.status === "closed" && "bg-ink text-canvas",
                    w.status === "current" && "border-2 border-dashed border-line-strong",
                    (w.status === "frozen" || w.status === "session") && "bg-surface-sunken text-ink-muted",
                    w.status === "missed" && "bg-surface-sunken",
                  )}
                >
                  {w.status === "closed" ? <Check className="size-4" /> : w.status === "frozen" ? <Snowflake className="size-4" /> : null}
                  <span className="sr-only">{STATUS[w.status]}</span>
                </span>
                <span className="text-[11px] text-ink-subtle tabular-nums">{ddmm(w.week)}</span>
              </li>
            ))}
          </ol>
        )}
      </section>

      <section className="rounded-[28px] bg-surface p-6 shadow-card">
        <h2 className="text-[16px] font-bold">Цель недели</h2>
        <p className="mt-1 text-[14px] text-ink-muted">Засчитываются кейсы дня, уроки, практика, экзамены, задания пути и обновления Паспорта. Вход в приложение и просмотр ленты — нет.</p>
        <div role="radiogroup" aria-label="Цель недели" className="mt-4 grid grid-cols-3 gap-2">
          {([1, 3, 5] as const).map((g) => (
            <button
              key={g}
              type="button"
              role="radio"
              aria-checked={r.goal === g}
              onClick={() => r.setGoal(g)}
              className={cx("h-14 rounded-[18px] text-[15px] font-semibold transition-colors", r.goal === g ? "bg-brand-900 text-on-brand" : "bg-surface-sunken hover:bg-surface-muted")}
            >
              {g} {plural(g, ["действие", "действия", "действий"])}
            </button>
          ))}
        </div>
      </section>

      <section className="rounded-[28px] bg-surface p-6 shadow-card">
        <div className="flex flex-wrap items-center gap-3">
          <div className="min-w-0 flex-1">
            <h2 className="text-[16px] font-bold">Напоминания</h2>
            <p className="mt-1 text-[14px] text-ink-muted">{r.reminders === undefined ? "Ещё не настроены" : reminderSummary(r.reminders)}</p>
          </div>
          <button type="button" onClick={() => setSheet(true)} className="h-10 rounded-full bg-surface-sunken px-4 text-[14px] font-semibold hover:bg-surface-muted">
            Изменить
          </button>
        </div>
      </section>

      <section className="rounded-[28px] bg-surface p-6 shadow-card">
        <h2 className="text-[16px] font-bold">Режим сессии</h2>
        {session ? (
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <p className="min-w-0 flex-1 text-[14.5px]">
              Включён до {ddmm(session.until)}. Напоминания молчат, серия стоит на месте.
            </p>
            <button type="button" onClick={() => r.endSession(Date.now())} className="h-10 rounded-full bg-surface-sunken px-4 text-[14px] font-semibold hover:bg-surface-muted">
              Выключить
            </button>
          </div>
        ) : (
          <div className="mt-2 flex flex-col gap-3">
            <p className="text-[14px] text-ink-muted">Экзамены или практика? Включи — напоминания замолчат, серия не прервётся. До {MAX_SESSION_DAYS / 7} недель.</p>
            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="session-until" className="text-[14px] font-semibold">
                До
              </label>
              <input
                id="session-until"
                type="date"
                value={until}
                min={addDays(dayKey(now), 1)}
                max={addDays(dayKey(now), MAX_SESSION_DAYS)}
                onChange={(e) => setUntil(e.target.value)}
                className="h-10 rounded-full bg-surface-sunken px-4 text-[14px] text-ink outline-none focus-visible:ring-3 focus-visible:ring-accent"
              />
              <button type="button" onClick={() => r.startSession(until, Date.now())} className="h-10 rounded-full bg-brand-900 px-4 text-[14px] font-semibold text-on-brand hover:bg-brand-700">
                Включить
              </button>
            </div>
          </div>
        )}
      </section>

      <section className="rounded-[28px] bg-surface p-6 shadow-card">
        <h2 className="text-[16px] font-bold">Решённые кейсы</h2>
        {solved.length === 0 ? (
          <p className="mt-1 text-[14px] text-ink-muted">
            Пока ни одного.{" "}
            <Link to="/today" className="font-semibold text-ink underline underline-offset-4">
              Кейс дня
            </Link>{" "}
            — 2 минуты.
          </p>
        ) : (
          <ul className="mt-3 flex flex-col">
            {solved.map((c) => {
              const s = r.cases[c.id];
              return (
                <li key={c.id}>
                  <Link to={`/today?case=${c.id}`} className="flex items-center gap-3 rounded-[14px] px-2 py-2.5 hover:bg-surface-sunken">
                    <span className={cx("grid size-7 shrink-0 place-items-center rounded-full text-[12px] font-bold", s.choice === c.best ? "bg-ink text-canvas" : "bg-surface-sunken text-ink-muted")}>
                      {s.choice === c.best ? <Check className="size-3.5" /> : "·"}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-[15px]">{c.title}</span>
                    <span className="text-[12.5px] text-ink-subtle">{s.choice === c.best ? "в точку" : "есть сильнее"}</span>
                    <ChevronRight className="size-4 text-ink-subtle" />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <ReminderSheet open={sheet} onOpenChange={setSheet} />
    </div>
  );
}
