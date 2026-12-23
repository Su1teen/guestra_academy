import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import { migrateStorage } from "./i18n/migrate";
import { lang } from "./i18n/runtime";

document.documentElement.lang = lang;
// Saved data must be in the current language before the stores read it, so the app is loaded after.
void migrateStorage().then(async () => {
  const [{ App }, { applyAppearance }] = await Promise.all([import("./App"), import("./ui/theme")]);
  applyAppearance();
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
});
