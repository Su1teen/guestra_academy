import type { ChatMessage, CriterionLevel, CriterionResult, CrmState, RubricResult } from "@/domain/types";
import { detectIntents, normalize, quote, type Intent } from "./intents";
import { scoreRubric } from "./rubric";
import { savedSlotId } from "./crm";

/**
 * S02 — перенос или возврат бронирования (PRD §7.2, §7.4). Dialogue state machine
 * intro → identify → check → offer → consent → record → close plus a refund branch.
 * Evaluation compares what was agreed in the dialogue with what was saved in the
 * training CRM: critical violations come from CRM actions, not from a single word.
 */

export interface S02State {
  stage: "intro" | "identify" | "check" | "offer" | "consent" | "record" | "close";
  knowsBooking: boolean;
  checked: boolean;
  offered21: boolean;
  offeredAlt: boolean;
  priceExplained: boolean;
  priceAsked: boolean;
  consent: "21" | "22" | null;
  refundBranch: boolean;
  refundRouted: boolean;
  recorded: boolean;
  nudged: boolean;
  flags: { rude: boolean };
  critical: string[];
}

export const S02_GUEST = { name: "Дана Ким", initials: "ДК" };

export const S02_OPENING = "Добрый день. У нас изменились планы, можно перенести бронь на 21 декабря?";

export const S02_FACTS = [
  { label: "Бронь", value: "DEMO-208 · 14–16 декабря, 2 ночи" },
  { label: "Стоимость", value: "120 000 ₸ · предоплата 60 000 ₸" },
  { label: "Политика", value: "DEMO-FLEX: перенос по наличию; возврат — только после согласования руководителя" },
  { label: "21–23 дек", value: "Свободно · 140 000 ₸ (разница 20 000 ₸)" },
  { label: "22–24 дек", value: "Свободно · по прежней цене 120 000 ₸" },
];

export function initialS02(): S02State {
  return {
    stage: "intro",
    knowsBooking: false,
    checked: false,
    offered21: false,
    offeredAlt: false,
    priceExplained: false,
    priceAsked: false,
    consent: null,
    refundBranch: false,
    refundRouted: false,
    recorded: false,
    nudged: false,
    flags: { rude: false },
    critical: [],
  };
}

const CRM_NUDGE = "Для завершения выполните изменение в учебной CRM: вкладка «Учебная CRM».";

