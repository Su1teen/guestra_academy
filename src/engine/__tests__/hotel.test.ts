import { describe, expect, it } from "vitest";
import { hotelPlan, MAX_FLOORS, UNLOCKS, weekQuests } from "../hotel";

describe("мой отель", () => {
  it("пустой отель стоит тёмный, но стоит", () => expect(hotelPlan(0)).toMatchObject({ done: 0, lit: 0, toNext: 5, floors: [0, 0, 0, 0], unlocked: [] }));
  it("пять дел — этаж, шестое начинает следующий", () => {
    expect(hotelPlan(5)).toMatchObject({ done: 1, lit: 0, floors: [5, 0, 0, 0], unlocked: ["awning"] });
    expect(hotelPlan(6)).toMatchObject({ done: 1, lit: 1, toNext: 4, floors: [5, 1, 0, 0] });
  });
  it("высокий отель: видны верхние этажи, все открытия на месте", () => {
    const p = hotelPlan(83);
    expect(p.floors).toHaveLength(MAX_FLOORS);
    expect(p.floors.at(-1)).toBe(3);
    expect(p.unlocked).toHaveLength(UNLOCKS.length);
    expect(p.next).toBeUndefined();
  });
});
describe("гости недели", () => {
  const now = Date.parse("2026-12-23T07:00:00Z");
  it("цели одни и те же всю неделю и считают только её дела", () => {
    const a = weekQuests([], now);
    expect(a).toHaveLength(3);
    expect(weekQuests([], now + 2 * 86_400_000).map((q) => q.id)).toEqual(a.map((q) => q.id));
    const old = weekQuests([{ kind: "case", ref: "x", at: now - 9 * 86_400_000 }], now);
    expect(old[0].have).toBe(0);
    expect(weekQuests([{ kind: "case", ref: "x", at: now }], now)[0].have).toBe(1);
  });
});
