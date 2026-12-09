// Visual QA: real browser screenshots at the PRD widths (§36.3) + console/overflow checks.
// Usage: node scripts/shots.mjs [label] [route ...]   (dev server must be running on :5173)
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const BASE = process.env.BASE ?? "http://localhost:5173";
const [label = "run", ...routesArg] = process.argv.slice(2);
const routes = routesArg.length ? routesArg : ["/"];
const widths = (process.env.WIDTHS ?? "1440,1024,768,390").split(",").map(Number);
const role = process.env.ROLE; // learner | manager | creator
const out = `qa-shots/${label}`;
mkdirSync(out, { recursive: true });

const browser = await chromium.launch();
const problems = [];
for (const w of widths) {
  const ctx = await browser.newContext({ viewport: { width: w, height: w < 768 ? 844 : 900 }, deviceScaleFactor: 1, locale: "ru-RU" });
  const page = await ctx.newPage();
  page.on("console", (m) => m.type() === "error" && problems.push(`[${w}] console: ${m.text()}`));
  page.on("pageerror", (e) => problems.push(`[${w}] pageerror: ${e.message}`));
  if (role) {
    await page.goto(BASE + "/");
    await page.evaluate((r) => {
      const raw = localStorage.getItem("guestra-academy-demo");
      if (raw) {
        const j = JSON.parse(raw);
        j.state.role = r;
        localStorage.setItem("guestra-academy-demo", JSON.stringify(j));
      }
    }, role);
  }
  for (const r of routes) {
    await page.goto(BASE + r, { waitUntil: "networkidle" });
    // trigger loading="lazy" images so full-page captures are truthful
    await page.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 40)); }
      document.querySelectorAll('img[loading="lazy"]').forEach((i) => (i.loading = "eager"));
      const wait = Promise.all([...document.images].map((i) => (i.complete ? null : new Promise((r) => { i.onload = i.onerror = r; }))));
      await Promise.race([wait, new Promise((r) => setTimeout(r, 4000))]);
      window.scrollTo(0, 0);
    });
    await page.waitForTimeout(200);
    const broken = await page.evaluate(() => [...document.images].filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.getAttribute("src")));
    if (broken.length) problems.push(`[${w}] ${r}: broken images ${broken.join(", ")}`);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    if (overflow > 1) problems.push(`[${w}] ${r}: horizontal overflow ${overflow}px`);
    const name = (r === "/" ? "home" : r.replace(/^\//, "").replace(/[/?=&]/g, "_")) + `-${w}.png`;
    await page.screenshot({ path: `${out}/${name}`, fullPage: true });
  }
  await ctx.close();
}
await browser.close();
console.log(problems.length ? problems.join("\n") : "no console errors, no horizontal overflow");
console.log(`screenshots → ${out}`);
