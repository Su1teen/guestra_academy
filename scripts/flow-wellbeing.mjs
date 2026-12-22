// Самочувствие: чек-ин в Coach → отчёт → черновик разговора. BASE=http://localhost:5173 node scripts/flow-wellbeing.mjs
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
const B = process.env.BASE ?? "http://localhost:5173";
const out = "qa-shots/wellbeing"; mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
let checks = 0; const errors = [];
const must = (ok, msg) => { checks++; if (!ok) errors.push(msg); };
for (const width of [1440, 1024, 768, 390, 360]) {
  const c = await browser.newContext({ viewport: { width, height: width < 500 ? 780 : 900 }, reducedMotion: "reduce", locale: "ru-RU", colorScheme: width === 1024 ? "dark" : "light" });
  await c.addInitScript(() => localStorage.setItem("guestra-first-open", "1"));
  const p = await c.newPage();
  p.on("pageerror", (e) => errors.push(`${width}: ${e.message}`));
  p.on("console", (m) => m.type() === "error" && errors.push(`${width}: ${m.text()}`));
  const over = async (tag) => must(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${width}: overflow ${tag}`);
  const see = (l, msg) => l.first().waitFor({ timeout: 8000 }).then(() => must(true, msg), () => must(false, `${width}: ${msg}`));
  const shot = (n, full) => p.screenshot({ path: `${out}/${n}-${width}.png`, fullPage: full });

  await p.goto(B + "/wellbeing", { waitUntil: "networkidle" });
  await see(p.getByText("Нет данных — отчёт появится после первой отметки."), "empty report");
  await p.goto(B + "/guide", { waitUntil: "networkidle" });
  await see(p.getByRole("heading", { name: "Как прошла неделя?" }), "card in Coach");
  await shot("coach");
  await over("coach");
  // keyboard: emoji opens the sheet with the mood preselected
  await p.getByRole("button", { name: "Так себе", exact: true }).focus();
  await p.keyboard.press("Enter");
  const d = p.getByRole("dialog");
  await see(d.getByRole("button", { name: "Сохранить" }), "sheet opens");
  must((await d.getByRole("button", { name: "Так себе" }).getAttribute("aria-pressed")) === "true", `${width}: mood preselected`);
  await d.getByRole("group", { name: "Отношения с коллегами" }).getByRole("button", { name: "4" }).click();
  await d.getByRole("button", { name: "Коллеги", exact: true }).click();
  await d.getByRole("button", { name: "Непонятно, что делать" }).click();
  await d.getByLabel(/Своими словами/).fill("Очень длинный комментарий о том, как прошла первая неделя адаптации на ресепшне, ".repeat(5).slice(0, 500));
  await shot("sheet");
  await d.getByRole("button", { name: "Сохранить" }).click();
  await see(d.getByText("Спасибо, что сказал(а) честно"), "thanks");
  await see(d.getByText(/Попроси показать задачу/), "tip");
  await d.getByRole("button", { name: "Закрыть" }).click();
  await see(p.getByRole("heading", { name: /Неделя отмечена/ }), "week marked");
  // report survives reload
  await p.goto(B + "/wellbeing", { waitUntil: "networkidle" });
  await see(p.getByText("4 из 5"), "team score");
  await see(p.getByText("нет данных", { exact: true }), "no satisfaction data");
  must((await p.getByLabel("Черновик разговора").inputValue()).includes("по стандарту"), `${width}: talk draft`);
  await shot("report", true);
  await over("report");
  // second hard mark (an event) → help numbers
  await p.getByRole("button", { name: "Изменить или добавить событие" }).click();
  await d.getByRole("button", { name: "Сложный гость" }).click();
  await d.getByRole("button", { name: "Тяжело", exact: true }).click();
  await d.getByRole("button", { name: "Сохранить" }).click();
  await see(d.getByRole("link", { name: "150" }), "help after two hard marks");
  await d.getByRole("button", { name: "Закрыть" }).click();
  must((await p.getByRole("button", { name: /Удалить запись/ }).count()) === 2, `${width}: two records`);
  // crisis words in chat
  await p.goto(B + "/guide?ask=" + encodeURIComponent("Я не хочу жить"), { waitUntil: "networkidle" });
  await see(p.getByText(/Позвони прямо сейчас/), "crisis reply");
  await c.close();
}
await browser.close();
console.log(`${checks} checks, ${errors.length} errors`);
errors.forEach((e) => console.log(e));
process.exit(errors.length ? 1 : 0);
