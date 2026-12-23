// Живой проход на английском: жмёт кнопки, отвечает текстом, проверяет каждый шаг (русский, переполнение, ошибки).
// BASE=http://localhost:4173 node scripts/walk-lang.mjs [ширина] ; STEPS=40 ; ONLY=/day/fo,/guide ; тексты шагов — qa-shots/lang/walk-<ширина>.txt
import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";
import { scan } from "./lang-scan.mjs";
import { seed } from "./tour-seed.mjs";
const B = process.env.BASE ?? "http://localhost:4173";
const width = +(process.argv[2] ?? 390);
const STEPS = +(process.env.STEPS ?? 40);
const DARK = !!process.env.DARK;
const out = "qa-shots/lang";
mkdirSync(out, { recursive: true });
// "!" — новый человек без аккаунта, "m:" — руководитель
const routes = (process.env.ONLY ?? "!/start,/day/fo,/today,/discover/spark,/discover/values,/discover/strengths,/discover/directions,/discover/reality,/adaptation/early,/adaptation/money,/adaptation/late,/adaptation,/guide,/simulation/S01,/simulation/S02,/simulation/S03,/simulation/S04,/simulation/S05,/simulation/S06,/simulation/S07,/assessment/E01,/assessment/E03,/cv,/talent/rehearse?vacancy=v-101,/talent/vacancy/v-101,/talent?tab=match,/wellbeing,/path/role,/learning/L07,/documents,/progress,/rhythm,/friends,m:/quality,m:/talent,m:/business,m:/business/review").split(",");
const SAY = ["Good afternoon, I'm sorry about this. Let me check the reservation and see what I can do for you.", "How do I handle an early check-in?", "I'll check the room status, offer another room with a lake view and record it in the CRM.", "What job suits me?", "I'll ask the duty manager to approve it and come back to you within 15 minutes. Does that work for you?", "I worked as a barista for two years and I like helping people.", "What should I improve?", "Barista in Almaty from 300,000"];
const browser = await chromium.launch();
const bad = new Map(), lines = new Map(), errors = new Set();
const add = (t, at) => bad.has(t) || bad.set(t, at);
async function walk(spec) {
  const fresh = spec.startsWith("!"), mgr = spec.startsWith("m:"), route = spec.replace(/^(!|m:)/, "");
  const c = await browser.newContext({ viewport: { width, height: width < 500 ? 800 : 900 }, reducedMotion: "reduce", locale: "en-GB", colorScheme: DARK ? "dark" : "light" });
  await c.addInitScript((s) => {
    if (localStorage.getItem("walk")) return;
    localStorage.setItem("walk", "1");
    for (const [k, v] of Object.entries(s ?? {})) localStorage.setItem(k, v.replaceAll("Дана", "Dana"));
  }, fresh ? null : seed);
  const p = await c.newPage();
  p.setDefaultTimeout(2500);
  const tag = spec.replace(/[^\w-]/g, "_");
  p.on("pageerror", (e) => errors.add(`${spec}: ${e.message}`));
  p.on("console", (m) => m.type() === "error" && errors.add(`${spec}: ${m.text().slice(0, 160)}`));
  if (mgr) {
    await p.goto(B + "/settings", { waitUntil: "networkidle" });
    await p.getByRole("radio", { name: /Manager/ }).click();
  }
  const home = route.split("?")[0];
  await p.goto(B + route, { waitUntil: "networkidle" });
  const used = new Map();
  let said = 0;
  for (let i = 0; i < STEPS; i++) {
    await p.waitForTimeout(i ? 260 : 900);
    if (i && !new URL(p.url()).pathname.startsWith(home)) { await p.goto(B + route, { waitUntil: "load" }); await p.waitForTimeout(500); }
    const r = await p.evaluate(scan).catch(() => null);
    if (!r) continue;
    for (const t of r.left) add("RU " + t, `${spec} #${i}`);
    if (r.over > 1) add(`OVERFLOW ${r.over}px`, `${spec} #${i}`);
    for (const t of r.cut) if (!t.startsWith("…") && !/^↔ (Skip|\d+[A-Z])/.test(t)) add(t, `${spec} #${i}`);
    for (const t of (await p.evaluate(() => document.body.innerText)).split("\n")) { const x = t.trim(); if (x.length > 3 && !lines.has(x)) lines.set(x, spec); }
    if (i % 8 === 4) await p.screenshot({ path: `${out}/walk-${tag}-${width}-${String(i).padStart(2, "0")}.png` });
    // поле для текста: заполнить и отправить
    const box = p.locator("[role=dialog] textarea:visible, main textarea:visible, textarea:visible").first();
    if ((await box.count()) && !(await box.inputValue().catch(() => "x")) && said < 9) { await box.fill(SAY[said++ % SAY.length]).catch(() => {}); await box.press("Enter").catch(() => {}); continue; }
    const input = p.locator("main input[type=text]:visible, main input:not([type]):visible, main input[type=tel]:visible, main input[type=email]:visible").first();
    if ((await input.count()) && !(await input.inputValue().catch(() => "x")) && (used.get("input") ?? 0) < 5) { used.set("input", (used.get("input") ?? 0) + 1); await input.fill(/tel|phone/i.test((await input.getAttribute("type")) + (await input.getAttribute("aria-label"))) ? "7012345678" : "Dana").catch(() => {}); await input.press("Enter").catch(() => {}); continue; }
    // кнопка, которую жали реже всего; при равенстве — та, что ниже (следующий шаг обычно внизу)
    const pick = await p.evaluate((used) => {
      const root = document.querySelector("[role=dialog]") ?? document.querySelector("main") ?? document.body;
      const all = [...root.querySelectorAll("button,[role=radio],[role=option],summary,label:has(input[type=radio]),label:has(input[type=checkbox])")].filter((e) => e.checkVisibility() && !e.disabled && e.getAttribute("aria-disabled") !== "true" && !/^(RU|EN|Русский|English)$/.test(e.textContent.trim()) && !/scratch|Reset|Erase|Close|Back|Leave|Skip/i.test((e.getAttribute("aria-label") ?? "") + e.textContent) && !e.closest('[aria-label="Language"]'));
      let best = null, score = Infinity;
      all.forEach((e, n) => { const k = (e.getAttribute("aria-label") ?? e.textContent).trim().slice(0, 60); const s = (used[k] ?? 0) * 1000 - n; if (s < score) { score = s; best = [e, k]; } });
      if (!best) return null;
      document.querySelectorAll("[data-walk]").forEach((e) => e.removeAttribute("data-walk"));
      best[0].setAttribute("data-walk", "");
      return best[1];
    }, Object.fromEntries(used));
    if (pick === null) { await p.keyboard.press("Escape"); if (i > 3 && !used.has("reload")) { used.set("reload", 1); await p.reload(); } continue; }
    used.set(pick, (used.get(pick) ?? 0) + 1);
    await p.locator("[data-walk]").first().click({ timeout: 1200, force: true }).catch(() => {});
  }
  await c.close();
}
const queue = [...routes];
await Promise.all(Array.from({ length: +(process.env.TABS ?? 6) }, async () => { while (queue.length) { const r = queue.shift(); await walk(r).catch((e) => errors.add(`${r}: walk ${e.message.slice(0, 120)}`)); } }));
await browser.close();
writeFileSync(`${out}/walk-${width}.txt`, [...lines].map(([t, at]) => `${at} | ${t}`).join("\n"));
console.log(`routes ${routes.length}, texts ${lines.size}\nproblems ${bad.size}\n${[...bad].map(([t, at]) => `  ${t}   [${at}]`).join("\n")}\nerrors ${errors.size}\n${[...errors].join("\n")}`);
