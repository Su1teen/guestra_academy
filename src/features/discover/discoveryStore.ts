import { create } from "zustand";
import { persist } from "zustand/middleware";
import { INTEREST_ITEMS_1, INTEREST_ITEMS_2, VALUE_CARDS, type LevelId, type ProfId } from "@/data/discovery";
import { emptyDiscovery, fits, matches, replyToNote, riasecScores, topFive, topTypes, type Discovery } from "@/engine/discovery";

/** Снимок списка после уровня: ничего не перезаписываем, перепрохождение добавляет новую версию. */
export interface Version {
  at: string;
  level: LevelId;
  code?: string;
  top: ProfId[];
  mutual: ProfId[];
}

export interface DiscoveryState extends Discovery {
  history: Version[];
  patch: (p: Partial<Discovery>) => void;
  finish: (level: LevelId) => void;
  setNote: (level: LevelId, text: string) => void;
  /** «Пройти заново»: ответы уровня очищаются, прошлые версии остаются в истории. */
  retake: (level: LevelId) => void;
  reset: () => void;
}

const clearLevel = (s: Discovery, level: LevelId): Partial<Discovery> => {
  const done = { ...s.done };
  delete done[level];
  if (level === "spark" || level === "code") {
    const ids = new Set((level === "spark" ? INTEREST_ITEMS_1 : INTEREST_ITEMS_2).map((i) => i.id));
    return { done, interests: Object.fromEntries(Object.entries(s.interests).filter(([k]) => !ids.has(k))), ...(level === "code" ? { likes: {} } : {}) };
  }
  if (level === "values") return { done, values: {}, top: [] };
  if (level === "strengths") return { done, strengths: [], reality: { formats: [], not: [] } };
  return { done, big5: {} };
};

export const useDiscovery = create<DiscoveryState>()(
  persist(
    (set, get) => ({
      ...emptyDiscovery(),
      history: [],
      patch: (p) => set(p),
      finish: (level) => {
        const s = get();
        const done = { ...s.done, [level]: new Date().toISOString() };
        const next = { ...s, done };
        const all = fits(next);
        const sc = riasecScores(next);
        const v: Version = {
          at: done[level]!,
          level,
          code: sc ? topTypes(sc).join("") : undefined,
          top: topFive(all, next).slice(0, 3).map((f) => f.prof.id),
          mutual: matches(next, all).mutual.map((f) => f.prof.id),
        };
        set({ done, history: [...s.history, v] });
      },
      setNote: (level, text) => set((s) => ({ notes: { ...s.notes, [level]: text } })),
      retake: (level) => set((s) => clearLevel(s, level)),
      reset: () => set({ ...emptyDiscovery(), history: [] }),
    }),
    {
      name: "guestra-discovery",
      // v2: пять уровней вместо десяти, новые вопросы — старые ответы к ним не подходят.
      version: 2,
      migrate: (old, v) => (v < 2 ? { ...emptyDiscovery(), history: [] } : old) as DiscoveryState,
    },
  ),
);

/** Карточки ценностей, которые человек отметил «важно». */
export const importantCards = (d: Pick<Discovery, "values">) => VALUE_CARDS.filter((c) => d.values[c.id] === "yes");

/**
 * Своё слово к уровню: Coach пересказывает, что понял, и сохраняет только то, что человек сказал сам —
 * упомянутые профессии становятся лайками, «не хочу» — его ограничением, языки — в сильные стороны.
 */
export function applyNote(level: LevelId, text: string): string[] {
  const s = useDiscovery.getState();
  const { lines, understood: u } = replyToNote(text, s);
  if (!text.trim()) return lines;
  const likes = { ...s.likes };
  u.profs.forEach((id) => (likes[id] = "like"));
  const prev = s.notes[level];
  useDiscovery.setState({
    likes,
    reality: { ...s.reality, not: [...new Set([...s.reality.not, ...u.not])] },
    langs: [...new Set([...s.langs, ...u.langs])],
    notes: { ...s.notes, [level]: prev ? `${prev}\n${text.trim()}` : text.trim() },
  });
  return lines;
}
