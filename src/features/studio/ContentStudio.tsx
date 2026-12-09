import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router";
import * as Tabs from "@radix-ui/react-tabs";
import { Archive, ArrowLeft, Eye, FilePlus2, FileUp, LayoutTemplate, PenLine, RotateCcw, Send, Upload } from "lucide-react";
import { useApp } from "@/store/store";
import type { ArticleBlock, Lesson, Level, PublishStatus } from "@/domain/types";
import { programs, simulations } from "@/data/programs";
import { exams } from "@/data/exams";
import { questions } from "@/data/questions";
import { skills } from "@/data/skills";
import { COURSE_TEMPLATES } from "@/data/sops";
import { ConfirmDialog } from "@/ui/dialog";
import { Button, ButtonLink, DemoNote, EmptyState, PageHeader, Pill, cx } from "@/ui/primitives";
import { fmtDateTime, formatLabel, levelLabel, plural } from "@/ui/format";
import { ArticleBody } from "../learning/LessonPage";
import { Notice, RoleGate } from "../business/shared";
import { CourseTemplatesTab, SopLibraryTab } from "./SopAndTemplatesTabs";

const STATUS: Record<PublishStatus, { label: string; tone: "neutral" | "warning" | "success" | "info" }> = {
  draft: { label: "Черновик", tone: "neutral" },
  review: { label: "На согласовании", tone: "warning" },
  published: { label: "Опубликован", tone: "success" },
  archived: { label: "В архиве", tone: "info" },
};
export const SECTION_DEPT: Record<string, string> = { "F&B": "fb", Reservations: "res", "Front Office": "fo", Housekeeping: "hk", "Hotel Operations": "ops" };
const COVERS = [
  ["/assets/photos/shift-briefing.webp", "Брифинг команды перед сменой"],
  ["/assets/photos/hotel-team-mosaic.webp", "Гостиничная команда"],
  ["/assets/photos/service-mosaic.webp", "Детали гостиничного сервиса"],
  ["/assets/photos/dining-evening.webp", "Сервированный зал ресторана вечером"],
  ["/assets/photos/front-desk-talk.webp", "Разговор с гостем у стойки"],
  ["/assets/photos/room-check.webp", "Проверка готовности номера"],
  ["/assets/photos/crm-desk.webp", "Работа администратора в системе бронирования"],
  ["/assets/photos/restaurant-welcome.webp", "Встреча гостей в ресторане"],
] as const;

const ver = (v: string) => (/^\d/.test(v) ? `v${v}` : v);

function StudioGate({ children }: { children: React.ReactNode }) {
  return (
    <RoleGate allow={["creator", "manager"]} title="Content Studio">
      {children}
    </RoleGate>
  );
}

// ── List ────────────────────────────────────────────────────────────────────

export function ContentStudio() {
  return (
    <StudioGate>
      <StudioList />
    </StudioGate>
  );
}

