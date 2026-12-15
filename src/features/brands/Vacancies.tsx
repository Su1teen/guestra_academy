import { Link } from "react-router";
import { ArrowRight, ArrowUpRight, Briefcase, ChevronDown } from "@/ui/icons";
import { cx } from "@/ui/primitives";
import { ORG_DEPTS, groupOf, type Hotel, type Role } from "@/data/hotels";

/*
 * Vacancies of the hotel: a collapsed row beside the page (wide screens) or a sheet (smaller screens),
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

/**
 * Beside the page: one quiet row «Вакансии · N». A click opens the list in place (the card grows and
 * Coach below gets smaller); vacancies are optional reading, so they start closed.
 */
export function VacancyCard({ hotel, roles, open, onOpen, className }: { hotel: Hotel; roles: Role[]; open: boolean; onOpen: (v: boolean) => void; className?: string }) {
  return (
    <section aria-labelledby="vac-h" className={cx("flex min-h-0 flex-col rounded-[24px] bg-surface shadow-card", className)}>
      <h2 id="vac-h">
        <button
          type="button"
          aria-expanded={open}
          aria-controls="vac-list"
          onClick={() => onOpen(!open)}
          className="flex w-full items-center gap-2.5 rounded-[24px] p-2 pr-4 text-left transition-colors hover:bg-surface-muted"
        >
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-surface-muted text-ink">
            <Briefcase className="size-[18px]" aria-hidden />
          </span>
          <span className="min-w-0 flex-1 text-[15px] font-semibold text-ink">
            Вакансии <span className="tabular text-ink-subtle">· {roles.length}</span>
          </span>
          <ChevronDown className={cx("size-4 shrink-0 text-ink-subtle transition-transform duration-300", open && "rotate-180")} aria-hidden />
        </button>
      </h2>
      <div id="vac-list" className={cx("grid min-h-0 transition-[grid-template-rows] duration-300 ease-out", open ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
        <div className="min-h-0 overflow-y-auto" inert={!open}>
          <p className="px-4 pb-1 text-[12.5px] text-ink-subtle">Кого набирает {hotel.name}</p>
          <VacancyList hotel={hotel} roles={roles} className="px-1 pb-3" />
        </div>
      </div>
    </section>
  );
}
