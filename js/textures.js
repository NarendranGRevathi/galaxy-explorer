/* =====================================================================
   TEXTURES & PICTURES
   - Procedural planet surface maps (no image files needed), so planets
     look like themselves: Jupiter's bands, Mars's rust, Saturn's rings…
   - Earth and the Moon use real NASA-based photos from the three.js
     example set when reachable, with a drawn fallback.
   - "Portraits": small pictures for the detail panel.
   ===================================================================== */
import * as THREE from 'three';

const TEX_BASE = 'https://cdn.jsdelivr.net/gh/mrdoob/three.js@r170/examples/textures/planets/';

// ---------- 3D value noise (seamless on a sphere) ----------
function hash(x, y, z, seed) {
  let h = x * 374761393 + y * 668265263 + z * 2147483647 + seed * 144665;
  h = (h ^ (h >> 13)) * 1274126177;
  return ((h ^ (h >> 16)) >>> 0) / 4294967295;
}
function noise3(x, y, z, seed) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const xf = x - xi, yf = y - yi, zf = z - zi;
  const s = t => t * t * (3 - 2 * t);
  const u = s(xf), v = s(yf), w = s(zf);
  const L = (a, b, t) => a + (b - a) * t;
  const c = (dx, dy, dz) => hash(xi + dx, yi + dy, zi + dz, seed);
  return L(L(L(c(0,0,0), c(1,0,0), u), L(c(0,1,0), c(1,1,0), u), v),
           L(L(c(0,0,1), c(1,0,1), u), L(c(0,1,1), c(1,1,1), u), v), w);
}
function fbm(x, y, z, seed, oct = 4) {
  let a = 0.5, f = 1, sum = 0;
  for (let i = 0; i < oct; i++) { sum += a * noise3(x * f, y * f, z * f, seed + i); a *= 0.5; f *= 2; }
  return sum;
}
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

