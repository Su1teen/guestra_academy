import { describe, expect, it } from "vitest";
import { initialData } from "@/store/store";
import { LEARNER_ID } from "@/data/org";
import { competencyHexagon, learnerAsTalentCandidate, ratingSummary } from "../rating";

describe("competency hexagon and rating engine", () => {
  it("computes 6 deterministic axes matching the reference profile", () => {
    const s = initialData();
    const { axes, planText } = competencyHexagon(s, LEARNER_ID);
    expect(axes).toHaveLength(6);
    expect(axes.map((a) => a.label)).toEqual(["Стандарты сервиса", "Коммуникация", "Продажи", "Скорость", "Решение проблем", "Эмпатия"]);
    axes.forEach((a) => {
      expect(a.score).toBeGreaterThanOrEqual(0);
      expect(a.score).toBeLessThanOrEqual(100);
      expect(a.target).toBe(80);
    });
    expect(planText.length).toBeGreaterThan(10);
  });

  it("derives deterministic rating history with base + lessons + simulations + exams", () => {
    const s = initialData();
    const r1 = ratingSummary(s, LEARNER_ID);
    const r2 = ratingSummary(s, LEARNER_ID);
    expect(r1).toEqual(r2);
    expect(r1.history[0].category).toBe("base");
    expect(r1.history[0].after).toBe(500);
    expect(r1.score).toBe(r1.history[r1.history.length - 1].after);
    expect(r1.score).toBeGreaterThan(500);
    expect(r1.breakdown.exams).toBeGreaterThan(0);
  });

  it("reduces rating on failed exam or overdue assignment", () => {
    const s = initialData();
    const p02 = ratingSummary(s, "p02"); // p02 has overdue assignment in seed
    expect(p02.breakdown.penalties).toBeLessThan(0);
    expect(p02.history.some((h) => h.delta < 0)).toBe(true);
  });

  it("builds a live TalentCandidate from learner profile and platform records", () => {
    const s = initialData();
    const cand = learnerAsTalentCandidate(s);
    expect(cand.isCurrentLearner).toBe(true);
    expect(cand.name).toBe(s.profile.fullName);
    expect(cand.axes).toHaveLength(6);
    expect(cand.certificates.length).toBeGreaterThanOrEqual(1);
    expect(cand.rating).toBe(ratingSummary(s, LEARNER_ID).score);
  });
});
