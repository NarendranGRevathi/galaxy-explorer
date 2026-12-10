/* =====================================================================
   EARTH VIEW — a 3D globe built with MapLibre GL (globe projection).
   Free map services used (no API keys):
     - Esri World Imagery (satellite photos), Esri reference layers (roads, labels)
     - OpenStreetMap tiles (street map)
     - Nominatim (place search) and OSRM demo server (road routes), both OpenStreetMap-based
     - CelesTrak orbit data (via the app's data layer) + satellite.js for space stations
   "Open in Google Earth" opens the same spot in the real Google Earth website.
   ===================================================================== */
import { t, pick, num, getLang } from './i18n.js?v=3.1.3';
import { CONTENT, CITIES, POPULAR_ROUTES } from './content.js?v=3.1.3';

const ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services/';
const NOMINATIM = 'https://nominatim.openstreetmap.org/';
const OSRM = 'https://router.project-osrm.org/route/v1/driving/';
const DEG = Math.PI / 180;

export const SATS = [
  { id: 'iss', catnr: 25544, color: '#ffd36e', incl: 51.64, mm: 15.50 },
  { id: 'tiangong', catnr: 48274, color: '#ff7b7b', incl: 41.47, mm: 15.60 },
  { id: 'hubble', catnr: 20580, color: '#7cc4ff', incl: 28.47, mm: 15.28 },
];

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fetchJSON = async (url, ms = 15000) => {
  const r = await fetch(url, { signal: AbortSignal.timeout(ms), headers: { Accept: 'application/json' } });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.json();
};
// Nominatim allows at most 1 request per second: queue requests.
let lastNominatim = 0;
async function nominatim(path) {
  const wait = lastNominatim + 1100 - Date.now(); if (wait > 0) await new Promise(r => setTimeout(r, wait));
  lastNominatim = Date.now();
  return fetchJSON(NOMINATIM + path + (path.includes('?') ? '&' : '?') + 'format=json&accept-language=' + getLang());
}

/** Link to the same spot in Google Earth (web). */
export function googleEarthUrl(lat, lon, zoom = 4) {
  const dist = Math.round(40000000 / Math.pow(2, zoom));
  return `https://earth.google.com/web/@${lat.toFixed(5)},${lon.toFixed(5)},0a,${dist}d,35y,0h,0t,0r`;
}
/** Great-circle distance in km. */
function haversine(a, b) {
  const R = 6371, dLat = (b[0] - a[0]) * DEG, dLon = (b[1] - a[1]) * DEG;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * DEG) * Math.cos(b[0] * DEG) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
/** Points along the great circle from a to b ([lat, lon]), with continuous longitudes. */
function greatCircle(a, b, n = 128) {
  const toV = ([la, lo]) => [Math.cos(la * DEG) * Math.cos(lo * DEG), Math.cos(la * DEG) * Math.sin(lo * DEG), Math.sin(la * DEG)];
  const A = toV(a), B = toV(b), d = Math.acos(Math.min(1, A[0] * B[0] + A[1] * B[1] + A[2] * B[2]));
  const pts = []; let prev = null;
  for (let i = 0; i <= n; i++) {
    const f = i / n, s1 = Math.sin((1 - f) * d) / Math.sin(d), s2 = Math.sin(f * d) / Math.sin(d);
    const x = s1 * A[0] + s2 * B[0], y = s1 * A[1] + s2 * B[1], z = s1 * A[2] + s2 * B[2];
    let lon = Math.atan2(y, x) / DEG; const lat = Math.atan2(z, Math.hypot(x, y)) / DEG;
    if (prev !== null) { while (lon - prev > 180) lon -= 360; while (lon - prev < -180) lon += 360; }
    prev = lon; pts.push([lon, lat]);
  }
  return pts;
}
const fmtDuration = hours => hours < 1 ? t('minutes', { x: num(Math.round(hours * 60)) }) : t('hours', { x: num(hours, 1) });

