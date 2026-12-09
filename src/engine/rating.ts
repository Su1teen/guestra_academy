import type { DataState } from "@/store/store";
import type { HexAxis, RatingEvent, RatingSummary, TalentCandidate, TalentCertificate } from "@/domain/types";
import { LEARNER_ID, people } from "@/data/org";
import { examById } from "@/data/exams";
import { skillById } from "@/data/skills";
import { activeAssignments, assignmentState, programById, simulationById, skillStates } from "./derive";

/**
 * Deterministic competency hexagon (6 axes) + transparent rating system (0–1000).
 * Every number is derived from actual lessons, simulations, exams, and assignments —
 * never randomly generated.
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

export function ratingLevel(score: number): string {
  if (score >= 900) return "Эксперт сервиса";
  if (score >= 800) return "Senior Ready";
  if (score >= 680) return "Уверенный профи";
  if (score >= 550) return "Специалист";
  return "Стажёр";
}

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
    const score = vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : 35; // baseline floor for unassessed axis so hexagon stays legible
    return {
      id: spec.id,
      label: spec.label,
      score,
      target: spec.target,
      skillIds: spec.skillIds,
      detail: vals.length ? spec.detail : `${spec.detail} · пока нет проверенных попыток`,
    };
  });

  const gaps = [...axes].filter((a) => a.score < a.target).sort((a, b) => a.score - b.score);
  const planText =
    gaps.length === 0
      ? "Все 6 осей выше целевого стандарта. Можно переходить к комплексной аттестации и роли наставника."
      : `Дополнительные тренировки по ${gaps
          .slice(0, 2)
          .map((g) => AXIS_SPEC.find((x) => x.id === g.id)!.planHint)
          .join(" и ")}.`;

  return { axes, planText };
}

export function ratingSummary(s: DataState, personId: string): RatingSummary {
  const person = people.find((p) => p.id === personId);
  const raw: Array<Omit<RatingEvent, "after">> = [];

  // 1. Lessons completed (+10 each)
  const prog = s.progress[personId] ?? {};
  Object.entries(prog).forEach(([lessonId, lp]) => {
    if (lp.status === "completed" && lp.completedAt) {
      const lesson = s.lessons.find((l) => l.id === lessonId);
      raw.push({
        id: `rt-l-${lessonId}`,
        at: lp.completedAt,
        delta: 10,
        category: "lesson",
        title: `Изучен урок «${lesson?.title ?? lessonId}»`,
        detail: lp.manual ? "Просмотрен видеоматериал (+10)" : "Завершено чтение материала (+10)",
      });
    }
  });

  // 2. Practice simulations finished
  s.runs
    .filter((r) => r.personId === personId && r.mode === "practice" && r.finishedAt && r.result)
    .forEach((r) => {
      const sim = simulationById[r.simulationId];
      const res = r.result!;
      let delta = 0;
      let detail = "";
      if (res.critical.length > 0) {
        delta = -18;
        detail = `Критическое нарушение в практике: ${res.critical[0]}`;
      } else if (res.score === null) {
        delta = 4;
        detail = "Попытка завершена, часть критериев требует разбора (+4)";
      } else if (res.score >= 90) {
        delta = 24;
        detail = `Отличный результат тренировки: ${Math.round(res.score)}/100`;
      } else if (res.score >= 80) {
        delta = 16;
        detail = `Уверенное прохождение тренировки: ${Math.round(res.score)}/100`;
      } else if (res.score >= 60) {
        delta = 8;
        detail = `Базовый результат тренировки: ${Math.round(res.score)}/100`;
      } else {
        delta = -8;
        detail = `Ниже порога тренировки (${Math.round(res.score)}/100) — требуется повтор`;
      }
      raw.push({
        id: `rt-s-${r.id}`,
        at: r.finishedAt!,
        delta,
        category: delta < 0 ? "penalty" : "simulation",
        title: `Тренажёр ${r.simulationId}: ${sim?.title ?? r.simulationId}`,
        detail,
      });
    });

  // 3. Exam attempts (passed / failed)
  s.attempts
    .filter((a) => a.personId === personId && (a.status === "passed" || a.status === "failed") && a.submittedAt)
    .forEach((a) => {
      const ex = examById[a.examId];
      let delta = 0;
      let detail = "";
      if (a.status === "passed") {
        delta = (a.score ?? 0) >= 90 ? 65 : 48;
        detail = `Экзамен сдан на ${Math.round(a.score ?? 0)}/100 · подтверждены навыки T2`;
      } else if (a.critical.length > 0) {
        delta = -35;
        detail = `Не сдан: критическое нарушение (${a.critical[0]})`;
      } else {
        delta = -20;
        detail = `Не сдан (${a.score !== null ? `${Math.round(a.score)}/100` : "нет балла"}) при проходном ${ex.passScore}`;
      }
      raw.push({
        id: `rt-e-${a.id}`,
        at: a.submittedAt!,
        delta,
        category: delta < 0 ? "penalty" : "exam",
        title: `Экзамен ${a.examId} «${ex.title}»`,
        detail,
      });
    });

  // 4. Overdue active mandatory assignments (-15 each)
  activeAssignments(s, personId)
    .map((a) => assignmentState(s, a))
    .filter((st) => st.overdue && st.assignment.mandatory)
    .forEach((st) => {
      raw.push({
        id: `rt-od-${st.assignment.id}`,
        at: st.assignment.dueDate + "T23:59:00",
        delta: -15,
        category: "penalty",
        title: `Просрочка по программе «${st.program.title}»`,
        detail: `Срок истёк ${st.assignment.dueDate} — закройте программу, чтобы вернуть баллы`,
      });
    });

  raw.sort((a, b) => a.at.localeCompare(b.at));

  const BASE = 500;
  let running = BASE;
  const breakdown = { base: BASE, exams: 0, simulations: 0, lessons: 0, penalties: 0 };
  const history: RatingEvent[] = [
    {
      id: `rt-base-${personId}`,
      at: person?.joinedAt ?? "2026-09-01",
      delta: 0,
      after: BASE,
      category: "base",
      title: "Стартовый рейтинг",
      detail: "Базовая точка профиля при подключении к Guestra Academy",
    },
  ];

  raw.forEach((ev) => {
    running = Math.max(100, Math.min(1000, running + ev.delta));
    if (ev.category === "exam") breakdown.exams += ev.delta;
    else if (ev.category === "simulation") breakdown.simulations += ev.delta;
    else if (ev.category === "lesson") breakdown.lessons += ev.delta;
    else if (ev.category === "penalty") breakdown.penalties += ev.delta;
    history.push({ ...ev, after: running });
  });

  // 30d delta relative to DEMO_TODAY (2026-12-09 -> cutoff 2026-11-09)
  const cutoff = "2026-11-09";
  const delta30d = history
    .filter((h) => h.category !== "base" && h.at.slice(0, 10) >= cutoff)
    .reduce((sum, h) => sum + h.delta, 0);

  return {
    score: running,
    maxScore: 1000,
    level: ratingLevel(running),
    delta30d,
    breakdown,
    history,
  };
}

/** Deterministic demo sample code matching CredentialPages.tsx */
export function sampleCredentialCode(attemptId: string): string {
  let h = 2166136261;
  for (const c of attemptId) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  return `GA-DEMO-${h.toString(36).toUpperCase().padStart(7, "0").slice(0, 7)}`;
}

