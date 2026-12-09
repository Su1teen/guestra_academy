import { useState } from "react";
import { Link, useParams } from "react-router";
import { ArrowLeft, EyeOff, Printer, ShieldCheck } from "lucide-react";
import { useApp } from "@/store/store";
import { LEARNER_ID, organization, people, sites } from "@/data/org";
import { examById } from "@/data/exams";
import { skillById } from "@/data/skills";
import { programById, roleCoverage, skillStates } from "@/engine/derive";
import { formatScore } from "@/engine/rubric";
import { Button, ButtonLink, DemoNote, EmptyState, cx } from "@/ui/primitives";
import { fmtDate } from "@/ui/format";

/** Deterministic, non-guessable-looking sample ID derived from the attempt id (local demo only). */
function sampleId(attemptId: string) {
  let h = 2166136261;
  for (const c of attemptId) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  return `GA-DEMO-${h.toString(36).toUpperCase().padStart(7, "0").slice(0, 7)}`;
}

function addMonths(iso: string, months: number) {
  const d = new Date(iso);
  d.setMonth(d.getMonth() + months);
  return d.toISOString();
}

export function CredentialPage() {
  const { id = "" } = useParams();
  const attempts = useApp((s) => s.attempts);
  const a = attempts.find((x) => x.id === id);
  const [verify, setVerify] = useState(false);
  const me = people.find((p) => p.id === LEARNER_ID)!;

  if (!a || a.personId !== LEARNER_ID)
    return <EmptyState title="Образец не найден" text="Сертификат-образец формируется только по сданному экзамену." action={<ButtonLink to="/skills">Skills Passport</ButtonLink>} />;
  if (a.status !== "passed")
    return (
      <EmptyState
        title="Образец недоступен"
        text={a.status === "pending_review" ? "Попытка ожидает проверки наставником. Образец появится после подтверждения результата." : "Экзамен не сдан — образец сертификата не формируется."}
        action={<ButtonLink to={`/assessment/${a.examId}`}>К экзамену</ButtonLink>}
      />
    );

  const exam = examById[a.examId];
  const program = exam.programId ? programById[exam.programId] : undefined;
  const cid = sampleId(a.id);
  const skillsOk = Object.entries(a.skillScores).filter(([, v]) => v >= 80);

  return (
    <div className="animate-in">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link to="/skills" className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-ink-muted hover:text-ink">
          <ArrowLeft className="size-4" aria-hidden />
          Skills Passport
        </Link>
        <div className="flex gap-2">
          <Button variant="secondary" icon={ShieldCheck} onClick={() => setVerify((v) => !v)} aria-expanded={verify}>
            Проверка образца
          </Button>
          <Button icon={Printer} onClick={() => window.print()}>
            Печать
          </Button>
        </div>
      </div>

      {verify && (
        <div role="status" className="mb-5 rounded-xl border border-line bg-surface p-4 text-[14px] print:hidden">
          <p className="font-semibold">Локальная демо-проверка · {cid}</p>
          <p className="mt-1 text-ink-muted">
            Запись найдена в этом браузере: экзамен {exam.id} версии {exam.version}, результат {formatScore(a.score)}, статус «образец». Публичного реестра и проверки подписи в демо нет.
          </p>
        </div>
      )}

      <article className="print-area relative mx-auto max-w-[860px] overflow-hidden rounded-xl border border-line bg-surface px-6 py-10 md:px-14 md:py-14" aria-label="Демонстрационный образец сертификата">
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 grid place-items-center select-none text-center text-[44px] font-bold uppercase leading-tight tracking-[0.12em] text-brass/15 md:text-[64px]"
          style={{ transform: "rotate(-24deg)" }}
        >
          Демонстрационный
          <br />
          образец
        </span>
        <div className="relative">
          <div className="flex items-center justify-between gap-4 border-b border-line pb-6">
            <div>
              <p className="text-[13px] font-bold uppercase tracking-[0.16em] text-brass">Guestra Academy</p>
              <p className="text-[12.5px] text-ink-muted">Учебная среда · частный учебный результат</p>
            </div>
            <p className="rounded-md border border-brass/50 px-2.5 py-1 text-[12px] font-bold uppercase tracking-[0.08em] text-brass-ink">Образец</p>
          </div>

          <p className="mt-10 text-[14px] text-ink-muted">Настоящим подтверждается, что</p>
          <p className="mt-1 text-[30px] font-bold leading-tight md:text-[36px]">{me.name}</p>
          <p className="mt-4 text-[14px] text-ink-muted">успешно прошёл(-ла) итоговую проверку программы</p>
          <p className="mt-1 text-[22px] font-bold leading-snug text-brand-900">{program?.title ?? exam.title}</p>

          <dl className="mt-10 grid gap-x-8 gap-y-5 text-[14px] sm:grid-cols-2">
            <div>
              <dt className="text-ink-muted">Основание</dt>
              <dd className="font-semibold">
                Экзамен {exam.id} «{exam.title}», версия {exam.version} · {formatScore(a.score)}/100 при проходном {exam.passScore}
              </dd>
            </div>
            <div>
              <dt className="text-ink-muted">Issuer</dt>
              <dd className="font-semibold">
                Guestra Academy (демо) для {organization.name}
              </dd>
            </div>
            <div>
              <dt className="text-ink-muted">Дата</dt>
              <dd className="font-semibold">{fmtDate(a.submittedAt, true)}</dd>
            </div>
            <div>
              <dt className="text-ink-muted">Повторная проверка</dt>
              <dd className="font-semibold">до {fmtDate(addMonths(a.submittedAt ?? new Date().toISOString(), 12), true)}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-ink-muted">Подтверждённые навыки</dt>
              <dd className="mt-1 flex flex-wrap gap-2">
                {skillsOk.length ? (
                  skillsOk.map(([k, v]) => (
                    <span key={k} className="rounded-md bg-brand-50 px-2.5 py-1 text-[13px] font-semibold text-brand-800">
                      {skillById[k].name} · {v}
                    </span>
                  ))
                ) : (
                  <span className="text-ink-muted">Навыки ниже цели 80 отмечены в паспорте как «в развитии».</span>
                )}
              </dd>
            </div>
            <div>
              <dt className="text-ink-muted">Условный ID</dt>
              <dd className="font-semibold tabular">{cid}</dd>
            </div>
            <div>
              <dt className="text-ink-muted">Статус</dt>
              <dd className="font-semibold">Демонстрационный образец, не выдан</dd>
            </div>
          </dl>

          <p className="mt-10 border-t border-line pt-5 text-[12.5px] leading-relaxed text-ink-muted">
            Документ сформирован учебной демо-средой. Это не государственная, не аккредитованная и не отраслевая квалификация; подписи и проверяемого реестра нет. Внутренние комментарии и ответы экзамена не включаются.
          </p>
        </div>
      </article>
    </div>
  );
}

