// Navigator flow (Phase 8): welcome → each topic → interview rehearsal → orientation → history.
// Usage: node scripts/flow-guide.mjs   (dev server on :5173)
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const BASE = process.env.BASE ?? "http://localhost:5173";
const out = "qa-shots/flow-guide";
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
const must = (ok, what) => {
  checks++;
  if (!ok) errors.push("FAIL: " + what);
};

for (const w of [1440, 390]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: w < 768 ? 844 : 900 }, locale: "ru-RU" });
  const page = await ctx.newPage();
  page.on("console", (m) => m.type() === "error" && errors.push(`[${w}] console: ${m.text()}`));
  page.on("pageerror", (e) => errors.push(`[${w}] pageerror: ${e.message}`));
  const idle = async () => { await page.waitForTimeout(800); await page.waitForFunction(() => !document.body.innerText.includes("думает…") && !document.body.innerText.includes("отвечает…"), null, { timeout: 15000 }); };
  const say = async (text) => {
    await page.getByLabel("Сообщение Coach").fill(text);
    await page.getByLabel("Сообщение Coach").press("Enter");
    await page.waitForTimeout(200);
    await idle();
  };

  await page.goto(BASE + "/guide", { waitUntil: "networkidle" });
  await page.getByRole("heading", { name: /Привет/ }).waitFor({ timeout: 15000 });
  must((await page.getByRole("heading", { name: /Привет/ }).count()) === 1, `[${w}] welcome greeting`);
  must((await page.getByRole("img", { name: "Coach" }).count()) >= 1, `[${w}] water orb`);

  // topics
  await page.getByRole("button", { name: /Что прокачать/ }).first().click();
  await idle();
  must(/навык/i.test(await page.locator("main").innerText()), `[${w}] skills answer mentions skills`);
  must((await page.locator('main a[href^="/learning/program/"]').count()) >= 1, `[${w}] skills answer links a course`);
  await page.screenshot({ path: `${out}/skills-${w}.png`, fullPage: false });

  await say("Проверь моё резюме");
  must(/резюме/i.test(await page.locator("main").innerText()), `[${w}] cv answer`);
  await say("Какие вакансии мне подходят лучше всего?");
  must((await page.locator('main a[href^="/talent/vacancy/"]').count()) >= 1, `[${w}] jobs answer links vacancies`);
  await say("Я волнуюсь перед экзаменом");
  must((await page.getByRole("button", { name: "Начать" }).count()) >= 1, `[${w}] calm answer has breathing`);
  await page.screenshot({ path: `${out}/calm-${w}.png`, fullPage: false });

  // interview rehearsal (4 questions)
  await say("Хочу потренировать собеседование");
  must(/Вопрос 1 из 4/.test(await page.locator("main").innerText()), `[${w}] interview starts`);
  await say("Меня зовут Алия, я учусь в колледже и мне нравится работать с людьми и гостями.");
  must(/Вопрос 2 из 4/.test(await page.locator("main").innerText()), `[${w}] interview q2`);
  await say("Выслушаю гостя, извинюсь за неудобство, проверю бронь и предложу решение.");
  must(/Сильно:/.test(await page.locator("main").innerText()), `[${w}] interview feedback`);
  await say("Пропустить");
  await say("Скажу, что уточню у коллеги и вернусь с ответом.");
  must(/четыре вопроса позади/.test(await page.locator("main").innerText()), `[${w}] interview ends`);

  // orientation in a new conversation
  await page.goto(BASE + "/guide", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: /Кем мне работать/ }).first().click();
  await idle();
  for (const a of ["Общаться с людьми", "Быстрый, всё время движение", "Посменно, мне ок", "Опыт и обучение"]) {
    await page.getByRole("button", { name: a }).last().click();
    await page.waitForTimeout(200);
    await idle();
  }
  must(/Похоже, тебе подойдёт/.test(await page.locator("main").innerText()), `[${w}] orientation result`);
  await page.screenshot({ path: `${out}/orient-${w}.png`, fullPage: false });

  // history keeps both conversations
  if (w >= 1024) {
    must((await page.getByRole("complementary", { name: "История разговоров" }).getByRole("link").count()) >= 3, `[${w}] history lists conversations`);
  } else {
    await page.getByRole("button", { name: "История" }).click();
    must((await page.getByRole("dialog").getByRole("link").count()) >= 3, `[${w}] history sheet lists conversations`);
    await page.keyboard.press("Escape");
  }
  // persistence
  await page.reload({ waitUntil: "networkidle" });
  await page.getByText("Coach", { exact: true }).last().waitFor({ timeout: 15000 });
  await page.waitForTimeout(500);
  must(/Похоже, тебе подойдёт/.test(await page.locator("main").innerText()), `[${w}] conversation survives reload`);
  await ctx.close();
}
await browser.close();
console.log(`checks: ${checks}`);
console.log(errors.length ? errors.join("\n") : "errors: none");
