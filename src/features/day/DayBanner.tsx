import { Link } from "react-router";
import { DAY_STEPS } from "@/engine/day";
import { usePath } from "@/features/path/pathStore";
import { ArrowRight } from "@/ui/icons";
import { cx } from "@/ui/primitives";
import { useDay } from "./dayStore";

/** Вход в пробный день из «Учёбы» и «Пути». После пройденного дня баннер уходит. */
export function DayBanner({ className }: { className?: string }) {
  const hasAccount = usePath((s) => !!s.account);
  const { at, doneAt } = useDay();
  if (!hasAccount || doneAt) return null;
  return (
    <Link to="/day/fo" className={cx("group mb-6 grid overflow-hidden rounded-[28px] bg-surface shadow-card sm:grid-cols-[1fr_44%]", className)}>
      <span className="order-2 flex flex-col items-start p-5 sm:order-1 sm:p-7">
        <span className="font-display text-[27px] leading-[1.06] font-bold tracking-tight text-balance sm:text-[34px]">Один день во фронт-офисе</span>
        <span className="mt-2 max-w-[40ch] text-[16px] leading-snug text-ink-muted">Посмотри, как работают лучшие, засели гостью в системе и пойми, твоё ли это.</span>
        <span className="mt-5 inline-flex h-12 items-center gap-2 rounded-full bg-brand-900 px-5 text-[15px] font-semibold text-on-brand">
          {at > 0 ? `Продолжить, ${Math.round((at / DAY_STEPS.length) * 100)}%` : "Начать смену"} <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
        </span>
      </span>
      <span className="order-1 h-40 overflow-hidden bg-video-bg sm:order-2 sm:h-full sm:min-h-[220px]">
        <img src="/assets/photos/stock-reception-lobby.webp" alt="" className="size-full object-cover transition-transform duration-700 group-hover:scale-[1.04]" />
      </span>
    </Link>
  );
}
