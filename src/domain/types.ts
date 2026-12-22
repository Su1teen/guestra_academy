/**
 * Domain model (PRD §12.1). Names follow Mentingo entities where they exist
 * (course/lesson, learning path → Program, quiz → Exam, attempt, group) so a
 * future `mentingo` adapter can replace the demo fixtures without touching screens.
 */

import type { DocId } from "@/data/documents";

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
  kind: "drive" | "youtube" | "file"; // file — ролик лежит в public/, url — путь к нему
  id: string;
  url: string;
  author?: string;
  originalTitle?: string;
  /** Short silent loop shown in place of the cover before the lesson is opened (own media, in /public). */
  clip?: string;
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
  /** Set when a mentor resolved a criterion the scenario engine could not determine. */
  assessedBy?: "mentor";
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
    | "content.archived"
    | "sop.approved"
    | "sop.acknowledged"
    | "quality.finding.created"
    | "quality.finding.closed"
    | "application.created"
    | "application.moved"
    | "candidate.hired"
    | "talent.interest"
    | "talent.match"
    | "talent.reveal"
    | "talent.message";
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
  /** Generalised description shown before the candidate reveals their identity, e.g. «Городской отель 4★». */
  companyType?: string;
  /** Rounded duration for the anonymous view, e.g. «1,5 года». */
  duration?: string;
}

export interface EducationEntry {
  id: ID;
  institution: string;
  degree: string;
  year: string;
  /** Generalised label for the anonymous view, e.g. «Учебное заведение · гостиничный сервис». */
  levelLabel?: string;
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
  talent: TalentPrefs;
  endorsements: Endorsement[];
  desiredRole: string;
  /** Career goal: a role profile of the organisation the employee is preparing for. */
  targetRoleId?: string;
  expectedSalary: string;
  yearsExperience: number;
  specializations: string[];
  experience: WorkExperience[];
  education: EducationEntry[];
}

export interface HexAxis {
  id: string;
  label: string;
  /** Average of measured skills on this axis; null when nothing on the axis has been measured. */
  score: number | null;
  target: number;
  skillIds: ID[];
  detail: string;
  /** How many of the axis skills have a measured result (exam or practice). */
  measured?: number;
}

/** Learning activity (XP): engagement only. Never a qualification and never used to rank candidates. */
export interface ActivityEvent {
  id: ID;
  at: ISODate;
  delta: number;
  after: number;
  category: "lesson" | "simulation" | "exam";
  title: string;
  detail: string;
}

export interface ActivitySummary {
  xp: number;
  delta30d: number;
  breakdown: { lessons: number; simulations: number; exams: number };
  history: ActivityEvent[];
}

export interface TalentCertificate {
  id: ID;
  title: string;
  issuer: string;
  date: ISODate;
  score: number;
  code: string;
  skillIds: ID[];
  attemptId?: ID;
}

export interface TalentCandidate {
  id: ID;
  name: string;
  initials: string;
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
  axes: HexAxis[];
  /** Verified evidence per skill: exam-confirmed or practice only. Absent = not assessed. */
  skillEvidence: Record<ID, "confirmed" | "practice">;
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
  talent: TalentPrefs;
  endorsements: Endorsement[];
}

// ── Guestra Talent: two-sided marketplace ───────────────────────────────────
export type PerkKey = "housing" | "meals" | "transfer" | "official" | "training" | "tips" | "bonus" | "uniform";

/** Candidate side of the marketplace: search status, privacy and conditions. Editable at any time. */
export interface TalentPrefs {
  /** anonymous: alias + generalised facts until the candidate reveals the profile to a specific employer. */
  visibility: "anonymous" | "named";
  alias: string;
  /** Employers that never see the profile in discovery (e.g. the current employer). */
  excludedEmployerIds: ID[];
  salaryMin: number;
  /** Ready to discuss pay below salaryMin. */
  salaryFlexible: boolean;
  schedules: string[];
  cities: string[];
  mustHave: PerkKey[];
  niceToHave: PerkKey[];
  startWhen: string;
  workStyle: string[];
  tools: string[];
  wishlistEmployerIds: ID[];
}

export type EndorsementKind = "work" | "skill" | "recommendation" | "achievement" | "training";

/** Voluntary professional confirmation from someone the specialist actually worked with. Never a rating. */
export interface Endorsement {
  id: ID;
  kind: EndorsementKind;
  text: string;
  author: string;
  authorRole: string;
  /** Named organisation (shown only after reveal) and its generalised type. */
  org: string;
  orgType: string;
  date: ISODate;
  /** The author's employment at the organisation is confirmed by that organisation. */
  verified: boolean;
  skillId?: ID;
  status: "published" | "requested";
}

export interface Employer {
  id: ID;
  name: string;
  kind: string;
  city: string;
  about: string;
  team: string;
  growth: string;
  perks: PerkKey[];
  places: { name: string; city: string; format: string }[];
  photo: string;
  /** Uses Guestra Academy for onboarding and corporate training. */
  usesAcademy?: boolean;
  /** The organisation of the signed-in manager. */
  own?: boolean;
}

export type TalentAction = "interested" | "saved" | "skipped" | "declined";

