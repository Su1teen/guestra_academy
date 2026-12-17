import { useMemo } from "react";
import { Link } from "react-router";
import { useApp } from "@/store/store";
import { usePath } from "./pathStore";
import { pathView } from "@/engine/path";
import { roleById } from "@/data/paths";
import { simulations } from "@/data/programs";
import { examById } from "@/data/exams";
import { WaterOrb } from "@/ui/WaterOrb";
import { ChevronRight } from "@/ui/icons";

/** Top of «Для тебя»: the path in one line and the one next task. Or the invitation to start. */
export function PathCard() {
  const st = usePath();
  const s = useApp();
  const roleId = st.active[0];
  const v = useMemo(() => (roleId ? pathView(roleId, s, st.marks) : null), [roleId, s, st.marks]);

  if (!v) {
    const done = !!st.portraitDone;
    return (
      <Link
        to={done ? "/path/tree" : "/start"}
        className="group mb-4 flex items-center gap-4 rounded-[24px] bg-surface p-3 pr-5 shadow-card transition-colors hover:bg-surface-sunken lg:mb-5"
      >
        <WaterOrb size={56} interactive={false} className="shrink-0" />
        <span className="min-w-0 flex-1">
          <span className="block text-[16px] font-bold">{done ? "Выбери своё направление" : "Найди своё направление в сервисе"}</span>
          <span className="block text-[13.5px] text-ink-muted">{done ? "Знакомство пройдено — осталось выбрать путь" : "Знакомство · 2 минуты"}</span>
        </span>
        <ChevronRight className="size-5 shrink-0 text-ink-subtle transition-transform group-hover:translate-x-0.5" />
      </Link>
    );
  }

  const t = v.next?.task;
  const lessons = s.lessons;
  const what = !t
    ? "Точка Б достигнута"
    : t.kind === "lesson"
      ? `Урок «${lessons.find((l) => l.id === t.ref)?.title ?? ""}»`
      : t.kind === "simulation"
        ? `Практика «${simulations.find((x) => x.id === t.ref)?.title ?? ""}»`
        : t.kind === "exam"
          ? `Экзамен «${examById[t.ref!]?.title ?? ""}»`
          : t.title;

  return (
    <Link to="/path" className="group mb-4 flex items-center gap-4 rounded-[24px] bg-surface p-3 pr-5 shadow-card transition-colors hover:bg-surface-sunken lg:mb-5" aria-label={`Открыть путь: ${roleById[v.role.id].pointB}`}>
      <WaterOrb size={56} level={Math.max(0.1, v.stepsDone / 5)} interactive={false} className="shrink-0" />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[16px] font-bold">{v.role.pointB}</span>
        <span className="block truncate text-[13.5px] text-ink-muted">
          {v.reachedB ? what : `Шаг ${v.stepsDone + 1} из 5 · ${what}`}
        </span>
      </span>
      <ChevronRight className="size-5 shrink-0 text-ink-subtle transition-transform group-hover:translate-x-0.5" />
    </Link>
  );
}
