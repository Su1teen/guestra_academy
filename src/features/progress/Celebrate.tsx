import { lower } from "@/i18n/runtime";
import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { X } from "@/ui/icons";
import { WaterOrb } from "@/ui/WaterOrb";
import { useApp } from "@/store/store";
import { useSocial } from "@/features/friends/socialStore";
import { useRhythm } from "@/features/rhythm/rhythmStore";
import { earnedMarks, markName, newMarks, TRACKS, type TrackId } from "@/engine/progress";
import { recapInput, useSnapshot } from "./progressData";
import { usePath } from "@/features/path/pathStore";
import { monthKey, monthName, monthRecap, prevMonth } from "@/engine/recap";
import { dayKey } from "@/engine/rhythm";
import { Medallion } from "./ProgressPage";
import { hotelPlan, UNLOCKS } from "@/engine/hotel";
import { HotelArt } from "./Hotel";

/** Screens where a celebration never interrupts: it waits for the next calm one. */
const CALM = new Set(["/", "/path", "/path/role", "/rhythm", "/progress", "/friends", "/skills"]);
const HOLD_MS = 8000;

/**
 * A new mark is celebrated once, at the next calm moment (home, «Путь», «Ритм», «Я») and never over a case,
 * a simulation or an exam: a floating card without a backdrop — the medallion lands, the drop jumps, drops fall.
 * It leaves by itself after 8 s (not while hovered or focused). Marks earned before this feature existed are
 * recorded silently on the first run, so nobody gets a flood. Learners only; one mark at a time.
 */
export function Celebrate() {
  const role = useApp((s) => s.role);
  const snap = useSnapshot();
  const so = useSocial();
  const nav = useNavigate();
  const { pathname } = useLocation();
  const calm = CALM.has(pathname);
  const [shown, setShown] = useState<string | null>(null);
  const [hold, setHold] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const fresh = so.marksSeen ? newMarks(snap.input, so.marksSeen) : [];
  const key = fresh.join(",");

  useEffect(() => {
    if (role !== "learner") return;
    // «Твой ноябрь готов» in «Входящие» in the first week of the month, if there is something to show.
    const now = Date.now();
    const last = prevMonth(monthKey(now));
    if (Number(dayKey(now).slice(8, 10)) <= 7 && !so.recapsSeen.includes(last)) {
      const r = useRhythm.getState();
      if (monthRecap(recapInput(snap, usePath.getState(), r, so), last)) r.push([{ id: `recap:${last}`, kind: "step", personal: true, title: `Твой ${monthName(last)} готов`, body: "Итоги месяца — по твоим делам", to: `/recap/${last}`, at: now }]);
    }
    if (!so.marksSeen) {
      so.patch({ marksSeen: earnedMarks(snap.input) });
      return;
    }
    if (so.windowsSeen === undefined) so.patch({ windowsSeen: snap.deeds });
    if (!shown && !fresh.length && calm && so.windowsSeen !== undefined && hotelPlan(snap.deeds).done > hotelPlan(so.windowsSeen).done) {
      setShown(`floor:${hotelPlan(snap.deeds).done}`);
      so.patch({ windowsSeen: snap.deeds });
      return;
    }
    if (!shown && fresh.length && calm) {
      const id = fresh[0];
      setShown(id);
      // Seen once it is on screen: a reload does not bring it back. The inbox keeps it, already read.
      so.patch({ marksSeen: [...(so.marksSeen ?? []), id] });
      useRhythm.getState().push([{ id: `mark:${id}`, kind: "step", personal: true, title: `Новая отметка: ${markName(id)}`, to: "/progress", at: Date.now(), read: true }]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [role, key, !!so.marksSeen, calm, snap.deeds, shown]);

  const close = (to?: string) => {
    if (!shown) return;
    setShown(null);
    if (to) nav(to);
  };
  useEffect(() => {
    if (!shown || hold) return;
    timer.current = window.setTimeout(() => close(), HOLD_MS);
    return () => window.clearTimeout(timer.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shown, hold]);

  if (!shown) return null;
  const [t, n] = shown.split(":");
  const floor = t === "floor" ? Number(n) : 0;
  const gift = UNLOCKS.find((u) => u.floor === floor);
  const track = TRACKS.find((x) => x.id === t);
  return (
    <div
      role="dialog"
      aria-labelledby="mark-h"
      aria-live="polite"
      onMouseEnter={() => setHold(true)}
      onMouseLeave={() => setHold(false)}
      onFocus={() => setHold(true)}
      onBlur={() => setHold(false)}
      onKeyDown={(e) => e.key === "Escape" && close()}
      className="anim-rise fixed inset-x-3 top-3 z-[60] mx-auto max-w-[420px] overflow-hidden rounded-[28px] bg-surface p-4 pr-5 shadow-pop sm:inset-x-auto sm:top-auto sm:right-6 sm:bottom-28 sm:w-[400px]"
    >
      <Confetti />
      <div className="relative flex items-center gap-4">
        <div className="relative shrink-0">
          {floor ? <HotelArt deeds={snap.deeds} name="" min={3} animate className="block h-[104px] w-auto rounded-[18px]" label="Твой отель" /> : <Medallion id={t as TrackId} tier={Number(n)} size={72} pop />}
          <div className="anim-drop-in absolute -right-5 -bottom-2" style={{ animationDelay: "350ms" }}>
            <WaterOrb size={40} face mood="celebrate" interactive={false} />
          </div>
        </div>
        <div className="min-w-0 flex-1 pl-2">
          <p className="text-[14px] font-semibold text-ink-muted">{floor ? "Твой отель растёт" : `Новая отметка: ${lower(track!.title)}`}</p>
          <h2 id="mark-h" className="font-display text-[22px] leading-tight font-bold tracking-tight">
            {floor ? `Этаж ${floor} готов` : markName(shown)}
          </h2>
          <p className="text-[14px] text-ink-muted">{floor && gift ? `Открылось: ${lower(gift.name)}` : "За настоящие дела, а не за вход в приложение."}</p>
        </div>
        <button type="button" onClick={() => close()} aria-label="Закрыть" className="absolute -top-1 -right-2 grid size-9 place-items-center rounded-full text-ink-subtle hover:bg-surface-muted hover:text-ink">
          <X className="size-4" />
        </button>
      </div>
      <div className="relative mt-3 flex gap-2">
        <button type="button" onClick={() => close()} className="h-10 flex-1 rounded-full bg-brand-900 text-[14.5px] font-semibold text-on-brand">
          Отлично
        </button>
        <button type="button" onClick={() => close("/progress")} className="h-10 flex-1 rounded-full bg-surface-muted text-[14.5px] font-semibold hover:bg-line">
          {floor ? "Смотреть отель" : "Все отметки"}
        </button>
      </div>
      <span aria-hidden className={`absolute inset-x-0 bottom-0 h-1 origin-left bg-ink/15 ${hold ? "" : "anim-hold"}`} style={{ animationDuration: `${HOLD_MS}ms` }} />
    </div>
  );
}

/** Drops of the mask colour falling once. Pure CSS; gone under reduced motion. */
export function Confetti() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden rounded-[32px]">
      {Array.from({ length: 14 }, (_, i) => (
        <span
          key={i}
          className="anim-confetti absolute top-0 block rounded-full bg-accent"
          style={{ left: `${6 + ((i * 37) % 88)}%`, width: 6 + (i % 3) * 3, height: 9 + (i % 3) * 4, animationDelay: `${(i % 7) * 90}ms`, opacity: 0.55 + (i % 3) * 0.15 }}
        />
      ))}
    </div>
  );
}
