// Переключатель языка: английский по умолчанию, EN→RU→EN на всех видах шапки, данные и адрес сохраняются.
// BASE=http://localhost:4173 node scripts/check-switch.mjs
import { chromium } from "playwright";
const B = process.env.BASE ?? "http://localhost:4173";
const b = await chromium.launch();
const errors = []; let checks = 0;
const must = (ok, m) => { checks++; if (!ok) errors.push(m); };
for (const [w, h] of [[1440, 900], [390, 800]]) {
  const c = await b.newContext({ viewport: { width: w, height: h }, locale: "ru-RU" });
  const p = await c.newPage();
  p.on("pageerror", (e) => errors.push(`${w}: ${e.message}`));
  const lang = () => p.evaluate(() => document.documentElement.lang);
  await p.goto(B + "/", { waitUntil: "networkidle" });
  must(p.url().endsWith("/start") && (await lang()) === "en", `${w}: первый вход на английском`);
  await p.getByRole("button", { name: "Русский" }).click();
  await p.waitForLoadState("networkidle"); await p.waitForTimeout(1500);
  must((await lang()) === "ru" && /[а-я]{3}/.test(await p.locator("body").innerText()), `${w}: /start на русском`);
  await p.getByRole("button", { name: "English" }).click();
  await p.waitForLoadState("networkidle"); await p.waitForTimeout(500);
  await p.evaluate(() => localStorage.setItem("guestra-first-open", "1"));
  const sw = async (to) => {
    if (w < 1024) { await p.getByRole("button", { name: /^(Language|Язык): / }).click(); await p.getByRole("menuitemradio", { name: to }).click(); }
    else await p.getByRole("button", { name: to }).click();
    await p.waitForTimeout(1200); await p.waitForLoadState("networkidle");
  };
  // своё сообщение и ответ Coach переживают смену языка
  await p.goto(B + "/adaptation/early", { waitUntil: "networkidle" });
  await p.locator("textarea").fill("Sorry, let me check the room status and take your luggage"); await p.keyboard.press("Enter"); await p.waitForTimeout(600);
  await p.goto(B + "/talent?tab=all", { waitUntil: "networkidle" });
  const n = (await p.locator("main").innerText()).match(/(\d+) jobs/)?.[1];
  await sw("Русский");
  must((await lang()) === "ru" && p.url().includes("/talent?tab=all"), `${w}: тот же адрес на русском ${p.url()}`);
  const ru = await p.locator("main").innerText();
  must(new RegExp(`${n} ваканс`).test(ru), `${w}: те же ${n} вакансий`);
  await p.goto(B + "/skills", { waitUntil: "networkidle" });
  must(/Алия Муратова/.test(await p.locator("main").innerText()), `${w}: профиль на русском`);
  must(/^Guestra/.test(await p.title()) || (await p.title()).includes("Guestra"), `${w}: заголовок ${await p.title()}`);
  await sw("English");
  must(/Aliya Muratova/.test(await p.locator("main").innerText()), `${w}: профиль снова на английском`);
  must(!/[А-Яа-я]/.test(await p.locator("main").innerText()), `${w}: русского не осталось`);
  await p.reload({ waitUntil: "networkidle" });
  must((await lang()) === "en", `${w}: выбор сохраняется`);
  await c.close();
}
await b.close();
console.log(`checks ${checks}, errors ${errors.length}\n${errors.join("\n")}`);
