import { useMemo } from "react";
import { Link, useSearchParams } from "react-router";
import { ArrowUpRight, Search, SearchX, SlidersHorizontal, X } from "@/ui/icons";
import { useApp } from "@/store/store";
import { LEARNER_ID } from "@/data/org";
import { catalogOrder } from "@/data/lessons";
import { programs } from "@/data/programs";
import { activeAssignments, lessonStatus, programProgress } from "@/engine/derive";
import type { Lesson } from "@/domain/types";
import { Button, EmptyState, PageHeader, ProgressBar, StatusLabel, cx } from "@/ui/primitives";
import { dueLabel, formatLabel, levelLabel, plural } from "@/ui/format";
import { Cover } from "../common";

const SECTIONS = ["F&B", "Reservations", "Front Office", "Housekeeping", "Hotel Operations"];

function LessonCard({ l, status }: { l: Lesson; status: string }) {
  return (
    <li>
      <Link to={`/learning/lesson/${l.id}`} className="card-interactive group flex h-full flex-col overflow-hidden">
        <div className="relative aspect-[16/10] overflow-hidden bg-surface-muted">
          <Cover
            src={l.cover}
            alt={l.coverAlt}
            position={l.coverPosition}
            className="transition-transform duration-700 ease-out group-hover:scale-[1.04]"
          />
          <span className="absolute left-3 top-3 rounded-full bg-surface/90 px-2.5 py-0.5 text-[11px] font-semibold text-ink backdrop-blur-sm">
            {formatLabel[l.format]}
          </span>
        </div>
        <div className="flex flex-1 flex-col p-5">
          <p className="text-[12px] font-medium text-ink-subtle">
            {l.section} · {levelLabel[l.level]}
          </p>
          <h3 className="mt-1.5 text-[16px] font-bold leading-snug text-ink">{l.title}</h3>
          <p className="mt-1.5 line-clamp-2 text-[13.5px] leading-relaxed text-ink-muted">{l.summary}</p>
          <div className="mt-auto flex items-center justify-between gap-3 pt-4 text-[12.5px]">
            <span className="text-ink-subtle">{l.format === "article" ? `${l.minutes} мин` : "Видео"}</span>
            <StatusLabel status={status as never} />
          </div>
        </div>
      </Link>
    </li>
  );
}

