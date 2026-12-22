import { DOCS, type DocId } from "@/data/documents";
import { useState } from "react";
import type { PerkKey, Vacancy } from "@/domain/types";
import { roleProfiles, sites } from "@/data/org";
import { skillById } from "@/data/skills";
import { PROF_DETAILS, detailsOf } from "@/data/vacancyDetails";
import { payRange } from "@/engine/pipeline";
import { profOfVacancy } from "@/engine/profOfVacancy";
import { EMPLOYMENT_LABEL, PERK_KEYS, PERK_LABEL, SCHEDULE_OPTIONS, fmtSalary } from "@/engine/talent";
import { useApp } from "@/store/store";
import { Modal } from "@/ui/dialog";
import { Button, cx } from "@/ui/primitives";

const field = "h-11 w-full rounded-[14px] border border-line-strong bg-surface px-3 text-[15px] font-normal";
const label = "flex flex-col gap-1.5 text-[13.5px] font-semibold text-ink";
const PHOTOS: Record<string, string[]> = {
  fo: ["photos/stock-reception-lobby", "photos/stock-reception-desk", "photos/stock-reception-warm", "photos/front-desk-talk"],
  res: ["photos/stock-reservations-headset", "jobs/laptops", "photos/crm-desk", "jobs/notes-meeting"],
  fb: ["photos/restaurant-welcome", "jobs/waitress-window", "jobs/bar-service", "jobs/street-terrace"],
  hk: ["photos/stock-housekeeping-bed", "photos/stock-housekeeping-towels", "photos/room-check", "jobs/room-violet"],
  ops: ["photos/shift-briefing", "photos/stock-ballroom", "jobs/planning", "jobs/team-talk"],
};
const lines = (s: string) => s.split("\n").map((x) => x.trim()).filter(Boolean);

