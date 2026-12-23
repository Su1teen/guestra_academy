import { isEn, locale } from "@/i18n/runtime";
import type { PerkKey, Vacancy } from "@/domain/types";
import { EMPLOYMENT_LABEL, PERK_LABEL, type VacancyCard } from "./talent";

/** Search intent is only derived from published vacancy fields, never from inferred qualifications. */
export type VacancySearch = {
  raw: string;
  terms: string[];
  cities: string[];
  departments: string[];
  employment: Vacancy["employment"][];
  schedules: string[];
  perks: PerkKey[];
  training: boolean;
  minSalary?: number;
  labels: string[];
};

const deptAliases: Record<string, { label: string; pattern: string }> = {
  fo: { label: "Ресепшн и гости", pattern: "ресепш[еэ]?н[а-я]*|reception|front office|фронт офис|стойк[а-я]* прием[а-я]*|служб[а-я]* прием[а-я]*" },
  fb: { label: "Рестораны и бары", pattern: "ресторан[а-я]*|рестик[а-я]*|кафе|restaurant[s]?|общепит[а-я]*|f b" },
  hk: { label: "Хаускипинг", pattern: "хаускипинг[а-я]*|housekeeping|уборк[а-я]* номеров" },
  res: { label: "Бронирование", pattern: "бронирован[а-я]*|reservation[s]?" },
  kitchen: { label: "Кухня", pattern: "кухн[а-я]*" },
  events: { label: "Ивенты и банкеты", pattern: "ивент[а-я]*|свадьб[а-я]*" },
  travel: { label: "Туризм и сезон", pattern: "туризм[а-я]*|курорт[а-я]*" },
  office: { label: "Офис отеля", pattern: "работ[а-я]* в офисе|офис отеля" },
  ops: { label: "Менеджмент", pattern: "менеджмент[а-я]*|управлен[а-я]* отел[а-я]*" },
};
export const SEARCH_DEPARTMENTS = Object.entries(deptAliases).map(([id, { label }]) => ({ id, label }));
const cityAliases: Record<string, string> = {
  Астана: "астан[аеуы]?|astana|нур султан[ае]?|нурсултан[ае]?",
  Алматы: "алматы|алмат[ауеы]|almaty|алма ата[ае]?",
  Бурабай: "бураба[йеяю]|burabay|борово[еом]+",
  Актау: "актау|aktau",
  Шымкент: "шымкент[а-я]*|shymkent",
  Туркестан: "туркестан[а-я]*|turkistan",
  Караганда: "караганд[а-я]*|karaganda",
  Павлодар: "павлодар[а-я]*|pavlodar",
  Атырау: "атырау|atyrau",
  "Усть-Каменогорск": "усть каменогорск[а-я]*|оскемен[а-я]*",
  Кольсай: "кольса[йея]",
};
const perkAliases: Record<PerkKey, string> = {
  housing: "жиль[а-я]*|проживан[а-я]*|общежити[а-я]*|housing",
  meals: "питани[а-я]*|ед[аыу]|обед[а-я]*|meal[s]?",
  transfer: "трансфер[а-я]*|развозк[а-я]*|transfer",
  official: "официальн[а-я]* оформлен[а-я]*|официальн[а-я]*|трудов[а-я]* договор[а-я]*",
  training: "обучен[а-я]*|обучают|training",
  tips: "чаев[а-я]*|tips|сервисн[а-я]* сбор[а-я]*",
  bonus: "бонус[а-я]*|преми[а-я]*",
  uniform: "униформ[а-я]*|форм[а-я]*",
};
const stopWords = new Set(["ищу", "хочу", "найти", "найди", "покажи", "подбери", "помоги", "пожалуйста", "мне", "работа", "работу", "работы", "работать", "вакансия", "вакансии", "вакансию", "в", "на", "по", "для", "с", "со", "и", "как", "где", "какие", "есть", "нужна", "нужен", "город", "график", "графиком", "графику", "смена", "сменами", "зарплата", "зарплатой",
  ...(isEn ? "a an the i m am s is are be to of or at near me my we you some any all want would like need looking search show find get please what which that there jobs job work working vacancy vacancies position positions role roles offer offers open pay salary schedule shift shifts city hours".split(" ") : [])]);
