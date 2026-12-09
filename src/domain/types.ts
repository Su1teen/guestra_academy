/**
 * Domain model (PRD §12.1). Names follow Mentingo entities where they exist
 * (course/lesson, learning path → Program, quiz → Exam, attempt, group) so a
 * future `mentingo` adapter can replace the demo fixtures without touching screens.
 */

export type ID = string;
export type ISODate = string; // YYYY-MM-DD or full ISO timestamp

export type DemoRole = "learner" | "manager" | "creator";

// ── Organization ────────────────────────────────────────────────────────────
export interface Organization {
  id: ID;
  name: string;
}
export interface Site {
  id: ID;
  orgId: ID;
  name: string;
  city: string;
}
export interface Department {
  id: ID;
  name: string;
  short: string;
}
export interface RoleProfile {
  id: ID;
  title: string;
  departmentId: ID;
  requiredSkillIds: ID[];
}
export interface Person {
  id: ID;
  name: string; // fictional, "Имя Ф."
  siteId: ID;
  departmentId: ID;
  roleProfileId: ID;
  mentorId?: ID;
  joinedAt: ISODate;
  status: "active" | "onboarding";
  demoAdded?: boolean;
}
export interface StaffUser {
  id: ID;
  name: string;
  title: string;
  role: DemoRole;
}

// ── Skills ──────────────────────────────────────────────────────────────────
export interface Skill {
  id: ID; // K01…K12
  name: string;
  group: string;
  behavior: string; // observable behaviour
  target: number;
}

// ── Learning ────────────────────────────────────────────────────────────────
export type LessonFormat = "article" | "ai-video" | "youtube";
export type Level = "base" | "mid" | "adv";
export type PublishStatus = "draft" | "review" | "published" | "archived";

export type ArticleBlock =
  | { kind: "p"; text: string }
  | { kind: "steps"; title: string; steps: string[] }
  | { kind: "case"; title: string; text: string };

export interface VideoSource {
  kind: "drive" | "youtube";
  id: string;
  url: string;
  author?: string;
  originalTitle?: string;
}

export interface Lesson {
  id: ID; // L01…L10, or studio-created
  title: string;
  summary: string;
  format: LessonFormat;
  section: string; // F&B / Reservations / Front Office / Housekeeping / Hotel Operations
  departmentId: ID;
  level: Level;
  minutes: number;
  minutesNote?: string;
  skillIds: ID[];
  source: string;
  version: string;
  status: PublishStatus;
  cover: string;
  coverAlt: string;
  coverPosition?: string;
  body?: ArticleBlock[];
  video?: VideoSource;
  intro?: string; // original Russian intro for external video
  outro?: string;
  relatedIds: ID[];
  practiceId?: ID; // linked simulation
  ctaLabel?: string;
  createdBy?: "seed" | "studio";
  updatedAt?: ISODate;
}

export interface Program {
  id: ID;
  title: string;
  summary: string;
  departmentId: ID;
  lessonIds: ID[];
  practiceIds: ID[];
  examId: ID;
  skillIds: ID[];
  cover: string;
}

// ── Simulation ──────────────────────────────────────────────────────────────
export type Mechanic =
  | "roleplay"
  | "roleplay-crm"
  | "readiness"
  | "inspection"
  | "sequence"
  | "shift"
  | "cinema";

export interface Simulation {
  id: ID; // S01…S07
  title: string;
  mechanic: Mechanic;
  mechanicLabel: string;
  situation: string;
  role: string;
  goal: string;
  difficulty: Level;
  minutes: number;
  skillIds: ID[];
  lessonIds: ID[];
}

export interface ChatMessage {
  id: ID;
  from: "guest" | "learner" | "system";
  text: string;
  at: number; // virtual turn index
  intents?: string[];
}

export interface CrmLogEntry {
  id: ID;
  at: string; // virtual time label
  action: string;
  detail: string;
}

