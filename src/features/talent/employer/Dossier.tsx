import { lower } from "@/i18n/runtime";
import { docsText } from "@/engine/documents";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import * as Tabs from "@radix-ui/react-tabs";
import type { TalentCandidate, Vacancy } from "@/domain/types";
import { skillById } from "@/data/skills";
import { BUCKET_LABEL, VALUE_TALK, bucketOf, seekerTask, slotLabel } from "@/engine/pipeline";
import { PERK_LABEL, candidateCard } from "@/engine/talent";
import { useApp } from "@/store/store";
import { fmtDate, money } from "@/ui/format";
import { BadgeCheck, Bookmark, CalendarClock, EyeOff, Heart, Mail, MessageCircle, Phone, Printer, Send } from "@/ui/icons";
import { Button, ButtonLink, cx } from "@/ui/primitives";
import { EvidenceMark } from "../../careers/CareersPage";
import { MatchDialog, PersonMark } from "../ui";
import { HireDialog, InterviewDialog, OfferDialog, RejectDialog, SlotDialog } from "./decisions";

type Dialog = "interview" | "offer" | "reject" | "slot" | "hire" | null;
const H = ({ children }: { children: React.ReactNode }) => <h3 className="text-[16.5px] font-bold text-ink">{children}</h3>;
const Chips = ({ items, strong }: { items: string[]; strong?: boolean }) => (
  <ul className="mt-2 flex flex-wrap gap-1.5">
    {items.map((x) => <li key={x} className={cx("rounded-full px-3 py-1 text-[13.5px] font-semibold", strong ? "bg-accent text-accent-ink" : "bg-surface-muted text-ink")}>{x}</li>)}
  </ul>
);
/** «Точность в CRM» → «точность в CRM»: аббревиатуры не трогаем. */
const low = (x: string) => lower(x[0]) + x.slice(1);
const tab = "-outline-offset-2 min-h-11 shrink-0 border-b-2 border-transparent px-1 text-[15px] font-semibold text-ink-muted hover:text-ink data-[state=active]:border-ink data-[state=active]:text-ink";

