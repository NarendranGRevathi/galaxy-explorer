/* =====================================================================
   MILKY WAY EXPLORER v3 — main module
   Files:
     js/i18n.js, js/i18n_v3.js   interface text in 5 languages
     js/content.js, content_v3.js student-friendly descriptions (5 languages)
     js/describe.js              generated descriptions for thousands of catalogue objects
     js/catalog.js               hand-curated astronomy data + glossary
     js/solar_data.js            moons and dwarf planets
     js/sky.js                   real star field, constellations, Messier objects, galaxies (from data/*.json)
     js/fx.js                    shaders & effects (bloom, Sun, Earth, belts, comet tails)
     js/textures.js              planet surfaces and detail-panel pictures
     js/earth.js                 the Earth globe (map, routes, flights, space stations)
     js/main.js                  this file: CONFIG, ASTRO maths, DATA layer, 3D SCENE, UI, start-up
   ===================================================================== */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { LANGS, t, pick, num, getLang, setLang, langInfo, applyStatic } from './i18n.js?v=3.1.2';
import './i18n_v3.js?v=3.1.2';
import { CONTENT } from './content.js?v=3.1.2';
import './content_v3.js?v=3.1.2';
import { GLOSSARY, TYPES, FILTERS, CATALOG, NEARBY_FALLBACK, EXO_FALLBACK, ELEMENTS, HALLEY, VOYAGER1, FACTS } from './catalog.js?v=3.1.2';
import { surfaceTexture, ringTexture, drawPortrait, drawCompare } from './textures.js?v=3.1.2';
import { createEarthView, SATS } from './earth.js?v=3.1.2';
import { createPost, sunMaterial, coronaSprite, atmosphereMesh, earthMaterial, orbitTrailMaterial, beltPoints, cometTail, galaxyTexture } from './fx.js?v=3.1.2';
import { loadSkyData, buildSky, galaxyMesh } from './sky.js?v=3.1.2';
import { describe, generatedFacts, conName, tempRGB, bvToTemp, fmtLy } from './describe.js?v=3.1.2';
import { MOONS, DWARFS, DWARF_TEXT } from './solar_data.js?v=3.1.2';

/* =====================================================================
   MODULE 1 — CONFIG
   Settings a developer is likely to change. Nothing here is secret.
   ===================================================================== */
const CONFIG = {
  // Galactic geometry (GRAVITY Collaboration 2019; Bennett & Bovy 2019)
  R0_PC: 8178,          // Sun's distance from the galactic center, parsecs
  Z0_PC: 20.8,          // Sun's height above the galactic mid-plane, parsecs
  V_CIRC_KMS: 230,      // speed of circular orbits in the disk (flat rotation curve)
  PATTERN_SPEED: 25,    // spiral-pattern speed, km/s per kiloparsec

  // ---- Network ----
  // The app automatically uses proxy.mjs when the page is served by it.
  // If you host your own CORS proxy elsewhere, put its prefix here; the
  // target URL is appended URL-encoded, e.g. 'https://myproxy.example/proxy?url='
  CUSTOM_PROXY_PREFIX: '',
  REQUEST_TIMEOUT_MS: 20000,
  MAX_RETRIES: 2,                       // extra attempts after the first one
  CIRCUIT_BREAKER_MS: 15 * 60 * 1000,  // after a failure, wait this long before trying a source again
  // Minimum time between two requests to the same host (simple client-side rate limiting)
  MIN_INTERVAL_MS: {
    'ssd.jpl.nasa.gov': 1200,
    'simbad.cds.unistra.fr': 1000,
    'gea.esac.esa.int': 2000,
    'exoplanetarchive.ipac.caltech.edu': 1000,
    'api.nasa.gov': 1000,
    'celestrak.org': 2000,
  },

  // ---- How long cached data stays fresh before the scheduler re-fetches it ----
  REFRESH_MS: {
    horizons:   6 * 3600e3,       // planet & spacecraft positions change continuously
    simbad:     7 * 86400e3,      // star catalogue values rarely change
    gaia:      30 * 86400e3,      // Gaia DR3 is a fixed release
    exoplanets: 1 * 86400e3,      // new planets are added a few times a week
    apod:      12 * 3600e3,
    celestrak:  6 * 3600e3,      // space-station orbits (CelesTrak asks for no more than every 2 h)
  },
  SCHEDULER_TICK_MS: 10 * 60 * 1000,   // how often the scheduler checks for stale data

  // ---- API keys ----
  // None of the core sources need a key. The optional NASA "Astronomy Picture
  // of the Day" uses api.nasa.gov, which works with the shared DEMO_KEY (low
  // limits: ~30 requests/hour per IP). Get a free personal key at
  // https://api.nasa.gov and paste it here, or set it at runtime with
  // localStorage.setItem('gx-nasa-key', 'YOUR_KEY').
  API_KEYS: {
    NASA_API: (() => { try { return localStorage.getItem('gx-nasa-key'); } catch { return null; } })() || 'DEMO_KEY',
  },
  ENABLE_APOD: true,
  BUNDLE_DATE: '2026-12-01',   // when the bundled sample values were compiled
};

/* =====================================================================
   MODULE 4 — ASTRO (coordinates, orbits and time)
   ===================================================================== */
const DEG = Math.PI / 180;
const PC_KM = 3.0857e13;
const LY_PER_PC = 3.26156;
const JD_UNIX_EPOCH = 2440587.5;
const nowJD = () => Date.now() / 86400000 + JD_UNIX_EPOCH;

// Equatorial (J2000) → Galactic rotation matrix (Hipparcos definition)
const EQ2GAL = [
  [-0.0548755604, -0.8734370902, -0.4838350155],
  [ 0.4941094279, -0.4448296300,  0.7469822445],
  [-0.8676661490, -0.1980763734,  0.4559837762],
];
const OBLIQUITY = 23.4392911 * DEG;

function raDecToUnit(raDeg, decDeg) {
  const ra = raDeg * DEG, dec = decDeg * DEG;
  return [Math.cos(dec) * Math.cos(ra), Math.cos(dec) * Math.sin(ra), Math.sin(dec)];
}
function mul3(m, v) { return [0,1,2].map(i => m[i][0]*v[0] + m[i][1]*v[1] + m[i][2]*v[2]); }

/** Sky position + distance → galactocentric scene coordinates (parsecs).
 *  Galactic frame: x toward the galactic center, y toward the direction of rotation, z toward
 *  the north galactic pole. The scene puts the galactic center at the origin, the disk in the
 *  X–Z plane and north up (+Y). Mapping: scene(X, Y, Z) = (x_gc, z_gc, −y_gc). */
function raDecDistToGalactocentric(raDeg, decDeg, distPc) {
  const g = mul3(EQ2GAL, raDecToUnit(raDeg, decDeg));
  const x = g[0]*distPc - CONFIG.R0_PC, y = g[1]*distPc, z = g[2]*distPc + CONFIG.Z0_PC;
  return new THREE.Vector3(x, z, -y);
}
const SUN_GALACTIC = new THREE.Vector3(-CONFIG.R0_PC, CONFIG.Z0_PC, 0);

/** Equatorial unit vector → ecliptic → scene (solar view). scene(X,Y,Z) = (x_ecl, z_ecl, −y_ecl) */
function eclToScene(x, y, z) { return new THREE.Vector3(x, z, -y); }
function eqToEcl([x, y, z]) {
  const c = Math.cos(OBLIQUITY), s = Math.sin(OBLIQUITY);
  return [x, c*y + s*z, -s*y + c*z];
}

/** Solve Kepler's equation M = E − e·sin E (radians) by Newton iteration. */
function solveKepler(M, e) {
  M = Math.atan2(Math.sin(M), Math.cos(M));
  let E = e < 0.8 ? M : Math.PI * Math.sign(M || 1);
  for (let i = 0; i < 50; i++) {
    const d = (E - e*Math.sin(E) - M) / (1 - e*Math.cos(E));
    E -= d;
    if (Math.abs(d) < 1e-12) break;
  }
  return E;
}
/** Orbit-plane coordinates → ecliptic (AU). w = argument of perihelion, O = node, I = inclination (radians). */
function orbitToEcl(xp, yp, w, O, I) {
  const cw=Math.cos(w), sw=Math.sin(w), cO=Math.cos(O), sO=Math.sin(O), cI=Math.cos(I), sI=Math.sin(I);
  return [
    (cw*cO - sw*sO*cI)*xp + (-sw*cO - cw*sO*cI)*yp,
    (cw*sO + sw*cO*cI)*xp + (-sw*sO + cw*cO*cI)*yp,
    (sw*sI)*xp + (cw*sI)*yp,
  ];
}
/** Elements at a Julian date. Outside ±3000 years the slow drifts are frozen (they were
 *  fitted for a few centuries only); the planet keeps orbiting with its mean motion. */
function elementsAt(el, jd) {
  const T = (jd - 2451545.0) / 36525;
  const Ts = Math.max(-30, Math.min(30, T));
  const v = k => el[k][0] + el[k][1] * Ts;
  const L = el.L[0] + el.L[1] * T;
  return { a:v('a'), e:Math.max(0, v('e')), I:v('I')*DEG, L:L*DEG, w:v('w')*DEG, O:v('O')*DEG };
}
function planetEcliptic(id, jd) {
  const k = elementsAt(ELEMENTS[id], jd);
  const argPeri = k.w - k.O;
  const E = solveKepler(k.L - k.w, k.e);
  const xp = k.a * (Math.cos(E) - k.e), yp = k.a * Math.sqrt(1 - k.e*k.e) * Math.sin(E);
  return orbitToEcl(xp, yp, argPeri, k.O, k.I);
}
function halleyEcliptic(jd) {
  const n = 2*Math.PI / HALLEY.P_days;
  const E = solveKepler(n * (jd - HALLEY.Tp), HALLEY.e);
  const xp = HALLEY.a*(Math.cos(E) - HALLEY.e), yp = HALLEY.a*Math.sqrt(1 - HALLEY.e**2)*Math.sin(E);
  return orbitToEcl(xp, yp, HALLEY.w*DEG, HALLEY.O*DEG, HALLEY.i*DEG);
}
/** Points along an orbit (for drawing orbit lines). */
function orbitPath(id, jd, n = 256) {
  let a, e, w, O, I;
  if (id === 'halley') {
    a = HALLEY.a; e = HALLEY.e; w = HALLEY.w*DEG; O = HALLEY.O*DEG; I = HALLEY.i*DEG;
  } else {
    const k = elementsAt(ELEMENTS[id], jd);
    a = k.a; e = k.e; w = k.w - k.O; O = k.O; I = k.I;   // w here = argument of perihelion
  }
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const E = (i / n) * 2 * Math.PI;
    const p = orbitToEcl(a*(Math.cos(E) - e), a*Math.sqrt(1 - e*e)*Math.sin(E), w, O, I);
    pts.push(eclToScene(...p));
  }
  return pts;
}

/** Calendar ↔ Julian Date (proleptic Gregorian calendar; Meeus, "Astronomical Algorithms"). */
function calendarToJD(y, m, d) {
  if (m <= 2) { y -= 1; m += 12; }
  const A = Math.floor(y / 100), B = 2 - A + Math.floor(A / 4);
  return Math.floor(365.25*(y + 4716)) + Math.floor(30.6001*(m + 1)) + d + B - 1524.5;
}
function jdToCalendar(jd) {
  const Z = Math.floor(jd + 0.5), F = jd + 0.5 - Z;
  const alpha = Math.floor((Z - 1867216.25) / 36524.25);
  const A = Z + 1 + alpha - Math.floor(alpha / 4);
  const B = A + 1524, C = Math.floor((B - 122.1) / 365.25), D = Math.floor(365.25 * C), E = Math.floor((B - D) / 30.6001);
  const dayF = B - D - Math.floor(30.6001 * E) + F;
  const month = E < 14 ? E - 1 : E - 13;
  const year = month > 2 ? C - 4716 : C - 4715;
  const day = Math.floor(dayF), hours = (dayF - day) * 24;
  return { year, month, day, hour: Math.floor(hours), minute: Math.floor((hours % 1) * 60) };
}
const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
function formatYearsBig(years) {
  const a = Math.abs(years);
  if (a >= 1e9) return (a/1e9).toFixed(2) + ' billion years';
  if (a >= 1e6) return (a/1e6).toFixed(a >= 1e8 ? 0 : 2) + ' million years';
  if (a >= 1e3) return Math.round(a).toLocaleString() + ' years';
  return a.toFixed(a < 10 ? 1 : 0) + ' years';
}
/** Galactic rotation: angular speed (rad/s) at galactocentric radius r (pc). Flat rotation
 *  curve outside 1 kpc; solid-body rotation inside it. */
function omegaAt(rPc) {
  const r = Math.max(rPc, 1000);
  return CONFIG.V_CIRC_KMS / (r * PC_KM);
}
const PATTERN_OMEGA = CONFIG.PATTERN_SPEED / (1000 * PC_KM); // rad/s
/** Rotate a galactocentric scene vector by the galactic motion after dtSeconds.
 *  The Milky Way turns clockwise seen from the north galactic pole (+Y). */
function rotateGalactic(v, angle, out = new THREE.Vector3()) {
  const c = Math.cos(angle), s = Math.sin(angle);
  return out.set(v.x*c + v.z*s, v.y, -v.x*s + v.z*c);
}

/* =====================================================================
   MODULE 5 — DATA (fetch, cache, rate limits, scheduled refresh)
   ===================================================================== */
class NetworkBlockedError extends Error {}
class HttpError extends Error { constructor(status, msg) { super(msg); this.status = status; } }
const sleep = ms => new Promise(r => setTimeout(r, ms));

