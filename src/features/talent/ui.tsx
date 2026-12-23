import { lower } from "@/i18n/runtime";
import { LockBadge } from "@/features/documents/DocsGate";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router";
import {
  Bookmark,
  Heart,
  MessageCircle,
  X,
} from "@/ui/icons";
import { useApp } from "@/store/store";
import { talentSeed } from "@/data/talent";
import { learnerAsTalentCandidate } from "@/engine/rating";
import {
  LINK_LABEL,
  PERK_LABEL,
  fmtSalary,
  type CandidateCard,
  type LinkState,
  type Side,
  type VacancyCard,
} from "@/engine/talent";
import type { Employer, PerkKey, TalentCandidate } from "@/domain/types";
import { Button, ButtonLink, cx } from "@/ui/primitives";
import * as D from "@radix-ui/react-dialog";
import { Orb } from "@/ui/Orb";

/** The employee as a marketplace candidate plus external candidates. */
export function useCandidates() {
  const s = useApp();
  return useMemo(() => [learnerAsTalentCandidate(s), ...talentSeed], [s]);
}

export function useSelf(): TalentCandidate {
  const s = useApp();
  return useMemo(() => learnerAsTalentCandidate(s), [s]);
}

export { talentBadge } from "@/engine/talent";

/** Photos for a vacancy: its own, then the employer's (no duplicates). */
export function vacancyPhotos(v: { photo: string }, e?: { photo: string }): string[] {
  // collages (owner mosaics) read badly as a full photo, so they stay on the company page only
  return [...new Set([v.photo, e?.photo].filter((x): x is string => !!x && !x.includes("mosaic")))];
}

