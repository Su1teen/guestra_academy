import { useMemo, useState } from "react";
import { Link } from "react-router";
import { ChevronRight, Search, UserPlus, Users } from "lucide-react";
import { useApp, type DataState } from "@/store/store";
import { departments, organization, roleProfiles, sites } from "@/data/org";
import { activeAssignments, assignmentState, roleCoverage } from "@/engine/derive";
import { attentionQueue } from "@/engine/business";
import { Modal } from "@/ui/dialog";
import { Button, EmptyState, PageHeader, StatusLabel, cx } from "@/ui/primitives";
import { dueLabel, plural } from "@/ui/format";
import { AssignDialog } from "./AssignDialog";
import { RolePlanPreview } from "./RolePlan";
import { rolePlan } from "@/engine/onboarding";
import { Initials, Notice, RoleGate, deptName, roleTitle, siteName, useFilterParams } from "./shared";

export type TrainingStatus = "overdue" | "in_progress" | "not_started" | "completed" | "none";
const TRAINING: Record<TrainingStatus, string> = {
  overdue: "Есть просрочка",
  in_progress: "В процессе",
  not_started: "Не начато",
  completed: "Всё завершено",
  none: "Нет назначений",
};

export function personTraining(s: DataState, personId: string) {
  const list = activeAssignments(s, personId).map((a) => assignmentState(s, a));
  const open = list.filter((a) => a.status !== "completed").sort((a, b) => a.assignment.dueDate.localeCompare(b.assignment.dueDate));
  const status: TrainingStatus = !list.length
    ? "none"
    : list.some((a) => a.overdue)
      ? "overdue"
      : open.some((a) => a.status === "in_progress")
        ? "in_progress"
        : open.length
          ? "not_started"
          : "completed";
  return { list, open, status, nextDue: open[0]?.assignment.dueDate };
}

function TrainingLabel({ status }: { status: TrainingStatus }) {
  if (status === "none") return <span className="text-[13px] font-semibold text-ink-subtle">{TRAINING.none}</span>;
  return <StatusLabel status={status} label={TRAINING[status]} />;
}

export function BusinessPage() {
  return (
    <RoleGate allow={["manager"]} title="Business">
      <People />
    </RoleGate>
  );
}

