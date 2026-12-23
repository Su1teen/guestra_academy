import { lower } from "@/i18n/runtime";
import type { DataState } from "@/store/store";
import type { ActivityEvent, ActivitySummary, HexAxis, SkillState, TalentCandidate, TalentCertificate } from "@/domain/types";
import { DEMO_TODAY, LEARNER_ID, roleProfiles } from "@/data/org";
import { examById } from "@/data/exams";
import { skillById } from "@/data/skills";
import { programById, simulationById, skillStates } from "./derive";

/**
 * Competency profile (6 axes) and learning activity (XP).
 * - An axis without any measured skill is null («нет данных»), never a made-up floor.
 * - XP measures engagement only: each lesson, simulation and exam counts once (best result),
 *   repeats do not inflate it, and it is never used to rank or hire people.
 */

const AXIS_SPEC: Array<{ id: string; label: string; skillIds: string[]; target: number; detail: string; planHint: string }> = [
  {
    id: "standards",
    label: "Стандарты сервиса",
    skillIds: ["K05", "K04", "K08", "K09"],
    target: 80,
    detail: "Соблюдение стандартов обслуживания, точность CRM и контроль качества",
    planHint: "стандартам сервиса и точности операций в CRM",
  },
  {
    id: "comm",
    label: "Коммуникация",
    skillIds: ["K01", "K07"],
    target: 80,
    detail: "Ясность, спокойный тон и профессиональная встреча гостя",
    planHint: "структурированной коммуникации с гостем",
  },
  {
    id: "sales",
    label: "Продажи",
    skillIds: ["K03", "K06"],
    target: 80,
    detail: "Работа с тарифами, альтернативами бронирования, допродажи и сервис зала",
    planHint: "upselling, работе с тарифами и альтернативами",
  },
  {
    id: "speed",
    label: "Скорость",
    skillIds: ["K10", "K11"],
    target: 80,
    detail: "Приоритезация задач, соблюдение сроков и передача смены без потерь",
    planHint: "приоритезации и управлению сменой",
  },
  {
    id: "problem",
    label: "Решение проблем",
    skillIds: ["K02", "K12"],
    target: 80,
    detail: "Разбор жалоб, эскалация по регламенту и обязательный follow-up",
    planHint: "разрешению нестандартных ситуаций и жалоб",
  },
  {
    id: "empathy",
    label: "Эмпатия",
    skillIds: ["K01", "K02", "K07"],
    target: 80,
    detail: "Признание неудобства, внимательность и восстановление доверия гостя",
    planHint: "эмпатии и восстановлению сервиса",
  },
];

export function competencyHexagon(s: DataState, personId: string): { axes: HexAxis[]; planText: string } {
  const states = skillStates(s, personId);
  const byId = Object.fromEntries(states.map((x) => [x.skillId, x]));

  const axes: HexAxis[] = AXIS_SPEC.map((spec) => {
    const vals: number[] = [];
    spec.skillIds.forEach((kid) => {
      const st = byId[kid];
      if (!st) return;
      if (st.score !== null) vals.push(st.score);
      else if (st.practiceScore !== null) vals.push(Math.round(st.practiceScore * 0.85)); // unverified practice carries discounted signal
    });
    return {
      id: spec.id,
      label: spec.label,
      score: vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : null,
      target: spec.target,
      skillIds: spec.skillIds,
      measured: vals.length,
      detail: spec.detail,
    };
  });

  const measured = axes.filter((a) => a.score !== null);
  const gaps = measured.filter((a) => (a.score as number) < a.target).sort((a, b) => (a.score as number) - (b.score as number));
  const unmeasured = axes.filter((a) => a.score === null);
  const planText =
    gaps.length > 0
      ? `Подтянуть ${gaps
          .slice(0, 2)
          .map((g) => AXIS_SPEC.find((x) => x.id === g.id)!.planHint)
          .join(" и ")}.`
      : unmeasured.length > 0
        ? `Нет данных по направлениям: ${unmeasured.map((a) => lower(a.label)).join(", ")}. Пройдите связанную практику или экзамен.`
        : "Все направления на уровне целевого стандарта.";

  return { axes, planText };
}

const PRACTICE_XP = (score: number | null) => (score === null ? 4 : score >= 90 ? 24 : score >= 80 ? 16 : score >= 60 ? 8 : 4);

