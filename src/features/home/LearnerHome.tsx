import { Link } from "react-router";
import { ArrowRight, Award, BookOpen, Calendar, ChevronRight, FileCheck2, Gamepad2, Search } from "lucide-react";
import { useApp } from "@/store/store";
import { LEARNER_ID, people, roleProfiles, sites } from "@/data/org";
import { examById } from "@/data/exams";
import { skillById } from "@/data/skills";
import {
  activeAssignments,
  assignmentState,
  examAvailability,
  learnerRecommendations,
  programById,
  programProgress,
  roleCoverage,
  skillStates,
  weekActivity,
} from "@/engine/derive";
import { competencyHexagon, roleReadiness } from "@/engine/rating";
import { pendingAcksFor } from "@/engine/sop";
import { vacancies } from "@/data/hiring";
import { ButtonLink, EmptyState, Panel, ProgressBar, SectionTitle, SkillStatusLabel, StatusLabel, cx } from "@/ui/primitives";
import { dueLabel, fmtDate, plural } from "@/ui/format";
import { activityInfo, Cover } from "../common";
import { CompetencyHexagon } from "../skills/CompetencyHexagon";

export function LearnerHome() {
  const s = useApp();
  const me = people.find((p) => p.id === LEARNER_ID)!;
  const site = sites.find((x) => x.id === me.siteId)!;
  const cov = roleCoverage(s, LEARNER_ID);
  const { axes } = competencyHexagon(s, LEARNER_ID);
  const week = weekActivity(s, LEARNER_ID);
  const acks = pendingAcksFor(s, LEARNER_ID);
  const targetRoleId = s.profile.targetRoleId ?? "rp-fos";
  const goal = roleReadiness(skillStates(s, LEARNER_ID), targetRoleId);
  const goalVacancy = vacancies.find((v) => v.internal && v.roleProfileId === targetRoleId && v.status === "open");
  const updateProfile = useApp((x) => x.updateProfile);

  const mine = activeAssignments(s, LEARNER_ID)
    .map((a) => assignmentState(s, a))
    .sort((a, b) => a.assignment.dueDate.localeCompare(b.assignment.dueDate));
  const myPrograms = activeAssignments(s, LEARNER_ID).map((a) => ({ a, p: programProgress(s, LEARNER_ID, a.programId) }));
  const open = mine.filter((a) => a.status !== "completed" || a.exam.status !== "passed");
  const current = open.find((a) => a.next) ?? null;
  const next = current?.next ? activityInfo(current.next, s.lessons) : null;
  const nextLesson = current?.next?.kind === "lesson" ? s.lessons.find((l) => l.id === current.next!.id) : undefined;
  const cover = nextLesson?.cover ?? current?.program.cover;

  const today = open.flatMap((a) => {
    const rows = a.activities
      .filter((x) => x.status !== "completed")
      .map((x) => ({ key: a.assignment.id + x.id, act: x, due: a.assignment.dueDate, overdue: a.overdue, program: a.program.title }));
    if (a.exam.status !== "passed")
      rows.push({ key: a.assignment.id + a.exam.id, act: a.exam, due: a.assignment.dueDate, overdue: a.overdue, program: a.program.title });
    return rows;
  });

  const recs = learnerRecommendations(s, LEARNER_ID)
    .filter((r) => !today.some((t) => t.act.id === r.id))
    .slice(0, 2);

  const passedCerts = s.attempts
    .filter((a) => a.personId === LEARNER_ID && a.status === "passed")
    .sort((a, b) => (b.submittedAt ?? "").localeCompare(a.submittedAt ?? ""));

  const firstName = s.profile.fullName.split(" ")[0];
  const goalPct = Math.round((goal.confirmed / Math.max(1, goal.total)) * 100);

  return (
    <div className="animate-in">
      <header className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-[12.5px] font-bold uppercase tracking-[0.06em] text-brand-900">
            {cov.profile?.title} · {site.name}
          </p>
          <h1 className="mt-1 text-[26px] font-extrabold leading-tight tracking-tight text-ink md:text-[30px]">Добрый день, {firstName}</h1>
          <p className="mt-1 text-[14.5px] text-ink-muted">
            Готовность к роли: подтверждено {cov.confirmed} из {cov.total} навыков.{" "}
            {today.length > 0 ? `В плане ${today.length} ${plural(today.length, "шаг", "шага", "шагов")}.` : "Назначенный план выполнен."}
          </p>
        </div>
        <div className="flex items-center gap-3" aria-label={`Активность на этой неделе: ${week.activeDays} из 7 дней`}>
          <span className="hidden text-[12.5px] font-semibold text-ink-subtle sm:inline">Эта неделя</span>
          <ol className="flex gap-1">
            {week.days.map((d) => (
              <li
                key={d.date}
                title={`${d.label}: ${d.count ? `${d.count} ${plural(d.count, "действие", "действия", "действий")}` : d.future ? "впереди" : "нет активности"}`}
                className={cx(
                  "grid size-7 place-items-center rounded-full text-[11px] font-bold",
                  d.count > 0 ? "bg-brand-900 text-white" : d.future ? "border border-dashed border-line text-ink-subtle" : "border border-line bg-surface text-ink-subtle",
                )}
              >
                {d.label}
              </li>
            ))}
          </ol>
        </div>
      </header>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-7 xl:grid-cols-[minmax(0,1fr)_360px]">
        {/* MAIN LEFT COLUMN */}
        <div className="flex min-w-0 flex-col gap-8">
          {acks.length > 0 && (
            <section aria-labelledby="attention-title" className="rounded-[18px] border border-warning/40 bg-warning-soft/40 p-5">
              <h2 id="attention-title" className="flex items-center gap-2 text-[15.5px] font-bold text-ink">
                <FileCheck2 className="size-4.5 text-warning-ink" aria-hidden />
                Ознакомьтесь с обновлёнными стандартами
              </h2>
              <ul className="mt-3 flex flex-col gap-2">
                {acks.map((d) => (
                  <li key={d.id}>
                    <Link to={`/standards/${d.id}`} className="group flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-[14px]">
                      <span className="font-semibold text-ink group-hover:text-brand-900">
                        {d.code} v{d.version} · {d.title}
                      </span>
                      <span className="text-[12.5px] text-ink-muted">{d.ackDueDate ? `подтвердить до ${fmtDate(d.ackDueDate, true)}` : "подтвердить"}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}


          {current && next ? (
            <section aria-labelledby="next-title" className="card-interactive overflow-hidden">
              <div className="grid md:grid-cols-[minmax(0,400px)_minmax(0,1fr)]">
                <div className="relative aspect-[16/10] overflow-hidden bg-surface-muted md:aspect-auto md:min-h-[260px]">
                  {cover && <Cover src={cover} alt={nextLesson?.coverAlt ?? ""} priority className="transition-transform duration-700 hover:scale-[1.03]" />}
                  <span className="absolute left-3.5 top-3.5 rounded-full bg-surface/94 px-3 py-1 text-[12px] font-bold text-brand-900 shadow-sm backdrop-blur-sm">
                    Продолжить обучение
                  </span>
                </div>
                <div className="flex flex-col justify-between p-6 md:p-7">
                  <div>
                    <p className="text-[12.5px] font-semibold text-brand-900">
                      {current.program.title} · {next.meta}
                    </p>
                    <h2 id="next-title" className="mt-1.5 text-[22px] font-extrabold leading-snug text-ink md:text-[25px]">
                      {next.title}
                    </h2>
                    {nextLesson?.summary && (
                      <p className="mt-2 line-clamp-2 text-[14px] leading-relaxed text-ink-muted">{nextLesson.summary}</p>
                    )}
                  </div>

                  <div className="mt-6">
                    <div className="flex items-baseline justify-between text-[12.5px] text-ink-subtle tabular">
                      <span className="font-semibold text-ink">
                        Шаг {current.done + 1} из {current.total} ({current.percent}%)
                      </span>
                      <span className={cx("inline-flex items-center gap-1", current.overdue && "font-semibold text-danger")}>
                        <Calendar className="size-3.5" aria-hidden />
                        {dueLabel(current.assignment.dueDate)}
                      </span>
                    </div>
                    <ProgressBar value={current.percent} label={`Прогресс программы ${current.program.title}`} className="mt-2 h-2" />
                    <div className="mt-5 flex flex-wrap items-center gap-3">
                      <ButtonLink to={next.to} size="lg" iconRight={ArrowRight}>
                        Продолжить
                      </ButtonLink>
                      <ButtonLink to={`/learning/program/${current.program.id}`} variant="secondary" size="lg">
                        Программа курса
                      </ButtonLink>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          ) : (
            <EmptyState
              icon={BookOpen}
              title="Все текущие программы завершены"
              text="Выберите новый курс в каталоге или пройдите практическую симуляцию."
              action={<ButtonLink to="/learning">Открыть каталог</ButtonLink>}
            />
          )}

          {/* 2. Active Enrolled Programs (Coursera "In Progress" Grid) */}
          {myPrograms.length > 0 && (
            <section aria-labelledby="my-programs-home">
              <SectionTitle
                id="my-programs-home"
                action={
                  <Link to="/learning" className="text-[13.5px] font-semibold text-brand-900 hover:underline">
                    Все программы →
                  </Link>
                }
              >
                Мои программы
              </SectionTitle>
              <ul className="grid gap-4 md:grid-cols-2">
                {myPrograms.map(({ a, p }) => (
                  <li key={a.id} className="min-w-0">
                    <Link to={`/learning/program/${p.program.id}`} className="card-interactive flex h-full min-w-0 items-center gap-4 p-4">
                      <span className="size-16 shrink-0 overflow-hidden rounded-xl bg-surface-muted">
                        <Cover src={p.program.cover} alt="" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center justify-between gap-2">
                          <span className="truncate text-[15px] font-bold text-ink">{p.program.title}</span>
                          <span className="shrink-0 text-[12px] font-bold text-brand-900 tabular">{p.percent}%</span>
                        </span>
                        <span className="mt-0.5 block text-[12.5px] text-ink-muted">
                          {p.done} из {p.total} шагов · {p.status === "completed" ? (p.exam.status === "passed" ? "сертификат получен" : "остался экзамен") : dueLabel(a.dueDate)}
                        </span>
                        <ProgressBar value={p.percent} label={`Прогресс ${p.program.title}`} className="mt-2.5 h-1.5" />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* 3. Today's Schedule */}
          <section aria-labelledby="today-title">
            <SectionTitle
              id="today-title"
              action={
                <span className="text-[13px] font-medium text-ink-subtle tabular">
                  {today.length} {plural(today.length, "задача", "задачи", "задач")}
                </span>
              }
            >
              План на сегодня
            </SectionTitle>
            {today.length === 0 ? (
              <Panel className="px-5 py-6 text-sm text-ink-muted">Все назначенные задачи выполнены.</Panel>
            ) : (
              <Panel className="overflow-hidden">
                <ul className="divide-y divide-line">
                  {today.map((row) => {
                    const info = activityInfo(row.act, s.lessons);
                    const Icon = info.icon;
                    const locked = row.act.kind === "exam" ? examAvailability(s, LEARNER_ID, row.act.id).locked : null;
                    return (
                      <li key={row.key}>
                        <Link to={info.to} className="group flex items-center gap-4 px-5 py-3.5 transition-colors hover:bg-surface-sunken/80">
                          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-900 transition-colors group-hover:bg-brand-100" aria-hidden>
                            <Icon className="size-[17px]" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[14.5px] font-bold text-ink group-hover:text-brand-900">{info.title}</span>
                            <span className="mt-0.5 block truncate text-[12.5px] text-ink-subtle">
                              {info.kindLabel} · {row.program}
                            </span>
                            <span className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 sm:hidden">
                              {locked ? (
                                <StatusLabel status="locked" className="text-[12px]" />
                              ) : (
                                <StatusLabel status={row.act.status === "not_started" ? "not_started" : (row.act.status as never)} className="text-[12px]" />
                              )}
                            </span>
                          </span>
                          <span className="hidden shrink-0 text-right sm:block">
                            {locked ? (
                              <StatusLabel status="locked" />
                            ) : (
                              <StatusLabel status={row.act.status === "not_started" ? "not_started" : (row.act.status as never)} />
                            )}
                            {row.act.kind === "exam" && (
                              <span className={cx("mt-0.5 block text-[12px]", row.overdue ? "font-semibold text-danger" : "text-ink-subtle")}>{dueLabel(row.due)}</span>
                            )}
                          </span>
                          <ChevronRight className="size-4 shrink-0 text-ink-subtle transition-transform group-hover:translate-x-0.5 group-hover:text-brand-900" aria-hidden />
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </Panel>
            )}
          </section>

          {recs.length > 0 && (
            <section aria-labelledby="recs-title">
              <SectionTitle id="recs-title">Закрыть пробелы</SectionTitle>
              <div className="grid gap-3 sm:grid-cols-2">
                {recs.map((r) => (
                  <Link key={r.id} to={r.to} className="card-interactive flex min-w-0 items-center gap-3.5 p-4">
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-900">
                      <Gamepad2 className="size-5" aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[11.5px] font-bold text-ink-subtle">{r.kind === "practice" ? "Тренировка" : r.kind === "exam" ? "Экзамен" : "Материал"}</span>
                      <span className="block truncate text-[14.5px] font-bold text-ink">{r.title}</span>
                      <span className="block truncate text-[12.5px] text-ink-muted">{r.reason}</span>
                    </span>
                    <ChevronRight className="size-4 shrink-0 text-ink-subtle" aria-hidden />
                  </Link>
                ))}
              </div>
            </section>
          )}

          <Link to="/standards" className="card-interactive flex items-center gap-3.5 p-4">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-surface-sunken text-ink-muted">
              <Search className="size-5" aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[14.5px] font-bold text-ink">Вопрос по работе?</span>
              <span className="block text-[12.5px] text-ink-muted">Ответ из утверждённых стандартов с указанием пункта</span>
            </span>
            <ChevronRight className="size-4 shrink-0 text-ink-subtle" aria-hidden />
          </Link>
        </div>

        {/* RIGHT RAIL (Coursera Learner Rail) */}
        <aside className="flex flex-col gap-5">
          <Panel className="p-5" aria-labelledby="skills-title">
            <div className="flex items-baseline justify-between gap-3">
              <h2 id="skills-title" className="text-[16px] font-bold text-ink">
                Навыки текущей роли
              </h2>
              <Link to="/skills" className="text-[13px] font-semibold text-brand-900 hover:underline">
                Профиль →
              </Link>
            </div>
            <div className="mt-4 flex items-center gap-4 border-b border-line pb-4">
              <CompetencyHexagon axes={axes} compact className="size-20" />
              <p className="text-[13px] leading-snug text-ink-muted">
                <span className="block text-[24px] font-extrabold leading-none text-ink tabular">
                  {cov.confirmed}/{cov.total}
                </span>
                подтверждено экзаменом
              </p>
            </div>
            <ul className="mt-4 flex flex-col gap-2.5">
              {cov.required.map((r) => (
                <li key={r.skillId} className="flex items-center justify-between gap-2 text-[13px]">
                  <span className="min-w-0 truncate text-ink-muted">{skillById[r.skillId].name}</span>
                  <SkillStatusLabel status={r.status} className="shrink-0 text-[12px]" />
                </li>
              ))}
            </ul>
          </Panel>

          {/* Widget 2: Coursera Accomplishments / Certificates */}
          <Panel className="p-5">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="text-[16px] font-bold text-ink">Мои сертификаты</h2>
              <Link to="/skills?tab=certificates" className="text-[13px] font-semibold text-brand-900 hover:underline">
                Все ({passedCerts.length})
              </Link>
            </div>
            {passedCerts.length === 0 ? (
              <p className="mt-3 text-[13.5px] text-ink-muted">Сдайте итоговый экзамен программы, чтобы получить первый сертификат.</p>
            ) : (
              <ul className="mt-3 flex flex-col gap-2.5">
                {passedCerts.slice(0, 2).map((cert) => {
                  const ex = examById[cert.examId];
                  const prog = ex.programId ? programById[ex.programId] : undefined;
                  return (
                    <li key={cert.id}>
                      <Link
                        to={`/skills/credential/${cert.id}`}
                        className="group flex items-start gap-3 rounded-xl border border-line bg-surface-sunken/60 p-3 transition-colors hover:border-brand-100 hover:bg-brand-50/50"
                      >
                        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-brass-soft text-brass-ink">
                          <Award className="size-4" aria-hidden />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[13.5px] font-bold text-ink group-hover:text-brand-900">
                            {prog?.title ?? ex.title}
                          </span>
                          <span className="block text-[12px] text-ink-subtle">
                            {Math.round(cert.score ?? 0)}/100 · {fmtDate(cert.submittedAt, true)}
                          </span>
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>

          <Panel className="p-5" aria-labelledby="goal-title">
            <h2 id="goal-title" className="text-[16px] font-bold text-ink">
              Карьерная цель
            </h2>
            <label className="mt-3 block text-[12.5px] font-semibold text-ink-subtle" htmlFor="goal-role">
              Целевая роль
            </label>
            <select
              id="goal-role"
              value={targetRoleId}
              onChange={(e) => updateProfile({ targetRoleId: e.target.value })}
              className="mt-1 h-10 w-full rounded-[9px] border border-line-strong bg-surface px-3 text-[14px] font-semibold text-ink"
            >
              {roleProfiles
                .filter((r) => r.id !== me.roleProfileId)
                .map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.title}
                  </option>
                ))}
            </select>
            <p className="mt-3 text-[13px] text-ink-muted tabular">
              Подтверждено {goal.confirmed} из {goal.total} требований роли
            </p>
            <ProgressBar value={goalPct} label="Готовность к целевой роли" className="mt-2 h-2" />
            {goal.gaps.length > 0 && (
              <p className="mt-3 text-[13px] text-ink-muted">
                Не хватает: {goal.gaps.slice(0, 3).map((g) => skillById[g.skillId].name.toLowerCase()).join(", ")}
                {goal.gaps.length > 3 ? ` и ещё ${goal.gaps.length - 3}` : ""}.
              </p>
            )}
            <Link to="/careers" className="mt-4 flex items-center justify-between border-t border-line pt-3.5 text-[13.5px] font-semibold text-brand-900 hover:text-brand-800">
              <span>{goalVacancy ? "Открыта внутренняя вакансия" : "Вакансии и план развития"}</span>
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          </Panel>
        </aside>
      </div>
    </div>
  );
}
