/**
 * «Открытия»: баллы и подбор профессий. Чистые функции, без случайностей.
 * Правило методологии: баллы решают, слова только объясняют. Свободный текст человека не меняет
 * порядок профессий, кроме явного «точно не хочу» — это его собственное ограничение (T4).
 */
import {
  BIG5_ITEMS,
  CONDITION_PENALTY,
  CONDITIONS,
  DSPHERES,
  INTEREST_ITEMS,
  INTEREST_ITEMS_1,
  INTEREST_ITEMS_2,
  FAMOUS,
  LEVELS,
  PROFESSIONS,
  RIASEC,
  STRENGTHS,
  TRAIT_INFO,
  TRAITS,
  TYPE_INFO,
  VALUE_CARDS,
  VALUE_INFO,
  profById,
  type ConditionId,
  type DSphereId,
  type LevelId,
  type ProfId,
  type Profession,
  type Riasec,
  type StrengthId,
  type TraitId,
  type ValueId,
} from "@/data/discovery";
import type { ArchetypeId } from "@/data/paths";

export interface Reality {
  city?: string;
  formats: string[];
  not: ConditionId[];
}
export interface Discovery {
  /** Профессия «в голове» — если человек сам её назвал (своё слово). */
  dream?: string;
  subject?: string;
  stage?: string;
  course?: string;
  interests: Record<string, number>;
  values: Record<string, "yes" | "no">;
  top: string[];
  strengths: StrengthId[];
  langs: string[];
  reality: Reality;
  big5: Record<string, number>;
  /** Лайки профессий (уровень 2). Не меняют баллы: «мэтч» — когда нравится тебе и подходит по ответам. */
  likes: Partial<Record<ProfId, "like" | "skip">>;
  /** Мэтчи на момент прошлого уровня — чтобы показать, что изменилось. */
  lastMatches?: ProfId[];
  /** Своё слово к каждому уровню — то, что человек дописал сам. */
  notes: Partial<Record<LevelId, string>>;
  done: Partial<Record<LevelId, string>>;
}
export const emptyDiscovery = (): Discovery => ({ interests: {}, values: {}, top: [], strengths: [], langs: [], reality: { formats: [], not: [] }, big5: {}, likes: {}, notes: {}, done: {} });

// ── Интересы ─────────────────────────────────────────────────────────────────

export type Scores<K extends string> = Record<K, number>;

/** 0–100 по каждому типу из отвеченных занятий; null — ещё ничего не отвечено. */
export function riasecScores(d: Pick<Discovery, "interests">): Scores<Riasec> | null {
  const sum = Object.fromEntries(RIASEC.map((t) => [t, 0])) as Scores<Riasec>;
  const n = Object.fromEntries(RIASEC.map((t) => [t, 0])) as Scores<Riasec>;
  INTEREST_ITEMS.forEach((it) => {
    const a = d.interests[it.id];
    if (a === undefined) return;
    sum[it.type] += a;
    n[it.type]++;
  });
  if (!RIASEC.some((t) => n[t])) return null;
  return Object.fromEntries(RIASEC.map((t) => [t, n[t] ? Math.round((sum[t] / (n[t] * 4)) * 100) : 0])) as Scores<Riasec>;
}
export const topTypes = (s: Scores<Riasec>, k = 3): Riasec[] => [...RIASEC].sort((a, b) => s[b] - s[a] || RIASEC.indexOf(a) - RIASEC.indexOf(b)).slice(0, k);
export function interestFlags(s: Scores<Riasec>) {
  const vals = RIASEC.map((t) => s[t]);
  return { flat: Math.max(...vals) - Math.min(...vals) < 15, lowAll: vals.every((x) => x < 30) };
}
const pearson = (a: number[], b: number[]) => {
  const ma = a.reduce((x, y) => x + y, 0) / a.length;
  const mb = b.reduce((x, y) => x + y, 0) / b.length;
  let num = 0;
  let da = 0;
  let db = 0;
  a.forEach((x, i) => {
    num += (x - ma) * (b[i] - mb);
    da += (x - ma) ** 2;
    db += (b[i] - mb) ** 2;
  });
  return da && db ? num / Math.sqrt(da * db) : 0;
};
/** Interest fit I = (r + 1) / 2 × 100 — форма профиля, а не уровень «нравится всё». */
export const interestFit = (s: Scores<Riasec>, p: Profession) => Math.round(((pearson(RIASEC.map((t) => s[t]), RIASEC.map((t) => p.riasec[t])) + 1) / 2) * 100);

