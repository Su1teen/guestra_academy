// Onboarding flow (Phase 9, reworked in Phase 10): Rixos page → chapters, photos that open, cards that reveal,
// history that unblurs, Coach beside the page (wide screens) or in a sheet (phone) → answers about Rixos.
// Usage: node scripts/flow-onboarding.mjs   (dev server on :5173)
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const BASE = process.env.BASE ?? "http://localhost:5173";
const out = "qa-shots/flow-onboarding";
mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
// The first open of «/» shows the entry; these checks start from an existing device.
{ const nc = browser.newContext.bind(browser); browser.newContext = async (o) => { const c = await nc(o); await c.addInitScript(() => localStorage.setItem("guestra-first-open", "1")); return c; }; }
const errors = [];
let checks = 0;
const must = (ok, what) => {
  checks++;
  if (!ok) errors.push("FAIL: " + what);
};

for (const w of [1440, 1024, 390]) {
  const wide = w >= 1280;
  const ctx = await browser.newContext({ viewport: { width: w, height: w < 768 ? 844 : 900 }, locale: "ru-RU" });
  const page = await ctx.newPage();
  page.on("console", (m) => m.type() === "error" && errors.push(`[${w}] console: ${m.text()}`));
  page.on("pageerror", (e) => errors.push(`[${w}] pageerror: ${e.message}`));
  const idle = async () => {
    await page.waitForTimeout(800);
    await page.waitForFunction(() => !document.body.innerText.includes("думает…") && !document.body.innerText.includes("отвечает…"), null, { timeout: 15000 });
  };

  await page.goto(BASE + "/onboarding", { waitUntil: "networkidle" });
  await page.getByRole("heading", { name: "Добро пожаловать в Rixos" }).first().waitFor({ timeout: 15000 });
  for (const h of ["Rixos Hotels", "От Антальи до Астаны", "Rixos в Казахстане", "Rixos President Astana", "Награды отеля", "Оргструктура отеля", "Первые дни"])
    must((await page.getByRole("heading", { name: h, exact: true }).count()) === 1, `[${w}] chapter «${h}»`);
  must((await page.getByRole("link", { name: /Источник:/ }).count()) >= 8, `[${w}] facts link their sources`);
  must((await page.getByText(/Фото: .*Wikimedia Commons/).count()) >= 3, `[${w}] photo credits shown`);
  must(/Базовая схема отеля/.test(await page.locator("main").innerText()), `[${w}] org chart labelled as basic`);

  // photos load
  for (let i = 0; i < 8; i++) {
    await page.mouse.wheel(0, 1800);
    await page.waitForTimeout(150);
  }
  await page.waitForTimeout(600);
  const broken = await page.evaluate(() => [...document.querySelectorAll("main img")].filter((i) => !i.complete || i.naturalWidth === 0).map((i) => i.src));
  must(broken.length === 0, `[${w}] images load: ${broken.join(", ")}`);

  // a photo opens full screen, arrows move on, Escape closes
  await page.getByRole("button", { name: /Открыть фото: Отель Rixos в Дубровнике/ }).first().click();
  const dialog = page.getByRole("dialog");
  await dialog.waitFor({ timeout: 5000 });
  must(/Фото: .*Wikimedia Commons/.test(await dialog.innerText()), `[${w}] viewer shows the credit`);
  const before = (await dialog.innerText()).match(/(\d+) \/ \d+/)?.[1];
  await page.getByRole("button", { name: "Следующее" }).click();
  const after = (await dialog.innerText()).match(/(\d+) \/ \d+/)?.[1];
  must(before && after && Number(after) === Number(before) + 1, `[${w}] viewer moves on`);
  await page.keyboard.press("Escape");
  await page.waitForTimeout(300);
  must((await page.getByRole("dialog").count()) === 0, `[${w}] viewer closes`);

  // «what it means for you»: a card opens and the meaning comes forward
  const card = page.getByRole("button", { name: "Гость не считает чеки" });
  await card.scrollIntoViewIfNeeded();
  await card.click();
  await page.waitForTimeout(700);
  must((await card.getAttribute("aria-expanded")) === "true", `[${w}] card opens on click`);
  must(/На практике: предлагай/.test(await page.locator("#brand").innerText()), `[${w}] card text appears`);

  // history: the tail is blurred until asked for, then every milestone opens
  await page.evaluate(() => document.getElementById("history").scrollIntoView());
  await page.waitForTimeout(500);
  must((await page.locator("#history ol[inert]").count()) === 1, `[${w}] history tail is locked behind the blur`);
  await page.getByRole("button", { name: "Показать всю историю" }).click();
  await page.waitForTimeout(900);
  must((await page.locator("#history ol[inert]").count()) === 0, `[${w}] history unlocks`);
  const last = page.getByRole("button", { name: /2025\s+Новые отели/ });
  await last.click();
  await page.waitForTimeout(700);
  must((await last.getAttribute("aria-expanded")) === "true", `[${w}] milestone opens`);
  await page.screenshot({ path: `${out}/history-${w}.png` });

  // chapter link scrolls
  await page.getByRole("navigation", { name: "Разделы онбординга" }).getByRole("link", { name: "Структура" }).click();
  await page.waitForTimeout(500);
  must(page.url().endsWith("#org"), `[${w}] chapter link`);

  // Coach
  await page.evaluate(() => window.scrollTo(0, 0));
  if (wide) {
    must((await page.getByRole("complementary", { name: "Coach" }).count()) === 1, `[${w}] Coach sits beside the page`);
    // it can be tucked away into the orb and brought back
    await page.getByRole("complementary", { name: "Coach" }).getByRole("button", { name: "Закрыть" }).click();
    await page.waitForTimeout(300);
    must((await page.getByRole("button", { name: "Coach: открыть чат" }).count()) === 1, `[${w}] Coach hides on click`);
    await page.getByRole("button", { name: "Coach: открыть чат" }).click();
    await page.waitForTimeout(400);
    must((await page.getByRole("button", { name: "Coach: открыть чат" }).count()) === 0 && (await page.getByRole("complementary", { name: /Coach/ }).getByRole("button", { name: "Закрыть" }).count()) === 1, `[${w}] the orb brings Coach back`);
  }
  else {
    await page.getByRole("button", { name: /Спросить Coach/ }).last().click();
    await page.getByRole("dialog").waitFor({ timeout: 5000 });
  }
  await page.getByRole("button", { name: "Оргструктура", exact: true }).last().click();
  await idle();
  must(/Служба приёма/.test(await page.locator("body").innerText()), `[${w}] Coach explains the org chart`);
  await page.getByLabel("Вопрос Coach").fill("а какие награды у отеля?");
  await page.getByLabel("Вопрос Coach").press("Enter");
  await idle();
  must(/World Travel Awards/.test(await page.locator("body").innerText()), `[${w}] follow-up stays on Rixos`);
  await page.screenshot({ path: `${out}/coach-${w}.png` });
  // an answer's link goes to a chapter of this page
  await page.getByRole("link", { name: /Награды/ }).last().click();
  await page.waitForTimeout(600);
  must(page.url().endsWith("#awards"), `[${w}] Coach link scrolls to the chapter`);

  // the full chat also knows Rixos
  await page.goto(BASE + "/guide", { waitUntil: "networkidle" });
  await page.getByRole("heading", { name: /Привет/ }).waitFor({ timeout: 15000 });
  must((await page.getByRole("button", { name: /^Онбординг в Rixos/ }).count()) === 1, `[${w}] Coach welcome has the onboarding tile`);
  await ctx.close();
}

await browser.close();
console.log(`checks: ${checks}`);
console.log("errors:", errors.length ? "\n" + errors.join("\n") : "none");
