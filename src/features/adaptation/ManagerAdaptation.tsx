import { lower } from "@/i18n/runtime";
import { useState } from "react";
import { ADAPT_DEPT, DRILLS } from "@/data/adaptation";
import { emptyLog, weakPoints } from "@/engine/adaptation";
import { useApp } from "@/store/store";
import type { Person } from "@/domain/types";
import { Button, ProgressBar, SectionTitle } from "@/ui/primitives";
import { TextAnswer } from "./TextAnswer";
import { useAdaptation } from "./useAdaptation";

/** Что видит руководитель: где новичок застревает, что он сам говорил гостю и на что ему нужно ответить. */
export function ManagerAdaptation({ person }: { person: Person }) {
  const log = useApp((s) => s.adaptation[person.id]) ?? emptyLog();
  const a = useAdaptation(person.id);
  const replyQ = useApp((s) => s.replyQuestion);
  const replyN = useApp((s) => s.replyNote);
  const sign = useApp((s) => s.signStep);
  const [signing, setSigning] = useState(false);
  if (person.departmentId !== ADAPT_DEPT || (person.status !== "onboarding" && !Object.keys(log.drills).length && !log.questions.length && !Object.keys(log.notes).length)) return null;
  const drills = DRILLS.filter((d) => log.drills[d.id]);
  const notes = a.states.flatMap((x) => (x.step.kind === "reflect" && log.notes[x.step.id] ? [{ step: x.step, n: log.notes[x.step.id] }] : []));
  const shift = a.states.find((x) => x.step.kind === "sign")!;
  const sent = log.questions.filter((q) => q.state === "sent" || q.state === "answered");

  return (
    <section aria-labelledby="adapt">
      <SectionTitle id="adapt">Адаптация</SectionTitle>
      <div className="flex flex-col divide-y divide-line rounded-[24px] bg-surface shadow-card">
        <div className="flex items-center gap-3 p-4">
          <ProgressBar value={(a.done / a.total) * 100} label={`Адаптация ${person.name}`} />
          <span className="shrink-0 text-[13px] tabular text-ink-muted">{a.done} из {a.total} шагов</span>
        </div>

        {sent.map((q) => (
          <div key={q.id} className="p-4 text-[14px]">
            <p className="text-[12.5px] font-semibold text-ink-subtle">Вопрос новичка</p>
            <p className="font-semibold break-words">{q.text}</p>
            {q.reply ? <p className="mt-1 text-ink-muted">Ваш ответ: {q.reply}</p> : <div className="mt-2"><TextAnswer label={`Ответ на вопрос «${q.text}»`} placeholder="Ответить…" onSend={(t) => replyQ(person.id, q.id, t)} /></div>}
          </div>
        ))}

        {notes.map(({ step, n }) => (
          <div key={step.id} className="p-4 text-[14px]">
            <p className="text-[12.5px] font-semibold text-ink-subtle">{step.title}</p>
            <p className="break-words">«{n.text}»</p>
            {n.reply ? <p className="mt-1 text-ink-muted">Ваш ответ: {n.reply}</p> : <div className="mt-2"><TextAnswer label={`Ответ на разбор: ${step.title}`} placeholder="Что посоветуете?" onSend={(t) => replyN(person.id, step.id, t)} /></div>}
          </div>
        ))}

        {drills.map((d) => {
          const rec = log.drills[d.id];
          const weak = weakPoints(d.id, rec);
          return (
            <details key={d.id} className="p-4 text-[14px]">
              <summary className="cursor-pointer">
                <span className="font-semibold">{d.title}</span>
                <span className="block pl-4 text-[13px] text-ink-muted">
                  {rec.doneAt ? "пройдено" : "в процессе"}{weak.length ? ` · пропускает: ${weak.map((p) => lower(p.label)).join(", ")}` : ""}
                </span>
              </summary>
              <div className="mt-3 flex flex-col gap-2 pl-4">
                {d.turns.filter((t) => rec.tries[t.id]).map((t) => (
                  <div key={t.id}>
                    <p className="text-ink-subtle">{d.who}: {t.say}</p>
                    {rec.tries[t.id].map((x, i) => <p key={i} className="mt-0.5 break-words">— {x}</p>)}
                  </div>
                ))}
              </div>
            </details>
          );
        })}

        <div className="p-4 text-[14px]">
          <p className="font-semibold">{shift.step.title}</p>
          {log.signed[shift.step.id] ? (
            <p className="mt-1 text-ink-muted">Отмечено: {log.signed[shift.step.id].note}</p>
          ) : signing ? (
            <div className="mt-2"><TextAnswer autoFocus label="Что вы увидели на смене" placeholder="Что получилось и что подтянуть?" min={10} onSend={(t) => sign(person.id, shift.step.id, t)} /></div>
          ) : (
            <Button size="sm" variant="secondary" className="mt-2" onClick={() => setSigning(true)}>Отметить смену</Button>
          )}
        </div>
      </div>
    </section>
  );
}
