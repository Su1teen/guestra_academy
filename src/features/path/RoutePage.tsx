import { useMemo, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router";
import { useJourney, STEP_PHOTO } from "@/features/discover/JourneyCard";
import { useApp } from "@/store/store";
import { useRhythm } from "@/features/rhythm/rhythmStore";
import { usePath } from "./pathStore";
import { startPath } from "./startPath";
import { careerFor, summit, type CareerStage } from "@/data/career";
import { ROLES, roleById, type RoleId } from "@/data/paths";
import { fitRoles, pathView, recommended } from "@/engine/path";
import { solvedSpheres } from "@/engine/today";
import { Button, cx } from "@/ui/primitives";
import { ArrowRight, Check, ChevronRight } from "@/ui/icons";

/** «Путь»: направление → точка А (сейчас) → этапы → точка Б, высшая позиция. Этап 1 — шаги до первой смены. */
export function RoutePage() {
  const st = usePath();
  const [picked, setPicked] = useState<RoleId>();
  const fit = useMemo(() => recommended(fitRoles(st.portrait, st.archetype))[0]?.role.id, [st.portrait, st.archetype]);
  if (!st.account) return <Navigate to="/start" replace />;
  const roleId = picked ?? st.active[0] ?? fit ?? "fo";
  const order = [...st.active, ...ROLES.map((r) => r.id).filter((id) => !st.active.includes(id))];
  const stages = careerFor(roleId);

  return (
    <div className="mx-auto w-full max-w-[760px] pb-16">
      <h1 className="font-display text-[34px] leading-[1.05] font-bold tracking-tight sm:text-[44px]">Твой путь</h1>

      <div role="group" aria-label="Направление" className="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 py-1 sm:mx-0 sm:flex-wrap sm:px-0">
        {order.map((id) => (
          <button
            key={id}
            type="button"
            aria-pressed={id === roleId}
            onClick={() => setPicked(id)}
            className={cx("h-10 shrink-0 rounded-full px-4 text-[14px] font-semibold transition-colors", id === roleId ? "bg-brand-900 text-on-brand" : "bg-surface-muted text-ink-muted hover:text-ink")}
          >
            {roleById[id].title}
          </button>
        ))}
      </div>

      <dl className="mt-5 grid grid-cols-[1fr_auto_1fr] items-center gap-3 rounded-[28px] bg-surface p-5 shadow-card sm:p-6">
        <div className="min-w-0">
          <dt className="text-[13.5px] font-semibold text-ink-subtle">Точка А</dt>
          <dd className="mt-1 text-[16px] leading-snug font-bold sm:text-[19px]">Ты сейчас</dd>
        </div>
        <ArrowRight className="size-5 text-ink-subtle" aria-hidden />
        <div className="min-w-0">
          <dt className="text-[13.5px] font-semibold text-ink-subtle">Точка Б</dt>
          <dd className="mt-1 font-display text-[20px] leading-[1.1] font-bold tracking-tight break-words hyphens-auto sm:text-[28px]">{summit(roleId)}</dd>
        </div>
      </dl>

      <ol className="mt-8" aria-label="Этапы до точки Б">
        {stages.map((x) => (
          <Stage key={`${roleId}:${x.n}`} stage={x} roleId={roleId} />
        ))}
      </ol>
      <p className="mt-2 text-[13.5px] text-ink-subtle">Отметки ты ставишь сам(а) — это твой план. Должность назначает работодатель.</p>
    </div>
  );
}

function Stage({ stage, roleId }: { stage: CareerStage; roleId: RoleId }) {
  const marks = usePath((s) => s.marks);
  const done = stage.tasks.filter((t) => marks[t.id]).length;
  const complete = stage.n > 1 && done === stage.tasks.length;
  const last = stage.n === 4;
  return (
    <li className="relative flex gap-3 pb-8 sm:gap-5">
      {!last && <span aria-hidden className="absolute top-10 bottom-0 left-[17px] w-0.5 bg-line-strong sm:left-[19px]" />}
      <span className={cx("relative grid size-9 shrink-0 place-items-center rounded-full text-[15px] font-bold tabular-nums sm:size-10", complete ? "bg-ink text-canvas" : stage.n === 1 ? "bg-accent text-accent-ink" : last ? "bg-brand-900 text-on-brand" : "bg-surface-muted text-ink-muted")}>
        {complete ? <Check className="size-4.5" aria-label="Готово" /> : last ? "Б" : stage.n}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[13.5px] font-semibold text-ink-subtle">
          {stage.n === 1 ? "Первый этап" : last ? "Точка Б" : `Этап ${stage.n}`}
          {stage.n > 1 && done > 0 && ` · ${done} из ${stage.tasks.length}`}
        </p>
        <h2 className="font-display text-[22px] leading-tight font-bold tracking-tight text-balance sm:text-[26px]">{stage.title}</h2>
        {stage.n === 1 ? <FirstStage roleId={roleId} /> : <Checklist tasks={stage.tasks} />}
      </div>
    </li>
  );
}

function Checklist({ tasks }: { tasks: CareerStage["tasks"] }) {
  const st = usePath();
  return (
    <ul className="mt-2 flex flex-col">
      {tasks.map((t) => (
        <li key={t.id}>
          <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-[14px] px-2 py-2.5 transition-colors hover:bg-surface">
            <input type="checkbox" checked={!!st.marks[t.id]} onChange={(e) => (e.target.checked ? st.mark(t.id) : st.unmark(t.id))} className="mt-0.5 size-5 shrink-0 accent-[var(--color-brand-900)]" />
            <span className={cx("text-[15.5px] leading-snug", st.marks[t.id] && "text-ink-muted")}>{t.text}</span>
          </label>
        </li>
      ))}
    </ul>
  );
}

/** До первой смены: пять шагов по приложению (любой порядок) и задания выбранного направления. */
function FirstStage({ roleId }: { roleId: RoleId }) {
  const { steps, next } = useJourney();
  const st = usePath();
  const s = useApp();
  const nav = useNavigate();
  const solved = useRhythm((r) => r.cases);
  const v = useMemo(() => pathView(roleId, s, st.marks, { caseSpheres: solvedSpheres(solved) }), [roleId, s, st.marks, solved]);
  const active = st.active.includes(roleId);

  return (
    <>
      <ol className="mt-3 flex flex-col gap-1" aria-label="Шаги пути">
        {steps.map((x) => {
          const now = x.id === next?.id;
          return (
            <li key={x.id} aria-current={now ? "step" : undefined}>
              {now ? (
                <Link to={x.to} className="group my-1 flex gap-4 rounded-[24px] bg-surface p-3 shadow-card transition-colors hover:bg-surface-sunken sm:p-4">
                  <img src={STEP_PHOTO[x.id]} alt="" className="hidden w-40 shrink-0 self-stretch rounded-[16px] object-cover sm:block" />
                  <span className="min-w-0 flex-1 p-1">
                    <span className="block font-display text-[20px] leading-tight font-bold tracking-tight text-balance">{x.title}</span>
                    <span className="mt-1 block text-[15px] leading-snug text-ink-muted">{x.text}</span>
                    <span className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
                      <span className="inline-flex h-11 items-center gap-2 rounded-full bg-brand-900 px-5 text-[15px] font-semibold text-on-brand">{x.cta} <ArrowRight className="size-4.5" aria-hidden /></span>
                      <span className="text-[14.5px] text-ink-muted">{[x.time, x.optional && "по желанию"].filter(Boolean).join(", ")}</span>
                    </span>
                  </span>
                </Link>
              ) : (
                <Link to={x.to} className="flex min-h-12 items-center gap-3 rounded-[16px] px-2 py-2 transition-colors hover:bg-surface">
                  <span aria-hidden className={cx("grid size-5 shrink-0 place-items-center rounded-full", x.done ? "bg-ink text-canvas" : "ring-2 ring-line-strong ring-inset")}>{x.done && <Check className="size-3" />}</span>
                  <span className="min-w-0 flex-1 text-[15.5px] leading-snug font-semibold">{x.title}</span>
                  <span className="text-[13.5px] text-ink-subtle">{x.done ? "Готово" : [x.time, x.optional && "по желанию"].filter(Boolean).join(", ")}</span>
                  <ChevronRight className="size-4 shrink-0 text-ink-subtle" aria-hidden />
                </Link>
              )}
            </li>
          );
        })}
      </ol>
      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
        <Button
          variant="secondary"
          onClick={() => {
            startPath(roleId);
            nav("/path/role");
          }}
        >
          {active ? "Задания направления" : "Выбрать это направление"}
        </Button>
        {active && <span className="text-[14px] text-ink-muted">Закрыто шагов: {v.stepsDone} из {v.steps.length}</span>}
      </div>
    </>
  );
}