// ── Ценности, сильные стороны, личность ──────────────────────────────────────

export function valueScores(d: Pick<Discovery, "values" | "top">): Scores<ValueId> | null {
  if (!Object.keys(d.values).length) return null;
  const ids = Object.keys(VALUE_INFO) as ValueId[];
  return Object.fromEntries(
    ids.map((id) => {
      const cards = VALUE_CARDS.filter((c) => c.value === id);
      const yes = cards.filter((c) => d.values[c.id] === "yes").length;
      const topHit = cards.some((c) => d.top.includes(c.id)) ? 30 : 0;
      return [id, Math.min(100, Math.round((yes / cards.length) * 70) + topHit)];
    }),
  ) as Scores<ValueId>;
}
export const topValues = (s: Scores<ValueId>, k = 3): ValueId[] => (Object.keys(s) as ValueId[]).sort((a, b) => s[b] - s[a]).slice(0, k);
/** Values fit V = 100 − Σ s·max(0, s − p) / Σ s: недобор там, где человеку важно. */
export function valuesFit(s: Scores<ValueId>, p: Profession) {
  const ids = Object.keys(s) as ValueId[];
  const total = ids.reduce((x, id) => x + s[id], 0);
  if (!total) return 100;
  return Math.round(100 - ids.reduce((x, id) => x + s[id] * Math.max(0, s[id] - p.values[id]), 0) / total);
}

const SUBJECT_PROFS: Record<string, ProfId[]> = {
  "Гостиничное дело": ["fo", "concierge", "reservations", "housekeeping", "sales"],
  Туризм: ["guide", "tour", "resort", "concierge"],
  "Повар, кондитер": ["cook", "barista", "banquet"],
  "Ресторанный сервис": ["waiter", "bartender", "barista", "banquet"],
  "Иностранные языки": ["guide", "concierge", "fo", "tour"],
  Менеджмент: ["sales", "banquet", "hr", "revenue"],
  Маркетинг: ["smm", "sales"],
  IT: ["revenue", "reservations", "smm"],
  Педагогика: ["hr", "guide"],
};
export const subjectProfs = (subject?: string): ProfId[] => {
  if (!subject) return [];
  const k = Object.keys(SUBJECT_PROFS).find((x) => subject.toLowerCase().includes(x.toLowerCase().split(",")[0]));
  return k ? SUBJECT_PROFS[k] : [];
};
export function strengthsFit(d: Pick<Discovery, "strengths" | "subject" | "langs">, p: Profession) {
  const mine = new Set<StrengthId>(d.strengths);
  if (d.langs.length >= 2) mine.add("languages");
  // считаем только то, о чём спрашивали
  const asked = p.strengths.filter((x) => STRENGTHS.some((y) => y.id === x));
  const tags = asked.length ? asked.filter((x) => mine.has(x)).length / asked.length : 0;
  const subj = subjectProfs(d.subject).includes(p.id) ? 1 : 0;
  return Math.round((0.6 * tags + 0.4 * subj) * 100);
}

