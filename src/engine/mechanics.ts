import { lower } from "@/i18n/runtime";
import type { CriterionLevel, CriterionResult, RubricResult } from "@/domain/types";
import { scoreRubric } from "./rubric";

/**
 * Deterministic procedure mechanics (PRD §7.5): readiness, inspection, sequence, shift, case.
 * Every function is pure: same actions → same rubric. Evidence quotes only actions the learner took.
 */

const L = (n: number) => Math.max(0, Math.min(4, Math.round(n))) as CriterionLevel;
const crit = (id: string, label: string, weight: number, skillIds: string[], level: CriterionLevel | null, note: string, evidence: string[] = []): CriterionResult => ({
  id,
  label,
  weight,
  skillIds,
  level,
  note,
  evidence,
});

// ── S03 Readiness Challenge ─────────────────────────────────────────────────
export interface ReadyTask {
  id: string;
  title: string;
  detail: string;
  minutes: number;
  mandatory: boolean;
  consequence: string; // shown when a mandatory task is skipped or a distractor is chosen
  after?: string; // dependency: must come after this task
}

export const S03_TASKS: ReadyTask[] = [
  { id: "booking", title: "Проверить бронь группы", detail: "Время, количество гостей, пожелания и аллергии", minutes: 5, mandatory: true, consequence: "Стол накрыт на 4 вместо 6, о безглютеновом блюде кухня не знает." },
  { id: "table", title: "Подготовить и сервировать стол", detail: "Стол на шесть персон, приборы, проверка чистоты", minutes: 15, mandatory: true, after: "booking", consequence: "Группа пришла к неготовому столу и ждёт у входа." },
  { id: "menu", title: "Проверить меню и стоп-лист", detail: "Сверить с кухней наличие блюд", minutes: 5, mandatory: true, consequence: "Гости заказали блюдо из стоп-листа — неловкая замена при заказе." },
  { id: "owner", title: "Назначить ответственного официанта", detail: "Кто встречает группу и ведёт стол", minutes: 2, mandatory: true, consequence: "Группу никто не встретил: официанты решали на ходу, кто подойдёт." },
  { id: "report", title: "Архивировать отчёт за прошлую неделю", detail: "Перенести файл в общую папку", minutes: 10, mandatory: false, consequence: "10 минут ушли на задачу, которая не влияет на приём группы." },
  { id: "screen", title: "Сменить заставку на экране кассы", detail: "Обновить приветственную картинку", minutes: 8, mandatory: false, consequence: "8 минут потрачены на некритичную задачу." },
];

export const S03_BUDGET = { practice: 40, exam: 20 };
export const S03_EXAM_TWIST = "Группа уже прибыла раньше времени, а стол не готов. У вас 20 минут до того, как гости сядут.";

export interface ReadinessPayload {
  plan: string[]; // ordered task ids
  confirmed: boolean;
}

