import { describe, expect, it } from "vitest";
import { dayKey, dayStart, hourOf, plural, streakOf, weekKey, weekdayOf, type Act } from "../rhythm";
import { dueNudges, type Nudge, type NudgeCtx } from "../nudges";
import { optionOrder, pickCase } from "../today";
import { CASES } from "@/data/cases";
import { pathView } from "../path";
import { initialData } from "@/store/store";

/** Astana local time → timestamp. */
const at = (local: string) => Date.parse(`${local}:00+05:00`);
const act = (local: string, kind: Act["kind"] = "lesson", ref = local): Act => ({ kind, ref, at: at(local) });

describe("time in Astana", () => {
  it("weeks run Monday to Sunday in UTC+5", () => {
    // 2026-12-20 is a Sunday, 2026-12-21 a Monday.
    expect(weekKey(at("2026-12-20T23:59"))).toBe("2026-12-14");
    expect(weekKey(at("2026-12-21T00:00"))).toBe("2026-12-21");
    expect(weekdayOf(at("2026-12-20T12:00"))).toBe(7);
    expect(dayKey(at("2026-12-21T00:30"))).toBe("2026-12-21"); // 19:30 UTC the day before
    expect(hourOf(at("2026-12-21T09:05"))).toBe(9);
    expect(dayStart("2026-12-21")).toBe(at("2026-12-21T00:00"));
  });
  it("plural forms", () => {
    expect(plural(1, ["кейс", "кейса", "кейсов"])).toBe("кейс");
    expect(plural(3, ["кейс", "кейса", "кейсов"])).toBe("кейса");
    expect(plural(11, ["кейс", "кейса", "кейсов"])).toBe("кейсов");
    expect(plural(22, ["кейс", "кейса", "кейсов"])).toBe("кейса");
  });
});

describe("streak in weeks", () => {
  const week = (mon: string, n: number) => Array.from({ length: n }, (_, i) => act(`${mon}T1${i}:00`, "case", `${mon}-${i}`));

  it("an open week never breaks the streak", () => {
    const log = [...week("2026-12-07", 3), ...week("2026-12-14", 1)];
    const s = streakOf(log, 3, at("2026-12-16T12:00"));
    expect(s).toMatchObject({ count: 1, closed: false, current: 1, best: 1 });
    const closed = streakOf([...log, ...week("2026-12-15", 2)], 3, at("2026-12-16T12:00"));
    expect(closed).toMatchObject({ count: 3, closed: true, current: 2, closedTotal: 2 });
  });

  it("one freeze a month keeps the streak; a second miss resets it but keeps the best", () => {
    const log = [...week("2026-11-30", 3), ...week("2026-12-07", 3), /* 14 Dec missed */ ...week("2026-12-21", 3)];
    const s = streakOf(log, 3, at("2026-12-23T12:00"));
    expect(s.history.find((w) => w.week === "2026-12-14")?.status).toBe("frozen");
    expect(s.current).toBe(3);
    // Two missed weeks in the same month: the second resets.
    const two = streakOf([...week("2026-11-30", 3), ...week("2026-12-21", 3)], 3, at("2026-12-23T12:00"));
    expect(two.history.map((w) => w.status)).toEqual(["closed", "frozen", "missed", "closed"]);
    expect(two).toMatchObject({ current: 1, best: 1 });
  });

  it("session weeks keep the streak without using the freeze", () => {
    const log = [...week("2026-12-07", 3), ...week("2027-01-04", 3)];
    const s = streakOf(log, 3, at("2027-01-06T12:00"), [{ from: "2026-12-14", until: "2027-01-03" }]);
    expect(s.history.filter((w) => w.status === "session")).toHaveLength(3);
    expect(s.current).toBe(2);
  });

  it("goal 1 closes with one action", () => {
    expect(streakOf([act("2026-12-14T10:00")], 1, at("2026-12-15T10:00")).closed).toBe(true);
  });
});

