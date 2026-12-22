// Guestra Talent: two-sided marketplace — offer → match → chat → reveal to one employer;
// outgoing interest without a chat; closed vacancy; privacy preview; employer discovery, interest, chat, new vacancy.
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const BASE = process.env.BASE || "http://localhost:5173";
const W = Number(process.env.W || 1440);
const out = `qa-shots/flow-talent-${W}`; mkdirSync(out, { recursive: true });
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
const errs = [];
page.on("console", (m) => m.type() === "error" && errs.push(m.text()));
page.on("pageerror", (e) => errs.push(e.message));
const shot = async (n, full = true) => { const o = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (o > 1) errs.push(`${n}: overflow ${o}px`); await page.screenshot({ path: `${out}/${n}.png`, fullPage: full }); };
const text = () => page.locator("main").innerText();
const must = (cond, msg) => { if (!cond) throw new Error(msg); console.log("ok:", msg); };
const role = async (r) => { await page.goto(BASE + "/settings"); await page.getByRole("radio", { name: r }).click(); };
const go = async (p) => { await page.goto(BASE + p); await page.waitForTimeout(450); };

await go("/"); await page.evaluate(() => localStorage.clear()); await go("/");
let t = await text();
must(t.includes("Altyn Dala Hotel уже заинтересованы в тебе"), "home («Для тебя»): the employer offer is the first card");
must(!/Ознакомьтесь|Вопрос по работе|Закрыть пробелы/.test(t), "home: standards and extra blocks moved out");
await shot("home");

// Practice and learning are lighter
await go("/simulation"); await shot("practice");
t = await text(); must(!/Видеоверсия|таймкод|Simulation/.test(t), "practice: no internal wording");
await go("/learning"); await shot("learning");

// Candidate discovery (Phase 7: the deck lives on «Для тебя»): offer first → interest → match → chat
await go("/talent?tab=activity"); t = await text();
must(t.includes("Имя скрыто"), "privacy status is visible in «Отклики»");
await go("/"); await shot("seeker-discover");
t = await text();
must(t.includes("уже заинтересованы в тебе") && t.includes("Подходят твои условия"), "first card is the offer with explainable reasons");
must(!/\d{2,3}\s?%\s*(match|совпад)/i.test(t), "no decorative match percentage");
await page.getByRole("button", { name: "Интересно" }).first().click(); await page.waitForTimeout(700);
must(await page.getByRole("dialog").getByText("Взаимный интерес").count(), "mutual interest moment");
must((await page.getByRole("dialog").innerText()).includes("не приглашение на работу"), "match is not presented as a job offer");
await shot("match", false);
await page.getByRole("link", { name: "Перейти в чат" }).click(); await page.waitForTimeout(400);
t = await page.locator("main").innerText();
must((t.includes("Вы «Мята»") || t.includes("остаётся анонимным")) && t.includes("Altyn Dala Hotel"), "chat: candidate stays anonymous, employer is named"); // phone: the thread alone is on screen, its banner says so
await page.getByRole("button", { name: "Хотелось бы уточнить график и условия оплаты." }).click();
await page.getByRole("button", { name: "Отправить" }).click(); await page.waitForTimeout(150);
const tools = page.getByRole("button", { name: "Звонок, встреча, завершить" });
if (await tools.isVisible()) await tools.click(); // phone: call, meeting and close sit behind one button
await page.getByRole("button", { name: "Ссылка на звонок" }).click();
must((await page.getByRole("dialog").innerText()).includes("может увидеть ваше имя"), "external link warns about anonymity");
await page.getByRole("dialog").getByPlaceholder("https://meet.google.com/…").fill("https://meet.example.com/abc-def");
await page.getByRole("dialog").getByPlaceholder("Например: пятница, 15:00").fill("пятница, 15:00");
await page.getByRole("dialog").getByRole("button", { name: "Отправить" }).click(); await page.waitForTimeout(200);
must((await text()).includes("meet.example.com/abc-def"), "call link sent as a message card");
await page.getByRole("button", { name: "Открыть профиль" }).click(); await page.waitForTimeout(150);
const rd = await page.getByRole("dialog").innerText();
must(rd.includes("Сейчас видят") && rd.includes("Мята") && rd.includes("Алия Муратова"), "reveal preview shows before/after");
await shot("reveal", false);
await page.getByRole("dialog").getByRole("button", { name: "Открыть профиль" }).click(); await page.waitForTimeout(200);
must((await text()).includes("Профиль открыт"), "profile revealed to Altyn Dala");
await shot("chat");

// The other conversation keeps the alias
await go("/talent?tab=chats"); await shot("chats");
await page.getByRole("link", { name: /Burabay Pines Resort/ }).first().click(); await page.waitForTimeout(400);
{ const o = await text(); must(o.includes("Вы «Мята»") || (o.includes("остаётся анонимным") && !o.includes("Профиль открыт")), "reveal applies to one employer only"); }

