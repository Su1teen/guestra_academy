import { describe, expect, it } from "vitest";
import { addEntry, isCrisis, needsSupport, report, talkDraft, type CheckIn } from "../wellbeing";

const e = (at: string, patch: Partial<CheckIn> = {}): CheckIn => ({ id: at, at, occasion: "week", mood: 4, helped: [], hard: [], ...patch });

describe("wellbeing", () => {
  it("keeps one weekly entry per week, events pile up", () => {
    let list = addEntry([], e("2026-12-21T10:00:00Z"));
    list = addEntry(list, e("2026-12-23T10:00:00Z", { mood: 2 }));
    expect(list.map((x) => x.mood)).toEqual([2]);
    list = addEntry(list, e("2026-12-23T11:00:00Z", { occasion: "guest" }));
    list = addEntry(list, e("2026-12-29T10:00:00Z"));
    expect(list).toHaveLength(3);
  });
  it("offers support after crisis words or two hard marks", () => {
    expect(isCrisis("Иногда не хочу жить")).toBe(true);
    expect(isCrisis("Устал на смене")).toBe(false);
    expect(needsSupport([e("1", { mood: 1 })])).toBeNull();
    expect(needsSupport([e("1", { mood: 1 }), e("2", { mood: 2 })])).toBe("hard");
    expect(needsSupport([e("1", { note: "хочу умереть" })])).toBe("crisis");
  });
  it("reports only what was recorded", () => {
    expect(report([]).satisfaction).toBeNull();
    const list = [e("1", { helped: ["Коллеги"], hard: ["Язык"], note: "секрет" }), e("2", { helped: ["Коллеги"] })];
    expect(report(list).helped).toEqual([["Коллеги", 2]]);
    expect(report(list).team).toBeNull();
    expect(talkDraft(list)).toContain("коллеги");
    expect(talkDraft(list)).not.toContain("секрет");
  });
});
