import { Link } from "react-router";
import { cvTips } from "@/engine/cv";
import { cx } from "@/ui/primitives";
import { ArrowRight, Check, FileText } from "@/ui/icons";
import { useCv } from "./cvStore";

/** Карточка в портрете и на бирже: есть резюме или нет, один шаг дальше. */
export function CvCard({ className }: { className?: string }) {
  const cv = useCv((s) => s.cv);
  const tips = cv ? cvTips(cv) : [];
  return (
    <Link to="/cv" className={cx("flex items-center gap-4 rounded-[24px] bg-surface p-4 shadow-card transition-colors hover:bg-surface-sunken", className)}>
      <span className={cx("grid size-11 shrink-0 place-items-center rounded-full", cv ? "bg-ink text-canvas" : "bg-accent text-accent-ink")}>{cv ? <Check className="size-5" /> : <FileText className="size-5" />}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15.5px] font-bold">{cv ? "Резюме готово" : "Добавь резюме"}</span>
        <span className="block text-[13.5px] leading-snug text-ink-muted">{cv ? (tips[0]?.text ?? "Уходит вместе с откликом") : "Загрузи файл или собери с Coach — мэтчи станут точнее"}</span>
      </span>
      <ArrowRight className="size-5 shrink-0 text-ink-subtle" />
    </Link>
  );
}
