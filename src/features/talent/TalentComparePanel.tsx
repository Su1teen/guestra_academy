import { Link } from "react-router";
import { ArrowLeftRight, ArrowUpRight, Award, X } from "lucide-react";
import type { TalentCandidate } from "@/domain/types";
import { Button, cx } from "@/ui/primitives";
import { CompetencyHexagon } from "../skills/CompetencyHexagon";
import { AVAILABILITY_META } from "../skills/ProfileEditorAndCv";

function CandidateSelect({
  label,
  dotCls,
  value,
  otherId,
  candidates,
  shortlist,
  onChange,
}: {
  label: string;
  dotCls: string;
  value: string;
  otherId: string;
  candidates: TalentCandidate[];
  shortlist: string[];
  onChange: (id: string) => void;
}) {
  const shortlisted = candidates.filter((c) => shortlist.includes(c.id));
  const others = candidates.filter((c) => !shortlist.includes(c.id));

  return (
    <label className="flex min-w-0 flex-1 items-center gap-2.5 rounded-xl border border-line bg-surface-sunken/70 px-3 py-2">
      <span className={cx("size-2.5 shrink-0 rounded-full", dotCls)} aria-hidden />
      <span className="sr-only">{label}</span>
      <select
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full min-w-0 bg-transparent text-[14px] font-bold text-ink focus:outline-none"
      >
        {shortlisted.length > 0 && (
          <optgroup label="Из шорт-листа">
            {shortlisted.map((c) => (
              <option key={c.id} value={c.id} disabled={c.id === otherId}>
                {c.name} · {c.rating}
              </option>
            ))}
          </optgroup>
        )}
        <optgroup label={shortlisted.length > 0 ? "Остальные кандидаты" : "Все кандидаты"}>
          {others.map((c) => (
            <option key={c.id} value={c.id} disabled={c.id === otherId}>
              {c.name} · {c.rating}
            </option>
          ))}
        </optgroup>
      </select>
    </label>
  );
}

/**
 * Head-to-head candidate comparison with overlaid 6-axis Competency Hexagons
 * (Botanical Emerald vs Champagne Gold) and side-by-side HR metrics.
 */
