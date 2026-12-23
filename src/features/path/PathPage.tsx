import { lower } from "@/i18n/runtime";
import { DayBanner } from "../day/DayBanner";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import { useApp } from "@/store/store";
import { usePath } from "./pathStore";
import { CoachMemory } from "../guide/CoachMemory";
import { NOT_MINE_REASONS, roleById, type PathTask, type RoleId } from "@/data/paths";
import { taskTitle } from "./taskTitle";
import { ReminderSheet } from "@/features/rhythm/ReminderSheet";
import { applyNeed, casesForRole, CASES_NEEDED, fitRoles, pathView, suggestNext, type StepView, type TaskState } from "@/engine/path";
import { useRhythm } from "@/features/rhythm/rhythmStore";
import { solvedSpheres } from "@/engine/today";
import { WaterOrb } from "@/ui/WaterOrb";
import { Button, ButtonLink, cx } from "@/ui/primitives";
import { Check, ChevronDown, PersonSimpleWalk, Plus, PlayCircle, Route, Undo2 } from "@/ui/icons";

/** «Путь»: point B on top, five steps from A to B, online tasks detected by the app, real-life tasks marked by the person. */
export function PathPage() {
  const st = usePath();
  const s = useApp();
  const nav = useNavigate();
  const [after, setAfter] = useState<{ dropped: RoleId; reason?: string } | null>(null);
  // Ask once, right after the first path is chosen: when is it convenient to be reminded.
  const asked = useRhythm((r) => r.reminders !== undefined);
  const [remind, setRemind] = useState(false);
  useEffect(() => {
    if (st.active.length && !asked) {
      const t = setTimeout(() => setRemind(true), 900);
      return () => clearTimeout(t);
    }
  }, [st.active.length, asked]);

  if (!st.active.length) {
    return <div className="mx-auto max-w-[880px]"><CoachMemory context="path" className="mb-4" />{after ? <AfterDrop dropped={after.dropped} /> : <Invite done={!!st.portraitDone} />}</div>;
  }
  const roleId = st.active[0];
  return (
    <div className="mx-auto max-w-[880px] pb-16">
      <div className="mb-5 flex flex-wrap items-center gap-2" role="tablist" aria-label="Мои пути">
          {st.active.map((id) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={id === roleId}
              onClick={() => st.focus(id)}
              className={cx("h-9 rounded-full px-4 text-[14px] font-semibold transition-colors", id === roleId ? "bg-brand-900 text-on-brand" : "bg-surface-muted text-ink-muted hover:text-ink")}
            >
              {roleById[id].title}
            </button>
          ))}
          <Link to="/path/tree" className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[14px] font-semibold text-ink-muted hover:bg-surface-muted hover:text-ink">
            <Plus className="size-4" /> {st.active.length < 2 ? "Ещё направление" : "Все направления"}
          </Link>
          <Link to="/discover" className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[14px] font-semibold text-ink-muted hover:bg-surface-muted hover:text-ink">
            Мой портрет
          </Link>
        </div>
      <CoachMemory context="path" className="mb-4" />
      {roleId === "fo" && <DayBanner className="mb-4" />}
      <ReminderSheet open={remind} onOpenChange={setRemind} />
      <OnePath
        key={roleId}
        roleId={roleId}
        state={s}
        onDrop={(reason, notMine) => {
          st.drop(roleId, reason, notMine);
          if (usePath.getState().active.length === 0) setAfter({ dropped: roleId, reason });
          else nav("/path/role");
        }}
      />
    </div>
  );
}

