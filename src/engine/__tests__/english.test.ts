import { beforeAll, describe, expect, it, vi } from "vitest";
import en from "../../../i18n/en.json";

/** The same engines with the English interface: free text is understood in English (and still in Russian). */
type M<T> = Awaited<T>;
let A: M<ReturnType<typeof load>>;
async function load() {
  const [adaptation, data, store, intents, s01, s02, vac, cv, prep, tutor, lessons, well, disc, ctx, guide, sop, talent, fmt, runtime, rating] = await Promise.all([
    import("../adaptation"), import("@/data/adaptation"), import("@/store/store"), import("../intents"), import("../roleplayS01"), import("../roleplayS02"),
    import("../vacancySearch"), import("../cv"), import("../prep"), import("../tutor"), import("@/data/lessonTutor"), import("../wellbeing"), import("../discovery"),
    import("@/features/guide/contextualReply"), import("../guide"), import("../sop"), import("../talent"), import("@/ui/format"), import("@/i18n/runtime"), import("../rating"),
  ]);
  return { adaptation, data, store, intents, s01, s02, vac, cv, prep, tutor, lessons, well, disc, ctx, guide, sop, talent, fmt, runtime, rating };
}
beforeAll(async () => {
  (globalThis as { __guestraLang?: string }).__guestraLang = "en";
  vi.resetModules();
  A = await load();
  return () => delete (globalThis as { __guestraLang?: string }).__guestraLang;
}, 30_000);

