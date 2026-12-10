import { useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { Search } from "lucide-react";
import { useApp } from "@/store/store";
import { programs, simulations } from "@/data/programs";
import { exams } from "@/data/exams";
import { skills } from "@/data/skills";
import { searchRules, terms } from "@/engine/sop";
import { EmptyState, PageHeader, Panel, SectionTitle } from "@/ui/primitives";

interface Hit {
  id: string;
  title: string;
  meta: string;
  to: string;
}

function matches(query: string, ...fields: string[]) {
  const q = terms(query);
  if (!q.length) return false;
  const hay = new Set(terms(fields.join(" ")));
  const raw = fields.join(" ").toLowerCase();
  return q.every((t) => hay.has(t) || raw.includes(t));
}

/** One search over everything a person works with: materials, programs, practice, exams, skills and standards. */
export function SearchPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const q = params.get("q") ?? "";
  const [input, setInput] = useState(q);
  const lessons = useApp((s) => s.lessons);
  const sops = useApp((s) => s.sops);
  const role = useApp((s) => s.role);

  const groups = useMemo(() => {
    if (!q.trim()) return [];
    const g: Array<{ title: string; hits: Hit[] }> = [
      {
        title: "Материалы",
        hits: lessons
          .filter((l) => (role === "learner" ? l.status === "published" : l.status !== "archived") && matches(q, l.title, l.summary, l.section))
          .map((l) => ({ id: l.id, title: l.title, meta: `${l.section} · ${l.minutes} мин`, to: `/learning/lesson/${l.id}` })),
      },
      {
        title: "Программы",
        hits: programs.filter((p) => matches(q, p.title, p.summary)).map((p) => ({ id: p.id, title: p.title, meta: "Программа", to: `/learning/program/${p.id}` })),
      },
      {
        title: "Практика",
        hits: simulations
          .filter((x) => matches(q, x.title, x.situation, x.goal))
          .map((x) => ({ id: x.id, title: x.title, meta: `${x.mechanicLabel} · ${x.minutes} мин`, to: `/simulation/${x.id}` })),
      },
      {
        title: "Экзамены",
        hits: exams.filter((e) => matches(q, e.title)).map((e) => ({ id: e.id, title: e.title, meta: "Экзамен", to: `/assessment/${e.id}` })),
      },
      {
        title: "Навыки",
        hits: skills.filter((k) => matches(q, k.name, k.behavior, k.group)).map((k) => ({ id: k.id, title: k.name, meta: k.group, to: `/skills` })),
      },
      {
        title: "Стандарты",
        hits: searchRules(sops, q)
          .slice(0, 6)
          .map((h) => ({ id: `${h.sop.id}-${h.rule.id}`, title: h.rule.text, meta: `${h.sop.code} v${h.sop.version}, п. ${h.rule.id}`, to: `/standards/${h.sop.id}#rule-${h.rule.id}` })),
      },
    ];
    return g.filter((x) => x.hits.length > 0);
  }, [q, lessons, sops, role]);

  return (
    <div className="animate-in mx-auto max-w-[960px]">
      <PageHeader title="Поиск" />
      <form
        role="search"
        className="relative mb-7"
        onSubmit={(e) => {
          e.preventDefault();
          navigate(`/search?q=${encodeURIComponent(input.trim())}`);
        }}
      >
        <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-subtle" aria-hidden />
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          type="search"
          aria-label="Поиск"
          placeholder="Курсы, тренировки, экзамены, стандарты…"
          className="h-12 w-full rounded-[12px] border border-line-strong bg-surface pl-10 pr-4 text-[15px] text-ink"
        />
      </form>

      {!q.trim() ? null : groups.length === 0 ? (
        <EmptyState icon={Search} title="Ничего не найдено" text="Попробуйте другую формулировку или задайте вопрос в разделе «Стандарты»." />
      ) : (
        <div className="flex flex-col gap-7">
          {groups.map((g) => (
            <section key={g.title} aria-label={g.title}>
              <SectionTitle>
                {g.title} <span className="text-[14px] font-medium text-ink-subtle">· {g.hits.length}</span>
              </SectionTitle>
              <Panel className="overflow-hidden">
                <ul className="divide-y divide-line">
                  {g.hits.map((h) => (
                    <li key={h.id}>
                      <Link to={h.to} className="block px-5 py-3.5 transition-colors hover:bg-surface-sunken/70">
                        <span className="block text-[14.5px] font-semibold text-ink">{h.title}</span>
                        <span className="mt-0.5 block text-[12.5px] text-ink-subtle">{h.meta}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </Panel>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