// Next card: skip with undo; activity states
await go("/");
await page.getByRole("button", { name: "Пропустить" }).first().click(); await page.waitForTimeout(600);
must((await text()).includes("Пропущено"), "skip with undo");
await page.getByRole("button", { name: "Отменить" }).click();
await go("/talent?tab=activity"); await shot("activity");
t = await text();
must(t.includes("Ждут ответа") && t.includes("Guest Relations"), "outgoing interest waits without a chat");
must(t.includes("Завершённые") && t.includes("Вакансия закрыта"), "closed vacancy shown honestly");

// Vacancy and company pages
await go("/talent/vacancy/v-102"); await shot("vacancy");
t = await text(); must(t.includes("Твои условия") && t.includes("Требования роли") && t.includes("График 15/15 не из ваших"), "vacancy: conditions and requirements separately");
await go("/talent/company/emp-burabay"); await shot("company");
await page.getByRole("button", { name: "Хочу здесь работать" }).click();
must((await text()).includes("В списке желаемых"), "wishlist an employer");

// Profile: privacy preview + remove the current employer from exclusions
await go("/skills?tab=talent"); await shot("profile-talent");
t = await text(); must(t.includes("Глазами работодателя") && t.includes("Специалист «Мята»"), "profile shows the employer preview");
await page.getByRole("tab", { name: "После" }).click();
must((await text()).includes("Алия Муратова"), "preview after reveal shows the name");
await page.locator("label", { hasText: "Guestra Hospitality" }).first().click(); await page.waitForTimeout(100);

// Employer: sees the employee only as an alias, expresses interest
await role(/Руководитель/);
await go("/talent?vacancy=vac-01"); await shot("employer-discover");
t = await text(); must(t.includes("Новый отклик") && t.includes("«Мандарин»"), "employer desk starts with candidates who applied");
must(!t.includes("Муратова") && !t.includes("Меруерт"), "anonymous candidates are not named on the desk");
await go("/talent?vacancy=vac-01&tab=discover"); t = await text();
must(!t.includes("Муратова") && !t.includes("Меруерт"), "anonymous candidates are not named in discovery");
await go("/talent/candidate/cand-learner?vacancy=vac-01"); await shot("employer-candidate");
t = await text(); must(t.includes("Специалист «Мята»") && !t.includes("Муратова") && !t.includes("City Hotel,"), "candidate page hides identity and workplaces");
await page.getByRole("button", { name: "Пригласить", exact: true }).click(); await page.waitForTimeout(150);
must((await text()).includes("Интерес отправлен"), "employer interest sent, no chat yet");
await go("/talent?vacancy=vac-01&stage=new"); await shot("employer-activity");
await page.getByRole("listitem").filter({ hasText: "«Мандарин»" }).locator("a,button").first().click(); await page.waitForTimeout(400);
await page.getByRole("button", { name: "В отбор", exact: true }).click(); await page.waitForTimeout(250);
must(await page.getByRole("dialog").getByText("Взаимный интерес").count(), "answering an applicant creates a match");
await page.keyboard.press("Escape");

// Candidate answers the employer offer → chat visible to both
await role(/Сотрудник/);
await go("/talent?tab=activity");
must((await text()).includes("Тебя приглашают"), "employer interest appears as an offer");
await page.getByRole("listitem").filter({ hasText: "Guestra Hospitality" }).getByRole("button", { name: "Откликнуться" }).click();
await page.getByRole("dialog").getByRole("button", { name: "Отправить отклик" }).click(); await page.waitForTimeout(250);
await page.getByRole("link", { name: "Перейти в чат" }).click(); await page.waitForTimeout(300);
await page.getByLabel("Сообщение").fill("Здравствуйте! Готова обсудить.");
await page.getByRole("button", { name: "Отправить" }).click(); await page.waitForTimeout(150);

await role(/Руководитель/);
await go("/talent/chat");
t = await text(); must(t.includes("«Мята»") && t.includes("Здравствуйте! Готова обсудить."), "employer sees the message under the alias");
await page.getByRole("link", { name: /«Мята»/ }).first().click(); await page.waitForTimeout(300); await shot("employer-chat");
must((await text()).includes("Кандидат анонимен"), "employer chat marks anonymity");

// New vacancy
await go("/talent");
await page.getByRole("button", { name: "Новая вакансия" }).click();
const d = page.getByRole("dialog");
await d.getByPlaceholder("Например: Супервайзер зала").fill("Супервайзер зала");
await d.getByLabel("Коротко о работе").fill("Ведение смены зала, брифинг перед открытием, работа с банкетами.");
await shot("new-vacancy", false);
await d.getByRole("button", { name: "Опубликовать" }).click(); await page.waitForTimeout(300);
must((await page.locator("main h1").innerText()).includes("Супервайзер зала"), "new vacancy published and selected");
await go("/talent/company/emp-gh"); await shot("own-company");

console.log("errors:", errs.length ? errs : "none");
await b.close();
