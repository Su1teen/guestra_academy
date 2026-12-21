import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router";
import { ArrowUp, X } from "@/ui/icons";
import { useApp } from "@/store/store";
import { cx } from "@/ui/primitives";
import { WaterOrb, type OrbMood } from "@/ui/WaterOrb";
import { ONB_CHIPS, TOPICS, type GuideContext, type GuideMsg } from "@/engine/guide";
import { newId, useGuide } from "../guide/guideStore";
import { usePath } from "../path/pathStore";
import { contextualReply } from "../guide/contextualReply";
import { useRhythm } from "../rhythm/rhythmStore";
import { solvedSpheres } from "@/engine/today";
import { GuideAnswer } from "../guide/GuidePage";

/*
 * Coach next to the onboarding page: the same answers as /guide, but in a small chat that stays
 * beside the content (desktop) or in a sheet (phone). The orb thinks and «speaks» like in the full chat.
 * Conversations share the private persisted history with /guide.
 */

const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
export type CoachMode = "onboard" | "general";

const hello = (mode: CoachMode): GuideMsg => ({
  id: "hello",
  from: "guide",
  at: "",
  blocks:
    mode === "onboard"
      ? [
          { kind: "text", text: "Привет! Я Coach. Расскажу про Rixos, отель в Астане и первые дни — спрашивай или выбери тему." },
          { kind: "chips", items: ONB_CHIPS },
        ]
      : [
          { kind: "text", text: "Привет! Я Coach. Помогу с работой, учёбой, резюме и собеседованием — выбери тему или напиши вопрос." },
          { kind: "chips", items: TOPICS.slice(0, 6).map((t) => ({ label: t.label, send: t.send })) },
        ],
});

export type CoachChat = ReturnType<typeof useCoachChat>;

/** The same private thread opens in the full chat, even after reload. */
export function useCoachChat(mode: CoachMode = "onboard", context?: GuideContext) {
  const s = useApp();
  const path = usePath();
  const title = context?.lessonId ? "Coach · " + (s.lessons.find((l) => l.id === context.lessonId)?.title ?? context.lessonId) : context?.examId ? "Coach · проверка " + context.examId : mode === "onboard" ? "Coach · знакомство с Rixos" : "Coach · быстрый чат";
  const thread = useGuide((g) => g.threads.find((t) => t.title === title && t.context?.lessonId === context?.lessonId && t.context?.examId === context?.examId));
  const [mood, setMood] = useState<OrbMood>("idle");
  const [typing, setTyping] = useState<{ msgId: string; chars: number; total: number } | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const busy = mood !== "idle";
  const initial = context?.lessonId ? { ...hello(mode), blocks: [{ kind: "text" as const, text: "Разберём этот урок вместе. Могу выделить главное или предложить практику." }, {kind:"chips" as const,items:[{label:"Главное",send:"Коротко о материале"},{label:"Как закрепить?",send:"Как закрепить материал?"}]}] } : context?.examId ? { ...hello(mode), blocks: [{kind:"text" as const,text:"Во время проверки помогу с навигацией и правилами, но не с ответами."}] } : hello(mode);
  const msgs = [initial, ...(thread?.msgs ?? [])].filter((m) => mood !== "thinking" || m.id !== typing?.msgId);
  const last = [...msgs].reverse().find((m) => m.from === "guide");

  useEffect(() => {
    setMood("idle");
    setTyping(null);
    return () => window.clearTimeout(timer.current);
  }, [title]);

  const send = (input: string) => {
    const t = input.trim();
    if (!t || busy) return;
    const g = useGuide.getState();
    const tid = thread?.id ?? g.create(mode === "onboard" ? "onboard" : "free", title, context);
    const current = g.threads.find((x) => x.id === tid) ?? useGuide.getState().threads.find((x) => x.id === tid);
    const r = contextualReply(s, path, current, t, context, { caseSpheres: solvedSpheres(useRhythm.getState().cases) });
    const at = new Date().toISOString();
    const me: GuideMsg = { id: newId("m"), from: "me", at, blocks: [{ kind: "text", text: t }] };
    const msg: GuideMsg = { id: newId("m"), from: "guide", at, blocks: r.blocks };
    const total = r.blocks.reduce((n, b) => n + (b.kind === "text" ? b.text.length : 24), 0);
    g.push(tid, me);
    g.push(tid, msg, { flow: r.flow ?? null, topic: mode === "onboard" ? "onboard" : r.topic });
    if (reduced()) return;
    setMood("thinking");
    setTyping({ msgId: msg.id, chars: 0, total });
    timer.current = window.setTimeout(() => setMood("speaking"), 600);
  };

  // reveal the answer at a speaking pace, then settle
  useEffect(() => {
    if (!typing || mood !== "speaking") return;
    if (typing.chars >= typing.total) {
      setTyping(null);
      setMood("idle");
      return;
    }
    const t = window.setTimeout(() => setTyping((x) => x && { ...x, chars: Math.min(x.total, x.chars + 6) }), 16);
    return () => window.clearTimeout(t);
  }, [typing, mood]);

  return { mode, msgs, mood, typing, busy, last, send, threadId: thread?.id };
}

