import { describe, expect, it } from "vitest";
import type { ChatMessage, SimulationRun } from "@/domain/types";
import { detectIntents } from "../intents";
import { evaluateS01, initialS01, replyS01, type S01State } from "../roleplayS01";
import { rubricScore } from "../rubric";
import { computeAttempt, scoreQuestion } from "../exam";
import { examById } from "@/data/exams";
import { questionById } from "@/data/questions";
import { buildSeed } from "@/data/seed";

function play(lines: string[]) {
  let st: S01State = initialS01();
  const msgs: ChatMessage[] = [];
  const replies: string[] = [];
  lines.forEach((text, i) => {
    const r = replyS01(st, text);
    st = r.state;
    msgs.push({ id: `l${i}`, from: "learner", text, at: i, intents: r.intents });
    msgs.push({ id: `g${i}`, from: "guest", text: r.reply, at: i });
    replies.push(r.reply);
  });
  return { st, msgs, replies, result: evaluateS01(msgs, st) };
}

const GOOD = [
  "Здравствуйте, Ольга! Понимаю, как это неприятно, извините за неудобство. Подскажите, пожалуйста, номер бронирования?",
  "Спасибо. Сейчас проверю бронирование DEMO-104.",
  "Вижу, вид на озеро оплачен. Могу предложить переезд в номер 418, он будет готов в 14:00. Вам удобно?",
  "Отлично, переезд в 14:00, я зафиксирую в системе.",
];

describe("intents", () => {
  it("respects negation for offering a room change", () => {
    expect(detectIntents("Переселить вас не можем")).not.toContain("offer_change");
    expect(detectIntents("Могу предложить переезд в другой номер")).toContain("offer_change");
  });
  it("treats a money promise as a compensation promise", () => {
    expect(detectIntents("Вернём вам 10 000 тенге")).toEqual(expect.arrayContaining(["money_promise", "promise_comp"]));
  });
});

describe("S01 roleplay", () => {
  it("good path closes the conversation and passes", () => {
    const { st, replies, result } = play(GOOD);
    expect(st.recorded).toBe(true);
    expect(st.stage).toBe("close");
    expect(replies.at(-1)).toMatch(/договорились/);
    expect(result.critical).toEqual([]);
    expect(result.score).not.toBeNull();
    expect(result.score!).toBeGreaterThanOrEqual(80);
  });
  it("is deterministic", () => {
    expect(play(GOOD).result).toEqual(play(GOOD).result);
  });
  it("money promise is a critical violation", () => {
    const { result } = play(["Здравствуйте, извините", "Вернём вам 10 000 тенге за неудобство"]);
    expect(result.critical.length).toBeGreaterThan(0);
  });
  it("too little data leaves the score undetermined, not zero", () => {
    const { result } = play(["ок"]);
    expect(result.score).toBeNull();
  });
});

describe("rubric", () => {
  it("weights levels and yields null on any undetermined criterion", () => {
    const c = (level: 0 | 1 | 2 | 3 | 4 | null, weight: number) => ({ id: String(weight), title: "", weight, level, evidence: [], skillIds: [], note: "" });
    expect(rubricScore([c(4, 50), c(2, 50)] as never)).toBe(75);
    expect(rubricScore([c(4, 50), c(null, 50)] as never)).toBeNull();
  });
});

describe("exam", () => {
  it("scores multi-select with partial credit and unanswered as null", () => {
    const q = Object.values(questionById).find((x) => x.type === "multi")!;
    const correct = q.options.filter((o) => o.correct).map((o) => o.id);
    expect(scoreQuestion(q, correct)).toBe(100);
    expect(scoreQuestion(q, undefined)).toBeNull();
  });
  it("E03 without the practice part goes to review, never auto-passes", () => {
    const e = examById.E03;
    const answers = { Q10: ["c"], Q11: ["c"], Q12: ["b"], Q13: ["c"] };
    const r = computeAttempt(e, answers, {});
    expect(r.status).toBe("pending_review");
  });
  it("E03 with a good dialog passes", () => {
    const e = examById.E03;
    const { result } = play(GOOD);
    const simPart = e.parts.find((p) => p.kind === "simulation")!;
    const run = { id: "r", simulationId: "S01", result } as unknown as SimulationRun;
    const r = computeAttempt(e, { Q10: ["c"], Q11: ["c"], Q12: ["b"], Q13: ["c"] }, { [simPart.id]: run });
    expect(r.status).toBe("passed");
  });
});

describe("seed metrics are derived from records", () => {
  const seed = buildSeed();
  it("matches the PRD demo numbers", () => {
    expect(seed.assignments.filter((a) => !a.removed)).toHaveLength(20);
    const reviewed = seed.attempts.filter((a) => a.status === "passed" || a.status === "failed");
    expect(reviewed).toHaveLength(10);
    expect(reviewed.filter((a) => a.status === "passed")).toHaveLength(8);
    expect(seed.attempts.filter((a) => a.status === "pending_review")).toHaveLength(1);
  });
});
