import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { employerById } from "@/data/hiring";
import { profById } from "@/data/discovery";
import { profOfVacancy } from "@/engine/jobMatch";
import { rehearsal, reviewAnswer } from "@/engine/prep";
import { useCv } from "@/features/cv/cvStore";
import { useDiscovery } from "@/features/discover/discoveryStore";
import { useApp } from "@/store/store";
import { WaterOrb } from "@/ui/WaterOrb";
import { Check, Plus, X } from "@/ui/icons";
import { Button, cx } from "@/ui/primitives";
import { useRehearse } from "./prep";

/** Репетиция интервью: три вопроса, план ответа из резюме и разбор, чего в ответе не хватает. */
export function RehearsePage() {
  const nav = useNavigate();
  const [params] = useSearchParams();
  const vacancy = useApp((s) => s.vacancies.find((v) => v.id === params.get("vacancy")));
  const dir = useDiscovery((s) => s.directions[0]);
  const cv = useCv((s) => s.cv);
  const { answers, put, finish } = useRehearse();
  const prof = vacancy ? profOfVacancy(vacancy) : dir ?? "fo";
  const company = vacancy ? employerById[vacancy.employerId]?.name : undefined;
  const qs = rehearsal(prof, vacancy?.title ?? profById[prof].title, company, cv);
  const [i, setI] = useState(0);
  const [checked, setChecked] = useState(false);
  const q = qs[Math.min(i, qs.length - 1)];
  const key = `${prof}:${q.id}`;
  const text = answers[key] ?? "";
  const rows = reviewAnswer(q, text);
  const missing = rows.filter((r) => !r.ok);
  const over = i >= qs.length;
  const back = vacancy ? `/talent/vacancy/${vacancy.id}` : "/talent?tab=match";
  const next = () => {
    if (i === qs.length - 1) finish();
    setI(i + 1);
    setChecked(false);
    window.scrollTo({ top: 0 });
  };
  return (
    <div className="mx-auto w-full max-w-[720px] pb-10">
      <div className="mb-6 flex items-center gap-4">
        <button type="button" onClick={() => nav(back)} aria-label="Закрыть репетицию" className="-ml-2 grid size-11 shrink-0 place-items-center rounded-full text-ink-muted hover:bg-surface-muted hover:text-ink"><X className="size-5" /></button>
        <div className="flex flex-1 gap-1.5" role="progressbar" aria-label="Репетиция" aria-valuemin={0} aria-valuemax={qs.length} aria-valuenow={i}>
          {qs.map((x, k) => <span key={x.id} className={cx("h-1.5 flex-1 rounded-full transition-colors duration-500", k < i ? "bg-accent" : k === i ? "bg-ink" : "bg-line-strong")} />)}
        </div>
      </div>
      {over ? (
        <div className="anim-screen flex flex-col items-start gap-5">
          <WaterOrb size={84} face interactive={false} mood="celebrate" />
          <h1 className="font-display text-[36px] leading-[1.05] font-bold tracking-tight sm:text-[46px]">Репетиция позади</h1>
          <p className="max-w-[50ch] text-[17px] leading-relaxed text-ink-muted">Прочитай ответы вслух один раз. Черновики останутся здесь, компания их не видит.</p>
          <ol className="flex w-full flex-col gap-3">
            {qs.map((x) => (
              <li key={x.id} className="rounded-[24px] bg-surface p-5 shadow-card">
                <p className="text-[15px] font-bold">{x.q}</p>
                <p className="mt-2 text-[16px] leading-[1.5] whitespace-pre-line">{answers[`${prof}:${x.id}`]}</p>
              </li>
            ))}
          </ol>
          <div className="flex flex-wrap gap-2">
            <Button size="lg" onClick={() => nav(back)}>{vacancy ? "К вакансии" : "К вакансиям"}</Button>
            <Button size="lg" variant="secondary" onClick={() => setI(0)}>Пройти ещё раз</Button>
          </div>
        </div>
      ) : (
        <div key={q.id} className="anim-screen flex flex-col gap-5">
          <h1 className="font-display text-[30px] leading-[1.1] font-bold tracking-tight text-balance sm:text-[40px]">{q.q}</h1>
          <p className="max-w-[56ch] text-[16.5px] leading-[1.5] text-ink-muted">{q.why}</p>
          <section aria-labelledby="plan-t">
            <h2 id="plan-t" className="text-[16px] font-bold">План ответа</h2>
            <ol className="mt-2 flex flex-col gap-2">
              {q.plan.map((x, k) => <li key={x} className="flex gap-3 text-[16px] leading-snug"><span className="grid size-6 shrink-0 place-items-center rounded-full bg-accent text-[13px] font-bold text-accent-ink">{k + 1}</span>{x}</li>)}
            </ol>
          </section>
          <label className="flex flex-col gap-2 text-[15px] font-bold">
            Твой ответ
            <textarea value={text} rows={6} onChange={(e) => { put(key, e.target.value.slice(0, 1200)); setChecked(false); }} placeholder="Пиши так, как говоришь вслух" className="w-full rounded-[22px] border border-line-strong bg-surface p-4 text-[16.5px] leading-[1.5] font-normal text-ink outline-none placeholder:text-ink-subtle focus-visible:ring-3 focus-visible:ring-accent" />
          </label>
          {checked && (
            <div role="status" className={cx("anim-rise rounded-[24px] p-5", missing.length ? "bg-surface shadow-card" : "bg-accent text-accent-ink")}>
              <p className="font-display text-[20px] font-bold">{missing.length ? "Можно усилить" : "Есть всё главное"}</p>
              <ul className="mt-3 flex flex-col gap-2">
                {rows.map((r) => (
                  <li key={r.id} className="flex gap-2.5 text-[16px] leading-snug">
                    {r.ok ? <Check className="mt-0.5 size-5 shrink-0" weight="bold" aria-hidden /> : <Plus className="mt-0.5 size-5 shrink-0" weight="bold" aria-hidden />}
                    {r.ok ? r.label : r.add}
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="flex justify-end gap-2">
            {checked ? <Button size="lg" onClick={next}>{i === qs.length - 1 ? "Закончить" : "Следующий вопрос"}</Button> : <Button size="lg" disabled={text.trim().length < 15} onClick={() => setChecked(true)}>Проверить ответ</Button>}
          </div>
        </div>
      )}
    </div>
  );
}
