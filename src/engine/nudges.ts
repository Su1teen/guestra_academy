/**
 * Reminders and return reasons (02-catalog §6.3, §6.4, §12.1, §14.1–14.2).
 * Rules: only in the person's own window, only while the week is not closed, at most 2 a week unless the reason is
 * personal, never 22:00–09:00, silent in session mode. Every text names a real reason; no «Мы скучаем».
 */
import { actsInWeek, dayKey, daysIdle, DAY_MS, hourOf, inSession, plural, weekdayOf, weekKey, type Act, type SessionRange } from "./rhythm";

export type ReminderWindow = "morning" | "day" | "evening";
export const WINDOW_START: Record<ReminderWindow, number> = { morning: 9, day: 13, evening: 18 };
export const WINDOW_LABEL: Record<ReminderWindow, string> = { morning: "Утром, с 9:00", day: "Днём, с 13:00", evening: "После 18:00" };
export const WEEKDAYS = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];

export interface ReminderSettings {
  days: number[]; // 1 = Monday … 7 = Sunday
  window: ReminderWindow;
  /** The person allowed system notifications in our sheet (the browser asks separately). */
  system: boolean;
}

export type NudgeKind = "reminder" | "sequence" | "step" | "vacancy";
export interface Nudge {
  id: string;
  kind: NudgeKind;
  /** Personal career events do not count toward the weekly cap. */
  personal: boolean;
  title: string;
  body?: string;
  to: string;
  at: number;
  read?: boolean;
}

export const MAX_A_WEEK = 2;
export const isQuiet = (t: number) => hourOf(t) >= 22 || hourOf(t) < 9;

export interface NudgeCtx {
  now: number;
  log: Act[];
  goal: number;
  settings?: ReminderSettings | null;
  sessions: SessionRange[];
  inbox: Nudge[];
  /** When the person started (account or first launch). */
  startedAt: number;
  /** What to offer: today's case and the path. */
  caseTitle?: string;
  caseSolvedToday: boolean;
  pathNext?: string;
}

const capped = (inbox: Nudge[], now: number) => {
  const wk = weekKey(now);
  return inbox.filter((n) => !n.personal && weekKey(n.at) === wk).length >= MAX_A_WEEK;
};

/** New non-personal nudges due right now (0 or 1). Personal ones are added where they happen. */
export function dueNudges(c: NudgeCtx): Nudge[] {
  const { now, log } = c;
  if (isQuiet(now) || inSession(now, c.sessions) || capped(c.inbox, now)) return [];
  const has = (id: string) => c.inbox.some((n) => n.id === id);
  const weekCount = actsInWeek(log, weekKey(now)).length;
  const weekClosed = weekCount >= c.goal;
  const day = dayKey(now);
  const sinceStart = Math.floor((now - c.startedAt) / DAY_MS);
  const idle = daysIdle(log, now);

  // The sequence after sign-up: each once, in its own window of days.
  const seq: { id: string; from: number; to: number; ok: boolean; title: string; to_: string }[] = [
    { id: "seq:d1", from: 1, to: 2, ok: !log.some((a) => a.kind === "case"), title: "Твой первый кейс ждёт. 2 минуты — и узнаешь, как ты решаешь сложные ситуации", to_: "/today" },
    { id: "seq:d3", from: 3, to: 5, ok: weekCount === 0, title: c.pathNext ? `На пути следующее: ${c.pathNext}` : "Выбери направление — покажу, что сделать уже на этой неделе", to_: c.pathNext ? "/path" : "/path/tree" },
    { id: "seq:d7", from: 7, to: 10, ok: idle >= 7, title: "За неделю появились новые кейсы. Заглянешь?", to_: "/today" },
    { id: "seq:d14", from: 14, to: 20, ok: idle >= 14, title: c.pathNext ? `Путь ждёт тебя там, где ты остановился(ась): ${c.pathNext}` : "Путь ждёт тебя там, где ты остановился(ась)", to_: "/path" },
    { id: "seq:d30", from: 30, to: 40, ok: idle >= 30, title: "Месяц в Guestra. Можно начать с одного кейса — 2 минуты", to_: "/today" },
  ];
  const s = seq.find((x) => sinceStart >= x.from && sinceStart <= x.to && x.ok && !has(x.id));
  if (s) return [{ id: s.id, kind: "sequence", personal: false, title: s.title, to: s.to_, at: now }];

  // The person's own reminder: their day, their window, only if the week still needs it, once a day.
  const st = c.settings;
  if (!st || weekClosed || !st.days.includes(weekdayOf(now)) || hourOf(now) < WINDOW_START[st.window]) return [];
  const id = `rem:${day}`;
  if (has(id)) return [];
  const left = c.goal - weekCount;
  const title =
    !c.caseSolvedToday && c.caseTitle
      ? `Кейс дня: ${c.caseTitle}. 2 минуты?`
      : left === 1
        ? "До закрытия недели одно действие"
        : `До закрытия недели ${left} ${plural(left, ["действие", "действия", "действий"])}`;
  return [{ id, kind: "reminder", personal: false, title, to: !c.caseSolvedToday && c.caseTitle ? "/today" : c.pathNext ? "/path" : "/learning", at: now }];
}
