import { useState } from "react";
import { EARLY_TIERS, GUESSES, LATE_TIERS, type DayStep, type ReadPage, type SourceId } from "@/data/day";
import { Bed, Briefcase, CalendarClock, Check, Clock, FileText, HandWaving, Key, PlayCircle, Users, Wrench, type AppIcon } from "@/ui/icons";
import { Button, cx } from "@/ui/primitives";
import { useDay } from "./dayStore";
import { SourceLine } from "./Sources";

/** Обучающая часть дня: чтение по одной мысли на экран и ролики с пересказом по-русски. */
export function Read({ s, onNext, onSource }: { s: Extract<DayStep, { kind: "read" }>; onNext: () => void; onSource: (id: SourceId) => void }) {
  const [i, setI] = useState(0);
  const p = s.pages[i];
  const last = i === s.pages.length - 1;
  const go = (n: number) => { setI(n); window.scrollTo({ top: 0 }); };
  return (
    <>
      <div className="flex flex-col gap-5 pt-3 pb-8 lg:my-auto">
        <div className="flex items-center justify-between gap-4">
          <p className="text-[15px] font-semibold text-ink-muted">{s.title}</p>
          <div className="flex gap-1.5" role="img" aria-label={`Страница ${i + 1} из ${s.pages.length}`}>
            {s.pages.map((x, k) => <span key={x.title} className={cx("h-2 rounded-full transition-[width,background-color] duration-500", k === i ? "w-6 bg-ink" : k < i ? "w-2 bg-ink" : "w-2 bg-line-strong")} />)}
          </div>
        </div>
        <article key={i} className="anim-screen flex flex-col gap-5" aria-live="polite">
          <Figure p={p} />
          <h1 className="font-display text-[30px] leading-[1.08] font-bold tracking-tight text-balance sm:text-[38px]">{p.title}</h1>
          <p className="max-w-[58ch] text-[17.5px] leading-[1.55] text-ink">{p.text}</p>
          {p.say && (
            <blockquote className="anim-bubble-pop w-fit max-w-[44ch] rounded-[22px] rounded-bl-[6px] bg-accent px-5 py-3.5 text-[17px] leading-snug font-semibold text-accent-ink" style={{ animationDelay: "260ms" }}>«{p.say}»</blockquote>
          )}
          {last && s.answers && <Recall id={s.answers} />}
          {last && <SourceLine ids={s.sources ?? []} onOpen={onSource} className="text-ink-muted" />}
        </article>
      </div>
      <Bar>
        {i > 0 && <Button size="lg" variant="secondary" onClick={() => go(i - 1)}>Назад</Button>}
        <Button size="lg" className="flex-1" onClick={() => (last ? onNext() : go(i + 1))}>{last ? "Понятно" : "Дальше"}</Button>
      </Bar>
    </>
  );
}

export const Bar = ({ children }: { children: React.ReactNode }) => (
  <div className="sticky bottom-0 z-10 -mx-5 mt-auto flex gap-2 bg-canvas/85 px-5 pt-3 pb-[max(16px,env(safe-area-inset-bottom))] backdrop-blur-xl">{children}</div>
);

/** Ответ, который человек дал до чтения, возвращается, когда правильный уже понятен. */
function Recall({ id }: { id: string }) {
  const first = useDay((s) => s.first);
  const g = GUESSES.find((x) => x.id === id);
  if (!g || !(id in first)) return null;
  const right = g.options.find((o) => o.ok)!;
  return (
    <p className="anim-rise flex items-start gap-3 rounded-[20px] bg-surface p-4 text-[16px] leading-snug shadow-card" style={{ animationDelay: "420ms" }}>
      <Check className="mt-0.5 size-5 shrink-0" weight="bold" aria-hidden />
      <span><b>{first[id] ? "Интуиция не подвела." : "Теперь ответ ясен."}</b> {g.q} {right.text}.</span>
    </p>
  );
}

