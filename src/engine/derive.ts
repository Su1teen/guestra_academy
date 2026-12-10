import type { Assignment, ExamAttempt, LessonProgress, SimulationRun, SkillState } from "@/domain/types";
import type { DataState } from "@/store/store";
import { programs, simulations } from "@/data/programs";
import { examById, exams } from "@/data/exams";
import { skills } from "@/data/skills";
import { DEMO_TODAY, roleProfiles } from "@/data/org";

/** Derived views. Nothing here is stored — every number is computed from records. */

export type ActivityStatus = "not_started" | "in_progress" | "completed" | "passed" | "failed" | "pending_review";

export const lessonStatus = (s: DataState, personId: string, lessonId: string): LessonProgress["status"] | "not_started" =>
  s.progress[personId]?.[lessonId]?.status ?? "not_started";

export const finishedRuns = (s: DataState, personId: string, simulationId?: string): SimulationRun[] =>
  s.runs
    .filter((r) => r.personId === personId && r.finishedAt && (!simulationId || r.simulationId === simulationId))
    .sort((a, b) => (a.finishedAt ?? "").localeCompare(b.finishedAt ?? ""));

export const practiceDone = (s: DataState, personId: string, simulationId: string) =>
  s.runs.some((r) => r.personId === personId && r.simulationId === simulationId && r.finishedAt && r.mode === "practice");

export function examStatusFor(s: DataState, personId: string, examId: string): ActivityStatus {
  const list = s.attempts.filter((a) => a.personId === personId && a.examId === examId);
  if (list.some((a) => a.status === "passed")) return "passed";
  if (list.some((a) => a.status === "pending_review")) return "pending_review";
  if (list.some((a) => a.status === "in_progress")) return "in_progress";
  if (list.some((a) => a.status === "failed")) return "failed";
  return "not_started";
}

export interface ProgramActivity {
  kind: "lesson" | "practice" | "exam";
  id: string;
  status: ActivityStatus;
}

export function programProgress(s: DataState, personId: string, programId: string) {
  const program = programs.find((p) => p.id === programId)!;
  const activities: ProgramActivity[] = [
    ...program.lessonIds.map((id) => ({ kind: "lesson" as const, id, status: lessonStatus(s, personId, id) as ActivityStatus })),
    ...program.practiceIds.map((id) => ({
      kind: "practice" as const,
      id,
      status: (practiceDone(s, personId, id) ? "completed" : "not_started") as ActivityStatus,
    })),
  ];
  const exam: ProgramActivity = { kind: "exam", id: program.examId, status: examStatusFor(s, personId, program.examId) };
  const required = activities; // learning track; the exam result is reported separately (completed ≠ passed)
  const done = required.filter((a) => a.status === "completed").length;
  const started = required.some((a) => a.status !== "not_started");
  const status: "completed" | "in_progress" | "not_started" =
    done === required.length ? "completed" : started ? "in_progress" : "not_started";
  const next = required.find((a) => a.status !== "completed") ?? (exam.status !== "passed" ? exam : undefined);
  return { program, activities, exam, done, total: required.length, percent: Math.round((done / required.length) * 100), status, next };
}

export function assignmentState(s: DataState, a: Assignment) {
  const p = programProgress(s, a.personId, a.programId);
  const overdue = p.status !== "completed" && a.dueDate < DEMO_TODAY;
  return { ...p, overdue, assignment: a };
}

export const activeAssignments = (s: DataState, personId?: string) =>
  s.assignments.filter((a) => !a.removed && (!personId || a.personId === personId));

// ── Skills Passport ─────────────────────────────────────────────────────────

const reviewed = (a: ExamAttempt) => a.status === "passed" || a.status === "failed";

export function skillStates(s: DataState, personId: string): SkillState[] {
  const attempts = s.attempts
    .filter((a) => a.personId === personId && a.status !== "in_progress")
    .sort((a, b) => (a.submittedAt ?? "").localeCompare(b.submittedAt ?? ""));
  const runs = finishedRuns(s, personId).filter((r) => r.mode === "practice");

  return skills.map((sk) => {
    const withSkill = attempts.filter((a) => sk.id in a.skillScores);
    const passed = withSkill.filter((a) => a.status === "passed");
    const lastPassed = passed[passed.length - 1];
    const lastReviewed = withSkill.filter(reviewed).pop();
    const pending = attempts.some((a) => a.status === "pending_review" && examById[a.examId].skillIds.includes(sk.id));

    // practice score from the latest practice run covering this skill (T1, shown separately)
    let practiceScore: number | null = null;
    for (const r of runs) {
      const cs = r.result?.criteria.filter((c) => c.skillIds.includes(sk.id) && c.level !== null) ?? [];
      if (cs.length) practiceScore = Math.round((cs.reduce((t, c) => t + (c.level as number), 0) / (cs.length * 4)) * 100);
    }
    const evidenceCount = withSkill.filter(reviewed).length + runs.filter((r) => r.result?.criteria.some((c) => c.skillIds.includes(sk.id))).length;

    const base = { skillId: sk.id, practiceScore, evidenceCount };
    if (lastPassed) {
      const score = lastPassed.skillScores[sk.id];
      const failedLater = lastReviewed && lastReviewed.status === "failed" && (lastReviewed.submittedAt ?? "") > (lastPassed.submittedAt ?? "");
      return {
        ...base,
        status: failedLater ? "recheck" : score >= sk.target ? "confirmed" : "developing",
        score,
        lastAt: lastPassed.submittedAt,
        sourceLabel: `${lastPassed.examId} · ${examById[lastPassed.examId].title}`,
        sourceAttemptId: lastPassed.id,
      } satisfies SkillState;
    }
    if (pending) return { ...base, status: "pending", score: null } satisfies SkillState;
    if (lastReviewed) {
      return {
        ...base,
        status: "developing",
        score: lastReviewed.skillScores[sk.id],
        lastAt: lastReviewed.submittedAt,
        sourceLabel: `${lastReviewed.examId} · не пройден`,
        sourceAttemptId: lastReviewed.id,
      } satisfies SkillState;
    }
    if (practiceScore !== null) return { ...base, status: "practice", score: null } satisfies SkillState;
    return { ...base, status: "none", score: null } satisfies SkillState;
  });
}