export function CatalogPage() {
  const s = useApp();
  const [params, setParams] = useSearchParams();
  const q = params.get("q") ?? "";
  const section = params.get("section") ?? "";
  const format = params.get("format") ?? "";
  const level = params.get("level") ?? "";
  const status = params.get("status") ?? "";
  const sort = params.get("sort") ?? "default";
  const isLearner = s.role === "learner";

  const set = (k: string, v: string | null) => {
    const next = new URLSearchParams(params);
    if (!v || next.get(k) === v) next.delete(k);
    else next.set(k, v);
    setParams(next, { replace: true });
  };

  const published = s.lessons.filter((l) => l.status === "published");
  const results = useMemo(() => {
    const needle = q.trim().toLowerCase().replace(/ё/g, "е");
    let list = published.filter((l) => {
      const st = lessonStatus(s, LEARNER_ID, l.id);
      const hay = `${l.title} ${l.summary} ${l.section} ${l.source}`.toLowerCase().replace(/ё/g, "е");
      if (needle && !hay.includes(needle)) return false;
      if (section && l.section !== section) return false;
      if (format === "article" && l.format !== "article") return false;
      if (format === "video" && l.format === "article") return false;
      if (format === "practice" && !l.practiceId) return false;
      if (level && l.level !== level) return false;
      if (status && st !== status) return false;
      return true;
    });
    const order = (id: string) => {
      const i = catalogOrder.indexOf(id);
      return i === -1 ? -1 : i;
    };
    if (sort === "title") list = [...list].sort((a, b) => a.title.localeCompare(b.title, "ru"));
    else if (sort === "section") list = [...list].sort((a, b) => a.section.localeCompare(b.section) || order(a.id) - order(b.id));
    else list = [...list].sort((a, b) => order(a.id) - order(b.id));
    return list;
  }, [published, q, section, format, level, status, sort, s]);

  const anyFilter = !!(q || section || format || level || status);
  const myPrograms = activeAssignments(s, LEARNER_ID).map((a) => ({ a, p: programProgress(s, LEARNER_ID, a.programId) }));
  const fieldCls =
    "h-10 rounded-[11px] border border-line bg-surface px-3 text-[13.5px] font-semibold text-ink shadow-sm hover:border-line-strong focus:border-brand-900 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-brand-900";

  return (
    <div className="animate-in">
      <PageHeader
        title="Обучение"
        description="Короткие уроки и видео с практикой после каждого."
      />

      {isLearner && myPrograms.length > 0 && (
        <section aria-labelledby="my-programs" className="mb-10">
          <h2 id="my-programs" className="mb-3.5 text-[19px] font-bold tracking-tight text-ink">
            Мои программы
          </h2>
          <ul className="grid gap-4 md:grid-cols-2">
            {myPrograms.map(({ a, p }) => (
              <li key={a.id}>
                <Link to={`/learning/program/${p.program.id}`} className="card-interactive flex h-full items-center gap-4 p-4">
                  <span className="hidden size-16 shrink-0 overflow-hidden rounded-xl bg-surface-muted sm:block">
                    <Cover src={p.program.cover} alt="" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15.5px] font-bold text-ink">{p.program.title}</span>
                    <span className="mt-0.5 block text-[13px] text-ink-muted">
                      {p.done} из {p.total} шагов · {p.status === "completed" ? (p.exam.status === "passed" ? "экзамен сдан" : "осталась итоговая проверка") : dueLabel(a.dueDate)}
                    </span>
                    <ProgressBar value={p.percent} label={`Прогресс ${p.program.title}`} className="mt-2.5" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="catalog-title">
        {/* Clean modern Coursera-style category pills + compact filter row */}
        <div className="mb-5 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="catalog-title" className="text-[19px] font-bold tracking-tight text-ink">
              Материалы
            </h2>
            <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-0.5" role="group" aria-label="Раздел">
              <button
                onClick={() => set("section", null)}
                aria-pressed={!section}
                className={cx(
                  "h-8 shrink-0 rounded-full px-3.5 text-[13px] font-semibold transition-all",
                  !section ? "bg-brand-900 text-on-brand shadow-sm" : "bg-surface text-ink-muted ring-1 ring-line hover:bg-surface-sunken hover:text-ink",
                )}
              >
                Все
              </button>
              {SECTIONS.map((x) => (
                <button
                  key={x}
                  onClick={() => set("section", x)}
                  aria-pressed={section === x}
                  className={cx(
                    "h-8 shrink-0 rounded-full px-3.5 text-[13px] font-semibold transition-all",
                    section === x ? "bg-brand-900 text-on-brand shadow-sm" : "bg-surface text-ink-muted ring-1 ring-line hover:bg-surface-sunken hover:text-ink",
                  )}
                >
                  {x}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-start gap-2.5">
            <div className="relative w-full sm:w-[340px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-subtle" aria-hidden />
              <input
                type="search"
                name="catalog-q"
                autoComplete="off"
                value={q}
                onChange={(e) => set("q", e.target.value || null)}
                placeholder="Название или тема"
                aria-label="Поиск в каталоге"
                className={cx(fieldCls, "w-full pl-9 font-normal")}
              />
            </div>
            <details className="group" open={!!(format || level || status || sort !== "default")}>
              <summary className={cx(fieldCls, "inline-flex cursor-pointer list-none items-center gap-2 [&::-webkit-details-marker]:hidden")}>
                <SlidersHorizontal className="size-4" aria-hidden />
                Фильтры
              </summary>
              <div className="mt-2.5 flex flex-wrap gap-2.5">
                <select aria-label="Формат" value={format} onChange={(e) => set("format", e.target.value || null)} className={fieldCls}>
                  <option value="">Любой формат</option>
                  <option value="article">Статья</option>
                  <option value="video">Видео</option>
                  <option value="practice">Есть практика</option>
                </select>
                <select aria-label="Уровень" value={level} onChange={(e) => set("level", e.target.value || null)} className={fieldCls}>
                  <option value="">Любой уровень</option>
                  <option value="base">Базовый</option>
                  <option value="mid">Средний</option>
                </select>
                {isLearner && (
                  <select aria-label="Статус" value={status} onChange={(e) => set("status", e.target.value || null)} className={fieldCls}>
                    <option value="">Любой статус</option>
                    <option value="not_started">Не начато</option>
                    <option value="in_progress">В процессе</option>
                    <option value="completed">Завершено</option>
                  </select>
                )}
                <select id="sort" aria-label="Сортировка" value={sort} onChange={(e) => set("sort", e.target.value === "default" ? null : e.target.value)} className={fieldCls}>
                  <option value="default">Рекомендуемые</option>
                  <option value="section">По разделу</option>
                  <option value="title">По названию</option>
                </select>
              </div>
            </details>
          </div>

          {anyFilter && (
            <div className="flex min-h-6 items-center gap-3 text-[13px] text-ink-muted" aria-live="polite">
              <span className="tabular">
                Найдено: <strong className="text-ink">{results.length}</strong>
              </span>
              <button onClick={() => setParams({}, { replace: true })} className="inline-flex items-center gap-1 font-semibold text-brand-900 hover:underline">
                <X className="size-3.5" aria-hidden />
                Сбросить
              </button>
            </div>
          )}
        </div>

        {results.length === 0 ? (
          <EmptyState
            icon={SearchX}
            title="Ничего не найдено"
            text="Измените запрос или снимите часть фильтров."
            action={
              <Button variant="secondary" onClick={() => setParams({}, { replace: true })}>
                Сбросить фильтры
              </Button>
            }
          />
        ) : (
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {results.map((l) => (
              <LessonCard key={l.id} l={l} status={isLearner ? lessonStatus(s, LEARNER_ID, l.id) : "not_started"} />
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="all-programs" className="mt-12">
        <h2 id="all-programs" className="mb-3.5 text-[19px] font-bold tracking-tight text-ink">
          Программы
        </h2>
        <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {programs.map((p) => (
            <li key={p.id}>
              <Link to={`/learning/program/${p.id}`} className="card-interactive group flex h-full flex-col overflow-hidden">
                <span className="relative block aspect-[16/8] overflow-hidden bg-surface-muted">
                  <Cover src={p.cover} alt="" className="transition-transform duration-700 ease-out group-hover:scale-[1.04]" />
                </span>
                <span className="flex flex-1 flex-col p-5">
                  <span className="text-[17px] font-bold leading-snug text-ink">{p.title}</span>
                  <span className="mt-1 line-clamp-2 text-[13.5px] text-ink-muted">{p.summary}</span>
                  <span className="mt-auto flex items-center justify-between pt-4 text-[12.5px] font-semibold text-ink-subtle tabular">
                    {p.lessonIds.length} {plural(p.lessonIds.length, "урок", "урока", "уроков")} · {p.practiceIds.length} {plural(p.practiceIds.length, "тренировка", "тренировки", "тренировок")} · экзамен
                    <ArrowUpRight className="size-4 text-ink-subtle transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-brand-900" aria-hidden />
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
