import { useState } from "react";
import { Link } from "react-router";
import { ChevronRight, ExternalLink } from "lucide-react";
import { useApp } from "@/store/store";
import { LEARNER_ID, people, sites } from "@/data/org";
import { skillById } from "@/data/skills";
import { examById } from "@/data/exams";
import { finishedRuns, roleCoverage, simulationById, skillStates } from "@/engine/derive";
import type { SkillState } from "@/domain/types";
import { DemoNote, Panel, SkillStatusLabel, cx } from "@/ui/primitives";
import { Drawer } from "@/ui/dialog";
import { fmtDate } from "@/ui/format";
import { CareerPath, CredentialList } from "./SkillsExtras";

function scaleLabel(score: number) {
  if (score >= 90) return "продвинутый";
  if (score >= 80) return "уверенный";
  if (score >= 60) return "в развитии";
  return "базовый, требует развития";
}

function SkillRow({ st, onOpen }: { st: SkillState; onOpen: () => void }) {
  const sk = skillById[st.skillId];
  return (
    <li>
      <button onClick={onOpen} className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-4 py-3.5 text-left transition-colors hover:bg-canvas md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_auto_20px] md:px-5">
        <span className="min-w-0">
          <span className="block text-[15px] font-semibold text-ink">{sk.name}</span>
          <span className="mt-0.5 block text-[13px] leading-snug text-ink-muted md:truncate">{sk.behavior}</span>
        </span>
        <span className="col-start-1 row-start-2 flex flex-wrap items-center gap-x-3 gap-y-1 md:col-start-auto md:row-start-auto">
          <SkillStatusLabel status={st.status} />
          {st.practiceScore !== null && st.status !== "confirmed" && <span className="text-[12.5px] text-ink-subtle tabular">тренировка {st.practiceScore}</span>}
        </span>
        <span className="row-span-2 text-right md:row-span-1">
          {st.score !== null ? (
            <span className="block text-[22px] font-bold leading-none tabular">{st.score}</span>
          ) : (
            <span className="block text-[15px] font-semibold text-ink-subtle">—</span>
          )}
          <span className="mt-1 block whitespace-nowrap text-[11.5px] text-ink-subtle">{st.score !== null ? "проверенный балл" : "не оценено ≠ 0"}</span>
        </span>
        <ChevronRight className="hidden size-4 text-ink-subtle md:block" aria-hidden />
      </button>
    </li>
  );
}

