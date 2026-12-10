import { describe, expect, it } from "vitest";
import { initialData } from "@/store/store";
import { LEARNER_ID } from "@/data/org";
import { activitySummary, competencyHexagon, learnerAsTalentCandidate, roleReadiness } from "../rating";
import { skillStates } from "../derive";
import { matchCandidate, rankForVacancy } from "../hiring";
import { vacancies } from "@/data/hiring";
import { talentSeed } from "@/data/talent";
import type { SimulationRun } from "@/domain/types";

describe("competency profile", () => {
  it("has 6 axes; an axis without measured skills is null, never a made-up floor", () => {
    const s = initialData();
    const { axes, planText } = competencyHexagon(s, LEARNER_ID);
    expect(axes).toHaveLength(6);
    axes.forEach((a) => {
      if (a.score === null) expect(a.measured).toBe(0);
      else {
        expect(a.measured).toBeGreaterThan(0);
        expect(a.score).toBeGreaterThanOrEqual(0);
        expect(a.score).toBeLessThanOrEqual(100);
      }
    });
    // A person with no activity has no data at all.
    const empty = competencyHexagon(s, "p10").axes;
    expect(empty.every((a) => a.score === null)).toBe(true);
    expect(planText.length).toBeGreaterThan(10);
  });
});

describe("learning activity (XP)", () => {
  it("is deterministic and counts each item once", () => {
    const s = initialData();
    const a = activitySummary(s, LEARNER_ID);
    expect(a).toEqual(activitySummary(s, LEARNER_ID));
    expect(a.xp).toBe(a.breakdown.lessons + a.breakdown.simulations + a.breakdown.exams);
    expect(a.history.at(-1)?.after ?? 0).toBe(a.xp);
  });

  it("does not grow from repeating the same simulation with the same result", () => {
    const s = initialData();
    const base = activitySummary(s, LEARNER_ID).xp;
    const template = s.runs.find((r) => r.personId === LEARNER_ID && r.mode === "practice" && r.finishedAt && r.result && !r.result.critical.length)!;
    const repeats: SimulationRun[] = Array.from({ length: 17 }, (_, i) => ({ ...template, id: `rep-${i}`, finishedAt: `2026-12-09T1${i % 10}:00:00` }));
    const farmed = activitySummary({ ...s, runs: [...s.runs, ...repeats] }, LEARNER_ID).xp;
    expect(farmed).toBe(base);
  });
});

describe("readiness and hiring", () => {
  it("measures readiness for a chosen role against its own requirements", () => {
    const s = initialData();
    const r = roleReadiness(skillStates(s, LEARNER_ID), "rp-fos");
    expect(r.total).toBe(9);
    expect(r.confirmed + r.gaps.length).toBe(r.total);
  });

  it("compares candidates per vacancy requirement, not by activity", () => {
    const vac = vacancies[0];
    const ranked = rankForVacancy(vac, talentSeed);
    for (let i = 1; i < ranked.length; i++) expect(ranked[i - 1].confirmed).toBeGreaterThanOrEqual(ranked[i].confirmed);
    const m = matchCandidate(vac, talentSeed[0]);
    expect(m.rows.length).toBe(m.total);
    expect(m.gaps.every((g) => g.level !== "confirmed")).toBe(true);
  });

  it("builds a live candidate view of the employee from platform records", () => {
    const s = initialData();
    const cand = learnerAsTalentCandidate(s);
    expect(cand.isCurrentLearner).toBe(true);
    expect(cand.name).toBe(s.profile.fullName);
    expect(cand.axes).toHaveLength(6);
    expect(cand.certificates.length).toBeGreaterThanOrEqual(1);
    Object.values(cand.skillEvidence).forEach((v) => expect(["confirmed", "practice"]).toContain(v));
  });
});
