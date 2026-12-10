import { useMemo, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router";
import { Bookmark, Check, CircleAlert, Heart, MapPin, MessageCircle, Sparkles, X } from "lucide-react";
import { useApp } from "@/store/store";
import { talentSeed } from "@/data/talent";
import { learnerAsTalentCandidate } from "@/engine/rating";
import {
  EMPLOYMENT_LABEL,
  LINK_LABEL,
  PERK_LABEL,
  fmtSalary,
  reasonsFor,
  type CandidateCard,
  type LinkState,
  type Side,
  type VacancyCard,
} from "@/engine/talent";
import type { Employer, PerkKey, TalentCandidate } from "@/domain/types";
import { Button, ButtonLink, cx } from "@/ui/primitives";
import { Modal } from "@/ui/dialog";
import { EvidenceMark } from "../careers/CareersPage";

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

const TONES = ["bg-brass-soft text-brass-ink", "bg-emerald-50 text-emerald-700", "bg-brand-50 text-brand-900", "bg-violet-50 text-violet-700"];
const toneFor = (id: string) => TONES[[...id].reduce((t, c) => t + c.charCodeAt(0), 0) % TONES.length];

export function EmployerMark({ employer, className }: { employer: Employer; className?: string }) {
  const letters = employer.name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join("");
  return (
    <span aria-hidden className={cx("grid size-11 shrink-0 place-items-center rounded-[12px] text-[15px] font-extrabold", toneFor(employer.id), className)}>
      {letters}
    </span>
  );
}

export function PersonMark({ mark, anonymous, className }: { mark: string; anonymous: boolean; className?: string }) {
  return (
    <span
      aria-hidden
      className={cx(
        "grid size-12 shrink-0 place-items-center rounded-full text-[16px] font-extrabold",
        anonymous ? "bg-brass-soft text-brass-ink ring-1 ring-brass/25" : "bg-brand-50 text-brand-900",
        className,
      )}
    >
      {mark}
    </span>
  );
}

export function PerkList({ perks, highlight = [], max }: { perks: PerkKey[]; highlight?: PerkKey[]; max?: number }) {
  const list = max ? perks.slice(0, max) : perks;
  return (
    <ul className="flex flex-wrap gap-1.5">
      {list.map((p) => (
        <li
          key={p}
          className={cx(
            "rounded-full px-2.5 py-1 text-[12.5px] font-semibold",
            highlight.includes(p) ? "bg-emerald-50 text-emerald-700" : "bg-surface-muted text-ink-muted",
          )}
        >
          {PERK_LABEL[p]}
        </li>
      ))}
      {max && perks.length > max && <li className="px-1 py-1 text-[12.5px] text-ink-subtle">+{perks.length - max}</li>}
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

export function StateTag({ state, side, className }: { state: LinkState; side: Side; className?: string }) {
  if (state === "none") return null;
  return <span className={cx("inline-flex rounded-full px-2.5 py-0.5 text-[12px] font-bold", STATE_TONE[state], className)}>{LINK_LABEL[side][state]}</span>;
}

/** Pointer swipe on touch devices; every action is also a regular button. */
function useSwipe(onLeft: () => void, onRight: () => void) {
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

function DeckActions({ left, middle, right }: { left: ReactNode; middle: ReactNode; right: ReactNode }) {
  return <div className="grid grid-cols-[1fr_1fr_1.35fr] gap-2 border-t border-line p-4">{[left, middle, right]}</div>;
}

const deckBtn = "inline-flex h-12 items-center justify-center gap-2 rounded-[14px] text-[14.5px] font-bold transition-[background-color,transform] active:scale-[0.97]";

/** Expressive vacancy card for the candidate: place, pay, conditions and why it was suggested. */
export function VacancyDeckCard({
  card,
  onSkip,
  onSave,
  onInterest,
}: {
  card: VacancyCard;
  onSkip: () => void;
  onSave: () => void;
  onInterest: () => void;
}) {
  const { vacancy: v, employer: e, cond, req } = card;
  const reasons = reasonsFor(cond, req, v);
  const sw = useSwipe(onSkip, onInterest);
  return (
    <article
      aria-labelledby={`deck-${v.id}`}
      className="touch-pan-y overflow-hidden rounded-[24px] border border-line bg-surface shadow-card"
      style={{ transform: sw.dx ? `translateX(${sw.dx}px) rotate(${sw.dx / 40}deg)` : undefined, transition: sw.dx ? "none" : "transform 200ms ease-out" }}
      {...sw.handlers}
    >
      <div className="relative aspect-[16/8] bg-surface-muted">
        <img src={v.photo} alt="" className="size-full object-cover" draggable={false} />
        {card.state === "incoming" && (
          <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1 text-[12.5px] font-bold text-brass-ink shadow-card">
            <Sparkles className="size-3.5" aria-hidden />
            {e.name} уже заинтересованы в вас
          </span>
        )}
      </div>
      <div className="p-5 md:p-6">
        <div className="flex items-center gap-3">
          <EmployerMark employer={e} />
          <div className="min-w-0">
            <Link to={`/talent/company/${e.id}`} className="block truncate text-[14px] font-bold text-ink hover:underline">
              {e.name}
            </Link>
            <span className="flex items-center gap-1 text-[13px] text-ink-subtle">
              <MapPin className="size-3.5" aria-hidden />
              {v.place === e.name ? v.city : `${v.place} · ${v.city}`}
            </span>
          </div>
        </div>
        <h2 id={`deck-${v.id}`} className="mt-4 text-[24px] font-extrabold leading-tight tracking-tight text-ink md:text-[28px]">
          <Link to={`/talent/vacancy/${v.id}`} className="hover:underline">
            {v.title}
          </Link>
        </h2>
        <p className="mt-1.5 text-[17px] font-bold text-ink tabular">
          {fmtSalary(v)} <span className="text-[14px] font-semibold text-ink-subtle">· {v.shift} · {EMPLOYMENT_LABEL[v.employment].toLowerCase()}</span>
        </p>
        <div className="mt-4">
          <PerkList perks={v.perks} highlight={[...card.cond.bonus, ...cardMust(card)]} max={4} />
        </div>
        <ul className="mt-4 flex flex-col gap-1.5">
          {reasons.map((r) => (
            <li key={r.text} className="flex items-start gap-2 text-[14px] leading-snug">
              {r.tone === "good" ? (
                <Check className="mt-0.5 size-4 shrink-0 text-emerald-600" aria-hidden />
              ) : (
                <CircleAlert className="mt-0.5 size-4 shrink-0 text-brass" aria-hidden />
              )}
              <span className={r.tone === "good" ? "text-ink" : "text-ink-muted"}>{r.text}</span>
            </li>
          ))}
        </ul>
      </div>
      <DeckActions
        left={
          <button key="l" type="button" onClick={onSkip} className={cx(deckBtn, "bg-surface-muted text-ink-muted hover:bg-line")}>
            <X className="size-4.5" aria-hidden />
            Пропустить
          </button>
        }
        middle={
          <button key="m" type="button" onClick={onSave} className={cx(deckBtn, "border border-line-strong text-ink hover:bg-surface-sunken")}>
            <Bookmark className="size-4.5" aria-hidden />
            Сохранить
          </button>
        }
        right={
          <button key="r" type="button" onClick={onInterest} className={cx(deckBtn, "bg-brand-900 text-white hover:bg-brand-800")}>
            <Heart className="size-4.5" aria-hidden />
            Интересно
          </button>
        }
      />
    </article>
  );
}

const cardMust = (c: VacancyCard) => c.cond.rows.filter((r) => r.status === "ok" && r.key in PERK_LABEL).map((r) => r.key as PerkKey);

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
    <article
      aria-labelledby={`cand-${c.id}`}
      className="touch-pan-y overflow-hidden rounded-[24px] border border-line bg-surface shadow-card"
      style={{ transform: sw.dx ? `translateX(${sw.dx}px) rotate(${sw.dx / 40}deg)` : undefined, transition: sw.dx ? "none" : "transform 200ms ease-out" }}
      {...sw.handlers}
    >
      <div className="p-5 md:p-6">
        {card.state === "incoming" && (
          <p className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-brass-soft px-3 py-1 text-[12.5px] font-bold text-brass-ink">
            <Sparkles className="size-3.5" aria-hidden />
            Откликнулся на эту вакансию
          </p>
        )}
        <div className="flex items-center gap-3.5">
          <PersonMark mark={view.mark} anonymous={view.anonymous} className="size-14 text-[19px]" />
          <div className="min-w-0">
            <h2 id={`cand-${c.id}`} className="truncate text-[21px] font-extrabold tracking-tight text-ink">
              <Link to={`/talent/candidate/${c.id}?vacancy=${vacancyId}`} className="hover:underline">
                {view.anonymous ? `Специалист «${view.name}»` : view.name}
              </Link>
            </h2>
            <p className="text-[14px] text-ink-muted">{view.headline}</p>
          </div>
        </div>
        <p className="mt-3 text-[13.5px] text-ink-muted">
          {view.city}
          {c.relocationReady ? ", готов к переезду" : ""} · приступит {c.talent.startWhen} · ожидания от {Math.round(c.talent.salaryMin / 1000)} тыс. ₸
          {c.talent.salaryFlexible ? " (обсуждаемо)" : ""}
        </p>
        <ul className="mt-4 grid gap-x-5 gap-y-1.5 sm:grid-cols-2">
          {req.rows.map((r) => (
            <li key={r.skillId} className="flex items-center justify-between gap-2 border-b border-line/70 py-1 text-[13px]">
              <span className="min-w-0 truncate text-ink">{r.name}</span>
              <EvidenceMark level={r.level} compact />
            </li>
          ))}
        </ul>
        <p className="mt-3 text-[13.5px] font-semibold text-ink tabular">
          Подтверждено {req.confirmed} из {req.total}
          {req.practice ? `, практика по ${req.practice}` : ""} · {view.certificates.length} серт. ·{" "}
          {view.endorsements.length ? `${view.endorsements.length} рекоменд.${view.endorsements.every((e) => e.verified) ? " (проверенные авторы)" : ""}` : "рекомендаций пока нет"}
        </p>
        {cond.misses.length > 0 && <p className="mt-2 text-[13px] text-brass-ink">Уточнить: {cond.misses.map((m) => m.label.toLowerCase()).join("; ")}</p>}
      </div>
      <DeckActions
        left={
          <button key="l" type="button" onClick={onSkip} className={cx(deckBtn, "bg-surface-muted text-ink-muted hover:bg-line")}>
            <X className="size-4.5" aria-hidden />
            Пропустить
          </button>
        }
        middle={
          <button key="m" type="button" onClick={onSave} className={cx(deckBtn, "border border-line-strong text-ink hover:bg-surface-sunken")}>
            <Bookmark className="size-4.5" aria-hidden />В подборку
          </button>
        }
        right={
          <button key="r" type="button" onClick={onInterest} className={cx(deckBtn, "bg-brand-900 text-white hover:bg-brand-800")}>
            <Heart className="size-4.5" aria-hidden />
            {card.state === "incoming" ? "Ответить интересом" : "Проявить интерес"}
          </button>
        }
      />
    </article>
  );
}

/** The mutual-interest moment: clear, warm, and honest about what it does not mean. */
export function MatchDialog({
  open,
  onOpenChange,
  title,
  subtitle,
  anonymous,
  appId,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  title: string;
  subtitle: string;
  anonymous: boolean;
  appId: string;
}) {
  return (
    <Modal open={open} onOpenChange={onOpenChange} title="Взаимный интерес">
      <div className="flex flex-col items-center text-center">
        <span className="grid size-16 place-items-center rounded-full bg-emerald-50 text-emerald-700">
          <Heart className="size-7" aria-hidden />
        </span>
        <p className="mt-4 text-[20px] font-extrabold tracking-tight text-ink">{title}</p>
        <p className="mt-1 text-[14.5px] text-ink-muted">{subtitle}</p>
        <p className="mt-4 max-w-[42ch] text-[13.5px] text-ink-muted">
          {anonymous ? "Личность пока не раскрыта: кандидат сам решит, когда открыть профиль. " : ""}Это начало разговора, а не приглашение на работу.
        </p>
        <div className="mt-6 flex w-full flex-col gap-2 sm:flex-row sm:justify-center">
          <ButtonLink to={`/talent/chat/${appId}`} icon={MessageCircle} size="lg">
            Перейти в чат
          </ButtonLink>
          <Button variant="secondary" size="lg" onClick={() => onOpenChange(false)}>
            Продолжить просмотр
          </Button>
        </div>
      </div>
    </Modal>
  );
}

export function TabCount({ n, tone = "neutral" }: { n: number; tone?: "neutral" | "alert" }) {
  if (!n) return null;
  return (
    <span className={cx("ml-1.5 inline-grid min-w-5 place-items-center rounded-full px-1.5 text-[11.5px] font-bold leading-5", tone === "alert" ? "bg-brass text-white" : "bg-surface-muted text-ink-muted")}>
      {n}
    </span>
  );
}

export const tabCls =
  "relative inline-flex h-11 shrink-0 items-center px-1 text-[14.5px] font-semibold text-ink-muted transition-colors hover:text-ink data-[state=active]:text-ink after:absolute after:inset-x-0 after:-bottom-px after:h-[2.5px] after:rounded-full data-[state=active]:after:bg-brand-900";
