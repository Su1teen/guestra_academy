import { lower } from "@/i18n/runtime";
/**
 * «Знакомство» and «Путь» content: six service archetypes, the direction tree (spheres → roles),
 * profession cards for the orientation deck, and the five-step path template from point A to point B.
 * Product spec: docs/research/retention/03-onboarding.md, 04-vision.md.
 * The archetype is a game, not psychometrics: never shown to employers, never used for matching.
 */

export type ArchetypeId = "host" | "diplomat" | "conductor" | "detail" | "anchor" | "seeker";
/** Axes: P people(+)/order(−), L leads(+)/supports(−), D drive(+)/calm(−), C curiosity (0…1). */
export type Axes = { P: number; L: number; D: number; C: number };

export interface Archetype {
  id: ArchetypeId;
  name: string;
  tagline: string;
  strengths: [string, string, string];
  growth: string;
  thrives: string;
  story: string;
  /** Story background. Only the reveal and the share card use it — the rest of the app keeps the mask colour. */
  color: string;
  center: Axes;
  roles: RoleId[];
}

export const ARCHETYPES: Archetype[] = [
  {
    id: "host",
    name: "Хозяин вечера",
    tagline: "Ты заряжаешь зал. Гости запоминают не номер, а тебя.",
    strengths: ["Заводишь разговор с кем угодно", "Держишь атмосферу", "Продаёшь, не продавая"],
    growth: "Не обещать больше, чем можно сделать",
    thrives: "Бар, банкеты, Guest Relations, ивенты",
    story: "Со мной гости остаются до закрытия",
    color: "#ff9a52",
    center: { P: 1, L: 0.5, D: 1, C: 0.2 },
    roles: ["waiter", "bartender", "banquet", "concierge"],
  },
  {
    id: "diplomat",
    name: "Дипломат",
    tagline: "Когда все кричат, ты понижаешь голос — и всё успокаивается.",
    strengths: ["Слышишь, что гость имеет в виду", "Гасишь конфликты", "Держишь лицо"],
    growth: "Говорить «нет» и сразу предлагать альтернативу",
    thrives: "Ресепшн, работа с жалобами, консьерж",
    story: "Любую жалобу превращаю в отзыв на пять звёзд",
    color: "#a48bff",
    center: { P: 0.5, L: -0.5, D: -1, C: 0.1 },
    roles: ["fo", "concierge", "reservations"],
  },
  {
    id: "conductor",
    name: "Дирижёр",
    tagline: "Ты видишь смену целиком и знаешь, кто что делает следующим.",
    strengths: ["Берёшь ответственность", "Раскладываешь хаос", "Быстро решаешь"],
    growth: "Делегировать, а не делать всё самому",
    thrives: "Старший смены, F&B, ивенты, бронирование групп",
    story: "Хаос — это просто план, который ещё не написан",
    color: "#ffcf3d",
    center: { P: 0, L: 1, D: 0.5, C: 0 },
    roles: ["banquet", "resort", "sales", "fo"],
  },
  {
    id: "detail",
    name: "Мастер детали",
    tagline: "Ты замечаешь то, что пропустят все остальные. И гость это чувствует.",
    strengths: ["Точность", "Держишь стандарт", "Порядок, который ощущается"],
    growth: "Скорость в час пик",
    thrives: "Хаускипинг, сервировка, бронирование, бар",
    story: "Криво лежащую вилку вижу с порога",
    color: "#3ddca8",
    center: { P: -1, L: -0.5, D: -0.5, C: 0 },
    roles: ["housekeeping", "reservations", "barista"],
  },
  {
    id: "anchor",
    name: "Опора смены",
    tagline: "На тебя можно положиться. Всегда. Это редкость.",
    strengths: ["Надёжность", "Помогаешь команде", "Спокойно делаешь сложное"],
    growth: "Заявлять о своих успехах",
    thrives: "Любая служба — быстрее всех получаешь доверие",
    story: "Если я на смене, всё будет хорошо",
    color: "#d9b48f",
    center: { P: -0.5, L: -1, D: 0, C: 0 },
    roles: ["fo", "housekeeping", "waiter"],
  },
  {
    id: "seeker",
    name: "Искатель",
    tagline: "Тебе интересно всё новое: люди, страны, языки. Сервис — твой билет в мир.",
    strengths: ["Любопытство", "Легко с иностранцами", "Быстро учишься"],
    growth: "Глубина вместо широты",
    thrives: "Международные отели, курорты, сезон, туризм",
    story: "Мой следующий адрес — сезон на море",
    color: "#41d6c3",
    center: { P: 0.5, L: 0, D: 0.5, C: 1 },
    roles: ["guide", "resort", "concierge"],
  },
];
export const archetypeById = Object.fromEntries(ARCHETYPES.map((a) => [a.id, a])) as Record<ArchetypeId, Archetype>;

