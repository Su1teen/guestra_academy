/** «Кейс дня»: which case today, in what order the options are shown, when a solved case comes back. */
import { CASES, type DailyCase } from "@/data/cases";
import type { SphereId } from "@/data/paths";
import { DAY_MS } from "./rhythm";

export interface Solved {
  choice: number;
  at: number;
  repeatedAt?: number;
}
export const REPEAT_AFTER_DAYS = 14;

/**
 * Deterministic: the spheres of the active paths plus general cases, in bank order, first unsolved.
 * When those run out, any unsolved case; then a solved one that is due again (14 days), once.
 */
export function pickCase(spheres: SphereId[], solved: Record<string, Solved>, now: number): { c: DailyCase; repeat: boolean } | null {
  const mine = spheres.length ? CASES.filter((c) => c.sphere === "general" || spheres.includes(c.sphere)) : CASES;
  const fresh = mine.find((c) => !solved[c.id]) ?? CASES.find((c) => !solved[c.id]);
  if (fresh) return { c: fresh, repeat: false };
  const due = CASES.filter((c) => solved[c.id] && !solved[c.id].repeatedAt && now - solved[c.id].at >= REPEAT_AFTER_DAYS * DAY_MS).sort(
    (a, b) => solved[a.id].at - solved[b.id].at,
  )[0];
  return due ? { c: due, repeat: true } : null;
}

/** A stable shuffle per case, so the best answer is not always first and stays in place on reload. */
export function optionOrder(c: DailyCase): number[] {
  let h = 0;
  for (const ch of c.id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const idx = c.options.map((_, i) => i);
  for (let i = idx.length - 1; i > 0; i--) {
    h = (h * 1103515245 + 12345) >>> 0;
    const j = h % (i + 1);
    [idx[i], idx[j]] = [idx[j], idx[i]];
  }
  return idx;
}

/** Spheres of solved cases, one entry per case — what the path task «3 кейса» counts. */
export const solvedSpheres = (solved: Record<string, Solved>) => CASES.filter((c) => solved[c.id]).map((c) => c.sphere);
