import { useEffect, useState } from "react";
import { Link } from "react-router";
import { peerById } from "@/data/peers";
import { daysLeftInWeek, hotelPlan, peerDeeds, weekQuests } from "@/engine/hotel";
import { plural, weekKey } from "@/engine/rhythm";
import { useSocial } from "@/features/friends/socialStore";
import { usePath } from "@/features/path/pathStore";
import { useRhythm } from "@/features/rhythm/rhythmStore";
import { useApp } from "@/store/store";
import { Check, ChevronRight, Plus, Share2 } from "@/ui/icons";
import { Button, cx } from "@/ui/primitives";
import { Confetti } from "./Celebrate";
import { HotelArt, LiveHotel } from "./Hotel";
import { shareHotel } from "./shareCard";
import { useSnapshot } from "./progressData";

const wins = (n: number) => `${n} ${plural(n, ["окно", "окна", "окон"])}`;
const deedsLeft = (n: number) => `${n} ${plural(n, ["дело", "дела", "дел"])}`;
const useName = () => {
  const own = usePath((s) => s.account?.name);
  const profile = useApp((s) => s.profile.fullName);
  return own || profile.split(" ")[0] || "Гость";
};
/** Все три дела недели сделаны — над отелем салют до конца недели. */
const useParty = (now: number) => weekQuests(useRhythm((s) => s.log), now).every((q) => q.done);

export function HotelHero() {
  const { deeds } = useSnapshot();
  const name = useName();
  const p = hotelPlan(deeds);
  const party = useParty(Date.now());
  const [busy, setBusy] = useState(false);
  const share = async () => {
    setBusy(true);
    try {
      await shareHotel({ deeds, name, title: `Мой отель: ${wins(deeds)}`, line: "Каждое окно — урок, смена или кейс", ask: "Построй свой" });
    } finally {
      setBusy(false);
    }
  };
  return (
    <section aria-labelledby="hotel-h" className="grid overflow-hidden rounded-[32px] bg-[#131a33] text-white md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
      <LiveHotel deeds={deeds} name={name} party={party} className="mx-auto block h-auto w-full max-w-[460px]" />
      <div className="flex flex-col justify-center gap-5 bg-[#0d1226] p-6 md:p-8">
        <div>
          <h2 id="hotel-h" className="font-display text-[34px] leading-[1.04] font-bold tracking-tight md:text-[40px]">Горит {wins(p.deeds)}</h2>
          <p className="mt-2.5 text-[16.5px] leading-snug text-white/75">Каждое окно — твоё дело: урок, смена, экзамен или кейс. Погаснуть они не могут.</p>
        </div>
        <div>
          <div className="flex gap-1.5" role="img" aria-label={`Новый этаж: ${p.lit} из 5`}>
            {[0, 1, 2, 3, 4].map((i) => <span key={i} className={cx("h-7 flex-1 rounded-[7px]", i < p.lit ? "bg-[#ffd479]" : "bg-white/12")} />)}
          </div>
          <p className="mt-2.5 text-[16px] font-semibold">До нового этажа {deedsLeft(p.toNext)}</p>
          {p.next && <p className="text-[15px] text-white/75">{p.next.name} — на этаже {p.next.floor}</p>}
        </div>
        <Button size="lg" icon={Share2} disabled={busy} onClick={share} className="self-start !bg-white !text-black">{busy ? "Рисую…" : "Показать друзьям"}</Button>
      </div>
    </section>
  );
}

