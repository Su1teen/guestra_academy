import { useEffect, useRef, useState } from "react";
import * as D from "@radix-ui/react-dialog";
import { ArrowLeft, ArrowRight, X } from "./icons";
import { cx } from "./primitives";

/**
 * Photo gallery: swipe on the phone (scroll-snap), arrows on the desktop, dots for position,
 * tap to open full screen. Photos are atmospheric (see data/hiring.ts), so alt stays empty
 * unless a caption is given.
 */
export function Gallery({
  photos,
  className,
  rounded = "rounded-[28px]",
  onOpen,
  children,
}: {
  photos: string[];
  className?: string;
  rounded?: string;
  /** Called instead of the built-in lightbox (e.g. to navigate into the vacancy). */
  onOpen?: () => void;
  /** Overlay content (title sheet etc.). Pointer events pass through except on its links. */
  children?: React.ReactNode;
}) {
  const track = useRef<HTMLDivElement>(null);
  const [i, setI] = useState(0);
  const [full, setFull] = useState<number | null>(null);
  const go = (n: number) => {
    const el = track.current;
    if (!el) return;
    const k = (n + photos.length) % photos.length;
    el.scrollTo({ left: k * el.clientWidth, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };
  const onScroll = () => {
    const el = track.current;
    if (el) setI(Math.round(el.scrollLeft / el.clientWidth));
  };
  const many = photos.length > 1;
  return (
    <div className={cx("group overflow-hidden bg-video-bg", /\b(absolute|fixed|sticky)\b/.test(className ?? "") ? "" : "relative", rounded, className)}>
      <div ref={track} onScroll={onScroll} className="no-scrollbar absolute inset-0 flex snap-x snap-mandatory overflow-x-auto">
        {photos.map((p, k) => (
          <button
            key={p + k}
            type="button"
            onClick={() => (onOpen ? onOpen() : setFull(k))}
            aria-label={onOpen ? "Открыть" : `Фото ${k + 1} из ${photos.length}, открыть`}
            className="relative h-full w-full shrink-0 snap-center"
          >
            <img src={p} alt="" draggable={false} loading={k ? "lazy" : undefined} className="anim-photo-in absolute inset-0 size-full object-cover" />
          </button>
        ))}
      </div>
      {many && (
        <>
          <div className="pointer-events-none absolute inset-x-0 top-2.5 z-[2] flex justify-center gap-1" aria-hidden>
            {photos.map((_, k) => (
              <span key={k} className={cx("h-1 rounded-full transition-all", k === i ? "w-5 bg-white" : "w-1.5 bg-white/55")} />
            ))}
          </div>
          <button
            type="button"
            onClick={() => go(i - 1)}
            aria-label="Предыдущее фото"
            className="glass absolute left-3 top-1/2 z-[2] hidden size-10 -translate-y-1/2 place-items-center rounded-full text-ink opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100 lg:grid"
          >
            <ArrowLeft className="size-[18px]" />
          </button>
          <button
            type="button"
            onClick={() => go(i + 1)}
            aria-label="Следующее фото"
            className="glass absolute right-3 top-1/2 z-[2] hidden size-10 -translate-y-1/2 place-items-center rounded-full text-ink opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100 lg:grid"
          >
            <ArrowRight className="size-[18px]" />
          </button>
        </>
      )}
      {children && <div className="pointer-events-none absolute inset-0 z-[1] [&_a]:pointer-events-auto [&_button]:pointer-events-auto">{children}</div>}
      <Lightbox photos={photos} index={full} onClose={() => setFull(null)} />
    </div>
  );
}

export function Lightbox({ photos, index, onClose, captions }: { photos: string[]; index: number | null; onClose: () => void; captions?: string[] }) {
  const [k, setK] = useState(index ?? 0);
  useEffect(() => {
    if (index !== null) setK(index);
  }, [index]);
  return (
    <D.Root open={index !== null} onOpenChange={(o) => !o && onClose()}>
      <D.Portal>
        <D.Overlay className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm" />
        <D.Content
          className="fixed inset-0 z-50 grid place-items-center p-4 outline-none"
          onKeyDown={(e) => {
            if (e.key === "ArrowRight") setK((x) => (x + 1) % photos.length);
            if (e.key === "ArrowLeft") setK((x) => (x - 1 + photos.length) % photos.length);
          }}
        >
          <D.Title className="sr-only">Фото {k + 1} из {photos.length}</D.Title>
          <figure key={k} className="flex max-h-[88dvh] max-w-full flex-col items-center gap-3 anim-pop-in">
            <img src={photos[k]} alt={captions?.[k] ?? ""} className={captions ? "max-h-[76dvh] max-w-full rounded-[20px] object-contain shadow-pop" : "max-h-[86dvh] max-w-full rounded-[20px] object-contain"} />
            {captions?.[k] && <figcaption className="max-w-[60ch] px-3 text-center text-[13px] leading-snug text-white/80">{captions[k]}</figcaption>}
          </figure>
          <D.Close aria-label="Закрыть" className="glass absolute right-4 top-4 grid size-11 place-items-center rounded-full text-ink">
            <X className="size-5" />
          </D.Close>
          {photos.length > 1 && (
            <div className="absolute inset-x-0 bottom-6 flex items-center justify-center gap-3">
              <button type="button" onClick={() => setK((x) => (x - 1 + photos.length) % photos.length)} aria-label="Предыдущее" className="glass grid size-11 place-items-center rounded-full text-ink">
                <ArrowLeft className="size-5" />
              </button>
              <span className="text-[14px] font-semibold text-white tabular">
                {k + 1} / {photos.length}
              </span>
              <button type="button" onClick={() => setK((x) => (x + 1) % photos.length)} aria-label="Следующее" className="glass grid size-11 place-items-center rounded-full text-ink">
                <ArrowRight className="size-5" />
              </button>
            </div>
          )}
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}
