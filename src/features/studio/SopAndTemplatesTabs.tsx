import { useState, type ChangeEvent } from "react";
import { Link } from "react-router";
import { ArrowRight, CheckCircle2, FileText, FileUp, LayoutTemplate, Sparkles, Trash2 } from "lucide-react";
import { useApp } from "@/store/store";
import { COURSE_TEMPLATES } from "@/data/sops";
import { Button, Panel, Pill, cx } from "@/ui/primitives";
import { fmtDateTime } from "@/ui/format";

const SECTIONS = ["Front Office", "Reservations", "F&B", "Housekeeping", "Hotel Operations"];

export function SopLibraryTab() {
  const sops = useApp((s) => s.sops);
  const addSop = useApp((s) => s.addSop);
  const deleteSop = useApp((s) => s.deleteSop);

  const [title, setTitle] = useState("");
  const [section, setSection] = useState("Front Office");
  const [version, setVersion] = useState("1.0");
  const [summary, setSummary] = useState("");
  const [content, setContent] = useState("");
  const [mandatory, setMandatory] = useState(true);
  const [fileName, setFileName] = useState("");
  const [fileSizeKb, setFileSizeKb] = useState(0);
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
        if (txt) {
          setContent(txt);
          if (!summary.trim()) setSummary(txt.split(/\n+/)[0].slice(0, 180));
        }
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
      version: version.trim() || "1.0",
      fileName: fileName || `SOP-${deptCode}-${num}.pdf`,
      fileSizeKb: fileSizeKb || 180,
      summary: summary.trim() || text.slice(0, 160),
      content: text,
      steps: steps.length >= 2 ? steps : ["Изучить регламент и ключевые требования", "Применить стандарт в смене", "Подтвердить понимание в коротком тесте"],
      mandatory,
    });

    setTitle("");
    setSummary("");
    setContent("");
    setFileName("");
    setFileSizeKb(0);
    setNotice("SOP загружен в базу организации. Теперь из него можно в 1 клик собрать курс.");
    setTimeout(() => setNotice(null), 4000);
  };

  const fieldCls =
    "h-10 w-full rounded-[10px] border border-line-strong bg-surface px-3 text-[14px] text-ink focus:border-brand-900 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-brand-900";

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
      {/* Upload SOP Form */}
      <Panel className="self-start p-5 md:p-6">
        <div className="flex items-center gap-2.5">
          <span className="grid size-9 place-items-center rounded-xl bg-brand-50 text-brand-900">
            <FileUp className="size-4" aria-hidden />
          </span>
          <div>
            <h2 className="text-[16px] font-bold text-ink">Загрузить SOP</h2>
            <p className="text-[12.5px] text-ink-muted">PDF, DOCX, TXT или текст регламента</p>
          </div>
        </div>

        {notice && (
          <div role="status" className="mt-4 flex items-start gap-2 rounded-xl border border-emerald-100 bg-emerald-50 p-3 text-[13px] font-semibold text-emerald-700">
            <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span>{notice}</span>
          </div>
        )}

        <form onSubmit={submit} className="mt-4 flex flex-col gap-3.5">
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-line-strong bg-surface-sunken/70 px-4 py-5 text-center transition-colors hover:border-brand-900 hover:bg-brand-50/40">
            <FileUp className="size-5 text-brand-900" aria-hidden />
            <span className="mt-1.5 text-[13.5px] font-semibold text-ink">
              {fileName ? fileName : "Выберите файл SOP с компьютера"}
            </span>
            <span className="mt-0.5 text-[12px] text-ink-subtle">
              {fileName ? `${fileSizeKb} КБ · готов к загрузке` : "PDF, DOCX, TXT, MD · локально в браузере"}
            </span>
            <input type="file" accept=".pdf,.doc,.docx,.txt,.md" onChange={handleFile} className="sr-only" />
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-[13px] font-semibold text-ink">Название регламента *</span>
            <input
              required
              minLength={4}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Например: Стандарт встречи VIP-гостя"
              className={fieldCls}
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="text-[13px] font-semibold text-ink">Подразделение</span>
              <select value={section} onChange={(e) => setSection(e.target.value)} className={fieldCls}>
                {SECTIONS.map((sec) => (
                  <option key={sec} value={sec}>
                    {sec}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[13px] font-semibold text-ink">Версия</span>
              <input value={version} onChange={(e) => setVersion(e.target.value)} placeholder="1.0" className={fieldCls} />
            </label>
          </div>

          <label className="flex flex-col gap-1">
            <span className="text-[13px] font-semibold text-ink">Краткое описание</span>
            <input
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Что регулирует этот документ…"
              className={fieldCls}
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-[13px] font-semibold text-ink">Ключевые правила / текст (опционально)</span>
            <textarea
              rows={3}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Вставьте ключевые пункты — они автоматически подставятся при создании курса…"
              className="w-full rounded-[10px] border border-line-strong bg-surface px-3 py-2 text-[13.5px] text-ink focus:border-brand-900 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-brand-900"
            />
          </label>

          <label className="flex cursor-pointer items-center gap-2 text-[13.5px] font-medium text-ink">
            <input type="checkbox" checked={mandatory} onChange={(e) => setMandatory(e.target.checked)} className="size-4 accent-[var(--color-brand-900)]" />
            Обязателен к ознакомлению
          </label>

          <Button type="submit" icon={FileUp} disabled={title.trim().length < 4} className="mt-1 w-full">
            Загрузить SOP в базу
          </Button>
        </form>
      </Panel>

      {/* SOP List */}
      <div className="flex min-w-0 flex-col gap-3">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-[17px] font-bold text-ink">Загруженные SOP ({sops.length})</h2>
          <span className="text-[12.5px] text-ink-subtle">Любой SOP можно превратить в курс в 1 клик</span>
        </div>

        <ul className="flex flex-col gap-3">
          {sops.map((doc) => {
            const isOpen = expanded === doc.id;
            return (
              <li key={doc.id} className="rounded-[18px] border border-line bg-surface p-5 shadow-card">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-[12px] font-semibold text-ink-subtle">
                      <span className="font-mono text-brand-900">{doc.code}</span>
                      <span>·</span>
                      <span>{doc.section}</span>
                      <span>·</span>
                      <span>v{doc.version}</span>
                      {doc.mandatory && <Pill tone="brand">Обязательный</Pill>}
                    </div>
                    <h3 className="mt-1.5 text-[16px] font-bold text-ink">{doc.title}</h3>
                    <p className="mt-1 text-[13.5px] text-ink-muted">{doc.summary}</p>
                    <p className="mt-2 inline-flex items-center gap-1.5 text-[12px] text-ink-subtle">
                      <FileText className="size-3.5" aria-hidden />
                      {doc.fileName} ({doc.fileSizeKb} КБ) · обновлён {fmtDateTime(doc.updatedAt)}
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <Link
                      to={`/business/content/new?sop=${doc.id}`}
                      className="inline-flex h-9 items-center gap-1.5 rounded-[10px] bg-brand-900 px-3.5 text-[13px] font-semibold text-white shadow-sm transition-colors hover:bg-brand-800"
                    >
                      <Sparkles className="size-3.5" aria-hidden />
                      Создать курс из SOP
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
                </div>

                {isOpen && (
                  <div className="mt-4 border-t border-line pt-4 text-[13.5px] text-ink-muted">
                    <p className="whitespace-pre-line leading-relaxed">{doc.content}</p>
                    {doc.steps.length > 0 && (
                      <ol className="mt-3 list-decimal space-y-1 pl-5 text-ink">
                        {doc.steps.map((st, idx) => (
                          <li key={idx}>{st}</li>
                        ))}
                      </ol>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

export function CourseTemplatesTab() {
  return (
    <div>
      <p className="mb-4 text-[14px] text-ink-muted">
        Выберите готовый отраслевой шаблон — редактор автоматически заполнится структурой, шагами и связанными навыками. Останется уточнить детали вашего объекта и опубликовать.
      </p>
      <ul className="grid gap-4 md:grid-cols-2">
        {COURSE_TEMPLATES.map((tpl) => (
          <li key={tpl.id} className="card-interactive flex flex-col justify-between p-5">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-2.5 py-0.5 text-[12px] font-semibold text-brand-900">
                  <LayoutTemplate className="size-3.5" aria-hidden />
                  {tpl.badge}
                </span>
                <span className="text-[12.5px] font-medium text-ink-subtle">
                  {tpl.section} · ~{tpl.minutes} мин
                </span>
              </div>
              <h3 className="mt-3 text-[17px] font-extrabold text-ink">{tpl.title}</h3>
              <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-muted">{tpl.description}</p>

              <div className="mt-4 rounded-xl bg-surface-sunken p-3.5 text-[12.5px]">
                <p className="font-bold text-ink">Внутри шаблона:</p>
                <p className="mt-1 text-ink-muted">{tpl.draftTitle}</p>
              </div>
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-line pt-4">
              <span className={cx("text-[12.5px] font-medium text-ink-subtle")}>4 шага · готов к публикации</span>
              <Link
                to={`/business/content/new?template=${tpl.id}`}
                className="inline-flex items-center gap-1.5 text-[13.5px] font-bold text-brand-900 hover:text-brand-800"
              >
                Использовать шаблон
                <ArrowRight className="size-4" aria-hidden />
              </Link>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
