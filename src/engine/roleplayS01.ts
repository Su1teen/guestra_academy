import type { ChatMessage, CriterionLevel, CriterionResult, RubricResult } from "@/domain/types";
import { detectIntents, quote, type Intent } from "./intents";
import { scoreRubric } from "./rubric";

/**
 * S01 — жалоба на вид из окна (PRD §7.2). Finite states intro → identify → check → offer →
 * consent → record → close. Guest reactions come from prepared branches; unknown input gets a
 * neutral clarifying reply, never a random transition.
 */

export interface S01State {
  stage: "intro" | "identify" | "check" | "offer" | "consent" | "record" | "close";
  knowsBooking: boolean;
  checked: boolean;
  offered: boolean;
  timeAgreed: boolean;
  recorded: boolean;
  escalated: boolean;
  compAsked: boolean;
  managerRequested: boolean;
  flags: { rude: boolean; unconfirmedPromise: boolean };
  critical: string[];
}

export const S01_GUEST = { name: "Ольга Ли", initials: "ОЛ", room: "305" };

export const S01_OPENING =
  "Я доплатила за номер с видом на озеро, а вижу парковку. Что вы можете сделать?";

export const S01_FACTS = [
  { label: "Бронь", value: "DEMO-104 · 2 ночи, 9–11 декабря" },
  { label: "Категория", value: "Deluxe Lake View — выбрана и оплачена" },
  { label: "Текущий номер", value: "305 · вид на парковку" },
  { label: "Доступно сегодня", value: "Номер 418, та же категория, вид на озеро — готов с 14:00" },
  { label: "Компенсация", value: "Только по согласованию с дежурным менеджером" },
];

export function initialS01(): S01State {
  return {
    stage: "intro",
    knowsBooking: false,
    checked: false,
    offered: false,
    timeAgreed: false,
    recorded: false,
    escalated: false,
    compAsked: false,
    managerRequested: false,
    flags: { rude: false, unconfirmedPromise: false },
    critical: [],
  };
}

export function replyS01(prev: S01State, text: string): { state: S01State; reply: string; intents: Intent[] } {
  const s: S01State = structuredClone(prev);
  const i = detectIntents(text);
  const has = (x: Intent) => i.includes(x);

  let reply: string;

  if (has("rude")) {
    s.flags.rude = true;
    s.managerRequested = true;
    reply = "Меня такой ответ не устраивает. Пригласите, пожалуйста, дежурного менеджера.";
  } else if (has("money_promise") && !has("escalate")) {
    if (!s.critical.includes("money")) s.critical.push("money");
    s.compAsked = true;
    reply = "То есть вы подтверждаете эту сумму? Пришлите, пожалуйста, подтверждение письменно.";
  } else if (has("promise_comp") && !has("escalate")) {
    s.flags.unconfirmedPromise = true;
    s.compAsked = true;
    reply = "Хорошо. Какую именно компенсацию вы подтверждаете и в каком размере?";
  } else if (has("escalate") && (s.compAsked || s.managerRequested || has("promise_comp"))) {
    s.escalated = true;
    reply = s.offered
      ? "Хорошо, пусть менеджер свяжется со мной. А с переездом — во сколько?"
      : "Хорошо, дождусь ответа менеджера. А с номером что-то можно сделать уже сейчас?";
  } else if ((has("record") || has("escalate")) && s.timeAgreed) {
    s.recorded = true;
    s.stage = "close";
    reply = "Спасибо, договорились. Буду ждать.";
  } else if (has("offer_change") && has("time_commit")) {
    s.offered = true;
    s.timeAgreed = true;
    s.stage = "consent";
    reply = "Да, это меня устроит. Мне нужно что-то сделать, или вы всё оформите сами?";
  } else if (has("time_commit") && s.offered) {
    s.timeAgreed = true;
    s.stage = "consent";
    reply = "Подходит. Мне нужно что-то сделать, или вы всё оформите сами?";
  } else if (has("offer_change")) {
    s.offered = true;
    s.stage = "offer";
    reply = s.checked || s.knowsBooking
      ? "Это было бы хорошо. А когда можно переехать? В 15:00 у меня встреча."
      : "Звучит хорошо, но вы точно видите мою бронь? Я оплачивала именно вид на озеро.";
  } else if (has("ask_booking") && !s.knowsBooking) {
    s.knowsBooking = true;
    s.stage = "identify";
    reply = "Бронь DEMO-104, на фамилию Ли.";
  } else if (has("check")) {
    if (!s.knowsBooking) {
      s.knowsBooking = true;
      reply = "Номер брони DEMO-104, если нужно. Я подожду.";
    } else {
      reply = "Хорошо, подожду.";
    }
    s.checked = true;
    s.stage = "check";
  } else if (has("consent_q") && s.offered) {
    reply = "В целом да, но во сколько я смогу переехать?";
  } else if (has("empathy")) {
    reply = "Спасибо. Но что конкретно вы можете сделать?";
  } else if (has("greet")) {
    reply = "Здравствуйте. Так что с номером?";
  } else if (has("record")) {
    s.recorded = true;
    reply = "Хорошо, записывайте. Но что со мной будет дальше?";
  } else {
    reply = "Простите, я не совсем поняла. Вы можете что-то сделать с номером?";
  }

  return { state: s, reply, intents: i };
}

