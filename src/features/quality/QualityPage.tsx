import { useState } from "react";
import { Link, useSearchParams } from "react-router";
import { Plus } from "@/ui/icons";
import { useApp, defaultDue } from "@/store/store";
import { DEMO_TODAY, sites } from "@/data/org";
import { programs } from "@/data/programs";
import type { FindingCause, QualityFinding } from "@/domain/types";
import { Button, EmptyState, PageHeader, Panel, cx } from "@/ui/primitives";
import { Modal } from "@/ui/dialog";
import { fmtDate, fmtDateTime } from "@/ui/format";
import { Notice, RoleGate, deptName, personById, siteName } from "../business/shared";

const STATUS: Record<QualityFinding["status"], string> = {
  open: "Новое",
  in_progress: "В работе",
  recheck: "Повторная проверка",
  closed: "Закрыто",
};
const SEVERITY: Record<QualityFinding["severity"], { label: string; cls: string }> = {
  critical: { label: "Критичное", cls: "text-danger" },
  major: { label: "Существенное", cls: "text-warning" },
  minor: { label: "Незначительное", cls: "text-ink-muted" },
};
const CAUSE: Record<FindingCause, string> = {
  skill: "Пробел в навыке",
  process: "Процесс",
  resources: "Нехватка ресурсов",
  equipment: "Оборудование",
};

export function QualityPage() {
  return (
    <RoleGate allow={["manager"]} title="Качество">
      <Quality />
    </RoleGate>
  );
}

