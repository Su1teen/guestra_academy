import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Answers } from "@/engine/day";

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
      finish: () => set({ doneAt: new Date().toISOString() }),
      setFeel: (feel) => set({ feel }),
      // Повтор не отменяет пройденный день: шаг маршрута остаётся закрытым.
      restart: () => set({ at: 0, first: {}, final: {}, feel: undefined }),
    }),
    { name: "guestra-day", version: 1 },
  ),
);
