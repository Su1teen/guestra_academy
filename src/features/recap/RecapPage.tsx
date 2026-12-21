import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useNavigate, useParams } from "react-router";
import { WaterOrb, type OrbMood } from "@/ui/WaterOrb";
import { CountUp, StoryPlayer, type Story } from "@/ui/stories/StoryPlayer";
import { Download, Share2 } from "@/ui/icons";
import { dayLabel, monthRecap, yearRecap, type RecapCard } from "@/engine/recap";
import { plural } from "@/engine/rhythm";
import { usePath } from "@/features/path/pathStore";
import { useRhythm } from "@/features/rhythm/rhythmStore";
import { useSocial } from "@/features/friends/socialStore";
import { recapInput, useSnapshot } from "@/features/progress/progressData";
import { shareImage } from "@/features/rhythm/share";

/**
 * «Твой месяц» / «Твой год» on the story engine. Key: «2026-12» or «y2026». Each card has its own colour and
 * one authored motion; the drop changes mood with the story. Only the person's own data, empty cards skipped.
 */
const PALETTE = ["#0b0b0c", "#ffd23f", "#7cc6fe", "#ff9a52", "#b8f2a0", "#f4b6ff", "#0b0b0c", "#ffd23f", "#7cc6fe", "#ff9a52"];