const DataService = {
  proxyAvailable: false,
  status: {},           // per source: { state, updated, message, nextRefresh }
  lastRequestAt: {},    // per host: timestamp of last request (rate limiting)
  blockedUntil: {},     // per source: circuit breaker
  listeners: new Set(),

  SOURCES: {
    horizons:   { label: 'NASA JPL Horizons', url: 'https://ssd.jpl.nasa.gov/api/horizons.api', what: 'Live positions of the planets, Pluto and Voyager 1' },
    simbad:     { label: 'SIMBAD (CDS, Strasbourg)', url: 'https://simbad.cds.unistra.fr/simbad/sim-tap', what: 'Coordinates, distances (parallax) and spectral types of named stars and objects' },
    gaia:       { label: 'ESA Gaia DR3 archive', url: 'https://gea.esac.esa.int/tap-server/tap', what: 'Thousands of stars within ~40 parsecs of the Sun (solar neighbourhood layer)' },
    exoplanets: { label: 'NASA Exoplanet Archive (NASA/IPAC)', url: 'https://exoplanetarchive.ipac.caltech.edu/TAP', what: 'Known planets around stars within 20 parsecs' },
    apod:       { label: 'NASA APOD (api.nasa.gov)', url: 'https://api.nasa.gov/planetary/apod', what: 'Astronomy Picture of the Day (optional, uses an API key)' },
    celestrak:  { label: 'CelesTrak (orbit data)', url: 'https://celestrak.org/NORAD/elements/', what: 'Orbits of the ISS, Tiangong and Hubble for the Earth view' },
  },

  onChange(fn) { this.listeners.add(fn); },
  emit() { this.listeners.forEach(fn => fn()); },
  setStatus(src, patch) { this.status[src] = { ...(this.status[src] || {}), ...patch }; this.emit(); },

  // ---------- cache (localStorage) ----------
  cacheKey: src => `gx-cache-v1:${src}`,
  readCache(src) {
    try { return JSON.parse(localStorage.getItem(this.cacheKey(src)) || 'null'); } catch { return null; }
  },
  writeCache(src, data) {
    try { localStorage.setItem(this.cacheKey(src), JSON.stringify({ time: Date.now(), data })); }
    catch (e) { console.warn('Cache write failed (storage full or blocked):', e); }
  },
  clearCache() { Object.keys(this.SOURCES).forEach(s => { try { localStorage.removeItem(this.cacheKey(s)); } catch {} }); },

  // ---------- proxy detection ----------
  async detectProxy() {
    if (!location.protocol.startsWith('http')) return false;
    try {
      const r = await fetch('/proxy/health', { signal: AbortSignal.timeout(2000) });
      this.proxyAvailable = r.ok && (await r.text()).includes('ok');
    } catch { this.proxyAvailable = false; }
    return this.proxyAvailable;
  },
  routeUrl(url) {
    if (this.proxyAvailable) return `/proxy?url=${encodeURIComponent(url)}`;
    if (CONFIG.CUSTOM_PROXY_PREFIX) return CONFIG.CUSTOM_PROXY_PREFIX + encodeURIComponent(url);
    return url;
  },

  /** fetch with: per-host rate limiting, timeout, retries with exponential back-off,
   *  respect for Retry-After on HTTP 429/503, and clear error types. */
  async politeFetch(url) {
    const host = new URL(url).hostname;
    const minGap = CONFIG.MIN_INTERVAL_MS[host] ?? 1000;
    for (let attempt = 0; attempt <= CONFIG.MAX_RETRIES; attempt++) {
      const wait = (this.lastRequestAt[host] || 0) + minGap - Date.now();
      if (wait > 0) await sleep(wait);
      this.lastRequestAt[host] = Date.now();
      let res;
      try {
        res = await fetch(this.routeUrl(url), { signal: AbortSignal.timeout(CONFIG.REQUEST_TIMEOUT_MS) });
      } catch (e) {
        // A TypeError here means the browser blocked the request (CORS) or we are offline.
        if (e.name === 'TypeError') {
          throw new NetworkBlockedError(navigator.onLine
            ? 'The browser blocked this request (the server does not allow cross-site requests). Run proxy.mjs to enable it.'
            : 'You appear to be offline.');
        }
        if (attempt === CONFIG.MAX_RETRIES) throw new Error(e.name === 'TimeoutError' ? 'Request timed out' : e.message);
        await sleep(1000 * 2 ** attempt);
        continue;
      }
      if (res.status === 429 || res.status === 503) {      // rate limited / busy
        const ra = Number(res.headers.get('Retry-After'));
        const backoff = Number.isFinite(ra) && ra > 0 ? ra * 1000 : 2000 * 2 ** attempt;
        if (attempt === CONFIG.MAX_RETRIES) throw new HttpError(res.status, `Rate limited by ${host} (HTTP ${res.status})`);
        await sleep(Math.min(backoff, 60000));
        continue;
      }
      if (!res.ok) throw new HttpError(res.status, `HTTP ${res.status} from ${host}`);
      return res;
    }
  },

  /** TAP services (SIMBAD, Gaia) return {metadata:[{name}], data:[[...]]}; convert to objects. */
  tapRows(json) {
    if (Array.isArray(json)) return json;          // NASA Exoplanet Archive returns plain objects
    const cols = (json.metadata || []).map(c => c.name.toLowerCase());
    return (json.data || []).map(row => Object.fromEntries(row.map((v, i) => [cols[i], v])));
  },

  // ---------- individual sources ----------
  async fetchHorizons() {
    const bodies = CATALOG.filter(o => o.horizons);
    const out = {};
    let failures = 0;
    const t0 = new Date(), t1 = new Date(Date.now() + 86400000);
    const fmt = d => d.toISOString().slice(0, 16).replace('T', ' ');
    for (const o of bodies) {
      const params = new URLSearchParams({
        format: 'json', COMMAND: `'${o.horizons}'`, OBJ_DATA: "'NO'", MAKE_EPHEM: "'YES'",
        EPHEM_TYPE: "'VECTORS'", CENTER: "'500@10'", REF_PLANE: "'ECLIPTIC'", VEC_TABLE: "'1'",
        OUT_UNITS: "'AU-D'", CSV_FORMAT: "'YES'", START_TIME: `'${fmt(t0)}'`, STOP_TIME: `'${fmt(t1)}'`, STEP_SIZE: "'1 d'",
      });
      try {
        const res = await this.politeFetch(`${this.SOURCES.horizons.url}?${params}`);
        const json = await res.json();
        const block = (json.result || '').split('$$SOE')[1]?.split('$$EOE')[0];
        if (!block) throw new Error('Unexpected Horizons response');
        const f = block.trim().split('\n')[0].split(',').map(s => s.trim());
        out[o.id] = { jd: +f[0], x: +f[2], y: +f[3], z: +f[4] };
      } catch (e) {
        if (e instanceof NetworkBlockedError) throw e;   // no point trying the other bodies
        console.warn('Horizons failed for', o.name, e.message);
        if (!Object.keys(out).length && ++failures >= 2) throw new Error(`Horizons unavailable (${e.message})`);
      }
    }
    if (!Object.keys(out).length) throw new Error('No Horizons results');
    return out;
  },
  async fetchSimbad() {
    const ids = CATALOG.filter(o => o.simbad).map(o => `'${o.simbad.replace(/'/g, "''")}'`).join(',');
    const q = `SELECT i.id AS qid, b.main_id, b.ra, b.dec, b.plx_value, b.plx_err, b.sp_type, b.otype
               FROM ident AS i JOIN basic AS b ON i.oidref = b.oid WHERE i.id IN (${ids})`;
    const params = new URLSearchParams({ request: 'doQuery', lang: 'adql', format: 'json', query: q });
    const res = await this.politeFetch(`${this.SOURCES.simbad.url}/sync?${params}`);
    return this.tapRows(await res.json());
  },
  async fetchGaia() {
    const q = `SELECT TOP 4000 source_id, ra, dec, parallax, phot_g_mean_mag, bp_rp
               FROM gaiadr3.gaia_source WHERE parallax > 25 AND parallax_over_error > 10`;
    const params = new URLSearchParams({ REQUEST: 'doQuery', LANG: 'ADQL', FORMAT: 'json', QUERY: q });
    const res = await this.politeFetch(`${this.SOURCES.gaia.url}/sync?${params}`);
    // store compactly: [source_id, ra, dec, parallax, bp_rp]
    return this.tapRows(await res.json()).map(r => [String(r.source_id), +r.ra, +r.dec, +r.parallax, r.bp_rp == null ? 1 : +r.bp_rp]);
  },
  async fetchExoplanets() {
    const q = 'select pl_name,hostname,ra,dec,sy_dist,disc_year from pscomppars where sy_dist < 20';
    const res = await this.politeFetch(`${this.SOURCES.exoplanets.url}/sync?query=${encodeURIComponent(q)}&format=json`);
    return this.tapRows(await res.json());
  },
  async fetchCelestrak() {
    const out = {};
    for (const s of SATS) {
      try {
        const res = await this.politeFetch(`https://celestrak.org/NORAD/elements/gp.php?CATNR=${s.catnr}&FORMAT=TLE`);
        const lines = (await res.text()).trim().split(/\r?\n/).map(l => l.trim());
        const l1 = lines.find(l => l.startsWith('1 ')), l2 = lines.find(l => l.startsWith('2 '));
        if (l1 && l2) out[s.id] = [l1, l2];
      } catch (e) { if (e instanceof NetworkBlockedError) throw e; }
    }
    if (!Object.keys(out).length) throw new Error('No orbit data');
    return out;
  },
  async fetchApod() {
    const res = await this.politeFetch(`${this.SOURCES.apod.url}?api_key=${encodeURIComponent(CONFIG.API_KEYS.NASA_API)}`);
    const j = await res.json();
    return { title: j.title, date: j.date, url: j.hdurl || j.url, media: j.media_type, copyright: j.copyright };
  },

  /** Load one source: use the cache if fresh, otherwise fetch; on failure keep cache or fallback. */
  async load(src, { force = false } = {}) {
    if (src === 'apod' && !CONFIG.ENABLE_APOD) return;
    const fetchers = { horizons: () => this.fetchHorizons(), simbad: () => this.fetchSimbad(), gaia: () => this.fetchGaia(),
                       exoplanets: () => this.fetchExoplanets(), apod: () => this.fetchApod(), celestrak: () => this.fetchCelestrak() };
    const cached = this.readCache(src);
    const ttl = CONFIG.REFRESH_MS[src];
    if (cached && !this.status[src]?.applied) {           // apply the cache straight away (fast start)
      Apply[src]?.(cached.data, cached.time, 'cached');
      this.setStatus(src, { state: 'cached', updated: cached.time, applied: true, message: 'Loaded from browser cache' });
    }
    if (!force && cached && Date.now() - cached.time < ttl) {
      this.setStatus(src, { nextRefresh: cached.time + ttl });
      return;
    }
    if (!force && (this.blockedUntil[src] || 0) > Date.now()) return;      // circuit breaker
    if (!navigator.onLine) {
      this.setStatus(src, { state: cached ? 'cached' : 'fallback', message: 'Offline — using ' + (cached ? 'saved copy' : 'bundled sample data') });
      return;
    }
    this.setStatus(src, { state: 'loading', message: 'Fetching…' });
    try {
      const data = await fetchers[src]();
      this.writeCache(src, data);
      Apply[src]?.(data, Date.now(), 'live');
      this.blockedUntil[src] = 0;
      this.setStatus(src, { state: 'live', updated: Date.now(), nextRefresh: Date.now() + ttl, message: 'Fetched successfully', applied: true });
    } catch (e) {
      console.warn(`[data] ${src} failed:`, e.message);
      this.blockedUntil[src] = Date.now() + CONFIG.CIRCUIT_BREAKER_MS;
      this.setStatus(src, {
        state: cached ? 'cached' : 'fallback',
        message: `${e.message} ${cached ? 'Using saved copy.' : 'Using bundled sample data.'}`,
        nextRefresh: this.blockedUntil[src], error: true,
      });
    }
  },
  async refreshAll(force = false) {
    // Sources run in parallel; each host is still rate-limited individually.
    await Promise.allSettled(Object.keys(this.SOURCES).map(s => this.load(s, { force })));
  },
  startScheduler() {
    setInterval(() => this.refreshAll(false), CONFIG.SCHEDULER_TICK_MS);
    window.addEventListener('online', () => { this.blockedUntil = {}; this.refreshAll(false); });
  },
};

/* Apply functions: merge fetched data into the catalog / scene. Each records per-object
   provenance in obj.updated = { source, time, state }. */
const Live = { horizons: null, gaiaStars: null, exoplanets: EXO_FALLBACK, apod: null, tle: null };
const norm = s => String(s || '').toLowerCase().replace(/[^a-z0-9+*]/g, '');
const Apply = {
  horizons(data, time, state) {
    Live.horizons = data;
    for (const [id, v] of Object.entries(data)) {
      const o = byId[id]; if (o) o.updated = { source: 'NASA JPL Horizons', time, state };
    }
  },
  simbad(rows, time, state) {
    for (const r of rows) {
      const o = CATALOG.find(c => c.simbad && norm(c.simbad) === norm(r.qid));
      if (!o || !Number.isFinite(+r.ra) || !Number.isFinite(+r.dec)) continue;
      o.ra = +r.ra; o.dec = +r.dec;
      if (r.sp_type) o.spType = r.sp_type;
      // Use the parallax distance only for stars with a precise parallax (> 1 milliarcsecond, < 20% error).
      // Bundled literature distances are kept for clusters, nebulae, pulsars and far objects.
      const plx = +r.plx_value, err = +r.plx_err;
      if (o.type === 'star' && plx > 1 && (!err || err / plx < 0.2)) o.dist = 1000 / plx;
      o.updated = { source: 'SIMBAD', time, state };
      Scene.repositionGalaxyObject(o);
    }
  },
  gaia(rows, time, state) {
    Live.gaiaStars = rows;
    // Gaia source_ids are 64-bit integers that JavaScript cannot hold exactly, so we match our
    // named stars by sky position instead (within 0.1°, allowing for their motion since 2000).
    for (const o of CATALOG.filter(c => c.gaia)) {
      let best = null, bestSep = 0.1;
      for (const r of rows) {
        const sep = Math.hypot((r[1] - o.ra) * Math.cos(o.dec * DEG), r[2] - o.dec);
        if (sep < bestSep && r[3] > 100) { best = r; bestSep = sep; }
      }
      if (best) { o.ra = best[1]; o.dec = best[2]; o.dist = 1000 / best[3]; o.updated = { source: 'ESA Gaia DR3', time, state }; Scene.repositionGalaxyObject(o); }
    }
    Scene.buildNeighbourhood(rows.map(r => [null, r[1], r[2], 1000 / r[3], r[4]]), 'Gaia DR3');
  },
  exoplanets(rows, time, state) {
    Live.exoplanets = rows;
    for (const o of CATALOG) {
      const keys = [o.name, ...(o.aliases || [])].map(norm);
      const mine = rows.filter(p => keys.includes(norm(p.hostname)));
      if (mine.length) { o.planets = mine.map(p => ({ name: p.pl_name, year: p.disc_year })); o.planetSource = { time, state }; }
    }
    Scene.buildExoHosts(rows);
  },
  apod(data) { Live.apod = data; },
  celestrak(data) { Live.tle = data; },
};
const byId = Object.fromEntries(CATALOG.map(o => [o.id, o]));
CATALOG.forEach(o => { o.updated = { source: 'Bundled sample data', time: Date.parse(CONFIG.BUNDLE_DATE), state: 'fallback' }; });

/* =====================================================================
   MODULE 6 — SCENE (Three.js)
   One renderer, two 3D scenes:
     galaxy  — 1 unit = 1 parsec, galactic centre at the origin, reaching out to the Virgo Cluster
     solar   — 1 unit = 1 AU, Sun at the origin
   ===================================================================== */
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const J2000 = 2451545.0;

/** Equatorial direction → unit vector in scene galactic axes (no translation). */
function eqToScene(raDeg, decDeg) { const g = mul3(EQ2GAL, raDecToUnit(raDeg, decDeg)); return new THREE.Vector3(g[0], g[2], -g[1]); }
function eqVecToScene(v) { const g = mul3(EQ2GAL, v); return new THREE.Vector3(g[0], g[2], -g[1]); }

/** Generic Kepler orbit from elements at an epoch (dwarf planets). Returns ecliptic xyz in AU and eccentric anomaly. */
function keplerElements(el, jd) {
  const n = 360 / (Math.pow(el.a, 1.5) * 365.25);
  const M = (el.M + n * (jd - el.epochJD)) * DEG;
  const E = solveKepler(M, el.e);
  const xp = el.a * (Math.cos(E) - el.e), yp = el.a * Math.sqrt(1 - el.e * el.e) * Math.sin(E);
  return { p: orbitToEcl(xp, yp, el.w * DEG, el.O * DEG, el.i * DEG), E };
}
function planetE(id, jd) {
  if (DWARFS[id]) return keplerElements(DWARFS[id], jd).E;
  if (id === 'halley') return solveKepler(2 * Math.PI / HALLEY.P_days * (jd - HALLEY.Tp), HALLEY.e);
  const k = elementsAt(ELEMENTS[id], jd); return solveKepler(k.L - k.w, k.e);
}
function dwarfPath(el, n = 300) {
  const pts = [];
  for (let i = 0; i <= n; i++) { const E = i / n * 2 * Math.PI;
    pts.push(eclToScene(...orbitToEcl(el.a * (Math.cos(E) - el.e), el.a * Math.sqrt(1 - el.e * el.e) * Math.sin(E), el.w * DEG, el.O * DEG, el.i * DEG))); }
  return pts;
}

