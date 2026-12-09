import type { AttemptStatus, Exam, ExamAttempt, Question, SimulationRun } from "@/domain/types";
import { questionById } from "@/data/questions";

/** Deterministic exam scoring (PRD §8, §22.2). Scores are computed only from actual answers. */

export function scoreQuestion(q: Question, selected: string[] | undefined): number | null {
  if (!selected || selected.length === 0) return null; // unanswered — never auto-filled
  const correct = q.options.filter((o) => o.correct).map((o) => o.id);
  if (q.type !== "multi") return correct.includes(selected[0]) ? 100 : 0;
  const hits = selected.filter((id) => correct.includes(id)).length;
  const wrong = selected.filter((id) => !correct.includes(id)).length;
  return Math.max(0, Math.round(((hits - wrong) / correct.length) * 100));
}

export interface AttemptComputation {
  partScores: Record<string, number | null>;
  skillScores: Record<string, number>;
  score: number | null;
  critical: string[];
  status: AttemptStatus;
  pendingReason?: string;
  failedBecause?: string;
}

export function computeAttempt(exam: Exam, answers: Record<string, string[]>, runs: Record<string, SimulationRun | undefined>): AttemptComputation {
  const partScores: Record<string, number | null> = {};
  const skillBuckets: Record<string, number[]> = {};
  const critical: string[] = [];
  const push = (skillId: string, v: number) => (skillBuckets[skillId] ??= []).push(v);
  let pendingReason: string | undefined;

  for (const part of exam.parts) {
    if (part.kind === "questions") {
      const scores = part.questionIds.map((qid) => {
        const q = questionById[qid];
        const s = scoreQuestion(q, answers[qid]) ?? 0;
        q.skillIds.filter((k) => exam.skillIds.includes(k)).forEach((k) => push(k, s));
        return s;
      });
      partScores[part.id] = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
    } else {
      const run = runs[part.id];
      const result = run?.result;
      if (!result) {
        partScores[part.id] = null;
        pendingReason ??= `Часть «${part.title}» не выполнена.`;
        continue;
      }
      critical.push(...result.critical);
      partScores[part.id] = result.score === null ? null : Math.round(result.score * 10) / 10;
      if (result.score === null) {
        const undetermined = result.criteria.filter((c) => c.level === null).map((c) => `«${c.label}»`);
        pendingReason ??= `Критерий ${undetermined.join(", ")}: недостаточно данных — нужна проверка наставником.`;
      }
      result.criteria.forEach((c) => {
        if (c.level === null) return;
        c.skillIds.filter((k) => exam.skillIds.includes(k)).forEach((k) => push(k, ((c.level as number) / 4) * 100));
      });
    }
  }

  const skillScores: Record<string, number> = {};
  Object.entries(skillBuckets).forEach(([k, arr]) => (skillScores[k] = Math.round(arr.reduce((a, b) => a + b, 0) / arr.length)));

  const anyNull = Object.values(partScores).some((v) => v === null);
  const score = anyNull
    ? null
    : Math.round(exam.parts.reduce((sum, p) => sum + ((partScores[p.id] as number) * p.weight) / 100, 0) * 10) / 10;

  let status: AttemptStatus;
  let failedBecause: string | undefined;
  if (critical.length) {
    status = "failed";
    failedBecause = "Критическое нарушение блокирует прохождение независимо от балла.";
  } else if (score === null) {
    status = "pending_review";
  } else if (exam.minPartScore && exam.parts.some((p) => (partScores[p.id] as number) < exam.minPartScore!)) {
    status = "failed";
    failedBecause = `Каждая часть должна быть не ниже ${exam.minPartScore}.`;
  } else if (score >= exam.passScore) {
    status = "passed";
  } else {
    status = "failed";
    failedBecause = `Итог ниже проходного балла ${exam.passScore}.`;
  }

  return { partScores, skillScores, score, critical, status, pendingReason: status === "pending_review" ? pendingReason : undefined, failedBecause };
}

export function attemptsFor(attempts: ExamAttempt[], personId: string, examId: string) {
  return attempts
    .filter((a) => a.personId === personId && a.examId === examId && a.status !== "in_progress")
    .sort((a, b) => (a.submittedAt ?? "").localeCompare(b.submittedAt ?? ""));
}
