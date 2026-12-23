import { isEn, lower } from "@/i18n/runtime";
import { fmtDate } from "@/ui/format";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { useApp } from "@/store/store";
import { caseById, CASES } from "@/data/cases";
import { roleById } from "@/data/paths";
import { pathView, roleVacancies } from "@/engine/path";
import { pickCase, solvedSpheres } from "@/engine/today";
import { ACT_LABEL, actsInWeek, addDays, dayKey, hourOf, lastFrozen, plural, streakOf, weekdayOf, weekKey, type ActKind } from "@/engine/rhythm";
import { usePath } from "@/features/path/pathStore";
import { taskTitle } from "@/features/path/taskTitle";
import { WaterOrb } from "@/ui/WaterOrb";
import { ChevronRight, Snowflake, X } from "@/ui/icons";
import { cx } from "@/ui/primitives";
import { daysAway, useRhythm } from "./rhythmStore";
import { activeSpheres, computeToday, ensureToday } from "./RhythmRunner";
import { WeekRing } from "./WeekRing";

/** Second line of «Для тебя»: today's case and the week ring. */
export function TodayCard() {
  const r = useRhythm();
  const now = Date.now();
  useEffect(() => {
    ensureToday();
  }, []);
  const today = computeToday(now);
  const c = today ? caseById[today.caseId] : undefined;
  const st = streakOf(r.log, r.goal, now, r.sessions);
  const solved = c && r.cases[c.id];
  const doneToday = !!solved && dayKey(solved.repeatedAt ?? solved.at) === dayKey(now) && (!today?.repeat || !!solved.repeatedAt);
  return (
    <div className="mb-4 flex items-stretch gap-2 lg:mb-5">
      <Link
        to="/rhythm"
        aria-label={`Ритм: неделя ${Math.min(st.count, st.goal)} из ${st.goal}${st.current ? `, серия ${st.current} ${plural(st.current, ["неделя", "недели", "недель"])}` : ""}`}
        className="flex shrink-0 items-center gap-2.5 rounded-[24px] bg-surface p-3 shadow-card transition-colors hover:bg-surface-sunken sm:pr-4"
      >
        <WeekRing count={st.count} goal={st.goal} size={44} showCount className="sm:hidden" />
        <WeekRing count={st.count} goal={st.goal} size={44} className="hidden sm:block" />
        <span className="hidden text-[13px] leading-tight sm:block">
          <span className="block font-bold">{st.closed ? "Неделя закрыта" : `${Math.min(st.count, st.goal)} из ${st.goal}`}</span>
          <span className="block text-ink-muted">{st.current ? `серия ${st.current} нед.` : "эта неделя"}</span>
        </span>
      </Link>
      {c ? (
        <Link
          to="/today"
          aria-label={`Кейс дня: ${c.title}${doneToday ? ", решён" : ""}`}
          className="group flex min-w-0 flex-1 items-center gap-3 rounded-[24px] bg-surface p-3 pr-4 pl-4 shadow-card transition-colors hover:bg-surface-sunken"
        >
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[15.5px] font-bold">{c.title}</span>
            <span className="block truncate text-[13px] text-ink-muted">
              {doneToday ? "Кейс дня решён · завтра новый" : today?.repeat ? "Кейс дня · повтор · 2 минуты" : "Кейс дня · 2 минуты"}
            </span>
          </span>
          {!doneToday && <span className="size-2.5 shrink-0 rounded-full bg-accent" aria-hidden />}
          <ChevronRight className="size-5 shrink-0 text-ink-subtle transition-transform group-hover:translate-x-0.5" />
        </Link>
      ) : (
        <div className="flex min-w-0 flex-1 items-center rounded-[24px] bg-surface px-4 text-[14px] text-ink-muted shadow-card">Новые кейсы появятся завтра</div>
      )}
    </div>
  );
}

/** Which week the card is about: this one on Sunday evening, otherwise last week on the first visit of a new week. */
function cardWeek(now: number) {
  const thisWeek = weekKey(now);
  if (weekdayOf(now) === 7 && hourOf(now) >= 18) return thisWeek;
  return addDays(thisWeek, -7);
}

/** The week in one card: what was done (as things), what was strongest, one thing for next week. */
export function WeekCard() {
  const r = useRhythm();
  const p = usePath();
  const s = useApp();
  const now = Date.now();
  const wk = cardWeek(now);
  const acts = actsInWeek(r.log, wk);
  if (!r.startedAt || r.weekCards.includes(wk) || acts.length === 0 || r.away) return null;
  const closed = acts.length >= r.goal;
  const byKind = Object.entries(
    acts.reduce<Record<string, number>>((m, a) => ((m[a.kind] = (m[a.kind] ?? 0) + 1), m), {}),
  ) as [ActKind, number][];
  const skills = acts.filter((a) => a.kind === "case").map((a) => caseById[a.ref]?.skill).filter(Boolean) as string[];
  const top = skills.sort((a, b) => skills.filter((x) => x === b).length - skills.filter((x) => x === a).length)[0];
  const next = p.active[0] ? pathView(p.active[0], s, p.marks, { caseSpheres: solvedSpheres(r.cases) }).next : undefined;
  const isThis = wk === weekKey(now);
  return (
    <section aria-label="Итог недели" className="anim-rise mb-4 rounded-[24px] bg-surface p-5 shadow-card lg:mb-5">
      <div className="flex items-start gap-4">
        <WeekRing count={acts.length} goal={r.goal} size={52} />
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-[19px] font-bold tracking-tight">
            {closed ? (isThis ? "Неделя закрыта" : "Прошлая неделя закрыта") : isThis ? `Неделя: ${acts.length} из ${r.goal}` : `Прошлая неделя: ${acts.length} из ${r.goal}`}
          </h2>
          <p className="mt-1 text-[14.5px] text-ink-muted">{byKind.map(([k, n]) => `${n} ${plural(n, ACT_LABEL[k])}`).join(", ")}.</p>
          {top && (
            <p className="mt-1 text-[14.5px]">
              Чаще всего в деле: <span className="font-semibold">{lower(top)}</span>
            </p>
          )}
          {next && <p className="mt-1 text-[14.5px]">На следующей неделе: {taskTitle(next.task)}</p>}
        </div>
        <button
          type="button"
          onClick={() => r.patch({ weekCards: [...r.weekCards, wk] })}
          aria-label="Закрыть итог недели"
          className="grid size-9 shrink-0 place-items-center rounded-full text-ink-subtle hover:bg-surface-sunken hover:text-ink"
        >
          <X className="size-4.5" />
        </button>
      </div>
    </section>
  );
}

