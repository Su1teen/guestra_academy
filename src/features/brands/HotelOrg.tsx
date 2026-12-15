import { cx } from "@/ui/primitives";
import { ORG_DEPTS, ORG_SIDE, ORG_TOP, type OrgDept, type Role } from "@/data/hotels";

/*
 * Hotel org chart: General Manager, the Operations Manager to the right, five services below.
 * Wide screens draw it as a tree with arrows; the phone gets the same tree as a vertical spine.
 */

const Arrow = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 10 8" className={cx("size-2.5 fill-line-strong", className)} aria-hidden>
    <path d="M0 0h10L5 8z" />
  </svg>
);

function Head({ node, strong }: { node: typeof ORG_TOP; strong?: boolean }) {
  return (
    <div className={cx("rounded-[22px] px-5 py-3.5 text-center shadow-card", strong ? "bg-brand-900 text-on-brand" : "bg-surface text-ink")}>
      <p className="text-[15.5px] font-bold leading-tight">{node.en}</p>
      <p className={cx("text-[12.5px]", strong ? "text-on-brand/75" : "text-ink-subtle")}>{node.name}</p>
    </div>
  );
}

function DeptCard({ d, count }: { d: OrgDept; count: number }) {
  return (
    <div className={cx("h-full rounded-[22px] p-4 shadow-card", d.you ? "bg-accent-soft ring-2 ring-accent" : "bg-surface")}>
      <p className="text-[15.5px] font-bold leading-tight text-ink">{d.en}</p>
      <p className="text-[13px] text-ink-muted">{d.name}</p>
      <p className="mt-1 text-[12px] text-ink-subtle">{d.head}</p>
      <ul className="mt-3 flex flex-wrap gap-1">
        {d.teams.map((t) => (
          <li key={t} className="rounded-full bg-surface-muted px-2 py-0.5 text-[11.5px] font-medium text-ink">
            {t}
          </li>
        ))}
      </ul>
      {(d.you || count > 0) && (
        <p className="mt-3 flex flex-wrap gap-x-2 text-[12.5px] font-semibold text-ink">
          {d.you && <span>{d.you}</span>}
          {count > 0 && <span className="text-accent-text">{count === 1 ? "1 вакансия" : count < 5 ? `${count} вакансии` : `${count} вакансий`}</span>}
        </p>
      )}
    </div>
  );
}

export function HotelOrg({ roles }: { roles: Role[] }) {
  const count = (id: OrgDept["id"]) => roles.filter((r) => r.dept === id).length;
  return (
    <>
      {/* wide: tree */}
      <div className="hidden md:block">
        <div className="grid grid-cols-[1fr_auto_1fr] items-center">
          <span />
          <Head node={ORG_TOP} strong />
          <div className="flex items-center">
            <span className="h-0.5 w-10 bg-line-strong lg:w-16" aria-hidden />
            <Arrow className="-ml-1 -rotate-90" />
            <Head node={ORG_SIDE} />
          </div>
        </div>
        <div className="mx-auto h-6 w-0.5 bg-line-strong" aria-hidden />
        <ol className="relative grid grid-cols-5 gap-3">
          <span className="absolute left-[10%] right-[10%] top-0 h-0.5 bg-line-strong" aria-hidden />
          {ORG_DEPTS.map((d) => (
            <li key={d.id} className="flex flex-col items-center">
              <span className="h-4 w-0.5 bg-line-strong" aria-hidden />
              <Arrow className="-mt-0.5 mb-1.5" />
              <DeptCard d={d} count={count(d.id)} />
            </li>
          ))}
        </ol>
      </div>

      {/* phone: spine */}
      <div className="md:hidden">
        <div className="flex items-stretch gap-2">
          <div className="min-w-0 flex-1">
            <Head node={ORG_TOP} strong />
          </div>
          <div className="flex items-center">
            <span className="h-0.5 w-3 bg-line-strong" aria-hidden />
            <Arrow className="-ml-1 -rotate-90" />
          </div>
          <div className="min-w-0 flex-1">
            <Head node={ORG_SIDE} />
          </div>
        </div>
        <ol className="relative ml-6 mt-0 border-l-2 border-line-strong pt-3">
          {ORG_DEPTS.map((d) => (
            <li key={d.id} className="relative pb-3 pl-6 last:pb-0">
              <span className="absolute -left-0.5 top-7 h-0.5 w-4 bg-line-strong" aria-hidden />
              <Arrow className="absolute left-3.5 top-[23px] -rotate-90" />
              <DeptCard d={d} count={count(d.id)} />
            </li>
          ))}
        </ol>
      </div>
    </>
  );
}
