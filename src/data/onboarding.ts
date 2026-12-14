/**
 * Onboarding: Rixos Hotels and Rixos President Astana (Phase 9).
 * Every fact below comes from a public source listed in SOURCES; where sources disagree we say so
 * instead of picking a number. The org chart is the typical structure of a five-star hotel,
 * labelled as such in the UI: the hotel's real chart comes from its HR.
 * Photos: Wikimedia Commons under open licences (credits shown under each photo, see PHOTO_CREDITS).
 */

export type SourceId = "brand-guide" | "wiki-astana" | "rixos-astana" | "rixos-kz" | "accor-aic" | "ennismore-2025" | "wta" | "accor-meetings" | "visit-astana";

export const SOURCES: Record<SourceId, { title: string; url: string }> = {
  "brand-guide": { title: "Umbrex: гид по бренду Rixos", url: "https://umbrex.com/resources/global-hotel-brand-guide/rixos/" },
  "wiki-astana": { title: "Wikipedia: Rixos President Astana", url: "https://en.wikipedia.org/wiki/Rixos_President_Astana" },
  "rixos-astana": { title: "rixos.com: Rixos President Astana", url: "https://www.rixos.com/hotel-resort/rixos-president-astana" },
  "rixos-kz": { title: "rixos.com: Казахстан", url: "https://www.rixos.com/destinations/kazakhstan" },
  "accor-aic": { title: "Accor: All-Inclusive Collection", url: "https://group.accor.com/en/news-stories/all-inclusive-collection" },
  "ennismore-2025": { title: "Ennismore: итоги открытий 2025", url: "https://ennismore.com/stories/round-up-ennismores-most-exciting-openings-of-2025/" },
  wta: { title: "World Travel Awards: Kazakhstan's Leading Hotel", url: "https://www.worldtravelawards.com/award-kazakhstans-leading-hotel-2025" },
  "accor-meetings": { title: "Accor Meetings: Rixos President Astana", url: "https://meetings.accor.com/hotel/B1Q3/index.en.shtml" },
  "visit-astana": { title: "Visit Astana: Rixos President Astana", url: "https://visitastana.kz/en/about-city/where-to-stay/rixos-president-astana-hotel/" },
};

export interface Photo {
  src: string;
  alt: string;
  credit: string;
}

export type PhotoKey = "astana" | "astanaLobby" | "sea" | "city" | "resort" | "atrium";

export const PHOTOS = {
  astana: { src: "/assets/rixos/astana-exterior.webp", alt: "Здание Rixos President Astana", credit: "Kayhan Ertugrul · CC BY-SA 3.0 · Wikimedia Commons" },
  astanaLobby: { src: "/assets/rixos/astana-lobby.webp", alt: "Лобби Rixos President Astana", credit: "RG72 · CC BY-SA 4.0 · Wikimedia Commons" },
  sea: { src: "/assets/rixos/brand-sea.webp", alt: "Отель Rixos в Дубровнике на берегу Адриатики", credit: "Rosemary Dukelow · CC BY 2.0 · Wikimedia Commons" },
  city: { src: "/assets/rixos/brand-city.webp", alt: "Rixos Pera Istanbul", credit: "qwesy qwesy · CC BY 3.0 · Wikimedia Commons" },
  resort: { src: "/assets/rixos/brand-resort.webp", alt: "Rixos Premium Bodrum, вид на залив", credit: "Kayhan Ertugrul · CC BY-SA 3.0 · Wikimedia Commons" },
  atrium: { src: "/assets/rixos/brand-atrium.webp", alt: "Атриум отеля Rixos в Дубровнике", credit: "Panek · CC BY-SA 4.0 · Wikimedia Commons" },
} satisfies Record<PhotoKey, Photo>;

export const LOGO = "/assets/rixos/logo.svg";
export const WORDMARK = "/assets/rixos/logo-wordmark.svg";

/* ---------- brand ---------- */