export function SkillsPage() {
  const s = useApp();
  const me = people.find((p) => p.id === LEARNER_ID)!;
  const site = sites.find((x) => x.id === me.siteId)!;
  const cov = roleCoverage(s, LEARNER_ID);
  const states = skillStates(s, LEARNER_ID);
  const [open, setOpen] = useState<string | null>(null);
  const requiredIds = cov.profile?.requiredSkillIds ?? [];
  const other = states.filter((x) => !requiredIds.includes(x.skillId) && (x.score !== null || x.practiceScore !== null || x.status === "pending"));
  const unassessed = cov.total - cov.assessed;

  const opened = open ? states.find((x) => x.skillId === open) : undefined;
  const evidence = open
    ? [
        ...s.attempts
          .filter((a) => a.personId === LEARNER_ID && a.status !== "in_progress" && (open in a.skillScores || (a.status === "pending_review" && examById[a.examId].skillIds.includes(open))))
          .map((a) => ({
            id: a.id,
            at: a.submittedAt,
            tier: "T2",
            title: `${a.examId} · ${examById[a.examId].title}`,
            detail: a.status === "passed" ? "Экзамен сдан" : a.status === "failed" ? "Экзамен не сдан" : a.status === "pending_review" ? "Ожидает проверки наставником" : "Возвращено",
            score: a.skillScores[open] ?? null,
            to: `/assessment/${a.examId}`,
          })),
        ...finishedRuns(s, LEARNER_ID)
          .filter((r) => r.mode === "practice" && r.result?.criteria.some((c) => c.skillIds.includes(open)))
          .map((r) => {
            const cs = r.result!.criteria.filter((c) => c.skillIds.includes(open) && c.level !== null);
            return {
              id: r.id,
              at: r.finishedAt,
              tier: "T1",
              title: `${r.simulationId} · ${simulationById[r.simulationId].title}`,
              detail: "Тренировочная попытка — не квалификация",
              score: cs.length ? Math.round((cs.reduce((t, c) => t + (c.level as number), 0) / (cs.length * 4)) * 100) : null,
              to: r.payload?.seeded ? `/simulation/${r.simulationId}` : `/simulation/${r.simulationId}?run=${r.id}`,
            };
          }),
      ].sort((a, b) => (b.at ?? "").localeCompare(a.at ?? ""))
    : [];

  return (
    <div className="animate-in">
      <div className="mb-8 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div className="flex items-center gap-4">
          <span className="grid size-14 shrink-0 place-items-center rounded-full bg-brand-900 text-[18px] font-bold text-white" aria-hidden>
            АМ
          </span>
          <div>
            <p className="text-[13px] font-semibold text-ink-muted">Skills Passport</p>
            <h1 className="text-[26px] font-bold leading-tight md:text-[30px]">{me.name}</h1>
            <p className="text-[14px] text-ink-muted">
              {cov.profile?.title} · {site.name} · в компании с {fmtDate(me.joinedAt, true)}
            </p>
          </div>
        </div>
        <Link to="/skills/public" className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-brand-700 hover:text-brand-900">
          Предпросмотр публичного профиля
          <ExternalLink className="size-3.5" aria-hidden />
        </Link>
      </div>

      {/* Coverage of the role */}
      <Panel className="p-5 md:p-6">
        <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
          <div>
            <h2 className="text-[16px] font-bold">Требования роли {cov.profile?.title}</h2>
            <p className="mt-1 text-[14.5px] text-ink">
              Оценено <strong className="tabular">{cov.assessed}</strong> из {cov.total} требуемых навыков, подтверждено{" "}
              <strong className="tabular">{cov.confirmed}</strong>, требуют развития <strong className="tabular">{cov.developing}</strong>
              {unassessed > 0 && <>, без оценки <strong className="tabular">{unassessed}</strong></>}.
            </p>
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-[34px] font-bold leading-none tabular">{Math.round((cov.confirmed / Math.max(1, cov.total)) * 100)}%</span>
            <span className="text-[13px] text-ink-muted">покрытие</span>
          </div>
        </div>
        <div className="mt-4 flex h-2 gap-1" aria-hidden>
          {cov.required.map((r) => (
            <span
              key={r.skillId}
              title={skillById[r.skillId].name}
              className={cx(
                "flex-1 rounded-full",
                r.status === "confirmed" ? "bg-brand-600" : r.status === "developing" || r.status === "recheck" ? "bg-brass" : r.status === "pending" ? "bg-warning/50" : r.status === "practice" ? "bg-info/30" : "bg-surface-muted",
              )}
            />
          ))}
        </div>
        <p className="mt-3 text-[12.5px] text-ink-subtle">Покрытие = подтверждённые требования роли / все требования. Тренировки отображаются отдельно и не дают квалификацию.</p>
      </Panel>

      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0">
          <section aria-labelledby="req">
            <h2 id="req" className="mb-3 text-[18px] font-bold">
              Навыки роли
            </h2>
            <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
              {cov.required.map((st) => (
                <SkillRow key={st.skillId} st={st} onOpen={() => setOpen(st.skillId)} />
              ))}
            </ul>
          </section>
          {other.length > 0 && (
            <section aria-labelledby="other" className="mt-8">
              <h2 id="other" className="mb-3 text-[18px] font-bold">
                Другие навыки с доказательствами
              </h2>
              <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
                {other.map((st) => (
                  <SkillRow key={st.skillId} st={st} onOpen={() => setOpen(st.skillId)} />
                ))}
              </ul>
            </section>
          )}
          <p className="mt-4 text-[12.5px] text-ink-subtle">
            Шкала демо: &lt;60 базовый уровень, 60–79 в развитии, 80–89 уверенный, 90–100 продвинутый. Это модель демо, не отраслевой стандарт.
          </p>
        </div>
        <aside className="flex flex-col gap-6">
          <CredentialList />
          <CareerPath />
        </aside>
      </div>

      <Drawer open={!!opened} onOpenChange={(o) => !o && setOpen(null)} title="Доказательства навыка" side="right">
        {opened && (
          <div className="flex h-full flex-col">
            <div className="border-b border-line p-5">
              <p className="text-[12.5px] font-semibold text-ink-muted">{skillById[opened.skillId].group}</p>
              <h2 className="mt-0.5 text-[20px] font-bold">{skillById[opened.skillId].name}</h2>
              <p className="mt-2 text-[14px] text-ink-muted">{skillById[opened.skillId].behavior}</p>
              <div className="mt-4 flex items-center justify-between">
                <SkillStatusLabel status={opened.status} />
                <span className="text-[13px] text-ink-muted">
                  Цель {skillById[opened.skillId].target}
                  {opened.score !== null && <> · {scaleLabel(opened.score)}</>}
                </span>
              </div>
              {opened.sourceLabel && (
                <p className="mt-2 text-[13px] text-ink-muted">
                  Основание: {opened.sourceLabel} · {fmtDate(opened.lastAt)}
                </p>
              )}
            </div>
            <div className="flex-1 overflow-y-auto p-5">
              <h3 className="text-[13px] font-bold uppercase tracking-[0.08em] text-ink-muted">Доказательства · {evidence.length}</h3>
              {evidence.length === 0 ? (
                <p className="mt-3 text-[14px] text-ink-muted">Доказательств пока нет. «Нет оценки» не означает ноль: навык ещё не проверялся.</p>
              ) : (
                <ol className="mt-3 flex flex-col gap-2.5">
                  {evidence.map((e) => (
                    <li key={e.id}>
                      <Link to={e.to} className="block rounded-lg border border-line p-3.5 hover:border-brand-600">
                        <div className="flex items-start justify-between gap-3">
                          <span className="text-[14px] font-semibold leading-snug">{e.title}</span>
                          <span className="shrink-0 text-[15px] font-bold tabular">{e.score ?? "—"}</span>
                        </div>
                        <p className="mt-1 text-[12.5px] text-ink-muted">
                          <span className={cx("mr-1.5 rounded px-1.5 py-0.5 font-bold", e.tier === "T2" ? "bg-brand-50 text-brand-800" : "bg-info-soft text-info")}>{e.tier}</span>
                          {e.detail} · {fmtDate(e.at)}
                        </p>
                      </Link>
                    </li>
                  ))}
                </ol>
              )}
              <DemoNote className="mt-6">T1 — тренировочная попытка, T2 — проверенный экзамен Guestra. Внутренние комментарии и диалоги не попадают в публичный профиль.</DemoNote>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}
