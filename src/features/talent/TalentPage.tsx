import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { Award, Bookmark, Briefcase, ChevronRight, MapPin, Scale, Search, Users } from "lucide-react";
import { useApp } from "@/store/store";
import { departments } from "@/data/org";
import { talentSeed } from "@/data/talent";
import { learnerAsTalentCandidate } from "@/engine/rating";
import type { AvailabilityStatus, TalentCandidate } from "@/domain/types";
import { Button, EmptyState, PageHeader, Pill, cx } from "@/ui/primitives";
import { CompetencyHexagon } from "../skills/CompetencyHexagon";
import { AVAILABILITY_META } from "../skills/ProfileEditorAndCv";
import { TalentComparePanel } from "./TalentComparePanel";

const AVATAR_TONE: Record<TalentCandidate["avatarTone"], string> = {
  blue: "from-brand-900 to-sky-500",
  emerald: "from-emerald-600 to-teal-500",
  indigo: "from-indigo-600 to-brand-900",
  amber: "from-amber-500 to-orange-500",
  teal: "from-teal-600 to-emerald-500",
  rose: "from-rose-500 to-pink-500",
};

export function useAllCandidates() {
  const s = useApp();
  return useMemo(() => {
    const list: TalentCandidate[] = [];
    if (s.profile.visibleInTalent) list.push(learnerAsTalentCandidate(s));
    return [...list, ...talentSeed];
  }, [s]);
}

