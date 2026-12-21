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
    { name: "Гордон Рамзи", fact: "шеф-повар, рестораны по всему миру", photo: "/assets/photos/dining-evening.webp" },
    { name: "Стив Возняк", fact: "своими руками собрал первый компьютер Apple", photo: "/assets/photos/crm-desk.webp" },
  ],
  I: [
    { name: "Аль-Фараби", fact: "учёный из Отрара, «второй учитель» после Аристотеля", photo: "/assets/cities/turkistan-aerial.webp" },
    { name: "Мария Кюри", fact: "Нобелевские премии по двум разным наукам", photo: "/assets/photos/room-check.webp" },
  ],
  A: [
    { name: "Димаш Кудайберген", fact: "певец из Актобе, которого слушает весь мир", photo: "/assets/cities/astana-night.webp" },
    { name: "Коко Шанель", fact: "придумала стиль, который носят до сих пор", photo: "/assets/photos/stock-ballroom.webp" },
  ],
  S: [
    { name: "Цезарь Ритц", fact: "начинал официантом, а создал отели Ritz", photo: "/assets/photos/stock-lobby-bright.webp" },
    { name: "Опра Уинфри", fact: "умеет разговорить и поддержать любого", photo: "/assets/photos/front-desk-talk.webp" },
  ],
  E: [
    { name: "Конрад Хилтон", fact: "купил один отель в 1919-м — из него вырос Hilton", photo: "/assets/photos/stock-reception-lobby.webp" },
    { name: "Ричард Брэнсон", fact: "от магазина пластинок до своей авиакомпании", photo: "/assets/cities/aktau-coast.webp" },
  ],
  C: [
    { name: "Рэй Крок", fact: "сделал McDonald's одинаковым в каждом городе мира", photo: "/assets/photos/restaurant-astana.webp" },
    { name: "Уоррен Баффетт", fact: "считает каждую цифру — один из самых известных инвесторов", photo: "/assets/photos/stock-reservations-headset.webp" },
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


export interface InterestItem {
  id: string;
  type: Riasec;
  text: string;
}
/** 12 бытовых утверждений, по 2 на тип (документ профориентатора, 22.12). Вывод посередине — после первых шести. */
const RAW: Record<Riasec, string[]> = {
  R: ["Провести выходные на природе: поставить палатку, развести огонь", "Починить что-то дома своими руками"],
  I: ["Разобраться, почему телефон так быстро разряжается", "Понять, почему одни видео залетают, а другие нет"],
  A: ["Красиво упаковать подарок другу", "Придумать необычную тему для дня рождения"],
  S: ["Выслушать друга, который поссорился с родными", "Показать город тем, кто приехал впервые"],
  E: ["Продать что-то своё и заработать первые деньги", "Взять всё в свои руки, когда друзья не могут решить, что делать"],
  C: ["Составить список покупок и купить ровно по нему", "Заранее купить билеты и расписать поездку по часам"],
};
/** 25+: то же занятие и тот же тип, но из взрослой жизни. Подсчёт не меняется. */
const ADULT_TEXT: Record<string, string> = {
  "x-I2": "Сравнить несколько вариантов и найти лучший по цифрам",
  "x-A2": "Придумать, как украсить зал к празднику",
  "x-S1": "Выслушать коллегу, у которого трудный день",
  "x-S2": "Помочь новичку освоиться на работе",
  "x-E1": "Договориться о скидке",
  "x-E2": "Взять всё в свои руки, когда команда не может решить, что делать",
};
export const INTEREST_ITEMS: InterestItem[] = [0, 1].flatMap((i) => RIASEC.map((t) => ({ id: `x-${t}${i + 1}`, type: t, text: RAW[t][i] })));
export const itemText = (i: InterestItem, age?: string) => ((age === "25–34" || age === "35+") && ADULT_TEXT[i.id]) || i.text;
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
  conditions: ConditionId[];
  /** Есть ли путь в Guestra: только у наших ролей. */
  path: boolean;
  /**
   * После скольких пройденных уровней профессию можно честно советовать: простые входные роли — сразу,
   * требовательные (и обычно лучше оплачиваемые) — когда мы знаем ценности и сильные стороны.
   */
  unlock: 1 | 2 | 3;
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
  { id: "fo", unlock: 1, title: "Администратор ресепшна", sphere: "front", riasec: r(20, 15, 10, 75, 50, 80), values: v(55, 35, 50, 75, 70, 60), strengths: ["speaking", "caring", "organising", "languages"], conditions: ["night", "standing"], path: true, day: "Заселяешь гостей, решаешь их просьбы, ведёшь брони" },
  { id: "concierge", unlock: 2, title: "Консьерж и Guest Relations", sphere: "front", riasec: r(15, 20, 30, 85, 70, 45), values: v(65, 55, 65, 80, 60, 55), strengths: ["speaking", "caring", "languages", "organising"], conditions: ["standing"], path: true, day: "Достаёшь «невозможное», знаешь город, встречаешь VIP" },
  { id: "reservations", unlock: 2, title: "Специалист по бронированию", sphere: "front", riasec: r(5, 30, 5, 50, 50, 90), values: v(55, 40, 40, 55, 70, 70), strengths: ["organising", "maths", "digital", "languages"], conditions: ["calls"], path: true, day: "Принимаешь брони, следишь за тарифами и номерами" },
  { id: "waiter", unlock: 1, title: "Официант и хостес", sphere: "fnb", riasec: r(55, 5, 15, 80, 50, 35), values: v(55, 30, 45, 75, 55, 55), strengths: ["speaking", "caring", "physical"], conditions: ["standing", "alcohol"], path: true, day: "Встречаешь гостей и ведёшь стол от аперитива до счёта" },
  { id: "bartender", unlock: 2, title: "Бармен", sphere: "fnb", riasec: r(55, 15, 45, 70, 55, 30), values: v(65, 55, 55, 70, 45, 55), strengths: ["speaking", "visual", "physical", "technical"], conditions: ["night", "standing", "alcohol"], path: true, day: "Готовишь коктейли и общаешься с гостями у стойки" },
  { id: "barista", unlock: 1, title: "Бариста", sphere: "coffee", riasec: r(65, 25, 45, 60, 35, 45), values: v(70, 45, 45, 65, 55, 50), strengths: ["technical", "visual", "caring", "physical"], conditions: ["standing"], path: true, day: "Варишь кофе, за которым возвращаются" },
  { id: "housekeeping", unlock: 1, title: "Специалист хаускипинга", sphere: "hk", riasec: r(85, 5, 15, 30, 10, 75), values: v(70, 55, 30, 50, 65, 60), strengths: ["physical", "organising", "technical"], conditions: ["standing"], path: true, day: "Готовишь идеальный номер и замечаешь каждую мелочь" },
  { id: "banquet", unlock: 2, title: "Банкетный менеджер", sphere: "events", riasec: r(30, 10, 45, 60, 80, 70), values: v(80, 50, 65, 65, 50, 60), strengths: ["organising", "leading", "speaking", "visual"], conditions: ["standing", "alcohol"], path: true, day: "Собираешь свадьбы и конференции под ключ" },
  { id: "guide", unlock: 2, title: "Гид и экскурсовод", sphere: "travel", riasec: r(30, 45, 55, 80, 60, 20), values: v(70, 70, 60, 75, 40, 45), strengths: ["speaking", "languages", "performing", "caring"], conditions: ["standing"], path: true, day: "Показываешь город и делаешь его любимым для гостей" },
  { id: "resort", unlock: 1, title: "Сезонная работа на курорте", sphere: "travel", riasec: r(50, 10, 50, 75, 55, 25), values: v(55, 45, 40, 80, 50, 55), strengths: ["physical", "caring", "performing", "speaking"], conditions: ["move", "standing"], path: true, day: "Сезон у озера или моря — с жильём и командой" },
  { id: "sales", unlock: 3, title: "Менеджер по продажам отеля", sphere: "sales", riasec: r(5, 25, 20, 50, 90, 60), values: v(80, 60, 75, 55, 45, 70), strengths: ["speaking", "leading", "digital", "maths"], conditions: ["calls"], path: true, day: "Договариваешься с компаниями о конференциях и группах" },
  { id: "cook", unlock: 1, title: "Повар", sphere: "kitchen", riasec: r(85, 20, 55, 20, 30, 50), values: v(80, 45, 50, 55, 55, 55), strengths: ["technical", "physical", "visual"], conditions: ["standing"], path: false, day: "Готовишь блюда, которые гости фотографируют" },
  { id: "smm", unlock: 2, title: "SMM и контент отеля", sphere: "office", riasec: r(10, 35, 85, 40, 60, 40), values: v(75, 70, 65, 50, 45, 60), strengths: ["visual", "writing", "digital"], conditions: [], path: false, day: "Снимаешь и рассказываешь, почему сюда хочется приехать" },
  { id: "hr", unlock: 3, title: "HR в сервисе", sphere: "office", riasec: r(5, 30, 20, 80, 65, 65), values: v(65, 50, 55, 80, 65, 65), strengths: ["speaking", "caring", "organising", "writing"], conditions: ["calls"], path: false, day: "Находишь и растишь людей для команды отеля" },
  { id: "revenue", unlock: 3, title: "Revenue-аналитик", sphere: "office", riasec: r(5, 80, 10, 20, 50, 85), values: v(80, 65, 60, 40, 55, 75), strengths: ["maths", "digital", "organising"], conditions: [], path: false, day: "По цифрам решаешь, сколько стоит номер завтра" },
  { id: "tour", unlock: 2, title: "Турменеджер", sphere: "travel", riasec: r(15, 30, 35, 70, 80, 60), values: v(70, 60, 60, 70, 50, 60), strengths: ["speaking", "organising", "languages", "digital"], conditions: ["calls"], path: false, day: "Собираешь путешествия для людей и групп" },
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
];