/** Paint an equirectangular map. fn(lat, lon, x, y, z) returns [r,g,b] (0..255). */
function paint(w, h, fn) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'), img = g.createImageData(w, h), d = img.data;
  for (let j = 0; j < h; j++) {
    const lat = Math.PI / 2 - (j + 0.5) / h * Math.PI, cl = Math.cos(lat), sl = Math.sin(lat);
    for (let i = 0; i < w; i++) {
      const lon = (i + 0.5) / w * Math.PI * 2 - Math.PI;
      const col = fn(lat, lon, cl * Math.cos(lon), sl, cl * Math.sin(lon));
      const k = (j * w + i) * 4; d[k] = col[0]; d[k + 1] = col[1]; d[k + 2] = col[2]; d[k + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0); return c;
}

const RECIPES = {
  sun: (lat, lon, x, y, z) => { const n = fbm(x * 6, y * 6, z * 6, 11, 4); return mix(hex('#ff8a1e'), hex('#fff1a8'), Math.min(1, n * 1.4)); },
  mercury: (lat, lon, x, y, z) => {
    let n = fbm(x * 5, y * 5, z * 5, 3, 5); const cr = noise3(x * 18, y * 18, z * 18, 9);
    if (cr > 0.8) n -= (cr - 0.8) * 2;
    return mix(hex('#5d5852'), hex('#b8b0a6'), Math.max(0, Math.min(1, n)));
  },
  venus: (lat, lon, x, y, z) => { const n = fbm(x * 3 + y * 2, y * 6, z * 3, 5, 4); return mix(hex('#c99a4e'), hex('#f3dca2'), n); },
  earth: (lat, lon, x, y, z) => {
    const n = fbm(x * 2.2, y * 2.2, z * 2.2, 21, 5);
    if (Math.abs(lat) > 1.25) return [235, 242, 250];
    if (n > 0.49) return mix(hex('#3f7a3a'), hex('#a8935e'), Math.min(1, (n - 0.49) * 4 + Math.abs(lat) * 0.2));
    return mix(hex('#0c2f6b'), hex('#1f63a8'), n * 1.6);
  },
  moon: (lat, lon, x, y, z) => { let n = fbm(x * 4, y * 4, z * 4, 31, 5); const m = fbm(x * 1.5, y * 1.5, z * 1.5, 32, 2); if (m > 0.55) n *= 0.6; return mix(hex('#4a4a4a'), hex('#c8c8c8'), n); },
  mars: (lat, lon, x, y, z) => {
    const n = fbm(x * 3, y * 3, z * 3, 41, 5);
    if (Math.abs(lat) > 1.35) return [240, 235, 230];
    return mix(hex('#6e2a12'), hex('#d9784a'), Math.min(1, n * 1.3));
  },
  jupiter: (lat, lon, x, y, z) => {
    const band = Math.sin(lat * 14 + fbm(x * 3, y * 3, z * 3, 51, 3) * 3);
    let c = mix(hex('#a2683e'), hex('#f2e2c4'), band * 0.5 + 0.5);
    const dLat = lat + 0.38, dLon = ((lon - 0.9 + Math.PI * 3) % (Math.PI * 2)) - Math.PI;   // Great Red Spot
    const r = Math.hypot(dLat * 3.2, dLon * 1.5);
    if (r < 0.35) c = mix(hex('#b8462c'), c, r / 0.35);
    return c;
  },
  saturn: (lat, lon, x, y, z) => { const b = Math.sin(lat * 12 + fbm(x * 2, y * 2, z * 2, 61, 2) * 2); return mix(hex('#c9a86a'), hex('#f1e3b8'), b * 0.5 + 0.5); },
  uranus: (lat, lon, x, y, z) => { const b = Math.sin(lat * 6) * 0.15; return mix(hex('#8fd3da'), hex('#c9f1f2'), 0.4 + b + fbm(x, y * 4, z, 71, 2) * 0.2); },
  neptune: (lat, lon, x, y, z) => {
    let c = mix(hex('#1f3ea8'), hex('#5f8bff'), fbm(x * 2, y * 6, z * 2, 81, 3));
    const r = Math.hypot((lat + 0.35) * 3, (((lon + 1.2 + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * 1.6);
    if (r < 0.3) c = mix(hex('#0d1b55'), c, r / 0.3);   // Great Dark Spot
    return c;
  },
  pluto: (lat, lon, x, y, z) => {
    let c = mix(hex('#7a5a43'), hex('#d8c2a0'), fbm(x * 3, y * 3, z * 3, 91, 4));
    if (Math.hypot(lat - 0.1, ((lon - 0.4 + Math.PI * 3) % (Math.PI * 2) - Math.PI) * 0.8) < 0.45) c = mix(c, hex('#f5ece0'), 0.8);   // the "heart"
    return c;
  },
};

const cache = {};
/** Equirectangular canvas for a body (generated once). */
export function surfaceCanvas(id) {
  if (!RECIPES[id]) return null;
  if (!cache[id]) cache[id] = paint(id === 'jupiter' || id === 'earth' ? 512 : 384, id === 'jupiter' || id === 'earth' ? 256 : 192, RECIPES[id]);
  return cache[id];
}
/** Three.js texture for a body; tries a real photo for Earth and the Moon. */
export function surfaceTexture(id, onUpgrade) {
  const c = surfaceCanvas(id); if (!c) return null;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const photo = { earth: 'earth_atmos_2048.jpg', moon: 'moon_1024.jpg' }[id];
  if (photo) {
    new THREE.TextureLoader().load(TEX_BASE + photo, t => { t.colorSpace = THREE.SRGBColorSpace; onUpgrade?.(t); photoImages[id] = t.image; }, undefined, () => {});
  }
  return tex;
}
const photoImages = {};

export function ringTexture() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 8;
  const g = c.getContext('2d');
  for (let i = 0; i < 512; i++) {
    const t = i / 512;
    let a = 0.25 + 0.6 * Math.abs(Math.sin(t * 40)) * (0.6 + 0.4 * Math.sin(t * 7));
    if (t > 0.62 && t < 0.68) a = 0.05;   // Cassini Division
    g.fillStyle = `rgba(${210 + 30 * Math.sin(t * 9) | 0},${190 + 20 * Math.sin(t * 5) | 0},150,${a.toFixed(2)})`;
    g.fillRect(i, 0, 1, 8);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// ---------- Portraits for the detail panel ----------
/** Draw a lit sphere using an equirectangular source image. */
function drawSphere(g, cx, cy, r, src, spin = 0) {
  const sw = src.width, sh = src.height;
  let sd;
  try { const sc = document.createElement('canvas'); sc.width = sw; sc.height = sh; const sg = sc.getContext('2d'); sg.drawImage(src, 0, 0); sd = sg.getImageData(0, 0, sw, sh).data; }
  catch { return false; }   // a cross-origin photo without CORS cannot be read
  const size = Math.ceil(r * 2), img = g.createImageData(size, size), d = img.data;
  const L = [-0.55, 0.45, 0.7], ln = Math.hypot(...L);
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const x = (i - r) / r, y = (r - j) / r, rr = x * x + y * y; if (rr > 1) continue;
    const z = Math.sqrt(1 - rr);
    const lat = Math.asin(y), lon = Math.atan2(x, z) + spin;
    const u = (((lon / (2 * Math.PI) + 0.5) % 1) + 1) % 1, v = 0.5 - lat / Math.PI;
    const k = ((Math.min(sh - 1, v * sh | 0)) * sw + (u * sw | 0)) * 4;
    const shade = Math.max(0.12, (x * L[0] + y * L[1] + z * L[2]) / ln) * 1.15;
    const o = (j * size + i) * 4;
    d[o] = Math.min(255, sd[k] * shade); d[o + 1] = Math.min(255, sd[k + 1] * shade); d[o + 2] = Math.min(255, sd[k + 2] * shade); d[o + 3] = 255;
  }
  const tmp = document.createElement('canvas'); tmp.width = tmp.height = size; tmp.getContext('2d').putImageData(img, 0, 0);
  g.drawImage(tmp, cx - r, cy - r); return true;
}
function glow(g, x, y, r, inner, outer) {
  const grd = g.createRadialGradient(x, y, 0, x, y, r);
  grd.addColorStop(0, inner); grd.addColorStop(0.35, outer); grd.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grd; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
}
function rngf(seed) { return () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; }

/** Draw a small picture of an object into a canvas. */
export function drawPortrait(canvas, o, color) {
  const g = canvas.getContext('2d'), W = canvas.width, H = canvas.height, cx = W / 2, cy = H / 2;
  g.clearRect(0, 0, W, H);
  g.fillStyle = '#03050c'; g.fillRect(0, 0, W, H);
  const R = rngf(o.id.length * 977 + 13);
  for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(255,255,255,${0.2 + R() * 0.5})`; g.fillRect(R() * W, R() * H, 1, 1); }
  const type = o.type;
  const src = photoImages[o.id] || surfaceCanvas(o.id === 'sun' ? 'sun' : o.id);
  if (src && ['planet', 'dwarf', 'moon', 'sun'].includes(type)) {
    if (type === 'sun') glow(g, cx, cy, H * 0.5, 'rgba(255,220,140,0.9)', 'rgba(255,150,40,0.25)');
    if (o.id === 'saturn') {
      g.save(); g.translate(cx, cy); g.rotate(-0.35); g.scale(1, 0.32);
      g.strokeStyle = 'rgba(225,205,160,0.75)'; g.lineWidth = H * 0.09; g.beginPath(); g.arc(0, 0, H * 0.4, Math.PI, 2 * Math.PI); g.stroke(); g.restore();
    }
    if (!drawSphere(g, cx, cy, H * (o.id === 'saturn' ? 0.24 : 0.36), src, 0.3)) drawSphere(g, cx, cy, H * 0.36, surfaceCanvas(o.id), 0.3);
    if (o.id === 'saturn') {
      g.save(); g.translate(cx, cy); g.rotate(-0.35); g.scale(1, 0.32);
      g.strokeStyle = 'rgba(225,205,160,0.85)'; g.lineWidth = H * 0.09; g.beginPath(); g.arc(0, 0, H * 0.4, 0, Math.PI); g.stroke(); g.restore();
    }
    return;
  }
  switch (type) {
    case 'galaxy': {
      glow(g, cx, cy, H * 0.25, 'rgba(255,230,180,1)', 'rgba(255,180,90,0.4)');
      for (let a = 0; a < 2; a++) for (let i = 0; i < 700; i++) {
        const t = R() * 3.2, rr = H * 0.08 * Math.exp(0.55 * t), ang = t + a * Math.PI + (R() - 0.5) * 0.5;
        g.fillStyle = `rgba(${170 + R() * 80},${190 + R() * 60},255,${0.5 * R()})`;
        g.fillRect(cx + rr * Math.cos(ang), cy + rr * Math.sin(ang) * 0.55, 1.5, 1.5);
      }
      break;
    }
    case 'star': {
      const r = H * 0.18 + Math.min(H * 0.17, Math.log10((o.sz?.[1] || 1) + 1) * H * 0.08);
      glow(g, cx, cy, r * 2.4, color, color.replace('#', '#') + '55');
      g.fillStyle = color; g.beginPath(); g.arc(cx, cy, r * 0.75, 0, Math.PI * 2); g.fill();
      glow(g, cx - r * 0.2, cy - r * 0.2, r * 0.6, 'rgba(255,255,255,0.8)', 'rgba(255,255,255,0.1)');
      break;
    }
    case 'nebula': case 'pnebula': case 'snr': {
      const cols = type === 'pnebula' ? ['rgba(80,230,255,', 'rgba(255,120,90,'] : type === 'snr' ? ['rgba(255,160,80,', 'rgba(120,170,255,'] : ['rgba(255,110,170,', 'rgba(120,150,255,'];
      if (type === 'pnebula') {
        g.lineWidth = H * 0.12; g.strokeStyle = cols[0] + '0.55)'; g.beginPath(); g.ellipse(cx, cy, H * 0.3, H * 0.24, 0.4, 0, Math.PI * 2); g.stroke();
        g.lineWidth = H * 0.05; g.strokeStyle = cols[1] + '0.6)'; g.beginPath(); g.ellipse(cx, cy, H * 0.36, H * 0.3, 0.4, 0, Math.PI * 2); g.stroke();
        g.fillStyle = '#fff'; g.beginPath(); g.arc(cx, cy, 3, 0, Math.PI * 2); g.fill();
      } else {
        for (let i = 0; i < 40; i++) {
          const x = cx + (R() - 0.5) * W * 0.7, y = cy + (R() - 0.5) * H * 0.6, rr = H * (0.08 + R() * 0.18);
          glow(g, x, y, rr, cols[i % 2] + '0.35)', cols[i % 2] + '0.08)');
        }
        for (let i = 0; i < 12; i++) { g.fillStyle = '#fff'; g.fillRect(cx + (R() - 0.5) * W * 0.6, cy + (R() - 0.5) * H * 0.5, 2, 2); }
      }
      break;
    }
    case 'ocluster': case 'gcluster': {
      const n = type === 'gcluster' ? 900 : 40, spread = type === 'gcluster' ? H * 0.16 : H * 0.28;
      for (let i = 0; i < n; i++) {
        const a = R() * Math.PI * 2, rr = spread * Math.sqrt(-Math.log(R() + 1e-6)) * (type === 'gcluster' ? 0.6 : 0.7);
        const s = type === 'gcluster' ? 1.4 : 2 + R() * 4;
        g.fillStyle = type === 'gcluster' ? `rgba(255,${200 + R() * 40 | 0},${150 + R() * 60 | 0},${0.5 + R() * 0.5})` : `rgba(${180 + R() * 60 | 0},${210 + R() * 40 | 0},255,0.95)`;
        g.beginPath(); g.arc(cx + rr * Math.cos(a), cy + rr * Math.sin(a), s, 0, Math.PI * 2); g.fill();
      }
      break;
    }
    case 'pulsar': case 'magnetar': {
      g.save(); g.translate(cx, cy); g.rotate(0.5);
      const grd = g.createLinearGradient(0, -H / 2, 0, H / 2);
      grd.addColorStop(0, 'rgba(80,255,220,0)'); grd.addColorStop(0.5, 'rgba(80,255,220,0.6)'); grd.addColorStop(1, 'rgba(80,255,220,0)');
      g.fillStyle = grd; g.beginPath(); g.moveTo(0, 0); g.lineTo(-H * 0.12, -H / 2); g.lineTo(H * 0.12, -H / 2); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(0, 0); g.lineTo(-H * 0.12, H / 2); g.lineTo(H * 0.12, H / 2); g.closePath(); g.fill();
      g.restore();
      if (type === 'magnetar') { g.strokeStyle = 'rgba(195,162,255,0.6)'; g.lineWidth = 2; for (let i = 1; i <= 3; i++) { g.beginPath(); g.ellipse(cx, cy, H * 0.1 * i, H * 0.2 * i, 0, 0, Math.PI * 2); g.stroke(); } }
      glow(g, cx, cy, H * 0.12, '#ffffff', 'rgba(120,255,230,0.6)');
      break;
    }
    case 'blackhole': {
      g.save(); g.translate(cx, cy); g.scale(1, 0.35);
      const grd = g.createRadialGradient(0, 0, H * 0.12, 0, 0, H * 0.45);
      grd.addColorStop(0, 'rgba(255,200,120,1)'); grd.addColorStop(0.5, 'rgba(255,110,40,0.7)'); grd.addColorStop(1, 'rgba(255,80,20,0)');
      g.fillStyle = grd; g.beginPath(); g.arc(0, 0, H * 0.45, 0, Math.PI * 2); g.fill(); g.restore();
      g.strokeStyle = 'rgba(255,190,120,0.9)'; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, H * 0.17, 0, Math.PI * 2); g.stroke();
      g.fillStyle = '#000'; g.beginPath(); g.arc(cx, cy, H * 0.15, 0, Math.PI * 2); g.fill();
      break;
    }
    case 'comet': {
      const grd = g.createLinearGradient(cx, cy, W, 0);
      grd.addColorStop(0, 'rgba(190,240,255,0.8)'); grd.addColorStop(1, 'rgba(190,240,255,0)');
      g.fillStyle = grd; g.beginPath(); g.moveTo(cx, cy - 6); g.lineTo(W, cy - H * 0.35); g.lineTo(W, cy - H * 0.05); g.lineTo(cx, cy + 6); g.fill();
      glow(g, cx, cy, H * 0.12, '#ffffff', 'rgba(190,240,255,0.6)');
      break;
    }
    case 'craft': case 'satellite': {
      g.save(); g.translate(cx, cy); g.rotate(-0.3);
      g.fillStyle = '#3a62c9'; g.fillRect(-H * 0.42, -H * 0.06, H * 0.26, H * 0.12); g.fillRect(H * 0.16, -H * 0.06, H * 0.26, H * 0.12);
      g.strokeStyle = '#9fb7ff'; g.lineWidth = 1; for (let i = -0.42; i < 0.42; i += 0.05) { if (Math.abs(i) > 0.15) { g.beginPath(); g.moveTo(H * i, -H * 0.06); g.lineTo(H * i, H * 0.06); g.stroke(); } }
      g.fillStyle = '#d8d8d8'; g.fillRect(-H * 0.16, -H * 0.01, H * 0.32, H * 0.02);
      g.fillStyle = '#e8e2d0'; g.fillRect(-H * 0.07, -H * 0.09, H * 0.14, H * 0.18);
      if (o.id === 'voyager1') { g.fillStyle = '#f0f0f0'; g.beginPath(); g.ellipse(0, -H * 0.15, H * 0.14, H * 0.05, 0, 0, Math.PI * 2); g.fill(); }
      g.restore();
      break;
    }
    default: glow(g, cx, cy, H * 0.3, color, color + '55');
  }
}

/** Two circles comparing an object's width with Earth or the Sun. Returns false when the ratio can't be drawn. */
export function drawCompare(canvas, ratio, objColor, refColor, refLabel, objLabel) {
  const g = canvas.getContext('2d'), W = canvas.width, H = canvas.height;
  g.clearRect(0, 0, W, H);
  if (!(ratio > 0)) return false;
  const maxR = H * 0.42;
  let rObj, rRef;
  if (ratio >= 1) { rObj = maxR; rRef = Math.max(1.5, maxR / ratio); } else { rRef = maxR; rObj = Math.max(1.5, maxR * ratio); }
  const yb = H * 0.92;
  g.fillStyle = refColor; g.beginPath(); g.arc(W * 0.25, yb - rRef, rRef, 0, Math.PI * 2); g.fill();
  g.fillStyle = objColor; g.beginPath(); g.arc(W * 0.66, yb - rObj, rObj, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#cfd8ee'; g.font = '13px system-ui, sans-serif'; g.textAlign = 'center';
  g.fillText(refLabel, W * 0.25, H * 0.12 > yb - rRef * 2 - 6 ? yb - rRef * 2 - 6 : yb - rRef * 2 - 6);
  g.fillText(objLabel, W * 0.66, Math.max(14, yb - rObj * 2 - 6));
  return ratio <= 2000 && ratio >= 1 / 2000;
}
