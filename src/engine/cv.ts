import { lcFirst, lower } from "@/i18n/runtime";
import type { ProfId } from "@/data/discovery";
import type { LearnerProfile } from "@/domain/types";

/**
 * Резюме: разбор текста, подсказки и связь с профессиями. Чистые функции, без догадок:
 * чего нет в тексте — остаётся пустым, человек дописывает сам.
 */
export interface CvEdu { institution: string; degree: string; year: string }
export interface CvExp { role: string; company: string; period: string; highlights: string }
export interface Cv {
  fullName: string;
  city: string;
  phone: string;
  email: string;
  bio: string;
  education: CvEdu[];
  experience: CvExp[];
  skills: string[];
  languages: string[];
  /** Дата рождения, ГГГГ-ММ-ДД. Видна только самому человеку: в профиль и отклики не переходит. */
  birth?: string;
  /** Желаемая должность словами из файла. */
  wish?: string;
}
export const emptyCv = (name = "", city = ""): Cv => ({ fullName: name, city, phone: "", email: "", bio: "", education: [], experience: [], skills: [], languages: [] });

/** Навыки, которые Coach узнаёт в тексте, и профессии, где они нужны. */
export const CV_SKILLS: { label: string; re: RegExp; profs: ProfId[] }[] = [
  { label: "Общение с гостями", re: /гост(ями|ей|и\b)|клиент|обслужив|\bguests?\b|client|customer|\bserv(ed|ing)\b/i, profs: ["fo", "concierge", "waiter", "guide", "resort"] }, // i18n:both
  { label: "Заселение и выезд", re: /заселен|размещен|check-?in|ресепш|check-?out|reception|front desk|accommodat/i, profs: ["fo", "concierge"] }, // i18n:both
  { label: "Бронирование", re: /брон|\bbooking|reservation/i, profs: ["reservations", "fo", "tour"] }, // i18n:both
  { label: "CRM и PMS", re: /\bcrm\b|\bpms\b|opera/i, profs: ["reservations", "fo", "sales"] },
  { label: "Excel и таблицы", re: /excel|таблиц|google sheets|spreadsheet/i, profs: ["revenue", "reservations", "sales"] }, // i18n:both
  { label: "Анализ данных", re: /power ?bi|\bsql\b|python|анализ данных|аналитик|data analy|\banalyst/i, profs: ["revenue"] }, // i18n:both
  { label: "Кофе", re: /бариста|эспрессо|кофе|barista|espresso|coffee/i, profs: ["barista"] }, // i18n:both
  { label: "Работа в зале", re: /официант|хостес|сервировк|waiter|waitress|\bhost(ess)?\b|waiting tables|table setting/i, profs: ["waiter", "banquet"] }, // i18n:both
  { label: "Коктейли и бар", re: /бармен|коктейл|bartend|barman|cocktail/i, profs: ["bartender"] }, // i18n:both
  { label: "Кухня", re: /повар|кухн|заготовк|\bcook|\bchef|kitchen|food prep/i, profs: ["cook"] }, // i18n:both
  { label: "Организация событий", re: /мероприят|ивент|событи|банкет|волонт|\bevents?\b|banquet|volunteer/i, profs: ["banquet", "tour", "resort"] }, // i18n:both
  { label: "Соцсети и съёмка", re: /\bsmm\b|соцсет|instagram|tiktok|видео|фотограф|social media|video|photograph/i, profs: ["smm"] }, // i18n:both
  { label: "Продажи", re: /продаж|переговор|\bsales\b|\bsold\b|negotiat/i, profs: ["sales", "tour"] }, // i18n:both
  { label: "Работа с жалобами", re: /жалоб|конфликт|complaint|conflict/i, profs: ["fo", "concierge", "hr"] }, // i18n:both
  { label: "Уборка и порядок", re: /уборк|хаускипинг|горничн|clean(ed|ing)|housekeep|room attendant/i, profs: ["housekeeping"] }, // i18n:both
  { label: "Экскурсии", re: /экскурс|\bгид|\btours?\b|excursion|tour guide/i, profs: ["guide", "tour"] }, // i18n:both
  { label: "Подбор и обучение людей", re: /рекрут|собеседован|обучал|recruit|interviewed|\btrained\b/i, profs: ["hr"] }, // i18n:both
];
export const CV_LANGS = ["Казахский", "Русский", "Английский", "Турецкий", "Китайский"];
const LANG_RE: [string, RegExp][] = [
  ["Казахский", /казахск\S*|қазақ\S*|kazakh/i], // i18n:both
  ["Русский", /русск\S*|russian/i], // i18n:both
  ["Английский", /английск\S*|english/i], // i18n:both
  ["Турецкий", /турецк\S*|turkish/i], // i18n:both
  ["Китайский", /китайск\S*|chinese/i], // i18n:both
];
export const findSkills = (text: string) => CV_SKILLS.filter((s) => s.re.test(text)).map((s) => s.label);

