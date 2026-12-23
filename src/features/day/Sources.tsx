import { lower } from "@/i18n/runtime";
import { useState } from "react";
import { DAY_SOURCES, daySourceById, type SourceId } from "@/data/day";
import { Drawer } from "@/ui/dialog";
import { cx } from "@/ui/primitives";
import { useWide } from "@/ui/useMedia";
import { ArrowLeft, BookOpen, ChevronRight, X } from "@/ui/icons";

/** Подпись под объяснением: откуда это взято. Открывает стандарт целиком. */
export function SourceLine({ ids, onOpen, className }: { ids: SourceId[]; onOpen: (id: SourceId) => void; className?: string }) {
  if (!ids.length) return null;
  return (
    <div className={cx("flex flex-wrap items-center gap-x-2 gap-y-1 text-[13.5px]", className)}>
      <span className="opacity-75">{ids.length > 1 ? "Источники:" : "Источник:"}</span>
      {ids.map((id) => (
        <button key={id} type="button" onClick={() => onOpen(id)} className="min-h-9 font-semibold underline underline-offset-4 hover:no-underline">
          {id}, {lower(daySourceById[id].title)}
        </button>
      ))}
    </div>
  );
}

/** Шпаргалка: пять стандартов. open — null закрыто, "all" список, иначе сразу нужный. */
export function SourcesSheet({ open, onClose }: { open: SourceId | "all" | null; onClose: () => void }) {
  return (
    <Sheet key={open ?? "closed"} open={open} onClose={onClose} />
  );
}
function Sheet({ open, onClose }: { open: SourceId | "all" | null; onClose: () => void }) {
  const wide = useWide();
  const [id, setId] = useState<SourceId | null>(open === "all" ? null : open);
  const s = id ? daySourceById[id] : null;
  return (
    <Drawer open={!!open} onOpenChange={(o) => !o && onClose()} title="Стандарты" side={wide ? "right" : "bottom"}>
      <div className="sticky top-0 z-10 flex items-center gap-2 bg-surface px-4 pt-4 pb-2">
        {s && (
          <button type="button" onClick={() => setId(null)} aria-label="Все стандарты" className="grid size-11 shrink-0 place-items-center rounded-full text-ink-muted hover:bg-surface-muted hover:text-ink">
            <ArrowLeft className="size-5" />
          </button>
        )}
        <h2 className="min-w-0 flex-1 pl-2 font-display text-[21px] leading-tight font-bold tracking-tight">{s ? s.title : "Стандарты смены"}</h2>
        <button type="button" onClick={onClose} aria-label="Закрыть" className="grid size-11 shrink-0 place-items-center rounded-full text-ink-muted hover:bg-surface-muted hover:text-ink">
          <X className="size-5" />
        </button>
      </div>
      <div className="px-6 pb-8">
        {s ? (
          <div key={s.id} className="anim-fade">
            <p className="text-[14px] text-ink-muted">Стандарт {s.id}, версия {s.version} от {s.date}. Кратко, своими словами.</p>
            <ul className="mt-4 flex flex-wrap gap-2">
              {s.norms.map((n) => <li key={n} className="rounded-full bg-accent-soft px-3.5 py-1.5 text-[14px] font-semibold">{n}</li>)}
            </ul>
            <ol className="mt-5 flex flex-col gap-3">
              {s.steps.map((x, i) => (
                <li key={x} className="flex gap-3 text-[15.5px] leading-snug">
                  <span className="w-5 shrink-0 text-right font-bold tabular-nums text-ink-subtle">{i + 1}</span>
                  {x}
                </li>
              ))}
            </ol>
            {s.note && <p className="mt-5 rounded-[18px] bg-surface-muted px-4 py-3 text-[14.5px] leading-snug text-ink-muted">{s.note}</p>}
          </div>
        ) : (
          <ul className="mt-1 flex flex-col">
            {DAY_SOURCES.map((x) => (
              <li key={x.id} className="border-b border-line last:border-0">
                <button type="button" onClick={() => setId(x.id)} className="flex min-h-16 w-full items-center gap-3 py-3 text-left">
                  <BookOpen className="size-5 shrink-0 text-ink-subtle" aria-hidden />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[16px] font-semibold">{x.title}</span>
                    <span className="block text-[13.5px] text-ink-muted">{x.id}, версия {x.version} от {x.date}</span>
                  </span>
                  <ChevronRight className="size-4 shrink-0 text-ink-subtle" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Drawer>
  );
}