// ── Уровни ───────────────────────────────────────────────────────────────────

export type LevelId = "spark" | "values" | "strengths" | "directions";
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
  { id: "spark", n: 1, title: "Интересы", promise: "Твой тип и первые профессии", minutes: "2 мин", weight: 30, ask: "Что из этого ты уже пробовал — хоть раз, хоть дома?" },
  { id: "values", n: 2, title: "Работа", promise: "Что работа должна тебе давать", minutes: "1 мин", weight: 25, ask: "Где ты уже чувствовал то, что поставил на первое место?" },
  { id: "strengths", n: 3, title: "Сила и условия", promise: "Что умеешь, где хочешь работать и чего не хочешь", minutes: "1 мин", weight: 20, ask: "За что тебя чаще всего хвалят?" },
  { id: "directions", n: 4, title: "Направления", promise: "Выберешь, куда идти, — и начнём резюме", minutes: "1 мин", weight: 25, ask: "Что в выбранном направлении хочется попробовать первым?" },
];
/** Сколько направлений можно выбрать в финале. */
export const MAX_DIRECTIONS = 3;
export const levelById = Object.fromEntries(LEVELS.map((l) => [l.id, l])) as Record<LevelId, Level>;

// ── Вход ─────────────────────────────────────────────────────────────────────

