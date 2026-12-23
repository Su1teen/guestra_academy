import { lower } from "@/i18n/runtime";
import { useEffect, useState, type ReactNode } from "react";
import type { DayStep, Option } from "@/data/day";
import { EARLY_TIERS, LATE_TIERS } from "@/data/day";
import { hhmm, tierAt } from "@/engine/day";
import { Button, cx } from "@/ui/primitives";
import { Check, X } from "@/ui/icons";

/** Ответ задания: верно с первого раза или нет, и почему. Дальше — общая плашка внизу экрана. */
export type Verdict = { ok: boolean; why: string };
type Props<K extends DayStep["kind"]> = { s: Extract<DayStep, { kind: K }>; done: Verdict | null; onAnswer: (v: Verdict) => void };

export const Title = ({ children }: { children: ReactNode }) => <h1 className="font-display text-[26px] leading-[1.14] font-bold tracking-tight text-balance sm:text-[32px]">{children}</h1>;

/** Реплика гостя. */
export const Guest = ({ text }: { text: string }) => (
  <p className="anim-bubble-pop w-fit max-w-[42ch] rounded-[22px] rounded-bl-[6px] bg-surface px-4.5 py-3 text-[16.5px] leading-snug shadow-card">
    <span className="sr-only">Гость: </span>
    {text}
  </p>
);

/** Варианты: после ответа верный отмечен галочкой, выбранный неверный — крестиком. Клавиши 1–3. */
export function Choices({ options, done, onAnswer }: { options: Option[]; done: Verdict | null; onAnswer: (v: Verdict) => void }) {
  const [picked, setPicked] = useState<number | null>(null);
  const pick = (i: number) => {
    if (picked !== null || done || !options[i]) return;
    setPicked(i);
    onAnswer({ ok: !!options[i].ok, why: options[i].why });
  };
  useKeys((k) => pick(Number(k) - 1));
  return (
    <div role="group" aria-label="Варианты" className="flex flex-col gap-2.5">
      {options.map((o, i) => {
        const right = picked !== null && !!o.ok;
        const wrong = picked === i && !o.ok;
        return (
          <button
            key={o.text}
            type="button"
            onClick={() => pick(i)}
            disabled={picked !== null}
            className={cx(
              "flex min-h-[60px] items-center gap-3 rounded-[20px] px-4 py-3.5 text-left text-[16px] leading-snug font-semibold transition-[background-color,opacity,transform] duration-300 active:scale-[0.985]",
              right ? "bg-accent text-accent-ink" : wrong ? "bg-brand-900 text-on-brand" : "bg-surface shadow-card enabled:hover:bg-surface-sunken",
              picked !== null && !right && !wrong && "opacity-45",
            )}
          >
            <span className="min-w-0 flex-1">{o.text}</span>
            {right && <Check className="size-5 shrink-0" weight="bold" aria-label="Верный ответ" />}
            {wrong && <X className="size-5 shrink-0" weight="bold" aria-label="Твой ответ" />}
            {picked === null && <kbd aria-hidden className="hidden text-[12.5px] font-semibold text-ink-subtle lg:inline">{i + 1}</kbd>}
          </button>
        );
      })}
    </div>
  );
}

function useKeys(on: (key: string) => void) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || document.querySelector('[role="dialog"]')) return;
      if (/^[1-9]$/.test(e.key)) on(e.key);
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  });
}

/** Шкала времени: доплата меняется под пальцем, потом проверка. */
export function Hours({ s, done, onAnswer }: Props<"hours">) {
  const tiers = s.edge === "early" ? EARLY_TIERS : LATE_TIERS;
  const from = tiers[0].from;
  const to = tiers[tiers.length - 1].to;
  const [h, setH] = useState(s.start);
  const t = tierAt(s.edge, h);
  const at = ((h - from) / (to - from)) * 100;
  return (
    <>
      <Guest text={s.guest} />
      <Title>{s.q}</Title>
      <div className="rounded-[28px] bg-surface p-5 shadow-card sm:p-6">
        <p aria-hidden className="font-display text-[60px] leading-none font-bold tracking-tight tabular-nums sm:text-[76px]">{hhmm(h)}</p>
        <p key={t.fee} className="anim-why mt-2 text-[17px] font-semibold text-ink-muted" aria-live="polite">{t.fee}</p>
        <div className="relative mt-6 h-12">
          <div aria-hidden className="absolute inset-x-0 top-1/2 flex h-3 -translate-y-1/2 gap-1">
            {tiers.map((x) => (
              <span key={x.from} className={cx("rounded-full transition-colors duration-300", x === t ? "bg-accent" : "bg-line-strong")} style={{ flexGrow: x.to - x.from, flexBasis: 0 }} />
            ))}
          </div>
          <span aria-hidden className="pointer-events-none absolute top-1/2 size-9 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-surface bg-ink shadow-pop transition-[left] duration-100" style={{ left: `calc(18px + (100% - 36px) * ${at / 100})` }} />
          <input
            type="range"
            min={from}
            max={to}
            step={0.5}
            value={h}
            disabled={!!done}
            onChange={(e) => setH(Number(e.target.value))}
            aria-label="Время"
            aria-valuetext={`${hhmm(h)}, ${lower(t.fee)}`}
            className="absolute inset-0 size-full cursor-grab opacity-0 active:cursor-grabbing"
          />
        </div>
        <div aria-hidden className="flex justify-between text-[13px] font-semibold tabular-nums text-ink-subtle">
          <span>{hhmm(from)}</span>
          <span>{hhmm(to)}</span>
        </div>
      </div>
      {!done && (
        <Button size="lg" className="w-full sm:w-auto sm:self-end" onClick={() => onAnswer({ ok: h === s.target, why: h === s.target ? s.why : `Верное время — ${hhmm(s.target)}. ${s.why}` })}>
          Предложить {hhmm(h)}
        </Button>
      )}
    </>
  );
}