function Figure({ p }: { p: ReadPage }) {
  if (p.photo) return <img src={p.photo} alt="" className="anim-photo-in h-[34dvh] max-h-[320px] min-h-[180px] w-full rounded-[28px] object-cover" />;
  return <div className="rounded-[28px] bg-surface p-5 shadow-card sm:p-7">{p.art === "dept" ? <Dept /> : p.art === "envelope" ? <Envelope /> : p.art === "tiers" ? <Tiers /> : <Rooms />}</div>;
}

const Cell = ({ icon: I, t, dim, i }: { icon: AppIcon; t: string; dim?: boolean; i: number }) => (
  <li className={cx("anim-rise flex items-center gap-3 rounded-[16px] px-3.5 py-3 text-[15px] font-semibold", dim ? "text-ink-muted" : "bg-accent-soft")} style={{ animationDelay: `${i * 80}ms` }}><I className="size-5 shrink-0" aria-hidden />{t}</li>
);
/** Схема отеля: что гость видит и что остаётся за стеной. */
function Dept() {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div><p className="mb-2 text-[15px] font-bold">Фронт: гость видит</p><ul className="flex flex-col gap-1.5"><Cell i={0} icon={HandWaving} t="Ресепшн" /><Cell i={1} icon={Users} t="Консьерж" /><Cell i={2} icon={CalendarClock} t="Бронирование" /><Cell i={3} icon={Briefcase} t="Багаж" /></ul></div>
      <div className="border-t-2 border-dashed border-line-strong pt-4 sm:border-t-0 sm:border-l-2 sm:pt-0 sm:pl-4"><p className="mb-2 text-[15px] font-bold text-ink-muted">Бэк: за стеной</p><ul className="grid grid-cols-2 gap-1.5 sm:grid-cols-1"><Cell dim i={4} icon={Bed} t="Горничные" /><Cell dim i={5} icon={Wrench} t="Инженеры" /><Cell dim i={6} icon={FileText} t="Бухгалтерия" /></ul></div>
    </div>
  );
}
/** Конверт с ключом: цифры видит только гость. */
function Envelope() {
  return (
    <div className="flex flex-col items-center gap-4 py-2 sm:flex-row sm:justify-center sm:gap-8" role="img" aria-label="Номер комнаты написан на конверте, вслух его не называют">
      <div className="relative h-[132px] w-[212px] rounded-[14px] bg-accent text-accent-ink">
        <div className="anim-rise absolute -top-3 left-6 grid h-20 w-[128px] place-items-center rounded-[12px] bg-brand-900 text-on-brand" style={{ animationDelay: "250ms" }}><Key className="size-7" aria-hidden /></div>
        <div className="absolute inset-x-0 bottom-0 flex h-[92px] items-end justify-between rounded-[14px] bg-accent p-4"><span className="text-[14px] font-semibold">Номер</span><span className="font-display text-[34px] leading-none font-bold tabular-nums">512</span></div>
      </div>
      <p className="relative rounded-[20px] bg-surface-muted px-5 py-3.5 text-[17px] font-semibold text-ink-muted"><span className="line-through decoration-2">«Ваш номер 512!»</span></p>
    </div>
  );
}
/** Две шкалы доплат: утром и после полудня. Значения — те же, что в задании. */
function Tiers() {
  const scale = (title: string, tiers: typeof EARLY_TIERS) => (
    <div>
      <p className="mb-2 flex items-center gap-2 text-[15px] font-bold"><Clock className="size-4.5" aria-hidden />{title}</p>
      <ul className="flex gap-1.5">
        {tiers.map((t, i) => (
          <li key={t.from} className={cx("anim-rise flex min-w-0 flex-1 flex-col rounded-[16px] px-3 py-3", t.tone === "free" ? "bg-accent text-accent-ink" : t.tone === "half" ? "bg-accent-soft" : "bg-surface-muted")} style={{ animationDelay: `${i * 90}ms` }}>
            <span className="text-[14px] font-bold tabular-nums">{t.from}–{t.to}</span>
            <span className="mt-1 text-[13.5px] leading-tight">{t.fee.replace("Бесплатно, если номер готов", "бесплатно").replace("Бесплатно или по карте гостя", "бесплатно").toLowerCase()}</span>
          </li>
        ))}
      </ul>
    </div>
  );
  return <div className="flex flex-col gap-5">{scale("Приехать раньше", EARLY_TIERS)}{scale("Уехать позже", LATE_TIERS)}<p className="text-[13.5px] text-ink-muted">Пример одного отеля: в каждом свои доплаты.</p></div>;
}
function Rooms() {
  const R = [["501", 1], ["502", 0], ["503", 2], ["504", 1], ["505", 0], ["506", 0], ["507", 1], ["508", 2]] as const;
  const T = ["занят", "готов", "убирают"];
  return (
    <ul className="grid grid-cols-4 gap-1.5 sm:gap-2" aria-label="Карта номеров">
      {R.map(([n, k], i) => <li key={n} className={cx("anim-rise rounded-[14px] px-2.5 py-3 sm:px-3.5", k === 1 ? "bg-accent text-accent-ink" : k === 2 ? "border-2 border-dashed border-line-strong" : "bg-surface-muted text-ink-subtle")} style={{ animationDelay: `${i * 50}ms` }}><span className="block font-display text-[19px] leading-none font-bold tabular-nums">{n}</span><span className="mt-1 block text-[12.5px]">{T[k]}</span></li>)}
    </ul>
  );
}