export function TalentPage() {
  const candidates = useAllCandidates();
  const shortlist = useApp((x) => x.shortlist);
  const invites = useApp((x) => x.invites);
  const toggleShortlist = useApp((x) => x.toggleShortlist);
  const [params, setParams] = useSearchParams();

  const [q, setQ] = useState("");
  const [city, setCity] = useState("");
  const [dept, setDept] = useState("");
  const [avail, setAvail] = useState<AvailabilityStatus | "">("");
  const [minRating, setMinRating] = useState(0);
  const [onlyShortlist, setOnlyShortlist] = useState(false);

  // Pick smart default pair (shortlist candidates first, then top-rated)
  const ranked = useMemo(() => [...candidates].sort((a, b) => b.rating - a.rating), [candidates]);
  const defaultPair = useMemo<[string, string]>(() => {
    const ordered = [
      ...ranked.filter((c) => shortlist.includes(c.id)),
      ...ranked.filter((c) => !shortlist.includes(c.id)),
    ];
    return [ordered[0]?.id ?? "", ordered[1]?.id ?? ordered[0]?.id ?? ""];
  }, [ranked, shortlist]);

  const [compareOpen, setCompareOpen] = useState(() => params.get("compare") === "1");
  const [comparePair, setComparePair] = useState<[string, string]>(defaultPair);

  const openCompare = () => {
    setCompareOpen((prev) => {
      const next = !prev;
      if (next && (!comparePair[0] || !comparePair[1] || comparePair[0] === comparePair[1])) {
        setComparePair(defaultPair);
      }
      const nextParams = new URLSearchParams(params);
      if (next) nextParams.set("compare", "1");
      else nextParams.delete("compare");
      setParams(nextParams, { replace: true });
      return next;
    });
  };

  const toggleInCompare = (id: string) => {
    setComparePair(([a, b]) => {
      if (a === id) return [b, defaultPair.find((x) => x !== b && x !== id) ?? b];
      if (b === id) return [a, defaultPair.find((x) => x !== a && x !== id) ?? a];
      return [a || defaultPair[0], id];
    });
    if (!compareOpen) {
      setCompareOpen(true);
      const nextParams = new URLSearchParams(params);
      nextParams.set("compare", "1");
      setParams(nextParams, { replace: true });
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const cities = useMemo(() => [...new Set(candidates.map((c) => c.city))], [candidates]);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return candidates
      .filter((c) => {
        if (onlyShortlist && !shortlist.includes(c.id)) return false;
        if (city && c.city !== city) return false;
        if (dept && c.departmentId !== dept) return false;
        if (avail && c.availability !== avail) return false;
        if (c.rating < minRating) return false;
        if (needle) {
          const hay = `${c.name} ${c.headline} ${c.roleTitle} ${c.city} ${c.specializations.join(" ")} ${c.languages.join(" ")}`.toLowerCase();
          if (!hay.includes(needle)) return false;
        }
        return true;
      })
      .sort((a, b) => b.rating - a.rating);
  }, [candidates, q, city, dept, avail, minRating, onlyShortlist, shortlist]);

  const anyFilter = !!(q || city || dept || avail || minRating > 0 || onlyShortlist);
  const clear = () => {
    setQ("");
    setCity("");
    setDept("");
    setAvail("");
    setMinRating(0);
    setOnlyShortlist(false);
  };

  const fieldCls =
    "h-10 w-full min-w-0 rounded-[11px] border border-line bg-surface px-3 text-[13.5px] font-medium text-ink shadow-sm transition-colors hover:border-line-strong focus:border-brand-900 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-brand-900";

  return (
    <div className="animate-in">
      <PageHeader
        title="Таланты и найм"
        description="Специалисты HoReCa с подтверждённым рейтингом, профилем компетенций, сертификатами и готовым резюме."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {candidates.length >= 2 && (
              <Button variant={compareOpen ? "primary" : "secondary"} icon={Scale} onClick={openCompare}>
                {compareOpen ? "Скрыть сравнение" : "Сравнить кандидатов"}
              </Button>
            )}
            <Button
              variant={onlyShortlist ? "primary" : "secondary"}
              icon={Bookmark}
              onClick={() => setOnlyShortlist((v) => !v)}
            >
              Шорт-лист · {shortlist.length}
            </Button>
          </div>
        }
      />

      {compareOpen && candidates.length >= 2 && (
        <TalentComparePanel
          candidates={ranked}
          shortlist={shortlist}
          firstId={comparePair[0] || defaultPair[0]}
          secondId={comparePair[1] || defaultPair[1]}
          onChangeFirst={(id) => setComparePair(([, b]) => [id, b])}
          onChangeSecond={(id) => setComparePair(([a]) => [a, id])}
          onToggleShortlist={toggleShortlist}
          onSwap={() => setComparePair(([a, b]) => [b, a])}
          onClose={openCompare}
        />
      )}

      {/* Filter bar */}
      <div className="mb-6 rounded-[18px] border border-line bg-surface p-4 shadow-card">
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.5fr)_repeat(4,minmax(0,1fr))]">
          <label className="relative">
            <span className="sr-only">Поиск кандидата</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-subtle" aria-hidden />
            <input
              type="search"
              autoComplete="off"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Роль, навык, язык, город…"
              className={cx(fieldCls, "w-full pl-9")}
            />
          </label>
          <select aria-label="Подразделение" value={dept} onChange={(e) => setDept(e.target.value)} className={fieldCls}>
            <option value="">Все направления</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
          <select aria-label="Город" value={city} onChange={(e) => setCity(e.target.value)} className={fieldCls}>
            <option value="">Все города</option>
            {cities.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select aria-label="Статус поиска" value={avail} onChange={(e) => setAvail(e.target.value as AvailabilityStatus | "")} className={fieldCls}>
            <option value="">Любой статус</option>
            <option value="actively_looking">Активно ищет</option>
            <option value="open">Открыт к предложениям</option>
          </select>
          <select aria-label="Минимальный рейтинг" value={minRating} onChange={(e) => setMinRating(Number(e.target.value))} className={fieldCls}>
            <option value={0}>Любой рейтинг</option>
            <option value={650}>Рейтинг 650+</option>
            <option value={800}>Рейтинг 800+ (Senior Ready)</option>
            <option value={880}>Рейтинг 880+ (Топ)</option>
          </select>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[13px] text-ink-muted">
          <span aria-live="polite" className="tabular">
            Найдено кандидатов: <strong className="text-ink">{filtered.length}</strong> из {candidates.length}
          </span>
          {anyFilter && (
            <button onClick={clear} className="font-semibold text-brand-900 hover:underline">
              Сбросить фильтры
            </button>
          )}
        </div>
      </div>

      {/* Candidate grid */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={Users}
          title="Подходящих кандидатов не найдено"
          text="Попробуйте ослабить фильтры по рейтингу, городу или направлению."
          action={
            <Button variant="secondary" onClick={clear}>
              Сбросить фильтры
            </Button>
          }
        />
      ) : (
        <ul className="grid gap-5 md:grid-cols-2">
          {filtered.map((c) => {
            const av = AVAILABILITY_META[c.availability];
            const saved = shortlist.includes(c.id);
            const invited = invites.some((inv) => inv.candidateId === c.id);
            return (
              <li key={c.id} className="card-interactive flex min-w-0 flex-col justify-between p-4 sm:p-5">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-3.5">
                      <span
                        className={cx(
                          "grid size-13 shrink-0 place-items-center rounded-2xl bg-gradient-to-br text-[16px] font-extrabold text-white shadow-sm",
                          AVATAR_TONE[c.avatarTone],
                        )}
                      >
                        {c.initials}
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link to={`/talent/${c.id}`} className="text-[17px] font-extrabold leading-tight text-ink hover:text-brand-900">
                            {c.name}
                          </Link>
                          {c.isCurrentLearner && <Pill tone="brand">Ваш профиль</Pill>}
                        </div>
                        <p className="mt-0.5 line-clamp-1 text-[13.5px] font-semibold text-ink-muted">{c.headline}</p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-ink-subtle">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="size-3.5" aria-hidden />
                            {c.city}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Briefcase className="size-3.5" aria-hidden />
                            {c.yearsExperience} г. · {c.expectedSalary}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        onClick={() => toggleInCompare(c.id)}
                        aria-label={`Сравнить ${c.name}`}
                        aria-pressed={compareOpen && comparePair.includes(c.id)}
                        title="Сравнить компетенции кандидата"
                        className={cx(
                          "grid size-9 place-items-center rounded-xl border transition-colors",
                          compareOpen && comparePair.includes(c.id)
                            ? "border-violet-600 bg-violet-50 text-violet-700"
                            : "border-line bg-surface text-ink-subtle hover:border-line-strong hover:text-ink",
                        )}
                      >
                        <Scale className="size-4" aria-hidden />
                      </button>
                      <button
                        onClick={() => toggleShortlist(c.id)}
                        aria-label={saved ? `Убрать ${c.name} из шорт-листа` : `Добавить ${c.name} в шорт-лист`}
                        aria-pressed={saved}
                        title={saved ? "В шорт-листе" : "Добавить в шорт-лист"}
                        className={cx(
                          "grid size-9 place-items-center rounded-xl border transition-all",
                          saved
                            ? "border-brand-900 bg-brand-900 text-white shadow-[0_2px_8px_-2px_rgb(41_82_255_/_0.5)] hover:bg-brand-800"
                            : "border-line bg-surface text-ink-subtle hover:border-brand-900/40 hover:text-brand-900",
                        )}
                      >
                        <Bookmark className={cx("size-4", saved && "fill-current")} aria-hidden />
                      </button>
                    </div>
                  </div>

                  {/* Mini Hexagon + Platform Rating & Stats */}
                  <div className="mt-4 flex items-center gap-4 border-y border-line py-4">
                    <CompetencyHexagon axes={c.axes} compact className="size-18" />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline gap-2">
                        <span className="text-[22px] font-extrabold text-ink tabular">{c.rating}</span>
                        <span className="text-[12px] text-ink-subtle">/ 1000</span>
                        <span className="text-[12.5px] font-semibold text-emerald-700">· {c.levelLabel}</span>
                      </div>
                      <div className="mt-1.5 flex flex-wrap gap-x-3.5 gap-y-1 text-[12.5px] text-ink-muted">
                        <span className="inline-flex items-center gap-1">
                          <Award className="size-3.5 text-brass" aria-hidden />
                          {c.certificates.length} серт.
                        </span>
                        <span>{c.stats.simulations} симуляций</span>
                        <span>{c.stats.verifiedSkills} подтв. навыков</span>
                      </div>
                      <p className="mt-1.5 text-[12px] font-semibold text-ink-subtle">
                        {av.label}
                        {invited && <span className="ml-2 text-emerald-700">· Приглашён на интервью</span>}
                      </p>
                    </div>
                  </div>

                  {/* Top 3 Specializations */}
                  <div className="mt-3.5 flex flex-wrap gap-1.5">
                    {c.specializations.slice(0, 3).map((sp) => (
                      <span key={sp} className="rounded-full bg-surface-sunken px-2.5 py-0.5 text-[12px] font-medium text-ink-muted">
                        {sp}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between gap-3 border-t border-line pt-3.5">
                  <span className="truncate text-[12.5px] text-ink-subtle">{c.languages.slice(0, 2).join(" · ")}</span>
                  <Link
                    to={`/talent/${c.id}`}
                    className="inline-flex shrink-0 items-center gap-1 text-[13.5px] font-bold text-brand-900 hover:text-brand-800"
                  >
                    Открыть профиль
                    <ChevronRight className="size-4" aria-hidden />
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
