import { useMemo, useState } from "react";
import { Link } from "react-router";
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
import { usePrep } from "./prep";
import { Result } from "./VacancySearch";
import { Modal } from "@/ui/dialog";
import { Button, ButtonLink, EmptyState, cx } from "@/ui/primitives";
import { Bookmark, BookmarkCheck, CircleAlert, Compass, FileText, GraduationCap, Heart, Lock, MapPin, TrendUp, type AppIcon } from "@/ui/icons";

const ICON: Record<ReasonKind, AppIcon> = { interest: Heart, cv: FileText, place: MapPin, growth: TrendUp, study: GraduationCap, behaviour: Compass };
const PAGE = 6;

/** «Тебе подходит»: одна вакансия крупно, с причинами и двумя кнопками. Под ней — остальные простым списком. */
export function MatchFeed({ cards, onAct, onApply }: { cards: VacancyCard[]; onAct: (c: VacancyCard, a: "saved" | "skipped") => void; onApply: (c: VacancyCard) => void }) {
  const d = useDiscovery();
  const cv = useCv((s) => s.cv);
  const paths = usePath((s) => s.active);
  const undo = useApp((s) => s.talentAct);
  const [count, setCount] = useState(PAGE);
  const good = useMemo(() => jobMatches(cards, { d, cv, paths }).filter((m) => m.strength !== "look"), [cards, d, cv, paths]);

  if (!d.done.spark)
    return <EmptyState icon={Compass} title="Сначала познакомимся" text="Шесть вопросов, и здесь появятся вакансии под тебя." action={<ButtonLink to="/discover/spark">Начать</ButtonLink>} />;
  if (!good.length)
    return <EmptyState title="Подходящих пока нет" text="Посмотри все вакансии или выбери другие направления." action={<ButtonLink to="/talent?tab=all">Все вакансии</ButtonLink>} />;
  const [top, ...rest] = good;
  return (
    <>
      <TopMatch key={top.card.vacancy.id} m={top} onApply={() => onApply(top.card)} onSave={() => (top.card.state === "saved" ? undo("candidate", top.card.vacancy.id, "cand-learner", "undo") : onAct(top.card, "saved"))} onSkip={() => onAct(top.card, "skipped")} />
      {rest.length > 0 && (
        <section aria-labelledby="more-t" className="mt-10">
          <h2 id="more-t" className="mb-3 font-display text-[24px] font-bold tracking-tight">Ещё подходят</h2>
          <ul className="grid grid-cols-[minmax(0,1fr)] gap-2.5 lg:grid-cols-[repeat(2,minmax(0,1fr))]" aria-label="Ещё подходят">
            {rest.slice(0, count).map((m) => <Result key={m.card.vacancy.id} c={m.card} />)}
          </ul>
          {rest.length > count && <Button variant="secondary" size="lg" className="mt-4 w-full" onClick={() => setCount(count + PAGE)}>Показать ещё</Button>}
        </section>
      )}
    </>
  );
}

