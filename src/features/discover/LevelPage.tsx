import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router";
import {
  BIG5_PAIRS,
  CHARACTER_FACT,
  TYPE_FACT,
  VALUES_FACT,
  CITIES,
  CONDITIONS,
  DSPHERES,
  LEVELS,
  LIKERT,
  MAX_STRENGTHS,
  MAX_TOP_VALUES,
  PROFESSIONS,
  STRENGTHS,
  TYPE_INFO,
  VALUE_CARDS,
  VALUE_INFO,
  levelById,
  type Level,
  type LevelId,
  type Profession,
} from "@/data/discovery";
import type { RoleId } from "@/data/paths";
import {
  NOT_A_VERDICT,
  archetypeFromCode,
  doneCount,
  fits as fitsOf,
  insight,
  interestItemsFor,
  interimType,
  interimValue,
  isOpen,
  likeDeck,
  matchDelta,
  matches as matchesOf,
  nextLevel,
  openFits,
  riasecScores,
  topFive,
  topSpheres,
  topTypes,
} from "@/engine/discovery";
import { useApp } from "@/store/store";
import { usePath } from "@/features/path/pathStore";
import { useGuide, newId } from "@/features/guide/guideStore";
import { useRhythm } from "@/features/rhythm/rhythmStore";
import { applyNote, importantCards, useDiscovery } from "./discoveryStore";
import { Famous, GrowthTree, ProfRow, Road, Teaser, Unlocks, money, profPay, profPhoto, profWord } from "./parts";
import { Chips, reduced, Words } from "@/features/start/chat";
import { WaterOrb } from "@/ui/WaterOrb";
import { Button, cx } from "@/ui/primitives";
import { ArrowLeft, ArrowRight, Heart, Lock, Plus, RotateCcw, Send, X } from "@/ui/icons";

/**
 * Один уровень «Открытий» (1–2 минуты): вопросы с промежуточным выводом → (уровень 2 — лайки профессий) →
 * «уровень пройден» → вывод: кто ты, известные люди, мэтчи, пятёрка профессий с вакансиями, что откроется дальше.
 */
type Phase = "intro" | "play" | "likes" | "levelup" | "result";

export function LevelPage() {
  const { level: id } = useParams();
  const L = id ? levelById[id as LevelId] : undefined;
  const hasAccount = usePath((s) => !!s.account);
  const done = useDiscovery((s) => (L ? !!s.done[L.id] : false));
  const sparkDone = useDiscovery((s) => !!s.done.spark);
  if (!hasAccount) return <Navigate to="/start" replace />;
  if (!L) return <Navigate to="/discover" replace />;
  return <LevelScreen key={L.id} L={L} initial={done ? "result" : L.id === "spark" && !sparkDone ? "play" : "intro"} />;
}

function LevelScreen({ L, initial }: { L: Level; initial: Phase }) {
  const nav = useNavigate();
  const [phase, setPhase] = useState<Phase>(initial);
  const d = useDiscovery();
  const [openedBefore, setOpenedBefore] = useState(0);

  const finish = () => {
    setOpenedBefore(PROFESSIONS.filter((p) => isOpen(useDiscovery.getState(), p)).length);
    d.finish(L.id);
    afterLevel(L);
    setPhase(reduced() ? "result" : "levelup");
    window.scrollTo({ top: 0 });
  };
  const close = () => nav(phase === "result" || !usePath.getState().active.length ? "/discover" : "/");

  return (
    <div className="relative min-h-dvh overflow-x-clip bg-canvas text-ink">
      {phase !== "levelup" && (
        <header className="fixed inset-x-0 top-0 z-20 bg-canvas/80 backdrop-blur-xl">
          <div className="mx-auto flex h-14 w-full max-w-[640px] items-center gap-3 px-4">
            <button type="button" onClick={close} aria-label="Закрыть" className="grid size-10 shrink-0 place-items-center rounded-full text-ink-muted hover:bg-surface-muted hover:text-ink">
              <X className="size-5" />
            </button>
            <p className="min-w-0 flex-1 truncate text-[13.5px] font-semibold text-ink-muted">
              Уровень {L.n} из {LEVELS.length} · {L.title}
            </p>
            <Link to="/discover" className="h-10 shrink-0 rounded-full px-3 pt-[9px] text-[13.5px] font-semibold text-ink-muted hover:bg-surface-muted hover:text-ink">
              Мой портрет
            </Link>
          </div>
        </header>
      )}
      <main key={phase} className="anim-screen mx-auto flex min-h-dvh w-full max-w-[640px] flex-col px-5 pb-12 pt-20">
        {phase === "intro" && <Intro L={L} onStart={() => setPhase("play")} />}
        {phase === "play" && <Play L={L} onDone={() => (L.id === "code" ? setPhase("likes") : finish())} />}
        {phase === "likes" && <LikeDeck onDone={finish} />}
        {phase === "levelup" && <LevelUp L={L} openedBefore={openedBefore} onNext={() => setPhase("result")} />}
        {phase === "result" && (
          <Result
            L={L}
            onRetake={() => {
              d.retake(L.id);
              setPhase("play");
            }}
          />
        )}
      </main>
    </div>
  );
}

/** После уровня: Coach открывает тред с одним вопросом; на уровне 2 появляется сервис-характер. */
function afterLevel(L: Level) {
  const d = useDiscovery.getState();
  const ins = insight(L.id, d);
  const g = useGuide.getState();
  const tid = g.create("orient", `Открытие: ${L.title}`, { discovery: L.id });
  g.push(tid, {
    id: newId("m"),
    from: "guide",
    at: new Date().toISOString(),
    blocks: [
      ...(ins
        ? [
            {
              kind: "text" as const,
              text: `${ins.kicker}: ${ins.headline.charAt(0).toLowerCase()}${ins.headline.slice(1)}.`,
            },
          ]
        : []),
      { kind: "text" as const, text: L.ask },
      { kind: "text" as const, text: "Ответь как хочешь — я пойму и учту." },
    ],
  });
  const p = usePath.getState();
  const sc = riasecScores(d);
  if (L.id === "code" && sc && !p.portraitDone)
    p.finishPortrait({
      id: archetypeFromCode(topTypes(sc)),
      axes: { P: 0, L: 0, D: 0, C: 0 },
    });
}

