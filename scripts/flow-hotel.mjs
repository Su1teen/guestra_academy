// «Мой отель», три дела недели, улица друзей, картинка для сторис, праздник нового этажа, подготовка → отклик → репетиция.
import { chromium } from "playwright";
import { seed } from "./tour-seed.mjs";
const B = process.env.BASE ?? "http://localhost:5173", out = "qa-shots/p23";
const br = await chromium.launch(); const errors = []; let checks = 0;
const must = (ok, w) => { checks++; if (!ok) errors.push("FAIL: " + w); };
const now = Date.now();
const rhythm = (n) => JSON.stringify({ state: { startedAt: now - 9e8, goal: 3, cases: Object.fromEntries(Array.from({ length: n }, (_, i) => [`x${i}`, { choice: 0, at: now - 6e8 }])), log: [{ kind: "case", ref: "a", at: now }, { kind: "case", ref: "b", at: now }, { kind: "case", ref: "c", at: now }, { kind: "lesson", ref: "L1", at: now }, { kind: "lesson", ref: "L2", at: now }, { kind: "simulation", ref: "S", at: now }, { kind: "task", ref: "T", at: now }] }, version: 1 });
await Promise.all([[1440, 900], [390, 844], [360, 740]].map(async ([w, h]) => {
  const touch = w < 500;
  const c = await br.newContext({ viewport: { width: w, height: h }, locale: "ru-RU", hasTouch: touch, isMobile: touch, acceptDownloads: true, reducedMotion: w === 360 ? "reduce" : "no-preference" });
  await c.addInitScript((s) => { for (const k in s) if (!localStorage.getItem(k)) localStorage.setItem(k, s[k]); }, { ...seed, "guestra-rhythm": rhythm(9), "guestra-friends": JSON.stringify({ state: { friends: ["pr1", "pr2", "pr3"], privacy: { path: true, weeks: true, archetype: false, hidden: false }, respects: [], asked: [], marksSeen: ["cases:1", "cases:2", "weeks:1", "irl:1", "path:1", "practice:1"], windowsSeen: 11, recapsSeen: [], archetypeHistory: [], deedsKept: [] }, version: 1 }) });
  const p = await c.newPage(); p.setDefaultTimeout(9000);
  p.on("pageerror", (e) => errors.push(`${w}: ${e.message}`)); p.on("console", (m) => m.type() === "error" && errors.push(`${w}: ${m.text()}`));
  const shot = (n, full) => p.screenshot({ path: `${out}/hotel-${w}-${n}.png`, fullPage: !!full });
  const fits = async (n) => must((await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0, `${w} ${n}: без горизонтальной прокрутки`);
  try {
    await p.goto(B + "/progress");
    const n = Number(/Горит (\d+)/.exec(await p.getByRole("heading", { name: /^Горит \d+ ок/ }).innerText())[1]);
    must(n >= 15, `${w}: окна считаются из дел (${n})`);
    const cel = p.getByRole("dialog", { name: /^Этаж \d+ готов/ });
    must(await cel.waitFor().then(() => true, () => false), `${w}: новый этаж празднуется`);
    await p.waitForTimeout(700); await shot("floor");
    await cel.getByRole("button", { name: "Отлично" }).click(); await cel.waitFor({ state: "hidden" });
    must(await p.getByRole("heading", { name: /Три дела сделаны/ }).isVisible(), `${w}: дела недели закрыты`);
    await p.waitForTimeout(1500); await shot("progress", true); await fits("progress");
    await p.reload(); await p.getByRole("heading", { name: /^Горит/ }).waitFor(); await p.waitForTimeout(900);
    must((await cel.count()) === 0, `${w}: этаж празднуется один раз`);
    if (w === 1440) { const [d] = await Promise.all([p.waitForEvent("download"), p.getByRole("button", { name: "Показать друзьям" }).click()]); await d.saveAs(`${out}/story.png`); checks++; }
    // подготовка уходит вместе с откликом
    await p.goto(B + "/talent?tab=match");
    await p.locator("[data-top-match]").getByRole("button", { name: "Откликнуться" }).first().click();
    const dlg = p.getByRole("dialog");
    must(/подготовку/.test(await dlg.locator("summary").innerText()), `${w}: сразу видно, что увидит компания`); await dlg.locator("summary").click();
    must(await dlg.getByLabel(/Приложить подготовку/).isChecked(), `${w}: подготовка видна до отправки`);
    await p.waitForTimeout(400); await shot("apply");
    await dlg.getByRole("button", { name: "Отправить отклик" }).click();
    await p.getByRole("dialog", { name: "Отклик отправлен" }).waitFor(); await p.waitForTimeout(600); await shot("sent");
    const app = await p.evaluate(() => JSON.parse(localStorage.getItem("guestra-academy-demo")).state.applications.at(-1));
    must(app.prep?.length > 0 && !/%/.test(app.prep.join()), `${w}: в отклике факты без процентов`);
    must(!app.revealed, `${w}: без резюме имя скрыто`);
    await p.getByRole("link", { name: "Отрепетировать интервью" }).click();
    for (const [q, bad, good] of [["about", "Я просто хочу деньги.", "Меня зовут Дана, учусь в колледже на гостиничном деле. Работаю в кофейне и люблю, когда гости возвращаются, поэтому хочу работать на ресепшне."], ["case", "Подождите в лобби.", "Понимаю, что ждать неприятно. Я узнаю у горничных срок и вернусь через десять минут."], ["story", "", "Однажды на практике приехала группа раньше времени. Я нашла свободные номера и раздала чай, в итоге все заселились за час и сказали спасибо."]]) {
      const t = p.getByLabel("Твой ответ");
      if (bad) { await t.fill(bad); await p.getByRole("button", { name: "Проверить ответ" }).click(); await p.getByText("Можно усилить").waitFor(); if (q === "about") { await p.waitForTimeout(500); await shot("rehearse", true); } }
      await t.fill(good); await p.getByRole("button", { name: "Проверить ответ" }).click();
      must(await p.getByText("Есть всё главное").waitFor().then(() => true, () => false), `${w}: ${q} — хороший ответ принят`);
      await p.getByRole("button", { name: /^(Следующий вопрос|Закончить)$/ }).click();
    }
    await p.getByRole("heading", { name: "Репетиция позади" }).waitFor(); await fits("rehearse");
    await p.getByRole("button", { name: "К вакансии" }).click();
    await p.getByRole("heading", { name: "Подготовься к этой вакансии" }).scrollIntoViewIfNeeded(); await p.waitForTimeout(400); await shot("vacancy"); await fits("vacancy");
    await p.goto(B + "/friends"); await p.getByRole("heading", { name: "Твоя улица" }).waitFor(); await fits("friends"); await shot("friends");
    // Компания видит подготовку в досье: тот же отклик, вакансия отеля академии.
    await p.goto(B + "/settings");
    await p.evaluate(() => { const k = "guestra-academy-demo", d = JSON.parse(localStorage.getItem(k)); const last = d.state.applications.at(-1); d.state.applications.push({ ...last, id: "flow-prep", vacancyId: "vac-01" }); localStorage.setItem(k, JSON.stringify(d)); });
    await p.reload(); await p.getByRole("radio", { name: /Руководитель/ }).click();
    await p.goto(B + "/talent/candidate/cand-learner?vacancy=vac-01");
    must(await p.getByRole("heading", { name: "Подготовка в Guestra" }).waitFor().then(() => true, () => false), `${w}: досье показывает подготовку`);
    must(!(await p.locator("main").innerText()).includes("Алия Муратова"), `${w}: имя в досье скрыто`);
    await fits("dossier"); await shot("dossier", true);
  } catch (e) { errors.push(`${w}: ${e.message.split("\n").slice(0, 5).join(" | ")}`); await shot("FAIL"); }
  await c.close();
}));
await br.close(); console.log(`${checks} checks, ${errors.length} errors`); [...new Set(errors)].forEach((e) => console.log(" -", e)); process.exit(errors.length ? 1 : 0);
