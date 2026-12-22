import { useEffect, useState, type ReactNode } from "react";
import { Navigate, useNavigate, useParams } from "react-router";
import { DAY, DAY_NEXT, DAY_ROLE, DAY_SOURCES, FINAL, type DayStep, type SourceId } from "@/data/day";
import { DAY_STEPS, dayResult } from "@/engine/day";
import { lessons } from "@/data/lessons";
import { Stage, StageSteps } from "@/features/discover/Stage";
import { reduced } from "@/features/start/chat";
import { startPath } from "@/features/path/startPath";
import { usePath } from "@/features/path/pathStore";
import { WaterOrb } from "@/ui/WaterOrb";
import { Button, cx } from "@/ui/primitives";
import { ArrowRight, BookOpen, Briefcase, ChevronRight, GraduationCap, RotateCcw, X } from "@/ui/icons";
import { useDay, type Feel } from "./dayStore";
import { Bill, Choices, Guest, Hours, Order, Pick, Spot, Swipe, Title, type Verdict } from "./games";
import { SourceLine, SourcesSheet } from "./Sources";

/** «Один день на ресепшне»: пробная смена, с которой начинается Академия. */
export function DayPage() {
  const { role } = useParams();
  const hasAccount = usePath((s) => !!s.account);
  if (!hasAccount) return <Navigate to="/start" replace />;
  if (role !== DAY_ROLE) return <Navigate to="/day/fo" replace />;
  return <DayScreen />;
}

function DayScreen() {
  const nav = useNavigate();
  const at = useDay((s) => s.at);
  const go = useDay((s) => s.go);
  const [src, setSrc] = useState<SourceId | "all" | null>(null);
  const over = at >= DAY_STEPS.length;
  const step = DAY_STEPS[Math.min(at, DAY_STEPS.length - 1)];
  const next = () => {
    go(at + 1);
    window.scrollTo({ top: 0 });
  };
  const finish = () => {
    useDay.getState().finish();
    next();
  };
  const time = over ? "20:00" : step.time;
  return (
    <Stage
      photo={over ? "/assets/photos/stock-reception-lobby.webp" : step.photo}
      aside={
        <>
          <div className="mb-3 flex items-end justify-between gap-3">
            <p key={time} className="anim-why font-display text-[52px] leading-none font-bold tracking-tight tabular-nums">{time}</p>
            <p className="pb-1 text-[14px] font-semibold text-ink-muted">{over ? "Смена закончена" : "Идёт смена"}</p>
          </div>
          <StageSteps items={DAY.map((c, i) => ({ id: c.id, label: c.title, meta: c.time, state: over || i < step.chapter ? "done" : i === step.chapter ? "now" : "next" }))} />
        </>
      }
      header={
        <>
          <button type="button" onClick={() => nav(useDay.getState().doneAt ? "/discover" : "/")} aria-label="Закрыть" className="-ml-2 grid size-11 shrink-0 place-items-center rounded-full text-ink-muted hover:bg-surface-muted hover:text-ink">
            <X className="size-5" />
          </button>
          <span key={time} className="anim-why w-11 shrink-0 text-[15px] font-bold tabular-nums lg:hidden">{time}</span>
          <Progress at={over ? DAY_STEPS.length : at} />
          <button type="button" onClick={() => setSrc("all")} aria-label="Стандарты смены" className="-mr-2 grid size-11 shrink-0 place-items-center rounded-full text-ink-muted hover:bg-surface-muted hover:text-ink">
            <BookOpen className="size-5" />
          </button>
        </>
      }
    >
      <main key={over ? "end" : step.id} className="anim-screen mx-auto flex min-h-[calc(100dvh-56px)] w-full max-w-[640px] flex-col px-5">
        {over ? <DayEnd onSource={setSrc} /> : step.kind === "final" ? <Final onDone={finish} onSource={setSrc} /> : <Step s={step} onNext={next} onSource={setSrc} />}
      </main>
      <SourcesSheet open={src} onClose={() => setSrc(null)} />
    </Stage>
  );
}

