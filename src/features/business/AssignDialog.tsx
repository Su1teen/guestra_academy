import { useEffect, useMemo, useState } from "react";
import { useApp } from "@/store/store";
import { departments, DEMO_TODAY, sites } from "@/data/org";
import { programs } from "@/data/programs";
import { Modal } from "@/ui/dialog";
import { Button, cx } from "@/ui/primitives";
import { fmtDate, plural } from "@/ui/format";

const endSentence = (t: string) => (t.endsWith(".") ? t : t + ".");

const addDays = (iso: string, d: number) => {
  const x = new Date(iso + "T10:00:00");
  x.setDate(x.getDate() + d);
  return x.toISOString().slice(0, 10);
};

/**
 * Assignment flow (PRD §10.1): programme → person or group → due date → mandatory → confirm.
 * Group selection shows the impact; active duplicates are skipped and reported, never doubled.
 */
export function AssignDialog({
  open,
  onOpenChange,
  personIds: fixedPeople,
  programId: initialProgram,
  title = "Назначить обучение",
  onDone,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  personIds?: string[];
  programId?: string;
  title?: string;
  onDone?: (msg: string) => void;
}) {
  const people = useApp((s) => s.people);
  const assignments = useApp((s) => s.assignments);
  const assign = useApp((s) => s.assign);
  const [programId, setProgramId] = useState(initialProgram ?? "");
  const [site, setSite] = useState("");
  const [dept, setDept] = useState("");
  const [due, setDue] = useState(addDays(DEMO_TODAY, 14));
  const [mandatory, setMandatory] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // the dialog stays mounted: take a new preselected programme each time it opens
  useEffect(() => {
    if (open) setProgramId(initialProgram ?? "");
  }, [open, initialProgram]);

  const group = !fixedPeople;
  const targets = useMemo(
    () => (fixedPeople ? people.filter((p) => fixedPeople.includes(p.id)) : people.filter((p) => (!site || p.siteId === site) && (!dept || p.departmentId === dept))),
    [fixedPeople, people, site, dept],
  );
  const dupes = programId ? targets.filter((p) => assignments.some((a) => !a.removed && a.personId === p.id && a.programId === programId)) : [];
  const willCreate = targets.length - dupes.length;

  const reset = () => {
    setProgramId(initialProgram ?? "");
    setSite("");
    setDept("");
    setDue(addDays(DEMO_TODAY, 14));
    setMandatory(true);
    setError(null);
  };

  const submit = () => {
    if (!programId) return setError("Выберите программу.");
    if (!targets.length) return setError("В выбранной группе нет сотрудников.");
    if (due < DEMO_TODAY) return setError("Срок не может быть в прошлом.");
    if (!willCreate) return setError("У всех выбранных сотрудников эта программа уже назначена.");
    const r = assign({ personIds: targets.map((p) => p.id), programId, dueDate: due, mandatory });
    const prog = programs.find((p) => p.id === programId)!;
    onDone?.(
      `«${prog.title}» назначена: ${r.created} ${plural(r.created, "сотрудник", "сотрудника", "сотрудников")}, срок ${fmtDate(due)}` +
        (r.skipped.length ? `. Пропущено как дубликат: ${r.skipped.length}.` : "."),
    );
    reset();
    onOpenChange(false);
  };

  const field = "h-10 w-full rounded-lg border border-line-strong bg-surface px-3 text-[14px]";
  return (
    <Modal
      open={open}
      onOpenChange={(o) => {
        if (!o) reset();
        onOpenChange(o);
      }}
      title={title}
      description="Назначение появится у сотрудника и в метриках сразу. Уведомления не отправляются: изменения локальные."
      wide
      footer={
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            Отмена
          </Button>
          <Button onClick={submit} disabled={!programId || willCreate === 0}>
            {willCreate > 0 ? `Назначить · ${willCreate}` : "Назначить"}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4 text-[14px]">
        <label className="flex flex-col gap-1.5">
          <span className="font-semibold">Программа</span>
          <select value={programId} onChange={(e) => setProgramId(e.target.value)} className={field}>
            <option value="">Выберите программу</option>
            {programs.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          </select>
        </label>

        {group ? (
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1.5 font-semibold">Группа</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              <select value={site} onChange={(e) => setSite(e.target.value)} className={field} aria-label="Объект">
                <option value="">Все объекты</option>
                {sites.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.name}
                  </option>
                ))}
              </select>
              <select value={dept} onChange={(e) => setDept(e.target.value)} className={field} aria-label="Подразделение">
                <option value="">Все подразделения</option>
                {departments.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.name}
                  </option>
                ))}
              </select>
            </div>
          </fieldset>
        ) : (
          <div>
            <p className="font-semibold">Кому</p>
            <p className="mt-1 text-ink-muted">{targets.map((p) => p.name).join(", ")}</p>
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5">
            <span className="font-semibold">Срок</span>
            <input type="date" min={DEMO_TODAY} value={due} onChange={(e) => setDue(e.target.value)} className={field} />
          </label>
          <label className="flex items-center gap-2.5 self-end pb-2.5">
            <input type="checkbox" checked={mandatory} onChange={(e) => setMandatory(e.target.checked)} className="size-4 accent-[var(--color-brand-900)]" />
            <span className="font-semibold">Обязательное</span>
          </label>
        </div>

        <div role="status" aria-live="polite" className={cx("rounded-lg px-3.5 py-3", programId && dupes.length ? "bg-warning-soft text-warning" : "bg-canvas text-ink-muted")}>
          {!programId ? (
            <>Затронет {targets.length} {plural(targets.length, "сотрудника", "сотрудников", "сотрудников")}.</>
          ) : (
            <>
              <span className="font-semibold text-ink">
                Будет создано: {willCreate} из {targets.length}.
              </span>
              {dupes.length > 0 && <> Уже назначено, пропустим: {endSentence(dupes.map((p) => p.name).join(", "))}</>}
            </>
          )}
        </div>
        {error && (
          <p role="alert" className="font-semibold text-danger">
            {error}
          </p>
        )}
      </div>
    </Modal>
  );
}
