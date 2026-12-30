/* Достопримечательности: скалы Бок, стена Венцеля, аббатство Neumünster, площади Гийома II и Арм, цитадель, лифт Пфаффенталь,
   Святой Михаил, Большой театр, ARBED, Luxexpo и Национальная библиотека. Силуэты и цвета по фотографиям с Wikimedia Commons */
'use strict';
window.PLACES = {
  // точки внутри домов, которые заменены моделями ниже
  replace: [[470, 128], [447, 98], [35, 145], [15, 15], [-64, 26], [352, 30], [340, 60], [-158, -698], [-154, 682], [2540, -2035], [2976, -2547]],
  build(scene) {
    const B = new Buf(), W = new Buf(), g = (x, z) => MAP.ground(x, z), Q = {};
    for (const [k, v] of Object.entries({ rock: '#b99a6b', rock2: '#a5865a', rock3: '#c9ad7e', moss: '#7f9159', hole: '#2c2620', wall: '#a8977a', wall2: '#94846a', cap: '#c3b598', slate: '#4d5661', slate2: '#5d6671', cream: '#ecd9ae', white: '#f0ece0', stone: '#dcc594', stoneD: '#b99f6e', quoin: '#a89c86', dark: '#343b42', glass: '#54707f', glassL: '#8fb4c6', bronze: '#5f8d7a', bronzeD: '#497163', green: '#5e7b72', wood: '#7a4a35', concrete: '#c2c0b9', steel: '#7f868c', corten: '#8a5a3c', red: '#9c4433', redD: '#7f3427', gold: '#d2a53c', plinth: '#cfc6b4', pale: '#dfe2e0', grey: '#9aa1a5', chim: '#a86f4d' })) Q[k] = rgb(v);
    const H = (x, z) => hash(x * 1.31 + 5, z * .77 - 3);
    /* Местные оси: v смотрит наружу по нормали (nx, nz), u идёт вдоль фасада, y от земли */
    const frame = (x, z, nx, nz, y = g(x, z)) => {
      const ry = Math.atan2(nx, nz), s = Math.sin(ry), k = Math.cos(ry), p = (u, h, v) => [x + u * k + v * s, y + h, z - u * s + v * k], d = (u, h, v) => [u * k + v * s, h, -u * s + v * k];
      const F = { p, y, ry, box: (u, h, v, w, t, l, c) => { const q = p(u, h, v); B.box(q[0], q[1], q[2], w, t, l, c, ry); }, cone: (u, h, v, a, b, t, n, c, r = 0) => { const q = p(u, h, v); B.cone(q[0], q[1], q[2], a, b, t, n, c, r - ry); }, beam: (a, b, w, c) => B.beam(p(...a), p(...b), w, c), face: (P, n, c) => B.face(P.map(q => p(...q)), ...d(...n), c) };
      /* четыре стены с окнами: kind 0 обычные, 1 стеклянные */
      F.walls = (u0, u1, v0, v1, y0, y1, c, kind = 0, win = true) => { for (const [a, b, n] of [[[u0, v1], [u1, v1], [0, 0, 1]], [[u1, v0], [u0, v0], [0, 0, -1]], [[u1, v1], [u1, v0], [1, 0, 0]], [[u0, v0], [u0, v1], [-1, 0, 0]]]) { const cell = kind ? 1.9 : 2.7, m = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / cell)) * cell, t = Math.max(1, Math.round((y1 - y0) / (kind ? 3.4 : 3.05))) * (kind ? 3.4 : 3.05); W.face([p(a[0], y0, a[1]), p(b[0], y0, b[1]), p(b[0], y1, b[1]), p(a[0], y1, a[1])], ...d(...n), c, kind, win ? [[0, .01], [m, .01], [m, t], [0, t]] : null); } };
      /* вальмовая крыша: конёк вдоль u, i — отступ конька от торцов (0 даёт фронтоны) */
      F.roof = (u0, u1, v0, v1, y0, h, i, c, gab = Q.cream) => { const m = (v0 + v1) / 2, a = [u0 + i, y0 + h, m], b = [u1 - i, y0 + h, m]; F.face([[u0, y0, v1], [u1, y0, v1], b, a], [0, 1, 1], c); F.face([[u0, y0, v0], [u1, y0, v0], b, a], [0, 1, -1], c); F.face([[u0, y0, v0], [u0, y0, v1], a], [-1, .3, 0], i ? c : gab); F.face([[u1, y0, v0], [u1, y0, v1], b], [1, .3, 0], i ? c : gab); };
      /* мансарда: крутой низ и пологий верх */
      F.mansard = (u0, u1, v0, v1, y0, h, k, c) => { const P = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], R = [[u0 + k, v0 + k], [u1 - k, v0 + k], [u1 - k, v1 - k], [u0 + k, v1 - k]], N = [[0, .4, -1], [1, .4, 0], [0, .4, 1], [-1, .4, 0]]; for (let q = 0; q < 4; q++) { const e = (q + 1) % 4; F.face([[P[q][0], y0, P[q][1]], [P[e][0], y0, P[e][1]], [R[e][0], y0 + h, R[e][1]], [R[q][0], y0 + h, R[q][1]]], N[q], c); } F.roof(u0 + k, u1 - k, v0 + k, v1 - k, y0 + h, h * .35, Math.min(k * 2, (u1 - u0) / 2 - k - .2), c); };
      F.arch = (u, h, v, r, t, c) => { const P = [[u - r, h, v], [u + r, h, v]]; for (let q = 0; q <= 6; q++) { const a = q / 6 * Math.PI; P.push([u + Math.cos(a) * r, h + t + Math.sin(a) * r, v]); } F.face(P, [0, 0, 1], c); };
      F.clock = (u, h, v, r) => { for (const [q, o, c] of [[r * 1.14, 0, Q.stoneD], [r, .06, Q.white]]) { const P = []; for (let e = 0; e < 14; e++) P.push([u + Math.cos(e / 14 * 6.2832) * q, h + Math.sin(e / 14 * 6.2832) * q, v + o]); F.face(P, [0, 0, 1], c); } F.beam([u, h, v + .12], [u + r * .5, h + r * .2, v + .12], .14, Q.dark); F.beam([u, h, v + .12], [u, h + r * .8, v + .12], .12, Q.dark); };
      return F;
    };
    const low = P => Math.min(...P.map(p => g(p[0], p[1]))), free = (x, z, m = 1) => !MAP.roadsAt(x, z, m).length && MAP.buildingAt(x, z) < 0;
    const cut = (P, step) => { const o = []; for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)); for (let k = 0; k < n; k++) o.push(a.map((v, q) => lerp(v, b[q], k / n))); } o.push(P[P.length - 1]); return o; };
    const side = (L, i) => { const a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; };

    /* ---------- 1. Скала Бок: южнее Montée de Clausen, обрыв к Альзетту ---------- */
    {
      const L = cut([[446, -9, -20.6], [464, -22.75, -21.6], [476, -27, -22.2], [510, -36, -25], [555, -48, -28], [587, -59, -30.4], [603, -67, -31.4]], 5), N = L.length, R = [];
      L.forEach(([x, z, y], i) => {
        const [nx, nz] = side(L, i), e = Math.min(1, i / 1.5, (N - 1 - i) / 4), r = H(i, 1), top = y + 1 + (r - .4) * 2.4 * e, w = 6.5 + (9 + 7 * H(i, 2)) * e, col = [];
        let a = 6; while (a < 11 && MAP.roadsAt(x + nx * a, z + nz * a, .8).length) a += .5;
        col.push([x + nx * a, y - .1, z + nz * a]); col.push([x + nx * (a + .3), y + .95, z + nz * (a + .3)]);
        const o = Math.max(w, a + 1.5); col.push([x + nx * o, top, z + nz * o]);
        for (let k = 1; k <= 4; k++) { let q = o + k * 1.7 + (H(i, k + 4) - .5) * 2.6; while (q > o + .5 && !free(x + nx * q, z + nz * q, .6)) q -= .5; const X = x + nx * q, Z = z + nz * q, G = g(X, Z) - 2; col.push([X, k === 4 ? G : lerp(top, G, k / 4 + (H(i, k + 9) - .5) * .1), Z]); }
        R.push(col);
      });
      for (let i = 0; i < N - 1; i++) { const [nx, nz] = side(L, i); for (let k = 0; k < 6; k++) { const a = R[i], b = R[i + 1], up = k === 1, c = up ? (H(i, 20) < .55 ? Q.moss : Q.rock3) : k === 0 ? Q.wall : [Q.rock, Q.rock2, Q.rock3, Q.rock][Math.floor(H(i, k + 30) * 4)], s = k ? 1 : -1; B.face([a[k], b[k], b[k + 1]], nx * s, up ? 3 : .2, nz * s, c); B.face([a[k], b[k + 1], a[k + 1]], nx * s, up ? 3 : .2, nz * s, c); } }
      for (const [i, s] of [[0, -1], [N - 1, 1]]) { const P = R[i], [nx, nz] = side(L, i), q = [P[0][0], P[6][1], P[0][2]]; for (let k = 0; k < 6; k++) B.face([q, P[k], P[k + 1]], nz * s, 0, -nx * s, k % 2 ? Q.rock : Q.rock2); }
      // амбразуры казематов на обрыве
      for (let i = 2; i < N - 4; i += 2) { const [nx, nz] = side(L, i), m = R[i][3], t = R[i][4], x = lerp(m[0], t[0], .3), z = lerp(m[2], t[2], .3), F = frame(x + nx * .9, z + nz * .9, nx, nz, lerp(m[1], t[1], .3) - 1.5); F.box(0, 1.6, -1, 4.4, 4.4, 1.7, Q.rock2); F.arch(0, .2, -.1, 1.25, 1.4, Q.hole); }
      // остатки замка наверху: полукруглый бастион и обломок башни
      const [bx, , bz] = R[3][2], by = R[3][2][1]; B.cone(bx, by - 9, bz, 7.2, 6.4, 11, 14, Q.wall); B.cone(bx, by + 2, bz, 6.7, 6.7, .5, 14, Q.cap); for (let k = 0; k < 14; k += 2) { const a = k / 14 * 6.2832; B.box(bx + Math.sin(a) * 6.1, by + 3, bz + Math.cos(a) * 6.1, 1.7, 1.2, .8, Q.wall2, a); }
      const [tx, ty, tz] = R[14] ? R[14][2] : R[8][2], [ox, oz] = side(L, 14), T = frame(tx - ox * 3, tz - oz * 3, ox, oz, ty - 1); T.box(-2.2, 4, 0, 1.3, 8, 4.6, Q.wall); T.box(2.2, 3.2, 0, 1.3, 6.4, 4.6, Q.wall2); T.box(0, 6.6, 0, 3.4, 1.6, 4.4, Q.wall); T.box(-2.2, 8.4, 1, 1.3, 1.6, 2, Q.wall2);
    }

    /* ---------- Подпорная стена Corniche над Грундом ---------- */
    const rampart = (L, half, batter, up, skip) => {
      L.forEach((p, i) => { if (!i) return; const a = L[i - 1], c = i % 2 ? Q.wall : Q.wall2, n = side(L, i - .5 | 0), S = g((a[0] + p[0]) / 2 + n[0] * 9, (a[1] + p[1]) / 2 + n[1] * 9) < g((a[0] + p[0]) / 2 - n[0] * 9, (a[1] + p[1]) / 2 - n[1] * 9) ? 1 : -1, nx = n[0] * S, nz = n[1] * S, E = [a, p].map(([x, z, y], q) => { const m = side(L, i - 1 + q), o = half, fx = x + m[0] * S * (o + batter), fz = z + m[1] * S * (o + batter); return { t: [x + m[0] * S * o, y + up, z + m[1] * S * o], i: [x + m[0] * S * (o - .6), y + up, z + m[1] * S * (o - .6)], d: [x + m[0] * S * (o - .6), y - .3, z + m[1] * S * (o - .6)], f: [fx, Math.min(g(fx, fz), y) - 1.5, fz] }; });
        if (E.some(e => !free(e.t[0], e.t[2], .1) || !free(e.f[0], e.f[2], .3)) || skip && skip(p)) return;
        B.face([E[0].f, E[1].f, E[1].t, E[0].t], nx, .3, nz, c); B.face([E[0].t, E[1].t, E[1].i, E[0].i], 0, 1, 0, Q.cap); B.face([E[0].i, E[1].i, E[1].d, E[0].d], -nx, 0, -nz, Q.wall); });
    };
    rampart(cut([[393, 28, -22], [381, 41, -22], [379, 49, -22], [380, 61, -21], [367, 71, -20], [349, 76, -18], [341, 83, -18], [338, 92, -17], [325, 113, -15], [323, 118, -15], [314, 159, -12], [309, 180, -11], [306, 185, -11]], 5), 4.6, 2, 1);

    /* ---------- Стена Венцеля: от Бока через Альзетт к плато Рам ---------- */
    {
      const P = cut([[572, -14], [574, 4], [575, 40], [588, 76], [622, 98], [662, 109]], 4);
      for (let i = 1; i < P.length; i++) {
        const a = P[i - 1], b = P[i], x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2; if (!free(x, z, 2.2) || !free(a[0], a[1], 1.2) || !free(b[0], b[1], 1.2)) continue;
        const F = frame(x, z, ...side(P, i)), L = Math.hypot(b[0] - a[0], b[1] - a[1]) + .1, river = z > 3 && z < 37, y0 = Math.min(g(...a), g(...b)) - 1.5 - F.y, t = 5 + Math.max(g(...a), g(...b)) - F.y;
        if (river) { const k = Math.floor((z - 3) / 11.4), m = (z - 3) / 11.4 - k; F.box(0, t - 1.6, 0, L, 2.2, 3, Q.wall); if (m < .2 || m > .85) F.box(0, (t - 2.7 + y0 - 2) / 2, 0, L * .9, t - 2.7 - y0 + 2, 3.6, Q.wall2); for (const s of [-1.35, 1.35]) F.box(0, t + .1, s, L, 1.2, .4, Q.wall2); }
        else { F.box(0, (t + y0) / 2, 0, L, t - y0, 1.8, i % 2 ? Q.wall : Q.wall2); F.box(0, t + .5, .6, L * .5, 1, .55, Q.wall); }
      }
      for (const [x, z, r, h] of [[575, 41, 4.2, 9], [588, 76, 4, 9.5]]) if (free(x, z, r)) { const y = g(x, z); B.cone(x, y - 2, z, r * 1.1, r, h + 2, 12, Q.wall); B.cone(x, y + h, z, r * 1.08, r * 1.08, .6, 12, Q.cap); for (let k = 0; k < 12; k += 2) { const a = k / 12 * 6.2832; B.box(x + Math.sin(a) * r * .95, y + h + 1.2, z + Math.cos(a) * r * .95, 1.2, 1.2, .6, Q.wall2, a); } }
    }

    /* ---------- 2. Аббатство Neumünster: четыре крыла вокруг двора и церковь Святого Иоанна ---------- */
    {
      const P = [[472, 87], [510, 142], [472, 169], [432, 114]], F = frame(471.5, 128, .57, -.82, low(P)), A = 24, D = 33, w = 11.5, h = 11.5;
      F.box(0, .15, 0, A * 2 - 2, .3, D * 2 - 2, Q.plinth);
      const U = 24, V = 33; for (const [u0, u1, v0, v1] of [[-U, U, V - w, V], [-U, U, -V, w - V]]) { F.walls(u0, u1, v0, v1, -2, h, Q.cream); F.roof(u0 - .4, u1 + .4, v0 - .4, v1 + .4, h, 7, 6, Q.slate); }
      // боковые крылья: та же крыша, повёрнутая на четверть
      const R = frame(471.5, 128, .82, .57, F.y); for (const [v0, v1] of [[U - w, U], [-U, w - U]]) { R.walls(-V + w, V - w, v0, v1, -2, h, Q.cream); R.roof(-V + w * .6, V - w * .6, v0 - .4, v1 + .4, h, 6.6, 0, Q.slate2, Q.slate2); }
      for (let q = -18; q <= 18; q += 6) { F.box(q, h + 2.2, V - 2, 1.5, 2.2, 2.4, Q.cream); F.box(q, h + 3.6, V - 2.2, 1.9, .5, 3, Q.slate); F.box(q, h + 2.2, 2 - V, 1.5, 2.2, 2.4, Q.cream); F.box(q, h + 3.6, 2.2 - V, 1.9, .5, 3, Q.slate); }
      // церковь: неф, апсида у реки, башня с игольчатым шпилем
      const c = MAP.buildingAt(447, 98), S = frame(447.5, 98, -.42, -.9, c >= 0 ? low(MAP.bPoly(c)) : g(447, 98)); S.walls(-18, 16, -7, 7, -2, 13, Q.stone, 0, false); S.roof(-18.5, 16, -7.6, 7.6, 13, 9.5, 0, Q.slate, Q.stone);
      S.cone(16, -2, 0, 7, 7, 15, 8, Q.stone, Math.PI / 8); S.cone(16, 13, 0, 7.5, 0, 9, 8, Q.slate, Math.PI / 8); for (let q = -14; q <= 13; q += 5.4) for (const s of [-1, 1]) { S.box(q, 5, s * 7.6, 1, 12, 1.4, Q.stoneD); const T = frame(...[S.p(q + 2.7, 0, s * 7.08)].map(e => [e[0], e[2]])[0], ...(e => [e[0] - 447.5, e[2] - 98])(S.p(0, 0, s)), S.y); T.arch(0, 4, .03, .85, 4.6, Q.glass); }
      S.box(-17, 10, 5, 7, 24, 7, Q.stone); S.box(-17, 22.4, 5, 7.6, .7, 7.6, Q.stoneD); for (const [u, v, n] of [[0, 3.56, 0], [0, -3.56, 0], [3.56, 0, 1], [-3.56, 0, 1]]) S.box(-17 + u, 18.6, 5 + v, n ? .1 : 1.7, 3.4, n ? 1.7 : .1, Q.dark); S.cone(-17, 22.7, 5, 5.2, 2.2, 4, 4, Q.slate, Math.PI / 4); S.cone(-17, 26.7, 5, 1.9, 0, 27, 8, Q.slate);
    }

    /* ---------- 3. Place Guillaume II: ратуша и всадник ---------- */
    {
      const F = frame(35.5, 145.2, -.055, -.998, low([[18, 159], [17, 133], [53, 131], [54, 158]])), U = 17.8, V = 13;
      F.walls(-U, U, -V, V, -2, 11.6, Q.white, 0, false); F.box(0, .3, 0, U * 2 + .6, 2, V * 2 + .6, Q.quoin); F.box(0, 5.9, 0, U * 2 + .5, .5, V * 2 + .5, Q.quoin); F.box(0, 11.7, 0, U * 2 + 1.4, .7, V * 2 + 1.4, Q.quoin); F.roof(-U - .5, U + .5, -V - .5, V + .5, 12, 5.4, 11, Q.slate);
      for (const u of [-U, U]) for (const v of [-V, V]) F.box(u, 5.6, v, 1.1, 11.6, 1.1, Q.quoin);
      for (let i = -4; i <= 4; i++) for (const s of [-1, 1]) { const u = i * 3.75; F.box(u, 8.6, s * (V + .06), 1.9, 3.5, .14, Q.quoin); F.box(u, 8.6, s * (V + .14), 1.25, 2.8, .1, Q.dark); F.box(u, 3.1, s * (V + .06), 1.9, 3.9, .14, Q.quoin); F.box(u, 3, s * (V + .14), 1.25, 3.3, .1, s > 0 && Math.abs(i) < 2 ? Q.wood : Q.dark); }
      for (const s of [-1, 1]) for (let i = -2; i <= 2; i++) for (const y of [3.1, 8.6]) { F.box(s * (U + .06), y, i * 4.6, .14, 3.5, 1.9, Q.quoin); F.box(s * (U + .14), y, i * 4.6, .1, 2.8, 1.25, Q.dark); }
      F.box(0, 6, V + 1.1, 12, .35, 2.2, Q.quoin); F.box(0, 7, V + 2.1, 12, .9, .15, Q.dark); F.box(0, .15, V + 1.6, 16, .5, 3, Q.plinth); for (const u of [-9, 9]) { F.box(u, 17, 0, 1.6, 4.5, 2.6, Q.stone); F.box(u, 19.5, 0, 1.9, .5, 2.9, Q.chim); }
      [['#d8232a', 1], ['#f4f4f0', 0], ['#6cc6ea', -1]].forEach(([c, k]) => F.box(8.2, 9.8 + k * .5, V + 2.7, 2.2, .5, .06, rgb(c))); F.beam([7, 6.6, V + 2], [7, 11.2, V + 2.7], .12, Q.steel);
      // Гийом II приветствует город шляпой
      const M = frame(94, 91, .28, .96), b = Q.bronze, e = Q.bronzeD; M.box(0, .25, 0, 6.6, .5, 8.6, Q.plinth); M.box(0, .75, 0, 5.4, .5, 7.4, Q.plinth); M.box(0, 2.7, 0, 3.2, 3.6, 5.2, Q.quoin); M.box(0, 4.7, 0, 3.8, .5, 5.8, Q.plinth); const y = 5;
      M.box(0, y + 2.35, 0, 1, 1.15, 2.7, b); M.box(0, y + 2.45, 1.1, .9, 1.25, .8, b); M.box(0, y + 2.45, -1.15, 1.02, 1.2, .8, b); for (const [u, v, k] of [[-.32, -1.3, .1], [.32, -1.1, -.15], [-.32, 1.2, 0]]) M.beam([u, y + 2, v], [u, y, v + k], .3, e); M.beam([.32, y + 2, 1.3], [.32, y + 1.5, 2.05], .3, e); M.beam([.32, y + 1.5, 2.05], [.32, y + .75, 1.8], .24, e);
      M.beam([0, y + 2.7, 1.2], [0, y + 4, 1.95], .7, b); M.beam([0, y + 4.1, 1.8], [0, y + 3.45, 2.75], .44, b); for (const s of [-.14, .14]) M.beam([s, y + 4.2, 1.8], [s, y + 4.5, 1.8], .12, e); M.beam([0, y + 2.8, -1.5], [0, y + 1.1, -2.2], .34, e);
      M.box(0, y + 3.75, -.1, .72, 1.25, .5, b); M.cone(0, y + 4.4, -.1, .24, .2, .55, 8, b); for (const s of [-1, 1]) { M.beam([s * .35, y + 3.15, 0], [s * .62, y + 2.2, .55], .34, b); M.beam([s * .62, y + 2.2, .55], [s * .62, y + 1.35, .3], .26, e); } M.beam([-.35, y + 4.2, -.1], [-1.15, y + 4.35, .35], .24, b); M.cone(-1.3, y + 4.3, .4, .42, .2, .3, 8, e); M.beam([.35, y + 4.2, -.1], [.3, y + 3.3, .8], .22, b);
    }

    /* ---------- 4. Place d'Armes: Cercle municipal и музыкальный павильон ---------- */
    {
      const F = frame(14, 15, -.985, .17, low([[-8, 1], [33, -6], [36, 28], [-2, 36]])), U = 15.2, V = 20.6;
      F.walls(-U, U, -V, V, -2, 15, Q.stone, 0, false); for (const y of [5.6, 11.6, 15.1]) F.box(0, y, 0, U * 2 + .7, .5, V * 2 + .7, Q.stoneD); F.mansard(-U - .3, U + .3, -V - .3, V + .3, 15.3, 6, 4.5, Q.slate);
      for (const s of [-1, 1]) for (let i = -4; i <= 4; i++) for (const y of [3, 8.6, 13.3]) F.box(s * (U + .06), y, i * 4.2, .14, y > 13 ? 1.4 : 3, 1.5, Q.dark);
      for (let i = -1; i <= 1; i++) { F.arch(i * 4.3 - 1, 0, V + .4, 1.75, 3, Q.stoneD); F.arch(i * 4.3 - 1, 0, V + .5, 1.3, 2.9, Q.dark); F.arch(i * 4.3 - 1, 6.6, V + .1, 1.6, 2.7, Q.stoneD); F.arch(i * 4.3 - 1, 6.8, V + .18, 1.15, 2.5, Q.glassL); } F.box(-1, 13.4, V + .1, 14, 2.2, .3, Q.cream); F.box(-1, 6.2, V + .8, 13.6, .4, 1.6, Q.stoneD);
      for (const u of [-11.8]) { F.arch(u, 1, V + .1, 1, 2.6, Q.dark); F.arch(u, 7, V + .1, 1, 2.6, Q.dark); F.face([[u - 3, 15.4, V + .2], [u + 3, 15.4, V + .2], [u, 21, V + .2]], [0, 0, 1], Q.stone); F.box(u, 17.5, V + .3, 1.2, 1.8, .1, Q.dark); }
      // щипец с часами
      F.box(-1, 18, V - .3, 6.4, 5.6, 1.4, Q.stone); F.face([[-4.4, 20.8, V + .42], [2.4, 20.8, V + .42], [-1, 24.6, V + .42]], [0, 0, 1], Q.stone); F.face([[-4.4, 20.8, V - 1], [2.4, 20.8, V - 1], [-1, 24.6, V - 1]], [0, 0, -1], Q.stone); F.face([[-4.4, 20.8, V + .42], [-1, 24.6, V + .42], [-1, 24.6, V - 1], [-4.4, 20.8, V - 1]], [-1, 1, 0], Q.stoneD); F.face([[2.4, 20.8, V + .42], [-1, 24.6, V + .42], [-1, 24.6, V - 1], [2.4, 20.8, V - 1]], [1, 1, 0], Q.stoneD); F.clock(-1, 18.2, V + .45, 1.7); F.cone(-1, 24.4, V - .3, .5, 0, 2, 6, Q.gold);
      // угловая башня с фонарём
      const u = U - 3, v = V - 2.2; F.cone(u, -2, v, 4, 4, 20, 8, Q.stone, Math.PI / 8); F.cone(u, 18, v, 4.5, 4.5, .7, 8, Q.stoneD, Math.PI / 8); for (let k = 0; k < 8; k++) { const a = k / 8 * 6.2832; F.cone(u + Math.cos(a) * 3.3, 18.7, v + Math.sin(a) * 3.3, .4, .4, 4.2, 5, Q.stone); } F.cone(u, 18.7, v, 2.1, 2.1, 4.2, 8, Q.dark); F.cone(u, 22.9, v, 4.4, 4.2, .7, 8, Q.stoneD, Math.PI / 8); F.cone(u, 23.6, v, 4, 0, 13, 8, Q.slate, Math.PI / 8); for (const y of [2, 8]) F.arch(u, y, V + 2 - .05, .9, 2.6, Q.dark);
      // павильон
      const K = frame(-64, 26.5, 1, 0); K.cone(0, -.6, 0, 6, 6, 1.8, 8, Q.plinth, Math.PI / 8); for (let k = 0; k < 8; k++) { const a = (k + .5) / 8 * 6.2832, n = (k + 1.5) / 8 * 6.2832, c = [Math.cos(a) * 5.3, Math.sin(a) * 5.3], d = [Math.cos(n) * 5.3, Math.sin(n) * 5.3]; K.cone(c[0], 1.2, c[1], .14, .14, 3.4, 6, Q.green); if (k) K.beam([c[0], 2.1, c[1]], [d[0], 2.1, d[1]], .1, Q.green); } K.cone(0, 4.6, 0, 7.4, 7.2, .5, 8, Q.green, Math.PI / 8); K.cone(0, 5.1, 0, 6.9, .6, 1.3, 8, Q.slate2, Math.PI / 8); K.box(0, .4, 6.2, 3, .8, 1.4, Q.plinth);
    }

    /* ---------- 5. Citadelle du Saint-Esprit: скала, наклонные бастионы и куртины ---------- */
    {
      const put = (P, top) => { const L = cut(P, 6); L.forEach((p, i) => { if (!i) return; const a = L[i - 1], [nx, nz] = side(L, i), m = [(a[0] + p[0]) / 2, (a[1] + p[1]) / 2], E = [a, p].map((q, k) => { const n = side(L, i - 1 + k), at = (o, y) => [q[0] + n[0] * o, y, q[1] + n[1] * o]; let o = 4.6; while (o > .6 && !free(q[0] + n[0] * o, q[1] + n[1] * o, .5)) o -= .5; const G = g(q[0] + n[0] * o, q[1] + n[1] * o), base = Math.min(G + 3 + H(q[0], q[1]) * 1.5, top - 3); return { ok: free(...q, .8), t: at(0, top), i: at(-1.2, top), d: at(-1.2, Math.min(g(...q), top) - 1.5), b: at(o * .55, base), f: at(o, G - 2) }; });
        if (!E[0].ok || !E[1].ok || !free(...m, .8)) return; const [e, f] = E; B.face([e.b, f.b, f.t, e.t], nx, .2, nz, i % 2 ? Q.wall : Q.wall2); B.face([e.f, f.f, f.b, e.b], nx, .3, nz, [Q.rock, Q.rock2, Q.rock3][i % 3]); B.face([e.t, f.t, f.i, e.i], 0, 1, 0, Q.cap); B.face([e.i, f.i, f.d, e.d], -nx, 0, -nz, Q.wall2); }); };
      const tower = (x, z, r, top) => { if (!free(x, z, r * .9)) return; const y = g(x, z) - 3; B.cone(x, y, z, r * 1.25, r, top - y, 16, Q.wall); B.cone(x, top, z, r * 1.05, r * 1.05, .6, 16, Q.cap); B.cone(x, top + .6, z, r * .9, r * .9, .3, 16, Q.moss); };
      const west = [[139, 412], [150, 436], [170, 452], [188, 470], [204, 487], [222, 496]], east = [[283, 500], [304, 507], [330, 512], [352, 508], [368, 494], [374, 470], [372, 446]]; const flip = P => P.slice().reverse();
      put(flip(west).some(() => true) && side(west, 2)[0] < 0 ? west : flip(west), -10.5); put(side(east, 1)[1] > 0 ? east : flip(east), -11.5);
      tower(188, 470, 7, -9.8); tower(222, 496, 6.5, -9.8); tower(286, 501, 7, -10.8); tower(352, 508, 7.5, -10.8);
    }
    // лифт Пфаффенталь: бетонная стойка, стеклянная кабина и мостик в парк
    {
      const F = frame(62, -447, 1, 0, 0), g0 = g(62, -447), deck = g(16, -447) + .6, top = deck + 11; F.box(0, (top + g0 - 3) / 2, -1.5, 5.2, top - g0 + 3, 1.6, Q.concrete); for (const s of [-1, 1]) { F.box(s * 2.4, (top + g0 - 3) / 2, .4, .5, top - g0 + 3, 2.4, Q.concrete); for (let y = g0 + 2; y < top; y += 3) F.box(s * 2.4, y, 1.7, .55, .25, .4, Q.steel); }
      F.box(0, (deck + 3 + g0) / 2, .5, 4.2, deck + 3 - g0, .3, Q.glassL); F.box(0, lerp(g0, deck, .55) + 1.5, 1.9, 4, 3.4, 2.4, Q.glass); F.box(0, lerp(g0, deck, .55) + 3.3, 1.9, 4.2, .3, 2.6, Q.steel); F.box(0, top + .2, 0, 5.8, .5, 5, Q.steel);
      const l = 47; F.box(0, deck, -2 - l / 2, 3.6, .5, l, Q.steel); F.box(0, deck + 3.2, -2 - l / 2, 3.8, .3, l, Q.steel); for (const s of [-1, 1]) { F.box(s * 1.75, deck + .8, -2 - l / 2, .08, 1.1, l, Q.glassL); for (let q = 1; q < l; q += 4.5) F.beam([s * 1.75, deck, -2 - q], [s * 1.75, deck + 3.2, -2 - q], .16, Q.steel); } F.box(0, deck, 5, 4, .4, 8, Q.steel); F.box(0, deck + 1, 8.9, 4, 1.3, .1, Q.glassL); for (const s of [-1, 1]) F.box(s * 1.95, deck + .8, 5, .08, 1.1, 8, Q.glassL);
      const y0 = Math.min(g(66, -447), g(72, -447)) - 2; F.face([[-5, g0 + 5, 1.6], [5, g0 + 5, 1.6], [6.5, y0, 10], [-6.5, y0, 10]], [0, .5, 1], Q.corten); for (const s of [-1, 1]) F.face([[s * 5, g0 + 5, 1.6], [s * 5, y0, 1.6], [s * 6.5, y0, 10]], [s, 0, 0], Q.corten);
    }

    /* ---------- 6. Святой Михаил: белые стены, башня с барочным куполом ---------- */
    {
      const P = [[341, 26], [360, 18], [368, 26], [342, 43], [336, 32]], F = frame(352, 30.2, .39, .92, low(P)), U = 13, V = 6.6; F.walls(-U, U, -V, V, -3, 12, Q.cream, 0, false); F.box(0, 0, 0, U * 2 + .5, 4, V * 2 + .5, Q.quoin); F.roof(-U - .3, U + .3, -V - .5, V + .5, 12, 7.5, 0, Q.slate, Q.cream);
      F.cone(U, -3, 0, 6.2, 6.2, 14, 8, Q.cream, Math.PI / 8); F.cone(U, 11, 0, 6.6, 0, 6.5, 8, Q.slate, Math.PI / 8); const N = frame(352, 30.2, -.39, -.92, F.y); for (let u = -5; u <= 10; u += 5) for (const S of [F, N]) { S.arch(u, 4, V + .05, 1.05, 4, Q.quoin); S.arch(u, 4.2, V + .1, .75, 3.8, Q.glass); }
      F.arch(-9.5, 0, V + .3, 1.7, 3, Q.quoin); F.arch(-9.5, 0, V + .36, 1.2, 2.7, Q.wood); F.box(-9.5, 5.2, V + .3, 4.2, .6, .6, Q.quoin);
      const u = -U + 2.2; F.box(u, 10, -2.6, 6, 26, 6, Q.white); for (const a of [-3, 3]) for (const b of [-3, 3]) F.box(u + a, 10, -2.6 + b, .7, 26, .7, Q.quoin); for (const y of [13, 19]) F.box(u, y, -2.6, 6.6, .4, 6.6, Q.quoin); for (const [a, b] of [[0, 3.08], [0, -3.08], [3.08, 0], [-3.08, 0]]) F.box(u + a, 20.8, -2.6 + b, a ? .1 : 1.5, 2.6, a ? 1.5 : .1, Q.dark); F.clock(u, 16.2, .5, 1.1);
      for (const [a, b, y, h] of [[4.6, 4, 23, 1.2], [4, 3.2, 24.2, 1.6], [3.2, 1.7, 25.8, 1.6], [1.6, 1.6, 27.4, 2], [2, 1.3, 29.4, 1], [1.3, .3, 30.4, 1.4]]) F.cone(u, y, -2.6, a, b, h, 8, h === 2 ? Q.dark : Q.slate, Math.PI / 8); F.cone(u, 31.8, -2.6, .14, .05, 3, 5, Q.gold);
    }

    // бывший монастырь рядом: по карте это тоже «церковь», но на деле обычные корпуса с окнами
    {
      const b = MAP.buildingAt(340, 60); if (b >= 0) { const P = MAP.bPoly(b), y = low(P), area = P.reduce((s, p, i) => { const q = P[(i + 1) % P.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0), sg = area > 0 ? 1 : -1; P.forEach((p, i) => { const q = P[(i + 1) % P.length], dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz); if (l < .3) return; const m = Math.max(1, Math.round(l / 2.7)) * 2.7; W.face([[p[0], y - 3, p[1]], [q[0], y - 3, q[1]], [q[0], y + 9.5, q[1]], [p[0], y + 9.5, p[1]]], dz * sg, 0, -dx * sg, Q.cream, 0, l > 2.4 ? [[0, .01], [m, .01], [m, 12.2], [0, 12.2]] : null); }); flat(B, P, y + 9.5, Q.slate); }
    }

    /* ---------- 7. Большой театр: узор из шестиугольников над стеклянным вестибюлем ---------- */
    {
      const P = [[-200, -725], [-132, -741], [-116, -671], [-184, -656]], F = frame(-158, -698, .225, .974, low(P)), U = 34, V = 34, tone = [Q.white, Q.pale, Q.stone, Q.grey, Q.white]; F.walls(-U + 2.5, U - 2.5, -V + 2.5, V - 2.5, -4, 5.4, Q.dark, 1); F.box(0, 5.6, 0, U * 2, .6, V * 2, Q.pale); F.box(0, 10.6, 0, U * 2 - .4, 9.6, V * 2 - .4, Q.grey); F.box(0, 15.6, 0, U * 2 + .4, .7, V * 2 + .4, Q.pale);
      for (let s = 0; s < 4; s++) { const a = s * Math.PI / 2, [nx, nz] = [Math.sin(F.ry + a), Math.cos(F.ry + a)], S = frame(-158, -698, nx, nz, F.y); for (let r = 0; r < 3; r++) for (let i = 0; i < 17; i++) { const u = -U + 2 + i * 4 + (r % 2 ? 0 : 0), y = 7.4 + r * 3.05, c = tone[Math.floor(H(i + s * 20, r) * 5)], m = 1.25; S.face([[u - 1.9, y, U + .02], [u - .95, y - 1.45, U + .02], [u + .95, y - 1.45, U + .02], [u + 1.9, y, U + .02], [u + .95, y + 1.45, U + .02], [u - .95, y + 1.45, U + .02]], [0, 0, 1], c); S.face([[u - m, y - .2, U + .1], [u - .6, y - .65, U + .1], [u + .6, y - .65, U + .1], [u + m, y - .2, U + .1], [u + .5, y + .5, U + .1], [u - .5, y + .5, U + .1]], [0, 0, 1], Q.dark); } for (let u = -U + 2; u <= U - 2; u += 8) S.box(u, 2, U - .4, .5, 7, .5, Q.pale); }
      F.box(6, 20.4, -9, 28, 9.4, 24, Q.pale); F.box(6, 25.3, -9, 28.6, .5, 24.6, Q.grey); F.box(-14, 17.6, 12, 22, 3.4, 26, Q.grey);
      const e = frame(-119, -723, .225, .974, F.y); e.walls(-8.5, 8.5, -14.5, 14.5, -14, 9, Q.pale, 1); e.box(0, 9.2, 0, 17.6, .5, 29.6, Q.grey);
    }

    /* ---------- 8. ARBED на Avenue de la Liberté: дворец с фронтоном и угловыми павильонами ---------- */
    {
      const F = frame(-154.9, 682, .86, -.51, low([[-165, 641], [-124, 711], [-148, 701], [-184, 651]])), U = 40.2, V = 10.6; F.walls(-U, U, -V, V, -2, 14.6, Q.stone); F.box(0, .6, 0, U * 2 + .6, 2.4, V * 2 + .6, Q.stoneD); for (const y of [5.3, 14.7]) F.box(0, y, 0, U * 2 + .8, .55, V * 2 + .8, Q.stoneD); F.mansard(-U, U, -V, V, 15, 5.6, 3.6, Q.slate);
      for (const s of [-1, 1]) { const u = s * (U - 6); F.walls(u - 6.4, u + 6.4, -V - .4, V + 1.2, -2, 15.6, Q.stone); F.box(u, 15.8, .4, 13.4, .6, V * 2 + 2.6, Q.stoneD); F.mansard(u - 6.4, u + 6.4, -V - .4, V + 1.2, 16, 8, 3.6, Q.slate); for (const q of [-5.8, -1.9, 1.9, 5.8]) F.box(u + q, 10, V + 1.4, .7, 9, .5, Q.cream); }
      F.walls(-9, 9, V - 1, V + 1.8, -2, 15.4, Q.cream); for (const q of [-8, -5.4, 5.4, 8]) { F.cone(q, 5.6, V + 2.4, .6, .5, 8.8, 8, Q.cream); F.box(q, 2.6, V + 2.4, 1.5, 6, 1.4, Q.stoneD); } F.box(0, 15, V + 1.6, 19, 1, 3.4, Q.stoneD); F.face([[-9.5, 15.5, V + 3.2], [9.5, 15.5, V + 3.2], [0, 20.4, V + 3.2]], [0, 0, 1], Q.cream); F.face([[-9.5, 15.5, V + 3.2], [0, 20.4, V + 3.2], [0, 20.4, V - 6], [-9.5, 15.5, V - 6]], [-.5, 1, 0], Q.slate); F.face([[9.5, 15.5, V + 3.2], [0, 20.4, V + 3.2], [0, 20.4, V - 6], [9.5, 15.5, V - 6]], [.5, 1, 0], Q.slate); F.clock(0, 17.3, V + 3.24, .9); F.cone(0, 20.2, V + 2.6, 1.1, .3, 2.6, 6, Q.quoin); for (const s of [-1, 1]) F.cone(s * 8.6, 16, V + 2.6, .8, .5, 2, 6, Q.quoin); F.arch(0, 0, V + 1.9, 1.9, 3.4, Q.stoneD); F.arch(0, 0, V + 1.98, 1.4, 3.2, Q.wood);
      for (let i = -9; i <= 9; i++) if (Math.abs(i) > 3 || Math.abs(i) === 3) { const u = i * 3; if (Math.abs(u) < U - 13) { F.box(u, 17, V - .6, 1.5, 2.6, 2, Q.cream); F.box(u, 17, V + .42, .9, 1.7, .1, Q.dark); F.box(u, 18.5, V - .6, 1.9, .4, 2.4, Q.slate2); } } for (const u of [-22, -12, 12, 22]) F.box(u, 22.4, -1, 1.6, 4, 2.2, Q.chim);
      const R = frame(-185.5, 694.5, .86, -.51, F.y); R.walls(-22, 22, -25, 14.5, -2, 14.6, Q.stone); R.box(0, 14.7, -5.2, 44.8, .55, 40.4, Q.stoneD); R.mansard(-22, 22, -25, 14.5, 15, 5, 3.6, Q.slate);
    }

    /* ---------- 9. Национальная библиотека: красно-коричневый клин над стеклянным входом ---------- */
    {
      const b = MAP.buildingAt(2540, -2035), P = b >= 0 ? MAP.bPoly(b) : [[2468, -2065], [2480, -2072], [2510, -2105], [2587, -2025], [2607, -2019], [2615, -2013], [2602, -2008], [2573, -1961], [2508, -2025], [2496, -2035]], y = low(P), T = p => y + lerp(12, 27, clamp(((p[0] - 2573) * .506 + (p[1] + 1961) * -.862) / 60, 0, 1)), area = P.reduce((s, p, i) => { const q = P[(i + 1) % P.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0), sg = area > 0 ? 1 : -1;
      P.forEach((p, i) => {
        const q = P[(i + 1) % P.length], dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz); if (l < .5) return; const nx = dz / l * sg, nz = -dx / l * sg, n = Math.max(1, Math.round(l / 7)), at = (t, h, o = 0) => [p[0] + dx * t + nx * o, h, p[1] + dz * t + nz * o];
        for (let k = 0; k < n; k++) { const a = k / n, e = (k + 1) / n, A = lerp(T(p), T(q), a), E = lerp(T(p), T(q), e), low1 = y - 3, m = 3; for (let r = 0; r < m; r++) B.face([at(a, lerp(low1, A, r / m)), at(e, lerp(low1, E, r / m)), at(e, lerp(low1, E, (r + 1) / m)), at(a, lerp(low1, A, (r + 1) / m))], nx, 0, nz, H(k + i * 9, r) < .4 ? Q.redD : Q.red);
          if (H(k + i * 5, 77) < .5 && l > 12) { const c = (a + e) / 2, w = 1.5 / l, h = lerp(y + 6.5, Math.min(A, E) - 2.5, H(k, i + 50)); B.face([at(c - w * 1.3, h - 1.3, .08), at(c + w * 1.3, h - 1.3, .08), at(c + w * 1.3, h + 1.3, .08), at(c - w * 1.3, h + 1.3, .08)], nx, 0, nz, Q.white); B.face([at(c - w, h - .9, .16), at(c + w, h - .9, .16), at(c + w, h + .9, .16), at(c - w, h + .9, .16)], nx, 0, nz, Q.dark); } }
        if (l > 40 && nx > .3 && nz > 0 || Math.hypot(p[0] - 2573, p[1] + 1961) < 6 && l > 15 || Math.hypot(q[0] - 2573, q[1] + 1961) < 6 && l > 15) { B.face([at(.06, y - .5, .3), at(.94, y - .5, .3), at(.94, y + 4.6, .3), at(.06, y + 4.6, .3)], nx, 0, nz, Q.glass); B.face([at(.04, y + 4.6, .4), at(.96, y + 4.6, .4), at(.96, y + 5.6, .4), at(.04, y + 5.6, .4)], nx, 0, nz, Q.white); for (let t = .06; t < .95; t += 3 / l) B.face([at(t, y - .5, .38), at(t + .25 / l, y - .5, .38), at(t + .25 / l, y + 4.6, .38), at(t, y + 4.6, .38)], nx, 0, nz, Q.white); }
      });
      const f = T3.ShapeUtils.triangulateShape(P.map(p => new T3.Vector2(p[0], p[1])), []); for (const t of f) B.face(t.map(i => [P[i][0], T(P[i]), P[i][1]]), 0, 1, 0, Q.redD);
    }
    // Luxexpo: наклонная стеклянная стена вестибюля и башня с часами
    {
      const F = frame(2982, -2547, -.684, -.729), U = 43; F.face([[-U, -1, 9], [U, -1, 9], [U, 12.5, 0], [-U, 12.5, 0]], [0, .5, 1], Q.glassL); for (let u = -U; u <= U + .1; u += 4.3) F.beam([u, -1, 9.05], [u, 12.5, .05], .28, Q.pale); for (const k of [.25, .5, .75]) F.beam([-U, -1 + 13.5 * k, 9.06 - 9 * k], [U, -1 + 13.5 * k, 9.06 - 9 * k], .16, Q.pale); for (const s of [-1, 1]) F.face([[s * U, -1, 9], [s * U, 12.5, 0], [s * U, -1, 0]], [s, 0, 0], Q.pale); F.box(0, 12.7, -1.5, U * 2 + .6, .6, 3.6, Q.pale); F.box(18, 4, 12.5, 16, .5, 9, Q.dark); for (const u of [11, 25]) F.box(u, 1.6, 16, .4, 5, .4, Q.steel);
      F.box(-U + 12, 12, 13, 5, 28, 5, Q.glass); for (const a of [-2.5, 2.5]) for (const b of [-2.5, 2.5]) F.box(-U + 12 + a, 12, 13 + b, .5, 28, .5, Q.pale); for (let y = 2; y < 25; y += 3.4) F.box(-U + 12, y, 13, 5.2, .25, 5.2, Q.pale); F.box(-U + 12, 24, 13, 5.7, 4.6, 5.7, Q.dark); F.box(-U + 12, 26.4, 13, 6, .4, 6, Q.pale); F.clock(-U + 12, 24, 15.9, 1.7); const [cx, , cz] = F.p(-U + 12, 0, 13); for (let k = 1; k < 4; k++) frame(cx, cz, Math.sin(F.ry + k * Math.PI / 2), Math.cos(F.ry + k * Math.PI / 2), F.y).clock(0, 24, 2.9, 1.7);
    }

    for (const [X, m] of [[B, CITY.mat.solid], [W, CITY.mat.wall]]) { laneClear(X, inTube); /* фундамент не перегораживает тоннель */ const o = new THREE.Mesh(X.geo(), m); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; o.matrixAutoUpdate = false; scene.add(o); }
    PLACES.stat = { tri: (B.i.length + W.i.length) / 3 };
  }
};
