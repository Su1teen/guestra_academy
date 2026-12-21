import { Link, Navigate } from "react-router";
import { CheckCircle2, CircleDashed, Circle } from "@/ui/icons";
import { useApp } from "@/store/store";
import { LEARNER_ID, people } from "@/data/org";
import { skillById } from "@/data/skills";
import { learnerAsTalentCandidate } from "@/engine/rating";
import { matchCandidate, type EvidenceLevel } from "@/engine/hiring";
import { Button, ButtonLink, Panel, cx } from "@/ui/primitives";
import { LINK_LABEL, fmtSalary, linkState } from "@/engine/talent";
import { ApplicationTrack } from "../talent/ApplicationTrack";

export const EVIDENCE: Record<EvidenceLevel, { label: string; icon: typeof Circle; cls: string }> = {
  confirmed: { label: "Подтверждено", icon: CheckCircle2, cls: "text-success" },
  practice: { label: "Только практика", icon: CircleDashed, cls: "text-info" },
  none: { label: "Не оценено", icon: Circle, cls: "text-ink-subtle" },
};

export function EvidenceMark({ level, compact }: { level: EvidenceLevel; compact?: boolean }) {
  const e = EVIDENCE[level];
  const Icon = e.icon;
  return (
    <span className={cx("inline-flex items-center gap-1.5 text-[12.5px] font-semibold", e.cls)} title={e.label}>
      <Icon className="size-3.5 shrink-0" aria-hidden />
      {compact ? <span className="sr-only">{e.label}</span> : e.label}
    </span>
  );
}

/** Career inside the employee's own company: internal and open roles of the organisation, readiness per requirement. */
export function InternalCareers() {
  const s = useApp();
  const apply = useApp((x) => x.applyToVacancy);
  const updateProfile = useApp((x) => x.updateProfile);
  const me = people.find((p) => p.id === LEARNER_ID)!;
  const self = learnerAsTalentCandidate(s);
  const own = s.vacancies.filter((v) => v.employerId === "emp-gh" && v.status === "open" && v.roleProfileId !== me.roleProfileId);
  const sorted = [...own].sort((a, b) => Number(!!b.internal) - Number(!!a.internal));

  return (
    <section aria-label="Вакансии в моей компании">
      <p className="mb-5 max-w-[68ch] text-[14.5px] text-ink-muted">
        Роли Guestra Hospitality, куда можно перейти. Здесь ты откликаешься под своим именем, и руководитель увидит твои подтверждённые навыки.
      </p>
      <ul className="grid gap-5 lg:grid-cols-2">
        {sorted.map((v) => {
          const m = matchCandidate(v, self);
          const app = s.applications.find((a) => a.vacancyId === v.id && a.candidateId === self.id);
          const st = linkState(app, "candidate", v);
          const isGoal = s.profile.targetRoleId === v.roleProfileId;
          return (
            <li key={v.id}>
              <Panel className="flex h-full flex-col overflow-hidden" aria-labelledby={`v-${v.id}`}>
                <img src={v.photo} alt="" className="h-36 w-full object-cover" />
                <div className="flex flex-1 flex-col p-5">
                  <p className="text-[12.5px] font-semibold text-ink-subtle">
                    {v.internal ? "Только для сотрудников · " : ""}
                    {v.place} · {v.shift} · {fmtSalary(v)}
                  </p>
                  <h3 id={`v-${v.id}`} className="mt-1 text-[19px] font-bold text-ink">
                    {v.title}
                  </h3>
                  <p className="mt-3 text-[13.5px] font-semibold text-ink tabular">
                    Готовность: {m.confirmed} из {m.total} требований подтверждены
                  </p>
                  <ul className="mt-2 grid gap-x-4 gap-y-1.5 sm:grid-cols-2">
                    {m.rows.map((r) => (
                      <li key={r.skillId} className="flex items-center justify-between gap-2 text-[13px]">
                        <span className="min-w-0 truncate text-ink-muted">{skillById[r.skillId].name}</span>
                        <EvidenceMark level={r.level} compact />
                      </li>
                    ))}
                  </ul>
                  <div className="mt-auto flex flex-wrap items-center gap-2.5 pt-5">
                    {st === "none" || st === "saved" ? (
                      <Button onClick={() => apply(v.id)}>Откликнуться</Button>
                    ) : st === "match" && app ? (
                      <div className="w-full">
                        <ApplicationTrack app={app} />
                        <ButtonLink to={`/talent/chat/${app.id}`} variant="secondary" size="sm" className="mt-3">
                          Чат
                        </ButtonLink>
                      </div>
                    ) : app && (st === "outgoing" || st === "declined") ? (
                      <div className="w-full"><ApplicationTrack app={app} /></div>
                    ) : (
                      <span className="text-[13.5px] font-semibold text-ink-muted">{LINK_LABEL.candidate[st]}</span>
                    )}
                    {isGoal ? (
                      <span className="text-[13px] font-semibold text-brand-900">Твоя карьерная цель</span>
                    ) : (
                      <Button variant="ghost" onClick={() => updateProfile({ targetRoleId: v.roleProfileId })}>
                        Сделать целью
                      </Button>
                    )}
                  </div>
                  {m.gaps.length > 0 && m.programs.length > 0 && (
                    <p className="mt-3 border-t border-line pt-3 text-[13px] text-ink-muted">
                      Подготовиться:{" "}
                      {m.programs.slice(0, 2).map((p, i) => (
                        <span key={p.id}>
                          {i > 0 && ", "}
                          <Link to={`/learning/program/${p.id}`} className="font-semibold text-brand-900 hover:underline">
                            {p.title}
                          </Link>
                        </span>
                      ))}
                    </p>
                  )}
                </div>
              </Panel>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Old address of the career page: it now lives inside Talent. */
export function CareersPage() {
  return <Navigate to="/talent?tab=inside" replace />;
}
