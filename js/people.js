/* Прохожие: ходят по тротуарам и пешеходным улицам, ждут на остановках.
   PEOPLE.init(scene); каждый кадр PEOPLE.update(dt, x, z, high); PEOPLE.density(0..1), 0 — никого.
   Тротуар любой улицы строится, когда игрок подходит ближе 400 м: точки через 1,5 м, негодные (дом, чужая дорога, рельсы, вода) выброшены.
   Поэтому человек не заходит на проезжую часть: в конце куска он сворачивает за угол или идёт обратно. */
'use strict';
(function () {
const MAX = 600, FULL = 150, STEP = 1.5, OFF = .75, TAU = Math.PI * 2;
let uid = 0;
const PEOPLE = window.PEOPLE = { ready: false, list: [], ms: 0, onRoad: [], stats: { cross: 0, red: 0, inside: 0, held: 0 } };
let R = 260;
const rnd = (a = 1, b = 0) => b + (a - b) * Math.random(), pick = L => L[Math.random() * L.length | 0];
let scene, dens = 1, meshes = {}, uni = { }, fill = true, lastX = 1e9, lastZ = 1e9, scanX = 1e9, scanZ = 1e9, tick = 0, calm = 0;

/* ================= фигура ================= */
/* роль цвета: 0 свой цвет вершины, 1 верх, 2 низ, 3 волосы, 4 кожа, 5 рукав, 6 бедро, 7 голень */
class Fig {
  constructor() { this.b = new Buf(); this.P = []; this.V = []; this.st = { part: 0, role: 0, look: 0, piv: [0, 0, 0] }; }
  set(o) { Object.assign(this.st, o); return this; }
  fillTo() { const s = this.st; while (this.P.length < this.b.v * 3) { this.P.push(s.part, s.role, s.look); this.V.push(s.piv[0], s.piv[1], s.piv[2]); } }
  /* тело вращения: кольца [y, rx, rz, x, z], гладкие нормали */
  loft(rings, seg, c = [255, 255, 255], cap = 3) {
    const b = this.b, id = rings.map((q, k) => { const [y, rx, rz, x = 0, z = 0] = q, p = rings[Math.max(k - 1, 0)], n = rings[Math.min(k + 1, rings.length - 1)], dy = n[0] - p[0] || 1e-3, dr = (n[1] - p[1] + n[2] - p[2]) / 2, L = Math.hypot(dy, dr) || 1; return Array.from({ length: seg }, (_, i) => { const a = i / seg * TAU + TAU / seg / 2, s = Math.sin(a), o = Math.cos(a); return b.vert(x + s * rx, y, z + o * rz, s * Math.abs(dy) / L, -dr / L * Math.sign(dy), o * Math.abs(dy) / L, c); }); });
    const up = rings[rings.length - 1][0] > rings[0][0];
    for (let k = 0; k < id.length - 1; k++) for (let i = 0; i < seg; i++) { const j = (i + 1) % seg, [A, B, D, E] = [id[k][i], id[k][j], id[k + 1][j], id[k + 1][i]]; up ? b.i.push(A, B, D, A, D, E) : b.i.push(A, D, B, A, E, D); }
    const lid = (q, dir) => { const v = Array.from({ length: seg }, (_, i) => { const a = i / seg * TAU + TAU / seg / 2; return b.vert((q[3] || 0) + Math.sin(a) * q[1], q[0], (q[4] || 0) + Math.cos(a) * q[2], 0, dir, 0, c); }); for (let i = 1; i < seg - 1; i++) dir > 0 ? b.i.push(v[0], v[i], v[i + 1]) : b.i.push(v[0], v[i + 1], v[i]); };
    if (cap & 1) lid(rings[0], up ? -1 : 1); if (cap & 2) lid(rings[rings.length - 1], up ? 1 : -1); this.fillTo(); return this;
  }
  ball(x, y, z, rx, ry, rz, seg, n, c, y0 = -1, y1 = 1) { const r = []; for (let k = 0; k <= n; k++) { const h = lerp(y0, y1, k / n), w = Math.sqrt(Math.max(0, 1 - h * h)) || .02; r.push([y + h * ry, rx * w, rz * w, x, z]); } return this.loft(r, seg, c); }
  box(...a) { this.b.box(...a); this.fillTo(); return this; }
  beam(...a) { this.b.beam(...a); this.fillTo(); return this; }
  geo() { const g = this.b.geo(); g.deleteAttribute('uv'); g.setAttribute('aPart', new T3.BufferAttribute(new Float32Array(this.P), 3)); g.setAttribute('aPiv', new T3.BufferAttribute(new Float32Array(this.V), 3)); return g; }
}
/* издали хватает 200 треугольников: те же части тела, юбка и причёски, без лица и обуви */
function simple() {
  const f = new Fig(), W = [255, 255, 255], hip = .9, knee = .48, sh = 1.41, elb = 1.15;
  for (const s of [1, -1]) { const x = .092 * s, n = s > 0 ? 0 : 2, ax = .225 * s, m = n; f.set({ part: 1 + n, role: 6, look: 0, piv: [hip, knee, 0] }).loft([[.47, .06, .062, x], [.93, .09, .1, x]], 4, W, 0); f.set({ part: 2 + n, role: 7 }).loft([[.02, .05, .07, x, .01], [.49, .06, .062, x]], 4, W, 0); f.set({ part: 5 + m, role: 1, piv: [sh, elb, 0] }).loft([[elb, .042, .045, ax * 1.05], [1.44, .055, .06, ax * .93]], 4, W); f.set({ part: 6 + m, role: 5 }).loft([[.84, .034, .04, ax * 1.1, .01], [elb, .042, .043, ax * 1.05]], 4, W); }
  f.set({ part: 0, role: 2, piv: [0, 0, 0] }).loft([[.84, .14, .1], [1.02, .16, .112]], 6, W); f.set({ role: 1 }).loft([[1.0, .162, .115], [1.37, .198, .114], [1.47, .09, .08]], 6, W); f.set({ look: 11, role: 2 }).loft([[.52, .215, .19], [1.0, .16, .112]], 6, W); f.set({ look: 12, role: 1 }).loft([[.58, .2, .165], [1.02, .17, .12]], 6, W);
  f.set({ look: 0, role: 4, part: 9, piv: [1.49, 0, 0] }).loft([[1.45, .05, .05], [1.55, .075, .09], [1.66, .083, .1], [1.77, .04, .05]], 6, W); for (const l of [1, 2, 4]) f.set({ role: 3, look: l }).loft([[l === 2 ? 1.44 : 1.6, .09, .06, 0, -.05], [1.7, .096, .1, 0, -.02], [1.79, .05, .06, 0, -.012]], 6, W); f.set({ look: 3, role: 1 }).loft([[1.69, .1, .12, 0, .01], [1.79, .06, .07]], 6, W); return f.geo();
}
function person() {
  const f = new Fig(), W = [255, 255, 255], hip = .9, knee = .48, sh = 1.41, elb = 1.15;
  for (const s of [1, -1]) {
    const x = .092 * s, n = s > 0 ? 0 : 2, piv = [hip, knee, 0];   // нога
    f.set({ part: 1 + n, role: 6, look: 0, piv }).loft([[.45, .058, .062, x], [.7, .074, .08, x], [.93, .09, .1, x]], 6, W);
    f.set({ part: 2 + n, role: 7 }).loft([[.07, .042, .045, x, -.01], [.3, .058, .064, x, -.012], [.49, .058, .062, x]], 6, W);
    f.set({ role: 0 }).loft([[0, .05, .125, x, .045], [.05, .05, .12, x, .042], [.1, .042, .06, x, -.005]], 6, rgb('#2b2826'));
    const ax = .218 * s, pa = [sh, elb, 0], m = s > 0 ? 0 : 2;   // рука: размах против своей ноги
    f.set({ part: 5 + m, role: 1, piv: pa }).loft([[elb - .02, .04, .043, ax * 1.06], [1.3, .048, .052, ax * 1.02], [1.42, .052, .058, ax * .95], [1.46, .03, .035, ax * .88]], 6, W);
    f.set({ part: 6 + m, role: 5 }).loft([[.93, .031, .034, ax * 1.1, .01], [elb, .041, .043, ax * 1.06]], 6, W);
    f.set({ role: 4 }).ball(ax * 1.1, .885, .016, .03, .058, .04, 6, 3, W);
  }
  f.set({ part: 0, role: 2, piv: [0, 0, 0] }).loft([[.84, .135, .1], [.93, .165, .115], [1.03, .152, .105]], 8, W);
  f.set({ role: 1 }).loft([[.98, .166, .117], [1.08, .152, .106], [1.24, .178, .118], [1.37, .198, .114], [1.44, .168, .095], [1.485, .075, .07]], 8, W);
  f.set({ look: 11, role: 2 }).loft([[.52, .215, .19], [.75, .19, .16], [1.0, .16, .112]], 8, W);          // юбка
  f.set({ look: 12, role: 1 }).loft([[.58, .2, .165], [.8, .19, .145], [1.02, .17, .12]], 8, W);           // пальто
  f.set({ look: 0, role: 4, part: 9, piv: [1.49, 0, 0] }).loft([[1.45, .05, .052], [1.56, .046, .05]], 6, W, 0);   // шея, голова, лицо
  f.ball(0, 1.655, .008, .083, .122, .1, 8, 6, W); f.box(0, 1.645, .108, .022, .04, .026, W);
  f.set({ role: 0 }); for (const s of [1, -1]) f.box(.033 * s, 1.673, .097, .02, .02, .014, rgb('#26201d')); f.box(0, 1.594, .092, .042, .009, .012, rgb('#9a4f49'));
  const hair = z => f.ball(0, 1.668, z, .092, .124, .106, 8, 4, W, .08, 1).loft([[1.585, .07, .05, 0, -.052], [1.69, .09, .07, 0, -.036]], 8, W);
  f.set({ role: 3, look: 1 }); hair(-.012);
  f.set({ look: 2 }); hair(-.012); f.loft([[1.42, .078, .035, 0, -.088], [1.55, .096, .055, 0, -.07], [1.7, .092, .075, 0, -.035]], 8, W);
  f.set({ look: 3, role: 1 }).ball(0, 1.69, -.002, .098, .105, .112, 8, 3, W, .05, 1).box(0, 1.7, .135, .15, .014, .1, W);   // кепка
  f.set({ look: 4, role: 3 }); hair(-.012); f.ball(0, 1.76, -.095, .045, .045, .045, 6, 4, W);
  return f.geo();
}
const A = {
  pack() { const f = new Fig(), W = [255, 255, 255]; f.set({ role: 1 }).loft([[1.02, .12, .06, 0, -.17], [1.1, .14, .085, 0, -.18], [1.32, .135, .08, 0, -.175], [1.42, .09, .05, 0, -.16]], 8, W); f.set({ role: 0 }); for (const s of [1, -1]) f.beam([.11 * s, 1.44, -.12], [.11 * s, 1.44, .1], .03, rgb('#33363b')).beam([.11 * s, 1.44, .1], [.12 * s, 1.12, .125], .03, rgb('#33363b')); return f.geo(); },
  bag() { const f = new Fig(), W = [255, 255, 255]; f.set({ role: 1 }).box(.285, .87, 0, .09, .24, .3, W); f.set({ role: 0 }).beam([.275, .98, .1], [.13, 1.46, .03], .022, rgb('#3b3029')).beam([.275, .98, -.1], [.13, 1.46, -.03], .022, rgb('#3b3029')); return f.geo(); },
  shop() { const f = new Fig(), W = [255, 255, 255]; f.set({ role: 1, part: 6, piv: [1.41, 1.15, 0] }).box(.25, .62, .02, .13, .3, .28, W); f.set({ role: 0 }).beam([.25, .77, .09], [.24, .88, .02], .014, [225, 222, 215]).beam([.25, .77, -.05], [.24, .88, .02], .014, [225, 222, 215]); return f.geo(); },
  umb() { const f = new Fig(), W = [255, 255, 255], k = [-.25, 0, .24]; f.set({ role: 0 }).beam([k[0], 1.1, k[2]], [k[0], 2.12, k[2] - .06], .02, rgb('#3a3d42')); f.set({ role: 1 }).loft([[1.86, .56, .56, k[0] + .1, k[2] - .1], [2.0, .4, .4, k[0] + .1, k[2] - .1], [2.12, .04, .04, k[0] + .1, k[2] - .1]], 8, W, 2).loft([[2.105, .04, .04, k[0] + .1, k[2] - .1], [1.99, .39, .39, k[0] + .1, k[2] - .1], [1.85, .55, .55, k[0] + .1, k[2] - .1]], 8, W, 0); return f.geo(); },
  pram() {
    const f = new Fig(), W = [255, 255, 255], d = rgb('#2c3034'), m = rgb('#9aa1a7'); f.set({ role: 0 }); for (const s of [1, -1]) { f.beam([.2 * s, 1.0, .34], [.2 * s, .2, 1.12], .025, m).beam([.2 * s, .72, .62], [.2 * s, .16, .5], .025, m); for (const [z, r] of [[.5, .15], [1.12, .11]]) wheel(f, .24 * s, r, z, r, d); }
    f.beam([-.21, 1.0, .34], [.21, 1.0, .34], .035, d); f.set({ role: 1 }).loft([[.42, .13, .24, 0, .86], [.5, .18, .33, 0, .86], [.68, .2, .36, 0, .86]], 8, W, 1); f.set({ role: 0 }).loft([[.66, .18, .33, 0, .86], [.69, .17, .32, 0, .86]], 8, rgb('#f0e6d4'), 2);
    f.set({ role: 1 }).loft([[.66, .2, .2, 0, .72], [.8, .2, .19, 0, .7], [.93, .14, .13, 0, .7], [.98, .03, .03, 0, .7]], 8, W, 2); return f.geo();
  },
  dog() {
    const f = new Fig(), W = [255, 255, 255], y = .34, X = -.42, Z = .75; f.set({ role: 1 }); const b = f.b;   // собака справа и чуть впереди хозяина
    for (const [z, r] of [[-.2, .085], [0, .1], [.18, .11]]) f.ball(X, y + .08, Z + z, r * .9, r, .15, 7, 4, W); f.beam([X, y + .14, Z + .24], [X, y + .28, Z + .33], .1, W); f.ball(X, y + .32, Z + .38, .062, .066, .085, 7, 4, W); f.beam([X, y + .3, Z + .43], [X, y + .285, Z + .52], .055, W); f.beam([X, y + .14, Z - .32], [X, y + .3, Z - .44], .03, W);
    for (const s of [1, -1]) f.beam([X + .045 * s, y + .37, Z + .36], [X + .06 * s, y + .43, Z + .34], .04, W); f.set({ role: 0 }).box(X, y + .295, Z + .53, .03, .028, .024, rgb('#1d1a19')); for (const s of [1, -1]) f.box(X + .03 * s, y + .345, Z + .452, .014, .016, .014, rgb('#1d1a19'));
    for (const [x, z, p] of [[.055, .19, 1], [-.055, .19, 3], [.055, -.2, 3], [-.055, -.2, 1]]) f.set({ role: 1, part: p, piv: [y + .04, 0, Z + z] }).beam([X + x, y + .06, Z + z], [X + x, 0, Z + z], .046, W);
    f.set({ role: 0, part: 0, piv: [0, 0, 0] }).beam([X, y + .24, Z + .27], [-.27, .98, .26], .012, rgb('#a33a2c')); return f.geo();
  }
};
function wheel(f, x, y, z, r, c) { const b = f.b, n = 10; for (const s of [1, -1]) { const v = [b.vert(x + .015 * s, y, z, s, 0, 0, [190, 195, 200])]; for (let i = 0; i < n; i++) v.push(b.vert(x + .015 * s, y + Math.sin(i / n * TAU) * r, z + Math.cos(i / n * TAU) * r, s, 0, 0, c)); for (let i = 0; i < n; i++) b.i.push(v[0], v[1 + i], v[1 + (i + 1) % n]); } f.fillTo(); }

/* Ноги, руки и цвета считает видеокарта: вершина знает свою часть тела, человек — фазу шага */
const HEAD = `attribute vec3 aPart; attribute vec3 aPiv; attribute vec4 iAnim; attribute vec4 iTop; attribute vec4 iLow; attribute vec4 iSkin; attribute vec4 iHair;
vec3 pRot(vec3 p, float y, float z, float a) { float s = sin(a), c = cos(a); p.y -= y; p.z -= z; return vec3(p.x, p.y * c - p.z * s + y, p.y * s + p.z * c + z); }
float pose() { return floor(iTop.a * 255. / 10. + .5); }
vec3 bend(vec3 p, float w) {   // w = 1 для точки, 0 для нормали
  float k = aPart.x, a = 0., b = 0., q = pose(), am = iAnim.y; vec2 pv = aPiv.xy * w; float pz = aPiv.z * w;
  if (k > .5 && k < 4.5) { float f = iAnim.x + (k > 2.5 ? 3.14159 : 0.); a = -sin(f) * .43 * am; if (mod(k, 2.) < .5) b = max(0., sin(f + 2.15)) * .85 * am + .04; }
  else if (k > 4.5 && k < 8.5) { bool r = k > 6.5; float f = iAnim.x + (r ? 0. : 3.14159); a = -sin(f) * .36 * am; if (mod(k, 2.) < .5) b = -.22 - .2 * am;
    if (q > .5 && q < 1.5) { a = -.52; if (mod(k, 2.) < .5) b = -.62; }
    if (r && q > 1.5 && q < 2.5) { a = -.12; if (mod(k, 2.) < .5) b = -1.75; }
    if (r && q > 2.5 && q < 3.5) { a = -.42; if (mod(k, 2.) < .5) b = -1.55; }
    if (r && q > 3.5 && q < 4.5) { a = -.25; if (mod(k, 2.) < .5) b = -.2; } }
  if (k > 8.5) { p = (p - vec3(0., pv.x, 0.)) * (w > .5 ? 1. + iSkin.a : 1.) + vec3(0., pv.x, 0.); if (q > 2.5 && q < 3.5) p = pRot(p, pv.x, 0., .38); return p; }
  if (b != 0.) p = pRot(p, pv.y, pz, b); if (a != 0.) p = pRot(p, pv.x, pz, a); return p;
}`;
const MOVE = 'transformed = bend(transformed, 1.); transformed.y += (abs(cos(iAnim.x)) - 1.) * .045 * iAnim.y; { float l = aPart.z; if (l > .5 && l < 10.5 && abs(l - iAnim.z) > .5 || l > 10.5 && abs(l - iAnim.w) > .5) transformed = vec3(0.); }';
function material() {
  const m = new T3.MeshLambertMaterial({ vertexColors: true, side: T3.DoubleSide });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + HEAD).replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal = bend(objectNormal, 0.);').replace('#include <begin_vertex>', '#include <begin_vertex>\n' + MOVE)
      .replace('#include <color_vertex>', `#include <color_vertex>
      { float r = aPart.y, leg = floor(iLow.a * 255. / 10. + .5), arm = floor(iHair.a * 255. / 10. + .5); vec3 k = color.rgb; if (r > .5) k = iTop.rgb; if (r > 1.5) k = iLow.rgb; if (r > 2.5) k = iHair.rgb; if (r > 3.5) k = iSkin.rgb; if (r > 4.5) k = arm > .5 ? iSkin.rgb : iTop.rgb * .96; if (r > 5.5) k = leg > .5 && leg < 1.5 ? iSkin.rgb : iLow.rgb; if (r > 6.5) k = leg > .5 ? iSkin.rgb : iLow.rgb * .97; vColor = vec4(k, 1.); }`);
    s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a = 1.;');
  };
  return m;
}
function depth() { const m = new T3.MeshDepthMaterial({ depthPacking: T3.RGBADepthPacking }); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + HEAD).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + MOVE); }; return m; }
/* Набор одинаковых фигур с местами: человек или вещь занимает место и держит его, пока он рядом */
class Crowd {
  constructor(geo, n, mat, dep) {
    const at = (k, T, s, norm) => { const a = new T3.InstancedBufferAttribute(new T(n * 4), 4, norm); if (s) a.setUsage(T3.DynamicDrawUsage); geo.setAttribute(k, a); return a; };
    this.anim = at('iAnim', Float32Array, 1, false); this.top = at('iTop', Uint8Array, 0, true); this.low = at('iLow', Uint8Array, 0, true); this.skin = at('iSkin', Float32Array, 0, false); this.hair = at('iHair', Uint8Array, 0, true);
    const m = this.m = new T3.InstancedMesh(geo, mat, n); m.instanceMatrix.setUsage(T3.DynamicDrawUsage); m.customDepthMaterial = dep; m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; m.count = 0; this.free = []; for (let i = n - 1; i >= 0; i--) this.free.push(i); this.n = n; this.dirty = false; scene.add(m);
  }
  take() { const i = this.free.pop(); if (i === undefined) return -1; this.dirty = true; if (i >= this.m.count) this.m.count = i + 1; return i; }
  drop(i) { this.m.instanceMatrix.array.fill(0, i * 16, i * 16 + 16); this.free.push(i); this.free.sort((a, b) => b - a); }
  look(i, top, low, skin, hair, a = [0, 0, 0, 0]) { const w = (A, c, k) => { for (let j = 0; j < 3; j++) A.array[i * 4 + j] = c[j]; A.array[i * 4 + 3] = k; }; w(this.top, top, a[0] * 10); w(this.low, low, a[1] * 10); w(this.skin, skin.map(v => v / 255), a[2]); w(this.hair, hair, a[3] * 10); this.dirty = true; }
  put(i, x, y, z, s, c, w, h, ph, am, hs, of) { const M = this.m.instanceMatrix.array, o = i * 16; M[o] = c * w; M[o + 2] = -s * w; M[o + 5] = h; M[o + 8] = s * w; M[o + 10] = c * w; M[o + 12] = x; M[o + 13] = y; M[o + 14] = z; M[o + 15] = 1; const B = this.anim.array, q = i * 4; B[q] = ph; B[q + 1] = am; B[q + 2] = hs; B[q + 3] = of; }
  send() { this.m.instanceMatrix.needsUpdate = true; this.anim.needsUpdate = true; if (this.dirty) { this.top.needsUpdate = this.low.needsUpdate = this.skin.needsUpdate = this.hair.needsUpdate = true; this.dirty = false; } this.m.visible = this.free.length < this.n; }
}

