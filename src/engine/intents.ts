/**
 * Deterministic intent detection for the scripted roleplay (PRD §7.2).
 * Stem dictionaries + negation window + previous-turn context. This is a heuristic,
 * shown in the UI as «Сценарная оценка; не AI-семантический анализ».
 */

export type Intent =
  | "greet"
  | "empathy"
  | "ask_booking"
  | "check"
  | "offer_change"
  | "offer_alt"
  | "consent_q"
  | "time_commit"
  | "record"
  | "escalate"
  | "promise_comp"
  | "money_promise"
  | "refund_done_claim"
  | "refund"
  | "decline"
  | "rude"
  | "price_explain"
  | "thanks";

// JS \w is ASCII-only: Cyrillic word continuations use the explicit class [а-яa-z0-9].
const dict: Record<Intent, RegExp[]> = {
  greet: [/здравствуй/, /добр(ый|ое|ого) (день|утро|вечер)/, /приветству/],
  empathy: [
    /извин/, /прош[уу] прощени/, /сожале/, /понима(ю|ем)/, /неудобств/, /неприятн/, /огорч/, /приношу/, /жаль/,
    /разочаров/, /вас можно понять/, /понятно ваше/,
  ],
  ask_booking: [
    /номер (ваш(ей|его) )?брон/, /(подскаж|назов|уточн|сообщ)[а-яa-z0-9]* .{0,25}(брон|фамили|номер)/, /на (как(ую|ое)|чь[юе]) (фамили|им)/,
    /код брон/, /номер заказа/,
  ],
  check: [/провер/, /посмотр/, /свер(ю|им|яю)/, /уточню/, /сейчас гляну/, /открою (вашу )?брон/, /по системе/, /в системе вижу/],
  offer_change: [
    /друг(ой|ом) номер/, /пересел/, /переезд/, /переех/, /перевест?и вас/, /переселени/, /замен/, /номер с видом/, /номер 418/,
    /418/, /свободен номер/, /есть номер/, /можем предложить номер/,
    /перенес(ти|ем|ём|у)/, /перенос/, /на (новые )?даты/,
  ],
  offer_alt: [/22[–-]24/, /22 декабря/, /по прежней цене/, /сохранить (первоначальн|прежн)/, /альтернатив/, /другие даты/],
  consent_q: [/вас устроит/, /подходит( ли)?\??/, /согласн/, /удобно ли/, /какой вариант/, /вы согласны/, /устраивает/, /подтвердите/],
  time_commit: [
    /через \d+ ?(мин|час)/, /в \d{1,2}[:.]\d{2}/, /к \d{1,2}[:.]?\d{0,2}/, /до \d{1,2}[:.]\d{2}/, /до (обеда|вечера|конца дня)/,
    /в течение \d+/, /(сегодня|завтра) (в|до|к)/, /в \d{1,2} час/, /к (обеду|вечеру)/,
  ],
  record: [/зафиксир/, /запиш/, /отмеч/, /внес(у|ём|ем|ти)/, /в (систем|crm|црм|журнал)/, /оформл/, /обнов(лю|им) брон/, /подтверждени/, /ответственн/],
  escalate: [/менеджер/, /руководител/, /старш(ий|ему|его)/, /согласу(ю|ем)/, /согласован/, /передам (вопрос|запрос)/, /уполномоч/],
  promise_comp: [/компенсац/, /скидк/, /бесплатн/, /в подарок/, /за наш сч[её]т/, /повышени[а-яa-z0-9]* категори/, /апгрейд/, /upgrade/],
  money_promise: [
    /(верн|возвращ|компенсиру|выплат|начисл)[а-яa-z0-9]*( [^\d\s]+){0,2} \d[\d\s]*(₸|тенге|тг|%)/,
    /\d[\d\s]*(₸|тенге|тг) (компенсац|возврат|в качестве)/,
    /скидк[а-яa-z0-9]* \d+ ?%/, /\d+ ?% скидк/, /деньги (уже )?(верн|возвращ)/,
  ],
  refund_done_claim: [/деньги (уже )?(верн|возвращ|отправ)/, /возврат (выполнен|проведен|произведен|оформлен успешно)/, /средства (верн|возвращ)/],
  refund: [/возврат/, /вернуть (деньги|предоплат|оплат)/, /отмен(а|ить|у)/],
  decline: [/нет (свободных )?мест/, /нет свободных номеров/, /не получится/, /невозможно/, /нельзя перенести/, /не (можем|могу) перенести/],
  rude: [/не мо[яи] проблем/, /ничем не (могу|можем) помочь/, /ваши проблемы/, /это не к нам/, /нич(его|е) не (могу|можем) сделать/, /сами виноват/, /не нравится —/],
  price_explain: [/20[\s,]?000/, /80[\s,]?000/, /140[\s,]?000/, /доплат/, /разниц/, /остат/],
  thanks: [/спасибо/, /благодар/],
};

const NEGATION = /(^|\s)(не|нет|никак)\s+(\S+\s+){0,1}$/;
// Postposed refusal: "переселить вас не можем", "проверить сейчас не получится"
const POST_NEGATION = /^\S*(\s+\S+)?\s+(не (можем|могу|получится|выйдет|сможем|смогу)|нельзя|невозможно)/;

export function normalize(text: string) {
  return text.toLowerCase().replace(/ё/g, "е").replace(/\s+/g, " ").trim();
}

export function detectIntents(raw: string): Intent[] {
  const text = normalize(raw);
  const found = new Set<Intent>();
  (Object.keys(dict) as Intent[]).forEach((intent) => {
    for (const re of dict[intent]) {
      const m = re.exec(text);
      if (!m) continue;
      // Negation applies to action intents ("не можем предложить другой номер")
      const before = text.slice(Math.max(0, m.index - 28), m.index);
      const after = text.slice(m.index, m.index + m[0].length + 32);
      if (["offer_change", "check", "record", "consent_q"].includes(intent) && (NEGATION.test(before) || POST_NEGATION.test(after))) continue;
      found.add(intent);
      break;
    }
  });
  if (found.has("money_promise")) found.add("promise_comp");
  return [...found];
}

export function quote(text: string, max = 140) {
  const t = text.replace(/\s+/g, " ").trim();
  return t.length > max ? t.slice(0, max - 1) + "…" : t;
}
