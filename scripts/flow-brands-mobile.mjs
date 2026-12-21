// «Бренды» и онбординг отеля на телефоне как на настоящем устройстве (касания, iPhone 13) при 390 и 360 px:
// фото-города → сеть → список отелей → карта города → точка → карточка → онбординг → вакансии. Проверяет консоль и горизонтальное переполнение.
// Usage: node scripts/flow-brands-mobile.mjs   (dev server on :5173; снимки в qa-shots/p13)
import { chromium, devices } from "playwright";
import { mkdirSync } from "node:fs";
const B = "http://localhost:5173"; const out = "qa-shots/p13"; mkdirSync(out, { recursive: true });
const br = await chromium.launch();
// The first open of «/» shows the entry; these checks start from an existing device.
{
  const nc = br.newContext.bind(br);
  br.newContext = async (o) => {
    const c = await nc(o);
    await c.addInitScript(() => localStorage.setItem("guestra-first-open", "1"));
    return c;
  };
  br.newPage = async (o) => (await br.newContext(o)).newPage();
}
const errs = []; const bad = [];
for (const [name, vp] of [["390", { width: 390, height: 844 }], ["360", { width: 360, height: 740 }]]) {
  const ctx = await br.newContext({ ...devices["iPhone 13"], viewport: vp, locale: "ru-RU" });
  const p = await ctx.newPage();
  p.on("console", (m) => m.type() === "error" && errs.push(m.text())); p.on("pageerror", (e) => errs.push(e.message));
  const shot = (n) => p.screenshot({ path: `${out}/${n}-${name}.png` });
  const over = async (tag) => { const o = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth); if (o > 0) bad.push(`${name} ${tag} overflow ${o}`); };
  await p.goto(B + "/brands", { waitUntil: "networkidle" }); await p.getByRole("heading", { name: "Бренды" }).waitFor(); await p.waitForTimeout(500);
  await shot("01-brands"); await over("brands");
  await p.getByRole("button", { name: /^Accor/ }).tap(); await p.waitForTimeout(900); await shot("02-chain"); await over("chain");
  await p.getByRole("navigation", { name: "Город" }).getByRole("button", { name: /^Астана/ }).tap(); await p.waitForTimeout(700); await shot("03-astana-rail"); await over("rail");
  await p.locator("#map-h").scrollIntoViewIfNeeded(); await p.evaluate(() => window.scrollBy(0, -20)); await p.waitForTimeout(1200); await shot("04-astana-map"); await over("map");
  const pt = p.getByRole("button", { name: /^Rixos President Astana/ }).first(); await pt.tap(); await p.waitForTimeout(400); await shot("05-card");
  await p.getByRole("link", { name: /Rixos President Astana.*Онбординг/ }).tap(); await p.locator("h1").first().waitFor(); await p.waitForTimeout(800); await shot("06-hotel"); await over("hotel");
  await p.locator("#map").scrollIntoViewIfNeeded(); await p.waitForTimeout(1200); await shot("07-hotel-map"); await over("hotel map");
  await p.getByRole("button", { name: /^Вакансии/ }).first().tap(); await p.waitForTimeout(600); await shot("08-vac");
  await ctx.close();
}
console.log("errors:", errs.length ? errs : "none"); console.log("overflow:", bad.length ? bad : "none");
await br.close();
