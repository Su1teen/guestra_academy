import { useState } from "react";
import { Link, useSearchParams } from "react-router";
import * as Tabs from "@radix-ui/react-tabs";
import {
  Award,
  BookOpen,
  Briefcase,
  CheckCircle2,
  ChevronRight,
  ExternalLink,
  FileText,
  Gamepad2,
  MapPin,
  PenLine,
  Printer,
  Share2,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { useApp } from "@/store/store";
import { LEARNER_ID, people, sites } from "@/data/org";
import { skillById } from "@/data/skills";
import { examById } from "@/data/exams";
import { finishedRuns, programById, roleCoverage, simulationById, skillStates } from "@/engine/derive";
import { competencyHexagon, learnerAsTalentCandidate, ratingSummary } from "@/engine/rating";
import type { SkillState } from "@/domain/types";
import { Button, ButtonLink, Panel, Pill, SkillStatusLabel, cx } from "@/ui/primitives";
import { Drawer } from "@/ui/dialog";
import { fmtDate } from "@/ui/format";
import { CareerPath } from "./SkillsExtras";
import { CompetencyHexagon } from "./CompetencyHexagon";
import { RatingHistoryCard } from "./RatingHistoryCard";
import { AVAILABILITY_META, ProfileEditor, ResumeView } from "./ProfileEditorAndCv";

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
            <span className="block text-[22px] font-extrabold leading-none text-ink tabular">{st.score}</span>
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

export function SkillsPage() {
  const s = useApp();
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") ?? "overview";
  const me = people.find((p) => p.id === LEARNER_ID)!;
  const site = sites.find((x) => x.id === me.siteId)!;
  const cov = roleCoverage(s, LEARNER_ID);
  const states = skillStates(s, LEARNER_ID);
  const { axes, planText } = competencyHexagon(s, LEARNER_ID);
  const rating = ratingSummary(s, LEARNER_ID);
  const candidate = learnerAsTalentCandidate(s);
  const av = AVAILABILITY_META[s.profile.availability];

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

  const setTab = (v: string) => setParams(v === "overview" ? {} : { tab: v }, { replace: true });
  const tabCls =
    "relative inline-flex h-11 shrink-0 items-center gap-2 px-1 text-[14.5px] font-semibold text-ink-muted transition-colors hover:text-ink data-[state=active]:text-brand-900 after:absolute after:inset-x-0 after:-bottom-px after:h-[2.5px] after:rounded-full data-[state=active]:after:bg-brand-900";

  return (
    <div className="animate-in">
      {/* Coursera-style Profile Hero */}
      <section className="hero-aurora overflow-hidden rounded-[22px] border border-line p-6 shadow-card md:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="relative shrink-0 self-start">
              <span className="grid size-20 place-items-center rounded-3xl bg-gradient-to-br from-brand-900 to-emerald-500 text-[24px] font-extrabold text-white shadow-[0_10px_24px_-8px_rgb(0_86_210_/_0.45)]">
                {candidate.initials}
              </span>
              {s.profile.availability !== "not_looking" && (
                <span
                  title={av.label}
                  className="absolute -bottom-1 -right-1 grid size-6 place-items-center rounded-full border-2 border-surface bg-emerald-500 text-white"
                >
                  <Sparkles className="size-3" aria-hidden />
                </span>
              )}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-[26px] font-extrabold leading-tight tracking-tight text-ink md:text-[32px]">{s.profile.fullName}</h1>
                <Pill tone={av.tone}>{av.label}</Pill>
                {s.profile.visibleInTalent && (
                  <Link
                    to="/talent/cand-learner"
                    className="inline-flex items-center gap-1 rounded-full bg-surface px-2.5 py-0.5 text-[12px] font-semibold text-brand-900 shadow-sm ring-1 ring-line transition-colors hover:bg-brand-50"
                  >
                    Виден в «Талантах»
                    <ExternalLink className="size-3" aria-hidden />
                  </Link>
                )}
              </div>
              <p className="mt-1 text-[15px] font-semibold text-ink-muted">{s.profile.headline}</p>
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-ink-subtle">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="size-3.5" aria-hidden />
                  {s.profile.city} · {site.name}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Briefcase className="size-3.5" aria-hidden />
                  Опыт {s.profile.yearsExperience} г. · {s.profile.expectedSalary}
                </span>
                <span>В компании с {fmtDate(me.joinedAt, true)}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button variant="secondary" icon={PenLine} onClick={() => setTab("edit")}>
              Редактировать профиль
            </Button>
            <Button icon={FileText} onClick={() => setTab("cv")}>
              Моё CV
            </Button>
            <Link
              to="/skills/public"
              className="inline-flex h-10 items-center gap-1.5 rounded-[11px] px-3 text-[13.5px] font-semibold text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink"
            >
              Публичный вид
              <ExternalLink className="size-3.5" aria-hidden />
            </Link>
          </div>
        </div>

        {/* Embedded Student Stats Strip (moved directly into Profile) */}
        <div className="mt-6 grid grid-cols-2 gap-3 border-t border-line/80 pt-6 lg:grid-cols-5">
          <div className="rounded-2xl border border-emerald-100 bg-surface p-3.5 shadow-sm">
            <div className="flex items-center justify-between text-[12px] font-semibold text-emerald-700">
              <span>Рейтинг Guestra</span>
              <TrendingUp className="size-4" aria-hidden />
            </div>
            <p className="mt-1.5 text-[24px] font-extrabold leading-none text-ink tabular">
              {rating.score}
              <span className="ml-1 text-[12.5px] font-semibold text-ink-subtle">/1000</span>
            </p>
            <p className="mt-1 text-[12px] font-semibold text-emerald-600">{rating.level}</p>
          </div>

          <div className="rounded-2xl border border-line bg-surface p-3.5 shadow-sm">
            <div className="flex items-center justify-between text-[12px] font-semibold text-ink-muted">
              <span>Покрытие роли</span>
              <CheckCircle2 className="size-4 text-brand-900" aria-hidden />
            </div>
            <p className="mt-1.5 text-[24px] font-extrabold leading-none text-ink tabular">
              {Math.round((cov.confirmed / Math.max(1, cov.total)) * 100)}%
            </p>
            <p className="mt-1 text-[12px] text-ink-subtle">
              {cov.confirmed} из {cov.total} навыков
            </p>
          </div>

          <div className="rounded-2xl border border-line bg-surface p-3.5 shadow-sm">
            <div className="flex items-center justify-between text-[12px] font-semibold text-ink-muted">
              <span>Уроки пройдены</span>
              <BookOpen className="size-4 text-brand-700" aria-hidden />
            </div>
            <p className="mt-1.5 text-[24px] font-extrabold leading-none text-ink tabular">{candidate.stats.lessons}</p>
            <p className="mt-1 text-[12px] text-ink-subtle">из {s.lessons.filter((l) => l.status === "published").length} в каталоге</p>
          </div>

          <div className="rounded-2xl border border-line bg-surface p-3.5 shadow-sm">
            <div className="flex items-center justify-between text-[12px] font-semibold text-ink-muted">
              <span>Симуляции</span>
              <Gamepad2 className="size-4 text-info" aria-hidden />
            </div>
            <p className="mt-1.5 text-[24px] font-extrabold leading-none text-ink tabular">{candidate.stats.simulations}</p>
            <p className="mt-1 text-[12px] text-ink-subtle">практических сессий</p>
          </div>

          <div className="col-span-2 rounded-2xl border border-line bg-surface p-3.5 shadow-sm lg:col-span-1">
            <div className="flex items-center justify-between text-[12px] font-semibold text-ink-muted">
              <span>Сертификаты</span>
              <Award className="size-4 text-brass" aria-hidden />
            </div>
            <p className="mt-1.5 text-[24px] font-extrabold leading-none text-ink tabular">{passedAttempts.length}</p>
            <p className="mt-1 text-[12px] text-ink-subtle">подтверждённых экзаменов</p>
          </div>
        </div>
      </section>

      {/* Profile Navigation Tabs */}
      <Tabs.Root value={tab} onValueChange={setTab} className="mt-6">
        <Tabs.List aria-label="Разделы профиля" className="mb-6 flex gap-6 overflow-x-auto border-b border-line">
          <Tabs.Trigger value="overview" className={tabCls}>
            Обзор и статистика
          </Tabs.Trigger>
          <Tabs.Trigger value="certificates" className={tabCls}>
            Сертификаты ({passedAttempts.length})
          </Tabs.Trigger>
          <Tabs.Trigger value="cv" className={tabCls}>
            Моё CV (Резюме)
          </Tabs.Trigger>
          <Tabs.Trigger value="edit" className={tabCls}>
            Личные и профданные
          </Tabs.Trigger>
        </Tabs.List>

        {/* TAB 1: OVERVIEW — Hexagon + Rating History + Certificates + Skills */}
        <Tabs.Content value="overview" className="flex flex-col gap-7">
          <div className="grid gap-6 xl:grid-cols-2">
            <CompetencyHexagon
              axes={axes}
              title="Профиль компетенций сотрудника"
              subtitle="Сравнение ваших результатов с целевым стандартом роли"
              planText={planText}
            />
            <RatingHistoryCard rating={rating} />
          </div>

          {/* Certificates strip (Coursera Accomplishments) */}
          <section aria-labelledby="certs-strip">
            <div className="mb-3.5 flex items-baseline justify-between gap-4">
              <h2 id="certs-strip" className="text-[19px] font-bold tracking-tight text-ink">
                Сертификаты и достижения
              </h2>
              <button onClick={() => setTab("certificates")} className="text-[13.5px] font-semibold text-brand-700 hover:text-brand-900">
                Все сертификаты →
              </button>
            </div>
            {passedAttempts.length === 0 ? (
              <Panel className="p-6 text-center text-[14px] text-ink-muted">
                Пройдите итоговый экзамен программы, чтобы получить первый сертификат в профиль и CV.
              </Panel>
            ) : (
              <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {passedAttempts.map((a) => {
                  const exam = examById[a.examId];
                  const program = exam.programId ? programById[exam.programId] : undefined;
                  return (
                    <li key={a.id}>
                      <Link
                        to={`/skills/credential/${a.id}`}
                        className="card-interactive group flex h-full flex-col justify-between p-5"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-3">
                            <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-brass-soft to-brand-50 text-brass-ink">
                              <Award className="size-5" aria-hidden />
                            </span>
                            <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[12px] font-bold text-emerald-700 tabular">
                              {Math.round(a.score ?? 0)} / 100
                            </span>
                          </div>
                          <h3 className="mt-3.5 text-[16px] font-bold leading-snug text-ink group-hover:text-brand-900">
                            {program?.title ?? exam.title}
                          </h3>
                          <p className="mt-1 text-[13px] text-ink-muted">
                            Guestra Academy · {fmtDate(a.submittedAt, true)}
                          </p>
                        </div>
                        <div className="mt-4 flex items-center justify-between border-t border-line pt-3 text-[12.5px] font-semibold text-brand-700">
                          <span>Открыть сертификат</span>
                          <ChevronRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* Role coverage + detailed skills + career ladder */}
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_330px]">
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
                    <span className="text-[28px] font-extrabold leading-none text-brand-900 tabular">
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
                            ? "bg-emerald-500"
                            : r.status === "developing" || r.status === "recheck"
                              ? "bg-brass"
                              : r.status === "pending"
                                ? "bg-warning/50"
                                : r.status === "practice"
                                  ? "bg-brand-100"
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

            <aside className="flex flex-col gap-6">
              <CareerPath />
            </aside>
          </div>
        </Tabs.Content>

        {/* TAB 2: CERTIFICATES */}
        <Tabs.Content value="certificates">
          {passedAttempts.length === 0 ? (
            <Panel className="p-8 text-center">
              <p className="text-[16px] font-bold text-ink">Сертификатов пока нет</p>
              <p className="mt-1 text-[14px] text-ink-muted">Сдайте экзамен любой программы в разделе Assessment — сертификат сразу появится здесь и в вашем CV.</p>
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
                        <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[12.5px] font-extrabold text-emerald-700 tabular">
                          {Math.round(a.score ?? 0)} / 100
                        </span>
                      </div>
                      <h2 className="mt-4 text-[20px] font-extrabold leading-snug text-ink">{program?.title ?? exam.title}</h2>
                      <p className="mt-1 text-[13.5px] text-ink-muted">
                        Выдан {fmtDate(a.submittedAt, true)} · Экзамен {exam.id} · ID {certObj?.code}
                      </p>
                    </div>
                    <div className="flex flex-1 flex-col p-5">
                      <p className="text-[12.5px] font-bold uppercase tracking-[0.06em] text-ink-subtle">Подтверждённые навыки</p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {(certObj?.skills ?? []).map((sk) => (
                          <span key={sk} className="rounded-full bg-brand-50 px-2.5 py-1 text-[12.5px] font-semibold text-brand-900">
                            {sk}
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
        </Tabs.Content>

        {/* TAB 3: LIVE CV */}
        <Tabs.Content value="cv">
          <ResumeView candidate={candidate} />
        </Tabs.Content>

        {/* TAB 4: PROFILE EDITOR */}
        <Tabs.Content value="edit">
          <ProfileEditor />
        </Tabs.Content>
      </Tabs.Root>

      {/* Skill evidence drawer */}
      <Drawer open={!!opened} onOpenChange={(o) => !o && setOpenSkill(null)} title="Доказательства навыка" side="right">
        {opened && (
          <div className="flex h-full flex-col">
            <div className="border-b border-line p-5">
              <p className="text-[12.5px] font-semibold text-brand-700">{skillById[opened.skillId].group}</p>
              <h2 className="mt-0.5 text-[20px] font-extrabold text-ink">{skillById[opened.skillId].name}</h2>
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
                <p className="mt-3 text-[14px] text-ink-muted">Доказательств пока нет — пройдите тренажёр или экзамен по этому навыку.</p>
              ) : (
                <ol className="mt-3 flex flex-col gap-2.5">
                  {evidence.map((e) => (
                    <li key={e.id}>
                      <Link to={e.to} className="block rounded-xl border border-line p-3.5 transition-colors hover:border-brand-900/40 hover:bg-brand-50/40">
                        <div className="flex items-start justify-between gap-3">
                          <span className="text-[14px] font-bold leading-snug text-ink">{e.title}</span>
                          <span className="shrink-0 text-[15px] font-extrabold text-brand-900 tabular">{e.score ?? "—"}</span>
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
