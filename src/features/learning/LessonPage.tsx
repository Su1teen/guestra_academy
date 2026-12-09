import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { ArrowRight, CheckCircle2, ChevronRight, ExternalLink, Info, PlayCircle } from "lucide-react";
import { useApp } from "@/store/store";
import { LEARNER_ID } from "@/data/org";
import { programs } from "@/data/programs";
import { skillById } from "@/data/skills";
import { activeAssignments, lessonStatus, programProgress, simulationById } from "@/engine/derive";
import type { Lesson } from "@/domain/types";
import { Button, ButtonLink, DemoNote, EmptyState, Pill, StatusLabel, cx } from "@/ui/primitives";
import { formatLabel, levelLabel } from "@/ui/format";
import { activityInfo, Cover, useLesson } from "../common";

function VideoPlayer({ lesson }: { lesson: Lesson }) {
  const v = lesson.video!;
  const [loaded, setLoaded] = useState(false);
  const src =
    v.kind === "youtube"
      ? `https://www.youtube-nocookie.com/embed/${v.id}?rel=0&modestbranding=1`
      : `https://drive.google.com/file/d/${v.id}/preview`;
  return (
    <div>
      <div className="relative aspect-video overflow-hidden rounded-xl bg-video-bg">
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
            <img src={lesson.cover} alt="" className="absolute inset-0 h-full w-full object-cover opacity-55" />
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center">
              <button
                onClick={() => setLoaded(true)}
                className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 text-[15px] font-semibold text-brand-900 shadow-pop transition-transform hover:scale-[1.02]"
              >
                <PlayCircle className="size-5" aria-hidden />
                {v.kind === "youtube" ? "Загрузить плеер YouTube" : "Загрузить видео"}
              </button>
              <p className="max-w-[48ch] text-[13px] font-medium text-white/90">
                {v.kind === "youtube"
                  ? "Плеер стороннего сервиса загрузится только после нажатия (youtube-nocookie)."
                  : "Видео хранится в Google Drive и откроется во встроенном плеере Drive."}
              </p>
            </div>
          </>
        )}
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[12.5px] text-ink-muted">
        <span>
          {v.author ? `${v.author} · ` : ""}
          {v.originalTitle ?? lesson.source}
        </span>
        <a href={v.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-brand-700 hover:text-brand-900">
          Если плеер не загрузился — открыть {v.kind === "youtube" ? "на YouTube" : "в Google Drive"}
          <ExternalLink className="size-3.5" aria-hidden />
        </a>
      </div>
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
            <section key={i} className="my-8 rounded-xl border border-line bg-surface p-5 md:p-6" aria-label={b.title}>
              <h2 className="text-[16px] font-bold">{b.title}</h2>
              <ol className="mt-4 grid gap-x-6 gap-y-3 text-[15px] leading-snug sm:grid-cols-2">
                {b.steps.map((st, k) => (
                  <li key={k} className="flex items-start gap-3">
                    <span className="grid size-6 shrink-0 place-items-center rounded-full bg-brand-50 text-[12px] font-bold text-brand-800 tabular">{k + 1}</span>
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
  const manual = s.progress[LEARNER_ID]?.[lesson.id]?.manual;

  // Program context: prefer the learner's assigned program
  const assigned = activeAssignments(s, LEARNER_ID).map((a) => a.programId);
  const program =
    programs.find((p) => p.lessonIds.includes(lesson.id) && assigned.includes(p.id)) ?? programs.find((p) => p.lessonIds.includes(lesson.id));
  const pp = program ? programProgress(s, LEARNER_ID, program.id) : null;
  const nextAfter = pp?.next && !(pp.next.kind === "lesson" && pp.next.id === lesson.id) ? activityInfo(pp.next, s.lessons) : null;
  const practice = lesson.practiceId ? simulationById[lesson.practiceId] : undefined;

  return (
    <div className="animate-in">
      <nav aria-label="Навигация" className="mb-5 flex flex-wrap items-center gap-1.5 text-[13px] text-ink-muted">
        <Link to="/learning" className="font-semibold hover:text-ink">
          Learning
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
      <div className="grid gap-8 lg:grid-cols-[minmax(0,760px)_minmax(240px,1fr)] lg:gap-12">
        <article className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-[13px] text-ink-muted">
            <Pill tone="brand">{formatLabel[lesson.format]}</Pill>
            <span>{lesson.section}</span>
            <span aria-hidden>·</span>
            <span>{levelLabel[lesson.level]} уровень</span>
            <span aria-hidden>·</span>
            <span>{lesson.format === "article" ? `${lesson.minutes} мин чтения` : "длительность по факту просмотра"}</span>
            {isLearner && <StatusLabel status={done ? "completed" : status === "in_progress" ? "in_progress" : "not_started"} />}
          </div>
          <h1 className="mt-3 text-[26px] font-bold leading-[1.2] md:text-[32px]">{lesson.title}</h1>
          <p className="mt-3 max-w-[64ch] text-[16px] text-ink-muted">{lesson.summary}</p>

          <div className="mt-6">
            {lesson.video ? (
              <VideoPlayer lesson={lesson} />
            ) : (
              <figure className="overflow-hidden rounded-xl bg-surface-muted">
                <div className="aspect-[16/7]">
                  <Cover src={lesson.cover} alt={lesson.coverAlt} position={lesson.coverPosition} priority />
                </div>
                <figcaption className="sr-only">{lesson.coverAlt}</figcaption>
              </figure>
            )}
          </div>

          {lesson.intro && (
            <section className="mt-8" aria-label="Введение">
              <h2 className="text-[13px] font-bold uppercase tracking-[0.08em] text-ink-muted">Введение Guestra</h2>
              <p className="prose-lesson mt-2">{lesson.intro}</p>
            </section>
          )}
          {lesson.body && (
            <div className="mt-8">
              <ArticleBody lesson={lesson} />
            </div>
          )}
          {lesson.outro && (
            <section className="mt-8 border-l-2 border-brass pl-5" aria-label="Вывод">
              <h2 className="text-[13px] font-bold uppercase tracking-[0.08em] text-ink-muted">После просмотра</h2>
              <p className="prose-lesson mt-2">{lesson.outro}</p>
            </section>
          )}

          <div className="mt-6 flex flex-wrap gap-2">
            {lesson.skillIds.map((k) => (
              <span key={k} className="rounded-md bg-surface-muted px-2 py-1 text-[12.5px] font-semibold text-ink-muted">
                {skillById[k].name}
              </span>
            ))}
          </div>

          {/* Completion */}
          {isLearner && (
            <section aria-live="polite" className={cx("mt-10 rounded-xl border p-5 md:p-6", done ? "border-success/30 bg-success-soft/60" : "border-line bg-surface")}>
              {!done ? (
                <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                  <div>
                    <p className="text-[15px] font-semibold">{lesson.video ? "Посмотрели материал?" : "Дочитали до конца?"}</p>
                    <p className="mt-1 text-[13.5px] text-ink-muted">
                      {lesson.video
                        ? "Внешний плеер не передаёт данные о просмотре, поэтому отметка ставится вручную и помечается как ручная."
                        : "Отметка фиксирует прочтение. Она не оценивает внимание и не подтверждает навык."}
                    </p>
                  </div>
                  <Button size="lg" onClick={() => completeLesson(lesson.id, !!lesson.video)} icon={CheckCircle2} className="shrink-0">
                    {lesson.video ? "Отметить как просмотренное" : "Завершить чтение"}
                  </Button>
                </div>
              ) : (
                <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                  <div>
                    <p className="flex items-center gap-2 text-[15px] font-semibold text-success">
                      <CheckCircle2 className="size-5" aria-hidden />
                      {manual ? "Отмечено как просмотренное (вручную)" : "Материал изучен"}
                    </p>
                    <p className="mt-1 text-[13.5px] text-ink-muted">Чтобы подтвердить навык, примените стандарт на практике и сдайте экзамен.</p>
                  </div>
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
            <DemoNote className="mt-8">Вы смотрите урок в режиме «{s.role === "manager" ? "Руководитель" : "Методист"}»: прогресс сотрудника не меняется.</DemoNote>
          )}
          <p className="mt-6 text-[12.5px] text-ink-subtle">
            Источник: {lesson.source} · версия {lesson.version}. {lesson.format === "article" ? "Учебный текст для демо, не утверждённый SOP конкретного отеля." : "Внешний материал не заменяет стандарт вашего объекта."}
          </p>
        </article>

        {/* Program outline */}
        {pp && (
          <aside className="lg:sticky lg:top-[84px] lg:self-start" aria-label="Структура программы">
            <div className="rounded-xl border border-line bg-surface">
              <div className="border-b border-line p-4">
                <p className="text-[12.5px] font-semibold text-ink-muted">Программа</p>
                <Link to={`/learning/program/${pp.program.id}`} className="mt-0.5 block text-[15px] font-bold leading-snug hover:text-brand-800">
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
                        className={cx("flex items-start gap-3 rounded-lg px-2.5 py-2.5 text-[13.5px]", current ? "bg-brand-50" : "hover:bg-canvas")}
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
            {lesson.relatedIds.length > 0 && (
              <div className="mt-4 px-1">
                <p className="text-[12.5px] font-semibold text-ink-muted">Связанные материалы</p>
                <ul className="mt-2 flex flex-col gap-1.5">
                  {lesson.relatedIds.map((rid) => {
                    const r = s.lessons.find((l) => l.id === rid);
                    if (!r || r.status !== "published") return null;
                    return (
                      <li key={rid}>
                        <Link to={`/learning/lesson/${rid}`} className="text-[13.5px] font-semibold text-brand-700 hover:text-brand-900">
                          {r.title}
                        </Link>
                      </li>
                    );
                  })}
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
