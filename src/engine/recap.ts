/**
 * «Твой месяц» and «Твой год» (05-plans, phase 15 §2–3). Built only from the person's own data:
 * the rhythm log, solved cases, path marks with notes and the week history. A card without data is skipped;
 * fewer than three content cards means no recap at all.
 */
import { ACT_LABEL, dayKey, plural, type Act, type ActKind, type WeekRow } from "./rhythm";
import { addDays } from "./rhythm";

export interface RecapInput {
  log: Act[];
  /** Solved cases: skill trained and whether the best answer was chosen. */
  cases: { id: string; at: number; skill: string; best: boolean }[];
  /** Path marks the person made, with their own notes. */
  notes: { at: number; text: string; task: string }[];
  history: WeekRow[];
  /** Steps closed with when they were closed, if known. */
  steps: { title: string; at?: number }[];
  bestStreak: number;
  archetype?: { name: string; changed?: { from: string; to: string } };
  duo?: { name: string; weeks: number };
}

export type RecapCard =
  | { kind: "cover"; title: string; sub: string }
  | { kind: "counts"; items: { n: number; label: string }[] }
  | { kind: "skill"; skill: string; n: number }
  | { kind: "path"; steps: string[] }
  | { kind: "quote"; text: string; task: string }
  | { kind: "weeks"; closed: number; total: number; best: number }
  | { kind: "day"; day: string; n: number }
  | { kind: "top"; skills: string[] }
  | { kind: "archetype"; name: string; from?: string }
  | { kind: "duo"; name: string; weeks: number }
  | { kind: "share"; title: string; lines: string[] };

const MONTHS = ["январь", "февраль", "март", "апрель", "май", "июнь", "июль", "август", "сентябрь", "октябрь", "ноябрь", "декабрь"];
const MONTHS_GEN = ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"];
export const monthName = (key: string) => MONTHS[Number(key.slice(5, 7)) - 1];
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** «2026-12» for a time in Astana. */
export const monthKey = (t: number) => dayKey(t).slice(0, 7);
export const prevMonth = (key: string) => {
  const [y, m] = key.split("-").map(Number);
  return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, "0")}`;
};

function counts(acts: Act[]) {
  const by: Partial<Record<ActKind, number>> = {};
  acts.forEach((a) => (by[a.kind] = (by[a.kind] ?? 0) + 1));
  return (["case", "simulation", "lesson", "task", "exam"] as ActKind[]).filter((k) => by[k]).map((k) => ({ n: by[k]!, label: plural(by[k]!, ACT_LABEL[k]) }));
}

function topSkills(cases: RecapInput["cases"]) {
  const m = new Map<string, number>();
  cases.filter((c) => c.best).forEach((c) => m.set(c.skill, (m.get(c.skill) ?? 0) + 1));
  return [...m.entries()].sort((a, b) => b[1] - a[1]);
}

const within = (key: string) => (t: number) => dayKey(t).startsWith(key);

/** At least three content cards, or null («В январе соберём, если будет что показать»). */
export function monthRecap(i: RecapInput, key: string): RecapCard[] | null {
  const inM = within(key);
  const acts = i.log.filter((a) => inM(a.at));
  const cs = i.cases.filter((c) => inM(c.at));
  const content: RecapCard[] = [];
  const cnt = counts(acts);
  if (cnt.length) content.push({ kind: "counts", items: cnt });
  const top = topSkills(cs)[0];
  if (top) content.push({ kind: "skill", skill: top[0], n: top[1] });
  const steps = i.steps.filter((s) => s.at !== undefined && inM(s.at)).map((s) => s.title);
  if (steps.length) content.push({ kind: "path", steps });
  const note = i.notes.filter((n) => inM(n.at) && n.text.trim().length >= 8).sort((a, b) => b.at - a.at)[0];
  if (note) content.push({ kind: "quote", text: note.text, task: note.task });
  const weeks = i.history.filter((w) => w.week.startsWith(key) || addDays(w.week, 6).startsWith(key));
  const closed = weeks.filter((w) => w.status === "closed").length;
  if (weeks.length && closed) content.push({ kind: "weeks", closed, total: weeks.length, best: i.bestStreak });
  if (i.duo && i.duo.weeks > 0) content.push({ kind: "duo", name: i.duo.name, weeks: i.duo.weeks });
  if (content.length < 3) return null;
  const title = `Твой ${monthName(key)}`;
  return [
    { kind: "cover", title, sub: `${cap(monthName(key))} ${key.slice(0, 4)} — только твои дела` },
    ...content,
    { kind: "share", title, lines: shareLines(content) },
  ];
}

/** «Твой год»: open from 1 December to 15 January. */
export function yearWindow(now: number): string | null {
  const d = dayKey(now);
  const y = Number(d.slice(0, 4));
  if (d.slice(5) >= "12-01") return String(y);
  if (d.slice(5) <= "01-15") return String(y - 1);
  return null;
}

export function yearRecap(i: RecapInput, year: string): RecapCard[] | null {
  const inY = within(year);
  const acts = i.log.filter((a) => inY(a.at));
  const cs = i.cases.filter((c) => inY(c.at));
  const content: RecapCard[] = [];
  const cnt = counts(acts);
  if (cnt.length) content.push({ kind: "counts", items: cnt });
  const tops = topSkills(cs).slice(0, 3).map(([s]) => s);
  if (tops.length) content.push({ kind: "top", skills: tops });
  const perDay = new Map<string, number>();
  acts.forEach((a) => perDay.set(dayKey(a.at), (perDay.get(dayKey(a.at)) ?? 0) + 1));
  const best = [...perDay.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0];
  if (best && best[1] >= 2) content.push({ kind: "day", day: best[0], n: best[1] });
  const steps = i.steps.filter((s) => s.at === undefined || inY(s.at)).map((s) => s.title);
  if (steps.length) content.push({ kind: "path", steps });
  const weeks = i.history.filter((w) => w.week.startsWith(year));
  const closed = weeks.filter((w) => w.status === "closed").length;
  if (closed) content.push({ kind: "weeks", closed, total: weeks.length, best: i.bestStreak });
  if (i.archetype) content.push({ kind: "archetype", name: i.archetype.name, from: i.archetype.changed?.from });
  if (i.duo && i.duo.weeks > 0) content.push({ kind: "duo", name: i.duo.name, weeks: i.duo.weeks });
  if (content.length < 3) return null;
  const title = `Твой ${year}`;
  return [{ kind: "cover", title, sub: "Год в сервисе — по твоим делам" }, ...content, { kind: "share", title, lines: shareLines(content) }];
}

/** «18 декабря» */
export const dayLabel = (key: string) => `${Number(key.slice(8, 10))} ${MONTHS_GEN[Number(key.slice(5, 7)) - 1]}`;

function shareLines(content: RecapCard[]): string[] {
  const out: string[] = [];
  content.forEach((c) => {
    if (c.kind === "counts") out.push(c.items.slice(0, 2).map((x) => `${x.n} ${x.label}`).join(" · "));
    if (c.kind === "skill") out.push(`Сильнее всего: ${c.skill.toLowerCase()}`);
    if (c.kind === "top") out.push(`Сильнее всего: ${c.skills[0].toLowerCase()}`);
    if (c.kind === "weeks") out.push(`${c.closed} ${plural(c.closed, ["неделя закрыта", "недели закрыты", "недель закрыто"])}`);
    if (c.kind === "path") out.push(`${c.steps.length} ${plural(c.steps.length, ["шаг", "шага", "шагов"])} пути`);
  });
  return out.slice(0, 3);
}
