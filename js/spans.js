/* Мосты и тоннели, где данных карты не хватает: раздвигаем полосы у тоннеля под Rond-Point Serra и поднимаем два низких моста по дороге в аэропорт.
   Правится до расчёта дорог, вслед за рельефом */
'use strict';
{ const S = window.SPANS = { lifted: [], moved: 0 }, old = MAP.relief;
  MAP.relief = function () { if (old) old.call(MAP); try { apart(); } catch (e) { console.error('spans', e); } try { for (const q of LIFT) lift(...q); } catch (e) { console.error('spans', e); } };
  const starts = () => { const A = new Int32Array(MAP.wayLen.length + 1); for (let i = 0; i < MAP.wayLen.length; i++) A[i + 1] = A[i] + MAP.wayLen[i]; return A; }, key = i => Math.round(MAP.X[i] * 4) + ',' + Math.round(MAP.Z[i] * 4);
  const yOf = i => MAP.ptF[i] & 1 ? MAP.Y[i] : MAP.ground(MAP.X[i], MAP.Z[i]);
  /* Serra: полосы автобана шли в 2–3 м друг от друга и налезали асфальтом и стенками. BOX — где правим */
  const BOX = [3190, 3580, -2835, -2495], inBox = (x, z) => x > BOX[0] && x < BOX[1] && z > BOX[2] && z < BOX[3];
  function apart() {
    const X = MAP.X, Z = MAP.Z, st = starts(), T = [], F = [], cap = { 1: 40, 2: 37 };
    for (let w = 0; w < MAP.wayLen.length; w++) { const c = MAP.wayCls[w], a = st[w], b = st[w + 1] - 1; if (!(c < 7 || c === 9)) continue; let n = 0, low = 0; for (let i = a; i <= b; i++) { if (inBox(X[i], Z[i])) n++; low = Math.max(low, MAP.ground(X[i], Z[i]) - yOf(i)); } if (!n) continue;
      const lanes = Math.max(1, MAP.wayL[w]); if (MAP.wayF[w] & 1 && (c === 1 || c === 9 || c === 2)) MAP.wayW[w] = Math.min(MAP.wayW[w], lanes === 1 ? cap[1] : lanes * cap[2] - (lanes > 2 ? lanes * 3 : 0)); (c === 1 && low > .5 ? T : F).push(w); }
    /* двигаем только нижние полосы; узлы, общие с верхними улицами, стоят на месте */
    const pin = new Set(), nd = new Map(), RM = F.filter(w => MAP.wayCls[w] === 9), FX = F.filter(w => MAP.wayCls[w] !== 9), X0 = Float64Array.from(X), Z0 = Float64Array.from(Z); for (const w of FX) for (let i = st[w]; i < st[w + 1]; i++) pin.add(key(i)); for (const w of [...T, ...RM]) for (let i = st[w]; i < st[w + 1]; i++) { const k = key(i); let o = nd.get(k); if (!o) nd.set(k, o = { L: [], x: X[i], z: Z[i], fix: pin.has(k) || !inBox(X[i], Z[i]) }); o.L.push(i); } const own = new Map(); for (const o of nd.values()) for (const i of o.L) own.set(i, o);
    const push = (i, x, z) => { const o = own.get(i); if (!o || o.fix) return; let dx = X[i] + x - o.x, dz = Z[i] + z - o.z; const m = Math.min(1, 4 / (Math.hypot(dx, dz) || 1)); for (const j of o.L) { X[j] = o.x + dx * m; Z[j] = o.z + dz * m; } };
    const seg = L => L.flatMap(w => Array.from({ length: st[w + 1] - st[w] - 1 }, (_, k) => [w, st[w] + k])), ts = seg(T), fs = seg(FX), rs = seg(RM);
    /* соседние куски одной линии не раздвигаем: сравниваем числа, а не строки; прошли круг и никого не тронули — дальше ничего не изменится */
    const q4 = Math.round, same = (i, j) => q4(X[i] * 4) === q4(X[j] * 4) && q4(Z[i] * 4) === q4(Z[j] * 4); let hot = true;
    for (let q = 0; q < 90 && hot; q++) { hot = false; for (const [w, a] of ts) { const n = Math.max(1, Math.ceil(Math.hypot(X[a + 1] - X[a], Z[a + 1] - Z[a]) / 4)); for (let k = 0; k <= n; k++) { const t = k / n; for (const [G, mob] of [[ts, 1], [rs, 2], [fs, 0]]) for (const [v, b] of G) { if (v === w) continue; const x = lerp(X[a], X[a + 1], t), z = lerp(Z[a], Z[a + 1], t); if (Math.abs(X[b] - x) > 90 || Math.abs(Z[b] - z) > 90) continue;
      const bx = X[b + 1] - X[b], bz = Z[b + 1] - Z[b], u = ((x - X[b]) * bx + (z - Z[b]) * bz) / (bx * bx + bz * bz || 1); if (u < 0 || u > 1 || same(a, b) || same(a + 1, b + 1) || same(a, b + 1) || same(a + 1, b)) continue; const ex = x - X[b] - bx * u, ez = z - Z[b] - bz * u, d = Math.hypot(ex, ez), h = Math.abs(lerp(yOf(b), yOf(b + 1), u) - lerp(yOf(a), yOf(a + 1), t)); if (h > 4.6 || mob !== 1 && h < .5) continue;
      const need = (MAP.wayW[w] + MAP.wayW[v]) / 20 + (mob === 1 ? .5 : 1.3); if (d >= need || d < .05) continue; hot = true; const m = (need - d) / d * (mob ? .16 : .3), px = ex * m, pz = ez * m; push(a, px * (1 - t), pz * (1 - t)); push(a + 1, px * t, pz * t); if (mob) { push(b, -px * (1 - u), -pz * (1 - u)); push(b + 1, -px * u, -pz * u); } } } } }
    for (const o of nd.values()) S.moved = Math.max(S.moved, Math.hypot(X[o.L[0]] - o.x, Z[o.L[0]] - o.z)); S.pair = T;
    const mv = [...ts, ...rs].filter(([, a]) => Math.hypot(X[a] - X0[a], Z[a] - Z0[a]) + Math.hypot(X[a + 1] - X0[a + 1], Z[a + 1] - Z0[a + 1]) > .05); S.shift = 0;
    for (const r of MAP.routes) for (let k = 0; k < r.n; k++) { if (!inBox(r.x[k], r.z[k])) continue; let b = null; for (const [, a] of [...ts, ...rs, ...fs]) { const bx = X0[a + 1] - X0[a], bz = Z0[a + 1] - Z0[a], t = clamp(((r.x[k] - X0[a]) * bx + (r.z[k] - Z0[a]) * bz) / (bx * bx + bz * bz || 1), 0, 1), d = Math.hypot(r.x[k] - X0[a] - bx * t, r.z[k] - Z0[a] - bz * t); if (Math.abs(lerp(yOf(a), yOf(a + 1), t) - r.y[k]) < 1.5 && (!b || d < b[0])) b = [d, a, t]; } if (b && b[0] < 5) { const [, a, t] = b, dx = lerp(X[a] - X0[a], X[a + 1] - X0[a + 1], t), dz = lerp(Z[a] - Z0[a], Z[a + 1] - Z0[a + 1], t); r.x[k] += dx; r.z[k] += dz; S.shift = Math.max(S.shift, Math.hypot(dx, dz)); } } S.mv = mv.length;
  }
  /* мосты: точка на мосту, на сколько метров выше, на какой длине подъёма */
  const LIFT = [[6349, -3463, 1.5, 55], [3925, -2967, .9, 45]];
  function lift(x, z, up, run) {
    const X = MAP.X, Z = MAP.Z, Y = MAP.Y, F = MAP.ptF, st = starts(), at = new Map(), W = [], road = w => MAP.wayCls[w] < 11; for (let w = 0; w < MAP.wayLen.length; w++) if (road(w)) for (let i = st[w]; i < st[w + 1]; i++) if (Math.hypot(X[i] - x, Z[i] - z) < 260) { const L = at.get(key(i)); L ? L.push([i, w]) : at.set(key(i), [[i, w]]); }
    /* плита моста и всё полотно на ней */
    const D = MAP.decks.filter(d => Math.hypot(d.p.reduce((s, p) => s + p[0], 0) / d.p.length - x, d.p.reduce((s, p) => s + p[1], 0) / d.p.length - z) < 60), top = D.length ? D[0].y.reduce((a, b) => a + b, 0) / D[0].y.length : 0;
    for (let w = 0; w < MAP.wayLen.length; w++) { if (!(MAP.wayF[w] & 2) || !road(w)) continue; let n = 1e9; for (let i = st[w]; i < st[w + 1] - 1; i++) { const bx = X[i + 1] - X[i], bz = Z[i + 1] - Z[i], t = clamp(((x - X[i]) * bx + (z - Z[i]) * bz) / (bx * bx + bz * bz || 1), 0, 1); n = Math.min(n, Math.hypot(x - X[i] - bx * t, z - Z[i] - bz * t)); } if (n < 26 && (!D.length || Math.abs(yOf(st[w]) - top) < 4)) W.push(w); }
    const dist = new Map(), q = []; for (const w of W) for (let i = st[w]; i < st[w + 1]; i++) { dist.set(key(i), 0); q.push([0, key(i)]); }
    while (q.length) { q.sort((a, b) => b[0] - a[0]); const [d, k] = q.pop(); if (d > dist.get(k) || d > run) continue; for (const [i, w] of at.get(k) || []) for (const j of [i - 1, i + 1]) { if (j < st[w] || j >= st[w + 1]) continue; const e = d + Math.hypot(X[j] - X[i], Z[j] - Z[i]), n = key(j); if (!(dist.get(n) <= e)) { dist.set(n, e); q.push([e, n]); } } }
    const ease = d => { const t = clamp(1 - d / run, 0, 1); return up * t * t * (3 - 2 * t); }, P = [], done = new Set(); for (const [k, d] of dist) { const h = ease(d); if (h < .02) continue; for (const [i, w] of at.get(k) || []) { if (done.has(i)) continue; done.add(i); const y = yOf(i); P.push([w, i, h, y]); } }
    for (const [, i, h, y] of P) { Y[i] = y + h; F[i] |= 9; } for (const d of D) d.y = d.y.map(v => v + up);
    /* линии автобусов и трамваев едут по поднятому полотну */
    const lifted = new Set(P.map(p => p[1])), seg = []; for (const w of new Set(P.map(p => p[0]))) for (let i = st[w]; i < st[w + 1] - 1; i++) if (lifted.has(i) || lifted.has(i + 1)) seg.push(i); const H = new Map(P.map(p => [p[1], p[2]])), h0 = i => H.get(i) || 0;
    for (const r of MAP.routes) for (let k = 0; k < r.n; k++) { if (Math.abs(r.x[k] - x) > 200 || Math.abs(r.z[k] - z) > 200) continue; let b = null; for (const i of seg) { const bx = X[i + 1] - X[i], bz = Z[i + 1] - Z[i], t = clamp(((r.x[k] - X[i]) * bx + (r.z[k] - Z[i]) * bz) / (bx * bx + bz * bz || 1), 0, 1), d = Math.hypot(r.x[k] - X[i] - bx * t, r.z[k] - Z[i] - bz * t), y = lerp(Y[i] - h0(i), Y[i + 1] - h0(i + 1), t); if (d < 6 && Math.abs(y - r.y[k]) < 1.8 && (!b || d < b[0])) b = [d, lerp(h0(i), h0(i + 1), t)]; } if (b) r.y[k] += b[1]; }
    S.lifted.push({ x, z, up, ways: W, decks: D.length, n: P.length });
  }
  /* опора не стоит на проезжей части: проверяем её всю, а не только середину */
  S.clear = (x, z, ux, uz, w, y) => { for (let o = -w / 2; o <= w / 2 + .01; o += Math.max(.5, w / 12)) if (MAP.roadsAt(x - uz * o, z + ux * o, 1.6).some(r => MAP.wayCls[r.w] !== 7 && r.y < y - 2)) return false; return true; };
}
