import { useApp } from "@/store/store";
import { simulations } from "@/data/programs";
import { examById } from "@/data/exams";
import type { PathTask } from "@/data/paths";

/** A path task in words: lessons, practice and exams by their real titles. */
export function taskTitle(t: PathTask): string {
  const lessons = useApp.getState().lessons;
  if (t.kind === "lesson") return `Урок «${lessons.find((l) => l.id === t.ref)?.title ?? t.ref}»`;
  if (t.kind === "simulation") return `Практика «${simulations.find((x) => x.id === t.ref)?.title ?? t.ref}»`;
  if (t.kind === "exam") return `Экзамен «${examById[t.ref!]?.title ?? t.ref}»`;
  return t.title;
}
