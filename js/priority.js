/* Приоритет трамвая. Все места, где улица пересекает рельсы T1: пока трамвай подходит, пересекающим горит красный,
   машины и автобусы ждут до рельсов, а трамвай не тормозит. Здесь же участки без провода и сторона платформы. */
'use strict';
const PRIO = { X: [], sig: new Map(), t: 0 };
PRIO.init = function () {
  const T = MAP.routes.filter(r => r.ref === 'T1'), G = new Map(), key = (x, z) => Math.floor(x / 20) * 10007 + Math.floor(z / 20);
  const near = (x, z, R) => { const o = []; for (let i = Math.floor((x - R) / 20); i <= (x + R) / 20; i++) for (let j = Math.floor((z - R) / 20); j <= (z + R) / 20; j++) for (const q of G.get(i * 10007 + j) || []) if (Math.hypot(q.x - x, q.z - z) < R) o.push(q); return o; }; PRIO.near = near;
  for (const r of T) { r.XS = []; for (let i = 0; i < r.n - 1; i++) { const ax = r.x[i], az = r.z[i], dx = r.x[i + 1] - ax, dz = r.z[i + 1] - az; for (const q of MAP.roadsAt(ax, az, 4)) { const c = MAP.wayCls[q.w]; if (c > 9 || c === 7 || Math.abs(q.y - r.y[i]) > 2) continue; const bx = MAP.X[q.a], bz = MAP.Z[q.a], ex = MAP.X[q.a + 1] - bx, ez = MAP.Z[q.a + 1] - bz, D = dx * ez - dz * ex; if (Math.abs(D) < 1e-6) continue; const t = ((bx - ax) * ez - (bz - az) * ex) / D, u = ((bx - ax) * dz - (bz - az) * dx) / D; if (t < 0 || t >= 1 || u < 0 || u > 1) continue; const ra = Math.atan2(ex, ez), ta = Math.atan2(dx, dz); if (Math.abs(Math.sin(ra - ta)) < .25) continue;
    const x = ax + dx * t, z = az + dz * t; let X = near(x, z, 2.5).find(o => o.w === q.w); if (!X) { X = { x, z, y: r.y[i], w: q.w, half: q.half, a: q.a, u, ra, ta, on: false, t0: -99, t1: -99 }; PRIO.X.push(X); const k = key(x, z), a = G.get(k); a ? a.push(X) : G.set(k, [X]); } if (!r.XS.some(o => o[1] === X)) r.XS.push([(i + t) * r.ds, X]); } } r.XS.sort((a, b) => a[0] - b[0]); }
  PRIO.moved = {}; for (const r of MAP.routes) { if (r.ref === 'T1') continue; PRIO.moved[r.ref + '>' + r.b] = PRIO.apart(r, T); const B = new Map(); for (let i = 1; i < r.n; i++) { const a = Math.atan2(r.x[i] - r.x[i - 1], r.z[i] - r.z[i - 1]); for (const X of near(r.x[i], r.z[i], 9)) { if (Math.abs(X.y - r.y[i]) > 2.5 || Math.abs(Math.sin(a - X.ta)) < .25) continue; const d = Math.abs((r.x[i] - X.x) * Math.cos(X.ta) - (r.z[i] - X.z) * Math.sin(X.ta)), o = B.get(X); if (!o || d < o[0]) B.set(X, [d, i * r.ds, a]); } } r.XS = [...B].filter(([, o]) => o[0] < 3).map(([X, o]) => [o[1], X, PRIO.back(X, o[2], 1.27)]).sort((a, b) => a[0] - b[0]); PRIO.zones(r, T); PRIO.group(r); }
  PRIO.seg = new Map(); for (const X of PRIO.X) if (X.w >= 0) { const L = PRIO.seg.get(X.a); L ? L.push(X) : PRIO.seg.set(X.a, [X]); }
  if (window.SIGNS && SIGNS.gates) SIGNS.gates(PRIO.gates());
};
/* сколько метров по дороге от оси рельсов до переднего бампера того, кто ждёт: кузов трамвая (1,33 м) и ещё около двух метров запаса; под острым углом дальше, чтобы не задеть углом кузова */
PRIO.back = (X, a, hw) => { const s = Math.max(.25, Math.abs(Math.sin(a - X.ta))); return Math.min(10, (2.63 + hw * Math.abs(Math.cos(a - X.ta))) / s + .6); };
/* полоса идёт вдоль рельсов слишком близко (мост Гранд-Дюшес): отодвигаем путь автобуса, чтобы он не задевал бортом трамвай */
PRIO.apart = function (r, T) {
  const G = PRIO.grid(T), S = new Float32Array(r.n); let any = false;
  for (let i = 1; i < r.n - 1; i++) { const h = Math.atan2(r.x[i + 1] - r.x[i - 1], r.z[i + 1] - r.z[i - 1]), sx = Math.sin(h), cz = Math.cos(h); let m = 9, o = 0; for (let u = -1; u < 2; u++) for (let w = -1; w < 2; w++) { const A = G.get((Math.floor(r.x[i] / 10) + u) * 10007 + Math.floor(r.z[i] / 10) + w); if (A) for (let k = 0; k < A.length; k += 2) { const q = A[k], j = A[k + 1]; if (Math.abs(q.y[j] - r.y[i]) > 2.5) continue; const dx = q.x[j] - r.x[i], dz = q.z[j] - r.z[i], f = dx * sx + dz * cz, n = Math.min(j + 1, q.n - 1), p = Math.max(j - 1, 0); if (Math.abs(f) > q.ds) continue; const a = Math.atan2(q.x[n] - q.x[p], q.z[n] - q.z[p]); if (Math.abs(Math.sin(a - h)) > .15) continue; const e = dz * sx - dx * cz - f * Math.tan(h - a); if (Math.abs(e) < m) { m = Math.abs(e); o = e; } } } if (m > 1.5 && m < 2.9) { S[i] = -Math.sign(o) * (2.95 - m); any = true; } }
  if (!any) return 0; for (let g = 0; g < 10; g++) { const v = S.slice(); for (let i = 1; i < r.n - 1; i++) S[i] = v[i] * .5 + (v[i - 1] + v[i + 1]) * .25; } const X = r.x.slice(), Z = r.z.slice(); let n = 0; for (let i = 1; i < r.n - 1; i++) { if (Math.abs(S[i]) < .01) continue; const h = Math.atan2(X[i + 1] - X[i - 1], Z[i + 1] - Z[i - 1]); r.x[i] = X[i] - Math.cos(h) * S[i]; r.z[i] = Z[i] + Math.sin(h) * S[i]; n++; } return n;
};
/* автобус какое-то время едет прямо по рельсам или наискосок через них: это тоже переезд, только длинный */
PRIO.grid = T => { let G = PRIO.tg; if (!G) { G = PRIO.tg = new Map(); for (const q of T) for (let i = 0; i < q.n; i++) { const k = Math.floor(q.x[i] / 10) * 10007 + Math.floor(q.z[i] / 10), A = G.get(k); A ? A.push(q, i) : G.set(k, [q, i]); } } return G; };
PRIO.zones = function (r, T) {
  const G = PRIO.grid(T);
  const hit = i => { const o = []; let m = 9; for (let u = -1; u < 2; u++) for (let w = -1; w < 2; w++) { const A = G.get((Math.floor(r.x[i] / 10) + u) * 10007 + Math.floor(r.z[i] / 10) + w); if (A) for (let k = 0; k < A.length; k += 2) { const q = A[k], j = A[k + 1]; if (Math.abs(q.y[j] - r.y[i]) > 2.5) continue; const n = Math.min(j + 1, q.n - 1), p = Math.max(j - 1, 0), h = Math.atan2(q.x[n] - q.x[p], q.z[n] - q.z[p]), dx = r.x[i] - q.x[j], dz = r.z[i] - q.z[j]; if (Math.abs(dx * Math.sin(h) + dz * Math.cos(h)) > q.ds) continue; const d = Math.abs(dx * Math.cos(h) - dz * Math.sin(h)); if (d < 2.75) { o.push([q, j]); m = Math.min(m, d); } } } return [m, o]; };
  for (let i = 1; i < r.n; i++) { if (hit(i)[0] > 2.75) continue; let e = i, m = 9; const H = []; for (; e < r.n; e++) { const [d, o] = hit(e); if (d > 2.75) break; m = Math.min(m, d); H.push(...o); } const a = i * r.ds, b = (e - 1) * r.ds; i = e; if (m > 1.5 || b - a > 140 || b - a < 26 && r.XS.some(([s]) => s > a - 8 && s < b + 8)) continue;
    const X = { x: r.x[e - 1], z: r.z[e - 1], y: r.y[e - 1], w: -1, half: 0, ra: 0, ta: 0, on: false, t0: -99, t1: -99 }; PRIO.X.push(X); r.XS.push([a, X, 3.6, b]); const R = new Map(); for (const [q, j] of H) { const o = R.get(q); if (o) { o[0] = Math.min(o[0], j); o[1] = Math.max(o[1], j); } else R.set(q, [j, j]); } for (const [q, [j0, j1]] of R) { for (let s = j0 * q.ds - (b - a) * 1.2; s <= j1 * q.ds; s += 20) q.XS.push([s, X]); q.XS.push([j1 * q.ds, X]); q.XS.sort((a, b) => a[0] - b[0]); } }
  r.XS.sort((a, b) => a[0] - b[0]);
};
/* рельсы ближе длины автобуса друг к другу — одно место: ждём до первых и проезжаем всё разом. Перекрёсток сразу за рельсами тоже ждём до них, а не на них */
PRIO.group = function (r) {
  const L = typeof TYPE !== 'undefined' && /G$/.test(TYPE[r.ref] || '') ? 19 : 16, G = r.XG = []; for (const [s, X, D, e] of r.XS) { const g = G[G.length - 1], b = (e || s) + Math.max(0, D - 3.6); if (g && s - g.b < L + 5) { g.b = Math.max(g.b, b); g.X.push(X); g.s0 = Math.min(g.s0, s - D); } else G.push({ s0: s - D, a: s, b, X: [X] }); } for (const g of G) g.end = g.b + L + 3;
  for (const q of r.J || []) for (let i = G.length - 1; i >= 0; i--) { const g = G[i]; if (q[0] > g.s0 && q[0] < g.end && q[1] > g.a) q[0] = Math.max(0, g.s0 + .3); } if (r.J) r.J.sort((a, b) => a[0] - b[0]);
};
/* автобус хочет встать передним бампером на s: если при этом кузов окажется на рельсах, вставать надо раньше */
PRIO.hold = (r, s) => { for (const g of r.XG || []) { if (g.s0 > s) break; if (s < g.end) return g.s0; } return s; };
/* рельсы впереди на пути машины c длиной L, по улицам и по выбранному повороту. q — сколько ещё можно проехать, чтобы встать перед ними, end — сколько надо, чтобы съехать с них целиком */
PRIO.path = function (c, L) {
  if (!PRIO.near(c.f[0], c.f[2], 42).length) return null; const X = MAP.X, Z = MAP.Z, O = []; const W = []; let { w, i, d } = c, D = -c.s, k = 0; const o = TRAFFIC.laneAt(c);
  for (let g = 0; g < 16 && D < 42; g++) { const n = i + d; if (n < MAP.start[w] || n >= MAP.start[w + 1]) break; const l = Math.hypot(X[n] - X[i], Z[n] - Z[i]), S = PRIO.seg.get(Math.min(i, n)); if (l > .05) W.push([D, l, X[i], Z[i], (X[n] - X[i]) / l, (Z[n] - Z[i]) / l]); if (S) { const a = Math.atan2(X[n] - X[i], Z[n] - Z[i]); for (const q of S) { const s = Math.sin(a - q.ta), e = D + l * (d > 0 ? q.u : 1 - q.u) + clamp(o * Math.cos(a - q.ta) / (Math.abs(s) < .25 ? .25 * Math.sign(s || 1) : s), -8, 8); if (e > -L / 2 - 2) O.push([e, q, PRIO.back(q, a, .92)]); } }
    D += l; const key = TRAFFIC.key(n), p = c.pl && c.pl[k]; if (p && p[0] === key) { k++; w = p[1]; i = p[2]; d = p[3]; } else if (n + d >= MAP.start[w] && n + d < MAP.start[w + 1]) i = n; else { const e = TRAFFIC.on(w, n, d); if (!e) break; w = e[0]; i = e[3]; d = e[2]; } }
  if (!O.length) return null; O.sort((a, b) => a[0] - b[0]); let q = 1e9, e = -1e9, on = false, t0 = 1e9; for (const [s, x, b] of O) { if (e > -1e9 && s - e > L + 5) break; e = s + Math.max(0, b - 3.2); q = Math.min(q, s - b - L / 2); if (x.on) { on = true; t0 = Math.min(t0, x.t0); } } return { q, end: e + 2 + L / 2, on, t0, W, o };
};
/* стоит ли кто-нибудь на самих рельсах или сразу за ними, там, где машина c должна с них съехать: идём по её полосе с изгибами и поворотом */
PRIO.full = function (c, R) { for (let D = Math.max(R.q + 3, 3); D < R.end + 3; D += 2) { const g = R.W.find(e => D >= e[0] && D <= e[0] + e[1]); if (!g) continue; const u = D - g[0], q = TRAFFIC.hit(g[2] + g[4] * u - g[5] * R.o, g[3] + g[5] * u + g[4] * R.o, c, .7); if (q && q.type !== 'tram' && Math.abs(q.v || 0) < 2.5) return q; } return null; };
/* где поставить светофор и стоп-линию перед рельсами: улица, сторона, узел за рельсами и сколько метров от него назад */
PRIO.gates = function () {
  const W = new Map(), X = MAP.X, Z = MAP.Z, o = []; for (const q of PRIO.X) if (q.w >= 0) { const A = W.get(q.w); A ? A.push(q) : W.set(q.w, [q]); }
  for (const [w, A] of W) { const len = (a, b) => { let l = 0; for (let i = a; i < b; i++) l += Math.hypot(X[i + 1] - X[i], Z[i + 1] - Z[i]); return l; }, s0 = MAP.start[w], P = A.map(q => [len(s0, q.a) + q.u * Math.hypot(X[q.a + 1] - X[q.a], Z[q.a + 1] - Z[q.a]), q]).sort((a, b) => a[0] - b[0]), G = []; for (const p of P) { const g = G[G.length - 1]; g && p[0] - g[g.length - 1][0] < 16 ? g.push(p) : G.push([p]); }
    for (const g of G) for (const d of MAP.wayF[w] & 1 ? [1] : [1, -1]) { const [s, q] = d > 0 ? g[0] : g[g.length - 1], a = q.ra + (d > 0 ? 0 : Math.PI), i = d > 0 ? q.a + 1 : q.a, seg = Math.hypot(X[q.a + 1] - X[q.a], Z[q.a + 1] - Z[q.a]); o.push({ w, i, s: d, d: (d > 0 ? 1 - q.u : q.u) * seg + PRIO.back(q, a, .92) - .4, a, X: g.map(p => p[1]), x: q.x, z: q.z }); } }
  return o;
};
PRIO.lamp = L => { for (const X of L) if (X.on) return PRIO.t - X.t0 < 2 ? 1 : 0; return 2; };
/* какие переезды сейчас занимает или скоро займёт трамвай */
PRIO.update = function (dt) {
  PRIO.t += dt; const hot = new Set();
  for (const b of GAME.buses) { if (b.type !== 'tram' || !b.r.XS) continue; const v = Math.max(0, b.v), F = b.s + 2, st = b.stop >= 0 ? b.r.stops[b.stop][0] * b.r.ds : 1e9, C = b.me && GAME.tc || {}, shut = !C.doorL && !C.doorR; /* свой трамвай стоит с закрытыми дверями — значит, сейчас поедет: красный заранее, но не дольше 45 с, иначе пробка */ b.rq = b.me && v < .3 && shut ? (b.rq || 0) + dt : 0; const go = v > .3 || shut && (b.rq < 45 || C.lever > 0), soon = b.me ? go : b.wait < 6, lim = (b.me ? !go : b.wait > 6) ? 0 : v * 8 + 34;
    for (const [s, X] of b.r.XS) { if (s < b.s - 46) continue; if (s - F > lim) break; if (s > F && s > st + 3 && !(soon && Math.abs(st - b.s) < (b.me && v < .3 ? 9 : 1.5))) break; hot.add(X); } }
  for (const X of PRIO.X) { const on = hot.has(X); if (on !== X.on) { X.on = on; X[on ? 't0' : 't1'] = PRIO.t; } }
};
/* светофор: рельсы впереди и трамвай близко — жёлтый, потом красный; g — обычная фаза */
PRIO.green = function (x, z, a, g) {
  const k = Math.round(x) + '_' + Math.round(z) + '_' + Math.round(a * 4); let L = PRIO.sig.get(k); if (!L) { const s = Math.sin(a), c = Math.cos(a); L = PRIO.near(x, z, 34).filter(X => { const dx = X.x - x, dz = X.z - z, f = dx * s + dz * c, o = Math.abs(dx * c - dz * s); return f > -2 && o < 9 && Math.abs(Math.sin(a - X.ta)) > .5; }); PRIO.sig.set(k, L); }
  for (const X of L) if (X.on) return g === 2 && PRIO.t - X.t0 < 2 ? 1 : 0; return g;
};
/* расстояние до рельсов, перед которыми надо ждать, иначе Infinity. F — путь переднего бампера по маршруту r. Кто уже въехал, не ждёт, а съезжает */
PRIO.wait = function (r, F, v, tail) { for (const g of r.XG || []) { const go = g.s0 - F; if (go < -1) continue; if (go > 60) break; if (g.X.some(X => X.on) && go > v * v / 9 - 1.5 || go < v * v / 2.4 + 6 && tail(g.b, g.b - g.s0)) return Math.max(0, go); } return Infinity; };
/* есть ли провод между остановкой k и следующей */
PRIO.wire = function (r, k) { const W = r.wr || (r.wr = []); k = clamp(k, -1, r.stops.length - 1); if (W[k + 1] === undefined) { const a = k < 0 ? 0 : r.stops[k][0] + 8, b = k + 1 < r.stops.length ? r.stops[k + 1][0] - 16 : r.n - 1; let y = 0, n = 0; for (let i = a; i <= Math.max(a, b) && i < r.n; i += 2) { n++; if (CITY.wire(r.x[i], r.z[i])) y++; } W[k + 1] = !n || y / n > .5; } return W[k + 1]; };
/* у какой остановки стоит трамвай (номер или −1) и с какой стороны платформа: 1 справа, −1 слева, 0 нет */
PRIO.at = b => { const r = b.r; if (Math.abs(b.v) > .05) return -1; for (let k = 0; k < r.stops.length; k++) if (Math.abs(r.stops[k][0] * r.ds - b.s) < 9) return k; return -1; };
PRIO.side = b => { const k = PRIO.at(b); if (k < 0) return 0; const r = b.r, i = r.stops[k][0], x = r.x[i], z = r.z[i]; let m = 8, h = null; for (const q of HUBS.stops || []) { const d = Math.hypot(q.x - x, q.z - z); if (d < m && Math.cos(q.a - b.a) > .5) { m = d; h = q; } } return h ? h.sd : 1; };
/* пантограф трамвая без водителя: меняется только на остановке, пока открыты двери */
PRIO.pan = b => { if (b.wire === undefined) return PRIO.wire(b.r, (b.stop < 0 ? b.r.stops.length : b.stop) - 1); return b.wait > 0 && b.wait < TIMES.DWELL - 2.5 && b.stop >= 0 ? PRIO.wire(b.r, b.stop) : b.wire; };
