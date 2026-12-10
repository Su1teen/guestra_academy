import { useState } from "react";
import { Link, useParams } from "react-router";
import { ArrowLeft, Bookmark, BookmarkCheck, Check, CircleAlert, CircleDot, Heart, MapPin, MessageCircle } from "lucide-react";
import { useApp } from "@/store/store";
import { employerById } from "@/data/hiring";
import { skillById } from "@/data/skills";
import { EMPLOYMENT_LABEL, LINK_LABEL, fmtSalary, vacancyCard } from "@/engine/talent";
import { Button, ButtonLink, EmptyState, Panel, cx } from "@/ui/primitives";
import { fmtDate } from "@/ui/format";
import { EvidenceMark } from "../careers/CareersPage";
import { EmployerMark, MatchDialog, PerkList, StateTag, useSelf } from "./ui";

const BackLink = ({ to, children }: { to: string; children: React.ReactNode }) => (
  <Link to={to} className="mb-5 inline-flex items-center gap-1.5 text-[14px] font-semibold text-ink-muted hover:text-ink">
    <ArrowLeft className="size-4" aria-hidden />
    {children}
  </Link>
);

/** Full vacancy for the candidate: conditions against own requirements, role requirements against own evidence. */
export function VacancyPage() {
  const { id = "" } = useParams();
  const s = useApp();
  const act = useApp((x) => x.talentAct);
  const self = useSelf();
  const [match, setMatch] = useState<string | null>(null);
  const v = s.vacancies.find((x) => x.id === id);
  if (!v) return <EmptyState title="Вакансия не найдена" text="Возможно, её сняли с публикации." action={<ButtonLink to="/talent">К подбору</ButtonLink>} />;
  const c = vacancyCard(v, self, s.applications);
  const e = c.employer;
  const hidden = self.talent.excludedEmployerIds.includes(e.id) && !v.internal;
  const doAct = (a: "interested" | "saved" | "undo" | "declined") => {
    const r = act("candidate", v.id, self.id, a);
    if (r.matched) setMatch(r.appId);
  };

  return (
    <div className="animate-in">
      <BackLink to="/talent?tab=all">Вакансии</BackLink>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-7 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex flex-col gap-6">
          <Panel className="overflow-hidden">
            <img src={v.photo} alt="" className="aspect-[16/6] w-full object-cover" />
            <div className="p-5 md:p-7">
              <div className="flex items-center gap-3">
                <EmployerMark employer={e} />
                <div className="min-w-0">
                  <Link to={`/talent/company/${e.id}`} className="font-bold text-ink hover:underline">
                    {e.name}
                  </Link>
                  <p className="flex items-center gap-1 text-[13px] text-ink-subtle">
                    <MapPin className="size-3.5" aria-hidden />
                    {v.place === e.name ? v.city : `${v.place} · ${v.city}`}
                  </p>
                </div>
                <StateTag state={c.state} side="candidate" className="ml-auto" />
              </div>
              <h1 className="mt-5 text-[28px] font-extrabold leading-tight tracking-tight text-ink md:text-[34px]">{v.title}</h1>
              <p className="mt-2 text-[18px] font-bold text-ink tabular">
                {fmtSalary(v)} <span className="text-[14.5px] font-semibold text-ink-subtle">на руки · {v.shift}</span>
              </p>
              <p className="mt-1 text-[14px] text-ink-muted">
                {EMPLOYMENT_LABEL[v.employment]} · выход {v.startWhen} · опубликовано {fmtDate(v.openedAt)}
              </p>
              <p className="mt-5 max-w-[70ch] text-[15.5px] leading-relaxed text-ink">{v.summary}</p>
              <div className="mt-5">
                <PerkList perks={v.perks} highlight={[...self.talent.mustHave, ...self.talent.niceToHave].filter((p) => v.perks.includes(p))} />
              </div>
            </div>
          </Panel>

          <div className="grid gap-6 lg:grid-cols-2">
            <Panel className="p-5 md:p-6" aria-labelledby="cond-t">
              <h2 id="cond-t" className="text-[17px] font-bold text-ink">
                Ваши условия
              </h2>
              <p className="mb-3 text-[13px] text-ink-muted">
                Выполнено {c.cond.met} из {c.cond.total} обязательных
              </p>
              <ul className="flex flex-col gap-2">
                {c.cond.rows.map((r) => (
                  <li key={r.key} className="flex items-start gap-2 text-[14px]">
                    {r.status === "ok" ? (
                      <Check className="mt-0.5 size-4 shrink-0 text-emerald-600" aria-hidden />
                    ) : r.status === "discuss" ? (
                      <CircleDot className="mt-0.5 size-4 shrink-0 text-brand-900" aria-hidden />
                    ) : (
                      <CircleAlert className="mt-0.5 size-4 shrink-0 text-brass" aria-hidden />
                    )}
                    <span className={r.status === "miss" ? "text-ink-muted" : "text-ink"}>{r.label}</span>
                  </li>
                ))}
              </ul>
            </Panel>
            <Panel className="p-5 md:p-6" aria-labelledby="req-t">
              <h2 id="req-t" className="text-[17px] font-bold text-ink">
                Требования роли
              </h2>
              <p className="mb-3 text-[13px] text-ink-muted">
                Подтверждено {c.req.confirmed} из {c.req.total}. «Не оценено» — не отказ.
              </p>
              <ul className="flex flex-col gap-1.5">
                {c.req.rows.map((r) => (
                  <li key={r.skillId} className="flex items-center justify-between gap-3 border-b border-line/70 py-1 text-[13.5px]">
                    <span className="min-w-0 text-ink">{skillById[r.skillId].name}</span>
                    <EvidenceMark level={r.level} />
                  </li>
                ))}
              </ul>
              {v.trains && c.req.gaps.length > 0 && <p className="mt-3 text-[13px] font-semibold text-emerald-700">Работодатель готов обучать недостающему.</p>}
            </Panel>
          </div>

          {c.req.gaps.length > 0 && c.req.programs.length > 0 && (
            <Panel className="p-5 md:p-6" aria-labelledby="prep-t">
              <h2 id="prep-t" className="text-[17px] font-bold text-ink">
                Подготовиться заранее
              </h2>
              <p className="mb-3 text-[13.5px] text-ink-muted">Необязательно для отклика. Новый результат появится в профиле, и работодатель его увидит.</p>
              <ul className="flex flex-wrap gap-2">
                {c.req.programs.slice(0, 3).map((p) => (
                  <li key={p.id}>
                    <ButtonLink to={`/learning/program/${p.id}`} variant="secondary" size="sm">
                      {p.title}
                    </ButtonLink>
                  </li>
                ))}
              </ul>
            </Panel>
          )}
        </div>

        <aside className="flex flex-col gap-5 xl:sticky xl:top-[86px] xl:self-start">
          <Panel className="p-5">
            {hidden ? (
              <p className="text-[14px] text-ink-muted">Вы скрыли профиль от {e.name}. Чтобы откликнуться, уберите компанию из исключений в анкете.</p>
            ) : c.state === "match" && c.app ? (
              <>
                <p className="text-[15px] font-bold text-emerald-700">Взаимный интерес</p>
                <p className="mt-1 text-[13.5px] text-ink-muted">Можно обсудить детали в чате.</p>
                <ButtonLink to={`/talent/chat/${c.app.id}`} icon={MessageCircle} className="mt-4 w-full">
                  Открыть чат
                </ButtonLink>
              </>
            ) : c.state === "closed" || c.state === "declined" ? (
              <p className="text-[14px] font-semibold text-ink-muted">{LINK_LABEL.candidate[c.state]}</p>
            ) : (
              <>
                {c.state === "incoming" && <p className="mb-3 text-[14px] font-semibold text-brass-ink">{e.name} заинтересованы в вас. Ответьте интересом — откроется чат.</p>}
                {c.state === "outgoing" && <p className="mb-3 text-[14px] text-ink-muted">Вы откликнулись. Ждём ответа работодателя.</p>}
                <div className="flex flex-col gap-2">
                  {c.state !== "outgoing" && (
                    <Button size="lg" icon={Heart} onClick={() => doAct("interested")}>
                      Интересно
                    </Button>
                  )}
                  {c.state === "saved" ? (
                    <Button variant="secondary" icon={BookmarkCheck} onClick={() => doAct("undo")}>
                      Сохранено
                    </Button>
                  ) : c.state === "outgoing" ? (
                    <Button variant="secondary" onClick={() => doAct("undo")}>
                      Отозвать отклик
                    </Button>
                  ) : (
                    <Button variant="secondary" icon={Bookmark} onClick={() => doAct("saved")}>
                      Сохранить
                    </Button>
                  )}
                  {c.state === "incoming" && (
                    <Button variant="ghost" onClick={() => doAct("declined")}>
                      Не сейчас
                    </Button>
                  )}
                </div>
                {self.talent.visibility === "anonymous" && <p className="mt-3 text-[12.5px] text-ink-subtle">Работодатель увидит вас как «{self.talent.alias}»: без имени, мест работы и контактов.</p>}
              </>
            )}
          </Panel>
          <Panel className="p-5">
            <p className="text-[13px] font-semibold text-ink-subtle">О работодателе</p>
            <p className="mt-1 text-[14px] leading-relaxed text-ink">{e.about}</p>
            <Link to={`/talent/company/${e.id}`} className="mt-3 inline-block text-[13.5px] font-semibold text-brand-900 hover:underline">
              Профиль компании →
            </Link>
          </Panel>
        </aside>
      </div>
      {match && <MatchDialog open onOpenChange={(o) => !o && setMatch(null)} appId={match} title={`${e.name} и вы`} subtitle={`${v.title} · ${v.place}`} anonymous={self.talent.visibility === "anonymous"} />}
    </div>
  );
}

