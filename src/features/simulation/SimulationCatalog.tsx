import { Link } from "react-router";
import { ArrowRight, Clock } from "lucide-react";
import { useApp } from "@/store/store";
import { LEARNER_ID } from "@/data/org";
import { simulations } from "@/data/programs";
import { finishedRuns } from "@/engine/derive";
import { formatScore } from "@/engine/rubric";
import type { Simulation } from "@/domain/types";
import { PageHeader, cx } from "@/ui/primitives";

export const PHOTO: Record<string, string> = {
  S01: "/assets/articles/03-guest-complaint.webp",
  S02: "/assets/photos/crm-desk.webp",
  S03: "/assets/articles/01-restaurant-readiness.webp",
  S04: "/assets/articles/04-room-inspection.webp",
  S05: "/assets/articles/02-reservation-change.webp",
  S06: "/assets/articles/05-shift-handover.webp",
  S07: "/assets/photos/front-desk-talk.webp",
};

/** Practice: one card per situation — photo, what happens, how long, last result. */
export function SimulationCatalog() {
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
      <PageHeader title="Практика" description="Реальные ситуации смены. Ошибаться здесь можно." />

      <Link to={`/simulation/${hero.id}`} className="group relative mb-8 block overflow-hidden rounded-[24px] bg-ink">
        <img src={PHOTO[hero.id]} alt="" className="absolute inset-0 size-full object-cover opacity-60 transition-transform duration-700 group-hover:scale-[1.03]" />
        <div className="relative flex min-h-[300px] flex-col justify-end gap-2 p-6 text-white md:min-h-[340px] md:p-9">
          <p className="text-[13px] font-semibold text-white/80">
            {hero.mechanicLabel} · {hero.minutes} мин
          </p>
          <h2 className="max-w-[22ch] text-[28px] font-extrabold leading-tight tracking-tight md:text-[38px]">{hero.title}</h2>
          <p className="max-w-[56ch] text-[15.5px] text-white/90">{hero.situation}</p>
          <span className="mt-3 inline-flex w-fit items-center gap-2 rounded-[12px] bg-white px-5 py-3 text-[15px] font-bold text-ink">
            Начать
            <ArrowRight className="size-4" aria-hidden />
          </span>
          {result(hero) && <span className="text-[13px] text-white/75">{result(hero)}</span>}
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
                  <span className="absolute left-3 top-3 rounded-full bg-surface/92 px-2.5 py-0.5 text-[11.5px] font-semibold text-ink backdrop-blur-sm">{sim.mechanicLabel}</span>
                </span>
                <span className="flex flex-1 flex-col p-5">
                  <span className="text-[17px] font-bold leading-snug text-ink">{sim.title}</span>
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
