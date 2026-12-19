import type { DailyCase } from "@/data/cases";
import { FORMAT_LABEL } from "@/data/cases";
import { optionOrder } from "@/engine/today";

const display = '"Inter Tight Variable", "Inter Tight", "Inter Variable", sans-serif';

function lines(g: CanvasRenderingContext2D, text: string, max: number): string[] {
  const out: string[] = [];
  let line = "";
  for (const w of text.split(" ")) {
    const t = line ? `${line} ${w}` : w;
    if (g.measureText(t).width > max && line) {
      out.push(line);
      line = w;
    } else line = t;
  }
  if (line) out.push(line);
  return out;
}

/** «А ты бы что ответил(а)?» — the case as a 1080×1920 riddle, without the answer. */
export async function drawRiddle(c: DailyCase): Promise<Blob> {
  const W = 1080;
  const H = 1920;
  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H;
  const g = cv.getContext("2d")!;
  await document.fonts?.ready;
  g.fillStyle = "#0b0b0c";
  g.fillRect(0, 0, W, H);
  g.fillStyle = "rgba(255,255,255,.6)";
  g.font = `700 42px ${display}`;
  g.fillText(`Guestra · ${FORMAT_LABEL[c.format]}`, 96, 190);
  g.fillStyle = "#fff";
  g.font = `600 50px ${display}`;
  let y = 330;
  for (const l of lines(g, c.situation, W - 192).slice(0, 9)) {
    g.fillText(l, 96, y);
    y += 68;
  }
  y += 40;
  g.font = `800 64px ${display}`;
  for (const l of lines(g, c.question, W - 192)) {
    g.fillText(l, 96, y);
    y += 76;
  }
  y += 30;
  g.font = `500 38px ${display}`;
  optionOrder(c).forEach((i, k) => {
    const ls = lines(g, c.options[i].text, W - 300).slice(0, 3);
    const h = ls.length * 50 + 52;
    if (y + h > H - 220) return;
    g.fillStyle = "rgba(255,255,255,.1)";
    g.beginPath();
    g.roundRect(96, y, W - 192, h, 34);
    g.fill();
    g.fillStyle = "rgba(255,255,255,.55)";
    g.font = `800 38px ${display}`;
    g.fillText(String(k + 1), 136, y + 64);
    g.fillStyle = "#fff";
    g.font = `500 38px ${display}`;
    ls.forEach((l, j) => g.fillText(l, 196, y + 64 + j * 50));
    y += h + 22;
  });
  g.fillStyle = "#fff";
  g.font = `800 52px ${display}`;
  g.fillText("А ты бы что ответил(а)?", 96, H - 120);
  return new Promise((res) => cv.toBlob((b) => res(b!), "image/png"));
}

/** Web Share with a file when the device can, otherwise a download. */
export async function shareImage(blob: Blob, name: string, title: string) {
  const file = new File([blob], name, { type: "image/png" });
  if (typeof navigator !== "undefined" && navigator.canShare?.({ files: [file] })) {
    await navigator.share({ files: [file], title }).catch(() => undefined);
    return;
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
