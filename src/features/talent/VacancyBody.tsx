import type { Vacancy } from "@/domain/types";
import { detailsOf } from "@/data/vacancyDetails";
import { fmtSalary } from "@/engine/talent";
import { payRange } from "@/engine/pipeline";
import { useApp } from "@/store/store";
import { plural } from "@/ui/format";
import { Check } from "@/ui/icons";

function List({ title, items }: { title: string; items: string[] }) {
  if (!items.length) return null;
  return (
    <section>
      <h2 className="text-[19px] font-bold text-ink">{title}</h2>
      <ul className="mt-2.5 flex flex-col gap-2">
        {items.map((x) => (
          <li key={x} className="flex gap-2.5 text-[15.5px] leading-snug text-ink">
            <Check className="mt-0.5 size-4.5 shrink-0 text-ink-subtle" aria-hidden />
            {x}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Полный текст вакансии: одинаковый для кандидата и для руководителя. */
export function VacancyBody({ v }: { v: Vacancy }) {
  const all = useApp((s) => s.vacancies);
  const d = detailsOf(v);
  const pay = payRange(v, all);
  return (
    <div className="flex max-w-[70ch] flex-col gap-7">
      <p className="text-[17px] leading-relaxed text-ink">{v.summary}</p>
      <List title="Что предстоит делать" items={d.duties} />
      <List title="Что важно" items={d.must} />
      <List title="Будет плюсом" items={d.nice} />
      <section>
        <h2 className="text-[19px] font-bold text-ink">Смены и оплата</h2>
        <dl className="mt-2.5 grid grid-cols-[auto_1fr] gap-x-5 gap-y-1.5 text-[15.5px]">
          <dt className="text-ink-muted">График</dt>
          <dd className="text-ink">{v.shift}</dd>
          <dt className="text-ink-muted">Оплата</dt>
          <dd className="tabular text-ink">{fmtSalary(v)}</dd>
          <dt className="text-ink-muted">Выход</dt>
          <dd className="text-ink">{v.startWhen}</dd>
        </dl>
        {pay && (
          <p className="mt-2.5 text-[14px] text-ink-muted">
            В похожих вакансиях на бирже обычно {fmtSalary({ salaryMin: pay.min, salaryMax: pay.max })}. Сравнили {pay.n} {plural(pay.n, "вакансию", "вакансии", "вакансий")}.
          </p>
        )}
      </section>
    </div>
  );
}