const norm = (s: string) => s.toLocaleLowerCase("ru").replace(/ё/g, "е").replace(/[-‐‑–—]/g, " ").replace(/[^\p{L}\p{N}\/₸]+/gu, " ").trim().replace(/\s+/g, " ");
const wordList = (s: string) => norm(s).match(/[\p{L}\p{N}]+/gu) ?? [];
const take = (value: string, pattern: string) => {
  const re = new RegExp("(?:^| )(?:" + pattern + ")(?= |$)", "gu");
  const found = re.test(value);
  return { found, rest: value.replace(re, " ").trim().replace(/\s+/g, " ") };
};
export function parseVacancySearch(raw: string): VacancySearch {
  const result: VacancySearch = { raw, terms: [], cities: [], departments: [], employment: [], schedules: [], perks: [], training: false, labels: [] };
  let rest = norm(raw);
  const consume = (pattern: string) => {
    const picked = take(rest, pattern);
    rest = picked.rest;
    return picked.found;
  };
  // The source only says that an employer will train missing skills, not that experience is irrelevant.
  if (consume("без опыта|с нуля|без стажа|no experience|обучат|готов[а-я]* обучать")) {
    result.training = true;
    result.labels.push("Готовы обучать");
  }
  const am = /(?:^| )(?:от|не менее|минимум|зарплата) (\d{1,3}(?: \d{3})+|\d{4,7}|\d{2,4}(?=\s*(?:тыс|к|k)))(?: *(тыс[а-я]*|к|k))?(?: *₸| *тенге)?(?= |$)/u.exec(rest);
  if (am) {
    const n = Number(am[1].replace(/ /g, "")) * (am[2] ? 1000 : 1);
    if (Number.isSafeInteger(n) && n >= 1000) {
      result.minSalary = n;
      result.labels.push("От " + n.toLocaleString(locale) + " ₸");
      rest = (rest.slice(0, am.index) + " " + rest.slice(am.index + am[0].length)).trim().replace(/\s+/g, " ");
    }
  }
  for (const [city, pattern] of Object.entries(cityAliases)) {
    if (consume(pattern)) { result.cities.push(city); result.labels.push(city); }
  }
  for (const [id, { pattern, label }] of Object.entries(deptAliases)) {
    if (consume(pattern)) { result.departments.push(id); result.labels.push(label); }
  }
  const employmentPatterns: [Vacancy["employment"], string][] = [
    ["internship", "стажировк[а-я]*|стажер[а-я]*|internship|intern|практик[а-я]*"],
    ["seasonal", "сезон[а-я]*|летн[а-я]*|на лето|seasonal"],
    ["full", "постоянн[а-я]* (?:работ[а-я]*|занятост[а-я]*)|full time|полная занятость"],
  ];
  for (const [key, pattern] of employmentPatterns) {
    if (consume(pattern)) { result.employment.push(key); result.labels.push(EMPLOYMENT_LABEL[key]); }
  }
  if (consume("подработк[а-я]*|подработать|по заявкам")) {
    result.schedules.push("по заявкам");
    result.labels.push("Работа по заявкам");
  }
  for (const schedule of Array.from(rest.matchAll(/(?:^| )(\d{1,2})\s*\/\s*(\d{1,2})(?= |$)/g))) {
    const normalized = schedule[1] + "/" + schedule[2];
    if (!result.schedules.includes(normalized)) { result.schedules.push(normalized); result.labels.push("График " + normalized); }
  }
  rest = rest.replace(/(?:^| )\d{1,2}\s*\/\s*\d{1,2}(?= |$)/g, " ").trim();
  for (const [key, pattern] of Object.entries(perkAliases) as [PerkKey, string][]) {
    // Negated conditions aren't supported; do not invert their meaning or silently claim a benefit.
    const negated = new RegExp("(?:^| )(?:без|не нужно|не нужна|не нужен) (?:" + pattern + ")(?= |$)", "u").test(rest);
    if (!negated && consume(pattern)) { result.perks.push(key); result.labels.push(PERK_LABEL[key]); }
  }
  result.terms = [...new Set(wordList(rest).filter((word) => !stopWords.has(word)))];
  return result;
}

