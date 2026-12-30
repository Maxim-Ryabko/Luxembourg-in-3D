/* Вызовы по рации и напарник. Пока игрок просто ездит на машине полиции, скорой или SAMU, диспетчер время от времени присылает случайный вызов неподалёку.
   Шаги вызова такие же, как у миссий (mission.js). На часть вызовов вместе с игроком едет вторая машина (mate): она идёт точно по следу игрока */
'use strict';
const CALLS = window.CALLS = { wait: 25, no: 0, last: '', TR: [], len: 0 };
{ const C = CALLS, Q = (en, lb, ru) => ({ en, lb, ru }), one = A => A[Math.random() * A.length | 0], P = '{p}';
  /* кто едет: for; mate — напарник; near — совсем рядом; to — шаги, P подставляется сам */
  const DECK = [
    { for: 'pol', pay: 120, name: Q('Shoplifter', 'Buttéksdéif', 'Вор в магазине'), text: Q('A thief has just left a shop at {p}. Find the person.', 'En Déif ass grad aus engem Buttek fort, bei {p}. Fann en.', 'Вор только что вышел из магазина у {p}. Найдите его.'), to: [['go'], ['find']] },
    { for: 'pol', pay: 150, name: Q('Snatched bag', 'Geklaute Posch', 'Украли сумку'), text: Q('Someone snatched a bag at {p} and is running away.', 'Bei {p} huet een eng Posch geklaut a leeft fort.', 'У {p} выхватили сумку, вор убегает.'), to: [['go'], ['foot']] },
    { for: 'pol', pay: 130, name: Q('Accident', 'Accident', 'Авария'), text: Q('Accident at {p}. Secure the place with blue lights.', 'Accident bei {p}. Sécher d’Plaz mat Bloliicht of.', 'Авария у {p}. Встаньте с мигалками и прикройте место.'), to: [['go'], ['guard', 15]] },
    { for: 'pol', pay: 200, now: 1, name: Q('Car on the run', 'Auto op der Flucht', 'Машина удирает'), text: Q('A driver did not stop for a check, right near you. Follow with blue lights.', 'E Chauffer huet net ugehal, ganz no bei dir. Fuer mat Bloliicht hannendrun.', 'Совсем рядом с вами водитель не остановился на проверку. Догоняйте с мигалками.'), to: [['chase']] },
    { for: 'pol', pay: 220, mate: 'ambulance', from: 1, name: Q('Clear the way', 'Maach de Wee fräi', 'Дорогу скорой'), text: Q('An ambulance at {p} has a patient on board. Drive ahead of it to the hospital.', 'Eng Ambulanz bei {p} huet e Patient u Bord. Fuer hir vir bis an d’Spidol.', 'У {p} скорая с больным. Поезжайте перед ней до больницы и расчищайте дорогу.'), to: [['go'], ['hosp']] },
    { for: 'amb', pay: 130, name: Q('Someone feels unwell', 'Engem geet et schlecht', 'Человеку плохо'), text: Q('Someone feels unwell at {p}. Hurry there.', 'Bei {p} geet et engem schlecht. Fuer séier dohin.', 'У {p} человеку плохо. Гоните туда.'), to: [['care']] },
    { for: 'amb', pay: 190, name: Q('A bad fall', 'Schlëmm gefall', 'Неудачно упал'), text: Q('Someone fell badly at {p}. Bring the person to the hospital.', 'Bei {p} ass ee schlëmm gefall. Bréng en an d’Spidol.', 'У {p} человек сильно упал. Отвезите его в больницу.'), to: [['load'], ['hosp']] },
    { for: 'amb', pay: 110, near: 1, name: Q('Very close to you', 'Ganz no bei dir', 'Совсем рядом с вами'), text: Q('Someone fainted at {p}, very close to you.', 'Bei {p} ass een ëmgefall, ganz no bei dir.', 'У {p} кто-то упал в обморок, это совсем рядом с вами.'), to: [['care']] },
    { for: 'amb', pay: 260, mate: 'samu', name: Q('Heart attack', 'Häerzinfarkt', 'Сердечный приступ'), text: Q('Heart attack at {p}. The SAMU doctor is coming with you.', 'Häerzinfarkt bei {p}. Den Dokter vum SAMU fiert mat dir.', 'Сердечный приступ у {p}. Врач SAMU едет вместе с вами.'), to: [['load'], ['hosp']] },
    { for: 'amb', pay: 240, mate: 'samu', name: Q('Serious accident', 'Schwéieren Accident', 'Тяжёлая авария'), text: Q('Serious accident at {p}. Go there together with the SAMU.', 'Schwéieren Accident bei {p}. Fuer zesumme mam SAMU dohin.', 'Тяжёлая авария у {p}. Езжайте вместе с SAMU.'), to: [['load'], ['hosp']] },
    { for: 'samu', pay: 170, name: Q('Doctor needed', 'Dokter gebraucht', 'Нужен врач'), text: Q('The ambulance crew at {p} needs a doctor.', 'D’Ambulanz bei {p} brauch en Dokter.', 'Скорой у {p} нужен врач.'), to: [['care']] },
    { for: 'samu', pay: 260, mate: 'ambulance', name: Q('Between life and death', 'Et geet ëm Liewen an Doud', 'Между жизнью и смертью'), text: Q('Someone is not breathing at {p}. Help, then lead the ambulance to the hospital.', 'Bei {p} otemt ee net méi. Hëllef, da fuer der Ambulanz vir bis an d’Spidol.', 'У {p} человек не дышит. Помогите ему, потом ведите скорую в больницу.'), to: [['care'], ['hosp']] },
    { for: 'samu', pay: 180, near: 1, name: Q('Very close to you', 'Ganz no bei dir', 'Совсем рядом с вами'), text: Q('A cyclist fell at {p}, very close to you.', 'Bei {p} ass e Vëlosfuerer gefall, ganz no bei dir.', 'У {p} упал велосипедист, это совсем рядом с вами.'), to: [['care']] },
    { for: 'fire', pay: 120, name: Q('Burning bins', 'Brennend Poubellen', 'Горят контейнеры'), text: Q('Bins are burning at {p}.', 'Bei {p} brennen Poubellen.', 'У {p} горят мусорные контейнеры.'), to: [['fire', 'bin']] },
    { for: 'fire', pay: 190, name: Q('Car on fire', 'En Auto brennt', 'Горит машина'), text: Q('A car is on fire at {p}. Hurry there.', 'Bei {p} brennt en Auto. Fuer séier dohin.', 'У {p} горит машина. Гоните туда.'), to: [['fire', 'car']] },
    { for: 'fire', pay: 260, name: Q('House fire', 'En Haus brennt', 'Пожар в доме'), text: Q('A house is burning at {p}.', 'Bei {p} brennt en Haus.', 'У {p} горит дом.'), to: [['fire', 'house']] },
    { for: 'fire', pay: 110, near: 1, name: Q('Very close to you', 'Ganz no bei dir', 'Совсем рядом с вами'), text: Q('Smoke is coming from the bins at {p}, very close to you.', 'Bei {p} dampen d’Poubellen, ganz no bei dir.', 'У {p} дымятся контейнеры, это совсем рядом с вами.'), to: [['fire', 'bin']] },
    { for: 'fire', pay: 120, name: Q('Fire alarm', 'Feieralarm', 'Сработала сигнализация'), text: Q('A fire alarm went off at {p}. Drive there and check it.', 'Bei {p} ass e Feieralarm lassgaangen. Fuer dohin a kuck no.', 'У {p} сработала пожарная сигнализация. Поезжайте и проверьте.'), to: [['go'], ['guard', 12]] },
    { for: 'fire', pay: 230, name: Q('Accident with fire', 'Accident mat Feier', 'Авария с пожаром'), text: Q('A car is burning after an accident at {p}. Put it out and secure the place.', 'Bei {p} brennt en Auto no engem Accident. Läsch et a sécher d’Plaz of.', 'У {p} после аварии горит машина. Потушите её и прикройте место.'), to: [['fire', 'car'], ['guard', 12]] },
    { for: 'fire', pay: 300, mate: 'ambulance', from: 1, name: Q('Fire and rescue', 'Läschen a retten', 'Потушить и спасти'), text: Q('A house is burning at {p}. After the fire, lead the ambulance to the hospital.', 'Bei {p} brennt en Haus. No der Feier fuer der Ambulanz vir bis an d’Spidol.', 'У {p} горит дом. После пожара проведите скорую до больницы.'), to: [['fire', 'house'], ['hosp']] }
  ];
  C.deck = DECK;
  const kind = m => m.type === 'ambulance' ? 'amb' : m.type === 'samu' ? 'samu' : m.type === 'fire' ? 'fire' : m.t.pol ? 'pol' : '';
  /* места — остановки: у них есть имена, которые все знают */
  const places = () => { if (C.PL) return C.PL; const M = new Map(); for (const r of MAP.routes) for (const [i, n] of r.stops) { const s = n.split(', ').pop().split(' / ')[0]; if (!M.has(s)) M.set(s, { n: s, x: r.x[i], z: r.z[i] }); } return C.PL = [...M.values()]; };
  C.where = (p, lo, hi) => {
    const A = places().map(q => ({ ...q, d: Math.hypot(q.x - p.x, q.z - p.z) })).filter(q => q.n !== C.last && q.d > lo && MAP.inside(q.x, q.z)).sort((a, b) => a.d - b.d); let L = A.filter(q => q.d < hi); if (!L.length) L = A.slice(0, 3); L.sort(() => Math.random() - .5);
    let best = null; for (const q of L.slice(0, 9)) { const w = NAVI.route(p.x, p.z, p.a, p.y, q.x, q.z), l = w ? w.len : 1e9; if (l < hi * 1.6 + 100) { best = q; break; } if (!best || l < best.l) best = { ...q, l }; } return best;   /* по дорогам тоже должно быть недалеко */
  };
  /* вызов целиком: место и шаги */
  C.make = d => {
    const p = GAME.player, q = d.now ? { x: p.x, z: p.z, n: '' } : C.where(p, d.near ? 90 : 250, d.near ? 330 : 850); if (!q) return null; C.last = q.n; const H = EM.HOSP.slice().sort((a, b) => Math.hypot(a[1] - q.x, a[2] - q.z) - Math.hypot(b[1] - q.x, b[2] - q.z))[0], text = {}; for (const l in d.text) text[l] = d.text[l].replace(P, q.n);
    const steps = d.to.map(([a, n]) => a === 'hosp' ? ['hosp', [H[1], H[2]], H[0]] : a === 'guard' ? [a, [q.x, q.z], n] : a === 'chase' ? [a, [q.x, q.z], [one(['birdie', 'auron3', 'lynx', 'cela', 'e3']), 13, 18]] : [a, [q.x, q.z], q.n, n]);
    return { d, x: q.x, z: q.z, n: q.n, name: d.name, text, pay: d.pay, steps, slips: 3, pace: 5, mate: d.mate, from: d.from || 0 };
  };
  C.start = d => { const m = C.make(d); return !!m && MISSION.live(m); };
  /* диспетчер спрашивает, возьмёт ли игрок вызов: до ответа его собственный маршрут остаётся, путь к вызову показан вторым цветом */
  const W = { yes: Q('Accept', 'Unhuelen', 'Принять'), no: Q('Decline', 'Refuséieren', 'Отказаться'), gone: Q('Another car took the call', 'En aneren Auto huet den Asaz iwwerholl', 'Вызов взяла другая машина'), s: Q('s', 'Sek.', 'с'), here: Q('right here', 'direkt hei', 'совсем рядом') }, X = o => o[LANG] || o.en, el = (n, c, s) => { const e = document.createElement(n); if (c) e.className = c; if (s) e.textContent = s; return e; };
  C.offer = d => {
    const m = C.make(d), b = $('mission'); if (!m || !b) return false; const r = d.now ? null : NAVI.hint(m.x, m.z), phone = document.documentElement.classList.contains('phone'), row = el('div', 'ask'), i = el('i'); C.ask = { m, d, t: 45, i, len: r ? r.len : 0, tt: 0 };
    for (const [c, k] of [['yes', 'Enter'], ['nay', '⌫']]) { const e = el('button', c, X(c === 'yes' ? W.yes : W.no)); { const h = el('kbd', '', k); h.dataset.k = k; h.dataset.p = c === 'yes' ? '←' : '→'; h.hidden = phone; e.append(h); } row.append(e); } b.replaceChildren(el('b', '', X(d.name)), el('span', '', X(m.text)), i, row); b.hidden = false; GAME.snd('event', 'call'); count(0); return true;
  };
  const count = dt => { const a = C.ask; a.t -= dt; if ((a.tt -= dt) > 0) return; a.tt = .25; const l = a.len, pd = typeof PAD !== 'undefined' && PAD.on, ph = document.documentElement.classList.contains('phone'); for (const h of $('mission').querySelectorAll('kbd')) { h.textContent = pd ? h.dataset.p : h.dataset.k; h.hidden = ph && !pd; } a.i.textContent = [l ? l >= 950 ? (l / 1000).toFixed(1).replace('.', LANG === 'en' ? '.' : ',') + (LANG === 'ru' ? ' км' : ' km') : Math.round(l / 10) * 10 + (LANG === 'ru' ? ' м' : ' m') : X(W.here), '+' + JOB.eur(a.m.pay), Math.max(0, Math.ceil(a.t)) + ' ' + X(W.s)].join(' · '); };
  C.answer = ok => { const a = C.ask; if (!a) return; C.ask = null; NAVI.hint(); const b = $('mission'); b.hidden = true; if (!ok) return C.pause(false); if (!MISSION.live(a.d.now ? C.make(a.d) || a.m : a.m)) { C.wait = 8; return; } GAME.toast(X(a.d.name), true); };
  C.pause = ok => { C.no = ok ? 0 : C.no + 1; C.wait = ok ? 30 + Math.random() * 40 : C.no > 1 ? 180 : 60; };
  /* ---------- напарник ---------- */
  C.call = k => { if (C.mate && C.mate.k === k) { C.mate.bye = false; return; } C.drop(); C.want = k; };
  C.leave = () => { C.want = null; if (C.mate) C.mate.bye = true; };
  C.drop = () => { C.want = null; if (C.mate) { GAME.s.remove(C.mate.m.root); C.mate = null; } };
  C.gap = () => { const p = GAME.player, q = C.mate; return q && !q.bye ? Math.hypot(q.x - p.x, q.z - p.z) : 0; };
  const at = s => { const T = C.TR; let a = 0, b = T.length - 1; while (b - a > 1) { const m = a + b >> 1; T[m][3] <= s ? a = m : b = m; } const A = T[a], B = T[b], f = clamp((s - A[3]) / (B[3] - A[3] || 1), 0, 1); return [lerp(A[0], B[0], f), lerp(A[1], B[1], f), lerp(A[2], B[2], f)]; };
  const track = p => {
    const T = C.TR, e = T[T.length - 1]; if (!e) { T.push([p.x, p.z, p.y, 0]); return; } const sx = Math.sin(p.a), cz = Math.cos(p.a);
    if (p.v < -.1) { while (T.length > 2 && (T[T.length - 1][0] - p.x) * sx + (T[T.length - 1][1] - p.z) * cz > 0 && (!C.mate || T[T.length - 1][3] > C.mate.s + C.mate.m.t.wb + 2)) T.pop(); return; }   /* задний ход: след укорачиваем */
    const l = Math.hypot(p.x - e[0], p.z - e[1]); if (l > 9) { const k = C.mate && !C.mate.bye ? C.mate.k : C.want; if (C.mate) C.drop(); C.want = k; C.TR = [[p.x, p.z, p.y, 0]]; return; } if (l > .5) { T.push([p.x, p.z, p.y, e[3] + l]); if (T.length > 1400 && (!C.mate || T[400][3] < C.mate.s)) T.splice(0, 400); }
  };
  C.update = dt => {
    const p = GAME.player, S = TRAFFIC; if (!p || !p.m.em || p.m.car) { C.drop(); C.TR = []; return; } track(p); const T = C.TR, end = T[T.length - 1][3];
    if (C.want && !C.mate && end - T[0][3] > 72) { const s = end - 64, a = at(s), b = at(s + 3); if (!S.hit(a[0], a[1], null, 2.5) && !S.hit(b[0], b[1], null, 2.5)) { const m = EM.make(C.want), y = Math.atan2(b[0] - a[0], b[1] - a[1]); m.mode = 2; GAME.s.add(m.root); C.mate = { k: C.want, m, s, v: Math.max(4, p.v), x: a[0], z: a[1], y: a[2], a: y, ox: 0, oz: 0, id: .93, still: 0, by: 0, t: 0 }; C.want = null; } }
    const q = C.mate; if (!q) return; const m = q.m, t = m.t, wb = t.wb, L = wb + t.fo; m.blink(EM.t + .4); m.lights.visible = GAME.night || SKY.cur.rain > .3 || SKY.cur.snow > .3; const far = Math.hypot(q.x - p.x, q.z - p.z);
    if (q.bye) { m.mode = 0; q.v = 0; if (far > 90) C.drop(); return; } m.mode = p.m.mode === 2 || p.m.siren || p.m.t.civ ? 2 : m.mode;
    /* игрок развернулся и едет обратно: срезаем петлю следа и разворачиваемся */
    if ((q.t -= dt) < 0) { q.t = .3; for (let i = T.length - 1; i > 0 && T[i][3] > q.s + 24; i--) if (Math.hypot(T[i][0] - q.x, T[i][1] - q.z) < 5.5 && end - T[i][3] > 14) { const o = T[i]; q.ox = q.x - o[0]; q.oz = q.z - o[1]; q.s = o[3]; q.v = Math.min(q.v, 3); break; } }
    const gap = end - q.s - L - (t.L - t.fo - wb) - 1; let lim = Math.min(gap > 90 ? 27 : 21, Math.max(0, Math.max(0, p.v) + (gap - 6 - Math.max(0, p.v) * .8) * .4)); if (gap < 4) lim = 0;
    { const A = at(q.s + wb), B = at(q.s + wb + 6), E = at(q.s + wb + 12), k = Math.abs(wrap(Math.atan2(E[0] - B[0], E[1] - B[1]) - Math.atan2(B[0] - A[0], B[1] - A[1]))); if (gap > 12 && k > .12) lim = Math.min(lim, Math.sqrt(3.2 * 6 / k)); }
    let who = null; const free = 2 + q.v * q.v / 9; for (let f = .6; f < free + 1 && !who; f += 1.4) { const A = at(Math.min(end, q.s + L + f)), B = at(Math.min(end, q.s + L + f - 1)), n = Math.hypot(A[0] - B[0], A[1] - B[1]) || 1, u = (A[1] - B[1]) / n * .75, v = -(A[0] - B[0]) / n * .75; for (const e of [0, 1, -1]) { const h = S.hit(A[0] + u * e, A[1] + v * e, q, .1); if (h && h !== p) { who = h; lim = Math.min(lim, Math.sqrt(Math.max(0, f - .8) * 7)); break; } } }
    q.by = who && q.v < .5 ? q.by + dt : 0; if (q.by > (gap > 60 ? 1 : 3) && who.ty !== undefined && !who.em && !who.bad) { who.gone = true; q.by = 1; }   /* стоящая на пути машина не должна запирать напарника */
    q.v = lim > q.v ? Math.min(lim, q.v + 3.8 * dt) : Math.max(lim, q.v - 6.5 * dt); const ds = q.v * dt; q.s = Math.min(q.s + ds, end - L); q.ox *= Math.exp(-1.6 * dt); q.oz *= Math.exp(-1.6 * dt);
    const R = at(q.s), F = at(q.s + wb), to = Math.atan2(F[0] - R[0], F[1] - R[1]), da = wrap(to - q.a); q.a = wrap(q.a + clamp(da, -2.2 * dt, 2.2 * dt)); q.x = R[0] + q.ox; q.z = R[1] + q.oz; q.y = R[2]; const fx = q.x + Math.sin(q.a) * wb, fz = q.z + Math.cos(q.a) * wb; m.place([fx, F[2] + .13, fz], [q.x, q.y + .13, q.z], null, ds, clamp(da * 2, -.5, .5));
    q.still = q.v > .5 ? 0 : q.still + dt; if (m.mode === 2) S.sir.push({ x: q.x, z: q.z, a: q.a, o: q, mute: !p.m.siren, rest: q.still > 6, R: 100 });
  };
  /* напарник твёрдый, но встречного игрока на узкой улице не запирает */
  C.solid = () => { const q = C.mate, p = GAME.player; if (!q || p && Math.hypot(p.x - q.x, p.z - q.z) < 16 && Math.cos(p.a - q.a) < -.2) return; const t = q.m.t, m = t.L / 2 - (t.L - t.fo - t.wb); TRAFFIC.addBox(q.x + Math.sin(q.a) * m, q.z + Math.cos(q.a) * m, q.a, t.L / 2, t.W / 2, q); };
  C.init = () => {
    const css = el('style'); css.textContent = '#mission .ask { display: flex; gap: .4rem; } #mission .ask button { flex: 1; } #mission .ask .yes { background: #c8ff1f; color: #14261d; box-shadow: inset 0 0 0 2px #14261d; } #mission .ask .yes:hover { background: #b4ea10; } #mission .ask kbd { margin-left: .4rem; font: 700 .75rem var(--body); opacity: .7; }'; document.head.append(css);
    for (const n of ['pointerdown', 'click']) $('mission').addEventListener(n, e => { const q = C.ask && e.target.closest('.ask button'); if (!q) return; e.preventDefault(); C.answer(q.classList.contains('yes')); });
    addEventListener('keydown', e => { if (!C.ask || e.repeat || GAME.paused || /INPUT|SELECT/.test(document.activeElement ? document.activeElement.tagName : '') || !$('bigmap').hidden || e.code !== 'Enter' && e.code !== 'Backspace') return; e.preventDefault(); e.stopImmediatePropagation(); C.answer(e.code === 'Enter'); }, true);
    const u = EM.update, s = TRAFFIC.solid; EM.update = function (dt, ...a) { u.call(EM, dt, ...a); if (GAME.mode !== 'menu') { C.update(dt); C.radio(dt); } }; TRAFFIC.solid = function (...a) { s.apply(TRAFFIC, a); C.solid(); };
  };
  /* диспетчер: время идёт, только пока игрок едет и ничем не занят */
  C.radio = dt => {
    const p = GAME.player, R = MISSION.run; if (C.ask && (!p || R || kind(p.m) !== C.ask.d.for)) { C.ask = null; NAVI.hint(); if (!R) $('mission').hidden = true; } if (!p || !p.m.em || p.m.car) { C.wait = 20 + Math.random() * 15; C.no = 0; return; } if (R) { if (R.over && (R.ov = (R.ov || 0) + dt) > (R.live ? 6 : 25) && (R.live || Math.abs(p.v) > 3)) { MISSION.quit(); if (!R.live) C.pause(true); } return; }
    if (C.ask) { count(dt); if (C.ask.t <= 0) { C.answer(false); GAME.toast(X(W.gone), true); } return; }
    if (Math.abs(p.v) > 1) C.wait -= dt; if (C.wait > 0) return; const k = kind(p.m), A = DECK.filter(d => d.for === k && d !== C.was && !(d.now && p.m.t.civ)); if (!A.length) { C.wait = 1e9; return; } const d = one(A); C.was = d; if (!C.offer(d)) C.wait = 8;
  };
}
