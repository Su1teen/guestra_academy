import type { DataState } from "@/store/store";
import type { ExamAttempt, Person, SkillStatus } from "@/domain/types";
import { DEMO_TODAY, departments, roleProfiles } from "@/data/org";
import { programs } from "@/data/programs";
import { examById, exams } from "@/data/exams";
import { skills } from "@/data/skills";
import { activeAssignments, assignmentState, examAvailability, examStatusFor, roleCoverage, skillStates } from "./derive";

/**
 * Management analytics (PRD §11). Pure functions over records: no stored numbers.
 * Ratios return null on a zero denominator so the UI shows «—» instead of 0 % or 100 %.
 */

export type Period = "30" | "90" | "all";
export interface Scope {
  siteId?: string;
  departmentId?: string;
  roleProfileId?: string;
  programId?: string;
  period?: Period;
}

export const PERIOD_LABEL: Record<Period, string> = { "30": "30 дней", "90": "90 дней", all: "Всё время" };

const dayMs = 86400000;
const toDay = (iso: string) => new Date(iso.slice(0, 10) + "T00:00:00Z").getTime();
export function periodStart(period: Period = "all"): string | null {
  if (period === "all") return null;
  return new Date(toDay(DEMO_TODAY) - Number(period) * dayMs).toISOString().slice(0, 10);
}
const inPeriod = (iso: string | undefined, period?: Period) => {
  const start = periodStart(period);
  return !!iso && (!start || iso.slice(0, 10) >= start) && iso.slice(0, 10) <= DEMO_TODAY;
};

export const ratio = (num: number, den: number) => (den === 0 ? null : Math.round((num / den) * 100));

export function peopleInScope(s: DataState, sc: Scope): Person[] {
  return s.people.filter(
    (p) => (!sc.siteId || p.siteId === sc.siteId) && (!sc.departmentId || p.departmentId === sc.departmentId) && (!sc.roleProfileId || p.roleProfileId === sc.roleProfileId),
  );
}

/** Assignments of people in scope; the period filter applies to when they were assigned. */
export function assignmentsInScope(s: DataState, sc: Scope) {
  const ids = new Set(peopleInScope(s, sc).map((p) => p.id));
  return activeAssignments(s)
    .filter((a) => ids.has(a.personId) && (!sc.programId || a.programId === sc.programId) && (sc.period === undefined || sc.period === "all" || inPeriod(a.assignedAt, sc.period)))
    .map((a) => assignmentState(s, a));
}

const isReviewed = (a: ExamAttempt) => a.status === "passed" || a.status === "failed";

export function attemptsInScope(s: DataState, sc: Scope) {
  const ids = new Set(peopleInScope(s, sc).map((p) => p.id));
  const examId = sc.programId ? programs.find((p) => p.id === sc.programId)?.examId : undefined;
  return s.attempts.filter((a) => ids.has(a.personId) && (!examId || a.examId === examId) && a.status !== "in_progress" && inPeriod(a.submittedAt, sc.period ?? "all"));
}

export interface Kpi {
  value: number | null;
  num?: number;
  den: number;
}

export function kpis(s: DataState, sc: Scope) {
  const people = peopleInScope(s, sc);
  const as = assignmentsInScope(s, sc);
  const mandatory = as.filter((a) => a.assignment.mandatory);
  const completed = mandatory.filter((a) => a.status === "completed").length;
  const reviewed = attemptsInScope(s, sc).filter(isReviewed);
  const passed = reviewed.filter((a) => a.status === "passed").length;
  const scored = reviewed.filter((a) => a.score !== null);

  // Skill coverage: person–skill pairs required by the role (programme filter narrows to its skills).
  const programSkills = sc.programId ? programs.find((p) => p.id === sc.programId)!.skillIds : null;
  let covNum = 0;
  let covDen = 0;
  people.forEach((p) => {
    const cov = roleCoverage(s, p.id);
    cov.required
      .filter((x) => !programSkills || programSkills.includes(x.skillId))
      .forEach((x) => {
        covDen++;
        if (x.status === "confirmed") covNum++;
      });
  });

  return {
    active: { value: people.length, den: people.length } as Kpi,
    completion: { value: ratio(completed, mandatory.length), num: completed, den: mandatory.length } as Kpi,
    passRate: { value: ratio(passed, reviewed.length), num: passed, den: reviewed.length } as Kpi,
    coverage: { value: ratio(covNum, covDen), num: covNum, den: covDen } as Kpi,
    overdue: { value: as.filter((a) => a.overdue).length, den: as.length } as Kpi,
    avgScore: {
      value: scored.length ? Math.round((scored.reduce((t, a) => t + (a.score as number), 0) / scored.length) * 10) / 10 : null,
      den: scored.length,
    } as Kpi,
    pending: s.attempts.filter((a) => a.status === "pending_review" && people.some((p) => p.id === a.personId)).length,
  };
}

