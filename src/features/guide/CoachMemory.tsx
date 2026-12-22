import { useState } from "react";
import { Link } from "react-router";
import { usePath } from "../path/pathStore";
import { GOALS, FIELDS, INTERESTS, LANGUAGES, LANG_LEVELS, STATUS_OPTIONS, YEARS } from "@/data/paths";
import { Button, cx } from "@/ui/primitives";
import { WaterOrb } from "@/ui/WaterOrb";
import { Modal } from "@/ui/dialog";
import { coachFacts } from "./memory";

type Context = "path" | "learning" | "jobs" | "profile" | "guide";
export function CoachMemory({ context = "profile", className }: { context?: Context; className?: string }) {
  const path = usePath();
  const f = coachFacts(path);
  const [open, setOpen] = useState(false);
  const headline = context === "jobs" ? f.goals.join(" · ") : context === "learning" ? [f.roles[0], f.field].filter(Boolean).join(" · ") : [f.roles[0], f.goals[0], f.interests[0]].filter(Boolean).join(" · ");
  return <>
    <button type="button" onClick={() => setOpen(true)} className={cx("group flex w-full items-center gap-3 rounded-[20px] bg-surface p-2.5 text-left shadow-card hover:bg-surface-sunken", className)}>
      <WaterOrb size={38} interactive={false} />
      <span className="min-w-0 flex-1">
        <span className="block text-[13.5px] font-semibold text-ink">Coach знает о тебе</span>
        <span className="block truncate text-[12.5px] text-ink-muted">{headline || "Добавь цели и интересы"}</span>
      </span>
      <span className="shrink-0 pr-1 text-[13px] font-semibold text-brand-900">Изменить</span>
    </button>
    <Modal open={open} onOpenChange={setOpen} title="Что знает Coach" wide>
      {open && <MemoryEditor onDone={() => setOpen(false)} />}
    </Modal>
  </>;
}