/** Employer profile: the real working environment, conditions, growth and open roles. */
export function CompanyPage() {
  const { id = "" } = useParams();
  const s = useApp();
  const toggleWishlist = useApp((x) => x.toggleWishlist);
  const e = employerById[id];
  if (!e) return <EmptyState title="Компания не найдена" action={<ButtonLink to="/talent">К подбору</ButtonLink>} />;
  const open = s.vacancies.filter((v) => v.employerId === e.id && v.status === "open" && (!v.internal || s.role !== "learner"));
  const wished = s.profile.talent.wishlistEmployerIds.includes(e.id);
  const isLearner = s.role === "learner";

  return (
    <div className="animate-in">
      <BackLink to="/talent">Talent</BackLink>
      <section className="relative overflow-hidden rounded-[24px] bg-ink">
        <img src={e.photo} alt="" className="absolute inset-0 size-full object-cover opacity-55" />
        <div className="relative flex min-h-[280px] flex-col justify-end gap-3 p-6 text-white md:p-9">
          <p className="text-[13.5px] font-semibold text-white/80">
            {e.kind} · {e.city}
          </p>
          <h1 className="text-[32px] font-extrabold leading-tight tracking-tight md:text-[44px]">{e.name}</h1>
          <p className="max-w-[60ch] text-[15.5px] text-white/90">{e.about}</p>
          {isLearner && (
            <div>
              <Button variant="secondary" icon={wished ? BookmarkCheck : Bookmark} onClick={() => toggleWishlist(e.id)}>
                {wished ? "В списке желаемых" : "Хочу здесь работать"}
              </Button>
            </div>
          )}
        </div>
      </section>
      {isLearner && <p className="mt-2 text-[12.5px] text-ink-subtle">Список желаемых работодателей виден только вам: сообщим, когда здесь откроется подходящая роль.</p>}
      {e.own && !isLearner && <p className="mt-2 text-[12.5px] text-ink-subtle">Так кандидаты видят вашу компанию.</p>}

      <div className="mt-8 grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-3">
        <Panel className="p-5 md:p-6">
          <h2 className="text-[16px] font-bold text-ink">Команда и работа</h2>
          <p className="mt-2 text-[14px] leading-relaxed text-ink-muted">{e.team}</p>
        </Panel>
        <Panel className="p-5 md:p-6">
          <h2 className="text-[16px] font-bold text-ink">Развитие</h2>
          <p className="mt-2 text-[14px] leading-relaxed text-ink-muted">{e.growth}</p>
          {e.usesAcademy && <p className="mt-3 text-[13px] font-semibold text-emerald-700">Адаптация и обучение — в Guestra Academy</p>}
        </Panel>
        <Panel className="p-5 md:p-6">
          <h2 className="text-[16px] font-bold text-ink">Условия</h2>
          <div className="mt-3">
            <PerkList perks={e.perks} />
          </div>
        </Panel>
      </div>

      <section className="mt-8" aria-labelledby="places-t">
        <h2 id="places-t" className="mb-3 text-[19px] font-bold text-ink">
          Объекты
        </h2>
        <ul className="grid gap-3 sm:grid-cols-2">
          {e.places.map((p) => (
            <li key={p.name} className="rounded-[16px] border border-line bg-surface p-4 shadow-card">
              <p className="font-bold text-ink">{p.name}</p>
              <p className="text-[13.5px] text-ink-muted">
                {p.format} · {p.city}
              </p>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-8" aria-labelledby="vac-t">
        <h2 id="vac-t" className="mb-3 text-[19px] font-bold text-ink">
          Открытые вакансии · {open.length}
        </h2>
        {open.length === 0 ? (
          <p className="text-[14px] text-ink-muted">Сейчас открытых ролей нет.</p>
        ) : (
          <ul className="grid gap-3 lg:grid-cols-2">
            {open.map((v) => (
              <li key={v.id}>
                <Link
                  to={isLearner ? `/talent/vacancy/${v.id}` : `/talent?vacancy=${v.id}`}
                  className={cx("flex items-center gap-3.5 rounded-[16px] border border-line bg-surface p-3.5 shadow-card hover:border-line-strong")}
                >
                  <img src={v.photo} alt="" className="size-16 rounded-[12px] object-cover" />
                  <span className="min-w-0">
                    <span className="block truncate font-bold text-ink">{v.title}</span>
                    <span className="block truncate text-[13px] text-ink-muted tabular">
                      {v.place} · {fmtSalary(v)} · {v.schedule}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
