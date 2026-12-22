// Phase 15 «Итоги и друзья» + progress. Fixed clock: Sat 2 Jan 2027, 12:00 Astana. A person with a December of cases:
// «Твой 2026» banner → stories → share card → /progress (level, XP, marks «9 из 10») → case of the day → new mark
// celebrated → /friends (course, add, respect, duo, privacy) → «Спросить друга» → duo on «Для тебя» → «Твой декабрь»;
// a new person has no recap; an invite link names who invited. 1440 and 390 (touch) full; 1024 dark, 360 reduced: looks.
// Usage: node scripts/flow-social.mjs   (dev server on :5173; screenshots in qa-shots/p15)
import { chromium, devices } from "playwright";
import { mkdirSync } from "node:fs";

const B = process.env.BASE ?? "http://localhost:5173";
const out = "qa-shots/p15";
mkdirSync(out, { recursive: true });
const br = await chromium.launch();
const errors = [];
const bad = [];
let checks = 0;
const must = (ok, what) => {
  checks++;
  if (!ok) errors.push("FAIL: " + what);
};
const T = (local) => new Date(`${local}:00+05:00`);
const NOW = "2027-01-02T12:00";

/** Same hash as src/engine/friends.ts → inviteCode. */
function hash01(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 10000) / 10000;
}
function inviteCode(phone) {
  const abc = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let x = Math.floor(hash01("guestra:" + phone) * 1e9);
  let o = "";
  for (let i = 0; i < 6; i++) {
    o += abc[x % abc.length];
    x = Math.floor(x / abc.length) + i * 7919;
  }
  return o;
}

/** A December: nine cases over three weeks (all best answers), a lesson on 1 Dec, two real-life notes. */
const seed = ({ theme, empty } = {}) => {
  if (localStorage.getItem("qa-seeded")) return;
  localStorage.setItem("qa-seeded", "1");
  localStorage.setItem("guestra-first-open", "1");
  if (theme) localStorage.setItem("guestra-appearance", JSON.stringify({ theme, mask: "ice" }));
  if (empty) return;
  const at = (d, h = 10) => Date.parse(`2026-12-${String(d).padStart(2, "0")}T${String(h).padStart(2, "0")}:00:00+05:00`);
  const days = [1, 2, 3, 8, 9, 10, 15, 16, 17];
  const ids = ["k01", "k02", "k03", "k04", "k05", "k06", "k07", "k08", "k09"];
  const log = days.map((d, i) => ({ kind: "case", ref: ids[i], at: at(d) }));
  log.push({ kind: "lesson", ref: "L06", at: at(1, 15) });
  const cases = Object.fromEntries(ids.map((id, i) => [id, { choice: 0, at: at(days[i]) }]));
  localStorage.setItem(
    "guestra-path",
    JSON.stringify({
      state: {
        account: { phone: "7011234567", name: "Айжан", birthYear: 2006, consentEmployers: false, at: "2026-12-01T04:00:00.000Z" },
        portrait: { status: "study", institution: "Колледж сервиса и туризма, Астана", year: "2", goals: ["parttime"], languages: [], interests: [], pairs: {}, cards: {} },
        portraitDone: "2026-12-01T04:00:00.000Z",
        archetype: { id: "diplomat", axes: { P: 1, L: -0.5, D: -1, C: 0.3 } },
        active: ["fo"],
        paused: {},
        marks: {
          "fo:1:2": { at: "2026-12-05T08:00:00.000Z", note: "Администратор сказал: главное — не спорить с гостем, а сразу предложить решение" },
          "fo:1:3": { at: "2026-12-06T08:00:00.000Z", note: "Встречают за 10 секунд, смотрят в глаза" },
        },
      },
      version: 1,
    }),
  );
  localStorage.setItem(
    "guestra-rhythm",
    JSON.stringify({ state: { startedAt: at(1, 9), log, goal: 3, reminders: null, sessions: [], cases, inbox: [], weekCards: ["2026-12-21", "2026-12-28"], frozenTold: ["2026-12-21", "2026-12-28"], steps: { fo: 1 }, lastSeen: Date.parse("2027-01-02T06:00:00Z") }, version: 1 }),
  );
};