function OnePath({ roleId, state, onDrop }: { roleId: RoleId; state: ReturnType<typeof useApp.getState>; onDrop: (reason: string | undefined, notMine: boolean) => void }) {
  const st = usePath();
  const solved = useRhythm((r) => r.cases);
  const v = useMemo(() => pathView(roleId, state, st.marks, { caseSpheres: solvedSpheres(solved) }), [roleId, state, st.marks, solved]);
  const prevDone = useRef(v.stepsDone);
  const [justClosed, setJustClosed] = useState<number | null>(null);
  useEffect(() => {
    if (v.stepsDone > prevDone.current) {
      setJustClosed(v.stepsDone);
      const t = setTimeout(() => setJustClosed(null), 4200);
      prevDone.current = v.stepsDone;
      return () => clearTimeout(t);
    }
    prevDone.current = v.stepsDone;
  }, [v.stepsDone]);
  const role = v.role;
  const level = Math.max(0.1, v.stepsDone / 5);

  return (
    <>
      <section className="relative overflow-hidden rounded-[30px] bg-surface shadow-card">
        <div className="grid gap-0 md:grid-cols-[1fr_300px]">
          <div className="flex flex-col gap-4 p-6 sm:p-8">
            <p className="text-[14px] font-semibold text-ink-muted">
              {role.title} · {v.reachedB ? "первый этап пройден" : `шаг ${Math.min(v.stepsDone + 1, 5)} из 5`}
            </p>
            <h1 className="font-display text-[30px] leading-[1.05] font-bold tracking-tight sm:text-[38px]">
              <span className="text-ink-subtle">Первая цель: </span>
              {role.pointB}
            </h1>
            <ol className="flex gap-1.5" aria-label="Шаги">
              {v.steps.map((x) => (
                <li key={x.step.n} className={cx("h-1.5 flex-1 rounded-full transition-colors duration-700", x.phase === "done" ? "bg-accent" : x.phase === "current" ? "bg-ink" : "bg-line-strong")} title={x.step.title} />
              ))}
            </ol>
            {v.next && !v.reachedB && (
              <div className="mt-1 flex flex-wrap items-center gap-3 rounded-[20px] bg-surface-sunken p-3 pl-4">
                <span className="min-w-0 flex-1 text-[14.5px]">
                  <span className="font-semibold">Сейчас:</span> {taskTitle(v.next.task)}
                </span>
                <a href={`#task-${cssId(v.next.task.id)}`} className="inline-flex h-10 items-center rounded-full bg-brand-900 px-4 text-[14px] font-semibold text-on-brand hover:bg-brand-700">
                  К заданию
                </a>
              </div>
            )}
          </div>
          <div className="relative hidden min-h-[240px] md:block">
            <img src={role.photo} alt="" className="absolute inset-0 size-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-r from-surface via-surface/10 to-transparent" />
            <div className="absolute right-6 bottom-6">
              <WaterOrb size={96} level={level} interactive={false} label={`Пройдено шагов: ${v.stepsDone} из 5`} />
            </div>
          </div>
        </div>
      </section>

      {justClosed && (
        <div role="status" className="anim-bubble glass fixed inset-x-4 bottom-[100px] z-30 mx-auto flex max-w-[460px] items-center gap-3 rounded-[22px] p-4 shadow-pop lg:bottom-8">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent text-accent-ink">
            <Check className="size-5" />
          </span>
          <span className="text-[14.5px]">
            <span className="font-semibold">Шаг {justClosed} закрыт.</span> {justClosed < 5 ? `Дальше — ${lower(v.steps[justClosed].step.title)}.` : "Первый этап пройден."}
          </span>
        </div>
      )}

      {v.reachedB ? <PointB roleId={roleId} /> : null}

      <ol className="relative mt-8 flex flex-col gap-4">
        <span aria-hidden className="absolute top-8 bottom-8 left-[23px] w-[2px] bg-line" />
        {v.steps.map((x) => (
          <Step key={x.step.n} view={x} roleId={roleId} snap={justClosed === x.step.n} />
        ))}
      </ol>

      <NotMine roleTitle={role.title} onDrop={onDrop} />
    </>
  );
}

