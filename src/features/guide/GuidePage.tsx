import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Briefcase,
  Building2,
  Check,
  ClipboardCheck,
  Compass,
  FileText,
  History,
  Microphone,
  Plus,
  Trash2,
  TrendUp,
  Wind,
  type AppIcon,
} from "@/ui/icons";
import { useApp } from "@/store/store";
import { cx } from "@/ui/primitives";
import { Drawer } from "@/ui/dialog";
import { WaterOrb, type OrbMood } from "@/ui/WaterOrb";
import { TOPICS, greeting, nudge, threadTitle, type GuideBlock, type GuideMsg, type GuideThread } from "@/engine/guide";
import { newId, useGuide } from "./guideStore";
import { contextualReply } from "./contextualReply";
import { usePath } from "../path/pathStore";
import { CoachMemory } from "./CoachMemory";
import { useRhythm } from "../rhythm/rhythmStore";
import { solvedSpheres } from "@/engine/today";

/*
 * Navigator — the student's career guide (docs/handoff/PHASE-8.md).
 * One water orb, one conversation at a time, history on the side (desktop) or in a sheet (phone).
 * Answers come from engine/guide.ts and are revealed with a short typing animation;
 * the orb thinks while the answer is prepared and «speaks» while it types.
 */

const ICON: Record<string, AppIcon> = {
  orient: Compass,
  jobs: Briefcase,
  skills: TrendUp,
  cv: FileText,
  interview: Microphone,
  exam: ClipboardCheck,
  calm: Wind,
  onboard: Building2,
};

const now = () => new Date().toISOString();
const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function GuidePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const s = useApp();
  const path = usePath();
  const threads = useGuide((g) => g.threads);
  const create = useGuide((g) => g.create);
  const push = useGuide((g) => g.push);
  const thread = threads.find((t) => t.id === id);
  const [mood, setMood] = useState<OrbMood>("idle");
  const [typing, setTyping] = useState<{ msgId: string; chars: number; total: number } | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const busy = mood !== "idle";
  const [params] = useSearchParams();
  const asked = useRef("");

  // an unknown id (deleted thread) falls back to a fresh start
  useEffect(() => {
    if (id && !thread) navigate("/guide", { replace: true });
  }, [id, thread, navigate]);

  const send = (input: string) => {
    const textIn = input.trim();
    if (!textIn || busy) return;
    let tid = thread?.id;
    const context = thread?.context ?? (params.get("lesson") ? { lessonId: params.get("lesson")! } : undefined);
    const r = contextualReply(s, path, thread, textIn, context, { caseSpheres: solvedSpheres(useRhythm.getState().cases) });
    if (!tid) {
      tid = create(r.topic, context?.lessonId ? "Урок · " + (s.lessons.find((l) => l.id === context.lessonId)?.title ?? "Материал") : threadTitle(r.topic, textIn), context);
      navigate(`/guide/${tid}`, { replace: !!id });
    }
    push(tid, { id: newId("m"), from: "me", at: now(), blocks: [{ kind: "text", text: textIn }] });
    const total = r.blocks.reduce((n, b) => n + (b.kind === "text" ? b.text.length : 24), 0);
    const msg: GuideMsg = { id: newId("m"), from: "guide", at: now(), blocks: r.blocks };
    const patch = { flow: r.flow ?? null, ...(thread && thread.topic === "free" && r.topic !== "free" ? { topic: r.topic, title: thread.context || thread.title.startsWith("Coach ·") ? thread.title : threadTitle(r.topic, textIn) } : {}) };
    if (reduced()) {
      push(tid, msg, patch);
      return;
    }
    setMood("thinking");
    const finalTid = tid;
    setTimeout(() => {
      push(finalTid, msg, patch);
      setMood("speaking");
      setTyping({ msgId: msg.id, chars: 0, total });
    }, 650);
  };

  // /guide?ask=… starts a conversation with that question (links from other pages)
  useEffect(() => {
    const ask = params.get("ask");
    if (!ask || id) { asked.current = ""; return; }
    const key = params.toString();
    if (asked.current === key) return;
    asked.current = key;
    send(ask);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params, id]);

  // reveal the newest answer at a speaking pace, then settle
  useEffect(() => {
    if (!typing) return;
    if (typing.chars >= typing.total) {
      setTyping(null);
      setMood("idle");
      return;
    }
    const t = setTimeout(() => setTyping((x) => x && { ...x, chars: Math.min(x.total, x.chars + 6) }), 16);
    return () => clearTimeout(t);
  }, [typing]);

  return (
    <div className="lg:grid lg:grid-cols-[248px_minmax(0,1fr)] lg:gap-8">
      <aside aria-label="История разговоров" className="hidden lg:block">
        <div className="sticky top-8">
          <HistoryList threads={threads} activeId={thread?.id} />
        </div>
      </aside>

      <div className="mx-auto w-full max-w-[760px]">
        {!thread && <CoachMemory context="guide" className="mb-4" />}
        {thread ? (
          <Conversation thread={thread} mood={mood} typing={typing} onSend={send} onHistory={() => setHistoryOpen(true)} busy={busy} />
        ) : (
          <Welcome mood={mood} onSend={send} onHistory={() => setHistoryOpen(true)} hasHistory={threads.length > 0} greet={greeting(s)} nudge={path.active.length ? { label: "Продолжим твой путь?", send: "Что мне делать дальше?" } : nudge(s)} />
        )}
      </div>

      <Drawer open={historyOpen} onOpenChange={setHistoryOpen} title="История" side="bottom">
        <HistoryList threads={threads} activeId={thread?.id} onPick={() => setHistoryOpen(false)} />
      </Drawer>
    </div>
  );
}

