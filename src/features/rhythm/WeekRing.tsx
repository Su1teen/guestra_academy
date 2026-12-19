import { cx } from "@/ui/primitives";

/**
 * The week as a ring of `goal` segments: done ones filled with ink. Progress as things, not percent.
 * `pulse` animates the last filled segment once — the authored moment after a solved case.
 */
export function WeekRing({ count, goal, size = 44, pulse, className, label, showCount }: { count: number; goal: number; size?: number; pulse?: boolean; className?: string; label?: string; showCount?: boolean }) {
  const r = 42;
  const c = 2 * Math.PI * r;
  const gap = goal > 1 ? 7 : 0;
  const seg = c / goal - gap;
  const filled = Math.min(count, goal);
  const closed = count >= goal;
  return (
    <svg
      viewBox="0 0 100 100"
      width={size}
      height={size}
      role="img"
      aria-label={label ?? `Неделя: ${filled} из ${goal}`}
      className={cx("shrink-0", className)}
    >
      <g transform="rotate(-90 50 50)">
      {Array.from({ length: goal }, (_, i) => {
        const on = i < filled;
        return (
          <circle
            key={i}
            cx="50"
            cy="50"
            r={r}
            fill="none"
            strokeWidth={closed ? 13 : 11}
            strokeLinecap="round"
            className={cx(on ? "stroke-ink" : "stroke-line-strong", pulse && on && i === filled - 1 && "ring-seg-in")}
            strokeDasharray={`${seg} ${c - seg}`}
            strokeDashoffset={-(i * (seg + gap)) - gap / 2}
            style={{ transition: "stroke-width 300ms var(--ease-out)" }}
          />
        );
      })}
      </g>
      {showCount && (
        <text x="50" y="50" textAnchor="middle" dominantBaseline="central" className="fill-ink font-display text-[30px] font-bold tabular-nums" aria-hidden>
          {filled}/{goal}
        </text>
      )}
    </svg>
  );
}
