import { Link } from "react-router";
import { cx } from "@/ui/primitives";
import { ChevronRight, Flame, PersonSimpleWalk, Route, Sparkles, Award, Users, Snowflake, Check } from "@/ui/icons";
import type { AppIcon } from "@/ui/icons";
import { levelOf, TRACKS, trackView, XP_RULES, type TrackId, type TrackView } from "@/engine/progress";
import { plural } from "@/engine/rhythm";
import { monthKey, monthName, monthRecap, prevMonth, yearRecap, yearWindow } from "@/engine/recap";
import { usePath } from "@/features/path/pathStore";
import { useRhythm } from "@/features/rhythm/rhythmStore";
import { useSocial } from "@/features/friends/socialStore";
import { WeekRing } from "@/features/rhythm/WeekRing";
import { recapInput, useSnapshot } from "./progressData";
import { HotelHero, Street, WeekGuests } from "./HotelCards";

export const TRACK_ICON: Record<TrackId, AppIcon> = { cases: Sparkles, weeks: Flame, irl: PersonSimpleWalk, path: Route, practice: Award, duo: Users };

/** «Мой отель»: дело зажигает окно, рядом три дела на неделю и отели друзей. Серия, отметки, итоги и уровень — под одной строкой. */
export function ProgressPage() {
  const now = Date.now();
  const snap = useSnapshot(now);
  const p = usePath();
  const r = useRhythm();
  const so = useSocial();
  const lv = levelOf(snap.xp.total);
  const st = snap.streak;
  const tracks = TRACKS.map((t) => trackView(t, snap.input));
  const earned = tracks.reduce((n, t) => n + t.tier, 0);

  // Recaps that exist: last two months and the year in its window.
  const ri = recapInput(snap, p, r, so);
  const cur = monthKey(now);
  const recaps = [prevMonth(cur), cur]
    .map((k) => ({ key: k, title: `Твой ${monthName(k)}`, ok: !!monthRecap(ri, k) }))
    .filter((x) => x.ok);
  const year = yearWindow(now);
  if (year && yearRecap(ri, year)) recaps.unshift({ key: `y${year}`, title: `Твой ${year}`, ok: true });

  return (
    <div className="mx-auto flex max-w-[860px] flex-col gap-5 pb-16">
      <h1 className="font-display text-[34px] font-bold tracking-tight lg:text-[40px]">Мой отель</h1>

      <HotelHero />
      <WeekGuests now={now} />

      <Street />

      <details className="group">
        <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 rounded-[24px] bg-surface px-5 text-[16.5px] font-semibold shadow-card [&::-webkit-details-marker]:hidden">
          Серия, отметки и уровень
          <ChevronRight className="size-5 shrink-0 text-ink-subtle transition-transform group-open:rotate-90" aria-hidden />
        </summary>
        <div className="mt-4 flex flex-col gap-5">
      <Link to="/rhythm" className="group flex items-center gap-4 rounded-[28px] bg-surface p-5 shadow-card transition-transform hover:-translate-y-0.5">
        <span className="relative grid size-16 shrink-0 place-items-center">
          <WeekRing count={st.count} goal={st.goal} size={64} />
          <Flame className="absolute size-6" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-display text-[22px] font-bold tracking-tight">
            Серия: {st.current} {plural(st.current, ["неделя", "недели", "недель"])}
          </span>
          <span className="block text-[14px] text-ink-muted">
            {st.closed ? "Эта неделя закрыта" : `Эта неделя: ${Math.min(st.count, st.goal)} из ${st.goal}`} · лучшая {st.best}
          </span>
          <span className="mt-1 flex items-start gap-1.5 text-[13px] text-ink-subtle">
            <Snowflake className="mt-[2px] size-3.5 shrink-0" aria-hidden /> Раз в месяц пропущенную неделю спасает заморозка
          </span>
        </span>
        <ChevronRight className="size-4 shrink-0 text-ink-subtle transition-transform group-hover:translate-x-0.5" aria-hidden />
      </Link>

      <section className="rounded-[28px] bg-surface p-6 shadow-card" aria-labelledby="marks-h">
        <div className="flex items-baseline justify-between gap-3">
          <h2 id="marks-h" className="font-display text-[22px] font-bold tracking-tight">
            Отметки
          </h2>
          <span className="text-[14px] text-ink-subtle tabular-nums">{earned} из {TRACKS.length * 3}</span>
        </div>
        <p className="mt-1 text-[14px] text-ink-muted">Только за настоящие дела. У каждой три уровня.</p>
        <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {tracks.map((t, i) => (
            <MarkTile key={t.track.id} v={t} i={i} />
          ))}
        </ul>
      </section>

      {recaps.length > 0 && (
        <section className="rounded-[28px] bg-surface p-6 shadow-card" aria-labelledby="recaps-h">
          <h2 id="recaps-h" className="font-display text-[22px] font-bold tracking-tight">
            Итоги
          </h2>
          <ul className="mt-3 flex flex-col">
            {recaps.map((x) => (
              <li key={x.key} className="border-b border-line last:border-b-0">
                <Link to={`/recap/${x.key}`} className="group flex items-center gap-3 py-3">
                  <span className="min-w-0 flex-1 text-[16px] font-semibold">{x.title}</span>
                  {!so.recapsSeen.includes(x.key) && <span className="size-2 rounded-full bg-accent" aria-label="новое" />}
                  <ChevronRight className="size-4 text-ink-subtle transition-transform group-hover:translate-x-0.5" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

<section aria-labelledby="xp-t" className="px-1">
        <div className="flex items-baseline justify-between gap-3">
          <h2 id="xp-t" className="text-[17px] font-bold">Уровень {lv.n}</h2>
          <span className="text-[14px] text-ink-muted tabular-nums">{snap.xp.total} XP, до уровня {lv.n + 1} ещё {lv.to - snap.xp.total}</span>
        </div>
        <div className="mt-2.5 h-2.5 overflow-hidden rounded-full bg-line-strong" role="progressbar" aria-label={`Уровень ${lv.n}`} aria-valuemin={lv.from} aria-valuemax={lv.to} aria-valuenow={snap.xp.total}>
          <span className="anim-bar block h-full origin-left rounded-full bg-accent" style={{ width: `${Math.round(((snap.xp.total - lv.from) / (lv.to - lv.from)) * 100)}%` }} />
        </div>
        <p className="mt-2.5 text-[14px] text-ink-muted">Кейс +{XP_RULES.case}, задание пути +{XP_RULES.task}, закрытая неделя +{XP_RULES.week}. XP показывает, как часто ты в деле, — это не квалификация.</p>
      </section>
        </div>
      </details>
    </div>
  );
}

/** A medallion: ink when earned, three tier pips, the next target in words. */
export function Medallion({ id, tier, size = 64, pop }: { id: TrackId; tier: number; size?: number; pop?: boolean }) {
  const Icon = TRACK_ICON[id];
  return (
    <span className={cx("relative grid shrink-0 place-items-center rounded-full", tier ? "bg-ink text-canvas shadow-[0_10px_24px_-10px_rgb(0_0_0/0.5)]" : "bg-surface-muted text-ink-subtle", pop && "anim-medal")} style={{ width: size, height: size }}>
      <Icon className="size-[42%]" weight={tier ? "fill" : "regular"} aria-hidden />
      {tier > 0 && (
        <span className="absolute -bottom-1 flex gap-0.5 rounded-full bg-surface px-1.5 py-0.5 shadow-card" aria-hidden>
          {[1, 2, 3].map((k) => (
            <span key={k} className={cx("size-1.5 rounded-full", k <= tier ? "bg-ink" : "bg-line-strong")} />
          ))}
        </span>
      )}
    </span>
  );
}

function MarkTile({ v, i }: { v: TrackView; i: number }) {
  const name = v.tier ? v.track.names[v.tier - 1] : v.track.title;
  return (
    <li className="anim-card-in flex flex-col items-center gap-2.5 rounded-[22px] bg-surface-muted/60 px-3 py-4 text-center" style={{ animationDelay: `${i * 60}ms` }}>
      <Medallion id={v.track.id} tier={v.tier} />
      <span className="mt-1 text-[14.5px] leading-tight font-semibold">{name}</span>
      <span className="flex items-center gap-1 text-[12.5px] text-ink-subtle tabular-nums">
        {v.next === undefined && <Check className="size-3.5" aria-hidden />}
        {v.progressText}
      </span>
      {v.next !== undefined && (
        <span className="h-1 w-full max-w-[120px] overflow-hidden rounded-full bg-line" aria-hidden>
          <span className="block h-full rounded-full bg-ink" style={{ width: `${Math.round(v.share * 100)}%` }} />
        </span>
      )}
    </li>
  );
}
