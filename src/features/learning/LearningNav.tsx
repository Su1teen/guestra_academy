import { Link } from "react-router";
import { cx } from "@/ui/primitives";

const sections = [
  { href: "/learning", title: "Материалы" },
  { href: "/learning?view=practice", title: "Практика" },
  { href: "/learning?view=checks", title: "Проверки" },
] as const;

export function LearningNav({ selected = "materials" }: { selected?: "materials" | "practice" | "checks" }) {
  return (
    <nav aria-label="Разделы учёбы" className="mb-5 flex gap-1 rounded-[18px] bg-surface-muted p-1 sm:max-w-[460px]">
      {sections.map((item, i) => {
        const active = selected === ["materials", "practice", "checks"][i];
        return <Link key={item.href} to={item.href} aria-current={active ? "page" : undefined} className={cx("flex min-h-10 flex-1 items-center justify-center rounded-[14px] px-2 text-center text-[14px] font-semibold transition-colors", active ? "bg-surface text-ink shadow-card" : "text-ink-muted hover:text-ink")}>{item.title}</Link>;
      })}
    </nav>
  );
}