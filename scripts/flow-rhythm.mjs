// Phase 14 «Ритм»: lives through a week and a long pause with a fixed clock (Astana time).
// Mon: reminder sheet, case of the day by keyboard, ring 1/3 · Mon evening: reminder in «Входящие» · Tue/Wed: two more cases →
// week closed, path task «3 кейса» done · Sun evening: week card · +9 days: «Пока тебя не было» with the freeze → case ·
// /rhythm: goal, session mode, archive. Plus screens at 1440/1024 (dark)/768/390/360 (reduced motion), console, overflow.
// Usage: node scripts/flow-rhythm.mjs   (dev server on :5173; screenshots in qa-shots/p14)
import { chromium, devices } from "playwright";
import { mkdirSync } from "node:fs";

const B = process.env.BASE ?? "http://localhost:5173";
const out = "qa-shots/p14";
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
const T = (local) => new Date(`${local}:00+05:00`);

/** The seeding init script must not overwrite saved progress on reload: guard by a flag in localStorage. */
const seedOnce = (theme) => {
  if (localStorage.getItem("qa-seeded")) return;
  localStorage.setItem("qa-seeded", "1");
  const at = "2026-12-21T04:30:00.000Z";
  localStorage.setItem(
    "guestra-path",
    JSON.stringify({
      state: {
        account: { phone: "7011234567", name: "Айжан", birthYear: 2006, consentEmployers: false, at },
        portrait: { goals: ["parttime"], languages: [], interests: [], pairs: {}, cards: {} },
        portraitDone: at,
        archetype: { id: "diplomat", axes: { P: 0, L: 0, D: 0, C: 0 } },
        active: ["fo"],
        paused: {},
        marks: {},
      },
      version: 1,
    }),
  );
  if (theme) localStorage.setItem("guestra-appearance", JSON.stringify({ theme, mask: "ice" }));
};

