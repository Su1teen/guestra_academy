import { useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router";
import {
  ArrowLeft,
  BadgeCheck,
  EyeOff,
  Heart,
  MessageCircle,
} from "lucide-react";
import { useApp } from "@/store/store";
import { DEMO_TODAY } from "@/data/org";
import { skillById } from "@/data/skills";
import { STAGE_LABEL, STAGE_ORDER, nextStage } from "@/engine/hiring";
import { PERK_LABEL, candidateCard, visibleToEmployer } from "@/engine/talent";
import { Button, ButtonLink, EmptyState, Panel } from "@/ui/primitives";
import { Modal } from "@/ui/dialog";
import { fmtDate } from "@/ui/format";
import { EvidenceMark } from "../careers/CareersPage";
import { Notice, RoleGate } from "../business/shared";
import { MatchDialog, PersonMark, StateTag, useCandidates } from "./ui";

export function TalentProfilePage() {
  return (
    <RoleGate allow={["manager"]} title="Кандидат">
      <Candidate />
    </RoleGate>
  );
}

/** A candidate as Guestra Hospitality sees them: only what the person allowed, plus evidence against the vacancy. */
function Candidate() {
  const { id = "" } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const s = useApp();
  const candidates = useCandidates();
  const act = useApp((x) => x.talentAct);
  const move = useApp((x) => x.moveApplication);
  const hire = useApp((x) => x.hireApplication);
  const [msg, setMsg] = useState<string | null>(null);
  const [match, setMatch] = useState<string | null>(null);
  const [hireOpen, setHireOpen] = useState(false);
  const [interviewOpen, setInterviewOpen] = useState(false);
  const [date, setDate] = useState("2026-12-14");
  const [format, setFormat] = useState<"online" | "onsite">("onsite");
  const [picked, setPicked] = useState<string[] | null>(null);

  const candidate = candidates.find((c) => c.id === id);
  const own = s.vacancies.filter((v) => v.employerId === "emp-gh");
  const vac =
    own.find((v) => v.id === params.get("vacancy")) ??
    own.find((v) =>
      s.applications.some((a) => a.vacancyId === v.id && a.candidateId === id),
    ) ??
    own[0];
  const app = s.applications.find(
    (a) => a.candidateId === id && a.vacancyId === vac.id,
  );
  if (!candidate || (!app && !visibleToEmployer(candidate, vac.employerId)))
    return (
      <EmptyState
        icon={EyeOff}
        title="Профиль недоступен"
        text="Кандидат скрыл профиль или не участвует в подборе."
        action={<ButtonLink to="/talent">К подбору</ButtonLink>}
      />
    );

  const card = candidateCard(vac, candidate, s.applications);
  const { view, req: m, state } = card;
  const display = view.anonymous ? `Специалист «${view.name}»` : view.name;
  const next = app ? nextStage(app.stage) : null;
  const progIds = picked ?? m.programs.map((p) => p.id);
  const closed = app?.stage === "hired" || app?.stage === "rejected";

  const interest = () => {
    const r = act("employer", vac.id, candidate.id, "interested");
    if (r.matched) setMatch(r.appId);
    else
      setMsg(
        `Интерес отправлен. ${display} увидит предложение по вакансии «${vac.title}».`,
      );
  };

  const advance = () => {
    if (!app || !next) return;
    if (next === "interview") return setInterviewOpen(true);
    if (next === "hired") return setHireOpen(true);
    move(
      app.id,
      next,
      next === "training" ? { trainingProgramIds: progIds } : undefined,
    );
    setMsg(`${display}: этап «${STAGE_LABEL[next]}».`);
  };

  return (
    <div className="animate-in">
      <Link
        to={`/talent?vacancy=${vac.id}`}
        className="mb-5 inline-flex items-center gap-1.5 text-[14px] font-semibold text-ink-muted hover:text-ink"
      >
        <ArrowLeft className="size-4" aria-hidden />
        {vac.title}
      </Link>
      {msg && <Notice onClose={() => setMsg(null)}>{msg}</Notice>}

      <section className="mb-7 flex flex-col gap-5 rounded-[22px] border border-line bg-surface p-5 shadow-card md:flex-row md:items-center md:justify-between md:p-7">
        <div className="flex items-center gap-4">
          <PersonMark
            mark={view.mark}
            anonymous={view.anonymous}
            className="size-16 text-[22px]"
          />
          <div className="min-w-0">
            <h1 className="text-[24px] font-extrabold tracking-tight text-ink md:text-[30px]">
              {display}
            </h1>
            <p className="text-[14.5px] text-ink-muted">
              {view.headline} · {view.city}
              {candidate.relocationReady ? ", готов к переезду" : ""}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <StateTag state={state} side="employer" />
              {view.anonymous && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-brass-soft px-2.5 py-0.5 text-[12px] font-bold text-brass-ink">
                  <EyeOff className="size-3.5" aria-hidden />
                  Имя, места работы и контакты скрыты до решения кандидата
                </span>
              )}
              {candidate.isCurrentLearner && !view.anonymous && (
                <span className="rounded-full bg-info-soft px-2.5 py-0.5 text-[12px] font-bold text-info">
                  Сотрудник сети
                </span>
              )}
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {state === "match" && app ? (
            <ButtonLink to={`/talent/chat/${app.id}`} icon={MessageCircle}>
              Чат
            </ButtonLink>
          ) : state === "none" || state === "saved" || state === "skipped" ? (
            <>
              <Button icon={Heart} onClick={interest}>
                Проявить интерес
              </Button>
              {state !== "saved" && (
                <Button
                  variant="secondary"
                  onClick={() => act("employer", vac.id, candidate.id, "saved")}
                >
                  В подборку
                </Button>
              )}
            </>
          ) : state === "incoming" ? (
            <>
              <Button icon={Heart} onClick={interest}>
                Ответить интересом
              </Button>
              <Button
                variant="ghost"
                onClick={() =>
                  act("employer", vac.id, candidate.id, "declined")
                }
              >
                Не подходит
              </Button>
            </>
          ) : null}
        </div>
      </section>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex flex-col gap-6">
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
                <li
                  key={r.skillId}
                  className="flex items-center justify-between gap-3 border-b border-line/70 py-1.5 text-[13.5px]"
                >
                  <span className="min-w-0 text-ink">
                    {skillById[r.skillId].name}
                  </span>
                  <EvidenceMark level={r.level} />
                </li>
              ))}
            </ul>
            {m.gaps.length > 0 && m.programs.length > 0 && (
              <p className="mt-4 text-[13.5px] text-ink-muted">
                Можно предложить подготовку:{" "}
                {m.programs.map((p) => p.title).join(", ")}.
              </p>
            )}
          </Panel>

          <Panel className="p-5 md:p-6" aria-labelledby="exp-title">
            <h2 id="exp-title" className="text-[18px] font-bold text-ink">
              Опыт и образование
            </h2>
            {view.experience.length === 0 ? (
              <p className="mt-2 text-[14px] text-ink-muted">
                Опыта работы пока нет — это нормально для студента или
                начинающего специалиста.
              </p>
            ) : (
              <ol className="mt-3 flex flex-col gap-4">
                {view.experience.map((x, i) => (
                  <li key={i} className="border-l-2 border-line pl-4">
                    <p className="font-bold text-ink">{x.title}</p>
                    <p className="text-[13.5px] text-ink-muted">
                      {x.where}
                      {x.when ? ` · ${x.when}` : ""}
                    </p>
                    {x.text && (
                      <p className="mt-1 text-[14px] text-ink">{x.text}</p>
                    )}
                  </li>
                ))}
              </ol>
            )}
            <ul className="mt-4 flex flex-col gap-1 border-t border-line pt-4 text-[14px]">
              {view.education.map((x, i) => (
                <li key={i}>
                  <span className="font-semibold text-ink">{x.title}</span>
                  {x.detail && (
                    <span className="text-ink-muted"> · {x.detail}</span>
                  )}
                </li>
              ))}
            </ul>
          </Panel>

          <Panel className="p-5 md:p-6" aria-labelledby="end-title">
            <h2 id="end-title" className="text-[18px] font-bold text-ink">
              Рекомендации и подтверждения
            </h2>
            {view.endorsements.length === 0 ? (
              <p className="mt-2 text-[14px] text-ink-muted">
                Пока нет. Отсутствие рекомендаций не говорит о качестве работы.
              </p>
            ) : (
              <ul className="mt-3 flex flex-col gap-3">
                {view.endorsements.map((e, i) => (
                  <li key={i} className="rounded-[14px] bg-surface-sunken p-4">
                    <p className="flex flex-wrap items-center gap-2 text-[12.5px] font-semibold text-ink-subtle">
                      {e.kind} · {e.source}
                      {e.verified && (
                        <span className="inline-flex items-center gap-1 text-emerald-700">
                          <BadgeCheck className="size-3.5" aria-hidden />
                          автор подтверждён организацией
                        </span>
                      )}
                    </p>
                    {e.text ? (
                      <>
                        <p className="mt-1.5 text-[14.5px] text-ink">
                          «{e.text}»
                        </p>
                        <p className="mt-1 text-[12.5px] text-ink-muted">
                          {e.author}
                        </p>
                      </>
                    ) : (
                      <p className="mt-1.5 text-[13.5px] text-ink-muted">
                        Текст и автор откроются, если кандидат раскроет профиль.
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>

        <aside className="flex flex-col gap-6">
          <Panel className="p-5" aria-labelledby="exp-c">
            <h2 id="exp-c" className="text-[16px] font-bold text-ink">
              Ожидания
            </h2>
            <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-[13.5px]">
              <dt className="text-ink-subtle">Оплата</dt>
              <dd className="font-semibold text-ink tabular">
                от {Math.round(candidate.talent.salaryMin / 1000)} тыс. ₸
                {candidate.talent.salaryFlexible ? ", обсуждаемо" : ""}
              </dd>
              <dt className="text-ink-subtle">График</dt>
              <dd className="text-ink">
                {candidate.talent.schedules.join(", ")}
              </dd>
              <dt className="text-ink-subtle">Выход</dt>
              <dd className="text-ink">{candidate.talent.startWhen}</dd>
              <dt className="text-ink-subtle">Важно</dt>
              <dd className="text-ink">
                {candidate.talent.mustHave
                  .map((p) => PERK_LABEL[p])
                  .join(", ") || "—"}
              </dd>
              <dt className="text-ink-subtle">Среда</dt>
              <dd className="text-ink">
                {candidate.talent.workStyle.join(", ") || "—"}
              </dd>
              <dt className="text-ink-subtle">Системы</dt>
              <dd className="text-ink">
                {candidate.talent.tools.join(", ") || "—"}
              </dd>
            </dl>
            {card.cond.misses.length > 0 && (
              <p className="mt-3 text-[13px] text-brass-ink">
                Не совпадает с вакансией:{" "}
                {card.cond.misses.map((x) => x.label.toLowerCase()).join("; ")}
              </p>
            )}
          </Panel>

          <Panel className="p-5">
            <h2 className="text-[16px] font-bold text-ink">
              Сертификаты · {view.certificates.length}
            </h2>
            <ul className="mt-2 flex flex-col gap-1.5 text-[13.5px]">
              {view.certificates.map((c, i) => (
                <li key={i}>
                  <span className="font-semibold text-ink">{c.title}</span>
                  <span className="text-ink-muted">
                    {" "}
                    · {c.issuer}
                    {c.code ? ` · ${c.code}` : ""}
                  </span>
                </li>
              ))}
            </ul>
            {view.contacts && (
              <div className="mt-4 border-t border-line pt-4 text-[13.5px]">
                <p className="font-semibold text-ink">Контакты</p>
                <p className="text-ink-muted">
                  {[
                    view.contacts.phone,
                    view.contacts.email,
                    view.contacts.telegram,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
            )}
          </Panel>

          {app && state === "match" && (
            <Panel className="flex flex-col p-5" aria-labelledby="stage-title">
              <h2 id="stage-title" className="text-[16px] font-bold text-ink">
                Отбор
              </h2>
              <p className="mt-1 text-[13px] text-ink-muted">
                Отмечайте этапы, только если они действительно состоялись.
              </p>
              <ol
                className="mt-3 flex flex-wrap gap-x-2 gap-y-1 text-[12.5px]"
                aria-label="Этапы"
              >
                {STAGE_ORDER.map((st) => {
                  const idx = STAGE_ORDER.indexOf(st);
                  const cur = STAGE_ORDER.indexOf(app.stage);
                  return (
                    <li
                      key={st}
                      aria-current={st === app.stage ? "step" : undefined}
                      className={
                        idx < cur
                          ? "text-ink-subtle line-through"
                          : st === app.stage
                            ? "font-bold text-brand-900"
                            : "text-ink-subtle"
                      }
                    >
                      {STAGE_LABEL[st]}
                      {st !== "hired" && (
                        <span aria-hidden className="ml-2 text-line-strong">
                          ›
                        </span>
                      )}
                    </li>
                  );
                })}
              </ol>
              {app.stage === "rejected" && (
                <p className="mt-3 text-[13.5px] font-semibold text-danger">
                  Отказ
                </p>
              )}
              {app.interview && (
                <p className="mt-3 text-[13.5px] text-ink-muted">
                  Интервью{" "}
                  {app.interview.format === "online" ? "онлайн" : "в отеле"},{" "}
                  {fmtDate(app.interview.date, true)}
                </p>
              )}
              {!closed && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {next && (
                    <Button
                      onClick={advance}
                      disabled={next === "hired" && view.anonymous}
                    >
                      {next === "hired"
                        ? "Оформить приём"
                        : `Этап «${STAGE_LABEL[next]}»`}
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    onClick={() => {
                      move(app.id, "rejected");
                      setMsg(`${display}: отказ по вакансии «${vac.title}».`);
                    }}
                  >
                    Отказать
                  </Button>
                </div>
              )}
              {next === "hired" && view.anonymous && (
                <p className="mt-2 text-[12.5px] text-ink-subtle">
                  Оформить приём можно после того, как кандидат откроет профиль.
                </p>
              )}
              {app.stage === "hired" && app.hiredPersonId && (
                <ButtonLink
                  to={`/business/people/${app.hiredPersonId}`}
                  variant="secondary"
                  className="mt-4 self-start"
                >
                  Карточка сотрудника
                </ButtonLink>
              )}
            </Panel>
          )}
        </aside>
      </div>

      {match && (
        <MatchDialog
          open
          onOpenChange={(o) => !o && setMatch(null)}
          appId={match}
          title={`${display} и Guestra Hospitality`}
          subtitle={vac.title}
          anonymous={view.anonymous}
        />
      )}

      <Modal
        open={interviewOpen}
        onOpenChange={setInterviewOpen}
        title={`Интервью · ${display}`}
        description="Фиксирует договорённость, которая уже есть в чате. Приглашение кандидату не отправляется."
        footer={
          <>
            <Button variant="secondary" onClick={() => setInterviewOpen(false)}>
              Отмена
            </Button>
            <Button
              onClick={() => {
                if (app)
                  move(app.id, "interview", { interview: { format, date } });
                setInterviewOpen(false);
                setMsg(`Интервью отмечено: ${fmtDate(date, true)}.`);
              }}
            >
              Отметить
            </Button>
          </>
        }
      >
        <div className="grid gap-3 text-[14px] sm:grid-cols-2">
          <label className="flex flex-col gap-1.5">
            <span className="font-semibold">Формат</span>
            <select
              value={format}
              onChange={(e) => setFormat(e.target.value as "online" | "onsite")}
              className="h-10 rounded-[11px] border border-line-strong bg-surface px-3"
            >
              <option value="onsite">В отеле</option>
              <option value="online">Онлайн</option>
            </select>
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="font-semibold">Дата</span>
            <input
              type="date"
              min={DEMO_TODAY}
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="h-10 rounded-[11px] border border-line-strong bg-surface px-3"
            />
          </label>
        </div>
      </Modal>

      <Modal
        open={hireOpen}
        onOpenChange={setHireOpen}
        title={`Приём · ${display}`}
        description={
          candidate.isCurrentLearner
            ? `Сотрудник переходит на роль «${m.role.title}». Подтверждённые навыки засчитываются.`
            : `Будет создан сотрудник на адаптации: ${m.role.title}, ${vac.place}. Общие подтверждённые навыки заново не оцениваются.`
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
          <p className="text-[14px] text-ink-muted">
            Все требования роли подтверждены — обучение не требуется.
          </p>
        ) : (
          <fieldset className="flex flex-col gap-2 text-[14px]">
            <legend className="mb-1 font-semibold">
              Программы адаптации по пробелам (срок — 2 недели)
            </legend>
            {m.programs.map((p) => (
              <label key={p.id} className="flex items-start gap-2.5">
                <input
                  type="checkbox"
                  className="mt-0.5 size-4 accent-[var(--color-brand-900)]"
                  checked={progIds.includes(p.id)}
                  onChange={() =>
                    setPicked(
                      progIds.includes(p.id)
                        ? progIds.filter((x) => x !== p.id)
                        : [...progIds, p.id],
                    )
                  }
                />
                <span>
                  <span className="font-semibold">{p.title}</span>
                  <span className="block text-[12.5px] text-ink-muted">
                    закрывает:{" "}
                    {p.skillIds
                      .filter((k) => m.gaps.some((g) => g.skillId === k))
                      .map((k) => skillById[k].name.toLowerCase())
                      .join(", ")}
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
