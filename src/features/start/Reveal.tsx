import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { WaterOrb } from "@/ui/WaterOrb";
import { cx } from "@/ui/primitives";
import { usePath } from "@/features/path/pathStore";
import { archetypeById, type Archetype } from "@/data/paths";
import { fitRoles, recommended } from "@/engine/path";
import { Download, Share2, X } from "@/ui/icons";

/**
 * The reveal — stories in the spirit of Spotify Wrapped 2025: segments on top, tap right to go on,
 * tap left to go back, hold to pause. One authored moment: the archetype colour floods the screen.
 * Under reduced motion there is no auto-advance and every card simply appears.
 */

interface Card {
  id: string;
  bg: string;
  dark?: boolean;
  auto?: number;
  body: ReactNode;
}

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function Reveal({ onDone }: { onDone: () => void }) {
  const st = usePath();
  const result = st.archetype;
  const arch = result ? archetypeById[result.id] : undefined;
  const fits = useMemo(() => recommended(fitRoles(st.portrait, result)), [st.portrait, result]);
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const holdTimer = useRef<number | null>(null);
  const held = useRef(false);
  const reduced = useMemo(reducedMotion, []);

  const name = st.account?.name;
  const cards: Card[] = useMemo(() => {
    if (!arch || !result) return [];
    const second = result.secondary ? archetypeById[result.secondary] : undefined;
    return [
      {
        id: "hello",
        bg: "#000000",
        dark: true,
        auto: 3200,
        body: (
          <div className="grid h-full place-items-center">
            <div className="anim-orb-collapse">
              <WaterOrb size={180} interactive={false} mood="speaking" />
            </div>
            <div aria-hidden className="anim-flash pointer-events-none absolute inset-0 bg-white" />
            <p className="anim-bubble absolute inset-x-8 bottom-[22%] text-center font-display text-[30px] leading-tight font-bold tracking-tight text-white sm:text-[40px]" style={{ animationDelay: "1500ms" }}>
              {name ? `${name}, я тебя собрал.` : "Я тебя собрал."}
            </p>
          </div>
        ),
      },
      {
        id: "arch",
        bg: arch.color,
        auto: 6000,
        body: (
          <div className="flex h-full flex-col justify-center gap-6 px-7 sm:px-12">
            <p className="anim-bubble text-[20px] font-semibold" style={{ animationDelay: "250ms" }}>
              Ты —
            </p>
            <h2 className="font-display text-[52px] leading-[0.95] font-bold tracking-[-0.04em] sm:text-[84px]" aria-label={arch.name}>
              {arch.name.split("").map((ch, k) => (
                <span key={k} aria-hidden className="anim-letter" style={{ animationDelay: `${420 + k * 55}ms` }}>
                  {ch === " " ? " " : ch}
                </span>
              ))}
            </h2>
            <p className="anim-bubble max-w-[30ch] text-[19px] leading-snug font-medium sm:text-[22px]" style={{ animationDelay: `${600 + arch.name.length * 55}ms` }}>
              {arch.tagline}
            </p>
            <p className="anim-bubble mt-6 max-w-[40ch] text-[14px] text-black/70" style={{ animationDelay: "1800ms" }}>
              {second ? `С чертами: ${second.name}. ` : ""}Это не психологический тест — это то, как ты отвечал(а) сегодня. Уточнится, когда попробуешь в деле.
            </p>
          </div>
        ),
      },
      {
        id: "strengths",
        bg: arch.color,
        auto: 6000,
        body: (
          <div className="flex h-full flex-col justify-center gap-5 px-7 sm:px-12">
            <h2 className="anim-bubble font-display text-[34px] font-bold tracking-tight sm:text-[48px]">В тебе это:</h2>
            <ul className="flex flex-col items-start gap-3">
              {arch.strengths.map((s, k) => (
                <li
                  key={s}
                  className="anim-stick rounded-[22px] bg-white px-5 py-3.5 font-display text-[22px] font-bold tracking-tight text-black shadow-[0_12px_30px_-12px_rgb(0_0_0/0.35)] sm:text-[28px]"
                  style={{ animationDelay: `${350 + k * 380}ms`, ["--tilt" as string]: `${[-2, 1.5, -1][k]}deg` }}
                >
                  {s}
                </li>
              ))}
            </ul>
            <p className="anim-bubble mt-4 text-[16px] font-medium text-black/75" style={{ animationDelay: "1700ms" }}>
              Прокачать: {arch.growth.toLowerCase()}.
            </p>
          </div>
        ),
      },
      {
        id: "fit",
        bg: "#0b0b0c",
        dark: true,
        body: (
          <div className="flex h-full flex-col justify-center gap-5 px-7 sm:px-12">
            <h2 className="anim-bubble font-display text-[34px] leading-tight font-bold tracking-tight text-white sm:text-[48px]">{fits.length ? "Тебе подойдёт" : "Дерево направлений ждёт"}</h2>
            {fits.length ? (
              <ul className="flex flex-col gap-3">
                {fits.map((f, k) => (
                  <li key={f.role.id} className="anim-bubble flex items-center gap-4 rounded-[24px] bg-white/10 p-3 pr-5" style={{ animationDelay: `${300 + k * 260}ms` }}>
                    <img src={f.role.photo} alt="" className="size-16 shrink-0 rounded-[16px] object-cover" />
                    <span className="flex min-w-0 flex-col">
                      <span className="text-[18px] font-bold text-white">{f.role.title}</span>
                      <span className="text-[14px] text-white/70">{f.reasons[0] ?? "По твоим ответам"}</span>
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[17px] text-white/75">Ты не отметил(а) ни одной карточки — так тоже можно. Посмотри всё дерево и выбери сам(а).</p>
            )}
          </div>
        ),
      },
      {
        id: "share",
        bg: arch.color,
        body: <ShareCard arch={arch} onChoose={onDone} />,
      },
    ];
  }, [arch, result, fits, name, onDone]);

  const go = useCallback((d: number) => setI((x) => Math.max(0, Math.min(cards.length - 1, x + d))), [cards.length]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === " ") {
        e.preventDefault();
        go(1);
      }
      if (e.key === "ArrowLeft") go(-1);
      if (e.key === "Escape") setI(cards.length - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, cards.length]);

  useEffect(() => {
    if (!arch) onDone();
  }, [arch, onDone]);
  if (!arch) return null;
  const card = cards[i];
  const last = i === cards.length - 1;

  return (
    <div className="fixed inset-0 z-50 bg-black" role="dialog" aria-modal="true" aria-label="Твой портрет">
      <div
        key={card.id}
        className={cx("absolute inset-0 overflow-hidden", card.dark ? "text-white" : "text-black", card.id === "arch" && "anim-flood")}
        style={{ background: card.bg }}
        onPointerDown={() => {
          held.current = false;
          holdTimer.current = window.setTimeout(() => {
            held.current = true;
            setPaused(true);
          }, 260);
        }}
        onPointerUp={(e) => {
          if (holdTimer.current) clearTimeout(holdTimer.current);
          if (held.current) {
            setPaused(false);
            return;
          }
          if ((e.target as HTMLElement).closest("button,a")) return;
          const x = e.clientX / window.innerWidth;
          go(x < 0.3 ? -1 : 1);
        }}
        onPointerCancel={() => {
          if (holdTimer.current) clearTimeout(holdTimer.current);
          setPaused(false);
        }}
      >
        <div aria-hidden className="pointer-events-none absolute inset-0 opacity-[0.07] mix-blend-multiply [background-image:url(&quot;data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence baseFrequency='.9' numOctaves='2'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E&quot;)]" />
        <div className="relative mx-auto h-full max-w-[720px]" aria-live="polite">
          {card.body}
        </div>
      </div>

      <div className="pointer-events-none absolute inset-x-0 top-0 mx-auto flex max-w-[720px] items-center gap-3 px-4 pt-[max(12px,env(safe-area-inset-top))]">
        <ol className="flex flex-1 gap-1.5" aria-label={`История ${i + 1} из ${cards.length}`}>
          {cards.map((c, k) => (
            <li key={c.id} className={cx("h-[3px] flex-1 overflow-hidden rounded-full", card.dark ? "bg-white/25" : "bg-black/20")}>
              {k < i && <span className={cx("block h-full", card.dark ? "bg-white" : "bg-black")} />}
              {k === i && (
                <span
                  key={`${c.id}-${i}`}
                  className={cx("block h-full origin-left", card.dark ? "bg-white" : "bg-black")}
                  style={
                    c.auto && !reduced
                      ? { animation: `seg-fill ${c.auto}ms linear both`, animationPlayState: paused ? "paused" : "running" }
                      : { transform: "scaleX(1)" }
                  }
                  onAnimationEnd={() => c.auto && !reduced && go(1)}
                />
              )}
            </li>
          ))}
        </ol>
        {!last && (
          <button
            type="button"
            onClick={() => setI(cards.length - 1)}
            className={cx("pointer-events-auto grid size-10 place-items-center rounded-full", card.dark ? "text-white/80 hover:bg-white/10" : "text-black/70 hover:bg-black/10")}
            aria-label="Пропустить историю"
          >
            <X className="size-5" />
          </button>
        )}
      </div>

      {!last && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center pb-[max(20px,env(safe-area-inset-bottom))]">
          <button
            type="button"
            onClick={() => go(1)}
            className={cx("pointer-events-auto h-11 rounded-full px-6 text-[15px] font-semibold", card.dark ? "bg-white text-black" : "bg-black text-white")}
          >
            Дальше
          </button>
        </div>
      )}
    </div>
  );
}

// ── Share card (1080 × 1920, drawn on the device) ───────────────────────────

function ShareCard({ arch, onChoose }: { arch: Archetype; onChoose: () => void }) {
  const [busy, setBusy] = useState(false);
  const canShareFiles = typeof navigator !== "undefined" && "canShare" in navigator;
  const save = async () => {
    setBusy(true);
    try {
      const blob = await drawCard(arch);
      const file = new File([blob], `guestra-${arch.id}.png`, { type: "image/png" });
      if (canShareFiles && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: `Я — ${arch.name}` }).catch(() => undefined);
      } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = file.name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
      }
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="flex h-full flex-col items-center justify-center gap-6 px-6 py-16">
      <div className="anim-rise flex aspect-[9/16] h-[min(52vh,460px)] flex-col justify-between rounded-[28px] bg-black p-6 text-white shadow-[0_30px_60px_-20px_rgb(0_0_0/0.5)]">
        <span className="font-display text-[15px] font-bold tracking-tight text-white/70">Guestra</span>
        <div className="flex flex-col gap-3">
          <span className="text-[14px] text-white/70">Я —</span>
          <span className="font-display text-[34px] leading-[0.95] font-bold tracking-[-0.03em]" style={{ color: arch.color }}>
            {arch.name}
          </span>
          <span className="text-[14px] leading-snug text-white/85">{arch.story}</span>
        </div>
        <ul className="flex flex-col gap-1.5">
          {arch.strengths.map((s) => (
            <li key={s} className="w-fit rounded-full bg-white/12 px-3 py-1 text-[12px] font-semibold">
              {s}
            </li>
          ))}
        </ul>
      </div>
      <div className="flex w-full max-w-[360px] flex-col gap-2">
        <button type="button" onClick={onChoose} className="h-12 rounded-full bg-black text-[15px] font-semibold text-white">
          Выбрать направление
        </button>
        <button type="button" onClick={save} disabled={busy} className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-black/10 text-[15px] font-semibold text-black hover:bg-black/15 disabled:opacity-60">
          {canShareFiles ? <Share2 className="size-5" /> : <Download className="size-5" />}
          {busy ? "Готовлю картинку…" : "Поделиться в сторис"}
        </button>
      </div>
    </div>
  );
}

