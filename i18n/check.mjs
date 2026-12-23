/** Every Russian text in src has an English pair, with the same {n} placeholders and no Cyrillic left. */
import { extract } from "./extract.mjs";
import { loadDict } from "./plugin.mjs";
import { lookup } from "./transform.mjs";
const dict = loadDict();
const CYR = /[А-Яа-яЁё]/;
const holes = (s) => (s.match(/\{\d+\}/g) ?? []).sort().join();
const bad = [];
const used = new Set();
const seen = new Set();
for (const { kind, key, line, file } of extract()) {
  const at = `${file}:${line}`;
  if (kind === "re") {
    used.add("re" + key);
    const en = dict.regex[key];
    if (en === undefined) bad.push(`${at} no English pattern: /${key}/`);
    continue;
  }
  used.add(key);
  const en = lookup(dict, key, file);
  if (seen.has(file + key)) continue;
  seen.add(file + key);
  if (en === undefined) bad.push(`${at} no translation: ${key}`);
  else if (CYR.test(en)) bad.push(`${at} Cyrillic in English: ${en}`);
  else if (kind === "tpl" && holes(key) !== holes(en)) bad.push(`${at} placeholders: ${key} → ${en}`);
}
const stale = [...Object.keys(dict.en).filter((k) => !used.has(k)), ...Object.keys(dict.regex).filter((k) => !used.has("re" + k)).map((k) => `/${k}/`)];
if (process.argv.includes("--stale")) console.log(stale.join("\n"));
console.log(bad.join("\n") || "all texts have an English version");
console.log(`${seen.size} texts, ${bad.length} problems, ${stale.length} unused entries`);
process.exit(bad.length ? 1 : 0);
