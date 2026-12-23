// Старые сценарии flow-*.mjs написаны на русских текстах, а сайт по умолчанию на английском.
// Запуск на русском: node --import ./scripts/ru.mjs scripts/flow-guide.mjs
import { chromium } from "playwright";
const launch = chromium.launch.bind(chromium);
chromium.launch = async (...a) => {
  const browser = await launch(...a);
  const ctx = browser.newContext.bind(browser);
  browser.newContext = async (...o) => {
    const c = await ctx(...o);
    await c.addInitScript(() => localStorage.getItem("guestra-lang") ?? localStorage.setItem("guestra-lang", "ru"));
    return c;
  };
  browser.newPage = async (...o) => (await browser.newContext(...o)).newPage();
  return browser;
};
