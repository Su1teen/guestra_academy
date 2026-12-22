import { useDay } from "@/features/day/dayStore";
import { useDocs } from "@/features/documents/docsStore";
import { useRef, useState, type ReactNode } from "react";
import { Navigate, useNavigate } from "react-router";
import { profById } from "@/data/discovery";
import { CV_LANGS, CV_SKILLS, cvFilled, cvFromProfile, cvTips, draftBio, emptyCv, parseCv, type Cv } from "@/engine/cv";
import { useApp } from "@/store/store";
import { usePath } from "@/features/path/pathStore";
import { useDiscovery } from "@/features/discover/discoveryStore";
import { Chips } from "@/features/start/chat";
import { WaterOrb } from "@/ui/WaterOrb";
import { Button, cx } from "@/ui/primitives";
import { ArrowLeft, ArrowRight, FileText, Plus, Trash2, Upload } from "@/ui/icons";
import { CV_ACCEPT, fileToText } from "./extract";
import { firstName, useCv } from "./cvStore";

/**
 * Резюме (после выбора направлений): загрузить своё или собрать с Coach по шагам.
 * Оба пути приходят на один экран проверки: человек правит, Coach подсказывает, чего не хватает.
 */
type Mode = "start" | "edu" | "exp" | "skills" | "review";
const STEPS: Mode[] = ["edu", "exp", "skills", "review"];

