/**
 * Two languages without touching every screen: Russian text in the sources is the key (gettext style).
 * This transform finds every Cyrillic string, template, JSX text and regular expression and wraps it in a
 * runtime lookup (src/i18n/runtime.ts). The same walk feeds i18n/check.mjs, so nothing can be missed.
 */
import { parseSync } from "rolldown/utils";

/** «», № and Cyrillic are text to translate; regular expressions only when they hold Cyrillic. */
const CYR = /[А-Яа-яЁё«»№]/;
const RE_CYR = /[А-Яа-яЁё]/;
/** A regular expression on a line with this marker already understands both languages. */
const BOTH = "i18n:both";
const SKIP = new Set(["typeAnnotation", "typeParameters", "typeArguments", "returnType", "superTypeArguments", "implements"]);
const decode = (s) => s.replace(/&nbsp;/g, "\u00a0").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&mdash;/g, "—").replace(/&laquo;/g, "«").replace(/&raquo;/g, "»");

/** Whitespace rules of JSX text: lines are trimmed and joined with one space. */
function jsxText(raw) {
  const lines = raw.split(/\r\n|\n|\r/);
  const out = [];
  lines.forEach((l, i) => {
    let t = l.replace(/\t/g, " ");
    if (i > 0) t = t.replace(/^ +/, "");
    if (i < lines.length - 1) t = t.replace(/ +$/, "");
    if (t) out.push(t);
  });
  return decode(out.join(" "));
}

/** Fragments without Cyrillic need no dictionary: only the punctuation changes. */
const punctuation = (k) => k.replaceAll("«", "“").replaceAll("»", "”").replaceAll("№", "No. ");
export const lookup = (dict, key, file) => dict.files[file]?.[key] ?? dict.en[key] ?? (RE_CYR.test(key) ? undefined : punctuation(key));

/**
 * → { code, items: [{kind, key, line}] }; code is null when the file has nothing to translate.
 * dict = { en: {ru: en}, regex: {ru: en}, files: {"src/…": {ru: en}} }; without it the calls carry Russian only.
 */
export function transform(source, id, dict = { en: {}, regex: {}, files: {} }) {
  const file = id.replaceAll("\\", "/").replace(/^.*?(?=src\/)/, "");
  const pair = (key) => `${JSON.stringify(key)}, ${JSON.stringify(lookup(dict, key, file) ?? null)}`;
  if (!CYR.test(source)) return { code: null, items: [] };
  const lang = id.endsWith("x") ? "tsx" : "ts";
  const { program, errors } = parseSync(id, source, { lang });
  if (errors.length) throw new Error(`${id}: ${errors[0].message}`);
  const items = [];
  const lineAt = (pos) => source.slice(0, pos).split("\n").length;
  const add = (kind, key, pos) => items.push({ kind, key, line: lineAt(pos) });

  /** Edits inside [from, to) as text. Children are rendered first, so templates may nest. */
  function render(from, to, edits) {
    let out = "";
    let at = from;
    for (const e of edits.sort((a, b) => a.start - b.start)) {
      out += source.slice(at, e.start) + e.text;
      at = e.end;
    }
    return out + source.slice(at, to);
  }
  function collect(node, edits, parent, key) {
    if (!node || typeof node !== "object") return;
    if (Array.isArray(node)) return node.forEach((n) => collect(n, edits, parent, key));
    if (typeof node.type !== "string") return;
    const t = node.type;
    if (/^(TSTypeAliasDeclaration|TSInterfaceDeclaration|ImportDeclaration|TSEnumDeclaration|TSDeclareFunction)$/.test(t)) return;
    if (t === "Literal") {
      if (node.regex) {
        if (!RE_CYR.test(node.regex.pattern)) return;
        if (source.slice(node.start, source.indexOf("\n", node.start)).includes(BOTH)) return;
        add("re", node.regex.pattern, node.start);
        edits.push({ start: node.start, end: node.end, text: `__re(${JSON.stringify(node.regex.pattern)}, ${JSON.stringify(dict.regex[node.regex.pattern] ?? null)}, ${JSON.stringify(node.regex.flags)})` });
        return;
      }
      if (typeof node.value !== "string" || !CYR.test(node.value)) return;
      add("str", node.value, node.start);
      const call = `__t(${pair(node.value)})`;
      const propKey = (parent.type === "Property" || parent.type === "PropertyDefinition") && key === "key" && !parent.computed;
      edits.push({ start: node.start, end: node.end, text: propKey ? `[${call}]` : parent.type === "JSXAttribute" ? `{${call}}` : call });
      return;
    }
    if (t === "Identifier" && key === "key" && parent.type === "Property" && !parent.computed && CYR.test(node.name)) {
      add("str", node.name, node.start);
      edits.push({ start: node.start, end: node.end, text: parent.shorthand ? node.name : `[__t(${pair(node.name)})]` });
      return;
    }
    if (t === "JSXText") {
      const text = jsxText(node.raw ?? source.slice(node.start, node.end));
      if (!CYR.test(text)) return;
      add("jsx", text, node.start);
      const nl = "\n".repeat(source.slice(node.start, node.end).split("\n").length - 1);
      edits.push({ start: node.start, end: node.end, text: `{__t(${pair(text)})${nl}}` });
      return;
    }
    if (t === "TaggedTemplateExpression") return collect(node.quasi.expressions, edits, node, "expressions");
    if (t === "TemplateLiteral") {
      if (!node.quasis.some((q) => CYR.test(q.value.cooked ?? ""))) return collect(node.expressions, edits, node, "expressions");
      const k = node.quasis.map((q, i) => q.value.cooked + (i < node.expressions.length ? `{${i}}` : "")).join("");
      add("tpl", k, node.start);
      const args = node.expressions.map((x) => {
        const inner = [];
        collect(x, inner, node, "expressions");
        return render(x.start, x.end, inner);
      });
      edits.push({ start: node.start, end: node.end, text: `__t(${[pair(k), ...args.map((a) => `(${a})`)].join(", ")})` });
      return;
    }
    for (const k of Object.keys(node)) {
      if (SKIP.has(k) || k === "type" || k === "start" || k === "end") continue;
      const v = node[k];
      if (v && typeof v === "object") collect(v, edits, node, k);
    }
  }
  const edits = [];
  collect(program, edits, null, "");
  if (!edits.length) return { code: null, items };
  return { code: `import { __t, __re } from "@/i18n/runtime";` + render(0, source.length, edits), items };
}
