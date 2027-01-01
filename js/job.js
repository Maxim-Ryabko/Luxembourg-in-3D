/* Работа водителем: линия по расписанию, евро, покупка автобусов и маршрутов, учебный рейс.
   Проезд в Люксембурге бесплатный, поэтому платит город: за каждую обслуженную остановку. Счёт хранится в браузере. */
'use strict';
const JOB = { run: null, sel: { line: '22', dir: 0, bus: 'mercE' } };
JOB.LINES = { 22: 0, 12: 500, 8: 700, 14: 900, 21: 900, 811: 1200, 18: 1500, 6: 1800, 16: 2000 };
JOB.BUSES = { mercE: 0, norvoH: 1800, norvoE: 2400, ivaro: 2800, mercHG: 4500, mercEG: 6000 };
JOB.PAY = { stop: 40, late: 20, end: 150, train: 500, tram: 30, miss: 20, hit: 30, red: 50, rail: 50 };
JOB.S = { eur: 0, bus: ['mercE'], line: ['22'], school: false, trips: 0 }; try { Object.assign(JOB.S, JSON.parse(localStorage.getItem('lux3d-job') || '{}')); } catch (e) { }
JOB.save = () => { try { localStorage.setItem('lux3d-job', JSON.stringify(JOB.S)); } catch (e) { } };
JOB.live = () => typeof BOARDING !== 'undefined' && PEOPLE.dens() > 0 && BOARDING.sessions.get(GAME.player) || null;
JOB.eur = n => { const s = String(Math.abs(Math.round(n))).replace(/\B(?=(\d{3})+$)/g, LANG === 'ru' ? ' ' : LANG === 'lb' ? '.' : ','); return (n < 0 ? '−' : '') + (LANG === 'en' ? '€' + s : s + ' €'); };
JOB.has = k => JOB.S.bus.includes(k); JOB.dirs = ref => MAP.routes.filter(r => r.ref === ref && !r.depot);
/* какой автобус нужен линии: гармошка, региональный или обычный 12-метровый */
JOB.kind = k => BUS.types[k].tail ? 'artic' : BUS.types[k].col === 'region' ? 'regio' : 'solo'; JOB.need = ref => ['18', '16', '6'].includes(ref) ? 'artic' : ref.length === 3 ? 'regio' : 'solo';
JOB.add = (n, why) => { JOB.S.eur = Math.max(0, JOB.S.eur + n); JOB.save(); const R = JOB.run; if (R) { if (n > 0) R.got += n; else R.lost -= n; } GAME.toast((n > 0 ? '+' : '') + JOB.eur(n) + (why ? ' · ' + why : ''), n > 0); JOB.cash(); };
JOB.cash = () => { const e = document.getElementById('cash'); if (e) e.textContent = JOB.eur(JOB.S.eur); };
JOB.fine = k => { const R = JOB.run; if (!R || R.over || R.cool > 0) return; R.cool = 6; if (R.school) return GAME.toast(t('j_' + k)); JOB.add(-JOB.PAY[k], t('j_' + k)); };
JOB.tram = () => JOB.add(JOB.PAY.tram, t('j_served'));

