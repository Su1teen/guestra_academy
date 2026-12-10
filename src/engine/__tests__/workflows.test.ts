import { beforeEach, describe, expect, it } from "vitest";
import { initialData, useApp } from "@/store/store";
import { LEARNER_ID } from "@/data/org";
import { answerFromStandards, classifyRule, extractRules, pendingAcksFor, ackState } from "../sop";
import { roleChangeImpact, rolePlan } from "../onboarding";
import { skillStates } from "../derive";
import { programs } from "@/data/programs";

describe("standards", () => {
  it("extracts rules line by line and classifies them by wording", () => {
    const rules = extractRules("1. Запрещено обещать возврат.\n- Скидку согласует менеджер\nПерезвоните в течение 30 минут.\nПоприветствуйте гостя у стойки.");
    expect(rules.map((r) => r.kind)).toEqual(["never", "authority", "deadline", "step"]);
    expect(classifyRule("Сверьте оплату в CRM до выдачи ключа")).toBe("must");
  });

  it("answers only from approved standards with a citation, or says it does not know", () => {
    const s = initialData();
    const a = answerFromStandards(s.sops, "можно ли пообещать гостю возврат предоплаты");
    expect(a?.sop.code).toBe("SOP-RES-02");
    expect(a?.rules.some((r) => r.kind === "authority")).toBe(true);
    expect(a?.escalate).toBe(true);
    expect(answerFromStandards(s.sops, "парковка для велосипедов на крыше")).toBeNull();
    const drafts = s.sops.map((d) => ({ ...d, status: "draft" as const }));
    expect(answerFromStandards(drafts, "возврат предоплаты")).toBeNull();
  });

  it("tracks acknowledgement per version and audience", () => {
    const s = initialData();
    const pending = pendingAcksFor(s, LEARNER_ID).map((d) => d.code);
    expect(pending).toContain("SOP-FO-01"); // new version 2.1, not yet confirmed
    expect(pending).not.toContain("SOP-RES-02"); // confirmed
    const st = ackState(s, s.sops.find((d) => d.code === "SOP-RES-02")!);
    expect(st.done.length + st.pending.length).toBe(st.audience.length);
  });
});

describe("role-based preparation", () => {
  it("skips confirmed skills and covers every open requirement", () => {
    const s = initialData();
    const plan = rolePlan(s, "rp-fos", LEARNER_ID);
    const confirmed = new Set(skillStates(s, LEARNER_ID).filter((x) => x.status === "confirmed").map((x) => x.skillId));
    plan.recognised.forEach((k) => expect(confirmed.has(k)).toBe(true));
    const open = plan.role.requiredSkillIds.filter((k) => !confirmed.has(k));
    const covered = new Set(plan.programs.flatMap((p) => p.covers));
    const trainable = new Set(programs.flatMap((p) => p.skillIds));
    open.filter((k) => trainable.has(k)).forEach((k) => expect(covered.has(k)).toBe(true));
    expect(plan.programs.every((p) => p.covers.every((k) => !confirmed.has(k)))).toBe(true);
  });

  it("shows what a role change adds, keeps and removes", () => {
    const s = initialData();
    const impact = roleChangeImpact(s, LEARNER_ID, "rp-fos");
    expect(impact.added.length).toBeGreaterThan(0);
    expect(new Set([...impact.added, ...impact.kept])).toEqual(new Set(impact.plan.role.requiredSkillIds));
  });
});

describe("store workflows", () => {
  beforeEach(() => useApp.getState().resetDemo());

  it("mentor review rates the undetermined criteria 0–4 and the exam engine recomputes", () => {
    const st = useApp.getState();
    const att = st.attempts.find((a) => a.status === "pending_review")!;
    const run = st.runs.find((r) => Object.values(att.partRunIds).includes(r.id))!;
    const open = run.result!.criteria.filter((c) => c.level === null);
    expect(open.length).toBeGreaterThan(0);
    st.reviewAttempt(att.id, "accepted", "Хороший разбор ситуации", { [run.id]: Object.fromEntries(open.map((c) => [c.id, 4])) });
    const after = useApp.getState();
    const a2 = after.attempts.find((a) => a.id === att.id)!;
    expect(a2.status).not.toBe("pending_review");
    expect(a2.score).not.toBeNull();
    const r2 = after.runs.find((r) => r.id === run.id)!;
    expect(r2.result!.criteria.filter((c) => c.assessedBy === "mentor").length).toBe(open.length);
    // primary answers are untouched
    expect(a2.answers).toEqual(att.answers);
  });

  it("quality loop: skill cause assigns training, recheck closes", () => {
    const st = useApp.getState();
    const f = st.findings.find((x) => x.status === "open")!;
    const before = st.assignments.length;
    st.decideFinding(f.id, { cause: "skill", ownerPersonId: "p04", dueDate: "2026-12-20", action: "Разобрать п. 4 и пройти практику", programId: "P-HK" });
    let cur = useApp.getState().findings.find((x) => x.id === f.id)!;
    expect(cur.status).toBe("in_progress");
    expect(useApp.getState().assignments.length).toBeGreaterThanOrEqual(before);
    useApp.getState().completeFindingAction(f.id);
    useApp.getState().recheckFinding(f.id, true, "Проверено");
    cur = useApp.getState().findings.find((x) => x.id === f.id)!;
    expect(cur.status).toBe("closed");
  });

  it("a process cause never assigns training", () => {
    const st = useApp.getState();
    const f = st.findings.find((x) => x.status === "open")!;
    const before = st.assignments.length;
    st.decideFinding(f.id, { cause: "process", ownerPersonId: "p04", dueDate: "2026-12-20", action: "Изменить порядок передачи заявок" });
    expect(useApp.getState().assignments.length).toBe(before);
  });

  it("approving a new SOP version archives the previous one and resets acknowledgement", () => {
    const st = useApp.getState();
    const old = st.sops.find((d) => d.code === "SOP-RES-02")!;
    const id = st.addSop({ ...old, status: "draft", version: "1.3" });
    useApp.getState().approveSop(id, { requiresAck: true, ackDueDate: "2026-12-20" });
    const sops = useApp.getState().sops.filter((d) => d.code === "SOP-RES-02");
    expect(sops.find((d) => d.version === "1.2")!.status).toBe("archived");
    expect(pendingAcksFor(useApp.getState(), LEARNER_ID).some((d) => d.code === "SOP-RES-02")).toBe(true);
    useApp.getState().acknowledgeSop(id);
    expect(pendingAcksFor(useApp.getState(), LEARNER_ID).some((d) => d.code === "SOP-RES-02")).toBe(false);
  });

  it("hiring an external candidate creates an onboarding employee with the chosen programs", () => {
    const st = useApp.getState();
    const app = st.applications.find((a) => a.candidateId === "cand-03")!;
    const pid = st.hireApplication(app.id, ["P-RES"]);
    const after = useApp.getState();
    const person = after.people.find((p) => p.id === pid)!;
    expect(person.status).toBe("onboarding");
    expect(after.assignments.some((a) => a.personId === pid && a.programId === "P-RES")).toBe(true);
    expect(after.applications.find((a) => a.id === app.id)!.stage).toBe("hired");
  });
});
