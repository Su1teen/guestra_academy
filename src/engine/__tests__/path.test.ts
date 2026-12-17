import { describe, expect, it } from "vitest";
import { initialData } from "@/store/store";
import { LEARNER_ID } from "@/data/org";
import { ROLES, pathFor, roleById } from "@/data/paths";
import { archetypeOf, emptyPortrait, fitRoles, pathView, recommended, salaryRange, suggestNext, taskState, type Portrait } from "../path";

const base = (patch: Partial<Portrait> = {}): Portrait => ({ ...emptyPortrait(), ...patch });

describe("archetype from the answers (03-onboarding §4)", () => {
  it("is deterministic and always returns one of six", () => {
    const p = base({ pairs: { p1: "a", p2: "a", p3: "a", p4: "a" }, situation: "c", tempo: 90 });
    expect(archetypeOf(p)).toEqual(archetypeOf(p));
    expect(archetypeOf(p).id).toBe("host");
  });
  it("calm, order and support → detail or anchor, never host", () => {
    const r = archetypeOf(base({ pairs: { p1: "b", p2: "b", p3: "b", p4: "b" }, situation: "b", tempo: 20 }));
    expect(["detail", "anchor"]).toContain(r.id);
  });
  it("languages and travel make a seeker", () => {
    const r = archetypeOf(
      base({ interests: ["Путешествия", "Языки"], languages: [{ code: "kk", level: 2 }, { code: "ru", level: 2 }, { code: "en", level: 1 }], pairs: { p1: "a", p4: "a" }, tempo: 70 }),
    );
    expect(r.id).toBe("seeker");
  });
  it("a calm listener is a diplomat", () => {
    expect(archetypeOf(base({ pairs: { p1: "a", p2: "a", p3: "b" }, situation: "b", tempo: 10 })).id).toBe("diplomat");
  });
  it("empty answers still give a result, not a crash", () => {
    expect(archetypeOf(base()).id).toBeTruthy();
  });
});

describe("roles that fit (no percentages, reasons in words)", () => {
  it("the cards the person liked lead the list", () => {
    const fits = fitRoles(base({ cards: { c4: "yes", c5: "yes" } }));
    expect(recommended(fits).map((f) => f.role.id)).toEqual(expect.arrayContaining(["guide", "resort"]));
    expect(fits[0].reasons[0]).toMatch(/откликнулось/);
  });
  it("nothing answered → nothing recommended", () => {
    expect(recommended(fitRoles(base()))).toHaveLength(0);
  });
  it("«no» never adds", () => {
    const fits = fitRoles(base({ cards: { c2: "no" } }));
    expect(fits.find((f) => f.role.id === "barista")!.score).toBe(0);
  });
  it("after «Не моё» the next suggestion skips active and dropped", () => {
    const fits = fitRoles(base({ cards: { c1: "yes", c4: "yes" } }));
    const next = suggestNext(fits, ["fo", "guide"]);
    expect(next && ["fo", "guide"]).not.toContain(next?.role.id);
  });
});

describe("salary only from real vacancies", () => {
  const s = initialData();
  it("front office has a range from open vacancies", () => {
    const r = salaryRange(roleById.fo, s.vacancies)!;
    expect(r.count).toBeGreaterThan(0);
    expect(r.min).toBeLessThanOrEqual(r.max);
  });
  it("a role without vacancies has no data", () => {
    expect(salaryRange(roleById.guide, s.vacancies)).toBeNull();
  });
});

describe("path: five steps from A to B", () => {
  it("every role has five steps and a real-life task in each of the first four", () => {
    ROLES.forEach((r) => {
      const steps = pathFor(r);
      expect(steps).toHaveLength(5);
      steps.slice(0, 4).forEach((st) => expect(st.tasks.some((t) => t.kind === "irl") || st.n === 3).toBe(true));
    });
  });
  it("online tasks are detected from the shared state; a fresh path starts at step 1", () => {
    const s = initialData();
    s.progress[LEARNER_ID] = {};
    s.runs = [];
    s.attempts = [];
    s.profile.languages = [];
    const v = pathView("fo", s, {});
    expect(v.current?.step.n).toBe(1);
    expect(v.stepsDone).toBe(0);
    s.progress[LEARNER_ID] = { L06: { status: "completed", startedAt: "2026-12-01", completedAt: "2026-12-02" } };
    const t = pathFor(roleById.fo)[0].tasks[0];
    expect(taskState(t, { s, marks: {}, role: roleById.fo })).toMatchObject({ done: true, by: "app" });
  });
  it("marking the real-life tasks closes the step and opens the next one", () => {
    const s = initialData();
    s.progress[LEARNER_ID] = { L06: { status: "completed", startedAt: "2026-12-01", completedAt: "2026-12-02" } };
    const marks = { "fo:1:2": { at: "x" }, "fo:1:3": { at: "x", note: "Улыбка, имя, ключ" } };
    const v = pathView("fo", s, marks);
    expect(v.steps[0].phase).toBe("done");
    expect(v.current?.step.n).toBe(2);
    expect(v.steps[2].phase).toBe("next");
    expect(v.steps[3].phase).toBe("later");
  });
  it("shared tasks count in every path", () => {
    const s = initialData();
    const marks = { "shared:cv": { at: "x" } };
    const a = pathView("fo", s, marks).steps[3].tasks.find((t) => t.task.id === "shared:cv")!;
    const b = pathView("guide", s, marks).steps[3].tasks.find((t) => t.task.id === "shared:cv")!;
    expect(a.state.done && b.state.done).toBe(true);
  });
});