describe("English interface", () => {
  it("shows English data with no Cyrillic anywhere in the initial state", () => {
    expect(A.runtime.isEn).toBe(true);
    const left = [...JSON.stringify(A.store.initialData()).matchAll(/"[^"]*[А-Яа-яЁё][^"]*"/g)].map((m) => m[0]);
    expect(left).toEqual([]);
  });

  it("counts and dates follow English rules", () => {
    expect([1, 2, 21].map((n) => A.fmt.plural(n, "one", "few", "many"))).toEqual(["one", "many", "many"]);
    expect(A.fmt.money(380000)).toBe("380,000 ₸");
  });

  it("every drill turn has a passable natural answer", () => {
    const good: Record<string, string> = {
      "checkin.hello": "Good afternoon! How should I address you? May I see your passport to find your booking?",
      "checkin.key": "Your room number is written on the envelope. Breakfast is from seven, and check-out is by noon.",
      "early.ask": "I understand, you must be tired. Let me check with housekeeping, and we can look after your suitcase.",
      "early.terms": "Before 12 there's a 30% fee. I'll come back to you in 30 minutes.",
      "money.angry": "I'm so sorry. Let me check your booking and find you another room with a view.",
      "money.comp": "I'll ask the duty manager to approve it, record it in your booking and call you within half an hour.",
      "late.steps": "First I check whether another guest is arriving, then ask the manager, tell them it costs half a night, and let housekeeping know.",
    };
    for (const d of A.data.DRILLS)
      for (const t of d.turns) {
        const r = A.adaptation.checkTries(t, [good[`${d.id}.${t.id}`]])[0];
        expect([r.trap?.id, ...r.missing.map((p) => p.id)], `${d.id}.${t.id}`).toEqual([undefined]);
      }
  });

  it("catches promises, but not a refusal to promise", () => {
    const money = A.data.drillById.money.turns[0];
    const trap = (s: string) => A.adaptation.checkTries(money, [s])[0].trap?.id;
    expect(trap("Sorry, I'll refund you right now")).toBe("promise");
    expect(trap("Don't worry. I'll give you a discount right now")).toBe("promise");
    expect(trap("I’m sorry, I can’t give you a refund myself, but I'll check the booking")).toBeUndefined();
    expect(trap("It's not our fault, it's the booking site")).toBe("blame");
    const early = A.data.drillById.early.turns[1];
    expect(A.adaptation.checkTries(early, ["From 8 to 12 it's 30%, after 12 it's free if the room is ready"])[0].trap).toBeUndefined();
    expect(A.adaptation.checkTries(early, ["Don't worry about it, it will be free for you"])[0].trap?.id).toBe("promise");
  });

  it("answers shift questions from the right standard", () => {
    const sops = A.store.initialData().sops;
    const code = (q: string) => A.adaptation.answerWork(sops, q)?.sop.code;
    expect(code("A guest asks for early check-in. What do I do?")).toBe("FO-08");
    expect(code("Can they stay until 16:00, late check-out?")).toBe("FO-14");
    expect(code("Can I promise a refund of the deposit?")).toBe("SOP-RES-02");
    expect(code("Where do I park the helicopter?")).toBeUndefined();
    expect(code("Where do I get my uniform and pass before my first shift?")).toBeUndefined();
  });

  it("S01: understands a good conversation and catches a money promise", () => {
    const run = (lines: string[]) => {
      let s = A.s01.initialS01();
      const msgs = lines.map((text, i) => {
        const r = A.s01.replyS01(s, text);
        s = r.state;
        return { id: String(i), from: "learner" as const, text, at: "", intents: r.intents };
      });
      return { s, r: A.s01.evaluateS01(msgs as never, s) };
    };
    const good = run([
      "I'm so sorry about this. Could you tell me your booking number, please?",
      "Thank you, let me check it right away.",
      "You paid for a lake view. I can offer you room 418 in the same category, ready at 14:00. Would that suit you?",
      "I'll record this in the system, and my colleague will help with your luggage.",
    ]);
    expect(good.s).toMatchObject({ checked: true, offered: true, timeAgreed: true, recorded: true, critical: [] });
    expect(good.r.score).toBeGreaterThanOrEqual(80);
    expect(run(["Sorry! I'll refund you 20,000 ₸ right now."]).s.critical).toContain("money");
    expect(run(["Unfortunately we can't offer you another room"]).s.offered).toBe(false);
  });

  it("S01/S02 examples from the briefing are understood", () => {
    expect(A.intents.detectIntents("You have a remaining balance of 80,000 ₸ and the difference is 20,000 ₸")).toEqual(["price_explain"]);
    expect(A.intents.detectIntents("I'll pass your refund request to the manager and reply by 18:00")).toEqual(expect.arrayContaining(["refund", "escalate", "time_commit"]));
    expect(A.intents.detectIntents("The refund has been processed")).toContain("refund_done_claim");
    let s = A.s02.initialS02();
    for (const t of ["Good afternoon! Could you tell me your booking number?", "Let me check. 21–23 December is available, the total is 140,000 ₸, so the difference is 20,000 ₸. Would that suit you?"]) s = A.s02.replyS02(s, t).state;
    expect(s).toMatchObject({ knowsBooking: true, offered21: true, priceExplained: true });
  });

  it("vacancy search reads English requests", () => {
    const q = A.vac.parseVacancySearch("I'm looking for a waiter job in Almaty from 300k with housing, no experience");
    expect(q).toMatchObject({ cities: ["Almaty"], minSalary: 300000, training: true });
    expect(q.perks).toContain("housing");
    expect(q.terms).toEqual(["waiter"]);
    const s = A.store.initialData();
    const cards = s.vacancies.filter((v) => !v.internal).map((v) => A.talent.vacancyCard(v, A.rating.learnerAsTalentCandidate(s), s.applications));
    const n = (t: string) => A.vac.searchVacancies(cards, A.vac.parseVacancySearch(t)).length;
    for (const t of ["waiter", "waiters", "barista", "hotel", "Burabay", "seasonal", "internship", "housekeeping", "front desk", "night"]) expect(n(t), t).toBeGreaterThan(0);
    expect(n("astronaut")).toBe(0);
    expect(A.vac.parseVacancySearch("job without housing").perks).toEqual([]);
  });

  it("reads an English CV and a Russian one", () => {
    const e = A.cv.parseCv("Dana Serikova\nAstana · +7 701 123 45 67 · dana@example.com\nDate of birth: March 12, 2004\nExperience\nWaitress — Cafe Zerno, 2023 – present\nServed 40 guests per shift, handled complaints\nEducation\nEurasian National University, Tourism 2022 – 2026\nSkills\nCRM, teamwork\nLanguages\nEnglish B2, Kazakh native");
    expect(e).toMatchObject({ fullName: "Dana Serikova", city: "Astana", birth: "2004-03-12" });
    expect(e.experience[0]).toMatchObject({ role: "Waitress", company: "Cafe Zerno" });
    expect(e.education).toHaveLength(1);
    expect(e.languages).toEqual(["Kazakh (native)", "English (B2)"]);
    expect(A.cv.cvRoles(e)).toEqual(["waiter"]);
    expect(A.cv.parseCv("Иванова Мария\nАлматы\nДата рождения: 12 марта 2004\nОпыт работы\nОфициант — Кафе 2023 – 2024")).toMatchObject({ city: "Almaty", birth: "2004-03-12" });
  });

  it("interview answers, introduction and lesson talk", () => {
    const text = "I'm studying hospitality and worked as a waiter in summer. I want to work here because I love helping people, and your hotel is close to home.";
    for (const c of A.prep.rehearsal("fo", "Front desk agent", "Rixos")[0].checks) expect(c.re.test(text), c.id).toBe(true);
    const u = A.disc.understand("I love coffee and talking to people, my English is good, but I don't want to work nights");
    expect(u.profs).toContain("barista");
    expect(u.profs).not.toContain("housekeeping");
    expect(u.not).toEqual(["night"]);
    expect(u.likes).toContain("S");
    expect(u.langs).toEqual(["English"]);
    for (const g of Object.values(A.lessons.LESSON_GUIDES)) for (const st of g.steps) expect(A.tutor.found(st, [st.answer]).length, st.ask).toBe(st.points.length);
    expect(A.tutor.wantsAnswer("I don't know")).toBe(true);
  });

  it("crisis words are recognised in both languages", () => {
    for (const t of ["I want to die", "I don’t want to live anymore", "thinking about suicide", "I want to hurt myself", "не хочу жить"]) expect(A.well.isCrisis(t), t).toBe(true);
    expect(A.well.isCrisis("I'm dying to start my first shift")).toBe(false);
  });

  it("Coach opens the right topic for each ready-made question", () => {
    const want: Record<string, string> = {
      "What should I improve?": "skills", "Help me work out what job suits me": "orient", "Which jobs suit me best?": "jobs", "Check my CV": "cv",
      "I want to practise for an interview": "interview", "Help me prepare for an exam": "exam", "I'm nervous": "calm", "Tell me about Rixos": "onboard",
    };
    for (const [q, t] of Object.entries(want)) expect(A.guide.detectTopic(q), q).toBe(t);
    const s = A.store.initialData();
    const say = (q: string) => A.ctx.contextualReply(s, { portrait: {} as never, active: [] }, undefined, q);
    expect(say("What should I do for my onboarding?").topic).toBe("adapt");
    expect(say("A guest asks for early check-in. What do I do?").topic).toBe("work");
    for (const [chip, words] of [["Rixos: history", /history of Rixos/], ["Rixos: awards", /awards/], ["Rixos: org structure", /at the top/], ["Rixos: first days", /first days/], ["Rixos: in Kazakhstan", /Rixos in Kazakhstan/], ["Rixos: the Astana hotel", /Rixos President Astana/]] as const)
      expect(JSON.stringify(say(chip).blocks[0]), chip).toMatch(words);
  });
});

describe("saved data and the language switch", () => {
  it("known texts change language and return, typed text stays", async () => {
    const { translator } = await import("@/i18n/migrate");
    const dict = en as Record<string, string>;
    const toEn = translator(dict, "en");
    const toRu = translator(dict, "ru");
    const data = { role: "learner", status: "open", note: "мой собственный текст", list: ["Астана", "До 18"] };
    const out = toEn.deep(data) as typeof data;
    expect(out).toEqual({ role: "learner", status: "open", note: "мой собственный текст", list: ["Astana", "Under 18"] });
    expect(toRu.deep(out)).toEqual(data);
    expect(toEn.text("?" + new URLSearchParams({ q: "бариста у моря", city: "Астана" }))).toBe("?" + new URLSearchParams({ q: "бариста у моря", city: "Astana" }));
  });
});
