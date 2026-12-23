import { locale } from "@/i18n/runtime";
import { useState } from "react";
import { EXERCISES, MOODS, OCCASIONS } from "@/data/wellbeing";
import { needsSupport, report, talkDraft, weekDone } from "@/engine/wellbeing";
import { Button, cx } from "@/ui/primitives";
import { ChevronDown, Trash2 } from "@/ui/icons";
import { Breath } from "./Breath";
import { CheckInDrawer, HelpLines } from "./CheckInForm";
import { useWellbeing } from "./wellbeingStore";

const day = (iso: string) => new Date(iso).toLocaleDateString(locale, { day: "numeric", month: "short" });
const emoji = (n: number) => MOODS[n - 1].emoji;

/** «Самочувствие»: отметки, отчёт из них, подготовка к разговору и упражнения. */
export function WellbeingPage() {
  const { entries, remove } = useWellbeing();
  const [open, setOpen] = useState(false);
  const r = report(entries);
  const draft = talkDraft(entries);
  const support = needsSupport(entries);
  const done = weekDone(entries, Date.now());

  return (
    <div className="mx-auto w-full max-w-[760px] pb-16">
      <h1 className="font-display text-[34px] leading-[1.05] font-bold tracking-tight sm:text-[44px]">Самочувствие</h1>
      <p className="mt-2 max-w-[52ch] text-[15px] text-ink-muted">Короткая отметка раз в неделю помогает пройти адаптацию. Записи видишь только ты.</p>
      <div className="mt-4">
        <Button size="lg" onClick={() => setOpen(true)}>{done ? "Изменить или добавить событие" : "Отметить неделю"}</Button>
      </div>
      {support && <div className="mt-5"><HelpLines lead={support === "crisis" ? "Не нужно справляться в одиночку. Позвони прямо сейчас:" : "Две тяжёлые отметки подряд. Поговори с наставником или близким, а если трудно — позвони:"} /></div>}

      <Section title="Отчёт">
        {!r.recent.length ? (
          <p className="text-[15px] text-ink-subtle">Нет данных — отчёт появится после первой отметки.</p>
        ) : (
          <>
            <ol className="flex flex-wrap gap-2" aria-label="Настроение по отметкам">
              {r.recent.map((e) => (
                <li key={e.id} className="flex min-w-14 flex-col items-center rounded-[16px] bg-surface px-2 py-2 shadow-card">
                  <span role="img" aria-label={MOODS[e.mood - 1].label} className="text-[24px]">{emoji(e.mood)}</span>
                  <span className="text-[12px] text-ink-subtle">{day(e.at)}</span>
                </li>
              ))}
            </ol>
            <dl className="mt-4 grid grid-cols-3 gap-3">
              {([["Настроение", r.mood], ["Коллеги", r.team], ["Работа", r.satisfaction]] as const).map(([k, x]) => (
                <div key={k}>
                  <dt className="text-[13px] text-ink-subtle">{k}</dt>
                  <dd className="font-display text-[22px] font-bold tabular-nums">{x === null ? <span className="text-[15px] font-semibold text-ink-subtle">нет данных</span> : `${String(x).replace(".", ",")} из 5`}</dd>
                </div>
              ))}
            </dl>
            <Top label="Чаще помогает" items={r.helped} />
            <Top label="Чаще мешает" items={r.hard} />
          </>
        )}
      </Section>

      <Section title="Подготовиться к разговору с наставником">
        {draft ? <Talk key={draft} draft={draft} /> : <p className="text-[15px] text-ink-subtle">Отметь неделю — соберу черновик из выбранных кнопок.</p>}
      </Section>

      <Section title="Выдохнуть за минуту">
        <Breath />
      </Section>

      <Section title="Готовые шаги">
        {EXERCISES.map((x) => (
          <details key={x.id} className="group border-b border-line py-1">
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 text-[16px] font-semibold">
              {x.title}
              <ChevronDown className="size-5 text-ink-subtle transition-transform group-open:rotate-180" aria-hidden />
            </summary>
            <ol className="list-decimal pb-3 pl-5 text-[15px] leading-relaxed text-ink-muted">
              {x.steps.map((s) => <li key={s}>{s}</li>)}
            </ol>
          </details>
        ))}
      </Section>

      {entries.length > 0 && (
        <Section title="Мои записи">
          <ul className="flex flex-col">
            {[...entries].reverse().map((e) => (
              <li key={e.id} className="flex items-start gap-3 border-b border-line py-3">
                <span role="img" aria-label={MOODS[e.mood - 1].label} className="text-[24px]">{emoji(e.mood)}</span>
                <div className="min-w-0 flex-1">
                  <p className="text-[14.5px] font-semibold">{OCCASIONS.find((o) => o.id === e.occasion)!.label} · {day(e.at)}</p>
                  {[...e.helped, ...e.hard].length > 0 && <p className="text-[13.5px] text-ink-muted">{[...e.helped, ...e.hard].join(", ")}</p>}
                  {e.note && <p className="mt-1 text-[14.5px] break-words whitespace-pre-line">{e.note}</p>}
                </div>
                <button type="button" onClick={() => remove(e.id)} aria-label={`Удалить запись за ${day(e.at)}`} className="grid size-9 shrink-0 place-items-center rounded-full text-ink-subtle hover:bg-surface-muted hover:text-ink">
                  <Trash2 className="size-4" />
                </button>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section title="Если тяжело">
        <p className="mb-3 text-[14px] text-ink-muted">Это не диагностика и не замена специалиста.</p>
        <HelpLines lead="Бесплатные номера в Казахстане:" />
      </Section>

      <CheckInDrawer open={open} onClose={() => setOpen(false)} />
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-10">
      <h2 className="mb-3 font-display text-[22px] font-bold tracking-tight text-balance">{title}</h2>
      {children}
    </section>
  );
}

function Top({ label, items }: { label: string; items: [string, number][] }) {
  if (!items.length) return null;
  return (
    <p className="mt-3 text-[15px]">
      <span className="font-semibold">{label}:</span> {items.map(([x, n]) => (n > 1 ? `${x} (${n})` : x)).join(", ")}
    </p>
  );
}

/** Черновик можно поправить перед тем, как скопировать: что отправить, решает человек. */
function Talk({ draft }: { draft: string }) {
  const [text, setText] = useState(draft);
  const [state, setState] = useState<"ok" | "fail" | null>(null);
  return (
    <div className="flex flex-col items-start gap-3">
      <textarea aria-label="Черновик разговора" value={text} onChange={(e) => { setText(e.target.value); setState(null); }} rows={5} className="w-full rounded-[18px] bg-surface p-4 text-[15px] leading-relaxed text-ink shadow-card outline-none focus-visible:ring-3 focus-visible:ring-accent" />
      <div className="flex items-center gap-3">
        <Button variant="secondary" onClick={() => navigator.clipboard.writeText(text).then(() => setState("ok"), () => setState("fail"))}>Скопировать</Button>
        <span role="status" className={cx("text-[14px] font-semibold", state === "fail" ? "text-ink" : "text-success")}>{state === "ok" ? "Скопировано" : state === "fail" ? "Не получилось — выдели текст вручную" : ""}</span>
      </div>
    </div>
  );
}
