import { useState, type ChangeEvent } from "react";
import { Link } from "react-router";
import { ArrowRight, CheckCircle2, ChevronDown, FileText, FileUp, LayoutTemplate, Sparkles, Trash2 } from "lucide-react";
import { useApp } from "@/store/store";
import { COURSE_TEMPLATES } from "@/data/sops";
import { Button, Panel, Pill, cx } from "@/ui/primitives";
import { fmtDateTime } from "@/ui/format";

const SECTIONS = ["Front Office", "Reservations", "F&B", "Housekeeping", "Hotel Operations"];

/**
 * Simplified, ultra-intuitive SOP library:
 * Single-row quick upload (file + title + department + button) with optional notes collapsed.
 */
export function SopLibraryTab() {
  const sops = useApp((s) => s.sops);
  const addSop = useApp((s) => s.addSop);
  const deleteSop = useApp((s) => s.deleteSop);

  const [title, setTitle] = useState("");
  const [section, setSection] = useState("Front Office");
  const [content, setContent] = useState("");
  const [fileName, setFileName] = useState("");
  const [fileSizeKb, setFileSizeKb] = useState(0);
  const [showExtra, setShowExtra] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);

  const handleFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    setFileSizeKb(Math.max(1, Math.round(file.size / 1024)));
    if (!title.trim()) {
      setTitle(file.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " "));
    }
    if (/\.(txt|md)$/i.test(file.name)) {
      const reader = new FileReader();
      reader.onload = () => {
        const txt = String(reader.result ?? "").trim();
        if (txt) setContent(txt);
      };
      reader.readAsText(file);
    }
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 4) return;
    const deptCode = section === "Front Office" ? "FO" : section === "Reservations" ? "RES" : section === "Housekeeping" ? "HK" : section === "F&B" ? "FB" : "OPS";
    const num = String(sops.length + 1).padStart(2, "0");
    const text =
      content.trim() ||
      `Внутренний стандарт отеля «${title.trim()}» для подразделения ${section}. Документ загружен руководителем для обучения и соблюдения единых стандартов сервиса.`;
    const steps = text
      .split(/\n+/)
      .map((x) => x.replace(/^[-•\d.)\s]+/, "").trim())
      .filter((x) => x.length > 8)
      .slice(0, 5);

    addSop({
      code: `SOP-${deptCode}-${num}`,
      title: title.trim(),
      section,
      version: "1.0",
      fileName: fileName || `SOP-${deptCode}-${num}.pdf`,
      fileSizeKb: fileSizeKb || 180,
      summary: text.slice(0, 160),
      content: text,
      steps: steps.length >= 2 ? steps : ["Изучить регламент и ключевые требования", "Применить стандарт в смене", "Подтвердить понимание в коротком тесте"],
      mandatory: true,
    });

    setTitle("");
    setContent("");
    setFileName("");
    setFileSizeKb(0);
    setShowExtra(false);
    setNotice("SOP загружен — теперь нажмите «Создать курс из SOP», чтобы сразу превратить его в урок.");
    setTimeout(() => setNotice(null), 4000);
  };

  const fieldCls =
    "h-10 w-full min-w-0 rounded-[10px] border border-line-strong bg-surface px-3 text-[14px] text-ink focus:border-brand-900 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-brand-900";

  return (
    <div className="flex flex-col gap-6">
      {/* Simple 1-row Quick Upload Bar */}
      <Panel className="p-5">
        <form onSubmit={submit} className="flex flex-col gap-3">
          <div className="grid gap-3 lg:grid-cols-[minmax(0,260px)_minmax(0,1fr)_180px_auto] lg:items-center">
            <label className="flex h-10 cursor-pointer items-center gap-2.5 rounded-[10px] border border-dashed border-brand-900/45 bg-brand-50/50 px-3.5 text-[13.5px] font-semibold text-brand-900 transition-colors hover:bg-brand-50">
              <FileUp className="size-4 shrink-0" aria-hidden />
              <span className="truncate">{fileName ? `${fileName} (${fileSizeKb} КБ)` : "Выбрать файл (PDF / DOCX / TXT)"}</span>
              <input type="file" accept=".pdf,.doc,.docx,.txt,.md" onChange={handleFile} className="sr-only" />
            </label>

            <input
              required
              minLength={4}
              aria-label="Название регламента"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Например: Стандарт встречи VIP-гостя"
              className={fieldCls}
            />

            <select aria-label="Подразделение" value={section} onChange={(e) => setSection(e.target.value)} className={fieldCls}>
              {SECTIONS.map((sec) => (
                <option key={sec} value={sec}>
                  {sec}
                </option>
              ))}
            </select>

            <Button type="submit" icon={FileUp} disabled={title.trim().length < 4}>
              Загрузить SOP в базу
            </Button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[12.5px] text-ink-subtle">
            <span>Файл подставит название автоматически. Загрузка работает локально в демо.</span>
            <button
              type="button"
              onClick={() => setShowExtra((v) => !v)}
              aria-expanded={showExtra}
              className="inline-flex items-center gap-1 font-semibold text-brand-900 hover:underline"
            >
              {showExtra ? "Скрыть текст регламента" : "Вставить текст вручную"}
              <ChevronDown className={cx("size-3.5 transition-transform", showExtra && "rotate-180")} aria-hidden />
            </button>
          </div>

          {showExtra && (
            <textarea
              rows={3}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Вставьте ключевые пункты регламента — они сразу попадут в шаблон курса…"
              className="w-full rounded-[10px] border border-line-strong bg-surface px-3 py-2 text-[13.5px] text-ink focus:border-brand-900 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-brand-900"
            />
          )}
        </form>

        {notice && (
          <div role="status" className="mt-3 flex items-start gap-2 rounded-xl border border-emerald-100 bg-emerald-50 p-3 text-[13px] font-semibold text-emerald-700">
            <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span>{notice}</span>
          </div>
        )}
      </Panel>

      {/* Clean full-width SOP list */}
      <div>
        <div className="mb-3 flex items-baseline justify-between gap-2">
          <h2 className="text-[17px] font-bold text-ink">Документы SOP ({sops.length})</h2>
          <span className="text-[13px] text-ink-subtle">Любой регламент можно превратить в курс в 1 клик</span>
        </div>

        <ul className="grid gap-3.5 md:grid-cols-2 xl:grid-cols-3">
          {sops.map((doc) => {
            const isOpen = expanded === doc.id;
            return (
              <li key={doc.id} className="card-interactive flex flex-col justify-between p-5">
                <div>
                  <div className="flex items-center justify-between gap-2 text-[12px] font-semibold text-ink-subtle">
                    <span className="font-mono text-brand-900">
                      {doc.code} · v{doc.version}
                    </span>
                    {doc.mandatory && <Pill tone="brand">Обязательный</Pill>}
                  </div>
                  <h3 className="mt-2 text-[16px] font-bold leading-snug text-ink">{doc.title}</h3>
                  <p className="mt-1 line-clamp-2 text-[13.5px] text-ink-muted">{doc.summary}</p>
                  <p className="mt-2.5 inline-flex items-center gap-1.5 text-[12px] text-ink-subtle">
                    <FileText className="size-3.5 shrink-0" aria-hidden />
                    <span className="truncate">{doc.section} · {doc.fileSizeKb} КБ · {fmtDateTime(doc.updatedAt)}</span>
                  </p>

                  {isOpen && (
                    <div className="mt-3.5 border-t border-line pt-3.5 text-[13px] text-ink-muted">
                      <p className="whitespace-pre-line leading-relaxed">{doc.content}</p>
                    </div>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-3.5">
                  <Link
                    to={`/business/content/new?sop=${doc.id}`}
                    className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-[10px] bg-brand-900 px-3 text-[13px] font-semibold text-white shadow-sm transition-colors hover:bg-brand-800"
                  >
                    <Sparkles className="size-3.5" aria-hidden />
                    Создать курс
                  </Link>
                  <button
                    type="button"
                    onClick={() => setExpanded(isOpen ? null : doc.id)}
                    className="h-9 rounded-[10px] border border-line px-3 text-[13px] font-semibold text-ink-muted hover:border-line-strong hover:text-ink"
                  >
                    {isOpen ? "Скрыть" : "Текст"}
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteSop(doc.id)}
                    aria-label={`Удалить ${doc.title}`}
                    className="grid size-9 place-items-center rounded-[10px] border border-line text-ink-subtle hover:border-danger/40 hover:text-danger"
                  >
                    <Trash2 className="size-4" aria-hidden />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

/** Wide 4-column Course Templates showcase across desktop width. */
export function CourseTemplatesTab() {
  return (
    <div>
      <p className="mb-4 text-[14px] text-ink-muted">
        Выберите готовый шаблон — редактор автоматически заполнится структурой, шагами и связанными навыками.
      </p>
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {COURSE_TEMPLATES.map((tpl) => (
          <li key={tpl.id} className="card-interactive flex flex-col justify-between p-5">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-2.5 py-0.5 text-[11.5px] font-semibold text-brand-900">
                  <LayoutTemplate className="size-3.5" aria-hidden />
                  {tpl.badge}
                </span>
                <span className="text-[12px] font-medium text-ink-subtle">~{tpl.minutes} мин</span>
              </div>
              <h3 className="mt-3 text-[16.5px] font-extrabold leading-snug text-ink">{tpl.title}</h3>
              <p className="mt-1.5 text-[13px] leading-relaxed text-ink-muted">{tpl.description}</p>

              <div className="mt-4 rounded-xl bg-surface-sunken p-3 text-[12.5px]">
                <p className="font-bold text-ink">Пример внутри:</p>
                <p className="mt-0.5 text-ink-muted">{tpl.draftTitle}</p>
              </div>
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-line pt-3.5">
              <span className="text-[12px] font-medium text-ink-subtle">{tpl.section} · 4 шага</span>
              <Link
                to={`/business/content/new?template=${tpl.id}`}
                className="inline-flex items-center gap-1 text-[13px] font-bold text-brand-900 hover:text-brand-800"
              >
                Использовать шаблон
                <ArrowRight className="size-3.5" aria-hidden />
              </Link>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