/** Три дела недели. Наград-валют нет: за все три над отелем салют. */
export function WeekGuests({ now }: { now: number }) {
  const log = useRhythm((s) => s.log);
  const seen = useSocial((s) => s.questsSeen);
  const patch = useSocial((s) => s.patch);
  const qs = weekQuests(log, now);
  const all = qs.every((q) => q.done);
  const wk = weekKey(now);
  const [cheer, setCheer] = useState(false);
  useEffect(() => {
    if (all && seen !== wk) { setCheer(true); patch({ questsSeen: wk }); }
  }, [all, seen, wk, patch]);
  const left = daysLeftInWeek(now);
  return (
    <section aria-labelledby="quests-h" className="relative rounded-[28px] bg-surface p-5 shadow-card sm:p-6">
      {cheer && <Confetti />}
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <h2 id="quests-h" className="font-display text-[22px] font-bold tracking-tight">{all ? "Три дела сделаны, над отелем салют" : "Три дела недели"}</h2>
        <span className="text-[14px] text-ink-muted">{left <= 1 ? "последний день" : `ещё ${left} ${plural(left, ["день", "дня", "дней"])}`}</span>
      </div>
      <ul className="mt-3">
        {qs.map((q) => (
          <li key={q.id} className="border-b border-line last:border-b-0">
            <Link to={q.to} className="group flex min-h-[68px] items-center gap-4 py-3">
              <span className={cx("grid size-11 shrink-0 place-items-center rounded-full text-[15px] font-bold tabular-nums", q.done ? "anim-pop !grid bg-accent text-accent-ink" : "bg-surface-muted")}>{q.done ? <Check className="size-5" weight="bold" aria-label="Сделано" /> : `${q.have}/${q.need}`}</span>
              <span className="min-w-0 flex-1">
                <span className="block text-[16.5px] font-semibold">{q.title}</span>
                {q.need > 1 && !q.done && <span className="mt-2 flex max-w-[180px] gap-1" aria-hidden>{Array.from({ length: q.need }, (_, i) => <span key={i} className={cx("h-1.5 flex-1 rounded-full", i < q.have ? "bg-accent" : "bg-line-strong")} />)}</span>}
              </span>
              {!q.done && <ChevronRight className="size-5 shrink-0 text-ink-subtle transition-transform group-hover:translate-x-0.5" aria-hidden />}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Улица: отели друзей рядом с моим. Порядок — как добавляли, без мест и сравнения чисел. */
export function Street({ invite = true }: { invite?: boolean }) {
  const friends = useSocial((s) => s.friends).map((id) => peerById[id]).filter(Boolean);
  const { deeds } = useSnapshot();
  const name = useName();
  const all = [{ id: "me", name, deeds, me: true }, ...friends.map((f) => ({ id: f.id, name: f.name.split(" ")[0], deeds: peerDeeds(f), me: false }))];
  if (!invite && !friends.length) return null;
  return (
    <section aria-labelledby="street-h" className="overflow-hidden rounded-[28px] bg-[#131a33] text-white">
      <h2 id="street-h" className="px-5 pt-5 font-display text-[22px] font-bold tracking-tight sm:px-6">Твоя улица</h2>
      <ul className="no-scrollbar flex items-end overflow-x-auto bg-[linear-gradient(#0d1226,#0d1226)] bg-[length:100%_15px] bg-bottom bg-no-repeat">
        {all.map((x) => (
          <li key={x.id} className="w-[168px] shrink-0"><HotelArt deeds={x.deeds} name={x.name} min={2} label={x.me ? "Твой отель" : `Отель: ${x.name}`} className="block h-auto w-full" /></li>
        ))}
        {invite && <li className="flex h-[176px] w-[190px] shrink-0 flex-col justify-end">
          <Link to="/friends" className="mx-4 mb-0 flex h-[132px] flex-col items-center justify-center gap-2 rounded-t-[16px] border-2 border-b-0 border-dashed border-white/35 text-[15px] font-semibold hover:bg-white/8"><Plus className="size-6" aria-hidden />Позвать друга</Link>
          <span aria-hidden className="block h-[14px] bg-[#0d1226]" />
        </li>}
      </ul>
    </section>
  );
}

/** В профиле: отель и вход в «Мой прогресс». */
export function HotelBanner({ className }: { className?: string }) {
  const { deeds, streak } = useSnapshot();
  const name = useName();
  const p = hotelPlan(deeds);
  return (
    <Link to="/progress" className={cx("group flex items-stretch overflow-hidden rounded-[28px] bg-[#131a33] text-white", className)}>
      <HotelArt deeds={deeds} name={name} min={3} flat className="block h-[168px] w-auto shrink-0 sm:h-[210px]" />
      <span className="flex min-w-0 flex-1 flex-col justify-center py-4 pr-4 pl-1 sm:px-6">
        <span className="font-display text-[22px] leading-tight font-bold tracking-tight sm:text-[30px]">Мой прогресс</span>
        <span className="mt-1.5 text-[15px] leading-snug text-white/80 sm:text-[17px]">Горит {wins(deeds)}. До нового этажа {deedsLeft(p.toNext)}</span>
        {streak.current > 0 && <span className="mt-1 text-[15px] text-white/80">Серия {streak.current} {plural(streak.current, ["неделя", "недели", "недель"])}</span>}
      </span>
      <ChevronRight className="mr-5 hidden size-6 shrink-0 self-center opacity-70 transition-transform group-hover:translate-x-1 sm:block" aria-hidden />
    </Link>
  );
}
