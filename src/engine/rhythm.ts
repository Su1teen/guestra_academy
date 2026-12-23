/**
 * «Ритм»: time in Astana, weeks Monday–Sunday, the weekly goal, a streak counted in weeks with one freeze a month
 * and a session mode. Pure functions; `now` is always a parameter so tests and Playwright can live through days.
 */

/** Kazakhstan has one time zone, UTC+5, since 1 March 2024. */
import { isEn } from "@/i18n/runtime";
export const TZ_OFFSET_MS = 5 * 3600_000;
export const DAY_MS = 86_400_000;

export type ActKind = "lesson" | "simulation" | "exam" | "case" | "task" | "passport";
/** One meaningful action (02-catalog §3.3). Opening the app, scrolling or likes are never logged. */
export interface Act {
  kind: ActKind;
  ref: string;
  at: number;
}

export const ACT_LABEL: Record<ActKind, [string, string, string]> = {
  lesson: ["урок", "урока", "уроков"],
  simulation: ["практика", "практики", "практик"],
  exam: ["экзамен", "экзамена", "экзаменов"],
  case: ["кейс", "кейса", "кейсов"],
  task: ["задание пути", "задания пути", "заданий пути"],
  passport: ["обновление Паспорта", "обновления Паспорта", "обновлений Паспорта"],
};

export function plural(n: number, [one, few, many]: [string, string, string]): string {
  if (isEn) return n === 1 ? one : many;
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
  return many;
}

const local = (t: number) => new Date(t + TZ_OFFSET_MS);
const iso = (d: Date) => d.toISOString().slice(0, 10);

/** «2026-12-18» — the calendar day in Astana. */
export const dayKey = (t: number) => iso(local(t));
/** Hour 0–23 in Astana. */
export const hourOf = (t: number) => local(t).getUTCHours();
/** 1 = Monday … 7 = Sunday, in Astana. */
export const weekdayOf = (t: number) => ((local(t).getUTCDay() + 6) % 7) + 1;

/** Start of a day in Astana as a timestamp. */
export const dayStart = (key: string) => Date.parse(`${key}T00:00:00Z`) - TZ_OFFSET_MS;
export const addDays = (key: string, n: number) => iso(new Date(Date.parse(`${key}T00:00:00Z`) + n * DAY_MS));

/** The Monday that starts the week of `t`. */
export const weekKey = (t: number) => addDays(dayKey(t), -(weekdayOf(t) - 1));

export const actsInWeek = (log: Act[], wk: string) => {
  const from = dayStart(wk);
  const to = from + 7 * DAY_MS;
  return log.filter((a) => a.at >= from && a.at < to);
};

export interface SessionRange {
  from: string;
  until: string;
}
export const inSession = (t: number, sessions: SessionRange[]) => {
  const d = dayKey(t);
  return sessions.some((s) => d >= s.from && d <= s.until);
};
const weekTouchesSession = (wk: string, sessions: SessionRange[]) => {
  const end = addDays(wk, 6);
  return sessions.some((s) => s.from <= end && s.until >= wk);
};

export type WeekStatus = "closed" | "frozen" | "session" | "missed" | "current";
export interface WeekRow {
  week: string;
  count: number;
  status: WeekStatus;
}
export interface Streak {
  /** Actions this week and whether the goal is met. */
  count: number;
  goal: number;
  closed: boolean;
  /** Weeks in a row, counting this week only once it is closed. */
  current: number;
  best: number;
  /** Closed weeks over all time: a habit, not a qualification. */
  closedTotal: number;
  history: WeekRow[];
}

/**
 * Walk weeks from the first logged one to now.
 * - closed: count ≥ goal → streak +1;
 * - session: a week that touches the session range keeps the streak;
 * - frozen: the first missed week of a calendar month keeps the streak, once a month, only if there is a streak;
 * - missed: streak back to 0 (best stays);
 * - current: this week, not yet closed — never breaks anything.
 */
export function streakOf(log: Act[], goal: number, now: number, sessions: SessionRange[] = []): Streak {
  const thisWeek = weekKey(now);
  const count = actsInWeek(log, thisWeek).length;
  const closed = count >= goal;
  if (!log.length) return { count, goal, closed, current: closed ? 1 : 0, best: closed ? 1 : 0, closedTotal: closed ? 1 : 0, history: [] };

  const first = weekKey(Math.min(...log.map((a) => a.at)));
  const history: WeekRow[] = [];
  const usedFreeze = new Set<string>();
  let current = 0;
  let best = 0;
  let closedTotal = 0;
  for (let wk = first; wk <= thisWeek; wk = addDays(wk, 7)) {
    const n = actsInWeek(log, wk).length;
    let status: WeekStatus;
    if (n >= goal) {
      status = "closed";
      current++;
      closedTotal++;
    } else if (wk === thisWeek) status = "current";
    else if (weekTouchesSession(wk, sessions)) status = "session";
    else if (current > 0 && !usedFreeze.has(wk.slice(0, 7))) {
      status = "frozen";
      usedFreeze.add(wk.slice(0, 7));
    } else {
      status = "missed";
      current = 0;
    }
    best = Math.max(best, current);
    history.push({ week: wk, count: n, status });
  }
  return { count, goal, closed, current, best, closedTotal, history };
}

/** The last week that was saved by a freeze and has not been told about yet. */
export const lastFrozen = (s: Streak) => [...s.history].reverse().find((w) => w.status === "frozen");

/** Days since the last meaningful action (Infinity if none). */
export const daysIdle = (log: Act[], now: number) => (log.length ? Math.floor((now - Math.max(...log.map((a) => a.at))) / DAY_MS) : Infinity);
