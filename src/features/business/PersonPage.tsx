import { useState } from "react";
import { Link, useParams } from "react-router";
import { ArrowLeft, ClipboardPlus, UserCog, X } from "@/ui/icons";
import { useApp } from "@/store/store";
import { examById } from "@/data/exams";
import { roleProfiles } from "@/data/org";
import { skillById } from "@/data/skills";
import { learnerRecommendations, roleCoverage } from "@/engine/derive";
import { formatScore } from "@/engine/rubric";
import { ConfirmDialog, Modal } from "@/ui/dialog";
import { Button, ButtonLink, EmptyState, Panel, ProgressBar, SectionTitle, SkillStatusLabel, StatusLabel, cx } from "@/ui/primitives";
import { dueLabel, fmtDate } from "@/ui/format";
import { AssignDialog } from "./AssignDialog";
import { RolePlanPreview } from "./RolePlan";
import { roleChangeImpact } from "@/engine/onboarding";
import { ManagerAdaptation } from "../adaptation/ManagerAdaptation";
import { hasAck } from "@/engine/sop";
import { personTraining } from "./BusinessPage";
import { Initials, Notice, RoleGate, deptName, personById, roleTitle, siteName } from "./shared";

export function PersonPage() {
  return (
    <RoleGate allow={["manager"]} title="Профиль сотрудника">
      <Person />
    </RoleGate>
  );
}

const ATTEMPT_LABEL = { passed: "passed", failed: "failed", pending_review: "pending_review", returned: "returned", in_progress: "in_progress" } as const;

