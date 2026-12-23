import { ADAPT_STEPS, drillById, type AdaptStep, type Drill, type Point, type Trap, type Turn } from "@/data/adaptation";
import { DAY_SOURCES } from "@/data/day";
import type { SopDocument } from "@/domain/types";
import type { DataState } from "@/store/store";
import { answerFromStandards, classifyRule, pendingAcksFor, terms, type StandardsAnswer } from "./sop";

/** Детерминированная проверка ответов и состояние адаптации. Ничего не выводится из кнопок «готово». */

export interface DrillRecord {
  /** Все ответы по репликам: из них заново строится разговор. */
  tries: Record<string, string[]>;
  doneAt?: string;
  /** Пункты, которых не было в первой попытке: Coach вернётся к ним. */
  weak: string[];
  /** Ответы на повторение слабого места. */
  recall: Record<string, string[]>;
}
export interface AdaptQuestion {
  id: string;
  text: string;
  at: string;
  /** helped — ответ из стандарта устроил; sent — ждёт руководителя. */
  state: "open" | "helped" | "sent" | "answered";
  reply?: string;
}
export interface AdaptNote {
  text: string;
  at: string;
  reply?: string;
}
export interface AdaptLog {
  drills: Record<string, DrillRecord>;
  questions: AdaptQuestion[];
  notes: Record<string, AdaptNote>;
  signed: Record<string, { at: string; note: string }>;
}
export const emptyLog = (): AdaptLog => ({ drills: {}, questions: [], notes: {}, signed: {} });
export const emptyDrill = (): DrillRecord => ({ tries: {}, weak: [], recall: {} });

export const norm = (s: string) => s.toLowerCase().replace(/ё/g, "е").replace(/\s+/g, " ").trim();

/** «Не обещаю скидку» — не обещание: отрицание перед совпадением снимает ловушку. */
function trapped(t: Trap, text: string): boolean {
  const re = new RegExp(t.re.source, "g");
  for (const m of text.matchAll(re)) {
    const before = text.slice(Math.max(0, m.index - 40), m.index).split(/[.!?;]/).pop() ?? "";
    if (!/(^|[^а-я])(не|нельзя|никак|не могу|не буду)( [а-я]+){0,2} ?$/.test(before)) return true;
  }
  return false;
}

export interface TryCheck {
  /** Пункты, засчитанные этим и прошлыми ответами. */
  covered: Point[];
  missing: Point[];
  /** Новое в этом ответе. */
  gained: Point[];
  trap?: Trap;
  short: boolean;
  passed: boolean;
}

/** Ответы одной реплики по порядку. Ответ с ловушкой или в пару слов ничего не добавляет. */
export function checkTries(turn: Turn, tries: string[], only?: string[]): TryCheck[] {
  const points = only ? turn.points.filter((p) => only.includes(p.id)) : turn.points;
  const have = new Set<string>();
  return tries.map((raw) => {
    const text = norm(raw);
    const trap = turn.traps.find((t) => trapped(t, text));
    const short = text.split(" ").length < 3;
    const gained = trap || short ? [] : points.filter((p) => !have.has(p.id) && p.re.some((r) => r.test(text)));
    gained.forEach((p) => have.add(p.id));
    const covered = points.filter((p) => have.has(p.id));
    const missing = points.filter((p) => !have.has(p.id));
    return { covered, missing, gained, trap, short, passed: !trap && !short && missing.length === 0 };
  });
}

export const turnPassed = (turn: Turn, tries: string[] | undefined, only?: string[]) => !!tries && checkTries(turn, tries, only).some((c) => c.passed);

export function addTry(drill: Drill, rec: DrillRecord, turnId: string, text: string, at: string): DrillRecord {
  const turn = drill.turns.find((t) => t.id === turnId)!;
  const prev = rec.tries[turnId] ?? [];
  if (turnPassed(turn, prev)) return rec;
  const tries = { ...rec.tries, [turnId]: [...prev, text] };
  const first = checkTries(turn, tries[turnId])[0];
  const weak = prev.length ? rec.weak : [...new Set([...rec.weak, ...first.missing.map((p) => `${turnId}.${p.id}`)])];
  const done = drill.turns.every((t) => turnPassed(t, tries[t.id]));
  return { ...rec, tries, weak, doneAt: done ? (rec.doneAt ?? at) : undefined };
}

/** Повторение: спрашиваем ту же реплику, но проверяем только то, что в первый раз пропустили. */
export function addRecall(drill: Drill, rec: DrillRecord, turnId: string, text: string): DrillRecord {
  const turn = drill.turns.find((t) => t.id === turnId)!;
  const ids = weakIds(rec, turnId);
  const tries = [...(rec.recall[turnId] ?? []), text];
  const c = checkTries(turn, tries, ids).at(-1)!;
  const weak = rec.weak.filter((w) => !c.covered.some((p) => w === `${turnId}.${p.id}`));
  return { ...rec, weak, recall: { ...rec.recall, [turnId]: weakIds({ ...rec, weak }, turnId).length ? tries : [] } };
}
export const weakIds = (rec: DrillRecord, turnId: string) => rec.weak.filter((w) => w.startsWith(turnId + ".")).map((w) => w.slice(turnId.length + 1));

