// Audit chains (Phase 5): B standards → acknowledgement + answers with citation; D employee → vacancy → hire;
// C quality deviation → training → recheck; A onboarding plan from role; profile/CV; universal search.
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const BASE = process.env.BASE || "http://localhost:5173";
const W = Number(process.env.W || 1440);
const out = `qa-shots/flow-chains-${W}`; mkdirSync(out, { recursive: true });
const b = await chromium.launch();
const page = await (await b.newContext({ viewport: { width: W, height: W < 768 ? 844 : 900 }, locale: "ru-RU" })).newPage();
const errs = [];
page.on("console", (m) => m.type() === "error" && errs.push(m.text()));
page.on("pageerror", (e) => errs.push(e.message));
const shot = async (n, full = true) => { const o = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (o > 1) errs.push(`${n}: overflow ${o}px`); await page.screenshot({ path: `${out}/${n}.png`, fullPage: full }); };
const text = () => page.locator("main").innerText();
const must = (cond, msg) => { if (!cond) throw new Error(msg); console.log("ok:", msg); };
const role = async (r) => { await page.goto(BASE + "/settings"); await page.getByRole("radio", { name: r }).click(); };

await page.goto(BASE + "/"); await page.evaluate(() => localStorage.clear()); await page.goto(BASE + "/"); await page.waitForTimeout(300);
await shot("home");
let t = await text();
must(!/демо|Demo|Drive|рейтинг/i.test(t), "employee home has no demo/Drive/rating wording");
must(t.includes("Ознакомьтесь с обновлёнными стандартами"), "home shows pending standard acknowledgement");

// B: standard → acknowledge; question with citation; unknown question → escalation
await page.getByRole("link", { name: /SOP-FO-01 v2.1/ }).click(); await page.waitForTimeout(300); await shot("standard");
await page.getByRole("button", { name: "Ознакомлен(а)" }).click();
must((await text()).includes("Ознакомление с версией 2.1 подтверждено"), "acknowledgement recorded");
await page.goto(BASE + "/standards?q=" + encodeURIComponent("можно ли пообещать гостю возврат предоплаты")); await page.waitForTimeout(300); await shot("standards-answer");
t = await text();
must(t.includes("SOP-RES-02 v1.2") && t.includes("Решение вне ваших полномочий"), "answer cites SOP-RES-02 v1.2 and escalation");
await page.goto(BASE + "/standards?q=" + encodeURIComponent("парковка для велосипедов на крыше")); await page.waitForTimeout(300);
must((await text()).includes("нет ответа на этот вопрос"), "unknown question gives honest no-answer");

// search
await page.goto(BASE + "/search?q=" + encodeURIComponent("жалоба")); await page.waitForTimeout(300); await shot("search");
t = await text();
must(t.includes("Материалы") && t.includes("Практика"), "universal search groups materials and practice");

// profile + CV
await page.goto(`${BASE}/skills?tab=edit`); await page.waitForTimeout(300);
await page.locator("label", { hasText: "Город" }).locator("input").fill("Астана");
await page.getByRole("button", { name: "Сохранить профиль и обновить CV" }).click();
await page.getByRole("tab", { name: /Моё CV/i }).click(); await page.waitForTimeout(200);
t = await text();
must(t.includes("Астана") && /подтверждённые навыки/i.test(t), "CV updates and shows confirmed skills, not a rating");

// D: careers → apply to internal vacancy
await page.goto(BASE + "/careers"); await page.waitForTimeout(300); await shot("careers");
must((await text()).includes("Старший администратор Front Office"), "careers lists the internal vacancy");
await page.getByRole("button", { name: "Откликнуться" }).first().click();
must((await text()).includes("Отклик отправлен"), "employee applied");
await page.goto(BASE + "/talent"); await page.waitForTimeout(300);
must((await text()).includes("раздел для роли"), "employee cannot open hiring workspace");

