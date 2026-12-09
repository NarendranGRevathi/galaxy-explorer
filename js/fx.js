/* =====================================================================
   FX — the "cinematic" layer: bloom glow, the living Sun, Earth's day &
   night sides with city lights, atmospheres, glowing orbit trails,
   asteroid / Kuiper belts that orbit by Kepler's law, comet tails.
   Shaders include three.js log-depth chunks because the renderer uses
   a logarithmic depth buffer (needed for galaxy-to-planet zooms).
   ===================================================================== */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const LOG_V_PARS = '\n#include <common>\n#include <logdepthbuf_pars_vertex>\n';
const LOG_V = '\n#include <logdepthbuf_vertex>\n';
const LOG_F_PARS = '\n#include <logdepthbuf_pars_fragment>\n';
const LOG_F = '\n#include <logdepthbuf_fragment>\n';

// Simplex 3D noise (Ashima Arts / Stefan Gustavson, MIT)
const NOISE = `
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0); const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy)); vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz); vec3 l=1.0-g; vec3 i1=min(g.xyz,l.zxy); vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx; vec3 x2=x0-i2+C.yyy; vec3 x3=x0-D.yyy; i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=0.142857142857; vec3 ns=n_*D.wyz-D.xzx; vec4 j=p-49.0*floor(p*ns.z*ns.z);
  vec4 x_=floor(j*ns.z); vec4 y_=floor(j-7.0*x_); vec4 x=x_*ns.x+ns.yyyy; vec4 y=y_*ns.x+ns.yyyy; vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy); vec4 b1=vec4(x.zw,y.zw); vec4 s0=floor(b0)*2.0+1.0; vec4 s1=floor(b1)*2.0+1.0; vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy; vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x); vec3 p1=vec3(a0.zw,h.y); vec3 p2=vec3(a1.xy,h.z); vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3))); p0*=norm.x; p1*=norm.y; p2*=norm.z; p3*=norm.w;
  vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0); m=m*m;
  return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}`;

/* ---------- Post-processing (bloom) ---------- */
export function createPost(renderer, scene, camera) {
  const size = renderer.getSize(new THREE.Vector2());
  const composer = new EffectComposer(renderer);
  const renderPass = new RenderPass(scene, camera);
  const bloom = new UnrealBloomPass(new THREE.Vector2(size.x, size.y), 0.85, 0.55, 0.12);
  composer.addPass(renderPass); composer.addPass(bloom); composer.addPass(new OutputPass());
  return {
    composer, bloom, enabled: true,
    render(scene, camera) {
      if (!this.enabled) { renderer.render(scene, camera); return; }
      renderPass.scene = scene; renderPass.camera = camera; composer.render();
    },
    setSize(w, h) { composer.setSize(w, h); bloom.resolution.set(w, h); },
  };
}

/* ---------- The Sun: boiling surface + limb darkening ---------- */
export function sunMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    vertexShader: LOG_V_PARS + `
      varying vec3 vN; varying vec3 vP; varying vec3 vView;
      void main(){ vN = normalize(normalMatrix * normal); vP = position;
        vec4 mv = modelViewMatrix * vec4(position,1.0); vView = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv; ` + LOG_V + `}`,
    fragmentShader: LOG_F_PARS + NOISE + `
      uniform float uTime; varying vec3 vN; varying vec3 vP; varying vec3 vView;
      void main(){ ` + LOG_F + `
        vec3 p = normalize(vP);
        float n = snoise(p*4.0 + vec3(0.0, uTime*0.05, 0.0))*0.5 + snoise(p*12.0 - uTime*0.08)*0.3 + snoise(p*30.0 + uTime*0.15)*0.2;
        float spots = smoothstep(0.55, 0.75, snoise(p*2.5 + uTime*0.01));
        vec3 c = mix(vec3(1.0,0.45,0.05), vec3(1.0,0.92,0.55), n*0.5+0.5);
        c *= 1.0 - spots*0.55;
        float mu = clamp(dot(vN, vView), 0.0, 1.0);
        c *= 0.55 + 0.45*pow(mu, 0.5);                 // limb darkening: edges look darker, like the real Sun
        gl_FragColor = vec4(c*1.6, 1.0);
      }`,
  });
}
/** Soft animated corona glow (camera-facing). */
export function coronaSprite() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'), grd = g.createRadialGradient(128, 128, 20, 128, 128, 128);
  grd.addColorStop(0, 'rgba(255,240,200,1)'); grd.addColorStop(0.18, 'rgba(255,190,90,0.55)'); grd.addColorStop(0.45, 'rgba(255,120,40,0.12)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
}

