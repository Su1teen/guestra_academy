import { useEffect, useMemo, useState } from "react";
import { WaterOrb, type OrbMood } from "@/ui/WaterOrb";
import { CountUp, StoryPlayer, storyReduced, type Story } from "@/ui/stories/StoryPlayer";
import { plural } from "@/engine/rhythm";
import type { Portrait } from "@/engine/path";
import { cx } from "@/ui/primitives";
import { usePath } from "@/features/path/pathStore";
import { archetypeById, type Archetype } from "@/data/paths";
import { fitRoles, recommended } from "@/engine/path";
import { Download, Share2 } from "@/ui/icons";

/**
 * The reveal — stories in the spirit of Spotify Wrapped and Duolingo's Year in Review, on the shared StoryPlayer.
 * The mascot drop falls in, thinks while it «collects» the answers, then celebrates; the real counts
 * of today's answers count up; the archetype colour floods the screen. Every number is the person's own.
 */

function answersOf(p: Portrait) {
  return (
    (p.status ? 1 : 0) +
    (p.goals.length ? 1 : 0) +
    (p.languages.length ? 1 : 0) +
    (p.interests.length ? 1 : 0) +
    Object.keys(p.pairs).length +
    (p.situation ? 1 : 0) +
    (p.tempo !== undefined ? 1 : 0) +
    Object.keys(p.cards).length
  );
}

/** Black card: the drop falls in, thinks, then jumps — «я тебя собрал». */
function Hello({ name }: { name?: string }) {
  const [mood, setMood] = useState<OrbMood>(storyReduced() ? "celebrate" : "thinking");
  useEffect(() => {
    if (storyReduced()) return;
    const t = window.setTimeout(() => setMood("celebrate"), 2300);
    return () => clearTimeout(t);
  }, []);
  return (
    <div className="flex h-full flex-col items-center justify-center gap-8 px-8 text-center">
      <div className="anim-drop-in">
        <WaterOrb size={190} interactive={false} mood={mood} face level={0.5} />
      </div>
      <div className="relative h-[3.2em] w-full font-display text-[28px] leading-tight font-bold tracking-tight text-white sm:text-[38px]">
        <p className={cx("absolute inset-x-0 transition-[opacity,transform] duration-500", mood === "thinking" ? "opacity-100" : "-translate-y-3 opacity-0")}>
          <span className="anim-bubble inline-block" style={{ animationDelay: "800ms" }}>
            Собираю твой портрет…
          </span>
        </p>
        <p className={cx("absolute inset-x-0 transition-[opacity,transform] duration-500", mood === "thinking" ? "translate-y-3 opacity-0" : "opacity-100")}>{name ? `${name}, готово.` : "Готово."}</p>
      </div>
    </div>
  );
}