function makeDotTexture(kind = 'glow') {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  if (kind === 'ring') {
    g.strokeStyle = '#fff'; g.lineWidth = 7; g.beginPath(); g.arc(64, 64, 52, 0.15, Math.PI - 0.15); g.stroke();
    g.beginPath(); g.arc(64, 64, 52, Math.PI + 0.15, 2 * Math.PI - 0.15); g.stroke();
  } else if (kind === 'hole') {
    const grd = g.createRadialGradient(64, 64, 10, 64, 64, 62);
    grd.addColorStop(0, 'rgba(0,0,0,1)'); grd.addColorStop(0.42, 'rgba(0,0,0,1)'); grd.addColorStop(0.5, 'rgba(255,255,255,1)');
    grd.addColorStop(0.62, 'rgba(255,255,255,.45)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
  } else if (kind === 'cloud') {
    const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grd.addColorStop(0, 'rgba(255,255,255,0.9)'); grd.addColorStop(0.3, 'rgba(255,255,255,0.35)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
  } else {
    const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(0.22, 'rgba(255,255,255,.95)');
    grd.addColorStop(0.42, 'rgba(255,255,255,.35)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function makeGlowTexture(inner, outer) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'); const grd = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  grd.addColorStop(0, inner); grd.addColorStop(0.25, outer); grd.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function colorFor(o) {
  if (o.color) return o.color;
  if (o.sfacts) { const [r, g, b] = tempRGB(o.sfacts.T); return '#' + [r, g, b].map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join(''); }
  if (o.type === 'star') { const m = String(o.temp).replace(/,/g, '').match(/(\d{4,5})/); if (m) { const [r, g, b] = tempRGB(+m[1]); return '#' + [r, g, b].map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join(''); } return '#fff'; }
  return TYPES[o.type]?.color || '#fff';
}
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const hashStr = s => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7);

const Scene = {
  renderer: null, post: null, view: 'galaxy', controls: null,
  galaxy: { scene: null, camera: null, target: new THREE.Vector3(), particles: null, dust: null, sky: null, sprites: {}, regions: [], guides: [], galaxyMeshes: [], nebulaGlows: [], mwDisk: null },
  solar: { scene: null, camera: null, target: new THREE.Vector3(), bodies: {}, orbits: {}, moonOrbits: {}, sprites: {}, regions: [], realSizes: false, belts: [], tail: null },
  layers: { constellations: false, starnames: true, grid: true, deepsky: true, orbits: true, moons: true, belts: true, effects: true },
  selRing: { galaxy: null, solar: null }, time: 0, frame: null,

  init(container) {
    const r = this.renderer = new THREE.WebGLRenderer({ antialias: true, logarithmicDepthBuffer: true, powerPreference: 'high-performance' });
    r.setPixelRatio(Math.min(devicePixelRatio, 2));
    r.setSize(container.clientWidth, container.clientHeight);
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
    container.appendChild(r.domElement);
    r.domElement.setAttribute('aria-hidden', 'true');
    this.dotTex = makeDotTexture('glow'); this.ringTex = makeDotTexture('ring'); this.holeTex = makeDotTexture('hole'); this.cloudTex = makeDotTexture('cloud');
    const aspect = container.clientWidth / container.clientHeight;
    this.galaxy.scene = new THREE.Scene(); this.galaxy.camera = new THREE.PerspectiveCamera(55, aspect, 0.01, 2e8);
    this.solar.scene = new THREE.Scene(); this.solar.camera = new THREE.PerspectiveCamera(50, aspect, 1e-5, 1e5);
    this.controls = new OrbitControls(this.galaxy.camera, r.domElement);
    this.controls.enableDamping = !reducedMotion; this.controls.dampingFactor = 0.07; this.controls.zoomSpeed = 1.3; this.controls.rotateSpeed = 0.7;
    this.post = createPost(r, this.galaxy.scene, this.galaxy.camera);
    // weaker devices: start with glow off (users can switch it on)
    const weak = (navigator.hardwareConcurrency || 4) <= 4 || /Mobi|Android/i.test(navigator.userAgent);
    if (weak) { this.layers.effects = false; this.post.enabled = false; }
    this.buildGalaxy(); this.buildSolar();
    this.resetCamera('galaxy'); this.resetCamera('solar');
    this.setView('galaxy', true);
    addEventListener('resize', () => this.resize(container));
  },
  resize(container) {
    const w = container.clientWidth, h = container.clientHeight;
    this.renderer.setSize(w, h); this.post.setSize(w, h);
    for (const v of [this.galaxy, this.solar]) { v.camera.aspect = w / h; v.camera.updateProjectionMatrix(); }
  },
  get cur() { return this[this.view]; },
  resetCamera(view) {
    const v = this[view];
    if (view === 'galaxy') { v.target.set(-1500, 0, 0); v.camera.position.set(-1500, 23000, 21000); }
    else { v.target.set(0, 0, 0); v.camera.position.set(0, 9, 11); }
    if (view === this.view) this.controls.target.copy(v.target);
  },
  setView(view, initial = false) {
    if (!initial) this.cur.target.copy(this.controls.target);
    this.view = view;
    const v = this.cur;
    this.controls.object = v.camera; this.controls.target.copy(v.target);
    this.controls.minDistance = view === 'galaxy' ? 1e-4 : 0.0005;
    this.controls.maxDistance = view === 'galaxy' ? 6e7 : 3000;
    this.controls.update();
  },
  setEffects(on) { this.layers.effects = on; this.post.enabled = on; },

  // ---------------- Galaxy ----------------
  buildGalaxy() {
    const G = this.galaxy, S = G.scene;
    S.add(this.makeStarfield(9000, 4e6));
    G.particles = this.makeGalaxyParticles(); S.add(G.particles);
    G.dust = this.makeDustLanes(); S.add(G.dust);
    const glow1 = new THREE.Sprite(new THREE.SpriteMaterial({ map: makeGlowTexture('rgba(255,220,170,0.9)', 'rgba(255,170,90,0.25)'), blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true }));
    glow1.scale.set(9000, 9000, 1); S.add(glow1); G.coreGlow = glow1;
    const glow2 = new THREE.Sprite(new THREE.SpriteMaterial({ map: makeGlowTexture('rgba(255,245,225,1)', 'rgba(255,210,150,0.3)'), blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true }));
    glow2.scale.set(2500, 2500, 1); S.add(glow2); G.coreGlow2 = glow2;
    // the Milky Way as seen from far away (fades in when you zoom out past the Local Group)
    const mw = new THREE.Mesh(new THREE.PlaneGeometry(36000, 36000), new THREE.MeshBasicMaterial({ map: galaxyTexture('barred'), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, side: THREE.DoubleSide }));
    mw.rotation.x = -Math.PI / 2; S.add(mw); G.mwDisk = mw;

    const ringMat = new THREE.LineBasicMaterial({ color: 0x5a6c99, transparent: true, opacity: 0.3, depthTest: false });
    for (const r of [5000, 10000, 15000]) {
      const c = this.circle(r, ringMat); G.guides.push(c); S.add(c);
      G.regions.push({ tk: 'rg_ring', tv: () => ({ x: num(Math.round(r * LY_PER_PC / 1000) * 1000) }), pos: new THREE.Vector3(0, 0, r), minDist: 8000, maxDist: 4e5, priority: 1, layer: 'grid' });
    }
    const sunOrbit = this.circle(CONFIG.R0_PC, new THREE.LineDashedMaterial({ color: 0xffd54a, dashSize: 300, gapSize: 200, transparent: true, opacity: 0.45, depthTest: false }));
    sunOrbit.computeLineDistances(); G.guides.push(sunOrbit); S.add(sunOrbit);
    G.regions.push({ tk: 'rg_sunorbit', pos: new THREE.Vector3(CONFIG.R0_PC * 0.7071, 0, CONFIG.R0_PC * 0.7071), minDist: 6000, maxDist: 2e5, priority: 1, layer: 'grid' });
    const k = Math.tan(12 * DEG);
    ['rg_perseus', 'rg_sgr', 'rg_scutum', 'rg_norma'].forEach((name, j) => {
      const Rj = 10000 * Math.exp(-k * j * Math.PI / 2), r = j === 0 ? 11500 : 9000 - j * 900;
      const phi = Math.PI + Math.log(r / Rj) / k;
      G.regions.push({ tk: name, pos: new THREE.Vector3(r * Math.cos(phi), 0, -r * Math.sin(phi)), minDist: 4000, maxDist: 2e5, priority: 2, rotates: 'pattern' });
    });
    G.regions.push({ tk: 'rg_orion', pos: new THREE.Vector3(-8350, 0, 900), minDist: 1500, maxDist: 25000, priority: 2, rotates: 'pattern' });
    G.regions.push({ tk: 'rg_bar', pos: new THREE.Vector3(1200, 0, -2600), minDist: 6000, maxDist: 2e5, priority: 2, rotates: 'pattern' });
    G.regions.push({ tk: 'cr_milkyway', pos: new THREE.Vector3(0, 0, 0), minDist: 2.5e5, priority: 6, big: true });

    this.buildExoHosts(EXO_FALLBACK);
    for (const o of CATALOG) if (o.views.includes('galaxy') && !o.noMarker) this.addMarker('galaxy', o);
    this.selRing.galaxy = this.makeSelRing(); S.add(this.selRing.galaxy);
  },
  /** Plug the real-catalogue sky (stars, constellations, Messier, galaxies) into the galaxy scene. */
  attachSky(sky) {
    const G = this.galaxy; G.sky = sky; G.scene.add(sky.group);
    for (const o of sky.objects) {
      if (o.gen === 'star' || o.gen === 'constellation') continue;
      this.repositionGalaxyObject(o);
      if (o.extragalactic) {
        const mesh = galaxyMesh(o, eqToScene); mesh.position.copy(o.basePos); G.scene.add(mesh); G.galaxyMeshes.push(mesh);
      } else if (['nebula', 'pnebula', 'snr', 'starcloud'].includes(o.type)) this.addNebulaGlow(o);
      this.addMarker('galaxy', o);
    }
    for (const o of CATALOG) if (['nebula', 'pnebula', 'snr'].includes(o.type) && o.views.includes('galaxy')) this.addNebulaGlow(o);
  },
  addNebulaGlow(o) {
    const col = new THREE.Color(o.type === 'pnebula' ? '#5fe0ff' : o.type === 'snr' ? '#ff9f5a' : o.type === 'starcloud' ? '#ffe6b0' : '#ff6fae');
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.cloudTex, color: col, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true, opacity: 0.55 }));
    const size = Math.max(6, (o.messier?.majArcmin ? o.dist * Math.tan(o.messier.majArcmin / 60 * DEG) : (o.vr || 5) * 2) * 2.2);
    s.scale.set(size, size, 1); s.userData.obj = o; this.galaxy.nebulaGlows.push(s); this.galaxy.scene.add(s);
  },
  circle(r, mat) {
    const pts = []; for (let i = 0; i <= 256; i++) { const a = i / 256 * Math.PI * 2; pts.push(new THREE.Vector3(r * Math.cos(a), 0, r * Math.sin(a))); }
    return new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), mat);
  },
  makeStarfield(n, radius) {
    const rand = rng(7), pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const u = rand() * 2 - 1, a = rand() * Math.PI * 2, s = Math.sqrt(1 - u * u);
      pos.set([radius * s * Math.cos(a), radius * u, radius * s * Math.sin(a)], i * 3);
      const b = 0.15 + rand() * 0.4; col.set([b, b, b * 1.12], i * 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 1.2, sizeAttenuation: false, vertexColors: true, depthWrite: false, depthTest: false }));
    pts.renderOrder = -2; pts.frustumCulled = false; pts.userData.followCamera = true;
    return pts;
  },
  /** Procedural Milky Way: 4 log-spiral arms (12° pitch), bar, bulge, smooth disk, pink star-forming knots. */
  makeGalaxyParticles() {
    const rand = rng(42), gauss = () => { let u = 0; while (!u) u = rand(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rand()); };
    const P = [], C = [], Sz = [];
    const push = (x, y, z, c, s) => { P.push(x, y, z); C.push(c.r, c.g, c.b); Sz.push(s); };
    const k = Math.tan(12 * DEG);
    const armCol = new THREE.Color('#a9c3ff'), armCol2 = new THREE.Color('#eef2ff'), pink = new THREE.Color('#ff6fa8');
    const bulgeCol = new THREE.Color('#ffd09a'), diskCol = new THREE.Color('#b9a88f'), tmp = new THREE.Color();
    for (let j = 0; j < 4; j++) {
      const Rj = 10000 * Math.exp(-k * j * Math.PI / 2);
      for (let i = 0; i < 22000; i++) {
        const r = 3000 + Math.pow(rand(), 1.35) * 13500, phi = Math.PI + Math.log(r / Rj) / k, spread = 200 + 0.035 * r;
        const rr = r + gauss() * spread, pp = phi + gauss() * spread / r * 0.6;
        const hii = rand() < 0.035;
        tmp.copy(armCol).lerp(armCol2, rand()).lerp(bulgeCol, Math.max(0, 1 - (r - 3000) / 3500) * 0.6);
        push(rr * Math.cos(pp), gauss() * 70, -rr * Math.sin(pp), hii ? pink : tmp, hii ? 170 : 90 + rand() * 60);
      }
    }
    for (let i = 0; i < 1600; i++) {
      const phi = Math.PI + (rand() - 0.55) * 0.7, r = 8350 * Math.exp(k * (phi - Math.PI)) + gauss() * 320;
      tmp.copy(armCol).lerp(armCol2, rand()); push(r * Math.cos(phi), gauss() * 60, -r * Math.sin(phi), rand() < 0.03 ? pink : tmp, 70);
    }
    for (let i = 0; i < 24000; i++) {
      const r = 1500 - 2600 * Math.log(1 - rand() * 0.995), a = rand() * Math.PI * 2; if (r > 17000) continue;
      tmp.copy(diskCol).multiplyScalar(0.25 + rand() * 0.15); push(r * Math.cos(a), gauss() * 120, -r * Math.sin(a), tmp, 60);
    }
    const barAng = Math.PI - 27 * DEG;
    for (let i = 0; i < 16000; i++) {
      const along = Math.max(-1, Math.min(1, gauss() * 0.45)) * 4500, across = gauss() * 600;
      tmp.copy(bulgeCol).multiplyScalar(0.7 + rand() * 0.3);
      push(along * Math.cos(barAng) - across * Math.sin(barAng), gauss() * 350, -(along * Math.sin(barAng) + across * Math.cos(barAng)), tmp, 80);
    }
    for (let i = 0; i < 14000; i++) { tmp.copy(bulgeCol).multiplyScalar(0.8 + rand() * 0.2); push(gauss() * 1100, gauss() * 700, gauss() * 1100, tmp, 90); }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); geo.setAttribute('size', new THREE.Float32BufferAttribute(Sz, 1));
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, vertexColors: true,
      uniforms: { uPixelRatio: { value: this.renderer.getPixelRatio() }, uNearFade: { value: 500 }, uIntensity: { value: 0.85 } },
      vertexShader: `attribute float size; varying vec3 vColor; varying float vAlpha; uniform float uPixelRatio; uniform float uNearFade;
        void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); float d = max(-mv.z, 0.001);
          gl_PointSize = clamp(size * 300.0 / d, 1.6, 7.0) * uPixelRatio; vAlpha = smoothstep(uNearFade * 0.15, uNearFade, d);
          vColor = color; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `varying vec3 vColor; varying float vAlpha; uniform float uIntensity;
        void main(){ float r = length(gl_PointCoord - 0.5); if (r > 0.5) discard; float a = 1.0 - r * 2.0; gl_FragColor = vec4(vColor, a * a * vAlpha * uIntensity); }`,
    });
    const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.renderOrder = -1;
    return pts;
  },
  /** Dark dust lanes along the inner edges of the arms (normal blending darkens what is behind). */
  makeDustLanes() {
    const rand = rng(99), gauss = () => { let u = 0; while (!u) u = rand(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rand()); };
    const k = Math.tan(12 * DEG), P = [];
    for (let j = 0; j < 4; j++) {
      const Rj = 10000 * Math.exp(-k * j * Math.PI / 2);
      for (let i = 0; i < 6000; i++) {
        const r = 3200 + Math.pow(rand(), 1.2) * 11000, phi = Math.PI + Math.log(r / Rj) / k - 0.06;
        const rr = r - 220 + gauss() * 140, pp = phi + gauss() * 0.02;
        P.push(rr * Math.cos(pp), gauss() * 40, -rr * Math.sin(pp));
      }
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    const mat = new THREE.PointsMaterial({ color: 0x1a0f08, size: 340, sizeAttenuation: true, map: this.cloudTex, transparent: true, opacity: 0.32, depthWrite: false, depthTest: false });
    const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.renderOrder = 0; return pts;
  },
  buildNeighbourhood(rows, label) {   // live Gaia DR3 stars (added on top of the bundled HYG stars)
    const G = this.galaxy;
    if (G.neighbourhood) { G.scene.remove(G.neighbourhood); G.neighbourhood.geometry.dispose(); }
    if (label !== 'Gaia DR3') return;
    const pos = [], col = [], c = new THREE.Color();
    for (const [, ra, dec, d, bprp] of rows) {
      if (!(d > 0)) continue;
      const v = eqToScene(ra, dec).multiplyScalar(d); pos.push(v.x, v.y, v.z);
      c.set(bprp > 2 ? '#ff9b6a' : bprp > 1.2 ? '#ffc98f' : bprp > 0.7 ? '#fff0d8' : '#cfdcff'); col.push(c.r, c.g, c.b);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const p = new THREE.Points(geo, new THREE.PointsMaterial({ size: 2, sizeAttenuation: false, vertexColors: true, map: this.dotTex, transparent: true, opacity: 0.6, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending }));
    p.userData = { label, count: pos.length / 3 }; p.frustumCulled = false;
    G.neighbourhood = p; G.scene.add(p);
  },
  buildExoHosts(rows) {
    const G = this.galaxy;
    if (G.exoHosts) { G.scene.remove(G.exoHosts); G.exoHosts.geometry.dispose(); }
    const seen = new Set(), pos = [];
    for (const r of rows) {
      if (seen.has(r.hostname) || !(r.sy_dist > 0)) continue; seen.add(r.hostname);
      const v = eqToScene(+r.ra, +r.dec).multiplyScalar(+r.sy_dist); pos.push(v.x, v.y, v.z);
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    const p = new THREE.Points(geo, new THREE.PointsMaterial({ size: 12, sizeAttenuation: false, color: 0x6fe3a5, map: this.ringTex, transparent: true, depthTest: false, depthWrite: false, opacity: 0.7 }));
    p.userData = { hosts: seen.size, planets: rows.length }; p.frustumCulled = false;
    G.exoHosts = p; G.scene.add(p);
  },
  makeSelRing() {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.ringTex, color: 0xffd36e, sizeAttenuation: false, depthTest: false, transparent: true }));
    s.scale.set(0.06, 0.06, 1); s.visible = false; s.renderOrder = 10; return s;
  },
  addMarker(view, o) {
    const isHole = o.type === 'blackhole';
    const mat = new THREE.SpriteMaterial({ map: isHole ? this.holeTex : this.dotTex, color: isHole ? 0xff9a5a : colorFor(o), sizeAttenuation: false, depthTest: false, transparent: true, blending: isHole ? THREE.NormalBlending : THREE.AdditiveBlending });
    const s = new THREE.Sprite(mat);
    const base = view === 'galaxy' ? (o.type === 'sun' ? 0.04 : isHole ? 0.042 : o.extragalactic ? 0.02 : 0.026) : (o.type === 'moon' ? 0.012 : 0.018);
    s.scale.set(base, base, 1); s.userData.base = base; s.renderOrder = 5;
    this[view].sprites[o.id] = s; this[view].scene.add(s);
    if (view === 'galaxy') this.repositionGalaxyObject(o);
  },
  repositionGalaxyObject(o) {
    if (!o.views.includes('galaxy') || o.local) return;
    o.basePos = o.id === 'sun' ? SUN_GALACTIC.clone() : raDecDistToGalactocentric(o.ra, o.dec, o.dist);
    o.baseR = Math.hypot(o.basePos.x, o.basePos.z);
  },

  // ---------------- Solar System ----------------
  buildSolar() {
    const V = this.solar, S = V.scene;
    S.add(this.makeStarfield(9000, 5e4));
    S.add(new THREE.AmbientLight(0xffffff, 0.12));
    S.add(new THREE.PointLight(0xffffff, 3.0, 0, 0));
    V.sunMat = sunMaterial();
    const sun = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 48), V.sunMat);
    sun.userData.displayR = 0.16; sun.userData.realR = 696000 / 1.496e8;
    V.bodies.sun = sun; S.add(sun);
    V.corona = coronaSprite(); S.add(V.corona);
    this.addMarker('solar', byId.sun);
    const ATMOS = { venus: ['#ffe2a0', 3.5, 1.0], earth: ['#5aa8ff', 3.0, 1.2], mars: ['#ff9a6a', 4.0, 0.6], jupiter: ['#ffd9a8', 4.0, 0.6], saturn: ['#ffe8b0', 4.0, 0.6], uranus: ['#9ff4ff', 3.0, 0.9], neptune: ['#6f9bff', 3.0, 0.9], titan: ['#ffb24a', 2.5, 1.0] };
    for (const o of CATALOG.filter(o => o.views.includes('solar') && o.id !== 'sun')) {
      const earthR = 6371;
      const displayR = o.type === 'craft' ? 0.01 : o.type === 'comet' ? 0.012 : o.id === 'moon' ? 0.012 : o.type === 'moon' ? Math.max(0.006, 0.012 * Math.pow(o.rKm / 1737, 0.5)) : 0.03 * Math.pow(o.rKm / earthR, 0.45);
      let mat;
      if (o.id === 'earth') {
        const day = surfaceTexture('earth'), black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); black.needsUpdate = true;
        mat = earthMaterial(day, black, black);
        loadEarthTextures(t => { mat.uniforms.uDay.value = t.day; if (t.night) { mat.uniforms.uNight.value = t.night; mat.uniforms.uHasNight.value = 1; } if (t.spec) mat.uniforms.uSpec.value = t.spec; });
      } else {
        const tex = surfaceTexture(o.id, photo => { mat.map = photo; mat.needsUpdate = true; });
        mat = new THREE.MeshStandardMaterial({ map: tex, color: tex ? 0xffffff : o.color, roughness: 0.95, metalness: 0, emissive: o.type === 'craft' ? 0x888888 : 0x000000 });
      }
      const m = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 40), mat);
      m.userData.displayR = displayR; m.userData.realR = o.rKm / 1.496e8;
      m.rotation.order = 'ZYX';
      m.rotation.z = ({ earth: 23.4, mars: 25.2, saturn: 26.7, uranus: 97.8, neptune: 28.3, jupiter: 3.1 }[o.id] || 0) * DEG;
      if (ATMOS[o.id]) m.add(atmosphereMesh(...ATMOS[o.id]));
      if (o.id === 'earth') {
        const clouds = new THREE.Mesh(new THREE.SphereGeometry(1.012, 64, 40), new THREE.MeshStandardMaterial({ transparent: true, opacity: 0.8, depthWrite: false, roughness: 1 }));
        clouds.visible = false; m.add(clouds); V.clouds = clouds;
        new THREE.TextureLoader().load(TEX_BASE + 'earth_clouds_1024.png', t => { t.colorSpace = THREE.SRGBColorSpace; clouds.material.map = t; clouds.material.alphaMap = t; clouds.material.needsUpdate = true; clouds.visible = true; }, undefined, () => {});
      }
      if (o.id === 'saturn') {
        const rg = new THREE.RingGeometry(1.25, 2.3, 128, 1);
        const pos = rg.attributes.position, uv = rg.attributes.uv;
        for (let i = 0; i < pos.count; i++) { const r = Math.hypot(pos.getX(i), pos.getY(i)); uv.setXY(i, (r - 1.25) / 1.05, 0.5); }
        const ring = new THREE.Mesh(rg, new THREE.MeshStandardMaterial({ map: ringTexture(), side: THREE.DoubleSide, transparent: true, depthWrite: false, roughness: 1 }));
        ring.rotation.x = Math.PI / 2; m.add(ring);
      }
      V.bodies[o.id] = m; S.add(m);
      this.addMarker('solar', o);
      if (o.moon) {   // faint circle showing the moon's path around its planet
        const pts = []; for (let i = 0; i <= 96; i++) { const a = i / 96 * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(a), 0, -Math.sin(a))); }
        const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: o.color, transparent: true, opacity: 0.25, depthWrite: false }));
        V.moonOrbits[o.id] = line; S.add(line);
      }
    }
    this.applySizes();
    // belts
    const ast = beltPoints('asteroids', 3), kb = beltPoints('kuiper', 5);
    ast.material.uniforms.uPix.value = kb.material.uniforms.uPix.value = this.renderer.getPixelRatio();
    S.add(ast); S.add(kb); V.belts = [ast, kb];
    V.regions.push({ tk: 'rg_kuiper', pos: new THREE.Vector3(0, 3, -44), minDist: 25, priority: 1, layer: 'belts' });
    V.tail = cometTail(); S.add(V.tail);
    const gc = eqToEcl(raDecToUnit(266.41683, -29.00781)), dir = eclToScene(...gc).normalize();
    const arrow = new THREE.ArrowHelper(dir, new THREE.Vector3(0, 0, 0), 60, 0xffb36b, 4, 2);
    arrow.line.material.transparent = true; arrow.line.material.opacity = 0.5; S.add(arrow);
    V.regions.push({ tk: 'rg_gc', pos: dir.clone().multiplyScalar(62), minDist: 0, priority: 2 });
    this.selRing.solar = this.makeSelRing(); S.add(this.selRing.solar);
  },
  applySizes() {
    for (const [id, m] of Object.entries(this.solar.bodies)) {
      const r = this.solar.realSizes ? m.userData.realR : m.userData.displayR; m.scale.setScalar(r);
      if (id === 'sun') this.solar.corona.scale.setScalar(r * 11);
    }
  },
  updateOrbits(jd) {
    const V = this.solar;
    if (V.orbitEpoch != null && Math.abs(jd - V.orbitEpoch) < 365.25 * 20) return;
    V.orbitEpoch = jd;
    const ids = [...Object.keys(ELEMENTS), 'halley', ...Object.keys(DWARFS)];
    for (const id of ids) {
      if (!byId[id]) continue;
      if (V.orbits[id]) { V.scene.remove(V.orbits[id]); V.orbits[id].geometry.dispose(); }
      const n = id === 'halley' ? 600 : 360;
      const pts = DWARFS[id] ? dwarfPath(DWARFS[id], n) : orbitPath(id, jd, n);
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      geo.setAttribute('aFrac', new THREE.Float32BufferAttribute(pts.map((_, i) => i / n), 1));
      const line = new THREE.Line(geo, orbitTrailMaterial(new THREE.Color(byId[id].color).lerp(new THREE.Color('#ffffff'), 0.15)));
      line.frustumCulled = false; V.orbits[id] = line; V.scene.add(line);
    }
  },

  /** Shared per-frame quantities for a Julian date. */
  frameFor(jd) {
    if (this._fjd === jd && this.frame) return this.frame;
    const dt = (jd - nowJD()) * 86400;
    const sunAngle = -omegaAt(CONFIG.R0_PC) * dt;
    const years = Math.max(-2e6, Math.min(2e6, (jd - nowJD()) / 365.25));   // star motion is shown up to ±2 million years
    this._fjd = jd;
    return (this.frame = { dt, sunAngle, sunNow: rotateGalactic(SUN_GALACTIC, sunAngle), years });
  },
  /** Position of an object in a given view at Julian date jd (scene units). */
  positionOf(o, view, jd, out = new THREE.Vector3()) {
    if (view === 'galaxy') {
      const F = this.frameFor(jd);
      if (o.id === 'milkyway') return out.set(0, 0, 0);
      if (o.local) { out.copy(o.helio).addScaledVector(o.vel, F.years); return rotateGalactic(out, F.sunAngle, out).add(F.sunNow); }
      if (o.star && o.helio) { out.copy(o.helio).addScaledVector(o.vel, F.years); return rotateGalactic(out, F.sunAngle, out).add(F.sunNow); }
      if (!o.basePos) return out.set(0, 0, 0);
      if (o.halo || o.extragalactic) return out.copy(o.basePos);
      return rotateGalactic(o.basePos, -omegaAt(o.baseR) * F.dt, out);
    }
    if (o.id === 'sun') return out.set(0, 0, 0);
    if (o.moon) {
      const p = this.positionOf(byId[o.moon.planet], 'solar', jd, new THREE.Vector3());
      const planet = byId[o.moon.planet], pm = this.solar.bodies[o.moon.planet];
      const d = this.solar.realSizes ? o.moon.a / 1.496e8 : (pm ? pm.userData.displayR : 0.03) * (1.6 + Math.log2(o.moon.a / planet.rKm));
      const ang = 2 * Math.PI * ((jd - J2000) / o.moon.P) + o.moon.phase0;
      const v = new THREE.Vector3(Math.cos(ang) * d, 0, -Math.sin(ang) * d);
      if (pm) v.applyAxisAngle(new THREE.Vector3(0, 0, 1), pm.rotation.z);
      return out.copy(p).add(v);
    }
    const live = Live.horizons?.[o.id];
    if (live && Math.abs(jd - live.jd) < 2 && o.id !== 'voyager1') return out.copy(eclToScene(live.x, live.y, live.z));
    if (ELEMENTS[o.id]) return out.copy(eclToScene(...planetEcliptic(o.id, jd)));
    if (DWARFS[o.id]) return out.copy(eclToScene(...keplerElements(DWARFS[o.id], jd).p));
    if (o.id === 'halley') return out.copy(eclToScene(...halleyEcliptic(jd)));
    if (o.id === 'moon') {
      const e = planetEcliptic('earth', jd), r = Math.hypot(e[0], e[1]);
      const ux = -e[0] / r, uy = -e[1] / r, phi = 2 * Math.PI * ((((jd - 2451550.26) / 29.530589) % 1) + 1);
      const d = this.solar.realSizes ? 384400 / 1.496e8 : 0.07;
      return out.copy(eclToScene(e[0] + (ux * Math.cos(phi) - uy * Math.sin(phi)) * d, e[1] + (ux * Math.sin(phi) + uy * Math.cos(phi)) * d, e[2]));
    }
    if (o.id === 'voyager1') {
      if (live) {
        const r0 = Math.hypot(live.x, live.y, live.z), r = r0 + VOYAGER1.auPerYear * (jd - live.jd) / 365.25;
        return out.copy(eclToScene(live.x, live.y, live.z)).multiplyScalar(Math.max(r, 0) / r0);
      }
      const r = VOYAGER1.r0 + VOYAGER1.auPerYear * (jd - VOYAGER1.jd0) / 365.25;
      const [lo, la] = [VOYAGER1.lon * DEG, VOYAGER1.lat * DEG];
      return out.copy(eclToScene(Math.cos(la) * Math.cos(lo), Math.cos(la) * Math.sin(lo), Math.sin(la))).multiplyScalar(Math.max(r, 0));
    }
    return out.set(0, 0, 0);
  },
  isVisibleAt(o, jd) {
    if (o.id === 'voyager1') return jdToCalendar(Math.min(jd, 5e7)).year >= VOYAGER1.visibleAfterYear && jd < nowJD() + 365.25 * 100000;
    if (o.moon && !this.layers.moons) return false;
    return true;
  },

  /** Called every frame. */
  update(jd, selectedId, dt) {
    this.time += dt;
    const view = this.view, V = this.cur, tmp = new THREE.Vector3();
    const camDist = V.camera.position.distanceTo(this.controls.target);
    V.camera.near = Math.max(view === 'galaxy' ? 1e-7 : 1e-6, camDist / 2000);
    V.camera.far = camDist * 60 + (view === 'galaxy' ? 8e6 : 1e5);
    V.camera.updateProjectionMatrix();
    V.scene.children.forEach(c => { if (c.userData.followCamera) c.position.copy(V.camera.position); });
    const L = this.layers;

    if (view === 'galaxy') {
      const G = this.galaxy, F = this.frameFor(jd);
      G.particles.rotation.y = -PATTERN_OMEGA * F.dt; G.dust.rotation.y = G.particles.rotation.y;
      G.particles.material.uniforms.uNearFade.value = Math.min(500, camDist * 2);
      const far = THREE.MathUtils.smoothstep(camDist, 6e4, 3e5);
      G.mwDisk.material.opacity = far * 0.55; G.mwDisk.rotation.z = G.particles.rotation.y;
      G.coreGlow.material.opacity = 1 - far * 0.5;
      const pulse = 1 + 0.04 * Math.sin(this.time * 1.7);
      G.coreGlow2.scale.set(2500 * pulse, 2500 * pulse, 1);
      G.guides.forEach(g => { g.visible = L.grid && camDist > 1500 && camDist < 4e5; });
      if (G.sky) {
        G.sky.group.position.copy(F.sunNow); G.sky.group.rotation.y = F.sunAngle; G.sky.group.updateMatrixWorld();
        G.sky.starMat.uniforms.uYears.value = F.years; G.sky.conMat.uniforms.uYears.value = F.years;
        G.sky.starMat.uniforms.uTime.value = this.time;
        G.sky.starMat.uniforms.uCamLocal.value.copy(G.sky.group.worldToLocal(V.camera.position.clone()));
        const camToSun = V.camera.position.distanceTo(F.sunNow);
        G.sky.conLines.visible = L.constellations && camToSun < 4000;
        G.sky.conMat.uniforms.uOpacity.value = 0.5 * (1 - THREE.MathUtils.smoothstep(camToSun, 600, 4000));
      }
      for (const layer of [G.neighbourhood, G.exoHosts]) {
        if (!layer) continue; layer.position.copy(F.sunNow); layer.rotation.y = F.sunAngle; layer.visible = camDist < 3000;
      }
      for (const m of G.galaxyMeshes) m.visible = L.deepsky;
      for (const s of G.nebulaGlows) { this.positionOf(s.userData.obj, 'galaxy', jd, s.position); s.visible = L.deepsky; }
      for (const o of CATALOG) {
        const s = G.sprites[o.id]; if (!s) continue;
        this.positionOf(o, 'galaxy', jd, s.position);
        s.visible = L.deepsky || !o.gen || o.gen === 'hand';
      }
    } else {
      const S = this.solar;
      this.updateOrbits(jd);
      S.sunMat.uniforms.uTime.value = this.time;
      S.corona.material.rotation = this.time * 0.02;
      const earthPos = this.positionOf(byId.earth, 'solar', jd, new THREE.Vector3());
      for (const o of CATALOG) {
        if (!o.views.includes('solar')) continue;
        const s = S.sprites[o.id], b = S.bodies[o.id];
        this.positionOf(o, 'solar', jd, tmp);
        const vis = this.isVisibleAt(o, jd);
        if (s) { s.position.copy(tmp); s.visible = vis; }
        if (b) {
          b.position.copy(tmp); b.visible = vis; b.rotation.y += 0.05 * dt * (o.id === 'jupiter' || o.id === 'saturn' ? 2.4 : 1);
          const apparent = b.scale.x / Math.max(1e-9, b.position.distanceTo(V.camera.position));
          if (s) s.material.opacity = Math.max(0.1, Math.min(1, 1 - (apparent - 0.006) / 0.02));
        }
        if (S.moonOrbits[o.id]) {
          const ml = S.moonOrbits[o.id], planet = byId[o.moon.planet], pm = S.bodies[o.moon.planet];
          const d = S.realSizes ? o.moon.a / 1.496e8 : (pm ? pm.userData.displayR : 0.03) * (1.6 + Math.log2(o.moon.a / planet.rKm));
          this.positionOf(planet, 'solar', jd, ml.position); ml.scale.setScalar(d); ml.rotation.set(0, 0, pm ? pm.rotation.z : 0); ml.visible = vis && L.orbits && L.moons;
        }
        if (S.orbits[o.id]) { S.orbits[o.id].visible = L.orbits; S.orbits[o.id].material.uniforms.uHead.value = planetE(o.id, jd) / (2 * Math.PI); }
      }
      if (S.bodies.earth) S.bodies.earth.material.uniforms.uSunDir.value.copy(earthPos).negate().normalize();
      if (S.clouds) S.clouds.rotation.y += dt * 0.01;
      const years = (jd - J2000) / 365.25;
      const jup = planetEcliptic('jupiter', jd);
      for (const b of S.belts) { b.material.uniforms.uYears.value = years; b.material.uniforms.uJupL.value = Math.atan2(jup[1], jup[0]); b.visible = L.belts; }
      const hp = this.positionOf(byId.halley, 'solar', jd, new THREE.Vector3()), hv = this.positionOf(byId.halley, 'solar', jd + 1, new THREE.Vector3()).sub(hp).normalize();
      S.tail.userData.update(hp, hv, this.time);
    }
    const ring = this.selRing[view], sel = V.sprites[selectedId];
    ring.visible = !!sel && sel.visible !== false;
    if (sel) { ring.position.copy(sel.position); ring.material.opacity = sel.material.opacity ?? 1; ring.material.rotation = this.time * 0.8; }
    else if (selectedId && byId[selectedId]?.local && view === 'galaxy') { ring.visible = true; this.positionOf(byId[selectedId], 'galaxy', jd, ring.position); ring.material.opacity = 1; ring.material.rotation = this.time * 0.8; }
  },
  render() { this.post.render(this.cur.scene, this.cur.camera); },
  toScreen(p) {
    const v = p.clone().project(this.cur.camera);
    if (v.z > 1 || v.z < -1) return null;
    const el = this.renderer.domElement;
    return { x: (v.x + 1) / 2 * el.clientWidth, y: (1 - v.y) / 2 * el.clientHeight };
  },
};

const TEX_BASE = 'https://cdn.jsdelivr.net/gh/mrdoob/three.js@r170/examples/textures/planets/';
function loadEarthTextures(cb) {
  const L = new THREE.TextureLoader(), out = {};
  const done = () => cb(out);
  L.load(TEX_BASE + 'earth_atmos_2048.jpg', t => { t.colorSpace = THREE.SRGBColorSpace; out.day = t; done();
    L.load(TEX_BASE + 'earth_lights_2048.png', n => { n.colorSpace = THREE.SRGBColorSpace; out.night = n; done(); }, undefined, () => {});
    L.load(TEX_BASE + 'earth_specular_2048.jpg', s => { out.spec = s; done(); }, undefined, () => {});
  }, undefined, () => {});
}
/* =====================================================================
   MODULE 7 — UI
   ===================================================================== */
const $ = id => document.getElementById(id);
const lsGet = k => { try { return localStorage.getItem(k); } catch { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
const State = {
  jd: nowJD(), playing: true, live: true, reverse: false, speedIdx: 0,
  selected: null, follow: true, cat: 'all', query: '', view: 'galaxy', listLimit: 60,
  mode: lsGet('gx-mode') === 'detailed' ? 'detailed' : 'simple',
  fly: null, busy: false, seenTerms: new Set(), pendingTerms: new Set(),
};
const SPEED_DAYS = [1/86400, 1/24, 1, 7, 30.44, 365.25, 3652.5, 36525, 365250, 365.25e6, 3652.5e6];
const announce = msg => { $('announcer').textContent = ''; setTimeout(() => $('announcer').textContent = msg, 30); };
let toastTimer;
function toast(msg, ms = 3500) { const el = $('toast'); el.textContent = msg; el.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), ms); }
const nameOf = o => pick(CONTENT[o.id]?.n) || (o.names ? pick(o.names) : o.name);
const typeLabel = type => t('ty_' + type);
const typeOf = o => o.messier ? t('ty_' + o.messier.type) : typeLabel(o.type);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmtTime = ts => ts ? new Date(ts).toLocaleString(langInfo().locale, { dateStyle: 'medium', timeStyle: 'short' }) : '—';
const cap = s => s ? s[0].toLocaleUpperCase() + s.slice(1) : s;
const sleepMs = ms => new Promise(r => setTimeout(r, ms));

// ---------- Tooltips ----------
const Tooltip = {
  el: $('tooltip'), owner: null,
  show(target, text, x, y) {
    if (!text) return;
    this.el.textContent = text; this.el.hidden = false; this.owner = target;
    if (target) target.setAttribute('aria-describedby', 'tooltip');
    const r = target && x === undefined ? target.getBoundingClientRect() : { left: x, bottom: y, top: y };
    const w = this.el.offsetWidth, h = this.el.offsetHeight;
    this.el.style.left = Math.min(innerWidth - w - 8, Math.max(8, r.left)) + 'px';
    let top = r.bottom + 8; if (top + h > innerHeight - 8) top = r.top - h - 8;
    this.el.style.top = top + 'px';
  },
  hide() { this.el.hidden = true; if (this.owner) this.owner.removeAttribute('aria-describedby'); this.owner = null; },
  init() {
    const tipOf = e => e.target.closest?.('[data-tip]');
    document.addEventListener('mouseover', e => { const el = tipOf(e); if (el) this.show(el, el.dataset.tip); });
    document.addEventListener('mouseout', e => { if (tipOf(e)) this.hide(); });
    document.addEventListener('focusin', e => { const el = tipOf(e); if (el) this.show(el, el.dataset.tip); });
    document.addEventListener('focusout', e => { if (tipOf(e)) this.hide(); });
  },
};

function glossify(text) {
  return String(text || '').replace(/\[\[([a-z-]+)(?:\|([^\]]+))?\]\]/g, (_, key, label) => {
    const g = GLOSSARY[key]; label = label || key.replace(/-/g, ' ');
    if (!g) return label;
    const first = !State.seenTerms.has(key); State.pendingTerms.add(key);
    const btn = `<button type="button" class="term" data-tip="${g[1].replace(/"/g, '&quot;')}">${label}</button>`;
    return first ? `${btn}<span class="gloss"> (${g[0]})</span>` : btn;
  });
}
const plainText = s => String(s || '').replace(/\[\[[^|\]]+\|([^\]]+)\]\]/g, '$1').replace(/\[\[([^\]]+)\]\]/g, (_, k) => k.replace(/-/g, ' '));

