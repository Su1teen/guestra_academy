import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { cx } from "@/ui/primitives";
import { X } from "@/ui/icons";

/**
 * Full-screen stories, in the spirit of Spotify Wrapped and Duolingo's Year in Review:
 * segments on top, tap right to go on, left to go back, hold to pause; arrows, Space and Esc on a keyboard.
 * Used by the «Знакомство» reveal and by the recaps («Твой месяц», «Твой год»).
 * Under reduced motion nothing advances by itself and every card simply appears.
 */
export interface Story {
  id: string;
  /** Solid background colour of the card. */
  bg: string;
  /** Light text on a dark card. */
  dark?: boolean;
  /** Advance after this many ms; no auto-advance when omitted (e.g. the last card with buttons). */
  auto?: number;
  /** Extra class for the card's entrance (e.g. "anim-flood"). */
  enter?: string;
  /** Slow background shapes across the whole screen. */
  drift?: boolean;
  body: ReactNode;
}

export const storyReduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function StoryPlayer({ stories, label, onClose, closeLabel = "Пропустить историю" }: { stories: Story[]; label: string; onClose?: () => void; closeLabel?: string }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const holdTimer = useRef<number | null>(null);
  const held = useRef(false);
  const reduced = useMemo(storyReduced, []);
  const go = useCallback((d: number) => setI((x) => Math.max(0, Math.min(stories.length - 1, x + d))), [stories.length]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === " ") {
        e.preventDefault();
        go(1);
      }
      if (e.key === "ArrowLeft") go(-1);
      if (e.key === "Escape") {
        if (onClose && i === stories.length - 1) onClose();
        else setI(stories.length - 1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, stories.length, onClose, i]);

  const card = stories[i];
  if (!card) return null;
  const last = i === stories.length - 1;

  return (
    <div className="fixed inset-0 z-50 bg-black" role="dialog" aria-modal="true" aria-label={label}>
      <div
        key={card.id}
        className={cx("absolute inset-0 overflow-hidden", card.dark ? "text-white" : "text-black", card.enter ?? "anim-story-in")}
        style={{ background: card.bg }}
        onPointerDown={() => {
          held.current = false;
          holdTimer.current = window.setTimeout(() => {
            held.current = true;
            setPaused(true);
          }, 260);
        }}
        onPointerUp={(e) => {
          if (holdTimer.current) clearTimeout(holdTimer.current);
          if (held.current) {
            setPaused(false);
            return;
          }
          if ((e.target as HTMLElement).closest("button,a,input,label")) return;
          go(e.clientX / window.innerWidth < 0.3 ? -1 : 1);
        }}
        onPointerCancel={() => {
          if (holdTimer.current) clearTimeout(holdTimer.current);
          setPaused(false);
        }}
      >
        <div aria-hidden className="pointer-events-none absolute inset-0 opacity-[0.07] mix-blend-multiply [background-image:url(&quot;data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence baseFrequency='.9' numOctaves='2'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E&quot;)]" />
        {card.drift && <Drift />}
        <div className={cx("relative mx-auto h-full max-w-[720px]", paused && "[&_*]:[animation-play-state:paused]")} aria-live="polite">
          {card.body}
        </div>
      </div>

      <div className="pointer-events-none absolute inset-x-0 top-0 mx-auto flex max-w-[720px] items-center gap-3 px-4 pt-[max(12px,env(safe-area-inset-top))]">
        <ol className="flex flex-1 gap-1.5" aria-label={`История ${i + 1} из ${stories.length}`}>
          {stories.map((c, k) => (
            <li key={c.id} className={cx("h-[3px] flex-1 overflow-hidden rounded-full", card.dark ? "bg-white/25" : "bg-black/20")}>
              {k < i && <span className={cx("block h-full", card.dark ? "bg-white" : "bg-black")} />}
              {k === i && (
                <span
                  key={`${c.id}-${i}`}
                  className={cx("block h-full origin-left", card.dark ? "bg-white" : "bg-black")}
                  style={c.auto && !reduced ? { animation: `seg-fill ${c.auto}ms linear both`, animationPlayState: paused ? "paused" : "running" } : { transform: "scaleX(1)" }}
                  onAnimationEnd={() => c.auto && !reduced && go(1)}
                />
              )}
            </li>
          ))}
        </ol>
        {(!last || onClose) && (
          <button
            type="button"
            onClick={() => (last ? onClose?.() : setI(stories.length - 1))}
            className={cx("pointer-events-auto grid size-10 place-items-center rounded-full", card.dark ? "text-white/80 hover:bg-white/10" : "text-black/70 hover:bg-black/10")}
            aria-label={last ? "Закрыть" : closeLabel}
          >
            <X className="size-5" />
          </button>
        )}
      </div>

      {!last && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center pb-[max(20px,env(safe-area-inset-bottom))]">
          <button type="button" onClick={() => go(1)} className={cx("pointer-events-auto h-11 rounded-full px-6 text-[15px] font-semibold", card.dark ? "bg-white text-black" : "bg-black text-white")}>
            Дальше
          </button>
        </div>
      )}
    </div>
  );
}

/** A number that counts up once when it appears. Honest: it lands on the real value. */
export function CountUp({ to, delay = 0, ms = 1100, className }: { to: number; delay?: number; ms?: number; className?: string }) {
  const [v, setV] = useState(() => (storyReduced() ? to : 0));
  useEffect(() => {
    if (storyReduced()) return setV(to);
    let raf = 0;
    const start = performance.now() + delay;
    const step = (now: number) => {
      const u = Math.max(0, Math.min(1, (now - start) / ms));
      setV(Math.round(to * (1 - Math.pow(1 - u, 3))));
      if (u < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [to, delay, ms]);
  return <span className={cx("tabular-nums", className)}>{v}</span>;
}

/** Big soft shapes drifting behind a story card: depth without gradients or decoration on the content. */
export function Drift({ color = "rgba(0,0,0,0.08)" }: { color?: string }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <span className="anim-drift-a absolute -top-[12%] -right-[18%] size-[62vmin] rounded-full" style={{ background: color }} />
      <span className="anim-drift-b absolute -bottom-[16%] -left-[14%] size-[48vmin] rounded-full" style={{ background: color }} />
    </div>
  );
}
