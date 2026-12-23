import { LangSwitch } from "@/i18n/LangSwitch";
import type { ReactNode } from "react";
import { cx } from "@/ui/primitives";

/**
 * Полноэкранная сцена знакомства и пробного дня. На телефоне — одна колонка с вопросом.
 * На ПК слева живое фото по теме вопроса, на нём стекло с маршрутом; справа — сам вопрос.
 */
export function Stage({ photo, aside, header, children, wide }: { photo: string; aside?: ReactNode; header?: ReactNode; children: ReactNode; wide?: boolean }) {
  return (
    <div className="min-h-dvh bg-canvas text-ink lg:grid lg:grid-cols-[minmax(340px,40vw)_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-dvh p-3 pr-0 lg:block" aria-label="Где ты сейчас">
        <div className="relative size-full overflow-hidden rounded-[32px] bg-video-bg">
          <img key={photo} src={photo} alt="" className="anim-photo-in absolute inset-0 size-full object-cover" style={{ objectPosition: FOCUS.find(([r]) => r.test(photo))?.[1] }} />
          {aside && <div className="glass absolute inset-x-4 bottom-4 rounded-[26px] p-5 text-ink">{aside}</div>}
        </div>
      </aside>
      <div className="relative min-w-0 overflow-x-clip">
        {header && (
          <header className="sticky top-0 z-20 bg-canvas/85 backdrop-blur-xl">
            <div className={cx("mx-auto flex h-14 w-full items-center gap-3 px-4", wide ? "max-w-[820px]" : "max-w-[640px]")}>{header}<LangSwitch compact /></div>
          </header>
        )}
        {!header && <LangSwitch className="absolute top-4 right-4 z-10 shadow-card" />}
        {children}
      </div>
    </div>
  );
}

/** Люди на горизонтальных фото стоят не по центру: сдвигаем кадр. */
const FOCUS: [RegExp, string][] = [[/reception-tablet/, "72% 50%"], [/reservations-headset/, "62% 50%"], [/jobs\/phone-camera/, "80% 50%"]];

/** Список шагов на стекле: пройдено, сейчас, впереди. */
export function StageSteps({ items }: { items: { id: string; label: string; meta?: string; state: "done" | "now" | "next" }[] }) {
  return (
    <ol className="flex flex-col gap-0.5">
      {items.map((s) => (
        <li key={s.id} aria-current={s.state === "now" ? "step" : undefined} className={cx("flex items-center gap-3 py-1.5 text-[15px] transition-colors duration-300", s.state === "now" ? "font-bold text-ink" : s.state === "done" ? "font-semibold text-ink" : "font-medium text-ink-muted")}>
          <span aria-hidden className={cx("size-2.5 shrink-0 rounded-full transition-[background-color,box-shadow] duration-500", s.state === "done" ? "bg-ink" : s.state === "now" ? "bg-accent shadow-[0_0_0_4px_var(--color-accent-soft)]" : "bg-ink/20")} />
          <span className="min-w-0 flex-1">{s.label}</span>
          {s.meta && <span className="shrink-0 text-[13px] font-semibold tabular-nums opacity-75">{s.meta}</span>}
        </li>
      ))}
    </ol>
  );
}
