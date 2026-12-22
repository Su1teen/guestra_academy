import { useEffect, useMemo, useState, type ReactNode } from "react";
import type { DayStep, Option } from "@/data/day";
import { EARLY_TIERS, LATE_TIERS } from "@/data/day";
import { hhmm, shuffled, tierAt } from "@/engine/day";
import { SwipeCard } from "@/features/discover/SwipeCard";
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
            aria-valuetext={`${hhmm(h)}, ${t.fee.toLowerCase()}`}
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

/** Порядок: нажимай карточки по очереди. Нажатие на поставленную возвращает её обратно. */
export function Order({ s, done, onAnswer }: Props<"order">) {
  const pool = useMemo(() => shuffled(s.items), [s.items]);
  const [placed, setPlaced] = useState<string[]>([]);
  const put = (x: string) => {
    if (done) return;
    const next = placed.includes(x) ? placed.filter((p) => p !== x) : [...placed, x];
    setPlaced(next);
    if (next.length === s.items.length) {
      const ok = next.every((p, i) => p === s.items[i]);
      onAnswer({ ok, why: s.why });
    }
  };
  const shown = done ? s.items : placed;
  return (
    <>
      <Title>{s.q}</Title>
      <ol aria-label="Твой порядок" className="flex flex-col gap-2">
        {s.items.map((_, i) => {
          const x = shown[i];
          const moved = done && placed[i] !== x;
          return (
            <li key={i} className="flex items-center gap-3">
              <span className="w-5 shrink-0 text-center text-[15px] font-bold tabular-nums text-ink-subtle">{i + 1}</span>
              {x ? (
                <button type="button" onClick={() => put(x)} disabled={!!done} aria-label={done ? x : `${i + 1}. ${x}. Убрать`} className={cx("anim-pop-in flex min-h-12 flex-1 items-center gap-2 rounded-[16px] px-4 py-2.5 text-left text-[15.5px] leading-snug font-semibold", done && !moved ? "bg-accent text-accent-ink" : "bg-brand-900 text-on-brand")}>
                  <span className="flex-1">{x}</span>
                  {done && !moved && <Check className="size-4.5 shrink-0" weight="bold" aria-hidden />}
                </button>
              ) : (
                <span aria-hidden className="min-h-12 flex-1 rounded-[16px] border-2 border-dashed border-line-strong" />
              )}
            </li>
          );
        })}
      </ol>
      {!done && (
        <div role="group" aria-label="Что дальше?" className="flex flex-wrap gap-2">
          {pool.filter((x) => !placed.includes(x)).map((x) => (
            <button key={x} type="button" onClick={() => put(x)} className="min-h-12 rounded-[16px] bg-surface px-4 py-2.5 text-left text-[15.5px] leading-snug font-semibold shadow-card transition-transform active:scale-[0.97] hover:bg-surface-sunken">
              {x}
            </button>
          ))}
        </div>
      )}
    </>
  );
}

/** Найти лишнюю фразу в разговоре. */
export function Spot({ s, done, onAnswer }: Props<"spot">) {
  const [picked, setPicked] = useState<number | null>(null);
  const pick = (i: number) => {
    if (done || picked !== null || !s.lines[i]) return;
    setPicked(i);
    onAnswer({ ok: i === s.wrong, why: s.why });
  };
  useKeys((k) => pick(Number(k) - 1));
  return (
    <>
      <Title>{s.q}</Title>
      <div role="group" aria-label="Фразы администратора" className="flex flex-col items-end gap-2.5">
        {s.lines.map((l, i) => {
          const hit = !!done && i === s.wrong;
          return (
            <button key={l} type="button" disabled={!!done} onClick={() => pick(i)} style={{ animationDelay: `${i * 140}ms` }} className={cx("anim-bubble-pop-r max-w-[88%] rounded-[22px] rounded-br-[6px] px-4.5 py-3.5 text-left text-[16.5px] leading-snug font-medium transition-colors duration-300", hit ? "bg-accent text-accent-ink" : picked === i ? "bg-brand-900 text-on-brand" : "bg-surface shadow-card enabled:hover:bg-surface-sunken")}>
              <span className={cx(hit && "line-through decoration-2")}>{l}</span>
              {hit && <span className="mt-1 block text-[14px] font-bold">Цифры — на конверте, а не вслух</span>}
            </button>
          );
        })}
      </div>
    </>
  );
}

