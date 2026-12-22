import { Link, Navigate } from "react-router";
import { useJourney, STEP_PHOTO } from "@/features/discover/JourneyCard";
import { usePath } from "./pathStore";
import { PathCard } from "./PathCard";
import { cx } from "@/ui/primitives";
import { ArrowRight, Check, ChevronRight } from "@/ui/icons";

/** «Путь»: пять шагов до работы сверху вниз. Текущий раскрыт, остальные тоже открыты: шаги можно проходить в любом порядке. */
export function RoutePage() {
  const { steps, next } = useJourney();
  const hasAccount = usePath((s) => !!s.account);
  if (!hasAccount) return <Navigate to="/start" replace />;
  return (
    <div className="mx-auto w-full max-w-[760px]">
      <h1 className="font-display text-[34px] leading-[1.05] font-bold tracking-tight sm:text-[44px]">{next ? "Твой путь к работе" : "Путь пройден"}</h1>
      <ol className="mt-6" aria-label="Шаги пути">
        {steps.map((s, i) => {
          const now = s.id === next?.id;
          return (
            <li key={s.id} aria-current={now ? "step" : undefined} className="relative flex gap-3 pb-3 sm:gap-5">
              {i < steps.length - 1 && <span aria-hidden className={cx("absolute top-5 bottom-[-20px] left-[17px] w-0.5 sm:left-[19px]", s.done ? "bg-ink" : "bg-line-strong")} />}
              <span className={cx("relative mt-[18px] grid size-9 shrink-0 place-items-center rounded-full text-[15px] font-bold tabular-nums ring-4 ring-canvas sm:size-10", s.done ? "bg-ink text-canvas" : now ? "bg-accent text-accent-ink" : "bg-surface-muted text-ink-muted")}>
                {s.done ? <Check className="size-4.5" weight="bold" aria-label="Готово" /> : i + 1}
              </span>
              {now ? (
                <Link to={s.to} className="group min-w-0 flex-1 overflow-hidden rounded-[28px] bg-surface shadow-card">
                  <span className="block h-44 overflow-hidden bg-video-bg sm:h-60"><img src={STEP_PHOTO[s.id]} alt="" className="anim-photo-in size-full object-cover transition-transform duration-700 group-hover:scale-[1.03]" /></span>
                  <span className="block p-5 sm:p-6">
                    <span className="block font-display text-[26px] leading-[1.08] font-bold tracking-tight text-balance sm:text-[32px]">{s.title}</span>
                    <span className="mt-1.5 block text-[16px] leading-snug text-ink-muted">{s.text}</span>
                    <span className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2">
                      <span className="inline-flex h-13 items-center gap-2 rounded-full bg-brand-900 px-6 text-[16px] font-semibold text-on-brand">{s.cta} <ArrowRight className="size-4.5 transition-transform group-hover:translate-x-0.5" aria-hidden /></span>
                      <span className="text-[15px] text-ink-muted">{[s.time, s.optional && "по желанию"].filter(Boolean).join(", ")}</span>
                    </span>
                  </span>
                </Link>
              ) : (
                <Link to={s.to} className="flex min-h-[72px] min-w-0 flex-1 items-center gap-3 rounded-[24px] px-4 py-3 transition-colors hover:bg-surface sm:px-5">
                  <span className="min-w-0 flex-1">
                    <span className="block text-[18px] leading-snug font-bold">{s.title}</span>
                    <span className="block text-[15px] text-ink-muted">{s.done ? "Готово" : [s.time, s.optional && "по желанию"].filter(Boolean).join(", ") || s.text}</span>
                  </span>
                  <ChevronRight className="size-5 shrink-0 text-ink-subtle" aria-hidden />
                </Link>
              )}
            </li>
          );
        })}
      </ol>
      <section aria-labelledby="goal-t" className="mt-8">
        <h2 id="goal-t" className="mb-3 font-display text-[22px] font-bold tracking-tight">Твоя цель</h2>
        <PathCard />
      </section>
    </div>
  );
}