/** Создать или изменить вакансию. Обязанности подставляются по роли, руководитель правит. */
export function VacancyEditor({ vacancy, onClose, onSaved }: { vacancy?: Vacancy; onClose: () => void; onSaved: (id: string) => void }) {
  const create = useApp((x) => x.createVacancy);
  const update = useApp((x) => x.updateVacancy);
  const all = useApp((x) => x.vacancies);
  const [title, setTitle] = useState(vacancy?.title ?? "");
  const [roleId, setRoleId] = useState(vacancy?.roleProfileId ?? "rp-fb");
  const [siteId, setSiteId] = useState(vacancy?.siteId ?? "city");
  const [min, setMin] = useState(vacancy?.salaryMin ?? 300000);
  const [max, setMax] = useState(vacancy?.salaryMax ?? 380000);
  const [schedule, setSchedule] = useState(vacancy?.schedule ?? "2/2");
  const [employment, setEmployment] = useState<Vacancy["employment"]>(vacancy?.employment ?? "full");
  const [startWhen, setStartWhen] = useState(vacancy?.startWhen ?? "по договорённости");
  const [perks, setPerks] = useState<PerkKey[]>(vacancy?.perks ?? ["official", "meals"]);
  const [requires, setRequires] = useState<DocId[]>(vacancy?.requires ?? []);
  const [trains, setTrains] = useState(vacancy?.trains ?? true);
  const [internal, setInternal] = useState(!!vacancy?.internal);
  const [summary, setSummary] = useState(vacancy?.summary ?? "");
  const site = sites.find((x) => x.id === siteId) ?? sites[0];
  const role = roleProfiles.find((r) => r.id === roleId)!;
  const draft = PROF_DETAILS[profOfVacancy({ title: role.title, roleProfileId: roleId })];
  const start = vacancy ? detailsOf(vacancy) : null;
  // null — руководитель ещё не правил: показываем обычное описание для выбранной роли.
  const [duties, setDuties] = useState<string | null>(start ? start.duties.join("\n") : null);
  const [must, setMust] = useState<string | null>(start ? start.must.join("\n") : null);
  const [nice, setNice] = useState<string | null>(start ? start.nice.join("\n") : null);
  const pool = PHOTOS[role.departmentId] ?? PHOTOS.ops;
  const urls = [...new Set([...(vacancy ? [vacancy.photo] : []), ...pool.map((p) => `/assets/${p}.webp`)])].slice(0, 4);
  const [photo, setPhoto] = useState<string | null>(vacancy?.photo ?? null);
  const pic = photo && urls.includes(photo) ? photo : urls[0];
  const pay = payRange({ id: vacancy?.id ?? "", title: title || role.title, roleProfileId: roleId } as Vacancy, all);
  const missing = title.trim().length < 3 ? "Добавьте название" : !(min > 0) || max < min ? "Проверьте оплату: «до» не меньше, чем «от»" : summary.trim().length < 11 ? "Коротко опишите работу" : null;
  const [tried, setTried] = useState(false);

  const save = () => {
    setTried(true);
    if (missing) return;
    const v = {
      title: title.trim(), roleProfileId: roleId, siteId, departmentId: role.departmentId, place: site.name, city: site.city,
      shift: vacancy && vacancy.schedule === schedule ? vacancy.shift : schedule, schedule, salary: `${min}–${max} ₸`, salaryMin: min, salaryMax: max,
      requires: requires.length ? requires : undefined, perks, trains, employment, startWhen: startWhen.trim() || "по договорённости", summary: summary.trim(), photo: pic, internal: internal || undefined,
      details: { duties: lines(duties ?? draft.duties.join("\n")), must: lines(must ?? draft.must.join("\n")), nice: lines(nice ?? draft.nice.join("\n")) },
    };
    if (vacancy) { update(vacancy.id, v); onSaved(vacancy.id); }
    else onSaved(create({ employerId: "emp-gh", ...v }));
  };
  const text = (t: string, value: string, set: (v: string) => void, rows: number) => (
    <label className={cx(label, "sm:col-span-2")}>{t}
      <textarea rows={rows} value={value} onChange={(e) => set(e.target.value)} className="w-full rounded-[14px] border border-line-strong bg-surface px-3 py-2.5 text-[15px] leading-snug font-normal" />
    </label>
  );
  return (
    <Modal open onOpenChange={(o) => !o && onClose()} wide title={vacancy ? "Изменить вакансию" : "Новая вакансия"} description="Обязанности и требования уже заполнены по роли, поправьте под себя."
      footer={<>
        {tried && missing && <p role="alert" className="mr-auto self-center text-[14px] font-semibold text-danger">{missing}</p>}
        <Button variant="secondary" onClick={onClose}>Отмена</Button>
        <Button onClick={save}>{vacancy ? "Сохранить" : "Опубликовать"}</Button>
      </>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={cx(label, "sm:col-span-2")}>Название
          <input value={title} onChange={(e) => setTitle(e.target.value.slice(0, 80))} placeholder="Например: Супервайзер зала" className={field} />
        </label>
        <label className={label}>Роль
          <select value={roleId} onChange={(e) => { setRoleId(e.target.value); setDuties(null); setMust(null); setNice(null); setPhoto(null); }} className={field}>{roleProfiles.map((r) => <option key={r.id} value={r.id}>{r.title}</option>)}</select>
        </label>
        <label className={label}>Объект
          <select value={siteId} onChange={(e) => setSiteId(e.target.value)} className={field}>{sites.map((x) => <option key={x.id} value={x.id}>{x.name}, {x.city}</option>)}</select>
        </label>
        <label className={label}>Оплата от, ₸<input type="number" step={10000} value={min || ""} onChange={(e) => setMin(Number(e.target.value))} className={cx(field, "tabular")} /></label>
        <label className={label}>до, ₸<input type="number" step={10000} value={max || ""} onChange={(e) => setMax(Number(e.target.value))} className={cx(field, "tabular")} /></label>
        {pay && <p className="-mt-2 text-[13.5px] text-ink-muted sm:col-span-2">В похожих вакансиях обычно {fmtSalary({ salaryMin: pay.min, salaryMax: pay.max })}.</p>}
        <label className={label}>График
          <select value={schedule} onChange={(e) => setSchedule(e.target.value)} className={field}>{[...new Set([schedule, ...SCHEDULE_OPTIONS])].map((x) => <option key={x}>{x}</option>)}</select>
        </label>
        <label className={label}>Тип работы
          <select value={employment} onChange={(e) => setEmployment(e.target.value as Vacancy["employment"])} className={field}>{Object.entries(EMPLOYMENT_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        </label>
        <label className={cx(label, "sm:col-span-2")}>Когда выходить<input value={startWhen} onChange={(e) => setStartWhen(e.target.value.slice(0, 60))} className={field} /></label>
        {text("Коротко о работе", summary, setSummary, 3)}
        {text("Что делать, по строке на пункт", duties ?? draft.duties.join("\n"), setDuties, 5)}
        {text("Что важно", must ?? draft.must.join("\n"), setMust, 3)}
        {text("Будет плюсом", nice ?? draft.nice.join("\n"), setNice, 2)}
        <fieldset className="sm:col-span-2">
          <legend className="mb-2 text-[13.5px] font-semibold">Условия</legend>
          <div className="flex flex-wrap gap-2">
            {PERK_KEYS.map((p) => <button key={p} type="button" aria-pressed={perks.includes(p)} onClick={() => setPerks(perks.includes(p) ? perks.filter((x) => x !== p) : [...perks, p])} className={cx("min-h-11 rounded-full px-3.5 text-[14px] font-semibold", perks.includes(p) ? "bg-brand-900 text-on-brand" : "bg-surface-muted text-ink-muted")}>{PERK_LABEL[p]}</button>)}
          </div>
        </fieldset>
        <fieldset className="sm:col-span-2">
          <legend className="text-[13.5px] font-semibold">Справки для отклика</legend>
          <p className="mt-0.5 mb-2 text-[13.5px] text-ink-muted">Просите только то, что требуется для этой работы. Без них кандидат не сможет откликнуться.</p>
          <div className="flex flex-wrap gap-2">
            {DOCS.map((d) => <button key={d.id} type="button" aria-pressed={requires.includes(d.id)} onClick={() => setRequires(requires.includes(d.id) ? requires.filter((x) => x !== d.id) : [...requires, d.id])} className={cx("min-h-11 rounded-full px-3.5 text-[14px] font-semibold", requires.includes(d.id) ? "bg-brand-900 text-on-brand" : "bg-surface-muted text-ink-muted")}>{d.title}</button>)}
          </div>
        </fieldset>
        <fieldset className="sm:col-span-2">
          <legend className="mb-2 text-[13.5px] font-semibold">Фото</legend>
          <div className="grid grid-cols-4 gap-2">
            {urls.map((u, i) => <button key={u} type="button" aria-pressed={pic === u} aria-label={`Фото ${i + 1}`} onClick={() => setPhoto(u)} className={cx("aspect-[4/3] overflow-hidden rounded-[14px]", pic === u && "ring-3 ring-accent ring-offset-2 ring-offset-surface")}><img src={u} alt="" className="size-full object-cover" /></button>)}
          </div>
        </fieldset>
        <label className="flex min-h-11 items-center gap-2.5 text-[14.5px] font-semibold"><input type="checkbox" checked={trains} onChange={(e) => setTrains(e.target.checked)} className="size-4 accent-[var(--color-brand-900)]" />Готовы обучать</label>
        <label className="flex min-h-11 items-center gap-2.5 text-[14.5px] font-semibold"><input type="checkbox" checked={internal} onChange={(e) => setInternal(e.target.checked)} className="size-4 accent-[var(--color-brand-900)]" />Только для сотрудников сети</label>
        <p className="text-[13.5px] text-ink-muted sm:col-span-2">Навыки, которые Guestra проверит: {role.requiredSkillIds.map((k) => skillById[k].name.replace(/^./, (x) => x.toLowerCase())).join(", ")}.</p>
      </div>
    </Modal>
  );
}
