import { useState } from "react";
import { Link, Navigate, useParams, useSearchParams } from "react-router";
import {
  ArrowLeft,
  Award,
  ChevronRight,
  Compass,
  Eye,
  FileText,
  History,
  Printer,
  Share2,
  TrendUp,
  Trophy,
  type AppIcon,
} from "@/ui/icons";
import { WaterOrb } from "@/ui/WaterOrb";
import { useApp } from "@/store/store";
import { LEARNER_ID } from "@/data/org";
import { skillById } from "@/data/skills";
import { examById } from "@/data/exams";
import { finishedRuns, programById, roleCoverage, simulationById, skillStates } from "@/engine/derive";
import { activitySummary, competencyHexagon, learnerAsTalentCandidate } from "@/engine/rating";
import type { SkillState } from "@/domain/types";
import { Button, ButtonLink, Panel, SkillStatusLabel, cx } from "@/ui/primitives";
import { Drawer } from "@/ui/dialog";
import { fmtDate } from "@/ui/format";
import { CareerPath } from "./SkillsExtras";
import { CompetencyHexagon } from "./CompetencyHexagon";
import { TalentProfileTab } from "./TalentProfileTab";
import { ActivityCard } from "./ActivityCard";
import { useSnapshot } from "@/features/progress/progressData";
import { levelOf } from "@/engine/progress";
import { plural } from "@/engine/rhythm";
import { ProfileHero } from "./ProfileHero";
import { ProfileEditor, ResumeView } from "./ProfileEditorAndCv";

function scaleLabel(score: number) {
  if (score >= 90) return "продвинутый";
  if (score >= 80) return "уверенный";
  if (score >= 60) return "в развитии";
  return "базовый";
}

function SkillRow({ st, onOpen }: { st: SkillState; onOpen: () => void }) {
  const sk = skillById[st.skillId];
  return (
    <li>
      <button
        onClick={onOpen}
        className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1.5 px-4 py-3.5 text-left transition-colors hover:bg-surface-sunken md:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)_auto_20px] md:px-5"
      >
        <span className="min-w-0">
          <span className="block text-[15px] font-bold text-ink">{sk.name}</span>
          <span className="mt-0.5 block text-[13px] leading-snug text-ink-muted md:truncate">{sk.behavior}</span>
        </span>
        <span className="col-start-1 row-start-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 md:col-start-auto md:row-start-auto">
          <SkillStatusLabel status={st.status} />
          {st.practiceScore !== null && st.status !== "confirmed" && (
            <span className="text-[12px] font-semibold text-ink-subtle tabular">практика {st.practiceScore}</span>
          )}
        </span>
        <span className="row-span-2 text-right md:row-span-1">
          {st.score !== null ? (
            <span className="block text-[22px] font-bold leading-none text-ink tabular">{st.score}</span>
          ) : (
            <span className="block text-[15px] font-semibold text-ink-subtle">—</span>
          )}
          <span className="mt-1 block whitespace-nowrap text-[11.5px] text-ink-subtle">{st.score !== null ? "экзамен" : "не оценено"}</span>
        </span>
        <ChevronRight className="hidden size-4 text-ink-subtle md:block" aria-hidden />
      </button>
    </li>
  );
}

/*
 * «Я» — docs/handoff/PHASE-8.md. One calm overview (orb, hexagon, six doors);
 * every detailed part opens as its own page under /skills/:section.
 */
const SECTIONS = ["skills", "cv", "certificates", "history", "visibility", "path", "edit"] as const;
type Section = (typeof SECTIONS)[number];
const OLD_TAB: Record<string, Section> = { certificates: "certificates", talent: "visibility", cv: "cv", edit: "edit" };
const SECTION_TITLE: Record<Section, string> = {
  skills: "Навыки",
  cv: "Резюме",
  certificates: "Сертификаты",
  history: "История",
  visibility: "Видимость и поиск",
  path: "Карьерный трек",
  edit: "Данные профиля",
};

