import { Link } from "react-router";
import { ArrowRight, Award, BookOpen, Calendar, ChevronRight, Flame, Gamepad2, TrendingUp } from "lucide-react";
import { useApp } from "@/store/store";
import { LEARNER_ID, people, sites } from "@/data/org";
import { examById } from "@/data/exams";
import { skillById } from "@/data/skills";
import {
  activeAssignments,
  assignmentState,
  examAvailability,
  learnerRecommendations,
  lessonStatus,
  programById,
  programProgress,
  roleCoverage,
} from "@/engine/derive";
import { competencyHexagon, ratingSummary } from "@/engine/rating";
import { ButtonLink, EmptyState, Panel, ProgressBar, SectionTitle, SkillStatusLabel, StatusLabel, cx } from "@/ui/primitives";
import { dueLabel, fmtDate, formatLabel, levelLabel, plural } from "@/ui/format";
import { activityInfo, Cover } from "../common";
import { CompetencyHexagon } from "../skills/CompetencyHexagon";

const WEEK_DAYS = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];

export function LearnerHome() {
  const s = useApp();
  const me = people.find((p) => p.id === LEARNER_ID)!;
  const site = sites.find((x) => x.id === me.siteId)!;
  const cov = roleCoverage(s, LEARNER_ID);
  const { axes } = competencyHexagon(s, LEARNER_ID);
  const rating = ratingSummary(s, LEARNER_ID);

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

  // Discovery lessons (Coursera "Explore / Recommended courses" visual row)
  const discoverLessons = s.lessons
    .filter((l) => l.status === "published" && lessonStatus(s, LEARNER_ID, l.id) !== "completed" && l.id !== current?.next?.id)
    .slice(0, 3);

  const passedCerts = s.attempts
    .filter((a) => a.personId === LEARNER_ID && a.status === "passed")
    .sort((a, b) => (b.submittedAt ?? "").localeCompare(a.submittedAt ?? ""));

  const firstName = s.profile.fullName.split(" ")[0];
  const completedLessonsCount = Object.values(s.progress[LEARNER_ID] ?? {}).filter((x) => x.status === "completed").length;
  const completedSimCount = s.runs.filter((r) => r.personId === LEARNER_ID && r.finishedAt).length;
  const weeklyDone = Math.min(5, completedLessonsCount + Math.min(2, completedSimCount));
  const activeDayCount = Math.min(7, Math.max(2, weeklyDone));
  const rolePct = Math.round((cov.confirmed / Math.max(1, cov.total)) * 100);

  return (
    <div className="animate-in">
      {/* Coursera-style Welcome + Weekly Learning Goal Bar */}
      <header className="mb-6 flex flex-col gap-4 rounded-[18px] border border-line bg-surface p-5 shadow-card lg:flex-row lg:items-center lg:justify-between lg:px-7">
        <div>
          <p className="text-[12.5px] font-bold uppercase tracking-[0.06em] text-brand-900">
            {cov.profile?.title} · {site.name}
          </p>
          <h1 className="mt-1 text-[26px] font-extrabold leading-tight tracking-tight text-ink md:text-[30px]">
            С возвращением, {firstName}
          </h1>
          <p className="mt-1 text-[14.5px] text-ink-muted">
            {today.length > 0
              ? `У вас ${today.length} ${plural(today.length, "активное задание", "активных задания", "активных заданий")} и ${myPrograms.length} ${plural(myPrograms.length, "программа", "программы", "программ")} в работе.`
              : "Все назначенные задания выполнены! Можно выбрать новый курс или подготовиться к следующему сертификату."}
          </p>
        </div>

        {/* Coursera Weekly Goal Widget */}
        <div className="flex flex-col gap-2.5 rounded-2xl border border-line bg-surface-sunken px-4 py-3.5 sm:flex-row sm:items-center sm:gap-5">
          <div>
            <div className="flex items-center gap-1.5 text-[12.5px] font-bold text-ink">
              <Flame className="size-4 text-brand-900" aria-hidden />
              <span>Цель недели: {weeklyDone} из 5 шагов</span>
            </div>
            <p className="mt-0.5 text-[12px] text-ink-subtle">Уроки, тренажёры и тесты засчитываются автоматически</p>
          </div>
          <div className="flex items-center gap-1.5" aria-label={`Активных дней на неделе: ${activeDayCount} из 7`}>
            {WEEK_DAYS.map((day, idx) => {
              const hit = idx < activeDayCount;
              return (
                <span
                  key={day}
                  className={cx(
                    "grid size-7 place-items-center rounded-full text-[11px] font-bold",
                    hit ? "bg-brand-900 text-white" : "border border-line bg-surface text-ink-subtle",
                  )}
                >
                  {day}
                </span>
              );
            })}
          </div>
        </div>
      </header>

      <div className="grid gap-7 xl:grid-cols-[minmax(0,1fr)_360px]">
        {/* MAIN LEFT COLUMN */}
        <div className="flex min-w-0 flex-col gap-8">
          {/* 1. Continue Learning Hero Card */}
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

          {/* 4. Coursera Visual Discovery Feed: Courses & Practice for Your Role */}
          <section aria-labelledby="discover-title">
            <SectionTitle
              id="discover-title"
              action={
                <Link to="/learning" className="text-[13.5px] font-semibold text-brand-900 hover:underline">
                  Весь каталог →
                </Link>
              }
            >
              Рекомендовано для вашей роли
            </SectionTitle>
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {discoverLessons.map((l) => (
                <li key={l.id}>
                  <Link to={`/learning/lesson/${l.id}`} className="card-interactive group flex h-full flex-col overflow-hidden">
                    <div className="relative aspect-[16/10] overflow-hidden bg-surface-muted">
                      <Cover src={l.cover} alt={l.coverAlt} position={l.coverPosition} className="transition-transform duration-500 group-hover:scale-[1.04]" />
                      <span className="absolute left-2.5 top-2.5 rounded-full bg-surface/92 px-2.5 py-0.5 text-[11px] font-semibold text-ink backdrop-blur-sm">
                        {formatLabel[l.format]}
                      </span>
                    </div>
                    <div className="flex flex-1 flex-col p-4">
                      <p className="text-[11.5px] font-semibold text-brand-900">
                        {l.section} · {levelLabel[l.level]}
                      </p>
                      <h3 className="mt-1 text-[15px] font-bold leading-snug text-ink group-hover:text-brand-900">{l.title}</h3>
                      <p className="mt-1 line-clamp-2 text-[12.5px] text-ink-muted">{l.summary}</p>
                      <span className="mt-auto pt-3 text-[12px] font-medium text-ink-subtle">
                        {l.format === "article" ? `${l.minutes} мин чтения` : "Видеоурок"}
                      </span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>

            {recs.length > 0 && (
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {recs.map((r) => (
                  <Link key={r.id} to={r.to} className="card-interactive flex min-w-0 items-center gap-3.5 p-4">
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-700">
                      <Gamepad2 className="size-5" aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[11.5px] font-bold text-emerald-700">
                        {r.kind === "practice" ? "Практика · до +24 к рейтингу" : r.kind === "exam" ? "Экзамен · до +65 к рейтингу" : "Урок · +10 к рейтингу"}
                      </span>
                      <span className="block truncate text-[14.5px] font-bold text-ink">{r.title}</span>
                      <span className="block truncate text-[12.5px] text-ink-muted">{r.reason}</span>
                    </span>
                    <ChevronRight className="size-4 shrink-0 text-ink-subtle" aria-hidden />
                  </Link>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* RIGHT RAIL (Coursera Learner Rail) */}
        <aside className="flex flex-col gap-5">
          {/* Widget 1: Profile & Rating */}
          <Panel className="p-5" aria-labelledby="skills-title">
            <div className="flex items-baseline justify-between gap-3">
              <h2 id="skills-title" className="text-[16px] font-bold text-ink">
                Профиль и рейтинг
              </h2>
              <Link to="/skills" className="text-[13px] font-semibold text-brand-900 hover:underline">
                Подробнее →
              </Link>
            </div>

            <div className="mt-4 flex items-center gap-4 border-b border-line pb-4">
              <CompetencyHexagon axes={axes} compact className="size-20" />
              <div className="min-w-0">
                <p className="text-[26px] font-extrabold leading-none text-ink tabular">
                  {rating.score}
                  <span className="ml-1 text-[13px] font-medium text-ink-subtle">/1000</span>
                </p>
                <p className="mt-1 text-[13px] font-bold text-brand-900">{rating.level}</p>
                <p className="mt-1 inline-flex items-center gap-1 text-[12px] font-semibold text-emerald-700 tabular">
                  <TrendingUp className="size-3.5" aria-hidden />
                  {rating.delta30d >= 0 ? `+${rating.delta30d}` : rating.delta30d} за 30 дней
                </p>
              </div>
            </div>

            <ul className="mt-4 flex flex-col gap-2.5">
              {cov.required.slice(0, 5).map((r) => (
                <li key={r.skillId} className="flex items-center justify-between gap-2 text-[13px]">
                  <span className="min-w-0 truncate text-ink-muted">{skillById[r.skillId].name}</span>
                  <span className="flex shrink-0 items-center gap-2">
                    {r.score !== null ? (
                      <span className="font-bold text-ink tabular">{r.score}</span>
                    ) : (
                      <SkillStatusLabel status={r.status} className="text-[12px]" />
                    )}
                  </span>
                </li>
              ))}
            </ul>

            <Link
              to="/skills?tab=cv"
              className="mt-4 flex items-center justify-between border-t border-line pt-3.5 text-[13.5px] font-semibold text-brand-900 hover:text-brand-800"
            >
              <span>Профиль, рейтинг и резюме</span>
              <ArrowRight className="size-4" aria-hidden />
            </Link>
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

          {/* Widget 3: Career Milestone */}
          <Panel className="hero-aurora p-5">
            <p className="text-[11.5px] font-bold uppercase tracking-[0.06em] text-brand-900">Карьерная цель</p>
            <h2 className="mt-1 text-[15.5px] font-bold text-ink">Senior Front Office / Supervisor</h2>
            <p className="mt-1 text-[13px] text-ink-muted">
              Подтверждено {cov.confirmed} из {cov.total} обязательных навыков роли ({rolePct}%).
            </p>
            <ProgressBar value={rolePct} label="Готовность к следующей ступени" className="mt-3 h-2" />
            <div className="mt-4 flex items-center justify-between text-[13px]">
              <Link to="/assessment" className="font-semibold text-brand-900 hover:underline">
                К экзаменам →
              </Link>
              <Link to="/talent" className="font-semibold text-ink-muted hover:text-ink">
                Каталог талантов
              </Link>
            </div>
          </Panel>
        </aside>
      </div>
    </div>
  );
}