function Quality() {
  const s = useApp();
  const [params, setParams] = useSearchParams();
  const [msg, setMsg] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [status, setStatus] = useState<QualityFinding["status"] | "active">("active");
  const list = s.findings
    .filter((f) => (status === "active" ? f.status !== "closed" : f.status === status))
    .sort((a, b) => (a.severity === "critical" ? -1 : 0) - (b.severity === "critical" ? -1 : 0) || b.foundAt.localeCompare(a.foundAt));
  const sel = s.findings.find((f) => f.id === params.get("finding")) ?? list[0];
  const overdue = s.findings.filter((f) => f.status !== "closed" && f.dueDate && f.dueDate < DEMO_TODAY).length;

  return (
    <div className="animate-in">
      <PageHeader
        title="Качество"
        description="Отклонения от стандартов: причина, корректирующее действие с ответственным и сроком, повторная проверка. Обучение назначается, только если причина — навык."
        actions={
          <Button icon={Plus} onClick={() => setCreateOpen(true)}>
            Зафиксировать отклонение
          </Button>
        }
      />
      {msg && <Notice onClose={() => setMsg(null)}>{msg}</Notice>}

      <div className="mb-4 flex flex-wrap items-center gap-1.5" role="group" aria-label="Фильтр">
        {(["active", "open", "in_progress", "recheck", "closed"] as const).map((k) => (
          <button
            key={k}
            onClick={() => setStatus(k)}
            aria-pressed={status === k}
            className={cx("h-8 rounded-full px-3 text-[13px] font-semibold", status === k ? "bg-ink text-on-brand" : "text-ink-muted hover:bg-surface-sunken")}
          >
            {k === "active" ? "Открытые" : STATUS[k]} · {k === "active" ? s.findings.filter((f) => f.status !== "closed").length : s.findings.filter((f) => f.status === k).length}
          </button>
        ))}
        {overdue > 0 && <span className="ml-2 text-[13px] font-semibold text-danger">Просрочено действий: {overdue}</span>}
      </div>

      {list.length === 0 ? (
        <EmptyState title="Отклонений нет" text="Здесь появятся отклонения, найденные при обходах, проверках и по жалобам гостей." />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
          <ul className="flex flex-col gap-2" aria-label="Отклонения">
            {list.map((f) => (
              <li key={f.id}>
                <button
                  onClick={() => setParams({ finding: f.id }, { replace: true })}
                  aria-current={sel?.id === f.id ? "true" : undefined}
                  className={cx("w-full rounded-[12px] border px-4 py-3 text-left", sel?.id === f.id ? "border-brand-600 bg-brand-50/60" : "border-line bg-surface hover:border-line-strong")}
                >
                  <span className="flex items-baseline justify-between gap-2 text-[12.5px]">
                    <span className={cx("font-bold", SEVERITY[f.severity].cls)}>{SEVERITY[f.severity].label}</span>
                    <span className="text-ink-subtle">{STATUS[f.status]}</span>
                  </span>
                  <span className="mt-1 block text-[14px] font-semibold text-ink">{f.area}</span>
                  <span className="mt-0.5 line-clamp-2 block text-[13px] text-ink-muted">{f.description}</span>
                  <span className="mt-1 block text-[12px] text-ink-subtle">
                    {siteName(f.siteId)} · {deptName(f.departmentId)} · {fmtDate(f.foundAt)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {sel && <FindingPanel key={sel.id} f={sel} onDone={setMsg} />}
        </div>
      )}

      <CreateFinding open={createOpen} onOpenChange={setCreateOpen} onDone={(id) => { setStatus("active"); setParams({ finding: id }, { replace: true }); setMsg("Отклонение зафиксировано. Определите причину и ответственного."); }} />
    </div>
  );
}

function FindingPanel({ f, onDone }: { f: QualityFinding; onDone: (m: string) => void }) {
  const s = useApp();
  const decide = useApp((x) => x.decideFinding);
  const complete = useApp((x) => x.completeFindingAction);
  const recheck = useApp((x) => x.recheckFinding);
  const sop = f.sopId ? s.sops.find((d) => d.id === f.sopId) : undefined;
  const rule = sop?.rules.find((r) => r.id === f.ruleId);
  const team = s.people.filter((p) => p.departmentId === f.departmentId && p.siteId === f.siteId);
  const owner = f.ownerPersonId ? personById(s.people, f.ownerPersonId) : undefined;
  const assignment = f.assignmentId ? s.assignments.find((a) => a.id === f.assignmentId) : undefined;

  const [cause, setCause] = useState<FindingCause>("skill");
  const [ownerId, setOwnerId] = useState(team[0]?.id ?? "");
  const [due, setDue] = useState(defaultDue().slice(0, 10));
  const [action, setAction] = useState(rule ? `Разобрать п. ${rule.id} ${sop?.code} с наставником и пройти практику.` : "");
  const deptPrograms = programs.filter((p) => p.departmentId === f.departmentId);
  const [programId, setProgramId] = useState(deptPrograms[0]?.id ?? programs[0].id);
  const [note, setNote] = useState("");
  const field = "h-10 w-full rounded-[10px] border border-line-strong bg-surface px-3 text-[14px]";

  return (
    <Panel className="p-5 md:p-6">
      <p className={cx("text-[12.5px] font-bold", SEVERITY[f.severity].cls)}>
        {SEVERITY[f.severity].label} · {STATUS[f.status]}
      </p>
      <h2 className="mt-1 text-[20px] font-bold text-ink">{f.area}</h2>
      <p className="mt-2 text-[14.5px] text-ink">{f.description}</p>
      <p className="mt-2 text-[13.5px] text-ink-muted">Факт: {f.evidence}</p>
      <p className="mt-1 text-[13px] text-ink-subtle">
        {f.foundBy} · {fmtDateTime(f.foundAt)}
      </p>
      {sop && (
        <p className="mt-3 rounded-[10px] bg-surface-sunken px-3.5 py-2.5 text-[13.5px] text-ink">
          <Link to={`/standards/${sop.id}#rule-${f.ruleId}`} className="font-semibold text-brand-900 hover:underline">
            {sop.code} v{sop.version}, п. {f.ruleId}
          </Link>
          {rule ? `: ${rule.text}` : ""}
        </p>
      )}

      {f.status === "open" ? (
        <form
          className="mt-5 flex flex-col gap-3 border-t border-line pt-5 text-[14px]"
          onSubmit={(e) => {
            e.preventDefault();
            if (!ownerId || action.trim().length < 5) return;
            decide(f.id, { cause, ownerPersonId: ownerId, dueDate: due, action: action.trim(), programId: cause === "skill" ? programId : undefined });
            onDone(cause === "skill" ? "Действие назначено, обучение добавлено в план сотрудника." : "Корректирующее действие назначено.");
          }}
        >
          <fieldset>
            <legend className="mb-1.5 font-semibold">Причина</legend>
            <div className="flex flex-wrap gap-2">
              {(Object.keys(CAUSE) as FindingCause[]).map((c) => (
                <label key={c} className={cx("flex cursor-pointer items-center gap-2 rounded-[10px] border px-3 py-2", cause === c ? "border-brand-600 bg-brand-50/60" : "border-line")}>
                  <input type="radio" name="cause" checked={cause === c} onChange={() => setCause(c)} className="size-4 accent-[var(--color-brand-900)]" />
                  {CAUSE[c]}
                </label>
              ))}
            </div>
            {cause !== "skill" && <p className="mt-1.5 text-[13px] text-ink-muted">Обучение не назначается: причина не в навыке сотрудника.</p>}
          </fieldset>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1.5">
              <span className="font-semibold">Ответственный</span>
              <select value={ownerId} onChange={(e) => setOwnerId(e.target.value)} className={field}>
                {team.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-semibold">Срок</span>
              <input type="date" min={DEMO_TODAY} value={due} onChange={(e) => setDue(e.target.value)} className={field} />
            </label>
          </div>
          <label className="flex flex-col gap-1.5">
            <span className="font-semibold">Корректирующее действие</span>
            <input value={action} onChange={(e) => setAction(e.target.value)} className={field} />
          </label>
          {cause === "skill" && (
            <label className="flex flex-col gap-1.5">
              <span className="font-semibold">Назначить программу</span>
              <select value={programId} onChange={(e) => setProgramId(e.target.value)} className={field}>
                {(deptPrograms.length ? deptPrograms : programs).map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </label>
          )}
          <Button type="submit" className="self-start" disabled={!ownerId || action.trim().length < 5}>
            Назначить действие
          </Button>
        </form>
      ) : (
        <div className="mt-5 border-t border-line pt-5 text-[14px]">
          <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-3">
            <div>
              <dt className="text-[12.5px] text-ink-subtle">Причина</dt>
              <dd className="font-semibold">{f.cause ? CAUSE[f.cause] : "—"}</dd>
            </div>
            <div>
              <dt className="text-[12.5px] text-ink-subtle">Ответственный</dt>
              <dd className="font-semibold">
                {owner ? (
                  <Link to={`/business/people/${owner.id}`} className="hover:underline">
                    {owner.name}
                  </Link>
                ) : (
                  "—"
                )}
              </dd>
            </div>
            <div>
              <dt className="text-[12.5px] text-ink-subtle">Срок</dt>
              <dd className={cx("font-semibold", f.status !== "closed" && f.dueDate && f.dueDate < DEMO_TODAY && "text-danger")}>{fmtDate(f.dueDate)}</dd>
            </div>
          </dl>
          <p className="mt-3 text-ink">Действие: {f.action}</p>
          {assignment && <p className="mt-1 text-[13.5px] text-ink-muted">Назначено обучение: {programs.find((p) => p.id === assignment.programId)?.title}</p>}

          {f.status === "in_progress" && (
            <Button className="mt-4" variant="secondary" onClick={() => { complete(f.id); onDone("Действие отмечено выполненным. Проведите повторную проверку."); }}>
              Действие выполнено
            </Button>
          )}
          {f.status === "recheck" && (
            <div className="mt-4 flex flex-col gap-2">
              <label className="flex flex-col gap-1.5">
                <span className="font-semibold">Результат повторной проверки</span>
                <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Что проверили и когда" className={field} />
              </label>
              <div className="flex flex-wrap gap-2">
                <Button onClick={() => { recheck(f.id, true, note.trim()); onDone("Повторная проверка пройдена. Отклонение закрыто."); }}>Пройдена — закрыть</Button>
                <Button variant="secondary" onClick={() => { recheck(f.id, false, note.trim()); onDone("Повторная проверка не пройдена. Действие возвращено в работу."); }}>
                  Не пройдена
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      <section aria-label="История" className="mt-6 border-t border-line pt-4">
        <h3 className="text-[13px] font-bold uppercase tracking-[0.06em] text-ink-subtle">История</h3>
        <ol className="mt-2 flex flex-col gap-1.5 text-[13px]">
          {f.history.map((h, i) => (
            <li key={i} className="grid grid-cols-[110px_minmax(0,1fr)] gap-3">
              <span className="text-ink-subtle tabular">{fmtDateTime(h.at)}</span>
              <span className="text-ink-muted">{h.text}</span>
            </li>
          ))}
        </ol>
      </section>
    </Panel>
  );
}

function CreateFinding({ open, onOpenChange, onDone }: { open: boolean; onOpenChange: (o: boolean) => void; onDone: (id: string) => void }) {
  const s = useApp();
  const create = useApp((x) => x.createFinding);
  const approved = s.sops.filter((d) => d.status === "approved");
  const [site, setSite] = useState(sites[0].id);
  const [sopId, setSopId] = useState(approved[0]?.id ?? "");
  const sop = approved.find((d) => d.id === sopId);
  const [ruleId, setRuleId] = useState("1");
  const [area, setArea] = useState("");
  const [description, setDescription] = useState("");
  const [evidence, setEvidence] = useState("");
  const [severity, setSeverity] = useState<QualityFinding["severity"]>("major");
  const field = "h-10 w-full rounded-[10px] border border-line-strong bg-surface px-3 text-[14px]";
  const ok = area.trim().length >= 3 && description.trim().length >= 10 && !!sop;

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Зафиксировать отклонение"
      description="Опишите факт и укажите пункт стандарта. Причину определите после разбора."
      footer={
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            Отмена
          </Button>
          <Button
            disabled={!ok}
            onClick={() => {
              if (!sop) return;
              const id = create({
                siteId: site,
                departmentId: sop.departmentIds[0],
                area: area.trim(),
                sopId: sop.id,
                ruleId,
                description: description.trim(),
                evidence: evidence.trim() || "—",
                severity,
                foundBy: "Гульнара Е., проверка",
              });
              onOpenChange(false);
              setArea("");
              setDescription("");
              setEvidence("");
              onDone(id);
            }}
          >
            Сохранить
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-3 text-[14px]">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5">
            <span className="font-semibold">Объект</span>
            <select value={site} onChange={(e) => setSite(e.target.value)} className={field}>
              {sites.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="font-semibold">Где</span>
            <input value={area} onChange={(e) => setArea(e.target.value)} placeholder="Номер 305, стойка, зал…" className={field} />
          </label>
        </div>
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_110px]">
          <label className="flex flex-col gap-1.5">
            <span className="font-semibold">Стандарт</span>
            <select value={sopId} onChange={(e) => { setSopId(e.target.value); setRuleId("1"); }} className={field}>
              {approved.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.code} · {d.title}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="font-semibold">Пункт</span>
            <select value={ruleId} onChange={(e) => setRuleId(e.target.value)} className={field}>
              {sop?.rules.map((r) => (
                <option key={r.id} value={r.id}>
                  п. {r.id}
                </option>
              ))}
            </select>
          </label>
        </div>
        {sop && <p className="text-[13px] text-ink-muted">{sop.rules.find((r) => r.id === ruleId)?.text}</p>}
        <label className="flex flex-col gap-1.5">
          <span className="font-semibold">Что произошло</span>
          <textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} className="rounded-[10px] border border-line-strong px-3 py-2" />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="font-semibold">Факт / доказательство</span>
          <input value={evidence} onChange={(e) => setEvidence(e.target.value)} placeholder="Время, номер заявки, жалоба гостя" className={field} />
        </label>
        <fieldset className="flex flex-wrap gap-3">
          <legend className="mb-1.5 font-semibold">Критичность</legend>
          {(Object.keys(SEVERITY) as QualityFinding["severity"][]).map((k) => (
            <label key={k} className="flex items-center gap-2">
              <input type="radio" name="sev" checked={severity === k} onChange={() => setSeverity(k)} className="size-4 accent-[var(--color-brand-900)]" />
              {SEVERITY[k].label}
            </label>
          ))}
        </fieldset>
      </div>
    </Modal>
  );
}