type Section = "bio" | "edu" | "exp" | "skills" | "langs" | "wish" | "other";
const HEADS: [RegExp, Section][] = [
  [/^(о себе|обо мне|профиль|about( me)?|summary|professional summary|profile|personal statement)$/i, "bio"], // i18n:both
  [/^(образование|высшее образование|среднее специальное образование|учёба|учеба|education|education and training)$/i, "edu"], // i18n:both
  [/^(желаемая должность( и зарплата)?|цель|objective|desired position|desired role)$/i, "wish"], // i18n:both
  [/^(опыт|опыт работы|трудовой опыт|практика|work experience|experience|employment|employment history|professional experience|internships?)$/i, "exp"], // i18n:both
  [/^(навыки|мои навыки|ключевые компетенции|ключевые навыки|профессиональные навыки|skills|key skills|core skills)$/i, "skills"], // i18n:both
  [/^(языки|владение языками|знание языков|languages)$/i, "langs"], // i18n:both
  [/^(контакты|контактная информация|личные данные|личная информация|повышение квалификации, курсы|дополнительная информация|интересы|хобби|сертификаты|дополнительно|достижения|проекты|рекомендации|contacts?|contact information|personal details|additional information|achievements|hobbies|interests|certificates|certifications|projects|references)$/i, "other"], // i18n:both
];
const EMAIL = /[\w.+-]+@[\w-]+\.[\w.-]*\w/;
const PHONE = /(?:\+\s?7|\b[78])[\s().-]*\d{3}[\s().-]*\d{3}[\s.-]*\d{2}[\s.-]*\d{2}(?!\d)/;
const MONTH_RE = [/^(январ|jan)/i, /^(феврал|feb)/i, /^(март|mar)/i, /^(апрел|apr)/i, /^(ма[йя]|may)/i, /^(июн|jun)/i, /^(июл|jul)/i, /^(август|aug)/i, /^(сентябр|sep)/i, /^(октябр|oct)/i, /^(ноябр|nov)/i, /^(декабр|dec)/i]; // i18n:both
const iso = (y: number, m: number, d: number) => {
  const t = new Date(Date.UTC(y, m - 1, d));
  return y > 1930 && y < 2020 && t.getUTCMonth() === m - 1 && t.getUTCDate() === d ? t.toISOString().slice(0, 10) : undefined;
};
/** Дату берём только рядом со словами о рождении: в резюме много других дат. */
export function findBirth(raw: string): string | undefined {
  const near = raw.match(/(?:дата рождения|родил(?:ась|ся|\(ась\)|\(ся\))?|туған күні|date of birth|birth ?date|\bdob\b|born)[\s:.,—–-]*([^\n]{4,40}|\n[^\n]{4,40})/i)?.[1]; // i18n:both
  if (!near) return undefined;
  const n = near.match(/(\d{1,2})[./-](\d{1,2})[./-]((?:19|20)\d{2})/);
  if (n) return iso(+n[3], +n[2], +n[1]);
  const y = near.match(/((?:19|20)\d{2})-(\d{2})-(\d{2})/);
  if (y) return iso(+y[1], +y[2], +y[3]);
  // «12 марта 2004», “12 March 2004” or “March 12, 2004”.
  const us = near.match(/([a-z]+)\.?\s+(\d{1,2}),?\s+((?:19|20)\d{2})/i);
  const w = us ? [us[0], us[2], us[1], us[3]] : near.match(/(\d{1,2})\s+([а-яёa-z]+)\.?,?\s+((?:19|20)\d{2})/i); // i18n:both
  const m = w ? MONTH_RE.findIndex((re) => re.test(w[2])) : -1;
  return w && m >= 0 ? iso(+w[3], m + 1, +w[1]) : undefined;
}
export const ageOf = (birth: string, now = new Date()) => {
  const [y, m, d] = birth.split("-").map(Number);
  return now.getFullYear() - y - (now.getMonth() + 1 < m || (now.getMonth() + 1 === m && now.getDate() < d) ? 1 : 0);
};
/** «СЕРИКОВА ДАНА ЕРЛАНОВНА» → «Дана Серикова»: дальше по приложению человека зовут по имени. */
function tidyName(raw: string) {
  const w = strip(raw).split(/\s+/).map((x) => (x.length > 1 && x === x.toUpperCase() ? x[0] + x.slice(1).toLowerCase() : x));
  const patronymic = (x = "") => /(вич|вна|улы|ұлы|кызы|қызы)$/i.test(x); // i18n:both
  if (w.length === 3 && patronymic(w[2])) return `${w[1]} ${w[0]}`;
  if (w.length === 3 && patronymic(w[1])) return `${w[0]} ${w[2]}`;
  return w.join(" ");
}
const DURATION = /^\d+\s*(год|года|лет|месяц|мес|years?|yrs?|months?|mos?)[а-я]*\.?(\s+\d+\s*(месяц|мес|months?|mos?)[а-я]*\.?)?$/i; // i18n:both
const CITY = /Астана|Алматы|Шымкент|Актау|Бурабай|Караганда|Актобе|Туркестан|Атырау|Павлодар|Костанай|Astana|Almaty|Shymkent|Aktau|Burabay|Karaganda|Aktobe|Turkistan|Atyrau|Pavlodar|Kostanay/; // i18n:both
const CITY_NAMES: [RegExp, string][] = [
  [/Астана|Astana/, "Астана"], [/Алматы|Almaty/, "Алматы"], [/Шымкент|Shymkent/, "Шымкент"], [/Актау|Aktau/, "Актау"], [/Бурабай|Burabay/, "Бурабай"], [/Караганда|Karaganda/, "Караганда"], // i18n:both
  [/Актобе|Aktobe/, "Актобе"], [/Туркестан|Turkistan/, "Туркестан"], [/Атырау|Atyrau/, "Атырау"], [/Павлодар|Pavlodar/, "Павлодар"], [/Костанай|Kostanay/, "Костанай"], // i18n:both
];
const YEARS = /(?:[А-Яа-яёA-Za-z]+\.?\s+)?(?:19|20)\d{2}\s*(?:[—–-]\s*(?:(?:[А-Яа-яёA-Za-z]+\.?\s+)?(?:19|20)\d{2}|настоящее время|сейчас|н\.\s?в\.|по н\.\s?в\.|present|now|current))?/i; // i18n:both
const SCHOOL = /универс|институт|колледж|академи|школ|лицей|гимнази|university|college|institute|school|\bAITU\b/i; // i18n:both
const strip = (s: string) => s.replace(/^[\s,;:|·•—–-]+|[\s,;:|·•—–-]+$/g, "");
const isBullet = (l: string) => /^\s*[•·▪*–—-]\s+/.test(l);
const parts = (l: string) => l.split(/\s+[—–|·-]\s+|,\s+|\s{3,}/).map(strip).filter(Boolean);

