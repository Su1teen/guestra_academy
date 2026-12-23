import { useEffect, useRef } from "react";
import { Link, useParams, useSearchParams } from "react-router";
import { drillById, type Turn } from "@/data/adaptation";
import { checkTries, emptyDrill, emptyLog, turnPassed, weakIds, weakPoints, type DrillRecord } from "@/engine/adaptation";
import { useApp } from "@/store/store";
import { LEARNER_ID } from "@/data/org";
import { ArrowLeft, Check, RotateCcw } from "@/ui/icons";
import { Button, ButtonLink, EmptyState, cx } from "@/ui/primitives";
import { WaterOrb } from "@/ui/WaterOrb";
import { TextAnswer } from "./TextAnswer";
import { useAdaptation } from "./useAdaptation";
import { stepLink } from "./stepLink";

/*
 * Тренировка своими словами: гость говорит, человек отвечает текстом, Coach разбирает ответ по пунктам стандарта.
 * Разговор не хранится отдельно: он каждый раз собирается из ответов той же проверкой.
 */
export function DrillPage() {
  const { drill: id = "" } = useParams();
  const drill = drillById[id];
  const [params, setParams] = useSearchParams();
  const recall = params.get("recall") === "1";
  const rec: DrillRecord = useApp((s) => (s.adaptation[LEARNER_ID] ?? emptyLog()).drills[id]) ?? emptyDrill();
  const answer = useApp((s) => s.answerDrill);
  const restart = useApp((s) => s.restartDrill);
  const { next } = useAdaptation();
  const end = useRef<HTMLDivElement>(null);
  const count = Object.values(recall ? rec.recall : rec.tries).reduce((n, t) => n + t.length, 0);
  useEffect(() => {
    if (count) end.current?.scrollIntoView({ block: "end", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [count, rec.weak.length]);

  if (!drill) return <EmptyState title="Такой тренировки нет" text="Все тренировки — в плане адаптации." action={<ButtonLink to="/adaptation">К плану</ButtonLink>} />;

  // при повторении остаются только реплики, где что-то было пропущено
  const turns = recall ? drill.turns.filter((t) => weakIds(rec, t.id).length || rec.recall[t.id]?.length) : drill.turns;
  const passed = (t: Turn) => (recall ? !weakIds(rec, t.id).length : turnPassed(t, rec.tries[t.id]));
  const openAt = turns.findIndex((t) => !passed(t));
  const current = openAt < 0 ? null : turns[openAt];
  const shown = openAt < 0 ? turns : turns.slice(0, openAt + 1);
  const forgot = weakPoints(id, rec);

  return (
    <div className="animate-in mx-auto w-full max-w-[680px]">
      <Link to="/adaptation" className="mb-4 inline-flex min-h-11 items-center gap-1.5 text-[14px] font-semibold text-ink-muted hover:text-ink">
        <ArrowLeft className="size-4" aria-hidden />
        Адаптация
      </Link>
      <header>
        <h1 className="font-display text-[28px] font-bold leading-tight tracking-tight text-ink md:text-[34px]">{recall ? "Повторить: " : ""}{drill.title}</h1>
        <p className="mt-2 max-w-[60ch] text-[15.5px] leading-snug text-ink-muted">{drill.scene}</p>
      </header>

      <ol className="mt-6 flex flex-col gap-3" aria-live="polite" aria-label="Разговор">
        {shown.map((turn) => {
          const only = recall ? (rec.recall[turn.id]?.length ? undefined : weakIds(rec, turn.id)) : undefined;
          const tries = (recall ? rec.recall[turn.id] : rec.tries[turn.id]) ?? [];
          const checks = checkTries(turn, tries, only);
          return (
            <li key={turn.id} className="flex flex-col gap-3">
              <Said who={drill.who} coach={drill.kind === "explain"}>{turn.say}</Said>
              {tries.map((text, i) => {
                const c = checks[i];
                const done = recall ? passed(turn) && i === tries.length - 1 : c.passed;
                return (
                  <div key={i} className="flex flex-col gap-3">
                    <p className="ml-auto max-w-[85%] whitespace-pre-line break-words rounded-[22px] rounded-br-md bg-brand-900 px-4 py-2.5 text-[15.5px] leading-snug text-on-brand">{text}</p>
                    {c.trap && <Said who={drill.who} coach={drill.kind === "explain"}>{c.trap.react}</Said>}
                    <Feedback
                      gained={c.gained.map((p) => p.label)}
                      warn={c.trap ? `${c.trap.why} (${c.trap.ref})` : c.short ? "Ответь целой фразой, как сказал бы вслух." : undefined}
                      hint={!done && !c.trap && !c.short ? c.missing[0]?.hint : undefined}
                      left={done ? 0 : c.missing.length}
                      rules={!done && i >= 1 ? c.missing.map((p) => ({ text: p.rule, ref: p.ref })) : []}
                    />
                    {done && !recall && <Said who={drill.who} coach={drill.kind === "explain"}>{turn.done}</Said>}
                  </div>
                );
              })}
            </li>
          );
        })}
      </ol>

      {current ? (
        <div className="sticky bottom-[84px] z-10 mt-5 bg-canvas/90 py-2 backdrop-blur-xl lg:bottom-0 lg:pb-4">
          <TextAnswer
            key={current.id}
            label={drill.kind === "explain" ? "Твоё объяснение" : "Твой ответ гостю"}
            placeholder={drill.kind === "explain" ? "Объясни своими словами…" : "Ответь гостю своими словами…"}
            onSend={(t) => answer(id, current.id, t, recall)}
          />
        </div>
      ) : (
        <section className="mt-6 rounded-[28px] bg-surface p-5 shadow-card md:p-6" aria-labelledby="result">
          <h2 id="result" className="font-display text-[22px] font-bold text-ink">
            {recall ? "Закреплено" : forgot.length ? "Получилось. Кое-что вернётся" : "Получилось с первого раза"}
          </h2>
          {!recall && forgot.length > 0 && (
            <>
              <p className="mt-1.5 text-[14.5px] text-ink-muted">Этого не было в первом ответе. Coach спросит ещё раз:</p>
              <ul className="mt-3 flex flex-col gap-2">
                {forgot.map((p) => (
                  <li key={p.id} className="text-[14.5px] leading-snug">
                    <b>{p.label}.</b> <span className="text-ink-muted">{p.rule} ({p.ref})</span>
                  </li>
                ))}
              </ul>
            </>
          )}
          <div className="mt-5 flex flex-wrap gap-2">
            {next && !recall ? <ButtonLink to={stepLink(next.step).to}>Дальше: {next.step.title}</ButtonLink> : <ButtonLink to="/adaptation">К плану</ButtonLink>}
            {forgot.length > 0 && !recall && (
              <Button variant="secondary" onClick={() => setParams({ recall: "1" })}>Повторить сейчас</Button>
            )}
            <Button variant="ghost" icon={RotateCcw} onClick={() => { restart(id); setParams({}); }}>Пройти заново</Button>
          </div>
        </section>
      )}
      <div ref={end} />
    </div>
  );
}

function Said({ who, coach, children }: { who: string; coach: boolean; children: React.ReactNode }) {
  return (
    <div className="flex max-w-[88%] items-end gap-2.5">
      {coach && <WaterOrb size={36} interactive={false} />}
      <p className="rounded-[22px] rounded-bl-md bg-surface px-4 py-2.5 text-[15.5px] leading-snug text-ink shadow-card">
        <span className="sr-only">{who}: </span>
        {children}
      </p>
    </div>
  );
}

function Feedback({ gained, warn, hint, left, rules }: { gained: string[]; warn?: string; hint?: string; left: number; rules: { text: string; ref: string }[] }) {
  if (!gained.length && !warn && !hint && !left) return null;
  return (
    <div className={cx("border-l-[3px] py-0.5 pl-3 text-[14px] leading-snug", warn ? "border-warning" : "border-accent")}>
      <p className="text-[12.5px] font-semibold text-ink-subtle">Coach · видишь только ты и наставник</p>
      {gained.map((g) => (
        <p key={g} className="mt-1 flex gap-2 text-ink">
          <Check className="mt-0.5 size-4 shrink-0 text-success" weight="bold" aria-hidden />
          {g}
        </p>
      ))}
      {warn && <p className="mt-1 font-semibold text-warning">{warn}</p>}
      {hint && <p className="mt-1 text-ink">Ещё {left}: {hint}</p>}
      {rules.length > 0 && (
        <div className="mt-2 text-ink-muted">
          <p className="font-semibold text-ink">Как в стандарте — скажи это гостю своими словами:</p>
          {rules.map((r) => (
            <p key={r.text} className="mt-0.5">{r.text} ({r.ref})</p>
          ))}
        </div>
      )}
    </div>
  );
}