const mmss = (n: number) => `${Math.floor(n / 60)}:${String(n % 60).padStart(2, "0")}`;
/** Ролик открывается по нажатию: до этого ничего не загружается. */
export function Video({ s, onNext }: { s: Extract<DayStep, { kind: "video" }>; onNext: () => void }) {
  const [on, setOn] = useState(false);
  const v = s.video;
  return (
    <>
      <div className="flex flex-col gap-5 pt-3 pb-8 lg:my-auto">
        <div className="relative aspect-video overflow-hidden rounded-[28px] bg-video-bg shadow-pop">
          {on && v.file ? (
            <video src={v.file} poster={s.photo} title={v.original} className="absolute inset-0 size-full" controls autoPlay playsInline />
          ) : on ? (
            <iframe src={`https://www.youtube-nocookie.com/embed/${v.id}?autoplay=1&rel=0&modestbranding=1&playsinline=1`} title={v.original} className="absolute inset-0 size-full" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
          ) : (
            <button type="button" onClick={() => setOn(true)} aria-label={`Смотреть ролик, ${mmss(v.seconds)}`} className="group absolute inset-0 grid place-items-center">
              <img src={s.photo} alt="" className="absolute inset-0 size-full object-cover opacity-85 transition-transform duration-700 group-hover:scale-[1.03]" />
              <span className="glass relative inline-flex items-center gap-2.5 rounded-full px-6 py-3.5 text-[16px] font-semibold text-ink transition-transform group-hover:scale-[1.04]"><PlayCircle className="size-6" weight="fill" aria-hidden />Смотреть, {mmss(v.seconds)}</span>
            </button>
          )}
        </div>
        <h1 className="font-display text-[28px] leading-[1.1] font-bold tracking-tight text-balance sm:text-[36px]">{s.title}</h1>
        <p className="max-w-[58ch] text-[17px] leading-[1.5] text-ink">{s.text}</p>
        <section aria-labelledby="look-t">
          <h2 id="look-t" className="text-[16px] font-bold">О чём ролик</h2>
          <ul className="mt-2.5 flex flex-col gap-2.5">
            {s.look.map((x, i) => (
              <li key={x} className="anim-rise flex gap-3 text-[16.5px] leading-snug" style={{ animationDelay: `${150 + i * 110}ms` }}>
                <span aria-hidden className="mt-[7px] size-2.5 shrink-0 rounded-full bg-accent" />{x}
              </li>
            ))}
          </ul>
        </section>
        {v.id && <p className="text-[13.5px] text-ink-muted">
          Ролик на английском. <a href={`https://www.youtube.com/watch?v=${v.id}`} target="_blank" rel="noreferrer" className="font-semibold underline underline-offset-4 hover:text-ink">{v.author}, «{v.original}»</a>
        </p>}
      </div>
      <Bar><Button size="lg" className="flex-1" onClick={onNext}>Дальше</Button></Bar>
    </>
  );
}
