/**
 * «Архетип по делу» (05-plans, phase 15 §4): after enough daily cases, what the person does is compared with
 * what they answered in «Знакомство». Each case trains a skill; choosing the best answer there leans the axes
 * the way that skill does. If the nearest archetype differs, Coach offers an update and the person decides.
 * Employers never see the archetype.
 */
import { ARCHETYPES, type ArchetypeId, type Axes } from "@/data/paths";

/** Axes: P people(+)/order(−), L leads(+)/supports(−), D drive(+)/calm(−), C curiosity. */
export const SKILL_LEAN: Record<string, Partial<Axes>> = {
  "Английский с гостем": { P: 0.5, C: 0.7 },
  "Безопасность гостя": { P: -0.5, D: -0.6 },
  "Внимание к гостю": { P: 1 },
  "Внимание к деталям": { P: -1, D: -0.4 },
  Ответственность: { L: 1 },
  Переговоры: { P: 0.6, L: 0.6 },
  "Права работника": { L: 0.6, C: 0.4 },
  Приоритеты: { L: 1, D: 0.5 },
  "Работа в команде": { L: -1, P: 0.5 },
  "Работа с группой": { L: 1, P: 0.5 },
  "Решение жалоб": { P: 1, D: -0.5 },
  "Сервис за столом": { P: 0.5, D: 0.6 },
  "Скорость и порядок": { D: 1, P: -0.5 },
  "Честность и порядок": { P: -1, D: -0.5 },
};

export const DEEDS_NEEDED = 10;

const dist = (a: Axes, b: Axes) => Math.sqrt((a.P - b.P) ** 2 + (a.L - b.L) ** 2 + (a.D - b.D) ** 2 + 1.4 * (a.C - b.C) ** 2);
const nearest = (x: Axes) => ARCHETYPES.map((a) => ({ id: a.id, d: dist(x, a.center) })).sort((p, q) => p.d - q.d)[0].id;

/**
 * Axes from deeds: the weighted mean of the leans of solved cases (best answer weighs 1, another answer 0.3).
 * An axis with no evidence keeps the value from «Знакомство».
 */
export function deedsAxes(solved: { skill: string; best: boolean }[], base: Axes): Axes {
  const sum: Axes = { P: 0, L: 0, D: 0, C: 0 };
  const w: Axes = { P: 0, L: 0, D: 0, C: 0 };
  solved.forEach((c) => {
    const lean = SKILL_LEAN[c.skill];
    if (!lean) return;
    const k = c.best ? 1 : 0.3;
    (Object.keys(lean) as (keyof Axes)[]).forEach((ax) => {
      sum[ax] += (lean[ax] ?? 0) * k;
      w[ax] += k;
    });
  });
  const out = { ...base };
  (Object.keys(out) as (keyof Axes)[]).forEach((ax) => {
    if (w[ax] >= 1) out[ax] = ax === "C" ? Math.max(0, Math.min(1, sum[ax] / w[ax])) : Math.max(-1, Math.min(1, sum[ax] / w[ax]));
  });
  return out;
}

export interface DeedsSuggestion {
  from: ArchetypeId;
  to: ArchetypeId;
  axes: Axes;
  /** Skills behind the change, most frequent first. */
  because: string[];
}

/** Null until enough cases, or when deeds agree with answers. */
export function archetypeByDeeds(solved: { skill: string; best: boolean }[], current: { id: ArchetypeId; axes: Axes }): DeedsSuggestion | null {
  if (solved.length < DEEDS_NEEDED) return null;
  const axes = deedsAxes(solved, current.axes);
  const to = nearest(axes);
  if (to === current.id) return null;
  const freq = new Map<string, number>();
  solved.filter((c) => c.best).forEach((c) => freq.set(c.skill, (freq.get(c.skill) ?? 0) + 1));
  const because = [...freq.entries()].sort((a, b) => b[1] - a[1]).slice(0, 2).map(([s]) => s);
  return { from: current.id, to, axes, because };
}