export function TalentComparePanel({
  candidates,
  shortlist,
  firstId,
  secondId,
  onChangeFirst,
  onChangeSecond,
  onSwap,
  onClose,
}: {
  candidates: TalentCandidate[];
  shortlist: string[];
  firstId: string;
  secondId: string;
  onChangeFirst: (id: string) => void;
  onChangeSecond: (id: string) => void;
  onSwap: () => void;
  onClose: () => void;
}) {
  const a = candidates.find((c) => c.id === firstId) ?? candidates[0];
  const b = candidates.find((c) => c.id === secondId && c.id !== a?.id) ?? candidates.find((c) => c.id !== a?.id);

  if (!a || !b) return null;

  const firstShort = a.name.split(" ")[0];
  const secondShort = b.name.split(" ")[0];
  const aLeadsCount = a.axes.filter((ax, i) => ax.score > (b.axes[i]?.score ?? 0)).length;
  const bLeadsCount = b.axes.filter((bx, i) => bx.score > (a.axes[i]?.score ?? 0)).length;

  return (
    <section
      aria-label="Сравнение кандидатов"
      className="animate-in mb-7 rounded-[22px] border border-line bg-surface p-5 shadow-card md:p-7"
    >
      {/* Header + close */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-[19px] font-extrabold tracking-tight text-ink">Сравнение кандидатов</h2>
          <p className="mt-0.5 text-[13.5px] text-ink-muted">
            Наложение гексагонов компетенций и ключевых показателей для выбора из шорт-листа
          </p>
        </div>
        <Button variant="ghost" size="sm" icon={X} onClick={onClose} aria-label="Закрыть сравнение">
          Свернуть
        </Button>
      </div>

      {/* Candidate pickers */}
      <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <CandidateSelect
          label="Первый кандидат для сравнения"
          dotCls="bg-emerald-600"
          value={a.id}
          otherId={b.id}
          candidates={candidates}
          shortlist={shortlist}
          onChange={onChangeFirst}
        />
        <button
          type="button"
          onClick={onSwap}
          aria-label="Поменять кандидатов местами"
          className="grid size-9 shrink-0 place-items-center self-center rounded-full border border-line bg-surface text-ink-muted transition-colors hover:border-line-strong hover:text-ink"
        >
          <ArrowLeftRight className="size-4" aria-hidden />
        </button>
        <CandidateSelect
          label="Второй кандидат для сравнения"
          dotCls="bg-brass"
          value={b.id}
          otherId={a.id}
          candidates={candidates}
          shortlist={shortlist}
          onChange={onChangeSecond}
        />
      </div>

      {/* Body: Overlaid Hexagon (left) + Head-to-head breakdown (right) */}
      <div className="mt-6 grid items-start gap-8 border-t border-line pt-6 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,1fr)]">
        <div>
          <CompetencyHexagon
            bare
            axes={a.axes}
            compareAxes={b.axes}
            primaryLabel={a.name}
            compareLabel={b.name}
            title={`Сравнение: ${a.name} и ${b.name}`}
          />
          <p className="mt-3 text-center text-[12.5px] text-ink-subtle">
            По осям: <strong className="text-emerald-700">{firstShort}</strong> лидирует в {aLeadsCount}, <strong className="text-brass-ink">{secondShort}</strong> — в {bLeadsCount} из 6 компетенций.
          </p>
        </div>

        <div className="flex min-w-0 flex-col gap-5">
          {/* Headline rating & profile comparison */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-emerald-100 bg-emerald-50/45 p-4">
              <div className="flex items-center gap-1.5 text-[12px] font-bold text-emerald-700">
                <span className="size-2 rounded-full bg-emerald-600" aria-hidden />
                <span className="truncate">{a.name}</span>
              </div>
              <p className="mt-2 text-[26px] font-extrabold leading-none text-ink tabular">
                {a.rating}
                <span className="ml-1 text-[12px] font-medium text-ink-subtle">/1000</span>
              </p>
              <p className="mt-1 text-[12px] font-semibold text-emerald-700">{a.levelLabel}</p>
              <p className="mt-2 text-[12px] text-ink-muted">
                {a.city} · опыт {a.yearsExperience} г. · {a.expectedSalary}
              </p>
              <p className="mt-1 flex items-center gap-2 text-[12px] text-ink-subtle">
                <span className="inline-flex items-center gap-1">
                  <Award className="size-3 text-brass" aria-hidden />
                  {a.certificates.length} серт.
                </span>
                <span>·</span>
                <span>{AVAILABILITY_META[a.availability].label}</span>
              </p>
            </div>

            <div className="rounded-2xl border border-[#e8d9bb] bg-brass-soft/45 p-4">
              <div className="flex items-center gap-1.5 text-[12px] font-bold text-brass-ink">
                <span className="size-2 rounded-full bg-brass" aria-hidden />
                <span className="truncate">{b.name}</span>
              </div>
              <p className="mt-2 text-[26px] font-extrabold leading-none text-ink tabular">
                {b.rating}
                <span className="ml-1 text-[12px] font-medium text-ink-subtle">/1000</span>
              </p>
              <p className="mt-1 text-[12px] font-semibold text-brass-ink">{b.levelLabel}</p>
              <p className="mt-2 text-[12px] text-ink-muted">
                {b.city} · опыт {b.yearsExperience} г. · {b.expectedSalary}
              </p>
              <p className="mt-1 flex items-center gap-2 text-[12px] text-ink-subtle">
                <span className="inline-flex items-center gap-1">
                  <Award className="size-3 text-brass" aria-hidden />
                  {b.certificates.length} серт.
                </span>
                <span>·</span>
                <span>{AVAILABILITY_META[b.availability].label}</span>
              </p>
            </div>
          </div>

          {/* Axis-by-axis delta table */}
          <div>
            <p className="mb-2 text-[12px] font-bold uppercase tracking-[0.06em] text-ink-subtle">Сравнение по 6 осям</p>
            <ul className="divide-y divide-line border-y border-line">
              {a.axes.map((ax, i) => {
                const bx = b.axes[i];
                const diff = ax.score - bx.score;
                return (
                  <li key={ax.id} className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-3 py-2.5 text-[13.5px]">
                    <span className="font-semibold text-ink">{ax.label}</span>
                    <span className="flex items-center gap-2 tabular">
                      <span className={cx("font-bold", diff >= 0 ? "text-emerald-700" : "text-ink-muted")}>{ax.score}</span>
                      <span className="text-ink-subtle">/</span>
                      <span className={cx("font-bold", diff <= 0 ? "text-brass-ink" : "text-ink-muted")}>{bx.score}</span>
                    </span>
                    <span className="w-[92px] text-right text-[12px] font-semibold tabular">
                      {diff === 0 ? (
                        <span className="text-ink-subtle">равно</span>
                      ) : diff > 0 ? (
                        <span className="text-emerald-700">+{diff} {firstShort}</span>
                      ) : (
                        <span className="text-brass-ink">+{Math.abs(diff)} {secondShort}</span>
                      )}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Direct CV links */}
          <div className="flex flex-wrap gap-2.5 pt-1">
            <Link
              to={`/talent/${a.id}`}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-[11px] border border-line-strong bg-surface px-3.5 py-2 text-[13px] font-semibold text-ink transition-colors hover:bg-surface-sunken"
            >
              CV · {firstShort}
              <ArrowUpRight className="size-3.5 text-ink-subtle" aria-hidden />
            </Link>
            <Link
              to={`/talent/${b.id}`}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-[11px] border border-line-strong bg-surface px-3.5 py-2 text-[13px] font-semibold text-ink transition-colors hover:bg-surface-sunken"
            >
              CV · {secondShort}
              <ArrowUpRight className="size-3.5 text-ink-subtle" aria-hidden />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
