import { useMemo, useState } from "react";
import { Link } from "react-router";
import { ArrowRight, ClipboardPlus, Lightbulb } from "@/ui/icons";
import { useApp, type DataState } from "@/store/store";
import { departments, LEARNER_ID, roleProfiles, sites } from "@/data/org";
import { programs } from "@/data/programs";
import { skillById } from "@/data/skills";
import {
  completionTrend,
  kpis,
  managerRecommendations,
  PERIOD_LABEL,
  peopleInScope,
  skillHeatmap,
  statusByDepartment,
  topGaps,
  upcomingDeadlines,
  type HeatCell,
  type Period,
  type Scope,
} from "@/engine/business";
import { activeAssignments, assignmentState, learnerRecommendations, roleCoverage, skillStates } from "@/engine/derive";
import { Drawer } from "@/ui/dialog";
import { Button, ButtonLink, Note, EmptyState, PageHeader, Panel, SectionTitle, SkillStatusLabel, StatusLabel, cx } from "@/ui/primitives";
import { dueLabel, fmtDate, plural } from "@/ui/format";
import { AssignDialog } from "../business/AssignDialog";
import { Kpi, Notice, RoleGate, deptName, personById, useFilterParams } from "../business/shared";

export function IntelligencePage() {
  const role = useApp((s) => s.role);
  if (role === "learner") return <LearnerAnalytics />;
  return (
    <RoleGate allow={["manager"]} title="Intelligence">
      <ManagerAnalytics />
    </RoleGate>
  );
}

// ── Manager ─────────────────────────────────────────────────────────────────

const STATUS_SERIES = [
  { key: "completed", label: "Завершено", color: "var(--color-chart-done)" },
  { key: "in_progress", label: "В процессе", color: "var(--color-chart-progress)" },
  { key: "not_started", label: "Не начато", color: "var(--color-chart-idle)" },
  { key: "overdue", label: "Просрочено", color: "var(--color-chart-overdue)" },
] as const;