// ── Знакомство: questions ───────────────────────────────────────────────────

export const STATUS_OPTIONS = [
  { v: "study", label: "Учусь" },
  { v: "work", label: "Работаю" },
  { v: "both", label: "Учусь и работаю" },
  { v: "exploring", label: "Ищу себя" },
] as const;
export type StatusValue = (typeof STATUS_OPTIONS)[number]["v"];

export const INSTITUTIONS = [
  "Колледж сервиса и туризма, Астана",
  "Высший колледж «Астана Политех»",
  "Колледж общественного питания и сервиса, Астана",
  "ЕНУ им. Л. Н. Гумилёва",
  "Казахский университет технологии и бизнеса",
  "Университет «Туран-Астана»",
  "Astana IT University",
  "КазУМОиМЯ им. Абылай хана, Алматы",
  "Университет международного бизнеса им. К. Сагадиева, Алматы",
];

export const FIELDS = ["Гостиничное дело", "Туризм", "Общепит и кулинария", "Менеджмент", "Языки", "Другое"];
export const YEARS = ["1", "2", "3", "4", "Магистратура"];

export const GOALS = [
  { v: "parttime", label: "Подработка" },
  { v: "practice", label: "Практика" },
  { v: "firstjob", label: "Первая работа" },
  { v: "season", label: "Сезон с жильём" },
  { v: "grow", label: "Расти, где работаю" },
  { v: "orient", label: "Понять, куда идти" },
] as const;

export const LANGUAGES = [
  { v: "kk", label: "Қазақша" },
  { v: "ru", label: "Русский" },
  { v: "en", label: "English" },
  { v: "tr", label: "Türkçe" },
  { v: "zh", label: "中文" },
] as const;
export const LANG_LEVELS = ["Базовый", "Разговорный", "Свободный"] as const;
/** What each level means, in the person's words: shown under the chosen level. */
export const LANG_LEVEL_HINT = ["Понимаю простые фразы, меню, вывески", "Объяснюсь с гостем, поддержу разговор", "Говорю и пишу без усилий"] as const;

export const INTERESTS = [
  "Кофе",
  "Готовка",
  "Путешествия",
  "Языки",
  "Музыка",
  "Спорт",
  "Танцы",
  "Кино",
  "Игры",
  "Фото",
  "Видео и монтаж",
  "Мода",
  "Книги",
  "Волонтёрство",
  "Животные",
  "Технологии",
  "Бизнес",
  "Искусство",
  "Природа",
  "Стендап",
];

/** «Выбери, не думая»: a = people / improvise, b = order / checklist. */
export const PAIRS = [
  { id: "p1", a: "Шумный банкет на 200 гостей", b: "Идеально застеленный номер" },
  { id: "p2", a: "Разговорить грустного гостя", b: "Навести порядок в бронированиях" },
  { id: "p3", a: "Каждый день новые люди", b: "Знать каждую мелочь своей работы" },
  { id: "p4", a: "Импровизировать на ходу", b: "Работать по чек-листу" },
] as const;