/** Полоска по частям смены: видно, сколько осталось до конца части и дня. */
function Progress({ at }: { at: number }) {
  let from = 0;
  return (
    <div className="flex flex-1 gap-1.5" role="progressbar" aria-label="Смена" aria-valuemin={0} aria-valuemax={DAY_STEPS.length} aria-valuenow={at}>
      {DAY.map((c) => {
        const start = from;
        from += c.steps.length;
        const done = Math.max(0, Math.min(1, (at - start) / c.steps.length));
        return (
          <span key={c.id} className="h-1.5 overflow-hidden rounded-full bg-line-strong" style={{ flexGrow: c.steps.length, flexBasis: 0 }}>
            <span className="block h-full rounded-full bg-accent transition-[width] duration-500" style={{ width: `${done * 100}%` }} />
          </span>
        );
      })}
    </div>
  );
}

function Step({ s, onNext, onSource }: { s: DayStep; onNext: () => void; onSource: (id: SourceId) => void }) {
  const [done, setDone] = useState<Verdict | null>(null);
  const answer = (v: Verdict) => {
    useDay.getState().answer(s.id, v.ok);
    setDone(v);
  };
  if (s.kind === "scene") return <Scene s={s} onNext={onNext} />;
  if (s.kind === "theory")
    return (
      <>
        <div className="my-auto flex flex-col gap-6 py-8">
          <div className="flex items-end gap-3">
            <WaterOrb size={52} face interactive={false} mood="happy" className="shrink-0" />
            <p className="anim-bubble-pop rounded-[20px] rounded-bl-[6px] bg-surface px-4 py-2.5 text-[15.5px] shadow-card">Запомни три вещи</p>
          </div>
          <h1 className="font-display text-[34px] leading-[1.06] font-bold tracking-tight text-balance sm:text-[44px]">{s.title}</h1>
          <dl className="flex flex-col gap-4">
            {s.points.map(([t, x], i) => (
              <div key={t} className="anim-rise border-t border-line-strong pt-4" style={{ animationDelay: `${150 + i * 130}ms` }}>
                <dt className="text-[18px] font-bold">{t}</dt>
                <dd className="mt-0.5 text-[16.5px] leading-snug text-ink-muted">{x}</dd>
              </div>
            ))}
          </dl>
          <SourceLine ids={s.sources ?? []} onOpen={onSource} className="text-ink-muted" />
        </div>
        <Foot><Button size="lg" className="w-full" onClick={onNext}>Дальше</Button></Foot>
      </>
    );
  if (s.kind === "guess") return <GuessStep s={s} onNext={onNext} />;
  if (s.kind === "final") return null;
  return (
    <>
      <div className="flex flex-col gap-5 pt-4 pb-8 sm:pt-8 lg:my-auto">
        {s.kind === "choice" && (
          <>
            {s.guest && <Guest text={s.guest} />}
            <Title>{s.q}</Title>
            <Choices options={s.options} done={done} onAnswer={answer} />
          </>
        )}
        {s.kind === "hours" && <Hours s={s} done={done} onAnswer={answer} />}
        {s.kind === "order" && <Order s={s} done={done} onAnswer={answer} />}
        {s.kind === "spot" && <Spot s={s} done={done} onAnswer={answer} />}
        {s.kind === "pick" && <Pick s={s} done={done} onAnswer={answer} />}
        {s.kind === "swipe" && <Swipe s={s} done={done} onAnswer={answer} />}
        {s.kind === "bill" && <Bill s={s} done={done} onAnswer={answer} />}
      </div>
      {done && <VerdictBar v={done} sources={s.sources ?? []} onNext={onNext} onSource={onSource} />}
    </>
  );
}

