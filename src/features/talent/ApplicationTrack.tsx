import { useState } from "react";
import { Link } from "react-router";
import type { Application } from "@/domain/types";
import { seekerLine, seekerSteps, seekerTask, slotLabel } from "@/engine/pipeline";
import { useApp } from "@/store/store";
import { ConfirmDialog } from "@/ui/dialog";
import { fmtDate, money } from "@/ui/format";
import { Check } from "@/ui/icons";
import { Button, cx } from "@/ui/primitives";

/** Путь отклика для кандидата: пройденные шаги, что сейчас и что нужно сделать. */
export function ApplicationTrack({ app, compact }: { app: Application; compact?: boolean }) {
  const over = app.stage === "rejected" || app.employerAction === "declined" || app.candidateAction === "declined" || !!app.closedBy;
  const steps = seekerSteps(app);
  return (
    <div>
      {!compact && <p className="text-[16px] font-bold text-ink">{seekerLine(app)}</p>}
      {!over && (
        <ol aria-label="Путь отклика" className={cx("flex gap-1.5", !compact && "mt-3")}>
          {steps.map((x) => (
            <li key={x.id} aria-current={x.state === "now" ? "step" : undefined} className="min-w-0 flex-1" title={x.at ? fmtDate(x.at) : undefined}>
              <span className={cx("block h-1.5 rounded-full", x.state === "done" ? "bg-ink" : x.state === "now" ? "bg-accent" : "bg-surface-sunken")} />
              <span className={cx("mt-1.5 hidden text-[13px] leading-tight sm:block", x.state === "next" ? "text-ink-subtle" : "font-semibold text-ink")}>{x.label}</span>
              <span className={cx("sr-only sm:hidden")}>{x.label}{x.state === "done" ? ": пройдено" : x.state === "now" ? ": сейчас" : ""}</span>
            </li>
          ))}
        </ol>
      )}
      {over && app.reply && <p className="mt-2 text-[14.5px] leading-snug text-ink">«{app.reply}»</p>}
      <ApplicationTask app={app} className="mt-4" />
    </div>
  );
}

/** Действие, которого ждёт компания: время интервью или ответ на предложение. */
export function ApplicationTask({ app, className }: { app: Application; className?: string }) {
  const confirm = useApp((s) => s.confirmInterview);
  const answer = useApp((s) => s.answerOffer);
  const [no, setNo] = useState(false);
  const task = seekerTask(app);
  const iv = app.interview;
  if (task === "slot")
    return (
      <div className={className} role="group" aria-label="Время интервью">
        <p className="text-[14.5px] text-ink-muted">{iv!.format === "online" ? "Онлайн" : iv!.place ?? "Встреча на месте"}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {iv!.slots!.map((x) => <button key={x} type="button" onClick={() => confirm(app.id, x, "candidate")} className="min-h-11 rounded-full bg-accent px-4 text-[14.5px] font-semibold text-accent-ink tabular active:scale-[0.97]">{slotLabel(x)}</button>)}
        </div>
      </div>
    );
  if (task === "offer")
    return (
      <div className={cx("rounded-[20px] bg-surface-muted p-4", className)} role="group" aria-label="Предложение о работе">
        <p className="font-display text-[22px] font-bold tabular">{money(app.offer!.salary)}</p>
        <p className="text-[14.5px] text-ink-muted">Первый день {fmtDate(app.offer!.start, true)}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button onClick={() => answer(app.id, "accepted", "candidate")}>Согласиться</Button>
          <Button variant="ghost" onClick={() => setNo(true)}>Отказаться</Button>
        </div>
        <ConfirmDialog open={no} onOpenChange={setNo} title="Отказаться от предложения?" description="Компания увидит ответ. Обсудить условия можно в чате." confirmLabel="Отказаться" danger onConfirm={() => answer(app.id, "declined", "candidate")} />
      </div>
    );
  if (app.stage === "interview" && iv?.date && iv.confirmedAt)
    return <p className={cx("flex items-start gap-2 text-[15px]", className)}><Check className="mt-0.5 size-4.5 shrink-0" aria-hidden /><span><b>{slotLabel(`${iv.date}T${iv.time ?? ""}`)}</b> · {iv.format === "online" ? "онлайн" : iv.place ?? "на месте"}<Link to={`/talent/rehearse?vacancy=${app.vacancyId}`} className="mt-1 flex min-h-11 w-fit items-center font-semibold underline underline-offset-4">Отрепетировать интервью</Link></span></p>;
  return null;
}
