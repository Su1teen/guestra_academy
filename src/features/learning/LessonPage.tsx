import { useEffect, useRef, useState } from "react";
import { LESSON_GUIDES } from "@/data/lessonTutor";
import { LessonTutor } from "./LessonTutor";
import { Link, useParams } from "react-router";
import { ArrowRight, CheckCircle2, ChevronRight, ExternalLink, Info, PlayCircle } from "@/ui/icons";
import { useApp } from "@/store/store";
import { LEARNER_ID } from "@/data/org";
import { programs } from "@/data/programs";
import { skillById } from "@/data/skills";
import { activeAssignments, lessonStatus, programProgress, simulationById } from "@/engine/derive";
import type { Lesson } from "@/domain/types";
import { Button, ButtonLink, Note, EmptyState, Pill, StatusLabel, cx } from "@/ui/primitives";
import { formatLabel, levelLabel } from "@/ui/format";
import { activityInfo, Cover, useLesson } from "../common";
import { ComprehensionCheck } from "./ComprehensionCheck";

function VideoPlayer({ lesson, player }: { lesson: Lesson; player: React.RefObject<HTMLVideoElement | null> }) {
  const v = lesson.video!;
  const [loaded, setLoaded] = useState(false);
  const src =
    v.kind === "youtube"
      ? `https://www.youtube-nocookie.com/embed/${v.id}?rel=0&modestbranding=1`
      : `https://drive.google.com/file/d/${v.id}/preview`;
  if (v.kind === "file")
    return (
      <video ref={player} src={v.url} poster={v.url.replace(/\.mp4$/, ".webp")} controls playsInline preload="metadata" aria-label={lesson.title} className="aspect-video w-full scroll-mt-24 rounded-[28px] bg-video-bg shadow-pop" />
    );
  return (
    <div>
      <div className="relative aspect-video overflow-hidden rounded-[28px] bg-video-bg shadow-pop">
        {loaded ? (
          <iframe
            src={src}
            title={v.originalTitle ?? lesson.title}
            className="absolute inset-0 h-full w-full"
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
        ) : (
          <>
            {v.clip && !window.matchMedia("(prefers-reduced-motion: reduce)").matches ? (
              <video src={v.clip} poster={v.clip.replace(/\.webm$/, ".webp")} autoPlay muted loop playsInline aria-hidden className="absolute inset-0 h-full w-full object-cover opacity-90" />
            ) : (
              <img src={lesson.cover} alt="" className="absolute inset-0 h-full w-full object-cover opacity-80" />
            )}
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center">
              <button
                onClick={() => setLoaded(true)}
                className="glass inline-flex items-center gap-2 rounded-full px-6 py-3.5 text-[15px] font-semibold text-ink transition-transform hover:scale-[1.04]"
              >
                <PlayCircle className="size-6" weight="fill" aria-hidden />
                Смотреть урок
              </button>
            </div>
          </>
        )}
      </div>
      {v.author && (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[12.5px] text-ink-muted">
          <span>
            {v.author}
            {v.originalTitle ? ` · ${v.originalTitle}` : ""}
          </span>
          <a href={v.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-ink-muted hover:text-ink">
            Открыть отдельно
            <ExternalLink className="size-3.5" aria-hidden />
          </a>
        </div>
      )}
    </div>
  );
}

export function ArticleBody({ lesson }: { lesson: Lesson }) {
  return (
    <div className="prose-lesson text-ink">
      {lesson.body?.map((b, i) => {
        if (b.kind === "p") return <p key={i}>{b.text}</p>;
        if (b.kind === "steps")
          return (
            <section key={i} className="my-8 rounded-[24px] bg-surface shadow-card p-5 md:p-6" aria-label={b.title}>
              <h2 className="text-[16px] font-bold">{b.title}</h2>
              <ol className="mt-4 grid gap-x-6 gap-y-3 text-[15px] leading-snug sm:grid-cols-2">
                {b.steps.map((st, k) => (
                  <li key={k} className="flex items-start gap-3">
                    <span className="grid size-6 shrink-0 place-items-center rounded-full bg-accent text-[12px] font-bold text-accent-ink tabular">{k + 1}</span>
                    <span className="pt-0.5">{st}</span>
                  </li>
                ))}
              </ol>
            </section>
          );
        return (
          <section key={i} className="my-8 border-l-2 border-brass pl-5" aria-label={b.title}>
            <h2 className="text-[13px] font-bold uppercase tracking-[0.08em] text-ink-muted">{b.title}</h2>
            <p className="mt-2">{b.text}</p>
          </section>
        );
      })}
    </div>
  );
}

export function LessonPage() {
  const { id } = useParams();
  const s = useApp();
  const lesson = useLesson(id);
  const openLesson = useApp((x) => x.openLesson);
  const completeLesson = useApp((x) => x.completeLesson);
  const isLearner = s.role === "learner";
  const player = useRef<HTMLVideoElement>(null);
  const seek = (t: number) => {
    const v = player.current;
    if (!v) return;
    v.currentTime = t;
    v.scrollIntoView({ block: "center", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    void v.play().catch(() => {});
  };

  useEffect(() => {
    if (lesson && isLearner && lesson.status === "published") openLesson(lesson.id);
  }, [lesson, isLearner, openLesson]);

  if (!lesson)
    return <EmptyState title="Урок не найден" text="Возможно, материал был архивирован или ссылка устарела." action={<ButtonLink to="/learning">В каталог</ButtonLink>} />;

  if (isLearner && lesson.status !== "published") {
    const kept = s.progress[LEARNER_ID]?.[lesson.id]?.status === "completed";
    return (
      <EmptyState
        title={lesson.status === "archived" ? "Материал в архиве" : "Материал ещё не опубликован"}
        text={lesson.status === "archived" ? `Методист убрал его из каталога.${kept ? " Ваше прохождение сохранено в истории." : ""}` : "Он появится в каталоге после публикации."}
        action={<ButtonLink to="/learning">В каталог</ButtonLink>}
      />
    );
  }

  const status = lessonStatus(s, LEARNER_ID, lesson.id);
  const done = status === "completed";

  // Program context: prefer the learner's assigned program
  const assigned = activeAssignments(s, LEARNER_ID).map((a) => a.programId);
  const program =
    programs.find((p) => p.lessonIds.includes(lesson.id) && assigned.includes(p.id)) ?? programs.find((p) => p.lessonIds.includes(lesson.id));
  const pp = program ? programProgress(s, LEARNER_ID, program.id) : null;
  const nextAfter = pp?.next && !(pp.next.kind === "lesson" && pp.next.id === lesson.id) ? activityInfo(pp.next, s.lessons) : null;
  const inProgram = new Set(program?.lessonIds ?? []);
  const related = lesson.relatedIds.map((rid) => s.lessons.find((l) => l.id === rid)).filter((r): r is Lesson => !!r && r.status === "published" && !inProgram.has(r.id));
  const practice = lesson.practiceId ? simulationById[lesson.practiceId] : undefined;

  return (
    <div className="animate-in">
      <nav aria-label="Навигация" className="mb-5 flex flex-wrap items-center gap-1.5 text-[13px] text-ink-muted">
        <Link to="/learning" className="font-semibold hover:text-ink">
          Учёба
        </Link>
        {program && (
          <>
            <ChevronRight className="size-3.5" aria-hidden />
            <Link to={`/learning/program/${program.id}`} className="font-semibold hover:text-ink">
              {program.title}
            </Link>
          </>
        )}
      </nav>

      {lesson.status !== "published" && (
        <p role="note" className="mb-5 rounded-lg bg-warning-soft px-4 py-3 text-[14px] font-semibold text-warning">
          {lesson.status === "archived" ? "В архиве" : lesson.status === "review" ? "На согласовании" : "Черновик"}: сотрудники этот материал не видят.{" "}
          <Link to={`/business/content/${lesson.id}`} className="underline underline-offset-2">
            Открыть в Content Studio
          </Link>
        </p>
      )}
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-10">
        <article className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-[13px] text-ink-muted">
            <Pill tone="brand">{formatLabel[lesson.format]}</Pill>
            <span>
              {lesson.section} · {levelLabel[lesson.level]}
              {lesson.format === "article" ? ` · ${lesson.minutes} мин` : ""}
            </span>
            {isLearner && <StatusLabel status={done ? "completed" : status === "in_progress" ? "in_progress" : "not_started"} />}
          </div>
          <h1 className="mt-3 font-display text-[28px] font-bold leading-[1.15] tracking-tight md:text-[36px]">{lesson.title}</h1>
          <p className="mt-3 max-w-[78ch] text-[16px] text-ink-muted">{lesson.summary}</p>

          <div className="mt-6">
            {lesson.video ? (
              <VideoPlayer lesson={lesson} player={player} />
            ) : (
              <figure className="overflow-hidden rounded-[28px] bg-surface-muted">
                <div className="aspect-[16/7]">
                  <Cover src={lesson.cover} alt={lesson.coverAlt} position={lesson.coverPosition} priority />
                </div>
                <figcaption className="sr-only">{lesson.coverAlt}</figcaption>
              </figure>
            )}
          </div>

          {lesson.intro && (
            <section className="mt-8" aria-label="Введение">
              <p className="prose-lesson">{lesson.intro}</p>
            </section>
          )}
          {lesson.body && (
            <div className="mt-8">
              <ArticleBody lesson={lesson} />
            </div>
          )}
          {lesson.outro && (
            <section className="mt-8 border-l-2 border-brass pl-5" aria-label="Вывод">
              <p className="prose-lesson">{lesson.outro}</p>
            </section>
          )}

          <div className="mt-6 flex flex-wrap gap-2">
            {lesson.skillIds.map((k) => (
              <span key={k} className="rounded-md bg-surface-muted px-2 py-1 text-[12.5px] font-semibold text-ink-muted">
                {skillById[k].name}
              </span>
            ))}
          </div>

          {isLearner && LESSON_GUIDES[lesson.id] && <LessonTutor key={`tutor-${lesson.id}`} lessonId={lesson.id} practiceId={lesson.practiceId} onSeek={seek} />}
          {isLearner && !LESSON_GUIDES[lesson.id] && <section className="mt-8 rounded-[24px] bg-surface p-4 shadow-card" aria-label="Coach по этому уроку">
            <p className="text-[15px] font-bold text-ink">Coach · этот урок</p>
            <p className="mt-1 text-[13.5px] text-ink-muted">Разбери материал в своём темпе.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {[["Главное за минуту", "Коротко о материале"], ["Как закрепить?", "Как закрепить материал?"], ["Что дальше?", "Что дальше?"]].map(([label, ask]) => <Link key={ask} to={"/guide?lesson=" + encodeURIComponent(lesson.id) + "&ask=" + encodeURIComponent(ask)} className="inline-flex min-h-10 items-center rounded-full bg-surface-muted px-3.5 text-[13.5px] font-semibold text-ink hover:bg-accent-soft">{label} <ArrowRight className="ml-2 size-4" aria-hidden /></Link>)}
            </div>
          </section>}
          <ComprehensionCheck key={lesson.id} lessonId={lesson.id} />

          {/* Completion */}
          {isLearner && (
            <section aria-live="polite" className={cx("mt-10 rounded-[28px] p-5 md:p-6", done ? "bg-success-soft" : "bg-surface shadow-card")}>
              {!done ? (
                <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                  <p className="text-[15px] font-semibold">{lesson.video ? "Посмотрел(а) урок?" : "Дочитал(а) до конца?"}</p>
                  <Button size="lg" onClick={() => completeLesson(lesson.id, !!lesson.video)} icon={CheckCircle2} className="shrink-0">
                    {lesson.video ? "Отметить просмотренным" : "Завершить чтение"}
                  </Button>
                </div>
              ) : (
                <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                  <p className="flex items-center gap-2 text-[15px] font-semibold text-success">
                    <CheckCircle2 className="size-5" aria-hidden />
                    Материал изучен
                  </p>
                  {practice ? (
                    <ButtonLink to={`/simulation/${practice.id}`} size="lg" iconRight={ArrowRight} className="shrink-0">
                      {lesson.ctaLabel ?? "Перейти к практике"}
                    </ButtonLink>
                  ) : nextAfter ? (
                    <ButtonLink to={nextAfter.to} size="lg" iconRight={ArrowRight} className="shrink-0">
                      Следующий шаг
                    </ButtonLink>
                  ) : null}
                </div>
              )}
            </section>
          )}
          {!isLearner && (
            <Note className="mt-8">Просмотр от имени роли «{s.role === "manager" ? "Руководитель" : "Методист"}»: прогресс сотрудника не меняется.</Note>
          )}
        </article>

        {/* Program outline */}
        {pp && (
          <aside className="lg:sticky lg:top-[84px] lg:self-start" aria-label="Структура программы">
            <div className="rounded-[24px] bg-surface shadow-card">
              <div className="border-b border-line p-4">
                <p className="text-[12.5px] font-semibold text-ink-muted">Программа</p>
                <Link to={`/learning/program/${pp.program.id}`} className="mt-0.5 block text-[15px] font-bold leading-snug hover:underline">
                  {pp.program.title}
                </Link>
                <p className="mt-1 text-[13px] text-ink-muted tabular">
                  {pp.done} из {pp.total} шагов
                </p>
              </div>
              <ol className="p-2">
                {[...pp.activities, pp.exam].map((a, i) => {
                  const info = activityInfo(a, s.lessons);
                  const current = a.kind === "lesson" && a.id === lesson.id;
                  const Icon = info.icon;
                  return (
                    <li key={a.kind + a.id}>
                      <Link
                        to={info.to}
                        aria-current={current ? "step" : undefined}
                        className={cx("flex items-start gap-3 rounded-[14px] px-2.5 py-2.5 text-[13.5px]", current ? "bg-accent-soft" : "hover:bg-surface-sunken")}
                      >
                        <span className="mt-0.5 w-4 shrink-0 text-center text-[12px] font-bold text-ink-subtle tabular">{i + 1}</span>
                        <span className="min-w-0 flex-1">
                          <span className={cx("block leading-snug", current ? "font-bold text-ink" : "font-semibold text-ink")}>{info.title}</span>
                          <span className="mt-0.5 flex items-center gap-1.5 text-[12px] text-ink-muted">
                            <Icon className="size-3.5" aria-hidden />
                            {info.kindLabel}
                          </span>
                        </span>
                        {a.status === "completed" || a.status === "passed" ? (
                          <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-label="Выполнено" />
                        ) : null}
                      </Link>
                    </li>
                  );
                })}
              </ol>
            </div>
            {related.length > 0 && (
              <div className="mt-4 px-1">
                <p className="text-[12.5px] font-semibold text-ink-muted">Читай также</p>
                <ul className="mt-2 flex flex-col gap-1.5">
                  {related.map((r) => (
                    <li key={r.id}>
                      <Link to={`/learning/lesson/${r.id}`} className="text-[13.5px] font-semibold text-ink-muted hover:text-ink">
                        {r.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {lesson.format === "youtube" && (
              <p className="mt-4 flex items-start gap-2 px-1 text-[12.5px] text-ink-subtle">
                <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                Видео на английском — это обучение профессиональной процедуре, а не языковой курс.
              </p>
            )}
          </aside>
        )}
      </div>
    </div>
  );
}
