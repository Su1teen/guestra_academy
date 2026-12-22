import { useEffect, useState } from "react";

/* ---------- breathing exercise ---------- */

const PHASES = [
  { label: "Вдох", ms: 4000, scale: 1 },
  { label: "Пауза", ms: 2000, scale: 1 },
  { label: "Выдох", ms: 6000, scale: 0.55 },
];

export function Breath() {
  const [run, setRun] = useState(false);
  const [i, setI] = useState(0);
  const [cycle, setCycle] = useState(0);
  useEffect(() => {
    if (!run) return;
    const t = setTimeout(() => {
      const ni = (i + 1) % PHASES.length;
      if (ni === 0 && cycle + 1 >= 4) {
        setRun(false);
        setI(0);
        setCycle(0);
        return;
      }
      if (ni === 0) setCycle((c) => c + 1);
      setI(ni);
    }, PHASES[i].ms);
    return () => clearTimeout(t);
  }, [run, i, cycle]);
  const p = PHASES[i];
  return (
    <div className="flex items-center gap-4 rounded-[22px] bg-surface p-4 shadow-card anim-pop-in">
      <div className="grid size-24 shrink-0 place-items-center">
        <div
          className="orb rounded-full"
          style={{
            width: 88,
            height: 88,
            transform: `scale(${run ? p.scale : 0.7})`,
            transition: `transform ${run ? p.ms : 400}ms cubic-bezier(.45,0,.25,1)`,
          }}
          aria-hidden
        />
      </div>
      <div className="min-w-0">
        <p className="font-display text-[20px] font-bold text-ink" aria-live="polite">
          {run ? p.label : "4 · 2 · 6"}
        </p>
        <p className="text-[13px] text-ink-subtle">{run ? `Круг ${cycle + 1} из 4` : "Вдох 4 секунды, пауза 2, выдох 6. Четыре круга."}</p>
        <button
          type="button"
          onClick={() => setRun((r) => !r)}
          className="mt-2 h-9 rounded-full bg-brand-900 px-4 text-[13.5px] font-semibold text-on-brand"
        >
          {run ? "Остановить" : "Начать"}
        </button>
      </div>
    </div>
  );
}
