// «Открытия» → резюме → биржа. New person: entry → 4 sections (12 activities with a mid result, values, strengths,
// 6 likes + up to 3 directions) → CV built with Coach → matches → apply. Returning Алия: 3 of 4 done →
// directions → CV uploaded from docs/samples (PDF at 390, DOCX at 1440) → matches → apply → search → reset.
// Usage: node scripts/flow-discovery.mjs   (dev server on :5173; screenshots in qa-shots/p19)
import { chromium, devices } from "playwright";
import { mkdirSync } from "node:fs";

const B = process.env.BASE ?? "http://localhost:5173";
const out = "qa-shots/p19";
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
  must(await seen(p.getByText(/Давай узнаем, кем тебе интересно стать/), 8000), `${tag}: greeting is about choosing a profession`);
  must(!(await p.getByText(/своё место в сервисе/).count()), `${tag}: no «место в сервисе» greeting`);
  await p.getByLabel("Имя").fill("Дана");
  await shot("01-name");
  await over("name");
  await click(p.getByRole("button", { name: "Дальше" }));
  must(!(await p.getByText("Чем сейчас занимаешься?").count()), `${tag}: second question waits for the age`);
  await click(p.getByRole("button", { name: "35+" }));
  must(await seen(p.getByRole("button", { name: "Работаю в другой сфере" })), `${tag}: adults are asked about work`);
  await shot("02a-study-adult");
  await click(p.getByRole("button", { name: "18–24" }));
  await click(p.getByRole("button", { name: "Колледж" }));
  await click(p.getByRole("button", { name: "2 курс" }));
  await click(p.getByRole("button", { name: "Гостиничное дело" }));
  await shot("02-study");
  await over("study");
  await click(p.getByRole("button", { name: "Поехали" }));
  await p.waitForURL(/\/discover\/spark$/, { timeout: 15000 });
  await p.getByRole("group", { name: "Ответ" }).waitFor();
  must(await p.getByText("1 из 12").first().isVisible(), `${tag}: section 1 has 12 activities`);
  await shot("03-likert");
  await over("likert");
  // people + order: S and C high (items interleave R I A S E C)
  const sc = (i) => (["S", "C"].includes("RIASEC"[i % 6]) ? "Очень нравится" : "RIASEC"[i % 6] === "E" ? "Скорее да" : "Скорее нет");
  const mid = await answerLikert(p, click, 12, sc, async () => {
    must(await seen(p.getByText(/^Факт\./)), `${tag}: mid screen has a fact`);
    await shot("03b-mid");
  });
  must(mid, `${tag}: mid result inside section 1`);
  const splash1 = await passSplash(p, click);
  if (motion !== "reduce") must(splash1, `${tag}: «level passed» splash after level 1`);
  must(await seen(p.getByRole("heading", { name: /Ты — Помощник/ })), `${tag}: spark type from answers`);
  must(await seen(p.getByText("Цезарь Ритц")), `${tag}: famous people for the type`);
  must(await seen(p.getByText(/Открыто 6 из 16/)), `${tag}: six professions open after level 1`);
  must(await seen(p.getByText(/Раздел 2 откроет ещё 7/)), `${tag}: next level unlock teaser`);
  must(await seen(p.getByRole("button", { name: /^Ближе к ней — раздел 2/ })), `${tag}: one locked, better-paid profession to aim for`);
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
  // «Потом» → reminder and Coach thread exist
  await click(p.getByRole("button", { name: "Потом" }));
  await p.waitForURL(/\/discover$/);
  await p.getByRole("heading", { name: "Мой портрет" }).waitFor();
  const store = await p.evaluate(() => ({ rhythm: localStorage.getItem("guestra-rhythm") ?? "", guide: localStorage.getItem("guestra-guide") ?? "" }));
  must(store.rhythm.includes("discover:values"), `${tag}: «Потом» leaves a reminder for section 2`);
  must(store.guide.includes("Открытие: Интересы"), `${tag}: Coach opened a thread after the section`);
  await shot("09-hub", true);
  await over("hub");
  // section 2: values swipe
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
  must(await seen(p.getByText(/Открыто 13 из 16/)), `${tag}: more professions open after section 2`);
  await shot("11-values-result", true);
  // section 3
  await p.goto(B + "/discover/strengths", { waitUntil: "networkidle" });
  await click(p.getByRole("button", { name: "Начать" }));
  const chips = p.locator("main button[aria-pressed]");
  await click(chips.nth(0));
  await click(p.getByRole("button", { name: "Астана", exact: true }));
  await shot("11b-strengths");
  await click(p.getByRole("button", { name: "Готово" }));
  await passSplash(p, click);
  must(await seen(p.getByText(/Открыто 16 из 16/)), `${tag}: all professions open after section 3`);
  // section 4 and CV with Coach
  await directions(tag, p, click, shot, over, motion);
  await click(p.getByRole("button", { name: "К резюме" }));
  await p.waitForURL(/\/cv$/);
  must(!(await p.getByRole("button", { name: "Взять из профиля" }).count()), `${tag}: a new person is not offered someone else's profile`);
  await shot("16-cv-start", true);
  await over("cv start");
  await click(p.getByRole("button", { name: /Собрать с Coach/ }));
  must((await p.getByLabel("На кого").inputValue()).includes("Гостиничное дело"), `${tag}: study from the entry is not asked twice`);
  await p.getByLabel("Где", { exact: true }).fill("Astana IT University");
  await shot("16a-cv-edu", true);
  await click(p.getByRole("button", { name: "Дальше", exact: true }));
  await click(p.getByRole("button", { name: "Добавить опыт" }));
  await p.getByLabel("Кем").fill("Волонтёр на форуме");
  await p.getByLabel("Когда").fill("Май 2025");
  await click(p.getByRole("button", { name: "Дальше", exact: true }));
  must(await p.getByRole("button", { name: "Дальше", exact: true }).isDisabled(), `${tag}: skills step waits for a skill`);
  await click(p.getByRole("button", { name: "Общение с гостями" }));
  await click(p.getByRole("button", { name: "Казахский", exact: true }));
  await shot("16b-cv-skills", true);
  await over("cv skills");
  await click(p.getByRole("button", { name: "Дальше", exact: true }));
  must(await seen(p.getByText(/что усилит резюме/)), `${tag}: Coach says what to improve`);
  must((await p.getByRole("region", { name: "О себе" }).innerText()).includes("Astana IT University"), `${tag}: «о себе» drafted from the answers`);
  await shot("16c-cv-review", true);
  await over("cv review");
  await toMatches(tag, p, click, shot, over);
  const prof = await p.evaluate(() => JSON.parse(localStorage.getItem("guestra-academy-demo")).state.profile);
  must(prof.fullName === "Дана" && prof.endorsements.length === 0, `${tag}: profile is the new person's, without old endorsements`);
  await ctx.close();
}