/* ---------- Atmosphere rim glow ---------- */
export function atmosphereMesh(color, power = 3.0, strength = 1.0) {
  const mat = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(color) }, uPow: { value: power }, uStr: { value: strength } },
    vertexShader: LOG_V_PARS + `varying vec3 vN; varying vec3 vView;
      void main(){ vN = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.0); vView = normalize(-mv.xyz);
        gl_Position = projectionMatrix*mv; ` + LOG_V + `}`,
    fragmentShader: LOG_F_PARS + `uniform vec3 uColor; uniform float uPow; uniform float uStr; varying vec3 vN; varying vec3 vView;
      void main(){ ` + LOG_F + ` float rim = 1.0 - max(dot(vN, vView), 0.0); float a = pow(rim, uPow)*uStr; gl_FragColor = vec4(uColor*a, a); }`,
    blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.FrontSide,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(1.06, 48, 32), mat);
  m.renderOrder = 2; return m;
}

/* ---------- Earth: day side, night side with city lights, ocean shine ---------- */
export function earthMaterial(day, night, spec) {
  return new THREE.ShaderMaterial({
    uniforms: { uDay: { value: day }, uNight: { value: night }, uSpec: { value: spec }, uSunDir: { value: new THREE.Vector3(1, 0, 0) }, uHasNight: { value: night ? 1 : 0 } },
    vertexShader: LOG_V_PARS + `varying vec2 vUv; varying vec3 vNw; varying vec3 vView;
      void main(){ vUv = uv; vNw = normalize(mat3(modelMatrix)*normal); vec4 wp = modelMatrix*vec4(position,1.0);
        vView = normalize(cameraPosition - wp.xyz); gl_Position = projectionMatrix*viewMatrix*wp; ` + LOG_V + `}`,
    fragmentShader: LOG_F_PARS + `uniform sampler2D uDay; uniform sampler2D uNight; uniform sampler2D uSpec; uniform vec3 uSunDir; uniform float uHasNight;
      varying vec2 vUv; varying vec3 vNw; varying vec3 vView;
      void main(){ ` + LOG_F + `
        float l = dot(normalize(vNw), normalize(uSunDir));
        vec3 day = texture2D(uDay, vUv).rgb;
        vec3 night = uHasNight > 0.5 ? texture2D(uNight, vUv).rgb * vec3(1.0,0.8,0.5) * 1.6 : vec3(0.0);
        float dayMix = smoothstep(-0.12, 0.18, l);
        vec3 c = mix(night, day * (0.15 + 0.95*max(l,0.0)), dayMix);
        float s = texture2D(uSpec, vUv).r;
        vec3 h = normalize(normalize(uSunDir) + normalize(vView));
        c += vec3(0.6,0.7,0.9) * pow(max(dot(normalize(vNw), h), 0.0), 40.0) * s * dayMix * 0.8;
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
}

/* ---------- Orbit line whose brightness trails behind the body ---------- */
export function orbitTrailMaterial(color) {
  return new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(color) }, uHead: { value: 0 }, uOpacity: { value: 1 } },
    vertexShader: LOG_V_PARS + `attribute float aFrac; varying float vFrac;
      void main(){ vFrac = aFrac; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); ` + LOG_V + `}`,
    fragmentShader: LOG_F_PARS + `uniform vec3 uColor; uniform float uHead; uniform float uOpacity; varying float vFrac;
      void main(){ ` + LOG_F + ` float behind = fract(uHead - vFrac + 1.0); float a = mix(0.16, 1.0, pow(1.0 - behind, 5.0)) * uOpacity;
        gl_FragColor = vec4(uColor * (0.7 + 0.8*pow(1.0-behind, 6.0)), a); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
}

/* ---------- Belts: asteroids (with the real Kirkwood gaps), Jupiter's Trojans, Kuiper Belt ---------- */
export function beltPoints(kind, seed = 1) {
  let s = seed; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const A = [], P = [], Z = [], T = [], S = [], C = [];
  const add = (a, phase, z, trojan, size, col) => { A.push(a); P.push(phase); Z.push(z); T.push(trojan); S.push(size); C.push(...col); };
  if (kind === 'asteroids') {
    const gaps = [[2.50, 0.035], [2.82, 0.03], [2.95, 0.025], [3.27, 0.04]];   // resonances with Jupiter: 3:1, 5:2, 7:3, 2:1
    for (let i = 0; i < 9000; i++) {
      let a = 2.1 + Math.pow(R(), 0.8) * 1.2;
      if (gaps.some(([g, w]) => Math.abs(a - g) < w * (0.5 + R() * 0.5))) continue;
      const b = 0.55 + R() * 0.35; add(a, R() * Math.PI * 2, (R() - 0.5) * 0.18, 0, 0.6 + R(), [b, b * 0.92, b * 0.82]);
    }
    for (let i = 0; i < 2200; i++) {                                    // Trojans: share Jupiter's orbit, 60° ahead / behind
      // soft "tadpole" swarms: bell-shaped spread, long along the orbit, thin across it
      const G = () => (R() + R() + R() + R() - 2) / 2;
      const b = 0.5 + R() * 0.3; add(5.2 + G() * 0.22, G() * 0.55, G() * 0.12, R() < 0.55 ? 1 : -1, 0.6 + R(), [b, b * 0.85, b * 0.7]);
    }
  } else {
    for (let i = 0; i < 7000; i++) {
      const plutino = R() < 0.25;
      const a = plutino ? 39.4 + (R() - 0.5) * 0.8 : 42 + Math.pow(R(), 0.7) * 6.5;
      const b = 0.4 + R() * 0.35; add(a, R() * Math.PI * 2, (R() - 0.5) * 0.22, 0, 0.7 + R(), [b * 0.85, b * 0.9, b]);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(A.length * 3), 3));
  g.setAttribute('aA', new THREE.Float32BufferAttribute(A, 1)); g.setAttribute('aPhase', new THREE.Float32BufferAttribute(P, 1));
  g.setAttribute('aZ', new THREE.Float32BufferAttribute(Z, 1)); g.setAttribute('aTrojan', new THREE.Float32BufferAttribute(T, 1));
  g.setAttribute('aSize', new THREE.Float32BufferAttribute(S, 1)); g.setAttribute('aColor', new THREE.Float32BufferAttribute(C, 3));
  const mat = new THREE.ShaderMaterial({
    uniforms: { uYears: { value: 0 }, uJupL: { value: 0 }, uPix: { value: 1 }, uOpacity: { value: 1 } },
    vertexShader: `attribute float aA; attribute float aPhase; attribute float aZ; attribute float aTrojan; attribute float aSize; attribute vec3 aColor;
      uniform float uYears; uniform float uJupL; uniform float uPix; varying vec3 vC;
      void main(){
        float ang = aTrojan != 0.0 ? uJupL + aTrojan*1.0472 + aPhase : aPhase + 6.2831853 * uYears / pow(aA, 1.5);   // Kepler: period = a^1.5 years
        vec3 p = vec3(aA*cos(ang), aZ*aA, -aA*sin(ang));
        vec4 mv = modelViewMatrix*vec4(p,1.0);
        gl_PointSize = clamp(aSize * 40.0 / -mv.z, 0.8, 2.6) * uPix;
        vC = aColor; gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `uniform float uOpacity; varying vec3 vC; void main(){ float r = length(gl_PointCoord-0.5); if(r>0.5) discard; gl_FragColor = vec4(vC, (1.0-r*2.0)*0.9*uOpacity); }`,
    transparent: true, depthWrite: false,
  });
  const pts = new THREE.Points(g, mat); pts.frustumCulled = false; return pts;
}

/* ---------- Comet tails (dust + blue ion tail), pointing away from the Sun ---------- */
export function cometTail() {
  const N = 900, g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(N * 3), 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(N * 3), 3));
  const mat = new THREE.PointsMaterial({ size: 2.2, sizeAttenuation: false, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const pts = new THREE.Points(g, mat); pts.frustumCulled = false;
  const seeds = Array.from({ length: N }, (_, i) => [Math.random(), Math.random() - 0.5, Math.random() - 0.5, i % 3 === 0]);
  const tmp = new THREE.Vector3(), side = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  pts.userData.update = (cometPos, velDir, time) => {
    const r = cometPos.length();
    const len = Math.min(3.0, 1.2 / (r * r)) ;                  // longer and brighter near the Sun
    const away = tmp.copy(cometPos).normalize();
    side.crossVectors(away, up).normalize();
    const p = g.attributes.position.array, c = g.attributes.color.array, bright = Math.min(1, 2.5 / (r * r));
    for (let i = 0; i < N; i++) {
      const [s0, a, b, ion] = seeds[i], s = (s0 + time * (ion ? 0.35 : 0.12)) % 1;
      const along = s * len * (ion ? 1.25 : 1), spread = along * (ion ? 0.05 : 0.16);
      // dust tail curves slightly backward along the orbit; ion tail points straight away from the Sun
      const bend = ion ? 0 : along * along * 0.25;
      p[i * 3] = cometPos.x + away.x * along + side.x * a * spread - velDir.x * bend + a * 0.002;
      p[i * 3 + 1] = cometPos.y + away.y * along + b * spread - velDir.y * bend;
      p[i * 3 + 2] = cometPos.z + away.z * along + side.z * a * spread - velDir.z * bend;
      const f = (1 - s) * bright;
      if (ion) { c[i * 3] = 0.45 * f; c[i * 3 + 1] = 0.7 * f; c[i * 3 + 2] = 1.0 * f; } else { c[i * 3] = 1.0 * f; c[i * 3 + 1] = 0.92 * f; c[i * 3 + 2] = 0.75 * f; }
    }
    g.attributes.position.needsUpdate = true; g.attributes.color.needsUpdate = true;
    pts.visible = bright > 0.02;
  };
  return pts;
}

/* ---------- Star field shader: real colours, brightness from distance to the camera, real motion ---------- */
export function starFieldMaterial(pixelRatio) {
  return new THREE.ShaderMaterial({
    uniforms: { uYears: { value: 0 }, uPix: { value: pixelRatio }, uCamLocal: { value: new THREE.Vector3() }, uFade: { value: 1 }, uTime: { value: 0 } },
    vertexShader: `attribute vec3 aVel; attribute vec3 aColor; attribute float aAbsMag; attribute float aSeed;
      uniform float uYears; uniform float uPix; uniform vec3 uCamLocal; uniform float uTime; varying vec3 vC; varying float vA;
      void main(){
        vec3 p = position + aVel * uYears;                       // stars drift through space (parsecs per year × years)
        float d = max(distance(p, uCamLocal), 1e-4);
        float m = aAbsMag + 5.0 * log(d / 10.0) / log(10.0);      // apparent magnitude seen from the camera
        float b = pow(10.0, -0.4 * (m - 6.5));                     // brightness relative to the faintest naked-eye star
        float tw = 1.0 + 0.12 * sin(uTime * 3.0 + aSeed * 40.0);  // gentle twinkle
        gl_PointSize = clamp(1.4 + 2.6 * log(1.0 + b) , 1.0, 14.0) * uPix * tw;
        vA = clamp(b * 1.6, 0.0, 1.0);
        vC = aColor; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `uniform float uFade; varying vec3 vC; varying float vA;
      void main(){ float r = length(gl_PointCoord - 0.5); if (r > 0.5) discard; float core = exp(-r*r*28.0); float halo = exp(-r*r*7.0)*0.35;
        gl_FragColor = vec4(vC * (core + halo) * 1.4, (core + halo) * vA * uFade); }`,
    transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
  });
}
/** Constellation figure lines that move with their stars. */
export function constellationMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { uYears: { value: 0 }, uOpacity: { value: 0.55 }, uColor: { value: new THREE.Color('#7fb2ff') } },
    vertexShader: `attribute vec3 aVel; uniform float uYears; void main(){ gl_Position = projectionMatrix*modelViewMatrix*vec4(position + aVel*uYears, 1.0); }`,
    fragmentShader: `uniform float uOpacity; uniform vec3 uColor; void main(){ gl_FragColor = vec4(uColor, uOpacity); }`,
    transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
  });
}

