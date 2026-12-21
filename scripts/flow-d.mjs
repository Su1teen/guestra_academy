// Scenario D (PRD §13): methodologist creates a draft → preview → publish → learner finds it → archive.
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
const BASE = process.env.BASE ?? "http://localhost:5173";
const W = Number(process.env.W ?? 1440);
const out = `qa-shots/flow-d-${W}`; mkdirSync(out, { recursive: true });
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
const text = () => page.locator("main").innerText();
const role = async (r) => { await page.goto(BASE + "/settings"); await page.getByRole("radio", { name: r }).click(); };
const TITLE = "Ранний выезд: как закрыть счёт без спешки";

await page.goto(BASE + "/"); await page.evaluate(() => localStorage.clear());
await role(/Методист/); await page.goto(BASE + "/"); await page.waitForTimeout(300);
console.log("creator home:", page.url().endsWith("/business/content")); await shot("studio");
await page.getByRole("link", { name: "Новый материал" }).first().click(); await page.waitForTimeout(200);
await page.getByRole("button", { name: "Сохранить черновик" }).click();
console.log("validation errors:", await page.locator('[id$="-err"]').count()); await shot("editor-errors");
await page.getByLabel("Название").fill(TITLE);
await page.getByLabel("Краткое описание").fill("Порядок действий администратора, когда гость уезжает раньше срока: проверка счёта, мини-бара и возврата по тарифу.");
await page.getByLabel("Раздел").selectOption("Front Office");
await page.getByLabel("Операции бронирования").check(); await page.getByLabel("Соблюдение тарифов и полномочий").check();
await page.getByLabel("Текст статьи").fill("Ранний выезд — частая ситуация на стойке. Гость торопится, и важно не пропустить проверку счёта.\n\nСначала уточните причину и новую дату выезда, затем проверьте условия тарифа: возврат за неиспользованные ночи возможен только по правилам тарифа и после согласования.\n\nЗафиксируйте договорённость в системе и выдайте гостю итоговый счёт.");
await page.getByLabel("Блок шагов · заголовок").fill("Порядок при раннем выезде");
await page.getByLabel("Шаги · по одному в строке").fill("Уточнить причину и новую дату\nПроверить условия тарифа\nЗапросить проверку мини-бара\nСогласовать возврат с руководителем\nВыдать итоговый счёт");
await page.getByRole("tab", { name: "Предпросмотр" }).click(); await page.waitForTimeout(200); await shot("preview");
console.log("preview:", (await text()).includes("Порядок при раннем выезде"));
await page.getByRole("tab", { name: "Редактор" }).click();
await page.getByRole("button", { name: "Сохранить черновик" }).click(); await page.waitForTimeout(200);
console.log("saved:", await page.getByRole("status").first().innerText(), "|", page.url());
const id = page.url().split("/").pop();
// draft is hidden from learners
await role(/Сотрудник/); await page.goto(BASE + "/learning/lesson/" + id); console.log("learner sees draft:", !(await text()).includes("ещё не опубликован"));
await role(/Методист/); await page.goto(BASE + "/business/content/" + id);
await page.getByRole("button", { name: "Опубликовать" }).click(); await page.getByRole("dialog").getByRole("button", { name: "Опубликовать" }).click(); await page.waitForTimeout(200);
console.log("published:", await page.getByRole("status").first().innerText()); await shot("published");
// learner finds it by title in the catalog
await role(/Сотрудник/); await page.goto(BASE + "/learning");
await page.getByRole("searchbox").first().fill("Ранний выезд"); await page.waitForTimeout(300); await shot("catalog-found");
console.log("catalog finds:", (await text()).includes(TITLE));
await page.getByRole("link", { name: new RegExp(TITLE) }).first().click(); await page.waitForTimeout(300);
await page.getByRole("button", { name: "Завершить чтение" }).click(); await page.waitForTimeout(200); await shot("lesson");
// archive keeps learner history
await role(/Методист/); await page.goto(BASE + "/business/content/" + id);
await page.getByRole("button", { name: "В архив" }).click(); await page.getByRole("dialog").getByRole("button", { name: "В архив" }).click(); await page.waitForTimeout(200);
await role(/Сотрудник/); await page.goto(BASE + "/learning"); await page.getByRole("searchbox").first().fill("Ранний выезд"); await page.waitForTimeout(300);
console.log("archived hidden:", !(await text()).includes(TITLE));
await page.goto(BASE + "/learning/lesson/" + id); console.log("archived page:", (await text()).match(/Материал в архиве[^\n]*\n[^\n]*/)?.[0]?.replace("\n", " | "));
const kept = await page.evaluate((i) => JSON.parse(localStorage.getItem("guestra-academy-demo")).state.progress.p01[i]?.status, id);
console.log("progress kept:", kept);
console.log("errors:", errs.length ? errs : "none");
await b.close();
