import type { RoleId } from "@/data/paths";
import { usePath } from "./pathStore";

/** Начать путь к профессии. Путей не больше двух: третий выбор заменяет второй, первый остаётся. */
export function startPath(id: string) {
  const role = id as RoleId;
  const p = usePath.getState();
  if (p.choose(role) === "full") {
    p.drop(p.active[1], "Выбрана другая профессия в «Открытиях»", false);
    usePath.getState().choose(role);
  }
  usePath.getState().focus(role);
}
