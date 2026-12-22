import { create } from "zustand";
import { persist } from "zustand/middleware";
import { Link } from "react-router";
import { LEARNER_ID } from "@/data/org";
import { lessons } from "@/data/lessons";
import { dayResult } from "@/engine/day";
import { prepFacts, readySteps } from "@/engine/prep";
import { activitySummary } from "@/engine/rating";
import type { VacancyCard } from "@/engine/talent";
import { useCv } from "@/features/cv/cvStore";
import { useDay } from "@/features/day/dayStore";
import { useDiscovery } from "@/features/discover/discoveryStore";
import { useDocs } from "@/features/documents/docsStore";
import { useRhythm } from "@/features/rhythm/rhythmStore";
import { useApp } from "@/store/store";
import { profOfVacancy } from "@/engine/jobMatch";
import { ArrowRight, Check, GraduationCap, MessageCircle, PlayCircle, type AppIcon } from "@/ui/icons";
import { cx } from "@/ui/primitives";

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

/** Пройденное в Guestra: одна правда для отклика, полоски готовности и вакансии. */
export function usePrep() {
  const s = useApp();
  const day = useDay();
  const docs = useDocs((x) => x.granted);
  const cv = useCv((x) => x.cv);
  const portrait = useDiscovery((x) => !!x.done.spark);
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
  return { facts, steps: readySteps({ portrait, cv: !!cv, day: !!day.doneAt, docs: docs.length > 0, interview }), day: !!day.doneAt, interview, learned: new Set(h.filter((x) => x.category === "lesson").map((x) => x.id.replace("xp-l-", ""))) };
}

/** Чем закрыть нехватку для этой вакансии: пробный день для стойки, иначе первый непройденный урок. */
export function useNextStudy() {
  const { day, learned } = usePrep();
  return (c: VacancyCard): { title: string; meta: string; to: string } | null => {
    const prof = profOfVacancy(c.vacancy);
    if (!day && (prof === "fo" || prof === "concierge" || prof === "reservations")) return { title: "Пробный день во фронт-офисе", meta: "15 минут", to: "/day/fo" };
    const ids = [...c.req.programs.flatMap((p) => p.lessonIds), "L06", "L07"];
    const l = ids.map((id) => lessons.find((x) => x.id === id)).find((x) => x && !learned.has(x.id));
    return l ? { title: `Урок «${l.title}»`, meta: "", to: `/learning/lesson/${l.id}` } : null;
  };
}

/** Одна строка вместо кучи карточек: что готово и один следующий шаг. */
export function Readiness({ className }: { className?: string }) {
  const { steps } = usePrep();
  const next = steps.find((x) => !x.done);
  const n = steps.filter((x) => x.done).length;
  return (
    <section aria-labelledby="ready-t" className={cx("rounded-[28px] bg-brand-900 p-5 text-on-brand sm:p-6", className)}>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
        <div className="min-w-0 flex-1 basis-[260px]">
          <h2 id="ready-t" className="font-display text-[22px] leading-tight font-bold tracking-tight">{next ? "Готовность к отклику" : "Всё готово, можно откликаться"}</h2>
          <div className="mt-3 flex items-center gap-1.5 sm:hidden" role="img" aria-label={`Готово ${n} из ${steps.length}`}>
            {steps.map((x) => <span key={x.id} className={cx("h-2 flex-1 rounded-full", x.done ? "bg-accent" : "bg-current opacity-20")} />)}
            <span className="ml-1.5 text-[14px] font-semibold tabular-nums">{n} из {steps.length}</span>
          </div>
          <ul className="mt-3 hidden flex-wrap gap-x-4 gap-y-2 sm:flex" aria-label={`Готово ${n} из ${steps.length}`}>
            {steps.map((x) => (
              <li key={x.id}>
                <Link to={x.to} className={cx("inline-flex min-h-8 items-center gap-2 text-[14.5px] font-semibold", x.done ? "" : "opacity-70 hover:opacity-100")}>
                  <span className={cx("grid size-5 place-items-center rounded-full", x.done ? "anim-pop bg-accent text-accent-ink" : "border-2 border-current opacity-60")}>{x.done && <Check className="size-3" weight="bold" aria-hidden />}</span>
                  {x.label}<span className="sr-only">{x.done ? ": готово" : ": ещё нет"}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
        {next && (
          <Link to={next.to} className="group inline-flex min-h-13 w-full items-center justify-between gap-3 rounded-full bg-accent px-5 py-3 text-[15.5px] leading-snug font-bold text-accent-ink transition-transform active:scale-[0.98] sm:w-auto sm:max-w-[340px]">
            {next.cta} <ArrowRight className="size-5 shrink-0 transition-transform group-hover:translate-x-0.5" aria-hidden />
          </Link>
        )}
      </div>
    </section>
  );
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