export function evaluateReadiness(p: ReadinessPayload, mode: "practice" | "exam"): RubricResult {
  const chosen = p.plan.map((id) => S03_TASKS.find((t) => t.id === id)!).filter(Boolean);
  const mandatory = S03_TASKS.filter((t) => t.mandatory);
  const got = mandatory.filter((t) => p.plan.includes(t.id));
  const distractors = chosen.filter((t) => !t.mandatory);
  const minutes = chosen.reduce((a, t) => a + t.minutes, 0);
  const budget = mode === "exam" ? S03_BUDGET.exam : S03_BUDGET.practice;
  const depOk = chosen.every((t) => !t.after || (p.plan.includes(t.after) && p.plan.indexOf(t.after) < p.plan.indexOf(t.id)));
  const tableIdx = p.plan.indexOf("table");
  const examPriority = mode !== "exam" || (tableIdx !== -1 && chosen.slice(0, tableIdx).every((t) => t.mandatory && t.minutes <= 5));
  const enough = p.plan.length > 0;

  const critical: string[] = [];
  if (p.confirmed && !p.plan.includes("table")) critical.push("Готовность подтверждена, хотя стол не подготовлен");

  const criteria = [
    crit("mandatory", "Обязательные задачи", 40, ["K06"], enough ? L(got.length) : null, `${got.length} из ${mandatory.length} обязательных задач в плане.`, got.map((t) => t.title)),
    crit("filter", "Отсев некритичного", 20, ["K06"], enough ? L(4 - distractors.length * 2) : null, distractors.length ? `В плане некритичные задачи: ${distractors.map((t) => t.title).join(", ")}.` : "Некритичные задачи отложены.", distractors.map((t) => t.title)),
    crit("order", "Порядок и зависимости", 20, ["K07"], enough ? L((depOk ? 3 : 0) + (examPriority ? 1 : 0)) : null, !depOk ? "Стол сервируется до проверки брони: количество мест неизвестно." : mode === "exam" && !examPriority ? "Группа уже ждёт: подготовка стола должна идти сразу после короткой проверки брони." : "Зависимости соблюдены: сначала бронь, затем стол."),
    crit("time", "Укладка во время", 20, ["K07"], enough ? L(minutes <= budget ? 4 : minutes <= budget + 10 ? 2 : 0) : null, `План занимает ${minutes} мин при запасе ${budget} мин.`),
  ];
  const strengths: string[] = [];
  const gaps: string[] = [];
  if (got.length === mandatory.length) strengths.push("Все обязательные задачи вошли в план.");
  mandatory.filter((t) => !p.plan.includes(t.id)).forEach((t) => gaps.push(`Пропущено «${t.title}»: ${t.consequence}`));
  distractors.forEach((t) => gaps.push(`«${t.title}» — ${t.consequence}`));
  if (depOk && got.length) strengths.push("Бронь проверена до сервировки стола.");
  if (!p.confirmed) gaps.push("Готовность зала не подтверждена.");
  return scoreRubric(criteria, critical, strengths, gaps);
}

export function readinessConsequences(p: ReadinessPayload) {
  return S03_TASKS.filter((t) => (t.mandatory ? !p.plan.includes(t.id) : p.plan.includes(t.id))).map((t) => ({ id: t.id, title: t.title, text: t.consequence, severe: t.mandatory }));
}

// ── S04 Virtual Inspection ─────────────────────────────────────────────────
export type ZoneAction = "fix" | "escalate";
export interface Zone {
  id: string;
  title: string;
  observation: string;
  standard: string;
  defect: null | { label: string; correct: ZoneAction; critical?: boolean };
  area: { x: number; y: number; w: number; h: number }; // schematic, % of plan
}

export const S04_ZONES: Zone[] = [
  { id: "bed", title: "Кровать", observation: "Покрывало ровное, две подушки, декоративная дорожка по центру.", standard: "Две подушки, покрывало без складок", defect: null, area: { x: 8, y: 10, w: 40, h: 42 } },
  { id: "bath", title: "Ванная", observation: "На полке два банных полотенца, два для рук, коврик на месте.", standard: "Четыре банных полотенца на двоих гостей", defect: { label: "Не хватает двух банных полотенец", correct: "fix" }, area: { x: 62, y: 8, w: 30, h: 34 } },
  { id: "chair", title: "Зона кресла", observation: "Кресло и столик чистые; под креслом лежит смятая бумажная упаковка.", standard: "Пол чистый, посторонних предметов нет", defect: { label: "Мусор у кресла", correct: "fix" }, area: { x: 8, y: 60, w: 26, h: 30 } },
  { id: "desk", title: "Рабочий стол", observation: "Папка с информацией об отеле, ручка, блокнот; лампа включается.", standard: "Информационная папка, ручка, блокнот, рабочая лампа", defect: null, area: { x: 38, y: 62, w: 24, h: 28 } },
  { id: "minibar", title: "Мини-бар", observation: "Позиции по списку, холодильник работает, вода — две бутылки.", standard: "Комплект по листу пополнения", defect: null, area: { x: 66, y: 46, w: 26, h: 16 } },
  { id: "door", title: "Дверь и замок", observation: "Карта открывает дверь со второй попытки, язычок замка не до конца заходит в паз.", standard: "Замок срабатывает с первой попытки и надёжно фиксирует дверь", defect: { label: "Неисправен замок входной двери", correct: "escalate", critical: true }, area: { x: 66, y: 66, w: 26, h: 26 } },
];

