import { lower } from "@/i18n/runtime";
import { HARD, type OccasionId } from "@/data/wellbeing";
import { weekKey } from "./rhythm";

/** Самочувствие: личные отметки человека. Ничего не диагностирует и не уходит работодателю. */
export interface CheckIn {
  id: string;
  at: string;
  occasion: OccasionId;
  mood: number;
  team?: number;
  satisfaction?: number;
  helped: string[];
  hard: string[];
  note?: string;
}

/** Слова, после которых сначала даём номер помощи, а потом всё остальное. */
const CRISIS = /не хочу жить|покончить с собой|суицид|самоубий|навредить себе|порезать себя|не вижу смысла жить|хочу умереть|(don.?t|do not) want to (live|be alive)|want to die|wish i (was|were) dead|kill(ing)? myself|end(ing)? (my life|it all)|suicid|(hurt|harm|cut)(ing|ting)? myself|self.?harm|no (reason|point) (to|in) liv|better off dead/; // i18n:both
export const isCrisis = (text: string) => CRISIS.test(text.toLowerCase().replace(/ё/g, "е"));

export const weekDone = (entries: CheckIn[], now: number) => entries.find((e) => e.occasion === "week" && weekKey(Date.parse(e.at)) === weekKey(now));

/** Недельная отметка одна: повторная в ту же неделю заменяет прежнюю. События копятся. */
export function addEntry(entries: CheckIn[], e: CheckIn): CheckIn[] {
  const old = e.occasion === "week" ? weekDone(entries, Date.parse(e.at)) : undefined;
  return [...entries.filter((x) => x !== old), e].sort((a, b) => a.at.localeCompare(b.at));
}

/** Нужна поддержка людей: тревожные слова или две тяжёлые отметки подряд. */
export function needsSupport(entries: CheckIn[]): "crisis" | "hard" | null {
  const last = entries[entries.length - 1];
  if (!last) return null;
  if (last.note && isCrisis(last.note)) return "crisis";
  const two = entries.slice(-2);
  return two.length === 2 && two.every((e) => e.mood <= 2) ? "hard" : null;
}

const top = (lists: string[][]) => {
  const n = new Map<string, number>();
  lists.flat().forEach((x) => n.set(x, (n.get(x) ?? 0) + 1));
  return [...n].sort((a, b) => b[1] - a[1]).slice(0, 3);
};

/** Отчёт только из записей за последние восемь отметок. */
export function report(entries: CheckIn[]) {
  const recent = entries.slice(-8);
  const avg = (xs: number[]) => (xs.length ? Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 10) / 10 : null);
  const nums = (k: "team" | "satisfaction") => recent.flatMap((e) => (e[k] ? [e[k]!] : []));
  return {
    recent,
    mood: avg(recent.map((e) => e.mood)),
    team: avg(nums("team")),
    satisfaction: avg(nums("satisfaction")),
    helped: top(recent.map((e) => e.helped)),
    hard: top(recent.map((e) => e.hard)),
  };
}

/** Черновик разговора с наставником: только выбранные кнопками пункты, свой текст не попадает. */
export function talkDraft(entries: CheckIn[]): string {
  const r = report(entries);
  if (!r.recent.length) return "";
  return [
    r.helped.length && `Что мне помогает: ${r.helped.map(([x]) => lower(x)).join(", ")}.`,
    ...r.hard.map(([x]) => HARD[x]?.say),
    !r.hard.length && "Всё идёт ровно. Что мне стоит освоить следующим?",
  ].filter(Boolean).join("\n");
}
