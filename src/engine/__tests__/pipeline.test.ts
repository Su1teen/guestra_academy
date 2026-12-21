import { beforeEach, describe, expect, it } from "vitest";
import { employers, seedVacancies } from "@/data/hiring";
import { talentSeed } from "@/data/talent";
import { detailsOf } from "@/data/vacancyDetails";
import { attention, bucketOf, payRange, seekerLine, seekerSteps, seekerTask, similarVacancies } from "@/engine/pipeline";
import { candidateCard, employerView } from "@/engine/talent";
import { initialData, useApp } from "@/store/store";

const files = new Set(Object.keys(import.meta.glob("/public/assets/**/*.webp")));
const app = (id: string) => useApp.getState().applications.find((a) => a.id === id)!;
const card = (id: string) => {
  const s = useApp.getState(), a = app(id);
  return candidateCard(s.vacancies.find((v) => v.id === a.vacancyId)!, talentSeed.find((c) => c.id === a.candidateId)!, s.applications);
};
beforeEach(() => useApp.setState(initialData()));

describe("каталог", () => {
  it("вакансии целые: компания, фото, оплата, описание; id не повторяются", () => {
    const ids = new Set(employers.map((e) => e.id));
    expect(new Set(seedVacancies.map((v) => v.id)).size).toBe(seedVacancies.length);
    expect(seedVacancies.length).toBeGreaterThanOrEqual(90);
    for (const v of seedVacancies) {
      expect(ids.has(v.employerId), v.id).toBe(true);
      expect(files.has("/public" + v.photo), `${v.id} ${v.photo}`).toBe(true);
      expect(v.salaryMax).toBeGreaterThanOrEqual(v.salaryMin);
      const d = detailsOf(v);
      expect(d.duties.length, v.id).toBeGreaterThanOrEqual(4);
      expect(d.must.length, v.id).toBeGreaterThanOrEqual(3);
    }
    for (const e of employers) expect(files.has("/public" + e.photo), e.name).toBe(true);
  });
  it("стажировка не требует опыта, старшая роль требует", () => {
    expect(detailsOf(seedVacancies.find((v) => v.employment === "internship" && !v.details)!).must[0]).toMatch(/Опыт не нужен/);
    expect(detailsOf(seedVacancies.find((v) => v.title === "Старший зала")!).must[0]).toMatch(/Опыт в похожей роли/);
  });
  it("сравнение оплаты честное: меньше трёх похожих — молчим", () => {
    const v = seedVacancies.find((x) => x.id === "vac-01")!;
    expect(payRange(v, [v])).toBeNull();
    const r = payRange(v, seedVacancies)!;
    expect(r.n).toBeGreaterThanOrEqual(3);
    expect(r.max).toBeGreaterThan(r.min);
    expect(similarVacancies(v, seedVacancies).every((x) => x.id !== v.id && x.status === "open" && !x.internal)).toBe(true);
  });
});

describe("воронка видна обеим сторонам", () => {
  it("открыли отклик — кандидат видит «Просмотрен»; отложенное ему не видно", () => {
    expect(seekerLine(app("app-20"))).toBe("Отклик отправлен");
    expect(seekerSteps(app("app-20")).map((x) => x.state).slice(0, 2)).toEqual(["now", "next"]);
    useApp.getState().viewApplication("app-20");
    expect(seekerSteps(app("app-20")).map((x) => x.state).slice(0, 2)).toEqual(["done", "now"]);
    expect(seekerLine(app("app-20"))).toBe("Компания открыла отклик");
    useApp.getState().talentAct("employer", "vac-01", "cand-08", "saved");
    expect(bucketOf(card("app-20"))).toBe("saved");
    expect(seekerLine(app("app-20"))).toBe("Компания открыла отклик");
  });
  it("приглашение: взаимный интерес, выбор времени, предложение, согласие, приём", () => {
    const st = useApp.getState();
    const r = st.decideApplication("app-20", "interview", { text: "Ждём вас", interview: { format: "onsite", date: "", slots: ["2026-12-11T11:00"] } });
    expect(r.matched).toBe(true);
    expect(seekerTask(app("app-20"))).toBe("slot");
    expect(useApp.getState().messages.some((m) => m.appId === "app-20" && m.text === "Ждём вас")).toBe(true);
    st.confirmInterview("app-20", "2026-12-11T11:00", "candidate");
    expect(app("app-20").interview).toMatchObject({ date: "2026-12-11", time: "11:00" });
    expect(seekerTask(app("app-20"))).toBeNull();
    st.decideApplication("app-20", "offer", { offer: { salary: 400000, start: "2026-12-28" } });
    expect(seekerTask(app("app-20"))).toBe("offer");
    st.answerOffer("app-20", "accepted", "candidate");
    expect(attention(useApp.getState().applications, useApp.getState().vacancies.filter((v) => v.employerId === "emp-gh")).accepted).toBe(1);
    const pid = st.hireApplication("app-20", []);
    expect(useApp.getState().people.some((p) => p.id === pid)).toBe(true);
    expect(seekerSteps(app("app-20")).every((x) => x.state === "done")).toBe(true);
    expect(app("app-20").history?.map((h) => h.stage)).toEqual(["interview", "offer"]);
  });
  it("отказ доходит с текстом, и его можно вернуть в отбор", () => {
    const st = useApp.getState();
    st.decideApplication("app-24", "rejected", { text: "Нужен другой график" });
    expect(bucketOf(card("app-24"))).toBe("rejected");
    expect(app("app-24").reply).toBe("Нужен другой график");
    expect(app("app-24").matchedAt).toBeUndefined();
    st.decideApplication("app-24", "screening");
    expect(bucketOf(card("app-24"))).toBe("screening");
    expect(app("app-24").reply).toBeUndefined();
  });
  it("заметка и имя анонимного кандидата не утекают", () => {
    const c = card("app-24");
    const v = JSON.stringify(employerView(c.candidate, c.app));
    expect(v).not.toContain("Нурлан");
    expect(v).not.toContain("555-");
    expect(v).not.toContain(c.candidate.bio);
    useApp.getState().setEmployerNote("app-24", "секрет");
    expect(JSON.stringify(seekerSteps(app("app-24"))) + seekerLine(app("app-24"))).not.toContain("секрет");
  });
});
