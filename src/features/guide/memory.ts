import { GOALS, LANGUAGES, LANG_LEVELS, STATUS_OPTIONS, roleById } from "@/data/paths";
import type { PathState } from "../path/pathStore";

/** Private, derived facts; never copied into the employer profile. */
export function coachFacts(path: Pick<PathState, "portrait" | "active">) {
  const p = path.portrait;
  const goals = p.goals.map((v) => GOALS.find((g) => g.v === v)?.label ?? v);
  return {
    goals,
    interests: p.interests,
    status: STATUS_OPTIONS.find((x) => x.v === p.status)?.label,
    year: p.year,
    languages: p.languages.map((l) => (LANGUAGES.find((x) => x.v === l.code)?.label ?? l.code) + " (" + (LANG_LEVELS[l.level] ?? "уровень не указан") + ")"),
    field: p.field,
    institution: p.institution,
    tempo: p.tempo,
    roles: path.active.map((id) => roleById[id]?.title).filter(Boolean),
  };
}
export function coachSummary(path: Pick<PathState, "portrait" | "active">): string {
  const f = coachFacts(path);
  return [f.roles.length && "Путь: " + f.roles.join(", "), f.goals.length && "Цели: " + f.goals.join(", "), f.interests.length && "Интересы: " + f.interests.join(", "), f.status && "Сейчас: " + f.status, f.year && "Курс: " + f.year, f.languages.length && "Языки: " + f.languages.join(", "), f.field && "Направление учёбы: " + f.field, f.institution && "Учебное заведение: " + f.institution, f.tempo !== undefined && ("Темп: " + (f.tempo < 35 ? "спокойный" : f.tempo > 65 ? "активный" : "умеренный"))].filter(Boolean).join(". ");
}