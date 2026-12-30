/* Расписание трамвая и табло на остановках. Минуты считаются от настоящего места каждого трамвая, и твоего тоже */
'use strict';
const TIMES = { DWELL: 9, B: [], clock: 0 };
/* проезд линии от начала до конца по тем же правилам, что у трамваев в игре: T — время в точке, V — скорость, A и D — прибытие и отправление */
TIMES.run = function (r) {
  if (r.tt) return r.tt; const T = new Float32Array(r.n), V = new Float32Array(r.n), A = [], D = [], dt = .05, end = (r.n - 1) * r.ds; let s = 0, v = 0, t = 0, k = 0, i = 0;
  while (s < end - 2.1 && t < 9000) { while (i < r.n && i * r.ds <= s) { T[i] = t; V[i++] = v; } let lim = GAME.soft(r)[Math.min(r.n - 1, s / r.ds | 0)]; const st = k < r.stops.length ? Math.min(r.stops[k][0] * r.ds, end - 2) : Infinity, d = st - s; if (d < 340) lim = Math.min(lim, Math.max(.12, Math.sqrt(Math.max(0, 1.5 * d)))); if (d < .05) { A[k] = t; t += TIMES.DWELL; D[k++] = t; v = 0; s = st; while (i < r.n && i * r.ds <= s) { T[i] = A[k - 1]; V[i++] = 0; } if (s >= end - 4) break; continue; } v = v < lim ? Math.min(lim, v + 1.05 * dt) : Math.max(lim, v - 3 * dt); s += Math.max(v, .05) * dt; t += dt; }
  while (i < r.n) { T[i] = t; V[i++] = v; } while (k < r.stops.length) { A[k] = t; D[k++] = t + TIMES.DWELL; } return r.tt = { T, V, A, D, total: Math.max(t, D[D.length - 1] || 0) };
};
/* где трамвай «по времени»: сколько секунд от начала линии он уже отработал */
TIMES.now = function (b) {
  const r = b.r, q = TIMES.run(r), f = clamp(b.s / r.ds, 0, r.n - 1.001), i = f | 0, C = b.me && GAME.tc; if (b.stop >= 0 && !C && b.wait > 0) return q.D[b.stop] - b.wait;
  if (C && b.stop >= 0 && Math.abs(r.stops[b.stop][0] * r.ds - b.s) < 9 && Math.abs(b.v) < .05) return C.doorL || C.doorR || C.done ? q.D[b.stop] - Math.max(1, 8 - GAME.dwell) : q.A[b.stop];
  let j = -1; for (let k = 0; k < r.stops.length && r.stops[k][0] * r.ds <= b.s + .7; k++) j = k; let t = lerp(q.T[i], q.T[i + 1], f - i); if (j >= 0 && t < q.D[j]) t = q.D[j]; const u = q.V[i], v = Math.max(0, b.v); if (u > v + .3) t -= (u - v) ** 2 / (2.1 * u); return t;
};
TIMES.dest = r => r === TRAFFIC.in ? 'Luxexpo' : r.b.includes('Findel') ? 'Findel - Luxembourg Airport' : r.b.includes('Dépôt') ? 'Luxexpo' : r.b.split(', ').pop();
/* куда трамвай поедет после конечной: решаем заранее, чтобы табло не обманывало */
TIMES.next = b => { if (b.nxOf !== b.r) { b.nxOf = b.r; const r = b.r; b.nx = MAP.routes[r.back] || r; if (r === TRAFFIC.out || r.ref === 'T1' && r.b.includes('Stadion') && TRAFFIC.in && Math.random() < .3) b.nx = TRAFFIC.in || b.nx; } return b.nx; };
TIMES.init = function (scene) {
  TIMES.clock = (d => d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds())(new Date()); const T = MAP.routes.filter(r => r.ref === 'T1'); for (const h of HUBS.stops) h.on = [];
  for (const r of T) r.stops.forEach((s, j) => { let best = null, bd = 90; for (const h of HUBS.stops) { const d = Math.hypot(h.x - r.x[s[0]], h.z - r.z[s[0]]); if (h.name === s[1] && d < bd) { bd = d; best = h; } } if (best) best.on.push([r, j]); });
  for (const r of T) if (r.stops[0][0] * r.ds < 60) for (const h of HUBS.stops) if (h.name === r.stops[0][1] && Math.hypot(h.x - r.x[r.stops[0][0]], h.z - r.z[r.stops[0][0]]) < 90 && !h.on.some(q => q[0] === r)) h.on.push([r, 0]);   // на конечной обе платформы показывают отправление
  const P = new Buf(); for (const h of HUBS.stops) { const s = Math.sin(h.a), c = Math.cos(h.a); for (const [t, o] of [[-4, 3.55], [-6.4, 3.55], [-4, 3], [-15, 3.55], [-34, 3.55], [-2, 4.2]]) { const D = h.pt && h.pt(t, o), x = D ? D[0] : h.x + s * t - c * h.sd * o, z = D ? D[2] : h.z + c * t + s * h.sd * o; if (MAP.buildingAt(x, z) >= 0 || MAP.roadsAt(x, z, .15).some(q => MAP.wayCls[q.w] < 7 || MAP.wayCls[q.w] === 10)) continue; h.bx = x; h.bz = z; h.by = D && h.free(t) ? D[1] : MAP.surface(x, z, h.y).y + .1; break; } if (h.bx === undefined) continue; const dk = [30, 34, 38]; P.box(h.bx, h.by + 1.75, h.bz, .13, 3.5, .13, dk, h.a); P.box(h.bx, h.by + 3.05, h.bz, 2.5, .86, .2, dk, h.a); }
  const post = new T3.Mesh(P.geo(), CITY.mat.solid); post.castShadow = true; scene.add(post);
  for (let k = 0; k < 6; k++) { const c = document.createElement('canvas'); c.width = 768; c.height = 240; const tx = new T3.CanvasTexture(c); tx.colorSpace = T3.SRGBColorSpace; tx.anisotropy = 4; const G = new T3.Group(), m = new T3.MeshBasicMaterial({ map: tx }); for (const q of [0, Math.PI]) { const o = new T3.Mesh(new T3.PlaneGeometry(2.4, .75), m); o.position.z = q ? -.106 : .106; o.rotation.y = q; G.add(o); } G.visible = false; scene.add(G); TIMES.B.push({ G, c, tx, h: null, txt: '' }); }
};
/* ближайшие прибытия на остановку: [секунды, куда, трамвай] */
TIMES.at = function (h) {
  const L = [], add = (b, t0, r) => { for (const [q, j] of h.on) if (q === r) { const Q = TIMES.run(r); if (j === r.stops.length - 1 && r !== TRAFFIC.in) continue; if (r === b.r && t0.own && (b.stop < 0 || j < b.stop)) continue; const e = Q.A[j] - t0.t; L.push([Math.max(0, e), TIMES.dest(r), b]); } };
  for (const b of GAME.buses) if (b.type === 'tram') { const n = TIMES.now(b), q = TIMES.run(b.r), x = TIMES.next(b), X = TIMES.run(x), s = 46 / x.ds | 0; add(b, { t: n, own: true }, b.r); add(b, { t: X.T[s] - X.V[s] / 2.1 - (q.total - n), own: false }, x); }
  return L.sort((a, b) => a[0] - b[0]);
};
TIMES.min = s => s < 30 ? '< 1 min' : Math.round(s / 60) + ' min';
TIMES.update = function (dt, x, z) {
  if ((TIMES.clock += dt) >= 86400) { TIMES.clock -= 86400; for (const b of GAME.buses) if (b.t0 !== undefined) b.t0 -= 86400; if (JOB.run) JOB.run.day -= 86400; } if ((TIMES.k = (TIMES.k || 0) - dt) > 0) return; TIMES.k = .5;
  const near = HUBS.stops.filter(h => h.bx !== undefined).map(h => [Math.hypot(h.bx - x, h.bz - z), h]).filter(q => q[0] < 260).sort((a, b) => a[0] - b[0]).slice(0, TIMES.B.length).map(q => q[1]); for (const b of TIMES.B) if (b.h && !near.includes(b.h)) { b.h = null; b.G.visible = false; }
  for (const h of near) { let b = TIMES.B.find(q => q.h === h); if (!b) { b = TIMES.B.find(q => !q.h); b.h = h; b.G.visible = true; b.G.position.set(h.bx, h.by + 3.05, h.bz); b.G.rotation.y = h.a; b.txt = ''; } const L = TIMES.at(h).slice(0, 2), txt = L.map(q => q[1] + '|' + TIMES.min(q[0])).join('\n'); if (txt === b.txt) continue; b.txt = txt; const g = b.c.getContext('2d'), W = 768, H = 240; g.fillStyle = '#07090a'; g.fillRect(0, 0, W, H); g.textBaseline = 'middle'; const F = 'px "Arial Narrow", Arial, sans-serif';
    g.fillStyle = '#ffb12e'; txt.split('\n').forEach((l, i) => { if (!l) return; const [d, m] = l.split('|'), y = 68 + i * 104; g.font = '700 66' + F; g.textAlign = 'right'; g.fillText(m, W - 20, y); const w = W - 60 - g.measureText(m).width; g.textAlign = 'left'; g.font = '700 62' + F; const k = Math.min(1, w / g.measureText(d).width); g.save(); g.translate(20, y); g.scale(k, 1); g.fillText(d, 0, 0); g.restore(); }); b.tx.needsUpdate = true; }
};
/* твоё расписание: план по остановкам и отклонение от него */
TIMES.plan = (b, wait = 25) => { const q = TIMES.run(b.r), s = b.s / b.r.ds | 0; b.t0 = TIMES.clock + wait - (q.T[s] - q.V[s] / 2.1); b.planOf = b.r; };
TIMES.hm = s => { s = (Math.round(s) % 86400 + 86400) % 86400; return [s / 3600 | 0, (s / 60 | 0) % 60, s % 60].map(v => String(v).padStart(2, '0')).join(':'); };
TIMES.line = function (b) { if (b.planOf !== b.r) TIMES.plan(b, 30); if (b.stop < 0) return ''; const q = TIMES.run(b.r), late = Math.round(TIMES.clock - b.t0 - TIMES.now(b)), a = Math.abs(late), m = (a / 60 | 0) + ':' + String(a % 60).padStart(2, '0'); return ` · ${t('plan')} ${TIMES.hm(b.t0 + q.A[b.stop])} · ${a < 15 ? t('onTime') : (late > 0 ? t('late') : t('early')) + m}`; };
/* для экрана в кабине */
TIMES.cab = b => { if (b.planOf !== b.r) TIMES.plan(b, 30); const q = TIMES.run(b.r); return { plan: b.stop < 0 ? '' : TIMES.hm(b.t0 + q.A[b.stop]), late: Math.round(TIMES.clock - b.t0 - TIMES.now(b)), dest: TIMES.dest(b.r) }; };
