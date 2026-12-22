import { DOCS, docById, type DocId } from "@/data/documents";
import type { Vacancy } from "@/domain/types";

/** Каких справок не хватает, чтобы откликнуться. Пусто — вакансия открыта. */
export const missingDocs = (v: Pick<Vacancy, "requires">, granted: DocId[]): DocId[] => (v.requires ?? []).filter((d) => !granted.includes(d));

/** «судимость и наркологический учёт» — в порядке списка справок. */
export function docsText(ids: DocId[]): string {
  const t = DOCS.filter((d) => ids.includes(d.id)).map((d) => docById[d.id].short);
  return t.length < 2 ? (t[0] ?? "") : `${t.slice(0, -1).join(", ")} и ${t[t.length - 1]}`;
}