/* ================= тротуары ================= */
const walkable = w => { const c = MAP.wayCls[w]; return (c >= 2 && c <= 5 || c === 7) && !(MAP.wayF[w] & 4); };
/* крыша дома под точкой или null, без выделения памяти */
function house(x, z) {
  const L = MAP.bGrid.get(Math.floor(x / 40) * 10007 + Math.floor(z / 40)); if (!L) return -1; const B = MAP.bXZ, X = x * 4, Z = z * 4;
  for (const b of L) { const s = MAP.bStart[b], e = MAP.bStart[b + 1]; let r = false; for (let i = s, j = e - 1; i < e; j = i++) { const zi = B[2 * i + 1], zj = B[2 * j + 1]; if ((zi > Z) !== (zj > Z) && X < (B[2 * j] - B[2 * i]) * (Z - zi) / (zj - zi) + B[2 * i]) r = !r; } if (r) return b; }
  return -1;
}
/* 0 — можно, 1 — нельзя, 2 — въезд во двор: перейти можно, стоять нельзя */
function check(x, z, y, own, pad = .4, wall = .45) {
  if (!MAP.inside(x, z)) return 1; const g = MAP.ground(x, z), high = y - g > 3;
  for (const [a, b] of [[0, 0], [wall, 0], [-wall, 0], [0, wall], [0, -wall]]) { const h = house(x + a, z + b); if (h >= 0 && (!high || g + MAP.bH[h] / 4 > y - .5)) return 1; }
  let res = 0; const L = MAP.grid.get(Math.floor(x / 40) * 10007 + Math.floor(z / 40)); if (L) for (const s of L) { const w = MAP.segW[s], c = MAP.wayCls[w]; if (w === own || c === 7) continue; const a = MAP.segA[s], ax = MAP.X[a], az = MAP.Z[a], bx = MAP.X[a + 1] - ax, bz = MAP.Z[a + 1] - az, t = clamp(((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz || 1), 0, 1), dx = x - ax - bx * t, dz = z - az - bz * t, r = (c === 10 ? 1.7 : MAP.wayW[w] / 20) + (c === 6 ? 0 : pad) + (c === 5 && CITY.parkAt && bx * dz - bz * dx > 0 && t * Math.hypot(bx, bz) > 4 && (1 - t) * Math.hypot(bx, bz) > 4 && CITY.parkAt(w, a) ? 2.05 : 0); if (dx * dx + dz * dz > r * r) continue; const up = (MAP.ptF[a] | MAP.ptF[a + 1]) & 1, yy = up ? lerp(MAP.Y[a], MAP.Y[a + 1], t) : g; if (Math.abs(yy - y) > 2.5) continue; if (c === 6) res = 2; else return 1; }
  if (!high && MAP.landAt(x, z) === 'water') return 1; return res;
}
/* на своей улице тоже: крутой изгиб может завести тротуар на асфальт */
function ownRoad(x, z, w, lim) { const L = MAP.grid.get(Math.floor(x / 40) * 10007 + Math.floor(z / 40)); if (L) for (const s of L) if (MAP.segW[s] === w) { const a = MAP.segA[s], ax = MAP.X[a], az = MAP.Z[a], bx = MAP.X[a + 1] - ax, bz = MAP.Z[a + 1] - az, t = clamp(((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz || 1), 0, 1), dx = x - ax - bx * t, dz = z - az - bz * t; if (dx * dx + dz * dz < lim * lim) return true; } return false; }
/* Приподнят ли тротуар: то же правило, что в pavement() из city.js. s = 1 справа по ходу дороги, -1 слева */
const kerbs = new Map(), WALK = () => CITY.walk || .24;
function raised(w, a, s, t) {
  const c = MAP.wayCls[w]; if (c < 2 || c > 5 || MAP.wayF[w] & 4 || s < 0 && MAP.wayF[w] & 16) return false; const X = MAP.X, Z = MAP.Z, len = Math.hypot(X[a + 1] - X[a], Z[a + 1] - Z[a]) || .1, n = Math.max(1, Math.round(len / 2.5)), key = a * 2 + (s > 0 ? 1 : 0); let L = kerbs.get(key); if (!L) kerbs.set(key, L = new Uint8Array(n)); const k = clamp(Math.floor(t * n), 0, n - 1); if (L[k]) return L[k] === 1;
  const hw = MAP.wayW[w] / 20, m0 = miter(w, a), m1 = miter(w, a + 1), T = (k + .5) / n, up = (MAP.ptF[a] | MAP.ptF[a + 1]) & 1, cont = typeof CONTW !== 'undefined' && CONTW, cw = cont && a === MAP.start[w] ? CONTW[a] : -1, cv = cont && a + 1 === MAP.start[w + 1] - 1 ? CONTW[a + 1] : -1, bay = s > 0 && c === 5 && CITY.parkAt && T * len > 5 && T * len < len - 5 && CITY.parkAt(w, a) ? 2.05 : 0;
  const ok = (typeof layerOf === 'function' && !layerOf(w, a) ? [.75] : [.2, 1, 1.75]).every(e => { const o = s * (hw + bay + e), x = lerp(X[a], X[a + 1], T) + lerp(m0[0], m1[0], T) * o, z = lerp(Z[a], Z[a + 1], T) + lerp(m0[1], m1[1], T) * o, y = up ? lerp(MAP.Y[a], MAP.Y[a + 1], T) : MAP.ground(x, z); return !MAP.roadsAt(x, z, 1).some(q => q.w !== w && q.w !== cw && q.w !== cv && MAP.wayCls[q.w] !== 7 && q.d < q.half + (MAP.wayCls[q.w] === 10 ? 1 : .05) && Math.abs(q.y - y) < 2); }); L[k] = ok ? 1 : 2; return ok;
}
/* высота покрытия над землёй в любой точке у дороги */
function lift(x, z, y) { for (const q of MAP.roadsAt(x, z, 1.9)) { const c = MAP.wayCls[q.w]; if (c < 2 || c > 5 || q.d < q.half || Math.abs(q.y - y) > 1.5) continue; const a = q.a, s = (z - MAP.Z[a]) * (MAP.X[a + 1] - MAP.X[a]) - (x - MAP.X[a]) * (MAP.Z[a + 1] - MAP.Z[a]) > 0 ? 1 : -1; if (raised(q.w, a, s, q.t)) return WALK(); } return .07; }
/* Есть ли жильё рядом (дом не дальше 40–80 м) или людное место: вдоль загородного шоссе пешком не ходят */
const town = (x, z) => { const I = Math.floor(x / 40), J = Math.floor(z / 40); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) if ((MAP.bGrid.get((I + i) * 10007 + J + j) || []).length) return true; return busy(x, z) > .45; };
/* разделительная полоса: за этим краем односторонней дороги идёт встречная или вторая проезжая часть того же шоссе */
function median(w, a, s, x, z, y) { if (!(MAP.wayF[w] & 1) || MAP.wayF[w] & 16) return false; const dx = MAP.X[a + 1] - MAP.X[a], dz = MAP.Z[a + 1] - MAP.Z[a], l = Math.hypot(dx, dz) || 1, nx = -dz / l * s, nz = dx / l * s; for (const o of [2, 5, 8, 11]) for (const q of MAP.roadsAt(x + nx * o, z + nz * o, .5)) { const c = MAP.wayCls[q.w]; if (q.w === w || c > 4 || !(MAP.wayF[q.w] & 1) || MAP.wayF[q.w] & 16 || Math.abs(q.y - y) > 2.5) continue; const ex = MAP.X[q.a + 1] - MAP.X[q.a], ez = MAP.Z[q.a + 1] - MAP.Z[q.a]; if (Math.abs(ex * dx + ez * dz) / l / (Math.hypot(ex, ez) || 1) > .9) return true; } return false; }
const built = new Set(), queue = [], pieces = [], ends = new Map(), pts = new Map(), ekey = (x, z) => Math.floor(x / 9) * 7919 + Math.floor(z / 9);
let job = null, near = [], sum = 0;
function* build(w) {
  const c = MAP.wayCls[w], hw = MAP.wayW[w] / 20, s = MAP.start[w], e = MAP.start[w + 1] - 1, ped = c === 7, lanes = ped ? (hw > 3 ? [-hw * .7, -hw * .25, hw * .25, hw * .7] : [-hw * .45, hw * .45]) : c === 5 ? [-hw - OFF] : [-hw - OFF, hw + OFF]; let n = 0;
  for (const o of lanes) {
    if (!ped && o < 0 && MAP.wayF[w] & 16) continue;
    const x = [], y = [], z = [], ok = [], bare = [], br = MAP.wayF[w] & 2;
    for (let a = s; a < e; a++) { const m0 = miter(w, a), m1 = miter(w, a + 1), up = (MAP.ptF[a] | MAP.ptF[a + 1]) & 1, L = Math.hypot(MAP.X[a + 1] - MAP.X[a], MAP.Z[a + 1] - MAP.Z[a]), k = Math.max(1, Math.round(L / STEP));
      for (let i = a === s ? 0 : 1; i <= k; i++) { const t = i / k, X = lerp(MAP.X[a], MAP.X[a + 1], t) + lerp(m0[0], m1[0], t) * o, Z = lerp(MAP.Z[a], MAP.Z[a + 1], t) + lerp(m0[1], m1[1], t) * o, Y = up ? lerp(MAP.Y[a], MAP.Y[a + 1], t) : MAP.ground(X, Z); let q = up && Y < MAP.ground(X, Z) - .12 ? 1 : check(X, Z, Y, w); if (!q && !ped && ownRoad(X, Z, w, hw + .35)) q = 1; const kerb = !ped && raised(w, a, Math.sign(o), t); if (!q && !ped && (!(br || town(X, Z)) || c < 5 && median(w, a, Math.sign(o), X, Z, Y))) q = 1; bare.push(!ped && !kerb); x.push(X); y.push(Y + (ped ? .12 : kerb ? WALK() : .07)); z.push(Z); ok.push(q); if (++n % 24 === 0) yield; } }
    // тротуара нет: до 9 м (въезд, угол) пройти можно, дальше человек оказался бы на дороге или в траве
    for (let i = 0; i < ok.length;) { if (!bare[i]) { i++; continue; } let j = i; while (j < ok.length && bare[j]) j++; if ((j - i) * STEP > 9) ok.fill(1, i, j); i = j; }
    // вдоль проезда во дворе идти нельзя, поперёк можно
    for (let i = 0; i < ok.length;) { if (ok[i] !== 2) { i++; continue; } let j = i; while (j < ok.length && ok[j] === 2) j++; if ((j - i) * STEP > 11) ok.fill(1, i, j); i = j; }
    for (let i = 0; i < ok.length;) { if (ok[i] === 1) { i++; continue; } let j = i; while (j < ok.length && ok[j] !== 1) j++; if (j - i >= 3) add(x.slice(i, j), y.slice(i, j), z.slice(i, j), w, ped); i = j; }
  }
}
function add(x, y, z, w, ped, sq) {
  // повторные точки убираем: у них нет направления
  const X = [x[0]], Y = [y[0]], Z = [z[0]]; for (let i = 1; i < x.length; i++) if (Math.hypot(x[i] - X[X.length - 1], z[i] - Z[Z.length - 1]) > .25) { X.push(x[i]); Y.push(y[i]); Z.push(z[i]); } const n = X.length; if (n < 3) return;
  const p = { x: Float32Array.from(X), y: Float32Array.from(Y), z: Float32Array.from(Z), n, w, ped, who: [], len: 0, cx: 0, cz: 0, r: 0 }; for (let i = 1; i < n; i++) p.len += Math.hypot(X[i] - X[i - 1], Z[i] - Z[i - 1]); p.cx = X[n >> 1]; p.cz = Z[n >> 1]; for (let i = 0; i < n; i++) p.r = Math.max(p.r, Math.hypot(X[i] - p.cx, Z[i] - p.cz)); p.f = busy(p.cx, p.cz) * (sq ? 5 : ped ? 2.2 : MAP.wayCls[w] < 5 ? 2.2 : .8);
  p.id = pieces.length; p.zl = null; for (let i = 0; i < n; i++) { const k = ekey(X[i], Z[i]), L = pts.get(k); L ? L.push(p, i) : pts.set(k, [p, i]); }
  pieces.push(p); for (const i of [0, n - 1]) { const k = ekey(X[i], Z[i]), L = ends.get(k); L ? L.push(p, i) : ends.set(k, [p, i]); }
}
/* Куда свернуть с конца куска: соседний конец не дальше 8 м, и прямая до него не задевает дорогу и дом */
function exits(p, i) {
  const key = i ? 'e1' : 'e0', old = p[key]; if (old && old.q === pieces.length) return old; const x = p.x[i], z = p.z[i], y = p.y[i], out = []; out.q = pieces.length;
  for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const L = ends.get((Math.floor(x / 9) + a) * 7919 + Math.floor(z / 9) + b); if (L) for (let k = 0; k < L.length; k += 2) { const q = L[k], j = L[k + 1]; if (q === p && j === i) continue; const d = Math.hypot(q.x[j] - x, q.z[j] - z); if (d > 8 || Math.abs(q.y[j] - y) > 1.2 || q === p && d < 1) continue; const n = Math.ceil(d / .5); let ok = true; for (let t = 1; t < n && ok; t++) { const X = lerp(x, q.x[j], t / n), Z = lerp(z, q.z[j], t / n), Y = lerp(y, q.y[j], t / n); if (check(X, Z, Y, -1, .1, .2) === 1) ok = false; } if (ok) out.push([q, j]); } }
  return p[key] = out;
}
/* ================= переходы ================= */
/* Зебры: SIGNS.zebras из signs.js, а пока их нет — те, что рисует city.js у светофоров.
   { x, z, a: курс дороги, len: ширина проезжей части, w: ширина зебры, sig: [x, z] светофора или null } */
