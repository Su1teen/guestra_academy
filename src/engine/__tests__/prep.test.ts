import { describe, expect, it } from "vitest";
import { prepFacts, readySteps, rehearsal, reviewAnswer } from "../prep";

describe("подготовка", () => {
  it("только факты: чего не было — нет в списке", () => {
    expect(prepFacts({ day: false, dayFirst: 0, dayTasks: 4, lessons: 0, practices: 0, exams: [], cases: 0 })).toEqual([]);
    const f = prepFacts({ day: true, dayFirst: 3, dayTasks: 4, lessons: 2, practices: 0, exams: ["Жалобы"], cases: 5 });
    expect(f).toEqual(["Пробный день во фронт-офисе: 3 из 4 заданий с первого раза", "Академия: 2 урока", "Экзамен сдан: Жалобы", "Ситуации с гостями: 5 разборов"]);
    expect(f.join()).not.toMatch(/%/);
  });
  it("следующий шаг — первый несделанный", () => {
    expect(readySteps({ portrait: true, cv: false, day: true, docs: false, interview: false }).find((s) => !s.done)!.id).toBe("cv");
  });
  it("репетиция: ситуация зависит от профессии, разбор говорит, чего не хватает", () => {
    const [, c] = rehearsal("fo", "Администратор", "Отель");
    expect(c.q).toMatch(/номер ещё убирают/);
    expect(reviewAnswer(c, "Подождите").every((x) => !x.ok)).toBe(true);
    expect(reviewAnswer(c, "Понимаю, дорога была долгой. Я узнаю у горничных срок и вернусь через десять минут, а чемодан оставим у нас.").every((x) => x.ok)).toBe(true);
    expect(rehearsal("hr", "HR", undefined)[1].q).toMatch(/Клиент недоволен/);
  });
});
