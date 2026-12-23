import { lower } from "@/i18n/runtime";
import { useEffect, useRef } from "react";
import { useNavigate } from "react-router";
import { useApp } from "@/store/store";
import { LEARNER_ID } from "@/data/org";
import { usePath } from "@/features/path/pathStore";
import { roleById, type SphereId } from "@/data/paths";
import { caseById } from "@/data/cases";
import { pathView, roleVacancies } from "@/engine/path";
import { pickCase, solvedSpheres } from "@/engine/today";
import { dayKey, DAY_MS, streakOf } from "@/engine/rhythm";
import { dueNudges, isQuiet, type Nudge } from "@/engine/nudges";
import { AWAY_DAYS, useRhythm } from "./rhythmStore";
import { taskTitle } from "@/features/path/taskTitle";

/** Spheres of the active paths, in order. */
export const activeSpheres = (): SphereId[] => [...new Set(usePath.getState().active.map((id) => roleById[id].sphere))];

/** Today's case without writing anything — safe during render. */
export function computeToday(now = Date.now()) {
  const r = useRhythm.getState();
  const day = dayKey(now);
  if (r.today?.day === day && caseById[r.today.caseId]) return r.today;
  const pick = pickCase(activeSpheres(), r.cases, now);
  return pick ? { day, caseId: pick.c.id, repeat: pick.repeat } : undefined;
}

/** Today's case: picked once a day and kept, so the card, the reminder and the page agree. Call from effects. */
export function ensureToday(now = Date.now()) {
  const r = useRhythm.getState();
  const today = computeToday(now);
  if (today !== r.today) r.setToday(today);
  return today;
}

/** The path line for reminders: the next task of the first active path. */
function pathNext(): string | undefined {
  const p = usePath.getState();
  const id = p.active[0];
  if (!id) return undefined;
  const v = pathView(id, useApp.getState(), p.marks, { caseSpheres: solvedSpheres(useRhythm.getState().cases) });
  return v.next ? taskTitle(v.next.task) : undefined;
}

/** Personal events: a path step closed, a new vacancy on the path's direction. Not capped, they are about the person. */
function personalNudges(now: number): Nudge[] {
  const r = useRhythm.getState();
  const p = usePath.getState();
  const s = useApp.getState();
  const out: Nudge[] = [];
  const steps = { ...r.steps };
  const extra = { caseSpheres: solvedSpheres(r.cases) };
  for (const id of p.active) {
    const v = pathView(id, s, p.marks, extra);
    const before = r.steps[id];
    if (before !== undefined && v.stepsDone > before) {
      const next = v.steps[v.stepsDone];
      out.push({
        id: `step:${id}:${v.stepsDone}`,
        kind: "step",
        personal: true,
        title: v.reachedB ? `Первый этап пути «${v.role.title}» пройден` : `Шаг ${v.stepsDone} закрыт. Дальше — ${lower(next.step.title)}`,
        to: "/path/role",
        at: now,
      });
    }
    steps[id] = v.stepsDone;
  }
  const open = s.vacancies.filter((v) => v.status === "open");
  if (!r.seenVacancies) r.patch({ seenVacancies: open.map((v) => v.id) });
  else {
    const seen = new Set(r.seenVacancies);
    const fresh = open.filter((v) => !seen.has(v.id));
    for (const v of fresh) {
      const role = p.active.map((id) => roleById[id]).find((ro) => roleVacancies(ro, [v]).length);
      if (role) out.push({ id: `vac:${v.id}`, kind: "vacancy", personal: true, title: `Новая вакансия по пути «${role.title}»: ${v.title}`, to: `/talent/vacancy/${v.id}`, at: now });
    }
    if (fresh.length) r.patch({ seenVacancies: [...r.seenVacancies, ...fresh.map((v) => v.id)] });
  }
  r.patch({ steps });
  return out;
}

export function tick(now = Date.now(), notify?: (n: Nudge) => void) {
  if (useApp.getState().role !== "learner") return;
  const today = ensureToday(now);
  const r = useRhythm.getState();
  const personal = personalNudges(now);
  const due = dueNudges({
    now,
    log: r.log,
    goal: r.goal,
    settings: r.reminders,
    sessions: r.sessions,
    inbox: r.inbox,
    startedAt: r.startedAt ?? now,
    caseTitle: today ? caseById[today.caseId].title : undefined,
    caseSolvedToday: !!today && !!r.cases[today.caseId] && dayKey(r.cases[today.caseId].repeatedAt ?? r.cases[today.caseId].at) === today.day,
    pathNext: pathNext(),
  });
  const items = [...personal, ...due];
  if (!items.length) return;
  useRhythm.getState().push(items);
  if (notify && !isQuiet(now)) items.forEach(notify);
}

/** Write meaningful actions from the shared store and the path into the rhythm log. Business logic is untouched. */
let journalOn = false;
function startJournal() {
  if (journalOn) return;
  journalOn = true;
  useApp.subscribe((s, prev) => {
    if (prev.events.length && s.events.length > prev.events.length && s.events[prev.events.length - 1]?.id === prev.events.at(-1)?.id) {
      for (const e of s.events.slice(prev.events.length)) {
        if (e.actor !== LEARNER_ID) continue;
        if (e.type === "lesson.completed") useRhythm.getState().log1("lesson", e.objectId);
        else if (e.type === "simulation.finished") useRhythm.getState().log1("simulation", e.objectId);
        else if (e.type === "exam.submitted") useRhythm.getState().log1("exam", e.objectId);
      }
    }
    if (s.profile !== prev.profile && s.role === "learner" && prev.events.length) useRhythm.getState().log1("passport", "profile");
  });
  usePath.subscribe((p, prev) => {
    for (const id of Object.keys(p.marks)) if (!prev.marks[id]) useRhythm.getState().log1("task", id, Date.parse(p.marks[id].at) || Date.now());
  });
}

/** Mounted once inside the app shell: starts the journal, notices a long absence, checks reminders every minute. */
export function RhythmRunner() {
  const nav = useNavigate();
  const navRef = useRef(nav);
  navRef.current = nav;
  useEffect(() => {
    startJournal();
    const now = Date.now();
    const r = useRhythm.getState();
    const account = usePath.getState().account;
    if (!r.startedAt) r.patch({ startedAt: account?.at ? Math.min(Date.parse(account.at) || now, now) : now });
    if (r.lastSeen && now - r.lastSeen >= AWAY_DAYS * DAY_MS && (r.log.length || usePath.getState().active.length)) r.patch({ away: { from: r.lastSeen, at: now } });
    r.patch({ lastSeen: now });

    const notify = (n: Nudge) => {
      const st = useRhythm.getState().reminders;
      if (!st?.system || typeof Notification === "undefined" || Notification.permission !== "granted") return;
      try {
        const sys = new Notification("Guestra", { body: n.title, tag: n.id, icon: "/favicon.svg" });
        sys.onclick = () => {
          window.focus();
          useRhythm.getState().read(n.id);
          navRef.current(n.to);
        };
      } catch {
        /* some browsers only allow notifications from a service worker */
      }
    };
    // Reminders are checked in a background tab too — that is when a notification is useful. Presence counts only when visible.
    const run = () => {
      tick(Date.now(), notify);
      if (!document.hidden) useRhythm.getState().patch({ lastSeen: Date.now() });
    };
    run();
    const t = setInterval(run, 60_000);
    document.addEventListener("visibilitychange", run);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", run);
    };
  }, []);
  return null;
}

/** Streak for screens. */
export const useStreakNow = () => {
  const r = useRhythm();
  return streakOf(r.log, r.goal, Date.now(), r.sessions);
};
