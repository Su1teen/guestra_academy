// Quick Coach (Phase 10): the orb stays on every page; one tap opens a chat over the page.
// Usage: node scripts/flow-coach-orb.mjs   (dev server on :5173)
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const BASE = process.env.BASE ?? "http://localhost:5173";
const out = "qa-shots/flow-coach-orb";
mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
// The first open of «/» shows the entry; these checks start from an existing device.
{
  const nc = browser.newContext.bind(browser);
  browser.newContext = async (o) => {
    const c = await nc(o);
    await c.addInitScript(() => localStorage.setItem("guestra-first-open", "1"));
    return c;
  };
  browser.newPage = async (o) => (await browser.newContext(o)).newPage();
}
const errors = [];
let checks = 0;
const must = (ok, what) => { checks++; if (!ok) errors.push("FAIL: " + what); };

for (const w of [1440, 390]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: w < 768 ? 844 : 900 }, locale: "ru-RU" });
  const page = await ctx.newPage();
  page.on("console", (m) => m.type() === "error" && errors.push(`[${w}] console: ${m.text()}`));
  page.on("pageerror", (e) => errors.push(`[${w}] pageerror: ${e.message}`));
  const idle = async () => {
    await page.waitForTimeout(800);
    await page.waitForFunction(() => !document.body.innerText.includes("думает…") && !document.body.innerText.includes("отвечает…"), null, { timeout: 15000 });
  };
  for (const route of ["/", "/talent", "/learning", "/skills"]) {
    await page.goto(BASE + route, { waitUntil: "networkidle" });
    await page.locator("main h1, main h2").first().waitFor({ timeout: 15000 }); // the real shell, not the loading one
    await page.waitForTimeout(700);
    const orb = page.getByRole("button", { name: "Coach: открыть чат" }).last();
    must(await orb.isVisible(), `[${w}] orb on ${route}`);
  }
  await page.goto(BASE + "/talent", { waitUntil: "networkidle" });
  await page.getByRole("heading", { name: "Поиск", exact: true }).waitFor({ timeout: 15000 }); // the real shell replaces the loading shell
  await page.waitForTimeout(500);
  await page.getByRole("button", { name: "Coach: открыть чат" }).last().click();
  const dlg = page.getByRole("dialog", { name: "Coach" });
  await dlg.waitFor({ timeout: 5000 });
  must(/Привет! Я Coach/.test(await dlg.innerText()), `[${w}] chat opens with a greeting`);
  must(page.url().endsWith("/talent"), `[${w}] page underneath is unchanged`);
  await dlg.getByRole("button", { name: "Что прокачать" }).click();
  await idle();
  must(/навык/i.test(await dlg.innerText()), `[${w}] answers inside the popup`);
  await dlg.getByLabel("Вопрос Coach").fill("Хочу потренировать собеседование");
  await dlg.getByLabel("Вопрос Coach").press("Enter");
  await idle();
  await dlg.getByLabel("Вопрос Coach").fill("Меня зовут Алия, учусь в колледже, люблю работать с гостями.");
  await dlg.getByLabel("Вопрос Coach").press("Enter");
  await idle();
  must(/Вопрос 2 из 4/.test(await dlg.innerText()), `[${w}] interview flow continues in the popup`);
  await page.screenshot({ path: `${out}/popup-${w}.png` });
  await page.keyboard.press("Escape");
  await page.waitForTimeout(300);
  must((await page.getByRole("dialog", { name: "Coach" }).count()) === 0, `[${w}] Escape closes it`);
  // reopening keeps the conversation
  await page.getByRole("button", { name: "Coach: открыть чат" }).last().click();
  must(/Вопрос 2 из 4/.test(await page.getByRole("dialog", { name: "Coach" }).innerText()), `[${w}] conversation is kept`);
  // the link to the full chat
  if (w >= 640) {
    await page.getByRole("dialog", { name: "Coach" }).getByRole("link", { name: "Открыть чат" }).click();
    await page.waitForURL(/\/guide/, { timeout: 5000 });
    await page.waitForTimeout(800);
    must((await page.getByRole("button", { name: "Coach: открыть чат" }).count()) === 0, `[${w}] no second orb on the Coach page`);
  }
  await ctx.close();
}
await browser.close();
console.log(`checks: ${checks}`);
console.log("errors:", errors.length ? "\n" + errors.join("\n") : "none");