export const BRAND = {
  name: "Rixos Hotels",
  idea: "All Inclusive, All Exclusive",
  lead: "Турецкий бренд люксовых отелей и курортов: «всё включено» на уровне пятизвёздочного сервиса — кухня, развлечения, спа и внимание к каждому гостю.",
  facts: [
    { k: "Основан", v: "2000, Анталья (Турция)", src: "brand-guide" as SourceId },
    { k: "Основатель", v: "Fettah Tamince", src: "accor-aic" as SourceId },
    { k: "Сегодня", v: "в группе Ennismore (совместное предприятие с Accor)", src: "ennismore-2025" as SourceId },
    { k: "Формат", v: "курорты «всё включено» и городские отели", src: "accor-aic" as SourceId },
  ],
  /** What the concept means for a new employee: our reading of the brand, not official brand values. */
  forYou: [
    { title: "Гость не считает чеки", text: "В концепции «всё включено» рестораны и сервис уже входят в отдых. Твоя задача — чтобы гость чувствовал щедрость, а не ограничения.", tip: "На практике: предлагай, а не жди просьбы.", photo: "atrium" as PhotoKey },
    { title: "Корни в Турции", text: "Бренд вырос из курортов Антальи. Тёплый приём и внимание к деталям — то, чего гости ждут от Rixos.", tip: "На практике: улыбка и имя гостя с первой минуты.", photo: "resort" as PhotoKey },
    { title: "Целый день, а не только заселение", text: "Кухня, спа и мероприятия — гость проводит в отеле весь день, и каждый отдел отвечает за его впечатление.", tip: "На практике: знай, что происходит в соседних отделах.", photo: "sea" as PhotoKey },
  ],
};

/* ---------- history ---------- */

export const HISTORY: { year: string; title: string; text: string; src: SourceId; photo?: PhotoKey }[] = [
  { year: "2000", title: "Первый Rixos в Анталье", text: "Fettah Tamince открывает Rixos в Анталье, Турция. Так начинается бренд, который вырос из курортов «всё включено».", src: "brand-guide", photo: "resort" },
  { year: "2005", title: "Rixos President Astana", text: "За 9 месяцев построен Rixos President Astana — первый пятизвёздочный отель Казахстана.", src: "wiki-astana", photo: "astana" },
  { year: "2016–2017", title: "Партнёрство с Accor", text: "Rixos и Accor объединяют усилия для развития направления «всё включено». В источниках указаны оба года.", src: "accor-aic" },
  { year: "2021", title: "Rixos в группе Ennismore", text: "Rixos входит в Ennismore — совместное предприятие Accor и Ennismore.", src: "ennismore-2025", photo: "city" },
  { year: "2023", title: "ALL Inclusive Collection", text: "Запуск ALL Inclusive Collection: Rixos вместе с SLS, SO/ и Hyde.", src: "accor-aic" },
  { year: "2025", title: "Новые отели и страны", text: "Открыты Rixos Obhur Jeddah (Саудовская Аравия) и Rixos Montaza Alexandria (Египет); объявлены первые курорты Rixos в Мексике.", src: "ennismore-2025", photo: "sea" },
];

/* ---------- where ---------- */

export const KAZAKHSTAN: { name: string; city: string; note: string }[] = [
  { name: "Rixos President Astana", city: "Астана", note: "городской отель, первый «пятизвёздочник» страны" },
  { name: "Rixos Almaty", city: "Алматы", note: "237 номеров и сюитов, рядом с парком в центре" },
  { name: "Rixos Borovoe", city: "Бурабай", note: "курорт на озере Щучье, 190 номеров и сюитов" },
  { name: "Rixos Water World Aktau", city: "Актау", note: "курорт на Каспии по концепции All Inclusive, All Exclusive" },
  { name: "Rixos Khadisha Shymkent", city: "Шымкент", note: "отель на юге страны, на историческом Шёлковом пути" },
];

export const WORLD = ["Турция", "ОАЭ", "Египет", "Саудовская Аравия", "Казахстан", "Мексика — объявлено"];

/* ---------- Rixos President Astana ---------- */

