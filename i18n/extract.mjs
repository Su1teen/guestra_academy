import { readdirSync, readFileSync } from "node:fs";
import { transform } from "./transform.mjs";
/** All translatable items of src, in file order. */
export function extract(root = "src") {
  return readdirSync(root, { recursive: true })
    .map((f) => `${root}/${String(f).replaceAll("\\", "/")}`)
    .filter((f) => /\.tsx?$/.test(f) && !f.includes("__tests__") && !f.includes("/i18n/"))
    .sort()
    .flatMap((file) => transform(readFileSync(file, "utf8"), file).items.map((x) => ({ ...x, file })));
}