function TopMatch({ m, onApply, onSave, onSkip }: { m: JobMatch; onApply: () => void; onSave: () => void; onSkip: () => void }) {
  const { vacancy: v, employer: e, state } = m.card;
  const locked = useMissing(v).length > 0;
  const link = { to: `/talent/vacancy/${v.id}`, state: { fromSearch: "/talent?tab=match" } };
  return (
    <article aria-label={v.title} data-top-match className="anim-rise overflow-hidden rounded-[32px] bg-surface shadow-card lg:grid lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <div className="group relative lg:min-h-[440px]">
        <Link {...link} tabIndex={-1} aria-hidden className="block h-full overflow-hidden bg-video-bg lg:absolute lg:inset-0">
          <img src={v.photo} alt="" className="h-[210px] w-full object-cover transition-transform duration-700 group-hover:scale-[1.03] sm:h-[320px] lg:h-full" />
        </Link>
        <span className={cx("pointer-events-none absolute top-4 left-4 rounded-full px-4 py-2 text-[15px] font-bold", m.strength === "very" ? "bg-accent text-accent-ink" : "glass text-ink")}>{STRENGTH_LABEL[m.strength]}</span>
        <button type="button" onClick={onSave} aria-pressed={state === "saved"} aria-label={state === "saved" ? "Убрать из сохранённых" : "Сохранить"} className="glass absolute top-3.5 right-3.5 grid size-12 place-items-center rounded-full text-ink transition-transform active:scale-90">
          {state === "saved" ? <BookmarkCheck className="anim-pop size-5" weight="fill" /> : <Bookmark className="size-5" />}
        </button>
      </div>
      <div className="flex min-w-0 flex-col p-5 sm:p-8 lg:justify-center">
        <Link {...link} className="group">
          <h2 className="font-display text-[29px] leading-[1.06] font-bold tracking-tight text-balance group-hover:underline sm:text-[40px]">{v.title}</h2>
          <p className="mt-2 text-[16.5px] text-ink-muted">{e.name}, {v.city}</p>
          <p className="mt-3 text-[22px] font-bold tabular-nums sm:text-[26px]">{fmtSalary(v)}</p>
        </Link>
        <ul className="mt-4 flex flex-col gap-2.5" aria-label="Почему подходит">
          {m.reasons.slice(0, 2).map((r) => {
            const I = ICON[r.kind];
            return <li key={r.text} className="flex gap-3 text-[16px] leading-snug"><I className="mt-0.5 size-5 shrink-0" aria-hidden /> {r.text}</li>;
          })}
          {m.gaps[0] && <li className="flex gap-3 text-[16px] leading-snug text-ink-muted"><CircleAlert className="mt-0.5 size-5 shrink-0" aria-hidden /> {m.gaps[0]}</li>}
        </ul>
        <LockBadge v={v} className="mt-3 text-ink-muted" />
        <div className="mt-6 flex items-center gap-2">
          <Button size="lg" className="h-14 flex-1 text-[17px]" icon={locked ? Lock : undefined} onClick={onApply}>Откликнуться</Button>
          <button type="button" onClick={onSkip} className="h-14 shrink-0 rounded-full bg-surface-muted px-6 text-[16px] font-semibold hover:bg-line">Не моё</button>
        </div>
      </div>
    </article>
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
        <label className="flex flex-col gap-1.5 text-[13px] font-semibold text-ink-muted">
          Пара слов от тебя
          <textarea value={note} onChange={(e) => setOwn(e.target.value.slice(0, 600))} rows={5} className="w-full rounded-[16px] border border-line-strong bg-surface px-3.5 py-3 text-[15px] font-normal text-ink outline-none focus-visible:ring-3 focus-visible:ring-accent" />
        </label>
        <details className="group rounded-[18px] bg-surface-muted">
          <summary className="flex min-h-13 cursor-pointer list-none items-center gap-3 rounded-[18px] px-4 py-2.5 text-[15px] leading-snug [&::-webkit-details-marker]:hidden">
            <span className="min-w-0 flex-1"><span className="text-ink-muted">Компания увидит: </span><b className="font-semibold">{[named ? "имя и резюме" : "письмо без имени", withPrep && facts.length ? "подготовку" : "", share && portrait ? "портрет" : ""].filter(Boolean).join(", ")}</b></span>
            <span className="shrink-0 text-[14.5px] font-semibold group-open:hidden">Изменить</span>
          </summary>
          <div className="flex flex-col gap-3 px-3 pb-3">
        {!always && (
          <div role="group" aria-label="Что увидит компания" className="grid gap-2 sm:grid-cols-2">
            {([[true, "Имя и резюме", "Компания сможет связаться сразу"], [false, "Без имени", "Откроешь профиль, когда ответят"]] as const).map(([val, t, sub]) => (
              <button key={t} type="button" aria-pressed={named === val} disabled={val && !cv} onClick={() => setNamed(val)} className={cx("rounded-[18px] p-3.5 text-left disabled:opacity-45", named === val ? "bg-brand-900 text-on-brand" : "bg-surface")}>
                <span className="block text-[15px] font-semibold">{t}</span>
                <span className="block text-[13px] opacity-75">{val && !cv ? "Сначала добавь резюме" : sub}</span>
              </button>
            ))}
          </div>
        )}
        {facts.length > 0 && (
          <label className="flex cursor-pointer items-start gap-3 rounded-[18px] bg-surface p-4">
            <input type="checkbox" checked={withPrep} onChange={(e) => setWithPrep(e.target.checked)} className="mt-0.5 size-5 accent-[var(--color-brand-900)]" />
            <span>
              <span className="block text-[15px] font-semibold">Приложить подготовку в Guestra</span>
              <span className="block text-[13.5px] leading-snug text-ink-muted">{facts.join(". ")}.</span>
            </span>
          </label>
        )}
        {portrait && (
          <label className="flex cursor-pointer items-start gap-3 rounded-[18px] bg-surface p-4">
            <input type="checkbox" checked={share} onChange={(e) => setShare(e.target.checked)} className="mt-0.5 size-5 accent-[var(--color-brand-900)]" />
            <span>
              <span className="block text-[15px] font-semibold">Приложить портрет</span>
              <span className="block text-[13.5px] leading-snug text-ink-muted">{[...portrait.types, ...portrait.values, ...portrait.strengths].join(", ")}. Увидит только эта компания.</span>
            </span>
          </label>
        )}
          </div>
        </details>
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