const COUNT: Record<LevelId, string> = {
  spark: `${interestItemsFor("spark").length} занятий`,
  code: `${interestItemsFor("code").length} занятий и 6 профессий`,
  values: `${VALUE_CARDS.length} карточек`,
  strengths: "Три коротких выбора",
  character: `${BIG5_PAIRS.length} пар — выбери, что ближе`,
};

function Intro({ L, onStart }: { L: Level; onStart: () => void }) {
  return (
    <section className="flex flex-1 flex-col items-center justify-center text-center">
      <WaterOrb size={120} face mood="happy" interactive={false} />
      <p className="mt-6 text-[13.5px] font-semibold text-ink-subtle">
        Уровень {L.n} · {L.minutes}
      </p>
      <h1 className="mt-1 font-display text-[36px] leading-tight font-bold tracking-tight sm:text-[44px]">{L.title}</h1>
      <p className="mt-3 max-w-[30ch] text-[17px] text-ink-muted">Откроется: {L.promise.charAt(0).toLowerCase() + L.promise.slice(1)}</p>
      <p className="mt-1 text-[14px] text-ink-subtle">{COUNT[L.id]}</p>
      <Button size="lg" className="mt-8 w-full max-w-[320px]" onClick={onStart}>
        Начать
      </Button>
    </section>
  );
}

// ── Вопросы ──────────────────────────────────────────────────────────────────

function Play({ L, onDone }: { L: Level; onDone: () => void }) {
  const d = useDiscovery();
  if (L.id === "spark" || L.id === "code") {
    return (
      <Likert
        title="Тебе бы понравилось…"
        items={interestItemsFor(L.id).map((i) => ({ id: i.id, text: i.text }))}
        scale={LIKERT}
        value={d.interests}
        onAnswer={(k, v) =>
          d.patch({
            interests: { ...useDiscovery.getState().interests, [k]: v },
          })
        }
        variant={L.id === "code" ? "scale" : "list"}
        interim={L.id === "code" ? () => <InterimType /> : undefined}
        fact={() => TYPE_FACT[interimType(useDiscovery.getState())?.type ?? "S"]}
        onDone={onDone}
      />
    );
  }
  if (L.id === "character") {
    return (
      <Likert
        title="Ты скорее…"
        variant="poles"
        items={BIG5_PAIRS.map((p) => ({
          id: p.a.id,
          text: p.a.text,
          b: p.b.text,
        }))}
        scale={POLES}
        value={Object.fromEntries(BIG5_PAIRS.filter((p) => d.big5[p.a.id] !== undefined).map((p) => [p.a.id, 4 - d.big5[p.a.id]]))}
        onAnswer={(id, v) => {
          // v: 0 — точно верхнее утверждение, 4 — точно нижнее. Верхнее получает 4 − v, нижнее — v.
          const p = BIG5_PAIRS.find((x) => x.a.id === id)!;
          d.patch({
            big5: {
              ...useDiscovery.getState().big5,
              [p.a.id]: 4 - v,
              [p.b.id]: v,
            },
          });
        }}
        interim={() => <InterimCharacter />}
        fact={() => CHARACTER_FACT}
        onDone={onDone}
      />
    );
  }
  if (L.id === "values") return <ValueSort onDone={onDone} />;
  return <StrengthPick onDone={onDone} />;
}

const POLES = ["Точно верхнее", "Скорее верхнее", "Посередине", "Скорее нижнее", "Точно нижнее"];

/** Промежуточный вывод посреди уровня: по центру экрана, с фактом внизу. */
function Interim({ kicker, title, children, fact, onNext }: { kicker: string; title: string; children?: ReactNode; fact?: string; onNext: () => void }) {
  return (
    <section className="flex flex-1 flex-col">
      <div className="my-auto py-6">
        <div className="anim-rise flex items-center gap-3">
          <WaterOrb size={44} face interactive={false} mood="celebrate" />
          <p className="text-[14px] font-semibold text-ink-muted">{kicker}</p>
        </div>
        <h1 className="anim-rise mt-5 font-display text-[32px] leading-[1.08] font-bold tracking-tight text-balance sm:text-[38px]" style={{ animationDelay: "120ms" }}>
          {title}
        </h1>
        <div className="mt-5">{children}</div>
        {fact && (
          <p className="anim-rise mt-6 rounded-[20px] border border-dashed border-line-strong px-4 py-3.5 text-[14.5px] leading-snug text-ink-muted" style={{ animationDelay: "700ms" }}>
            <b className="font-semibold text-ink">Факт.</b> {fact}
          </p>
        )}
      </div>
      <div className="flex justify-end pt-4">
        <Button size="lg" onClick={onNext} iconRight={ArrowRight}>
          Дальше
        </Button>
      </div>
    </section>
  );
}
function InterimType() {
  const t = interimType(useDiscovery.getState());
  if (!t) return null;
  return (
    <>
      <p className="anim-rise text-[16.5px] text-ink-muted" style={{ animationDelay: "200ms" }}>
        {TYPE_INFO[t.type].line} Похоже, это зажигало и их:
      </p>
      <Famous type={t.type} className="mt-4" />
    </>
  );
}
function InterimCharacter() {
  const b = useDiscovery.getState().big5;
  const e = b["t-E1"] ?? 2;
  const a = b["t-A2"] ?? 2;
  return (
    <ul className="flex flex-col gap-2">
      {[e >= 3 ? "Ты заряжаешься от людей" : e <= 1 ? "Ты бережёшь энергию для главного" : "Ты можешь и с людьми, и в тишине", a >= 3 ? "Людям с тобой тепло" : "Ты умеешь стоять на своём"].map((x, i) => (
        <li key={x} className="anim-rise rounded-[18px] bg-surface px-4 py-3 text-[16px] font-semibold shadow-card" style={{ animationDelay: `${250 + i * 180}ms` }}>
          {x}
        </li>
      ))}
    </ul>
  );
}

