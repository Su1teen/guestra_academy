/** Путь после «Открытий»: резюме → справки (по желанию) → пробный день → Академия → вакансии. Одна правда для всех экранов. */
export type JourneyId = "profile" | "cv" | "docs" | "day" | "academy" | "jobs";
export interface JourneyStep {
  id: JourneyId;
  title: string;
  text: string;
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
  /** Справки подключены, или человек решил обойтись без них. */
  docs: boolean;
  dayStarted: boolean;
  dayDone: boolean;
  /** Первый урок Академии пройден. */
  academy: boolean;
  applied: boolean;
}
export function journey(i: JourneyInput): JourneyStep[] {
  return [
    { id: "profile", title: "Узнать себя", text: "Четыре коротких раздела", to: `/discover/${i.nextLevel ?? "directions"}`, cta: "Продолжить", done: !i.nextLevel },
    { id: "cv", title: "Резюме", text: "Загрузи своё или собери с Coach", to: "/cv", cta: "К резюме", done: i.cv },
    { id: "docs", title: "Справки", text: "eGov и Enbek, если захочешь", to: "/documents?from=journey", cta: "Посмотреть", optional: true, done: i.docs, skipped: i.dayStarted || i.dayDone },
    { id: "day", title: "Один день во фронт-офисе", text: "Попробуй профессию за 15 минут", to: "/day/fo", cta: i.dayStarted ? "Вернуться на смену" : "Начать смену", done: i.dayDone },
    { id: "academy", title: "Академия", text: "Первые уроки и практика", to: "/learning/program/P-GX", cta: "К урокам", done: i.academy },
    { id: "jobs", title: "Вакансии", text: "Отклик с резюме", to: "/talent?tab=match", cta: "Смотреть вакансии", done: i.applied },
  ];
}
/** Следующий шаг: первый незакрытый. Справки не держат: начатый день закрывает и их. */
export const nextStep = (steps: JourneyStep[]): JourneyStep | undefined => steps.find((s) => !s.done && !s.skipped);
