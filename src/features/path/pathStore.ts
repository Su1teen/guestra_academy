import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { RoleId } from "@/data/paths";
import { emptyPortrait, type ArchetypeResult, type Mark, type Portrait } from "@/engine/path";

/**
 * Account, «Знакомство» answers and the person's paths. Kept apart from the business store
 * (like the Coach history): the archetype and interests never feed matching or what employers see.
 * Saved on the device at once, so a real-life task marked outside with poor signal is never lost.
 */
export interface Account {
  /** С фазы 18 вход только по имени; номер остался у старых аккаунтов. */
  phone?: string;
  name: string;
  birthYear?: number;
  consentEmployers: boolean;
  at: string;
}

export interface PathState {
  account?: Account;
  portrait: Portrait;
  portraitDone?: string;
  archetype?: ArchetypeResult;
  /** Up to two active paths; the first is shown first. */
  active: RoleId[];
  paused: Partial<Record<RoleId, { reason?: string; at: string; notMine: boolean }>>;
  marks: Record<string, Mark>;
  /** Where «Знакомство» stopped — to resume after a reload. */
  stage?: string;
  setStage: (stage: string | undefined) => void;
  setAccount: (a: Account) => void;
  setPortrait: (patch: Partial<Portrait>) => void;
  finishPortrait: (a: ArchetypeResult) => void;
  choose: (id: RoleId) => "ok" | "full";
  drop: (id: RoleId, reason: string | undefined, notMine: boolean) => void;
  focus: (id: RoleId) => void;
  mark: (taskId: string, note?: string) => void;
  unmark: (taskId: string) => void;
  restart: () => void;
}

export const usePath = create<PathState>()(
  persist(
    (set, get) => ({
      portrait: emptyPortrait(),
      active: [],
      paused: {},
      marks: {},
      setStage: (stage) => set({ stage }),
      setAccount: (account) => set({ account }),
      setPortrait: (patch) => set((s) => ({ portrait: { ...s.portrait, ...patch } })),
      finishPortrait: (archetype) => set({ archetype, portraitDone: new Date().toISOString() }),
      choose: (id) => {
        const s = get();
        if (s.active.includes(id)) return "ok";
        if (s.active.length >= 2) return "full";
        const paused = { ...s.paused };
        delete paused[id];
        set({ active: [...s.active, id], paused });
        return "ok";
      },
      drop: (id, reason, notMine) =>
        set((s) => ({ active: s.active.filter((x) => x !== id), paused: { ...s.paused, [id]: { reason, notMine, at: new Date().toISOString() } } })),
      focus: (id) => set((s) => (s.active.includes(id) ? { active: [id, ...s.active.filter((x) => x !== id)] } : {})),
      mark: (taskId, note) => set((s) => ({ marks: { ...s.marks, [taskId]: { at: new Date().toISOString(), note: note?.trim() || undefined } } })),
      unmark: (taskId) =>
        set((s) => {
          const marks = { ...s.marks };
          delete marks[taskId];
          return { marks };
        }),
      restart: () => set({ portrait: emptyPortrait(), portraitDone: undefined, archetype: undefined, stage: undefined }),
    }),
    { name: "guestra-path", version: 1 },
  ),
);
