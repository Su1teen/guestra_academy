import { FIRST_OPEN_KEY } from "@/features/start/firstOpen";

/** Everything personal this device keeps: «Знакомство», sections, CV, path, rhythm, friends, Coach chats. */
export const PERSONAL_KEYS = ["guestra-path", "guestra-discovery", "guestra-cv", "guestra-docs", "guestra-day", "guestra-rehearse", "guestra-searches", "guestra-rhythm", "guestra-friends", "guestra-guide", "guestra-self-checks", "guestra-lesson-tutor", "guestra-materials", "guestra-wellbeing", FIRST_OPEN_KEY];
export const RESET_LIST = ["Имя и ответы знакомства", "Все разделы «Открытий», направления и резюме", "Выбранный путь и отметки", "Доступ к справкам, пробный день и сохранённые поиски", "Ритм, серию и напоминания", "Друзей и переписку с Coach", "Отметки самочувствия"];

/** «Начать с нуля»: for tests and presenting. Wipes the person's data and opens the entry screen. */
export function resetAll() {
  PERSONAL_KEYS.forEach((k) => localStorage.removeItem(k));
  window.location.assign("/start");
}