async function directions(tag, p, click, shot, over, motion) {
  await p.goto(B + "/discover/directions", { waitUntil: "networkidle" });
  await click(p.getByRole("button", { name: "Начать" }));
  await p.locator("figcaption").first().waitFor();
  await shot("07-like-card");
  await over("like card");
  for (let i = 0; i < 6; i++) {
    const title = await p.locator("figcaption p").nth(1).textContent();
    await click(p.getByRole("button", { name: /Ресепшн|администратор|Бронир|Бариста/i.test(title ?? "") ? "Хочу" : "Не моё" }));
    await p.waitForTimeout(motion === "reduce" ? 80 : 550);
  }
  const list = p.getByRole("list", { name: "Направления" });
  await list.waitFor();
  must(await p.getByRole("button", { name: "Готово" }).isDisabled(), `${tag}: a direction must be chosen`);
  await click(p.getByRole("button", { name: "Показать все 16" }));
  must((await list.getByRole("button").count()) === 16, `${tag}: every profession can be chosen`);
  await click(list.getByRole("button", { name: /Администратор ресепшна/ }));
  await click(list.getByRole("button", { name: /Бариста/ }));
  await click(list.getByRole("button", { name: /Revenue/ }));
  must(await list.getByRole("button", { name: /Повар/ }).isDisabled(), `${tag}: three directions at most`);
  await shot("08-directions", true);
  await over("directions");
  await click(p.getByRole("button", { name: "Готово" }));
  await passSplash(p, click);
  must(await seen(p.getByRole("heading", { name: "Выбранные направления" })), `${tag}: chosen directions on the result`);
  must(await seen(p.getByRole("heading", { name: "Сделаем резюме" })), `${tag}: CV is the next step`);
  await p.waitForTimeout(700);
  await shot("08b-directions-result", true);
  await over("directions result");
}