function Step({ view, roleId, snap }: { view: StepView; roleId: RoleId; snap: boolean }) {
  const [open, setOpen] = useState(view.phase === "current");
  useEffect(() => {
    if (view.phase === "current") setOpen(true);
  }, [view.phase]);
  const done = view.phase === "done";
  const id = `step-${view.step.n}`;
  return (
    <li className={cx("relative grid grid-cols-[48px_1fr] gap-4", snap && "anim-snap")}>
      <span
        className={cx(
          "relative z-10 grid size-12 place-items-center rounded-full font-display text-[17px] font-bold tabular-nums",
          done ? "bg-accent text-accent-ink" : view.phase === "current" ? "bg-brand-900 text-on-brand" : "bg-surface text-ink-subtle shadow-card",
        )}
      >
        {done ? <Check className="size-5" /> : view.step.n}
      </span>
      <div className={cx("min-w-0 rounded-[24px] transition-colors", view.phase === "current" ? "bg-surface shadow-card" : "bg-transparent")}>
        <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)} className="flex w-full items-start gap-3 rounded-[24px] p-4 text-left sm:px-5">
          <span className="min-w-0 flex-1">
            <span className={cx("block font-display text-[19px] font-bold tracking-tight", view.phase === "later" && "text-ink-muted")}>{view.step.title}</span>
            <span className="mt-0.5 block text-[13.5px] text-ink-subtle">
              {done ? `Готово · ${view.tasks.length} ${plural(view.tasks.length)}` : view.phase === "current" ? view.step.why : view.phase === "next" ? "Откроется после текущего шага — задания можно смотреть уже сейчас" : `${view.doneCount} из ${view.tasks.length} готово`}
            </span>
          </span>
          <ChevronDown className={cx("mt-1 size-5 shrink-0 text-ink-subtle transition-transform duration-200", open && "rotate-180")} />
        </button>
        <div id={id} className={cx("grid transition-[grid-template-rows] duration-300 ease-out", open ? "grid-rows-[1fr]" : "grid-rows-[0fr]")} inert={!open}>
          <ul className="flex min-h-0 flex-col gap-2 overflow-hidden px-3 pb-3 sm:px-4 sm:pb-4">
            {view.tasks.map((t) => (
              <Task key={t.task.id} task={t.task} state={t.state} roleId={roleId} muted={view.phase === "later" || view.phase === "next"} />
            ))}
          </ul>
        </div>
      </div>
    </li>
  );
}

const plural = (n: number) => (n === 1 ? "задание" : n < 5 ? "задания" : "заданий");
const cssId = (id: string) => id.replace(/[^a-z0-9]/gi, "-");

function taskLink(t: PathTask): string | undefined {
  if (t.kind === "lesson") return `/learning/lesson/${t.ref}`;
  if (t.kind === "simulation") return `/simulation/${t.ref}`;
  if (t.kind === "exam") return `/assessment/${t.ref}`;
  return t.to;
}

