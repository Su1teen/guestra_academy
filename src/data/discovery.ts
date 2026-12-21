/**
 * «Открытия» — профориентация пятью короткими уровнями (решение владельца 21.12: уровней и вопросов вдвое меньше).
 * Основа: методология «Career tests methodology» (интересы RIASEC → ценности O*NET → сильные стороны и
 * ограничения → Big Five). Банк вопросов методологии пока не передан: формулировки ниже — временные.
 * Big Five — 10 утверждений по схеме TIPI (Gosling, Rentfrow, Swann, 2003), перевод наш, шкала 5 пунктов.
 * Все веса и пороги — здесь, не в коде экранов.
 */
import type { RoleId } from "./paths";

// ── RIASEC ───────────────────────────────────────────────────────────────────

export type Riasec = "R" | "I" | "A" | "S" | "E" | "C";
export const RIASEC: Riasec[] = ["R", "I", "A", "S", "E", "C"];
export const TYPE_INFO: Record<Riasec, { name: string; line: string; short: string }> = {
  R: { name: "Делатель", short: "работа руками", line: "Тебе нравится, когда результат можно потрогать." },
  I: { name: "Исследователь", short: "поиск причин", line: "Тебе интересно докопаться, как всё устроено." },
  A: { name: "Творец", short: "творчество", line: "Тебе важно придумывать своё." },
  S: { name: "Помощник", short: "люди", line: "Тебя заряжает, когда людям рядом становится лучше." },
  E: { name: "Лидер", short: "лидерство", line: "Тебе нравится вести за собой и убеждать." },
  C: { name: "Организатор", short: "порядок", line: "Тебе спокойно, когда всё по плану." },
};

/** Известные люди, которых зажигало то же. Не «твой тип» — просто пример, куда это может привести. */
export const FAMOUS: Record<Riasec, { name: string; fact: string; photo: string }[]> = {
  R: [
    { name: "Гордон Рамзи", fact: "Начинал с мытья посуды — собрал 17 звёзд Мишлен", photo: "/assets/famous/gordon-ramsay.webp" },
    { name: "Стив Возняк", fact: "В одиночку спаял первый Apple — просто потому что мог", photo: "/assets/famous/steve-wozniak.webp" },
  ],
  I: [
    { name: "Аль-Фараби", fact: "Учёный из Отрара, которого мир назвал «Вторым учителем»", photo: "/assets/famous/al-farabi.webp" },
    { name: "Мария Кюри", fact: "Единственная в истории взяла Нобелевку в двух разных науках", photo: "/assets/famous/marie-curie.webp" },
  ],
  A: [
    { name: "Димаш Кудайберген", fact: "Голос из Актобе в шесть октав, собирающий стадионы по миру", photo: "/assets/famous/dimash-qudaibergen.webp" },
    { name: "Коко Шанель", fact: "Отменила корсеты и создала стиль, который носят уже сто лет", photo: "/assets/famous/coco-chanel.webp" },
  ],
  S: [
    { name: "Цезарь Ритц", fact: "Начинал официантом, а его фамилия стала синонимом роскоши", photo: "/assets/famous/cesar-ritz.webp" },
    { name: "Опра Уинфри", fact: "Построила медиаимперию на умении слушать и слышать людей", photo: "/assets/famous/oprah-winfrey.webp" },
  ],
  E: [
    { name: "Конрад Хилтон", fact: "Купил один отель в Техасе — и превратил его в империю Hilton", photo: "/assets/famous/conrad-hilton.webp" },
    { name: "Ричард Брэнсон", fact: "Начал с журнала в подвале, а дошёл до авиакомпании и космоса", photo: "/assets/famous/richard-branson.webp" },
  ],
  C: [
    { name: "Рэй Крок", fact: "Превратил один ресторанчик в систему McDonald's по всему миру", photo: "/assets/famous/ray-kroc.webp" },
    { name: "Уоррен Баффетт", fact: "Читает отчёты как детективы — и стал легендой инвестиций", photo: "/assets/famous/warren-buffett.webp" },
  ],
};
export const FAMOUS_NOTE = "Не значит, что ты как они — просто их тоже зажигало это.";