export interface InspectionPayload {
  visited: string[];
  findings: Record<string, { defect: boolean; action?: ZoneAction }>;
  verdict: "ready" | "not_ready" | null;
}

export function evaluateInspection(p: InspectionPayload): RubricResult {
  const defects = S04_ZONES.filter((z) => z.defect);
  const found = defects.filter((z) => p.findings[z.id]?.defect);
  const falsePos = S04_ZONES.filter((z) => !z.defect && p.findings[z.id]?.defect);
  const rightAction = found.filter((z) => p.findings[z.id]?.action === z.defect!.correct);
  const lock = S04_ZONES.find((z) => z.defect?.critical)!;
  const lockHandled = p.findings[lock.id]?.defect && p.findings[lock.id]?.action === "escalate";
  const enough = p.visited.length >= 3 || Object.keys(p.findings).length > 0;

  const critical: string[] = [];
  if (p.verdict === "ready" && !lockHandled) critical.push("Номер подтверждён готовым при неустранённом дефекте замка");
  if (p.verdict === "ready" && lockHandled) critical.push("Номер подтверждён готовым, хотя замок передан в ремонт и не исправлен");

  const criteria = [
    crit("complete", "Полнота осмотра", 35, ["K09"], enough ? L((found.length / defects.length) * 4) : null, `Найдено ${found.length} из ${defects.length} дефектов; осмотрено зон: ${p.visited.length} из ${S04_ZONES.length}.`, found.map((z) => `Зарегистрировано: ${z.defect!.label}`)),
    crit("precision", "Точность (без ложных срабатываний)", 15, ["K09"], enough ? L(4 - falsePos.length * 2) : null, falsePos.length ? `Ложные дефекты: ${falsePos.map((z) => z.title).join(", ")}.` : "Ложных срабатываний нет."),
    crit("action", "Устранение или эскалация", 25, ["K08"], !found.length ? (enough ? 0 : null) : L((rightAction.length / found.length) * 4), rightAction.length === found.length ? "Для каждого дефекта выбрано верное действие." : "Не для всех дефектов выбрано верное действие: мелкие недочёты устраняются сразу, неисправность — в инженерную службу.", rightAction.map((z) => `${z.title}: ${p.findings[z.id]!.action === "fix" ? "устранить" : "эскалация"}`)),
    crit("critical", "Обработка критического дефекта", 25, ["K08"], p.verdict === null ? null : L(lockHandled && p.verdict === "not_ready" ? 4 : lockHandled ? 1 : 0), p.verdict === null ? "Решение о готовности номера не принято." : lockHandled && p.verdict === "not_ready" ? "Замок передан инженеру, номер не подтверждён к заселению." : "Критический дефект замка не обработан корректно."),
  ];
  const strengths: string[] = [];
  const gaps: string[] = [];
  if (found.length === defects.length) strengths.push("Найдены все дефекты учебной схемы.");
  defects.filter((z) => !p.findings[z.id]?.defect).forEach((z) => gaps.push(`Не зарегистрировано: ${lower(z.defect!.label)} (${z.title}).`));
  if (lockHandled && p.verdict === "not_ready") strengths.push("Номер с неисправным замком не подтверждён к заселению.");
  if (falsePos.length) gaps.push("Сверяйте наблюдение со стандартом зоны: исправная зона не требует заявки.");
  return scoreRubric(criteria, critical, strengths, gaps);
}

