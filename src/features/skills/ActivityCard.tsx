import type { ActivityEvent, ActivitySummary } from "@/domain/types";
import { cx } from "@/ui/primitives";
import { fmtDate } from "@/ui/format";

const CAT_LABEL: Record<ActivityEvent["category"], string> = {
  lesson: "Материал",
  simulation: "Тренировка",
  exam: "Экзамен",
};

/**
 * Learning activity log. XP shows engagement only: each item counts once (best result for
 * practice), so it cannot be farmed and is never used as a qualification or hiring rank.
 */
export function ActivityCard({ activity, className }: { activity: ActivitySummary; className?: string }) {
  const recent = [...activity.history].reverse();
  return (
    <section className={cx("flex flex-col rounded-[20px] border border-line bg-surface p-6 shadow-card", className)} aria-label="Учебная активность">
      <h2 className="text-[18px] font-bold tracking-tight text-ink">Учебная активность</h2>
      <p className="mt-0.5 text-[13.5px] text-ink-muted">Показывает вовлечённость, а не квалификацию. Повтор той же тренировки баллов не добавляет.</p>

      <div className="mt-5 flex flex-wrap items-baseline justify-between gap-4 border-b border-line pb-5">
        <div className="flex items-baseline gap-2">
          <span className="text-[36px] font-extrabold leading-none tracking-tight text-ink tabular">{activity.xp}</span>
          <span className="text-[14px] font-medium text-ink-subtle">XP</span>
        </div>
        <span className="text-[13px] font-semibold text-ink-muted tabular">+{activity.delta30d} за 30 дней</span>
      </div>

      <dl className="mt-3.5 flex flex-wrap gap-x-5 gap-y-1.5 text-[12.5px] text-ink-muted tabular">
        <div>
          <dt className="inline">Материалы </dt>
          <dd className="inline font-bold text-ink">{activity.breakdown.lessons}</dd>
        </div>
        <div>
          <dt className="inline">Тренировки </dt>
          <dd className="inline font-bold text-ink">{activity.breakdown.simulations}</dd>
        </div>
        <div>
          <dt className="inline">Экзамены </dt>
          <dd className="inline font-bold text-ink">{activity.breakdown.exams}</dd>
        </div>
      </dl>

      {recent.length === 0 ? (
        <p className="mt-5 text-[13.5px] text-ink-muted">Пока нет завершённых материалов и тренировок.</p>
      ) : (
        <ol className="mt-4 max-h-[280px] divide-y divide-line/80 overflow-y-auto pr-1">
          {recent.map((ev) => (
            <li key={ev.id} className="flex items-start justify-between gap-3 py-3 first:pt-1">
              <div className="min-w-0">
                <p className="text-[13.5px] font-semibold leading-snug text-ink">{ev.title}</p>
                <p className="mt-0.5 text-[12px] text-ink-subtle">
                  {CAT_LABEL[ev.category]} · {fmtDate(ev.at)} · {ev.detail}
                </p>
              </div>
              <span className="shrink-0 text-[13.5px] font-bold text-ink-muted tabular">+{ev.delta}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
