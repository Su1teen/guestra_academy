import { useState } from "react";
import { CheckCircle2, XCircle } from "lucide-react";
import { questions } from "@/data/questions";
import { scoreQuestion } from "@/engine/exam";
import { Button, cx } from "@/ui/primitives";

/**
 * Short self-check after a material: questions linked to the lesson in the question bank.
 * It gives immediate feedback and never counts as a qualification; the exam does that.
 */
export function ComprehensionCheck({ lessonId }: { lessonId: string }) {
  const qs = questions.filter((q) => q.lessonId === lessonId).slice(0, 3);
  const [answers, setAnswers] = useState<Record<string, string[]>>({});
  const [checked, setChecked] = useState(false);
  if (!qs.length) return null;
  const all = qs.every((q) => (answers[q.id] ?? []).length > 0);
  const right = qs.filter((q) => scoreQuestion(q, answers[q.id]) === 100).length;

  const pick = (qid: string, oid: string, multi: boolean) => {
    setChecked(false);
    setAnswers((cur) => {
      const sel = cur[qid] ?? [];
      return { ...cur, [qid]: multi ? (sel.includes(oid) ? sel.filter((x) => x !== oid) : [...sel, oid]) : [oid] };
    });
  };

  return (
    <section className="mt-10 rounded-xl border border-line bg-surface p-5 md:p-6" aria-labelledby="check-title">
      <h2 id="check-title" className="text-[17px] font-bold text-ink">
        Проверьте себя
      </h2>
      <p className="mt-1 text-[13.5px] text-ink-muted">
        {qs.length} {qs.length === 1 ? "вопрос" : "вопроса"} по материалу. Результат виден только вам и не влияет на экзамен.
      </p>
      <ol className="mt-4 flex flex-col gap-5">
        {qs.map((q, i) => {
          const multi = q.type === "multi";
          const sel = answers[q.id] ?? [];
          const ok = checked ? scoreQuestion(q, sel) === 100 : null;
          return (
            <li key={q.id}>
              <fieldset>
                <legend className="text-[14.5px] font-semibold text-ink">
                  {i + 1}. {q.prompt}
                  {multi && <span className="ml-1 font-normal text-ink-subtle">(несколько ответов)</span>}
                </legend>
                <div className="mt-2 flex flex-col gap-1.5">
                  {q.options.map((o) => (
                    <label
                      key={o.id}
                      className={cx(
                        "flex cursor-pointer items-start gap-2.5 rounded-lg border px-3 py-2 text-[14px]",
                        checked && o.correct ? "border-success/40 bg-success-soft/50" : sel.includes(o.id) ? "border-brand-600 bg-brand-50/60" : "border-line",
                      )}
                    >
                      <input
                        type={multi ? "checkbox" : "radio"}
                        name={`chk-${q.id}`}
                        checked={sel.includes(o.id)}
                        onChange={() => pick(q.id, o.id, multi)}
                        className="mt-0.5 size-4 accent-[var(--color-brand-900)]"
                      />
                      {o.text}
                    </label>
                  ))}
                </div>
                {ok !== null && (
                  <p className={cx("mt-2 flex items-start gap-1.5 text-[13.5px]", ok ? "text-success" : "text-danger")}>
                    {ok ? <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden /> : <XCircle className="mt-0.5 size-4 shrink-0" aria-hidden />}
                    <span>
                      <strong>{ok ? "Верно." : "Неверно."}</strong> <span className="text-ink-muted">{q.explanation}</span>
                    </span>
                  </p>
                )}
              </fieldset>
            </li>
          );
        })}
      </ol>
      <div className="mt-5 flex flex-wrap items-center gap-3" aria-live="polite">
        <Button variant="secondary" disabled={!all} onClick={() => setChecked(true)}>
          Проверить ответы
        </Button>
        {checked && (
          <span className="text-[14px] font-semibold text-ink tabular">
            {right} из {qs.length} верно
          </span>
        )}
      </div>
    </section>
  );
}
