import { useState } from "react";
import { HARD, HELPED, HELP_LINES, MOODS, OCCASIONS, SCALES, type OccasionId } from "@/data/wellbeing";
import { needsSupport, weekDone, type CheckIn } from "@/engine/wellbeing";
import { Drawer } from "@/ui/dialog";
import { useDesktop } from "@/features/path/TreePage";
import { Button, ButtonLink, cx } from "@/ui/primitives";
import { X } from "@/ui/icons";
import { useWellbeing } from "./wellbeingStore";

/** Чек-ин в панели: эмодзи обязательно, остальное по желанию. */
export function CheckInDrawer({ open, onClose, mood }: { open: boolean; onClose: () => void; mood?: number }) {
  const desktop = useDesktop();
  return (
    <Drawer open={open} onOpenChange={(o) => !o && onClose()} title="Отметить самочувствие" side={desktop ? "right" : "bottom"}>
      {open && <Form initialMood={mood} onClose={onClose} />}
    </Drawer>
  );
}

function Form({ initialMood, onClose }: { initialMood?: number; onClose: () => void }) {
  const save = useWellbeing((s) => s.save);
  const entries = useWellbeing((s) => s.entries);
  const [prev] = useState(() => weekDone(entries, Date.now()));
  const [occasion, setOccasion] = useState<OccasionId>("week");
  const [v, setV] = useState<Omit<CheckIn, "id" | "at" | "occasion">>(() => ({ mood: initialMood ?? prev?.mood ?? 0, team: prev?.team, satisfaction: prev?.satisfaction, helped: prev?.helped ?? [], hard: prev?.hard ?? [], note: prev?.note }));
  const [saved, setSaved] = useState(false);

  // Неделя редактируется, событие всегда новое.
  const pick = (id: OccasionId) => {
    setOccasion(id);
    const from = id === "week" ? prev : undefined;
    setV({ mood: from?.mood ?? v.mood, team: from?.team, satisfaction: from?.satisfaction, helped: from?.helped ?? [], hard: from?.hard ?? [], note: from?.note });
  };
  const toggle = (k: "helped" | "hard", x: string) => setV({ ...v, [k]: v[k].includes(x) ? v[k].filter((y) => y !== x) : [...v[k], x] });

  if (saved) return <Done onClose={onClose} />;
  return (
    <form
      className="flex flex-col gap-6 p-5 sm:p-6"
      onSubmit={(e) => {
        e.preventDefault();
        if (!v.mood) return;
        save({ occasion, ...v });
        setSaved(true);
      }}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-[24px] leading-tight font-bold tracking-tight">{OCCASIONS.find((o) => o.id === occasion)!.ask}</h2>
          <p className="mt-1 text-[13.5px] text-ink-subtle">Видишь только ты. Обязательно лишь эмодзи.</p>
        </div>
        <button type="button" onClick={onClose} aria-label="Закрыть" className="grid size-9 shrink-0 place-items-center rounded-full bg-surface-muted text-ink">
          <X className="size-4.5" />
        </button>
      </div>

      <Chips label="О чём" options={OCCASIONS.map((o) => o.label)} on={(x) => x === OCCASIONS.find((o) => o.id === occasion)!.label} toggle={(x) => pick(OCCASIONS.find((o) => o.label === x)!.id)} />

      <div role="group" aria-label="Настроение" className="grid grid-cols-5 gap-1">
        {MOODS.map((m) => (
          <button key={m.v} type="button" aria-pressed={v.mood === m.v} onClick={() => setV({ ...v, mood: m.v })} className={cx("flex flex-col items-center gap-1 rounded-[18px] py-2.5 transition-[background-color,transform] active:scale-95", v.mood === m.v ? "bg-accent-soft ring-2 ring-accent" : "hover:bg-surface-muted")}>
            <span aria-hidden className="text-[30px] leading-none">{m.emoji}</span>
            <span className="text-[11.5px] font-semibold text-ink-muted">{m.label}</span>
          </button>
        ))}
      </div>

      {SCALES.map((sc) => (
        <div key={sc.id} role="group" aria-label={sc.label}>
          <p className="mb-2 text-[14px] font-bold">{sc.label} <span className="font-normal text-ink-subtle">1 — плохо, 5 — отлично</span></p>
          <div className="grid grid-cols-5 gap-1.5">
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} type="button" aria-pressed={v[sc.id] === n} onClick={() => setV({ ...v, [sc.id]: v[sc.id] === n ? undefined : n })} className={cx("h-11 rounded-full text-[15px] font-semibold tabular-nums", v[sc.id] === n ? "bg-brand-900 text-on-brand" : "bg-surface-muted text-ink")}>
                {n}
              </button>
            ))}
          </div>
        </div>
      ))}

      <Chips label="Что помогало" options={HELPED} on={(x) => v.helped.includes(x)} toggle={(x) => toggle("helped", x)} />
      <Chips label="Что мешало" options={Object.keys(HARD)} on={(x) => v.hard.includes(x)} toggle={(x) => toggle("hard", x)} />

      <label className="block">
        <span className="mb-2 block text-[14px] font-bold">Своими словами <span className="font-normal text-ink-subtle">по желанию</span></span>
        <textarea value={v.note ?? ""} onChange={(e) => setV({ ...v, note: e.target.value })} maxLength={500} rows={3} className="w-full resize-none rounded-[16px] bg-surface-muted p-3 text-[15px] text-ink outline-none focus-visible:ring-3 focus-visible:ring-accent" />
      </label>

      <div className="sticky bottom-0 -mx-5 -mb-5 bg-surface/90 p-5 pt-3 backdrop-blur-xl sm:-mx-6 sm:-mb-6 sm:p-6 sm:pt-3">
        <Button type="submit" size="lg" className="w-full" disabled={!v.mood}>Сохранить</Button>
      </div>
    </form>
  );
}

