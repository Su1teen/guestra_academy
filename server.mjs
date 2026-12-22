// Minimal static server for the built SPA (dist/). No dependencies.
// Unknown paths fall back to index.html so client-side routes (/business, /learning/...) work on reload.
import { createServer } from "node:http";
import { createReadStream } from "node:fs";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(fileURLToPath(new URL("./dist", import.meta.url)));
const PORT = Number(process.env.PORT ?? 4173);
const TYPES = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8", ".svg": "image/svg+xml", ".webp": "image/webp", ".png": "image/png",
  ".jpg": "image/jpeg", ".ico": "image/x-icon", ".woff2": "font/woff2", ".txt": "text/plain; charset=utf-8",
  ".mp4": "video/mp4", ".webm": "video/webm",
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

/** Видео отдаётся частями (Range): без этого браузер не может перемотать ролик. */
async function sendVideo(req, res, file, headers) {
  const { size } = await stat(file);
  headers["accept-ranges"] = "bytes";
  const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range ?? "");
  let start = 0, end = size - 1, status = 200;
  if (m && (m[1] || m[2])) {
    if (m[1]) { start = Number(m[1]); if (m[2]) end = Math.min(Number(m[2]), end); }
    else start = Math.max(size - Number(m[2]), 0);
    if (start > end) { res.writeHead(416, { "content-range": `bytes */${size}` }).end(); return; }
    status = 206;
    headers["content-range"] = `bytes ${start}-${end}/${size}`;
  }
  headers["content-length"] = end - start + 1;
  res.writeHead(status, headers);
  if (req.method === "HEAD") { res.end(); return; }
  createReadStream(file, { start, end }).on("error", () => res.destroy()).pipe(res);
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
    const hashed = /[\\/]assets[\\/].+-[A-Za-z0-9_-]{8}\.\w+$/.test(file);
    const headers = {
      "content-type": TYPES[extname(file)] ?? "application/octet-stream",
      "cache-control": hashed ? "public, max-age=31536000, immutable" : isAsset ? "public, max-age=3600" : "no-cache",
      "x-content-type-options": "nosniff",
      "referrer-policy": "strict-origin-when-cross-origin",
    };
    if (TYPES[extname(file)]?.startsWith("video/")) return sendVideo(req, res, file, headers);
    const body = await readFile(file);
    res.writeHead(200, headers);
    res.end(req.method === "HEAD" ? undefined : body);
  } catch {
    res.writeHead(400, { "content-type": "text/plain" }).end("Bad request");
  }
}).listen(PORT, "0.0.0.0", () => console.log(`Guestra Academy on :${PORT}`));
