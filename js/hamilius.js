/* Хамилиус: Royal-Hamilius, площадь, автобусные навесы. Формы и цвета по фотографиям с Wikimedia Commons (2020–2024).
   Контуры домов взяты из карты OpenStreetMap, высоты этажей прикинуты по фото. Вывесок настоящих магазинов нет.
   HAMILIUS.init(scene) после CITY.init и HUBS.init, до CITY.index и PROPS.init */
'use strict';
window.HAMILIUS = { init(scene) {
  const B = new Buf(), W = new Buf(), Q = {}, g = MAP.ground, H = (x, z) => hash(x * 1.7 + 3, z * .9 - 5);
  for (const [k, v] of Object.entries({ stone: '#d9cfbd', stone2: '#cbbfa9', soffit: '#b8ad9a', louver: '#8d8980', dark: '#2b2f33', dark2: '#3c4247', glass: '#46606c', glassL: '#a9bfc4', rail: '#b7c6ca', gold: '#cdb68a', gold2: '#b79f72', gold3: '#dfcba2', lilac: '#a9a6b8', crown: '#77756a', crown2: '#8b897c', roof: '#a5a39b', red: '#a2332b', green: '#4c8a7a', plaster: '#bdb6a8', cream: '#efe8d8', slab: '#8f9396', wood: '#8a6240', leaf: '#4f8440', leaf2: '#6a9a4a', yellow: '#e6b41e', ad1: '#c94f5b', ad2: '#3b78b4', ad3: '#e8dfca', facet: '#93b1b6', facet2: '#7b9ba3', facet3: '#b4cbcd' })) Q[k] = rgb(v);
  const area = P => P.reduce((s, p, i) => { const q = P[(i + 1) % P.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0), lo = P => Math.min(...P.map(p => g(...p))), hi = P => Math.max(...P.map(p => g(...p)));
  const free = (x, z, m = .8) => !MAP.roadsAt(x, z, m).length && MAP.buildingAt(x, z) < 0;
  const replace = (x, z) => { const b = MAP.buildingAt(x, z); if (b >= 0) CITY.custom.add(b); return b; };
  /* стороны контура: точка(u вдоль, y, v наружу) */
  const edges = P => { const S = Math.sign(area(P)); return P.map((a, i) => { const b = P[(i + 1) % P.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ex = (b[0] - a[0]) / L, ez = (b[1] - a[1]) / L, nx = ez * S, nz = -ex * S; return { L, nx, nz, ry: Math.atan2(nx, nz), p: (u, y, v = 0) => [a[0] + ex * u + nx * v, y, a[1] + ez * u + nz * v] }; }); };
  const wall = (o, u0, u1, y0, y1, v, c, buf = B) => buf.face([o.p(u0, y0, v), o.p(u1, y0, v), o.p(u1, y1, v), o.p(u0, y1, v)], o.nx, 0, o.nz, c);
  const bar = (o, u, y, v, w, h, d, c) => { const q = o.p(u, y, v); B.box(q[0], q[1], q[2], w, h, d, c, o.ry); };
  /* стекло: ночью часть окон светится, как у остальных домов */
  const pane = (o, u0, u1, y0, y1, v) => { const i = Math.floor(H(u0 + o.nx * 9, y0 + o.nz * 7 + v) * 400), j = Math.floor(H(y0, u0) * 90) + 1; W.face([o.p(u0, y0, v), o.p(u1, y0, v), o.p(u1, y1, v), o.p(u0, y1, v)], o.nx, 0, o.nz, Q.glass, 1, [[(i + .2) * 1.9, (j + .35) * 3.4], [(i + .8) * 1.9, (j + .35) * 3.4], [(i + .8) * 1.9, (j + .75) * 3.4], [(i + .2) * 1.9, (j + .75) * 3.4]]); };
  const paneT = (P, n) => { const i = Math.floor(H(P[0][0] + P[1][1], P[0][2]) * 400), j = Math.floor(H(P[2][1], P[1][0]) * 90) + 1; W.face(P, n[0], 0, n[1], Q.glass, 1, [[(i + .3) * 1.9, (j + .4) * 3.4], [(i + .7) * 1.9, (j + .4) * 3.4], [(i + .5) * 1.9, (j + .7) * 3.4]]); };

  /* ---------- светлый каменный блок: стеклянный низ, сверху нависают жилые этажи ---------- */
  function block(P, floors, skip, balc) {
    const y0 = lo(P) - .6, ys = hi(P) + 5.4, fh = 3.15, top = ys + .9 + floors * fh, In = inset(P, 1.7) || P, E = edges(P), F = edges(In);
    flat(B, P, ys, Q.soffit); flat(B, P, top, Q.roof);
    F.forEach((o, i) => { if (skip.includes(i)) return; wall(o, 0, o.L, y0, ys, 0, Q.dark); const n = Math.max(1, Math.round(o.L / 3.4)), w = o.L / n; for (let k = 0; k < n; k++) { const gy = g(...[0, 2].map(q => o.p((k + .5) * w, 0, .4)[q])); pane(o, k * w + .3, (k + 1) * w - .3, gy + .25, gy + 2.9, .05); pane(o, k * w + .3, (k + 1) * w - .3, gy + 3.15, ys - .25, .05); } for (let k = 0; k <= n; k++) bar(o, clamp(k * w, .3, o.L - .3), (y0 + ys) / 2, .15, .6, ys - y0, .5, Q.stone); });
    E.forEach((o, i) => {
      wall(o, 0, o.L, ys, top + .9, 0, Q.stone); wall(o, 0, o.L, top, top + .9, -.3, Q.stone); B.face([o.p(0, top + .9, 0), o.p(o.L, top + .9, 0), o.p(o.L, top + .9, -.3), o.p(0, top + .9, -.3)], 0, 1, 0, Q.stone); if (skip.includes(i)) return;
      const n = Math.max(1, Math.round(o.L / 1.55)), w = o.L / n, bz = balc[i] || [];
      for (let f = 0; f < floors; f++) { const y = ys + .9 + f * fh; bar(o, o.L / 2, y - .12, .1, o.L + .2, .3, .22, Q.stone2);
        for (let k = 0; k < n; k++) { const u = (k + .5) * w, isB = bz.some(([a, b]) => u > (a < 0 ? o.L + a : a) && u < (b <= 0 ? o.L + b : b)), r = H(o.p(u, 0)[0], o.p(u, 0)[2] + f * 3.1);
          if (isB) { wall(o, k * w, (k + 1) * w, y + .1, y + fh - .25, .03, Q.dark); pane(o, k * w + .1, (k + 1) * w - .1, y + .2, y + 2.4, .05); continue; }
          if (r < .56) { pane(o, k * w + .22, (k + 1) * w - .22, y + .12, y + 2.75, .04); if (r < .4) wall(o, k * w + .22, (k + 1) * w - .22, y + .12, y + 1.05, .1, Q.rail); } else if (r < .84) wall(o, k * w + .2, (k + 1) * w - .2, y + .12, y + 2.8, .05, Q.louver); }
        for (const [a, b] of bz) { const u0 = a < 0 ? o.L + a : a, u1 = b <= 0 ? o.L + b : b, m = (u0 + u1) / 2; bar(o, m, y - .02, .65, u1 - u0, .42, 1.3, Q.stone); wall(o, u0, u1, y + .2, y + 1.2, 1.25, Q.rail); for (const u of [u0, u1]) B.face([o.p(u, y + .2, .05), o.p(u, y + .2, 1.25), o.p(u, y + 1.2, 1.25), o.p(u, y + 1.2, .05)], u === u0 ? -1 : 1, 0, 0, Q.rail); } }
      for (let k = 0; k <= n; k += 2) bar(o, clamp(k * w, .15, o.L - .15), (ys + top) / 2 + .4, .1, .26, top - ys + .7, .26, Q.stone);
    });
    const J = inset(P, 5); if (J) { edges(J).forEach(o => wall(o, 0, o.L, top, top + 2.6, 0, Q.dark2)); flat(B, J, top + 2.6, Q.roof); } return top;
  }

  /* ---------- гранёный фасад: треугольная сетка, вершины через одну выступают ---------- */
  function facets(o, y0, y1, w, h, d, pick, v0 = 0) {
    const n = Math.max(1, Math.round(o.L / w)), m = Math.round((y1 - y0) / h), W1 = o.L / n, H1 = (y1 - y0) / m, V = (i, j) => { const u = clamp((i + (j & 1) * .5) * W1, 0, o.L), e = u <= 0 || u >= o.L || j === 0 || j === m; return o.p(u, y0 + j * H1, v0 + (!e && (i * 2 + j) % 3 === 0 ? d : e ? 0 : d * .15)); };
    const put = (a, b, c, i, j, s) => { if (Math.hypot(a[0] - b[0], a[2] - b[2]) + Math.hypot(c[0] - b[0], c[2] - b[2]) + Math.hypot(a[0] - c[0], a[2] - c[2]) < .05) return; const q = pick((i + .5) / n, j, s, i); q ? B.face([a, b, c], o.nx, .01, o.nz, q) : paneT([a, b, c], [o.nx, o.nz]); };
    for (let j = 0; j < m; j++) for (let i = -1; i <= n; i++) { if (j & 1) { put(V(i, j), V(i + 1, j), V(i + 1, j + 1), i, j, 0); put(V(i, j), V(i + 1, j + 1), V(i, j + 1), i, j, 1); } else { put(V(i, j), V(i + 1, j), V(i, j + 1), i, j, 0); put(V(i + 1, j), V(i + 1, j + 1), V(i, j + 1), i, j, 1); } }
  }

  /* ---------- универмаг: золотистые грани, стеклянный угол, наклонная корона ресторана ---------- */
  {
    const P = [[-275.5, -32.5], [-278.5, -63.7], [-281.2, -74.5], [-277, -78], [-239, -73.7], [-235.7, -35.5]]; replace(-258, -55); const E = edges(P), y0 = lo(P) - .6, ys = hi(P) + 4.3, top = ys + 21.6, In = inset(P, 1.2) || P;
    flat(B, P, ys, Q.dark2); flat(B, P, top, Q.roof); edges(In).forEach((o, i) => { wall(o, 0, o.L, y0, ys, 0, Q.dark); if (i === 5) return; const n = Math.max(1, Math.round(o.L / 3)), w = o.L / n; for (let k = 0; k < n; k++) { const q = o.p((k + .5) * w, 0, .3), gy = g(q[0], q[2]); pane(o, k * w + .15, (k + 1) * w - .15, gy + .2, ys - .75, .05); wall(o, k * w, (k + 1) * w, ys - .7, ys, .1, Q.red); } });
    const tone = (i, j, s) => [Q.gold, Q.gold2, Q.gold3][(i * 5 + j * 3 + s * 2 + 30) % 3];
    E.forEach((o, i) => { if (i === 5) return wall(o, 0, o.L, y0, top, 0, Q.plaster); const near = i === 0 ? t => t > .97 : i === 1 ? t => t > .15 : i === 2 ? () => true : i === 3 ? t => t < .24 : () => false; wall(o, 0, o.L, ys, ys + 2.2, .02, i === 2 ? Q.dark2 : Q.gold2); facets(o, ys + 2.2, top, 3.1, 2.43, .85, (t, j, s, k) => near(t) ? H(k * 3 + i, j + s) < .16 ? Q.lilac : null : s && (k * 2 + j) % 5 === 0 && j < 7 ? j % 3 ? null : Q.lilac : tone(k, j, s)); });
    E.forEach((o, i) => { if (i < 5) wall(o, 0, o.L, top, top + 1.1, -.1, Q.rail); });
    // верхний этаж и корона: выше всего над северо-западным углом
    const J = inset(P, 4.2) || In; edges(J).forEach(o => { const n = Math.max(1, Math.round(o.L / 3)); for (let k = 0; k < n; k++) pane(o, k * o.L / n + .05, (k + 1) * o.L / n - .05, top, top + 4, 0); }); const R = inset(P, 1.4) || P, T = p => top + 4 + 5 * clamp(1 - ((p[0] + 280) * .72 + (p[1] + 77) * .7) / 60, 0, 1), th = p => 1 + 2.4 * (T(p) - top - 4) / 5, up = R.map(p => [p[0], T(p), p[1]]), dn = R.map(p => [p[0], T(p) - th(p), p[1]]);
    edges(R).forEach((o, i) => { const a = up[i], b = up[(i + 1) % R.length], c = dn[(i + 1) % R.length], d = dn[i], n = Math.max(1, Math.round(o.L / 2.4)), m = (p, q, t) => p.map((v, k) => lerp(v, q[k], t)); for (let k = 0; k < n; k++) B.face([m(a, b, k / n), m(a, b, (k + 1) / n), m(d, c, (k + 1) / n), m(d, c, k / n)], o.nx, 0, o.nz, k % 2 ? Q.crown : Q.crown2); });
    const mid = up.reduce((s, p) => s.map((v, k) => v + p[k] / up.length), [0, 0, 0]), low = [mid[0], mid[1] - 1.6, mid[2]]; up.forEach((p, i) => { const q = up[(i + 1) % up.length]; B.face([p, q, mid], 0, 1, 0, Q.crown2); B.face([dn[i], dn[(i + 1) % up.length], low], 0, -1, 0, Q.dark2); });
  }

  /* ---------- жилые и торговые блоки вокруг площади ---------- */
  replace(-250, 5); replace(-245, 35); replace(-243, 77);
  block([[-262.7, 24.5], [-264.5, 3.3], [-274, -14.5], [-234.2, -17.7], [-231.2, 22.3]], 5, [4], { 0: [[1, 5]], 3: [[6, 11], [22, 27]] });
  block([[-262.7, 24.5], [-231.2, 22.3], [-229.7, 44.8], [-249.2, 46.4], [-249.7, 52.5], [-260.5, 53.5]], 5, [0], { 2: [[1, 6], [12, 17]], 4: [[6, 10.5]], 5: [[8, 13]], 1: [[16, 21]] });
  block([[-259.2, 69.8], [-237.6, 71.2], [-227, 73.5], [-226.2, 80.8], [-258, 86.3]], 5, [], { 0: [[.6, 5.5], [13, 18]], 1: [[4, 9]], 3: [[3, 8], [20, 25]] });

  /* соседний дом с зелёными балконами */
  { const o = edges([[-275.5, -32.5], [-274, -14.5], [-258, -15.7], [-259.2, -33.7]])[0], y = g(-275, -24); for (let f = 1; f < 7; f++) { bar(o, o.L * .5, y + .3 + f * 3.05, .55, o.L * .62, .18, 1.1, Q.plaster); wall(o, o.L * .19, o.L * .81, y + .4 + f * 3.05, y + 1.4 + f * 3.05, 1.1, Q.green); } }

  /* ---------- стеклянный гранёный дом через бульвар ---------- */
  {
    const b = replace(-330, -14); if (b >= 0) { const P = MAP.bPoly(b), y0 = lo(P) - .6, top = hi(P) + 27, E = edges(P); E.forEach(o => { wall(o, 0, o.L, y0, top, 0, Q.cream); if (o.L < 4 || o.nx > .8) return; const n = Math.max(1, Math.round(o.L / 2.6)), w = o.L / n; for (let f = 0; f < 8; f++) for (let k = 0; k < n; k++) pane(o, k * w + .4, (k + 1) * w - .4, hi(P) + .9 + f * 3.3, hi(P) + 3 + f * 3.3, .05); }); flat(B, P, top, Q.roof);
      const A = [-310.3, -24.5], D = [-311.2, -7.2], o = edges([A, D, [-326, -7], [-326, -24]])[0]; for (const [a, e] of [[A, -326.7], [D, -324.7]]) B.face([[a[0], y0, a[1]], [e, y0, a[1]], [e, top + 1, a[1]], [a[0], top + 1, a[1]]], 0, 0, a === A ? -1 : 1, Q.facet2); facets(o, g(-310, -15) + .2, top + 1, 3.4, 5.4, 1.1, (t, j, s, k) => [Q.facet, Q.facet2, Q.facet3][(k * 2 + j + s + 30) % 3], .1); flat(B, [A, D, [-326, -7.2], [-326, -24.5]], top + 1, Q.roof); }
  }
  for (const [x, z, c] of [[-340, 95, '#343a40'], [-325, 50, '#b9ad9c']]) { const b = MAP.buildingAt(x, z); if (b >= 0 && !CITY.custom.has(b)) CITY.paint.set(b, rgb(c)); }

  /* ---------- площадь ---------- */
  const spot = (x, z, w, d, ry, m = .8) => { const s = Math.sin(ry), k = Math.cos(ry); for (const u of [-w / 2, 0, w / 2]) for (const v of [-d / 2, 0, d / 2]) if (!free(x + u * k + v * s, z - u * s + v * k, m)) return false; return true; };
  const at = (x, z, ry) => { const s = Math.sin(ry), k = Math.cos(ry), y = g(x, z), p = (u, h, v) => [x + u * k + v * s, y + h, z - u * s + v * k]; return { p, box: (u, h, v, w, t, d, c) => { const q = p(u, h + t / 2, v); B.box(q[0], q[1], q[2], w, t, d, c, ry); }, face: (L, n, c) => B.face(L.map(q => p(...q)), n[0] * k + n[2] * s, n[1], -n[0] * s + n[2] * k, c) }; };
  let made = {}; const put = (k, x, z, w, d, ry, f, m) => { if (!spot(x, z, w, d, ry, m)) return false; f(at(x, z, ry), H(x, z)); made[k] = (made[k] || 0) + 1; return true; };
  const parasol = F => { F.box(0, 0, 0, .7, .12, .7, Q.dark); F.box(0, 0, 0, .1, 3.3, .1, Q.dark2); const c = [0, 3.75, 0], R = [[-2.1, 2.85, -2.1], [2.1, 2.85, -2.1], [2.1, 2.85, 2.1], [-2.1, 2.85, 2.1]]; R.forEach((p, i) => { const q = R[(i + 1) % 4]; F.face([p, q, c], [(p[0] + q[0]) / 2, 2, (p[2] + q[2]) / 2], Q.cream); }); for (const u of [-1.1, 1.1]) { F.box(u, .7, .2, 1.5, .08, .8, Q.wood); F.box(u, 0, .2, .9, .7, .5, Q.dark2); for (const v of [-.65, 1.05]) { F.box(u, .42, v, 1.5, .07, .35, Q.wood); F.box(u, 0, v, .9, .42, .25, Q.dark2); } } };
  const cube = F => { F.box(0, 0, 0, 2.1, .46, .8, Q.slab); F.box(-.5, .46, 0, .9, .06, .7, Q.wood); }, mast = F => { F.box(0, 0, 0, .24, 8.6, .24, Q.dark); for (const [h, v] of [[8, .3], [7.4, .28], [7.7, -.3]]) F.box(0, h, v, .34, .3, .4, Q.dark2); }, pot = (F, r) => { F.box(0, 0, 0, 1.1, .7, 1.1, Q.dark2); F.box(0, .7, 0, .9, .5 + r * .5, .9, Q.leaf); F.box(.1, 1.2 + r * .5, 0, .55, .5, .6, Q.leaf2); }, bin = F => { F.box(0, 0, 0, .45, 1, .45, Q.dark2); F.box(0, 1, 0, .5, .08, .5, Q.slab); };
  for (const x of [-254.5, -249, -243.5]) put('зонт', x, 66.3, 4.2, 4.2, 0, parasol, .3);
  for (const [x, z, a] of [[-258.5, 65.5, 1.57], [-239.5, 66, 0], [-235.5, 66.6, 0], [-231, 67.5, .2], [-247, 51, 0], [-243, 50.6, 0], [-238, 50.2, 0], [-234, 49.6, 0], [-232, 48, 0]]) put('каменная скамья', x, z, 2.1, .8, a, cube, .4);
  for (const [x, z] of [[-259.5, 64.8], [-240.5, 64.6], [-228.8, 65.4], [-246.2, 53.4], [-232.2, 52.4]]) put('мачта', x, z, .3, .3, 0, mast, .4); for (const [x, z] of [[-233, 69], [-237.5, 69], [-229.5, 70], [-247.8, 48.6], [-241, 48]]) put('кадка', x, z, 1.1, 1.1, 0, pot, .3); for (const [x, z] of [[-241.5, 66.5], [-245, 51.2], [-257, 65]]) put('урна', x, z, .5, .5, 0, bin, .3);
  put('почтовый ящик', -236.5, 48.2, .6, .5, 0, F => { F.box(0, 0, 0, .12, .7, .12, Q.dark); F.box(0, .7, 0, .6, .8, .45, Q.yellow); }, .3);

  /* ---------- автобусные платформы: навесы, табло, перила вдоль бульвара ---------- */
  const stops = []; for (const r of MAP.routes) for (const [k, n] of r.stops) if (/Hamilius/.test(n)) { const i = clamp(k, 1, r.n - 2), dx = r.x[i + 1] - r.x[i - 1], dz = r.z[i + 1] - r.z[i - 1], L = Math.hypot(dx, dz) || 1; stops.push([r.x[i] - dz / L * 3.4, r.z[i] + dx / L * 3.4]); }
  const shelter = (F, r) => { F.box(0, 2.55, .2, 6.2, .12, 2, Q.dark); F.box(0, 2.67, .2, 5.9, .05, 1.7, Q.dark2); for (const u of [-2.9, -1, 1, 2.9]) F.box(u, 0, -.65, .09, 2.55, .09, Q.dark); F.face([[-2.9, .25, -.65], [1, .25, -.65], [1, 2.35, -.65], [-2.9, 2.35, -.65]], [0, 0, 1], Q.glassL); F.box(-1, .45, -.3, 2.8, .07, .42, Q.wood); F.box(2.2, 0, -.55, 1.25, 2.1, .2, Q.dark); for (const [v, n] of [[-.44, 1], [-.66, -1]]) F.face([[1.65, .3, v], [2.75, .3, v], [2.75, 1.95, v], [1.65, 1.95, v]], [0, 0, n], r > .6 ? Q.ad1 : r > .3 ? Q.ad2 : Q.ad3); };
  const X = MAP.X, Z = MAP.Z, signs = []; let last = -99;
  for (let w = 0; w < MAP.wayLen.length; w++) { if (MAP.wayCls[w] !== 2 || MAP.names[MAP.wayName[w]] !== 'Boulevard Royal') continue; const h = MAP.wayW[w] / 20;
    for (let a = MAP.start[w]; a < MAP.start[w + 1] - 1; a++) { const L = Math.hypot(X[a + 1] - X[a], Z[a + 1] - Z[a]), dx = (X[a + 1] - X[a]) / L, dz = (Z[a + 1] - Z[a]) / L, s = dz > 0 ? 1 : -1;   // s: сторона запада
      for (let t = 1; t < L; t += 1) { const x = X[a] + dx * t, z = Z[a] + dz * t; if (z < 2 || z > 80) continue; const W1 = o => [x - dz * s * o, z + dx * s * o], ry = Math.atan2(dz * s, -dx * s), far = (p, r) => stops.every(q => Math.hypot(q[0] - p[0], q[1] - p[1]) > r), p = W1(h + 3.1);
        if (z > last + 10.5 && far(p, 7.5) && put('навес', ...p, 6.2, 2, ry, shelter)) { last = z; const q = W1(h + 1.4); if (put('табло', q[0] + dx * 4.1, q[1] + dz * 4.1, .5, .3, ry, F => { F.box(0, 0, 0, .14, 3.1, .14, Q.dark); F.box(0, 2.5, 0, 1.3, .62, .16, Q.dark); })) signs.push([q[0] + dx * 4.1, q[1] + dz * 4.1, ry]); }
      } } }
  for (const [x, z, ry] of signs) { const s = Math.sin(ry) * .1, k = Math.cos(ry) * .1; scene.add(CITY.sign('Hamilius', x + s, g(x, z) + 2.81, z + k, ry, 1.2, .3, '#14181b', '#f4b63a', true)); }
  { const x = -262.4, z = 66.8; if (spot(x, z, .9, .3, 1.57, .3)) { at(x, z, Math.PI / 2).box(0, 0, 0, .9, 3.4, .24, Q.dark); scene.add(CITY.sign('Place\nHamilius', x + .14, g(x, z) + 2.7, z, Math.PI / 2, .84, .84, '#23282c', '#ffffff', false)); } }

  for (const [b, m] of [[B, CITY.mat.solid], [W, CITY.mat.wall]]) { const o = new T3.Mesh(b.geo(), m); o.castShadow = b === B; o.receiveShadow = true; o.matrixAutoUpdate = false; scene.add(o); }
  HAMILIUS.info = { tri: (B.i.length + W.i.length) / 3, made, signs: signs.length };
} };