export function RecapPage() {
  const { key = "" } = useParams();
  const nav = useNavigate();
  const now = Date.now();
  const snap = useSnapshot(now);
  const p = usePath();
  const r = useRhythm();
  const so = useSocial();
  const input = recapInput(snap, p, r, so);
  const year = key.startsWith("y") ? key.slice(1) : undefined;
  const cards = year ? yearRecap(input, year) : monthRecap(input, key);
  const name = p.account?.name;

  useEffect(() => {
    if (cards && !so.recapsSeen.includes(key)) so.patch({ recapsSeen: [...so.recapsSeen, key] });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, !!cards]);

  const stories: Story[] = useMemo(
    () =>
      (cards ?? []).map((c, i) => {
        const bg = PALETTE[i % PALETTE.length];
        const dark = bg === "#0b0b0c";
        return { id: `${c.kind}-${i}`, bg, dark, auto: c.kind === "share" ? undefined : c.kind === "cover" ? 4200 : 5600, drift: !dark && c.kind !== "share", body: <CardBody c={c} dark={dark} name={name} /> };
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [JSON.stringify(cards), name],
  );

  if (!cards)
    return (
      <div className="fixed inset-0 z-50 grid place-items-center bg-canvas p-6 text-center">
        <div className="flex max-w-[380px] flex-col items-center gap-5">
          <WaterOrb size={120} face mood="sleepy" interactive={false} />
          <p className="font-display text-[24px] font-bold tracking-tight">Пока нечего показать</p>
          <p className="text-[15px] text-ink-muted">Итоги собираются только из твоих дел. Реши пару кейсов, закрой неделю — и здесь будет что вспомнить.</p>
          <button type="button" onClick={() => nav("/progress")} className="h-12 rounded-full bg-brand-900 px-6 text-[15px] font-semibold text-on-brand">
            Понятно
          </button>
        </div>
      </div>
    );
  return <StoryPlayer stories={stories} label={cards[0].kind === "cover" ? cards[0].title : "Итоги"} onClose={() => nav("/progress")} />;
}

function Mascot({ mood, size = 96, delay = 900 }: { mood: OrbMood; size?: number; delay?: number }) {
  return (
    <div className="anim-drop-in" style={{ animationDelay: `${delay}ms` }}>
      <WaterOrb size={size} face mood={mood} interactive={false} />
    </div>
  );
}

const Big = ({ children, className = "" }: { children: ReactNode; className?: string }) => <h2 className={`font-display text-[44px] leading-[0.95] font-bold tracking-[-0.04em] sm:text-[72px] ${className}`}>{children}</h2>;
const Lead = ({ children, delay = 250 }: { children: ReactNode; delay?: number }) => (
  <p className="anim-bubble text-[20px] font-semibold opacity-80" style={{ animationDelay: `${delay}ms` }}>
    {children}
  </p>
);

function CardBody({ c, dark, name }: { c: RecapCard; dark: boolean; name?: string }) {
  const wrap = "flex h-full flex-col justify-center gap-6 px-7 sm:px-12";
  switch (c.kind) {
    case "cover":
      return (
        <div className="flex h-full flex-col items-center justify-center gap-8 px-7 text-center">
          <Mascot mood="celebrate" size={150} delay={150} />
          <Big className="anim-rise-big">
            {c.title.split(" ").map((w, k) => (
              <span key={k} className="anim-rise-big mr-[0.2em]" style={{ animationDelay: `${600 + k * 180}ms` }}>
                {w}
              </span>
            ))}
          </Big>
          <p className="anim-bubble text-[17px] opacity-75" style={{ animationDelay: "1200ms" }}>
            {name ? `${name}, это ${c.sub.charAt(0).toLowerCase()}${c.sub.slice(1)}` : c.sub}
          </p>
        </div>
      );
    case "counts":
      return (
        <div className={wrap}>
          <Lead>Ты сделал(а):</Lead>
          <ul className="flex flex-col gap-3">
            {c.items.map((x, k) => (
              <li key={x.label} className="anim-bubble flex items-baseline gap-4" style={{ animationDelay: `${300 + k * 380}ms` }}>
                <CountUp to={x.n} delay={300 + k * 380} className="font-display text-[80px] leading-none font-bold tracking-[-0.05em] sm:text-[112px]" />
                <span className="text-[22px] font-semibold sm:text-[28px]">{x.label}</span>
              </li>
            ))}
          </ul>
        </div>
      );
    case "skill":
      return (
        <div className={wrap}>
          <Lead>Сильнее всего у тебя —</Lead>
          <Big>
            <span className="anim-stick inline-block rounded-[26px] bg-white px-5 py-3 text-black shadow-[0_16px_40px_-16px_rgb(0_0_0/0.4)]" style={{ animationDelay: "450ms", ["--tilt" as string]: "-2deg" }}>
              {c.skill.toLowerCase()}
            </span>
          </Big>
          <p className="anim-bubble text-[17px] opacity-80" style={{ animationDelay: "1300ms" }}>
            {c.n} {plural(c.n, ["лучший ответ", "лучших ответа", "лучших ответов"])} в кейсах на это.
          </p>
          <div className="self-end">
            <Mascot mood="happy" size={80} delay={1500} />
          </div>
        </div>
      );
    case "top":
      return (
        <div className={wrap}>
          <Lead>Где ты сильнее всего:</Lead>
          <ol className="flex flex-col items-start gap-3">
            {c.skills.map((s, k) => (
              <li key={s} className="anim-stick rounded-[22px] bg-white px-5 py-3 font-display text-[24px] font-bold tracking-tight text-black shadow-[0_12px_30px_-12px_rgb(0_0_0/0.35)] sm:text-[32px]" style={{ animationDelay: `${350 + k * 380}ms`, ["--tilt" as string]: `${[-2, 1.5, -1][k]}deg` }}>
                {k + 1}. {s.toLowerCase()}
              </li>
            ))}
          </ol>
        </div>
      );
    case "path":
      return (
        <div className={wrap}>
          <Lead>Путь: {c.steps.length} {plural(c.steps.length, ["шаг пройден", "шага пройдено", "шагов пройдено"])}</Lead>
          <ol className="flex flex-col gap-3">
            {c.steps.map((s, k) => (
              <li key={s} className="anim-card-in flex items-center gap-4" style={{ animationDelay: `${300 + k * 300}ms` }}>
                <span className={`grid size-12 shrink-0 place-items-center rounded-full font-display text-[20px] font-bold ${dark ? "bg-white text-black" : "bg-black text-white"}`}>{k + 1}</span>
                <span className="font-display text-[26px] font-bold tracking-tight sm:text-[34px]">{s}</span>
              </li>
            ))}
          </ol>
        </div>
      );
    case "quote":
      return (
        <div className={wrap}>
          <Lead>Ты записал(а) после задания «в жизни»:</Lead>
          <blockquote className="anim-rise font-display text-[30px] leading-[1.15] font-bold tracking-tight sm:text-[42px]" style={{ animationDelay: "400ms" }}>
            «{c.text}»
          </blockquote>
          <p className="anim-bubble text-[15px] opacity-70" style={{ animationDelay: "1300ms" }}>
            {c.task}
          </p>
        </div>
      );
    case "weeks":
      return (
        <div className={`${wrap} items-start`}>
          <Lead>Недели в ритме</Lead>
          <div className="flex items-baseline gap-3">
            <CountUp to={c.closed} delay={300} className="font-display text-[110px] leading-none font-bold tracking-[-0.05em] sm:text-[150px]" />
            <span className="text-[24px] font-semibold">из {c.total}</span>
          </div>
          <ul className="flex gap-2" aria-hidden>
            {Array.from({ length: Math.min(c.total, 12) }, (_, k) => (
              <li key={k} className={`anim-pop-in size-7 rounded-full ${k < c.closed ? (dark ? "bg-white" : "bg-black") : "bg-black/15"}`} style={{ animationDelay: `${700 + k * 90}ms` }} />
            ))}
          </ul>
          <p className="anim-bubble text-[17px] opacity-80" style={{ animationDelay: "1400ms" }}>
            Лучшая серия: {c.best} {plural(c.best, ["неделя", "недели", "недель"])}. Это привычка, не квалификация.
          </p>
        </div>
      );
    case "day":
      return (
        <div className={wrap}>
          <Lead>Самый насыщенный день</Lead>
          <Big className="anim-rise-big">{dayLabel(c.day)}</Big>
          <p className="anim-bubble text-[20px] font-semibold" style={{ animationDelay: "900ms" }}>
            {c.n} {plural(c.n, ["дело", "дела", "дел"])} за один день
          </p>
          <div className="self-end">
            <Mascot mood="celebrate" size={84} delay={1200} />
          </div>
        </div>
      );
    case "archetype":
      return (
        <div className={wrap}>
          <Lead>{c.from ? `Начинал(а) как «${c.from}», а в деле —` : "Твой сервис-характер"}</Lead>
          <Big>
            {c.name.split("").map((ch, k) => (
              <span key={k} className="anim-letter" style={{ animationDelay: `${400 + k * 55}ms` }}>
                {ch === " " ? "\u00a0" : ch}
              </span>
            ))}
          </Big>
        </div>
      );
    case "duo":
      return (
        <div className="flex h-full flex-col items-center justify-center gap-6 px-7 text-center">
          <div className="flex items-end gap-3">
            <Mascot mood="happy" size={92} delay={200} />
            <Mascot mood="celebrate" size={92} delay={420} />
          </div>
          <Big className="anim-rise-big">
            {c.weeks} {plural(c.weeks, ["неделя", "недели", "недель"])} вдвоём
          </Big>
          <p className="anim-bubble text-[18px] font-semibold opacity-80" style={{ animationDelay: "1000ms" }}>
            Дуэт с {c.name}
          </p>
        </div>
      );
    case "share":
      return <ShareCard c={c} />;
  }
}

function ShareCard({ c }: { c: Extract<RecapCard, { kind: "share" }> }) {
  const [busy, setBusy] = useState(false);
  const canShare = typeof navigator !== "undefined" && "canShare" in navigator;
  const save = async () => {
    setBusy(true);
    try {
      await shareImage(await drawRecap(c), `guestra-${c.title.replace(/\s+/g, "-").toLowerCase()}.png`, c.title);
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
          <span className="font-display text-[38px] leading-[0.95] font-bold tracking-[-0.03em] text-[#ffd23f]">{c.title}</span>
          <ul className="flex flex-col gap-2">
            {c.lines.map((l) => (
              <li key={l} className="w-fit rounded-full bg-white/12 px-3 py-1.5 text-[13px] font-semibold">
                {l}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <button type="button" onClick={save} disabled={busy} className="inline-flex h-12 w-full max-w-[360px] items-center justify-center gap-2 rounded-full bg-black text-[15px] font-semibold text-white disabled:opacity-60">
        {canShare ? <Share2 className="size-5" /> : <Download className="size-5" />}
        {busy ? "Готовлю картинку…" : "Поделиться в сторис"}
      </button>
    </div>
  );
}

async function drawRecap(c: Extract<RecapCard, { kind: "share" }>): Promise<Blob> {
  const W = 1080;
  const H = 1920;
  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H;
  const g = cv.getContext("2d")!;
  await document.fonts?.ready;
  const display = '"Inter Tight Variable", "Inter Tight", "Inter Variable", sans-serif';
  g.fillStyle = "#ffd23f";
  g.fillRect(0, 0, W, H);
  g.fillStyle = "#000";
  g.beginPath();
  g.roundRect(90, 200, W - 180, H - 400, 64);
  g.fill();
  g.fillStyle = "rgba(255,255,255,.7)";
  g.font = `700 44px ${display}`;
  g.fillText("Guestra", 170, 320);
  g.fillStyle = "#ffd23f";
  g.font = `800 128px ${display}`;
  g.fillText(c.title, 170, 860);
  let y = 1100;
  g.font = `600 44px ${display}`;
  c.lines.forEach((l) => {
    const w = g.measureText(l).width + 72;
    g.fillStyle = "rgba(255,255,255,.14)";
    g.beginPath();
    g.roundRect(170, y - 58, w, 88, 44);
    g.fill();
    g.fillStyle = "#fff";
    g.fillText(l, 206, y);
    y += 120;
  });
  g.fillStyle = "#000";
  g.font = `600 40px ${display}`;
  g.fillText("Итоги — только по моим делам · Guestra", 90, H - 110);
  return new Promise((res) => cv.toBlob((b) => res(b!), "image/png"));
}
