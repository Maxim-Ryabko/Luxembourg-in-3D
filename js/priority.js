/* Приоритет трамвая. Все места, где улица пересекает рельсы T1: пока трамвай подходит, пересекающим горит красный,
   машины и автобусы ждут до рельсов, а трамвай не тормозит. Здесь же участки без провода и сторона платформы. */
'use strict';
const PRIO = { X: [], sig: new Map(), t: 0 };
PRIO.init = function () {
  const T = MAP.routes.filter(r => r.ref === 'T1'), G = new Map(), key = (x, z) => Math.floor(x / 20) * 10007 + Math.floor(z / 20);
  const near = (x, z, R) => { const o = []; for (let i = Math.floor((x - R) / 20); i <= (x + R) / 20; i++) for (let j = Math.floor((z - R) / 20); j <= (z + R) / 20; j++) for (const q of G.get(i * 10007 + j) || []) if (Math.hypot(q.x - x, q.z - z) < R) o.push(q); return o; }; PRIO.near = near;
  for (const r of T) { r.XS = []; for (let i = 0; i < r.n - 1; i++) { const ax = r.x[i], az = r.z[i], dx = r.x[i + 1] - ax, dz = r.z[i + 1] - az; for (const q of MAP.roadsAt(ax, az, 4)) { const c = MAP.wayCls[q.w]; if (c > 9 || c === 7 || Math.abs(q.y - r.y[i]) > 2) continue; const bx = MAP.X[q.a], bz = MAP.Z[q.a], ex = MAP.X[q.a + 1] - bx, ez = MAP.Z[q.a + 1] - bz, D = dx * ez - dz * ex; if (Math.abs(D) < 1e-6) continue; const t = ((bx - ax) * ez - (bz - az) * ex) / D, u = ((bx - ax) * dz - (bz - az) * dx) / D; if (t < 0 || t >= 1 || u < 0 || u > 1) continue; const ra = Math.atan2(ex, ez), ta = Math.atan2(dx, dz); if (Math.abs(Math.sin(ra - ta)) < .35) continue;
    const x = ax + dx * t, z = az + dz * t; let X = near(x, z, 2.5).find(o => o.w === q.w); if (!X) { X = { x, z, y: r.y[i], w: q.w, half: q.half, ra, ta, on: false, t0: -99, t1: -99 }; PRIO.X.push(X); const k = key(x, z), a = G.get(k); a ? a.push(X) : G.set(k, [X]); } if (!r.XS.some(o => o[1] === X)) r.XS.push([(i + t) * r.ds, X]); } } r.XS.sort((a, b) => a[0] - b[0]); }
  for (const r of MAP.routes) { if (r.ref === 'T1') continue; const B = new Map(); for (let i = 1; i < r.n; i++) { const a = Math.atan2(r.x[i] - r.x[i - 1], r.z[i] - r.z[i - 1]); for (const X of near(r.x[i], r.z[i], 9)) { if (Math.abs(X.y - r.y[i]) > 2.5 || Math.abs(Math.sin(a - X.ta)) < .35) continue; const d = Math.abs((r.x[i] - X.x) * Math.cos(X.ta) - (r.z[i] - X.z) * Math.sin(X.ta)), o = B.get(X); if (!o || d < o[0]) B.set(X, [d, i * r.ds]); } } r.XS = [...B].filter(([, o]) => o[0] < 3).map(([X, o]) => [o[1], X]).sort((a, b) => a[0] - b[0]); }
};
/* какие переезды сейчас занимает или скоро займёт трамвай */
PRIO.update = function (dt) {
  PRIO.t += dt; const hot = new Set();
  for (const b of GAME.buses) { if (b.type !== 'tram' || !b.r.XS) continue; const v = Math.max(0, b.v), F = b.s + 2, st = b.stop >= 0 ? b.r.stops[b.stop][0] * b.r.ds : 1e9, soon = b.me ? v > .3 : b.wait > 0 && b.wait < 4 || b.wait <= 0, lim = (b.me ? v < .3 : b.wait > 4) ? 0 : v * 7 + 26;
    for (const [s, X] of b.r.XS) { if (s < b.s - 46) continue; if (s - F > lim) break; if (s > F && s > st + 3 && !(soon && Math.abs(st - b.s) < 1.5)) break; hot.add(X); } }
  for (const X of PRIO.X) { const on = hot.has(X); if (on !== X.on) { X.on = on; X[on ? 't0' : 't1'] = PRIO.t; } }
};
/* светофор: рельсы впереди и трамвай близко — жёлтый, потом красный; g — обычная фаза */
PRIO.green = function (x, z, a, g) {
  const k = Math.round(x) + '_' + Math.round(z) + '_' + Math.round(a * 4); let L = PRIO.sig.get(k); if (!L) { const s = Math.sin(a), c = Math.cos(a); L = PRIO.near(x, z, 34).filter(X => { const dx = X.x - x, dz = X.z - z, f = dx * s + dz * c, o = Math.abs(dx * c - dz * s); return f > -2 && o < 9 && Math.abs(Math.sin(a - X.ta)) > .5; }); PRIO.sig.set(k, L); }
  for (const X of L) if (X.on) return g === 2 && PRIO.t - X.t0 < 2 ? 1 : 0; return g;
};
/* расстояние до рельсов, перед которыми надо ждать, иначе Infinity. F — путь переднего бампера по маршруту r */
PRIO.wait = function (r, F, tail) { for (const [s, X] of r.XS || []) { const go = s - F - 2.6; if (go < -1.2) continue; if (go > 45) break; if (X.on || tail(s)) return Math.max(0, go); } return Infinity; };
/* есть ли провод между остановкой k и следующей */
PRIO.wire = function (r, k) { const W = r.wr || (r.wr = []); k = clamp(k, -1, r.stops.length - 1); if (W[k + 1] === undefined) { const a = k < 0 ? 0 : r.stops[k][0] + 8, b = k + 1 < r.stops.length ? r.stops[k + 1][0] - 16 : r.n - 1; let y = 0, n = 0; for (let i = a; i <= Math.max(a, b) && i < r.n; i += 2) { n++; if (CITY.wire(r.x[i], r.z[i])) y++; } W[k + 1] = !n || y / n > .5; } return W[k + 1]; };
/* у какой остановки стоит трамвай (номер или −1) и с какой стороны платформа: 1 справа, −1 слева, 0 нет */
PRIO.at = b => { const r = b.r; if (Math.abs(b.v) > .05) return -1; for (let k = 0; k < r.stops.length; k++) if (Math.abs(r.stops[k][0] * r.ds - b.s) < 9) return k; return -1; };
PRIO.side = b => { const k = PRIO.at(b); if (k < 0) return 0; const r = b.r, i = r.stops[k][0], x = r.x[i], z = r.z[i]; let m = 8, h = null; for (const q of HUBS.stops || []) { const d = Math.hypot(q.x - x, q.z - z); if (d < m && Math.cos(q.a - b.a) > .5) { m = d; h = q; } } return h ? h.sd : 1; };
/* пантограф трамвая без водителя: меняется только на остановке, пока открыты двери */
PRIO.pan = b => { if (b.wire === undefined) return PRIO.wire(b.r, (b.stop < 0 ? b.r.stops.length : b.stop) - 1); return b.wait > 0 && b.wait < TIMES.DWELL - 2.5 && b.stop >= 0 ? PRIO.wire(b.r, b.stop) : b.wire; };
