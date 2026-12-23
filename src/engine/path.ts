/**
 * Deterministic engine for «Знакомство» and «Путь».
 * - archetype from the answers (nearest centre on four axes);
 * - roles that fit the answers, with the reasons in words (no percentages: DESIGN-SYSTEM §11);
 * - task / step / path state: online tasks are detected from the shared app state,
 *   real-life tasks are marked by the person («Отмечено тобой»).
 */
import { lower } from "@/i18n/runtime";
import type { DataState } from "@/store/store";
import type { Vacancy } from "@/domain/types";
import { LEARNER_ID } from "@/data/org";
import {
  ARCHETYPES,
  PAIRS,
  PROFESSION_CARDS,
  ROLES,
  SITUATION,
  archetypeById,
  pathFor,
  roleById,
  type ArchetypeId,
  type Axes,
  type PathStep,
  type PathTask,
  type Role,
  type RoleId,
} from "@/data/paths";

export type CardAnswer = "yes" | "maybe" | "no";
export interface Portrait {
  status?: string;
  institution?: string;
  field?: string;
  year?: string;
  goals: string[];
  languages: { code: string; level: number }[];
  interests: string[];
  pairs: Record<string, "a" | "b">;
  situation?: string;
  /** 0 calm … 100 drive; undefined when skipped. */
  tempo?: number;
  cards: Record<string, CardAnswer>;
}

export const emptyPortrait = (): Portrait => ({ goals: [], languages: [], interests: [], pairs: {}, cards: {} });

const clamp = (v: number) => Math.max(-1, Math.min(1, v));

export function axesOf(p: Portrait): Axes {
  let P = 0;
  let nP = 0;
  let L = 0;
  let nL = 0;
  let D = 0;
  let nD = 0;
  PAIRS.forEach((pair, i) => {
    const a = p.pairs[pair.id];
    if (!a) return;
    if (i < 3) {
      P += a === "a" ? 1 : -1;
      nP++;
    } else {
      D += a === "a" ? 1 : -0.5;
      nD++;
      P += a === "a" ? 0.5 : -0.5;
      nP++;
    }
  });
  const sit = SITUATION.options.find((o) => o.v === p.situation);
  if (sit) {
    L += sit.L;
    nL++;
    D += sit.D;
    nD++;
    if (sit.P) {
      P += sit.P;
      nP++;
    }
  }
  if (typeof p.tempo === "number") {
    D += (p.tempo - 50) / 50;
    nD++;
  }
  const curious = ["Путешествия", "Языки", "Фото"].filter((x) => p.interests.includes(x)).length;
  const C = Math.min(1, curious / 2 + (p.languages.length >= 3 ? 0.5 : 0) + (p.goals.includes("season") ? 0.4 : 0));
  return { P: nP ? clamp(P / nP) : 0, L: nL ? clamp(L / nL) : 0, D: nD ? clamp(D / nD) : 0, C };
}

const dist = (a: Axes, b: Axes) => Math.sqrt((a.P - b.P) ** 2 + (a.L - b.L) ** 2 + (a.D - b.D) ** 2 + 1.4 * (a.C - b.C) ** 2);

export interface ArchetypeResult {
  id: ArchetypeId;
  secondary?: ArchetypeId;
  axes: Axes;
}

export function archetypeOf(p: Portrait): ArchetypeResult {
  const axes = axesOf(p);
  const ranked = ARCHETYPES.map((a) => ({ id: a.id, d: dist(axes, a.center) })).sort((x, y) => x.d - y.d);
  const [first, second] = ranked;
  return { id: first.id, secondary: second.d < first.d * 1.2 ? second.id : undefined, axes };
}

// ── Roles that fit ──────────────────────────────────────────────────────────

export interface RoleFit {
  role: Role;
  score: number;
  reasons: string[];
}