/** Факт к промежуточному выводу: без цифр, просто чтобы было о чём подумать. */
export const TYPE_FACT: Record<Riasec, string> = {
  R: "Многие шефы начинали помощниками на кухне: руками учатся быстрее всего.",
  I: "В больших отелях цену номера на завтра считают аналитики — по данным, а не на глаз.",
  A: "У многих отелей и кафе есть свои люди, которые снимают контент и придумывают оформление.",
  S: "Гости чаще всего вспоминают не номер, а человека, который им помог.",
  E: "Многие управляющие отелями начинали на ресепшне или в зале.",
  C: "Хороший отель держится на расписаниях и чек-листах — и на тех, кто их ведёт.",
};
export const VALUES_FACT = "То, что важно в работе, меняется с опытом. Через год ответы могут быть другими — это нормально.";
export const CHARACTER_FACT = "В сервисе нужны разные характеры: кто-то заряжается от гостей, а кто-то лучше всех держит порядок за кадром.";

export interface InterestItem {
  id: string;
  type: Riasec;
  text: string;
}
/** 18 занятий, по 3 на тип. Уровень 1 — по одному на тип, уровень 2 — остальные. */
const RAW: Record<Riasec, string[]> = {
  R: ["Собрать полку или починить велосипед своими руками", "Приготовить ужин для всей компании", "Весь день в движении, а не за партой"],
  I: ["Понять, почему одни видео залетают, а другие нет", "Разобраться, как устроено приложение изнутри", "Искать ответ, пока не докопаешься до сути"],
  A: ["Снять и смонтировать крутое видео", "Оформить зал так, чтобы все ахнули", "Придумать свой напиток или десерт"],
  S: ["Показать город туристам, которые приехали впервые", "Поддержать друга, когда ему тяжело", "Научить младших тому, что умеешь"],
  E: ["Уговорить всех поехать туда, куда хочешь ты", "Быть главным на большом празднике", "Продать что-то своё и заработать первые деньги"],
  C: ["Составить план на неделю — и правда по нему жить", "Навести порядок в файлах, фото или шкафу", "Вести бюджет и знать, куда ушёл каждый тенге"],
};
const interleave = (from: number, to: number): InterestItem[] => {
  const out: InterestItem[] = [];
  for (let i = from; i < to; i++) RIASEC.forEach((t) => out.push({ id: `x-${t}${i + 1}`, type: t, text: RAW[t][i] }));
  return out;
};
export const INTEREST_ITEMS_1 = interleave(0, 1);
export const INTEREST_ITEMS_2 = interleave(1, 3);
export const INTEREST_ITEMS = [...INTEREST_ITEMS_1, ...INTEREST_ITEMS_2];
export const LIKERT = ["Совсем не моё", "Скорее нет", "Не знаю", "Скорее да", "Очень нравится"];

// ── Ценности (O*NET Work Values) ─────────────────────────────────────────────

export type ValueId = "achievement" | "independence" | "recognition" | "relationships" | "support" | "conditions";
export const VALUE_INFO: Record<ValueId, { name: string; want: string }> = {
  achievement: { name: "Результат", want: "видно результат и ты делаешь то, что умеешь лучше всего" },
  independence: { name: "Свобода", want: "можно самому решать, как делать" },
  recognition: { name: "Рост", want: "тебя замечают и ты быстро растёшь" },
  relationships: { name: "Люди", want: "дружная команда и ты помогаешь людям" },
  support: { name: "Поддержка", want: "есть поддержка и тебя учат" },
  conditions: { name: "Условия", want: "достойная зарплата и удобный график" },
};
export interface ValueCard {
  id: string;
  value: ValueId;
  text: string;
}
export const VALUE_CARDS: ValueCard[] = [
  { id: "w1", value: "conditions", text: "Хорошая зарплата" },
  { id: "w2", value: "relationships", text: "Дружная команда" },
  { id: "w3", value: "independence", text: "Самому решать, как делать" },
  { id: "w4", value: "recognition", text: "Быстро расти в должности" },
  { id: "w5", value: "achievement", text: "Видеть результат каждый день" },
  { id: "w6", value: "support", text: "Руководитель, который поддержит" },
  { id: "w7", value: "relationships", text: "Помогать людям" },
  { id: "w8", value: "conditions", text: "Удобный график" },
  { id: "w9", value: "independence", text: "Пробовать свои идеи" },
  { id: "w10", value: "achievement", text: "Делать то, что умею лучше всего" },
  { id: "w11", value: "recognition", text: "Чтобы меня замечали" },
  { id: "w12", value: "support", text: "Учиться на работе" },
];
export const MAX_TOP_VALUES = 3;

