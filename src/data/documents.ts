/**
 * Справки, которые часть компаний просит при приёме. Источники — государственные сервисы.
 * Приложение хранит только согласие человека: ни ИИН, ни пароль, ни ЭЦП, ни содержание справки сюда не вводят.
 */
export type DocId = "crim" | "psy" | "narc" | "work";
export type GovId = "egov" | "enbek";
export interface DocKind {
  id: DocId;
  gov: GovId;
  title: string;
  /** Коротко, для строки в вакансии. */
  short: string;
  sees: string;
}
export const GOV: Record<GovId, { name: string; about: string; site: string }> = {
  egov: { name: "eGov.kz", about: "Портал электронного правительства", site: "https://egov.kz" },
  enbek: { name: "Enbek.kz", about: "Электронная биржа труда", site: "https://www.enbek.kz" },
};
export const DOCS: DocKind[] = [
  { id: "crim", gov: "egov", title: "Справка о судимости", short: "судимость", sees: "Есть судимость или нет" },
  { id: "psy", gov: "egov", title: "Психоневрологический учёт", short: "психоневрологический учёт", sees: "Состоит человек на учёте или нет" },
  { id: "narc", gov: "egov", title: "Наркологический учёт", short: "наркологический учёт", sees: "Состоит человек на учёте или нет" },
  { id: "work", gov: "enbek", title: "Трудовые договоры", short: "трудовой стаж", sees: "Где и сколько времени человек работал" },
];
export const docById = Object.fromEntries(DOCS.map((d) => [d.id, d])) as Record<DocId, DocKind>;