/* ---------- welcome ---------- */

function Welcome({
  mood,
  onSend,
  onHistory,
  hasHistory,
  greet,
  nudge,
}: {
  mood: OrbMood;
  onSend: (t: string) => void;
  onHistory: () => void;
  hasHistory: boolean;
  greet: string;
  nudge: { label: string; send: string } | null;
}) {
  return (
    <div className="flex flex-col lg:min-h-[calc(100dvh-120px)]">
      <div className="flex min-h-9 justify-end lg:hidden">
        {hasHistory && (
          <button type="button" onClick={onHistory} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-surface-muted px-3.5 text-[13.5px] font-semibold text-ink">
            <History className="size-4" aria-hidden />
            История
          </button>
        )}
      </div>
      <div className="flex flex-1 flex-col items-center justify-center pb-6 pt-2 text-center">
        <WaterOrb size={136} mood={mood} label="Coach" className="anim-pop-in lg:hidden" />
        <WaterOrb size={208} mood={mood} label="Coach" className="anim-pop-in hidden lg:block" />
        <h1 className="mt-4 font-display text-[28px] font-bold leading-tight tracking-tight text-ink md:text-[32px]">{greet}</h1>
        <p className="mt-1.5 max-w-[40ch] text-[15px] text-ink-muted">Я твой Coach по карьере. Подскажу, куда расти и где тебя ждут.</p>
        {nudge && (
          <button
            type="button"
            onClick={() => onSend(nudge.send)}
            className="mt-5 inline-flex max-w-full items-center gap-2 rounded-full bg-accent-soft px-4 py-2.5 text-[14px] font-semibold text-ink transition-transform hover:scale-[1.02]"
          >
            <span className="size-2 shrink-0 rounded-full bg-accent" aria-hidden />
            <span className="truncate">{nudge.label}</span>
            <ArrowRight className="size-4 shrink-0" aria-hidden />
          </button>
        )}
      </div>

      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {TOPICS.slice(0, 3).map((t, i) => {
          const Icon = ICON[t.id];
          return (
            <li key={t.id} className="anim-card-in" style={{ animationDelay: `${i * 40}ms` }}>
              <button
                type="button"
                onClick={() => onSend(t.send)}
                className="group flex h-full w-full items-center gap-2.5 rounded-[20px] bg-surface p-2.5 text-left shadow-card transition-transform hover:-translate-y-0.5 sm:flex-col sm:items-start sm:gap-2 sm:rounded-[22px] sm:p-3.5"
              >
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-surface-muted text-ink transition-colors group-hover:bg-accent group-hover:text-accent-ink">
                  <Icon className="size-[18px]" aria-hidden />
                </span>
                <span className="min-w-0 text-[14px] font-semibold leading-tight text-ink sm:text-[14.5px]">{t.label}</span>
                <span className="hidden text-[12.5px] leading-snug text-ink-subtle sm:block">{t.hint}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <details className="mt-2 rounded-[20px] bg-surface px-4 py-3 shadow-card">
        <summary className="cursor-pointer text-[14px] font-semibold text-ink">Ещё темы</summary>
        <div className="mt-3 flex flex-wrap gap-2">
          {TOPICS.slice(3).map((t) => <button key={t.id} type="button" onClick={() => onSend(t.send)} className="rounded-full bg-surface-muted px-3 py-2 text-[13.5px] font-semibold text-ink">{t.label}</button>)}
        </div>
      </details>


      <Composer onSend={onSend} busy={mood !== "idle"} sticky={false} />
    </div>
  );
}

/* ---------- conversation ---------- */

function Conversation({
  thread,
  mood,
  typing,
  onSend,
  onHistory,
  busy,
}: {
  thread: GuideThread;
  mood: OrbMood;
  typing: { msgId: string; chars: number } | null;
  onSend: (t: string) => void;
  onHistory: () => void;
  busy: boolean;
}) {
  const end = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLOListElement>(null);
  const lastGuide = [...thread.msgs].reverse().find((m) => m.from === "guide");
  useEffect(() => {
    const behavior = reduced() ? "auto" : "smooth";
    // phone: the message list scrolls inside a full-screen conversation; desktop: the page scrolls
    if (window.matchMedia("(max-width: 1023px)").matches) list.current?.scrollTo({ top: list.current.scrollHeight, behavior });
    else end.current?.scrollIntoView({ behavior, block: "end" });
  }, [thread.msgs.length, typing?.chars, mood]);

  return (
    <div className="flex flex-col max-lg:fixed max-lg:inset-0 max-lg:z-50 max-lg:bg-canvas lg:min-h-[calc(100dvh-120px)]">
      <header className="flex shrink-0 items-center gap-3 border-b border-line bg-surface px-3 py-2 lg:border-0 lg:bg-transparent lg:px-0 lg:py-0">
        <Link to="/guide" aria-label="Новый разговор" className="grid size-9 place-items-center rounded-full bg-surface-muted text-ink lg:hidden">
          <ArrowLeft className="size-[18px]" />
        </Link>
        <WaterOrb size={48} mood={mood} interactive={false} />
        <div className="min-w-0 flex-1">
          <p className="font-display text-[17px] font-bold leading-tight text-ink">Coach</p>
          <p className="truncate text-[12.5px] text-ink-subtle" aria-live="polite">
            {mood === "thinking" ? "думает…" : mood === "speaking" ? "отвечает…" : thread.title}
          </p>
        </div>
        <button type="button" onClick={onHistory} aria-label="История" className="grid size-9 place-items-center rounded-full bg-surface-muted text-ink lg:hidden">
          <History className="size-[18px]" />
        </button>
        <Link to="/guide" className="hidden h-9 items-center gap-1.5 rounded-full bg-surface-muted px-3.5 text-[13.5px] font-semibold text-ink lg:inline-flex">
          <Plus className="size-4" aria-hidden />
          Новый
        </Link>
      </header>

      <ol ref={list} className="flex min-h-0 flex-1 flex-col gap-4 px-4 pb-4 pt-5 max-lg:overflow-y-auto lg:px-0" aria-label="Сообщения">
        {thread.msgs.map((m) => (
          <li key={m.id} className={cx("flex", m.from === "me" ? "justify-end" : "justify-start")}>
            {m.from === "me" ? (
              <p className="max-w-[80%] whitespace-pre-line rounded-[22px] rounded-br-md bg-brand-900 px-4 py-2.5 text-[15px] leading-snug text-on-brand anim-pop-in">
                {(m.blocks[0] as { text: string }).text}
              </p>
            ) : (
              <GuideAnswer
                msg={m}
                reveal={typing?.msgId === m.id ? typing.chars : undefined}
                interactive={m.id === lastGuide?.id && !busy}
                onSend={onSend}
              />
            )}
          </li>
        ))}
        {mood === "thinking" && (
          <li className="flex items-center gap-1.5 pl-1" aria-label="Coach думает">
            {[0, 1, 2].map((i) => (
              <span key={i} className="size-2 animate-bounce rounded-full bg-accent" style={{ animationDelay: `${i * 120}ms` }} />
            ))}
          </li>
        )}
      </ol>
      <div ref={end} />
      <Composer onSend={onSend} busy={busy} docked placeholder={thread.flow?.kind === "interview" ? "Твой ответ…" : undefined} />
    </div>
  );
}

export function GuideAnswer({ msg, reveal, interactive, onSend }: { msg: GuideMsg; reveal?: number; interactive: boolean; onSend: (t: string) => void }) {
  // walk the blocks, spending the reveal budget: text types out, other blocks appear whole
  let budget = reveal ?? Infinity;
  const shown: { block: GuideBlock; partial?: string }[] = [];
  for (const b of msg.blocks) {
    if (budget <= 0) break;
    if (b.kind === "text") {
      shown.push({ block: b, partial: budget < b.text.length ? b.text.slice(0, budget) : undefined });
      budget -= b.text.length;
    } else {
      shown.push({ block: b });
      budget -= 24;
    }
  }
  return (
    <div className="flex w-full max-w-[92%] flex-col gap-2.5 sm:max-w-[86%]">
      {shown.map(({ block: b, partial }, i) => (
        <Block key={i} b={b} partial={partial} interactive={interactive} onSend={onSend} />
      ))}
    </div>
  );
}

function Block({ b, partial, interactive, onSend }: { b: GuideBlock; partial?: string; interactive: boolean; onSend: (t: string) => void }) {
  switch (b.kind) {
    case "text":
      return (
        <p className="w-fit whitespace-pre-line rounded-[22px] rounded-bl-md bg-surface px-4 py-2.5 text-[15px] leading-relaxed text-ink shadow-card">
          {partial ?? b.text}
          {partial !== undefined && <span className="ml-0.5 inline-block h-4 w-[2px] translate-y-0.5 animate-pulse bg-accent" aria-hidden />}
        </p>
      );
    case "checklist":
      return (
        <ul className="flex flex-col gap-2 rounded-[22px] bg-surface p-4 shadow-card anim-pop-in">
          {b.items.map((it, i) => (
            <li key={i} className="flex items-start gap-2.5 text-[14.5px] leading-snug text-ink">
              <span
                className={cx("mt-0.5 grid size-5 shrink-0 place-items-center rounded-full", it.ok ? "bg-accent text-accent-ink" : "border-2 border-line-strong")}
                aria-label={it.ok ? "есть" : "нет"}
              >
                {it.ok && <Check className="size-3" weight="bold" />}
              </span>
              <span className={cx(it.ok && "text-ink-muted")}>{it.text}</span>
            </li>
          ))}
        </ul>
      );
    case "links":
      return (
        <ul className="flex flex-col gap-2 anim-pop-in">
          {b.items.map((l) => (
            <li key={l.to + l.title}>
              <Link to={l.to} className="group flex items-center gap-3 rounded-[20px] bg-surface p-2 pr-3 shadow-card transition-transform hover:-translate-y-0.5">
                {l.photo ? (
                  <img src={l.photo} alt="" className="size-14 shrink-0 rounded-[14px] object-cover" />
                ) : (
                  <span className="grid size-14 shrink-0 place-items-center rounded-[14px] bg-surface-muted text-ink">
                    <ArrowRight className="size-5" aria-hidden />
                  </span>
                )}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14.5px] font-semibold text-ink">{l.title}</span>
                  {l.sub && <span className="block truncate text-[12.5px] text-ink-subtle">{l.sub}</span>}
                </span>
                <ArrowRight className="size-4 shrink-0 text-ink-subtle transition-transform group-hover:translate-x-0.5" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      );
    case "chips":
      if (!interactive) return null;
      return (
        <div className="flex flex-wrap gap-2 anim-pop-in">
          {b.items.map((c) => (
            <button key={c.label} type="button" onClick={() => onSend(c.send)} className="h-10 rounded-full bg-surface-muted px-4 text-[14px] font-semibold text-ink transition-colors hover:bg-accent hover:text-accent-ink">
              {c.label}
            </button>
          ))}
        </div>
      );
    case "breath":
      return <Breath />;
  }
}

/* ---------- breathing exercise ---------- */

const PHASES = [
  { label: "Вдох", ms: 4000, scale: 1 },
  { label: "Пауза", ms: 2000, scale: 1 },
  { label: "Выдох", ms: 6000, scale: 0.55 },
];

function Breath() {
  const [run, setRun] = useState(false);
  const [i, setI] = useState(0);
  const [cycle, setCycle] = useState(0);
  useEffect(() => {
    if (!run) return;
    const t = setTimeout(() => {
      const ni = (i + 1) % PHASES.length;
      if (ni === 0 && cycle + 1 >= 4) {
        setRun(false);
        setI(0);
        setCycle(0);
        return;
      }
      if (ni === 0) setCycle((c) => c + 1);
      setI(ni);
    }, PHASES[i].ms);
    return () => clearTimeout(t);
  }, [run, i, cycle]);
  const p = PHASES[i];
  return (
    <div className="flex items-center gap-4 rounded-[22px] bg-surface p-4 shadow-card anim-pop-in">
      <div className="grid size-24 shrink-0 place-items-center">
        <div
          className="orb rounded-full"
          style={{
            width: 88,
            height: 88,
            transform: `scale(${run ? p.scale : 0.7})`,
            transition: `transform ${run ? p.ms : 400}ms cubic-bezier(.45,0,.25,1)`,
          }}
          aria-hidden
        />
      </div>
      <div className="min-w-0">
        <p className="font-display text-[20px] font-bold text-ink" aria-live="polite">
          {run ? p.label : "4 · 2 · 6"}
        </p>
        <p className="text-[13px] text-ink-subtle">{run ? `Круг ${cycle + 1} из 4` : "Вдох 4 секунды, пауза 2, выдох 6. Четыре круга."}</p>
        <button
          type="button"
          onClick={() => setRun((r) => !r)}
          className="mt-2 h-9 rounded-full bg-brand-900 px-4 text-[13.5px] font-semibold text-on-brand"
        >
          {run ? "Остановить" : "Начать"}
        </button>
      </div>
    </div>
  );
}

/* ---------- composer ---------- */

function Composer({ onSend, busy, placeholder, sticky = true, docked }: { onSend: (t: string) => void; busy: boolean; placeholder?: string; sticky?: boolean; docked?: boolean }) {
  const [v, setV] = useState("");
  const ref = useRef<HTMLTextAreaElement>(null);
  const submit = (e?: FormEvent) => {
    e?.preventDefault();
    if (!v.trim() || busy) return;
    onSend(v);
    setV("");
  };
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`;
  }, [v]);
  return (
    <form
      onSubmit={submit}
      className={cx(
        "z-10",
        docked ? "shrink-0 px-3 pb-[max(10px,env(safe-area-inset-bottom))] pt-2 lg:sticky lg:bottom-6 lg:mt-3 lg:px-0 lg:pb-0 lg:pt-0" : cx("mt-3", sticky ? "sticky bottom-[84px] lg:bottom-6" : "lg:sticky lg:bottom-6"),
      )}
    >
      <div className="glass flex items-end gap-2 rounded-[28px] p-1.5 pl-4">
        <label htmlFor="guide-input" className="sr-only">
          Сообщение Coach
        </label>
        <textarea
          id="guide-input"
          ref={ref}
          rows={1}
          value={v}
          onChange={(e) => setV(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              submit();
            }
          }}
          placeholder={placeholder ?? "Спроси о работе, учёбе, резюме…"}
          className="max-h-[140px] min-h-[44px] flex-1 resize-none bg-transparent py-2.5 text-[15px] leading-snug text-ink outline-none placeholder:text-ink-subtle"
        />
        <button
          type="submit"
          disabled={!v.trim() || busy}
          aria-label="Отправить"
          className="grid size-11 shrink-0 place-items-center rounded-full bg-brand-900 text-on-brand transition-opacity disabled:opacity-30"
        >
          <ArrowUp className="size-5" weight="bold" />
        </button>
      </div>
    </form>
  );
}

/* ---------- history ---------- */

function when(iso: string) {
  const d = new Date(iso);
  const today = new Date();
  if (d.toDateString() === today.toDateString()) return d.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });
  return d.toLocaleDateString("ru-RU", { day: "numeric", month: "short" });
}

function HistoryList({ threads, activeId, onPick }: { threads: GuideThread[]; activeId?: string; onPick?: () => void }) {
  const remove = useGuide((g) => g.remove);
  const navigate = useNavigate();
  const sorted = useMemo(() => [...threads].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)), [threads]);
  return (
    <div>
      <Link
        to="/guide"
        onClick={onPick}
        className="mb-4 flex h-11 items-center justify-center gap-2 rounded-full bg-brand-900 text-[14.5px] font-semibold text-on-brand"
      >
        <Plus className="size-4" aria-hidden />
        Новый разговор
      </Link>
      {sorted.length === 0 ? (
        <p className="px-2 text-[13.5px] text-ink-subtle">Здесь будут твои разговоры.</p>
      ) : (
        <ul className="flex flex-col gap-0.5">
          {sorted.map((t) => {
            const Icon = ICON[t.topic] ?? Compass;
            return (
              <li key={t.id} className="group relative">
                <Link
                  to={`/guide/${t.id}`}
                  onClick={onPick}
                  aria-current={t.id === activeId ? "page" : undefined}
                  className={cx(
                    "flex items-center gap-2.5 rounded-[16px] py-2 pl-2.5 pr-10 transition-colors",
                    t.id === activeId ? "bg-surface shadow-card" : "hover:bg-surface-muted",
                  )}
                >
                  <Icon className="size-[18px] shrink-0 text-ink-subtle" aria-hidden />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14px] font-semibold text-ink">{t.title}</span>
                    <span className="block text-[12px] text-ink-subtle">{when(t.updatedAt)}</span>
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    remove(t.id);
                    if (t.id === activeId) navigate("/guide", { replace: true });
                  }}
                  aria-label={`Удалить «${t.title}»`}
                  className="absolute right-1.5 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full text-ink-subtle opacity-100 hover:bg-surface-muted hover:text-ink lg:opacity-0 lg:group-hover:opacity-100 lg:focus-visible:opacity-100"
                >
                  <Trash2 className="size-4" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