// ── Сильные стороны и ограничения ────────────────────────────────────────────

export type StrengthId = "maths" | "writing" | "speaking" | "languages" | "visual" | "performing" | "technical" | "physical" | "caring" | "organising" | "leading" | "digital";
/** Что спрашиваем (8). Остальные теги профессий в подборе не учитываются. */
export const STRENGTHS: { id: StrengthId; label: string }[] = [
  { id: "speaking", label: "Договариваться" },
  { id: "caring", label: "Заботиться о людях" },
  { id: "organising", label: "Организовать" },
  { id: "languages", label: "Языки" },
  { id: "maths", label: "Цифры" },
  { id: "technical", label: "Руками" },
  { id: "visual", label: "Красиво оформить" },
  { id: "leading", label: "Вести за собой" },
  { id: "digital", label: "Соцсети" },
];
export const MAX_STRENGTHS = 3;
export const LANGS = ["Казахский", "Русский", "Английский", "Турецкий", "Китайский", "Другой"];

export type ConditionId = "night" | "standing" | "alcohol" | "calls" | "move";
export const CONDITIONS: { id: ConditionId; label: string }[] = [
  { id: "night", label: "Ночные смены" },
  { id: "standing", label: "Весь день на ногах" },
  { id: "alcohol", label: "Алкоголь" },
  { id: "calls", label: "Много звонков" },
  { id: "move", label: "Переезд" },
];
export const CITIES = ["Астана", "Алматы", "Бурабай", "Актау", "Шымкент"];
export const CONDITION_PENALTY = 10;

// ── Big Five (10 утверждений, схема TIPI) ────────────────────────────────────

export type TraitId = "E" | "C" | "A" | "O" | "N";
export const TRAIT_INFO: Record<TraitId, { name: string; low: string; mid: string; high: string; lowShort: string; highShort: string }> = {
  E: { name: "Общение", low: "Ты бережёшь энергию и силён(льна) там, где нужна сосредоточенность.", mid: "Ты можешь и с людьми, и в тишине над задачей.", high: "Ты заряжаешься от людей: шумная смена тебя бодрит.", lowShort: "в тишине", highShort: "среди людей" },
  C: { name: "Собранность", low: "Ты гибкий(ая) и легко импровизируешь.", mid: "Ты держишь порядок там, где он важен.", high: "На тебя можно положиться: ничего не забыто.", lowShort: "импровизация", highShort: "план" },
  A: { name: "Командность", low: "Ты умеешь отстоять своё — это ценно в переговорах.", mid: "Ты умеешь и договориться, и настоять.", high: "С тобой легко: ты чувствуешь людей.", lowShort: "сам(а)", highShort: "команда" },
  O: { name: "Любопытство", low: "Ты ценишь проверенное и доводишь его до совершенства.", mid: "Ты открыт(а) новому без лишней суеты.", high: "Тебя тянет к новому: идеи, места, люди.", lowShort: "проверенное", highShort: "новое" },
  N: { name: "Чувствительность", low: "Ты спокоен(на), когда вокруг напряжённо.", mid: "Ты замечаешь напряжение и справляешься с ним.", high: "Ты глубоко чувствуешь — поэтому понимаешь гостей. Важно уметь перезагружаться.", lowShort: "спокойствие", highShort: "чуткость" },
};
export const TRAITS: TraitId[] = ["E", "C", "A", "O", "N"];
/** key: +1 — согласие повышает балл черты, −1 — понижает. */
export const BIG5_ITEMS: Record<TraitId, { id: string; text: string; key: 1 | -1 }[]> = {
  E: [{ id: "t-E1", text: "Мне легко заговорить с незнакомым человеком", key: 1 }, { id: "t-E2", text: "После шумной компании мне нужно побыть в тишине", key: -1 }],
  A: [{ id: "t-A1", text: "В споре мне сложно уступить", key: -1 }, { id: "t-A2", text: "Друзья идут ко мне, когда им плохо", key: 1 }],
  C: [{ id: "t-C1", text: "Обещания я выполняю, даже когда лень", key: 1 }, { id: "t-C2", text: "Часто откладываю всё на последний момент", key: -1 }],
  N: [{ id: "t-N1", text: "Долго переживаю, если что-то пошло не так", key: 1 }, { id: "t-N2", text: "В стрессе мне удаётся сохранять спокойствие", key: -1 }],
  O: [{ id: "t-O1", text: "Люблю пробовать новое: еду, места, занятия", key: 1 }, { id: "t-O2", text: "Мне спокойнее, когда всё по привычке", key: -1 }],
};
/** Порядок показа как в TIPI: сначала по одному утверждению на черту, потом вторые. */
export const BIG5_ORDER = [0, 1].flatMap((k) => (["E", "A", "C", "N", "O"] as TraitId[]).map((t) => BIG5_ITEMS[t][k]));
/** Уровень 5 показывает утверждения парами: два полюса одной черты, ответ — точка между ними. */
export const BIG5_PAIRS = (["E", "A", "C", "N", "O"] as TraitId[]).map((t) => ({ trait: t, a: BIG5_ITEMS[t][0], b: BIG5_ITEMS[t][1] }));
export const AGREE = ["Совсем не про меня", "Скорее нет", "Иногда", "Скорее да", "Точно про меня"];

