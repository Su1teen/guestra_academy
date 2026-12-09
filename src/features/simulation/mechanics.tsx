import { useState, type ComponentType, type ReactNode } from "react";
import { AlertTriangle, ArrowDown, ArrowUp, Check, CheckCircle2, Clock3, Flag, GripVertical, Minus, Plus, Wrench } from "lucide-react";
import { useApp } from "@/store/store";
import type { Mechanic, RubricResult, SimulationRun } from "@/domain/types";
import { simulationById } from "@/engine/derive";
import {
  applyShiftAction,
  clockLabel,
  evaluateCase,
  evaluateInspection,
  evaluateReadiness,
  evaluateSequence,
  evaluateShift,
  S03_BUDGET,
  S03_EXAM_TWIST,
  S03_TASKS,
  S04_ZONES,
  S05_START,
  S05_STEPS,
  S06_TASKS,
  S07_STOPS,
  shiftStatus,
  type InspectionPayload,
  type ReadinessPayload,
  type ShiftPayload,
  type ZoneAction,
} from "@/engine/mechanics";
import { Button, DemoNote, Pill, cx } from "@/ui/primitives";
import { ConfirmDialog } from "@/ui/dialog";

export interface MechanicProps {
  run: SimulationRun;
  onFinished: () => void;
}

/** Persist mechanic state in run.payload (local, versioned with the run). */
function usePayload<T>(run: SimulationRun, initial: T): [T, (patch: Partial<T>) => void] {
  const updateRun = useApp((x) => x.updateRun);
  const value = { ...initial, ...(run.payload as Partial<T>) } as T;
  return [value, (patch) => updateRun(run.id, { payload: { ...run.payload, ...patch } })];
}

function finish(run: SimulationRun, result: RubricResult, onFinished: () => void) {
  useApp.getState().finishRun(run.id, result);
  onFinished();
}

function Frame({
  run,
  children,
  aside,
  canFinish,
  finishHelp,
  confirmText,
  finishLabel = "Завершить и оценить",
  situation,
  onFinish,
}: {
  run: SimulationRun;
  situation?: string;
  children: ReactNode;
  aside?: ReactNode;
  canFinish: boolean;
  finishHelp?: string;
  confirmText: string;
  finishLabel?: string;
  onFinish: () => void;
}) {
  const sim = simulationById[run.simulationId];
  const [open, setOpen] = useState(false);
  const exam = run.mode === "exam";
  const finishBtn = (
    <Button icon={Flag} onClick={() => setOpen(true)} disabled={!canFinish} className="w-full">
      {finishLabel}
    </Button>
  );
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="min-w-0">{children}</div>
      <aside className="flex flex-col gap-4 lg:sticky lg:top-[84px] lg:self-start">
        <div className="rounded-xl border border-line bg-surface p-5">
          <p className="text-[12.5px] font-semibold text-ink-muted">{exam ? "Экзаменационная часть · без подсказок" : "Тренировка"}</p>
          <p className="mt-2 text-[14px] leading-relaxed text-ink">{situation ?? sim.situation}</p>
          <h3 className="mt-4 text-[13px] font-bold uppercase tracking-[0.08em] text-ink-muted">Цель</h3>
          <p className="mt-1.5 text-[14px] leading-relaxed text-ink">{sim.goal}</p>
          {aside}
        </div>
        <div className="flex flex-col gap-2">
          {finishBtn}
          {finishHelp && !canFinish && <p className="text-center text-[12.5px] text-ink-subtle">{finishHelp}</p>}
        </div>
        <DemoNote>Учебная задача с детерминированной оценкой: одинаковые действия дают одинаковый результат. Не AI-анализ.</DemoNote>
      </aside>
      <ConfirmDialog open={open} onOpenChange={setOpen} title="Завершить задачу?" description={confirmText} confirmLabel="Завершить и оценить" onConfirm={onFinish} />
    </div>
  );
}

