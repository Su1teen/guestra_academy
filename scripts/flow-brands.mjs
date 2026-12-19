// «Бренды» flow (Phases 11–12): a chain tile grows in place into its hotels → hotel onboarding; city filter;
// map by region: region → hotel points → card → page, and back to the whole country; org chart;
// vacancies closed beside the page (wide, open on click) or in a sheet; welcome block; media that opens.
// Usage: node scripts/flow-brands.mjs   (dev server on :5173)
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const BASE = process.env.BASE ?? "http://localhost:5173";
const out = "qa-shots/flow-brands";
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
  const main = page.locator("main");

  // chains → hotels of a chain → a hotel
  await page.goto(BASE + "/brands", { waitUntil: "networkidle" });
  await page.getByRole("heading", { name: "Бренды", exact: true }).waitFor({ timeout: 15000 });
  must((await main.getByRole("button", { name: /Accor/ }).count()) >= 1, `[${w}] Accor tile`);
  await main.getByRole("button", { name: /^Marriott International/ }).click();
  const panel = main.getByRole("region", { name: "Marriott International" });
  await panel.waitFor();
  const tileTop = await panel.evaluate((el) => el.getBoundingClientRect().top);
  must(tileTop > 0 && tileTop < 900, `[${w}] the chain grows in place, in view (top ${Math.round(tileTop)})`);
  for (const h of ["The Ritz-Carlton, Astana", "The St. Regis Astana", "Sheraton Astana Hotel", "Renaissance Atyrau Hotel"])
    must((await panel.getByRole("link", { name: new RegExp(h.replace(/[.]/g, "\\.")) }).count()) === 1, `[${w}] Marriott panel lists ${h}`);
  must(page.url().includes("group=marriott"), `[${w}] chosen chain is in the URL`);
  await page.screenshot({ path: `${out}/chain-${w}.png` });
  await panel.getByRole("link", { name: /The Ritz-Carlton, Astana/ }).click();
  await page.getByRole("heading", { level: 1, name: "The Ritz-Carlton, Astana" }).waitFor({ timeout: 15000 });
  must(page.url().endsWith("/brands/ritz-astana"), `[${w}] hotel page opens`);
  for (const h of ["Оргструктура отеля", "Первые дни", "Астана", "Добро пожаловать в The Ritz-Carlton"])
    must((await page.getByRole("heading", { name: h, exact: true }).count()) >= 1, `[${w}] hotel chapter «${h}»`);
  for (const d of ["General Manager", "Operations Manager", "Sales & Marketing", "F&B", "Housekeeping", "Front Office", "Engineering"])
    must((await main.getByText(d, { exact: true }).filter({ visible: true }).count()) >= 1, `[${w}] org chart shows ${d}`);

  // vacancies: beside the page on wide screens, in a sheet on smaller ones
  if (wide) {
    const vac = page.getByRole("button", { name: /^Вакансии · \d/ });
    must((await vac.getAttribute("aria-expanded")) === "false", `[${w}] vacancies start closed`);
    await vac.click();
    await page.waitForTimeout(400);
    must(await page.getByText("Администратор службы приёма").isVisible(), `[${w}] vacancies open beside the page`);
    must(await page.getByRole("complementary", { name: "Вакансии и Coach" }).getByPlaceholder(/Спроси/).isVisible(), `[${w}] Coach stays below the open vacancies`);
  } else {
    await page.getByRole("button", { name: /^Вакансии · \d/ }).click();
    const sheet = page.getByRole("dialog");
    await sheet.waitFor();
    must((await sheet.getByText("Администратор службы приёма").count()) === 1, `[${w}] vacancies sheet lists roles`);
    await page.keyboard.press("Escape");
  }

  // city filter: hotels of one city under their chains
  await page.goto(BASE + "/brands", { waitUntil: "networkidle" });
  await page.getByRole("navigation", { name: "Город" }).getByRole("button", { name: /^Туркестан/ }).click();
  const list = page.locator("#hotels");
  await list.getByRole("link", { name: /Hampton by Hilton Turkistan/ }).waitFor();
  must((await list.getByRole("link", { name: /Hampton by Hilton Turkistan/ }).count()) === 1, `[${w}] Turkistan shows its hotel`);
  must((await list.getByRole("link", { name: /Rixos/ }).count()) === 0, `[${w}] other cities hidden`);
  await page.getByRole("navigation", { name: "Город" }).getByRole("button", { name: /^Алматы/ }).click();
  await list.getByRole("link", { name: /InterContinental Almaty/ }).first().waitFor();
  must(await main.getByText("Алматы · 21 отель").isVisible(), `[${w}] city filter flies the map to its region`);
  await page.screenshot({ path: `${out}/city-${w}.png` });

  // map: whole country → region → hover a point → name, click → card with the logo, click on the card → onboarding
  await page.getByRole("navigation", { name: "Город" }).getByRole("button", { name: /^Все города/ }).click();
  must(await main.getByText("Казахстан · 48 отелей").waitFor({ timeout: 5000 }).then(() => true, () => false), `[${w}] the map shows the whole country`);
  must((await main.getByRole("button", { name: /Rixos Borovoe, Бурабай/ }).count()) === 0, `[${w}] no hotel points before a region is chosen`);
  await main.getByRole("button", { name: /^Бурабай: 1 отель/ }).click();
  await main.getByText("Бурабай · 1 отель").waitFor();
  await main.getByRole("button", { name: "Весь Казахстан" }).click();
  await main.getByText("Казахстан · 48 отелей").waitFor();
  must(true, `[${w}] «Весь Казахстан» flies back`);
  await main.getByRole("button", { name: /^Бурабай: 1 отель/ }).click();
  await page.waitForTimeout(900);
  const point = main.getByRole("button", { name: "Rixos Borovoe, Бурабай" });
  await point.scrollIntoViewIfNeeded();
  if (w >= 1024) {
    await point.hover();
    must(await main.locator(".glass", { hasText: "Rixos Borovoe" }).isVisible(), `[${w}] hover shows the hotel name`);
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
  for (const h of ["Rixos Hotels", "От Антальи до Астаны", "Награды отеля", "Оргструктура отеля", "Астана", "Rixos в фотографиях"])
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