/** Выбрать всё нужное. */
export function Pick({ s, done, onAnswer }: Props<"pick">) {
  const [on, setOn] = useState<string[]>([]);
  const need = s.options.filter((o) => o.ok).length;
  return (
    <>
      <Title>{s.q}</Title>
      <div role="group" aria-label="Варианты" className="grid gap-2 sm:grid-cols-2">
        {s.options.map((o) => {
          const sel = on.includes(o.text);
          return (
            <button key={o.text} type="button" aria-pressed={sel} disabled={!!done || (!sel && on.length >= need)} onClick={() => setOn(sel ? on.filter((x) => x !== o.text) : [...on, o.text])} className={cx("flex min-h-[56px] items-center gap-3 rounded-[18px] px-4 py-3 text-left text-[16px] leading-snug font-semibold transition-colors duration-300", done ? (o.ok ? "bg-accent text-accent-ink" : sel ? "bg-brand-900 text-on-brand" : "bg-surface opacity-45") : sel ? "bg-brand-900 text-on-brand" : "bg-surface shadow-card hover:bg-surface-sunken disabled:opacity-60")}>
              <span className="flex-1">{o.text}</span>
              {(done ? o.ok : sel) && <Check className="size-5 shrink-0" weight="bold" aria-hidden />}
              {done && sel && !o.ok && <X className="size-5 shrink-0" weight="bold" aria-hidden />}
            </button>
          );
        })}
      </div>
      {!done && (
        <div className="flex items-center justify-end gap-3">
          <span className="text-[14px] font-semibold tabular-nums text-ink-subtle" aria-live="polite">{on.length} из {need}</span>
          <Button size="lg" disabled={on.length !== need} onClick={() => onAnswer({ ok: on.every((x) => s.options.find((o) => o.text === x)?.ok), why: s.why })}>Проверить</Button>
        </div>
      )}
    </>
  );
}

/** Свайп гостей: ответ сразу на карточке, следующая — по кнопке. */
export function Swipe({ s, done, onAnswer }: Props<"swipe">) {
  const [i, setI] = useState(0);
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [misses, setMisses] = useState(0);
  const c = s.cards[i];
  const pick = (yes: boolean) => {
    const ok = yes === c.ok;
    if (!ok) setMisses(misses + 1);
    setVerdict({ ok, why: c.why });
  };
  const next = () => {
    if (i === s.cards.length - 1) return onAnswer({ ok: misses === 0, why: "Три условия экспресса: согласие, почта и оплата заранее." });
    setVerdict(null);
    setI(i + 1);
  };
  return (
    <>
      <div className="flex items-start justify-between gap-4">
        <Title>{s.q}</Title>
        <span className="pt-2 text-[14px] font-semibold whitespace-nowrap tabular-nums text-ink-subtle">{i + 1} из {s.cards.length}</span>
      </div>
      <div className="relative h-[230px] sm:h-[250px]">
        {s.cards[i + 1] && <div aria-hidden className="absolute inset-0 translate-y-2.5 scale-[0.95] rounded-[30px] bg-surface opacity-60 shadow-card" />}
        {verdict || done ? (
          <div key="v" className="anim-pop-in absolute inset-0 flex flex-col justify-center rounded-[30px] bg-brand-900 p-7 text-on-brand" aria-live="polite">
            <p className="text-[15px] font-semibold opacity-75">{c.who}</p>
            <p className="mt-1 font-display text-[26px] font-bold">{c.ok ? s.yes : s.no}</p>
            <p className="mt-2 text-[16px] leading-snug opacity-90">{c.why}</p>
          </div>
        ) : (
          <SwipeCard key={i} yes={s.yes} no={s.no} onPick={pick} className="absolute inset-0 flex cursor-grab flex-col justify-center rounded-[30px] bg-surface p-7 shadow-pop active:cursor-grabbing">
            <p className="font-display text-[24px] leading-tight font-bold">{c.who}</p>
            <p className="mt-2.5 text-[17px] leading-snug text-ink-muted">{c.text}</p>
          </SwipeCard>
        )}
      </div>
      {!done &&
        (verdict ? (
          <Button size="lg" autoFocus className="w-full" onClick={next}>{i === s.cards.length - 1 ? "Готово" : "Следующий гость"}</Button>
        ) : (
          <div className="grid grid-cols-2 gap-2.5">
            <button type="button" onClick={() => pick(false)} className="h-14 rounded-full bg-surface text-[16px] font-semibold shadow-card transition-transform active:scale-95 hover:bg-surface-sunken">{s.no}</button>
            <button type="button" onClick={() => pick(true)} className="h-14 rounded-full bg-brand-900 text-[16px] font-semibold text-on-brand transition-transform active:scale-95">{s.yes}</button>
          </div>
        ))}
    </>
  );
}

export function Bill({ s, done, onAnswer }: Props<"bill">) {
  return (
    <>
      <div className="w-full max-w-[380px] rounded-[22px] bg-surface p-5 shadow-card">
        <h2 className="text-[15px] font-bold">Счёт, номер 208 <span className="font-medium text-ink-subtle">(пример)</span></h2>
        <dl className="mt-3 flex flex-col gap-2 text-[15.5px]">
          {s.rows.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 border-b border-dashed border-line-strong pb-2"><dt className="text-ink-muted">{k}</dt><dd className="font-semibold tabular-nums">{v}</dd></div>
          ))}
          <div className="flex justify-between gap-4 text-[17px] font-bold"><dt>К оплате</dt><dd className="tabular-nums">89 500 ₸</dd></div>
        </dl>
      </div>
      <Guest text={s.guest} />
      <Title>{s.q}</Title>
      <Choices options={s.options} done={done} onAnswer={onAnswer} />
    </>
  );
}
