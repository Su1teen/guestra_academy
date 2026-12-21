import { useState } from "react";
import { Link } from "react-router";
import { WaterOrb } from "@/ui/WaterOrb";
import { ChevronRight, X } from "@/ui/icons";
import { useApp } from "@/store/store";
import { usePath } from "@/features/path/pathStore";
import { useRhythm } from "@/features/rhythm/rhythmStore";
import { useSocial } from "@/features/friends/socialStore";
import { WeekRing } from "@/features/rhythm/WeekRing";
import { recapInput, useSnapshot } from "@/features/progress/progressData";
import { dayKey, plural } from "@/engine/rhythm";
import { monthKey, monthName, monthRecap, prevMonth, yearRecap, yearWindow } from "@/engine/recap";
import { archetypeByDeeds } from "@/engine/deeds";
import { archetypeById } from "@/data/paths";
import { caseById } from "@/data/cases";
import { peerById } from "@/data/peers";

/** «Твой декабрь готов» from the 1st to the 7th; «Твой 2026» in its window. Only when the recap exists and was not opened. */
export function RecapBanner() {
  const now = Date.now();
  const snap = useSnapshot(now);
  const p = usePath();
  const r = useRhythm();
  const so = useSocial();
  if (useApp.getState().role !== "learner") return null;
  const ri = recapInput(snap, p, r, so);
  const day = Number(dayKey(now).slice(8, 10));
  const last = prevMonth(monthKey(now));
  const year = yearWindow(now);
  const options = [
    year && !so.recapsSeen.includes(`y${year}`) && yearRecap(ri, year) ? { key: `y${year}`, title: `Твой ${year}`, sub: "Год в сервисе — по твоим делам" } : null,
    day <= 7 && !so.recapsSeen.includes(last) && monthRecap(ri, last) ? { key: last, title: `Твой ${monthName(last)} готов`, sub: "Итоги месяца — 2 минуты" } : null,
  ].filter(Boolean) as { key: string; title: string; sub: string }[];
  const o = options[0];
  if (!o) return null;
  return (
    <Link to={`/recap/${o.key}`} aria-label={`${o.title}: смотреть`} className="group anim-card-in mb-4 flex items-center gap-4 overflow-hidden rounded-[24px] bg-[#0b0b0c] p-3 pr-5 text-white shadow-card transition-transform hover:-translate-y-0.5 lg:mb-5">
      <span className="grid size-[60px] shrink-0 place-items-center rounded-[20px] bg-[#ffd23f]">
        <WaterOrb size={52} face mood="happy" interactive={false} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-display text-[19px] font-bold tracking-tight">{o.title}</span>
        <span className="block text-[13.5px] text-white/70">{o.sub}</span>
      </span>
      <span className="size-2 rounded-full bg-accent" aria-hidden />
      <ChevronRight className="size-4 text-white/60 transition-transform group-hover:translate-x-0.5" aria-hidden />
    </Link>
  );
}

/** Two rings side by side: me and the duo friend this week. */
export function DuoCard() {
  const snap = useSnapshot();
  const r = useRhythm();
  const so = useSocial();
  if (!snap.duo || !so.duo) return null;
  const peer = peerById[so.duo.peerId];
  const first = peer.name.split(" ")[0];
  const both = snap.duo.me >= r.goal && snap.duo.friend >= r.goal;
  return (
    <Link to="/friends" className="group mb-4 flex items-center gap-4 rounded-[24px] bg-surface p-3 pr-5 shadow-card transition-colors hover:bg-surface-sunken lg:mb-5" aria-label={`Дуэт с ${first}: ты ${Math.min(snap.duo.me, r.goal)} из ${r.goal}, ${first} ${Math.min(snap.duo.friend, r.goal)} из ${r.goal}`}>
      <span className="flex -space-x-2" aria-hidden>
        <WeekRing count={snap.duo.me} goal={r.goal} size={44} />
        <WeekRing count={snap.duo.friend} goal={r.goal} size={44} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-semibold">Дуэт с {first}</span>
        <span className="block truncate text-[13px] text-ink-muted">
          {both ? "Неделя закрыта у обеих сторон" : `Ты ${Math.min(snap.duo.me, r.goal)} из ${r.goal} · ${first} ${Math.min(snap.duo.friend, r.goal)} из ${r.goal}`}
          {snap.duo.current > 0 ? ` · ${snap.duo.current} ${plural(snap.duo.current, ["неделя", "недели", "недель"])} подряд` : ""}
        </span>
      </span>
      <ChevronRight className="size-4 text-ink-subtle transition-transform group-hover:translate-x-0.5" aria-hidden />
    </Link>
  );
}