/* ---- рейс ---- */
JOB.start = function (r, type, school) {
  const ds = r.ds, i0 = Math.max(6, r.stops[0][0]); GAME.drive(type, r, i0, r.ref, r.b);
  const A = []; { let T = 0, j = 0; for (let i = i0; i < r.n && j < r.stops.length; i++) { while (j < r.stops.length && r.stops[j][0] <= i) { A[j] = T; T += j ? 28 : 0; j++; } T += ds / (Math.min(r.v[i], 11.5) * .5); } while (j < r.stops.length) A[j++] = T; }
  const f = i0 * ds + GAME.player.m.t.wb; let n = 0; while (n < r.stops.length - 1 && r.stops[n][0] * ds + 4 < f + 25) n++;
  JOB.run = { r, type, school, A, k: i0, s: f, off: 0, next: n, last: school ? Math.min(n + 4, r.stops.length - 1) : r.stops.length - 1, T: A[n] - (r.stops[n][0] * ds - i0 * ds) / 7 - 15, t0: 0, went: 0, s0: f, served: 0, onTime: 0, missed: 0, got: 0, lost: 0, cool: 0, dwell: 0, pax: 0, sig: {}, st: 0, red: Infinity, dist: JOB.stopAt(r, n) - f };
  JOB.run.day = TIMES.clock - JOB.run.T; JOB.marks(); $('help').innerHTML = t('hDrive'); GAME.hud();
};
JOB.quit = function () { JOB.run = null; for (const k of ['coach', 'shift']) { const e = document.getElementById(k); if (e) e.hidden = true; } if (JOB.g) JOB.g.visible = false; };
JOB.stopAt = (r, j) => Math.min(r.stops[j][0] * r.ds + 4, (r.n - 1) * r.ds - 2);
JOB.update = function (dt) {
  const R = JOB.run, p = GAME.player; if (!R || !p || R.over) return; const r = R.r, ds = r.ds, t0 = p.m.t, fx = p.x + Math.sin(p.a) * t0.wb, fz = p.z + Math.cos(p.a) * t0.wb; R.T += dt; R.cool -= dt;
  // где мы на линии: ближайшая точка впереди и немного сзади; если уехали далеко, ищем по всей линии
  let b = 1e9, k = R.k; const wide = R.off > 60; for (let i = wide ? 1 : Math.max(1, R.k - 12); i < Math.min(r.n, wide ? r.n : R.k + 14); i++) { const d = (r.x[i] - fx) ** 2 + (r.z[i] - fz) ** 2; if (d < b) { b = d; k = i; } } R.k = k; R.off = Math.sqrt(b);
  { const i = Math.min(Math.max(k, 1), r.n - 1), dx = r.x[i] - r.x[i - 1], dz = r.z[i] - r.z[i - 1], l = Math.hypot(dx, dz) || 1, u = ((fx - r.x[i]) * dx + (fz - r.z[i]) * dz) / l; R.s = i * ds + clamp(u, -ds * 2, ds * 2); R.side = Math.abs((fx - r.x[i]) * dz - (fz - r.z[i]) * dx) / l; }
  R.went = Math.max(R.went, R.s - R.s0);
  // проезд на красный
  R.red = Infinity; for (const i of r.sig || []) { if (Math.abs(i * ds - R.s) > 90) continue; const P = r.sigP[i]; let a = Math.atan2(r.x[i] - r.x[Math.max(i - 1, 0)], r.z[i] - r.z[Math.max(i - 1, 0)]); if (R.side > 6 || !TRAFFIC.faces(P, a)) continue; a = TRAFFIC.angle(P, a); const q = i * ds - R.s - t0.fo - TRAFFIC.back(P, a); if (q < -6 || q > 80) continue; const g = TRAFFIC.green(P[0], P[1], a); if (q > 0) { if (g === 0) R.red = Math.min(R.red, q); if (q < 3) R.sig[i] = g; } else if (R.sig[i] === 0 && p.v > 1) { R.sig[i] = 9; JOB.fine('red'); } }
  // остановка
  const st = JOB.stopAt(r, R.next), d = R.dist = st - R.s, here = R.here = Math.abs(d) < 5 && R.side < 3.2 && Math.abs(p.v) < .3, open = p.m.doorTo > .5;
  if (here && open) { if (!R.dwell) { const no = R.next === R.last || BOARD.closed(p); R.out = no ? R.pax : Math.min(R.pax, Math.random() * 5 | 0); R.in = no ? 0 : 4 + (Math.random() * 9 | 0); R.said = false; R.late = R.T - R.A[R.next]; } R.dwell += dt;
    /* числа берём у настоящих людей на остановке (boarding.js); без людей в настройках остаются придуманные */
    const s = JOB.live(); if (!R.said && (s || R.dwell > 1)) { R.said = true; if (s) { R.in = s.tin; R.out = s.tout; } GAME.toast(t('j_pax').replace('%1', R.in).replace('%2', R.out), true); }
    if (!R.ready && R.said && (s ? R.dwell > 3 && (!BOARDING.busy(s) || R.dwell > 30) : R.dwell > 3 + (R.in + R.out) * .45)) { R.ready = true; if (s) { R.in = s.nin; R.out = s.nout; } R.pax = Math.max(0, R.pax + R.in - R.out); GAME.toast(t('j_shut'), true); } }
  else if (R.dwell && !open) { if (R.ready) { const ok = R.late < 90; R.served++; if (ok) R.onTime++; if (!R.school || R.next !== R.last) JOB.add(ok ? JOB.PAY.stop : JOB.PAY.late, t(ok ? 'onTime' : 'j_lateStop')); JOB.go(); } else { const s = JOB.live(); if (s) R.pax = Math.max(0, R.pax + BOARDING.aboard(s) - s.nout); GAME.toast(t('j_wait')); } R.dwell = 0; R.ready = false; }
  if (JOB.run && !R.over && d < -28 && !R.dwell && R.side < 25) { R.missed++; const n = r.stops[R.next][1]; if (R.school) GAME.toast(t('missed') + n); else { R.cool = 0; JOB.add(-JOB.PAY.miss, t('missed') + n); } JOB.go(); }
  if (JOB.run === R && !R.over) { JOB.draw(R, here); if ((R.ct = (R.ct || 0) - dt) < 0) { R.ct = .25; JOB.coach(R, open); } }
};
JOB.go = function () { const R = JOB.run; R.here = false; if (R.next >= R.last) return JOB.finish(); R.next++; R.dist = JOB.stopAt(R.r, R.next) - R.s; };
JOB.finish = function () {
  const R = JOB.run; R.over = true; JOB.S.trips++; const first = R.school && !JOB.S.school; if (first) { JOB.S.school = true; JOB.add(JOB.PAY.train, t('j_schoolDone')); } else if (!R.school && R.served > R.missed) JOB.add(JOB.PAY.end, t('j_trip')); JOB.save(); if (JOB.g) JOB.g.visible = false; $('coach').hidden = true; GAME.snd('event', 'chime');
  const e = $('shift'); e.innerHTML = `<h2>${t(R.school ? 'j_schoolDone' : 'j_trip')}</h2><dl><dt>${t('j_stops')}</dt><dd>${R.served}</dd><dt>${t('j_ok')}</dt><dd>${R.onTime}</dd><dt>${t('j_miss')}</dt><dd>${R.missed}</dd><dt>${t('j_got')}</dt><dd>${JOB.eur(R.got)}</dd><dt>${t('j_lost')}</dt><dd>${JOB.eur(-R.lost)}</dd><dt>${t('j_bal')}</dt><dd>${JOB.eur(JOB.S.eur)}</dd></dl><div class="chips"></div>`;
  const b = (k, f, c) => { const q = document.createElement('button'); q.textContent = t(k); if (c) q.className = 'on'; q.onclick = f; e.querySelector('.chips').append(q); }; b('j_shop', () => { GAME.enter('menu'); JOB.open(); }, true); if (R.school) b('j_real', () => { const r = JOB.dirs('22').find(q => q === R.r) || R.r; JOB.start(r, 'mercE'); }); else { const o = JOB.dirs(R.r.ref).find(q => q !== R.r) || R.r; b('j_back', () => JOB.start(o, R.type)); } b('menu', () => GAME.enter('menu')); e.hidden = false; e.querySelector('button').focus();
};
/* подсказки учебного рейса: по тому, что происходит, а не по порядку */
JOB.coach = function (R, open) {
  const e = $('coach'), p = GAME.player; if (!R.school) { const k = R.off > 25 ? 'c_off' : ''; e.hidden = !k; if (k) e.innerHTML = t(k); return; } const n = R.r.stops[R.next][1], far = Math.max(0, Math.round(R.dist / 5) * 5);
  const k = open ? (R.here ? (R.ready ? 'c_shut' : 'c_wait') : 'c_close') : R.here ? 'c_door' : R.off > 14 ? 'c_off' : R.red < 60 ? 'c_red' : R.dist < 0 ? 'c_over' : R.dist < 130 ? 'c_stop' : R.went < 15 ? 'c_go' : R.went < 130 ? 'c_steer' : ['c_follow', 'c_pay', 'c_cam', 'c_plan'][R.served] || 'c_last';
  e.innerHTML = `<small>${t('j_school')} · ${Math.min(R.served + R.missed + 1, 5)} / 5</small>` + t(k).replace('%n', n).replace('%m', far); e.hidden = false;
};
/* стрелки на дороге и зелёное место остановки */
JOB.marks = function () {
  if (!JOB.g) { const g = JOB.g = new T3.Group(), a = new T3.BufferGeometry(), P = [[-.9, -.7], [0, .5], [0, 1.1], [-.9, -.1], [.9, -.7], [.9, -.1]], v = [], q = i => v.push(P[i][0], 0, P[i][1]); [0, 1, 2, 0, 2, 3, 4, 2, 1, 4, 5, 2].forEach(q); a.setAttribute('position', new T3.Float32BufferAttribute(v, 3)); JOB.arr = new T3.InstancedMesh(a, new T3.MeshBasicMaterial({ color: '#1f7fe0', transparent: true, opacity: .8, side: 2, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), 22); JOB.arr.frustumCulled = false; g.add(JOB.arr); JOB.zone = new T3.Group(); JOB.zm = new T3.MeshBasicMaterial({ color: '#27b35a', transparent: true, opacity: .38, side: 2, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }); JOB.zq = []; for (let i = 0; i < 6; i++) { const m = new T3.Mesh(new T3.BufferGeometry().setAttribute('position', new T3.Float32BufferAttribute(new Float32Array(18), 3)), JOB.zm); m.frustumCulled = false; JOB.zq.push(m); JOB.zone.add(m); } g.add(JOB.zone); GAME.s.add(g); }
  JOB.g.visible = true; JOB.zs = null;
};
JOB.draw = function (R, here) {
  const r = R.r, o = JOB.o || (JOB.o = new T3.Object3D()), s0 = Math.ceil((R.s + 9) / 7) * 7, st = JOB.stopAt(r, R.next); let n = 0; for (let i = 0; i < 22; i++) { const s = s0 + i * 7; if (s > (r.n - 1) * r.ds - 2 || R.next === R.last && s > st) break; const a = at(r, s), b = at(r, s + 1.5), c = at(r, s - 1.5); o.position.set(a[0], a[1] + .27, a[2]); o.rotation.set(-Math.atan2(b[1] - c[1], 3), Math.atan2(b[0] - c[0], b[2] - c[2]), 0, 'YXZ'); o.updateMatrix(); JOB.arr.setMatrixAt(n++, o.matrix); } JOB.arr.count = n; JOB.arr.instanceMatrix.needsUpdate = true;
  JOB.zm.color.set(here ? '#f7bd31' : '#27b35a'); if (JOB.zs === st) return; JOB.zs = st; const T = GAME.player.m.t, L0 = -(T.L - T.fo) - (T.tail ? T.tail.L : 0) - .8, L1 = T.fo + .8, E = s => { const a = at(r, s), b = at(r, s + 1), c = at(r, s - 1), l = Math.hypot(b[0] - c[0], b[2] - c[2]) || 1, ux = (b[0] - c[0]) / l, uz = (b[2] - c[2]) / l; return [[a[0] + uz * 1.7, a[1] + .24, a[2] - ux * 1.7], [a[0] - uz * 1.7, a[1] + .24, a[2] + ux * 1.7]]; };
  JOB.zq.forEach((m, i) => { const a = E(Math.max(0, st + lerp(L0, L1, i / 6))), b = E(Math.max(0, st + lerp(L0, L1, (i + 1) / 6))), p = m.geometry.attributes.position; [a[0], a[1], b[1], a[0], b[1], b[0]].forEach((v, k) => p.setXYZ(k, ...v)); p.needsUpdate = true; });
};
JOB.hud = function () {
  const R = JOB.run, st = R.r.stops[R.next], late = Math.round(R.T - R.A[R.next]), m = Math.abs(late), left = R.dist / 8; $('num').textContent = R.r.ref; $('num').style.background = R.r.col; $('dest').textContent = R.r.b; const dl = Math.round(late + Math.max(0, left)); const q = Math.abs(dl), mm = (q / 60 | 0) + ':' + String(q % 60).padStart(2, '0');
  $('next').textContent = `${t(R.here ? 'at' : 'next')}${st[1]}, ${Math.max(0, Math.round(R.dist || 0))} ${t('m')} · ${t('plan')} ${TIMES.hm(R.day + R.A[R.next])} · ${q < 30 ? t('onTime') : (dl > 0 ? t('late') : t('early')) + mm}`;
};

/* ---- меню: выбор линии и автобуса, покупки ---- */
JOB.open = () => { $('drive-box').hidden = true; $('job-box').hidden = false; JOB.ask = null; JOB.ui(); };
JOB.ui = function () {
  const B = $('job-box'); if (!B) return; JOB.cash(); const S = JOB.S, Q = JOB.sel, el = (tag, cls, txt, up) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; up.append(e); return e; }; B.textContent = ''; const h = el('div', 'job-top', undefined, B); el('h2', '', t('j_title'), h); el('b', 'eur', JOB.eur(S.eur), h);
  const sc = el('button', S.school ? 'school' : 'school primary', undefined, B); el('b', '', t(S.school ? 'j_again' : 'j_school'), sc); el('span', '', t('j_schoolD').replace('%e', JOB.eur(JOB.PAY.train)), sc); sc.onclick = () => JOB.start(JOB.dirs('22').find(r => r.a.startsWith('Strassen') || r.stops[0][1].startsWith('Strassen')) || JOB.dirs('22')[0], 'mercE', true);
  const item = (up, k, label, note, price, own, on, pick, buy, col) => { const e = el('button', (on ? 'on ' : '') + (own ? '' : 'lock'), undefined, up); if (col) { const i = el('i', '', k, e); i.style.background = col; } const s = el('span', '', undefined, e); el('b', '', label, s); el('small', '', own ? note : JOB.ask === k ? t('j_buy').replace('%e', JOB.eur(price)) : (note ? note + ' · ' : '') + JOB.eur(price), s); if (JOB.ask === k) e.classList.add('ask'); e.onclick = () => { JOB.msg = ''; if (own) { JOB.ask = null; pick(); } else if (S.eur < price) { JOB.ask = null; JOB.msg = t('j_poor').replace('%e', JOB.eur(price - S.eur)); } else if (JOB.ask === k) { S.eur -= price; JOB.ask = null; buy(); pick(); JOB.save(); GAME.ui(); } else JOB.ask = k; JOB.ui(); }; };
  el('h3', '', t('j_lines'), B); const L = el('div', 'items', undefined, B); for (const [ref, price] of Object.entries(JOB.LINES).sort((a, b) => a[1] - b[1])) { const D = JOB.dirs(ref); if (!D.length) continue; const e = D[0].stops, nm = s => s[1].split(', ').pop(); item(L, ref, `${nm(e[0])} – ${nm(e[e.length - 1])}`, t('j_' + JOB.need(ref)), price, S.line.includes(ref), Q.line === ref, () => { if (Q.line !== ref) Q.dir = 0; Q.line = ref; if (JOB.kind(Q.bus) !== JOB.need(ref)) Q.bus = S.bus.find(k => JOB.kind(k) === JOB.need(ref)) || Q.bus; }, () => S.line.push(ref), D[0].col); }
  el('h3', '', t('j_buses'), B); const U = el('div', 'items', undefined, B); for (const [k, price] of Object.entries(JOB.BUSES)) { const T = BUS.types[k]; item(U, k, T.name, GAME.note(T), price, JOB.has(k), Q.bus === k, () => { Q.bus = k; }, () => S.bus.push(k)); }
  const D = JOB.dirs(Q.line); if (D.length > 1) { el('h3', '', t('j_dir'), B); const C = el('div', 'chips', undefined, B); D.forEach((r, i) => { const e = el('button', Q.dir === i ? 'on' : '', '→ ' + r.b, C); e.onclick = () => { Q.dir = i; JOB.ui(); }; }); }
  const fit = JOB.kind(Q.bus) === JOB.need(Q.line); const m = el('p', 'job-msg', JOB.msg || (fit ? t('j_free') : t('j_fit').replace('%l', Q.line) + t('j_' + JOB.need(Q.line)) + '.'), B); m.setAttribute('role', 'status'); const go = el('button', 'primary', t('j_go').replace('%l', Q.line), B); go.disabled = !fit; go.onclick = () => JOB.start(D[Q.dir] || D[0], Q.bus);
};