const FIELD_ROLES: Record<string, RoleId[]> = {
  "Гостиничное дело": ["fo", "concierge", "reservations", "housekeeping"],
  Туризм: ["guide", "resort", "concierge"],
  "Общепит и кулинария": ["waiter", "bartender", "barista", "banquet"],
  Менеджмент: ["sales", "banquet", "reservations"],
  Языки: ["guide", "concierge", "fo"],
};

export function fitRoles(p: Portrait, arch?: ArchetypeResult): RoleFit[] {
  const fits = new Map<RoleId, RoleFit>(ROLES.map((r) => [r.id, { role: r, score: 0, reasons: [] }]));
  const add = (id: RoleId, v: number, reason?: string) => {
    const f = fits.get(id)!;
    f.score += v;
    if (reason && !f.reasons.includes(reason) && f.reasons.length < 2) f.reasons.push(reason);
  };
  PROFESSION_CARDS.forEach((c) => {
    const a = p.cards[c.id];
    if (!a || a === "no") return;
    Object.entries(c.w).forEach(([id, w]) => add(id as RoleId, (w ?? 0) * (a === "yes" ? 1 : 0.35), a === "yes" && (w ?? 0) >= 2 ? `Тебе откликнулось: «${c.text}»` : undefined));
  });
  if (arch) {
    const a = archetypeById[arch.id];
    a.roles.forEach((id) => add(id, 1.2, `Подходит архетипу «${a.name}»`));
    if (arch.secondary) archetypeById[arch.secondary].roles.forEach((id) => add(id, 0.5));
  }
  if (p.goals.includes("season")) add("resort", 1.2, "Ты ищешь сезон с жильём");
  if (p.goals.includes("parttime")) (["waiter", "barista", "bartender"] as RoleId[]).forEach((id) => add(id, 0.5, "Легко совмещать с учёбой"));
  if (p.interests.includes("Кофе")) add("barista", 1, "Ты любишь кофе");
  if (p.interests.includes("Путешествия") || p.languages.length >= 3) (["guide", "concierge"] as RoleId[]).forEach((id) => add(id, 0.6, "Языки и путешествия — твоё"));
  if (p.field && FIELD_ROLES[p.field]) FIELD_ROLES[p.field].forEach((id) => add(id, 0.6, `Близко к тому, что ты изучаешь: ${lower(p.field!)}`));
  return [...fits.values()].sort((x, y) => y.score - x.score || ROLES.indexOf(x.role) - ROLES.indexOf(y.role));
}

/** Top three that really scored; empty when the person skipped everything. */
export const recommended = (fits: RoleFit[]) => fits.filter((f) => f.score > 0).slice(0, 3);

// ── Vacancies ───────────────────────────────────────────────────────────────

export function roleVacancies(role: Role, vacancies: Vacancy[]): Vacancy[] {
  return vacancies.filter(
    (v) => v.status === "open" && role.roleProfiles.includes(v.roleProfileId) && (!role.titleIncludes || v.title.toLowerCase().includes(role.titleIncludes)),
  );
}

/** Salary range from real open vacancies only. null → «нет данных». */
export function salaryRange(role: Role, vacancies: Vacancy[]): { min: number; max: number; count: number } | null {
  const vs = roleVacancies(role, vacancies).filter((v) => v.salaryMin && v.salaryMax);
  if (!vs.length) return null;
  return { min: Math.min(...vs.map((v) => v.salaryMin!)), max: Math.max(...vs.map((v) => v.salaryMax!)), count: vs.length };
}

// ── Task, step, path state ──────────────────────────────────────────────────

export interface Mark {
  at: string;
  note?: string;
}
export type TaskState = { done: boolean; by?: "app" | "you"; at?: string; note?: string };
type Ctx = { s: DataState; marks: Record<string, Mark>; role: Role; extra?: PathExtra };
/** State that lives outside the shared store: spheres of solved daily cases (one entry per case). */
export interface PathExtra {
  caseSpheres?: string[];
}
export const CASES_NEEDED = 3;
/** Daily cases that count for this role: its sphere and general ones. */
export const casesForRole = (role: Role, extra?: PathExtra) => (extra?.caseSpheres ?? []).filter((x) => x === role.sphere || x === "general").length;

