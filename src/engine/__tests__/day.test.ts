import { describe, expect, it } from "vitest";
import { DAY, DAY_SOURCES, EARLY_TIERS, FINAL, GUESSES, daySourceById } from "@/data/day";
import { DAY_STEPS, dayResult, isLesson, isTask, tierAt } from "../day";
import { journey, nextStep, stepAfter, type JourneyInput } from "../journey";

describe("один день во фронт-офисе", () => {
  it("у каждого задания есть источник, и он существует", () => {
    for (const s of DAY_STEPS.filter((x) => isTask(x))) {
      expect(s.sources?.length, s.id).toBeGreaterThan(0);
      s.sources!.forEach((id) => expect(daySourceById[id]).toBeTruthy());
    }
    const used = new Set(DAY_STEPS.flatMap((s) => s.sources ?? []));
    expect(DAY_SOURCES.every((s) => used.has(s.id))).toBe(true);
  });
  it("в вопросах ровно один верный ответ, id не повторяются", () => {
    const qs = [...GUESSES, ...FINAL, ...DAY_STEPS.flatMap((s) => ("options" in s ? [s] : []))];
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
  it("обучения больше, чем вопросов: на вопрос — две и больше страницы или ролика", () => {
    const teach = DAY_STEPS.filter(isLesson).reduce((n, x) => n + (x.kind === "read" ? x.pages.length : 1), 0);
    const ask = DAY_STEPS.filter((x) => isTask(x) && x.kind !== "pms").length + FINAL.length;
    expect(teach).toBeGreaterThanOrEqual(ask * 2);
    expect(DAY).toHaveLength(3);
  });
  it("абзац чтения короткий: не больше 60 слов", () => {
    for (const x of DAY_STEPS) if (x.kind === "read") x.pages.forEach((p) => expect(p.text.split(/\s+/).length, p.title).toBeLessThanOrEqual(60));
  });
  it("итог сравнивает начало и конец по тем же вопросам", () => {
    const r = dayResult({ "g-bill": false, "g-loud": true }, { "g-bill": true, "g-loud": true, "f-wait": false });
    expect(r).toMatchObject({ before: 1, after: 2, again: ["FO-08"] });
  });
});

describe("маршрут", () => {
  const base: JourneyInput = { cv: false, docs: false, dayStarted: false, dayDone: false, applied: false };
  const next = (p: Partial<JourneyInput>) => nextStep(journey({ ...base, ...p }))?.id;
  const after = (id: Parameters<typeof stepAfter>[1], p: Partial<JourneyInput> = {}) => stepAfter(journey({ ...base, ...p }), id)?.id;
  it("ведёт по порядку: портрет, резюме, день, справки, вакансии", () => {
    expect(next({ nextLevel: "values" })).toBe("profile");
    expect(next({})).toBe("cv");
    expect(next({ cv: true })).toBe("day");
    expect(next({ cv: true, dayDone: true })).toBe("docs");
    expect(next({ cv: true, dayDone: true, docs: true })).toBe("jobs");
  });
  it("справки не держат: после отклика к ним не возвращаем", () => expect(next({ cv: true, dayDone: true, applied: true })).toBeUndefined());
  it("перебивка зовёт вперёд, а не назад, и не повторяет сам шаг", () => {
    expect(after("cv", { nextLevel: "values", cv: true })).toBe("day");
    expect(after("docs", { cv: true, dayDone: true })).toBe("jobs");
    expect(after("day", { cv: true })).toBe("docs");
    expect(after("jobs", { cv: true, applied: true })).toBe("day");
  });
});

describe("видео и симуляции в начале дня", () => {
  it("первое задание сразу после первого вопроса, видео владельца следом", () => {
    const ids = DAY_STEPS.map((s) => s.id);
    expect(ids.slice(0, 5)).toEqual(["s-start", "g-bill", "p-out", "v-move", "p-move"]);
  });
  it("у ролика есть ровно один источник: Диск или YouTube", () => {
    for (const s of DAY_STEPS) if (s.kind === "video") expect(!!s.video.drive !== !!s.video.id, s.id).toBe(true);
  });
});