/** Одно утверждение на экран, пять ответов, автопереход. Клавиши 1–5, ← назад. Посередине — промежуточный вывод. */
function Likert({
  title,
  items,
  scale,
  value,
  onAnswer,
  onDone,
  interim,
  fact,
  variant = "list",
}: {
  title: string;
  items: { id: string; text: string; b?: string }[];
  scale: string[];
  value: Record<string, number>;
  onAnswer: (id: string, v: number) => void;
  onDone: () => void;
  interim?: () => ReactNode;
  fact?: () => string;
  variant?: "list" | "scale" | "poles";
}) {
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const half = Math.floor(items.length / 2);
  const [showInterim, setShowInterim] = useState(false);
  const [seenInterim, setSeenInterim] = useState(false);
  const item = items[i];
  const pick = (v: number) => {
    if (picked !== null || !item || showInterim) return;
    onAnswer(item.id, v);
    setPicked(v);
    window.setTimeout(
      () => {
        setPicked(null);
        if (i === items.length - 1) return onDone();
        if (interim && !seenInterim && i + 1 === half) setShowInterim(true);
        setI(i + 1);
      },
      reduced() ? 0 : 520,
    );
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (showInterim || e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const n = Number(e.key);
      if (n >= 1 && n <= 5) pick(n - 1);
      if (e.key === "ArrowLeft" && i > 0) setI(i - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });
  if (showInterim && interim) {
    return (
      <Interim
        kicker={`Половина пройдена · ${half} из ${items.length}`}
        title={title.startsWith("Тебе") ? `Пока ты — ${TYPE_INFO[interimType(useDiscovery.getState())?.type ?? "S"].name}` : "Уже кое-что видно"}
        fact={fact?.()}
        onNext={() => {
          setShowInterim(false);
          setSeenInterim(true);
        }}
      >
        {interim()}
      </Interim>
    );
  }
  if (!item) return null;
  return (
    <section className="flex flex-1 flex-col">
      <div className="flex items-center gap-3">
        <button
          type="button"
          disabled={i === 0}
          onClick={() => setI(i - 1)}
          aria-label="Предыдущий вопрос"
          className="grid size-9 place-items-center rounded-full text-ink-muted hover:bg-surface-muted disabled:opacity-0"
        >
          <ArrowLeft className="size-4" />
        </button>
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-line-strong" role="progressbar" aria-valuemin={0} aria-valuemax={items.length} aria-valuenow={i} aria-label="Прогресс уровня">
          <span className="block h-full rounded-full bg-accent transition-[width] duration-700" style={{ width: `${(i / items.length) * 100}%` }} />
        </div>
        <span className="w-14 text-right text-[13px] font-semibold tabular-nums text-ink-subtle">
          {i + 1} из {items.length}
        </span>
      </div>
      <div className="mt-6 flex min-h-[44px] items-center gap-3">
        <WaterOrb size={40} face interactive={false} mood={picked !== null && picked >= 3 ? "happy" : "idle"} />
        <p className="text-[14.5px] font-semibold text-ink-muted">{title}</p>
      </div>
      {variant === "list" && (
        <>
          <h1 key={item.id} className="anim-rise mt-6 min-h-[3.6em] font-display text-[27px] leading-[1.15] font-bold tracking-tight text-balance sm:text-[32px]">
            {item.text}
          </h1>
          <div className="mt-4 flex flex-col gap-2" role="group" aria-label="Ответ">
            {scale.map((label, v) => {
              const on = picked === v || (picked === null && value[item.id] === v);
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => pick(v)}
                  aria-pressed={on}
                  className={cx(
                    "flex min-h-[52px] items-center gap-3 rounded-[18px] px-4 text-left text-[16px] font-semibold transition-[background-color,transform] duration-300 active:scale-[0.98]",
                    on ? "scale-[1.02] bg-brand-900 text-on-brand" : "bg-surface text-ink shadow-card hover:bg-surface-sunken",
                  )}
                >
                  <span aria-hidden className={cx("grid shrink-0 place-items-center rounded-full border-2", on ? "border-on-brand" : "border-line-strong")} style={{ width: 14 + v * 3, height: 14 + v * 3 }}>
                    {on && <span className="size-1.5 rounded-full bg-on-brand" />}
                  </span>
                  {label}
                  <kbd aria-hidden className="ml-auto hidden text-[12px] font-semibold text-ink-subtle sm:inline">
                    {v + 1}
                  </kbd>
                </button>
              );
            })}
          </div>
        </>
      )}
      {variant === "scale" && (
        <div className="my-auto py-6">
          <div key={item.id} className="anim-card-in grid min-h-[200px] place-items-center rounded-[30px] bg-brand-900 p-7 text-center text-on-brand shadow-pop">
            <h1 className="font-display text-[27px] leading-[1.15] font-bold tracking-tight text-balance sm:text-[32px]">{item.text}</h1>
          </div>
          <div className="mt-8 flex items-center justify-between gap-1" role="group" aria-label="Ответ">
            {scale.map((label, v) => {
              const on = picked === v || (picked === null && value[item.id] === v);
              const size = 40 + v * 7;
              return (
                <button key={label} type="button" onClick={() => pick(v)} aria-pressed={on} aria-label={label} className="grid size-[72px] place-items-center rounded-full active:scale-90">
                  <span
                    className={cx(
                      "rounded-full border-[3px] transition-[background-color,transform] duration-300",
                      on ? "scale-110 border-accent bg-accent" : v < 2 ? "border-ink-subtle/60 bg-surface" : v === 2 ? "border-line-strong bg-surface" : "border-accent bg-surface",
                    )}
                    style={{ width: size, height: size }}
                  />
                </button>
              );
            })}
          </div>
          <div aria-hidden className="mt-2 flex justify-between text-[13px] font-semibold text-ink-muted">
            <span>{scale[0]}</span>
            <span>{scale[scale.length - 1]}</span>
          </div>
        </div>
      )}
      {variant === "poles" && (
        <PolesSlider
          key={item.id}
          a={item.text}
          b={item.b ?? ""}
          scale={scale}
          saved={value[item.id]}
          picked={picked}
          onPick={pick}
        />
      )}
    </section>
  );
}