async function drawCard(arch: Archetype): Promise<Blob> {
  const W = 1080;
  const H = 1920;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  await document.fonts?.ready;
  const display = '"Inter Tight Variable", "Inter Tight", "Inter Variable", sans-serif';
  g.fillStyle = arch.color;
  g.fillRect(0, 0, W, H);
  g.fillStyle = "#000";
  g.beginPath();
  g.roundRect(90, 200, W - 180, H - 400, 64);
  g.fill();
  g.fillStyle = "rgba(255,255,255,.7)";
  g.font = `700 44px ${display}`;
  g.fillText("Guestra", 170, 320);
  g.font = `500 40px ${display}`;
  g.fillText("Я —", 170, 760);
  g.fillStyle = arch.color;
  g.font = `800 116px ${display}`;
  wrap(g, arch.name, 170, 880, W - 340, 112).forEach(([t, y]) => g.fillText(t, 170, y));
  g.fillStyle = "rgba(255,255,255,.88)";
  g.font = `500 44px ${display}`;
  const lines = wrap(g, arch.story, 170, 1130, W - 340, 58);
  lines.forEach(([t, y]) => g.fillText(t, 170, y));
  let y = 1380;
  g.font = `600 38px ${display}`;
  arch.strengths.forEach((s) => {
    const w = g.measureText(s).width + 64;
    g.fillStyle = "rgba(255,255,255,.14)";
    g.beginPath();
    g.roundRect(170, y - 52, w, 76, 38);
    g.fill();
    g.fillStyle = "#fff";
    g.fillText(s, 202, y);
    y += 100;
  });
  g.fillStyle = "#000";
  g.font = `600 40px ${display}`;
  g.fillText("Узнай свой сервис-архетип в Guestra", 90, H - 110);
  return new Promise((res) => c.toBlob((b) => res(b!), "image/png"));
}

function wrap(g: CanvasRenderingContext2D, text: string, _x: number, y0: number, max: number, lh: number): [string, number][] {
  const words = text.split(" ");
  const out: [string, number][] = [];
  let line = "";
  words.forEach((w) => {
    const t = line ? `${line} ${w}` : w;
    if (g.measureText(t).width > max && line) {
      out.push([line, y0 + out.length * lh]);
      line = w;
    } else line = t;
  });
  if (line) out.push([line, y0 + out.length * lh]);
  return out;
}
