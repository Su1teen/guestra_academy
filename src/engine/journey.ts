/** Путь человека одной линией: портрет → резюме → пробный день → справки (по желанию) → вакансии. Одна правда для всех экранов. */
export type JourneyId = "profile" | "cv" | "day" | "docs" | "jobs";
export interface JourneyStep {
  id: JourneyId;
  title: string;
  text: string;
  /** Сколько займёт; у вакансий времени нет. */
  time: string;
  to: string;
  cta: string;
  optional?: boolean;
  done: boolean;
  /** Не сделан, но человек уже прошёл мимо: галочки нет, и назад не зовём. */
  skipped?: boolean;
}
export interface JourneyInput {
  /** Раздел «Открытий», который следующий; undefined — все пройдены. */
  nextLevel?: string;
  cv: boolean;
  dayStarted: boolean;
  dayDone: boolean;
  /** Справки подключены, или человек решил обойтись без них. */
  docs: boolean;
  applied: boolean;
}
export function journey(i: JourneyInput): JourneyStep[] {
  return [
    { id: "profile", title: "Портрет", text: "Узнай, какая работа тебе подойдёт", time: "4 минуты", to: i.nextLevel ? `/discover/${i.nextLevel}` : "/discover", cta: "Продолжить", done: !i.nextLevel },
    { id: "cv", title: "Резюме", text: "Загрузи файл, и поля заполнятся сами. Нет файла — соберём вместе", time: "3 минуты", to: "/cv", cta: "К резюме", done: i.cv },
    { id: "day", title: "Один день во фронт-офисе", text: "Гости, звонки и система отеля. Можно прерваться и вернуться", time: "20 минут", to: "/day/fo", cta: i.dayStarted ? "Вернуться на смену" : "Начать смену", done: i.dayDone },
    { id: "docs", title: "Справки", text: "Подключи eGov или Enbek, и откроются все вакансии", time: "1 минута", to: "/documents?from=journey", cta: "Выбрать", optional: true, done: i.docs, skipped: i.applied },
    { id: "jobs", title: "Вакансии", text: "Те, что подходят тебе. Откликнуться можно сразу", time: "", to: "/talent?tab=match", cta: "Смотреть вакансии", done: i.applied },
  ];
}
const open = (s: JourneyStep) => !s.done && !s.skipped;
/** Следующий шаг: первый незакрытый. */
export const nextStep = (steps: JourneyStep[]): JourneyStep | undefined => steps.find(open);
/** Куда вести сразу после шага: сначала вперёд, и только потом к пропущенному. Сам этот шаг не предлагаем. */
export const stepAfter = (steps: JourneyStep[], id: JourneyId): JourneyStep | undefined => {
  const at = steps.findIndex((s) => s.id === id);
  return steps.slice(at + 1).find(open) ?? steps.slice(0, Math.max(0, at)).find(open);
};
