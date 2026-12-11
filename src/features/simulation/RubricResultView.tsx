import { AlertOctagon, CheckCircle2, HelpCircle, Quote } from "@/ui/icons";
import type { RubricResult } from "@/domain/types";
import { formatScore, PRACTICE_THRESHOLD } from "@/engine/rubric";
import { skillById } from "@/data/skills";
import { cx } from "@/ui/primitives";
import { Orb } from "@/ui/Orb";

const LEVEL_TEXT = ["не выполнен", "частично", "приемлемо", "хорошо", "полностью"];

export function ScoreHeadline({ result, threshold = PRACTICE_THRESHOLD, context }: { result: RubricResult; threshold?: number; context: string }) {
  const critical = result.critical.length > 0;
  const undetermined = result.score === null;
  const ok = !critical && !undetermined && (result.score as number) >= threshold;
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-4">
        {!undetermined && (
          <Orb size={76} label={`Балл ${formatScore(result.score)} из 100`}>
            <span className="liq" style={{ height: `${Math.max(6, result.score as number)}%` }} aria-hidden />
          </Orb>
        )}
        <div>
        <p className="text-[13px] font-semibold text-ink-muted">{context}</p>
        <div className="mt-1 flex items-baseline gap-2">
          {undetermined ? (
            <span className="text-[26px] font-bold leading-none text-warning">Требуется проверка</span>
          ) : (
            <>
              <span className="font-display text-[44px] font-bold leading-none tracking-tight tabular">{formatScore(result.score)}</span>
              <span className="text-[15px] text-ink-muted">/ 100</span>
            </>
          )}
        </div>
        </div>
      </div>
      <div
        className={cx(
          "flex items-start gap-2 rounded-lg px-3.5 py-2.5 text-[13.5px] font-semibold sm:max-w-[320px]",
          critical ? "bg-danger-soft text-danger" : undetermined ? "bg-warning-soft text-warning" : ok ? "bg-success-soft text-success" : "bg-warning-soft text-warning",
        )}
      >
        {critical ? (
          <AlertOctagon className="mt-0.5 size-4 shrink-0" aria-hidden />
        ) : undetermined ? (
          <HelpCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
        ) : (
          <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden />
        )}
        <span>
          {critical
            ? "Критическое нарушение: результат не засчитывается независимо от балла."
            : undetermined
              ? "Один из критериев не определён — итоговый балл не рассчитывается."
              : ok
                ? `Тренировочный порог ${threshold} достигнут.`
                : `Ниже тренировочного порога ${threshold}. Попробуйте ещё раз.`}
        </span>
      </div>
    </div>
  );
}

export function CriteriaBars({ result }: { result: RubricResult }) {
  return (
    <ul className="flex flex-col divide-y divide-line">
      {result.criteria.map((c) => {
        const pct = c.level === null ? 0 : (c.level / 4) * 100;
        return (
          <li key={c.id} className="py-4 first:pt-0 last:pb-0">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <p className="text-[14.5px] font-semibold text-ink">
                {c.label} <span className="font-normal text-ink-subtle">· вес {c.weight}%</span>
              </p>
              <p className="text-[13px] text-ink-muted tabular">
                {c.level === null ? (
                  <span className="font-semibold text-warning">Недостаточно данных</span>
                ) : (
                  <>
                    <span className="font-semibold text-ink">{c.level}/4</span> · {LEVEL_TEXT[c.level]}
                  </>
                )}
              </p>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-surface-muted" aria-hidden>
              <div
                className={cx("h-full rounded-full", c.level === null ? "bg-[repeating-linear-gradient(45deg,var(--color-line-strong)_0_4px,transparent_4px_8px)] w-full" : c.level >= 3 ? "bg-accent" : c.level === 2 ? "bg-warning/70" : "bg-danger/70")}
                style={c.level === null ? undefined : { width: `${pct}%` }}
              />
            </div>
            <p className="mt-2 text-[13.5px] text-ink-muted">{c.note}</p>
            {c.evidence.length > 0 && (
              <ul className="mt-2 flex flex-col gap-1.5">
                {[...new Set(c.evidence)].slice(0, 2).map((q, i) => (
                  <li key={i} className="flex items-start gap-2 text-[13.5px] text-ink">
                    <Quote className="mt-0.5 size-3.5 shrink-0 text-brass" aria-hidden />
                    <span className="italic">{q}</span>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-1.5 text-[12px] text-ink-subtle">Навык: {c.skillIds.map((k) => skillById[k]?.name).join(", ")}</p>
          </li>
        );
      })}
    </ul>
  );
}

export function FeedbackLists({ result }: { result: RubricResult }) {
  return (
    <div className="grid gap-5 md:grid-cols-2">
      <section>
        <h3 className="text-[14px] font-bold">Что получилось</h3>
        {result.strengths.length ? (
          <ul className="mt-2 flex flex-col gap-1.5 text-[14px] text-ink">
            {result.strengths.map((x) => (
              <li key={x} className="flex gap-2">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
                {x}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-[14px] text-ink-muted">Сильные стороны не выявлены по репликам.</p>
        )}
      </section>
      <section>
        <h3 className="text-[14px] font-bold">Что пропущено</h3>
        {result.gaps.length ? (
          <ul className="mt-2 flex flex-col gap-1.5 text-[14px] text-ink">
            {result.gaps.map((x) => (
              <li key={x} className="flex gap-2">
                <span className="mt-[7px] size-1.5 shrink-0 rounded-full bg-warning" aria-hidden />
                {x}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-[14px] text-ink-muted">Ключевые шаги выполнены.</p>
        )}
      </section>
      {result.improvedPhrase && (
        <section className="md:col-span-2">
          <h3 className="text-[14px] font-bold">Как можно сформулировать в следующей попытке</h3>
          <p className="mt-2 rounded-lg bg-brand-50 px-4 py-3 text-[14.5px] leading-relaxed text-ink">{result.improvedPhrase}</p>
        </section>
      )}
    </div>
  );
}
