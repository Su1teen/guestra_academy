import { create } from "zustand";
import { createJSONStorage, persist, type StateStorage } from "zustand/middleware";
import type {
  Application,
  ApplicationStage,
  Assignment,
  CriterionLevel,
  DemoEvent,
  DemoRole,
  ExamAttempt,
  LearnerProfile,
  Lesson,
  LessonProgress,
  Person,
  FindingCause,
  QualityFinding,
  TalentMessage,
  Endorsement,
  TalentAction,
  Vacancy,
  RubricResult,
  SimulationRun,
  SopAck,
  SopDocument,
} from "@/domain/types";
import { CREATOR_ID, DEMO_TODAY, LEARNER_ID, MANAGER_ID, people as seedPeople } from "@/data/org";
import { lessons as seedLessons } from "@/data/lessons";
import { buildSeed, SEED_VERSION } from "@/data/seed";
import { defaultLearnerProfile } from "@/data/talent";
import { seedSops } from "@/data/sops";
import { examById } from "@/data/exams";
import { computeAttempt } from "@/engine/exam";
import { addRecall, addTry, emptyDrill, emptyLog, type AdaptLog } from "@/engine/adaptation";
import { drillById } from "@/data/adaptation";
import { seedAdaptation } from "@/data/adaptationSeed";
import { rubricScore } from "@/engine/rubric";
import { seedAcks, seedApplications, seedMessages, seedVacancies } from "@/data/hiring";
import { seedFindings } from "@/data/quality";
import { talentSeed } from "@/data/talent";

/** Single source of truth for progress and results (PRD §12.1–12.2). */

export interface DataState {
  seedVersion: number;
  role: DemoRole;
  people: Person[];
  lessons: Lesson[];
  assignments: Assignment[];
  progress: Record<string, Record<string, LessonProgress>>;
  runs: SimulationRun[];
  attempts: ExamAttempt[];
  events: DemoEvent[];
  profile: LearnerProfile;
  shortlist: string[];
  sops: SopDocument[];
  acks: SopAck[];
  applications: Application[];
  findings: QualityFinding[];
  vacancies: Vacancy[];
  messages: TalentMessage[];
  /** Адаптация по людям: ответы, вопросы, разборы и отметки наставника. */
  adaptation: Record<string, AdaptLog>;
  counter: number;
}

export type MentorLevels = Record<string, Record<string, CriterionLevel>>; // runId → criterionId → level