/** Мобильный горизонтальный слайдер между двумя полюсами: можно тянуть пальцем, тапнуть точку или саму карточку. */
function PolesSlider({
  a,
  b,
  scale,
  saved,
  picked,
  onPick,
}: {
  a: string;
  b: string;
  scale: readonly string[];
  saved?: number;
  picked: number | null;
  onPick: (v: number) => void;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<number | null>(null);
  const dragging = useRef(false);
  const moved = useRef(false);

  const active = drag !== null ? Math.round(drag) : picked !== null ? picked : saved ?? null;
  const pos = drag !== null ? drag : active !== null ? active : 2;
  const pct = (pos / 4) * 100;
  const fillLeft = Math.min(50, pct);
  const fillWidth = Math.abs(pct - 50);

  const valueFromClientX = (clientX: number) => {
    const el = trackRef.current;
    if (!el) return 2;
    const rect = el.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    return ratio * 4;
  };

  return (
    <div className="anim-rise my-auto flex flex-col gap-3 py-4">
      <button
        type="button"
        onClick={() => onPick(0)}
        className={cx(
          "rounded-[22px] p-4 text-left transition-[background-color,transform,box-shadow] duration-200 active:scale-[0.99] sm:p-5",
          active !== null && active < 2
            ? active === 0
              ? "bg-brand-900 text-on-brand shadow-pop"
              : "bg-surface text-ink ring-2 ring-accent shadow-card"
            : "bg-surface text-ink shadow-card",
        )}
      >
        <span className={cx("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11.5px] font-bold", active === 0 ? "bg-white/15 text-on-brand" : "bg-surface-muted text-ink-muted")}>
          ← Первое
        </span>
        <span className="mt-2 block font-display text-[20px] leading-snug font-bold tracking-tight sm:text-[24px]">{a}</span>
      </button>

      <button
        type="button"
        onClick={() => onPick(4)}
        className={cx(
          "rounded-[22px] p-4 text-left transition-[background-color,transform,box-shadow] duration-200 active:scale-[0.99] sm:p-5",
          active !== null && active > 2
            ? active === 4
              ? "bg-brand-900 text-on-brand shadow-pop"
              : "bg-surface text-ink ring-2 ring-accent shadow-card"
            : "bg-surface text-ink shadow-card",
        )}
      >
        <span className={cx("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11.5px] font-bold", active === 4 ? "bg-white/15 text-on-brand" : "bg-surface-muted text-ink-muted")}>
          Второе →
        </span>
        <span className="mt-2 block font-display text-[20px] leading-snug font-bold tracking-tight sm:text-[24px]">{b}</span>
      </button>

      <div className="mt-2 rounded-[24px] bg-surface px-5 pb-5 pt-4 shadow-card">
        <p className="text-center text-[13.5px] font-semibold text-ink-muted">
          {active !== null ? scale[active] : "Потяни ползунок или нажми точку"}
        </p>

        <div
          ref={trackRef}
          role="group"
          aria-label="Ответ"
          className="relative mt-4 flex h-14 touch-none select-none items-center"
          onPointerDown={(e) => {
            dragging.current = true;
            moved.current = false;
            (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
            setDrag(valueFromClientX(e.clientX));
          }}
          onPointerMove={(e) => {
            if (!dragging.current) return;
            moved.current = true;
            setDrag(valueFromClientX(e.clientX));
          }}
          onPointerUp={(e) => {
            if (!dragging.current) return;
            dragging.current = false;
            const snapped = Math.round(valueFromClientX(e.clientX));
            setDrag(null);
            onPick(snapped);
          }}
          onPointerCancel={() => {
            dragging.current = false;
            setDrag(null);
          }}
        >
          {/* Base track */}
          <div aria-hidden className="pointer-events-none absolute inset-x-3 h-2.5 rounded-full bg-surface-sunken ring-1 ring-line" />
          {/* Active fill from center */}
          <div
            aria-hidden
            className="pointer-events-none absolute h-2.5 rounded-full bg-accent transition-[left,width] duration-75"
            style={{
              left: `calc(12px + (100% - 24px) * ${fillLeft / 100})`,
              width: `calc((100% - 24px) * ${fillWidth / 100})`,
            }}
          />

          {/* 5 accessible stop buttons */}
          <div className="relative z-10 flex w-full items-center justify-between">
            {scale.map((label, v) => {
              const on = active === v;
              return (
                <button
                  key={label}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onPick(v);
                  }}
                  aria-pressed={on}
                  aria-label={label}
                  className="grid size-12 place-items-center rounded-full"
                >
                  <span
                    className={cx(
                      "rounded-full border-2 transition-transform duration-150",
                      on
                        ? "size-4 scale-110 border-accent bg-accent"
                        : v === 2
                          ? "size-3 border-line-strong bg-surface"
                          : "size-3.5 border-line-strong bg-surface",
                    )}
                  />
                </button>
              );
            })}
          </div>

          {/* Draggable thumb */}
          <div
            aria-hidden
            className={cx(
              "pointer-events-none absolute top-1/2 z-20 grid size-9 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-[3px] border-surface shadow-pop transition-[transform,background-color] duration-150",
              drag !== null ? "scale-115 bg-brand-900" : active !== null ? "bg-brand-900" : "bg-ink-muted",
            )}
            style={{ left: `calc(24px + (100% - 48px) * ${pct / 100})` }}
          >
            <span className="size-2.5 rounded-full bg-accent" />
          </div>
        </div>

        <div aria-hidden className="mt-1 flex items-center justify-between text-[12px] font-semibold text-ink-subtle">
          <span>← Первое</span>
          <span>50/50</span>
          <span>Второе →</span>
        </div>
      </div>
    </div>
  );
}

/** Карточка, которую можно смахнуть: вправо — да, влево — нет. Кнопки и стрелки работают так же. */
function SwipeCard({ onPick, children, className }: { onPick: (yes: boolean) => void; children: ReactNode; className?: string }) {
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
        {dx > 30 ? "Да" : "Нет"}
      </span>
    </div>
  );
}

function PickButtons({ no, yes, onPick }: { no: string; yes: string; onPick: (yes: boolean) => void }) {
  return (
    <div className="mt-5 flex items-center justify-center gap-3">
      <button type="button" onClick={() => onPick(false)} className="inline-flex h-14 items-center gap-2 rounded-full bg-surface px-5 text-[15px] font-semibold shadow-card active:scale-95">
        <X className="size-5" /> {no}
      </button>
      <button type="button" onClick={() => onPick(true)} className="inline-flex h-14 items-center gap-2 rounded-full bg-accent px-6 text-[15px] font-semibold text-accent-ink shadow-card active:scale-95">
        <Heart className="size-5" weight="fill" /> {yes}
      </button>
    </div>
  );
}