export function roleCoverage(s: DataState, personId: string) {
  const person = s.people.find((p) => p.id === personId);
  const profile = roleProfiles.find((r) => r.id === person?.roleProfileId);
  const states = skillStates(s, personId);
  const required = profile?.requiredSkillIds ?? [];
  const req = states.filter((x) => required.includes(x.skillId));
  return {
    profile,
    required: req,
    assessed: req.filter((x) => x.score !== null).length,
    confirmed: req.filter((x) => x.status === "confirmed").length,
    developing: req.filter((x) => x.status === "developing" || x.status === "recheck").length,
    total: required.length,
  };
}

// ── Exams ───────────────────────────────────────────────────────────────────

export function examAvailability(s: DataState, personId: string, examId: string) {
  const exam = examById[examId];
  const list = s.attempts.filter((a) => a.personId === personId && a.examId === examId);
  const inProgress = list.find((a) => a.status === "in_progress");
  const counted = list.filter((a) => a.status === "passed" || a.status === "failed" || a.status === "pending_review");
  const passed = list.find((a) => a.status === "passed");
  const pending = list.find((a) => a.status === "pending_review");
  const last = [...list].filter((a) => a.status !== "in_progress").sort((a, b) => (a.submittedAt ?? "").localeCompare(b.submittedAt ?? "")).pop();
  let locked: string | null = null;
  if (exam.status === "in_development") locked = "Экзамен в разработке.";
  else if (exam.requires && examStatusFor(s, personId, exam.requires.examId) !== "passed") locked = exam.requires.reason;
  else if (!passed && !pending && counted.length >= exam.maxAttempts)
    locked = `Использованы обе попытки. Повторную проверку назначает руководитель.`;
  return { exam, inProgress, passed, pending, last, attemptsUsed: counted.length, attemptsLeft: Math.max(0, exam.maxAttempts - counted.length), locked };
}

// ── Recommendations (rule-based, PRD §11) ───────────────────────────────────

export interface Recommendation {
  id: string;
  reason: string;
  title: string;
  to: string;
  kind: "lesson" | "practice" | "exam";
}

export function learnerRecommendations(s: DataState, personId: string): Recommendation[] {
  const cov = roleCoverage(s, personId);
  const recs: Recommendation[] = [];
  for (const st of cov.required) {
    if (st.status === "confirmed" || st.status === "pending") continue;
    const sim = simulations.find((x) => x.skillIds.includes(st.skillId) && !practiceDone(s, personId, x.id));
    const exam = exams.find((e) => e.skillIds.includes(st.skillId) && examStatusFor(s, personId, e.id) !== "passed");
    const skill = skills.find((k) => k.id === st.skillId)!;
    const why =
      st.score !== null ? `${skill.name}: ${st.score} — ниже цели ${skill.target}` : `${skill.name}: нет подтверждения при обязательном требовании роли`;
    if (sim && !recs.some((r) => r.id === sim.id)) recs.push({ id: sim.id, reason: why, title: sim.title, to: `/simulation/${sim.id}`, kind: "practice" });
    else if (exam && !recs.some((r) => r.id === exam.id)) recs.push({ id: exam.id, reason: why, title: exam.title, to: `/assessment/${exam.id}`, kind: "exam" });
    if (recs.length >= 3) break;
  }
  return recs;
}

export const programById = Object.fromEntries(programs.map((p) => [p.id, p]));
export const simulationById = Object.fromEntries(simulations.map((x) => [x.id, x]));

// ── Weekly activity (real dated events, Mon–Sun of the current week) ────────

export function weekActivity(s: DataState, personId: string) {
  const today = new Date(DEMO_TODAY + "T00:00:00Z");
  const monday = new Date(today.getTime() - ((today.getUTCDay() + 6) % 7) * 86400000);
  const dates: string[] = [];
  Object.values(s.progress[personId] ?? {}).forEach((p) => p.completedAt && dates.push(p.completedAt.slice(0, 10)));
  s.runs.filter((r) => r.personId === personId && r.finishedAt).forEach((r) => dates.push(r.finishedAt!.slice(0, 10)));
  s.attempts.filter((a) => a.personId === personId && a.submittedAt).forEach((a) => dates.push(a.submittedAt!.slice(0, 10)));
  const labels = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
  const days = labels.map((label, i) => {
    const date = new Date(monday.getTime() + i * 86400000).toISOString().slice(0, 10);
    return { label, date, count: dates.filter((d) => d === date).length, future: date > DEMO_TODAY };
  });
  return { days, total: days.reduce((t, d) => t + d.count, 0), activeDays: days.filter((d) => d.count > 0).length };
}
