import { useMemo, useRef, useState } from "react";
import { Navigate, useNavigate } from "react-router";
import { useJourney, STEP_PHOTO } from "@/features/discover/JourneyCard";
import { useApp } from "@/store/store";
import { useRhythm } from "@/features/rhythm/rhythmStore";
import { usePath } from "./pathStore";
import { startPath } from "./startPath";
import { useDesktop } from "./TreePage";
import { careerFor, summit } from "@/data/career";
import { ROLES, roleById, type RoleId } from "@/data/paths";
import { fitRoles, pathView, recommended } from "@/engine/path";
import { solvedSpheres } from "@/engine/today";
import { plural } from "@/engine/rhythm";
import { Button, ButtonLink, cx } from "@/ui/primitives";
import { ArrowRight, Check, ChevronDown } from "@/ui/icons";

/** Сколько этапов впереди видно целиком: текущий и два следующих. Дальше — под размытием. */
const AHEAD = 3;

interface Milestone {
  id: string;
  title: string;
  done: boolean;
  /** Должность или первая смена: крупная отметка на карте. */
  flag?: boolean;
  /** Открыт всегда, даже если до него далеко: справки из eGov и Enbek показываем сразу. */
  always?: boolean;
  text: string;
  photo?: string;
  action: { kind: "link"; to: string; label: string; meta?: string } | { kind: "tasks" } | { kind: "mark" } | { kind: "none" };
}

/** «Путь»: карта от точки А до точки Б. Ближайшие этапы открыты, дальние размыты, вершина видна всегда. */
export function RoutePage() {
  const st = usePath();
  const [picked, setPicked] = useState<RoleId>();
  const fit = useMemo(() => recommended(fitRoles(st.portrait, st.archetype))[0]?.role.id, [st.portrait, st.archetype]);
  if (!st.account) return <Navigate to="/start" replace />;
  const roleId = picked ?? st.active[0] ?? fit ?? "fo";

  return (
    <div className="mx-auto w-full max-w-[760px] pb-16">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="font-display text-[34px] leading-[1.05] font-bold tracking-tight sm:text-[44px]">Твой путь</h1>
        <label className="relative max-w-full">
          <span className="sr-only">Направление</span>
          <select value={roleId} onChange={(e) => setPicked(e.target.value as RoleId)} className="h-11 max-w-full appearance-none rounded-full bg-surface pr-10 pl-4 text-[14.5px] font-semibold text-ink shadow-card outline-none focus-visible:ring-3 focus-visible:ring-accent">
            {ROLES.map((r) => (
              <option key={r.id} value={r.id}>{r.title}</option>
            ))}
          </select>
          <ChevronDown aria-hidden className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-ink-subtle" />
        </label>
      </div>
      <Roadmap key={roleId} roleId={roleId} />
    </div>
  );
}

function useMilestones(roleId: RoleId): Milestone[] {
  const { steps } = useJourney();
  const marks = usePath((s) => s.marks);
  const s = useApp();
  const solved = useRhythm((r) => r.cases);
  const v = pathView(roleId, s, marks, { caseSpheres: solvedSpheres(solved) });
  const role = roleById[roleId];

  const start: Milestone[] = steps.map((x) => ({
    id: x.id,
    title: x.id === "docs" ? "Справки из eGov и Enbek" : x.title,
    always: x.id === "docs",
    done: x.done || !!x.skipped,
    text: x.text,
    photo: STEP_PHOTO[x.id],
    action: { kind: "link", to: x.to, label: x.cta, meta: [x.time, x.optional && "по желанию"].filter(Boolean).join(", ") },
  }));
  const shift: Milestone = { id: "shift", title: role.pointB, done: v.reachedB, flag: true, photo: role.photo, text: `Задания направления: закрыто шагов ${v.stepsDone} из ${v.steps.length}.`, action: { kind: "tasks" } };

  const ladder = careerFor(roleId).slice(1).flatMap((stage) => {
    const tasks: Milestone[] = stage.tasks.map((t) => ({ id: t.id, title: t.text, done: !!marks[t.id], text: `На этапе «${stage.title}».`, action: { kind: "mark" } }));
    // Вершина — не точка на карте, а финальная карточка под ней.
    if (stage.n === 4) return tasks;
    return [...tasks, { id: `flag-${stage.n}`, title: stage.title, done: tasks.every((t) => t.done), flag: true, text: "Должность назначает работодатель. Отметки выше — твоя готовность к ней.", action: { kind: "none" } } satisfies Milestone];
  });
  return [...start, shift, ...ladder];
}