export function taskState(t: PathTask, { s, marks, role, extra }: Ctx): TaskState {
  const mine = marks[t.id];
  if (t.kind === "lesson") {
    const p = s.progress[LEARNER_ID]?.[t.ref!];
    if (p?.status === "completed") return { done: true, by: "app", at: p.completedAt };
  } else if (t.kind === "simulation") {
    const run = s.runs.find((r) => r.personId === LEARNER_ID && r.simulationId === t.ref && r.finishedAt && r.result);
    if (run) return { done: true, by: "app", at: run.finishedAt };
  } else if (t.kind === "exam") {
    const a = s.attempts.find((x) => x.personId === LEARNER_ID && x.examId === t.ref && x.status === "passed");
    if (a) return { done: true, by: "app", at: a.submittedAt };
  } else if (t.kind === "apply") {
    const ids = new Set(roleVacancies(role, s.vacancies).map((v) => v.id));
    const sent = s.applications.filter((a) => a.candidateId === "cand-learner" && a.candidateAction === "interested" && ids.has(a.vacancyId));
    if (sent.length >= Math.min(3, ids.size) && ids.size > 0) return { done: true, by: "app" };
  } else if (t.kind === "cases") {
    if (casesForRole(role, extra) >= CASES_NEEDED) return { done: true, by: "app" };
    return { done: false };
  } else if (t.id === "shared:languages" && s.profile.languages.length > 0) {
    return { done: true, by: "app" };
  }
  if (mine) return { done: true, by: "you", at: mine.at, note: mine.note };
  return { done: false };
}

/** How many vacancies the «apply» task still needs. */
export function applyNeed(role: Role, s: DataState): { sent: number; need: number } {
  const ids = new Set(roleVacancies(role, s.vacancies).map((v) => v.id));
  const sent = s.applications.filter((a) => a.candidateId === "cand-learner" && a.candidateAction === "interested" && ids.has(a.vacancyId)).length;
  return { sent, need: Math.min(3, ids.size) };
}

export type StepPhase = "done" | "current" | "next" | "later";
export interface StepView {
  step: PathStep;
  phase: StepPhase;
  tasks: { task: PathTask; state: TaskState }[];
  doneCount: number;
}
export interface PathView {
  role: Role;
  steps: StepView[];
  current?: StepView;
  next?: { task: PathTask; step: StepView };
  stepsDone: number;
  reachedB: boolean;
}

export function pathView(roleId: RoleId, s: DataState, marks: Record<string, Mark>, extra?: PathExtra): PathView {
  const role = roleById[roleId];
  const ctx = { s, marks, role, extra };
  let seenCurrent = false;
  let afterCurrent = 0;
  const steps: StepView[] = pathFor(role).map((step) => {
    const tasks = step.tasks.map((task) => ({ task, state: taskState(task, ctx) }));
    const doneCount = tasks.filter((t) => t.state.done).length;
    const complete = doneCount === tasks.length;
    let phase: StepPhase;
    if (complete && !seenCurrent) phase = "done";
    else if (!seenCurrent) {
      phase = "current";
      seenCurrent = true;
    } else phase = afterCurrent++ === 0 ? "next" : "later";
    return { step, phase, tasks, doneCount };
  });
  const current = steps.find((x) => x.phase === "current");
  const nextTask = current?.tasks.find((t) => !t.state.done);
  const stepsDone = steps.filter((x) => x.phase === "done").length;
  return { role, steps, current, next: current && nextTask ? { task: nextTask.task, step: current } : undefined, stepsDone, reachedB: stepsDone === steps.length };
}

/** Roles to suggest after «Не моё»: best fit that is not active and not dropped. */
export function suggestNext(fits: RoleFit[], exclude: string[]): RoleFit | undefined {
  return fits.find((f) => !exclude.includes(f.role.id) && f.score > 0) ?? fits.find((f) => !exclude.includes(f.role.id));
}