export const ASTANA = {
  name: "Rixos President Astana",
  lead: "Городской отель в центре столицы. Здесь проходили форумы ОБСЕ, переговоры по Сирии в «астанинском формате» (2017) и Исламский финансовый форум (2011).",
  facts: [
    { k: "Открыт", v: "2005 · построен за 9 месяцев", src: "wiki-astana" as SourceId },
    { k: "Номера", v: "190 номеров и сюитов: Deluxe, Junior, Premium, Presidential", src: "rixos-astana" as SourceId, note: "в других источниках 173–184" },
    { k: "Рестораны", v: "3 ресторана, среди них Al Farabi и Aksam", src: "rixos-astana" as SourceId },
    { k: "Спа", v: "Anjana Spa: бассейн, сауна, турецкий хаммам", src: "visit-astana" as SourceId },
    { k: "Мероприятия", v: "залы на 1–500 гостей", src: "accor-meetings" as SourceId },
  ],
};

export const AWARDS: { title: string; years: string; by: string; src: SourceId }[] = [
  { title: "Kazakhstan's Leading Hotel", years: "2022, 2023, 2024, 2025", by: "World Travel Awards", src: "wta" },
  { title: "Kazakhstan's Leading Hotel", years: "2017", by: "по данным Wikipedia", src: "wiki-astana" },
  { title: "Kazakhstan's Leading Hotel Suite — Royal Suite", years: "2025", by: "World Travel Awards", src: "wta" },
  { title: "Travellers' Choice", years: "2017, 2019", by: "Tripadvisor", src: "wiki-astana" },
  { title: "Global Award", years: "2015", by: "Luxury Travel Guide", src: "wiki-astana" },
];

/* ---------- typical org chart of a five-star hotel ---------- */

export interface Dept {
  id: string;
  name: string;
  head: string;
  teams: string[];
  you?: string;
}

export const ORG: { top: string; second: string; depts: Dept[] } = {
  top: "Генеральный менеджер",
  second: "Операционный директор / Hotel Manager",
  depts: [
    { id: "fo", name: "Служба приёма", head: "Front Office Manager", teams: ["Ресепшн", "Консьерж", "Guest Relations", "Белл-сервис"], you: "Сюда приходят администраторы и стажёры ресепшн" },
    { id: "hk", name: "Хаускипинг", head: "Executive Housekeeper", teams: ["Номерной фонд", "Общественные зоны", "Прачечная"] },
    { id: "fb", name: "Рестораны и бары", head: "F&B Director", teams: ["Рестораны", "Бары", "Банкеты", "Кухня"] },
    { id: "spa", name: "Спа и велнес", head: "Spa Manager", teams: ["Спа", "Фитнес", "Бассейн"] },
    { id: "sales", name: "Продажи и мероприятия", head: "Director of Sales", teams: ["Продажи", "MICE", "Маркетинг"] },
    { id: "back", name: "Поддержка", head: "Руководители служб", teams: ["HR и обучение", "Финансы", "Инженерная служба", "Безопасность", "IT"] },
  ],
};

/* ---------- first days ---------- */

export const FIRST_DAYS: { when: string; items: { text: string; to?: string }[] }[] = [
  {
    when: "До выхода",
    items: [
      { text: "Прочитай про бренд и отель на этой странице" },
      { text: "Пройди стандарты сервиса", to: "/standards" },
      { text: "Подготовь вопросы HR: график, форма, питание, пропуск" },
    ],
  },
  {
    when: "Первый день",
    items: [
      { text: "Знакомство с руководителем и командой отдела" },
      { text: "Экскурсия по отелю: лобби, рестораны, спа, служебные зоны" },
      { text: "Правила безопасности и действия при тревоге" },
    ],
  },
  {
    when: "Первая неделя",
    items: [
      { text: "Работа в паре с наставником на смене" },
      { text: "Урок и практика: трудный разговор с гостем", to: "/simulation/S01" },
      { text: "Короткая встреча с руководителем: что получилось, что нет" },
    ],
  },
  {
    when: "Первый месяц",
    items: [
      { text: "Экзамен по стандартам своей роли", to: "/assessment" },
      { text: "Цель на следующий шаг в карьере — обсуди с Coach", to: "/guide" },
    ],
  },
];
