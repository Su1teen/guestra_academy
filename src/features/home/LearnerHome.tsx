import { Link } from "react-router";
import { ArrowRight, BookOpen, Building2, ChevronRight } from "lucide-react";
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
import { ButtonLink, EmptyState, Panel, ProgressBar, SectionTitle, SkillStatusLabel, StatusLabel, cx } from "@/ui/primitives";
import { dueLabel, plural } from "@/ui/format";
import { activityInfo, Cover } from "../common";
import { NAV } from "@/ui/nav";

export function LearnerHome() {
  const s = useApp();
  const me = people.find((p) => p.id === LEARNER_ID)!;
  const site = sites.find((x) => x.id === me.siteId)!;
  const cov = roleCoverage(s, LEARNER_ID);

  const mine = activeAssignments(s, LEARNER_ID)
    .map((a) => assignmentState(s, a))
    .sort((a, b) => a.assignment.dueDate.localeCompare(b.assignment.dueDate));
  const open = mine.filter((a) => a.status !== "completed" || a.exam.status !== "passed");
  const current = open.find((a) => a.next) ?? null;
  const next = current?.next ? activityInfo(current.next, s.lessons) : null;
  const nextLesson = current?.next?.kind === "lesson" ? s.lessons.find((l) => l.id === current.next!.id) : undefined;
  const cover = nextLesson?.cover ?? current?.program.cover;

  // «Сегодня»: unfinished activities of open assignments + their exams
  const today = open.flatMap((a) => {
    const rows = a.activities
      .filter((x) => x.status !== "completed")
      .map((x) => ({ key: a.assignment.id + x.id, act: x, due: a.assignment.dueDate, overdue: a.overdue, program: a.program.title }));
    if (a.exam.status !== "passed")
      rows.push({ key: a.assignment.id + a.exam.id, act: a.exam, due: a.assignment.dueDate, overdue: a.overdue, program: a.program.title });
    return rows;
  });

  const recs = learnerRecommendations(s, LEARNER_ID).filter((r) => !today.some((t) => t.act.id === r.id)).slice(0, 3);
  const firstName = me.name.split(" ")[0];

  return (
    <div className="animate-in">
      <div className="mb-6 md:mb-8">
        <p className="text-[13px] font-semibold text-ink-muted">
          {cov.profile?.title} · {site.name}
        </p>
        <h1 className="mt-1 text-[26px] font-bold leading-tight md:text-[30px]">Добрый день, {firstName}</h1>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-8">
        <div className="flex min-w-0 flex-col gap-8">
          {/* Next action — the single primary CTA of the screen */}
          {current && next ? (
            <section aria-labelledby="next-title" className="overflow-hidden rounded-xl border border-line bg-surface">
              <div className="grid md:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
                <div className="relative aspect-[16/10] bg-surface-muted md:aspect-auto md:min-h-[260px]">
                  {cover && <Cover src={cover} alt={nextLesson?.coverAlt ?? ""} priority />}
                </div>
                <div className="flex flex-col p-5 md:p-6">
                  <p className="text-[13px] font-semibold text-brand-700">Продолжить обучение</p>
                  <h2 id="next-title" className="mt-2 text-[21px] font-bold leading-snug md:text-[22px]">
                    {next.title}
                  </h2>
                  <p className="mt-1.5 text-sm text-ink-muted">{next.meta}</p>
                  <div className="mt-5 border-t border-line pt-4">
                    <div className="flex items-baseline justify-between gap-3 text-[13px]">
                      <span className="min-w-0 truncate font-semibold text-ink">{current.program.title}</span>
                      <span className="shrink-0 tabular text-ink-muted">
                        {current.done} из {current.total}
                      </span>
                    </div>
                    <ProgressBar value={current.percent} label={`Прогресс программы ${current.program.title}`} className="mt-2" />
                    <p className={cx("mt-2 text-[13px]", current.overdue ? "font-semibold text-danger" : "text-ink-muted")}>{dueLabel(current.assignment.dueDate)}</p>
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
              title="Назначений пока нет"
              text="Руководитель ещё не назначил программы. Выберите материал в каталоге — прогресс сохранится."
              action={<ButtonLink to="/learning">Открыть каталог</ButtonLink>}
            />
          )}

          {/* Today */}
          <section aria-labelledby="today-title">
            <SectionTitle id="today-title" action={<span className="text-[13px] text-ink-muted tabular">{today.length} {plural(today.length, "задача", "задачи", "задач")}</span>}>
              Сегодня
            </SectionTitle>
            {today.length === 0 ? (
              <p className="rounded-xl border border-line bg-surface px-5 py-6 text-sm text-ink-muted">Все назначенные задачи выполнены.</p>
            ) : (
              <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
                {today.map((row) => {
                  const info = activityInfo(row.act, s.lessons);
                  const Icon = info.icon;
                  const locked = row.act.kind === "exam" ? examAvailability(s, LEARNER_ID, row.act.id).locked : null;
                  return (
                    <li key={row.key}>
                      <Link to={info.to} className="group flex items-center gap-3.5 px-4 py-3.5 transition-colors hover:bg-canvas md:gap-4 md:px-5">
                        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-700" aria-hidden>
                          <Icon className="size-[18px]" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[14.5px] font-semibold text-ink">{info.title}</span>
                          <span className="block truncate text-[13px] text-ink-muted">
                            {info.kindLabel} · {row.program}
                          </span>
                          <span className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 sm:hidden">
                            {locked ? (
                              <StatusLabel status="locked" className="text-[12px]" />
                            ) : (
                              <StatusLabel status={row.act.status === "not_started" ? "not_started" : (row.act.status as never)} className="text-[12px]" />
                            )}
                            {row.act.kind === "exam" && (
                              <span className={cx("text-[12px]", row.overdue ? "font-semibold text-danger" : "text-ink-subtle")}>{dueLabel(row.due)}</span>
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
                            <span className={cx("mt-1 block text-[12px]", row.overdue ? "text-danger" : "text-ink-subtle")}>{dueLabel(row.due)}</span>
                          )}
                        </span>
                        <ChevronRight className="size-4 shrink-0 text-ink-subtle transition-transform group-hover:translate-x-0.5" aria-hidden />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {recs.length > 0 && (
            <section aria-labelledby="recs-title">
              <SectionTitle id="recs-title">Рекомендовано по вашим навыкам</SectionTitle>
              <ul className={cx("grid gap-3", recs.length > 1 && "sm:grid-cols-2")}>
                {recs.map((r) => (
                  <li key={r.id}>
                    <Link to={r.to} className="block h-full rounded-xl border border-line bg-surface p-4 transition-colors hover:border-brand-600">
                      <span className="text-[12.5px] font-semibold text-ink-muted">{r.kind === "practice" ? "Практика" : r.kind === "exam" ? "Экзамен" : "Урок"}</span>
                      <span className="mt-1 block text-[15px] font-semibold leading-snug text-ink">{r.title}</span>
                      <span className="mt-2 block text-[13px] text-ink-muted">Почему: {r.reason}</span>
                    </Link>
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-[12.5px] text-ink-subtle">Правило: навык ниже цели или без подтверждения при требовании роли. Это не AI-рекомендация.</p>
            </section>
          )}
        </div>

        {/* Competencies */}
        <aside className="flex flex-col gap-6">
          <Panel className="p-5" aria-labelledby="skills-title">
            <div className="flex items-baseline justify-between gap-3">
              <h2 id="skills-title" className="text-[16px] font-bold">
                Ваши компетенции
              </h2>
              <Link to="/skills" className="text-[13px] font-semibold text-brand-700 hover:text-brand-900">
                Паспорт
              </Link>
            </div>
            <p className="mt-1 text-[13px] text-ink-muted">Требования роли {cov.profile?.title}</p>
            <div className="mt-4 flex items-baseline gap-2">
              <span className="text-[30px] font-bold leading-none tabular">{cov.confirmed}</span>
              <span className="text-sm text-ink-muted">из {cov.total} подтверждены</span>
            </div>
            <div className="mt-3 flex h-1.5 gap-0.5 overflow-hidden rounded-full" aria-hidden>
              {cov.required.map((r) => (
                <span
                  key={r.skillId}
                  className={cx(
                    "flex-1",
                    r.status === "confirmed" ? "bg-brand-600" : r.status === "developing" || r.status === "recheck" ? "bg-warning/70" : r.status === "pending" ? "bg-warning/40" : "bg-surface-muted",
                  )}
                />
              ))}
            </div>
            <ul className="mt-4 flex flex-col gap-2.5">
              {cov.required.map((r) => (
                <li key={r.skillId} className="flex items-center justify-between gap-3 text-[13.5px]">
                  <span className="min-w-0 truncate text-ink">{skillById[r.skillId].name}</span>
                  <span className="flex shrink-0 items-center gap-2">
                    {r.score !== null && <span className="font-semibold tabular text-ink">{r.score}</span>}
                    <SkillStatusLabel status={r.status} className="text-[12px]" />
                  </span>
                </li>
              ))}
            </ul>
          </Panel>
        </aside>
      </div>

      {/* Module overview — below the first screen, not the main interface (PRD §4) */}
      <section aria-labelledby="modules-title" className="mt-12 border-t border-line pt-6">
        <h2 id="modules-title" className="text-[13px] font-semibold uppercase tracking-[0.08em] text-ink-subtle">
          Разделы Academy
        </h2>
        <ul className="mt-3 grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3 lg:grid-cols-6">
          {[
            ...NAV.learner.primary.slice(1),
            NAV.learner.secondary[0],
            { to: "/business", label: "Business", caption: "Для руководителей", icon: Building2 },
          ].map((m) => {
            const Icon = m.icon;
            return (
              <li key={m.to}>
                <Link to={m.to} className="group flex items-start gap-2.5">
                  <Icon className="mt-0.5 size-4 shrink-0 text-brand-600" aria-hidden />
                  <span>
                    <span className="block text-[14px] font-semibold text-ink group-hover:text-brand-800">{m.label}</span>
                    <span className="block text-[12.5px] text-ink-muted">{m.caption}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
