import { useId, useState, type ReactNode } from "react";
import * as Tabs from "@radix-ui/react-tabs";
import { ArrowRight, CalendarRange, CheckCircle2, Hourglass, NotebookPen, Send, UserRoundCog } from "lucide-react";
import { useApp } from "@/store/store";
import type { CrmState, SimulationRun } from "@/domain/types";
import { addNote, applyTransfer, DEMO_MANAGERS, escalate, fmtRange, POLICY, quoteTransfer, REFUND_REASONS, requestRefund, rub, S02_SLOTS, type CrmResult } from "@/engine/crm";
import { Button, DemoNote, Pill, cx } from "@/ui/primitives";

const STATUS: Record<CrmState["status"], { label: string; tone: "brand" | "warning" | "neutral" }> = {
  confirmed: { label: "Подтверждена", tone: "neutral" },
  changed: { label: "Изменена", tone: "brand" },
  cancel_requested: { label: "Запрошен возврат", tone: "warning" },
};

const fieldCls = "w-full rounded-[9px] border border-line-strong bg-surface px-3 py-2.5 text-[14.5px] text-ink focus:border-brand-600 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-brand-600";
const tabCls =
  "relative h-10 shrink-0 px-1 text-[14px] font-semibold text-ink-muted data-[state=active]:text-ink after:absolute after:inset-x-0 after:-bottom-px after:h-0.5 after:rounded-full data-[state=active]:after:bg-brand-600";

function Feedback({ error, ok }: { error: string | null; ok: string | null }) {
  if (error)
    return (
      <p role="alert" className="mt-3 text-[13.5px] font-semibold text-danger">
        {error}
      </p>
    );
  if (ok)
    return (
      <p role="status" className="mt-3 flex items-center gap-1.5 text-[13.5px] font-semibold text-success">
        <CheckCircle2 className="size-4" aria-hidden />
        {ok}
      </p>
    );
  return null;
}

function Field({ label, help, children, htmlFor }: { label: string; help?: string; children: ReactNode; htmlFor: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-[13.5px] font-semibold text-ink">
        {label}
      </label>
      {children}
      {help && <p className="text-[12.5px] text-ink-subtle">{help}</p>}
    </div>
  );
}