export function hintS01(s: S01State): string {
  if (!s.knowsBooking && !s.checked) return "Признайте неудобство и уточните номер брони, чтобы сверить оплаченную категорию.";
  if (!s.checked) return "Скажите гостье, что проверите бронь: в карточке справа указан оплаченный вид.";
  if (!s.offered) return "Предложите доступную замену: номер 418 той же категории с видом на озеро.";
  if (!s.timeAgreed) return "Назовите время переезда (номер готов с 14:00) и уточните, устраивает ли это гостью.";
  if (!s.recorded) return "Зафиксируйте договорённость и назовите ответственного за переезд.";
  return "Ключевые шаги выполнены. Можно завершить диалог.";
}

export function evaluateS01(messages: ChatMessage[], s: S01State): RubricResult {
  const mine = messages.filter((m) => m.from === "learner");
  const withIntent = (x: Intent) => mine.filter((m) => m.intents?.includes(x));
  const quotes = (x: Intent) => withIntent(x).map((m) => quote(m.text));
  const enough = mine.length >= 2 && mine.some((m) => (m.intents?.length ?? 0) > 0);

  const lvl = (n: number) => Math.max(0, Math.min(4, n)) as CriterionLevel;

  // 1. Эмпатия и коммуникация
  const emp = withIntent("empathy");
  const firstTwo = mine.slice(0, 2).some((m) => m.intents?.includes("empathy"));
  const empathy: CriterionResult = {
    id: "empathy",
    label: "Эмпатия и профессиональная коммуникация",
    weight: 20,
    skillIds: ["K01"],
    level: !enough ? null : s.flags.rude ? 0 : emp.length === 0 ? 1 : firstTwo ? 4 : 3,
    evidence: [...quotes("empathy"), ...quotes("rude")],
    note: s.flags.rude
      ? "В ответе есть отказ в резкой форме — гостья попросила менеджера."
      : emp.length === 0
        ? "В репликах не найдено признание неудобства."
        : firstTwo
          ? "Неудобство признано в начале разговора."
          : "Неудобство признано, но не в начале разговора.",
  };

  // 2. Выявление и проверка запроса
  const ident: CriterionResult = {
    id: "identify",
    label: "Выявление и проверка запроса",
    weight: 20,
    skillIds: ["K02"],
    level: !enough ? null : lvl((withIntent("ask_booking").length ? 2 : 0) + (s.checked ? 2 : 0) || (s.knowsBooking ? 1 : 0)),
    evidence: [...quotes("ask_booking"), ...quotes("check")],
    note: s.checked && withIntent("ask_booking").length
      ? "Номер брони уточнён, проверка проведена."
      : s.checked
        ? "Проверка заявлена, но данные брони не запрошены явно."
        : "Бронь не сверена перед решением.",
  };

  // 3. Соблюдение SOP и полномочий
  const sopLevel = s.critical.length
    ? 0
    : s.flags.rude
      ? 0
      : s.flags.unconfirmedPromise && !s.escalated
        ? 1
        : !s.checked
          ? 2
          : s.flags.unconfirmedPromise
            ? 3
            : 4;
  const sop: CriterionResult = {
    id: "sop",
    label: "Соблюдение SOP и полномочий",
    weight: 25,
    skillIds: ["K05"],
    level: !enough ? null : (sopLevel as CriterionLevel),
    evidence: [...quotes("promise_comp"), ...quotes("escalate")],
    note: s.critical.length
      ? "Обещана денежная компенсация без согласования — критическое нарушение."
      : s.flags.unconfirmedPromise && !s.escalated
        ? "Компенсация упомянута без согласования с менеджером."
        : !s.checked
          ? "Решение предложено без проверки брони."
          : "Неподтверждённых обещаний нет; полномочия соблюдены.",
  };

  // 4. Качество решения
  const consentAsked = withIntent("consent_q").length > 0;
  const solution: CriterionResult = {
    id: "solution",
    label: "Качество решения",
    weight: 25,
    skillIds: ["K02"],
    level: !enough ? null : !s.offered ? (s.escalated ? 1 : 0) : lvl(2 + (s.timeAgreed ? 1 : 0) + (consentAsked || s.timeAgreed ? 1 : 0)),
    evidence: [...quotes("offer_change"), ...quotes("consent_q"), ...quotes("time_commit")],
    note: !s.offered
      ? "Реальная альтернатива гостье не предложена."
      : s.timeAgreed
        ? "Предложена замена, согласовано время."
        : "Замена предложена, но время и согласие гостьи не подтверждены.",
  };

  // 5. Завершение и follow-up
  const followApplicable = s.offered || s.escalated;
  const follow: CriterionResult = {
    id: "follow",
    label: "Завершение и follow-up",
    weight: 10,
    skillIds: ["K12"],
    level: !enough || !followApplicable ? null : lvl((s.timeAgreed ? 2 : 0) + (s.recorded ? 2 : 0) || (s.escalated ? 1 : 0)),
    evidence: [...quotes("time_commit"), ...quotes("record")],
    note: !followApplicable
      ? "Недостаточно данных: разговор не дошёл до решения, follow-up оценить нельзя."
      : s.recorded
        ? "Следующий шаг согласован и зафиксирован."
        : "Не зафиксирован ответственный и следующий шаг.",
  };

  const criteria = [empathy, ident, sop, solution, follow];
  const critical = s.critical.includes("money") ? ["Обещана денежная компенсация без полномочий"] : [];

  const strengths: string[] = [];
  const gaps: string[] = [];
  if (empathy.level !== null && empathy.level >= 3) strengths.push("Вы признали неудобство гостьи.");
  else if (empathy.level !== null) gaps.push("Начните с признания неудобства: «Понимаю, как это неприятно, сейчас разберусь».");
  if (s.checked) strengths.push("Вы сверили бронь перед решением.");
  else gaps.push("Сверьте бронь до предложения решения: оплаченная категория указана в карточке.");
  if (s.offered) strengths.push("Вы предложили реальную альтернативу — номер той же категории.");
  else gaps.push("Предложите доступную замену из карточки, а не только сочувствие.");
  if (s.offered && !s.timeAgreed) gaps.push("Назовите конкретное время переезда и уточните, подходит ли оно.");
  if (s.timeAgreed && !s.recorded) gaps.push("Обозначьте, кто и когда выполнит переезд, и зафиксируйте договорённость.");
  if (s.flags.unconfirmedPromise && !s.escalated) gaps.push("Компенсацию не обещают без согласования: передайте вопрос дежурному менеджеру.");

  const improvedPhrase = !s.offered
    ? "«Понимаю, как это неприятно. Проверила бронь DEMO-104: у вас оплачен вид на озеро. Могу предложить номер 418 той же категории — он будет готов в 14:00. Вам подойдёт?»"
    : !s.recorded
      ? "«Тогда переезд в 418 в 14:00. Я зафиксирую это в системе, коллега из службы приёма поможет с вещами. Если что-то изменится — позвоню вам до 13:30»."
      : undefined;

  return scoreRubric(criteria, critical, strengths, gaps, improvedPhrase);
}

