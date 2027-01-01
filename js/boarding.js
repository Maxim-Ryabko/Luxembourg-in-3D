/* Посадка и высадка. На остановке при открытых дверях часть людей выходит из трамвая или автобуса, часть ждущих заходит: сначала выходят, потом заходят.
   Люди те же, что в people.js: q.act — человек занят посадкой, шаг за него делает PEOPLE.act.
   Пока человек стоит в дверях, они не закрываются и транспорт не едет, но не дольше HOLD секунд. */
'use strict';
const BOARDING = (() => {
const HOLD = 6, FAR = 130, HW = 1.325, S = new Map(), rnd = (a, b) => a + (b - a) * Math.random(), MSG = { en: 'Someone is in the doorway', lb: 'Et steet een an der Dier', ru: 'В дверях человек' };
const stats = { in: 0, out: 0, back: 0, held: 0, forced: 0 }; let P3 = null;
/* двери, которые сейчас открыты: место порога, наружу O, вперёд F */
function doors(v, tram, sd) {
  P3 = P3 || new T3.Vector3(); const L = [], add = (G, x, y, z, flip, i) => { G.updateWorldMatrix(true, false); P3.set(x, y, z).applyMatrix4(G.matrixWorld); const e = G.matrixWorld.elements, l = Math.hypot(e[8], e[10]) || 1, k = flip ? -1 : 1, fx = e[8] / l * k, fz = e[10] / l * k; L.push({ i, x: P3.x - fz * sd * (tram ? HW : 0), y: P3.y, z: P3.z + fx * sd * (tram ? HW : 0), ox: -fz * sd, oz: fx * sd, fx, fz, wide: tram ? 1.1 : .55, out: 0, tm: 0, q: 0 }); };
  const m = v.m; if (tram) m.secs.forEach((G, i) => { if (!G.children.some(c => c.userData.d)) return; for (const z of i === 0 || i === 6 ? [m.t.fo - 4.76] : [1.77, -1.77]) add(G, 0, .42, z, i === 6, i); });
  else for (let i = 0, A = m.sec.leaves; i < A.length / 2; i++) { const a = A[i * 2], z = (a.userData.z + A[i * 2 + 1].userData.z) / 2; let G = a.parent; add(G, -1.275, .36, z, false, i); }
  return L;
}
const at2 = (d, u, w, y) => ({ x: d.x + d.fx * u + d.ox * w, y, z: d.z + d.fz * u + d.oz * w });
const spotOf = (x, z, a, tram, sd) => { let b = 14, s = null; for (const q of PEOPLE.spots() || []) { if (!q.deck !== !tram || tram && q.sd !== sd) continue; const d = Math.hypot(q.x - x, q.z - z); if (d < b && Math.cos(q.a - a) > .5) { b = d; s = q; } } return s; };
/* состояние дверей: хотят ли быть открыты и открылись ли */
function look(v) {
  const m = v.m; if (!m) return null; if (v.type === 'tram') { const C = v.me && GAME.tc, sd = v.me ? C.doorL ? -1 : C.doorR ? 1 : 0 : v.op ? v.sd || 1 : 0; return { tram: true, sd, want: !!sd && Math.abs(v.v) < .05, k: Math.max(m.open.right, m.open.left), open: !!sd && (sd > 0 ? m.open.right : m.open.left) > .9 }; }
  if (!DOORS.count(m)) return null; const w = m.doorTo > .5 && Math.abs(v.v) < .3; let k = 0; for (let i = DOORS.count(m); i--;) k = Math.max(k, DOORS.state(m, i)); return { tram: false, sd: 1, want: w, k, open: w && k > .9 };
}
/* сколько людей в салоне у игрока: на рейсе считает job.js, иначе v.load; на миссиях автобус полный */
const load = v => v === GAME.player ? JOB.run ? JOB.run.pax : typeof MISSION !== 'undefined' && MISSION.run ? 40 : v.load || 0 : v.load || 0, off = v => typeof BOARD !== 'undefined' && BOARD.closed(v);
const riders = v => { const s = S.get(v); return Math.max(0, load(v) + (s && !(v === GAME.player && JOB.run) ? s.nin - s.nout : 0)); };
/* табло «без пассажиров» включили при открытых дверях: кто шёл к дверям, возвращается, остальные выходят */
function clear(s) { s.shut = true; let n = riders(s.v); for (const q of PEOPLE.list) if (!q.dead && q.act && q.act.s === s) { if (q.act.ph === 'go' || q.act.ph === 'turn') home(q); else if (q.act.ph === 'stay') n--; } s.tin = s.nin; if (!PEOPLE.dens() || v0(s)) return; for (n = Math.min(40, n); n-- > 0;) stay(s, s.D[Math.random() * s.D.length | 0]); }
const v0 = s => s.v === GAME.player && JOB.run && JOB.run.ready;
function begin(v, k) {
  const mine = v.me || v === GAME.player, D = doors(v, k.tram, k.sd).filter(d => k.tram || !v.m.doorSel || v.m.doorSel[d.i]), f = D[0]; if (!f) return null;
  const s = { v, k, mine, D, tin: 0, tout: 0, nin: 0, nout: 0, /* собираются зайти и выйти; уже зашли и вышли */ t: 0, held: 0, close: false, spot: spotOf(k.tram ? v.x : f.x, k.tram ? v.z : f.z, Math.atan2(f.fx, f.fz), k.tram, k.sd) }; if (!s.spot) return s; const h = s.spot.deck;
  for (const d of D) { const o = at2(d, 0, .7, 0); if (!k.tram && MAP.buildingAt(o.x, o.z) >= 0) { d.bad = true; continue; } if (h) { const t = (o.x - h.x) * Math.sin(h.a) + (o.z - h.z) * Math.cos(h.a); d.yo = h.pt ? h.pt(t, 1.9)[1] : d.y; d.bad = h.runs ? !h.runs.some(e => t > e[0] + .6 && t < e[1] - .6) : PEOPLE.check(o.x, o.z, d.y, -1, .1) === 1; } else { const y = MAP.surface(o.x, o.z, d.y - .3).y; d.yo = y + PEOPLE.lift(o.x, o.z, y); d.bad = Math.abs(d.yo - d.y) > .9; } }
  s.D = D.filter(d => !d.bad); if (!s.D.length) { s.spot = null; return s; }
  // сколько выходит и заходит: на своём рейсе столько, сколько считает job.js
  const R = v === GAME.player && JOB.run && JOB.run.dwell ? JOB.run : null, n = v.r && v.r.stops.length, shut = mine && off(v), /* на табло «без пассажиров»: все выходят, никто не заходит */ last = shut || (R ? R.next === R.last : n && v.stop === n - 1), first = !R && v.stop === 0, dens = PEOPLE.dens(), max = k.tram ? v.me ? 20 : 10 : 6;
  s.shut = shut; s.last = last; let out = shut || last && mine ? Math.min(load(v), 40) : R ? Math.min(R.out, 30) : first ? 0 : Math.round(rnd(k.tram ? 2 : 0, last ? max + 2 : Math.min(max, 12) * .8) * Math.min(1, dens * 1.4)), inn = last ? 0 : R ? R.in : max; if (mine) out = Math.min(out, load(v)); if (!dens) out = 0;
  for (let i = 0; i < out; i++) stay(s, s.D[Math.random() * s.D.length | 0]);
  const reach = mine ? 15 : 8, L = PEOPLE.places(s.spot).map(t => t.on).filter(q => q && !q.dead && !q.act && !q.walk && !q.kid).map(q => { let b = reach, e = null; for (const d of s.D) { const r = Math.hypot(d.x - q.x, d.z - q.z) + d.q * .8; if (r < b) { b = r; e = d; } } return e && Math.random() < (R ? 1 : .8) ? (e.q++, [b, q, e]) : null; }).filter(Boolean).sort((a, b) => a[0] - b[0]).slice(0, inn);
  s.tin = L.length; for (const d of s.D) d.q = 0; for (const [, q, d] of L) { const j = d.q++, u = (j % 2 ? 1 : -1) * 1.0, w = .55 + (j >> 1) * .6, u0 = (q.x - d.x) * d.fx + (q.z - d.z) * d.fz; q.pose = 0; PEOPLE.paint(q); q.act = { s, d, ph: 'go', home: q.spot, u, w: 9, late: rnd(0, .5), pts: Math.abs(u0) > 2 ? [at2(d, u0 - Math.sign(u0) * .6, .75, d.yo), at2(d, u, w, d.yo)] : [at2(d, u, w, d.yo)] }; }
  return s;
}
/* пассажиры стоят в салоне у дверей, пока двери ещё закрыты, и выходят по одному */
const inside = d => ({ u: rnd(-d.wide, d.wide), w: -rnd(.95, 1.7) });
function stay(s, d) { const e = inside(d), p = at2(d, e.u, e.w, d.y), q = PEOPLE.born(p.x, p.y, p.z, Math.atan2(d.ox, d.oz)); if (!q) return; PEOPLE.dress(q, false); q.pose = 0; q.grow = 1; PEOPLE.paint(q); d.out++; q.act = { s, d, ph: 'stay', w: e.w, u: 0, late: 0, pts: [] }; s.tout++; }
function letOut(d, q) { const u = rnd(-.25, .25); d.out--; Object.assign(q.act, { ph: 'out', pts: [at2(d, u, -.75, d.y), at2(d, u, -.05, d.y), at2(d, u, .55, d.yo), at2(d, rnd(-.8, .8), rnd(.8, 1.2), d.yo)] }); stats.out++; q.act.s.nout++; }
/* вышел: на ближайший тротуар, а если к нему прямо не пройти, остаётся на платформе ждать */
function away(q, s) { q.act = null; if (PEOPLE.release(q)) return; const L = PEOPLE.places(s.spot).filter(t => !t.on); if (L.length) { const t = L[Math.random() * L.length | 0]; q.spot = t; t.on = q; q.act = { s, d: null, ph: 'home', w: 9, late: 0, pts: [t] }; } else q.gone = true; }
const home = q => { const a = q.act; a.ph = 'home'; a.w = 9; a.pts = [a.home]; stats.back++; };
/* шаг человека, вызывает people.js */
PEOPLE.act = (q, dt) => {
  const a = q.act, d = a.d; q.go = 0; if ((a.late -= dt) > 0) return; const face = (x, z) => { let e = Math.atan2(x, z) - q.a; e = Math.atan2(Math.sin(e), Math.cos(e)); q.a += e * (1 - Math.exp(-8 * dt)); };
  if (a.ph === 'stay' || a.ph === 'sit') return; if (a.ph === 'turn') { face(-d.ox - d.fx * a.u, -d.oz - d.fz * a.u); return; }
  const p = a.pts[0]; if (!p) return; const dx = p.x - q.x, dz = p.z - q.z, l = Math.hypot(dx, dz), st = Math.min(l, Math.max(1.25, q.speed) * dt); if (l > .02) { q.x += dx / l * st; q.z += dz / l * st; q.y += (p.y - q.y) * st / l; face(dx, dz); q.go = st; }
  if (d && a.ph !== 'home') a.w = (q.x - d.x) * d.ox + (q.z - d.z) * d.oz; if (l - st > .04) return; q.y = p.y; a.pts.shift(); if (a.pts.length) return;
  if (a.ph === 'go') a.ph = 'turn'; else if (a.ph === 'in') { a.ph = 'sit'; stats.in++; } else if (a.ph === 'out') a.done = 'out'; else a.done = 'home';
};
const inDoor = q => q.act && (q.act.ph === 'in' || q.act.ph === 'out') && q.act.w < .5 && q.act.w > -.55, block = v => PEOPLE.list.some(q => !q.dead && q.act && q.act.s.v === v && inDoor(q));
const best = (d, ph) => { let b = null; for (const q of PEOPLE.list) if (!q.dead && q.act && q.act.d === d && q.act.ph === ph && (!b || Math.abs(q.act.w) < Math.abs(b.act.w))) b = q; return b; };
function update(dt, x, z) {
  if (!PEOPLE.ready) return; const near = v => v && v.m && Math.hypot(v.x - x, v.z - z) < FAR, on = GAME.mode !== 'fly' && GAME.mode !== 'menu', L = GAME.player ? [...GAME.buses, GAME.player] : GAME.buses;
  for (const v of L) { if (!near(v)) continue; const k = look(v); let s = S.get(v); if (!k) continue; if (!s) { if (on && k.want && k.k > .02) { s = begin(v, k); if (s) S.set(v, s); } continue; }
    s.t += dt; s.ready = k.open; if (s.mine && !s.shut && s.spot && k.open && !s.over && off(v)) clear(s); if (!k.want || k.sd !== s.k.sd) s.over = true; if (!s.mine && v.wait < 3.4) s.close = true; if (!s.mine && !s.over && v.wait > 0 && v.wait < 2.4 && s.held < HOLD && block(v)) { v.wait += dt; s.held += dt; stats.held += dt; }
    if (s.over && (k.k < .05 || Math.abs(v.v) > .3 || k.want && k.sd !== s.k.sd)) s.end = true; }
  for (const [v, s] of S) if (!near(v) || !L.includes(v)) s.over = s.end = true;
  for (const s of S.values()) if (s.ready && !s.over && !s.close && s.spot) for (const d of s.D) { if ((d.tm -= dt) > 0) continue; let b = best(d, 'stay'); if (b) { letOut(d, b); d.tm = best(d, 'stay') ? rnd(.75, 1.1) : 1.5; continue; }
    if (b = best(d, 'turn')) { const a = b.act, u = a.u * .28, e = inside(d); a.ph = 'in'; s.nin++; if (b.spot) { b.spot.on = null; b.spot = null; } a.pts = [at2(d, u, .45, d.yo), at2(d, u, -.05, d.y), at2(d, u, -.8, d.y), at2(d, e.u, e.w, d.y)]; d.tm = rnd(.8, 1.1); } }
  for (const q of PEOPLE.list) { const a = q.act; if (!a || q.dead) continue; const s = a.s, gone = s.over || s.close;
    if (a.done === 'out') away(q, s); else if (a.done === 'home') { q.act = null; q.walk = false; q.wait = 1; if (!q.spot) q.gone = true; } else if (gone && (a.ph === 'go' || a.ph === 'turn')) home(q); else if (s.over && late(q)) { s.nin--; if (q.spot) home(q); else { stats.back++; away(q, s); } }
    else if (s.end && a.ph !== 'home' && !(a.ph === 'out' && a.w > .5)) { if (inDoor(q)) stats.forced++; if (a.ph === 'in' && a.w > .2) { s.nin--; away(q, s); } else { q.act = null; PEOPLE.kill(q); } } }
  for (const [v, s] of S) if (s.end) { S.delete(v); if (s.mine) v.load = s.shut && !PEOPLE.dens() ? 0 : PEOPLE.dens() ? Math.max(0, (v.load || 0) + s.nin - s.nout) : s.last ? 0 : Math.max(0, (v.load || 0) + Math.round(rnd(2, 8) - rnd(0, 3))); }
}
/* игрок закрывает двери: если в них человек, они закроются сами, когда он пройдёт */
const pend = { v: null, t: 0, side: '' };
function guard(dt) {
  const b = GAME.ride && GAME.ride.me ? GAME.ride : null, p = GAME.player, v = b || p, s = v && S.get(v); if (!s || !s.mine) { pend.v = null; return; }
  const C = b && GAME.tc, shut = b ? !C.doorL && !C.doorR : !(p.m.doorTo > .5); if (shut && !s.over && s.held < HOLD && block(v)) { if (pend.v !== v) { pend.v = v; pend.t = 0; s.close = true; GAME.toast(MSG[LANG] || MSG.en); } if (b) C[s.k.sd < 0 ? 'doorL' : 'doorR'] = true; else p.m.doorTo = 1; }
  else if (pend.v === v && !shut) { s.held += dt; if (!block(v) || s.held >= HOLD) { pend.v = null; if (s.held >= HOLD) s.held = HOLD; if (b) C.doorL = C.doorR = false; else { p.m.doorTo = 0; GAME.snd('event', 'door_close'); } } } else if (shut) pend.v = null; 
}
const up = PEOPLE.update; PEOPLE.update = function (dt, x, z, high) { if (high < 420) update(Math.min(dt, .1), x, z); up.call(this, dt, x, z, high); };
const tick = GAME.tick; GAME.tick = function (dt) { guard(dt); tick.call(this, dt); };
/* шагнул к двери, но до порога не дошёл: двери закрылись, он остаётся на остановке */
const late = q => q.act.ph === 'in' && q.act.w >= .5, aboard = s => s.nin - PEOPLE.list.filter(q => !q.dead && q.act && q.act.s === s && late(q)).length;
/* ещё кто-то идёт к дверям, ждёт у них или выходит */
const busy = s => PEOPLE.list.some(q => !q.dead && q.act && q.act.s === s && q.act.ph !== 'sit' && q.act.ph !== 'home' && !q.act.done);
return { stats, riders, block, busy, aboard, sessions: S, update };
})();
