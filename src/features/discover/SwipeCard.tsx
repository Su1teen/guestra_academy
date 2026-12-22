import { useEffect, useRef, useState, type ReactNode } from "react";
import { reduced } from "@/features/start/chat";
import { cx } from "@/ui/primitives";

/** Карточка, которую смахивают вправо или влево; стрелки на клавиатуре делают то же. */
export function SwipeCard({ onPick, children, className, yes: yesLabel = "Да", no: noLabel = "Нет" }: { onPick: (yes: boolean) => void; children: ReactNode; className?: string; yes?: string; no?: string }) {
  const [dx, setDx] = useState(0);
  const [leaving, setLeaving] = useState<"l" | "r" | null>(null);
  const start = useRef<number | null>(null);
  const go = (yes: boolean) => {
    if (leaving) return;
    if (reduced()) return onPick(yes);
    setLeaving(yes ? "r" : "l");
    window.setTimeout(() => onPick(yes), 380);
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") go(true);
      if (e.key === "ArrowLeft") go(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });
  return (
    <div
      className={cx("anim-card-in touch-pan-y select-none", leaving === "r" && "anim-out-right", leaving === "l" && "anim-out-left", className)}
      style={
        dx && !leaving
          ? {
              transform: `translateX(${dx}px) rotate(${dx / 24}deg)`,
              transition: "none",
            }
          : undefined
      }
      onPointerDown={(e) => {
        start.current = e.clientX;
        (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
      }}
      onPointerMove={(e) => start.current !== null && setDx(e.clientX - start.current)}
      onPointerUp={() => {
        if (dx > 90) go(true);
        else if (dx < -90) go(false);
        setDx(0);
        start.current = null;
      }}
      onPointerCancel={() => {
        setDx(0);
        start.current = null;
      }}
    >
      {children}
      <span
        aria-hidden
        className={cx(
          "pointer-events-none absolute top-5 rounded-full px-3 py-1 text-[13px] font-bold transition-opacity",
          dx > 30 ? "right-5 bg-accent text-accent-ink opacity-100" : dx < -30 ? "left-5 bg-ink text-canvas opacity-100" : "opacity-0",
        )}
      >
        {dx > 30 ? yesLabel : noLabel}
      </span>
    </div>
  );
}
