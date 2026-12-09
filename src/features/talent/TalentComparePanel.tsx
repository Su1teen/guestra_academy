import { Link } from "react-router";
import { ArrowLeftRight, ArrowUpRight, Award, Bookmark, X } from "lucide-react";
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
    <label className="flex min-w-0 flex-1 items-center gap-2.5 rounded-xl border border-line bg-surface-sunken/70 px-3 py-2 transition-colors focus-within:border-brand-900 focus-within:bg-surface">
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
 * Head-to-head candidate comparison with overlaid 6-axis competency radar
 * (Sapphire Cobalt vs Violet), strengths summary, dual bars, and shortlist actions.
 */
export function TalentComparePanel({
  candidates,
  shortlist,
  firstId,
  secondId,
  onChangeFirst,
  onChangeSecond,
  onToggleShortlist,
  onSwap,
  onClose,
}: {
  candidates: TalentCandidate[];
  shortlist: string[];
  firstId: string;
  secondId: string;
  onChangeFirst: (id: string) => void;
  onChangeSecond: (id: string) => void;
  onToggleShortlist: (id: string) => void;
  onSwap: () => void;
  onClose: () => void;
}) {
  const a = candidates.find((c) => c.id === firstId) ?? candidates[0];
  const b = candidates.find((c) => c.id === secondId && c.id !== a?.id) ?? candidates.find((c) => c.id !== a?.id);

  if (!a || !b) return null;

  const firstShort = a.name.split(" ")[0];
  const secondShort = b.name.split(" ")[0];
  const aTopAxes = a.axes
    .map((ax, i) => ({ label: ax.label, diff: ax.score - (b.axes[i]?.score ?? 0) }))
    .filter((x) => x.diff > 0)
    .sort((x, y) => y.diff - x.diff);
  const bTopAxes = b.axes
    .map((bx, i) => ({ label: bx.label, diff: bx.score - (a.axes[i]?.score ?? 0) }))
    .filter((x) => x.diff > 0)
    .sort((x, y) => y.diff - x.diff);

  const aSaved = shortlist.includes(a.id);
  const bSaved = shortlist.includes(b.id);

  return (
    <section
      aria-label="Сравнение кандидатов"
      className="animate-in mb-7 rounded-[20px] border border-line bg-surface p-5 shadow-card md:p-7"
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-[19px] font-extrabold tracking-tight text-ink">Сравнение кандидатов</h2>
          <p className="mt-0.5 text-[13.5px] text-ink-muted">
            Сопоставление профиля компетенций, рейтинга и условий для выбора из шорт-листа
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
          dotCls="bg-brand-900"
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
          className="grid size-9 shrink-0 place-items-center self-center rounded-lg border border-line bg-surface text-ink-muted transition-colors hover:border-line-strong hover:text-ink"
        >
          <ArrowLeftRight className="size-4" aria-hidden />
        </button>
        <CandidateSelect
          label="Второй кандидат для сравнения"
          dotCls="bg-violet-600"
          value={b.id}
          otherId={a.id}
          candidates={candidates}
          shortlist={shortlist}
          onChange={onChangeSecond}
        />
      </div>

      {/* Body */}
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

          {/* Executive strengths callout */}
          <div className="mt-3 rounded-xl bg-surface-sunken p-3.5 text-[13px] leading-relaxed">
            <p className="text-ink-muted">
              <strong className="text-brand-900">{firstShort}</strong> сильнее в:{" "}
              <span className="font-semibold text-ink">
                {aTopAxes.length ? aTopAxes.slice(0, 2).map((x) => `${x.label} (+${x.diff})`).join(", ") : "равный уровень"}
              </span>
              .{" "}
              <strong className="text-violet-700">{secondShort}</strong> сильнее в:{" "}
              <span className="font-semibold text-ink">
                {bTopAxes.length ? bTopAxes.slice(0, 2).map((x) => `${x.label} (+${x.diff})`).join(", ") : "равный уровень"}
              </span>
              .
            </p>
          </div>
        </div>

        <div className="flex min-w-0 flex-col gap-5">
          {/* Headline rating & profile comparison */}
          <div className="grid gap-3 sm:grid-cols-2">
            {[
              { c: a, saved: aSaved, border: "border-brand-100 bg-brand-50/45", dot: "bg-brand-900", accent: "text-brand-900" },
              { c: b, saved: bSaved, border: "border-violet-100 bg-violet-50/50", dot: "bg-violet-600", accent: "text-violet-700" },
            ].map(({ c, saved, border, dot, accent }) => (
              <div key={c.id} className={cx("rounded-2xl border p-4", border)}>
                <div className="flex items-center justify-between gap-2">
                  <span className={cx("flex min-w-0 items-center gap-1.5 text-[12.5px] font-bold", accent)}>
                    <span className={cx("size-2 shrink-0 rounded-full", dot)} aria-hidden />
                    <span className="truncate">{c.name}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => onToggleShortlist(c.id)}
                    aria-label={saved ? `Убрать ${c.name} из шорт-листа` : `Добавить ${c.name} в шорт-лист`}
                    aria-pressed={saved}
                    className={cx(
                      "grid size-7 shrink-0 place-items-center rounded-lg border transition-colors",
                      saved
                        ? "border-brand-900 bg-brand-900 text-white"
                        : "border-line bg-surface text-ink-subtle hover:border-line-strong hover:text-ink",
                    )}
                  >
                    <Bookmark className={cx("size-3.5", saved && "fill-current")} aria-hidden />
                  </button>
                </div>
                <p className="mt-2 text-[26px] font-extrabold leading-none text-ink tabular">
                  {c.rating}
                  <span className="ml-1 text-[12px] font-medium text-ink-subtle">/1000</span>
                </p>
                <p className={cx("mt-1 text-[12px] font-semibold", accent)}>{c.levelLabel}</p>
                <p className="mt-2 text-[12px] text-ink-muted">
                  {c.city} · опыт {c.yearsExperience} г. · {c.expectedSalary}
                </p>
                <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px] text-ink-subtle">
                  <span className="inline-flex items-center gap-1">
                    <Award className="size-3 text-brass" aria-hidden />
                    {c.certificates.length} серт.
                  </span>
                  <span>·</span>
                  <span>{AVAILABILITY_META[c.availability].label}</span>
                </p>
              </div>
            ))}
          </div>

          {/* Visual dual-bar competency comparison */}
          <div>
            <p className="mb-2.5 text-[12px] font-bold uppercase tracking-[0.06em] text-ink-subtle">Сравнение по 6 компетенциям</p>
            <ul className="divide-y divide-line border-y border-line">
              {a.axes.map((ax, i) => {
                const bx = b.axes[i];
                const diff = ax.score - bx.score;
                return (
                  <li key={ax.id} className="py-2.5">
                    <div className="flex items-center justify-between gap-2 text-[13px]">
                      <span className="font-semibold text-ink">{ax.label}</span>
                      <span className="flex items-center gap-2 tabular">
                        <span className={cx("font-bold", diff >= 0 ? "text-brand-900" : "text-ink-muted")}>{ax.score}</span>
                        <span className="text-ink-subtle">/</span>
                        <span className={cx("font-bold", diff <= 0 ? "text-violet-700" : "text-ink-muted")}>{bx.score}</span>
                        <span className="w-[74px] text-right text-[11.5px] font-semibold">
                          {diff === 0 ? (
                            <span className="text-ink-subtle">равно</span>
                          ) : diff > 0 ? (
                            <span className="text-brand-900">+{diff} {firstShort}</span>
                          ) : (
                            <span className="text-violet-700">+{Math.abs(diff)} {secondShort}</span>
                          )}
                        </span>
                      </span>
                    </div>
                    <div className="mt-1.5 flex flex-col gap-1">
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-muted">
                        <div className="h-full rounded-full bg-brand-900 transition-[width] duration-300" style={{ width: `${ax.score}%` }} />
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-muted">
                        <div className="h-full rounded-full bg-violet-600 transition-[width] duration-300" style={{ width: `${bx.score}%` }} />
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Direct profile links */}
          <div className="flex flex-wrap gap-2.5 pt-1">
            <Link
              to={`/talent/${a.id}`}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-[11px] border border-line-strong bg-surface px-3.5 py-2 text-[13px] font-semibold text-ink transition-colors hover:border-brand-900/40 hover:text-brand-900"
            >
              Профиль · {firstShort}
              <ArrowUpRight className="size-3.5 text-ink-subtle" aria-hidden />
            </Link>
            <Link
              to={`/talent/${b.id}`}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-[11px] border border-line-strong bg-surface px-3.5 py-2 text-[13px] font-semibold text-ink transition-colors hover:border-violet-600/40 hover:text-violet-700"
            >
              Профиль · {secondShort}
              <ArrowUpRight className="size-3.5 text-ink-subtle" aria-hidden />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