function Task({ task, state, roleId, muted }: { task: PathTask; state: TaskState; roleId: RoleId; muted: boolean }) {
  const st = usePath();
  const s = useApp();
  const [marking, setMarking] = useState(false);
  const [note, setNote] = useState("");
  const irl = task.kind === "irl";
  const manual = irl || task.kind === "online";
  const link = taskLink(task);
  const apply = task.kind === "apply" ? applyNeed(roleById[roleId], s) : null;
  const solved = useRhythm((r) => r.cases);
  const casesDone = task.kind === "cases" ? Math.min(CASES_NEEDED, casesForRole(roleById[roleId], { caseSpheres: solvedSpheres(solved) })) : 0;
  const Icon = irl ? PersonSimpleWalk : PlayCircle;

  return (
    <li id={`task-${cssId(task.id)}`} className={cx("scroll-mt-24 rounded-[18px] p-3 sm:p-4", state.done ? "bg-surface-sunken" : "bg-surface-sunken/60 ring-1 ring-line")}>
      <div className="flex flex-wrap items-start gap-x-3 gap-y-2">
        <span className={cx("grid size-9 shrink-0 place-items-center rounded-full", state.done ? "bg-accent text-accent-ink" : "bg-surface text-ink-muted shadow-card")}>
          {state.done ? <Check className="size-4.5" /> : <Icon className="size-4.5" />}
        </span>
        <div className="min-w-0 flex-1 basis-[calc(100%-48px)] sm:basis-0">
          <p className={cx("text-[15px] leading-snug font-semibold", muted && !state.done && "text-ink-muted")}>{taskTitle(task)}</p>
          <p className="mt-0.5 text-[12.5px] text-ink-subtle">
            {irl ? "В жизни" : "Онлайн"}
            {task.shared && " · засчитается во всех путях"}
            {state.done && (state.by === "app" ? " · сделано в приложении" : " · отмечено тобой")}
            {apply && !state.done && apply.need > 0 && ` · отклики: ${apply.sent} из ${apply.need}`}
            {task.kind === "cases" && !state.done && ` · решено ${casesDone} из ${CASES_NEEDED}, один кейс в день`}
          </p>
          {state.done && state.note && <p className="mt-2 text-[14px] text-ink-muted italic">«{state.note}»</p>}
        </div>
        <div className="ml-12 flex shrink-0 items-center gap-1 empty:hidden sm:ml-0">
          {!state.done && link && (
            <ButtonLink to={link} size="sm" variant={manual ? "secondary" : "primary"}>
              Открыть
            </ButtonLink>
          )}
          {!state.done && manual && (
            <Button size="sm" variant={link ? "ghost" : "primary"} onClick={() => setMarking(!marking)} aria-expanded={marking}>
              {irl ? "Готово" : "Отметить"}
            </Button>
          )}
          {state.done && state.by === "you" && (
            <button type="button" onClick={() => st.unmark(task.id)} title="Снять отметку" aria-label="Снять отметку" className="grid size-9 place-items-center rounded-full text-ink-subtle hover:bg-surface hover:text-ink">
              <Undo2 className="size-4" />
            </button>
          )}
        </div>
      </div>
      {!state.done && irl && task.prompts && !marking && (
        <ul className="mt-2 ml-12 flex flex-wrap gap-1.5">
          {task.prompts.map((p) => (
            <li key={p} className="rounded-full bg-surface px-3 py-1 text-[12.5px] text-ink-muted">
              {p}
            </li>
          ))}
        </ul>
      )}
      {marking && (
        <form
          className="anim-bubble mt-3 flex flex-col gap-2 sm:ml-12"
          onSubmit={(e) => {
            e.preventDefault();
            st.mark(task.id, note);
            setMarking(false);
          }}
        >
          <label className="text-[13.5px] font-semibold text-ink-muted" htmlFor={`note-${cssId(task.id)}`}>
            {task.prompts?.[0] ?? "Что запомнилось?"} <span className="font-normal text-ink-subtle">— по желанию</span>
          </label>
          <textarea
            id={`note-${cssId(task.id)}`}
            value={note}
            maxLength={280}
            rows={2}
            onChange={(e) => setNote(e.target.value)}
            className="w-full resize-none rounded-[14px] bg-surface p-3 text-[14.5px] text-ink shadow-card outline-none focus-visible:ring-3 focus-visible:ring-accent"
          />
          <div className="flex justify-end gap-2">
            <Button type="button" size="sm" variant="ghost" onClick={() => setMarking(false)}>
              Отмена
            </Button>
            <Button type="submit" size="sm">
              Готово
            </Button>
          </div>
        </form>
      )}
    </li>
  );
}

function PointB({ roleId }: { roleId: RoleId }) {
  const role = roleById[roleId];
  return (
    <section className="anim-rise mt-6 flex flex-col items-start gap-3 rounded-[30px] bg-brand-900 p-7 text-on-brand sm:p-9">
      <h2 className="font-display text-[30px] font-bold tracking-tight sm:text-[40px]">Первый этап пройден. Получилось!</h2>
      <p className="max-w-[52ch] text-[15.5px] opacity-80">Дальше по маршруту: {lower(role.nextB[0])}, потом — {lower(role.nextB[1])}.</p>
      <ButtonLink to="/path" variant="secondary">Весь маршрут до точки Б</ButtonLink>
    </section>
  );
}

