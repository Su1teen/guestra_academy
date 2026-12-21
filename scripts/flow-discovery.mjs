// Phase 18b «Открытия»: entry by name → what you study → level 1 (6 activities) → type + famous people +
// unlocks → own word → level 2 (12 with a mid-level result + 6 likes) → «level passed» splash → matches,
// top five with vacancy details → «Потом» → values (12 swipes + mid result + top 3) → returning account
// (4 of 5 done) → level 5 → point B → «Начать с нуля».
// Usage: node scripts/flow-discovery.mjs   (dev server on :5173; screenshots in qa-shots/p18)
import { chromium, devices } from "playwright";
import { mkdirSync } from "node:fs";

const B = process.env.BASE ?? "http://localhost:5173";
const out = "qa-shots/p18";
mkdirSync(out, { recursive: true });
const br = await chromium.launch();
const errors = [];
const bad = [];
let checks = 0;
const must = (ok, what) => {
  checks++;
  if (!ok) errors.push("FAIL: " + what);
};
const seen = (loc, ms = 4000) => loc.first().waitFor({ timeout: ms }).then(() => true, () => false);

async function open(tag, opts, motion = "reduce") {
  const ctx = await br.newContext({ locale: "ru-RU", reducedMotion: motion, ...opts });
  const p = await ctx.newPage();
  p.on("console", (m) => m.type() === "error" && errors.push(`${tag} console: ${m.text()}`));
  p.on("pageerror", (e) => errors.push(`${tag} pageerror: ${e.message}`));
  const touch = !!opts.hasTouch;
  const click = (loc) => (touch ? loc.tap() : loc.click());
  const shot = (n, full = false) => p.screenshot({ path: `${out}/${tag}-${n}.png`, fullPage: full });
  const over = async (where) => {
    const o = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    if (o > 0) bad.push(`${tag} ${where} overflow ${o}`);
  };
  return { ctx, p, click, shot, over };
}

/** Answers n statements; a mid-level result («Половина пройдена») is acknowledged with «Дальше». */
async function answerLikert(p, click, n, pattern, shotMid) {
  let mid = false;
  for (let k = 0; k < n; k++) {
    const group = p.getByRole("group", { name: "Ответ" });
    const half = p.getByText(/Половина пройдена/);
    await Promise.race([group.waitFor(), half.first().waitFor()]);
    if (await half.first().isVisible()) {
      mid = true;
      if (shotMid) await shotMid();
      await click(p.getByRole("button", { name: "Дальше", exact: true }));
      await group.waitFor();
    }
    await click(group.getByRole("button", { name: pattern(k), exact: true }));
    await p.waitForTimeout(650); // pace between questions (0.52 s with motion)
  }
  return mid;
}
async function passSplash(p, click) {
  const splash = p.getByRole("button", { name: "Смотреть результат" });
  if (await seen(splash, 2500)) {
    await click(splash);
    return true;
  }
  return false;
}