export function weakPoints(drillId: string, rec: DrillRecord | undefined): Point[] {
  const d = drillById[drillId];
  return (rec?.weak ?? []).flatMap((w) => {
    const [t, p] = w.split(".");
    return d.turns.find((x) => x.id === t)?.points.filter((x) => x.id === p) ?? [];
  });
}

export type StepStatus = "done" | "waiting" | "active" | "open";
export interface StepState {
  step: AdaptStep;
  status: StepStatus;
  note?: string;
}

export function stepStates(s: DataState, personId: string, dayDone: boolean): StepState[] {
  const log = s.adaptation[personId] ?? emptyLog();
  return ADAPT_STEPS.map((step): StepState => {
    const r = (status: StepStatus, note?: string) => ({ step, status, note });
    switch (step.kind) {
      case "acks": {
        const n = pendingAcksFor(s, personId).length;
        return n ? r("open", `Не подтверждено: ${n}`) : r("done");
      }
      case "day":
        return r(dayDone ? "done" : "open");
      case "drill": {
        const rec = log.drills[step.drill];
        if (rec?.doneAt) return r("done", rec.weak.length ? `Повторить: ${rec.weak.length}` : undefined);
        return r(rec && Object.keys(rec.tries).length ? "active" : "open");
      }
      case "simulation":
        return r(s.runs.some((x) => x.personId === personId && x.simulationId === step.ref && x.finishedAt) ? "done" : "open");
      case "exam": {
        const a = s.attempts.filter((x) => x.personId === personId && x.examId === step.ref);
        if (a.some((x) => x.status === "passed")) return r("done");
        return a.some((x) => x.status === "pending_review") ? r("waiting", "Проверяет наставник") : r("open");
      }
      case "questions": {
        if (log.questions.some((q) => q.state === "helped" || q.state === "answered")) return r("done");
        return log.questions.some((q) => q.state === "sent") ? r("waiting", "Ждёт ответа руководителя") : r(log.questions.length ? "active" : "open");
      }
      case "reflect": {
        const n = log.notes[step.id];
        return n ? r(n.reply ? "done" : "waiting", n.reply ? undefined : "Ждёт ответа наставника") : r("open");
      }
      case "sign":
        return r(log.signed[step.id] ? "done" : "waiting", log.signed[step.id] ? undefined : "Отметит руководитель");
    }
  });
}

export function adaptSummary(s: DataState, personId: string, dayDone: boolean) {
  const states = stepStates(s, personId, dayDone);
  const done = states.filter((x) => x.status === "done").length;
  const next = states.find((x) => x.status === "active") ?? states.find((x) => x.status === "open");
  const log = s.adaptation[personId] ?? emptyLog();
  const weak = Object.entries(log.drills).flatMap(([id, rec]) => (rec.doneAt ? weakPoints(id, rec).map((p) => ({ drill: id, point: p })) : []));
  const forManager = log.questions.filter((q) => q.state === "sent").length + Object.values(log.notes).filter((n) => !n.reply).length;
  return { states, done, total: states.length, next, weak, forManager };
}

/* ---------- ответы на рабочие вопросы ---------- */

/** Пять стандартов смены в том же виде, что и остальные: Coach отвечает из всех утверждённых. */
export const SHIFT_SOPS: SopDocument[] = DAY_SOURCES.map((d) => ({
  id: d.id,
  code: d.id,
  title: d.title,
  section: "Front Office",
  departmentIds: ["fo"],
  version: d.version,
  status: "approved",
  effectiveFrom: "2026-06-15",
  owner: "",
  updatedAt: "2026-06-15T00:00:00",
  summary: d.title,
  content: "",
  rules: [...d.steps, ...d.norms].map((t, i) => ({ id: String(i + 1), kind: classifyRule(t), text: t })),
  requiresAck: false,
}));

const WORK = /гост|заезд|выезд|засел|высел|брон|возврат|предоплат|депозит|скидк|компенсац|номер|ключ|ранн|поздн|счет|горничн/;
export const isWorkQuestion = (q: string) => WORK.test(norm(q));

/** Ответ из стандартов. Если вопрос называет тему стандарта, отвечаем им: «ранний заезд» — это FO-08, а не любой пункт со словом «заезд». */
export function answerWork(sops: SopDocument[], query: string): StandardsAnswer | null {
  const q = norm(query);
  const topic: [RegExp, string][] = [
    [/ранн[а-я]* заезд|заезд[а-я]* (раньше|рано)|раньше заехать|заселить (раньше|рано)/, "FO-08"],
    [/поздн[а-я]* выезд|выехать (позже|попозже)|остаться (до|подольше)/, "FO-14"],
    [/экспресс/, "FO-15"],
  ];
  const hit = topic.find(([re]) => re.test(q));
  if (hit) {
    const sop = SHIFT_SOPS.find((d) => d.code === hit[1])!;
    return { sop, rules: sop.rules.slice(0, 6), escalate: false };
  }
  const found = answerFromStandards([...sops, ...SHIFT_SOPS], query);
  if (!found) return null;
  // Одного общего слова («номер», «смена») мало: иначе Coach уверенно отвечает не о том.
  const have = new Set(terms([found.sop.title, found.sop.summary, ...found.rules.map((r) => r.text)].join(" ")));
  return terms(q).filter((t) => have.has(t) && !COMMON.has(t)).length >= 2 ? found : null;
}
const COMMON = new Set(terms("номер номере гостю смена сменой первой перед получить"));
