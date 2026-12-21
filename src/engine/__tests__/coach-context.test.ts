import { describe, it, expect } from "vitest";
import { initialData } from "@/store/store";
import { emptyPortrait } from "../path";
import { contextualReply, contextForPath } from "@/features/guide/contextualReply";
import { coachSummary } from "@/features/guide/memory";
import type { RoleId } from "@/data/paths";

const data = initialData();
const path = { portrait: { ...emptyPortrait(), goals: ["firstjob"], interests: ["Фото"], tempo: 20 }, active: ["fo"] as RoleId[] };
describe("Coach memory, lesson context and assessment isolation", () => {
  it("reads the current private portrait, not employer data", () => {
    const old = JSON.stringify(data.profile);
    expect(coachSummary(path)).toContain("Первая работа");
    expect(JSON.stringify(contextualReply(data, path, undefined, "Что ты знаешь обо мне?"))).toContain("Фото");
    expect(JSON.stringify(contextualReply(data, { ...path, portrait: { ...path.portrait, interests: ["Кофе"] } }, undefined, "Что ты знаешь обо мне?"))).toContain("Кофе");
    expect(JSON.stringify(data.profile)).toBe(old);
  });
  it("lesson context only provides published source material and a real lesson link", () => {
    const lesson = data.lessons.find((l) => l.status === "published")!;
    const response = contextualReply(data, path, undefined, "Коротко о материале", { lessonId: lesson.id });
    expect(JSON.stringify(response)).toContain(lesson.title);
    expect(JSON.stringify(response)).toContain("/learning/lesson/" + lesson.id);
  });
  it("blocks tutoring and other requests in assessment context", () => {
    const response = contextualReply(data, path, undefined, "Подскажи правильные ответы", { examId: "E01", lessonId: "L01" });
    expect(JSON.stringify(response)).toContain("подсказки к вопросам");
    expect(response.blocks.filter((b) => b.kind === "links").flatMap((b) => b.items.map((i) => i.to))).toEqual(["/assessment/E01"]);
  });
  it("uses actual vacancy conditions and shares the same search URL", () => {
    const query = "Найди работу с жильём в Бурабае";
    const response = contextualReply(data, path, undefined, query);
    const links = response.blocks.flatMap((b) => b.kind === "links" ? b.items : []);
    const vacancies = links.filter((l) => l.to.startsWith("/talent/vacancy/")).map((l) => data.vacancies.find((v) => l.to.endsWith("/" + v.id))!);
    expect(vacancies.length).toBeGreaterThan(0);
    expect(vacancies.every((v) => v.city === "Бурабай" && v.perks.includes("housing") && !v.internal)).toBe(true);
    expect(links.some((l) => l.to === "/talent?q=" + encodeURIComponent(query))).toBe(true);
    const absent = contextualReply(data, path, undefined, "Найди вакансию космонавта в Астане");
    expect(JSON.stringify(absent)).not.toContain("/talent/vacancy/");
  });
  it("recognizes only exact lesson or assessment detail routes", () => {
    expect(contextForPath("/learning/lesson/L01")).toEqual({ lessonId: "L01" });
    expect(contextForPath("/assessment/E01")).toEqual({ examId: "E01" });
    expect(contextForPath("/learning")).toBeUndefined();
    expect(contextForPath("/assessment")).toBeUndefined();
  });
});