async function ctxFor(tag, opts, flags = {}) {
  const ctx = await br.newContext({ locale: "ru-RU", reducedMotion: flags.reduced ? "reduce" : "no-preference", ...opts });
  const p = await ctx.newPage();
  p.on("console", (m) => m.type() === "error" && errors.push(`${tag} console: ${m.text()}`));
  p.on("pageerror", (e) => errors.push(`${tag} pageerror: ${e.message}`));
  await p.addInitScript(seed, { theme: flags.theme, empty: flags.empty });
  await p.clock.setFixedTime(T(flags.now ?? NOW));
  const touch = !!opts.hasTouch;
  const click = (loc) => (touch ? loc.tap() : loc.click());
  const shot = (n) => p.screenshot({ path: `${out}/${tag}-${n}.png` });
  const over = async (where) => {
    const o = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    if (o > 0) bad.push(`${tag} ${where} overflow ${o}`);
  };
  const go = async (path, ms = 700) => {
    await p.goto(B + path, { waitUntil: "networkidle" });
    // Экран грузится отдельным куском: сначала дождаться содержания, потом смотреть.
    await p.waitForFunction(() => [...document.querySelectorAll("main, [role=dialog], h1, h2")].some((x) => x.textContent.trim().length > 12), null, { timeout: 15000 });
    await p.waitForTimeout(ms);
  };
  return { ctx, p, click, shot, over, go, touch };
}

async function journey(tag, opts) {
  const { ctx, p, click, shot, over, go } = await ctxFor(tag, opts);
  await go("/");
  const banner = p.getByRole("link", { name: "Твой 2026: смотреть" });
  must(await banner.isVisible(), `${tag}: «Твой 2026» on «Для тебя» in the year window`);
  await shot("01-foryou-banner");
  await click(banner);
  await p.getByRole("dialog", { name: "Твой 2026" }).waitFor();
  await p.waitForTimeout(1600);
  await shot("02-year-cover");
  await click(p.getByRole("button", { name: "Дальше", exact: true }));
  await p.waitForTimeout(1800);
  must(await p.getByText("На твоём счету:").isVisible(), `${tag}: counts story`);
  must(await p.getByText("кейсов").first().isVisible(), `${tag}: real case count`);
  await shot("03-year-counts");
  await click(p.getByRole("button", { name: "Дальше", exact: true }));
  await p.waitForTimeout(1600);
  await shot("04-year-top");
  await over("year story");
  await p.keyboard.press("Escape");
  await p.waitForTimeout(1300);
  must(await p.getByRole("button", { name: /Поделиться в сторис/ }).isVisible(), `${tag}: share card`);
  await shot("05-year-share");
  await click(p.getByRole("button", { name: "Закрыть" }));
  await p.waitForURL(/\/progress$/);

  // «Мой отель»
  await p.waitForTimeout(800);
  must(await p.getByRole("heading", { name: "Мой отель" }).isVisible(), `${tag}: progress page`);
  await click(p.getByText("Серия, отметки и уровень"));
  must(await p.getByText("9 из 10 кейсов").isVisible(), `${tag}: next tier in words`);
  must(await p.getByText(/это не квалификация/).isVisible(), `${tag}: XP is not a qualification`);
  must(await p.getByText(/Серия: \d+ недел/).isVisible(), `${tag}: week streak`);
  await shot("06-progress");
  await over("progress");

  // The tenth case → a new mark.
  await go("/today", 900);
  await p.getByRole("list", { name: "Варианты ответа" }).waitFor();
  await click(p.getByRole("list", { name: "Варианты ответа" }).getByRole("button").first());
  await p.waitForTimeout(700);
  await shot("07-case");
  await click(p.getByRole("button", { name: "Готово" }));
  const cel = p.getByRole("dialog", { name: "Насмотренность" });
  await cel.waitFor({ timeout: 5000 }).catch(() => undefined);
  must(await cel.isVisible(), `${tag}: the tenth case celebrates «Насмотренность»`);
  await p.waitForTimeout(900);
  await shot("08-mark");
  await click(cel.getByRole("button", { name: "Отлично" }));
  must(!(await cel.isVisible()), `${tag}: celebration closes`);
  await go("/");
  must(!(await p.getByRole("dialog", { name: "Насмотренность" }).isVisible()), `${tag}: celebrated once`);

  // Friends
  await go("/friends");
  must(await p.getByRole("heading", { name: "С твоего курса" }).isVisible(), `${tag}: course list`);
  must(await p.getByText("Вакансии, отклики и чаты с работодателями друзья не видят никогда.").isVisible(), `${tag}: privacy promise`);
  await click(p.getByRole("button", { name: "Добавить: Айгерим Н." }));
  await click(p.getByRole("button", { name: "Добавить: Данияр К." }));
  must((await p.getByRole("heading", { name: "Мои друзья" }).locator("..").getByText("Айгерим Н.").count()) === 1, `${tag}: friend added`);
  const resp = p.getByRole("button", { name: "Респект" }).first();
  await click(resp);
  must(await p.getByRole("button", { name: "Респект отправлен" }).first().isVisible(), `${tag}: respect sent, once`);
  await click(p.getByRole("button", { name: "В дуэт" }).first());
  await p.getByRole("heading", { name: "Дуэт недели" }).waitFor();
  must(await p.getByRole("img", { name: /^Ты: \d из 3/ }).isVisible(), `${tag}: duo rings`);
  await p.waitForTimeout(400);
  await shot("09-friends");
  await over("friends");
  await click(p.getByRole("switch", { name: "Скрыть меня из «С твоего курса»" }).locator("..").getByText("Скрыть меня"));
  must(!(await p.getByRole("heading", { name: "С твоего курса" }).isVisible()), `${tag}: hidden — course list gone`);
  await click(p.getByText("Скрыть меня из «С твоего курса»"));

  // Ask a friend about today's case (archive view)
  await go("/rhythm");
  await click(p.getByRole("list").filter({ hasText: "в точку" }).getByRole("link").first());
  await p.getByRole("list", { name: "Варианты ответа" }).waitFor();
  await click(p.getByRole("button", { name: "Спросить друга" }));
  await click(p.getByRole("button", { name: "Спросить Айгерим" }));
  must(await p.getByRole("list", { name: "Ответы друзей" }).getByText(/: вариант \d/).isVisible(), `${tag}: friend's answer next to mine`);
  await p.waitForTimeout(900);
  await p.getByRole("list", { name: "Ответы друзей" }).scrollIntoViewIfNeeded();
  await p.waitForTimeout(300);
  await shot("10-ask-friend");

  // Duo card on «Для тебя»
  await go("/");
  await p.getByText("Мой ритм и друзья", { exact: true }).click();
  must(await p.getByRole("link", { name: /^Дуэт с Айгерим/ }).isVisible(), `${tag}: duo on «Для тебя»`);
  await shot("11-foryou-duo");

  // December recap
  await go("/recap/2026-12", 1500);
  must(await p.getByRole("dialog", { name: "Твой декабрь" }).isVisible(), `${tag}: month recap`);
  await shot("12-month-cover");
  for (let k = 0; k < 3; k++) {
    await click(p.getByRole("button", { name: "Дальше", exact: true }));
    await p.waitForTimeout(1700);
  }
  await shot("13-month-story");
  await ctx.close();
}