/** Кандидат глазами руководителя: решение сверху, под ним резюме, навыки, портрет и заметка. */
export function Dossier({ vac, candidate, onMoved, heading = "h1" }: { vac: Vacancy; candidate: TalentCandidate; onMoved?: () => void; heading?: "h1" | "h2" }) {
  const s = useApp();
  const nav = useNavigate();
  const act = useApp((x) => x.talentAct);
  const view = useApp((x) => x.viewApplication);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [match, setMatch] = useState<string | null>(null);
  const c = candidateCard(vac, candidate, s.applications);
  const { app, req, view: v, cond } = c;
  const bucket = bucketOf(c);
  const display = v.anonymous ? `Специалист «${v.name}»` : v.name;
  const first = v.anonymous ? null : v.name.split(" ")[0];
  const locked = vac.status !== "open" && !app;
  const H1 = heading;

  // Открыли отклик — кандидат увидит «Просмотрен».
  useEffect(() => { if (app) view(app.id); }, [app, view]);

  const done = (text: string, matched?: boolean) => { setDialog(null); setMsg(text); if (matched && app) setMatch(app.id); onMoved?.(); };
  const move = (stage: "screening" | "training") => {
    if (!app) return;
    const r = s.decideApplication(app.id, stage, stage === "training" ? { trainingProgramIds: req.programs.map((p) => p.id) } : {});
    done(stage === "training" ? "Кандидату предложена подготовка." : `${display}: этап «Отбор».`, r.matched);
  };
  const invite = () => {
    const r = act("employer", vac.id, candidate.id, "interested");
    if (r.matched) setMatch(r.appId);
    else setMsg(`Интерес отправлен. Кандидат увидит вакансию «${vac.title}».`);
  };
  // Сотрудник сети отвечает сам в своём приложении: за него отметить ответ нельзя.
  const inApp = !!candidate.isCurrentLearner;
  const task = app && seekerTask(app);
  const talk = app?.portrait?.values.map((x) => VALUE_TALK[x]).filter(Boolean) ?? [];
  const check = req.rows.filter((r) => r.level !== "confirmed");

  return (
    <article aria-label={display}>
      <header className="flex items-start gap-4">
        <PersonMark mark={v.mark} anonymous={v.anonymous} className="size-16 text-[21px]" />
        <div className="min-w-0 flex-1">
          {bucket && <span className={cx("mb-1.5 inline-block rounded-full px-3 py-0.5 text-[13px] font-bold", bucket === "new" ? "bg-accent text-accent-ink" : "bg-surface-muted text-ink")}>{BUCKET_LABEL[bucket]}</span>}
          <H1 className="font-display text-[24px] leading-tight font-bold tracking-tight text-ink md:text-[28px]">{display}</H1>
          <p className="mt-0.5 text-[14.5px] text-ink-muted">{v.headline}</p>
          <p className="text-[14.5px] text-ink-muted">{v.city}{candidate.relocationReady ? ", готовность к переезду" : ""} · выход {candidate.talent.startWhen}</p>
        </div>
      </header>

      {v.anonymous ? (
        <p className="mt-3 flex items-center gap-2 text-[13.5px] text-ink-muted"><EyeOff className="size-4 shrink-0" aria-hidden /> Имя, места работы и контакты скрыты до решения кандидата</p>
      ) : v.contacts ? (
        <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[14px]">
          {v.contacts.phone && <a href={`tel:${v.contacts.phone.replace(/[^+\d]/g, "")}`} className="inline-flex min-h-8 items-center gap-1.5 font-semibold hover:underline"><Phone className="size-4 text-ink-subtle" aria-hidden />{v.contacts.phone}</a>}
          {v.contacts.email && <a href={`mailto:${v.contacts.email}`} className="inline-flex min-h-8 items-center gap-1.5 font-semibold hover:underline"><Mail className="size-4 text-ink-subtle" aria-hidden />{v.contacts.email}</a>}
        </p>
      ) : (
        <p className="mt-3 text-[13.5px] text-ink-muted">Контакты откроются, когда интерес станет взаимным.</p>
      )}

      {/* Решение */}
      <div className="mt-4 flex flex-wrap items-center gap-2" role="group" aria-label="Решение">
        {locked && <p className="text-[14px] text-ink-muted">Вакансия закрыта, пригласить нельзя.</p>}
        {!locked && bucket === null && <>
          <Button icon={Heart} onClick={invite}>Пригласить</Button>
          <Button variant="secondary" icon={Bookmark} onClick={() => { act("employer", vac.id, candidate.id, "saved"); setMsg("Отложено. Кандидат об этом не узнает."); }}>Отложить</Button>
        </>}
        {(bucket === "new" || bucket === "saved") && app && (app.candidateAction === "interested" ? <>
          <Button icon={CalendarClock} onClick={() => setDialog("interview")}>Позвать на интервью</Button>
          <Button variant="secondary" onClick={() => move("screening")}>В отбор</Button>
          {bucket === "new" && <Button variant="ghost" onClick={() => { act("employer", vac.id, candidate.id, "saved"); done("Отложено. Кандидат об этом не узнает."); }}>Отложить</Button>}
          <Button variant="ghost" onClick={() => setDialog("reject")}>Отказать</Button>
        </> : <>
          <Button icon={Heart} onClick={invite}>Пригласить</Button>
          <Button variant="ghost" onClick={() => act("employer", vac.id, candidate.id, "undo")}>Убрать</Button>
        </>)}
        {bucket === "invited" && <Button variant="secondary" onClick={() => { act("employer", vac.id, candidate.id, "undo"); setMsg("Приглашение отозвано."); }}>Отозвать приглашение</Button>}
        {(bucket === "screening" || bucket === "training") && app && <>
          <Button icon={CalendarClock} onClick={() => setDialog("interview")}>Назначить интервью</Button>
          {bucket === "screening" && req.programs.length > 0 && <Button variant="secondary" onClick={() => move("training")}>Предложить подготовку</Button>}
        </>}
        {bucket === "interview" && app && (task === "slot"
          ? !inApp && <Button variant="secondary" onClick={() => setDialog("slot")}>Отметить время</Button>
          : <Button icon={Send} onClick={() => setDialog("offer")}>Сделать предложение</Button>)}
        {bucket === "offer" && app && (app.offer?.answer === "accepted"
          ? <Button disabled={v.anonymous} onClick={() => setDialog("hire")}>Оформить приём</Button>
          : app.offer?.answer === "declined" ? <Button variant="secondary" onClick={() => setDialog("offer")}>Изменить условия</Button>
          : app.offer ? !inApp && <Button variant="secondary" onClick={() => { s.answerOffer(app.id, "accepted", "employer"); setMsg("Согласие отмечено. Можно оформлять приём."); }}>Отметить согласие</Button>
          : <Button icon={Send} onClick={() => setDialog("offer")}>Заполнить условия</Button>)}
        {bucket === "rejected" && app?.candidateAction === "interested" && !app.closedBy && <Button variant="secondary" onClick={() => move("screening")}>Вернуть в отбор</Button>}
        {bucket === "hired" && app?.hiredPersonId && <ButtonLink to={`/business/people/${app.hiredPersonId}`} variant="secondary">Карточка сотрудника</ButtonLink>}
        {app?.matchedAt && <ButtonLink to={`/talent/chat/${app.id}`} variant="secondary" icon={MessageCircle}>Чат</ButtonLink>}
        {bucket && ["screening", "training", "interview", "offer"].includes(bucket) && <Button variant="ghost" onClick={() => setDialog("reject")}>Отказать</Button>}
      </div>
      {msg && <p role="status" className="mt-3 text-[14px] font-semibold text-success">{msg}</p>}

      {/* Что происходит сейчас */}
      {app?.stage === "interview" && app.interview && bucket === "interview" && (
        <p className="mt-4 rounded-[18px] bg-surface-muted px-4 py-3 text-[14.5px]">
          {app.interview.confirmedAt || app.interview.date
            ? <><b>{slotLabel(`${app.interview.date}T${app.interview.time ?? ""}`)}</b> · {app.interview.format === "online" ? "онлайн" : app.interview.place ?? "на месте"}</>
            : <>Ждём, какое время выберет кандидат: {app.interview.slots?.map(slotLabel).join("; ")}</>}
        </p>
      )}
      {app?.stage === "offer" && app.offer && (
        <p className="mt-4 rounded-[18px] bg-surface-muted px-4 py-3 text-[14.5px]">
          <b className="tabular">{money(app.offer.salary)}</b>, выход {fmtDate(app.offer.start, true)} · {app.offer.answer === "accepted" ? "кандидат согласен" : app.offer.answer === "declined" ? "кандидат отказался" : "ждём ответа"}
        </p>
      )}
      {bucket === "offer" && app?.offer?.answer === "accepted" && v.anonymous && <p className="mt-2 text-[13.5px] text-ink-muted">Оформить приём можно, когда кандидат откроет профиль.</p>}
      {bucket === "rejected" && app?.reply && <p className="mt-4 rounded-[18px] bg-surface-muted px-4 py-3 text-[14.5px]">{app.reply}</p>}
      {app?.note && app.candidateAction === "interested" && (
        <blockquote className="mt-4 max-w-[68ch] text-[15.5px] leading-relaxed whitespace-pre-line text-ink">«{app.note}»</blockquote>
      )}

      {!!app?.prep?.length && (
        <section className="mt-5 rounded-[22px] bg-accent-soft p-4 sm:p-5">
          <H>Подготовка в Guestra</H>
          <ul className="mt-2 flex flex-col gap-1.5 text-[15px]">{app.prep.map((x) => <li key={x} className="flex gap-2.5"><BadgeCheck className="mt-0.5 size-4.5 shrink-0" aria-hidden />{x}</li>)}</ul>
          <p className="mt-2.5 text-[13.5px] text-ink-muted">Это пройденное обучение, а не квалификация. На интервью спросите, что запомнилось.</p>
        </section>
      )}

      <Tabs.Root defaultValue="cv" className="mt-5">
        <Tabs.List aria-label="О кандидате" className="no-scrollbar flex gap-4 overflow-x-auto sm:gap-5 border-b border-line">
          <Tabs.Trigger value="cv" className={tab}>Резюме</Tabs.Trigger>
          <Tabs.Trigger value="skills" className={tab}>Навыки <span className="tabular font-medium text-ink-subtle">{req.confirmed}/{req.total}</span></Tabs.Trigger>
          <Tabs.Trigger value="portrait" className={tab}>Портрет</Tabs.Trigger>
          {app && <Tabs.Trigger value="notes" className={tab}>Заметка{app.employerNote ? " ·" : ""}</Tabs.Trigger>}
        </Tabs.List>

        <Tabs.Content value="cv" className="print-area flex flex-col gap-6 pt-5">
          {v.bio && <p className="max-w-[68ch] text-[15.5px] leading-relaxed text-ink">{v.bio}</p>}
          <section>
            <H>Опыт</H>
            {v.experience.length === 0 ? <p className="mt-1.5 text-[14.5px] text-ink-muted">Это будет первая работа.</p> : (
              <ol className="mt-2.5 flex flex-col gap-4">
                {v.experience.map((x, i) => (
                  <li key={i}>
                    <p className="text-[15.5px] font-semibold text-ink">{x.title}</p>
                    <p className="text-[14px] text-ink-muted">{x.where}{x.when ? ` · ${x.when}` : ""}</p>
                    {x.text && <p className="mt-1 max-w-[68ch] text-[15px] leading-snug text-ink">{x.text}</p>}
                  </li>
                ))}
              </ol>
            )}
          </section>
          {!!app?.docs?.length && (
            <section>
              <H>Справки</H>
              <p className="mt-1.5 text-[15px]">Кандидат разрешил запросить: {docsText(app.docs)}.</p>
              <p className="text-[14px] text-ink-muted">Ответ из госреестра ещё не получен.</p>
            </section>
          )}
          <section>
            <H>Учёба</H>
            <ul className="mt-1.5 text-[15px]">{v.education.map((x, i) => <li key={i}>{x.title}{x.detail && <span className="text-ink-muted"> · {x.detail}</span>}</li>)}</ul>
          </section>
          <div className="grid gap-6 sm:grid-cols-2">
            {v.skills.length > 0 && <section><H>Умеет</H><Chips items={v.skills} /></section>}
            {v.languages.length > 0 && <section><H>Языки</H><Chips items={v.languages} /></section>}
            {v.tools.length > 0 && <section><H>Программы</H><Chips items={v.tools} /></section>}
            <section>
              <H>Ожидания</H>
              <p className="mt-1.5 text-[15px] text-ink">от {Math.round(candidate.talent.salaryMin / 1000)} тыс. ₸{candidate.talent.salaryFlexible ? ", обсуждаемо" : ""} · {candidate.talent.schedules.join(", ")}</p>
              {candidate.talent.mustHave.length > 0 && <p className="text-[14px] text-ink-muted">Важно: {candidate.talent.mustHave.map((p) => lower(PERK_LABEL[p])).join(", ")}</p>}
            </section>
          </div>
          {cond.misses.length > 0 && <p className="text-[14.5px] text-warning">Обсудите заранее: {cond.misses.map((m) => (m.key === "salary" ? "оплата ниже ожиданий" : m.key === "schedule" ? `график ${vac.schedule}` : m.key === "city" ? `работа в городе ${vac.city}` : `${PERK_LABEL[m.key as keyof typeof PERK_LABEL].toLowerCase()} не указано`)).join("; ")}.</p>}
          <section>
            <H>Рекомендации</H>
            {v.endorsements.length === 0 ? <p className="mt-1.5 text-[14.5px] text-ink-muted">Пока нет.</p> : (
              <ul className="mt-2 flex flex-col gap-3">
                {v.endorsements.map((e, i) => (
                  <li key={i} className="max-w-[68ch] text-[15px]">
                    {e.text ? <>«{e.text}»<span className="mt-0.5 block text-[13.5px] text-ink-muted">{e.author} · {e.source}</span></> : <span className="text-ink-muted">{e.kind}, {e.source}. Текст откроется вместе с профилем.</span>}
                    {e.verified && <span className="mt-0.5 inline-flex items-center gap-1 text-[13px] font-semibold text-success"><BadgeCheck className="size-4" aria-hidden />автор подтверждён</span>}
                  </li>
                ))}
              </ul>
            )}
          </section>
          <Button variant="ghost" size="sm" icon={Printer} className="self-start print:hidden" onClick={() => window.print()}>Печать резюме</Button>
        </Tabs.Content>

        <Tabs.Content value="skills" className="flex flex-col gap-6 pt-5">
          <section>
            <H>Подтверждено {req.confirmed} из {req.total} требований роли</H>
            <ul className="mt-2.5 grid gap-x-8 sm:grid-cols-2">
              {req.rows.map((r) => <li key={r.skillId} className="flex items-center justify-between gap-3 border-b border-line/70 py-2 text-[14.5px]"><span className="min-w-0">{r.name}</span><EvidenceMark level={r.level} /></li>)}
            </ul>
          </section>
          {check.length > 0 && <section><H>Проверить на интервью</H><p className="mt-1.5 text-[15px] text-ink">{check.map((r) => low(skillById[r.skillId].name)).join(", ")}.</p>{req.programs.length > 0 && <p className="mt-1 text-[14px] text-ink-muted">Или научить: {req.programs.map((p) => p.title).join(", ")}.</p>}</section>}
          <section>
            <H>Сертификаты Guestra Academy</H>
            {v.certificates.length === 0 ? <p className="mt-1.5 text-[14.5px] text-ink-muted">Пока нет.</p> : <ul className="mt-1.5 flex flex-col gap-1 text-[15px]">{v.certificates.map((x, i) => <li key={i}>{x.title}{x.code && <span className="text-ink-muted"> · {x.code}</span>}</li>)}</ul>}
          </section>
        </Tabs.Content>

        <Tabs.Content value="portrait" className="pt-5">
          {app?.portrait ? (
            <div className="flex flex-col gap-6">
              <div className="grid gap-6 sm:grid-cols-2">
                <section><H>Что зажигает</H><Chips items={app.portrait.types} strong /></section>
                {app.portrait.values.length > 0 && <section><H>Что важно в работе</H><Chips items={app.portrait.values} /></section>}
                {app.portrait.strengths.length > 0 && <section><H>Сильные стороны</H><Chips items={app.portrait.strengths} /></section>}
                {app.portrait.directions.length > 0 && <section><H>Куда хочет расти</H><Chips items={app.portrait.directions} /></section>}
              </div>
              {talk.length > 0 && <section><H>О чём поговорить</H><ul className="mt-2 flex flex-col gap-2.5 text-[15px]">{talk.map((t) => <li key={t.ask}>«{t.ask}»<span className="block text-[14px] text-ink-muted">Расскажите, {t.tell}.</span></li>)}</ul></section>}
              <p className="max-w-[64ch] text-[13.5px] text-ink-muted">Кандидат сам приложил эти ответы. Они помогают начать разговор и не показывают, как человек работает.</p>
            </div>
          ) : (
            <p className="max-w-[60ch] text-[15px] text-ink-muted">{app ? "Кандидат не приложил портрет к отклику. Это его выбор, на отбор он не влияет." : "Портрет виден, только если кандидат приложит его к отклику."}</p>
          )}
        </Tabs.Content>

        {app && <Tabs.Content value="notes" className="pt-5"><Note key={app.id} id={app.id} saved={app.employerNote ?? ""} /></Tabs.Content>}
      </Tabs.Root>

      {app && dialog === "interview" && <InterviewDialog app={app} vac={vac} name={first} onClose={() => setDialog(null)} onDone={done} />}
      {app && dialog === "offer" && <OfferDialog app={app} vac={vac} name={first} onClose={() => setDialog(null)} onDone={done} />}
      {app && dialog === "reject" && <RejectDialog app={app} vac={vac} name={first} onClose={() => setDialog(null)} onDone={done} />}
      {app && dialog === "slot" && <SlotDialog app={app} onClose={() => setDialog(null)} onDone={done} />}
      {app && dialog === "hire" && <HireDialog app={app} vac={vac} match={req} display={display} internal={!!candidate.isCurrentLearner} onClose={() => setDialog(null)} onHired={(pid) => { setDialog(null); if (pid) nav(`/business/people/${pid}`); }} />}
      {match && <MatchDialog open onOpenChange={(o) => !o && setMatch(null)} appId={match} title={`${display} и Guestra Hospitality`} subtitle={vac.title} anonymous={v.anonymous} photo={vac.photo} />}
    </article>
  );
}

function Note({ id, saved }: { id: string; saved: string }) {
  const set = useApp((s) => s.setEmployerNote);
  const [text, setText] = useState(saved);
  return (
    <label className="flex max-w-[68ch] flex-col gap-1.5 text-[14px] text-ink-muted">
      Видно только вашей команде
      <textarea aria-label="Заметка о кандидате" rows={5} value={text} onChange={(e) => { setText(e.target.value.slice(0, 800)); set(id, e.target.value.slice(0, 800).trim()); }} placeholder="О чём договорились, что уточнить" className="rounded-[16px] border border-line-strong bg-surface px-3.5 py-3 text-[15px] text-ink" />
    </label>
  );
}

export const candidateLink = (c: { id: string }, v: { id: string }) => `/talent/candidate/${c.id}?vacancy=${v.id}`;
