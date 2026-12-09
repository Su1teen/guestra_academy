import { Link } from "react-router";
import { ArrowRight } from "lucide-react";
import { useApp } from "@/store/store";
import { LEARNER_ID } from "@/data/org";
import { simulations } from "@/data/programs";
import { skillById } from "@/data/skills";
import { finishedRuns } from "@/engine/derive";
import { formatScore } from "@/engine/rubric";
import { PageHeader, Pill } from "@/ui/primitives";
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
        <Link to={`/simulation/${sim.id}`} className="group grid gap-3 px-4 py-4 hover:bg-canvas md:grid-cols-[minmax(0,1fr)_200px_120px_20px] md:items-center md:px-5">
          <span className="min-w-0">
            <span className="flex flex-wrap items-center gap-2 text-[12.5px] font-semibold text-ink-muted">
              <span className="tabular">{sim.id}</span>
              <Pill tone="brand">{sim.mechanicLabel}</Pill>
            </span>
            <span className="mt-1 block text-[15.5px] font-bold leading-snug">{sim.title}</span>
            <span className="mt-0.5 block text-[13.5px] leading-snug text-ink-muted">{sim.situation}</span>
          </span>
          <span className="text-[13px] text-ink-muted">
            {levelLabel[sim.difficulty]} · ~{sim.minutes} мин
            <span className="block truncate">{sim.skillIds.map((k) => skillById[k].name).join(", ")}</span>
          </span>
          <span className="text-[13px] md:text-right">
            {s.role === "learner" && r ? (
              <>
                <span className="font-bold tabular">{r.result?.critical.length ? "крит." : r.result?.score === null ? "проверка" : formatScore(r.result?.score)}</span>
                <span className="block text-ink-subtle">последняя попытка</span>
              </>
            ) : (
              <span className="text-ink-subtle">{s.role === "learner" ? "не начато" : ""}</span>
            )}
          </span>
          <ArrowRight className="hidden size-4 text-ink-subtle transition-transform group-hover:translate-x-0.5 md:block" aria-hidden />
        </Link>
      </li>
    );
  };

  return (
    <div className="animate-in">
      <PageHeader
        title="Simulation"
        description="Практика рабочих ситуаций: учебный диалог с гостем, учебная CRM, процедуры и виртуальная смена. Тренировки можно повторять; история попыток сохраняется."
      />
      <section aria-labelledby="dialogs">
        <h2 id="dialogs" className="mb-3 text-[18px] font-bold">
          Учебные диалоги
        </h2>
        <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
          {featured.map((x) => (
            <Row key={x.id} id={x.id} />
          ))}
        </ul>
      </section>
      <section aria-labelledby="procedures" className="mt-10">
        <h2 id="procedures" className="mb-3 text-[18px] font-bold">
          Процедуры и смены
        </h2>
        <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
          {rest.map((x) => (
            <Row key={x.id} id={x.id} />
          ))}
        </ul>
      </section>
    </div>
  );
}
