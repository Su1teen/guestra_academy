import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
// @ts-expect-error plain JS module, shared with i18n/check.mjs
import { i18n } from "./i18n/plugin.mjs";

export default defineConfig({
  plugins: [i18n(), react(), tailwindcss()],
  resolve: { alias: { "@": "/src" } },
  server: { port: 5173, strictPort: true },
  build: {
    rolldownOptions: {
      output: {
        // vendor split: framework and UI libraries change rarely and cache separately from app code
        codeSplitting: {
          groups: [
            { name: "react", test: /node_modules[\\/](react|react-dom|react-router|scheduler)[\\/]/ },
            { name: "ui", test: /node_modules[\\/](@radix-ui|lucide-react|@floating-ui|zustand|clsx)[\\/]/ },
          ],
        },
      },
    },
  },
});
