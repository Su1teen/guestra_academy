/**
 * Friends, the weekly duo and «А ты бы что ответил(а)?» (05-plans, phase 15 §5–8). Pure functions.
 * Peers are fixtures; their weeks and answers are deterministic (hash of id + week / case).
 */
import { PEERS, type Peer } from "@/data/peers";
import { addDays, weekKey, type WeekRow } from "./rhythm";

/** FNV-1a, 0…1. */
export function hash01(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 10000) / 10000;
}

/** A short invite code from the phone: no personal data in it. */
export function inviteCode(phone: string) {
  const abc = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let x = Math.floor(hash01("guestra:" + phone) * 1e9);
  let out = "";
  for (let i = 0; i < 6; i++) {
    out += abc[x % abc.length];
    x = Math.floor(x / abc.length) + i * 7919;
  }
  return out;
}

/** How many actions a peer did in a week, against the goal: closed when ≥ goal. Deterministic. */
export function peerWeek(peer: Peer, wk: string, goal = 3) {
  const r = hash01(`${peer.id}:${wk}`);
  if (r < peer.steady) return goal + Math.floor(hash01(`${peer.id}:${wk}:x`) * 3);
  return Math.floor(r * goal);
}

/** Within the current week a peer progresses through the days: Monday little, Sunday the full count. */
export function peerWeekSoFar(peer: Peer, now: number, goal = 3) {
  const wk = weekKey(now);
  const full = peerWeek(peer, wk, goal);
  const day = Math.floor((now - Date.parse(`${wk}T00:00:00Z`) + 5 * 3600_000) / 86_400_000) + 1;
  return Math.min(full, Math.ceil((full * Math.min(7, Math.max(1, day))) / 6));
}

export interface DuoWeek {
  week: string;
  me: number;
  friend: number;
  both: boolean;
}

/**
 * Duo streak: weeks in a row where both closed, since the duo started. The current week never breaks it.
 * My weeks come from my rhythm history (frozen and session weeks count as kept, like my own streak).
 */
export function duoStreak(mine: WeekRow[], peer: Peer, since: string, now: number, goal = 3) {
  const thisWeek = weekKey(now);
  const rows: DuoWeek[] = [];
  let current = 0;
  let best = 0;
  for (let wk = weekKey(Date.parse(`${since}T12:00:00Z`)); wk <= thisWeek; wk = addDays(wk, 7)) {
    const row = mine.find((r) => r.week === wk);
    const meKept = row ? row.status === "closed" || row.status === "frozen" || row.status === "session" : false;
    const me = row?.count ?? 0;
    const friend = wk === thisWeek ? peerWeekSoFar(peer, now, goal) : peerWeek(peer, wk, goal);
    const both = (wk === thisWeek ? me >= goal : meKept) && friend >= goal;
    rows.push({ week: wk, me, friend, both });
    if (wk === thisWeek) {
      if (both) current++;
    } else current = both ? current + 1 : 0;
    best = Math.max(best, current);
  }
  return { current, best, rows };
}

/** A peer's answer to a daily case: mostly the best, sometimes not — real people differ. */
export function peerChoice(peer: Peer, caseId: string, options: number, best: number) {
  const r = hash01(`${peer.id}:${caseId}`);
  if (r < 0.55 + peer.steady * 0.3) return best;
  return Math.floor(hash01(`${peer.id}:${caseId}:o`) * options);
}

export type Visibility = "path" | "weeks" | "archetype";
export interface Privacy {
  /** Friends see the direction and step of the path. */
  path: boolean;
  weeks: boolean;
  /** Off by default: shared only by the person's choice. */
  archetype: boolean;
  /** Hidden from «С твоего курса». */
  hidden: boolean;
}
export const DEFAULT_PRIVACY: Privacy = { path: true, weeks: true, archetype: false, hidden: false };

/** What a friend may see about me. Vacancies, responses and employer chats are never on this list. */
export function visibleToFriends(p: Privacy): Visibility[] {
  return (["path", "weeks", "archetype"] as const).filter((k) => p[k]);
}

/** A peer's invite code (for /start?invite=), from their id; and back. */
export const peerCode = (p: Peer) => inviteCode(`peer:${p.id}`);
export const peerByCode = (code: string) => PEERS.find((p) => peerCode(p) === code.toUpperCase());
