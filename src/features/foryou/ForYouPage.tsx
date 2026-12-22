import { missingDocs } from "@/engine/documents";
import { useDocs } from "@/features/documents/docsStore";
import { useApply } from "@/features/talent/MatchFeed";
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router";
import {
  Bookmark,
  Cards,
  Check,
  CircleAlert,
  Heart,
  RotateCcw,
  SquaresFour,
  Undo2,
  X,
} from "@/ui/icons";
import { useApp } from "@/store/store";
import { LEARNER_ID } from "@/data/org";
import { activeAssignments, assignmentState } from "@/engine/derive";
import { candidateQueue, fmtSalary, EMPLOYMENT_LABEL, type VacancyCard } from "@/engine/talent";
import type { Vacancy } from "@/domain/types";
import { Button, ButtonLink, cx } from "@/ui/primitives";
import { activityInfo } from "../common";
import { LockBadge } from "../documents/DocsGate";
import { EmployerMark, MatchDialog, useDesktop, useSelf, useSwipe, vacancyPhotos } from "../talent/ui";
import { Gallery } from "@/ui/Gallery";
import { WaterOrb } from "@/ui/WaterOrb";
import { PathCard } from "@/features/path/PathCard";
import { DiscoverCard } from "@/features/discover/DiscoverCard";
import { TodayCard, WeekCard, WelcomeBack } from "@/features/rhythm/ForYouRhythm";
import { DeedsOffer, DuoCard, RecapBanner } from "@/features/recap/ForYouSocial";

/*
 * «Для тебя» — the student's home (docs/redesign/PLAN.md §4.1).
 * One vacancy at a time, photo first; or a grid of square cards for quick navigation.
 * Business rules stay in the engine: talentAct, candidateQueue, conditionsFit. Save/skip stay private.
 */

type Mode = "all" | Vacancy["employment"];
const MODES: { v: Mode; label: string }[] = [
  { v: "all", label: "Все" },
  { v: "internship", label: "Стажировка" },
  { v: "seasonal", label: "Сезон" },
  { v: "full", label: "Работа" },
];
type View = "deck" | "grid";
type Toast = { text: string; undo?: () => void } | null;

const VIEW_KEY = "guestra-foryou-view";

/** The engine words conditions for every screen («вы»); on the student's home we speak «ты». Wording only, same facts. */
const ty = (label: string) =>
  label
    .replace("вы готовы обсуждать", "готовность обсуждать")
    .replace("не из ваших", "не из твоих")
    .replace("в ваших городах", "в твоих городах")
    .replace("не ваш город", "не твой город");

