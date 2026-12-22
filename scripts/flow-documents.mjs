// Certificates and locked vacancies: consent, lock, apply, revoke, under-18, the home deck and what the company sees.
// Usage: node scripts/flow-documents.mjs   (dev server on :5173; screenshots in qa-shots/p21)
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
const B = process.env.BASE ?? "http://localhost:5173", out = "qa-shots/p21/";
mkdirSync(out, { recursive: true });
const br = await chromium.launch(), errors = [];
let checks = 0;
const must = (ok, what) => { checks++; if (!ok) errors.push("FAIL: " + what); };
const seenToast = (p) => p.getByText("Пропущено.").waitFor({ timeout: 4000 }).then(() => true, () => false);
const run = async (w, h, { touch = false, minor = false } = {}) => {
  const tag = `${w}${minor ? " до 18" : ""}`;
  const ctx = await br.newContext({ locale: "ru-RU", reducedMotion: "reduce", viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch });
  const p = await ctx.newPage(); p.setDefaultTimeout(8000);
  p.on("console", (m) => m.type() === "error" && errors.push(`${tag} console: ${m.text().slice(0, 200)}`));
  p.on("pageerror", (e) => errors.push(`${tag} pageerror: ${e.message}`));
  const over = async (x) => must(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${tag} ${x} overflow`);
  const btn = (name, root = p) => root.getByRole("button", { name }).filter({ visible: true }).first();
  await p.goto(B + "/start"); await btn(/уже есть аккаунт/).click(); await p.waitForURL(B + "/");
  if (minor) await p.evaluate(() => { const s = JSON.parse(localStorage.getItem("guestra-discovery")); s.state.age = "До 18"; localStorage.setItem("guestra-discovery", JSON.stringify(s)); });

  // Страница справок: счётчики, согласие, отзыв
  await p.goto(B + "/documents"); await p.getByRole("heading", { name: "Справки", level: 1 }).waitFor(); await over("documents");
  const locked = async () => Number((await p.locator("dd").nth(1).innerText()).trim());
  const before = await locked(); must(before >= 12, `${tag} закрытых ${before}`);
  await btn("Подключить eGov.kz").click();
  const dlg = p.getByRole("dialog"); await dlg.waitFor(); await over("consent");
  must((await dlg.locator("input:not([type=checkbox])").count()) === 0, `${tag} в согласии нет полей для личных данных`);
  if (minor) { must(await btn("Разрешить доступ", dlg).isDisabled(), `${tag} без родителя нельзя`); await dlg.getByRole("checkbox").check(); }
  await btn("Разрешить доступ", dlg).click(); await dlg.waitFor({ state: "hidden" });
  must((await locked()) < before, `${tag} вакансий стало больше`);
  must((await p.getByText("Доступ разрешён").count()) === 3, `${tag} три справки eGov`);
  await p.screenshot({ path: `${out}docs-on-${w}.png` });
  await btn("Забрать доступ").click(); must((await locked()) === before, `${tag} доступ забран`);

  // Поиск: замок виден, фильтр «Открыты мне» его убирает
  await p.goto(B + "/talent?tab=all&q=администратор бизнес-зала"); const res = p.getByRole("region", { name: "Результаты поиска" });
  await res.locator("li").getByText("Нужны справки").first().waitFor();
  await p.getByRole("button", { name: "Фильтры", exact: true }).click(); await p.getByRole("dialog").getByRole("button", { name: "Открыты мне" }).click(); await p.keyboard.press("Escape"); await p.getByText("Ничего не нашлось").waitFor(); must(true, "");

  // Закрытая вакансия → согласие → отклик несёт справки
  await p.goto(B + "/talent/vacancy/mk-n47"); await btn("Подключить и откликнуться").click();
  await dlg.getByRole("heading", { name: "Нужны справки" }).waitFor(); await over("lock"); await p.screenshot({ path: `${out}lock-${w}.png` });
  if (minor) await dlg.getByRole("checkbox").check();
  await btn("Разрешить и откликнуться", dlg).click(); await dlg.getByLabel("Пара слов от тебя").waitFor();
  await btn("Отправить отклик", dlg).click(); await dlg.waitFor({ state: "hidden" }).catch(() => {});
  const app = await p.evaluate(() => JSON.parse(localStorage.getItem("guestra-academy-demo")).state.applications.find((a) => a.vacancyId === "mk-n47"));
  must(app?.candidateAction === "interested" && app.docs?.join() === "crim,psy,narc", `${tag} отклик со справками: ${JSON.stringify(app?.docs)}`);
  await p.goto(B + "/talent/vacancy/mk-n46"); await p.getByText(/Нужны справки: трудовой стаж|трудовой стаж/).filter({ visible: true }).first().waitFor(); must(true, "");
  // Открытая вакансия не спрашивает ничего лишнего
  await p.goto(B + "/talent/vacancy/mk-n53"); await btn("Откликнуться").click(); await dlg.getByLabel("Пара слов от тебя").waitFor(); must(!(await dlg.innerText()).includes("eGov"), `${tag} открытая без справок`);
  await p.keyboard.press("Escape");
  // Главная: «Интересно» на закрытой карточке открывает замок, а не теряет отклик молча
  await p.evaluate(() => { const k = "guestra-academy-demo", s = JSON.parse(localStorage.getItem(k)); s.state.vacancies.forEach((v) => (v.requires = ["work"])); localStorage.setItem(k, JSON.stringify(s)); });
  await p.goto(B + "/"); const deck = p.locator("[data-vacancy-deck]"); await deck.waitFor(); must(await deck.getByText("Нужны справки").isVisible(), `${tag} замок на карточке главной`);
  await deck.getByRole("button", { name: "Интересно" }).click(); await dlg.getByRole("heading", { name: "Нужны справки" }).waitFor(); await over("home lock"); await p.screenshot({ path: `${out}deck-lock-${w}.png` });
  if (minor) await dlg.getByRole("checkbox").check();
  await btn("Разрешить и откликнуться", dlg).click(); await dlg.getByLabel("Пара слов от тебя").waitFor(); must(true, ""); await p.keyboard.press("Escape"); await dlg.waitFor({ state: "hidden" });
  await deck.focus(); await p.keyboard.press("ArrowLeft"); must(await seenToast(p), `${tag} стрелка влево пропускает карточку`);
  // Отказ — нормальный выбор
  await p.evaluate(() => { const k = "guestra-academy-demo", s = JSON.parse(localStorage.getItem(k)); s.state.vacancies.forEach((v) => { if (v.id !== "mk-n41") delete v.requires; }); localStorage.setItem(k, JSON.stringify(s)); });
  await p.evaluate(() => localStorage.setItem("guestra-docs", JSON.stringify({ state: { granted: [] }, version: 1 })));
  await p.goto(B + "/talent/vacancy/mk-n41"); await btn("Подключить и откликнуться").click(); await dlg.getByRole("link", { name: "Показать вакансии без справок" }).click();
  await p.waitForURL(/open=1/); await res.locator("li").first().waitFor(); must((await res.getByText("Нужны справки").count()) === 0, `${tag} после отказа только открытые`);
  await ctx.close();
};
await Promise.all([[1440, 900], [390, 844, { touch: true }], [360, 740, { touch: true, minor: true }], [768, 1024]].map((a) => run(...a).catch((e) => errors.push(`${a[0]}: ${e.message.split("\n").slice(0, 4).join(" | ")}`))));
await br.close();
console.log(`${checks} checks, ${errors.length} errors`); [...new Set(errors)].forEach((x) => console.log(" -", x));
process.exit(errors.length ? 1 : 0);