export function PublicProfilePreview() {
  const s = useApp();
  const me = people.find((p) => p.id === LEARNER_ID)!;
  const site = sites.find((x) => x.id === me.siteId)!;
  const cov = roleCoverage(s, LEARNER_ID);
  const confirmed = skillStates(s, LEARNER_ID).filter((x) => x.status === "confirmed");
  const creds = s.attempts.filter((a) => a.personId === LEARNER_ID && a.status === "passed");
  const [showSkills, setShowSkills] = useState<Record<string, boolean>>({});
  const [showCreds, setShowCreds] = useState<Record<string, boolean>>({});
  const [showOrg, setShowOrg] = useState(false);
  const on = (m: Record<string, boolean>, k: string) => m[k] ?? true;
  const visibleSkills = confirmed.filter((x) => on(showSkills, x.skillId));
  const visibleCreds = creds.filter((a) => on(showCreds, a.id));

  const Toggle = ({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) => (
    <label className="flex items-center justify-between gap-3 py-2 text-[14px]">
      <span>{label}</span>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="size-4 accent-[var(--color-brand-900)]" />
    </label>
  );

  return (
    <div className="animate-in">
      <Link to="/skills" className="mb-5 inline-flex items-center gap-1.5 text-[14px] font-semibold text-ink-muted hover:text-ink">
        <ArrowLeft className="size-4" aria-hidden />
        Skills Passport
      </Link>
      <h1 className="text-[26px] font-bold leading-tight md:text-[30px]">Предпросмотр публичного профиля</h1>
      <p className="mt-2 max-w-[64ch] text-[15px] text-ink-muted">
        Так профиль выглядел бы для внешнего работодателя. Публикация — только по вашему согласию; в демо страница не публикуется в интернете.
      </p>

      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        <article className="self-start rounded-xl border border-line bg-surface p-6 md:p-8" aria-label="Публичный профиль (предпросмотр)">
          <div className="flex items-center gap-4">
            <span className="grid size-14 shrink-0 place-items-center rounded-full bg-brand-900 text-[18px] font-bold text-white" aria-hidden>
              АМ
            </span>
            <div>
              <p className="text-[22px] font-bold leading-tight">{me.name}</p>
              <p className="text-[14px] text-ink-muted">
                {cov.profile?.title}
                {showOrg ? ` · ${site.name}, ${organization.name}` : ""}
              </p>
            </div>
          </div>

          <h2 className="mt-8 text-[15px] font-bold">Подтверждённые навыки</h2>
          {visibleSkills.length === 0 ? (
            <p className="mt-2 text-[14px] text-ink-muted">Нет навыков, выбранных для показа.</p>
          ) : (
            <ul className="mt-3 flex flex-wrap gap-2">
              {visibleSkills.map((x) => (
                <li key={x.skillId} className="rounded-md bg-brand-50 px-2.5 py-1.5 text-[13.5px] font-semibold text-brand-800">
                  {skillById[x.skillId].name}
                  {x.lastAt && <span className="ml-1.5 font-medium text-brand-700">· проверено {fmtDate(x.lastAt)}</span>}
                </li>
              ))}
            </ul>
          )}

          <h2 className="mt-8 text-[15px] font-bold">Учебные результаты</h2>
          {visibleCreds.length === 0 ? (
            <p className="mt-2 text-[14px] text-ink-muted">Нет результатов, выбранных для показа.</p>
          ) : (
            <ul className="mt-3 flex flex-col gap-2">
              {visibleCreds.map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-3 rounded-lg border border-line px-3.5 py-3 text-[14px]">
                  <span className="font-semibold">{programById[examById[a.examId].programId ?? ""]?.title ?? examById[a.examId].title}</span>
                  <span className="text-ink-muted">образец · {fmtDate(a.submittedAt)}</span>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-8 border-t border-line pt-4 text-[12.5px] text-ink-subtle">
            Частные учебные результаты Guestra Academy (демо). Не государственная и не аккредитованная квалификация. Баллы и попытки не показываются.
          </p>
        </article>

        <aside className="flex flex-col gap-4">
          <div className="rounded-xl border border-line bg-surface p-5">
            <h2 className="text-[15px] font-bold">Что показывать</h2>
            <div className="mt-2 divide-y divide-line">
              <Toggle checked={showOrg} onChange={setShowOrg} label="Объект и организация" />
              {confirmed.length > 0 && <p className="pb-1 pt-3 text-[12px] font-bold uppercase tracking-[0.08em] text-ink-muted">Навыки</p>}
              {confirmed.map((x) => (
                <Toggle key={x.skillId} checked={on(showSkills, x.skillId)} onChange={(v) => setShowSkills({ ...showSkills, [x.skillId]: v })} label={skillById[x.skillId].name} />
              ))}
              {creds.length > 0 && <p className="pb-1 pt-3 text-[12px] font-bold uppercase tracking-[0.08em] text-ink-muted">Результаты</p>}
              {creds.map((a) => (
                <Toggle key={a.id} checked={on(showCreds, a.id)} onChange={(v) => setShowCreds({ ...showCreds, [a.id]: v })} label={examById[a.examId].title} />
              ))}
            </div>
          </div>
          <div className="rounded-xl border border-line bg-surface p-5">
            <h2 className="flex items-center gap-2 text-[15px] font-bold">
              <EyeOff className="size-4 text-ink-muted" aria-hidden />
              Никогда не показывается
            </h2>
            <ul className={cx("mt-2 flex list-disc flex-col gap-1 pl-5 text-[13.5px] text-ink-muted")}>
              <li>Баллы, попытки и непройденные экзамены</li>
              <li>Навыки «в развитии» и тренировки</li>
              <li>Диалоги, ответы и комментарии наставника</li>
              <li>Внутренние оценки организации</li>
            </ul>
          </div>
          <div className="flex flex-col gap-1.5">
            <Button variant="secondary" disabled>
              Опубликовать
            </Button>
            <p className="text-center text-[12.5px] text-ink-subtle">Доступно после подключения backend</p>
          </div>
          <DemoNote>Настройки предпросмотра не сохраняются и никуда не отправляются.</DemoNote>
        </aside>
      </div>
    </div>
  );
}
