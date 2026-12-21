import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router";
import { LEVELS, TYPE_INFO, levelById, profById } from "@/data/discovery";
import type { RoleId } from "@/data/paths";
import { fits as fitsOf, insight, matches, nextLevel, riasecScores, topFive, topSpheres, topTypes, NOT_A_VERDICT } from "@/engine/discovery";
import { useApp } from "@/store/store";
import { usePath } from "@/features/path/pathStore";
import { useDiscovery } from "./discoveryStore";
import { CvCard } from "@/features/cv/CvCard";
import { useCv } from "@/features/cv/cvStore";
import { RESET_LIST, resetAll } from "./resetAll";
import { AccuracyMeter, GrowthTree, ProfRow, Road, Teaser, Unlocks } from "./parts";
import { ConfirmDialog } from "@/ui/dialog";
import { Button, PageHeader, cx } from "@/ui/primitives";
import { ArrowRight, Check, RotateCcw } from "@/ui/icons";

/** «Мой портрет»: дорога к точке Б, дерево, резюме, направления, пятёрка, своё слово и история версий. */
export function DiscoverPage() {
  const nav = useNavigate();
  const d = useDiscovery();
  const hasAccount = usePath((s) => !!s.account);
  const active = usePath((s) => s.active);
  const vacancies = useApp((s) => s.vacancies);
  const cv = useCv((s) => s.cv);
  const [confirm, setConfirm] = useState(false);
  if (!hasAccount) return <Navigate to="/start" replace />;

  const all = fitsOf(d);
  const five = topFive(all, d);
  const m = matches(d, all);
  const sc = riasecScores(d);
  const next = nextLevel(d);
  const notes = LEVELS.filter((l) => d.notes[l.id]);
  const startPath = (id: string) => {
    const p = usePath.getState();
    if (p.choose(id as RoleId) === "full") {
      p.drop(p.active[1], "Выбрана другая профессия в «Открытиях»", false);
      usePath.getState().choose(id as RoleId);
    }
    usePath.getState().focus(id as RoleId);
    nav("/path");
  };

  return (
    <div className="mx-auto w-full max-w-[880px]">
      <PageHeader eyebrow="Открытия" title="Мой портрет" description="Четыре коротких раздела, потом резюме и вакансии под тебя." />

      <div className="grid gap-4 lg:grid-cols-[1.1fr_1fr] lg:gap-5">
        <section className="rounded-[28px] bg-surface p-5 shadow-card sm:p-6">
          <GrowthTree
            d={d}
            spheres={topSpheres(all)}
            leaves={five.map((f) => ({
              id: f.prof.id,
              mutual: m.mutual.some((x) => x.prof.id === f.prof.id),
            }))}
          />
          <Road d={d} className="mt-4" />
          <AccuracyMeter d={d} className="mt-4" />
          {sc && (
            <p className="mt-4 text-[15px]">
              Твой код: <b className="font-semibold">{topTypes(sc).join("")}</b> ·{" "}
              {topTypes(sc)
                .map((t) => TYPE_INFO[t].name)
                .join(" · ")}
            </p>
          )}
          <p className="mt-2 text-[12.5px] text-ink-subtle">{NOT_A_VERDICT}</p>
        </section>

        <section className="flex flex-col gap-4">
          {next && (
            <Link to={`/discover/${next.id}`} className="group rounded-[28px] bg-brand-900 p-6 text-on-brand">
              <p className="text-[13.5px] font-semibold opacity-75">
                {d.done.spark ? "Следующий раздел" : "Начни отсюда"} · {next.minutes}
              </p>
              <h2 className="mt-1 font-display text-[26px] leading-tight font-bold">
                {next.n}. {next.title}
              </h2>
              <p className="mt-2 text-[15px] opacity-85">{next.promise}</p>
              <span className="mt-4 inline-flex items-center gap-1.5 text-[15px] font-semibold">
                Начать <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>
          )}
          {(!next || cv) && <CvCard />}
          {!next && (
            <Link to="/talent?tab=match" className="group rounded-[28px] bg-brand-900 p-6 text-on-brand">
              <p className="text-[13.5px] font-semibold opacity-75">По направлениям, резюме и условиям</p>
              <h2 className="mt-1 font-display text-[26px] leading-tight font-bold">Мэтчи на вакансии</h2>
              <span className="mt-4 inline-flex items-center gap-1.5 text-[15px] font-semibold">
                Смотреть <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>
          )}
          <div className="rounded-[28px] bg-surface p-5 shadow-card">
            <Unlocks d={d} vacancies={vacancies} />
          </div>
          {next && <Teaser d={d} all={all} vacancies={vacancies} onOpen={() => nav(`/discover/${next.id}`)} />}
        </section>
      </div>

      {/* Разделы */}
      <section className="mt-8">
        <h2 className="font-display text-[20px] font-bold">Разделы</h2>
        <ol className="mt-3 grid gap-2.5 sm:grid-cols-2">
          {LEVELS.map((l) => {
            const done = !!d.done[l.id];
            const ins = done ? insight(l.id, d) : null;
            const isNext = next?.id === l.id;
            return (
              <li key={l.id}>
                <Link
                  to={`/discover/${l.id}`}
                  className={cx(
                    "flex h-full items-start gap-3 rounded-[22px] p-4 transition-colors",
                    done ? "bg-surface shadow-card hover:bg-surface-sunken" : isNext ? "bg-surface shadow-card ring-2 ring-accent hover:bg-surface-sunken" : "border border-dashed border-line-strong hover:bg-surface",
                  )}
                >
                  <span className={cx("grid size-9 shrink-0 place-items-center rounded-full text-[14px] font-bold tabular-nums", done ? "bg-ink text-canvas" : "bg-surface-muted text-ink-muted")}>
                    {done ? <Check className="size-4" /> : l.n}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15.5px] font-semibold">{l.title}</span>
                    <span className="mt-0.5 block text-[13.5px] leading-snug text-ink-muted">{ins ? ins.headline : `${l.promise} · ${l.minutes}`}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
      </section>

      {/* Направления — выбор человека; пятёрка ниже — что говорят ответы */}
      {d.directions.length > 0 && (
        <section className="mt-10 rounded-[28px] bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-[19px] font-bold">Мои направления</h2>
            <Link to="/discover/directions" className="text-[14px] font-semibold text-ink-muted hover:text-ink">Изменить</Link>
          </div>
          <ul className="mt-3 flex flex-wrap gap-2">
            {d.directions.map((id) => (
              <li key={id} className="rounded-full bg-surface-muted px-3.5 py-2 text-[14px] font-semibold">{profById[id].title}</li>
            ))}
          </ul>
        </section>
      )}
      {/* Пятёрка */}
      {five.length > 0 && (
        <section className="mt-10">
          <h2 className="font-display text-[22px] font-bold">Твоя пятёрка</h2>
          <p className="mt-1 text-[14px] text-ink-subtle">Порядок решают ответы. Нажми на профессию — описание и вакансии.</p>
          <ol className="mt-4 flex flex-col gap-2.5">
            {five.map((f, k) => (
              <ProfRow
                key={f.prof.id}
                f={f}
                n={k + 1}
                liked={m.mutual.some((x) => x.prof.id === f.prof.id)}
                vacancies={vacancies}
                city={d.reality.city}
                onPath={active[0] === f.prof.id ? undefined : () => startPath(f.prof.id)}
              />
            ))}
          </ol>
        </section>
      )}

      {/* Своё слово и история */}
      {(notes.length > 0 || d.history.length > 0) && (
        <section className="mt-10 grid gap-4 lg:grid-cols-2">
          {notes.length > 0 && (
            <div className="rounded-[24px] bg-surface p-5 shadow-card">
              <h2 className="font-display text-[18px] font-bold">Твои слова</h2>
              <ul className="mt-3 flex flex-col gap-2.5">
                {notes.map((l) => (
                  <li key={l.id} className="text-[14.5px]">
                    <span className="block text-[12.5px] font-semibold text-ink-subtle">{l.title}</span>
                    <span className="whitespace-pre-line">{d.notes[l.id]}</span>
                  </li>
                ))}
              </ul>
              <Link to="/guide" className="mt-3 inline-flex items-center gap-1 text-[14px] font-semibold hover:underline">
                Обсудить с Coach <ArrowRight className="size-4" />
              </Link>
            </div>
          )}
          {d.history.length > 0 && (
            <div className="rounded-[24px] bg-surface p-5 shadow-card">
              <h2 className="font-display text-[18px] font-bold">История</h2>
              <ol className="mt-3 flex flex-col gap-2 text-[14px]">
                {[...d.history]
                  .reverse()
                  .slice(0, 8)
                  .map((v, k) => (
                    <li key={k} className="flex gap-3">
                      <span className="w-[86px] shrink-0 tabular-nums text-ink-subtle">
                        {new Date(v.at).toLocaleDateString("ru-RU", {
                          day: "numeric",
                          month: "short",
                        })}
                      </span>
                      <span className="min-w-0">
                        {levelById[v.level].title}
                        {v.code ? ` · ${v.code}` : ""}
                        
                      </span>
                    </li>
                  ))}
              </ol>
              <p className="mt-3 text-[12.5px] text-ink-subtle">Перепрохождение добавляет новую версию, старые остаются.</p>
            </div>
          )}
        </section>
      )}

      <section className="mt-10 mb-6 flex flex-col items-start gap-2 border-t border-line pt-6">
        <h2 className="text-[15px] font-semibold">Начать с нуля</h2>
        <p className="max-w-[60ch] text-[14px] text-ink-muted">Сотрёт имя, разделы, резюме, путь, ритм и друзей — и откроет знакомство заново.</p>
        <Button variant="danger" size="md" icon={RotateCcw} onClick={() => setConfirm(true)}>
          Начать с нуля
        </Button>
      </section>
      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title="Начать с нуля?"
        description={`Удалится с этого устройства: ${RESET_LIST.join("; ").toLowerCase()}. Вернуть не получится.`}
        confirmLabel="Стереть и начать"
        danger
        onConfirm={resetAll}
      />
    </div>
  );
}
