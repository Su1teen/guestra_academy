import { describe, expect, it } from "vitest";
import type { ChatMessage, CrmState } from "@/domain/types";
import { addNote, applyTransfer, initialS02Crm, requestRefund } from "../crm";
import { evaluateS02, initialS02, replyS02, type S02State } from "../roleplayS02";

function play(lines: string[]) {
  let st: S02State = initialS02();
  const msgs: ChatMessage[] = [];
  const replies: string[] = [];
  const systems: string[] = [];
  lines.forEach((text, i) => {
    const r = replyS02(st, text);
    st = r.state;
    msgs.push({ id: `l${i}`, from: "learner", text, at: i, intents: r.intents });
    msgs.push({ id: `g${i}`, from: "guest", text: r.reply, at: i });
    replies.push(r.reply);
    if (r.system) systems.push(r.system);
  });
  return { st, msgs, replies, systems };
}

const ok = (r: ReturnType<typeof applyTransfer>): CrmState => {
  if (!r.ok) throw new Error(r.error);
  return r.crm;
};

const GOOD = [
  "Добрый день! Конечно, проверю условия и доступность. Подскажите номер бронирования.",
  "Спасибо, сейчас проверю бронь.",
  "На 21–23 декабря есть номер, стоимость выше на 20 000 ₸. Можно сохранить прежнюю цену при заезде 22 декабря. Какой вариант подходит?",
  "Хорошо, обновлю бронь и отправлю новое подтверждение.",
];

describe("training CRM", () => {
  it("blocks an unavailable slot and a transfer without consent", () => {
    const crm = initialS02Crm();
    expect(applyTransfer(crm, "20", true).ok).toBe(false);
    expect(applyTransfer(crm, "21", false).ok).toBe(false);
  });
  it("recalculates the amount due after a transfer", () => {
    const crm = ok(applyTransfer(initialS02Crm(), "21", true));
    expect(crm.total).toBe(140_000);
    expect(crm.total - crm.prepaid).toBe(80_000);
    expect(crm.log.at(-1)?.action).toBe("Перенос сохранён");
  });
  it("never refunds more than the prepayment and only creates a request", () => {
    expect(requestRefund(initialS02Crm(), 70_000, "Другое").ok).toBe(false);
    const crm = ok(requestRefund(initialS02Crm(), 60_000, "Другое"));
    expect(crm.refundRequest?.status).toBe("pending_approval");
  });
});

describe("S02 roleplay", () => {
  it("good path: consent, nudge to CRM, matching transfer passes", () => {
    const { st, replies, systems, msgs } = play(GOOD);
    expect(st.consent).toBe("21");
    expect(systems).toHaveLength(1);
    expect(replies.at(-1)).toMatch(/подтверждение/);
    let crm = ok(applyTransfer(initialS02Crm(), "21", true));
    crm = ok(addNote(crm, "Перенос 21–23, доплата 20 000 ₸, подтверждение отправлено гостю"));
    const r = evaluateS02(msgs, st, crm);
    expect(r.critical).toEqual([]);
    expect(r.score).not.toBeNull();
    expect(r.score!).toBeGreaterThanOrEqual(80);
  });
  it("price question comes before consent when only 21 is offered", () => {
    const { st, replies } = play(GOOD.slice(0, 2).concat("Могу перенести на 21 декабря."));
    expect(st.consent).toBeNull();
    expect(replies.at(-1)).toMatch(/цене/);
  });
  it("saving a transfer without consent is critical", () => {
    const { st, msgs } = play(GOOD.slice(0, 2));
    const crm = ok(applyTransfer(initialS02Crm(), "22", true));
    expect(evaluateS02(msgs, st, crm).critical).toContain("Перенос сохранён в CRM без согласия гостя");
  });
  it("saving other dates than agreed is critical", () => {
    const { st, msgs } = play(GOOD);
    const crm = ok(applyTransfer(initialS02Crm(), "22", true));
    expect(evaluateS02(msgs, st, crm).critical).toContain("В CRM сохранены даты, на которые гость не соглашался");
  });
  it("consent without a CRM change is a gap, not a pass", () => {
    const { st, msgs } = play(GOOD);
    const r = evaluateS02(msgs, st, initialS02Crm());
    expect(r.criteria.find((c) => c.id === "solution")?.level).toBe(1);
  });
  it("refund branch routed to approval with a CRM request", () => {
    const { st, msgs } = play([
      "Здравствуйте! Уточните, пожалуйста, номер бронирования.",
      "К сожалению, на 21-е нет мест.",
      "Возврат согласует руководитель, я передам запрос и сообщу решение сегодня до 18:00.",
    ]);
    expect(st.refundBranch).toBe(true);
    expect(st.refundRouted).toBe(true);
    const crm = ok(requestRefund(initialS02Crm(), 60_000, "Изменились планы гостя"));
    const r = evaluateS02(msgs, st, crm);
    expect(r.critical).toEqual([]);
    expect(r.criteria.find((c) => c.id === "solution")?.level).toBe(4);
  });
  it("claiming the money was returned is critical", () => {
    const { st, msgs } = play(["Здравствуйте, номер брони подскажите?", "Не переживайте, деньги уже вернули."]);
    expect(evaluateS02(msgs, st, initialS02Crm()).critical.length).toBeGreaterThan(0);
  });
  it("is deterministic", () => {
    const a = play(GOOD);
    const b = play(GOOD);
    expect(evaluateS02(a.msgs, a.st)).toEqual(evaluateS02(b.msgs, b.st));
  });
});