function NotMine({ roleTitle, onDrop }: { roleTitle: string; onDrop: (reason: string | undefined, notMine: boolean) => void }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<string>();
  return (
    <section className="mt-10 rounded-[24px] border border-line p-5">
      {!open ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-[14.5px] text-ink-muted">«{roleTitle}» — не твоё? Это тоже результат.</p>
          <div className="flex gap-2">
            <Button variant="ghost" size="sm" onClick={() => onDrop(undefined, false)}>
              Пауза
            </Button>
            <Button variant="secondary" size="sm" onClick={() => setOpen(true)}>
              Не моё
            </Button>
          </div>
        </div>
      ) : (
        <div className="anim-bubble flex flex-col gap-4">
          <div className="flex items-end gap-3">
            <WaterOrb size={40} interactive={false} />
            <p className="rounded-[20px] rounded-bl-[6px] bg-surface px-4 py-3 text-[15px] shadow-card">Окей, это тоже результат. Что не зашло?</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {NOT_MINE_REASONS.map((r) => (
              <button
                key={r}
                type="button"
                aria-pressed={reason === r}
                onClick={() => setReason(r)}
                className={cx("h-10 rounded-full px-4 text-[14px] font-semibold transition-colors", reason === r ? "bg-brand-900 text-on-brand" : "bg-surface text-ink shadow-card hover:bg-surface-sunken")}
              >
                {r}
              </button>
            ))}
          </div>
          <p className="text-[13.5px] text-ink-subtle">Прогресс сохранится. Общие задания — Паспорт, языки, резюме — засчитаются в любом пути.</p>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>
              Остаться
            </Button>
            <Button size="sm" onClick={() => onDrop(reason, true)}>
              Сменить путь
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}

function AfterDrop({ dropped }: { dropped: RoleId }) {
  const st = usePath();
  const nav = useNavigate();
  const fits = useMemo(() => fitRoles(st.portrait, st.archetype), [st.portrait, st.archetype]);
  const tried = Object.keys(st.paused).filter((k) => st.paused[k as RoleId]?.notMine);
  const next = suggestNext(fits, [dropped, ...tried, ...st.active]);
  return (
    <div className="mx-auto flex max-w-[620px] flex-col gap-6 py-6">
      <div className="flex items-end gap-3">
        <WaterOrb size={56} interactive={false} mood="speaking" />
        <p className="anim-bubble rounded-[22px] rounded-bl-[6px] bg-surface px-5 py-4 text-[16px] shadow-card">
          «{roleById[dropped].title}» на паузе. Вернуться можно в любой момент.
          {next && ` Может, попробуем «${next.role.title}»?`}
        </p>
      </div>
      {next && (
        <section className="anim-bubble overflow-hidden rounded-[26px] bg-surface shadow-card" style={{ animationDelay: "250ms" }}>
          <img src={next.role.photo} alt="" className="aspect-[16/7] w-full object-cover" />
          <div className="flex flex-col gap-3 p-5">
            <h1 className="font-display text-[24px] font-bold tracking-tight">{next.role.title}</h1>
            {next.reasons[0] && <p className="text-[14.5px] text-ink-muted">{next.reasons[0]}</p>}
            <div className="flex flex-wrap gap-2">
              <Button
                onClick={() => {
                  st.choose(next.role.id);
                  nav("/path/role");
                }}
              >
                Попробовать этот путь
              </Button>
              <ButtonLink to="/path/tree" variant="secondary">
                Выбрать в дереве
              </ButtonLink>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

function Invite({ done }: { done: boolean }) {
  return (
    <div className="mx-auto flex max-w-[620px] flex-col items-center gap-5 py-10 text-center">
      <WaterOrb size={150} interactive={false} />
      <h1 className="font-display text-[31px] leading-tight font-bold tracking-tight lg:text-[38px]">{done ? "Выбери направление" : "Найди своё направление в сервисе"}</h1>
      <p className="max-w-[44ch] text-[15.5px] text-ink-muted">
        {done ? "Твои профессии готовы. Выбери одну — дальше поведу по шагам." : "Полторы минуты — и покажу, что тебя зажигает, куда идти и какие есть вакансии."}
      </p>
      <div className="flex flex-wrap justify-center gap-2">
        {done ? (
          <ButtonLink to="/discover" size="lg" icon={Route}>
            Мой портрет и профессии
          </ButtonLink>
        ) : (
          <>
            <ButtonLink to="/start" size="lg">
              Начать первый уровень
            </ButtonLink>
            <ButtonLink to="/path/tree" size="lg" variant="secondary">
              Все направления
            </ButtonLink>
          </>
        )}
      </div>
    </div>
  );
}
