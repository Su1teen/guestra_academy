import { create } from "zustand";
import { createJSONStorage, persist, type StateStorage } from "zustand/middleware";
import type {
  Assignment,
  DemoEvent,
  DemoRole,
  ExamAttempt,
  LearnerProfile,
  Lesson,
  LessonProgress,
  Person,
  RubricResult,
  SimulationRun,
  SopDocument,
  TalentInvite,
} from "@/domain/types";
import { CREATOR_ID, DEMO_TODAY, LEARNER_ID, MANAGER_ID, people as seedPeople } from "@/data/org";
import { lessons as seedLessons } from "@/data/lessons";
import { buildSeed, SEED_VERSION } from "@/data/seed";
import { defaultLearnerProfile } from "@/data/talent";
import { seedSops } from "@/data/sops";
import { examById } from "@/data/exams";
import { computeAttempt } from "@/engine/exam";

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
  invites: TalentInvite[];
  sops: SopDocument[];
  counter: number;
}

export interface Actions {
  setRole: (role: DemoRole) => void;
  resetDemo: () => void;
  openLesson: (lessonId: string) => void;
  completeLesson: (lessonId: string, manual?: boolean) => void;
  startRun: (simulationId: string, mode: "practice" | "exam", init: Partial<SimulationRun>, attemptId?: string) => string;
  updateRun: (runId: string, patch: Partial<SimulationRun>) => void;
  finishRun: (runId: string, result: RubricResult) => void;
  discardRun: (runId: string) => void;
  startAttempt: (examId: string) => string;
  setAnswer: (attemptId: string, questionId: string, optionIds: string[]) => void;
  linkRun: (attemptId: string, partId: string, runId: string) => void;
  submitAttempt: (attemptId: string) => void;
  discardAttempt: (attemptId: string) => void;
  reviewAttempt: (attemptId: string, decision: "accepted" | "returned", comment: string, score?: number) => void;
  assign: (input: { personIds: string[]; programId: string; dueDate: string; mandatory: boolean }) => { created: number; skipped: string[] };
  unassign: (assignmentId: string) => void;
  addPerson: (p: Omit<Person, "id" | "joinedAt" | "status" | "demoAdded">) => string;
  changeRoleProfile: (personId: string, roleProfileId: string) => void;
  saveLesson: (lesson: Lesson) => void;
  setLessonStatus: (lessonId: string, status: Lesson["status"]) => void;
  updateProfile: (patch: Partial<LearnerProfile>) => void;
  toggleShortlist: (candidateId: string) => void;
  inviteCandidate: (input: { candidateId: string; format: "online" | "onsite"; proposedDate: string; note: string }) => void;
  addSop: (sop: Omit<SopDocument, "id" | "updatedAt">) => string;
  deleteSop: (id: string) => void;
}

export type AppState = DataState & Actions;

/** Virtual clock: the demo always happens on 9 Dec 2026; time of day is real for ordering. */
export function nowISO() {
  const t = new Date();
  const hh = String(t.getHours()).padStart(2, "0");
  const mm = String(t.getMinutes()).padStart(2, "0");
  const ss = String(t.getSeconds()).padStart(2, "0");
  return `${DEMO_TODAY}T${hh}:${mm}:${ss}`;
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
    invites: [],
    sops: structuredClone(seedSops),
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

        reviewAttempt: (attemptId, decision, comment, score) => {
          const a = get().attempts.find((x) => x.id === attemptId);
          if (!a) return;
          const exam = examById[a.examId];
          set((s) => ({
            attempts: s.attempts.map((x) => {
              if (x.id !== attemptId) return x;
              const review = { reviewerId: MANAGER_ID, comment, decision, at: nowISO() };
              if (decision === "returned") return { ...x, status: "returned", review };
              // Mentor resolves the undetermined part; primary answers are not changed.
              const partScores = { ...x.partScores };
              Object.keys(partScores).forEach((k) => {
                if (partScores[k] === null) partScores[k] = score ?? 0;
              });
              const total =
                Math.round(exam.parts.reduce((sum, p) => sum + ((partScores[p.id] ?? 0) * p.weight) / 100, 0) * 10) / 10;
              const skillScores = { ...x.skillScores };
              exam.skillIds.forEach((k) => (skillScores[k] ??= Math.round(score ?? total)));
              return {
                ...x,
                partScores,
                skillScores,
                score: total,
                status: x.critical.length ? "failed" : total >= exam.passScore ? "passed" : "failed",
                review,
              };
            }),
          }));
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

        addPerson: (p) => {
          const id = nextId("p");
          set((s) => ({ people: [...s.people, { ...p, id, joinedAt: DEMO_TODAY, status: "onboarding", demoAdded: true }] }));
          return id;
        },

        changeRoleProfile: (personId, roleProfileId) =>
          set((s) => ({ people: s.people.map((p) => (p.id === personId ? { ...p, roleProfileId } : p)) })),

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

        inviteCandidate: ({ candidateId, format, proposedDate, note }) =>
          set((s) => ({
            invites: [
              ...s.invites.filter((x) => x.candidateId !== candidateId),
              { candidateId, format, proposedDate, note, at: nowISO(), status: "invited" },
            ],
          })),

        addSop: (sop) => {
          const id = nextId("sop");
          set((s) => ({ sops: [{ ...sop, id, updatedAt: nowISO() }, ...s.sops] }));
          return id;
        },

        deleteSop: (id) =>
          set((s) => ({ sops: s.sops.filter((x) => x.id !== id) })),
      };
    },
    {
      name: "guestra-academy-demo",
      version: SEED_VERSION,
      storage: createJSONStorage(() => safeStorage),
      migrate: () => initialData() as unknown as AppState, // a new seed version restores the seed
      partialize: (s) => {
        const { seedVersion, role, people, lessons, assignments, progress, runs, attempts, events, profile, shortlist, invites, sops, counter } = s;
        return { seedVersion, role, people, lessons, assignments, progress, runs, attempts, events, profile, shortlist, invites, sops, counter } as AppState;
      },
    },
  ),
);

export const currentActorId = () => actorFor(useApp.getState().role);
