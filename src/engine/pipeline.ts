import type { Application, ApplicationStage, SharedPortrait, Vacancy } from "@/domain/types";
import { TYPE_INFO, VALUE_INFO, STRENGTHS, profById, type StrengthId } from "@/data/discovery";
import { riasecScores, topTypes, topValues, valueScores, type Discovery } from "./discovery";
import { profOfVacancy } from "./profOfVacancy";
import { isMatch, linkState, type CandidateCard } from "./talent";

/**
 * Воронка отклика. Один источник для двух сторон: руководитель двигает этапы, кандидат видит те же этапы.
 * Кандидату не видны только заметка работодателя, «отложено» и пропуск.
 */
export type Bucket = "new" | "saved" | "invited" | Exclude<ApplicationStage, "new">;
export const BUCKETS: { id: Bucket; label: string; hint: string }[] = [
  { id: "new", label: "Новые", hint: "Ещё без ответа" },
  { id: "saved", label: "Отложены", hint: "Видно только вам" },
  { id: "invited", label: "Приглашены", hint: "Ждём ответа кандидата" },
  { id: "screening", label: "Отбор", hint: "Знакомимся и уточняем" },
  { id: "training", label: "Подготовка", hint: "Учатся до выхода" },
  { id: "interview", label: "Интервью", hint: "Время предложено или согласовано" },
  { id: "offer", label: "Предложение", hint: "Условия отправлены" },
  { id: "hired", label: "Приняты", hint: "" },
  { id: "rejected", label: "Отказ", hint: "Можно вернуть в отбор" },
];
/** Подпись у одного человека: в списке этапов — «Новые», у кандидата — «Новый отклик». */
export const BUCKET_LABEL: Record<Bucket, string> = {
  new: "Новый отклик", saved: "Отложен", invited: "Ждём ответа", screening: "Отбор", training: "Подготовка", interview: "Интервью", offer: "Предложение", hired: "На работе", rejected: "Отказ",
};

/** В какой группе кандидат у работодателя. null — ещё не связаны. */
export function bucketOf(c: Pick<CandidateCard, "app" | "state">): Bucket | null {
  const a = c.app;
  if (!a) return null;
  if (a.stage === "hired") return "hired";
  if (a.stage === "rejected" || a.closedBy || a.employerAction === "declined" || a.candidateAction === "declined") return "rejected";
  if (isMatch(a)) return a.stage === "new" ? "screening" : a.stage;
  if (a.employerAction === "saved") return "saved";
  if (a.candidateAction === "interested") return a.employerAction === "skipped" ? null : "new";
  if (a.employerAction === "interested") return "invited";
  return null;
}

// ── Сторона кандидата ────────────────────────────────────────────────────────
export type StepState = "done" | "now" | "next";
export interface Step { id: string; label: string; state: StepState; at?: string }

const TRACK: { id: ApplicationStage; label: string }[] = [
  { id: "screening", label: "Отбор" },
  { id: "interview", label: "Интервью" },
  { id: "offer", label: "Предложение" },
  { id: "hired", label: "Выход" },
];
/** «Подготовка» — часть отбора: отдельный шаг на короткой шкале только путал бы. */
const rank: Record<ApplicationStage, number> = { new: 0, screening: 1, training: 1, interview: 2, offer: 3, hired: 4, rejected: 0 };

export function seekerSteps(a: Application): Step[] {
  const matched = isMatch(a);
  const seen = !!a.viewedAt || matched;
  const cur = matched ? Math.max(1, rank[a.stage]) : 0;
  const at = (st: ApplicationStage) => a.history?.filter((h) => h.stage === st).pop()?.at;
  return [
    { id: "sent", label: "Отправлен", state: seen ? "done" : "now", at: a.candidateAt ?? a.createdAt },
    { id: "seen", label: "Просмотрен", state: matched ? "done" : seen ? "now" : "next", at: a.viewedAt },
    ...TRACK.map((t, i): Step => ({ id: t.id, label: t.label, state: i + 1 < cur || a.stage === "hired" ? "done" : i + 1 === cur ? "now" : "next", at: at(t.id) })),
  ];
}

/** Что от кандидата ждут прямо сейчас. */
export function seekerTask(a: Application): "slot" | "offer" | null {
  if (a.closedBy || a.stage === "rejected") return null;
  if (a.stage === "interview" && a.interview?.slots?.length && !a.interview.confirmedAt) return "slot";
  if (a.stage === "offer" && a.offer && !a.offer.answer) return "offer";
  return null;
}

export function seekerLine(a: Application): string {
  if (a.stage === "hired") return "Тебя приняли";
  if (a.stage === "rejected" || a.employerAction === "declined") return "Компания ответила отказом";
  if (a.candidateAction === "declined") return "Разговор не продолжен";
  const t = seekerTask(a);
  if (t === "slot") return "Выбери время интервью";
  if (t === "offer") return "Пришло предложение о работе";
  if (a.offer?.answer === "accepted") return "Согласие отправлено, компания готовит выход";
  if (a.offer?.answer === "declined") return "Предложение отклонено";
  if (a.stage === "interview" && a.interview?.confirmedAt) return "Интервью назначено";
  if (a.stage === "training") return "Компания предложила подготовку";
  if (isMatch(a)) return "Компания ответила, можно писать";
  return a.viewedAt ? "Компания открыла отклик" : "Отклик отправлен";
}

