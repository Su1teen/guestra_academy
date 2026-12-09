import { useState } from "react";
import { ArrowDownRight, ArrowUpRight, Info, TrendingUp } from "lucide-react";
import type { RatingEvent, RatingSummary } from "@/domain/types";
import { cx } from "@/ui/primitives";
import { fmtDate } from "@/ui/format";

const CAT_BADGE: Record<RatingEvent["category"], { label: string; cls: string }> = {
  base: { label: "Старт", cls: "bg-surface-muted text-ink-muted" },
  lesson: { label: "Урок", cls: "bg-brand-50 text-brand-900" },
  simulation: { label: "Практика", cls: "bg-info-soft text-info" },
  exam: { label: "Экзамен", cls: "bg-emerald-50 text-emerald-700" },
  penalty: { label: "Снижение", cls: "bg-danger-soft text-danger" },
};

function RatingSparkline({ history }: { history: RatingEvent[] }) {
  const [hover, setHover] = useState<number | null>(null);
  if (history.length < 2) return null;

  const W = 440;
  const H = 128;
  const padX = 18;
  const padY = 18;
  const vals = history.map((h) => h.after);
  const minV = Math.max(100, Math.min(...vals) - 40);
  const maxV = Math.min(1000, Math.max(...vals) + 40);
  const span = Math.max(40, maxV - minV);

  const pts = history.map((h, i) => ({
    x: padX + (i / (history.length - 1)) * (W - padX * 2),
    y: H - padY - ((h.after - minV) / span) * (H - padY * 2),
    ev: h,
  }));

  const linePath = pts.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
  const areaPath = `${linePath} L ${pts[pts.length - 1].x.toFixed(1)} ${H - padY} L ${pts[0].x.toFixed(1)} ${H - padY} Z`;
  const active = hover !== null ? pts[hover] : pts[pts.length - 1];

  return (
    <div className="mt-4">
      <div className="mb-1.5 flex items-baseline justify-between gap-2 text-[12.5px]">
        <span className="font-semibold text-ink-muted">Динамика баллов</span>
        <span className="font-semibold text-ink tabular">
          {fmtDate(active.ev.at)}: <strong>{active.ev.after}</strong>{" "}
          {active.ev.delta !== 0 && (
            <span className={active.ev.delta > 0 ? "text-emerald-600" : "text-danger"}>
              ({active.ev.delta > 0 ? `+${active.ev.delta}` : active.ev.delta})
            </span>
          )}
        </span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-[128px] w-full overflow-visible" role="img" aria-label="График изменения рейтинга">
        <defs>
          <linearGradient id="rating-area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#10B981" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#0056D2" stopOpacity="0.01" />
          </linearGradient>
        </defs>
        <line x1={padX} y1={H - padY} x2={W - padX} y2={H - padY} stroke="var(--color-line)" strokeWidth="1" />
        <line x1={padX} y1={padY} x2={W - padX} y2={padY} stroke="var(--color-line)" strokeWidth="1" strokeDasharray="3 4" />
        <path d={areaPath} fill="url(#rating-area)" />
        <path d={linePath} fill="none" stroke="var(--color-emerald-500)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        {pts.map((p, i) => {
          const isAct = hover === i || (hover === null && i === pts.length - 1);
          const neg = p.ev.delta < 0;
          return (
            <g
              key={p.ev.id}
              tabIndex={0}
              role="button"
              aria-label={`${fmtDate(p.ev.at)}: ${p.ev.title}, рейтинг ${p.ev.after}`}
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(null)}
              onFocus={() => setHover(i)}
              onBlur={() => setHover(null)}
              className="cursor-pointer outline-none"
            >
              <circle cx={p.x} cy={p.y} r="13" fill="transparent" />
              <circle
                cx={p.x}
                cy={p.y}
                r={isAct ? 5.5 : 3.5}
                fill={neg ? "var(--color-danger)" : "var(--color-emerald-500)"}
                stroke="#FFFFFF"
                strokeWidth="2"
              />
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/**
 * Transparent Rating System + History: explains where the score comes from,
 * plots growth/drops over time, and lists every scoring event.
 */
export function RatingHistoryCard({
  rating,
  className,
}: {
  rating: RatingSummary;
  className?: string;
}) {
  const [showRules, setShowRules] = useState(false);
  const recent = [...rating.history].reverse();

  return (
    <section className={cx("flex flex-col rounded-[20px] border border-line bg-surface p-5 shadow-card md:p-6", className)} aria-label="Рейтинг и история баллов">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-[18px] font-bold tracking-tight text-ink">Рейтинг и балльная система</h2>
          </div>
          <p className="mt-0.5 text-[13.5px] text-ink-muted">Прозрачный расчёт из экзаменов, практик и соблюдения сроков</p>
        </div>
        <button
          onClick={() => setShowRules((v) => !v)}
          aria-expanded={showRules}
          className="inline-flex items-center gap-1.5 rounded-full bg-surface-muted px-3 py-1.5 text-[12.5px] font-semibold text-ink-muted transition-colors hover:bg-brand-50 hover:text-brand-900"
        >
          <Info className="size-3.5" aria-hidden />
          Как начисляется
        </button>
      </div>

      {/* Headline Score */}
      <div className="mt-4 flex flex-wrap items-end justify-between gap-4 rounded-2xl bg-surface-sunken p-4">
        <div>
          <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-ink-subtle">Текущий рейтинг</p>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-[38px] font-extrabold leading-none tracking-tight text-ink tabular">{rating.score}</span>
            <span className="text-[14px] font-semibold text-ink-subtle">/ {rating.maxScore}</span>
          </div>
        </div>
        <div className="flex flex-col items-end gap-1.5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-[12.5px] font-bold text-brand-900">
            <TrendingUp className="size-3.5" aria-hidden />
            {rating.level}
          </span>
          <span
            className={cx(
              "inline-flex items-center gap-1 text-[12.5px] font-bold tabular",
              rating.delta30d > 0 ? "text-emerald-600" : rating.delta30d < 0 ? "text-danger" : "text-ink-muted",
            )}
          >
            {rating.delta30d >= 0 ? <ArrowUpRight className="size-3.5" aria-hidden /> : <ArrowDownRight className="size-3.5" aria-hidden />}
            {rating.delta30d >= 0 ? `+${rating.delta30d}` : rating.delta30d} за 30 дней
          </span>
        </div>
      </div>

      {/* Formula breakdown */}
      <dl className="mt-3 grid grid-cols-2 gap-2 text-[12.5px] sm:grid-cols-4">
        <div className="rounded-xl border border-line px-3 py-2">
          <dt className="text-ink-subtle">Экзамены</dt>
          <dd className="mt-0.5 font-bold text-emerald-700 tabular">+{rating.breakdown.exams}</dd>
        </div>
        <div className="rounded-xl border border-line px-3 py-2">
          <dt className="text-ink-subtle">Симуляции</dt>
          <dd className="mt-0.5 font-bold text-info tabular">+{rating.breakdown.simulations}</dd>
        </div>
        <div className="rounded-xl border border-line px-3 py-2">
          <dt className="text-ink-subtle">Уроки</dt>
          <dd className="mt-0.5 font-bold text-brand-900 tabular">+{rating.breakdown.lessons}</dd>
        </div>
        <div className="rounded-xl border border-line px-3 py-2">
          <dt className="text-ink-subtle">Снижения</dt>
          <dd className={cx("mt-0.5 font-bold tabular", rating.breakdown.penalties < 0 ? "text-danger" : "text-ink-muted")}>
            {rating.breakdown.penalties}
          </dd>
        </div>
      </dl>

      {showRules && (
        <div className="mt-3 rounded-xl border border-brand-100 bg-brand-50/60 p-3.5 text-[13px] text-ink">
          <p className="font-bold text-brand-900">Из чего складывается рейтинг (0–1000):</p>
          <ul className="mt-1.5 flex list-disc flex-col gap-1 pl-4 text-ink-muted">
            <li><strong className="text-ink">Старт:</strong> 500 базовых баллов при создании профиля.</li>
            <li><strong className="text-ink">Экзамены (T2):</strong> сдан на 90+ → <span className="font-semibold text-emerald-700">+65</span>, сдан на 80–89 → <span className="font-semibold text-emerald-700">+48</span>.</li>
            <li><strong className="text-ink">Симуляции (T1):</strong> 90+ → <span className="font-semibold text-emerald-700">+24</span>, 80–89 → <span className="font-semibold text-emerald-700">+16</span>, 60–79 → <span className="font-semibold text-emerald-700">+8</span>.</li>
            <li><strong className="text-ink">Уроки:</strong> завершённый материал → <span className="font-semibold text-brand-900">+10</span>.</li>
            <li><strong className="text-ink">Снижение рейтинга:</strong> несданный экзамен (<span className="font-semibold text-danger">-20</span>), критическая ошибка (<span className="font-semibold text-danger">-18 / -35</span>), просрочка обязательного назначения (<span className="font-semibold text-danger">-15</span>).</li>
          </ul>
        </div>
      )}

      <RatingSparkline history={rating.history} />

      {/* Event history list */}
      <div className="mt-4 border-t border-line pt-4">
        <p className="mb-2.5 text-[13px] font-bold text-ink">История изменений рейтинга</p>
        <ol className="flex max-h-[260px] flex-col gap-2 overflow-y-auto pr-1">
          {recent.map((ev) => {
            const badge = CAT_BADGE[ev.category];
            return (
              <li key={ev.id} className="flex items-start justify-between gap-3 rounded-xl border border-line/80 bg-surface-sunken/50 px-3.5 py-2.5">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={cx("rounded-full px-2 py-0.5 text-[11px] font-bold", badge.cls)}>{badge.label}</span>
                    <span className="text-[12px] text-ink-subtle tabular">{fmtDate(ev.at)}</span>
                  </div>
                  <p className="mt-1 text-[13.5px] font-semibold leading-snug text-ink">{ev.title}</p>
                  <p className="text-[12.5px] text-ink-muted">{ev.detail}</p>
                </div>
                <div className="shrink-0 text-right tabular">
                  <span
                    className={cx(
                      "block text-[14px] font-extrabold",
                      ev.delta > 0 ? "text-emerald-600" : ev.delta < 0 ? "text-danger" : "text-ink-muted",
                    )}
                  >
                    {ev.delta > 0 ? `+${ev.delta}` : ev.delta === 0 ? "500" : ev.delta}
                  </span>
                  <span className="block text-[11.5px] text-ink-subtle">итого {ev.after}</span>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
