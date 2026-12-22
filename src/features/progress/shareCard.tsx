import { renderToStaticMarkup } from "react-dom/server";
import { shareImage } from "@/features/rhythm/share";
import { HotelArt } from "./Hotel";

const font = '"Inter Tight Variable", "Inter Tight", "Inter Variable", sans-serif';
function wrap(g: CanvasRenderingContext2D, text: string, max: number) {
  const out: string[] = [];
  for (const w of text.split(" ")) {
    const t = out.length ? `${out[out.length - 1]} ${w}` : w;
    if (out.length && g.measureText(t).width <= max) out[out.length - 1] = t;
    else out.push(w);
  }
  return out;
}

/** Картинка 1080×1920 для сторис: отель человека, одна крупная фраза и вызов друзьям. */
export async function drawHotelCard(o: { deeds: number; name: string; title: string; line: string; ask: string }): Promise<Blob> {
  const accent = getComputedStyle(document.documentElement).getPropertyValue("--mask").trim() || "#5cc8ff";
  const svg = renderToStaticMarkup(<HotelArt deeds={o.deeds} name={o.name} accent={accent} min={6} />);
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.replace("<svg ", '<svg width="1080" height="1243" '))}`;
  await img.decode();
  await document.fonts?.ready;
  const cv = document.createElement("canvas");
  cv.width = 1080;
  cv.height = 1920;
  const g = cv.getContext("2d")!;
  g.fillStyle = "#131a33";
  g.fillRect(0, 0, 1080, 1920);
  g.drawImage(img, 0, 560, 1080, 1243);
  g.fillStyle = "#0d1226";
  g.fillRect(0, 1760, 1080, 160);
  g.fillStyle = "#fff";
  g.font = `800 92px ${font}`;
  let y = 210;
  for (const l of wrap(g, o.title, 900)) { g.fillText(l, 90, y); y += 98; }
  g.font = `600 44px ${font}`;
  g.fillStyle = "rgba(255,255,255,.78)";
  for (const l of wrap(g, o.line, 900)) { g.fillText(l, 90, y + 10); y += 58; }
  g.fillStyle = accent;
  g.font = `800 50px ${font}`;
  g.fillText(o.ask, 90, 1856);
  g.fillStyle = "#fff";
  g.font = `700 40px ${font}`;
  g.textAlign = "right";
  g.fillText("guestra", 990, 1853);
  return new Promise((res) => cv.toBlob((b) => res(b!), "image/png"));
}
export const shareHotel = async (o: Parameters<typeof drawHotelCard>[0]) => shareImage(await drawHotelCard(o), "guestra-hotel.png", o.title);
