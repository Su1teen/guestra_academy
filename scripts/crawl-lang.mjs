// Обход всех экранов на английском: остатки русского, переполнение, обрезанный текст, ошибки консоли.
// BASE=http://localhost:4173 node scripts/crawl-lang.mjs [ширины через запятую] ; ROLES=learner,manager,creator ; SEED=ru — старт с русских сохранённых данных
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { scan } from "./lang-scan.mjs";
const B = process.env.BASE ?? "http://localhost:4173";
const widths = (process.argv[2] ?? "1440,1024,768,390,360").split(",").map(Number);
const roles = (process.env.ROLES ?? "learner,manager,creator").split(",");
const seed = process.env.SEED === "ru" ? (await import("./tour-seed.mjs")).seed : null;
const out = "qa-shots/lang";
mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
const START = {
  learner: ["/", "/learning", "/path", "/path/role", "/path/tree", "/talent", "/talent?tab=match", "/talent?tab=apps", "/talent?tab=companies", "/talent/chat", "/skills", "/skills/edit", "/skills/cv", "/skills/visibility", "/skills/public", "/skills/documents", "/skills/activity", "/simulation", "/assessment", "/adaptation", "/onboarding", "/brands", "/brands?city=Astana", "/rhythm", "/progress", "/friends", "/cv", "/discover", "/discover/spark", "/discover/values", "/discover/strengths", "/discover/directions", "/discover/reality", "/wellbeing", "/guide", "/standards", "/careers", "/search", "/settings", "/documents", "/today", "/start", "/next", "/day/fo", "/recap/2026-12", "/talent/rehearse", "/nope"],
  manager: ["/", "/business", "/business/review", "/quality", "/talent", "/intelligence", "/standards", "/settings", "/search", "/onboarding", "/adaptation"],
  creator: ["/", "/business/content", "/standards", "/intelligence", "/learning", "/simulation", "/assessment", "/settings"],
};
const found = { left: {}, cut: {}, over: [], errors: [], blank: [] };
const visited = {};
async function run(role, width) {
  const c = await browser.newContext({ viewport: { width, height: width < 500 ? 800 : 900 }, reducedMotion: "reduce", locale: "en-GB" });
  await c.addInitScript((s) => {
    if (localStorage.getItem("guestra-first-open")) return;
    for (const [k, v] of Object.entries(s ?? {})) localStorage.setItem(k, typeof v === "string" ? v : JSON.stringify(v));
    localStorage.setItem("guestra-first-open", "1");
  }, seed);
  const first = await c.newPage();
  await first.goto(B + "/settings", { waitUntil: "networkidle" });
  await first.evaluate((role) => { const k = "guestra-academy-demo", v = JSON.parse(localStorage.getItem(k) ?? "null"); if (v) { v.state.role = role; localStorage.setItem(k, JSON.stringify(v)); } }, role);
  if (role !== "learner") await first.getByRole("radio", { name: role === "manager" ? /Manager/ : /designer/i }).click().catch(() => {});
  await first.close();
  const queue = [...(visited[role] ?? START[role])];
  const seen = new Set(queue);
  const shape = {};
  const work = async () => {
    const p = await c.newPage();
    let at = "";
    p.on("pageerror", (e) => found.errors.push(`${role} ${width} ${at}: ${e.message}`));
    p.on("console", (m) => m.type() === "error" && found.errors.push(`${role} ${width} ${at}: ${m.text().slice(0, 200)}`));
    while (queue.length) {
      at = queue.shift();
      await p.goto(B + at, { waitUntil: "load" });
      // Готово, когда нет заглушек, есть текст и он не меняется; иначе пустой экран прошёл бы проверку
      let prev = "", same = 0;
      for (let i = 0; i < 60 && same < 3; i++) {
        await p.waitForTimeout(150);
        const t = await p.evaluate(() => (document.querySelector("[aria-busy=true],.animate-pulse") ? "" : (document.querySelector("main") ?? document.body).innerText.trim())).catch(() => "");
        same = t.length > 15 && t === prev ? same + 1 : 0;
        prev = t;
      }
      if (same < 3) found.blank.push(`${role} ${width} ${at}: "${prev.slice(0, 60)}"`);
      const r = await p.evaluate(scan).catch(() => null);
      if (!r) continue;
      for (const t of r.left) (found.left[t] ??= `${role} ${width} ${at}`);
      for (const t of r.cut) (found.cut[t] ??= `${role} ${width} ${at}`);
      if (r.over > 1) found.over.push(`${role} ${width} ${at}: ${r.over}px`);
      await p.screenshot({ path: `${out}/${seed ? "seed-" : ""}${role}-${at.replace(/[/?=&]/g, "_")}-${width}.png`, fullPage: true });
      if (!visited[role]) for (const l of r.links) {
        // PER — сколько страниц одного вида открывать
        const parts = l.split("?")[0].split("/"), s = parts.length > 2 ? parts.slice(0, -1).join("/") : l.split("?")[0];
        if (!seen.has(l) && (shape[s] ??= 0) < +(process.env.PER ?? 6)) { shape[s]++; seen.add(l); queue.push(l); }
      }
    }
    await p.close();
  };
  await Promise.all(Array.from({ length: +(process.env.TABS ?? 4) }, work));
  visited[role] ??= [...seen];
  await c.close();
}
for (const w of widths) await Promise.all(roles.map((r) => run(r, w)));
await browser.close();
const show = (o) => Object.entries(o).map(([t, at]) => `  ${t}   [${at}]`).join("\n");
console.log(`pages: ${roles.map((r) => `${r} ${visited[r].length}`).join(", ")}`);
console.log(`not ready ${found.blank.length}\n${found.blank.join("\n")}`);
console.log(`Russian left ${Object.keys(found.left).length}\n${show(found.left)}\noverflow ${found.over.length}\n${found.over.join("\n")}\ncut ${Object.keys(found.cut).length}\n${show(found.cut)}\nerrors ${found.errors.length}\n${[...new Set(found.errors)].join("\n")}`);
