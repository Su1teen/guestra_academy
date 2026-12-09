import { useMemo } from "react";
import { Link, useSearchParams } from "react-router";
import { ArrowUpRight, Search, SearchX, X } from "lucide-react";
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
const FORMATS = [
  { id: "article", label: "Статья" },
  { id: "video", label: "Видео" },
  { id: "practice", label: "Есть практика" },
];
const LEVELS = [
  { id: "base", label: "Базовый" },
  { id: "mid", label: "Средний" },
];
const STATUSES = [
  { id: "not_started", label: "Не начато" },
  { id: "in_progress", label: "В процессе" },
  { id: "completed", label: "Завершено" },
];
const DURATIONS = [
  { id: "short", label: "До 5 минут" },
  { id: "video", label: "По факту просмотра" },
];

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      className={cx(
        "h-8 shrink-0 rounded-full border px-3 text-[13px] font-semibold transition-colors",
        active ? "border-brand-900 bg-brand-900 text-white" : "border-line bg-surface text-ink-muted hover:border-line-strong hover:text-ink",
      )}
    >
      {children}
    </button>
  );
}

function LessonCard({ l, status }: { l: Lesson; status: string }) {
  return (
    <li>
      <Link to={`/learning/lesson/${l.id}`} className="group flex h-full flex-col overflow-hidden rounded-xl border border-line bg-surface transition-colors hover:border-brand-600">
        <div className="relative aspect-[16/10] overflow-hidden bg-surface-muted">
          <Cover src={l.cover} alt={l.coverAlt} position={l.coverPosition} className="transition-transform duration-300 group-hover:scale-[1.02]" />
          <span className="absolute left-3 top-3 rounded-md bg-surface/95 px-2 py-1 text-[12px] font-bold text-ink">{formatLabel[l.format]}</span>
        </div>
        <div className="flex flex-1 flex-col p-4">
          <p className="text-[12.5px] font-semibold text-ink-muted">
            {l.section} · {levelLabel[l.level]}
          </p>
          <h3 className="mt-1 text-[16px] font-bold leading-snug text-ink">{l.title}</h3>
          <p className="mt-1.5 line-clamp-2 text-[13.5px] leading-snug text-ink-muted">{l.summary}</p>
          <div className="mt-auto flex items-center justify-between gap-3 pt-4 text-[13px]">
            <span className="text-ink-muted">{l.format === "article" ? `${l.minutes} мин` : "Длительность по факту"}</span>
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
  const section = params.get("section");
  const format = params.get("format");
  const level = params.get("level");
  const status = params.get("status");
  const dur = params.get("dur");
  const sort = params.get("sort") ?? "default";
  const isLearner = s.role === "learner";

  const set = (k: string, v: string | null) => {
    const next = new URLSearchParams(params);
    if (v === null || next.get(k) === v) next.delete(k);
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
      if (dur === "short" && !(l.format === "article" && l.minutes <= 5)) return false;
      if (dur === "video" && l.format === "article") return false;
      return true;
    });
    const order = (id: string) => {
      const i = catalogOrder.indexOf(id);
      return i === -1 ? -1 : i; // studio-published items first
    };
    if (sort === "title") list = [...list].sort((a, b) => a.title.localeCompare(b.title, "ru"));
    else if (sort === "section") list = [...list].sort((a, b) => a.section.localeCompare(b.section) || order(a.id) - order(b.id));
    else list = [...list].sort((a, b) => order(a.id) - order(b.id));
    return list;
  }, [published, q, section, format, level, status, dur, sort, s]);

  const anyFilter = !!(q || section || format || level || status || dur);
  const myPrograms = activeAssignments(s, LEARNER_ID).map((a) => ({ a, p: programProgress(s, LEARNER_ID, a.programId) }));

  return (
    <div className="animate-in">
      <PageHeader title="Learning" description="Программы по ролям, статьи, видео и практика. Материалы на русском; внешние видео — на английском, с русским введением." />

      {isLearner && myPrograms.length > 0 && (
        <section aria-labelledby="my-programs" className="mb-10">
          <h2 id="my-programs" className="mb-3 text-[18px] font-bold">
            Мои программы
          </h2>
          <ul className="grid gap-3 md:grid-cols-2">
            {myPrograms.map(({ a, p }) => (
              <li key={a.id}>
                <Link to={`/learning/program/${p.program.id}`} className="flex h-full items-center gap-4 rounded-xl border border-line bg-surface p-4 hover:border-brand-600">
                  <span className="hidden size-16 shrink-0 overflow-hidden rounded-lg bg-surface-muted sm:block">
                    <Cover src={p.program.cover} alt="" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-bold">{p.program.title}</span>
                    <span className="mt-0.5 block text-[13px] text-ink-muted">
                      {p.done} из {p.total} шагов · {p.status === "completed" ? (p.exam.status === "passed" ? "экзамен сдан" : "осталась итоговая проверка") : dueLabel(a.dueDate)}
                    </span>
                    <ProgressBar value={p.percent} label={`Прогресс ${p.program.title}`} className="mt-2" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="catalog-title">
        <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <h2 id="catalog-title" className="text-[18px] font-bold">
            Каталог материалов
          </h2>
          <div className="flex items-center gap-2">
            <div className="relative w-full md:w-[300px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-subtle" aria-hidden />
              <input
                type="search"
                name="catalog-q"
                autoComplete="off"
                value={q}
                onChange={(e) => set("q", e.target.value || null)}
                placeholder="Название, тема, раздел…"
                aria-label="Поиск в каталоге"
                className="h-10 w-full rounded-[9px] border border-line bg-surface pl-9 pr-3 text-sm focus:border-brand-600 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-brand-600"
              />
            </div>
            <label className="sr-only" htmlFor="sort">
              Сортировка
            </label>
            <select
              id="sort"
              value={sort}
              onChange={(e) => set("sort", e.target.value === "default" ? null : e.target.value)}
              className="h-10 rounded-[9px] border border-line bg-surface px-3 text-sm font-semibold text-ink focus:border-brand-600 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-brand-600"
            >
              <option value="default">Рекомендуемый порядок</option>
              <option value="section">По разделу</option>
              <option value="title">По названию</option>
            </select>
          </div>
        </div>

        <div className="mb-6 flex flex-col gap-2.5">
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0" role="group" aria-label="Раздел">
            {SECTIONS.map((x) => (
              <Chip key={x} active={section === x} onClick={() => set("section", x)}>
                {x}
              </Chip>
            ))}
          </div>
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0" role="group" aria-label="Формат, уровень, статус, длительность">
            {FORMATS.map((x) => (
              <Chip key={x.id} active={format === x.id} onClick={() => set("format", x.id)}>
                {x.label}
              </Chip>
            ))}
            <span className="mx-1 w-px shrink-0 self-stretch bg-line" aria-hidden />
            {LEVELS.map((x) => (
              <Chip key={x.id} active={level === x.id} onClick={() => set("level", x.id)}>
                {x.label}
              </Chip>
            ))}
            <span className="mx-1 w-px shrink-0 self-stretch bg-line" aria-hidden />
            {isLearner &&
              STATUSES.map((x) => (
                <Chip key={x.id} active={status === x.id} onClick={() => set("status", x.id)}>
                  {x.label}
                </Chip>
              ))}
            {isLearner && <span className="mx-1 w-px shrink-0 self-stretch bg-line" aria-hidden />}
            {DURATIONS.map((x) => (
              <Chip key={x.id} active={dur === x.id} onClick={() => set("dur", x.id)}>
                {x.label}
              </Chip>
            ))}
          </div>
          <div className="flex min-h-6 items-center gap-3 text-[13px] text-ink-muted" aria-live="polite">
            <span className="tabular">
              Найдено: {results.length} из {published.length}
            </span>
            {anyFilter && (
              <button onClick={() => setParams({}, { replace: true })} className="inline-flex items-center gap-1 font-semibold text-brand-700 hover:text-brand-900">
                <X className="size-3.5" aria-hidden />
                Сбросить фильтры
              </button>
            )}
          </div>
        </div>

        {results.length === 0 ? (
          <EmptyState
            icon={SearchX}
            title="Ничего не найдено"
            text="Измените запрос или снимите часть фильтров. Поиск идёт по названию, описанию и разделу."
            action={
              <Button variant="secondary" onClick={() => setParams({}, { replace: true })}>
                Сбросить фильтры
              </Button>
            }
          />
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {results.map((l) => (
              <LessonCard key={l.id} l={l} status={isLearner ? lessonStatus(s, LEARNER_ID, l.id) : "not_started"} />
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="all-programs" className="mt-12">
        <h2 id="all-programs" className="mb-3 text-[18px] font-bold">
          Все программы
        </h2>
        <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
          {programs.map((p) => (
            <li key={p.id}>
              <Link to={`/learning/program/${p.id}`} className="group flex items-center gap-4 px-4 py-3.5 hover:bg-canvas md:px-5">
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-semibold">{p.title}</span>
                  <span className="block truncate text-[13px] text-ink-muted">{p.summary}</span>
                </span>
                <span className="hidden shrink-0 text-[13px] text-ink-muted sm:block tabular">
                  {p.lessonIds.length} {plural(p.lessonIds.length, "урок", "урока", "уроков")} · {p.practiceIds.length} практ. · экзамен
                </span>
                <ArrowUpRight className="size-4 shrink-0 text-ink-subtle" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
