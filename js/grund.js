/* Грунд и Пфаффенталь: музей natur musée, дома престарелых, сады у Альзетты и автобус без водителя.
   Адреса: natur musée, 25 rue Münster; Hospice civil, 71 rue Mohrfels; Servior Op der Rhum, plateau du Rham.
   Контуры домов и садов: OpenStreetMap (ODbL). Вид музея и хосписа — по фотографиям с Wikimedia Commons.
   Подключение: GRUND.init(scene) до CITY.index(), GRUND.start() после TRAFFIC.init, GRUND.update(dt, x, z) каждый кадр */
'use strict';
(() => {
const Q = {}; for (const [k, v] of Object.entries({ white: '#f0eee6', cream: '#ece1c6', pale: '#e6dcc6', stone: '#b7a27c', stoneD: '#9a8663', ochre: '#c9a765', slate: '#4b535e', slate2: '#59626d', dark: '#2f353b', wood: '#7b553a', green: '#5f8745', green2: '#7da355', green3: '#476b39', soil: '#6d5139', gravel: '#cbbd9f', trunk: '#6e5239', cherry: '#7a3f47', pink: '#d9849b', red: '#c0392f', yellow: '#e4b93c', violet: '#8a6bb0', rock: '#a39c90', rock2: '#8d7f6b', rock3: '#b5895c', steel: '#8a9298', roofRed: '#8c5a45' })) Q[k] = rgb(v);
const G = window.GRUND = { cars: [], stops: [], wings: [], bad: [] }, g = (x, z) => MAP.ground(x, z);
const free = (x, z, m = .8) => !MAP.roadsAt(x, z, m).length && MAP.buildingAt(x, z) < 0 && MAP.landAt(x, z) !== 'water';
const inside = (x, z, P) => { let r = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) r = !r; return r; };
let B, W, scene, bulbs = [];

/* система координат крыла: u вдоль оси a→b, v поперёк, y от пола */
function frame(ax, az, bx, bz, y) {
  const L = Math.hypot(bx - ax, bz - az), k = (bx - ax) / L, s = -(bz - az) / L, x = (ax + bx) / 2, z = (az + bz) / 2, ry = Math.atan2(s, k), p = (u, h, v) => [x + u * k + v * s, y + h, z - u * s + v * k], d = (u, h, v) => [u * k + v * s, h, -u * s + v * k];
  return { L, y, ry, p, d, box: (u, h, v, w, t, l, c) => { const q = p(u, h, v); B.box(q[0], q[1], q[2], w, t, l, c, ry); }, face: (P, n, c) => B.face(P.map(q => p(...q)), ...d(...n), c), cone: (u, h, v, a, b, t, n, c, r = 0) => { const q = p(u, h, v); B.cone(q[0], q[1], q[2], a, b, t, n, c, r - ry); }, wall: (a, b, y0, y1, n, c, win = true) => { const m = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2.7)) * 2.7, t = Math.max(1, Math.round((y1 - y0) / 3.05)) * 3.05; W.face([p(a[0], y0, a[1]), p(b[0], y0, b[1]), p(b[0], y1, b[1]), p(a[0], y1, a[1])], ...d(...n), c, 0, win ? [[0, .01], [m, .01], [m, t], [0, t]] : null); } };
}
/* крыло дома: стены с окнами, каменный цоколь до земли, сланцевая крыша. i0, i1 — отступ конька от торцов (0 — фронтон) */
function wing(ax, az, bx, bz, w, o) {
  const F = frame(ax, az, bx, bz, Math.max(o.y, o.lift ? Math.max(...[.1, .5, .9].map(t => g(lerp(ax, bx, t), lerp(az, bz, t)))) - .8 : -1e9)), U = F.L / 2, V = w / 2, h = o.h, r = o.r, c = o.c || Q.white, i0 = o.i0 ?? r * .55, i1 = o.i1 ?? r * .55, e = .45, sl = o.sl || Q.slate;
  F.wall([-U, V], [U, V], 0, h, [0, 0, 1], c, o.win); F.wall([U, -V], [-U, -V], 0, h, [0, 0, -1], c, o.win); F.wall([U, V], [U, -V], 0, h, [1, 0, 0], c, o.win); F.wall([-U, -V], [-U, V], 0, h, [-1, 0, 0], c, o.win);
  F.box(0, -3.6, 0, U * 2 + .3, 8.4, w + .3, Q.stone); F.box(0, h - .1, 0, U * 2 + .5, .35, w + .5, o.trim || Q.pale);
  G.wings.push([F.p(-U, 0, -V), F.p(U, 0, -V), F.p(U, 0, V), F.p(-U, 0, V)]);
  if (o.quoin) for (const u of [-U, U]) for (const v of [-V, V]) F.box(u, h / 2, v, .8, h, .8, o.quoin);
  const a = [-U - (i0 ? e : .1) + i0, h + r, 0], b = [U + (i1 ? e : .1) - i1, h + r, 0], A = U + .5, D = V + e;
  F.face([[-A, h, D], [A, h, D], b, a], [0, 1, 1], sl); F.face([[-A, h, -D], [A, h, -D], b, a], [0, 1, -1], sl); F.face([[-A, h, -D], [-A, h, D], a], [-1, .3, 0], i0 ? sl : c); F.face([[A, h, -D], [A, h, D], b], [1, .3, 0], i1 ? sl : c);
  if (o.dorm) { const [t, st, z] = o.dorm; for (let u = -U + Math.max(i0 * t + 1.6, 2); u <= U - Math.max(i1 * t + 1.6, 2); u += st) for (const s of [-1, 1]) { const v = s * D * (1 - t), y = h + r * t; F.box(u, y, v, z, z * 1.3, z * 1.2, c); F.box(u, y + .05, v + s * z * .62, z * .62, z * .8, .06, Q.dark); F.face([[u - z * .62, y + z * .62, v + s * z * .75], [u, y + z * 1.15, v + s * z * .75], [u, y + z * 1.15, v - s * z], [u - z * .62, y + z * .62, v - s * z]], [-1, 1, 0], sl); F.face([[u + z * .62, y + z * .62, v + s * z * .75], [u, y + z * 1.15, v + s * z * .75], [u, y + z * 1.15, v - s * z], [u + z * .62, y + z * .62, v - s * z]], [1, 1, 0], sl); F.face([[u - z * .62, y + z * .62, v + s * z * .74], [u + z * .62, y + z * .62, v + s * z * .74], [u, y + z * 1.15, v + s * z * .74]], [0, 0, s], c); } }
  for (const u of o.chim || []) F.box(u * U, h + r * .85, V * .25, .9, r * .75, .9, Q.stoneD); return F;
}
/* высокое арочное окно на фасаде */
function arch(F, u, h, v, s, r, t) { const P = [[u - r, h, v], [u + r, h, v]], O = [[u - r - .22, h - .2, v - s * .03], [u + r + .22, h - .2, v - s * .03]]; for (let q = 0; q <= 6; q++) { const a = q / 6 * Math.PI; P.push([u + Math.cos(a) * r, h + t + Math.sin(a) * r, v]); O.push([u + Math.cos(a) * (r + .22), h + t + Math.sin(a) * (r + .22), v - s * .03]); } F.face(O, [0, 0, s], Q.ochre); F.face(P, [0, 0, s], Q.dark); }
function label(text, x, y, z, a, w, h, bg = '#f4f1e8', fg = '#2b4a3e') {
  const t = canvasTex(Math.round(clamp(w / h, .5, 8) * 96), 96, (c, X, Y) => { c.fillStyle = bg; c.fillRect(0, 0, X, Y); c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle'; let s = 62; c.font = `700 ${s}px Arial, sans-serif`; const m = c.measureText(text).width; if (m > X - 20) { s *= (X - 20) / m; c.font = `700 ${s}px Arial, sans-serif`; } c.fillText(text, X / 2, Y / 2 + 3); });
  const o = new T3.Mesh(new T3.PlaneGeometry(w, h), new T3.MeshLambertMaterial({ map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .25 })); o.position.set(x, y, z); o.rotation.y = a; return o;
}
/* щит на двух столбиках у входа */
function board(text, x, z, a, w = 3.4) { if (!free(x, z, .3)) { G.bad.push('щит ' + text); return; } const y = g(x, z), s = Math.sin(a), k = Math.cos(a); for (const o of [-w / 2 + .2, w / 2 - .2]) B.box(x + k * o, y + .85, z - s * o, .1, 1.7, .1, Q.dark, a); B.box(x, y + 1.45, z, w, .72, .08, Q.dark, a); for (const q of [0, Math.PI]) scene.add(label(text, x + Math.sin(a + q) * .06, y + 1.45, z + Math.cos(a + q) * .06, a + q, w - .1, .62)); }
function tree(x, z, h, r, c, y = g(x, z)) { B.cone(x, y - .3, z, .16 + r * .04, .12, h * .5, 5, Q.trunk); B.cone(x, y + h * .32, z, r * .62, r, h * .28, 7, c, x); B.cone(x, y + h * .6, z, r, r * .35, h * .4, 7, c, x); }
function bush(x, z, r, c, y = g(x, z)) { B.cone(x, y - .1, z, r * .85, r, r * .6, 6, c, x); B.cone(x, y - .1 + r * .6, z, r, r * .3, r * .6, 6, c, x); }
function bench(x, z, a) { if (!free(x, z, .4)) return; const y = g(x, z), s = Math.sin(a), k = Math.cos(a); B.box(x, y + .45, z, 1.7, .07, .42, Q.wood, a); B.box(x - s * .2, y + .75, z - k * .2, 1.7, .36, .06, Q.wood, a); for (const o of [-.65, .65]) B.box(x + k * o, y + .22, z - s * o, .08, .44, .4, Q.dark, a); }
function lamp(x, z) { if (!free(x, z, .4)) return; const y = g(x, z); B.cone(x, y - .1, z, .11, .06, 3.2, 6, Q.dark); B.cone(x, y + 3.65, z, .27, .04, .22, 6, Q.dark); bulbs.push([x, y + 3.38, z]); }
/* лежащая на земле полоса или грядка: углы идут по рельефу */
function patch(P, up, c) { B.face(P.map(p => [p[0], g(p[0], p[1]) + up, p[1]]), 0, 1, 0, c); }
function path(ax, az, bx, bz, w, c = Q.gravel) { const L = Math.hypot(bx - ax, bz - az), n = Math.ceil(L / 2.5), nx = -(bz - az) / L * w / 2, nz = (bx - ax) / L * w / 2; for (let i = 0; i < n; i++) { const p = [i / n, (i + 1) / n].map(t => [lerp(ax, bx, t), lerp(az, bz, t)]); if (p.every(q => free(q[0], q[1], .2))) patch([[p[0][0] + nx, p[0][1] + nz], [p[1][0] + nx, p[1][1] + nz], [p[1][0] - nx, p[1][1] - nz], [p[0][0] - nx, p[0][1] - nz]], .09, c); } }

/* ---------- natur musée и исследовательский центр ---------- */
function museum() {
  const y = g(416, 200), o = { y, h: 9.2, r: 8.2, c: Q.white, trim: Q.white, dorm: [.3, 5.2, .85] };
  wing(407.3, 191.5, 405.3, 220, 10.4, { ...o, i0: 0, i1: 0, chim: [.3] }); wing(405.4, 216.5, 408.9, 238.6, 10.2, { ...o, i0: 0 }); wing(396.5, 213.3, 396.2, 221.6, 9, { ...o, r: 9.5, i0: 4.3, i1: 4.3, dorm: null });
  wing(394, 166.4, 416.8, 168, 10.6, { ...o, chim: [-.4] }); wing(411.2, 169, 410.6, 178.7, 8, { ...o, r: 6.5, i0: 0 }); const E = wing(394.4, 166, 394.2, 190.6, 7, { ...o, r: 6.4, i0: 0, dorm: [.3, 5, .7] }); wing(396, 187.2, 413.2, 188, 8.2, { ...o, r: 7, dorm: [.3, 5, .75] });
  // башенка с колоколом
  E.box(4, 16.2, 0, 1.5, 2.6, 1.5, Q.slate2); E.box(4, 17.8, 0, 1.2, .9, 1.2, Q.dark); E.cone(4, 18.2, 0, 1.25, 0, 4.4, 8, Q.slate);
  // портал с гербами на rue Münster
  const P = frame(413.6, 183.6, 413.8, 179.2, y); P.box(0, 3.4, 0, 4.5, 6.8, .9, Q.ochre); const s = P.d(0, 0, 1)[0] > 0 ? 1 : -1, v = s * .47; { const A = [[-1.25, 0, v], [1.25, 0, v]]; for (let q = 0; q <= 8; q++) { const a = q / 8 * Math.PI; A.push([Math.cos(a) * 1.25, 2.4 + Math.sin(a) * 1.25, v]); } P.face(A, [0, 0, s], Q.dark); }
  for (const u of [-1.85, 1.85]) { P.box(u, .35, s * .8, .75, .7, .75, Q.stoneD); P.cone(u, .7, s * .8, .28, .24, 3.2, 8, Q.pale); P.box(u, 4, s * .8, .7, .3, .7, Q.pale); } P.box(0, 4.3, s * .5, 4.9, .35, 1.1, Q.pale); P.box(0, 5.3, s * .5, 1.8, 1.3, .1, Q.pale); for (const u of [-1.5, 1.5]) P.box(u, 5.3, s * .5, .5, 1.3, .12, Q.stoneD); P.box(0, 6.5, s * .4, 4.7, .3, 1, Q.pale);
  { const A = [[-2.2, 6.65, v], [2.2, 6.65, v]]; for (let q = 1; q < 8; q++) { const a = q / 8 * Math.PI; A.push([Math.cos(a) * 2.2, 6.65 + Math.sin(a) * 1.7, v]); } P.face(A, [0, 0, s], Q.ochre); P.face(A.map(q => [q[0], q[1], -v]), [0, 0, -s], Q.ochre); } for (const [u, h, c] of [[-1, 7.2, 'red'], [1, 7.2, 'yellow'], [0, 7.7, 'steel']]) P.box(u, h, s * .55, .55, .7, .12, Q[c]);
  { const q = P.p(3.1, 2.6, s * .9); scene.add(label('natur musée', q[0] + s * .3, y + 3.2, 175.6, s > 0 ? Math.PI / 2 : -Math.PI / 2, 3.4, .7, '#f4f1e8', '#2f6b3a')); }
  // 24, rue Münster
  wing(434.6, 156.5, 461, 170.3, 12.2, { ...o, h: 8.6, r: 7.5, y: g(440, 172) }); wing(465.4, 164.2, 463, 172.6, 11, { ...o, h: 8.6, r: 6.6, y: g(440, 172), dorm: null });
  // терраса над рекой: каменная ограда, кусты и сад камней из четырёх куч разной породы
  let last = null; for (let z = 172; z <= 212; z += 2) { let x = 391; while (x > 380 && MAP.landAt(x - .6, z) !== 'water') x -= .5; if (x > 389.5 || !free(x + .4, z, 0)) { last = null; continue; } const h = g(393, z); if (last) B.beam([last[0], last[1] + .75, last[2]], [x, h + .75, z], .3, Q.stone); B.box(x, h + .1, z, .55, 1.8, .55, Q.stoneD); last = [x, h, z]; if (z % 4 === 0) bush(x + 1.3, z + 1, .7, [Q.green, Q.green2, Q.green3][z / 4 % 3 | 0], h); }
  [[Q.rock, 176], [Q.rock3, 184], [Q.rock2, 200], [Q.stoneD, 208]].forEach(([c, z], j) => { for (let k = 0; k < 9; k++) { const x = 388.6 + hash(k, j) * 2, Z = z + hash(j, k + 3) * 4 - 2; if (free(x, Z, 0)) B.cone(x, g(x, Z) - .15, Z, .55 + hash(k, z) * .4, .15, .5 + hash(z, k) * .5, 5, c, k); } });
}
/* ---------- сад под вишней ---------- */
function cherry() {
  let best = null; for (let x = 420; x < 446; x += 1.5) for (let z = 54; z < 90; z += 1.5) { let ok = true; for (let i = -4.5; ok && i <= 4.5; i += 1.5) for (let j = -3.5; ok && j <= 3.5; j += 1.75) if (!free(x + i, z + j, .6)) ok = false; if (ok) { const d = Math.hypot(x - 436, z - 78); if (!best || d < best[0]) best = [d, x, z]; } } if (!best) { G.bad.push('сад под вишней'); return; }
  const [, x, z] = best; G.cherry = [x, z]; patch([[x - 4.2, z - 3.2], [x + 4.2, z - 3.2], [x + 4.2, z + 3.2], [x - 4.2, z + 3.2]], .1, Q.green2); B.beam([x - 4.4, g(x - 4.4, z - 3.4) + .6, z - 3.4], [x + 4.4, g(x + 4.4, z - 3.4) + .6, z - 3.4], .4, Q.stone); B.face([[x - 4.4, g(x - 4.4, z - 3.4) + .8, z - 3.21], [x + 4.4, g(x + 4.4, z - 3.4) + .8, z - 3.21], [x + 4.4, g(x + 4.4, z - 3.4) - .6, z - 3.21], [x - 4.4, g(x - 4.4, z - 3.4) - .6, z - 3.21]], 0, 0, 1, Q.stone); B.face([[x - 4.4, g(x - 4.4, z - 3.4) + .8, z - 3.59], [x + 4.4, g(x + 4.4, z - 3.4) + .8, z - 3.59], [x + 4.4, g(x + 4.4, z - 3.4) - .6, z - 3.59], [x - 4.4, g(x - 4.4, z - 3.4) - .6, z - 3.59]], 0, 0, -1, Q.stone); for (let i = -3; i <= 3; i += 2) { B.box(x + i, g(x + i, z - 3) + 1, z - 3.05, .08, 1.7, .08, Q.trunk); for (const h of [.7, 1.2, 1.7]) B.box(x + i, g(x + i, z - 3) + h, z - 3, 1.6, .16, .16, Q.green3); }
  tree(x + 1, z + .4, 5.6, 2.5, Q.pink); bench(x - 2, z + 1.2, Math.PI); for (let k = 0; k < 12; k++) bush(x - 4 + k * .7, z + 2.8, .26, [Q.violet, Q.yellow, Q.pink][k % 3]);
}
/* ---------- Op der Rhum: дом престарелых на плато Рам ---------- */
function rham() {
  const top = P => Math.max(...P.map(p => g(p[0], p[1]))), one = (ax, az, bx, bz, w, n, o = {}) => wing(ax, az, bx, bz, w, { y: Math.min(top([[ax, az], [bx, bz], [(ax + bx) / 2, (az + bz) / 2]]), g((ax + bx) / 2, (az + bz) / 2) + 1), h: 10, r: 6.4, c: n % 2 ? Q.cream : Q.white, quoin: Q.ochre, trim: Q.ochre, dorm: [.32, 5.6, 1.15], chim: [-.55, .55], ...o });
  one(632.6, 173, 596.9, 187.1, 14, 1); one(589.5, 190, 554.4, 203.9, 14, 0); one(627.2, 286.1, 592.5, 300.3, 14.6, 0); one(635.9, 282.4, 670.8, 268.5, 14.2, 1); one(675.4, 268.7, 702.6, 257.9, 17.6, 0);
  const K = one(532.4, 244.6, 544.7, 275.9, 13, 1, { h: 7.6, r: 9.5, i0: 0, i1: 4.5, win: false, dorm: null, chim: [] }); for (let u = -12; u <= 12; u += 6) for (const s of [-1, 1]) arch(K, u, 2, s * 6.58, s, .8, 3); K.box(-14.5, 17.6, 0, 1.9, 3, 1.9, Q.slate2); K.cone(-14.5, 19.1, 0, 1.5, 0, 5, 8, Q.slate);
  // сад во дворе: дорожки без ступенек, клумбы, скамейки и тёплые фонари
  path(575, 232, 648, 203, 2.4); path(590, 262, 640, 242, 2.4); path(608, 219, 621, 250, 2.4); let n = 0; for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) { const x = 574 + i * 9.3 + j * 3.7, z = 240 - i * 3.7 + j * 9.3; if (![[2, 0], [-2, 0], [0, 2], [0, -2], [0, 0]].every(q => free(x + q[0], z + q[1], 1.2))) continue; const k = (i * 3 + j) % 4; n++; if (k === 0) tree(x, z, 6 + hash(i, j) * 2, 2.2, Q.green2); else if (k === 1) { patch([[x - 1.8, z - 1.2], [x + 1.8, z - 1.2], [x + 1.8, z + 1.2], [x - 1.8, z + 1.2]], .12, Q.soil); for (let q = 0; q < 8; q++) bush(x - 1.4 + q % 4 * .95, z - .6 + (q >> 2) * 1.2, .34, [Q.red, Q.yellow, Q.violet, Q.pink][(q + i) % 4]); } else if (k === 2) bench(x, z, i * .7); else lamp(x, z); } G.rham = n;
  for (const q of [[[543, 214], [548, 212], [538, 219], [530, 208], [549, 186]], [[652, 190], [650, 196], [645, 176], [657, 200], [628, 154]]]) { const e = q.find(p => free(p[0], p[1], 1)); if (e) board('Op der Rhum', e[0], e[1], e[0] < 600 ? -.4 : 1.1, 4); else G.bad.push('щит Op der Rhum'); }
}
/* ---------- Hospice civil и парк Оденталь ---------- */
function hospice() {
  const y = Math.max(g(372, -172), g(385, -165), g(360, -170)), o = { y, h: 9.6, r: 6.6, c: Q.cream, quoin: Q.ochre, trim: Q.pale, dorm: [.3, 3.7, 1], lift: true };
  const A = wing(349.3, -168.6, 377, -158.9, 10.2, { ...o, h: 10.6, r: 10.4, i0: 0, i1: 0, win: false, dorm: null }), c = A.p(-A.L / 2, 0, 0); B.cone(c[0], y - 5, c[2], 5.1, 5.1, 15.6, 8, Q.cream, Math.PI / 8 - A.ry); B.cone(c[0], y + 10.6, c[2], 5.6, 0, 10.6, 8, Q.slate, Math.PI / 8 - A.ry); for (let u = -9; u <= 11; u += 4.6) for (const s of [-1, 1]) arch(A, u, 3, s * 5.17, s, .75, 4); { const q = A.p(-A.L / 2 - .2, 21, 0); B.box(q[0], q[1] + 1, q[2], .12, 2.2, .12, Q.dark); B.box(q[0], q[1] + 1.4, q[2], .9, .12, .12, Q.dark, A.ry); }
  wing(385.3, -160.4, 398.2, -108, 15.4, { ...o, chim: [-.5, .4] }); wing(382, -134.6, 353.2, -132.4, 10, o); wing(404, -133, 450, -144, 9.6, { ...o, h: 9 }); wing(443.6, -142.5, 449.8, -119, 12, { ...o, h: 9 }); wing(402, -110, 454, -123, 7.6, { ...o, h: 9, r: 5 }); wing(412.8, -134, 416.6, -117, 12.4, { ...o, h: 9 });
  // Servior: филиал в Пфаффентале
  const S = wing(410, -277.4, 467.4, -243.4, 14.4, { y: Math.max(g(410, -277), g(438, -260)), h: 10, r: 6.2, c: Q.white, quoin: Q.ochre, trim: Q.pale, dorm: [.32, 5, 1.1], chim: [-.6, .5] }); G.servior = S.y;
  const O = [[441, -179], [404, -175], [357, -193], [325, -212], [302, -245], [285, -268], [269, -294], [278, -300], [297, -277], [314, -290], [348, -257], [400, -240], [440, -215]]; path(312, -262, 425, -190, 2.6); let n = 0; for (let i = 0; i < 16; i++) { const x = 312 + i * 7.5, z = -262 + i * 4.8; for (const s of [-1, 1]) { const X = x + s * 2.7, Z = z - s * 4.2; if (!inside(X, Z, O) || !free(X, Z, 1.8)) continue; n++; if (i % 4 === 2) { bench(x + s * 1, z - s * 1.7, s > 0 ? -.57 : 2.57); lamp(X - s * .8, Z + s * 1.4); } else tree(X, Z, 6.4 + hash(i, s) * 1.6, 2.1, i % 3 ? Q.green : Q.green2); } } G.odendahl = n;
  let ok = false; for (const [x, z] of [[368, -178], [345, -186], [402, -172], [336, -176], [330, -165]]) if (!ok && free(x, z, .5)) { board('Hospice civil', x, z, 2.8, 3.6); ok = true; } for (const [x, z] of [[400, -262], [398, -280], [476, -240]]) if (free(x, z, .5)) { board('Servior', x, z, -.5, 2.6); break; }
}
/* ---------- сады у Альзетты: Klouschtergaart, виноградник, фруктовый сад ---------- */
function gardens() {
  const K = [[500, 21], [472, 34], [457, 43], [444, 51], [436, 57], [430.5, 63], [409, 45], [424, 32.5], [432, 26], [490, -3]], ux = .905, uz = -.425; let beds = 0;
  for (let i = -1; i < 12; i++) for (let j = 0; j < 6; j++) { const x = 428 + i * 6.6 * ux + j * 4.2 * .425, z = 34 + i * 6.6 * uz + j * 4.2 * .905, at = (u, v) => [x + ux * u - uz * v, z + uz * u + ux * v], P = [at(-2.6, -1.3), at(2.6, -1.3), at(2.6, 1.3), at(-2.6, 1.3)]; if (!P.every(p => inside(p[0], p[1], K) && free(p[0], p[1], .8))) continue; beds++; patch([at(-3.2, -2), at(3.2, -2), at(3.2, 2), at(-3.2, 2)], .06, Q.gravel); patch(P, .16, Q.soil); for (let e = 0; e < 4; e++) { const p = P[e], q = P[(e + 1) % 4]; B.beam([p[0], g(...p) + .2, p[1]], [q[0], g(...q) + .2, q[1]], .28, Q.green3); } const k = (i * 5 + j * 3 + 20) % 5; for (const v of [-.7, 0, .7]) for (let u = -2; u <= 2; u += .8) { const p = at(u, v); bush(p[0], p[1], k === 4 ? .22 : .27, [Q.green2, Q.violet, Q.green, Q.yellow, Q.red][k], g(...p) + .14); } }
  G.beds = beds; // виноградник под скалой
  const V = [[518, -1], [501, 6], [495, 8], [490, -3], [501, -9], [517, -16], [523, -3]]; let vines = 0; for (let j = -7; j <= 7; j++) { let prev = null; for (let t = -18; t <= 18; t += 1.6) { const x = 506 + t * .92 + j * 2 * .39, z = -3 - t * .39 + j * 2 * .92; if (!inside(x, z, V) || !free(x, z, .5)) { prev = null; continue; } const y = g(x, z); B.box(x, y + .6, z, .07, 1.4, .07, Q.trunk); bush(x, z, .42, vines % 3 ? Q.green : Q.green3, y + .75); if (prev) B.beam([prev[0], prev[1] + 1.15, prev[2]], [x, y + 1.15, z], .03, Q.steel); prev = [x, y, z]; vines++; } } G.vines = vines;
  // яблони на другом берегу
  const A = [[409, 45], [388, 73], [361, 96], [352, 115], [379, 131], [388, 112], [395, 101], [430, 63]]; let ap = 0; for (let x = 350; x < 432; x += 7) for (let z = 45; z < 132; z += 7) { const X = x + (z % 14 ? 3 : 0); if (!inside(X, z, A) || !free(X, z, 2.2) || G.cherry && Math.hypot(X - G.cherry[0], z - G.cherry[1]) < 8.5) continue; ap++; tree(X, z, 3.9, 1.7, ap % 2 ? Q.green2 : Q.green); const y = g(X, z); for (let k = 0; k < 5; k++) { const a = k * 1.26 + X; B.box(X + Math.sin(a) * 1.55, y + 2.1 + k % 3 * .25, z + Math.cos(a) * 1.55, .2, .2, .2, Q.red); } } G.apples = ap;
  for (const [x, z, a] of [[434, 30, 2.7], [452, 21, 2.7], [470, 13, 2.7], [447, 48, -.4], [466, 36, -.4]]) { bench(x, z, a); lamp(x + 1.6, z - .7); } board('Klouschtergaart', 440, 28, -.44, 3.6);
}

/* ---------- автобус без водителя ---------- */
const LEN = 4.75, WID = 2.05;
const R = { x: [], y: [], z: [], n: 0, ds: 1 };
/* путь по улицам: имена улиц и точки, номера дорог при пересборке карты могут измениться */
function route() {
  const N = ['Rue du Pont', 'Rue Saint-Mathieu', 'Val des Bons-Malades'], A = [95, -466], E = [234, -1019], id = (x, z) => Math.round(x * 2) + ',' + Math.round(z * 2), Gx = new Map(), P = new Map(), link = (a, b, l) => { const L = Gx.get(a); L ? L.push([b, l]) : Gx.set(a, [[b, l]]); };
  for (let w = 0; w < MAP.wayLen.length; w++) if (N.includes(MAP.names[MAP.wayName[w]]) && !(MAP.wayF[w] & 1)) for (let i = MAP.start[w]; i < MAP.start[w + 1]; i++) { const a = id(MAP.X[i], MAP.Z[i]); P.set(a, [MAP.X[i], MAP.Z[i], MAP.wayW[w] / 20]); if (i > MAP.start[w]) { const b = id(MAP.X[i - 1], MAP.Z[i - 1]), l = Math.hypot(MAP.X[i] - MAP.X[i - 1], MAP.Z[i] - MAP.Z[i - 1]); link(a, b, l); link(b, a, l); } }
  const near = q => { let m = 40, r = null; for (const [k, p] of P) { const d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (d < m && Gx.has(k)) { m = d; r = k; } } return r; }, a = near(A), e = near(E); if (!a || !e) return false; const D = new Map([[a, 0]]), F = new Map(), done = new Set(); for (;;) { let c = null, m = 1e9; for (const [k, d] of D) if (!done.has(k) && d < m) { m = d; c = k; } if (!c) return false; if (c === e) break; done.add(c); for (const [b, l] of Gx.get(c)) if (m + l < (D.get(b) ?? 1e9)) { D.set(b, m + l); F.set(b, c); } }
  const L = []; for (let k = e; k; k = F.get(k)) L.unshift(P.get(k)); let s = 0, y = null; const hw = []; for (let i = 0; i < L.length - 1; i++) { const p = L[i], q = L[i + 1], l = Math.hypot(q[0] - p[0], q[1] - p[1]); for (; s < l; s += 1) { const t = s / l; R.x.push(lerp(p[0], q[0], t)); R.z.push(lerp(p[1], q[1], t)); hw.push(Math.min(p[2], q[2])); } s -= l; }
  R.n = R.x.length; const sm = (A, k) => { for (let r = 0; r < k; r++) { const o = A.slice(); for (let i = 1; i < A.length - 1; i++) A[i] = (o[i - 1] + o[i] * 2 + o[i + 1]) / 4; } }; sm(R.x, 24); sm(R.z, 24); R.o = hw.map(h => clamp(h / 2, 1, 1.55)); sm(R.o, 40); for (let i = 0; i < R.n; i++) { const u = MAP.surface(R.x[i], R.z[i], y ?? g(R.x[i], R.z[i])); y = u.y; R.y.push(y + .13); } sm(R.y, 3);
  // у домов и на узких поворотах прижимаемся к середине улицы: сдвиг свой для каждого направления
  const O = R.o; R.o = [1, -1].map(d => { const A = O.slice(); for (let i = 0; i < R.n; i++) for (let k = 0; k < 12; k++) { let hit = false; for (const e of [-2.4, 0, 2.4]) { const p = pt(i + e, d * (A[i] + WID / 2 + .25)); if (MAP.buildingAt(p[0], p[2]) >= 0) hit = true; } if (!hit) break; A[i] -= .15; } const B = A.map((v, i) => Math.min(...A.slice(Math.max(0, i - 3), i + 4))); sm(B, 6); return B; }); return true;
}
/* точка пути: s — метры от лифта, o — сдвиг вправо по ходу к кладбищу */
function pt(s, o) { const f = clamp(s, 0, R.n - 1.001), i = f | 0, t = f - i, a = clamp(f - 3.5, 0, R.n - 1.001), b = clamp(f + 3.5, 0, R.n - 1.001), at1 = (A, v) => lerp(A[v | 0], A[(v | 0) + 1], v - (v | 0)), dx = at1(R.x, b) - at1(R.x, a), dz = at1(R.z, b) - at1(R.z, a), l = Math.hypot(dx, dz) || 1; return [lerp(R.x[i], R.x[i + 1], t) - dz / l * o, lerp(R.y[i], R.y[i + 1], t), lerp(R.z[i], R.z[i + 1], t) + dx / l * o]; }
function pod() {
  const root = new T3.Group(), S = new Buf(), L = new Buf(), w = rgb('#f3f5f4'), t = rgb('#1f8f86'), d = rgb('#20272b'), gl = rgb('#3d5560'), H = LEN / 2, X = WID / 2, st = rgb('#3f7f8a');
  // кузов одинаковый с двух сторон: разворачиваться ему не нужно
  S.box(0, .42, 0, WID, .34, LEN - .5, d); S.box(0, .76, 0, WID, .5, LEN - .24, w); S.box(0, .98, 0, WID + .02, .1, LEN - .22, t); S.box(0, 2.5, 0, WID - .06, .2, LEN - .7, w); S.box(0, 2.64, 0, WID - .4, .1, LEN - 1.2, w); S.box(0, .5, 0, WID - .2, .06, LEN - .6, rgb('#8b9296'));
  for (const s of [-1, 1]) { const z = s * H; S.face([[-X, .36, z * .9], [X, .36, z * .9], [X, 1.02, z], [-X, 1.02, z]], 0, -.2, s, w); S.face([[-X, 1.02, z], [X, 1.02, z], [X, 1.02, z * .9], [-X, 1.02, z * .9]], 0, 1, 0, d); L.face([[-X + .1, 1.02, z * .995], [X - .1, 1.02, z * .995], [X - .16, 2.42, z * .87], [-X + .16, 2.42, z * .87]], 0, .1, s, gl); S.face([[-X, 2.4, z * .875], [X, 2.4, z * .875], [X - .2, 2.62, z * .74], [-X + .2, 2.62, z * .74]], 0, .6, s, w); for (const u of [-1, 1]) { S.beam([u * (X - .05), 1.02, z * .985], [u * (X - .08), 2.45, z * .86], .1, w); S.box(u * (X - .3), 2.76, z * .72, .16, .14, .16, d); } S.box(0, .62, z * .985, .3, .18, .12, d); }
  for (const s of [-1, 1]) { const x = s * (X - .02); for (const z of [-1.52, -.72, .72, 1.52]) S.box(x, 1.72, z, .07, 1.4, .09, w); for (const [a, b] of [[-2.05, -1.55], [-1.5, -.75], [.75, 1.5], [1.55, 2.05]]) L.box(x, 1.72, (a + b) / 2, .03, 1.36, b - a, gl); for (const z of [-1.45, 1.45]) S.box(s * (X + .005), .5, z, .02, .44, .92, d); }
  // салон: два дивана лицом друг к другу, поручни, сотрудник и два пассажира
  for (const s of [-1, 1]) { S.box(0, .82, s * 1.75, 1.75, .46, .5, st); S.box(0, 1.3, s * 1.98, 1.75, .56, .12, st); S.box(.75, 1.5, s * .8, .035, 1.9, .035, rgb('#e4b93c')); } const man = (x, y, z, c, sit) => { if (!sit) { S.box(x, y + .4, z, .3, .8, .22, d); y += .4; } S.box(x, y + .7, z, .4, .6, .26, c); S.cone(x, y + 1.03, z, .11, .1, .26, 7, rgb('#d9a684')); S.cone(x, y + 1.2, z, .125, .06, .12, 7, rgb('#4a3528')); }; man(-.6, .53, .35, t); man(.35, .75, 1.68, rgb('#b5483c'), true); man(-.4, .75, -1.68, rgb('#d8c07a'), true);
  const mk = (b, m) => { const o = new T3.Mesh(b.geo(), m); o.castShadow = m === CITY.mat.solid; o.receiveShadow = true; root.add(o); return o; }; mk(S, CITY.mat.solid); { const c = L.c; for (let i = 3; i < c.length; i += 4) c[i] = 255; } G.glass ||= new T3.MeshPhongMaterial({ vertexColors: true, transparent: true, opacity: .42, shininess: 90, specular: '#a8c4cc', side: T3.DoubleSide, depthWrite: false }); mk(L, G.glass);
  const doors = []; for (const s of [-1, 1]) for (const e of [-1, 1]) { const D = new Buf(); D.box(s * (X + .01), 1.42, e * .35, .05, 1.96, .68, w); D.box(s * (X + .03), 1.62, e * .35, .04, 1.25, .52, gl); const m = mk(D, CITY.mat.solid); doors.push([m, s, e]); }
  const wheels = []; const T = new Buf(); T.box(0, 0, 0, .2, .3, .3, rgb('#aab1b5')); for (let k = 0; k < 10; k++) { const a = k / 10 * 6.2832; T.box(0, Math.sin(a) * .25, Math.cos(a) * .25, .22, .14, .2, d, 0); } const tg = T.geo(); for (const x of [-X + .1, X - .1]) for (const z of [-1.45, 1.45]) { const o = new T3.Mesh(tg, CITY.mat.solid); o.position.set(x, .32, z); root.add(o); wheels.push(o); }
  const lamps = [-1, 1].map(s => [-1, 1].map(u => { const m = new T3.MeshBasicMaterial({ color: '#ffffff' }), o = new T3.Mesh(new T3.PlaneGeometry(.34, .12), m); o.position.set(u * .72, .86, s * (H + .012)); o.rotation.y = s > 0 ? 0 : Math.PI; root.add(o); return m; })), ind = [-1, 1].map(u => { const m = new T3.MeshBasicMaterial({ color: '#5a3a10' }); for (const s of [-1, 1]) { const o = new T3.Mesh(new T3.PlaneGeometry(.12, .1), m); o.position.set(u * .94, .7, s * (H - .06)); o.rotation.y = s > 0 ? 0 : Math.PI; root.add(o); } return m; });
  for (const s of [-1, 1]) root.add(label('Ruvo · ouni Chauffer', s * (X + .02), .78, -1.4, s * Math.PI / 2, 1.35, .17, '#f3f5f4', '#1f8f86')); const sg = {}; for (const [k, tx] of [['a', 'Siechenhaff'], ['b', 'Panorama-Lift']]) sg[k] = [-1, 1].map(s => { const o = label(tx, 0, 2.5, s * (H * .835), s > 0 ? 0 : Math.PI, 1.3, .2, '#10161a', '#ffb12e'); o.material.emissiveIntensity = .9; root.add(o); return o; });
  return { root, doors, wheels, lamps, ind, sg, rot: 0 };
}
/* остановка: столбик с названием */
function halt(name, s, side) { const p = pt(s, side * (R.o[0][Math.round(clamp(s, 0, R.n - 1))] + 2.6)), q = pt(s, 0), a = Math.atan2(q[0] - p[0], q[2] - p[2]); let [x, , z] = p; for (let k = 0; k < 9 && !free(x, z, .3); k++) { x -= Math.sin(a) * .3; z -= Math.cos(a) * .3; } if (!free(x, z, .15)) { G.bad.push('остановка ' + name); return; } const y = MAP.surface(x, z, q[1]).y + .1, B = new Buf(); B.box(x, y + 1.3, z, .09, 2.6, .09, Q.dark); B.box(x, y + 2.3, z, 1.5, .5, .07, Q.dark, a); const o = new T3.Mesh(B.geo(), CITY.mat.solid); o.castShadow = true; scene.add(o); for (const r of [0, Math.PI]) scene.add(label(name, x + Math.sin(a + r) * .045, y + 2.3, z + Math.cos(a + r) * .045, a + r, 1.44, .44, '#1f8f86', '#ffffff')); }
G.start = function () {
  if (!route()) { G.bad.push('маршрут не найден'); return; } const E = R.n - 4; let h = 0, hd = 1e9; for (let i = 0; i < R.n; i++) { const d = Math.hypot(R.x[i] - 172, R.z[i] + 834); if (d < hd) { hd = d; h = i; } } G.stops = [['Panorama-Lift', 4], ['Funiculaire', h], ['Siechenhaff', E]]; for (const [n, s] of G.stops) for (const d of [1, -1]) if (!(s < 9 && d > 0) && !(s > E - 5 && d < 0) || G.stops.length < 3) halt(n, s + (s < 9 ? 3 : 0), d);
  // светофоры на пути
  R.sig = []; for (const q of TRAFFIC.sigs.values()) { let b = -1, m = 7; for (let i = 0; i < R.n; i++) { const d = Math.hypot(R.x[i] - q[0], R.z[i] - q[1]); if (d < m) { m = d; b = i; } } if (b > 0) R.sig.push([b, q]); }
  for (const [s, dir, k] of [[4, 1, 0], [E, -1, 2]]) { const m = pod(); scene.add(m.root); G.cars.push({ m, s, dir, o: dir * R.o[dir > 0 ? 0 : 1][s | 0], v: 0, a: 0, wait: 6, at: k, door: 0, x: R.x[s | 0], z: R.z[s | 0], id: 2, pod: true, held: 0, tk: { r: 1, v: 0, turn: 0, J: null, jw: 0 } }); }
  // корпуса автобусов видят остальные машины: дописываем их к общему списку препятствий
  const solid = TRAFFIC.solid; TRAFFIC.solid = function (x, z) { solid.call(TRAFFIC, x, z); const V = TRAFFIC.V; for (const c of G.cars) { if (Math.abs(c.x - x) > 700 || Math.abs(c.z - z) > 700) continue; TRAFFIC.addBox(c.x, c.z, c.a, LEN / 2, WID / 2, c); if (V) { const k = Math.floor(c.x / 24) * 10007 + Math.floor(c.z / 24), A = V.get(k); if (!A) V.set(k, [c.x, c.z, c.a, c, 2.6]); else if (!A.includes(c)) A.push(c.x, c.z, c.a, c, 2.6); } } };
};
function drive(c, dt, near) {
  const E = G.stops[2][1], f = c.dir; if (c.wait > 0) { c.wait -= dt; c.v = 0; c.door = damp(c.door, c.wait > 1.4 ? 1 : 0, 4, dt); if (c.wait <= 0) { c.door = 0; if (c.at === 2) c.dir = -1; if (c.at === 0) c.dir = 1; c.at += c.dir; } return; }
  // перекрёстки: занимаем место в общей очереди вместе с машинами и автобусами
  const tk = c.tk; tk.v = c.v;
  let lim = 5.6; const to = Math.abs(G.stops[c.at][1] - c.s); { const i = clamp(Math.round(c.s + f * 5), 2, R.n - 3) | 0, t = Math.abs(wrap(Math.atan2(R.x[i + 2] - R.x[i], R.z[i + 2] - R.z[i]) - Math.atan2(R.x[i] - R.x[i - 2], R.z[i] - R.z[i - 2]))); if (t > .12) lim = Math.max(2, 5.6 - t * 9); }
  lim = Math.min(lim, Math.sqrt(2 * 1.1 * Math.max(0, to - .15))); if (to < .35) { c.wait = 8; c.v = 0; return; }
  if (!near) { tk.J = null; tk.jw = 0; } else {
    const sn = Math.sin(c.a), cs = Math.cos(c.a); let d = 99; for (let q = .3; q < 15 && d > 90; q += .7) for (const l of [0, .85, -.85]) { const p = pt(c.s + f * (LEN / 2 + q), c.o); { const o = TRAFFIC.hit(p[0] + cs * l, p[2] - sn * l, c, .1); if (o) { d = q; c.by = o; break; } } } if (d < 90) lim = Math.min(lim, Math.sqrt(2 * 1.8 * Math.max(0, d - 1.6)));
    for (const [X, Z] of window.PEOPLE && PEOPLE.onRoad || []) { const dx = X - c.x, dz = Z - c.z, h = dx * sn + dz * cs - LEN / 2; if (h > -.4 && h < 14 && Math.abs(dx * cs - dz * sn) < (c.held > 4 ? 1.35 : 2)) { const l = Math.sqrt(2 * 1.8 * Math.max(0, h - (c.held > 4 ? 1 : 1.8))); if (l < lim) { lim = l; c.by = 'пешеход'; } } }
    for (const [s, q] of R.sig) { const h = (s - c.s) * f - LEN / 2 - 3.4; if (h > -1 && h < 30) { const l = TRAFFIC.green(q[0], q[1], c.a); if (l === 0 || l === 1 && h > c.v * c.v / 3) c.by = 'светофор', lim = Math.min(lim, Math.sqrt(2 * 1.6 * Math.max(0, h))); } } 
    if (!R.J && TRAFFIC.JL && TRAFFIC.JL.length) { R.J = []; for (const J of TRAFFIC.JL) { let a = -1, b = -1; for (let i = 0; i < R.n; i++) if (Math.hypot(R.x[i] - J.x, R.z[i] - J.z) < J.r && Math.abs(R.y[i] - J.y) < 4) { if (a < 0) a = i; b = i; } if (a >= 0) R.J.push([a, b, J]); } }
    if (tk.J) { const q = (R.J || []).find(q => q[2] === tk.J); if (!q || (c.s - (f > 0 ? q[1] : q[0])) * f > LEN / 2) { tk.J = null; tk.jw = 0; } }
    let nj = null, nh = 1e9; for (const q of R.J || []) { const h = ((f > 0 ? q[0] : q[1]) - c.s) * f - LEN / 2 - .6; if (q[2] !== tk.J && h > -1.5 && h < nh) { nh = h; nj = q[2]; } } if (nj && nh < c.v * c.v / 2.4 + 2.5 && !TRAFFIC.enter(nj, tk, c.a, tk.jw || 0)) { TRAFFIC.waitAt(nj, tk, c.a, dt); lim = Math.min(lim, Math.sqrt(2 * 1.6 * Math.max(0, nh))); }
    c.held = lim < .2 && to > 1 ? c.held + dt : 0;
    // затор: стоящая вплотную машина уходит, как это уже сделано у автобусов
    if (d < 3 && c.held > 7 && c.by && c.by.ty !== undefined && Math.abs(c.by.v || 0) < .4) { c.by.gone = true; c.held = 3; }
  }
  c.v = c.v < lim ? Math.min(lim, c.v + 1 * dt) : Math.max(lim, c.v - 4 * dt); c.s = clamp(c.s + f * c.v * dt, 1, R.n - 2); const t = f * R.o[f > 0 ? 0 : 1][clamp(c.s | 0, 0, R.n - 1)], m = c.v * dt * .13; c.o += clamp(t - c.o, -m, m);
}
G.update = function (dt, x, z) {
  if (bulbs.on) { const N = CITY.uni.uNight.value; bulbs.on.emissiveIntensity = N * 1.6; } G.t = (G.t || 0) + dt;
  for (const c of G.cars) {
    const far = Math.hypot(c.x - x, c.z - z), near = far < 600; drive(c, dt, near); const p = pt(c.s, c.o), u = pt(c.s + 1.4, c.o), w = pt(c.s - 1.4, c.o); const tilt = Math.atan2(u[1] - w[1], Math.hypot(u[0] - w[0], u[2] - w[2])), ox = c.x, oz = c.z; c.x = p[0]; c.z = p[2]; const base = Math.atan2(u[0] - w[0], u[2] - w[2]); c.a = c.dir > 0 ? base : wrap(base + Math.PI);
    const r = c.m.root; r.visible = near; if (!near) continue; r.position.set(p[0], p[1] - .02, p[2]); r.rotation.set(-tilt, base, 0, 'YXZ'); c.m.rot += c.dir * c.v * dt / .32; for (const o of c.m.wheels) o.rotation.x = c.m.rot; const side = -c.dir; for (const [o, s, e] of c.m.doors) { const k = s === side ? c.door : 0; o.position.set(s * k * .09, 0, e * k * .62); }
    const N = CITY.uni.uNight.value, W1 = c.dir > 0 ? 1 : 0; c.m.lamps.forEach((L, k) => L.forEach(m => k === W1 ? m.color.setRGB(1, 1, .92) : m.color.setRGB(c.v < .2 ? 1 : .45 + N * .2, .05, .04))); const bl = c.wait > 0 && (G.t * 1.5 | 0) % 2; c.m.ind.forEach(m => m.color.set(bl ? '#ffa01e' : '#5a3a10')); for (const o of c.m.sg.a) o.visible = c.dir > 0; for (const o of c.m.sg.b) o.visible = c.dir < 0;
  }
};
/* точки внутри домов, которые заменены */
G.replace = [[405, 205], [450, 162], [690, 263], [650, 275], [610, 293], [538, 260], [615, 180], [572, 197], [438, -260], [388, -145]];
G.init = function (sc) {
  scene = sc; B = new Buf(); W = new Buf(); for (const [x, z] of G.replace) { const b = MAP.buildingAt(x, z); if (b < 0) { G.bad.push('дом ' + x + ',' + z); continue; } CITY.custom.add(b); if (CITY.lift) CITY.lift.delete(b); }
  for (const [n, f] of [['музей', museum], ['вишня', cherry], ['Рам', rham], ['хоспис', hospice], ['сады', gardens]]) try { f(); } catch (e) { console.error('grund', n, e); }
  for (const [b, m] of [[B, CITY.mat.solid], [W, CITY.mat.wall]]) { const o = new T3.Mesh(b.geo(), m); o.castShadow = o.receiveShadow = true; o.matrixAutoUpdate = false; scene.add(o); }
  if (bulbs.length) { const m = new T3.MeshLambertMaterial({ color: '#fff3d6', emissive: '#ffcf7a', emissiveIntensity: 0 }), o = new T3.InstancedMesh(new T3.CylinderGeometry(.2, .14, .5, 6), m, bulbs.length), M = new T3.Matrix4(); bulbs.forEach((p, i) => o.setMatrixAt(i, M.makeTranslation(...p))); o.frustumCulled = false; scene.add(o); bulbs.on = m; }
  G.tri = (B.i.length + W.i.length) / 3; G.lamps = bulbs.length;
};
})();