export interface CrmState {
  bookingId: string;
  checkIn: ISODate;
  checkOut: ISODate;
  nights: number;
  total: number;
  prepaid: number;
  status: "confirmed" | "changed" | "cancel_requested";
  refundRequest?: { amount: number; reason: string; status: "pending_approval" };
  escalation?: { to: string; context: string; status: "open" };
  notes: string[];
  log: CrmLogEntry[];
  guestConsent: boolean;
}

export type CriterionLevel = 0 | 1 | 2 | 3 | 4;

export interface CriterionResult {
  id: ID;
  label: string;
  weight: number; // percent
  level: CriterionLevel | null; // null = недостаточно данных
  evidence: string[]; // quotes from the learner's own messages / actions
  note: string;
  skillIds: ID[];
}

export interface RubricResult {
  criteria: CriterionResult[];
  score: number | null; // null → требуется проверка
  critical: string[]; // critical violation descriptions
  strengths: string[];
  gaps: string[];
  improvedPhrase?: string;
  heuristic: true; // always: «Сценарная оценка; не AI-семантический анализ»
}

export interface SimulationRun {
  id: ID;
  personId: ID;
  simulationId: ID;
  mode: "practice" | "exam";
  attemptId?: ID;
  startedAt: ISODate;
  finishedAt?: ISODate;
  messages: ChatMessage[];
  state: string;
  hintsUsed: number;
  manualSteps: number;
  crm?: CrmState;
  payload?: Record<string, unknown>; // mechanic-specific (task plans, hotspots, order…)
  result?: RubricResult;
}

// ── Assessment ──────────────────────────────────────────────────────────────
export type QuestionType = "single" | "multi" | "truefalse";

export interface QuestionOption {
  id: ID;
  text: string;
  correct: boolean;
}
export interface Question {
  id: ID; // Q01…Q20
  prompt: string;
  type: QuestionType;
  options: QuestionOption[];
  explanation: string;
  skillIds: ID[];
  lessonId?: ID;
}

export type ExamPart =
  | { id: ID; kind: "questions"; title: string; questionIds: ID[]; weight: number; skillIds: ID[] }
  | { id: ID; kind: "simulation"; title: string; simulationId: ID; weight: number; skillIds: ID[] };

export interface Exam {
  id: ID; // E01…E05
  title: string;
  summary: string;
  programId?: ID;
  version: string;
  passScore: number;
  minPartScore?: number;
  maxAttempts: number;
  minutes: number;
  parts: ExamPart[];
  skillIds: ID[];
  condition: string;
  requires?: { examId: ID; reason: string };
  status: "ready" | "in_development";
}

export type AttemptStatus = "in_progress" | "pending_review" | "passed" | "failed" | "returned";

export interface ExamAttempt {
  id: ID;
  personId: ID;
  examId: ID;
  examVersion: string;
  startedAt: ISODate;
  submittedAt?: ISODate;
  answers: Record<ID, ID[]>; // questionId → selected option ids
  partRunIds: Record<ID, ID>; // simulation part id → run id
  partScores: Record<ID, number | null>;
  skillScores: Record<ID, number>;
  score: number | null;
  critical: string[];
  status: AttemptStatus;
  pendingReason?: string;
  review?: { reviewerId: ID; comment: string; decision: "accepted" | "returned"; at: ISODate };
  seeded?: boolean;
}

// ── Business ────────────────────────────────────────────────────────────────
export interface Assignment {
  id: ID;
  personId: ID;
  programId: ID;
  dueDate: ISODate;
  mandatory: boolean;
  assignedAt: ISODate;
  assignedBy: ID;
  removed?: boolean;
}

export interface LessonProgress {
  status: "in_progress" | "completed";
  startedAt: ISODate;
  completedAt?: ISODate;
  manual?: boolean; // external material marked complete by the learner
}

