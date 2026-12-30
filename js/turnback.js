/* Конечные трамвая T1 и короткий маршрут Luxexpo – Lycée Bouneweg. На каждой конечной (Luxexpo, Lycée Bouneweg, Findel, Stadion)
   трамвай уходит на боковой путь, водитель выключает кабину, переходит через салон в другую и едет обратно. Рельсы настоящие, с карты. Сначала правый боковой путь; если он занят,
   трамвай заранее переходит на левый; если заняты оба, ждёт перед стрелками. Горловину со стрелками трамваи занимают
   по очереди, поэтому навстречу по своему пути никто не выедет.
   Подключать после js/times и js/glacis, до js/game: остальное файл подцепляет сам, когда игра строит остановки. */
'use strict';
{
  const LEN = 45.4, NOSE = 4.6, LAY = 40, X = 'Luxexpo', B = 'Lycée Bouneweg';
  /* box — горловина со стрелками; end — упоры правого и левого бокового пути; out и inn — где путь снова идёт по главному */
  const TERM = {
    X: { name: X, box: [3354, 3424, -2790, -2715], end: { R: [3469.5, -2794.7], L: [3463.4, -2802.7] }, out: [3343.9, -2714.7], inn: [3347.1, -2712.7] },
    B: { name: B, plat: true, box: [560, 625, 2214, 2287], end: { R: [619.2, 2390.1], L: [639.6, 2384.4] }, out: [576.6, 2203.2], inn: [578.2, 2195.9] },
    /* cut — трамвай стоит у платформы, до упора ещё столько метров; near — стрелка, путь берём в 36 м от неё */
    F: { name: 'Findel - Luxembourg Airport', plat: true, box: [6341, 6396, -2718, -2674], end: { R: [6274, -2647.6], L: [6278.1, -2639.7] }, cut: { R: 25.6, L: 24 }, near: { out: [6391.8, -2704.9], inn: [6387.2, -2712.6] } },
    S: { name: 'Stadion', box: [-1452, -1411, 3862, 3892], end: { R: [-1586.1, 3857.4], L: [-1586.4, 3861.2] }, halt: [-1393.2, 3881], near: { out: [-1418.6, 3877.7], inn: [-1419.7, 3881.1] } }
  }, ARR = { X: 'inn', B: 'out', F: 'inn', S: 'out' };   /* по какому из главных путей на конечную приезжают */
  /* Y — петля в депо, там выезд и въезд идут навстречу */ const ZONE = { ...TERM, Y: { box: [3800, 3905, -3050, -2962] } };
  const TB = window.TURNBACK = { TERM, routes: [], w: null };
  const W = {
    en: { go: 'Tram: ' + X + ' – ' + B, d: 'Short line with sidings: at each end walk to the other cab and drive back.', ask: 'Change cab', near: 'Siding: stop, lever to 0, direction to neutral (T), tail lights (L), cab off (0), then change cab', red: 'Set the lights knob to tail lights: key L', neu: 'Set the direction knob to neutral: key T', off: 'Switch the cab off: knob “Cab on”, key 0', left: 'Right siding is taken: points set to the left one', wait: 'Signal at stop: the points are in use by another tram', full: 'Both sidings are taken: wait at the signal', on: 'Other cab: switch it on (0), headlights (L), direction forward (T)', skip: 'Faster', s1: 'Direction: neutral', s2: 'Tail lights', s3: 'Cab off', s4: 'Cab on', s5: 'Headlights', s6: 'Direction: forward' },
    lb: { go: 'Tram: ' + X + ' – ' + B, d: 'Kuerz Linn mat Säitegleiser: um Enn an déi aner Kabinn goen an zréckfueren.', ask: 'Kabinn wiesselen', near: 'Säitegleis: stoe bleiwen, Hiewel op 0, Richtung op neutral (T), Hannerluuchten (L), Kabinn ausschalten (0), dann Kabinn wiesselen', red: 'Luuchten op Hannerluuchten stellen: Tast L', neu: 'Richtung op neutral stellen: Tast T', off: 'Kabinn ausschalten: Schlëssel, Tast 0', left: 'Rietst Säitegleis ass besat: mir fueren op dat lénkst', wait: 'Signal op Halt: en aneren Tram ass op de Weichen', full: 'Béid Säitegleiser si besat: um Signal waarden', on: 'Aner Kabinn: uschalten (0), Viischtluuchten (L), Richtung op virun (T)', skip: 'Méi séier', s1: 'Richtung: neutral', s2: 'Hannerluuchten', s3: 'Kabinn aus', s4: 'Kabinn un', s5: 'Viischtluuchten', s6: 'Richtung: virun' },
    ru: { go: 'Трамвай: ' + X + ' – ' + B, d: 'Короткий маршрут с боковыми путями: на конечной переходишь в другую кабину и едешь обратно.', ask: 'Поменять кабину', near: 'Боковой путь: остановитесь, рычаг на 0, направление в нейтраль (T), хвостовые огни (L), выключите кабину (0) и поменяйте её', red: 'Поставьте хвостовые огни: клавиша L', neu: 'Поставьте направление в нейтраль: клавиша T', off: 'Выключите кабину: ручка «Кабина», клавиша 0', left: 'Правый боковой путь занят: стрелка переведена на левый', wait: 'Светофор закрыт: на стрелках другой трамвай', full: 'Оба боковых пути заняты: ждите у светофора', on: 'Другая кабина: включите её (0), фары (L), направление вперёд (T)', skip: 'Быстрее', s1: 'Направление: нейтраль', s2: 'Хвостовые огни', s3: 'Выключить кабину', s4: 'Включить кабину', s5: 'Включить фары', s6: 'Направление: вперёд' }
  }, tx = k => { const s = (W[LANG] || W.en)[k]; return document.documentElement.classList.contains('phone') ? s.replace(/ \([TL0]\)/g, '').replace(/[:,] (клавиша|key|Tast) .$/, '') : s; };

  /* ---------- рельсы ---------- */
  let G = null; const nk = i => Math.round(MAP.X[i] * 10) + '_' + Math.round(MAP.Z[i] * 10);
  const graph = () => { const A = new Map(), pt = new Map(), add = (a, b) => (A.get(a) || A.set(a, []).get(a)).push(b); for (let w = 0; w < MAP.wayLen.length; w++) if (MAP.wayCls[w] === 10) for (let i = MAP.start[w]; i < MAP.start[w + 1] - 1; i++) { const a = nk(i), b = nk(i + 1); pt.set(a, [MAP.X[i], MAP.Z[i]]); pt.set(b, [MAP.X[i + 1], MAP.Z[i + 1]]); add(a, b); add(b, a); } return { A, pt }; };
  const node = p => { let m = 3, k = null; for (const [q, e] of G.pt) { const d = Math.hypot(e[0] - p[0], e[1] - p[1]); if (d < m) { m = d; k = q; } } return k; };
  /* кратчайший путь по рельсам: без резких поворотов, на глухом пересечении прямо */
  const path = (p, q) => {
    const s = node(p), g = node(q); if (s === null || g === null) return null; const Q = [[0, s, null]], seen = new Set();
    for (let n = 0; Q.length && n < 6000; n++) { let m = 0; for (let i = 1; i < Q.length; i++) if (Q[i][0] < Q[m][0]) m = i; const c = Q.splice(m, 1)[0], [d, k, pr] = c, id = k + '|' + (pr ? pr[1] : ''); if (seen.has(id)) continue; seen.add(id); if (k === g) { const o = []; for (let e = c; e; e = e[2]) o.push(G.pt.get(e[1])); return o.reverse(); } if (d > 700) continue;
      const a = G.pt.get(k), o = pr && G.pt.get(pr[1]); for (const e of G.A.get(k)) { const b = G.pt.get(e); let t = 0; if (o) { t = Math.abs(wrap(Math.atan2(b[0] - a[0], b[1] - a[1]) - Math.atan2(a[0] - o[0], a[1] - o[1]))); if (t > .7) continue; } Q.push([d + Math.hypot(b[0] - a[0], b[1] - a[1]) + t * 20, e, c]); } } return null;
  };
  /* ломаная → точки через ds метров; y у кусков из карты берём с рельсов */
  const even = (P, ds) => { const o = [P[0]]; let rest = ds; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 1e-6) continue; let t = rest; for (; t <= l; t += ds) o.push(a.map((v, k) => lerp(v, b[k], t / l))); rest = t - l; } return o; };
  const rail = P => even(P, 1).map(p => { const q = MAP.roadsAt(p[0], p[1], 1.5).filter(e => MAP.wayCls[e.w] === 10).sort((a, b) => a.d - b.d)[0]; return [p[0], p[1], q ? q.y : MAP.ground(p[0], p[1]) + .02]; });
  const idx = (r, p) => { let m = 1e9, k = 0; for (let i = 0; i < r.n; i++) { const d = (r.x[i] - p[0]) ** 2 + (r.z[i] - p[1]) ** 2; if (d < m) { m = d; k = i; } } return k; };
  const make = (P, like, a, b) => { const o = even(P, like.ds), n = o.length, y = Float32Array.from(o, p => p[2]); for (let g = 0; g < 4; g++) { const v = y.slice(); for (let i = 1; i < n - 1; i++) if (Math.abs(v[i + 1] - 2 * v[i] + v[i - 1]) > .02) y[i] = v[i] * .5 + (v[i - 1] + v[i + 1]) * .25; } return { ref: 'T1', a, b, col: like.col, op: like.op, ds: like.ds, n, x: Float32Array.from(o, p => p[0]), z: Float32Array.from(o, p => p[1]), y, stops: [] }; };
  const short = (P, c) => { const o = P.slice(); let d = c || 2; while (d > 0 && o.length > 2) { const l = Math.hypot(o[1][0] - o[0][0], o[1][1] - o[0][1]); if (l > d) { o[0] = o[0].map((v, k) => lerp(v, o[1][k], d / l)); break; } d -= l; o.shift(); } return o; }, back = P => P.slice().reverse();
  const slice = (r, i, j) => { const o = []; for (let k = i; k <= j; k++) o.push([r.x[k], r.z[k], r.y[k]]); return o; };

  /* ---------- маршруты: по четыре в каждую сторону, на каждое сочетание боковых путей ---------- */
  let leg = {}, lines = null;
  const build = scene0 => {
    const T = MAP.routes.filter(r => r.ref === 'T1'), out = T.find(r => r.b.includes('Stadion')), inn = T.find(r => !r.b.includes('Stadion')); if (!out || !inn) return scene0(); G = graph();
    const src = { out, inn }, dep = t => ARR[t] === 'inn' ? 'out' : 'inn', on = (r, i) => { let m = 25, o = null; for (const e of G.pt.values()) { const d = Math.hypot(e[0] - r.x[i], e[1] - r.z[i]); if (d < m && Math.min(...[-9, -8, -7, -6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6, 7, 8].map(k => { const a = clamp(i + k, 0, r.n - 2), dx = r.x[a + 1] - r.x[a], dz = r.z[a + 1] - r.z[a], u = clamp(((e[0] - r.x[a]) * dx + (e[1] - r.z[a]) * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(r.x[a] + dx * u - e[0], r.z[a] + dz * u - e[1]); })) < .7) { m = d; o = e; } } return o; };
    for (const t in TERM) { const E = TERM[t]; if (E.near) for (const w of ['out', 'inn']) { E[w] = on(src[w], idx(src[w], E.near[w]) + (ARR[t] === w ? -12 : 12)); if (!E[w]) { console.error('turnback: нет точки', t, w); return scene0(); } } leg[t] = {};
      for (const s of ['R', 'L']) { const c = E.cut && E.cut[s], a = path(E.end[s], E[dep(t)]), b = path(E[ARR[t]], E.end[s]); if (!a || !b) { console.error('turnback: нет пути', t, s); return scene0(); } leg[t][s] = { from: rail(short(a, c)), to: rail(back(short(back(b), c))) }; } }
    // платформы у боковых путей лицея строит hubs.js: на время даём ему два коротких пути, где платформа справа
    const w = make(leg.B.R.from.slice(0, 118), out, '', ''), e = make(leg.B.L.to.slice(-118), out, '', ''), K = MAP.tramStops.length, wi = Math.ceil(48 / w.ds), ei = e.n - 3; MAP.tramStops.push([w.x[wi], w.z[wi], B], [e.x[ei], e.z[ei], B]); MAP.routes.push(w, e);
    let ret; try { ret = scene0(); } finally { MAP.tramStops.length = K; MAP.routes = MAP.routes.filter(r => r !== w && r !== e); }
    const stops = (r, src, i, j) => src.stops.filter(s => s[0] > i && s[0] < j).map(s => [idx(r, [src.x[s[0]], src.z[s[0]]]), s[1]]);
    /* путь от конечной s до конечной e по главному пути w */
    const line = (k, w, s, e) => { const m = src[w], S = TERM[s[0]], E = TERM[e[0]], i = idx(m, S[w]), j = idx(m, E[w]), r = make([...leg[s[0]][s[1]].from, ...slice(m, i + 1, j - 1), ...leg[e[0]][e[1]].to], m, S.name, E.name); r.stops = [...(S.plat ? [[15, S.name]] : []), ...stops(r, m, i, j), ...(E.halt ? [[idx(r, E.halt), E.name]] : []), ...(E.plat ? [[r.n - 3, E.name]] : [])]; r.tb = { k, w, s, e }; TB.routes.push(r); };
    lines = { stops, out, inn }; for (const a of ['R', 'L']) for (const b of ['R', 'L']) { line('core', 'out', 'X' + a, 'B' + b); line('core', 'inn', 'B' + a, 'X' + b); line('full', 'out', 'F' + a, 'S' + b); line('full', 'inn', 'S' + a, 'F' + b); }
    MAP.routes.push(...TB.routes);
    // двери и табло ищут платформу по направлению: у пути конечной она одна на оба направления
    for (const t of ['B', 'F']) for (const s of ['R', 'L']) for (const [r, k, sd] of [[TB.routes.find(r => r.tb.e === t + s), -1, s === 'R' ? -1 : 1], [TB.routes.find(r => r.tb.s === t + s), 0, s === 'R' ? 1 : -1]]) { const i = r.stops.at(k)[0], p = Math.max(i - 3, 0), q = Math.min(i + 2, r.n - 1), a = Math.atan2(r.x[q] - r.x[p], r.z[q] - r.z[p]); if (HUBS.stops.some(h => Math.hypot(h.x - r.x[i], h.z - r.z[i]) < 4 && Math.cos(h.a - a) > .5)) continue; HUBS.stops.push(Object.assign(HUBS.deck(r, i, sd), { x: r.x[i], z: r.z[i], a, sd, name: TERM[t].name, y: r.y[i], ok: false, thin: false })); }
    return ret;
  };
  TB.get = (k, s, e) => TB.routes.find(r => r.tb.k === k && r.tb.s === s && r.tb.e === e);
  const HOME = { X: ['core', 'B'], B: ['core', 'X'], F: ['full', 'S'], S: ['full', 'F'] };
  TB.back = r => { const [k, t] = HOME[r.tb.e[0]]; return TB.get(k, r.tb.e, t + 'R'); };
  /* рейсы из депо и в депо: у Stadion те же боковые пути */
  const depot = () => {
    if (!TB.routes.length) return; const O = TRAFFIC.out, I = TRAFFIC.in, S = TERM.S;
    if (O) { const j = idx(O, S.out), m = { ...O, stops: O.stops.slice() }; for (const e of ['R', 'L']) { const r = make([...slice(m, 0, j - 1), ...leg.S[e].to], m, m.a, m.b); r.stops = lines.stops(r, m, -1, j); r.stops.push([idx(r, S.halt), S.name]); r.depot = true; r.tb = { k: 'dep', w: 'out', s: 'D', e: 'S' + e }; const o = e === 'R' ? Object.assign(O, r) : r; TB.routes.push(o); if (o !== O) MAP.routes.push(o); } }
    if (I) { const i = idx(I, S.inn), m = { ...I, stops: I.stops.slice() }; for (const s of ['R', 'L']) { const r = make([...leg.S[s].from, ...slice(m, i + 1, m.n - 1)], m, m.a, m.b); r.stops = lines.stops(r, m, i, m.n); r.depot = true; r.tb = { k: 'dep', w: 'inn', s: 'S' + s, e: 'D' }; const o = s === 'R' ? Object.assign(I, r) : r; TB.routes.push(o); if (o !== I) MAP.routes.push(o); } }
  };

  /* ---------- стрелки и боковые пути занимаем по очереди ---------- */
  const zones = r => { if (r.tz) return r.tz; const Z = r.tz = []; for (const t in ZONE) { const b = ZONE[t].box; let i0 = -1, i1 = -1; for (let i = 0; i < r.n; i++) if (r.x[i] > b[0] && r.x[i] < b[1] && r.z[i] > b[2] && r.z[i] < b[3]) { if (i0 < 0) i0 = i; i1 = i; } if (i0 < 0) continue; const P = []; for (let i = i0; i <= i1; i++) P.push([r.x[i], r.z[i]]); Z.push({ t, s0: i0 * r.ds, s1: i1 * r.ds, P, no: new Map() }); } Z.sort((a, b) => a.s0 - b.s0); return Z; };
  const clash = (a, b) => { if (a === b) return true; let v = a.no.get(b); if (v !== undefined) return v; v = a.P.some(p => b.P.some((q, i) => { const e = b.P[i + 1] || q, dx = e[0] - q[0], dz = e[1] - q[1], l = dx * dx + dz * dz, t = l ? clamp(((p[0] - q[0]) * dx + (p[1] - q[1]) * dz) / l, 0, 1) : 0; return Math.hypot(q[0] + dx * t - p[0], q[1] + dz * t - p[1]) < 2.9; })); a.no.set(b, v); b.no.set(a, v); return v; };
  const ends = r => !!r.tb && r.tb.e !== 'D', L = r => (r.n - 1) * r.ds, trams = () => GAME.buses.filter(b => b.type === 'tram');
  /* кто стоит на боковом пути или уже едет туда */
  TB.on = (id, me) => trams().find(b => b !== me && b.r.tb && (b.sid === id || b.r.tb.s === id && b.s - LEN < sEnd(b.r)));
  const sEnd = r => { const z = zones(r)[0]; return z ? z.s0 : 0; };
  /* новая голова там, где был хвост: трамвай не сдвигается ни на метр */
  const turned = (o, s, n) => { const t = at(o, s - 38.2); let m = 1e9, v = 45; for (let q = 41; q < 75; q += .05) { const e = at(n, q + 2), d = Math.hypot(e[0] - t[0], e[2] - t[2]); if (d < m) { m = d; v = q; } } return v; };
  const swap = b => { const o = b.r, n = TIMES.next(b), s = turned(o, b.s, n), h = b.hz; b.r = n; b.s = s; b.v = 0; b.wait = 0; b.sid = null; b.hz = h && zones(n).find(z => z.t === h.t) || null; b.lay = b.me ? 0 : LAY; if (b.m) { GAME.s.remove(b.m.root); b.m = null; } b.wire = undefined; GAME.nextStop(b); };
  TB.swap = swap;
  TB.stop = b => { let d = b.gate === undefined ? Infinity : b.gate - b.s; if (ends(b.r) && (b.me || b.stop < 0) && b.s > L(b.r) - 200) d = Math.min(d, L(b.r) - (b.me ? 2.5 : 6) - b.s); if (b.lay > 0) d = Math.min(d, 0); return Math.max(0, d); };
  /* хвост переднего трамвая на моём пути: останавливаемся в 3 м */
  const follow = b => { let v = Infinity; for (const o of trams()) { if (o === b || Math.abs(o.x - b.x) > 170 || Math.abs(o.z - b.z) > 170 || o.s < 41) continue; const t = at(o.r, o.s - LEN + NOSE), d = Math.hypot(t[0] - b.x, t[2] - b.z); if (d > 130 || d < .5) continue; const p = at(b.r, Math.min(b.s + d, L(b.r))); if (Math.hypot(p[0] - t[0], p[2] - t[2]) > 1.8 + d * .02 || Math.abs(p[1] - t[1]) > 3) continue; const g = Math.max(0, d - NOSE - 3), u = Math.max(0, o.v); v = Math.min(v, g < .15 ? 0 : Math.sqrt(.8 * u * u + 1.8 * g)); } return v; };
  /* ---------- через один: на общем участке за трамваем всей линии идёт трамвай Luxexpo – Lycée, и так по очереди ----------
     Трамваи всей линии выезжают с конечных через равное время H. Короткий рейс ждёт у себя на боковом пути, пока мимо пройдёт трамвай всей линии, и выезжает примерно посередине промежутка. */
  const FULL = 11, SEQ = { t: 0, H: 340, X: null, B: null, F: -1e9, S: -1e9 }; TB.seq = SEQ;
  const join = (r, t) => { const k = r.tj || (r.tj = {}); if (k[t] === undefined) { const w = t === 'X' ? 'out' : 'inn', e = TERM[t][w]; k[t] = r.tb.w === w && e ? idx(r, e) : -1; } return k[t]; };
  const long = b => !!b.r.tb && b.r.tb.k !== 'core', took = (t, k) => { SEQ[t] = { k, at: SEQ.t }; };
  /* через сколько секунд здесь можно выезжать, 0 — сейчас */
  const turn = (b, t) => {
    if (t === 'F' || t === 'S') return Math.max(0, SEQ[t] + SEQ.H * .9 - SEQ.t);
    const q = SEQ[t]; let far = Infinity; for (const o of trams()) if (o !== b && long(o)) { const j = join(o.r, t); if (j < 0) continue; const d = TIMES.run(o.r).T[j] - TIMES.now(o); if (d > 0 && d < far) far = d; }
    if (!q || q.k === 'full') return Math.max(0, (q ? q.at : -1e9) + SEQ.H * .4 - SEQ.t); /* впереди такой же: ждём трамвай всей линии */ return SEQ.t - q.at > SEQ.H * 2 ? 0 : (far < 1e4 ? far : SEQ.H) + SEQ.H * .4;
  };
  /* из депо выезжаем туда, где за коротким рейсом есть свободное место */
  const yard = b => { const q = SEQ.X; if (SEQ.t - (b.yd ?? (b.yd = SEQ.t)) > SEQ.H * 3) return 0; const j = join(b.r, 'X'), me = j < 0 ? 0 : TIMES.run(b.r).T[j] - TIMES.now(b); let n = 0; for (const o of trams()) if (o !== b && long(o)) { const i = join(o.r, 'X'); if (i < 0) continue; const d = TIMES.run(o.r).T[i] - TIMES.now(o); if (d > 0 && d < me + SEQ.H * .6) n++; } return !n && (!q || q.k === 'core') ? 0 : 2; };
  /* стоит и ждёт отправления: стрелки за собой не держит, а перед выездом проверяет, что на них никого */
  const parked = b => b.lay > 0 && !b.me, free = b => { const F = b.s + NOSE, z = b.hz || zones(b.r).find(z => F > z.s0 - 12 && F < z.s1); return !z || !trams().some(o => o !== b && !parked(o) && o.hz && o.hz.t === z.t && clash(o.hz, z)); };
  const spread = () => {
    const J = MAP.routes, o = TB.get('full', 'FR', 'SR'), i = TB.get('full', 'SR', 'FR'), co = TB.get('core', 'XR', 'BR'), ci = TB.get('core', 'BR', 'XR'), len = r => TIMES.run(r).total + LAY, loop = len(o) + len(i), H = SEQ.H = loop / FULL;
    const put = (r, u, lay) => { const T = TIMES.run(r).T; let k = 0; while (k < r.n - 1 && T[k] < u) k++; const b = { r, type: 'tram', s: clamp(k * r.ds, 46, L(r) - 90), v: lay ? 0 : 8, wait: 0, stop: -1, m: null, lay: lay || 0 }; GAME.buses.push(b); GAME.nextStop(b); };
    GAME.buses = GAME.buses.filter(b => b.type !== 'tram'); SEQ.t = 0; SEQ.F = SEQ.S = -1e9;
    const P = []; for (let k = 0; k < FULL; k++) { const u = (k + .5) * H; if (u < len(o)) { put(o, u); P.push(['X', u - TIMES.run(o).T[join(o, 'X')]]); SEQ.F = Math.max(SEQ.F, -u); } else { put(i, u - len(o)); P.push(['B', u - len(o) - TIMES.run(i).T[join(i, 'B')]]); SEQ.S = Math.max(SEQ.S, len(o) - u); } }
    for (const [t, r] of [['X', co], ['B', ci]]) { const t0 = TIMES.run(r).T[join(r, t)], end = TIMES.run(r).total; let near = Infinity, half = Infinity; for (const [q, u] of P) if (q === t) { if (u > 0) near = Math.min(near, u); const v = u - H / 2; if (v > 0) half = Math.min(half, v); if (v > 5 && t0 + v < end - 25) put(r, t0 + v); } SEQ[t] = near < half ? { k: 'full', at: -near } : { k: 'core', at: -half }; if (t === 'X') put(r, 0, LAY); }
  };
  let clock = 0;
  const update = () => {
    const dt = clock, T = trams(); SEQ.t += dt;
    for (const b of T) {
      if (ends(b.r)) { if (b.me) b.wait = .001; /* сам не разворачивается: ждём водителя */ else if (b.stop < 0 && b.wait <= 0 && b.s >= L(b.r) - 6.4) swap(b); }
      if (b.lay > 0) { b.lay -= dt; if (b.me) b.lay = 0; if (b.wait > 0 && b.stop === 0) b.wait = Math.max(b.wait, b.lay); if (b.r.tb && b.lay > 0 && T.some(q => q.full === b.r.tb.s[0])) { b.lay = Math.min(b.lay, 4); if (b.stop === 0) b.wait = Math.min(b.wait, 4); }
        if ((b.lay <= .5 || b.held !== undefined && SEQ.t - b.held > 5) && !b.me && b.r.tb && ends(b.r)) { const t = b.r.tb.s[0]; if (HOME[t]) { const w = Math.max(T.some(q => q.full === t) ? 0 : turn(b, t), free(b) ? 0 : 1); if (w > .5) { b.held = SEQ.t; b.lay = w; if (b.stop === 0) b.wait = w; } else { b.held = undefined; b.lay = Math.min(b.lay, .3); if (b.stop === 0) b.wait = Math.min(b.wait, .3); else if (t === 'F' || t === 'S') SEQ[t] = SEQ.t; else took(t, 'core'); } } } }
      if (b.r.tb && b.r.tb.k === 'dep' && b.r.tb.w === 'out' && !b.me) { if (b.s < 48 && b.yo !== b.r) { if (yard(b) || !free(b)) { b.lay = 2; b.v = 0; } else { b.yo = b.r; b.yd = undefined; b.lay = 0; } } } else b.yo = null;
      if (b.r.tb) for (const t of ['X', 'B']) { const j = join(b.r, t); if (j < 0) continue; const s = j * b.r.ds, o = b.pj; if (o && o.r === b.r && o[t] < s && b.s >= s) took(t, long(b) ? 'full' : 'core'); } b.pj = { r: b.r, X: b.s, B: b.s };
      if (b.hz) { if (!zones(b.r).includes(b.hz) || b.s + NOSE - LEN > b.hz.s1 - 1) b.hz = null; } b.gate = undefined; b.full = null;
      const F = b.s + NOSE, look = 30 + Math.max(0, b.v) * 3 + b.v * b.v / 1.5;
      for (const z of zones(b.r)) {
        if (z === b.hz || b.s + NOSE - LEN > z.s1 - 1) continue; if (F > z.s0 + 1) { b.hz = z; break; } if (z.s0 - F > look) break; b.gate = z.s0 - NOSE - 3; if (b.stop >= 0) { const e = b.r.stops[b.stop][0] * b.r.ds; if (e < z.s0 - 1) { b.gate = Math.max(b.gate, e + .5); break; } }
        /* впереди на том же пути ещё кто-то ждёт эти стрелки: он первый */ if (T.some(o => o !== b && !(o.hz && o.hz.t === z.t) && zones(o.r).some(e => { const g = e.s0 - o.s - NOSE; return e.t === z.t && g > -1 && g < z.s0 - F && Math.hypot(e.P[0][0] - z.P[0][0], e.P[0][1] - z.P[0][1]) < 3.4; }))) break;
        let r = b.r, q = z, id = null; if (r.tb && r.tb.e[0] === z.t && b.sid !== r.tb.e) { id = ['R', 'L'].map(s => z.t + s).find(s => !TB.on(s, b)); if (!id) { b.full = z.t; break; } r = TB.get(r.tb.k, r.tb.s, id); q = zones(r).find(o => o.t === z.t); }
        if (T.some(o => o !== b && !parked(o) && o.hz && o.hz.t === z.t && clash(o.hz, q))) break;
        if (id) { if (b.me && id[1] === 'L') GAME.toast(tx('left'), true); b.sid = id; b.r = r; } b.hz = q; b.gate = undefined; break;
      }
    }
    TB.ui();
  };

  /* ---------- смена кабины: проход через салон ---------- */
  const eye = new T3.Vector3(), way = m => {
    /* по проходу, обходя стоящих пассажиров: [в сторону, вдоль секции] */
    const f = m.t.fo, C = [[0, m.t.eye[2]], [0, f - 3.4], [.34, f - 4.4], [.36, f - 5.4], [.3, f - 7.1], [0, f - 8]], P = [], put = (g, [x, z]) => P.push(new T3.Vector3(x, 1.98, z).applyMatrix4(g.matrixWorld));
    m.secs.forEach((g, i) => { g.updateWorldMatrix(true, false); for (const q of !i ? C : i === 6 ? C.slice().reverse() : i % 2 ? [[0, 2.45], [.22, 1.8], [-.1, 0], [-.36, -1.7], [0, -2.45]] : [[0, 2], [0, -2]]) put(g, q); }); const S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + P[i].distanceTo(P[i - 1])); return { P, S, len: S[S.length - 1] }; };
  const along = (w, d) => { d = clamp(d, 0, w.len); let i = 1; while (i < w.S.length - 1 && w.S[i] < d) i++; return new T3.Vector3().lerpVectors(w.P[i - 1], w.P[i], (d - w.S[i - 1]) / (w.S[i] - w.S[i - 1] || 1)); };
  TB.parked = () => { const b = GAME.ride, C = GAME.tc; return !!(b && b.me && C && ends(b.r) && !TB.w && b.stop < 0 && b.s > L(b.r) - 16 && Math.abs(b.v) < .05 && !C.doorL && !C.doorR && !(C.lever > 0)); };
  /* сначала выключить кабину, потом менять */ TB.ready = () => TB.parked() && GAME.tc.master === false && !GAME.tc.direction && !!GAME.tc.tail; /* направление — в нейтраль, огни — хвостовые, кабина выключена */
  /* на телефоне ручки пульта частично под кнопками: большая кнопка ведёт по шагам */
  TB.next = () => { const C = GAME.tc, b = GAME.ride; if (!C || TB.w || !b || !b.me || !document.documentElement.classList.contains('phone') || GAME.paused) return null; if (TB.parked()) return C.direction ? 's1' : !C.tail ? 's2' : C.master ? 's3' : null; if (!TB.fresh || Math.abs(b.v) > .1) return null; if (!C.master) return 's4'; if (!C.lights) return 's5'; if (!C.direction) return 's6'; TB.fresh = false; return null; };
  TB.act = () => { const C = GAME.tc, k = TB.next(); if (!k) return TB.walk(); if (k === 's1') { C.direction = 0; C.first = 1; } if (k === 's2') { C.lights = false; C.tail = true; } if (k === 's3') { C.lever = 0; C.master = false; } if (k === 's4') C.master = true; if (k === 's5') { C.tail = false; C.lights = true; C.ask = 0; } if (k === 's6') { C.direction = 1; C.first = 0; } GAME.snd('event', 'click'); };
  TB.walk = () => { if (TB.w) { TB.w.fast = true; return; } if (!TB.ready()) return; const b = GAME.ride, C = GAME.tc; TB.w = { b, view: GAME.view, t: 0, d: 0 }; C.lever = 0; C.master = false; C.spring = 2; C.first = 1; };
  const quit = () => { if (!TB.w) return; TB.w = null; dark.style.opacity = 0; };
  const camera = dt => {
    const w = TB.w; if (!w) return; const b = w.b, c = GAME.cam; if (GAME.ride !== b || !b.me) return quit(); b.v = 0; if (GAME.tc) GAME.tc.lever = 0;
    if (w.done) { w.t += dt; dark.style.opacity = clamp(1 - w.t / .7, 0, 1); if (w.t > .7) quit(); return; }
    w.t += dt; if (w.t < .7) return; /* выключил пульт */ if (GAME.view !== 2) { GAME.view = 2; return; } if (!b.m) return;
    const W = way(b.m), turn = clamp((w.t - .7) / 1.1, 0, 1), k = turn * turn * (3 - 2 * turn); if (turn >= 1) w.d += dt * (w.fast ? 11 : 3.4) * clamp(Math.min(w.d + .5, W.len - w.d + .5), .35, 1);
    const p = along(W, w.d), f = along(W, Math.min(W.len, w.d + 2.5)), a = along(W, Math.min(w.d, W.len - .5)); let yaw = w.yaw; const go = Math.atan2(f.x - a.x, f.z - a.z), front = Math.atan2(W.P[0].x - W.P[1].x, W.P[0].z - W.P[1].z);
    if (turn < 1) yaw = front + Math.PI * k; else yaw += wrap(go - yaw) * Math.min(1, dt * 5); w.yaw = yaw; const bob = w.d > 0 && w.d < W.len ? Math.sin(w.d * 4.4) * .022 : 0;
    c.position.set(p.x, p.y + bob, p.z); c.lookAt(eye.set(p.x + Math.sin(yaw) * 5, p.y - .35, p.z + Math.cos(yaw) * 5)); c.updateMatrixWorld();
    /* дверь кабины: на миг темно */ const door = d => clamp(1.7 - Math.abs(d - TB.door) * 2.8, 0, 1); if (!w.o1 && w.d > TB.door - .6) { w.o1 = true; GAME.snd('event', 'switch'); } const q = W.len - w.d; dark.style.opacity = Math.max(door(w.d), q < TB.door + .6 ? clamp((TB.door + .6 - q) / .5, 0, 1) : 0);
    if (q < TB.door) { swap(b); GAME.dwell = 0; Object.assign(GAME.tc, { done: false, was: null, doorL: false, doorR: false, lever: 0 }); TIMES.plan(b); GAME.drawBuses(b.x, b.z, .016); GAME.view = 1; GAME.orb.yaw = 0; GAME.orb.pit = .28; GAME.cabSync(); Object.assign(GAME.tc, { master: false, lever: 0, direction: 0, first: 1, lights: false, tail: false, ask: 1 }); TB.fresh = true; GAME.toast(tx('on'), true); w.done = true; w.t = 0; }
  };
  TB.door = .6;
  const dark = document.createElement('div'), btn = document.createElement('button'); dark.style.cssText = 'position:fixed;inset:0;background:#07090a;opacity:0;pointer-events:none;z-index:4'; btn.id = 'turnback'; btn.hidden = true; btn.style.cssText = 'position:fixed;left:50%;bottom:24%;transform:translateX(-50%);z-index:30;border:0;border-radius:.6rem;padding:.7rem 1.2rem;background:#f2c230;color:#1d1a10;font:700 1.15rem/1.2 inherit;box-shadow:0 .3rem 1rem rgba(0,0,0,.35);cursor:pointer'; btn.onclick = () => { btn.blur(); TB.act(); };
  TB.ui = () => { const w = TB.w, on = GAME.mode === 'ride' && !GAME.paused && (TB.ready() || TB.next() || w && !w.done && !w.fast); if (btn.hidden === !!on) btn.hidden = !on; if (on) { const s = tx(w ? 'skip' : TB.next() || 'ask') + (document.documentElement.classList.contains('phone') ? '' : '   V'); if (btn.textContent !== s) btn.textContent = s; } const b = GAME.ride; if (b && b.me && ends(b.r) && b.stop < 0 && b.s > L(b.r) - 75 && TB.said !== b.r) { TB.said = b.r; GAME.toast(tx('near'), true); } if (b && TB.parked() && !TB.ready()) { if (TB.offs !== b.r) { TB.offs = b.r; TB.offT = GAME.now() + 2.5; } else if (TB.offT && GAME.now() > TB.offT) { TB.offT = 0; GAME.toast(tx(GAME.tc.direction ? 'neu' : !GAME.tc.tail ? 'red' : 'off'), true); } } };
  addEventListener('keydown', e => { if (typeof GAME === 'undefined' || GAME.mode !== 'ride' || e.metaKey || e.ctrlKey) return; 
    /* снаружи пульт не слушает клавиши: ключ кабины поворачиваем сами */
    if (e.code === 'Digit0' && !TB.w && !GAME.paused && GAME.ride && GAME.ride.me && GAME.tc && !(TRAM.cab && TRAM.cab.active)) { if (!e.repeat && Math.abs(GAME.ride.v) < .1) { GAME.tc.master = GAME.tc.master === false; GAME.snd('event', 'click'); } return; }
    if (e.code === 'KeyT' && !e.repeat && !GAME.paused && !(TRAM.cab && TRAM.cab.active) && TB.parked() && GAME.tc.direction) { e.stopImmediatePropagation(); GAME.tc.direction = 0; GAME.tc.first = 1; TB.offT = GAME.now() + .3; GAME.snd('event', 'click'); return; }
    if (e.code === 'KeyV' && (TB.w || TB.ready())) { e.stopImmediatePropagation(); if (!e.repeat && !GAME.paused) TB.walk(); } else if (TB.w && !['Escape', 'KeyP', 'KeyU'].includes(e.code)) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);

  /* ---------- вход в игру ---------- */
  TB.drive = (k = 'core', T = 'X', e = 'BR') => {
    if (!TB.routes.length) return GAME.tram(); const s = T + (TB.on(T + 'R') && !TB.on(T + 'L') ? 'L' : 'R'), r = TB.get(k, s, e) || TB.get(k, T + 'R', e); if (!r) return GAME.tram(); const q = TB.on(s), was = TRAFFIC.out; if (q) { q.r = r; q.s = 46; q.lay = 0; if (q.m) { GAME.s.remove(q.m.root); q.m = null; } }
    let b = q || trams().find(o => o.r.tb.k === k && o !== GAME.ride) || trams()[0]; for (const o of trams()) if (o !== b && o.r === r && o.s < 130) o.s = 400; b.r = r; b.s = 46; b.sid = null; b.hz = null; b.lay = 0; if (b.m) { GAME.s.remove(b.m.root); b.m = null; } TB.said = TB.offs = null; const all = GAME.buses; TRAFFIC.out = r; try { GAME.buses = [b, ...all.filter(o => o !== b)]; GAME.tram(); } finally { TRAFFIC.out = was; GAME.buses = all; }
  };
  /* кнопка в гараже, у трамвая: рядом с «Поехать» */
  TB.menu = R => { if (!TB.routes.length) return; for (const [name, tip, go] of [[X + ' – ' + B, tx('d'), () => TB.drive()], ['Findel – Stadion', 'Findel – Stadion', () => TB.drive('full', 'F', 'SR')]]) { const b = document.createElement('button'), i = document.createElement('i'), s = document.createElement('span'), n = document.createElement('b'); i.textContent = 'T1'; i.style.background = '#5b2d8c'; n.textContent = name; s.append(n); b.append(i, s); b.title = tip; b.dataset.f = 'turnback'; b.onclick = () => { GARAGE.close(); go(); }; R.append(b); } };
  const hook = () => {
    document.body.append(dark, btn); const spawn = GAME.spawn, ui = GAME.ui, cam = GAME.camera, off = GAME.tramOff, move = GAME.moveBuses; GAME.moveBuses = function (dt) { clock = dt; return move.call(GAME, dt); };
    GAME.spawn = function () {
      spawn.call(GAME); if (!TB.routes.length) return; const J = MAP.routes; for (const r of TB.routes) r.back = J.indexOf(ends(r) ? TB.back(r) : TRAFFIC.out || TB.get('full', 'FR', 'SR')); GAME.buses = GAME.buses.filter(b => !b.r.tb || b.r === TRAFFIC.out || b.r === TRAFFIC.in);
      // трамваи всей линии ходят по тем же путям, но с настоящими конечными
      for (const b of trams()) if (!b.r.tb) { const p = at(b.r, b.s), r = TB.get('full', b.r === lines.out ? 'FR' : 'SR', b.r === lines.out ? 'SR' : 'FR'); b.s = clamp(idx(r, [p[0], p[2]]) * r.ds, 46, L(r) - 260); b.r = r; GAME.nextStop(b); }
      spread();
    };
    GAME.camera = function (dt) { cam.call(GAME, dt); camera(dt); }; GAME.tramOff = function () { quit(); return off.apply(GAME, arguments); };
    GAME.ui = function () {
      ui.apply(GAME, arguments); if (!TB.routes.length || !window.TRAM) return; const f = $('routes').querySelectorAll('.route'), T = [...f].find(e => e.querySelector('i').textContent === 'T1'); const go = k => () => { const L = trams().filter(q => q.r.tb.k === k).sort((p, q) => p.s - q.s), b = L[1] || L[0]; if (!b) return; GAME.enter('ride'); GAME.ride = b; if (!b.m) { b.m = BUS.make('tram', b.r.ref, b.r.b); GAME.s.add(b.m.root); } GAME.drawBuses(b.x, b.z, 0); }; if (T) { T.onclick = go('full'); const e = T.cloneNode(true); e.querySelector('b').textContent = X + ' – ' + B; e.onclick = go('core'); T.after(e); }
    };
  };
  const init = HUBS.init; HUBS.init = function (s) { try { hook(); } catch (e) { console.error('turnback', e); } return build(() => init.call(HUBS, s)); };
  const dep = TRAFFIC.depot; TRAFFIC.depot = function () { dep.apply(TRAFFIC, arguments); try { depot(); } catch (e) { console.error('turnback', e); } };
  const next = TIMES.next; TIMES.next = b => { if (!ends(b.r)) return next(b); if (b.nxOf !== b.r) { b.nxOf = b.r; b.nx = TB.back(b.r); if (b.r.tb.e[0] === 'S' && !b.me && TRAFFIC.in && TB.depotRuns /* днём в депо не уходят: иначе сбивается порядок через один */ && Math.random() < .3) b.nx = TB.get('dep', b.r.tb.e, 'D') || b.nx; } return b.nx; };
  { const g = window.GLACIS, up = g.update, lim = g.lim, guard = g.guard; g.update = () => { up(); update(); }; g.lim = b => { const d = TB.stop(b), v = lim(b); return Math.min(v, follow(b), d === Infinity ? 99 : d < .15 ? 0 : Math.sqrt(1.5 * d)); };
    g.guard = (b, v, dt) => { v = guard(b, v, dt); if (TB.w) return 0; const d = TB.stop(b); if (v <= 0 || d > v * v / 4.4 + v * .12 + .4) return v; if (b.gate !== undefined && b.gate - b.s <= d + .1 && (!TB.sT || GAME.now() - TB.sT > 6)) { TB.sT = GAME.now(); GAME.toast(tx(b.full ? 'full' : 'wait')); } return Math.max(0, d < .3 ? 0 : v - 2.6 * dt); }; }
}