async function journey(tag, opts, flags = {}) {
  const ctx = await br.newContext({ locale: "ru-RU", reducedMotion: flags.reduced ? "reduce" : "no-preference", ...opts });
  const p = await ctx.newPage();
  p.on("console", (m) => m.type() === "error" && errors.push(`${tag} console: ${m.text()}`));
  p.on("pageerror", (e) => errors.push(`${tag} pageerror: ${e.message}`));
  await p.addInitScript(seedOnce, flags.theme);
  const touch = !!opts.hasTouch;
  const click = (loc) => (touch ? loc.tap() : loc.click());
  const shot = (n) => p.screenshot({ path: `${out}/${tag}-${n}.png` });
  const over = async (where) => {
    const o = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    if (o > 0) bad.push(`${tag} ${where} overflow ${o}`);
  };
  const at = async (local, path = "/") => {
    await p.clock.setFixedTime(T(local));
    await p.goto(B + path, { waitUntil: "networkidle" });
    await p.waitForTimeout(500);
  };
  const solveToday = async (key) => {
    await click(p.getByRole("link", { name: /^Кейс дня:/ }));
    await p.getByRole("list", { name: "Варианты ответа" }).waitFor();
    if (touch) await click(p.getByRole("list", { name: "Варианты ответа" }).getByRole("button").nth(Number(key) - 1));
    else await p.keyboard.press(key);
    await p.getByRole("status").filter({ hasText: /В точку|Есть вариант сильнее/ }).waitFor();
    await p.waitForTimeout(700);
  };

  // Monday 09:40 — first visit after choosing the path.
  await at("2026-12-21T09:40");
  const todayLink = p.getByRole("link", { name: /^Кейс дня: Номер с видом не готов/ });
  must(await todayLink.isVisible(), `${tag}: today's case is the front-desk case`);
  must(await p.getByRole("link", { name: /^Ритм: неделя 0 из 3/ }).isVisible(), `${tag}: ring 0 of 3`);
  await shot("01-foryou");
  await over("for you");

  // Path: the reminder sheet asks once.
  await p.goto(B + "/path/role", { waitUntil: "networkidle" });
  await p.getByRole("dialog", { name: "Когда тебе удобно?" }).waitFor();
  await p.waitForTimeout(400);
  await shot("02-reminder-sheet");
  await over("reminder sheet");
  must((await p.getByRole("button", { name: "Пн", pressed: true }).count()) === 1, `${tag}: Monday preselected`);
  await click(p.getByRole("radio", { name: "После 18:00" }));
  await click(p.getByRole("button", { name: "Сохранить" }));
  await p.getByRole("dialog", { name: "Когда тебе удобно?" }).waitFor({ state: "hidden" });

  // Case of the day by keyboard (or tap on phone).
  await p.goto(B + "/", { waitUntil: "networkidle" });
  await shot("03-before-case");
  await solveToday("2");
  must(await p.getByText(/Тренирует:/).isVisible(), `${tag}: skill line`);
  must(await p.getByRole("link", { name: "Заселение, выезд и эскалация на стойке" }).isVisible(), `${tag}: standard link`);
  must(await p.getByRole("img", { name: "Неделя: 1 из 3" }).isVisible(), `${tag}: ring 1 of 3 after the case`);
  await shot("04-case-solved");
  await over("case");
  await click(p.getByRole("button", { name: "Готово" }));
  await p.waitForURL(B + "/");
  must(await p.getByRole("link", { name: /Кейс дня: Номер с видом не готов, решён/ }).waitFor({ timeout: 5000 }).then(() => true, () => false), `${tag}: card says solved`);

  // Monday 18:30 — reminder in the chosen window.
  await at("2026-12-21T18:30");
  const bell = p.getByRole("button", { name: /^Входящие, новых: 1/ }).first();
  must(await bell.isVisible(), `${tag}: bell with one new`);
  await click(bell);
  await p.getByRole("dialog", { name: "Входящие" }).waitFor();
  must(await p.getByText("До закрытия недели 2 действия").isVisible(), `${tag}: reminder text counts what is left`);
  await p.waitForTimeout(400);
  await shot("05-inbox");
  await p.keyboard.press("Escape");

  // Monday 23:00 — quiet hours: nothing new.
  await at("2026-12-21T23:00");
  must(await p.getByRole("button", { name: "Входящие", exact: true }).first().isVisible(), `${tag}: quiet hours — nothing new after the inbox was seen`);

  // Tuesday and Wednesday: two more cases → week closed; path task «3 кейса» done.
  await at("2026-12-22T10:00");
  must(await p.getByRole("link", { name: /^Кейс дня: Вакансия официанта со штрафами/ }).isVisible(), `${tag}: Tuesday — a new case (rights)`);
  await solveToday("1");
  must(await p.getByText(/Трудовой кодекс РК/).isVisible(), `${tag}: law reference on the red-flag case`);
  await at("2026-12-23T10:00");
  await solveToday("3");
  must(await p.getByText("Неделя закрыта.").isVisible(), `${tag}: week closed after 3 actions`);
  await shot("06-week-closed");
  await p.goto(B + "/path/role", { waitUntil: "networkidle" });
  await click(p.getByRole("button", { name: /Попробовать/ }));
  const casesTask = p.locator("li").filter({ hasText: "Реши 3 кейса дня" }).last();
  await casesTask.scrollIntoViewIfNeeded();
  must(/сделано в приложении/.test(await casesTask.innerText()), `${tag}: path task «3 кейса» done by the app`);
  await shot("07-path-cases-done");

  // Friday: just a visit (presence), so Sunday is not a «long pause». Before Sunday 18:00 no card for this week yet.
  await at("2026-12-25T13:00");
  must(!(await p.getByRole("region", { name: "Итог недели" }).isVisible()), `${tag}: no week card before Sunday evening`);
  // Sunday evening: the week card.
  await at("2026-12-27T19:00");
  const card = p.getByRole("region", { name: "Итог недели" });
  must(await card.isVisible(), `${tag}: week card on Sunday evening`);
  must(/Неделя закрыта/.test(await card.innerText()) && /3 кейса/.test(await card.innerText()), `${tag}: week card counts cases`);
  await p.waitForTimeout(900);
  await card.scrollIntoViewIfNeeded();
  await shot("08-week-card");
  await click(p.getByRole("button", { name: "Закрыть итог недели" }));
  must(!(await card.isVisible()), `${tag}: week card closes`);

  // Nine days later: «Пока тебя не было», the freeze kept the streak.
  await at("2027-01-05T12:00");
  const away = p.getByRole("dialog", { name: "Пока тебя не было" });
  must(await away.isVisible(), `${tag}: welcome back after a pause`);
  const txt = await away.innerText();
  must(/Ждут \d+ кейс/.test(txt), `${tag}: new cases line`);
  must(/Путь на шаге 1 из 5/.test(txt), `${tag}: path line`);
  must(/сохранена заморозкой/.test(txt), `${tag}: freeze told`);
  must(!/потерял|пропустил/i.test(txt), `${tag}: no guilt wording`);
  await p.waitForTimeout(1100);
  await shot("09-welcome-back");
  await over("welcome back");
  await click(away.getByRole("button", { name: "Продолжить с кейса дня" }));
  await p.getByRole("list", { name: "Варианты ответа" }).waitFor();
  await p.keyboard.press("Escape").catch(() => {});

  // «Ритм»: goal, session mode, archive.
  await at("2027-01-05T12:05", "/rhythm");
  await p.getByRole("heading", { name: "Ритм", level: 1 }).waitFor();
  must(/Серия: 1 неделя/.test(await p.locator("main, body").first().innerText()), `${tag}: streak kept by the freeze`);
  must((await p.getByRole("list", { name: "Последние недели" }).getByText("заморозка").count()) === 1, `${tag}: frozen week in history`);
  await click(p.getByRole("radio", { name: "5 действий" }));
  must((await p.getByRole("radio", { name: "5 действий" }).getAttribute("aria-checked")) === "true", `${tag}: goal 5`);
  await click(p.getByRole("button", { name: "Включить" }));
  must(await p.getByText(/Включён до/).isVisible(), `${tag}: session mode on`);
  await shot("10-rhythm");
  await over("rhythm");
  await click(p.getByRole("link", { name: /Вакансия официанта со штрафами/ }));
  await p.getByRole("list", { name: "Варианты ответа" }).waitFor();
  must(await p.getByText("Архив кейсов").isVisible(), `${tag}: archive opens a solved case`);
  await ctx.close();
}

