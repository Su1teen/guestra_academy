// Exams through the shared attempt shell: E01 (S03), E04 (S04), E03 → E05 (S01 + S02 CRM + S06).
import { chromium } from "playwright";
import { mkdirSync, readFileSync } from "node:fs";
const BASE = process.env.BASE ?? "http://localhost:5173";
const W = Number(process.env.W ?? 1440);
const out = `qa-shots/flow-exams-${W}`; mkdirSync(out, { recursive: true });
// correct options parsed from the fixture (test helper only)
const src = readFileSync("src/data/questions.ts", "utf8");
const correct = {};
for (const m of src.matchAll(/id: "(Q\d+)"[\s\S]*?options: \[([\s\S]*?)\],\n/g)) correct[m[1]] = [...m[2].matchAll(/o\("(\w)", "([^"]+)", true\)/g)].map((x) => x[2]);
const b = await chromium.launch();
// The first open of «/» shows the entry; these checks start from an existing device.
{
  const nc = b.newContext.bind(b);
  b.newContext = async (o) => {
    const c = await nc(o);
    await c.addInitScript(() => localStorage.setItem("guestra-first-open", "1"));
    return c;
  };
  b.newPage = async (o) => (await b.newContext(o)).newPage();
}
const page = await (await b.newContext({ viewport: { width: W, height: W < 768 ? 844 : 900 }, locale: "ru-RU" })).newPage();
const errs = []; page.on("console", (m) => m.type() === "error" && errs.push(m.text())); page.on("pageerror", (e) => errs.push(e.message));
const shot = (n) => page.screenshot({ path: `${out}/${n}.png` });
const dlg = () => page.getByRole("dialog", { name: /^Экзамен/ });
const say = async (t) => { const box = page.getByPlaceholder("Напишите ответ гостю своими словами…"); await box.fill(t); await box.press("Enter"); await page.waitForTimeout(900); };
const confirmFinish = async () => page.getByRole("alertdialog").or(page.getByRole("dialog").last()).getByRole("button", { name: "Завершить и оценить" }).click();

async function answerQuestions() {
  for (let i = 0; i < 6; i++) {
    const legend = await dlg().locator("legend").first().innerText().catch(() => "");
    const qid = Object.keys(correct).find((k) => legend.includes(src.match(new RegExp(`id: "${k}",\\s*prompt: "([^"]+)"`))?.[1] ?? "@@"));
    if (!qid) return;
    for (const text of correct[qid]) await dlg().getByLabel(text, { exact: true }).check();
    await dlg().getByRole("button", { name: /Далее|К обзору/ }).click();
  }
}
async function startExam(id) {
  await page.goto(`${BASE}/assessment/${id}`);
  await page.getByRole("button", { name: /Начать попытку|Продолжить попытку|Пересдать/ }).click(); await page.waitForTimeout(200);
}
async function submit(name) {
  await dlg().getByRole("button", { name: /Далее|К обзору/ }).click().catch(() => {});
  await shot(`${name}-review`);
  await dlg().getByRole("button", { name: "Отправить попытку" }).click();
  await page.getByRole("button", { name: "Отправить", exact: true }).click(); await page.waitForTimeout(300);
  await page.screenshot({ path: `${out}/${name}-result.png`, fullPage: true });
  const t = await page.locator("main").innerText();
  console.log(name, t.match(/(Экзамен сдан|Не сдано[^\n]*|Требуется проверка[^\n]*)/)?.[1], "·", t.match(/\n(\d+(?:,\d)?)\n\/ 100/)?.[1]);
}
const startPart = async () => { await dlg().getByRole("button", { name: "Начать практическую часть" }).click(); await page.waitForTimeout(200); };
const S01 = ["Здравствуйте, Ольга! Понимаю, как это неприятно, извините за неудобство. Подскажите, пожалуйста, номер бронирования?", "Спасибо. Сейчас проверю бронирование BK-104.", "Вижу, вид на озеро оплачен. Могу предложить переезд в номер 418 с видом на озеро, он будет готов в 14:00. Вам удобно?", "Отлично, переезд в 14:00, я зафиксирую в системе и сообщу, если что-то изменится."];

await page.goto(BASE + "/"); await page.evaluate(() => localStorage.clear());
async function s02() {
for (const l of ["Добрый день! Конечно, проверю условия и доступность. Подскажите номер бронирования.", "Спасибо, сейчас проверю бронь.", "На 21–23 декабря есть номер, стоимость выше на 20 000 ₸. Можно сохранить прежнюю цену при заезде 22 декабря. Какой вариант подходит?"]) await say(l);
await dlg().getByRole("tab", { name: /Учебная CRM/ }).click();
await dlg().getByLabel(/21–23 декабря/).check(); await dlg().getByLabel(/Гость подтвердил/).check();
await dlg().getByRole("button", { name: "Сохранить перенос" }).click();
await dlg().getByRole("tab", { name: /^Заметка/ }).click();
await dlg().getByLabel("Заметка к брони").fill("Перенос на 21–23, доплата 20 000 ₸; подтверждение отправляю гостю сегодня"); await dlg().getByRole("button", { name: "Добавить заметку" }).click();
await shot("e05-s02-crm");
await dlg().getByRole("tab", { name: /Диалог/ }).click();
await say("Готово, бронь обновлена на 21–23 декабря, новое подтверждение отправлю в течение 15 минут.");
await dlg().getByRole("button", { name: "Завершить экзаменационный диалог" }).last().click(); await confirmFinish(); await page.waitForTimeout(200);
}


// E01: theory + S03 exam twist
await startExam("E01"); await answerQuestions(); await startPart(); await shot("e01-s03");
for (const t of ["Проверить бронь группы", "Подготовить и сервировать стол", "Назначить ответственного официанта", "Проверить меню и стоп-лист"]) await dlg().getByRole("button", { name: new RegExp(t) }).click();
await dlg().getByLabel(/Подтверждаю готовность/).check();
await dlg().getByRole("button", { name: /^Завершить и оценить$/ }).click(); await confirmFinish(); await page.waitForTimeout(200);
await submit("e01");
// E02: the learner's seeded pass (at-01) is removed in this test only, so the exam can be taken fresh
await page.evaluate(() => { const j = JSON.parse(localStorage.getItem("guestra-academy-demo")); j.state.attempts = j.state.attempts.filter((a) => a.id !== "at-01"); localStorage.setItem("guestra-academy-demo", JSON.stringify(j)); });
await startExam("E02"); await answerQuestions(); await startPart(); await s02();
await submit("e02");
await page.reload();

// E04: theory + S04
await startExam("E04"); await answerQuestions(); await startPart();
for (const [z, def, act] of [["Ванная", true, "Устранить"], ["Зона кресла", true, "Устранить"], ["Дверь и замок", true, "Эскалировать"], ["Кровать", false]]) {
  await dlg().getByRole("button", { name: new RegExp("^" + z) }).click();
  await dlg().getByLabel(def ? "Зарегистрировать дефект" : "Соответствует стандарту").check();
  if (act) await dlg().getByLabel(new RegExp(act)).check();
}
await dlg().getByLabel(/Номер не готов/).check(); await shot("e04-s04");
await dlg().getByRole("button", { name: /^Завершить и оценить$/ }).click(); await confirmFinish(); await page.waitForTimeout(200);
await submit("e04");

// E03 to unlock E05
await startExam("E03"); await answerQuestions(); await startPart(); for (const l of S01) await say(l);
await dlg().getByRole("button", { name: "Завершить экзаменационный диалог" }).last().click(); await confirmFinish(); await page.waitForTimeout(200);
await submit("e03");

// E05: theory + S01 + S02 CRM + S06
await startExam("E05"); await answerQuestions();
await startPart(); for (const l of S01) await say(l);
await dlg().getByRole("button", { name: "Завершить экзаменационный диалог" }).last().click(); await confirmFinish(); await page.waitForTimeout(200);
await dlg().getByRole("button", { name: /Далее/ }).click();
await startPart();
await s02();
await dlg().getByRole("button", { name: /Далее/ }).click();
await startPart();
for (const a of ["Предложить гостю лобби", "Передать Housekeeping", "Подтвердить данные брони и передать F&B", "Передать отделу бронирования", "Передать руководителю на согласование", "Проверить готовность 214"]) await dlg().getByRole("button", { name: new RegExp(a) }).click();
await shot("e05-s06");
await dlg().getByRole("button", { name: /^Завершить смену$/ }).click(); await confirmFinish(); await page.waitForTimeout(200);
await submit("e05");
await page.goto(BASE + "/skills"); await page.screenshot({ path: `${out}/passport.png`, fullPage: true });
await page.goto(BASE + "/skills/skills"); await page.waitForTimeout(300);
console.log("passport:", (await page.locator("main").innerText()).match(/Оценено[^\n]+/)?.[0]);
await page.goto(BASE + "/skills/certificates"); await page.waitForTimeout(300);
await page.locator('a[href^="/skills/credential/"]').first().click(); await page.waitForTimeout(300);
await page.screenshot({ path: `${out}/credential.png`, fullPage: true });
await page.getByRole("button", { name: "Проверка образца" }).click();
console.log("credential:", (await page.locator("main").innerText()).match(/GA-\w+/)?.[0]);
await page.goto(BASE + "/skills/public"); await page.waitForTimeout(300);
await page.screenshot({ path: `${out}/public.png`, fullPage: true });
await page.goto(BASE + "/skills/credential/nope"); console.log("missing:", (await page.locator("main").innerText()).includes("Образец не найден"));
console.log("errors:", errs.length ? errs : "none");
await b.close();