function ManagerAnalytics() {
  const s = useApp();
  const { params, set, clear } = useFilterParams();
  const sc: Scope = {
    siteId: params.get("site") || undefined,
    departmentId: params.get("dept") || undefined,
    roleProfileId: params.get("role") || undefined,
    programId: params.get("program") || undefined,
    period: (params.get("period") as Period) || "all",
  };
  const [cell, setCell] = useState<HeatCell | null>(null);
  const [assign, setAssign] = useState<{ programId?: string; personIds?: string[] } | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const data = useMemo(
    () => ({
      people: peopleInScope(s, sc),
      k: kpis(s, sc),
      trend: completionTrend(s, sc),
      status: statusByDepartment(s, sc),
      hm: skillHeatmap(s, sc),
      deadlines: upcomingDeadlines(s, sc),
      gaps: topGaps(s, sc),
      recs: managerRecommendations(s, sc),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [s, params],
  );
  const { k } = data;
  const any = [...params.keys()].length > 0;
  const field = "h-10 rounded-lg border border-line-strong bg-surface px-3 text-[14px]";

  return (
    <div className="animate-in">
      <PageHeader
        eyebrow="Аналитика руководителя"
        title="Intelligence"
        description="Все показатели вычисляются из назначений, прогресса и проверенных попыток учебной среды. Знаменатель указан под каждой цифрой."
      />
      {msg && <Notice onClose={() => setMsg(null)}>{msg}</Notice>}

      <div className="sticky top-[60px] z-10 -mx-4 mb-6 bg-canvas/95 px-4 py-3 backdrop-blur md:static md:mx-0 md:bg-transparent md:p-0" role="search" aria-label="Фильтры аналитики">
        <div className="grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-[repeat(5,minmax(0,1fr))_auto]">
          <select aria-label="Объект" value={sc.siteId ?? ""} onChange={(e) => set("site", e.target.value)} className={field}>
            <option value="">Все объекты</option>
            {sites.map((x) => (
              <option key={x.id} value={x.id}>
                {x.name}
              </option>
            ))}
          </select>
          <select aria-label="Подразделение" value={sc.departmentId ?? ""} onChange={(e) => set("dept", e.target.value)} className={field}>
            <option value="">Все подразделения</option>
            {departments.map((x) => (
              <option key={x.id} value={x.id}>
                {x.name}
              </option>
            ))}
          </select>
          <select aria-label="Роль" value={sc.roleProfileId ?? ""} onChange={(e) => set("role", e.target.value)} className={field}>
            <option value="">Все роли</option>
            {roleProfiles.map((x) => (
              <option key={x.id} value={x.id}>
                {x.title}
              </option>
            ))}
          </select>
          <select aria-label="Программа" value={sc.programId ?? ""} onChange={(e) => set("program", e.target.value)} className={field}>
            <option value="">Все программы</option>
            {programs.map((x) => (
              <option key={x.id} value={x.id}>
                {x.title}
              </option>
            ))}
          </select>
          <select aria-label="Период" value={sc.period} onChange={(e) => set("period", e.target.value === "all" ? "" : e.target.value)} className={field}>
            {(Object.keys(PERIOD_LABEL) as Period[]).map((p) => (
              <option key={p} value={p}>
                {PERIOD_LABEL[p]}
              </option>
            ))}
          </select>
          {any && (
            <Button variant="ghost" onClick={() => clear()} className="col-span-2 md:col-span-1">
              Сбросить
            </Button>
          )}
        </div>
      </div>

      {data.people.length === 0 ? (
        <EmptyState title="В выбранной области нет сотрудников" text="Такой комбинации объекта, подразделения и роли нет. Измените фильтры." action={<Button variant="secondary" onClick={() => clear()}>Сбросить фильтры</Button>} />
      ) : (
        <div className="flex flex-col gap-8">
          <section aria-label="Ключевые показатели" className="grid grid-cols-2 gap-x-6 gap-y-6 rounded-xl border border-line bg-surface p-5 md:grid-cols-3 xl:grid-cols-6">
            <Kpi label="Активные сотрудники" value={k.active.value} unit="" sub="в выбранной области" />
            <Kpi label="Обучение завершено" value={k.completion.value} sub={k.completion.den ? `${k.completion.num} из ${k.completion.den} обязательных назначений${sc.period !== "all" ? ", выданных за период" : ""}` : "нет назначений за период"} />
            <Kpi label="Экзамены сданы" value={k.passRate.value} sub={k.passRate.den ? `${k.passRate.num} из ${k.passRate.den} проверенных попыток${sc.period !== "all" ? " за период" : ""}` : "нет проверенных попыток"} />
            <Kpi label="Навыки подтверждены" value={k.coverage.value} sub={k.coverage.den ? `${k.coverage.num} из ${k.coverage.den} пар «сотрудник — навык»` : "нет требований"} />
            <Kpi label="Просрочено" value={k.overdue.value} unit="" tone={k.overdue.value ? "danger" : undefined} sub={`из ${k.overdue.den} ${plural(k.overdue.den, "назначения", "назначений", "назначений")}`} />
            <Kpi label="Средний балл" value={k.avgScore.value} unit="" sub={k.avgScore.den ? `n = ${k.avgScore.den}, только проверенные` : "нет наблюдений"} />
          </section>

          <div className="grid gap-6 xl:grid-cols-2 [&>*]:min-w-0">
            <TrendChart data={data.trend} />
            <StatusChart rows={data.status} />
          </div>

          <Heatmap hm={data.hm} onOpen={setCell} />

          <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] [&>*]:min-w-0">
            <Panel className="p-5">
              <SectionTitle>Рекомендации</SectionTitle>
              {data.recs.length === 0 ? (
                <p className="text-[14px] text-ink-muted">Правила не нашли пробелов, требующих назначения.</p>
              ) : (
                <ul className="flex flex-col divide-y divide-line">
                  {data.recs.map((r) => (
                    <li key={r.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center">
                      <Lightbulb className="hidden size-4 shrink-0 text-brass sm:block" aria-hidden />
                      <span className="min-w-0 flex-1 text-[14px]">
                        <span className="block font-semibold">{r.title}</span>
                        <span className="block text-ink-muted">{r.reason}</span>
                      </span>
                      <Button size="sm" variant="secondary" icon={ClipboardPlus} onClick={() => setAssign({ programId: r.programId, personIds: r.personIds })}>
                        Назначить
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
              <Note className="mt-3">Правило: обязательный навык ниже 80 или без подтверждения → программа, которая его развивает. По одной оценке выводов о реальной работе не делаем.</Note>
            </Panel>

            <Panel className="p-5">
              <SectionTitle>Частые пробелы</SectionTitle>
              {data.gaps.length === 0 ? (
                <p className="text-[14px] text-ink-muted">Все обязательные навыки в области подтверждены.</p>
              ) : (
                <table className="w-full text-[14px]">
                  <thead className="text-left text-[12.5px] text-ink-muted">
                    <tr>
                      <th className="py-1.5 font-semibold">Навык</th>
                      <th className="py-1.5 text-right font-semibold">Без подтверждения</th>
                      <th className="py-1.5 text-right font-semibold">В развитии</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {data.gaps.slice(0, 6).map((g) => (
                      <tr key={g.skill.id}>
                        <td className="py-2 font-semibold">{g.skill.name}</td>
                        <td className="py-2 text-right tabular">
                          {g.gap} из {g.required}
                        </td>
                        <td className="py-2 text-right tabular text-ink-muted">{g.developing}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </Panel>
          </div>

          <Panel className="p-5">
            <SectionTitle>Ближайшие сроки</SectionTitle>
            {data.deadlines.length === 0 ? (
              <p className="text-[14px] text-ink-muted">Незавершённых назначений со сроком в ближайшие три недели нет.</p>
            ) : (
              <ul className="flex flex-col divide-y divide-line">
                {data.deadlines.map((a) => {
                  const p = personById(s.people, a.assignment.personId)!;
                  return (
                    <li key={a.assignment.id}>
                      <Link to={`/business/people/${p.id}`} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2.5 text-[14px] hover:bg-canvas/60">
                        <span className="min-w-0">
                          <span className="font-semibold">{p.name}</span>
                          <span className="text-ink-muted"> · {a.program.title}</span>
                        </span>
                        {a.overdue ? <StatusLabel status="overdue" label={dueLabel(a.assignment.dueDate)} /> : <span className="text-[13px] text-ink-muted">{dueLabel(a.assignment.dueDate)}</span>}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>
        </div>
      )}

      <Drawer open={!!cell} onOpenChange={(o) => !o && setCell(null)} title="Детали ячейки" side="right">
        {cell && (
          <div className="flex flex-col gap-4 p-6">
            <div>
              <p className="text-[13px] font-semibold text-ink-muted">{deptName(cell.departmentId)}</p>
              <h2 className="text-[20px] font-bold leading-snug">{skillById[cell.skillId].name}</h2>
              <p className="mt-1 text-[14px] text-ink-muted">
                Подтверждён у {cell.confirmed} из {cell.required} сотрудников, которым нужен по роли.
              </p>
            </div>
            <ul className="flex flex-col divide-y divide-line">
              {cell.people.map((x) => (
                <li key={x.person.id}>
                  <Link to={`/business/people/${x.person.id}`} className="flex items-center justify-between gap-3 py-2.5 text-[14px] hover:bg-canvas/60">
                    <span className="font-semibold">{x.person.name}</span>
                    <span className="flex items-center gap-2">
                      {x.score !== null && <span className="tabular text-ink-muted">{x.score}</span>}
                      <SkillStatusLabel status={x.status} />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            {(() => {
              const prog = programs.find((p) => p.skillIds.includes(cell.skillId));
              const gap = cell.people.filter((x) => x.status !== "confirmed" && x.status !== "pending").map((x) => x.person.id);
              const ids = prog ? gap.filter((pid) => !activeAssignments(s, pid).some((a) => a.programId === prog.id)) : [];
              if (prog && gap.length && !ids.length)
                return <p className="rounded-lg bg-canvas px-3.5 py-3 text-[13.5px] text-ink-muted">«{prog.title}» уже назначена всем, у кого навык не подтверждён. Следите за сроками в карточках сотрудников.</p>;
              return prog && ids.length ? (
                <Button
                  icon={ClipboardPlus}
                  onClick={() => {
                    setCell(null);
                    setAssign({ programId: prog.id, personIds: ids });
                  }}
                >
                  Назначить «{prog.title}» · {ids.length}
                </Button>
              ) : null;
            })()}
            <Button variant="secondary" onClick={() => setCell(null)}>
              Закрыть
            </Button>
          </div>
        )}
      </Drawer>
      <AssignDialog open={!!assign} onOpenChange={(o) => !o && setAssign(null)} programId={assign?.programId} personIds={assign?.personIds} onDone={setMsg} />
    </div>
  );
}

function ChartFrame({ title, sub, children, table }: { title: string; sub: string; children: React.ReactNode; table: React.ReactNode }) {
  return (
    <Panel className="flex flex-col p-5">
      <h2 className="text-[16px] font-bold">{title}</h2>
      <p className="mt-0.5 text-[12.5px] text-ink-subtle">{sub}</p>
      <div className="mt-4 flex-1">{children}</div>
      <details className="mt-4 text-[13px]">
        <summary className="cursor-pointer font-semibold text-ink-muted">Таблица данных</summary>
        <div className="mt-2 overflow-x-auto">{table}</div>
      </details>
    </Panel>
  );
}

function TrendChart({ data }: { data: { from: string; to: string; count: number }[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...data.map((d) => d.count));
  const total = data.reduce((t, d) => t + d.count, 0);
  return (
    <ChartFrame
      title="Завершённые уроки по неделям"
      sub={`Последние 8 недель до ${fmtDate(data[data.length - 1].to)} · всего ${total} · единица: уроков`}
      table={
        <table className="w-full">
          <thead className="text-left text-ink-muted">
            <tr>
              <th className="py-1 font-semibold">Неделя</th>
              <th className="py-1 text-right font-semibold">Уроков</th>
            </tr>
          </thead>
          <tbody>
            {data.map((d) => (
              <tr key={d.from}>
                <td className="py-1">
                  {fmtDate(d.from)} – {fmtDate(d.to)}
                </td>
                <td className="py-1 text-right tabular">{d.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      }
    >
      {total === 0 ? (
        <p className="py-10 text-center text-[14px] text-ink-muted">За эти недели завершений нет.</p>
      ) : (
        <div className="relative">
          <div className="flex h-40 items-end gap-2 border-b border-line-strong" onMouseLeave={() => setHover(null)}>
            {data.map((d, i) => (
              <div
                key={d.from}
                tabIndex={0}
                role="img"
                aria-label={`${fmtDate(d.from)} – ${fmtDate(d.to)}: ${d.count} ${plural(d.count, "урок", "урока", "уроков")}`}
                className="relative flex h-full flex-1 items-end focus-visible:outline-2 focus-visible:outline-brand-600"
                onMouseEnter={() => setHover(i)}
                onFocus={() => setHover(i)}
                onBlur={() => setHover((h) => (h === i ? null : h))}
              >
                <div
                  className={cx("w-full rounded-t-[4px] transition-colors", hover === i ? "bg-brand-800" : "bg-brand-600")}
                  style={{ height: d.count ? `${(d.count / max) * 100}%` : 0, minHeight: d.count ? 4 : 0 }}
                  aria-hidden
                />
                {hover === i && (
                  <div role="tooltip" className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 -translate-x-1/2 whitespace-nowrap rounded-md bg-ink px-2.5 py-1.5 text-[12px] text-on-brand shadow-pop">
                    {fmtDate(d.from)} – {fmtDate(d.to)}: <strong className="tabular">{d.count}</strong>
                  </div>
                )}
              </div>
            ))}
          </div>
          <div className="mt-1.5 flex gap-2 text-[11.5px] text-ink-subtle">
            {data.map((d, i) => (
              <span key={d.from} className="flex-1 text-center tabular">
                {i % 2 === 1 || data.length <= 4 ? fmtDate(d.to) : ""}
              </span>
            ))}
          </div>
        </div>
      )}
    </ChartFrame>
  );
}

function StatusChart({ rows }: { rows: ReturnType<typeof statusByDepartment> }) {
  const [hover, setHover] = useState<string | null>(null);
  const withData = rows.filter((r) => r.total > 0);
  return (
    <ChartFrame
      title="Статусы назначений по подразделениям"
      sub="Текущее состояние · единица: назначений"
      table={
        <table className="w-full">
          <thead className="text-left text-ink-muted">
            <tr>
              <th className="py-1 font-semibold">Подразделение</th>
              {STATUS_SERIES.map((x) => (
                <th key={x.key} className="py-1 text-right font-semibold">
                  {x.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.department.id}>
                <td className="py-1">{r.department.name}</td>
                {STATUS_SERIES.map((x) => (
                  <td key={x.key} className="py-1 text-right tabular">
                    {r[x.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      }
    >
      <ul className="mb-4 flex flex-wrap gap-x-4 gap-y-1.5 text-[12.5px] text-ink-muted" aria-label="Легенда">
        {STATUS_SERIES.map((x) => (
          <li key={x.key} className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-[3px]" style={{ background: x.color }} aria-hidden />
            {x.label}
          </li>
        ))}
      </ul>
      {withData.length === 0 ? (
        <p className="py-8 text-center text-[14px] text-ink-muted">Назначений в выбранной области нет.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {withData.map((r) => (
            <li key={r.department.id} className="grid grid-cols-[96px_minmax(0,1fr)_28px] items-center gap-3 text-[13px]">
              <span className="truncate font-semibold">{r.department.name}</span>
              <div className="flex h-4 gap-[2px]">
                {STATUS_SERIES.filter((x) => r[x.key] > 0).map((x) => {
                  const id = r.department.id + x.key;
                  return (
                    <div
                      key={x.key}
                      tabIndex={0}
                      role="img"
                      aria-label={`${r.department.name}, ${x.label}: ${r[x.key]} из ${r.total}`}
                      className="relative h-full first:rounded-l-[4px] last:rounded-r-[4px] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand-600"
                      style={{ width: `${(r[x.key] / r.total) * 100}%`, background: x.color }}
                      onMouseEnter={() => setHover(id)}
                      onMouseLeave={() => setHover(null)}
                      onFocus={() => setHover(id)}
                      onBlur={() => setHover((h) => (h === id ? null : h))}
                    >
                      {hover === id && (
                        <div role="tooltip" className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 -translate-x-1/2 whitespace-nowrap rounded-md bg-ink px-2.5 py-1.5 text-[12px] text-on-brand shadow-pop">
                          {r.department.name} · {x.label}: <strong className="tabular">{r[x.key]}</strong> из {r.total}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
              <span className="text-right tabular text-ink-muted">{r.total}</span>
            </li>
          ))}
        </ul>
      )}
    </ChartFrame>
  );
}

const heatBg = (v: number) =>
  v >= 80
    ? "var(--color-emerald-700)"
    : v >= 60
      ? "var(--color-emerald-600)"
      : v >= 40
        ? "var(--color-emerald-500)"
        : v >= 20
          ? "var(--color-emerald-100)"
          : "var(--color-emerald-50)";

function Heatmap({ hm, onOpen }: { hm: ReturnType<typeof skillHeatmap>; onOpen: (c: HeatCell) => void }) {
  return (
    <Panel className="p-5">
      <h2 className="text-[16px] font-bold">Навыки по подразделениям</h2>
      <p className="mt-0.5 text-[12.5px] text-ink-subtle">Доля сотрудников с подтверждённым навыком среди тех, кому он нужен по роли. «—» — навык не требуется. Нажмите ячейку, чтобы увидеть людей.</p>
      <div className="mt-3 flex flex-wrap items-center gap-2 text-[12px] text-ink-muted" aria-label="Шкала">
        <span>0%</span>
        {[10, 30, 50, 70, 90].map((v) => (
          <span key={v} className="h-3 w-8 rounded-[3px] border border-line" style={{ background: heatBg(v) }} aria-hidden />
        ))}
        <span>100%</span>
      </div>
      {hm.skills.length === 0 ? (
        <p className="py-8 text-center text-[14px] text-ink-muted">Нет обязательных навыков в выбранной области.</p>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[520px] border-separate border-spacing-[3px] text-[12.5px]">
            <caption className="sr-only">Доля подтверждённых навыков по подразделениям</caption>
            <thead>
              <tr>
                <th className="w-[34%] text-left font-semibold text-ink-muted">Навык</th>
                {hm.departments.map((d) => (
                  <th key={d.id} scope="col" className="pb-1 text-center font-semibold text-ink-muted">
                    {d.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {hm.skills.map((k) => (
                <tr key={k.id}>
                  <th scope="row" className="pr-3 text-left text-[13px] font-semibold">
                    {k.name}
                  </th>
                  {hm.departments.map((d) => {
                    const c = hm.cells.find((x) => x.departmentId === d.id && x.skillId === k.id)!;
                    if (c.value === null)
                      return (
                        <td key={d.id} className="h-10 rounded-[4px] bg-surface-sunken text-center text-ink-subtle">
                          <span aria-label="не требуется">—</span>
                        </td>
                      );
                    return (
                      <td key={d.id} className="h-10 p-0">
                        <button
                          onClick={() => onOpen(c)}
                          title={`${d.name} · ${k.name}: ${c.confirmed} из ${c.required}`}
                          aria-label={`${d.name}, ${k.name}: подтверждено у ${c.confirmed} из ${c.required}`}
                          className={cx(
                            "flex h-10 w-full items-center justify-center gap-1.5 rounded-[4px] border font-semibold tabular outline-offset-2 hover:ring-2 hover:ring-ink/40",
                            c.value >= 40 ? "border-transparent text-white" : "border-line text-ink",
                          )}
                          style={{ background: heatBg(c.value) }}
                        >
                          {c.value}%<span className="text-[11px] font-medium opacity-75">{c.confirmed}/{c.required}</span>
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
}

// ── Learner: personal analytics ─────────────────────────────────────────────

function LearnerAnalytics() {
  const s = useApp();
  return <Personal s={s} />;
}

function Personal({ s }: { s: DataState }) {
  const cov = roleCoverage(s, LEARNER_ID);
  const states = skillStates(s, LEARNER_ID).filter((x) => cov.required.some((r) => r.skillId === x.skillId));
  const mine = activeAssignments(s, LEARNER_ID).map((a) => assignmentState(s, a));
  const attempts = s.attempts.filter((a) => a.personId === LEARNER_ID && (a.status === "passed" || a.status === "failed"));
  const practice = s.runs.filter((r) => r.personId === LEARNER_ID && r.finishedAt && r.mode === "practice");
  const trend = completionTrend(s, { siteId: undefined }, 8).map((b) => ({
    ...b,
    count: Object.values(s.progress[LEARNER_ID] ?? {}).filter((p) => p.status === "completed" && p.completedAt && p.completedAt.slice(0, 10) >= b.from && p.completedAt.slice(0, 10) <= b.to).length,
  }));
  const recs = learnerRecommendations(s, LEARNER_ID);
  const done = mine.filter((a) => a.status === "completed").length;
  const passed = attempts.filter((a) => a.status === "passed").length;

  return (
    <div className="animate-in">
      <PageHeader eyebrow="Личная аналитика" title="Моя динамика" description="Только ваши данные. Руководитель видит назначения и проверенные результаты, но не тренировочные диалоги." />
      <section aria-label="Мои показатели" className="mb-8 grid grid-cols-2 gap-6 rounded-xl border border-line bg-surface p-5 md:grid-cols-4">
        <Kpi label="Программы завершены" value={mine.length ? Math.round((done / mine.length) * 100) : null} sub={`${done} из ${mine.length}`} />
        <Kpi label="Экзамены сданы" value={attempts.length ? Math.round((passed / attempts.length) * 100) : null} sub={attempts.length ? `${passed} из ${attempts.length} проверенных попыток` : "нет проверенных попыток"} />
        <Kpi label="Навыки роли подтверждены" value={cov.total ? Math.round((cov.confirmed / cov.total) * 100) : null} sub={`${cov.confirmed} из ${cov.total}`} />
        <Kpi label="Тренировки" value={practice.length} unit="" sub="завершённых сессий, не влияют на квалификацию" />
      </section>
      <div className="grid gap-6 xl:grid-cols-2 [&>*]:min-w-0">
        <TrendChart data={trend} />
        <Panel className="p-5">
          <h2 className="text-[16px] font-bold">Навыки роли</h2>
          <p className="mt-0.5 text-[12.5px] text-ink-subtle">Подтверждение — по проверенному экзамену; тренировка показана отдельно</p>
          <table className="mt-3 w-full text-[13.5px]">
            <thead className="text-left text-[12.5px] text-ink-muted">
              <tr>
                <th className="py-1.5 font-semibold">Навык</th>
                <th className="hidden py-1.5 pl-2 text-right font-semibold sm:table-cell">Тренировка</th>
                <th className="py-1.5 pl-2 text-right font-semibold">Экзамен</th>
                <th className="py-1.5 pl-3 text-right font-semibold">Статус</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {states.map((x) => (
                <tr key={x.skillId}>
                  <td className="py-2 font-semibold">{skillById[x.skillId].name}</td>
                  <td className="hidden py-2 pl-2 text-right tabular text-ink-muted sm:table-cell">{x.practiceScore ?? "—"}</td>
                  <td className="py-2 pl-2 text-right tabular">{x.score ?? "—"}</td>
                  <td className="py-2 pl-3 text-right">
                    <SkillStatusLabel status={x.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      </div>
      <Panel className="mt-6 p-5">
        <SectionTitle>Что дальше</SectionTitle>
        {recs.length === 0 ? (
          <p className="text-[14px] text-ink-muted">Обязательные навыки роли подтверждены или ждут проверки.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-line">
            {recs.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-[14px]">
                <span>
                  <span className="block font-semibold">{r.title}</span>
                  <span className="block text-ink-muted">{r.reason}</span>
                </span>
                <ButtonLink to={r.to} size="sm" variant="secondary" iconRight={ArrowRight}>
                  Открыть
                </ButtonLink>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-3 text-[12.5px] text-ink-subtle">Рекомендации строятся по прозрачным правилам: навык ниже цели или без подтверждения.</p>
      </Panel>
    </div>
  );
}
