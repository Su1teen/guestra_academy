/**
 * Appearance preferences: theme (auto / light / dark) and the mask colour.
 * Pure UI preference — kept out of the business store on purpose, persisted separately.
 * See docs/redesign/DESIGN-SYSTEM.md §4.
 */
import { useSyncExternalStore } from "react";

export type ThemePref = "auto" | "light" | "dark";
export interface MaskColor {
  id: string;
  label: string;
  hex: string;
}

/** «Лёд» is the default — chosen by the owner (11.12.2026). */
export const MASK_COLORS: MaskColor[] = [
  { id: "ice", label: "Лёд", hex: "#5cc8ff" },
  { id: "mint", label: "Мята", hex: "#3ddca8" },
  { id: "lavender", label: "Лаванда", hex: "#a48bff" },
  { id: "apricot", label: "Абрикос", hex: "#ffa25c" },
  { id: "pearl", label: "Жемчуг", hex: "#c9ccd6" },
];

interface Appearance {
  theme: ThemePref;
  mask: string;
}

const KEY = "guestra-appearance";
const listeners = new Set<() => void>();
let state: Appearance = read();

function read(): Appearance {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const v = JSON.parse(raw) as Partial<Appearance>;
      return { theme: v.theme ?? "auto", mask: MASK_COLORS.some((m) => m.id === v.mask) ? v.mask! : "ice" };
    }
  } catch {
    /* storage unavailable — defaults */
  }
  return { theme: "auto", mask: "ice" };
}

const media = typeof window !== "undefined" ? window.matchMedia("(prefers-color-scheme: dark)") : undefined;

export function resolvedTheme(pref: ThemePref = state.theme): "light" | "dark" {
  if (pref === "auto") return media?.matches ? "dark" : "light";
  return pref;
}

export function applyAppearance() {
  const root = document.documentElement;
  const dark = resolvedTheme() === "dark";
  root.dataset.theme = dark ? "dark" : "light";
  root.style.colorScheme = dark ? "dark" : "light";
  root.style.setProperty("--mask", MASK_COLORS.find((m) => m.id === state.mask)?.hex ?? MASK_COLORS[0].hex);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", dark ? "#000000" : "#f5f5f7");
}

function set(next: Partial<Appearance>) {
  state = { ...state, ...next };
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* ignore */
  }
  applyAppearance();
  listeners.forEach((l) => l());
}

export const setTheme = (theme: ThemePref) => set({ theme });
export const setMask = (mask: string) => set({ mask });

media?.addEventListener("change", () => {
  if (state.theme === "auto") {
    applyAppearance();
    listeners.forEach((l) => l());
  }
});

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function useAppearance() {
  const snap = useSyncExternalStore(subscribe, () => state, () => state);
  return { ...snap, resolved: resolvedTheme(snap.theme) };
}