export function ForYouPage() {
  const s = useApp();
  const act = useApp((x) => x.talentAct);
  const self = useSelf();
  const [mode, setMode] = useState<Mode>("all");
  const [view, setViewState] = useState<View>(() => (localStorage.getItem(VIEW_KEY) === "grid" ? "grid" : "deck"));
  const setView = (v: View) => {
    setViewState(v);
    try {
      localStorage.setItem(VIEW_KEY, v);
    } catch {
      /* ignore */
    }
  };
  const [leaving, setLeaving] = useState<"left" | "right" | null>(null);
  const [toast, setToast] = useState<Toast>(null);
  const [match, setMatch] = useState<{ appId: string; title: string; sub: string; photo: string; card: VacancyCard } | null>(null);

  const all = useMemo(() => candidateQueue(s.vacancies, self, s.applications), [s.vacancies, s.applications, self]);
  const apply = useApply((c, r) => (r.matched ? setMatch({ appId: r.appId, title: `${c.employer.name} и ты`, sub: `${c.vacancy.title} · ${c.vacancy.place}`, photo: c.vacancy.photo, card: c }) : setToast({ text: `Отклик ушёл в ${c.employer.name}. Чат откроется, когда ответят.` })));
  const queue = mode === "all" ? all : all.filter((c) => c.vacancy.employment === mode);
  const top = queue[0];
  const skipped = useMemo(
    () => s.applications.filter((a) => a.candidateId === self.id && a.candidateAction === "skipped"),
    [s.applications, self.id],
  );

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(t);
  }, [toast]);

  const doAct = (c: VacancyCard, action: "interested" | "saved" | "skipped") => {
    const r = act("candidate", c.vacancy.id, self.id, action);
    if (r.matched) {
      setMatch({ appId: r.appId, title: `${c.employer.name} и ты`, sub: `${c.vacancy.title} · ${c.vacancy.place}`, photo: c.vacancy.photo, card: c });
      setToast(null);
      return;
    }
    setToast({
      text:
        action === "interested"
          ? `Отклик ушёл в ${c.employer.name}. Чат откроется, когда ответят.`
          : action === "saved"
            ? "Сохранено. Компания об этом не узнает."
            : "Пропущено.",
      undo: () => {
        act("candidate", c.vacancy.id, self.id, "undo");
        setToast(null);
      },
    });
  };

  /** Fly the card away, then commit the action. Reduced motion commits at once. */
  const fly = (dir: "left" | "right" | "save") => {
    if (!top || leaving) return;
    const action = dir === "left" ? "skipped" : dir === "right" ? "interested" : "saved";
    // Закрытая вакансия: карточка остаётся, пока человек не решит про справки.
    if (action === "interested" && missingDocs(top.vacancy, useDocs.getState().granted).length) return apply.open(top);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return doAct(top, action);
    setLeaving(dir === "left" ? "left" : "right");
    setTimeout(() => {
      setLeaving(null);
      doAct(top, action);
    }, 340);
  };

  useEffect(() => {
    if (view !== "deck") return;
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (!el?.closest("[data-vacancy-deck]") || el.isContentEditable || /INPUT|TEXTAREA|SELECT/.test(el.tagName)) return;
      if (document.querySelector('[role="dialog"]')) return;
      if (e.key === "ArrowLeft") fly("left");
      if (e.key === "ArrowRight") fly("right");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const notLooking = self.availability === "not_looking";

  return (
    <div className="relative">
      {apply.dialog}
      <div className="relative">
        <section className="mx-auto mb-8 max-w-[820px]" aria-labelledby="today-heading">
          <h1 id="today-heading" className="mb-4 font-display text-[30px] font-bold tracking-tight text-ink">Для тебя</h1>
          <RecapBanner />
          <div className="grid gap-3 md:grid-cols-2 md:items-stretch [&>*]:min-w-0 [&>*]:!mb-0">
            <PathCard />
            <TodayCard />
            <DiscoverCard />
          </div>
          <ContinueLearning className="mt-3" />
          <WelcomeBack />
          <WeekCard />
          <DeedsOffer />
          <details className="mt-3 rounded-[22px] bg-surface px-4 py-3 shadow-card">
            <summary className="cursor-pointer text-[14px] font-semibold text-ink">Мой ритм и друзья</summary>
            <div className="mt-3">
              <DuoCard />
              <div className="flex flex-wrap gap-x-5 gap-y-1">
                <Link to="/progress" className="inline-flex py-2 text-[14px] font-semibold text-brand-900 hover:underline">Весь прогресс →</Link>
                <Link to="/friends" className="inline-flex py-2 text-[14px] font-semibold text-brand-900 hover:underline">Друзья →</Link>
              </div>
            </div>
          </details>
        </section>
        <section aria-labelledby="opportunities-heading" className="mx-auto mb-3 flex max-w-[820px] flex-wrap items-end justify-between gap-2">
          <div>
            <h2 id="opportunities-heading" className="font-display text-[23px] font-bold tracking-tight text-ink">Возможности</h2>
            <p className="text-[13px] text-ink-muted">Работа и стажировки по твоим условиям</p>
          </div>
          <Link to="/talent" className="py-2 text-[13.5px] font-semibold text-brand-900 hover:underline">Все вакансии →</Link>
        </section>
        <header className="mx-auto mb-3 flex max-w-[820px] items-center gap-2 lg:mb-5">
          <div role="radiogroup" aria-label="Что показывать" className="no-scrollbar -mx-1 flex min-w-0 flex-1 gap-1.5 overflow-x-auto px-1 py-0.5">
            {MODES.map((m) => (
              <button
                key={m.v}
                type="button"
                role="radio"
                aria-checked={mode === m.v}
                onClick={() => setMode(m.v)}
                className={cx(
                  "h-9 shrink-0 rounded-full px-4 text-[14px] font-semibold transition-colors",
                  mode === m.v ? "bg-brand-900 text-on-brand" : "bg-surface-muted text-ink-muted hover:text-ink",
                )}
              >
                {m.label}
              </button>
            ))}
          </div>
          <div role="radiogroup" aria-label="Вид" className="flex shrink-0 rounded-full bg-surface-muted p-1">
            {(
              [
                { v: "deck", label: "Колода", icon: Cards },
                { v: "grid", label: "Сеткой", icon: SquaresFour },
              ] as const
            ).map((o) => (
              <button
                key={o.v}
                type="button"
                role="radio"
                aria-checked={view === o.v}
                aria-label={o.label}
                title={o.label}
                onClick={() => setView(o.v)}
                className={cx("grid size-8 place-items-center rounded-full transition-colors", view === o.v ? "bg-surface text-ink shadow-card" : "text-ink-subtle hover:text-ink")}
              >
                <o.icon className="size-[18px]" weight={view === o.v ? "fill" : "regular"} aria-hidden />
              </button>
            ))}
          </div>
        </header>

        {notLooking ? (
          <Quiet
            title="Ты не в поиске"
            text="Компании не видят профиль, подбор выключен. Учёба работает как обычно."
            action={<ButtonLink to="/skills/visibility">Включить поиск</ButtonLink>}
          />
        ) : view === "grid" ? (
          <Grid cards={queue} />
        ) : (
          <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:mx-auto lg:max-w-[480px] xl:max-w-none xl:grid-cols-[minmax(0,480px)_300px] xl:justify-center xl:gap-10">
            <div className="min-w-0">
              {top ? (
                <Deck key={top.vacancy.id} card={top} next={queue[1]} leaving={leaving} onFly={fly} />
              ) : (
                <Quiet
                  title={mode === "all" ? "Новых вакансий пока нет" : "В этом разделе пока пусто"}
                  text="Покажем новую, как только появится."
                  action={
                    <div className="flex flex-wrap justify-center gap-2">
                      {mode !== "all" && <Button onClick={() => setMode("all")}>Показать все</Button>}
                      {mode === "all" && skipped.length > 0 && (
                        <Button
                          variant="secondary"
                          icon={RotateCcw}
                          onClick={() => skipped.forEach((a) => act("candidate", a.vacancyId, self.id, "undo"))}
                        >
                          Вернуть пропущенные · {skipped.length}
                        </Button>
                      )}
                      <ButtonLink to="/talent" variant={mode === "all" ? "primary" : "secondary"}>
                        Все вакансии
                      </ButtonLink>
                    </div>
                  }
                />
              )}
            </div>
            <SidePanel queue={queue} />
          </div>
        )}


      </div>

      {toast && (
        <div role="status" className="glass fixed inset-x-3 bottom-[96px] z-40 mx-auto flex max-w-[460px] items-center gap-3 rounded-full py-2 pl-5 pr-2 text-[14px] text-ink anim-pop-in lg:bottom-auto lg:top-6 lg:left-[240px]">
          <span className="min-w-0 flex-1 truncate">{toast.text}</span>
          {toast.undo && (
            <button type="button" onClick={toast.undo} className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-surface-muted px-3.5 font-semibold text-ink">
              <Undo2 className="size-4" aria-hidden />
              Отменить
            </button>
          )}
          <button type="button" onClick={() => setToast(null)} aria-label="Закрыть" className="grid size-9 shrink-0 place-items-center rounded-full text-ink-subtle hover:text-ink">
            <X className="size-4" />
          </button>
        </div>
      )}

      {match && (
        <MatchDialog
          open
          onOpenChange={(o) => !o && setMatch(null)}
          appId={match.appId}
          title={match.title}
          subtitle={match.sub}
          photo={match.photo}
          employer={match.card.employer}
          anonymous={self.talent.visibility === "anonymous"}
        />
      )}
    </div>
  );
}

/* ---------- deck ---------- */
function Deck({
  card,
  next,
  leaving,
  onFly,
}: {
  card: VacancyCard;
  next?: VacancyCard;
  leaving: "left" | "right" | null;
  onFly: (d: "left" | "right" | "save") => void;
}) {
  const { vacancy: v, employer: e, cond } = card;
  const navigate = useNavigate();
  const desktop = useDesktop();
  const sw = useSwipe(
    () => onFly("left"),
    () => onFly("right"),
  );
  const fit = cond.misses.length === 0;
  const hint = sw.dx > 40 ? "right" : sw.dx < -40 ? "left" : null;
  const open = () => navigate(`/talent/vacancy/${v.id}`);
  const photos = vacancyPhotos(v, e);
  return (
    <div data-vacancy-deck tabIndex={0} aria-label="Карточка вакансии: стрелки для выбора">
      <div className="relative">
        {/* the next card peeks behind */}
        {next && (
          <div aria-hidden className="absolute inset-x-4 -bottom-2 top-3 overflow-hidden rounded-[32px] bg-surface-muted opacity-70 lg:inset-x-6 lg:-bottom-3">
            <img src={next.vacancy.photo} alt="" className="size-full object-cover opacity-50" />
          </div>
        )}
        <article
          aria-labelledby={`deck-${v.id}`}
          className={cx(
            "relative h-[calc(100dvh-268px)] min-h-[400px] touch-pan-y overflow-hidden rounded-[32px] bg-video-bg shadow-pop",
            "lg:h-[calc(100dvh-196px)] lg:max-h-[820px] lg:min-h-[540px]",
            leaving === "left" ? "anim-out-left" : leaving === "right" ? "anim-out-right" : "anim-card-in",
          )}
          style={{
            transform: sw.dx ? `translateX(${sw.dx}px) rotate(${sw.dx / 40}deg)` : undefined,
            transition: sw.dx ? "none" : "transform 220ms var(--ease-out)",
          }}
          {...sw.handlers}
        >
          {/* photo fills the whole card (Tinder-style); on the desktop it is a gallery with arrows. Tap opens the vacancy. */}
          <Gallery
            photos={desktop ? photos : photos.slice(0, 1)}
            onOpen={open}
            rounded="rounded-none"
            className="absolute inset-0"
          >
            <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/35 to-transparent" aria-hidden />
            <div className="absolute inset-x-3 top-3 flex items-start justify-between gap-2 lg:top-5 lg:inset-x-4">
              {card.state === "incoming" ? (
                <span className="glass inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-semibold text-ink">
                  <span className="size-2 rounded-full bg-accent" aria-hidden />
                  {e.name} уже заинтересованы в тебе
                </span>
              ) : (
                <span />
              )}
              {v.trains && <span className="glass shrink-0 rounded-full px-3 py-1.5 text-[12.5px] font-semibold text-ink">Обучают</span>}
            </div>
          </Gallery>

          {hint && (
            <span
              aria-hidden
              className={cx(
                "absolute top-1/3 z-[3] grid size-20 place-items-center rounded-full",
                hint === "right" ? "right-6 bg-accent text-accent-ink" : "left-6 bg-surface text-ink",
              )}
            >
              {hint === "right" ? <Heart className="size-9" weight="fill" /> : <X className="size-9" weight="bold" />}
            </span>
          )}

          {/* glass sheet over the photo */}
          <div className="glass absolute inset-x-2.5 bottom-2.5 z-[2] rounded-[26px] p-4 text-ink lg:inset-x-3 lg:bottom-3 lg:p-5">
            <Link to={`/talent/company/${e.id}`} className="inline-flex items-center gap-2 text-[13.5px] font-semibold text-ink-muted hover:text-ink">
              <EmployerMark employer={e} className="size-7 rounded-full text-[11px]" />
              {e.name}
            </Link>
            <h2 id={`deck-${v.id}`} className="mt-1.5 font-display text-[24px] font-bold leading-[1.12] tracking-tight lg:text-[28px]">
              <Link to={`/talent/vacancy/${v.id}`} className="hover:underline">
                {v.title}
              </Link>
            </h2>
            <p className="mt-1 text-[14px] text-ink-muted">
              <span className="font-semibold text-ink tabular">{fmtSalary(v)}</span> · {v.city} · {v.schedule} · {EMPLOYMENT_LABEL[v.employment].toLowerCase()}
            </p>
            <LockBadge v={v} className="mt-1.5" />
            <p className={cx("mt-2.5 inline-flex max-w-full items-center gap-1.5 text-[13px] font-semibold", fit ? "text-success" : "text-ink-muted")}>
              {fit ? <Check className="size-4 shrink-0" weight="bold" aria-hidden /> : <CircleAlert className="size-4 shrink-0 text-warning" aria-hidden />}
              <span className="truncate">
                {fit ? `Подходят твои условия: ${cond.met} из ${cond.total}` : desktop ? `Совпадает ${cond.met} из ${cond.total} условий` : cond.misses.map((m) => ty(m.label)).join("; ")}
              </span>
            </p>
            <ul className="mt-2.5 hidden flex-wrap gap-1.5 lg:flex" aria-label="Почему тебе">
              {cond.rows.slice(0, 4).map((r) => (
                <li
                  key={r.key}
                  className={cx(
                    "inline-flex min-w-0 max-w-full items-center gap-1.5 rounded-full px-2.5 py-1 text-[12.5px] font-medium",
                    r.status === "ok" ? "bg-accent-soft text-ink" : r.status === "discuss" ? "bg-warning-soft text-ink" : "bg-surface-muted text-ink-muted",
                  )}
                >
                  {r.status === "ok" ? <Check className="size-3.5 shrink-0 text-accent-text" weight="bold" aria-hidden /> : <CircleAlert className="size-3.5 shrink-0 text-warning" weight="bold" aria-hidden />}
                  <span className="truncate">{ty(r.label)}</span>
                </li>
              ))}
            </ul>
          </div>

        </article>
      </div>

      <div className="mt-4 flex items-center justify-center gap-4 lg:mt-5">
        <RoundBtn label="Пропустить" onClick={() => onFly("left")} className="size-14 bg-surface text-ink">
          <X className="size-6" weight="bold" />
        </RoundBtn>
        <RoundBtn label="Сохранить" onClick={() => onFly("save")} className="size-11 bg-surface text-ink-muted">
          <Bookmark className="size-5" />
        </RoundBtn>
        <RoundBtn label="Интересно" onClick={() => onFly("right")} className="size-16 bg-accent text-accent-ink">
          <Heart className="size-7" weight="fill" />
        </RoundBtn>
      </div>
      <p className="mt-2 hidden text-center text-[12px] text-ink-subtle lg:block">
        На карточке: <kbd className="font-sans">←</kbd> пропустить · <kbd className="font-sans">→</kbd> интересно
      </p>
    </div>
  );
}

function RoundBtn({ label, onClick, className, children }: { label: string; onClick: () => void; className: string; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={cx(
        "grid shrink-0 place-items-center rounded-full border border-line shadow-card transition-transform duration-200 hover:scale-[1.06] active:scale-[0.92]",
        className,
      )}
    >
      {children}
    </button>
  );
}

/* ---------- side panel (desktop) ---------- */
function SidePanel({ queue }: { queue: VacancyCard[] }) {
  const upcoming = queue.slice(1, 5);
  return (
    <aside aria-label="Подробнее" className="hidden min-w-0 flex-col gap-4 xl:flex">
      <Link to="/guide" className="group flex items-center gap-3 rounded-[24px] bg-surface p-3 pr-4 shadow-card transition-transform hover:-translate-y-0.5">
        <WaterOrb size={56} interactive={false} />
        <span className="min-w-0">
          <span className="block text-[14.5px] font-semibold text-ink">Не знаешь, что выбрать?</span>
          <span className="block text-[13px] text-ink-subtle">Coach подскажет</span>
        </span>
      </Link>

      {upcoming.length > 0 && (
        <section className="rounded-[24px] bg-surface p-4 shadow-card">
          <h2 className="px-1 text-[13px] font-semibold text-ink-subtle">Дальше</h2>
          <ul className="mt-2 flex flex-col gap-1">
            {upcoming.map((c) => (
              <li key={c.vacancy.id}>
                <Link to={`/talent/vacancy/${c.vacancy.id}`} className="group flex items-center gap-3 rounded-[16px] p-1.5 transition-colors hover:bg-surface-muted">
                  <span className="size-12 shrink-0 overflow-hidden rounded-[12px] bg-surface-muted">
                    <img src={c.vacancy.photo} alt="" className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.08]" />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-[14px] font-semibold text-ink">{c.vacancy.title}</span>
                    <span className="block truncate text-[12.5px] text-ink-subtle">
                      {c.employer.name} · <span className="tabular">{fmtSalary(c.vacancy)}</span>
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}


    </aside>
  );
}

/* ---------- grid of square cards ---------- */
function Grid({ cards }: { cards: VacancyCard[] }) {
  if (cards.length === 0)
    return <Quiet title="Пока пусто" text="Новые вакансии появятся здесь." action={<ButtonLink to="/talent">Все вакансии</ButtonLink>} />;
  return (
    <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 xl:grid-cols-4">
      {cards.map((c, i) => (
        <li key={c.vacancy.id} className="anim-card-in" style={{ animationDelay: `${Math.min(i, 8) * 35}ms` }}>
          <Link to={`/talent/vacancy/${c.vacancy.id}`} className="group relative block aspect-square overflow-hidden rounded-[22px] bg-video-bg">
            <img src={c.vacancy.photo} alt="" className="absolute inset-0 size-full object-cover transition-transform duration-500 group-hover:scale-[1.05]" />
            {c.state === "incoming" && <span className="absolute left-2 top-2 size-3 rounded-full bg-accent ring-2 ring-white" aria-label="Компания уже заинтересована" />}
            <span className="glass absolute inset-x-1.5 bottom-1.5 rounded-[16px] px-3 py-2 text-ink">
              <span className="block truncate text-[13.5px] font-semibold leading-tight sm:text-[14.5px]">{c.vacancy.title}</span>
              <span className="block truncate text-[12px] text-ink-muted">
                {c.employer.name} · <span className="tabular">{fmtSalary(c.vacancy)}</span>
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/* ---------- continue learning (one quiet row) ---------- */
function ContinueLearning({ className, compact }: { className?: string; compact?: boolean }) {
  const s = useApp();
  const open = activeAssignments(s, LEARNER_ID)
    .map((a) => assignmentState(s, a))
    .filter((a) => a.status !== "completed" || a.exam.status !== "passed")
    .sort((a, b) => a.assignment.dueDate.localeCompare(b.assignment.dueDate));
  const current = open.find((a) => a.next);
  if (!current?.next) return null;
  const next = activityInfo(current.next, s.lessons);
  const lesson = current.next.kind === "lesson" ? s.lessons.find((l) => l.id === current.next!.id) : undefined;
  const cover = lesson?.cover ?? current.program.cover;
  if (compact)
    return (
      <Link to={next.to} aria-label={`Продолжить учёбу: ${next.title}`} className={cx("group flex items-center gap-3 rounded-[24px] bg-surface p-3 shadow-card transition-transform hover:-translate-y-0.5", className)}>
        {cover && <img src={cover} alt="" className="size-12 shrink-0 rounded-[12px] object-cover" />}
        <span className="min-w-0 flex-1">
          <span className="block text-[12.5px] text-ink-subtle">Продолжить · шаг {current.done + 1} из {current.total}</span>
          <span className="block truncate text-[14px] font-semibold text-ink">{next.title}</span>
          <span className="mt-1.5 block h-1 overflow-hidden rounded-full bg-surface-muted" aria-hidden>
            <span className="block h-full rounded-full bg-accent" style={{ width: `${current.percent}%` }} />
          </span>
        </span>
      </Link>
    );
  return (
    <section aria-label="Учёба" className={cx("flex items-center gap-3 rounded-[22px] bg-surface p-2.5 pr-3 shadow-card", className)}>
      {cover && <img src={cover} alt="" className="size-14 shrink-0 rounded-[14px] object-cover" />}
      <div className="min-w-0 flex-1">
        <p className="truncate text-[12px] text-ink-subtle">
          Учёба · шаг {current.done + 1} из {current.total}
        </p>
        <p className="truncate text-[14.5px] font-semibold text-ink">{next.title}</p>
        <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-surface-muted" aria-hidden>
          <div className="h-full rounded-full bg-accent" style={{ width: `${current.percent}%` }} />
        </div>
      </div>
      <ButtonLink to={next.to} size="sm">
        Продолжить
      </ButtonLink>
    </section>
  );
}

function Quiet({ title, text, action }: { title: string; text: string; action?: React.ReactNode }) {
  return (
    <div className="flex min-h-[420px] flex-col items-center justify-center rounded-[32px] bg-surface px-6 py-12 text-center shadow-card">
      <p className="font-display text-[22px] font-bold tracking-tight text-ink">{title}</p>
      <p className="mt-1.5 max-w-[36ch] text-[14.5px] text-ink-muted">{text}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

