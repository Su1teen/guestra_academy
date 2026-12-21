import { describe, expect, it } from "vitest";
import { BIG5_ITEMS, BIG5_ORDER, INTEREST_ITEMS, INTEREST_ITEMS_1, LEVELS, PROFESSIONS, VALUE_CARDS } from "@/data/discovery";
import { accuracy, emptyDiscovery, fits, insight, interestFlags, nextLevel, replyToNote, riasecScores, topSpheres, topFive, topTypes, isOpen, nextUnlock, traitScores, understand, valueScores, archetypeFromCode, type Discovery } from "../discovery";

const helper = (): Discovery => {
  const d = emptyDiscovery();
  INTEREST_ITEMS.forEach((i) => (d.interests[i.id] = i.type === "S" ? 4 : i.type === "C" ? 3 : i.type === "E" ? 2 : 0));
  d.done = { spark: "x", code: "x" };
  return d;
};

describe("discovery engine", () => {
  it("level weights sum to 100 and levels are ordered", () => {
    expect(LEVELS.reduce((x, l) => x + l.weight, 0)).toBe(100);
    expect(LEVELS.map((l) => l.n)).toEqual([1, 2, 3, 4, 5]);
    expect(INTEREST_ITEMS).toHaveLength(18);
    expect(INTEREST_ITEMS_1).toHaveLength(6);
    expect(VALUE_CARDS).toHaveLength(12);
    Object.values(BIG5_ITEMS).forEach((xs) => expect(xs).toHaveLength(2));
    expect(BIG5_ORDER).toHaveLength(10);
  });

  it("scores interests and gives a code", () => {
    const s = riasecScores(helper())!;
    expect(s.S).toBe(100);
    expect(s.R).toBe(0);
    expect(topTypes(s)).toEqual(["S", "C", "E"]);
    expect(interestFlags(s).flat).toBe(false);
    expect(riasecScores(emptyDiscovery())).toBeNull();
  });

  it("flat profiles are flagged", () => {
    const d = emptyDiscovery();
    INTEREST_ITEMS.forEach((i) => (d.interests[i.id] = 2));
    expect(interestFlags(riasecScores(d)!).flat).toBe(true);
  });

  it("people-and-order person gets front-office roles on top, with reasons; at most five", () => {
    const five = topFive(fits(helper()), helper());
    expect(five).toHaveLength(5);
    expect(["fo", "reservations"]).toContain(five[0].prof.id);
    expect(five[0].reasons.length).toBeGreaterThan(0);
    const perSphere: Record<string, number> = {};
    five.forEach((f) => (perSphere[f.prof.sphere] = (perSphere[f.prof.sphere] ?? 0) + 1));
    Object.values(perSphere).forEach((n) => expect(n).toBeLessThanOrEqual(2));
    expect(topSpheres(fits(helper()))[0].id).toBe("front");
  });

  it("own «not» conditions lower professions; nothing else re-ranks", () => {
    const d = helper();
    const before = fits(d).find((f) => f.prof.id === "fo")!.total;
    d.reality.not = ["night"];
    const after = fits(d).find((f) => f.prof.id === "fo")!;
    expect(after.total).toBe(before - 10);
    expect(after.watch).toMatch(/ночные/);
  });

  it("values and personality refine but need finished levels", () => {
    const d = helper();
    VALUE_CARDS.forEach((c) => (d.values[c.id] = c.value === "relationships" ? "yes" : "no"));
    d.top = ["w2", "w7"];
    expect(valueScores(d)!.relationships).toBe(100);
    d.done.values = "x";
    expect(insight("values", d)!.headline).toMatch(/^Люди/);
    BIG5_ITEMS.E.forEach((i) => (d.big5[i.id] = i.key === 1 ? 4 : 0));
    expect(traitScores(d).E).toBe(100);
    expect(traitScores(d).C).toBeUndefined();
    expect(insight("character", d)).toBeNull();
    BIG5_ORDER.forEach((i) => (d.big5[i.id] ??= 2));
    expect(insight("character", d)!.headline).toMatch(/среди людей/);
  });

  it("accuracy and next level", () => {
    const d = helper();
    expect(accuracy(d)).toBe(50);
    expect(nextLevel(d)!.id).toBe("values");
  });

  it("each level opens more professions, demanding ones later", () => {
    const d = emptyDiscovery();
    const open = () => PROFESSIONS.filter((p) => isOpen(d, p)).length;
    expect(open()).toBe(6);
    d.done = { spark: "x", code: "x" };
    expect(open()).toBe(9);
    expect(nextUnlock(d).map((p) => p.id)).toContain("banquet");
    d.done = { spark: "x", code: "x", values: "x", strengths: "x" };
    expect(open()).toBe(PROFESSIONS.length);
    expect(nextUnlock(d)).toHaveLength(0);
  });

  it("understands the person's own words", () => {
    const u = understand("Люблю кофе и общаться с людьми, но не хочу ночные смены. Знаю английский");
    expect(u.profs).toContain("barista");
    expect(u.not).toEqual(["night"]);
    expect(u.likes).toContain("S");
    expect(u.langs).toEqual(["Английский"]);
    const r = replyToNote("хочу быть бариста", helper());
    expect(r.lines[0]).toMatch(/Бариста/);
    expect(replyToNote("ммм", helper()).lines[0]).toMatch(/Записал как есть/);
  });

  it("archetype comes from the code", () => {
    expect(archetypeFromCode(["S", "E", "C"])).toBe("host");
    expect(archetypeFromCode(["I", "S", "C"])).toBe("seeker");
    expect(archetypeFromCode(["R", "C", "S"])).toBe("detail");
  });
});

describe("matches", () => {
  it("mutual match = liked and fits by answers; likes never change scores", async () => {
    const { likeDeck, matches, matchDelta } = await import("../discovery");
    const d = helper();
    const all = fits(d);
    const deck = likeDeck(all);
    expect(deck).toHaveLength(6);
    expect(new Set(deck.map((p) => p.sphere)).size).toBeGreaterThan(2);
    d.likes = { fo: "like", housekeeping: "like", concierge: "skip" };
    const after = fits(d);
    expect(after.map((f) => f.total)).toEqual(all.map((f) => f.total));
    const m = matches(d, after);
    expect(m.mutual.map((f) => f.prof.id)).toEqual(["fo"]);
    expect(m.yours.map((f) => f.prof.id)).toEqual(["housekeeping"]);
    expect(m.ours.map((f) => f.prof.id)).not.toContain("concierge");
    expect(matchDelta([], m.mutual).added).toHaveLength(1);
  });
});
