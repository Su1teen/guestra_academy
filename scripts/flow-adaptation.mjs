// Адаптация: ответы гостю своими словами → разбор → повторение → вопросы → руководитель отвечает → Coach.
// BASE=http://localhost:5173 node scripts/flow-adaptation.mjs
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
const B = process.env.BASE ?? "http://localhost:5173";
const out = "qa-shots/adaptation";
mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
let checks = 0;
const errors = [];
for (const width of (process.env.WIDTHS ?? "1440,1024,768,390,360").split(",").map(Number)) {
  const c = await browser.newContext({ viewport: { width, height: width < 500 ? 780 : 900 }, reducedMotion: "reduce", locale: "ru-RU", colorScheme: width === 1024 ? "dark" : "light" });
  await c.addInitScript(() => localStorage.setItem("guestra-first-open", "1"));
  const p = await c.newPage();
  p.on("pageerror", (e) => errors.push(`${width}: ${e.message}`));
  p.on("console", (m) => m.type() === "error" && errors.push(`${width}: ${m.text()}`));
  const see = (l, msg) => l.first().waitFor({ timeout: 8000 }).then(() => checks++, () => errors.push(`${width}: нет — ${msg}`));
  const shot = async (n, full = true) => {
    await p.screenshot({ path: `${out}/${n}-${width}.png`, fullPage: full });
    if (!(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1))) errors.push(`${width}: переполнение ${n}`);
  };
  const say = async (text, label = "Твой ответ гостю") => {
    await p.getByLabel(label, { exact: true }).fill(text);
    await p.keyboard.press("Enter");
  };
  const role = (r) => p.evaluate((r) => {
    const k = "guestra-academy-demo";
    const v = JSON.parse(localStorage.getItem(k));
    v.state.role = r;
    localStorage.setItem(k, JSON.stringify(v));
  }, r);

  await p.goto(B + "/adaptation", { waitUntil: "networkidle" });
  await see(p.getByRole("heading", { name: "Адаптация", level: 1 }), "план");
  await shot("plan-start");

  // неполный ответ, обещание денег, затем верный ответ
  await p.goto(B + "/adaptation/money", { waitUntil: "networkidle" });
  await shot("drill-start", false);
  await say("Извините, мне очень жаль.");
  await see(p.getByText(/Ещё 2:/), "подсказка без ответа");
  await say("Не переживайте, сделаю вам скидку прямо сейчас");
  await see(p.getByText(/согласует дежурный менеджер/), "ловушка со скидкой");
  await see(p.getByText(/Как в стандарте/), "пункты после двух попыток");
  await shot("drill-feedback");
  await say("Сейчас проверю бронь и предложу другой номер с видом на озеро");
  await see(p.getByText(/Но за испорченный день/), "гость идёт дальше");
  await say("Согласую компенсацию с менеджером, запишу в карточку брони и отвечу через 30 минут");
  await see(p.getByRole("heading", { name: /Кое-что вернётся/ }), "итог со слабыми местами");
  await shot("drill-done");
  await p.getByRole("button", { name: "Повторить сейчас" }).click();
  await say("Проверю бронь в системе и предложу переселить в другой номер");
  await see(p.getByRole("heading", { name: "Закреплено" }), "повторение закрыто");

  // вопрос: сначала стандарт, потом руководитель
  await p.goto(B + "/adaptation", { waitUntil: "networkidle" });
  await p.getByLabel("Твой вопрос", { exact: true }).fill("Где получить форму и пропуск перед первой сменой?");
  await p.keyboard.press("Enter");
  await see(p.getByText("В стандартах ответа нет. Это вопрос к руководителю."), "честное «нет ответа»");
  await p.getByRole("button", { name: "Спросить руководителя" }).click();
  await p.getByLabel("Что было самым трудным или непонятным сегодня?", { exact: true }).fill("Не понял, кому звонить, если гость приехал рано и номер не готов.");
  await p.keyboard.press("Enter");
  await see(p.getByText("Отправлено наставнику."), "разбор ушёл");
  await shot("plan-waiting");

  // руководитель отвечает и отмечает смену
  await role("manager");
  await p.goto(B + "/business/people/p01", { waitUntil: "networkidle" });
  await see(p.getByText("Вопрос новичка"), "вопрос у руководителя");
  await p.getByLabel(/Ответ на вопрос/).fill("Форму выдаст HR в 8:30, пропуск там же.");
  await p.keyboard.press("Enter");
  await p.getByLabel(/Ответ на разбор/).fill("Звоните старшей смене. Завтра разберём вместе.");
  await p.keyboard.press("Enter");
  await p.getByRole("button", { name: "Отметить смену" }).click();
  await p.getByLabel("Что вы увидели на смене").fill("Спокойно встречает гостей, подтянуть передачу смены.");
  await p.keyboard.press("Enter");
  await see(p.getByText(/Отмечено: Спокойно/), "смена отмечена");
  await shot("manager");

  await role("learner");
  await p.goto(B + "/adaptation", { waitUntil: "networkidle" });
  await see(p.getByText(/Форму выдаст HR/), "ответ дошёл");
  await see(p.getByText(/подтянуть передачу смены/), "отметка наставника видна");
  await shot("plan-answered");

  // Coach: стандарт, план и неизвестный вопрос
  for (const [q, expect, name] of [
    ["Гость просит ранний заезд, что делать?", /FO-08 v1\.0/, "coach-early"],
    ["Что мне делать по адаптации?", /Сделано \d+ из \d+/, "coach-plan"],
    ["Можно ли гостю поставить палатку в номере?", /придумывать не буду/, "coach-unknown"],
  ]) {
    await p.goto(B + "/guide?ask=" + encodeURIComponent(q), { waitUntil: "networkidle" });
    await see(p.getByText(expect), name);
    await shot(name, false);
  }
  await p.goto(B + "/", { waitUntil: "networkidle" });
  await see(p.getByRole("link", { name: /Адаптация · \d+ из \d+/ }), "строка на главной");
  await shot("home", false);
  await c.close();
}
await browser.close();
console.log(`${checks} проверок, ${errors.length} ошибок`);
errors.forEach((e) => console.log(" -", e));
process.exit(errors.length ? 1 : 0);