export function parseCv(raw: string): Cv {
  const cv = emptyCv();
  const lines = raw.replace(/\r/g, "").replace(/\u00a0/g, " ").split("\n").map((l) => l.trim()).filter(Boolean);
  if (!lines.length) return cv;
  cv.email = raw.match(EMAIL)?.[0] ?? "";
  cv.phone = raw.match(PHONE)?.[0].trim() ?? "";
  cv.birth = findBirth(raw);

  const by: Record<Section | "head", string[]> = { head: [], bio: [], edu: [], exp: [], skills: [], langs: [], wish: [], other: [] };
  let labelled = "";
  let at: Section | "head" = "head";
  for (const l of lines) {
    const own = l.match(/^(?:фио|ф\.и\.о\.|имя(?: и фамилия)?|name|full name)\s*[:—–-]\s*(.+)$/i); // i18n:both
    if (own) { labelled ||= own[1].split(/\s{3,}/)[0]; continue; }
    // «Опыт работы — 1 год 2 месяца»: срок у заголовка его не меняет.
    const bare = l.replace(/[:.]+$/, "").replace(/\s*[—–-]\s*\d+\s*(год|года|лет|месяц|year|month).*$/i, "").trim(); // i18n:both
    const h = HEADS.find(([re]) => re.test(bare));
    if (h) { at = h[1]; continue; }
    const inline = l.match(/^([^:]{3,28}):\s*(.+)$/);
    const ih = inline && HEADS.find(([re]) => re.test(inline[1].trim()));
    if (ih) { by[ih[1]].push(inline[2]); at = ih[1]; continue; }
    by[at].push(l);
  }

  const plain = /^[А-ЯЁӘҒҚҢӨҰҮҺІA-Z][\p{L}-]+(?:\s+[А-ЯЁӘҒҚҢӨҰҮҺІA-Z][\p{L}-]+){1,2}$/u; // i18n:both
  const name = labelled || by.head.map((l) => l.split(/\s{3,}/)[0]).find((l) => plain.test(l) && !/резюме|curriculum|resume|résumé/i.test(l) && !CITY.test(l) && !roleOfTitle(l)); // i18n:both
  cv.fullName = name ? tidyName(name) : "";
  cv.wish = strip((by.wish.find((l) => !/\d{2}/.test(l)) ?? by.head.map((l) => l.match(/^(?:должность|позиция|желаемая должность|position|desired position)\s*:\s*(.+)$/i)?.[1]).find(Boolean) ?? by.head.find((l) => l !== name && l.length < 60 && !!roleOfTitle(l)) ?? "").split(/\s{3,}/)[0]) || undefined; // i18n:both
  const city = (by.head.join(" ").match(CITY) ?? raw.match(CITY))?.[0] ?? "";
  cv.city = CITY_NAMES.find(([re]) => re.test(city))?.[1] ?? city;
  cv.bio = by.bio.join(" ");

  // Учёба: новая запись начинается с названия учебного заведения.
  for (const l of by.edu) {
    const year = [...l.matchAll(/(?:19|20)\d{2}/g)].pop()?.[0] ?? "";
    const rest = strip(l.replace(YEARS, ""));
    const last = cv.education[cv.education.length - 1];
    if (SCHOOL.test(l) || !last) {
      const [institution, ...more] = parts(rest);
      cv.education.push({ institution: institution ?? "", degree: more.filter((x) => !CITY.test(x) || x.length > 14).join(", "), year });
    } else {
      if (rest) last.degree = [last.degree, rest].filter(Boolean).join(", ");
      last.year ||= year;
    }
  }

  // Опыт: строка с годами начинает новую запись; должность может стоять строкой выше.
  let pending = "";
  // «Июнь 2025 —» и «сентябрь 2025» на двух строках — одна дата; срок «4 месяца» и адрес сайта пропускаем.
  const exp: string[] = [];
  for (const l of by.exp) {
    if (DURATION.test(l) || /^(www\.|https?:)/i.test(l)) continue;
    const prev = exp[exp.length - 1];
    if (prev && /(?:19|20)\d{2}\s*[—–-]$/.test(prev)) exp[exp.length - 1] = `${prev} ${l}`;
    else exp.push(l);
  }
  const bareDate = (l: string) => YEARS.test(l) && strip(l.replace(YEARS, "")).length < 3;
  // Как в hh.kz: сначала даты, под ними компания, потом должность.
  const dateFirst = !!exp[0] && bareDate(exp[0]);
  for (const [i, l] of exp.entries()) {
    const last = cv.experience[cv.experience.length - 1];
    const y = l.match(YEARS)?.[0];
    if (y && !isBullet(l)) {
      const own = parts(strip(l.replace(YEARS, "")));
      const p = [...(pending ? parts(pending) : []), ...own];
      cv.experience.push({ role: p[0] ?? "", company: p.slice(1).filter((x) => !CITY.test(x) || x.length > 14).join(", "), period: strip(y), highlights: "" });
      pending = "";
      continue;
    }
    const text = strip(l);
    // Строка прямо перед датами — это заголовок места; PDF и Word теряют маркеры списка, поэтому по виду строки не гадаем.
    const next = exp[i + 1];
    if (dateFirst && last && !isBullet(l) && !last.highlights && (!last.company || !last.role)) {
      if (last.company && (text.match(CITY)?.[0] === text || /^[\p{L}-]+,\s*www/iu.test(text))) continue;
      if (!last.company) last.company = text;
      else last.role = text;
      continue;
    }
    if (!dateFirst && !isBullet(l) && text.length < 90 && next && !isBullet(next) && bareDate(next)) pending = pending ? `${pending} — ${text}` : text;
    else if (last && !last.company && !isBullet(l) && !last.highlights && text.length < 70) last.company = text;
    else if (last) last.highlights = last.highlights ? `${last.highlights}${/^[а-яёa-z]/.test(text) || /[.!?;,:]$/.test(last.highlights) ? "" : "."} ${text}` : text; // i18n:both
  }

  // Длинный список в PDF переносится посреди навыка: «Работа с» + «жалобами».
  const skillLines = by.skills.reduce<string[]>((out, l) => {
    const prev = out[out.length - 1];
    if (prev && /[,;]/.test(prev) && !/[,;]$/.test(prev) && /^[а-яёa-z]/.test(l)) out[out.length - 1] = `${prev} ${l}`; // i18n:both
    else out.push(l);
    return out;
  }, []);
  const listed = skillLines.flatMap((l) => l.split(/[,;•·|]/)).map((x) => strip(x)).filter((x) => x.length > 1 && x.length < 40);
  const known = findSkills([...by.skills, ...by.exp].join(" "));
  cv.skills = [...new Set([...listed, ...known])].slice(0, 14);

  const langText = by.langs.length ? by.langs.join(", ") : raw;
  LANG_RE.forEach(([label, re]) => {
    const chunk = langText.split(/[,;\n•|]/).find((c) => re.test(c));
    if (!chunk || (!by.langs.length && !/язык|[ABC][12]\b|свободно|родной|language|native|fluent/i.test(chunk))) return; // i18n:both
    const lvl = chunk.match(/\b[ABC][12]\b|свободно|родной|базовый|средний|native|fluent|basic|intermediate|advanced/i)?.[0]; // i18n:both
    cv.languages.push(lvl ? `${label} (${lvl})` : label);
  });
  return cv;
}