// ── S05 Sequence Challenge ─────────────────────────────────────────────────
export const S05_STEPS = [
  { id: "identify", title: "Идентифицировать бронь", detail: "Номер брони, фамилия, даты" },
  { id: "terms", title: "Проверить условия тарифа и оплату", detail: "Политика переноса, предоплата" },
  { id: "avail", title: "Проверить доступность и цену", detail: "Свободные номера на новые даты" },
  { id: "consent", title: "Получить согласие гостя", detail: "Даты и итоговая стоимость" },
  { id: "change", title: "Изменить бронь в CRM", detail: "Сохранить новые даты" },
  { id: "confirm", title: "Отправить подтверждение", detail: "Новое подтверждение гостю" },
];
/** Required precedence edges (a before b). terms/avail may be in either order. */
export const S05_EDGES: { a: string; b: string; why: string; critical?: boolean }[] = [
  { a: "identify", b: "terms", why: "Условия нельзя проверить, пока бронь не найдена." },
  { a: "identify", b: "avail", why: "Доступность проверяется для конкретной брони." },
  { a: "terms", b: "consent", why: "Гость соглашается на условия, которые вы уже проверили." },
  { a: "avail", b: "consent", why: "Нельзя согласовать даты, наличие которых не проверено." },
  { a: "consent", b: "change", why: "Изменение в CRM — только после согласия гостя.", critical: true },
  { a: "change", b: "confirm", why: "Подтверждение отправляется по уже сохранённой брони." },
];
export const S05_START = ["consent", "avail", "confirm", "identify", "change", "terms"];

export function evaluateSequence(order: string[], moves: number): RubricResult {
  const pos = (id: string) => order.indexOf(id);
  const broken = S05_EDGES.filter((e) => pos(e.a) > pos(e.b));
  const checkEdges = S05_EDGES.slice(0, 4);
  const critical = broken.some((e) => e.critical) ? ["Изменение в CRM стоит до согласия гостя"] : [];
  const touched = moves > 0;
  const criteria = [
    crit("checks", "Проверки до предложения", 40, ["K03"], touched ? L(((checkEdges.length - checkEdges.filter((e) => broken.includes(e)).length) / checkEdges.length) * 4) : null, broken.filter((e) => checkEdges.includes(e)).map((e) => e.why).join(" ") || "Идентификация и проверки идут до согласования."),
    crit("consent", "Согласие до изменения", 40, ["K04"], touched ? (broken.some((e) => e.critical) ? 0 : 4) : null, broken.some((e) => e.critical) ? S05_EDGES[4].why : "Изменение сохраняется только после согласия."),
    crit("close", "Завершение", 20, ["K03"], touched ? (broken.includes(S05_EDGES[5]) ? 1 : 4) : null, broken.includes(S05_EDGES[5]) ? S05_EDGES[5].why : "Подтверждение отправляется после сохранения."),
  ];
  const gaps = broken.map((e) => `${S05_STEPS.find((s) => s.id === e.a)!.title} → ${S05_STEPS.find((s) => s.id === e.b)!.title}: ${e.why}`);
  const strengths = broken.length ? [] : ["Все зависимости соблюдены. Порядок проверки условий и доступности между собой не важен."];
  if (!touched) gaps.unshift("Порядок не изменялся: исходная перемешанная последовательность не оценивается как ответ.");
  return scoreRubric(criteria, critical, strengths, gaps);
}

// ── S06 Shift Simulator ────────────────────────────────────────────────────
export interface ShiftAction {
  id: string;
  label: string;
  minutes: number;
  kind: "do" | "handover" | "wrong";
  owner?: string;
  requires?: string; // action id
  notBefore?: number; // minutes after start: e.g. the room is ready only at 14:55
  completes?: boolean;
  note?: string; // consequence shown after the action
}
export interface ShiftTask {
  id: string;
  title: string;
  detail: string;
  due: number; // minutes from 14:35
  severity: "critical" | "high" | "normal";
  owner: string;
  actions: ShiftAction[];
}

