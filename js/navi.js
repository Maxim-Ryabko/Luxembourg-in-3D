/* Навигатор для свободной езды: маршрут по дорогам карты, подсказки поворотов, линия на картах, стрелки на асфальте.
   NAVI.init() — после GAME.ui() и GAME.mapBase(); NAVI.update(dt, x, z, a) — каждый кадр, пока игрок за рулём;
   NAVI.set(x, z, имя) — цель; NAVI.clear() — убрать. Файлы игры не меняет: линии дорисовывает поверх GAME.drawMini и GAME.drawBig. */
'use strict';
(() => {
  const TX = {
    btn: { en: 'Navigator', lb: 'Navigatioun', ru: 'Навигатор' }, where: { en: 'Where to?', lb: 'Wouhin geet et?', ru: 'Куда едем?' },
    find: { en: 'Street or place', lb: 'Strooss oder Plaz', ru: 'Улица или место' }, none: { en: 'Nothing found', lb: 'Näischt fonnt', ru: 'Ничего не нашлось' },
    hint: { en: 'Click the map to set your destination', lb: 'Klick op d’Kaart, fir d’Zil ze setzen', ru: 'Нажмите на карту, куда ехать' },
    stop: { en: 'End navigation', lb: 'Navigatioun ophalen', ru: 'Убрать маршрут' }, point: { en: 'Point on the map', lb: 'Punkt op der Kaart', ru: 'Точка на карте' },
    noway: { en: 'No road leads there', lb: 'Et féiert keng Strooss dohin', ru: 'Туда нет дороги' }, out: { en: 'This point is off the map', lb: 'Dëse Punkt ass ausserhalb vun der Kaart', ru: 'Эта точка за краем карты' },
    done: { en: 'You have arrived: ', lb: 'Ukomm: ', ru: 'Приехали: ' }, re: { en: 'New route', lb: 'Neie Wee', ru: 'Новый маршрут' },
    left: { en: 'turn left', lb: 'lénks ofbéien', ru: 'налево' }, right: { en: 'turn right', lb: 'riets ofbéien', ru: 'направо' },
    kleft: { en: 'keep left', lb: 'lénks halen', ru: 'держитесь левее' }, kright: { en: 'keep right', lb: 'riets halen', ru: 'держитесь правее' },
    back: { en: 'make a U-turn', lb: 'ëmdréinen', ru: 'развернитесь' }, ahead: { en: 'straight ahead', lb: 'riicht aus', ru: 'прямо' }, goal: { en: 'destination', lb: 'Zil', ru: 'цель' },
    m: { en: 'm', lb: 'm', ru: 'м' }, km: { en: 'km', lb: 'km', ru: 'км' }, min: { en: 'min', lb: 'Min.', ru: 'мин' }
  };
  const T = k => TX[k][LANG] || TX[k].en, round = n => LANG === 'ru' ? `на кольце ${n}-й съезд` : LANG === 'lb' ? `am Rondpoint déi ${n}. Ausfaart` : `at the roundabout, exit ${n}`;
  const OK = new Set([0, 1, 2, 3, 4, 5, 9]), KMH = [95, 75, 50, 48, 45, 28, 0, 0, 0, 45], TOP = 110 / 3.6;
  const num = v => LANG === 'en' ? String(v) : String(v).replace('.', ','), dist = m => m >= 950 ? num((m / 1000).toFixed(1)) + ' ' + T('km') : Math.max(10, Math.round(m / 10) * 10) + ' ' + T('m');
  const el = (n, c, s) => { const e = document.createElement(n); if (c) e.className = c; if (s) e.textContent = s; return e; };

  /* ---------- граф: каждое направление каждого отрезка — отдельное ребро ---------- */
  let E = null;
  function graph() {
    const A = [], B = [], W = [], Lm = [], Sec = [], H = [], out = new Map(), X = MAP.X, Z = MAP.Z, key = i => Math.round(X[i] * 4) * 65536 + Math.round(Z[i] * 4), seg = new Map();
    for (let w = 0; w < MAP.wayLen.length; w++) { const c = MAP.wayCls[w]; if (!OK.has(c)) continue;
      for (let a = MAP.start[w]; a < MAP.start[w + 1] - 1; a++) { const l = Math.hypot(X[a + 1] - X[a], Z[a + 1] - Z[a]); if (l < .01 || !MAP.inside(X[a], Z[a]) && !MAP.inside(X[a + 1], Z[a + 1])) continue;
        for (const [p, q] of MAP.wayF[w] & 1 ? [[a, a + 1]] : [[a, a + 1], [a + 1, a]]) { const e = A.length, k = key(p); A.push(p); B.push(q); W.push(w); Lm.push(l); Sec.push(l / KMH[c] * 3.6); H.push(Math.atan2(X[q] - X[p], Z[q] - Z[p])); const o = out.get(k); o ? o.push(e) : out.set(k, [e]); const s = seg.get(a); s ? s.push(e) : seg.set(a, [e]); } } }
    E = { A, B, W, L: Lm, sec: Sec, H, n: A.length, seg, next: A.map((_, e) => out.get(key(B[e])) || []) };
    // связная часть города: отсюда можно доехать куда угодно и вернуться; дороги, уходящие за край карты, не берём
    const n = E.n, prev = Array.from({ length: n }, () => []); E.next.forEach((L, e) => { for (const f of L) prev[f].push(e); });
    const walk = (s, G) => { const V = new Uint8Array(n), q = [s]; V[s] = 1; let c = 0; while (q.length) { const e = q.pop(); c++; for (const f of G[e]) if (!V[f]) { V[f] = 1; q.push(f); } } return [V, c]; };
    let best = null; for (let s = 0; s < n && !(best && best[1] > n * .6); s += Math.max(1, n / 40 | 0)) { const [f, c] = walk(s, E.next); if (best && c < best[1]) continue; const [b] = walk(s, prev), v = f.map((q, i) => q & b[i]), k = v.reduce((x, y) => x + y, 0); if (!best || k > best[1]) best = [v, k]; }
    E.main = best[0]; E.share = best[1] / n;
  }
  /* ближайшие отрезки к точке: [{e, t, d}], на мосту и под мостом различаем по высоте */
  function near(x, z, R, y) {
    const S = new Map(), r = Math.ceil(R / 40), ci = Math.floor(x / 40), cj = Math.floor(z / 40);
    for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) for (const s of MAP.grid.get((ci + i) * 10007 + cj + j) || []) { const a = MAP.segA[s], es = (E.seg.get(a) || []).filter(e => E.main[e]); if (!es.length || S.has(a)) continue;
      const ax = MAP.X[a], az = MAP.Z[a], bx = MAP.X[a + 1] - ax, bz = MAP.Z[a + 1] - az, t = clamp(((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz || 1), 0, 1), d = Math.hypot(x - ax - bx * t, z - az - bz * t); if (d > R) continue;
      if (y !== undefined) { const up = (MAP.ptF[a] | MAP.ptF[a + 1]) & 1, h = up ? lerp(MAP.Y[a], MAP.Y[a + 1], t) : MAP.ground(ax + bx * t, az + bz * t); if (Math.abs(h - y) > 4 + d * .3) continue; }
      S.set(a, es.map(e => ({ e, t: E.A[e] === a ? t : 1 - t, d }))); }
    return [...S.values()].flat().sort((p, q) => p.d - q.d);
  }
  const turn = (a, b) => { const d = Math.abs(wrap(b - a)); return d > 2.7 ? 60 : d > 1 ? 4 : d > .5 ? 1.5 : 0; };
  /* простая дорога важнее пары секунд: каждый съезд, каждая развилка и каждый перестрой с улицы на улицу стоят времени */
  const extra = (e, f) => { const a = MAP.wayCls[E.W[e]], b = MAP.wayCls[E.W[f]]; if (b === 9) return a !== 9 ? 16 : E.next[e].length > 1 ? 9 : 0; if (a === 9 && b < 2) return 5; return E.next[e].length > 1 && MAP.wayName[E.W[e]] !== MAP.wayName[E.W[f]] ? 2.5 : 0; };
  /* A* по рёбрам: начало уже внутри ребра, поэтому у него своё состояние n + i */
  function search(from, to, gx, gz) {
    const n = E.n, G = new Map(), P = new Map(), shut = new Set(), goal = new Map(); for (const q of to) if (!goal.has(q.e) || goal.get(q.e) > q.t) goal.set(q.e, q.t);
    const hp = [], push = (f, s) => { let i = hp.push([f, s]) - 1; while (i) { const p = i - 1 >> 1; if (hp[p][0] <= hp[i][0]) break; [hp[p], hp[i]] = [hp[i], hp[p]]; i = p; } }, pop = () => { const r = hp[0], l = hp.pop(); if (hp.length) { hp[0] = l; for (let i = 0; ;) { let c = 2 * i + 1; if (c >= hp.length) break; if (c + 1 < hp.length && hp[c + 1][0] < hp[c][0]) c++; if (hp[i][0] <= hp[c][0]) break; [hp[i], hp[c]] = [hp[c], hp[i]]; i = c; } } return r; };
    const h = e => Math.hypot(MAP.X[E.A[e]] - gx, MAP.Z[E.A[e]] - gz) / TOP;
    from.forEach((q, i) => { G.set(n + i, q.cost); push(q.cost + h(q.e), n + i); });
    while (hp.length) { const [, s] = pop(); if (shut.has(s)) continue; shut.add(s);
      if (s >= 2 * n) { const L = []; let q = P.get(s); while (q !== undefined) { L.push(q); q = P.get(q); } return { edges: L.reverse().map(v => v >= n ? from[v - n].e : v), t0: from[L[0] - n].t, t1: goal.get(s - 2 * n) }; }
      const st = s >= n ? from[s - n] : null, e = st ? st.e : s, g = G.get(s), t0 = st ? st.t : 0;
      if (goal.has(e) && goal.get(e) >= t0) { const c = g + (goal.get(e) - t0) * E.sec[e], k = 2 * n + e; if (!(G.get(k) <= c)) { G.set(k, c); P.set(k, s); push(c, k); } }
      const c0 = g + (1 - t0) * E.sec[e]; let b = P.get(s), bl = E.L[e]; if (b >= n) b = from[b - n] && from[b - n].e; if (bl > 35) b = undefined; for (const f of E.next[e]) { if (shut.has(f)) continue; const c = c0 + turn(E.H[e], E.H[f]) + (b !== undefined && Math.abs(wrap(E.H[f] - E.H[b])) > 2.7 && Math.abs(wrap(E.H[f] - E.H[e])) < 2.7 ? 25 : 0) + (NAVI.plain === false ? 0 : extra(e, f)); if (!(G.get(f) <= c)) { G.set(f, c); P.set(f, s); push(c + h(f), f); } } }
    return null;
  }
  const comp = (x, z, a, y) => { let L = near(x, z, 45, y); if (!L.length) L = near(x, z, 45); if (!L.length) L = near(x, z, 400); if (!L.length) L = near(x, z, 1200); const d0 = L.length ? L[0].d : 0; return L.filter(q => q.d < d0 + 14).slice(0, 10).map(q => ({ ...q, cost: (q.d - d0) * .8 + (Math.cos(E.H[q.e] - a) < -.2 ? 25 : 0) })); };

  /* ---------- маршрут: точки и манёвры ---------- */
  function route(x, z, a, y, gx, gz) {
    if (!E) graph(); const from = comp(x, z, a, y); if (!from.length) return null; const L = near(gx, gz, 60), far = L.length ? L : near(gx, gz, 500), seen = new Set();
    for (const q of far) { const id = E.W[q.e]; if (seen.has(id)) continue; seen.add(id); if (seen.size > 8) break; const r = search(from, far.filter(p => E.W[p.e] === id && p.d < q.d + 1), gx, gz); if (r) return shape(r); } return null;
  }
  function shape({ edges, t0, t1 }) {
    const X = MAP.X, Z = MAP.Z, p = [], at = (e, t) => [lerp(X[E.A[e]], X[E.B[e]], t), lerp(Z[E.A[e]], Z[E.B[e]], t)]; let m = 0, sec = 0; const node = [];
    edges.forEach((e, i) => { const s = i ? 0 : t0, f = i === edges.length - 1 ? t1 : 1; if (!i) p.push({ q: at(e, s), m: 0, e, sec: 0 }); const l = E.L[e] * Math.max(f - s, 0); m += l; sec += E.sec[e] * Math.max(f - s, 0); p.push({ q: at(e, f), m, e, sec }); node.push(m); });
    const R = { x: p.map(v => v.q[0]), z: p.map(v => v.q[1]), m: p.map(v => v.m), e: p.map(v => v.e), sec: p.map(v => v.sec), len: m, time: sec, turns: [] };
    const head = d => { const a = pos(R, clamp(d - 5, 0, m)), b = pos(R, clamp(d + 5, 0, m)); return Math.atan2(b[0] - a[0], b[1] - a[1]); }, rb = e => MAP.wayF[E.W[e]] & 16, name = i => { const C = new Map(); let b = '', d = 0; for (let j = i; j < edges.length && d < 60; j++) { const l = E.L[edges[j]]; d += l; if (rb(edges[j])) continue; const s = MAP.names[MAP.wayName[E.W[edges[j]]]]; if (!s) continue; C.set(s, (C.get(s) || 0) + l); if (!b || C.get(s) > C.get(b)) b = s; } return b; }; // улица, по которой едем дольше всего сразу после поворота
    for (let i = 0; i + 1 < edges.length; i++) { const e = edges[i], f = edges[i + 1], d = node[i];
      if (rb(f) && !rb(e)) { let n = 0, j = i + 1; for (; j + 1 < edges.length && rb(edges[j]); j++) { if (E.next[edges[j]].some(q => !rb(q))) n++; if (!rb(edges[j + 1])) break; } if (j + 1 < edges.length) { R.turns.push({ m: d, k: 'round', n: Math.max(n, 1), a: wrap(head(Math.min(node[j] + 14, m)) - head(Math.max(d - 14, 0))), s: name(j + 1) }); } i = j; continue; }
      if (rb(f)) continue; const alt = E.next[e].filter(q => q !== f && Math.abs(wrap(E.H[q] - E.H[e])) < 2.7), u = wrap(E.H[f] - E.H[e]); if (Math.abs(u) > 2.7) { R.turns.push({ m: d, k: 'back', a: u, s: name(i + 1) }); continue; } const nm = q => MAP.wayName[E.W[q]]; if (!alt.length && nm(e) === nm(f)) continue; // свернуть больше некуда: говорим, только если это другая улица
      const w = wrap(head(Math.min(d + 12, m)) - head(Math.max(d - 12, 0))), b = Math.abs(w) > Math.abs(u) ? w : u; if (Math.abs(b) > .62) { R.turns.push({ m: d, k: b > 0 ? 'left' : 'right', a: b, s: name(i + 1) }); continue; }
      if (!alt.length) continue; const o = alt.map(q => wrap(E.H[q] - E.H[e])).sort((p, q) => Math.abs(p) - Math.abs(q))[0], cl = MAP.wayCls[E.W[f]], ce = MAP.wayCls[E.W[e]]; if (Math.abs(o) < .7 && (cl === 9 && ce !== 9 && ce < 2 || Math.abs(u) > Math.abs(o) + .12 && Math.abs(u) > .2 || ce === 9 && cl === 9 && !(Math.abs(u) < .12 && Math.abs(o) > Math.abs(u) + .15) /* дорога и так идёт прямо, вбок уходит другая */)) R.turns.push({ m: d, ramp: cl === 9, k: u > o ? 'kleft' : 'kright', a: u > o ? .5 : -.5, s: name(i + 1) }); }
    // два узла одного перекрёстка: один поворот
    // угол берём по самой дороге от начала первого до конца последнего: у каждого поворота окно ±12 м, и простая сумма считала один изгиб дважды, поэтому «налево» становилось «развернитесь»
    for (let i = R.turns.length - 1; i > 0; i--) { const p = R.turns[i - 1], q = R.turns[i], keep = v => v.k === 'kleft' || v.k === 'kright', end = q.end || q.m, near = q.m - p.m <= 26, slip = keep(p) && !keep(q) && q.k !== 'back' && q.a * p.a > 0 && q.m - p.m <= 60; if (p.k === 'round' || q.k === 'round' || !near && !slip) continue;
      const s = wrap(head(Math.min(end + 12, m)) - head(Math.max(p.m - 12, 0))), g = Math.abs(s); if (g < .3) { const v = [p, q].find(v => v.ramp); if (v) R.turns.splice(i - 1, 2, v); else { R.turns.splice(i - 1, 2); i--; } continue; } p.k = g > 2.7 ? 'back' : g < .62 ? s > 0 ? 'kleft' : 'kright' : s > 0 ? 'left' : 'right'; p.a = s; p.s = q.s || p.s; p.end = end; R.turns.splice(i, 1); }
    return R;
  }
  function pos(R, d) { let a = 0, b = R.m.length - 1; while (b - a > 1) { const c = a + b >> 1; R.m[c] <= d ? a = c : b = c; } const l = R.m[b] - R.m[a], t = l > 0 ? clamp((d - R.m[a]) / l, 0, 1) : 0; return [lerp(R.x[a], R.x[b], t), lerp(R.z[a], R.z[b], t), b, t]; }

  /* ---------- состояние ---------- */
  /* во время вызова по рации свой маршрут игрока (синий) откладывается в own и потом возвращается, а путь к вызову салатовый; side — второй маршрут на картах: предложенный вызов или отложенный свой */
  let own = null, side = null, sx = 0, sz = 0; const BLUE = '#1f6fe0', LIME = '#c8ff1f', live = () => { const q = typeof MISSION !== 'undefined' && MISSION.run; return !!q && !!q.live && !q.over; };
  let R = null, goal = null, here = 0, off = 0, wrong = 0, cool = 0, tick = 0, ui = null, arrows = null, last = [0, 0, 0];
  /* навигатор только для свободной езды: на смене с рейсом дорогу показывает job.js */
  const free = () => !!GAME.player && !(typeof JOB !== 'undefined' && JOB.run);
  const Y = () => GAME.player ? GAME.player.y : undefined, toast = (s, ok) => GAME.toast && GAME.toast(s, ok);
  function plan(x, z, a) { const r = route(x, z, a, Y(), goal.x, goal.z); if (r) { R = r; here = 0; off = wrong = 0; cool = 2.5; tick = 0; } return !!r; }
  function set(x, z, name) {
    if (!MAP.inside(x, z)) { toast(T('out')); return false; } const [px, pz, pa] = GAME.focus(), was = goal; goal = { x, z, name: name || '', call: live() }; if (!plan(px, pz, pa)) { goal = was; toast(T('noway')); return false; }
    if (!name) { const r = MAP.roadsAt(x, z, 25).filter(q => MAP.names[MAP.wayName[q.w]]).sort((p, q) => p.d - q.d)[0]; goal.name = r ? MAP.names[MAP.wayName[r.w]] : T('point'); } show(); return true;
  }
  /* цель выбрал сам игрок: во время вызова меняем только его отложенный маршрут */
  function pick0(x, z, name) { if (!live()) return set(x, z, name); if (!MAP.inside(x, z)) { toast(T('out')); return false; } const [px, pz, pa] = GAME.focus(), r = route(px, pz, pa, Y(), x, z); if (!r) { toast(T('noway')); return false; } own = { x, z, name: name || T('point') }; side = { R: r, col: BLUE }; sx = px; sz = pz; return true; }
  /* предложенный вызов: показать путь к нему, свой маршрут не трогая; без координат — убрать */
  function hint2(x, z) { if (x === undefined) { if (!own) side = null; return null; } const [px, pz, pa] = GAME.focus(), r = route(px, pz, pa, Y(), x, z); side = r && { R: r, col: LIME }; return r; }
  function back(x, z, a) {
    if (live()) { if (own && Math.hypot(own.x - x, own.z - z) < 14) { toast(T('done') + own.name, true); own = side = null; } if (own && Math.hypot(x - sx, z - sz) > 90) { sx = x; sz = z; const r = route(x, z, a, Y(), own.x, own.z); if (r) side = { R: r, col: BLUE }; } return; }
    if (own) { const o = own; own = side = null; if (typeof MISSION !== 'undefined' && MISSION.run && !MISSION.run.live) return; clear(); set(o.x, o.z, o.name); } else if (goal && goal.call) clear();
  }
  function clear() { if (live() && goal && !goal.call) { own = goal; side = { R, col: BLUE }; [sx, sz] = GAME.focus(); } R = goal = null; if (ui) ui.card.hidden = true; if (arrows) arrows.count = 0; }
  /* где мы на маршруте: ищем рядом с прошлым местом, чтобы не перескочить на соседнюю улицу */
  function locate(x, z) { let bd = 1e9, bm = here, dir = 0; const lo = here - 30, hi = here + 90; for (let i = 1; i < R.m.length; i++) { if (R.m[i] < lo) continue; if (R.m[i - 1] > hi) break; const ax = R.x[i - 1], az = R.z[i - 1], bx = R.x[i] - ax, bz = R.z[i] - az, t = clamp(((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz || 1), 0, 1), d = Math.hypot(x - ax - bx * t, z - az - bz * t); if (d < bd - .01) { bd = d; bm = lerp(R.m[i - 1], R.m[i], t); dir = Math.atan2(bx, bz); } } return [bd, bm, dir]; }
  function update(dt, x, z, a) {
    if (free()) back(x, z, a); if (!R || !free()) return; last = [x, z, a]; cool -= dt; const [d, m, h] = locate(x, z), v = Math.abs(GAME.player.v || 0); here = m;
    if (R.len - here < 14 && d < 25 || Math.hypot(goal.x - x, goal.z - z) < 14) { const n = goal.name, q = typeof MISSION !== 'undefined' && MISSION.run; clear(); if (!q || q.over) toast(T('done') + n, true); /* в миссии о прибытии говорит она сама, иначе кажется, что всё уже сделано */ return; }
    off = d > 20 ? off + dt : 0; wrong = d < 20 && v > 2 && GAME.player.v > 0 && Math.cos(a - h) < -.6 ? wrong + dt : 0;
    if ((off > 1 || wrong > 2.5) && cool < 0) { cool = 2.5; if (plan(x, z, a)) toast(T('re'), true); }
    if ((tick -= dt) < 0) { tick = .2; show(); lay(); }
  }

  /* ---------- подсказка ---------- */
  const ICON = { left: 'M34 56V34Q34 26 26 26H12M22 14L10 26L22 38', right: 'M26 56V34Q26 26 34 26H48M38 14L50 26L38 38', kleft: 'M36 56V40L20 22M20 40V20H40', kright: 'M24 56V40L40 22M40 40V20H20', back: 'M42 56V26Q42 12 30 12T18 26V44M8 34L18 46L28 34', ahead: 'M30 56V10M18 22L30 9L42 22', round: 'M30 58V46M30 46A13 13 0 1 1 41 26M40 12L43 27L28 28', goal: 'M18 58V8M18 10H46L38 20L46 30H18' };
  function show() {
    if (!ui || !R) return; const c = ui.card, n = R.turns.find(q => q.m > here - 4), left = R.len - here, k = n ? n.k : 'goal', dn = n ? n.m - here : left, i = pos(R, here), sec = R.time - lerp(R.sec[Math.max(i[2] - 1, 0)], R.sec[i[2]], i[3]); let kind = k, main = dist(dn), sub = k === 'round' ? round(n.n) : k === 'goal' ? T('goal') + ': ' + goal.name : T(k); if (dn > 700 && k !== 'goal') kind = 'ahead';
    if (n && n.s) sub += ', ' + n.s; c.hidden = false; ui.path.setAttribute('d', ICON[kind]); ui.dist.textContent = dn < 12 && k !== 'goal' ? T(k === 'round' ? 'ahead' : k) : main; ui.text.textContent = sub[0].toUpperCase() + sub.slice(1); ui.rest.textContent = `${goal.name}: ${dist(left)}, ${Math.max(1, Math.round((sec + 12 * R.turns.filter(q => q.m > here).length) / 60))} ${T('min')}`;
  }
  /* стрелки на своей полосе, каждые 11 м, не ближе носа машины */
  function lay() {
    if (!arrows) { const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute([0, 0, 2.8, 1.2, 0, .4, 1.2, 0, -1.8, 0, 0, .6, -1.2, 0, .4, -1.2, 0, -1.8], 3)); g.setIndex([0, 1, 2, 0, 2, 3, 0, 3, 5, 0, 5, 4]); arrows = new T3.InstancedMesh(g, new T3.MeshBasicMaterial({ color: '#ffc928', transparent: true, opacity: .88, depthWrite: false, side: T3.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), 30); arrows.frustumCulled = false; arrows.renderOrder = 2; arrows.name = 'navi'; GAME.s.add(arrows); }
    const M = new T3.Matrix4(), Q = new T3.Quaternion(), O = new T3.Euler(0, 0, 0, 'YXZ'), S = new T3.Vector3(1, 1, 1), V = new T3.Vector3(); let n = 0, y = Y() ?? MAP.ground(last[0], last[1]);
    for (let d = Math.ceil((here + 9) / 11) * 11; d < R.len && n < 30; d += 11) { const p = pos(R, Math.max(d - 3, 0)), q = pos(R, Math.min(d + 3, R.len)), a = Math.atan2(q[0] - p[0], q[1] - p[1]), c = pos(R, d), w = E.W[R.e[c[2]]], hw = MAP.wayW[w] / 20, L = Math.max(1, MAP.wayL[w]), o = MAP.wayF[w] & 1 ? 0 : hw / Math.max(1, L >> 1) / 2, x = c[0] - Math.cos(a) * o, z = c[1] + Math.sin(a) * o, h = MAP.surface(x, z, y).y, f = MAP.surface(x + Math.sin(a) * 2, z + Math.cos(a) * 2, h).y; y = h; O.set(-Math.atan2(clamp(f - h, -.6, .6), 2), a, 0); M.compose(V.set(x, h + .2, z), Q.setFromEuler(O), S); arrows.setMatrixAt(n++, M); }
    arrows.material.color.set(goal.call ? LIME : '#ffc928'); arrows.count = n; arrows.instanceMatrix.needsUpdate = true;
  }
  function line(g, X, Z, w, from, R, col) { if (!R) return; const lime = col === LIME, p = pos(R, from); g.lineJoin = g.lineCap = 'round'; for (const [c, k] of [[lime ? '#10201a' : '#ffffff', w * 1.7], [col, w]]) { g.strokeStyle = c; g.lineWidth = k; g.beginPath(); g.moveTo(X(p[0]), Z(p[1])); for (let i = p[2]; i < R.m.length; i++) g.lineTo(X(R.x[i]), Z(R.z[i])); g.stroke(); } const x = X(R.x[R.x.length - 1]), z = Z(R.z[R.z.length - 1]); g.fillStyle = lime ? LIME : '#e9ac1c'; g.strokeStyle = '#1d2a26'; g.lineWidth = w * .4; g.beginPath(); g.arc(x, z, w * 1.5, 0, 7); g.fill(); g.stroke(); }

  /* ---------- больницы: белый плюс в синем круге (красный крест брать нельзя, это охраняемый знак) ---------- */
  const HOSP = (EM.HOSP || [['CHL', -2113, -745]]).map(([n, x, z]) => [n, x, z, 0, n === 'CHL' ? 'Centre Hospitalier de Luxembourg' : '']), WORDS = ' hospital hôpital spidol klinik больница';
  function plus(g, x, y, r, s, f) { g.save(); g.fillStyle = '#1f6fe0'; g.strokeStyle = '#fff'; g.lineWidth = r * .22; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.fillRect(x - r * .58, y - r * .18, r * 1.16, r * .36); g.fillRect(x - r * .18, y - r * .58, r * .36, r * 1.16); g.font = `700 ${f}px Arial`; g.textAlign = 'center'; g.textBaseline = 'top'; g.lineJoin = 'round'; g.lineWidth = f * .26; g.strokeText(s, x, y + r * 1.25); g.fillStyle = '#174a9c'; g.fillText(s, x, y + r * 1.25); g.restore(); }

  /* ---------- выбор цели ---------- */
  let streets = null;
  const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, ' ');
  function lookup(s) {
    if (!streets) { const M = new Map(); for (let w = 0; w < MAP.wayLen.length; w++) { const n = MAP.names[MAP.wayName[w]]; if (!n || !OK.has(MAP.wayCls[w])) continue; const i = MAP.start[w] + (MAP.wayLen[w] >> 1); if (!MAP.inside(MAP.X[i], MAP.Z[i])) continue; const v = M.get(n); if (!v || v[3] < MAP.wayLen[w]) M.set(n, [n, MAP.X[i], MAP.Z[i], MAP.wayLen[w]]); } streets = [...M.values()]; }
    const q = norm(s.trim()); if (!q) return [HOSP[0], ...PLACES_LIST.slice(0, 13)]; const all = [...HOSP, ...PLACES_LIST, ...(CITY.schools || []), ...streets].map(p => { const i = norm(p[0]).indexOf(q); return [i < 0 && HOSP.includes(p) ? norm(p[4] + WORDS).indexOf(q) : i, p]; }).filter(v => v[0] >= 0).sort((a, b) => (a[0] > 0) - (b[0] > 0) || a[1][0].length - b[1][0].length); return all.slice(0, 14).map(v => v[1]);
  }
  function list() { ui.list.replaceChildren(); const L = lookup(ui.find.value); for (const p of L) { const b = el('button', '', p[0]); b.onclick = () => { if (pick0(p[1], p[2], p[0])) close(); }; ui.list.append(b); } if (!L.length) ui.list.append(el('p', '', T('none'))); }
  const close = () => { ui.find.blur(); if (!$('bigmap').hidden) $('map-close').click(); }, open = () => { if (free() && $('bigmap').hidden) $('b-map').click(); };
  function words() { ui.lang = LANG; ui.btn.textContent = T('btn'); ui.x.setAttribute('aria-label', T('stop')); ui.h.textContent = T('where'); ui.find.placeholder = T('find'); ui.find.setAttribute('aria-label', T('find')); ui.stop.textContent = T('stop'); }
  function init() {
    if (ui) return; const css = el('style'); css.textContent = `#navi { position: absolute; left: 1rem; top: 5.9rem; width: 19.5rem; display: grid; grid-template-columns: auto 1fr auto; align-items: center; gap: .1rem .8rem; padding: .6rem .5rem .6rem .8rem; background: var(--green); color: var(--panel); border-radius: var(--r); box-shadow: var(--shadow); } #navi svg { width: 3.1rem; height: 3.3rem; grid-row: 1 / 3; } #navi b { font: 700 2rem/1 var(--head); } #navi span { grid-column: 2 / 4; font-size: 1rem; line-height: 1.25; } #navi i { grid-column: 1 / 4; margin-top: .35rem; padding-top: .35rem; border-top: 1px solid #ffffff33; font-style: normal; font-size: .88rem; color: #d5dccd; } #navi button { width: 2.2rem; height: 2.2rem; border: 0; border-radius: var(--r); background: none; font-size: 1.4rem; line-height: 1; } #navi button:hover { background: #ffffff22; }
#navi-pick { position: absolute; left: 1rem; top: 1rem; bottom: 1rem; width: 17rem; display: flex; flex-direction: column; gap: .6rem; padding: 1rem; background: var(--panel); border-radius: var(--r); box-shadow: var(--shadow); text-align: left; } #navi-pick input { width: 100%; padding: .55rem .7rem; border: 1px solid var(--line); border-radius: var(--r); background: #fffaf0; -webkit-user-select: text; user-select: text; } #navi-pick div { flex: 1; min-height: 0; overflow-y: auto; display: flex; flex-direction: column; gap: .3rem; scrollbar-width: thin; } #navi-pick div button { border: 0; border-radius: var(--r); padding: .5rem .7rem; background: var(--hover); font-weight: 700; text-align: left; } #navi-pick div button:hover { background: var(--press); } #navi-pick p { margin: 0; color: var(--soft); font: 1rem/1.3 var(--body); text-align: left; } #navi-pick > button { border: 0; border-radius: var(--r); padding: .6rem; background: var(--acc); color: #fff6e4; font-weight: 700; }
#hud #b-navi { position: absolute; right: 1rem; bottom: 15.5rem; width: 14rem; padding: .55rem .9rem; border: 1px solid var(--line); border-radius: var(--r); background: var(--gold); box-shadow: var(--shadow); font-weight: 700; font-size: .95rem; } #hud #b-navi:hover { background: var(--gold2); }
.navi-pick #map { margin-left: 18rem; max-width: calc(100vw - 21rem); } .navi-pick > p { margin-left: 18rem; } @media (max-width: 860px) { #hud #b-navi { width: 9rem; bottom: 17.5rem; } .navi-pick > p { margin-left: 0; } #navi { top: 9.4rem; width: min(19.5rem, calc(100vw - 2rem)); } #navi-pick { width: auto; right: 1rem; top: auto; height: 38vh; } .navi-pick #map { margin: 0 0 38vh; max-width: calc(100vw - 2rem); } }`; document.head.append(css);
    const card = el('div'), NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'), path = document.createElementNS(NS, 'path'); card.id = 'navi'; card.hidden = true; svg.setAttribute('viewBox', '0 0 60 66'); svg.setAttribute('aria-hidden', 'true'); for (const [k, v] of [['fill', 'none'], ['stroke', '#f7bd31'], ['stroke-width', '7'], ['stroke-linecap', 'round'], ['stroke-linejoin', 'round']]) path.setAttribute(k, v); svg.append(path);
    const d = el('b'), x = el('button', '', '×'), text = el('span'), rest = el('i'); x.onclick = clear; card.append(svg, d, x, text, rest); $('hud').append(card);
    const btn = el('button'); btn.id = 'b-navi'; btn.title = 'Z'; btn.hidden = true; btn.onclick = open; $('hud').append(btn);
    const pick = el('div'), h = el('h2'), find = el('input'), box = el('div'), stop = el('button'); pick.id = 'navi-pick'; pick.hidden = true; find.type = 'search'; find.autocomplete = 'off'; find.oninput = list; find.onkeydown = e => { if (e.key !== 'Escape') e.stopPropagation(); if (e.key === 'Enter' && box.firstChild && box.firstChild.click) box.firstChild.click(); }; find.onkeyup = e => e.stopPropagation(); stop.onclick = () => { if (live() && own) own = side = null; else clear(); close(); }; pick.append(h, find, box, stop); $('bigmap').append(pick);
    ui = { card, path, dist: d, text, rest, x, btn, pick, h, find, list: box, stop }; words();
    // за рулём щелчок по большой карте ставит цель, а не уносит камеру
    $('bigmap').addEventListener('click', e => { if (e.target !== $('map') || !free()) return; e.stopImmediatePropagation(); e.preventDefault(); const b = $('map').getBoundingClientRect(), s = parseFloat(getComputedStyle($('map')).borderLeftWidth) || 0, w = MAP.iw * 3, q = MAP.ih * 3; if (pick0(MAP.x0 + (e.clientX - b.left - s) / (b.width - 2 * s) * w, MAP.z0 + (e.clientY - b.top - s) / (b.height - 2 * s) * q)) close(); }, true);
    addEventListener('keydown', e => { if (e.code === 'KeyZ' && !e.repeat && !e.metaKey && !e.ctrlKey && free()) $('bigmap').hidden ? open() : close(); });
    const mini = GAME.drawMini, big = GAME.drawBig, hint = document.querySelector('#bigmap > p');
    GAME.drawMini = function () { mini.call(GAME); const on = free(); btn.hidden = !on; if (ui.lang !== LANG) words(); if (!on) { own = side = null; if (R) clear(); } const g = $('mini').getContext('2d'), [x, z, a] = GAME.focus(), k = GAME.k * 2.6, H = HOSP.map(p => { const c = Math.cos(a - Math.PI), s = Math.sin(a - Math.PI), u = (p[1] - x) * k, v = (p[2] - z) * k; return [220 + u * c - v * s, 220 + u * s + v * c, p[0]]; }).filter(p => Math.abs(p[0] - 220) < 260 && Math.abs(p[1] - 220) < 260); if (!R && !side && !H.length) return; g.save();
      if (R || side) { g.setTransform(1, 0, 0, 1, 0, 0); g.translate(220, 220); g.rotate(a - Math.PI); if (side) line(g, v => (v - x) * k, v => (v - z) * k, 14, 0, side.R, side.col); line(g, v => (v - x) * k, v => (v - z) * k, 9, here, R, goal && goal.call ? LIME : BLUE); } g.setTransform(1, 0, 0, 1, 0, 0); for (const p of H) plus(g, p[0], p[1], 19, p[2], 25); g.setTransform(1, 0, 0, 1, 220, 220); g.fillStyle = '#c8232c'; g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, -17); g.lineTo(12, 13); g.lineTo(0, 6); g.lineTo(-12, 13); g.closePath(); g.fill(); g.stroke(); g.restore(); };
    GAME.drawBig = function () { big.call(GAME); const on = free(), pins = () => { const g = $('map').getContext('2d'); HOSP.forEach((p, i) => plus(g, (p[1] - MAP.x0) * GAME.k, (p[2] - MAP.z0) * GAME.k, i ? 22 : 34, p[0], i ? 26 : 42)); }; words(); pick.hidden = !on; $('bigmap').classList.toggle('navi-pick', on); if (hint) hint.textContent = on ? T('hint') : t('mapHint'); stop.hidden = !R && !own; if (!on) return pins(); find.value = ''; list(); { const g = $('map').getContext('2d'), X = v => (v - MAP.x0) * GAME.k, Z = v => (v - MAP.z0) * GAME.k; if (side) line(g, X, Z, 10, 0, side.R, side.col); line(g, X, Z, goal && goal.call ? 10 : 7, here, R, goal && goal.call ? LIME : BLUE); } pins(); };
  }
  window.NAVI = { init, set, clear, update, hint: hint2, get own() { return own; }, get side() { return side; }, route, get graph() { return E; }, get path() { return R; }, get goal() { return goal; }, get here() { return here; } };
})();