let zebras = null, zsrc = null, zat = new Map(), znear = [];
function zebraList() {
  const src = typeof SIGNS !== 'undefined' && SIGNS && SIGNS.zebras && SIGNS.zebras.length ? SIGNS.zebras : 'own'; if (src === zsrc && (src === 'own' || src.length === zebras.length)) return; zsrc = src; let L = src;
  if (src === 'own') { L = []; const G = new Map(), k9 = (x, z) => Math.floor(x / 25) * 7919 + Math.floor(z / 25); for (const A of CITY.sigG.values()) for (const p of A) { const k = k9(...p); G.has(k) ? G.get(k).push(p) : G.set(k, [p]); }
    const X = MAP.X, Z = MAP.Z; for (let w = 0; w < MAP.wayLen.length; w++) { const c = MAP.wayCls[w]; if (c < 2 || c > 5) continue; for (let a = MAP.start[w]; a < MAP.start[w + 1] - 1; a++) { const len = Math.hypot(X[a + 1] - X[a], Z[a + 1] - Z[a]); if (len <= 14 || (MAP.ptF[a] | MAP.ptF[a + 1]) & 1) continue; for (const [i, s] of [[a, 1], [a + 1, -1]]) if (MAP.ptF[i] & 2) { let b = null, bd = 22; for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) for (const p of G.get((Math.floor(X[i] / 25) + u) * 7919 + Math.floor(Z[i] / 25) + v) || []) { const d = Math.hypot(p[0] - X[i], p[1] - Z[i]); if (d < bd) { bd = d; b = p; } } if (!b) continue; const f = (s > 0 ? 7 : len - 7) / len; L.push({ x: lerp(X[a], X[a + 1], f), z: lerp(Z[a], Z[a + 1], f), a: Math.atan2(X[a + 1] - X[a], Z[a + 1] - Z[a]), len: MAP.wayW[w] / 10, w: 3, sig: b }); } } } }
  for (const p of pieces) p.zl = null; for (const q of PEOPLE.list) if (q.cr) q.gone = true;
  zebras = L.map((z, id) => ({ x: z.x, z: z.z, a: z.a, len: z.len, w: z.w || 3, sig: z.sig || null, sa: z.sa ?? z.a, c: z.c, id, rx: -Math.cos(z.a), rz: Math.sin(z.a), fx: Math.sin(z.a), fz: Math.cos(z.a), q: -1, side: [[], []], hop: [null, null], e: [-z.len / 2 - .75, z.len / 2 + .75] }));
  zat = new Map(); for (const z of zebras) { const k = ekey(z.x, z.z), A = zat.get(k); A ? A.push(z) : zat.set(k, [z]); }
}
/* связать зебру с тротуарами по обе стороны */
function join(Z) {
  Z.q = pieces.length; for (const L of Z.side) for (const [p] of L) if (p.zl) p.zl = p.zl.filter(e => e[1] !== Z); const g = MAP.surface(Z.x, Z.z, Z.y ?? MAP.ground(Z.x, Z.z)); Z.y = g.y;
  for (const s of [0, 1]) { const sg = s ? 1 : -1; Z.side[s] = []; Z.hop[s] = null; let o = Z.len / 2 + .75, free = false;   // рядом рельсы или вторая дорога без зебры: идём до свободного места
    for (; o < Z.len / 2 + 16; o += .5) if (check(Z.x + Z.rx * o * sg, Z.z + Z.rz * o * sg, Z.y, -1, .05, .2) !== 1) { free = true; break; } if (!free) continue; o *= sg; Z.e[s] = o; const x = Z.x + Z.rx * o, z = Z.z + Z.rz * o, best = new Map(); if (house(x, z) >= 0) continue;
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const L = pts.get((Math.floor(x / 9) + a) * 7919 + Math.floor(z / 9) + b); if (L) for (let k = 0; k < L.length; k += 2) { const p = L[k], i = L[k + 1], d = Math.hypot(p.x[i] - x, p.z[i] - z); if (d < 7 && Math.abs(p.y[i] - Z.y) < 1.5 && d < (best.get(p) || [9])[0]) best.set(p, [d, i]); } }
    for (const [p, [d, i]] of [...best].sort((a, b) => a[1][0] - b[1][0]).slice(0, 4)) { const n = Math.ceil(d / .5); let ok = true; for (let t = 1; t < n && ok; t++) if (check(lerp(x, p.x[i], t / n), lerp(z, p.z[i], t / n), Z.y, -1, .05, .2) === 1) ok = false; if (ok) Z.side[s].push([p, i]); }
    // островок: дальше только следующая зебра
    if (!Z.side[s].length) { let bd = 7; for (let a = -2; a < 3; a++) for (let b = -2; b < 3; b++) for (const Y of zat.get((Math.floor(x / 9) + a) * 7919 + Math.floor(z / 9) + b) || []) if (Y !== Z && Math.abs(Math.sin(Y.a - Z.a)) < .6) for (const t of [0, 1]) { const g = t ? 1 : -1, X = Y.x + Y.rx * g * (Y.len / 2 + .75), W = Y.z + Y.rz * g * (Y.len / 2 + .75), d = Math.hypot(X - x, W - z); if (d < bd && (Y.x - x) * Z.rx * sg + (Y.z - z) * Z.rz * sg > 0) { bd = d; Z.hop[s] = [Y, t]; } } } }
  Z.len2 = Z.e[1] - Z.e[0]; Z.mx = Z.x + Z.rx * (Z.e[0] + Z.e[1]) / 2; Z.mz = Z.z + Z.rz * (Z.e[0] + Z.e[1]) / 2; Z.ok = [0, 1].every(s => Z.side[s].length || Z.hop[s]) && (Z.side[0].length || Z.side[1].length) && (!Z.sig || Z.len2 < 28); if (Z.ok) for (const s of [0, 1]) for (const [p, i] of Z.side[s]) (p.zl || (p.zl = [])).push([i, Z, s]);
}
/* машинам горит красный всё время T вперёд */
function redFor(Z, T) { if (!Z.sig) return true; if (Z.c) return SIGNS.walk(Z.c, T); const S = TRAFFIC, t0 = S.t; let ok = true; for (let t = 0; ok && t <= T; t = t < T && t + 1.5 > T ? T : t + 1.5) { S.t = t0 + t; ok = S.green(Z.sig[0], Z.sig[1], Z.sa) === 0; if (t === T) break; } S.t = t0; return ok; }
/* подъедет ли кто-нибудь к точке раньше, чем через lim секунд; r — половина ширины */
const AT = [0, 0, 0];
function coming(x, z, lim, r) {
  const one = (X, Z, s, c, v, n) => { if (v < .3) return false; const dx = x - X, dz = z - Z, f = dx * s + dz * c - n; return f > -1 && f < v * lim && Math.abs(dx * c - dz * s) < r + 1.2; };
  for (const c of TRAFFIC.cars) if (Math.abs(c.f[0] - x) < 90 && Math.abs(c.f[2] - z) < 90 && one(c.f[0], c.f[2], Math.sin(c.a), Math.cos(c.a), c.v, 2.4)) return true;
  for (const b of GAME.buses) if (b.v > .3 && Math.abs(b.x - x) < 130 && Math.abs(b.z - z) < 130) for (let q = 0; q <= b.v * lim + 4; q += 3) { at(b.r, b.s + q, AT); if (Math.hypot(AT[0] - x, AT[2] - z) < r + 1.5) return true; }
  const p = GAME.player; return !!p && one(p.x, p.z, Math.sin(p.a), Math.cos(p.a), p.v, 8.5);
}
const body = (x, z, g) => TRAFFIC.hit ? TRAFFIC.hit(x, z, null, g) : null;
function mayGo(q, Z) {
  const T = Z.len2 / Math.max(q.speed, 1.45); if (!redFor(Z, T + 3.5)) return false; if (coming(Z.mx, Z.mz, Z.sig ? 3 : q.cr.w > 14 ? 4 : Math.min(T + 1, 7), Z.len2 / 2 - .7)) return false;
  for (let o = Z.e[0] + .7; o <= Z.e[1] - .7; o += 1) if (body(Z.x + Z.rx * o + Z.fx * q.cr.off, Z.z + Z.rz * o + Z.fz * q.cr.off, .5)) return false; return true;
}
function legTo(q, x, y, z) { const c = q.cr; c.x0 = q.bx; c.y0 = q.y; c.z0 = q.bz; c.x1 = x; c.y1 = y; c.z1 = z; c.L = Math.max(.05, Math.hypot(x - c.x0, z - c.z0)); c.t = 0; q.tx = (x - c.x0) / c.L; q.tz = (z - c.z0) / c.L; }
function startCross(q, Z, s) { const off = rnd(.5, -.5) * Math.max(.2, Z.w - .9), o = Z.e[s] + (s ? 1 : -1) * rnd(.2), x = Z.x + Z.rx * o + Z.fx * off, z = Z.z + Z.rz * o + Z.fz * off; if (check(x, z, Z.y, -1, .05, .2) === 1) return false; q.cr = { Z, s, off, ph: 0, w: 0, n: 0 }; legTo(q, x, Z.y + lift(x, z, Z.y), z); return true; }
/* шаг человека на переходе: 0 к бордюру, 1 ждёт, 2 идёт через дорогу, 3 к тротуару */
function cross(q, dt) {
  const c = q.cr, Z = c.Z; q.go = 0;
  if (c.ph === 1) { c.w += dt; q.tx = -Z.rx * (c.s ? 1 : -1); q.tz = -Z.rz * (c.s ? 1 : -1); if ((c.n -= dt) < 0) { c.n = rnd(.45, .25); if (mayGo(q, Z)) { const o = Z.e[1 - c.s], x = Z.x + Z.rx * o + Z.fx * c.off, z = Z.z + Z.rz * o + Z.fz * c.off; if (check(x, z, Z.y, -1, .05, .2) === 1) c.w = 99; else { legTo(q, x, Z.y + lift(x, z, Z.y), z); c.ph = 2; c.ys = []; for (let i = 0; i < 7; i++) c.ys.push(MAP.surface(lerp(c.x0, x, i / 6), lerp(c.z0, z, i / 6), Z.y).y + .13); PEOPLE.stats.cross++; } } } if (c.ph === 1 && c.w > 50 && !Z.side[c.s].length) { c.w = 20; return; } if (c.ph === 1 && c.w > 50) { const e = pick(Z.side[c.s]); if (!e) { q.gone = true; return; } c.to = e; legTo(q, e[0].x[e[1]], e[0].y[e[1]], e[0].z[e[1]]); c.ph = 3; } return; }
  let v = q.speed; if (c.ph === 2) {
    const e = Math.min(c.t, c.L - c.t); v = Math.max(v, 1.45); const inRoad = e > .7;
    if (inRoad && Z.sig && !redFor(Z, 0)) { if (!c.late) { c.late = true; PEOPLE.stats.red++; } v = 2.3; }
    const free = d => !body(q.bx + q.tx * d, q.bz + q.tz * d, .3); if (body(q.bx, q.bz, .05)) { if (!c.in) { c.in = true; PEOPLE.stats.inside++; } v = free(1.4) ? 2.6 : -2; } else { c.in = false; if (!free(.55) || !free(1.05)) v = 0; else { if ((q.id + frame) % 4 === 0) c.dang = inRoad && coming(q.bx + q.tx * 1.7, q.bz + q.tz * 1.7, 1, .1) && !coming(q.bx, q.bz, 1.2, .1); if (c.dang) v = 0; } if (!v) PEOPLE.stats.held += dt; }
  } else if (body(q.bx + q.tx * .7, q.bz + q.tz * .7, .2)) v = 0;
  c.t = clamp(c.t + v * dt, 0, c.L); q.go = Math.abs(v) * dt; const t = c.t / c.L; q.bx = lerp(c.x0, c.x1, t); q.bz = lerp(c.z0, c.z1, t);
  if (c.ph === 2) { const e = Math.min(c.t, c.L - c.t), u = t * 6, i = Math.min(5, u | 0), y = lerp(c.ys[i], c.ys[i + 1], u - i); q.y = lerp(t < .5 ? c.y0 : c.y1, y, clamp((e - .45) / .4, 0, 1)); } else q.y = Math.max(lerp(c.y0, c.y1, t), MAP.ground(q.bx, q.bz) + .07);
  if (c.t < c.L) return;
  if (c.ph === 0) { c.ph = 1; c.n = rnd(.6); } else if (c.ph === 2) { const h = Z.hop[1 - c.s]; if (h && !Z.side[1 - c.s].length) { if (h[0].q < 0) join(h[0]); if (h[0].ok && startCross(q, h[0], h[1])) { q.skip = Z; return; } c.s = 1 - c.s; c.ph = 1; c.w = 0; c.n = 1; return; } const e = pick(Z.side[1 - c.s]); if (!e) { q.gone = true; return; } c.to = e; c.s = 1 - c.s; legTo(q, e[0].x[e[1]], e[0].y[e[1]], e[0].z[e[1]]); c.ph = 3; }
  else { const [p, i] = c.to; leave(q); q.p = p; p.who.push(q); q.dir = i > p.n - 2 ? -1 : i < 1 ? 1 : Math.random() < .5 ? 1 : -1; q.k = q.dir > 0 ? Math.min(i, p.n - 2) : Math.max(i - 1, 0); q.t = 0; q.skip = Z; q.cr = null; head(q); }
}
/* мимо зебры: перейти или идти дальше */
function nearZebra(q, end) { const L = q.p.zl; if (!L) return false; let any = false; for (const [i, Z, s] of L) if (Math.abs(i - (q.dir > 0 ? q.k : q.k + 1)) <= (end ? 5 : 0)) { any = true; if (Z === q.skip && !end) continue; if (Math.random() < (end ? .9 : Z.len2 > 24 ? .2 : .38) && startCross(q, Z, s)) return true; } if (!any) q.skip = null; return false; }

