import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { addDays, dayKey, DAY_MS, type Act, type ActKind, type SessionRange } from "@/engine/rhythm";
import type { Nudge, ReminderSettings } from "@/engine/nudges";
import type { Solved } from "@/engine/today";

/** «Ритм»: the meaningful-action log, daily cases, reminders and the inbox. Kept on the device, apart from business data. */
export interface RhythmState {
  /** When rhythm first ran: nothing before it is counted retroactively. */
  startedAt?: number;
  log: Act[];
  goal: 1 | 3 | 5;
  /** undefined — not asked yet; null — «Не напоминать». */
  reminders?: ReminderSettings | null;
  sessions: SessionRange[];
  cases: Record<string, Solved>;
  /** Today's case stays the same for the whole day. */
  today?: { day: string; caseId: string; repeat: boolean };
  inbox: Nudge[];
  lastSeen?: number;
  /** Set at app start after ≥ 3 days away; cleared when the person closes «Пока тебя не было». */
  away?: { from: number; at: number };
  /** Weeks whose card was closed, and the freeze already told about. */
  weekCards: string[];
  frozenTold: string[];
  seenVacancies?: string[];
  steps: Record<string, number>;

  log1: (kind: ActKind, ref: string, at?: number) => void;
  solve: (caseId: string, choice: number, at: number) => void;
  setToday: (t: RhythmState["today"]) => void;
  setGoal: (g: 1 | 3 | 5) => void;
  setReminders: (r: ReminderSettings | null) => void;
  startSession: (until: string, now: number) => void;
  endSession: (now: number) => void;
  push: (items: Nudge[]) => void;
  readAll: () => void;
  read: (id: string) => void;
  patch: (p: Partial<RhythmState>) => void;
}

export const AWAY_DAYS = 3;
export const MAX_SESSION_DAYS = 42;

export const useRhythm = create<RhythmState>()(
  persist(
    (set, get) => ({
      log: [],
      goal: 3,
      sessions: [],
      cases: {},
      inbox: [],
      weekCards: [],
      frozenTold: [],
      steps: {},

      log1: (kind, ref, at = Date.now()) => {
        // Passport edits count at most once a day; everything else once per ref per day.
        const day = dayKey(at);
        const dup = get().log.some((a) => a.kind === kind && dayKey(a.at) === day && (kind === "passport" || a.ref === ref));
        if (dup) return;
        set((s) => ({ log: [...s.log, { kind, ref, at }] }));
      },
      solve: (caseId, choice, at) => {
        const prev = get().cases[caseId];
        set((s) => ({ cases: { ...s.cases, [caseId]: prev ? { ...prev, choice, repeatedAt: at } : { choice, at } } }));
        get().log1("case", caseId, at);
      },
      setToday: (today) => set({ today }),
      setGoal: (goal) => set({ goal }),
      setReminders: (reminders) => set({ reminders }),
      startSession: (until, now) => {
        const from = dayKey(now);
        const cap = addDays(from, MAX_SESSION_DAYS);
        set((s) => ({ sessions: [...s.sessions.filter((x) => x.until < from), { from, until: until > cap ? cap : until }] }));
      },
      endSession: (now) => {
        const today = dayKey(now);
        set((s) => ({ sessions: s.sessions.map((x) => (x.from <= today && x.until >= today ? { ...x, until: addDays(today, -1) } : x)).filter((x) => x.until >= x.from) }));
      },
      push: (items) => {
        const have = new Set(get().inbox.map((n) => n.id));
        const fresh = items.filter((n) => !have.has(n.id));
        if (fresh.length) set((s) => ({ inbox: [...fresh, ...s.inbox].slice(0, 60) }));
      },
      readAll: () => set((s) => ({ inbox: s.inbox.map((n) => ({ ...n, read: true })) })),
      read: (id) => set((s) => ({ inbox: s.inbox.map((n) => (n.id === id ? { ...n, read: true } : n)) })),
      patch: (p) => set(p),
    }),
    { name: "guestra-rhythm", version: 1, storage: createJSONStorage(() => localStorage) },
  ),
);

export const activeSession = (sessions: SessionRange[], now: number) => {
  const d = dayKey(now);
  return sessions.find((s) => d >= s.from && d <= s.until);
};
export const daysAway = (r: Pick<RhythmState, "away">) => (r.away ? Math.floor((r.away.at - r.away.from) / DAY_MS) : 0);
