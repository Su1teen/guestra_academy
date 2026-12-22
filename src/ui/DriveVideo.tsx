import { useEffect, useLayoutEffect, useRef, useState } from "react";

/**
 * Ролик из Диска. Плеер выбирает качество по размеру окна: в узком берёт 360p, а на телефоне прячет кнопки за край.
 * Поэтому он рисуется в полном размере и уменьшается до места на странице — так сразу идёт HD.
 */
export function DriveVideo({ id, title, poster }: { id: string; title: string; poster?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(0);
  useLayoutEffect(() => {
    const el = box.current!;
    const read = () => setW(el.clientWidth);
    read();
    const o = new ResizeObserver(read);
    o.observe(el);
    return () => o.disconnect();
  }, []);
  // Нажатие до готовности плеера теряется, поэтому до неё сверху лежит обложка.
  const [loaded, setLoaded] = useState(false);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(() => setReady(true), loaded ? 3000 : 20000);
    return () => window.clearTimeout(t);
  }, [loaded]);
  const full = Math.max(1280, w);
  return (
    <div ref={box} className="absolute inset-0 overflow-hidden">
      {w > 0 && (
        <iframe
          src={`https://drive.google.com/file/d/${id}/preview`}
          title={title}
          onLoad={() => setLoaded(true)}
          className="absolute top-0 left-0 max-w-none origin-top-left border-0"
          style={{ width: full, height: (full * 9) / 16, transform: `scale(${w / full})` }}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
        />
      )}
      <div aria-hidden={ready} className={`absolute inset-0 grid place-items-center bg-video-bg transition-opacity duration-300 ${ready ? "pointer-events-none opacity-0" : ""}`}>
        {poster && <img src={poster} alt="" className="absolute inset-0 size-full object-cover opacity-80" />}
        {!ready && <span role="status" className="glass relative rounded-full px-6 py-3.5 text-[15px] font-semibold text-ink">Загружаем видео</span>}
      </div>
    </div>
  );
}
