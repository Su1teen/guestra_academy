import type {
  Assignment,
  CriterionResult,
  DemoEvent,
  ExamAttempt,
  LessonProgress,
  SimulationRun,
} from "@/domain/types";
import { evaluateS01, initialS01, replyS01 } from "@/engine/roleplayS01";
import { programs } from "./programs";
import { MANAGER_ID } from "./org";

/**
 * Initial records (PRD §12.2). Target shape: 20 mandatory assignments — 12 completed,
 * 5 in progress, 3 not started, 2 of the 8 incomplete overdue; 10 reviewed exam attempts —
 * 8 passed, 2 failed. Every metric in the app is DERIVED from these records; nothing is hardcoded.
 */

export const SEED_VERSION = 6;

type Target = "completed" | "in_progress" | "not_started";
const plan: Array<[string, string, Target, string, string]> = [
  // person, program, target state, assignedAt, dueDate
  ["p01", "P-RES", "completed", "2026-10-01", "2026-11-15"],
  ["p01", "P-GX", "in_progress", "2026-11-25", "2026-12-18"],
  ["p02", "P-RES", "completed", "2026-09-15", "2026-10-31"],
  ["p02", "P-GX", "not_started", "2026-11-10", "2026-12-05"],
  ["p03", "P-FB", "completed", "2026-10-01", "2026-11-10"],
  ["p04", "P-HK", "completed", "2026-10-20", "2026-11-30"],
  ["p05", "P-OPS", "completed", "2026-09-01", "2026-10-15"],
  ["p05", "P-GX", "completed", "2026-09-01", "2026-10-15"],
  ["p06", "P-GX", "completed", "2026-10-15", "2026-11-25"],
  ["p06", "P-RES", "in_progress", "2026-11-20", "2026-12-12"],
  ["p07", "P-RES", "completed", "2026-10-25", "2026-11-28"],
  ["p08", "P-FB", "in_progress", "2026-10-12", "2026-12-02"],
  ["p09", "P-HK", "completed", "2026-09-01", "2026-10-01"],
  ["p10", "P-GX", "in_progress", "2026-11-24", "2026-12-20"],
  ["p10", "P-RES", "not_started", "2026-11-24", "2026-12-27"],
  ["p11", "P-FB", "completed", "2026-09-20", "2026-10-20"],
  ["p12", "P-OPS", "in_progress", "2026-11-15", "2026-12-16"],
  ["p12", "P-HK", "completed", "2026-10-01", "2026-11-10"],
  ["p09", "P-OPS", "completed", "2026-09-01", "2026-11-01"],
  ["p03", "P-GX", "not_started", "2026-11-28", "2026-12-23"],
];

const addDays = (iso: string, days: number) => {
  const d = new Date(iso + "T10:00:00");
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
};

function practiceResult(levels: Record<string, 0 | 1 | 2 | 3 | 4>): SimulationRun["result"] {
  const criteria: CriterionResult[] = Object.entries(levels).map(([skillId, level]) => ({
    id: `c-${skillId}`,
    label: `Критерий по ${skillId}`,
    weight: Math.round(100 / Object.keys(levels).length),
    level,
    evidence: [],
    note: "Запись из демонстрационного seed",
    skillIds: [skillId],
  }));
  const score = Math.round((criteria.reduce((s, c) => s + (c.level ?? 0), 0) / (criteria.length * 4)) * 1000) / 10;
  return { criteria, score, critical: [], strengths: [], gaps: [], heuristic: true };
}

const practiceLevels: Record<string, Record<string, 0 | 1 | 2 | 3 | 4>> = {
  S01: { K01: 3, K02: 3, K12: 3 },
  S02: { K03: 4, K04: 3, K05: 3 },
  S03: { K06: 3, K07: 3 },
  S04: { K08: 3, K09: 3 },
  S05: { K03: 4, K04: 3 },
  S06: { K10: 3, K11: 3, K12: 3 },
};