export function traitScores(d: Pick<Discovery, "big5">): Partial<Scores<TraitId>> {
  const out: Partial<Scores<TraitId>> = {};
  TRAITS.forEach((t) => {
    const items = BIG5_ITEMS[t].filter((i) => d.big5[i.id] !== undefined);
    if (items.length < BIG5_ITEMS[t].length) return;
    const sum = items.reduce((x, i) => x + (i.key === 1 ? d.big5[i.id] : 4 - d.big5[i.id]), 0);
    out[t] = Math.round((sum / (items.length * 4)) * 100);
  });
  return out;
}
export const band = (x: number): "low" | "mid" | "high" => (x < 35 ? "low" : x > 65 ? "high" : "mid");
function styleFit(t: Partial<Scores<TraitId>>, p: Profession) {
  const keys = (Object.keys(p.styles) as TraitId[]).filter((k) => t[k] !== undefined);
  if (!keys.length) return null;
  return Math.round(100 - keys.reduce((x, k) => x + Math.abs(t[k]! - p.styles[k]!), 0) / keys.length);
}

// ── Подбор ───────────────────────────────────────────────────────────────────

export type Strength = "very" | "fits" | "look";
export const STRENGTH_LABEL: Record<Strength, string> = { very: "Очень подходит", fits: "Подходит", look: "Стоит посмотреть" };
export interface ProfFit {
  prof: Profession;
  total: number;
  interest: number;
  strength: Strength;
  reasons: string[];
  watch?: string;
  penalties: ConditionId[];
}

export function fits(d: Discovery): ProfFit[] {
  const s = riasecScores(d);
  if (!s) return [];
  const vs = d.done.values ? valueScores(d) : null;
  const ts = traitScores(d);
  const top = topTypes(s, 2);
  const topV = vs ? topValues(vs, 2) : [];
  const out = PROFESSIONS.map((p): ProfFit => {
    const I = interestFit(s, p);
    let sum = 0.5 * I;
    let w = 0.5;
    if (vs) {
      sum += 0.2 * valuesFit(vs, p);
      w += 0.2;
    }
    if (d.done.strengths) {
      sum += 0.2 * strengthsFit(d, p);
      w += 0.2;
    }
    const P = styleFit(ts, p);
    if (P !== null) {
      sum += 0.1 * P;
      w += 0.1;
    }
    const penalties = p.conditions.filter((c) => d.reality.not.includes(c));
    const total = Math.round(sum / w - penalties.length * CONDITION_PENALTY);
    const reasons: string[] = [];
    const pTop = topTypes(p.riasec, 2);
    const shared = top.filter((t) => pTop.includes(t));
    if (shared.length) reasons.push(`Совпадает с твоей искрой: ${shared.map((t) => TYPE_INFO[t].short).join(" и ")}`);
    topV.filter((v) => p.values[v] >= 65).forEach((v) => reasons.push(`Тебе важно «${VALUE_INFO[v].name}» — здесь это есть`));
    if (d.done.strengths) {
      const mine = p.strengths.filter((x) => d.strengths.includes(x)).map((x) => STRENGTHS.find((y) => y.id === x)!.label.toLowerCase());
      if (mine.length) reasons.push(`Твоя сила здесь нужна: ${mine.slice(0, 2).join(", ")}`);
    }
    if (subjectProfs(d.subject).includes(p.id)) reasons.push(`Близко к тому, что ты изучаешь`);
    const weak = vs ? topV.find((v) => p.values[v] < 50) : undefined;
    const watch = penalties.length
      ? `Ты отметил(а): ${penalties.map((c) => CONDITIONS.find((x) => x.id === c)!.label.toLowerCase()).join(", ")} — здесь это бывает`
      : weak
        ? `«${VALUE_INFO[weak].name}» здесь меньше, чем тебе хочется`
        : undefined;
    const strength: Strength = total >= 72 && I >= 55 ? "very" : total >= 58 && I >= 45 ? "fits" : "look";
    return { prof: p, total, interest: I, strength, reasons: [...reasons.slice(1), reasons[0]].filter(Boolean).slice(0, 3), watch, penalties };
  });
  out.sort((a, b) => b.total - a.total || PROFESSIONS.indexOf(a.prof) - PROFESSIONS.indexOf(b.prof));
  return out;
}
// ── Открытые профессии ───────────────────────────────────────────────────────

