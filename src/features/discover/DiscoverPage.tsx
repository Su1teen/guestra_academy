import { lower } from "@/i18n/runtime";
import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router";
import { LEVELS } from "@/data/discovery";
import { fits as fitsOf, insight, nextLevel, topFive, NOT_A_VERDICT } from "@/engine/discovery";
import { useApp } from "@/store/store";
import { usePath } from "@/features/path/pathStore";
import { startPath } from "@/features/path/startPath";
import { useDiscovery } from "./discoveryStore";
import { RESET_LIST, resetAll } from "./resetAll";
import { ProfRow } from "./parts";
import { WaterOrb } from "@/ui/WaterOrb";
import { ConfirmDialog } from "@/ui/dialog";
import { ButtonLink, cx } from "@/ui/primitives";
import { ArrowRight, Check, ChevronRight, RotateCcw } from "@/ui/icons";

/** «Мой портрет»: кто ты, четыре ответа и твои профессии. Больше ничего. */
export function DiscoverPage() {
  const nav = useNavigate();
  const d = useDiscovery();
  const hasAccount = usePath((s) => !!s.account);
  const active = usePath((s) => s.active);
  const vacancies = useApp((s) => s.vacancies);
  const [confirm, setConfirm] = useState(false);
  if (!hasAccount) return <Navigate to="/start" replace />;

  const all = fitsOf(d);
  const next = nextLevel(d);
  const who = d.done.spark ? insight("spark", d) : null;
  const chosen = d.directions.length > 0;
  const rows = chosen ? all.filter((f) => d.directions.includes(f.prof.id)) : d.done.spark ? topFive(all, d).slice(0, 3) : [];

  return (
    <div className="mx-auto w-full max-w-[960px]">
      <h1 className="sr-only">Мой портрет</h1>
      <div className="grid gap-8 lg:grid-cols-[1fr_1.1fr] lg:items-center lg:gap-12">
        <header>
          <WaterOrb size={84} face interactive={false} mood="happy" />
          <p className="mt-5 font-display text-[38px] leading-[1.04] font-bold tracking-tight text-balance sm:text-[50px]">{who?.headline ?? "Давай знакомиться"}</p>
          <p className="mt-3 max-w-[40ch] text-[17px] leading-relaxed text-ink-muted">{who?.lines[0] ?? "Четыре коротких раздела, и станет видно, какая работа тебе подойдёт."}</p>
          {next && <ButtonLink to={`/discover/${next.id}`} size="lg" iconRight={ArrowRight} className="mt-6">{who ? "Продолжить" : "Начать"}</ButtonLink>}
        </header>
        <ol aria-label="Разделы портрета" className="divide-y divide-line overflow-hidden rounded-[28px] bg-surface shadow-card">
          {LEVELS.map((l) => {
            const done = !!d.done[l.id];
            return (
              <li key={l.id}>
                <Link to={`/discover/${l.id}`} className="flex min-h-[76px] items-center gap-4 px-5 py-3.5 hover:bg-surface-sunken">
                  <span className={cx("grid size-9 shrink-0 place-items-center rounded-full text-[15px] font-bold tabular-nums", done ? "bg-ink text-canvas" : l.id === next?.id ? "bg-accent text-accent-ink" : "bg-surface-muted text-ink-muted")}>
                    {done ? <Check className="size-4" weight="bold" aria-label="Готово" /> : l.n}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[14px] text-ink-muted">{l.title}</span>
                    <span className="block text-[16.5px] leading-snug font-semibold">{done ? insight(l.id, d)?.headline ?? "Готово" : l.minutes}</span>
                  </span>
                  <ChevronRight className="size-4 shrink-0 text-ink-subtle" aria-hidden />
                </Link>
              </li>
            );
          })}
        </ol>
      </div>

      {rows.length > 0 && (
        <section className="mt-12">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-[24px] font-bold tracking-tight">{chosen ? "Твои направления" : "Тебе подходит"}</h2>
            {chosen && <Link to="/discover/directions" className="inline-flex min-h-11 items-center text-[15px] font-semibold text-ink-muted hover:text-ink">Изменить</Link>}
          </div>
          <ol className="mt-3 flex flex-col gap-2.5">
            {rows.map((f) => (
              <ProfRow key={f.prof.id} f={f} vacancies={vacancies} city={d.reality.city} onPath={active[0] === f.prof.id ? undefined : () => { startPath(f.prof.id); nav("/path/role"); }} />
            ))}
          </ol>
        </section>
      )}

      <footer className="mt-10 flex flex-wrap items-center justify-between gap-x-6 gap-y-1 pb-6 text-[14px] text-ink-subtle">
        <p>{NOT_A_VERDICT}</p>
        <button type="button" onClick={() => setConfirm(true)} className="inline-flex min-h-11 items-center gap-2 font-semibold hover:text-danger">
          <RotateCcw className="size-4" aria-hidden /> Начать с нуля
        </button>
      </footer>
      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title="Начать с нуля?"
        description={`Удалится с этого устройства: ${lower(RESET_LIST.join("; "))}. Вернуть не получится.`}
        confirmLabel="Стереть и начать"
        danger
        onConfirm={resetAll}
      />
    </div>
  );
}
