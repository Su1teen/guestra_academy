import { useEffect, useState, type ReactNode } from "react";
import { Check } from "@/ui/icons";
import { WaterOrb } from "@/ui/WaterOrb";
import { Button, cx } from "@/ui/primitives";

/** Coach chat pieces shared by the entry and «Открытия»: lines are typed, the answer is echoed, Coach replies. */
export const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
export type EchoMsg = { you?: string; coach: string };

// ── Coach chat bits ─────────────────────────────────────────────────────────

/** How long Coach "types" a line: longer lines take longer, within reason. */
export const typeMs = (text: string) => Math.max(950, Math.min(2100, 650 + text.length * 21));
/** How long the screen holds after an answer: the person reads the reply before moving on. */
export const replyHoldMs = (coach: string) => (reduced() ? 300 : 900 + 1800 + Math.min(coach.length * 20, 1200));

/** Words appear one after another, like speech. */
export function Words({ text, base = 0 }: { text: string; base?: number }) {
  if (reduced()) return <>{text}</>;
  const words = text.split(/(\s+)/);
  let n = 0;
  return (
    <>
      {words.map((w, i) =>
        /^\s+$/.test(w) ? (
          w
        ) : (
          <span key={i} className="anim-word" style={{ animationDelay: `${base + Math.min(n++ * 62, 1500)}ms` }}>
            {w}
          </span>
        ),
      )}
    </>
  );
}

export function Dots() {
  return (
    <span className="anim-bubble-pop flex w-fit gap-1.5 rounded-[20px] rounded-bl-[6px] bg-surface px-4 py-4 shadow-card" aria-label="Coach печатает">
      {[0, 1, 2].map((d) => (
        <span key={d} className="typing-dot size-1.5 rounded-full bg-ink-subtle" style={{ animationDelay: `${d * 170}ms` }} />
      ))}
    </span>
  );
}

export function Ask({ lines, echo, children }: { lines: string[]; echo: { you?: string; coach: string } | null; children: ReactNode }) {
  const [shown, setShown] = useState(() => (reduced() ? lines.length : 0));
  useEffect(() => {
    if (reduced()) return;
    let i = 0;
    let t = 0;
    const tick = () => {
      i++;
      setShown(i);
      // a short beat to read, then the next line is typed
      if (i < lines.length) t = window.setTimeout(tick, 450 + typeMs(lines[i]));
    };
    t = window.setTimeout(tick, 250 + typeMs(lines[0]));
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lines.length]);
  const ready = shown >= lines.length;
  return (
    <section className="flex flex-1 flex-col">
      <h1 className="sr-only">{lines[lines.length - 1]}</h1>
      <div className="flex items-end gap-3" aria-live="polite">
        <WaterOrb size={44} mood={!ready ? "speaking" : echo ? "happy" : "idle"} face interactive={false} className="shrink-0" />
        <div className="flex min-w-0 flex-col gap-2">
          {lines.slice(0, shown).map((l, i) => (
            <p key={i} className="anim-bubble-pop w-fit max-w-[52ch] rounded-[20px] rounded-bl-[6px] bg-surface px-4 py-3 text-[16px] leading-snug text-ink shadow-card sm:text-[17px]">
              <Words text={l} />
            </p>
          ))}
          {!ready && <Dots />}
        </div>
      </div>
      {echo ? <Echo echo={echo} /> : (
        <div className={cx("mt-7 flex flex-col gap-5 transition-[opacity,transform] duration-500", ready ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-2 opacity-0")} aria-hidden={!ready}>
          {children}
        </div>
      )}
    </section>
  );
}

/** The person's answer, then Coach types and replies; the reply stays long enough to read. */
export function Echo({ echo }: { echo: { you?: string; coach: string } }) {
  const [typed, setTyped] = useState(reduced());
  useEffect(() => {
    if (reduced()) return;
    const t = window.setTimeout(() => setTyped(true), 900);
    return () => clearTimeout(t);
  }, []);
  return (
    <div className="mt-6 flex flex-col gap-3" aria-live="polite">
      {echo.you && <p className="anim-bubble-pop-r ml-auto w-fit max-w-[44ch] rounded-[20px] rounded-br-[6px] bg-brand-900 px-4 py-3 text-[15px] text-on-brand">{echo.you}</p>}
      <div className="flex items-end gap-3">
        <span className="size-11 shrink-0" />
        {typed ? (
          <p className="anim-bubble-pop w-fit max-w-[52ch] rounded-[20px] rounded-bl-[6px] bg-surface px-4 py-3 text-[16px] text-ink shadow-card">
            <Words text={echo.coach} />
          </p>
        ) : (
          <span className="anim-fade" style={{ animationDelay: "250ms" }}>
            <Dots />
          </span>
        )}
      </div>
    </div>
  );
}

export function Options({ options, value, onPick, stacked }: { options: { v: string; label: string }[]; value?: string; onPick: (v: string, label: string) => void; stacked?: boolean }) {
  return (
    <div className={cx("grid gap-2", stacked ? "grid-cols-1" : "grid-cols-2")}>
      {options.map((o, i) => (
        <button
          key={o.v}
          type="button"
          onClick={() => onPick(o.v, o.label)}
          aria-pressed={value === o.v}
          className={cx(
            "anim-bubble min-h-14 rounded-[18px] px-4 py-3 text-left text-[15.5px] font-semibold transition-[background-color,transform] duration-200 active:scale-[0.98]",
            value === o.v ? "bg-brand-900 text-on-brand" : "bg-surface text-ink shadow-card hover:bg-surface-sunken",
          )}
          style={{ animationDelay: `${i * 50}ms` }}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Chips({ options, value, onChange }: { options: { v: string; label: string }[]; value: string[]; onChange: (v: string[]) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o, i) => {
        const on = value.includes(o.v);
        return (
          <button
            key={o.v}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(on ? value.filter((x) => x !== o.v) : [...value, o.v])}
            className={cx(
              "anim-bubble inline-flex h-11 items-center gap-1.5 rounded-full px-4 text-[15px] font-semibold transition-colors duration-200",
              on ? "bg-brand-900 text-on-brand" : "bg-surface text-ink shadow-card hover:bg-surface-sunken",
            )}
            style={{ animationDelay: `${Math.min(i, 14) * 30}ms` }}
          >
            {on && <Check className="size-4" aria-hidden />}
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

export function NextBar({ onNext, disabled, hint, label = "Дальше" }: { onNext: () => void; disabled?: boolean; hint?: string; label?: string }) {
  return (
    <div className="sticky bottom-4 mt-2 flex items-center justify-end gap-3">
      {hint && <span className="text-[13px] font-semibold text-ink-subtle">{hint}</span>}
      <Button size="lg" onClick={onNext} disabled={disabled}>
        {label}
      </Button>
    </div>
  );
}


