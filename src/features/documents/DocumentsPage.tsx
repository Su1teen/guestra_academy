import { useState } from "react";
import { Link, Navigate, useSearchParams } from "react-router";
import { DOCS, GOV, type GovId } from "@/data/documents";
import { missingDocs } from "@/engine/documents";
import { useApp } from "@/store/store";
import { usePath } from "@/features/path/pathStore";
import { Modal } from "@/ui/dialog";
import { Button, ButtonLink, cx } from "@/ui/primitives";
import { plural } from "@/ui/format";
import { ArrowRight, Check, Lock } from "@/ui/icons";
import { Consent } from "./DocsGate";
import { useDocs } from "./docsStore";

/** «Справки»: согласие на eGov и Enbek. Шаг после резюме, который можно пропустить. */
export function DocumentsPage() {
  const [params] = useSearchParams();
  const journey = params.get("from") === "journey";
  const hasAccount = usePath((s) => !!s.account);
  const { granted, revoke, skip } = useDocs();
  const vacancies = useApp((s) => s.vacancies);
  const [ask, setAsk] = useState<GovId | null>(null);
  if (!hasAccount) return <Navigate to="/start" replace />;
  const market = vacancies.filter((v) => v.status === "open" && !v.internal);
  const open = market.filter((v) => !missingDocs(v, granted).length).length;
  const locked = market.length - open;
  const w = (n: number) => plural(n, "вакансия", "вакансии", "вакансий");
  const need = ask ? DOCS.filter((d) => d.gov === ask && !granted.includes(d.id)).map((d) => d.id) : [];
  return (
    <div className="mx-auto w-full max-w-[960px]">
      <h1 className="font-display text-[32px] leading-[1.06] font-bold tracking-tight sm:text-[42px]">Справки</h1>
      <p className="mt-3 max-w-[56ch] text-pretty text-[16.5px] leading-relaxed text-ink-muted">Где есть дети, вода, деньги или машина, компании просят справки. Подключи госсервисы или пропусти: большинство вакансий открыто и так.</p>

      <div className="mt-6 grid gap-4 lg:grid-cols-[1fr_300px] lg:gap-6">
        <div className="flex flex-col gap-4">
          {(Object.keys(GOV) as GovId[]).map((g) => {
            const docs = DOCS.filter((d) => d.gov === g);
            const all = docs.every((d) => granted.includes(d.id));
            const some = docs.some((d) => granted.includes(d.id));
            return (
              <section key={g} aria-labelledby={`gov-${g}`} className="rounded-[28px] bg-surface p-5 shadow-card sm:p-6">
                <h2 id={`gov-${g}`} className="font-display text-[23px] font-bold tracking-tight">{GOV[g].name}</h2>
                <p className="text-[14.5px] text-ink-muted">{GOV[g].about}</p>
                <ul className="mt-3">
                  {docs.map((d) => {
                    const on = granted.includes(d.id);
                    return (
                      <li key={d.id} className="flex items-center gap-3 border-t border-line py-3">
                        <span className="min-w-0 flex-1">
                          <span className="block text-[16px] font-semibold">{d.title}</span>
                          <span className="block text-[14px] leading-snug text-ink-muted">{on ? "Доступ разрешён. Запросим, когда откликнешься" : d.sees}</span>
                        </span>
                        {on && <span className="anim-pop-in grid size-8 shrink-0 place-items-center rounded-full bg-accent text-accent-ink"><Check className="size-4.5" weight="bold" aria-hidden /></span>}
                      </li>
                    );
                  })}
                </ul>
                <div className="mt-3 flex flex-wrap gap-2">
                  {!all && <Button size="lg" className="flex-1 sm:flex-none" onClick={() => setAsk(g)}>Подключить {GOV[g].name}</Button>}
                  {some && <Button size="lg" variant="secondary" onClick={() => revoke(docs.map((d) => d.id))}>Забрать доступ</Button>}
                </div>
              </section>
            );
          })}
        </div>

        <aside className="lg:sticky lg:top-8 lg:self-start">
          <dl className="grid grid-cols-2 gap-4 lg:grid-cols-1" aria-live="polite">
            <div>
              <dd key={open} className="anim-why font-display text-[48px] leading-none font-bold tracking-tight tabular-nums">{open}</dd>
              <dt className="mt-1 text-[15px] text-ink-muted">{w(open)} сейчас {plural(open, "открыта", "открыты", "открыты")} тебе</dt>
            </div>
            <div>
              <dd key={locked} className={cx("anim-why flex items-center gap-2 font-display text-[48px] leading-none font-bold tracking-tight tabular-nums", locked === 0 && "text-ink-subtle")}>{locked}{locked > 0 && <Lock className="size-6 text-ink-subtle" aria-hidden />}</dd>
              <dt className="mt-1 text-[15px] text-ink-muted">{w(locked)} со справками</dt>
            </div>
          </dl>
          <div className="mt-5 flex flex-col gap-2">
            {journey ? (
              <>
                <ButtonLink to="/day/fo" size="lg" iconRight={ArrowRight} onClick={() => !granted.length && skip()}>{granted.length ? "Дальше" : "Дальше без справок"}</ButtonLink>
                <Link to="/talent?tab=match" onClick={() => !granted.length && skip()} className="grid min-h-12 place-items-center rounded-full text-[15px] font-semibold text-ink-muted hover:bg-surface-muted hover:text-ink">Сразу к вакансиям</Link>
              </>
            ) : (
              <ButtonLink to="/talent?tab=all&open=1" size="lg" iconRight={ArrowRight}>Смотреть открытые</ButtonLink>
            )}
          </div>
        </aside>
      </div>

      {ask && (
        <Modal open onOpenChange={(o) => !o && setAsk(null)} title={`Доступ к ${GOV[ask].name}`} description="Разрешаешь Guestra запросить эти сведения, когда откликнешься на вакансию, где они нужны.">
          <Consent ids={need} confirm="Разрешить доступ" onDone={() => setAsk(null)} />
        </Modal>
      )}
    </div>
  );
}
