import { useMemo } from "react";
import { Link } from "react-router";
import { useApp } from "@/store/store";
import { usePath } from "./pathStore";
import { pathView } from "@/engine/path";
import { roleById } from "@/data/paths";
import { taskTitle } from "./taskTitle";
import { useRhythm } from "@/features/rhythm/rhythmStore";
import { solvedSpheres } from "@/engine/today";
import { WaterOrb } from "@/ui/WaterOrb";
import { ChevronRight } from "@/ui/icons";

/** Top of «Для тебя»: the path in one line and the one next task. Or the invitation to start. */
export function PathCard() {
  const st = usePath();
  const s = useApp();
  const roleId = st.active[0];
  const solved = useRhythm((r) => r.cases);
  const v = useMemo(() => (roleId ? pathView(roleId, s, st.marks, { caseSpheres: solvedSpheres(solved) }) : null), [roleId, s, st.marks, solved]);

  if (!v) {
    const done = !!st.portraitDone;
    return (
      <Link
        to={done ? "/discover" : "/start"}
        className="group mb-4 flex items-center gap-4 rounded-[24px] bg-surface p-3 pr-5 shadow-card transition-colors hover:bg-surface-sunken lg:mb-5"
      >
        <WaterOrb size={56} interactive={false} className="shrink-0" />
        <span className="min-w-0 flex-1">
          <span className="block text-[16px] font-bold">{done ? "Выбери своё направление" : "Найди своё направление в сервисе"}</span>
          <span className="block text-[13.5px] text-ink-muted">{done ? "Твои профессии готовы — выбери, с чего начать путь" : "Первый уровень · полторы минуты"}</span>
        </span>
        <ChevronRight className="size-5 shrink-0 text-ink-subtle transition-transform group-hover:translate-x-0.5" />
      </Link>
    );
  }

  const t = v.next?.task;
  const what = t ? taskTitle(t) : "Первый этап пройден";

  return (
    <Link to="/path/role" className="group mb-4 flex items-center gap-4 rounded-[24px] bg-surface p-3 pr-5 shadow-card transition-colors hover:bg-surface-sunken lg:mb-5" aria-label={`Открыть путь: ${roleById[v.role.id].pointB}`}>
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
