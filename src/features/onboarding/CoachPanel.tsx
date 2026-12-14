import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowUp, X } from "@/ui/icons";
import { useApp } from "@/store/store";
import { cx } from "@/ui/primitives";
import { WaterOrb, type OrbMood } from "@/ui/WaterOrb";
import { ONB_CHIPS, reply, type GuideMsg, type GuideThread } from "@/engine/guide";
import { newId } from "../guide/guideStore";
import { GuideAnswer } from "../guide/GuidePage";

/*
 * Coach next to the onboarding page: the same answers as /guide, but in a small chat that stays
 * beside the content (desktop) or in a sheet (phone). The orb thinks and «speaks» like in the full chat.
 * The conversation lives only while the page is open: the full history is in /guide.
 */

const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const thread: GuideThread = { id: "onboarding", title: "Онбординг", topic: "onboard", updatedAt: "", msgs: [] };

const hello = (): GuideMsg => ({
  id: "hello",
  from: "guide",
  at: "",
  blocks: [
    { kind: "text", text: "Привет! Я Coach. Расскажу про Rixos, отель в Астане и первые дни — спрашивай или выбери тему." },
    { kind: "chips", items: ONB_CHIPS },
  ],
});

export type CoachChat = ReturnType<typeof useCoachChat>;

/** The conversation lives in the page, so it survives opening and closing the sheet. */
export function useCoachChat() {
  const s = useApp();
  const [msgs, setMsgs] = useState<GuideMsg[]>(() => [hello()]);
  const [mood, setMood] = useState<OrbMood>("idle");
  const [typing, setTyping] = useState<{ msgId: string; chars: number; total: number } | null>(null);
  const busy = mood !== "idle";
  const last = [...msgs].reverse().find((m) => m.from === "guide");

  const send = (input: string) => {
    const t = input.trim();
    if (!t || busy) return;
    const r = reply(s, thread, t);
    const me: GuideMsg = { id: newId("m"), from: "me", at: "", blocks: [{ kind: "text", text: t }] };
    const msg: GuideMsg = { id: newId("m"), from: "guide", at: "", blocks: r.blocks };
    const total = r.blocks.reduce((n, b) => n + (b.kind === "text" ? b.text.length : 24), 0);
    setMsgs((x) => [...x, me]);
    if (reduced()) {
      setMsgs((x) => [...x, msg]);
      return;
    }
    setMood("thinking");
    window.setTimeout(() => {
      setMsgs((x) => [...x, msg]);
      setMood("speaking");
      setTyping({ msgId: msg.id, chars: 0, total });
    }, 600);
  };

  // reveal the answer at a speaking pace, then settle
  useEffect(() => {
    if (!typing) return;
    if (typing.chars >= typing.total) {
      setTyping(null);
      setMood("idle");
      return;
    }
    const t = window.setTimeout(() => setTyping((x) => x && { ...x, chars: Math.min(x.total, x.chars + 6) }), 16);
    return () => window.clearTimeout(t);
  }, [typing]);

  return { msgs, mood, typing, busy, last, send };
}

export function CoachPanel({ chat, onClose, className }: { chat: CoachChat; onClose?: () => void; className?: string }) {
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
            {mood === "thinking" ? "думает…" : mood === "speaking" ? "отвечает…" : "про Rixos и первые дни"}
          </p>
        </div>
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
            placeholder="Спроси про Rixos…"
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
