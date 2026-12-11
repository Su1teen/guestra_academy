import { useState, type ChangeEvent } from "react";
import { Link } from "react-router";
import { ArrowRight, CheckCircle2, FileUp, LayoutTemplate, Plus, Trash2 } from "@/ui/icons";
import { useApp } from "@/store/store";
import { COURSE_TEMPLATES } from "@/data/sops";
import { DEMO_TODAY } from "@/data/org";
import type { SopDocument, SopRule, SopRuleKind } from "@/domain/types";
import { RULE_KIND_LABEL, SECTION_DEPT, ackState, extractRules, nextVersion } from "@/engine/sop";
import { Button, Panel, cx } from "@/ui/primitives";
import { fmtDate } from "@/ui/format";
import { Modal } from "@/ui/dialog";
import { deptName } from "../business/shared";

const SECTIONS = ["Front Office", "Reservations", "F&B", "Housekeeping", "Hotel Operations"];
const CODE: Record<string, string> = { "Front Office": "FO", Reservations: "RES", Housekeeping: "HK", "F&B": "FB", "Hotel Operations": "OPS" };
const STATUS_LABEL: Record<SopDocument["status"], string> = { draft: "Черновик", approved: "Действует", archived: "Архив" };

/**
 * Standards library: text → rules the methodologist reviews → draft → approval with acknowledgement.
 * Text is extracted only from .txt/.md files; other formats need the text pasted.
 */