function DeckHead({ i, n, text }: { i: number; n: number; text: string }) {
  return (
    <div className="flex items-end justify-between gap-3">
      <div className="flex items-end gap-3">
        <WaterOrb size={40} face interactive={false} mood="idle" />
        <p className="pb-1 text-[15px] font-semibold text-ink-muted">{text}</p>
      </div>
      <span className="pb-1 text-[13px] font-semibold tabular-nums text-ink-subtle">
        {Math.min(i + 1, n)} из {n}
      </span>
    </div>
  );
}

/** Ценности: смахни «важно / не очень» (посередине — что уже на первом месте), потом выбери три главных. */
function ValueSort({ onDone }: { onDone: () => void }) {
  const d = useDiscovery();
  const [i, setI] = useState(0);
  const [interim, setInterim] = useState(false);
  const half = VALUE_CARDS.length / 2;
  const card = VALUE_CARDS[i];
  if (interim) {
    const v = interimValue(d);
    return (
      <Interim
        kicker={`Половина пройдена · ${half} из ${VALUE_CARDS.length}`}
        title={v ? `Пока на первом месте — ${VALUE_INFO[v].name.toLowerCase()}` : "Уже кое-что видно"}
        fact={VALUES_FACT}
        onNext={() => setInterim(false)}
      >
        {v && (
          <p className="anim-rise text-[16.5px] text-ink-muted" style={{ animationDelay: "200ms" }}>
            Тебе важно, чтобы {VALUE_INFO[v].want}. Посмотрим, что скажут остальные карточки.
          </p>
        )}
      </Interim>
    );
  }
  if (card) {
    const pick = (yes: boolean) => {
      d.patch({
        values: {
          ...useDiscovery.getState().values,
          [card.id]: yes ? "yes" : "no",
        },
      });
      if (i + 1 === half) setInterim(true);
      setI(i + 1);
    };
    return (
      <section className="flex flex-1 flex-col">
        <DeckHead i={i} n={VALUE_CARDS.length} text="Это важно для тебя в работе?" />
        <div className="relative mt-6 h-[260px] sm:h-[300px]">
          {VALUE_CARDS[i + 1] && <div aria-hidden className="absolute inset-0 translate-y-2 scale-[0.95] rounded-[30px] bg-surface opacity-60 shadow-card" />}
          <SwipeCard key={card.id} onPick={pick} className="absolute inset-0 grid place-items-center rounded-[30px] bg-surface p-8 text-center shadow-pop">
            <p className="font-display text-[30px] leading-tight font-bold tracking-tight text-balance sm:text-[34px]">{card.text}</p>
          </SwipeCard>
        </div>
        <PickButtons no="Не очень" yes="Важно" onPick={pick} />
        <p className="mt-3 hidden text-center text-[13px] text-ink-subtle sm:block">Можно смахнуть или стрелками ← →</p>
      </section>
    );
  }
  const pool = importantCards(d).length >= MAX_TOP_VALUES ? importantCards(d) : VALUE_CARDS;
  return (
    <section className="flex flex-1 flex-col gap-5">
      <div className="flex items-end gap-3">
        <WaterOrb size={40} face interactive={false} mood="happy" />
        <p className="rounded-[18px] rounded-bl-[6px] bg-surface px-4 py-3 text-[16px] shadow-card">
          <Words text={`Самое трудное: оставь ${MAX_TOP_VALUES} главных.`} />
        </p>
      </div>
      <Chips options={pool.map((c) => ({ v: c.id, label: c.text }))} value={d.top} onChange={(v) => d.patch({ top: v.slice(-MAX_TOP_VALUES) })} />
      <div className="sticky bottom-4 flex items-center justify-end gap-3">
        <span className="text-[13px] font-semibold tabular-nums text-ink-subtle">
          {d.top.length} из {MAX_TOP_VALUES}
        </span>
        <Button size="lg" disabled={d.top.length < Math.min(MAX_TOP_VALUES, pool.length)} onClick={onDone}>
          Готово
        </Button>
      </div>
    </section>
  );
}

/** Сила и что реально: три коротких выбора на одном экране. */
function StrengthPick({ onDone }: { onDone: () => void }) {
  const d = useDiscovery();
  const r = d.reality;
  const set = (p: Partial<typeof r>) => d.patch({ reality: { ...useDiscovery.getState().reality, ...p } });
  return (
    <section className="flex flex-1 flex-col gap-6">
      <div className="flex items-end gap-3">
        <WaterOrb size={40} face interactive={false} mood="idle" />
        <p className="rounded-[18px] rounded-bl-[6px] bg-surface px-4 py-3 text-[16px] shadow-card">
          <Words text={`В чём ты силён(на)? До ${MAX_STRENGTHS}.`} />
        </p>
      </div>
      <Chips options={STRENGTHS.map((s) => ({ v: s.id, label: s.label }))} value={d.strengths} onChange={(v) => d.patch({ strengths: v.slice(-MAX_STRENGTHS) as typeof d.strengths })} />
      <Group title="Где хочешь работать?">
        <Chips options={CITIES.map((c) => ({ v: c, label: c }))} value={r.city ? [r.city] : []} onChange={(v) => set({ city: v.filter((x) => x !== r.city)[0] })} />
      </Group>
      <Group title="Что точно не хочешь?">
        <Chips options={CONDITIONS.map((c) => ({ v: c.id, label: c.label }))} value={r.not} onChange={(v) => set({ not: v as typeof r.not })} />
      </Group>
      <div className="sticky bottom-4 flex justify-end">
        <Button size="lg" disabled={!d.strengths.length} onClick={onDone}>
          Готово
        </Button>
      </div>
    </section>
  );
}
function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h2 className="mb-3 text-[14px] font-semibold text-ink-muted">{title}</h2>
      {children}
    </div>
  );
}

