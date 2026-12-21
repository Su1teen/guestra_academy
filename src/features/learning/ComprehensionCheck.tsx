import { useState } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { CheckCircle2, XCircle } from "@/ui/icons";
import { questions } from "@/data/questions";
import { scoreQuestion } from "@/engine/exam";
import { Button, cx } from "@/ui/primitives";

type Answer = { selected: string[]; checked: boolean };
type Attempt = Record<string, Answer>;
interface Checks { attempts: Record<string, Attempt>; save: (id: string, q: string, answer: Answer) => void; reset: (id: string) => void; }
const useChecks = create<Checks>()(persist((set) => ({
  attempts: {},
  save: (id, q, answer) => set((s) => ({ attempts: { ...s.attempts, [id]: { ...s.attempts[id], [q]: answer } } })),
  reset: (id) => set((s) => ({ attempts: { ...s.attempts, [id]: {} } })),
}), { name: "guestra-self-checks", version: 1 }));
const EMPTY: Attempt = {};

/** Formative self-check only. Never writes to skills, exams, XP or employer data. */
export function ComprehensionCheck({ lessonId }: { lessonId: string }) {
  const qs = questions.filter((q) => q.lessonId === lessonId).slice(0, 3);
  const answers = useChecks((s) => s.attempts[lessonId] ?? EMPTY);
  const save = useChecks((s) => s.save);
  const reset = useChecks((s) => s.reset);
  const [index, setIndex] = useState(() => { const next = qs.findIndex((q) => !answers[q.id]?.checked); return next < 0 ? qs.length : next; });
  if (!qs.length) return null;
  const finished = index >= qs.length;
  const q = qs[Math.min(index, qs.length - 1)];
  const selected = answers[q.id]?.selected ?? [];
  const checked = answers[q.id]?.checked ?? false;
  const right = qs.filter((item) => answers[item.id]?.checked && scoreQuestion(item, answers[item.id].selected) === 100).length;
  const ok = checked && scoreQuestion(q, selected) === 100;
  const multi = q.type === "multi";

  return <section className="mt-8 rounded-[24px] bg-surface p-5 shadow-card md:p-6" aria-labelledby="check-title">
    <div className="flex items-center justify-between gap-3">
      <h2 id="check-title" className="font-display text-[19px] font-bold text-ink">Проверь себя</h2>
      <span className="text-[13px] font-semibold tabular text-ink-muted">{Math.min(index + 1, qs.length)} / {qs.length}</span>
    </div>
    <div className="mt-3 flex gap-1.5" aria-hidden>{qs.map((item) => <span key={item.id} className={cx("h-1.5 flex-1 rounded-full", answers[item.id]?.checked ? "bg-accent" : "bg-surface-muted")} />)}</div>
    <p className="mt-3 text-[13px] text-ink-muted">Личная тренировка. Не влияет на экзамен или рейтинг.</p>
    {finished ? <div className="mt-5 rounded-[18px] bg-surface-muted p-4 anim-pop-in">
      <p className="font-display text-[24px] font-bold text-ink">{right} из {qs.length} верно</p>
      <p className="mt-1 text-[14px] text-ink-muted">{right === qs.length ? "Отлично! Можно двигаться дальше." : "Вернись к материалу и попробуй ещё раз, когда будешь готов."}</p>
      <Button variant="secondary" className="mt-3" onClick={() => { reset(lessonId); setIndex(0); }}>Попробовать снова</Button>
    </div> : <>
      <fieldset className="mt-5" disabled={checked}>
        <legend className="text-[16px] font-semibold leading-snug text-ink">{q.prompt}{multi && <span className="ml-1 text-[13px] font-normal text-ink-muted">(несколько ответов)</span>}</legend>
        <div className="mt-3 flex flex-col gap-2">{q.options.map((o) => <label key={o.id} className={cx("flex min-h-12 cursor-pointer items-start gap-3 rounded-[14px] border px-3 py-3 text-[14px] text-ink transition-colors", checked && o.correct ? "border-success/40 bg-success-soft" : selected.includes(o.id) ? "border-brand-600 bg-surface-muted" : "border-line")}>
          <input type={multi ? "checkbox" : "radio"} name={"chk-" + q.id} checked={selected.includes(o.id)} onChange={() => save(lessonId,q.id,{ selected: multi ? selected.includes(o.id) ? selected.filter((x) => x !== o.id) : [...selected,o.id] : [o.id], checked:false })} className="mt-0.5 size-4 shrink-0 accent-[var(--color-brand-900)]" />
          {o.text}
        </label>)}</div>
      </fieldset>
      {checked && <div role="status" className="mt-4 flex items-start gap-2 rounded-[14px] bg-surface-muted p-3 text-[14px] text-ink">
        {ok ? <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-success" aria-hidden /> : <XCircle className="mt-0.5 size-5 shrink-0 text-danger" aria-hidden />}
        <p><strong>{ok ? "Верно!" : "Почти. Разберёмся."}</strong> {q.explanation}</p>
      </div>}
      <Button className="mt-4 w-full sm:w-auto" disabled={!selected.length} onClick={() => checked ? setIndex(index + 1) : save(lessonId,q.id,{selected,checked:true})}>{checked ? index + 1 === qs.length ? "Посмотреть итог" : "Следующий вопрос" : "Проверить ответ"}</Button>
    </>}
  </section>;
}