/* Автобусы и поезда. Ось +z — вперёд, ноль — передняя ось на земле, −x — правый борт (двери) */
'use strict';
const BUS = {}, PX = 128, KX = PX / 80, HB = 3.12, WB = 2.55;
/* Марки вымышлены: Mercator, Norvo, Ivaro */
BUS.types = {
  mercE: { door: ['in', 'in', 'in'], name: 'Mercator eUrban', note: 'электробус, 12 м', brand: 'mercator', L: 12.1, fo: 2.8, wb: 5.9, roof: 'eco', led: '#eef4ff', col: 'multi', face: 'dark' },
  mercEG: { door: ['in', 'in', 'in'], name: 'Mercator eUrban G', note: 'электрогармошка, 18 м', brand: 'mercator', L: 9.9, fo: 2.8, wb: 5.9, tail: { L: 7.6, ax: 4.3 }, roof: 'eco', led: '#eef4ff', col: 'multi', face: 'dark' },
  mercHG: { door: ['in', 'in', 'in'], name: 'Mercator Urban G Hybrid', note: 'гибридная гармошка, 18 м', brand: 'mercator', L: 9.9, fo: 2.75, wb: 5.9, tail: { L: 7.6, ax: 4.3 }, roof: 'hyb', led: '#ffae2b', col: 'multi', face: 'old' },
  norvoH: { door: ['in', 'in', 'in'], name: 'Norvo 79 Hybrid', note: 'гибрид, 12 м', brand: 'norvo', L: 12.1, fo: 2.7, wb: 5.95, roof: 'norvo', led: '#ffae2b', col: 'multi', face: 'norvo' },
  norvoE: { door: ['in', 'out', 'out'], name: 'Norvo 79 Electric', note: 'электробус, 12 м', brand: 'norvo', L: 12.1, fo: 2.7, wb: 5.95, roof: 'norvo', led: '#ffae2b', col: 'white', face: 'norvo' },
  ivaro: { door: ['arc', 'arc'], name: 'Ivaro Crossline', note: 'региональный, 12 м', brand: 'ivaro', L: 12.1, fo: 2.7, wb: 6.2, roof: 'flat', led: '#f3f6f8', col: 'region', face: 'ivaro' },
  veldo: { door: ['in', 'in', 'in'], name: 'Veldo Citta 12', note: 'дизель, 12 м', brand: 'veldo', L: 12.0, fo: 2.7, wb: 5.9, roof: 'veldo', led: '#ffae2b', col: 'multi', face: 'veldo', parkOnly: true },
  ivaroY: { door: ['arc', 'arc'], name: 'Ivaro Crossline Y', note: 'региональный, 12 м', brand: 'ivaro', L: 12.1, fo: 2.7, wb: 6.2, roof: 'flat', led: '#ffae2b', col: 'region', paint: '#f0bd1c', face: 'ivaro' }
};
/* нижний край лобового стекла */
const GB = { ivaro: 1.12, old: 1.2, veldo: 1.14, sitera: 1.15 };
const STR = [['#f07d1a', 1.2], ['#f6b21b', .9], ['#ffffff', .35], ['#2f9e46', .3], ['#ffffff', .5], ['#e3458f', .6], ['#8fd0ee', .25], ['#ffffff', .35], ['#2456a8', .8], ['#ffffff', .25], ['#d92231', .55], ['#f6d21b', .3], ['#ffffff', .6], ['#7ab92e', .45], ['#ffffff', .2], ['#6b3f94', .35], ['#ffffff', .55], ['#e3458f', .3], ['#f07d1a', .45], ['#ffffff', .4], ['#2f7fc8', .7], ['#ffffff', .3], ['#c9202f', .7]];
function stripes(g, x0, x1, y, h, seed = 0, k = 1) { let x = x0, i = seed; while (x < x1) { const [c, w] = STR[i++ % STR.length], W = Math.min(w * PX * k, x1 - x); g.fillStyle = c; g.fillRect(x, y, W + 1, h); x += W; } }
const svg = (g, x, y, r, c, L) => { g.save(); g.translate(x, y); g.scale(r / 118, r / 118); g.translate(-128, -128); g.fillStyle = g.strokeStyle = c; g.lineJoin = g.lineCap = 'round'; for (const [d, w] of L) { const p = new Path2D(d); w ? (g.lineWidth = w, g.stroke(p)) : g.fill(p); } g.restore(); };
const emblem = {
  veldo(g, x, y, r, c = '#e4e9ec') { svg(g, x, y, r, c, [['M22 58H86L126 158L108 206H84ZM178 58H238L170 206H122Z', 0]]); },
  mercator(g, x, y, r, c = '#e4e9ec') { svg(g, x, y, r, c, [['M135.8 123.5L128.9 103L210.4 71.4L218.3 84.9L150.1 139.7ZM120.2 123.5L105.9 139.7L37.7 84.9L45.6 71.4L127.1 103ZM128 137L149.2 141.2L135.8 227.7L120.2 227.7L106.8 141.2Z', 0], ['M53.7 48.3A109 109 0 0 1 202.3 48.3M96.1 232.2A109 109 0 0 1 21.8 103.5M234.2 103.5A109 109 0 0 1 159.9 232.2', 15]]); },
  norvo(g, x, y, r, c = '#e4e9ec') { svg(g, x, y, r, c, [['M93.5 42.7A92 92 0 0 1 212 90.6M212 165.4A92 92 0 0 1 44 165.4M74 80L28 34M28 68V34H62', 17], ['M53 143L53 113L73 143L73 113M90 113L97 113Q103.5 113 103.5 120.5L103.5 135.5Q103.5 143 97 143L90 143Q83.5 143 83.5 135.5L83.5 120.5Q83.5 113 90 113ZM114 143L114 113L127.5 113Q134 113 134 121.5Q134 130 127.5 130L114 130M125 130L134 143M144.5 113L154.5 143L164.5 113M181.5 113L188.5 113Q195 113 195 120.5L195 135.5Q195 143 188.5 143L181.5 143Q175 143 175 135.5L175 120.5Q175 113 181.5 113Z', 9]]); },
  ivaro(g, x, y, r, c = '#e4e9ec') { svg(g, x, y, r * 2.6, c, [['M18 156L27 100M47 100L57 156L85 100M84 156L112 100L122 156M140 156L149 100L177 100L180.3 104L177.4 122L172.8 126L144.8 126M158.8 126L174 156M205 100L230 100L235 106L228 150L221 156L196 156L191 150L198 106Z', 12]]); }
};
/* где за боковым стеклом стоит табло: середина, ближайшая к at, целиком внутри одного окна; hw — полуширина, max — передний край */
const paneZ = (z0, z1, at, hw, max = 99) => { let b = null; for (let z = z0 + .12; z < z1 - .3; z += 1.42) { const lo = z + .11 + hw, hi = Math.min(z + 1.31, max) - hw; if (hi < lo) continue; const c = clamp(at, lo, hi); if (b === null || Math.abs(c - at) < Math.abs(b - at)) b = c; } return b ?? at; };
const boardR = (z0, z1) => paneZ(z0, z1, 0, .52, .56), boardL = (z0, z1) => paneZ(z0, z1, 0, .26);
/* прозрачное окошко с рамкой под табло */
const slot = (g, x, y, w, h) => { rrect(g, x - 5, y - 5, w + 10, h + 10, 7, '#0c0f11'); hole(g, () => { g.beginPath(); g.roundRect(x, y, w, h, 4); }); rrect(g, x, y, w, h, 4, 'rgba(24,34,40,.1)'); };
const rrect = (g, x, y, w, h, r, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
/* Борт: z растёт вправо; right — сторона с дверями. z0..z1 — границы секции */
const hole = (g, f) => { g.save(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; f(); g.fill(); g.restore(); };
function sideTex(t, z0, z1, axles, doors, right, sect) {
  const W = Math.round((z1 - z0) * PX), H = Math.round(HB * PX);
  return canvasTex(W, H, g => {
    const X = z => right ? (z - z0) * PX : (z1 - z) * PX, Y = y => H - y * PX, white = t.col !== 'multi', body = t.paint || (t.col === 'region' ? '#e9f0f2' : '#f7f7f4');
    g.fillStyle = body; g.fillRect(0, 0, W, H);
    if (!white) { stripes(g, 0, W, Y(1.18), Y(.3) - Y(1.18), right ? 3 : 9); stripes(g, 0, W, 0, Y(2.72), right ? 6 : 1, .9); if (!sect) { g.fillStyle = '#f07d1a'; const a = X(z1 - (right ? .55 : 0)), e = X(z1); g.fillStyle = right ? '#f07d1a' : '#2f7fc8'; g.fillRect(right ? W - .55 * PX : 0, 0, .55 * PX, H); } if (sect !== 'front') { g.fillStyle = '#c4d62e'; g.fillRect(right ? 0 : W - .7 * PX, 0, .7 * PX, H); } }
    else if (t.col === 'white') { g.fillStyle = '#23272b'; g.fillRect(0, 0, W, Y(2.7)); g.fillStyle = '#f2b51d'; g.fillRect(X(right ? z0 + 1 : z0 + 3.2), Y(1.05), 2.2 * PX, 10 * KX); g.fillStyle = '#2b2f33'; g.font = `700 ${.3 * PX}px Arial`; g.textAlign = 'center'; g.fillText('100% electric', W * .5, Y(.62)); }
    else RGTR.side(g, t, X, Y, W, H, z0, z1, right);
    g.fillStyle = t.col === 'region' ? '#3c434a' : '#d9dcdd'; g.fillRect(0, Y(.36), W, H);
    g.fillStyle = '#1b2126'; g.fillRect(0, Y(2.66), W, Y(1.16) - Y(2.66));   // остекление
    for (let z = z0 + .12, k = 0; z < z1 - .3; z += 1.42, k++) { const a = X(z + (right ? .05 : 1.37)), q = g.createLinearGradient(0, Y(2.6), 0, Y(1.2)); q.addColorStop(0, 'rgba(88,112,126,.72)'); q.addColorStop(.5, 'rgba(48,66,76,.6)'); q.addColorStop(1, 'rgba(26,36,42,.66)'); hole(g, () => { g.beginPath(); g.roundRect(a, Y(2.58), 1.32 * PX, 1.34 * PX, 9); }); rrect(g, a, Y(2.58), 1.32 * PX, 1.34 * PX, 9, q); g.fillStyle = 'rgba(255,255,255,.07)'; g.beginPath(); g.moveTo(a + .3 * PX, Y(2.58)); g.lineTo(a + .62 * PX, Y(2.58)); g.lineTo(a + .3 * PX, Y(1.24)); g.lineTo(a, Y(1.24)); g.lineTo(a, Y(1.7)); g.fill();
      if (k % 2) { g.strokeStyle = '#0d1114'; g.lineWidth = 5; g.beginPath(); g.roundRect(a + 8, Y(2.54), 1.32 * PX - 16, .3 * PX, 7); g.stroke(); g.fillStyle = 'rgba(190,205,212,.55)'; g.fillRect(a + 8, Y(2.225), 1.32 * PX - 16, 2); rrect(g, a + .62 * PX, Y(2.29), .09 * PX, .035 * PX, 2, '#aeb8bd'); } }
    if (sect !== 'tail') { const hw = right ? .485 : .215, c = right ? boardR(z0, z1) : boardL(z0, z1); slot(g, Math.min(X(c - hw), X(c + hw)), Y(2.522), hw * 2 * PX, .23 * PX); }
    // нижние панели: стыки, лючки, решётка у двигателя, пыль у порога
    const busy = (a, b) => axles.some(q => a < q + .68 && b > q - .68) || right && doors.some(q => a < q + .7 && b > q - .7), box = (a, b, y0, y1) => [Math.min(X(a), X(b)), Y(y1), (b - a) * PX, (y1 - y0) * PX];
    g.lineWidth = 1.6; for (let z = z0 + .55, k = 0; z < z1 - .9; z += 1.05, k++) { if (busy(z, z + .8)) continue; const q = box(z, z + .8, .42, .84); g.strokeStyle = 'rgba(0,0,0,.38)'; g.beginPath(); g.roundRect(...q, 5); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.moveTo(q[0] + 5, q[1] + q[3] + 2); g.lineTo(q[0] + q[2] - 5, q[1] + q[3] + 2); g.stroke(); g.fillStyle = 'rgba(20,22,24,.7)'; for (const e of [.12, .88]) { g.beginPath(); g.arc(q[0] + q[2] * e, q[1] + 9, 3.4, 0, 7); g.fill(); } }
    if (sect !== 'front' && !busy(z0 + .22, z0 + .95)) { const q = box(z0 + .22, z0 + .95, .5, 1.04); rrect(g, ...q, 6, '#2c3236'); for (let k = 0; k < 9; k++) { g.fillStyle = '#737c81'; g.fillRect(q[0] + 6, q[1] + 7 + k * (q[3] - 10) / 9, q[2] - 12, 2.6); } }
    if (!right && sect !== 'tail') { g.fillStyle = '#1b2126'; g.beginPath(); g.moveTo(X(z1), Y(1.17)); g.lineTo(X(z1), Y(.98)); g.lineTo(X(z1 - 1.35), Y(.98)); g.lineTo(X(z1 - 1.95), Y(1.17)); g.fill(); g.strokeStyle = '#59636a'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(X(z1 - 1.05), Y(2.5)); g.lineTo(X(z1 - 1.05), Y(1.26)); g.stroke(); }
    if (right && doors[1] !== undefined) { const x = X(doors[1] + .95) - .1 * PX, y = Y(1.08); rrect(g, x, y, .2 * PX, .2 * PX, 4, '#1f5fb0'); g.strokeStyle = g.fillStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(x + .1 * PX, y + .13 * PX, .042 * PX, 0, 5); g.stroke(); g.beginPath(); g.arc(x + .085 * PX, y + .035 * PX, 2.6, 0, 7); g.fill(); g.beginPath(); g.moveTo(x + .085 * PX, y + .05 * PX); g.lineTo(x + .09 * PX, y + .11 * PX); g.lineTo(x + .14 * PX, y + .115 * PX); g.lineTo(x + .16 * PX, y + .165 * PX); g.stroke(); }
    { const q = g.createLinearGradient(0, Y(.62), 0, Y(.36)); q.addColorStop(0, 'rgba(70,62,52,0)'); q.addColorStop(1, 'rgba(70,62,52,.3)'); g.fillStyle = q; g.fillRect(0, Y(.62), W, .26 * PX); }
    for (const z of axles) { g.fillStyle = '#1b1e20'; g.beginPath(); g.arc(X(z), Y(.48), .64 * PX, 0, 7); g.fill(); hole(g, () => { g.beginPath(); g.arc(X(z), Y(.48), .58 * PX, 0, 7); }); hole(g, () => { g.beginPath(); g.rect(X(z) - .58 * PX, Y(.48), 1.16 * PX, H); }); }
    if (right) for (const z of doors) { const x = X(z) - .62 * PX; rrect(g, x - 5, Y(2.62), 1.24 * PX + 10, (2.62 - .3) * PX, 4, '#14181b'); hole(g, () => { g.beginPath(); g.rect(x, Y(2.56), 1.24 * PX, (2.56 - .36) * PX); }); }
    if (t.brand === 'mercator' && t.roof === 'eco') { g.fillStyle = 'rgba(255,255,255,.92)'; g.font = `700 ${.2 * PX}px Arial`; g.textAlign = 'left'; }
    g.fillStyle = 'rgba(0,0,0,.25)'; for (let z = z0 + 1.5; z < z1 - .4; z += 1.5) g.fillRect(X(z), Y(1.12), 1.5, .78 * PX);
    if (t.col === 'region') RGTR.late();
  });
}
function frontTex(t) {
  const Z = t.face === 'manto' ? 1 : 2; return canvasTex(512 * Z, Math.round(512 * HB / WB) * Z, (g, W, H) => {
    g.scale(Z, Z); W /= Z; H /= Z; const s = W / WB, Y = y => H - y * s, m = t.col === 'multi', reg = t.col === 'region'; g.fillStyle = t.paint || (reg && t.face === 'old' ? '#3c434a' : '#f7f7f4'); g.fillRect(0, 0, W, H);
    if (m) { stripes(g, 0, W, 0, Y(2.8), 4, 1.6); }
    const dark = '#14181b', gb = GB[t.face] || 1.05, XF = x => W / 2 + x * s;
    rrect(g, W * .035, Y(2.88), W * .93, (2.88 - (t.face === 'dark' && !reg ? .78 : t.face === 'norvo' ? .92 : gb)) * s, 26, dark);
    const q = g.createLinearGradient(0, Y(2.4), W, Y(1.1)); q.addColorStop(0, 'rgba(110,135,148,.6)'); q.addColorStop(.45, 'rgba(40,56,64,.45)'); q.addColorStop(1, 'rgba(84,106,118,.55)'); hole(g, () => { g.beginPath(); g.roundRect(W * .06, Y(2.42), W * .88, (2.42 - gb - .1) * s, 20); }); rrect(g, W * .06, Y(2.42), W * .88, (2.42 - gb - .1) * s, 20, q);
    slot(g, XF(-.875), Y(2.768), 1.75 * s, .286 * s);   // табло стоит в кабине за этим окошком
    const low = m ? .62 : .9; if (m) { g.fillStyle = '#f07d1a'; g.beginPath(); g.moveTo(0, 0); g.lineTo(W * .05, 0); g.lineTo(W * .05, Y(1.0)); g.lineTo(W * .2, Y(.72)); g.lineTo(W * .2, H); g.lineTo(0, H); g.fill(); g.fillStyle = '#2f7fc8'; g.beginPath(); g.moveTo(W, 0); g.lineTo(W * .95, 0); g.lineTo(W * .95, Y(1.0)); g.lineTo(W * .8, Y(.72)); g.lineTo(W * .8, H); g.lineTo(W, H); g.fill(); [['#f6b21b', .2, .1], ['#ffffff', .3, .06], ['#2f9e46', .36, .03], ['#ffffff', .39, .24], ['#e3458f', .63, .035], ['#ffffff', .665, .035], ['#d92231', .7, .07], ['#ffffff', .77, .03]].forEach(([c, x, w]) => { g.fillStyle = c; g.fillRect(W * x, Y(.74), W * w + 1, H); }); }
    if (reg) RGTR.front(g, t, XF, Y, W, H, s, gb);
    if (t.face === 'norvo') { g.fillStyle = dark; g.beginPath(); g.moveTo(XF(-1.16), Y(1.1)); g.lineTo(XF(1.16), Y(1.1)); g.lineTo(XF(.8), Y(.82)); g.lineTo(XF(.52), Y(.7)); g.lineTo(XF(-.52), Y(.7)); g.lineTo(XF(-.8), Y(.82)); g.fill(); g.strokeStyle = '#4c565c'; g.lineWidth = 2; for (const y of [.99, .93, .87, .81]) { g.beginPath(); g.moveTo(XF(-.7), Y(y + .02)); g.lineTo(XF(0), Y(y - .02)); g.lineTo(XF(.7), Y(y + .02)); g.stroke(); } if (m) { rrect(g, XF(-.5), Y(.68), s, .13 * s, 4, '#fff'); g.fillStyle = '#23282c'; g.font = '700 24px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('multiplicity', W / 2, Y(.612)); } }
    // стыки бампера, буксирная заглушка, низ стекла с чёрной каймой
    g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(XF(-1.27), Y(.56)); g.lineTo(XF(-.62), Y(.56)); g.moveTo(XF(.62), Y(.56)); g.lineTo(XF(1.27), Y(.56)); g.stroke(); g.beginPath(); g.arc(XF(.6), Y(.46), 9, 0, 7); g.stroke();
    // фары по марке: издали — рисунок, вблизи поверх встают объёмные (HEAD)
    const hd = BD.HEAD[t.face]; if (hd) for (const d of [-1, 1]) { g.fillStyle = '#1b2023'; g.beginPath(); hd.p.forEach(([x, y], k) => k ? g.lineTo(XF(d * x), Y(y)) : g.moveTo(XF(d * x), Y(y))); g.fill(); g.fillStyle = '#f8fcff'; for (const [x, y, r] of hd.l) { g.beginPath(); g.arc(XF(d * x), Y(y), r * s, 0, 7); g.fill(); } }
    if (t.face === 'veldo') { g.fillStyle = '#5b6469'; g.font = '700 34px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('multiplicity', W / 2, Y(1.0)); }
    else if (t.face === 'dark' || !hd) { g.strokeStyle = '#8b969c'; g.lineWidth = 5; for (const y of [.98, .9]) { g.beginPath(); g.moveTo(W * .24, Y(y)); g.lineTo(W * .76, Y(y)); g.stroke(); } }
    else if (t.face === 'old') { g.strokeStyle = 'rgba(0,0,0,.28)'; g.lineWidth = 2; g.beginPath(); g.moveTo(XF(-1.1), Y(1.12)); g.quadraticCurveTo(XF(0), Y(.94), XF(1.1), Y(1.12)); g.stroke(); }
    emblem[t.brand](g, W / 2, t.brand === 'ivaro' ? Y(.92) : t.brand === 'sitera' ? Y(.79) : t.face === 'veldo' ? Y(.8) : t.face === 'dark' ? Y(reg ? .87 : .93) : Y(1.0), t.brand === 'ivaro' ? 30 : t.brand === 'veldo' ? 20 : t.brand === 'norvo' ? 36 : reg ? 30 : 36, reg ? '#2b3136' : t.brand === 'veldo' ? '#23292d' : t.face === 'old' ? '#59646a' : '#eef2f4');
    rrect(g, W * .4, Y(.52), W * .2, 30, 4, '#f3c62c'); g.fillStyle = '#1a1a1a'; g.font = '700 24px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('LX 3D', W / 2, Y(.52) + 16); g.fillStyle = '#2a2f33'; g.fillRect(0, Y(.33), W, H);
  });
}
function rearTex(t) {
  return canvasTex(1024, Math.round(512 * HB / WB) * 2, (g, W, H) => {
    g.scale(2, 2); W /= 2; H /= 2; const s = W / WB, Y = y => H - y * s, X = x => W / 2 + x * s, m = t.col === 'multi', face = t.face; g.fillStyle = t.paint || (m ? '#c4d62e' : t.col === 'region' ? '#e9f0f2' : '#f7f7f4'); g.fillRect(0, 0, W, H);
    if (m) { stripes(g, W * .16, W * .84, Y(1.32), Y(.42) - Y(1.32), 5, 1.4); g.fillStyle = '#e3458f'; g.fillRect(0, Y(.62), W * .1, H); g.fillStyle = '#2f7fc8'; g.fillRect(W * .9, Y(.62), W * .1, H); }
    if (t.col === 'white') { g.fillStyle = '#23272b'; g.fillRect(0, 0, W, Y(1.62)); g.fillStyle = '#f2b51d'; g.fillRect(0, Y(1.62), W, 12); g.fillStyle = '#2b2f33'; g.font = '700 36px Arial'; g.textAlign = 'center'; g.fillText('100% electric', W / 2, Y(.79)); }
    if (t.col === 'region') RGTR.rear(g, t, X, Y, W, H, s);
    const grille = (x, y, w, h, n) => { rrect(g, X(x), Y(y), w * s, h * s, 8, '#3a4145'); g.fillStyle = '#6a7378'; for (let k = 1; k < n; k++) g.fillRect(X(x) + 6, Y(y) + h * s * k / n, w * s - 12, 3); };
    g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 1.6; g.beginPath(); g.roundRect(X(-.94), Y(1.56), 1.88 * s, .8 * s, 14); g.stroke(); g.beginPath(); g.moveTo(0, Y(.6)); g.lineTo(W, Y(.6)); g.stroke();
    // окантовка под стекло
    if (face === 'ivaro') { rrect(g, X(-1.1), Y(3.0), 2.2 * s, 1.32 * s, 60, '#12171a'); g.strokeStyle = 'rgba(0,0,0,.22)'; g.lineWidth = 3; g.beginPath(); g.roundRect(X(-.86), Y(1.5), 1.72 * s, .84 * s, 18); g.stroke(); grille(.3, 1.4, .46, .5, 7);
      // высокие изогнутые фонари
      for (const d of [-1, 1]) { g.lineCap = 'round'; for (const [c, w, o] of [['#1c1f21', 44, 0], ['#b3131d', 28, 0], ['#f2494f', 8, .02], ['#ef8a1c', 9, -.045]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(X(d * (1.17 + o)), Y(1.72)); g.quadraticCurveTo(X(d * (1.15 + o)), Y(1.12), X(d * (.93 + o)), Y(.8)); g.stroke(); } } emblem.ivaro(g, X(-.34), Y(1.26), 20, t.paint ? '#3b3f42' : '#7a858b'); }
    else if (face === 'norvo') { rrect(g, X(-1.18), Y(2.92), 2.36 * s, 1.32 * s, 36, '#12171a'); for (const d of [-1, 1]) { rrect(g, X(d * 1.13) - 24, Y(1.56), 48, .74 * s, 12, '#1b1f22'); for (let k = 0; k < 4; k++) { g.fillStyle = ['#d3202b', '#d3202b', '#ef8a1c', '#e9edf0'][k]; g.beginPath(); g.arc(X(d * 1.13), Y(1.44 - k * .17), 14, 0, 7); g.fill(); } } grille(-.75, 1.3, .7, .34, 5); emblem.norvo(g, X(.62), Y(1.42), 30, m ? '#56600f' : '#5d676d'); }
    else { rrect(g, X(-1.2), Y(2.94), 2.4 * s, (face === 'old' ? 1.3 : 1.42) * s, 44, '#12171a'); for (const d of [-1, 1]) { rrect(g, X(d * 1.12) - 32, Y(1.42), 64, .56 * s, 16, '#7d0f16'); rrect(g, X(d * 1.12) - 26, Y(1.38), 52, .2 * s, 10, '#e02531'); rrect(g, X(d * 1.12) - 26, Y(1.15), 52, .1 * s, 8, '#ef8a1c'); rrect(g, X(d * 1.12) - 26, Y(1.02), 52, .11 * s, 8, '#e02531'); } const reg = t.col === 'region'; if (face === 'old' && !reg) grille(-.8, 1.3, 1.6, .3, 4); if (face === 'veldo') grille(-.86, 1.46, .74, .72, 8); emblem[t.brand](g, X(face === 'veldo' ? .4 : reg ? .46 : 0), Y(face === 'veldo' ? 1.3 : reg ? 1.3 : 1.52) + 4, reg ? 22 : 30, reg ? '#4d555b' : '#59640f'); }
    if (t.col === 'region') RGTR.late();
    { const R = REAR[face], q = []; for (let k = 0; k <= 14; k++) { const v = k / 14; q.push([R.w * (1 - R.r + R.r * Math.sqrt(Math.sin(Math.min(1, v * 1.25) * Math.PI / 2))) - .012, lerp(R.y0, R.y1, v)]); } hole(g, () => { g.beginPath(); for (const [x, y] of q) g.lineTo(X(x), Y(y)); for (const [x, y] of q.reverse()) g.lineTo(X(-x), Y(y)); g.closePath(); }); }   // заднее стекло прозрачное
    rrect(g, X(-.27), Y(.66), .54 * s, 30, 4, '#f3c62c'); g.fillStyle = '#1a1a1a'; g.font = '700 24px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('LX 3D', W / 2, Y(.66) + 16); g.fillStyle = '#2a2f33'; g.fillRect(0, Y(.38), W, H);
  });
}
/* Табло: «16  FINDEL / Aéroport» */
BUS.board = (t, ref, dest, small) => small === 'n' ? canvasTex(176, 96, (g, W, H) => { g.fillStyle = '#0a0b0c'; g.fillRect(0, 0, W, H); g.fillStyle = t.led; g.font = '700 80px "Arial Narrow", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ref, W / 2, H / 2 + 5); }) : canvasTex(small ? 384 : 512, 96, (g, W, H) => {
  g.fillStyle = '#0a0b0c'; g.fillRect(0, 0, W, H); g.fillStyle = t.led; g.textBaseline = 'middle'; const [a, b] = BUS.text[ref + '>' + dest.split(',')[0]] || BUS.lines(dest), n = ref.length > 2 ? 118 : 88, fit = (s, y, sz, w) => { do g.font = `700 ${sz}px "Arial Narrow", Arial, sans-serif`; while (g.measureText(s).width > w && sz-- > 12); g.fillText(s, n + 14 + w / 2, y); };
  g.textAlign = 'center'; g.font = `700 ${ref.length > 2 ? 62 : 78}px "Arial Narrow", Arial, sans-serif`; g.fillText(ref, n / 2 + 4, H / 2 + 4); const w = W - n - 26; if (b) { fit(a, 28, 42, w); fit(b, 71, 40, w); } else fit(a, H / 2 + 3, 56, w);
  g.fillStyle = 'rgba(10,11,12,.55)'; for (let y = 0; y < H; y += 4) g.fillRect(0, y, W, 1); for (let x = 0; x < W; x += 4) g.fillRect(x, 0, 1, H);
});
/* Тексты табло: по фотографиям настоящих автобусов, без фото — по названию конечной (см. brands/маршруты-сверка.md) */
BUS.text = { '6>Findel': ['KIRCHBERG-', 'AÉROPORT ✈'], '6>Bertrange': ['KIRCHBERG-HELFENT', 'Bartreng-Gemeng'], '16>Findel': ['KIRCHBERG-', 'AÉROPORT ✈'], '18>Kirchberg': ['KIRCHBERG', 'Luxexpo entr. Sud'], '21>Kirchberg': ['KIRCHBERG', 'Luxexpo entr. Sud'], '21>Eich': ['ROLLINGERGRUND', 'Eich-ctr. culturel'], '22>Hollerich': ['HOLLERICH', 'P+R Bouillon'] };
BUS.lines = d => { const [a, ...b] = d.split(', '); return b.length ? [a.toUpperCase(), b.join(', ')] : [a.toUpperCase(), '']; };

const lambert = o => new T3.MeshLambertMaterial(o);
/* Кузов секции: борта со скосом к крыше, торцы */
const REAR = { veldo: { w: 1.1, y0: 1.72, y1: 2.86, e: .05, r: .18 }, ivaro: { w: 1.04, y0: 1.72, y1: 2.95, e: .17, r: .4 }, norvo: { w: 1.1, y0: 1.66, y1: 2.84, e: .07, r: .2 }, dark: { w: 1.12, y0: 1.58, y1: 2.86, e: .06, r: .25 }, old: { w: 1.12, y0: 1.7, y1: 2.86, e: .05, r: .2 } };
const rakeR = (y, f) => f === 'ivaro' ? Math.max(0, y - 1.6) * .16 : Math.max(0, y - 1.5) * .07, bowR = x => .13 * (x / (WB / 2)) ** 2;
/* выпуклое заднее стекло */
function dome(z0, f) { const R = REAR[f], n = 10, p = [], ix = [], hw = v => R.w * (1 - R.r + R.r * Math.sqrt(Math.sin(Math.min(1, v * 1.25) * Math.PI / 2))); for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const v = j / n, u = i / n * 2 - 1, y = lerp(R.y0, R.y1, v), x = u * hw(v); p.push(x, y, z0 + rakeR(y, f) + bowR(x) - .015 - R.e * Math.sqrt(Math.max(0, 1 - u * u)) * Math.sin(Math.PI * v) ** .7); } for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + 1, c = a + n + 1, d = c + 1; ix.push(a, c, b, b, c, d); } const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; }
/* половина поперечного контура кузова снизу вверх: по нему построены и борта, и гармошка */
const OUTLINE = (h => [[h, .3], [h, 2.44], [h - .012, 2.56], [h - .045, 2.7], [h - .1, 2.82], [h - .18, 2.93], [h - .3, 3.02]])(WB / 2);
function shell(z0, z1, front, rear, face) {
  const h = WB / 2, S = OUTLINE, N = 12, bow = x => .16 * (x / h) ** 2, rake = y => front ? Math.max(0, y - 1.05) * .115 + Math.max(0, y - 2.55) * .35 : 0, mk = () => ({ p: [], u: [], i: [] }), geo = q => { const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(q.p, 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(q.u, 2)); g.setIndex(q.i); g.computeVertexNormals(); return g; };
  const side = s => { const q = mk(); S.forEach(([x, y]) => { for (const z of [z0 + (rear ? rakeR(y, face) + bowR(x) : 0), z1 - (front ? rake(y) + bow(x) : 0)]) { q.p.push(s * x, y, z); const f = (z - z0) / (z1 - z0); q.u.push(s < 0 ? f : 1 - f, y / HB); } }); for (let k = 0; k < S.length - 1; k++) { const a = k * 2; s < 0 ? q.i.push(a, a + 1, a + 3, a, a + 3, a + 2) : q.i.push(a, a + 3, a + 1, a, a + 2, a + 3); } return geo(q); };
  const end = d => { const q = mk(), ys = [.3, .8, 1.05, 1.8, 2.44, 2.56, 2.7, 2.82, 2.93, 3.02], wx = y => S.find(q => q[1] >= y)[0]; for (const y of ys) for (let i = 0; i <= N; i++) { const x = (i / N * 2 - 1) * wx(y); q.p.push(x, y, d > 0 ? z1 - rake(y) - bow(x) : z0 + rakeR(y, face) + bowR(x)); q.u.push(d > 0 ? .5 + x / WB : .5 - x / WB, y / HB); } for (let j = 0; j < ys.length - 1; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + 1, c = a + N + 1, e = c + 1; d > 0 ? q.i.push(a, b, e, a, e, c) : q.i.push(a, e, b, a, c, e); } return geo(q); };
  return { l: side(1), r: side(-1), f: front ? end(1) : null, b: rear ? end(-1) : null, top: z1 - rake(3.02) - .16, roof: [...Array(N + 1)].map((_, i) => { const x = (i / N * 2 - 1) * (h - .3); return [x, 3.02, front ? z1 - rake(3.02) - bow(x) : z1]; }).concat([...Array(N + 1)].map((_, i) => { const x = (1 - i / N * 2) * (h - .3); return [x, 3.02, rear ? z0 + rakeR(3.02, face) + bowR(x) : z0]; })) };
}
const TX = {}, once = (k, f) => TX[k] || (TX[k] = f());
/* Дворники — по фотографиям городских автобусов (Citaro, Volvo 7900, Crossway, Citea): оси у нижних углов стекла, в покое щётки лежат вдоль нижнего края
   и заходят друг за друга у середины, водительская выше. Вверх расходятся к стойкам. Сам ход на фото не виден: он сделан по дугам на стекле и по расположению осей.
   k: 0 — лежат внизу, 1 — стоят у стоек. Водительский идёт чуть впереди, поэтому щётки не задевают друг друга. */
const WIPE_N = 48, WIPE = { px: .96, r0: .2, r1: 1.06, h: [.1, .165], a: [1.4, 1.49] };
/* точка щётки или рычага: s — сторона (1 — водитель), r — вдоль, h — в сторону от оси */
const wipeAt = (s, k, r, h) => { const a = WIPE.a[s > 0 ? 1 : 0] * k, c = Math.cos(a), n = Math.sin(a); return [s * (WIPE.px - r * c + h * n), r * n + h * c]; };
function wiperGeo(z1, face, k) {
  const gb = GB[face] || 1.05, B = new Buf(), rub = rgb('#0e1011'), arm = rgb('#1d2124'), met = rgb('#4b5256'), { r0, r1, h: H } = WIPE;
  const P = (x, y, o) => [x, y, z1 - Math.max(0, y - 1.05) * .115 - .16 * (x / (WB / 2)) ** 2 + o];
  for (const s of [-1, 1]) {
    const h = H[s > 0 ? 1 : 0], Q = (r, u, o) => { const [x, y] = wipeAt(s, k, r, u); return P(x, gb + y, o); }, m = (r0 + r1) / 2, N = 6;
    for (let i = 0; i < N; i++) { const a = lerp(r0, r1, i / N), b = lerp(r0, r1, (i + 1) / N); B.beam(Q(a, h, .02), Q(b, h, .02), .022, rub); B.beam(Q(a, h, .042), Q(b, h, .042), .026, arm); }
    B.beam(Q(-.02, 0, .06), Q(m * .5, h * .5, .078), .046, arm); B.beam(Q(m * .5, h * .5, .078), Q(m, h, .07), .03, arm); B.box(...Q(m, h, .058), .05, .05, .035, met); B.box(...P(s * WIPE.px, gb, .045), .1, .1, .08, met);
  }
  return B.geo();
}
const wheelGeo = once('wheel', () => { const B = new Buf(), D = rgb('#26282a'), H = rgb('#aab1b5'); const n = 14, r = .48, w = .3; for (let k = 0; k < n; k++) { const a = k / n * 6.2832, b = (k + 1) / n * 6.2832, P = (q, s, x) => [x, Math.sin(q) * s, Math.cos(q) * s]; B.face([P(a, r, -w / 2), P(b, r, -w / 2), P(b, r, w / 2), P(a, r, w / 2)], 0, Math.sin((a + b) / 2), Math.cos((a + b) / 2), D); for (const s of [-1, 1]) { B.face([P(a, r, s * w / 2), P(b, r, s * w / 2), P(b, r * .55, s * w / 2), P(a, r * .55, s * w / 2)], s, 0, 0, D); B.face([P(a, r * .55, s * w / 2), P(b, r * .55, s * w / 2), [s * (w / 2 - .06), 0, 0]], s, 0, 0, k % 2 ? H : rgb('#949ca1')); } } return B.geo(); });
const BD = (() => {
/* ---------- объёмные детали: сверено с фотографиями настоящих машин ---------- */
/* Фары: p — корпус, l — линзы [x, y, r], d — полоска дневных огней, t — высота поворотника */
const HEAD = {
  dark: { p: [[1.235, 1.0], [1.05, .97], [.74, .82], [.72, .76], [.86, .7], [1.235, .72]], l: [[1.1, .845, .066], [.94, .8, .052]], d: [[1.22, .97], [1.05, .94], [.77, .81]], t: .74 },
  old: { p: [[1.235, 1.0], [1.05, .97], [.74, .82], [.72, .76], [.86, .7], [1.235, .72]], l: [[1.1, .845, .066], [.94, .8, .052]], d: [[.77, .765], [.88, .72], [1.2, .735]], t: .97 },
  norvo: { p: [[1.235, 1.06], [1.1, .99], [.78, .79], [.7, .68], [.84, .64], [1.06, .7], [1.235, .86]], l: [[1.06, .85, .062], [.86, .72, .055]], d: [[1.22, 1.03], [1.09, .96], [.8, .78]], t: .97 },
  ivaro: { p: [[1.235, .98], [.74, .8], [.76, .7], [.84, .62], [1.235, .66]], l: [[1.06, .8, .068], [.88, .74, .05]], d: [[1.22, .95], [.77, .79], [.78, .7]], t: .7 },
  veldo: { p: [[1.235, 1.04], [.72, .8], [.78, .68], [1.235, .78]], l: [[1.12, .91, .055], [.99, .85, .05], [.86, .78, .042]], d: [[.8, .69], [1.22, .79]], t: 1.0 },
  manto: { p: [[1.235, 1.02], [.62, .86], [.66, .76], [1.235, .78]], l: [[1.08, .86, .052], [.94, .83, .045]], d: [[1.21, .99], [.66, .85]], t: .8 }
};
/* точка на лбу и на корме, o — вынос наружу */
const facePt = z1 => (x, y, o) => [x, y, z1 - Math.max(0, y - 1.05) * .115 - Math.max(0, y - 2.55) * .35 - .16 * (x / (WB / 2)) ** 2 + o], rearPt = (z0, f) => (x, y, o) => [x, y, z0 + rakeR(y, f) + bowR(x) - o];
function disc(B, c, r, d, col, n = 10) { const q = []; for (let k = 0; k < n; k++) { const a = k / n * 6.2832; q.push([c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r, c[2]]); } B.face(q, 0, 0, d, col); }
/* линза в ободке, смотрит вперёд или назад */
function lens(B, c, r, d, col, rim, n = 12) { for (let k = 0; k < n; k++) { const a = k / n * 6.2832, b = (k + 1) / n * 6.2832, P = (v, q, z) => [c[0] + Math.cos(v) * q, c[1] + Math.sin(v) * q, c[2] + z * d]; B.face([P(a, r * 1.2, -.03), P(b, r * 1.2, -.03), P(b, r * 1.2, 0), P(a, r * 1.2, 0)], Math.cos((a + b) / 2), Math.sin((a + b) / 2), 0, rim); B.face([P(a, r * 1.2, 0), P(b, r * 1.2, 0), P(b, r, .004), P(a, r, .004)], 0, 0, d, rim); } disc(B, [c[0], c[1], c[2] + .005 * d], r, d, col, n); }
/* накладка по форме кузова */
function plate(B, pts, P, o, d, c) { const q = pts.map(([x, y]) => P(x, y, o)), e = pts.map(([x, y]) => P(x, y, -.01)), mx = pts.reduce((a, p) => a + p[0], 0) / pts.length, my = pts.reduce((a, p) => a + p[1], 0) / pts.length; B.face(q, 0, 0, d, c); q.forEach((a, k) => { const n = (k + 1) % q.length; B.face([a, q[n], e[n], e[k]], (a[0] + q[n][0]) / 2 - mx, (a[1] + q[n][1]) / 2 - my, 0, c); }); }
const chain = (B, pts, w, c) => { for (let k = 1; k < pts.length; k++) B.beam(pts[k - 1], pts[k], w, c); };
/* короб со скруглёнными углами: кольца [y, полуширина, z сзади, z спереди, срез угла] снизу вверх */
function loft(B, cx, R, c, top = c) { const ring = ([y, w, a, b, k]) => [[-w + k, a], [w - k, a], [w, a + k], [w, b - k], [w - k, b], [-w + k, b], [-w, b - k], [-w, a + k]].map(([x, z]) => [cx + x, y, z]), D = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]]; for (let i = 1; i < R.length; i++) { const p = ring(R[i - 1]), q = ring(R[i]); for (let k = 0; k < 8; k++) { const n = (k + 1) % 8; B.face([p[k], p[n], q[n], q[k]], D[k][0], .3, D[k][1], c); } } B.face(ring(R[R.length - 1]), 0, 1, 0, top); }
const pod = (B, a, b, h, w, c, top, y = 3.02) => loft(B, 0, [[y - .02, w, a, b, .1], [y + h * .6, w - .03, a + .04, b - .05, .12], [y + h * .88, w - .1, a + .12, b - .16, .14], [y + h, w - .22, a + .25, b - .32, .14]], c, top);
const fan = (B, x, y, z, r) => { B.cone(x, y - .02, z, r, r * .94, .045, 14, rgb('#3a4246')); B.cone(x, y + .024, z, r * .82, r * .82, .004, 14, rgb('#15191b')); for (let k = 0; k < 3; k++) { const a = k * 1.047; B.beam([x - Math.cos(a) * r * .84, y + .034, z - Math.sin(a) * r * .84], [x + Math.cos(a) * r * .84, y + .034, z + Math.sin(a) * r * .84], .016, rgb('#59636a')); } B.cone(x, y + .03, z, .05, .04, .02, 8, rgb('#7d878c')); };
/* Крыша: кондиционер, батареи, рейки зарядки, люки, антенна */
function roofKit(B, t, z0, zt, fr, m, w, dk) {
  const grey = rgb('#d3d8da'), mid = rgb('#8b959a'), slats = (a, b, y, hw) => { for (let z = a; z < b; z += .13) B.box(0, y, z, hw * 2, .02, .06, mid); }, hatch = z => { loft(B, 0, [[3.01, .42, z - .36, z + .36, .06], [3.07, .4, z - .34, z + .34, .08]], grey); B.box(0, 3.08, z, .5, .012, .42, mid); };
  if (t.roof === 'eco') {
    const cs = ['#d92231', '#f6b21b', '#2f9e46', '#2456a8', '#e3458f', '#f7f7f4'], a = z0 + .3, b = zt - (fr ? .45 : .3); pod(B, a, b, .3, 1.03, w);
    for (const s of [-1, 1]) for (let k = 0, z = a + .2; z < b - 1; z += .8, k++) B.box(s * 1.025, 3.1, z + .4, .03, .19, .8, rgb(t.col === 'region' ? '#f3f4f2' : cs[(k * 5 + (s > 0 ? 2 : 0)) % 6]));
    const f = fr ? b - 2.5 : b - .3; for (let z = a + .35, k = 0; z < f - 1.2; z += 1.42, k++) { loft(B, 0, [[3.31, .76, z, z + 1.28, .08], [3.39, .74, z + .02, z + 1.26, .1], [3.42, .66, z + .1, z + 1.18, .1]], k % 2 ? grey : w); for (const s of [-1, 1]) B.box(s * .3, 3.425, z + .64, .05, .012, .9, mid); }
    if (fr) { for (const x of [-.42, -.16, .16, .42]) { B.box(x, 3.42, b - 1.6, .055, .04, 1.55, rgb('#33393d')); for (const e of [-.7, .7]) B.box(x, 3.36, b - 1.6 + e, .07, .1, .07, rgb('#b8643a')); } fan(B, -.36, 3.32, b - .52, .2); fan(B, .36, 3.32, b - .52, .2); }
  }
  if (t.roof === 'hyb') { pod(B, z0 + .8, z0 + 3.4, .34, .95, w); slats(z0 + 1.15, z0 + 1.9, 3.365, .55); if (fr) { pod(B, zt - 3.4, zt - 1.2, .3, .95, grey); fan(B, -.36, 3.32, zt - 2.3, .22); fan(B, .36, 3.32, zt - 2.3, .22); hatch(zt - .75); } else { pod(B, z0 + 4, z0 + 5.7, .26, .95, grey); fan(B, 0, 3.28, z0 + 4.85, .24); } }
  if (t.roof === 'norvo') {
    const c = m ? w : dk; loft(B, 0, [[3.0, 1.03, zt - 2.7, zt + .03, .12], [3.14, 1.0, zt - 2.66, zt - .12, .16], [3.28, .92, zt - 2.6, zt - .5, .2], [3.35, .8, zt - 2.5, zt - .85, .2]], dk); slats(zt - .62, zt - .22, 3.26, .5); for (const s of [-1, 1]) B.box(s * .4, 3.36, zt - 1.7, .06, .03, 1.2, rgb('#4b555b'));
    pod(B, z0 + .7, z0 + 4.3, .34, 1.0, c); slats(z0 + 1.1, z0 + 1.9, 3.365, .5); fan(B, -.36, 3.36, z0 + 3.3, .2); fan(B, .36, 3.36, z0 + 3.3, .2); pod(B, z0 + 4.8, zt - 3.1, .24, .92, m ? grey : rgb('#7d868b')); if (!m) for (const x of [-.4, -.15, .15, .4]) B.box(x, 3.3, zt - 4.2, .05, .05, 1.6, rgb('#2c3236'));
  }
  if (t.roof === 'veldo') { pod(B, zt - 3.7, zt - .7, .26, 1.0, w); fan(B, -.36, 3.28, zt - 2.6, .22); fan(B, .36, 3.28, zt - 2.6, .22); slats(zt - 1.8, zt - 1.2, 3.285, .5); pod(B, z0 + .6, z0 + 2.7, .2, .95, grey); hatch(z0 + 4.4); }
  if (t.roof === 'flat') { const c = t.paint ? w : rgb('#eef2f3'); pod(B, z0 + 1.6, z0 + 4.4, .26, .98, c); fan(B, -.36, 3.28, z0 + 2.7, .22); fan(B, .36, 3.28, z0 + 2.7, .22); slats(z0 + 3.4, z0 + 3.9, 3.285, .5); pod(B, zt - 3.4, zt - 1.6, .2, .95, c); hatch(z0 + 5.8); hatch(zt - .9); }
  if (fr) { B.cone(.72, 3.0, zt - .3, .05, .03, .06, 6, dk); B.beam([.72, 3.05, zt - .3], [.72, 3.42, zt - .5], .016, dk); }
}
/* Зеркало-«ухо» на кронштейне сверху */
function mirror(B, s, z1, t) {
  const c = rgb('#24292d'), k = rgb('#1b1f22'), x = s * 1.46, z = z1 + .12, y = 2.14, R = [[1.84, .07, z - .05, z + .05, .03], [1.88, .1, z - .07, z + .08, .04], [2.36, .105, z - .07, z + .085, .04], [2.44, .08, z - .055, z + .06, .03]];
  chain(B, [[s * 1.17, 2.66, z1 - .42], [s * 1.36, 2.68, z1 - .06], [s * 1.45, 2.6, z1 + .09], [s * 1.46, 2.42, z1 + .12]], .05, k); loft(B, x, R, c); B.box(x, y + .06, z - .073, .165, .3, .008, rgb('#a9bcc6')); B.box(x, y - .2, z - .073, .165, .13, .008, rgb('#8fa4af'));
}
/* Подробное колесо: шина с плечом, диск, окна, гайки, ступица */
const wheelFine = () => once('wheelF', () => {
  const B = new Buf(), n = 26, T = rgb('#26282a'), T2 = rgb('#323537'), S = rgb('#b3b9bd'), M = rgb('#8b9398'), K = rgb('#1e2123'), F = [[.48, .075, T], [.455, .112, T2], [.31, .118, T2], [.298, .1, M], [.278, .035, S], [.17, .07, S], [.15, .095, M], [.085, .11, K], [0, .112, K]];
  for (let k = 0; k < n; k++) { const a = k / n * 6.2832, b = (k + 1) / n * 6.2832, m = (a + b) / 2, P = (q, r, x) => [x, Math.sin(q) * r, Math.cos(q) * r]; B.face([P(a, .48, -.075), P(b, .48, -.075), P(b, .48, .075), P(a, .48, .075)], 0, Math.sin(m), Math.cos(m), k % 2 ? T : rgb('#1f2122'));
    for (const s of [-1, 1]) for (let i = 1; i < F.length; i++) { const [r0, x0] = F[i - 1], [r1, x1, c] = F[i], q = [P(a, r0, s * x0), P(b, r0, s * x0), P(b, r1, s * x1)]; if (r1 > 0) q.push(P(a, r1, s * x1)); B.face(q, s, 0, 0, c); } }
  for (const s of [-1, 1]) for (let k = 0; k < 10; k++) { const a = k * .62832, P = (q, r, x) => [s * x, Math.sin(q) * r, Math.cos(q) * r]; B.face([P(a - .13, .262, .046), P(a + .13, .262, .046), P(a + .11, .215, .06), P(a - .11, .215, .06)], s, 0, 0, K); const e = P(a + .31, .186, .078); B.box(e[0], e[1], e[2], .03, .022, .022, rgb('#d4d8da')); }
  return B.geo();
});
/* Гармошка: три складки в одном звене */
const foldGeo = () => { const B = new Buf(), a = rgb('#565d61'), b = rgb('#33393c'); for (const z of [-.07, 0, .07]) { B.box(0, 0, z, 2.36, 2.55, .034, a); B.box(0, 0, z + .035, 2.26, 2.45, .036, b); } return B.geo(); };
/* Мелочь на кузове: видна только вблизи */
function detail(t, z0, z1, axles, doors, fr, re) {
  const B = new Buf(), h = WB / 2, k = rgb('#1b1f22'), am = rgb('#f09a1e'), red = rgb('#c81e28'), chr = rgb('#b9c2c7'), f = t.face, free = (z, s) => !axles.some(a => Math.abs(a - z) < .72) && !(s < 0 && doors.some(d => Math.abs(d - z) < .74));
  for (const s of [-1, 1]) {
    for (const a of axles) { const q = []; for (let i = 0; i <= 12; i++) { const v = -.22 + i / 12 * (Math.PI + .44); q.push([s * (h + .004), .48 + Math.sin(v) * .612, a + Math.cos(v) * .612]); } chain(B, q, .04, k); }
    B.box(s * (h + .004), 2.6, (z0 + z1) / 2 - .1, .022, .022, z1 - z0 - .75, k); for (let z = z0 + .5; z < z1 - .4; z += 2.05) if (free(z, s)) { B.box(s * (h + .006), .66, z, .022, .055, .13, k); B.box(s * (h + .014), .66, z, .016, .038, .1, am); }
    let p = null; for (let z = z0 + .35; z < z1 - .3; z += .1) { if (free(z, s)) p ??= z; else if (p !== null) { if (z - p > .3) B.box(s * (h + .004), .4, (p + z - .1) / 2, .02, .05, z - .1 - p, k); p = null; } }
  }
  for (const d of doors) { B.box(-h - .008, 2.665, d, .04, .07, 1.2, k); B.box(-h - .03, 2.665, d, .015, .025, .3, rgb('#3f484d')); B.box(-h - .006, .33, d, .05, .035, 1.24, rgb('#e2b61f')); B.box(-h - .012, 1.3, d - .72, .03, .13, .08, k); B.box(-h - .028, 1.31, d - .72, .012, .06, .055, rgb('#2f8fd6')); }
  if (fr) {
    const P = facePt(z1), H = HEAD[f] || HEAD.manto, line = (y, o, w, c, m = 1.22) => { const q = []; for (let i = 0; i <= 10; i++) q.push(P((i / 5 - 1) * m, y, o)); chain(B, q, w, c); };
    for (const s of [-1, 1]) { plate(B, H.p.map(([x, y]) => [s * x, y]), P, .016, 1, rgb('#20262a')); for (const [x, y, r] of H.l) lens(B, P(s * x, y, .05), r, 1, [236, 243, 248], chr); chain(B, H.d.map(([x, y]) => P(s * x, y, .024)), .02, [244, 248, 250]); lens(B, P(s * .98, .47, .03), .042, 1, rgb('#dfe6ea'), k, 8); B.box(...P(s * 1.05, 2.93, .02), .1, .035, .04, am); }
    line(.35, .01, .055, k); if (f !== 'manto') { const gb = GB[f] || 1.05; line(gb - .03, .012, .03, k, 1.12); }
    if (f === 'dark') for (const y of [.98, .9]) for (const s of [-1, 1]) chain(B, [P(s * .2, y, .014), P(s * .42, y, .014), P(s * .64, y, .014)], .022, chr); if (f === 'ivaro') line(1.03, .012, .022, chr, 1.16);
    { const y0 = .47, w = .27, e = .06; chain(B, [P(-w, y0 - e, .008), P(w, y0 - e, .008), P(w, y0 + e, .008), P(-w, y0 + e, .008), P(-w, y0 - e, .008)], .016, k); } B.box(.0, 2.38, z1 - .27, .1, .07, .06, k);
  }
  if (re) {
    const P = rearPt(z0, f), G = { ivaro: [.3, 1.4, .46, .5, 8], norvo: [-.75, 1.3, .7, .34, 6], old: [-.8, 1.3, 1.6, .3, 5], veldo: [-.86, 1.46, .74, .72, 10] }[f];
    if (G && !(f === 'old' && t.col === 'region')) { const [x, y, w, hh, n] = G; for (let i = 0; i < n; i++) B.box(...P(-(x + w / 2), y - hh * (i + .5) / n, .012), w - .04, hh / n * .5, .03, rgb('#59636a')); }
    for (const s of [-1, 1]) {
      if (f === 'norvo') { plate(B, [[s * 1.04, .84], [s * 1.22, .84], [s * 1.22, 1.55], [s * 1.04, 1.55]], P, .012, -1, k);[red, red, am, [232, 236, 240]].forEach((c, i) => lens(B, P(s * 1.13, 1.44 - i * .17, .036), .056, -1, c, rgb('#4a1216'), 10)); }
      else if (f === 'ivaro') { const q = [[1.17, 1.72], [1.165, 1.5], [1.14, 1.28], [1.08, 1.06], [1.01, .92], [.93, .8]]; chain(B, q.map(([x, y]) => P(s * x, y, .0)), .1, rgb('#1c1f21')); chain(B, q.map(([x, y]) => P(s * x, y, .03)), .06, red); chain(B, q.slice(2).map(([x, y]) => P(s * (x - .055), y, .024)), .03, am); }
      else { plate(B, [[s * .99, .88], [s * 1.24, .88], [s * 1.24, 1.42], [s * 1.0, 1.42]], P, .014, -1, rgb('#4a0c11')); for (const [y, hh, c] of [[1.3, .17, red], [1.12, .1, am], [1.02, .07, [232, 236, 240]], [.94, .06, red]]) B.box(...P(s * 1.12, y, .022), .19, hh, .03, c); }
      B.box(...P(s * .98, 2.93, .012), .13, .045, .03, red); B.box(...P(s * 1.0, .52, .01), .12, .04, .02, red);
    }
    const q = []; for (let i = 0; i <= 8; i++) q.push(P((i / 4 - 1) * 1.2, .42, .012)); chain(B, q, .06, k); B.box(...P(0, 1.02, .012), .2, .035, .03, k); { const y0 = .585, w = .27, e = .06; chain(B, [P(-w, y0 - e, .008), P(w, y0 - e, .008), P(w, y0 + e, .008), P(-w, y0 + e, .008), P(-w, y0 - e, .008)], .016, k); } B.box(...P(0, .75, .02), .34, .03, .04, k);
  }
  return B.geo();
}
/* Габариты: белые спереди, оранжевые по борту, красные сзади. Горят вместе со светом, тусклее стоп-сигналов */
function marks(t, z0, z1, axles, doors, fr, re) {
  const B = new Buf(), h = WB / 2, f = t.face, am = rgb('#f58a12'), red = rgb('#b3121b'), wh = rgb('#f4f1e2');
  for (const s of [-1, 1]) for (let z = z0 + .5; z < z1 - .4; z += 2.05) if (!axles.some(a => Math.abs(a - z) < .72) && !(s < 0 && doors.some(d => Math.abs(d - z) < .74))) B.box(s * (h + .02), .66, z, .016, .05, .12, am);
  if (fr) { const P = facePt(z1), H = HEAD[f] || HEAD.manto; for (const s of [-1, 1]) { chain(B, H.d.map(([x, y]) => P(s * x, y, .034)), .026, wh); B.box(...P(s * 1.05, 2.93, .03), .1, .035, .04, wh); } }
  if (re) { const P = rearPt(z0, f); for (const s of [-1, 1]) { if (f === 'norvo') for (const y of [1.44, 1.27]) disc(B, P(s * 1.13, y, .05), .056, -1, red); else if (f === 'ivaro') chain(B, [[1.17, 1.72], [1.165, 1.5], [1.14, 1.28], [1.08, 1.06], [1.01, .92], [.93, .8]].map(([x, y]) => P(s * x, y, .042)), .06, red); else for (const [y, hh] of [[1.3, .17], [.94, .06]]) B.box(...P(s * 1.12, y, .03), .19, hh, .03, red); B.box(...P(s * .98, 2.93, .02), .13, .045, .03, red); } }
  return B.geo();
}
return { marks, HEAD, facePt, disc, roofKit, mirror, wheelFine, foldGeo, detail };
})();
BUS.solid = null;
/* Салон: пол, обшивка, сиденья, поручни, водитель, пассажиры */
function saloon(t, z0, z1, axles, doors, fr, re, who) {
  const Q = new Buf(), ends = [], B = new Buf(), h = WB / 2 - .05, fl = rgb('#6d7276'), wall = rgb('#c9ccc8'), seat = t.col === 'region' ? t.op.seat.map(rgb) : [rgb('#d23b46'), rgb('#2b63ad')], pole = rgb('#f0c21e'), dk = rgb('#1b1e20'), zf = fr ? z1 - .5 : z1, zr = re ? z0 + .25 : z0;
  { const c = h - .63; B.box(0, .34, (zf + zr) / 2, c * 2, .06, zf - zr, fl); let p = zr; for (const a of [...axles].sort((a, b) => a - b).concat(1e9)) { const e = Math.min(a - .62, zf); if (e - p > .05) for (const s of [-1, 1]) B.box(s * (c + h) / 2, .34, (e + p) / 2, h - c, .06, e - p, fl); p = a + .62; } } B.box(0, 2.6, (zf + zr) / 2, h * 2 - .1, .04, zf - zr - .2, rgb('#e4e4de'));
  for (const s of [-1, 1]) { const cut = [...axles.map(a => [a - .62, a + .62]), ...(s < 0 ? doors.map(d => [d - .62, d + .62]) : [])].sort((a, b) => a[0] - b[0]); let p = zr; const w = (a, b) => b - a > .05 && B.box(s * h, .75, (a + b) / 2, .04, .84, b - a, wall); for (const [a, b] of cut) { w(p, Math.min(a, zf)); p = Math.max(p, b); } w(p, zf); for (const a of axles) { B.box(s * (h - .62), .72, a, .05, .76, 1.28, dk); B.box(s * (h - .3), 1.1, a, .67, .05, 1.28, dk); for (const e of [-.64, .64]) B.box(s * (h - .3), .72, a + e, .67, .76, .04, dk); } }
  const skip = (z, s) => s < 0 && doors.some(d => Math.abs(d - z) < 1) || fr && z > z1 - 2.2; let k = 0; for (let z = zr + .55; z < zf - .5; z += .82) for (const s of [-1, 1]) { if (skip(z, s)) continue; k++; const y = axles.some(a => Math.abs(a - z) < .88) ? 1.14 : .5, c = seat[k % 2]; for (const x of [.98, .55]) { B.box(s * x, y + .28, z, .4, .1, .42, c); B.box(s * x, y + .66, z - .2, .4, .72, .08, c); if (hash(z * 3 + x, s + z0) > .62) { const q = rgb(['#3d4f63', '#8a3b3b', '#4d6b4a', '#c9a35a', '#56507a', '#2d2f33'][Math.floor(hash(z, x * s) * 6)]), sk = rgb(['#e6bd9b', '#c98f68', '#7a5137', '#f0cdb0'][Math.floor(hash(x, z * s) * 4)]); Q.box(s * x, y + .6, z - .04, .36, .56, .24, q); Q.box(s * x, y + 1.02, z - .02, .19, .25, .2, sk); Q.box(s * x, y + 1.13, z - .05, .21, .1, .22, rgb(['#2b211b', '#6b4a2f', '#c9a468', '#3a3a3c'][Math.floor(hash(z + 1, x) * 4)])); ends.push(Q.i.length); } } }
  { let q = 0; for (let z = zr + .8; z < zf - 2.7; z += .55, q++) { if (doors.some(d => Math.abs(d - z) < .85)) continue; for (const s of [-1, 1]) { B.beam([s * .42, 2.19, z], [s * .42, 2.02, z], .018, rgb('#e8c02a')); B.box(s * .42, 1.99, z, .02, .03, .13, rgb('#2a2f33')); if (q % 3 === 1) B.box(s * .42, 1.45, z, .032, 2.2, .032, pole); } } }
  if (doors[1] !== undefined) { B.box(-.74, 1.22, doors[1] + .72, .1, .22, .12, rgb('#e36b1e')); B.box(-.74, 1.25, doors[1] + .655, .07, .1, .02, rgb('#9fd4ea')); }
  if (fr) { B.box(-.45, 2.4, z1 - 2.15, .62, .28, .05, dk); B.box(-.45, 2.4, z1 - 2.18, .56, .23, .01, rgb('#2f6ea8')); B.box(.66, .86, z1 - 2.02, 1.02, .98, .04, rgb('#3a4146')); B.box(-.5, 1.12, z1 - .95, .12, .26, .14, rgb('#d9dde0')); B.box(-.5, .8, z1 - .95, .05, .5, .05, dk); }
  for (const d of doors) for (const e of [-.72, .72]) { const low = fr && d + e > z1 - .7; B.box(-h + .25, low ? 1.33 : 1.45, d + e, .04, low ? 1.94 : 2.2, .04, pole); } for (const s of [-1, 1]) B.box(s * .42, 2.2, (zf + zr) / 2, .035, .035, zf - zr - 2, pole);
  if (fr) { const P = BD.facePt(z1), n = 10, dn = rgb('#101416'); for (let i = 0; i < n; i++) { const a = (i / n * 2 - 1) * .95, b = ((i + 1) / n * 2 - 1) * .95; for (const y of [2.45, 2.8]) B.face([P(a, y, -.04), P(b, y, -.04), [b, y, z1 - .52], [a, y, z1 - .52]], 0, y < 2.6 ? -1 : 1, 0, dn); } B.box(0, 2.625, z1 - .53, 1.9, .35, .02, dn); }
  if (fr) { B.box(0, .92, z1 - .42, 2.2, .5, .36, dk); B.box(.62, 1.1, z1 - .72, .9, .12, .4, rgb('#2b3033')); B.beam([.62, 1.355, z1 - .925], [.62, .98, z1 - .72], .07, dk); /* рулевая колонка; сам руль — отдельная деталь, он крутится */ B.box(.62, .85, z1 - 1.35, .5, .12, .5, dk); B.box(.62, 1.25, z1 - 1.58, .5, .85, .1, dk); B.box(.62, 1.25, z1 - .6, .62, .24, .1, rgb('#30373b')); for (const [x, c] of [[-.16, '#dfe7ea'], [.16, '#dfe7ea'], [0, '#4fb0e0']]) B.box(.62 + x, 1.27, z1 - .655, x ? .17 : .1, x ? .15 : .1, .02, rgb(c)); for (let q = 0; q < 6; q++) B.box(.2 + q * .035, 1.19, z1 - .55, .024, .03, .024, rgb(['#d33', '#e8a020', '#3a3', '#ddd', '#48c', '#ddd'][q])); B.box(.05, 1.38, z1 - .5, .3, .2, .05, rgb('#1e4d6b')); }
  if (who) { const g = Q.geo(); g.userData.ends = ends; return g; } return B.geo();
}
/* руль: обод, три спицы, ступица. Лежит в плоскости xy, водитель смотрит на него с +z, верх обода — это −y */
const steerGeo = () => once('steer', () => {
  const B = new Buf(), R = .222, n = 28, m = 8, r = .0165, rim = rgb('#17191b'), sp = rgb('#5b6469'), hub = rgb('#24282b'), Q = (a, b) => [Math.cos(a) * (R + Math.cos(b) * r), Math.sin(a) * (R + Math.cos(b) * r), Math.sin(b) * r];
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i / n * 6.2832, c = (i + 1) / n * 6.2832, b = j / m * 6.2832, d = (j + 1) / m * 6.2832, x = (a + c) / 2, y = (b + d) / 2; B.face([Q(a, b), Q(c, b), Q(c, d), Q(a, d)], Math.cos(x) * Math.cos(y), Math.sin(x) * Math.cos(y), Math.sin(y), i === 20 || i === 21 ? rgb('#8d979c') : rim); }
  for (const a of [.18, Math.PI - .18, Math.PI / 2]) for (const o of [-.017, .017]) { const c = Math.cos(a), q = Math.sin(a); B.beam([c * .04 - q * o, q * .04 + c * o, -.012], [c * (R - .008) - q * o * .7, q * (R - .008) + c * o * .7, -.002], .02, sp); }
  for (let i = 0; i < 16; i++) { const a = i / 16 * 6.2832, b = (i + 1) / 16 * 6.2832, P = (v, k, z) => [Math.cos(v) * k, Math.sin(v) * k, z]; B.face([P(a, .068, -.03), P(b, .068, -.03), P(b, .06, .008), P(a, .06, .008)], Math.cos((a + b) / 2), Math.sin((a + b) / 2), .2, hub); B.face([P(a, .06, .008), P(b, .06, .008), [0, 0, .014]], 0, 0, 1, hub); }
  return B.geo();
});
/* гармошка сочленённого автобуса: одна сплошная труба со складками, в разрезе точно как кузов: прямые борта и скруглённый верх. Концы держатся за торцы обеих частей, поэтому щели нет ни в повороте, ни на уклоне, ни при торможении */
function bellows(A, tail, B, zf) {
  const N = 20, zb = -.7, half = [[OUTLINE[0][0] - .06, .3], [OUTLINE[0][0], .37], ...OUTLINE.slice(1)], ring = [...half, ...half.map(([x, y]) => [-x, y]).reverse()], R = ring.length;
  /* гребень складки чуть внутри кузова, впадина ещё на 6 см глубже по нормали к контуру */
  const off = d => ring.map(([x, y], i) => { const a = ring[(i + R - 1) % R], c = ring[(i + 1) % R], u = [x - a[0], y - a[1]], w = [c[0] - x, c[1] - y], lu = Math.hypot(...u), lw = Math.hypot(...w), nx = u[1] / lu + w[1] / lw, ny = -u[0] / lu - w[0] / lw, l = Math.hypot(nx, ny), k = d / l / Math.max(.5, l / 2); return [x - nx * k, y - ny * k]; }), rings = [off(.012), off(.072)], n = N * R * 2, pos = new Float32Array(n * 12), nor = new Float32Array(n * 12), col = new Float32Array(n * 12), idx = [], P = new Float32Array((N + 1) * R * 3), v = new T3.Vector3(), M = new T3.Matrix4(), M1 = new T3.Matrix4(), g = new T3.BufferGeometry(), last = new Float32Array(16).fill(NaN);
  const c1 = rgb('#565d61'), c2 = rgb('#3b4246'), flr = rgb('#2b3034'), inn = rgb('#7d858a'), rim = rgb('#22272a'); let q = 0; for (let k = 0; k < N; k++) for (let m = 0; m < R; m++) for (let o = 0; o < 2; o++, q++) { const c = o ? m === R - 1 ? flr : inn : k === 0 || k === N - 1 ? rim : k % 2 ? c1 : c2; for (let i = 0; i < 4; i++) col.set([c[0] / 255, c[1] / 255, c[2] / 255], q * 12 + i * 3); const b = q * 4; !o ? idx.push(b, b + 2, b + 1, b, b + 3, b + 2) : idx.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  const pa = new T3.BufferAttribute(pos, 3), na = new T3.BufferAttribute(nor, 3); pa.usage = na.usage = T3.DynamicDrawUsage; g.setAttribute('position', pa); g.setAttribute('normal', na); g.setAttribute('color', new T3.BufferAttribute(col, 3)); g.setIndex(idx); g.boundingSphere = new T3.Sphere(new T3.Vector3(0, 1.7, 0), 3.2); const mesh = new T3.Mesh(g, BUS.solid); mesh.receiveShadow = mesh.castShadow = true;
  const a = [0, 0, 0], b = [0, 0, 0], ta = [0, 0, 0], tb = [0, 0, 0], at = (m, x, y, z, w, o) => { v.set(x, y, z); if (w) v.transformDirection(m); else v.applyMatrix4(m); o[0] = v.x; o[1] = v.y; o[2] = v.z; };
  return { mesh, fit() {
    /* всё считаем относительно сцепки: так числа остаются маленькими и точными */
    const T = tail.position, W = A.parent; W.updateMatrix(); A.updateMatrix(); tail.updateMatrix(); B.updateMatrix(); mesh.position.copy(T); M.multiplyMatrices(W.matrix, A.matrix); M1.multiplyMatrices(tail.matrix, B.matrix); for (const m of [M, M1]) { m.elements[12] -= T.x; m.elements[13] -= T.y; m.elements[14] -= T.z; }
    let same = true; for (let i = 0; i < 16; i++) { const d = M.elements[i] + M1.elements[i] * 1.7; if (!(Math.abs(d - last[i]) < 2e-4)) { same = false; last[i] = d; } } if (same) return;
    at(M, 0, 0, -1, 1, ta); at(M1, 0, 0, -1, 1, tb);
    for (let m = 0; m < R; m++) for (let o = 0; o < 2; o++) { const [x, y] = rings[o][m]; at(M, x, y, zf + .03, 0, a); at(M1, x, y, zb - .03, 0, b); const L = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
      for (let k = 0; k <= N; k++) { if ((k % 2 ? 1 : 0) !== o) continue; const u = k / N, u2 = u * u, u3 = u2 * u, h0 = 2 * u3 - 3 * u2 + 1, h1 = u3 - 2 * u2 + u, h2 = 3 * u2 - 2 * u3, h3 = u3 - u2; for (let i = 0; i < 3; i++) P[(k * R + m) * 3 + i] = a[i] * h0 + ta[i] * L * h1 + b[i] * h2 + tb[i] * L * h3; } }
    let q = 0; for (let k = 0; k < N; k++) for (let m = 0; m < R; m++) { const V = [k * R + m, k * R + (m + 1) % R, (k + 1) * R + (m + 1) % R, (k + 1) * R + m].map(i => i * 3), [A0, B0, , D0] = V, ux = P[B0] - P[A0], uy = P[B0 + 1] - P[A0 + 1], uz = P[B0 + 2] - P[A0 + 2], wx = P[D0] - P[A0], wy = P[D0 + 1] - P[A0 + 1], wz = P[D0 + 2] - P[A0 + 2]; let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      for (let o = 0; o < 2; o++, q++) for (let i = 0; i < 4; i++) { const t = q * 12 + i * 3, p = V[i], s = o ? 1 : -1; pos[t] = P[p]; pos[t + 1] = P[p + 1]; pos[t + 2] = P[p + 2]; nor[t] = nx * s; nor[t + 1] = ny * s; nor[t + 2] = nz * s; } }
    pa.needsUpdate = na.needsUpdate = true;
  } };
}
function driver(z1) {
  const B = new Buf(); { B.box(.62, 1.22, z1 - 1.38, .42, .62, .26, rgb('#26406b')); B.box(.62, 1.66, z1 - 1.36, .2, .26, .21, rgb('#dcb08c')); B.box(.62, 1.78, z1 - 1.39, .22, .1, .23, rgb('#3a2a20')); for (const s of [-1, 1]) B.beam([.62 + s * .22, 1.42, z1 - 1.35], [.62 + s * .17, 1.32, z1 - .88], .08, rgb('#26406b')); }
  return B.geo();
}
const leafTex = () => canvasTex(192, 704, (g, W, H) => { g.scale(2, 2); W /= 2; H /= 2; g.fillStyle = '#15191c'; g.fillRect(0, 0, W, H); hole(g, () => { g.beginPath(); g.roundRect(9, 12, W - 18, H - 30, 8); }); g.fillStyle = 'rgba(60,82,94,.58)'; g.beginPath(); g.roundRect(9, 12, W - 18, H - 30, 8); g.fill(); g.fillStyle = 'rgba(255,255,255,.09)'; g.beginPath(); g.moveTo(30, 12); g.lineTo(52, 12); g.lineTo(24, H - 18); g.lineTo(9, H - 18); g.lineTo(9, 190); g.fill(); g.strokeStyle = '#4a545a'; g.lineWidth = 1.5; g.beginPath(); g.roundRect(9, 12, W - 18, H - 30, 8); g.stroke(); g.fillStyle = '#f2c230'; g.fillRect(W - 24, 130, 4, 130); g.fillRect(W - 26, 128, 8, 5); g.fillRect(W - 26, 257, 8, 5); g.fillStyle = '#0c0e10'; g.fillRect(0, 0, 3, H); g.fillRect(W - 3, 0, 3, H); g.fillStyle = '#7e888d'; g.fillRect(9, H - 15, W - 18, 2); });
/* Секция целиком: кузов, крыша, салон, двери; колёса отдельно, чтобы кузов качался на подвеске */
function section(t, key, z0, z1, axles, doors, sect) {
  const G = new T3.Group(), W = new T3.Group(), fr = sect !== 'tail', re = sect !== 'front', sh = once(key + 'sh', () => shell(z0, z1, fr, re, t.face)), M = (k, f) => once(key + k, () => lambert({ map: f(), transparent: true, alphaTest: .04 })), add = (g, m) => { const o = new T3.Mesh(g, m); o.castShadow = o.receiveShadow = true; G.add(o); return o; };
  add(sh.l, M('L', () => sideTex(t, z0, z1, axles, doors, false, sect))); add(sh.r, M('R', () => sideTex(t, z0, z1, axles, doors, true, sect))); if (fr) add(sh.f, M('F', () => frontTex(t))); if (re) { add(sh.b, once(key + 'B', () => lambert({ map: rearTex(t), transparent: true, alphaTest: .04 }))); const o = add(once(key + 'dome', () => dome(z0, t.face)), once('domeM', () => new T3.MeshPhongMaterial({ color: '#22323b', specular: '#b9d2dc', shininess: 70, transparent: true, opacity: .42, depthWrite: false }))); o.castShadow = o.receiveShadow = false; o.renderOrder = 1; }
  const inner = new T3.Mesh(once(key + 'in', () => saloon(t, z0, z1, axles, doors, fr, re)), once('innerM', () => BUS.inner = new T3.MeshLambertMaterial({ vertexColors: true, side: T3.DoubleSide, emissive: '#ffe9c4', emissiveIntensity: GAME.night ? .3 : .06 }))); G.add(inner); const crowd = crowdMesh(once(key + 'pp', () => saloon(t, z0, z1, axles, doors, fr, re, true)), BUS.inner); inner.add(crowd); let drv = null, stw = null; if (fr) { G.add(drv = new T3.Mesh(once(key + 'dr', () => driver(z1)), BUS.inner)); const p = new T3.Group(); p.position.set(.62, 1.375, z1 - .94); p.rotation.x = Math.PI + .607; p.add(stw = new T3.Mesh(steerGeo(), BUS.inner)); G.add(p); }
  const leaves = []; for (const d of doors) for (const e of [-1, 1]) { const o = new T3.Mesh(once('leafG', () => new T3.PlaneGeometry(.61, 2.2).rotateY(-Math.PI / 2)), once('leafM', () => lambert({ map: leafTex(), transparent: true, side: T3.DoubleSide }))); o.position.set(-WB / 2 - .004, 1.46, d + e * .31); o.userData = { z: d + e * .31, e }; G.add(o); leaves.push(o); }
  const det = new T3.Mesh(once(key + 'det', () => BD.detail(t, z0, z1, axles, doors, fr, re)), BUS.solid); det.receiveShadow = true; G.add(det);
  const mk = new T3.Mesh(once(key + 'mk', () => BD.marks(t, z0, z1, axles, doors, fr, re)), once('markM', () => new T3.MeshBasicMaterial({ vertexColors: true }))); mk.visible = false; G.add(mk);
  /* верх кузова в двух видах: с наружными зеркалами и без них — для вида из кабины, там рабочие зеркала из cabin.js */
  const topGeo = mir => once(key + (mir ? 'top' : 'topc'), () => {
    const B = new Buf(), h = WB / 2 - .3, m = t.col === 'multi', w = rgb('#f1f1ee'), dk = rgb('#24292d'), zt = sh.top; B.face(sh.roof, 0, 1, 0, w); { let p = z0; for (const a of [...axles].sort((a, b) => a - b).concat(1e9)) { const e = Math.min(a - .66, z1 - .3), q = (k, u, v) => v > u && B.face([[-k, .3, u], [k, .3, u], [k, .3, v], [-k, .3, v]], 0, -1, 0, dk); q(h, p, e); q(.58, e, Math.min(a + .66, z1 - .3)); p = a + .66; } }
    BD.roofKit(B, t, z0, zt, fr, m, w, dk); if (fr && mir) for (const s of [-1, 1]) BD.mirror(B, s, z1, t);
    return B.geo();
  }), top = add(topGeo(true), BUS.solid);
  const wh = []; for (const a of axles) for (const s of [-1, 1]) { const p = new T3.Group(); p.position.set(s * (WB / 2 - .11), .48, a); const o = new T3.Mesh(wheelGeo, BUS.solid); p.add(o); W.add(p); wh.push({ p, o, front: fr && a === axles[0] }); }
  return { stw, G, W, wh, leaves, crowd, inner, drv, det, mk, bare(c) { top.geometry = topGeo(!c); } };
}
/* конечная на табло трамвая */ BUS.dest = (m, dest) => { m.sgn = undefined; m.set('', dest.includes('Findel') ? 'Findel - Luxembourg Airport' : dest.includes('Dépôt') ? 'Luxexpo' : dest); };
BUS.make = function (type, ref, dest) {
  if (type === 'tram') { const m = TRAM.make(); m.t = m.t || { fo: 2 }; BUS.dest(m, dest); m.near = () => 0; m.lights = m.lights || (() => 0); return m; }
  BUS.solid = BUS.solid || CITY.mat.solid; const t = BUS.types[type], z1 = t.fo, z0 = z1 - t.L, root = new T3.Group(), body = new T3.Group(); root.add(body);
  const doors = t.tail ? [1.75, -2.6] : [1.75, -3.0, ...(t.col === 'region' ? [] : [z0 + 2.1])], ax = t.ax3 ? [0, -t.wb, -t.wb - t.ax3] : [0, -t.wb], a = section(t, type + 'A', z0, z1, ax, doors, t.tail ? 'front' : 0), sus = a.G; body.add(a.G, a.W); const wh = [...a.wh]; let tail = null, folds = null;
  if (t.tail) { tail = new T3.Group(); const s = section(t, type + 'T', -.7 - t.tail.L, -.7, [-.7 - t.tail.ax + .2], [-2.2], 'tail'); tail.add(s.G, s.W); a.leaves.push(...s.leaves); a.tailG = s.G; a.inner2 = s.inner; a.crowd2 = s.crowd; a.det2 = s.det; a.mk2 = s.mk; wh.push(...s.wh); root.add(tail); folds = bellows(sus, tail, s.G, z0); root.add(folds.mesh); }
  const boards = [], bd = (w, h, x, y, z, ry, tilt, small, to = sus) => { const m = new T3.Mesh(new T3.PlaneGeometry(w, h), new T3.MeshBasicMaterial()); m.position.set(x, y, z); m.rotation.set(tilt, ry, 0, 'YXZ'); m.userData.small = small; to.add(m); boards.push(m); };
  /* табло стоят внутри, за стеклом: спереди по изгибу лобового, справа и слева в боковом окне, сзади у верха стекла */
  { const zb = tail ? -.7 - t.tail.L : z0, R = REAR[t.face], y = R.y1 - .27, x = .5; bd(1.8, .32, 0, 0, 0, 0, 0, false); boards[0].geometry = once('bdF' + t.fo, () => { const g = new T3.PlaneGeometry(1.8, .32, 14, 2), p = g.attributes.position, P = BD.facePt(z1); for (let i = 0; i < p.count; i++) p.setXYZ(i, ...P(p.getX(i), p.getY(i) + 2.625, -.05)); return g; });
    bd(1, .25, -WB / 2 + .035, 2.407, boardR(z0, z1), -Math.PI / 2, 0, true); bd(.46, .25, WB / 2 - .035, 2.407, boardL(z0, z1), Math.PI / 2, 0, 'n'); bd(.56, .3, x, y, zb + rakeR(y, t.face) + bowR(x) + .09, Math.PI, 0, 'n', tail ? a.tailG : sus); }
  const lights = new T3.Mesh(once('lights' + t.face, () => { const B = new Buf(), P = BD.facePt(0); for (const s of [-1, 1]) for (const [x, y, r] of (BD.HEAD[t.face] || BD.HEAD.manto).l) BD.disc(B, P(s * x, y, .062), r * .92, 1, [255, 250, 225], 12); return B.geo(); }), once('lightM', () => new T3.MeshBasicMaterial({ color: '#fff4d2' }))); lights.position.z = z1; { let on = false; Object.defineProperty(lights, 'visible', { get: () => on, set(v) { on = !!v; a.mk.visible = on; if (a.mk2) a.mk2.visible = on; } }); } sus.add(lights); // габариты включаются вместе с фарами
  const wg = k => once(`wp${t.face}${z1}_${k}`, () => wiperGeo(z1, t.face, k / WIPE_N)), wip = new T3.Mesh(wg(0), BUS.solid); wip.castShadow = false; sus.add(wip); let wt = 0;
  const zr = (tail ? -.7 - t.tail.L : z0) - .03, lamp = (k, c, X, Y0, Z, w, hh) => { const o = new T3.Mesh(once(k, () => { const B = new Buf(); for (const x of X) B.box(x, Y0, 0, w, hh, .05, [255, 255, 255]); return B.geo(); }), once('lm' + c, () => new T3.MeshBasicMaterial({ color: c }))); o.position.z = Z; o.visible = false; return o; }, ry = t.face === 'ivaro' ? 1.35 : 1.3, brake = lamp('br' + ry, '#ff2a2a', [-1.12, 1.12], ry, zr + .07, .16, .32), tl = lamp('tl', '#ffa21f', [1.12], 1.04, zr + .07, .16, .17), tr = lamp('tr', '#ffa21f', [-1.12], 1.04, zr + .07, .16, .17), fl = lamp('fl' + t.face, '#ffa21f', [1.16], (BD.HEAD[t.face] || BD.HEAD.manto).t, z1 - .1, .12, .1), frr = lamp('frr' + t.face, '#ffa21f', [-1.16], (BD.HEAD[t.face] || BD.HEAD.manto).t, z1 - .1, .12, .1); (tail ? a.tailG : sus).add(brake, tl, tr); sus.add(fl, frr);
  const bus = { type, t, root, body, sus, sec: a, tail, door: 0, doorTo: 0, sr: 0, sp: 0, pv: 0, py: null, brake,
    /* двери 0..1, близко ли камера */
    doors(k) { for (let i = 0; i < a.leaves.length / 2; i++) this.part(i, k); },
    /* одна дверь, i от передней. in — внутрь: средний край створки скользит вдоль борта к стойке, другой край уходит в салон, открытая створка стоит поперёк у стойки.
       arc — наружу: створка на рычагах описывает дугу и встаёт вдоль борта. out — наружу: отходит от борта и едет вдоль него */
    part(i, k) { const T = (t.door || [])[i] || 'out', X = -WB / 2 - .004, u = k * k * (3 - 2 * k); for (const o of a.leaves.slice(i * 2, i * 2 + 2)) { const { z, e } = o.userData; o.rotation.y = 0;
      if (T === 'in') { const v = u * 1.52; o.position.x = X + Math.sin(v) * .305 - u * .07; o.position.z = z + e * (.305 - .05 * u) - e * Math.cos(v) * .305; o.rotation.y = e * v; }
      else if (T === 'arc') { const v = u * Math.PI; o.position.x = X - .1 * u - Math.sin(v) * .3; o.position.z = z + e * (1 - Math.cos(v)) * .305; }
      else { const q = Math.min(1, k * 4), w = Math.max(0, (k - .15) / .85); o.position.x = X - q * .07; o.position.z = z + e * w * .58; } } },
    wipe(on, dt) { if (!on && !wt) return; wt += dt / 1.7; if (wt >= 1) wt = on ? wt - 1 : 0; this.wk = .5 - .5 * Math.cos(wt * 6.2832); wip.geometry = wg(Math.round(this.wk * WIPE_N)); },
    near(v, cab) { wip.visible = v; a.drv.visible = v && !cab; if (!!cab !== this.cabbed) { this.cabbed = !!cab; a.bare(!!cab); } a.stw.visible = v; a.inner.visible = v; if (a.inner2) a.inner2.visible = v; /* мелкие детали и подробные колёса — только рядом с камерой */ const c = v && (root.parent !== GAME.s || GAME.cam.position.distanceToSquared(body.position) < 4900); if (c !== this.fine) { this.fine = c; a.det.visible = c; if (a.det2) a.det2.visible = c; for (const w of wh) w.o.geometry = c ? BD.wheelFine() : wheelGeo; } },  folds, wh, boards, lights, z0, joint: z0 - .35, riders(n) { if (n === this.rdn) return; this.rdn = n; n -= a.crowd.userData.show(n); if (a.crowd2) a.crowd2.userData.show(n); }, set(r, d) { this.rt = [r, d]; boards.forEach(m => { const k = `bd${type}${r}${d}${m.userData.small}`; m.material.map = once(k, () => BUS.board(t, r, d, m.userData.small)); m.material.needsUpdate = true; }); }, roll: 0,
    /* f — передняя ось, r — задняя ось [x,y,z]; q — ось прицепа */
    place(f, r, q, ds, steer = 0) { const yaw = Math.atan2(f[0] - r[0], f[2] - r[2]), L = Math.hypot(f[0] - r[0], f[2] - r[2]), pit = -Math.atan2(f[1] - r[1], L); body.position.set(f[0], f[1], f[2]); body.rotation.set(pit, yaw, 0, 'YXZ');
      const dt = GAME.dt || .016, v = ds / dt, w8 = this.py === null ? 0 : wrap(yaw - this.py) / dt; this.py = yaw; const acc = clamp((v - this.pv) / dt, -4, 3); this.pv = v; this.sr = damp(this.sr, clamp(v * w8 * .008, -.05, .05), 4, dt); this.sp = damp(this.sp, clamp(acc * -.011, -.024, .036), 4, dt); /* разгон — нос вверх, тормоз — нос вниз; качаемся вокруг середины базы */ sus.rotation.set(this.sp, 0, this.sr); sus.position.y = -Math.sin(this.sp) * t.wb / 2; if (a.tailG) a.tailG.rotation.z = this.sr;
      if (this.door !== this.doorTo) { this.door = clamp(this.door + Math.sign(this.doorTo - this.door) * dt / 1.1, 0, 1); this.doors(this.door); }
      this.dec = damp(this.dec || 0, (this.brk ?? (acc < -.35 || v < .05)) ? 1 : 0, 12, dt); brake.visible = this.dec > .5; const bl = performance.now() % 700 < 380; this.tn = damp(this.tn || 0, steer, 3, dt); { const I = this.ind || 0; tl.visible = fl.visible = bl && I > 0; tr.visible = frr.visible = bl && (I < 0 || I === 2); }
      this.yaw = yaw; if (tail) { const jx = f[0] + Math.sin(yaw) * this.joint, jz = f[2] + Math.cos(yaw) * this.joint, jy = f[1] - Math.sin(-pit) * -this.joint * 1, ty = Math.atan2(jx - q[0], jz - q[2]), tl = Math.hypot(jx - q[0], jz - q[2]), tp = -Math.atan2(jy - q[1], tl); tail.position.set(jx, jy, jz); tail.rotation.set(tp, ty, 0, 'YXZ'); this.tyaw = ty; folds.fit(); }
      this.roll += ds / .48; for (const w of wh) { w.o.rotation.x = this.roll; if (w.front) w.p.rotation.y = steer; } if (a.stw) a.stw.rotation.z = steer * 9; /* руль: чуть больше оборота в каждую сторону */ } };
  bus.set(ref, dest); return bus;
};

/* ---------- поезда ---------- */
const TRAIN = { kinds: [{ n: 'Двухэтажный поезд', len: 25, cars: 4, h: 4.4, c: ['#f2f3f2', '#c8202c', '#dfe2e2'], dd: true }, { n: 'Региональный поезд', len: 27, cars: 3, h: 4.2, c: ['#d5d8d9', '#a81e2a', '#8f979b'], dd: true }] };
TRAIN.make = function (k) {
  const t = TRAIN.kinds[k], W = 2.8, cars = [], g = new T3.Group(); for (let i = 0; i < t.cars; i++) {
    const head = i === 0 ? 1 : i === t.cars - 1 ? -1 : 0, key = `tr${k}_${head}`, m = new T3.Mesh(once(key, () => { const B = new Buf(), L = t.len - .5, h = t.h, w = rgb(t.c[0]), r = rgb(t.c[1]), dk = [22, 28, 34], gr = [70, 74, 78], b = .75, nose = head ? 3.2 : 0, zs = head > 0 ? [-L / 2, L / 2 - nose] : head < 0 ? [-L / 2 + nose, L / 2] : [-L / 2, L / 2], [z0, z1] = zs, q = (y0, y1, c, off = 0, a = z0, e = z1) => { for (const s of [-1, 1]) B.face([[s * (W / 2 + off), y0, a], [s * (W / 2 + off), y0, e], [s * (W / 2 + off), y1, e], [s * (W / 2 + off), y1, a]], s, 0, 0, c); };
      q(b, h - .4, w); q(b, b + .3, r, .01); q(b + .75, b + 1.45, dk, .015, z0 + 1, z1 - 1); q(b + 2.2, b + 2.9, dk, .015, z0 + 1, z1 - 1); for (let z = z0 + 5; z < z1 - 3; z += 8) q(b + .05, b + 2.1, r, .025, z, z + 1.5); for (const s of [-1, 1]) B.face([[s * W / 2, h - .4, z0], [s * W / 2, h - .4, z1], [s * (W / 2 - .5), h, z1], [s * (W / 2 - .5), h, z0]], s, 1, 0, rgb(t.c[2])); B.face([[-W / 2 + .5, h, z0], [W / 2 - .5, h, z0], [W / 2 - .5, h, z1], [-W / 2 + .5, h, z1]], 0, 1, 0, rgb(t.c[2]));
      if (head) { const d = head, a = d > 0 ? z1 : z0, e = a + d * nose, P = (s, y, z) => [s * W / 2 * (z === e ? .72 : 1), y, z]; for (const s of [-1, 1]) { B.face([P(s, b, a), P(s, b, e), P(s, 1.9, e), P(s, h - .4, a)], s, .1, d * .3, r); } B.face([P(-1, b, e), P(1, b, e), P(1, 1.9, e), P(-1, 1.9, e)], 0, 0, d, r); B.face([P(-1, 1.9, e), P(1, 1.9, e), P(1, h - .4, a), P(-1, h - .4, a)], 0, 1, d, dk); B.face([[-W / 2, h - .4, a], [W / 2, h - .4, a], [W / 2 - .5, h, a], [-W / 2 + .5, h, a]], 0, 1, d, w); { const Q = (x, v, o) => [x, lerp(1.9, h - .4, v) + o * .84, lerp(e, a, v) + d * o * .54], ink = [16, 18, 20], mt = [92, 99, 104]; for (const s of [-1, 1]) { const u = s * .5, x = s * .92; B.beam(Q(x, .1, .03), Q(x * 1.12, .62, .03), .035, ink); B.beam(Q(x, .12, .07), Q(x * 1.11, .6, .07), .05, mt); B.beam(Q(u, .03, .08), Q(x * 1.06, .36, .12), .06, ink); B.beam(Q(u - s * .13, .03, .07), Q(x * 1.02, .33, .11), .035, mt); B.box(...Q(u, .03, .05), .16, .12, .16, mt); } } for (const s of [-1, 1]) B.box(s * .75, 1.35, e + d * .03, .4, .22, .06, d > 0 ? [255, 250, 220] : [230, 40, 40]); }
      B.box(0, .45, z0 + 4, 2.3, .8, 3, gr); B.box(0, .45, z1 - 4, 2.3, .8, 3, gr); if (!head || head > 0) { B.beam([0, h, -2], [0, h + .9, -1], .1, gr); B.beam([0, h + .9, -1], [0, h + 1.7, -2], .1, gr); B.box(0, h + 1.72, -2, 1.6, .06, .2, gr); } return B.geo(); }), CITY.mat.solid); m.castShadow = true; g.add(m); cars.push(m); }
  return { g, cars, t };
};