export interface TalentMessage {
  id: ID;
  appId: ID;
  from: "candidate" | "employer" | "system";
  kind: "text" | "call" | "meeting" | "reveal" | "closed";
  text: string;
  url?: string;
  when?: string;
  place?: string;
  at: ISODate;
}


// ── Standards (SOP) ─────────────────────────────────────────────────────────
export type SopRuleKind = "must" | "never" | "authority" | "deadline" | "step";

export interface SopRule {
  id: ID; // "1", "2"… stable within a version
  kind: SopRuleKind;
  text: string;
}

export interface SopDocument {
  id: ID;
  code: string;
  title: string;
  section: string;
  departmentIds: ID[];
  version: string;
  status: "draft" | "approved" | "archived";
  effectiveFrom?: ISODate;
  owner: string;
  updatedAt: ISODate;
  /** Original file name when the text came from an uploaded .txt/.md file. */
  fileName?: string;
  summary: string;
  content: string;
  rules: SopRule[];
  /** Employees of the listed departments must confirm they have read this version. */
  requiresAck: boolean;
  ackDueDate?: ISODate;
  changeNote?: string;
}

export interface SopAck {
  sopId: ID;
  version: string;
  personId: ID;
  at: ISODate;
}

// ── Hiring ──────────────────────────────────────────────────────────────────
export interface Vacancy {
  id: ID;
  title: string;
  roleProfileId: ID;
  siteId: ID;
  departmentId: ID;
  openedAt: ISODate;
  shift: string;
  salary: string;
  summary: string;
  status: "open" | "paused" | "closed";
  /** Internal vacancy: visible to employees of the organisation as a career step. */
  internal?: boolean;
  employerId: ID;
  place: string;
  city: string;
  salaryMin: number;
  salaryMax: number;
  /** Key schedule used for matching, e.g. "2/2", "5/2", "15/15". */
  schedule: string;
  perks: PerkKey[];
  /** The employer is ready to train missing skills. */
  trains: boolean;
  employment: "full" | "seasonal" | "internship";
  startWhen: string;
  photo: string;
  /** Справки, без которых компания не принимает отклик. */
  requires?: DocId[];
  /** Подробное описание. Нет — берём обычное для профессии (data/vacancyDetails). */
  details?: VacancyDetails;
}

export interface VacancyDetails {
  duties: string[];
  must: string[];
  nice: string[];
}

/** Портрет из «Открытий», который человек сам показал одной компании. Описание интересов, а не оценка. */
export interface SharedPortrait {
  types: string[];
  values: string[];
  strengths: string[];
  directions: string[];
  at: ISODate;
}

export interface JobOffer {
  salary: number;
  start: string;
  text?: string;
  answer?: "accepted" | "declined";
  answerAt?: ISODate;
}

export type ApplicationStage = "new" | "screening" | "training" | "interview" | "offer" | "hired" | "rejected";

export interface Application {
  id: ID;
  vacancyId: ID;
  candidateId: ID;
  stage: ApplicationStage;
  createdAt: ISODate;
  updatedAt: ISODate;
  source: "applied" | "invited";
  note?: string;
  /** slots — время на выбор; date/time заполнены, когда время согласовано. */
  interview?: { format: "online" | "onsite"; date: string; time?: string; place?: string; slots?: string[]; confirmedAt?: ISODate };
  offer?: JobOffer;
  /** Работодатель открыл отклик. Кандидат это видит. */
  viewedAt?: ISODate;
  history?: { stage: ApplicationStage; at: ISODate }[];
  /** Ответ кандидату при отказе. */
  reply?: string;
  /** Заметка работодателя, кандидату не видна. */
  employerNote?: string;
  /** Портрет, который кандидат приложил к этому отклику. */
  portrait?: SharedPortrait;
  /** Подготовка в Guestra, которую кандидат приложил к этому отклику: только факты. */
  prep?: string[];
  /** Справки, к которым кандидат дал доступ для этого отклика. */
  docs?: DocId[];
  /** Train-to-hire: programs offered to close the gap before the interview. */
  trainingProgramIds?: ID[];
  hiredPersonId?: ID;
  /** Marketplace intent of each side. A match exists only when both are "interested". */
  candidateAction?: TalentAction;
  employerAction?: TalentAction;
  candidateAt?: ISODate;
  employerAt?: ISODate;
  matchedAt?: ISODate;
  /** The candidate opened their identity to this employer only. */
  revealed?: boolean;
  closedBy?: "candidate" | "employer";
  readAt?: { candidate?: ISODate; employer?: ISODate };
}

// ── Quality ─────────────────────────────────────────────────────────────────
export type FindingCause = "skill" | "process" | "resources" | "equipment";
export type FindingStatus = "open" | "in_progress" | "recheck" | "closed";

export interface QualityFinding {
  id: ID;
  siteId: ID;
  departmentId: ID;
  area: string;
  sopId?: ID;
  ruleId?: ID;
  description: string;
  evidence: string;
  severity: "critical" | "major" | "minor";
  foundAt: ISODate;
  foundBy: string;
  cause: FindingCause | null;
  ownerPersonId?: ID;
  dueDate?: ISODate;
  action?: string;
  assignmentId?: ID;
  status: FindingStatus;
  history: { at: ISODate; text: string }[];
}

// ── Course templates ────────────────────────────────────────────────────────
