// Резюме заполняется из файла: PDF и DOCX примера docs/samples/cv-dana-serikova.*. Скриншоты в qa-shots/p22.
import { chromium } from "playwright";
import { seed } from "./tour-seed.mjs";
const B = process.env.BASE ?? "http://localhost:5173", out = "qa-shots/p22";
const br = await chromium.launch(); const errors = []; let checks = 0;
const must = (ok, w) => { checks++; if (!ok) errors.push("FAIL: " + w); };
await Promise.all([[1440, 900, "pdf"], [390, 844, "docx"], [360, 740, "pdf"]].map(async ([w, h, ext]) => {
  const c = await br.newContext({ viewport: { width: w, height: h }, locale: "ru-RU", hasTouch: w < 500, isMobile: w < 500, reducedMotion: "reduce" });
  await c.addInitScript((s) => { for (const k in s) if (!localStorage.getItem(k)) localStorage.setItem(k, s[k]); }, seed);
  const p = await c.newPage(); p.setDefaultTimeout(9000);
  p.on("pageerror", (e) => errors.push(`${w}: ${e.message}`)); p.on("console", (m) => m.type() === "error" && errors.push(`${w}: ${m.text()}`));
  try {
    await p.goto(B + "/cv");
    await p.getByLabel("Файл резюме").setInputFiles(`docs/samples/cv-dana-serikova.${ext}`);
    const found = p.getByRole("region", { name: "Заполнили за тебя" });
    await found.waitFor();
    const t = await found.innerText();
    for (const x of ["Дана Серикова", "dana.serikova@example.com", "+7 700 000 01 23", "12.03.2006", "Астана", "3 места", "Колледж туризма и сервиса", "3 языка", "Администратор ресепшна"]) must(t.includes(x), `${w} ${ext}: ${x} — ${t.replace(/\n/g, " | ")}`);
    must(!t.includes("не нашлось"), `${w}: нашлось всё`);
    const exp = await p.getByRole("region", { name: "Опыт", exact: true }).innerText();
    must(["Бариста", "Кофейня «Утро»", "Практика на ресепшне", "Гостиница «Есиль»", "Волонтёр"].every((x) => exp.includes(x)), `${w}: опыт — ${exp}`);
    must((await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0, `${w}: без горизонтальной прокрутки`);
    await p.screenshot({ path: `${out}/cv-${w}.png`, fullPage: true });
    await p.getByRole("button", { name: "Изменить: Кто ты" }).click();
    must((await p.getByLabel("Дата рождения").inputValue()) === "2006-03-12", `${w}: дата в поле`);
    await p.getByRole("button", { name: "Готово: Кто ты" }).click();
    await p.getByRole("button", { name: "Сохранить и дальше" }).click();
    await p.waitForURL(/\/(documents|talent)/);
    const st = await p.evaluate(() => ({ app: localStorage.getItem("guestra-academy-demo"), cv: localStorage.getItem("guestra-cv") }));
    must(st.cv.includes("2006-03-12") && !st.app.includes("2006-03-12"), `${w}: дата рождения только в резюме`);
    must(st.app.includes("dana.serikova@example.com"), `${w}: профиль заполнен`);
  } catch (e) { errors.push(`${w}: ${e.message.split("\n").slice(0, 4).join(" | ")}`); }
  await c.close();
}));
await br.close(); console.log(`${checks} checks, ${errors.length} errors`); errors.forEach((e) => console.log(" -", e)); process.exit(errors.length ? 1 : 0);
