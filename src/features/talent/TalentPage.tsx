import { useMemo } from "react";
import { Link, useSearchParams } from "react-router";
import { ChevronRight, UserPlus } from "lucide-react";
import { useApp } from "@/store/store";
import { vacancies } from "@/data/hiring";
import { talentSeed } from "@/data/talent";
import { skillById } from "@/data/skills";
import { learnerAsTalentCandidate } from "@/engine/rating";
import { STAGE_LABEL, matchCandidate, rankForVacancy } from "@/engine/hiring";
import type { TalentCandidate } from "@/domain/types";
import { Button, EmptyState, PageHeader, Panel, SectionTitle, cx } from "@/ui/primitives";
import { fmtDate, plural } from "@/ui/format";
import { EvidenceMark } from "../careers/CareersPage";
import { Initials, RoleGate, siteName } from "../business/shared";

/** Candidate pool: external candidates plus the employee when their profile is visible to employers. */
export function useAllCandidates() {
  const s = useApp();
  return useMemo(() => {
    const list: TalentCandidate[] = [];
    if (s.profile.visibleInTalent) list.push(learnerAsTalentCandidate(s));
    return [...list, ...talentSeed];
  }, [s]);
}

export function TalentPage() {
  return (
    <RoleGate allow={["manager"]} title="Найм">
      <Hiring />
    </RoleGate>
  );
}

