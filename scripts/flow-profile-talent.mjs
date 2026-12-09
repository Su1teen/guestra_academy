import { chromium } from "playwright";

const BASE = process.env.BASE || "http://localhost:5173";
const W = Number(process.env.W || 1440);

const b = await chromium.launch();
const page = await b.newPage({ viewport: { width: W, height: 900 } });
const errors = [];
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
page.on("pageerror", (e) => errors.push(e.message));

// 1. Edit personal & professional profile → Save → verify live CV update
await page.goto(`${BASE}/skills?tab=edit`, { waitUntil: "networkidle" });
await page.locator("label", { hasText: "Город" }).locator("input").fill("Астана");
await page.getByRole("button", { name: "Сохранить профиль и обновить CV" }).click();
await page.getByRole("status").waitFor({ timeout: 3000 });

await page.getByRole("tab", { name: /Моё CV/i }).click();
const cvText = await page.locator("main").innerText();
if (!cvText.includes("Астана")) throw new Error("CV did not reflect updated city");
if (!cvText.includes("ПРОФИЛЬ КОМПЕТЕНЦИЙ")) throw new Error("CV missing competency block");

// 2. Verify learner appears live in Talent directory & test overlaid hexagon comparison
await page.goto(`${BASE}/talent`, { waitUntil: "networkidle" });
const talentText = await page.locator("main").innerText();
if (!talentText.includes("Алия Муратова") || !talentText.includes("Ваш профиль")) {
  throw new Error("Current learner missing in /talent");
}
await page.getByRole("button", { name: "Сравнить кандидатов" }).click();
const compareText = (await page.locator("main").innerText()).toLowerCase();
if (!compareText.includes("сравнение по 6 компетенциям") || !compareText.includes("сильнее в:")) {
  throw new Error("Talent comparison panel did not render");
}
await page.getByRole("button", { name: "Поменять кандидатов местами" }).click();

// 3. Open candidate profile, invite to interview, check Competencies & Rating tab
await page.goto(`${BASE}/talent/cand-01`, { waitUntil: "networkidle" });
await page.getByRole("button", { name: "Пригласить на интервью" }).click();
await page.getByRole("button", { name: "Отправить приглашение" }).click();
await page.getByRole("status").waitFor({ timeout: 3000 });

await page.getByRole("tab", { name: /Компетенции и рейтинг/i }).click();
const analyticsText = await page.locator("main").innerText();
if (!analyticsText.includes("892") || !analyticsText.includes("Рейтинг и балльная система")) {
  throw new Error("Candidate competency/rating tab missing expected content");
}

// 4. Switch to Manager → upload SOP → open template course editor
await page.goto(`${BASE}/settings`, { waitUntil: "networkidle" });
await page.getByRole("radio", { name: /Руководитель/ }).click();
await page.goto(`${BASE}/business/content?tab=sops`, { waitUntil: "networkidle" });
await page.getByPlaceholder("Например: Стандарт встречи VIP-гостя").fill("Стандарт ночного аудита смены");
await page.getByRole("button", { name: "Загрузить SOP в базу" }).click();
await page.getByRole("status").waitFor({ timeout: 3000 });
await page.goto(`${BASE}/business/content?tab=templates`, { waitUntil: "networkidle" });
await page.getByRole("link", { name: "Использовать шаблон" }).first().click();
await page.waitForTimeout(300);
const titleVal = await page.locator("#f1").inputValue();
if (!titleVal || titleVal.length < 5) throw new Error("Course template did not prefill lesson editor");

console.log("flow-profile-talent: OK · errors:", errors.length ? errors.join(" | ") : "none");
await b.close();
if (errors.length) process.exit(1);
