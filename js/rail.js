/* Железная дорога: платформы Gare Centrale, станция Pfaffenthal-Kirchberg с фуникулёром, Howald и Cents-Hamm.
   RAIL.init(scene) один раз после CITY.init и HUBS.init (до CITY.index), RAIL.update(dt, x, z) каждый кадр.
   Края платформ, лестницы, лифты и навесы: © участники OpenStreetMap (ODbL); вид — по фотографиям Wikimedia Commons. */
'use strict';
window.RAIL = { groups: [], cars: [], plats: [], t: 0, tris: 0 };
(() => {
  const K = {}, GAP = 1.78, TOP = .72;   // зазор от оси пути до края платформы и высота платформы над землёй у рельсов
  const mine = new Set(); let scene, glassM, maskM, rails = [], signs = new Map();
  const g = (x, z) => MAP.ground(x, z), hyp = Math.hypot;

  /* ---------- пути и препятствия ---------- */
  function loadRails(x0, x1, z0, z1) {
    rails = []; const add = (ax, az, bx, bz) => { if (Math.max(ax, bx) > x0 && Math.min(ax, bx) < x1 && Math.max(az, bz) > z0 && Math.min(az, bz) < z1) rails.push([ax, az, bx - ax, bz - az]); };
    for (let w = 0; w < MAP.wayLen.length; w++) if (MAP.wayCls[w] === 11) for (let a = MAP.start[w]; a < MAP.start[w + 1] - 1; a++) add(MAP.X[a], MAP.Z[a], MAP.X[a + 1], MAP.Z[a + 1]);
    for (const t of MAP.trainTracks) for (let i = 0; i < t.n - 1; i++) add(t.x[i], t.z[i], t.x[i + 1], t.z[i + 1]);
  }
  const railD = (x, z) => { let m = 1e9; for (const [ax, az, dx, dz] of rails) { let t = ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1); t = t < 0 ? 0 : t > 1 ? 1 : t; const ex = x - ax - dx * t, ez = z - az - dz * t; if (ex >= m || ex <= -m || ez >= m || ez <= -m) continue; const d = hyp(ex, ez); if (d < m) m = d; } return m; };
  const house = (x, z) => { const b = MAP.buildingAt(x, z); return b >= 0 && !mine.has(b); };
  const road = (x, z, y, e = .4) => MAP.roadsAt(x, z, e).some(r => Math.abs(r.y - y) < 3);
  const take = (x, z) => { const b = MAP.buildingAt(x, z); if (b >= 0) { mine.add(b); CITY.custom.add(b); if (CITY.lift) CITY.lift.delete(b); } return b; };

  /* ---------- группа: B — твёрдое, L — стекло, D — то, что ниже земли, M — вырез в земле, S — таблички ---------- */
  function put(x, z, R, fill) {
    const G = new T3.Group(), S = new T3.Group(), B = new Buf(), T = B.top = new Buf(), L = new Buf(), D = new Buf(), M = new Buf(); fill(B, L, D, M, S);
    const deep = [];
    for (const [b, m, order, sh] of [[B, CITY.mat.solid, 0, 1], [T, CITY.mat.side, 0, 0], [L, glassM, 0, 0], [D, CITY.mat.solid, -3, 0], [M, maskM, -2, 0]]) if (b.v) { const o = new T3.Mesh(b.geo(), m); o.castShadow = !!sh; o.receiveShadow = m !== maskM; o.renderOrder = order; if (order) deep.push(o); G.add(o); RAIL.tris += b.i.length / 3; }
    G.add(S); G.traverse(o => { o.updateMatrix(); o.matrixAutoUpdate = false; }); scene.add(G); RAIL.groups.push({ x, z, R, G, S, deep });
  }
  function sign(S, text, x, y, z, a, w, h, bg = '#1f3f94', fg = '#ffffff', both = true) {
    const k = [text, w, h, bg, fg, both].join('|'); if (!signs.has(k)) signs.set(k, CITY.sign(text, 0, 0, 0, 0, w, h, bg, fg, both));
    const o = signs.get(k).clone(); o.position.set(x, y, z); o.rotation.y = a; S.add(o); RAIL.tris += both ? 4 : 2;
  }

  /* ---------- платформа вдоль края edge; side = ±1 — в какую сторону от края она уходит ---------- */
  function platform(edge, side, o = {}) {
    const cum = [0]; for (let i = 1; i < edge.length; i++) cum.push(cum[i - 1] + hyp(edge[i][0] - edge[i - 1][0], edge[i][1] - edge[i - 1][1])); const len = cum[cum.length - 1];
    const raw = s => { let i = 1; while (i < edge.length - 1 && cum[i] < s) i++; const t = (s - cum[i - 1]) / (cum[i] - cum[i - 1] || 1); return [lerp(edge[i - 1][0], edge[i][0], t), lerp(edge[i - 1][1], edge[i][1], t)]; };
    const dirAt = s => { const a = raw(Math.max(0, s - 7)), b = raw(Math.min(len, s + 7)), l = hyp(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
    const near = (x, z) => { let bs = 0, bd = 1e9; for (let s = 0; s <= len; s += 1) { const p = raw(s), d = hyp(p[0] - x, p[1] - z); if (d < bd) { bd = d; bs = s; } } return bs; };
    // выемки под лестницы: точка верха и точка низа лестницы
    const holes = (o.holes || []).map(([x0, z0, x1, z1, w]) => ({ s0: near(x0, z0), s1: near(x1, z1), x: x0, z: z0, w }));
    const st = new Set(); for (let s = 0; s < len; s += 11) st.add(s); st.add(len); for (const h of holes) { st.add(h.s0); st.add(h.s1); }
    let row = [...st].sort((a, b) => a - b).filter((s, i, A) => !i || s - A[i - 1] > .05 || holes.some(h => h.s0 === s || h.s1 === s)).map(s => {
      const p = raw(s), d = dirAt(s), n = [-d[1] * side, d[0] * side], at = q => [p[0] + n[0] * q, p[1] + n[1] * q]; let a = 0; while (a < 4 && railD(...at(a)) < GAP) a += .05;
      const gy = g(...at(a)), max = typeof o.max === 'function' ? o.max(...p) : o.max || 20; let b = a, isle = false;
      while (b - a < max) { const q = at(b + .15); if (railD(...q) < GAP) { isle = true; break; } if (house(...q) || road(...q, gy) || g(...q) > gy + TOP + .5) break; b += .15; }
      return { s, p, d, n, a, b, isle, gy };
    });
    // узкие концы отрезаем, ширину сглаживаем в меньшую сторону
    while (row.length && row[0].b - row[0].a < 2.2) row.shift(); while (row.length && row[row.length - 1].b - row[row.length - 1].a < 2.2) row.pop(); if (row.length < 2) return null;
    row.forEach((r, i) => { const y = []; for (let k = -2; k <= 2; k++) y.push(row[clamp(i + k, 0, row.length - 1)].gy); r.y = Math.max(y.reduce((q, v) => q + v, 0) / 5, r.gy - .1, g(r.p[0] + r.n[0] * r.b, r.p[1] + r.n[1] * r.b) - .45) + TOP; });
    const P = { row, len, side, holes, near, s0: row[0].s, s1: row[row.length - 1].s, isle: row.filter(r => r.isle).length > row.length / 2 };
    /* f: 0 — край у пути, 1 — дальний край; или отступ в метрах от края */
    P.get = s => { let i = 1; while (i < row.length - 1 && row[i].s < s) i++; const A = row[i - 1], C = row[i], t = clamp((s - A.s) / (C.s - A.s || 1), 0, 1), m = k => lerp(A[k], C[k], t), v = (k, j) => lerp(A[k][j], C[k][j], t); return { p: [v('p', 0), v('p', 1)], n: [v('n', 0), v('n', 1)], d: [v('d', 0), v('d', 1)], a: m('a'), b: m('b'), y: m('y'), w: m('b') - m('a') }; };
    P.at = (s, q, h = 0) => { const r = P.get(s); return [r.p[0] + r.n[0] * (r.a + q), r.y + h, r.p[1] + r.n[1] * (r.a + q)]; };
    P.ang = s => { const d = P.get(s).d; return Math.atan2(d[0], d[1]); };
    P.off = (s, x, z) => { const r = P.get(s); return (x - r.p[0]) * r.n[0] + (z - r.p[1]) * r.n[1] - r.a; };
    for (const h of holes) { h.s0 = clamp(h.s0, P.s0, P.s1); h.s1 = clamp(h.s1, P.s0, P.s1); const w = P.get(h.s0).w; h.o = clamp(P.off(h.s0, h.x, h.z), 1.9 + h.w / 2, Math.max(1.9 + h.w / 2, w - (P.isle ? 1.9 : .5) - h.w / 2)); }
    for (let i = 0; i < row.length - 1; i += 2) { const e = o.yard || 3, L = [row[i], row[Math.min(i + 2, row.length - 1)]].flatMap(r => [r.a - e, r.b + e].map(q => [r.p[0] + r.n[0] * q, r.p[1] + r.n[1] * q])); CITY.yards.push([Math.min(...L.map(v => v[0])), Math.min(...L.map(v => v[1])), Math.max(...L.map(v => v[0])), Math.max(...L.map(v => v[1]))]); }
    RAIL.plats.push(P); return P;
  }
  function deck(P, B, D, M, L) {
    const R = P.row; for (let i = 0; i < R.length - 1; i++) {
      const A = R[i], C = R[i + 1], wa = A.b - A.a, wc = C.b - C.a, m = (A.s + C.s) / 2, Q = (r, q, y = r.y) => [r.p[0] + r.n[0] * (r.a + q), y, r.p[1] + r.n[1] * (r.a + q)];
      const pave = K.pave2, strip = (a0, a1, c0, c1, c) => (c === pave ? B.top : B).face([Q(A, a0), Q(C, c0), Q(C, c1), Q(A, a1)], 0, 1, 0, c);
      strip(0, .4, 0, .4, K.edge); strip(.4, .95, .4, .95, pave); strip(.95, 1.25, .95, 1.25, K.tact);
      let e = 0; if (P.isle) { e = 1.25; strip(wa - .4, wa, wc - .4, wc, K.edge); strip(wa - .95, wa - .4, wc - .95, wc - .4, pave); strip(wa - 1.25, wa - .95, wc - 1.25, wc - .95, K.tact); }
      const h = P.holes.find(h => m > Math.min(h.s0, h.s1) && m < Math.max(h.s0, h.s1)); if (h) { const l = h.o - h.w / 2, r = h.o + h.w / 2; strip(1.25, l, 1.25, l, pave); strip(r, wa - e, r, wc - e, pave); } else strip(1.25, wa - e, 1.25, wc - e, pave);
      const low = r => Math.min(r.gy, g(r.p[0] + r.n[0] * r.b, r.p[1] + r.n[1] * r.b)) - .6;
      for (const [qa, qc, s] of [[0, 0, -1], [wa, wc, 1]]) B.face([Q(A, qa), Q(C, qc), Q(C, qc, low(C)), Q(A, qa, low(A))], A.n[0] * s, 0, A.n[1] * s, K.conc);
    }
    for (const [r, s] of [[R[0], -1], [R[R.length - 1], 1]]) { const Q = (q, y) => [r.p[0] + r.n[0] * (r.a + q), y, r.p[1] + r.n[1] * (r.a + q)], w = r.b - r.a; B.face([Q(0, r.y), Q(w, r.y), Q(w, r.y - 1.4), Q(0, r.y - 1.4)], r.d[0] * s, 0, r.d[1] * s, K.conc); }
    for (const h of P.holes) stairwell(P, h, B, D, M, L);
  }
  /* лестница под землю: настоящая выемка. Глубокая часть рисуется раньше земли, вырез M не даёт земле её закрасить */
  function stairwell(P, h, B, D, M, L) {
    const n = 16, dep = 4.6, l = h.o - h.w / 2, r = h.o + h.w / 2, S = t => lerp(h.s0, h.s1, t), dir = Math.sign(h.s1 - h.s0), d = P.get(h.s0).d, shade = (c, t) => c.map(v => v * (1 - .82 * t));
    for (let i = 0; i < n; i++) {
      const t0 = i / n, t1 = (i + 1) / n, y0 = -dep * t0, y1 = -dep * t1; D.face([P.at(S(t0), l, y0 - dep / n), P.at(S(t0), r, y0 - dep / n), P.at(S(t1), r, y1), P.at(S(t1), l, y1)], 0, 1, 0, shade(K.step, t0)); D.face([P.at(S(t0), l, y0), P.at(S(t0), r, y0), P.at(S(t0), r, y1), P.at(S(t0), l, y1)], d[0] * dir, 0, d[1] * dir, shade(K.stepD, t0));
      if (i % 4 === 0) { const t2 = (i + 4) / n, nn = P.get(S(t0)).n; for (const [q, s] of [[l, 1], [r, -1]]) D.face([P.at(S(t0), q), P.at(S(t2), q), P.at(S(t2), q, -dep), P.at(S(t0), q, -dep)], nn[0] * s, 0, nn[1] * s, shade(K.conc, .2 + t0 * .6)); const lift = p => [p[0], g(p[0], p[2]) + .15, p[2]]; for (let k = 0; k < 2; k++) { const a = lerp(t0, t2, k / 2), b = lerp(t0, t2, (k + 1) / 2); M.face([lift(P.at(S(a), l)), lift(P.at(S(b), l)), lift(P.at(S(b), r)), lift(P.at(S(a), r))], 0, 1, 0, K.dark); } }
    }
    D.face([P.at(h.s1, l), P.at(h.s1, r), P.at(h.s1, r, -dep), P.at(h.s1, l, -dep)], -d[0] * dir, 0, -d[1] * dir, shade(K.conc, .75));
    // стеклянное ограждение с трёх сторон и поручни
    for (const q of [l - .06, r + .06]) { for (let i = 0; i < 3; i++) L.face([P.at(S(i / 3), q), P.at(S((i + 1) / 3), q), P.at(S((i + 1) / 3), q, 1.1), P.at(S(i / 3), q, 1.1)], P.get(h.s0).n[0], 0, P.get(h.s0).n[1], K.glass); B.beam(P.at(h.s0, q, 1.12), P.at(h.s1, q, 1.12), .08, K.steel); }
    L.face([P.at(h.s1, l), P.at(h.s1, r), P.at(h.s1, r, 1.1), P.at(h.s1, l, 1.1)], d[0], 0, d[1], K.glass); B.beam(P.at(h.s1, l, 1.12), P.at(h.s1, r, 1.12), .08, K.steel);
  }

  /* ---------- навес: волнистая тёмная кромка, деревянный потолок, наклонные стойки ---------- */
  function canopy(P, B, s0, s1, o = {}) {
    s0 = Math.max(s0, P.s0 + .5); s1 = Math.min(s1, P.s1 - .5); if (s1 - s0 < 8) return; const n = Math.max(1, Math.round((s1 - s0) / 10)), wave = o.wave ?? .5, H = s => (o.h || 4.7) + wave * Math.sin(s / 31 + (o.ph || 0)), in0 = .3, th = o.th || .5, lim = o.w || 99;
    const sec = s => { const w = P.get(s).w, b = Math.min(w - (P.isle ? in0 : .1), lim), h = H(s); return [P.at(s, in0, h), P.at(s, b, h + (o.tilt || 0)), P.at(s, in0, h + th), P.at(s, b, h + th + (o.tilt || 0)), b]; };
    let q = sec(s0); const N = P.get(s0).n, d = P.get(s0).d; const cap = (q, s) => B.face([q[0], q[1], q[3], q[2]], d[0] * s, 0, d[1] * s, K.fascia); cap(q, -1);
    for (let i = 0; i < n; i++) { const r = sec(lerp(s0, s1, (i + 1) / n)); B.face([q[2], r[2], r[3], q[3]], 0, 1, 0, K.roof); B.face([q[0], r[0], r[1], q[1]], 0, -1, 0, o.under || K.wood); B.face([q[0], r[0], r[2], q[2]], -N[0], 0, -N[1], K.fascia); B.face([q[1], r[1], r[3], q[3]], N[0], 0, N[1], K.fascia); q = r; }
    cap(q, 1);
    const m = Math.max(1, Math.round((s1 - s0) / 14)); for (let i = 0; i < m; i++) { const s = lerp(s0, s1, (i + .5) / m), b = sec(s)[4]; for (const f of o.back ? [b - .35] : [b * .3, b * .7]) { if (P.holes.some(h => s > Math.min(h.s0, h.s1) - 1 && s < Math.max(h.s0, h.s1) + 1 && Math.abs(f - h.o) < h.w / 2 + .25)) continue; const k = o.back ? 0 : 1.1 * (i % 2 ? 1 : -1); B.beam(P.at(s, f), P.at(clamp(s + k, P.s0, P.s1), f, H(s + k) + .1), o.col || .22, o.back ? K.conc : K.steel); if (!o.back && f < b / 2) { const a = P.at(s, b * .5, H(s) - .05); B.box(a[0], a[1], a[2], .3, .06, 3, K.lamp, P.ang(s)); } } }
  }
  /* скамья, часы, синяя табличка, указатель пути, урна */
  const bench = (P, B, s, q) => { const a = P.ang(s), p = P.at(s, q); B.box(p[0], p[1] + .46, p[2], .5, .07, 2.4, K.bench, a); for (const t of [-.9, .9]) { const e = P.at(s + t, q); B.box(e[0], e[1] + .22, e[2], .4, .44, .08, K.steel, a); } };
  function clockAt(P, B, s, q, h, pole) {
    const r = P.get(s), a = P.ang(s), c = P.at(s, q, h), [dx, dz] = r.d, R = .46; if (pole) { const b = P.at(s, q); B.box(b[0], b[1] + h / 2 - .2, b[2], .12, h - .3, .12, K.steel, a); } else B.beam(P.at(s, q, h + R), P.at(s, q, h + .95), .07, K.steel);
    for (const k of [-1, 1]) { const e = (u, v, o) => [c[0] + dz * u * k + dx * o * k, c[1] + v, c[2] - dx * u * k + dz * o * k], C1 = (R, o) => Array.from({ length: 10 }, (_, i) => e(Math.cos(i * Math.PI / 5) * R, Math.sin(i * Math.PI / 5) * R, o)); B.face(C1(R, .06), dx * k, 0, dz * k, K.dark); B.face(C1(R * .87, .075), dx * k, 0, dz * k, K.white); for (const [t, l, w] of [[2.2, .22, .05], [.9, .33, .035]]) { const u = Math.cos(t), v = Math.sin(t); B.face([e(-v * w, u * w, .09), e(v * w, -u * w, .09), e(u * l + v * w * .5, v * l - u * w * .5, .09), e(u * l - v * w * .5, v * l + u * w * .5, .09)], dx * k, 0, dz * k, K.dark); } }
  }
  const name = (P, S, B, s, q, text, w, h = 2.9, post = false) => { const p = P.at(s, q, h), a = P.ang(s); sign(S, text, p[0], p[1], p[2], a + Math.PI / 2, w, .5); if (post) for (const t of [-w / 2 + .1, w / 2 - .1]) { const e = P.at(s + t, q); B.box(e[0], e[1] + h / 2, e[2], .09, h, .09, K.steel, a); } };
  const track = (P, S, s, q, n, h = 3.6, B) => { const p = P.at(s, q, h); if (B) { const e = P.at(s, q); B.box(e[0], e[1] + h / 2 - .2, e[2], .09, h - .3, .09, K.steel); } sign(S, String(n), p[0], p[1], p[2], P.ang(s), .7, .7); };
  /* стеклянный павильон ожидания */
  function shelter(B, L, x, y, z, a, len, dep, back) { const s = Math.sin(a), c = Math.cos(a), at = (t, o) => [x + s * t + c * o, z + c * t - s * o]; B.box(x, y + 2.55, z, dep + .3, .14, len + .3, K.fascia, a); const b = at(0, back * dep / 2); L.box(b[0], y + 1.3, b[1], .05, 2.2, len, K.glass, a); for (const t of [-len / 2, len / 2]) { const e = at(t, 0); L.box(e[0], y + 1.3, e[1], dep, 2.2, .05, K.glass, a); for (const o of [-dep / 2, dep / 2]) { const q = at(t, o); B.box(q[0], y + 1.25, q[1], .1, 2.5, .1, K.steel, a); } } const e = at(0, back * (dep / 2 - .4)); B.box(e[0], y + .46, e[1], .45, .07, len * .6, K.bench, a); }
  /* лестничный марш между двумя точками: косоур, ступени, стенки; roof — стеклянный верх */
  function flight(B, L, a, b, w, o = {}) {
    const dx = b[0] - a[0], dz = b[2] - a[2], l = hyp(dx, dz) || 1, nx = -dz / l * w / 2, nz = dx / l * w / 2, Q = (p, k, h) => [p[0] + nx * k, p[1] + h, p[2] + nz * k], c = o.c || K.conc, n = Math.max(2, Math.round(l / 1.6)), rail = o.rail ?? 1.05;
    for (let i = 0; i < n; i++) { const p = a.map((v, j) => lerp(v, b[j], i / n)), q = a.map((v, j) => lerp(v, b[j], (i + 1) / n)), y = Math.max(p[1], q[1]), up = b[1] > a[1], e = up ? p : q, lo = Math.min(p[1], q[1]); const A = [p[0], y, p[2]], C = [q[0], y, q[2]]; B.face([Q(A, -1, 0), Q(C, -1, 0), Q(C, 1, 0), Q(A, 1, 0)], 0, 1, 0, i % 2 ? K.step : K.stepD); B.face([Q([e[0], lo, e[2]], -1, 0), Q([e[0], lo, e[2]], 1, 0), Q([e[0], y, e[2]], 1, 0), Q([e[0], y, e[2]], -1, 0)], up ? -dx : dx, 0, up ? -dz : dz, K.stepD); }
    B.face([Q(a, -1, -.35), Q(b, -1, -.35), Q(b, 1, -.35), Q(a, 1, -.35)], 0, -1, 0, c); for (const k of [-1, 1]) { B.face([Q(a, k, -.35), Q(b, k, -.35), Q(b, k, o.glass ? .3 : rail), Q(a, k, o.glass ? .3 : rail)], nx * k, 0, nz * k, c); if (o.glass) { L.face([Q(a, k, .3), Q(b, k, .3), Q(b, k, 2.7), Q(a, k, 2.7)], nx * k, 0, nz * k, K.glass); B.beam(Q(a, k, 2.7), Q(b, k, 2.7), .14, K.steel); } else B.beam(Q(a, k, rail), Q(b, k, rail), .1, K.steel); }
    if (o.glass) { L.face([Q(a, -1, 2.75), Q(b, -1, 2.75), Q(b, 1, 2.75), Q(a, 1, 2.75)], 0, 1, 0, K.glass); const m = Math.round(l / 3.5); for (let i = 0; i <= m; i++) { const p = a.map((v, j) => lerp(v, b[j], i / m)); B.beam(Q(p, -1, 2.75), Q(p, 1, 2.75), .1, K.steel); } }
  }
  /* лифт: бетонная или стеклянная шахта */
  function lift(B, L, x, z, y0, y1, w, d, a, glass) { if (glass) { L.box(x, (y0 + y1) / 2, z, w, y1 - y0, d, K.glass, a); const s = Math.sin(a), c = Math.cos(a); for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) B.box(x + c * i * w / 2 + s * j * d / 2, (y0 + y1) / 2, z - s * i * w / 2 + c * j * d / 2, .16, y1 - y0, .16, K.steel, a); B.box(x, y1 + .1, z, w + .3, .2, d + .3, K.steel, a); } else { B.box(x, (y0 + y1) / 2, z, w, y1 - y0, d, K.conc, a); B.box(x, y1 + .1, z, w + .3, .25, d + .3, K.fascia, a); const s = Math.sin(a), c = Math.cos(a); for (const k of [-1, 1]) B.box(x + s * k * (d / 2 + .02), y0 + 1.1, z + c * k * (d / 2 + .02), 1.2, 2.2, .06, K.dark, a); } }
  /* пешеходный мост по ломаной: плита, перила, крыша */
  function walkway(B, L, pts, w, o = {}) {
    for (let i = 0; i < pts.length - 1; i++) { const [a, b] = [pts[i], pts[i + 1]], dx = b[0] - a[0], dz = b[2] - a[2], l = hyp(dx, dz), nx = -dz / l * w / 2, nz = dx / l * w / 2, Q = (p, k, h) => [p[0] + nx * k, p[1] + h, p[2] + nz * k], n = Math.max(1, Math.round(l / 5)); B.face([Q(a, -1, 0), Q(b, -1, 0), Q(b, 1, 0), Q(a, 1, 0)], 0, 1, 0, K.pave); B.face([Q(a, -1, -.5), Q(b, -1, -.5), Q(b, 1, -.5), Q(a, 1, -.5)], 0, -1, 0, K.steel);
      for (const k of [-1, 1]) { B.face([Q(a, k, -.5), Q(b, k, -.5), Q(b, k, .15), Q(a, k, .15)], nx * k, 0, nz * k, K.steel); L.face([Q(a, k, .15), Q(b, k, .15), Q(b, k, 1.2), Q(a, k, 1.2)], nx * k, 0, nz * k, K.glass); B.beam(Q(a, k, 1.2), Q(b, k, 1.2), .1, K.steel); if (o.roof) for (let j = 0; j <= n; j++) { const p = a.map((v, m) => lerp(v, b[m], j / n)); B.beam(Q(p, k, 0), Q(p, k, 2.8), .12, K.steel); } }
      if (o.roof) { const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 2.9, (a[2] + b[2]) / 2]; if (Math.abs(a[1] - b[1]) < .2) B.box(...m, w + .5, .2, l + .4, K.fascia, Math.atan2(dx, dz)); } }
  }

  /* ========== Gare Centrale ========== */
  function gare() {
    loadRails(120, 520, 940, 1560);
    const E = { 3: [[262.6, 1438.5], [307.8, 1313], [340.2, 1223.1], [347.1, 1203.9], [421.4, 997.3]], 5: [[280, 1444.3], [316.1, 1339.9], [323.7, 1318.4], [335, 1286.5], [346.4, 1254.4], [360.6, 1214.5], [367.3, 1195.6], [402.1, 1097.4], [418.1, 1039.8]], 7: [[265.8, 1503.7], [280.6, 1467.6], [291.9, 1434.6], [324.2, 1342.7], [343.2, 1289.3], [354.2, 1257.1], [368.2, 1217], [375.1, 1198], [398.6, 1134], [407.6, 1107.1]], 9: [[294.9, 1475.4], [304.3, 1453.3], [314.4, 1428], [341.8, 1348.8], [349.4, 1327.4], [360.6, 1295.3], [372.2, 1263.1], [386.3, 1223.1], [393.6, 1203.6], [404.1, 1171.1], [407.2, 1159.6]], 11: [[322.9, 1448.3], [329.6, 1433.9], [338.4, 1412.5], [347.4, 1388.6], [358, 1358.4], [366.4, 1333.2], [377.9, 1301.2], [389.2, 1268.7], [403.5, 1229.3], [410.7, 1205.6], [415.9, 1185.8], [421.9, 1153]], 13: [[334.5, 1455.5], [347.8, 1431.3], [359.9, 1406.8], [369.1, 1384], [396.3, 1307.7], [407.9, 1275.3], [422.2, 1234.9], [429.6, 1214.5]] };
    // лестницы вниз: [верх x, z, низ x, z, ширина]
    const HO = { 5: [[342.7, 1253.2, 337.4, 1268, 3.2], [306.5, 1356, 311.5, 1342, 2.4]], 7: [[359.6, 1258.9, 354.3, 1273.7, 3.2], [322.5, 1364, 328, 1349, 2.4]], 9: [[376.9, 1264.7, 371.6, 1279.5, 3.2], [383.5, 1303, 387.3, 1290.8, 2.2]], 11: [[394.4, 1270.6, 389.1, 1285.4, 3.2], [400.8, 1309.3, 405.1, 1297.1, 2.2]], 13: [[412.3, 1276.9, 407, 1291.7, 3.2]] };
    const side = { 3: -1, 5: -1, 7: 1, 9: 1, 11: 1, 13: 1 }, PS = {};
    put(350, 1250, 2300, (B, L, D, M, S) => {
      for (const k in E) { const P = platform(E[k], side[k], { max: k === '3' ? 8 : 13, holes: HO[k], yard: 14 }); if (P) { PS[k] = P; deck(P, B, D, M, L); } }
      // стеклянная труба-переход над путями (пассерель Гар — Боннвуа)
      const T0 = [337.4, 1200.4], T1 = [430.4, 1226.5], y = Math.max(...[0, .25, .5, .75, 1].map(t => g(lerp(T0[0], T1[0], t), lerp(T0[1], T1[1], t)))) + 7.9, tl = hyp(T1[0] - T0[0], T1[1] - T0[1]), ux = (T1[0] - T0[0]) / tl, uz = (T1[1] - T0[1]) / tl, R = 2.7, nb = 14, A = [-35, 5, 45, 90, 135, 175, 215].map(v => v * Math.PI / 180), V = (t, k, r = R) => [T0[0] + ux * t - uz * Math.cos(A[k]) * r, y + 1.5 + Math.sin(A[k]) * r, T0[1] + uz * t + ux * Math.cos(A[k]) * r];
      for (let i = 0; i <= nb; i++) { const t = tl * i / nb; for (let k = 0; k < 6; k++) { B.beam(V(t, k), V(t, k + 1), .2, K.steel); if (i) { const p = tl * (i - 1) / nb, a = (A[k] + A[k + 1]) / 2; L.face([V(p, k), V(t, k), V(t, k + 1), V(p, k + 1)], -uz * Math.cos(a), Math.sin(a), ux * Math.cos(a), K.glass); } } }
      { const F = (t, o, h) => [T0[0] + ux * t - uz * o, y + h, T0[1] + uz * t + ux * o]; B.face([F(0, -2.2, 0), F(tl, -2.2, 0), F(tl, 2.2, 0), F(0, 2.2, 0)], 0, 1, 0, K.pave); B.face([F(0, -1.6, -.8), F(tl, -1.6, -.8), F(tl, 1.6, -.8), F(0, 1.6, -.8)], 0, -1, 0, K.steel); for (const s of [-1, 1]) B.face([F(0, 2.2 * s, 0), F(tl, 2.2 * s, 0), F(tl, 1.6 * s, -.8), F(0, 1.6 * s, -.8)], -uz * s, -.5, ux * s, K.steel); B.beam(F(0, 0, 3.85), F(tl, 0, 3.85), .7, K.fascia); }
      const y2 = y; walkway(B, L, [[430.4, y2, 1226.5], [436.5, y2, 1215.8], [476.2, y2, 1218.1], [496.9, y2, 1219.3], [502.3, y2, 1219.7]], 3, { roof: true });
      for (const [x, z] of [[448, 1216.5], [462, 1217.3], [476.2, 1218.1], [489, 1218.9]]) if (railD(x, z) > 2.4 && !road(x, z, g(x, z), 1) && !house(x, z)) B.box(x, (g(x, z) + y) / 2 - .5, z, .7, y - g(x, z), .7, K.conc);
      if (!house(502.3, 1219.7)) lift(B, L, 502.3, 1221.8, g(502, 1221) - .5, y + 3.4, 2.4, 2.4, .1, true);
      { const e = [503, g(503, 1206), 1205.5]; if (!road(503, 1206, e[1], 1) && !house(503, 1206)) flight(B, L, [502.6, y, 1218], e, 2.4); }
      // у каждой платформы: лифт, крытая лестница к трубе, навес с разрывом под трубой, мебель
      const spec = { 3: [1080, 1395, 0], 5: [1085, 1405, 1.2], 7: [1125, 1430, 2.6], 9: [1185, 1420, 4], 11: [1180, 1405, 5.1], 13: [1228, 1390, .6] };
      for (const k in PS) {
        const P = PS[k], [z0, z1, ph] = spec[k], find = z => { let b = P.s0, bd = 1e9; for (let s = P.s0; s <= P.s1; s += 1) { const d = Math.abs(P.get(s).p[1] - z); if (d < bd) { bd = d; b = s; } } return b; }, sa = Math.min(find(z0), find(z1)), sb = Math.max(find(z0), find(z1));
        // точка под трубой
        let sx = null, bd = 1e9; for (let s = P.s0; s <= P.s1; s += .5) { const w = P.get(s).w, p = P.at(s, w / 2), t = (p[0] - T0[0]) * ux + (p[2] - T0[1]) * uz, d = Math.abs(-(p[0] - T0[0]) * uz + (p[2] - T0[1]) * ux); if (t > 3 && t < tl + 4 && d < bd) { bd = d; sx = s; } }
        if (sx !== null && bd < 2 && P.get(sx).w > 4.4) {
          const w = P.get(sx).w, south = Math.sign(P.get(P.s1).p[1] - P.get(P.s0).p[1]), s2 = sx + south * 3, s3 = sx + south * 17, mid = P.at(sx, w / 2), a = P.at(s2, w / 2), b = P.at(s3, w / 2), top = [a[0], y, a[2]]; flight(B, L, top, b, 2.2, { glass: true }); B.face([[mid[0] - uz * 0 + ux * 1.1, y, mid[2] + uz * 1.1], [mid[0] - ux * 1.1, y, mid[2] - uz * 1.1], [a[0] - ux * 1.1, y, a[2] - uz * 1.1], [a[0] + ux * 1.1, y, a[2] + uz * 1.1]], 0, 1, 0, K.step);
          const e = P.at(sx - south * 4, w / 2); lift(B, L, e[0], e[2], e[1], y + 3.2, 2.1, 2.1, P.ang(sx), true); const lo = Math.min(sx - south * 6.5, s3 + south), hi = Math.max(sx - south * 6.5, s3 + south); canopy(P, B, sa, lo, { ph }); canopy(P, B, hi, sb, { ph });
        } else canopy(P, B, sa, sb, { ph, w: k === '3' ? 7 : 99 });
        const clear = (s, q) => !P.holes.some(h => s > Math.min(h.s0, h.s1) - 1.6 && s < Math.max(h.s0, h.s1) + 1.6 && Math.abs(q - h.o) < h.w / 2 + .7) && (sx === null || s < sx - 19 || s > sx + 19); let i = 0;
        for (let s = sa + 14; s < sb - 10; s += 26, i++) { const w = P.get(s).w; if (w < 3.4) continue; const m = w / 2; if (clear(s, m)) { bench(P, B, s, m); if (i % 2) { const p = P.at(s + 5, m); if (clear(s + 5, m)) { B.box(p[0], p[1] + 1.1, p[2], .3, 2.2, 1, K.blue, P.ang(s)); } } else { const p = P.at(s + 6, m); if (clear(s + 6, m)) L.box(p[0], p[1] + 1.1, p[2], .06, 2.2, 4, K.glass, P.ang(s)); } } name(P, S, B, s + 10, m, 'Luxembourg', 2.6, 3.3); if (i % 3 === 1) clockAt(P, B, s + 13, m, 3.2); if (i % 3 === 0) track(P, S, s + 3, 1.6, k, 3.5); }
      }
    });
  }

  /* ========== Pfaffenthal-Kirchberg и фуникулёр ========== */
  const FB = [209.5, -24.3], FT = [417, .61];   // середина кабины внизу и наверху: x и уровень пола; наверху пол вровень с платформой трамвая
  const ZA = [[195, -832.1], [231.5, -831.6], [268.8, -830.4], [300, -829.8], [326, -828.7], [350.8, -827.4], [360.7, -826.7], [405.5, -824.9], [440, -823.5]], ZB = [[195, -823.4], [229.8, -822.4], [268.5, -821.1], [300, -819], [326, -818], [350.5, -817.8], [360.9, -817.3], [407.7, -815.3], [440, -813.9]];
  const on = (T, x) => { let i = 1; while (i < T.length - 1 && T[i][0] < x) i++; return lerp(T[i - 1][1], T[i][1], (x - T[i - 1][0]) / (T[i][0] - T[i - 1][0])); }, floorY = x => FB[1] + (x - FB[0]) * (FT[1] - FB[1]) / (FT[0] - FB[0]), HC = 1.9, railY = x => floorY(x) - HC;
  function funicular() {
    loadRails(150, 270, -1000, -690); take(209, -830); take(427, -820); CITY.yards.push([254, -838, 281, -813], [345, -836, 456, -790], [180, -876, 240, -782]);
    const X0 = 262, X1 = 274, X2 = 391, X3 = 403, zN = x => on(ZA, x) - 3.2, zS = x => on(ZB, x) + 3.2;
    const line = (B, a, b) => { for (const T of [ZA, ZB]) for (let x = a; x < b - .1; x += 9) { const e = Math.min(x + 9, b); for (const o of [-.9, .9]) B.beam([x, railY(x) - .1, on(T, x) + o], [e, railY(e) - .1, on(T, e) + o], .18, K.rail); const q = (x, o) => [x, railY(x) - .24, on(T, x) + o]; B.face([q(x, -1.4), q(e, -1.4), q(e, 1.4), q(x, 1.4)], 0, 1, 0, K.conc); } };
    const bed = (B, a, b, c) => { for (let x = a; x < b - .1; x += 9) { const e = Math.min(x + 9, b), q = (x, z) => [x, railY(x) - .3, z]; B.face([q(x, zN(x)), q(e, zN(e)), q(e, zS(e)), q(x, zS(x))], 0, 1, 0, c); } };
    /* вырез в земле между x = a и b, где земля выше полотна */
    const cut = (M, a, b, n, s) => { const st = 2; for (let x = a; x < b - .01; x += st) for (let j = 0, m = Math.ceil((s(x) - n(x)) / st); j < m; j++) { const e = Math.min(x + st, b), z = (x, k) => lerp(n(x), s(x), k / m), q = (x, k) => [x, g(x, z(x, k)) + .3, z(x, k)]; if (g(x, z(x, j)) < railY(x) - .3 && g(e, z(e, j + 1)) < railY(e) - .3) continue; M.face([q(x, j), q(e, j), q(e, j + 1), q(x, j + 1)], 0, 1, 0, K.dark); } };
    /* портал: бетонная рама, внутри темнота; to — куда уходит тоннель */
    const portal = (D, B, x, to) => { const s = Math.sign(to - x), n = zN(x), w = zS(x), y = railY(x) - .3, h = y + 6.1, top = Math.max(g(x, n), g(x, w), h) + 1.1; const F = (a, b, y0, y1, c, X = x) => D.face([[X, y0, a], [X, y0, b], [X, y1, b], [X, y1, a]], -s, 0, 0, c); F(n - 1.2, w + 1.2, h, top, K.conc); F(n - 1.2, n + .35, y - 1, h, K.conc); F(w - .35, w + 1.2, y - 1, h, K.conc); F((n + w) / 2 - .3, (n + w) / 2 + .3, y, h, K.conc); B.box(x + s * .4, top - .2, (n + w) / 2, 1, .5, w - n + 2.6, K.conc); const e = to, ye = railY(e) - .3, dk = [14, 15, 17]; for (const [X, Y] of [[e, ye]]) F(zN(X), zS(X), Y - 1, Y + 7, dk, X); D.face([[x, h, n], [x, h, w], [e, ye + 6.1, zS(e)], [e, ye + 6.1, zN(e)]], 0, -1, 0, [34, 35, 37]); for (const [f, k] of [[zN, 1], [zS, -1]]) D.face([[x, y - 1, f(x)], [e, ye - 1, f(e)], [e, ye + 6.1, f(e)], [x, h, f(x)]], 0, 0, k, [44, 45, 47]); };
    const walls = (D, B, L, a, b) => { for (let x = a; x < b - .1; x += 6) { const e = Math.min(x + 6, b); for (const [f, k] of [[zN, 1], [zS, -1]]) { const t = x => Math.max(g(x, f(x)), railY(x)) + .75; D.face([[x, railY(x) - 1, f(x)], [e, railY(e) - 1, f(e)], [e, t(e), f(e)], [x, t(x), f(x)]], 0, 0, k, K.conc); B.face([[x, t(x), f(x)], [e, t(e), f(e)], [e, t(e), f(e) - k * .45], [x, t(x), f(x) - k * .45]], 0, 1, 0, K.concL); B.face([[x, t(x) - 1.6, f(x) - k * .45], [e, t(e) - 1.6, f(e) - k * .45], [e, t(e), f(e) - k * .45], [x, t(x), f(x) - k * .45]], 0, 0, -k, K.conc); B.beam([x, t(x) + .9, f(x) - k * .2], [e, t(e) + .9, f(e) - k * .2], .07, K.steel); B.box(x, t(x) + .45, f(x) - k * .2, .07, .9, .07, K.steel); } } };

    // ---- нижняя станция
    put(212, -835, 2300, (B, L, D, M, S) => {
      const wide = (x, z) => z > -874 && z < -784 ? 9 : 4.6;
      const p1 = platform([[242.2, -954.6], [222.8, -868.1], [217.7, -846], [211.9, -815.3], [210.4, -806], [209, -796.2], [207.6, -784.3], [206.8, -775.6], [205.8, -762.6], [205.1, -742.7], [205.2, -724.9]], -1, { max: wide }), p2 = platform([[234.8, -956.2], [215.2, -869.8], [210.6, -847.4], [208.7, -836.4], [206.4, -825.5], [203.1, -807.3], [201.9, -798.3], [200.7, -787.5], [199.3, -776.3], [198.4, -763.3], [197.3, -743.4], [197.6, -723.3]], 1, { max: wide });
      for (const [P, n] of [[p1, 1], [p2, 2]]) { if (!P) continue; deck(P, B, D, M, L); const f = z => P.near(P.get(0).p[0], z), S1 = z => { let b = P.s0, d = 1e9; for (let s = P.s0; s <= P.s1; s++) { const e = Math.abs(P.get(s).p[1] - z); if (e < d) { d = e; b = s; } } return b; }; const o = { wave: 0, h: 3.7, th: .3, back: true, tilt: .5, under: K.roof, col: .4, w: 4.4 }; canopy(P, B, P.s0 + 2, S1(-874), o); canopy(P, B, S1(-783), P.s1 - 2, o);
        for (const z of [-930, -900, -765, -740]) { const s = S1(z), w = P.get(s).w; bench(P, B, s, w - 1); name(P, S, B, s + 6, w - .5, 'Pfaffenthal-Kirchberg', 3.4, 2.5); } for (const z of [-845, -815]) name(P, S, B, S1(z), 3.4, 'Pfaffenthal-Kirchberg', 3.4, 2.8, true); for (const z of [-885, -778]) { clockAt(P, B, S1(z), 1.9, 3.1, true); track(P, S, S1(z) + 4, 1.9, n, 3, B); } }
      const py = p1 ? p1.get(p1.near(212, -815)).y : -33.6, Y = FB[1], x0 = 186.6, x1 = 233, z0 = -850, z1 = -809.5, bot = -40;
      // бетонные блоки по сторонам путей, янтарная подпорная стена
      const poly = (B, P, y0, y1, c) => { const n = P.length, cx = P.reduce((s, p) => s + p[0] / n, 0), cz = P.reduce((s, p) => s + p[1] / n, 0); P.forEach((p, i) => { const q = P[(i + 1) % n]; B.face([[p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]]], (p[0] + q[0]) / 2 - cx, 0, (p[1] + q[1]) / 2 - cz, c); }); };
      const inn = (z, P, d) => { let b = null, bd = 1e9; if (P) for (let s = P.s0; s <= P.s1; s += 1) { const r = P.at(s, d), e = Math.abs(r[2] - z); if (e < bd) { bd = e; b = r[0]; } } return b; }, w0 = inn(z0, p2, 5) ?? 206, w1 = inn(z1, p2, 5) ?? 198.6, e0 = inn(z0, p1, 5) ?? 223.6, e1 = inn(z1, p1, 5) ?? 216;
      poly(B, [[x0, z0], [w0, z0], [w1, z1], [x0, z1]], bot, Y - .7, K.conc); poly(B, [[e0, z0], [x1 + 1, z0], [x1 - 3, z1], [e1, z1]], py - 3, Y - .7, K.conc);
      for (const [z, h, w] of [[-845, 5.5, 1.1], [-834.5, 5.5, 1.1], [-818, 5.2, 3.4]]) B.box(x0 - .03, Y - 1.2 - h / 2, z, .12, h * .7, w, K.dark);
      B.box(184.9, (py + bot) / 2, -829, 3.4, py - bot, 88, K.amber); B.box(183.3, py + .5, -829, .3, 1, 88, K.conc);
      // пол зала с двумя прорезями под пути фуникулёра
      const sl = [on(ZA, 215), on(ZB, 215)], fl = (a, b, c, d) => B.box((a + b) / 2, Y - .35, (c + d) / 2, b - a, .7, d - c, K.pave); fl(x0, 200.6, z0, z1); fl(200.6, x1, z0, sl[0] - 2.1); fl(200.6, x1, sl[0] + 2.1, sl[1] - 2.1); fl(200.6, x1, sl[1] + 2.1, z1);
      for (const [i, T] of [ZA, ZB].entries()) { const z = sl[i], q = (x, d, o) => [x, railY(x) - .35 - d, z + o]; for (let x = 200.6; x < 232; x += 8) { const e = Math.min(x + 8, 233); B.face([q(x, 0, -2.1), q(e, 0, -2.1), q(e, 0, 2.1), q(x, 0, 2.1)], 0, 1, 0, K.conc); B.face([q(x, .5, -2.1), q(e, .5, -2.1), q(e, .5, 2.1), q(x, .5, 2.1)], 0, -1, 0, K.conc); for (const o of [-2.1, 2.1]) B.face([q(x, .5, o), q(e, .5, o), [e, Y - .02, z + o], [x, Y - .02, z + o]], 0, 0, o, K.conc); } B.face([[200.6, railY(200.6) - .8, z - 2.1], [200.6, railY(200.6) - .8, z + 2.1], [200.6, Y, z + 2.1], [200.6, Y, z - 2.1]], -1, 0, 0, K.conc); L.box(200.6, Y + 1.3, z, .06, 2.6, 4.2, K.glass); for (const o of [-2.15, 2.15]) { L.box(209.5, Y + 1.1, z + o, 15, 2.2, .06, K.glass); B.box(209.5, Y + 2.25, z + o, 15, .14, .12, K.steel); } sign(S, 'Funiculaire ' + 'AB'[i], 199.9, Y + 3.3, z, -Math.PI / 2, 3.4, .6); }
      line(B, 201, X0);
      // крыша из двух плит со стеклянной щелью между ними
      const zc = (sl[0] + sl[1]) / 2, slab = (a, b, h0, h1) => { const P = (x, z, h) => [x, Y + h, z], lo = [P(182, a, h0), P(238.5, a, h0), P(238.5, b, h1), P(182, b, h1)], up = lo.map(p => [p[0], p[1] + .45, p[2]]); B.face(up, 0, 1, 0, K.metal); B.face(lo, 0, -1, 0, K.ceil); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; B.face([lo[i], lo[j], up[j], up[i]], (lo[i][0] + lo[j][0]) / 2 - 210, 0, (lo[i][2] + lo[j][2]) / 2 - (a + b) / 2, K.fascia); } };
      slab(-855, zc - 1.8, 6.1, 5.2); slab(zc + 1.8, -804.5, 5.2, 6.1); L.face([[182, Y + 5.5, zc - 1.8], [238.5, Y + 5.5, zc - 1.8], [238.5, Y + 5.5, zc + 1.8], [182, Y + 5.5, zc + 1.8]], 0, 1, 0, K.glass); for (let x = 184; x < 238; x += 6) B.box(x, Y + 5.4, zc, .2, .3, 3.7, K.steel);
      for (const [x, z] of [[189, -847], [189, -838], [189, zc - 3], [189, zc + 3], [189, -813], [196, -847], [196, -813], [196, zc - 2.6], [196, zc + 2.6], [220, -847], [220, -813], [220, zc], [230, -847], [230, -838], [230, zc], [230, -813]]) for (const d of [-.35, .35]) B.box(x + d, Y + 2.8, z + d * .6, .2, 5.7, .2, K.pale);
      for (const [x, z, w, d] of [[x0 + .1, zc - 13.5, .06, 19], [x0 + .1, zc + 9.6, .06, 11.5], [208, z0 + .1, 11, .06], [213, z0 + .1, 14, .06], [207, z1 - .1, 17, .06]]) { L.box(x, Y + .6, z, w, 1.2, d, K.glass); B.box(x, Y + 1.22, z, Math.max(w, .1), .08, Math.max(d, .1), K.steel); }
      for (const [x, z] of [[193, -842], [193, -816], [225, -816]]) B.box(x, Y + 1.1, z, .35, 2.2, 1.1, K.blue);
      // башня с двумя лифтами на улицу
      { const x = 184.2, z = zc, y0 = g(180, z) - 1; for (const s of [-1, 1]) { L.box(x, (y0 + Y + 4.4) / 2, z + s * 1.9, 3.6, Y + 4.4 - y0, 2.6, K.glassD); } B.box(x, (y0 + Y + 4.8) / 2, z, 3.9, Y + 4.8 - y0, .8, K.conc); for (const s of [-1, 1]) B.box(x, (y0 + Y + 4.8) / 2, z + s * 3.35, 3.9, Y + 4.8 - y0, .35, K.conc); B.box(x, Y + 4.8, z, 4.1, .3, 7.4, K.conc); sign(S, 'Pfaffenthal-Kirchberg', 182.1, y0 + 4.2, z - 7, -Math.PI / 2, 5.4, .8, '#1f3f94', '#ffffff', false); }
      // крытые лестницы из зала на платформы
      for (const [a, b, P] of [[[195.8, -810], [191.8, -787], p2], [[218.2, -810], [214, -785], p1], [[203, -849.5], [208.4, -872], p2], [[226.6, -849.5], [229.4, -868], p1]]) { if (!P) continue; let s = P.near(b[0], b[1]), r = P.get(s), q = clamp(P.off(s, b[0], b[1]), 2.8, Math.max(2.8, r.w - 1.6)), e = P.at(s, q); flight(B, L, [a[0], Y, a[1]], e, 2.8, { glass: true }); }
      // лестница с платформы на улицу
      { const e = [179.6, g(179.6, -806) + .1, -806], m = [184.8, py, -790]; flight(B, L, m, [183, lerp(py, e[1], .5), -801], 2); flight(B, L, [181.8, lerp(py, e[1], .5), -802], e, 2); B.box(182.4, lerp(py, e[1], .5) - 1, -801.6, 3.6, 2, 2.4, K.amber); }
      // виадук фуникулёра от здания к склону
      bed(B, 233, X0, K.conc); for (let x = 233; x < X0 - .1; x += 9.7) { const e = Math.min(x + 9.7, X0); for (const [f, k] of [[zN, -1], [zS, 1]]) { B.face([[x, railY(x) - 1.5, f(x)], [e, railY(e) - 1.5, f(e)], [e, railY(e) + .5, f(e)], [x, railY(x) + .5, f(x)]], 0, 0, k, K.conc); B.beam([x, railY(x) + 1.3, f(x)], [e, railY(e) + 1.3, f(e)], .08, K.steel); } B.face([[x, railY(x) - 1.5, zN(x)], [e, railY(e) - 1.5, zN(e)], [e, railY(e) - 1.5, zS(e)], [x, railY(x) - 1.5, zS(x)]], 0, -1, 0, K.conc); }
      for (const x of [241, 252]) for (const z of [zN(x) + 3, zS(x) - 3]) { const h = railY(x) - 1.4, y0 = g(x, z) - 1; if (h > y0) B.box(x, (h + y0) / 2, z, 1.2, h - y0, 1.6, K.conc); }
      // выемка и нижний портал
      bed(D, X0, X1 + 14, K.gravel); line(D, X0, X1 + 14); walls(D, B, L, X0, X1); cut(M, X0, X1, zN, zS); portal(D, B, X1, X1 + 14);
    });

    // ---- верх: выемка, портал, станция у трамвая
    put(400, -820, 2300, (B, L, D, M, S) => {
      const Y = FT[1], b0 = X3, b1 = 432, nN = x => x < X3 ? zN(x) : -832.4, nS = x => x < X3 ? zS(x) : -809;
      bed(D, X2 - 14, b1 - 6, K.gravel); line(D, X2 - 14, b1 - 7); walls(D, B, L, X2, X3); cut(M, X2, X3, zN, zS); portal(D, B, X2, X2 - 14);
      // котлован станции: пол на уровне трамвайной улицы, прорези под пути
      cut(M, X3, 446, () => -832.4, () => -800.5); const A = on(ZA, 416), C2 = on(ZB, 416), fl = (a, b, c, d) => { D.box((a + b) / 2, Y - .25, (c + d) / 2, b - a, .5, d - c, K.pave); }; fl(425.5, 446, -832.4, -800.5); fl(b0, 425.5, -832.4, A - 2.1); fl(b0, 425.5, A + 2.1, C2 - 2.1); fl(b0, 425.5, C2 + 2.1, -800.5);
      for (const z of [A, C2]) { D.face([[425.5, railY(425.5) - 1, z - 2.1], [425.5, railY(425.5) - 1, z + 2.1], [425.5, Y, z + 2.1], [425.5, Y, z - 2.1]], -1, 0, 0, K.conc); for (const o of [-2.1, 2.1]) D.face([[b0, railY(b0) - 1, z + o], [425.5, railY(425.5) - 1, z + o], [425.5, Y, z + o], [b0, Y, z + o]], 0, 0, -o, K.conc); L.box(425.6, Y + 1.3, z, .06, 2.6, 4.2, K.glass); for (const o of [-2.15, 2.15]) { L.box(416.5, Y + 1.1, z + o, 15, 2.2, .06, K.glass); B.box(416.5, Y + 2.25, z + o, 15, .14, .12, K.steel); } }
      for (const [a, b] of [[-832.4, zN(X3)], [zS(X3), -800.5]]) D.face([[b0, Y - 6, a], [b0, Y - 6, b], [b0, Y, b], [b0, Y, a]], -1, 0, 0, K.conc);
      // стены котлована до уровня земли
      const wall = (p, q, nx, nz) => { const l = hyp(q[0] - p[0], q[1] - p[1]), n = Math.ceil(l / 6); for (let i = 0; i < n; i++) { const u = t => [lerp(p[0], q[0], t), lerp(p[1], q[1], t)], a = u(i / n), b = u((i + 1) / n), ya = g(...a), yb = g(...b), hi = y => Math.max(y + .7, Y + .02); if (Math.max(ya, yb) + .3 < Y) { D.face([[a[0], Y, a[1]], [b[0], Y, b[1]], [b[0], yb - .6, b[1]], [a[0], ya - .6, a[1]]], -nx, 0, -nz, K.conc); continue; } if (Math.max(ya, yb) - Y < .35 && nz < 0) continue; D.face([[a[0], Y - .5, a[1]], [b[0], Y - .5, b[1]], [b[0], hi(yb), b[1]], [a[0], hi(ya), a[1]]], nx, 0, nz, K.conc); B.face([[a[0] - nx * .4, ya - .5, a[1] - nz * .4], [b[0] - nx * .4, yb - .5, b[1] - nz * .4], [b[0] - nx * .4, hi(yb), b[1] - nz * .4], [a[0] - nx * .4, hi(ya), a[1] - nz * .4]], -nx, 0, -nz, K.conc); B.face([[a[0], hi(ya), a[1]], [b[0], hi(yb), b[1]], [b[0] - nx * .4, hi(yb), b[1] - nz * .4], [a[0] - nx * .4, hi(ya), a[1] - nz * .4]], 0, 1, 0, K.concL); } };
      wall([b0, -832.4], [446, -832.4], 0, 1); wall([446, -832.4], [446, -800.5], -1, 0); wall([b0, -800.5], [446, -800.5], 0, -1); wall([b0, -832.4], [b0, zN(X3)], 1, 0); wall([b0, zS(X3)], [b0, -800.5], 1, 0);
      // две тёмные крыши «крыльями» и стеклянная щель
      const zc = (A + C2) / 2, R0 = 399.5, R1 = 446.8, slab = (a, b, h0, h1) => { const lo = [[R0, Y + h0, a], [R1, Y + h0, a], [R1, Y + h1, b], [R0, Y + h1, b]], up = lo.map(p => [p[0], p[1] + .9, p[2]]); B.face(up, 0, 1, 0, K.metalD); B.face(lo, 0, -1, 0, K.ceil); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; B.face([lo[i], lo[j], up[j], up[i]], (lo[i][0] + lo[j][0]) / 2 - 425, 0, (lo[i][2] + lo[j][2]) / 2 - (a + b) / 2, K.fascia); } };
      slab(-832.5, zc - 1.7, 5.6, 4.6); slab(zc + 1.7, -797.2, 4.6, 5.6); L.face([[R0, Y + 5.2, zc - 1.7], [R1, Y + 5.2, zc - 1.7], [R1, Y + 5.2, zc + 1.7], [R0, Y + 5.2, zc + 1.7]], 0, 1, 0, K.glass); for (let x = 402; x < 446; x += 6) B.box(x, Y + 5.1, zc, .2, .3, 3.5, K.steel);
      for (const x of [405, 429, 442]) for (const z of [-831.2, zc - 2.6, zc + 2.6, -803.5]) for (const d of [-.3, .3]) if (!road(x + d, z, g(x, z), .3)) D.box(x + d, Y + 2.5, z + d * .6, .18, 5.1, .18, K.pale);
      D.cone(437, Y, -827, 2.6, 2.6, 3.2, 12, K.metalD); for (const z of [-812, -808]) D.box(438, Y + 1, z, .8, 2, 1.4, K.steel);
      { const p = [434, Y + 4.1, -800.6]; sign(S, 'Pfaffenthal-Kirchberg', ...p, 0, 6, .8, '#1f3f94', '#ffffff'); sign(S, 'Funiculaire', 427, Y + 3.3, zc, Math.PI / 2, 4, .7); }
      RAIL.top = { Y, x0: b0, x1: 446, z0: -832.4, z1: -800.5 };
    });

    // ---- кабины: кузов горизонтальный, тележка-клин наклонена по пути
    { const B = new Buf(), l = 7, w = 1.6, k = (FT[1] - FB[1]) / (FT[0] - FB[0]), wh = K.white, rd = K.red, dk = K.win, F = (x, y, z) => [x, y, z];
      const pr = [[-l, .15], [-l - .55, .9], [-l - .35, 1.9], [-l + .5, 2.95], [l - .5, 2.95], [l + .35, 1.9], [l + .55, .9], [l, .15]], col = [rd, dk, dk, wh, dk, dk, rd, K.greyD]; pr.forEach((p, i) => { const q = pr[(i + 1) % pr.length]; B.face([F(p[0], p[1], -w), F(q[0], q[1], -w), F(q[0], q[1], w), F(p[0], p[1], w)], (p[0] + q[0]) / 2 * .15, (p[1] + q[1]) / 2 - 1.5, 0, col[i]); });
      for (const s of [-1, 1]) { const z = w * s; B.face(pr.map(p => F(p[0], p[1], z)), 0, 0, s, wh); const zz = z + .02 * s, q = (a, b, y0, y1, c, e = zz) => B.face([F(a, y0, e), F(b, y0, e), F(b, y1, e), F(a, y1, e)], 0, 0, s, c); for (let i = 0; i < 9; i++) { const x = -6.45 + i * 1.44; q(x, x + 1.22, i % 3 === 1 ? .35 : 1, 2.45, dk); } q(-l + .4, l - .4, 2.62, 2.8, rd); q(-l, l, .15, .32, rd);
        // клин тележки
        B.face([F(-l + .3, .15, z * .94), F(l - .3, .15, z * .94), F(l - .3, -HC + k * (l - .3) + .35, z * .94), F(-l + .3, -HC - k * (l - .3) + .35, z * .94)], 0, 0, s, K.grey); for (const x of [-5, 4.6]) B.box(x, -HC + k * x + .25, s * .9, 1.1, .5, .25, K.dark); }
      for (const [x, s] of [[-l + .3, -1], [l - .3, 1]]) B.face([F(x, .15, -w * .94), F(x, .15, w * .94), F(x, -HC + k * x + .35, w * .94), F(x, -HC + k * x + .35, -w * .94)], s, 0, 0, K.greyD); B.box(-3.5, 3.05, 0, 2.6, .22, 2, K.greyD); B.box(3.5, 3.05, 0, 2.6, .22, 2, K.greyD);
      const geo = B.geo(); for (let i = 0; i < 4; i++) { const o = new T3.Mesh(geo, CITY.mat.solid); o.castShadow = o.receiveShadow = true; o.renderOrder = -3; scene.add(o); RAIL.cars.push({ o, T: i < 2 ? ZA : ZB, up: i % 2, line: i >> 1 }); } RAIL.tris += 4 * B.i.length / 3; }
  }
  /* 62 с в пути, 28 с на станции; пока одна линия едет, другая стоит с открытыми дверями */
  const RUN = 62, STOP = 28, LEG = RUN + STOP;
  RAIL.where = (t, up, line) => { t = (t + line * LEG / 2) % (2 * LEG); const back = t >= LEG, q = clamp((t % LEG) / RUN, 0, 1), a = .1, v = 1 / (1 - a), e = q < a ? v * q * q / (2 * a) : q > 1 - a ? 1 - v * (1 - q) ** 2 / (2 * a) : v * (q - a / 2); return (back ? 1 - e : e) * (up ? -1 : 1) + (up ? 1 : 0); };
  function moveCars(x, z) {
    for (const c of RAIL.cars) { const e = RAIL.where(RAIL.t, c.up, c.line), X = lerp(FB[0], FT[0], e), loop = X > 278 && X < 344 ? Math.sin((X - 278) / 66 * Math.PI) ** 2 * 2.1 : 0, Z = on(c.T, X) + loop * (c.up ? 1 : -1), a = on(c.T, X + 4) - on(c.T, X - 4); c.x = X; c.z = Z; c.e = e; c.o.visible = hyp(X - x, Z - z) < 1500; if (c.o.visible) { c.o.position.set(X, floorY(X), Z); c.o.rotation.y = -Math.atan2(a, 8); } }
  }

  /* ========== Howald ========== */
  function howald() {
    loadRails(80, 300, 3200, 3560); take(147.5, 3450); take(162.1, 3468.1);
    const h1 = [[237.2, 3246.2], [197.1, 3328], [186.6, 3349.6], [159.9, 3407.4], [152.5, 3425.1], [147.2, 3437.9], [137.3, 3461.6], [135.7, 3465.3], [117, 3510.1]];
    put(170, 3390, 2000, (B, L, D, M, S) => {
      const p1 = platform(h1, -1, { max: 12 }); if (!p1) return; deck(p1, B, D, M, L);
      // вторая островная платформа: между путями 3 и 4
      const e2 = []; for (let s = p1.near(215, 3291); s < p1.near(128, 3484); s += 12) { const r = p1.get(s); let q = 13, hit = 0; for (; q < 40; q += .1) { const x = r.p[0] + r.n[0] * q, z = r.p[1] + r.n[1] * q; let free = 0; while (free < 9 && railD(x + r.n[0] * free, z + r.n[1] * free) >= GAP) free += .3; if (free >= 4.5 && !house(x, z)) { hit = 1; break; } } if (hit) e2.push([r.p[0] + r.n[0] * q, r.p[1] + r.n[1] * q]); }
      const E2 = e2.filter((p, i) => !i || hyp(p[0] - e2[i - 1][0], p[1] - e2[i - 1][1]) < 16), p2 = E2.length > 5 ? platform(E2, -1, { max: 12 }) : null; if (p2) deck(p2, B, D, M, L); RAIL.howald = { p1, p2 };
      const gl = { wave: 0, h: 3.6, th: .35, under: K.ceil, col: .2 };
      canopy(p1, B, p1.near(157, 3423), p1.near(151.6, 3438), gl); canopy(p1, B, p1.near(139, 3468), p1.near(131, 3483), gl); if (p2) canopy(p2, B, lerp(p2.s0, p2.s1, .35), lerp(p2.s0, p2.s1, .65), gl);
      for (const [P, a, b] of [[p1, 1, 2], [p2, 3, 4]]) if (P) { for (let i = 0; i < 6; i++) { const s = lerp(P.s0, P.s1, (i + .5) / 6), w = P.get(s).w; if (w < 3.5) continue; bench(P, B, s, w / 2); name(P, S, B, s + 8, w / 2, 'Howald', 2.2, 2.6, true); post(P, B, s - 6, w / 2, K.steel); if (i % 2) clockAt(P, B, s + 13, w / 2, 3.1, true); else { track(P, S, s + 4, 1.7, a, 2.7, B); track(P, S, s + 4, w - 1.7, b, 2.7, B); } } }
      // выход на мост с трамваем: лестница, лифт, серый павильон
      const s = p1.near(190, 3341), dk = [187.6, 3358.2], r = MAP.decks.find(d => inPoly(186.8, 3362.5, d.p)); let yd = -2.6; if (r) { let b = 0, m = 0; r.p.forEach((p, i) => { const w = 1 / (4 + (p[0] - 187) ** 2 + (p[1] - 3360) ** 2); b += w * r.y[i]; m += w; }); yd = b / m; } RAIL.howald.deck = yd;
      const at = (x, z) => { const s = p1.near(x, z), q = clamp(p1.off(s, x, z), 2.6, Math.max(2.6, p1.get(s).w - 2.6)); return p1.at(s, q); }, lo = at(204, 3326), mid = at(195.9, 3342.6), hi = at(187.5, 3360.5), ym = lerp(lo[1], yd, .5);
      flight(B, L, [mid[0], ym, mid[2]], lo, 2.4, { c: K.steel }); flight(B, L, [hi[0], yd, hi[2]], [mid[0], ym, mid[2]], 2.4, { c: K.steel }); for (const t of [.12, .5]) { const x = lerp(mid[0], hi[0], t), z = lerp(mid[2], hi[2], t), y = lerp(ym, yd, t); B.box(x, (y + lo[1]) / 2 - .2, z, .35, y - lo[1] - .3, .35, K.steel); }
      { const e = at(191.3, 3351.8), w = p1.get(p1.near(e[0], e[2])), k = p1.off(p1.near(e[0], e[2]), e[0], e[2]) > w.w / 2 ? 1 : -1, X = e[0] + w.n[0] * 2.7 * k, Z = e[2] + w.n[1] * 2.7 * k; if (railD(X, Z) > 3.2) { const a = Math.atan2(w.d[0], w.d[1]); lift(B, L, X, Z, e[1], yd + 3.6, 2.4, 2.4, a); walkway(B, L, [[X, yd, Z], [X + w.d[0] * 9, yd, Z + w.d[1] * 9]], 2, {}); } }
      { const a = p1.ang(p1.near(187, 3358)), c = [hi[0] + Math.sin(a) * 4.2, hi[2] + Math.cos(a) * 4.2]; if (!road(c[0], c[1], yd, 2.6)) { B.box(c[0], yd + 3.75, c[1], 8, .5, 6, K.fascia, a); for (const k of [-1, 1]) B.box(c[0] + Math.cos(a) * 3.8 * k, yd + 1.75, c[1] - Math.sin(a) * 3.8 * k, .3, 3.5, 6, K.grey, a); sign(S, 'Gare Howald', c[0] + Math.sin(a) * 3.05, yd + 3.75, c[1] + Math.cos(a) * 3.05, a, 4, .45, '#1f3f94', '#ffffff', false); } }
      // крытый пешеходный мост над путями
      { const y = p1.get(p1.near(142, 3452)).y + 6.6, a = [181.5, 3476.9], b = [142.8, 3459.4], c = [123.9, 3451]; walkway(B, L, [[a[0], y, a[1]], [b[0], y, b[1]], [c[0], y, c[1]]], 3, { roof: true });
        const f = at(150.6, 3441.3), t = at(144.2, 3456.6); flight(B, L, [t[0], y, t[2]], f, 2.4, { glass: true }); const e = at(140.4, 3464.8); lift(B, L, e[0], e[2], e[1], y + 3.3, 2.4, 2.4, p1.ang(p1.near(141, 3463)));
        for (const p of [a, c]) { const yg = g(...p); if (railD(...p) > 2.6 && !road(...p, yg, 1.6) && !house(...p)) lift(B, L, p[0], p[1], yg - .4, y + 3.3, 2.6, 2.6, .43); else RAIL.warn = (RAIL.warn || []).concat('howald ' + p); } if (p2) { const s = p2.near(...[lerp(a[0], b[0], .35), lerp(a[1], b[1], .35)]), q = p2.at(s, p2.get(s).w / 2); B.box(q[0], (q[1] + y) / 2, q[2], .8, y - q[1] - .4, .8, K.conc, p2.ang(s)); } }
    });
  }
  const post = (P, B, s, q, c, h = 4.4) => { const p = P.at(s, q), a = P.ang(s); B.box(p[0], p[1] + h / 2, p[2], .13, h, .13, c, a); B.box(p[0], p[1] + h, p[2], 1.1, .14, .4, c, a); B.box(p[0], p[1] + h - .1, p[2], .8, .06, .3, K.lamp, a); };

  /* ========== Cents-Hamm ========== */
  function cents() {
    loadRails(2400, 2840, -500, -280);
    put(2620, -390, 2000, (B, L, D, M, S) => {
      const c1 = platform([[2468.9, -326.8], [2584.7, -381.6], [2608.5, -392.6], [2622.3, -398.6], [2638.3, -405.3], [2654.2, -411.5], [2679.9, -421.3], [2695.3, -426.3], [2714.1, -432.2], [2733, -437.4], [2754, -442.8], [2775.3, -447.6]], 1, { max: 4.4 }), c2 = platform([[2465.7, -335.1], [2557.7, -377.9], [2605.5, -399.8], [2635.4, -412.5], [2651.5, -419], [2677.1, -428.2], [2693.1, -433.6], [2711.9, -439.6], [2731, -444.8], [2752.1, -450.3], [2771.5, -455.1]], -1, { max: 4.4 });
      for (const [P, n] of [[c1, 1], [c2, 2]]) { if (!P) continue; deck(P, B, D, M, L); const w = s => P.get(s).w; let i = 0; for (let s = P.s0 + 12; s < P.s1 - 6; s += 24, i++) { if (w(s) < 2.4) continue; post(P, B, s, w(s) - .35, K.redD, 4.6); if (i % 3 === 1) name(P, S, B, s + 8, w(s + 8) - .4, 'Cents-Hamm', 2.6, 2.4, true); if (i % 4 === 2) { clockAt(P, B, s + 13, w(s + 13) - .8, 3.2, true); track(P, S, s + 4, 1.8, n, 2.7, B); } }
        for (const [x, z] of [[2743.7, -435.5], [2687.8, -419], [2627.9, -396.5], [2486.7, -330.8], [2680.8, -434.4], [2621.8, -411.8]]) { const s = P.near(x, z), r = P.get(s), o = P.off(s, x, z); if (o < 0 || o > 5 || s < P.s0 + 6 || s > P.s1 - 6) continue; const q = Math.min(r.w - 1.05, 2.9), p = P.at(s, q); if (q < 1.9) continue; const a = P.ang(s), k = Math.sign(Math.cos(a) * r.n[0] - Math.sin(a) * r.n[1]) || 1; shelter(B, L, p[0], p[1], p[2], a, 9.6, 1.7, k); } }
      RAIL.cents = { c1, c2 };
      // лестницы и лифты к мосту Rue des Alouettes
      const dk = MAP.decks.find(d => inPoly(2571, -371, d.p)), yd = (x, z) => { if (!dk) return 18; let b = 0, m = 0; dk.p.forEach((p, i) => { const w = 1 / (.5 + (p[0] - x) ** 2 + (p[1] - z) ** 2) ** 2; b += w * dk.y[i]; m += w; }); return b / m; };
      for (const [P, x0, z0, x1, z1, lx, lz] of [[c2, 2589.5, -397.6, 2606, -405, 2553.6, -385.9], [c1, 2599.5, -382.4, 2614, -388.6, 2581.1, -369.5]]) { if (!P) continue; const s = P.near(x1, z1), r = P.get(s), e = P.at(s, Math.max(2.2, r.w - 1.05)), s0 = P.near(x0, z0), a = P.at(s0, Math.max(2.2, P.get(s0).w - 1.05)); flight(B, L, [a[0], yd(x0, z0), a[2]], e, 1.9, { c: K.steel }); const gy = g(lx, lz); if (railD(lx, lz) > 3.2 && !road(lx, lz, gy, 1.4) && !house(lx, lz)) lift(B, L, lx, lz, gy - .4, yd(lx, lz) + 3.2, 2.4, 2.4, 1.13); else RAIL.warn = (RAIL.warn || []).concat('cents лифт ' + lx); }
    });
  }

  RAIL.init = function (sc) {
    scene = sc; Object.assign(K, Object.fromEntries(Object.entries({ pave: '#8d8f92', pave2: '#969899', edge: '#d9d7cf', tact: '#d8cfae', conc: '#aeada7', concL: '#c3c2bb', wood: '#dca46c', fascia: '#3a4047', roof: '#4c5359', steel: '#4a5158', glass: '#8fb4bd', glassD: '#4f6f78', dark: '#23282c', white: '#f3f4f2', step: '#a3a3a0', stepD: '#7f807f', bench: '#c9c7bf', blue: '#1f3f94', lamp: '#fbf6e2', rail: '#6d5f56', gravel: '#8b8a86', amber: '#c2a062', metal: '#c3c8ca', metalD: '#4d545a', ceil: '#e2e4e3', pale: '#d7dadb', red: '#c8202c', redD: '#96202c', win: '#1e2930', grey: '#6d757c', greyD: '#50575d' }).map(([k, v]) => [k, rgb(v)])));
    glassM = new T3.MeshPhongMaterial({ vertexColors: true, transparent: true, opacity: .42, shininess: 80, specular: '#9fb8c0', side: T3.DoubleSide, depthWrite: false }); glassM.customProgramCacheKey = () => 'railglass'; glassM.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a = opacity;'); }; maskM = new T3.MeshBasicMaterial({ colorWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -20 });
    for (const [n, f] of [['gare', gare], ['funicular', funicular], ['howald', howald], ['cents', cents]]) try { f(); } catch (e) { console.error('rail', n, e); }
    moveCars(0, 0);
  };
  RAIL.update = function (dt, x, z) { RAIL.t += dt; for (const h of RAIL.groups) { const d = hyp(h.x - x, h.z - z); h.G.visible = d < h.R; h.S.visible = d < 520; for (const o of h.deep) o.visible = d < 1500; } moveCars(x, z); };
})();