async function fresh(tag, opts, motion) {
  const { ctx, p, click, shot, over } = await open(tag, opts, motion);
  await p.goto(B + "/", { waitUntil: "networkidle" });
  await p.waitForURL(/\/start$/);
  await click(p.getByRole("button", { name: "Начать" }));
  must(!(await p.getByLabel("Номер телефона").count()), `${tag}: no phone field`);
  must(await seen(p.getByText(/Давай узнаем, кем тебе интересно стать/)), `${tag}: greeting is about choosing a profession`);
  must(!(await p.getByText(/своё место в сервисе/).count()), `${tag}: no «место в сервисе» greeting`);
  await p.getByLabel("Имя").fill("Дана");
  await shot("01-name");
  await over("name");
  await click(p.getByRole("button", { name: "Дальше" }));
  await click(p.getByRole("button", { name: "Колледж" }));
  await click(p.getByRole("button", { name: "2 курс" }));
  await click(p.getByRole("button", { name: "Гостиничное дело" }));
  await shot("02-study");
  await over("study");
  await click(p.getByRole("button", { name: "Поехали" }));
  await p.waitForURL(/\/discover\/spark$/, { timeout: 15000 });
  await p.getByRole("group", { name: "Ответ" }).waitFor();
  must(await p.getByText("1 из 6").first().isVisible(), `${tag}: level 1 has 6 activities`);
  await shot("03-likert");
  await over("likert");
  // people + order: S and C high (items interleave R I A S E C)
  const sc = (i) => (["S", "C"].includes("RIASEC"[i % 6]) ? "Очень нравится" : "RIASEC"[i % 6] === "E" ? "Скорее да" : "Скорее нет");
  await answerLikert(p, click, 6, sc);
  const splash1 = await passSplash(p, click);
  if (motion !== "reduce") must(splash1, `${tag}: «level passed» splash after level 1`);
  must(await seen(p.getByRole("heading", { name: /Ты — Помощник/ })), `${tag}: spark type from answers`);
  must(await seen(p.getByText("Цезарь Ритц")), `${tag}: famous people for the type`);
  must(await seen(p.getByText(/Открыто 6 из 16/)), `${tag}: six professions open after level 1`);
  must(await seen(p.getByText(/Уровень 2 откроет ещё 3/)), `${tag}: next level unlock teaser`);
  must(await seen(p.getByRole("button", { name: /^Ближе к ней — уровень 2/ })), `${tag}: one locked, better-paid profession to aim for`);
  must((await p.getByRole("list", { name: "Закрытые профессии" }).count()) === 1, `${tag}: locked professions shown`);
  await shot("04-spark-result", true);
  await over("spark result");
  // own word
  await click(p.getByText("Добавить своё", { exact: true }));
  await p.getByLabel("Своё слово").fill("Люблю общаться, но не хочу ночные смены. Знаю английский");
  await click(p.getByRole("button", { name: "Отправить" }));
  must(await seen(p.getByText(/Учёл, что тебе не подходит: ночные смены/)), `${tag}: own word understood`);
  must(await seen(p.getByText(/Языки: Английский/)), `${tag}: language picked up`);
  await shot("05-own-word", true);
  // hook → level 2
  await click(p.getByRole("button", { name: /^Дальше · 2 мин/ }));
  await p.waitForURL(/\/discover\/code$/);
  await click(p.getByRole("button", { name: "Начать" }));
  await p.getByRole("group", { name: "Ответ" }).waitFor();
  must(await p.getByText("1 из 12").first().isVisible(), `${tag}: level 2 has 12 activities`);
  await shot("06a-scale");
  const mid = await answerLikert(p, click, 12, sc, () => shot("06-mid-result"));
  must(mid, `${tag}: mid-level result inside level 2`);
  await click(p.getByRole("button", { name: /Смотреть 6 профессий/ }));
  await shot("07-like-card");
  await over("like card");
  for (let i = 0; i < 6; i++) {
    const title = await p.locator("figcaption p").nth(1).textContent();
    await click(p.getByRole("button", { name: /Ресепшн|администратор|Бронир|Бариста/i.test(title ?? "") ? "Хочу" : "Не моё" }));
    await p.waitForTimeout(motion === "reduce" ? 60 : 500);
  }
  await passSplash(p, click);
  await p.getByText(/Мэтчи:/).first().waitFor();
  must(await p.getByText(/Мэтчи: [1-9]/).first().isVisible(), `${tag}: at least one mutual match`);
  must((await p.locator("button[aria-expanded]").count()) <= 5, `${tag}: at most five professions`);
  await click(p.locator("button[aria-expanded]").first());
  must(await seen(p.getByRole("button", { name: "Начать путь" })), `${tag}: start a path from the details`);
  must(await seen(p.locator('a[href^="/talent/vacancy/"]')), `${tag}: vacancy details are one tap away`);
  must(await seen(p.getByText("Другие компании")), `${tag}: vacancies of other companies too`);
  await shot("08-code-result", true);
  await over("code result");
  // «Потом» → reminder and Coach thread exist
  await click(p.getByRole("button", { name: "Потом" }));
  await p.waitForURL(/\/discover$/);
  await p.getByRole("heading", { name: "Мой портрет" }).waitFor();
  const store = await p.evaluate(() => ({ rhythm: localStorage.getItem("guestra-rhythm") ?? "", guide: localStorage.getItem("guestra-guide") ?? "" }));
  must(store.rhythm.includes("discover:values"), `${tag}: «Потом» leaves a reminder for level 3`);
  must(store.guide.includes("Открытие: Твой код"), `${tag}: Coach opened a thread after the level`);
  await shot("09-hub", true);
  await over("hub");
  // level 3 values swipe
  await p.goto(B + "/discover/values", { waitUntil: "networkidle" });
  await click(p.getByRole("button", { name: "Начать" }));
  let midV = false;
  for (let i = 0; i < 12; i++) {
    const half = p.getByText(/Половина пройдена/);
    await Promise.race([p.getByRole("button", { name: "Важно" }).waitFor(), half.first().waitFor()]);
    if (await half.first().isVisible()) {
      midV = true;
      await click(p.getByRole("button", { name: "Дальше", exact: true }));
    }
    await click(p.getByRole("button", { name: i % 3 === 1 ? "Важно" : "Не очень" }));
    await p.waitForTimeout(motion === "reduce" ? 60 : 500);
  }
  must(midV, `${tag}: mid-level result inside values`);
  for (const t of ["Дружная команда", "Удобный график", "Чтобы меня замечали"]) await click(p.getByRole("button", { name: t }));
  await shot("10-top3");
  await click(p.getByRole("button", { name: "Готово" }));
  await passSplash(p, click);
  must(await seen(p.getByText(/Тебе нужна работа, где/)), `${tag}: values insight`);
  must(await seen(p.getByText(/Открыто 13 из 16/)), `${tag}: more professions open after level 3`);
  await shot("11-values-result", true);
  await ctx.close();
}

