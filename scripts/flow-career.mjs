// «Путь»: направление → точка А → этапы → точка Б. BASE=http://localhost:5173 node scripts/flow-career.mjs
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
const B = process.env.BASE ?? "http://localhost:5173";
const out = "qa-shots/career"; mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
let checks = 0; const errors = [];
const must = (ok, msg) => { checks++; if (!ok) errors.push(msg); };
for (const width of [1440, 1024, 768, 390, 360]) {
  const c = await browser.newContext({ viewport: { width, height: width < 500 ? 800 : 900 }, reducedMotion: "reduce", locale: "ru-RU", colorScheme: width === 1024 ? "dark" : "light" });
  await c.addInitScript(() => {
    if (localStorage.getItem("guestra-path")) return;
    localStorage.setItem("guestra-first-open", "1");
    localStorage.setItem("guestra-path", JSON.stringify({ state: { account: { name: "Тест", consentEmployers: false, at: new Date().toISOString() }, active: [], paused: {}, marks: {} }, version: 1 }));
  });
  const p = await c.newPage();
  p.on("pageerror", (e) => errors.push(`${width}: ${e.message}`));
  p.on("console", (m) => m.type() === "error" && errors.push(`${width}: ${m.text()}`));
  const over = async (tag) => must(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${width}: overflow ${tag}`);
  await p.goto(B + "/path", { waitUntil: "networkidle" });
  const stages = p.getByRole("list", { name: "Этапы до точки Б" });
  await stages.waitFor();
  must(await p.getByText("Менеджер фронт-офиса").first().isVisible(), `${width}: point B for reception`);
  must((await stages.getByRole("heading", { level: 2 }).count()) === 4, `${width}: four stages`);
  must((await p.getByRole("list", { name: "Шаги пути" }).getByRole("link").count()) === 5, `${width}: five first-stage steps`);
  await p.screenshot({ path: `${out}/path-${width}.png`, fullPage: true });
  await over("reception");
  // another direction
  await p.getByRole("button", { name: "Хаускипинг" }).click();
  must(await p.getByText("Менеджер хаускипинга").first().isVisible(), `${width}: point B follows direction`);
  await over("housekeeping");
  // mark a step with the keyboard, survives reload
  await p.getByRole("button", { name: "Банкеты и ивенты" }).click();
  const box = stages.getByRole("checkbox").first();
  await box.focus(); await p.keyboard.press("Space");
  must(await box.isChecked(), `${width}: keyboard mark`);
  must(await p.getByText("1 из 3").isVisible(), `${width}: stage counter`);
  await p.reload({ waitUntil: "networkidle" });
  await p.getByRole("button", { name: "Банкеты и ивенты" }).click();
  must(await stages.getByRole("checkbox").first().isChecked(), `${width}: mark persists`);
  // choose direction → its tasks
  await p.getByRole("button", { name: "Выбрать это направление" }).click();
  await p.waitForURL(/\/path\/role$/);
  await p.getByRole("heading", { level: 1, name: /Первая цель:/ }).waitFor({ timeout: 8000 }).catch(async () => errors.push(`${width}: role tasks open — ${(await p.locator("main").innerText()).slice(0, 300)}`));
  checks++;
  await over("role");
  await p.goto(B + "/path", { waitUntil: "networkidle" });
  must((await p.getByRole("button", { name: "Банкеты и ивенты" }).getAttribute("aria-pressed")) === "true", `${width}: chosen direction stays`);
  must(await p.getByRole("button", { name: "Задания направления" }).isVisible(), `${width}: tasks button`);
  await c.close();
}
await browser.close();
console.log(`${checks} checks, ${errors.length} errors`);
errors.forEach((e) => console.log(e));
process.exit(errors.length ? 1 : 0);