function Chips({ label, options, on, toggle }: { label: string; options: string[]; on: (x: string) => boolean; toggle: (x: string) => void }) {
  return (
    <div role="group" aria-label={label}>
      <p className="mb-2 text-[14px] font-bold">{label}</p>
      <div className="flex flex-wrap gap-2">
        {options.map((x) => (
          <button key={x} type="button" aria-pressed={on(x)} onClick={() => toggle(x)} className={cx("min-h-10 rounded-full px-3.5 text-[14px] font-semibold transition-colors", on(x) ? "bg-brand-900 text-on-brand" : "bg-surface-muted text-ink")}>
            {x}
          </button>
        ))}
      </div>
    </div>
  );
}

function Done({ onClose }: { onClose: () => void }) {
  const entries = useWellbeing((s) => s.entries);
  const last = entries[entries.length - 1];
  const support = needsSupport(entries);
  const tip = last?.hard.map((x) => HARD[x]?.tip).find(Boolean);
  return (
    <div role="status" className="flex flex-col gap-4 p-6">
      <h2 className="font-display text-[24px] leading-tight font-bold tracking-tight">{last && last.mood <= 2 ? "Спасибо, что сказал(а) честно" : "Записано. Спасибо"}</h2>
      {support && <HelpLines lead={support === "crisis" ? "Не нужно справляться в одиночку. Позвони прямо сейчас:" : "Уже две тяжёлые отметки подряд. Поговори с наставником или близким, а если трудно — позвони:"} />}
      {tip && support !== "crisis" && <p className="rounded-[18px] bg-surface-muted p-4 text-[15px] leading-snug">{tip}</p>}
      <div className="flex flex-wrap gap-2">
        <ButtonLink to="/wellbeing" onClick={onClose}>Мой отчёт</ButtonLink>
        <Button variant="secondary" onClick={onClose}>Закрыть</Button>
      </div>
    </div>
  );
}

export function HelpLines({ lead }: { lead: string }) {
  return (
    <div className="rounded-[18px] bg-accent-soft p-4">
      <p className="text-[14.5px] font-semibold">{lead}</p>
      <ul className="mt-2 flex flex-col gap-1.5">
        {HELP_LINES.map((h) => (
          <li key={h.number} className="flex items-baseline gap-3">
            <a href={`tel:${h.number}`} className="font-display text-[22px] font-bold tabular-nums underline underline-offset-4">{h.number}</a>
            <span className="text-[13.5px] text-ink-muted">{h.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
