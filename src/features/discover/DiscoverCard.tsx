import { Link } from "react-router";
import { nextLevel } from "@/engine/discovery";
import { usePath } from "@/features/path/pathStore";
import { NextStepCard } from "./JourneyCard";
import { useDiscovery } from "./discoveryStore";
import { AccuracyMeter } from "./parts";
import { WaterOrb } from "@/ui/WaterOrb";
import { ChevronRight } from "@/ui/icons";

/** «Для тебя»: следующее открытие о себе — с тем, что оно откроет; потом — резюме. Крючок, а не обязаловка. */
export function DiscoverCard() {
  const d = useDiscovery();
  const hasAccount = usePath((s) => !!s.account);
  const next = nextLevel(d);
  if (!hasAccount || !d.done.spark) return null;
  // Все разделы пройдены: дальше резюме, справки, пробный день, Академия и вакансии.
  if (!next) return <NextStepCard className="md:col-span-2" />;
  return (
    <Link to={`/discover/${next.id}`} className="group mb-4 block rounded-[24px] md:col-span-2 bg-surface p-4 pr-5 shadow-card transition-colors hover:bg-surface-sunken lg:mb-5">
      <span className="flex items-center gap-4">
        <WaterOrb size={56} interactive={false} face mood="happy" className="shrink-0" />
        <span className="min-w-0 flex-1">
          <span className="block text-[13px] font-semibold text-ink-subtle">
            Следующее открытие · {next.minutes}
          </span>
          <span className="block truncate text-[16px] font-bold">
            {next.n}. {next.title}
          </span>
          <span className="block truncate text-[13.5px] text-ink-muted">{next.promise}</span>
        </span>
        <ChevronRight className="size-5 shrink-0 text-ink-subtle transition-transform group-hover:translate-x-0.5" />
      </span>
      <AccuracyMeter d={d} className="mt-3" />
    </Link>
  );
}
