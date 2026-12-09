/* =====================================================================
   DESCRIBE — turns catalogue numbers into plain-language facts and text
   in the current language, for the thousands of objects that have no
   hand-written description (stars, Messier objects, constellations, moons).
   ===================================================================== */
import { t, pick, num } from './i18n.js?v=3.1.2';

const LY_PER_PC = 3.26156;
let CONS = {};   // abbr -> constellation record (names in 5 languages)
export function setConstellations(list) { CONS = Object.fromEntries(list.map(c => [c.abbr, c])); }
export const conName = abbr => (CONS[abbr] ? pick(CONS[abbr].names) : abbr || '');

/** Surface temperature (K) from the B–V colour index (Ballesteros 2012). */
export const bvToTemp = ci => 4600 * (1 / (0.92 * ci + 1.7) + 1 / (0.92 * ci + 0.62));
export function colorKey(T) {
  return T > 25000 ? 'blue' : T > 10000 ? 'bluewhite' : T > 7500 ? 'white' : T > 6000 ? 'yellowwhite' : T > 5000 ? 'yellow' : T > 3700 ? 'orange' : 'red';
}
/** Rough star colour for drawing, from temperature. */
export function tempRGB(T) {
  // Fit of blackbody colours (Tanner Helland), returns [r,g,b] 0..1
  const x = Math.max(1000, Math.min(40000, T)) / 100;
  let r = x <= 66 ? 255 : 329.698727446 * Math.pow(x - 60, -0.1332047592);
  let g = x <= 66 ? 99.4708025861 * Math.log(x) - 161.1195681661 : 288.1221695283 * Math.pow(x - 60, -0.0755148492);
  let b = x >= 66 ? 255 : x <= 19 ? 0 : 138.5177312231 * Math.log(x - 10) - 305.0447927307;
  const c = v => Math.max(0, Math.min(255, v)) / 255;
  return [c(r), c(g), c(b)];
}
/** Luminosity class from the spectral type text, falling back to brightness and temperature. */
export function starKind(spect, absMag, T) {
  spect = spect || '';
  if (/^(D|sd?D)/.test(spect)) return 'wd';
  const rest = spect.replace(/^[OBAFGKMLTCSW]\d*(\.\d+)?/, '');
  const m = rest.match(/^(Ia0|Iab|Ia|Ib|III|II|IV|VI|V|I)/);
  if (m) return { V: 'ms', VI: 'ms', IV: 'sub', III: 'giant', II: 'super', I: 'super', Ia: 'super', Iab: 'super', Ib: 'super', Ia0: 'super' }[m[1]];
  if (absMag < -3.5) return 'super';
  if (absMag < 1.5 && T < 6200) return 'giant';
  if (absMag > 10 && T > 6000) return 'wd';
  return absMag != null ? 'ms' : 'star';
}
/** Derived physical facts for a star row from stars.json. */
export function starFacts(s) {
  const T = bvToTemp(s.ci);
  const L = Math.pow(10, (4.83 - s.absMag) / 2.5);              // visual luminosity in Suns
  const R = Math.sqrt(L) * Math.pow(5772 / T, 2);                // radius in Suns (approximate)
  const speed = Math.hypot(...s.v);
  return { T, L, R, speed, kind: starKind(s.spect, s.absMag, T), color: colorKey(T) };
}
const niceLy = ly => ly < 100 ? Math.round(ly * 10) / 10 : ly < 1e4 ? Math.round(ly / 10) * 10 : ly < 1e6 ? Math.round(ly / 1000) * 1000 : Math.round(ly / 1e5) * 1e5;
export const fmtLy = ly => num(niceLy(ly), ly < 100 ? 1 : 0);

function lightYearFact(ly) {
  if (ly < 4000) {
    const y = new Date().getFullYear() - Math.round(ly);
    return t('tLeftYear', { x: y > 0 ? String(y) : t('yearBCE', { x: 1 - y }) });
  }
  return t('tLightTravel', { x: fmtLy(ly) });
}