/** True on desktop widths (lg). Used where touch and mouse need different gestures. */
export function useDesktop(): boolean {
  const q = "(min-width: 1024px)";
  const [m, setM] = useState(() => typeof window !== "undefined" && window.matchMedia(q).matches);
  useEffect(() => {
    const mq = window.matchMedia(q);
    const on = () => setM(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return m;
}

const TONES = [
  "bg-brass-soft text-brass-ink",
  "bg-emerald-50 text-emerald-700",
  "bg-brand-50 text-brand-900",
  "bg-violet-50 text-violet-700",
];
const toneFor = (id: string) =>
  TONES[[...id].reduce((t, c) => t + c.charCodeAt(0), 0) % TONES.length];

export function EmployerMark({
  employer,
  className,
}: {
  employer: Employer;
  className?: string;
}) {
  const letters = employer.name
    .replace(/[«»"]/g, "")
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join("");
  return (
    <span
      aria-hidden
      className={cx(
        "grid size-11 shrink-0 place-items-center rounded-[12px] text-[15px] font-bold",
        toneFor(employer.id),
        className,
      )}
    >
      {letters}
    </span>
  );
}

export function PersonMark({
  mark,
  anonymous,
  className,
}: {
  mark: string;
  anonymous: boolean;
  className?: string;
}) {
  /* An anonymous person is shown as the mask orb — the same visual as the student's own profile. */
  if (anonymous)
    return (
      <span aria-hidden className={cx("orb grid size-12 shrink-0 place-items-center rounded-full text-[16px] font-bold text-ink", className)}>
        <span className="relative z-[4]">{mark}</span>
      </span>
    );
  return (
    <span aria-hidden className={cx("grid size-12 shrink-0 place-items-center rounded-full bg-surface-muted text-[16px] font-bold text-ink", className)}>
      {mark}
    </span>
  );
}

export function PerkList({
  perks,
  highlight = [],
  max,
}: {
  perks: PerkKey[];
  highlight?: PerkKey[];
  max?: number;
}) {
  const list = max ? perks.slice(0, max) : perks;
  return (
    <ul className="flex flex-wrap gap-1.5">
      {list.map((p) => (
        <li
          key={p}
          className={cx(
            "rounded-full px-2.5 py-1 text-[12.5px] font-semibold",
            highlight.includes(p)
              ? "bg-emerald-50 text-emerald-700"
              : "bg-surface-muted text-ink-muted",
          )}
        >
          {PERK_LABEL[p]}
        </li>
      ))}
      {max && perks.length > max && (
        <li className="px-1 py-1 text-[12.5px] text-ink-subtle">
          +{perks.length - max}
        </li>
      )}
    </ul>
  );
}

const STATE_TONE: Record<LinkState, string> = {
  none: "",
  saved: "bg-surface-muted text-ink-muted",
  skipped: "bg-surface-muted text-ink-subtle",
  outgoing: "bg-brand-50 text-brand-900",
  incoming: "bg-brass-soft text-brass-ink",
  match: "bg-emerald-50 text-emerald-700",
  declined: "bg-surface-muted text-ink-subtle",
  closed: "bg-surface-muted text-ink-subtle",
};

export function StateTag({
  state,
  side,
  className,
}: {
  state: LinkState;
  side: Side;
  className?: string;
}) {
  if (state === "none") return null;
  return (
    <span
      className={cx(
        "inline-flex rounded-full px-2.5 py-0.5 text-[12px] font-bold",
        STATE_TONE[state],
        className,
      )}
    >
      {LINK_LABEL[side][state]}
    </span>
  );
}

/** Pointer swipe on touch devices; every action is also a regular button. */
export function useSwipe(onLeft: () => void, onRight: () => void) {
  const start = useRef<number | null>(null);
  const [dx, setDx] = useState(0);
  return {
    dx,
    handlers: {
      onPointerDown: (e: React.PointerEvent) => {
        if (e.pointerType === "mouse") return;
        start.current = e.clientX;
      },
      onPointerMove: (e: React.PointerEvent) => {
        if (start.current !== null) setDx(e.clientX - start.current);
      },
      onPointerUp: () => {
        if (start.current === null) return;
        if (dx > 90) onRight();
        else if (dx < -90) onLeft();
        start.current = null;
        setDx(0);
      },
      onPointerCancel: () => {
        start.current = null;
        setDx(0);
      },
    },
  };
}

const roundBtn =
  "grid shrink-0 place-items-center rounded-full shadow-card transition-[transform,background-color] hover:scale-[1.05] active:scale-[0.95] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

/** Big round actions under a deck card: skip · save · interested. Names stay readable for screen readers. */
export function RoundActions({
  onSkip,
  onSave,
  onInterest,
  saveLabel = "Сохранить",
  interestLabel = "Интересно",
}: {
  onSkip: () => void;
  onSave: () => void;
  onInterest: () => void;
  saveLabel?: string;
  interestLabel?: string;
}) {
  return (
    <div className="mt-5 flex items-center justify-center gap-5">
      <button
        type="button"
        onClick={onSkip}
        aria-label="Пропустить"
        title="Пропустить"
        className={cx(
          roundBtn,
          "size-16 border border-line bg-surface text-ink",
        )}
      >
        <X className="size-7" weight="bold" aria-hidden />
      </button>
      <button
        type="button"
        onClick={onSave}
        aria-label={saveLabel}
        title={saveLabel}
        className={cx(
          roundBtn,
          "size-12 border border-line bg-surface text-ink-muted hover:bg-surface-sunken",
        )}
      >
        <Bookmark className="size-5" aria-hidden />
      </button>
      <button
        type="button"
        onClick={onInterest}
        aria-label={interestLabel}
        title={interestLabel}
        className={cx(
          roundBtn,
          "size-16 bg-accent text-accent-ink",
        )}
      >
        <Heart className="size-7" weight="fill" aria-hidden />
      </button>
    </div>
  );
}

/** Square photo tile for the vacancy list: photo first, the essentials on a glass label. */
export function VacancyTile({ c, className }: { c: VacancyCard; className?: string }) {
  const v = c.vacancy;
  return (
    <li className={cx("anim-card-in", className)}>
      <Link to={`/talent/vacancy/${v.id}`} className="group relative block aspect-square overflow-hidden rounded-[22px] bg-video-bg">
        <img src={v.photo} alt="" className="absolute inset-0 size-full object-cover transition-transform duration-500 group-hover:scale-[1.05]" />
        <span className="absolute inset-x-1.5 top-1.5 flex justify-between gap-1">
          {c.state !== "none" ? <StateTag state={c.state} side="candidate" /> : <span />}
          {v.status !== "open" && c.state !== "closed" && (
            <span className="glass rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold text-ink">{v.status === "closed" ? "Закрыта" : "На паузе"}</span>
          )}
        </span>
        <span className="glass absolute inset-x-1.5 bottom-1.5 rounded-[16px] px-3 py-2 text-ink">
          <span className="block truncate text-[12px] text-ink-muted">{c.employer.name}</span>
          <span className="block truncate text-[14px] font-semibold leading-tight sm:text-[15px]">{v.title}</span>
          <span className="block truncate text-[12px] text-ink-muted">
            <span className="tabular">{fmtSalary(v)}</span> · {v.city}
            {c.cond.misses.length === 0 ? " · твои условия" : ""}
          </span>
          <LockBadge v={v} className="mt-0.5 text-[12px]!" />
        </span>
      </Link>
    </li>
  );
}

/** Calm candidate card for the employer: evidence and expectations first, identity only if the person allowed it. */
export function CandidateDeckCard({
  card,
  vacancyId,
  onSkip,
  onSave,
  onInterest,
}: {
  card: CandidateCard;
  vacancyId: string;
  onSkip: () => void;
  onSave: () => void;
  onInterest: () => void;
}) {
  const { view, req, candidate: c, cond } = card;
  const sw = useSwipe(onSkip, onInterest);
  return (
    <div>
      <article
        aria-labelledby={`cand-${c.id}`}
        className="touch-pan-y overflow-hidden rounded-[32px] bg-surface shadow-card"
        style={{
          transform: sw.dx
            ? `translateX(${sw.dx}px) rotate(${sw.dx / 40}deg)`
            : undefined,
          transition: sw.dx ? "none" : "transform 200ms ease-out",
        }}
        {...sw.handlers}
      >
        <div className="p-6 md:p-7">
          {card.state === "incoming" && (
            <p className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-surface-muted px-3 py-1 text-[12.5px] font-semibold text-ink">
              <span className="size-2 rounded-full bg-accent" aria-hidden />
              Откликнулся на эту вакансию
            </p>
          )}
          <div className="flex items-center gap-3.5">
            <PersonMark
              mark={view.mark}
              anonymous={view.anonymous}
              className="size-14 text-[19px]"
            />
            <div className="min-w-0">
              <h2
                id={`cand-${c.id}`}
                className="truncate font-display text-[22px] font-bold tracking-tight text-ink"
              >
                <Link
                  to={`/talent/candidate/${c.id}?vacancy=${vacancyId}`}
                  className="hover:underline"
                >
                  {view.anonymous ? `Специалист «${view.name}»` : view.name}
                </Link>
              </h2>
              <p className="text-[14px] text-ink-muted">{view.headline}</p>
            </div>
          </div>
          <p className="mt-4 text-[17px] font-bold text-ink tabular">
            от {Math.round(c.talent.salaryMin / 1000)} тыс. ₸
          </p>
          <p className="text-[14px] text-ink-muted">
            {view.city}
            {c.relocationReady ? ", готов к переезду" : ""} · выход{" "}
            {c.talent.startWhen}
          </p>
          <div className="mt-5 rounded-[20px] bg-surface-muted p-4">
            <p className="text-[15px] font-bold text-ink tabular">
              Подтверждено {req.confirmed} из {req.total} требований
            </p>
            <ul className="mt-2.5 flex flex-wrap gap-1.5">
              {req.rows
                .filter((r) => r.level === "confirmed")
                .map((r) => (
                  <li
                    key={r.skillId}
                    className="rounded-full bg-accent px-2.5 py-1 text-[12.5px] font-semibold text-accent-ink"
                  >
                    {r.name}
                  </li>
                ))}
              {req.practice > 0 && (
                <li className="rounded-full bg-surface px-2.5 py-1 text-[12.5px] font-semibold text-ink-muted">
                  + практика по {req.practice}
                </li>
              )}
            </ul>
          </div>
          {cond.misses.length > 0 && (
            <p className="mt-3 text-[13.5px] text-warning">
              Уточнить:{" "}
              {cond.misses.map((m) => lower(m.label)).join("; ")}
            </p>
          )}
        </div>
      </article>
      <RoundActions
        onSkip={onSkip}
        onSave={onSave}
        onInterest={onInterest}
        saveLabel="В подборку"
        interestLabel={
          card.state === "incoming" ? "Ответить интересом" : "Проявить интерес"
        }
      />
    </div>
  );
}

/** The mutual-interest moment: two marks meet over the place's photo. Clear, warm, and honest about what it does not mean. */
export function MatchDialog({
  open,
  onOpenChange,
  title,
  subtitle,
  anonymous,
  appId,
  photo,
  employer,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  title: string;
  subtitle: string;
  anonymous: boolean;
  appId: string;
  /** The vacancy photo, shown blurred behind the moment. */
  photo?: string;
  /** Shown as the second mark (candidate side). */
  employer?: Employer;
}) {
  return (
    <D.Root open={open} onOpenChange={onOpenChange}>
      <D.Portal>
        <D.Overlay className="fixed inset-0 z-50 bg-overlay backdrop-blur-sm data-[state=open]:animate-in" />
        <D.Content className="fixed left-1/2 top-1/2 z-50 w-[calc(100vw-24px)] max-w-[420px] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-[32px] bg-surface shadow-pop focus:outline-none anim-pop-in">
          <div className="relative h-[220px] overflow-hidden bg-video-bg">
            {photo && <img src={photo} alt="" className="absolute inset-0 size-full scale-110 object-cover opacity-80 blur-[18px]" />}
            <div className="absolute inset-0 bg-gradient-to-b from-transparent to-surface" aria-hidden />
            <div className="relative flex h-full items-center justify-center gap-0 pt-4">
              <Orb size={96} className="anim-orb-left -mr-3" />
              {employer ? (
                <span className="anim-orb-right">
                  <EmployerMark employer={employer} className="size-[96px] rounded-full text-[28px] ring-4 ring-surface" />
                </span>
              ) : (
                <span className="anim-orb-right grid size-[96px] place-items-center rounded-full bg-accent text-accent-ink ring-4 ring-surface">
                  <Heart className="size-10" weight="fill" aria-hidden />
                </span>
              )}
            </div>
          </div>
          <div className="flex flex-col items-center px-6 pb-6 text-center">
            <D.Title className="font-display text-[26px] font-bold tracking-tight text-ink">Взаимный интерес</D.Title>
            <D.Description className="mt-1 text-[15px] font-semibold text-ink">{title}</D.Description>
            <p className="text-[14px] text-ink-subtle">{subtitle}</p>
            <p className="mt-3 max-w-[38ch] text-[13px] text-ink-subtle">
              {anonymous ? "Личность пока не раскрыта: кандидат сам решит, когда открыть профиль. " : ""}
              Это начало разговора, а не приглашение на работу.
            </p>
            <div className="mt-5 flex w-full flex-col gap-2">
              <ButtonLink to={`/talent/chat/${appId}`} icon={MessageCircle} size="lg">
                Перейти в чат
              </ButtonLink>
              <Button variant="ghost" size="lg" onClick={() => onOpenChange(false)}>
                Продолжить просмотр
              </Button>
            </div>
          </div>
          <D.Close aria-label="Закрыть" className="glass absolute right-3 top-3 grid size-9 place-items-center rounded-full text-ink">
            <X className="size-4" />
          </D.Close>
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}

export function TabCount({
  n,
  tone = "neutral",
}: {
  n: number;
  tone?: "neutral" | "alert";
}) {
  if (!n) return null;
  return (
    <span
      className={cx(
        "ml-1.5 inline-grid min-w-5 place-items-center rounded-full px-1.5 text-[11.5px] font-bold leading-5",
        tone === "alert"
          ? "bg-brass text-white"
          : "bg-surface-muted text-ink-muted",
      )}
    >
      {n}
    </span>
  );
}

export const tabCls =
  "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-4 text-[14px] font-semibold text-ink-muted transition-colors hover:text-ink data-[state=active]:bg-brand-900 data-[state=active]:text-on-brand";
