#!/usr/bin/env node
/**
 * proxy.mjs — tiny local server for the Milky Way Explorer (no dependencies, Node 18+).
 *
 * Why it exists: browsers only let a web page read data from another site if that site
 * sends permission headers (CORS). Several astronomy archives — notably NASA JPL Horizons —
 * do not, so a page cannot call them directly. This script:
 *   1. serves index.html (and the other files in this folder) at http://localhost:8080
 *   2. forwards requests from /proxy?url=<encoded URL> to an allow-listed set of archives,
 *      adding the CORS header the browser needs.
 * The page detects the proxy automatically via /proxy/health.
 *
 * Run:   node proxy.mjs            (or: PORT=3000 node proxy.mjs)
 * Then open http://localhost:8080
 */
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const PORT = Number(process.env.PORT) || 8080;
const ROOT = dirname(fileURLToPath(import.meta.url));

// Only these hosts can be reached through the proxy (so it can't be abused as an open relay).
const ALLOWED_HOSTS = new Set([
  'ssd.jpl.nasa.gov',                   // NASA JPL Horizons
  'simbad.cds.unistra.fr',              // SIMBAD (CDS)
  'gea.esac.esa.int',                   // ESA Gaia archive
  'exoplanetarchive.ipac.caltech.edu',  // NASA Exoplanet Archive (NASA/IPAC)
  'api.nasa.gov',                       // NASA open APIs (APOD)
  'celestrak.org',                      // CelesTrak orbit data (space stations)
]);

// Small server-side safety net: at most N requests per host per minute.
const PER_HOST_PER_MINUTE = 60;
const recent = new Map(); // host -> timestamps

// Short in-memory cache so reloading the page doesn't re-hit the archives.
const CACHE_MS = 10 * 60 * 1000;
const cache = new Map(); // url -> { time, status, type, body }

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript',
               '.css': 'text/css', '.json': 'application/json', '.md': 'text/markdown; charset=utf-8',
               '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.txt': 'text/plain; charset=utf-8' };

async function handleProxy(req, res, target) {
  let url;
  try { url = new URL(target); } catch { return send(res, 400, 'Bad url parameter'); }
  if (url.protocol !== 'https:' || !ALLOWED_HOSTS.has(url.hostname)) return send(res, 403, `Host not allowed: ${url.hostname}`);

  const hit = cache.get(url.href);
  if (hit && Date.now() - hit.time < CACHE_MS) return send(res, hit.status, hit.body, hit.type, { 'X-Proxy-Cache': 'HIT' });

  const now = Date.now();
  const times = (recent.get(url.hostname) || []).filter(t => now - t < 60000);
  if (times.length >= PER_HOST_PER_MINUTE) return send(res, 429, 'Proxy rate limit reached, try again shortly', 'text/plain', { 'Retry-After': '30' });
  times.push(now); recent.set(url.hostname, times);

  try {
    const upstream = await fetch(url, {
      headers: { 'User-Agent': 'MilkyWayExplorer/1.0 (educational; local proxy)', Accept: 'application/json, text/plain, */*' },
      signal: AbortSignal.timeout(30000),
    });
    const body = Buffer.from(await upstream.arrayBuffer());
    const type = upstream.headers.get('content-type') || 'application/octet-stream';
    const extra = {};
    const ra = upstream.headers.get('retry-after'); if (ra) extra['Retry-After'] = ra;
    if (upstream.ok) cache.set(url.href, { time: now, status: upstream.status, type, body });
    console.log(`[proxy] ${upstream.status} ${url.hostname}${url.pathname}`);
    send(res, upstream.status, body, type, extra);
  } catch (e) {
    console.warn(`[proxy] failed ${url.hostname}: ${e.message}`);
    send(res, 502, `Upstream request failed: ${e.message}`);
  }
}

function send(res, status, body, type = 'text/plain; charset=utf-8', extra = {}) {
  res.writeHead(status, { 'Content-Type': type, 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-store', ...extra });
  res.end(body);
}

const server = http.createServer(async (req, res) => {
  const u = new URL(req.url, `http://${req.headers.host}`);
  if (u.pathname === '/proxy/health') return send(res, 200, 'ok');
  if (u.pathname === '/proxy') return handleProxy(req, res, u.searchParams.get('url'));

  // static files
  const rel = u.pathname === '/' ? 'index.html' : decodeURIComponent(u.pathname).replace(/^\/+/, '');
  const file = normalize(join(ROOT, rel));
  if (!file.startsWith(ROOT)) return send(res, 403, 'Forbidden');
  try {
    const info = await stat(file);
    const type = MIME[extname(file)] || 'application/octet-stream';
    const gz = /text|json|javascript/.test(type) && /gzip/.test(req.headers['accept-encoding'] || '') && info.size > 1024;
    // Browsers may keep a copy but must ask the server before using it ("no-cache").
    // The tag changes whenever a file changes, so an update is never mixed with old cached files.
    const etag = `"${info.size.toString(36)}-${Math.floor(info.mtimeMs).toString(36)}${gz ? '-gz' : ''}"`;
    const extra = { 'Cache-Control': 'no-cache', ETag: etag, 'Last-Modified': info.mtime.toUTCString(), Vary: 'Accept-Encoding' };
    if (req.headers['if-none-match'] === etag) { res.writeHead(304, { ETag: etag, 'Cache-Control': 'no-cache', Vary: 'Accept-Encoding' }); return res.end(); }
    let data = await readFile(file);
    // compress text files (the star catalogue shrinks from ~940 KB to ~350 KB)
    if (gz) { data = gzipSync(data); extra['Content-Encoding'] = 'gzip'; }
    send(res, 200, data, type, extra);
  } catch { send(res, 404, 'Not found'); }
});

server.listen(PORT, () => {
  console.log(`Milky Way Explorer running at http://localhost:${PORT}`);
  console.log('Proxy enabled for:', [...ALLOWED_HOSTS].join(', '));
});
