/* =====================================================================
   SKY — loads the real catalogues (data/*.json) and builds:
     • a star field of 11,399 real stars (HYG): true colours, true 3D positions,
       brightness as seen from wherever the camera is, and real motion through space
     • the 88 constellation figures (Stellarium), which move with their stars
     • catalogue objects (named stars, Messier objects, constellations, galaxies)
       that the list, search, labels and detail panel use
   ===================================================================== */
import * as THREE from 'three';
import { starFieldMaterial, constellationMaterial, galaxyTexture } from './fx.js?v=3.1.1';
import { bvToTemp, tempRGB, starFacts, setConstellations } from './describe.js?v=3.1.1';

const KMS_TO_PCYR = 1.02271e-6;           // 1 km/s ≈ 1.0227 × 10⁻⁶ parsecs per year

export async function loadSkyData(base = 'data/') {
  const get = n => fetch(base + n + '.json').then(r => { if (!r.ok) throw new Error(n + ': HTTP ' + r.status); return r.json(); });
  const [s, m, c] = await Promise.all([get('stars'), get('messier'), get('constellations')]);
  return { stars: s.stars, messier: m.objects, cons: c.constellations, sources: [s.source, m.source, c.source] };
}

/**
 * @param data      result of loadSkyData
 * @param eqToScene (raDeg, decDeg) → unit THREE.Vector3 in the app's galactic scene axes
 * @param eqVecToScene ([x,y,z] equatorial) → THREE.Vector3 in scene axes
 * @param dedupe    Map of HIP number → existing hand-written object id (so Sirius etc. are not duplicated)
 */
