import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { DocId } from "@/data/documents";

interface DocsState {
  /** Справки, к которым человек разрешил доступ. Самих справок здесь нет. */
  granted: DocId[];
  at?: string;
  /** Решил пока обойтись без справок: маршрут к ним больше не возвращает. */
  skipped?: boolean;
  grant: (ids: DocId[]) => void;
  revoke: (ids: DocId[]) => void;
  skip: () => void;
}
export const useDocs = create<DocsState>()(
  persist(
    (set) => ({
      granted: [],
      grant: (ids) => set((s) => ({ granted: [...new Set([...s.granted, ...ids])], at: new Date().toISOString() })),
      revoke: (ids) => set((s) => ({ granted: s.granted.filter((x) => !ids.includes(x)) })),
      skip: () => set({ skipped: true }),
    }),
    { name: "guestra-docs", version: 1 },
  ),
);
