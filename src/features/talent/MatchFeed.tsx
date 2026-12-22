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
      <CvCard className="mb-4" />
      {d.directions.length > 0 ? (
        <div role="group" aria-label="Направления" className="no-scrollbar mb-4 flex gap-2 overflow-x-auto">
          <button type="button" aria-pressed={!only} className={chip(!only)} onClick={() => setOnly(null)}>Все мэтчи <span className="tabular-nums opacity-70">{good.length}</span></button>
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
        <ul className="grid gap-3 lg:grid-cols-2" aria-label="Мэтчи">
          {shown.slice(0, count).map((m) => (
            <MatchCard key={m.card.vacancy.id} m={m} onApply={() => onApply(m.card)} onSave={() => (m.card.state === "saved" ? undo("candidate", m.card.vacancy.id, "cand-learner", "undo") : onAct(m.card, "saved"))} onSkip={() => onAct(m.card, "skipped")} />
          ))}
        </ul>
      )}
      {shown.length > count && <Button variant="secondary" size="lg" className="mt-4 w-full" onClick={() => setCount(count + PAGE)}>Показать ещё</Button>}
      {shown.length > 0 && <p className="mt-4 text-[13px] text-ink-subtle">Порядок решают твои направления, ответы, резюме и город. Компании этого не видят.</p>}
    </div>
  );
}

function MatchCard({ m, onApply, onSave, onSkip }: { m: JobMatch; onApply: () => void; onSave: () => void; onSkip: () => void }) {
  const { vacancy: v, employer: e, state } = m.card;
  const locked = useMissing(v).length > 0;
  return (
    <li className="anim-rise flex flex-col rounded-[26px] bg-surface p-4 shadow-card">
      <Link to={`/talent/vacancy/${v.id}`} state={{ fromSearch: "/talent?tab=match" }} className="group flex gap-3.5">
        <img src={v.photo} alt="" className="size-[84px] shrink-0 rounded-[18px] object-cover" />
        <span className="min-w-0 flex-1">
          <span className={cx("inline-block rounded-full px-2.5 py-0.5 text-[12px] font-bold", m.strength === "very" ? "bg-accent text-accent-ink" : "bg-surface-muted text-ink-muted")}>{STRENGTH_LABEL[m.strength]}</span>
          <span className="mt-1 block font-display text-[18px] leading-tight font-bold tracking-tight group-hover:underline">{v.title}</span>
          <span className="mt-0.5 block text-[13.5px] text-ink-muted">{e.name} · {v.city}</span>
          <span className="mt-0.5 block text-[14px] font-semibold tabular-nums">{fmtSalary(v)} · {v.schedule}</span>
          <LockBadge v={v} className="mt-1 text-ink-muted" />
        </span>
      </Link>
      <ul className="mt-3.5 flex flex-col gap-1.5" aria-label="Почему подходит">
        {m.reasons.slice(0, 3).map((r) => {
          const I = ICON[r.kind];
          return <li key={r.text} className="flex gap-2 text-[14px] leading-snug"><I className="mt-0.5 size-4 shrink-0 text-ink-subtle" aria-hidden /> {r.text}</li>;
        })}
        {m.gaps[0] && <li className="flex gap-2 text-[14px] leading-snug text-ink-muted"><CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden /> {m.gaps[0]}</li>}
      </ul>
      <div className="mt-auto flex items-center gap-2 pt-4">
        <Button className="h-11 flex-1" icon={locked ? Lock : undefined} onClick={onApply}>{locked ? "Открыть отклик" : "Откликнуться"}</Button>
        <button type="button" onClick={onSave} aria-pressed={state === "saved"} aria-label={state === "saved" ? "Убрать из сохранённых" : "Сохранить"} className="grid size-11 place-items-center rounded-full bg-surface-muted hover:bg-surface-sunken">
          {state === "saved" ? <BookmarkCheck className="size-5" /> : <Bookmark className="size-5" />}
        </button>
        <button type="button" onClick={onSkip} className="h-11 rounded-full px-3 text-[14px] font-semibold text-ink-muted hover:bg-surface-muted hover:text-ink">Не моё</button>
      </div>
    </li>
  );
}

/** Отклик: резюме, короткое письмо (Coach набросал, человек правит) и выбор — с именем или без. */
function ApplyDialog({ card, onClose, onSend }: { card: VacancyCard; onClose: () => void; onSend: (note: string, named: boolean, portrait?: SharedPortrait) => void }) {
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
        {portrait && (
          <label className="flex cursor-pointer items-start gap-3 rounded-[18px] bg-surface-muted p-4">
            <input type="checkbox" checked={share} onChange={(e) => setShare(e.target.checked)} className="mt-0.5 size-5 accent-[var(--color-brand-900)]" />
            <span>
              <span className="block text-[15px] font-semibold">Приложить портрет</span>
              <span className="block text-[13.5px] leading-snug text-ink-muted">{[...portrait.types, ...portrait.values, ...portrait.strengths].join(", ")}. Увидит только эта компания.</span>
            </span>
          </label>
        )}
        <Button size="lg" onClick={() => onSend(note.trim(), named, share && portrait ? portrait : undefined)}>Отправить отклик</Button>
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
  const open = (c: VacancyCard) => {
    setPassed(!missingDocs(c.vacancy, useDocs.getState().granted).length);
    setCard(c);
  };
  const dialog = card && (!passed ? (
    <LockDialog key={card.vacancy.id} vacancy={card.vacancy} company={card.employer.name} onClose={() => setCard(null)} onGranted={() => setPassed(true)} />
  ) : (
    <ApplyDialog
      key={card.vacancy.id}
      card={card}
      onClose={() => setCard(null)}
      onSend={(note, named, portrait) => {
        const r = applyTo(card.vacancy.id, note, named, portrait, card.vacancy.requires);
        setCard(null);
        onSent(card, r);
      }}
    />
  ));
  return { open, dialog };
}
