import { Link } from "react-router";
import { ArrowRight } from "lucide-react";
import { useApp } from "@/store/store";
import { LEARNER_ID } from "@/data/org";
import { simulations } from "@/data/programs";
import { skillById } from "@/data/skills";
import { finishedRuns } from "@/engine/derive";
import { formatScore } from "@/engine/rubric";
import { PageHeader, Panel } from "@/ui/primitives";
import { levelLabel } from "@/ui/format";

export function SimulationCatalog() {
  const s = useApp();
  const featured = simulations.filter((x) => x.mechanic === "roleplay" || x.mechanic === "roleplay-crm");
  const rest = simulations.filter((x) => !featured.includes(x));
  const last = (id: string) => finishedRuns(s, LEARNER_ID, id).pop();

  const Row = ({ id }: { id: string }) => {
    const sim = simulations.find((x) => x.id === id)!;
    const r = last(id);
    return (
      <li>
        <Link
          to={`/simulation/${sim.id}`}
          className="group grid gap-3 px-4 py-4 transition-colors hover:bg-surface-sunken md:grid-cols-[minmax(0,1fr)_220px_130px_20px] md:items-center md:px-5"
        >
          <span className="min-w-0">
            <span className="flex flex-wrap items-center gap-2 text-[12px] font-medium text-ink-subtle">
              <span className="font-mono">{sim.id}</span>
              <span>·</span>
              <span>{sim.mechanicLabel}</span>
            </span>
            <span className="mt-1 block text-[16px] font-bold leading-snug text-ink">{sim.title}</span>
            <span className="mt-0.5 block text-[13.5px] leading-snug text-ink-muted">{sim.situation}</span>
          </span>
          <span className="text-[13px] text-ink-muted">
            <span className="font-semibold text-ink">{levelLabel[sim.difficulty]}</span> · ~{sim.minutes} мин
            <span className="mt-0.5 block truncate text-ink-subtle">{sim.skillIds.map((k) => skillById[k].name).join(", ")}</span>
          </span>
          <span className="text-[13px] md:text-right">
            {s.role === "learner" && r ? (
              <>
                <span className="text-[16px] font-extrabold text-ink tabular">
                  {r.result?.critical.length ? <span className="text-danger">крит.</span> : r.result?.score === null ? "проверка" : formatScore(r.result?.score)}
                </span>
                <span className="block text-[12px] text-ink-subtle">последняя попытка</span>
              </>
            ) : (
              <span className="text-ink-subtle">{s.role === "learner" ? "не начато" : ""}</span>
            )}
          </span>
          <ArrowRight className="hidden size-4 text-ink-subtle transition-transform group-hover:translate-x-0.5 group-hover:text-brand-900 md:block" aria-hidden />
        </Link>
      </li>
    );
  };

  return (
    <div className="animate-in mx-auto max-w-[1180px]">
      <PageHeader
        title="Тренажёры"
        description="Отработайте диалоги с гостями, работу в учебной CRM, аудит номеров и управление сменой."
      />
      <section aria-labelledby="dialogs">
        <h2 id="dialogs" className="mb-3.5 text-[19px] font-bold tracking-tight text-ink">
          Учебные диалоги и CRM
        </h2>
        <Panel className="overflow-hidden">
          <ul className="divide-y divide-line">
            {featured.map((x) => (
              <Row key={x.id} id={x.id} />
            ))}
          </ul>
        </Panel>
      </section>
      <section aria-labelledby="procedures" className="mt-10">
        <h2 id="procedures" className="mb-3.5 text-[19px] font-bold tracking-tight text-ink">
          Процедуры, аудит и виртуальная смена
        </h2>
        <Panel className="overflow-hidden">
          <ul className="divide-y divide-line">
            {rest.map((x) => (
              <Row key={x.id} id={x.id} />
            ))}
          </ul>
        </Panel>
      </section>
    </div>
  );
}