/** Conservative prefix + common Russian inflection matching, without fuzzy false positives. */
function wordMatches(term: string, word: string): boolean {
  if (term === word) return true;
  if (term.length >= 3 && word.startsWith(term)) return true;
  if (word.length >= 4 && term.startsWith(word) && term.length - word.length <= 3) return true;
  // "официантом", "отеле", "гостинице" and similar case forms.
  if (/^[а-я]+$/u.test(term) && /^[а-я]+$/u.test(word)) {
    const stem = (x: string) => x.replace(/(?:иями|ями|ами|ыми|ими|ого|ему|ому|ой|ей|ом|ем|ах|ях|ов|ев|ам|ям|ую|юю|ая|яя|ые|ие|ый|ий|ых|их|а|я|у|ю|е|и|ы|о)$/u, "");
    const a = stem(term).replace(/ь$/u, ""), b = stem(word).replace(/ь$/u, "");
    if (a.length >= 4 && a === b) return true;
  }
  return false;
}

const aliases: Record<string, string[]> = {
  отель: ["hotel", "гостиница", "отель"], гостиница: ["hotel", "гостиница", "отель"],
  hotel: ["hotel", "гостиница", "отель"],
  админ: ["администратор"], waiter: ["официант"], hostess: ["хостес"], bartender: ["бармен"],
};
function variants(t: string): string[] {
  const key = Object.keys(aliases).find((a) => wordMatches(t, a));
  return key ? [t, ...aliases[key]] : [t];
}

/** Strict AND between conditions, OR among selected options in the same condition. Keyword order does not matter. */
export function vacancySearchScore(c: VacancyCard, query: VacancySearch): number | null {
  const v = c.vacancy;
  if (v.status !== "open" || v.internal) return null;
  if (query.cities.length && !query.cities.includes(v.city)) return null;
  if (query.departments.length && !query.departments.includes(v.departmentId)) return null;
  if (query.employment.length && !query.employment.includes(v.employment)) return null;
  if (query.schedules.length && !query.schedules.includes(v.schedule)) return null;
  if (query.perks.some((p) => !v.perks.includes(p))) return null;
  if (query.training && !v.trains) return null;
  if (query.minSalary !== undefined && v.salaryMin < query.minSalary) return null;
  // Do not turn an unsupported negated condition into a positive keyword match.
  if (query.terms.some((t) => t === "без" || t === "не")) return null;
  const fields = [
    { weight: 8, words: wordList(v.title) },
    { weight: 6, words: wordList(c.employer.name + " " + v.place) },
    { weight: 4, words: wordList(v.city + " " + c.employer.kind + " " + v.shift + " " + EMPLOYMENT_LABEL[v.employment]) },
    { weight: 2, words: wordList(v.summary + " " + v.startWhen + " " + v.perks.map((p) => PERK_LABEL[p]).join(" ")) },
  ];
  let score = 0;
  for (const term of query.terms) {
    const vv = variants(term);
    const hit = fields.find((f) => f.words.some((w) => vv.some((t) => wordMatches(t, w))));
    if (!hit) return null;
    score += hit.weight;
  }
  return score;
}

/** Stable relevance ranking with the published opening date as tiebreaker, not a fabricated match percentage. */
export function searchVacancies(cards: VacancyCard[], query: VacancySearch): VacancyCard[] {
  return cards.flatMap((c) => {
    const score = vacancySearchScore(c, query);
    return score === null ? [] : [{ c, score }];
  }).sort((a, b) => b.score - a.score || b.c.vacancy.openedAt.localeCompare(a.c.vacancy.openedAt) || a.c.vacancy.id.localeCompare(b.c.vacancy.id)).map(({ c }) => c);
}

