// Phase 14b: the first open of «/» shows the entry once; «У меня уже есть аккаунт» brings a returning person straight
// home (no «Знакомство», no reminder sheet); Coach types and holds replies; language levels with meanings; the reveal
// stories with the mascot. Screens at 1440 and 390 (touch) plus 360 with reduced motion.
// Usage: node scripts/flow-entry.mjs   (dev server on :5173; screenshots in qa-shots/p14b)
import { chromium, devices } from "playwright";
import { mkdirSync } from "node:fs";

const B = process.env.BASE ?? "http://localhost:5173";
const out = "qa-shots/p14b";
mkdirSync(out, { recursive: true });
const br = await chromium.launch();
const errors = [];
const bad = [];
let checks = 0;
const must = (ok, what) => {
  checks++;
  if (!ok) errors.push("FAIL: " + what);
};

async function open(tag, opts, reduced = false) {
  const ctx = await br.newContext({ locale: "ru-RU", reducedMotion: reduced ? "reduce" : "no-preference", ...opts });
  const p = await ctx.newPage();
  p.on("console", (m) => m.type() === "error" && errors.push(`${tag} console: ${m.text()}`));
  p.on("pageerror", (e) => errors.push(`${tag} pageerror: ${e.message}`));
  const touch = !!opts.hasTouch;
  const click = (loc) => (touch ? loc.tap() : loc.click());
  const shot = (n) => p.screenshot({ path: `${out}/${tag}-${n}.png` });
  const over = async (where) => {
    const o = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    if (o > 0) bad.push(`${tag} ${where} overflow ${o}`);
  };
  return { ctx, p, click, shot, over };
}

/** Returning person: first open → entry → login → home with the path, once. */
async function returning(tag, opts) {
  const { ctx, p, click, shot, over } = await open(tag, opts);
  await p.goto(B + "/", { waitUntil: "networkidle" });
  must(await p.waitForURL(/\/start$/, { timeout: 5000 }).then(() => true, () => false), `${tag}: first open goes to the entry`);
  await p.waitForTimeout(1900);
  await shot("01-intro");
  await over("intro");
  await click(p.getByRole("button", { name: "У меня уже есть аккаунт" }));
  await p.getByLabel("Номер телефона").fill("7019998877");
  await click(p.getByRole("button", { name: "Получить код" }));
  for (const [i, d] of ["1", "2", "3", "4"].entries()) await p.getByLabel(`Цифра ${i + 1}`).fill(d);
  await p.waitForURL(B + "/");
  await p.waitForTimeout(800);
  must(await p.getByRole("link", { name: /Первая смена на ресепшне/ }).first().isVisible(), `${tag}: path is back after login`);
  await p.goto(B + "/path", { waitUntil: "networkidle" });
  await p.waitForTimeout(1300);
  must(!(await p.getByRole("dialog", { name: "Когда тебе удобно?" }).isVisible()), `${tag}: no reminder sheet for a returning person`);
  await p.goto(B + "/", { waitUntil: "networkidle" });
  must(!p.url().endsWith("/start"), `${tag}: second open stays home`);
  await shot("02-home-after-login");
  await ctx.close();
}

/** New person: Coach typing, the held reply, language levels; then the reveal from a finished portrait. */
async function fresh(tag, opts, reduced = false) {
  const { ctx, p, click, shot, over } = await open(tag, opts, reduced);
  await p.goto(B + "/start", { waitUntil: "networkidle" });
  await click(p.getByRole("button", { name: "Начать" }));
  await p.getByLabel("Номер телефона").fill("7011234567");
  await click(p.getByRole("button", { name: "Получить код" }));
  for (const [i, d] of ["4", "8", "1", "5"].entries()) await p.getByLabel(`Цифра ${i + 1}`).fill(d);
  await p.getByLabel("Имя", { exact: true }).fill("Айжан");
  await p.getByLabel("Год рождения").fill("2006");
  await click(p.getByText("Согласен(на) на обработку данных"));
  await click(p.getByRole("button", { name: "Дальше" }));
  if (!reduced) {
    await p.waitForTimeout(500);
    must(await p.getByLabel("Coach печатает").isVisible(), `${tag}: typing dots first`);
    await shot("03-typing");
  }
  await click(p.getByRole("button", { name: "Работаю", exact: true }));
  if (!reduced) {
    await p.waitForTimeout(450);
    must(await p.getByLabel("Coach печатает").isVisible(), `${tag}: Coach types the reply`);
    await p.waitForTimeout(1300);
    must(await p.getByText("Понял. Значит, есть с чем сравнивать.").isVisible(), `${tag}: reply shown`);
    await shot("04-reply");
    await p.waitForTimeout(800);
    must(await p.getByText("Понял. Значит, есть с чем сравнивать.").isVisible(), `${tag}: reply still on screen to read`);
  }
  await click(p.getByRole("button", { name: "Первая работа", exact: true }));
  await click(p.getByRole("button", { name: "Дальше" }));
  await click(p.getByRole("button", { name: "English", exact: true }));
  await click(p.getByRole("radio", { name: "Разговорный" }));
  must(await p.getByText("Объяснюсь с гостем, поддержу разговор").isVisible(), `${tag}: level meaning`);
  must((await p.getByRole("radio", { name: "Базовый" }).count()) === 1, `${tag}: levels named Базовый / Разговорный / Свободный`);
  await p.waitForTimeout(500);
  await shot("05-langs");
  await over("langs");

  // The reveal: skip the rest of «Знакомство».
  for (let k = 0; k < 8; k++) {
    const skip = p.getByRole("button", { name: "Пропустить", exact: true });
    if (!(await skip.isVisible().catch(() => false))) break;
    await click(skip);
    await p.waitForTimeout(300);
  }
  await p.getByRole("dialog", { name: "Твой портрет" }).waitFor({ timeout: 15000 });
  if (!reduced) {
    await p.waitForTimeout(1500);
    await shot("06-reveal-thinking");
    await p.waitForTimeout(1600);
    await shot("07-reveal-ready");
    must(await p.getByText("Айжан, готово.").isVisible(), `${tag}: the drop says it's ready`);
  }
  const nextStory = () => click(p.getByRole("button", { name: "Дальше", exact: true }));
  await nextStory();
  await p.waitForTimeout(2200);
  must(await p.getByText("За эти две минуты:").isVisible(), `${tag}: real counts story`);
  await shot("08-reveal-numbers");
  await nextStory();
  await p.waitForTimeout(2400);
  await shot("09-reveal-arch");
  await over("reveal");
  await p.keyboard.press("Escape");
  await p.waitForTimeout(1400);
  await shot("10-reveal-share");
  must(await p.getByRole("button", { name: "Выбрать направление" }).isVisible(), `${tag}: share card`);
  await ctx.close();
}

await returning("1440", { viewport: { width: 1440, height: 900 } });
await returning("390", { ...devices["iPhone 13"], viewport: { width: 390, height: 844 } });
await fresh("1440", { viewport: { width: 1440, height: 900 } });
await fresh("390", { ...devices["iPhone 13"], viewport: { width: 390, height: 844 } });
await fresh("360", { ...devices["iPhone 13"], viewport: { width: 360, height: 740 } }, true);

console.log("checks:", checks);
console.log("errors:", errors.length ? errors : "none");
console.log("overflow:", bad.length ? bad : "none");
await br.close();