export function buildSky({ data, eqToScene, eqVecToScene, dedupe, messierDedupe, pixelRatio }) {
  setConstellations(data.cons);
  const N = data.stars.length;
  const pos = new Float32Array(N * 3), vel = new Float32Array(N * 3), col = new Float32Array(N * 3), absm = new Float32Array(N), seed = new Float32Array(N);
  const rows = new Array(N);
  data.stars.forEach((r, i) => {
    const [hip, ra, dec, dist, mag, absMag, ci, vx, vy, vz, con, name, desig, spect] = r;
    const u = eqToScene(ra, dec), p = u.multiplyScalar(dist);
    const v = eqVecToScene([vx, vy, vz]).multiplyScalar(KMS_TO_PCYR);
    pos.set([p.x, p.y, p.z], i * 3); vel.set([v.x, v.y, v.z], i * 3);
    const [cr, cg, cb] = tempRGB(bvToTemp(ci)); col.set([cr, cg, cb], i * 3);
    absm[i] = absMag; seed[i] = Math.random();
    rows[i] = { i, hip, ra, dec, dist, mag, absMag, ci, v: [vx, vy, vz], con, name, desig, spect, p, vel: v };
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aVel', new THREE.BufferAttribute(vel, 3));
  g.setAttribute('aColor', new THREE.BufferAttribute(col, 3)); g.setAttribute('aAbsMag', new THREE.BufferAttribute(absm, 1));
  g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
  const starMat = starFieldMaterial(pixelRatio);
  const starPoints = new THREE.Points(g, starMat); starPoints.frustumCulled = false; starPoints.renderOrder = 3;

  // constellation lines
  const segs = data.cons.flatMap(c => c.segments);
  const lp = new Float32Array(segs.length * 6), lv = new Float32Array(segs.length * 6);
  segs.forEach(([a, b], k) => { for (const [j, idx] of [[0, a], [1, b]]) { lp.set([pos[idx * 3], pos[idx * 3 + 1], pos[idx * 3 + 2]], k * 6 + j * 3); lv.set([vel[idx * 3], vel[idx * 3 + 1], vel[idx * 3 + 2]], k * 6 + j * 3); } });
  const lg = new THREE.BufferGeometry();
  lg.setAttribute('position', new THREE.BufferAttribute(lp, 3)); lg.setAttribute('aVel', new THREE.BufferAttribute(lv, 3));
  const conMat = constellationMaterial();
  const conLines = new THREE.LineSegments(lg, conMat); conLines.frustumCulled = false; conLines.renderOrder = 2;

  // everything above lives in a group centred on the Sun; the app moves/rotates it with the Sun
  const group = new THREE.Group(); group.add(starPoints); group.add(conLines);

  // ---------- catalogue objects ----------
  const objects = [];
  for (const r of rows) {
    if (!r.name) continue;
    const existing = dedupe.get(r.hip);
    const sf = starFacts(r);
    if (existing) { existing.star = r; existing.sfacts = sf; existing.helio = r.p; existing.vel = r.vel; continue; }
    objects.push({ id: 's' + (r.hip || 'x' + r.i), name: r.name, aliases: [r.desig, r.hip ? 'HIP ' + r.hip : ''].filter(Boolean), type: 'star', gen: 'star', local: true,
      views: ['galaxy'], ra: r.ra, dec: r.dec, dist: r.dist, vr: 0.4 + r.dist * 0.012, priority: Math.max(0, 4 - r.mag), star: r, sfacts: sf,
      helio: r.p, vel: r.vel, desc: '', size: '', massLum: '', temp: '', discovery: '' });
  }
  for (const c of data.cons) {
    const idx = [...new Set(c.segments.flat())];
    if (!idx.length) continue;
    const cen = idx.reduce((s, i) => s.add(rows[i].p), new THREE.Vector3()).multiplyScalar(1 / idx.length);
    const vel = idx.reduce((s, i) => s.add(rows[i].vel), new THREE.Vector3()).multiplyScalar(1 / idx.length);
    objects.push({ id: 'con-' + c.abbr, name: c.names[0], names: c.names, aliases: [c.latin, c.abbr], type: 'constellation', gen: 'constellation', local: true,
      views: ['galaxy'], helio: cen, vel, dist: cen.length(), ra: 0, dec: 0, vr: 0, priority: 1, noMarker: true,
      cons: { starCount: idx.length, dists: idx.map(i => rows[i].dist), abbr: c.abbr, segs: c.segments },
      desc: '', size: '', massLum: '', temp: '', discovery: '' });
  }
  const typeMap = { gc: 'gcluster', oc: 'ocluster', pn: 'pnebula', snr: 'snr', neb: 'nebula', sc: 'starcloud', ds: 'asterism' };
  for (const m of data.messier) {
    const handId = messierDedupe[m.m];
    const isGalaxy = m.type.startsWith('gx');
    if (handId && handId !== 'm31' && handId !== 'm87') { continue; }
    const id = handId || 'M' + m.m;
    objects.push({ id, name: m.name ? `${m.name} (M${m.m})` : `Messier ${m.m}`, aliases: [`M${m.m}`, `M ${m.m}`, m.ngc].filter(Boolean),
      type: isGalaxy ? 'galaxyx' : typeMap[m.type], gen: 'messier', messier: m, isGalaxy, extragalactic: isGalaxy,
      views: ['galaxy'], ra: m.ra, dec: m.dec, dist: m.distPc, halo: m.type === 'gc',
      vr: isGalaxy ? Math.max(3000, m.distPc * Math.tan((m.majArcmin || 10) / 60 * Math.PI / 180) * 1.2) : Math.max(4, m.distPc * Math.tan((m.majArcmin || 10) / 60 * Math.PI / 180) * 1.5),
      priority: isGalaxy ? 3 : 2, desc: '', size: '', massLum: '', temp: '', discovery: '' });
  }
  // Magellanic Clouds (not in Messier's list — he worked from Paris and never saw them)
  objects.push({ id: 'lmc', name: 'Large Magellanic Cloud', type: 'galaxyx', views: ['galaxy'], ra: 80.894, dec: -69.756, dist: 49970, extragalactic: true, isGalaxy: true,
    vr: 6000, priority: 5, galaxyKind: 'irregular', sizePc: 9800, gen: 'hand',
    size: 'About 32,000 light-years across', massLum: 'About 10 billion solar masses of stars', temp: '—', discovery: 'Seen since prehistory from the Southern Hemisphere; described by Persian astronomer al-Sufi in 964.',
    desc: 'A satellite galaxy of the Milky Way, about 160,000 light-years away. It is home to the Tarantula Nebula, the most active star-forming region in the Local Group.' });
  objects.push({ id: 'smc', name: 'Small Magellanic Cloud', type: 'galaxyx', views: ['galaxy'], ra: 13.187, dec: -72.829, dist: 62100, extragalactic: true, isGalaxy: true,
    vr: 4000, priority: 4, galaxyKind: 'irregular', sizePc: 5800, gen: 'hand',
    size: 'About 19,000 light-years across', massLum: 'A few hundred million stars', temp: '—', discovery: 'Seen since prehistory from the Southern Hemisphere.',
    desc: 'A dwarf irregular galaxy about 200,000 light-years away, linked to the Large Magellanic Cloud by a bridge of gas.' });
  return { group, starPoints, starMat, conLines, conMat, objects, rows };
}

/** A textured disk for another galaxy, tilted the way we see it (axis ratio + position angle). */
export function galaxyMesh(o, eqToScene) {
  const m = o.messier || {};
  const kind = o.galaxyKind || ({ gxs: 'spiral', gxb: 'barred', gxe: 'elliptical', gxl: 'lenticular', gxi: 'irregular' }[m.type] || 'elliptical');
  const sizePc = o.sizePc || Math.max(800, o.dist * Math.tan((m.majArcmin || 5) / 60 * Math.PI / 180));
  const mat = new THREE.MeshBasicMaterial({ map: galaxyTexture(kind), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, side: THREE.DoubleSide, opacity: 0.95 });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(sizePc, sizePc), mat);
  // orientation: start facing us, then tilt by the inclination implied by the axis ratio, around the position angle
  const L = eqToScene(o.ra, o.dec).normalize();                    // line of sight
  const north = eqToScene(o.ra, Math.min(89.9, o.dec + 0.1)).sub(eqToScene(o.ra, o.dec)).normalize();
  const east = new THREE.Vector3().crossVectors(north, L).normalize();
  const pa = (m.posAng || 0) * Math.PI / 180;
  const major = north.clone().multiplyScalar(Math.cos(pa)).add(east.clone().multiplyScalar(Math.sin(pa)));
  const ratio = m.minArcmin && m.majArcmin ? Math.min(1, m.minArcmin / m.majArcmin) : kind === 'irregular' ? 0.8 : 0.6;
  const inc = Math.acos(ratio);
  const normal = L.clone().negate().applyAxisAngle(major, inc);
  const minor = new THREE.Vector3().crossVectors(normal, major).normalize();
  mesh.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(major, minor, normal));
  mesh.renderOrder = 1;
  return mesh;
}
