import { useState } from "react";
import { Link } from "react-router";
import { MOODS } from "@/data/wellbeing";
import { weekDone } from "@/engine/wellbeing";
import { CheckInDrawer } from "./CheckInForm";
import { useWellbeing } from "./wellbeingStore";

/** Раз в неделю в Coach: одно нажатие на эмодзи открывает чек-ин. */
export function CoachCheckIn() {
  const entries = useWellbeing((s) => s.entries);
  const [open, setOpen] = useState<number | null>(null);
  const done = weekDone(entries, Date.now());
  return (
    <section aria-labelledby="checkin-t" className="mb-2 rounded-[20px] bg-surface px-4 py-3 text-left shadow-card">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="checkin-t" className="text-[14.5px] font-bold">{done ? `Неделя отмечена ${MOODS[done.mood - 1].emoji}` : "Как прошла неделя?"}</h2>
        <Link to="/wellbeing" className="shrink-0 text-[13.5px] font-semibold text-ink-muted underline-offset-4 hover:underline">Отчёт</Link>
      </div>
      <div className="mt-1 grid grid-cols-5">
        {MOODS.map((m) => (
          <button key={m.v} type="button" onClick={() => setOpen(m.v)} aria-label={m.label} title={m.label} className="h-11 rounded-full text-[26px] transition-transform hover:scale-110 hover:bg-surface-muted active:scale-95">
            {m.emoji}
          </button>
        ))}
      </div>
      <CheckInDrawer open={open !== null} mood={open ?? undefined} onClose={() => setOpen(null)} />
    </section>
  );
}
