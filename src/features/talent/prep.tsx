import { create } from "zustand";
import { persist } from "zustand/middleware";
import { Link } from "react-router";
import { LEARNER_ID } from "@/data/org";
import { lessons } from "@/data/lessons";
import { dayResult } from "@/engine/day";
import { prepFacts } from "@/engine/prep";
import { activitySummary } from "@/engine/rating";
import type { VacancyCard } from "@/engine/talent";
import { useDay } from "@/features/day/dayStore";
import { useRhythm } from "@/features/rhythm/rhythmStore";
import { useApp } from "@/store/store";
import { profOfVacancy } from "@/engine/jobMatch";
import { GraduationCap, MessageCircle, PlayCircle, type AppIcon } from "@/ui/icons";

/** Ответы репетиции: черновики для себя, работодатель их не видит. */
interface RehearseState { answers: Record<string, string>; doneAt?: string; put: (k: string, v: string) => void; finish: () => void }
export const useRehearse = create<RehearseState>()(
  persist(
    (set) => ({
      answers: {},
      put: (k, v) => set((s) => ({ answers: { ...s.answers, [k]: v } })),
      finish: () => { set({ doneAt: new Date().toISOString() }); useRhythm.getState().log1("simulation", "rehearse"); },
    }),
    { name: "guestra-rehearse", version: 1 },
  ),
);

/** Пройденное в Guestra: одна правда для отклика и вакансии. */
export function usePrep() {
  const s = useApp();
  const day = useDay();
  const cases = useRhythm((x) => Object.keys(x.cases).length);
  const interview = useRehearse((x) => !!x.doneAt);
  const h = activitySummary(s, LEARNER_ID).history;
  const r = dayResult(day.first, day.final);
  const facts = prepFacts({
    day: !!day.doneAt,
    dayFirst: r.first,
    dayTasks: r.tasks,
    lessons: h.filter((x) => x.category === "lesson").length,
    practices: h.filter((x) => x.category === "simulation").length,
    exams: h.filter((x) => x.category === "exam").map((x) => x.title),
    cases,
  });
  return { facts, day: !!day.doneAt, interview, learned: new Set(h.filter((x) => x.category === "lesson").map((x) => x.id.replace("xp-l-", ""))) };
}

/** Чем закрыть нехватку для этой вакансии: пробный день для стойки, иначе первый непройденный урок. */
export function useNextStudy() {
  const { day, learned } = usePrep();
  return (c: VacancyCard): { title: string; meta: string; to: string } | null => {
    const prof = profOfVacancy(c.vacancy);
    if (!day && (prof === "fo" || prof === "concierge" || prof === "reservations")) return { title: "Пробный день во фронт-офисе", meta: "20 минут", to: "/day/fo" };
    const ids = [...c.req.programs.flatMap((p) => p.lessonIds), "L06", "L07"];
    const l = ids.map((id) => lessons.find((x) => x.id === id)).find((x) => x && !learned.has(x.id));
    return l ? { title: `Урок «${l.title}»`, meta: "", to: `/learning/lesson/${l.id}` } : null;
  };
}

/** На странице вакансии: подготовься и приходи с этим на отклик. */
export function PrepFor({ c }: { c: VacancyCard }) {
  const study = useNextStudy()(c);
  const { interview } = usePrep();
  const items: [AppIcon, string, string, string][] = [
    ...(study ? [[study.to.startsWith("/day") ? PlayCircle : GraduationCap, study.title, study.meta || "Войдёт в подготовку, которую увидит компания", study.to] as [AppIcon, string, string, string]] : []),
    [MessageCircle, interview ? "Отрепетировать интервью ещё раз" : "Отрепетировать интервью", "Три вопроса под эту вакансию", `/talent/rehearse?vacancy=${c.vacancy.id}`],
  ];
  return (
    <section aria-labelledby="prep-t">
      <h2 id="prep-t" className="text-[19px] font-bold text-ink">Подготовься к этой вакансии</h2>
      <ul className="mt-3 grid gap-2.5 sm:grid-cols-2">
        {items.map(([I, t, sub, to]) => (
          <li key={to}>
            <Link to={to} className="group flex h-full items-center gap-3.5 rounded-[22px] bg-accent-soft p-4 transition-transform active:scale-[0.985]">
              <span className="grid size-11 shrink-0 place-items-center rounded-full bg-accent text-accent-ink"><I className="size-5" aria-hidden /></span>
              <span className="min-w-0"><span className="block text-[16px] leading-snug font-bold">{t}</span><span className="block text-[14px] text-ink-muted">{sub}</span></span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