// ── Профессии ────────────────────────────────────────────────────────────────

export type ProfId = RoleId | "cook" | "smm" | "hr" | "revenue" | "tour";
export interface Profession {
  id: ProfId;
  title: string;
  sphere: DSphereId;
  /** Профиль интересов 0–100 (временная разметка по O*NET, сверить с базой методологии). */
  riasec: Record<Riasec, number>;
  /** Насколько работа даёт каждую ценность, 0–100. */
  values: Record<ValueId, number>;
  strengths: StrengthId[];
  /** Желаемые уровни черт, 0–100 (рабочие стили O*NET → Big Five). */
  styles: Partial<Record<TraitId, number>>;
  conditions: ConditionId[];
  /** Есть ли путь в Guestra: только у наших ролей. */
  path: boolean;
  /**
   * После скольких пройденных уровней профессию можно честно советовать: простые входные роли — сразу,
   * требовательные (и обычно лучше оплачиваемые) — когда мы знаем ценности и сильные стороны.
   */
  unlock: 1 | 2 | 3 | 4;
  day: string;
}
export type DSphereId = "front" | "fnb" | "coffee" | "hk" | "events" | "travel" | "sales" | "kitchen" | "office";
export const DSPHERES: Record<DSphereId, { name: string; neighbour?: boolean }> = {
  front: { name: "Приём гостей в отеле" },
  fnb: { name: "Ресторан и бар" },
  coffee: { name: "Кофе" },
  hk: { name: "Хаускипинг" },
  events: { name: "Ивенты и банкеты" },
  travel: { name: "Туризм и сезон" },
  sales: { name: "Продажи отеля" },
  kitchen: { name: "Кухня", neighbour: true },
  office: { name: "Офис отеля: люди, цифры, контент", neighbour: true },
};
const r = (R: number, I: number, A: number, S: number, E: number, C: number) => ({ R, I, A, S, E, C });
const v = (achievement: number, independence: number, recognition: number, relationships: number, support: number, conditions: number) => ({ achievement, independence, recognition, relationships, support, conditions });