/** Save the CV → matches → apply to the first one → «Отклики». */
async function toMatches(tag, p, click, shot, over) {
  await click(p.getByRole("button", { name: "Сохранить и дальше" }));
  // Справки: шаг по желанию между резюме и пробным днём
  await p.waitForURL(/\/documents\?from=journey/);
  must(await seen(p.getByRole("link", { name: "Дальше без справок" })), `${tag}: certificates can be skipped`);
  await over("documents");
  must((await p.evaluate(() => visualViewport.scale)) === 1, `${tag}: typing the CV does not leave the phone zoomed in`);
  await click(p.getByRole("link", { name: "Сразу к вакансиям" }));
  await p.waitForURL(/\/talent\?tab=match/);
  const list = p.getByRole("list", { name: "Мэтчи", exact: true });
  await list.waitFor();
  const first = list.locator(":scope > li").first();
  must(await first.getByText(/Твоё направление/).isVisible(), `${tag}: first match follows a chosen direction`);
  must(!/\d+\s?%/.test(await list.innerText()), `${tag}: no percentages in matches`);
  await p.waitForTimeout(500);
  await shot("17-matches", true);
  await over("matches");
  const title = await first.locator("a span.font-display").first().innerText();
  await click(first.getByRole("button", { name: "Откликнуться" }));
  const dlg = p.getByRole("dialog");
  must((await dlg.getByLabel("Пара слов от тебя").inputValue()).includes(title), `${tag}: letter drafted for this vacancy`);
  await p.waitForTimeout(400);
  await shot("18-apply");
  await over("apply");
  await click(dlg.getByRole("button", { name: "Отправить отклик" }));
  must((await seen(p.getByText(/Отклик отправлен/))) || (await seen(p.getByRole("dialog"), 500)), `${tag}: application confirmed`);
  const app = await p.evaluate(() => JSON.parse(localStorage.getItem("guestra-academy-demo")).state.applications.at(-1));
  must(app.candidateAction === "interested" && app.revealed && app.note.includes(title), `${tag}: application carries the letter and the name`);
  await p.goto(B + "/talent?tab=activity", { waitUntil: "networkidle" });
  must(await seen(p.getByText("Ждут ответа")), `${tag}: application is in «Отклики»`);
  await shot("19-activity", true);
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
  must(await p.getByText("3 из 4 разделов").first().isVisible(), `${tag}: three sections done`);
  must(await p.getByRole("heading", { name: "Твоя пятёрка" }).isVisible(), `${tag}: top five`);
  must(await p.getByRole("list", { name: "Дорога к точке Б" }).first().isVisible(), `${tag}: road to point B`);
  await shot("13-hub-returning", true);
  await over("hub returning");
  await directions(tag, p, click, shot, over, "reduce");
  await click(p.getByRole("button", { name: "К резюме" }));
  await p.waitForURL(/\/cv$/);
  must(await seen(p.getByRole("button", { name: "Взять из профиля" })), `${tag}: Алия can start from the profile`);
  const file = tag.startsWith("390") ? "pdf" : "docx";
  const input = p.getByLabel("Файл резюме");
  await input.setInputFiles({ name: "photo.jpg", mimeType: "image/jpeg", buffer: Buffer.from("x") });
  must(await seen(p.getByRole("alert")), `${tag}: a wrong file is explained`);
  await input.setInputFiles(`docs/samples/cv-aliya-aitu.${file}`);
  must(await seen(p.getByText(/Всё на месте/), 15000), `${tag}: ${file} is read, nothing missing`);
  must((await p.getByRole("region", { name: "Кто ты" }).innerText()).includes("Алия Муратова"), `${tag}: name from ${file}`);
  must((await p.getByRole("region", { name: "Учёба" }).innerText()).includes("Astana IT University (AITU)"), `${tag}: university from ${file}`);
  must((await p.getByRole("region", { name: "Опыт", exact: true }).getByRole("listitem").count()) === 2 && (await p.getByRole("region", { name: "Опыт", exact: true }).getByRole("listitem").nth(1).innerText()).startsWith("Администратор ресепшн"), `${tag}: two jobs from ${file}, duties are not titles`);
  await shot("16c-cv-review", true);
  await over("cv review");
  await toMatches(tag, p, click, shot, over);
  await p.goto(B + "/talent?q=бариста", { waitUntil: "networkidle" });
  must(await seen(p.getByRole("region", { name: "Результаты поиска" })), `${tag}: search still opens from a query`);
  must(await seen(p.locator('a[href^="/talent/vacancy/mk-"]')), `${tag}: search finds other companies`);
  await click(p.locator('a[href^="/talent/vacancy/mk-"]').first());
  await click(p.getByRole("button", { name: "Откликнуться" }).filter({ visible: true }).first());
  must(await seen(p.getByRole("dialog").getByLabel("Пара слов от тебя")), `${tag}: apply from the vacancy page`);
  await p.keyboard.press("Escape");
  await shot("20-vacancy", true);
  await over("vacancy");
  await p.goto(B + "/skills/cv", { waitUntil: "networkidle" });
  must(await seen(p.getByText(/Astana IT University/)), `${tag}: profile resume has the university`);
  // «Начать с нуля»
  await p.goto(B + "/discover", { waitUntil: "networkidle" });
  await click(p.getByRole("button", { name: "Начать с нуля" }));
  await click(p.getByRole("button", { name: "Стереть и начать" }));
  await p.waitForURL(/\/start$/);
  const left = await p.evaluate(() => localStorage.getItem("guestra-path") ?? "");
  must(!left.includes("Алия"), `${tag}: reset wipes the person`);
  must(!(await p.evaluate(() => localStorage.getItem("guestra-cv") ?? "")).includes("Алия"), `${tag}: reset wipes the CV`);
  must(await seen(p.getByRole("button", { name: "Начать", exact: true }), 6000), `${tag}: back at the entry`);
  await ctx.close();
}

// Four people at once: each has its own browser context and storage.
await Promise.all([
  fresh("390", { ...devices["iPhone 13"], viewport: { width: 390, height: 844 } }, "reduce"),
  fresh("1440", { viewport: { width: 1440, height: 900 } }, "no-preference"),
  returning("390r", { ...devices["iPhone 13"], viewport: { width: 390, height: 844 } }),
  returning("1440r", { viewport: { width: 1440, height: 900 } }),
]);
await br.close();
console.log(`checks: ${checks}`);
console.log(errors.length ? errors.join("\n") : "no errors");
console.log(bad.length ? bad.join("\n") : "no overflow");