/** Build a live TalentCandidate representation of the current learner when visibleInTalent is enabled. */
export function learnerAsTalentCandidate(s: DataState): TalentCandidate {
  const prof = s.profile;
  const { axes } = competencyHexagon(s, LEARNER_ID);
  const rt = ratingSummary(s, LEARNER_ID);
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
      date: a.submittedAt ?? "2026-12-09",
      score: Math.round(a.score ?? 0),
      code: sampleCredentialCode(a.id),
      skills: Object.entries(a.skillScores)
        .filter(([, v]) => v >= 80)
        .map(([k]) => skillById[k]?.name ?? k),
    };
  });

  const lessonsDone = Object.values(s.progress[LEARNER_ID] ?? {}).filter((p) => p.status === "completed").length;
  const simsDone = s.runs.filter((r) => r.personId === LEARNER_ID && r.finishedAt && r.mode === "practice").length;
  const verifiedSkills = skillStates(s, LEARNER_ID).filter((x) => x.status === "confirmed").length;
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
    avatarTone: "emerald",
    headline: prof.headline,
    roleTitle: prof.desiredRole || "Front Office Specialist",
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
    rating: rt.score,
    ratingDelta30d: rt.delta30d,
    levelLabel: rt.level,
    axes,
    ratingHistory: rt.history,
    certificates,
    stats: {
      lessons: lessonsDone,
      simulations: simsDone,
      examsPassed: passedAttempts.length,
      verifiedSkills,
    },
    phone: prof.phone,
    email: prof.email,
    telegram: prof.telegram,
    isCurrentLearner: true,
  };
}
