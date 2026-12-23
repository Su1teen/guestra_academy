import { readFileSync } from "node:fs";
import { transform } from "./transform.mjs";
const read = (f) => JSON.parse(readFileSync(new URL(f, import.meta.url), "utf8"));
export const loadDict = () => ({ en: read("./en.json"), regex: read("./regex.json"), files: read("./files.json") });

/** Vite plugin: puts the English text next to every Russian one before React and Tailwind see the file. */
export function i18n() {
  let dict = loadDict();
  return {
    name: "guestra-i18n",
    enforce: "pre",
    buildStart() {
      dict = loadDict();
    },
    configureServer(server) {
      server.watcher.on("change", (f) => {
        if (!/i18n[\\/](en|regex|files)\.json$/.test(f)) return;
        dict = loadDict();
        server.moduleGraph.invalidateAll();
        server.ws.send({ type: "full-reload" });
      });
    },
    transform(code, id) {
      const path = id.split("?")[0].replaceAll("\\", "/");
      if (!/\/src\/.*\.tsx?$/.test(path) || /\/src\/i18n\/|__tests__/.test(path)) return;
      const out = transform(code, path, dict);
      return out.code ? { code: out.code, map: null } : undefined;
    },
  };
}
