import { useState } from "react";
import { ArrowDownRight, ArrowUpRight, Info } from "lucide-react";
import type { RatingEvent, RatingSummary } from "@/domain/types";
import { cx } from "@/ui/primitives";
import { fmtDate } from "@/ui/format";

const CAT_LABEL: Record<RatingEvent["category"], string> = {
  base: "Старт",
  lesson: "Урок",
  simulation: "Практика",
  exam: "Экзамен",
  penalty: "Снижение",
};

function RatingSparkline({ history }: { history: RatingEvent[] }) {
  const [hover, setHover] = useState<number | null>(null);
  if (history.length < 2) return null;

  const W = 440;
  const H = 122;
  const padX = 16;
  const padY = 16;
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
    <div className="mt-5">
      <div className="mb-1.5 flex items-baseline justify-between gap-2 text-[12.5px]">
        <span className="font-medium text-ink-subtle">Динамика баллов</span>
        <span className="font-semibold text-ink tabular">
          {fmtDate(active.ev.at)}: <strong>{active.ev.after}</strong>{" "}
          {active.ev.delta !== 0 && (
            <span className={active.ev.delta > 0 ? "text-emerald-700" : "text-danger"}>
              ({active.ev.delta > 0 ? `+${active.ev.delta}` : active.ev.delta})
            </span>
          )}
        </span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-[122px] w-full overflow-visible" role="img" aria-label="График изменения рейтинга">
        <defs>
          <linearGradient id="rating-area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0F8A62" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#0F8A62" stopOpacity="0.01" />
          </linearGradient>
        </defs>
        <line x1={padX} y1={H - padY} x2={W - padX} y2={H - padY} stroke="var(--color-line)" strokeWidth="1" />
        <line x1={padX} y1={padY} x2={W - padX} y2={padY} stroke="var(--color-line)" strokeWidth="1" strokeDasharray="3 4" />
        <path d={areaPath} fill="url(#rating-area)" />
        <path d={linePath} fill="none" stroke="var(--color-emerald-600)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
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
                r={isAct ? 5 : 3.2}
                fill={neg ? "var(--color-danger)" : "var(--color-emerald-600)"}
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
 * Calm, editorial Rating System + History card — no nested boxes-inside-boxes.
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
    <section className={cx("flex flex-col rounded-[20px] border border-line bg-surface p-6 shadow-card", className)} aria-label="Рейтинг и история баллов">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-[18px] font-bold tracking-tight text-ink">Рейтинг и балльная система</h2>
          <p className="mt-0.5 text-[13.5px] text-ink-muted">Складывается из экзаменов, практик и соблюдения сроков</p>
        </div>
        <button
          onClick={() => setShowRules((v) => !v)}
          aria-expanded={showRules}
          className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-ink-muted transition-colors hover:text-ink"
        >
          <Info className="size-3.5" aria-hidden />
          Формула
        </button>
      </div>

      {/* Flat headline score + quiet inline breakdown */}
      <div className="mt-5 flex flex-wrap items-baseline justify-between gap-4 border-b border-line pb-5">
        <div className="flex items-baseline gap-2.5">
          <span className="text-[40px] font-extrabold leading-none tracking-tight text-ink tabular">{rating.score}</span>
          <span className="text-[14px] font-medium text-ink-subtle">/ {rating.maxScore}</span>
          <span className="ml-1 text-[13.5px] font-semibold text-emerald-700">{rating.level}</span>
        </div>
        <span
          className={cx(
            "inline-flex items-center gap-1 text-[13px] font-bold tabular",
            rating.delta30d > 0 ? "text-emerald-700" : rating.delta30d < 0 ? "text-danger" : "text-ink-muted",
          )}
        >
          {rating.delta30d >= 0 ? <ArrowUpRight className="size-4" aria-hidden /> : <ArrowDownRight className="size-4" aria-hidden />}
          {rating.delta30d >= 0 ? `+${rating.delta30d}` : rating.delta30d} за 30 дней
        </span>
      </div>

      <dl className="mt-3.5 flex flex-wrap gap-x-5 gap-y-1.5 text-[12.5px] text-ink-muted tabular">
        <div>
          <dt className="inline">Экзамены </dt>
          <dd className="inline font-bold text-ink">+{rating.breakdown.exams}</dd>
        </div>
        <div>
          <dt className="inline">Симуляции </dt>
          <dd className="inline font-bold text-ink">+{rating.breakdown.simulations}</dd>
        </div>
        <div>
          <dt className="inline">Уроки </dt>
          <dd className="inline font-bold text-ink">+{rating.breakdown.lessons}</dd>
        </div>
        {rating.breakdown.penalties < 0 && (
          <div>
            <dt className="inline">Снижения </dt>
            <dd className="inline font-bold text-danger">{rating.breakdown.penalties}</dd>
          </div>
        )}
      </dl>

      {showRules && (
        <div className="mt-3.5 rounded-xl bg-surface-sunken p-4 text-[13px] text-ink-muted">
          <p className="font-bold text-ink">Правила расчёта (0–1000):</p>
          <ul className="mt-1.5 flex list-disc flex-col gap-1 pl-4">
            <li>Базовый уровень при создании профиля — 500 баллов.</li>
            <li>Экзамены: 90+ → +65, 80–89 → +48. Несданный экзамен → -20.</li>
            <li>Симуляции: 90+ → +24, 80–89 → +16, 60–79 → +8. Урок → +10.</li>
            <li>Снижение: критическая ошибка (-18 / -35) или просрочка назначения (-15).</li>
          </ul>
        </div>
      )}

      <RatingSparkline history={rating.history} />

      {/* Clean hairline-divided history feed */}
      <div className="mt-5 border-t border-line pt-4">
        <p className="mb-2 text-[12.5px] font-bold uppercase tracking-[0.06em] text-ink-subtle">История начислений</p>
        <ol className="max-h-[250px] divide-y divide-line/80 overflow-y-auto pr-1">
          {recent.map((ev) => (
            <li key={ev.id} className="flex items-start justify-between gap-3 py-3 first:pt-1">
              <div className="min-w-0">
                <p className="text-[13.5px] font-semibold leading-snug text-ink">{ev.title}</p>
                <p className="mt-0.5 text-[12px] text-ink-subtle">
                  {CAT_LABEL[ev.category]} · {fmtDate(ev.at)} · {ev.detail}
                </p>
              </div>
              <div className="shrink-0 text-right tabular">
                <span
                  className={cx(
                    "block text-[13.5px] font-extrabold",
                    ev.delta > 0 ? "text-emerald-700" : ev.delta < 0 ? "text-danger" : "text-ink-muted",
                  )}
                >
                  {ev.delta > 0 ? `+${ev.delta}` : ev.delta === 0 ? "500" : ev.delta}
                </span>
                <span className="block text-[11px] text-ink-subtle">{ev.after}</span>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
