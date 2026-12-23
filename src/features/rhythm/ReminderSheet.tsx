import { lower } from "@/i18n/runtime";
import { useState } from "react";
import { Drawer } from "@/ui/dialog";
import { WaterOrb } from "@/ui/WaterOrb";
import { cx } from "@/ui/primitives";
import { WEEKDAYS, WINDOW_LABEL, type ReminderSettings, type ReminderWindow } from "@/engine/nudges";
import { useRhythm } from "./rhythmStore";

const notifSupported = () => typeof window !== "undefined" && "Notification" in window;

/**
 * «Когда тебе удобно?» — the person picks days and a window (implementation intention).
 * The browser's own permission is asked only after they turn notifications on here.
 */
export function ReminderSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const r = useRhythm();
  const cur = r.reminders;
  const [days, setDays] = useState<number[]>(cur?.days ?? [1, 3, 5]);
  const [win, setWin] = useState<ReminderWindow>(cur?.window ?? "evening");
  const [system, setSystem] = useState(cur?.system ?? false);
  const [denied, setDenied] = useState(false);
  const desktop = typeof window !== "undefined" && window.matchMedia("(min-width: 1024px)").matches;

  const save = async () => {
    let sys = system;
    if (sys && notifSupported() && Notification.permission !== "granted") {
      const res = await Notification.requestPermission().catch(() => "denied" as NotificationPermission);
      if (res !== "granted") {
        sys = false;
        setSystem(false);
        setDenied(true);
      }
    }
    const next: ReminderSettings = { days: [...days].sort(), window: win, system: sys };
    r.setReminders(next);
    if (!(system && !sys)) onOpenChange(false);
  };

  return (
    <Drawer open={open} onOpenChange={onOpenChange} title="Когда тебе удобно?" side={desktop ? "right" : "bottom"}>
      <div className="flex flex-col gap-6 p-6">
        <div className="flex items-end gap-3">
          <WaterOrb size={44} interactive={false} />
          <p className="rounded-[20px] rounded-bl-[6px] bg-surface-sunken px-4 py-3 text-[15px]">Когда тебе удобно, чтобы я напоминал? Только в эти дни и только если неделя ещё не закрыта.</p>
        </div>

        <fieldset>
          <legend className="mb-2 text-[14px] font-semibold">Дни</legend>
          <div className="flex flex-wrap gap-1.5">
            {WEEKDAYS.map((d, i) => {
              const n = i + 1;
              const on = days.includes(n);
              return (
                <button
                  key={d}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setDays(on ? days.filter((x) => x !== n) : [...days, n])}
                  className={cx("size-11 rounded-full text-[14px] font-semibold transition-colors", on ? "bg-brand-900 text-on-brand" : "bg-surface-sunken text-ink hover:bg-surface-muted")}
                >
                  {d}
                </button>
              );
            })}
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-2 text-[14px] font-semibold">Время</legend>
          <div role="radiogroup" aria-label="Время" className="flex flex-col gap-1.5">
            {(Object.keys(WINDOW_LABEL) as ReminderWindow[]).map((w) => (
              <button
                key={w}
                type="button"
                role="radio"
                aria-checked={win === w}
                onClick={() => setWin(w)}
                className={cx("h-12 rounded-[16px] px-4 text-left text-[15px] font-semibold transition-colors", win === w ? "bg-brand-900 text-on-brand" : "bg-surface-sunken hover:bg-surface-muted")}
              >
                {WINDOW_LABEL[w]}
              </button>
            ))}
          </div>
        </fieldset>

        {notifSupported() && (
          <label className="flex cursor-pointer items-start gap-3">
            <input type="checkbox" checked={system} onChange={(e) => setSystem(e.target.checked)} className="mt-1 size-5 accent-[var(--color-ink)]" />
            <span className="text-[14.5px]">
              <span className="block font-semibold">Уведомления на устройстве</span>
              <span className="block text-ink-muted">Браузер спросит разрешение. Без него напоминания будут во «Входящих».</span>
            </span>
          </label>
        )}
        {denied && (
          <p role="status" className="text-[14px] text-ink-muted">
            Браузер не разрешил уведомления — напоминания будут во «Входящих». Разрешение можно включить в настройках браузера.
          </p>
        )}

        <div className="flex flex-col gap-2">
          <button type="button" disabled={!days.length} onClick={save} className="h-12 rounded-full bg-brand-900 text-[15px] font-semibold text-on-brand hover:bg-brand-700 disabled:opacity-40">
            Сохранить
          </button>
          <button
            type="button"
            onClick={() => {
              r.setReminders(null);
              onOpenChange(false);
            }}
            className="h-11 rounded-full text-[15px] font-semibold text-ink-muted hover:bg-surface-sunken hover:text-ink"
          >
            Не напоминать
          </button>
        </div>
      </div>
    </Drawer>
  );
}

export const reminderSummary = (s?: ReminderSettings | null) =>
  !s ? "Напоминания выключены" : `${s.days.map((d) => WEEKDAYS[d - 1]).join(", ")} · ${lower(WINDOW_LABEL[s.window])}${s.system ? " · на устройстве" : ""}`;
