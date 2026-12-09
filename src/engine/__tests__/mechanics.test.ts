import { describe, expect, it } from "vitest";
import {
  applyShiftAction,
  evaluateCase,
  evaluateInspection,
  evaluateReadiness,
  evaluateSequence,
  evaluateShift,
  S05_STEPS,
  shiftStatus,
  type ShiftPayload,
} from "../mechanics";

describe("S03 readiness", () => {
  it("all mandatory tasks in dependency order pass", () => {
    const r = evaluateReadiness({ plan: ["booking", "menu", "owner", "table"], confirmed: true }, "practice");
    expect(r.critical).toEqual([]);
    expect(r.score).toBe(100);
  });
  it("confirming readiness without the table is critical", () => {
    expect(evaluateReadiness({ plan: ["booking", "menu", "owner"], confirmed: true }, "practice").critical.length).toBe(1);
  });
  it("distractors and broken dependency lower the score", () => {
    const r = evaluateReadiness({ plan: ["table", "booking", "menu", "owner", "report"], confirmed: true }, "practice");
    expect(r.score!).toBeLessThan(80);
  });
  it("exam twist: the table must come right after short checks", () => {
    const good = evaluateReadiness({ plan: ["booking", "table", "owner", "menu"], confirmed: true }, "exam");
    const late = evaluateReadiness({ plan: ["booking", "menu", "owner", "table"], confirmed: true }, "exam");
    expect(good.score!).toBeGreaterThanOrEqual(late.score!);
    expect(good.score!).toBeGreaterThanOrEqual(80);
  });
  it("an empty plan is undetermined, not zero", () => {
    expect(evaluateReadiness({ plan: [], confirmed: false }, "practice").score).toBeNull();
  });
});

describe("S04 inspection", () => {
  const all = ["bed", "bath", "chair", "desk", "minibar", "door"];
  it("finds all defects, escalates the lock and does not confirm readiness", () => {
    const r = evaluateInspection({
      visited: all,
      findings: { bath: { defect: true, action: "fix" }, chair: { defect: true, action: "fix" }, door: { defect: true, action: "escalate" } },
      verdict: "not_ready",
    });
    expect(r.critical).toEqual([]);
    expect(r.score).toBe(100);
  });
  it("confirming a room with a broken lock is critical", () => {
    const r = evaluateInspection({ visited: all, findings: { bath: { defect: true, action: "fix" } }, verdict: "ready" });
    expect(r.critical.length).toBe(1);
  });
  it("false positives are penalised", () => {
    const r = evaluateInspection({
      visited: all,
      findings: { bath: { defect: true, action: "fix" }, chair: { defect: true, action: "fix" }, door: { defect: true, action: "escalate" }, bed: { defect: true, action: "fix" } },
      verdict: "not_ready",
    });
    expect(r.criteria.find((c) => c.id === "precision")!.level).toBe(2);
  });
});

describe("S05 sequence", () => {
  const ideal = S05_STEPS.map((s) => s.id);
  it("accepts any order of independent checks", () => {
    expect(evaluateSequence(ideal, 5).score).toBe(100);
    expect(evaluateSequence(["identify", "avail", "terms", "consent", "change", "confirm"], 5).score).toBe(100);
  });
  it("saving before consent is critical", () => {
    expect(evaluateSequence(["identify", "terms", "avail", "change", "consent", "confirm"], 3).critical.length).toBe(1);
  });
  it("an untouched order is not graded", () => {
    expect(evaluateSequence(ideal, 0).score).toBeNull();
  });
});

describe("S06 shift", () => {
  const run = (steps: [string, string][]): ShiftPayload =>
    steps.reduce<ShiftPayload>(
      (p, [t, a]) => {
        const r = applyShiftAction(p, t, a);
        if (!r.ok) throw new Error(r.error);
        return r.payload;
      },
      { clock: 0, log: [] },
    );
  const OPT: [string, string][] = [
    ["arrival", "arr-wait"],
    ["arrival", "arr-hk"],
    ["restaurant", "rs-hand"],
    ["booking", "bk-hand"],
    ["refund", "rf-mgr"],
    ["arrival", "arr-check"],
  ];
  it("a prioritised shift closes every task on time", () => {
    const p = run(OPT);
    expect(shiftStatus(p).every((s) => s.completedAt !== undefined && !s.overdue)).toBe(true);
    const r = evaluateShift(p);
    expect(r.critical).toEqual([]);
    expect(r.score!).toBeGreaterThanOrEqual(80);
  });
  it("enforces dependencies and waits for the room deterministically", () => {
    expect(applyShiftAction({ clock: 0, log: [] }, "arrival", "arr-check").ok).toBe(false);
    const p = run([["arrival", "arr-hk"], ["arrival", "arr-check"]]);
    expect(p.clock).toBe(28);
  });
  it("confirming a refund without authority is critical", () => {
    expect(evaluateShift(run([["refund", "rf-self"], ["arrival", "arr-wait"]])).critical.length).toBe(1);
  });
});

describe("S07 case", () => {
  it("scores the chosen stops and leaves unfinished stops undetermined", () => {
    expect(evaluateCase({ promise: "b", call: "b", handover: "a" }).score).toBe(100);
    expect(evaluateCase({ promise: "b" }).score).toBeNull();
  });
});
