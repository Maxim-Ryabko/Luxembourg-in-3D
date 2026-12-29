/* Детали улиц и дворов: деревья, сады с заборами, скамейки, урны, террасы кафе, навесы магазинов, контейнеры, часы.
   PROPS.init(scene) один раз после CITY.init, PLACES.build, HUBS.init и CITY.index; PROPS.tile(i, j) даёт группу квадрата 500×500 м или null.
   Всё расставлено без случайности: одно и то же место всегда выглядит одинаково */
'use strict';
window.PROPS = (() => {
  const PAD = 20, N = TILE + PAD * 2, R = new Uint8Array(N * N);            // сетка 1×1 м вокруг квадрата
  const ROAD = 1, HOUSE = 2, WALK = 4, TAKEN = 8, YARD = 16, FENCE = 32, SOLID = ROAD | HOUSE | TAKEN;
  const BAD = new Set(['outside', 'water', 'runway', 'apron', 'rail', 'pitch', 'farm']), MAXTRI = 39700, TREETRI = 36;
  const Q = {}, PAL = {
    wood: '#8a6240', woodD: '#65452d', fence: '#a07a52', white: '#ece9e0', steel: '#8b9298', dark: '#33393f', green: '#2f5b46', stone: '#b9b0a0', soil: '#6a5342', slab: '#c4bcad', grey: '#777d82',
    hedge: '#4c7a3a', hedge2: '#5c8a42', hedge3: '#3f6b38', bush: '#6a9a4a', thuja: '#3c6a42', binG: '#4b5157', binB: '#2f66a8', binGr: '#3f7d46', binBr: '#7a5434', binY: '#e0b52c', poster1: '#d94f45', poster2: '#3f86c4', poster3: '#edb23a',
    chair: '#7d5a3a', chairW: '#d9d4c8', chairR: '#a63d35', um1: '#f0e6cf', um2: '#a9332f', um3: '#2f5f52', um4: '#e8e4da', um5: '#c9853a', fl1: '#d8486a', fl2: '#e9b93a', fl3: '#f1ede6', fl4: '#9a63b8', fl5: '#e2673a', tramp: '#2c3f58', trampB: '#3b7fc4', water: '#63b4cf', cloth: '#dfe6ec', glass: '#4b6475', lawn: '#97c074', plaza: '#d9cdb8', bike: '#2f6fb0', bike2: '#b03a34', bike3: '#3d4146', face: '#f4f1e6',
    aw1: '#a8352f', aw2: '#2f5f52', aw3: '#e9dfc8', aw4: '#28476e', aw5: '#c98a35', aw6: '#5b3a4e', sg1: '#26323c', sg2: '#7a2f2b', sg3: '#e6dcc6', sg4: '#2f5145', sg5: '#34507a', sg6: '#b9853c'
  };
  const LEAF = ['#5f9a45', '#6fa84e', '#548f42', '#7fae56', '#86a84a', '#4f8a4a'], AUT = ['#a9b04a', '#9c5a48'];
  let B, T, x0, z0, rails, solid, leafCols, treeGeo, trees, cnt, tri = 0, log = null;
  const at = (x, z) => R[(Math.floor(z - z0) + PAD) * N + Math.floor(x - x0) + PAD];
  const mark = (x, z, r, f) => { const a = Math.max(0, Math.floor(x - r - x0) + PAD), b = Math.min(N - 1, Math.floor(x + r - x0) + PAD), c = Math.max(0, Math.floor(z - r - z0) + PAD), d = Math.min(N - 1, Math.floor(z + r - z0) + PAD); for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) { const u = i + .5 - PAD + x0 - x, v = j + .5 - PAD + z0 - z; if (u * u + v * v <= r * r + .5) R[j * N + i] |= f; } };
  const mine = (x, z) => x >= x0 && z >= z0 && x < x0 + TILE && z < z0 + TILE;

  /* ---------- точные проверки ---------- */
  const gk = (x, z) => Math.floor(x / 40) * 10007 + Math.floor(z / 40);
  function road(x, z, m) {   // как MAP.roadsAt(x, z, m).length, но без списка; у трамвая запас больше: там мачты
    const L = MAP.grid.get(gk(x, z)); if (!L) return false; const X = MAP.X, Z = MAP.Z;
    for (const s of L) { const a = MAP.segA[s], w = MAP.segW[s], ax = X[a], az = Z[a], bx = X[a + 1] - ax, bz = Z[a + 1] - az, q = ((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz || 1), t = q < 0 ? 0 : q > 1 ? 1 : q, dx = x - ax - bx * t, dz = z - az - bz * t, h = MAP.wayW[w] / 20 + (MAP.wayCls[w] === 10 ? Math.max(m, 1.6) : m); if (dx * dx + dz * dz < h * h) return true; }
    return false;
  }
  function rail(x, z, m) { const L = rails.get(gk(x, z)); if (!L) return false; for (let k = 0; k < L.length; k += 4) { const ax = L[k], az = L[k + 1], bx = L[k + 2] - ax, bz = L[k + 3] - az, t = clamp(((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz || 1), 0, 1); if (Math.hypot(x - ax - bx * t, z - az - bz * t) < m) return true; } return false; }
  function house(x, z) {
    const L = MAP.bGrid.get(gk(x, z)); if (!L) return false; const P = MAP.bXZ, X = x * 4, Z = z * 4;
    for (const b of L) { let r = false; const s = MAP.bStart[b], e = MAP.bStart[b + 1]; for (let i = s, j = e - 1; i < e; j = i++) { const zi = P[2 * i + 1], zj = P[2 * j + 1]; if ((zi > Z) !== (zj > Z) && X < (P[2 * j] - P[2 * i]) * (Z - zi) / (zj - zi) + P[2 * i]) r = !r; } if (r) return true; }
    return false;
  }
  const model = (x, z) => solid.has(Math.floor(x / 2) * 20011 + Math.floor(z / 2));
  const ok = (x, z, m = .8) => mine(x, z) && !road(x, z, m) && !house(x, z) && !rail(x, z, 3.9) && !model(x, z) && !BAD.has(MAP.landAt(x, z));
  /* свободен ли прямоугольник w×d, повёрнутый на ry; bits — что ещё мешает */
  function fit(x, z, ry, w, d, bits = SOLID, m = .8) {
    if (!mine(x, z) || at(x, z) & bits) return false; const s = Math.sin(ry), k = Math.cos(ry), nu = Math.max(1, Math.ceil(w / 1.4)), nv = Math.max(1, Math.ceil(d / 1.4)), P = [];
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const u = (i / nu - .5) * w, v = (j / nv - .5) * d, px = x + u * k + v * s, pz = z - u * s + v * k; if (!mine(px, pz) || at(px, pz) & bits & ~(HOUSE | ROAD)) return false; P.push(px, pz); }
    for (let i = 0; i < P.length; i += 2) if (!ok(P[i], P[i + 1], m)) return false; return true;
  }
  function take(x, z, ry, w, d, f = TAKEN) { const s = Math.sin(ry), k = Math.cos(ry); for (let u = -w / 2; u <= w / 2 + .01; u += Math.min(1, w)) for (let v = -d / 2; v <= d / 2 + .01; v += Math.min(1, d)) mark(x + u * k + v * s, z - u * s + v * k, .4, f); }

  /* ---------- рисование в местных осях: u вдоль, v вперёд (sin ry, cos ry), h от земли ---------- */
  let fx, fy, fz, fs, fk, fr;
  const frame = (x, z, ry, y = MAP.ground(x, z)) => { fx = x; fz = z; fy = y; fr = ry; fs = Math.sin(ry); fk = Math.cos(ry); };
  function quad(ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz, c) {
    const ux = bx - ax, uy = by - ay, uz = bz - az, vx = dx - ax, vy = dy - ay, vz = dz - az; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = 127 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1); nx *= l; ny *= l; nz *= l;
    const s = B.v, r = c[0], g = c[1], b = c[2]; B.p.push(ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz); B.n.push(nx, ny, nz, nx, ny, nz, nx, ny, nz, nx, ny, nz); B.c.push(r, g, b, 0, r, g, b, 0, r, g, b, 0, r, g, b, 0); B.u.push(0, -9, 0, -9, 0, -9, 0, -9); B.i.push(s, s + 1, s + 2, s, s + 2, s + 3); B.v = s + 4;
  }
  function tri3(ax, ay, az, bx, by, bz, cx, cy, cz, c) {
    const ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = 127 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1); nx *= l; ny *= l; nz *= l;
    const s = B.v, r = c[0], g = c[1], b = c[2]; B.p.push(ax, ay, az, bx, by, bz, cx, cy, cz); B.n.push(nx, ny, nz, nx, ny, nz, nx, ny, nz); B.c.push(r, g, b, 0, r, g, b, 0, r, g, b, 0); B.u.push(0, -9, 0, -9, 0, -9); B.i.push(s, s + 1, s + 2); B.v = s + 3;
  }
  const lq = (a, b, c, d, col) => { const X = p => fx + p[0] * fk + p[2] * fs, Z = p => fz - p[0] * fs + p[2] * fk; quad(X(a), fy + a[1], Z(a), X(b), fy + b[1], Z(b), X(c), fy + c[1], Z(c), X(d), fy + d[1], Z(d), col); };
  /* брусок без дна: (u, v) центр, h низ */
  function bx(u, h, v, w, t, d, c, thin) {
    const a = w / 2, b = d / 2, y = fy + h, Y = y + t, X = (i, j) => fx + (u + i * a) * fk + (v + j * b) * fs, Z = (i, j) => fz - (u + i * a) * fs + (v + j * b) * fk;
    const x1 = X(-1, 1), z1 = Z(-1, 1), x2 = X(1, 1), z2 = Z(1, 1), x3 = X(1, -1), z3 = Z(1, -1), x4 = X(-1, -1), z4 = Z(-1, -1);
    quad(x1, y, z1, x2, y, z2, x2, Y, z2, x1, Y, z1, c); quad(x3, y, z3, x4, y, z4, x4, Y, z4, x3, Y, z3, c); if (thin !== 1) { quad(x2, y, z2, x3, y, z3, x3, Y, z3, x2, Y, z2, c); quad(x4, y, z4, x1, y, z1, x1, Y, z1, x4, Y, z4, c); } if (thin !== 2) quad(x1, Y, z1, x2, Y, z2, x3, Y, z3, x4, Y, z4, c);
  }
  /* столб, конус или цилиндр */
  function cyl(u, h, v, r1, r2, t, n, c, top = true) {
    const x = fx + u * fk + v * fs, z = fz - u * fs + v * fk, y = fy + h, Y = y + t, c0 = Math.cos(fr), s0 = -Math.sin(fr); let px = x + r1 * c0, pz = z + r1 * s0, qx = x + r2 * c0, qz = z + r2 * s0;
    for (let k = 1; k <= n; k++) { const a = -k / n * 6.28319 - fr, ca = Math.cos(a), sa = Math.sin(a), ex = x + ca * r1, ez = z + sa * r1, gx = x + ca * r2, gz = z + sa * r2; if (r2 > .01) { quad(px, y, pz, ex, y, ez, gx, Y, gz, qx, Y, qz, c); if (top) tri3(x, Y, z, qx, Y, qz, gx, Y, gz, c); } else tri3(px, y, pz, ex, y, ez, x, Y, z, c); px = ex; pz = ez; qx = gx; qz = gz; }
  }
  /* куст: сплюснутый восьмигранник */
  function bush(u, v, r, h, c) { const x = fx + u * fk + v * fs, z = fz - u * fs + v * fk, y = MAP.ground(x, z), n = 5, o = hash(x, z) * 6; for (let k = 0; k < n; k++) { const a = o - k / n * 6.28319, b = o - (k + 1) / n * 6.28319, ax = x + Math.cos(a) * r, az = z + Math.sin(a) * r, ex = x + Math.cos(b) * r, ez = z + Math.sin(b) * r; quad(x + (ax - x) * .7, y - .1, z + (az - z) * .7, x + (ex - x) * .7, y - .1, z + (ez - z) * .7, ex, y + h * .5, ez, ax, y + h * .5, az, c); tri3(ax, y + h * .5, az, ex, y + h * .5, ez, x, y + h, z, c); } }
  /* стенка от точки к точке по рельефу: забор, изгородь */
  function wall(ax, az, ex, ez, h, th, c) {
    const L = Math.hypot(ex - ax, ez - az); if (L < .3) return; const nx = -(ez - az) / L * th / 2, nz = (ex - ax) / L * th / 2, y = MAP.ground(ax, az) - .15, Y = MAP.ground(ex, ez) - .15, H = h + .15;
    quad(ax + nx, y, az + nz, ex + nx, Y, ez + nz, ex + nx, Y + H, ez + nz, ax + nx, y + H, az + nz, c); quad(ex - nx, Y, ez - nz, ax - nx, y, az - nz, ax - nx, y + H, az - nz, ex - nx, Y + H, ez - nz, c);
    if (th > .15) { quad(ax + nx, y + H, az + nz, ex + nx, Y + H, ez + nz, ex - nx, Y + H, ez - nz, ax - nx, y + H, az - nz, c); quad(ax - nx, y, az - nz, ax + nx, y, az + nz, ax + nx, y + H, az + nz, ax - nx, y + H, az - nz, c); quad(ex + nx, Y, ez + nz, ex - nx, Y, ez - nz, ex - nx, Y + H, ez - nz, ex + nx, Y + H, ez + nz, c); }
  }
  /* плитка или дорожка на земле: четыре угла по рельефу */
  const pave = (P, c, up = .1) => { const y = p => MAP.ground(p[0], p[1]) + up; quad(P[0][0], y(P[0]), P[0][1], P[1][0], y(P[1]), P[1][1], P[2][0], y(P[2]), P[2][1], P[3][0], y(P[3]), P[3][1], c); };
  const note = (k, x, z) => { if (cnt) cnt[k] = (cnt[k] || 0) + 1; if (log) log.push([k, x, z]); };
  const isle = (x, z) => Math.hypot(x - 3373, z + 2670) < 24;   // островок со скульптурой: на фото голый газон
  const full = () => B.i.length / 3 + trees.length * TREETRI > MAXTRI;

  /* ---------- предметы ---------- */
  function tree(x, z, s, sy = 1, bits = SOLID, clear = 1.3) {
    if (full() || isle(x, z) || !mine(x, z) || at(x, z) & bits || !ok(x, z) || house(x + clear, z) || house(x - clear, z) || house(x, z + clear) || house(x, z - clear)) return false;
    mark(x, z, 1, TAKEN); trees.push([x, z, s, sy]); note('дерево', x, z); return true;
  }
  const put = (k, x, z, ry, w, d, bits, draw, m) => { if (full() || isle(x, z) || !fit(x, z, ry, w, d, bits, m)) return false; take(x, z, ry, w, d); frame(x, z, ry); draw(hash(x * .37, z * .91)); note(k, x, z); return true; };
  const bench = () => { bx(0, .42, .05, 1.8, .07, .46, Q.wood); bx(0, .55, -.2, 1.8, .4, .06, Q.wood); for (const u of [-.7, .7]) bx(u, 0, 0, .08, .42, .44, Q.dark); };
  const bin = r => { cyl(0, 0, 0, .24, .27, .85, 6, r > .5 ? Q.green : Q.dark, false); cyl(0, .85, 0, .29, .2, .12, 6, Q.steel); };
  const planter = r => { bx(0, 0, 0, 1.5, .5, .7, r > .5 ? Q.stone : Q.woodD); const c = [Q.fl1, Q.fl2, Q.fl3, Q.fl4, Q.fl5][Math.floor(r * 50) % 5]; bx(0, .5, 0, 1.3, .2, .5, Q.bush); bx(-.35, .7, 0, .5, .1, .4, c, 2); bx(-.35, .8, 0, .5, .01, .4, c); bx(.35, .68, .02, .5, .12, .38, c); };
  const bed = r => { bx(0, 0, 0, 2.6, .22, 1.5, Q.stone); bx(0, .22, 0, 2.3, .12, 1.2, Q.hedge2); for (let k = 0; k < 4; k++) bx(-.85 + k * .57, .34, k % 2 ? .22 : -.22, .46, .14, .6, [Q.fl1, Q.fl2, Q.fl3, Q.fl4, Q.fl5][(Math.floor(r * 40) + k) % 5]); };
  const racks = (n, bikes, r) => { for (let k = 0; k < n; k++) { const u = (k - (n - 1) / 2) * .8; bx(u, 0, -.35, .06, .8, .06, Q.steel, 2); bx(u, 0, .35, .06, .8, .06, Q.steel, 2); bx(u, .8, 0, .06, .06, .76, Q.steel); if (bikes && hash(fx + k, fz) > .6) bike(u + .22, [Q.bike, Q.bike2, Q.bike3][Math.floor(r * 30 + k) % 3]); } };
  function bike(u, c) { for (const v of [-.52, .52]) for (let k = 0; k < 6; k++) { const a = k / 6 * 6.2832, b = (k + 1) / 6 * 6.2832, r = .33, i = .27; lq([u, .34 + Math.sin(a) * r, v + Math.cos(a) * r], [u, .34 + Math.sin(b) * r, v + Math.cos(b) * r], [u, .34 + Math.sin(b) * i, v + Math.cos(b) * i], [u, .34 + Math.sin(a) * i, v + Math.cos(a) * i], Q.dark); } const f = (a, b, t) => lq([u, a[0], a[1]], [u, b[0], b[1]], [u, b[0] + t, b[1]], [u, a[0] + t, a[1]], c); f([.34, -.52], [.8, -.18], .06); f([.3, 0], [.8, .38], .06); f([.76, -.18], [.76, .4], .06); f([.3, 0], [.85, -.2], .06); bx(u, .88, -.22, .13, .05, .26, Q.dark); bx(u, .92, .42, .46, .04, .05, Q.dark); }
  const column = r => { cyl(0, 0, 0, .68, .68, .35, 8, Q.dark, false); cyl(0, .35, 0, .6, .6, 2.5, 8, Q.face, false); cyl(0, 2.85, 0, .78, .74, .18, 8, Q.green); cyl(0, 3.03, 0, .66, 0, .6, 8, Q.green); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + .3927, s = Math.sin(a), c = Math.cos(a), o = .575, w = .21; lq([s * o - c * w, .6, c * o + s * w], [s * o + c * w, .6, c * o - s * w], [s * o + c * w, 2.5, c * o - s * w], [s * o - c * w, 2.5, c * o + s * w], [Q.poster1, Q.poster2, Q.poster3, Q.sg4][(k + Math.floor(r * 40)) % 4]); } };
  const clock = () => { cyl(0, 0, 0, .16, .12, .5, 6, Q.green); cyl(0, .5, 0, .07, .06, 3, 5, Q.green, false); { const p = (k, v) => [Math.cos(k / 8 * 6.2832) * .5, 3.92 + Math.sin(k / 8 * 6.2832) * .5, v]; for (let k = 0; k < 8; k++) lq(p(k, .12), p(k + 1, .12), p(k + 1, -.12), p(k, -.12), Q.green); for (const v of [.12, -.12]) { lq(p(0, v), p(1, v), p(2, v), p(3, v), Q.green); lq(p(0, v), p(3, v), p(4, v), p(7, v), Q.green); lq(p(4, v), p(5, v), p(6, v), p(7, v), Q.green); } } for (const s of [1, -1]) { const v = s * .13, P = []; for (let k = 0; k < 8; k++) P.push([Math.cos(k / 8 * 6.2832) * .4, 3.92 + Math.sin(k / 8 * 6.2832) * .4, v]); lq(P[0], P[1], P[2], P[3], Q.face); lq(P[0], P[3], P[4], P[7], Q.face); lq(P[4], P[5], P[6], P[7], Q.face); const w = s * .15; lq([-.03, 3.92, w], [.03, 3.92, w], [.03, 4.24, w], [-.03, 4.24, w], Q.dark); lq([0, 3.89, w], [s * .22, 3.89, w], [s * .22, 3.95, w], [0, 3.95, w], Q.dark); } };
  const seat = (u, v, a, c) => { const s = Math.sin(a), k = Math.cos(a); const p = (o, h, d) => [u + s * d + k * o, h, v + k * d - s * o]; lq(p(-.21, .45, -.21), p(.21, .45, -.21), p(.21, .45, .21), p(-.21, .45, .21), c); lq(p(-.2, .45, .21), p(.2, .45, .21), p(.2, .88, .25), p(-.2, .88, .25), c); for (const o of [-.18, .18]) lq(p(o, 0, -.18), p(o, 0, .18), p(o, .45, .18), p(o, .45, -.18), Q.dark); };
  const parasol = (c, r = 1.35) => { cyl(0, 0, 0, .04, .04, 2.3, 4, Q.steel, false); cyl(0, 2.12, 0, r, 0, .55, 8, c); };
  const table = (r, um, ch, big) => { cyl(0, 0, 0, .05, .05, .72, 4, Q.dark, false); { const q = (a) => [Math.cos(a) * .44, .74, Math.sin(a) * .44]; lq(q(0), q(1.047), q(2.094), q(3.142), Q.chairW); lq(q(3.142), q(4.189), q(5.236), q(0), Q.chairW); } for (let k = 0; k < (big ? 4 : 3); k++) { const a = k * Math.PI / 2 + (r > .5 ? 0 : .2); seat(Math.sin(a) * .78, Math.cos(a) * .78, a, ch); } if (um) parasol(um); };
  const skips = r => { [Q.binG, Q.binB, Q.binGr, Q.binBr].forEach((c, k) => { if (k > 1 && hash(fx + k, fz) < .4) return; const u = (k - 1.5) * .85; bx(u, .08, 0, .7, 1, .68, c, 2); bx(u, 1.08, .02, .76, .09, .76, c); }); };
  const container = r => { const c = r > .66 ? Q.binGr : r > .33 ? Q.binB : Q.binG; bx(0, .15, 0, 1.4, 1.05, .95, c, 2); lq([-.72, 1.2, .5], [.72, 1.2, .5], [.72, 1.45, -.2], [-.72, 1.45, -.2], c); lq([-.72, 1.45, -.2], [.72, 1.45, -.2], [.72, 1.2, -.5], [-.72, 1.2, -.5], c); for (const u of [-.55, .55]) bx(u, 0, 0, .14, .16, .8, Q.dark, 2); };
  const shed = r => { const c = r > .6 ? Q.wood : r > .3 ? Q.fence : Q.grey, w = 1.2, d = 1; bx(0, -.2, 0, w * 2, 2.2, d * 2, c, 2); lq([-w - .15, 1.95, d + .15], [w + .15, 1.95, d + .15], [w + .15, 2.65, 0], [-w - .15, 2.65, 0], Q.dark); lq([w + .15, 1.95, -d - .15], [-w - .15, 1.95, -d - .15], [-w - .15, 2.65, 0], [w + .15, 2.65, 0], Q.dark); for (const s of [-1, 1]) lq([s * w, 2, -d], [s * w, 2, d], [s * w, 2.6, 0], [s * w, 2.6, 0], c); lq([-.4, 0, d + .03], [.4, 0, d + .03], [.4, 1.85, d + .03], [-.4, 1.85, d + .03], Q.woodD); };
  const trampoline = () => { cyl(0, 0, 0, 1.5, 1.5, .75, 10, Q.tramp, false); cyl(0, .75, 0, 1.55, 1.2, .06, 10, Q.trampB); cyl(0, .82, 0, 1.2, 1.2, .01, 8, Q.tramp); for (let k = 0; k < 5; k++) { const a = k / 5 * 6.2832; bx(Math.cos(a) * 1.5, .7, Math.sin(a) * 1.5, .06, 1.7, .06, Q.steel, 2); } };
  const swing = () => { for (const u of [-1.4, 1.4]) { lq([u, 0, -.8], [u, 0, -.65], [u, 2.1, .05], [u, 2.1, -.05], Q.wood); lq([u, 0, .8], [u, 0, .65], [u, 2.1, -.05], [u, 2.1, .05], Q.wood); } bx(0, 2.05, 0, 3, .1, .1, Q.wood); for (const u of [-.6, .6]) { bx(u, .5, 0, .5, .05, .22, Q.bike2); for (const o of [-.22, .22]) bx(u + o, .5, 0, .03, 1.6, .03, Q.steel, 2); } };
  const beds = r => { for (let k = 0; k < 3; k++) { const v = (k - 1) * .95; bx(0, 0, v, 2.6, .16, .7, Q.soil); bx(0, .16, v, 2.3, .22, .35, k % 2 ? Q.bush : r > .5 ? Q.hedge2 : Q.fl5); } };
  const line = () => { for (const u of [-1.6, 1.6]) bx(u, 0, 0, .08, 1.9, .08, Q.steel, 2); bx(0, 1.85, 0, 3.2, .03, .03, Q.steel); [[-1, Q.cloth, .9], [-.1, Q.fl1, .6], [.8, Q.binB, .75]].forEach(([u, c, h]) => lq([u - .32, 1.85 - h, .02], [u + .32, 1.85 - h, .02], [u + .32, 1.85, .02], [u - .32, 1.85, .02], c)); };
  const pool = () => { cyl(0, 0, 0, 1.6, 1.6, .8, 10, Q.trampB, false); cyl(0, .72, 0, 1.55, 1.55, .01, 10, Q.water); };

  /* ---------- сетка квадрата: дороги, дома, фонари, остановки, деревья главного города ---------- */
  function raster() {
    R.fill(0); const S = new Set(), H = new Set(), a0 = Math.floor((x0 - PAD) / 40), a1 = Math.floor((x0 + TILE + PAD) / 40), b0 = Math.floor((z0 - PAD) / 40), b1 = Math.floor((z0 + TILE + PAD) / 40), X = MAP.X, Z = MAP.Z;
    for (let i = a0; i <= a1; i++) for (let j = b0; j <= b1; j++) { const k = i * 10007 + j, L = MAP.grid.get(k), M = MAP.bGrid.get(k); if (L) for (const s of L) S.add(s); if (M) for (const b of M) H.add(b); }
    const ways = new Set();
    for (const s of S) { const w = MAP.segW[s], a = MAP.segA[s], c = MAP.wayCls[w], h = MAP.wayW[w] / 20, ax = X[a], az = Z[a], ex = X[a + 1], ez = Z[a + 1], L = Math.hypot(ex - ax, ez - az), n = Math.max(1, Math.ceil(L / Math.max(1, h * .6))), sw = c >= 2 && c <= 5 || c === 7; ways.add(w); if (sw) for (let q = 0; q <= n; q++) mark(lerp(ax, ex, q / n), lerp(az, ez, q / n), h + 1.9, WALK); for (let q = 0; q <= n; q++) mark(lerp(ax, ex, q / n), lerp(az, ez, q / n), h + .8, ROAD); }
    const P = MAP.bXZ, xs = [];
    for (const b of H) { const s = MAP.bStart[b], e = MAP.bStart[b + 1]; let lo = 1e9, hi = -1e9; for (let i = s; i < e; i++) { const z = P[2 * i + 1] / 4; if (z < lo) lo = z; if (z > hi) hi = z; } for (let r = Math.max(0, Math.floor(lo - z0) + PAD), re = Math.min(N - 1, Math.floor(hi - z0) + PAD); r <= re; r++) { const zz = (r + .5 - PAD + z0) * 4; xs.length = 0; for (let i = s, j = e - 1; i < e; j = i++) { const zi = P[2 * i + 1], zj = P[2 * j + 1]; if ((zi > zz) !== (zj > zz)) xs.push(((P[2 * j] - P[2 * i]) * (zz - zi) / (zj - zi) + P[2 * i]) / 4); } xs.sort((p, q) => p - q); for (let q = 0; q + 1 < xs.length; q += 2) for (let c = Math.max(0, Math.ceil(xs[q] - x0 + PAD - .5)), ce = Math.min(N - 1, Math.floor(xs[q + 1] - x0 + PAD - .5)); c <= ce; c++) R[r * N + c] |= HOUSE; } }
    for (let i = Math.floor(x0 / TILE) - 1; i <= x0 / TILE + 1; i++) for (let j = Math.floor(z0 / TILE) - 1; j <= z0 / TILE + 1; j++) {
      const k = tkey(i, j); for (const s of CITY.stops && CITY.stops.get(k) || []) mark(s.x, s.z, 6.5, TAKEN); for (const [x, z] of CITY.sigG && CITY.sigG.get(k) || []) mark(x, z, 7, TAKEN);
      const L = CITY.segT && CITY.segT.get(k); if (L) for (let q = 0; q < L.length; q += 2) { const w = L[q], a = L[q + 1], c = MAP.wayCls[w]; if (c < 2 || c > 5 || X[a] < x0 - 60 || X[a] > x0 + TILE + 60 || Z[a] < z0 - 60 || Z[a] > z0 + TILE + 60) continue; const l = Math.hypot(X[a + 1] - X[a], Z[a + 1] - Z[a]) || .1, dx = (X[a + 1] - X[a]) / l, dz = (Z[a + 1] - Z[a]) / l; for (let t = (a * 13) % 34; t < l; t += 34) { const o = ((a + Math.floor(t / 34)) % 2 ? 1 : -1) * (MAP.wayW[w] / 20 + 1.4); mark(X[a] + dx * t - dz * o, Z[a] + dz * t + dx * o, .9, TAKEN); } }
    }
    for (let x = x0 + 7; x < x0 + TILE; x += 14) for (let z = z0 + 7; z < z0 + TILE; z += 14) { const r = hash(x, z); if (r > .4) continue; const px = x + (r - .5) * 12.6, pz = z + (hash(z, x) - .5) * 12.6, k = MAP.landAt(px, pz); if (r < (k === 'park' || k === 'scrub' || k === 'cemetery' ? .4 : k === 'town' ? .16 : k === 'grass' ? .1 : k === 'paved' ? .05 : 0)) mark(px, pz, 1.3, TAKEN); }
    return ways;
  }

  /* ---------- улицы ---------- */
  function streets(ways) {
    const X = MAP.X, Z = MAP.Z;
    for (const w of ways) {
      const c = MAP.wayCls[w]; if (!(c >= 2 && c <= 5 || c === 7)) continue; const F = MAP.wayF[w]; if (F & 6) continue; const s = MAP.start[w], e = MAP.start[w + 1] - 1, h = MAP.wayW[w] / 20, nm = MAP.wayName[w], r0 = hash(nm + 3, c), lined = r0 < (c < 4 ? .9 : c === 4 ? .75 : c === 7 ? .3 : .42), big = c < 4; let acc = 3, next = 3;
      for (let a = s; a < e; a++) {
        const ax = X[a], az = Z[a], l = Math.hypot(X[a + 1] - ax, Z[a + 1] - az); if (l < .1) continue; const dx = (X[a + 1] - ax) / l, dz = (Z[a + 1] - az) / l, up = (MAP.ptF[a] | MAP.ptF[a + 1]) & 5;
        for (; next < acc + l; next += 5.5) {
          if (up) continue; const t = next - acc, x = ax + dx * t, z = az + dz * t; if (x < x0 - 14 || z < z0 - 14 || x > x0 + TILE + 14 || z > z0 + TILE + 14) continue; if (MAP.ptF[a] & 2 && t < 9 || MAP.ptF[a + 1] & 2 && l - t < 9) continue;
          const k = Math.round((next - 3) / 5.5), st = CITY.district(x, z), city = st === 'centre' || st === 'gare';
          for (const g of [1, -1]) {
            const o = g * (h + 1.55), px = x - dz * o, pz = z + dx * o; if (!mine(px, pz) || at(px, pz) & (TAKEN | HOUSE)) continue; const r = hash(px, pz), ry = Math.atan2(dz * g, -dx * g);   // лицом к дороге
            if (k % 2 === 0 && lined) { if (r < .88) { const v = hash(pz, px); if (tree(px, pz, .82 + v * .25, 1.18 + v * .2, SOLID, big ? 1.6 : 1.3) && (city || st === 'limp') && !full()) { frame(px, pz, ry); bx(0, -.1, 0, 1.1, .2, 1.1, Q.soil); } } continue; }
            if (city) {
              if (r < .1) { if (put('скамейка', px - dz * g * .1, pz + dx * g * .1, ry, 1.8, .5, SOLID, bench, .85)) put('урна', px + dx * 1.35, pz + dz * 1.35, ry, .5, .5, HOUSE | ROAD, bin); }
              else if (r < .2) put('урна', px, pz, ry, .5, .5, SOLID, bin); else if (r < .29) put('цветы', px, pz, ry, 1.5, .7, SOLID, planter); else if (r < .35) put('велостойка', px - dz * g * .4, pz + dx * g * .4, ry, 3.2, 1.2, SOLID, q => racks(4, true, q));
              else if (r < .47) { for (let m = -1; m <= 1; m++) put('столбик', px + dx * m * 1.5 + dz * g * .45, pz + dz * m * 1.5 - dx * g * .45, ry, .2, .2, SOLID, () => { cyl(0, 0, 0, .09, .08, .8, 5, Q.dark, false); cyl(0, .8, 0, .09, 0, .1, 5, Q.steel); }); }
              else if (r < .51) put('тумба', px - dz * g * .7, pz + dx * g * .7, ry, 1.4, 1.4, SOLID, column); else if (r < .535) put('часы', px, pz, ry + Math.PI / 2, .9, .3, SOLID, clock); else if (r < .57) put('клумба', px - dz * g * 1.4, pz + dx * g * 1.4, ry, 2.6, 1.5, SOLID, bed);
            } else if (st === 'modern') {
              if (r < .09) put('скамейка', px, pz, ry, 1.8, .5, SOLID, bench, .85); else if (r < .15) put('урна', px, pz, ry, .5, .5, SOLID, bin); else if (r < .21) put('велостойка', px - dz * g * 1.2, pz + dx * g * 1.2, ry, 4, 1.2, SOLID, q => racks(5, true, q)); else if (r < .25) put('клумба', px - dz * g * 1.6, pz + dx * g * 1.6, ry, 2.6, 1.5, SOLID, bed); else if (r < .262) put('часы', px, pz, ry + Math.PI / 2, .9, .3, SOLID, clock);
              else if (r < .5) { const q = h + 2.9, m = 2.4, f = (d, y) => [x + dx * d - dz * y * g, z + dz * d + dx * y * g], [cx, cz] = f(0, q); if (!full() && fit(cx, cz, ry, m * 2, .8)) { const A = f(-m, q), E = f(m, q); wall(A[0], A[1], E[0], E[1], .75, .7, Q.hedge); take(cx, cz, ry, m * 2, .7); note('изгородь', cx, cz); } }
            } else { const lim = st === 'limp' ? 1 : .45; if (r < .045 * lim) put('скамейка', px, pz, ry, 1.8, .5, SOLID, bench, .85); else if (r < .1 * lim) put('урна', px, pz, ry, .5, .5, SOLID, bin); else if (r < .15 * lim) put('цветы', px, pz, ry, 1.5, .7, SOLID, planter); else if (r < .165 * lim) put('велостойка', px - dz * g * .4, pz + dx * g * .4, ry, 2.4, 1.2, SOLID, q => racks(3, true, q)); }
          }
        }
        acc += l;
      }
    }
  }

  /* ---------- дома: витрины, террасы, входы, сады, дворы ---------- */
  let extra = [];
  const E = [];   // стороны дома: ax, az, ex, ez, длина, нормаль наружу, до дороги, свободно
  function sides(b) {
    E.length = 0; const s = MAP.bStart[b], n = MAP.bLen[b], P = MAP.bXZ; let A = 0, cx = 0, cz = 0; for (let i = 0; i < n; i++) { const p = s + i, q = s + (i + 1) % n; A += P[2 * p] * P[2 * q + 1] - P[2 * q] * P[2 * p + 1]; cx += P[2 * p]; cz += P[2 * p + 1]; }
    const S = Math.sign(A); for (let i = 0; i < n; i++) { const p = s + i, q = s + (i + 1) % n, ax = P[2 * p] / 4, az = P[2 * p + 1] / 4, ex = P[2 * q] / 4, ez = P[2 * q + 1] / 4, l = Math.hypot(ex - ax, ez - az); if (l < 2.4) continue; const nx = (ez - az) / l * S, nz = -(ex - ax) / l * S, mx = (ax + ex) / 2, mz = (az + ez) / 2; let road = 99, free = 0, stop = false; if (mx > x0 - 3 && mz > z0 - 3 && mx < x0 + TILE + 3 && mz < z0 + TILE + 3) for (let d = .6; d < 15; d += 1) { const v = at(mx + nx * d, mz + nz * d); if (v & HOUSE) break; if (v & (ROAD | WALK)) { road = v & ROAD ? d : d + 1.2; break; } free = d; } E.push({ ax, az, ex, ez, l, nx, nz, mx, mz, road, free }); }
    return { area: Math.abs(A) / 32, x: cx / n / 4, z: cz / n / 4 };
  }
  function shop(o, r) {   // витрина с вывеской и навесом
    const n = Math.max(1, Math.round(o.l / 4.6)), w = o.l / n, ry = Math.atan2(o.nx, o.nz), aw = [Q.aw1, Q.aw2, Q.aw4, Q.aw5, Q.aw6], sg = [Q.sg1, Q.sg2, Q.sg3, Q.sg4, Q.sg5, Q.sg6];
    for (let k = 0; k < n; k++) {
      if (full()) return; const t = (k + .5) / n, x = lerp(o.ax, o.ex, t), z = lerp(o.az, o.ez, t), q = hash(x, z); const u = w * .84 / 2; if (q < .12 || !mine(x, z) || [-1, 0, 1].some(k => !ok(x + o.nx * .3 + o.nz * u * k, z + o.nz * .3 - o.nx * u * k, .1))) continue; frame(x, z, ry); const sc = sg[Math.floor(q * 97) % 6], e = u + .15; lq([-e, 3.05, .18], [e, 3.05, .18], [e, 3.55, .18], [-e, 3.55, .18], sc); lq([-e, 3.55, .18], [e, 3.55, .18], [e, 3.55, 0], [-e, 3.55, 0], sc); lq([-u, .45, .07], [u, .45, .07], [u, 3.02, .07], [-u, 3.02, .07], Q.glass); lq([-e, -.4, .12], [e, -.4, .12], [e, .45, .12], [-e, .45, .12], sc); lq([-e, .45, .12], [e, .45, .12], [e, .45, 0], [-e, .45, 0], sc); const dr = q > .5 ? u - .55 : -u + .55; lq([dr - .5, 0, .14], [dr + .5, 0, .14], [dr + .5, 2.4, .14], [dr - .5, 2.4, .14], Q.dark); note('витрина', x, z);
      if (q < .38) continue; let D = 0; for (const d of [1.5, 1.1, .7]) if (ok(x + o.nx * d - o.nz * u, z + o.nz * d + o.nx * u) && ok(x + o.nx * d + o.nz * u, z + o.nz * d - o.nx * u)) { D = d; break; } if (!D) continue;
      const c = aw[Math.floor(q * 53) % 5], m = q > .7 ? 3 : 1; for (let j = 0; j < m; j++) { const a = -u + j * 2 * u / m, b = a + 2 * u / m, cc = j % 2 ? Q.aw3 : c; lq([a, 2.62, D], [b, 2.62, D], [b, 3.12, .15], [a, 3.12, .15], cc); lq([a, 2.42, D], [b, 2.42, D], [b, 2.62, D], [a, 2.62, D], cc); } note('навес', x, z);
    }
  }
  function terrace(o, dense) {   // столики под зонтами вдоль стены
    const ry = Math.atan2(o.nx, o.nz), rows = o.free > 7 ? 3 : o.free > 4.4 ? 2 : 1, n = Math.floor((o.l - .6) / 2.5), h = hash(o.mx, o.mz), um = [Q.um1, Q.um2, Q.um3, Q.um4, Q.um5][Math.floor(h * 71) % 5], ch = h > .6 ? Q.chair : h > .3 ? Q.chairW : Q.chairR;
    for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const u = (i + .5 - n / 2) * 2.5, v = 3 + j * 2.6, x = o.mx + o.nz * u + o.nx * v, z = o.mz - o.nx * u + o.nz * v; if (hash(x, z) < .1) continue; put('столик', x, z, ry, 2, 2, SOLID, r => table(r, dense || r > .25 ? um : null, ch, r > .4)); }
    for (const s of [-1, 1]) { const x = o.mx + o.nz * s * (o.l / 2 - .2) + o.nx * 3, z = o.mz - o.nx * s * (o.l / 2 - .2) + o.nz * 3; put('цветы', x, z, ry + Math.PI / 2, 1.5, .7, SOLID, planter); }
  }
  function door(o, t, flat) { if (full()) return null; const x = lerp(o.ax, o.ex, t), z = lerp(o.az, o.ez, t); if (!mine(x, z) || !ok(x + o.nx * .5, z + o.nz * .5, .1)) return null; frame(x, z, Math.atan2(o.nx, o.nz)); const r = hash(x, z), c = [Q.woodD, Q.green, Q.sg5, Q.sg2, Q.dark][Math.floor(r * 5)]; lq([-.62, -.1, .08], [.62, -.1, .08], [.62, 2.3, .08], [-.62, 2.3, .08], Q.white); lq([-.48, 0, .12], [.48, 0, .12], [.48, 2.12, .12], [-.48, 2.12, .12], c); { const w = flat ? 1.1 : .8, d = flat ? 1.2 : .8; lq([-w, 2.55, 0], [w, 2.55, 0], [w, 2.42, d], [-w, 2.42, d], Q.grey); lq([-w, 2.3, d], [w, 2.3, d], [w, 2.42, d], [-w, 2.42, d], Q.grey); } note('вход', x, z); return [x, z]; }
  /* участок вдоль линии: проверка и забор кусками */
  function edge(ax, az, ex, ez, kind) {
    const L = Math.hypot(ex - ax, ez - az), n = Math.max(1, Math.round(L / 5)); for (let k = 0; k < n; k++) { const px = lerp(ax, ex, k / n), pz = lerp(az, ez, k / n), qx = lerp(ax, ex, (k + 1) / n), qz = lerp(az, ez, (k + 1) / n), m = Math.max(1, Math.ceil(L / n / .7)); let good = true, dup = 0; for (let q = 0; q <= m; q++) { const x = lerp(px, qx, q / m), z = lerp(pz, qz, q / m), nx = (qz - pz) / L * n * .3, nz = (px - qx) / L * n * .3; if (!mine(x, z) || at(x, z) & TAKEN || !ok(x, z, 1.1) || kind < 3 && (house(x + nx, z + nz) || house(x - nx, z - nz))) { good = false; break; } if (at(x, z) & FENCE) dup++; } if (!good || dup > m * .6) continue; if (full()) return;
      if (kind < 3) wall(px, pz, qx, qz, kind === 0 ? 1.5 : kind === 1 ? 1.25 : 1.75, .6, [Q.hedge, Q.hedge2, Q.hedge3][kind]); else if (kind === 3) wall(px, pz, qx, qz, 1.65, .08, Q.fence); else if (kind === 4) wall(px, pz, qx, qz, .95, .08, Q.white); else if (kind === 5) wall(px, pz, qx, qz, .8, .3, Q.stone); else { wall(px, pz, qx, qz, 1.1, .05, Q.steel); }
      note(kind < 3 ? 'изгородь' : 'забор', (px + qx) / 2, (pz + qz) / 2); const st = Math.hypot(qx - px, qz - pz); for (let q = 0; q <= st; q += .8) { const x = lerp(px, qx, q / st), z = lerp(pz, qz, q / st); mark(x, z, .5, FENCE); } }
  }
  function garden(o, r) {   // задний двор за стороной o
    if (o.free < 4) return; const L = Math.min(o.l, 17), W = (d, u) => [o.mx + o.nx * d + o.nz * u, o.mz + o.nz * d - o.nx * u], cap = Math.min(7 + r * 9, o.free); let D = 0;
    for (let d = 1; d <= cap; d += 1) { let good = true; for (let u = -L / 2 + .4; u <= L / 2; u += Math.min(1.5, L - .8)) { const [x, z] = W(d, u); if (!mine(x, z) || at(x, z) & (ROAD | HOUSE | YARD | WALK) || BAD.has(MAP.landAt(x, z))) { good = false; break; } } if (!good) break; D = d; }
    if (D < 3.5 || !ok(...W(D / 2, 0))) return; const ext = s => { let g = 0; for (let e = 1; e <= 8; e++) { let c = 0; for (const f of [.25, .6, .95]) { const [x, z] = W(D * f, s * (L / 2 + e)); if (!mine(x, z) || at(x, z) & (ROAD | HOUSE | YARD | WALK)) c = 1; } if (c) break; g = e; } return g >= 8 ? 3.5 : g > 1.5 ? g / 2 : 0; }, uR = L / 2 + ext(1), uL = -L / 2 - ext(-1), ry = Math.atan2(o.nx, o.nz);
    const kind = Math.floor(hash(Math.floor(o.mx / 60), Math.floor(o.mz / 60)) * 4 + r * 3.9) % 7, P = [W(.3, uL), W(D, uL), W(D, uR), W(.3, uR)]; for (let d = 0; d <= D; d += .9) for (let u = uL; u <= uR; u += .9) { const [x, z] = W(d, u); mark(x, z, .3, YARD); }
    edge(...P[0], ...P[1], kind); edge(...P[1], ...P[2], kind); edge(...P[2], ...P[3], kind); note('сад', ...W(D / 2, 0)); for (let n = Math.ceil(D / 5), k = 0; k < n && !full(); k++) { const a = .1 + (D - .2) * k / n, b = .1 + (D - .2) * (k + 1) / n, T4 = [W(a, uL + .1), W(a, uR - .1), W(b, uR - .1), W(b, uL + .1)]; if (T4.every((p, q) => { const e = T4[(q + 1) % 4], m = Math.ceil(Math.hypot(e[0] - p[0], e[1] - p[1]) / 1.5); for (let i = 0; i < m; i++) if (!ok(lerp(p[0], e[0], i / m), lerp(p[1], e[1], i / m), .3)) return false; return true; })) pave(T4, Q.lawn, .05); }
    extra.push([hash(o.mz, o.mx + 7), () => {
    if (full()) return; const w = uR - uL, B1 = HOUSE | ROAD | TAKEN, c = (uR + uL) / 2, pd = Math.min(2.6, D - 1), pw = Math.min(L * .8, 5) / 2; { const T4 = [W(.05, -pw), W(.05, pw), W(pd, pw), W(pd, -pw)]; if (T4.every(p => ok(...p))) pave(T4, Q.slab); }
    const put2 = (k, d, u, ww, dd, f) => { const [x, z] = W(d, u); return put(k, x, z, ry + Math.PI, ww, dd, B1, f); }, r2 = hash(o.mz, o.mx);
    if (r2 < .55) put2('столик', 1.6, 0, 1.9, 1.9, q => table(q, q > .4 ? [Q.um1, Q.um3, Q.um5][Math.floor(q * 30) % 3] : null, Q.chairW, true));
    if (D > 6 && r2 > .3) put2('сарай', D - 1.7, uR - 1.9, 2.7, 2.3, shed);
    if (D > 5.5) { const [x, z] = W(D - 1.9, uL + 1.9); if (tree(x, z, .62 + r2 * .35, .9 + r * .15, B1, 1.2)) {} }
    if (D > 8.5 && w > 6.5) { const v = D * .55, q = (r * 7.3 + r2 * 3.1) % 1; q < .2 ? put2('батут', v, c, 3.2, 3.2, trampoline) : q < .36 ? put2('качели', v, c, 3.2, 1.8, swing) : q < .58 ? put2('грядки', v, c, 2.8, 2.8, beds) : q < .72 ? put2('бельё', v, c, 3.4, .5, line) : q < .8 ? put2('бассейн', v, c, 3.3, 3.3, pool) : tree(...W(v, c), .6 + r * .3, .95, B1, 1.2); }
    for (let k = 0, n = w > 9 ? 4 : 2; k < n; k++) { const q = hash(o.mx + k, o.mz), [x, z] = W(D - .9 - q * .5, lerp(uL + 3.4, uR - 3.4, n > 1 ? k / (n - 1) : .5)); if (full() || !fit(x, z, 0, .7, .7, B1)) continue; mark(x, z, .7, TAKEN); frame(x, z, 0); q > .6 ? cyl(0, -.1, 0, .55, 0, 2.6 + q, 5, Q.thuja) : bush(0, 0, .55 + q * .5, .8 + q * .7, q > .3 ? Q.bush : Q.hedge2); note('куст', x, z); }
    }]);
  }
  function front(o, r) {   // палисадник: дорожка к двери, низкая ограда, кусты
    const t = .3 + r * .4, p = door(o, t); if (!p || o.road > 13) return; const D = o.road - .5, ux = (o.ex - o.ax) / o.l, uz = (o.ez - o.az) / o.l, W = (d, s) => [p[0] + o.nx * d + ux * s, p[1] + o.nz * d + uz * s]; if (D < 1.2) return;
    const T4 = [W(.05, -.6), W(.05, .6), W(D + .4, .6), W(D + .4, -.6)]; if (T4.every(q => ok(...q))) { pave(T4, Q.slab); for (let d = 0; d < D; d += 1) mark(...W(d, 0), .6, TAKEN); note('дорожка', ...W(D / 2, 0)); }
    if (D < 2.6 || full()) return; const kind = r < .3 ? 1 : r < .5 ? 5 : r < .7 ? 4 : r < .85 ? 0 : -1, a = -t * o.l, b = (1 - t) * o.l; if (kind >= 0) { if (a < -1.8) edge(...W(D, a), ...W(D, -1), kind); if (b > 1.8) edge(...W(D, 1), ...W(D, b), kind); }
    for (const s of [a + 1, b - 1]) { if (Math.abs(s) < 1.4) continue; const q = hash(p[0] + s, p[1]), [x, z] = W(.95, s); if (!fit(x, z, 0, .7, .7)) continue; mark(x, z, .6, TAKEN); frame(x, z, 0); bush(0, 0, .5 + q * .25, .8 + q * .5, [Q.bush, Q.hedge2, Q.fl1, Q.fl3, Q.fl4][Math.floor(q * 9) % 5]); note('куст', x, z); }
    if (D > 5 && r > .4) tree(...W(D * .55, Math.abs(a) > b ? a * .6 : b * .6), .6 + r * .2, .95, SOLID, 1.4);
    if (r < .6) { const [x, z] = W(1.1, 1.9); put('баки у дома', x, z, Math.atan2(o.nx, o.nz), 1.4, .7, SOLID, () => { for (const [u, c] of [[-.38, Q.binG], [.38, r < .3 ? Q.binB : Q.binGr]]) { bx(u, .06, 0, .55, .92, .6, c, 2); bx(u, .98, .02, .6, .07, .66, c); } }); }
  }
  function yard(o, r, dense) {   // двор большого дома: контейнеры, сарай, деревья, велосипеды
    if (o.free < 3) return; const ry = Math.atan2(o.nx, o.nz), W = (d, u) => [o.mx + o.nx * d + o.nz * u, o.mz + o.nz * d - o.nx * u], h = o.l / 2; let [x, z] = W(.85, -h + 2.4);
    if (o.l > 5) put(r > .5 ? 'баки' : 'контейнер', x, z, ry, r > .5 ? 3.4 : 1.5, 1, SOLID | YARD, r > .5 ? skips : container); if (r < .3 && o.l > 7) { [x, z] = W(.85, -h + 4.2); put('контейнер', x, z, ry, 1.5, 1, SOLID | YARD, container); }
    if (o.l > 8 && r > .35) { [x, z] = W(1, h - 2.4); put('велостойка', x, z, ry, 3.2, 1.3, SOLID | YARD, q => racks(4, true, q)); } if (o.free > 6 && r > .6) { [x, z] = W(o.free - 1.8, h - 1.8); put('сарай', x, z, ry + Math.PI, 2.6, 2.2, SOLID | YARD, shed); }
    if (o.free > 5) for (let u = -h + 2.5; u < h; u += 8) { const q = hash(o.mx + u, o.mz), d = Math.min(o.free - 1.6, 4.5 + q * 4); [x, z] = W(d, u + q * 2); if (q < .75) tree(x, z, .75 + q * .4, 1 + q * .2, SOLID | YARD, 2); else put('скамейка', x, z, ry + Math.PI, 1.8, .5, SOLID | YARD, bench); }
    if (o.free > 3.5 && dense) for (let u = -h + 1; u < h - 1; u += 3.4) { [x, z] = W(o.free > 6 ? 5.6 : 2.6, u); if (hash(x, z) < .4 && !full() && fit(x, z, 0, .7, .7, SOLID | YARD)) { mark(x, z, .7, TAKEN); frame(x, z, 0); bush(0, 0, .7, 1.1, Q.hedge2); note('куст', x, z); } }
  }
  function houses(key) {
    const L = MAP.bTile.get(key); if (!L) return; const later = []; extra = [];
    for (const b of L) {
      const T = MAP.bT[b], church = T >> 3, kind = T >> 1 & 3, h = MAP.bH[b] / 4; if (church || CITY.custom && CITY.custom.has(b) || CITY.lift && CITY.lift.has(b)) continue; const I = sides(b); if (!E.length || I.area < 38 || h < 3.2) continue;
      const st = CITY.district(I.x, I.z), r = hash(I.x, I.z), city = st === 'centre' || st === 'gare', priv = kind === 0 && I.area < 290 && h < (city ? 9 : 12.5); let f = null; for (const o of E) if (o.road < 14 && o.l > 3 && (!f || o.road < f.road - .7 || o.road < f.road + .7 && o.l > f.l)) f = o;
      if (city && kind < 2 && h > 5.5) for (const o of E) { if (o.l < 3.4) continue; const land = MAP.landAt(o.mx + o.nx * 4, o.mz + o.nz * 4), sq = land === 'square'; if (o.road > 7 && !(sq && o.free > 3)) continue; const q = hash(o.mx, o.mz), any = st === 'centre' ? .78 : .55; if (q < any) shop(o, q); if (st === 'centre' && o.l > 5.5 && o.free > 2.6 && q < (sq ? .95 : .4)) later.push([o, sq]); }
      else if (st === 'valley' && f && r < .12 && f.free > 2.6) later.push([f, false]);
      else if (f && !priv && kind < 2) door(f, .5, true);
      let k = null; for (const o of E) if (o !== f && o.road > 14 && (!f || o.nx * f.nx + o.nz * f.nz < .35) && (!k || o.l * Math.min(o.free, 9) > k.l * Math.min(k.free, 9))) k = o;
      if (priv) { if (f && !city) front({ ...f }, r); if (k) garden({ ...k }, r); } else if (k && kind < 3) { const q = { ...k }; extra.push([hash(I.z, I.x), () => yard(q, r, st !== 'suburb')]); }
    }
    for (const [o, sq] of later) terrace(o, sq); extra.sort((a, b) => a[0] - b[0]); for (const [, f] of extra) f(); extra = [];
  }

  /* ---------- площади, парки и пустые дворы ---------- */
  function open() {
    for (let pass = 0; pass < 4 && !full(); pass++) for (let x = x0 + 4, n = 0; x < x0 + TILE; x += 8, n++) for (let z = z0 + 4, m = 0; z < z0 + TILE; z += 8, m++) {
      if ((n * 2 + m) % 4 !== pass) continue;
      const r = hash(x, z), q = hash(z, x), px = x + (r - .5) * 3, pz = z + (q - .5) * 3, v = at(px, pz); if (v & (SOLID | YARD)) continue; let k = MAP.landAt(px, pz); if (k === 'paved' && !(v & WALK) && CITY.district(px, pz) === 'centre') k = 'square';
      if (k === 'square') { if (r < .24) { if (tree(x, z, .85 + q * .2, 1.15, SOLID, 3)) { frame(x, z, 0); bx(0, -.1, 0, 1.2, .2, 1.2, Q.soil); } } else if (r < .34) put('скамейка', x, z, Math.floor(q * 4) * Math.PI / 2, 1.8, .5, SOLID, bench); else if (r < .4) put('клумба', x, z, Math.floor(q * 2) * Math.PI / 2, 2.6, 1.5, SOLID, bed); else if (r < .44) put('урна', x, z, 0, .5, .5, SOLID, bin); else if (r < .455) put('тумба', x, z, 0, 1.4, 1.4, SOLID, column); }
      else if (k === 'park') { if (r < .035) put('скамейка', px, pz, q * 6.28, 1.8, .5, SOLID, bench); else if (r < .06) put('клумба', px, pz, q * 3, 2.6, 1.5, SOLID, bed); else if (r < .16) { if (!full() && fit(px, pz, 0, .8, .8)) { mark(px, pz, .8, TAKEN); frame(px, pz, 0); bush(0, 0, .8 + q * .5, 1 + q * .7, [Q.bush, Q.hedge2, Q.hedge][Math.floor(q * 3)]); note('куст', px, pz); } } }
      else if ((k === 'town' || k === 'paved') && !(v & WALK)) { if (r < (k === 'town' ? .3 : .1)) tree(px, pz, .75 + q * .5, .95 + q * .25, SOLID | YARD, 2.2); else if (r < (k === 'town' ? .42 : .13) && !full() && fit(px, pz, 0, .8, .8)) { mark(px, pz, .8, TAKEN); frame(px, pz, 0); q > .75 ? cyl(0, -.1, 0, .6, 0, 3.2, 5, Q.thuja) : bush(0, 0, .7 + q * .5, 1 + q * .6, q > .4 ? Q.bush : Q.hedge2); note('куст', px, pz); } }
    }
  }

  /* Place d'Armes: столики четырьмя полями вокруг павильона и ряды лип между ними */
  function armes() {
    const cx = -56, cz = 26, ry = -.205, s = Math.sin(ry), k = Math.cos(ry), W = (u, v) => [cx + u * k + v * s, cz - u * s + v * k]; if (cx < x0 || cz < z0 || cx >= x0 + TILE || cz >= z0 + TILE) return;
    for (let u = -30; u < 30; u += 2.5) for (let v = -26; v < 26; v += 2.5) { const T4 = [W(u, v), W(u, v + 2.5), W(u + 2.5, v + 2.5), W(u + 2.5, v)]; if (T4.every(p => mine(...p) && !road(p[0], p[1], .1) && !house(...p))) pave(T4, Q.plaza, .05); }
    for (const v of [-19.5, 19.5, 0]) for (let u = -24; u <= 24; u += 8) if (v || Math.abs(u) > 14) { const [x, z] = W(u, v); if (tree(x, z, .92 + hash(x, z) * .15, 1.2, SOLID, 2) && !full()) { frame(x, z, ry); bx(0, -.1, 0, 1.4, .2, 1.4, Q.soil); } }
    for (let i = -8; i <= 8; i++) for (let j = -6; j <= 6; j++) { if (i % 4 === 0 || j === 0) continue; const [x, z] = W(i * 2.8, j * 2.8 + Math.sign(j) * .6); if (Math.hypot(x + 64, z - 26.5) < 10 || hash(x, z) < .06) continue; const f = (i > 0) * 2 + (j > 0) * 1; put('столик', x, z, ry, 1.9, 1.9, SOLID, r => table(r, [Q.um1, Q.um2, Q.um3, Q.um5][f], [Q.chair, Q.chairW, Q.chair, Q.chairR][f], r > .3)); }
  }

  /* ---------- снаружи ---------- */
  function init(scene) {
    for (const k in PAL) Q[k] = rgb(PAL[k]); leafCols = LEAF.concat(AUT).map(c => new T3.Color(c));
    rails = new Map(); for (let w = 0; w < MAP.wayLen.length; w++) if (MAP.wayCls[w] === 11) for (let a = MAP.start[w]; a < MAP.start[w + 1] - 1; a++) { const ax = MAP.X[a], az = MAP.Z[a], ex = MAP.X[a + 1], ez = MAP.Z[a + 1]; for (let i = Math.floor((Math.min(ax, ex) - 5) / 40); i <= (Math.max(ax, ex) + 5) / 40; i++) for (let j = Math.floor((Math.min(az, ez) - 5) / 40); j <= (Math.max(az, ez) + 5) / 40; j++) { const k = i * 10007 + j, L = rails.get(k); L ? L.push(ax, az, ex, ez) : rails.set(k, [ax, az, ex, ez]); } }
    { const G = new Buf(); G.cone(0, 0, 0, .2, .13, 2.9, 4, rgb('#7a5b3e')); G.i.length -= 6; for (const [r, x, y, z, s] of [[1.95, 0, 4.6, 0, 1.12], [1.35, .9, 3.9, .5, 1]]) { const o = x ? new T3.OctahedronGeometry(r, 0) : new T3.IcosahedronGeometry(r, 0), p = (o.index ? o.toNonIndexed() : o).attributes.position; for (let i = 0; i < p.count; i += 3) { const q = [0, 1, 2].map(k => [p.getX(i + k) + x, p.getY(i + k) * s + y, p.getZ(i + k) + z]), m = [0, 1, 2].map(k => (q[0][k] + q[1][k] + q[2][k]) / 3), l = .84 + .16 * clamp((m[1] - 3) / 3, 0, 1); G.face(q, m[0] - x, m[1] - y, m[2] - z, [255 * l, 255 * l, 255 * l]); } } treeGeo = G.geo(); }
    /* места, занятые моделями достопримечательностей: клетки 2×2 м под каждым треугольником */
    solid = new Set(); const v = [new T3.Vector3(), new T3.Vector3(), new T3.Vector3()]; scene.updateMatrixWorld(true);
    scene.traverse(o => { if (!o.isMesh || o.isInstancedMesh || !o.geometry.attributes.color) return; const p = o.geometry.attributes.position, I = o.geometry.index, n = I ? I.count : p.count; for (let i = 0; i < n; i += 3) { for (let k = 0; k < 3; k++) v[k].fromBufferAttribute(p, I ? I.getX(i + k) : i + k).applyMatrix4(o.matrixWorld); const [a, b, c] = v, m = Math.min(60, Math.ceil(Math.max(Math.hypot(b.x - a.x, b.z - a.z), Math.hypot(c.x - a.x, c.z - a.z), Math.hypot(c.x - b.x, c.z - b.z)) / 1.5)) || 1; for (let s = 0; s <= m; s++) for (let t = 0; t <= m - s; t++) { const x = a.x + (b.x - a.x) * s / m + (c.x - a.x) * t / m, z = a.z + (b.z - a.z) * s / m + (c.z - a.z) * t / m; solid.add(Math.floor(x / 2) * 20011 + Math.floor(z / 2)); } } });
  }
  function tile(i, j) {
    x0 = i * TILE; z0 = j * TILE; if (![[0, 0], [1, 0], [0, 1], [1, 1], [.5, .5]].some(([a, b]) => MAP.inside(x0 + a * TILE, z0 + b * TILE))) return null;
    B = new Buf(); trees = []; cnt = {}; const ways = raster(); armes(); streets(ways); houses(tkey(i, j)); open(); if (!B.v && !trees.length) return null;
    const G = new T3.Group(); G.matrixAutoUpdate = false; if (B.v) { const m = new T3.Mesh(B.geo(), CITY.mat.solid); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; G.add(m); }
    if (trees.length) { const m = new T3.InstancedMesh(treeGeo, CITY.tree.mat, trees.length), M = new T3.Matrix4(), q = new T3.Quaternion(), Y = new T3.Vector3(0, 1, 0), p = new T3.Vector3(), s = new T3.Vector3(); trees.forEach(([x, z, k, y], n) => { const r = hash(x, z); M.compose(p.set(x, MAP.ground(x, z) - .15, z), q.setFromAxisAngle(Y, r * 40), s.set(k, k * y, k)); m.setMatrixAt(n, M); m.setColorAt(n, leafCols[Math.floor(r * 991) % 31 === 0 ? 6 + (n & 1) : Math.floor(r * 997) % 6]); }); m.castShadow = true; m.matrixAutoUpdate = false; m.computeBoundingSphere(); G.add(m); }
    tri = B.i.length / 3 + trees.length * TREETRI; G.userData = { tri, trees: trees.length, count: cnt }; B = null; return G;
  }
  return { init, tile, get log() { return log; }, set log(v) { log = v; } };
})();
