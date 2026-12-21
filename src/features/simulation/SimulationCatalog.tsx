import { Link } from "react-router";
import { ArrowRight, Clock } from "@/ui/icons";
import { useApp } from "@/store/store";
import { LEARNER_ID } from "@/data/org";
import { simulations } from "@/data/programs";
import { finishedRuns } from "@/engine/derive";
import { formatScore } from "@/engine/rubric";
import type { Simulation } from "@/domain/types";
import { PageHeader, cx } from "@/ui/primitives";
import { LearningNav } from "../learning/LearningNav";

export const PHOTO: Record<string, string> = {
  S01: "/assets/articles/03-guest-complaint.webp",
  S02: "/assets/photos/crm-desk.webp",
  S03: "/assets/articles/01-restaurant-readiness.webp",
  S04: "/assets/articles/04-room-inspection.webp",
  S05: "/assets/articles/02-reservation-change.webp",
  S06: "/assets/articles/05-shift-handover.webp",
  S07: "/assets/photos/restaurant-welcome.webp",
};

/** Practice: one card per situation — photo, what happens, how long, last result. */
export function SimulationCatalog({ embedded = false }: { embedded?: boolean } = {}) {
  const s = useApp();
  const isLearner = s.role === "learner";
  const last = (id: string) => finishedRuns(s, LEARNER_ID, id).pop();
  const [hero, ...rest] = simulations;

  const result = (sim: Simulation) => {
    const r = isLearner ? last(sim.id) : undefined;
    if (!r) return isLearner ? "Не начато" : null;
    if (r.result?.critical.length) return "Есть критическая ошибка";
    if (r.result?.score === null) return "На проверке";
    return `Последняя попытка: ${formatScore(r.result?.score)}`;
  };

  return (
    <div className="animate-in">
      {!embedded && <PageHeader title="Практика" description="Реальные ситуации смены. Ошибаться здесь можно." />}
      {isLearner && !embedded && <LearningNav selected="practice" />}
      {embedded && <p className="mb-4 text-[14px] text-ink-muted">Реальные ситуации смены. Ошибаться здесь можно.</p>}

      <Link to={`/simulation/${hero.id}`} className="group relative mb-8 block min-h-[420px] overflow-hidden rounded-[32px] bg-video-bg md:min-h-[460px]">
        <img src={PHOTO[hero.id]} alt="" className="absolute inset-0 size-full object-cover transition-transform duration-700 group-hover:scale-[1.03]" />
        <div className="glass absolute inset-x-3 bottom-3 flex flex-col gap-1.5 rounded-[26px] p-5 text-ink md:inset-x-auto md:left-4 md:bottom-4 md:max-w-[560px] md:p-6">
          <p className="text-[13px] font-semibold text-ink-subtle">
            {hero.mechanicLabel} · {hero.minutes} мин
          </p>
          <h2 className="font-display text-[26px] font-bold leading-tight tracking-tight md:text-[34px]">{hero.title}</h2>
          <p className="line-clamp-3 text-[14.5px] text-ink-muted">{hero.situation}</p>
          <span className="mt-3 flex flex-wrap items-center gap-3">
            <span className="inline-flex h-12 items-center gap-2 rounded-full bg-brand-900 px-6 text-[15px] font-semibold text-on-brand">
              Начать
              <ArrowRight className="size-4" aria-hidden />
            </span>
            {result(hero) && <span className="text-[13px] text-ink-subtle">{result(hero)}</span>}
          </span>
        </div>
      </Link>

      <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {rest.map((sim) => {
          const r = result(sim);
          return (
            <li key={sim.id}>
              <Link to={`/simulation/${sim.id}`} className="card-interactive group flex h-full flex-col overflow-hidden">
                <span className="relative block aspect-[16/9] overflow-hidden bg-surface-muted">
                  <img src={PHOTO[sim.id]} alt="" className="size-full object-cover transition-transform duration-700 group-hover:scale-[1.04]" />
                  <span className="glass absolute left-3 top-3 rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold text-ink">{sim.mechanicLabel}</span>
                </span>
                <span className="flex flex-1 flex-col p-5">
                  <span className="font-display text-[18px] font-bold leading-snug tracking-tight text-ink">{sim.title}</span>
                  <span className="mt-1.5 line-clamp-2 text-[13.5px] leading-relaxed text-ink-muted">{sim.situation}</span>
                  <span className="mt-auto flex items-center justify-between gap-3 pt-4 text-[12.5px]">
                    <span className="inline-flex items-center gap-1 text-ink-subtle">
                      <Clock className="size-3.5" aria-hidden />
                      {sim.minutes} мин
                    </span>
                    {r && <span className={cx("font-semibold", r === "Не начато" ? "text-ink-subtle" : "text-ink")}>{r}</span>}
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