async function others() {
  // A new person: no recap, honest empty state.
  {
    const { ctx, p, shot, go } = await ctxFor("new", { viewport: { width: 390, height: 844 } }, { empty: true });
    await go("/recap/2026-12");
    must(await p.getByText("Пока нечего показать").isVisible(), "new: empty recap state");
    await shot("empty-recap");
    await go("/");
    must(!(await p.getByRole("link", { name: /Твой 2026/ }).isVisible()), "new: no year banner without data");
    await ctx.close();
  }
  // Invite link names who invited.
  {
    const { ctx, p, shot, go } = await ctxFor("invite", { viewport: { width: 390, height: 844 } }, { empty: true });
    await go(`/start?invite=${inviteCode("peer:pr1")}`, 1800);
    must(await p.getByText(/Приглашение от: Айгерим/).isVisible(), "invite: names the friend");
    await shot("invite-intro");
    await ctx.close();
  }
  // Looks: 1024 dark, 768, 360 reduced.
  for (const [tag, opts, flags] of [
    ["1024", { viewport: { width: 1024, height: 768 } }, { theme: "dark" }],
    ["768", { viewport: { width: 768, height: 1024 } }, {}],
    ["360", { ...devices["iPhone 13"], viewport: { width: 360, height: 740 } }, { reduced: true }],
  ]) {
    const { ctx, p, shot, over, go } = await ctxFor(tag, opts, flags);
    for (const [n, path] of [["progress", "/progress"], ["friends", "/friends"], ["recap", "/recap/y2026"], ["foryou", "/"]]) {
      await go(path, 1200);
      await shot(n);
      await over(n);
    }
    await ctx.close();
  }
}

await Promise.all([
  journey("1440", { viewport: { width: 1440, height: 900 } }),
  journey("390", { ...devices["iPhone 13"], viewport: { width: 390, height: 844 } }),
  others(),
]);

console.log("checks:", checks);
console.log("errors:", errors.length ? errors : "none");
console.log("overflow:", bad.length ? bad : "none");
await br.close();
process.exit(errors.length || bad.length ? 1 : 0);
