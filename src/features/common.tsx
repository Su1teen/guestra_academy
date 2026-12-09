import { ClipboardCheck, FileText, Gamepad2, PlayCircle, type LucideIcon } from "lucide-react";
import type { Lesson } from "@/domain/types";
import { examById } from "@/data/exams";
import { simulationById, type ProgramActivity } from "@/engine/derive";
import { useApp } from "@/store/store";
import { formatLabel } from "@/ui/format";

export function useLessons() {
  return useApp((s) => s.lessons);
}
export function useLesson(id?: string): Lesson | undefined {
  return useApp((s) => s.lessons.find((l) => l.id === id));
}

export const formatIcon: Record<string, LucideIcon> = { article: FileText, "ai-video": PlayCircle, youtube: PlayCircle };

export function lessonMeta(l: Lesson) {
  const dur = l.format === "article" ? `${l.minutes} мин чтения` : "длительность по факту просмотра";
  return `${formatLabel[l.format]} · ${dur}`;
}

export function activityInfo(a: Pick<ProgramActivity, "kind" | "id">, lessons: Lesson[]) {
  if (a.kind === "lesson") {
    const l = lessons.find((x) => x.id === a.id)!;
    return { title: l.title, meta: lessonMeta(l), to: `/learning/lesson/${l.id}`, icon: formatIcon[l.format], kindLabel: formatLabel[l.format], cover: l.cover, coverAlt: l.coverAlt };
  }
  if (a.kind === "practice") {
    const sim = simulationById[a.id];
    return { title: sim.title, meta: `${sim.mechanicLabel} · ~${sim.minutes} мин`, to: `/simulation/${sim.id}`, icon: Gamepad2, kindLabel: "Практика", cover: undefined, coverAlt: "" };
  }
  const e = examById[a.id];
  return { title: e.title, meta: `Экзамен · ~${e.minutes} мин · проходной ${e.passScore}`, to: `/assessment/${e.id}`, icon: ClipboardCheck, kindLabel: "Экзамен", cover: undefined, coverAlt: "" };
}

export function Cover({
  src,
  alt,
  className,
  position,
  priority,
}: {
  src: string;
  alt: string;
  className?: string;
  position?: string;
  priority?: boolean;
}) {
  return (
    <img
      src={src}
      alt={alt}
      width={800}
      height={500}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : undefined}
      decoding="async"
      className={"h-full w-full object-cover " + (className ?? "")}
      style={position ? { objectPosition: position } : undefined}
    />
  );
}