export const PROFESSIONS: Profession[] = [
  { id: "fo", unlock: 1, title: "Администратор ресепшна", sphere: "front", riasec: r(20, 15, 10, 75, 50, 80), values: v(55, 35, 50, 75, 70, 60), strengths: ["speaking", "caring", "organising", "languages"], styles: { E: 65, C: 70, A: 70 }, conditions: ["night", "standing"], path: true, day: "Заселяешь гостей, решаешь их просьбы, ведёшь брони" },
  { id: "concierge", unlock: 3, title: "Консьерж и Guest Relations", sphere: "front", riasec: r(15, 20, 30, 85, 70, 45), values: v(65, 55, 65, 80, 60, 55), strengths: ["speaking", "caring", "languages", "organising"], styles: { E: 75, A: 75, O: 65 }, conditions: ["standing"], path: true, day: "Достаёшь «невозможное», знаешь город, встречаешь VIP" },
  { id: "reservations", unlock: 2, title: "Специалист по бронированию", sphere: "front", riasec: r(5, 30, 5, 50, 50, 90), values: v(55, 40, 40, 55, 70, 70), strengths: ["organising", "maths", "digital", "languages"], styles: { C: 80, E: 45 }, conditions: ["calls"], path: true, day: "Принимаешь брони, следишь за тарифами и номерами" },
  { id: "waiter", unlock: 1, title: "Официант и хостес", sphere: "fnb", riasec: r(55, 5, 15, 80, 50, 35), values: v(55, 30, 45, 75, 55, 55), strengths: ["speaking", "caring", "physical"], styles: { E: 70, A: 65 }, conditions: ["standing", "alcohol"], path: true, day: "Встречаешь гостей и ведёшь стол от аперитива до счёта" },
  { id: "bartender", unlock: 2, title: "Бармен", sphere: "fnb", riasec: r(55, 15, 45, 70, 55, 30), values: v(65, 55, 55, 70, 45, 55), strengths: ["speaking", "visual", "physical", "technical"], styles: { E: 75, O: 60 }, conditions: ["night", "standing", "alcohol"], path: true, day: "Готовишь коктейли и общаешься с гостями у стойки" },
  { id: "barista", unlock: 1, title: "Бариста", sphere: "coffee", riasec: r(65, 25, 45, 60, 35, 45), values: v(70, 45, 45, 65, 55, 50), strengths: ["technical", "visual", "caring", "physical"], styles: { C: 60, E: 55 }, conditions: ["standing"], path: true, day: "Варишь кофе, за которым возвращаются" },
  { id: "housekeeping", unlock: 1, title: "Специалист хаускипинга", sphere: "hk", riasec: r(85, 5, 15, 30, 10, 75), values: v(70, 55, 30, 50, 65, 60), strengths: ["physical", "organising", "technical"], styles: { C: 80, E: 30 }, conditions: ["standing"], path: true, day: "Готовишь идеальный номер и замечаешь каждую мелочь" },
  { id: "banquet", unlock: 3, title: "Банкетный менеджер", sphere: "events", riasec: r(30, 10, 45, 60, 80, 70), values: v(80, 50, 65, 65, 50, 60), strengths: ["organising", "leading", "speaking", "visual"], styles: { E: 75, C: 75 }, conditions: ["standing", "alcohol"], path: true, day: "Собираешь свадьбы и конференции под ключ" },
  { id: "guide", unlock: 2, title: "Гид и экскурсовод", sphere: "travel", riasec: r(30, 45, 55, 80, 60, 20), values: v(70, 70, 60, 75, 40, 45), strengths: ["speaking", "languages", "performing", "caring"], styles: { E: 80, O: 75 }, conditions: ["standing"], path: true, day: "Показываешь город и делаешь его любимым для гостей" },
  { id: "resort", unlock: 1, title: "Сезонная работа на курорте", sphere: "travel", riasec: r(50, 10, 50, 75, 55, 25), values: v(55, 45, 40, 80, 50, 55), strengths: ["physical", "caring", "performing", "speaking"], styles: { E: 70, O: 70 }, conditions: ["move", "standing"], path: true, day: "Сезон у озера или моря — с жильём и командой" },
  { id: "sales", unlock: 4, title: "Менеджер по продажам отеля", sphere: "sales", riasec: r(5, 25, 20, 50, 90, 60), values: v(80, 60, 75, 55, 45, 70), strengths: ["speaking", "leading", "digital", "maths"], styles: { E: 80, C: 60 }, conditions: ["calls"], path: true, day: "Договариваешься с компаниями о конференциях и группах" },
  { id: "cook", unlock: 1, title: "Повар", sphere: "kitchen", riasec: r(85, 20, 55, 20, 30, 50), values: v(80, 45, 50, 55, 55, 55), strengths: ["technical", "physical", "visual"], styles: { C: 70, N: 35 }, conditions: ["standing"], path: false, day: "Готовишь блюда, которые гости фотографируют" },
  { id: "smm", unlock: 3, title: "SMM и контент отеля", sphere: "office", riasec: r(10, 35, 85, 40, 60, 40), values: v(75, 70, 65, 50, 45, 60), strengths: ["visual", "writing", "digital"], styles: { O: 80 }, conditions: [], path: false, day: "Снимаешь и рассказываешь, почему сюда хочется приехать" },
  { id: "hr", unlock: 4, title: "HR в сервисе", sphere: "office", riasec: r(5, 30, 20, 80, 65, 65), values: v(65, 50, 55, 80, 65, 65), strengths: ["speaking", "caring", "organising", "writing"], styles: { A: 75, E: 65, C: 65 }, conditions: ["calls"], path: false, day: "Находишь и растишь людей для команды отеля" },
  { id: "revenue", unlock: 4, title: "Revenue-аналитик", sphere: "office", riasec: r(5, 80, 10, 20, 50, 85), values: v(80, 65, 60, 40, 55, 75), strengths: ["maths", "digital", "organising"], styles: { C: 80, O: 65 }, conditions: [], path: false, day: "По цифрам решаешь, сколько стоит номер завтра" },
  { id: "tour", unlock: 3, title: "Турменеджер", sphere: "travel", riasec: r(15, 30, 35, 70, 80, 60), values: v(70, 60, 60, 70, 50, 60), strengths: ["speaking", "organising", "languages", "digital"], styles: { E: 70, C: 65 }, conditions: ["calls"], path: false, day: "Собираешь путешествия для людей и групп" },
];
export const profById = Object.fromEntries(PROFESSIONS.map((p) => [p.id, p])) as Record<ProfId, Profession>;

