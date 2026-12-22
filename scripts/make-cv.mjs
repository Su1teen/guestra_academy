// Печатает docs/samples/cv-dana-serikova.html в PDF и убирает HTML. Сначала: python -I scripts/make-cv.py docs/samples
import { chromium } from "playwright";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { rmSync } from "node:fs";
const f = resolve("docs/samples/cv-dana-serikova");
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 794, height: 1123 } });
await p.goto(pathToFileURL(f + ".html").href);
await p.screenshot({ path: "qa-shots/p22/cv-sample.png" });
await p.pdf({ path: f + ".pdf", format: "A4", printBackground: true, preferCSSPageSize: true });
await b.close(); rmSync(f + ".html");