/** Уровень 2: пролайкай профессии. Лайки не меняют баллы — мэтч, когда нравится тебе и подходит по ответам. */
function LikeDeck({ onDone }: { onDone: () => void }) {
  const d = useDiscovery();
  const vacancies = useApp((s) => s.vacancies);
  const deck = useMemo(() => {
    const s = useDiscovery.getState();
    // карточки — из того, что откроется после этого уровня
    return likeDeck(openFits({ done: { ...s.done, code: "now" } }, fitsOf(s)));
  }, []);
  const [i, setI] = useState(0);
  const p = deck[i];
  const [intro, setIntro] = useState(true);
  if (intro) {
    return (
      <section className="flex flex-1 flex-col items-center justify-center text-center">
        <WaterOrb size={110} face mood="happy" interactive={false} />
        <h1 className="mt-6 font-display text-[32px] leading-tight font-bold tracking-tight sm:text-[38px]">Теперь — профессии</h1>
        <p className="mt-3 max-w-[30ch] text-[16.5px] text-ink-muted">Лайкай, что хочется попробовать. Нравится тебе и подходит по ответам — мэтч.</p>
        <Button size="lg" className="mt-8 w-full max-w-[320px]" onClick={() => setIntro(false)}>
          Смотреть {deck.length} {profWord(deck.length)}
        </Button>
      </section>
    );
  }
  if (!p) return <DeckEnd onDone={onDone} />;
  const pick = (yes: boolean) => {
    d.patch({
      likes: {
        ...useDiscovery.getState().likes,
        [p.id]: yes ? "like" : "skip",
      },
    });
    if (i < deck.length - 1) setI(i + 1);
    else onDone();
  };
  return (
    <section className="flex flex-1 flex-col">
      <DeckHead i={i} n={deck.length} text="Хочется попробовать?" />
      <div className="relative mx-auto mt-5 aspect-[4/5] max-h-[56dvh] w-full max-w-[420px]">
        {deck[i + 1] && <img src={profPhoto(deck[i + 1])} alt="" aria-hidden className="absolute inset-0 size-full translate-y-2 scale-[0.95] rounded-[30px] object-cover opacity-50" />}
        <SwipeCard key={p.id} onPick={pick} className="absolute inset-0 overflow-hidden rounded-[30px] bg-surface shadow-pop">
          <ProfCard p={p} pay={profPay(p, vacancies)} />
        </SwipeCard>
      </div>
      <PickButtons no="Не моё" yes="Хочу" onPick={pick} />
    </section>
  );
}
function DeckEnd({ onDone }: { onDone: () => void }) {
  useEffect(onDone, [onDone]);
  return null;
}
function ProfCard({ p, pay }: { p: Profession; pay: { min: number; max: number } | null }) {
  return (
    <figure className="relative size-full">
      <img src={profPhoto(p)} alt="" draggable={false} className="size-full object-cover" />
      <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent p-6 pt-28 text-white">
        <p className="text-[13px] font-semibold text-white/75">{DSPHERES[p.sphere].name}</p>
        <p className="mt-1 font-display text-[26px] leading-tight font-bold tracking-tight">{p.title}</p>
        <p className="mt-1.5 text-[15px] leading-snug text-white/85">{p.day}</p>
        {pay && <p className="mt-2 inline-block rounded-full bg-white/15 px-3 py-1 text-[13px] font-semibold backdrop-blur">{`${money(pay.min)} – ${money(pay.max)}`}</p>}
      </figcaption>
    </figure>
  );
}

// ── Уровень пройден ──────────────────────────────────────────────────────────

/** Короткий праздник между вопросами и выводом: что выросло и сколько открылось. Тап — дальше. */
function LevelUp({ L, openedBefore, onNext }: { L: Level; openedBefore: number; onNext: () => void }) {
  const d = useDiscovery();
  const opened = PROFESSIONS.filter((p) => isOpen(d, p)).length;
  const gained = Math.max(0, opened - (L.id === "spark" ? 0 : openedBefore));
  const last = !nextLevel(d);
  useEffect(() => {
    const t = window.setTimeout(onNext, 3200);
    return () => clearTimeout(t);
  }, [onNext]);
  return (
    <button type="button" onClick={onNext} className="fixed inset-0 z-30 grid place-items-center bg-brand-900 px-6 text-center text-on-brand" aria-label="Смотреть результат">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-0">
        {Array.from({ length: 22 }, (_, k) => (
          <span
            key={k}
            className="anim-confetti absolute top-10 size-2.5 rounded-[3px]"
            style={{
              left: `${3 + k * 4.4}%`,
              animationDelay: `${(k % 6) * 80}ms`,
              background: k % 3 ? "var(--color-accent)" : "white",
            }}
          />
        ))}
      </div>
      <span className="flex flex-col items-center">
        <span className="anim-levelup">
          <WaterOrb size={120} face mood="celebrate" interactive={false} />
        </span>
        <span className="anim-rise mt-6 text-[15px] font-semibold opacity-75" style={{ animationDelay: "250ms" }}>
          Уровень {L.n} из {LEVELS.length} пройден
        </span>
        <span className="anim-rise mt-1 font-display text-[44px] leading-none font-bold tracking-tight sm:text-[56px]" style={{ animationDelay: "400ms" }}>
          {last ? "Портрет готов!" : L.title}
        </span>
        {gained > 0 && (
          <span className="anim-pop mt-6 rounded-full bg-accent px-5 py-2.5 text-[18px] font-bold text-accent-ink" style={{ animationDelay: "900ms" }}>
            +{gained} {profWord(gained)} открыто
          </span>
        )}
        <span className="mt-8 flex w-[min(320px,80vw)] gap-1.5" aria-hidden>
          {LEVELS.map((l, i) => (
            <span key={l.id} className="h-2 flex-1 overflow-hidden rounded-full bg-white/20">
              <span
                className={cx("block h-full rounded-full bg-accent", l.id === L.id ? "anim-fill" : d.done[l.id] ? "" : "w-0")}
                style={{
                  width: d.done[l.id] && l.id !== L.id ? "100%" : undefined,
                  animationDelay: `${600 + i * 0}ms`,
                }}
              />
            </span>
          ))}
        </span>
        <span className="mt-8 text-[14px] font-semibold opacity-60">Нажми, чтобы посмотреть</span>
      </span>
    </button>
  );
}

// ── Вывод ────────────────────────────────────────────────────────────────────

