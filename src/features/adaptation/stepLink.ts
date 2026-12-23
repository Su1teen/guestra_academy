import type { AdaptStep } from "@/data/adaptation";

/** Куда ведёт шаг. Шаги без своей страницы делаются прямо в плане. */
export function stepLink(step: AdaptStep): { to: string; label: string } {
  switch (step.kind) {
    case "drill":
      return { to: `/adaptation/${step.drill}`, label: "Начать" };
    case "acks":
      return { to: "/standards", label: "К стандартам" };
    case "day":
      return { to: "/day/fo", label: "На смену" };
    case "simulation":
      return { to: `/simulation/${step.ref}`, label: "К практике" };
    case "exam":
      return { to: `/assessment/${step.ref}`, label: "К экзамену" };
    default:
      return { to: `/adaptation#${step.id}`, label: "Открыть" };
  }
}