/** Сколько профессий открыто: с каждым уровнем мы знаем больше и можем честно советовать более требовательные роли. */
export const isOpen = (d: Pick<Discovery, "done">, p: Profession) => p.unlock <= Math.max(1, doneCount(d));
export const openFits = (d: Pick<Discovery, "done">, all: ProfFit[]) => all.filter((f) => isOpen(d, f.prof));
/** Что откроет следующий уровень (пусто, если всё открыто). */
export const nextUnlock = (d: Pick<Discovery, "done">): Profession[] => {
  const n = Math.max(1, doneCount(d)) + 1;
  return PROFESSIONS.filter((p) => p.unlock === n);
};
export const MAX_LIST = 5;
/** Пятёрка с разнообразием: не больше двух из одной сферы, только открытые. */
export function topFive(all: ProfFit[], d: Pick<Discovery, "done">): ProfFit[] {
  const per: Partial<Record<DSphereId, number>> = {};
  const out: ProfFit[] = [];
  for (const f of openFits(d, all)) {
    if ((per[f.prof.sphere] ?? 0) >= 2) continue;
    per[f.prof.sphere] = (per[f.prof.sphere] ?? 0) + 1;
    out.push(f);
    if (out.length === MAX_LIST) break;
  }
  return out;
}
/** Две сферы, которые тянут сильнее всего (по лучшему совпадению интересов внутри сферы). */
export function topSpheres(all: ProfFit[], k = 2): { id: DSphereId; name: string; profs: ProfFit[] }[] {
  const best = new Map<DSphereId, ProfFit[]>();
  all.forEach((f) => best.set(f.prof.sphere, [...(best.get(f.prof.sphere) ?? []), f]));
  return [...best.entries()]
    .sort((a, b) => Math.max(...b[1].map((f) => f.interest)) - Math.max(...a[1].map((f) => f.interest)))
    .slice(0, k)
    .map(([id, profs]) => ({ id, name: DSPHERES[id].name, profs: profs.slice(0, 3) }));
}

// ── Мэтчи ────────────────────────────────────────────────────────────────────

/** Карточки для лайков: лучшие по ответам вперемешку с парой из других сфер, чтобы не было предрешено. */
export function likeDeck(all: ProfFit[], n = 6): Profession[] {
  const best = all.slice(0, n - 2).map((f) => f.prof);
  const rest = all.slice(n - 2).filter((f) => !best.some((b) => b.sphere === f.prof.sphere)).slice(0, 2).map((f) => f.prof);
  const deck = [...best, ...rest, ...all.slice(n - 2).map((f) => f.prof)].filter((p, i, xs) => xs.indexOf(p) === i).slice(0, n);
  // чередуем: сильные и далёкие не идут подряд
  return deck.map((p, i) => ({ p, k: i % 2 ? n - i : i })).sort((a, b) => a.k - b.k).map((x) => x.p);
}
export interface Matches {
  /** Нравится тебе и подходит по ответам. */
  mutual: ProfFit[];
  /** Нравится, но по ответам пока «стоит посмотреть». */
  yours: ProfFit[];
  /** Подходит по ответам, но ты ещё не видел(а) карточку (пропущенные не навязываем). */
  ours: ProfFit[];
}
export function matches(d: Pick<Discovery, "likes" | "done">, all: ProfFit[]): Matches {
  const liked = (f: ProfFit) => d.likes[f.prof.id] === "like";
  const open = openFits(d, all);
  return {
    mutual: open.filter((f) => liked(f) && f.strength !== "look"),
    yours: open.filter((f) => liked(f) && f.strength === "look"),
    ours: open.filter((f) => !d.likes[f.prof.id] && f.strength === "very").slice(0, 2),
  };
}
/** Что изменилось в мэтчах после уровня. */
export function matchDelta(before: ProfId[] | undefined, now: ProfFit[]) {
  const prev = new Set(before ?? []);
  const ids = now.map((f) => f.prof.id);
  return { added: now.filter((f) => !prev.has(f.prof.id)), lost: [...prev].filter((id) => !ids.includes(id)).map((id) => profById[id]) };
}