export interface DemoEvent {
  id: ID;
  type:
    | "lesson.completed"
    | "simulation.finished"
    | "exam.submitted"
    | "exam.reviewed"
    | "skill.evidence.added"
    | "assignment.created"
    | "assignment.removed"
    | "credential.sample.created"
    | "crm.sandbox.changed"
    | "content.published"
    | "content.archived";
  subjectId: ID;
  objectId: ID;
  at: ISODate;
  actor: ID;
  demo: true;
}

// ── Skills Passport (derived) ───────────────────────────────────────────────
export type SkillStatus = "none" | "practice" | "pending" | "confirmed" | "developing" | "recheck";

export interface SkillState {
  skillId: ID;
  status: SkillStatus;
  score: number | null; // last verified score
  practiceScore: number | null;
  evidenceCount: number;
  lastAt?: ISODate;
  sourceLabel?: string;
  sourceAttemptId?: ID;
}

// ── Profile, Rating & Talent ────────────────────────────────────────────────
export type AvailabilityStatus = "actively_looking" | "open" | "not_looking";

export interface WorkExperience {
  id: ID;
  role: string;
  company: string;
  city: string;
  period: string;
  highlights: string;
}

export interface EducationEntry {
  id: ID;
  institution: string;
  degree: string;
  year: string;
}

export interface LearnerProfile {
  fullName: string;
  headline: string;
  city: string;
  phone: string;
  email: string;
  telegram: string;
  bio: string;
  languages: string[];
  availability: AvailabilityStatus;
  relocationReady: boolean;
  shiftPreference: string;
  visibleInTalent: boolean;
  desiredRole: string;
  expectedSalary: string;
  yearsExperience: number;
  specializations: string[];
  experience: WorkExperience[];
  education: EducationEntry[];
}

export interface HexAxis {
  id: string;
  label: string;
  score: number;
  target: number;
  skillIds: ID[];
  detail: string;
}

export interface RatingEvent {
  id: ID;
  at: ISODate;
  delta: number;
  after: number;
  category: "base" | "lesson" | "simulation" | "exam" | "penalty";
  title: string;
  detail: string;
}

export interface RatingSummary {
  score: number;
  maxScore: number;
  level: string;
  delta30d: number;
  breakdown: {
    base: number;
    exams: number;
    simulations: number;
    lessons: number;
    penalties: number;
  };
  history: RatingEvent[];
}

export interface TalentCertificate {
  id: ID;
  title: string;
  issuer: string;
  date: ISODate;
  score: number;
  code: string;
  skills: string[];
  attemptId?: ID;
}

export interface TalentCandidate {
  id: ID;
  name: string;
  initials: string;
  avatarTone: "blue" | "emerald" | "indigo" | "amber" | "teal" | "rose";
  headline: string;
  roleTitle: string;
  departmentId: ID;
  city: string;
  availability: AvailabilityStatus;
  relocationReady: boolean;
  shiftPreference: string;
  yearsExperience: number;
  expectedSalary: string;
  languages: string[];
  bio: string;
  specializations: string[];
  experience: WorkExperience[];
  education: EducationEntry[];
  rating: number;
  ratingDelta30d: number;
  levelLabel: string;
  axes: HexAxis[];
  ratingHistory: RatingEvent[];
  certificates: TalentCertificate[];
  stats: {
    lessons: number;
    simulations: number;
    examsPassed: number;
    verifiedSkills: number;
  };
  phone?: string;
  email?: string;
  telegram?: string;
  isCurrentLearner?: boolean;
}

export interface TalentInvite {
  candidateId: ID;
  at: ISODate;
  format: "online" | "onsite";
  proposedDate: string;
  note: string;
  status: "invited";
}

// ── SOP Library & Course Templates ──────────────────────────────────────────
export interface SopDocument {
  id: ID;
  code: string;
  title: string;
  section: string;
  version: string;
  updatedAt: ISODate;
  fileName: string;
  fileSizeKb: number;
  summary: string;
  content: string;
  steps: string[];
  mandatory: boolean;
}
