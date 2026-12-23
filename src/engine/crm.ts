import { isEn } from "@/i18n/runtime";
import type { CrmLogEntry, CrmState } from "@/domain/types";

/**
 * Training CRM sandbox (PRD §7.4). Pure functions over a local booking card.
 * Nothing here moves money: a refund is only a request awaiting approval.
 * Tariff conditions (FLEX) are the training property's policy.
 */

export interface Slot {
  id: string;
  checkIn: string;
  checkOut: string;
  total: number;
  available: boolean;
  reason?: string;
}

export const S02_SLOTS: Slot[] = [
  { id: "21", checkIn: "2026-12-21", checkOut: "2026-12-23", total: 140_000, available: true },
  { id: "22", checkIn: "2026-12-22", checkOut: "2026-12-24", total: 120_000, available: true },
  { id: "20", checkIn: "2026-12-20", checkOut: "2026-12-22", total: 140_000, available: false, reason: "Нет свободных номеров этой категории на 20–22 декабря" },
];

export const REFUND_REASONS = ["Изменились планы гостя", "Болезнь или форс-мажор", "Неудобные новые даты", "Другое"] as const;

export const DEMO_MANAGERS = [
  { id: "m01", name: "Гульнара Е.", role: "Руководитель службы приёма" },
  { id: "m02", name: "Дежурный менеджер", role: "Смена 08:00–20:00" },
];

export const POLICY = "FLEX: перенос — по наличию, разница в цене доплачивается; возврат предоплаты — только после согласования руководителя.";

export function initialS02Crm(): CrmState {
  return {
    bookingId: "BK-208",
    checkIn: "2026-12-14",
    checkOut: "2026-12-16",
    nights: 2,
    total: 120_000,
    prepaid: 60_000,
    status: "confirmed",
    notes: [],
    log: [{ id: "l-0", at: "8 дек", action: "Бронь создана", detail: "Тариф FLEX · предоплата 60 000 ₸ внесена" }],
    guestConsent: false,
  };
}

const entry = (crm: CrmState, action: string, detail: string): CrmLogEntry => ({
  id: `l-${crm.log.length}`,
  at: `шаг ${crm.log.length}`,
  action,
  detail,
});

export type CrmResult = { ok: true; crm: CrmState } | { ok: false; error: string };

export function quoteTransfer(crm: CrmState, slotId: string) {
  const slot = S02_SLOTS.find((s) => s.id === slotId);
  if (!slot) return null;
  return { slot, diff: slot.total - crm.total, due: slot.total - crm.prepaid };
}

export function applyTransfer(crm: CrmState, slotId: string, consentConfirmed: boolean): CrmResult {
  const q = quoteTransfer(crm, slotId);
  if (!q) return { ok: false, error: "Выберите даты." };
  if (!q.slot.available) return { ok: false, error: q.slot.reason ?? "Слот недоступен." };
  if (!consentConfirmed) return { ok: false, error: "Отметьте, что гость подтвердил новые даты и стоимость." };
  if (crm.status === "changed") return { ok: false, error: "Бронь уже перенесена в этой попытке." };
  const next: CrmState = {
    ...crm,
    checkIn: q.slot.checkIn,
    checkOut: q.slot.checkOut,
    total: q.slot.total,
    status: "changed",
    guestConsent: true,
  };
  next.log = [...crm.log, entry(crm, "Перенос сохранён", `${fmtRange(q.slot.checkIn, q.slot.checkOut)} · ${rub(q.slot.total)} · к оплате ${rub(q.due)}`)];
  return { ok: true, crm: next };
}

export function requestRefund(crm: CrmState, amount: number, reason: string): CrmResult {
  if (!reason) return { ok: false, error: "Выберите причину возврата." };
  if (!Number.isFinite(amount) || amount <= 0) return { ok: false, error: "Укажите сумму больше нуля." };
  if (amount > crm.prepaid) return { ok: false, error: `Сумма не может превышать внесённую предоплату ${rub(crm.prepaid)}.` };
  if (crm.refundRequest) return { ok: false, error: "Запрос на возврат уже создан и ожидает согласования." };
  const next: CrmState = { ...crm, status: "cancel_requested", refundRequest: { amount, reason, status: "pending_approval" } };
  next.log = [...crm.log, entry(crm, "Запрос на возврат создан", `${rub(amount)} · ${reason} · ожидает согласования руководителя`)];
  return { ok: true, crm: next };
}

export function addNote(crm: CrmState, text: string): CrmResult {
  const t = text.trim();
  if (t.length < 5) return { ok: false, error: "Заметка слишком короткая." };
  const next: CrmState = { ...crm, notes: [...crm.notes, t] };
  next.log = [...crm.log, entry(crm, "Заметка", t.length > 90 ? t.slice(0, 89) + "…" : t)];
  return { ok: true, crm: next };
}

export function escalate(crm: CrmState, managerId: string, context: string): CrmResult {
  const m = DEMO_MANAGERS.find((x) => x.id === managerId);
  if (!m) return { ok: false, error: "Выберите ответственного." };
  if (context.trim().length < 10) return { ok: false, error: "Опишите контекст: что просит гость и что уже сделано." };
  const next: CrmState = { ...crm, escalation: { to: m.name, context: context.trim(), status: "open" } };
  next.log = [...crm.log, entry(crm, "Эскалация", `${m.name}: ${context.trim().slice(0, 80)}`)];
  return { ok: true, crm: next };
}

export const rub = (n: number) => `${(isEn ? n.toLocaleString("en-GB") : n.toLocaleString("ru-RU").replace(/,/g, " "))} ₸`;

export function fmtRange(a: string, b: string) {
  const d = (x: string) => Number(x.slice(8, 10));
  return `${d(a)}–${d(b)} декабря`;
}

/** Which slot the saved booking corresponds to, if any. */
export const savedSlotId = (crm: CrmState) => (crm.status === "changed" ? S02_SLOTS.find((s) => s.checkIn === crm.checkIn)?.id ?? null : null);
