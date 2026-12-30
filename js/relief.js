/* Рельеф: места, где земля в данных расходится с настоящей. Правится до расчёта дорог, поэтому улицы, рельсы и дома сами встают на новую высоту.
   Rout Bréck: трамвайная остановка и верхняя станция фуникулёра на одном уровне, до Красного моста ровный подъём */
'use strict';
MAP.relief = function () {
  const X = MAP.X, Z = MAP.Z, Y = MAP.Y, F = MAP.ptF, H = MAP.H, st = MAP.step;
  const prof = [[300, -6.1], [320, -5.6], [440, .2], [532, .2], [547, .6], [632, 4.7]], P = x => { let i = 1; while (i < prof.length - 1 && prof[i][0] < x) i++; return lerp(prof[i - 1][1], prof[i][1], clamp((x - prof[i - 1][0]) / (prof[i][0] - prof[i - 1][0]), 0, 1)); };
  /* линии: точки [x, z, высота], полуширина */
  const on = (L, k = 0) => L.map(([x, z]) => [x, z, P(x) + k * clamp((x - 545) / 63, 0, 1)]);
  const main = [
    [on([[300, -745], [322, -751], [340, -757], [362, -767], [382, -776], [401, -784], [412, -788], [428, -792], [441, -795], [461, -800], [483, -804], [505, -809], [523, -813], [547, -819], [571, -824], [600, -831], [625, -836]]), 2.4],
    [on([[300, -742], [320, -747], [341, -754], [363, -764], [386, -774], [411, -779], [430, -784], [448, -787], [470, -792], [502, -800], [535, -807], [553, -813], [573, -820], [597, -827], [624, -833]]), 2.4],
    [on([[300, -738], [326, -746], [366, -757], [386, -763], [440, -776], [515, -793], [527, -795], [577, -807], [608, -814]], 1), 5.5],
    [on([[302, -730], [371, -744], [420, -757]]), 6.5]
  ], keep = [[[[434, -761, .1], [452, -764, 1], [559, -780, 8]], 8]];
  const near = (L, x, z) => { let d = 1e9, y = 0; for (let i = 0; i < L.length - 1; i++) { const a = L[i], b = L[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1), e = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); if (e < d) { d = e; y = lerp(a[2], b[2], t); } } return [d, y]; };
  /* площадка станции фуникулёра */
  const pad = (x, z) => [Math.hypot(Math.max(403 - x, 0, x - 456), Math.max(-832.4 - z, 0, z + 797)), .2];
  const M = st * .75, i0 = Math.floor((240 - MAP.x0) / st), i1 = Math.ceil((680 - MAP.x0) / st), j0 = Math.floor((-900 - MAP.z0) / st), j1 = Math.ceil((-690 - MAP.z0) / st);
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const x = MAP.x0 + i * st, z = MAP.z0 + j * st, k = j * MAP.nx + i, h = H[k], q = [...main, ...keep].map(([L, w]) => { const [d, y] = near(L, x, z); return [d - w - M, y]; }); { const [d, y] = pad(x, z); q.push([d - M * .6, y]); }
    const inn = q.filter(e => e[0] <= 0); if (inn.length) { let s = 0, w = 0; for (const [d, y] of inn) { const g = .3 - d; s += y * g; w += g; } H[k] = s / w; continue; }
    /* откосы: насыпь и выемка не круче 1 к 2 */
    let lo = -1e9, hi = 1e9; for (const [d, y] of q) { lo = Math.max(lo, y - d * .5); hi = Math.min(hi, y + d * .5); } if (lo > hi) { let s = 0, w = 0; for (const [d, y] of q) { const g = 1 / (d * d + .5); s += y * g; w += g; } H[k] = s / w; } else H[k] = clamp(h, lo, hi);
  }
  /* рельсы, улицы и подъезд к станции теперь лежат на земле, своя высота точкам не нужна */
  for (const r of MAP.routes) for (let i = 0; i < r.n; i++) { const x = r.x[i], z = r.z[i]; if (x < 304 || x > 632 || z < -870 || z > -735) continue; if (main.some(([L]) => near(L, x, z)[0] < 3)) r.y[i] = MAP.ground(x, z); }
  for (let w = 0, s = 0; w < MAP.wayLen.length; s += MAP.wayLen[w++]) { const c = MAP.wayCls[w]; if (MAP.wayF[w] & 6 || c > 6 && c !== 10) continue; for (let i = s; i < s + MAP.wayLen[w]; i++) { const x = X[i], z = Z[i]; if (x < 304 || x > 612 || z < -870 || z > -735 || !(F[i] & 1)) continue; if (c === 6 || main.some(([L]) => near(L, x, z)[0] < 3)) { F[i] &= ~9; Y[i] = MAP.ground(x, z); } } }
  if (window.GLACIS) GLACIS.track();   // в режиме ярмарки трамвай у Glacis идёт по одному пути
};