/** Только опыт и навыки: в «О себе» человек пишет и о том, чего хочет, — это не доказательство умения. */
export const cvText = (cv: Cv) => [...cv.experience.flatMap((e) => [e.role, e.highlights]), ...cv.skills].join(" ");
export const cvFilled = (cv: Cv) => !!cv.fullName.trim() && (cv.education.length > 0 || cv.experience.length > 0 || cv.skills.length > 0);

/** Профессии, где человек уже работал — только по названию должности. */
const ROLE_RE: [RegExp, ProfId][] = [
  [/ресепш|администратор|front (office|desk)|портье|reception|guest service agent/i, "fo"], [/консьерж|guest relation|concierge/i, "concierge"], [/брон|reservation|booking/i, "reservations"], // i18n:both
  [/официант|хостес|waiter|waitress|\bhost(ess)?\b/i, "waiter"], [/бармен|bartend|barman/i, "bartender"], [/бариста|barista/i, "barista"], [/горничн|хаускип|housekeep|room attendant|\bmaid\b/i, "housekeeping"], // i18n:both
  [/банкет|координатор (свад|событ|мероп)|ивент|banquet|(event|wedding) (coordinator|manager|assistant)/i, "banquet"], [/\bгид|экскурс|\bguide\b/i, "guide"], [/аниматор|вожат|animator|entertainer|camp (leader|counsell?or)/i, "resort"], [/продаж|sales/i, "sales"], // i18n:both
  [/повар|кондитер|\bcook|\bchef|pastry|baker/i, "cook"], [/smm|контент|мобилограф|content|videograph/i, "smm"], [/\bhr\b|рекрут|кадр|recruit|human resources/i, "hr"], [/аналитик|analyst|revenue/i, "revenue"], [/турменедж|турагент|travel (agent|manager)|tour operator/i, "tour"], // i18n:both
];
export const cvRoles = (cv: Cv): ProfId[] => [...new Set(cv.experience.flatMap((e) => ROLE_RE.filter(([re]) => re.test(e.role)).map(([, p]) => p)))];
export const roleOfTitle = (title: string): ProfId | undefined => ROLE_RE.find(([re]) => re.test(title))?.[1];
/** Навыки из резюме, которые нужны в профессии. */
export function cvSkillsFor(cv: Cv, prof: ProfId): string[] {
  const text = cvText(cv);
  return CV_SKILLS.filter((s) => s.profs.includes(prof) && (cv.skills.includes(s.label) || s.re.test(text))).map((s) => s.label);
}

