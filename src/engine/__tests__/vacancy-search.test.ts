import { describe, expect, it } from "vitest";
import { initialData } from "@/store/store";
import { learnerAsTalentCandidate } from "../rating";
import { vacancyCard } from "../talent";
import { parseVacancySearch, searchVacancies } from "../vacancySearch";

const data = initialData();
const self = learnerAsTalentCandidate(data);
const cards = data.vacancies.map((v) => vacancyCard(v, self, data.applications));
const search = (q: string) => searchVacancies(cards, parseVacancySearch(q));

describe("Search by job intent and vacancy facts", () => {
  it("searches title and employer keywords independently of order", () => {
    expect(search("Altyn администратор").map((c) => c.vacancy.id)).toContain("v-101");
    expect(search("администратор Altyn").map((c) => c.vacancy.id)).toEqual(search("Altyn администратор").map((c) => c.vacancy.id));
  });
  it("interprets Russian city inflections and combines them with employment type", () => {
    const result = search("ищу стажировку в Астане");
    expect(result.length).toBeGreaterThan(0);
    expect(result.every(({ vacancy }) => vacancy.city === "Астана" && vacancy.employment === "internship")).toBe(true);
  });
  it("recognizes housing and meals and a city as separate requirements", () => {
    const result = search("работа с жильём и питанием в Бурабае");
    expect(result.length).toBeGreaterThan(0);
    expect(result.every(({ vacancy }) => vacancy.city === "Бурабай" && vacancy.perks.includes("housing") && vacancy.perks.includes("meals"))).toBe(true);
  });
  it("accepts familiar department aliases and shift schedules", () => {
    const result = search("ресепшн 2/2");
    expect(result.length).toBeGreaterThan(0);
    expect(result.every(({ vacancy }) => vacancy.departmentId === "fo" && vacancy.schedule === "2/2")).toBe(true);
    expect(search("reception 2/2").map((c) => c.vacancy.id)).toEqual(result.map((c) => c.vacancy.id));
    expect(search("ресепшн с графиком 2/2").map((c) => c.vacancy.id)).toEqual(result.map((c) => c.vacancy.id));
  });
  it("uses real minimum pay, not the upper end of a range", () => {
    const result = search("работа в Астане от 300 тыс");
    expect(parseVacancySearch("от 300 тыс").minSalary).toBe(300000);
    expect(parseVacancySearch("от 300к").minSalary).toBe(300000);
    expect(parseVacancySearch("от 300 000 ₸").minSalary).toBe(300000);
    expect(result.length).toBeGreaterThan(0);
    expect(result.every(({ vacancy }) => vacancy.salaryMin >= 300000 && vacancy.city === "Астана")).toBe(true);
  });
  it("supports an inflected role and a common venue term", () => {
    expect(search("работать официантом").length).toBeGreaterThan(0);
    expect(search("работа в отеле").length).toBeGreaterThan(0);
  });
  it("only describes no-experience intent as employers ready to train", () => {
    const result = search("без опыта");
    expect(result.length).toBeGreaterThan(0);
    expect(result.every(({ vacancy }) => vacancy.trains)).toBe(true);
    expect(parseVacancySearch("без опыта").labels).toEqual(["Готовы обучать"]);
  });
  it("does not remove arbitrary requirements or fabricate matches", () => {
    expect(search("космонавт в Астане")).toEqual([]);
    expect(search("без жилья")).toEqual([]);
    expect(search("стажировка 100/100")).toEqual([]);
  });
  it("keeps internal, paused and closed postings out of search", () => {
    expect(search("").every(({ vacancy }) => !vacancy.internal && vacancy.status === "open")).toBe(true);
    const altered = { ...cards[0], vacancy: { ...cards[0].vacancy, status: "closed" as const } };
    expect(searchVacancies([altered], parseVacancySearch(""))).toEqual([]);
  });
});
