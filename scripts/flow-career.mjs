// «Путь»: направление → точка А → этапы → точка Б. BASE=http://localhost:5173 node scripts/flow-career.mjs
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
const B = process.env.BASE ?? "http://localhost:5173";
const out = "qa-shots/career"; mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
let checks = 0; const errors = [];
const shot = (p, width) => p.screenshot({ path: `${out}/progress-${width}.png`, fullPage: true });
const must = (ok, msg) => { checks++; if (!ok) errors.push(msg); };
for (const width of [1440, 1024, 768, 390, 360]) {
  const c = await browser.newContext({ viewport: { width, height: width < 500 ? 800 : 900 }, reducedMotion: "reduce", locale: "ru-RU", colorScheme: width === 1024 ? "dark" : "light" });
  await c.addInitScript(() => {
    if (localStorage.getItem("guestra-path")) return;
    localStorage.setItem("guestra-first-open", "1");
    localStorage.setItem("guestra-path", JSON.stringify({ state: { account: { name: "Тест", consentEmployers: false, at: new Date().toISOString() }, active: [], paused: {}, marks: {} }, version: 1 }));
  });
  const p = await c.newPage();
  p.on("pageerror", (e) => errors.push(`${width}: ${e.message}`));
  p.on("console", (m) => m.type() === "error" && errors.push(`${width}: ${m.text()}`));
  const over = async (tag) => must(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${width}: overflow ${tag}`);
  await p.goto(B + "/path", { waitUntil: "networkidle" });
  const map = p.getByRole("list", { name: "Этапы до точки Б" });
  await map.waitFor();
  const dir = p.getByRole("combobox", { name: "Направление" });
  const panel = p.getByRole("region", { name: "Выбранный этап" });
  must(await p.getByRole("heading", { level: 2, name: "Менеджер фронт-офиса" }).isVisible(), `${width}: point B for reception`);
  must((await map.locator("li").count()) === 17, `${width}: seventeen milestones`);
  must((await map.getByRole("button").count()) === 4, `${width}: three next steps and eGov/Enbek open, the rest blurred`);
  must(await panel.getByText("Ты здесь").isVisible(), `${width}: current step in the panel`);
  await p.screenshot({ path: `${out}/path-${width}.png`, fullPage: true });
  await over("reception");
  // eGov and Enbek are shown from the start and lead to the consent screen
  await map.getByRole("button", { name: /eGov и Enbek/ }).click();
  await panel.getByRole("link", { name: "Выбрать" }).click();
  await p.waitForURL(/\/documents/);
  await p.getByRole("heading", { level: 1 }).waitFor();
  await p.screenshot({ path: `${out}/documents-${width}.png`, fullPage: true });
  await over("documents");
  checks++;
  await p.goto(B + "/path", { waitUntil: "networkidle" });
  await map.waitFor();
  // pick the next step with the keyboard
  await map.getByRole("button").nth(1).focus(); await p.keyboard.press("Enter");
  must(await panel.getByRole("heading", { name: "Резюме" }).isVisible(), `${width}: keyboard pick`);
  await dir.selectOption("housekeeping");
  must(await p.getByRole("heading", { level: 2, name: "Менеджер хаускипинга" }).isVisible(), `${width}: point B follows direction`);
  await over("housekeeping");
  // choose direction → its tasks
  await dir.selectOption("banquet");
  await p.evaluate(() => {
    // the five app steps done: the next milestone is the first shift of the direction
    localStorage.setItem("guestra-day", JSON.stringify({ state: { at: 1, doneAt: new Date().toISOString() }, version: 0 }));
  });
  await p.goto(B + "/path/tree", { waitUntil: "networkidle" });
  await p.goto(B + "/path", { waitUntil: "networkidle" });
  await dir.selectOption("banquet");
  await over("banquet");
  // five app steps done → the map moves on; a ladder mark opens the next node
  await p.evaluate(() => {
    const x = JSON.parse(localStorage.getItem("guestra-path"));
    ["career:banquet:2:1", "career:banquet:2:2"].forEach((id) => (x.state.marks[id] = { at: new Date().toISOString() }));
    localStorage.setItem("guestra-path", JSON.stringify(x));
  });
  await p.reload({ waitUntil: "networkidle" });
  await dir.selectOption("banquet");
  must((await map.getByRole("button").count()) > 3, `${width}: progress opens more of the map`);
  const marked = map.getByRole("button", { name: /Накрывать зал/ });
  await marked.click();
  await panel.getByRole("button", { name: "Снять отметку" }).click();
  must(await panel.getByRole("button", { name: "Уже умею" }).count() <= 1, `${width}: unmark from the panel`);
  await shot(p, width);
  // the first shift leads to the direction tasks
  const shift = map.getByRole("button", { name: /Первое мероприятие/ });
  if (await shift.count()) {
    await shift.click();
    await panel.getByRole("button", { name: "Выбрать это направление" }).click();
    await p.getByRole("heading", { level: 1, name: /Первая цель:/ }).waitFor({ timeout: 8000 });
    checks++;
  }
  await c.close();
}
await browser.close();
console.log(`${checks} checks, ${errors.length} errors`);
errors.forEach((e) => console.log(e));
process.exit(errors.length ? 1 : 0);
