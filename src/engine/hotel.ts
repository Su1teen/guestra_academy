import type { ActKind, Act } from "./rhythm";
import { actsInWeek, weekKey } from "./rhythm";
import { hash01 } from "./friends";
import type { Peer } from "@/data/peers";

/**
 * «Мой отель»: видимый рост вместо сухого числа. Одно настоящее дело — одно окно, пять окон — этаж.
 * Окна не гаснут и не покупаются; вход в приложение окна не зажигает. Это не рейтинг и не квалификация.
 */
export const PER_FLOOR = 5;
/** Больше на рисунок не помещается: выше показываем верхние этажи. */
export const MAX_FLOORS = 10;

export interface Unlock { floor: number; id: "awning" | "trees" | "lamps" | "flags" | "pool"; name: string }
export const UNLOCKS: Unlock[] = [
  { floor: 1, id: "awning", name: "Козырёк у входа" },
  { floor: 2, id: "trees", name: "Сад" },
  { floor: 3, id: "lamps", name: "Фонари" },
  { floor: 5, id: "flags", name: "Флаги" },
  { floor: 7, id: "pool", name: "Бассейн на крыше" },
];

export interface HotelPlan {
  deeds: number;
  /** Полностью освещённые этажи. */
  done: number;
  /** Окна строящегося этажа. */
  lit: number;
  toNext: number;
  unlocked: Unlock["id"][];
  next?: Unlock;
  /** Снизу вверх: сколько окон горит. */
  floors: number[];
}
export function hotelPlan(deeds: number, min = 4): HotelPlan {
  const d = Math.max(0, Math.floor(deeds));
  const done = Math.floor(d / PER_FLOOR);
  const lit = d % PER_FLOOR;
  const count = Math.min(MAX_FLOORS, Math.max(min, done + 1));
  const from = Math.max(0, done + 1 - count);
  return {
    deeds: d,
    done,
    lit,
    toNext: PER_FLOOR - lit,
    unlocked: UNLOCKS.filter((u) => u.floor <= done).map((u) => u.id),
    next: UNLOCKS.find((u) => u.floor > done),
    floors: Array.from({ length: count }, (_, i) => Math.max(0, Math.min(PER_FLOOR, d - (from + i) * PER_FLOOR))),
  };
}

/** Отель друга: из его шагов пути и привычки закрывать недели. */
export const peerDeeds = (p: Peer) => p.step * 3 + Math.round(p.steady * 6);

/** Гости недели: три маленькие цели. Одинаковые всю неделю, новые — в понедельник. */
export interface Quest { id: string; title: string; kinds: ActKind[]; need: number; to: string }
const QUESTS: Quest[] = [
  { id: "cases2", title: "Реши два кейса дня", kinds: ["case"], need: 2, to: "/today" },
  { id: "cases3", title: "Реши три кейса дня", kinds: ["case"], need: 3, to: "/today" },
  { id: "lesson1", title: "Пройди один урок", kinds: ["lesson"], need: 1, to: "/learning" },
  { id: "lesson2", title: "Пройди два урока", kinds: ["lesson"], need: 2, to: "/learning" },
  { id: "practice1", title: "Проведи одну смену или практику", kinds: ["simulation", "exam"], need: 1, to: "/learning" },
  { id: "task1", title: "Сделай шаг по своему пути", kinds: ["task", "passport"], need: 1, to: "/path/role" },
];
export interface QuestView extends Quest { have: number; done: boolean }
export function weekQuests(log: Act[], now: number): QuestView[] {
  const wk = weekKey(now);
  const odd = hash01(`quests:${wk}`) > 0.5;
  const ids = [odd ? "cases3" : "cases2", odd ? "lesson1" : "lesson2", hash01(`q2:${wk}`) > 0.5 ? "practice1" : "task1"];
  const acts = actsInWeek(log, wk);
  return ids.map((id) => {
    const q = QUESTS.find((x) => x.id === id)!;
    const have = Math.min(q.need, acts.filter((a) => q.kinds.includes(a.kind)).length);
    return { ...q, have, done: have >= q.need };
  });
}
export const daysLeftInWeek = (now: number) => 7 - Math.floor((now + 5 * 3600_000 - Date.parse(`${weekKey(now)}T00:00:00Z`)) / 86_400_000);
