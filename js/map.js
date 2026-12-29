/* Карта: распаковка, высота земли, поиск дорог и домов */
'use strict';
const MAP = {};
MAP.load = async function () {
  const raw = Uint8Array.from(atob(MAP_GZ), c => c.charCodeAt(0)); window.MAP_GZ = null;
  const buf = await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), u8 = new Uint8Array(buf), cut = u8.indexOf(0);
  Object.assign(MAP, JSON.parse(new TextDecoder().decode(u8.subarray(0, cut)))); const bin = buf.slice(cut + 1);
  for (const [n, [t, o, c]] of Object.entries(MAP.arrays)) MAP[n] = new { Int16: Int16Array, Int8: Int8Array, Uint8: Uint8Array, Int32: Int32Array, Float32: Float32Array }[t](bin, o, c);
  MAP.H = Float32Array.from(MAP.terrain, v => v / 50); MAP.X = new Float32Array(MAP.ptY.length); MAP.Z = new Float32Array(MAP.ptY.length); MAP.Y = Float32Array.from(MAP.ptY, v => v / 50);
  for (let i = 0; i < MAP.X.length; i++) { MAP.X[i] = (MAP.ptXZ[2 * i] + MAP.ptN[2 * i] / 100) / 4; MAP.Z[i] = (MAP.ptXZ[2 * i + 1] + MAP.ptN[2 * i + 1] / 100) / 4; }
  const track = (a, f) => { const n = a.length / 3, r = { n, x: new Float32Array(n), z: new Float32Array(n), y: new Float32Array(n) }; for (let i = 0; i < n; i++) { r.x[i] = (a[3 * i] + f[2 * i] / 100) / 4; r.z[i] = (a[3 * i + 1] + f[2 * i + 1] / 100) / 4; r.y[i] = a[3 * i + 2] / 50; } return r; };
  MAP.routes.forEach((r, i) => Object.assign(r, track(MAP['r' + i], MAP['rf' + i]))); MAP.trainTracks = MAP.trains.map((n, i) => ({ name: n, ds: 6, ...track(MAP['t' + i], MAP['tf' + i]) }));
  for (const d of MAP.decks) d.y = d.y.map(v => v - 300);
  // точки без своей высоты стоят на земле: иначе на сходе с моста ступенька до 0,4 м
  const X = MAP.X, Z = MAP.Z, Y = MAP.Y, F = MAP.ptF; for (let i = 0; i < X.length; i++) if (!(F[i] & 1)) Y[i] = MAP.ground(X[i], Z[i]);
  // съезд, поднятый над улицей без моста, кладём на землю
  for (let w = 0, s = 0; w < MAP.wayLen.length; s += MAP.wayLen[w++]) { const e = s + MAP.wayLen[w] - 1; if (MAP.wayCls[w] !== 9 || MAP.wayF[w] & 6 || F[s] & 1 || F[e] & 1) continue; let h = 0; for (let i = s; i <= e; i++) h = Math.max(h, Y[i] - MAP.ground(X[i], Z[i])); if (h > 1.5) for (let i = s; i <= e; i++) { Y[i] = MAP.ground(X[i], Z[i]); F[i] &= ~1; } }
  // индексы
  MAP.start = new Int32Array(MAP.wayLen.length + 1); for (let i = 0; i < MAP.wayLen.length; i++) MAP.start[i + 1] = MAP.start[i] + MAP.wayLen[i];
  MAP.segW = []; MAP.segA = []; MAP.grid = new Map(); const put = (G, k, v) => { const a = G.get(k); a ? a.push(v) : G.set(k, [v]); };
  for (let w = 0; w < MAP.wayLen.length; w++) { if (MAP.wayCls[w] === 11) continue;
    for (let a = MAP.start[w]; a < MAP.start[w + 1] - 1; a++) {
      const s = MAP.segW.length; MAP.segW.push(w); MAP.segA.push(a); const r = MAP.wayW[w] / 20 + 4, x0 = Math.min(MAP.X[a], MAP.X[a + 1]) - r, x1 = Math.max(MAP.X[a], MAP.X[a + 1]) + r, z0 = Math.min(MAP.Z[a], MAP.Z[a + 1]) - r, z1 = Math.max(MAP.Z[a], MAP.Z[a + 1]) + r;
      for (let i = Math.floor(x0 / 40); i <= x1 / 40; i++) for (let j = Math.floor(z0 / 40); j <= z1 / 40; j++) put(MAP.grid, i * 10007 + j, s);
    } }
  // точка почти на земле (до полуметра) ложится на землю: иначе прямой отрезок режет бугорок и выходит ложная выемка. Концы мостов и тоннелей и переезды не трогаем
  { const fix = new Set(), key = i => Math.round(X[i] * 4) + ',' + Math.round(Z[i] * 4), W = MAP.wayLen.length; for (let w = 0; w < W; w++) if (MAP.wayF[w] & 6) for (let i = MAP.start[w]; i < MAP.start[w + 1]; i++) fix.add(key(i));
    // кочка: участок на своей высоте, который с обеих сторон кончается на земле и нигде не выше 1,3 м
    const hump = (w, i) => { let a = i, b = i; while (a > MAP.start[w] && F[a] & 1) a--; while (b < MAP.start[w + 1] - 1 && F[b] & 1) b++; if (F[a] & 1 || F[b] & 1) return false; for (let k = a + 1; k < b; k++) if (Math.abs(Y[k] - MAP.ground(X[k], Z[k])) > 1.3 || fix.has(key(k))) return false; return true; };
    for (let w = 0; w < W; w++) { if (MAP.wayF[w] & 6 || MAP.wayCls[w] > 9) continue; for (let i = MAP.start[w]; i < MAP.start[w + 1]; i++) { if (!(F[i] & 1)) continue; const g = MAP.ground(X[i], Z[i]); if (Math.abs(Y[i] - g) > (hump(w, i) ? 1.3 : .5) || fix.has(key(i)) || MAP.roadsAt(X[i], Z[i], 6).some(r => MAP.wayCls[r.w] >= 10 && Math.abs(r.y - g) < 2)) continue; Y[i] = g; F[i] &= ~1; } } }
  // тупик у трамвая: улица кончается перед путями, а не на рельсах
  { const X = MAP.X, Z = MAP.Z, W = MAP.wayLen.length, n = new Map(), k = i => Math.round(X[i] * 4) * 65536 + Math.round(Z[i] * 4); MAP.trimmed = [];
    for (let w = 0; w < W; w++) if (MAP.wayCls[w] < 10) for (let i = MAP.start[w]; i < MAP.start[w + 1]; i++) n.set(k(i), (n.get(k(i)) || 0) + 1);
    for (let w = 0; w < W; w++) { const c = MAP.wayCls[w]; if (c === 7 || c > 9 || MAP.wayF[w] & 6) continue; const s0 = MAP.start[w], e0 = MAP.start[w + 1] - 1, need = MAP.wayW[w] / 20 + 2;
      for (const [i, j] of [[s0, s0 + 1], [e0, e0 - 1]]) { if (n.get(k(i)) !== 1) continue; const y = MAP.ptF[i] & 1 ? MAP.Y[i] : MAP.ground(X[i], Z[i]), rail = (x, z) => MAP.roadsAt(x, z, need - 1.5).some(r => MAP.wayCls[r.w] === 10 && !(MAP.wayF[r.w] & 4) && Math.abs(r.y - y) < 1.6); if (!rail(X[i], Z[i])) continue;
        const x = X[i], z = Z[i], d = j - i, end = d > 0 ? e0 : s0; let q = j, cut = 0, ok = false;
        for (; q !== end + d; q += d) { const p = q - d, l = Math.hypot(X[q] - X[p], Z[q] - Z[p]); let t = 0; while (t < l && rail(X[p] + (X[q] - X[p]) * t / l, Z[p] + (Z[q] - Z[p]) * t / l)) t += .25; cut += Math.min(t, l); if (t < l - (q === end ? 2 : .3) || t < l && q !== end) { const f = t / l, nx = X[p] + (X[q] - X[p]) * f, nz = Z[p] + (Z[q] - Z[p]) * f, ny = MAP.Y[p] + (MAP.Y[q] - MAP.Y[p]) * f; for (let k = i; k !== q; k += d) { X[k] = nx - (X[q] - nx) * 1e-3 * Math.abs(q - d - k); Z[k] = nz - (Z[q] - nz) * 1e-3 * Math.abs(q - d - k); MAP.Y[k] = ny; } ok = true; break; } }
        MAP.trimmed.push([w, Math.round(x), Math.round(z), ok ? +cut.toFixed(1) : -1]); } } }
  // маршруты едут по той же поверхности, что и игрок: берём высоту полотна и чуть сглаживаем
  for (const r of MAP.routes) { const y = r.y, v = Float32Array.from(y, (h, i) => { const q = MAP.surface(r.x[i], r.z[i], h); return q.w >= 0 && Math.abs(q.y - h) < 2.5 ? q.y : h; }); for (let i = 0; i < r.n; i++) y[i] = i && i < r.n - 1 ? v[i] * .5 + (v[i - 1] + v[i + 1]) * .25 : v[i]; }
  MAP.bStart = new Int32Array(MAP.bLen.length + 1); for (let i = 0; i < MAP.bLen.length; i++) MAP.bStart[i + 1] = MAP.bStart[i] + MAP.bLen[i];
  MAP.bGrid = new Map(); MAP.bTile = new Map();
  for (let b = 0; b < MAP.bLen.length; b++) { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of MAP.bPoly(b)) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    for (let i = Math.floor(x0 / 40); i <= x1 / 40; i++) for (let j = Math.floor(z0 / 40); j <= z1 / 40; j++) put(MAP.bGrid, i * 10007 + j, b);
    put(MAP.bTile, Math.floor((x0 + x1) / 2 / TILE) * 1009 + Math.floor((z0 + z1) / 2 / TILE), b); }
  const img = new Image(); await new Promise((ok, no) => { img.onload = ok; img.onerror = no; img.src = MAP_LAND; }); window.MAP_LAND = null; MAP.landImg = img;
  const cv = document.createElement('canvas'); cv.width = MAP.iw; cv.height = MAP.ih; const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0); MAP.landCanvas = cv;
  const px = new Uint32Array(g.getImageData(0, 0, MAP.iw, MAP.ih).data.buffer), key = {}; MAP.landNames = Object.keys(MAP.pal);
  MAP.landNames.forEach((n, i) => { const h = MAP.pal[n]; key[(255 << 24 | parseInt(h.slice(5, 7), 16) << 16 | parseInt(h.slice(3, 5), 16) << 8 | parseInt(h.slice(1, 3), 16)) >>> 0] = i; });
  MAP.land = new Uint8Array(px.length); for (let i = 0; i < px.length; i++) MAP.land[i] = key[px[i]] ?? 1;
};
const TILE = 500;
MAP.bPoly = b => { const r = []; for (let i = MAP.bStart[b]; i < MAP.bStart[b + 1]; i++) r.push([MAP.bXZ[2 * i] / 4, MAP.bXZ[2 * i + 1] / 4]); return r; };
MAP.ground = (x, z) => {
  const fx = (x - MAP.x0) / MAP.step, fz = (z - MAP.z0) / MAP.step, i = clamp(fx | 0, 0, MAP.nx - 2), j = clamp(fz | 0, 0, MAP.nz - 2), u = fx - i, v = fz - j, k = j * MAP.nx + i, H = MAP.H;
  const a = H[k], b = H[k + 1], c = H[k + MAP.nx], d = H[k + MAP.nx + 1]; return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
};
MAP.landAt = (x, z) => { const i = ((x - MAP.x0) / 3) | 0, j = ((z - MAP.z0) / 3) | 0; return i < 0 || j < 0 || i >= MAP.iw || j >= MAP.ih ? 'outside' : MAP.landNames[MAP.land[j * MAP.iw + i]]; };
/* Все дороги под точкой: [{w, d, y, half}] */
MAP.roadsAt = (x, z, extra = 0) => {
  const L = MAP.grid.get(Math.floor(x / 40) * 10007 + Math.floor(z / 40)), out = []; if (!L) return out;
  for (const s of L) { const a = MAP.segA[s], w = MAP.segW[s], ax = MAP.X[a], az = MAP.Z[a], bx = MAP.X[a + 1] - ax, bz = MAP.Z[a + 1] - az, t = clamp(((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz || 1), 0, 1), d = Math.hypot(x - ax - bx * t, z - az - bz * t), half = MAP.wayW[w] / 20;
    if (d < half + extra) { const up = (MAP.ptF[a] | MAP.ptF[a + 1]) & 1; out.push({ w, a, t, d, half, up, y: up ? lerp(MAP.Y[a], MAP.Y[a + 1], t) : MAP.ground(x, z) }); } }
  return out;
};
/* Высота покрытия для машины, которая сейчас на высоте y */
MAP.surface = (x, z, y) => {
  // ближайшая по высоте дорога, но с учётом того, насколько мы далеко от её оси: иначе у съездов высота перескакивает
  const L = MAP.roadsAt(x, z, 2), g = MAP.ground(x, z); let b = null, m = 1e9; for (const r of L) { const k = Math.abs(r.y - y) + 1.2 * r.d / r.half; if (k < m) { m = k; b = r; } }
  if (!b || Math.abs(b.y - y) >= Math.max(3, Math.abs(g - y) + .5)) return { w: -1, y: g, d: 0, half: 0 }; if (L.length < 2) return b;
  // соседние полотна почти на одной высоте сводим плавно
  let c = b.y; for (let n = 0; n < 4; n++) { let S = 0, W = 0; for (const r of L) { const e = (r.y - c) / 1.5, v = 1 - e * e; if (v <= 0) continue; const u = Math.max(0, 1 - r.d / (r.half + 2)), k = u * u * v * v + 1e-6; S += r.y * k; W += k; } if (!W) break; c = S / W; }   // несколько шагов: с любой из улиц приходим к одной высоте
  b.y = c < b.y ? Math.max(c, Math.min(b.y, g + .02)) : c; return b;
};
/* То же для колёс: за краем дороги, которая выше или ниже земли, высота меняется плавно на обочине, а не обрывом */
MAP.wheels = (x, z, y) => {
  const q = MAP.surface(x, z, y), ok = r => MAP.wayCls[r.w] < 10 && MAP.wayCls[r.w] !== 7 && !(MAP.wayF[r.w] & 6);
  if (q.w >= 0) {   // соседние улицы на разной высоте: вес зависит от высоты самих колёс, поэтому выбор не перескакивает
    if (!ok(q)) {   // край дорожки намного выше или ниже колёс: остаёмся на земле или на своей улице
      if (MAP.wayCls[q.w] === 7 && Math.abs(q.y - y) > .5) { let h = MAP.ground(x, z); for (const r of MAP.roadsAt(x, z, 2)) if (ok(r) && Math.abs(r.y - y) < Math.abs(h - y)) h = r.y; if (Math.abs(h - y) < Math.abs(q.y - y)) q.y = h; }
      return q; }
    let S = 0, W = 0; for (const r of MAP.roadsAt(x, z, 2)) { if (!ok(r)) continue; const e = (r.y - y) / 1.8, v = 1 - e * e; if (v <= 0) continue; const u = 1 - r.d / (r.half + 2), k = u * u * v * v; S += r.y * k; W += k; }
    if (W > 1e-4) q.y = S / W; return q; }
  const g = q.y; let k = 0, h = g;
  for (const r of MAP.roadsAt(x, z, 9)) { const e = Math.abs(r.y - g); if (!ok(r) || e < .12 || e > 4.5 || Math.abs(r.y - y) > 4.5) continue; const u = 1 - (r.d - r.half - 2) / clamp(e * 2.5, 1.5, 7); if (u > k) { k = u; h = r.y; } }
  if (k > 0) { k = Math.min(1, k); q.y = lerp(g, h, k * k * (3 - 2 * k)); } return q;
};
MAP.buildingAt = (x, z) => { const L = MAP.bGrid.get(Math.floor(x / 40) * 10007 + Math.floor(z / 40)); if (L) for (const b of L) if (inPoly(x, z, MAP.bPoly(b))) return b; return -1; };
const inPoly = (x, z, P) => { let r = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) r = !r; return r; };
MAP.inside = (x, z) => inPoly(x, z, MAP.ring);