function Roadmap({ roleId }: { roleId: RoleId }) {
  const items = useMilestones(roleId);
  const cols = useDesktop() ? 4 : 3;
  const [sel, setSel] = useState<string>();
  const panel = useRef<HTMLDivElement>(null);
  const now = items.findIndex((x) => !x.done);
  const current = now === -1 ? items.length : now;
  const open = (i: number) => items[i].done || !!items[i].always || i < current + AHEAD;
  const hidden = items.filter((_, i) => !open(i)).length;
  const chosen = items.find((x, i) => x.id === sel && open(i)) ?? items[current];
  const reached = current === items.length && items.length > 0;
  const left = items.filter((x) => !x.done).length + 1;

  return (
    <>
      <p className="mt-2 text-[15px] text-ink-muted">
        До точки Б «{summit(roleId)}» — {left} {plural(left, ["этап", "этапа", "этапов"])}. Пройдено {items.length + 1 - left}.
      </p>

      <div ref={panel} className="mt-4 scroll-mt-4">{chosen && <Panel item={chosen} roleId={roleId} isNow={chosen === items[current]} />}</div>

      <ol className="mt-6 grid" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }} aria-label="Этапы до точки Б">
        {items.map((x, i) => {
          const row = Math.floor(i / cols);
          const back = row % 2 === 1;
          const col = back ? cols - 1 - (i % cols) : i % cols;
          const turn = i % cols === cols - 1;
          return (
            <li key={x.id} aria-current={i === current ? "step" : undefined} aria-hidden={!open(i) || undefined} className="relative flex justify-center pb-5" style={{ gridColumnStart: col + 1, gridRowStart: row + 1 }}>
              {/* Дорога к следующей точке: вбок по ряду или вниз на повороте. Последняя ведёт к точке Б. */}
              <span
                aria-hidden
                className={cx(
                  "absolute border-dashed",
                  x.done ? "border-ink" : "border-line-strong",
                  turn || i === items.length - 1 ? "top-7 left-1/2 h-full -translate-x-1/2 border-l-[3px]" : cx("top-7 w-full border-t-[3px]", back ? "right-1/2" : "left-1/2"),
                )}
              />
              <Node item={x} n={i + 1} now={i === current} selected={chosen?.id === x.id} open={open(i)} onPick={() => { setSel(x.id); panel.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }); }} />
            </li>
          );
        })}
      </ol>

      <section aria-labelledby="summit-t" className="relative flex overflow-hidden rounded-[30px] bg-brand-900 text-on-brand shadow-card">
        <div className="min-w-0 flex-1 p-6 sm:p-8">
          <p className="text-[13.5px] font-semibold opacity-75">{reached ? "Ты здесь" : "Точка Б"}</p>
          <h2 id="summit-t" className="mt-1 font-display text-[28px] leading-[1.08] font-bold tracking-tight break-words hyphens-auto sm:text-[38px]">{summit(roleId)}</h2>
          {hidden > 0 && <p className="mt-3 max-w-[40ch] text-[14.5px] opacity-75">Ещё {hidden} {plural(hidden, ["этап откроется", "этапа откроются", "этапов откроются"])} по мере пути.</p>}
        </div>
        <img src={roleById[roleId].photo} alt="" className="w-[30%] shrink-0 object-cover sm:w-[36%]" />
      </section>
      <p className="mt-3 text-[13.5px] text-ink-subtle">Отметки ты ставишь сам(а) — это твой план. Должность назначает работодатель.</p>
    </>
  );
}

