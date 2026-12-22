// Phase 13 «Вход и Путь»: start → phone → code → name/year/consents → «Знакомство» (three blocks) → reveal stories →
// direction tree → choose 1–2 → path with five steps → mark a real-life task → step closes → «Не моё» → next suggestion.
// Also: For You card, resume after reload, keyboard in the decks, reduced motion, overflow at every width, dark theme.
// Usage: node scripts/flow-path.mjs   (dev server on :5173; screenshots in qa-shots/p13path)
import { chromium, devices } from "playwright";
import { mkdirSync } from "node:fs";

const B = process.env.BASE ?? "http://localhost:5173";
const out = "qa-shots/p13path";
mkdirSync(out, { recursive: true });
const br = await chromium.launch();
// The first open of «/» shows the entry; these checks start from an existing device.
{
  const nc = br.newContext.bind(br);
  br.newContext = async (o) => {
    const c = await nc(o);
    await c.addInitScript(() => localStorage.setItem("guestra-first-open", "1"));
    return c;
  };
  br.newPage = async (o) => (await br.newContext(o)).newPage();
}
const errors = [];
const bad = [];
let checks = 0;
const must = (ok, what) => {
  checks++;
  if (!ok) errors.push("FAIL: " + what);
};

async function run(tag, ctxOpts, { reduced = false, theme } = {}) {
  const ctx = await br.newContext({ locale: "ru-RU", reducedMotion: reduced ? "reduce" : "no-preference", ...ctxOpts });
  const p = await ctx.newPage();
  p.on("console", (m) => m.type() === "error" && errors.push(`${tag} console: ${m.text()}`));
  p.on("pageerror", (e) => errors.push(`${tag} pageerror: ${e.message}`));
  // Phase 14 asks about reminders after the first path is chosen; this flow tests the path, so the answer is «не напоминать».
  await p.addInitScript(() => {
    if (!localStorage.getItem("guestra-rhythm")) localStorage.setItem("guestra-rhythm", JSON.stringify({ state: { reminders: null }, version: 1 }));
  });
  if (theme) await p.addInitScript((t) => localStorage.setItem("guestra-appearance", JSON.stringify({ theme: t, mask: "ice" })), theme);
  const touch = !!ctxOpts.hasTouch;
  const click = (loc) => (touch ? loc.tap() : loc.click());
  const shot = (n) => p.screenshot({ path: `${out}/${tag}-${n}.png` });
  const over = async (where) => {
    const o = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    if (o > 0) bad.push(`${tag} ${where} overflow ${o}`);
  };
  const wait = (ms) => p.waitForTimeout(reduced ? 80 : ms);
  const answer = async (name) => {
    await click(p.getByRole("button", { name, exact: true }));
    await wait(3400);
  };

  // 1. Intro
  await p.goto(B + "/start", { waitUntil: "networkidle" });
  await wait(1800);
  await shot("01-intro");
  await over("intro");
  must(await p.getByRole("heading", { name: "Guestra" }).isVisible(), `${tag}: intro heading`);
  await click(p.getByRole("button", { name: "Начать" }));

  // 2. Phone and code
  await p.getByLabel("Номер телефона").waitFor();
  await wait(900);
  const send = p.getByRole("button", { name: "Получить код" });
  must(await send.isDisabled(), `${tag}: code button disabled on empty phone`);
  await p.getByLabel("Номер телефона").fill("7011234567");
  must((await p.getByLabel("Номер телефона").inputValue()) === "+7 (701) 123-45-67", `${tag}: phone mask`);
  await shot("02-phone");
  await click(send);
  await p.getByLabel("Цифра 1").waitFor();
  await wait(700);
  await shot("03-code");
  for (const [i, d] of ["4", "8", "1", "5"].entries()) await p.getByLabel(`Цифра ${i + 1}`).fill(d);

  // 3. Name, year, consents
  await p.getByLabel("Имя", { exact: true }).waitFor();
  await wait(1300);
  const nextBtn = p.getByRole("button", { name: "Дальше" });
  await p.getByLabel("Имя", { exact: true }).fill("Айжан");
  await p.getByLabel("Год рождения").fill("2009");
  must(await p.getByText("Часть вакансий откроется с 18 лет").isVisible(), `${tag}: minor note`);
  must(await nextBtn.isDisabled(), `${tag}: consent required`);
  await p.getByLabel("Год рождения").fill("2006");
  await click(p.getByText("Согласен(на) на обработку данных"));
  must(await nextBtn.isEnabled(), `${tag}: next enabled after consent`);
  await shot("04-me");
  await over("me");
  await click(nextBtn);

  // 4. Block «О тебе»
  await p.getByRole("button", { name: "Учусь", exact: true }).waitFor();
  await wait(1500);
  must(await p.getByText("Айжан, приятно!").isVisible(), `${tag}: greets by name`);
  await shot("05-status");
  await answer("Учусь");
  await p.getByPlaceholder("Начни вводить название").waitFor();
  await wait(700);
  await p.getByPlaceholder("Начни вводить название").fill("Колледж серв");
  await click(p.getByRole("option").first().getByRole("button"));
  await click(p.getByRole("button", { name: "Туризм", exact: true }));
  await click(p.getByRole("button", { name: "2", exact: true }));
  await shot("06-study");
  await click(p.getByRole("button", { name: "Дальше" }));
  await wait(800);
  await click(p.getByRole("button", { name: "Подработка", exact: true }));
  await click(p.getByRole("button", { name: "Сезон с жильём", exact: true }));
  await click(p.getByRole("button", { name: "Дальше" }));
  await wait(1600);
  for (const l of ["Қазақша", "Русский", "English"]) await click(p.getByRole("button", { name: l, exact: true }));
  await click(p.getByRole("radio", { name: "Свободный" }).first());
  must(await p.getByText("Говорю и пишу без усилий").first().isVisible(), `${tag}: level meaning shown`);
  await shot("07-langs");
  await over("langs");
  await click(p.getByRole("button", { name: "Дальше" }));
  await wait(1600);
  for (const x of ["Путешествия", "Языки", "Фото", "Кофе"]) await click(p.getByRole("button", { name: x, exact: true }));
  await shot("08-interests");
  await over("interests");
  await click(p.getByRole("button", { name: "Дальше" }));
  await wait(1600);

  // 5. Block «Как ты действуешь»: pairs by keyboard on desktop, taps on phone
  await p.getByText("1 из 4").waitFor();
  await shot("09-pairs");
  for (let i = 0; i < 4; i++) {
    if (touch) await click(p.getByRole("button", { name: [/банкет/, /грустного/, /новые люди/, /Импровизировать/][i] }));
    else await p.keyboard.press("ArrowLeft");
    await wait(520);
  }
  await wait(1400);
  await p.getByRole("button", { name: /Спокойно выслушаю/ }).waitFor();
  await wait(500);
  await answer(/Спокойно выслушаю гостя/);
  await p.getByLabel("Темп смены").waitFor();
  await p.getByLabel("Темп смены").fill("80");
  await shot("10-tempo");
  await click(p.getByRole("button", { name: "Дальше" }));
  await wait(1500);

  // 6. Block «Что тебе интересно»: ten cards
  await p.getByText("1 из 10").waitFor();
  await wait(500);
  await shot("11-cards");
  await over("cards");
  const plan = ["yes", "no", "maybe", "yes", "yes", "no", "no", "no", "no", "maybe"];
  for (const a of plan) {
    if (!touch) await p.keyboard.press(a === "yes" ? "ArrowRight" : a === "no" ? "ArrowLeft" : "ArrowDown");
    else await click(p.getByRole("button", { name: a === "yes" ? "Да" : a === "no" ? "Нет" : "Не знаю", exact: true }));
    await wait(450);
  }

  // 7. Reveal
  await p.getByRole("dialog", { name: "Твой портрет" }).waitFor();
  await wait(1200);
  await shot("12-reveal-hello");
  await click(p.getByRole("button", { name: "Дальше" }));
  await p.getByText("За эти две минуты:").waitFor();
  must(await p.getByText(/^ответ/).first().isVisible(), `${tag}: real answer count story`);
  await click(p.getByRole("button", { name: "Дальше" }));
  await wait(2600);
  const archName = (await p.locator("h2[aria-label]").getAttribute("aria-label")) ?? "";
  must(["Искатель", "Дипломат", "Хозяин вечера", "Дирижёр", "Мастер детали", "Опора смены"].includes(archName), `${tag}: archetype shown (${archName})`);
  must(await p.getByText("Это не психологический тест").isVisible(), `${tag}: honesty line`);
  await shot("13-reveal-arch");
  await click(p.getByRole("button", { name: "Дальше" }));
  await wait(2400);
  await shot("14-reveal-strengths");
  await click(p.getByRole("button", { name: "Дальше" }));
  await wait(1500);
  must(await p.getByText("Тебе подойдёт").isVisible(), `${tag}: fit card`);
  must((await p.getByRole("dialog").locator("li img").count()) === 3, `${tag}: three fitting roles`);
  await shot("15-reveal-fit");
  await click(p.getByRole("button", { name: "Дальше" }));
  await wait(1200);
  await shot("16-reveal-share");
  await over("reveal");
  must(await p.getByRole("button", { name: "Поделиться в сторис" }).isVisible(), `${tag}: share button`);
  await click(p.getByRole("button", { name: "Выбрать направление" }));

  // 8. Tree
  await p.getByRole("heading", { name: "Направления" }).waitFor();
  await wait(700);
  must((await p.getByText("Подходит", { exact: true }).count()) === 3, `${tag}: three leaves glow as fitting`);
  await shot("17-tree");
  await over("tree");
  await click(p.getByRole("button", { name: /Гид/ }).first());
  await p.locator("h2.font-display", { hasText: /^Гид$/ }).waitFor();
  await wait(500);
  must(await p.getByText("Нет данных — пока нет открытых вакансий").isVisible(), `${tag}: guide salary has no data`);
  await shot("18-role-sheet");
  await click(p.getByRole("button", { name: "Выбрать этот путь" }));

  // 9. Path
  await p.getByRole("heading", { name: /Точка Б/ }).waitFor();
  await wait(600);
  must(await p.getByRole("tab", { name: "Гид" }).isVisible(), `${tag}: guide path tab`);
  await shot("19-path");
  await over("path");
  // a second path from the tree, the front desk (has real vacancies and lessons)
  await click(p.getByRole("link", { name: /Ещё направление/ }));
  await p.getByRole("heading", { name: "Направления" }).waitFor();
  await click(p.getByRole("button", { name: /Администратор ресепшна/ }).first());
  await p.locator("h2.font-display", { hasText: "Администратор ресепшна" }).waitFor();
  must(await p.getByText(/₸ · по \d+ ваканс/).isVisible(), `${tag}: real salary range for front desk`);
  await click(p.getByRole("button", { name: "Выбрать этот путь" }));
  await p.getByRole("heading", { name: /Точка Б/ }).waitFor();
  must((await p.getByRole("tab").count()) === 2, `${tag}: two active paths`);

  // mark real-life tasks of step 1 on the guide path
  await click(p.getByRole("tab", { name: "Гид" }));
  await wait(400);
  const step1 = p.locator("li").filter({ has: p.getByText("Узнать профессию", { exact: true }) }).first();
  for (let k = 0; k < 3; k++) {
    const b = step1.getByRole("button", { name: /^(Сделал\(а\)|Отметить)$/ }).first();
    if (!(await b.count())) break;
    await click(b);
    const ta = step1.locator("textarea");
    if (k === 1) await ta.fill("Пять вопросов группы, и все про еду 🙂");
    await click(step1.getByRole("button", { name: "Готово" }));
    await wait(300);
  }
  await wait(500);
  must(await p.getByText("Шаг 1 закрыт.").isVisible(), `${tag}: step closes with a toast`);
  must(await p.getByText("отмечено тобой").first().isVisible(), `${tag}: self-marked label`);
  await shot("20-step-closed");
  await over("step closed");

  // For You card
  await p.goto(B + "/", { waitUntil: "networkidle" });
  await wait(600);
  const card = p.getByRole("link", { name: /Открыть путь/ });
  must(await card.isVisible(), `${tag}: path card on For You`);
  must(/Шаг 2 из 5/.test(await card.innerText()), `${tag}: card shows step 2`);
  await shot("21-foryou");
  await over("for you");

  // «Не моё» on the guide path → paused, suggestion
  await click(card);
  await p.getByRole("heading", { name: /Точка Б/ }).waitFor();
  await click(p.getByRole("button", { name: "Не моё" }));
  await click(p.getByRole("button", { name: "Скучно" }));
  await shot("22-not-mine");
  await click(p.getByRole("button", { name: "Сменить путь" }));
  await wait(600);
  must((await p.getByRole("tab").count()) === 1, `${tag}: one path left after «Не моё»`);
  await p.goto(B + "/path/tree", { waitUntil: "networkidle" });
  await p.getByRole("heading", { name: "Направления" }).waitFor();
  await shot("23-tree-after");
  must(await p.getByText("Уже пробовали").isVisible(), `${tag}: tried mark in the tree`);
  await ctx.close();
}

await run("1440", { viewport: { width: 1440, height: 900 } });
await run("1024", { viewport: { width: 1024, height: 768 } }, { theme: "dark" });
await run("768", { viewport: { width: 768, height: 1024 } });
await run("390", { ...devices["iPhone 13"], viewport: { width: 390, height: 844 } });
await run("360", { ...devices["iPhone 13"], viewport: { width: 360, height: 740 } }, { reduced: true });

console.log("checks:", checks);
console.log("errors:", errors.length ? errors : "none");
console.log("overflow:", bad.length ? bad : "none");
await br.close();
