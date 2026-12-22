import { Link } from "react-router";
import { seedApplications } from "@/data/hiring";
import { nextLevel } from "@/engine/discovery";
import { journey, nextStep, type JourneyId } from "@/engine/journey";
import { useApp } from "@/store/store";
import { useCv } from "@/features/cv/cvStore";
import { useDay } from "@/features/day/dayStore";
import { useDocs } from "@/features/documents/docsStore";
import { useDiscovery } from "./discoveryStore";
import { cx } from "@/ui/primitives";
import { ArrowRight } from "@/ui/icons";

const SEEDED = new Set(seedApplications.map((a) => a.id));
export const STEP_PHOTO: Record<JourneyId, string> = {
  profile: "/assets/jobs/hikers.webp", cv: "/assets/jobs/notes-meeting.webp", docs: "/assets/jobs/planning.webp",
  day: "/assets/photos/stock-reception-lobby.webp", jobs: "/assets/photos/stock-lobby-bright.webp",
};

/** Весь путь человека одной правдой: портрет, главная и финал разделов показывают один и тот же следующий шаг. */
export function useJourney() {
  const d = useDiscovery();
  const cv = useCv((s) => !!s.cv);
  const docs = useDocs((s) => s.granted.length > 0 || !!s.skipped);
  const at = useDay((s) => s.at);
  const doneAt = useDay((s) => s.doneAt);
  const applied = useApp((s) => s.applications.some((a) => a.candidateId === "cand-learner" && a.candidateAction === "interested" && !SEEDED.has(a.id)));
  const steps = journey({ nextLevel: nextLevel(d)?.id, cv, docs, dayStarted: at > 0, dayDone: !!doneAt, applied });
  return { steps, next: nextStep(steps) };
}

/** Следующий шаг крупно: фото, что это и одна кнопка. */
export function NextStepCard({ className, tall }: { className?: string; tall?: boolean }) {
  const { next } = useJourney();
  if (!next) return null;
  return (
    <Link to={next.to} className={cx("group relative flex flex-col justify-end overflow-hidden rounded-[28px] bg-video-bg text-white", tall ? "min-h-[300px] lg:min-h-[340px]" : "min-h-[210px]", className)}>
      <img src={STEP_PHOTO[next.id]} alt="" className="absolute inset-0 size-full object-cover transition-transform duration-700 group-hover:scale-[1.04]" />
      <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/35 to-black/5" />
      <span className="relative flex flex-wrap items-end justify-between gap-4 p-5 sm:p-6">
        <span className="min-w-0">
          <span className="block font-display text-[26px] leading-[1.08] font-bold tracking-tight text-balance sm:text-[30px]">{next.title}</span>
          <span className="mt-1 block text-[15px] text-white/85">{next.text}</span>
        </span>
        <span className="inline-flex h-12 shrink-0 items-center gap-2 rounded-full bg-white px-5 text-[15px] font-semibold text-black">
          {next.cta} <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
        </span>
      </span>
    </Link>
  );
}
