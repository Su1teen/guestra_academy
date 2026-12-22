import { useMemo, useState } from "react";
import { Link } from "react-router";
import { profById, type ProfId } from "@/data/discovery";
import { draftLetter, jobMatches, profOfVacancy, type JobMatch, type ReasonKind } from "@/engine/jobMatch";
import { STRENGTH_LABEL } from "@/engine/discovery";
import { fmtSalary, type VacancyCard } from "@/engine/talent";
import type { SharedPortrait } from "@/domain/types";
import { portraitOf } from "@/engine/pipeline";
import { useApp } from "@/store/store";
import { useDiscovery } from "@/features/discover/discoveryStore";
import { usePath } from "@/features/path/pathStore";
import { useCv } from "@/features/cv/cvStore";
import { missingDocs } from "@/engine/documents";
import { useDocs } from "@/features/documents/docsStore";
import { LockBadge, LockDialog, useMissing } from "@/features/documents/DocsGate";
import { CvCard } from "@/features/cv/CvCard";
import { Readiness, useNextStudy, usePrep } from "./prep";
import { Modal } from "@/ui/dialog";
import { Button, ButtonLink, EmptyState, cx } from "@/ui/primitives";
import { Bookmark, BookmarkCheck, CircleAlert, Compass, FileText, GraduationCap, Heart, Lock, MapPin, TrendUp, type AppIcon } from "@/ui/icons";

const ICON: Record<ReasonKind, AppIcon> = { interest: Heart, cv: FileText, place: MapPin, growth: TrendUp, study: GraduationCap, behaviour: Compass };
const PAGE = 8;

/** «Мэтчи»: вакансии, которые подходят по направлениям, резюме, городу и росту, — с причинами и откликом. */
export function MatchFeed({ cards, onAct, onApply }: { cards: VacancyCard[]; onAct: (c: VacancyCard, a: "saved" | "skipped") => void; onApply: (c: VacancyCard) => void }) {
  const d = useDiscovery();
  const cv = useCv((s) => s.cv);
  const paths = usePath((s) => s.active);
  const undo = useApp((s) => s.talentAct);
  const study = useNextStudy();
  const [only, setOnly] = useState<ProfId | null>(null);
  const [count, setCount] = useState(PAGE);
  const all = useMemo(() => jobMatches(cards, { d, cv, paths }), [cards, d, cv, paths]);
  const good = all.filter((m) => m.strength !== "look");
  const shown = only ? all.filter((m) => m.prof === only) : good;

  if (!d.done.spark)
    return <EmptyState icon={Compass} title="Сначала познакомимся" text="Четыре коротких раздела — и здесь появятся вакансии под тебя." action={<ButtonLink to="/discover/spark">Начать</ButtonLink>} />;

  const chip = (on: boolean) => cx("inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-4 text-[14px] font-semibold transition-colors", on ? "bg-brand-900 text-on-brand" : "bg-surface-muted text-ink-muted hover:text-ink");
  return (
    <div className="max-w-[1100px]">
      <Readiness className="mb-5" />
      {d.directions.length > 0 ? (
        <div role="group" aria-label="Направления" className="no-scrollbar mb-4 flex gap-2 overflow-x-auto">
          <button type="button" aria-pressed={!only} className={chip(!only)} onClick={() => setOnly(null)}>Все <span className="tabular-nums opacity-70">{good.length}</span></button>
          {d.directions.map((id) => (
            <button key={id} type="button" aria-pressed={only === id} className={chip(only === id)} onClick={() => setOnly(id)}>{profById[id].title}</button>
          ))}
        </div>
      ) : (
        <p className="mb-4 text-[14px] text-ink-muted">
          Пока по ответам. <Link to="/discover/directions" className="font-semibold text-ink underline underline-offset-4">Выбери направления</Link> — станет точнее.
        </p>
      )}
      {shown.length === 0 ? (
        <EmptyState title="Здесь пока пусто" text={only ? "По этому направлению сейчас нет новых вакансий." : "Точных мэтчей нет. Измени направления или город — или посмотри все вакансии."} action={<ButtonLink to="/talent?tab=all" variant="secondary">Все вакансии</ButtonLink>} />
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:gap-4" aria-label="Мэтчи">
          {shown.slice(0, count).map((m, i) => (
            <MatchCard key={m.card.vacancy.id} m={m} lead={i === 0} study={study(m.card)} onApply={() => onApply(m.card)} onSave={() => (m.card.state === "saved" ? undo("candidate", m.card.vacancy.id, "cand-learner", "undo") : onAct(m.card, "saved"))} onSkip={() => onAct(m.card, "skipped")} />
          ))}
        </ul>
      )}
      {shown.length > count && <Button variant="secondary" size="lg" className="mt-4 w-full" onClick={() => setCount(count + PAGE)}>Показать ещё</Button>}
      {shown.length > 0 && <p className="mt-4 text-[13px] text-ink-subtle">Порядок решают твои направления, ответы, резюме и город. Компании этого не видят.</p>}
    </div>
  );
}

