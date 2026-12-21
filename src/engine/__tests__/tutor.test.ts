import { describe, expect, it } from "vitest";
import { LESSON_GUIDES } from "@/data/lessonTutor";
import { coachTurn, findNote } from "@/engine/tutor";

const g = LESSON_GUIDES.L01;
const step = (id: string) => g.steps.find((s) => s.id === id)!;

describe("разбор урока", () => {
  it("эталонный ответ засчитывается на каждом шаге", () => {
    for (const s of g.steps) expect(coachTurn(g, s, [s.answer], 0).done, s.id).toBe("self");
  });
  it("ответ не выдаётся сразу: подсказка, подсказка, разбор с моментом", () => {
    const s = step("quality");
    const a = coachTurn(g, s, ["не знаю"], 0);
    expect(a.done).toBeUndefined();
    expect(a.text).not.toContain(s.answer);
    const b = coachTurn(g, s, ["не знаю", "цвет"], a.tries);
    expect(b.done).toBeUndefined();
    const c = coachTurn(g, s, ["не знаю", "цвет", "запах"], b.tries);
    expect(c).toMatchObject({ done: "shown", at: 31 });
  });
  it("части ответа накапливаются", () => {
    const s = step("quality");
    const a = coachTurn(g, s, ["проверю свежесть"], 0);
    expect(a.text).toContain("Есть: свежесть");
    expect(coachTurn(g, s, ["проверю свежесть", "и срок годности"], a.tries).done).toBe("self");
  });
  it("отрицание не засчитывается", () => {
    expect(coachTurn(g, step("heat"), ["не измерять, и так видно"], 0).done).toBeUndefined();
  });
  it("вопрос по ролику — ответ с таймкодом, вне ролика — честно", () => {
    const s = step("ready");
    expect(coachTurn(g, s, ["А как держать поднос?"], 0)).toMatchObject({ at: 79, tries: 0 });
    expect(coachTurn(g, s, ["Сколько платят официанту?"], 0).text).toContain("не сказано");
    expect(findNote(g, "что такое à la carte")?.at).toBe(74);
  });
});