/** Completed lessons per week for people in scope, last `weeks` weeks ending today. */
export function completionTrend(s: DataState, sc: Scope, weeks = 8) {
  const ids = peopleInScope(s, sc).map((p) => p.id);
  const lessonFilter = sc.programId ? new Set(programs.find((p) => p.id === sc.programId)!.lessonIds) : null;
  const end = toDay(DEMO_TODAY) + dayMs;
  const buckets = Array.from({ length: weeks }, (_, i) => {
    const to = end - (weeks - 1 - i) * 7 * dayMs;
    return { from: new Date(to - 7 * dayMs).toISOString().slice(0, 10), to: new Date(to - dayMs).toISOString().slice(0, 10), count: 0 };
  });
  ids.forEach((pid) =>
    Object.entries(s.progress[pid] ?? {}).forEach(([lessonId, p]) => {
      if (p.status !== "completed" || !p.completedAt || (lessonFilter && !lessonFilter.has(lessonId))) return;
      const d = p.completedAt.slice(0, 10);
      const b = buckets.find((x) => d >= x.from && d <= x.to);
      if (b) b.count++;
    }),
  );
  return buckets;
}

/** Assignment statuses per department (stacked bar). */
export function statusByDepartment(s: DataState, sc: Scope) {
  const as = assignmentsInScope(s, sc);
  return departments
    .filter((d) => !sc.departmentId || d.id === sc.departmentId)
    .map((d) => {
      const rows = as.filter((a) => s.people.find((p) => p.id === a.assignment.personId)?.departmentId === d.id);
      return {
        department: d,
        completed: rows.filter((a) => a.status === "completed").length,
        in_progress: rows.filter((a) => a.status === "in_progress" && !a.overdue).length,
        not_started: rows.filter((a) => a.status === "not_started" && !a.overdue).length,
        overdue: rows.filter((a) => a.overdue).length,
        total: rows.length,
      };
    });
}

export interface HeatCell {
  departmentId: string;
  skillId: string;
  required: number; // people whose role requires the skill
  confirmed: number;
  value: number | null;
  people: { person: Person; status: SkillStatus; score: number | null }[];
}

/** Department × skill heatmap: share of people with a confirmed required skill. */
export function skillHeatmap(s: DataState, sc: Scope) {
  const people = peopleInScope(s, sc);
  const depts = departments.filter((d) => people.some((p) => p.departmentId === d.id));
  const programSkills = sc.programId ? programs.find((p) => p.id === sc.programId)!.skillIds : null;
  const usedSkills = skills.filter(
    (k) => (!programSkills || programSkills.includes(k.id)) && people.some((p) => roleProfiles.find((r) => r.id === p.roleProfileId)?.requiredSkillIds.includes(k.id)),
  );
  const states = new Map(people.map((p) => [p.id, skillStates(s, p.id)]));
  const cells: HeatCell[] = [];
  depts.forEach((d) =>
    usedSkills.forEach((k) => {
      const rel = people.filter((p) => p.departmentId === d.id && roleProfiles.find((r) => r.id === p.roleProfileId)?.requiredSkillIds.includes(k.id));
      const list = rel.map((p) => {
        const st = states.get(p.id)!.find((x) => x.skillId === k.id)!;
        return { person: p, status: st.status, score: st.score };
      });
      const confirmed = list.filter((x) => x.status === "confirmed").length;
      cells.push({ departmentId: d.id, skillId: k.id, required: rel.length, confirmed, value: ratio(confirmed, rel.length), people: list });
    }),
  );
  return { departments: depts, skills: usedSkills, cells };
}