async function returning(tag, opts) {
  const { ctx, p, click, shot, over } = await open(tag, opts);
  await p.goto(B + "/start", { waitUntil: "networkidle" });
  await click(p.getByRole("button", { name: "У меня уже есть аккаунт" }));
  await p.waitForURL(B + "/");
  must(await seen(p.getByText(/Следующее открытие/), 6000), `${tag}: For You shows the next level`);
  await shot("12-foryou", true);
  await over("for you");
  await p.goto(B + "/discover", { waitUntil: "networkidle" });
  await p.getByRole("heading", { name: "Мой портрет" }).waitFor();
  must(await p.getByText("4 из 5 уровней").first().isVisible(), `${tag}: four levels done`);
  must(await p.getByRole("heading", { name: "Твоя пятёрка" }).isVisible(), `${tag}: top five`);
  must(await p.getByRole("list", { name: "Дорога к точке Б" }).first().isVisible(), `${tag}: road to point B`);
  await shot("13-hub-returning", true);
  await over("hub returning");
  await p.goto(B + "/discover/character", { waitUntil: "networkidle" });
  await click(p.getByRole("button", { name: "Начать" }));
  must(await seen(p.getByText("1 из 5")), `${tag}: character comes as five pairs`);
  await shot("14b-poles");
  const mid = await answerLikert(p, click, 5, (i) => (i % 2 ? "Скорее нижнее" : "Точно верхнее"), async () => {
    must(await seen(p.getByText(/^Факт\./)), `${tag}: mid screen has a fact`);
    await shot("14a-character-mid");
  });
  must(mid, `${tag}: mid-level result inside character`);
  must(await seen(p.getByText("Твоя точка Б")), `${tag}: point B after the last level`);
  must(await seen(p.getByRole("button", { name: "Сделать первый шаг" })), `${tag}: first step from point B`);
  await shot("14-point-b", true);
  await over("point b");
  // «Начать с нуля»
  await p.goto(B + "/discover", { waitUntil: "networkidle" });
  await click(p.getByRole("button", { name: "Начать с нуля" }));
  await click(p.getByRole("button", { name: "Стереть и начать" }));
  await p.waitForURL(/\/start$/);
  const left = await p.evaluate(() => localStorage.getItem("guestra-path") ?? "");
  must(!left.includes("Алия"), `${tag}: reset wipes the person`);
  must(await seen(p.getByRole("button", { name: "Начать", exact: true }), 6000), `${tag}: back at the entry`);
  await ctx.close();
}

await fresh("390", { ...devices["iPhone 13"], viewport: { width: 390, height: 844 } }, "reduce");
await fresh("1440", { viewport: { width: 1440, height: 900 } }, "no-preference");
await returning("390r", { ...devices["iPhone 13"], viewport: { width: 390, height: 844 } });
await returning("1440r", { viewport: { width: 1440, height: 900 } });
await br.close();
console.log(`checks: ${checks}`);
console.log(errors.length ? errors.join("\n") : "no errors");
console.log(bad.length ? bad.join("\n") : "no overflow");