// ── Вакансии других компаний ─────────────────────────────────────────────────

/** Открытые позиции вне Guestra — чтобы было видно, как широк рынок. Откликаются на сайте компании. */
export interface MarketJob {
  id: string;
  prof: ProfId;
  title: string;
  company: string;
  city: string;
  min: number;
  max: number;
  summary: string;
}
export const MARKET_JOBS: MarketJob[] = [
  { id: "m1", prof: "fo", title: "Администратор ночной смены", company: "Отель «Степной ветер»", city: "Шымкент", min: 250000, max: 320000, summary: "Поздние заселения, отчёт смены, порядок в лобби." },
  { id: "m2", prof: "fo", title: "Стажёр ресепшна", company: "Сеть отелей «Номад Сити»", city: "Алматы", min: 180000, max: 220000, summary: "Две недели обучения, потом смены 2/2 с наставником." },
  { id: "m3", prof: "concierge", title: "Guest Relations", company: "Курорт «Каспий Бриз»", city: "Актау", min: 380000, max: 480000, summary: "Встреча VIP-гостей, экскурсии, особые просьбы. Нужен английский." },
  { id: "m4", prof: "reservations", title: "Специалист по бронированию, удалённо", company: "Сеть отелей «Номад Сити»", city: "Астана", min: 280000, max: 350000, summary: "Брони трёх отелей сети, переписка с гостями и агентствами." },
  { id: "m5", prof: "waiter", title: "Официант летней террасы", company: "Ресторан «Оранжерея»", city: "Алматы", min: 220000, max: 300000, summary: "Сезон с мая по сентябрь, чаевые сверху." },
  { id: "m6", prof: "bartender", title: "Бармен-стажёр", company: "Бар «Полка»", city: "Алматы", min: 250000, max: 330000, summary: "Учат классике и авторским коктейлям, смены вечером." },
  { id: "m7", prof: "barista", title: "Бариста", company: "Сеть кофеен «Бархан»", city: "Астана", min: 200000, max: 260000, summary: "Эспрессо и альтернатива, обучение за счёт кофейни." },
  { id: "m8", prof: "barista", title: "Старший бариста", company: "Кофейня «Тёплый угол»", city: "Шымкент", min: 280000, max: 340000, summary: "Ведёшь смену и учишь новичков." },
  { id: "m9", prof: "housekeeping", title: "Специалист хаускипинга на сезон", company: "Курорт «Каспий Бриз»", city: "Актау", min: 230000, max: 280000, summary: "Сезон у моря, жильё и питание от курорта." },
  { id: "m10", prof: "banquet", title: "Координатор свадеб", company: "Агентство событий «Той»", city: "Шымкент", min: 350000, max: 500000, summary: "Свадьбы и юбилеи под ключ: от рассадки до ведущего." },
  { id: "m11", prof: "banquet", title: "Банкетный менеджер", company: "Кейтеринг «Казан»", city: "Астана", min: 400000, max: 550000, summary: "Выездные банкеты для компаний, до 500 гостей." },
  { id: "m12", prof: "guide", title: "Гид по Бурабаю, сезон", company: "Турагентство «Шёлковый маршрут»", city: "Бурабай", min: 250000, max: 350000, summary: "Пешие и автобусные экскурсии, группы до 20 человек." },
  { id: "m13", prof: "resort", title: "Аниматор на сезон", company: "Курорт «Каспий Бриз»", city: "Актау", min: 220000, max: 300000, summary: "Детский клуб и вечерние шоу, жильё от курорта." },
  { id: "m14", prof: "sales", title: "Менеджер по продажам MICE", company: "Сеть отелей «Номад Сити»", city: "Астана", min: 450000, max: 700000, summary: "Конференции и корпоративы: переговоры, договоры, процент с продаж." },
  { id: "m15", prof: "cook", title: "Повар горячего цеха", company: "Ресторан «Оранжерея»", city: "Алматы", min: 300000, max: 420000, summary: "Сезонное меню, работа рядом с шефом." },
  { id: "m16", prof: "cook", title: "Помощник повара", company: "Кейтеринг «Казан»", city: "Астана", min: 200000, max: 250000, summary: "Заготовки и подача на выездных банкетах. Можно без опыта." },
  { id: "m17", prof: "smm", title: "SMM-специалист для отелей", company: "Студия контента «Кадр»", city: "Алматы", min: 300000, max: 450000, summary: "Ведёшь соцсети трёх отелей: съёмка, тексты, сторис." },
  { id: "m18", prof: "smm", title: "Мобилограф на сезон", company: "Курорт «Каспий Бриз»", city: "Актау", min: 250000, max: 320000, summary: "Снимаешь жизнь курорта на телефон каждый день." },
  { id: "m19", prof: "hr", title: "HR-ассистент", company: "Сеть отелей «Номад Сити»", city: "Астана", min: 280000, max: 350000, summary: "Собеседования, адаптация новичков, документы." },
  { id: "m20", prof: "hr", title: "Рекрутер сервисных профессий", company: "Кадровое агентство «Команда»", city: "Алматы", min: 350000, max: 500000, summary: "Ищешь поваров, официантов и администраторов для ресторанов." },
  { id: "m21", prof: "revenue", title: "Младший revenue-аналитик", company: "Сеть отелей «Номад Сити»", city: "Астана", min: 400000, max: 600000, summary: "Цены на номера по спросу, отчёты в Excel и Power BI." },
  { id: "m22", prof: "tour", title: "Турменеджер по Казахстану", company: "Турагентство «Шёлковый маршрут»", city: "Алматы", min: 300000, max: 450000, summary: "Собираешь туры по Чарыну, Кольсаю и Туркестану." },
  { id: "m23", prof: "tour", title: "Менеджер групповых туров", company: "Турагентство «Шёлковый маршрут»", city: "Астана", min: 350000, max: 500000, summary: "Школьные и корпоративные группы: маршрут, отели, транспорт." },
  { id: "m24", prof: "guide", title: "Горный гид-стажёр (выходные)", company: "Almaty Trek Club", city: "Алматы", min: 240000, max: 360000, summary: "Однодневные маршруты на БАО, Кок-Жайляу и Чарын. Обучение первой помощи и треккингу." },
  { id: "m25", prof: "concierge", title: "Агент VIP-лаунжа аэропорта", company: "SkyLounge Astana", city: "Астана", min: 340000, max: 430000, summary: "Встреча пассажиров бизнес-класса, фаст-трек, тихий сервис 24/7. Нужен английский." },
  { id: "m26", prof: "resort", title: "Хост глэмпинга на озере", company: "Glamp Burabay", city: "Бурабай", min: 270000, max: 350000, summary: "Встреча гостей в купольных домах, костровые вечера и сапборды. Жильё в лесу включено." },
  { id: "m27", prof: "cook", title: "Помощник кондитера", company: "Пекарня «Слой»", city: "Алматы", min: 230000, max: 310000, summary: "Утренние круассаны, тарты и десерты для витрины. Берут без опыта после пробной смены." },
  { id: "m28", prof: "smm", title: "Рилсмейкер ресторанной группы", company: "Dastarkhan Media", city: "Астана", min: 320000, max: 460000, summary: "Снимаешь подачу блюд, шефов и атмосферу залов — 15 коротких роликов в месяц." },
  { id: "m29", prof: "banquet", title: "Продюсер бранчей и фестивалей", company: "Городской маркет «Атмосфера»", city: "Алматы", min: 380000, max: 540000, summary: "Собираешь гастрофестивали, поп-ап ужины и площадки для локальных брендов." },
  { id: "m30", prof: "revenue", title: "Стажёр ценообразования (Revenue)", company: "Nomad Hospitality Group", city: "Астана", min: 260000, max: 340000, summary: "Анализируешь загрузку отелей и цены конкурентов в Excel. Отличный старт в аналитике." },
  { id: "m31", prof: "sales", title: "Менеджер корпоративных ретритов", company: "Qazaq Events & Travel", city: "Алматы", min: 420000, max: 650000, summary: "Организуешь выездные сессии в горах и на озёрах для IT-команд и банков." },
];

