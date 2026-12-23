import { isEn } from "@/i18n/runtime";
import type { CriterionResult, RubricResult } from "@/domain/types";

/**
 * Rubric score (PRD §7.3): Σ (level / 4 × weight). Example 4/3/4/3/2 with weights
 * 20/20/25/25/10 → 83.75 (shown as 83,8). If any criterion is undetermined the
 * score is null → «Требуется проверка», never a pseudo-final number.
 */
export function rubricScore(criteria: CriterionResult[]): number | null {
  if (criteria.some((c) => c.level === null)) return null;
  const raw = criteria.reduce((sum, c) => sum + ((c.level as number) / 4) * c.weight, 0);
  return Math.round(raw * 100) / 100;
}

export function scoreRubric(
  criteria: CriterionResult[],
  critical: string[],
  strengths: string[],
  gaps: string[],
  improvedPhrase?: string,
): RubricResult {
  return { criteria, score: rubricScore(criteria), critical, strengths, gaps, improvedPhrase, heuristic: true };
}

export const PRACTICE_THRESHOLD = 80;

export function formatScore(n: number | null | undefined, digits = 1): string {
  if (n === null || n === undefined || Number.isNaN(n)) return "—";
  const v = Math.round(n * 10 ** digits) / 10 ** digits;
  return Number.isInteger(v) ? String(v) : v.toFixed(digits).replace(".", isEn ? "." : ",");
}
