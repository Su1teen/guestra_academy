import { describe, expect, it } from "vitest";
import { earnedMarks, levelOf, newMarks, rhythmXp, TRACKS, trackView, type ProgressInput } from "../progress";
import { monthRecap, yearRecap, yearWindow, type RecapInput } from "../recap";
import { duoStreak, inviteCode, peerChoice, peerWeek, visibleToFriends, DEFAULT_PRIVACY } from "../friends";
import { archetypeByDeeds, DEEDS_NEEDED } from "../deeds";
import { PEERS } from "@/data/peers";
import type { Act, WeekRow } from "../rhythm";

const at = (local: string) => Date.parse(`${local}:00+05:00`);
const zero: ProgressInput = { learningXp: 0, casesSolved: 0, tasksDone: 0, irlDone: 0, stepsDone: 0, closedWeeks: 0, bestStreak: 0, practiceDone: 0, duoWeeks: 0, friends: 0 };

describe("progress: one currency, honest marks", () => {
  it("rhythm XP counts cases, tasks and closed weeks", () => {
    expect(rhythmXp({ casesSolved: 3, tasksDone: 2, closedWeeks: 1 })).toBe(3 * 5 + 2 * 15 + 20);
  });
  it("nothing done — no marks, progress towards the first tier", () => {
    expect(earnedMarks(zero)).toEqual([]);
    const v = trackView(TRACKS.find((t) => t.id === "cases")!, { ...zero, casesSolved: 0 });
    expect(v.progressText).toBe("0 из 1 кейса");
  });
  it("tiers and «7 из 10»", () => {
    const v = trackView(TRACKS.find((t) => t.id === "cases")!, { ...zero, casesSolved: 7 });
    expect(v.tier).toBe(1);
    expect(v.progressText).toBe("7 из 10 кейсов");
    expect(earnedMarks({ ...zero, casesSolved: 12, closedWeeks: 4 })).toEqual(["cases:1", "cases:2", "weeks:1", "weeks:2"]);
  });
  it("new marks are those not celebrated yet", () => {
    expect(newMarks({ ...zero, casesSolved: 10 }, ["cases:1"])).toEqual(["cases:2"]);
  });
  it("levels grow by 100, 150, 200", () => {
    expect(levelOf(0)).toEqual({ n: 1, from: 0, to: 100 });
    expect(levelOf(100).n).toBe(2);
    expect(levelOf(249).n).toBe(2);
    expect(levelOf(250).n).toBe(3);
  });
});

const base: RecapInput = { log: [], cases: [], notes: [], history: [], steps: [], bestStreak: 0 };

describe("recaps: only real data, empty cards skipped", () => {
  it("a new person gets no month recap", () => {
    expect(monthRecap(base, "2026-12")).toBeNull();
  });
  it("a month with cases, a note and a closed week", () => {
    const log: Act[] = [at("2026-12-21T10:00"), at("2026-12-22T10:00"), at("2026-12-23T10:00")].map((t, i) => ({ kind: "case", ref: `k0${i + 1}`, at: t }));
    const r = monthRecap(
      {
        ...base,
        log,
        cases: log.map((a) => ({ id: a.ref, at: a.at, skill: "Решение жалоб", best: true })),
        notes: [{ at: at("2026-12-24T12:00"), text: "Администратор сказал: главное — не спорить с гостем", task: "Поговори с администратором" }],
        history: [{ week: "2026-12-21", count: 3, status: "closed" }],
        bestStreak: 1,
      },
      "2026-12",
    )!;
    expect(r).not.toBeNull();
    expect(r.map((c) => c.kind)).toEqual(["cover", "counts", "skill", "quote", "weeks", "share"]);
    expect(r[1]).toEqual({ kind: "counts", items: [{ n: 3, label: "кейса" }] });
    // Nothing from another month leaks in.
    expect(monthRecap({ ...base, log }, "2026-11")).toBeNull();
  });
  it("the year recap is open from 1 December to 15 January", () => {
    expect(yearWindow(at("2026-11-30T12:00"))).toBeNull();
    expect(yearWindow(at("2026-12-01T00:10"))).toBe("2026");
    expect(yearWindow(at("2027-01-15T20:00"))).toBe("2026");
    expect(yearWindow(at("2027-01-16T09:00"))).toBeNull();
  });
  it("the memorable day needs at least two actions", () => {
    const log: Act[] = [{ kind: "case", ref: "k01", at: at("2026-12-21T10:00") }, { kind: "lesson", ref: "L07", at: at("2026-12-21T11:00") }, { kind: "task", ref: "t", at: at("2026-12-22T11:00") }];
    const r = yearRecap({ ...base, log, steps: [{ title: "Узнать профессию" }] }, "2026")!;
    expect(r.find((c) => c.kind === "day")).toEqual({ kind: "day", day: "2026-12-21", n: 2 });
  });
});

describe("friends", () => {
  const peer = PEERS[0];
  it("peer weeks and answers are deterministic", () => {
    expect(peerWeek(peer, "2026-12-21")).toBe(peerWeek(peer, "2026-12-21"));
    expect(peerChoice(peer, "k01", 4, 0)).toBe(peerChoice(peer, "k01", 4, 0));
  });
  it("invite code has no phone digits in it", () => {
    const c = inviteCode("7011234567");
    expect(c).toMatch(/^[A-Z2-9]{6}$/);
    expect(inviteCode("7011234567")).toBe(c);
    expect(inviteCode("7019998877")).not.toBe(c);
  });
  it("duo streak: both closed in a row; the current week never breaks it", () => {
    const mine: WeekRow[] = [
      { week: "2026-12-07", count: 3, status: "closed" },
      { week: "2026-12-14", count: 3, status: "closed" },
      { week: "2026-12-21", count: 0, status: "current" },
    ];
    const d = duoStreak(mine, { ...peer, steady: 1 }, "2026-12-07", at("2026-12-21T10:00"));
    expect(d.current).toBe(2);
    expect(d.rows.at(-1)!.both).toBe(false);
  });
  it("privacy: archetype off by default; vacancies and chats are not even an option", () => {
    expect(visibleToFriends(DEFAULT_PRIVACY)).toEqual(["path", "weeks"]);
  });
});

describe("archetype by deeds", () => {
  const solved = (n: number, skill: string) => Array.from({ length: n }, () => ({ skill, best: true }));
  it("needs enough cases", () => {
    expect(archetypeByDeeds(solved(DEEDS_NEEDED - 1, "Скорость и порядок"), { id: "diplomat", axes: { P: 1, L: -0.5, D: -1, C: 0.3 } })).toBeNull();
  });
  it("suggests a change when deeds lean elsewhere, with the reason in words", () => {
    const s = archetypeByDeeds(solved(12, "Скорость и порядок"), { id: "diplomat", axes: { P: 1, L: -0.5, D: -1, C: 0.3 } });
    expect(s).not.toBeNull();
    expect(s!.from).toBe("diplomat");
    expect(s!.to).not.toBe("diplomat");
    expect(s!.because).toEqual(["Скорость и порядок"]);
  });
});