export const SITUATION = {
  text: "Ты на ресепшне. Очередь из шести человек. У одного гостя потерялась бронь, он злится. Что сделаешь первым?",
  options: [
    { v: "a", label: "Извинюсь перед очередью и позову коллегу на вторую стойку", L: 1, D: 0.5, P: 0 },
    { v: "b", label: "Спокойно выслушаю гостя и найду бронь", L: -1, D: -1, P: 0.5 },
    { v: "c", label: "Предложу гостю кофе в лобби и быстро обслужу остальных", L: 1, D: 0.3, P: 1 },
    { v: "d", label: "Позову менеджера", L: -0.3, D: 0, P: 0 },
  ],
} as const;

/** «Что тебе интересно»: the orientation deck. Weights point at roles. */
export const PROFESSION_CARDS: { id: string; text: string; photo: string; w: Partial<Record<RoleId, number>> }[] = [
  { id: "c1", text: "Встречать гостей со всего мира у стойки", photo: "/assets/photos/stock-reception-lobby.webp", w: { fo: 2, concierge: 1, resort: 1 } },
  { id: "c2", text: "Сварить кофе, за которым возвращаются", photo: "/assets/photos/restaurant-welcome.webp", w: { barista: 2, bartender: 1 } },
  { id: "c3", text: "Устроить свадьбу на 300 гостей", photo: "/assets/photos/stock-ballroom.webp", w: { banquet: 2, waiter: 1 } },
  { id: "c4", text: "Провести экскурсию по Астане на английском", photo: "/assets/cities/astana-bayterek.webp", w: { guide: 2, concierge: 1 } },
  { id: "c5", text: "Сезон у озера или у моря — с жильём", photo: "/assets/cities/burabay-lake.webp", w: { resort: 2, guide: 1 } },
  { id: "c6", text: "Знать, как устроен идеальный номер", photo: "/assets/photos/stock-housekeeping-bed.webp", w: { housekeeping: 2 } },
  { id: "c7", text: "Вести бронирования, чтобы всё сходилось до места", photo: "/assets/photos/stock-reservations-headset.webp", w: { reservations: 2, sales: 1 } },
  { id: "c8", text: "Придумать коктейль и встать за стойку бара", photo: "/assets/photos/stock-bartender.webp", w: { bartender: 2 } },
  { id: "c9", text: "Договориться с компанией о конференции на 100 человек", photo: "/assets/photos/stock-banquet-hall.webp", w: { sales: 2, banquet: 1 } },
  { id: "c10", text: "Обслужить полный зал в пятницу вечером", photo: "/assets/photos/dining-evening.webp", w: { waiter: 2, bartender: 1 } },
];

// ── Дерево направлений ──────────────────────────────────────────────────────

export type SphereId = "front" | "fnb" | "coffee" | "hk" | "events" | "travel" | "sales";
export type RoleId = "fo" | "concierge" | "reservations" | "waiter" | "bartender" | "barista" | "housekeeping" | "banquet" | "guide" | "resort" | "sales";

export interface Sphere {
  id: SphereId;
  name: string;
  icon: "Key" | "ForkKnife" | "Coffee" | "Bed" | "Confetti" | "Mountains" | "ChartLineUp";
  roles: RoleId[];
}

export const SPHERES: Sphere[] = [
  { id: "front", name: "Отель · приём гостей", icon: "Key", roles: ["fo", "concierge", "reservations"] },
  { id: "fnb", name: "Ресторан и бар", icon: "ForkKnife", roles: ["waiter", "bartender"] },
  { id: "coffee", name: "Кофе", icon: "Coffee", roles: ["barista"] },
  { id: "hk", name: "Хаускипинг", icon: "Bed", roles: ["housekeeping"] },
  { id: "events", name: "Ивенты и банкеты", icon: "Confetti", roles: ["banquet"] },
  { id: "travel", name: "Туризм и сезон", icon: "Mountains", roles: ["guide", "resort"] },
  { id: "sales", name: "Продажи отеля", icon: "ChartLineUp", roles: ["sales"] },
];