function Hiring() {
  const s = useApp();
  const invite = useApp((x) => x.inviteToVacancy);
  const candidates = useAllCandidates();
  const [params, setParams] = useSearchParams();
  const open = vacancies.filter((v) => v.status === "open");
  const vac = open.find((v) => v.id === params.get("vacancy")) ?? open[0];
  const apps = s.applications.filter((a) => a.vacancyId === vac.id && a.stage !== "rejected");
  const inPipeline = apps
    .map((a) => ({ app: a, cand: candidates.find((c) => c.id === a.candidateId) }))
    .filter((x): x is { app: typeof x.app; cand: TalentCandidate } => !!x.cand)
    .map((x) => ({ ...x, m: matchCandidate(vac, x.cand) }))
    .sort((a, b) => b.m.confirmed - a.m.confirmed || b.m.practice - a.m.practice);
  const pool = rankForVacancy(
    vac,
    candidates.filter((c) => !apps.some((a) => a.candidateId === c.id) && c.availability !== "not_looking"),
  ).slice(0, 5);

  return (
    <div className="animate-in">
      <PageHeader title="Найм" description="Кандидаты сравниваются по требованиям роли вакансии: что подтверждено экзаменом, что только практикой, что не оценено." />

      <nav aria-label="Вакансии" className="mb-6 flex gap-2 overflow-x-auto pb-1">
        {open.map((v) => {
          const n = s.applications.filter((a) => a.vacancyId === v.id && a.stage !== "rejected" && a.stage !== "hired").length;
          const active = v.id === vac.id;
          return (
            <button
              key={v.id}
              onClick={() => setParams({ vacancy: v.id }, { replace: true })}
              aria-current={active ? "true" : undefined}
              className={cx(
                "shrink-0 rounded-[12px] border px-4 py-2.5 text-left transition-colors",
                active ? "border-brand-900 bg-brand-50/70" : "border-line bg-surface hover:border-line-strong",
              )}
            >
              <span className="block text-[14px] font-bold text-ink">{v.title}</span>
              <span className="block text-[12.5px] text-ink-muted">
                {siteName(v.siteId)} · {n} {plural(n, "кандидат", "кандидата", "кандидатов")}
                {v.internal ? " · внутренняя" : ""}
              </span>
            </button>
          );
        })}
      </nav>

      <p className="mb-5 text-[13.5px] text-ink-muted">
        {vac.summary} {vac.shift}, {vac.salary}. Открыта с {fmtDate(vac.openedAt, true)}.
      </p>

      <section aria-labelledby="cmp-title">
        <SectionTitle id="cmp-title">Сравнение по требованиям</SectionTitle>
        {inPipeline.length === 0 ? (
          <EmptyState title="Откликов пока нет" text="Пригласите подходящих кандидатов из базы ниже." />
        ) : (
          <Panel className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-[13.5px]">
              <caption className="sr-only">Требования вакансии «{vac.title}» и доказательства кандидатов</caption>
              <thead>
                <tr className="border-b border-line text-left">
                  <th scope="col" className="w-[240px] px-4 py-3 text-[12.5px] font-semibold text-ink-muted">
                    Требование роли
                  </th>
                  {inPipeline.map(({ cand, app }) => (
                    <th key={app.id} scope="col" className="px-4 py-3 align-bottom">
                      <Link to={`/talent/${cand.id}?vacancy=${vac.id}`} className="group flex items-center gap-2.5">
                        <Initials name={cand.name} />
                        <span className="min-w-0">
                          <span className="block truncate font-bold text-ink group-hover:text-brand-900">{cand.name}</span>
                          <span className="block text-[12px] font-medium text-ink-subtle">{STAGE_LABEL[app.stage]}</span>
                        </span>
                      </Link>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {inPipeline[0].m.rows.map((row, i) => (
                  <tr key={row.skillId}>
                    <th scope="row" className="px-4 py-2.5 text-left font-medium text-ink">
                      {skillById[row.skillId].name}
                    </th>
                    {inPipeline.map(({ app, m }) => (
                      <td key={app.id} className="px-4 py-2.5">
                        <EvidenceMark level={m.rows[i].level} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
              <tfoot className="border-t border-line-strong">
                <tr>
                  <th scope="row" className="px-4 py-3 text-left font-semibold text-ink">
                    Подтверждено
                  </th>
                  {inPipeline.map(({ app, m }) => (
                    <td key={app.id} className="px-4 py-3 font-bold text-ink tabular">
                      {m.confirmed} из {m.total}
                      <span className="block text-[12px] font-medium text-ink-subtle">
                        {m.total - m.confirmed - m.practice > 0 ? `не оценено: ${m.total - m.confirmed - m.practice}` : "все оценены"}
                      </span>
                    </td>
                  ))}
                </tr>
              </tfoot>
            </table>
          </Panel>
        )}
        <p className="mt-3 text-[12.5px] text-ink-subtle">«Не оценено» — не отказ: кандидату можно назначить проверку или подготовку до интервью. Решение принимает руководитель.</p>
      </section>

      <section aria-labelledby="pool-title" className="mt-9">
        <SectionTitle id="pool-title">Подходящие кандидаты из базы</SectionTitle>
        {pool.length === 0 ? (
          <p className="text-[14px] text-ink-muted">Свободных кандидатов в базе нет.</p>
        ) : (
          <Panel className="overflow-hidden">
            <ul className="divide-y divide-line">
              {pool.map(({ candidate: c, confirmed, practice, total }) => (
                <li key={c.id} className="flex flex-wrap items-center gap-4 px-5 py-3.5">
                  <Link to={`/talent/${c.id}?vacancy=${vac.id}`} className="group flex min-w-0 flex-1 items-center gap-3">
                    <Initials name={c.name} />
                    <span className="min-w-0">
                      <span className="block truncate font-semibold text-ink group-hover:text-brand-900">
                        {c.name}
                        {c.isCurrentLearner && <span className="ml-2 text-[12px] font-semibold text-info">сотрудник сети</span>}
                      </span>
                      <span className="block truncate text-[12.5px] text-ink-muted">
                        {c.roleTitle} · {c.city} · {c.yearsExperience} г. опыта
                      </span>
                    </span>
                  </Link>
                  <span className="text-[13px] text-ink-muted tabular">
                    <strong className="text-ink">{confirmed}</strong> из {total} подтверждено{practice ? `, практика ${practice}` : ""}
                  </span>
                  <Button size="sm" variant="secondary" icon={UserPlus} onClick={() => invite(vac.id, c.id)}>
                    Пригласить
                  </Button>
                  <ChevronRight className="hidden size-4 text-ink-subtle sm:block" aria-hidden />
                </li>
              ))}
            </ul>
          </Panel>
        )}
      </section>
    </div>
  );
}