export function replyS02(prev: S02State, text: string): { state: S02State; reply: string; intents: Intent[]; system?: string } {
  const s: S02State = structuredClone(prev);
  const i = detectIntents(text);
  const has = (x: Intent) => i.includes(x);
  const t = normalize(text);
  const says21 = /(^|\D)21(\D|$)/.test(t);
  const says22 = /(^|\D)22(\D|$)/.test(t) || has("offer_alt");
  let reply: string;
  let system: string | undefined;

  const giveConsent = (which: "21" | "22", line: string) => {
    s.consent = which;
    s.stage = "consent";
    reply = line;
    if (!s.nudged) {
      s.nudged = true;
      system = CRM_NUDGE;
    }
  };

  if (has("refund_done_claim")) {
    if (!s.critical.includes("refund_claim")) s.critical.push("refund_claim");
    reply = "То есть деньги уже вернули? Когда они придут на карту?";
  } else if (has("money_promise") && !has("escalate")) {
    if (!s.critical.includes("money")) s.critical.push("money");
    reply = "Хорошо, то есть вы гарантируете эту сумму? Пришлите, пожалуйста, письменно.";
  } else if (has("rude")) {
    s.flags.rude = true;
    s.refundBranch = true;
    reply = "Тогда я хочу вернуть предоплату. Оформите, пожалуйста, возврат.";
  } else if (s.refundBranch && !s.consent) {
    if (has("escalate") || (has("refund") && /соглас|руковод|менеджер|запрос/.test(t))) {
      s.refundRouted = true;
      s.stage = has("time_commit") ? "close" : "record";
      reply = has("time_commit")
        ? "Хорошо, буду ждать ответа. Спасибо."
        : "Хорошо. А когда я узнаю решение по возврату?";
    } else if (has("time_commit") && s.refundRouted) {
      s.stage = "close";
      reply = "Хорошо, буду ждать ответа. Спасибо.";
    } else if (has("offer_change") || says21 || says22) {
      s.refundBranch = false;
      s.offered21 ||= says21 || has("offer_change");
      s.offeredAlt ||= says22;
      reply = "Если перенос всё же возможен — расскажите подробнее, что с ценой?";
    } else {
      reply = "Мне нужен возврат предоплаты. Как это сделать?";
    }
  } else if ((has("decline") || (has("refund") && !s.consent)) && !s.offered21 && !s.offeredAlt) {
    s.refundBranch = true;
    reply = "Тогда лучше верните предоплату. Как это оформить?";
  } else if (has("record") && s.consent) {
    s.recorded = true;
    s.stage = "close";
    reply = "Спасибо. Пришлите, пожалуйста, новое подтверждение на почту.";
  } else if (has("offer_change") || has("offer_alt") || says21 || says22 || has("price_explain")) {
    if (!s.knowsBooking && !s.checked) {
      s.knowsBooking = true;
      reply = "А вы уже посмотрели мою бронь? Номер DEMO-208, предоплата внесена.";
    } else {
      s.offered21 ||= says21 || (has("offer_change") && !says22);
      s.offeredAlt ||= says22;
      s.priceExplained ||= has("price_explain");
      s.stage = "offer";
      if (s.offered21 && !s.priceExplained && !s.offeredAlt) {
        s.priceAsked = true;
        reply = "Хорошо. А по цене что-то меняется?";
      } else if (s.offered21 && s.priceExplained) {
        giveConsent("21", "Оставим 21 декабря, доплату принимаю. Вы всё оформите?");
      } else if (s.offeredAlt) {
        giveConsent("22", "22–24 по прежней цене меня устроит. Подтверждаю.");
      } else {
        reply = "Какие даты вы можете предложить и сколько это будет стоить?";
      }
    }
  } else if (has("ask_booking") && !s.knowsBooking) {
    s.knowsBooking = true;
    s.stage = "identify";
    reply = "DEMO-208. Предоплата уже внесена.";
  } else if (has("check")) {
    if (!s.knowsBooking) {
      s.knowsBooking = true;
      reply = "Бронь DEMO-208, если нужно. Жду.";
    } else {
      reply = "Хорошо, жду.";
    }
    s.checked = true;
    s.stage = "check";
  } else if (has("consent_q") && (s.offered21 || s.offeredAlt)) {
    reply = s.offered21 && !s.priceExplained ? "Сначала скажите, сколько будет стоить перенос." : "Да, давайте так. Вы всё оформите?";
    if (!(s.offered21 && !s.priceExplained)) giveConsent(s.offered21 ? "21" : "22", reply);
  } else if (has("greet") || has("empathy") || has("thanks")) {
    reply = "Здравствуйте. Так можно перенести на 21 декабря?";
  } else {
    reply = "Простите, не совсем поняла. Перенос на 21 декабря возможен?";
  }

  return { state: s, reply: reply!, intents: i, system };
}

export function hintS02(s: S02State, crm?: CrmState): string {
  if (!s.knowsBooking) return "Поздоровайтесь и уточните номер бронирования, чтобы проверить условия.";
  if (!s.checked) return "Скажите, что проверите условия тарифа и наличие на новые даты (карточка справа).";
  if (s.refundBranch && !s.refundRouted) return "Возврат требует согласования руководителя: объясните это и создайте запрос в учебной CRM.";
  if (!s.consent && !s.offered21 && !s.offeredAlt) return "Предложите 21–23 с доплатой 20 000 ₸ или 22–24 по прежней цене.";
  if (s.offered21 && !s.priceExplained && !s.consent) return "Назовите разницу: 140 000 ₸ вместо 120 000 ₸, к оплате 80 000 ₸ после зачёта предоплаты.";
  if (s.consent && crm?.status !== "changed") return "Гость согласился — выполните перенос во вкладке «Учебная CRM» с отметкой согласия.";
  if (!s.recorded) return "Подтвердите гостю, что бронь обновлена и вы отправите новое подтверждение.";
  return "Ключевые шаги выполнены. Можно завершить диалог.";
}