/** «По ответам ты Искатель, а в деле — Дипломат»: Coach offers, the person decides. History is kept. */
export function DeedsOffer() {
  const p = usePath();
  const r = useRhythm();
  const so = useSocial();
  const [open, setOpen] = useState(false);
  if (!p.archetype) return null;
  const solved = Object.entries(r.cases)
    .filter(([id]) => caseById[id])
    .map(([id, sv]) => ({ skill: caseById[id].skill, best: sv.choice === caseById[id].best }));
  const s = archetypeByDeeds(solved, { id: p.archetype.id, axes: p.archetype.axes });
  if (!s || so.deedsKept.includes(s.to)) return null;
  const from = archetypeById[s.from];
  const to = archetypeById[s.to];
  const accept = () => {
    usePath.setState({ archetype: { id: s.to, secondary: s.from, axes: s.axes } });
    so.patch({ archetypeHistory: [...so.archetypeHistory, { from: s.from, to: s.to, at: Date.now(), by: "deeds" }] });
    setOpen(false);
  };
  const keep = () => {
    so.patch({ deedsKept: [...so.deedsKept, s.to] });
    setOpen(false);
  };
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="group mb-4 flex w-full items-center gap-3 rounded-[24px] bg-surface p-3 pr-5 text-left shadow-card transition-colors hover:bg-surface-sunken lg:mb-5">
        <WaterOrb size={52} face mood="thinking" interactive={false} />
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-semibold">
            По ответам ты «{from.name}», а в деле — «{to.name}»
          </span>
          <span className="block text-[13px] text-ink-muted">Посмотришь почему?</span>
        </span>
        <ChevronRight className="size-4 text-ink-subtle" aria-hidden />
      </button>
      {open && (
        <div role="dialog" aria-modal="true" aria-labelledby="deeds-h" className="fixed inset-0 z-50 grid place-items-center bg-canvas/80 p-4 backdrop-blur-xl" onKeyDown={(e) => e.key === "Escape" && setOpen(false)}>
          <div className="anim-rise relative flex w-full max-w-[460px] flex-col gap-4 rounded-[30px] bg-surface p-6 shadow-pop sm:p-8">
            <button type="button" onClick={() => setOpen(false)} aria-label="Закрыть" className="absolute top-4 right-4 grid size-10 place-items-center rounded-full text-ink-muted hover:bg-surface-muted">
              <X className="size-5" />
            </button>
            <WaterOrb size={64} face mood="speaking" interactive={false} />
            <h2 id="deeds-h" className="font-display text-[24px] leading-tight font-bold tracking-tight">
              В деле ты похож(а) на «{to.name}»
            </h2>
            <p className="text-[15.5px] text-ink-muted">
              В «Знакомстве» ты ответил(а) как «{from.name}». А в кейсах чаще всего выбирал(а) сильные ответы там, где нужно: {s.because.map((b) => `«${b.toLowerCase()}»`).join(" и ")}. Это ближе к «{to.name}»: {to.tagline.charAt(0).toLowerCase() + to.tagline.slice(1)}
            </p>
            <p className="text-[13.5px] text-ink-subtle">Решать тебе. Работодатели архетип не видят.</p>
            <div className="flex flex-col gap-2">
              <button type="button" autoFocus onClick={accept} className="h-12 rounded-full bg-brand-900 text-[15px] font-semibold text-on-brand">
                Да, это я — «{to.name}»
              </button>
              <button type="button" onClick={keep} className="h-11 rounded-full text-[14.5px] font-semibold text-ink-muted hover:bg-surface-muted hover:text-ink">
                Оставить «{from.name}»
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
