import { useState } from "react";
import type { Application, Vacancy } from "@/domain/types";
import { DEMO_TODAY } from "@/data/org";
import { skillById } from "@/data/skills";
import type { CandidateMatch } from "@/engine/hiring";
import { REJECT_REASONS, stageText } from "@/engine/pipeline";
import { fmtSalary } from "@/engine/talent";
import { useApp } from "@/store/store";
import { Modal } from "@/ui/dialog";
import { Button, cx } from "@/ui/primitives";

const field = "h-11 w-full rounded-[14px] border border-line-strong bg-surface px-3 text-[15px] font-normal";
const area = "w-full rounded-[14px] border border-line-strong bg-surface px-3 py-2.5 text-[15px] leading-snug font-normal";
const label = "flex flex-col gap-1.5 text-[13.5px] font-semibold text-ink";
const plusDays = (n: number) => new Date(Date.parse(DEMO_TODAY + "T00:00:00Z") + n * 86400000).toISOString().slice(0, 10);

interface Base { app: Application; vac: Vacancy; name: string | null; onClose: () => void; onDone: (text: string, matched?: boolean) => void }

/** Приглашение: до трёх вариантов времени, кандидат выберет сам. */
export function InterviewDialog({ app, vac, name, onClose, onDone }: Base) {
  const decide = useApp((s) => s.decideApplication);
  const [format, setFormat] = useState<"online" | "onsite">(app.interview?.format ?? "onsite");
  const [place, setPlace] = useState(app.interview?.place ?? (vac.place ? `${vac.place}, стойка приёма` : ""));
  const [slots, setSlots] = useState<string[]>([`${plusDays(2)}T11:00`, `${plusDays(2)}T16:00`, `${plusDays(3)}T12:00`]);
  const [text, setText] = useState(stageText.invite(name, vac.title));
  const good = [...new Set(slots.filter((x) => /^\d{4}-\d\d-\d\dT\d\d:\d\d/.test(x) && x.slice(0, 10) >= DEMO_TODAY))].sort();
  return (
    <Modal open onOpenChange={(o) => !o && onClose()} wide title="Пригласить на интервью" description="Предложите время, кандидат выберет удобное."
      footer={<>
        <Button variant="secondary" onClick={onClose}>Отмена</Button>
        <Button disabled={!good.length || (format === "onsite" && place.trim().length < 3)} onClick={() => {
          const r = decide(app.id, "interview", { text: text.trim(), interview: { format, date: "", place: place.trim() || undefined, slots: good } });
          onDone("Приглашение отправлено. Кандидат выберет время.", r.matched);
        }}>Отправить приглашение</Button>
      </>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={label}>Формат
          <select value={format} onChange={(e) => setFormat(e.target.value as "online" | "onsite")} className={field}>
            <option value="onsite">Встреча на месте</option>
            <option value="online">Онлайн</option>
          </select>
        </label>
        <label className={label}>{format === "onsite" ? "Где и кого спросить" : "Ссылка на звонок"}
          <input value={place} onChange={(e) => setPlace(e.target.value)} className={field} />
        </label>
        <fieldset className="sm:col-span-2">
          <legend className="mb-1.5 text-[13.5px] font-semibold">Варианты времени</legend>
          <div className="grid gap-2 sm:grid-cols-3">
            {slots.map((x, i) => (
              <input key={i} type="datetime-local" aria-label={`Вариант ${i + 1}`} min={`${DEMO_TODAY}T08:00`} value={x} onChange={(e) => setSlots(slots.map((y, j) => (j === i ? e.target.value : y)))} className={cx(field, "tabular")} />
            ))}
          </div>
        </fieldset>
        <label className={cx(label, "sm:col-span-2")}>Сообщение
          <textarea rows={4} value={text} onChange={(e) => setText(e.target.value.slice(0, 600))} className={area} />
        </label>
      </div>
    </Modal>
  );
}

export function OfferDialog({ app, vac, name, onClose, onDone }: Base) {
  const decide = useApp((s) => s.decideApplication);
  const [salary, setSalary] = useState(app.offer?.salary ?? Math.round((vac.salaryMin + vac.salaryMax) / 20000) * 10000);
  const [start, setStart] = useState(app.offer?.start ?? plusDays(14));
  const [text, setText] = useState(stageText.offer(name, vac.title));
  const low = salary < vac.salaryMin;
  return (
    <Modal open onOpenChange={(o) => !o && onClose()} wide title="Сделать предложение" description={`${vac.title}, ${vac.place}`}
      footer={<>
        <Button variant="secondary" onClick={onClose}>Отмена</Button>
        <Button disabled={!(salary > 0) || start < DEMO_TODAY} onClick={() => {
          const r = decide(app.id, "offer", { text: text.trim(), offer: { salary, start } });
          onDone("Предложение отправлено.", r.matched);
        }}>Отправить предложение</Button>
      </>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={label}>Оплата в месяц, ₸
          <input type="number" step={10000} min={0} value={salary || ""} onChange={(e) => setSalary(Number(e.target.value))} className={cx(field, "tabular")} />
          <span className={cx("text-[13px] font-normal", low ? "text-warning" : "text-ink-muted")}>{low ? "Ниже, чем в вакансии: " : "В вакансии "}{fmtSalary(vac)}</span>
        </label>
        <label className={label}>Первый день
          <input type="date" min={DEMO_TODAY} value={start} onChange={(e) => setStart(e.target.value)} className={cx(field, "tabular")} />
        </label>
        <label className={cx(label, "sm:col-span-2")}>Сообщение
          <textarea rows={4} value={text} onChange={(e) => setText(e.target.value.slice(0, 600))} className={area} />
        </label>
      </div>
    </Modal>
  );
}

export function RejectDialog({ app, vac, name, onClose, onDone }: Base) {
  const decide = useApp((s) => s.decideApplication);
  const base = stageText.reject(name, vac.title);
  const [text, setText] = useState(base);
  const [why, setWhy] = useState<string | null>(null);
  return (
    <Modal open onOpenChange={(o) => !o && onClose()} title="Отказать" description="Кандидат получит этот текст. Причина помогает ему двигаться дальше."
      footer={<>
        <Button variant="secondary" onClick={onClose}>Отмена</Button>
        <Button variant="danger" disabled={!text.trim()} onClick={() => { decide(app.id, "rejected", { text: text.trim() }); onDone("Ответ отправлен."); }}>Отправить отказ</Button>
      </>}>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Причина">
        {REJECT_REASONS.map((r) => (
          <button key={r.label} type="button" aria-pressed={why === r.label} onClick={() => { setWhy(r.label); setText(`${name ? `${name}, с` : "С"}пасибо за отклик на вакансию «${vac.title}». ${r.text}`); }}
            className={cx("min-h-11 rounded-full px-4 text-[14px] font-semibold", why === r.label ? "bg-brand-900 text-on-brand" : "bg-surface-muted text-ink")}>{r.label}</button>
        ))}
      </div>
      <label className={cx(label, "mt-4")}>Ответ
        <textarea rows={5} value={text} onChange={(e) => setText(e.target.value.slice(0, 600))} className={area} />
      </label>
    </Modal>
  );
}

/** Кандидат ответил вне Guestra: руководитель отмечает договорённость, а не решает за человека. */
export function SlotDialog({ app, onClose, onDone }: Pick<Base, "app" | "onClose" | "onDone">) {
  const confirm = useApp((s) => s.confirmInterview);
  const [slot, setSlot] = useState(app.interview?.slots?.[0] ?? `${plusDays(2)}T11:00`);
  return (
    <Modal open onOpenChange={(o) => !o && onClose()} title="Отметить время" description="Если вы договорились по телефону или в чате."
      footer={<Button disabled={!slot} onClick={() => { confirm(app.id, slot.slice(0, 16), "employer"); onDone("Время интервью отмечено."); }}>Сохранить</Button>}>
      <label className={label}>Дата и время
        <input type="datetime-local" min={`${DEMO_TODAY}T08:00`} value={slot} onChange={(e) => setSlot(e.target.value)} className={cx(field, "tabular")} />
      </label>
    </Modal>
  );
}

export function HireDialog({ app, vac, match, display, internal, onClose, onHired }: { app: Application; vac: Vacancy; match: CandidateMatch; display: string; internal: boolean; onClose: () => void; onHired: (personId: string | null) => void }) {
  const hire = useApp((s) => s.hireApplication);
  const [picked, setPicked] = useState(match.programs.map((p) => p.id));
  return (
    <Modal open onOpenChange={(o) => !o && onClose()} title={`Приём · ${display}`}
      description={internal ? `Сотрудник переходит на роль «${match.role.title}». Подтверждённые навыки засчитываются.` : `Появится сотрудник на адаптации: ${match.role.title}, ${vac.place}. Подтверждённые навыки заново не оцениваются.`}
      footer={<>
        <Button variant="secondary" onClick={onClose}>Отмена</Button>
        <Button onClick={() => onHired(hire(app.id, picked))}>Принять на работу</Button>
      </>}>
      {match.programs.length === 0 ? (
        <p className="text-[14px] text-ink-muted">Все требования роли подтверждены, обучение не требуется.</p>
      ) : (
        <fieldset className="flex flex-col gap-2.5 text-[14px]">
          <legend className="mb-2 font-semibold">Обучение на первые две недели</legend>
          {match.programs.map((p) => (
            <label key={p.id} className="flex items-start gap-2.5">
              <input type="checkbox" className="mt-0.5 size-4 accent-[var(--color-brand-900)]" checked={picked.includes(p.id)} onChange={() => setPicked(picked.includes(p.id) ? picked.filter((x) => x !== p.id) : [...picked, p.id])} />
              <span>
                <span className="font-semibold">{p.title}</span>
                <span className="block text-[13px] text-ink-muted">закрывает: {p.skillIds.filter((k) => match.gaps.some((g) => g.skillId === k)).map((k) => skillById[k].name.replace(/^./, (x) => x.toLowerCase())).join(", ")}</span>
              </span>
            </label>
          ))}
        </fieldset>
      )}
    </Modal>
  );
}
