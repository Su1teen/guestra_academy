import { useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router";
import { ArrowLeft, Printer } from "lucide-react";
import { useApp } from "@/store/store";
import { DEMO_TODAY } from "@/data/org";
import { vacancies } from "@/data/hiring";
import { skillById } from "@/data/skills";
import { STAGE_LABEL, STAGE_ORDER, matchCandidate, nextStage } from "@/engine/hiring";
import { Button, ButtonLink, EmptyState, Panel, Pill } from "@/ui/primitives";
import { Modal } from "@/ui/dialog";
import { fmtDate } from "@/ui/format";
import { CompetencyHexagon } from "../skills/CompetencyHexagon";
import { AVAILABILITY_META, ResumeView } from "../skills/ProfileEditorAndCv";
import { EvidenceMark } from "../careers/CareersPage";
import { Notice, RoleGate } from "../business/shared";
import { useAllCandidates } from "./TalentPage";

export function TalentProfilePage() {
  return (
    <RoleGate allow={["manager"]} title="Кандидат">
      <Candidate />
    </RoleGate>
  );
}

function Candidate() {
  const { id = "" } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const candidates = useAllCandidates();
  const apps = useApp((s) => s.applications);
  const invite = useApp((s) => s.inviteToVacancy);
  const move = useApp((s) => s.moveApplication);
  const hire = useApp((s) => s.hireApplication);
  const [msg, setMsg] = useState<string | null>(null);
  const [hireOpen, setHireOpen] = useState(false);
  const [interviewOpen, setInterviewOpen] = useState(false);
  const [date, setDate] = useState("2026-12-14");
  const [format, setFormat] = useState<"online" | "onsite">("onsite");
  const [picked, setPicked] = useState<string[] | null>(null);

  const candidate = candidates.find((c) => c.id === id);
  if (!candidate)
    return <EmptyState title="Кандидат не найден" text="Профиль скрыт или ссылка устарела." action={<ButtonLink to="/talent">К найму</ButtonLink>} />;

  const vacId = params.get("vacancy") ?? apps.find((a) => a.candidateId === id)?.vacancyId ?? vacancies[0].id;
  const vac = vacancies.find((v) => v.id === vacId)!;
  const m = matchCandidate(vac, candidate);
  const app = apps.find((a) => a.candidateId === id && a.vacancyId === vac.id);
  const next = app ? nextStage(app.stage) : null;
  const av = AVAILABILITY_META[candidate.availability];
  const progIds = picked ?? m.programs.map((p) => p.id);
  const closed = app?.stage === "hired" || app?.stage === "rejected";

  const advance = () => {
    if (!app || !next) return;
    if (next === "interview") return setInterviewOpen(true);
    if (next === "hired") return setHireOpen(true);
    move(app.id, next, next === "training" ? { trainingProgramIds: progIds } : undefined);
    setMsg(`${candidate.name}: этап «${STAGE_LABEL[next]}».`);
  };

  return (
    <div className="animate-in">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link to={`/talent?vacancy=${vac.id}`} className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-ink-muted hover:text-ink">
          <ArrowLeft className="size-4" aria-hidden />
          {vac.title}
        </Link>
        <Button variant="secondary" icon={Printer} onClick={() => window.print()}>
          Печать резюме
        </Button>
      </div>
      {msg && <Notice onClose={() => setMsg(null)}>{msg}</Notice>}

      <div className="mb-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px] print:hidden">
        <Panel className="p-5 md:p-6" aria-labelledby="req-title">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="req-title" className="text-[18px] font-bold text-ink">
              Требования вакансии
            </h2>
            <span className="text-[13.5px] font-semibold text-ink tabular">
              Подтверждено {m.confirmed} из {m.total}
            </span>
          </div>
          <ul className="mt-3 grid gap-x-6 gap-y-2 sm:grid-cols-2">
            {m.rows.map((r) => (
              <li key={r.skillId} className="flex items-center justify-between gap-3 border-b border-line/70 py-1.5 text-[13.5px]">
                <span className="min-w-0 text-ink">{skillById[r.skillId].name}</span>
                <EvidenceMark level={r.level} />
              </li>
            ))}
          </ul>
          {m.gaps.length > 0 && m.programs.length > 0 && (
            <p className="mt-4 text-[13.5px] text-ink-muted">
              Подготовка до или после найма: {m.programs.map((p) => p.title).join(", ")}.
            </p>
          )}
        </Panel>

        <Panel className="flex flex-col p-5" aria-labelledby="stage-title">
          <h2 id="stage-title" className="text-[16px] font-bold text-ink">
            Отбор
          </h2>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Pill tone={av.tone}>{av.label}</Pill>
            {candidate.isCurrentLearner && <Pill tone="info">Сотрудник сети</Pill>}
          </div>
          {app ? (
            <>
              <ol className="mt-4 flex flex-wrap gap-x-2 gap-y-1 text-[12.5px]" aria-label="Этапы">
                {STAGE_ORDER.map((st) => {
                  const idx = STAGE_ORDER.indexOf(st);
                  const cur = STAGE_ORDER.indexOf(app.stage);
                  return (
                    <li key={st} aria-current={st === app.stage ? "step" : undefined} className={idx < cur ? "text-ink-subtle line-through" : st === app.stage ? "font-bold text-brand-900" : "text-ink-subtle"}>
                      {STAGE_LABEL[st]}
                      {st !== "hired" && <span aria-hidden className="ml-2 text-line-strong">›</span>}
                    </li>
                  );
                })}
              </ol>
              {app.stage === "rejected" && <p className="mt-3 text-[13.5px] font-semibold text-danger">Отказ</p>}
              {app.interview && (
                <p className="mt-3 text-[13.5px] text-ink-muted">
                  Интервью {app.interview.format === "online" ? "онлайн" : "в отеле"}, {fmtDate(app.interview.date, true)}
                </p>
              )}
              {app.trainingProgramIds?.length ? (
                <p className="mt-2 text-[13.5px] text-ink-muted">Подготовка: {app.trainingProgramIds.length} программы</p>
              ) : null}
              {!closed && (
                <div className="mt-auto flex flex-wrap gap-2 pt-5">
                  {next && <Button onClick={advance}>{next === "hired" ? "Оформить приём" : `На этап «${STAGE_LABEL[next]}»`}</Button>}
                  <Button
                    variant="ghost"
                    onClick={() => {
                      move(app.id, "rejected");
                      setMsg(`${candidate.name}: отказ по вакансии «${vac.title}».`);
                    }}
                  >
                    Отказать
                  </Button>
                </div>
              )}
              {app.stage === "hired" && app.hiredPersonId && (
                <ButtonLink to={`/business/people/${app.hiredPersonId}`} variant="secondary" className="mt-4 self-start">
                  Карточка сотрудника
                </ButtonLink>
              )}
            </>
          ) : (
            <div className="mt-4">
              <p className="text-[13.5px] text-ink-muted">Кандидат не участвует в отборе по этой вакансии.</p>
              <Button className="mt-3" onClick={() => { invite(vac.id, candidate.id); setMsg(`${candidate.name} приглашён(а) в отбор.`); }}>
                Пригласить в отбор
              </Button>
            </div>
          )}
        </Panel>
      </div>

      <div className="mb-8 print:hidden">
        <CompetencyHexagon axes={candidate.axes} title="Профиль компетенций" subtitle="Экзамены и практика на платформе; «нет данных» — направление не оценивалось" />
      </div>

      <ResumeView candidate={candidate} showPrint={false} />

      <Modal
        open={interviewOpen}
        onOpenChange={setInterviewOpen}
        title={`Интервью · ${candidate.name}`}
        footer={
          <>
            <Button variant="secondary" onClick={() => setInterviewOpen(false)}>
              Отмена
            </Button>
            <Button
              onClick={() => {
                if (app) move(app.id, "interview", { interview: { format, date } });
                setInterviewOpen(false);
                setMsg(`Интервью назначено на ${fmtDate(date, true)}.`);
              }}
            >
              Назначить
            </Button>
          </>
        }
      >
        <div className="grid gap-3 text-[14px] sm:grid-cols-2">
          <label className="flex flex-col gap-1.5">
            <span className="font-semibold">Формат</span>
            <select value={format} onChange={(e) => setFormat(e.target.value as "online" | "onsite")} className="h-10 rounded-[11px] border border-line-strong bg-surface px-3">
              <option value="onsite">В отеле</option>
              <option value="online">Онлайн</option>
            </select>
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="font-semibold">Дата</span>
            <input type="date" min={DEMO_TODAY} value={date} onChange={(e) => setDate(e.target.value)} className="h-10 rounded-[11px] border border-line-strong bg-surface px-3" />
          </label>
        </div>
      </Modal>

      <Modal
        open={hireOpen}
        onOpenChange={setHireOpen}
        title={`Приём · ${candidate.name}`}
        description={
          candidate.isCurrentLearner
            ? `Сотрудник переходит на роль «${m.role.title}». Подтверждённые навыки засчитываются.`
            : `Будет создан сотрудник на адаптации: ${m.role.title}, ${vac.title}.`
        }
        footer={
          <>
            <Button variant="secondary" onClick={() => setHireOpen(false)}>
              Отмена
            </Button>
            <Button
              onClick={() => {
                if (!app) return;
                const pid = hire(app.id, progIds);
                setHireOpen(false);
                if (pid) navigate(`/business/people/${pid}`);
              }}
            >
              Принять на работу
            </Button>
          </>
        }
      >
        {m.programs.length === 0 ? (
          <p className="text-[14px] text-ink-muted">Все требования роли подтверждены — обучение не требуется.</p>
        ) : (
          <fieldset className="flex flex-col gap-2 text-[14px]">
            <legend className="mb-1 font-semibold">Программы адаптации по пробелам (срок — 2 недели)</legend>
            {m.programs.map((p) => (
              <label key={p.id} className="flex items-start gap-2.5">
                <input
                  type="checkbox"
                  className="mt-0.5 size-4 accent-[var(--color-brand-900)]"
                  checked={progIds.includes(p.id)}
                  onChange={() => setPicked(progIds.includes(p.id) ? progIds.filter((x) => x !== p.id) : [...progIds, p.id])}
                />
                <span>
                  <span className="font-semibold">{p.title}</span>
                  <span className="block text-[12.5px] text-ink-muted">
                    закрывает: {p.skillIds.filter((k) => m.gaps.some((g) => g.skillId === k)).map((k) => skillById[k].name.toLowerCase()).join(", ")}
                  </span>
                </span>
              </label>
            ))}
          </fieldset>
        )}
      </Modal>
    </div>
  );
}
