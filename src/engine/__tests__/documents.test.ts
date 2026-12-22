import { describe, expect, it } from "vitest";
import { seedVacancies } from "@/data/hiring";
import { marketVacancies } from "@/data/market";
import { docsText, missingDocs } from "../documents";

describe("справки", () => {
  it("закрывают вакансию, пока не разрешены все", () => {
    const v = { requires: ["crim", "psy"] as const };
    const r = { requires: [...v.requires] };
    expect(missingDocs(r, [])).toEqual(["crim", "psy"]);
    expect(missingDocs(r, ["psy"])).toEqual(["crim"]);
    expect(missingDocs(r, ["psy", "crim"])).toEqual([]);
    expect(missingDocs({}, [])).toEqual([]);
  });
  it("перечисляются словами", () => {
    expect(docsText(["psy", "crim"])).toBe("судимость и психоневрологический учёт");
    expect(docsText(["work"])).toBe("трудовой стаж");
  });
  it("на бирже есть и закрытые, и большинство открытых", () => {
    const all = [...new Map([...seedVacancies, ...marketVacancies].map((v) => [v.id, v])).values()];
    const locked = all.filter((v) => v.requires?.length);
    expect(locked.length).toBeGreaterThanOrEqual(12);
    expect(locked.length).toBeLessThan(all.length / 3);
    expect(new Set(marketVacancies.map((v) => v.id)).size).toBe(marketVacancies.length);
  });
});
