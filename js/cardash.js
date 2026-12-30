/* Приборы и кнопки в легковых, полиции, скорой, SAMU и пожарной: спидометр за рулём, сенсорный экран, клавиши под ним и пульт спецсигналов слева от руля.
   EM.cab (js/emergency) строит салон и зовёт CARDASH.build. Нажатие мышью, пальцем или курсором контроллера делает то же, что клавиша. Подключать после js/buscab. */
const CARDASH = (() => {
'use strict';
const W = {
  en: { map: 'Tap the map to choose a destination', radio: 'Radio', none: 'Radio is off', next: 'Next station', mute: 'Sound off', loud: 'Sound on', trip: 'Trip', avg: 'Average', top: 'Top speed', zero: 'Reset', km: 'km', kmh: 'km/h' },
  lb: { map: 'Dréck op d’Kaart fir en Zil', radio: 'Radio', none: 'De Radio ass aus', next: 'Nächste Sender', mute: 'Toun aus', loud: 'Toun un', trip: 'Streck', avg: 'Duerchschnëtt', top: 'Maximum', zero: 'Zrécksetzen', km: 'km', kmh: 'km/h' },
  ru: { map: 'Нажмите на карту, чтобы выбрать цель', radio: 'Радио', none: 'Радио выключено', next: 'Другая станция', mute: 'Без звука', loud: 'Со звуком', trip: 'Поездка', avg: 'Средняя', top: 'Наибольшая', zero: 'Обнулить', km: 'км', kmh: 'км/ч' }
}, w = k => (W[LANG] || W.en)[k];
const KEY = { left: 'KeyQ', right: 'KeyE', haz: 'KeyX', lit: 'KeyL', sal: 'KeyK', door: 'KeyF', radio: 'KeyN', navi: 'KeyZ', horn: 'KeyH', cam: 'KeyC', snd: 'KeyM', blue: 'KeyB', siren: 'KeyV', pat: 'KeyR', horn2: 'KeyY', taxi: 'KeyB' };
const HUE = { left: '#59d36b', right: '#59d36b', lit: '#59d36b', haz: '#ff5a48', sal: '#ffd98a', door: '#ffc64a', blue: '#4ea3ff', siren: '#ff5a48', pat: '#4ea3ff', snd: '#ff5a48', taxi: '#ffd84a' };
const FONT = (s, b = 700) => `${b} ${s}px "PT Sans Narrow", Barlow, system-ui, sans-serif`, v = $('view'), ray = new T3.Raycaster(), P2 = new T3.Vector2(), held = new Map(), PX = 128;
const ICON = {
  ...BUSCAB.ICON,
  navi(g) { g.beginPath(); g.moveTo(50, 12); g.lineTo(82, 84); g.lineTo(50, 66); g.lineTo(18, 84); g.closePath(); g.stroke(); },
  cam(g) { g.strokeRect(12, 32, 76, 50); g.beginPath(); g.moveTo(34, 32); g.lineTo(42, 18); g.lineTo(58, 18); g.lineTo(66, 32); g.stroke(); g.beginPath(); g.arc(50, 57, 15, 0, 7); g.stroke(); },
  snd(g) { g.beginPath(); g.moveTo(14, 40); g.lineTo(32, 40); g.lineTo(54, 20); g.lineTo(54, 80); g.lineTo(32, 60); g.lineTo(14, 60); g.closePath(); g.stroke(); g.beginPath(); g.moveTo(66, 38); g.lineTo(88, 62); g.moveTo(88, 38); g.lineTo(66, 62); g.stroke(); },
  blue(g) { g.beginPath(); g.moveTo(26, 70); g.lineTo(26, 50); g.arc(50, 50, 24, Math.PI, 0); g.lineTo(74, 70); g.closePath(); g.stroke(); g.fillRect(18, 74, 64, 10); g.beginPath(); for (const a of [-2.5, -1.57, -.64]) { g.moveTo(50 + Math.cos(a) * 32, 48 + Math.sin(a) * 32); g.lineTo(50 + Math.cos(a) * 43, 48 + Math.sin(a) * 43); } g.stroke(); },
  siren(g) { g.beginPath(); for (const [r, o] of [[14, 0], [28, 0], [42, 0]]) { g.moveTo(24 + Math.cos(-.8) * r, 50 + Math.sin(-.8) * r); g.arc(24, 50, r, -.8, .8); } g.stroke(); g.beginPath(); g.arc(22, 50, 7, 0, 7); g.fill(); },
  pat(g) { g.beginPath(); g.moveTo(50, 10); g.lineTo(84, 24); g.lineTo(80, 58); g.quadraticCurveTo(72, 80, 50, 90); g.quadraticCurveTo(28, 80, 20, 58); g.lineTo(16, 24); g.closePath(); g.stroke(); g.beginPath(); g.moveTo(34, 50); g.lineTo(46, 62); g.lineTo(68, 36); g.stroke(); },
  horn2(g) { BUSCAB.ICON.horn(g); g.beginPath(); g.arc(64, 50, 34, -.7, .7); g.stroke(); },
  taxi(g) { g.strokeRect(6, 34, 88, 40); g.fillRect(40, 18, 20, 10); g.font = '900 32px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('TAXI', 50, 56); },
  car(g) { g.beginPath(); g.moveTo(10, 66); g.lineTo(10, 50); g.lineTo(26, 46); g.lineTo(38, 28); g.lineTo(66, 28); g.lineTo(80, 46); g.lineTo(90, 52); g.lineTo(90, 66); g.closePath(); g.stroke(); for (const x of [30, 70]) { g.beginPath(); g.arc(x, 68, 9, 0, 7); g.fill(); } }
};
const icon = (g, n, x, y, s, c, lw = 7) => { g.save(); g.translate(x, y); g.scale(s / 100, s / 100); g.strokeStyle = g.fillStyle = c; g.lineWidth = lw; g.lineJoin = g.lineCap = 'round'; ICON[n](g); g.restore(); };
const cv = (a, b) => { const c = document.createElement('canvas'); c.width = a; c.height = b; const t = new T3.CanvasTexture(c); t.colorSpace = T3.SRGBColorSpace; t.anisotropy = 8; return { g: c.getContext('2d'), t, w: a, h: b, m: new T3.MeshBasicMaterial({ map: t }) }; };
let C = null, S = null, MF = null, cur = null, page = 'map', station = '', hot = false, wasC = '', wasS = '', next = 0, trip = { m: 0, t: 0, top: 0 }, last = 0;
const phone = () => document.documentElement.classList.contains('phone');

/* ---- блок клавиш: своя картинка на каждый набор ---- */
const banks = {};
function bank(ids, cols) {
  const k = ids.join(); if (banks[k]) return banks[k]; const rows = Math.ceil(ids.length / cols), A = cv(cols * PX, rows * PX);
  const geo = ids.map((id, i) => { const g = new T3.BoxGeometry(1, 1, 1), uv = g.attributes.uv, c = i % cols, r = Math.floor(i / cols); for (let q = 0; q < uv.count; q++) { const f = q >= 16 && q < 20, x = f ? uv.getX(q) : .02, y = f ? uv.getY(q) : .98; uv.setXY(q, (c + x) / cols, 1 - (r + 1 - y) / rows); } g.userData.keep = true; return g; });
  return banks[k] = { ids, cols, rows, A, geo, was: '' };
}
function paint(B, L) {
  const s = L.join() + phone(); if (s === B.was) return; B.was = s; const g = B.A.g; g.fillStyle = '#0d1113'; g.fillRect(0, 0, B.A.w, B.A.h);
  B.ids.forEach((id, i) => {
    const x = i % B.cols * PX, y = Math.floor(i / B.cols) * PX, k = L[i], c = HUE[id] || '#7cc7f2'; g.fillStyle = k === 2 ? '#39434a' : '#272e33'; g.beginPath(); g.roundRect(x + 4, y + 4, PX - 8, PX - 8, 14); g.fill(); g.lineWidth = 3; g.strokeStyle = '#4a555c'; g.stroke();
    g.fillStyle = k === 2 ? c : k === 1 ? '#5b4a2c' : '#11161a'; g.beginPath(); g.roundRect(x + 28, y + PX - 22, PX - 56, 9, 4); g.fill(); icon(g, id, x + 27, y + 18, 76, k === 2 ? c : '#e8ecee', 8);
    if (!phone()) { g.font = FONT(23); g.textAlign = 'left'; g.textBaseline = 'top'; g.fillStyle = '#aeb9bf'; g.fillText(KEY[id].slice(3), x + 12, y + 10); }
  }); B.A.t.needsUpdate = true;
}
const lamp = (p, id) => {
  const m = p.m, bl = performance.now() % 800 < 430, turn = d => p.haz || p.ind === d ? bl ? 2 : 1 : 0;
  switch (id) { case 'left': return turn(1); case 'right': return turn(-1); case 'haz': return p.haz ? bl ? 2 : 1 : 0; case 'lit': return p.lit ?? GAME.night ? 2 : 0; case 'sal': return m.lampOn ? 2 : 0; case 'door': return m.doorTo ? 2 : 0; case 'snd': return GAME.mute ? 2 : 0; case 'blue': return m.mode === 2 ? 2 : 0; case 'taxi': return m.taxiOn ? 2 : 0; case 'siren': return m.siren ? 2 : 0; case 'pat': return m.mode === 1 || m.mode === 2 && m.pt ? 2 : 0; } return 0;
};

/* ---- приборы за рулём ---- */
function cluster(max, kmh, gear, l, r, lit, open, haz, time) {
  const g = C.g, X = 118, Y = 122, R = 98, a0 = Math.PI * .78, a1 = Math.PI * 2.22; g.fillStyle = '#080b0d'; g.fillRect(0, 0, C.w, C.h); g.lineCap = 'butt'; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let q = 0; q <= max; q += 10) { const a = a0 + (a1 - a0) * q / max, big = q % 40 === 0, s = big ? 18 : 10; g.strokeStyle = '#dfe6ea'; g.lineWidth = big ? 6 : 3; g.beginPath(); g.moveTo(X + Math.cos(a) * R, Y + Math.sin(a) * R); g.lineTo(X + Math.cos(a) * (R - s), Y + Math.sin(a) * (R - s)); g.stroke(); if (big) { g.font = FONT(25); g.fillStyle = '#dfe6ea'; g.fillText(q, X + Math.cos(a) * (R - 36), Y + Math.sin(a) * (R - 36)); } }
  { const a = a0 + (a1 - a0) * Math.min(kmh, max) / max; g.strokeStyle = '#ff8a3c'; g.lineWidth = 7; g.beginPath(); g.moveTo(X, Y); g.lineTo(X + Math.cos(a) * (R - 22), Y + Math.sin(a) * (R - 22)); g.stroke(); g.fillStyle = '#39434a'; g.beginPath(); g.arc(X, Y, 12, 0, 7); g.fill(); }
  g.fillStyle = '#fff'; g.font = FONT(124); g.fillText(kmh, 338, 128); g.font = FONT(30); g.fillStyle = '#aeb9bf'; g.fillText(w('kmh'), 338, 204);
  const off = '#252c31'; icon(g, 'left', 232, 10, 46, l ? '#59d36b' : off); icon(g, 'right', 398, 10, 46, r ? '#59d36b' : off); icon(g, 'lit', 450, 10, 46, lit ? '#59d36b' : off, 9); icon(g, 'haz', 502, 10, 46, haz ? '#ff5a48' : off, 9); icon(g, 'door', 554, 10, 46, open ? '#ffc64a' : off, 9);
  g.font = FONT(50); ['P', 'R', 'D'].forEach((q, i) => { g.fillStyle = q === gear ? '#fff' : '#48535a'; g.fillText(q, 488 + i * 54, 116); }); g.font = FONT(44); g.fillStyle = '#dfe6ea'; g.fillText(time, 542, 186); C.t.needsUpdate = true;
}

/* ---- сенсорный экран: слева вкладки, справа карта, радио или поездка ---- */
const TABS = ['map', 'radio', 'car'], TW = 104, zones = [];
const button = (g, x, y, a, b, s, f) => { g.fillStyle = '#234a3e'; g.beginPath(); g.roundRect(x, y, a, b, 14); g.fill(); g.fillStyle = '#fff'; g.font = FONT(32); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x + a / 2, y + b / 2 + 2, a - 16); zones.push([x, y, a, b, f]); };
function screen() {
  const g = S.g, H = S.h, A = S.w - TW, th = H / 3; zones.length = 0; g.fillStyle = '#12181b'; g.fillRect(0, 0, S.w, H);
  TABS.forEach((n, i) => { const on = n === page; g.fillStyle = on ? '#e9ac1c' : '#1e272b'; g.fillRect(0, i * th + 2, TW - 6, th - 4); icon(g, n === 'map' ? 'navi' : n, 22, i * th + th / 2 - 28, 56, on ? '#1a1e20' : '#e8ecee', 8); zones.push([0, i * th, TW, th, () => { page = n; }]); });
  g.textBaseline = 'middle'; const st = $('street').textContent;
  if (page === 'map') { const h = H - 56, src = $('mini'), q = 330, sh = q * h / A; g.drawImage(src, (src.width - q) / 2, (src.height - sh) / 2, q, sh, TW, 0, A, h); g.fillStyle = '#234a3e'; g.fillRect(TW, h, A, 56); g.fillStyle = '#fff'; g.font = FONT(34); g.textAlign = 'left'; g.fillText(st || w('map'), TW + 16, h + 30, A - 32); zones.push([TW, 0, A, H, () => tap('navi')]); }
  else if (page === 'radio') { g.textAlign = 'left'; g.font = FONT(32, 400); g.fillStyle = '#aeb9bf'; g.fillText(w('radio'), TW + 28, 52); g.font = FONT(56); g.fillStyle = '#fff'; g.fillText(station || w('none'), TW + 28, 130, A - 56); const b = (A - 72) / 2; button(g, TW + 28, H - 132, b, 92, w('next'), () => tap('radio')); button(g, TW + 44 + b, H - 132, b, 92, w(GAME.mute ? 'loud' : 'mute'), () => tap('snd')); }
  else { const R = [[w('trip'), (trip.m / 1000).toFixed(1) + ' ' + w('km')], [w('avg'), Math.round(trip.t > 1 ? trip.m / trip.t * 3.6 : 0) + ' ' + w('kmh')], [w('top'), Math.round(trip.top * 3.6) + ' ' + w('kmh')]]; R.forEach(([a, b], i) => { const y = 52 + i * 70; g.textAlign = 'left'; g.font = FONT(36, 400); g.fillStyle = '#aeb9bf'; g.fillText(a, TW + 28, y); g.textAlign = 'right'; g.font = FONT(46); g.fillStyle = '#fff'; g.fillText(b, S.w - 28, y); }); button(g, TW + 28, H - 118, A - 56, 84, w('zero'), () => { trip = { m: 0, t: 0, top: 0 }; }); }
  S.t.needsUpdate = true;
}

/* ---- постройка: q — место из EM.cab: y верх торпедо, z0 её край, ex, ey, ez глаза ---- */
function build(m, g, q) {
  const t = m.t, em = !m.car, { y, z0, ex } = q;
  if (!C) { C = cv(640, 234); S = cv(640, 392); MF = new T3.MeshLambertMaterial({ color: '#23292d', emissive: '#23292d', emissiveIntensity: .25 }); }
  const side = (x, h, z, tilt, turn = 0) => { const s = new T3.Group(); s.rotation.order = 'YXZ'; s.rotation.set(-tilt, Math.PI + turn, 0); s.position.set(x, h, z); g.add(s); return s; }, box = (up, a, b, d, z, h = 0) => { const o = new T3.Mesh(new T3.BoxGeometry(a, b, d), MF); o.position.set(0, h, z); up.add(o); }, face = (up, a, b, M) => { const o = new T3.Mesh(new T3.PlaneGeometry(a, b), M); up.add(o); return o; };
  const keys = [], pad = (up, ids, cols, a, b) => { const B = bank(ids, cols); box(up, B.cols * a + .014, B.rows * b + .014, .03, -.021); ids.forEach((id, i) => { const o = new T3.Mesh(B.geo[i], B.A.m); o.scale.set(a * .94, b * .94, .014); o.position.set((i % cols - (cols - 1) / 2) * a, ((B.rows - 1) / 2 - Math.floor(i / cols)) * b, 0); o.userData = { id, i, B }; up.add(o); keys.push(o); }); return B; };
  const c = side(ex, y + .058, z0 - .06, .3); box(c, .275, .108, .05, -.028); box(c, .285, .012, .075, -.005, .058); face(c, .26, .095, C.m);
  const s = side(ex - .358, y + .066, z0 - .165, .22, -.3); box(s, .285, .18, .02, -.012); const touch = face(s, .27, .1654, S.m);
  /* на телефоне правый край закрыт педалями, а поворотники и гудок есть на экране: клавиш шесть */ const ph = phone(), dr = t.door ? 'door' : 'snd', B = [pad(side(ex - (ph ? .292 : .346), y - .07, z0 - .215, .55, -.3), ph ? ['haz', 'lit', 'sal', dr, 'radio', 'navi'] : ['left', 'haz', 'right', 'lit', 'sal', dr, 'radio', 'navi', 'horn', 'cam'], ph ? 3 : 5, .054, .05)];
  if (em) { const L = ['blue', 'siren', ...(t.pol ? ['pat'] : []), 'horn2']; B.push(pad(side(ex + .295, y - .005, z0 - .17, .4, .3), L, L.length > 3 ? 2 : 1, .062, .058)); }
  if (t.taxi) B.push(pad(side(ex + .295, y - .005, z0 - .17, .4, .3), ['taxi'], 1, .085, .075));
  m.dash = { keys, touch, B, max: Math.max(120, Math.ceil(t.vmax * 3.6 / 40) * 40) }; wasC = wasS = ''; if (!GAME.player || GAME.player.m !== m) refresh({ m, v: 0 }, true);
}
function refresh(p, all) {
  const D = p.m.dash, L = id => lamp(p, id) === 2, now = performance.now(); for (const B of D.B) paint(B, B.ids.map(id => lamp(p, id)));
  const v0 = p.v || 0, a = [D.max, Math.round(Math.abs(v0) * 3.6), v0 < -.1 ? 'R' : Math.abs(v0) < .1 ? 'P' : 'D', L('left'), L('right'), L('lit'), !!p.m.doorTo, L('haz'), typeof TIMES !== 'undefined' && TIMES.clock !== undefined ? TIMES.hm(TIMES.clock).slice(0, 5) : ''], j = a.join() + LANG; if (j !== wasC) { wasC = j; cluster(...a); }
  if (all || now > next) { next = now + (page === 'map' ? 160 : 400); const s = page === 'map' ? '' : [page, station, GAME.mute, LANG, Math.round(trip.m / 100), Math.round(trip.t), trip.top].join(); if (all || !s || s !== wasS) { wasS = s; screen(); } }
  for (const o of D.keys) { const d = o.userData.t && now - o.userData.t < 140; o.position.z = d ? -.006 : 0; }
}

/* ---- каждый кадр и нажатия ---- */
const live = () => { const p = GAME.player; return !!(p && p.m.em && p.m.dash && GAME.view === 1 && GAME.mode === 'drive' && !(typeof GARAGE !== 'undefined' && GARAGE.on)); }, on = () => live() && !GAME.paused;
{ const css = document.createElement('style'); css.textContent = 'html.cardash #hud #bus, html.cardash #hud #help { display: none; } html.cardash:not(.phone) #hud #mini, html.cardash:not(.phone) #hud #b-navi { display: none; } ' + ['.t-right [data-key=KeyB]', '.t-right [data-key=KeyV]', '.t-right [data-key=KeyF]', '.t-right [data-hold=KeyY]', '.t-pat'].map(s => 'html.phone.cardash #touch ' + s).join(', ') + ' { display: none; }'; document.head.append(css); }
function tick() {
  const now = performance.now(), dt = Math.min((now - last) / 1000, .1), p = GAME.player; last = now; const ok = live(); document.documentElement.classList.toggle('cardash', ok);
  if (p && p.m.em && !GAME.paused) { if (cur !== p.m) { cur = p.m; trip = { m: 0, t: 0, top: 0 }; } const s = Math.abs(p.v); if (s > .1) { trip.m += s * dt; trip.t += dt; if (s > trip.top) trip.top = s; } }
  if (!ok) { if (hot) { hot = false; v.style.cursor = ''; } return; } refresh(p);
}
function find(e) {
  if (!on()) return null; const m = GAME.player.m, b = v.getBoundingClientRect(); P2.set((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2); if (Math.abs(P2.x) > 1 || Math.abs(P2.y) > 1) return null;
  GAME.cam.updateMatrixWorld(); m.cg.updateWorldMatrix(true, true); ray.setFromCamera(P2, GAME.cam); const h = ray.intersectObjects([...m.dash.keys, m.dash.touch], false)[0]; if (!h) return null; if (h.object !== m.dash.touch) return { key: h.object };
  const x = h.uv.x * S.w, y = (1 - h.uv.y) * S.h, z = zones.find(q => x >= q[0] && x <= q[0] + q[2] && y >= q[1] && y <= q[1] + q[3]); return z ? { zone: z[4] } : null;
}
function tap(id) { if (GAME.wake) GAME.wake(); for (const n of ['keydown', 'keyup']) send(n, id); }
const send = (n, id) => document.body.dispatchEvent(new KeyboardEvent(n, { code: KEY[id], key: KEY[id].slice(3).toLowerCase(), bubbles: true, cancelable: true }));
/* гудки звучат, пока клавишу держат */
function press(h, p) { if (h.key) { const id = h.key.userData.id; h.key.userData.t = performance.now(); if (id === 'horn' || id === 'horn2') { if (GAME.wake) GAME.wake(); held.set(p, id); send('keydown', id); } else tap(id); } else { h.zone(); next = 0; wasS = ''; } }
addEventListener('keydown', e => { const p = GAME.player; if (e.code === 'KeyB' && !e.repeat && GAME.mode === 'drive' && !GAME.paused && p && p.m.em && p.m.t.taxi) EM.taxiLamp(p.m); });
addEventListener('pointerdown', e => { if (e.target !== v || e.button > 0) return; const h = find(e); if (!h) return; held.set(e.pointerId, ''); e.stopPropagation(); e.preventDefault(); press(h, e.pointerId); }, true);
addEventListener('pointermove', e => { if (held.has(e.pointerId)) { e.stopPropagation(); return; } if (e.target !== v || e.pointerType !== 'mouse' || e.isTrusted && e.buttons || !on()) return; hot = !!find(e); const c = hot ? 'pointer' : ''; if (v.style.cursor !== c) v.style.cursor = c; }, true);
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { const id = held.get(e.pointerId); held.delete(e.pointerId); if (id) send('keyup', id); }, true);
{ const f = GAME.snd; GAME.snd = function (k, ...a) { const r = f.call(GAME, k, ...a); if (k === 'radio') station = r || ''; return r; }; }
(function loop() { requestAnimationFrame(loop); try { tick(); } catch (e) { if (!loop.said) { loop.said = true; console.error(e); } } })();
return { build, on, find, tick, get page() { return page; }, set page(p) { page = p; } };
})();
