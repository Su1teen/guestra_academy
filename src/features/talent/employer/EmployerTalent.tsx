import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router";
import * as Tabs from "@radix-ui/react-tabs";
import type { TalentCandidate, Vacancy } from "@/domain/types";
import { departments } from "@/data/org";
import { BUCKETS, BUCKET_LABEL, attention, bucketOf, slotLabel, type Bucket } from "@/engine/pipeline";
import { candidateCard, employerQueue, employerView, fmtSalary, unreadCount, visibleToEmployer, type CandidateCard } from "@/engine/talent";
import { useApp } from "@/store/store";
import { fmtDate, plural } from "@/ui/format";
import { ArrowLeft, ArrowRight, Building2, CalendarClock, ChevronRight, MessageCircle, PenLine, Plus, Search, Undo2 } from "@/ui/icons";
import { Button, ButtonLink, EmptyState, cx } from "@/ui/primitives";
import { CandidateDeckCard, MatchDialog, PerkList, PersonMark, tabCls, useCandidates, useDesktop } from "../ui";
import { VacancyBody } from "../VacancyBody";
import { Compare } from "./Compare";
import { Dossier, candidateLink } from "./Dossier";
import { VacancyEditor } from "./VacancyEditor";

const EMPLOYER = "emp-gh";
const nameOf = (c: CandidateCard) => (c.view.anonymous ? `«${c.view.name}»` : c.view.name);
const STATUS = { open: "Открыта", paused: "На паузе", closed: "Закрыта" } as const;

/** Подбор руководителя: обзор всех вакансий, а внутри вакансии — отклики по этапам и досье рядом. */
export function EmployerTalent() {
  const s = useApp();
  const [params] = useSearchParams();
  const own = s.vacancies.filter((v) => v.employerId === EMPLOYER);
  const vac = own.find((v) => v.id === params.get("vacancy"));
  return vac ? <Desk key={vac.id} vac={vac} /> : <Overview own={own} />;
}

function useRelated(vac: Vacancy) {
  const apps = useApp((s) => s.applications);
  const candidates = useCandidates();
  return useMemo(
    () => apps.filter((a) => a.vacancyId === vac.id).map((a) => candidates.find((c) => c.id === a.candidateId)).filter((c): c is TalentCandidate => !!c).map((c) => candidateCard(vac, c, apps)),
    [apps, candidates, vac],
  );
}