/** Text for a generated object: { kid, fact }. */
export function describe(o) {
  if (o.gen === 'star') {
    const s = o.star, F = o.sfacts;
    return {
      kid: `${t('tpl_star', { name: o.name, color: F.kind === 'wd' ? '' : t('c_' + F.color), kind: t('k_' + F.kind), con: conName(s.con) }).replace(/\s+/g, ' ')} ${t('kx_' + F.kind)}`,
      fact: lightYearFact(o.dist * LY_PER_PC),
    };
  }
  if (o.gen === 'messier') {
    const m = o.messier, ly = m.distPc * LY_PER_PC;
    const size = m.majArcmin ? ly * Math.tan(m.majArcmin / 60 * Math.PI / 180) : null;
    return {
      kid: `${t('tpl_messier', { name: o.name, type: t('ty_' + m.type), con: conName(m.con) })} ${t('tx_' + (m.type === 'gxb' ? 'gxs' : m.type === 'snr' ? 'snr' : m.type))} ${size ? t('tpl_size', { d: fmtLy(ly), s: fmtLy(size) }) : ''}`,
      fact: o.isGalaxy ? t('tLightTravel', { x: fmtLy(ly) }) : t('messierFact'),
    };
  }
  if (o.gen === 'constellation') {
    const d = o.cons.dists;
    return { kid: `${t('tpl_con1', { name: o.name })} ${d.length ? t('tpl_con2', { a: fmtLy(Math.min(...d) * LY_PER_PC), b: fmtLy(Math.max(...d) * LY_PER_PC) }) : ''}`, fact: t('conFact') };
  }
  if (o.gen === 'moon') {
    return { kid: `${t('tpl_moon', { name: o.name, planet: o.planetName() })} ${t('tpl_moon2', { planet: o.planetName(), x: num(o.moon.P, o.moon.P < 10 ? 2 : 1) })}`, fact: '' };
  }
  return { kid: '', fact: '' };
}

/** Rows for the facts table of a generated object: [icon, label, value]. */
export function generatedFacts(o) {
  const rows = [];
  const ly = o.dist * LY_PER_PC;
  if (o.gen === 'star') {
    const F = o.sfacts, s = o.star;
    rows.push(['🔭', t('distance'), `${t('tLyAway', { x: fmtLy(ly) })}`]);
    rows.push(['🌟', t('starType'), `${t('c_' + F.color)} ${t('k_' + F.kind)}${s.spect ? ` <small>(${s.spect})</small>` : ''}`]);
    rows.push(['🌡️', t('temperature'), t('tTempC', { x: num(Math.round((F.T - 273) / 100) * 100) })]);
    rows.push(['💡', t('brightness'), t('tLumSun', { x: num(F.L, F.L < 1 ? 3 : F.L < 10 ? 1 : 0) })]);
    if (F.kind !== 'wd') rows.push(['📏', t('size'), t('tSizeSun', { x: num(F.R, F.R < 1 ? 2 : F.R < 10 ? 1 : 0) }) + ' <small>≈</small>']);
    rows.push(['🚀', t('speedSpace'), t('tKms', { x: num(Math.round(F.speed)) })]);
    rows.push(['✨', t('constellation'), conName(s.con)]);
  } else if (o.gen === 'messier') {
    const m = o.messier;
    rows.push(['🔭', t('distance'), t('tLyAway', { x: fmtLy(ly) })]);
    if (m.majArcmin) rows.push(['📏', t('size'), t('tSizeLy', { x: fmtLy(ly * Math.tan(m.majArcmin / 60 * Math.PI / 180)) })]);
    rows.push(['🏷️', t('messierNo'), `M${m.m}${m.ngc ? ' · ' + m.ngc : ''}`]);
    rows.push(['✨', t('constellation'), conName(m.con)]);
  } else if (o.gen === 'constellation') {
    const d = o.cons.dists;
    rows.push(['⭐', t('howMany'), num(o.cons.starCount)]);
    if (d.length) rows.push(['🔭', t('distRange'), t('tRangeLy', { a: fmtLy(Math.min(...d) * LY_PER_PC), b: fmtLy(Math.max(...d) * LY_PER_PC) })]);
  } else if (o.gen === 'moon') {
    const m = o.moon;
    rows.push(['📏', t('size'), t('tSizeKm', { x: num(Math.round(m.R * 2)) })]);
    rows.push(['🗓️', t('orbitTime'), t('tDaysN', { x: num(m.P, m.P < 10 ? 2 : 1) })]);
    rows.push(['📐', t('distance'), t('u_km', { x: num(m.a) })]);
  }
  return rows;
}
