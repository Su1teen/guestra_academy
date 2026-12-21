import { describe, expect, it } from "vitest";
import { INTEREST_ITEMS } from "@/data/discovery";
import { vacancies } from "@/data/hiring";
import { initialData } from "@/store/store";
import { cvRoles, cvTips, cvYears, emptyCv, parseCv } from "../cv";
import cvFile from "./cv-aliya.txt?raw";
import { emptyDiscovery, type Discovery } from "../discovery";
import { draftLetter, jobMatches, profOfVacancy } from "../jobMatch";
import { learnerAsTalentCandidate } from "../rating";
import { vacancyCard } from "../talent";

const aliya = parseCv(cvFile);
const person = (): Discovery => {
  const d = emptyDiscovery();
  INTEREST_ITEMS.forEach((i) => (d.interests[i.id] = i.type === "S" ? 4 : i.type === "C" ? 3 : 1));
  d.done = { spark: "x", values: "x", strengths: "x", directions: "x" };
  d.directions = ["fo"];
  d.reality = { city: "Астана", formats: [], not: [] };
  return d;
};
const cards = (apps = [] as ReturnType<typeof initialData>["applications"]) => {
  const s = initialData();
  const self = learnerAsTalentCandidate(s as never);
  return vacancies.map((v) => vacancyCard(v, self, apps));
};

describe("resume parsing", () => {
  it("reads the control CV: Алия, AITU", () => {
    expect(aliya).toMatchObject({ fullName: "Алия Муратова", city: "Астана", phone: "+7 (707) 555-01-42", email: "aliya.muratova@example.com" });
    expect(aliya.education).toHaveLength(1);
    expect(aliya.education[0]).toMatchObject({ institution: "Astana IT University (AITU)", year: "2028" });
    expect(aliya.education[0].degree).toMatch(/IT Management/);
    expect(aliya.experience.map((e) => [e.role, e.company])).toEqual([["Front Office Specialist", "City Hotel"], ["Администратор ресепшн", "Astana Boutique Inn"]]);
    expect(aliya.experience[0].highlights).toMatch(/30 заездов/);
    expect(aliya.skills).toContain("Бронирование");
    expect(aliya.languages).toEqual(["Казахский (родной)", "Русский (свободно)", "Английский (B2)"]);
    expect(cvRoles(aliya)).toEqual(["fo"]);
    expect(cvYears(aliya, 2026)).toBe(2);
    expect(cvTips(aliya)).toEqual([]);
  });
  it("reads the same CV when PDF or Word drops the bullets", () => {
    expect(parseCv(cvFile.replace(/• /g, "")).experience).toEqual(aliya.experience);
  });
  it("invents nothing for unknown text and says what is missing", () => {
    const cv = parseCv("просто текст без структуры");
    expect(cv.experience).toEqual([]);
    expect(cv.fullName).toBe("");
    expect(cvTips(emptyCv()).map((t) => t.id)).toEqual(expect.arrayContaining(["city", "contact", "edu", "exp", "skills"]));
  });
});

describe("job matches", () => {
  it("wishes in «о себе» are not presented as skills from the CV", () => {
    const cv = { ...emptyCv("Дана", "Астана"), bio: "Интересные направления: администратор ресепшна, бариста, revenue-аналитик.", skills: ["Общение с гостями"] };
    const texts = jobMatches(cards(), { d: { ...person(), directions: ["fo", "barista", "revenue"] }, cv, paths: [] }).flatMap((m) => m.reasons).filter((r) => r.kind === "cv").map((r) => r.text);
    expect(new Set(texts)).toEqual(new Set(["Из резюме пригодится: общение с гостями"]));
  });
  it("every open vacancy has a profession; ids are unique", () => {
    expect(new Set(vacancies.map((v) => v.id)).size).toBe(vacancies.length);
    vacancies.forEach((v) => expect(profOfVacancy(v)).toBeTruthy());
  });
  it("chosen direction, CV and city lead, with reasons in words and no percent", () => {
    const ms = jobMatches(cards(), { d: person(), cv: aliya, paths: [] });
    expect(ms[0].prof).toBe("fo");
    expect(ms[0].card.vacancy.city).toBe("Астана");
    expect(ms[0].strength).toBe("very");
    expect(ms[0].reasons.map((r) => r.kind)).toEqual(expect.arrayContaining(["interest", "cv", "place"]));
    ms.forEach((m) => [...m.reasons.map((r) => r.text), ...m.gaps].forEach((t) => expect(t).not.toMatch(/%/)));
  });
  it("«not» conditions and another city push a vacancy down and are named", () => {
    const d = person();
    d.directions = ["bartender"];
    d.reality.not = ["alcohol", "move"];
    const bar = jobMatches(cards(), { d, paths: [] }).filter((m) => m.prof === "bartender");
    expect(bar.length).toBeGreaterThan(0);
    bar.forEach((m) => {
      expect(m.strength).not.toBe("very");
      expect(m.gaps.join(" ")).toMatch(/алкогол/);
    });
  });
  it("skipping a profession lowers its other vacancies; applied ones leave the feed", () => {
    const base = jobMatches(cards(), { d: person(), paths: [] }).filter((m) => m.prof === "fo");
    const [a, b] = base;
    const app = (action: "skipped" | "interested") => [{ id: "t", vacancyId: a.card.vacancy.id, candidateId: "cand-learner", stage: "new", source: "applied", createdAt: "", updatedAt: "", candidateAction: action }] as never;
    const after = jobMatches(cards(app("skipped")), { d: person(), paths: [] });
    expect(after.find((m) => m.card.vacancy.id === b.card.vacancy.id)!.score).toBeLessThan(b.score);
    expect(jobMatches(cards(app("interested")), { d: person(), paths: [] }).some((m) => m.card.vacancy.id === a.card.vacancy.id)).toBe(false);
  });
  it("an anonymous letter does not name workplaces or the university", () => {
    const v = { title: "Администратор", company: "Отель" };
    expect(draftLetter(v, aliya, "fo", true)).toMatch(/City Hotel/);
    expect(draftLetter(v, aliya, "fo", false)).not.toMatch(/City Hotel|AITU|Алия/);
  });
});
