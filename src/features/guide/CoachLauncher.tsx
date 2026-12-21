import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router";
import { useApp } from "@/store/store";
import { cx } from "@/ui/primitives";
import { WaterOrb } from "@/ui/WaterOrb";
import { CoachPanel, useCoachChat } from "../onboarding/CoachPanel";
import { contextForPath } from "./contextualReply";

/*
 * Coach everywhere: a water orb stays in the corner (wide screens) or in the tab bar (phone);
 * one tap opens a quick chat over the current page, a second link goes to the full chat with history.
 * On /guide the page is the chat; on /onboarding the page has its own Coach beside the content.
 */

export const COACH_OPEN = "coach:open";

/** Pages with their own Coach: the chat itself and the hotel onboarding pages. */
const ownsCoach = (p: string) => p.startsWith("/guide") || p.startsWith("/onboarding") || p.startsWith("/brands/");

export function CoachLauncher() {
  const role = useApp((s) => s.role);
  const { pathname } = useLocation();
  const chat = useCoachChat("general", contextForPath(pathname));
  const [open, setOpen] = useState(false);
  const here = useRef(pathname);
  here.current = pathname;
  const owned = ownsCoach(pathname);

  useEffect(() => {
    const on = () => !ownsCoach(here.current) && setOpen(true);
    window.addEventListener(COACH_OPEN, on);
    return () => window.removeEventListener(COACH_OPEN, on);
  }, []);

  // leaving the page closes the quick chat; Esc closes it too
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    document.getElementById("coach-dock-input")?.focus({ preventScroll: true });
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (role !== "learner" || owned) return null;

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Coach: открыть чат"
          title="Coach"
          className="glass fixed bottom-6 right-6 z-40 hidden size-[68px] place-items-center rounded-full transition-transform duration-200 hover:scale-105 active:scale-95 anim-pop-in lg:grid print:hidden"
        >
          <WaterOrb size={60} mood={chat.mood} interactive={false} />
        </button>
      )}
      {open && (
        <>
          <button type="button" aria-label="Закрыть Coach" tabIndex={-1} onClick={() => setOpen(false)} className="fixed inset-0 z-[55] bg-overlay/50 anim-fade lg:hidden" />
          <div
            role="dialog"
            aria-label="Coach"
            className={cx(
              "fixed inset-x-0 bottom-0 z-[60] flex h-[86dvh] flex-col overflow-hidden rounded-t-[28px] bg-surface shadow-pop anim-pop-in print:hidden",
              "lg:inset-x-auto lg:bottom-6 lg:right-6 lg:h-[min(640px,calc(100dvh-48px))] lg:w-[400px] lg:rounded-[28px]",
            )}
          >
            <CoachPanel chat={chat} fullHref="/guide" onClose={() => setOpen(false)} className="h-full" />
          </div>
        </>
      )}
    </>
  );
}
