import { beforeEach, describe, expect, it } from "vitest";
import { initialData, useApp } from "@/store/store";
import { talentSeed } from "@/data/talent";
import { learnerAsTalentCandidate } from "../rating";
import { candidateQueue, conditionsFit, employerQueue, employerView, linkState, talentBadge, unreadCount, visibleToEmployer } from "../talent";

const vac = (id: string) => useApp.getState().vacancies.find((v) => v.id === id)!;
const app = (vacancyId: string, candidateId: string) => useApp.getState().applications.find((a) => a.vacancyId === vacancyId && a.candidateId === candidateId);

beforeEach(() => useApp.setState({ ...initialData(), role: "learner" }));

describe("Guestra Talent — conditions and requirements stay separate", () => {
  it("checks the vacancy against the candidate's own conditions with reasons, not a score", () => {
    const self = learnerAsTalentCandidate(useApp.getState());
    const burabay = conditionsFit(self.talent, self.relocationReady, vac("v-102"));
    expect(burabay.misses.map((m) => m.key)).toEqual(["schedule"]); // 15/15 is not among her schedules
    const altyn = conditionsFit(self.talent, self.relocationReady, vac("v-101"));
    expect(altyn.misses).toHaveLength(0);
    expect(altyn.met).toBe(altyn.total);
    // Lower pay with "ready to discuss" is not a refusal
    const low = conditionsFit({ ...self.talent, salaryMin: 600000 }, true, vac("v-101"));
    expect(low.rows.find((r) => r.key === "salary")?.status).toBe("discuss");
    expect(conditionsFit({ ...self.talent, salaryMin: 600000, salaryFlexible: false }, true, vac("v-101")).misses[0].key).toBe("salary");
  });

  it("puts employer offers first and never shows excluded employers or internal roles on the market", () => {
    const self = learnerAsTalentCandidate(useApp.getState());
    const q = candidateQueue(useApp.getState().vacancies, self, useApp.getState().applications);
    expect(q[0].vacancy.id).toBe("v-101"); // Altyn Dala already expressed interest
    expect(q.every((c) => c.employer.id !== "emp-gh" && !c.vacancy.internal && c.vacancy.status === "open")).toBe(true);
  });
});

describe("mutual interest", () => {
  it("creates a match only when both sides are interested; one side waits otherwise", () => {
    const st = useApp.getState();
    const out = st.talentAct("candidate", "v-105", "cand-learner", "interested");
    expect(out.matched).toBe(false);
    expect(linkState(app("v-105", "cand-learner"), "candidate", vac("v-105"))).toBe("outgoing");
    expect(useApp.getState().messages.some((m) => m.appId === out.appId)).toBe(false); // no chat before a match

    const r = st.talentAct("candidate", "v-101", "cand-learner", "interested"); // answering an employer offer
    expect(r.matched).toBe(true);
    expect(linkState(app("v-101", "cand-learner"), "employer", vac("v-101"))).toBe("match");
    expect(useApp.getState().messages.filter((m) => m.appId === r.appId && m.from === "system")).toHaveLength(1);
    // Acting again never duplicates the record or the match
    st.talentAct("candidate", "v-101", "cand-learner", "interested");
    expect(useApp.getState().applications.filter((a) => a.vacancyId === "v-101" && a.candidateId === "cand-learner")).toHaveLength(1);
  });

  it("keeps private actions private: saving or skipping is never shown to the other side", () => {
    const st = useApp.getState();
    st.talentAct("employer", "vac-01", "cand-07", "saved");
    expect(linkState(app("vac-01", "cand-07"), "candidate", vac("vac-01"))).toBe("none");
    expect(linkState(app("vac-01", "cand-07"), "employer", vac("vac-01"))).toBe("saved");
    // The seeded "saved" on cand-04 still shows the candidate as waiting for an answer, not as rejected
    expect(linkState(app("vac-03", "cand-04"), "candidate", vac("vac-03"))).toBe("outgoing");
  });

  it("shows a closed vacancy as closed instead of a pending application", () => {
    expect(linkState(app("v-104", "cand-learner"), "candidate", vac("v-104"))).toBe("closed");
    useApp.getState().setVacancyStatus("vac-01", "closed");
    expect(linkState(app("vac-01", "cand-03"), "employer", vac("vac-01"))).toBe("closed");
  });
});

describe("anonymity", () => {
  it("hides identity, workplaces, endorsement texts and contacts until the candidate reveals the profile", () => {
    const cand = talentSeed.find((c) => c.id === "cand-03")!;
    const before = employerView(cand, app("vac-01", "cand-03"));
    expect(before.anonymous).toBe(true);
    expect(before.name).toBe("Латте");
    expect(JSON.stringify(before)).not.toContain(cand.name);
    expect(JSON.stringify(before)).not.toContain("Kok-Tobe");
    expect(before.endorsements[0].text).toBeUndefined();
    expect(before.contacts).toBeUndefined();
  });

  it("reveal applies to one employer only", () => {
    const st = useApp.getState();
    st.talentAct("candidate", "v-101", "cand-learner", "interested"); // match with Altyn Dala
    const burabay = app("v-102", "cand-learner")!;
    const altyn = app("v-101", "cand-learner")!;
    st.revealProfile(altyn.id);
    const self = learnerAsTalentCandidate(useApp.getState());
    expect(employerView(self, app("v-101", "cand-learner")).anonymous).toBe(false);
    expect(employerView(self, app("v-101", "cand-learner")).contacts?.email).toContain("@example.com");
    expect(employerView(self, burabay).anonymous).toBe(true);
    expect(employerView(self, burabay).name).toBe("Мята");
  });

  it("respects exclusions and the 'not looking' status", () => {
    const self = learnerAsTalentCandidate(useApp.getState());
    expect(visibleToEmployer(self, "emp-gh")).toBe(false); // hidden from the current employer
    const q = employerQueue(vac("vac-01"), [self, ...talentSeed], useApp.getState().applications);
    expect(q.some((c) => c.candidate.id === "cand-learner")).toBe(false);
    expect(q.some((c) => c.candidate.id === "cand-07")).toBe(true); // student with no experience is still shown
    expect(visibleToEmployer({ ...self, availability: "not_looking", talent: { ...self.talent, excludedEmployerIds: [] } }, "emp-gh")).toBe(false);
  });
});

describe("chat", () => {
  it("counts unread messages per side and clears them on read", () => {
    const st = useApp.getState();
    const a = app("v-102", "cand-learner")!;
    expect(unreadCount(st.messages, a, "candidate")).toBe(1);
    expect(talentBadge(st)).toBe(2); // Altyn Dala offer + one unread message
    st.markRead(a.id, "candidate");
    expect(unreadCount(useApp.getState().messages, app("v-102", "cand-learner")!, "candidate")).toBe(0);
    st.sendMessage(a.id, "candidate", { kind: "call", text: "Предлагаю созвониться.", url: "https://meet.example.com/x", when: "пятница, 15:00" });
    expect(unreadCount(useApp.getState().messages, app("v-102", "cand-learner")!, "employer")).toBe(1);
    st.closeConversation(a.id, "candidate");
    expect(linkState(app("v-102", "cand-learner"), "employer", vac("v-102"))).toBe("closed");
  });
});