export interface CvTip { id: string; text: string }
/** Что Coach советует доделать. Пустой список — резюме готово. */
export function cvTips(cv: Cv): CvTip[] {
  const t: CvTip[] = [];
  if (!cv.city) t.push({ id: "city", text: "Укажи город — по нему подбираются вакансии рядом." });
  if (!cv.phone && !cv.email) t.push({ id: "contact", text: "Добавь телефон или почту, чтобы с тобой могли связаться." });
  if (!cv.education.length) t.push({ id: "edu", text: "Добавь учёбу: где и на кого." });
  if (!cv.experience.length) t.push({ id: "exp", text: "Опыта ещё нет? Впиши практику, волонтёрство или помощь на мероприятии." });
  else if (cv.experience.some((e) => !e.highlights.trim())) t.push({ id: "exp-what", text: "Допиши, что входило в работу на каждом месте, — хватит одного предложения." });
  else if (!cv.experience.some((e) => /\d/.test(e.highlights))) t.push({ id: "exp-num", text: "Добавь одну цифру: сколько гостей, столов или заказов за смену." });
  if (cv.skills.length < 3) t.push({ id: "skills", text: "Назови хотя бы три навыка." });
  if (!cv.languages.length) t.push({ id: "langs", text: "Отметь языки: в сервисе они решают многое." });
  else if (cv.languages.some((l) => l.startsWith("Английский") && !l.includes("("))) t.push({ id: "en", text: "Укажи уровень английского, например B1." });
  return t;
}

