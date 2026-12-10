import { useState } from "react";
import type { HexAxis } from "@/domain/types";
import { cx } from "@/ui/primitives";

function polar(cx0: number, cy0: number, radius: number, index: number, total = 6) {
  const angle = -Math.PI / 2 + (index * 2 * Math.PI) / total;
  return {
    x: cx0 + radius * Math.cos(angle),
    y: cy0 + radius * Math.sin(angle),
  };
}

/** Unmeasured axes are drawn at the centre and labelled «нет данных» — never as a score. */
const val = (a: HexAxis) => a.score ?? 0;
const fmt = (n: number | null) => (n === null ? "нет данных" : String(n));
const met = (a: HexAxis) => a.score !== null && a.score >= a.target;

function polygonPoints(cx0: number, cy0: number, values: number[], maxR: number) {
  return values
    .map((v, i) => {
      const p = polar(cx0, cy0, (Math.max(0, Math.min(100, v)) / 100) * maxR, i, values.length);
      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    })
    .join(" ");
}

/**
 * Interactive 6-axis Competency Radar (Стандарты сервиса, Коммуникация, Продажи, Скорость, Решение проблем, Эмпатия).
 * Single mode: Sapphire Cobalt. Comparison mode: Cobalt (Candidate A) vs Violet (Candidate B).
 */