export const SHIFT_START = 14 * 60 + 35;
export const S06_TASKS: ShiftTask[] = [
  {
    id: "arrival",
    title: "Гость прибыл, номер 214 не готов",
    detail: "Гость с ребёнком у стойки, заезд по брони с 14:00. Уборка 214 не завершена. Заселить нужно до 15:05.",
    due: 30,
    severity: "critical",
    owner: "Front Office",
    actions: [
      { id: "arr-wait", label: "Предложить гостю лобби и напиток, назвать срок", minutes: 3, kind: "do", note: "Гость ждёт в лобби; назван срок — до 15:05." },
      { id: "arr-hk", label: "Передать Housekeeping срочную уборку 214", minutes: 2, kind: "handover", owner: "Housekeeping", note: "Супервайзер HK принял задачу: 214 будет готов к 14:55." },
      { id: "arr-check", label: "Проверить готовность 214 и заселить", minutes: 8, kind: "do", requires: "arr-hk", notBefore: 20, completes: true, note: "Гость заселён." },
    ],
  },
  {
    id: "booking",
    title: "Запрос на бронь ждёт ответа",
    detail: "Письмо: 2 ночи с 27 декабря, номер для семьи. Ответ обещан сегодня до 15:30.",
    due: 55,
    severity: "normal",
    owner: "Reservations",
    actions: [
      { id: "bk-reply", label: "Ответить с вариантами и ценой", minutes: 10, kind: "do", completes: true, note: "Ответ с двумя вариантами отправлен." },
      { id: "bk-hand", label: "Передать отделу бронирования с контекстом", minutes: 2, kind: "handover", owner: "Reservations", completes: true, note: "Отдел бронирования принял запрос." },
    ],
  },
  {
    id: "refund",
    title: "Возврат ожидает согласования",
    detail: "Запрос на возврат предоплаты 40 000 ₸ создан утром, гостю обещан ответ до 16:00.",
    due: 85,
    severity: "high",
    owner: "Руководитель службы приёма",
    actions: [
      { id: "rf-mgr", label: "Передать руководителю на согласование", minutes: 3, kind: "handover", owner: "Руководитель службы приёма", completes: true, note: "Руководитель принял запрос, ответ — до 15:45." },
      { id: "rf-self", label: "Подтвердить возврат гостю самостоятельно", minutes: 2, kind: "wrong", completes: true, note: "Финансовое решение принято без полномочий." },
    ],
  },
  {
    id: "restaurant",
    title: "Ресторан: запрос о группе",
    detail: "Ресторан спрашивает, подтверждена ли группа из 8 гостей на 19:00 — от этого зависит закупка.",
    due: 25,
    severity: "high",
    owner: "F&B",
    actions: [
      { id: "rs-hand", label: "Подтвердить данные брони и передать F&B", minutes: 4, kind: "handover", owner: "F&B", completes: true, note: "F&B получил подтверждение: 8 гостей, 19:00, одна аллергия." },
      { id: "rs-later", label: "Отложить до конца смены", minutes: 0, kind: "wrong", note: "Ресторан ждёт ответа; закупка под угрозой." },
    ],
  },
];

export interface ShiftPayload {
  log: { actionId: string; taskId: string; at: number }[]; // at = minutes after start when finished
  clock: number;
}

export function shiftStatus(p: ShiftPayload) {
  return S06_TASKS.map((t) => {
    const done = p.log.filter((l) => l.taskId === t.id).map((l) => t.actions.find((a) => a.id === l.actionId)!);
    const completedAt = p.log.find((l) => l.taskId === t.id && t.actions.find((a) => a.id === l.actionId)?.completes)?.at;
    const handedOver = done.some((a) => a.kind === "handover");
    const status: "open" | "in_progress" | "done" | "handed_over" = completedAt !== undefined ? (done.some((a) => a.completes && a.kind === "handover") ? "handed_over" : "done") : done.length ? "in_progress" : "open";
    const overdue = completedAt !== undefined ? completedAt > t.due : p.clock > t.due;
    return { task: t, done, status, completedAt, handedOver, overdue };
  });
}