/** Look only: the main screens at other widths and themes. */
async function look(tag, opts, flags = {}) {
  const ctx = await br.newContext({ locale: "ru-RU", reducedMotion: flags.reduced ? "reduce" : "no-preference", ...opts });
  const p = await ctx.newPage();
  p.on("console", (m) => m.type() === "error" && errors.push(`${tag} console: ${m.text()}`));
  p.on("pageerror", (e) => errors.push(`${tag} pageerror: ${e.message}`));
  await p.addInitScript(seedOnce, flags.theme);
  await p.clock.setFixedTime(T("2026-12-21T10:00"));
  for (const [n, path] of [["foryou", "/"], ["today", "/today"], ["rhythm", "/rhythm"]]) {
    await p.goto(B + path, { waitUntil: "networkidle" });
    await p.waitForTimeout(600);
    await p.screenshot({ path: `${out}/${tag}-${n}.png` });
    const o = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    if (o > 0) bad.push(`${tag} ${n} overflow ${o}`);
  }
  await ctx.close();
}

await journey("1440", { viewport: { width: 1440, height: 900 } });
await journey("390", { ...devices["iPhone 13"], viewport: { width: 390, height: 844 } });
await look("1024", { viewport: { width: 1024, height: 768 } }, { theme: "dark" });
await look("768", { viewport: { width: 768, height: 1024 } });
await look("360", { ...devices["iPhone 13"], viewport: { width: 360, height: 740 } }, { reduced: true });

console.log("checks:", checks);
console.log("errors:", errors.length ? errors : "none");
console.log("overflow:", bad.length ? bad : "none");
await br.close();
