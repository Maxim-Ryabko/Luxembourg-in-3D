/* Работа в такси. Пока игрок едет на машине с t.taxi, приходят заказы: забрать человека, отвезти, получить 10 € за километр.
   Окно «Принять / Отказаться» то же, что у вызовов по рации (calls.js), поэтому работает с клавиш, телефона и геймпада */
'use strict';
const TAXI = window.TAXI = { RATE: 10, wait: 8, run: null, got: 0, n: 0 };
{ const Z = TAXI, C = CALLS, Q = (en, lb, ru) => ({ en, lb, ru }), X = o => o[LANG] || o.en, rnd = A => A[Math.random() * A.length | 0];
  const box = () => document.getElementById('mission');
  const D = { for: 'taxi', taxi: true, pay: 0, name: Q('New ride', 'Nei Course', 'Новый заказ'), text: Q('From {p} to {q}, {k} km.', 'Vu {p} op {q}, {k} km.', '{p} – {q}, {k} км.') };
  const W = { get: Q('Pick up: ', 'Huel of: ', 'Заберите пассажира: '), stop: Q('Stop next to the passenger', 'Hal nieft dem Passagéier', 'Остановитесь рядом с пассажиром'), in: Q('The passenger is getting in', 'De Passagéier klëmmt an', 'Пассажир садится'), to: Q('Drive to: ', 'Fuer op: ', 'Отвезите: '), here: Q('Stop here', 'Hal hei', 'Остановитесь здесь'), out: Q('The passenger is getting out', 'De Passagéier klëmmt eraus', 'Пассажир выходит'), no: Q('Cancel ride', 'Course ofsoen', 'Отменить заказ'), off: Q('Ride cancelled', 'Course ofgesot', 'Заказ отменён'), gone: Q('Another driver took the ride', 'En anere Chauffer huet d’Course geholl', 'Заказ взял другой водитель'), free: Q('Taxi: rides will come up here, 10 € per km', 'Taxi: Course kommen hei, 10 € de km', 'Такси: заказы появятся здесь, 10 € за км') };
  const name = () => typeof CARS !== 'undefined' && CARS.taxi && (CARS.taxi.name || CARS.taxi) || 'Moien Cab', num = v => v.toFixed(1).replace('.', LANG === 'en' ? '.' : ','), cab = p => !!p && !!p.m && !!p.m.t && !!p.m.t.taxi, high = (x, z, y) => MAP.surface(x, z, y ?? MAP.ground(x, z)).y + .14;
  /* ближайшая улица без моста и тоннеля и место на тротуаре рядом с ней */
  const clear = (x, z) => MAP.buildingAt(x, z) < 0 && !MAP.roadsAt(x, z, .15).some(r => MAP.wayCls[r.w] < 7 || MAP.wayCls[r.w] >= 9);
  Z.spot = (x, z) => { const o = [], I = Math.floor(x / 40), J = Math.floor(z / 40), seen = new Set(); for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) for (const s of MAP.grid.get((I + i) * 10007 + J + j) || []) { if (seen.has(s)) continue; seen.add(s); const w = MAP.segW[s], c = MAP.wayCls[w]; if (c < 2 || c > 5 || MAP.wayF[w] & 22) continue; const a = MAP.segA[s], ax = MAP.X[a], az = MAP.Z[a], bx = MAP.X[a + 1] - ax, bz = MAP.Z[a + 1] - az, l = Math.hypot(bx, bz); if (l < 4 || [a, a + 1].some(q => MAP.ptF[q] & 1 && Math.abs(MAP.Y[q] - MAP.ground(MAP.X[q], MAP.Z[q])) > .8)) continue; /* поднятые улицы не годятся: место окажется под ними */ const t = clamp(((x - ax) * bx + (z - az) * bz) / (l * l), .2, .8), X0 = ax + bx * t, Z0 = az + bz * t; if (MAP.inside(X0, Z0)) o.push([Math.hypot(X0 - x, Z0 - z), X0, Z0, Math.atan2(bx, bz), MAP.wayW[w] / 20]); }
    o.sort((p, q) => p[0] - q[0]); for (const [, X0, Z0, a, hw] of o.slice(0, 30)) for (const k of [1, -1]) for (const e of [1.3, .8]) { const u = X0 - Math.cos(a) * (hw + e) * k, v = Z0 + Math.sin(a) * (hw + e) * k; if (clear(u, v)) return { x: X0, z: Z0, u, v, a: a - Math.PI / 2 * -k }; } return null; };
  /* заказ: откуда, куда, сколько километров по дорогам */
  const make = C.make; C.make = d => {
    if (!d.taxi) return make(d); const p = GAME.player, a = C.where(p, 90, 1100), s = a && Z.spot(a.x, a.z); if (!s || !NAVI.route(p.x, p.z, p.a, p.y, s.x, s.z)) return null; const hi = Math.random() < .25 ? 9000 : 3800; let best = null;
    for (let g = 0; g < 6 && !best; g++) { const b = C.where({ x: s.x, z: s.z, a: 0, y: MAP.ground(s.x, s.z) }, 700, hi); if (!b || b.n === a.n) continue; const e = Z.spot(b.x, b.z), r = e && NAVI.route(s.x, s.z, s.a, MAP.ground(s.x, s.z), e.x, e.z); if (r && r.len > 600) best = { b, e, len: r.len }; } if (!best) return null; C.last = a.n;
    const km = best.len / 1000, text = {}; for (const l in d.text) text[l] = d.text[l].replace('{p}', a.n).replace('{q}', best.b.n).replace('{k}', km.toFixed(1).replace('.', l === 'en' ? '.' : ','));
    return { d, taxi: true, x: s.x, z: s.z, s, e: best.e, n: a.n, to: best.b.n, km, name: d.name, text, pay: Math.max(1, Math.round(km * Z.RATE)), pace: 5 };
  };
  const live = MISSION.live; MISSION.live = m => m && m.taxi ? Z.begin(m) : live(m);
  const TOPS = ['#c8323a', '#2f5fa8', '#e2b02b', '#2f8f5b', '#8a5a9c', '#d9d4c7', '#394a5c'], LOW = ['#2a3038', '#4a4f57', '#3d4a63', '#6a5a48'], SK = ['#f3cfb3', '#eec2a0', '#e0ac85', '#c98f66', '#a56d47', '#7d4e32'], HAIR = ['#2a211c', '#5d4029', '#c9a25e', '#8d8a86'];
  Z.begin = m => { const p = GAME.player; if (!cab(p) || Z.run) return false; const f = EM.figure({ top: rnd(TOPS), low: rnd(LOW), skin: rnd(SK), hair: rnd(HAIR), bag: Math.random() < .5 ? rnd(['#6b4b33', '#30363c', '#7a2f35']) : null }); f.x = m.s.u; f.z = m.s.v; f.y = high(f.x, f.z); f.a = m.s.a; f.at(f.x, f.y, f.z, f.a); GAME.s.add(f.root); Z.run = { m, f, st: 'go', t: 0, tt: 0 }; p.m.taxiOn = false; p.m.taxiLock = true; NAVI.clear(); NAVI.set(m.x, m.z, m.n); return true; };
  const drop = f => { if (f) GAME.s.remove(f.root); }, left = []; /* вышедшие ещё немного идут по тротуару */
  Z.stop = say => { const R = Z.run; if (!R) return; Z.run = null; drop(R.f); NAVI.clear(); box().hidden = true; Z.wait = 8; if (GAME.player && GAME.player.m) { GAME.player.m.taxiOn = true; GAME.player.m.taxiLock = false; } if (say) GAME.toast(X(W.off)); };
  /* задняя дверь с той стороны, где стоит человек */
  const door = (p, x, z) => { const t = p.m.t, s = Math.sin(p.a), c = Math.cos(p.a), k = -(x - p.x) * c + (z - p.z) * s > 0 ? 1 : -1, o = k * (t.W / 2 + .35), f = t.wb * .3; return [p.x + s * f - c * o, p.z + c * f + s * o]; };
  const walk = (f, x, z, dt, v = 1.5) => { const dx = x - f.x, dz = z - f.z, d = Math.hypot(dx, dz); if (d < .12) { f.step(0, 0); return true; } const q = Math.min(d, v * dt); f.x += dx / d * q; f.z += dz / d * q; f.a = Math.atan2(dx, dz); f.y = high(f.x, f.z, f.y); f.at(f.x, f.y, f.z, f.a); f.step(dt, v); return false; };
  const snd = o => { try { EM.doorSnd(o); } catch (e) { } };
  const board = (head, line, note, no) => { const R = Z.run, k = [head, line, note, no].join('|'); if (R && R.key === k && !box().hidden) return; if (R) R.key = k; const mk = (n, s) => { const e = document.createElement(n); e.textContent = s; return e; }, A = [mk('b', head), mk('span', line)]; if (note) A.push(mk('i', note)); if (no) { const q = document.createElement('div'), b = mk('button', X(W.no)); q.className = 'ask'; b.className = 'taxi-no'; q.append(b); A.push(q); } box().replaceChildren(...A); box().hidden = false; };
  for (const n of ['pointerdown', 'click']) document.addEventListener(n, e => { if (Z.run && e.target.closest && e.target.closest('.taxi-no')) { e.preventDefault(); Z.stop(true); } });
  const work = (p, dt) => {
    const R = Z.run, m = R.m, f = R.f, still = Math.abs(p.v) < .4, far = (x, z) => Math.hypot(p.x - x, p.z - z), title = name() + ' · ' + JOB.eur(m.pay), note = num(m.km) + (LANG === 'ru' ? ' км' : ' km'); R.t += dt;
    if (R.st === 'go') { const d = far(f.x, f.z), near = d < 16; if (near && still) { const [x, z] = door(p, f.x, f.z); if (walk(f, x, z, dt)) { R.t = 0; R.st = 'in'; drop(f); snd(true); } board(title, X(W.in), note); return; } if (f.step) f.step(0, 0); if (d < 60) { f.a = Math.atan2(p.x - f.x, p.z - f.z); f.at(f.x, f.y, f.z, f.a); } board(title, near || d < 40 ? X(W.stop) : X(W.get) + m.n, note, true); return; }
    if (R.st === 'in') { board(title, X(W.in), note); if (R.t > 1.2) { snd(false); R.st = 'ride'; NAVI.clear(); NAVI.set(m.e.x, m.e.z, m.to); GAME.snd('event', 'chime'); } return; }
    if (R.st === 'ride') { const d = far(m.e.x, m.e.z), near = d < 28; board(title, near ? X(W.here) : X(W.to) + m.to, note); if (near && still) { R.st = 'out'; R.t = 0; NAVI.clear(); snd(true); const [x, z] = door(p, m.e.u, m.e.v); f.x = x; f.z = z; f.y = high(x, z, p.y); f.at(x, f.y, z, p.a); GAME.s.add(f.root); } return; }
    board(title, X(W.out), note); const done = walk(f, m.e.u, m.e.v, dt); if (R.t > 1.6 && !R.shut) { R.shut = true; snd(false); }
    if (done || R.t > 2.2 && Math.abs(p.v) > .6 || R.t > 14) { left.push({ f, t: 0, a: m.e.a + Math.PI / 2 }); Z.run = null; box().hidden = true; Z.n++; Z.got += m.pay; JOB.add(m.pay, name() + ', ' + note); GAME.snd('event', 'chime'); p.m.taxiOn = true; p.m.taxiLock = false; Z.wait = 6 + Math.random() * 10; }
  };
  const radio = C.radio; C.radio = dt => {
    const p = GAME.player; for (let i = left.length - 1; i >= 0; i--) { const q = left[i], x = q.f.x + Math.sin(q.a) * 2, z = q.f.z + Math.cos(q.a) * 2; if ((q.t += dt) > 25 || !clear(x, z) && q.t > 6) { drop(q.f); left.splice(i, 1); } else if (clear(x, z)) walk(q.f, x, z, dt, 1.3); else q.f.step(0, 0); }
    if (!cab(p) || MISSION.run || JOB.run) { if (Z.run) Z.stop(); Z.said = null; radio(dt); return; }
    if (Z.said !== p.m) { if (Z.run) Z.stop(); Z.said = p.m; Z.wait = 6; p.m.taxiOn = true; GAME.toast(X(W.free), true); } if (Z.run) { work(p, dt); return; }
    if (p.m.taxiOn === false) { if (C.ask) { C.ask = null; NAVI.hint(); box().hidden = true; } Z.wait = Math.max(Z.wait, 4); return; } /* табличка «занято»: заказов нет */
    if (C.ask) { if (C.ask.d !== D) { C.ask = null; NAVI.hint(); box().hidden = true; return; } C.count(dt); if (C.ask.t <= 0) { C.answer(false); GAME.toast(X(W.gone), true); } if (!C.ask && !Z.run) Z.wait = 10; return; }
    if ((Z.wait -= dt) < 0) { if (!C.offer(D)) Z.wait = 6; else Z.wait = 10; }
  };
}