/** Фото, работа, деньги и одна причина. Первая карточка — крупная: на ней видны все причины. */
function MatchCard({ m, lead, study, onApply, onSave, onSkip }: { m: JobMatch; lead: boolean; study: { title: string; meta: string; to: string } | null; onApply: () => void; onSave: () => void; onSkip: () => void }) {
  const { vacancy: v, employer: e, state } = m.card;
  const locked = useMissing(v).length > 0;
  const reasons = m.reasons.slice(0, lead ? 3 : 1);
  return (
    <li className={cx("anim-rise flex flex-col overflow-hidden rounded-[28px] bg-surface shadow-card", lead && "sm:col-span-2 lg:grid lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]")}>
      <div className={cx("group relative", lead && "lg:min-h-[400px]")}>
        <Link to={`/talent/vacancy/${v.id}`} state={{ fromSearch: "/talent?tab=match" }} tabIndex={-1} aria-hidden className={cx("block h-full overflow-hidden bg-video-bg", lead && "lg:absolute lg:inset-0")}>
          <img src={v.photo} alt="" className={cx("w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]", lead ? "h-[230px] sm:h-[300px] lg:h-full" : "h-[172px]")} />
        </Link>
        <span className={cx("pointer-events-none absolute top-3 left-3 rounded-full px-3 py-1.5 text-[13.5px] font-bold", m.strength === "very" ? "bg-accent text-accent-ink" : "glass text-ink")}>{STRENGTH_LABEL[m.strength]}</span>
        <button type="button" onClick={onSave} aria-pressed={state === "saved"} aria-label={state === "saved" ? "Убрать из сохранённых" : "Сохранить"} className="glass absolute top-2.5 right-2.5 grid size-11 place-items-center rounded-full text-ink transition-transform active:scale-90">
          {state === "saved" ? <BookmarkCheck className="anim-pop size-5" weight="fill" /> : <Bookmark className="size-5" />}
        </button>
      </div>
      <div className={cx("flex min-w-0 flex-1 flex-col p-4 sm:p-5", lead && "lg:justify-center lg:p-7")}>
        <Link to={`/talent/vacancy/${v.id}`} state={{ fromSearch: "/talent?tab=match" }} className="group">
          <span className={cx("block font-display leading-[1.12] font-bold tracking-tight group-hover:underline", lead ? "text-[26px] sm:text-[32px]" : "text-[21px]")}>{v.title}</span>
          <span className="mt-1.5 block text-[15px] text-ink-muted">{e.name}, {v.city}</span>
          <span className="mt-1 block text-[16px] font-bold tabular-nums">{fmtSalary(v)} <span className="font-medium text-ink-muted">· {v.schedule === "flexible" ? "гибкий график" : v.schedule}</span></span>
          <LockBadge v={v} className="mt-1.5 text-ink-muted" />
        </Link>
        <ul className="mt-3.5 flex flex-col gap-2" aria-label="Почему подходит">
          {reasons.map((r) => {
            const I = ICON[r.kind];
            return <li key={r.text} className="flex gap-2.5 text-[15px] leading-snug"><I className="mt-0.5 size-4.5 shrink-0 text-ink-subtle" aria-hidden /> {r.text}</li>;
          })}
          {lead && m.gaps[0] && <li className="flex gap-2.5 text-[15px] leading-snug text-ink-muted"><CircleAlert className="mt-0.5 size-4.5 shrink-0" aria-hidden /> {m.gaps[0]}</li>}
        </ul>
        {lead && study && (
          <Link to={study.to} className="mt-4 flex items-center gap-3 rounded-[20px] bg-accent-soft p-3.5 text-[15px] leading-snug transition-transform active:scale-[0.985]">
            <GraduationCap className="size-5 shrink-0" aria-hidden />
            <span className="min-w-0 flex-1"><span className="block text-ink-muted">Усилит отклик</span><b>{study.title}</b></span>
            {study.meta && <span className="shrink-0 text-[14px] text-ink-muted">{study.meta}</span>}
          </Link>
        )}
        <div className={cx("flex items-center gap-2", lead ? "mt-5" : "mt-auto pt-4")}>
          <Button className="h-12 flex-1" icon={locked ? Lock : undefined} onClick={onApply}>{locked ? "Открыть отклик" : "Откликнуться"}</Button>
          <button type="button" onClick={onSkip} className="h-12 rounded-full px-4 text-[15px] font-semibold text-ink-muted hover:bg-surface-muted hover:text-ink">Не моё</button>
        </div>
      </div>
    </li>
  );
}