function MemoryEditor({ onDone }: { onDone: () => void }) {
  const path = usePath();
  const [goals, setGoals] = useState(path.portrait.goals);
  const [interests, setInterests] = useState(path.portrait.interests.join(", "));
  const [field, setField] = useState(path.portrait.field ?? "");
  const [institution, setInstitution] = useState(path.portrait.institution ?? "");
  const [tempo, setTempo] = useState(path.portrait.tempo);
  const [status, setStatus] = useState(path.portrait.status ?? "");
  const [year, setYear] = useState(path.portrait.year ?? "");
  const [languages, setLanguages] = useState(path.portrait.languages);
  const f = coachFacts(path);
  const input = "w-full rounded-xl border border-line bg-surface p-3 text-[14px] text-ink";
  return <form className="space-y-5" onSubmit={(e) => {
    e.preventDefault();
    const normalizedInterests = interests.split(",").map((x) => x.trim()).filter(Boolean).map((x) => INTERESTS.find((i) => i.toLocaleLowerCase("ru") === x.toLocaleLowerCase("ru")) ?? x);
    const normalizedField = FIELDS.find((i) => i.toLocaleLowerCase("ru") === field.trim().toLocaleLowerCase("ru")) ?? field.trim();
    path.setPortrait({ goals, interests: [...new Set(normalizedInterests)].slice(0, 12), field: normalizedField || undefined, institution: institution.trim() || undefined, tempo, status: status || undefined, year: year || undefined, languages });
    onDone();
  }}>
    <p className="text-[14px] text-ink-muted">Эти ответы сохранены только на этом устройстве и не передаются работодателям. Изменения не сбрасывают путь и оценки.</p>
    {f.roles.length > 0 && <div className="rounded-xl bg-surface-muted p-3 text-[14px]"><strong className="text-ink">Твой путь: </strong>{f.roles.join(", ")} <Link onClick={onDone} to="/path/role" className="ml-2 font-semibold text-brand-900 underline">Настроить</Link></div>}
    <fieldset><legend className="mb-2 text-[14px] font-semibold text-ink">Цели</legend><div className="flex flex-wrap gap-2">{GOALS.map((g) => <button type="button" key={g.v} aria-pressed={goals.includes(g.v)} onClick={() => setGoals((v) => v.includes(g.v) ? v.filter((x) => x !== g.v) : [...v, g.v])} className={cx("rounded-full px-3 py-2 text-[13px] font-semibold", goals.includes(g.v) ? "bg-brand-900 text-on-brand" : "bg-surface-muted text-ink-muted")}>{g.label}</button>)}</div></fieldset>
    <label className="block space-y-1 text-[14px] font-semibold text-ink">Интересы <input className={input} value={interests} maxLength={240} onChange={(e) => setInterests(e.target.value)} placeholder="Языки, путешествия, фото" /></label>
    <label className="block space-y-1 text-[14px] font-semibold text-ink">Направление учёбы <input className={input} list="coach-fields" value={field} maxLength={100} onChange={(e) => setField(e.target.value)} /><datalist id="coach-fields">{FIELDS.map((f)=><option key={f} value={f}/>)}</datalist></label>
    <label className="block space-y-1 text-[14px] font-semibold text-ink">Учебное заведение <input className={input} value={institution} maxLength={100} onChange={(e) => setInstitution(e.target.value)} /></label>
    <fieldset><legend className="mb-2 text-[14px] font-semibold text-ink">Удобный темп</legend><div className="flex flex-wrap gap-2">{[{v: 20, label:"Спокойно"}, {v:50,label:"Умеренно"}, {v:80,label:"Активно"}, {v:undefined,label:"Не задан"}].map((t) => { const selected = t.v === undefined ? tempo === undefined : tempo !== undefined && (tempo < 35 ? 20 : tempo > 65 ? 80 : 50) === t.v; return <button key={t.label} type="button" aria-pressed={selected} onClick={() => setTempo(t.v)} className={cx("rounded-full px-3 py-2 text-[13px] font-semibold", selected ? "bg-brand-900 text-on-brand" : "bg-surface-muted text-ink-muted")}>{t.label}</button>})}</div></fieldset>
    <details className="rounded-[16px] bg-surface-muted p-3">
      <summary className="cursor-pointer text-[14px] font-semibold text-ink">Учёба и языки</summary>
      <div className="mt-3 space-y-3">
        <label className="block space-y-1 text-[14px] font-semibold text-ink">Сейчас <select className={input} value={status} onChange={(e)=>setStatus(e.target.value)}><option value="">Не задано</option>{STATUS_OPTIONS.map((x)=><option key={x.v} value={x.v}>{x.label}</option>)}</select></label>
        <label className="block space-y-1 text-[14px] font-semibold text-ink">Курс <select className={input} value={year} onChange={(e)=>setYear(e.target.value)}><option value="">Не задан</option>{YEARS.map((y)=><option key={y}>{y}</option>)}</select></label>
        {LANGUAGES.map((l)=><label key={l.v} className="flex flex-wrap items-center justify-between gap-2 text-[14px] font-semibold text-ink">{l.label}<select className="rounded-lg bg-surface px-3 py-2" value={languages.find((x)=>x.code===l.v)?.level ?? ""} onChange={(e)=>{const v=e.target.value;setLanguages((old)=>[...old.filter((x)=>x.code!==l.v),...(v===""?[]:[{code:l.v,level:Number(v)}])]);}}><option value="">Не указан</option>{LANG_LEVELS.map((label,i)=><option key={label} value={i}>{label}</option>)}</select></label>)}
      </div>
    </details>
    <Link onClick={onDone} to="/skills/visibility" className="block text-[14px] font-semibold text-brand-900 underline">Отдельно: условия поиска и видимость для компаний</Link>
    <div className="sticky bottom-[-24px] -mx-6 -mb-6 border-t border-line bg-surface px-6 pb-6 pt-3">
      <Button type="submit" className="w-full">Сохранить изменения</Button>
    </div>
  </form>;
}