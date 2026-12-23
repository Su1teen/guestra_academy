import { useEffect } from "react";
import { Link, useLocation } from "react-router";
import { ADAPT_DEPT, ADAPT_STAGES, drillById } from "@/data/adaptation";
import { answerWork, emptyLog, type AdaptQuestion, type StepState } from "@/engine/adaptation";
import { useApp } from "@/store/store";
import { LEARNER_ID, MANAGER_ID, staff } from "@/data/org";
import { Check, Clock } from "@/ui/icons";
import { Button, ButtonLink, EmptyState, ProgressBar, cx } from "@/ui/primitives";
import { WaterOrb } from "@/ui/WaterOrb";
import { TextAnswer } from "./TextAnswer";
import { useAdaptation } from "./useAdaptation";
import { stepLink } from "./stepLink";

const boss = staff.find((x) => x.id === MANAGER_ID)!.name;

export function AdaptationPage() {
  const me = useApp((s) => s.people.find((p) => p.id === LEARNER_ID));
  const log = useApp((s) => s.adaptation[LEARNER_ID]) ?? emptyLog();
  const a = useAdaptation();
  const { hash } = useLocation();
  useEffect(() => {
    const id = hash.slice(1);
    if (id) document.getElementById(id)?.scrollIntoView({ block: "center" });
  }, [hash]);

  if (me && me.departmentId !== ADAPT_DEPT)
    return <EmptyState title="План для твоего отдела ещё не составлен" text="Сейчас готов план службы приёма. Назначенное обучение — в разделе «Учёба»." action={<ButtonLink to="/learning">К учёбе</ButtonLink>} />;

  const state = Object.fromEntries(a.states.map((x) => [x.step.id, x]));
  const next = a.next;

  return (
    <div className="animate-in mx-auto w-full max-w-[760px]">
      <header>
        <h1 className="font-display text-[30px] font-bold tracking-tight text-ink md:text-[36px]">Адаптация</h1>
        <p className="mt-1.5 max-w-[58ch] text-[15px] text-ink-muted">Шаг закрывается делом: ответом гостю, вопросом, пройденной практикой. Отметить вручную нельзя.</p>
        <div className="mt-4 flex items-center gap-3">
          <ProgressBar value={(a.done / a.total) * 100} label="Адаптация" />
          <span className="shrink-0 text-[14px] font-semibold tabular text-ink">{a.done} из {a.total}</span>
        </div>
      </header>

      {next && (
        <section aria-label="Следующее дело" className="mt-6 flex flex-col gap-4 rounded-[28px] bg-surface p-5 shadow-card sm:flex-row sm:items-center">
          <WaterOrb size={64} interactive={false} />
          <div className="min-w-0 flex-1">
            <p className="text-[12.5px] font-semibold text-ink-subtle">Сейчас{next.step.kind === "drill" ? ` · ${drillById[next.step.drill].minutes} мин` : ""}</p>
            <p className="font-display text-[21px] font-bold leading-tight text-ink">{next.step.title}</p>
            <p className="mt-0.5 text-[14px] text-ink-muted">{next.step.why}</p>
          </div>
          <ButtonLink to={stepLink(next.step).to} size="lg">{stepLink(next.step).label}</ButtonLink>
        </section>
      )}

      {a.weak.length > 0 && (
        <section aria-labelledby="weak" className="mt-6">
          <h2 id="weak" className="font-display text-[19px] font-bold text-ink">Coach просит повторить</h2>
          <ul className="mt-2 flex flex-col divide-y divide-line rounded-[24px] bg-surface shadow-card">
            {[...new Set(a.weak.map((w) => w.drill))].map((d) => (
              <li key={d} className="flex flex-wrap items-center gap-3 p-4">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-ink">{drillById[d].title}</p>
                  <p className="text-[13.5px] text-ink-muted">{a.weak.filter((w) => w.drill === d).map((w) => w.point.label.toLowerCase()).join(", ")}</p>
                </div>
                <ButtonLink to={`/adaptation/${d}?recall=1`} variant="secondary" size="sm">Повторить</ButtonLink>
              </li>
            ))}
          </ul>
        </section>
      )}

      {ADAPT_STAGES.map((stage) => (
        <section key={stage.id} aria-labelledby={`st-${stage.id}`} className="mt-8">
          <h2 id={`st-${stage.id}`} className="font-display text-[19px] font-bold text-ink">{stage.title}</h2>
          <ul className="mt-2 flex flex-col divide-y divide-line rounded-[24px] bg-surface shadow-card">
            {stage.steps.map((step) => {
              const st = state[step.id];
              return (
                <li key={step.id} id={step.id} className="p-4 scroll-mt-24">
                  <Row st={st} />
                  {step.kind === "questions" && <Questions list={log.questions} />}
                  {step.kind === "reflect" && <Reflect id={step.id} prompt={step.prompt} />}
                  {step.kind === "sign" && log.signed[step.id] && <p className="mt-2 pl-10 text-[14px] text-ink">«{log.signed[step.id].note}» <span className="text-ink-subtle">— {boss}</span></p>}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}

function Row({ st }: { st: StepState }) {
  const { step, status, note } = st;
  const link = stepLink(step);
  const own = step.kind === "questions" || step.kind === "reflect" || step.kind === "sign";
  return (
    <div className="flex items-start gap-3">
      <span
        className={cx("mt-0.5 grid size-7 shrink-0 place-items-center rounded-full", status === "done" ? "bg-accent text-accent-ink" : status === "waiting" ? "bg-surface-muted text-ink-muted" : "border-2 border-line-strong")}
        role="img"
        aria-label={status === "done" ? "Сделано" : status === "waiting" ? "Ждёт" : status === "active" ? "Начато" : "Не начато"}
      >
        {status === "done" && <Check className="size-4" weight="bold" />}
        {status === "waiting" && <Clock className="size-4" />}
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-ink">{step.title}</p>
        <p className="text-[13.5px] text-ink-muted">{step.why}</p>
        {note && <p className="mt-0.5 text-[13px] font-semibold text-ink-subtle">{note}</p>}
      </div>
      {!own && (
        <Link to={link.to} className="shrink-0 rounded-full bg-surface-muted px-3.5 py-2 text-[13.5px] font-semibold text-ink hover:bg-line" aria-label={`${status === "done" ? "Открыть" : link.label}: ${step.title}`}>
          {status === "done" ? "Открыть" : status === "active" ? "Дальше" : link.label}
        </Link>
      )}
    </div>
  );
}

function Questions({ list }: { list: AdaptQuestion[] }) {
  const sops = useApp((s) => s.sops);
  const ask = useApp((s) => s.askQuestion);
  const resolve = useApp((s) => s.resolveQuestion);
  return (
    <div className="mt-3 flex flex-col gap-4 sm:pl-10">
      {list.map((q) => {
        const found = q.state === "open" ? answerWork(sops, q.text) : null;
        return (
          <div key={q.id} className="text-[14.5px] leading-snug">
            <p className="font-semibold text-ink break-words">{q.text}</p>
            {q.state === "answered" && <p className="mt-1 text-ink">{q.reply} <span className="text-ink-subtle">— {boss}</span></p>}
            {q.state === "sent" && <p className="mt-1 text-ink-subtle">Отправлен руководителю, ответ появится здесь.</p>}
            {q.state === "helped" && <p className="mt-1 text-ink-subtle">Ответ нашёлся в стандарте.</p>}
            {q.state === "open" && (
              <>
                {found ? (
                  <div className="mt-1.5 border-l-[3px] border-accent pl-3 text-ink">
                    <p className="text-[12.5px] font-semibold text-ink-subtle">Coach нашёл в {found.sop.code} v{found.sop.version} «{found.sop.title}»</p>
                    {found.rules.map((r) => <p key={r.id} className="mt-0.5">{r.text}</p>)}
                  </div>
                ) : (
                  <p className="mt-1 text-ink-muted">В стандартах ответа нет. Это вопрос к руководителю.</p>
                )}
                <div className="mt-2 flex flex-wrap gap-2">
                  {found && <Button size="sm" variant="secondary" onClick={() => resolve(q.id, "helped")}>Это ответ</Button>}
                  <Button size="sm" variant={found ? "ghost" : "primary"} onClick={() => resolve(q.id, "sent")}>Спросить руководителя</Button>
                </div>
              </>
            )}
          </div>
        );
      })}
      <TextAnswer label="Твой вопрос" placeholder="Например: где получить форму?" min={6} onSend={ask} />
    </div>
  );
}

function Reflect({ id, prompt }: { id: string; prompt: string }) {
  const note = useApp((s) => s.adaptation[LEARNER_ID]?.notes[id]);
  const send = useApp((s) => s.sendNote);
  return (
    <div className="mt-3 text-[14.5px] leading-snug sm:pl-10">
      {note ? (
        <>
          <p className="break-words text-ink">«{note.text}»</p>
          <p className="mt-1.5 text-ink">{note.reply ? <>{note.reply} <span className="text-ink-subtle">— {boss}</span></> : <span className="text-ink-subtle">Отправлено наставнику.</span>}</p>
        </>
      ) : (
        <>
          <p className="mb-2 font-semibold text-ink">{prompt}</p>
          <TextAnswer label={prompt} placeholder="Своими словами, пара предложений" min={20} onSend={(t) => send(id, t)} />
        </>
      )}
    </div>
  );
}