export const SUBJECTS = ["Гостиничное дело", "Туризм", "Иностранные языки", "Повар, кондитер", "Менеджмент"];
/** Возраст — группой, а не датой: меньше личных данных, а ветка вопросов та же. */
export const AGES = ["До 18", "18–24", "25–34", "35+"] as const;
export type AgeBand = (typeof AGES)[number];

/** Второй вопрос входа зависит от возраста: подростку — про учёбу, взрослому — про работу. */
const STAGE_LABELS = {
  school: "Школа",
  college: "Колледж",
  uni: "Вуз",
  done: "Не учусь",
  job: "Работаю",
  search: "Ищу работу",
  service: "Работаю в сервисе",
  other: "Работаю в другой сфере",
  study: "Учусь",
} as const;
export type StageId = keyof typeof STAGE_LABELS;
const ADULT: StageId[] = ["service", "other", "search", "study"];
const BY_AGE: Record<AgeBand, StageId[]> = {
  "До 18": ["school", "college", "uni", "done"],
  "18–24": ["college", "uni", "job", "search"],
  "25–34": ADULT,
  "35+": ADULT,
};
export const stagesFor = (age: AgeBand) => BY_AGE[age].map((v) => ({ v, label: STAGE_LABELS[v] }));
export const isStudying = (v: string) => ["school", "college", "uni", "study"].includes(v);
export const COURSES = ["1", "2", "3", "4"];

/** Фото для соседних профессий (у наших ролей фото берётся из пути). */
export const NEIGHBOUR_PHOTO: Partial<Record<ProfId, string>> = {
  cook: "/assets/photos/service-mosaic.webp",
  smm: "/assets/photos/stock-beach-restaurant.webp",
  hr: "/assets/photos/hotel-team-mosaic.webp",
  revenue: "/assets/photos/crm-desk.webp",
  tour: "/assets/cities/burabay-lake.webp",
};