// ── Фильтры, порядок и сохранённые поиски ────────────────────────────────────

export type SortKey = "fit" | "new" | "pay";
export interface VacancyFilters {
  q: string;
  city: string;
  dept: string;
  type: "" | Vacancy["employment"];
  /** Готов работать от этой суммы: верхняя граница оплаты не ниже. */
  pay: number;
  housing: boolean;
  train: boolean;
  /** Подходят мои условия из профиля. */
  fit: boolean;
  /** Можно откликнуться сейчас: все нужные справки подключены. */
  open: boolean;
}
export const NO_FILTERS: VacancyFilters = { q: "", city: "", dept: "", type: "", pay: 0, housing: false, train: false, fit: false, open: false };
const TYPES = ["full", "seasonal", "internship"];

/** Поиск живёт в адресе страницы: его можно сохранить, отправить и открыть снова. */
export function readFilters(p: URLSearchParams): VacancyFilters {
  const type = p.get("intern") === "1" ? "internship" : (p.get("type") ?? "");
  return {
    q: p.get("q") ?? "", city: p.get("city") ?? "", dept: p.get("dept") ?? "",
    type: (TYPES.includes(type) ? type : "") as VacancyFilters["type"],
    pay: Math.max(0, Number(p.get("pay")) || 0),
    housing: p.get("housing") === "1", train: p.get("train") === "1", fit: p.get("fit") === "1", open: p.get("open") === "1",
  };
}
export function filterQuery(f: VacancyFilters): string {
  const p = new URLSearchParams();
  if (f.q.trim()) p.set("q", f.q.trim());
  if (f.city) p.set("city", f.city);
  if (f.dept) p.set("dept", f.dept);
  if (f.type) p.set("type", f.type);
  if (f.pay) p.set("pay", String(f.pay));
  for (const k of ["housing", "train", "fit", "open"] as const) if (f[k]) p.set(k, "1");
  return p.toString();
}
export const filterCount = (f: VacancyFilters) => [f.city, f.dept, f.type, f.pay, f.housing, f.train, f.fit, f.open].filter(Boolean).length;

export function filterLabel(f: VacancyFilters): string {
  const parts = [
    f.q.trim(), f.city, SEARCH_DEPARTMENTS.find((d) => d.id === f.dept)?.label, f.type && EMPLOYMENT_LABEL[f.type],
    f.pay ? `от ${f.pay / 1000} тыс.` : "", f.housing && "с проживанием", f.train && "обучают", f.fit && "мои условия", f.open && "открыты мне",
  ].filter(Boolean) as string[];
  return parts.join(", ");
}

/** Открытые вакансии по запросу и фильтрам. isOpen решает, хватает ли человеку справок. */
export function filterVacancies(cards: VacancyCard[], f: VacancyFilters, isOpen: (v: Vacancy) => boolean): VacancyCard[] {
  return searchVacancies(cards, parseVacancySearch(f.q)).filter(({ vacancy: v, cond }) =>
    (!f.city || v.city === f.city) && (!f.dept || v.departmentId === f.dept) && (!f.type || v.employment === f.type) &&
    (!f.pay || v.salaryMax >= f.pay) && (!f.housing || v.perks.includes("housing")) && (!f.train || v.trains) &&
    (!f.fit || cond.misses.length === 0) && (!f.open || isOpen(v)));
}

/** Порядок устойчивый: при равенстве остаётся порядок поиска. */
export function sortVacancies(list: VacancyCard[], sort: SortKey, mine: (v: Vacancy) => boolean): VacancyCard[] {
  if (sort === "new") return [...list].sort((a, b) => b.vacancy.openedAt.localeCompare(a.vacancy.openedAt));
  if (sort === "pay") return [...list].sort((a, b) => b.vacancy.salaryMax - a.vacancy.salaryMax);
  return [...list].sort((a, b) => Number(mine(b.vacancy)) - Number(mine(a.vacancy)));
}
