import { isEn } from "@/i18n/runtime";
import { DEMO_TODAY } from "@/data/org";

const MONTHS = ["янв", "фев", "мар", "апр", "мая", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"];
const MONTHS_FULL = ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"];

export function fmtDate(iso?: string, full = false) {
  if (!iso) return "—";
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  const cur = Number(DEMO_TODAY.slice(0, 4));
  return `${d} ${(full ? MONTHS_FULL : MONTHS)[m - 1]}${y !== cur ? ` ${y}` : ""}`;
}

export function fmtDateTime(iso?: string) {
  if (!iso) return "—";
  const t = iso.length > 10 ? iso.slice(11, 16) : "";
  return `${fmtDate(iso)}${t ? `, ${t}` : ""}`;
}

export function daysFromToday(iso: string) {
  const a = new Date(DEMO_TODAY + "T00:00:00").getTime();
  const b = new Date(iso.slice(0, 10) + "T00:00:00").getTime();
  return Math.round((b - a) / 86400000);
}

export function dueLabel(iso: string) {
  const d = daysFromToday(iso);
  if (d < 0) return `просрочено на ${-d} ${plural(-d, "день", "дня", "дней")}`;
  if (d === 0) return "срок сегодня";
  if (d === 1) return "срок завтра";
  return `до ${fmtDate(iso)} · ${d} ${plural(d, "день", "дня", "дней")}`;
}

export function plural(n: number, one: string, few: string, many: string) {
  if (isEn) return n === 1 ? one : many;
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
  return many;
}

export const money = (n: number) => `${(isEn ? n.toLocaleString("en-GB") : n.toLocaleString("ru-RU").replace(/,/g, " "))} ₸`;

export const pct = (num: number, den: number) => (den === 0 ? null : Math.round((num / den) * 100));

export const formatLabel: Record<string, string> = { article: "Статья", "ai-video": "Видео Guestra", youtube: "Видео" };
export const levelLabel: Record<string, string> = { base: "Базовый", mid: "Средний", adv: "Продвинутый" };