/** Open assignments by due date: overdue first, then the next `days` days. */
export function upcomingDeadlines(s: DataState, sc: Scope, days = 21) {
  const limit = new Date(toDay(DEMO_TODAY) + days * dayMs).toISOString().slice(0, 10);
  return assignmentsInScope(s, { ...sc, period: "all" })
    .filter((a) => a.status !== "completed" && a.assignment.dueDate <= limit)
    .sort((a, b) => a.assignment.dueDate.localeCompare(b.assignment.dueDate));
}

/** Most frequent gaps: required skills without confirmation, by number of people. */
export function topGaps(s: DataState, sc: Scope) {
  const hm = skillHeatmap(s, sc);
  return hm.skills
    .map((k) => {
      const cs = hm.cells.filter((c) => c.skillId === k.id);
      const required = cs.reduce((t, c) => t + c.required, 0);
      const gap = cs.reduce((t, c) => t + (c.required - c.confirmed), 0);
      const developing = cs.flatMap((c) => c.people).filter((x) => x.status === "developing" || x.status === "recheck").length;
      return { skill: k, required, gap, developing, program: programs.find((p) => p.skillIds.includes(k.id)) };
    })
    .filter((g) => g.gap > 0)
    .sort((a, b) => b.gap - a.gap || a.skill.id.localeCompare(b.skill.id));
}

export interface ManagerRecommendation {
  id: string;
  kind: "assign_program" | "recheck";
  title: string;
  reason: string;
  programId: string;
  personIds: string[];
}

/**
 * Rule-based recommendations (PRD §11): a required skill below target or unconfirmed → the programme
 * that teaches it, for people who don't have it assigned; failed exam with no attempts left → re-check.
 */
export function managerRecommendations(s: DataState, sc: Scope): ManagerRecommendation[] {
  const out: ManagerRecommendation[] = [];
  const people = peopleInScope(s, sc);
  for (const g of topGaps(s, sc)) {
    if (!g.program) continue;
    const ids = skillHeatmap(s, sc)
      .cells.filter((c) => c.skillId === g.skill.id)
      .flatMap((c) => c.people)
      .filter((x) => x.status !== "confirmed" && x.status !== "pending")
      .map((x) => x.person.id)
      .filter((pid) => !activeAssignments(s, pid).some((a) => a.programId === g.program!.id));
    if (!ids.length || out.some((r) => r.programId === g.program!.id && r.kind === "assign_program")) continue;
    out.push({
      id: `rec-${g.skill.id}`,
      kind: "assign_program",
      title: `Назначить «${g.program.title}»`,
      reason: `${g.skill.name}: не подтверждён у ${ids.length} из ${g.required} сотрудников, которым он нужен по роли.`,
      programId: g.program.id,
      personIds: ids,
    });
    if (out.length >= 3) break;
  }
  people.forEach((p) =>
    exams.forEach((e) => {
      const av = examAvailability(s, p.id, e.id);
      if (examStatusFor(s, p.id, e.id) === "failed" && av.attemptsLeft === 0 && e.programId) {
        out.push({
          id: `rec-recheck-${p.id}-${e.id}`,
          kind: "recheck",
          title: `Повторная проверка ${e.id} для ${p.name}`,
          reason: `Обе попытки ${e.id} не сданы. Нужна повторная подготовка и новое назначение программы.`,
          programId: e.programId,
          personIds: [p.id],
        });
      }
    }),
  );
  return out;
}

/** Manager home: what needs attention now. */
export function attentionQueue(s: DataState, sc: Scope = {}) {
  const ids = new Set(peopleInScope(s, sc).map((p) => p.id));
  const pending = s.attempts.filter((a) => a.status === "pending_review" && ids.has(a.personId));
  const overdue = assignmentsInScope(s, { ...sc, period: "all" }).filter((a) => a.overdue);
  const onboarding = s.people.filter((p) => ids.has(p.id) && p.status === "onboarding");
  // latest failed attempt per person and exam, only while the exam is still not passed
  const failed = s.attempts
    .filter((a) => ids.has(a.personId) && a.status === "failed" && examStatusFor(s, a.personId, a.examId) === "failed")
    .sort((a, b) => (b.submittedAt ?? "").localeCompare(a.submittedAt ?? ""))
    .filter((a, i, arr) => arr.findIndex((x) => x.personId === a.personId && x.examId === a.examId) === i);
  return { pending, overdue, onboarding, failed };
}

export const examTitle = (id: string) => examById[id]?.title ?? id;
