import { useState } from "react";
import { useNavigate } from "react-router";
import { useApp } from "@/store/store";
import { Drawer } from "@/ui/dialog";
import { Bell, X } from "@/ui/icons";
import { cx } from "@/ui/primitives";
import { useRhythm } from "./rhythmStore";

const ago = (t: number, now: number) => {
  const m = Math.round((now - t) / 60_000);
  if (m < 1) return "только что";
  if (m < 60) return `${m} мин назад`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} ч назад`;
  const d = Math.round(h / 24);
  return d === 1 ? "вчера" : `${d} дн. назад`;
};

/** «Входящие»: reminders and personal events, newest first. The dot is the «новое» accent. */
export function InboxButton({ className }: { className?: string }) {
  const role = useApp((s) => s.role);
  const inbox = useRhythm((r) => r.inbox);
  const [open, setOpen] = useState(false);
  if (role !== "learner") return null;
  const unread = inbox.filter((n) => !n.read).length;
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={unread ? `Входящие, новых: ${unread}` : "Входящие"}
        className={cx("relative grid size-9 place-items-center rounded-full text-ink-muted hover:bg-ink/[0.06] hover:text-ink", className)}
      >
        <Bell className="size-[21px]" />
        {unread > 0 && <span className="absolute top-1.5 right-1.5 size-2.5 rounded-full bg-accent ring-2 ring-canvas" aria-hidden />}
      </button>
      <InboxDrawer
        open={open}
        onOpenChange={(o) => {
          // Seen is read: closing the inbox clears the dot.
          if (!o) useRhythm.getState().readAll();
          setOpen(o);
        }}
      />
    </>
  );
}

function InboxDrawer({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const r = useRhythm();
  const nav = useNavigate();
  const desktop = typeof window !== "undefined" && window.matchMedia("(min-width: 1024px)").matches;
  const now = Date.now();
  return (
    <Drawer open={open} onOpenChange={onOpenChange} title="Входящие" side={desktop ? "right" : "bottom"}>
      <div className="flex items-center gap-2 px-5 pt-5 pb-3">
        <h2 className="flex-1 font-display text-[22px] font-bold tracking-tight">Входящие</h2>
        {r.inbox.some((n) => !n.read) && (
          <button type="button" onClick={r.readAll} className="h-9 rounded-full px-3 text-[13.5px] font-semibold text-ink-muted hover:bg-surface-sunken hover:text-ink">
            Прочитать всё
          </button>
        )}
        <button type="button" onClick={() => onOpenChange(false)} aria-label="Закрыть" className="grid size-9 place-items-center rounded-full text-ink-subtle hover:bg-surface-sunken hover:text-ink">
          <X className="size-5" />
        </button>
      </div>
      {r.inbox.length === 0 ? (
        <p className="px-5 pb-8 text-[15px] text-ink-muted">Здесь будут напоминания в твоё время и новости по твоему пути.</p>
      ) : (
        <ul className="flex flex-col gap-1 px-3 pb-5">
          {r.inbox.map((n) => (
            <li key={n.id}>
              <button
                type="button"
                onClick={() => {
                  r.read(n.id);
                  onOpenChange(false);
                  nav(n.to);
                }}
                className="flex w-full items-start gap-3 rounded-[18px] p-3 text-left hover:bg-surface-sunken"
              >
                <span className={cx("mt-1.5 size-2.5 shrink-0 rounded-full", n.read ? "bg-transparent" : "bg-accent")} aria-hidden />
                <span className="min-w-0 flex-1">
                  <span className={cx("block text-[15px] leading-snug", n.read ? "text-ink-muted" : "font-semibold")}>{n.title}</span>
                  <span className="mt-0.5 block text-[12.5px] text-ink-subtle">
                    {ago(n.at, now)}
                    {!n.read && <span className="sr-only">, новое</span>}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-auto px-5 pb-5 text-[12.5px] text-ink-subtle">Не больше двух напоминаний в неделю и ничего с 22:00 до 9:00. Новости о твоём пути приходят сразу.</p>
    </Drawer>
  );
}
