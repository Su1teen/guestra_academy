/**
 * Two languages. The sources are written in Russian; i18n/plugin.mjs puts the English text from i18n/en.json
 * next to every string at build time: "Навыки" → __t("Навыки", "Skills"). English is the default in the browser.
 * Constants are evaluated once, so switching the language reloads the page.
 */
export type Lang = "en" | "ru";
const KEY = "guestra-lang";

function read(): Lang {
  const forced = (globalThis as { __guestraLang?: Lang }).__guestraLang;
  if (forced) return forced;
  if (typeof window === "undefined" || typeof localStorage === "undefined") return "ru";
  try {
    return localStorage.getItem(KEY) === "ru" ? "ru" : "en";
  } catch {
    return "en";
  }
}
export const lang: Lang = read();
export const isEn = lang === "en";
/** Day before month in both languages; English uses commas in thousands. */
export const locale = isEn ? "en-GB" : "ru-RU";

export function setLang(next: Lang) {
  if (next === lang) return;
  try {
    localStorage.setItem(KEY, next);
  } catch {
    return;
  }
  window.location.reload();
}

export function __t(ru: string, en: string | null, ...args: unknown[]): string {
  const s = isEn && en !== null ? en : ru;
  return args.length ? s.replace(/\{(\d+)\}/g, (_, i) => String(args[+i])) : s;
}

/** English patterns also keep the Russian ones: people here write in both. "=" means a full replacement. */
export function __re(ru: string, en: string | null, flags: string): RegExp {
  if (!isEn || en === null) return new RegExp(ru, flags);
  if (en.startsWith("=")) return new RegExp(en.slice(1), flags);
  return en === "~" ? new RegExp(ru, flags) : new RegExp(`(?:${en})|(?:${ru})`, flags);
}

/** Words that keep their capital in the middle of an English sentence. */
const PROPER = /^(I|I'm|I'll|I've|I'd|English|Kazakh|Kazakhstan|Russian|Turkish|Chinese|German|Korean|Arabic|Guestra|Rixos|Coach|Astana|Almaty|Burabay|Aktau|Shymkent|Turkistan|Excel|Opera|Google|Instagram|YouTube|Python|Passport|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)\b/;
const lowWord = (w: string) => (/^[A-Z][A-Z&]/.test(w) || PROPER.test(w) ? w : w.charAt(0).toLowerCase() + w.slice(1));
/** A title inside a sentence: «Навыки» → «навыки», “CRM accuracy” stays “CRM accuracy”. */
export const lower = (s: string) => (isEn ? s.replace(/[A-Za-z][\w&'’-]*/g, lowWord) : s.toLowerCase());
export const lcFirst = (s: string) => (isEn ? s.replace(/^[A-Za-z][\w&'’-]*/, lowWord) : s.charAt(0).toLowerCase() + s.slice(1));
