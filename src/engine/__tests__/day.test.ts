import { describe, expect, it } from "vitest";
import { DAY, DAY_SOURCES, EARLY_TIERS, FINAL, GUESSES, daySourceById } from "@/data/day";
import { DAY_STEPS, dayResult, isTask, shuffled, tierAt } from "../day";
import { journey, nextStep, type JourneyInput } from "../journey";

describe("один день на ресепшне", () => {
  it("у каждого задания есть источник, и он существует", () => {
    for (const s of DAY_STEPS.filter((x) => isTask(x) || x.kind === "theory")) {
      expect(s.sources?.length, s.id).toBeGreaterThan(0);
      s.sources!.forEach((id) => expect(daySourceById[id]).toBeTruthy());
    }
    const used = new Set(DAY_STEPS.flatMap((s) => s.sources ?? []));
    expect(DAY_SOURCES.every((s) => used.has(s.id))).toBe(true);
  });
  it("в вопросах ровно один верный ответ, id не повторяются", () => {
    const qs = [...GUESSES, ...FINAL, ...DAY_STEPS.flatMap((s) => ("options" in s && s.kind !== "pick" ? [s] : []))];
    qs.forEach((q) => expect(q.options.filter((o) => "ok" in o && o.ok), q.id).toHaveLength(1));
    expect(new Set(DAY_STEPS.map((s) => s.id)).size).toBe(DAY_STEPS.length);
    expect(DAY.map((c) => c.time)).toEqual([...DAY.map((c) => c.time)].sort());
  });
  it("верный ответ не всегда на одном месте", () => {
    const at = [...GUESSES, ...FINAL.filter((f) => f.id.startsWith("f-"))].map((q) => q.options.findIndex((o) => o.ok));
    expect(new Set(at).size).toBeGreaterThan(1);
  });
  it("доплаты на границах часов", () => {
    expect(tierAt("early", 7.5).tone).toBe("full");
    expect(tierAt("early", 8).tone).toBe("half");
    expect(tierAt("early", 12)).toBe(EARLY_TIERS[2]);
    expect(tierAt("early", 14).tone).toBe("free");
    expect(tierAt("late", 14).tone).toBe("free");
    expect(tierAt("late", 14.5).tone).toBe("half");
    expect(tierAt("late", 16).tone).toBe("half");
    expect(tierAt("late", 16.5).tone).toBe("full");
  });
  it("порядок перемешан, но состав тот же", () => {
    for (const s of DAY_STEPS) if (s.kind === "order") {
      expect(shuffled(s.items)).not.toEqual(s.items);
      expect([...shuffled(s.items)].sort()).toEqual([...s.items].sort());
    }
  });
  it("итог сравнивает начало и конец по тем же вопросам", () => {
    const r = dayResult({ "g-early": false, "g-loud": true }, { "g-early": true, "g-loud": true, "f-late": false });
    expect(r).toMatchObject({ before: 1, after: 2, again: ["FO-14"] });
  });
});

describe("маршрут", () => {
  const base: JourneyInput = { cv: false, docs: false, dayStarted: false, dayDone: false, academy: false, applied: false };
  const next = (p: Partial<JourneyInput>) => nextStep(journey({ ...base, ...p }))?.id;
  it("ведёт по порядку", () => {
    expect(next({ nextLevel: "values" })).toBe("profile");
    expect(next({})).toBe("cv");
    expect(next({ cv: true })).toBe("docs");
    expect(next({ cv: true, docs: true })).toBe("day");
    expect(next({ cv: true, docs: true, dayDone: true })).toBe("academy");
  });
  it("справки не держат: после дня к ним не возвращаем", () => expect(next({ cv: true, dayDone: true })).toBe("academy"));
  it("всё пройдено", () => expect(next({ cv: true, docs: true, dayDone: true, academy: true, applied: true })).toBeUndefined());
});
