import { DAY, EARLY_TIERS, FINAL, GUESSES, LATE_TIERS, type DayStep, type SourceId, type Tier } from "@/data/day";

/** Все экраны дня подряд: так хранится место, на котором человек остановился. */
export const DAY_STEPS: (DayStep & { chapter: number })[] = DAY.flatMap((c, i) => c.steps.map((s) => ({ ...s, chapter: i })));
export const isTask = (s: DayStep) => s.kind !== "scene" && s.kind !== "theory" && s.kind !== "final";

/** Доплата за время. Ранний заезд: «с 12:00» входит в бесплатный час. Поздний выезд: «до 14:00» — ещё бесплатно. */
export function tierAt(edge: "early" | "late", hour: number): Tier {
  const tiers = edge === "early" ? EARLY_TIERS : LATE_TIERS;
  const hit = edge === "early" ? tiers.find((t) => hour >= t.from && hour < t.to) : tiers.find((t) => hour > t.from && hour <= t.to);
  return hit ?? (hour <= tiers[0].from ? tiers[0] : tiers[tiers.length - 1]);
}

export const hhmm = (h: number) => `${Math.floor(h)}:${h % 1 ? "30" : "00"}`;

/** Порядок на экране: перемешан одинаково для всех, но никогда не верный с самого начала. */
export function shuffled<T>(items: T[]): T[] {
  const out = items.map((x, i) => ({ x, k: (i * 7 + 3) % items.length + i / 100 })).sort((a, b) => a.k - b.k).map((r) => r.x);
  return out.every((x, i) => x === items[i]) ? [...out.slice(1), out[0]] : out;
}

export type Answers = Record<string, boolean>;
export interface DayResult {
  /** Из трёх вопросов: до смены и в конце. */
  before: number;
  after: number;
  /** Задания смены, решённые с первого раза. */
  first: number;
  tasks: number;
  /** Стандарты, к которым стоит вернуться: по ним была ошибка в финале. */
  again: SourceId[];
}
export function dayResult(first: Answers, final: Answers): DayResult {
  const ids = GUESSES.map((g) => g.id);
  const tasks = DAY_STEPS.filter((s) => isTask(s) && s.kind !== "guess");
  return {
    before: ids.filter((id) => first[id]).length,
    after: ids.filter((id) => final[id]).length,
    first: tasks.filter((s) => first[s.id]).length,
    tasks: tasks.length,
    again: [...new Set(FINAL.filter((f) => final[f.id] === false).flatMap((f) => f.sources))],
  };
}

/** Какие стандарты уже встретились: показываем в «Источниках» дня. */
export const sourcesOf = (s: DayStep): SourceId[] => s.sources ?? [];