function Node({ item, n, now, selected, open, onPick }: { item: Milestone; n: number; now: boolean; selected: boolean; open: boolean; onPick: () => void }) {
  const dot = (
    <span
      className={cx(
        "relative grid place-items-center font-display font-bold tabular-nums ring-4 ring-canvas",
        item.flag ? "size-14 rounded-[18px] text-[18px]" : "mt-1 size-12 rounded-full text-[16px]",
        !open ? "bg-surface-muted text-ink-subtle" : item.done ? "bg-ink text-canvas" : now ? "bg-accent text-accent-ink" : item.flag ? "bg-brand-900 text-on-brand" : "bg-surface text-ink shadow-card",
      )}
    >
      {now && <span aria-hidden className="absolute -inset-1 animate-ping rounded-[inherit] bg-accent opacity-30 motion-reduce:hidden" />}
      {item.done ? <Check className="size-5" aria-label="Готово" /> : item.flag ? "★" : n}
    </span>
  );
  const label = <span className={cx("line-clamp-3 rounded-[10px] bg-canvas px-1.5 text-center text-[12.5px] leading-tight break-words hyphens-auto sm:text-[13.5px]", item.flag || now ? "font-bold" : "font-semibold text-ink-muted")}>{item.title}</span>;
  const box = "relative z-10 flex w-full max-w-[160px] flex-col items-center gap-2";
  if (!open) return <div className={cx(box, "pointer-events-none select-none")}>{dot}<span className="opacity-60 blur-[5px]">{label}</span></div>;
  return (
    <button type="button" onClick={onPick} aria-pressed={selected} className={cx(box, "group rounded-[20px] outline-none")}>
      <span className={cx("rounded-[22px] transition-transform group-hover:scale-105 group-focus-visible:ring-3 group-focus-visible:ring-accent", selected && !now && "ring-3 ring-ink", !item.flag && "rounded-full")}>{dot}</span>
      {label}
    </button>
  );
}

/** Выбранный этап крупно: что это и одна кнопка. */
function Panel({ item, roleId, isNow }: { item: Milestone; roleId: RoleId; isNow: boolean }) {
  const st = usePath();
  const nav = useNavigate();
  const a = item.action;
  return (
    <section aria-label="Выбранный этап" className="flex gap-4 rounded-[28px] bg-surface p-3 shadow-card sm:p-4">
      {item.photo && <img src={item.photo} alt="" className="hidden w-44 shrink-0 self-stretch rounded-[18px] object-cover sm:block" />}
      <div className="min-w-0 flex-1 p-2">
        <p className="text-[13.5px] font-semibold text-ink-subtle">{item.done ? "Готово" : isNow ? "Ты здесь" : "Впереди"}</p>
        <h2 className="font-display text-[21px] leading-tight font-bold tracking-tight text-balance sm:text-[24px]">{item.title}</h2>
        <p className="mt-1 text-[14.5px] leading-snug text-ink-muted">{item.text}</p>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 empty:hidden">
          {a.kind === "link" && (
            <>
              <ButtonLink to={a.to}>{a.label} <ArrowRight className="size-4" aria-hidden /></ButtonLink>
              {a.meta && <span className="text-[14px] text-ink-muted">{a.meta}</span>}
            </>
          )}
          {a.kind === "tasks" && (
            <Button onClick={() => { startPath(roleId); nav("/path/role"); }}>{st.active.includes(roleId) ? "Задания направления" : "Выбрать это направление"}</Button>
          )}
          {a.kind === "mark" && (
            <Button variant={item.done ? "secondary" : "primary"} onClick={() => (item.done ? st.unmark(item.id) : st.mark(item.id))}>{item.done ? "Снять отметку" : "Уже умею"}</Button>
          )}
        </div>
      </div>
    </section>
  );
}