/** Отклик: резюме, короткое письмо (Coach набросал, человек правит) и выбор — с именем или без. */
function ApplyDialog({ card, onClose, onSend }: { card: VacancyCard; onClose: () => void; onSend: (note: string, named: boolean, portrait?: SharedPortrait, prep?: string[]) => void }) {
  const cv = useCv((s) => s.cv);
  const always = useApp((s) => s.profile.talent.visibility === "named");
  const v = card.vacancy;
  const [named, setNamed] = useState(!!cv || always);
  const draft = (n: boolean) => draftLetter({ title: v.title, company: card.employer.name }, cv, profOfVacancy(v), n);
  const [own, setOwn] = useState<string | null>(null);
  const note = own ?? draft(named);
  const d = useDiscovery();
  const portrait = portraitOf(d, new Date().toISOString());
  // Портрет уходит только с явного согласия на этот отклик.
  const [share, setShare] = useState(false);
  const { facts } = usePrep();
  const [withPrep, setWithPrep] = useState(true);
  return (
    <Modal open onOpenChange={(o) => !o && onClose()} title="Отклик" description={`${v.title} · ${card.employer.name}`}>
      <div className="flex flex-col gap-4">
        <CvCard className="bg-surface-muted shadow-none" />
        {!always && (
          <div role="group" aria-label="Что увидит компания" className="grid gap-2 sm:grid-cols-2">
            {([[true, "Имя и резюме", "Компания сможет связаться сразу"], [false, "Без имени", "Откроешь профиль, когда ответят"]] as const).map(([val, t, sub]) => (
              <button key={t} type="button" aria-pressed={named === val} disabled={val && !cv} onClick={() => setNamed(val)} className={cx("rounded-[18px] p-3.5 text-left disabled:opacity-45", named === val ? "bg-brand-900 text-on-brand" : "bg-surface-muted")}>
                <span className="block text-[15px] font-semibold">{t}</span>
                <span className="block text-[13px] opacity-75">{val && !cv ? "Сначала добавь резюме" : sub}</span>
              </button>
            ))}
          </div>
        )}
        <label className="flex flex-col gap-1.5 text-[13px] font-semibold text-ink-muted">
          Пара слов от тебя
          <textarea value={note} onChange={(e) => setOwn(e.target.value.slice(0, 600))} rows={5} className="w-full rounded-[16px] border border-line-strong bg-surface px-3.5 py-3 text-[15px] font-normal text-ink outline-none focus-visible:ring-3 focus-visible:ring-accent" />
        </label>
        {facts.length > 0 && (
          <label className="flex cursor-pointer items-start gap-3 rounded-[18px] bg-accent-soft p-4">
            <input type="checkbox" checked={withPrep} onChange={(e) => setWithPrep(e.target.checked)} className="mt-0.5 size-5 accent-[var(--color-brand-900)]" />
            <span>
              <span className="block text-[15px] font-semibold">Приложить подготовку в Guestra</span>
              <span className="block text-[13.5px] leading-snug text-ink-muted">{facts.join(". ")}.</span>
            </span>
          </label>
        )}
        {portrait && (
          <label className="flex cursor-pointer items-start gap-3 rounded-[18px] bg-surface-muted p-4">
            <input type="checkbox" checked={share} onChange={(e) => setShare(e.target.checked)} className="mt-0.5 size-5 accent-[var(--color-brand-900)]" />
            <span>
              <span className="block text-[15px] font-semibold">Приложить портрет</span>
              <span className="block text-[13.5px] leading-snug text-ink-muted">{[...portrait.types, ...portrait.values, ...portrait.strengths].join(", ")}. Увидит только эта компания.</span>
            </span>
          </label>
        )}
        <Button size="lg" onClick={() => onSend(note.trim(), named, share && portrait ? portrait : undefined, withPrep ? facts : undefined)}>Отправить отклик</Button>
      </div>
    </Modal>
  );
}

