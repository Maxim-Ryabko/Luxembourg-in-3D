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
  // «горлышко»: короткий кусок улицы уже своих соседей с обеих сторон — ведём его той же шириной, если рядом нет рельсов и другой проезжей части
  { const k = i => Math.round(X[i] * 4) + ',' + Math.round(Z[i] * 4), W = MAP.wayLen.length, N = new Map(), ends = w => [MAP.start[w], MAP.start[w + 1] - 1]; MAP.evened = []; for (let w = 0; w < W; w++) if (MAP.wayCls[w] < 6) for (const i of ends(w)) { const L = N.get(k(i)); L ? L.push(w) : N.set(k(i), [w]); }
    const free = (w, hw) => { const [a, b] = ends(w), ka = k(a), kb = k(b); for (let v = 0; v < W; v++) { const c = MAP.wayCls[v]; if (v === w || !(c < 6 || c === 9 || c === 10)) continue; const [p, q] = ends(v), own = c < 10 && [k(p), k(q)].some(e => e === ka || e === kb); if (own) continue; const lim = hw + (c === 10 ? 1.6 : MAP.wayW[v] / 20 + .3); for (let i = p; i < q; i++) { if (Math.abs(X[i] - X[a]) > 160 || Math.abs(Z[i] - Z[a]) > 160) continue; const bx = X[i + 1] - X[i], bz = Z[i + 1] - Z[i], l2 = bx * bx + bz * bz || 1; for (let j = a; j < b; j++) for (const f of [.25, .5, .75]) { const x = lerp(X[j], X[j + 1], f), z = lerp(Z[j], Z[j + 1], f), t = clamp(((x - X[i]) * bx + (z - Z[i]) * bz) / l2, 0, 1); if (Math.hypot(x - X[i] - bx * t, z - Z[i] - bz * t) < lim) return false; } } } return true; };
    for (let w = 0; w < W; w++) { if (MAP.wayCls[w] > 5 || MAP.wayCls[w] < 2 || MAP.wayF[w] & 6) continue; const [a, b] = ends(w); let l = 0; for (let i = a; i < b; i++) l += Math.hypot(X[i + 1] - X[i], Z[i + 1] - Z[i]); if (l > 60) continue; const wide = i => (N.get(k(i)) || []).filter(q => q !== w && MAP.wayName[q] === MAP.wayName[w] && (MAP.wayF[q] & 1) === (MAP.wayF[w] & 1)).sort((p, q) => MAP.wayW[q] - MAP.wayW[p])[0], p = wide(a), q = wide(b); if (p === undefined || q === undefined) continue; const m = MAP.wayW[p] < MAP.wayW[q] ? p : q; if (MAP.wayW[m] < MAP.wayW[w] + 10 || !free(w, MAP.wayW[m] / 20)) continue; MAP.evened.push([w, MAP.wayW[w], MAP.wayW[m]]); MAP.wayW[w] = MAP.wayW[m]; MAP.wayL[w] = MAP.wayL[m]; } }
  MAP.segW = []; MAP.segA = []; MAP.grid = new Map(); const put = (G, k, v) => { const a = G.get(k); a ? a.push(v) : G.set(k, [v]); };
  for (let w = 0; w < MAP.wayLen.length; w++) { if (MAP.wayCls[w] === 11) continue;
    for (let a = MAP.start[w]; a < MAP.start[w + 1] - 1; a++) {
      const s = MAP.segW.length; MAP.segW.push(w); MAP.segA.push(a); const r = MAP.wayW[w] / 20 + 4, x0 = Math.min(MAP.X[a], MAP.X[a + 1]) - r, x1 = Math.max(MAP.X[a], MAP.X[a + 1]) + r, z0 = Math.min(MAP.Z[a], MAP.Z[a + 1]) - r, z1 = Math.max(MAP.Z[a], MAP.Z[a + 1]) + r;
      for (let i = Math.floor(x0 / 40); i <= x1 / 40; i++) for (let j = Math.floor(z0 / 40); j <= z1 / 40; j++) put(MAP.grid, i * 10007 + j, s);
    } }
  // шпилька у (965, -425) переваливает через гребень рельефа: ведём её полого
  { const w = [...MAP.wayLen.keys()].find(w => MAP.wayCls[w] === 5 && Math.hypot(X[MAP.start[w]] - 954, Z[MAP.start[w]] + 370.6) < 1.5 && MAP.wayLen[w] > 20); if (w !== undefined) { const I = []; for (let i = MAP.start[w]; i < MAP.start[w + 1]; i++) if (X[i] > 955.8 && X[i] < 975.5 && Z[i] < -418) I.push(i); const a = I[0], b = I[I.length - 1]; let L = 0, l = 0; for (let i = a; i < b; i++) L += Math.hypot(X[i + 1] - X[i], Z[i + 1] - Z[i]); const ya = Y[a], yb = Y[b]; for (let i = a; i <= b; i++) { Y[i] = lerp(ya, yb, l / L); F[i] |= 9; if (i < b) l += Math.hypot(X[i + 1] - X[i], Z[i + 1] - Z[i]); } } }
  // съезд и улица выше или ниже него в плане налезают друг на друга из-за ширины: раздвигаем их, чтобы между ними встала стенка, а не ступень посреди полосы
  { const st = w => (MAP.wayCls[w] < 7 || MAP.wayCls[w] === 9) && !(MAP.wayF[w] & 6), pin = new Set(), kx = i => Math.round(X[i] * 4) + ',' + Math.round(Z[i] * 4), all = new Map(), C = [], yOn = (a, t) => (F[a] | F[a + 1]) & 1 ? lerp(Y[a], Y[a + 1], t) : MAP.ground(lerp(X[a], X[a + 1], t), lerp(Z[a], Z[a + 1], t));
    const near = (px, pz, a) => { const bx = X[a + 1] - X[a], bz = Z[a + 1] - Z[a], t = clamp(((px - X[a]) * bx + (pz - Z[a]) * bz) / (bx * bx + bz * bz || 1), 0, 1), ex = px - X[a] - bx * t, ez = pz - Z[a] - bz * t; return [t, Math.hypot(ex, ez), ex, ez]; };
    for (let w = 0; w < MAP.wayLen.length; w++) if (MAP.wayF[w] & 6) for (let i = MAP.start[w]; i < MAP.start[w + 1]; i++) pin.add(kx(i));
    for (let w = 0; w < MAP.wayLen.length; w++) { if (!st(w)) continue; for (let a = MAP.start[w]; a < MAP.start[w + 1] - 1; a++) { const n = Math.ceil(Math.hypot(X[a + 1] - X[a], Z[a + 1] - Z[a]) / 2) || 1;
      for (let i = 0; i <= n; i++) { const t = i / n, x = lerp(X[a], X[a + 1], t), z = lerp(Z[a], Z[a + 1], t), y = yOn(a, t); for (const s of MAP.grid.get(Math.floor(x / 40) * 10007 + Math.floor(z / 40)) || []) { const b = MAP.segA[s], v = MAP.segW[s]; if (v === w || !st(v)) continue; const need = (MAP.wayW[w] + MAP.wayW[v]) / 20 + .3, [u, d] = near(x, z, b), h = yOn(b, u) - y; if (d < need && d > .3 && h > 1.1 && h < 5) C.push([a, t, b, need]); } } } }
    if (C.length) { const own = new Set(); for (const [a, , b] of C) own.add(a).add(a + 1).add(b).add(b + 1); const ks = new Set([...own].map(kx)); for (let i = 0; i < X.length; i++) { const k = kx(i); if (ks.has(k)) { const L = all.get(k); L ? L.push(i) : all.set(k, [i]); } } const nd = new Map(); for (const [k, L] of all) { const o = { L, x: X[L[0]], z: Z[L[0]], fix: pin.has(k) }; for (const i of L) nd.set(i, o); }
      const push = (i, x, z) => { const o = nd.get(i); if (o.fix) return; let dx = X[i] + x - o.x, dz = Z[i] + z - o.z; const l = Math.hypot(dx, dz), m = Math.min(1, 2.8 / (l || 1)); dx *= m; dz *= m; for (const j of o.L) { X[j] = o.x + dx; Z[j] = o.z + dz; } };
      for (let q = 0; q < 60; q++) for (const [a, t, b, need] of C) { const [u, d, ex, ez] = near(lerp(X[a], X[a + 1], t), lerp(Z[a], Z[a + 1], t), b); if (d >= need || d < .05) continue; const k = (need - d) / d * .25, x = ex * k, z = ez * k; push(a, x * (1 - t), z * (1 - t)); push(a + 1, x * t, z * t); push(b, -x * (1 - u), -z * (1 - u)); push(b + 1, -x * u, -z * u); } }
    MAP.apart = C.length; }
  // точка почти на земле (до полуметра) ложится на землю: иначе прямой отрезок режет бугорок и выходит ложная выемка. Концы мостов и тоннелей и переезды не трогаем
  { const fix = new Set(), key = i => Math.round(X[i] * 4) + ',' + Math.round(Z[i] * 4), W = MAP.wayLen.length; for (let w = 0; w < W; w++) if (MAP.wayF[w] & 6) for (let i = MAP.start[w]; i < MAP.start[w + 1]; i++) fix.add(key(i));
    // кочка: участок на своей высоте, который с обеих сторон кончается на земле и нигде не выше 1,3 м
    const hump = (w, i) => { let a = i, b = i; while (a > MAP.start[w] && F[a] & 1) a--; while (b < MAP.start[w + 1] - 1 && F[b] & 1) b++; if (F[a] & 1 || F[b] & 1) return false; for (let k = a + 1; k < b; k++) if (Math.abs(Y[k] - MAP.ground(X[k], Z[k])) > 1.3 || fix.has(key(k))) return false; return true; };
    for (let w = 0; w < W; w++) { if (MAP.wayF[w] & 6 || MAP.wayCls[w] > 9) continue; for (let i = MAP.start[w]; i < MAP.start[w + 1]; i++) { if (!(F[i] & 1) || F[i] & 8) continue; const g = MAP.ground(X[i], Z[i]); if (Math.abs(Y[i] - g) > (hump(w, i) ? 1.3 : .5) || fix.has(key(i)) || MAP.roadsAt(X[i], Z[i], 6).some(r => MAP.wayCls[r.w] >= 10 && Math.abs(r.y - g) < 2)) continue; Y[i] = g; F[i] &= ~1; } } }
  // улица пересекает резкий излом рельефа: полотно идёт ровно между своими точками, а не повторяет излом
  for (let w = 0; w < MAP.wayLen.length; w++) { const c = MAP.wayCls[w]; if (!(c < 7 || c === 9) || MAP.wayF[w] & 6) continue; for (let a = MAP.start[w]; a < MAP.start[w + 1] - 1; a++) { if ((F[a] | F[a + 1]) & 1) continue; const dx = X[a + 1] - X[a], dz = Z[a + 1] - Z[a], l = Math.hypot(dx, dz); if (l < 1) continue; const n = Math.ceil(l * 2), hw = MAP.wayW[w] / 40; let bad = false; for (const o of [0, -hw, hw]) { let p = null; for (let i = 0; i <= n && !bad; i++) { const t = i / n, g = MAP.ground(X[a] + dx * t - dz / l * o, Z[a] + dz * t + dx / l * o); if (p !== null && Math.abs(g - p - (Y[a + 1] - Y[a]) / n) > .13 * l / n) bad = true; p = g; } } if (bad) { F[a] |= 9; F[a + 1] |= 9; MAP.flat = (MAP.flat || 0) + 1; } } }
  // одна и та же точка у двух улиц должна быть на одной высоте: поднятый конец плавно сводим к улице, к которой он примыкает
  { const st = w => (MAP.wayCls[w] < 7 || MAP.wayCls[w] === 9) && !(MAP.wayF[w] & 6), K = new Map(), T = []; for (let w = 0; w < MAP.wayLen.length; w++) if (st(w)) for (let i = MAP.start[w]; i < MAP.start[w + 1]; i++) { const k = Math.round(X[i] * 4) + ',' + Math.round(Z[i] * 4), L = K.get(k); L ? L.push([i, w]) : K.set(k, [[i, w]]); }
    for (const L of K.values()) if (L.length > 1) { const ref = L.find(([i, w]) => i > MAP.start[w] && i < MAP.start[w + 1] - 1) || L.find(([i]) => !(F[i] & 1)) || L[0], y = Y[ref[0]]; for (const [i, w] of L) { const d = y - Y[i], e = Math.abs(d); if (i !== ref[0] && e > .04 && e < 2) T.push([i, w, d]); } }
    for (const [i, w, d] of T) { const R = Math.max(12, Math.abs(d) * 14); for (const s of [-1, 1]) { let l = 0; for (let j = i; j >= MAP.start[w] && j < MAP.start[w + 1] && l < R; j += s) { if (j !== i || s > 0) { Y[j] += d * (1 - l / R); F[j] |= 9; } const q = j + s; if (q < MAP.start[w] || q >= MAP.start[w + 1]) break; l += Math.hypot(X[q] - X[j], Z[q] - Z[j]); } } } MAP.joined = T.length; }
  // у (-235, -615) съезд из тоннеля и улица кончались в яме на 1,2 м ниже земли: поднимаем общий конец до земли
  for (let w = 0; w < MAP.wayLen.length; w++) if (MAP.wayCls[w] === 2 || MAP.wayCls[w] === 9) for (const [i, s] of [[MAP.start[w], 1], [MAP.start[w + 1] - 1, -1]]) { if (Math.hypot(X[i] + 235.2, Z[i] + 614.8) > 1) continue; const d = MAP.ground(X[i], Z[i]) - Y[i]; if (d < .3 || d > 2) continue; if (MAP.wayCls[w] === 2) for (let j = MAP.start[w]; j < MAP.start[w + 1]; j++) F[j] |= 9; let l = 0; for (let j = i; j >= MAP.start[w] && j < MAP.start[w + 1] && l < 28; j += s) { if (F[j] & 1) { Y[j] += d * (1 - l / 28); F[j] |= 8; } const q = j + s; if (q >= MAP.start[w] && q < MAP.start[w + 1]) l += Math.hypot(X[q] - X[j], Z[q] - Z[j]); } }
  // конец улицы на поперечном склоне: торец держит высоту своей оси, а не повторяет косогор
  MAP.caps = 0; for (let w = 0; w < MAP.wayLen.length; w++) { const c = MAP.wayCls[w]; if (!(c < 7 || c === 9) || MAP.wayF[w] & 6) continue; for (const [i, j] of [[MAP.start[w], MAP.start[w] + 1], [MAP.start[w + 1] - 1, MAP.start[w + 1] - 2]]) { if (F[i] & 1) continue; const dx = X[j] - X[i], dz = Z[j] - Z[i], l = Math.hypot(dx, dz); if (l < .5) continue; const h = MAP.wayW[w] / 20; let side = 0, mid = 0; for (const o of [-h, h]) side = Math.max(side, Math.abs(MAP.ground(X[i] - dz / l * o, Z[i] + dx / l * o) - Y[i])); for (let n = 1; n < 8; n++) mid = Math.max(mid, Math.abs(MAP.ground(X[i] + dx * n / 8, Z[i] + dz * n / 8) - Y[i] - (Y[j] - Y[i]) * n / 8)); if (side > .45 && mid < .4) { F[i] |= 9; MAP.caps++; } } }
  // съезд с земли в выемку начинается полого, а не уступом: не круче 13 %, пока не догонит свою высоту
  MAP.eased = 0; for (let w = 0; w < MAP.wayLen.length; w++) { const c = MAP.wayCls[w]; if (!(c < 7 || c === 9) || MAP.wayF[w] & 6) continue; const A = MAP.start[w], B = MAP.start[w + 1] - 1; for (const s of [1, -1]) for (let i = s > 0 ? A : B; i > A - 1 && i < B + 1; i += s) { const j = i + s; if (j <= A || j >= B || F[i] & 1 || !(F[j] & 1)) continue; const l0 = Math.hypot(X[j] - X[i], Z[j] - Z[i]), d0 = Y[j] - Y[i]; if (Math.abs(d0) < .15 || Math.abs(d0) / l0 < .15) continue; const S = Math.sign(d0), N = []; let l = 0, q = j, ok = false; for (; q > A && q < B && l < 25; q += s) { l += Math.hypot(X[q] - X[q - s], Z[q] - Z[q - s]); const v = Y[i] + S * .13 * l; if ((Y[q] - v) * S <= 0) { ok = true; break; } if (!(F[q] & 1)) break; N.push([q, v]); } if (ok) { for (const [e, v] of N) { Y[e] = v; F[e] |= 9; } MAP.eased++; } } }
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
/* Высота асфальта в точке: где улицы лежат внахлёст, у всех одна общая высота; к краю соседней улицы она плавно сходит на нет. Этим же пользуются колёса, поэтому машина едет ровно по нарисованному */
const LV = new Float64Array(3 * 64), REACH = 4, FULL = 1, NONE = 2.2;
MAP.level = (x, z, y) => {
  const L = MAP.grid.get(Math.floor(x / 40) * 10007 + Math.floor(z / 40)); if (!L) return y; const X = MAP.X, Z = MAP.Z, Y = MAP.Y, sA = MAP.segA, sW = MAP.segW, W = MAP.wayW, F = MAP.ptF; let n = 0, g = NaN, b = -1, m = 1e9;
  for (let e = 0; e < L.length && n < 64; e++) { const s = L[e], a = sA[s], ax = X[a], az = Z[a], bx = X[a + 1] - ax, bz = Z[a + 1] - az, h = W[sW[s]] / 20 + REACH; let t = ((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz || 1); t = t < 0 ? 0 : t > 1 ? 1 : t; const ex = x - ax - bx * t, ez = z - az - bz * t, d2 = ex * ex + ez * ez; if (d2 >= h * h || MAP.wayF[sW[s]] & 4) continue;
    const d = Math.sqrt(d2), v = (F[a] | F[a + 1]) & 1 ? MAP.Y[a] + (MAP.Y[a + 1] - MAP.Y[a]) * t : (g === g ? g : g = MAP.ground(x, z), t > 0 && t < 1 ? g : (t = Y[a + t], t + clamp(g - t, -.8, .8))), k = Math.abs(v - y) + 1.2 * d / (h - REACH); LV[n * 3] = v; LV[n * 3 + 1] = d; LV[n * 3 + 2] = h; if (k < m) { m = k; b = n; } n++; }
  if (b < 0) return y; const yb = LV[b * 3]; if (Math.abs(yb - y) > 2) return y; if (n < 2) return yb;
  // чем ближе улицы по высоте, тем полнее они сходятся: до FULL метров вровень, от NONE не влияют совсем; ничего не перескакивает
  let S = 0, T = 0, hi = yb, low = 0; for (let e = 0; e < n; e++) { const v = LV[e * 3], q = Math.abs(v - yb); if (q >= NONE) continue; let f = q <= FULL ? 1 : (NONE - q) / (NONE - FULL); f *= f * (3 - 2 * f); const u = 1 - LV[e * 3 + 1] / LV[e * 3 + 2], k = u * u * f + (e === b ? 1e-6 : 0); LV[e * 3 + 1] = f * Math.min(1, u * LV[e * 3 + 2] / REACH); S += v * k; T += k; if (v > hi) hi = v; }
  let r = S / T; if (hi - yb < .01 && yb - r < .01) return r; if (g !== g) g = MAP.ground(x, z);
  if (r < g) { for (let e = 0; e < n; e++) { const v = LV[e * 3]; if (v > g - .45 && Math.abs(v - yb) < NONE) low = Math.max(low, LV[e * 3 + 1] * Math.min(1, (v - g + .45) / .4) * Math.max(0, Math.min(1, (v - r) / .12))); } r += (g + .02 - r) * low * low * (3 - 2 * low); }   // рядом с улицей на земле полотно не опускаем под землю
  return r;
};
/* То же для колёс: за краем дороги, которая выше или ниже земли, высота меняется плавно на обочине, а не обрывом */
MAP.wheels = (x, z, y) => {
  const ok = r => MAP.wayCls[r.w] < 10 && MAP.wayCls[r.w] !== 7 && !(MAP.wayF[r.w] & 6), street = r => MAP.wayCls[r.w] < 7 || MAP.wayCls[r.w] === 9;
  // на улице колёса едут ровно по нарисованному асфальту; дорожки и рельсы рядом её не перебивают
  let b = null, m = 1e9; for (const r of MAP.roadsAt(x, z, 2)) { const e = Math.abs(r.y - y), k = e + 1.2 * r.d / r.half + 2.5 * Math.max(0, r.d - r.half); if (street(r) && e < 2.5 && k < m) { m = k; b = r; } }
  if (b) { if (!(MAP.wayF[b.w] & 4)) { const h = MAP.level(x, z, b.y); b.y = Math.abs(h - b.y) < 2 ? h : b.y; } return b; }
  const q = MAP.surface(x, z, y);
  if (q.w >= 0) {   // соседние улицы на разной высоте: вес зависит от высоты самих колёс, поэтому выбор не перескакивает
    if (!ok(q)) {   // край дорожки намного выше или ниже колёс: остаёмся на земле или на своей улице
      if (MAP.wayCls[q.w] === 7 && Math.abs(q.y - y) > .5) { let h = MAP.ground(x, z); for (const r of MAP.roadsAt(x, z, 2)) if (ok(r) && Math.abs(r.y - y) < Math.abs(h - y)) h = r.y; if (Math.abs(h - y) < Math.abs(q.y - y)) q.y = h; }
      return q; }
    q.y = MAP.level(x, z, y); return q; }
  const g = q.y; let k = 0, h = g;
  for (const r of MAP.roadsAt(x, z, 9)) { const e = Math.abs(r.y - g); if (!ok(r) || e < .12 || e > 4.5 || Math.abs(r.y - y) > 4.5) continue; const u = 1 - (r.d - r.half - 2) / clamp(e * 2.5, 1.5, 7); if (u > k) { k = u; h = r.y; } }
  if (k > 0) { k = Math.min(1, k); q.y = lerp(g, h, k * k * (3 - 2 * k)); } return q;
};
MAP.buildingAt = (x, z) => { const L = MAP.bGrid.get(Math.floor(x / 40) * 10007 + Math.floor(z / 40)); if (L) for (const b of L) if (inPoly(x, z, MAP.bPoly(b))) return b; return -1; };
const inPoly = (x, z, P) => { let r = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) r = !r; return r; };
MAP.inside = (x, z) => inPoly(x, z, MAP.ring);
