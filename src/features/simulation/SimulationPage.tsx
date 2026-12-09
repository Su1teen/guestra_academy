import { useMemo } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router";
import { ArrowLeft, BookOpen, ChevronRight, IdCard, Play, RotateCcw } from "lucide-react";
import { useApp } from "@/store/store";
import { LEARNER_ID } from "@/data/org";
import { skillById } from "@/data/skills";
import { finishedRuns, simulationById } from "@/engine/derive";
import { formatScore } from "@/engine/rubric";
import type { SimulationRun } from "@/domain/types";
import { Button, ButtonLink, DemoNote, EmptyState, Panel, Pill, cx } from "@/ui/primitives";
import { fmtDateTime, levelLabel } from "@/ui/format";
import { roleplays } from "./registry";
import { RoleplaySession } from "./RoleplaySession";
import { CriteriaBars, FeedbackLists, ScoreHeadline } from "./RubricResultView";
import { mechanicComponents } from "./mechanics";

export function useStartRun(simId: string, mode: "practice" | "exam", attemptId?: string) {
  const startRun = useApp((x) => x.startRun);
  return () => {
    const sc = roleplays[simId];
    if (sc) {
      return startRun(
        simId,
        mode,
        {
          messages: [{ id: "m-0", from: "guest", text: sc.opening, at: 0 }],
          payload: { scenario: sc.initial(), scenarioVersion: sc.version },
          crm: sc.crm?.(),
        },
        attemptId,
      );
    }
    return startRun(simId, mode, { payload: {} }, attemptId);
  };
}

export function finishRoleplay(run: SimulationRun) {
  const sc = roleplays[run.simulationId];
  const result = sc.evaluate(run.messages, run.payload?.scenario ?? sc.initial(), run.crm);
  useApp.getState().finishRun(run.id, result);
}

function History({ runs, current }: { runs: SimulationRun[]; current?: string }) {
  if (!runs.length) return <p className="text-[13.5px] text-ink-muted">Попыток пока нет. История не перезаписывается: каждая попытка сохраняется отдельно.</p>;
  return (
    <ol className="flex flex-col divide-y divide-line">
      {[...runs].reverse().map((r, i) => (
        <li key={r.id}>
          <Link
            to={`?run=${r.id}`}
            className={cx("flex items-center justify-between gap-3 py-2.5 text-[13.5px]", r.id === current ? "font-semibold text-ink" : "text-ink-muted hover:text-ink")}
          >
            <span>
              Попытка {runs.length - i} · {r.mode === "exam" ? "экзамен" : "тренировка"}
              <span className="block text-[12px] text-ink-subtle">{fmtDateTime(r.finishedAt)}</span>
            </span>
            <span className="tabular">
              {r.result?.critical.length ? <span className="text-danger">крит. нарушение</span> : r.result?.score === null ? <span className="text-warning">проверка</span> : formatScore(r.result?.score)}
            </span>
          </Link>
        </li>
      ))}
    </ol>
  );
}