/* ---------- Procedural galaxy images (for other galaxies) ---------- */
const galCache = {};
export function galaxyTexture(kind) {
  if (galCache[kind]) return galCache[kind];
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d'); let sd = kind.length * 99; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const glow = (x, y, r, col) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); };
  g.globalCompositeOperation = 'lighter';
  if (kind === 'spiral' || kind === 'barred') {
    glow(128, 128, 120, 'rgba(120,140,200,0.25)');
    for (let arm = 0; arm < 2; arm++) for (let i = 0; i < 1600; i++) {
      const tt = R() * 3.4, rr = 12 * Math.exp(0.32 * tt) + (R() - 0.5) * 10, a = tt * 1.25 + arm * Math.PI + (R() - 0.5) * 0.4;
      const x = 128 + rr * Math.cos(a), y = 128 + rr * Math.sin(a), pink = R() < 0.05;
      g.fillStyle = pink ? 'rgba(255,120,170,0.5)' : `rgba(${170 + R() * 60 | 0},${190 + R() * 50 | 0},255,${0.15 + R() * 0.3})`;
      g.fillRect(x, y, 1.6, 1.6);
    }
    if (kind === 'barred') { g.save(); g.translate(128, 128); g.scale(1, 0.3); glow(0, 0, 34, 'rgba(255,220,170,0.7)'); g.restore(); }
    glow(128, 128, 30, 'rgba(255,230,190,0.95)');
  } else if (kind === 'elliptical') {
    glow(128, 128, 125, 'rgba(255,215,170,0.9)'); glow(128, 128, 40, 'rgba(255,240,215,1)');
  } else if (kind === 'lenticular') {
    g.save(); g.translate(128, 128); g.scale(1, 0.55); glow(0, 0, 120, 'rgba(255,220,180,0.75)'); g.restore(); glow(128, 128, 30, 'rgba(255,240,220,1)');
  } else {
    for (let i = 0; i < 40; i++) glow(70 + R() * 116, 70 + R() * 116, 14 + R() * 30, R() < 0.3 ? 'rgba(255,130,180,0.35)' : 'rgba(160,190,255,0.35)');
  }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  return (galCache[kind] = tex);
}
