import { Link } from "react-router";
import { ArrowRight, ArrowUpRight, Briefcase } from "@/ui/icons";
import { cx } from "@/ui/primitives";
import { ORG_DEPTS, groupOf, type Hotel, type Role } from "@/data/hotels";

/*
 * Vacancies of the hotel: a compact card beside the page (wide screens) or in a sheet (phone),
 * so the landing does not grow. A reply goes to the chain's careers site, where the live openings are.
 */

const deptEn = (id: Role["dept"]) => ORG_DEPTS.find((d) => d.id === id)?.en ?? "";

export function VacancyList({ hotel, roles, className }: { hotel: Hotel; roles: Role[]; className?: string }) {
  const g = groupOf(hotel);
  const apply = g.careers ?? "/talent";
  const external = apply.startsWith("http");
  return (
    <div className={cx("flex flex-col", className)}>
      <ul className="flex flex-col gap-1">
        {roles.map((r) => (
          <li key={r.title}>
            <a
              href={apply}
              target={external ? "_blank" : undefined}
              rel={external ? "noreferrer" : undefined}
              className="group flex items-center gap-3 rounded-[16px] px-3 py-2.5 transition-colors hover:bg-surface-muted"
            >
              <span className="min-w-0 flex-1">
                <span className="block text-[14px] font-semibold leading-snug text-ink">{r.title}</span>
                <span className="block text-[12px] text-ink-subtle">
                  {deptEn(r.dept)} · {r.kind}
                </span>
              </span>
              <ArrowUpRight className="size-4 shrink-0 text-ink-subtle transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-ink" aria-hidden />
            </a>
          </li>
        ))}
      </ul>
      <div className="mt-2 flex flex-col gap-1 border-t border-line px-3 pt-3 text-[13px]">
        {external && (
          <a href={apply} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 font-semibold text-ink hover:underline">
            Откликнуться на сайте {g.name}
            <ArrowUpRight className="size-3.5" aria-hidden />
          </a>
        )}
        <Link to="/talent" className="inline-flex items-center gap-1.5 font-semibold text-accent-text hover:underline">
          Похожие вакансии в Guestra
          <ArrowRight className="size-3.5" aria-hidden />
        </Link>
      </div>
    </div>
  );
}

export function VacancyCard({ hotel, roles, className }: { hotel: Hotel; roles: Role[]; className?: string }) {
  return (
    <section aria-labelledby="vac-h" className={cx("rounded-[28px] bg-surface p-2 pb-4 shadow-card", className)}>
      <header className="flex items-center gap-2.5 px-3 pb-1 pt-3">
        <span className="grid size-9 place-items-center rounded-full bg-accent-soft text-ink">
          <Briefcase className="size-[18px]" aria-hidden />
        </span>
        <div className="min-w-0">
          <h2 id="vac-h" className="text-[16px] font-bold leading-tight text-ink">
            Вакансии
          </h2>
          <p className="truncate text-[12.5px] text-ink-subtle">Кого набирает {hotel.name}</p>
        </div>
        <span className="ml-auto rounded-full bg-surface-muted px-2.5 py-0.5 text-[12.5px] font-bold tabular text-ink">{roles.length}</span>
      </header>
      <VacancyList hotel={hotel} roles={roles} />
    </section>
  );
}