function StudioList() {
  const lessons = useApp((s) => s.lessons);
  const sops = useApp((s) => s.sops);
  const [params, setParams] = useSearchParams();
  const activeTab = params.get("tab") ?? "lessons";
  const [filter, setFilter] = useState<PublishStatus | "">("");
  const counts = useMemo(() => Object.fromEntries((Object.keys(STATUS) as PublishStatus[]).map((k) => [k, lessons.filter((l) => l.status === k).length])), [lessons]);
  const rows = lessons
    .filter((l) => !filter || l.status === filter)
    .sort((a, b) => Number(b.createdBy === "studio") - Number(a.createdBy === "studio") || (b.updatedAt ?? "").localeCompare(a.updatedAt ?? "") || a.id.localeCompare(b.id));

  const setTab = (v: string) => setParams(v === "lessons" ? {} : { tab: v }, { replace: true });

  return (
    <div className="animate-in">
      <PageHeader
        title="Курсы и база SOP"
        description="Загружайте регламенты отеля, собирайте курсы по готовым шаблонам и публикуйте материалы в каталог обучения."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" icon={FileUp} onClick={() => setTab("sops")}>
              Загрузить SOP
            </Button>
            <Button variant="secondary" icon={LayoutTemplate} onClick={() => setTab("templates")}>
              По шаблону
            </Button>
            <ButtonLink to="/business/content/new" icon={FilePlus2}>
              Новая статья
            </ButtonLink>
          </div>
        }
      />
      <Tabs.Root value={activeTab} onValueChange={setTab}>
        <Tabs.List aria-label="Типы материалов" className="mb-6 flex gap-1 overflow-x-auto border-b border-line">
          {[
            ["lessons", `Уроки · ${lessons.length}`],
            ["sops", `База SOP · ${sops.length}`],
            ["templates", `Шаблоны курсов · ${COURSE_TEMPLATES.length}`],
            ["programs", `Программы · ${programs.length}`],
            ["sims", `Симуляции · ${simulations.length}`],
            ["exams", `Экзамены · ${exams.length}`],
            ["questions", `Банк вопросов · ${questions.length}`],
          ].map(([v, l]) => (
            <Tabs.Trigger key={v} value={v} className="-mb-px shrink-0 border-b-2 border-transparent px-3 py-2.5 text-[14px] font-semibold text-ink-muted data-[state=active]:border-brand-900 data-[state=active]:text-brand-900">
              {l}
            </Tabs.Trigger>
          ))}
        </Tabs.List>

        <Tabs.Content value="sops">
          <SopLibraryTab />
        </Tabs.Content>

        <Tabs.Content value="templates">
          <CourseTemplatesTab />
        </Tabs.Content>

        <Tabs.Content value="lessons">
          <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Фильтр по статусу">
            <Chip active={!filter} onClick={() => setFilter("")}>
              Все · {lessons.length}
            </Chip>
            {(Object.keys(STATUS) as PublishStatus[]).map((k) => (
              <Chip key={k} active={filter === k} onClick={() => setFilter(k)}>
                {STATUS[k].label} · {counts[k]}
              </Chip>
            ))}
          </div>
          {rows.length === 0 ? (
            <EmptyState title="Нет материалов с этим статусом" action={filter === "draft" ? <ButtonLink to="/business/content/new">Новая статья</ButtonLink> : undefined} />
          ) : (
            <div className="overflow-hidden rounded-xl border border-line bg-surface">
              <table className="w-full text-left text-[14px]">
                <thead className="hidden border-b border-line bg-canvas/60 text-[12.5px] text-ink-muted md:table-header-group">
                  <tr>
                    <th className="px-4 py-2.5 font-semibold">Материал</th>
                    <th className="px-4 py-2.5 font-semibold">Раздел</th>
                    <th className="px-4 py-2.5 font-semibold">Версия</th>
                    <th className="px-4 py-2.5 font-semibold">Статус</th>
                    <th className="px-4 py-2.5 font-semibold">Изменён</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {rows.map((l) => (
                    <tr key={l.id} className="relative flex flex-col gap-1.5 px-4 py-3 hover:bg-canvas/60 md:table-row md:p-0">
                      <td className="md:px-4 md:py-3">
                        <Link to={`/business/content/${l.id}`} className="font-semibold after:absolute after:inset-0 after:content-['']">
                          {l.title}
                        </Link>
                        <span className="block text-[13px] text-ink-muted">
                          {l.id} · {formatLabel[l.format]}
                          {l.createdBy === "studio" ? " · создан в Studio" : ""}
                        </span>
                      </td>
                      <td className="text-[13.5px] text-ink-muted md:px-4 md:py-3">{l.section}</td>
                      <td className="text-[13.5px] tabular md:px-4 md:py-3">{ver(l.version)}</td>
                      <td className="md:px-4 md:py-3">
                        <Pill tone={STATUS[l.status].tone}>{STATUS[l.status].label}</Pill>
                      </td>
                      <td className="text-[13px] text-ink-muted md:px-4 md:py-3">{l.updatedAt ? fmtDateTime(l.updatedAt) : "исходный каталог"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Tabs.Content>

        <ReadOnlyTab value="programs" rows={programs.map((p) => ({ id: p.id, title: p.title, meta: `${p.lessonIds.length} ${plural(p.lessonIds.length, "урок", "урока", "уроков")} · ${p.practiceIds.length} ${plural(p.practiceIds.length, "практика", "практики", "практик")} · экзамен ${p.examId}` }))} />
        <ReadOnlyTab value="sims" rows={simulations.map((x) => ({ id: x.id, title: x.title, meta: `${x.mechanicLabel} · ~${x.minutes} мин` }))} />
        <ReadOnlyTab value="exams" rows={exams.map((e) => ({ id: e.id, title: e.title, meta: `версия ${e.version} · проходной ${e.passScore} · ${e.status === "ready" ? "готов" : "в разработке"}` }))} />
        <ReadOnlyTab value="questions" rows={questions.map((q) => ({ id: q.id, title: q.prompt, meta: q.type === "multi" ? "несколько ответов" : q.type === "truefalse" ? "верно / неверно" : "один ответ" }))} />
      </Tabs.Root>
      <DemoNote className="mt-4">Архивирование не удаляет прогресс и попытки: материал исчезает из каталога, история сотрудников сохраняется.</DemoNote>
    </div>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick} aria-pressed={active} className={cx("h-9 rounded-full border px-3.5 text-[13.5px] font-semibold", active ? "border-brand-900 bg-brand-900 text-white" : "border-line-strong bg-surface text-ink hover:border-brand-600")}>
      {children}
    </button>
  );
}

function ReadOnlyTab({ value, rows }: { value: string; rows: { id: string; title: string; meta: string }[] }) {
  return (
    <Tabs.Content value={value}>
      <p className="mb-3 text-[13.5px] text-ink-muted">Опубликованная версия из исходного каталога. Редактирование и согласование этих типов — после подключения backend (V1).</p>
      <ul className="flex flex-col divide-y divide-line rounded-xl border border-line bg-surface">
        {rows.map((r) => (
          <li key={r.id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-4 py-3 text-[14px]">
            <span className="min-w-0">
              <span className="font-semibold">{r.title}</span>
              <span className="block text-[13px] text-ink-muted">
                {r.id} · {r.meta}
              </span>
            </span>
            <Pill tone="success">Опубликован</Pill>
          </li>
        ))}
      </ul>
    </Tabs.Content>
  );
}

// ── Editor ──────────────────────────────────────────────────────────────────

interface Draft {
  title: string;
  summary: string;
  section: string;
  level: Level;
  minutes: string;
  skillIds: string[];
  cover: string;
  coverAlt: string;
  format: "article" | "youtube";
  paragraphs: string;
  stepsTitle: string;
  steps: string;
  youtubeId: string;
}

function toDraft(l?: Lesson): Draft {
  if (!l) return { title: "", summary: "", section: "Front Office", level: "base", minutes: "5", skillIds: [], cover: COVERS[0][0], coverAlt: COVERS[0][1], format: "article", paragraphs: "", stepsTitle: "", steps: "", youtubeId: "" };
  const steps = l.body?.find((b): b is Extract<ArticleBlock, { kind: "steps" }> => b.kind === "steps");
  return {
    title: l.title,
    summary: l.summary,
    section: l.section,
    level: l.level,
    minutes: String(l.minutes),
    skillIds: l.skillIds,
    cover: l.cover,
    coverAlt: l.coverAlt,
    format: l.format === "youtube" ? "youtube" : "article",
    paragraphs: (l.body ?? []).filter((b) => b.kind === "p").map((b) => (b as { text: string }).text).join("\n\n"),
    stepsTitle: steps?.title ?? "",
    steps: steps?.steps.join("\n") ?? "",
    youtubeId: l.video?.kind === "youtube" ? l.video.id : "",
  };
}

const YT = /^[A-Za-z0-9_-]{11}$/;
function validate(d: Draft) {
  const e: Partial<Record<keyof Draft, string>> = {};
  if (d.title.trim().length < 5) e.title = "Название — минимум 5 символов.";
  if (d.summary.trim().length < 10) e.summary = "Описание — минимум 10 символов.";
  const m = Number(d.minutes);
  if (!Number.isInteger(m) || m < 1 || m > 120) e.minutes = "Целое число минут от 1 до 120.";
  if (!d.skillIds.length) e.skillIds = "Выберите хотя бы один навык.";
  if (d.coverAlt.trim().length < 5) e.coverAlt = "Опишите обложку для экранного диктора.";
  if (d.format === "article" && !d.paragraphs.trim()) e.paragraphs = "Добавьте хотя бы один абзац.";
  if (d.format === "youtube" && !YT.test(d.youtubeId.trim())) e.youtubeId = "ID видео YouTube — 11 символов, например dQw4w9WgXcQ.";
  if (d.stepsTitle.trim() && !d.steps.trim()) e.steps = "Добавьте шаги или очистите заголовок блока.";
  return e;
}

function buildBody(d: Draft): ArticleBlock[] {
  const ps = d.paragraphs
    .split(/\n\s*\n/)
    .map((x) => x.trim().replace(/\s+/g, " "))
    .filter(Boolean)
    .map((text) => ({ kind: "p" as const, text }));
  const steps = d.steps
    .split("\n")
    .map((x) => x.trim())
    .filter(Boolean);
  const out: ArticleBlock[] = [...ps];
  if (steps.length) out.splice(Math.min(1, out.length), 0, { kind: "steps", title: d.stepsTitle.trim() || "Порядок действий", steps });
  return out;
}

const bump = (v: string) => {
  const [maj, min = "0"] = v.split(".");
  return `${maj}.${Number(min) + 1}`;
};

export function StudioEditor() {
  return (
    <StudioGate>
      <Editor />
    </StudioGate>
  );
}

function Editor() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const nav = useNavigate();
  const lessons = useApp((s) => s.lessons);
  const sops = useApp((s) => s.sops);
  const saveLesson = useApp((s) => s.saveLesson);
  const setLessonStatus = useApp((s) => s.setLessonStatus);
  const existing = id && id !== "new" ? lessons.find((l) => l.id === id) : undefined;
  const tplId = !existing ? searchParams.get("template") : null;
  const sopId = !existing ? searchParams.get("sop") : null;

  const [d, setD] = useState<Draft>(() => {
    if (existing) return toDraft(existing);
    if (tplId) {
      const tpl = COURSE_TEMPLATES.find((t) => t.id === tplId);
      if (tpl) {
        return {
          title: tpl.draftTitle,
          summary: tpl.draftSummary,
          section: tpl.section,
          level: tpl.level,
          minutes: tpl.minutes,
          skillIds: tpl.skillIds,
          cover: tpl.cover,
          coverAlt: tpl.coverAlt,
          format: "article",
          paragraphs: tpl.paragraphs,
          stepsTitle: tpl.stepsTitle,
          steps: tpl.steps,
          youtubeId: "",
        };
      }
    }
    if (sopId) {
      const doc = sops.find((x) => x.id === sopId);
      if (doc) {
        return {
          title: doc.title,
          summary: doc.summary,
          section: doc.section in SECTION_DEPT ? doc.section : "Front Office",
          level: "base",
          minutes: "5",
          skillIds: ["K05", "K04"],
          cover: COVERS[0][0],
          coverAlt: COVERS[0][1],
          format: "article",
          paragraphs: doc.content,
          stepsTitle: `Порядок по ${doc.code}`,
          steps: doc.steps.join("\n"),
          youtubeId: "",
        };
      }
    }
    return toDraft(undefined);
  });
  const [dirty, setDirty] = useState(false);
  const [touched, setTouched] = useState(false);
  const [tab, setTab] = useState<"edit" | "preview">("edit");
  const [msg, setMsg] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<null | "publish" | "archive">(null);
  const errors = validate(d);
  const valid = Object.keys(errors).length === 0;
  const editable = !existing || existing.createdBy === "studio";
  const up = (patch: Partial<Draft>) => {
    setDirty(true);
    setD((x) => ({ ...x, ...patch }));
  };

  useEffect(() => {
    if (!dirty || !editable) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty, editable]);

  if (id && id !== "new" && !existing) return <EmptyState title="Материал не найден" text="Возможно, демо было сброшено." action={<ButtonLink to="/business/content">В Content Studio</ButtonLink>} />;

  const nextId = () => {
    const n = lessons.filter((l) => l.createdBy === "studio").length + 1;
    let k = n;
    while (lessons.some((l) => l.id === `LS${String(k).padStart(2, "0")}`)) k++;
    return `LS${String(k).padStart(2, "0")}`;
  };

  const compose = (): Lesson => {
    const base = existing;
    const versionNext = !base ? "0.1" : base.status === "published" ? bump(base.version) : base.version;
    return {
      ...(base ?? { relatedIds: [], createdBy: "studio" as const, source: "Guestra Academy · материал методиста (демо)", status: "draft" as PublishStatus }),
      id: base?.id ?? nextId(),
      title: d.title.trim(),
      summary: d.summary.trim(),
      section: d.section,
      departmentId: SECTION_DEPT[d.section],
      level: d.level,
      minutes: Number(d.minutes),
      skillIds: d.skillIds,
      cover: d.cover,
      coverAlt: d.coverAlt.trim(),
      format: d.format,
      body: d.format === "article" ? buildBody(d) : undefined,
      video: d.format === "youtube" ? { kind: "youtube", id: d.youtubeId.trim(), url: `https://www.youtube.com/watch?v=${d.youtubeId.trim()}` } : undefined,
      intro: d.format === "youtube" ? d.paragraphs.trim() || undefined : undefined,
      version: versionNext,
      createdBy: "studio",
    } as Lesson;
  };

  const FIELD_ID: Partial<Record<keyof Draft, string>> = {
    title: "f1",
    summary: "f2",
    minutes: "f4",
    coverAlt: "f6",
    youtubeId: "f7",
    paragraphs: "f8",
    steps: "f10",
  };

  const save = () => {
    setTouched(true);
    if (!valid) {
      const firstKey = (Object.keys(errors) as (keyof Draft)[]).find((k) => FIELD_ID[k]);
      if (firstKey) document.getElementById(FIELD_ID[firstKey]!)?.focus();
      return null;
    }
    const l = compose();
    saveLesson(l);
    setDirty(false);
    return l;
  };

  const preview = useMemo(() => (valid ? compose() : null), [d, valid]); // eslint-disable-line react-hooks/exhaustive-deps
  const field = "w-full rounded-lg border border-line-strong bg-surface px-3 text-[14px]";
  const err = (k: keyof Draft) =>
    touched && errors[k] ? (
      <span id={`${k}-err`} className="text-[13px] font-semibold text-danger">
        {errors[k]}
      </span>
    ) : null;
  const aria = (k: keyof Draft) => {
    const ids = [k === "paragraphs" ? "paragraphs-hint" : "", touched && errors[k] ? `${k}-err` : ""].filter(Boolean).join(" ");
    return { "aria-invalid": touched && !!errors[k], "aria-describedby": ids || undefined };
  };

  return (
    <div className="animate-in">
      <Link to="/business/content" className="mb-5 inline-flex items-center gap-1.5 text-[14px] font-semibold text-ink-muted hover:text-ink">
        <ArrowLeft className="size-4" aria-hidden />
        Content Studio
      </Link>
      <header className="mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-[13px] font-semibold text-ink-muted">
            {existing ? `${existing.id} · ${ver(existing.version)}` : "Новый материал"}
            {existing && (
              <>
                {" · "}
                <Pill tone={STATUS[existing.status].tone}>{STATUS[existing.status].label}</Pill>
              </>
            )}
          </p>
          <h1 className="mt-1 text-[26px] font-bold leading-tight md:text-[30px]">{existing ? (editable ? "Редактирование" : existing.title) : "Новая статья"}</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          {editable && (
            <Button
              variant="secondary"
              icon={PenLine}
              onClick={() => {
                const l = save();
                if (!l) return;
                setMsg(existing ? `Изменения сохранены${existing.status === "published" ? `: опубликована версия ${l.version}` : ""}.` : `Черновик ${l.id} создан.`);
                if (!existing) nav(`/business/content/${l.id}`, { replace: true });
              }}
            >
              {existing ? "Сохранить" : "Сохранить черновик"}
            </Button>
          )}
          {existing?.status === "draft" && editable && (
            <Button
              variant="secondary"
              icon={Send}
              onClick={() => {
                if (!save()) return;
                setLessonStatus(existing.id, "review");
                setMsg("Отправлено на согласование.");
              }}
            >
              На согласование
            </Button>
          )}
          {existing && (existing.status === "draft" || existing.status === "review") && (
            <Button icon={Upload} onClick={() => (valid ? setConfirm("publish") : setTouched(true))}>
              Опубликовать
            </Button>
          )}
          {existing?.status === "published" && (
            <Button variant="secondary" icon={Archive} onClick={() => setConfirm("archive")}>
              В архив
            </Button>
          )}
          {existing?.status === "archived" && (
            <Button
              variant="secondary"
              icon={RotateCcw}
              onClick={() => {
                setLessonStatus(existing.id, "draft");
                setMsg("Материал возвращён в черновики. Чтобы показать его в каталоге, опубликуйте снова.");
              }}
            >
              Вернуть в черновики
            </Button>
          )}
        </div>
      </header>
      {msg && <Notice onClose={() => setMsg(null)}>{msg}</Notice>}
      {existing?.status === "published" && (
        <p className="mb-5 text-[14px] text-ink-muted">
          Материал виден в каталоге.{" "}
          <Link to={`/learning/lesson/${existing.id}`} className="font-semibold text-ink underline underline-offset-2">
            Открыть в Learning
          </Link>
        </p>
      )}

      {!editable ? (
        <div className="max-w-[760px]">
          <p className="mb-5 rounded-lg bg-canvas px-4 py-3 text-[14px] text-ink-muted">
            Исходный материал каталога. Здесь доступны публикация и архивирование; редактирование текста исходных материалов — после подключения backend с согласованием версий.
          </p>
          <div className="aspect-[16/10] overflow-hidden rounded-xl bg-surface-muted">
            <img src={existing!.cover} alt={existing!.coverAlt} className="h-full w-full object-cover" />
          </div>
          <p className="mt-4 text-[15px] text-ink-muted">{existing!.summary}</p>
        </div>
      ) : (
        <>
          <div role="tablist" aria-label="Режим" className="mb-5 inline-flex rounded-lg border border-line bg-surface p-1">
            {[
              ["edit", "Редактор", PenLine],
              ["preview", "Предпросмотр", Eye],
            ].map(([v, l, Icon]) => {
              const I = Icon as typeof Eye;
              return (
                <button
                  key={v as string}
                  role="tab"
                  aria-selected={tab === v}
                  onClick={() => {
                    if (v === "preview") setTouched(true);
                    setTab(v as "edit" | "preview");
                  }}
                  className={cx("inline-flex h-9 items-center gap-2 rounded-md px-3.5 text-[14px] font-semibold", tab === v ? "bg-brand-900 text-white" : "text-ink-muted hover:text-ink")}
                >
                  <I className="size-4" aria-hidden />
                  {l as string}
                </button>
              );
            })}
          </div>

          {tab === "preview" ? (
            preview ? (
              <article className="max-w-[760px]" aria-label="Предпросмотр">
                <p className="mb-3 text-[12.5px] font-semibold uppercase tracking-[0.08em] text-brass">Предпросмотр · так увидит сотрудник</p>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-[13px] text-ink-muted">
                  <Pill tone="brand">{formatLabel[preview.format]}</Pill>
                  <span>{preview.section}</span>
                  <span aria-hidden>·</span>
                  <span>{levelLabel[preview.level]} уровень</span>
                  <span aria-hidden>·</span>
                  <span>{preview.minutes} мин</span>
                </div>
                <h2 className="mt-3 text-[28px] font-bold leading-tight md:text-[34px]">{preview.title}</h2>
                <p className="mt-3 text-[17px] text-ink-muted">{preview.summary}</p>
                <div className="mt-6 aspect-[16/10] overflow-hidden rounded-xl bg-surface-muted">
                  <img src={preview.cover} alt={preview.coverAlt} className="h-full w-full object-cover" />
                </div>
                <div className="mt-8">
                  {preview.format === "article" ? (
                    <ArticleBody lesson={preview} />
                  ) : (
                    <div className="rounded-xl border border-line bg-surface p-5 text-[14px]">
                      <p className="font-semibold">Видео YouTube · {preview.video!.id}</p>
                      <p className="mt-1 text-ink-muted">В уроке плеер загрузится только после нажатия (youtube-nocookie). Здесь — без стороннего плеера.</p>
                      {preview.intro && <p className="mt-3">{preview.intro}</p>}
                    </div>
                  )}
                </div>
              </article>
            ) : (
              <EmptyState title="Предпросмотр недоступен" text="Исправьте отмеченные поля в редакторе." action={<Button variant="secondary" onClick={() => setTab("edit")}>К редактору</Button>} />
            )
          ) : (
            <form
              className="grid max-w-[920px] gap-5 lg:grid-cols-2"
              onSubmit={(e) => {
                e.preventDefault();
              }}
              noValidate
            >
              <div className="flex flex-col gap-1.5 lg:col-span-2">
                <label htmlFor="f1" className="text-[14px] font-semibold">Название</label>
                <input id="f1" value={d.title} onChange={(e) => up({ title: e.target.value })} maxLength={120} className={cx(field, "h-10")} {...aria("title")} />
                {err("title")}
              </div>
              <div className="flex flex-col gap-1.5 lg:col-span-2">
                <label htmlFor="f2" className="text-[14px] font-semibold">Краткое описание</label>
                <textarea id="f2" value={d.summary} onChange={(e) => up({ summary: e.target.value })} rows={2} maxLength={300} className={cx(field, "py-2")} {...aria("summary")} />
                {err("summary")}
              </div>
              <fieldset className="flex flex-col gap-1.5">
                <legend className="mb-1.5 text-[14px] font-semibold">Формат</legend>
                <div className="flex gap-4 text-[14px]">
                  {(["article", "youtube"] as const).map((f) => (
                    <label key={f} className="flex items-center gap-2">
                      <input type="radio" name="format" checked={d.format === f} onChange={() => up({ format: f })} className="size-4 accent-[var(--color-brand-900)]" />
                      {f === "article" ? "Статья" : "Видео YouTube"}
                    </label>
                  ))}
                </div>
              </fieldset>
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2 flex flex-col gap-1.5">
                  <label htmlFor="f3" className="text-[14px] font-semibold">Раздел</label>
                  <select id="f3" value={d.section} onChange={(e) => up({ section: e.target.value })} className={cx(field, "h-10")}>
                    {Object.keys(SECTION_DEPT).map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="f4" className="text-[14px] font-semibold">Минут</label>
                  <input id="f4" type="number" inputMode="numeric" min={1} max={120} value={d.minutes} onChange={(e) => up({ minutes: e.target.value })} className={cx(field, "h-10 tabular")} {...aria("minutes")} />
                </div>
                <span className="col-span-3">{err("minutes")}</span>
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="f5" className="text-[14px] font-semibold">Уровень</label>
                <select id="f5" value={d.level} onChange={(e) => up({ level: e.target.value as Level })} className={cx(field, "h-10")}>
                  {Object.entries(levelLabel).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>
              <fieldset className="lg:row-span-2" {...aria("skillIds")}>
                <legend className="mb-1.5 text-[14px] font-semibold">Связанные навыки</legend>
                <div className="grid max-h-56 gap-1.5 overflow-y-auto rounded-lg border border-line p-3 text-[13.5px]">
                  {skills.map((k) => (
                    <label key={k.id} className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={d.skillIds.includes(k.id)}
                        onChange={(e) => up({ skillIds: e.target.checked ? [...d.skillIds, k.id] : d.skillIds.filter((x) => x !== k.id) })}
                        className="size-4 accent-[var(--color-brand-900)]"
                      />
                      {k.name}
                    </label>
                  ))}
                </div>
                {err("skillIds")}
              </fieldset>

              <fieldset className="lg:col-span-2">
                <legend className="mb-1.5 text-[14px] font-semibold">Обложка</legend>
                <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
                  {COVERS.map(([src, alt]) => (
                    <label key={src} className={cx("relative aspect-[16/10] cursor-pointer overflow-hidden rounded-md border-2", d.cover === src ? "border-brand-700" : "border-transparent")}>
                      <input type="radio" name="cover" className="sr-only" checked={d.cover === src} onChange={() => up({ cover: src, coverAlt: alt })} />
                      <img src={src} alt={alt} className="h-full w-full object-cover" loading="lazy" />
                    </label>
                  ))}
                </div>
                <div className="mt-3 flex flex-col gap-1.5">
                  <label htmlFor="f6" className="text-[13.5px] font-semibold">Альтернативный текст обложки</label>
                  <input id="f6" value={d.coverAlt} onChange={(e) => up({ coverAlt: e.target.value })} maxLength={140} className={cx(field, "h-10")} {...aria("coverAlt")} />
                  {err("coverAlt")}
                </div>
              </fieldset>

              {d.format === "youtube" && (
                <div className="flex flex-col gap-1.5 lg:col-span-2">
                  <label htmlFor="f7" className="text-[14px] font-semibold">ID видео YouTube</label>
                  <input id="f7" name="youtubeId" autoComplete="off" spellCheck={false} value={d.youtubeId} onChange={(e) => up({ youtubeId: e.target.value })} placeholder="11 символов из ссылки…" className={cx(field, "h-10 max-w-xs font-mono")} {...aria("youtubeId")} />
                  {err("youtubeId")}
                  <span className="text-[12.5px] text-ink-subtle">Видео не загружается на сервер: в уроке откроется youtube-nocookie по нажатию.</span>
                </div>
              )}
              <div className="flex flex-col gap-1.5 lg:col-span-2">
                <label htmlFor="f8" className="text-[14px] font-semibold">{d.format === "article" ? "Текст статьи" : "Русскоязычное введение к видео"}</label>
                <textarea id="f8" value={d.paragraphs} onChange={(e) => up({ paragraphs: e.target.value })} rows={8} className={cx(field, "py-2 leading-relaxed")} {...aria("paragraphs")} />
                <span id="paragraphs-hint" className="text-[12.5px] text-ink-subtle">Абзацы разделяйте пустой строкой.</span>
                {err("paragraphs")}
              </div>
              {d.format === "article" && (
                <div className="grid gap-3 lg:col-span-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="f9" className="text-[14px] font-semibold">Блок шагов · заголовок</label>
                    <input id="f9" value={d.stepsTitle} onChange={(e) => up({ stepsTitle: e.target.value })} placeholder="Порядок действий…" className={cx(field, "h-10")} />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="f10" className="text-[14px] font-semibold">Шаги · по одному в строке</label>
                    <textarea id="f10" value={d.steps} onChange={(e) => up({ steps: e.target.value })} rows={4} className={cx(field, "py-2")} {...aria("steps")} />
                    {err("steps")}
                  </div>
                </div>
              )}
            </form>
          )}
        </>
      )}

      <ConfirmDialog
        open={!!confirm}
        onOpenChange={(o) => !o && setConfirm(null)}
        title={confirm === "publish" ? "Опубликовать в каталоге?" : "Отправить в архив?"}
        description={
          confirm === "publish"
            ? "Материал появится в Learning у сотрудников организации (в этом браузере). Публикации за пределами демо не происходит."
            : "Материал исчезнет из каталога. Прогресс и попытки сотрудников сохранятся; вернуть материал можно из архива."
        }
        confirmLabel={confirm === "publish" ? "Опубликовать" : "В архив"}
        onConfirm={() => {
          if (!existing) return;
          if (confirm === "publish") {
            if (editable && !save()) return;
            if (existing.version.startsWith("0.")) saveLesson({ ...compose(), version: "1.0" });
            setLessonStatus(existing.id, "published");
            setMsg("Опубликовано. Материал виден в Learning.");
          } else {
            setLessonStatus(existing.id, "archived");
            setMsg("Материал в архиве. История сотрудников сохранена.");
          }
        }}
      />
    </div>
  );
}
