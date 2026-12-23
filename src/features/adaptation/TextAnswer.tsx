import { useId, useState, type FormEvent } from "react";
import { ArrowUp } from "@/ui/icons";

/** Поле свободного ответа. Enter отправляет, Shift+Enter переносит строку. */
export function TextAnswer({ label, placeholder, onSend, min = 2, autoFocus }: { label: string; placeholder: string; onSend: (t: string) => void; min?: number; autoFocus?: boolean }) {
  const [v, setV] = useState("");
  const id = useId();
  const submit = (e?: FormEvent) => {
    e?.preventDefault();
    if (v.trim().length < min) return;
    onSend(v.trim());
    setV("");
  };
  return (
    <form onSubmit={submit} className="flex items-end gap-2 rounded-[26px] border border-line-strong bg-surface p-1.5 pl-4 focus-within:border-ink">
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <textarea
        id={id}
        rows={2}
        value={v}
        maxLength={600}
        autoFocus={autoFocus}
        onChange={(e) => setV(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            submit();
          }
        }}
        placeholder={placeholder}
        className="min-h-[52px] min-w-0 flex-1 resize-none bg-transparent py-2 text-[16px] leading-snug text-ink outline-none placeholder:text-ink-subtle"
      />
      <button type="submit" disabled={v.trim().length < min} aria-label="Отправить" className="grid size-11 shrink-0 place-items-center rounded-full bg-brand-900 text-on-brand disabled:opacity-30">
        <ArrowUp className="size-5" weight="bold" />
      </button>
    </form>
  );
}