// ── Уровни ───────────────────────────────────────────────────────────────────

export type LevelId = "spark" | "code" | "values" | "strengths" | "character";
export interface Level {
  id: LevelId;
  n: number;
  title: string;
  /** Что откроет: для крючка и закрытой карточки. */
  promise: string;
  minutes: string;
  /** Вклад в «точность» портрета (сумма = 100). */
  weight: number;
  /** Вопрос Coach после уровня — один, рефлексивный. */
  ask: string;
}
export const LEVELS: Level[] = [
  { id: "spark", n: 1, title: "Искра", promise: "Твой тип и первые профессии", minutes: "1 мин", weight: 25, ask: "Что из этого ты уже пробовал(а) — хоть раз, хоть дома?" },
  { id: "code", n: 2, title: "Твой код", promise: "Код из трёх букв и мэтчи с профессиями", minutes: "2 мин", weight: 25, ask: "Какая профессия удивила — в хорошем или плохом смысле?" },
  { id: "values", n: 3, title: "Что тебе важно", promise: "Что работа должна тебе давать", minutes: "1 мин", weight: 20, ask: "Где ты уже чувствовал(а) то, что поставил(а) на первое место?" },
  { id: "strengths", n: 4, title: "Твоя сила", promise: "Сильные стороны и вакансии рядом", minutes: "1 мин", weight: 20, ask: "За что тебя чаще всего хвалят?" },
  { id: "character", n: 5, title: "Твой характер", promise: "Какой ты в работе — и твоя точка Б", minutes: "40 сек", weight: 10, ask: "Что помогает тебе восстановиться после трудного дня?" },
];
export const levelById = Object.fromEntries(LEVELS.map((l) => [l.id, l])) as Record<LevelId, Level>;

// ── Вход ─────────────────────────────────────────────────────────────────────

export const SUBJECTS = ["Гостиничное дело", "Туризм", "Иностранные языки", "Повар, кондитер", "Менеджмент"];
export const STAGES = [
  { v: "school", label: "Школа", school: true },
  { v: "college", label: "Колледж" },
  { v: "uni", label: "Вуз" },
  { v: "done", label: "Не учусь" },
] as const;
export const COURSES = ["1", "2", "3", "4"];

/** Фото для соседних профессий (у наших ролей фото берётся из пути). */
export const NEIGHBOUR_PHOTO: Partial<Record<ProfId, string>> = {
  cook: "/assets/photos/service-mosaic.webp",
  smm: "/assets/photos/stock-beach-restaurant.webp",
  hr: "/assets/photos/hotel-team-mosaic.webp",
  revenue: "/assets/photos/crm-desk.webp",
  tour: "/assets/cities/burabay-lake.webp",
};