export function CoachPanel({ chat, onClose, className, fullHref }: { chat: CoachChat; onClose?: () => void; className?: string; fullHref?: string }) {
  const { msgs, mood, typing, busy, last, send } = chat;
  const [v, setV] = useState("");
  const list = useRef<HTMLOListElement>(null);

  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight, behavior: reduced() ? "auto" : "smooth" });
  }, [msgs.length, typing?.chars, mood]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    send(v);
    setV("");
  };

  return (
    <div className={cx("flex min-h-0 flex-col", className)}>
      <header className="flex shrink-0 items-center gap-3 border-b border-line px-4 py-3">
        <WaterOrb size={48} mood={mood} interactive={false} />
        <div className="min-w-0 flex-1">
          <p className="font-display text-[17px] font-bold leading-tight text-ink">Coach</p>
          <p className="truncate text-[12.5px] text-ink-subtle" aria-live="polite">
            {mood === "thinking" ? "думает…" : mood === "speaking" ? "отвечает…" : fullHref || chat.mode === "general" ? "карьера, учёба, резюме" : "про Rixos и первые дни"}
          </p>
        </div>
        {fullHref && (
          <Link to={chat.threadId ? "/guide/" + chat.threadId : fullHref} onClick={onClose} className="inline-flex h-9 items-center rounded-full bg-surface-muted px-3 text-[12.5px] font-semibold text-ink hover:bg-accent hover:text-accent-ink">
            Открыть чат
          </Link>
        )}
        {onClose && (
          <button type="button" onClick={onClose} aria-label="Закрыть" className="grid size-9 place-items-center rounded-full bg-surface-muted text-ink">
            <X className="size-[18px]" />
          </button>
        )}
      </header>
      <ol ref={list} className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-4 py-4" aria-label="Сообщения Coach">
        {msgs.map((m) => (
          <li key={m.id} className={cx("flex", m.from === "me" ? "justify-end" : "justify-start")}>
            {m.from === "me" ? (
              <p className="max-w-[85%] rounded-[20px] rounded-br-md bg-brand-900 px-3.5 py-2 text-[14.5px] leading-snug text-on-brand anim-pop-in">{(m.blocks[0] as { text: string }).text}</p>
            ) : (
              <GuideAnswer msg={m} reveal={typing?.msgId === m.id ? typing.chars : undefined} interactive={m.id === last?.id && !busy} onSend={send} />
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
      <form onSubmit={submit} className="shrink-0 border-t border-line p-3 pb-[max(12px,env(safe-area-inset-bottom))]">
        <div className="flex items-center gap-2 rounded-full bg-surface-muted p-1 pl-4">
          <label htmlFor="coach-dock-input" className="sr-only">
            Вопрос Coach
          </label>
          <input
            id="coach-dock-input"
            value={v}
            onChange={(e) => setV(e.target.value)}
            placeholder={fullHref || chat.mode === "general" ? "Спроси о работе, учёбе, резюме…" : "Спроси про Rixos…"}
            className="min-w-0 flex-1 bg-transparent py-2 text-[15px] text-ink outline-none placeholder:text-ink-subtle"
          />
          <button
            type="submit"
            disabled={!v.trim() || busy}
            aria-label="Отправить"
            className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-900 text-on-brand transition-opacity disabled:opacity-30"
          >
            <ArrowUp className="size-[18px]" weight="bold" />
          </button>
        </div>
      </form>
    </div>
  );
}
