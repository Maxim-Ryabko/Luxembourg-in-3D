/* Живая трава вблизи камеры: пучки и полевые цветы, клетками по 12 м */
'use strict';
const GRASS = { C: 12, R: 54, cells: new Map(), n: 0 };
GRASS.init = function (scene) {
  const B = new Buf(); for (let k = 0; k < 5; k++) { const a = k * 1.2566 + .3, s = Math.sin(a), c = Math.cos(a), r = .1 + (k % 2) * .07, h = .24 + (k * 7 % 5) * .035, w = .05; for (const q of [1, -1]) B.face([[s * r - c * w, -.04, c * r + s * w], [s * r + c * w, -.04, c * r - s * w], [s * (r + .13), h, c * (r + .13)]], s * q * .3, 1, c * q * .3, k % 2 ? [255, 255, 255] : [214, 224, 206]); }
  const F = new Buf(); F.box(0, .13, 0, .015, .3, .015, [90, 140, 70]); F.box(0, .3, 0, .09, .05, .09, [255, 255, 255], .6);
  const mk = (g, n) => { const m = new T3.InstancedMesh(g.geo(), CITY.mat.solid, n); m.count = 0; m.frustumCulled = false; m.receiveShadow = true; m.setColorAt(0, new T3.Color()); scene.add(m); return m; }; GRASS.m = mk(B, 9000); GRASS.f = mk(F, 900);
  GRASS.col = ['#7fae58', '#8fbd64', '#6f9f4c', '#9cc06a', '#86a851'].map(c => new T3.Color(c)); GRASS.fl = ['#ffffff', '#f6d93c', '#ffffff', '#d98ac0', '#f6d93c'].map(c => new T3.Color(c));
};
GRASS.cell = function (i, j) {
  const C = GRASS.C, o = [], x0 = i * C, z0 = j * C; for (let u = 0; u < C; u += 1.05) for (let v = 0; v < C; v += 1.05) { const r = hash(x0 + u, z0 + v), q = hash(z0 + v, x0 + u), x = x0 + u + r * 1.1, z = z0 + v + q * 1.1, k = MAP.landAt(x, z), p = k === 'grass' || k === 'meadow' || k === 'scrub' ? .85 : k === 'park' ? .7 : k === 'town' ? .55 : k === 'forest' ? .4 : 0; if (r * 7 % 1 > p) continue; if (MAP.roadsAt(x, z, 2.1).some(e => MAP.wayCls[e.w] < 10 || e.d < 1.7) || MAP.buildingAt(x, z) >= 0) continue; o.push(x, MAP.ground(x, z), z, r, q); }
  return o;
};
GRASS.update = function (x, z, hi) {
  const G = GRASS, C = G.C; if (hi > 22) { G.m.visible = G.f.visible = false; return; } G.m.visible = G.f.visible = true; const ci = Math.floor(x / C), cj = Math.floor(z / C), R = Math.ceil(G.R / C), todo = []; for (let i = ci - R; i <= ci + R; i++) for (let j = cj - R; j <= cj + R; j++) { const d = Math.hypot((i + .5) * C - x, (j + .5) * C - z); if (d < G.R && !G.cells.has(i * 10007 + j)) todo.push([d, i, j]); }
  todo.sort((a, b) => a[0] - b[0]); const t = performance.now(); let made = 0; for (const [, i, j] of todo) { G.cells.set(i * 10007 + j, G.cell(i, j)); made++; if (performance.now() - t > 1.2) break; }
  if (!made && G.ci === ci && G.cj === cj) return; G.ci = ci; G.cj = cj; if (G.cells.size > 1200) { for (const k of G.cells.keys()) { G.cells.delete(k); if (G.cells.size < 700) break; } }
  const M = G.M || (G.M = new T3.Matrix4()), Q = new T3.Quaternion(), U = new T3.Vector3(0, 1, 0), P = new T3.Vector3(), S = new T3.Vector3(); let n = 0, f = 0; for (let i = ci - R; i <= ci + R; i++) for (let j = cj - R; j <= cj + R; j++) { const d = Math.hypot((i + .5) * C - x, (j + .5) * C - z), o = d < G.R && G.cells.get(i * 10007 + j); if (!o) continue; const far = d > 32 ? 2 : 1; for (let k = 0; k < o.length; k += 5 * far) { const r = o[k + 3], q = o[k + 4]; if (n >= 9000) break; const s = .75 + q * .75; M.compose(P.set(o[k], o[k + 1], o[k + 2]), Q.setFromAxisAngle(U, r * 40), S.set(s * 1.2 * far ** .5, s, s * 1.2 * far ** .5)); G.m.setMatrixAt(n, M); G.m.setColorAt(n++, G.col[r * 997 % 5 | 0]); if (q > .93 && f < 900) { P.x += .3; G.f.setMatrixAt(f, M.compose(P, Q, S.set(1, 1, 1))); G.f.setColorAt(f++, G.fl[r * 613 % 5 | 0]); } } }
  G.m.count = n; G.f.count = f; for (const m of [G.m, G.f]) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }
};
