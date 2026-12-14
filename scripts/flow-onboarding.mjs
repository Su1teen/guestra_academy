// Onboarding flow (Phase 9): Rixos page → chapters, photos, sources → navigator answers about Rixos.
// Usage: node scripts/flow-onboarding.mjs   (dev server on :5173)
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const BASE = process.env.BASE ?? "http://localhost:5173";
const out = "qa-shots/flow-onboarding";
mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
const errors = [];
let checks = 0;
const must = (ok, what) => {
  checks++;
  if (!ok) errors.push("FAIL: " + what);
};

for (const w of [1440, 390]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: w < 768 ? 844 : 900 }, locale: "ru-RU" });
  const page = await ctx.newPage();
  page.on("console", (m) => m.type() === "error" && errors.push(`[${w}] console: ${m.text()}`));
  page.on("pageerror", (e) => errors.push(`[${w}] pageerror: ${e.message}`));
  const idle = async () => {
    await page.waitForTimeout(800);
    await page.waitForFunction(() => !document.body.innerText.includes("думает…") && !document.body.innerText.includes("отвечает…"), null, { timeout: 15000 });
  };

  // the page
  await page.goto(BASE + "/onboarding", { waitUntil: "networkidle" });
  await page.getByRole("heading", { name: "Добро пожаловать в Rixos" }).waitFor({ timeout: 15000 });
  for (const h of ["Rixos Hotels", "От Антальи до Астаны", "Rixos в Казахстане", "Rixos President Astana", "Награды отеля", "Оргструктура отеля", "Первые дни"])
    must((await page.getByRole("heading", { name: h, exact: true }).count()) === 1, `[${w}] chapter «${h}»`);
  must((await page.getByRole("link", { name: /Источник:/ }).count()) >= 10, `[${w}] facts link their sources`);
  must((await page.getByText(/Фото: .*Wikimedia Commons/).count()) >= 6, `[${w}] photo credits shown`);
  must(/Типовая структура/.test(await page.locator("main").innerText()), `[${w}] org chart labelled as typical`);
  // all photos load
  for (const y of [0, 2000, 4000, 6000, 8000, 10000]) {
    await page.mouse.wheel(0, 2000);
    await page.waitForTimeout(150);
  }
  await page.waitForTimeout(600);
  const broken = await page.evaluate(() => [...document.querySelectorAll("main img")].filter((i) => !i.complete || i.naturalWidth === 0).map((i) => i.src));
  must(broken.length === 0, `[${w}] images load: ${broken.join(", ")}`);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: `${out}/page-${w}.png`, fullPage: false });

  // chapter link scrolls
  await page.getByRole("navigation", { name: "Разделы онбординга" }).getByRole("link", { name: "Структура" }).click();
  await page.waitForTimeout(500);
  must(page.url().endsWith("#org"), `[${w}] chapter link`);

  // ask the navigator from the page
  await page.goto(BASE + "/onboarding", { waitUntil: "networkidle" });
  await page.getByRole("link", { name: "Спросить навигатора" }).click();
  await page.waitForURL(/\/guide\//, { timeout: 15000 });
  await idle();
  must(/All Inclusive, All Exclusive/.test(await page.locator("main").innerText()), `[${w}] navigator explains the brand`);
  await page.getByRole("button", { name: "Оргструктура" }).last().click();
  await idle();
  must(/Служба приёма/.test(await page.locator("main").innerText()), `[${w}] navigator explains the org chart`);
  await page.getByLabel("Сообщение навигатору").fill("а какие награды у отеля?");
  await page.getByLabel("Сообщение навигатору").press("Enter");
  await idle();
  must(/World Travel Awards/.test(await page.locator("main").innerText()), `[${w}] follow-up question stays on Rixos`);
  must((await page.locator('main a[href^="/onboarding"]').count()) >= 1, `[${w}] answers link back to the page`);
  await page.screenshot({ path: `${out}/guide-${w}.png`, fullPage: false });

  // welcome tile
  await page.goto(BASE + "/guide", { waitUntil: "networkidle" });
  await page.getByRole("heading", { name: /Привет/ }).waitFor({ timeout: 15000 });
  must((await page.getByRole("button", { name: /^Онбординг в Rixos/ }).count()) === 1, `[${w}] navigator welcome has the onboarding tile`);
  await ctx.close();
}

await browser.close();
console.log(`checks: ${checks}`);
console.log("errors:", errors.length ? "\n" + errors.join("\n") : "none");