export function Reveal({ onDone }: { onDone: () => void }) {
  const st = usePath();
  const result = st.archetype;
  const arch = result ? archetypeById[result.id] : undefined;
  const fits = useMemo(() => recommended(fitRoles(st.portrait, result)), [st.portrait, result]);
  const name = st.account?.name;
  const p = st.portrait;

  const stories: Story[] = useMemo(() => {
    if (!arch || !result) return [];
    const second = result.secondary ? archetypeById[result.secondary] : undefined;
    const answers = answersOf(p);
    const nums = [
      { n: answers, label: ["ответ", "ответа", "ответов"] },
      { n: p.interests.length, label: ["интерес", "интереса", "интересов"] },
      { n: p.languages.length, label: ["язык", "языка", "языков"] },
    ].filter((x) => x.n > 0);
    return [
      { id: "hello", bg: "#000000", dark: true, auto: 4600, body: <Hello name={name} /> },
      ...(nums.length
        ? [
            {
              id: "numbers",
              bg: "#0b0b0c",
              dark: true,
              auto: 4800,
              body: (
                <div className="flex h-full flex-col justify-center gap-7 px-7 sm:px-12">
                  <p className="anim-bubble text-[20px] font-semibold text-white/75">За эти две минуты:</p>
                  <ul className="flex flex-col gap-4">
                    {nums.map((x, k) => (
                      <li key={k} className="anim-bubble flex items-baseline gap-4" style={{ animationDelay: `${250 + k * 420}ms` }}>
                        <CountUp to={x.n} delay={250 + k * 420} className="font-display text-[84px] leading-none font-bold tracking-[-0.05em] sm:text-[120px]" />
                        <span className="text-[22px] font-semibold text-white/85 sm:text-[28px]">{plural(x.n, x.label as [string, string, string])}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="anim-bubble max-w-[34ch] text-[15px] text-white/60" style={{ animationDelay: "1800ms" }}>
                    Из них и сложился твой сервис-характер.
                  </p>
                </div>
              ),
            } satisfies Story,
          ]
        : []),
      {
        id: "arch",
        bg: arch.color,
        auto: 6200,
        enter: "anim-flood",
        drift: true,
        body: (
          <div className="relative flex h-full flex-col justify-center gap-6 px-7 sm:px-12">
            <div className="anim-drop-in absolute top-[13%] right-7 sm:right-12" style={{ animationDelay: "1400ms" }}>
              <WaterOrb size={84} interactive={false} mood="happy" face />
            </div>
            <p className="anim-bubble relative text-[20px] font-semibold" style={{ animationDelay: "250ms" }}>
              Ты —
            </p>
            <h2 className="relative font-display text-[52px] leading-[0.95] font-bold tracking-[-0.04em] sm:text-[84px]" aria-label={arch.name}>
              {arch.name.split("").map((ch, k) => (
                <span key={k} aria-hidden className="anim-letter" style={{ animationDelay: `${420 + k * 55}ms` }}>
                  {ch === " " ? "\u00a0" : ch}
                </span>
              ))}
            </h2>
            <p className="anim-bubble relative max-w-[30ch] text-[19px] leading-snug font-medium sm:text-[22px]" style={{ animationDelay: `${600 + arch.name.length * 55}ms` }}>
              {arch.tagline}
            </p>
            <p className="anim-bubble relative mt-6 max-w-[40ch] text-[14px] text-black/70" style={{ animationDelay: "1800ms" }}>
              {second ? `С чертами: ${second.name}. ` : ""}Это не психологический тест — это то, как ты отвечал(а) сегодня. Уточнится, когда попробуешь в деле.
            </p>
          </div>
        ),
      },
      {
        id: "strengths",
        bg: arch.color,
        auto: 6000,
        drift: true,
        body: (
          <div className="relative flex h-full flex-col justify-center gap-5 px-7 sm:px-12">
            <h2 className="anim-bubble relative font-display text-[34px] font-bold tracking-tight sm:text-[48px]">В тебе это:</h2>
            <ul className="relative flex flex-col items-start gap-3">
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
            <p className="anim-bubble relative mt-4 text-[16px] font-medium text-black/75" style={{ animationDelay: "1700ms" }}>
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
                  <li key={f.role.id} className="anim-card-in flex items-center gap-4 rounded-[24px] bg-white/10 p-3 pr-5" style={{ animationDelay: `${300 + k * 260}ms` }}>
                    <img src={f.role.photo} alt="" className="anim-photo-in size-16 shrink-0 rounded-[16px] object-cover" style={{ animationDelay: `${420 + k * 260}ms` }} />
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
      { id: "share", bg: arch.color, body: <ShareCard arch={arch} onChoose={onDone} /> },
    ];
  }, [arch, result, fits, name, onDone, p]);

  useEffect(() => {
    if (!arch) onDone();
  }, [arch, onDone]);
  if (!arch) return null;
  return <StoryPlayer stories={stories} label="Твой портрет" />;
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
      <div className="relative">
      <div className="anim-drop-in absolute -top-9 -right-7 z-10" style={{ animationDelay: "700ms" }}>
        <WaterOrb size={76} interactive={false} mood="celebrate" face />
      </div>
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