export function SimulationPage() {
  const { id = "" } = useParams();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const s = useApp();
  const sim = simulationById[id];
  const start = useStartRun(id, "practice");
  const discardRun = useApp((x) => x.discardRun);

  const active = s.runs.find((r) => r.personId === LEARNER_ID && r.simulationId === id && r.mode === "practice" && !r.finishedAt);
  const history = useMemo(() => finishedRuns(s, LEARNER_ID, id).filter((r) => !r.payload?.seeded || true), [s, id]);
  const shownRun = params.get("run") ? s.runs.find((r) => r.id === params.get("run")) : undefined;

  if (!sim) return <EmptyState title="Тренажёр не найден" action={<ButtonLink to="/simulation">Все тренажёры</ButtonLink>} />;

  const isLearner = s.role === "learner";
  const roleplay = roleplays[id];
  const Mechanic = mechanicComponents[sim.mechanic];
  const lessons = sim.lessonIds.map((l) => s.lessons.find((x) => x.id === l)).filter(Boolean);

  const header = (
    <nav aria-label="Навигация" className="mb-5 flex items-center gap-1.5 text-[13px] text-ink-muted">
      <Link to="/simulation" className="font-semibold hover:text-ink">
        Simulation
      </Link>
      <ChevronRight className="size-3.5" aria-hidden />
      <span className="truncate">{sim.id}</span>
    </nav>
  );

  // ── Session ──
  if (active && isLearner) {
    return (
      <div className="animate-in">
        {header}
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[13px] font-semibold text-ink-muted">
              {sim.mechanicLabel} · тренировка · {sim.role}
            </p>
            <h1 className="mt-1 text-[22px] font-bold leading-tight md:text-[26px]">{sim.title}</h1>
          </div>
          <Button
            variant="ghost"
            size="sm"
            icon={ArrowLeft}
            onClick={() => {
              discardRun(active.id);
            }}
          >
            Прервать без сохранения
          </Button>
        </div>
        {roleplay ? (
          <RoleplaySession
            run={active}
            onFinish={() => {
              finishRoleplay(useApp.getState().runs.find((r) => r.id === active.id)!);
              setParams({ run: active.id });
            }}
          />
        ) : Mechanic ? (
          <Mechanic run={active} onFinished={() => setParams({ run: active.id })} />
        ) : null}
      </div>
    );
  }

  // ── Result ──
  if (shownRun?.result && shownRun.simulationId === id) {
    const r = shownRun.result;
    return (
      <div className="animate-in">
        {header}
        <div className="mb-6">
          <p className="text-[13px] font-semibold text-ink-muted">Разбор попытки · {sim.mechanicLabel}</p>
          <h1 className="mt-1 text-[24px] font-bold leading-tight md:text-[28px]">{sim.title}</h1>
        </div>
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="flex min-w-0 flex-col gap-6">
            <Panel className="p-5 md:p-6">
              <ScoreHeadline result={r} context={shownRun.mode === "exam" ? "Экзаменационная часть" : "Тренировочный результат"} />
              {shownRun.hintsUsed > 0 && (
                <p className="mt-3 text-[13px] text-ink-muted">Использовано подсказок: {shownRun.hintsUsed}. Подсказки учитываются при анализе тренировки.</p>
              )}
            </Panel>
            <Panel className="p-5 md:p-6">
              <h2 className="mb-4 text-[16px] font-bold">Критерии рубрики</h2>
              <CriteriaBars result={r} />
            </Panel>
            <Panel className="p-5 md:p-6">
              <FeedbackLists result={r} />
            </Panel>
            <DemoNote>Сценарная оценка; не AI-семантический анализ. Доказательства — только ваши реплики и действия. Тренировка не подтверждает квалификацию.</DemoNote>
          </div>
          <aside className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              {isLearner && (
                <Button
                  icon={RotateCcw}
                  onClick={() => {
                    start();
                    setParams({});
                  }}
                >
                  Повторить
                </Button>
              )}
              {lessons[0] && (
                <ButtonLink variant="secondary" icon={BookOpen} to={`/learning/lesson/${lessons[lessons.length - 1]!.id}`}>
                  Изучить материал
                </ButtonLink>
              )}
              <ButtonLink variant="secondary" icon={IdCard} to="/skills">
                Посмотреть компетенции
              </ButtonLink>
            </div>
            <Panel className="p-4">
              <h2 className="mb-2 text-[14px] font-bold">История попыток</h2>
              <History runs={history} current={shownRun.id} />
            </Panel>
          </aside>
        </div>
      </div>
    );
  }

  // ── Briefing ──
  return (
    <div className="animate-in">
      {header}
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-[13px] text-ink-muted">
            <Pill tone="brand">{sim.mechanicLabel}</Pill>
            <span>{levelLabel[sim.difficulty]} сложность</span>
            <span aria-hidden>·</span>
            <span>~{sim.minutes} мин</span>
          </div>
          <h1 className="mt-3 text-[26px] font-bold leading-tight md:text-[30px]">{sim.title}</h1>

          <dl className="mt-6 grid gap-5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <dt className="text-[13px] font-bold uppercase tracking-[0.08em] text-ink-muted">Ситуация</dt>
              <dd className="mt-1.5 text-[16px] leading-relaxed">{sim.situation}</dd>
            </div>
            <div>
              <dt className="text-[13px] font-bold uppercase tracking-[0.08em] text-ink-muted">Ваша роль</dt>
              <dd className="mt-1.5 text-[15px]">{sim.role}</dd>
            </div>
            <div>
              <dt className="text-[13px] font-bold uppercase tracking-[0.08em] text-ink-muted">Навыки</dt>
              <dd className="mt-1.5 text-[15px]">{sim.skillIds.map((k) => skillById[k].name).join(", ")}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-[13px] font-bold uppercase tracking-[0.08em] text-ink-muted">Цель</dt>
              <dd className="mt-1.5 text-[15px] leading-relaxed">{sim.goal}</dd>
            </div>
          </dl>

          {isLearner && (
            <div className="mt-6 lg:hidden">
              <Button size="lg" icon={Play} className="w-full" onClick={() => start()}>
                {history.length ? "Начать новую попытку" : "Начать"}
              </Button>
              <p className="mt-2 text-center text-[12.5px] text-ink-subtle">Тренировка: повторы не ограничены</p>
            </div>
          )}

          {roleplay && (
            <div className="mt-6 rounded-xl border border-line bg-surface p-5">
              <h2 className="text-[15px] font-bold">Как проходит диалог</h2>
              <ul className="mt-2 flex flex-col gap-1.5 text-[14px] text-ink-muted">
                <li>Отвечайте гостю своими словами — вариантов A/B/C нет.</li>
                <li>Гость реагирует на ваши действия: уточнение, проверку, предложение, обещания.</li>
                <li>Оценка по пяти критериям появится в конце, а не после каждой фразы.</li>
                <li>В тренировке доступна подсказка; она учитывается при анализе. В экзамене подсказок нет.</li>
                {roleplay.crm && <li>Изменения выполняются во вкладке «Учебная CRM»; при оценке договорённость в диалоге сверяется с сохранённой бронью.</li>}
              </ul>
            </div>
          )}

          {roleplay && (
            <details className="group mt-4 rounded-xl border border-line bg-surface p-5 open:pb-6">
              <summary className="cursor-pointer list-none text-[15px] font-bold marker:hidden">
                <span className="flex items-center justify-between gap-3">
                  Примеры развязок
                  <ChevronRight className="size-4 text-ink-subtle transition-transform group-open:rotate-90" aria-hidden />
                </span>
              </summary>
              <div className="mt-4 grid gap-4 md:grid-cols-3">
                {roleplay.examples.map((ex) => (
                  <div key={ex.title} className="rounded-lg bg-canvas p-3.5">
                    <p className="text-[13.5px] font-bold">{ex.title}</p>
                    <ul className="mt-2 flex flex-col gap-1.5 text-[13px]">
                      {ex.lines.map(([who, line], i) => (
                        <li key={i} className={who === "learner" ? "text-ink" : "text-ink-muted"}>
                          <span className="font-semibold">{who === "learner" ? "Сотрудник: " : "Гость: "}</span>
                          {line}
                        </li>
                      ))}
                    </ul>
                    <p className="mt-2 border-t border-line pt-2 text-[12.5px] font-semibold text-ink-muted">{ex.outcome}</p>
                  </div>
                ))}
              </div>
            </details>
          )}
        </div>

        <aside className="flex flex-col gap-4">
          <div className={isLearner ? "hidden rounded-xl border border-line bg-surface p-5 lg:block" : "rounded-xl border border-line bg-surface p-5"}>
            {isLearner ? (
              <>
                <Button size="lg" icon={Play} className="w-full" onClick={() => start()}>
                  {history.length ? "Начать новую попытку" : "Начать"}
                </Button>
                <p className="mt-2 text-center text-[12.5px] text-ink-subtle">Тренировка: повторы не ограничены</p>
              </>
            ) : (
              <p className="text-[14px] text-ink-muted">Запуск тренажёра доступен в режиме «Сотрудник». Руководитель видит результаты в карточке сотрудника.</p>
            )}
          </div>
          {lessons.length > 0 && (
            <div className="rounded-xl border border-line bg-surface p-5">
              <h2 className="text-[14px] font-bold">Необходимые знания</h2>
              <ul className="mt-2 flex flex-col gap-2">
                {lessons.map((l) => (
                  <li key={l!.id}>
                    <Link to={`/learning/lesson/${l!.id}`} className="text-[14px] font-semibold text-brand-700 hover:text-brand-900">
                      {l!.title}
                    </Link>
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-[12.5px] text-ink-subtle">Можно начать без повторного просмотра материалов.</p>
            </div>
          )}
          <div className="rounded-xl border border-line bg-surface p-5">
            <h2 className="mb-2 text-[14px] font-bold">История попыток</h2>
            <History runs={history} />
          </div>
          {!roleplay && !Mechanic && (
            <DemoNote>Механика этого тренажёра подключается в следующей фазе сборки.</DemoNote>
          )}
          <Button variant="quiet" size="sm" onClick={() => navigate("/simulation")} className="self-start">
            Все тренажёры
          </Button>
        </aside>
      </div>
    </div>
  );
}