// manager: inbox, hiring per requirement, hire with train-to-hire
await role(/Руководитель/);
await page.goto(BASE + "/"); await page.waitForTimeout(400); await shot("manager-home");
t = await text();
must(t.includes("Требует решения") && t.includes("Качество") && t.includes("Найм"), "manager inbox mixes review, quality, hiring");
await page.goto(BASE + "/talent?vacancy=vac-01"); await page.waitForTimeout(400); await shot("hiring");
t = await text();
must(t.includes("Сравнение по требованиям") && t.includes("Не оценено"), "vacancy comparison per requirement");
must(!/\b\d{3}\s*\/\s*1000\b/.test(t), "no 0–1000 rating in hiring");
await page.goto(BASE + "/talent/cand-03?vacancy=vac-01"); await page.waitForTimeout(300);
for (let i = 0; i < 6; i++) {
  const btn = page.getByRole("button", { name: /^На этап|^Оформить приём/ });
  if (!(await btn.count())) break;
  const label = await btn.innerText();
  await btn.click(); await page.waitForTimeout(150);
  if (/Интервью/.test(label)) { await page.getByRole("dialog").getByRole("button", { name: "Назначить" }).click(); await page.waitForTimeout(150); }
  if (/Оформить/.test(label)) { await shot("hire-dialog", false); await page.getByRole("dialog").getByRole("button", { name: "Принять на работу" }).click(); await page.waitForTimeout(400); break; }
}
t = await text();
must(page.url().includes("/business/people/") && t.includes("адаптация"), "hired candidate becomes an onboarding employee");
await shot("hired-person");

// A: role change preview on the person page
await page.goto(BASE + "/business/people/p01"); await page.waitForTimeout(300);
await page.getByRole("button", { name: "Изменить роль" }).click();
await page.getByRole("dialog").getByText("Старший администратор Front Office").click(); await page.waitForTimeout(150);
t = await page.getByRole("dialog").innerText();
must(t.includes("Добавятся") && t.includes("План подготовки"), "role change previews requirement diff and plan");
await shot("role-change", false); await page.keyboard.press("Escape");

// C: quality deviation → skill cause → training → recheck → close
await page.goto(BASE + "/quality"); await page.waitForTimeout(300); await shot("quality");
await page.getByRole("button", { name: "Назначить действие" }).click(); await page.waitForTimeout(200);
must((await text()).includes("обучение добавлено"), "skill cause assigns training");
await page.getByRole("button", { name: "Действие выполнено" }).click(); await page.waitForTimeout(150);
await page.getByRole("button", { name: "Пройдена — закрыть" }).click(); await page.waitForTimeout(150);
must((await text()).includes("Отклонение закрыто"), "recheck closes the deviation");

// SOP lifecycle: paste text → rules → draft → approve
await page.goto(BASE + "/business/content?tab=sops"); await page.waitForTimeout(300);
await page.getByLabel("Название стандарта").fill("Ночной аудит смены");
await page.getByLabel("Подразделение").first().selectOption("Front Office");
await page.getByPlaceholder("Текст стандарта: каждое требование с новой строки").fill("Сверьте все оплаты за день до закрытия смены.\nЗапрещено закрывать день при расхождении кассы.\nРасхождение больше 5 000 ₸ согласует дежурный менеджер.\nПередайте отчёт утренней смене не позднее 07:00.");
await page.getByRole("button", { name: "Разобрать на пункты" }).click(); await page.waitForTimeout(150);
await shot("sop-rules");
await page.getByRole("button", { name: "Сохранить черновик" }).click(); await page.waitForTimeout(150);
await page.getByRole("button", { name: "Утвердить" }).first().click();
await page.getByRole("dialog").getByRole("button", { name: "Утвердить" }).click(); await page.waitForTimeout(200);
must((await text()).includes("утверждён"), "standard approved with acknowledgement task");
await shot("sop-approved");

console.log("errors:", errs.length ? errs : "none");
await b.close();