export function CvPage() {
  const nav = useNavigate();
  const account = usePath((s) => s.account);
  const d = useDiscovery();
  const saved = useCv((s) => s.cv);
  const save = useCv((s) => s.save);
  const profile = useApp((s) => s.profile);
  const [cv, setCv] = useState<Cv>(() => saved ?? emptyCv(account?.name, d.reality.city));
  const [mode, setMode] = useState<Mode>(saved ? "review" : "start");
  const [source, setSource] = useState<"file" | "steps">("steps");
  if (!account) return <Navigate to="/start" replace />;

  const directions = d.directions.map((id) => profById[id].title);
  const set = (p: Partial<Cv>) => setCv((c) => ({ ...c, ...p }));
  const go = (m: Mode) => { setMode(m); window.scrollTo({ top: 0 }); };
  const loaded = (c: Cv) => {
    setCv({ ...c, fullName: c.fullName || account.name, city: c.city || d.reality.city || "" });
    setSource("file");
    go("review");
  };
  const manual = () => {
    // То, что человек уже сказал на входе, второй раз не спрашиваем.
    const studying = d.stage === "college" || d.stage === "uni";
    setCv((c) => ({
      ...c,
      education: c.education.length ? c.education : [{ institution: "", degree: [d.subject, studying && d.course ? `${d.course} курс` : ""].filter(Boolean).join(", "), year: "" }],
      languages: c.languages.length ? c.languages : d.langs,
    }));
    setSource("steps");
    go("edu");
  };
  const i = STEPS.indexOf(mode);
  const back = () => (mode === "start" ? nav(-1) : i <= 0 || (mode === "review" && source === "file") ? go("start") : go(STEPS[i - 1]));
  const toReview = () => {
    setCv((c) => {
      const clean = { ...c, education: c.education.filter((e) => e.institution.trim() || e.degree.trim()), experience: c.experience.filter((e) => e.role.trim()) };
      return { ...clean, bio: clean.bio || draftBio(clean, directions) };
    });
    go("review");
  };

  return (
    <div className="mx-auto w-full max-w-[680px] pb-10">
      <div className="mb-5 flex items-center gap-3">
        <button type="button" onClick={back} aria-label="Назад" className="grid size-10 shrink-0 place-items-center rounded-full text-ink-muted hover:bg-surface-muted hover:text-ink">
          <ArrowLeft className="size-5" />
        </button>
        <h1 className="font-display text-[26px] font-bold tracking-tight md:text-[32px]">Резюме</h1>
        {i >= 0 && source === "steps" && <span className="ml-auto text-[13px] font-semibold tabular-nums text-ink-subtle">Шаг {i + 1} из {STEPS.length}</span>}
      </div>

      <div key={mode} className="anim-screen flex flex-col gap-5">
        {mode === "start" && (
          <Start
            name={account.name}
            directions={directions}
            onCv={loaded}
            onManual={manual}
            fromProfile={!saved && profile.experience.length > 0 && firstName(profile.fullName) === firstName(account.name) ? () => { setCv(cvFromProfile(profile)); setSource("file"); go("review"); } : undefined}
          />
        )}
        {mode === "edu" && (
          <>
            <Says text="Расскажи про учёбу: где и на кого?" />
            <EduFields cv={cv} set={set} />
            <Next onClick={() => go("exp")} />
          </>
        )}
        {mode === "exp" && (
          <>
            <Says text="Какой опыт уже есть? Практика, волонтёрство и подработка тоже считаются." />
            <ExpFields cv={cv} set={set} />
            <Next onClick={() => go("skills")} label={cv.experience.length ? "Дальше" : "Пока без опыта"} />
          </>
        )}
        {mode === "skills" && (
          <>
            <Says text="Что умеешь? И какие языки знаешь?" />
            <SkillFields cv={cv} set={set} />
            <Next onClick={toReview} disabled={!cv.skills.length} />
          </>
        )}
        {mode === "review" && (
          <>
            <Tips cv={cv} fromFile={source === "file"} />
            <Card title="Кто ты">
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Имя и фамилия" value={cv.fullName} onChange={(fullName) => set({ fullName })} auto="name" />
                <Field label="Город" value={cv.city} onChange={(city) => set({ city })} auto="address-level2" />
                <Field label="Телефон" value={cv.phone} onChange={(phone) => set({ phone })} auto="tel" />
                <Field label="Почта" value={cv.email} onChange={(email) => set({ email })} auto="email" />
              </div>
              <Area label="О себе" value={cv.bio} onChange={(bio) => set({ bio })} />
              {!cv.bio && cvFilled(cv) && (
                <Button variant="secondary" size="sm" className="self-start" onClick={() => set({ bio: draftBio(cv, directions) })}>
                  Собрать из резюме
                </Button>
              )}
            </Card>
            <Card title="Опыт"><ExpFields cv={cv} set={set} /></Card>
            <Card title="Учёба"><EduFields cv={cv} set={set} /></Card>
            <Card title="Навыки и языки"><SkillFields cv={cv} set={set} /></Card>
            <div className="sticky bottom-[96px] z-10 flex flex-wrap justify-end gap-2 lg:bottom-4">
              <Button
                size="lg"
                disabled={!cvFilled(cv)}
                iconRight={ArrowRight}
                onClick={() => { save(cv); nav(useDay.getState().doneAt || useDocs.getState().granted.length ? "/talent?tab=match" : "/documents?from=journey"); }}
              >
                Сохранить и дальше
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function Start({ name, directions, onCv, onManual, fromProfile }: { name: string; directions: string[]; onCv: (c: Cv) => void; onManual: () => void; fromProfile?: () => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);
  const [error, setError] = useState("");
  const [paste, setPaste] = useState<string | null>(null);
  const take = async (f?: File) => {
    if (!f || busy) return;
    setBusy(true);
    setError("");
    try {
      onCv(parseCv(await fileToText(f)));
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };
  return (
    <>
      <Says text={`${name}, есть готовое резюме? Если нет — соберём вместе за пару минут.`} />
      {directions.length > 0 && <p className="text-[14px] text-ink-muted">Под направления: {directions.join(", ").toLowerCase()}</p>}
      <button
        type="button"
        onClick={() => input.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); void take(e.dataTransfer.files[0]); }}
        aria-busy={busy}
        className={cx("flex min-h-[170px] flex-col items-center justify-center gap-2 rounded-[28px] border-2 border-dashed p-6 text-center transition-colors", over ? "border-accent bg-accent/10" : "border-line-strong bg-surface hover:bg-surface-sunken")}
      >
        <Upload className="size-7" aria-hidden />
        <span className="font-display text-[20px] font-bold">{busy ? "Читаю резюме…" : "Загрузить резюме"}</span>
        <span className="text-[13.5px] text-ink-muted">PDF, DOCX или TXT, до 8 МБ</span>
      </button>
      <input ref={input} type="file" accept={CV_ACCEPT} aria-label="Файл резюме" className="sr-only" tabIndex={-1} onChange={(e) => { void take(e.target.files?.[0]); e.target.value = ""; }} />
      {error && <p role="alert" className="rounded-[18px] bg-brass-soft px-4 py-3 text-[14.5px] text-brass-ink">{error}</p>}
      <button type="button" onClick={onManual} className="flex items-center gap-4 rounded-[28px] bg-brand-900 p-5 text-left text-on-brand">
        <WaterOrb size={48} face interactive={false} mood="happy" className="shrink-0" />
        <span className="min-w-0 flex-1">
          <span className="block font-display text-[20px] font-bold">Собрать с Coach</span>
          <span className="block text-[14px] opacity-80">Учёба, опыт, навыки — три коротких шага</span>
        </span>
        <ArrowRight className="size-5 shrink-0" />
      </button>
      <div className="flex flex-wrap gap-2">
        {fromProfile && <Button variant="secondary" icon={FileText} onClick={fromProfile}>Взять из профиля</Button>}
        {paste === null && <Button variant="ghost" onClick={() => setPaste("")}>Вставить текст</Button>}
      </div>
      {paste !== null && (
        <div className="flex flex-col gap-3">
          <Area label="Текст резюме" value={paste} onChange={setPaste} rows={8} max={20000} />
          <Button className="self-end" disabled={paste.trim().length < 40} onClick={() => onCv(parseCv(paste))}>Разобрать</Button>
        </div>
      )}
      <p className="text-[13px] text-ink-subtle">Сам файл мы не храним — только то, что ты проверишь и сохранишь.</p>
    </>
  );
}

function Tips({ cv, fromFile }: { cv: Cv; fromFile: boolean }) {
  const tips = cvTips(cv);
  return (
    <section aria-label="Подсказки Coach" className="rounded-[26px] bg-surface p-5 shadow-card">
      <div className="flex items-center gap-3">
        <WaterOrb size={44} face interactive={false} mood={tips.length ? "happy" : "celebrate"} className="shrink-0" />
        <p className="text-[16px] font-semibold">
          {tips.length ? (fromFile ? "Разобрал. Проверь — и вот что усилит резюме:" : "Почти готово. Вот что усилит резюме:") : "Всё на месте — можно откликаться."}
        </p>
      </div>
      {tips.length > 0 && (
        <ul className="mt-3 flex flex-col gap-2">
          {tips.slice(0, 3).map((t) => (
            <li key={t.id} className="flex gap-2.5 text-[14.5px] leading-snug text-ink-muted">
              <Plus className="mt-0.5 size-4 shrink-0 text-ink" aria-hidden /> {t.text}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

// ── Поля ─────────────────────────────────────────────────────────────────────

const Says = ({ text }: { text: string }) => (
  <div className="flex items-end gap-3">
    <WaterOrb size={40} face interactive={false} mood="happy" className="shrink-0" />
    <h2 className="rounded-[18px] rounded-bl-[6px] bg-surface px-4 py-3 text-[16px] font-medium tracking-normal shadow-card">{text}</h2>
  </div>
);
const Card = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="flex flex-col gap-3 rounded-[26px] bg-surface p-5 shadow-card">
    <h2 className="font-display text-[19px] font-bold">{title}</h2>
    {children}
  </section>
);
const Next = ({ onClick, disabled, label = "Дальше" }: { onClick: () => void; disabled?: boolean; label?: string }) => (
  <div className="flex justify-end">
    <Button size="lg" onClick={onClick} disabled={disabled}>{label}</Button>
  </div>
);
const box = "w-full rounded-[16px] border border-line-strong bg-surface px-3.5 text-[15.5px] text-ink outline-none placeholder:text-ink-subtle focus-visible:ring-3 focus-visible:ring-accent";
function Field({ label, value, onChange, placeholder, auto }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string; auto?: string }) {
  return (
    <label className="flex min-w-0 flex-col gap-1.5 text-[13px] font-semibold text-ink-muted">
      {label}
      <input value={value} onChange={(e) => onChange(e.target.value.slice(0, 120))} placeholder={placeholder} autoComplete={auto ?? "off"} className={cx(box, "h-12 font-normal")} />
    </label>
  );
}
function Area({ label, value, onChange, rows = 3, placeholder, max = 800 }: { label: string; value: string; onChange: (v: string) => void; rows?: number; placeholder?: string; max?: number }) {
  return (
    <label className="flex flex-col gap-1.5 text-[13px] font-semibold text-ink-muted">
      {label}
      <textarea value={value} onChange={(e) => onChange(e.target.value.slice(0, max))} rows={rows} placeholder={placeholder} className={cx(box, "py-3 font-normal")} />
    </label>
  );
}
type Fields = { cv: Cv; set: (p: Partial<Cv>) => void };
const Entry = ({ onRemove, what, children }: { onRemove: () => void; what: string; children: ReactNode }) => (
  <li className="flex flex-col gap-3 border-b border-line pb-4 last:border-0">
    {children}
    <button type="button" onClick={onRemove} className="inline-flex h-10 items-center gap-1.5 self-start rounded-full px-3 text-[13.5px] font-semibold text-ink-muted hover:bg-surface-muted hover:text-ink">
      <Trash2 className="size-4" aria-hidden /> Убрать {what}
    </button>
  </li>
);
function EduFields({ cv, set }: Fields) {
  const up = (i: number, p: Partial<Cv["education"][number]>) => set({ education: cv.education.map((e, k) => (k === i ? { ...e, ...p } : e)) });
  return (
    <>
      <ul className="flex flex-col gap-4">
        {cv.education.map((e, i) => (
          <Entry key={i} what="учёбу" onRemove={() => set({ education: cv.education.filter((_, k) => k !== i) })}>
            <Field label="Где" value={e.institution} onChange={(institution) => up(i, { institution })} placeholder="Например, Astana IT University" />
            <div className="grid gap-3 sm:grid-cols-[1fr_140px]">
              <Field label="На кого" value={e.degree} onChange={(degree) => up(i, { degree })} />
              <Field label="Год выпуска" value={e.year} onChange={(year) => up(i, { year })} />
            </div>
          </Entry>
        ))}
      </ul>
      <Button variant="secondary" icon={Plus} className="self-start" onClick={() => set({ education: [...cv.education, { institution: "", degree: "", year: "" }] })}>Добавить учёбу</Button>
    </>
  );
}
function ExpFields({ cv, set }: Fields) {
  const up = (i: number, p: Partial<Cv["experience"][number]>) => set({ experience: cv.experience.map((e, k) => (k === i ? { ...e, ...p } : e)) });
  return (
    <>
      <ul className="flex flex-col gap-4">
        {cv.experience.map((e, i) => (
          <Entry key={i} what="опыт" onRemove={() => set({ experience: cv.experience.filter((_, k) => k !== i) })}>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Кем" value={e.role} onChange={(role) => up(i, { role })} placeholder="Например, бариста" />
              <Field label="Где" value={e.company} onChange={(company) => up(i, { company })} />
            </div>
            <Field label="Когда" value={e.period} onChange={(period) => up(i, { period })} placeholder="Июнь 2025 — август 2025" />
            <Area label="Что входило в работу" value={e.highlights} onChange={(highlights) => up(i, { highlights })} rows={2} placeholder="Например: встреча гостей, до 40 заказов за смену" />
          </Entry>
        ))}
      </ul>
      <Button variant="secondary" icon={Plus} className="self-start" onClick={() => set({ experience: [...cv.experience, { role: "", company: "", period: "", highlights: "" }] })}>Добавить опыт</Button>
    </>
  );
}
function SkillFields({ cv, set }: Fields) {
  const d = useDiscovery();
  const [own, setOwn] = useState("");
  // Сначала навыки выбранных направлений, до 12 подсказок: выбор не должен быть стеной.
  const hints = [...CV_SKILLS].sort((a, b) => Number(b.profs.some((p) => d.directions.includes(p))) - Number(a.profs.some((p) => d.directions.includes(p)))).slice(0, 10).map((s) => s.label);
  const options = [...new Set([...cv.skills, ...hints])];
  const lang = (l: string) => cv.languages.find((x) => x.startsWith(l));
  const add = () => { const v = own.trim(); if (v && !cv.skills.includes(v)) set({ skills: [...cv.skills, v] }); setOwn(""); };
  return (
    <>
      <Chips options={options.map((v) => ({ v, label: v }))} value={cv.skills} onChange={(skills) => set({ skills })} />
      <form className="flex items-end gap-2" onSubmit={(e) => { e.preventDefault(); add(); }}>
        <div className="flex-1"><Field label="Свой навык" value={own} onChange={setOwn} /></div>
        <Button type="submit" variant="secondary" className="h-12" disabled={!own.trim()}>Добавить</Button>
      </form>
      <h3 className="mt-2 text-[13px] font-semibold text-ink-muted">Языки</h3>
      <Chips
        options={CV_LANGS.map((l) => ({ v: l, label: lang(l) ?? l }))}
        value={CV_LANGS.filter((l) => lang(l))}
        onChange={(v) => set({ languages: [...v.map((l) => lang(l) ?? l), ...cv.languages.filter((x) => !CV_LANGS.some((l) => x.startsWith(l)))] })}
      />
      {lang("Английский") && (
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Уровень английского">
          <span className="mr-1 text-[13px] text-ink-muted">Английский:</span>
          {["A2", "B1", "B2", "C1"].map((l) => {
            const on = lang("Английский")!.includes(l);
            return (
              <button key={l} type="button" aria-pressed={on} onClick={() => set({ languages: cv.languages.map((x) => (x.startsWith("Английский") ? `Английский (${l})` : x)) })} className={cx("h-11 min-w-11 rounded-full px-3 text-[14px] font-semibold", on ? "bg-brand-900 text-on-brand" : "bg-surface-muted text-ink")}>
                {l}
              </button>
            );
          })}
        </div>
      )}
    </>
  );
}
