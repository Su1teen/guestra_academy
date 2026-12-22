import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Answers } from "@/engine/day";
import { useRhythm } from "@/features/rhythm/rhythmStore";

export type Feel = "yes" | "maybe" | "no";
interface DayState {
  /** Экран, на котором человек остановился. */
  at: number;
  /** Первые ответы: по ним видно, что человек знал до смены. */
  first: Answers;
  final: Answers;
  doneAt?: string;
  feel?: Feel;
  go: (at: number) => void;
  answer: (id: string, ok: boolean) => void;
  answerFinal: (id: string, ok: boolean) => void;
  finish: () => void;
  setFeel: (f: Feel) => void;
  restart: () => void;
}
export const useDay = create<DayState>()(
  persist(
    (set) => ({
      at: 0,
      first: {},
      final: {},
      go: (at) => set({ at }),
      answer: (id, ok) => set((s) => (id in s.first ? s : { first: { ...s.first, [id]: ok } })),
      answerFinal: (id, ok) => set((s) => (id in s.final ? s : { final: { ...s.final, [id]: ok } })),
      finish: () => {
        set({ doneAt: new Date().toISOString() });
        // Прожитая смена — настоящее дело: она идёт в неделю.
        useRhythm.getState().log1("simulation", "day-fo");
      },
      setFeel: (feel) => set({ feel }),
      // Повтор не отменяет пройденный день: шаг маршрута остаётся закрытым.
      restart: () => set({ at: 0, first: {}, final: {}, feel: undefined }),
    }),
    {
      name: "guestra-day",
      // v3: другой порядок дня. Место и ответы старого дня не подходят, пройденный день остаётся пройденным.
      version: 3,
      migrate: (old, v) => (v < 3 ? { at: 0, first: {}, final: {}, doneAt: (old as DayState).doneAt, feel: (old as DayState).feel } : old) as DayState,
    },
  ),
);