// ── Обзор ────────────────────────────────────────────────────────────────────
function Overview({ own }: { own: Vacancy[] }) {
  const s = useApp();
  const candidates = useCandidates();
  const [params, setParams] = useSearchParams();
  const [editing, setEditing] = useState(false);
  const view = params.get("view") === "people" ? "people" : "jobs";
  const look = attention(s.applications, own);
  const accepted = s.applications.filter((a) => a.stage === "offer" && a.offer?.answer === "accepted" && own.some((v) => v.id === a.vacancyId));
  const firstNew = own.find((v) => s.applications.some((a) => a.vacancyId === v.id && a.candidateAction === "interested" && !a.employerAction && a.stage === "new" && v.status === "open"));
  const order = { open: 0, paused: 1, closed: 2 };
  return (
    <div className="animate-in">
      <header className="mb-5 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <h1 className="font-display text-[28px] font-bold tracking-tight text-ink md:text-[34px]">Подбор</h1>
        <div className="flex flex-wrap gap-2">
          <ButtonLink to="/talent/chat" variant="secondary" icon={MessageCircle}>Чаты</ButtonLink>
          <ButtonLink to={`/talent/company/${EMPLOYER}`} variant="secondary" icon={Building2}>Компания</ButtonLink>
          <Button icon={Plus} onClick={() => setEditing(true)}>Новая вакансия</Button>
        </div>
      </header>

      {(look.fresh > 0 || look.interviews.length > 0 || accepted.length > 0) && (
        <section aria-label="Сегодня" className="mb-7 rounded-[26px] bg-brand-900 p-5 text-on-brand md:p-6">
          <div className="grid gap-5 md:grid-cols-[auto_1fr] md:gap-10">
            {firstNew && (
              <Link to={`/talent?vacancy=${firstNew.id}&stage=new`} className="group block">
                <span className="block font-display text-[44px] leading-none font-bold tabular">{look.fresh}</span>
                <span className="mt-1.5 inline-flex items-center gap-1.5 text-[15px] font-semibold group-hover:underline">{plural(look.fresh, "новый отклик", "новых отклика", "новых откликов")} <ArrowRight className="size-4" aria-hidden /></span>
              </Link>
            )}
            <ul className="flex flex-col gap-1">
              {[...accepted.map((a) => ({ a, t: "Предложение принято, оформите приём" })), ...look.interviews.slice(0, 3).map(({ app, when }) => ({ a: app, t: `Интервью ${slotLabel(when)}` }))].map(({ a, t }) => {
                const c = candidates.find((x) => x.id === a.candidateId);
                if (!c) return null;
                const v = employerView(c, a);
                return (
                  <li key={a.id}>
                    <Link to={candidateLink(c, { id: a.vacancyId })} className="flex min-h-11 items-center gap-3 rounded-[14px] px-2 text-[15px] hover:bg-white/10">
                      <CalendarClock className="size-4.5 shrink-0 opacity-70" aria-hidden />
                      <span className="min-w-0 flex-1"><b>{v.anonymous ? `«${v.name}»` : v.name}</b> <span className="opacity-80">{t}</span></span>
                      <ChevronRight className="size-4 shrink-0 opacity-60" aria-hidden />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      )}

      <div role="group" aria-label="Что показать" className="mb-4 flex gap-1.5">
        {([["jobs", "Вакансии"], ["people", "Кандидаты"]] as const).map(([id, t]) => (
          <button key={id} type="button" aria-pressed={view === id} onClick={() => setParams(id === "jobs" ? {} : { view: id }, { replace: true })} className={cx("min-h-11 rounded-full px-4 text-[15px] font-semibold", view === id ? "bg-brand-900 text-on-brand" : "text-ink-muted hover:text-ink")}>{t}</button>
        ))}
      </div>
      {view === "people" ? <People own={own} /> : (
        <ul className="flex flex-col gap-2.5" aria-label="Ваши вакансии">
          {[...own].sort((a, b) => order[a.status] - order[b.status]).map((v) => <VacancyLine key={v.id} v={v} />)}
        </ul>
      )}
      {editing && <VacancyEditor onClose={() => setEditing(false)} onSaved={(id) => { setEditing(false); setParams({ vacancy: id, tab: "about" }); }} />}
    </div>
  );
}

function VacancyLine({ v }: { v: Vacancy }) {
  const related = useRelated(v);
  const n = (ids: Bucket[]) => related.filter((c) => { const b = bucketOf(c); return b && ids.includes(b); }).length;
  const fresh = n(["new"]);
  const cells: [string, number][] = [["Отбор", n(["screening", "training"])], ["Интервью", n(["interview"])], ["Предложение", n(["offer"])], ["Приняты", n(["hired"])]];
  return (
    <li>
      <Link to={`/talent?vacancy=${v.id}`} className={cx("group flex items-center gap-4 rounded-[22px] bg-surface p-3.5 shadow-card transition-colors hover:bg-surface-sunken", v.status !== "open" && "opacity-70")}>
        <img src={v.photo} alt="" className="size-[72px] shrink-0 rounded-[16px] object-cover sm:h-[76px] sm:w-[104px]" />
        <span className="min-w-0 flex-1">
          <span className="block text-[16.5px] leading-snug font-bold text-ink">{v.title}</span>
          <span className="block text-[14px] text-ink-muted">{v.place}, {v.city} · <span className="tabular">{fmtSalary(v)}</span></span>
          <span className="mt-0.5 block text-[13.5px] text-ink-muted">{v.status !== "open" ? STATUS[v.status] : `С ${fmtDate(v.openedAt)}`}{v.internal ? " · для сотрудников сети" : ""}</span>
        </span>
        <span className="hidden gap-6 lg:flex">
          {cells.map(([t, k]) => <span key={t} className="w-[84px] text-center"><span className={cx("block text-[19px] font-bold tabular", k ? "text-ink" : "text-ink-subtle")}>{k}</span><span className="block text-[13px] text-ink-muted">{t}</span></span>)}
        </span>
        <span className="flex shrink-0 justify-end lg:w-[92px]">{fresh > 0 ? <span className="shrink-0 rounded-full bg-accent px-3 py-1 text-[13.5px] font-bold text-accent-ink tabular">{fresh}<span className="max-sm:sr-only"> {plural(fresh, "новый", "новых", "новых")}</span></span> : <ChevronRight className="size-5 shrink-0 text-ink-subtle" aria-hidden />}</span>
      </Link>
    </li>
  );
}

/** База: все, кто открыт к предложениям. Без имени — только то, что человек разрешил. */
function People({ own }: { own: Vacancy[] }) {
  const s = useApp();
  const candidates = useCandidates();
  const [q, setQ] = useState("");
  const [dept, setDept] = useState("");
  const [city, setCity] = useState("");
  const open = own.filter((v) => v.status === "open" && !v.internal);
  const seen = candidates.filter((c) => visibleToEmployer(c, EMPLOYER));
  const rows = seen.map((c) => {
    const vac = open.find((v) => v.departmentId === c.departmentId) ?? open[0];
    const linked = s.applications.find((a) => a.candidateId === c.id && own.some((v) => v.id === a.vacancyId));
    return { c, vac: own.find((v) => v.id === linked?.vacancyId) ?? vac, v: employerView(c, linked) };
  });
  const needle = q.trim().toLowerCase();
  const list = rows.filter(({ c, v }) => (!dept || c.departmentId === dept) && (!city || c.city === city || (c.relocationReady && c.talent.cities.includes(city))) && (!needle || [v.name, v.headline, v.city, ...v.skills, ...v.languages, ...v.tools, ...v.experience.map((e) => e.title)].join(" ").toLowerCase().includes(needle)));
  const cities = [...new Set(seen.flatMap((c) => [c.city, ...c.talent.cities]))].sort((a, b) => a.localeCompare(b, "ru"));
  const sel = "h-12 rounded-full border border-line bg-surface px-4 text-[14.5px] text-ink";
  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-2">
        <label className="relative flex min-w-[220px] flex-1 items-center">
          <span className="sr-only">Поиск кандидатов</span>
          <Search className="pointer-events-none absolute left-4 size-5 text-ink-subtle" aria-hidden />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Навык, язык, программа или роль" className="h-12 w-full rounded-full border border-line bg-surface pr-4 pl-11 text-[15px] outline-none focus-visible:ring-3 focus-visible:ring-accent" />
        </label>
        <select aria-label="Служба" value={dept} onChange={(e) => setDept(e.target.value)} className={sel}><option value="">Все службы</option>{departments.filter((d) => seen.some((c) => c.departmentId === d.id)).map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select>
        <select aria-label="Город" value={city} onChange={(e) => setCity(e.target.value)} className={sel}><option value="">Все города</option>{cities.map((c) => <option key={c}>{c}</option>)}</select>
      </div>
      {list.length === 0 || !open.length ? <EmptyState title="Никого не нашлось" text="Попробуйте другой навык или город." /> : (
        <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3" aria-label="Кандидаты">
          {list.map(({ c, v, vac }) => {
            const ok = Object.values(c.skillEvidence).filter((x) => x === "confirmed").length;
            return (
              <li key={c.id}>
                <Link to={candidateLink(c, vac)} className="flex h-full flex-col rounded-[24px] bg-surface p-4 shadow-card transition-colors hover:bg-surface-sunken">
                  <span className="flex items-center gap-3">
                    <PersonMark mark={v.mark} anonymous={v.anonymous} />
                    <span className="min-w-0"><span className="block truncate text-[16px] font-bold text-ink">{v.anonymous ? `«${v.name}»` : v.name}</span><span className="block text-[13.5px] leading-snug text-ink-muted">{v.headline}</span></span>
                  </span>
                  <span className="mt-3 text-[14.5px] text-ink">{v.skills.slice(0, 3).join(", ")}</span>
                  <span className="mt-auto pt-3 text-[13.5px] text-ink-muted">{v.city}{c.relocationReady ? ", готовность к переезду" : ""} · от {Math.round(c.talent.salaryMin / 1000)} тыс. ₸{ok ? ` · ${ok} ${plural(ok, "навык подтверждён", "навыка подтверждены", "навыков подтверждено")}` : ""}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

// ── Рабочее место по одной вакансии ──────────────────────────────────────────
function Desk({ vac }: { vac: Vacancy }) {
  const s = useApp();
  const setStatus = useApp((x) => x.setVacancyStatus);
  const candidates = useCandidates();
  const [params, setParams] = useSearchParams();
  const [editing, setEditing] = useState(false);
  const related = useRelated(vac);
  const queue = useMemo(() => (vac.internal || vac.status !== "open" ? [] : employerQueue(vac, candidates, s.applications).filter((c) => c.state === "none")), [vac, candidates, s.applications]);
  const tab = params.get("tab") ?? "people";
  const set = (p: Record<string, string>) => setParams({ vacancy: vac.id, ...p }, { replace: true });
  return (
    <div className="animate-in">
      <Link to="/talent" className="mb-4 inline-flex min-h-11 items-center gap-1.5 text-[14.5px] font-semibold text-ink-muted hover:text-ink"><ArrowLeft className="size-4" aria-hidden />Все вакансии</Link>
      <header className="mb-5 flex flex-wrap items-center gap-4">
        <img src={vac.photo} alt="" className="h-[72px] w-[96px] shrink-0 rounded-[18px] object-cover max-sm:hidden" />
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-[25px] leading-tight font-bold tracking-tight text-ink md:text-[30px]">{vac.title}</h1>
          <p className="text-[14.5px] text-ink-muted">{vac.place}, {vac.city} · <span className="tabular">{fmtSalary(vac)}</span> · {vac.schedule}{vac.status !== "open" && <b className="text-ink"> · {STATUS[vac.status]}</b>}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" icon={PenLine} onClick={() => setEditing(true)}>Изменить</Button>
          {vac.status === "open" ? <Button variant="ghost" onClick={() => setStatus(vac.id, "paused")}>Пауза</Button> : <Button variant="secondary" onClick={() => setStatus(vac.id, "open")}>Открыть снова</Button>}
          {vac.status !== "closed" && <Button variant="ghost" onClick={() => setStatus(vac.id, "closed")}>Закрыть</Button>}
        </div>
      </header>
      <Tabs.Root value={tab} onValueChange={(t) => set(t === "people" ? {} : { tab: t })}>
        <Tabs.List aria-label="Работа с вакансией" className="no-scrollbar mb-5 flex gap-1.5 overflow-x-auto">
          <Tabs.Trigger value="people" className={cx(tabCls, "h-11")}>Отклики</Tabs.Trigger>
          <Tabs.Trigger value="discover" className={cx(tabCls, "h-11")}>Найти{queue.length > 0 && <span className="tabular opacity-70">{queue.length}</span>}</Tabs.Trigger>
          <Tabs.Trigger value="compare" className={cx(tabCls, "h-11")}>Сравнить</Tabs.Trigger>
          <Tabs.Trigger value="about" className={cx(tabCls, "h-11")}>Вакансия</Tabs.Trigger>
        </Tabs.List>
        <Tabs.Content value="people"><Responses vac={vac} related={related} onFind={() => set({ tab: "discover" })} /></Tabs.Content>
        <Tabs.Content value="discover"><Deck vac={vac} queue={queue} /></Tabs.Content>
        <Tabs.Content value="compare"><Compare vacancyId={vac.id} cards={related.filter((c) => { const b = bucketOf(c); return b && b !== "rejected" && b !== "hired"; })} /></Tabs.Content>
        <Tabs.Content value="about">
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_300px]">
            <VacancyBody v={vac} />
            <aside><h2 className="mb-2.5 text-[16.5px] font-bold">Условия</h2><PerkList perks={vac.perks} /></aside>
          </div>
        </Tabs.Content>
      </Tabs.Root>
      {editing && <VacancyEditor vacancy={vac} onClose={() => setEditing(false)} onSaved={() => setEditing(false)} />}
    </div>
  );
}

function Responses({ vac, related, onFind }: { vac: Vacancy; related: CandidateCard[]; onFind: () => void }) {
  const messages = useApp((s) => s.messages);
  const [params, setParams] = useSearchParams();
  const desktop = useDesktop();
  const rows = related.map((c) => ({ c, b: bucketOf(c) })).filter((x): x is { c: CandidateCard; b: Bucket } => !!x.b);
  const stage = params.get("stage") as Bucket | null;
  const pick = (p: Record<string, string>) => setParams({ vacancy: vac.id, ...p }, { replace: true });
  const order = BUCKETS.map((b) => b.id);
  const active = rows.filter((x) => (stage ? x.b === stage : x.b !== "rejected" && x.b !== "hired"));
  const list = active.sort((x, y) => order.indexOf(x.b) - order.indexOf(y.b) || (y.c.app!.updatedAt).localeCompare(x.c.app!.updatedAt));
  // Выбранный остаётся открытым и после смены этапа, даже если ушёл из фильтра.
  const current = rows.find((x) => x.c.candidate.id === params.get("c"))?.c ?? list[0]?.c;
  if (!rows.length) return <EmptyState title="Откликов пока нет" text={vac.internal ? "Вакансию видят сотрудники сети." : "Можно не ждать и пригласить людей из базы."} action={vac.internal ? undefined : <Button onClick={onFind}>Найти кандидатов</Button>} />;
  const chip = (on: boolean) => cx("inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-4 text-[14.5px] font-semibold", on ? "bg-ink text-canvas" : "bg-surface-muted text-ink-muted hover:text-ink");
  return (
    <div>
      <div role="group" aria-label="Этапы" className="no-scrollbar mb-4 flex gap-1.5 overflow-x-auto">
        <button type="button" aria-pressed={!stage} className={chip(!stage)} onClick={() => pick({})}>В работе</button>
        {BUCKETS.map((b) => ({ b, n: rows.filter((x) => x.b === b.id).length })).filter((x) => x.n > 0 || x.b.id === stage).map(({ b, n }) => (
          <button key={b.id} type="button" aria-pressed={stage === b.id} title={b.hint || undefined} className={chip(stage === b.id)} onClick={() => pick({ stage: b.id })}>{b.label} <span className="tabular opacity-70">{n}</span></button>
        ))}
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 lg:grid-cols-[340px_minmax(0,1fr)]">
        <ul className="flex flex-col gap-2" aria-label="Кандидаты">
          {list.length === 0 && <li className="rounded-[20px] bg-surface p-4 text-[14.5px] text-ink-muted">На этом этапе никого нет.</li>}
          {list.map(({ c, b }) => {
            const on = desktop && current?.candidate.id === c.candidate.id;
            const unread = c.state === "match" && c.app ? unreadCount(messages, c.app, "employer") : 0;
            const body = (
              <>
                <PersonMark mark={c.view.mark} anonymous={c.view.anonymous} className="size-11" />
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-2"><span className="truncate text-[15.5px] font-bold">{nameOf(c)}</span><span className="shrink-0 text-[13px] opacity-70">{fmtDate(c.app!.candidateAt ?? c.app!.createdAt)}</span></span>
                  <span className="block truncate text-[13.5px] opacity-80">{c.view.headline}</span>
                  <span className="mt-0.5 flex items-center gap-2 text-[13px]"><span className={cx("font-semibold", b === "new" && !on && "text-accent-text")}>{BUCKET_LABEL[b]}</span>{unread > 0 && <span className="rounded-full bg-accent px-2 font-bold text-accent-ink">{unread} в чате</span>}</span>
                </span>
              </>
            );
            const cls = cx("flex w-full items-start gap-3 rounded-[20px] p-3.5 text-left transition-colors", on ? "bg-brand-900 text-on-brand" : "bg-surface text-ink shadow-card hover:bg-surface-sunken");
            return <li key={c.candidate.id}>{desktop ? <button type="button" aria-pressed={on} className={cls} onClick={() => pick({ ...(stage ? { stage } : {}), c: c.candidate.id })}>{body}</button> : <Link to={candidateLink(c.candidate, vac)} className={cls}>{body}</Link>}</li>;
          })}
        </ul>
        {desktop && current && <div className="rounded-[28px] bg-surface p-7 shadow-card"><Dossier key={current.candidate.id} vac={vac} candidate={current.candidate} heading="h2" onMoved={() => pick({ ...(stage ? { stage } : {}), c: current.candidate.id })} /></div>}
      </div>
    </div>
  );
}

function Deck({ vac, queue }: { vac: Vacancy; queue: CandidateCard[] }) {
  const act = useApp((x) => x.talentAct);
  const [toast, setToast] = useState<{ text: string; id: string } | null>(null);
  const [match, setMatch] = useState<{ appId: string; name: string; anon: boolean } | null>(null);
  const top = queue[0];
  const doAct = (c: CandidateCard, action: "interested" | "saved" | "skipped") => {
    const r = act("employer", vac.id, c.candidate.id, action);
    if (r.matched) return setMatch({ appId: r.appId, name: nameOf(c), anon: c.view.anonymous });
    setToast({ id: c.candidate.id, text: action === "interested" ? `Приглашение отправлено: ${nameOf(c)}.` : action === "saved" ? `${nameOf(c)}: отложено.` : "Пропущено." });
  };
  return (
    <div>
      {toast && <p role="status" className="mb-4 flex max-w-[620px] items-center gap-3 rounded-full bg-surface-muted py-1.5 pr-1.5 pl-5 text-[14.5px]"><span className="min-w-0 flex-1">{toast.text}</span><Button size="sm" variant="secondary" icon={Undo2} onClick={() => { act("employer", vac.id, toast.id, "undo"); setToast(null); }}>Отменить</Button></p>}
      {top ? (
        <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-7 lg:grid-cols-[minmax(0,460px)_minmax(0,1fr)]">
          <CandidateDeckCard key={top.candidate.id} card={top} vacancyId={vac.id} onSkip={() => doAct(top, "skipped")} onSave={() => doAct(top, "saved")} onInterest={() => doAct(top, "interested")} />
          {queue.length > 1 && (
            <section aria-label="Дальше"><h2 className="mb-2.5 text-[16.5px] font-bold">Дальше</h2>
              <ul className="flex flex-col gap-2">{queue.slice(1, 7).map((c) => (
                <li key={c.candidate.id}><Link to={candidateLink(c.candidate, vac)} className="flex items-center gap-3 rounded-[20px] bg-surface p-3 shadow-card hover:bg-surface-sunken"><PersonMark mark={c.view.mark} anonymous={c.view.anonymous} className="size-11" /><span className="min-w-0 flex-1"><span className="block truncate text-[15px] font-bold">{nameOf(c)}</span><span className="block truncate text-[13.5px] text-ink-muted">{c.view.headline}</span></span><ChevronRight className="size-4 text-ink-subtle" aria-hidden /></Link></li>
              ))}</ul>
            </section>
          )}
        </div>
      ) : <EmptyState title={vac.status === "open" ? "Вы посмотрели всех" : "Вакансия не открыта"} text={vac.internal ? "Это вакансия для сотрудников сети." : vac.status === "open" ? "Новые кандидаты появятся здесь, когда откроют профиль." : "Откройте вакансию, чтобы приглашать людей."} />}
      {match && <MatchDialog open onOpenChange={(o) => !o && setMatch(null)} appId={match.appId} title={`${match.name} и Guestra Hospitality`} subtitle={vac.title} anonymous={match.anon} photo={vac.photo} />}
    </div>
  );
}
