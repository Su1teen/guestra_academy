import { Link } from "react-router";
import { ArrowRight, Briefcase, ChevronRight } from "lucide-react";
import { useApp } from "@/store/store";
import { departments, MANAGER_ID, staff } from "@/data/org";
import { talentSeed } from "@/data/talent";
import { examById } from "@/data/exams";
import { attentionQueue, kpis, skillHeatmap } from "@/engine/business";
import { programProgress } from "@/engine/derive";
import { formatScore } from "@/engine/rubric";
import { ButtonLink, Panel, ProgressBar, SectionTitle, StatusLabel, buttonClass } from "@/ui/primitives";
import { dueLabel, fmtDateTime, plural } from "@/ui/format";
import { Initials, Kpi, deptName, personById, roleTitle, siteName } from "./shared";

export function ManagerHome() {
  const s = useApp();
  const me = staff.find((x) => x.id === MANAGER_ID)!;
  const q = attentionQueue(s);
  const k = kpis(s, {});
  const hm = skillHeatmap(s, {});
  const readiness = departments
    .map((d) => {
      const cells = hm.cells.filter((c) => c.departmentId === d.id);
      const req = cells.reduce((t, c) => t + c.required, 0);
      const conf = cells.reduce((t, c) => t + c.confirmed, 0);
      return { d, req, conf, people: s.people.filter((p) => p.departmentId === d.id).length };
    })
    .filter((x) => x.people > 0);
  const total = q.pending.length + q.overdue.length + q.onboarding.length + q.failed.length;
  const talentCount = talentSeed.length + (s.profile.visibleInTalent ? 1 : 0);

  return (
    <div className="animate-in">
      <section className="hero-aurora mb-7 flex flex-col gap-4 rounded-[22px] border border-line p-5 shadow-card md:flex-row md:items-center md:justify-between md:p-7">
        <div>
          <p className="text-[13px] font-bold text-brand-700">{me.title}</p>
          <h1 className="mt-1 text-[26px] font-extrabold leading-tight tracking-tight text-ink md:text-[32px]">Добрый день, {me.name.split(" ")[0]}</h1>
          <p className="mt-1.5 text-[15px] text-ink-muted">
            {total ? `${total} ${plural(total, "вопрос требует", "вопроса требуют", "вопросов требуют")} решения.` : "Срочных вопросов нет."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <ButtonLink to="/talent" variant="secondary" icon={Briefcase}>
            Таланты и CV · {talentCount}
          </ButtonLink>
          <ButtonLink to="/business" iconRight={ArrowRight}>
            Сотрудники
          </ButtonLink>
        </div>
      </section>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex min-w-0 flex-col gap-8">
          <section aria-labelledby="review">
            <SectionTitle id="review" action={<Link to="/business/review" className="text-[14px] font-semibold text-ink-muted hover:text-ink">Вся очередь</Link>}>
              Ждут проверки
            </SectionTitle>
            {q.pending.length === 0 ? (
              <p className="text-[14px] text-ink-muted">Очередь проверки пуста.</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {q.pending.map((a) => {
                  const p = personById(s.people, a.personId)!;
                  return (
                    <li key={a.id}>
                      <Link to={`/business/review?attempt=${a.id}`} className="flex items-center gap-4 rounded-xl border border-line bg-surface p-4 hover:border-brand-600">
                        <Initials name={p.name} />
                        <span className="min-w-0 flex-1">
                          <span className="block font-semibold">
                            {p.name} · {a.examId} «{examById[a.examId].title}»
                          </span>
                          <span className="block text-[13px] text-ink-muted">{a.pendingReason ?? "Есть неопределённый критерий"}</span>
                          <span className="mt-0.5 block text-[12.5px] text-ink-subtle">Отправлено {fmtDateTime(a.submittedAt)}</span>
                        </span>
                        <span className={buttonClass("primary", "sm", "hidden sm:inline-flex")} aria-hidden>
                          Проверить
                          <ArrowRight className="size-4" />
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section aria-labelledby="overdue">
            <SectionTitle id="overdue">Просроченные назначения</SectionTitle>
            {q.overdue.length === 0 ? (
              <p className="text-[14px] text-ink-muted">Просрочек нет.</p>
            ) : (
              <ul className="flex flex-col divide-y divide-line rounded-xl border border-line bg-surface">
                {q.overdue.map((a) => {
                  const p = personById(s.people, a.assignment.personId)!;
                  return (
                    <li key={a.assignment.id}>
                      <Link to={`/business/people/${p.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-canvas/60">
                        <span className="min-w-0 flex-1">
                          <span className="block font-semibold">
                            {p.name} · {a.program.title}
                          </span>
                          <span className="mt-0.5 flex flex-wrap items-center gap-x-3 text-[13px] text-ink-muted">
                            <StatusLabel status="overdue" label={dueLabel(a.assignment.dueDate)} />
                            <span>
                              {a.done} из {a.total} шагов
                            </span>
                          </span>
                        </span>
                        <ChevronRight className="size-4 text-ink-subtle" aria-hidden />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section aria-labelledby="failed">
            <SectionTitle id="failed">Не сдали экзамен</SectionTitle>
            {q.failed.length === 0 ? (
              <p className="text-[14px] text-ink-muted">Несданных экзаменов нет.</p>
            ) : (
              <ul className="flex flex-col divide-y divide-line rounded-xl border border-line bg-surface">
                {q.failed.map((a) => {
                  const p = personById(s.people, a.personId)!;
                  return (
                    <li key={a.id}>
                      <Link to={`/business/people/${p.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-canvas/60">
                        <span className="min-w-0 flex-1">
                          <span className="block font-semibold">
                            {p.name} · {a.examId} «{examById[a.examId].title}»
                          </span>
                          <span className="mt-0.5 block text-[13px] text-ink-muted">
                            {formatScore(a.score)} при проходном {examById[a.examId].passScore} · {fmtDateTime(a.submittedAt)}
                          </span>
                        </span>
                        <ChevronRight className="size-4 text-ink-subtle" aria-hidden />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section aria-labelledby="onb">
            <SectionTitle id="onb">Адаптация</SectionTitle>
            {q.onboarding.length === 0 ? (
              <p className="text-[14px] text-ink-muted">Новых сотрудников на адаптации нет.</p>
            ) : (
              <ul className="flex flex-col divide-y divide-line rounded-xl border border-line bg-surface">
                {q.onboarding.map((p) => {
                  const progs = s.assignments.filter((a) => a.personId === p.id && !a.removed).map((a) => programProgress(s, p.id, a.programId));
                  const done = progs.reduce((t, x) => t + x.done, 0);
                  const all = progs.reduce((t, x) => t + x.total, 0);
                  return (
                    <li key={p.id}>
                      <Link to={`/business/people/${p.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-canvas/60">
                        <Initials name={p.name} />
                        <span className="min-w-0 flex-1">
                          <span className="block font-semibold">{p.name}</span>
                          <span className="block text-[13px] text-ink-muted">
                            {roleTitle(p.roleProfileId)} · {siteName(p.siteId)}
                          </span>
                        </span>
                        <span className="w-28 shrink-0 text-right text-[13px] text-ink-muted">
                          {all ? (
                            <>
                              <ProgressBar value={(done / all) * 100} label={`Адаптация ${p.name}`} />
                              <span className="mt-1 block tabular">
                                {done} из {all} шагов
                              </span>
                            </>
                          ) : (
                            "нет назначений"
                          )}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>

        <aside className="flex flex-col gap-6">
          <Panel className="p-5">
            <h2 className="text-[15px] font-bold">Показатели · обе площадки</h2>
            <div className="mt-4 grid gap-5">
              <Kpi label="Обязательное обучение завершено" value={k.completion.value} sub={`${k.completion.num} из ${k.completion.den} назначений`} />
              <Kpi label="Экзамены сданы" value={k.passRate.value} sub={`${k.passRate.num} из ${k.passRate.den} проверенных попыток`} />
              <Kpi label="Навыки ролей подтверждены" value={k.coverage.value} sub={`${k.coverage.num} из ${k.coverage.den} пар «сотрудник — навык»`} />
            </div>
            <ButtonLink to="/intelligence" variant="secondary" className="mt-5 w-full" iconRight={ArrowRight}>
              Открыть аналитику
            </ButtonLink>
          </Panel>
          <Panel className="p-5">
            <h2 className="text-[15px] font-bold">Готовность подразделений</h2>
            <p className="mt-1 text-[12.5px] text-ink-subtle">Доля подтверждённых навыков, обязательных по роли</p>
            <ul className="mt-3 flex flex-col gap-3">
              {readiness.map((r) => (
                <li key={r.d.id}>
                  <Link to={`/business?dept=${r.d.id}`} className="block rounded-md hover:bg-canvas/60">
                    <span className="flex items-baseline justify-between gap-3 text-[14px]">
                      <span className="font-semibold">{deptName(r.d.id)}</span>
                      <span className="tabular text-ink-muted">
                        {r.conf} из {r.req}
                      </span>
                    </span>
                    <ProgressBar value={r.req ? (r.conf / r.req) * 100 : 0} label={`Готовность ${r.d.name}`} className="mt-1.5" />
                  </Link>
                </li>
              ))}
            </ul>
          </Panel>
        </aside>
      </div>
    </div>
  );
}