// ── Сторона работодателя ─────────────────────────────────────────────────────
export interface Attention { fresh: number; interviews: { app: Application; when: string }[]; waiting: number; accepted: number }
/** Что требует внимания руководителя по всем его вакансиям. */
export function attention(apps: Application[], own: Vacancy[]): Attention {
  const by = new Map(own.map((v) => [v.id, v]));
  const mine = apps.filter((a) => by.has(a.vacancyId) && !a.closedBy);
  return {
    fresh: mine.filter((a) => linkState(a, "employer", by.get(a.vacancyId)) === "incoming" && !a.employerAction).length,
    interviews: mine
      .filter((a) => a.stage === "interview" && a.interview?.confirmedAt && a.interview.date)
      .map((a) => ({ app: a, when: `${a.interview!.date}T${a.interview!.time ?? "00:00"}` }))
      .sort((x, y) => x.when.localeCompare(y.when)),
    waiting: mine.filter((a) => seekerTask(a)).length,
    accepted: mine.filter((a) => a.stage === "offer" && a.offer?.answer === "accepted").length,
  };
}

/** Заготовки ответов. Человек правит текст перед отправкой. */
export const stageText = {
  invite: (name: string | null, title: string) => `${name ? `${name}, з` : "З"}дравствуйте! Нам понравился ваш отклик на вакансию «${title}». Предлагаем познакомиться: выберите удобное время.`,
  offer: (name: string | null, title: string) => `${name ? `${name}, р` : "Р"}ады пригласить вас в команду на роль «${title}». Посмотрите условия и ответьте, когда будете готовы.`,
  reject: (name: string | null, title: string) => `${name ? `${name}, с` : "С"}пасибо за отклик на вакансию «${title}». Сейчас мы не готовы продолжить. Желаем найти хорошее место.`,
};
export const REJECT_REASONS: { label: string; text: string }[] = [
  { label: "Не совпал график", text: "Сейчас нам нужен другой график смен. Напишем, когда откроется подходящий." },
  { label: "Нужен опыт", text: "Для этой роли нужен опыт на похожем месте. Будем рады видеть вас на стажёрских вакансиях." },
  { label: "Место занято", text: "Мы уже выбрали человека на это место. Сохраним ваш отклик на случай новой вакансии." },
  { label: "Не совпала оплата", text: "Наши условия сейчас ниже ваших ожиданий, и мы не хотим тратить ваше время." },
];

// ── Портрет ──────────────────────────────────────────────────────────────────
/** Снимок «Открытий» для одной компании. Пусто — делиться пока нечем. */
export function portraitOf(d: Discovery, at: string): SharedPortrait | null {
  const r = riasecScores(d);
  if (!r) return null;
  const v = valueScores(d);
  return {
    types: topTypes(r, 2).map((t) => TYPE_INFO[t].name),
    values: v ? topValues(v, 2).map((x) => VALUE_INFO[x].name) : [],
    strengths: d.strengths.map((s: StrengthId) => STRENGTHS.find((x) => x.id === s)?.label).filter((x): x is string => !!x),
    directions: d.directions.map((id) => profById[id].title),
    at,
  };
}
/** Что спросить и что рассказать, если человеку важно именно это. */
export const VALUE_TALK: Record<string, { ask: string; tell: string }> = {
  Результат: { ask: "Каким своим результатом вы гордитесь?", tell: "как понятно, что смена прошла хорошо" },
  Свобода: { ask: "Что вы хотели бы решать сами?", tell: "какие решения сотрудник принимает без согласования" },
  Рост: { ask: "Кем вы видите себя через год?", tell: "какой шаг возможен после этой роли" },
  Люди: { ask: "В какой команде вам было хорошо?", tell: "кто будет рядом в смене" },
  Поддержка: { ask: "Какая помощь нужна в первые недели?", tell: "кто наставник и как проходит обучение" },
  Условия: { ask: "Какой график вам по-настоящему подходит?", tell: "оплату, смены и питание без оговорок" },
};

// ── Рынок ────────────────────────────────────────────────────────────────────
const median = (x: number[]) => [...x].sort((a, b) => a - b)[Math.floor(x.length / 2)];
/** Оплата в похожих открытых вакансиях биржи. Меньше трёх — не с чем сравнивать. */
export function payRange(v: Vacancy, all: Vacancy[]): { min: number; max: number; n: number } | null {
  const prof = profOfVacancy(v);
  const same = all.filter((x) => x.id !== v.id && x.status === "open" && !x.internal && x.schedule !== "по заявкам" && profOfVacancy(x) === prof);
  return same.length < 3 ? null : { min: median(same.map((x) => x.salaryMin)), max: median(same.map((x) => x.salaryMax)), n: same.length };
}
export function similarVacancies(v: Vacancy, all: Vacancy[], k = 4): Vacancy[] {
  const prof = profOfVacancy(v);
  return all
    .filter((x) => x.id !== v.id && x.status === "open" && !x.internal && (profOfVacancy(x) === prof || x.departmentId === v.departmentId))
    .sort((a, b) => Number(profOfVacancy(b) === prof) - Number(profOfVacancy(a) === prof) || Number(b.city === v.city) - Number(a.city === v.city) || b.openedAt.localeCompare(a.openedAt))
    .slice(0, k);
}

/** «2026-12-11T15:00» → «11 дек, 15:00». */
export function slotLabel(iso: string): string {
  const [d, t] = iso.split("T");
  const [, mm, dd] = d.split("-").map(Number);
  const M = ["янв", "фев", "мар", "апр", "мая", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"];
  const w = ["вс", "пн", "вт", "ср", "чт", "пт", "сб"][new Date(d + "T00:00:00Z").getUTCDay()];
  return `${w}, ${dd} ${M[mm - 1]}${t && t !== "00:00" ? `, ${t.slice(0, 5)}` : ""}`;
}