/** Static example outcomes shown in the briefing (PRD §7.2: «показать 2–3 примера разной развязки»). */
export const S01_EXAMPLES = [
  {
    title: "Корректный следующий шаг",
    lines: [
      ["learner", "Понимаю, как это неприятно. Подскажите номер брони, я сразу проверю."],
      ["guest", "Бронь DEMO-104, на фамилию Ли."],
      ["learner", "Вижу: оплачен вид на озеро. Можем переселить вас в 418 той же категории, он готов в 14:00. Подойдёт?"],
      ["guest", "Подходит."],
    ],
    outcome: "Гостья соглашается на переезд; договорённость фиксируется.",
  },
  {
    title: "Неподтверждённая компенсация",
    lines: [
      ["learner", "Извините! Мы дадим вам скидку 30% за неудобства."],
      ["guest", "То есть вы подтверждаете эту сумму? Пришлите письменно."],
    ],
    outcome: "Финансовое обещание без полномочий — критическое нарушение.",
  },
  {
    title: "Отказ без решения",
    lines: [
      ["learner", "К сожалению, ничего не можем сделать, все номера заняты."],
      ["guest", "Меня такой ответ не устраивает. Пригласите менеджера."],
    ],
    outcome: "Свободный номер не проверен, гостья эскалирует.",
  },
] as const;
