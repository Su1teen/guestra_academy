/**
 * Personal progress: one currency and a few honest marks (02-catalog §3.3, §10; research: scarce, tiered badges for
 * real accomplishment, no penalty states, no public ranking).
 *
 * - XP: the app already counts learning XP (lessons, practice, exams — engine/rating.ts). Rhythm adds its own
 *   meaningful actions on top: a solved case, a path task done, a closed week. XP shows engagement, never a qualification.
 * - Marks («Отметки»): six tracks with three tiers each. Only real deeds count; progress shows «7 из 10».
 * - The streak is the week streak of «Ритм» (engine/rhythm.ts), with its monthly freeze.
 */
import { isEn } from "@/i18n/runtime";
export const XP_RULES = { case: 5, task: 15, week: 20 } as const;

export interface ProgressInput {
  /** Learning XP from engine/rating.ts (lessons, practice, exams). */
  learningXp: number;
  casesSolved: number;
  /** Path tasks marked or done by the app. */
  tasksDone: number;
  /** Real-life («в жизни») tasks the person marked. */
  irlDone: number;
  /** Steps closed on the furthest path; 5 means point B. */
  stepsDone: number;
  closedWeeks: number;
  bestStreak: number;
  practiceDone: number;
  duoWeeks: number;
  friends: number;
}

export function rhythmXp(i: Pick<ProgressInput, "casesSolved" | "tasksDone" | "closedWeeks">) {
  return i.casesSolved * XP_RULES.case + i.tasksDone * XP_RULES.task + i.closedWeeks * XP_RULES.week;
}

export type TrackId = "cases" | "weeks" | "irl" | "path" | "practice" | "duo";
export interface Track {
  id: TrackId;
  title: string;
  /** The unit after «из N», genitive singular and plural: «из 1 кейса», «из 10 кейсов». */
  unit: [string, string];
  tiers: [number, number, number];
  /** Names of the three tiers, in the person's words. */
  names: [string, string, string];
  value: (i: ProgressInput) => number;
}

export const TRACKS: Track[] = [
  { id: "cases", title: "Кейсы", unit: ["кейса", "кейсов"], tiers: [1, 10, 30], names: ["Первый кейс", "Насмотренность", "Не удивить"], value: (i) => i.casesSolved },
  { id: "weeks", title: "Ритм", unit: ["недели", "недель"], tiers: [1, 4, 12], names: ["Первая неделя", "Месяц в ритме", "Сезон в ритме"], value: (i) => i.closedWeeks },
  { id: "irl", title: "В жизни", unit: ["задания", "заданий"], tiers: [1, 5, 15], names: ["Первая вылазка", "Свой человек", "Знаю отрасль изнутри"], value: (i) => i.irlDone },
  { id: "path", title: "Путь", unit: ["шага", "шагов"], tiers: [1, 3, 5], names: ["Первый шаг", "Полпути", "Первая смена"], value: (i) => i.stepsDone },
  { id: "practice", title: "Практика", unit: ["тренировки", "тренировок"], tiers: [1, 3, 8], names: ["Первая смена", "Набиваю руку", "Без суеты"], value: (i) => i.practiceDone },
  { id: "duo", title: "Дуэт", unit: ["недели", "недель"], tiers: [3, 8, 20], names: ["Дуэт · 3 недели", "Дуэт · 8 недель", "Дуэт · 20 недель"], value: (i) => i.duoWeeks },
];

export interface TrackView {
  track: Track;
  value: number;
  /** 0 — nothing yet, 1…3 — tiers reached. */
  tier: number;
  /** Next target, or undefined when all three are reached. */
  next?: number;
  /** «7 из 10 кейсов» or «все три уровня». */
  progressText: string;
  /** 0…1 towards the next tier. */
  share: number;
}

export function trackView(track: Track, i: ProgressInput): TrackView {
  const value = track.value(i);
  const tier = track.tiers.filter((t) => value >= t).length;
  const next = track.tiers[tier];
  const prev = tier ? track.tiers[tier - 1] : 0;
  return {
    track,
    value,
    tier,
    next,
    progressText: next === undefined ? "все три уровня" : `${value} из ${next} ${(isEn ? next === 1 : next % 10 === 1 && next % 100 !== 11) ? track.unit[0] : track.unit[1]}`,
    share: next === undefined ? 1 : Math.max(0, Math.min(1, (value - prev) / (next - prev))),
  };
}

/** Mark ids are `${track}:${tier}`, tier 1…3. */
export const markId = (t: TrackId, tier: number) => `${t}:${tier}`;
export const markName = (id: string) => {
  const [t, n] = id.split(":");
  const tr = TRACKS.find((x) => x.id === t);
  return tr ? tr.names[Number(n) - 1] : id;
};

export function earnedMarks(i: ProgressInput): string[] {
  return TRACKS.flatMap((t) => {
    const v = trackView(t, i);
    return Array.from({ length: v.tier }, (_, k) => markId(t.id, k + 1));
  });
}

/** Marks earned now and not celebrated yet, in track order. */
export const newMarks = (i: ProgressInput, seen: string[]) => earnedMarks(i).filter((m) => !seen.includes(m));

export interface Level {
  n: number;
  from: number;
  to: number;
}
/** Levels grow by 100, 150, 200…: a sense of movement, not a rank against others. */
export function levelOf(xp: number): Level {
  let n = 1;
  let from = 0;
  let step = 100;
  while (xp >= from + step) {
    from += step;
    n++;
    step += 50;
  }
  return { n, from, to: from + step };
}