// ── Прогресс ─────────────────────────────────────────────────────────────────

export const accuracy = (d: Pick<Discovery, "done">) => LEVELS.reduce((x, l) => x + (d.done[l.id] ? l.weight : 0), 0);
export const accuracyLabel = (a: number) => (a < 30 ? "Первый набросок" : a < 55 ? "Набросок" : a < 75 ? "Уже точнее" : a < 100 ? "Почти полный портрет" : "Полный портрет");
export const nextLevel = (d: Pick<Discovery, "done">) => LEVELS.find((l) => !d.done[l.id]);
export const doneCount = (d: Pick<Discovery, "done">) => LEVELS.filter((l) => d.done[l.id]).length;

/** Сервис-характер из кода: те же шесть архетипов, что знает остальное приложение. */
export function archetypeFromCode(code: Riasec[]): ArchetypeId {
  const [a, b] = code;
  const has = (x: Riasec) => a === x || b === x;
  if (a === "I" || a === "A") return "seeker";
  if (has("S") && has("E")) return "host";
  if (has("E") && has("C")) return "conductor";
  if (has("S") && has("C")) return "diplomat";
  if (has("R") && has("C")) return "detail";
  if (has("R")) return "anchor";
  return a === "E" ? "conductor" : a === "C" ? "detail" : "host";
}

// ── Своё слово: что понял Coach ──────────────────────────────────────────────

export interface Understood {
  profs: ProfId[];
  not: ConditionId[];
  likes: Riasec[];
  values: ValueId[];
  langs: string[];
}
const PROF_WORDS: [RegExp, ProfId][] = [
  [/ресепш|администратор|стойк/, "fo"],
  [/консьерж|guest relation/, "concierge"],
  [/брон/, "reservations"],
  [/официант|хостес/, "waiter"],
  [/бармен|коктейл|\bбар\b/, "bartender"],
  [/кофе|бариста/, "barista"],
  [/уборк|хаускип|горничн|номер/, "housekeeping"],
  [/банкет|свадьб|ивент|мероприят|праздник/, "banquet"],
  [/экскурс|\bгид/, "guide"],
  [/сезон|море|озер|курорт|аниматор/, "resort"],
  [/продаж|продава/, "sales"],
  [/готов|кухн|повар|кондитер|выпечк/, "cook"],
  [/соцсет|smm|видео|контент|блог|фото/, "smm"],
  [/\bhr\b|кадр|подбор персонал|рекрут/, "hr"],
  [/аналит|цифр|excel|таблиц|математ/, "revenue"],
  [/путешеств|туризм|тур\b|турагент/, "tour"],
];
const LIKE_WORDS: [RegExp, Riasec][] = [
  [/рук|мастер|техник|чинить/, "R"],
  [/разобраться|анализ|наук|исслед|почему/, "I"],
  [/твор|рису|дизайн|музык|креатив|придумы/, "A"],
  [/люд|общ|помога|забот|дет/, "S"],
  [/лидер|руковод|команд[уо]в|бизнес|своё дело|убежда/, "E"],
  [/порядок|точн|аккурат|план|систем/, "C"],
];
const NOT_WORDS: [RegExp, ConditionId][] = [
  [/ноч/, "night"],
  [/на ногах|стоять|физическ/, "standing"],
  [/алког|спиртн/, "alcohol"],
  [/звон|телефон/, "calls"],
  [/переезж|переезд|уезжать/, "move"],
];
const VALUE_WORDS: [RegExp, ValueId][] = [
  [/деньг|зарплат|заработ|доход/, "conditions"],
  [/стабил|официальн|график/, "conditions"],
  [/свобод|сам решать|без контрол/, "independence"],
  [/рост|карьер|повышен|призна/, "recognition"],
  [/команд|коллектив|друз/, "relationships"],
  [/поддерж|обучен|наставн/, "support"],
  [/результат|умею|получается/, "achievement"],
];
const LANG_WORDS: [RegExp, string][] = [
  [/английск|english/, "Английский"],
  [/казах|қазақ/, "Казахский"],
  [/турец/, "Турецкий"],
  [/китайск/, "Китайский"],
  [/немец/, "Немецкий"],
  [/корейск/, "Корейский"],
  [/арабск/, "Арабский"],
];
const NEG = /(не хочу|не люблю|не нравится|не нравятся|ненавижу|не готов|не могу|без|терпеть не могу|не моё|не мое|только не)\s+([^.,!?;]*)/g;

