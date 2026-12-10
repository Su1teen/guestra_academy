import { Link } from "react-router";
import { CheckCircle2, CircleDashed, Circle } from "lucide-react";
import { useApp } from "@/store/store";
import { LEARNER_ID, people, roleProfiles } from "@/data/org";
import { vacancies } from "@/data/hiring";
import { skillById } from "@/data/skills";
import { learnerAsTalentCandidate } from "@/engine/rating";
import { STAGE_LABEL, matchCandidate, type EvidenceLevel } from "@/engine/hiring";
import { Button, ButtonLink, PageHeader, Panel, SectionTitle, cx } from "@/ui/primitives";
import { fmtDate } from "@/ui/format";
import { siteName } from "../business/shared";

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

/** Employee view of hiring: vacancies with their requirements, own readiness per requirement, applications. */
export function CareersPage() {
  const s = useApp();
  const apply = useApp((x) => x.applyToVacancy);
  const updateProfile = useApp((x) => x.updateProfile);
  const me = people.find((p) => p.id === LEARNER_ID)!;
  const self = learnerAsTalentCandidate(s);
  const myApps = s.applications.filter((a) => a.candidateId === "cand-learner");
  const open = vacancies.filter((v) => v.status === "open" && v.roleProfileId !== me.roleProfileId);
  const sorted = [...open].sort((a, b) => Number(!!b.internal) - Number(!!a.internal));

  return (
    <div className="animate-in">
      <PageHeader
        title="Карьера"
        description="Открытые вакансии сети и ваша готовность к каждой: требования роли против подтверждённых навыков."
        actions={
          <ButtonLink to="/skills?tab=cv" variant="secondary">
            Моё резюме
          </ButtonLink>
        }
      />

      {myApps.length > 0 && (
        <section aria-labelledby="apps-title" className="mb-8">
          <SectionTitle id="apps-title">Мои отклики</SectionTitle>
          <Panel className="overflow-hidden">
            <ul className="divide-y divide-line">
              {myApps.map((a) => {
                const v = vacancies.find((x) => x.id === a.vacancyId)!;
                return (
                  <li key={a.id} className="flex flex-wrap items-baseline justify-between gap-2 px-5 py-3.5">
                    <span className="font-semibold text-ink">{v.title}</span>
                    <span className="text-[13px] text-ink-muted">
                      {STAGE_LABEL[a.stage]} · обновлено {fmtDate(a.updatedAt)}
                    </span>
                  </li>
                );
              })}
            </ul>
          </Panel>
        </section>
      )}

      <section aria-labelledby="vac-title">
        <SectionTitle id="vac-title">Открытые вакансии</SectionTitle>
        <ul className="grid gap-5 lg:grid-cols-2">
          {sorted.map((v) => {
            const m = matchCandidate(v, self);
            const applied = myApps.find((a) => a.vacancyId === v.id);
            const isGoal = s.profile.targetRoleId === v.roleProfileId;
            return (
              <li key={v.id}>
                <Panel className="flex h-full flex-col p-5" aria-labelledby={`v-${v.id}`}>
                  <p className="text-[12.5px] font-semibold text-ink-subtle">
                    {v.internal ? "Внутренняя вакансия · " : ""}
                    {siteName(v.siteId)} · {v.shift} · {v.salary}
                  </p>
                  <h3 id={`v-${v.id}`} className="mt-1 text-[18px] font-bold text-ink">
                    {v.title}
                  </h3>
                  <p className="mt-1 text-[13.5px] text-ink-muted">{v.summary}</p>
                  <p className="mt-4 text-[13px] font-semibold text-ink tabular">
                    Подтверждено {m.confirmed} из {m.total} требований
                    {m.practice > 0 ? `, практика ещё по ${m.practice}` : ""}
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
                    {applied ? (
                      <span className="text-[13.5px] font-semibold text-success">Отклик отправлен · {STAGE_LABEL[applied.stage]}</span>
                    ) : (
                      <Button onClick={() => apply(v.id)}>Откликнуться</Button>
                    )}
                    {!isGoal && (
                      <Button variant="ghost" onClick={() => updateProfile({ targetRoleId: v.roleProfileId })}>
                        Сделать карьерной целью
                      </Button>
                    )}
                    {isGoal && <span className="text-[13px] font-semibold text-brand-900">Ваша карьерная цель</span>}
                  </div>
                  {m.gaps.length > 0 && m.programs.length > 0 && (
                    <p className="mt-3 border-t border-line pt-3 text-[13px] text-ink-muted">
                      Закрыть пробелы:{" "}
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
                </Panel>
              </li>
            );
          })}
        </ul>
        <p className="mt-4 text-[12.5px] text-ink-subtle">
          Роли сети: {roleProfiles.length}. Отклик видят HR и руководитель отдела; решение о найме принимает человек.
        </p>
      </section>
    </div>
  );
}