/** Начало части смены. На телефоне фото во весь верх, на ПК оно уже слева. */
function Scene({ s, onNext }: { s: Extract<DayStep, { kind: "scene" }>; onNext: () => void }) {
  return (
    <>
      <div className="-mx-5 h-[44dvh] min-h-[220px] overflow-hidden rounded-b-[32px] bg-video-bg lg:hidden">
        <img src={s.photo} alt="" className="anim-photo-in size-full object-cover" />
      </div>
      <div className="flex flex-col pt-6 pb-6 lg:my-auto lg:py-10">
        <p className="font-display text-[22px] font-bold tabular-nums text-ink-subtle lg:text-[26px]">{s.time}</p>
        <h1 className="mt-1 font-display text-[36px] leading-[1.04] font-bold tracking-tight text-balance sm:text-[46px] lg:text-[56px]">{s.title}</h1>
        <p className="mt-4 max-w-[46ch] text-[17px] leading-relaxed text-ink-muted lg:text-[19px]">{s.text}</p>
        <div className="mt-8 hidden lg:block"><Button size="lg" iconRight={ArrowRight} onClick={onNext}>{s.cta}</Button></div>
      </div>
      <Foot className="lg:hidden"><Button size="lg" className="w-full" onClick={onNext}>{s.cta}</Button></Foot>
    </>
  );
}

/** Вопрос до смены: без оценки. Ответ человек найдёт сам по ходу дня. */
function GuessStep({ s, onNext }: { s: Extract<DayStep, { kind: "guess" }>; onNext: () => void }) {
  const [picked, setPicked] = useState<number | null>(null);
  const pick = (i: number) => {
    if (picked !== null) return;
    setPicked(i);
    useDay.getState().answer(s.id, !!s.options[i].ok);
    window.setTimeout(onNext, reduced() ? 0 : 480);
  };
  return (
    <div className="my-auto flex flex-col gap-6 py-8">
      <div className="flex items-end gap-3">
        <WaterOrb size={44} face interactive={false} mood={picked === null ? "idle" : "happy"} className="shrink-0" />
        <p className="rounded-[20px] rounded-bl-[6px] bg-surface px-4 py-2.5 text-[15.5px] shadow-card">Как думаешь?</p>
      </div>
      <Title>{s.q}</Title>
      <div role="group" aria-label="Варианты" className="flex flex-col gap-2.5">
        {s.options.map((o, i) => (
          <button key={o.text} type="button" onClick={() => pick(i)} aria-pressed={picked === i} className={cx("min-h-[60px] rounded-[20px] px-4 py-3.5 text-left text-[16.5px] font-semibold transition-[background-color,transform] duration-300 active:scale-[0.985]", picked === i ? "bg-brand-900 text-on-brand" : "bg-surface shadow-card hover:bg-surface-sunken")}>
            {o.text}
          </button>
        ))}
      </div>
    </div>
  );
}

const Foot = ({ children, className }: { children: ReactNode; className?: string }) => (
  <div className={cx("sticky bottom-0 -mx-5 mt-auto bg-canvas/85 px-5 pt-3 pb-[max(16px,env(safe-area-inset-bottom))] backdrop-blur-xl", className)}>{children}</div>
);

/** Разбор ответа: снизу, под большим пальцем. */
function VerdictBar({ v, sources, onNext, onSource, label = "Дальше" }: { v: Verdict; sources: SourceId[]; onNext: () => void; onSource: (id: SourceId) => void; label?: string }) {
  // Плашка стоит внизу экрана: докручиваем, чтобы она не закрывала выбранный ответ.
  useEffect(() => {
    window.scrollTo({ top: document.documentElement.scrollHeight, behavior: reduced() ? "auto" : "smooth" });
  }, []);
  return (
    <div role="status" className={cx("anim-rise sticky bottom-3 z-10 mt-auto mb-3 rounded-[28px] p-5 shadow-pop", v.ok ? "bg-accent text-accent-ink" : "bg-surface text-ink")}>
      <p className="font-display text-[20px] font-bold">{v.ok ? "Верно" : "Почти"}</p>
      <p className="mt-1 text-[16px] leading-snug">{v.why}</p>
      <SourceLine ids={sources} onOpen={onSource} className="mt-1" />
      <Button size="lg" ref={(b) => b?.focus({ preventScroll: true })} className="mt-3 w-full" onClick={onNext}>{label}</Button>
    </div>
  );
}

