import { describe, expect, it } from "vitest";
import { initialData } from "@/store/store";
import { attentionQueue, completionTrend, kpis, managerRecommendations, ratio, skillHeatmap, statusByDepartment, topGaps } from "../business";

const s = initialData();

describe("management metrics on the seed (PRD §11, §12.2)", () => {
  it("matches the documented seed shape", () => {
    const k = kpis(s, {});
    expect(k.active.value).toBe(12);
    expect(k.completion).toMatchObject({ num: 12, den: 20, value: 60 });
    expect(k.passRate).toMatchObject({ num: 8, den: 10, value: 80 });
    expect(k.overdue.value).toBe(2);
    expect(k.pending).toBe(1);
  });
  it("pending review attempts are excluded from pass rate and average", () => {
    const k = kpis(s, {});
    expect(k.avgScore.den).toBe(10);
  });
  it("a zero denominator gives null, never 0 or 100", () => {
    expect(ratio(0, 0)).toBeNull();
    const k = kpis(s, { siteId: "lake", departmentId: "ops", programId: "P-FB" });
    expect(k.completion.value).toBeNull();
    expect(k.passRate.value).toBeNull();
  });
  it("filters narrow consistently: site totals add up to the whole", () => {
    const a = kpis(s, { siteId: "city" }).completion;
    const b = kpis(s, { siteId: "lake" }).completion;
    expect(a.den + b.den).toBe(20);
    expect((a.num ?? 0) + (b.num ?? 0)).toBe(12);
  });
  it("stacked statuses partition the assignments", () => {
    const rows = statusByDepartment(s, {});
    const total = rows.reduce((t, r) => t + r.total, 0);
    expect(total).toBe(20);
    rows.forEach((r) => expect(r.completed + r.in_progress + r.not_started + r.overdue).toBe(r.total));
  });
  it("heatmap cells only exist where a role requires the skill, with drill-down people", () => {
    const hm = skillHeatmap(s, {});
    hm.cells.filter((c) => c.required === 0).forEach((c) => expect(c.value).toBeNull());
    hm.cells.filter((c) => c.required > 0).forEach((c) => expect(c.people.length).toBe(c.required));
  });
  it("trend counts lesson completions inside the window", () => {
    const t = completionTrend(s, {}, 8);
    expect(t).toHaveLength(8);
    expect(t[7].to).toBe("2026-12-09");
  });
  it("recommendations are rule-based and point to a programme teaching the gap", () => {
    const gaps = topGaps(s, {});
    expect(gaps.length).toBeGreaterThan(0);
    const recs = managerRecommendations(s, {});
    recs.forEach((r) => expect(r.personIds.length).toBeGreaterThan(0));
  });
  it("attention queue lists the pending review and the overdue assignments", () => {
    const q = attentionQueue(s);
    expect(q.pending.map((a) => a.id)).toEqual(["at-11"]);
    expect(q.overdue).toHaveLength(2);
  });
  it("is deterministic", () => {
    expect(kpis(initialData(), { siteId: "city" })).toEqual(kpis(initialData(), { siteId: "city" }));
  });
});

describe("seeded review queue", () => {
  it("the pending attempt links a replayed transcript with an undetermined criterion", () => {
    const a = s.attempts.find((x) => x.id === "at-11")!;
    const run = s.runs.find((r) => r.id === a.partRunIds.practice)!;
    expect(run.messages.filter((m) => m.from === "learner")).toHaveLength(3);
    expect(run.result!.criteria.some((c) => c.level === null)).toBe(true);
    expect(run.result!.score).toBeNull();
  });
});
