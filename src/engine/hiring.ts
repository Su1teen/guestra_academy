import type { Application, Program, RoleProfile, TalentCandidate, Vacancy } from "@/domain/types";
import { roleProfiles } from "@/data/org";
import { programs } from "@/data/programs";
import { skillById } from "@/data/skills";

/**
 * Hiring is anchored to a vacancy: candidates are compared against the requirements of its role,
 * skill by skill. «Не оценено» is not a failure; the decision stays with a person.
 */

export type EvidenceLevel = "confirmed" | "practice" | "none";

export interface MatchRow {
  skillId: string;
  name: string;
  level: EvidenceLevel;
}

export interface CandidateMatch {
  candidate: TalentCandidate;
  role: RoleProfile;
  rows: MatchRow[];
  confirmed: number;
  practice: number;
  total: number;
  /** Required skills without exam-level evidence, in requirement order. */
  gaps: MatchRow[];
  /** Programs that would close the gaps (train-to-hire). */
  programs: Program[];
}

export function roleOf(vacancy: Vacancy) {
  // Вакансии других компаний («mk-…»): модели навыков для них нет, требования не выдумываем.
  return roleProfiles.find((r) => r.id === vacancy.roleProfileId) ?? { id: vacancy.roleProfileId, title: vacancy.title, departmentId: vacancy.departmentId, requiredSkillIds: [] };
}

export function matchCandidate(vacancy: Vacancy, candidate: TalentCandidate): CandidateMatch {
  const role = roleOf(vacancy);
  const rows: MatchRow[] = role.requiredSkillIds.map((k) => ({
    skillId: k,
    name: skillById[k].name,
    level: candidate.skillEvidence[k] ?? "none",
  }));
  const gaps = rows.filter((r) => r.level !== "confirmed");
  const gapIds = new Set(gaps.map((g) => g.skillId));
  const progs = programs.filter((p) => p.skillIds.some((k) => gapIds.has(k)));
  return {
    candidate,
    role,
    rows,
    confirmed: rows.filter((r) => r.level === "confirmed").length,
    practice: rows.filter((r) => r.level === "practice").length,
    total: rows.length,
    gaps,
    programs: progs,
  };
}

/** Order by confirmed requirements, then practice evidence, then name — never by activity points. */
export function rankForVacancy(vacancy: Vacancy, candidates: TalentCandidate[]): CandidateMatch[] {
  return candidates
    .map((c) => matchCandidate(vacancy, c))
    .sort((a, b) => b.confirmed - a.confirmed || b.practice - a.practice || a.candidate.name.localeCompare(b.candidate.name, "ru"));
}

export const STAGE_LABEL: Record<Application["stage"], string> = {
  new: "Новый отклик",
  screening: "Отбор",
  training: "Подготовка",
  interview: "Интервью",
  offer: "Предложение",
  hired: "Принят",
  rejected: "Отказ",
};

export const STAGE_ORDER: Application["stage"][] = ["new", "screening", "training", "interview", "offer", "hired"];

export function nextStage(stage: Application["stage"]): Application["stage"] | null {
  const i = STAGE_ORDER.indexOf(stage);
  return i >= 0 && i < STAGE_ORDER.length - 1 ? STAGE_ORDER[i + 1] : null;
}
