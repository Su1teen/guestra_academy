import { create } from "zustand";
import { persist } from "zustand/middleware";
import { addEntry, type CheckIn } from "@/engine/wellbeing";

/** Личные отметки: отдельно от бизнес-данных, их не видят ни наставник, ни работодатель. */
export const useWellbeing = create<{ entries: CheckIn[]; save: (e: Omit<CheckIn, "id" | "at">) => void; remove: (id: string) => void }>()(
  persist(
    (set) => ({
      entries: [],
      save: (e) => set((s) => ({ entries: addEntry(s.entries, { ...e, note: e.note?.trim() || undefined, id: `w-${Date.now().toString(36)}`, at: new Date().toISOString() }) })),
      remove: (id) => set((s) => ({ entries: s.entries.filter((x) => x.id !== id) })),
    }),
    { name: "guestra-wellbeing", version: 1 },
  ),
);
