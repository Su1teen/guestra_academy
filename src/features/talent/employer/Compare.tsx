import { Link } from "react-router";
import { skillById } from "@/data/skills";
import type { CandidateCard } from "@/engine/talent";
import { EmptyState, Panel } from "@/ui/primitives";
import { EvidenceMark } from "../../careers/CareersPage";

/** Кандидаты рядом: требования роли, ожидания и подтверждения. Без общего балла. */
export function Compare({
  cards,
  vacancyId,
}: {
  cards: CandidateCard[];
  vacancyId: string;
}) {
  if (cards.length === 0)
    return (
      <EmptyState
        title="Некого сравнивать"
        text="Сравнение строится по откликам, подборке и взаимному интересу."
      />
    );
  const rows = cards[0].req.rows;
  return (
    <div>
      <Panel className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-left text-[13.5px]">
          <thead>
            <tr className="border-b border-line">
              <th
                scope="col"
                className="px-4 py-3 text-[12.5px] font-semibold text-ink-subtle"
              >
                Требование роли
              </th>
              {cards.map((c) => (
                <th key={c.candidate.id} scope="col" className="px-4 py-3">
                  <Link
                    to={`/talent/candidate/${c.candidate.id}?vacancy=${vacancyId}`}
                    className="font-bold text-ink hover:underline"
                  >
                    {c.view.anonymous ? `«${c.view.name}»` : c.view.name}
                  </Link>
                  <span className="block text-[12px] font-medium text-ink-subtle">
                    {c.view.headline}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.skillId} className="border-b border-line/70">
                <th scope="row" className="px-4 py-2.5 font-medium text-ink">
                  {skillById[r.skillId].name}
                </th>
                {cards.map((c) => (
                  <td key={c.candidate.id} className="px-4 py-2.5">
                    <EvidenceMark
                      level={
                        c.req.rows.find((x) => x.skillId === r.skillId)
                          ?.level ?? "none"
                      }
                    />
                  </td>
                ))}
              </tr>
            ))}
            <tr className="border-b border-line/70">
              <th scope="row" className="px-4 py-2.5 font-medium text-ink">
                Ожидания
              </th>
              {cards.map((c) => (
                <td
                  key={c.candidate.id}
                  className="px-4 py-2.5 text-ink-muted tabular"
                >
                  от {Math.round(c.candidate.talent.salaryMin / 1000)} тыс.
                  {c.candidate.talent.salaryFlexible ? ", обсуждаемо" : ""}
                </td>
              ))}
            </tr>
            <tr>
              <th scope="row" className="px-4 py-3 font-semibold text-ink">
                Подтверждено
              </th>
              {cards.map((c) => (
                <td
                  key={c.candidate.id}
                  className="px-4 py-3 font-bold text-ink tabular"
                >
                  {c.req.confirmed} из {c.req.total}
                  <span className="block text-[12px] font-medium text-ink-subtle">
                    {c.req.total - c.req.confirmed - c.req.practice > 0
                      ? `не оценено: ${c.req.total - c.req.confirmed - c.req.practice}`
                      : "все оценены"}
                  </span>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </Panel>
      <p className="mt-3 text-[12.5px] text-ink-subtle">
        «Не оценено» — не отказ: кандидату можно предложить обучение или
        практическую проверку. Решение принимает человек.
      </p>
    </div>
  );
}
