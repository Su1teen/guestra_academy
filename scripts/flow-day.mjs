// «Один день во фронт-офисе»: the whole trial shift, once with mistakes and once perfectly, sources, resume after reload, finish.
// Usage: node scripts/flow-day.mjs   (dev server on :5173; screenshots in qa-shots/p23)
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const B = process.env.BASE ?? "http://localhost:5173";
const out = "qa-shots/p23";
mkdirSync(out, { recursive: true });
const br = await chromium.launch();
const errors = [], bad = [];
let checks = 0;
const must = (ok, what) => { checks++; if (!ok) errors.push("FAIL: " + what); };
const path = { state: { account: { login: "79990000000", channel: "phone", createdAt: "2026-12-22T00:00:00Z" }, active: [], portrait: { name: "Дана" } }, version: 1 };

async function run(w, h, { touch = false, wrong = false, shots = false, dark = false } = {}) {
  const ctx = await br.newContext({ locale: "ru-RU", reducedMotion: shots ? "no-preference" : "reduce", viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch, colorScheme: dark ? "dark" : "light" });
  const p = await ctx.newPage(); p.setDefaultTimeout(8000);
  const tag = `${w}${dark ? "d" : ""}`;
  p.on("console", (m) => m.type() === "error" && errors.push(`${tag} console: ${m.text()}`));
  p.on("pageerror", (e) => errors.push(`${tag} pageerror: ${e.message}`));
  const click = (l) => (touch ? l.tap() : l.click());
  let n = 0;
  const shot = async (name) => {
    const o = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    if (o > 0) bad.push(`${tag} ${name} overflow ${o}`);
    if (shots) { await p.waitForTimeout(750); await p.screenshot({ path: `${out}/day-${tag}-${String(n++).padStart(2, "0")}-${name}.png` }); }
  };
  await p.addInitScript(([k, v]) => { if (!localStorage.getItem(k)) localStorage.setItem(k, v); }, ["guestra-path", JSON.stringify(path)]);
  await p.goto(B + "/day/fo");
  const btn = (name, exact = true) => p.getByRole("button", { name, exact });
  const scene = async (cta, name) => { await btn(cta).filter({ visible: true }).waitFor(); await shot(name); await click(btn(cta).filter({ visible: true })); };
  const verdict = async (ok, name) => { await p.getByRole("status").getByText(ok ? "Верно" : "Почти", { exact: true }).waitFor(); await shot(name); await click(p.getByRole("status").getByRole("button", { name: "Дальше" })); };

  const read = async (n, name) => {
    for (let i = 1; i <= n; i++) {
      await p.getByRole("img", { name: `Страница ${i} из ${n}` }).waitFor();
      await shot(`${name}-${i}`);
      await click(btn(i === n ? "Понятно" : "Дальше"));
    }
  };
  // Ролик не грузится, пока не нажали: до этого YouTube не получает ни одного запроса.
  const video = async (name, play) => {
    await p.getByRole("heading", { name: "О чём ролик" }).waitFor();
    must((await p.locator("iframe").count()) === 0, `${tag} ${name}: ролик не грузится сам`);
    await shot(name);
    if (play) { await click(p.getByRole("button", { name: /^Смотреть ролик/ })); must((await p.locator("iframe").getAttribute("src")).includes("youtube-nocookie.com/embed/"), `${tag} ${name}: плеер открылся`); }
    await click(btn("Дальше"));
  };
  const has = async (t) => { await p.getByText(t, { exact: false }).first().waitFor(); checks++; };

  await scene("Начать смену", "start");
  await btn("Погоду и такси").waitFor(); await shot("guess"); await click(btn(wrong ? "Погоду и такси" : "Поздние расходы"));

  // выезд
  await p.getByRole("heading", { name: "Оформи выезд" }).waitFor(); await shot("pms-out-0");
  if (wrong) { await click(p.getByRole("button", { name: /^308/ })); await has("Имя то же, а номер другой"); await shot("pms-out-miss"); }
  await click(p.getByRole("button", { name: /^208/ }));
  must(await btn("Открыть счёт").isDisabled(), `${tag} без ключа и горничных счёт закрыт`);
  await click(btn("Отключить ключ")); await click(btn("Написать горничным")); await shot("pms-out-1"); await click(btn("Открыть счёт"));
  if (wrong) { await click(p.getByRole("button", { name: /^308/ })); await has("Это расход из 308"); }
  await click(p.getByRole("button", { name: /^208.*Завтрак/ })); await has("95 500"); await shot("pms-out-2");
  await click(btn("Гость согласен со счётом"));
  await click(btn("Чек")); await click(btn("Счёт-фактура для компании")); await shot("pms-out-3"); await click(btn("Провести оплату картой"));
  if (wrong) { await click(p.getByRole("radio", { name: "Выехал" })); await has("Сначала депозит"); }
  await click(p.getByRole("button", { name: /Вернуть депозит/ })); await click(p.getByRole("radio", { name: "Выехал" }));
  await verdict(!wrong, "pms-out-done");

  // ролик владельца открывается прямо здесь
  await p.getByRole("heading", { name: "Гость меняет планы" }).waitFor(); await shot("v-move");
  must((await p.locator("video, iframe").count()) === 0, `${tag} v-move: ролик не грузится сам`);
  await click(p.getByRole("button", { name: "Смотреть ролик, 2:28" }));
  await p.waitForFunction(() => { const v = document.querySelector("video"); return v && v.readyState >= 1 && Math.round(v.duration) === 148; }); checks++;
  await shot("v-move-play"); await click(btn("Дальше"));

  // перенос брони и поздний выезд
  await p.getByRole("heading", { name: "Перенеси бронь" }).waitFor(); await shot("pms-move-0");
  await click(btn("Новые даты: 12–14 декабря"));
  if (wrong) { await click(btn("Начать с дат")); await has("Есть ещё одна просьба"); }
  await click(btn("Выезд 14-го в 16:00")); await click(btn("Начать с дат"));
  await p.getByRole("group", { name: "Свободные номера" }).waitFor(); await shot("pms-move-1");
  if (wrong) { await click(p.getByRole("button", { name: /^301/ })); await has("одна из двух ночей занята"); }
  await click(p.getByRole("button", { name: /^304/ }));
  await p.getByRole("group", { name: "Осталось доплатить" }).waitFor(); await shot("pms-move-2"); await click(btn("70 000 ₸"));
  await click(p.getByRole("radio", { name: "Менеджер смены" })); await click(p.getByRole("radio", { name: "Сегодня до 12:00" })); await shot("pms-move-3"); await click(btn("Поставить задачу"));
  await p.getByRole("group", { name: "Ответ гостю" }).waitFor(); await shot("pms-move-4"); await click(p.getByRole("button", { name: /Даты поменяли/ }));
  await verdict(!wrong, "pms-move-done");
  await read(4, "out"); await read(3, "fo"); await video("v-start", w === 1024);

  // место сохраняется после перезагрузки
  await btn("К стойке").filter({ visible: true }).waitFor(); await p.reload();
  await scene("К стойке", "in");
  await click(btn("Номер комнаты"));
  await read(4, "in");

  // заезд
  await p.getByRole("heading", { name: "Засели гостью" }).waitFor(); await shot("pms-in-0");
  if (wrong) { await click(p.getByRole("button", { name: /^Ким Аслан/ })); await has("Однофамильцев"); }
  await click(p.getByRole("button", { name: /^Ким Алина/ }));
  await click(btn("Спросить почту")); await shot("pms-in-1"); await click(btn("Данные верны"));
  for (let i = 0; i < 4; i++) await click(btn("Больше"));
  await shot("pms-in-2"); await click(btn("Заблокировать на карте"));
  await p.getByRole("group", { name: "Карта номеров" }).waitFor(); await shot("pms-in-3");
  await click(p.getByRole("button", { name: /^512/ })); await shot("pms-in-4");
  await click(btn("Записать ключ"));
  await click(p.getByRole("radio", { name: "Проживает" })); await verdict(true, "pms-in-done"); await video("v-care");

  await read(2, "time");
  await p.getByRole("slider").waitFor(); await shot("hours");
  await p.getByRole("slider").fill(String(wrong ? 18 : 16)); await click(p.getByRole("button", { name: /^Предложить/ })); await verdict(!wrong, "hours-done");
  // источник открывается и закрывается с клавиатуры
  await btn("Согласиться, а новый гость подождёт").waitFor(); await shot("choice");
  await click(p.getByRole("button", { name: /предложить лобби/ }));
  await click(p.getByRole("button", { name: /FO-14/ }));
  await p.getByRole("dialog").getByText("Стандарт FO-14, версия 1.0", { exact: false }).waitFor(); await shot("source");
  await p.keyboard.press("Escape"); must((await p.getByRole("dialog").count()) === 0, `${tag} источник закрылся по Esc`);
  await verdict(true, "busy");
  await video("v-wow");
  const good = { "вслух": "Номер комнаты", "полчаса": "Подойти и сказать, как идут дела", "торопится": "Поздние расходы" };
  let missed = false, turns = 0;
  while (turns++ < 6) {
    const h1 = p.getByRole("heading", { level: 1 });
    await h1.waitFor();
    const t = await h1.innerText();
    if (t.includes("Первая смена")) break;
    const key = Object.keys(good).find((k) => t.includes(k));
    must(!!key, `${tag} знакомый вопрос: ${t}`);
    if (wrong && !missed && key === "полчаса") { missed = true; await click(p.getByRole("button", { name: /Попросить её зайти/ })); await p.getByText("Почти", { exact: true }).waitFor(); await click(btn("Понятно, вернусь к этому")); }
    else { await click(p.getByRole("button", { name: good[key], exact: false }).first()); if (turns === 1) await shot("final"); await click(p.getByRole("status").getByRole("button", { name: "Дальше" })); }
    await p.waitForFunction((x) => document.querySelector("h1")?.textContent !== x, t);
  }
  must(turns === (wrong ? 5 : 4), `${tag} ошибка вернулась ровно один раз (${turns})`);
  await p.getByRole("heading", { name: "Первая смена позади" }).waitFor();
  await shot("finish");
  const dl = await p.locator("main dl").innerText();
  must(new RegExp(`До смены\\s+${wrong ? 1 : 2} из 2`).test(dl), `${tag} до смены: ${dl}`);
  must(/в конце\s+2 из 2/.test(dl), `${tag} после 2 из 2`);
  must(new RegExp(`раза\\s+${wrong ? 2 : 5} из 5`).test(dl), `${tag} с первого раза: ${dl}`);
  must(await p.getByRole("img", { name: /горит \d+ ок/ }).isVisible(), `${tag} отель виден`);
  must((await p.evaluate(() => localStorage.getItem("guestra-rhythm") ?? "")).includes("day-fo"), `${tag} смена засчитана в неделю`);
  if (shots) { await p.getByRole("heading", { name: "В твоём отеле зажглось окно" }).scrollIntoViewIfNeeded(); await p.waitForTimeout(900); await shot("hotel"); }
  if (wrong) must(await p.getByText("Стоит перечитать: FO-08.").isVisible(), `${tag} что перечитать`);
  await click(btn("Да, моё"));
  const lesson = p.getByRole("button", { name: /Дальше, к работе/ });
  await lesson.waitFor(); await lesson.scrollIntoViewIfNeeded(); await shot("next");
  must((await p.evaluate(() => JSON.parse(localStorage.getItem("guestra-path")).state.active)).includes("fo"), `${tag} путь начат`);
  await click(lesson); await p.waitForURL(/\/next\?after=day/);
  await p.getByRole("heading", { name: "Хочешь открыть больше вакансий?" }).waitFor(); await shot("next-docs");
  await click(btn("Выбрать")); await p.waitForURL(/\/documents/); await click(p.getByRole("link", { name: "Дальше без справок" }));
  await p.getByRole("heading", { name: "Осталось выбрать работу" }).waitFor(); await has("Можно и без справок"); await shot("next-jobs");
  await click(btn("Смотреть вакансии")); await p.waitForURL(/\/talent\?tab=match/);
  await ctx.close();
}
const all = [[1440, 900, { shots: true }], [390, 844, { touch: true, wrong: true, shots: true }], [1024, 768, {}], [768, 1024, { touch: true }], [360, 740, { touch: true, wrong: true }]];
await Promise.all(all.map((a) => run(...a).catch((e) => errors.push(`${a[0]}: ${e.message.split("\n").slice(0, 6).join(" | ")}`))));
await br.close();
console.log(`${checks} checks, ${errors.length} errors, ${bad.length} overflow`);
[...new Set([...errors, ...bad])].forEach((x) => console.log(" -", x));
process.exit(errors.length || bad.length ? 1 : 0);