// ---------- Explore drawer ----------
const CATS = [
  ['all', '✨', 'cat_all', () => true],
  ['planets', '🪐', 'cat_planets', o => ['sun', 'planet', 'dwarf', 'moon', 'comet', 'craft'].includes(o.type)],
  ['stars', '⭐', 'cat_stars', o => o.type === 'star'],
  ['constellations', '✳️', 'cat_constellations', o => o.type === 'constellation'],
  ['clusters', '🎆', 'cat_clusters', o => ['ocluster', 'gcluster', 'starcloud', 'asterism'].includes(o.type)],
  ['nebulae', '☁️', 'cat_nebulae', o => ['nebula', 'pnebula', 'snr'].includes(o.type)],
  ['exotic', '🕳️', 'cat_exotic', o => ['pulsar', 'magnetar', 'blackhole'].includes(o.type)],
  ['galaxies', '🌀', 'cat_galaxies', o => ['galaxyx', 'galaxy'].includes(o.type)],
];
const UI = {
  renderCats() {
    $('cats').innerHTML = CATS.map(([k, ic, key, test]) => `<button class="cat" data-cat="${k}" aria-pressed="${k === State.cat}">
      <span class="ic" aria-hidden="true">${ic}</span><span class="cl">${t(key)}</span><span class="cn">${num(CATALOG.filter(test).length)}</span></button>`).join('');
  },
  renderList() {
    const q = State.query.trim().toLowerCase();
    const test = CATS.find(c => c[0] === State.cat)[3];
    const score = o => {
      if (!q) return 0;
      const names = [nameOf(o), o.name, ...(o.aliases || [])].map(n => String(n).toLowerCase());
      if (names.some(n => n.startsWith(q))) return 1;
      if (names.some(n => n.includes(q))) return 2;
      if (typeOf(o).toLowerCase().includes(q)) return 3;
      return 99;
    };
    const items = CATALOG.map(o => [o, score(o)]).filter(([o, s]) => s < 99 && test(o)).sort((a, b) => a[1] - b[1] || (b[0].priority || 0) - (a[0].priority || 0));
    const shown = items.slice(0, State.listLimit);
    $('listInfo').textContent = items.length ? t('results', { x: num(items.length) }) : t('noResults');
    $('objList').innerHTML = shown.map(([o]) => `
      <li><button data-id="${o.id}" aria-current="${o.id === State.selected}">
        <span class="dot ${o.type === 'blackhole' ? 'bh' : ''}" style="--c:${colorFor(o)}"></span>
        <span class="oname">${esc(nameOf(o))}</span>
        <span class="otype">${esc(cap(typeOf(o)))}</span>
      </button></li>`).join('') + (items.length > shown.length ? `<li><button class="more" id="showMore">${t('showMore', { x: num(Math.min(60, items.length - shown.length)) })}</button></li>` : '');
    $('showMore') && ($('showMore').onclick = () => { State.listLimit += 60; this.renderList(); });
  },
  init() {
    this.renderCats(); this.renderList();
    $('cats').onclick = e => { const b = e.target.closest('[data-cat]'); if (!b) return; State.cat = b.dataset.cat; State.listLimit = 60;
      $('cats').querySelectorAll('.cat').forEach(c => c.setAttribute('aria-pressed', c.dataset.cat === State.cat)); this.renderList(); };
    $('search').addEventListener('input', e => { State.query = e.target.value; State.listLimit = 60; this.renderList(); });
    $('search').addEventListener('keydown', e => {
      if (e.key === 'Enter') { const first = $('objList').querySelector('button[data-id]'); if (first) select(first.dataset.id, { fly: true }); }
      if (e.key === 'ArrowDown') { e.preventDefault(); $('objList').querySelector('button[data-id]')?.focus(); }
    });
    $('objList').addEventListener('click', e => { const b = e.target.closest('button[data-id]'); if (b) { select(b.dataset.id, { fly: true }); if (innerWidth < 1100) Panels.close(); } });
    $('objList').addEventListener('keydown', e => {
      const btns = [...$('objList').querySelectorAll('button[data-id]')], i = btns.indexOf(document.activeElement);
      if (e.key === 'ArrowDown' && i < btns.length - 1) { e.preventDefault(); btns[i + 1].focus(); }
      if (e.key === 'ArrowUp') { e.preventDefault(); (i > 0 ? btns[i - 1] : $('search')).focus(); }
    });
  },
};