/** First screen after ≥ 3 days away: what is waiting, never what was lost. */
export function WelcomeBack() {
  const r = useRhythm();
  const p = usePath();
  const s = useApp();
  const nav = useNavigate();
  const [closing, setClosing] = useState(false);
  if (!r.away) return null;
  const now = Date.now();
  const days = daysAway(r);
  const unsolved = CASES.filter((c) => !r.cases[c.id]);
  const spheres = activeSpheres();
  const mine = spheres.length ? unsolved.filter((c) => c.sphere === "general" || spheres.includes(c.sphere as never)) : unsolved;
  const newCases = Math.min(days, mine.length);
  const role = p.active[0] ? roleById[p.active[0]] : undefined;
  const vac = role ? roleVacancies(role, s.vacancies) : [];
  const v = role ? pathView(role.id, s, p.marks, { caseSpheres: solvedSpheres(r.cases) }) : undefined;
  const st = streakOf(r.log, r.goal, now, r.sessions);
  const frozen = lastFrozen(st);
  const tellFrozen = frozen && !r.frozenTold.includes(frozen.week);
  const close = (to?: string) => {
    setClosing(true);
    r.patch({ away: undefined, frozenTold: frozen ? [...r.frozenTold, frozen.week] : r.frozenTold });
    if (to) nav(to);
  };
  const hasCase = !!pickCase(spheres, r.cases, now);
  const rows: { k: string; text: string }[] = [];
  if (newCases > 0) rows.push({ k: "cases", text: `${plural(newCases, ["Ждёт", "Ждут", "Ждут"])} ${newCases} ${plural(newCases, ["кейс", "кейса", "кейсов"])} по твоему направлению` });
  if (role && vac.length) rows.push({ k: "vac", text: `${plural(vac.length, ["Открыта", "Открыто", "Открыто"])} ${vac.length} ${plural(vac.length, ["вакансия", "вакансии", "вакансий"])} по пути «${role.title}»: ${[...new Set(vac.map((x) => x.title))].slice(0, 2).join(", ")}` });
  if (v && v.next) rows.push({ k: "path", text: `Путь на шаге ${v.stepsDone + 1} из 5. Дальше: ${taskTitle(v.next.task)}` });
  if (st.current > 0) rows.push({ k: "streak", text: `Серия: ${st.current} ${plural(st.current, ["неделя", "недели", "недель"])} — она на месте` });
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="away-h" className={cx("fixed inset-0 z-50 grid place-items-center bg-canvas/80 p-4 backdrop-blur-xl", closing && "hidden")}>
      <div className="anim-rise flex w-full max-w-[460px] flex-col gap-5 rounded-[30px] bg-surface p-6 shadow-pop sm:p-8">
        <div className="flex items-center gap-3">
          <WaterOrb size={52} interactive={false} mood="speaking" />
          <h2 id="away-h" className="font-display text-[26px] leading-tight font-bold tracking-tight">
            Пока тебя не было
          </h2>
        </div>
        {rows.length ? (
          <ul className="flex flex-col gap-2.5">
            {rows.map((x) => (
              <li key={x.k} className="rounded-[18px] bg-surface-sunken px-4 py-3 text-[15px]">
                {x.text}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-[15px] text-ink-muted">Всё на своих местах. Можно продолжить с того же места.</p>
        )}
        {tellFrozen && (
          <p className="flex items-center gap-2 text-[14px] text-ink-muted">
            <Snowflake className="size-4 shrink-0" /> Неделя с {isEn ? fmtDate(frozen!.week) : frozen!.week.split("-").reverse().slice(0, 2).join(".")} сохранена заморозкой — она бывает раз в месяц.
          </p>
        )}
        <div className="flex flex-col gap-2">
          <button type="button" autoFocus onClick={() => close(hasCase ? "/today" : v?.next ? "/path/role" : undefined)} className="h-12 rounded-full bg-brand-900 text-[15px] font-semibold text-on-brand hover:bg-brand-700">
            {hasCase ? "Продолжить с кейса дня" : v?.next ? "Открыть путь" : "Продолжить"}
          </button>
          <button type="button" onClick={() => close()} className="h-11 rounded-full text-[15px] font-semibold text-ink-muted hover:bg-surface-sunken hover:text-ink">
            Закрыть
          </button>
        </div>
      </div>
    </div>
  );
}