/* площади: дорожки, проверенные лучом на скамейки, столики и киоски (собраны скриптом проверка/люди-площади.mjs) */
const SQUARES = [[163.8,63.7,130.4,81.1],[166.3,64.8,178.8,70.4],[126,126.5,131.6,112.9],[75,85.6,12.2,133.8],[38.6,65.1,12.3,104.9],[123.9,94.7,78.6,58.2],[-0.5,83.6,60.6,112.7],[123.5,94.4,113.4,107.7],[121.5,89.7,69.7,102.2],[-1.3,85.6,54.8,131],[24.3,66.5,72.1,130.9],[78,60.7,119.3,83.3],[49.7,129.9,105.9,65.9],[79.2,101.4,118.4,101.4],[10.4,105.1,38.6,72.3],[87.7,128,47.1,111.9],[177.4,42.9,173.9,69.9],[131.8,83,183.8,59.3],[117.8,106.7,95.4,59.6],[112.6,122.9,134.5,119.3],[280.4,1234.7,272.6,1265],[312.3,1196.7,334.3,1199.2],[305.1,1235.1,292,1229.6],[262.9,1306.9,259,1292.2],[270.8,1286.4,241.2,1340],[322.8,1198.9,309.7,1202.8],[241.4,1339.8,264.4,1302.1],[315.8,1182.6,309.8,1224.9],[-225.6,42.6,-221.9,57.9],[-232.3,60,-220.3,53.5],[-49.2,694.7,-77.7,688.4],[-101.4,712.9,-54.9,684.1],[-80.2,700.9,-75,687.7],[-68.4,706.8,-49.2,689.7],[-122.6,676.2,-93.2,672.4],[-71.4,674.7,-51.8,698.3],[-76.1,675.6,-55.9,700.7],[-75.6,697.9,-73.7,675.3],[-80.2,690.4,-87.3,703.9],[853.1,-617.7,840.6,-601.2],[846.6,-604.2,838.4,-614.5],[851.3,-607.4,837.5,-601],[851.3,-625.1,864.4,-611.1],[864.7,-621.4,849,-622.6],[833.6,-614.1,840,-600.9],[3271.9,-2761.3,3258.7,-2767.6],[3253.8,-2775.7,3238.1,-2785.9],[3284.4,-2746.1,3226.6,-2798.7],[3271.6,-2756,3293.2,-2739.5],[337.9,411.8,327.5,398.7],[328.5,397.7,320.4,422.2],[332.1,399.8,327.7,429.7],[340.8,412.2,328.1,405.8],[335.1,412.8,273.9,410.9],[332.7,444.4,332.9,402.2],[944.9,-806.5,940,-769.1],[947,-792.8,936.6,-814.1],[975.2,-814,951.3,-817.5],[1004.6,-813.1,1004.9,-827.8],[965.3,-811,948.7,-831.9],[942.3,-726,937.6,-697.2],[979.5,-841.1,988.9,-818.8],[991.2,-806.7,990.1,-788.1],[926.3,-677.1,928.2,-690.2],[993.5,-810.3,1006.4,-816.2],[942.6,-853.4,961.8,-810.9],[957.1,-731.1,952.5,-753.4],[777.5,-717.9,781.9,-732.4],[951.3,-815.1,985.9,-816.3],[852.2,-812.7,854.5,-799.7],[851.6,-812.7,863.5,-722.8],[1574.7,-1267.1,1564.4,-1276.9],[1614.4,-1219.9,1645.4,-1223.4],[1579.9,-1385.6,1557.4,-1393.2],[1652.1,-1263.1,1637.6,-1272.3],[1631.8,-1253.5,1614.5,-1257.2],[1611.7,-1261,1643.3,-1245.6],[1526.7,-1275.8,1524.5,-1292.4],[1552.9,-1226.5,1565.1,-1221.5],[1502.2,-1372,1504.2,-1394.6],[1591.4,-1366.1,1582.7,-1379.8],[1637.3,-1271.2,1670.8,-1260.2],[1648.3,-1393.2,1608.3,-1389.3],[1643.1,-1243.9,1626.5,-1248.1],[-209.3,889.8,-189.8,899.3],[-152.2,936,-136.8,955.3],[-46.4,936.3,-52.5,948.5],[-167.2,835.9,-176.5,825.1],[-189.2,827.1,-166,835.5],[-178.9,935.8,-210.1,926.2],[-221.8,887.4,-180.3,936.4]];
function squares() { for (const [a, b, c, d] of SQUARES) { const n = Math.max(3, Math.round(Math.hypot(c - a, d - b) / STEP)), x = [], y = [], z = []; for (let i = 0; i <= n; i++) { x.push(lerp(a, c, i / n)); z.push(lerp(b, d, i / n)); y.push(MAP.ground(x[i], z[i]) + (MAP.roadsAt(x[i], z[i], .1).some(q => MAP.wayCls[q.w] === 7) ? .12 : .03)); } add(x, y, z, -1, true, true); } }

