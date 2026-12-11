import { Link, useParams } from "react-router";
import { ArrowRight, ChevronRight } from "@/ui/icons";
import { useApp } from "@/store/store";
import { LEARNER_ID } from "@/data/org";
import { skillById } from "@/data/skills";
import { activeAssignments, examAvailability, programProgress, programById } from "@/engine/derive";
import { ButtonLink, EmptyState, ProgressBar, StatusLabel, cx } from "@/ui/primitives";
import { dueLabel } from "@/ui/format";
import { activityInfo, Cover } from "../common";

export function ProgramPage() {
  const { id = "" } = useParams();
  const s = useApp();
  const program = programById[id];
  if (!program) return <EmptyState title="Программа не найдена" action={<ButtonLink to="/learning">В каталог</ButtonLink>} />;
  const pp = programProgress(s, LEARNER_ID, id);
  const assignment = activeAssignments(s, LEARNER_ID).find((a) => a.programId === id);
  const isLearner = s.role === "learner";
  const steps = [...pp.activities, pp.exam];
  const next = pp.next ? activityInfo(pp.next, s.lessons) : null;

  return (
    <div className="animate-in">
      <nav aria-label="Навигация" className="mb-5 flex items-center gap-1.5 text-[13px] text-ink-muted">
        <Link to="/learning" className="font-semibold hover:text-ink">
          {isLearner ? "Учёба" : "Обучение"}
        </Link>
        <ChevronRight className="size-3.5" aria-hidden />
        <span>Программа</span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0">
          <div className="relative overflow-hidden rounded-[32px] bg-video-bg">
            <div className="aspect-[4/3] sm:aspect-[16/7]">
              <Cover src={program.cover} alt="" priority className="anim-photo-in" />
            </div>
            <div className="glass absolute inset-x-3 bottom-3 rounded-[24px] p-4 md:p-5">
              <h1 className="font-display text-[24px] font-bold leading-tight tracking-tight text-ink md:text-[32px]">{program.title}</h1>
              <p className="mt-1 line-clamp-2 max-w-[64ch] text-[14.5px] text-ink-muted">{program.summary}</p>
            </div>
          </div>

          <section className="mt-8" aria-labelledby="steps">
            <h2 id="steps" className="mb-3 font-display text-[20px] font-bold tracking-tight">
              Порядок прохождения
            </h2>
            <ol className="divide-y divide-line overflow-hidden rounded-[24px] bg-surface shadow-card">
              {steps.map((a, i) => {
                const info = activityInfo(a, s.lessons);
                const Icon = info.icon;
                const isNext = pp.next && a.kind === pp.next.kind && a.id === pp.next.id;
                const locked = a.kind === "exam" ? examAvailability(s, LEARNER_ID, a.id).locked : null;
                return (
                  <li key={a.kind + a.id}>
                    <Link to={info.to} className={cx("flex items-center gap-4 px-4 py-4 hover:bg-surface-sunken md:px-5", isNext && isLearner && "bg-accent-soft")}>
                      <span className="w-5 shrink-0 text-[13px] font-bold text-ink-subtle tabular">{i + 1}</span>
                      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-surface-muted text-ink-muted" aria-hidden>
                        <Icon className="size-[18px]" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[15px] font-semibold leading-snug">{info.title}</span>
                        <span className="block text-[13px] text-ink-muted">
                          {info.meta} · {a.kind === "exam" ? "итоговая проверка" : "обязательно"}
                        </span>
                        {isLearner && (
                          <span className="mt-1.5 block sm:hidden">
                            {locked && a.status === "not_started" ? <StatusLabel status="locked" className="text-[12px]" /> : <StatusLabel status={a.status as never} className="text-[12px]" />}
                          </span>
                        )}
                      </span>
                      {isLearner && (
                        <span className="hidden shrink-0 sm:block">
                          {locked && a.status === "not_started" ? <StatusLabel status="locked" /> : <StatusLabel status={a.status as never} />}
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ol>
            <p className="mt-2 text-[12.5px] text-ink-subtle">
              Прогресс считается по обязательным урокам и практике. Завершение программы ≠ сданный экзамен ≠ подтверждённый навык.
            </p>
          </section>
        </div>

        <aside className="flex flex-col gap-4 lg:sticky lg:top-[84px] lg:self-start">
          {isLearner && (
            <div className="rounded-[24px] bg-surface p-5 shadow-card">
              <div className="flex items-baseline justify-between text-[13.5px]">
                <span className="font-semibold">Прогресс</span>
                <span className="tabular text-ink-muted">
                  {pp.done} из {pp.total}
                </span>
              </div>
              <ProgressBar value={pp.percent} label="Прогресс программы" className="mt-2" />
              <p className="mt-3 text-[13.5px] text-ink-muted">
                {assignment ? `Назначено руководителем · ${dueLabel(assignment.dueDate)}` : "Не назначено — можно пройти самостоятельно"}
              </p>
              <p className="mt-1 text-[13.5px] text-ink-muted">
                Экзамен: <StatusLabel status={pp.exam.status as never} className="ml-1 align-middle" />
              </p>
              {next && (
                <ButtonLink to={next.to} iconRight={ArrowRight} className="mt-4 w-full">
                  {pp.done === 0 ? "Начать" : pp.next?.kind === "exam" ? "К экзамену" : "Продолжить"}
                </ButtonLink>
              )}
            </div>
          )}
          <div className="rounded-[24px] bg-surface p-5 shadow-card">
            <h2 className="text-[13px] font-semibold text-ink-subtle">Навыки программы</h2>
            <ul className="mt-2 flex flex-wrap gap-1.5 text-[13px]">
              {program.skillIds.map((k) => (
                <li key={k} className="rounded-full border border-dashed border-line-strong px-3 py-1.5 font-medium text-ink-muted">{skillById[k].name}</li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
