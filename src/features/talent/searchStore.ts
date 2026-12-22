import { create } from "zustand";
import { persist } from "zustand/middleware";

interface SearchState {
  /** Сохранённые поиски: строка адреса без вкладки. Последний сверху. */
  saved: string[];
  toggle: (query: string) => void;
}
export const useSearches = create<SearchState>()(
  persist((set) => ({ saved: [], toggle: (q) => set((s) => ({ saved: s.saved.includes(q) ? s.saved.filter((x) => x !== q) : [q, ...s.saved].slice(0, 6) })) }), { name: "guestra-searches", version: 1 }),
);