// ── S03 Readiness ───────────────────────────────────────────────────────────
function Readiness({ run, onFinished }: MechanicProps) {
  const exam = run.mode === "exam";
  const [p, set] = usePayload<ReadinessPayload>(run, { plan: [], confirmed: false });
  const budget = exam ? S03_BUDGET.exam : S03_BUDGET.practice;
  const used = p.plan.reduce((a, id) => a + (S03_TASKS.find((t) => t.id === id)?.minutes ?? 0), 0);
  const move = (i: number, d: -1 | 1) => {
    const next = [...p.plan];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    set({ plan: next });
  };
  return (
    <Frame
      run={run}
      canFinish={p.plan.length > 0}
      finishHelp="Добавьте в план хотя бы одну задачу."
      confirmText={p.confirmed ? "План и подтверждение готовности будут оценены. После завершения вы увидите последствия решений." : "Готовность зала не подтверждена — это будет учтено в оценке."}
      onFinish={() => finish(run, evaluateReadiness(p, run.mode), onFinished)}
      situation={exam ? S03_EXAM_TWIST : undefined}
    >
      {exam && (
        <p role="note" className="mb-4 flex items-start gap-2 rounded-lg bg-warning-soft px-4 py-3 text-[14px] font-semibold text-warning">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
          {S03_EXAM_TWIST}
        </p>
      )}
      <div className="grid gap-5 xl:grid-cols-2">
        <section aria-labelledby="pool" className="rounded-xl border border-line bg-surface p-4 md:p-5">
          <h2 id="pool" className="text-[16px] font-bold">
            Задачи
          </h2>
          <p className="mt-1 text-[13px] text-ink-muted">Не всё обязательно. Выберите то, что влияет на приём группы.</p>
          <ul className="mt-3 flex flex-col gap-2">
            {S03_TASKS.map((t) => {
              const inPlan = p.plan.includes(t.id);
              return (
                <li key={t.id}>
                  <button
                    onClick={() => set({ plan: inPlan ? p.plan.filter((x) => x !== t.id) : [...p.plan, t.id] })}
                    aria-pressed={inPlan}
                    className={cx("flex w-full items-start gap-3 rounded-lg border px-3.5 py-3 text-left transition-colors", inPlan ? "border-brand-600 bg-brand-50/60" : "border-line hover:border-line-strong")}
                  >
                    <span className={cx("mt-0.5 grid size-5 shrink-0 place-items-center rounded-md border", inPlan ? "border-brand-900 bg-brand-900 text-white" : "border-line-strong")} aria-hidden>
                      {inPlan ? <Check className="size-3.5" /> : <Plus className="size-3.5 text-ink-subtle" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[14.5px] font-semibold leading-snug">{t.title}</span>
                      <span className="block text-[13px] text-ink-muted">{t.detail}</span>
                    </span>
                    <span className="shrink-0 text-[13px] font-semibold tabular text-ink-muted">{t.minutes} мин</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>

        <section aria-labelledby="plan" className="rounded-xl border border-line bg-surface p-4 md:p-5">
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="plan" className="text-[16px] font-bold">
              План подготовки
            </h2>
            <span className={cx("text-[13.5px] font-semibold tabular", used > budget ? "text-danger" : "text-ink-muted")}>
              {used} из {budget} мин
            </span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-muted" aria-hidden>
            <div className={cx("h-full rounded-full", used > budget ? "bg-danger" : "bg-brand-600")} style={{ width: `${Math.min(100, (used / budget) * 100)}%` }} />
          </div>
          {p.plan.length === 0 ? (
            <p className="mt-6 text-[14px] text-ink-muted">План пуст. Добавьте задачи слева и расставьте их по порядку.</p>
          ) : (
            <ol className="mt-4 flex flex-col gap-2">
              {p.plan.map((id, i) => {
                const t = S03_TASKS.find((x) => x.id === id)!;
                return (
                  <li key={id} className="flex items-center gap-2 rounded-lg border border-line px-3 py-2.5">
                    <span className="w-5 text-[13px] font-bold text-ink-subtle tabular">{i + 1}</span>
                    <span className="min-w-0 flex-1 text-[14px] font-semibold leading-snug">{t.title}</span>
                    <button onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Выше: ${t.title}`} className="grid size-8 place-items-center rounded-md text-ink-muted hover:bg-canvas disabled:opacity-30">
                      <ArrowUp className="size-4" aria-hidden />
                    </button>
                    <button onClick={() => move(i, 1)} disabled={i === p.plan.length - 1} aria-label={`Ниже: ${t.title}`} className="grid size-8 place-items-center rounded-md text-ink-muted hover:bg-canvas disabled:opacity-30">
                      <ArrowDown className="size-4" aria-hidden />
                    </button>
                    <button onClick={() => set({ plan: p.plan.filter((x) => x !== id) })} aria-label={`Убрать из плана: ${t.title}`} className="grid size-8 place-items-center rounded-md text-ink-muted hover:bg-canvas">
                      <Minus className="size-4" aria-hidden />
                    </button>
                  </li>
                );
              })}
            </ol>
          )}
          <label className="mt-5 flex items-start gap-3 border-t border-line pt-4 text-[14px]">
            <input type="checkbox" checked={p.confirmed} onChange={(e) => set({ confirmed: e.target.checked })} className="mt-1 size-4 accent-[var(--color-brand-900)]" />
            <span>
              <span className="font-semibold">Подтверждаю готовность зала к приёму группы</span>
              <span className="block text-[12.5px] text-ink-subtle">Подтверждение без подготовленного стола — критическая ошибка.</span>
            </span>
          </label>
        </section>
      </div>
    </Frame>
  );
}

// ── S04 Inspection ──────────────────────────────────────────────────────────
function Inspection({ run, onFinished }: MechanicProps) {
  const [p, set] = usePayload<InspectionPayload>(run, { visited: [], findings: {}, verdict: null });
  const [sel, setSel] = useState<string | null>(null);
  const zone = S04_ZONES.find((z) => z.id === sel);
  const f = sel ? p.findings[sel] : undefined;
  const open = (id: string) => {
    setSel(id);
    if (!p.visited.includes(id)) set({ visited: [...p.visited, id] });
  };
  const setFinding = (patch: { defect: boolean; action?: ZoneAction }) => sel && set({ findings: { ...p.findings, [sel]: patch } });
  const registered = Object.entries(p.findings).filter(([, v]) => v.defect);

  return (
    <Frame
      run={run}
      canFinish={p.verdict !== null}
      finishHelp="Примите решение о готовности номера."
      confirmText="Зарегистрированные дефекты, действия и решение о готовности номера будут оценены."
      onFinish={() => finish(run, evaluateInspection(p), onFinished)}
      aside={
        <p className="mt-4 text-[13px] text-ink-muted">
          Осмотрено зон: <strong className="tabular text-ink">{p.visited.length}</strong> из {S04_ZONES.length} · заявок: <strong className="tabular text-ink">{registered.length}</strong>
        </p>
      }
    >
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <section aria-labelledby="plan-title" className="rounded-xl border border-line bg-surface p-4 md:p-5">
          <h2 id="plan-title" className="text-[16px] font-bold">
            Номер 312 · учебная схема
          </h2>
          <p className="mt-1 text-[13px] text-ink-muted">Выберите зону, прочитайте наблюдение и сравните со стандартом.</p>
          <div className="relative mt-4 aspect-[4/3] rounded-lg border-2 border-ink/70 bg-canvas" role="group" aria-label="Зоны номера">
            <span className="absolute -bottom-[2px] left-[70%] h-[3px] w-[18%] bg-surface" aria-hidden />
            {S04_ZONES.map((z) => {
              const fi = p.findings[z.id];
              const visited = p.visited.includes(z.id);
              return (
                <button
                  key={z.id}
                  onClick={() => open(z.id)}
                  aria-pressed={sel === z.id}
                  style={{ left: `${z.area.x}%`, top: `${z.area.y}%`, width: `${z.area.w}%`, height: `${z.area.h}%` }}
                  className={cx(
                    "absolute flex flex-col items-start justify-between rounded-md border-2 border-dashed p-1.5 text-left text-[12px] font-semibold leading-tight transition-colors sm:p-2 sm:text-[13px]",
                    sel === z.id ? "border-brand-900 bg-brand-50" : fi?.defect ? "border-danger/60 bg-danger-soft" : visited ? "border-brand-600/50 bg-surface" : "border-line-strong bg-surface/70 hover:border-brand-600",
                  )}
                >
                  <span>{z.title}</span>
                  {fi?.defect ? (
                    <span className="inline-flex items-center gap-1 text-danger">
                      <AlertTriangle className="size-3.5" aria-hidden />
                      <span className="hidden sm:inline">дефект</span>
                    </span>
                  ) : visited ? (
                    <Check className="size-3.5 text-brand-700" aria-label="осмотрено" />
                  ) : null}
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-[12px] text-ink-subtle">Схема условная: дефекты описаны текстом наблюдения, а не нарисованы.</p>
        </section>

        <section aria-live="polite" className="rounded-xl border border-line bg-surface p-4 md:p-5">
          {!zone ? (
            <p className="text-[14px] text-ink-muted">Выберите зону на схеме, чтобы увидеть наблюдение.</p>
          ) : (
            <>
              <h2 className="text-[16px] font-bold">{zone.title}</h2>
              <dl className="mt-3 flex flex-col gap-3 text-[14px]">
                <div>
                  <dt className="text-[12.5px] font-semibold text-ink-muted">Наблюдение</dt>
                  <dd className="mt-0.5 leading-relaxed">{zone.observation}</dd>
                </div>
                <div>
                  <dt className="text-[12.5px] font-semibold text-ink-muted">Стандарт</dt>
                  <dd className="mt-0.5 leading-relaxed">{zone.standard}</dd>
                </div>
              </dl>
              <div className="mt-4 border-t border-line" aria-hidden />
              <fieldset className="mt-4">
                <legend className="text-[13.5px] font-semibold">Решение по зоне</legend>
                <div className="mt-2 flex flex-col gap-2">
                  {[
                    { v: false, label: "Соответствует стандарту" },
                    { v: true, label: "Зарегистрировать дефект" },
                  ].map((o) => (
                    <label key={String(o.v)} className="flex items-center gap-2.5 text-[14px]">
                      <input type="radio" name={`def-${zone.id}`} checked={f?.defect === o.v} onChange={() => setFinding({ defect: o.v, action: o.v ? f?.action : undefined })} className="size-4 accent-[var(--color-brand-900)]" />
                      {o.label}
                    </label>
                  ))}
                </div>
              </fieldset>
              {f?.defect && (
                <fieldset className="mt-4">
                  <legend className="text-[13.5px] font-semibold">Действие</legend>
                  <div className="mt-2 flex flex-col gap-2">
                    {[
                      { v: "fix" as const, label: "Устранить сейчас силами Housekeeping" },
                      { v: "escalate" as const, label: "Эскалировать в инженерную службу" },
                    ].map((o) => (
                      <label key={o.v} className="flex items-center gap-2.5 text-[14px]">
                        <input type="radio" name={`act-${zone.id}`} checked={f.action === o.v} onChange={() => setFinding({ defect: true, action: o.v })} className="size-4 accent-[var(--color-brand-900)]" />
                        {o.v === "fix" ? <Wrench className="size-4 text-ink-subtle" aria-hidden /> : <AlertTriangle className="size-4 text-ink-subtle" aria-hidden />}
                        {o.label}
                      </label>
                    ))}
                  </div>
                </fieldset>
              )}
            </>
          )}
        </section>
      </div>

      <fieldset className="mt-5 rounded-xl border border-line bg-surface p-4 md:p-5">
        <legend className="sr-only">Решение о готовности номера</legend>
        <p className="text-[16px] font-bold" aria-hidden>
          Решение о готовности номера
        </p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {[
            { v: "ready" as const, label: "Номер готов к заселению" },
            { v: "not_ready" as const, label: "Номер не готов — заселение после устранения" },
          ].map((o) => (
            <label key={o.v} className={cx("flex items-center gap-2.5 rounded-lg border px-3.5 py-3 text-[14px] font-semibold", p.verdict === o.v ? "border-brand-600 bg-brand-50/60" : "border-line")}>
              <input type="radio" name="verdict" checked={p.verdict === o.v} onChange={() => set({ verdict: o.v })} className="size-4 accent-[var(--color-brand-900)]" />
              {o.label}
            </label>
          ))}
        </div>
      </fieldset>
    </Frame>
  );
}

// ── S05 Sequence ────────────────────────────────────────────────────────────
function Sequence({ run, onFinished }: MechanicProps) {
  const [p, set] = usePayload<{ order: string[]; moves: number }>(run, { order: S05_START, moves: 0 });
  const [drag, setDrag] = useState<number | null>(null);
  const [live, setLive] = useState("");
  const moveTo = (from: number, to: number) => {
    if (to < 0 || to >= p.order.length || from === to) return;
    const next = [...p.order];
    const [x] = next.splice(from, 1);
    next.splice(to, 0, x);
    set({ order: next, moves: p.moves + 1 });
    setLive(`«${S05_STEPS.find((s) => s.id === x)!.title}» — позиция ${to + 1} из ${next.length}`);
  };
  return (
    <Frame
      run={run}
      canFinish={p.moves > 0}
      finishHelp="Переставьте шаги, чтобы соблюдались зависимости."
      confirmText="Порядок шагов будет проверен по зависимостям. Проверка условий и доступности может идти в любом порядке между собой."
      onFinish={() => finish(run, evaluateSequence(p.order, p.moves), onFinished)}
    >
      <section aria-labelledby="seq" className="rounded-xl border border-line bg-surface p-4 md:p-5">
        <h2 id="seq" className="text-[16px] font-bold">
          Обработка запроса на перенос
        </h2>
        <p className="mt-1 text-[13px] text-ink-muted">Перетащите карточки или используйте стрелки. Перестановок: {p.moves}.</p>
        <p className="sr-only" aria-live="polite">
          {live}
        </p>
        <ol className="mt-4 flex flex-col gap-2">
          {p.order.map((id, i) => {
            const st = S05_STEPS.find((s) => s.id === id)!;
            return (
              <li
                key={id}
                draggable
                onDragStart={() => setDrag(i)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (drag !== null) moveTo(drag, i);
                  setDrag(null);
                }}
                onDragEnd={() => setDrag(null)}
                className={cx("flex items-center gap-3 rounded-lg border bg-surface px-3 py-3", drag === i ? "border-brand-600 opacity-60" : "border-line")}
              >
                <GripVertical className="hidden size-4 shrink-0 cursor-grab text-ink-subtle sm:block" aria-hidden />
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-surface-muted text-[13px] font-bold tabular">{i + 1}</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[14.5px] font-semibold leading-snug">{st.title}</span>
                  <span className="block text-[13px] text-ink-muted">{st.detail}</span>
                </span>
                <button onClick={() => moveTo(i, i - 1)} disabled={i === 0} aria-label={`Выше: ${st.title}`} className="grid size-9 place-items-center rounded-md text-ink-muted hover:bg-canvas disabled:opacity-30">
                  <ArrowUp className="size-4" aria-hidden />
                </button>
                <button onClick={() => moveTo(i, i + 1)} disabled={i === p.order.length - 1} aria-label={`Ниже: ${st.title}`} className="grid size-9 place-items-center rounded-md text-ink-muted hover:bg-canvas disabled:opacity-30">
                  <ArrowDown className="size-4" aria-hidden />
                </button>
              </li>
            );
          })}
        </ol>
      </section>
    </Frame>
  );
}

// ── S06 Shift ───────────────────────────────────────────────────────────────
const SEV = { critical: { label: "Критично", tone: "danger" }, high: { label: "Высокий", tone: "warning" }, normal: { label: "Обычный", tone: "neutral" } } as const;
const STATUS_LABEL = { open: "Открыта", in_progress: "В работе", done: "Выполнена", handed_over: "Передана" } as const;

function Shift({ run, onFinished }: MechanicProps) {
  const [p, set] = usePayload<ShiftPayload>(run, { clock: 0, log: [] });
  const [error, setError] = useState<string | null>(null);
  const st = shiftStatus(p);
  const act = (taskId: string, actionId: string) => {
    const r = applyShiftAction(p, taskId, actionId);
    if (!r.ok) return setError(r.error);
    setError(null);
    set(r.payload);
  };
  const events = p.log.map((l) => {
    const t = S06_TASKS.find((x) => x.id === l.taskId)!;
    return { ...l, task: t, action: t.actions.find((a) => a.id === l.actionId)! };
  });
  return (
    <Frame
      run={run}
      canFinish={p.log.length > 0}
      finishHelp="Выполните хотя бы одно действие."
      finishLabel="Завершить смену"
      confirmText={`Виртуальное время ${clockLabel(p.clock)}. Незакрытые задачи и просрочки будут учтены в оценке.`}
      onFinish={() => finish(run, evaluateShift(p), onFinished)}
      aside={
        <div className="mt-4 rounded-lg bg-canvas px-3.5 py-3">
          <div>
            <p className="flex items-center gap-2 text-[22px] font-bold leading-none tabular" aria-live="polite">
              <Clock3 className="size-5 text-ink-muted" aria-hidden />
              {clockLabel(p.clock)}
            </p>
            <p className="mt-1 text-[12px] text-ink-subtle">Виртуальное время: каждое действие добавляет минуты. Реального таймера нет.</p>
          </div>
        </div>
      }
    >
      {error && (
        <p role="alert" className="mb-3 rounded-lg bg-danger-soft px-4 py-2.5 text-[14px] font-semibold text-danger">
          {error}
        </p>
      )}
      <ul className="grid gap-4 md:grid-cols-2">
        {st.map(({ task: t, status, overdue, done }) => {
          const closed = status === "done" || status === "handed_over";
          return (
            <li key={t.id} className={cx("flex flex-col rounded-xl border bg-surface p-4", overdue && !closed ? "border-danger/50" : "border-line")}>
              <div className="flex flex-wrap items-center gap-2 text-[12.5px]">
                <Pill tone={SEV[t.severity].tone}>{SEV[t.severity].label}</Pill>
                <span className={cx("font-semibold tabular", overdue ? "text-danger" : "text-ink-muted")}>
                  до {clockLabel(t.due)}
                  {overdue ? " · просрочено" : ""}
                </span>
                <span className="ml-auto font-semibold text-ink-muted">{STATUS_LABEL[status]}</span>
              </div>
              <h3 className="mt-2 text-[15.5px] font-bold leading-snug">{t.title}</h3>
              <p className="mt-1 text-[13.5px] text-ink-muted">{t.detail}</p>
              <div className="mt-3 flex flex-col gap-2 border-t border-line pt-3">
                {t.actions.map((a) => {
                  const did = done.some((d) => d.id === a.id);
                  const blocked = !!a.requires && !p.log.some((l) => l.actionId === a.requires);
                  return (
                    <button
                      key={a.id}
                      onClick={() => act(t.id, a.id)}
                      disabled={did || closed}
                      aria-describedby={blocked ? `${a.id}-req` : undefined}
                      className={cx(
                        "flex items-start justify-between gap-3 rounded-lg border px-3 py-2.5 text-left text-[13.5px] transition-colors",
                        did ? "border-success/40 bg-success-soft text-success" : closed ? "border-line text-ink-subtle" : "border-line-strong hover:border-brand-600",
                      )}
                    >
                      <span className="flex items-start gap-2 font-semibold">
                        {did && <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden />}
                        <span>
                          {a.label}
                          {a.owner && <span className="block text-[12px] font-medium text-ink-muted">Ответственный: {a.owner}</span>}
                          {blocked && !did && (
                            <span id={`${a.id}-req`} className="block text-[12px] font-medium text-ink-subtle">
                              После: {t.actions.find((x) => x.id === a.requires)!.label.toLowerCase()}
                            </span>
                          )}
                        </span>
                      </span>
                      <span className="shrink-0 tabular text-ink-muted">+{a.minutes} мин</span>
                    </button>
                  );
                })}
              </div>
            </li>
          );
        })}
      </ul>
      <section aria-labelledby="events" className="mt-5 rounded-xl border border-line bg-surface p-4 md:p-5">
        <h2 id="events" className="text-[13px] font-bold uppercase tracking-[0.08em] text-ink-muted">
          Журнал смены
        </h2>
        {events.length === 0 ? (
          <p className="mt-2 text-[14px] text-ink-muted">14:35. Действий пока нет.</p>
        ) : (
          <ol className="mt-2 flex flex-col gap-1.5">
            {[...events].reverse().map((e) => (
              <li key={e.actionId} className="grid grid-cols-[52px_minmax(0,1fr)] gap-3 text-[13.5px]">
                <span className="font-semibold tabular text-ink-muted">{clockLabel(e.at)}</span>
                <span>
                  <span className="font-semibold">{e.action.label}</span>
                  {e.action.note && <span className={cx("block", e.action.kind === "wrong" ? "text-danger" : "text-ink-muted")}>{e.action.note}</span>}
                </span>
              </li>
            ))}
          </ol>
        )}
      </section>
    </Frame>
  );
}

// ── S07 Interactive case ────────────────────────────────────────────────────
function CaseStudy({ run, onFinished }: MechanicProps) {
  const [p, set] = usePayload<{ answers: Record<string, string> }>(run, { answers: {} });
  const [pick, setPick] = useState<string | null>(null);
  const idx = S07_STOPS.findIndex((s) => !p.answers[s.id]);
  const current = idx === -1 ? null : S07_STOPS[idx];
  const exam = run.mode === "exam";
  return (
    <Frame
      run={run}
      canFinish={idx === -1}
      finishHelp="Пройдите все остановки кейса."
      confirmText="Решения на трёх остановках будут оценены."
      onFinish={() => finish(run, evaluateCase(p.answers), onFinished)}
    >
      <ol className="flex flex-col gap-4">
        {S07_STOPS.map((s, i) => {
          const ans = s.options.find((o) => o.id === p.answers[s.id]);
          if (!ans && s !== current) return null;
          return (
            <li key={s.id} className="rounded-xl border border-line bg-surface p-4 md:p-5">
              <p className="text-[12.5px] font-semibold text-ink-muted tabular">
                Остановка {i + 1} из {S07_STOPS.length} · {s.time}
              </p>
              <p className="mt-1.5 text-[15.5px] leading-relaxed">{s.scene}</p>
              {ans ? (
                <div className="mt-3 rounded-lg bg-canvas px-3.5 py-3 text-[14px]">
                  <p className="font-semibold">Ваше решение: {ans.text}</p>
                  <p className="mt-1 text-ink-muted">Что произошло: {ans.outcome}</p>
                </div>
              ) : (
                <fieldset className="mt-3">
                  <legend className="text-[14.5px] font-bold">{s.question}</legend>
                  <div className="mt-2 flex flex-col gap-2">
                    {s.options.map((o) => (
                      <label key={o.id} className={cx("flex cursor-pointer items-start gap-3 rounded-lg border px-3.5 py-3 text-[14.5px]", pick === o.id ? "border-brand-600 bg-brand-50/60" : "border-line hover:border-line-strong")}>
                        <input type="radio" name={s.id} checked={pick === o.id} onChange={() => setPick(o.id)} className="mt-1 size-4 accent-[var(--color-brand-900)]" />
                        {o.text}
                      </label>
                    ))}
                  </div>
                  <Button
                    className="mt-3"
                    disabled={!pick}
                    onClick={() => {
                      set({ answers: { ...p.answers, [s.id]: pick! } });
                      setPick(null);
                    }}
                  >
                    Принять решение
                  </Button>
                  {!exam && <p className="mt-2 text-[12.5px] text-ink-subtle">Решение нельзя изменить: как и в смене, вы увидите последствия.</p>}
                </fieldset>
              )}
            </li>
          );
        })}
      </ol>
      {idx === -1 && <p className="mt-4 text-[14px] font-semibold text-success">Кейс пройден. Завершите задачу, чтобы увидеть разбор.</p>}
    </Frame>
  );
}

export const mechanicComponents: Partial<Record<Mechanic, ComponentType<MechanicProps>>> = {
  readiness: Readiness,
  inspection: Inspection,
  sequence: Sequence,
  shift: Shift,
  cinema: CaseStudy,
};
