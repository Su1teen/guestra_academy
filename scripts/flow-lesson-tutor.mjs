// Урок L01 с роликом и разбором с Coach: видео играет, подсказки, разбор, вопрос по ролику, итог, перезагрузка.
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
const BASE = process.env.BASE || "http://localhost:5173";
const b = await chromium.launch({ channel: "chrome" }); // встроенный Chromium не играет H.264
let n = 0; const fails = [];
async function run(W) {
  const out = `qa-shots/tutor-${W}`; mkdirSync(out, { recursive: true });
  const ctx = await b.newContext({ viewport: { width: W, height: W < 768 ? 844 : 900 }, locale: "ru-RU" });
  await ctx.addInitScript(() => localStorage.setItem("guestra-first-open", "1"));
  const page = await ctx.newPage(); page.setDefaultTimeout(9000);
  const bad = (m) => { fails.push(`${W}: ${m}`); console.log("FAIL", W, m); };
  const must = (c, m) => { n++; if (!c) bad(m); };
  page.on("console", (m) => m.type() === "error" && !/Permissions policy|frame-ancestors/.test(m.text()) && // сообщения самого плеера
     bad("console " + m.text().slice(0, 160)));
  page.on("pageerror", (e) => bad("page " + e.message));
  const log = page.getByRole("log", { name: "Разговор с Coach" });
  const has = async (t) => { n++; try { await log.getByText(t).last().waitFor({ timeout: 5000 }); } catch { bad("нет: " + t); } };
  const say = async (t) => { await page.getByLabel("Ответ или вопрос Coach").fill(t); await page.getByLabel("Ответ или вопрос Coach").press("Enter"); await page.getByRole("status", { name: "Coach печатает" }).waitFor({ state: "hidden" }); };
  const next = () => page.getByRole("button", { name: /^(Следующий вопрос|Итог)$/ }).click();
  const shot = async (name) => { const o = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (o > 1) bad(`${name}: overflow ${o}px`); await page.screenshot({ path: `${out}/${name}.png` }); };
  const video = page.locator("main iframe");

  await page.goto(BASE + "/learning/lesson/L01");
  await video.waitFor();
  must((await video.getAttribute("src")).includes("1u9-CfvuhqhLWhjFiPR1DLAL1rrXab4ci/preview"), "ролик L01");
  if (W === 1440) { // ролик правда играет внутри урока и в HD
    await video.scrollIntoViewIfNeeded(); await page.waitForTimeout(500); const box = await video.boundingBox();
    const state = async () => { for (const f of page.frames()) { const v = await f.evaluate(() => { const v = document.querySelector("video"); return v && v.videoWidth ? [v.currentTime, v.videoHeight] : null; }).catch(() => null); if (v) return v; } };
    await page.getByText("Загружаем видео").waitFor({ state: "hidden", timeout: 20000 }); await page.waitForTimeout(400);
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2); // одного нажатия достаточно
    let st; for (let i = 0; i < 25 && !(st?.[0] > 15 && st[1] >= 720); i++) { await page.waitForTimeout(1000); st = await state(); }
    must(st?.[0] > 15 && st[1] >= 720, "ролик не играет в HD: " + st); console.log(W, "видео", st);
  }
  await shot("01-video");
  await has("Ресторан открывается в 7:00");
  await say("не знаю"); await has("за сколько минут до открытия");
  await say("за 15 минут"); await has("Да, верно");
  must((await page.getByRole("button", { name: /0:27/ }).count()) === 0, "кнопок перемотки нет");
  await next();
  await say("А как держать поднос?"); await has("внешние края");
  await say("проверю свежесть"); await has("Есть: свежесть");
  await log.scrollIntoViewIfNeeded(); await shot("02-tutor");
  await say("и срок годности"); await has("Да, верно"); await next();
  await say("потрогаю"); await say("посмотрю"); await say("понюхаю"); await has("Разбираем вместе"); await next();
  await say("есть буфет, где берут сами, и заказ по меню"); await next();
  await say("возьму за края и не трогаю еду руками"); await next();
  await say("выслушаю и передам менеджеру"); await next();
  await has("Своими силами: 5 из 6"); await shot("03-summary");
  await page.reload(); await has("Своими силами: 5 из 6");
  await say("что на буфете из напитков"); await has("Кофе, чай, соки");
  // общий Coach отвечает по тем же заметкам
  await page.goto(BASE + "/guide?lesson=L01&ask=" + encodeURIComponent("Что проверяют про температуру?"));
  n++; await page.getByText(/Это в ролике на 0:37/).first().waitFor().catch(() => bad("Coach без таймкода"));
  // урок бронирования получил свой ролик
  await page.goto(BASE + "/learning/lesson/L04"); await page.getByRole("button", { name: "Смотреть урок" }).click();
  must((await page.locator("main iframe").getAttribute("src")).includes("1H3QhR7XY5CBr7yYi54OraWXZYW0soD53"), "ролик L04");
  await ctx.close();
}
const go = (w) => run(w).catch((e) => { fails.push(`${w}: ${e.message.slice(0, 300)}`); console.log("CRASH", w, e.message.slice(0, 500)); });
await go(1440); // ролик с Диска проверяем одним потоком
await Promise.all([390, 360].map(go));
await b.close();
console.log(`checks: ${n}; fails: ${fails.length}`);
process.exit(fails.length ? 1 : 0);