export function SopLibraryTab() {
  const s = useApp();
  const addSop = useApp((x) => x.addSop);
  const updateSop = useApp((x) => x.updateSop);
  const approveSop = useApp((x) => x.approveSop);
  const archiveSop = useApp((x) => x.archiveSop);
  const deleteSop = useApp((x) => x.deleteSop);

  const [title, setTitle] = useState("");
  const [section, setSection] = useState("Front Office");
  const [content, setContent] = useState("");
  const [fileName, setFileName] = useState("");
  const [fileError, setFileError] = useState<string | null>(null);
  const [rules, setRules] = useState<SopRule[] | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [approve, setApprove] = useState<SopDocument | null>(null);
  const [needAck, setNeedAck] = useState(true);
  const [due, setDue] = useState(new Date(new Date(DEMO_TODAY + "T00:00:00").getTime() + 7 * 86400000).toISOString().slice(0, 10));
  const [filter, setFilter] = useState<SopDocument["status"] | "all">("all");

  const handleFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!/\.(txt|md)$/i.test(file.name)) {
      setFileError("Из этого формата текст не извлекается. Скопируйте текст документа в поле ниже.");
      return;
    }
    setFileError(null);
    setFileName(file.name);
    if (!title.trim()) setTitle(file.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " "));
    const reader = new FileReader();
    reader.onload = () => {
      const txt = String(reader.result ?? "").trim();
      setContent(txt);
      setRules(null);
      if (!txt) setFileError("Файл пустой.");
    };
    reader.readAsText(file);
  };

  const parse = () => setRules(extractRules(content));
  const editRule = (id: string, patch: Partial<SopRule>) => setRules((r) => r?.map((x) => (x.id === id ? { ...x, ...patch } : x)) ?? null);
  const canSave = title.trim().length >= 4 && !!rules && rules.filter((r) => r.text.trim().length >= 8).length >= 2;

  const save = () => {
    if (!canSave || !rules) return;
    const code = CODE[section];
    const num = String(s.sops.filter((d) => d.code.startsWith(`SOP-${code}-`)).length + 1).padStart(2, "0");
    const clean = rules.filter((r) => r.text.trim().length >= 8).map((r, i) => ({ ...r, id: String(i + 1), text: r.text.trim() }));
    addSop({
      code: `SOP-${code}-${num}`,
      title: title.trim(),
      section,
      departmentIds: [SECTION_DEPT[section]],
      version: "1.0",
      status: "draft",
      owner: "Ирина В., методист",
      fileName: fileName || undefined,
      summary: clean[0].text.slice(0, 160),
      content: content.trim(),
      rules: clean,
      requiresAck: true,
    });
    setTitle("");
    setContent("");
    setFileName("");
    setRules(null);
    setNotice("Черновик сохранён. Утвердите его, чтобы стандарт увидели сотрудники.");
  };

  const newVersion = (d: SopDocument) => {
    const exists = s.sops.some((x) => x.code === d.code && x.status === "draft");
    if (exists) return setNotice(`У ${d.code} уже есть черновик новой версии.`);
    addSop({ ...d, status: "draft", version: nextVersion(d.version, false), changeNote: "", effectiveFrom: undefined, ackDueDate: undefined });
    setNotice(`Создан черновик ${d.code} v${nextVersion(d.version, false)}. Отредактируйте пункты и утвердите.`);
  };

  const fieldCls =
    "h-10 w-full min-w-0 rounded-[10px] border border-line-strong bg-surface px-3 text-[14px] text-ink focus:border-brand-900 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-brand-900";
  const list = s.sops.filter((d) => filter === "all" || d.status === filter).sort((a, b) => a.status.localeCompare(b.status) || a.code.localeCompare(b.code));

  return (
    <div className="flex flex-col gap-6">
      <Panel className="p-5">
        <h2 className="text-[16px] font-bold text-ink">Новый стандарт</h2>
        <div className="mt-3 grid gap-3 lg:grid-cols-[minmax(0,1fr)_200px_auto]">
          <input aria-label="Название стандарта" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Например: Встреча VIP-гостя" className={fieldCls} />
          <select aria-label="Подразделение" value={section} onChange={(e) => setSection(e.target.value)} className={fieldCls}>
            {SECTIONS.map((sec) => (
              <option key={sec} value={sec}>
                {sec}
              </option>
            ))}
          </select>
          <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-[10px] border border-line-strong px-3.5 text-[13.5px] font-semibold text-ink hover:border-brand-900/40">
            <FileUp className="size-4 shrink-0" aria-hidden />
            <span className="truncate">{fileName || "Текст из файла .txt / .md"}</span>
            <input type="file" accept=".txt,.md,text/plain,text/markdown" onChange={handleFile} className="sr-only" />
          </label>
        </div>
        {fileError && (
          <p role="alert" className="mt-2 text-[13px] font-semibold text-warning">
            {fileError}
          </p>
        )}
        <label className="mt-3 block">
          <span className="sr-only">Текст стандарта</span>
          <textarea
            rows={5}
            value={content}
            onChange={(e) => {
              setContent(e.target.value);
              setRules(null);
            }}
            placeholder="Текст стандарта: каждое требование с новой строки"
            className="w-full rounded-[10px] border border-line-strong bg-surface px-3 py-2 text-[13.5px] text-ink focus:border-brand-900"
          />
        </label>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button variant="secondary" onClick={parse} disabled={content.trim().length < 20}>
            Разобрать на пункты
          </Button>
          {rules && (
            <Button onClick={save} disabled={!canSave}>
              Сохранить черновик
            </Button>
          )}
        </div>

        {rules && (
          <div className="mt-4 border-t border-line pt-4">
            <p className="text-[13px] text-ink-muted">Проверьте пункты: тип определён по формулировке, исправьте при необходимости. Минимум 2 пункта.</p>
            <ol className="mt-3 flex flex-col gap-2">
              {rules.map((r, i) => (
                <li key={r.id} className="grid gap-2 sm:grid-cols-[2rem_150px_minmax(0,1fr)_auto] sm:items-start">
                  <span className="pt-2 text-[13px] font-bold text-ink-subtle tabular">{i + 1}.</span>
                  <select aria-label={`Тип пункта ${i + 1}`} value={r.kind} onChange={(e) => editRule(r.id, { kind: e.target.value as SopRuleKind })} className={fieldCls}>
                    {(Object.keys(RULE_KIND_LABEL) as SopRuleKind[]).map((k) => (
                      <option key={k} value={k}>
                        {RULE_KIND_LABEL[k]}
                      </option>
                    ))}
                  </select>
                  <textarea aria-label={`Текст пункта ${i + 1}`} rows={2} value={r.text} onChange={(e) => editRule(r.id, { text: e.target.value })} className="rounded-[10px] border border-line-strong px-3 py-2 text-[13.5px]" />
                  <button type="button" aria-label={`Удалить пункт ${i + 1}`} onClick={() => setRules((x) => x?.filter((y) => y.id !== r.id) ?? null)} className="grid size-10 place-items-center rounded-[10px] text-ink-subtle hover:text-danger">
                    <Trash2 className="size-4" aria-hidden />
                  </button>
                </li>
              ))}
            </ol>
            <button
              type="button"
              onClick={() => setRules((x) => [...(x ?? []), { id: `n${Date.now()}`, kind: "step", text: "" }])}
              className="mt-2 inline-flex items-center gap-1.5 text-[13px] font-semibold text-brand-900 hover:underline"
            >
              <Plus className="size-3.5" aria-hidden />
              Добавить пункт
            </button>
          </div>
        )}

        {notice && (
          <p role="status" className="mt-3 flex items-start gap-2 text-[13.5px] font-semibold text-success">
            <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden />
            {notice}
          </p>
        )}
      </Panel>

      <div>
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-3">
          <h2 className="text-[17px] font-bold text-ink">Документы</h2>
          <div className="flex gap-1.5" role="group" aria-label="Статус">
            {(["all", "approved", "draft", "archived"] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                aria-pressed={filter === f}
                className={cx("h-8 rounded-full px-3 text-[13px] font-semibold", filter === f ? "bg-ink text-on-brand" : "text-ink-muted hover:bg-surface-sunken")}
              >
                {f === "all" ? "Все" : STATUS_LABEL[f]}
              </button>
            ))}
          </div>
        </div>
        <Panel className="overflow-hidden">
          <ul className="divide-y divide-line">
            {list.map((d) => {
              const ack = ackState(s, d);
              return (
                <li key={d.id} className="flex flex-col gap-3 px-5 py-4 lg:flex-row lg:items-center">
                  <div className="min-w-0 flex-1">
                    <p className="text-[12.5px] font-semibold text-ink-subtle">
                      {d.code} · v{d.version} · <span className={d.status === "approved" ? "text-success" : d.status === "draft" ? "text-warning" : ""}>{STATUS_LABEL[d.status]}</span> ·{" "}
                      {d.departmentIds.map(deptName).join(", ")}
                    </p>
                    <p className="mt-0.5 text-[15px] font-bold text-ink">{d.title}</p>
                    <p className="mt-0.5 text-[12.5px] text-ink-muted">
                      {d.rules.length} пунктов · владелец {d.owner}
                      {d.effectiveFrom ? ` · действует с ${fmtDate(d.effectiveFrom)}` : ""}
                      {ack.audience.length > 0 && (
                        <span className={ack.overdue ? "font-semibold text-danger" : ""}>
                          {" "}
                          · ознакомлены {ack.done.length} из {ack.audience.length}
                          {ack.overdue ? ", срок прошёл" : ""}
                        </span>
                      )}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {d.status === "draft" && (
                      <>
                        <Button size="sm" onClick={() => { setApprove(d); setNeedAck(true); }}>
                          Утвердить
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => deleteSop(d.id)} aria-label={`Удалить черновик ${d.title}`} icon={Trash2}>
                          Удалить
                        </Button>
                      </>
                    )}
                    {d.status === "approved" && (
                      <>
                        <Link to={`/standards/${d.id}`} className="text-[13px] font-semibold text-ink-muted hover:text-ink">
                          Открыть
                        </Link>
                        <Link to={`/business/content/new?sop=${d.id}`} className="text-[13px] font-semibold text-brand-900 hover:underline">
                          Курс из стандарта
                        </Link>
                        <Button size="sm" variant="secondary" onClick={() => newVersion(d)}>
                          Новая версия
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => archiveSop(d.id)}>
                          В архив
                        </Button>
                      </>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </Panel>
        {list.some((d) => d.status === "draft") && <DraftEditor sops={list.filter((d) => d.status === "draft")} onChange={updateSop} />}
      </div>

      <Modal
        open={!!approve}
        onOpenChange={(o) => !o && setApprove(null)}
        title={approve ? `Утвердить ${approve.code} v${approve.version}` : ""}
        description="Стандарт станет действующим с сегодняшнего дня; предыдущая версия уйдёт в архив."
        footer={
          <>
            <Button variant="secondary" onClick={() => setApprove(null)}>
              Отмена
            </Button>
            <Button
              onClick={() => {
                if (!approve) return;
                approveSop(approve.id, { requiresAck: needAck, ackDueDate: due });
                setNotice(`${approve.code} v${approve.version} утверждён.${needAck ? " Сотрудники получили задачу на ознакомление." : ""}`);
                setApprove(null);
              }}
            >
              Утвердить
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-3 text-[14px]">
          <label className="flex items-center gap-2.5">
            <input type="checkbox" checked={needAck} onChange={(e) => setNeedAck(e.target.checked)} className="size-4 accent-[var(--color-brand-900)]" />
            Требовать подтверждение ознакомления от сотрудников отдела
          </label>
          {needAck && (
            <label className="flex flex-col gap-1.5">
              <span className="font-semibold">Срок ознакомления</span>
              <input type="date" min={DEMO_TODAY} value={due} onChange={(e) => setDue(e.target.value)} className="h-10 w-48 rounded-[10px] border border-line-strong px-3" />
            </label>
          )}
        </div>
      </Modal>
    </div>
  );
}

/** Drafts are edited inline: rule text and kind, plus the change note for a new version. */
function DraftEditor({ sops, onChange }: { sops: SopDocument[]; onChange: (id: string, patch: Partial<SopDocument>) => void }) {
  const [open, setOpen] = useState<string>(sops[0]?.id ?? "");
  const d = sops.find((x) => x.id === open) ?? sops[0];
  if (!d) return null;
  const setRule = (id: string, patch: Partial<SopRule>) => onChange(d.id, { rules: d.rules.map((r) => (r.id === id ? { ...r, ...patch } : r)) });
  return (
    <Panel className="mt-5 p-5" aria-label="Редактор черновика">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-[15px] font-bold text-ink">Черновик: {d.code} v{d.version}</h3>
        {sops.length > 1 && (
          <select aria-label="Черновик" value={d.id} onChange={(e) => setOpen(e.target.value)} className="h-9 rounded-[10px] border border-line-strong px-2 text-[13px]">
            {sops.map((x) => (
              <option key={x.id} value={x.id}>
                {x.code} v{x.version}
              </option>
            ))}
          </select>
        )}
      </div>
      <label className="mt-3 flex flex-col gap-1.5 text-[13.5px]">
        <span className="font-semibold">Что изменилось в этой версии</span>
        <input value={d.changeNote ?? ""} onChange={(e) => onChange(d.id, { changeNote: e.target.value })} className="h-10 rounded-[10px] border border-line-strong px-3" placeholder="Коротко для сотрудников" />
      </label>
      <ol className="mt-3 flex flex-col gap-2">
        {d.rules.map((r) => (
          <li key={r.id} className="grid gap-2 sm:grid-cols-[2rem_150px_minmax(0,1fr)] sm:items-start">
            <span className="pt-2 text-[13px] font-bold text-ink-subtle">п. {r.id}</span>
            <select aria-label={`Тип пункта ${r.id}`} value={r.kind} onChange={(e) => setRule(r.id, { kind: e.target.value as SopRuleKind })} className="h-10 rounded-[10px] border border-line-strong px-2 text-[13.5px]">
              {(Object.keys(RULE_KIND_LABEL) as SopRuleKind[]).map((k) => (
                <option key={k} value={k}>
                  {RULE_KIND_LABEL[k]}
                </option>
              ))}
            </select>
            <textarea aria-label={`Текст пункта ${r.id}`} rows={2} value={r.text} onChange={(e) => setRule(r.id, { text: e.target.value })} className="rounded-[10px] border border-line-strong px-3 py-2 text-[13.5px]" />
          </li>
        ))}
      </ol>
    </Panel>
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
