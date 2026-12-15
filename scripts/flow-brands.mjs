// «Бренды» flow (Phase 11): chains → hotels → hotel onboarding; city filter; map points → card → page;
// org chart, vacancies beside the page (wide) or in a sheet (phone), welcome block, media that opens.
// Usage: node scripts/flow-brands.mjs   (dev server on :5173)
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const BASE = process.env.BASE ?? "http://localhost:5173";
const out = "qa-shots/flow-brands";
mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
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
  const main = page.locator("main");

  // chains → hotels of a chain → a hotel
  await page.goto(BASE + "/brands", { waitUntil: "networkidle" });
  await page.getByRole("heading", { name: "Бренды", exact: true }).waitFor({ timeout: 15000 });
  must((await main.getByRole("button", { name: /Accor/ }).count()) >= 1, `[${w}] Accor tile`);
  await main.getByRole("button", { name: /^Marriott International/ }).click();
  const panel = page.locator("#group-panel");
  await panel.getByRole("heading", { name: "Marriott International" }).waitFor();
  for (const h of ["The Ritz-Carlton, Astana", "The St. Regis Astana", "Sheraton Astana Hotel", "Renaissance Atyrau Hotel"])
    must((await panel.getByRole("link", { name: new RegExp(h.replace(/[.]/g, "\\.")) }).count()) === 1, `[${w}] Marriott panel lists ${h}`);
  must(page.url().includes("group=marriott"), `[${w}] chosen chain is in the URL`);
  await page.screenshot({ path: `${out}/chain-${w}.png` });
  await panel.getByRole("link", { name: /The Ritz-Carlton, Astana/ }).click();
  await page.getByRole("heading", { level: 1, name: "The Ritz-Carlton, Astana" }).waitFor({ timeout: 15000 });
  must(page.url().endsWith("/brands/ritz-astana"), `[${w}] hotel page opens`);
  for (const h of ["Оргструктура отеля", "Первые дни", "Отели на карте Казахстана", "Добро пожаловать в The Ritz-Carlton"])
    must((await page.getByRole("heading", { name: h }).count()) >= 1, `[${w}] hotel chapter «${h}»`);
  for (const d of ["General Manager", "Operations Manager", "Sales & Marketing", "F&B", "Housekeeping", "Front Office", "Engineering"])
    must((await main.getByText(d, { exact: true }).filter({ visible: true }).count()) >= 1, `[${w}] org chart shows ${d}`);

  // vacancies: beside the page on wide screens, in a sheet on smaller ones
  if (wide) {
    must(await page.getByRole("heading", { name: "Вакансии", exact: true }).isVisible(), `[${w}] vacancies card beside the page`);
  } else {
    await page.getByRole("button", { name: /^Вакансии · \d/ }).click();
    const sheet = page.getByRole("dialog");
    await sheet.waitFor();
    must((await sheet.getByText("Администратор службы приёма").count()) === 1, `[${w}] vacancies sheet lists roles`);
    await page.keyboard.press("Escape");
  }

  // city filter: hotels of one city under their chains
  await page.goto(BASE + "/brands", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: /^Туркестан/ }).click();
  await page.getByText(/Туркестан: 1 отель/).waitFor();
  must((await main.getByRole("link", { name: /Hampton by Hilton Turkistan/ }).count()) === 1, `[${w}] Turkistan shows its hotel`);
  must((await main.getByRole("link", { name: /Rixos/ }).count()) === 0, `[${w}] other cities hidden`);
  await page.getByRole("button", { name: /^Алматы/ }).click();
  await page.getByText(/Алматы: \d+ отел/).waitFor();
  must((await main.getByRole("link", { name: /InterContinental Almaty/ }).count()) === 1, `[${w}] Almaty lists InterContinental`);
  await page.screenshot({ path: `${out}/city-${w}.png` });

  // map: hover → name, click → card with the logo, click on the card → onboarding
  await page.getByRole("button", { name: /^Все города/ }).click();
  const point = main.getByRole("button", { name: "Rixos Borovoe, Бурабай" });
  await point.scrollIntoViewIfNeeded();
  if (w >= 1024) {
    await point.hover();
    must(await main.getByText("Rixos Borovoe", { exact: true }).isVisible(), `[${w}] hover shows the hotel name`);
  }
  await point.click();
  const card = main.getByRole("link", { name: /Rixos Borovoe.*Онбординг/ });
  await card.waitFor();
  await page.screenshot({ path: `${out}/map-card-${w}.png` });
  await card.click();
  await page.getByRole("heading", { level: 1, name: "Rixos Borovoe" }).waitFor({ timeout: 15000 });
  must(page.url().endsWith("/brands/rixos-borovoe"), `[${w}] map card opens the hotel`);

  // Rixos Astana keeps its chapters and gets the new ones
  await page.goto(BASE + "/onboarding", { waitUntil: "networkidle" });
  await page.getByRole("heading", { name: "Добро пожаловать в Rixos" }).first().waitFor({ timeout: 15000 });
  for (const h of ["Rixos Hotels", "От Антальи до Астаны", "Награды отеля", "Оргструктура отеля", "Отели на карте Казахстана", "Rixos в фотографиях"])
    must((await page.getByRole("heading", { name: h, exact: true }).count()) === 1, `[${w}] Rixos chapter «${h}»`);
  must((await page.getByRole("heading", { name: "Добро пожаловать в Rixos" }).count()) === 2, `[${w}] welcome block at the bottom`);
  await page.locator("#media").scrollIntoViewIfNeeded();
  await page.locator("#media").getByRole("button", { name: /Открыть фото/ }).first().click();
  must(await page.getByRole("dialog").isVisible(), `[${w}] media photo opens full screen`);
  await page.keyboard.press("Escape");
  for (let i = 0; i < 10; i++) {
    await page.mouse.wheel(0, 1600);
    await page.waitForTimeout(120);
  }
  await page.waitForTimeout(600);
  const broken = await page.evaluate(() => [...document.querySelectorAll("main img")].filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.getAttribute("src")));
  must(broken.length === 0, `[${w}] images load: ${broken.join(", ")}`);

  // unknown hotel
  await page.goto(BASE + "/brands/no-such-hotel", { waitUntil: "networkidle" });
  must(await page.getByText("Отель не найден").waitFor({ timeout: 8000 }).then(() => true, () => false), `[${w}] unknown hotel → empty state`);
  await ctx.close();
}

await browser.close();
console.log(`checks: ${checks}`);
console.log("errors:", errors.length ? "\n" + errors.join("\n") : "none");
