import { LangSwitch } from "@/i18n/LangSwitch";
import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { useApp } from "@/store/store";
import { caseById, FORMAT_LABEL, type DailyCase } from "@/data/cases";
import { sphereById } from "@/data/paths";
import { optionOrder } from "@/engine/today";
import { actsInWeek, dayKey, weekKey } from "@/engine/rhythm";
import { cx } from "@/ui/primitives";
import { Check, Download, Scales, Share2, X } from "@/ui/icons";
import { useRhythm } from "./rhythmStore";
import { computeToday, ensureToday } from "./RhythmRunner";
import { WeekRing } from "./WeekRing";
import { drawRiddle, shareImage } from "./share";
import { AskFriend } from "@/features/friends/AskFriend";

/**
 * «Кейс дня» on the whole screen: situation → choice → why. One case a day; `?case=id` opens a solved one from the archive.
 * Keys 1–4 choose; Esc closes.
 */
export function TodayPage() {
  const [params] = useSearchParams();
  const nav = useNavigate();
  const r = useRhythm();
  const archiveId = params.get("case");
  const [now] = useState(() => Date.now());
  const today = archiveId ? undefined : computeToday(now);
  useEffect(() => {
    if (!archiveId) ensureToday(now);
  }, [archiveId, now]);
  const c = archiveId ? caseById[archiveId] : today ? caseById[today.caseId] : undefined;
  const solved = c ? r.cases[c.id] : undefined;
  const solvedToday = !!solved && dayKey(solved.repeatedAt ?? solved.at) === dayKey(now);
  // A repeat starts fresh even though the case was solved before.
  const answered = archiveId ? solved?.choice : today?.repeat && !solvedToday ? undefined : solved?.choice;
  const [pick, setPick] = useState<number | undefined>(answered);
  const [justSolved, setJustSolved] = useState(false);

  const choose = (i: number) => {
    if (!c || pick !== undefined || archiveId) return;
    setPick(i);
    setJustSolved(true);
    r.solve(c.id, i, Date.now());
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") nav(archiveId ? "/rhythm" : "/");
      if (!c || pick !== undefined) return;
      const k = Number(e.key);
      if (k >= 1 && k <= c.options.length) choose(optionOrder(c)[k - 1]);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const week = actsInWeek(r.log, weekKey(now)).length;

  return (
    <div className="min-h-dvh bg-canvas text-ink">
      <div className="mx-auto flex min-h-dvh max-w-[720px] flex-col px-5 pt-4 pb-10 sm:px-8">
        <header className="flex items-center gap-3">
          <p className="min-w-0 flex-1 truncate text-[13.5px] font-semibold text-ink-muted">
            {archiveId ? "Архив кейсов" : "Кейс дня"}
            {c && ` · ${c.sphere === "general" ? "Общее" : sphereById[c.sphere].name}`}
            {today?.repeat && !archiveId && " · повтор"}
          </p>
          <LangSwitch compact />
          <Link
            to={archiveId ? "/rhythm" : "/"}
            aria-label="Закрыть"
            className="grid size-10 place-items-center rounded-full bg-surface text-ink-muted shadow-card hover:text-ink"
          >
            <X className="size-5" />
          </Link>
        </header>

        {!c ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
            <h1 className="font-display text-[28px] font-bold tracking-tight">Новые кейсы появятся завтра</h1>
            <p className="max-w-[40ch] text-[15px] text-ink-muted">Все кейсы, которые есть сейчас, решены. Решённые вернутся на повтор через две недели.</p>
          </div>
        ) : (
          <Case c={c} pick={pick} onPick={choose} readOnly={!!archiveId} />
        )}

        {c && pick !== undefined && (
          <footer className="anim-why mt-8 flex flex-col gap-4" style={{ animationDelay: "300ms" }}>
            {!archiveId && (
              <div className="flex items-center gap-3 rounded-[22px] bg-surface p-3 pr-5 shadow-card">
                <WeekRing count={week} goal={r.goal} size={48} pulse={justSolved} />
                <p className="text-[14.5px]">
                  <span className="font-semibold">{week >= r.goal ? "Неделя закрыта." : `Неделя: ${week} из ${r.goal}.`}</span>{" "}
                  <span className="text-ink-muted">{week >= r.goal ? "Дальше — в своём темпе." : "Засчитываются кейсы, уроки, практика и задания пути."}</span>
                </p>
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              {!archiveId && (
                <button type="button" onClick={() => nav("/")} className="h-12 flex-1 rounded-full bg-brand-900 px-6 text-[15px] font-semibold text-on-brand hover:bg-brand-700 sm:flex-none">
                  Готово
                </button>
              )}
              <ShareRiddle c={c} />
            </div>
            <AskFriend c={c} mine={pick} />
          </footer>
        )}
      </div>
    </div>
  );
}

function Case({ c, pick, onPick, readOnly }: { c: DailyCase; pick?: number; onPick: (i: number) => void; readOnly: boolean }) {
  const order = optionOrder(c);
  const sop = useApp((s) => (c.sop ? s.sops.find((d) => d.id === c.sop && d.status === "approved") : undefined));
  const done = pick !== undefined;
  return (
    <main className="mt-8 flex flex-col gap-6">
      <div className="flex flex-col gap-4">
        <span className="w-fit rounded-full bg-surface px-3 py-1 text-[12.5px] font-semibold text-ink-muted shadow-card">{FORMAT_LABEL[c.format]}</span>
        <p className={cx("font-display text-[22px] leading-[1.3] font-semibold tracking-tight sm:text-[26px]", c.format === "english" && "italic")} lang={c.format === "english" ? "en" : undefined}>
          {c.situation}
        </p>
        <h1 className="font-display text-[26px] leading-tight font-bold tracking-tight sm:text-[30px]">{c.question}</h1>
      </div>

      {done && (
        <p role="status" className="anim-why font-display text-[20px] font-bold">
          {pick === c.best ? "В точку." : "Есть вариант сильнее."}
        </p>
      )}

      <ol className="flex flex-col gap-2.5" aria-label="Варианты ответа">
        {order.map((i, k) => {
          const o = c.options[i];
          const best = i === c.best;
          const mine = i === pick;
          return (
            <li key={i}>
              <button
                type="button"
                disabled={done || readOnly}
                onClick={() => onPick(i)}
                aria-pressed={done ? mine : undefined}
                className={cx(
                  "flex w-full items-start gap-3 rounded-[20px] p-4 text-left transition-[background-color,box-shadow,opacity] duration-300",
                  !done && "bg-surface shadow-card hover:bg-surface-sunken focus-visible:ring-3 focus-visible:ring-accent focus-visible:outline-none",
                  done && best && "bg-brand-900 text-on-brand",
                  done && !best && mine && "bg-surface shadow-card ring-2 ring-ink",
                  done && !best && !mine && "bg-surface-sunken",
                )}
              >
                <span
                  className={cx(
                    "grid size-8 shrink-0 place-items-center rounded-full text-[14px] font-bold tabular-nums",
                    done && best ? "bg-on-brand text-brand-900" : "bg-surface-sunken text-ink-muted",
                    !done && "bg-canvas",
                  )}
                >
                  {done && best ? <Check className="size-4" /> : k + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[15.5px] leading-snug font-semibold" lang={c.format === "english" ? "en" : undefined}>
                    {o.text}
                  </span>
                  {done && (
                    <>
                      <span className={cx("mt-0.5 block text-[12.5px] font-semibold", best ? "opacity-70" : "text-ink-subtle")}>
                        {best && mine ? "Лучший ответ · твой выбор" : best ? "Лучший ответ" : mine ? "Твой выбор" : ""}
                      </span>
                      <span className={cx("anim-why mt-1.5 block text-[14px] leading-snug", best ? "opacity-85" : "text-ink-muted")} style={{ animationDelay: `${80 + k * 60}ms` }}>
                        {o.why}
                      </span>
                    </>
                  )}
                </span>
              </button>
            </li>
          );
        })}
      </ol>

      {done && (
        <div className="anim-why flex flex-col gap-2 text-[14px] text-ink-muted" style={{ animationDelay: "250ms" }}>
          <p>
            Тренирует: <span className="font-semibold text-ink">{c.skill}</span>
          </p>
          {sop && (
            <p>
              Стандарт:{" "}
              <Link to={`/standards/${sop.id}`} className="font-semibold text-ink underline decoration-line-strong underline-offset-4 hover:decoration-ink">
                {sop.title}
              </Link>
            </p>
          )}
          {c.law && (
            <p className="flex gap-2 rounded-[16px] bg-surface p-3">
              <Scales className="mt-0.5 size-4 shrink-0" />
              <span>{c.law}</span>
            </p>
          )}
        </div>
      )}
    </main>
  );
}

function ShareRiddle({ c }: { c: DailyCase }) {
  const [busy, setBusy] = useState(false);
  const canShare = typeof navigator !== "undefined" && "canShare" in navigator;
  return (
    <button
      type="button"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        try {
          await shareImage(await drawRiddle(c), `guestra-${c.id}.png`, "А что ответишь ты?");
        } finally {
          setBusy(false);
        }
      }}
      className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-surface px-5 text-[15px] font-semibold text-ink shadow-card hover:bg-surface-sunken disabled:opacity-60 sm:flex-none"
    >
      {canShare ? <Share2 className="size-5" /> : <Download className="size-5" />}
      {busy ? "Готовлю картинку…" : "Загадка для друзей"}
    </button>
  );
}