/** Конец смены: ошибки возвращаются в конец очереди, пока не получится. */
function Final({ onDone, onSource }: { onDone: () => void; onSource: (id: SourceId) => void }) {
  const [queue, setQueue] = useState(() => {
    const seen = useDay.getState().final;
    const left = FINAL.filter((f) => !(f.id in seen));
    return left.length ? left : FINAL.slice(-1);
  });
  const [n, setN] = useState(0);
  const [done, setDone] = useState<Verdict | null>(null);
  const f = queue[0];
  const next = () => {
    const rest = done?.ok ? queue.slice(1) : [...queue.slice(1), f];
    if (!rest.length) return onDone();
    setQueue(rest);
    setDone(null);
    setN(n + 1);
    window.scrollTo({ top: 0 });
  };
  return (
    <>
      <div key={n} className="anim-screen flex flex-col gap-5 pt-4 pb-8 sm:pt-8 lg:my-auto">
        <p className="text-[14.5px] font-semibold text-ink-muted">{queue.length > 1 ? `Осталось ${queue.length}` : "Последняя ситуация"}</p>
        <Title>{f.q}</Title>
        <Choices
          options={f.options}
          done={done}
          onAnswer={(v) => {
            useDay.getState().answerFinal(f.id, v.ok);
            setDone(v);
          }}
        />
      </div>
      {done && <VerdictBar v={done} sources={f.sources} onNext={next} onSource={onSource} label={done.ok ? "Дальше" : "Понятно, вернусь к этому"} />}
    </>
  );
}

const FEEL: { v: Feel; label: string; text: string }[] = [
  { v: "yes", label: "Да, моё", text: "Отлично. Академия начинается с первого урока о гостях." },
  { v: "maybe", label: "Пока не понимаю", text: "Это нормально. Один урок или живая вакансия прояснят больше, чем раздумья." },
  { v: "no", label: "Не моё", text: "Тоже результат: за десять минут, а не за год. Посмотри другие направления." },
];