/** «О себе» из того, что человек уже написал. Ничего не придумывает. */
export function draftBio(cv: Cv, directions: string[]): string {
  const e = cv.education[0];
  const x = cv.experience[0];
  const out = [
    e?.institution ? `${e.degree ? `${e.degree}, ` : ""}${e.institution}.` : "",
    x?.role ? `Опыт: ${lcFirst(x.role)}${x.company ? `, ${x.company}` : ""}.` : "",
    cv.skills.length ? `Умею: ${cv.skills.slice(0, 3).map((s) => (/^[A-ZА-Я]{2}|^[A-Z]/.test(s) ? s : lcFirst(s))).join(", ")}.` : "", // i18n:both
    directions.length ? `Интересные направления: ${directions.map((d) => lower(d)).join(", ")}.` : "",
  ];
  return out.filter(Boolean).join(" ");
}

/** Полных лет опыта по датам в резюме; меньше года — 0. */
export function cvYears(cv: Cv, now = new Date().getFullYear()): number {
  return cv.experience.reduce((sum, e) => {
    const ys = [...e.period.matchAll(/(?:19|20)\d{2}/g)].map((m) => Number(m[0]));
    if (/настоящ|сейчас|н\.\s?в|present|now|current|today/i.test(e.period)) ys.push(now); // i18n:both
    return sum + (ys.length ? Math.max(...ys) - Math.min(...ys) : 0);
  }, 0);
}

/** Сохранённое резюме становится профилем: его видят раздел «Я», отклики и мэтчи. */
export function cvToProfile(cv: Cv, directions: string[]): Partial<LearnerProfile> {
  return {
    fullName: cv.fullName.trim(),
    city: cv.city,
    phone: cv.phone,
    email: cv.email,
    bio: cv.bio,
    headline: directions.join(" · ") || cv.experience[0]?.role || "",
    desiredRole: directions[0] ?? cv.experience[0]?.role ?? "",
    languages: cv.languages,
    specializations: cv.skills,
    yearsExperience: cvYears(cv),
    experience: cv.experience.map((e, i) => ({ id: `cv-x${i}`, city: "", ...e })),
    education: cv.education.map((e, i) => ({ id: `cv-e${i}`, ...e })),
  };
}
export const cvFromProfile = (p: LearnerProfile): Cv => ({
  fullName: p.fullName, city: p.city, phone: p.phone, email: p.email, bio: p.bio, skills: p.specializations,
  languages: p.languages.map((l) => {
    const known = LANG_RE.find(([, re]) => re.test(l))?.[0];
    return known ? [known, l.match(/\(.+\)/)?.[0]].filter(Boolean).join(" ") : l;
  }),
  education: p.education.map(({ institution, degree, year }) => ({ institution, degree, year })),
  experience: p.experience.map(({ role, company, period, highlights }) => ({ role, company, period, highlights })),
});