/** Sub-solar point (where the Sun is overhead) for a Julian date. Low-precision solar formula. */
function subsolar(jd) {
  const n = jd - 2451545.0;
  const L = (280.460 + 0.9856474 * n) % 360, g = (357.528 + 0.9856003 * n) * DEG;
  const lam = (L + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g)) * DEG, eps = 23.439 * DEG;
  const dec = Math.asin(Math.sin(eps) * Math.sin(lam));
  const ra = Math.atan2(Math.cos(eps) * Math.sin(lam), Math.cos(lam));
  const gmst = (280.46061837 + 360.98564736629 * n) % 360;
  let lon = ra / DEG - gmst; lon = ((lon + 540) % 360) - 180;
  return { lat: dec / DEG, lon };
}
/** Polygon of the night side, from the terminator line to the dark pole. */
function nightPolygon(jd) {
  const s = subsolar(jd), dec = s.lat * DEG;
  const tanDec = Math.abs(Math.tan(dec)) < 1e-6 ? 1e-6 : Math.tan(dec);
  const pts = [];
  for (let lon = -180; lon <= 180; lon += 2) {
    const ha = (lon - s.lon) * DEG;
    pts.push([lon, Math.atan(-Math.cos(ha) / tanDec) / DEG]);
  }
  const pole = dec > 0 ? -89.9 : 89.9;
  return { type: 'Feature', geometry: { type: 'Polygon', coordinates: [[...pts, [180, pole], [-180, pole], pts[0]]] }, properties: {} };
}

/** Build a TLE from simple elements — used only as a clearly-labelled "example orbit" when live data is missing. */
function exampleTLE(sat, date) {
  const yy = date.getUTCFullYear() % 100;
  const start = Date.UTC(date.getUTCFullYear(), 0, 1);
  const doy = (date - start) / 86400000 + 1;
  const pad = (s, n) => String(s).padStart(n, ' ');
  const checksum = line => { let c = 0; for (const ch of line) { if (/\d/.test(ch)) c += +ch; else if (ch === '-') c += 1; } return c % 10; };
  const l1 = `1 ${String(sat.catnr).padStart(5, '0')}U 00000A   ${String(yy).padStart(2, '0')}${doy.toFixed(8).padStart(12, '0')}  .00000000  00000-0  00000-0 0  999`;
  const l2 = `2 ${String(sat.catnr).padStart(5, '0')} ${pad(sat.incl.toFixed(4), 8)} ${pad((sat.catnr % 360).toFixed(4), 8)} 0005000 ${pad('0.0000', 8)} ${pad('0.0000', 8)} ${pad(sat.mm.toFixed(8), 11)}    1`;
  return [l1 + checksum(l1), l2 + checksum(l2)];
}

