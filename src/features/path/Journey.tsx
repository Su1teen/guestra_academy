import { Link } from "react-router";
import { useApp } from "@/store/store";
import { LEARNER_ID } from "@/data/org";
import { usePath } from "./pathStore";
import { useRhythm } from "../rhythm/rhythmStore";
import { useSocial } from "../friends/socialStore";
import { Check, ChevronDown } from "@/ui/icons";
import { cx } from "@/ui/primitives";

/** Milestones are evidence, not a score or required sequence. Career exploration is iterative. */
export function Journey() {
  const p = usePath();
  const s = useApp();
  const cases = useRhythm((r) => r.cases);
  const history = useSocial((r) => r.archetypeHistory);
  const practice = Object.keys(cases).length > 0 || s.runs.some((r) => r.personId === LEARNER_ID && r.mode === "practice" && r.finishedAt && !r.payload?.seeded);
  const milestones = [
    { title: "Знакомство", done: !!p.account, to: "/start" },
    { title: "Персональный портрет", done: !!p.portraitDone, to: "/skills" },
    { title: "Исследование профессий", done: Object.keys(p.portrait.cards).length > 0 || p.active.length > 0, to: "/path/tree" },
    { title: "Карьерная цель", done: p.active.length > 0, to: "/path/tree" },
    { title: "Свой путь", done: p.active.length > 0, to: "/path" },
    { title: "Практика и задания", done: practice, to: "/learning?view=practice" },
    { title: "Новые знания о себе", done: history.length > 0, to: "/progress" },
    { title: "Адаптация пути", done: Object.keys(p.paused).length > 0 || p.active.length > 1, to: "/path/tree" },
    { title: "Карьерные возможности", done: s.applications.some((a) => a.candidateId === "cand-learner" && !!a.matchedAt), to: "/talent" },
  ];
  const next = milestones.find((m) => !m.done);
  return <details className="group mt-4 rounded-[22px] bg-surface px-4 py-3 shadow-card">
    <summary className="flex cursor-pointer list-none items-center gap-3 [&::-webkit-details-marker]:hidden">
      <span className="min-w-0 flex-1"><span className="block text-[14px] font-semibold text-ink">Твой карьерный цикл</span><span className="block text-[12.5px] text-ink-muted">{next ? "Можно исследовать: " + next.title.toLowerCase() : "Продолжай открывать новое"}</span></span>
      <ChevronDown className="size-4 text-ink-muted transition-transform group-open:rotate-180" aria-hidden />
    </summary>
    <p className="mt-3 text-[13px] text-ink-muted">Не обязательная лестница: возвращайся к любому этапу. Отметки появляются по твоим действиям.</p>
    <ol className="mt-3 space-y-1">{milestones.map((m) => <li key={m.title}><Link to={m.to} className="flex min-h-10 items-center gap-3 rounded-xl px-2 text-[14px] font-medium text-ink hover:bg-surface-muted"><span className={cx("grid size-6 shrink-0 place-items-center rounded-full",m.done ? "bg-accent text-accent-ink" : "border border-line")} aria-label={m.done ? "Есть действие" : "Пока не отмечено"}>{m.done && <Check className="size-3.5" />}</span>{m.title}</Link></li>)}</ol>
  </details>;
}