function Result({ L, onRetake }: { L: Level; onRetake: () => void }) {
  const nav = useNavigate();
  const d = useDiscovery();
  const vacancies = useApp((s) => s.vacancies);
  const path = usePath();
  const ins = insight(L.id, d);
  const all = fitsOf(d);
  const five = topFive(all, d);
  const m = matchesOf(d, all);
  const [before] = useState(() => d.lastMatches);
  const delta = matchDelta(before, m.mutual);
  useEffect(() => {
    useDiscovery.getState().patch({ lastMatches: m.mutual.map((f) => f.prof.id) });
    // snapshot once per result
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const spheres = topSpheres(all);
  const next = nextLevel(d);
  const sc = riasecScores(d);
  const city = d.reality.city;

  const startPath = (id: string) => {
    const p = usePath.getState();
    // Two paths at most: a third choice replaces the second, the first one stays.
    if (p.choose(id as RoleId) === "full") {
      p.drop(p.active[1], "Выбрана другая профессия в «Открытиях»", false);
      usePath.getState().choose(id as RoleId);
    }
    usePath.getState().focus(id as RoleId);
    nav("/path");
  };
  const later = () => {
    if (next) {
      useRhythm.getState().push([
        {
          id: `discover:${next.id}`,
          kind: "step",
          personal: true,
          title: `Уровень ${next.n}: ${next.title}`,
          body: `${next.promise} · ${next.minutes}`,
          to: `/discover/${next.id}`,
          at: Date.now(),
        },
      ]);
    }
    nav(path.active.length ? "/" : "/discover");
  };
  const pointB = !next ? five.find((f) => f.prof.path) : undefined;

  return (
    <section className="flex flex-col gap-7">
      {/* 1. Что узнал о себе */}
      {ins && (
        <div className="anim-rise">
          <div className="flex items-center gap-3">
            <WaterOrb size={44} face interactive={false} mood="celebrate" />
            <p className="text-[14px] font-semibold text-ink-muted">{ins.kicker}</p>
          </div>
          <h1 className="mt-4 font-display text-[34px] leading-[1.06] font-bold tracking-tight text-balance sm:text-[42px]">{ins.headline}</h1>
          {ins.lines.map((x) => (
            <p key={x} className="mt-3 text-[16.5px] leading-snug text-ink-muted">
              {x}
            </p>
          ))}
          <p className="mt-3 text-[12.5px] leading-snug text-ink-subtle">
            {ins.basis}. {NOT_A_VERDICT}
          </p>
        </div>
      )}
      {(L.id === "spark" || L.id === "code") && sc && <Famous type={topTypes(sc, 1)[0]} />}

      {/* 2. Точка Б */}
      {pointB && (
        <div className="anim-rise rounded-[28px] bg-accent p-6 text-accent-ink" style={{ animationDelay: "200ms" }}>
          <p className="text-[13.5px] font-bold opacity-80">Твоя точка Б</p>
          <h2 className="mt-1 font-display text-[28px] leading-tight font-bold">{pointB.prof.title}</h2>
          <p className="mt-2 text-[15.5px]">{pointB.reasons[0] ?? pointB.prof.day}</p>
          <Button size="lg" className="mt-5 w-full" onClick={() => startPath(pointB.prof.id)}>
            Сделать первый шаг
          </Button>
        </div>
      )}

      {/* 5. Рост: дерево, что открылось, дорога к точке Б */}
      <div className="anim-rise rounded-[26px] bg-surface p-5 shadow-card" style={{ animationDelay: "420ms" }}>
        <h2 className="font-display text-[19px] font-bold">Твой рост</h2>
        <GrowthTree
          d={d}
          spheres={spheres}
          leaves={five.map((f) => ({
            id: f.prof.id,
            mutual: m.mutual.some((x) => x.prof.id === f.prof.id),
          }))}
          fresh={L.id}
          className="mt-2"
        />
        <Road d={d} className="mt-4" />
        <Unlocks d={d} vacancies={vacancies} className="mt-5" />
      </div>
      {next && <Teaser d={d} all={all} vacancies={vacancies} onOpen={() => nav(`/discover/${next.id}`)} />}

      {/* 6. Крючок */}
      <Hook next={next} d={d} onLater={later} />

      {/* 3. Мэтчи */}
      {L.id !== "spark" && Object.keys(d.likes).length > 0 && (
        <div className="anim-rise rounded-[26px] bg-surface p-5 shadow-card" style={{ animationDelay: "250ms" }}>
          <div className="flex items-center justify-between gap-3">
            <h2 className="inline-flex items-center gap-2 font-display text-[20px] font-bold">
              <Heart className="size-5 text-accent" weight="fill" /> Мэтчи: {m.mutual.length}
            </h2>
            {delta.added.length > 0 && before && <span className="anim-pop rounded-full bg-accent px-2.5 py-1 text-[12.5px] font-bold text-accent-ink">+{delta.added.length} новый</span>}
          </div>
          {m.mutual.length ? (
            <ul className="mt-3 flex flex-wrap gap-2">
              {m.mutual.map((f) => (
                <li key={f.prof.id} className={cx("rounded-full px-3.5 py-2 text-[14px] font-semibold", delta.added.some((x) => x.prof.id === f.prof.id) && before ? "bg-accent text-accent-ink" : "bg-surface-muted")}>
                  {f.prof.title}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-[14.5px]">Пока ни одного — ищем дальше.</p>
          )}
          {delta.lost.length > 0 && before && <p className="mt-3 text-[13.5px] text-ink-muted">Отошли на второй план: {delta.lost.map((p) => p.title).join(", ")}.</p>}
          {m.yours.length > 0 && <p className="mt-2 text-[13.5px] text-ink-muted">Нравится, но ответы пока сомневаются: {m.yours.map((f) => f.prof.title).join(", ")}.</p>}
        </div>
      )}

      {/* 4. Профессии */}
      <div className="anim-rise" style={{ animationDelay: "320ms" }}>
        <h2 className="font-display text-[22px] font-bold">{L.id === "spark" ? "Твои первые профессии" : "Твоя пятёрка"}</h2>
        <p className="mt-1 text-[13.5px] text-ink-subtle">Нажми, чтобы посмотреть описание и вакансии{city ? ` · ${city}` : ""}.</p>
        <ol className="mt-3 flex flex-col gap-2.5">
          {(L.id === "spark" ? five.slice(0, 3) : five).map((f, k) => (
            <ProfRow
              key={f.prof.id}
              f={f}
              n={k + 1}
              liked={d.likes[f.prof.id] === "like" && f.strength !== "look"}
              vacancies={vacancies}
              city={city}
              onPath={path.active[0] === f.prof.id ? undefined : () => startPath(f.prof.id)}
            />
          ))}
        </ol>
      </div>

      {/* 7. Своё слово */}
      <OwnWord L={L} />
      <button type="button" onClick={onRetake} className="mx-auto inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-ink-subtle hover:text-ink">
        <RotateCcw className="size-4" /> Пройти уровень заново
      </button>
    </section>
  );
}

/** Своё слово: свёрнуто в одну кнопку; человек дописывает, Coach пересказывает, что понял и что это меняет. */
function OwnWord({ L }: { L: Level }) {
  const [open, setOpen] = useState(false);
  const [t, setT] = useState("");
  const [reply, setReply] = useState<{ you: string; lines: string[] } | null>(null);
  const saved = useDiscovery((s) => s.notes[L.id]);
  const send = () => {
    const text = t.trim();
    if (!text) return;
    setReply({ you: text, lines: applyNote(L.id, text) });
    setT("");
  };
  if (!open && !reply) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="anim-rise flex items-center gap-3 rounded-[22px] bg-surface p-4 text-left shadow-card hover:bg-surface-sunken" style={{ animationDelay: "560ms" }}>
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-surface-muted">
          <Plus className="size-5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[15.5px] font-semibold">Добавить своё</span>
          <span className="block text-[13px] text-ink-muted">{saved ? "Ты уже писал(а) — можно дополнить" : "Что любишь или чего точно не хочешь"}</span>
        </span>
      </button>
    );
  }
  return (
    <div className="anim-rise rounded-[26px] bg-surface p-5 shadow-card">
      <h2 className="font-display text-[18px] font-bold">Твоё слово</h2>
      {saved && !reply && <p className="mt-3 whitespace-pre-line rounded-[16px] bg-surface-muted px-4 py-3 text-[14px] text-ink-muted">Ты писал(а): {saved}</p>}
      {reply && (
        <div className="mt-4 flex flex-col gap-3" aria-live="polite">
          <p className="anim-bubble-pop-r ml-auto w-fit max-w-[44ch] rounded-[20px] rounded-br-[6px] bg-brand-900 px-4 py-3 text-[15px] text-on-brand">{reply.you}</p>
          <div className="flex items-end gap-2.5">
            <WaterOrb size={36} face interactive={false} mood="happy" className="shrink-0" />
            <div className="flex flex-col gap-1.5">
              {reply.lines.map((x, k) => (
                <p key={k} className="anim-bubble-pop w-fit rounded-[18px] rounded-bl-[6px] bg-surface-muted px-4 py-2.5 text-[15px]" style={{ animationDelay: `${k * 300}ms` }}>
                  {x}
                </p>
              ))}
            </div>
          </div>
        </div>
      )}
      <form
        className="mt-4 flex items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
      >
        <label className="sr-only" htmlFor={`note-${L.id}`}>
          Своё слово
        </label>
        <textarea
          id={`note-${L.id}`}
          autoFocus={!reply}
          value={t}
          onChange={(e) => setT(e.target.value.slice(0, 400))}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              send();
            }
          }}
          rows={2}
          placeholder="Например: люблю готовить, но не хочу ночные смены"
          className="min-h-[52px] flex-1 resize-none rounded-[18px] bg-surface-muted px-4 py-3 text-[15.5px] outline-none placeholder:text-ink-subtle focus-visible:ring-3 focus-visible:ring-accent"
        />
        <button type="submit" disabled={!t.trim()} aria-label="Отправить" className="grid size-[52px] shrink-0 place-items-center rounded-full bg-ink text-canvas disabled:opacity-30">
          <Send className="size-5" />
        </button>
      </form>
    </div>
  );
}

