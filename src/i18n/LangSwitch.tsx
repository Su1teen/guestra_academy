import * as DM from "@radix-ui/react-dropdown-menu";
import { Check } from "@/ui/icons";
import { cx } from "@/ui/primitives";
import { isEn, lang, setLang, type Lang } from "./runtime";

/* This folder is not translated at build time: language names are always written in their own language. */
const LANGS: { v: Lang; short: string; name: string }[] = [
  { v: "en", short: "EN", name: "English" },
  { v: "ru", short: "RU", name: "Русский" },
];
const TITLE = isEn ? "Language" : "Язык";

/** Language choice at the top of every screen: both options side by side, or one button where the bar is narrow. */
export function LangSwitch({ compact, className }: { compact?: boolean; className?: string }) {
  if (compact)
    return (
      <DM.Root>
        <DM.Trigger aria-label={`${TITLE}: ${LANGS.find((l) => l.v === lang)!.name}`} className={cx("grid size-9 shrink-0 place-items-center rounded-full text-[13px] font-bold text-ink-muted hover:bg-surface-muted hover:text-ink", className)}>
          {lang.toUpperCase()}
        </DM.Trigger>
        <DM.Portal>
          <DM.Content align="end" sideOffset={8} className="z-50 w-[180px] rounded-[22px] border border-line bg-surface p-2 shadow-pop anim-pop-in">
            <DM.RadioGroup value={lang} onValueChange={(v) => setLang(v as Lang)}>
              {LANGS.map((l) => (
                <DM.RadioItem key={l.v} value={l.v} lang={l.v} className="flex h-11 cursor-pointer items-center justify-between rounded-[12px] px-3 text-[14.5px] font-semibold text-ink outline-none data-[highlighted]:bg-surface-muted">
                  {l.name}
                  <DM.ItemIndicator>
                    <Check className="size-4" aria-hidden />
                  </DM.ItemIndicator>
                </DM.RadioItem>
              ))}
            </DM.RadioGroup>
          </DM.Content>
        </DM.Portal>
      </DM.Root>
    );
  return (
    <div role="group" aria-label={TITLE} className={cx("inline-flex shrink-0 gap-0.5 rounded-full bg-surface-muted p-[3px]", className)}>
      {LANGS.map((l) => (
        <button
          key={l.v}
          type="button"
          lang={l.v}
          aria-pressed={l.v === lang}
          aria-label={l.name}
          title={l.name}
          onClick={() => setLang(l.v)}
          className={cx("h-[26px] rounded-full px-[7px] text-[12px] font-bold transition-colors", l.v === lang ? "bg-surface text-ink shadow-card" : "text-ink-muted hover:text-ink")}
        >
          {l.short}
        </button>
      ))}
    </div>
  );
}
