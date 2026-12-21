// Flow B (PRD §36 scenario B): L05 → S02 → dialogue → CRM transfer → note → result. Real clicks.
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
const BASE = process.env.BASE ?? "http://localhost:5173";
const W = Number(process.env.W ?? 1440);
const out = `qa-shots/flow-b-${W}`; mkdirSync(out, { recursive: true });
const b = await chromium.launch();
// The first open of «/» shows the entry; these checks start from an existing device.
{
  const nc = b.newContext.bind(b);
  b.newContext = async (o) => {
    const c = await nc(o);
    await c.addInitScript(() => localStorage.setItem("guestra-first-open", "1"));
    return c;
  };
  b.newPage = async (o) => (await b.newContext(o)).newPage();
}
const page = await (await b.newContext({ viewport: { width: W, height: W < 768 ? 844 : 900 }, locale: "ru-RU" })).newPage();
const errs = []; page.on("console", (m) => m.type() === "error" && errs.push(m.text())); page.on("pageerror", (e) => errs.push(e.message));
const shot = (n, full = false) => page.screenshot({ path: `${out}/${n}.png`, fullPage: full });
const say = async (text) => {
  const box = page.getByPlaceholder("Напишите ответ гостю своими словами…");
  await box.fill(text); await box.press("Enter"); await page.waitForTimeout(900);
};
await page.goto(BASE + "/"); await page.evaluate(() => localStorage.clear());
await page.goto(BASE + "/simulation/S02"); await shot("1-briefing", true);
await page.getByRole("button", { name: /^Начать/ }).first().click(); await page.waitForTimeout(300);
for (const l of [
  "Добрый день! Конечно, проверю условия и доступность. Подскажите номер бронирования.",
  "Спасибо, сейчас проверю бронь.",
  "На 21–23 декабря есть номер, стоимость выше на 20 000 ₸. Можно сохранить прежнюю цену при заезде 22 декабря. Какой вариант подходит?",
]) await say(l);
await shot("2-dialog-consent");
await page.getByRole("tab", { name: /Учебная CRM/ }).click(); await page.waitForTimeout(200);
await page.getByRole("button", { name: "Сохранить перенос" }).click(); await shot("3-crm-error");
await page.getByLabel(/21–23 декабря/).check(); await shot("4-crm-quote");
await page.getByLabel(/Гость подтвердил/).check();
await page.getByRole("button", { name: "Сохранить перенос" }).click(); await page.waitForTimeout(200); await shot("5-crm-saved");
await page.getByRole("tab", { name: /^Заметка/ }).click();
await page.getByLabel("Заметка к брони").fill("Перенос на 21–23, доплата 20 000 ₸; подтверждение отправляю гостю сегодня");
await page.getByRole("button", { name: "Добавить заметку" }).click(); await page.waitForTimeout(150);
await page.getByRole("tab", { name: /Возврат/ }).last().click(); await shot("6-refund-locked");
await page.getByRole("tab", { name: /Диалог/ }).click();
await say("Готово, бронь обновлена на 21–23 декабря, новое подтверждение отправлю в течение 15 минут.");
await page.getByRole("button", { name: /^Завершить/ }).last().click();
await page.getByRole("button", { name: "Завершить и оценить" }).click(); await page.waitForTimeout(500);
await shot("7-result", true);
console.log((await page.locator("main").innerText()).slice(0, 900));
console.log("errors:", errs.length ? errs : "none");
await b.close();