export function createEarthView({ mapEl, panelEl, getJD, getTLE, announce }) {
  let map = null, ready = false, failed = false, tab = 'explore', followSat = null;
  const markers = {}; let placeMarker = null, cityMarkers = [];
  const satrecs = {}; let lastTrack = 0, lastNight = 0;
  const layersOn = { sat: true, streets: false, roads: true, labels: true, night: true };
  let place = null;   // { name, lat, lon }
  // On phones the tools start folded to one row of tabs, so the globe gets the screen.
  let collapsed = matchMedia('(max-width: 760px)').matches;

  // ---------- panel (re-rendered on language change) ----------
  function render() {
    const tabs = ['explore', 'routes', 'flights', 'sats', 'layers'];
    const tabKey = { explore: 'eExplore', routes: 'eRoutes', flights: 'eFlights', sats: 'eSats', layers: 'eLayers' };
    const cityOpts = sel => CITIES.map(c => `<option value="${c[0]}"${c[0] === sel ? ' selected' : ''}>${esc(pick(c[3]))}</option>`).join('');
    panelEl.classList.toggle('collapsed', collapsed);
    panelEl.innerHTML = `
      <div class="ehead">
        <div class="etabs" role="tablist">${tabs.map(k => `<button role="tab" class="chip" id="etab-${k}" aria-selected="${k === tab && !collapsed}" aria-pressed="${k === tab && !collapsed}" data-etab="${k}">${t(tabKey[k])}</button>`).join('')}</div>
        <button class="btn icon etoggle" id="eToggle" aria-expanded="${!collapsed}" aria-label="${t(collapsed ? 'e_max' : 'e_min')}" title="${t(collapsed ? 'e_max' : 'e_min')}">${collapsed ? '▴' : '▾'}</button>
      </div>
      <div class="epane" role="tabpanel" aria-labelledby="etab-${tab}"${collapsed ? ' hidden' : ''}>
      ${tab === 'explore' ? `
        <form id="eSearchForm" class="erow"><label class="sr-only" for="eQ">${t('eSearch')}</label>
          <input id="eQ" type="search" placeholder="${t('eSearchPh')}" autocomplete="off"><button class="btn primary" type="submit">${t('eSearch')}</button></form>
        <ul id="eResults" class="elist"></ul>
        <div id="ePlace">${placeCard()}</div>
        <p class="hint">${t('eClickTip')}</p>
        <h3>${t('earthFacts')}</h3>
        <ul class="facts">${['ef1', 'ef2', 'ef3', 'ef4', 'ef5'].map(k => `<li>${t(k)}</li>`).join('')}</ul>` : ''}
      ${tab === 'routes' ? `
        <form id="eRouteForm">
          <label for="eFrom">${t('eFrom')}</label><input id="eFrom" placeholder="${t('eFromPh')}" value="${esc(sessionVals.from)}">
          <label for="eTo">${t('eTo')}</label><input id="eTo" placeholder="${t('eToPh')}" value="${esc(sessionVals.to)}">
          <button class="btn primary" type="submit">${t('eGetRoute')}</button></form>
        <p id="eRouteOut" class="result" aria-live="polite">${sessionVals.routeOut || ''}</p>
        <p class="hint">${t('eRouteNote')}</p>` : ''}
      ${tab === 'flights' ? `
        <form id="eFlightForm">
          <label for="eFlFrom">${t('eFrom')}</label><select id="eFlFrom">${cityOpts(sessionVals.flFrom)}</select>
          <label for="eFlTo">${t('eTo')}</label><select id="eFlTo">${cityOpts(sessionVals.flTo)}</select>
          <button class="btn primary" type="submit">${t('eShowFlight')}</button></form>
        <p id="eFlightOut" class="result" aria-live="polite"></p>
        <button class="btn" id="eAllFlights">${t('eAllFlights')}</button>
        <p class="hint">${t('eFlightNote')}</p>` : ''}
      ${tab === 'sats' ? `<div id="eSatList">${SATS.map(s => `
        <div class="satcard" style="border-left-color:${s.color}">
          <strong>${esc(pick(CONTENT[s.id].n))}</strong>
          <p>${esc(pick(CONTENT[s.id].k))}</p>
          <p class="fact">💡 ${esc(pick(CONTENT[s.id].f))}</p>
          <dl id="esat-${s.id}"></dl>
          <button class="btn" data-follow="${s.id}" aria-pressed="${followSat === s.id}">◎ ${t('eFollowSat')}</button>
        </div>`).join('')}</div><p class="hint" id="eSatStatus"></p>` : ''}
      ${tab === 'layers' ? `<fieldset class="layers"><legend class="sr-only">${t('eLayers')}</legend>
        ${[['sat', 'layerSat'], ['streets', 'layerStreets'], ['roads', 'layerRoads'], ['labels', 'layerLabels'], ['night', 'layerNight']].map(([k, key]) =>
          `<label><input type="checkbox" data-layer="${k}" ${layersOn[k] ? 'checked' : ''}> ${t(key)}</label>`).join('')}
        </fieldset><p class="hint">${t('nightNote')}</p>` : ''}
      </div>
      <p class="credit">${t('eMapCredit')}</p>`;
    wire();
    if (tab === 'sats') updateSatCards();
  }
  const sessionVals = { from: '', to: '', flFrom: 'chennai', flTo: 'london', routeOut: '' };

  function placeCard() {
    if (!place) return '';
    return `<div class="placecard"><strong>${esc(place.name)}</strong>
      <div class="muted">${t('eLat')} ${place.lat.toFixed(3)}°, ${t('eLon')} ${place.lon.toFixed(3)}°</div>
      <a class="btn primary" target="_blank" rel="noopener" href="${googleEarthUrl(place.lat, place.lon, map ? Math.max(map.getZoom(), 10) : 12)}" data-tip="${t('eGETip')}">🌐 ${t('eOpenGE')}</a></div>`;
  }
  function showPlace(p) {
    place = p;
    const el = panelEl.querySelector('#ePlace'); if (el) el.innerHTML = placeCard();
    if (map) {
      placeMarker?.remove();
      const m = document.createElement('div'); m.className = 'pin'; m.title = p.name;
      placeMarker = new maplibregl.Marker({ element: m, anchor: 'bottom' }).setLngLat([p.lon, p.lat]).addTo(map);
    }
  }

  function wire() {
    panelEl.querySelectorAll('[data-etab]').forEach(b => b.onclick = () => {
      // tapping the open tab again folds the panel; any other tab opens it
      if (tab === b.dataset.etab && !collapsed) collapsed = true; else { tab = b.dataset.etab; collapsed = false; }
      render(); panelEl.querySelector(`#etab-${tab}`)?.focus(); });
    panelEl.querySelector('#eToggle').onclick = () => { collapsed = !collapsed; render(); panelEl.querySelector('#eToggle')?.focus(); };
    panelEl.querySelector('[role=tablist]').onkeydown = e => {
      const btns = [...panelEl.querySelectorAll('[data-etab]')], i = btns.findIndex(b => b.dataset.etab === tab);
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); tab = btns[(i + (e.key === 'ArrowRight' ? 1 : btns.length - 1)) % btns.length].dataset.etab; render(); panelEl.querySelector(`#etab-${tab}`)?.focus(); }
    };
    const sf = panelEl.querySelector('#eSearchForm');
    if (sf) sf.onsubmit = async e => {
      e.preventDefault();
      const q = panelEl.querySelector('#eQ').value.trim(); if (!q) return;
      const out = panelEl.querySelector('#eResults'); out.innerHTML = `<li class="muted">${t('eSearching')}</li>`;
      try {
        const res = await nominatim(`search?q=${encodeURIComponent(q)}&limit=5`);
        if (!res.length) { out.innerHTML = `<li class="muted">${t('eNoResult')}</li>`; return; }
        out.innerHTML = res.map((r, i) => `<li><button class="linkish" data-i="${i}">${esc(r.display_name)}</button></li>`).join('');
        out.querySelectorAll('button').forEach(b => b.onclick = () => {
          const r = res[+b.dataset.i]; goTo(+r.lat, +r.lon, r.boundingbox);
          showPlace({ name: r.display_name, lat: +r.lat, lon: +r.lon });
        });
        out.querySelector('button')?.click();
      } catch { out.innerHTML = `<li class="muted">${t('eNetFail')}</li>`; }
    };
    const rf = panelEl.querySelector('#eRouteForm');
    if (rf) rf.onsubmit = async e => {
      e.preventDefault();
      const out = panelEl.querySelector('#eRouteOut');
      sessionVals.from = panelEl.querySelector('#eFrom').value.trim(); sessionVals.to = panelEl.querySelector('#eTo').value.trim();
      if (!sessionVals.from || !sessionVals.to) return;
      out.textContent = t('eSearching');
      try {
        const [a] = await nominatim(`search?q=${encodeURIComponent(sessionVals.from)}&limit=1`);
        const [b] = await nominatim(`search?q=${encodeURIComponent(sessionVals.to)}&limit=1`);
        if (!a || !b) { out.textContent = t('eNoResult'); return; }
        const r = await fetchJSON(`${OSRM}${a.lon},${a.lat};${b.lon},${b.lat}?overview=full&geometries=geojson`);
        if (r.code !== 'Ok' || !r.routes?.length) { out.textContent = t('eRouteFail'); setLine('route', []); return; }
        const rt = r.routes[0];
        setLine('route', rt.geometry.coordinates);
        fitTo(rt.geometry.coordinates);
        sessionVals.routeOut = esc(t('eRouteResult', { d: num(rt.distance / 1000), t: fmtDuration(rt.duration / 3600) }));
        out.innerHTML = sessionVals.routeOut;
        announce?.(out.textContent);
      } catch { out.textContent = t('eNetFail'); }
    };
    const ff = panelEl.querySelector('#eFlightForm');
    if (ff) ff.onsubmit = e => {
      e.preventDefault();
      sessionVals.flFrom = panelEl.querySelector('#eFlFrom').value; sessionVals.flTo = panelEl.querySelector('#eFlTo').value;
      showFlights([[sessionVals.flFrom, sessionVals.flTo]], true);
    };
    const all = panelEl.querySelector('#eAllFlights');
    if (all) all.onclick = () => { showFlights(POPULAR_ROUTES, false); map?.easeTo({ zoom: 1.2 }); };
    panelEl.querySelectorAll('[data-follow]').forEach(b => b.onclick = () => {
      followSat = followSat === b.dataset.follow ? null : b.dataset.follow;
      panelEl.querySelectorAll('[data-follow]').forEach(x => x.setAttribute('aria-pressed', x.dataset.follow === followSat));
      if (followSat && map) { const p = satPos(followSat, new Date(jdToMs(getJD()))); if (p) map.easeTo({ center: [p.lon, p.lat], zoom: 2.5 }); }
    });
    panelEl.querySelectorAll('[data-layer]').forEach(cb => cb.onchange = () => { layersOn[cb.dataset.layer] = cb.checked; applyLayers(); });
  }

  // ---------- map ----------
  function init() {
    if (map || failed) return;
    if (typeof maplibregl === 'undefined') { failed = true; mapEl.innerHTML = `<div class="nomap">${t('eNoMap')}</div>`; return; }
    mapEl.innerHTML = `<div class="nomap" id="eLoadingMsg">${t('eLoading')}</div>`;
    const raster = (tiles, attribution, maxzoom = 19) => ({ type: 'raster', tiles: [tiles], tileSize: 256, maxzoom, attribution });
    try {
      map = new maplibregl.Map({
        container: mapEl, center: [78, 20], zoom: fitZoom(), attributionControl: { compact: true },
        style: {
          version: 8, projection: { type: 'globe' },
          sources: {
            sat: raster(ESRI + 'World_Imagery/MapServer/tile/{z}/{y}/{x}', 'Imagery © Esri, Maxar, Earthstar Geographics'),
            streets: raster('https://tile.openstreetmap.org/{z}/{x}/{y}.png', '© OpenStreetMap contributors'),
            roads: raster(ESRI + 'Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}', 'Roads © Esri'),
            labels: raster(ESRI + 'Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}', 'Labels © Esri'),
            night: { type: 'geojson', data: { type: 'FeatureCollection', features: [] } },
            route: { type: 'geojson', data: { type: 'FeatureCollection', features: [] } },
            flights: { type: 'geojson', data: { type: 'FeatureCollection', features: [] } },
            tracks: { type: 'geojson', data: { type: 'FeatureCollection', features: [] } },
          },
          layers: [
            { id: 'bg', type: 'background', paint: { 'background-color': '#02040a' } },
            { id: 'sat', type: 'raster', source: 'sat' },
            { id: 'streets', type: 'raster', source: 'streets', layout: { visibility: 'none' } },
            { id: 'roads', type: 'raster', source: 'roads', paint: { 'raster-opacity': 0.85 } },
            { id: 'labels', type: 'raster', source: 'labels' },
            { id: 'night', type: 'fill', source: 'night', paint: { 'fill-color': '#000814', 'fill-opacity': 0.45 } },
            { id: 'tracks', type: 'line', source: 'tracks', paint: { 'line-color': ['get', 'color'], 'line-width': 2, 'line-dasharray': [2, 2] } },
            { id: 'flights', type: 'line', source: 'flights', paint: { 'line-color': '#ffd36e', 'line-width': 2.5, 'line-opacity': 0.9 } },
            { id: 'route', type: 'line', source: 'route', paint: { 'line-color': '#ff4fa3', 'line-width': 5 } },
          ],
          sky: { 'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, 1, 5, 1, 7, 0] },
        },
      });
      map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-right');
      map.on('style.load', () => {
        try { map.setProjection({ type: 'globe' }); } catch {}
        ready = true; mapEl.querySelector('#eLoadingMsg')?.remove();
        // credits start folded behind the (i) button so they don't cover the globe
        mapEl.querySelector('.maplibregl-ctrl-attrib')?.classList.remove('maplibregl-compact-show'); updatePadding(); map.jumpTo({ zoom: fitZoom() }); applyLayers(); tick(true);
      });
      map.on('click', async e => {
        const { lat, lng } = e.lngLat;
        if (collapsed || tab !== 'explore') { collapsed = false; tab = 'explore'; render(); }
        showPlace({ name: `${lat.toFixed(3)}°, ${lng.toFixed(3)}°`, lat, lon: lng });
        try {
          const r = await nominatim(`reverse?lat=${lat}&lon=${lng}&zoom=10`);
          if (r?.display_name && place && place.lat === lat) showPlace({ name: r.display_name, lat, lon: lng });
        } catch {}
      });
      map.on('dragstart', () => { if (followSat) { followSat = null; panelEl.querySelectorAll('[data-follow]').forEach(x => x.setAttribute('aria-pressed', false)); } });
      map.on('error', e => console.warn('[map]', e?.error?.message || e));
    } catch (err) {
      console.warn('Map failed', err); failed = true; mapEl.innerHTML = `<div class="nomap">${t('eNoMap')}</div>`;
    }
  }
  // Zoom at which the whole globe fits the free part of the screen (≈ 512·2^z/π px across).
  function fitZoom() {
    const r = mapEl.getBoundingClientRect(), pad = freeArea();
    const free = Math.min(r.width - pad.left - pad.right, r.height - pad.top - pad.bottom);
    return Math.max(0.2, Math.min(2.2, Math.log2(Math.max(160, free) * 0.82 * Math.PI / 512)));
  }
  // The part of the map not covered by the top bar, the tools panel and the bottom controls.
  function freeArea() {
    const css = getComputedStyle(document.documentElement), px = v => parseFloat(css.getPropertyValue(v)) || 0;
    const top = px('--top'), bottom = px('--dock');
    if (panelEl.hidden) return { top, bottom, left: 0, right: 0 };
    const pr = panelEl.getBoundingClientRect(), phone = matchMedia('(max-width: 760px)').matches;
    return phone ? { top, bottom: Math.max(bottom, innerHeight - pr.top), left: 0, right: 0 } : { top, bottom, left: pr.right, right: 0 };
  }
  // keep the globe (and every fly-to) centred in the free area
  function updatePadding() { if (map) map.setPadding(freeArea()); }
  if ('ResizeObserver' in window) new ResizeObserver(() => updatePadding()).observe(panelEl);
  addEventListener('resize', () => updatePadding());

  function applyLayers() {
    if (!ready) return;
    for (const k of ['sat', 'streets', 'roads', 'labels', 'night']) map.setLayoutProperty(k, 'visibility', layersOn[k] ? 'visible' : 'none');
  }
  function setLine(src, coords) {
    if (!ready) return;
    map.getSource(src).setData({ type: 'FeatureCollection', features: coords.length ? [{ type: 'Feature', geometry: { type: 'LineString', coordinates: coords }, properties: {} }] : [] });
  }
  function fitTo(coords) {
    if (!map || !coords.length) return;
    const b = coords.reduce((bb, c) => bb.extend(c), new maplibregl.LngLatBounds(coords[0], coords[0]));
    map.fitBounds(b, { padding: 60, maxZoom: 12, duration: 1500 });
  }
  function goTo(lat, lon, bbox) {
    if (!map) return;
    if (bbox) map.fitBounds([[+bbox[2], +bbox[0]], [+bbox[3], +bbox[1]]], { padding: 40, maxZoom: 13, duration: 1800 });
    else map.flyTo({ center: [lon, lat], zoom: 10 });
  }
  function showFlights(pairs, describe) {
    const city = id => CITIES.find(c => c[0] === id);
    if (describe) {   // the answer does not need the map, so show it first
      const [a, b] = pairs[0], A = city(a), B = city(b), out = panelEl.querySelector('#eFlightOut');
      if (out && A && B && a !== b) { const km = haversine([A[1], A[2]], [B[1], B[2]]); out.textContent = t('eFlightResult', { d: num(Math.round(km)), t: fmtDuration(km / 850 + 0.5) }); announce?.(out.textContent); }
    }
    if (!ready) return;
    const feats = [], ends = new Set();
    for (const [a, b] of pairs) {
      const A = city(a), B = city(b); if (!A || !B || a === b) continue;
      feats.push({ type: 'Feature', geometry: { type: 'LineString', coordinates: greatCircle([A[1], A[2]], [B[1], B[2]]) }, properties: {} });
      ends.add(a); ends.add(b);
    }
    map.getSource('flights').setData({ type: 'FeatureCollection', features: feats });
    cityMarkers.forEach(m => m.remove()); cityMarkers = [];
    for (const id of ends) {
      const c = city(id), el = document.createElement('div'); el.className = 'citylabel'; el.textContent = '✈ ' + pick(c[3]);
      cityMarkers.push(new maplibregl.Marker({ element: el }).setLngLat([c[2], c[1]]).addTo(map));
    }
    if (describe && feats.length) fitTo(feats[0].geometry.coordinates);
  }

  // ---------- satellites ----------
  const jdToMs = jd => (jd - 2440587.5) * 86400000;
  function satrecFor(s) {
    const live = getTLE()?.[s.id];
    const key = live ? 'live:' + live[1] : 'example';
    if (satrecs[s.id]?.key === key) return satrecs[s.id];
    if (typeof satellite === 'undefined') return null;
    const lines = live || exampleTLE(s, new Date());
    try { satrecs[s.id] = { key, rec: satellite.twoline2satrec(lines[0], lines[1]), live: !!live }; } catch { return null; }
    return satrecs[s.id];
  }
  function satPos(id, date) {
    const s = SATS.find(x => x.id === id), r = satrecFor(s); if (!r) return null;
    const pv = satellite.propagate(r.rec, date); if (!pv?.position) return null;
    const gd = satellite.eciToGeodetic(pv.position, satellite.gstime(date));
    const v = pv.velocity; const speed = v ? Math.hypot(v.x, v.y, v.z) * 3600 : 0;
    return { lat: satellite.degreesLat(gd.latitude), lon: satellite.degreesLong(gd.longitude), alt: gd.height, speed, live: r.live };
  }
  function updateSatCards(positions) {
    if (tab !== 'sats') return;
    const status = panelEl.querySelector('#eSatStatus');
    const jd = getJD(), near = Math.abs(jd - (Date.now() / 86400000 + 2440587.5)) < 3;
    if (!near) { if (status) status.textContent = t('eSatFar'); return; }
    let anyLive = false;
    for (const s of SATS) {
      const p = positions?.[s.id] || satPos(s.id, new Date(jdToMs(jd))); const dl = panelEl.querySelector(`#esat-${s.id}`);
      if (!p || !dl) continue; anyLive ||= p.live;
      dl.innerHTML = `<dt>${t('eLat')}</dt><dd>${p.lat.toFixed(2)}°</dd><dt>${t('eLon')}</dt><dd>${p.lon.toFixed(2)}°</dd>
        <dt>${t('eAlt')}</dt><dd>${num(Math.round(p.alt))} km</dd><dt>${t('eSpeed')}</dt><dd>${num(Math.round(p.speed))} km/h</dd>`;
    }
    if (status) status.textContent = anyLive ? t('eSatLive') : t('eSatOld');
  }

  /** Called regularly by the app. */
  function tick(force = false) {
    if (!ready) return;
    const jd = getJD(), now = Date.now();
    // day / night
    if (force || Math.abs(jd - lastNight) > 1 / 1440) { lastNight = jd; map.getSource('night').setData(nightPolygon(jd)); }
    // satellites (only near today's date: orbit data is not valid far from its epoch)
    const near = Math.abs(jd - (now / 86400000 + 2440587.5)) < 3;
    const date = new Date(jdToMs(jd)), positions = {};
    for (const s of SATS) {
      const p = near ? satPos(s.id, date) : null; positions[s.id] = p;
      if (!p) { markers[s.id]?.remove(); delete markers[s.id]; continue; }
      if (!markers[s.id]) {
        const el = document.createElement('button'); el.className = 'satmark'; el.style.setProperty('--c', s.color);
        el.innerHTML = `<span aria-hidden="true">🛰</span> ${esc(pick(CONTENT[s.id].n))}`;
        el.onclick = ev => { ev.stopPropagation(); tab = 'sats'; render(); };
        markers[s.id] = new maplibregl.Marker({ element: el }).setLngLat([p.lon, p.lat]).addTo(map);
      } else {
        markers[s.id].setLngLat([p.lon, p.lat]);
        markers[s.id].getElement().lastChild.textContent = ' ' + pick(CONTENT[s.id].n);
      }
    }
    if (followSat && positions[followSat]) map.setCenter([positions[followSat].lon, positions[followSat].lat]);
    // ground tracks: one orbit around "now", refreshed every 20 s
    if (force || now - lastTrack > 20000) {
      lastTrack = now;
      const feats = [];
      if (near) for (const s of SATS) {
        const segs = [[]]; let prev = null;
        for (let m = -45; m <= 90; m += 1) {
          const p = satPos(s.id, new Date(date.getTime() + m * 60000)); if (!p) continue;
          if (prev !== null && Math.abs(p.lon - prev) > 180) segs.push([]);
          segs[segs.length - 1].push([p.lon, p.lat]); prev = p.lon;
        }
        feats.push({ type: 'Feature', geometry: { type: 'MultiLineString', coordinates: segs.filter(x => x.length > 1) }, properties: { color: s.color } });
      }
      map.getSource('tracks').setData({ type: 'FeatureCollection', features: feats });
    }
    updateSatCards(positions);
  }

  return {
    show() { mapEl.hidden = false; panelEl.hidden = false; init(); render(); setTimeout(() => { map?.resize(); updatePadding(); }, 50); },
    hide() { mapEl.hidden = true; panelEl.hidden = true; },
    relabel() { if (!panelEl.hidden) render(); for (const id in markers) markers[id].getElement().lastChild.textContent = ' ' + pick(CONTENT[id].n); },
    tick,
    focusPlace(lat, lon, name) { init(); const go = () => { goTo(lat, lon); showPlace({ name, lat, lon }); }; ready ? go() : map?.once('load', go); },
  };
}
