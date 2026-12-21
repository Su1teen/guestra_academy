// Practice run of S03–S07 with real clicks; screenshots of each working state and result.
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
const BASE = process.env.BASE ?? "http://localhost:5173";
const W = Number(process.env.W ?? 1440);
const out = `qa-shots/flow-mech-${W}`; mkdirSync(out, { recursive: true });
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
const shot = async (n, full = true) => { const o = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (o > 1) errs.push(`${n}: overflow ${o}px`); await page.screenshot({ path: `${out}/${n}.png`, fullPage: full }); };
const start = async (id) => { await page.goto(`${BASE}/simulation/${id}`); await page.getByRole("button", { name: /^Начать/ }).first().click(); await page.waitForTimeout(200); };
const finish = async (label = /^Завершить и оценить$/) => {
  await page.getByRole("button", { name: label }).first().click();
  await page.getByRole("dialog").getByRole("button", { name: "Завершить и оценить" }).click(); await page.waitForTimeout(300);
};
const score = async () => (await page.locator("main").innerText()).match(/результат\s+([\d,—]+)/i)?.[1];
await page.goto(BASE + "/"); await page.evaluate(() => localStorage.clear());

await start("S03");
for (const t of ["Проверить бронь группы", "Подготовить и сервировать стол", "Проверить меню и стоп-лист", "Назначить ответственного официанта"]) await page.getByRole("button", { name: new RegExp(t) }).click();
await page.getByLabel(/Подтверждаю готовность/).check(); await shot("s03-work");
await finish(); await shot("s03-result"); console.log("S03", await score());

await start("S04");
for (const [z, def, act] of [["Кровать", false], ["Ванная", true, "Устранить"], ["Зона кресла", true, "Устранить"], ["Рабочий стол", false], ["Мини-бар", false], ["Дверь и замок", true, "Эскалировать"]]) {
  await page.getByRole("button", { name: new RegExp("^" + z) }).click();
  await page.getByLabel(def ? "Зарегистрировать дефект" : "Соответствует стандарту").check();
  if (act) await page.getByLabel(new RegExp(act)).check();
}
await page.getByLabel(/Номер не готов/).check(); await shot("s04-work");
await finish(); await shot("s04-result"); console.log("S04", await score());

await start("S05");
const order = async () => (await page.locator("ol li").allInnerTexts()).map((t) => t.split("\n").find((x) => x.length > 3));
const target = ["Идентифицировать бронь", "Проверить условия тарифа и оплату", "Проверить доступность и цену", "Получить согласие гостя", "Изменить бронь в CRM", "Отправить подтверждение"];
for (let i = 0; i < target.length; i++) {
  for (let guard = 0; guard < 6; guard++) {
    const cur = await order(); const pos = cur.findIndex((x) => x?.includes(target[i]));
    if (pos <= i) break;
    await page.getByRole("button", { name: `Выше: ${target[i]}` }).click();
  }
}
await shot("s05-work"); await finish(); await shot("s05-result"); console.log("S05", await score());

await start("S06");
for (const a of ["Предложить гостю лобби", "Передать Housekeeping", "Подтвердить данные брони и передать F&B", "Передать отделу бронирования", "Передать руководителю на согласование", "Проверить готовность 214"]) await page.getByRole("button", { name: new RegExp(a) }).click();
await shot("s06-work"); await finish(/^Завершить смену$/); await shot("s06-result"); console.log("S06", await score());

await start("S07");
for (const o of [/Проверить статус уборки/, /Позвонить в 12:00/, /Записать задачу в журнал/]) { await page.getByLabel(o).check(); await page.getByRole("button", { name: "Принять решение" }).click(); }
await shot("s07-work"); await finish(); await shot("s07-result"); console.log("S07", await score());
console.log("errors:", errs.length ? errs : "none");
await b.close();
