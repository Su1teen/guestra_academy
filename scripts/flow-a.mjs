// Flow A (PRD §36): Home → L07 → S01 practice → E03 exam → Skills Passport. Real clicks, real typing.
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
const BASE = process.env.BASE ?? "http://localhost:5173";
const W = Number(process.env.W ?? 1440);
const out = `qa-shots/flow-a-${W}`; mkdirSync(out, { recursive: true });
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
const shot = (n) => page.screenshot({ path: `${out}/${n}.png`, fullPage: false });
const say = async (text) => {
  const box = page.getByPlaceholder("Напишите ответ гостю своими словами…");
  await box.fill(text); await box.press("Enter");
  await page.waitForTimeout(900);
};
const lines = [
  "Здравствуйте, Ольга! Понимаю, как это неприятно, извините за неудобство. Подскажите, пожалуйста, номер бронирования?",
  "Спасибо. Сейчас проверю бронирование BK-104.",
  "Вижу, вид на озеро оплачен. Могу предложить переезд в номер 418 с видом на озеро, он будет готов в 14:00. Вам удобно?",
  "Компенсацию согласует дежурный менеджер — передам ему ваш запрос, он свяжется с вами до 15:00.",
  "Отлично, переезд в 14:00, я зафиксирую в системе и сообщу, если что-то изменится.",
];
await page.goto(BASE + "/"); await page.evaluate(() => localStorage.clear()); await page.goto(BASE + "/");
await page.getByRole("link", { name: "Продолжить" }).first().click();
await page.getByRole("button", { name: "Завершить чтение" }).click(); await page.waitForTimeout(300); await shot("1-lesson-done");
await page.goto(BASE + "/simulation/S01");
await page.getByRole("button", { name: /^Начать/ }).first().click(); await page.waitForTimeout(400);
for (const l of lines) await say(l);
await shot("2-dialog");
const transcript = await page.locator('section[aria-label="Учебный диалог"] li').allInnerTexts();
console.log("--- practice transcript\n" + transcript.join("\n|\n"));
await page.getByRole("button", { name: /Завершить/ }).last().click();
await page.getByRole("button", { name: "Завершить и оценить" }).click(); await page.waitForTimeout(500);
await shot("3-result"); await page.screenshot({ path: `${out}/3-result-full.png`, fullPage: true });
console.log("--- result:", (await page.locator("main").innerText()).slice(0, 700));
await page.goto(BASE + "/assessment/E03");
await page.getByRole("button", { name: "Начать попытку" }).click(); await page.waitForTimeout(300);
for (const ans of ["Выслушать, уточнить", "Эскалировать уполномоченному", "После проверки выполнения", "Нет: данные других гостей"]) {
  await page.getByLabel(new RegExp(ans)).check(); await page.getByRole("button", { name: /Далее|К обзору/ }).click();
}
await shot("4-exam-sim-intro");
await page.getByRole("button", { name: "Начать практическую часть" }).click(); await page.waitForTimeout(400);
for (const l of lines) await say(l);
await shot("5-exam-dialog");
await page.getByRole("button", { name: "Завершить экзаменационный диалог" }).last().click();
await page.getByRole("button", { name: "Завершить и оценить" }).click(); await page.waitForTimeout(400);
await shot("6-exam-sim-done");
await page.getByRole("button", { name: /Далее|К обзору/ }).click(); await shot("7-review");
await page.getByRole("button", { name: "Отправить попытку" }).click();
await page.getByRole("button", { name: "Отправить", exact: true }).click(); await page.waitForTimeout(400);
await shot("8-exam-result"); await page.screenshot({ path: `${out}/8-exam-result-full.png`, fullPage: true });
console.log("--- exam:", (await page.locator("main").innerText()).slice(0, 600));
await page.goto(BASE + "/skills"); await page.waitForTimeout(300); await page.screenshot({ path: `${out}/9-passport.png`, fullPage: true });
console.log("--- passport:", (await page.locator("main").innerText()).slice(0, 500));
await page.goto(BASE + "/"); await page.screenshot({ path: `${out}/10-home-after.png`, fullPage: true });
console.log("errors:", errs.length ? errs : "none");
await b.close();