export function understand(raw: string): Understood {
  const text = ` ${raw.toLowerCase().replace(/ё/g, "е")} `;
  const negParts: string[] = [];
  for (const m of text.matchAll(NEG)) negParts.push(m[2]);
  const neg = negParts.join(" ");
  const pos = text.replace(NEG, " ");
  const hit = <T,>(list: [RegExp, T][], s: string) => [...new Set(list.filter(([re]) => re.test(s)).map(([, v]) => v))];
  return {
    profs: hit(PROF_WORDS, pos),
    not: [...new Set([...hit(NOT_WORDS, neg), ...(/(никаких|без)\s+ноч/.test(text) ? (["night"] as ConditionId[]) : [])])],
    likes: hit(LIKE_WORDS, pos),
    values: hit(VALUE_WORDS, pos),
    langs: hit(LANG_WORDS, text),
  };
}
export const understoodAnything = (u: Understood) => !!(u.profs.length || u.not.length || u.likes.length || u.values.length || u.langs.length);

/**
 * Ответ Coach на своё слово: пересказывает, что понял, и честно говорит, что это меняет.
 * Профессии не переставляются — только проверяются по тем же баллам (check_profession).
 */
export function replyToNote(raw: string, d: Discovery): { lines: string[]; understood: Understood } {
  const u = understand(raw);
  const lines: string[] = [];
  if (!raw.trim()) return { lines, understood: u };
  if (!understoodAnything(u)) {
    lines.push("Записал как есть. Баллы это не меняет, но я буду помнить это в разговоре.");
    return { lines, understood: u };
  }
  const all = fits(d);
  const five = topFive(all, d);
  u.profs.slice(0, 2).forEach((id) => {
    const f = all.find((x) => x.prof.id === id);
    if (!f) return;
    const place = five.findIndex((x) => x.prof.id === id);
    const where = place >= 0 ? `в твоей пятёрке на ${place + 1}-м месте` : isOpen(d, f.prof) ? "пока за пределами пятёрки" : `откроется на уровне ${f.prof.unlock}`;
    lines.push(`«${f.prof.title}»: ${STRENGTH_LABEL[f.strength].toLowerCase()}, ${where}.${f.reasons[0] ? " " + f.reasons[0] + "." : ""}`);
  });
  if (u.not.length) lines.push(`Учёл, что тебе не подходит: ${u.not.map((c) => CONDITIONS.find((x) => x.id === c)!.label.toLowerCase()).join(", ")}. Такие профессии опустятся ниже.`);
  if (u.likes.length) lines.push(`Слышу, что тебе близко: ${u.likes.map((t) => TYPE_INFO[t].short).join(", ")}. ${riasecScores(d) ? "Это совпадает с тем, что я вижу по ответам, или дополняет их — запомнил." : "Запомнил."}`);
  if (u.values.length) lines.push(`Тебе важно: ${u.values.map((v) => VALUE_INFO[v].name.toLowerCase()).join(", ")}. Буду держать это в голове, когда смотрим вакансии.`);
  if (u.langs.length) lines.push(`Языки: ${u.langs.join(", ")} — отмечу, они открывают двери в сервисе.`);
  return { lines, understood: u };
}

