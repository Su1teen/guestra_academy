import { clock, type LessonGuide, type TutorNote, type TutorStep } from "@/data/lessonTutor";

const norm = (s: string) => ` ${s.toLowerCase().replace(/ё/g, "е").replace(/\s+/g, " ").trim()} `;
/** Отрицание перед словом («не измерять») не засчитываем, кроме основ, где «не» — часть правила. */
const has = (text: string, stem: string) => {
  const s = stem.toLowerCase().replace(/ё/g, "е");
  for (let i = text.indexOf(s); i >= 0; i = text.indexOf(s, i + 1)) if (s.startsWith("не ") || !/ не $/.test(text.slice(0, i))) return true;
  return false;
};

export const found = (step: TutorStep, answers: string[]) => step.points.filter((p) => answers.some((a) => p.stems.some((x) => has(norm(a), x))));
export const isQuestion = (s: string) => /\?\s*$/.test(s) || /^\s*(а )?(что|как|зачем|почему|где|когда|кто|сколько|какой|какая|какие)\s/i.test(s);
export const wantsAnswer = (s: string) => /(скажи|дай|покажи|напиши).{0,12}(ответ)|какой ответ|не знаю|сдаюсь|без понятия/i.test(s);

/** Лучшая заметка урока по вопросу; null — в ролике об этом нет. */
export function findNote(guide: LessonGuide, question: string): TutorNote | null {
  const q = norm(question);
  const scored = guide.notes.map((n) => ({ n, k: n.keys.reduce((t, k) => t + (q.includes(k) ? k.length : 0), 0) })).sort((a, b) => b.k - a.k);
  return scored[0]?.k ? scored[0].n : null;
}

export interface TutorTurn { text: string; /** шаг закрыт */ done?: "self" | "shown"; /** момент ролика */ at?: number; tries: number }

/**
 * Один ход разбора. Coach не выдаёт ответ сразу: сначала подсказки, после двух попыток — разбор с моментом ролика.
 * `answers` — все ответы человека на этот шаг, включая новый.
 */
export function coachTurn(guide: LessonGuide, step: TutorStep, answers: string[], tries: number): TutorTurn {
  const input = answers[answers.length - 1] ?? "";
  if (wantsAnswer(input)) {
    if (tries < step.hints.length) return { text: `Давай ещё немного подумаем. ${step.hints[tries]}`, tries: tries + 1 };
    return { text: `Разбираем вместе. ${step.answer}`, done: "shown", at: step.at, tries };
  }
  const got = found(step, answers);
  if (got.length === step.points.length) return { text: `Да, верно. ${step.answer}`, done: "self", at: step.at, tries };
  const fresh = found(step, [input]);
  if (!fresh.length && isQuestion(input)) {
    const note = findNote(guide, input);
    return note
      ? { text: `${note.text} Это на ${clock(note.at)}. Теперь вернёмся к вопросу: ${step.ask}`, at: note.at, tries }
      : { text: `Про это в ролике не сказано. Уточни у наставника на объекте. А пока вернёмся: ${step.ask}`, tries };
  }
  if (tries >= step.hints.length) return { text: `Разбираем вместе. ${step.answer}`, done: "shown", at: step.at, tries };
  const have = got.length ? `Есть: ${got.map((p) => p.label).join(", ")}. Чего-то не хватает. ` : "Пока не то. ";
  return { text: have + step.hints[Math.max(tries, got.length ? 1 : 0)], tries: tries + 1 };
}