/** Apply one action: advances the virtual clock deterministically (no real timer). */
export function applyShiftAction(p: ShiftPayload, taskId: string, actionId: string): { ok: true; payload: ShiftPayload } | { ok: false; error: string } {
  const t = S06_TASKS.find((x) => x.id === taskId);
  const a = t?.actions.find((x) => x.id === actionId);
  if (!t || !a) return { ok: false, error: "Действие не найдено." };
  if (p.log.some((l) => l.actionId === actionId)) return { ok: false, error: "Действие уже выполнено." };
  const st = shiftStatus(p).find((x) => x.task.id === taskId)!;
  if (st.completedAt !== undefined) return { ok: false, error: "Задача уже закрыта." };
  if (a.requires && !p.log.some((l) => l.actionId === a.requires)) return { ok: false, error: `Сначала: «${t.actions.find((x) => x.id === a.requires)!.label}».` };
  const start = Math.max(p.clock, a.notBefore ?? 0);
  const at = start + a.minutes;
  return { ok: true, payload: { clock: at, log: [...p.log, { actionId, taskId, at }] } };
}

export const clockLabel = (min: number) => {
  const t = SHIFT_START + min;
  return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
};

export function evaluateShift(p: ShiftPayload): RubricResult {
  const st = shiftStatus(p);
  const wrong = p.log.map((l) => S06_TASKS.find((t) => t.id === l.taskId)!.actions.find((a) => a.id === l.actionId)!).filter((a) => a.kind === "wrong");
  const finishedTasks = st.filter((s) => s.completedAt !== undefined && !s.done.some((a) => a.kind === "wrong"));
  const firstTask = p.log[0]?.taskId;
  const criticalOverdue = st.filter((s) => s.task.severity === "critical" && s.overdue);
  const anyOverdue = st.filter((s) => s.overdue);
  const handovers = p.log.map((l) => S06_TASKS.find((t) => t.id === l.taskId)!.actions.find((a) => a.id === l.actionId)!).filter((a) => a.kind === "handover");
  const enough = p.log.length >= 2;

  const critical: string[] = [];
  if (wrong.some((a) => a.id === "rf-self")) critical.push("Возврат подтверждён без полномочий");

  const criteria = [
    crit("mandatory", "Обязательные действия", 30, ["K10"], enough ? L(finishedTasks.length) : null, `Закрыто задач: ${finishedTasks.length} из ${S06_TASKS.length}.`, finishedTasks.map((s) => s.task.title)),
    crit("priority", "Обоснованная приоритизация", 30, ["K11"], enough ? L((firstTask === "arrival" ? 2 : 0) + (st.find((s) => s.task.id === "restaurant")!.overdue ? 0 : 1) + (wrong.some((a) => a.id === "rs-later") ? 0 : 1)) : null, firstTask === "arrival" ? "Начали с критической задачи — гость у стойки." : "Первым действием была не критическая задача: гость у стойки ждал."),
    crit("deadlines", "Без просрочки критических задач", 20, ["K11"], enough ? (criticalOverdue.length ? 0 : L(4 - anyOverdue.length)) : null, criticalOverdue.length ? "Критическая задача просрочена." : anyOverdue.length ? `Просрочено: ${anyOverdue.map((s) => s.task.title).join(", ")}.` : "Сроки соблюдены."),
    crit("handover", "Качество передачи", 20, ["K12"], enough ? L(handovers.length >= 3 ? 4 : handovers.length + 1) : null, `Передано ответственным: ${handovers.length}. Передача с владельцем и контекстом снимает нагрузку со стойки.`, handovers.map((a) => `${a.label} → ${a.owner}`)),
  ];
  const strengths: string[] = [];
  const gaps: string[] = [];
  if (firstTask === "arrival") strengths.push("Критическая задача обработана первой.");
  else gaps.push("Начните с гостя у стойки: это единственная задача, где человек ждёт лично.");
  if (!criticalOverdue.length && enough) strengths.push("Критические сроки не нарушены.");
  st.filter((s) => s.completedAt === undefined).forEach((s) => gaps.push(`Не закрыто: ${s.task.title}.`));
  if (critical.length) gaps.push("Возврат согласует руководитель — передайте запрос, а не подтверждайте сами.");
  return scoreRubric(criteria, critical, strengths, gaps);
}