/** Отклик ушёл: что будет дальше и чем заняться, пока компания думает. */
function SentDialog({ card, onClose }: { card: VacancyCard; onClose: () => void }) {
  const act = useApp((s) => s.talentAct);
  const { interview } = usePrep();
  const v = card.vacancy;
  const steps = ["Отправлен", "Просмотрен", "Интервью", "Предложение"];
  return (
    <Modal open onOpenChange={(o) => !o && onClose()} title="Отклик отправлен" description={`${v.title} · ${card.employer.name}`}>
      <div className="flex flex-col gap-5">
        <ol aria-label="Путь отклика" className="grid grid-cols-4 gap-1.5">
          {steps.map((x, i) => (
            <li key={x}>
              <span className="block h-2 overflow-hidden rounded-full bg-line-strong">{i === 0 && <span className="anim-fill block h-full rounded-full bg-accent" />}</span>
              <span className={cx("mt-1.5 text-[13px] leading-tight", i ? "sr-only text-ink-muted sm:not-sr-only sm:mt-1.5 sm:block" : "block font-bold")}>{x}</span>
            </li>
          ))}
        </ol>
        <p className="text-[16px] leading-[1.5]">Ответ придёт в «Отклики». {interview ? "Репетиция интервью у тебя уже есть, перечитай ответы перед встречей." : "Пока компания думает, отрепетируй три вопроса: так первое интервью пройдёт спокойнее."}</p>
        <div className="flex flex-col gap-2">
          <ButtonLink size="lg" to={`/talent/rehearse?vacancy=${v.id}`}>{interview ? "Открыть репетицию" : "Отрепетировать интервью"}</ButtonLink>
          <Button size="lg" variant="ghost" onClick={() => { act("candidate", v.id, "cand-learner", "undo"); onClose(); }}>Отозвать отклик</Button>
        </div>
      </div>
    </Modal>
  );
}

/** Один отклик на всю биржу: из мэтчей, поиска и карточки вакансии. */
export function useApply(onSent: (c: VacancyCard, r: { appId: string; matched: boolean }) => void) {
  const applyTo = useApp((s) => s.applyWithCv);
  const [card, setCard] = useState<VacancyCard | null>(null);
  // Закрытая вакансия сначала просит доступ к справкам, и только потом открывает отклик.
  const [passed, setPassed] = useState(false);
  const [sent, setSent] = useState<VacancyCard | null>(null);
  const open = (c: VacancyCard) => {
    setPassed(!missingDocs(c.vacancy, useDocs.getState().granted).length);
    setCard(c);
  };
  const dialog = sent ? <SentDialog card={sent} onClose={() => setSent(null)} /> : card && (!passed ? (
    <LockDialog key={card.vacancy.id} vacancy={card.vacancy} company={card.employer.name} onClose={() => setCard(null)} onGranted={() => setPassed(true)} />
  ) : (
    <ApplyDialog
      key={card.vacancy.id}
      card={card}
      onClose={() => setCard(null)}
      onSend={(note, named, portrait, prep) => {
        const r = applyTo(card.vacancy.id, note, named, portrait, card.vacancy.requires, prep);
        if (!r.matched) setSent(card);
        setCard(null);
        onSent(card, r);
      }}
    />
  ));
  return { open, dialog };
}
