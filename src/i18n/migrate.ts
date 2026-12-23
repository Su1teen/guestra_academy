import { lang, type Lang } from "./runtime";

/**
 * Saved data holds ready-made texts (goals, notifications, chats with companies). When the language changes,
 * known texts are replaced with their pair; what the person typed stays as it is.
 */
const DATA_LANG = "guestra-lang-data";
const OWN = new Set(["guestra-lang", DATA_LANG, "guestra-appearance"]);
const HOLE = /\{\d+\}/g;

export function translator(dict: Record<string, string>, to: Lang) {
  const exact = new Map<string, string>();
  const templates: { re: RegExp; order: number[]; out: string; size: number }[] = [];
  for (const [ru, en] of Object.entries(dict)) {
    if (!en.trim()) continue;
    const [from, out] = to === "en" ? [ru, en] : [en, ru];
    const holes = from.match(HOLE);
    if (!holes) {
      // First one wins: the dictionary starts with the data files.
      if (!exact.has(from)) exact.set(from, out);
      continue;
    }
    const lits = from.split(HOLE);
    const size = lits.join("").trim().length;
    if (size < 12) continue;
    const re = new RegExp(`^${lits.map((l) => l.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("([\\s\\S]*?)")}$`);
    templates.push({ re, order: holes.map((h) => Number(h.slice(1, -1))), out, size });
  }
  templates.sort((a, b) => b.size - a.size);

  function text(s: string): string {
    if (/^\??[a-z]+=[^\s]*$/.test(s)) return query(s);
    if (to === "en" ? !/[А-Яа-яЁё«»]/.test(s) : !/[A-Za-z]/.test(s)) return s;
    // Lower-case single words in saved data are codes ("open", "new"), not texts.
    if (to === "ru" && /^[a-z][\w-]*$/.test(s)) return s;
    const hit = exact.get(s);
    if (hit !== undefined) return hit;
    for (const t of templates) {
      const m = t.re.exec(s);
      if (!m) continue;
      const args: string[] = [];
      t.order.forEach((n, i) => (args[n] = text(m[i + 1])));
      return t.out.replace(/\{(\d+)\}/g, (_, i) => args[+i] ?? "");
    }
    for (const sep of [" · ", "\n", ", "]) {
      const parts = s.split(sep);
      if (parts.length > 1 && parts.some((p) => exact.has(p))) return parts.map(text).join(sep);
    }
    return s;
  }
  /** Saved searches: «city=%D0%90…» holds a city name inside an address. */
  function query(s: string): string {
    const p = new URLSearchParams(s);
    for (const [k, v] of [...p]) p.set(k, exact.get(v) ?? v);
    return (s.startsWith("?") ? "?" : "") + p.toString();
  }
  function deep(v: unknown): unknown {
    if (typeof v === "string") return text(v);
    if (Array.isArray(v)) return v.map(deep);
    if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [text(k), deep(x)]));
    return v;
  }
  return { text, deep };
}

/** Runs before the app is imported: stores read their data when their modules load. */
export async function migrateStorage() {
  try {
    const keys = Object.keys(localStorage).filter((k) => k.startsWith("guestra-") && !OWN.has(k));
    const had = localStorage.getItem(DATA_LANG) ?? "ru";
    if ((keys.length || window.location.search) && had !== lang) {
      const { default: dict } = await import("../../i18n/en.json");
      const { deep, text } = translator(dict as Record<string, string>, lang);
      for (const k of keys) {
        const raw = localStorage.getItem(k)!;
        let value: unknown;
        try {
          value = JSON.parse(raw);
        } catch {
          continue;
        }
        localStorage.setItem(k, JSON.stringify(deep(value)));
      }
      const { pathname, search, hash } = window.location;
      if (search) window.history.replaceState(window.history.state, "", pathname + text(search) + hash);
    }
    localStorage.setItem(DATA_LANG, lang);
  } catch {
    /* storage unavailable: the app works without saved data */
  }
}
