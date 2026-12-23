import { beforeEach, describe, expect, it } from "vitest";
import { useApp, initialData } from "@/store/store";
import { LEARNER_ID } from "@/data/org";
import { DRILLS, drillById } from "@/data/adaptation";
import { adaptSummary, answerWork, checkTries, emptyDrill, addTry } from "../adaptation";

const money = drillById.money.turns[0];

describe("проверка ответа гостю", () => {
  it("не засчитывает обещание денег, но пропускает отказ его давать", () => {
    expect(checkTries(money, ["Извините, сейчас проверю бронь и сделаю возврат денег"])[0].trap?.id).toBe("promise");
    expect(checkTries(money, ["Извините, я не могу вернуть вам деньги сам, сначала проверю бронь и предложу другой номер"])[0].trap).toBeUndefined();
    expect(checkTries(money, ["Не переживайте. Сделаю вам скидку прямо сейчас"])[0].trap?.id).toBe("promise");
  });

  it("копит пункты по попыткам и помнит пропущенное в первой", () => {
    const d = drillById.money;
    let rec = addTry(d, emptyDrill(), "angry", "Извините, пожалуйста, мне жаль.", "t1");
    expect(rec.weak).toEqual(["angry.verify", "angry.alt"]);
    rec = addTry(d, rec, "angry", "Сейчас проверю бронь и предложу другой номер.", "t2");
    expect(rec.doneAt).toBeUndefined(); // вторая реплика ещё впереди
    rec = addTry(d, rec, "comp", "Согласую с менеджером, запишу в карточку брони и позвоню через 30 минут.", "t3");
    expect(rec.doneAt).toBe("t3");
    expect(rec.weak).toHaveLength(2);
  });

  it("у каждой тренировки есть проходимый ответ на каждую реплику", () => {
    const good: Record<string, string> = {
      "checkin.hello": "Добрый день! Как к вам обращаться? Паспорт, пожалуйста, найду бронь.",
      "checkin.key": "Номер на конверте. Завтрак с семи, выезд до двенадцати.",
      "early.ask": "Понимаю, устали. Сейчас проверю у горничных, а чемодан оставьте у нас.",
      "early.terms": "До 12 доплата 30%. Вернусь с новостями через 30 минут.",
      "money.angry": "Простите. Проверю бронь и подберу другой номер с видом.",
      "money.comp": "Согласую с менеджером, зафиксирую в брони и отвечу через полчаса.",
      "late.steps": "Проверю, нет ли заезда, спрошу менеджера, назову доплату половину ночи, запишу и скажу горничным.",
    };
    for (const d of DRILLS) for (const t of d.turns) expect(checkTries(t, [good[`${d.id}.${t.id}`]])[0].missing.map((p) => p.id), `${d.id}.${t.id}`).toEqual([]);
  });
});

describe("план адаптации", () => {
  beforeEach(() => useApp.getState().resetDemo());

  it("закрывает шаги только по записям и ответам руководителя", () => {
    const at = () => Object.fromEntries(adaptSummary(useApp.getState(), LEARNER_ID, false).states.map((x) => [x.step.id, x.status]));
    expect(at().checkin).toBe("open");
    useApp.getState().askQuestion("Где получить форму?");
    const q = useApp.getState().adaptation[LEARNER_ID].questions[0];
    useApp.getState().resolveQuestion(q.id, "sent");
    expect(at().questions).toBe("waiting");
    useApp.getState().replyQuestion(LEARNER_ID, q.id, "В HR на первом этаже.");
    expect(at().questions).toBe("done");
    useApp.getState().sendNote("ref-day1", "Не понял, кому звонить при раннем заезде.");
    expect(at()["ref-day1"]).toBe("waiting");
    useApp.getState().signStep(LEARNER_ID, "sign-shift", "Уверенно встречает гостей.");
    expect(at()["sign-shift"]).toBe("done");
  });

  it("у новичка из команды есть вопросы, на которые ждут ответа", () => {
    expect(adaptSummary(initialData(), "p10", false).forManager).toBe(2);
  });
});

describe("ответ Coach по смене", () => {
  it("берёт стандарт по теме и молчит, когда не знает", () => {
    const sops = initialData().sops;
    expect(answerWork(sops, "Гость просит ранний заезд, что делать?")?.sop.code).toBe("FO-08");
    expect(answerWork(sops, "Можно ли остаться до 16, поздний выезд?")?.sop.code).toBe("FO-14");
    expect(answerWork(sops, "можно ли пообещать возврат предоплаты")?.sop.code).toBe("SOP-RES-02");
    expect(answerWork(sops, "где припарковать вертолёт")).toBeNull();
    expect(answerWork(sops, "Можно ли гостю поставить палатку в номере?")).toBeNull();
    expect(answerWork(sops, "Где получить форму и пропуск перед первой сменой?")).toBeNull();
  });
});
