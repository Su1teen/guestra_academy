// Minimal static server for the built SPA (dist/). No dependencies.
// Unknown paths fall back to index.html so client-side routes (/business, /learning/...) work on reload.
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(fileURLToPath(new URL("./dist", import.meta.url)));
const PORT = Number(process.env.PORT ?? 4173);
const TYPES = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8", ".svg": "image/svg+xml", ".webp": "image/webp", ".png": "image/png",
  ".jpg": "image/jpeg", ".ico": "image/x-icon", ".woff2": "font/woff2", ".txt": "text/plain; charset=utf-8",
};

async function resolveFile(urlPath) {
  const rel = normalize(decodeURIComponent(urlPath)).replace(/^[\\/]+/, "");
  const full = resolve(join(ROOT, rel));
  if (full !== ROOT && !full.startsWith(ROOT + "\\") && !full.startsWith(ROOT + "/")) return null; // path traversal
  try {
    const s = await stat(full);
    if (s.isFile()) return full;
  } catch {}
  return null;
}

createServer(async (req, res) => {
  try {
    if (req.method !== "GET" && req.method !== "HEAD") { res.writeHead(405).end(); return; }
    const { pathname } = new URL(req.url ?? "/", "http://x");
    if (pathname === "/healthz") { res.writeHead(200, { "content-type": "text/plain" }).end("ok"); return; }
    let file = await resolveFile(pathname);
    const isAsset = !!file;
    if (!file) {
      if (extname(pathname)) { res.writeHead(404, { "content-type": "text/plain; charset=utf-8" }).end("Not found"); return; }
      file = join(ROOT, "index.html");
    }
    const body = await readFile(file);
    const hashed = /[\\/]assets[\\/].+-[A-Za-z0-9_-]{8}\.\w+$/.test(file);
    res.writeHead(200, {
      "content-type": TYPES[extname(file)] ?? "application/octet-stream",
      "cache-control": hashed ? "public, max-age=31536000, immutable" : isAsset ? "public, max-age=3600" : "no-cache",
      "x-content-type-options": "nosniff",
      "referrer-policy": "strict-origin-when-cross-origin",
    });
    res.end(req.method === "HEAD" ? undefined : body);
  } catch {
    res.writeHead(400, { "content-type": "text/plain" }).end("Bad request");
  }
}).listen(PORT, "0.0.0.0", () => console.log(`Guestra Academy on :${PORT}`));
