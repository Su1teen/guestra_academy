// «Один день на ресепшне»: the whole trial shift, once with mistakes and once perfectly, sources, resume after reload, finish.
// Usage: node scripts/flow-day.mjs   (dev server on :5173; screenshots in qa-shots/p21)
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const B = process.env.BASE ?? "http://localhost:5173";
const out = "qa-shots/p21";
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

  await scene("Начать смену", "start");
  for (const a of ["Да, номер же готов", "Время завтрака", "Поздние расходы"]) { if (a.startsWith("Да")) { await btn(a).waitFor(); await shot("guess"); } await click(btn(a)); }
  await scene("К стойке", "out");
  // swipe: keyboard on desktop, buttons on touch
  for (const yes of [true, false, wrong]) {
    await btn(yes ? "Экспресс" : "К стойке").waitFor();
    if (yes && !wrong) await shot("swipe");
    if (touch) await click(btn(yes ? "Экспресс" : "К стойке")); else await p.keyboard.press(yes ? "ArrowRight" : "ArrowLeft");
    const nx = p.getByRole("button", { name: /^(Следующий гость|Готово)$/ });
    await nx.waitFor(); await click(nx);
  }
  await verdict(!wrong, "swipe-done");
  await p.getByRole("heading", { name: "Что спросишь до оплаты?" }).waitFor(); await shot("bill");
  await click(p.getByRole("button", { name: wrong ? /Ничего, гость/ : /мини-бара/ }));
  await verdict(!wrong, "bill-done");
  const order = async (items) => { for (const x of items) await click(p.getByRole("group", { name: "Что дальше?" }).getByRole("button", { name: x })); };
  await p.getByRole("heading", { name: "Собери выезд по порядку" }).waitFor(); await shot("order");
  const o1 = ["Принять ключ, сказать горничным", "Проверить счёт с гостем", "Принять оплату, дать чек", "Вернуть депозит", "Попрощаться по имени"];
  await order(wrong ? [o1[0], o1[2], o1[1], o1[3], o1[4]] : o1);
  await verdict(!wrong, "order-done");
  await p.getByRole("heading", { name: "Хороший выезд — 5 минут" }).waitFor(); await shot("theory");
  // источник открывается и закрывается с клавиатуры
  await click(p.getByRole("button", { name: /FO-13/ }));
  await p.getByRole("dialog").getByText("Стандарт FO-13, версия 1.0", { exact: false }).waitFor(); await shot("source");
  await p.keyboard.press("Escape"); must((await p.getByRole("dialog").count()) === 0, `${tag} источник закрылся по Esc`);
  await click(btn("Дальше"));
  // место сохраняется после перезагрузки
  await btn("Встретить").filter({ visible: true }).waitFor(); await p.reload();
  await scene("Встретить", "ask");
  const slide = async (v) => { await p.getByRole("slider").fill(String(v)); await click(p.getByRole("button", { name: /^Предложить/ })); };
  await p.getByRole("slider").waitFor(); await shot("hours"); await slide(wrong ? 9 : 12); await verdict(!wrong, "hours-done");
  await click(p.getByRole("button", { name: /Узнаю у горничных/ })); await verdict(true, "wait");
  await p.getByRole("heading", { name: "Поставь самое позднее время" }).waitFor(); await slide(wrong ? 17 : 16); await verdict(!wrong, "late");
  await click(p.getByRole("button", { name: /предложить лобби/ })); await verdict(true, "busy");
  await click(btn("Дальше"));
  await scene("Заселять", "in");
  await order(["Поздороваться, узнать имя", "Найти бронь, сверить документ", "Проверить контакты, взять оплату", "Назначить номер, записать ключ", "Рассказать главное, отдать ключ", "Поставить «Проживает» в системе"]);
  await verdict(true, "in-order");
  await p.getByRole("heading", { name: /Одна фраза/ }).waitFor(); await shot("spot");
  await click(p.getByRole("button", { name: wrong ? /Завтрак с семи/ : /412/ })); await verdict(!wrong, "spot-done");
  for (const x of ["Где и когда завтрак", "Пароль от Wi-Fi", "Время выезда", wrong ? "Кто жил здесь раньше" : "Как найти лифт"]) await click(btn(x));
  await shot("pick"); await click(btn("Проверить")); await verdict(!wrong, "pick-done");
  await click(btn("Дальше"));
  await scene("Проверить себя", "end");
  const good = { "13:30": "Ничего или по карте гостя", "вслух": "Номер комнаты", "полчаса": "Подойти и сказать, как идут дела", "торопится": "Поздние расходы", "экспресс-выезд": "Согласие, почта и привязанная карта", "9:30": "Нет, доплатит 30% от ночи" };
  let missed = false, turns = 0;
  while (turns++ < 9) {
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
  must(turns === (wrong ? 8 : 7), `${tag} ошибка вернулась ровно один раз (${turns})`);
  await p.getByRole("heading", { name: "Первая смена позади" }).waitFor();
  await shot("finish");
  const dl = await p.locator("main dl").innerText();
  must(/До смены\s+1 из 3/.test(dl), `${tag} до смены 1 из 3: ${dl}`);
  must(/в конце\s+3 из 3/.test(dl), `${tag} после 3 из 3`);
  must(wrong ? /2 из 10|3 из 10/.test(dl) || /раза\s+\d+ из \d+/.test(dl) : /раза\s+(\d+) из \1/.test(dl), `${tag} с первого раза: ${dl}`);
  if (wrong) must(await p.getByText("Стоит перечитать: FO-08.").isVisible(), `${tag} что перечитать`);
  await click(btn("Да, моё"));
  const lesson = p.getByRole("button", { name: /Первый урок Академии/ });
  await lesson.waitFor(); await lesson.scrollIntoViewIfNeeded(); await shot("next");
  must((await p.evaluate(() => JSON.parse(localStorage.getItem("guestra-path")).state.active)).includes("fo"), `${tag} путь начат`);
  await click(lesson); await p.waitForURL(/\/learning\/lesson\/L06/); await p.getByRole("heading", { level: 1 }).waitFor();
  await ctx.close();
}
const all = [[1440, 900, { shots: true }], [390, 844, { touch: true, wrong: true, shots: true }], [1024, 768, {}], [768, 1024, { touch: true }], [360, 740, { touch: true, wrong: true }]];
await Promise.all(all.map((a) => run(...a).catch((e) => errors.push(`${a[0]}: ${e.message.split("\n").slice(0, 6).join(" | ")}`))));
await br.close();
console.log(`${checks} checks, ${errors.length} errors, ${bad.length} overflow`);
[...new Set([...errors, ...bad])].forEach((x) => console.log(" -", x));
process.exit(errors.length || bad.length ? 1 : 0);