export interface Actions {
  setRole: (role: DemoRole) => void;
  resetDemo: () => void;
  openLesson: (lessonId: string) => void;
  completeLesson: (lessonId: string, manual?: boolean) => void;
  answerDrill: (drillId: string, turnId: string, text: string, recall?: boolean) => void;
  restartDrill: (drillId: string) => void;
  askQuestion: (text: string) => void;
  resolveQuestion: (id: string, state: "helped" | "sent") => void;
  replyQuestion: (personId: string, id: string, reply: string) => void;
  sendNote: (stepId: string, text: string) => void;
  replyNote: (personId: string, stepId: string, reply: string) => void;
  signStep: (personId: string, stepId: string, note: string) => void;
  startRun: (simulationId: string, mode: "practice" | "exam", init: Partial<SimulationRun>, attemptId?: string) => string;
  updateRun: (runId: string, patch: Partial<SimulationRun>) => void;
  finishRun: (runId: string, result: RubricResult) => void;
  discardRun: (runId: string) => void;
  startAttempt: (examId: string) => string;
  setAnswer: (attemptId: string, questionId: string, optionIds: string[]) => void;
  linkRun: (attemptId: string, partId: string, runId: string) => void;
  submitAttempt: (attemptId: string) => void;
  discardAttempt: (attemptId: string) => void;
  reviewAttempt: (attemptId: string, decision: "accepted" | "returned", comment: string, levels?: MentorLevels) => void;
  assign: (input: { personIds: string[]; programId: string; dueDate: string; mandatory: boolean }) => { created: number; skipped: string[] };
  unassign: (assignmentId: string) => void;
  addPerson: (p: Omit<Person, "id" | "joinedAt" | "status" | "demoAdded">, programIds?: string[]) => string;
  changeRoleProfile: (personId: string, roleProfileId: string, programIds?: string[]) => void;
  saveLesson: (lesson: Lesson) => void;
  setLessonStatus: (lessonId: string, status: Lesson["status"]) => void;
  updateProfile: (patch: Partial<LearnerProfile>) => void;
  toggleShortlist: (candidateId: string) => void;
  addSop: (sop: Omit<SopDocument, "id" | "updatedAt">) => string;
  updateSop: (id: string, patch: Partial<SopDocument>) => void;
  approveSop: (id: string, input: { requiresAck: boolean; ackDueDate?: string }) => void;
  archiveSop: (id: string) => void;
  deleteSop: (id: string) => void;
  acknowledgeSop: (sopId: string) => void;
  applyToVacancy: (vacancyId: string) => string;
  inviteToVacancy: (vacancyId: string, candidateId: string) => string;
  moveApplication: (id: string, stage: ApplicationStage, patch?: Partial<Application>) => void;
  hireApplication: (id: string, programIds: string[]) => string | null;
  /** Работодатель открыл отклик: кандидат увидит «Просмотрен». */
  viewApplication: (id: string) => void;
  /** Решение работодателя. Ведёт к взаимному интересу, если кандидат откликнулся сам; текст уходит кандидату. */
  decideApplication: (id: string, stage: Exclude<ApplicationStage, "new" | "hired">, input?: { text?: string; interview?: Application["interview"]; offer?: Application["offer"]; trainingProgramIds?: string[] }) => { matched: boolean };
  /** Кандидат выбрал время («2026-12-11T15:00»), либо работодатель отметил согласованное. */
  confirmInterview: (id: string, slot: string, by: "candidate" | "employer") => void;
  answerOffer: (id: string, answer: "accepted" | "declined", by: "candidate" | "employer") => void;
  setEmployerNote: (id: string, text: string) => void;
  updateVacancy: (id: string, patch: Partial<Vacancy>) => void;
  createFinding: (f: Omit<QualityFinding, "id" | "status" | "history" | "cause" | "foundAt">) => string;
  decideFinding: (id: string, input: { cause: FindingCause; ownerPersonId: string; dueDate: string; action: string; programId?: string }) => void;
  completeFindingAction: (id: string) => void;
  recheckFinding: (id: string, passed: boolean, note: string) => void;
  /** Marketplace intent of one side for (vacancy, candidate). Returns the record id and whether it became a match. */
  talentAct: (side: "candidate" | "employer", vacancyId: string, candidateId: string, action: TalentAction | "undo") => { appId: string; matched: boolean };
  /** Отклик с письмом; named — компания сразу видит имя и резюме. */
  applyWithCv: (vacancyId: string, note: string, named: boolean, portrait?: Application["portrait"], docs?: Application["docs"], prep?: string[]) => { appId: string; matched: boolean };
  revealProfile: (appId: string) => void;
  sendMessage: (appId: string, from: "candidate" | "employer", msg: Pick<TalentMessage, "kind" | "text" | "url" | "when" | "place">) => void;
  markRead: (appId: string, side: "candidate" | "employer") => void;
  closeConversation: (appId: string, by: "candidate" | "employer") => void;
  toggleWishlist: (employerId: string) => void;
  setVacancyStatus: (id: string, status: Vacancy["status"]) => void;
  createVacancy: (v: Omit<Vacancy, "id" | "openedAt" | "status">) => string;
  requestEndorsement: (e: Pick<Endorsement, "author" | "authorRole" | "org" | "orgType" | "kind">) => void;
}

/** Assignment due date two weeks after the virtual today. */
export const defaultDue = () => new Date(new Date(DEMO_TODAY + "T00:00:00").getTime() + 14 * 86400000).toISOString().slice(0, 10);

export type AppState = DataState & Actions;

/** Virtual clock: the shared fixtures are dated around 9 Dec 2026; time of day is real for ordering. */
export function nowISO() {
  const t = new Date();
  const hh = String(t.getHours()).padStart(2, "0");
  const mm = String(t.getMinutes()).padStart(2, "0");
  const ss = String(t.getSeconds()).padStart(2, "0");
  return `${DEMO_TODAY}T${hh}:${mm}:${ss}`;
}

/** The virtual clock can be earlier than fixture messages (especially in the morning).
 * Read cursors cover the entire visible thread, and newly sent messages follow its latest cursor. */
function conversationTimestamp(s: DataState, appId: string, next: boolean): string {
  const app = s.applications.find((a) => a.id === appId);
  const current = nowISO();
  const latest = [app?.readAt?.candidate ?? "", app?.readAt?.employer ?? "", ...s.messages.filter((m) => m.appId === appId).map((m) => m.at)].sort().at(-1) ?? "";
  if (current > latest) return current;
  if (!next) return latest;
  return new Date(new Date(latest.slice(0, 19) + "Z").getTime() + 1000).toISOString().slice(0, 19);
}

export function initialData(): DataState {
  const seed = buildSeed();
  return {
    seedVersion: SEED_VERSION,
    role: "learner",
    people: structuredClone(seedPeople),
    lessons: structuredClone(seedLessons),
    assignments: seed.assignments,
    progress: seed.progress,
    runs: seed.runs,
    attempts: seed.attempts,
    events: seed.events,
    profile: structuredClone(defaultLearnerProfile),
    shortlist: ["cand-01"],
    sops: structuredClone(seedSops),
    acks: structuredClone(seedAcks),
    applications: structuredClone(seedApplications),
    findings: structuredClone(seedFindings),
    vacancies: structuredClone(seedVacancies),
    messages: structuredClone(seedMessages),
    adaptation: structuredClone(seedAdaptation),
    counter: 1,
  };
}

