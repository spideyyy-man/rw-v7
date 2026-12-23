#!/usr/bin/env node
// Serves this site on this computer only: node lab/serve.mjs [port]. Not for production.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), PORT = Number(process.argv[2]) || 5100;
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.mp4': 'video/mp4', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
http.createServer((req, res) => {
  let url; try { url = decodeURIComponent(req.url.split('?')[0]); } catch { url = '\0'; }
  if (url.includes('\0')) return res.writeHead(400).end();
  let file = path.join(ROOT, url.endsWith('/') ? url + 'index.html' : url), code = 200;
  if (!file.startsWith(ROOT + path.sep)) return res.writeHead(403).end();
  if (!fs.statSync(file, { throwIfNoEntry: false })?.isFile()) { file = path.join(ROOT, '404.html'); code = 404; }
  const { size } = fs.statSync(file), head = { 'Content-Type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-store' };
  // Safari plays a video only if the server answers byte ranges.
  const m = code === 200 && /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || ''), from = m ? Number(m[1]) : 0, to = m && m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
  if (m && from > to) return res.writeHead(416, { 'Content-Range': `bytes */${size}` }).end();
  res.writeHead(m ? 206 : code, { ...head, 'Content-Length': to - from + 1, ...(m && { 'Content-Range': `bytes ${from}-${to}/${size}` }) });
  if (req.method === 'HEAD') return res.end();
  fs.createReadStream(file, { start: from, end: Math.max(to, 0) }).on('error', () => res.destroy()).pipe(res);
}).listen(PORT, '127.0.0.1', () => console.log(`http://localhost:${PORT}/`));