function People() {
  const s = useApp();
  const { params, set, clear } = useFilterParams();
  const [assignOpen, setAssignOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const q = params.get("q") ?? "";
  const site = params.get("site") ?? "";
  const dept = params.get("dept") ?? "";
  const role = params.get("role") ?? "";
  const status = (params.get("status") ?? "") as TrainingStatus | "";

  const rows = useMemo(
    () =>
      s.people
        .map((p) => ({ p, t: personTraining(s, p.id), cov: roleCoverage(s, p.id) }))
        .filter(
          ({ p, t }) =>
            (!q || p.name.toLowerCase().includes(q.toLowerCase())) &&
            (!site || p.siteId === site) &&
            (!dept || p.departmentId === dept) &&
            (!role || p.roleProfileId === role) &&
            (!status || t.status === status),
        )
        .sort((a, b) => (a.t.nextDue ?? "9").localeCompare(b.t.nextDue ?? "9") || a.p.name.localeCompare(b.p.name)),
    [s, q, site, dept, role, status],
  );
  const queue = attentionQueue(s);
  const any = q || site || dept || role || status;
  const field = "h-10 rounded-lg border border-line-strong bg-surface px-3 text-[14px]";

  return (
    <div className="animate-in">
      <PageHeader
        eyebrow={`${organization.name} · ${sites.map((x) => x.name).join(" и ")}`}
        title="Сотрудники и назначения"
        description="Назначения, сроки и подтверждённые навыки по каждому сотруднику."
        actions={
          <>
            <Button variant="secondary" icon={UserPlus} onClick={() => setAddOpen(true)}>
              Добавить сотрудника
            </Button>
            <Button icon={Users} onClick={() => setAssignOpen(true)}>
              Назначить группе
            </Button>
          </>
        }
      />
      {msg && <Notice onClose={() => setMsg(null)}>{msg}</Notice>}

      {(queue.pending.length > 0 || queue.overdue.length > 0) && (
        <p className="mb-5 text-[14px] text-ink-muted">
          {queue.overdue.length > 0 && (
            <button onClick={() => set("status", "overdue")} className="font-semibold text-danger underline-offset-2 hover:underline">
              Просрочено назначений: {queue.overdue.length}
            </button>
          )}
          {queue.overdue.length > 0 && queue.pending.length > 0 && <span aria-hidden> · </span>}
          {queue.pending.length > 0 && (
            <Link to="/business/review" className="font-semibold text-warning underline-offset-2 hover:underline">
              Ждут проверки: {queue.pending.length}
            </Link>
          )}
        </p>
      )}

      <div className="mb-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.4fr)_repeat(4,minmax(0,1fr))]" role="search">
        <label className="relative">
          <span className="sr-only">Поиск по имени</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-subtle" aria-hidden />
          <input name="person-q" type="search" autoComplete="off" value={q} onChange={(e) => set("q", e.target.value)} placeholder="Поиск по имени…" className={cx(field, "w-full pl-9")} />
        </label>
        <select aria-label="Объект" value={site} onChange={(e) => set("site", e.target.value)} className={field}>
          <option value="">Все объекты</option>
          {sites.map((x) => (
            <option key={x.id} value={x.id}>
              {x.name}
            </option>
          ))}
        </select>
        <select aria-label="Подразделение" value={dept} onChange={(e) => set("dept", e.target.value)} className={field}>
          <option value="">Все подразделения</option>
          {departments.map((x) => (
            <option key={x.id} value={x.id}>
              {x.name}
            </option>
          ))}
        </select>
        <select aria-label="Роль" value={role} onChange={(e) => set("role", e.target.value)} className={field}>
          <option value="">Все роли</option>
          {roleProfiles.map((x) => (
            <option key={x.id} value={x.id}>
              {x.title}
            </option>
          ))}
        </select>
        <select aria-label="Статус обучения" value={status} onChange={(e) => set("status", e.target.value)} className={field}>
          <option value="">Любой статус</option>
          {(Object.keys(TRAINING) as TrainingStatus[]).map((k) => (
            <option key={k} value={k}>
              {TRAINING[k]}
            </option>
          ))}
        </select>
      </div>
      <div className="mb-3 flex items-center justify-between gap-3 text-[13px] text-ink-muted">
        <span aria-live="polite">
          Показано {rows.length} из {s.people.length}
        </span>
        {any && (
          <button onClick={() => clear()} className="font-semibold text-ink underline-offset-2 hover:underline">
            Сбросить фильтры
          </button>
        )}
      </div>

      {rows.length === 0 ? (
        <EmptyState title="Никого не найдено" text="Измените фильтры или сбросьте их." action={<Button variant="secondary" onClick={() => clear()}>Сбросить фильтры</Button>} />
      ) : (
        <div className="overflow-hidden rounded-[18px] border border-line bg-surface shadow-card">
          <table className="w-full text-left text-[14px]">
            <thead className="hidden border-b border-line bg-canvas/60 text-[12.5px] font-semibold text-ink-muted md:table-header-group">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Сотрудник</th>
                <th className="px-4 py-2.5 font-semibold">Объект · подразделение</th>
                <th className="px-4 py-2.5 font-semibold">Обучение</th>
                <th className="px-4 py-2.5 font-semibold">Навыки роли</th>
                <th className="w-8 px-2" aria-label="Открыть" />
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map(({ p, t, cov }) => (
                <tr key={p.id} className="group relative flex flex-col gap-2 px-4 py-3.5 hover:bg-canvas/60 md:table-row md:p-0">
                  <td className="md:px-4 md:py-3">
                    <Link to={`/business/people/${p.id}`} className="flex items-center gap-3 font-semibold after:absolute after:inset-0 after:content-['']">
                      <Initials name={p.name} />
                      <span className="min-w-0">
                        <span className="block leading-snug">
                          {p.name}
                          {p.status === "onboarding" && <span className="ml-2 text-[12px] font-semibold text-info">адаптация</span>}
                        </span>
                        <span className="block text-[13px] font-medium text-ink-muted">{roleTitle(p.roleProfileId)}</span>
                      </span>
                    </Link>
                  </td>
                  <td className="pl-12 text-[13.5px] text-ink-muted md:px-4 md:py-3">
                    {siteName(p.siteId)} · {deptName(p.departmentId)}
                  </td>
                  <td className="pl-12 md:px-4 md:py-3">
                    <TrainingLabel status={t.status} />
                    <span className="mt-1 block text-[12.5px] text-ink-subtle">
                      {t.list.length ? `${t.list.length} ${plural(t.list.length, "программа", "программы", "программ")}` : ""}
                      {t.nextDue ? ` · ${dueLabel(t.nextDue)}` : ""}
                    </span>
                  </td>
                  <td className="pl-12 md:px-4 md:py-3">
                    <span className="font-semibold tabular">
                      {cov.confirmed} из {cov.total}
                    </span>
                    <span className="text-[13px] text-ink-muted"> подтверждено</span>
                  </td>
                  <td className="hidden px-2 text-ink-subtle md:table-cell">
                    <ChevronRight className="size-4" aria-hidden />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <AssignDialog open={assignOpen} onOpenChange={setAssignOpen} title="Назначить обучение группе" onDone={setMsg} />
      <AddPersonDialog open={addOpen} onOpenChange={setAddOpen} onDone={setMsg} />
    </div>
  );
}

function AddPersonDialog({ open, onOpenChange, onDone }: { open: boolean; onOpenChange: (o: boolean) => void; onDone: (m: string) => void }) {
  const st = useApp();
  const addPerson = useApp((s) => s.addPerson);
  const [picked, setPicked] = useState<string[] | null>(null);
  const [name, setName] = useState("");
  const [site, setSite] = useState(sites[0].id);
  const [dept, setDept] = useState(departments[0].id);
  const roles = roleProfiles.filter((r) => r.departmentId === dept);
  const [role, setRole] = useState(roles[0]?.id ?? "");
  const [error, setError] = useState<string | null>(null);
  const field = "h-10 w-full rounded-lg border border-line-strong bg-surface px-3 text-[14px]";
  const plan = role ? rolePlan(st, role, undefined, dept) : null;
  const submit = () => {
    const n = name.trim().replace(/\s+/g, " ");
    if (n.length < 3) return setError("Введите имя и инициал фамилии, например «Айжан Б.».");
    if (!role) return setError("Выберите роль.");
    const ids = picked ?? plan?.programs.map((x) => x.program.id) ?? [];
    addPerson({ name: n, siteId: site, departmentId: dept, roleProfileId: role }, ids);
    onDone(`${n} — адаптация начата${ids.length ? `, назначено программ: ${ids.length}` : ""}.`);
    setName("");
    setPicked(null);
    setError(null);
    onOpenChange(false);
  };
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Новый сотрудник"
      description="План адаптации строится из требований роли."
      footer={
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            Отмена
          </Button>
          <Button onClick={submit}>Добавить</Button>
        </>
      }
    >
      <div className="flex flex-col gap-4 text-[14px]">
        <label className="flex flex-col gap-1.5">
          <span className="font-semibold">Имя</span>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Айжан Б." className={field} maxLength={40} autoComplete="off" />
        </label>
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
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5">
            <span className="font-semibold">Подразделение</span>
            <select
              value={dept}
              onChange={(e) => {
                setDept(e.target.value);
                setRole(roleProfiles.find((r) => r.departmentId === e.target.value)?.id ?? "");
                setPicked(null);
              }}
              className={field}
            >
              {departments.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="font-semibold">Роль</span>
            <select
              value={role}
              onChange={(e) => {
                setRole(e.target.value);
                setPicked(null);
              }}
              className={field}
            >
              {roles.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.title}
                </option>
              ))}
            </select>
          </label>
        </div>
        {plan && (
          <RolePlanPreview
            plan={plan}
            selected={picked ?? plan.programs.map((x) => x.program.id)}
            onToggle={(id) => {
              const cur = picked ?? plan.programs.map((x) => x.program.id);
              setPicked(cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]);
            }}
          />
        )}
        {error && (
          <p role="alert" className="font-semibold text-danger">
            {error}
          </p>
        )}
      </div>
    </Modal>
  );
}
