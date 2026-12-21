// Биржа с двух сторон: человек откликается → руководитель читает резюме и портрет, зовёт на интервью →
// человек выбирает время → предложение → согласие → приём. Плюс отказ с текстом, база, редактор, анонимность.
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
const BASE = process.env.BASE || "http://localhost:5173";
const b = await chromium.launch();
const fails = [];
let n = 0;
async function run(W, part) {
  const out = `qa-shots/exchange-${W}`; mkdirSync(out, { recursive: true });
  const ctx = await b.newContext({ viewport: { width: W, height: W < 768 ? 844 : 900 }, locale: "ru-RU" });
  await ctx.addInitScript(() => localStorage.setItem("guestra-first-open", "1"));
  const page = await ctx.newPage();
  page.setDefaultTimeout(9000);
  const bad = (m) => { fails.push(`${W}: ${m}`); console.log("FAIL", W, m); };
  const must = (c, m) => { n++; if (!c) bad(m); };
  page.on("console", (m) => m.type() === "error" && bad("console " + m.text().slice(0, 160)));
  page.on("pageerror", (e) => bad("page " + e.message));
  const text = () => page.locator("main").innerText();
  const has = async (t, m) => { n++; try { await page.locator("main").getByText(t).first().waitFor({ timeout: 6000 }); } catch { bad(m ?? `нет: ${t}`); } };
  const go = async (p) => { await page.goto(BASE + p); await page.locator("main h1, main h2").first().waitFor(); };
  const shot = async (name) => { const o = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (o > 1) bad(`${name}: overflow ${o}px`); await page.screenshot({ path: `${out}/${name}.png`, fullPage: name !== "02-all", timeout: 25000 }); };
  const role = async (r) => { await go("/settings"); await page.getByRole("radio", { name: r }).click(); };
  const dlg = () => page.getByRole("dialog");
  const btn = (name) => page.locator("main").getByRole("button", { name, exact: true }).first();

  if (part === "sides") {
  // Соискатель: полное описание и отклик внутри сети под своим именем
  await go("/talent/vacancy/mk-n16"); await has("Что предстоит делать"); await has("Похожие вакансии"); await shot("01-vacancy");
  must((await text()).includes("В похожих вакансиях на бирже обычно"), "сравнение оплаты");
  await go("/talent?tab=all"); await shot("02-all");
  await go("/talent?tab=inside");
  await page.getByRole("listitem").filter({ hasText: "Старший администратор Front Office" }).getByRole("button", { name: "Откликнуться" }).first().click();
  await has("Отклик отправлен"); await shot("03-inside");

  await role(/Руководитель/);
  // Сотрудник → интервью
  await go("/talent?vacancy=vac-04"); await go("/talent/candidate/cand-learner?vacancy=vac-04"); await has("Алия Муратова");
  await btn("Позвать на интервью").click(); await shot("11-interview"); await dlg().getByRole("button", { name: "Отправить приглашение" }).click();
  await dlg().getByText("Взаимный интерес").waitFor(); await page.keyboard.press("Escape"); await has("Ждём, какое время выберет кандидат");
  await role(/Сотрудник/); await go("/talent?tab=inside"); await has("Выбери время интервью"); await shot("12-slot");
  await page.getByRole("group", { name: "Время интервью" }).getByRole("button").nth(1).click(); await has("Интервью назначено");

  // Предложение и приём
  await role(/Руководитель/); await go("/talent/candidate/cand-learner?vacancy=vac-04"); await btn("Сделать предложение").click();
  await dlg().getByLabel(/Оплата в месяц/).fill("400000"); must((await dlg().innerText()).includes("Ниже, чем в вакансии"), "предупреждение об оплате");
  await dlg().getByLabel(/Оплата в месяц/).fill("500000"); await shot("13-offer"); await dlg().getByRole("button", { name: "Отправить предложение" }).click(); await has("ждём ответа");
  await role(/Сотрудник/); await go("/talent?tab=inside"); await has("Пришло предложение о работе"); await shot("14-offer-seeker");
  await role(/Руководитель/); await go("/talent/candidate/cand-learner?vacancy=vac-04"); must(!(await text()).includes("Отметить согласие"), "за сотрудника не отвечают"); await role(/Сотрудник/); await go("/talent?tab=inside");
  await btn("Согласиться").click(); await has("Согласие отправлено");
  await role(/Руководитель/); await go("/"); await has("Предложение принято, оформите приём"); await go("/talent"); await shot("15-accepted");
  await go("/talent/candidate/cand-learner?vacancy=vac-04"); await btn("Оформить приём").click(); await dlg().getByRole("button", { name: "Принять на работу" }).click(); await page.waitForURL(/business\/people/);

  // Соискатель видит чужую вакансию с откликом и чат
  await role(/Сотрудник/); await go("/talent?tab=activity"); await shot("20-activity");
  } else {
  // Руководитель: обзор, досье, отказ, редактор
  await role(/Руководитель/);
  await go("/talent"); await has(/новых откликов|новых отклика/); await shot("04-overview");
  must(!(await text()).includes("Меруерт"), "обзор не раскрывает анонимных");
  await go("/talent?view=people"); await shot("05-people");
  await page.getByPlaceholder("Навык, язык, программа или роль").fill("Opera"); await has("Тимур Бекмухамбетов");
  await page.getByPlaceholder("Навык, язык, программа или роль").fill("абракадабра"); await has("Никого не нашлось");
  await go("/talent?vacancy=vac-01"); await shot("06-desk");
  await go("/talent/candidate/cand-08?vacancy=vac-01"); await has("Аружан Токтарова"); await has("Молодёжный форум"); await shot("07-dossier");
  await page.getByRole("tab", { name: "Портрет" }).click(); await has("О чём поговорить"); await shot("08-portrait");
  await page.getByRole("tab", { name: /Навыки/ }).click(); await has("Проверить на интервью"); await shot("09-skills");
  await page.getByRole("tab", { name: /Заметка/ }).click(); await page.getByLabel("Заметка о кандидате").fill("Позвонить в пятницу");
  await go("/talent/candidate/cand-12?vacancy=vac-02"); const anon = await text();
  must(anon.includes("Можжевельник") && !anon.includes("Нурлан") && !anon.includes("555-") && !anon.includes("Веранда у озера"), "анонимный кандидат закрыт");
  await btn("Отказать").click(); await dlg().getByRole("button", { name: "Не совпал график" }).click(); await shot("10-reject");
  await dlg().getByRole("button", { name: "Отправить отказ" }).click(); await has("Ответ отправлен."); must((await text()).includes("Сейчас нам нужен другой график"), "текст отказа виден");
  await btn("Вернуть в отбор").click(); await dlg().getByText("Взаимный интерес").waitFor(); await page.keyboard.press("Escape");

  // Редактор
  await go("/talent"); await btn("Новая вакансия").click(); await dlg().getByRole("button", { name: "Опубликовать" }).click(); must((await dlg().innerText()).includes("Добавьте название"), "ошибка в редакторе");
  await dlg().getByLabel("Название").fill("Супервайзер зала"); await dlg().getByLabel("Коротко о работе").fill("Ведение смены зала и брифинг команды."); await shot("16-editor");
  await dlg().getByRole("button", { name: "Опубликовать" }).click(); await has("Ведение смены зала и брифинг команды."); await shot("17-published");
  await btn("Изменить").click(); await dlg().getByLabel("до, ₸").fill("450000"); await dlg().getByRole("button", { name: "Сохранить" }).click(); await has("300–450 тыс. ₸");
  await go("/talent?vacancy=vac-01&tab=compare"); await has("Требование роли"); await shot("18-compare");
  await go("/talent?vacancy=vac-01&tab=discover"); await shot("19-deck");
  }
  await ctx.close();
}
const widths = (process.env.W || "1440,1024,768,390").split(",").map(Number);
await Promise.all(widths.flatMap((w) => ["sides", "office"].map((part) => [w, part])).map(([w, part]) => run(w, part).catch((e) => { fails.push(`${w}: ${e.message.slice(0, 500)}`); console.log("CRASH", w, e.message.slice(0, 700)); })));
await b.close();
console.log(`checks: ${n}; fails: ${fails.length}`);
process.exit(fails.length ? 1 : 0);
