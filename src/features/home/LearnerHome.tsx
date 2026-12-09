import { Link } from "react-router";
import { ArrowRight, Award, BookOpen, ChevronRight } from "lucide-react";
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
    .slice(0, 2);
  const firstName = s.profile.fullName.split(" ")[0];
  const certsCount = s.attempts.filter((a) => a.personId === LEARNER_ID && a.status === "passed").length;

  return (
    <div className="animate-in">
      {/* Open, serene editorial greeting directly on warm canvas */}
      <header className="mb-8 flex flex-col gap-1">
        <h1 className="text-[28px] font-extrabold leading-tight tracking-tight text-ink md:text-[34px]">
          Привет, {firstName}
        </h1>
        <p className="text-[15px] text-ink-muted">
          {today.length > 0
            ? `На сегодня ${today.length} ${plural(today.length, "задание", "задания", "заданий")} · ${cov.profile?.title}, ${site.name}`
            : `Все задания выполнены · ${cov.profile?.title}, ${site.name}`}
        </p>
      </header>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_328px] lg:gap-10">
        <div className="flex min-w-0 flex-col gap-9">
          {/* Next step — cinematic, zero nested boxes, single focal CTA */}
          {current && next ? (
            <section aria-labelledby="next-title" className="card-interactive overflow-hidden">
              <div className="grid md:grid-cols-[minmax(0,1.08fr)_minmax(0,1fr)]">
                <div className="relative aspect-[16/10] overflow-hidden bg-surface-muted md:aspect-auto md:min-h-[280px]">
                  {cover && <Cover src={cover} alt={nextLesson?.coverAlt ?? ""} priority className="transition-transform duration-700 hover:scale-[1.03]" />}
                </div>
                <div className="flex flex-col justify-between p-6 md:p-7">
                  <div>
                    <p className="text-[12.5px] font-semibold text-ink-subtle">
                      Продолжить · {next.meta}
                    </p>
                    <h2 id="next-title" className="mt-2 text-[22px] font-extrabold leading-snug text-ink md:text-[24px]">
                      {next.title}
                    </h2>
                    <p className="mt-2 text-[13.5px] text-ink-muted">{current.program.title}</p>
                  </div>

                  <div className="mt-6">
                    <div className="flex items-baseline justify-between text-[12.5px] text-ink-subtle tabular">
                      <span>
                        Шаг {current.done + 1} из {current.total}
                      </span>
                      <span className={cx(current.overdue && "font-semibold text-danger")}>{dueLabel(current.assignment.dueDate)}</span>
                    </div>
                    <ProgressBar value={current.percent} label={`Прогресс программы ${current.program.title}`} className="mt-2 h-1.5" />
                    <div className="mt-5">
                      <ButtonLink to={next.to} size="lg" iconRight={ArrowRight} className="w-full sm:w-auto">
                        Продолжить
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

          {/* Today — calm hairline list, no loud bordered pills */}
          <section aria-labelledby="today-title">
            <SectionTitle
              id="today-title"
              action={
                <span className="text-[13px] font-medium text-ink-subtle tabular">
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
                        <Link to={info.to} className="group flex items-center gap-4 px-5 py-4 transition-colors hover:bg-surface-sunken/75">
                          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-surface-sunken text-ink-muted transition-colors group-hover:bg-surface-muted group-hover:text-ink" aria-hidden>
                            <Icon className="size-[17px]" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[15px] font-bold text-ink">{info.title}</span>
                            <span className="mt-0.5 block truncate text-[13px] text-ink-subtle">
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
                          <ChevronRight className="size-4 shrink-0 text-ink-subtle transition-transform group-hover:translate-x-0.5 group-hover:text-ink" aria-hidden />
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
              <SectionTitle id="recs-title">Рекомендовано для вас</SectionTitle>
              <ul className={cx("grid gap-4", recs.length > 1 && "sm:grid-cols-2")}>
                {recs.map((r) => (
                  <li key={r.id}>
                    <Link to={r.to} className="card-interactive block h-full p-5">
                      <span className="text-[12px] font-semibold text-emerald-700">
                        {r.kind === "practice" ? "Практика · до +24 к рейтингу" : r.kind === "exam" ? "Экзамен · до +65 к рейтингу" : "Урок · +10 к рейтингу"}
                      </span>
                      <span className="mt-1.5 block text-[15.5px] font-bold leading-snug text-ink">{r.title}</span>
                      <span className="mt-1 block text-[13px] text-ink-muted">{r.reason}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        {/* Single calm right-column summary (Profile, Hexagon & Role Skills) */}
        <aside className="flex flex-col gap-5">
          <Panel className="p-6" aria-labelledby="skills-title">
            <div className="flex items-baseline justify-between gap-3">
              <h2 id="skills-title" className="text-[16px] font-bold text-ink">
                Ваш профиль
              </h2>
              <Link to="/skills" className="text-[13px] font-semibold text-ink-muted hover:text-ink">
                Открыть →
              </Link>
            </div>

            <div className="mt-4 flex items-center gap-4 border-b border-line pb-5">
              <CompetencyHexagon axes={axes} compact className="size-20" />
              <div className="min-w-0">
                <p className="text-[24px] font-extrabold leading-none text-ink tabular">
                  {rating.score}
                  <span className="ml-1 text-[13px] font-medium text-ink-subtle">/1000</span>
                </p>
                <p className="mt-1 text-[13px] font-semibold text-emerald-700">{rating.level}</p>
                <p className="mt-1.5 flex items-center gap-2 text-[12px] text-ink-subtle">
                  <span>
                    {cov.confirmed}/{cov.total} навыков
                  </span>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1">
                    <Award className="size-3 text-brass" aria-hidden />
                    {certsCount} серт.
                  </span>
                </p>
              </div>
            </div>

            <ul className="mt-4 flex flex-col gap-3">
              {cov.required.slice(0, 5).map((r) => (
                <li key={r.skillId} className="flex items-center justify-between gap-2 text-[13.5px]">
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
              className="mt-5 flex items-center justify-between border-t border-line pt-4 text-[13.5px] font-semibold text-ink hover:text-brand-700"
            >
              <span>Профиль, рейтинг и резюме</span>
              <ArrowRight className="size-4 text-ink-subtle" aria-hidden />
            </Link>
          </Panel>
        </aside>
      </div>
    </div>
  );
}
