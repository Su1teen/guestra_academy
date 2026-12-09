import { useState } from "react";
import { Link, useParams } from "react-router";
import { ArrowLeft, CheckCircle2, EyeOff, Printer, ShieldCheck } from "lucide-react";
import { useApp } from "@/store/store";
import { LEARNER_ID, organization, people, sites } from "@/data/org";
import { examById } from "@/data/exams";
import { skillById } from "@/data/skills";
import { programById, roleCoverage, skillStates } from "@/engine/derive";
import { formatScore } from "@/engine/rubric";
import { Button, ButtonLink, DemoNote, EmptyState, cx } from "@/ui/primitives";
import { fmtDate } from "@/ui/format";

/** Deterministic credential ID derived from the attempt id. */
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

/** Delicate SVG corner filigree for editorial diploma framing. */
function CornerOrnament({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 36 36" className={cx("pointer-events-none size-8 text-[#c5a15a]/65", className)} fill="none" aria-hidden>
      <path d="M2 34V8C2 4.686 4.686 2 8 2h26" stroke="currentColor" strokeWidth="1.25" />
      <path d="M7 34V11c0-2.209 1.791-4 4-4h23" stroke="currentColor" strokeWidth="0.75" strokeOpacity="0.65" />
      <circle cx="9.5" cy="9.5" r="1.5" fill="currentColor" />
    </svg>
  );
}

/** Embossed champagne-gold verification crest. */
function GoldCrest() {
  return (
    <svg viewBox="0 0 96 96" className="size-[84px] shrink-0 md:size-[92px]" aria-hidden>
      <defs>
        <linearGradient id="ga-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#e2c07a" />
          <stop offset="48%" stopColor="#bd8d38" />
          <stop offset="100%" stopColor="#8c611b" />
        </linearGradient>
        <linearGradient id="ga-gold-inner" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fdf8ec" />
          <stop offset="100%" stopColor="#f3e5c3" />
        </linearGradient>
      </defs>
      {/* Scalloped outer ring */}
      <circle cx="48" cy="48" r="44" fill="url(#ga-gold)" fillOpacity="0.16" stroke="url(#ga-gold)" strokeWidth="1.5" strokeDasharray="3 2.5" />
      <circle cx="48" cy="48" r="38" fill="url(#ga-gold-inner)" stroke="url(#ga-gold)" strokeWidth="2" />
      <circle cx="48" cy="48" r="32" fill="none" stroke="#b8832e" strokeWidth="0.75" strokeOpacity="0.6" />
      {/* Center G emblem */}
      <path d="M55 41a9 9 0 1 0 1.8 6H48.5" fill="none" stroke="#7d5617" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      <text x="48" y="71" textAnchor="middle" fontSize="6.4" fontWeight="700" letterSpacing="1.6" fill="#7d5617">
        VERIFIED
      </text>
    </svg>
  );
}

/** Deterministic geometric verification matrix (stylized QR mark derived from credential ID). */
function VerificationMatrix({ code }: { code: string }) {
  const cells: boolean[] = [];
  let seed = 0;
  for (let i = 0; i < code.length; i++) seed = (seed * 31 + code.charCodeAt(i)) >>> 0;
  for (let r = 0; r < 7; r++) {
    for (let c = 0; c < 7; c++) {
      const corner = (r < 2 && c < 2) || (r < 2 && c > 4) || (r > 4 && c < 2);
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      cells.push(corner || (seed & 3) === 0 || (r === 3 && c === 3));
    }
  }
  return (
    <svg viewBox="0 0 28 28" className="size-12 shrink-0 rounded-md border border-line bg-white p-1" aria-hidden>
      {cells.map((on, idx) =>
        on ? <rect key={idx} x={(idx % 7) * 4} y={Math.floor(idx / 7) * 4} width="3.2" height="3.2" rx="0.5" fill="#171513" /> : null,
      )}
    </svg>
  );
}

export function CredentialPage() {
  const { id = "" } = useParams();
  const attempts = useApp((s) => s.attempts);
  const fullName = useApp((s) => s.profile.fullName);
  const a = attempts.find((x) => x.id === id);
  const [verify, setVerify] = useState(false);

  if (!a || a.personId !== LEARNER_ID)
    return <EmptyState title="Образец не найден" text="Сертификат формируется автоматически после успешной сдачи экзамена." action={<ButtonLink to="/skills">В профиль</ButtonLink>} />;
  if (a.status !== "passed")
    return (
      <EmptyState
        title="Сертификат недоступен"
        text={a.status === "pending_review" ? "Попытка ожидает проверки наставником. Сертификат откроется после подтверждения." : "Экзамен пока не сдан — сертификат ещё не сформирован."}
        action={<ButtonLink to={`/assessment/${a.examId}`}>К экзамену</ButtonLink>}
      />
    );

  const exam = examById[a.examId];
  const program = exam.programId ? programById[exam.programId] : undefined;
  const cid = sampleId(a.id);
  const skillsOk = Object.entries(a.skillScores).filter(([, v]) => v >= 80);
  const validUntil = addMonths(a.submittedAt ?? new Date().toISOString(), 12);

  return (
    <div className="animate-in">
      <div className="mx-auto mb-6 flex max-w-[920px] flex-wrap items-center justify-between gap-3 print:hidden">
        <Link to="/skills?tab=certificates" className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-ink-muted hover:text-ink">
          <ArrowLeft className="size-4" aria-hidden />
          Все сертификаты
        </Link>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" icon={ShieldCheck} onClick={() => setVerify((v) => !v)} aria-expanded={verify}>
            Проверка образца
          </Button>
          <Button size="sm" icon={Printer} onClick={() => window.print()}>
            Скачать / Печать
          </Button>
        </div>
      </div>

      {verify && (
        <div role="status" className="mx-auto mb-6 flex max-w-[920px] items-start gap-3 rounded-2xl border border-emerald-100 bg-emerald-50/90 p-4 text-[13.5px] text-emerald-700 print:hidden">
          <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" aria-hidden />
          <div>
            <p className="font-bold">Подлинность подтверждена в локальной среде · {cid}</p>
            <p className="mt-0.5 text-emerald-700/85">
              Экзамен {exam.id} (v{exam.version}) сдан на {formatScore(a.score)}/100 · получатель: {fullName}.
            </p>
          </div>
        </div>
      )}

      {/* Crisp Modern Professional Certificate (sans-serif Manrope, zero watermark) */}
      <article
        className="print-area diploma-paper relative mx-auto max-w-[920px] overflow-hidden rounded-[20px] border border-line bg-surface p-3 shadow-[0_24px_60px_-24px_rgb(17_24_39_/_0.14)] md:p-5"
        aria-label={`Сертификат Guestra Academy — ${program?.title ?? exam.title}`}
      >
        {/* Clean inner frame */}
        <div className="relative rounded-[14px] border border-brand-100 px-6 py-9 md:px-14 md:py-12">
          <CornerOrnament className="absolute left-3 top-3 text-brand-900/30" />
          <CornerOrnament className="absolute right-3 top-3 rotate-90 text-brand-900/30" />
          <CornerOrnament className="absolute bottom-3 right-3 rotate-180 text-brand-900/30" />
          <CornerOrnament className="absolute bottom-3 left-3 -rotate-90 text-brand-900/30" />

          {/* Header crest & credential number */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-6">
            <div className="flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-[11px] bg-brand-900 text-white shadow-sm">
                <svg viewBox="0 0 32 32" className="size-6" aria-hidden>
                  <path d="M22 11a7.5 7.5 0 1 0 1.5 5H16.5" fill="none" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
              <div>
                <p className="text-[13px] font-extrabold uppercase tracking-[0.18em] text-ink">Guestra Academy</p>
                <p className="text-[11.5px] font-medium tracking-[0.04em] text-ink-subtle">Hospitality Standards &amp; Verified Skills</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-subtle">ID сертификата</p>
              <p className="mt-0.5 text-[13px] font-bold tracking-[0.04em] text-ink tabular">{cid}</p>
            </div>
          </div>

          {/* Center clean sans-serif typography */}
          <div className="mx-auto max-w-[680px] py-9 text-center md:py-11">
            <p className="text-[12px] font-bold uppercase tracking-[0.2em] text-brand-900">Сертификат подтверждения компетенций</p>

            <p className="mt-6 text-[14px] text-ink-muted">Настоящим удостоверяется, что</p>
            <h1 className="mt-2 text-[34px] font-extrabold leading-[1.1] tracking-tight text-ink md:text-[46px]">
              {fullName}
            </h1>
            <div className="mx-auto mt-4 h-[2px] w-20 rounded-full bg-brand-900/25" aria-hidden />

            <p className="mt-6 text-[14.5px] text-ink-muted">успешно завершил(а) программу и подтвердил(а) стандарты квалификации</p>
            <p className="mt-2 text-[22px] font-extrabold leading-snug tracking-tight text-brand-900 md:text-[28px]">
              {program?.title ?? exam.title}
            </p>
            <p className="mt-2 text-[13.5px] text-ink-muted">
              Итоговый экзамен {exam.id} · результат{" "}
              <strong className="font-bold text-ink tabular">{formatScore(a.score)} из 100</strong> · {organization.name}
            </p>

            {/* Confirmed competencies */}
            {skillsOk.length > 0 && (
              <div className="mt-7 flex flex-wrap justify-center gap-2">
                {skillsOk.map(([k, v]) => (
                  <span
                    key={k}
                    className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface-sunken px-3 py-1 text-[12.5px] font-semibold text-ink"
                  >
                    <span className="size-1.5 rounded-full bg-emerald-500" aria-hidden />
                    {skillById[k].name}
                    <span className="text-ink-subtle tabular">{v}</span>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Footer: Signature · Gold Crest · Verification */}
          <div className="grid items-end gap-6 border-t border-line pt-7 sm:grid-cols-[1fr_auto_1fr]">
            {/* Signature */}
            <div className="text-center sm:text-left">
              <svg viewBox="0 0 180 42" className="mx-auto h-9 w-36 text-ink/85 sm:mx-0" fill="none" aria-hidden>
                <path
                  d="M8 31c10-18 22-24 26-14 3 8-9 18-3 18 7 0 19-16 27-16 5 0 2 13 8 13 8 0 17-12 24-12 5 0 4 10 11 10 9 0 20-10 30-10 8 0 18 4 36 2"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <div className="mt-1 h-px w-44 bg-[#d6c9ae] mx-auto sm:mx-0" />
              <p className="mt-1.5 text-[12.5px] font-bold text-ink">Гульнара Ермекова</p>
              <p className="text-[11.5px] text-ink-subtle">Академический директор · Guestra</p>
            </div>

            {/* Embossed Gold Crest */}
            <div className="flex justify-center">
              <GoldCrest />
            </div>

            {/* Dates & Verification Matrix */}
            <div className="flex items-center justify-center gap-3.5 sm:justify-end">
              <div className="text-right text-[12px] leading-snug">
                <p className="text-ink-subtle">Выдан</p>
                <p className="font-bold text-ink">{fmtDate(a.submittedAt, true)}</p>
                <p className="mt-1.5 text-ink-subtle">Действителен до</p>
                <p className="font-semibold text-ink">{fmtDate(validUntil, true)}</p>
              </div>
              <VerificationMatrix code={cid} />
            </div>
          </div>
        </div>
      </article>

      <p className="mx-auto mt-4 max-w-[920px] text-center text-[11.5px] text-ink-subtle print:hidden">
        Частный сертификат стандартов Guestra Academy (учебная демо-среда, не государственная аккредитация).
      </p>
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
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="size-4 accent-[var(--color-ink)]" />
    </label>
  );

  return (
    <div className="animate-in">
      <Link to="/skills" className="mb-5 inline-flex items-center gap-1.5 text-[14px] font-semibold text-ink-muted hover:text-ink">
        <ArrowLeft className="size-4" aria-hidden />
        Назад в профиль
      </Link>
      <h1 className="text-[26px] font-extrabold leading-tight md:text-[30px]">Публичный вид профиля</h1>
      <p className="mt-2 max-w-[62ch] text-[15px] text-ink-muted">
        Так ваш профиль увидят внешние работодатели. Вы сами управляете тем, какие навыки и сертификаты открыты.
      </p>

      <div className="mt-7 grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        <article className="self-start rounded-[20px] border border-line bg-surface p-6 shadow-card md:p-8" aria-label="Публичный профиль (предпросмотр)">
          <div className="flex items-center gap-4">
            <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-brand-900 to-emerald-600 text-[18px] font-bold text-white" aria-hidden>
              АМ
            </span>
            <div>
              <p className="text-[22px] font-extrabold leading-tight">{s.profile.fullName}</p>
              <p className="text-[14px] text-ink-muted">
                {cov.profile?.title}
                {showOrg ? ` · ${site.name}, ${organization.name}` : ""}
              </p>
            </div>
          </div>

          <h2 className="mt-8 text-[14px] font-bold uppercase tracking-[0.06em] text-ink-subtle">Подтверждённые навыки</h2>
          {visibleSkills.length === 0 ? (
            <p className="mt-2 text-[14px] text-ink-muted">Нет навыков, выбранных для показа.</p>
          ) : (
            <ul className="mt-3 flex flex-wrap gap-2">
              {visibleSkills.map((x) => (
                <li key={x.skillId} className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface-sunken px-3 py-1.5 text-[13px] font-semibold text-ink">
                  <span className="size-1.5 rounded-full bg-emerald-600" aria-hidden />
                  {skillById[x.skillId].name}
                  {x.lastAt && <span className="font-medium text-ink-subtle">· {fmtDate(x.lastAt)}</span>}
                </li>
              ))}
            </ul>
          )}

          <h2 className="mt-8 text-[14px] font-bold uppercase tracking-[0.06em] text-ink-subtle">Сертификаты</h2>
          {visibleCreds.length === 0 ? (
            <p className="mt-2 text-[14px] text-ink-muted">Нет сертификатов, выбранных для показа.</p>
          ) : (
            <ul className="mt-3 divide-y divide-line rounded-xl border border-line">
              {visibleCreds.map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-3 px-4 py-3 text-[14px]">
                  <span className="font-semibold text-ink">{programById[examById[a.examId].programId ?? ""]?.title ?? examById[a.examId].title}</span>
                  <span className="text-[13px] text-ink-subtle">{fmtDate(a.submittedAt, true)}</span>
                </li>
              ))}
            </ul>
          )}
        </article>

        <aside className="flex flex-col gap-4">
          <div className="rounded-[18px] border border-line bg-surface p-5 shadow-card">
            <h2 className="text-[15px] font-bold">Что показывать</h2>
            <div className="mt-2 divide-y divide-line">
              <Toggle checked={showOrg} onChange={setShowOrg} label="Объект и организация" />
              {confirmed.length > 0 && <p className="pb-1 pt-3 text-[11.5px] font-bold uppercase tracking-[0.08em] text-ink-subtle">Навыки</p>}
              {confirmed.map((x) => (
                <Toggle key={x.skillId} checked={on(showSkills, x.skillId)} onChange={(v) => setShowSkills({ ...showSkills, [x.skillId]: v })} label={skillById[x.skillId].name} />
              ))}
              {creds.length > 0 && <p className="pb-1 pt-3 text-[11.5px] font-bold uppercase tracking-[0.08em] text-ink-subtle">Сертификаты</p>}
              {creds.map((a) => (
                <Toggle key={a.id} checked={on(showCreds, a.id)} onChange={(v) => setShowCreds({ ...showCreds, [a.id]: v })} label={examById[a.examId].title} />
              ))}
            </div>
          </div>
          <div className="rounded-[18px] border border-line bg-surface p-5 shadow-card">
            <h2 className="flex items-center gap-2 text-[15px] font-bold">
              <EyeOff className="size-4 text-ink-muted" aria-hidden />
              Скрыто всегда
            </h2>
            <ul className={cx("mt-2 flex list-disc flex-col gap-1 pl-5 text-[13px] text-ink-muted")}>
              <li>Неудачные попытки и внутренние заметки</li>
              <li>Навыки «в развитии» и черновые тренировки</li>
              <li>Комментарии наставника и оценки отеля</li>
            </ul>
          </div>
          <DemoNote>В демо-режиме страница не индексируется и не публикуется в сети.</DemoNote>
        </aside>
      </div>
    </div>
  );
}
