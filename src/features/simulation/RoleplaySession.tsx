import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Flag, Lightbulb, MessagesSquare, PanelRightOpen, SendHorizontal, Table2 } from "lucide-react";
import { useApp } from "@/store/store";
import type { ChatMessage, SimulationRun } from "@/domain/types";
import { simulationById } from "@/engine/derive";
import { Button, DemoNote, cx } from "@/ui/primitives";
import { ConfirmDialog, Drawer } from "@/ui/dialog";
import { roleplays } from "./registry";
import { CrmSandbox } from "./CrmSandbox";

const MAX_LEN = 600;

function Bubble({ m, guestInitials }: { m: ChatMessage; guestInitials: string }) {
  if (m.from === "system")
    return (
      <li className="mx-auto max-w-[90%] rounded-lg bg-surface-muted px-3 py-2 text-center text-[12.5px] font-medium text-ink-muted">{m.text}</li>
    );
  const mine = m.from === "learner";
  return (
    <li className={cx("flex items-end gap-2.5", mine ? "justify-end" : "justify-start")}>
      {!mine && (
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-brass-soft text-[12px] font-bold text-brass-ink" aria-hidden>
          {guestInitials}
        </span>
      )}
      <div
        className={cx(
          "max-w-[78%] whitespace-pre-wrap break-words rounded-2xl px-4 py-2.5 text-[15px] leading-snug",
          mine ? "rounded-br-md bg-brand-900 text-white" : "rounded-bl-md border border-line bg-surface text-ink",
        )}
      >
        <span className="sr-only">{mine ? "Вы: " : "Гость: "}</span>
        {m.text}
      </div>
    </li>
  );
}