function replayS01(id: string, personId: string, at: string, lines: string[]): SimulationRun {
  let st = initialS01();
  const messages: SimulationRun["messages"] = [];
  lines.forEach((text, i) => {
    const r = replyS01(st, text);
    st = r.state;
    messages.push({ id: `${id}-l${i}`, from: "learner", text, at: i, intents: r.intents });
    messages.push({ id: `${id}-g${i}`, from: "guest", text: r.reply, at: i });
  });
  return {
    id, personId, simulationId: "S01", mode: "exam", attemptId: "at-11", startedAt: at, finishedAt: at, messages, state: st.stage, hintsUsed: 0, manualSteps: 0,
    payload: { seeded: true }, result: evaluateS01(messages, st),
  } as SimulationRun;
}

export function buildSeed() {
  const assignments: Assignment[] = [];
  const progress: Record<string, Record<string, LessonProgress>> = {};
  const runs: SimulationRun[] = [];
  const events: DemoEvent[] = [];
  let eventN = 0;
  const ev = (e: Omit<DemoEvent, "id" | "demo">) => events.push({ ...e, id: `ev-seed-${++eventN}`, demo: true });

  const setLesson = (personId: string, lessonId: string, p: LessonProgress) => {
    progress[personId] ??= {};
    const existing = progress[personId][lessonId];
    if (existing?.status === "completed") return;
    progress[personId][lessonId] = p;
  };

  plan.forEach(([personId, programId, target, assignedAt, dueDate], i) => {
    assignments.push({ id: `as-${i + 1}`, personId, programId, dueDate, mandatory: true, assignedAt, assignedBy: MANAGER_ID });
    ev({ type: "assignment.created", subjectId: personId, objectId: programId, at: assignedAt + "T09:00:00", actor: MANAGER_ID });
    const program = programs.find((p) => p.id === programId)!;
    if (target === "completed") {
      program.lessonIds.forEach((lessonId, k) => {
        const at = addDays(assignedAt, 2 + k * 3);
        setLesson(personId, lessonId, { status: "completed", startedAt: at, completedAt: at });
        ev({ type: "lesson.completed", subjectId: personId, objectId: lessonId, at: at + "T11:00:00", actor: personId });
      });
      program.practiceIds.forEach((simId, k) => {
        const at = addDays(assignedAt, 12 + k * 2);
        runs.push({
          id: `run-seed-${personId}-${simId}`,
          personId,
          simulationId: simId,
          mode: "practice",
          startedAt: at + "T12:00:00",
          finishedAt: at + "T12:10:00",
          messages: [],
          state: "close",
          hintsUsed: 0,
          manualSteps: 0,
          payload: { seeded: true },
          result: practiceResult(practiceLevels[simId] ?? {}),
        });
        ev({ type: "simulation.finished", subjectId: personId, objectId: simId, at: at + "T12:10:00", actor: personId });
      });
    } else if (target === "in_progress") {
      const first = program.lessonIds[0];
      const at = addDays(assignedAt, 2);
      setLesson(personId, first, { status: "completed", startedAt: at, completedAt: at });
      ev({ type: "lesson.completed", subjectId: personId, objectId: first, at: at + "T11:00:00", actor: personId });
    }
  });

  // Learner persona Алия: L06 completed (above), L07 opened but not finished; voluntary S06 practice.
  setLesson("p01", "L07", { status: "in_progress", startedAt: "2026-12-08" });
  runs.push({
    id: "run-seed-p01-S06",
    personId: "p01",
    simulationId: "S06",
    mode: "practice",
    startedAt: "2026-11-30T15:00:00",
    finishedAt: "2026-11-30T15:12:00",
    messages: [],
    state: "close",
    hintsUsed: 1,
    manualSteps: 0,
    payload: { seeded: true },
    result: practiceResult({ K10: 3, K11: 3 }),
  });

  const attempt = (
    id: string,
    personId: string,
    examId: string,
    date: string,
    partScores: Record<string, number | null>,
    score: number | null,
    status: ExamAttempt["status"],
    skillScores: Record<string, number>,
  ): ExamAttempt => ({
    id,
    personId,
    examId,
    examVersion: "1.0",
    startedAt: date + "T10:00:00",
    submittedAt: date + "T10:20:00",
    answers: {},
    partRunIds: {},
    partScores,
    skillScores,
    score,
    critical: [],
    status,
    seeded: true,
    review:
      status === "passed" || status === "failed"
        ? { reviewerId: MANAGER_ID, comment: "", decision: "accepted", at: date + "T18:00:00" }
        : undefined,
  });

  // The pending attempt carries a real transcript, replayed through the same deterministic S01 engine.
  const pendingRun = replayS01("run-seed-p10-E03", "p10", "2026-12-08T10:12:00", [
    "Добрый день, Ольга. Извините, что так получилось. Подскажите номер брони?",
    "Спасибо, проверяю бронирование.",
    "Вижу, вид на озеро действительно оплачен. Уточняю, какие номера с видом на озеро освобождаются сегодня.",
  ]);

  const attempts: ExamAttempt[] = [
    attempt("at-01", "p01", "E02", "2026-11-12", { theory: 75, practice: 93 }, 86, "passed", { K03: 88, K04: 95, K05: 76, K12: 78 }),
    attempt("at-02", "p02", "E02", "2026-10-20", { theory: 100, practice: 85 }, 91, "passed", { K03: 92, K04: 90, K05: 88, K12: 86 }),
    attempt("at-03", "p03", "E01", "2026-11-03", { theory: 80, practice: 88 }, 84, "passed", { K06: 86, K07: 82 }),
    attempt("at-04", "p04", "E04", "2026-11-27", { theory: 75, practice: 70 }, 72, "failed", { K08: 72, K09: 70 }),
    attempt("at-05", "p05", "E05", "2026-10-08", { theory: 90, roleplay: 80, crm: 90, handover: 75 }, 84, "passed", { K01: 80, K03: 90, K04: 90, K10: 75, K11: 78, K12: 82 }),
    attempt("at-06", "p06", "E03", "2026-11-18", { theory: 75, practice: 87 }, 82, "passed", { K01: 88, K02: 84, K05: 78, K12: 80 }),
    attempt("at-07", "p07", "E02", "2026-11-25", { theory: 50, practice: 80 }, 68, "failed", { K03: 70, K04: 66, K05: 62, K12: 72 }),
    attempt("at-08", "p09", "E04", "2026-09-30", { theory: 100, practice: 88 }, 93, "passed", { K08: 95, K09: 91 }),
    attempt("at-09", "p11", "E01", "2026-10-14", { theory: 80, practice: 93 }, 88, "passed", { K06: 90, K07: 85 }),
    attempt("at-10", "p12", "E04", "2026-11-06", { theory: 75, practice: 92 }, 85, "passed", { K08: 84, K09: 86 }),
    // Not reviewed yet → in the mentor review queue, excluded from pass rate.
    {
      ...attempt("at-11", "p10", "E03", "2026-12-08", { theory: 100, practice: null }, null, "pending_review", {}),
      partRunIds: { practice: pendingRun.id },
      pendingReason: "Критерий «Завершение и follow-up»: диалог закончился до решения, оценить его по репликам нельзя — нужна проверка наставником.",
    },
  ];
  runs.push(pendingRun);
  attempts.forEach((a) => {
    ev({ type: "exam.submitted", subjectId: a.personId, objectId: a.examId, at: a.submittedAt!, actor: a.personId });
    if (a.review) ev({ type: "exam.reviewed", subjectId: a.personId, objectId: a.examId, at: a.review.at, actor: MANAGER_ID });
  });

  events.sort((a, b) => a.at.localeCompare(b.at));
  return { assignments, progress, runs, attempts, events };
}
