// Scenario C (PRD §13): manager → Business → person → assign → learner sees it → review queue.
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
const BASE = process.env.BASE ?? "http://localhost:5173";
const W = Number(process.env.W ?? 1440);
const out = `qa-shots/flow-c-${W}`; mkdirSync(out, { recursive: true });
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

await page.goto(BASE + "/"); await page.evaluate(() => localStorage.clear()); await page.goto(BASE + "/settings");
await page.getByRole("radio", { name: /Руководитель/ }).click();
await page.goto(BASE + "/"); await page.waitForTimeout(300); await shot("home");
console.log("home:", (await text()).match(/\d+ вопрос\S* требу\S+ решения/)?.[0]);

await page.goto(BASE + "/business"); await shot("business");
await page.getByLabel("Подразделение").selectOption("fo"); await page.waitForTimeout(150);
console.log("fo rows:", (await text()).match(/Показано \d+ из \d+/)?.[0]);
await page.getByRole("link", { name: /Нурлан А\./ }).click(); await page.waitForTimeout(200); await shot("person");
await page.getByRole("button", { name: "Назначить обучение" }).first().click();
await page.getByRole("dialog").getByRole("combobox").first().selectOption("P-OPS");
await page.getByRole("dialog").getByRole("button", { name: /^Назначить/ }).click(); await page.waitForTimeout(200);
console.log("notice:", await page.getByRole("status").first().innerText());
// duplicate is blocked
await page.getByRole("button", { name: "Назначить обучение" }).first().click();
await page.getByRole("dialog").getByRole("combobox").first().selectOption("P-OPS");
console.log("dup:", await page.getByRole("dialog").getByRole("status").innerText(), "| disabled:", await page.getByRole("dialog").getByRole("button", { name: /^Назначить/ }).isDisabled());
await page.keyboard.press("Escape");

// group assignment shows impact
await page.goto(BASE + "/business"); await page.getByRole("button", { name: "Назначить группе" }).click();
const d = page.getByRole("dialog"); await d.getByRole("combobox").first().selectOption("P-GX"); await d.getByLabel("Объект").selectOption("lake"); await d.getByLabel("Подразделение").selectOption("fo");
console.log("group:", await d.getByRole("status").innerText()); await shot("assign-group", false); await page.keyboard.press("Escape");

// review queue: validation, then accept
await page.goto(BASE + "/business/review"); await shot("review");
await page.getByRole("button", { name: "Принять", exact: true }).click();
console.log("validation:", await page.getByRole("alert").innerText());
await page.getByLabel("Комментарий для сотрудника").fill("Хорошее начало, но нужно довести разговор до решения и договориться о времени.");
await page.getByRole("button", { name: "Принять", exact: true }).click();
console.log("validation 2:", await page.getByRole("alert").innerText());
const groups = page.locator("fieldset:has(legend:text('Оценка наставника'))");
const n = await groups.count();
for (let i = 0; i < n; i++) await groups.nth(i).locator("label").nth(3).click();
console.log("criteria rated:", n, "| preview:", (await text()).match(/Итог при принятии:[^\n]+/)?.[0]);
await shot("review-levels");
await page.getByRole("button", { name: "Принять", exact: true }).click(); await page.getByRole("dialog").getByRole("button", { name: "Принять" }).click(); await page.waitForTimeout(200);
await shot("review-done"); console.log("after:", (await text()).match(/Оценка принята[^\n]*/)?.[0], "| queue empty:", (await text()).includes("Очередь пуста"));

// Intelligence: filter, heatmap drill-down → assign, empty selection
await page.goto(BASE + "/intelligence"); await page.waitForTimeout(300); await shot("intel");
const kpi = async () => (await text()).match(/Обучение завершено\s+(\S+)/)?.[1] + " / " + (await text()).match(/(\d+ из \d+ обязательных назначений|нет назначений)/)?.[1];
console.log("all:", await kpi());
await page.getByLabel("Объект").selectOption("lake"); await page.waitForTimeout(200); console.log("lake:", await kpi());
await page.getByRole("button", { name: /^Reservations, Точность в CRM/ }).click(); await page.waitForTimeout(250);
await shot("intel-drawer", false);
const assignBtn = page.getByRole("dialog").getByRole("button", { name: /^Назначить «/ });
if (await assignBtn.count()) { await assignBtn.click(); await page.getByRole("dialog").getByRole("button", { name: /^Назначить/ }).click(); await page.waitForTimeout(200); console.log("drill assign:", await page.getByRole("status").first().innerText()); }
else { console.log("drill:", (await page.getByRole("dialog").innerText()).split(/\n/).slice(0,4).join(" / ")); await page.keyboard.press("Escape"); }
await page.getByLabel("Роль", { exact: true }).selectOption("rp-hk"); await page.getByLabel("Подразделение").selectOption("fo"); await page.waitForTimeout(200);
console.log("empty:", (await text()).includes("В выбранной области нет сотрудников"));
await page.getByRole("button", { name: "Сбросить фильтры" }).click(); await page.waitForTimeout(300);
const recBtn = page.getByRole("button", { name: "Назначить", exact: true }).first();
console.log("rec buttons:", await recBtn.count());
if (await recBtn.count()) { await recBtn.click(); console.log("rec dialog:", await page.getByRole("dialog").getByRole("status").innerText()); await page.keyboard.press("Escape"); }
await page.goto(BASE + "/intelligence?period=30"); await page.waitForTimeout(400); console.log("30d:", await kpi());

// learner sees nothing of the manager pages, own home unchanged
await page.goto(BASE + "/settings"); await page.getByRole("radio", { name: /Сотрудник/ }).click();
await page.goto(BASE + "/business"); await page.waitForTimeout(400); console.log("learner gate:", (await text()).includes("раздел для роли"));
await shot("learner-gate", false);
await page.goto(BASE + "/intelligence"); await page.waitForTimeout(300); await shot("learner-intel"); console.log("learner intel:", (await text()).includes("Моя динамика"));
console.log("errors:", errs.length ? errs : "none");
await b.close();
