import { useEffect, useRef, useState } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { LESSON_GUIDES, clock } from "@/data/lessonTutor";
import { coachTurn, findNote } from "@/engine/tutor";
import { PlayCircle, Send } from "@/ui/icons";
import { Button, ButtonLink, cx } from "@/ui/primitives";
import { WaterOrb } from "@/ui/WaterOrb";

interface Msg { me?: boolean; text: string; at?: number }
interface Session { step: number; tries: number; answers: string[]; msgs: Msg[]; results: Record<string, "self" | "shown">; closed: boolean }
const EMPTY: Session = { step: 0, tries: 0, answers: [], msgs: [], results: {}, closed: false };

const useTutor = create<{ sessions: Record<string, Session>; set: (id: string, s: Session) => void }>()(
  persist((set) => ({ sessions: {}, set: (id, s) => set((x) => ({ sessions: { ...x.sessions, [id]: s } })) }), { name: "guestra-lesson-tutor", version: 1 }),
);

/** Coach рядом с роликом: спрашивает, подсказывает, отправляет к нужному моменту. Личная тренировка, на оценки не влияет. */
export function LessonTutor({ lessonId, practiceId, onSeek }: { lessonId: string; practiceId?: string; onSeek: (s: number) => void }) {
  const guide = LESSON_GUIDES[lessonId];
  const s = useTutor((x) => x.sessions[lessonId]) ?? EMPTY;
  const save = useTutor((x) => x.set);
  const [text, setText] = useState("");
  const log = useRef<HTMLDivElement>(null);
  // Ответ не выскакивает мгновенно: сначала твоя реплика, потом «Coach печатает».
  const [typing, setTyping] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => { log.current?.scrollTo({ top: log.current.scrollHeight }); }, [s.msgs.length, typing]);
  if (!guide) return null;

  const step = guide.steps[s.step];
  const self = Object.values(s.results).filter((x) => x === "self").length;
  const again = guide.steps.filter((x) => s.results[x.id] === "shown");

  const say = (input: string) => {
    const t = input.trim();
    if (!t || typing) return;
    setText("");
    setTyping(true);
    timer.current = window.setTimeout(() => setTyping(false), 1100);
    // После разбора всех вопросов и между ними можно спрашивать о ролике.
    if (!step || s.closed) {
      const note = findNote(guide, t);
      return save(lessonId, { ...s, msgs: [...s.msgs, { me: true, text: t }, note ? { text: note.text, at: note.at } : { text: "Про это в ролике не сказано. Уточни у наставника на объекте." }] });
    }
    const answers = [...s.answers, t];
    const r = coachTurn(guide, step, answers, s.tries);
    save(lessonId, { ...s, answers, tries: r.tries, closed: !!r.done, results: r.done ? { ...s.results, [step.id]: r.done } : s.results, msgs: [...s.msgs, { me: true, text: t }, { text: r.text, at: r.at }] });
  };
  const next = () => save(lessonId, { ...s, step: s.step + 1, tries: 0, answers: [], closed: false });

  const bubble = (m: Msg, key: React.Key) => (
    <div key={key} className={cx("max-w-[88%] rounded-[18px] px-4 py-2.5 text-[15px] leading-snug", m.me ? "self-end bg-brand-900 text-on-brand" : "self-start bg-surface-muted text-ink")}>
      {m.text}
      {m.at !== undefined && (
        <button type="button" onClick={() => onSeek(m.at!)} className="mt-1.5 flex min-h-9 items-center gap-1.5 text-[14px] font-semibold underline-offset-2 hover:underline">
          <PlayCircle className="size-4.5" aria-hidden /> Показать в ролике, {clock(m.at)}
        </button>
      )}
    </div>
  );

  return (
    <section className="mt-8 rounded-[28px] bg-surface p-4 shadow-card md:p-6" aria-labelledby="tutor-title">
      <div className="flex items-center gap-3">
        <WaterOrb size={44} mood="idle" interactive={false} />
        <div className="min-w-0 flex-1">
          <h2 id="tutor-title" className="font-display text-[19px] font-bold text-ink">Разбери урок с Coach</h2>
          <p className="text-[13.5px] text-ink-muted">Отвечай своими словами. Это тренировка, на оценки не влияет.</p>
        </div>
        <span className="shrink-0 text-[13px] font-semibold tabular text-ink-muted">{Math.min(s.step + 1, guide.steps.length)} / {guide.steps.length}</span>
      </div>

      <div ref={log} role="log" aria-label="Разговор с Coach" className="mt-4 flex max-h-[420px] flex-col gap-2 overflow-y-auto">
        {(typing ? s.msgs.slice(0, -1) : s.msgs).map(bubble)}
        {typing && (
          <div role="status" aria-label="Coach печатает" className="flex gap-1.5 self-start rounded-[18px] bg-surface-muted px-4 py-4">
            {[0, 1, 2].map((i) => <span key={i} className="size-2 animate-pulse rounded-full bg-ink-subtle" style={{ animationDelay: `${i * 160}ms` }} />)}
          </div>
        )}
        {step && !s.closed && s.tries === 0 && !s.answers.length && bubble({ text: step.ask }, "ask")}
        {!step && !typing && <div className="self-start rounded-[18px] bg-surface-muted px-4 py-3 text-[15px] text-ink">
          <p className="font-semibold">Своими силами: {self} из {guide.steps.length}.</p>
          {again.length > 0 && <p className="mt-1 text-ink-muted">Стоит пересмотреть: {again.map((x) => <button key={x.id} type="button" onClick={() => onSeek(x.at)} className="mr-2 min-h-9 font-semibold text-ink underline">{clock(x.at)}</button>)}</p>}
        </div>}
      </div>

      <div className={cx("mt-3 flex flex-wrap gap-2", typing && "invisible")}>
        {step && !s.closed && <>
          <Button size="sm" variant="secondary" onClick={() => say("Не знаю")}>Подсказка</Button>
          <Button size="sm" variant="ghost" onClick={() => onSeek(step.at)}>К этому моменту, {clock(step.at)}</Button>
        </>}
        {step && s.closed && <Button onClick={next}>{s.step + 1 === guide.steps.length ? "Итог" : "Следующий вопрос"}</Button>}
        {!step && <>
          {practiceId && <ButtonLink to={`/simulation/${practiceId}`}>Попробовать в практике</ButtonLink>}
          <Button variant="secondary" onClick={() => save(lessonId, EMPTY)}>Пройти заново</Button>
        </>}
      </div>

      <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); say(text); }}>
        <input value={text} onChange={(e) => setText(e.target.value.slice(0, 300))} aria-label="Ответ или вопрос Coach" placeholder={step && !s.closed ? "Твой ответ или вопрос" : "Спроси об уроке"} className="h-12 min-w-0 flex-1 rounded-full border border-line-strong bg-surface px-4 text-[16px] outline-none focus-visible:ring-3 focus-visible:ring-accent" />
        <button type="submit" disabled={!text.trim() || typing} aria-label="Отправить" className="grid size-12 shrink-0 place-items-center rounded-full bg-accent text-accent-ink disabled:opacity-40"><Send className="size-5" aria-hidden /></button>
      </form>
    </section>
  );
}