// localStorage may be unavailable (private mode, blocked storage) → in-memory fallback + banner.
const memory = new Map<string, string>();
export let storageIsPersistent = true;
const safeStorage: StateStorage = (() => {
  try {
    const k = "__guestra_probe__";
    window.localStorage.setItem(k, "1");
    window.localStorage.removeItem(k);
    return window.localStorage;
  } catch {
    storageIsPersistent = false;
    return {
      getItem: (n) => memory.get(n) ?? null,
      setItem: (n, v) => void memory.set(n, v),
      removeItem: (n) => void memory.delete(n),
    };
  }
})();

const actorFor = (role: DemoRole) => (role === "manager" ? MANAGER_ID : role === "creator" ? CREATOR_ID : LEARNER_ID);

export const useApp = create<AppState>()(
  persist(
    (set, get) => {
      const nextId = (prefix: string) => {
        const n = get().counter;
        set({ counter: n + 1 });
        return `${prefix}-${n}-${Date.now().toString(36)}`;
      };
      const log = (e: Omit<DemoEvent, "id" | "demo" | "at" | "actor"> & { actor?: string }) =>
        set((s) => ({
          events: [...s.events, { ...e, actor: e.actor ?? actorFor(s.role), id: `ev-${s.counter}-${s.events.length}`, at: nowISO(), demo: true }],
        }));

      const patchLog = (personId: string, f: (l: AdaptLog) => AdaptLog) =>
        set((s) => ({ adaptation: { ...s.adaptation, [personId]: f(s.adaptation[personId] ?? emptyLog()) } }));

      return {
        ...initialData(),

        setRole: (role) => set({ role }),
        resetDemo: () => set({ ...initialData(), role: get().role }),

        openLesson: (lessonId) =>
          set((s) => {
            const mine = s.progress[LEARNER_ID] ?? {};
            if (mine[lessonId]) return s;
            return { progress: { ...s.progress, [LEARNER_ID]: { ...mine, [lessonId]: { status: "in_progress", startedAt: nowISO() } } } };
          }),

        completeLesson: (lessonId, manual) => {
          const mine = get().progress[LEARNER_ID] ?? {};
          if (mine[lessonId]?.status === "completed") return;
          const at = nowISO();
          set((s) => ({
            progress: {
              ...s.progress,
              [LEARNER_ID]: { ...mine, [lessonId]: { status: "completed", startedAt: mine[lessonId]?.startedAt ?? at, completedAt: at, manual } },
            },
          }));
          log({ type: "lesson.completed", subjectId: LEARNER_ID, objectId: lessonId, actor: LEARNER_ID });
        },

        answerDrill: (drillId, turnId, text, recall) =>
          patchLog(LEARNER_ID, (l) => {
            const rec = l.drills[drillId] ?? emptyDrill();
            const next = recall ? addRecall(drillById[drillId], rec, turnId, text) : addTry(drillById[drillId], rec, turnId, text, nowISO());
            return { ...l, drills: { ...l.drills, [drillId]: next } };
          }),
        // Пройти заново можно всегда; слабые места остаются, пока не закрыты ответом.
        restartDrill: (drillId) =>
          patchLog(LEARNER_ID, (l) => ({ ...l, drills: { ...l.drills, [drillId]: { ...emptyDrill(), weak: l.drills[drillId]?.weak ?? [] } } })),
        askQuestion: (text) => {
          const id = nextId("q");
          patchLog(LEARNER_ID, (l) => ({ ...l, questions: [...l.questions, { id, text, at: nowISO(), state: "open" }] }));
        },
        resolveQuestion: (id, state) => patchLog(LEARNER_ID, (l) => ({ ...l, questions: l.questions.map((q) => (q.id === id ? { ...q, state } : q)) })),
        replyQuestion: (personId, id, reply) =>
          patchLog(personId, (l) => ({ ...l, questions: l.questions.map((q) => (q.id === id ? { ...q, state: "answered", reply } : q)) })),
        sendNote: (stepId, text) => patchLog(LEARNER_ID, (l) => ({ ...l, notes: { ...l.notes, [stepId]: { text, at: nowISO() } } })),
        replyNote: (personId, stepId, reply) =>
          patchLog(personId, (l) => (l.notes[stepId] ? { ...l, notes: { ...l.notes, [stepId]: { ...l.notes[stepId], reply } } } : l)),
        signStep: (personId, stepId, note) => patchLog(personId, (l) => ({ ...l, signed: { ...l.signed, [stepId]: { at: nowISO(), note } } })),

        startRun: (simulationId, mode, init, attemptId) => {
          const id = nextId("run");
          const run: SimulationRun = {
            id,
            personId: LEARNER_ID,
            simulationId,
            mode,
            attemptId,
            startedAt: nowISO(),
            messages: [],
            state: "intro",
            hintsUsed: 0,
            manualSteps: 0,
            ...init,
          };
          set((s) => ({ runs: [...s.runs, run] }));
          return id;
        },

        updateRun: (runId, patch) => set((s) => ({ runs: s.runs.map((r) => (r.id === runId ? { ...r, ...patch } : r)) })),

        finishRun: (runId, result) => {
          set((s) => ({ runs: s.runs.map((r) => (r.id === runId ? { ...r, result, finishedAt: nowISO() } : r)) }));
          const run = get().runs.find((r) => r.id === runId);
          if (run) log({ type: "simulation.finished", subjectId: run.personId, objectId: run.simulationId, actor: run.personId });
        },

        discardRun: (runId) => set((s) => ({ runs: s.runs.filter((r) => r.id !== runId || r.finishedAt) })),

        startAttempt: (examId) => {
          const existing = get().attempts.find((a) => a.personId === LEARNER_ID && a.examId === examId && a.status === "in_progress");
          if (existing) return existing.id;
          const id = nextId("att");
          const attempt: ExamAttempt = {
            id,
            personId: LEARNER_ID,
            examId,
            examVersion: examById[examId].version,
            startedAt: nowISO(),
            answers: {},
            partRunIds: {},
            partScores: {},
            skillScores: {},
            score: null,
            critical: [],
            status: "in_progress",
          };
          set((s) => ({ attempts: [...s.attempts, attempt] }));
          return id;
        },

        setAnswer: (attemptId, questionId, optionIds) =>
          set((s) => ({
            attempts: s.attempts.map((a) =>
              a.id === attemptId && a.status === "in_progress" ? { ...a, answers: { ...a.answers, [questionId]: optionIds } } : a,
            ),
          })),

        linkRun: (attemptId, partId, runId) =>
          set((s) => ({
            attempts: s.attempts.map((a) => (a.id === attemptId ? { ...a, partRunIds: { ...a.partRunIds, [partId]: runId } } : a)),
          })),

        submitAttempt: (attemptId) => {
          const s = get();
          const a = s.attempts.find((x) => x.id === attemptId);
          if (!a || a.status !== "in_progress") return;
          const exam = examById[a.examId];
          const runs = Object.fromEntries(Object.entries(a.partRunIds).map(([partId, runId]) => [partId, s.runs.find((r) => r.id === runId)]));
          const c = computeAttempt(exam, a.answers, runs);
          set((st) => ({
            attempts: st.attempts.map((x) =>
              x.id === attemptId
                ? {
                    ...x,
                    submittedAt: nowISO(),
                    partScores: c.partScores,
                    skillScores: c.skillScores,
                    score: c.score,
                    critical: c.critical,
                    status: c.status,
                    pendingReason: c.pendingReason,
                  }
                : x,
            ),
          }));
          log({ type: "exam.submitted", subjectId: LEARNER_ID, objectId: a.examId, actor: LEARNER_ID });
          if (c.status === "passed" || c.status === "failed")
            log({ type: "skill.evidence.added", subjectId: LEARNER_ID, objectId: a.examId, actor: LEARNER_ID });
        },

        discardAttempt: (attemptId) =>
          set((s) => ({ attempts: s.attempts.filter((a) => a.id !== attemptId || a.status !== "in_progress") })),

        reviewAttempt: (attemptId, decision, comment, levels) => {
          const st = get();
          const a = st.attempts.find((x) => x.id === attemptId);
          if (!a) return;
          const exam = examById[a.examId];
          const review = { reviewerId: MANAGER_ID, comment, decision, at: nowISO() };
          if (decision === "returned") {
            set((s) => ({ attempts: s.attempts.map((x) => (x.id === attemptId ? { ...x, status: "returned", review } : x)) }));
          } else {
            // The mentor rates only the criteria the scenario engine could not determine;
            // the attempt is then recomputed by the same exam engine. Primary answers are untouched.
            const runs = st.runs.map((r) => {
              const lv = levels?.[r.id];
              if (!lv || !r.result) return r;
              const criteria = r.result.criteria.map((c) => (c.level === null && lv[c.id] !== undefined ? { ...c, level: lv[c.id], assessedBy: "mentor" as const } : c));
              return { ...r, result: { ...r.result, criteria, score: rubricScore(criteria) } };
            });
            const partRuns = Object.fromEntries(Object.entries(a.partRunIds).map(([pid, rid]) => [pid, runs.find((r) => r.id === rid)]));
            const c = computeAttempt(exam, a.answers, partRuns);
            set((s) => ({
              runs,
              attempts: s.attempts.map((x) =>
                x.id === attemptId
                  ? { ...x, partScores: c.partScores, skillScores: c.skillScores, score: c.score, critical: c.critical, status: c.status, pendingReason: c.pendingReason, review }
                  : x,
              ),
            }));
          }
          log({ type: "exam.reviewed", subjectId: a.personId, objectId: a.examId, actor: MANAGER_ID });
        },

        assign: ({ personIds, programId, dueDate, mandatory }) => {
          const s = get();
          const skipped: string[] = [];
          const created: Assignment[] = [];
          personIds.forEach((pid) => {
            if (s.assignments.some((a) => a.personId === pid && a.programId === programId && !a.removed)) {
              skipped.push(pid);
              return;
            }
            created.push({ id: `as-${s.counter}-${pid}-${programId}`, personId: pid, programId, dueDate, mandatory, assignedAt: DEMO_TODAY, assignedBy: MANAGER_ID });
          });
          set((st) => ({ assignments: [...st.assignments, ...created], counter: st.counter + 1 }));
          created.forEach((a) => log({ type: "assignment.created", subjectId: a.personId, objectId: programId, actor: MANAGER_ID }));
          return { created: created.length, skipped };
        },

        unassign: (assignmentId) => {
          const a = get().assignments.find((x) => x.id === assignmentId);
          set((s) => ({ assignments: s.assignments.map((x) => (x.id === assignmentId ? { ...x, removed: true } : x)) }));
          if (a) log({ type: "assignment.removed", subjectId: a.personId, objectId: a.programId, actor: MANAGER_ID });
        },

        addPerson: (p, programIds) => {
          const id = nextId("p");
          set((s) => ({ people: [...s.people, { ...p, id, joinedAt: DEMO_TODAY, status: "onboarding", demoAdded: true }] }));
          programIds?.forEach((programId) => get().assign({ personIds: [id], programId, dueDate: defaultDue(), mandatory: true }));
          return id;
        },

        changeRoleProfile: (personId, roleProfileId, programIds) => {
          set((s) => ({ people: s.people.map((p) => (p.id === personId ? { ...p, roleProfileId } : p)) }));
          programIds?.forEach((programId) => get().assign({ personIds: [personId], programId, dueDate: defaultDue(), mandatory: true }));
        },

        saveLesson: (lesson) =>
          set((s) => {
            const exists = s.lessons.some((l) => l.id === lesson.id);
            const next = { ...lesson, updatedAt: nowISO() };
            return { lessons: exists ? s.lessons.map((l) => (l.id === lesson.id ? next : l)) : [...s.lessons, next] };
          }),

        setLessonStatus: (lessonId, status) => {
          set((s) => ({ lessons: s.lessons.map((l) => (l.id === lessonId ? { ...l, status, updatedAt: nowISO() } : l)) }));
          if (status === "published") log({ type: "content.published", subjectId: CREATOR_ID, objectId: lessonId, actor: CREATOR_ID });
          if (status === "archived") log({ type: "content.archived", subjectId: CREATOR_ID, objectId: lessonId, actor: CREATOR_ID });
        },

        updateProfile: (patch) =>
          set((s) => ({ profile: { ...s.profile, ...patch } })),

        toggleShortlist: (candidateId) =>
          set((s) => ({
            shortlist: s.shortlist.includes(candidateId)
              ? s.shortlist.filter((id) => id !== candidateId)
              : [...s.shortlist, candidateId],
          })),

        addSop: (sop) => {
          const id = nextId("sop");
          set((s) => ({ sops: [{ ...sop, id, updatedAt: nowISO() }, ...s.sops] }));
          return id;
        },

        updateSop: (id, patch) => set((s) => ({ sops: s.sops.map((d) => (d.id === id ? { ...d, ...patch, updatedAt: nowISO() } : d)) })),

        approveSop: (id, { requiresAck, ackDueDate }) => {
          set((s) => ({
            // A newly approved version replaces the previous approved version of the same document.
            sops: s.sops.map((d) => {
              const target = s.sops.find((x) => x.id === id);
              if (d.id === id) return { ...d, status: "approved" as const, requiresAck, ackDueDate: requiresAck ? ackDueDate : undefined, effectiveFrom: DEMO_TODAY, updatedAt: nowISO() };
              if (target && d.code === target.code && d.status === "approved") return { ...d, status: "archived" as const };
              return d;
            }),
          }));
          log({ type: "sop.approved", subjectId: id, objectId: id });
        },

        archiveSop: (id) => set((s) => ({ sops: s.sops.map((d) => (d.id === id ? { ...d, status: "archived", updatedAt: nowISO() } : d)) })),

        deleteSop: (id) => set((s) => ({ sops: s.sops.filter((x) => x.id !== id || x.status !== "draft") })),

        acknowledgeSop: (sopId) => {
          const d = get().sops.find((x) => x.id === sopId);
          if (!d) return;
          set((s) => ({ acks: [...s.acks.filter((a) => !(a.sopId === sopId && a.personId === LEARNER_ID && a.version === d.version)), { sopId, version: d.version, personId: LEARNER_ID, at: nowISO() }] }));
          log({ type: "sop.acknowledged", subjectId: LEARNER_ID, objectId: sopId, actor: LEARNER_ID });
        },

        applyToVacancy: (vacancyId) => {
          // Applying inside one's own company always happens under the employee's name.
          const { appId } = get().talentAct("candidate", vacancyId, "cand-learner", "interested");
          set((s) => ({ applications: s.applications.map((a) => (a.id === appId ? { ...a, revealed: true } : a)) }));
          return appId;
        },

        inviteToVacancy: (vacancyId, candidateId) => get().talentAct("employer", vacancyId, candidateId, "interested").appId,

        talentAct: (side, vacancyId, candidateId, action) => {
          const st = get();
          const v = st.vacancies.find((x) => x.id === vacancyId);
          const at = nowISO();
          let app = st.applications.find((a) => a.vacancyId === vacancyId && a.candidateId === candidateId);
          const wasMatch = app?.candidateAction === "interested" && app?.employerAction === "interested";
          const value = action === "undo" ? undefined : action;
          if (!app) {
            if (!value) return { appId: "", matched: false };
            app = {
              id: nextId("app"),
              vacancyId,
              candidateId,
              stage: "new",
              source: side === "candidate" ? "applied" : "invited",
              createdAt: at,
              updatedAt: at,
              // Internal vacancies: the employee applies under their own name.
              revealed: v?.internal ? true : undefined,
            };
          }
          const next = { ...app, updatedAt: at } as Application;
          if (side === "candidate") Object.assign(next, { candidateAction: value, candidateAt: at });
          else Object.assign(next, { employerAction: value, employerAt: at });
          const matched = !wasMatch && next.candidateAction === "interested" && next.employerAction === "interested";
          if (matched) next.matchedAt = at;
          set((s) => ({
            applications: s.applications.some((a) => a.id === next.id) ? s.applications.map((a) => (a.id === next.id ? next : a)) : [...s.applications, next],
            messages: matched
              ? [
                  ...s.messages,
                  {
                    id: `msg-${s.counter}-${s.messages.length}`,
                    appId: next.id,
                    from: "system" as const,
                    kind: "text" as const,
                    text: next.revealed ? "Взаимный интерес: можно общаться." : "Взаимный интерес: можно общаться. Профиль кандидата остаётся анонимным, пока он сам его не откроет.",
                    at,
                  },
                ]
              : s.messages,
          }));
          if (value === "interested") log({ type: "talent.interest", subjectId: candidateId, objectId: vacancyId, actor: side === "candidate" ? LEARNER_ID : MANAGER_ID });
          if (matched) log({ type: "talent.match", subjectId: candidateId, objectId: vacancyId });
          return { appId: next.id, matched };
        },

        applyWithCv: (vacancyId, note, named, portrait, docs, prep) => {
          const r = get().talentAct("candidate", vacancyId, "cand-learner", "interested");
          set((s) => ({ applications: s.applications.map((a) => (a.id === r.appId ? { ...a, note: note || undefined, revealed: named || a.revealed, portrait: portrait ?? a.portrait, docs: docs?.length ? docs : a.docs, prep: prep?.length ? prep : a.prep } : a)) }));
          return r;
        },

        revealProfile: (appId) => {
          const at = nowISO();
          set((s) => ({
            applications: s.applications.map((a) => (a.id === appId ? { ...a, revealed: true, updatedAt: at } : a)),
            messages: [...s.messages, { id: `msg-${s.counter}-${s.messages.length}`, appId, from: "system", kind: "reveal", text: "Кандидат открыл профиль этой компании: имя, места работы, документы и контакты.", at }],
          }));
          log({ type: "talent.reveal", subjectId: appId, objectId: appId, actor: LEARNER_ID });
        },

        sendMessage: (appId, from, msg) => {
          const at = conversationTimestamp(get(), appId, true);
          set((s) => ({
            messages: [...s.messages, { id: `msg-${s.counter}-${s.messages.length}`, appId, from, at, ...msg }],
            applications: s.applications.map((a) => (a.id === appId ? { ...a, updatedAt: at, readAt: { ...a.readAt, [from]: at } } : a)),
          }));
          log({ type: "talent.message", subjectId: appId, objectId: msg.kind, actor: from === "candidate" ? LEARNER_ID : MANAGER_ID });
        },

        markRead: (appId, side) =>
          set((s) => ({ applications: s.applications.map((a) => (a.id === appId ? { ...a, readAt: { ...a.readAt, [side]: conversationTimestamp(s, appId, false) } } : a)) })),

        closeConversation: (appId, by) => {
          const at = nowISO();
          set((s) => ({
            applications: s.applications.map((a) => (a.id === appId ? { ...a, closedBy: by, updatedAt: at } : a)),
            messages: [
              ...s.messages,
              { id: `msg-${s.counter}-${s.messages.length}`, appId, from: "system", kind: "closed", text: by === "candidate" ? "Кандидат завершил общение." : "Работодатель завершил общение.", at },
            ],
          }));
        },

        toggleWishlist: (employerId) =>
          set((s) => {
            const w = s.profile.talent.wishlistEmployerIds;
            return { profile: { ...s.profile, talent: { ...s.profile.talent, wishlistEmployerIds: w.includes(employerId) ? w.filter((x) => x !== employerId) : [...w, employerId] } } };
          }),

        setVacancyStatus: (id, status) => set((s) => ({ vacancies: s.vacancies.map((v) => (v.id === id ? { ...v, status } : v)) })),

        createVacancy: (v) => {
          const id = nextId("vac");
          set((s) => ({ vacancies: [{ ...v, id, openedAt: DEMO_TODAY, status: "open" }, ...s.vacancies] }));
          return id;
        },

        requestEndorsement: (e) => {
          const id = nextId("end");
          set((s) => ({
            profile: { ...s.profile, endorsements: [...s.profile.endorsements, { ...e, id, text: "", date: DEMO_TODAY, verified: false, status: "requested" }] },
          }));
        },

        moveApplication: (id, stage, patch) => {
          set((s) => ({ applications: s.applications.map((a) => (a.id === id ? { ...a, ...patch, stage, updatedAt: nowISO() } : a)) }));
          log({ type: "application.moved", subjectId: id, objectId: stage, actor: MANAGER_ID });
        },

        viewApplication: (id) => {
          const a = get().applications.find((x) => x.id === id);
          if (!a || a.viewedAt || a.candidateAction !== "interested") return;
          set((s) => ({ applications: s.applications.map((x) => (x.id === id ? { ...x, viewedAt: nowISO() } : x)) }));
        },

        decideApplication: (id, stage, input = {}) => {
          const app = get().applications.find((x) => x.id === id);
          if (!app) return { matched: false };
          const wasMatched = app.candidateAction === "interested" && app.employerAction === "interested";
          let matched = false;
          if (stage !== "rejected" && !wasMatched) matched = get().talentAct("employer", app.vacancyId, app.candidateId, "interested").matched;
          const at = nowISO();
          const { text, ...rest } = input;
          set((s) => ({
            applications: s.applications.map((a) =>
              a.id === id
                ? {
                    ...a,
                    ...rest,
                    stage,
                    viewedAt: a.viewedAt ?? at,
                    updatedAt: at,
                    history: a.stage === stage ? a.history : [...(a.history ?? []), { stage, at }],
                    ...(stage === "rejected" ? { reply: text, ...(wasMatched ? {} : { employerAction: "declined" as const, employerAt: at }) } : { reply: undefined }),
                  }
                : a,
            ),
          }));
          if (text && (matched || wasMatched)) get().sendMessage(id, "employer", { kind: "text", text });
          log({ type: "application.moved", subjectId: id, objectId: stage, actor: MANAGER_ID });
          return { matched };
        },

        confirmInterview: (id, slot, by) => {
          const [date, time] = slot.split("T");
          const at = nowISO();
          set((s) => ({ applications: s.applications.map((a) => (a.id === id && a.interview ? { ...a, updatedAt: at, interview: { ...a.interview, date, time, confirmedAt: at } } : a)) }));
          if (by === "candidate") get().sendMessage(id, "candidate", { kind: "text", text: `Подтверждаю интервью: ${date.slice(8)}.${date.slice(5, 7)} в ${time}.` });
        },

        answerOffer: (id, answer, by) => {
          const at = nowISO();
          set((s) => ({ applications: s.applications.map((a) => (a.id === id && a.offer ? { ...a, updatedAt: at, offer: { ...a.offer, answer, answerAt: at } } : a)) }));
          if (by === "candidate") get().sendMessage(id, "candidate", { kind: "text", text: answer === "accepted" ? "Принимаю предложение. Готовлюсь к выходу." : "Спасибо за предложение, но я откажусь." });
        },

        setEmployerNote: (id, text) => set((s) => ({ applications: s.applications.map((a) => (a.id === id ? { ...a, employerNote: text || undefined } : a)) })),

        updateVacancy: (id, patch) => set((s) => ({ vacancies: s.vacancies.map((v) => (v.id === id ? { ...v, ...patch, id } : v)) })),

        hireApplication: (id, programIds) => {
          const st = get();
          const app = st.applications.find((a) => a.id === id);
          if (!app || app.stage === "hired") return null;
          const vacancy = st.vacancies.find((v) => v.id === app.vacancyId)!;
          if (app.candidateId === "cand-learner") {
            // Internal move: the employee changes role, no new person is created.
            st.changeRoleProfile(LEARNER_ID, vacancy.roleProfileId, programIds);
            st.moveApplication(id, "hired", { hiredPersonId: LEARNER_ID });
            log({ type: "candidate.hired", subjectId: LEARNER_ID, objectId: vacancy.id, actor: MANAGER_ID });
            return LEARNER_ID;
          }
          const cand = talentSeed.find((c) => c.id === app.candidateId);
          if (!cand) return null;
          const [first, last = ""] = cand.name.split(" ");
          const personId = st.addPerson(
            { name: `${first} ${last.slice(0, 1)}.`, siteId: vacancy.siteId, departmentId: vacancy.departmentId, roleProfileId: vacancy.roleProfileId, mentorId: undefined },
            programIds,
          );
          get().moveApplication(id, "hired", { hiredPersonId: personId });
          log({ type: "candidate.hired", subjectId: personId, objectId: vacancy.id, actor: MANAGER_ID });
          return personId;
        },

        createFinding: (f) => {
          const id = nextId("qf");
          const at = nowISO();
          set((s) => ({ findings: [{ ...f, id, cause: null, status: "open", foundAt: at, history: [{ at, text: "Отклонение зафиксировано." }] }, ...s.findings] }));
          log({ type: "quality.finding.created", subjectId: f.departmentId, objectId: id, actor: MANAGER_ID });
          return id;
        },

        decideFinding: (id, { cause, ownerPersonId, dueDate, action, programId }) => {
          let assignmentId: string | undefined;
          if (cause === "skill" && programId) {
            get().assign({ personIds: [ownerPersonId], programId, dueDate, mandatory: true });
            assignmentId = get().assignments.find((a) => a.personId === ownerPersonId && a.programId === programId && !a.removed)?.id;
          }
          const owner = get().people.find((p) => p.id === ownerPersonId);
          const CAUSE = { skill: "пробел в навыке", process: "процесс", resources: "нехватка ресурсов", equipment: "неисправность оборудования" } as const;
          set((s) => ({
            findings: s.findings.map((f) =>
              f.id === id
                ? {
                    ...f,
                    cause,
                    ownerPersonId,
                    dueDate,
                    action,
                    assignmentId: assignmentId ?? f.assignmentId,
                    status: "in_progress",
                    history: [...f.history, { at: nowISO(), text: `Причина: ${CAUSE[cause]}. Ответственный — ${owner?.name ?? "—"}, срок ${dueDate}.${assignmentId ? " Назначено обучение." : ""}` }],
                  }
                : f,
            ),
          }));
        },

        completeFindingAction: (id) =>
          set((s) => ({
            findings: s.findings.map((f) => (f.id === id ? { ...f, status: "recheck", history: [...f.history, { at: nowISO(), text: "Корректирующее действие выполнено. Нужна повторная проверка." }] } : f)),
          })),

        recheckFinding: (id, passed, note) => {
          set((s) => ({
            findings: s.findings.map((f) =>
              f.id === id
                ? {
                    ...f,
                    status: passed ? "closed" : "in_progress",
                    history: [...f.history, { at: nowISO(), text: passed ? `Повторная проверка пройдена. ${note}`.trim() : `Повторная проверка не пройдена. ${note}`.trim() }],
                  }
                : f,
            ),
          }));
          if (passed) log({ type: "quality.finding.closed", subjectId: id, objectId: id, actor: MANAGER_ID });
        },
      };
    },
    {
      name: "guestra-academy-demo",
      version: SEED_VERSION,
      storage: createJSONStorage(() => safeStorage),
      migrate: () => initialData() as unknown as AppState, // a new seed version restores the seed
      partialize: (s) => {
        const { seedVersion, role, people, lessons, assignments, progress, runs, attempts, events, profile, shortlist, sops, acks, applications, findings, vacancies, messages, adaptation, counter } = s;
        return { seedVersion, role, people, lessons, assignments, progress, runs, attempts, events, profile, shortlist, sops, acks, applications, findings, vacancies, messages, adaptation, counter } as AppState;
      },
    },
  ),
);

export const currentActorId = () => actorFor(useApp.getState().role);
