import { useState } from "react";
import { usePath } from "@/features/path/pathStore";
import { useRhythm } from "@/features/rhythm/rhythmStore";
import { WeekRing } from "@/features/rhythm/WeekRing";
import { useSnapshot } from "@/features/progress/progressData";
import { PEERS, peerById, type Peer } from "@/data/peers";
import { archetypeById, roleById } from "@/data/paths";
import { inviteCode, peerWeekSoFar } from "@/engine/friends";
import { plural } from "@/engine/rhythm";
import { cx } from "@/ui/primitives";
import { Copy, HandsClapping, Share2, UserPlus, X, Users, Check } from "@/ui/icons";
import { useSocial } from "./socialStore";
import { Street } from "@/features/progress/HotelCards";

/** «Друзья»: invite, the weekly duo, friends with respect, «С твоего курса», and what friends can see. */
export function FriendsPage() {
  const now = Date.now();
  const so = useSocial();
  const p = usePath();
  const r = useRhythm();
  const snap = useSnapshot(now);
  const code = inviteCode(p.account?.phone ?? "guest");
  const link = `${location.origin}/start?invite=${code}`;
  const [copied, setCopied] = useState(false);
  const friends = so.friends.map((id) => peerById[id]).filter(Boolean);
  const inst = p.portrait.institution;
  const course = PEERS.filter((x) => !so.friends.includes(x.id) && (!inst || x.institution === inst));
  const duoPeer = snap.duo ? peerById[snap.duo.peerId] : undefined;

  const copy = async () => {
    await navigator.clipboard?.writeText(link).catch(() => undefined);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };
  const share = () => navigator.share?.({ title: "Guestra", text: "Пойдём со мной в Guestra — закрывать недели вдвоём", url: link }).catch(() => undefined);

  return (
    <div className="mx-auto flex max-w-[760px] flex-col gap-5 pb-16">
      <h1 className="font-display text-[34px] font-bold tracking-tight lg:text-[40px]">Друзья</h1>

      <Street invite={false} />

      {duoPeer && snap.duo && (
        <section className="rounded-[28px] bg-surface p-6 shadow-card" aria-labelledby="duo-h">
          <h2 id="duo-h" className="font-display text-[22px] font-bold tracking-tight">
            Дуэт недели
          </h2>
          <div className="mt-4 flex items-center justify-center gap-6 sm:gap-10">
            <DuoRing label="Ты" count={snap.duo.me} goal={r.goal} />
            <span className="text-[28px] text-ink-subtle" aria-hidden>
              +
            </span>
            <DuoRing label={duoPeer.name.split(" ")[0]} count={snap.duo.friend} goal={r.goal} />
          </div>
          <p className="mt-4 text-center text-[15px] text-ink-muted">
            {snap.duo.current > 0 ? `Вместе ${snap.duo.current} ${plural(snap.duo.current, ["неделю", "недели", "недель"])} подряд. ` : ""}
            {snap.duo.me >= r.goal && snap.duo.friend >= r.goal ? "Эта неделя закрыта у обеих сторон." : "Закроете обе — дуэт продолжается."}
          </p>
          <div className="mt-4 flex justify-center">
            <button type="button" onClick={() => so.setDuo(undefined)} className="h-10 rounded-full px-4 text-[14px] font-semibold text-ink-muted hover:bg-surface-muted hover:text-ink">
              Завершить дуэт
            </button>
          </div>
        </section>
      )}

      <section className="rounded-[28px] bg-surface p-6 shadow-card" aria-labelledby="invite-h">
        <h2 id="invite-h" className="font-display text-[22px] font-bold tracking-tight">
          Позвать друга
        </h2>
        <p className="mt-1 text-[14.5px] text-ink-muted">Друг увидит твоё имя в приглашении. После знакомства вы будете друзьями.</p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <span className="rounded-[16px] bg-surface-muted px-4 py-2.5 font-display text-[24px] font-bold tracking-[0.18em] tabular-nums" aria-label={`Код приглашения ${code.split("").join(" ")}`}>
            {code}
          </span>
          <button type="button" onClick={copy} className="inline-flex h-11 items-center gap-2 rounded-full bg-surface-muted px-4 text-[14.5px] font-semibold hover:bg-line">
            {copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
            {copied ? "Ссылка скопирована" : "Скопировать ссылку"}
          </button>
          {"share" in navigator && (
            <button type="button" onClick={share} className="inline-flex h-11 items-center gap-2 rounded-full bg-brand-900 px-4 text-[14.5px] font-semibold text-on-brand">
              <Share2 className="size-4" aria-hidden /> Поделиться
            </button>
          )}
        </div>
      </section>

      <section className="rounded-[28px] bg-surface p-6 shadow-card" aria-labelledby="friends-h">
        <h2 id="friends-h" className="font-display text-[22px] font-bold tracking-tight">
          Мои друзья
        </h2>
        {friends.length ? (
          <ul className="mt-3 flex flex-col">
            {friends.map((f) => (
              <FriendRow key={f.id} f={f} now={now} goal={r.goal} />
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-[15px] text-ink-muted">Пока никого. Добавь кого-то с курса ниже или отправь код.</p>
        )}
      </section>

      {!so.privacy.hidden && course.length > 0 && (
        <section className="rounded-[28px] bg-surface p-6 shadow-card" aria-labelledby="course-h">
          <h2 id="course-h" className="font-display text-[22px] font-bold tracking-tight">
            {inst ? "С твоего курса" : "Из колледжей Астаны"}
          </h2>
          <p className="mt-1 text-[14px] text-ink-subtle">Здесь только те, кто сам решил быть видимым.</p>
          <ul className="mt-3 flex flex-col">
            {course.map((c) => (
              <li key={c.id} className="flex items-center gap-3 border-b border-line py-3 last:border-b-0">
                <Avatar name={c.name} />
                <span className="min-w-0 flex-1">
                  <span className="block text-[15.5px] font-semibold">{c.name}</span>
                  <span className="block truncate text-[13px] text-ink-subtle">
                    {roleById[c.roleId].title} · {`${c.year} курс`}
                  </span>
                </span>
                <button type="button" onClick={() => so.addFriend(c.id)} className="inline-flex h-10 items-center gap-1.5 rounded-full bg-surface-muted px-3.5 text-[14px] font-semibold hover:bg-line" aria-label={`Добавить: ${c.name}`}>
                  <UserPlus className="size-4" aria-hidden /> Добавить
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="rounded-[28px] bg-surface p-6 shadow-card" aria-labelledby="privacy-h">
        <h2 id="privacy-h" className="font-display text-[22px] font-bold tracking-tight">
          Что видят друзья
        </h2>
        <div className="mt-3 flex flex-col gap-2">
          <PrivacyToggle checked={so.privacy.path} onChange={(v) => so.setPrivacy({ path: v })} label="Направление и шаг пути" />
          <PrivacyToggle checked={so.privacy.weeks} onChange={(v) => so.setPrivacy({ weeks: v })} label="Закрытые недели" />
          <PrivacyToggle checked={so.privacy.archetype} onChange={(v) => so.setPrivacy({ archetype: v })} label={`Мой архетип${p.archetype ? ` (${archetypeById[p.archetype.id].name})` : ""}`} />
          <PrivacyToggle checked={so.privacy.hidden} onChange={(v) => so.setPrivacy({ hidden: v })} label="Скрыть меня из «С твоего курса»" />
        </div>
        <p className="mt-3 text-[13.5px] text-ink-subtle">Вакансии, отклики и чаты с работодателями друзья не видят никогда.</p>
      </section>
    </div>
  );
}

function FriendRow({ f, now, goal }: { f: Peer; now: number; goal: number }) {
  const so = useSocial();
  const week = peerWeekSoFar(f, now, goal);
  const key = `${f.id}:step${f.step}`;
  const respected = so.respects.includes(key);
  const inDuo = so.duo?.peerId === f.id;
  return (
    <li className="flex flex-wrap items-center gap-3 border-b border-line py-3.5 last:border-b-0">
      <Avatar name={f.name} />
      <span className="min-w-0 flex-1">
        <span className="block text-[15.5px] font-semibold">{f.name}</span>
        <span className="block text-[13px] text-ink-subtle">
          {roleById[f.roleId].title} · шаг {f.step} из 5{f.archetype ? ` · ${archetypeById[f.archetype].name}` : ""}
        </span>
      </span>
      <WeekRing count={week} goal={goal} size={36} label={`${f.name.split(" ")[0]}: неделя ${Math.min(week, goal)} из ${goal}`} />
      <div className="flex w-full gap-2 sm:w-auto">
        <button
          type="button"
          onClick={() => so.respect(key)}
          disabled={respected}
          aria-pressed={respected}
          className={cx("inline-flex h-10 items-center gap-1.5 rounded-full px-3.5 text-[14px] font-semibold transition-colors", respected ? "bg-brand-900 text-on-brand" : "bg-surface-muted hover:bg-line")}
          title={`Шаг ${f.step} закрыт`}
        >
          <HandsClapping className={cx("size-4", respected && "anim-medal")} weight={respected ? "fill" : "regular"} aria-hidden />
          {respected ? "Респект отправлен" : "Респект"}
        </button>
        {!so.duo && (
          <button type="button" onClick={() => so.setDuo(f.id, new Date(now + 5 * 3600_000).toISOString().slice(0, 10))} className="inline-flex h-10 items-center gap-1.5 rounded-full bg-surface-muted px-3.5 text-[14px] font-semibold hover:bg-line">
            <Users className="size-4" aria-hidden /> В дуэт
          </button>
        )}
        {inDuo && <span className="inline-flex h-10 items-center rounded-full px-2 text-[13px] font-semibold text-ink-muted">в дуэте</span>}
        <button type="button" onClick={() => so.removeFriend(f.id)} aria-label={`Удалить из друзей: ${f.name}`} className="grid size-10 place-items-center rounded-full text-ink-subtle hover:bg-surface-muted hover:text-ink">
          <X className="size-4" aria-hidden />
        </button>
      </div>
    </li>
  );
}

export function Avatar({ name, size = 44 }: { name: string; size?: number }) {
  const initials = name
    .split(" ")
    .map((x) => x[0])
    .join("")
    .slice(0, 2);
  return (
    <span className="grid shrink-0 place-items-center rounded-full bg-surface-muted font-display text-[15px] font-bold text-ink" style={{ width: size, height: size }} aria-hidden>
      {initials}
    </span>
  );
}

function DuoRing({ label, count, goal }: { label: string; count: number; goal: number }) {
  return (
    <div className="flex flex-col items-center gap-2">
      <WeekRing count={count} goal={goal} size={84} showCount label={`${label}: ${Math.min(count, goal)} из ${goal}`} />
      <span className="text-[14px] font-semibold">{label}</span>
    </div>
  );
}

function PrivacyToggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 rounded-[16px] px-1 py-2">
      <span className="text-[15px]">{label}</span>
      <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
      <span aria-hidden className={cx("relative h-7 w-12 shrink-0 rounded-full transition-colors peer-focus-visible:ring-3 peer-focus-visible:ring-accent", checked ? "bg-brand-900" : "bg-line-strong")}>
        <span className={cx("absolute top-1 size-5 rounded-full bg-surface shadow-card transition-transform", checked ? "translate-x-6" : "translate-x-1")} />
      </span>
    </label>
  );
}