function Person() {
  const { id = "" } = useParams();
  const s = useApp();
  const unassign = useApp((x) => x.unassign);
  const changeRoleProfile = useApp((x) => x.changeRoleProfile);
  const [assignOpen, setAssignOpen] = useState(false);
  const [roleOpen, setRoleOpen] = useState(false);
  const [removeId, setRemoveId] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const p = personById(s.people, id);
  const [newRole, setNewRole] = useState(p?.roleProfileId ?? "");
  const [picked, setPicked] = useState<string[] | null>(null);

  if (!p) return <EmptyState title="Сотрудник не найден" text="Проверьте ссылку или вернитесь к списку." action={<ButtonLink to="/business">К списку</ButtonLink>} />;

  const t = personTraining(s, p.id);
  const cov = roleCoverage(s, p.id);
  const attempts = s.attempts.filter((a) => a.personId === p.id && a.status !== "in_progress").sort((a, b) => (b.submittedAt ?? "").localeCompare(a.submittedAt ?? ""));
  const recs = learnerRecommendations(s, p.id);
  const mentor = p.mentorId ? personById(s.people, p.mentorId) : undefined;
  const removing = t.list.find((a) => a.assignment.id === removeId);
  const impact = newRole && newRole !== p.roleProfileId ? roleChangeImpact(s, p.id, newRole) : null;
  const planIds = impact ? impact.plan.programs.filter((x) => !x.assigned).map((x) => x.program.id) : [];
  const chosen = picked ?? planIds;
  const standards = s.sops.filter((d) => d.status === "approved" && d.requiresAck && d.departmentIds.includes(p.departmentId));
  const findings = s.findings.filter((f) => f.ownerPersonId === p.id && f.status !== "closed");
  const sorted = [...t.list].sort((a, b) => Number(a.status === "completed") - Number(b.status === "completed") || a.assignment.dueDate.localeCompare(b.assignment.dueDate));

  return (
    <div className="animate-in">
      <Link to="/business" className="mb-5 inline-flex items-center gap-1.5 text-[14px] font-semibold text-ink-muted hover:text-ink">
        <ArrowLeft className="size-4" aria-hidden />
        Сотрудники
      </Link>
      <header className="mb-7 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="flex items-center gap-4">
          <Initials name={p.name} className="size-14 text-[18px]" />
          <div className="min-w-0">
            <h1 className="text-[26px] font-bold leading-tight md:text-[30px]">{p.name}</h1>
            <p className="mt-1 text-[14px] text-ink-muted">
              {roleTitle(p.roleProfileId)} · {siteName(p.siteId)} · {deptName(p.departmentId)}
              {p.status === "onboarding" && <span className="font-semibold text-info"> · адаптация</span>}
            </p>
            <p className="mt-0.5 text-[13px] text-ink-subtle">
              С {fmtDate(p.joinedAt, true)}
              {mentor ? ` · наставник ${mentor.name}` : ""}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" icon={UserCog} onClick={() => { setNewRole(p.roleProfileId); setPicked(null); setRoleOpen(true); }}>
            Изменить роль
          </Button>
          <Button icon={ClipboardPlus} onClick={() => setAssignOpen(true)}>
            Назначить обучение
          </Button>
        </div>
      </header>
      {msg && <Notice onClose={() => setMsg(null)}>{msg}</Notice>}

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex min-w-0 flex-col gap-8">
          <ManagerAdaptation person={p} />
          <section aria-labelledby="plan">
            <SectionTitle id="plan">Учебный план</SectionTitle>
            {sorted.length === 0 ? (
              <EmptyState title="Назначений нет" text="Назначьте программу, чтобы она появилась у сотрудника." action={<Button onClick={() => setAssignOpen(true)}>Назначить обучение</Button>} />
            ) : (
              <ul className="flex flex-col divide-y divide-line rounded-[24px] bg-surface shadow-card">
                {sorted.map((a) => (
                  <li key={a.assignment.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <Link to={`/learning/program/${a.program.id}`} className="font-semibold hover:underline">
                          {a.program.title}
                        </Link>
                        {!a.assignment.mandatory && <span className="text-[12.5px] font-semibold text-ink-subtle">по желанию</span>}
                      </div>
                      <div className="mt-2 flex items-center gap-3">
                        <ProgressBar value={a.percent} label={`Прогресс ${a.program.title}`} className="max-w-[220px]" tone={a.overdue ? "danger" : "brand"} />
                        <span className="text-[13px] tabular text-ink-muted">
                          {a.done} из {a.total}
                        </span>
                      </div>
                      <p className="mt-1.5 flex flex-wrap gap-x-3 text-[13px] text-ink-muted">
                        {a.status === "completed" ? <StatusLabel status="completed" /> : a.overdue ? <StatusLabel status="overdue" label={dueLabel(a.assignment.dueDate)} /> : <span>{dueLabel(a.assignment.dueDate)}</span>}
                        <span>
                          Экзамен {a.exam.id}: <StatusLabel status={a.exam.status === "completed" ? "completed" : a.exam.status} className="align-middle" />
                        </span>
                      </p>
                    </div>
                    <Button variant="ghost" size="sm" icon={X} onClick={() => setRemoveId(a.assignment.id)} aria-label={`Снять назначение ${a.program.title}`}>
                      Снять
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section aria-labelledby="attempts">
            <SectionTitle id="attempts">Попытки экзаменов</SectionTitle>
            {attempts.length === 0 ? (
              <p className="text-[14px] text-ink-muted">Попыток пока нет.</p>
            ) : (
              <ul className="flex flex-col divide-y divide-line rounded-[24px] bg-surface shadow-card">
                {attempts.map((a) => (
                  <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-[14px]">
                    <span className="min-w-0">
                      <span className="font-semibold">
                        {a.examId} · {examById[a.examId].title}
                      </span>
                      <span className="block text-[13px] text-ink-muted">
                        {fmtDate(a.submittedAt)} · версия {a.examVersion}
                        {a.review?.comment ? ` · «${a.review.comment}»` : ""}
                      </span>
                    </span>
                    <span className="flex items-center gap-3">
                      <span className="font-bold tabular">{a.score === null ? "нет оценки" : formatScore(a.score)}</span>
                      {a.status === "pending_review" ? (
                        <ButtonLink to={`/business/review?attempt=${a.id}`} size="sm">
                          Проверить
                        </ButtonLink>
                      ) : (
                        <StatusLabel status={ATTEMPT_LABEL[a.status]} />
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside className="flex flex-col gap-6">
          <Panel className="p-5">
            <h2 className="text-[15px] font-bold">Навыки роли</h2>
            <p className="mt-1 text-[13px] text-ink-muted">
              Подтверждено {cov.confirmed} из {cov.total}, оценено {cov.assessed}
            </p>
            <ul className="mt-3 flex flex-col divide-y divide-line">
              {cov.required.map((x) => (
                <li key={x.skillId} className="flex items-center justify-between gap-3 py-2.5 text-[13.5px]">
                  <span className="min-w-0 font-semibold">{skillById[x.skillId].name}</span>
                  <span className="flex shrink-0 items-center gap-2">
                    {x.score !== null && <span className="tabular text-ink-muted">{x.score}</span>}
                    <SkillStatusLabel status={x.status} />
                  </span>
                </li>
              ))}
            </ul>
          </Panel>
          <Panel className="p-5">
            <h2 className="text-[15px] font-bold">Что предложить</h2>
            {recs.length === 0 ? (
              <p className="mt-2 text-[13.5px] text-ink-muted">Обязательные навыки роли подтверждены или ждут проверки.</p>
            ) : (
              <ul className="mt-2 flex flex-col gap-3">
                {recs.map((r) => (
                  <li key={r.id} className="text-[13.5px]">
                    <Link to={r.to} className="font-semibold hover:underline">
                      {r.title}
                    </Link>
                    <span className="block text-ink-muted">{r.reason}</span>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-3 text-[12px] text-ink-subtle">Навык ниже цели или без подтверждения → связанная практика или экзамен.</p>
          </Panel>
          {standards.length > 0 && (
            <Panel className="p-5">
              <h2 className="text-[15px] font-bold">Стандарты отдела</h2>
              <ul className="mt-2 flex flex-col divide-y divide-line">
                {standards.map((d) => {
                  const ok = hasAck(s.acks, d, p.id);
                  return (
                    <li key={d.id} className="flex items-center justify-between gap-3 py-2.5 text-[13.5px]">
                      <span className="min-w-0 font-semibold">
                        {d.code} v{d.version}
                      </span>
                      <span className={cx("shrink-0 text-[12.5px] font-semibold", ok ? "text-success" : "text-warning")}>{ok ? "ознакомлен" : "не подтвердил"}</span>
                    </li>
                  );
                })}
              </ul>
            </Panel>
          )}
          {findings.length > 0 && (
            <Panel className="p-5">
              <h2 className="text-[15px] font-bold">Корректирующие действия</h2>
              <ul className="mt-2 flex flex-col gap-2.5">
                {findings.map((f) => (
                  <li key={f.id} className="text-[13.5px]">
                    <Link to={`/quality?finding=${f.id}`} className="font-semibold hover:underline">
                      {f.area}
                    </Link>
                    <span className="block text-ink-muted">
                      {f.action} · срок {fmtDate(f.dueDate)}
                    </span>
                  </li>
                ))}
              </ul>
            </Panel>
          )}
        </aside>
      </div>

      <AssignDialog open={assignOpen} onOpenChange={setAssignOpen} personIds={[p.id]} onDone={setMsg} />
      <ConfirmDialog
        open={!!removeId}
        onOpenChange={(o) => !o && setRemoveId(null)}
        title="Снять назначение?"
        description={removing ? `«${removing.program.title}» исчезнет из плана ${p.name} и из метрик. Прогресс и попытки сохранятся.` : ""}
        confirmLabel="Снять назначение"
        danger
        onConfirm={() => {
          if (removing) {
            unassign(removing.assignment.id);
            setMsg(`Назначение «${removing.program.title}» снято. Прогресс сохранён.`);
          }
        }}
      />
      <Modal
        open={roleOpen}
        onOpenChange={setRoleOpen}
        title="Изменить роль"
        description="Требования пересчитаются по новой роли. Ниже — что изменится и какие программы назначить."
        footer={
          <>
            <Button variant="secondary" onClick={() => setRoleOpen(false)}>
              Отмена
            </Button>
            <Button
              disabled={newRole === p.roleProfileId}
              onClick={() => {
                changeRoleProfile(p.id, newRole, chosen);
                setMsg(`Роль изменена: ${roleTitle(newRole)}.${chosen.length ? ` Назначено программ: ${chosen.length}.` : ""}`);
                setRoleOpen(false);
              }}
            >
              Сохранить
            </Button>
          </>
        }
      >
        <fieldset className="flex flex-col gap-2">
          <legend className="sr-only">Роль</legend>
          {roleProfiles.map((r) => (
            <label key={r.id} className={cx("flex items-center gap-2.5 rounded-lg border px-3 py-2.5 text-[14px]", newRole === r.id ? "border-brand-600 bg-brand-50/60" : "border-line")}>
              <input type="radio" name="role" checked={newRole === r.id} onChange={() => { setNewRole(r.id); setPicked(null); }} className="size-4 accent-[var(--color-brand-900)]" />
              <span className="font-semibold">{r.title}</span>
              <span className="ml-auto text-[12.5px] text-ink-muted">{deptName(r.departmentId)}</span>
            </label>
          ))}
        </fieldset>
        {impact && (
          <div className="mt-4 flex flex-col gap-3 text-[13.5px]">
            <dl className="grid gap-2">
              {[
                ["Добавятся", impact.added],
                ["Сохранятся", impact.kept],
                ["Перестанут требоваться", impact.removed],
              ].map(([label, ids]) =>
                (ids as string[]).length ? (
                  <div key={label as string}>
                    <dt className="font-semibold text-ink">{label as string}</dt>
                    <dd className="text-ink-muted">{(ids as string[]).map((k) => skillById[k].name).join(", ")}</dd>
                  </div>
                ) : null,
              )}
            </dl>
            <RolePlanPreview
              plan={impact.plan}
              selected={chosen}
              onToggle={(id) => setPicked(chosen.includes(id) ? chosen.filter((x) => x !== id) : [...chosen, id])}
            />
          </div>
        )}
      </Modal>
    </div>
  );
}