export function CompetencyHexagon({
  axes,
  compareAxes,
  primaryLabel = "Результат",
  compareLabel,
  title = "Профиль компетенций",
  subtitle = "Подтверждённые и практические результаты против целевого уровня",
  planText,
  compact,
  bare,
  className,
}: {
  axes: HexAxis[];
  compareAxes?: HexAxis[];
  primaryLabel?: string;
  compareLabel?: string;
  title?: string;
  subtitle?: string;
  planText?: string;
  compact?: boolean;
  bare?: boolean;
  className?: string;
}) {
  const [active, setActive] = useState<number | null>(null);

  if (compact) {
    const cx0 = 64;
    const cy0 = 64;
    const maxR = 48;
    const rings = [0.33, 0.66, 1];
    const targetPts = polygonPoints(cx0, cy0, axes.map((a) => a.target), maxR);
    const valPts = polygonPoints(cx0, cy0, axes.map(val), maxR);
    return (
      <svg viewBox="0 0 128 128" className={cx("size-24 shrink-0", className)} aria-label="Диаграмма профиля компетенций">
        {rings.map((r) => (
          <polygon
            key={r}
            points={polygonPoints(cx0, cy0, axes.map(() => r * 100), maxR)}
            fill="none"
            stroke="var(--color-line)"
            strokeWidth="1"
          />
        ))}
        <polygon points={targetPts} fill="none" stroke="var(--color-line-strong)" strokeWidth="1.2" strokeDasharray="3 3" />
        <polygon points={valPts} fill="rgb(0 86 210 / 0.16)" stroke="var(--color-brand-900)" strokeWidth="2" strokeLinejoin="round" />
      </svg>
    );
  }

  const cx0 = 230;
  const cy0 = 180;
  const maxR = 110;
  const rings = [25, 50, 75, 100];
  const targetPts = polygonPoints(cx0, cy0, axes.map((a) => a.target), maxR);
  const scorePts = polygonPoints(cx0, cy0, axes.map(val), maxR);
  const comparePts = compareAxes ? polygonPoints(cx0, cy0, compareAxes.map(val), maxR) : null;
  const selected = active !== null ? axes[active] : null;
  const selectedB = active !== null && compareAxes ? compareAxes[active] : null;

  const labelAnchor = (i: number): { x: number; y: number; anchor: "middle" | "start" | "end" } => {
    if (i === 0) return { x: cx0, y: cy0 - maxR - 24, anchor: "middle" };
    if (i === 1) return { x: cx0 + maxR + 18, y: cy0 - maxR * 0.48, anchor: "start" };
    if (i === 2) return { x: cx0 + maxR + 18, y: cy0 + maxR * 0.54, anchor: "start" };
    if (i === 3) return { x: cx0, y: cy0 + maxR + 28, anchor: "middle" };
    if (i === 4) return { x: cx0 - maxR - 18, y: cy0 + maxR * 0.54, anchor: "end" };
    return { x: cx0 - maxR - 18, y: cy0 - maxR * 0.48, anchor: "end" };
  };

  return (
    <section
      className={cx(
        "flex flex-col",
        !bare && "rounded-[20px] border border-line bg-surface p-6 shadow-card",
        className,
      )}
      aria-label={title}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        {!bare && (
          <div>
            <h2 className="text-[18px] font-bold tracking-tight text-ink">{title}</h2>
            {subtitle && <p className="mt-0.5 text-[13.5px] text-ink-muted">{subtitle}</p>}
          </div>
        )}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12px] font-semibold text-ink-muted">
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-brand-900" aria-hidden />
            {primaryLabel}
          </span>
          {compareAxes && (
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-full bg-violet-600" aria-hidden />
              {compareLabel ?? "Кандидат 2"}
            </span>
          )}
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block w-3 border-t-[1.5px] border-dashed border-ink-subtle" aria-hidden />
            Целевой уровень
          </span>
        </div>
      </div>

      <div className="mt-3">
        <svg viewBox="0 0 460 360" className="mx-auto w-full max-w-[460px] select-none overflow-visible" role="img" aria-label="Диаграмма компетенций по 6 направлениям">

          {rings.map((pct) => (
            <polygon
              key={pct}
              points={polygonPoints(cx0, cy0, axes.map(() => pct), maxR)}
              fill={pct === 100 ? "var(--color-surface-sunken)" : "none"}
              stroke="var(--color-line)"
              strokeWidth={pct === 100 ? "1.2" : "0.9"}
            />
          ))}

          {axes.map((a, i) => {
            const p = polar(cx0, cy0, maxR, i);
            return <line key={a.id} x1={cx0} y1={cy0} x2={p.x} y2={p.y} stroke="var(--color-line)" strokeWidth="0.9" />;
          })}

          <polygon
            points={targetPts}
            fill="none"
            stroke="var(--color-ink-subtle)"
            strokeWidth="1.5"
            strokeDasharray="5 5"
            opacity="0.65"
          />

          {/* Candidate B overlaid polygon (Violet) */}
          {comparePts && compareAxes && (
            <g className="radar-polygon">
              <polygon
                points={comparePts}
                fill="rgb(110 63 243 / 0.12)"
                stroke="var(--color-violet-600)"
                strokeWidth="2.3"
                strokeLinejoin="round"
              />
              {compareAxes.map((b, i) => {
                if (b.score === null) return null;
                const p = polar(cx0, cy0, (b.score / 100) * maxR, i);
                const isAct = active === i;
                return (
                  <circle
                    key={`b-${b.id}`}
                    cx={p.x}
                    cy={p.y}
                    r={isAct ? 5.5 : 3.8}
                    fill="var(--color-violet-600)"
                    stroke="#FFFFFF"
                    strokeWidth="2"
                    className="pointer-events-none transition-all duration-150"
                  />
                );
              })}
            </g>
          )}

          {/* Candidate A / Primary polygon (Sapphire Cobalt) */}
          <g className="radar-polygon">
            <polygon
              points={scorePts}
              fill="rgb(0 86 210 / 0.14)"
              stroke="var(--color-brand-900)"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            {axes.map((a, i) => {
              const p = polar(cx0, cy0, (val(a) / 100) * maxR, i);
              const isAct = active === i;
              const b = compareAxes?.[i];
              return (
                <g
                  key={a.id}
                  tabIndex={0}
                  role="button"
                  aria-label={
                    b
                      ? `${a.label}: ${primaryLabel} ${fmt(a.score)}, ${compareLabel ?? "Кандидат 2"} ${fmt(b.score)}`
                      : `${a.label}: ${a.score === null ? "нет данных" : `${a.score} из 100`}, целевой уровень ${a.target}`
                  }
                  onMouseEnter={() => setActive(i)}
                  onMouseLeave={() => setActive(null)}
                  onFocus={() => setActive(i)}
                  onBlur={() => setActive(null)}
                  onClick={() => setActive(isAct ? null : i)}
                  className="cursor-pointer outline-none"
                >
                  <circle cx={p.x} cy={p.y} r="14" fill="transparent" />
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={isAct ? 6 : 4.2}
                    fill={a.score === null ? "#FFFFFF" : compareAxes || met(a) ? "var(--color-brand-900)" : "var(--color-ink-muted)"}
                    stroke={a.score === null ? "var(--color-ink-subtle)" : "#FFFFFF"}
                    strokeDasharray={a.score === null ? "2 2" : undefined}
                    strokeWidth="2"
                    className="transition-all duration-150"
                  />
                </g>
              );
            })}
          </g>

          {/* Axis labels + live scores */}
          {axes.map((a, i) => {
            const pos = labelAnchor(i);
            const isAct = active === i;
            const b = compareAxes?.[i];
            return (
              <g
                key={a.id}
                onMouseEnter={() => setActive(i)}
                onMouseLeave={() => setActive(null)}
                onClick={() => setActive(isAct ? null : i)}
                className="cursor-pointer"
              >
                <text
                  x={pos.x}
                  y={pos.y}
                  textAnchor={pos.anchor}
                  className={cx("text-[13px] font-bold transition-colors", isAct ? "fill-brand-900" : "fill-ink")}
                >
                  {a.label}
                </text>
                {b ? (
                  <text x={pos.x} y={pos.y + 16} textAnchor={pos.anchor} className="text-[12px] font-bold tabular">
                    <tspan className="fill-brand-900">{a.score ?? "—"}</tspan>
                    <tspan className="fill-ink-subtle font-normal"> · </tspan>
                    <tspan className="fill-violet-700">{b.score ?? "—"}</tspan>
                  </text>
                ) : (
                  <text
                    x={pos.x}
                    y={pos.y + 16}
                    textAnchor={pos.anchor}
                    className={cx("text-[12px] font-semibold tabular", met(a) ? "fill-brand-900" : "fill-ink-subtle")}
                  >
                    {a.score === null ? "нет данных" : `${a.score} / ${a.target}`}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {selected && (
        <div className="mt-2 flex flex-wrap items-baseline justify-between gap-2 rounded-xl bg-surface-sunken px-4 py-2.5 text-[13px]" aria-live="polite">
          {selectedB ? (
            <>
              <span className="font-bold text-ink">{selected.label}</span>
              <span className="flex flex-wrap items-center gap-3 font-semibold tabular">
                <span className="text-brand-900">
                  {primaryLabel}: {fmt(selected.score)}
                </span>
                <span className="text-violet-700">
                  {compareLabel ?? "Кандидат 2"}: {fmt(selectedB.score)}
                </span>
                <span className="text-ink-subtle">
                  {selected.score !== null && selectedB.score !== null
                    ? `(${selected.score === selectedB.score ? "равно" : selected.score > selectedB.score ? `+${selected.score - selectedB.score} у первого` : `+${selectedB.score - selected.score} у второго`})`
                    : ""}
                </span>
              </span>
            </>
          ) : (
            <>
              <div>
                <span className="font-bold text-ink">{selected.label}: </span>
                <span className="text-ink-muted">{selected.detail}</span>
              </div>
              <span className={cx("font-bold tabular", met(selected) ? "text-brand-900" : "text-ink")}>
                {selected.score === null ? "нет данных" : `${selected.score} / ${selected.target}`}
              </span>
            </>
          )}
        </div>
      )}

      {planText && (
        <div className="mt-auto border-t border-line pt-4">
          <p className="text-[12.5px] font-bold uppercase tracking-[0.06em] text-ink-subtle">Что развивать</p>
          <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-muted">{planText}</p>
        </div>
      )}
    </section>
  );
}
