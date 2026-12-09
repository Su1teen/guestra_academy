import { Construction } from "lucide-react";
import { EmptyState } from "@/ui/primitives";

/** Temporary scaffold during the phased build; removed before phase 3 is accepted. */
export function Upcoming({ title }: { title: string }) {
  return <EmptyState icon={Construction} title={title} text="Раздел собирается на следующей фазе реализации." />;
}
