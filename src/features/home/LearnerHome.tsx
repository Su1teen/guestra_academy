import { Link } from "react-router";
import { ArrowRight, Award, BookOpen, Briefcase, ChevronRight, FileText, TrendingUp } from "lucide-react";
import { useApp } from "@/store/store";
import { LEARNER_ID, people, sites } from "@/data/org";
import { skillById } from "@/data/skills";
import {
  activeAssignments,
  assignmentState,
  examAvailability,
  learnerRecommendations,
  roleCoverage,
} from "@/engine/derive";
import { competencyHexagon, ratingSummary } from "@/engine/rating";
import { ButtonLink, EmptyState, Panel, ProgressBar, SectionTitle, SkillStatusLabel, StatusLabel, cx } from "@/ui/primitives";
import { dueLabel, plural } from "@/ui/format";
import { activityInfo, Cover } from "../common";
import { CompetencyHexagon } from "../skills/CompetencyHexagon";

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
    .slice(0, 3);
  const firstName = s.profile.fullName.split(" ")[0];
  const certsCount = s.attempts.filter((a) => a.personId === LEARNER_ID && a.status === "passed").length;

  return (
    <div className="animate-in">
      {/* Welcoming Coursera × Apple Hero Banner */}
      <section className="hero-aurora mb-7 flex flex-col gap-5 rounded-[22px] border border-line p-5 shadow-card md:flex-row md:items-center md:justify-between md:p-7">
        <div>
          <p className="text-[13px] font-bold text-brand-700">
            {cov.profile?.title} · {site.name}
          </p>
          <h1 className="mt-1 text-[26px] font-extrabold leading-tight tracking-tight text-ink md:text-[32px]">
            Привет, {firstName}
          </h1>
          <p className="mt-1.5 text-[14.5px] text-ink-muted">
            {today.length > 0
              ? `На сегодня запланировано ${today.length} ${plural(today.length, "задание", "задания", "заданий")} — продолжайте в удобном темпе.`
              : "Все назначенные задания выполнены! Можно выбрать новый курс или обновить своё CV."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            to="/skills"
            className="flex items-center gap-3 rounded-2xl border border-emerald-100 bg-surface px-4 py-2.5 shadow-sm transition-all hover:border-emerald-300 hover:shadow-card"
          >
            <span className="grid size-10 place-items-center rounded-xl bg-emerald-50 text-emerald-600">
              <TrendingUp className="size-5" aria-hidden />
            </span>
            <div>
              <span className="block text-[11.5px] font-semibold text-ink-subtle">Ваш рейтинг</span>
              <span className="block text-[18px] font-extrabold leading-tight text-ink tabular">
                {rating.score} <span className="text-[12px] font-semibold text-emerald-600">· {rating.level}</span>
              </span>
            </div>
          </Link>
          <ButtonLink to="/skills?tab=cv" variant="secondary" icon={FileText}>
            Моё CV
          </ButtonLink>
        </div>
      </section>

      <div className="grid gap-7 lg:grid-cols-[minmax(0,1fr)_350px] lg:gap-8">
        <div className="flex min-w-0 flex-col gap-8">
          {/* Next action — single primary CTA */}
          {current && next ? (
            <section aria-labelledby="next-title" className="card-interactive overflow-hidden">
              <div className="grid md:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
                <div className="relative aspect-[16/10] overflow-hidden bg-surface-muted md:aspect-auto md:min-h-[270px]">
                  {cover && <Cover src={cover} alt={nextLesson?.coverAlt ?? ""} priority className="transition-transform duration-500 hover:scale-[1.03]" />}
                  <span className="absolute left-3.5 top-3.5 rounded-full bg-surface/92 px-3 py-1 text-[12px] font-bold text-brand-900 shadow-sm backdrop-blur-sm">
                    Следующий шаг
                  </span>
                </div>
                <div className="flex flex-col p-5 md:p-6">
                  <p className="text-[12.5px] font-bold uppercase tracking-[0.06em] text-emerald-700">{next.kindLabel}</p>
                  <h2 id="next-title" className="mt-1.5 text-[21px] font-extrabold leading-snug text-ink md:text-[23px]">
                    {next.title}
                  </h2>
                  <p className="mt-1.5 text-[14px] text-ink-muted">{next.meta}</p>
                  <div className="mt-5 rounded-xl bg-surface-sunken p-3.5">
                    <div className="flex items-baseline justify-between gap-3 text-[13px]">
                      <span className="min-w-0 truncate font-bold text-ink">{current.program.title}</span>
                      <span className="shrink-0 font-semibold text-ink-muted tabular">
                        {current.done} из {current.total}
                      </span>
                    </div>
                    <ProgressBar value={current.percent} label={`Прогресс программы ${current.program.title}`} className="mt-2" />
                    <p className={cx("mt-2 text-[12.5px] font-medium", current.overdue ? "font-semibold text-danger" : "text-ink-subtle")}>
                      {dueLabel(current.assignment.dueDate)}
                    </p>
                  </div>
                  <div className="mt-auto pt-5">
                    <ButtonLink to={next.to} size="lg" iconRight={ArrowRight} className="w-full md:w-auto">
                      Продолжить
                    </ButtonLink>
                  </div>
                </div>
              </div>
            </section>
          ) : (
            <EmptyState
              icon={BookOpen}
              title="Все текущие программы завершены"
              text="Выберите новый курс в каталоге или перейдите к симуляциям, чтобы повысить рейтинг."
              action={<ButtonLink to="/learning">Открыть каталог</ButtonLink>}
            />
          )}

          {/* Today */}
          <section aria-labelledby="today-title">
            <SectionTitle
              id="today-title"
              action={
                <span className="rounded-full bg-surface-muted px-2.5 py-0.5 text-[12.5px] font-bold text-ink-muted tabular">
                  {today.length} {plural(today.length, "задача", "задачи", "задач")}
                </span>
              }
            >
              Сегодня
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
                        <Link to={info.to} className="group flex items-center gap-3.5 px-4 py-3.5 transition-colors hover:bg-surface-sunken md:gap-4 md:px-5">
                          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-900 transition-colors group-hover:bg-brand-100" aria-hidden>
                            <Icon className="size-[18px]" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[14.5px] font-bold text-ink group-hover:text-brand-900">{info.title}</span>
                            <span className="block truncate text-[13px] text-ink-muted">
                              {info.kindLabel} · {row.program}
                            </span>
                            <span className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 sm:hidden">
                              {locked ? (
                                <StatusLabel status="locked" filled className="text-[11.5px]" />
                              ) : (
                                <StatusLabel status={row.act.status === "not_started" ? "not_started" : (row.act.status as never)} filled className="text-[11.5px]" />
                              )}
                              {row.act.kind === "exam" && (
                                <span className={cx("text-[12px]", row.overdue ? "font-semibold text-danger" : "text-ink-subtle")}>{dueLabel(row.due)}</span>
                              )}
                            </span>
                          </span>
                          <span className="hidden shrink-0 text-right sm:block">
                            {locked ? (
                              <StatusLabel status="locked" filled />
                            ) : (
                              <StatusLabel status={row.act.status === "not_started" ? "not_started" : (row.act.status as never)} filled />
                            )}
                            {row.act.kind === "exam" && (
                              <span className={cx("mt-1 block text-[12px]", row.overdue ? "font-semibold text-danger" : "text-ink-subtle")}>{dueLabel(row.due)}</span>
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
              <SectionTitle id="recs-title">Рекомендовано для роста рейтинга</SectionTitle>
              <ul className={cx("grid gap-3.5", recs.length > 1 && "sm:grid-cols-2")}>
                {recs.map((r) => (
                  <li key={r.id}>
                    <Link to={r.to} className="card-interactive block h-full p-4">
                      <span className="inline-flex rounded-full bg-brand-50 px-2.5 py-0.5 text-[11.5px] font-bold text-brand-900">
                        {r.kind === "practice" ? "Практика · до +24" : r.kind === "exam" ? "Экзамен · до +65" : "Урок · +10"}
                      </span>
                      <span className="mt-2 block text-[15.5px] font-bold leading-snug text-ink">{r.title}</span>
                      <span className="mt-1.5 block text-[13px] text-ink-muted">{r.reason}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        {/* Right Column: Mini Hexagon + Role Competencies + Quick Talent Card */}
        <aside className="flex flex-col gap-5">
          <Panel className="p-5" aria-labelledby="skills-title">
            <div className="flex items-baseline justify-between gap-3">
              <h2 id="skills-title" className="text-[17px] font-bold text-ink">
                Профиль компетенций
              </h2>
              <Link to="/skills" className="text-[13px] font-bold text-brand-900 hover:text-brand-700">
                Открыть →
              </Link>
            </div>
            <div className="mt-4 flex items-center gap-4 rounded-2xl bg-surface-sunken p-3.5">
              <CompetencyHexagon axes={axes} compact className="size-20" />
              <div className="min-w-0">
                <p className="text-[26px] font-extrabold leading-none text-ink tabular">
                  {cov.confirmed} <span className="text-[14px] font-semibold text-ink-muted">из {cov.total}</span>
                </p>
                <p className="mt-1 text-[12.5px] font-medium text-ink-muted">навыков роли подтверждены</p>
                <p className="mt-1.5 inline-flex items-center gap-1 text-[12px] font-bold text-emerald-700">
                  <Award className="size-3.5" aria-hidden />
                  {certsCount} {plural(certsCount, "сертификат", "сертификата", "сертификатов")}
                </p>
              </div>
            </div>
            <ul className="mt-4 flex flex-col gap-2.5">
              {cov.required.slice(0, 6).map((r) => (
                <li key={r.skillId} className="flex items-center justify-between gap-2 text-[13.5px]">
                  <span className="min-w-0 truncate font-medium text-ink">{skillById[r.skillId].name}</span>
                  <span className="flex shrink-0 items-center gap-2">
                    {r.score !== null && <span className="font-bold text-ink tabular">{r.score}</span>}
                    <SkillStatusLabel status={r.status} className="text-[11.5px]" />
                  </span>
                </li>
              ))}
            </ul>
            <ButtonLink to="/skills" variant="secondary" className="mt-4 w-full" iconRight={ArrowRight}>
              Гексагон, рейтинг и CV
            </ButtonLink>
          </Panel>

          <Panel className="hero-aurora p-5">
            <div className="flex items-center gap-2.5">
              <span className="grid size-9 place-items-center rounded-xl bg-brand-50 text-brand-900">
                <Briefcase className="size-4" aria-hidden />
              </span>
              <div>
                <h2 className="text-[15px] font-bold text-ink">Guestra Таланты</h2>
                <p className="text-[12.5px] text-ink-muted">
                  {s.profile.visibleInTalent ? "Ваше CV активно в каталоге найма" : "Опубликуйте CV для отелей"}
                </p>
              </div>
            </div>
            <div className="mt-3.5 flex gap-2">
              <ButtonLink to="/talent" variant="secondary" size="sm" className="flex-1">
                Каталог
              </ButtonLink>
              <ButtonLink to="/skills?tab=edit" variant="ghost" size="sm" className="flex-1">
                Настроить
              </ButtonLink>
            </div>
          </Panel>
        </aside>
      </div>
    </div>
  );
}