export interface Role {
  id: RoleId;
  sphere: SphereId;
  title: string;
  /** Three lines: what the shift is like. */
  day: [string, string, string];
  photo: string;
  /** Point B of the first stretch, then the next ones on the same path. */
  pointB: string;
  nextB: string[];
  /** Vacancies that count for this role (salary range, «откликнись»). */
  roleProfiles: string[];
  titleIncludes?: string;
  lessons: string[];
  sims: string[];
  exam?: string;
  /** Who to talk to, what to watch, what to try, where to go — the real-life tasks. */
  irl: { ask: string; watch: string; tryIt: string; real: string };
}

export const ROLES: Role[] = [
  {
    id: "fo",
    sphere: "front",
    title: "Администратор ресепшна",
    day: ["Заселяешь и провожаешь гостей", "Решаешь их просьбы и жалобы", "Ведёшь брони в системе отеля"],
    photo: "/assets/photos/stock-reception-desk.webp",
    pointB: "Первая смена на ресепшне отеля",
    nextB: ["Старший администратор", "Менеджер фронт-офиса"],
    roleProfiles: ["rp-fo", "rp-gsa"],
    lessons: ["L06", "L07"],
    sims: ["S01", "S07"],
    exam: "E03",
    irl: {
      ask: "администратора любого отеля",
      watch: "Зайди в лобби отеля и посмотри, как встречают гостя у стойки",
      tryIt: "Попроси знакомого администратора показать смену изнутри: стойку, систему, передачу смены",
      real: "Экскурсия за кулисы отеля или пробный день на стойке",
    },
  },
  {
    id: "concierge",
    sphere: "front",
    title: "Консьерж и Guest Relations",
    day: ["Достаёшь то, что «достать нельзя»", "Знаешь город лучше гида", "Встречаешь VIP-гостей"],
    photo: "/assets/photos/stock-lobby-bright.webp",
    pointB: "Первая смена в службе Guest Relations",
    nextB: ["Старший консьерж", "Менеджер по работе с гостями"],
    roleProfiles: ["rp-fos"],
    lessons: ["L06", "L07"],
    sims: ["S07", "S01"],
    exam: "E03",
    irl: {
      ask: "консьержа или менеджера Guest Relations",
      watch: "Составь для воображаемого гостя план вечера в Астане: ужин, прогулка, такси",
      tryIt: "Позвони в ресторан и узнай, можно ли забронировать стол на сегодня для гостя с аллергией",
      real: "Познакомься с консьержем отеля — встреча «Кофе с профи»",
    },
  },
  {
    id: "reservations",
    sphere: "front",
    title: "Специалист по бронированию",
    day: ["Принимаешь брони по телефону и почте", "Следишь, чтобы номера не продались дважды", "Работаешь с тарифами и группами"],
    photo: "/assets/photos/stock-reservations-headset.webp",
    pointB: "Первая смена в отделе бронирования",
    nextB: ["Старший специалист", "Revenue-аналитик"],
    roleProfiles: ["rp-res"],
    lessons: ["L04", "L05"],
    sims: ["S02", "S05"],
    exam: "E02",
    irl: {
      ask: "сотрудника отдела бронирования",
      watch: "Сравни цены одного отеля на трёх сайтах бронирования и найди разницу",
      tryIt: "Позвони в отель и спроси условия раннего заезда — запиши, как ответили",
      real: "Экскурсия в отдел бронирования отеля",
    },
  },
  {
    id: "waiter",
    sphere: "fnb",
    title: "Официант и хостес",
    day: ["Встречаешь и рассаживаешь гостей", "Ведёшь стол от аперитива до счёта", "Работаешь в команде зала"],
    photo: "/assets/photos/restaurant-astana.webp",
    pointB: "Первая смена в зале ресторана",
    nextB: ["Старший официант", "Менеджер зала"],
    roleProfiles: ["rp-fb"],
    lessons: ["L01", "L02", "L03"],
    sims: ["S03"],
    exam: "E01",
    irl: {
      ask: "официанта или хостес ресторана",
      watch: "Сходи в кафе и заметь: как тебя встретили, сколько ждал меню, как принесли счёт",
      tryIt: "Накрой дома стол на четверых по правилам сервировки и сфотографируй",
      real: "Пробная смена в ресторане-партнёре",
    },
  },
  {
    id: "bartender",
    sphere: "fnb",
    title: "Бармен",
    day: ["Готовишь напитки и коктейли", "Общаешься с гостями у стойки", "Следишь за запасами бара"],
    photo: "/assets/photos/stock-bartender.webp",
    pointB: "Первая смена за барной стойкой",
    nextB: ["Старший бармен", "Бар-менеджер"],
    roleProfiles: [],
    lessons: ["L03"],
    sims: ["S03"],
    irl: {
      ask: "бармена",
      watch: "Посиди у барной стойки и посчитай, сколько гостей бармен обслуживает за 15 минут",
      tryIt: "Приготовь дома три безалкогольных коктейля по рецептам",
      real: "Мастер-класс бармена у партнёра",
    },
  },
  {
    id: "barista",
    sphere: "coffee",
    title: "Бариста",
    day: ["Варишь кофе, за которым возвращаются", "Знаешь постоянных гостей по имени", "Держишь стойку в идеальном порядке"],
    photo: "/assets/photos/restaurant-welcome.webp",
    pointB: "Первая смена в кофейне",
    nextB: ["Старший бариста", "Управляющий кофейней"],
    roleProfiles: [],
    lessons: ["L03"],
    sims: [],
    irl: {
      ask: "бариста твоей любимой кофейни",
      watch: "Закажи один и тот же напиток в двух кофейнях и сравни: вкус, подачу, приветствие",
      tryIt: "Приготовь кофе дома тремя способами: турка, френч-пресс, капельный",
      real: "Мастер-класс бариста или «бариста на день» у партнёра",
    },
  },
  {
    id: "housekeeping",
    sphere: "hk",
    title: "Хаускипинг",
    day: ["Готовишь номера к заезду", "Проверяешь каждую деталь", "Растёшь до супервайзера"],
    photo: "/assets/photos/stock-housekeeping-towels.webp",
    pointB: "Первая смена в службе номерного фонда",
    nextB: ["Супервайзер этажа", "Менеджер хаускипинга"],
    roleProfiles: ["rp-hk", "rp-hks"],
    lessons: ["L08", "L09"],
    sims: ["S04"],
    exam: "E04",
    irl: {
      ask: "супервайзера или горничную отеля",
      watch: "Посмотри обзор номера любого отеля и найди 5 деталей, которые проверяют перед заездом",
      tryIt: "Застели кровать «по-гостиничному» и засеки время",
      real: "Экскурсия по служебным этажам отеля",
    },
  },
  {
    id: "banquet",
    sphere: "events",
    title: "Банкеты и ивенты",
    day: ["Готовишь свадьбы, конференции, корпоративы", "Держишь тайминг вечера", "Командуешь залом"],
    photo: "/assets/photos/stock-banquet-hall.webp",
    pointB: "Первое мероприятие в команде банкетной службы",
    nextB: ["Координатор мероприятий", "Банкетный менеджер"],
    roleProfiles: [],
    lessons: ["L02"],
    sims: ["S03", "S06"],
    exam: "E01",
    irl: {
      ask: "банкетного менеджера или ивент-координатора",
      watch: "Распиши тайминг свадьбы на 100 гостей: с 17:00 до 23:00",
      tryIt: "Помоги организовать праздник для друзей или семьи — по своему таймингу",
      real: "Помощь на мероприятии у партнёра",
    },
  },
  {
    id: "guide",
    sphere: "travel",
    title: "Гид",
    day: ["Ведёшь экскурсии для гостей", "Рассказываешь истории города", "Говоришь на нескольких языках"],
    photo: "/assets/cities/astana-bayterek.webp",
    pointB: "Первая экскурсия с группой",
    nextB: ["Гид на иностранном языке", "Организатор туров"],
    roleProfiles: [],
    lessons: [],
    sims: [],
    irl: {
      ask: "гида или сотрудника туркомпании",
      watch: "Сходи на любую экскурсию по городу и запиши, что удержало внимание группы",
      tryIt: "Проведи друзьям экскурсию на 20 минут по своему району",
      real: "Стажировка гидом у туркомпании-партнёра",
    },
  },
  {
    id: "resort",
    sphere: "travel",
    title: "Сезон на курорте",
    day: ["Работаешь сезон у озера, моря или в горах", "Жильё и питание чаще всего включены", "Много иностранных гостей"],
    photo: "/assets/cities/burabay-forest.webp",
    pointB: "Первый сезон на курорте",
    nextB: ["Старший смены на сезоне", "Менеджер службы в курортном отеле"],
    roleProfiles: ["rp-gsa"],
    titleIncludes: "сезон",
    lessons: ["L06", "L10"],
    sims: ["S06"],
    exam: "E05",
    irl: {
      ask: "того, кто уже работал сезон",
      watch: "Найди 3 курортных отеля Бурабая, Алаколя или Актау и сравни условия для персонала",
      tryIt: "Собери «чемодан сезонника»: документы, медкнижка, форма — по чек-листу",
      real: "Собеседование на сезон у курорта-партнёра",
    },
  },
  {
    id: "sales",
    sphere: "sales",
    title: "Продажи отеля",
    day: ["Продаёшь конференции и групповые заезды", "Ведёшь корпоративных клиентов", "Считаешь выгоду для отеля"],
    photo: "/assets/photos/shift-briefing.webp",
    pointB: "Первый месяц в отделе продаж",
    nextB: ["Менеджер по продажам", "Руководитель отдела продаж"],
    roleProfiles: [],
    lessons: ["L04"],
    sims: ["S02"],
    irl: {
      ask: "менеджера по продажам отеля",
      watch: "Изучи сайт отеля и найди, что он предлагает компаниям: залы, пакеты, цены",
      tryIt: "Напиши письмо-предложение для конференции на 50 человек",
      real: "Встреча с отделом продаж отеля",
    },
  },
];
export const roleById = Object.fromEntries(ROLES.map((r) => [r.id, r])) as Record<RoleId, Role>;
export const sphereById = Object.fromEntries(SPHERES.map((s) => [s.id, s])) as Record<SphereId, Sphere>;