export function SkillsPage() {
  const s = useApp();
  const [params] = useSearchParams();
  const { section } = useParams();
  const oldTab = params.get("tab");
  const cov = roleCoverage(s, LEARNER_ID);
  const states = skillStates(s, LEARNER_ID);
  const { axes, planText } = competencyHexagon(s, LEARNER_ID);
  const activity = activitySummary(s, LEARNER_ID);
  const candidate = learnerAsTalentCandidate(s);

  const [openSkill, setOpenSkill] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const requiredIds = cov.profile?.requiredSkillIds ?? [];
  const other = states.filter((x) => !requiredIds.includes(x.skillId) && (x.score !== null || x.practiceScore !== null || x.status === "pending"));
  const unassessed = cov.total - cov.assessed;
  const passedAttempts = s.attempts
    .filter((a) => a.personId === LEARNER_ID && a.status === "passed")
    .sort((a, b) => (b.submittedAt ?? "").localeCompare(a.submittedAt ?? ""));

  const opened = openSkill ? states.find((x) => x.skillId === openSkill) : undefined;
  const evidence = openSkill
    ? [
        ...s.attempts
          .filter(
            (a) =>
              a.personId === LEARNER_ID &&
              a.status !== "in_progress" &&
              (openSkill in a.skillScores || (a.status === "pending_review" && examById[a.examId].skillIds.includes(openSkill))),
          )
          .map((a) => ({
            id: a.id,
            at: a.submittedAt,
            tier: "T2",
            title: `${a.examId} · ${examById[a.examId].title}`,
            detail:
              a.status === "passed"
                ? "Экзамен сдан"
                : a.status === "failed"
                  ? "Экзамен не сдан"
                  : a.status === "pending_review"
                    ? "Ожидает проверки наставником"
                    : "Возвращено",
            score: a.skillScores[openSkill] ?? null,
            to: `/assessment/${a.examId}`,
          })),
        ...finishedRuns(s, LEARNER_ID)
          .filter((r) => r.mode === "practice" && r.result?.criteria.some((c) => c.skillIds.includes(openSkill)))
          .map((r) => {
            const cs = r.result!.criteria.filter((c) => c.skillIds.includes(openSkill) && c.level !== null);
            return {
              id: r.id,
              at: r.finishedAt,
              tier: "T1",
              title: `${r.simulationId} · ${simulationById[r.simulationId].title}`,
              detail: "Тренировочная попытка",
              score: cs.length ? Math.round((cs.reduce((t, c) => t + (c.level as number), 0) / (cs.length * 4)) * 100) : null,
              to: r.payload?.seeded ? `/simulation/${r.simulationId}` : `/simulation/${r.simulationId}?run=${r.id}`,
            };
          }),
      ].sort((a, b) => (b.at ?? "").localeCompare(a.at ?? ""))
    : [];

  // old links (?tab=…) keep working
  if (oldTab && OLD_TAB[oldTab]) return <Navigate to={`/skills/${OLD_TAB[oldTab]}`} replace />;
  if (section && !SECTIONS.includes(section as Section)) return <Navigate to="/skills" replace />;
  const sec = section as Section | undefined;

  if (!sec)
    return (
      <div className="animate-in">
        <ProfileHero certificates={passedAttempts.length} />
        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
          <div className="flex min-w-0 flex-col gap-3">
            <CompetencyHexagon axes={axes} title="Твои навыки" subtitle="Экзамены и практика против цели роли" planText={planText} />
            <Link to="/guide" className="group flex items-center gap-3 rounded-[22px] bg-surface p-2.5 pr-4 shadow-card transition-transform hover:-translate-y-0.5">
              <WaterOrb size={44} interactive={false} />
              <span className="min-w-0 flex-1 text-[14.5px] font-semibold text-ink">Что прокачать дальше? Спроси Coach</span>
              <ChevronRight className="size-4 text-ink-subtle transition-transform group-hover:translate-x-0.5" aria-hidden />
            </Link>
          </div>
          <nav aria-label="Разделы профиля">
            <ul className="flex flex-col overflow-hidden rounded-[28px] bg-surface shadow-card">
              <ProgressDoor />
              <Door to="/skills/skills" icon={TrendUp} title="Навыки" sub={`подтверждено ${cov.confirmed} из ${cov.total}`} />
              <Door to="/skills/cv" icon={FileText} title="Резюме" sub="посмотреть и скачать PDF" />
              <Door
                to="/skills/certificates"
                icon={Award}
                title="Сертификаты"
                sub={passedAttempts.length ? `${passedAttempts.length} · последний ${fmtDate(passedAttempts[0].submittedAt, true)}` : "пока нет — сдай экзамен"}
              />
              <Door to="/skills/history" icon={History} title="История" sub={`${activity.xp} XP · за 30 дней +${activity.delta30d}`} />
              <Door
                to="/skills/visibility"
                icon={Eye}
                title="Видимость и поиск"
                sub={
                  s.profile.availability === "not_looking"
                    ? "поиск выключен"
                    : s.profile.talent.visibility === "anonymous"
                      ? `компании видят «${s.profile.talent.alias}»`
                      : "компании видят имя"
                }
              />
              <Door to="/skills/path" icon={Compass} title="Карьерный трек" sub={`сейчас: ${cov.profile?.title ?? "—"}`} />
            </ul>
          </nav>
        </div>
      </div>
    );

  return (
    <div className="animate-in">
      <Link to="/skills" className="mb-3 inline-flex items-center gap-1.5 text-[14px] font-semibold text-ink-muted hover:text-ink">
        <ArrowLeft className="size-4" aria-hidden />Я
      </Link>
      <h1 className="mb-6 font-display text-[28px] font-bold tracking-tight text-ink md:text-[34px]">{SECTION_TITLE[sec]}</h1>

        {sec === "skills" && (
          <div className="flex flex-col gap-6">
            <div className="flex min-w-0 flex-col gap-6">
              <Panel className="overflow-hidden">
                <div className="border-b border-line p-5">
                  <div className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                      <h2 className="text-[18px] font-bold text-ink">Навыки роли · {cov.profile?.title}</h2>
                      <p className="mt-1 text-[14px] text-ink-muted">
                        Оценено <strong className="text-ink tabular">{cov.assessed}</strong> из {cov.total} требуемых навыков, подтверждено{" "}
                        <strong className="text-ink tabular">{cov.confirmed}</strong>, требуют развития{" "}
                        <strong className="text-ink tabular">{cov.developing}</strong>
                        {unassessed > 0 && (
                          <>
                            , без оценки <strong className="text-ink tabular">{unassessed}</strong>
                          </>
                        )}
                        .
                      </p>
                    </div>
                    <span className="text-[28px] font-bold leading-none text-brand-900 tabular">
                      {Math.round((cov.confirmed / Math.max(1, cov.total)) * 100)}%
                    </span>
                  </div>
                  <div className="mt-4 flex h-2 gap-1" aria-hidden>
                    {cov.required.map((r) => (
                      <span
                        key={r.skillId}
                        title={skillById[r.skillId].name}
                        className={cx(
                          "flex-1 rounded-full transition-colors",
                          r.status === "confirmed"
                            ? "bg-accent"
                            : r.status === "developing" || r.status === "recheck"
                              ? "bg-warning/70"
                              : r.status === "pending"
                                ? "bg-warning/40"
                                : r.status === "practice"
                                  ? "bg-line-strong"
                                  : "bg-surface-muted",
                        )}
                      />
                    ))}
                  </div>
                </div>
                <ul className="divide-y divide-line">
                  {cov.required.map((st) => (
                    <SkillRow key={st.skillId} st={st} onOpen={() => setOpenSkill(st.skillId)} />
                  ))}
                </ul>
              </Panel>

              {other.length > 0 && (
                <Panel className="overflow-hidden">
                  <div className="border-b border-line px-5 py-4">
                    <h2 className="text-[16px] font-bold text-ink">Дополнительные навыки с доказательствами</h2>
                  </div>
                  <ul className="divide-y divide-line">
                    {other.map((st) => (
                      <SkillRow key={st.skillId} st={st} onOpen={() => setOpenSkill(st.skillId)} />
                    ))}
                  </ul>
                </Panel>
              )}
            </div>
          </div>
        )}

        {sec === "path" && <div className="max-w-[560px]"><CareerPath /></div>}
        {sec === "history" && (
          <div className="flex max-w-[760px] flex-col gap-3">
            <ActivityCard activity={activity} />
            <Link to="/intelligence" className="inline-flex items-center gap-1 self-start text-[14px] font-semibold text-ink-muted hover:text-ink">
              Подробная динамика по неделям
              <ChevronRight className="size-4" aria-hidden />
            </Link>
          </div>
        )}

        {sec === "certificates" && (<div>
          {passedAttempts.length === 0 ? (
            <Panel className="p-8 text-center">
              <p className="text-[16px] font-bold text-ink">Сертификатов пока нет</p>
              <p className="mt-1 text-[14px] text-ink-muted">Сдай экзамен любой программы в «Учёбе» — сертификат сразу появится здесь и в твоём CV.</p>
              <ButtonLink to="/assessment" className="mt-4">
                Перейти к экзаменам
              </ButtonLink>
            </Panel>
          ) : (
            <div className="grid gap-5 md:grid-cols-2">
              {passedAttempts.map((a) => {
                const exam = examById[a.examId];
                const program = exam.programId ? programById[exam.programId] : undefined;
                const certObj = candidate.certificates.find((c) => c.attemptId === a.id);
                const isCopied = copiedId === a.id;
                return (
                  <Panel key={a.id} className="flex flex-col justify-between overflow-hidden">
                    <div className="hero-aurora border-b border-line p-5">
                      <div className="flex items-start justify-between gap-3">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1 text-[12px] font-bold text-brand-900 shadow-sm ring-1 ring-line">
                          <Award className="size-3.5 text-brass" aria-hidden />
                          Guestra Academy Certificate
                        </span>
                        <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[12.5px] font-bold text-emerald-700 tabular">
                          {Math.round(a.score ?? 0)} / 100
                        </span>
                      </div>
                      <h2 className="mt-4 text-[20px] font-bold leading-snug text-ink">{program?.title ?? exam.title}</h2>
                      <p className="mt-1 text-[13.5px] text-ink-muted">
                        Выдан {fmtDate(a.submittedAt, true)} · Экзамен {exam.id} · ID {certObj?.code}
                      </p>
                    </div>
                    <div className="flex flex-1 flex-col p-5">
                      <p className="text-[12.5px] font-bold uppercase tracking-[0.06em] text-ink-subtle">Подтверждённые навыки</p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {(certObj?.skillIds ?? []).map((sk) => (
                          <span key={sk} className="rounded-full bg-brand-50 px-2.5 py-1 text-[12.5px] font-semibold text-brand-900">
                            {skillById[sk]?.name ?? sk}
                          </span>
                        ))}
                      </div>
                      <div className="mt-auto flex flex-wrap gap-2 pt-5">
                        <ButtonLink to={`/skills/credential/${a.id}`} size="sm" icon={Printer}>
                          Открыть и печать
                        </ButtonLink>
                        <Button
                          variant="secondary"
                          size="sm"
                          icon={Share2}
                          onClick={() => {
                            navigator.clipboard?.writeText(`${window.location.origin}/skills/credential/${a.id}`).catch(() => {});
                            setCopiedId(a.id);
                            window.setTimeout(() => setCopiedId((x) => (x === a.id ? null : x)), 2000);
                          }}
                        >
                          {isCopied ? "Ссылка скопирована" : "Поделиться"}
                        </Button>
                      </div>
                    </div>
                  </Panel>
                );
              })}
            </div>
          )}
        </div>)}

        {sec === "visibility" && <TalentProfileTab />}
        {sec === "cv" && <ResumeView candidate={candidate} />}
        {sec === "edit" && <ProfileEditor />}

      {/* Skill evidence drawer */}
      <Drawer open={!!opened} onOpenChange={(o) => !o && setOpenSkill(null)} title="Доказательства навыка" side="right">
        {opened && (
          <div className="flex h-full flex-col">
            <div className="border-b border-line p-5">
              <p className="text-[12.5px] font-semibold text-brand-700">{skillById[opened.skillId].group}</p>
              <h2 className="mt-0.5 text-[20px] font-bold text-ink">{skillById[opened.skillId].name}</h2>
              <p className="mt-2 text-[14px] text-ink-muted">{skillById[opened.skillId].behavior}</p>
              <div className="mt-4 flex items-center justify-between">
                <SkillStatusLabel status={opened.status} />
                <span className="text-[13px] font-semibold text-ink-muted">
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
              <h3 className="text-[12.5px] font-bold uppercase tracking-[0.08em] text-ink-subtle">Доказательства · {evidence.length}</h3>
              {evidence.length === 0 ? (
                <p className="mt-3 text-[14px] text-ink-muted">Доказательств пока нет — пройди тренажёр или экзамен по этому навыку.</p>
              ) : (
                <ol className="mt-3 flex flex-col gap-2.5">
                  {evidence.map((e) => (
                    <li key={e.id}>
                      <Link to={e.to} className="block rounded-xl border border-line p-3.5 transition-colors hover:border-brand-900/40 hover:bg-brand-50/40">
                        <div className="flex items-start justify-between gap-3">
                          <span className="text-[14px] font-bold leading-snug text-ink">{e.title}</span>
                          <span className="shrink-0 text-[15px] font-bold text-brand-900 tabular">{e.score ?? "—"}</span>
                        </div>
                        <p className="mt-1 text-[12.5px] text-ink-muted">
                          <span className={cx("mr-1.5 rounded-full px-2 py-0.5 font-bold", e.tier === "T2" ? "bg-emerald-50 text-emerald-700" : "bg-info-soft text-info")}>
                            {e.tier}
                          </span>
                          {e.detail} · {fmtDate(e.at)}
                        </p>
                      </Link>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}

/** «Мой прогресс»: level, XP and the week streak, in one line. */
function ProgressDoor() {
  const snap = useSnapshot();
  const n = snap.streak.current;
  return <Door to="/progress" icon={Trophy} title="Мой прогресс" sub={`уровень ${levelOf(snap.xp.total).n} · серия ${n} ${plural(n, ["неделя", "недели", "недель"])}`} />;
}

function Door({ to, icon: Icon, title, sub }: { to: string; icon: AppIcon; title: string; sub: string }) {
  return (
    <li className="border-b border-line last:border-b-0">
      <Link to={to} className="group flex items-center gap-3.5 px-4 py-3.5 transition-colors hover:bg-surface-muted md:px-5">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-surface-muted text-ink transition-colors group-hover:bg-accent group-hover:text-accent-ink">
          <Icon className="size-5" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[15.5px] font-semibold text-ink">{title}</span>
          <span className="block truncate text-[13px] text-ink-subtle">{sub}</span>
        </span>
        <ChevronRight className="size-4 shrink-0 text-ink-subtle transition-transform group-hover:translate-x-0.5" aria-hidden />
      </Link>
    </li>
  );
}