function DayEnd({ onSource }: { onSource: (id: SourceId) => void }) {
  const nav = useNavigate();
  const { first, final, feel, setFeel, restart } = useDay();
  const r = dayResult(first, final);
  const [cheer, setCheer] = useState(!reduced());
  useEffect(() => {
    const t = window.setTimeout(() => setCheer(false), 2600);
    return () => clearTimeout(t);
  }, []);
  const lesson = lessons.find((l) => l.id === DAY_NEXT.lessons[0])!;
  const pick = (v: Feel) => {
    setFeel(v);
    if (v === "yes") startPath(DAY_ROLE);
  };
  const chosen = FEEL.find((f) => f.v === feel);
  return (
    <div className="flex flex-col gap-8 py-8 lg:my-auto">
      <div>
        <WaterOrb size={84} face interactive={false} mood={cheer ? "celebrate" : "happy"} />
        <h1 className="mt-5 font-display text-[38px] leading-[1.04] font-bold tracking-tight text-balance sm:text-[50px]">Первая смена позади</h1>
        <p className="mt-3 max-w-[48ch] text-[17px] leading-relaxed text-ink-muted">Выезд со счётом, просьбы «пораньше» и «попозже», заселение автобуса. Так и проходит день администратора.</p>
      </div>

      <dl className="flex flex-col gap-3 rounded-[28px] bg-surface p-5 shadow-card sm:p-6">
        <Meter label="До смены" n={r.before} of={3} />
        <Meter label="Те же вопросы в конце" n={r.after} of={3} strong />
        <Meter label="Задания с первого раза" n={r.first} of={r.tasks} />
      </dl>

      <section aria-labelledby="feel-t">
        <h2 id="feel-t" className="font-display text-[26px] font-bold tracking-tight">Ну как, твоё?</h2>
        <div role="group" aria-labelledby="feel-t" className="mt-3 grid gap-2 sm:grid-cols-3">
          {FEEL.map((f) => (
            <button key={f.v} type="button" aria-pressed={feel === f.v} onClick={() => pick(f.v)} className={cx("min-h-13 rounded-[18px] px-4 py-3 text-[15.5px] font-semibold transition-colors active:scale-[0.98]", feel === f.v ? "bg-brand-900 text-on-brand" : "bg-surface shadow-card hover:bg-surface-sunken")}>{f.label}</button>
          ))}
        </div>
        {chosen && (
          <div key={chosen.v} className="anim-rise mt-5" aria-live="polite">
            <p className="text-[16.5px] leading-snug text-ink-muted">{chosen.text}</p>
            <div className="mt-4 flex flex-col gap-2.5">
              {chosen.v === "no" ? (
                <Go primary icon={RotateCcw} title="Другие направления" text="Выбрать заново" onClick={() => nav("/discover/directions")} />
              ) : (
                <>
                  <Go primary icon={GraduationCap} title={lesson.title} text={"Первый урок Академии"} onClick={() => nav(`/learning/lesson/${lesson.id}`)} />
                  <Go icon={Briefcase} title="Вакансии на ресепшне" text="Посмотреть, кто сейчас ищет людей" onClick={() => nav("/talent?tab=all&dept=fo")} />
                </>
              )}
            </div>
          </div>
        )}
      </section>

      <footer className="border-t border-line-strong pt-5 text-[14px] text-ink-muted">
        <h2 className="font-semibold text-ink">Источники</h2>
        {r.again.length > 0 && <p className="mt-1">Стоит перечитать: {r.again.join(", ")}.</p>}
        <ul className="mt-1">
          {DAY_SOURCES.map((x) => (
            <li key={x.id}>
              <button type="button" onClick={() => onSource(x.id)} className="min-h-10 text-left underline underline-offset-4 hover:text-ink">{x.title}, стандарт {x.id}, версия {x.version} от {x.date}</button>
            </li>
          ))}
        </ul>
        <p className="mt-3">Это знакомство с профессией, а не квалификация. В каждом отеле свои доплаты и правила.</p>
        <button type="button" onClick={restart} className="mt-2 inline-flex min-h-11 items-center gap-2 font-semibold text-ink-muted hover:text-ink">
          <RotateCcw className="size-4" /> Пройти смену ещё раз
        </button>
      </footer>
    </div>
  );
}

function Meter({ label, n, of, strong }: { label: string; n: number; of: number; strong?: boolean }) {
  return (
    <div className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1.5">
      <dt className="text-[15.5px] text-ink-muted">{label}</dt>
      <dd className="text-[16px] font-bold tabular-nums">{n} из {of}</dd>
      <span aria-hidden className="col-span-2 flex gap-1">
        {Array.from({ length: of }, (_, i) => (
          <span key={i} className={cx("h-2 flex-1 rounded-full", i < n ? cx("anim-pop-in", strong ? "bg-accent" : "bg-ink") : "bg-line-strong")} style={{ animationDelay: `${200 + i * 90}ms` }} />
        ))}
      </span>
    </div>
  );
}

function Go({ icon: I, title, text, onClick, primary }: { icon: typeof Briefcase; title: string; text: string; onClick: () => void; primary?: boolean }) {
  return (
    <button type="button" onClick={onClick} className={cx("group flex min-h-[72px] items-center gap-4 rounded-[24px] p-4 text-left transition-transform active:scale-[0.985]", primary ? "bg-accent text-accent-ink" : "bg-surface shadow-card hover:bg-surface-sunken")}>
      <I className="size-6 shrink-0" aria-hidden />
      <span className="min-w-0 flex-1">
        <span className="block text-[17px] leading-snug font-bold">{title}</span>
        <span className="block text-[14px] opacity-80">{text}</span>
      </span>
      <ChevronRight className="size-5 shrink-0 transition-transform group-hover:translate-x-0.5" aria-hidden />
    </button>
  );
}