function Hook({ next, d, onLater }: { next?: Level; d: Parameters<typeof doneCount>[0]; onLater: () => void }) {
  const nav = useNavigate();
  const vacancies = useApp((s) => s.vacancies);
  if (!next) {
    return (
      <div className="anim-rise rounded-[28px] bg-brand-900 p-6 text-on-brand" style={{ animationDelay: "500ms" }}>
        <p className="text-[13.5px] font-semibold opacity-75">Все {LEVELS.length} уровней</p>
        <h2 className="mt-1 font-display text-[26px] leading-tight font-bold">Полный портрет готов</h2>
        <p className="mt-2 text-[15px] opacity-85">Через полгода пройди код заново — посмотрим, что изменилось.</p>
        <Button size="lg" variant="secondary" className="mt-5 w-full" onClick={() => nav("/discover")}>
          Мой портрет
        </Button>
      </div>
    );
  }
  const unlock = PROFESSIONS.filter((p) => p.unlock === Math.max(1, doneCount(d)) + 1);
  const top = (ps: Profession[]) => Math.max(0, ...ps.map((p) => profPay(p, vacancies)?.max ?? 0));
  // зарплату показываем, только если следующий уровень правда открывает больше, чем уже открыто
  const pay = top(unlock) > top(PROFESSIONS.filter((p) => isOpen(d, p))) ? top(unlock) : 0;
  return (
    <div className="anim-rise rounded-[28px] bg-brand-900 p-6 text-on-brand" style={{ animationDelay: "500ms" }}>
      <p className="text-[13.5px] font-semibold opacity-75">
        Уровень {next.n} · {next.minutes}
      </p>
      <h2 className="mt-1 font-display text-[28px] leading-tight font-bold">{next.title}</h2>
      <p className="mt-2 text-[15.5px] opacity-85">{next.promise}</p>
      {unlock.length > 0 && (
        <p className="mt-3 inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-[14px] font-semibold">
          <Lock className="size-4" /> +{unlock.length} {profWord(unlock.length)}
          {pay > 0 ? ` · до ${money(pay)}` : ""}
        </p>
      )}
      <div className="mt-5 flex flex-col gap-2 sm:flex-row">
        <Button size="lg" variant="secondary" className="sm:flex-1" onClick={() => nav(`/discover/${next.id}`)}>
          Дальше · {next.minutes}
        </Button>
        <button type="button" onClick={onLater} className="h-12 rounded-full px-6 text-[15px] font-semibold text-on-brand/80 hover:bg-white/10 hover:text-on-brand">
          Потом
        </button>
      </div>
    </div>
  );
}
