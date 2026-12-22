import { Link } from "react-router";
import { fmtSalary, type VacancyCard } from "@/engine/talent";
import { plural } from "@/ui/format";
import { ChevronRight } from "@/ui/icons";
import { VacancyTile } from "./ui";

export function Row({ title, hint, cards }: { title: string; hint?: string; cards: VacancyCard[] }) {
  if (cards.length < 2) return null;
  return (
    <section aria-label={title} className="mt-9">
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h2 className="font-display text-[20px] font-bold tracking-tight text-ink md:text-[22px]">{title}</h2>
        <span className="shrink-0 text-[13px] text-ink-subtle">{hint ?? `${cards.length} ${plural(cards.length, "вакансия", "вакансии", "вакансий")}`}</span>
      </div>
      <ul className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1 md:-mx-6 md:px-6 lg:mx-0 lg:px-0">
        {cards.map((c) => (
          <VacancyTile key={c.vacancy.id} c={c} className="w-[62vw] max-w-[240px] shrink-0 snap-start sm:w-[220px]" />
        ))}
      </ul>
    </section>
  );
}

export function Featured({ c }: { c: VacancyCard }) {
  const v = c.vacancy;
  return (
    <Link to={`/talent/vacancy/${v.id}`} className="group relative mb-2 block h-[260px] overflow-hidden rounded-[28px] bg-video-bg md:h-[300px]">
      <img src={v.photo} alt="" className="absolute inset-0 size-full object-cover transition-transform duration-700 group-hover:scale-[1.04]" />
      <span className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" aria-hidden />
      <span className="glass absolute left-3 top-3 rounded-full px-3 py-1 text-[12.5px] font-semibold text-ink">По твоим условиям</span>
      <span className="absolute inset-x-5 bottom-5 flex items-end justify-between gap-4 text-white">
        <span className="min-w-0">
          <span className="block truncate text-[13.5px] text-white/80">{c.employer.name}</span>
          <span className="block font-display text-[26px] font-bold leading-tight tracking-tight md:text-[32px]">{v.title}</span>
          <span className="mt-1 block text-[14px] text-white/85">
            <span className="tabular">{fmtSalary(v)}</span> · {v.city}
            {c.cond.misses.length === 0 ? ` · подходят твои условия: ${c.cond.met} из ${c.cond.total}` : ""}
          </span>
        </span>
        <span className="hidden h-11 shrink-0 items-center gap-2 rounded-full bg-white px-5 text-[14.5px] font-semibold text-black sm:inline-flex">
          Смотреть
          <ChevronRight className="size-4" aria-hidden />
        </span>
      </span>
    </Link>
  );
}