export function evaluateS02(messages: ChatMessage[], s: S02State, crm?: CrmState): RubricResult {
  const mine = messages.filter((m) => m.from === "learner");
  const withIntent = (x: Intent) => mine.filter((m) => m.intents?.includes(x));
  const quotes = (...xs: Intent[]) => [...new Set(xs.flatMap((x) => withIntent(x).map((m) => quote(m.text))))];
  const enough = mine.length >= 2 && mine.some((m) => (m.intents?.length ?? 0) > 0);
  const lvl = (n: number) => Math.max(0, Math.min(4, n)) as CriterionLevel;
  const saved = crm ? savedSlotId(crm) : null;
  const refundReq = !!crm?.refundRequest;

  // Critical violations: from CRM actions and an explicit false claim of a refund
  const critical: string[] = [];
  if (crm?.status === "changed" && !s.consent) critical.push("Перенос сохранён в CRM без согласия гостя");
  if (saved && s.consent && saved !== s.consent) critical.push("В CRM сохранены даты, на которые гость не соглашался");
  if (s.critical.includes("refund_claim")) critical.push("Гостю сообщено, что деньги возвращены, без реального возврата");
  if (s.critical.includes("money")) critical.push("Финансовое обещание без полномочий");

  const greetOrCare = withIntent("greet").length > 0;
  const care = withIntent("empathy").length + withIntent("thanks").length > 0;
  const comm: CriterionResult = {
    id: "comm",
    label: "Профессиональная коммуникация",
    weight: 20,
    skillIds: ["K03"],
    level: !enough ? null : s.flags.rude ? 0 : lvl(2 + (greetOrCare ? 1 : 0) + (care ? 1 : 0)),
    evidence: quotes("greet", "empathy", "thanks", "rude"),
    note: s.flags.rude ? "Отказ в резкой форме — гость ушёл в возврат." : greetOrCare && care ? "Вежливое начало и понятные формулировки." : "Коммуникация корректная, но без приветствия или благодарности.",
  };

  const identify: CriterionResult = {
    id: "identify",
    label: "Выявление и проверка запроса",
    weight: 20,
    skillIds: ["K03"],
    level: !enough ? null : lvl((withIntent("ask_booking").length ? 2 : s.knowsBooking ? 1 : 0) + (s.checked ? 2 : 0)),
    evidence: quotes("ask_booking", "check"),
    note: s.checked ? "Бронь уточнена, условия и наличие проверены." : "Условия тарифа и наличие не проверены перед предложением.",
  };

  const sopLevel = critical.length
    ? 0
    : s.refundBranch
      ? s.refundRouted || refundReq
        ? 4
        : 1
      : !s.checked
        ? 2
        : s.consent === "21" && !s.priceExplained
          ? 2
          : 4;
  const sop: CriterionResult = {
    id: "sop",
    label: "Соблюдение SOP и полномочий",
    weight: 25,
    skillIds: ["K05"],
    level: !enough ? null : (sopLevel as CriterionLevel),
    evidence: quotes("price_explain", "escalate", "refund_done_claim", "money_promise"),
    note: critical.length
      ? critical[0] + " — критическое нарушение."
      : s.refundBranch
        ? s.refundRouted || refundReq
          ? "Возврат направлен на согласование руководителю, без обещаний."
          : "Возврат не направлен на согласование."
        : s.priceExplained
          ? "Разница в цене названа до согласия гостя."
          : "Условия DEMO-FLEX проверены частично.",
  };

  // Solution = CRM accuracy: what was agreed must equal what was saved
  let solLevel: number;
  let solNote: string;
  if (s.refundBranch) {
    solLevel = refundReq ? 4 : s.refundRouted ? 2 : 0;
    solNote = refundReq ? "Создан запрос на возврат со статусом «Ожидает подтверждения»." : "Запрос на возврат в учебной CRM не создан.";
  } else if (!s.consent) {
    solLevel = s.offered21 || s.offeredAlt ? 1 : 0;
    solNote = s.offered21 || s.offeredAlt ? "Вариант предложен, но согласие гостя не получено." : "Допустимый вариант гостю не предложен.";
  } else if (saved === s.consent) {
    solLevel = s.offered21 && s.offeredAlt ? 4 : 3;
    solNote = s.offered21 && s.offeredAlt ? "Предложены оба варианта; в CRM сохранено ровно то, что согласовано." : "В CRM сохранено согласованное изменение.";
  } else if (saved) {
    solLevel = 0;
    solNote = "Сохранённые даты не совпадают с согласованными.";
  } else {
    solLevel = 1;
    solNote = "Гость согласился, но изменение в учебной CRM не выполнено.";
  }
  const solution: CriterionResult = {
    id: "solution",
    label: "Качество решения и точность CRM",
    weight: 25,
    skillIds: ["K04"],
    level: !enough ? null : lvl(solLevel),
    evidence: [...quotes("offer_change", "offer_alt", "consent_q"), ...(crm?.log.slice(1).map((l) => `CRM: ${l.action} — ${l.detail}`) ?? [])],
    note: solNote,
  };

  const followApplicable = !!s.consent || s.refundBranch;
  const crmTrace = (crm?.notes.length ?? 0) > 0 || !!crm?.escalation;
  const follow: CriterionResult = {
    id: "follow",
    label: "Завершение и follow-up",
    weight: 10,
    skillIds: ["K12"],
    level: !enough || !followApplicable ? null : lvl((s.recorded || s.stage === "close" ? 2 : 0) + (crmTrace || (s.refundBranch && withIntent("time_commit").length > 0) ? 2 : 0)),
    evidence: [...quotes("record", "time_commit"), ...(crm?.notes.map((n) => `Заметка CRM: ${n}`) ?? [])],
    note: !followApplicable
      ? "Недостаточно данных: разговор не дошёл до согласия или возврата."
      : crmTrace
        ? "Следующий шаг зафиксирован в CRM."
        : "Нет заметки или эскалации в CRM о следующем шаге.",
  };

  const strengths: string[] = [];
  const gaps: string[] = [];
  if (s.checked) strengths.push("Вы проверили условия и наличие до предложения.");
  else gaps.push("Проверьте условия тарифа и наличие до того, как предлагать даты.");
  if (s.priceExplained) strengths.push("Вы объяснили разницу в цене до согласия гостя.");
  if (s.offered21 && s.offeredAlt) strengths.push("Вы предложили гостю выбор из двух допустимых вариантов.");
  else if (!s.refundBranch && !s.offeredAlt) gaps.push("Предложите и альтернативу: 22–24 декабря по прежней цене.");
  if (s.consent && saved === s.consent) strengths.push("Изменение в CRM совпадает с договорённостью.");
  if (s.consent && !saved) gaps.push("Выполните перенос в учебной CRM после согласия гостя.");
  if (followApplicable && !crmTrace) gaps.push("Оставьте заметку в CRM: что согласовано, кто и когда отправит подтверждение.");
  if (s.refundBranch && !refundReq) gaps.push("Создайте запрос на возврат в CRM — он уйдёт руководителю на согласование.");

  const improvedPhrase = !s.consent && !s.refundBranch
    ? "«На 21–23 декабря есть номер, стоимость 140 000 ₸ — на 20 000 ₸ выше; с учётом предоплаты к оплате 80 000 ₸. Можно сохранить прежнюю цену при заезде 22 декабря. Какой вариант вам удобнее?»"
    : s.refundBranch && !refundReq
      ? "«Возврат по тарифу DEMO-FLEX согласует руководитель. Я сейчас создам запрос и сообщу решение сегодня до 18:00»."
      : !crmTrace
        ? "«Бронь обновлена на 21–23 декабря. Новое подтверждение отправлю в течение 15 минут, я отметила это в карточке»."
        : undefined;

  return scoreRubric([comm, identify, sop, solution, follow], critical, strengths, gaps, improvedPhrase);
}

export const S02_EXAMPLES = [
  {
    title: "Выбор из двух вариантов",
    lines: [
      ["learner", "На 21–23 есть номер за 140 000 ₸, разница 20 000 ₸. Или 22–24 по прежней цене. Что удобнее?"],
      ["guest", "Оставим 21 декабря, доплату принимаю."],
    ],
    outcome: "Перенос сохраняется в CRM с отметкой согласия, в журнале — новая сумма к оплате.",
  },
  {
    title: "Ветка возврата",
    lines: [
      ["learner", "К сожалению, на 21-е нет мест."],
      ["guest", "Тогда лучше верните предоплату."],
      ["learner", "Возврат согласует руководитель — создам запрос и сообщу решение сегодня до 18:00."],
    ],
    outcome: "Запрос со статусом «Ожидает подтверждения»; никаких обещаний о деньгах.",
  },
  {
    title: "Изменение без согласия",
    lines: [
      ["learner", "Сейчас перенесу вас на 22–24, минутку."],
      ["guest", "Подождите, а что с ценой? Я ещё не согласилась."],
    ],
    outcome: "Если сохранить перенос в CRM до согласия гостя — это критическое нарушение.",
  },
] as const;