// ── Выводы уровней ───────────────────────────────────────────────────────────

export interface Insight {
  kicker: string;
  headline: string;
  lines: string[];
  basis: string;
}
export function insight(level: LevelId, d: Discovery): Insight | null {
  const s = riasecScores(d);
  if (level === "spark" || level === "code") {
    if (!s) return null;
    const flags = interestFlags(s);
    const code = topTypes(s, 3);
    const n = Object.keys(d.interests).length;
    if (level === "spark") {
      const [a, b] = code;
      return {
        kicker: "Твой тип",
        headline: flags.flat ? "Тебе интересно понемногу всё" : `Ты — ${TYPE_INFO[a].name}`,
        lines: flags.flat ? ["Так бывает часто. Следующий уровень покажет, что сильнее."] : [`${TYPE_INFO[a].line} А ещё в тебе есть ${TYPE_INFO[b].name.toLowerCase()}.`],
        basis: `Первый набросок по ${n} ответам`,
      };
    }
    return {
      kicker: "Твой код",
      headline: `${code.join("")} · ${code.map((t) => TYPE_INFO[t].name).join(" · ")}`,
      lines: [TYPE_INFO[code[0]].line],
      basis: flags.lowAll ? `По ${n} ответам. Пока мало что откликнулось — это нормально` : `По ${n} ответам`,
    };
  }
  if (level === "values") {
    const vs = valueScores(d);
    if (!vs) return null;
    const [a, b] = topValues(vs, 2);
    return { kicker: "Что тебе важно", headline: `${VALUE_INFO[a].name} и ${VALUE_INFO[b].name.toLowerCase()}`, lines: [`Тебе нужна работа, где ${VALUE_INFO[a].want}.`], basis: `По ${Object.keys(d.values).length} карточкам и твоей тройке` };
  }
  if (level === "strengths") {
    const labels = d.strengths.map((x) => STRENGTHS.find((y) => y.id === x)!.label);
    return {
      kicker: "Твоя сила",
      headline: labels.length ? labels.join(" · ") : "Сила ещё проявится",
      lines: [[d.reality.city, d.reality.not.length ? `без: ${d.reality.not.map((c) => CONDITIONS.find((x) => x.id === c)!.label.toLowerCase()).join(", ")}` : ""].filter(Boolean).join(" · ") || "Любой город, без ограничений — вариантов больше."],
      basis: "Как ты отметил(а) сам(а)",
    };
  }
  const t = traitScores(d);
  if (Object.keys(t).length < TRAITS.length) return null;
  const far = [...TRAITS].sort((a, b) => Math.abs(t[b]! - 50) - Math.abs(t[a]! - 50));
  const word = (k: TraitId) => (t[k]! >= 50 ? TRAIT_INFO[k].highShort : TRAIT_INFO[k].lowShort);
  return {
    kicker: "Твой характер",
    headline: `Тебе ближе: ${word(far[0])} и ${word(far[1])}`,
    lines: [TRAIT_INFO[far[0]][band(t[far[0]]!)]],
    basis: "По 10 утверждениям. Ни один вариант не хуже другого",
  };
}

/** Промежуточный вывод посреди уровня: «пока похоже на…». */
export function interimType(d: Pick<Discovery, "interests">): { type: Riasec; famous: (typeof FAMOUS)[Riasec] } | null {
  const s = riasecScores(d);
  if (!s) return null;
  const t = topTypes(s, 1)[0];
  return { type: t, famous: FAMOUS[t] };
}
export function interimValue(d: Pick<Discovery, "values" | "top">): ValueId | null {
  const vs = valueScores(d);
  return vs ? topValues(vs, 1)[0] : null;
}

export const interestItemsFor = (level: "spark" | "code") => (level === "spark" ? INTEREST_ITEMS_1 : INTEREST_ITEMS_2);
export const NOT_A_VERDICT = "Это описание твоих ответов сегодня — начало разговора, а не приговор.";
export { profById };