export function RoleplaySession({
  run,
  side,
  onFinish,
  finishLabel = "Завершить диалог",
}: {
  run: SimulationRun;
  side?: ReactNode; // extra panel (CRM sandbox)
  onFinish: () => void;
  finishLabel?: string;
}) {
  const sc = roleplays[run.simulationId];
  const sim = simulationById[run.simulationId];
  const updateRun = useApp((x) => x.updateRun);
  const [text, setText] = useState("");
  const [typing, setTyping] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [details, setDetails] = useState(false);
  const [hint, setHint] = useState<string | null>(null);
  const [view, setView] = useState<"chat" | "crm">("chat");
  const listRef = useRef<HTMLOListElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const exam = run.mode === "exam";
  const state = (run.payload?.scenario as unknown) ?? sc.initial();
  const learnerTurns = run.messages.filter((m) => m.from === "learner").length;

  useEffect(() => {
    listRef.current?.lastElementChild?.scrollIntoView({ block: "end", behavior: "smooth" });
  }, [run.messages.length, typing]);

  const send = () => {
    const value = text.trim();
    if (!value) {
      setError("Введите ответ гостю.");
      return;
    }
    if (value.length > MAX_LEN) {
      setError(`Не более ${MAX_LEN} символов.`);
      return;
    }
    setError(null);
    setHint(null);
    const { state: next, reply, intents, system } = sc.reply(state, value);
    const turn = run.messages.length;
    const mine: ChatMessage = { id: `m-${turn}`, from: "learner", text: value, at: turn, intents };
    updateRun(run.id, { messages: [...run.messages, mine], payload: { ...run.payload, scenario: next } });
    setText("");
    setTyping(true);
    window.setTimeout(() => {
      const latest = useApp.getState().runs.find((r) => r.id === run.id);
      if (!latest) return;
      const g: ChatMessage = { id: `m-${turn + 1}`, from: "guest", text: reply, at: turn + 1 };
      const extra: ChatMessage[] = system ? [{ id: `m-${turn + 2}`, from: "system", text: system, at: turn + 2 }] : [];
      updateRun(run.id, { messages: [...latest.messages, g, ...extra], state: (next as { stage?: string }).stage ?? latest.state });
      setTyping(false);
      inputRef.current?.focus();
    }, 550);
  };

  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      if (!typing) send();
    }
  };

  const useHint = () => {
    setHint(sc.hint(state, run.crm));
    updateRun(run.id, { hintsUsed: run.hintsUsed + 1 });
  };

  const closed = (state as { stage?: string }).stage === sc.closingStage;
  const hasCrm = !!run.crm;
  const crmPending = hasCrm && run.messages.some((m) => m.from === "system") && run.crm!.log.length === 1;

  const facts = (
    <div className="flex flex-col gap-5">
      <section aria-labelledby="facts-title">
        <h3 id="facts-title" className="text-[13px] font-bold uppercase tracking-[0.08em] text-ink-muted">
          {run.crm ? "Исходные данные сценария" : "Карточка брони"}
        </h3>
        <dl className="mt-3 divide-y divide-line rounded-lg border border-line">
          {sc.facts.map((f) => (
            <div key={f.label} className="grid grid-cols-[96px_minmax(0,1fr)] gap-3 px-3 py-2.5 text-[13.5px]">
              <dt className="text-ink-muted">{f.label}</dt>
              <dd className="font-semibold text-ink">{f.value.replace(/(\d) (\d{3})/g, "$1\u00a0$2")}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-2 text-[12px] text-ink-subtle">Учебные данные, вымышленный гость.</p>
      </section>
      <section aria-labelledby="goal-title">
        <h3 id="goal-title" className="text-[13px] font-bold uppercase tracking-[0.08em] text-ink-muted">
          Цель
        </h3>
        <p className="mt-2 text-[14px] leading-relaxed text-ink">{sim.goal}</p>
      </section>
      {side}
    </div>
  );

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
      <div className="flex min-w-0 flex-col gap-3">
      {hasCrm && (
        <div role="tablist" aria-label="Рабочее окно" className="inline-flex self-start rounded-[10px] border border-line bg-surface p-1">
          {([
            ["chat", "Диалог", MessagesSquare],
            ["crm", "Учебная CRM", Table2],
          ] as const).map(([v, label, Icon]) => (
            <button
              key={v}
              role="tab"
              aria-selected={view === v}
              onClick={() => setView(v)}
              className={cx(
                "relative inline-flex h-9 items-center gap-1.5 rounded-[7px] px-3.5 text-[14px] font-semibold transition-colors",
                view === v ? "bg-brand-900 text-white" : "text-ink-muted hover:text-ink",
              )}
            >
              <Icon className="size-4" aria-hidden />
              {label}
              {v === "crm" && crmPending && view !== "crm" && <span className="size-2 rounded-full bg-brass" aria-label="есть незавершённое действие" />}
            </button>
          ))}
        </div>
      )}
      {hasCrm && view === "crm" && (
        <section aria-label="Учебная CRM" className="overflow-hidden rounded-xl border border-line bg-surface lg:h-[calc(100dvh-238px)] lg:min-h-[492px] lg:overflow-y-auto">
          <CrmSandbox run={run} guestName={sc.guest.name} />
        </section>
      )}
      {/* Chat */}
      <section aria-label="Учебный диалог" className={cx("flex min-h-[560px] flex-col overflow-hidden rounded-xl border border-line bg-surface lg:min-h-[492px]", hasCrm ? "lg:h-[calc(100dvh-238px)]" : "lg:h-[calc(100dvh-190px)] lg:min-h-[540px]", view === "crm" && "hidden")}>
        <header className="flex items-center gap-3 border-b border-line px-4 py-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brass-soft text-[13px] font-bold text-brass-ink" aria-hidden>
            {sc.guest.initials}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[15px] font-bold leading-tight">{sc.guest.name}</p>
            <p className="text-[12.5px] text-ink-muted">
              {exam ? "Экзаменационный диалог · подсказки отключены" : "Учебный диалог"}
              {sc.guest.room ? ` · номер ${sc.guest.room}` : ""}
            </p>
          </div>
          <button
            onClick={() => setDetails(true)}
            className="inline-flex items-center gap-1.5 rounded-md border border-line px-2.5 py-1.5 text-[13px] font-semibold text-ink-muted hover:text-ink lg:hidden"
          >
            <PanelRightOpen className="size-4" aria-hidden />
            Детали
          </button>
        </header>

        <ol ref={listRef} className="flex flex-1 flex-col gap-3 overflow-y-auto bg-canvas/60 px-4 py-5" aria-live="polite">
          {run.messages.map((m) => (
            <Bubble key={m.id} m={m} guestInitials={sc.guest.initials} />
          ))}
          {typing && (
            <li className="flex items-end gap-2.5" aria-label="Гость печатает">
              <span className="grid size-8 place-items-center rounded-full bg-brass-soft text-[12px] font-bold text-brass-ink" aria-hidden>
                {sc.guest.initials}
              </span>
              <span className="rounded-2xl rounded-bl-md border border-line bg-surface px-4 py-3">
                <span className="flex gap-1" aria-hidden>
                  {[0, 1, 2].map((d) => (
                    <span key={d} className="size-1.5 animate-pulse rounded-full bg-ink-subtle" style={{ animationDelay: `${d * 150}ms` }} />
                  ))}
                </span>
              </span>
            </li>
          )}
        </ol>

        {hint && (
          <div role="status" className="flex items-start gap-2 border-t border-warning/30 bg-warning-soft px-4 py-2.5 text-[13.5px] text-warning-ink">
            <Lightbulb className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span>
              <strong className="font-semibold">Подсказка:</strong> {hint}
            </span>
          </div>
        )}

        <div className="border-t border-line p-3">
          {closed && (
            <p className="mb-2 px-1 text-[13px] font-semibold text-success">Гость подтвердил договорённость. Можно завершить диалог.</p>
          )}
          <div className={cx("flex items-end gap-2 rounded-xl border bg-surface p-1.5 focus-within:border-brand-600", error ? "border-danger" : "border-line-strong")}>
            <label htmlFor="composer" className="sr-only">
              Ваш ответ гостю
            </label>
            <textarea
              id="composer"
              ref={inputRef}
              value={text}
              onChange={(e) => {
                setText(e.target.value.slice(0, MAX_LEN + 50));
                if (error) setError(null);
              }}
              onKeyDown={onKey}
              rows={2}
              maxLength={MAX_LEN + 50}
              placeholder="Напишите ответ гостю своими словами…"
              aria-describedby="composer-help"
              aria-invalid={!!error}
              className="max-h-40 min-h-[48px] flex-1 resize-none bg-transparent px-2.5 py-2 text-[15px] leading-snug text-ink placeholder:text-ink-subtle focus:outline-none"
            />
            <Button onClick={send} disabled={typing} aria-label="Отправить" className="size-11 shrink-0 p-0!">
              <SendHorizontal className="size-5" aria-hidden />
            </Button>
          </div>
          <div id="composer-help" className="mt-1.5 flex items-center justify-between gap-3 px-1 text-[12px] text-ink-subtle">
            {error ? (
              <span className="font-semibold text-danger" role="alert">
                {error}
              </span>
            ) : (
              <span>Enter — отправить · Shift+Enter — новая строка</span>
            )}
            <span className={cx("tabular", text.length > MAX_LEN && "font-semibold text-danger")}>
              {text.length}/{MAX_LEN}
            </span>
          </div>
        </div>
      </section>
      </div>

      {/* Details */}
      <aside
        className={cx("hidden flex-col gap-4 lg:sticky lg:top-[84px] lg:flex lg:self-start", "lg:max-h-[calc(100dvh-110px)]")}
        aria-label="Детали ситуации"
      >
        <div className="min-h-0 flex-1 overflow-y-auto rounded-xl border border-line bg-surface p-5">{facts}</div>
        <div className="flex shrink-0 flex-col gap-2">
          {!exam && (
            <Button variant="secondary" icon={Lightbulb} onClick={useHint}>
              Подсказка{run.hintsUsed ? ` · использовано ${run.hintsUsed}` : ""}
            </Button>
          )}
          <Button icon={Flag} onClick={() => setConfirm(true)} disabled={learnerTurns === 0}>
            {finishLabel}
          </Button>
          {learnerTurns === 0 && <p className="text-center text-[12.5px] text-ink-subtle">Отправьте хотя бы один ответ, чтобы завершить.</p>}
        </div>
        <DemoNote className="shrink-0">Гость отвечает по подготовленным веткам сценария. Оценка — сценарная эвристика, не AI-семантический анализ.</DemoNote>
      </aside>

      {/* Mobile action bar */}
      <div className="flex gap-2 lg:hidden">
        {!exam && (
          <Button variant="secondary" icon={Lightbulb} onClick={useHint} className="flex-1">
            Подсказка
          </Button>
        )}
        <Button icon={Flag} onClick={() => setConfirm(true)} disabled={learnerTurns === 0} className="flex-1">
          {exam ? finishLabel : "Завершить"}
        </Button>
      </div>

      <Drawer open={details} onOpenChange={setDetails} title="Детали ситуации" side="bottom">
        <div className="px-5 pb-8 pt-3">
          <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-line-strong" aria-hidden />
          {facts}
          <Button variant="secondary" className="mt-6 w-full" onClick={() => setDetails(false)}>
            Вернуться к диалогу
          </Button>
        </div>
      </Drawer>

      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title="Завершить диалог?"
        description={
          closed
            ? "Разговор будет оценён по рубрике сценария. Попытка сохранится в истории."
            : "Гость ещё не подтвердил договорённость. Разговор будет оценён в текущем состоянии; попытка сохранится в истории."
        }
        confirmLabel="Завершить и оценить"
        onConfirm={onFinish}
      />
    </div>
  );
}
