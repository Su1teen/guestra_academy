import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { cx } from "./primitives";

/**
 * The orb — the student's mask (docs/redesign/DESIGN-SYSTEM.md §3).
 * One per screen. The highlight follows the pointer when it is near.
 */
export function Orb({
  size = 40,
  className,
  style,
  children,
  follow = false,
  dark,
  label,
}: {
  size?: number;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
  /** Highlight follows the pointer (use on the one hero orb of a screen). */
  follow?: boolean;
  /** Force the night look regardless of theme (e.g. on a dark widget). */
  dark?: boolean;
  label?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!follow) return;
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const near = Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2)) < Math.max(240, r.width * 1.6);
      const x = Math.max(8, Math.min(70, ((e.clientX - r.left) / r.width) * 100));
      const y = Math.max(8, Math.min(60, ((e.clientY - r.top) / r.height) * 100));
      el.style.setProperty("--lx", `${near ? x : 34}%`);
      el.style.setProperty("--ly", `${near ? y : 22}%`);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [follow]);
  return (
    <div
      ref={ref}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cx("orb", dark && "orb-dark", className)}
      style={{ width: size, height: size, ...style }}
    >
      {children && <div className="absolute inset-0 z-[3] grid place-items-center">{children}</div>}
    </div>
  );
}