// ---------- Detail panel ----------
const niceLy = ly => ly < 100 ? Math.round(ly * 10) / 10 : ly < 1e4 ? Math.round(ly / 10) * 10 : Math.round(ly / 100) * 100;
function lightTime(seconds) { return seconds < 3600 ? t('minutes', { x: num(seconds / 60, seconds < 600 ? 1 : 0) }) : t('hours', { x: num(seconds / 3600, 1) }); }
function textFor(o) {
  const C = CONTENT[o.id];
  if (C) return { kid: pick(C.k), fact: pick(C.f) };
  if (o.gen && o.gen !== 'hand') return describe(o);
  return { kid: plainText(o.desc), fact: '' };
}
function factRows(o) {
  if (o.gen && o.gen !== 'hand' && !FACTS[o.id]) return generatedFacts(o);
  const F = FACTS[o.id] || {}, rows = [];
  if (o.views.includes('galaxy') && !['sun', 'milkyway'].includes(o.id)) {
    const ly = niceLy(o.dist * LY_PER_PC), d = ly < 100 ? 1 : 0;
    rows.push(['🔭', t('distance'), `${t('tLyAway', { x: fmtLy(o.dist * LY_PER_PC) })}<br><small>${t('tLightTravel', { x: num(ly, d) })}</small>`]);
  }
  if (F.sz) { const [u, v] = F.sz; rows.push(['📏', t('size'), t({ sun: 'tSizeSun', earth: 'tSizeEarth', ly: 'tSizeLy', km: 'tSizeKm' }[u], { x: num(v, v < 1 ? 2 : v < 10 ? 1 : 0) })]); }
  else if (o.galaxyKind && o.sizePc) rows.push(['📏', t('size'), t('tSizeLy', { x: fmtLy(o.sizePc * LY_PER_PC) })]);
  if (F.ms) rows.push(['⚖️', t('mass'), t(F.ms[0] === 'sun' ? 'tMassSun' : 'tMassEarth', { x: num(F.ms[1], F.ms[1] < 0.1 ? 3 : F.ms[1] < 10 ? 2 : 0) })]);
  if (F.tc != null) rows.push(['🌡️', t('temperature'), Array.isArray(F.tc) ? t('tTempRange', { a: num(F.tc[0]), b: num(F.tc[1]) }) : t('tTempC', { x: num(F.tc) })]);
  if (ELEMENTS[o.id]) { const P = Math.pow(ELEMENTS[o.id].a[0], 1.5); rows.push(['🗓️', t('yearLen'), P < 2 ? t('tYear', { x: num(P * 365.25) }) : t('tYearYears', { x: num(P, 1) })]); }
  if (DWARFS[o.id]) rows.push(['🗓️', t('yearLen'), t('tYearYears', { x: num(Math.pow(DWARFS[o.id].a, 1.5), 1) })]);
  if (o.id === 'halley') rows.push(['🗓️', t('yearLen'), t('tYearYears', { x: num(75.3, 1) })]);
  if (F.day) rows.push(['☀️', t('dayLen'), t('tDay', { x: num(F.day, F.day < 100 ? 1 : 0) })]);
  if (o.sfacts && o.type === 'star') { rows.push(['💡', t('brightness'), t('tLumSun', { x: num(o.sfacts.L, o.sfacts.L < 1 ? 3 : o.sfacts.L < 10 ? 1 : 0) })]); rows.push(['🚀', t('speedSpace'), t('tKms', { x: num(Math.round(o.sfacts.speed)) })]); }
  if (F.found) rows.push(['🔎', t('discovered'), F.found === 'ancient' ? t('tAncient') : F.found.launched ? t('tLaunched', { x: F.found.launched }) : `${F.found.y}${F.found.by ? ' · ' + esc(F.found.by) : ''}`]);
  if (o.moon) rows.push(...generatedFacts(o).filter(r => r[0] !== '📏'));
  return rows;
}
function liveText(o) {
  const jd = State.jd;
  if (o.views.includes('solar') && o.id !== 'sun') {
    if (!Scene.isVisibleAt(o, jd)) return t('tNotYet');
    const p = Scene.positionOf(o, 'solar', jd), e = Scene.positionOf(byId.earth, 'solar', jd);
    const isMoon = o.id === 'moon' || o.moon;
    const rSun = isMoon ? Scene.positionOf(o.moon ? byId[o.moon.planet] : byId.earth, 'solar', jd).length() : p.length();
    const rEarth = o.id === 'moon' ? 384400 / 1.496e8 : o.moon ? Scene.positionOf(byId[o.moon.planet], 'solar', jd).distanceTo(e) : p.distanceTo(e);
    const mk = au => num(au * 149.6, au * 149.6 < 10 ? 2 : au * 149.6 < 100 ? 1 : 0);
    return [t('tSunDist', { x: mk(rSun) }), o.id === 'earth' ? '' : t('tEarthDist', { x: mk(rEarth) }), t('tSunlight', { x: lightTime(rSun * 499) })].filter(Boolean).join('<br>');
  }
  if (o.views.includes('galaxy') && o.id !== 'milkyway' && !o.extragalactic && o.type !== 'constellation') {
    const pos = Scene.positionOf(o, 'galaxy', jd), rLy = Math.hypot(pos.x, pos.z) * LY_PER_PC;
    const baseR = o.baseR || Math.hypot(pos.x, pos.z);
    const lap = o.halo ? t('tHalo') : t('tGalLap', { x: num(2 * Math.PI / omegaAt(baseR) / 3.156e13) });
    return (o.id === 'sun' ? `<strong>${t('tYouAreHere')}</strong> ` : '') + t('tGalPos', { x: num(Math.round(rLy / 100) * 100) }) + '<br>' + lap;
  }
  return '';
}
function paintPortrait(cv, o) {
  const g = cv.getContext('2d'), W = cv.width, H = cv.height;
  if (o.type === 'constellation') {
    g.fillStyle = '#03050c'; g.fillRect(0, 0, W, H);
    const rows = Scene.galaxy.sky.rows, segs = o.cons.segs, idx = [...new Set(segs.flat())];
    const c = o.helio.clone().normalize(), up = Math.abs(c.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
    const ex = new THREE.Vector3().crossVectors(up, c).normalize(), ey = new THREE.Vector3().crossVectors(c, ex);
    const P = {}; let mx = 1e-6;
    for (const i of idx) { const d = rows[i].p.clone().normalize(), k = 1 / d.dot(c); P[i] = [d.dot(ex) * k, d.dot(ey) * k]; mx = Math.max(mx, Math.abs(P[i][0]) / (W * 0.42), Math.abs(P[i][1]) / (H * 0.4)); }
    const xy = i => [W / 2 - P[i][0] / mx, H / 2 - P[i][1] / mx];
    g.strokeStyle = 'rgba(127,178,255,0.75)'; g.lineWidth = 1.6;
    for (const [a, b] of segs) { const [x1, y1] = xy(a), [x2, y2] = xy(b); g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); }
    for (const i of idx) { const [x, y] = xy(i), r = Math.max(1.5, 5 - rows[i].mag); const [cr, cg, cb] = tempRGB(bvToTemp(rows[i].ci));
      const grd = g.createRadialGradient(x, y, 0, x, y, r * 2.4); grd.addColorStop(0, `rgba(${cr * 255 | 0},${cg * 255 | 0},${cb * 255 | 0},1)`); grd.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = grd; g.beginPath(); g.arc(x, y, r * 2.4, 0, Math.PI * 2); g.fill(); }
    return;
  }
  if (o.type === 'galaxyx') {
    g.fillStyle = '#03050c'; g.fillRect(0, 0, W, H);
    const kind = o.galaxyKind || ({ gxs: 'spiral', gxb: 'barred', gxe: 'elliptical', gxl: 'lenticular', gxi: 'irregular' }[o.messier?.type] || 'elliptical');
    const img = galaxyTexture(kind).image, ratio = o.messier?.minArcmin && o.messier?.majArcmin ? Math.max(0.25, o.messier.minArcmin / o.messier.majArcmin) : 0.7;
    g.save(); g.translate(W / 2, H / 2); g.rotate(((o.messier?.posAng || 30) - 90) * DEG); g.scale(1, ratio); g.globalCompositeOperation = 'lighter';
    g.drawImage(img, -H * 0.62, -H * 0.62, H * 1.24, H * 1.24); g.restore(); return;
  }
  if (o.type === 'moon' || o.type === 'dwarf') {
    if (!['moon', 'pluto'].includes(o.id)) {
      g.fillStyle = '#03050c'; g.fillRect(0, 0, W, H);
      const r = H * 0.34, x = W / 2, y = H / 2, grd = g.createRadialGradient(x - r * 0.4, y - r * 0.4, r * 0.1, x, y, r);
      grd.addColorStop(0, '#ffffff'); grd.addColorStop(0.25, o.color); grd.addColorStop(1, '#0a0a0a');
      g.fillStyle = grd; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); return;
    }
  }
  const view = ['starcloud', 'asterism'].includes(o.type) ? { ...o, type: 'ocluster' } : o;
  drawPortrait(cv, view, colorFor(o));
}
function detailsStamp(o) { return `${o.id}|${o.updated?.time}|${o.updated?.state}|${o.planets?.length || 0}|${State.view}|${getLang()}|${State.mode}`; }
function renderDetails() {
  const o = byId[State.selected]; if (!o) return;
  if (State.renderedFor !== o.id) { State.pendingTerms.forEach(k => State.seenTerms.add(k)); State.pendingTerms.clear(); State.renderedFor = o.id; }
  State.renderedStamp = detailsStamp(o);
  const { kid, fact } = textFor(o);
  const F = FACTS[o.id] || {};
  const up = o.updated || { source: '—', state: 'fallback' }, badge = { live: ['live', 'badgeLive'], cached: ['cached', 'badgeCached'] }[up.state] || ['fallback', 'badgeSample'];
  const rows = factRows(o);
  const cmp = F.sz && (F.sz[0] === 'sun' || F.sz[0] === 'earth') && o.id !== 'earth' ? F.sz : o.sfacts && o.type === 'star' && o.sfacts.kind !== 'wd' && !F.sz ? ['sun', o.sfacts.R] : null;
  const refName = cmp?.[0] === 'sun' ? pick(CONTENT.sun.n) : pick(CONTENT.earth.n);
  const otherView = o.views.length > 1 ? (State.view === 'galaxy' ? 'solar' : 'galaxy') : null;
  const en = getLang() === 'en';
  const planets = o.planets?.length ? `<p><strong>${t('knownPlanets')}:</strong> ${o.planets.map(p => `${esc(p.name)} (${p.year})`).join(', ')}</p>` : '';
  const coord = o.ra && o.views.includes('galaxy') && o.type !== 'constellation' ? `<p class="muted">RA ${o.ra.toFixed(3)}°, Dec ${o.dec.toFixed(3)}° (J2000)${o.star?.spect ? ' · spectral type ' + esc(o.star.spect) : ''}</p>` : '';
  const hasEnglish = o.desc || o.size;
  $('detBody').innerHTML = `
    <div class="hero"><canvas id="portrait" width="688" height="340" role="img" aria-label="${esc(nameOf(o))}"></canvas>
      <div class="herotag"><span class="chip">${esc(cap(typeOf(o)))}</span>${o.star?.con || o.messier?.con ? `<span class="chip ghost">✳️ ${esc(conName(o.star?.con || o.messier?.con))}</span>` : ''}</div></div>
    <h2 id="detTitle">${esc(nameOf(o))}</h2>
    ${getLang() !== 'en' && nameOf(o) !== o.name ? `<p class="sub">${esc(o.name)}</p>` : ''}
    <p class="kid reveal">${esc(kid)}</p>
    ${fact ? `<div class="funfact reveal"><strong>💡 ${t('funFact')}</strong><br>${esc(fact)}</div>` : ''}
    <div class="actions reveal">
      <button class="btn primary" id="detFly">✈ ${t('flyHere')}</button>
      <button class="btn" id="detFollow" aria-pressed="${State.follow}">◎ ${t('follow')}</button>
      ${'speechSynthesis' in window ? `<button class="btn" id="detSpeak">🔊 ${t('readAloud')}</button>` : ''}
      ${otherView ? `<button class="btn" id="detSwitch">${otherView === 'solar' ? '☀️ ' + t('openSolar') : '🌌 ' + t('showGalaxy')}</button>` : ''}
      ${o.id === 'earth' ? `<button class="btn accent" id="detEarth">🌍 ${t('exploreEarth')}</button>` : ''}
      ${o.id === 'sun' && State.view === 'galaxy' ? `<button class="btn" id="detSky">🔭 ${t('skyFromEarth')}</button>` : ''}
    </div>
    ${liveText(o) ? `<div class="live reveal" id="detLive">${liveText(o)}</div>` : '<div id="detLive"></div>'}
    <dl class="facts">${rows.map(([ic, k, v], i) => `<div class="frow" style="animation-delay:${80 + i * 55}ms"><dt><span aria-hidden="true">${ic}</span> ${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
    ${cmp ? `<figure class="compare reveal"><figcaption>${t('compareWith', { x: esc(refName) })}</figcaption><canvas id="compareCv" width="640" height="240" role="img" aria-label="${t('compareWith', { x: esc(refName) })}"></canvas><p id="compareNote" class="muted"></p></figure>` : ''}
    ${o.views.includes('galaxy') && o.id !== 'sun' && o.type !== 'constellation' ? `<p class="hint">${t('tLightYear')}</p>` : ''}
    ${hasEnglish ? `<details class="more" ${State.mode === 'detailed' ? 'open' : ''}>
      <summary>${en ? 'More science details' : t('moreDetails')}</summary>
      <div lang="en">
        ${o.desc ? `<p class="desc">${glossify(o.desc)}</p>` : ''}
        ${o.size ? `<dl>${[['Size', o.size], ['Mass / brightness', o.massLum], ['Temperature', o.temp], ['Discovery & classification', o.discovery]].filter(r => r[1]).map(([k, v]) => `<dt>${k}</dt><dd>${glossify(v)}</dd>`).join('')}</dl>` : ''}
        ${planets}${coord}
      </div></details>` : (coord || planets ? `<details class="more" ${State.mode === 'detailed' ? 'open' : ''}><summary>${en ? 'More science details' : t('moreDetails')}</summary><div lang="en">${planets}${coord}</div></details>` : '')}
    <p class="prov"><span class="badge ${badge[0]}">${t(badge[1])}</span> ${t('lastUpdated')}: ${fmtTime(up.time)} — ${esc(up.source)}</p>`;
  const panel = $('details'); panel.hidden = false; panel.classList.remove('enter'); void panel.offsetWidth; panel.classList.add('enter');
  paintPortrait($('portrait'), o);
  if (cmp) {
    const ratio = cmp[1], ok = drawCompare($('compareCv'), ratio, colorFor(o), cmp[0] === 'sun' ? '#ffd54a' : '#5fa3ff', refName, nameOf(o));
    if (!ok || ratio > 60) $('compareNote').textContent = ratio > 1 ? t('tooBigToDraw', { x: num(ratio) }) : '';
  }
  $('detFly').onclick = () => flyTo(o.id);
  $('detFollow').onclick = e => { State.follow = !State.follow; e.currentTarget.setAttribute('aria-pressed', State.follow); };
  $('detSpeak') && ($('detSpeak').onclick = () => speak(`${nameOf(o)}. ${kid} ${fact || ''}`));
  $('detSwitch') && ($('detSwitch').onclick = async () => { await setView(otherView, { animate: true }); flyTo(o.id); renderDetails(); });
  $('detEarth') && ($('detEarth').onclick = () => setView('earth', { animate: true }));
  $('detSky') && ($('detSky').onclick = () => skyFromEarth());
}
function closeDetails() { $('details').hidden = true; State.selected = null; UI.renderList(); $('viewport').focus(); }

// ---------- Selection, views & camera ----------
let selectSeq = 0;   // only the most recent selection request may finish
function select(id, { fly = false, quiet = false } = {}) {
  const o = byId[id]; if (!o) return;
  const seq = ++selectSeq;
  if (!o.views.includes(State.view)) {
    return setView(o.views[0], { animate: true }).then(() => { if (seq !== selectSeq || !o.views.includes(State.view)) return; State.selected = id; renderDetails(); UI.renderList(); if (fly) flyTo(id); });
  }
  State.selected = id;
  if (o.type === 'constellation' && !Scene.layers.constellations) { Scene.layers.constellations = true; renderLayerChips(); }
  renderDetails(); UI.renderList();
  if (fly) flyTo(id);
  if (!quiet) announce(`${nameOf(o)}. ${typeOf(o)}.`);
}
function flash(on) { $('flash').classList.toggle('on', on); }
/** Animate the camera. target: Vector3, dist: number, dir: optional Vector3 (from target toward camera). */
/** Stop the current camera flight. Anyone waiting for it is released, so nothing waits forever. */
function cancelFly() { const f = State.fly; State.fly = null; f?.resolve?.(); }
function tween({ target, dist, dir, dur = 1.8, follow }) {
  cancelFly();   // a new flight replaces the old one, which counts as finished
  return new Promise(resolve => {
    const V = Scene.cur, ctl = Scene.controls;
    const dirFrom = V.camera.position.clone().sub(ctl.target).normalize();
    let dirTo = dir ? dir.clone().normalize() : dirFrom.clone();
    if (!dir && Math.abs(dirTo.y) < 0.25) { dirTo.y = 0.35; dirTo.normalize(); }
    State.fly = { from: ctl.target.clone(), to: target.clone(), follow, dirFrom, dirTo, d0: V.camera.position.distanceTo(ctl.target), d1: dist, t: 0, dur: reducedMotion ? 0.001 : dur, resolve };
  });
}
function stepFly(dt) {
  const f = State.fly; if (!f) return;
  f.t = Math.min(1, f.t + dt / f.dur);
  const e = f.t < 0.5 ? 4 * f.t ** 3 : 1 - (-2 * f.t + 2) ** 3 / 2;
  const goal = f.follow ? f.follow() : f.to;
  const target = f.from.clone().lerp(goal, e);
  const dist = Math.exp(Math.log(f.d0) + (Math.log(f.d1) - Math.log(f.d0)) * e);
  const dir = f.dirFrom.clone().lerp(f.dirTo, e).normalize();
  Scene.controls.target.copy(target); Scene.cur.camera.position.copy(target).addScaledVector(dir, dist);
  if (f.t >= 1) { State.fly = null; f.resolve?.(); }
}
function viewDistanceFor(o) {
  if (State.view === 'galaxy') {
    if (o.id === 'milkyway') return 30000;
    if (o.type === 'constellation') return 0.002;
    return Math.max(o.vr ?? 5, 0.3) * 4;
  }
  const b = Scene.solar.bodies[o.id];
  if (b && o.type !== 'craft' && o.type !== 'comet') return Math.max(b.scale.x * 14, 0.002);
  return (o.solarVr ?? 0.5) * (o.id === 'voyager1' ? 6 : 3);
}
function flyTo(id) {
  const o = byId[id]; if (!o) return;
  if (!o.views.includes(State.view)) { setView(o.views[0], { animate: true }).then(() => flyTo(id)); return; }
  if (o.type === 'constellation') {     // stand at the Sun and look toward the constellation
    const sun = Scene.positionOf(byId.sun, 'galaxy', State.jd), dirOut = Scene.positionOf(o, 'galaxy', State.jd).sub(sun).normalize();
    return tween({ target: sun.clone().addScaledVector(dirOut, 0.004), dist: 0.004, dir: dirOut.clone().negate(), dur: 2.2 });
  }
  const goal = o.id === 'milkyway' ? new THREE.Vector3(-1500, 0, 0) : Scene.positionOf(o, State.view, State.jd);
  const dir = o.id === 'milkyway' ? new THREE.Vector3(0, 0.74, 0.67) : undefined;
  return tween({ target: goal, dist: viewDistanceFor(o), dir, dur: 2.0, follow: o.id === 'milkyway' ? null : () => Scene.positionOf(o, State.view, State.jd) });
}
function skyFromEarth() {
  const o = byId['con-Ori'] || byId['con-UMa'];
  if (o) { Scene.layers.constellations = true; Scene.layers.starnames = true; renderLayerChips(); flyTo(o.id); }
  toast(t('skyHint'), 9000);
}
let lastFollowPos = null;
function stepFollow() {
  if (!State.follow || !State.selected || State.fly || State.selected === 'milkyway') { lastFollowPos = null; return; }
  const o = byId[State.selected];
  if (!o.views.includes(State.view) || o.type === 'constellation') return;
  const p = Scene.positionOf(o, State.view, State.jd);
  if (lastFollowPos && lastFollowPos.id === o.id && lastFollowPos.view === State.view) {
    const delta = p.clone().sub(lastFollowPos.p);
    Scene.controls.target.add(delta); Scene.cur.camera.position.add(delta);
  }
  lastFollowPos = { id: o.id, view: State.view, p };
}
async function setView(view, opts = {}) {
  // if a switch is already running, wait for it, then switch (never drop the request)
  while (State.busy) await State.busy;
  if (view === State.view) return;
  let release; State.busy = new Promise(r => release = r);
  // safety net: a switch can never block the app for more than 12 seconds
  const guard = setTimeout(() => { cancelFly(); }, 12000);
  try { await switchView(view, opts); }
  finally { clearTimeout(guard); const b = State.busy; State.busy = null; flash(false); release(); }
}
async function switchView(view, { animate = false } = {}) {
  const from = State.view;
  const anim = animate && !reducedMotion && Scene.renderer;
  {
    if (anim) {
      if (from === 'galaxy' && view !== 'galaxy') {
        toast(t(view === 'earth' ? 'tr_toEarth' : 'tr_toSolar'), 2200);
        await tween({ target: Scene.positionOf(byId.sun, 'galaxy', State.jd), dist: 0.01, dur: 1.5, follow: () => Scene.positionOf(byId.sun, 'galaxy', State.jd) });
      } else if (from === 'solar' && view === 'galaxy') {
        toast(t('tr_toGalaxy'), 2200);
        await tween({ target: new THREE.Vector3(), dist: 900, dur: 1.4 });
      } else if (from === 'solar' && view === 'earth') {
        toast(t('tr_toEarth'), 2200);
        await tween({ target: Scene.positionOf(byId.earth, 'solar', State.jd), dist: 0.12, dur: 1.4, follow: () => Scene.positionOf(byId.earth, 'solar', State.jd) });
      }
      flash(true); await sleepMs(380);
    }
    State.view = view;
    for (const v of ['galaxy', 'solar', 'earth']) { const b = $('view-' + v); b.setAttribute('aria-pressed', v === view); }
    moveDockIndicator();
    const isEarth = view === 'earth';
    document.body.classList.toggle('earthmode', isEarth);
    document.body.dataset.view = view;
    $('viewport').hidden = isEarth; $('labels').hidden = isEarth;
    if (isEarth) { $('details').hidden = true; Panels.close(); Earth.show(); }
    else {
      Earth.hide(); Scene.setView(view);
      if (anim && view === 'solar') { Scene.solar.camera.position.set(0, 140, 170); Scene.controls.target.set(0, 0, 0); }
      if (anim && view === 'galaxy') { const s = Scene.positionOf(byId.sun, 'galaxy', State.jd); Scene.controls.target.copy(s); Scene.galaxy.camera.position.copy(s).add(new THREE.Vector3(0, 0.02, 0.03)); }
    }
    renderLayerChips();
    if (State.selected && !byId[State.selected].views.includes(view)) { $('details').hidden = true; State.selected = null; UI.renderList(); }
    announce(t({ galaxy: 'viewGalaxy', solar: 'viewSolar', earth: 'viewEarth' }[view]));
    if (anim) {
      flash(false);
      if (view === 'solar') await tween({ target: new THREE.Vector3(), dist: 15, dir: new THREE.Vector3(0, 0.6, 0.8), dur: 2.2 });
      if (view === 'galaxy') await tween({ target: Scene.positionOf(byId.sun, 'galaxy', State.jd), dist: 120, dur: 2.2, follow: () => Scene.positionOf(byId.sun, 'galaxy', State.jd) });
    }
  }
}

// ---------- Picking & labels ----------
const Labels = {
  pool: new Map(), screen: [],
  el(id, cls) {
    let e = this.pool.get(id);
    if (!e) { e = document.createElement('div'); e.className = 'label ' + (cls || ''); if (cls !== 'region') e.dataset.id = id; $('labels').appendChild(e); this.pool.set(id, e); }
    return e;
  },
  update() {
    const V = Scene.cur, view = State.view, used = [], shown = new Set(), L = Scene.layers;
    const cam = V.camera.position, camDist = cam.distanceTo(Scene.controls.target);
    const cands = []; this.screen = [];
    const tmp = new THREE.Vector3();
    const sunPos = view === 'galaxy' ? Scene.positionOf(byId.sun, 'galaxy', State.jd) : null;
    const camToSun = sunPos ? cam.distanceTo(sunPos) : 0;
    for (const o of CATALOG) {
      if (!o.views.includes(view)) continue;
      const spr = V.sprites[o.id];
      if (spr && !spr.visible) continue;
      let pos, pr = (o.priority || 0) + (o.id === State.selected ? 100 : 0), cls = '', pickable = true, labelOk = true;
      if (spr) pos = spr.position;
      else if (o.local || o.star) {
        pos = Scene.positionOf(o, view, State.jd, new THREE.Vector3());
        if (o.type === 'star') {
          const d = Math.max(1e-4, pos.distanceTo(cam)), m = o.star.absMag + 5 * Math.log10(d / 10);
          pickable = m < 6.5; labelOk = L.starnames && m < (camToSun < 30 ? 2.6 : 2.0); pr += 3 - m;
        } else if (o.type === 'constellation') {
          pickable = false; labelOk = L.constellations && camToSun < 60; cls = 'con';
        }
      } else continue;
      if (view === 'solar' && o.moon) { const pl = Scene.solar.bodies[o.moon.planet]; labelOk = pl && cam.distanceTo(pl.position) < 4; }
      if (o.extragalactic && camDist < 8000 && o.id !== State.selected) labelOk = false;
      const text = o.id === 'sun' && view === 'galaxy' ? `${nameOf(o)} — ${t('tYouAreHere')}` : nameOf(o);
      cands.push({ key: o.id, text, pos, pr, cls: o.id === 'sun' && view === 'galaxy' ? 'here' : cls, o, pickable, labelOk: labelOk || o.id === State.selected });
    }
    V.regions.forEach((r, i) => {
      if (camDist < (r.minDist || 0) || (r.maxDist && camDist > r.maxDist) || (r.layer && !L[r.layer])) return;
      let pos = r.pos;
      if (r.rotates === 'pattern') pos = r.pos.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), Scene.galaxy.particles.rotation.y);
      cands.push({ key: `${view}-region-${i}`, text: r.tk ? t(r.tk, r.tv?.()) : r.text, pos, pr: r.priority - 5, cls: r.big ? 'region big' : 'region', labelOk: true });
    });
    cands.sort((a, b) => b.pr - a.pr);
    for (const c of cands) {
      const p = Scene.toScreen(c.pos); if (!p) continue;
      if (c.o && c.pickable) this.screen.push({ o: c.o, x: p.x, y: p.y, pr: c.pr });
      if (!c.labelOk) continue;
      const isRegion = c.cls.startsWith('region');
      const e = this.el(c.key, isRegion ? 'region' : c.cls);
      if (e._t !== c.text) { e.textContent = c.text; e._t = c.text; }
      if (c.cls === 'region big') e.classList.add('big');
      const w = e.offsetWidth || c.text.length * 8, h = 24;
      const x = p.x + (isRegion || c.cls === 'con' ? -w / 2 : 12), y = p.y - (isRegion || c.cls === 'con' ? 11 : 25);
      if (x < -w || y < -h || x > innerWidth || y > innerHeight) continue;
      const box = [x - 2, y - 2, x + w + 2, y + h + 2];
      if (used.some(b => !(box[2] < b[0] || box[0] > b[2] || box[3] < b[1] || box[1] > b[3]))) continue;
      used.push(box); shown.add(c.key);
      e.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      e.classList.toggle('sel', c.key === State.selected);
    }
    for (const [k, e] of this.pool) e.style.display = shown.has(k) ? '' : 'none';
  },
};
function pickAt(x, y) {
  const rect = Scene.renderer.domElement.getBoundingClientRect(), cx = x + rect.left, cy = y + rect.top;
  for (const e of Labels.pool.values()) {
    if (!e.dataset.id || e.style.display === 'none') continue;
    const r = e.getBoundingClientRect();
    if (cx >= r.left && cx <= r.right && cy >= r.top && cy <= r.bottom) return byId[e.dataset.id];
  }
  let best = null, bestScore = Infinity;
  for (const s of Labels.screen) {
    const d = Math.hypot(s.x - x, s.y - y);
    if (d < 22) { const score = d - s.pr * 0.6; if (score < bestScore) { best = s.o; bestScore = score; } }
  }
  return best;
}

// ---------- Breadcrumb & scale read-out ----------
function updateHud() {
  const view = State.view;
  let crumbs = ['universe', 'milkyway', 'neighbourhood'];
  if (view === 'galaxy') {
    const d = Scene.galaxy.camera.position.distanceTo(Scene.controls.target);
    crumbs = d > 2.5e5 ? ['universe'] : d > 3000 ? ['universe', 'milkyway'] : crumbs;
  } else crumbs = [...crumbs, 'solar', ...(view === 'earth' ? ['earth'] : [])];
  const html = crumbs.map((c, i) => `${i ? '<span class="sep" aria-hidden="true">›</span>' : ''}<button class="crumb" data-crumb="${c}" ${i === crumbs.length - 1 ? 'aria-current="location"' : ''}>${t('cr_' + c)}</button>`).join('');
  if ($('crumbs')._h !== html) { $('crumbs').innerHTML = html; $('crumbs')._h = html; }
  if (view === 'earth') { $('hud').hidden = true; return; }
  $('hud').hidden = false;
  const cam = Scene.cur.camera, d = cam.position.distanceTo(Scene.controls.target);
  const w = 2 * d * Math.tan(cam.fov * DEG / 2) * cam.aspect;
  let txt;
  if (view === 'galaxy' && w * LY_PER_PC < 1) { $('hud').hidden = true; return; }  // standing at the Sun looking at the sky: no scale
  if (view === 'galaxy') { const ly = w * LY_PER_PC; txt = ly > 1e6 ? t('u_mly', { x: num(ly / 1e6, ly < 1e7 ? 1 : 0) }) : t('u_ly', { x: fmtLy(ly) }); }
  else txt = w > 0.5 ? t('u_au', { x: num(w, w < 10 ? 1 : 0) }) : t('u_km', { x: num(Math.round(w * 1.496e8 / 1000) * 1000) });
  const s = t('hudWidth', { x: txt }); if ($('hudText').textContent !== s) $('hudText').textContent = s;
}
async function goCrumb(c) {
  if (c === 'earth') return setView('earth', { animate: true });
  if (c === 'solar') return setView('solar', { animate: true });
  if (State.view !== 'galaxy') await setView('galaxy', { animate: true });
  if (c === 'universe') tween({ target: UNIVERSE_TARGET, dist: 2.2e6, dir: new THREE.Vector3(0.3, 0.55, 0.78), dur: 3 });
  if (c === 'milkyway') flyTo('milkyway');
  if (c === 'neighbourhood') tween({ target: Scene.positionOf(byId.sun, 'galaxy', State.jd), dist: 120, dur: 2.2, follow: () => Scene.positionOf(byId.sun, 'galaxy', State.jd) });
}
const UNIVERSE_TARGET = new THREE.Vector3();

// ---------- Layer chips ----------
function renderLayerChips() {
  const view = State.view;
  if (view === 'earth') { $('layerChips').hidden = true; return; }
  $('layerChips').hidden = false;
  const L = Scene.layers;
  const list = view === 'galaxy' ? [['constellations', 'ly_constellations'], ['starnames', 'ly_starnames'], ['deepsky', 'ly_deepsky'], ['grid', 'ly_grid'], ['effects', 'ly_effects']]
    : [['orbits', 'ly_orbits'], ['moons', 'ly_moons'], ['belts', 'ly_belts'], ['realSizes', 'realSizes'], ['effects', 'ly_effects']];
  $('layerChips').innerHTML = list.map(([k, key]) =>
    `<button class="toggle" data-layer="${k}" aria-pressed="${k === 'realSizes' ? Scene.solar.realSizes : !!L[k]}"><span>${t(key)}</span><i class="sw" aria-hidden="true"></i></button>`).join('') +
    (view === 'galaxy' ? `<button class="btn accent wide" id="skyBtn">🔭 ${t('skyFromEarth')}</button>` : '');
  $('layerChips').querySelectorAll('[data-layer]').forEach(b => b.onclick = () => {
    const k = b.dataset.layer;
    if (k === 'realSizes') { Scene.solar.realSizes = !Scene.solar.realSizes; Scene.applySizes(); }
    else if (k === 'effects') { Scene.setEffects(!L.effects); }
    else L[k] = !L[k];
    renderLayerChips();
  });
  $('skyBtn') && ($('skyBtn').onclick = () => { if (innerWidth < 1100) Panels.close(); skyFromEarth(); });
}

// ---------- Time ----------
const sliderToYears = v => Math.sign(v) * (Math.pow(10, Math.abs(v) / 1000 * 9) - 1);
const yearsToSlider = y => Math.sign(y) * Math.min(1000, Math.log10(Math.abs(y) + 1) / 9 * 1000);
function bigYears(years) {
  const a = Math.abs(years);
  if (a >= 1e9) return t('byears', { x: num(a / 1e9, 2) });
  if (a >= 1e6) return t('myears', { x: num(a / 1e6, a >= 1e8 ? 0 : 2) });
  return t('years', { x: num(a, a < 10 ? 1 : 0) });
}
function describeJD(jd, showTime) {
  const off = (jd - nowJD()) / 365.25;
  if (Math.abs(off) > 200000) return { main: t(off > 0 ? 'bigFuture' : 'bigPast', { x: bigYears(off) }), sub: t('noCalendar') };
  const c = jdToCalendar(jd), d = new Date(Date.UTC(2000, c.month - 1, c.day, c.hour, c.minute));
  d.setUTCFullYear(c.year);
  let main;
  try {
    main = new Intl.DateTimeFormat(langInfo().locale, { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC', ...(c.year <= 0 ? { era: 'short' } : {}), ...(showTime ? { hour: '2-digit', minute: '2-digit' } : {}) }).format(d);
    if (showTime) main += ' UTC';
  } catch { main = `${c.year}-${c.month}-${c.day}`; }
  const sub = Math.abs(off) < 1 / 365.25 / 24 ? t('present') : t(off > 0 ? 'future' : 'past', { x: Math.abs(off) < 1 / 12 ? t('hours', { x: num(Math.abs(off) * 8766, 0) }) : bigYears(off) });
  return { main, sub };
}
let sliderDragging = false;
const Time = {
  init() {
    this.fillSpeeds();
    $('speedSel').onchange = e => this.setSpeed(+e.target.value);
    $('playBtn').onclick = () => this.togglePlay();
    $('revBtn').onclick = () => { State.reverse = !State.reverse; $('revBtn').setAttribute('aria-pressed', State.reverse); if (State.reverse) this.leaveLive(); };
    $('nowBtn').onclick = () => this.goLive();
    const sl = $('timeSlider');
    sl.addEventListener('input', () => { sliderDragging = true; this.leaveLive(); State.jd = nowJD() + sliderToYears(+sl.value) * 365.25; });
    sl.addEventListener('change', () => { sliderDragging = false; });
    const go = () => { const y = parseInt($('yearInput').value, 10); if (!Number.isFinite(y)) return; this.leaveLive(); State.jd = calendarToJD(y, 1, 1); announce(String(y)); };
    $('goYear').onclick = go;
    $('yearInput').addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
    this.syncButtons();
  },
  fillSpeeds() { $('speedSel').innerHTML = SPEED_DAYS.map((_, i) => `<option value="${i}">${t('sp' + i)}</option>`).join(''); $('speedSel').value = State.speedIdx; },
  setSpeed(i) {
    State.speedIdx = Math.max(0, Math.min(SPEED_DAYS.length - 1, i)); $('speedSel').value = State.speedIdx;
    if (State.speedIdx !== 0) this.leaveLive();
    if (State.speedIdx >= 7 && State.view === 'galaxy' && !State.motionHinted) { State.motionHinted = true; toast(t('starsMove'), 7000); }
    announce(t('sp' + State.speedIdx));
  },
  togglePlay() { State.playing = !State.playing; if (!State.playing) State.live = false; this.syncButtons(); announce(t(State.playing ? 'play' : 'pause')); },
  leaveLive() { if (State.live) { State.live = false; this.syncButtons(); } },
  goLive() {
    State.live = true; State.playing = true; State.reverse = false; State.jd = nowJD();
    $('revBtn').setAttribute('aria-pressed', false); State.speedIdx = 0; $('speedSel').value = 0;
    this.syncButtons(); announce(t('liveNow'));
  },
  syncButtons() {
    $('playBtn').innerHTML = State.playing ? '<span aria-hidden="true">❚❚</span>' : '<span aria-hidden="true">▶</span>';
    $('playBtn').setAttribute('aria-label', t(State.playing ? 'pause' : 'play'));
    $('playBtn').dataset.tip = t(State.playing ? 'pause' : 'play');
    $('nowBtn').setAttribute('aria-pressed', State.live);
  },
  step(dt) {
    if (State.live) { State.jd = nowJD(); return; }
    if (State.playing && !sliderDragging) State.jd += dt * SPEED_DAYS[State.speedIdx] * (State.reverse ? -1 : 1);
    const lim = 5e9 * 365.25; State.jd = Math.max(nowJD() - lim, Math.min(nowJD() + lim, State.jd));
  },
  lastText: '', lastRender: 0,
  render(force) {
    const now = performance.now(); if (!force && now - this.lastRender < 120) return; this.lastRender = now;
    const d = describeJD(State.jd, State.speedIdx <= 2 || State.live);
    const sub = State.live ? t('liveNow') : d.sub, txt = d.main + '|' + sub;
    if (txt !== this.lastText) { $('simDateMain').textContent = d.main; $('simDateSub').textContent = sub; this.lastText = txt; }
    if (!sliderDragging) {
      const v = Math.round(yearsToSlider((State.jd - nowJD()) / 365.25)), sl = $('timeSlider');
      if (+sl.value !== v) sl.value = v;
      sl.setAttribute('aria-valuetext', `${d.main}, ${sub}`);
    }
  },
};

// ---------- Speech ----------
let voiceOn = true;
function hasVoice() {
  if (!('speechSynthesis' in window)) return false;
  const vs = speechSynthesis.getVoices(); if (!vs.length) return true;
  return vs.some(v => v.lang.toLowerCase().startsWith(getLang()));
}
let speechTimers = [], speechGen = 0;
function stopSpeaking() {
  speechGen++;                                   // events from older narrations are ignored from now on
  speechTimers.forEach(clearTimeout); speechTimers = [];
  if ('speechSynthesis' in window) speechSynthesis.cancel();
}
/** Read text aloud. onEnd is called once when it finishes, fails, or takes far too long:
 *  some browsers (Edge's online voices, Chrome's long-sentence cut-off) never report the end. */
function speak(text, onEnd) {
  stopSpeaking();
  const gen = speechGen, live = () => gen === speechGen;
  let finished = false, started = false;
  const start = Date.now(), minMs = 2500 + text.length * 45;
  const finish = () => {
    if (finished || !live()) return; finished = true;
    speechTimers.forEach(clearTimeout); speechTimers = [];
    if (onEnd) speechTimers.push(setTimeout(() => live() && onEnd(), Math.max(0, minMs - (Date.now() - start))));
  };
  if (!('speechSynthesis' in window) || !hasVoice()) { finish(); return; }
  const giveUp = () => { if (!live()) return; speechSynthesis.cancel(); finish(); };
  // watchdogs: the voice must start within 4 s, and finish within ~1.5× normal speaking time
  speechTimers.push(setTimeout(() => { if (!started) giveUp(); }, 4000));
  speechTimers.push(setTimeout(giveUp, 5000 + text.length * 110));
  const parts = (text.match(/[^.!?।。！？]+[.!?।。！？]*\s*/g) || [text]).map(x => x.trim()).filter(Boolean);   // short pieces avoid the ~15 s cut-off
  const voice = speechSynthesis.getVoices().find(v => v.lang.toLowerCase().startsWith(getLang()));
  const next = () => {
    if (finished || !live()) return;
    const part = parts.shift(); if (!part) return finish();
    const u = new SpeechSynthesisUtterance(part);
    u.lang = langInfo().speech; u.rate = 0.95; if (voice) u.voice = voice;
    window.__gxUtterance = u;                    // keep a reference (Chrome can drop it and never fire onend)
    u.onstart = () => { started = true; };
    u.onend = () => live() && next();
    u.onerror = e => { if (live() && e?.error !== 'interrupted' && e?.error !== 'canceled') giveUp(); };
    speechSynthesis.speak(u);
    if (speechSynthesis.paused) speechSynthesis.resume();
  };
  next();
}

// ---------- Guided tour ----------
const Tour = {
  stops: ['milkyway', 'sun', 'con-Ori', 'betelgeuse', 'm42', 'pleiades', 'sirius', 'proxima', 'm1', 'crabpsr', 'm57', 'omegacen', 'sgra', 'lmc', 'm31', 'm87',
          'earth', 'moon', 'mars', 'ceres', 'jupiter', 'europa', 'saturn', 'titan', 'pluto', 'voyager1'],
  i: -1, timer: null, paused: false, active: false,
  start() { if (!State.live || State.speedIdx !== 0) { Time.setSpeed(0); Time.goLive(); } this.stops = this.stops.filter(id => byId[id]); this.active = true; this.paused = false; $('tour').hidden = false; document.body.classList.add('touring'); Panels.close(); this.go(0); $('tourNext').focus(); },
  stop() { this.active = false; clearTimeout(this.timer); $('tour').hidden = true; document.body.classList.remove('touring'); stopSpeaking(); },
  text(o) { const x = textFor(o); return `${x.kid} ${x.fact || ''}`.trim(); },
  go(i) {
    if (i < 0 || i >= this.stops.length) { this.stop(); return; }
    this.i = i; clearTimeout(this.timer);
    const o = byId[this.stops[i]];
    select(o.id, { fly: true, quiet: true });
    this.paint();
    const next = () => { if (this.active && !this.paused && this.i === i) this.timer = setTimeout(() => this.go(i + 1), 2500); };
    const text = this.text(o);
    setTimeout(() => { if (this.i !== i || !this.active) return; if (voiceOn) speak(`${nameOf(o)}. ${text}`, next); else this.timer = setTimeout(next, 3000 + text.length * 50); }, 900);
  },
  paint() {
    if (this.i < 0) return;
    const o = byId[this.stops[this.i]];
    $('tourTitle').textContent = nameOf(o); $('tourText').textContent = this.text(o);
    $('tourProg').textContent = t('tourStop', { a: this.i + 1, b: this.stops.length });
    $('tourBar').style.width = `${(this.i + 1) / this.stops.length * 100}%`;
    $('tourNoVoice').hidden = !voiceOn || hasVoice();
    $('tourPause').textContent = this.paused ? '▶ ' + t('tourResume') : '❚❚ ' + t('tourPause');
    $('tourVoice').textContent = voiceOn ? '🔊' : '🔇'; $('tourVoice').setAttribute('aria-label', voiceOn ? t('tourVoice') : t('tourVoiceOff'));
  },
  init() {
    $('tourBtn').onclick = () => this.start();
    $('tourNext').onclick = () => this.go(this.i + 1);
    $('tourPrev').onclick = () => this.go(Math.max(0, this.i - 1));
    $('tourStop').onclick = () => this.stop();
    $('tourPause').onclick = e => { this.paused = !this.paused; e.currentTarget.setAttribute('aria-pressed', this.paused); this.paint();
      if (this.paused) { clearTimeout(this.timer); stopSpeaking(); } else this.go(this.i); };
    $('tourVoice').onclick = e => { voiceOn = !voiceOn; e.currentTarget.setAttribute('aria-pressed', voiceOn); this.paint(); if (!voiceOn) stopSpeaking(); };
    if (!('speechSynthesis' in window)) { voiceOn = false; $('tourVoice').hidden = true; }
  },
};

// ---------- Quiz (questions generated from the app's data) ----------
const Quiz = {
  qs: [], i: 0, score: 0,
  shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; },
  pickN(arr, n) { return this.shuffle([...arr]).slice(0, n); },
  make() {
    const planets = ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'].map(id => byId[id]);
    const opt = (o, ok) => ({ label: nameOf(o), ok, id: o.id });
    const best = (list, f) => list.reduce((a, b) => f(b) > f(a) ? b : a);
    const gen = [
      () => { const l = this.pickN(planets, 4), b = best(l, o => o.rKm); return { q: t('q_biggest'), opts: l.map(o => opt(o, o === b)), learn: b.id }; },
      () => { const l = this.pickN(planets, 4), b = best(l, o => -ELEMENTS[o.id].a[0]); return { q: t('q_closestSun'), opts: l.map(o => opt(o, o === b)), learn: b.id }; },
      () => { const l = this.pickN(planets, 4), b = best(l, o => ELEMENTS[o.id].a[0]); return { q: t('q_farthest'), opts: l.map(o => opt(o, o === b)), learn: b.id }; },
      () => { const l = this.pickN(['proxima', 'sirius', 'vega', 'betelgeuse', 'polaris', 'rigel', 'aldebaran', 'deneb', 'barnard', 'epseri'].map(id => byId[id]), 4), b = best(l, o => -o.dist); return { q: t('q_nearestStar'), opts: l.map(o => opt(o, o === b)), learn: b.id }; },
      () => { const pool = CATALOG.filter(o => o.type === 'star' && o.sfacts && o.sfacts.kind !== 'wd' && (o.priority || 0) > 1.5); const l = this.pickN(pool, 4), b = best(l, o => o.sfacts.T); return { q: t('q_hotter'), opts: l.map(o => opt(o, o === b)), learn: b.id }; },
      () => { const g = this.pickN(CATALOG.filter(o => o.type === 'galaxyx'), 1)[0], others = this.pickN(CATALOG.filter(o => ['nebula', 'ocluster', 'gcluster', 'pnebula'].includes(o.type)), 3); return { q: t('q_galaxy'), opts: this.shuffle([opt(g, true), ...others.map(o => opt(o, false))]), learn: g.id }; },
      () => ({ q: t('q_sunlight'), opts: this.shuffle([['o_8s', 0], ['o_8m', 1], ['o_8h', 0], ['o_8d', 0]].map(([k, ok]) => ({ label: t(k), ok: !!ok }))), learn: 'sun' }),
      () => ({ q: t('q_center'), opts: this.shuffle([['o_bh', 1], ['o_sun', 0], ['o_planet', 0], ['o_empty', 0]].map(([k, ok]) => ({ label: t(k), ok: !!ok }))), learn: 'sgra' }),
      () => ({ q: t('q_iss'), opts: this.shuffle([['o_90m', 1], ['o_1d', 0], ['o_1mo', 0], ['o_1y', 0]].map(([k, ok]) => ({ label: t(k), ok: !!ok }))), learn: null }),
    ];
    this.qs = this.pickN(gen, 6).map(f => f()); this.i = 0; this.score = 0;
  },
  open() { this.make(); this.paint(); $('quizDlg').showModal(); },
  paint() {
    const box = $('quizBody');
    if (this.i >= this.qs.length) {
      box.innerHTML = `<div class="qend"><div class="trophy" aria-hidden="true">${this.score >= 5 ? '🏆' : this.score >= 3 ? '🌟' : '🚀'}</div><p class="qscore">${t('qScore', { a: this.score, b: this.qs.length })}</p>
        <button class="btn primary big" id="qAgain">${t('qAgain')}</button></div>`;
      if (this.score >= 4) confetti();
      $('qAgain').onclick = () => { this.make(); this.paint(); };
      return;
    }
    const q = this.qs[this.i];
    box.innerHTML = `<p class="qof">${t('qOf', { a: this.i + 1, b: this.qs.length })}</p><div class="qbar"><span style="width:${this.i / this.qs.length * 100}%"></span></div>
      <h3 class="qq">${esc(q.q)}</h3><div class="qopts">${q.opts.map((o, k) => `<button class="qopt" data-k="${k}">${esc(o.label)}</button>`).join('')}</div>
      <p class="qfeedback" id="qFeedback" aria-live="polite"></p><div class="row" id="qNav" hidden><button class="btn primary" id="qNext">${t('qNext')}</button>${q.learn ? `<button class="btn" id="qLearn">${t('qLearn')}</button>` : ''}</div>`;
    box.querySelectorAll('.qopt').forEach(b => b.onclick = () => {
      const o = q.opts[+b.dataset.k];
      box.querySelectorAll('.qopt').forEach((x, k) => { x.disabled = true; if (q.opts[k].ok) x.classList.add('right'); });
      if (o.ok) { this.score++; $('qFeedback').textContent = t('qCorrect'); b.classList.add('right'); }
      else { b.classList.add('wrong'); $('qFeedback').textContent = t('qWrong', { x: q.opts.find(x => x.ok).label }); }
      $('qNav').hidden = false; $('qNext').focus();
      $('qNext').onclick = () => { this.i++; this.paint(); };
      $('qLearn') && ($('qLearn').onclick = () => { $('quizDlg').close(); select(q.learn, { fly: true }); });
    });
  },
};
function confetti() {
  const box = document.createElement('div'); box.className = 'confetti'; box.setAttribute('aria-hidden', 'true');
  box.innerHTML = Array.from({ length: 80 }, (_, i) => `<i style="left:${Math.random() * 100}%;background:hsl(${Math.random() * 360},90%,65%);animation-delay:${Math.random() * 0.6}s;animation-duration:${1.6 + Math.random() * 1.4}s"></i>`).join('');
  $('quizDlg').appendChild(box); setTimeout(() => box.remove(), 3500);
}

// ---------- Dialogs ----------
function renderStaticDialogs() {
  $('scaleBody').innerHTML = `<ul>${['scale1', 'scale2', 'scale3', 'scale4'].map(k => `<li>${t(k)}</li>`).join('')}</ul>`;
  const keys = [['← → ↑ ↓', 'hk_arrows'], ['+ / −', 'hk_zoom'], ['/', 'hk_search'], ['Space', 'hk_play'], ['[ / ]', 'hk_speed'], ['G / S / E', 'hk_views'], ['T / N / P', 'hk_tour'], ['Esc', 'hk_close']];
  $('helpBody').innerHTML = `<p>${t('helpMouse')}</p><table>${keys.map(([k, v]) => `<tr><td><kbd>${k}</kbd></td><td>${t(v)}</td></tr>`).join('')}</table>`;
}
const STATE_KEY = { live: 'badgeLive', cached: 'badgeCached', fallback: 'badgeSample', loading: 'eLoading' };
function renderDataDialog() {
  const S = DataService.status;
  $('srcRows').innerHTML = Object.entries(DataService.SOURCES).map(([k, s]) => {
    const st = S[k] || { state: 'loading' };
    return `<tr><td><strong>${esc(s.label)}</strong><br><small>${esc(s.what)}</small><br><small><a href="${s.url}" target="_blank" rel="noopener">${s.url}</a></small></td>
      <td><span class="badge ${st.state}">${st.state === 'loading' ? '…' : t(STATE_KEY[st.state] || 'badgeSample')}</span><br><small>${esc(st.message || '')}</small></td>
      <td>${fmtTime(st.updated)}</td><td>${fmtTime(st.nextRefresh)}</td></tr>`;
  }).join('') + (SkyInfo.sources || []).map(s => `<tr><td><strong>Bundled catalogue</strong><br><small>${esc(s)}</small></td><td><span class="badge cached">${t('badgeCached')}</span></td><td>${CONFIG.BUNDLE_DATE}</td><td>—</td></tr>`).join('');
  $('proxyStatus').innerHTML = (DataService.proxyAvailable
    ? '✅ <strong>Proxy active</strong> (proxy.mjs) — requests go through your server, so browser cross-site (CORS) limits do not apply.'
    : '⚠️ <strong>No proxy detected.</strong> Some archives (notably JPL Horizons) block direct requests from web pages. Start the app with <code>node proxy.mjs</code> to load them; everything still works with saved or bundled data.')
    + `<br>Bundled real data: ${num(SkyInfo.stars || 0)} stars (HYG), ${SkyInfo.messier || 0} Messier objects, ${SkyInfo.cons || 0} constellations.`;
  if (Live.apod) { $('apodBox').hidden = false; $('apodBox').innerHTML = `<strong>NASA Astronomy Picture of the Day (${esc(Live.apod.date)}):</strong> <a href="${esc(Live.apod.url)}" target="_blank" rel="noopener">${esc(Live.apod.title)}</a>${Live.apod.copyright ? ` — © ${esc(Live.apod.copyright)}` : ''}`; }
}
const SkyInfo = {};
function updateDataSummary() {
  const st = Object.entries(DataService.status).filter(([k]) => k !== 'apod').map(([, s]) => s.state);
  const b = $('dataSummary');
  let cls = 'fallback', txt = t('badgeSample');
  if (st.includes('loading')) { cls = 'loading'; txt = '…'; }
  else if (st.length && st.every(s => s === 'live')) { cls = 'live'; txt = t('badgeLive'); }
  else if (st.some(s => s === 'live' || s === 'cached')) { cls = 'cached'; txt = `${st.filter(s => s === 'live' || s === 'cached').length}/${st.length}`; }
  b.className = 'badge ' + cls; b.textContent = txt;
  if ($('dataDlg').open) renderDataDialog();
}

// ---------- Language & mode ----------
function applyLanguage(code) {
  if (code) setLang(code);
  document.documentElement.lang = getLang();
  for (const id of ['langSel', 'introLang']) $(id).value = getLang();
  applyStatic();
  document.title = t('appTitle');
  UI.renderCats(); UI.renderList(); Time.fillSpeeds(); Time.syncButtons(); Time.lastText = ''; Time.render(true);
  renderStaticDialogs(); renderLayerChips(); updateDataSummary(); $('crumbs')._h = ''; moveDockIndicator();
  if (State.selected && !$('details').hidden) renderDetails();
  if (Tour.active) Tour.paint();
  if ($('quizDlg').open) Quiz.paint();
  Earth.relabel();
}
function setMode(mode) {
  State.mode = mode; lsSet('gx-mode', mode);
  $('modeSimple').setAttribute('aria-pressed', mode === 'simple'); $('modeDetailed').setAttribute('aria-pressed', mode === 'detailed');
  if (State.selected && !$('details').hidden) renderDetails();
}
// Keep floating panels clear of the top bar and dock, whatever their height (languages, screen sizes).
function watchLayout() {
  const root = document.documentElement, set = () => {
    const top = $('topbar').getBoundingClientRect().bottom, dock = innerHeight - Math.min($('dock').getBoundingClientRect().top, $('rail').getBoundingClientRect().top + (innerWidth < 820 ? 0 : innerHeight));
    root.style.setProperty('--top', Math.round(top + 10) + 'px'); root.style.setProperty('--dock', Math.round(dock + 10) + 'px');
    moveDockIndicator();
  };
  if ('ResizeObserver' in window) { const ro = new ResizeObserver(set); ro.observe($('topbar')); ro.observe($('dock')); ro.observe($('rail')); }
  addEventListener('resize', set); set();
}
function moveDockIndicator() {
  const b = $('view-' + State.view), ind = $('dockInd'); if (!b || !ind) return;
  ind.style.width = b.offsetWidth + 'px'; ind.style.transform = `translateX(${b.offsetLeft}px)`;
}

// ---------- Intro ----------
const Intro = {
  running: false,
  async prepare() {
    if (!Scene.renderer) return;
    Scene.controls.target.copy(UNIVERSE_TARGET);
    Scene.galaxy.camera.position.copy(UNIVERSE_TARGET).add(new THREE.Vector3(0.3, 0.55, 0.78).normalize().multiplyScalar(2.2e6));
    Scene.controls.autoRotate = !reducedMotion; Scene.controls.autoRotateSpeed = 0.35;
    if (!$('intro').hidden) document.body.classList.add('titlecard');
  },
  caption(key) { const c = $('introCaption'); c.classList.remove('show'); void c.offsetWidth; c.textContent = t(key); c.classList.add('show'); },
  async run() {
    $('intro').classList.add('leaving'); setTimeout(() => $('intro').hidden = true, 700);
    lsSet('gx-introSeen', '1'); document.body.classList.remove('titlecard');
    if (!Scene.renderer) return this.finish();
    this.running = true; document.body.classList.add('cinema');
    this.caption('in_c1'); await sleepMs(reducedMotion ? 0 : 3200);
    if (!this.running) return;
    Scene.controls.autoRotate = false;
    this.caption('in_c2'); await tween({ target: new THREE.Vector3(0, 0, 0), dist: 52000, dir: new THREE.Vector3(0.15, 0.78, 0.6), dur: 5 });
    if (!this.running) return;
    await sleepMs(reducedMotion ? 0 : 1200);
    this.caption('in_c3'); await tween({ target: Scene.positionOf(byId.sun, 'galaxy', State.jd), dist: 2600, dir: new THREE.Vector3(-0.3, 0.55, 0.78), dur: 4, follow: () => Scene.positionOf(byId.sun, 'galaxy', State.jd) });
    if (!this.running) return;
    this.caption('in_c4'); await tween({ target: Scene.positionOf(byId.sun, 'galaxy', State.jd), dist: 28, dur: 3.5, follow: () => Scene.positionOf(byId.sun, 'galaxy', State.jd) });
    await sleepMs(reducedMotion ? 0 : 2500);
    this.finish();
  },
  finish() {
    this.running = false; if (Scene.controls) Scene.controls.autoRotate = false; cancelFly(); lsSet('gx-introSeen', '1');
    $('intro').hidden = true; document.body.classList.remove('cinema', 'titlecard'); $('introCaption').classList.remove('show');
    if (Scene.renderer && Scene.galaxy.camera.position.distanceTo(Scene.positionOf(byId.sun, 'galaxy', State.jd)) > 100) {
      const s = Scene.positionOf(byId.sun, 'galaxy', State.jd); Scene.controls.target.copy(s); Scene.galaxy.camera.position.copy(s).add(new THREE.Vector3(-8, 15, 21));
    }
    toast(t('onboardTip'), 6000);
  },
};

// ---------- Keyboard ----------
function onKey(e) {
  const tag = e.target.tagName;
  const typing = (tag === 'INPUT' && !['range', 'button', 'checkbox'].includes(e.target.type)) || tag === 'SELECT' || tag === 'TEXTAREA';
  if (e.key === 'Escape') {
    if (document.querySelector('dialog[open]')) return;
    if (Intro.running) { Intro.finish(); return; }
    if (Panels.cur) { Panels.close(); $('viewport').focus(); return; }
    if (!$('details').hidden) { closeDetails(); return; }
    if (Tour.active) { Tour.stop(); return; }
  }
  if (typing || e.ctrlKey || e.metaKey || e.altKey || !$('intro').hidden) return;
  const inViewport = document.activeElement === $('viewport');
  const rotate = (dTheta, dPhi) => {
    const ctl = Scene.controls, cam = Scene.cur.camera;
    const sph = new THREE.Spherical().setFromVector3(cam.position.clone().sub(ctl.target));
    sph.theta += dTheta; sph.phi = Math.max(0.05, Math.min(Math.PI - 0.05, sph.phi + dPhi));
    cam.position.copy(ctl.target).add(new THREE.Vector3().setFromSpherical(sph));
  };
  const zoom = f => { const ctl = Scene.controls, cam = Scene.cur.camera; const off = cam.position.clone().sub(ctl.target).multiplyScalar(f);
    cam.position.copy(ctl.target).add(off.setLength(Math.max(ctl.minDistance, Math.min(ctl.maxDistance, off.length())))); };
  const map = {
    ' ': () => Time.togglePlay(), '/': () => { openDrawer(true); $('search').focus(); }, '[': () => Time.setSpeed(State.speedIdx - 1), ']': () => Time.setSpeed(State.speedIdx + 1),
    'Home': () => Time.goLive(), 'g': () => setView('galaxy', { animate: true }), 's': () => setView('solar', { animate: true }), 'e': () => setView('earth', { animate: true }),
    'f': () => State.selected && flyTo(State.selected), 't': () => Tour.start(), 'n': () => Tour.active && Tour.go(Tour.i + 1), 'p': () => Tour.active && Tour.go(Tour.i - 1),
    'l': () => openDrawer(), 'r': () => Scene.resetCamera(Scene.view), '?': () => $('helpDlg').showModal(), 'q': () => Quiz.open(),
  };
  if (State.view !== 'earth') Object.assign(map, { '+': () => zoom(0.8), '=': () => zoom(0.8), '-': () => zoom(1.25) });
  if (inViewport) Object.assign(map, { 'ArrowLeft': () => rotate(-0.08, 0), 'ArrowRight': () => rotate(0.08, 0), 'ArrowUp': () => rotate(0, -0.06), 'ArrowDown': () => rotate(0, 0.06) });
  if (e.key === ' ' && (tag === 'BUTTON' || tag === 'A' || tag === 'SUMMARY')) return;
  const fn = map[e.key] || map[e.key.toLowerCase?.()];
  if (fn) { e.preventDefault(); fn(); }
}
/* One side panel at a time (Explore, Show, Time), so the 3D view never gets buried. */
const Panels = {
  ids: ['drawer', 'layersPanel', 'timePanel'], cur: null,
  open(id) {
    for (const p of this.ids) {
      const on = p === id; $(p).classList.toggle('closed', !on);
      document.querySelectorAll(`[aria-controls="${p}"]`).forEach(b => b.setAttribute('aria-expanded', on));
    }
    this.cur = id || null; document.body.classList.toggle('panel-open', !!id);
  },
  toggle(id) { this.open(this.cur === id ? null : id); },
  close() { this.open(null); },
};
function openDrawer(force) {
  const open = force ?? Panels.cur !== 'drawer';
  if (open) Panels.open('drawer'); else if (Panels.cur === 'drawer') Panels.close();
}

/* =====================================================================
   MODULE 8 — MAIN
   ===================================================================== */
let Earth = { show() {}, hide() {}, relabel() {}, tick() {} };
function webglOK() { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; } }

/** Add moons and dwarf planets to the catalogue. */
function addSolarObjects() {
  for (const m of MOONS) {
    const o = { id: m.id, name: m.name || pick(CONTENT[m.id]?.n) || m.id, type: 'moon', views: ['solar'], color: m.color, rKm: m.R, priority: 2,
      moon: { ...m, P: m.P, phase0: (hashStr(m.id) % 628) / 100 }, gen: CONTENT[m.id] ? 'hand' : 'moon', planetName: () => nameOf(byId[m.planet]),
      desc: '', size: `Radius ${m.R.toLocaleString('en')} km`, massLum: '', temp: '', discovery: '' };
    o.desc = CONTENT[m.id] ? pick(CONTENT[m.id].k) : `${o.name} orbits ${m.planet} every ${Math.abs(m.P)} days at ${m.a.toLocaleString('en')} km.`;
    CATALOG.push(o);
  }
  for (const [id, d] of Object.entries(DWARFS)) {
    CATALOG.push({ id, name: id[0].toUpperCase() + id.slice(1), type: 'dwarf', views: ['solar'], color: d.color, rKm: d.R, priority: 3, solarVr: 1, ...DWARF_TEXT[id] });
    FACTS[id] = { sz: ['earth', +(d.R / 6371).toFixed(3)], tc: d.facts.tc, found: d.facts.found, day: d.day };
  }
  byId.moon && (CATALOG.find(o => o.id === 'moon').priority = 4);
}

async function main() {
  const opts = LANGS.map(l => `<option value="${l.code}">${l.label}</option>`).join('');
  for (const id of ['langSel', 'introLang']) { $(id).innerHTML = opts; $(id).onchange = e => applyLanguage(e.target.value); }
  addSolarObjects();
  CATALOG.forEach(o => { byId[o.id] = o; o.updated ||= { source: 'Bundled sample data', time: Date.parse(CONFIG.BUNDLE_DATE), state: 'fallback' }; });
  Earth = createEarthView({ mapEl: $('earthMap'), panelEl: $('earthPanel'), getJD: () => State.jd, getTLE: () => Live.tle, announce });
  Tooltip.init(); Time.init(); Tour.init();

  const vp = $('viewport');
  if (!webglOK()) vp.innerHTML = '<div class="nomap"><h2>3D graphics are not available</h2><p>This browser or device does not support WebGL. Try a recent Chrome, Firefox, Edge or Safari, or turn on hardware acceleration.</p></div>';
  else {
    CATALOG.forEach(o => { o.sz = FACTS[o.id]?.sz; if (o.views.includes('galaxy')) Scene.repositionGalaxyObject(o); });
    Scene.init(vp);
    // real catalogues (stars, Messier, constellations, galaxies)
    try {
      $('loadMsg').textContent = '…';
      const data = await loadSkyData('data/');
      const dedupe = new Map([[32349, 'sirius'], [91262, 'vega'], [27989, 'betelgeuse'], [24436, 'rigel'], [80763, 'antares'], [102098, 'deneb'], [11767, 'polaris'],
        [21421, 'aldebaran'], [70890, 'proxima'], [71683, 'alphacen'], [87937, 'barnard'], [16537, 'epseri']].map(([h, id]) => [h, byId[id]]).filter(([, o]) => o));
      const sky = buildSky({ data, eqToScene, eqVecToScene, dedupe, messierDedupe: { 1: 'm1', 8: 'm8', 13: 'm13', 16: 'm16', 31: 'm31', 42: 'm42', 45: 'pleiades', 57: 'm57', 87: 'm87' }, pixelRatio: Scene.renderer.getPixelRatio() });
      for (const o of sky.objects) { o.updated = { source: o.gen === 'star' ? 'HYG Database v4.1' : o.gen === 'messier' ? 'OpenNGC + Wikipedia' : o.gen === 'constellation' ? 'Stellarium' : 'Bundled sample data', time: Date.parse(CONFIG.BUNDLE_DATE), state: 'cached' };
        if (o.sfacts) o.sz = ['sun', o.sfacts.R]; CATALOG.push(o); byId[o.id] = o; }
      Scene.attachSky(sky);
      Object.assign(SkyInfo, { stars: data.stars.length, messier: data.messier.length, cons: data.cons.length, sources: data.sources });
      UNIVERSE_TARGET.copy(byId.m31.basePos).multiplyScalar(0.45);
    } catch (e) { console.warn('Sky data failed to load', e); toast('Star catalogues could not be loaded: ' + e.message, 8000); }
  }
  UI.init(); setMode(State.mode);

  for (const v of ['galaxy', 'solar', 'earth']) $('view-' + v).onclick = () => { if (Tour.active) Tour.stop(); setView(v, { animate: true }); };
  $('modeSimple').onclick = () => setMode('simple'); $('modeDetailed').onclick = () => setMode('detailed');
  $('drawerToggle').onclick = () => openDrawer();
  $('layersBtn').onclick = () => Panels.toggle('layersPanel');
  $('timeBtn').onclick = () => Panels.toggle('timePanel');
  $('simDate').onclick = () => Panels.toggle('timePanel');
  document.querySelectorAll('.panel [data-close]').forEach(b => b.onclick = () => { Panels.close(); $('viewport').focus(); });
  $('search').addEventListener('focus', () => openDrawer(true));
  $('search').addEventListener('input', () => openDrawer(true));
  document.querySelectorAll('#timePanel [data-year]').forEach(b => b.onclick = () => { $('yearInput').value = b.dataset.year; $('goYear').click(); });
  // clicking empty space closes a panel on smaller screens
  $('viewport').addEventListener('pointerdown', () => { if (innerWidth < 1100 && Panels.cur) Panels.close(); });
  $('crumbs').onclick = e => { const b = e.target.closest('[data-crumb]'); if (b) goCrumb(b.dataset.crumb); };
  $('scaleMore').onclick = () => $('scaleDlg').showModal();
  $('helpBtn').onclick = () => $('helpDlg').showModal();
  $('quizBtn').onclick = () => Quiz.open();
  $('dataBtn').onclick = () => { renderDataDialog(); $('dataDlg').showModal(); };
  $('refreshAll').onclick = () => { DataService.blockedUntil = {}; DataService.refreshAll(true); renderDataDialog(); };
  $('clearCache').onclick = () => { DataService.clearCache(); location.reload(); };
  $('closeDetails').onclick = closeDetails;
  $('introBegin').onclick = () => Intro.run();
  $('introSkip').onclick = () => { $('intro').classList.add('leaving'); setTimeout(() => $('intro').hidden = true, 500); Intro.finish(); };
  $('introSkipRun').onclick = () => Intro.finish();
  addEventListener('keydown', onKey);
  addEventListener('resize', moveDockIndicator);
  watchLayout();
  if ('speechSynthesis' in window) speechSynthesis.onvoiceschanged = () => Tour.active && Tour.paint();

  if (Scene.renderer) {
    let down = null;
    const local = e => { const r = Scene.renderer.domElement.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    vp.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
    vp.addEventListener('pointerup', e => {
      if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6 || Intro.running) return;
      const o = pickAt(...local(e)); if (o) select(o.id);
    });
    vp.addEventListener('pointermove', e => {
      if (e.buttons) return;
      const o = pickAt(...local(e));
      vp.style.cursor = o ? 'pointer' : 'grab';
      if (o) Tooltip.show(null, `${nameOf(o)} — ${cap(typeOf(o))}`, e.clientX + 14, e.clientY + 6);
      else if (!Tooltip.owner) Tooltip.hide();
    });
    vp.addEventListener('pointerleave', () => { if (!Tooltip.owner) Tooltip.hide(); });
    Scene.controls.addEventListener('start', () => { if (!Intro.running) cancelFly(); Scene.controls.autoRotate = false; });
  }
  applyLanguage();
  document.body.dataset.view = 'galaxy';
  $('loading').classList.add('done'); setTimeout(() => $('loading').remove(), 900);
  // The title screen and intro flight are shown on the first visit; after that the app opens at the Sun.
  // (?intro in the address shows them again.)
  if (lsGet('gx-introSeen') && !/[?&]intro\b/.test(location.search)) { $('intro').hidden = true; Intro.finish(); }
  else Intro.prepare();

  DataService.onChange(() => {
    updateDataSummary();
    const o = byId[State.selected];
    if (o && !$('details').hidden && detailsStamp(o) !== State.renderedStamp) renderDetails();
  });
  await DataService.detectProxy();
  DataService.refreshAll(false);
  DataService.startScheduler();

  const clock = new THREE.Clock();
  let liveTick = 0, earthTick = 0, hudTick = 0;
  function frame() {
    const dt = Math.min(clock.getDelta(), 0.1);
    Time.step(dt);
    if (State.view === 'earth') { if ((earthTick += dt) > 1) { earthTick = 0; Earth.tick(); } }
    else if (Scene.renderer) {
      Scene.update(State.jd, State.selected, dt);
      stepFly(dt); stepFollow();
      Scene.controls.update();
      Scene.render();
      Labels.update();
      if ((liveTick += dt) > 0.4 && State.selected && !$('details').hidden) { liveTick = 0; const el = $('detLive'); if (el && el.innerHTML) el.innerHTML = liveText(byId[State.selected]); }
    }
    if ((hudTick += dt) > 0.25) { hudTick = 0; updateHud(); }
    Time.render();
    requestAnimationFrame(frame);
  }
  frame();
  Object.assign(window, { GX: { CONFIG, CATALOG, DataService, Scene, State, select, flyTo, setView, applyLanguage, setMode, Earth, Live, Quiz, Intro, byId, Tour, Time } });
}
main();