// ── Путь: five steps from A to B ────────────────────────────────────────────

export type TaskKind = "lesson" | "simulation" | "exam" | "apply" | "cases" | "online" | "irl";
export interface PathTask {
  /** Shared tasks keep one id across all paths, so switching paths never loses them. */
  id: string;
  kind: TaskKind;
  title: string;
  /** Lesson / simulation / exam id, or route for «online». */
  ref?: string;
  to?: string;
  /** Hints for a real-life task: what to ask, what to note. */
  prompts?: string[];
  shared?: boolean;
}
export interface PathStep {
  n: 1 | 2 | 3 | 4 | 5;
  title: string;
  why: string;
  tasks: PathTask[];
}

export const STEP_TITLES = ["Узнать профессию", "Попробовать", "Подтвердить навыки", "Выйти в реальность", "Выйти на смену"] as const;

const ASK_PROMPTS = ["Что самое сложное в смене?", "Что важно знать в первый день?", "Как сюда попадают без опыта?"];

export function pathFor(role: Role): PathStep[] {
  const t = (step: number, n: number) => `${role.id}:${step}:${n}`;
  const lesson = (id: string, step: number, n: number): PathTask => ({ id: t(step, n), kind: "lesson", title: "Урок", ref: id });
  const sim = (id: string, step: number, n: number): PathTask => ({ id: t(step, n), kind: "simulation", title: "Практика", ref: id });

  const s1: PathTask[] = [
    role.lessons[0]
      ? lesson(role.lessons[0], 1, 1)
      : { id: t(1, 1), kind: "online", title: `Спроси Coach, как устроен день: ${lower(role.title)}`, to: "/guide" },
    { id: t(1, 2), kind: "irl", title: `Поговори: ${role.irl.ask}`, prompts: ASK_PROMPTS },
    { id: t(1, 3), kind: "irl", title: role.irl.watch, prompts: ["Запиши три детали, которые бросились в глаза"] },
  ];

  const s2: PathTask[] = [
    role.sims[0]
      ? sim(role.sims[0], 2, 1)
      : role.lessons[1]
        ? lesson(role.lessons[1], 2, 1)
        : { id: t(2, 1), kind: "online", title: "Разбери с Coach сложную ситуацию с гостем", to: "/guide" },
    ...(role.sims[0] && role.lessons[1] ? [lesson(role.lessons[1], 2, 2)] : []),
    { id: t(2, 3), kind: "irl", title: role.irl.tryIt, prompts: ["Что получилось?", "Что было неожиданно?"] },
    { id: t(2, 4), kind: "cases", title: "Реши 3 кейса дня", to: "/today" },
  ];

  const s3: PathTask[] = [
    role.exam
      ? { id: t(3, 1), kind: "exam", title: "Экзамен", ref: role.exam }
      : role.sims[1]
        ? sim(role.sims[1], 3, 1)
        : { id: t(3, 1), kind: "online", title: "Добавь в Паспорт навыки и опыт, которые уже есть", to: "/skills/edit" },
    { id: "shared:languages", kind: "online", title: "Укажи языки в Паспорте — гостям это важно", to: "/skills/edit", shared: true },
  ];

  const s4: PathTask[] = [
    { id: t(4, 1), kind: "irl", title: role.irl.real, prompts: ["С кем получилось поговорить?", "Что запомнилось?"] },
    { id: "shared:cv", kind: "online", title: "Собери резюме из Паспорта", to: "/skills/cv", shared: true },
  ];

  const hasVacancies = role.roleProfiles.length > 0;
  const s5: PathTask[] = [
    hasVacancies
      ? { id: t(5, 1), kind: "apply", title: "Откликнись на вакансии по этому пути", to: "/talent" }
      : { id: t(5, 1), kind: "irl", title: "Отправь резюме в три места, где хочешь работать", prompts: ["Куда ушло резюме?"] },
    { id: t(5, 2), kind: "irl", title: "Пройди собеседование", prompts: ["Что спросили?", "Что в следующий раз ответишь иначе?"] },
    { id: t(5, 3), kind: "irl", title: `Выйди на первую смену: ${lower(role.pointB)}`, prompts: ["Где и когда?"] },
  ];

  return [
    { n: 1, title: STEP_TITLES[0], why: "Сначала понять, что это за работа на самом деле", tasks: s1 },
    { n: 2, title: STEP_TITLES[1], why: "Попробовать до того, как решать", tasks: s2 },
    { n: 3, title: STEP_TITLES[2], why: "Работодатели смотрят на подтверждённые навыки", tasks: s3 },
    { n: 4, title: STEP_TITLES[3], why: "Увидеть работу вживую и подготовить резюме", tasks: s4 },
    { n: 5, title: STEP_TITLES[4], why: role.pointB, tasks: s5 },
  ];
}

export const NOT_MINE_REASONS = ["Скучно", "Слишком сложно", "Не моё по характеру", "Не те деньги", "Другое"];