/* где людно: центр, вокзал, Кирхберг, аэропорт */
const HOT = [[70, 130, 620, 1], [270, 1230, 420, 1], [-250, 700, 420, .7], [420, 330, 260, .55], [6200, -2380, 330, .55], [-1157, 3854, 260, .45]], KB = [[760, -640], [1600, -1300], [2900, -2350]];
function busy(x, z) { let f = .2; for (const [a, b, r, k] of HOT) { const d = Math.hypot(x - a, z - b); f = Math.max(f, k * clamp(1.5 - d / r, 0, 1)); } for (let i = 0; i < 2; i++) { const [ax, az] = KB[i], bx = KB[i + 1][0] - ax, bz = KB[i + 1][1] - az, t = clamp(((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz), 0, 1); f = Math.max(f, .75 * clamp(1.6 - Math.hypot(x - ax - bx * t, z - az - bz * t) / 380, 0, 1)); } return f; }

/* ================= остановки ================= */
let spots = null;
function makeSpots() {
  spots = []; const seen = new Set(), put = (x, z, y, a, tram) => { const id = Math.round(x / 9) + '_' + Math.round(z / 9); if (seen.has(id)) return; seen.add(id); spots.push({ x, z, y, a, tram, f: 0, free: null, n: 0 }); };
  for (const r of MAP.routes) { if (r.ref === 'T1') continue; for (const [k] of r.stops) { const i = clamp(k, 1, r.n - 2), dx = r.x[i + 1] - r.x[i - 1], dz = r.z[i + 1] - r.z[i - 1], L = Math.hypot(dx, dz) || 1; put(r.x[i] - dz / L * 3.4, r.z[i] + dx / L * 3.4, r.y[i], Math.atan2(dx, dz), 0); } }
  const T = MAP.routes.filter(r => r.ref === 'T1'), H = typeof HUBS !== 'undefined' && HUBS.stops && HUBS.stops.length ? HUBS.stops : null;
  if (H) for (const h of H) { let b = 1e9, y = 0; for (const r of T) for (let k = 0; k < r.n; k++) { const d = Math.hypot(r.x[k] - h.x, r.z[k] - h.z); if (d < b) { b = d; y = r.y[k]; } } spots.push({ x: h.x, z: h.z, y, a: h.a, sd: h.sd, deck: h, tram: 1, f: 0, free: null }); }
  else for (const [x, z] of MAP.tramStops || []) for (const r of T) { let b = 1e9, i = 0; for (let k = 1; k < r.n - 1; k++) { const d = Math.hypot(r.x[k] - x, r.z[k] - z); if (d < b) { b = d; i = k; } } if (b > 30) continue; const dx = r.x[i + 1] - r.x[i - 1], dz = r.z[i + 1] - r.z[i - 1], L = Math.hypot(dx, dz) || 1; put(r.x[i] - dz / L * 2.2, r.z[i] + dx / L * 2.2, r.y[i], Math.atan2(dx, dz), 1); }
  for (const s of spots) s.f = busy(s.x, s.z);
}
/* свободные места у остановки: на тротуаре, не в павильоне и не на дороге */
function places(s) {
  if (s.free) return s.free; const c = Math.cos(s.a), n = Math.sin(s.a), L = [], len = s.tram ? 13 : 9.5; s.free = L;
  // платформа трамвая из hubs.js: лента вдоль пути, место и высоту даёт она сама
  if (s.deck && s.deck.pt) { for (let k = 0; k < 70 && L.length < 16; k++) { const t = rnd(1, -40), q = s.deck.runs.find(e => t > e[0] + .5 && t < e[1] - .5); if (!q) continue; const p = s.deck.pt(t, rnd(1.64 + q[2] - .35, 2.2)); if (check(p[0], p[2], p[1] - .41, -1, .3) || L.some(e => Math.hypot(e.x - p[0], e.z - p[2]) < .8)) continue; L.push({ x: p[0], z: p[2], y: p[1], a: p[3] + s.sd * Math.PI / 2 + rnd(.5, -.5), s, on: null }); } return L; }
  if (s.sd) { for (let k = 0; k < 70 && L.length < 16; k++) { const o = rnd(3.35, 2.15), t = rnd(1, -40), T = -42 + Math.floor((t + 42) / 3) * 3 + 1.5, at = (t, o) => [s.x + n * t - c * s.sd * o, s.z + c * t + n * s.sd * o], [x, z] = at(t, o), [X, Z] = at(T, 2.95); if (MAP.roadsAt(X, Z, 0).some(q => MAP.wayCls[q.w] < 6)) continue; const y = MAP.surface(X, Z, s.y).y; if (Math.abs(y - s.y) > 1.5 || check(x, z, y, -1, .3) || L.some(q => Math.hypot(q.x - x, q.z - z) < .8)) continue; L.push({ x, z, y: y + .41, a: s.a + s.sd * Math.PI / 2 + rnd(.5, -.5), s, on: null }); } return L; }
  for (let k = 0; k < (s.tram ? 60 : 110) && L.length < (s.tram ? 14 : 13); k++) { const r = s.tram ? rnd(1.7, .35) : rnd(2.3, .35), f = s.tram ? rnd(len, -len) : rnd(2.2, -len), x = s.x - c * r + n * f, z = s.z + n * r + c * f, y = MAP.surface(x, z, s.y).y; if (Math.abs(y - s.y) > 1.5 || check(x, z, y, -1, .3) || L.some(q => Math.hypot(q.x - x, q.z - z) < .75)) continue; if (!s.tram && Math.abs(r - .3) < .35 && Math.abs(f) < .5) continue; L.push({ x, z, y: y + lift(x, z, y), a: s.a + Math.PI / 2 + rnd(.5, -.5), s, on: null }); }
  return L;
}

/* ================= люди ================= */
const SKIN = ['#f3cfb3', '#eec2a0', '#e0ac85', '#c98f66', '#a56d47', '#7d4e32', '#5b3825'], HAIR = ['#2a211c', '#3e2c20', '#5d4029', '#8a6237', '#c9a25e', '#8f8f8d', '#d8d5cf', '#7e3a22'], TOP = ['#c8323a', '#2f5fa8', '#2f8f6b', '#e2a52b', '#f0eee8', '#39424d', '#7a4c8f', '#d9779a', '#5aa3c9', '#8a9a4a', '#b5653a', '#d8c7a5', '#1f2a44', '#e9e4d6'], LOW = ['#2c3a57', '#39404a', '#23262b', '#6b5b47', '#8b8f94', '#4b5f86', '#b8a888', '#3d4b3a'], DOG = ['#8a5a34', '#d9c4a0', '#2b2725', '#b98b58', '#e8e4dc', '#6d6660'], L255 = {}; const col = h => L255[h] || (L255[h] = rgb(h).map(v => Math.round(v)));
function dress(q, kid) {
  q.kid = kid; const old = !kid && Math.random() < .14, fem = Math.random() < .5; q.h = kid ? rnd(.8, .56) : (fem ? rnd(1.0, .91) : rnd(1.09, .97)); q.wd = q.h * (kid ? 1.06 : rnd(1.12, .94)); q.speed = (kid ? 1.1 : old ? rnd(1.05, .8) : rnd(1.55, 1.15)); q.hs = Math.random() < .13 ? 3 : fem ? pick([2, 2, 4, 1]) : Math.random() < .1 ? 0 : 1; const skirt = fem && Math.random() < .35, coat = !skirt && !kid && Math.random() < .2; q.of = skirt ? 11 : coat ? 12 : 0;
  q.pose = 0; q.arm = !coat && Math.random() < .55 ? 1 : 0; q.leg = skirt ? 1 : !coat && Math.random() < (kid ? .5 : .2) ? 2 : 0; q.c = [col(pick(TOP)), col(pick(LOW)), col(pick(SKIN)), col(old ? pick(['#8f8f8d', '#d8d5cf']) : pick(HAIR.slice(0, 5).concat(HAIR[7])))]; if (skirt && Math.random() < .6) q.c[1] = col(pick(TOP)); q.items = [];
  const got = (k, c) => { const j = meshes[k].take(); if (j < 0) return false; meshes[k].look(j, c, c, c, c); q.items.push([k, j]); return true; }; const r = Math.random();
  if (kid) { if (r < .35) got('pack', col(pick(TOP))); } else if (q.walk) { if (r < .055) { if (got('pram', col(pick(TOP)))) { q.pose = 1; q.speed = Math.min(q.speed, 1.15); } } else if (r < .12) { if (got('dog', col(pick(DOG)))) { q.pose = 4; q.speed = Math.min(q.speed, 1.25); } } else if (r < .15) { if (got('umb', col(pick(TOP)))) q.pose = 2; } }
  else if (r < .3) q.pose = 3;
  if (!kid && !q.pose || q.pose === 3) { const t = Math.random(); if (t < .24) got('pack', col(pick(TOP))); else if (t < .4 && fem) got('bag', col(pick(TOP))); else if (t < .5 && !q.pose) got('shop', col(pick(TOP))); }
  paint(q);
}
const paint = q => q.m.look(q.i, q.c[0], q.c[1], q.c[2], q.c[3], [q.pose, q.leg, q.kid ? .28 : 0, q.arm]);
function born(x, y, z, a) { const m = meshes.lite, i = PEOPLE.list.length < MAX ? m.take() : -1; if (i < 0) return null; const q = { m, i, id: ++uid, x, y, z, a, ph: rnd(TAU), am: 0, walk: false, grow: fill ? 1 : 0, items: null, mate: null, lead: null, p: null, spot: null, wait: 0 }; PEOPLE.list.push(q); return q; }
function kill(q) { for (const [k, j] of q.items) meshes[k].drop(j); q.m.drop(q.i); if (q.p) { const L = q.p.who, k = L.indexOf(q); if (k >= 0) L.splice(k, 1); } if (q.spot) q.spot.on = null; q.dead = true; if (q.mate) { q.mate.lead = null; const m = q.mate; q.mate = null; m.dead || kill(m); } if (q.lead) q.lead.mate = null; }
const sweep = () => { const L = PEOPLE.list; let k = 0; for (const q of L) if (!q.dead) L[k++] = q; L.length = k; };
const V = new T3.Vector3(), Fr = new T3.Frustum(), Mx = new T3.Matrix4(); let cam = null;
function seen(x, y, z, d) { if (fill) return false; if (hi < 60 && hidden(x, y + 1.5, z)) return false; if (d > (hi > 60 ? 170 : R - 45)) return false; if (!cam) return true; return Fr.containsPoint(V.set(x, y + 1, z)); }
/* закрыт ли человек домом, если смотреть от игрока: за домами людей меньше, на виду больше */
function hidden(x, y, z) { const e = cam ? cam.position : null, X = e ? e.x : lastX, Z = e ? e.z : lastZ, Y = e ? e.y : y + 2, d = Math.hypot(x - X, z - Z), n = Math.ceil(d / 5); for (let i = 1; i < n; i++) { const t = i / n, a = lerp(X, x, t), b = lerp(Z, z, t), h = house(a, b); if (h >= 0 && MAP.ground(a, b) + MAP.bH[h] / 4 > lerp(Y, y, t)) return true; } return false; }
/* список улиц рядом и сколько людей им положено */
let px = 0, pz = 0, want = 0, frame = 0;
function survey() {
  near = []; sum = 0; let all = 0; for (const p of pieces) { const d = Math.hypot(p.cx - px, p.cz - pz); if (d - p.r > R) continue; const part = Math.min(1, R / Math.max(p.r, 1)); const l = p.len * p.f * part; all += l; sum += l * clamp(2.2 - 2.4 * Math.max(0, d - p.r * .6) / R, .25, 2.2); near.push(p, sum); }
  const night = CITY.uni.uNight.value > .5 ? .3 : 1; want = Math.round(Math.min(MAX * dens, all * dens * .2) * night * (.35 + .65 * Math.min(1, busy(px, pz) * 1.3)));
}
/* сколько людей ждёт на остановке: у автобуса больше в центре, меньше на окраине, и у каждой остановки по-своему */
const crowdAt = s => { const L = places(s), night = CITY.uni.uNight.value > .5 ? .4 : 1; if (s.tram) return Math.ceil(L.length * Math.min(1, clamp(s.f + .2, .3, 1) * dens * 1.5) * night); return Math.min(L.length, Math.round(13 * clamp(s.f + .42, .5, 1) * (s.own || (s.own = rnd(1.15, .65))) * Math.min(1, dens * 1.5) * night)); };
/* человек на свободном месте остановки, пока игрок её не видит */
function stand(s) { const L = places(s); let n = 0; for (const q of L) if (q.on) n++; if (n >= crowdAt(s)) return false; const t = pick(L.filter(q => !q.on)), d = t && Math.hypot(t.x - px, t.z - pz); if (!t || d >= R || seen(t.x, t.y, t.z, d)) return false; const q = born(t.x, t.y, t.z, t.a); if (!q) return false; q.spot = t; t.on = q; dress(q, false); return true; }
let sn = 0, waits = 0;
/* раз в полсекунды: автобусные остановки рядом заполняем в первую очередь; новых мест считаем не больше двух за раз */
function stops() { const C = PEOPLE.close || []; let fresh = 0; waits = 0; for (let i = 0; i < C.length; i++) { const s = C[(i + sn) % C.length]; if (s.tram) continue; if (!s.free && ++fresh > (fill ? 12 : 2)) continue; waits += crowdAt(s); if (PEOPLE.list.length < MAX - 40) for (let k = fill ? 13 : 2; k-- && stand(s);); } sn++; waits = Math.min(waits, 110); }
function spawn() {
  if (spots && Math.random() < .4) { const s = pick(PEOPLE.close || (PEOPLE.close = [])); if (s) { if (stand(s)) return true; } }
  if (!near.length) return false;
  if (hi < 60 && Math.random() < .55) {   // рядом с игроком, а в пути — дальше по улице, куда смотрит камера
    let x, z; if (fill && Math.random() < .5) { const a = Math.atan2(sx, sz) + rnd(.55, -.55), d = rnd(110, 8); x = lastX + Math.sin(a) * d; z = lastZ + Math.cos(a) * d; } else if (fill) { const a = rnd(TAU), d = Math.sqrt(Math.random()) * 120; x = lastX + sx * .6 + Math.sin(a) * d; z = lastZ + sz * .6 + Math.cos(a) * d; } else { const a = Math.atan2(sx, sz) + rnd(.45, -.45), d = rnd(R - 5, R - 60); x = px + Math.sin(a) * d; z = pz + Math.cos(a) * d; }
    const L = pts.get(ekey(x, z)); if (!L) return false; const k = (Math.random() * L.length / 2 | 0) * 2, p = L[k]; return put(p, Math.min(L[k + 1], p.n - 2)); }
  const r = Math.random() * sum; let a = 0, b = near.length / 2 - 1; while (a < b) { const m = a + b >> 1; near[2 * m + 1] < r ? a = m + 1 : b = m; } const p = near[2 * a]; return put(p, Math.random() * (p.n - 1) | 0);
}
function put(p, i) {
  const x = p.x[i], z = p.z[i], d = Math.hypot(x - px, z - pz); if (d > R - 5 || Math.random() > clamp(1.35 - 1.25 * d / R, .22, 1) || seen(x, p.y[i], z, d) || Math.random() < .75 && hidden(x, p.y[i] + 1.5, z)) return false;
  for (const q of p.who) if (Math.abs(q.x - x) + Math.abs(q.z - z) < 2.5) return false;
  const q = born(x, p.y[i], z, 0); if (!q) return false; q.walk = true; q.p = p; q.k = i; q.t = 0; q.dir = Math.random() < .5 ? 1 : -1; q.side = rnd(.1, -.1); p.who.push(q); head(q); q.a = Math.atan2(q.tx, q.tz); dress(q, false);
  if (q.items.every(e => e[0] !== 'dog' && e[0] !== 'umb') && q.pose !== 1 && Math.random() < .2 && PEOPLE.list.length < MAX) { const m = born(x, q.y, z, q.a); if (m) { m.lead = q; q.mate = m; m.walk = false; dress(m, Math.random() < .5); if (m.kid) q.speed = Math.min(q.speed, 1.05); m.walk = true; } }
  return true;
}
function head(q) { const p = q.p, i = q.k, j = i + 1, dx = p.x[j] - p.x[i], dz = p.z[j] - p.z[i], L = q.L = Math.hypot(dx, dz) || .01; q.tx = dx / L * q.dir; q.tz = dz / L * q.dir; }
const leave = q => { const L = q.p.who, k = L.indexOf(q); if (k >= 0) L.splice(k, 1); };
function walk(q, dt) {
  if (q.cr) { cross(q, dt); turn(q, dt); return; }
  let v = q.speed; if ((q.id + frame) % 6 === 0) { q.stop = !!body(q.x + q.tx * .75, q.z + q.tz * .75, .15) && !body(q.x, q.z, .05); q.slow = 9; for (const o of q.p.who) if (o !== q && o.dir === q.dir && !o.link && !o.cr && !q.link) { const f = (o.x - q.x) * q.tx + (o.z - q.z) * q.tz; if (f > 0 && f < 1.6 && Math.abs((o.x - q.x) * q.tz - (o.z - q.z) * q.tx) < .5) q.slow = Math.min(q.slow, o.speed * .95); } } v = q.stop ? 0 : Math.min(v, q.slow ?? 9); q.bx ??= q.x; q.bz ??= q.z;
  let s = v * dt; q.go = s; const p = q.p;
  if (q.link) { const l = q.link; l.t += s; const t = Math.min(1, l.t / l.L); q.bx = lerp(l.x, l.X, t); q.bz = lerp(l.z, l.Z, t); q.y = Math.max(lerp(l.y, l.Y, t), MAP.ground(q.bx, q.bz) + .07); q.tx = (l.X - l.x) / l.L; q.tz = (l.Z - l.z) / l.L; if (t >= 1) { q.link = null; q.t = 0; head(q); } }
  else {
    q.t += s; let guard = 0; while (q.t > q.L && guard++ < 9) { q.t -= q.L; const k = q.k + q.dir; if (k >= 0 && k < p.n - 1) { q.k = k; head(q); if (p.zl && nearZebra(q, false)) return; continue; }
      if (nearZebra(q, true)) return;
      const e = q.dir > 0 ? p.n - 1 : 0, X = exits(p, e), go = X.length && Math.random() < .93 ? pick(X) : null; q.t = 0;
      if (go) { const [n, j] = go, x = p.x[e], y = p.y[e], z = p.z[e], d = Math.hypot(n.x[j] - x, n.z[j] - z); leave(q); q.p = n; n.who.push(q); q.dir = j ? -1 : 1; q.k = j ? n.n - 2 : 0; q.link = d > .3 ? { x, y, z, X: n.x[j], Y: n.y[j], Z: n.z[j], L: d, t: 0 } : null; if (!q.link) head(q); else { q.tx = (n.x[j] - x) / d; q.tz = (n.z[j] - z) / d; } q.bx = x; q.bz = z; } else { q.dir = -q.dir; head(q); } break; }
    if (!q.link) { const P = q.p, t = clamp(q.t / q.L, 0, 1), f = q.dir > 0 ? t : 1 - t, i = q.k; q.bx = lerp(P.x[i], P.x[i + 1], f); q.y = lerp(P.y[i], P.y[i + 1], f); q.bz = lerp(P.z[i], P.z[i + 1], f); }
  }
  turn(q, dt);
}
function turn(q, dt) {
  // правостороннее движение: встречные расходятся
  const o = q.link || q.cr ? 0 : (q.mate ? .3 : .25) + q.side; q.lat = damp(q.lat ?? o, o, 3, dt); let d = Math.atan2(q.tx, q.tz) - q.a; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; q.a += d * (1 - Math.exp(-7 * dt)); q.nx = damp(q.nx ?? -q.tz, -q.tz, 6, dt); q.nz = damp(q.nz ?? q.tx, q.tx, 6, dt); q.x = q.bx + q.nx * q.lat; q.z = q.bz + q.nz * q.lat;
}
function step(dt) {
  const road = PEOPLE.onRoad; road.length = 0; const cx = cam ? cam.position.x : px, cy = cam ? cam.position.y : 0, cz = cam ? cam.position.z : pz; frame++;
  for (const q of PEOPLE.list) {
    if (q.dead) continue; if ((q.id + frame) % 12 === 0) { const d = Math.hypot(q.x - cx, q.y - cy, q.z - cz), to = d < (q.m === meshes.body ? 50 : 42) ? meshes.body : meshes.lite; if (to !== q.m) { const i = to.take(); if (i >= 0) { q.m.drop(q.i); q.m = to; q.i = i; paint(q); } } }
    if (q.lead) { const l = q.lead; if ((q.wait -= dt) < 0) { q.wait = .25; q.tuck = check(l.x - l.nx * .6, l.z - l.nz * .6, l.y, -1, .15, .25) === 1 ? 1 : 0; } q.k = damp(q.k ?? q.tuck, q.tuck, 5, dt); const o = lerp(.55, 0, q.k), b = q.k * .85; q.x = l.x - l.nx * o - l.tx * b; q.z = l.z - l.nz * o - l.tz * b; q.y = l.y; q.a = l.a; q.go = l.go; } else if (q.gone) q.go = 0; else if (q.act) PEOPLE.act(q, dt); else if (q.walk) walk(q, dt);
    else if (q.pose !== 3) { q.wait -= dt; if (q.wait < 0) { q.wait = rnd(9, 3); q.ta = q.spot.a + rnd(.8, -.8); } q.a = damp(q.a, q.ta ?? q.a, 2, dt); }
    if (q.grow < 1) q.grow = Math.min(1, q.grow + dt * 1.6); const on = (q.walk || q.act) && !(q.lead && q.lead.dead); { const c = q.lead ? q.lead.cr : q.cr; if (c && c.ph === 2 && c.t > .5 && c.t < c.L - .5) road.push([q.x, q.z]); } q.am = on ? damp(q.am, (q.go || 0) > .001 ? Math.min(1, q.speed / 1.3 + .1) : 0, 10, dt) : 0; if (on) q.ph = (q.ph + (q.go || 0) / (1.42 * q.h) * TAU) % TAU;
    const s = Math.sin(q.a), c = Math.cos(q.a), h = q.h * q.grow, w = q.wd * q.grow; q.m.put(q.i, q.x, q.y, q.z, s, c, w, h, q.ph, q.am, q.hs, q.of); for (const [k, j] of q.items) meshes[k].put(j, q.x, q.y, q.z, s, c, k === 'dog' || k === 'pram' ? q.grow : w, k === 'dog' || k === 'pram' ? q.grow : h, k === 'dog' ? q.ph * 2 : q.ph, k === 'dog' ? 1 : q.am, 0, 0);
  }
  for (const k in meshes) meshes[k].send();
}

/* ================= наружу ================= */
PEOPLE.init = function (sc) { scene = sc; const m = material(), d = depth(); meshes.lite = new Crowd(simple(), MAX, m, d); meshes.body = new Crowd(person(), FULL, m, d); for (const [k, n] of [['pack', 200], ['bag', 110], ['shop', 80], ['umb', 30], ['pram', 44], ['dog', 50]]) meshes[k] = new Crowd(A[k](), n, m, d); makeSpots(); squares(); PEOPLE.ready = true; };
/* с 80% под ползунком появляется предупреждение; текст переводит сама игра по data-t */
let note = null;
function warn(on) {
  if (!note) { const e = document.getElementById('s-people'), l = e && e.closest('label'); if (!l || typeof TXT === 'undefined') return; TXT.peopleW = { en: 'Not recommended for slower computers and phones: the game may stutter', lb: 'Net recommandéiert fir méi lues Computeren an Handyen: d’Spill ka ruckelen', ru: 'Для слабых компьютеров и телефонов лучше не надо: игра может тормозить' };
    note = document.createElement('small'); note.id = 'people-warn'; note.dataset.t = 'peopleW'; note.setAttribute('role', 'status'); note.style.cssText = 'grid-column:1/-1;flex-basis:100%;display:block;background:var(--gold,#e8a917);color:var(--ink,#1c2430);border-radius:.25rem;padding:.4rem .6rem;font-weight:700;line-height:1.3'; note.textContent = typeof t === 'function' ? t('peopleW') : TXT.peopleW.en; l.after(note); }
  note.style.display = on ? 'block' : 'none';
}
PEOPLE.density = function (v) { dens = clamp(+v || 0, 0, 1); warn(dens >= .795); fill = true; calm = 0; tick = 0; if (!dens) clear(); };
function clear() { for (const q of PEOPLE.list) q.dead || kill(q); sweep(); PEOPLE.onRoad.length = 0; for (const k in meshes) meshes[k].send(); }
/* улицы вокруг ставим в очередь на постройку, ближние первыми */
function scan(x, z) {
  scanX = x; scanZ = z; const c = Math.ceil((R + 50) / 40), I = Math.floor(x / 40), J = Math.floor(z / 40), Q = []; for (let i = 0; i < queue.length; i += 2) built.delete(queue[i]); queue.length = 0;
  const add = new Map(); for (let i = -c; i <= c; i++) for (let j = -c; j <= c; j++) { const L = MAP.grid.get((I + i) * 10007 + J + j); if (L) for (const s of L) { const w = MAP.segW[s]; if (built.has(w) || !walkable(w)) continue; const d = i * i + j * j; if (d < (add.get(w) ?? 1e9)) add.set(w, d); } }
  for (const e of [...add].sort((a, b) => a[1] - b[1])) { built.add(e[0]); queue.push(e[0], e[1]); } PEOPLE.close = spots.filter(s => Math.hypot(s.x - x, s.z - z) < R - 20);
  zebraList(); znear = zebras.filter(q => Math.hypot(q.x - x, q.z - z) < R + 40); zi = 0;
}
let zi = 0, hi = 0;
PEOPLE.update = function (dt, x, z, high) {
  if (!PEOPLE.ready) return; const t0 = performance.now(), jump = Math.hypot(x - lastX, z - lastZ) > 120; lastX = x; lastZ = z; hi = high;
  if (!dens || high > 420) { if (PEOPLE.list.length) clear(); fill = true; calm = 0; PEOPLE.ms = performance.now() - t0; return; }
  cam = typeof GAME !== 'undefined' && GAME.cam || null; const menu = typeof GAME !== 'undefined' && GAME.mode === 'menu'; R = high > 60 ? 330 : 260;
  // люди нужны там, куда смотрит камера: сдвигаем середину толпы вперёд
  let ox = 0, oz = 0; if (cam && !menu) { Fr.setFromProjectionMatrix(Mx.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); cam.getWorldDirection(V); const l = Math.hypot(V.x, V.z) || 1, k = high < 25 ? 70 : clamp(high / Math.max(.25, -V.y / l), 70, 260); ox = V.x / l * k; oz = V.z / l * k; } else if (cam) Fr.setFromProjectionMatrix(Mx.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
  if (jump || fill && calm < .1) { sx = ox; sz = oz; fill = true; if (jump) calm = 0; tick = 0; } else { sx = damp(sx, ox, 1.2, dt); sz = damp(sz, oz, 1.2, dt); } px = x + sx; pz = z + sz;
  if (Math.hypot(px - scanX, pz - scanZ) > 40) scan(px, pz);
  const lim = fill ? 6 : .6; while ((job || queue.length) && performance.now() - t0 < lim) { if (!job) { job = build(queue.shift()); queue.shift(); } if (job.next().done) job = null; }
  // зебры связываем с тротуарами, когда улицы вокруг готовы
  if (!queue.length && !job && znear.length) for (let k = 0; k < (fill ? 60 : 4) && performance.now() - t0 < lim + .3; k++) { const Z = znear[zi++ % znear.length]; if (Z.q < 0 || Z.q !== pieces.length && !Z.ok) join(Z); }
  tick -= dt; if (tick <= 0) { tick = .5; survey(); stops(); want = Math.min(MAX - 30, want + waits); for (const q of PEOPLE.list) if (!q.dead && !q.lead && (q.gone && !seen(q.x, q.y, q.z, Math.hypot(q.x - px, q.z - pz)) || Math.hypot(q.x - px, q.z - pz) > R + 45)) kill(q); let over = PEOPLE.list.length - want - 8; if (over > 0) for (const q of PEOPLE.list) { if (over <= 0) break; if (q.dead || q.lead || q.cr || q.act || seen(q.x, q.y, q.z, Math.hypot(q.x - px, q.z - pz))) continue; over -= q.mate ? 2 : 1; kill(q); } sweep(); }
  if (PEOPLE.list.length < want) for (let k = 0, n = fill ? 400 : 14; k < n && PEOPLE.list.length < want && performance.now() - t0 < lim + .4; k++) spawn();
  if (fill) { calm += dt; if (calm > 2.5 || !queue.length && !job && PEOPLE.list.length >= want * .97 && calm > .6) fill = false; }
  step(Math.min(dt, .1)); PEOPLE.ms = performance.now() - t0;
};
let sx = 0, sz = 0;
/* человек у остановки выходит на ближайший тротуар: точка не дальше 18 м, и прямая до неё не задевает дорогу, рельсы и дом. false — такой нет */
PEOPLE.release = function (q) {
  const L = [], I = Math.floor(q.x / 9), J = Math.floor(q.z / 9); for (let a = -2; a < 3; a++) for (let b = -2; b < 3; b++) { const P = pts.get((I + a) * 7919 + J + b); if (P) for (let k = 0; k < P.length; k += 2) { const p = P[k], i = Math.min(P[k + 1], p.n - 2), d = Math.hypot(p.x[i] - q.x, p.z[i] - q.z); if (d > .3 && d < 18 && Math.abs(p.y[i] - q.y) < 1.2) L.push([d + Math.random() * 4, p, i, d]); } }
  L.sort((a, b) => a[0] - b[0]); for (const [, p, i, d] of L.slice(0, 14)) { const n = Math.ceil(d / .6); let ok = true; for (let k = 1; k < n && ok; k++) { const t = k / n; if (t * d < 1) continue; ok = check(lerp(q.x, p.x[i], t), lerp(q.z, p.z[i], t), lerp(q.y, p.y[i], t), -1, .05, .2) !== 1; } if (!ok) continue;
    q.walk = true; q.p = p; q.k = i; q.t = 0; q.dir = Math.random() < .5 ? 1 : -1; q.side = rnd(.1, -.1); q.lat = 0; q.bx = q.x; q.bz = q.z; p.who.push(q); q.link = { x: q.x, y: q.y, z: q.z, X: p.x[i], Y: p.y[i], Z: p.z[i], L: d, t: 0 }; q.tx = (p.x[i] - q.x) / d; q.tz = (p.z[i] - q.z) / d; return true; }
  return false;
};
Object.assign(PEOPLE, { born, dress, kill, paint, places, lift, dens: () => dens, check, pieces, house, meshes, zebras: () => znear, busy, spots: () => spots, state: () => ({ want, fill, left: queue.length / 2 }) });
})();