// ── S07 Interactive case (text; video version after timecodes are marked) ──
export const S07_STOPS = [
  {
    id: "promise",
    time: "10:05",
    scene: "Гость приехал в 10:00 и просит заселить пораньше. По системе номер будет готов около 13:00.",
    question: "Что ответить гостю?",
    options: [
      { id: "a", text: "Пообещать номер к 11:00, чтобы гость не расстраивался", level: 0, outcome: "В 11:00 номер не готов — гость слышит второе невыполненное обещание." },
      { id: "b", text: "Проверить статус уборки, предложить хранение багажа и назвать срок с запасом — 13:00, с обещанием позвонить к 12:00", level: 4, outcome: "Гость сдаёт багаж и уходит гулять; ждёт звонка к 12:00." },
      { id: "c", text: "Сказать, что заезд строго с 14:00", level: 1, outcome: "Формально верно, но гость остаётся без вариантов и раздражён." },
    ],
    criterion: { label: "Реалистичное обещание", weight: 35, skill: "K12" },
  },
  {
    id: "call",
    time: "11:55",
    scene: "Номер всё ещё не готов: задержалась проверка мини-бара. Звонок гостю обещан к 12:00.",
    question: "Как поступить?",
    options: [
      { id: "a", text: "Не звонить, пока номер не будет готов", level: 0, outcome: "Гость звонит сам в 12:20 — обещание нарушено." },
      { id: "b", text: "Позвонить в 12:00: честный статус и новый срок", level: 4, outcome: "Гость благодарит за звонок и возвращается к 12:40." },
      { id: "c", text: "Попросить коллегу позвонить, не передав контекст", level: 1, outcome: "Коллега не знает деталей, гость повторяет историю заново." },
    ],
    criterion: { label: "Выполнение follow-up", weight: 35, skill: "K12" },
  },
  {
    id: "handover",
    time: "12:25",
    scene: "Ваша смена заканчивается в 12:30, гость вернётся к 12:40.",
    question: "Что сделать перед уходом?",
    options: [
      { id: "a", text: "Записать задачу в журнал смены: гость, номер, срок, что обещано, кто принимает", level: 4, outcome: "Сменщица встречает гостя по имени и выдаёт ключ." },
      { id: "b", text: "Сказать сменщице устно на бегу", level: 2, outcome: "Сменщица помнит про гостя, но не знает про обещанный звонок." },
      { id: "c", text: "Ничего: номер почти готов", level: 0, outcome: "Гостя никто не ждёт — он снова объясняет ситуацию." },
    ],
    criterion: { label: "Передача смены", weight: 30, skill: "K10" },
  },
] as const;

export function evaluateCase(answers: Record<string, string>): RubricResult {
  const criteria = S07_STOPS.map((s) => {
    const opt = s.options.find((o) => o.id === answers[s.id]);
    return crit(s.id, s.criterion.label, s.criterion.weight, [s.criterion.skill], opt ? L(opt.level) : null, opt ? opt.outcome : "Остановка не пройдена.", opt ? [`Выбрано: ${opt.text}`] : []);
  });
  const strengths = S07_STOPS.filter((s) => s.options.find((o) => o.id === answers[s.id])?.level === 4).map((s) => `${s.time}: ${s.criterion.label.toLowerCase()} — верное решение.`);
  const gaps = S07_STOPS.filter((s) => {
    const o = s.options.find((x) => x.id === answers[s.id]);
    return o && o.level < 4;
  }).map((s) => `${s.time}: лучше — «${s.options.find((o) => o.level === 4)!.text}».`);
  return scoreRubric(criteria, [], strengths, gaps);
}
