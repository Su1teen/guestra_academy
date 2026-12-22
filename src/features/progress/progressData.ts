import { useApp, type DataState } from "@/store/store";
import { LEARNER_ID } from "@/data/org";
import { usePath, type PathState } from "@/features/path/pathStore";
import { useRhythm, type RhythmState } from "@/features/rhythm/rhythmStore";
import { useSocial, type SocialState } from "@/features/friends/socialStore";
import { activitySummary } from "@/engine/rating";
import { pathView, type PathView } from "@/engine/path";
import { solvedSpheres } from "@/engine/today";
import { streakOf } from "@/engine/rhythm";
import { rhythmXp, type ProgressInput } from "@/engine/progress";
import { duoStreak } from "@/engine/friends";
import type { RecapInput } from "@/engine/recap";
import { archetypeById, ROLES, pathFor, type PathTask, type RoleId } from "@/data/paths";
import { caseById } from "@/data/cases";
import { peerById } from "@/data/peers";
import { taskTitle } from "@/features/path/taskTitle";

/** Every task of every path by id: to know whether a marked task was «в жизни». */
const TASKS: Record<string, PathTask> = Object.fromEntries(ROLES.flatMap((r) => pathFor(r).flatMap((s) => s.tasks.map((t) => [t.id, t]))));

export interface Snapshot {
  input: ProgressInput;
  xp: { learning: number; rhythm: number; total: number };
  views: PathView[];
  streak: ReturnType<typeof streakOf>;
  /** Настоящие дела: уроки, практика, экзамены, кейсы, задания в жизни. Каждое — окно в «Моём отеле». */
  deeds: number;
  duo?: { peerId: string; current: number; best: number; me: number; friend: number };
}

/** One read of all stores. Pure given the states and `now`. */
export function snapshot(s: DataState, p: PathState, r: RhythmState, so: SocialState, now: number): Snapshot {
  const extra = { caseSpheres: solvedSpheres(r.cases) };
  const views = p.active.map((id: RoleId) => pathView(id, s, p.marks, extra));
  const streak = streakOf(r.log, r.goal, now, r.sessions);
  const activity = activitySummary(s, LEARNER_ID);
  const learning = activity.xp;
  const tasksDone = views.reduce((n, v) => n + v.steps.reduce((m, st) => m + st.doneCount, 0), 0);
  const irlDone = Object.keys(p.marks).filter((id) => TASKS[id]?.kind === "irl").length;
  const practiceDone = s.runs.filter((x) => x.personId === LEARNER_ID && x.finishedAt).length;
  const peer = so.duo ? peerById[so.duo.peerId] : undefined;
  const d = peer && so.duo ? duoStreak(streak.history, peer, so.duo.since, now, r.goal) : undefined;
  const input: ProgressInput = {
    learningXp: learning,
    casesSolved: Object.keys(r.cases).length,
    tasksDone,
    irlDone,
    stepsDone: Math.max(0, ...views.map((v) => v.stepsDone)),
    closedWeeks: streak.closedTotal,
    bestStreak: streak.best,
    practiceDone,
    duoWeeks: d?.best ?? 0,
    friends: so.friends.length,
  };
  const rx = rhythmXp(input);
  const last = d?.rows.at(-1);
  return {
    input,
    xp: { learning, rhythm: rx, total: learning + rx },
    views,
    streak,
    deeds: activity.history.length + input.casesSolved + irlDone + new Set(r.log.filter((a) => a.ref === "day-fo" || a.ref === "rehearse").map((a) => a.ref)).size,
    duo: d && so.duo ? { peerId: so.duo.peerId, current: d.current, best: d.best, me: last?.me ?? 0, friend: last?.friend ?? 0 } : undefined,
  };
}

export function useSnapshot(now = Date.now()) {
  const s = useApp();
  const p = usePath();
  const r = useRhythm();
  const so = useSocial();
  return snapshot(s, p, r, so, now);
}

/** Everything a recap may use — only the person's own data. */
export function recapInput(snap: Snapshot, p: PathState, r: RhythmState, so: SocialState): RecapInput {
  const cases = Object.entries(r.cases)
    .filter(([id]) => caseById[id])
    .map(([id, sv]) => ({ id, at: sv.repeatedAt ?? sv.at, skill: caseById[id].skill, best: sv.choice === caseById[id].best }));
  const notes = Object.entries(p.marks)
    .filter(([, m]) => m.note)
    .map(([id, m]) => ({ at: Date.parse(m.at), text: m.note!, task: TASKS[id] ? taskTitle(TASKS[id]) : "" }));
  const v = snap.views[0];
  const steps = v
    ? v.steps
        .filter((st) => st.phase === "done")
        .map((st) => {
          const ats = st.tasks.map((t) => (t.state.at ? Date.parse(t.state.at) : NaN)).filter((x) => !Number.isNaN(x));
          return { title: st.step.title, at: ats.length ? Math.max(...ats) : undefined };
        })
    : [];
  const arch = p.archetype ? archetypeById[p.archetype.id] : undefined;
  const change = [...so.archetypeHistory].reverse().find((h) => h.by === "deeds");
  const peer = snap.duo ? peerById[snap.duo.peerId] : undefined;
  return {
    log: r.log,
    cases,
    notes,
    history: snap.streak.history,
    steps,
    bestStreak: snap.streak.best,
    archetype: arch ? { name: arch.name, changed: change ? { from: archetypeById[change.from].name, to: archetypeById[change.to].name } : undefined } : undefined,
    duo: peer && snap.duo ? { name: peer.name.split(" ")[0], weeks: snap.duo.best } : undefined,
  };
}
