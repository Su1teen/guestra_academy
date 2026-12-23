import { Link } from "react-router";
import { ADAPT_DEPT } from "@/data/adaptation";
import { useApp } from "@/store/store";
import { LEARNER_ID } from "@/data/org";
import { ArrowRight } from "@/ui/icons";
import { cx } from "@/ui/primitives";
import { useAdaptation } from "./useAdaptation";

/** Строка на главной: что сделать по адаптации сейчас. Исчезает, когда план пройден. */
export function AdaptationCard({ className }: { className?: string }) {
  const dept = useApp((s) => s.people.find((p) => p.id === LEARNER_ID)?.departmentId);
  const a = useAdaptation();
  if (dept !== ADAPT_DEPT || a.done === a.total) return null;
  return (
    <Link to="/adaptation" className={cx("group flex items-center gap-3 rounded-[22px] bg-surface p-4 shadow-card transition-transform hover:-translate-y-0.5", className)}>
      <span className="min-w-0 flex-1">
        <span className="block text-[12.5px] text-ink-subtle">Адаптация · {a.done} из {a.total}</span>
        <span className="block truncate text-[15px] font-semibold text-ink">{a.next ? a.next.step.title : "Ждём ответа наставника"}</span>
      </span>
      <ArrowRight className="size-5 shrink-0 text-ink-subtle transition-transform group-hover:translate-x-0.5" aria-hidden />
    </Link>
  );
}
