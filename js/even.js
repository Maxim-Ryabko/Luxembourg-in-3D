/* Ровные рельсы. Земля сложена из плоских кусков по 30 м, и путь, лежащий на ней, ломался на каждом стыке: до 9 % на 6 м.
   Здесь у трамвайных путей своя плавная высота (перелом не больше 1,5 % на 6 м), земля и соседние улицы подгоняются под неё.
   Работает после всех правок рельефа, до расчёта дорог. Подключать после js/priority, js/airport, js/glacis, js/spans */
'use strict';
(() => {
  const E = window.EVEN = {}, STEP = 8, SIG = 18;
  /* точки пути чаще: между ними рельс прямой, и на 30-метровом куске был бы заметен угол */
  const dense = () => {
    const X = MAP.X, Z = MAP.Z, Y = MAP.Y, F = MAP.ptF, x = [], z = [], y = [], f = [], L = Array.from(MAP.wayLen); let s = 0; const own = i => F[i] & 1 ? Y[i] : MAP.ground(X[i], Z[i]);
    for (let w = 0; w < L.length; w++) { const n = MAP.wayLen[w]; for (let i = s; i < s + n; i++) { x.push(X[i]); z.push(Z[i]); y.push(Y[i]); f.push(F[i]); if (MAP.wayCls[w] !== 10 || i === s + n - 1) continue; const l = Math.hypot(X[i + 1] - X[i], Z[i + 1] - Z[i]), k = Math.ceil(l / STEP), up = (F[i] | F[i + 1]) & 1; for (let q = 1; q < k; q++) { const t = q / k, px = lerp(X[i], X[i + 1], t), pz = lerp(Z[i], Z[i + 1], t); x.push(px); z.push(pz); y.push(up ? lerp(own(i), own(i + 1), t) : MAP.ground(px, pz)); f.push(up ? (F[i] | F[i + 1]) : 0); L[w]++; } } s += n; }
    E.added = x.length - X.length; MAP.X = Float32Array.from(x); MAP.Z = Float32Array.from(z); MAP.Y = Float32Array.from(y); MAP.ptF = F.constructor.from(f); MAP.wayLen = MAP.wayLen.constructor.from(L);
  };
  const run = () => {
    const t0 = performance.now(); dense(); const X = MAP.X, Z = MAP.Z, Y = MAP.Y, F = MAP.ptF, H = MAP.H, H0 = H.slice(), S = MAP.step, NX = MAP.nx, id = new Map(), N = [], at = [];
    const node = i => { const k = Math.round(X[i] * 4) + ',' + Math.round(Z[i] * 4); let n = id.get(k); if (n === undefined) { id.set(k, n = N.length); N.push({ x: X[i], z: Z[i], y0: F[i] & 1 ? Y[i] : MAP.ground(X[i], Z[i]), own: F[i] & 1, br: 0, L: [] }); } return n; };
    for (let w = 0, s = 0; w < MAP.wayLen.length; s += MAP.wayLen[w++]) { if (MAP.wayCls[w] !== 10) continue; for (let i = s; i < s + MAP.wayLen[w]; i++) { const a = node(i); at.push([i, a]); if (MAP.wayF[w] & 6) N[a].br = 1; if (i === s) continue; const b = node(i - 1); if (a === b || N[a].L.some(q => q[0] === b)) continue; const d = Math.max(1, Math.hypot(X[i] - X[i - 1], Z[i] - Z[i - 1])); N[a].L.push([b, d]); N[b].L.push([a, d]); } }
    /* сглаживание как у остывающего стержня: концы путей держим, остальное расходится на SIG метров */
    let y = Float64Array.from(N, n => n.y0), v = y.slice(); const DT = .4, K = Math.round(SIG * SIG / 2 / DT); for (let q = 0; q < K; q++) { for (let i = 0; i < N.length; i++) { const L = N[i].L; if (L.length < 2) { v[i] = y[i]; continue; } let g = 0, m = 0; for (const [j, d] of L) { g += (y[j] - y[i]) / d; m += d / 2; } v[i] = y[i] + DT * g / m; } [y, v] = [v, y]; }
    /* земля: узлы сетки сдвигаем так, чтобы она прошла по новым высотам; потом убираем места, где она выше пути */
    const fit = (x, z, t, over, k) => { const fx = (x - MAP.x0) / S, fz = (z - MAP.z0) / S, i = fx | 0, j = fz | 0, u = fx - i, w = fz - j, a = j * NX + i; if (i < 0 || j < 0 || i >= NX - 1 || j >= MAP.nz - 1) return; const P = u + w <= 1 ? [[a, 1 - u - w], [a + 1, u], [a + NX, w]] : [[a + NX + 1, u + w - 1], [a + NX, 1 - u], [a + 1, 1 - w]]; let h = 0, q = 0; for (const [n, c] of P) { h += H[n] * c; q += c * c; } const d = t - h; if (over && d > -.05) return; for (const [n, c] of P) H[n] = clamp(H[n] + k * (over ? d + .03 : d) * c / q, H0[n] - 1.1, H0[n] + 1.1); };
    const G = N.map((n, i) => [n, y[i]]).filter(([n]) => !n.br && Math.abs(n.y0 - MAP.ground(n.x, n.z)) < .8); for (let q = 0; q < 40; q++) for (let i = 0; i < G.length; i++) { const [n, t] = G[q & 1 ? G.length - 1 - i : i]; fit(n.x, n.z, t, false, .35); } for (let q = 0; q < 30; q++) for (const [n, t] of G) for (const [a, b] of [[0, 0], [1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6]]) fit(n.x + a, n.z + b, t, true, .6);
    /* своя высота путям; улицы рядом с путями и всё, что держит высоту от земли, сдвигаем вместе с ними */
    const C = new Map(); N.forEach((n, i) => { const k = Math.floor(n.x / 20) * 10007 + Math.floor(n.z / 20), A = C.get(k); A ? A.push(i) : C.set(k, [i]); });
    const H1 = H.slice(), g0 = (x, z) => { MAP.H = H0; const h = MAP.ground(x, z); MAP.H = H; return h; };
    const move = (x, z, h, bridge) => { let d = 99, e = 0; const I = Math.floor(x / 20), J = Math.floor(z / 20); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const i of C.get((I + a) * 10007 + J + b) || []) { const n = N[i], r = Math.hypot(n.x - x, n.z - z); if (r < d && Math.abs(n.y0 - h) < 1.6) { d = r; e = y[i] - n.y0; } } const w = clamp((15 - d) / 9, 0, 1), a = g0(x, z), o = bridge || Math.abs(h - a) > 1.5 ? 0 : MAP.ground(x, z) - a; return h + lerp(o, e, w); };
    for (let w = 0, s = 0; w < MAP.wayLen.length; s += MAP.wayLen[w++]) { if (MAP.wayCls[w] === 10) continue; for (let i = s; i < s + MAP.wayLen[w]; i++) if (F[i] & 1) Y[i] = move(X[i], Z[i], Y[i], MAP.wayF[w] & 6); }
    for (const r of MAP.routes) for (let i = 0; i < r.n; i++) r.y[i] = move(r.x[i], r.z[i], r.y[i]); for (const d of MAP.decks) d.y = d.y.map((h, i) => move(d.p[i][0], d.p[i][1], h, true)); for (const r of MAP.trainTracks || []) for (let i = 0; i < r.n; i++) r.y[i] = move(r.x[i], r.z[i], r.y[i]);
    for (const [i, n] of at) { Y[i] = y[n]; F[i] |= 9; }
    E.stat = { nodes: N.length, added: E.added, moved: +N.reduce((m, n, i) => Math.max(m, Math.abs(y[i] - n.y0)), 0).toFixed(2), ground: +G.reduce((m, [n, t]) => Math.max(m, Math.abs(MAP.ground(n.x, n.z) - t)), 0).toFixed(2), rms: +Math.sqrt(G.reduce((s, [n, t]) => s + (MAP.ground(n.x, n.z) - t) ** 2, 0) / G.length).toFixed(3), H: +H.reduce((m, h, i) => Math.max(m, Math.abs(h - H0[i])), 0).toFixed(2), ms: Math.round(performance.now() - t0) };
  };
  const rel = MAP.relief; MAP.relief = function () { if (rel) rel.call(MAP); try { run(); } catch (e) { console.error('even', e); } };
  /* трамвай едет по той же плавной высоте: остатки мелкой ряби от соседних улиц убираем */
  const init = PRIO.init; PRIO.init = function () {
    for (const r of MAP.routes) { if (r.ref !== 'T1') continue; const k = Math.round(24 / r.ds), y = Float32Array.from(r.y, (h, i) => { let b = null; for (const q of MAP.roadsAt(r.x[i], r.z[i], .5)) if (MAP.wayCls[q.w] === 10 && Math.abs(q.y - h) < 1.5 && (!b || q.d < b.d)) b = q; return b ? b.y : h; }); for (let i = 0; i < r.n; i++) { const m = Math.min(k, i, r.n - 1 - i); let s = 0, w = 0; for (let j = -m; j <= m; j++) { const e = Math.exp(-((j * r.ds / 8) ** 2) / 2); s += e * y[i + j]; w += e; } r.y[i] = s / w; } }
    return init.apply(PRIO, arguments);
  };
})();