describe("nudges", () => {
  const base = (p: Partial<NudgeCtx> = {}): NudgeCtx => ({
    now: at("2026-12-21T18:30"), // Monday evening
    log: [],
    goal: 3,
    settings: { days: [1, 3, 5], window: "evening", system: false },
    sessions: [],
    inbox: [],
    startedAt: at("2026-10-01T10:00"), // long past the sign-up sequence
    caseTitle: "Номер с видом не готов",
    caseSolvedToday: false,
    pathNext: "Урок «Работа с жалобами»",
    ...p,
  });

  it("reminds in the chosen window with today's case", () => {
    const [n] = dueNudges(base());
    expect(n).toMatchObject({ id: "rem:2026-12-21", kind: "reminder", to: "/today" });
    expect(n.title).toContain("Номер с видом не готов");
  });
  it("not before the window, not on other days, not when the week is closed", () => {
    expect(dueNudges(base({ now: at("2026-12-21T17:59") }))).toEqual([]);
    expect(dueNudges(base({ now: at("2026-12-22T18:30") }))).toEqual([]);
    const log = [act("2026-12-21T10:00"), act("2026-12-21T11:00", "case"), act("2026-12-21T12:00", "task")];
    expect(dueNudges(base({ log }))).toEqual([]);
  });
  it("quiet hours and session mode", () => {
    expect(dueNudges(base({ now: at("2026-12-21T22:10") }))).toEqual([]);
    expect(dueNudges(base({ settings: { days: [1, 3, 5], window: "morning", system: false }, now: at("2026-12-21T08:30") }))).toEqual([]);
    expect(dueNudges(base({ sessions: [{ from: "2026-12-20", until: "2027-01-10" }] }))).toEqual([]);
  });
  it("at most two a week unless personal, once a day", () => {
    const sent = (id: string, local: string, personal = false): Nudge => ({ id, kind: "reminder", personal, title: "", to: "/", at: at(local) });
    expect(dueNudges(base({ inbox: [sent("rem:2026-12-21", "2026-12-21T18:01")] }))).toEqual([]);
    const two = [sent("a", "2026-12-21T09:00"), sent("b", "2026-12-21T10:00")];
    expect(dueNudges(base({ now: at("2026-12-23T18:30"), inbox: two }))).toEqual([]);
    const personal = [sent("a", "2026-12-21T09:00", true), sent("b", "2026-12-21T10:00", true)];
    expect(dueNudges(base({ now: at("2026-12-23T18:30"), inbox: personal }))).toHaveLength(1);
  });
  it("counts what is left, with the right word", () => {
    const [n] = dueNudges(base({ caseSolvedToday: true, goal: 5, log: [act("2026-12-21T10:00")] }));
    expect(n.title).toBe("До закрытия недели 4 действия");
    const [m] = dueNudges(base({ caseSolvedToday: true, goal: 5 }));
    expect(m.title).toBe("До закрытия недели 5 действий");
  });
  it("the sign-up sequence comes first, once", () => {
    const now = at("2026-12-02T18:30");
    const [n] = dueNudges(base({ now, startedAt: at("2026-12-01T10:00"), settings: null }));
    expect(n.id).toBe("seq:d1");
    expect(dueNudges(base({ now, startedAt: at("2026-12-01T10:00"), settings: null, inbox: [n] }))).toEqual([]);
  });
  it("no reminders without settings", () => {
    expect(dueNudges(base({ settings: null, startedAt: at("2026-11-01T10:00") }))).toEqual([]);
  });
});

describe("daily case", () => {
  it("picks the path sphere or general first, then the rest, then a due repeat", () => {
    const now = at("2026-12-21T10:00");
    expect(pickCase(["hk"], {}, now)?.c.id).toBe("k02"); // general k02 comes before hk k05
    const solved = Object.fromEntries(CASES.filter((c) => c.sphere === "hk" || c.sphere === "general").map((c) => [c.id, { choice: 0, at: now }]));
    expect(pickCase(["hk"], solved, now)?.c.sphere).not.toBe("hk");
    const all = Object.fromEntries(CASES.map((c, i) => [c.id, { choice: 0, at: now - (30 - i) * 86_400_000 }]));
    const rep = pickCase([], all, now);
    expect(rep).toMatchObject({ repeat: true });
    expect(rep?.c.id).toBe("k01");
  });
  it("every case has a best answer and reasons; the order is stable and not always first", () => {
    for (const c of CASES) {
      expect(c.options[c.best]).toBeTruthy();
      c.options.forEach((o) => expect(o.why.length).toBeGreaterThan(10));
      expect(optionOrder(c)).toEqual(optionOrder(c));
      expect([...optionOrder(c)].sort()).toEqual(c.options.map((_, i) => i));
    }
    const firstShown = CASES.filter((c) => optionOrder(c)[0] === c.best).length;
    expect(firstShown).toBeLessThan(CASES.length / 2);
  });
  it("three solved cases of the sphere close the path task", () => {
    const s = initialData();
    const done = (n: number) => pathView("fo", s, {}, { caseSpheres: Array(n).fill("front") }).steps[1].tasks.find((t) => t.task.kind === "cases")!.state.done;
    expect(done(2)).toBe(false);
    expect(done(3)).toBe(true);
    expect(pathView("fo", s, {}, { caseSpheres: ["fnb", "fnb", "fnb"] }).steps[1].tasks.find((t) => t.task.kind === "cases")!.state.done).toBe(false);
  });
});