export function activitySummary(s: DataState, personId: string): ActivitySummary {
  const raw: Array<Omit<ActivityEvent, "after">> = [];

  // Lessons: +10 once per lesson.
  Object.entries(s.progress[personId] ?? {}).forEach(([lessonId, lp]) => {
    if (lp.status !== "completed" || !lp.completedAt) return;
    const lesson = s.lessons.find((l) => l.id === lessonId);
    raw.push({ id: `xp-l-${lessonId}`, at: lp.completedAt, delta: 10, category: "lesson", title: lesson?.title ?? lessonId, detail: "Материал изучен" });
  });

  // Practice: only an improvement of the best result per simulation earns points.
  const best: Record<string, number> = {};
  s.runs
    .filter((r) => r.personId === personId && r.mode === "practice" && r.finishedAt && r.result && !r.result.critical.length)
    .sort((a, b) => (a.finishedAt ?? "").localeCompare(b.finishedAt ?? ""))
    .forEach((r) => {
      const xp = PRACTICE_XP(r.result!.score);
      const prev = best[r.simulationId] ?? 0;
      if (xp <= prev) return;
      best[r.simulationId] = xp;
      const sim = simulationById[r.simulationId];
      raw.push({
        id: `xp-s-${r.id}`,
        at: r.finishedAt!,
        delta: xp - prev,
        category: "simulation",
        title: sim?.title ?? r.simulationId,
        detail: prev ? "Лучший результат тренировки улучшен" : r.result!.score === null ? "Тренировка завершена" : `Тренировка: ${Math.round(r.result!.score)}/100`,
      });
    });

  // Exams: +50 once per passed exam.
  const passed = new Set<string>();
  s.attempts
    .filter((a) => a.personId === personId && a.status === "passed" && a.submittedAt)
    .sort((a, b) => (a.submittedAt ?? "").localeCompare(b.submittedAt ?? ""))
    .forEach((a) => {
      if (passed.has(a.examId)) return;
      passed.add(a.examId);
      raw.push({ id: `xp-e-${a.id}`, at: a.submittedAt!, delta: 50, category: "exam", title: examById[a.examId].title, detail: `Экзамен сдан: ${Math.round(a.score ?? 0)}/100` });
    });

  raw.sort((a, b) => a.at.localeCompare(b.at));
  let running = 0;
  const breakdown = { lessons: 0, simulations: 0, exams: 0 };
  const history: ActivityEvent[] = raw.map((ev) => {
    running += ev.delta;
    breakdown[ev.category === "lesson" ? "lessons" : ev.category === "simulation" ? "simulations" : "exams"] += ev.delta;
    return { ...ev, after: running };
  });

  const cutoff = new Date(new Date(DEMO_TODAY + "T00:00:00").getTime() - 30 * 86400000).toISOString().slice(0, 10);
  const delta30d = history.filter((h) => h.at.slice(0, 10) > cutoff).reduce((sum, h) => sum + h.delta, 0);
  return { xp: running, delta30d, breakdown, history };
}

/** Readiness for a chosen target role: which of its required skills already have evidence. */
export function roleReadiness(states: SkillState[], roleProfileId: string) {
  const role = roleProfiles.find((r) => r.id === roleProfileId);
  const byId = Object.fromEntries(states.map((x) => [x.skillId, x]));
  const rows = (role?.requiredSkillIds ?? []).map((k) => ({ skillId: k, state: byId[k] }));
  return {
    role,
    rows,
    confirmed: rows.filter((r) => r.state?.status === "confirmed").length,
    total: rows.length,
    gaps: rows.filter((r) => r.state?.status !== "confirmed"),
  };
}

/** Deterministic certificate code (same function as on the certificate page). */
export function credentialCode(attemptId: string): string {
  let h = 2166136261;
  for (const c of attemptId) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  return `GA-${h.toString(36).toUpperCase().padStart(7, "0").slice(0, 7)}`;
}

/** The current employee as seen by an employer, when they made the profile visible. */
export function learnerAsTalentCandidate(s: DataState): TalentCandidate {
  const prof = s.profile;
  const { axes } = competencyHexagon(s, LEARNER_ID);
  const states = skillStates(s, LEARNER_ID);
  const passedAttempts = s.attempts
    .filter((a) => a.personId === LEARNER_ID && a.status === "passed")
    .sort((a, b) => (b.submittedAt ?? "").localeCompare(a.submittedAt ?? ""));
  const certificates: TalentCertificate[] = passedAttempts.map((a) => {
    const ex = examById[a.examId];
    const prog = ex.programId ? programById[ex.programId] : undefined;
    return {
      id: `learner-cert-${a.id}`,
      attemptId: a.id,
      title: prog?.title ?? ex.title,
      issuer: "Guestra Academy",
      date: a.submittedAt ?? DEMO_TODAY,
      score: Math.round(a.score ?? 0),
      code: credentialCode(a.id),
      skillIds: Object.entries(a.skillScores)
        .filter(([k, v]) => v >= (skillById[k]?.target ?? 80))
        .map(([k]) => k),
    };
  });
  const skillEvidence: TalentCandidate["skillEvidence"] = {};
  states.forEach((x) => {
    if (x.status === "confirmed") skillEvidence[x.skillId] = "confirmed";
    else if (x.practiceScore !== null || x.score !== null) skillEvidence[x.skillId] = "practice";
  });
  const initials = prof.fullName
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return {
    id: "cand-learner",
    name: prof.fullName,
    initials: initials || "АМ",
    headline: prof.headline,
    roleTitle: prof.desiredRole || "Администратор Front Office",
    departmentId: "fo",
    city: prof.city,
    availability: prof.availability,
    relocationReady: prof.relocationReady,
    shiftPreference: prof.shiftPreference,
    yearsExperience: prof.yearsExperience,
    expectedSalary: prof.expectedSalary,
    languages: prof.languages,
    bio: prof.bio,
    specializations: prof.specializations,
    experience: prof.experience,
    education: prof.education,
    axes,
    skillEvidence,
    certificates,
    stats: {
      lessons: Object.values(s.progress[LEARNER_ID] ?? {}).filter((p) => p.status === "completed").length,
      simulations: s.runs.filter((r) => r.personId === LEARNER_ID && r.finishedAt && r.mode === "practice").length,
      examsPassed: passedAttempts.length,
      verifiedSkills: states.filter((x) => x.status === "confirmed").length,
    },
    phone: prof.phone,
    email: prof.email,
    telegram: prof.telegram,
    isCurrentLearner: true,
    talent: prof.talent,
    endorsements: prof.endorsements,
  };
}