export function CrmSandbox({ run, guestName }: { run: SimulationRun; guestName: string }) {
  const updateRun = useApp((x) => x.updateRun);
  const crm = run.crm!;
  const uid = useId();
  const [tab, setTab] = useState("transfer");
  const [slot, setSlot] = useState<string | null>(null);
  const [consent, setConsent] = useState(false);
  const [reason, setReason] = useState("");
  const [amount, setAmount] = useState(String(crm.prepaid));
  const [note, setNote] = useState("");
  const [manager, setManager] = useState("");
  const [context, setContext] = useState("");
  const [msg, setMsg] = useState<{ tab: string; error: string | null; ok: string | null }>({ tab: "", error: null, ok: null });

  const apply = (r: CrmResult, ok: string, after?: () => void) => {
    if (!r.ok) return setMsg({ tab, error: r.error, ok: null });
    updateRun(run.id, { crm: r.crm, manualSteps: run.manualSteps + 1 });
    setMsg({ tab, error: null, ok });
    after?.();
  };
  const fb = msg.tab === tab ? <Feedback error={msg.error} ok={msg.ok} /> : null;
  const q = slot ? quoteTransfer(crm, slot) : null;
  const st = STATUS[crm.status];
  const locked = crm.status !== "confirmed";

  return (
    <div className="flex flex-col">
      {/* Booking card */}
      <div className="border-b border-line p-4 md:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[12.5px] font-semibold text-ink-muted">Учебная CRM · бронирование</p>
            <p className="text-[18px] font-bold tabular">{crm.bookingId}</p>
          </div>
          <Pill tone={st.tone}>{st.label}</Pill>
        </div>
        <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-[13.5px] sm:grid-cols-4">
          <div>
            <dt className="text-ink-muted">Гость</dt>
            <dd className="font-semibold">{guestName}</dd>
          </div>
          <div>
            <dt className="text-ink-muted">Даты</dt>
            <dd className="font-semibold">
              {fmtRange(crm.checkIn, crm.checkOut)} · {crm.nights} ночи
            </dd>
          </div>
          <div>
            <dt className="text-ink-muted">Стоимость</dt>
            <dd className="font-semibold tabular">{rub(crm.total)}</dd>
          </div>
          <div>
            <dt className="text-ink-muted">Предоплата · к оплате</dt>
            <dd className="font-semibold tabular">
              {rub(crm.prepaid)} · {rub(Math.max(0, crm.total - crm.prepaid))}
            </dd>
          </div>
        </dl>
        <p className="mt-3 text-[12.5px] text-ink-muted">{POLICY}</p>
      </div>

      <Tabs.Root value={tab} onValueChange={setTab} className="p-4 md:p-5">
        <Tabs.List className="-mx-1 mb-4 flex gap-5 overflow-x-auto border-b border-line px-1" aria-label="Действия в CRM">
          <Tabs.Trigger value="transfer" className={tabCls}>
            Перенос
          </Tabs.Trigger>
          <Tabs.Trigger value="refund" className={tabCls}>
            Возврат
          </Tabs.Trigger>
          <Tabs.Trigger value="note" className={tabCls}>
            Заметка{crm.notes.length ? ` · ${crm.notes.length}` : ""}
          </Tabs.Trigger>
          <Tabs.Trigger value="escalation" className={tabCls}>
            Эскалация
          </Tabs.Trigger>
        </Tabs.List>

        <Tabs.Content value="transfer">
          {crm.status === "changed" ? (
            <p className="flex items-start gap-2 rounded-lg bg-success-soft px-3.5 py-3 text-[14px] font-semibold text-success">
              <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden />
              Бронь перенесена на {fmtRange(crm.checkIn, crm.checkOut)}. Новая стоимость {rub(crm.total)}, к оплате {rub(crm.total - crm.prepaid)}.
            </p>
          ) : (
            <>
              <fieldset disabled={locked}>
                <legend className="mb-2 text-[13.5px] font-semibold">Новые даты · наличие из учебного справочника</legend>
                <div className="flex flex-col gap-2">
                  {S02_SLOTS.map((x) => (
                    <label
                      key={x.id}
                      className={cx(
                        "flex items-start gap-3 rounded-lg border px-3.5 py-3 text-[14px]",
                        !x.available ? "cursor-not-allowed border-line bg-surface-muted text-ink-subtle" : slot === x.id ? "cursor-pointer border-brand-600 bg-brand-50/60" : "cursor-pointer border-line hover:border-line-strong",
                      )}
                    >
                      <input
                        type="radio"
                        name={`${uid}-slot`}
                        value={x.id}
                        disabled={!x.available}
                        checked={slot === x.id}
                        onChange={() => {
                          setSlot(x.id);
                          setMsg({ tab, error: null, ok: null });
                        }}
                        className="mt-1 size-4 accent-[var(--color-brand-900)]"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-baseline justify-between gap-x-3">
                          <span className="font-semibold text-ink">
                            <CalendarRange className="mr-1.5 inline size-4 align-[-3px] text-ink-subtle" aria-hidden />
                            {fmtRange(x.checkIn, x.checkOut)}
                          </span>
                          <span className="tabular">{x.available ? rub(x.total) : "недоступно"}</span>
                        </span>
                        {!x.available && <span className="mt-0.5 block text-[12.5px]">{x.reason}</span>}
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>

              {q && q.slot.available && (
                <dl className="mt-4 grid grid-cols-3 gap-3 rounded-lg bg-canvas px-3.5 py-3 text-[13.5px]" aria-label="Расчёт стоимости">
                  <div>
                    <dt className="text-ink-muted">Было → стало</dt>
                    <dd className="mt-0.5 flex flex-wrap items-center gap-1 font-semibold tabular">
                      {rub(crm.total)} <ArrowRight className="size-3.5 text-ink-subtle" aria-hidden /> {rub(q.slot.total)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-ink-muted">Разница</dt>
                    <dd className={cx("mt-0.5 font-semibold tabular", q.diff > 0 && "text-warning")}>{q.diff > 0 ? `+${rub(q.diff)}` : "без доплаты"}</dd>
                  </div>
                  <div>
                    <dt className="text-ink-muted">К оплате</dt>
                    <dd className="mt-0.5 font-semibold tabular">{rub(q.due)}</dd>
                  </div>
                </dl>
              )}

              <label className="mt-4 flex items-start gap-3 text-[14px]">
                <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} disabled={locked} className="mt-1 size-4 accent-[var(--color-brand-900)]" />
                <span>
                  Гость подтвердил в диалоге новые даты и стоимость
                  <span className="block text-[12.5px] text-ink-subtle">Отметка сверяется с диалогом при оценке. Сохранение без согласия — критическое нарушение.</span>
                </span>
              </label>
              <Button className="mt-4" disabled={locked} onClick={() => apply(applyTransferSafe(crm, slot, consent), "Перенос сохранён, запись добавлена в журнал.")}>
                Сохранить перенос
              </Button>
              {crm.status === "cancel_requested" && <p className="mt-2 text-[13px] text-ink-muted">По брони уже запрошен возврат — перенос недоступен.</p>}
            </>
          )}
          {fb}
        </Tabs.Content>

        <Tabs.Content value="refund">
          {crm.refundRequest ? (
            <p className="flex items-start gap-2 rounded-lg bg-warning-soft px-3.5 py-3 text-[14px] font-semibold text-warning">
              <Hourglass className="mt-0.5 size-4 shrink-0" aria-hidden />
              Запрос на возврат {rub(crm.refundRequest.amount)} · «{crm.refundRequest.reason}» — ожидает подтверждения руководителя. Деньги не перечисляются из учебной CRM.
            </p>
          ) : (
            <div className="flex flex-col gap-4">
              <p className="text-[13.5px] text-ink-muted">Возврат по DEMO-FLEX согласует руководитель. Здесь создаётся только запрос; кнопки «вернуть деньги» в учебной CRM нет.</p>
              <Field label="Причина" htmlFor={`${uid}-reason`}>
                <select id={`${uid}-reason`} value={reason} onChange={(e) => setReason(e.target.value)} className={fieldCls} disabled={crm.status === "changed"}>
                  <option value="">Выберите причину</option>
                  {REFUND_REASONS.map((r) => (
                    <option key={r}>{r}</option>
                  ))}
                </select>
              </Field>
              <Field label="Сумма, ₸" htmlFor={`${uid}-amount`} help={`Не больше внесённой предоплаты ${rub(crm.prepaid)}.`}>
                <input id={`${uid}-amount`} inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d]/g, ""))} className={cx(fieldCls, "tabular")} disabled={crm.status === "changed"} />
              </Field>
              <Button
                variant="secondary"
                icon={Send}
                className="self-start"
                disabled={crm.status === "changed"}
                onClick={() => apply(requestRefund(crm, Number(amount), reason), "Запрос создан: «Ожидает подтверждения».")}
              >
                Создать запрос на согласование
              </Button>
              {crm.status === "changed" && <p className="text-[13px] text-ink-muted">Бронь уже перенесена — возврат по ней не оформляется.</p>}
            </div>
          )}
          {fb}
        </Tabs.Content>

        <Tabs.Content value="note">
          <Field label="Заметка к брони" htmlFor={`${uid}-note`} help="Что согласовано, кто и когда выполняет следующий шаг.">
            <textarea id={`${uid}-note`} rows={3} value={note} onChange={(e) => setNote(e.target.value.slice(0, 300))} className={cx(fieldCls, "resize-none")} />
          </Field>
          <Button variant="secondary" icon={NotebookPen} className="mt-3" onClick={() => apply(addNote(crm, note), "Заметка сохранена.", () => setNote(""))}>
            Добавить заметку
          </Button>
          {crm.notes.length > 0 && (
            <ul className="mt-4 flex flex-col gap-2">
              {crm.notes.map((n, i) => (
                <li key={i} className="rounded-lg bg-canvas px-3.5 py-2.5 text-[13.5px]">
                  {n}
                </li>
              ))}
            </ul>
          )}
          {fb}
        </Tabs.Content>

        <Tabs.Content value="escalation">
          {crm.escalation ? (
            <p className="rounded-lg bg-info-soft px-3.5 py-3 text-[14px] text-info">
              <strong className="font-semibold">Передано: {crm.escalation.to}.</strong> Статус «Открыта». {crm.escalation.context}
            </p>
          ) : (
            <div className="flex flex-col gap-4">
              <Field label="Ответственный" htmlFor={`${uid}-mgr`}>
                <select id={`${uid}-mgr`} value={manager} onChange={(e) => setManager(e.target.value)} className={fieldCls}>
                  <option value="">Выберите</option>
                  {DEMO_MANAGERS.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} — {m.role}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Контекст" htmlFor={`${uid}-ctx`} help="Что просит гость, что уже проверено, какой нужен ответ.">
                <textarea id={`${uid}-ctx`} rows={3} value={context} onChange={(e) => setContext(e.target.value.slice(0, 300))} className={cx(fieldCls, "resize-none")} />
              </Field>
              <Button variant="secondary" icon={UserRoundCog} className="self-start" onClick={() => apply(escalate(crm, manager, context), "Эскалация создана.")}>
                Передать
              </Button>
            </div>
          )}
          {fb}
        </Tabs.Content>
      </Tabs.Root>

      <section aria-labelledby={`${uid}-log`} className="border-t border-line p-4 md:p-5">
        <h3 id={`${uid}-log`} className="text-[13px] font-bold uppercase tracking-[0.08em] text-ink-muted">
          Журнал действий
        </h3>
        <ol className="mt-2 flex flex-col gap-1.5">
          {[...crm.log].reverse().map((l) => (
            <li key={l.id} className="grid grid-cols-[72px_minmax(0,1fr)] gap-3 text-[13px]">
              <span className="text-ink-subtle tabular">{l.at}</span>
              <span>
                <span className="font-semibold">{l.action}</span> · <span className="text-ink-muted">{l.detail}</span>
              </span>
            </li>
          ))}
        </ol>
        <DemoNote className="mt-4">Учебная CRM: изменения локальные, реальные бронирования и платежи не затрагиваются. Исходное состояние восстанавливается в новой попытке.</DemoNote>
      </section>
    </div>
  );
}

function applyTransferSafe(crm: CrmState, slot: string | null, consent: boolean): CrmResult {
  if (!slot) return { ok: false, error: "Выберите новые даты." };
  return applyTransfer(crm, slot, consent);
}
