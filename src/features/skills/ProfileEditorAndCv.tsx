import { useState } from "react";
import { Award, Briefcase, Check, GraduationCap, Languages, Mail, MapPin, Phone, Plus, Printer, Send, Trash2 } from "lucide-react";
import { useApp } from "@/store/store";
import type { AvailabilityStatus, LearnerProfile, TalentCandidate } from "@/domain/types";
import { Button, Panel, Pill, cx } from "@/ui/primitives";
import { fmtDate } from "@/ui/format";
import { CompetencyHexagon } from "./CompetencyHexagon";

export const AVAILABILITY_META: Record<AvailabilityStatus, { label: string; tone: "emerald" | "brand" | "neutral" }> = {
  actively_looking: { label: "Активно ищу работу", tone: "emerald" },
  open: { label: "Открыт к предложениям", tone: "brand" },
  not_looking: { label: "Не ищу сейчас", tone: "neutral" },
};

const fieldCls =
  "h-10 w-full rounded-[11px] border border-line-strong bg-surface px-3.5 text-[14px] text-ink transition-colors focus:border-brand-900 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-brand-900";

export function ProfileEditor({ onSaved }: { onSaved?: () => void }) {
  const profile = useApp((s) => s.profile);
  const updateProfile = useApp((s) => s.updateProfile);
  const [draft, setDraft] = useState<LearnerProfile>(() => structuredClone(profile));
  const [langInput, setLangInput] = useState("");
  const [specInput, setSpecInput] = useState("");
  const [saved, setSaved] = useState(false);

  const up = (patch: Partial<LearnerProfile>) => {
    setSaved(false);
    setDraft((d) => ({ ...d, ...patch }));
  };

  const addLang = () => {
    const v = langInput.trim();
    if (!v || draft.languages.includes(v)) return;
    up({ languages: [...draft.languages, v] });
    setLangInput("");
  };

  const addSpec = () => {
    const v = specInput.trim();
    if (!v || draft.specializations.includes(v)) return;
    up({ specializations: [...draft.specializations, v] });
    setSpecInput("");
  };

  const addExp = () =>
    up({
      experience: [
        ...draft.experience,
        { id: `exp-${Date.now().toString(36)}`, role: "", company: "", city: draft.city, period: "", highlights: "" },
      ],
    });

  const addEdu = () =>
    up({
      education: [...draft.education, { id: `edu-${Date.now().toString(36)}`, institution: "", degree: "", year: "" }],
    });

  const save = () => {
    updateProfile({
      ...draft,
      experience: draft.experience.filter((e) => e.role.trim() || e.company.trim()),
      education: draft.education.filter((e) => e.institution.trim() || e.degree.trim()),
    });
    setSaved(true);
    onSaved?.();
  };

  return (
    <div className="flex flex-col gap-6">
      <Panel className="p-5 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[18px] font-bold text-ink">Личные данные и контакты</h2>
            <p className="mt-0.5 text-[13.5px] text-ink-muted">Эти данные автоматически подставляются в ваше резюме (CV) и карточку кандидата.</p>
          </div>
          {saved && (
            <span role="status" className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-[13px] font-semibold text-emerald-700">
              <Check className="size-4" aria-hidden />
              Профиль обновлён
            </span>
          )}
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5 text-[13.5px]">
            <span className="font-semibold text-ink">Имя и фамилия</span>
            <input value={draft.fullName} onChange={(e) => up({ fullName: e.target.value })} className={fieldCls} />
          </label>
          <label className="flex flex-col gap-1.5 text-[13.5px]">
            <span className="font-semibold text-ink">Заголовок профиля</span>
            <input value={draft.headline} onChange={(e) => up({ headline: e.target.value })} className={fieldCls} />
          </label>
          <label className="flex flex-col gap-1.5 text-[13.5px]">
            <span className="font-semibold text-ink">Город</span>
            <input value={draft.city} onChange={(e) => up({ city: e.target.value })} className={fieldCls} />
          </label>
          <label className="flex flex-col gap-1.5 text-[13.5px]">
            <span className="font-semibold text-ink">Статус поиска работы</span>
            <select value={draft.availability} onChange={(e) => up({ availability: e.target.value as AvailabilityStatus })} className={fieldCls}>
              <option value="actively_looking">Активно ищу работу</option>
              <option value="open">Открыт к предложениям</option>
              <option value="not_looking">Не ищу сейчас</option>
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-[13.5px]">
            <span className="font-semibold text-ink">Телефон</span>
            <input value={draft.phone} onChange={(e) => up({ phone: e.target.value })} className={fieldCls} />
          </label>
          <label className="flex flex-col gap-1.5 text-[13.5px]">
            <span className="font-semibold text-ink">Email</span>
            <input type="email" value={draft.email} onChange={(e) => up({ email: e.target.value })} className={fieldCls} />
          </label>
          <label className="flex flex-col gap-1.5 text-[13.5px]">
            <span className="font-semibold text-ink">Telegram</span>
            <input value={draft.telegram} onChange={(e) => up({ telegram: e.target.value })} className={fieldCls} />
          </label>
          <label className="flex flex-col gap-1.5 text-[13.5px]">
            <span className="font-semibold text-ink">Удобный график</span>
            <input value={draft.shiftPreference} onChange={(e) => up({ shiftPreference: e.target.value })} className={fieldCls} />
          </label>
          <label className="flex flex-col gap-1.5 text-[13.5px] sm:col-span-2">
            <span className="font-semibold text-ink">О себе</span>
            <textarea
              rows={3}
              value={draft.bio}
              onChange={(e) => up({ bio: e.target.value })}
              className="w-full rounded-[11px] border border-line-strong bg-surface px-3.5 py-2.5 text-[14px] text-ink focus:border-brand-900 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-brand-900"
            />
          </label>
        </div>

        {/* Languages */}
        <div className="mt-5">
          <span className="block text-[13.5px] font-semibold text-ink">Языки</span>
          <div className="mt-2 flex flex-wrap gap-2">
            {draft.languages.map((lang) => (
              <span key={lang} className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-[13px] font-semibold text-brand-900">
                {lang}
                <button
                  onClick={() => up({ languages: draft.languages.filter((x) => x !== lang) })}
                  aria-label={`Удалить язык ${lang}`}
                  className="text-brand-700 hover:text-danger"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
          <div className="mt-2.5 flex gap-2">
            <input
              value={langInput}
              onChange={(e) => setLangInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addLang())}
              placeholder="Например, English (C1)…"
              className={cx(fieldCls, "max-w-[260px]")}
            />
            <Button variant="secondary" size="md" icon={Plus} onClick={addLang}>
              Добавить
            </Button>
          </div>
        </div>

        {/* Visibility toggles */}
        <div className="mt-5 flex flex-col gap-3 rounded-2xl bg-surface-sunken p-4 sm:flex-row sm:items-center sm:justify-between">
          <label className="flex cursor-pointer items-start gap-3 text-[14px]">
            <input
              type="checkbox"
              checked={draft.visibleInTalent}
              onChange={(e) => up({ visibleInTalent: e.target.checked })}
              className="mt-1 size-4 accent-[var(--color-brand-900)]"
            />
            <span>
              <span className="font-bold text-ink">Показывать мой профиль в каталоге «Таланты»</span>
              <span className="block text-[13px] text-ink-muted">Работодатели смогут видеть ваше CV, рейтинг, гексагон компетенций и сертификаты.</span>
            </span>
          </label>
          <label className="flex shrink-0 cursor-pointer items-center gap-2 text-[13.5px] font-semibold text-ink">
            <input
              type="checkbox"
              checked={draft.relocationReady}
              onChange={(e) => up({ relocationReady: e.target.checked })}
              className="size-4 accent-[var(--color-brand-900)]"
            />
            Готов(а) к переезду
          </label>
        </div>
      </Panel>

      {/* Professional data */}
      <Panel className="p-5 md:p-6">
        <h2 className="text-[18px] font-bold text-ink">Профессиональные данные</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <label className="flex flex-col gap-1.5 text-[13.5px]">
            <span className="font-semibold text-ink">Желаемая должность</span>
            <input value={draft.desiredRole} onChange={(e) => up({ desiredRole: e.target.value })} className={fieldCls} />
          </label>
          <label className="flex flex-col gap-1.5 text-[13.5px]">
            <span className="font-semibold text-ink">Ожидаемый доход</span>
            <input value={draft.expectedSalary} onChange={(e) => up({ expectedSalary: e.target.value })} className={fieldCls} />
          </label>
          <label className="flex flex-col gap-1.5 text-[13.5px]">
            <span className="font-semibold text-ink">Опыт в гостеприимстве (лет)</span>
            <input
              type="number"
              min={0}
              max={40}
              value={draft.yearsExperience}
              onChange={(e) => up({ yearsExperience: Math.max(0, Number(e.target.value) || 0) })}
              className={cx(fieldCls, "tabular")}
            />
          </label>
        </div>

        {/* Specializations */}
        <div className="mt-5">
          <span className="block text-[13.5px] font-semibold text-ink">Ключевые специализации</span>
          <div className="mt-2 flex flex-wrap gap-2">
            {draft.specializations.map((sp) => (
              <span key={sp} className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-[13px] font-semibold text-emerald-700">
                {sp}
                <button
                  onClick={() => up({ specializations: draft.specializations.filter((x) => x !== sp) })}
                  aria-label={`Удалить специализацию ${sp}`}
                  className="text-emerald-700 hover:text-danger"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
          <div className="mt-2.5 flex gap-2">
            <input
              value={specInput}
              onChange={(e) => setSpecInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addSpec())}
              placeholder="Например, Ночной аудит или Upselling…"
              className={cx(fieldCls, "max-w-[280px]")}
            />
            <Button variant="secondary" size="md" icon={Plus} onClick={addSpec}>
              Добавить
            </Button>
          </div>
        </div>

        {/* Experience */}
        <div className="mt-6 border-t border-line pt-5">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-[15px] font-bold text-ink">Опыт работы</h3>
            <Button variant="secondary" size="sm" icon={Plus} onClick={addExp}>
              Добавить место работы
            </Button>
          </div>
          <div className="mt-3 flex flex-col gap-3">
            {draft.experience.map((exp, idx) => (
              <div key={exp.id} className="rounded-2xl border border-line bg-surface-sunken/50 p-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <input
                    value={exp.role}
                    onChange={(e) =>
                      up({ experience: draft.experience.map((x, i) => (i === idx ? { ...x, role: e.target.value } : x)) })
                    }
                    placeholder="Должность…"
                    className={fieldCls}
                  />
                  <input
                    value={exp.company}
                    onChange={(e) =>
                      up({ experience: draft.experience.map((x, i) => (i === idx ? { ...x, company: e.target.value } : x)) })
                    }
                    placeholder="Отель или ресторан…"
                    className={fieldCls}
                  />
                  <input
                    value={exp.period}
                    onChange={(e) =>
                      up({ experience: draft.experience.map((x, i) => (i === idx ? { ...x, period: e.target.value } : x)) })
                    }
                    placeholder="Период (например, 2024 — 2026)…"
                    className={fieldCls}
                  />
                  <div className="flex gap-2">
                    <input
                      value={exp.city}
                      onChange={(e) =>
                        up({ experience: draft.experience.map((x, i) => (i === idx ? { ...x, city: e.target.value } : x)) })
                      }
                      placeholder="Город…"
                      className={fieldCls}
                    />
                    <button
                      onClick={() => up({ experience: draft.experience.filter((_, i) => i !== idx) })}
                      aria-label="Удалить опыт"
                      className="grid size-10 shrink-0 place-items-center rounded-[11px] border border-line bg-surface text-ink-muted hover:border-danger/40 hover:text-danger"
                    >
                      <Trash2 className="size-4" aria-hidden />
                    </button>
                  </div>
                </div>
                <textarea
                  rows={2}
                  value={exp.highlights}
                  onChange={(e) =>
                    up({ experience: draft.experience.map((x, i) => (i === idx ? { ...x, highlights: e.target.value } : x)) })
                  }
                  placeholder="Ключевые обязанности и достижения…"
                  className="mt-3 w-full rounded-[11px] border border-line-strong bg-surface px-3.5 py-2 text-[13.5px] text-ink focus:border-brand-900 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-brand-900"
                />
              </div>
            ))}
          </div>
        </div>

        {/* Education */}
        <div className="mt-6 border-t border-line pt-5">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-[15px] font-bold text-ink">Образование</h3>
            <Button variant="secondary" size="sm" icon={Plus} onClick={addEdu}>
              Добавить образование
            </Button>
          </div>
          <div className="mt-3 flex flex-col gap-3">
            {draft.education.map((ed, idx) => (
              <div key={ed.id} className="grid gap-2.5 rounded-2xl border border-line bg-surface-sunken/50 p-4 sm:grid-cols-[1.2fr_1.2fr_110px_auto]">
                <input
                  value={ed.institution}
                  onChange={(e) =>
                    up({ education: draft.education.map((x, i) => (i === idx ? { ...x, institution: e.target.value } : x)) })
                  }
                  placeholder="Учебное заведение…"
                  className={fieldCls}
                />
                <input
                  value={ed.degree}
                  onChange={(e) =>
                    up({ education: draft.education.map((x, i) => (i === idx ? { ...x, degree: e.target.value } : x)) })
                  }
                  placeholder="Специальность…"
                  className={fieldCls}
                />
                <input
                  value={ed.year}
                  onChange={(e) =>
                    up({ education: draft.education.map((x, i) => (i === idx ? { ...x, year: e.target.value } : x)) })
                  }
                  placeholder="Год…"
                  className={fieldCls}
                />
                <button
                  onClick={() => up({ education: draft.education.filter((_, i) => i !== idx) })}
                  aria-label="Удалить образование"
                  className="grid size-10 place-items-center rounded-[11px] border border-line bg-surface text-ink-muted hover:border-danger/40 hover:text-danger"
                >
                  <Trash2 className="size-4" aria-hidden />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-end gap-3 border-t border-line pt-5">
          <Button size="lg" onClick={save}>
            Сохранить профиль и обновить CV
          </Button>
        </div>
      </Panel>
    </div>
  );
}

/** Auto-generated CV combining personal/professional inputs + verified Guestra Academy platform data. */
export function ResumeView({
  candidate,
  showPrint = true,
}: {
  candidate: TalentCandidate;
  showPrint?: boolean;
}) {
  const av = AVAILABILITY_META[candidate.availability];
  return (
    <div>
      {showPrint && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
          <p className="text-[14px] text-ink-muted">
            Резюме собрано автоматически из ваших личных данных и подтверждённых результатов Guestra Academy.
          </p>
          <Button icon={Printer} onClick={() => window.print()}>
            Печать / Сохранить PDF
          </Button>
        </div>
      )}

      <article className="print-area overflow-hidden rounded-[22px] border border-line bg-surface shadow-card">
        {/* CV Header */}
        <div className="hero-aurora border-b border-line px-6 py-7 md:px-10 md:py-9">
          <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
            <div className="flex items-start gap-4">
              <span className="grid size-16 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-brand-900 to-emerald-500 text-[20px] font-extrabold text-white shadow-sm">
                {candidate.initials}
              </span>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-[24px] font-extrabold tracking-tight text-ink md:text-[28px]">{candidate.name}</h2>
                  <Pill tone={av.tone}>{av.label}</Pill>
                </div>
                <p className="mt-1 text-[15px] font-semibold text-brand-900">{candidate.headline}</p>
                <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-ink-muted">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="size-3.5 text-ink-subtle" aria-hidden />
                    {candidate.city}
                    {candidate.relocationReady ? " · готов к переезду" : ""}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Briefcase className="size-3.5 text-ink-subtle" aria-hidden />
                    Опыт: {candidate.yearsExperience} г. · {candidate.expectedSalary}
                  </span>
                </div>
              </div>
            </div>

            {/* Verified Guestra Rating Seal */}
            <div className="flex items-center gap-3 self-start rounded-2xl border border-emerald-100 bg-surface px-4 py-3 shadow-card md:self-center">
              <CompetencyHexagon axes={candidate.axes} compact className="size-16" />
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-emerald-700">Guestra Verified</p>
                <p className="text-[24px] font-extrabold leading-tight text-ink tabular">
                  {candidate.rating} <span className="text-[13px] font-semibold text-ink-subtle">/ 1000</span>
                </p>
                <p className="text-[12px] font-semibold text-ink-muted">{candidate.levelLabel}</p>
              </div>
            </div>
          </div>

          {/* Contacts */}
          <div className="mt-5 flex flex-wrap gap-x-5 gap-y-1.5 border-t border-line/70 pt-4 text-[13px] text-ink-muted">
            {candidate.phone && (
              <span className="inline-flex items-center gap-1.5">
                <Phone className="size-3.5 text-brand-700" aria-hidden />
                {candidate.phone}
              </span>
            )}
            {candidate.email && (
              <span className="inline-flex items-center gap-1.5">
                <Mail className="size-3.5 text-brand-700" aria-hidden />
                {candidate.email}
              </span>
            )}
            {candidate.telegram && (
              <span className="inline-flex items-center gap-1.5">
                <Send className="size-3.5 text-brand-700" aria-hidden />
                {candidate.telegram}
              </span>
            )}
            <span>График: {candidate.shiftPreference}</span>
          </div>
        </div>

        {/* CV Body */}
        <div className="grid gap-8 px-6 py-7 md:grid-cols-[minmax(0,1.45fr)_minmax(240px,0.9fr)] md:px-10 md:py-9">
          <div className="flex flex-col gap-7">
            <section>
              <h3 className="text-[13px] font-bold uppercase tracking-[0.08em] text-ink-subtle">О специалисте</h3>
              <p className="mt-2 text-[14.5px] leading-relaxed text-ink">{candidate.bio}</p>
            </section>

            <section>
              <h3 className="text-[13px] font-bold uppercase tracking-[0.08em] text-ink-subtle">Опыт работы</h3>
              <ol className="mt-3 flex flex-col gap-4">
                {candidate.experience.map((e) => (
                  <li key={e.id} className="border-l-2 border-brand-100 pl-4">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="text-[15px] font-bold text-ink">{e.role}</p>
                      <span className="text-[12.5px] font-semibold text-ink-subtle">{e.period}</span>
                    </div>
                    <p className="text-[13.5px] font-semibold text-brand-900">
                      {e.company} · {e.city}
                    </p>
                    <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-muted">{e.highlights}</p>
                  </li>
                ))}
              </ol>
            </section>

            <section>
              <h3 className="flex items-center gap-1.5 text-[13px] font-bold uppercase tracking-[0.08em] text-ink-subtle">
                <GraduationCap className="size-4" aria-hidden />
                Образование
              </h3>
              <ul className="mt-3 flex flex-col gap-2.5">
                {candidate.education.map((ed) => (
                  <li key={ed.id} className="flex flex-wrap items-baseline justify-between gap-2">
                    <div>
                      <p className="text-[14.5px] font-bold text-ink">{ed.institution}</p>
                      <p className="text-[13.5px] text-ink-muted">{ed.degree}</p>
                    </div>
                    <span className="text-[13px] font-semibold text-ink-subtle tabular">{ed.year}</span>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          <aside className="flex flex-col gap-6 border-t border-line pt-6 md:border-l md:border-t-0 md:pl-7 md:pt-0">
            <section>
              <h3 className="text-[13px] font-bold uppercase tracking-[0.08em] text-ink-subtle">Профиль компетенций (Guestra)</h3>
              <ul className="mt-3 flex flex-col gap-2.5">
                {candidate.axes.map((a) => (
                  <li key={a.id} className="text-[13px]">
                    <div className="flex items-center justify-between font-semibold">
                      <span className="text-ink">{a.label}</span>
                      <span className={cx("tabular", a.score >= a.target ? "text-emerald-700" : "text-ink-muted")}>{a.score}/100</span>
                    </div>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-surface-muted">
                      <div
                        className={cx("h-full rounded-full", a.score >= a.target ? "bg-emerald-500" : "bg-brand-900")}
                        style={{ width: `${a.score}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            </section>

            <section>
              <h3 className="flex items-center gap-1.5 text-[13px] font-bold uppercase tracking-[0.08em] text-ink-subtle">
                <Award className="size-4" aria-hidden />
                Сертификаты платформы
              </h3>
              {candidate.certificates.length === 0 ? (
                <p className="mt-2 text-[13px] text-ink-muted">Пока нет завершённых сертификационных экзаменов.</p>
              ) : (
                <ul className="mt-2.5 flex flex-col gap-2">
                  {candidate.certificates.map((c) => (
                    <li key={c.id} className="rounded-xl border border-line bg-surface-sunken/70 p-3">
                      <p className="text-[13.5px] font-bold text-ink">{c.title}</p>
                      <p className="mt-0.5 text-[12px] text-ink-muted">
                        {c.issuer} · {fmtDate(c.date)} · <strong className="text-emerald-700 tabular">{c.score}/100</strong>
                      </p>
                      <p className="mt-0.5 font-mono text-[11px] text-ink-subtle">{c.code}</p>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section>
              <h3 className="flex items-center gap-1.5 text-[13px] font-bold uppercase tracking-[0.08em] text-ink-subtle">
                <Languages className="size-4" aria-hidden />
                Языки
              </h3>
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {candidate.languages.map((l) => (
                  <li key={l} className="rounded-full bg-brand-50 px-2.5 py-1 text-[12.5px] font-semibold text-brand-900">
                    {l}
                  </li>
                ))}
              </ul>
            </section>

            <section>
              <h3 className="text-[13px] font-bold uppercase tracking-[0.08em] text-ink-subtle">Специализации</h3>
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {candidate.specializations.map((sp) => (
                  <li key={sp} className="rounded-full bg-surface-muted px-2.5 py-1 text-[12.5px] font-semibold text-ink-muted">
                    {sp}
                  </li>
                ))}
              </ul>
            </section>
          </aside>
        </div>
      </article>
    </div>
  );
}
