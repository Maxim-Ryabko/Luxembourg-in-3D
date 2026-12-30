/* Пульт водителя в автобусе: рабочие тумблеры для мыши, пальца и курсора контроллера.
   Пульт появляется только у автобуса игрока и только при виде из кабины. Нажатие делает то же, что клавиша. */
const BUSCAB = (() => {
'use strict';
const W = {
  en: { fast: 'The doors open only when the bus stands still' },
  lb: { fast: 'D’Diere ginn nëmmen op, wann de Bus steet' },
  ru: { fast: 'Двери открываются, только когда автобус стоит' }
};
const COL = 4, ROW = 3, CW = .098, CH = .084, PX = 160, v = $('view'), ray = new T3.Raycaster(), P2 = new T3.Vector2(), geos = [], held = new Set();
/* по рядам: двери; свет, салон, дворники, аварийка; поворотники, радио, гудок */
const IDS = ['d0', 'd1', 'd2', 'all', 'lit', 'sal', 'wip', 'haz', 'left', 'right', 'radio', 'horn'], KEY = { all: 'KeyF', lit: 'KeyL', sal: 'KeyK', haz: 'KeyX', left: 'KeyQ', right: 'KeyE', radio: 'KeyN', horn: 'KeyH' }, LET = { d0: '1', d1: '2', d2: '3', all: 'F', lit: 'L', sal: 'K', wip: 'O', haz: 'X', left: 'Q', right: 'E', radio: 'N', horn: 'H' };
const HUE = { lit: '#59d36b', left: '#59d36b', right: '#59d36b', haz: '#ff5a48', sal: '#ffd98a', wip: '#7cc7f2', radio: '#7cc7f2', horn: '#7cc7f2' };
let cur = null, was = '', wasDial = '', hot = false;
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new T3.CanvasTexture(c); t.colorSpace = T3.SRGBColorSpace; t.anisotropy = 8; return { g: c.getContext('2d'), t, w, h }; };
let A = null, D = null, MB = null, MD = null, MF = null;
/* значки рисуем линиями в квадрате 100 на 100 */
const ICON = {
  door(g) { g.strokeRect(24, 16, 52, 68); g.beginPath(); g.moveTo(50, 16); g.lineTo(50, 84); g.moveTo(42, 46); g.lineTo(42, 56); g.moveTo(58, 46); g.lineTo(58, 56); g.stroke(); },
  lit(g) { g.beginPath(); g.moveTo(52, 22); g.bezierCurveTo(88, 22, 88, 78, 52, 78); g.closePath(); g.stroke(); g.beginPath(); for (const y of [28, 43, 57, 72]) { g.moveTo(40, y); g.lineTo(14, y + 5); } g.stroke(); },
  sal(g) { g.beginPath(); g.arc(50, 42, 20, .75 * Math.PI, 2.25 * Math.PI); g.lineTo(60, 72); g.lineTo(40, 72); g.closePath(); g.stroke(); g.beginPath(); g.moveTo(42, 84); g.lineTo(58, 84); for (const a of [-2.6, -1.57, -.54]) { g.moveTo(50 + Math.cos(a) * 29, 42 + Math.sin(a) * 29); g.lineTo(50 + Math.cos(a) * 38, 42 + Math.sin(a) * 38); } g.stroke(); },
  wip(g) { g.beginPath(); g.moveTo(12, 38); g.quadraticCurveTo(50, 8, 88, 38); g.lineTo(74, 76); g.quadraticCurveTo(50, 60, 26, 76); g.closePath(); g.stroke(); g.beginPath(); g.moveTo(50, 84); g.lineTo(32, 38); g.stroke(); },
  haz(g) { g.beginPath(); g.moveTo(50, 14); g.lineTo(90, 82); g.lineTo(10, 82); g.closePath(); g.stroke(); g.beginPath(); g.moveTo(50, 42); g.lineTo(69, 72); g.lineTo(31, 72); g.closePath(); g.stroke(); },
  left(g) { g.beginPath(); g.moveTo(12, 50); g.lineTo(48, 18); g.lineTo(48, 36); g.lineTo(86, 36); g.lineTo(86, 64); g.lineTo(48, 64); g.lineTo(48, 82); g.closePath(); g.fill(); },
  right(g) { g.translate(100, 0); g.scale(-1, 1); ICON.left(g); },
  radio(g) { g.strokeRect(12, 36, 76, 46); g.beginPath(); g.moveTo(24, 36); g.lineTo(70, 12); g.stroke(); g.beginPath(); g.arc(34, 59, 11, 0, 7); g.moveTo(56, 52); g.lineTo(76, 52); g.moveTo(56, 66); g.lineTo(76, 66); g.stroke(); },
  horn(g) { g.beginPath(); g.moveTo(14, 42); g.lineTo(34, 42); g.lineTo(64, 20); g.lineTo(64, 80); g.lineTo(34, 58); g.lineTo(14, 58); g.closePath(); g.stroke(); g.beginPath(); g.arc(64, 50, 22, -.8, .8); g.stroke(); }
};
/* что сейчас включено; wipers не заданы — значит, работают сами по дождю */
const wiping = () => GAME.wipers === undefined || GAME.wipers === null ? SKY.cur.rain > .2 || SKY.cur.snow > .2 : GAME.wipers;
function lamp(p, id) {
  const m = p.m, bl = performance.now() % 800 < 430;
  if (id[0] === 'd') { const i = +id[1]; return DOORS.state(m, i) > .5 ? 2 : !m.doorSel || m.doorSel[i] ? 1 : 0; }
  if (id === 'all') return m.doorTo > .5 ? 2 : 0; if (id === 'lit') return p.lit ?? GAME.night ? 2 : 0; if (id === 'sal') return p.sal ?? GAME.night ? 2 : 0; if (id === 'wip') return wiping() ? 2 : 0;
  if (id === 'haz') return p.haz && bl ? 2 : p.haz ? 1 : 0; if (id === 'left' || id === 'right') { const on = p.haz || p.ind === (id === 'left' ? 1 : -1); return on ? bl ? 2 : 1 : 0; } return 0;
}
function draw(L) {
  const g = A.g; g.fillStyle = '#0d1113'; g.fillRect(0, 0, A.w, A.h);
  IDS.forEach((id, i) => {
    const k = L[i], x = i % COL * PX, y = Math.floor(i / COL) * PX, dr = id[0] === 'd' || id === 'all', c = dr ? k === 2 ? '#59d36b' : '#ffc64a' : HUE[id]; if (k < 0) return;
    g.fillStyle = k === 2 ? '#39434a' : '#272e33'; g.beginPath(); g.roundRect(x + 5, y + 5, PX - 10, PX - 10, 16); g.fill(); g.lineWidth = 3; g.strokeStyle = '#4a555c'; g.stroke();
    g.fillStyle = k === 2 ? c : k === 1 ? dr ? c : '#5b4a2c' : '#11161a'; g.beginPath(); g.roundRect(x + 34, y + PX - 30, PX - 68, 11, 5); g.fill();
    const ink = k === 2 ? c : '#e8ecee'; g.save(); g.translate(x + 34, y + 20); g.scale(.92, .92); g.strokeStyle = g.fillStyle = ink; g.lineWidth = 7; g.lineJoin = g.lineCap = 'round'; (dr ? ICON.door : ICON[id])(g); g.restore();
    g.font = '700 27px Barlow, system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'top'; g.fillStyle = dr && id !== 'all' ? '#ffffff' : '#aeb9bf'; g.fillText(LET[id], x + 15, y + 14);
  }); A.t.needsUpdate = true;
}
function dial(kmh, l, r, lit, open, night) {
  const g = D.g, w = D.w, h = D.h, a0 = Math.PI * .8, a1 = Math.PI * 2.2, X = 128, Y = 132, R = 104; g.fillStyle = '#080b0d'; g.fillRect(0, 0, w, h); g.lineCap = 'butt'; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let q = 0; q <= 100; q += 5) { const a = a0 + (a1 - a0) * q / 100, big = q % 20 === 0; g.strokeStyle = q >= 80 ? '#ff6a55' : '#dfe6ea'; g.lineWidth = big ? 6 : 3; g.beginPath(); g.moveTo(X + Math.cos(a) * R, Y + Math.sin(a) * R); g.lineTo(X + Math.cos(a) * (R - (big ? 20 : 11)), Y + Math.sin(a) * (R - (big ? 20 : 11))); g.stroke(); if (big) { g.font = '600 23px Barlow, system-ui, sans-serif'; g.fillStyle = '#dfe6ea'; g.fillText(q, X + Math.cos(a) * (R - 38), Y + Math.sin(a) * (R - 38)); } }
  { const a = a0 + (a1 - a0) * Math.min(kmh, 104) / 100; g.strokeStyle = '#ff8a3c'; g.lineWidth = 7; g.beginPath(); g.moveTo(X, Y); g.lineTo(X + Math.cos(a) * (R - 26), Y + Math.sin(a) * (R - 26)); g.stroke(); g.fillStyle = '#39434a'; g.beginPath(); g.arc(X, Y, 13, 0, 7); g.fill(); }
  g.fillStyle = '#fff'; g.font = '700 96px Barlow, system-ui, sans-serif'; g.fillText(kmh, 372, 118); g.font = '600 26px Barlow, system-ui, sans-serif'; g.fillStyle = '#aeb9bf'; g.fillText(LANG === 'ru' ? 'км/ч' : 'km/h', 372, 176);
  const ic = (n, x, on, c) => { g.save(); g.translate(x, 14); g.scale(.42, .42); g.strokeStyle = g.fillStyle = on ? c : '#252c31'; g.lineWidth = 9; g.lineJoin = 'round'; ICON[n](g); g.restore(); }; ic('left', 262, l, '#59d36b'); ic('right', 440, r, '#59d36b'); ic('lit', 322, lit, '#59d36b'); ic('door', 380, open, '#ffc64a'); D.t.needsUpdate = true;
}
/* кнопка — брусок, на лицевой стороне своя клетка общей картинки */
function keyGeo(i) {
  if (geos[i]) return geos[i]; const g = new T3.BoxGeometry(CW * .93, CH * .93, .022), uv = g.attributes.uv, c = i % COL, r = Math.floor(i / COL); for (let q = 0; q < uv.count; q++) { const f = q >= 16 && q < 20, x = f ? uv.getX(q) : .02, y = f ? uv.getY(q) : .98; uv.setXY(q, (c + x) / COL, 1 - (r + 1 - y) / ROW); } return geos[i] = g;
}
function build(m) {
  if (!A) { A = cv(COL * PX, ROW * PX); D = cv(512, 224); MB = new T3.MeshBasicMaterial({ map: A.t }); MD = new T3.MeshBasicMaterial({ map: D.t }); MF = new T3.MeshLambertMaterial({ color: '#23292d', emissive: '#23292d', emissiveIntensity: .25 }); }
  const G = new T3.Group(), n = DOORS.count(m), z = m.t.fo, side = (x, y, zz, tilt) => { const s = new T3.Group(); s.rotation.order = 'YXZ'; s.rotation.set(-tilt, Math.PI, 0); s.position.set(x, y, zz); G.add(s); return s; }, box = (up, w, h, d, zz) => { const o = new T3.Mesh(new T3.BoxGeometry(w, h, d), MF); o.position.z = zz; up.add(o); };
  const K = side(.62 + .4, 1.485, z - .77, .5); K.rotation.y += .12; K.scale.setScalar(.84); /* слева от руля: справа маршрутное табло (cabin.js) */ box(K, COL * CW + .03, ROW * CH + .03, .05, -.036); const keys = [];
  IDS.forEach((id, i) => { if (id[0] === 'd' && +id[1] >= n) return; const o = new T3.Mesh(keyGeo(i), MB); o.position.set((i % COL - (COL - 1) / 2) * CW, ((ROW - 1) / 2 - Math.floor(i / COL)) * CH, 0); o.userData = { id, i, z: 0, r: 0 }; K.add(o); keys.push(o); });
  const S = side(.62, 1.42, z - .7, .45); box(S, .4, .185, .05, -.03); const f = new T3.Mesh(new T3.PlaneGeometry(.377, .165), MD); S.add(f);
  (m.sus && m.sus !== m.body ? m.sus : m.body).add(G); return { m, G, keys, n };
}
const on = () => !!(GAME.player && GAME.view === 1 && GAME.mode !== 'fly' && !GAME.paused && !GAME.player.m.em && DOORS.count(GAME.player.m) && !(typeof GARAGE !== 'undefined' && GARAGE.on));
/* в кабине скорость и двери видны на пульте: панель внизу убираем, а строку рейса переносим наверх */
{ const css = document.createElement('style'); css.textContent = 'html.buscab #hud #bus, html.buscab #hud #help { display: none; } html.buscab:not(.phone) #hud #mini { right: auto; left: 1rem; width: 10.5rem; height: 10.5rem; } html.buscab:not(.phone) #hud #b-navi { right: auto; left: 1rem; bottom: 12rem; width: 10.5rem; } html.buscab #hud #speed, html.buscab #hud #doorSel { display: none; }'; document.head.append(css); }
const root = document.documentElement.classList, mode = v => { root.toggle('buscab', v); root.toggle('buscab-run', v && !!JOB.run); };
/* каждый кадр: показать пульт, подсветить включённое, подвинуть клавиши */
function tick() {
  const p = GAME.player, ok = !!p && GAME.view === 1 && !p.m.em && DOORS.count(p.m) > 0; mode(ok);
  if (!ok) { if (cur) cur.G.visible = false; if (hot) { hot = false; v.style.cursor = ''; } return; }
  if (!cur || cur.m !== p.m) { if (cur) cur.G.removeFromParent(); cur = build(p.m); was = wasDial = ''; } cur.G.visible = true;
  const L = IDS.map(id => id[0] === 'd' && +id[1] >= cur.n ? -1 : lamp(p, id)), s = L.join(); if (s !== was) { was = s; draw(L); }
  const kmh = Math.round(Math.abs(p.v) * 3.6), q = [kmh, L[8] === 2, L[9] === 2, L[4] === 2, L[3] === 2, LANG], j = q.join(); if (j !== wasDial) { wasDial = j; dial(...q); }
  for (const o of cur.keys) { const u = o.userData, d = u.t && performance.now() - u.t < 140; o.position.z = d ? -.009 : 0; o.rotation.x = /lit|sal|wip|haz/.test(u.id) ? L[u.i] ? -.13 : .07 : 0; }
}
function find(e) {
  if (!on() || !cur || !cur.G.visible) return null; const b = v.getBoundingClientRect(); P2.set((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2); if (Math.abs(P2.x) > 1 || Math.abs(P2.y) > 1) return null;
  GAME.cam.updateMatrixWorld(); cur.G.updateWorldMatrix(true, true); ray.setFromCamera(P2, GAME.cam); const h = ray.intersectObjects(cur.keys, false)[0]; return h ? h.object : null;
}
function press(o) {
  const id = o.userData.id, p = GAME.player; o.userData.t = performance.now(); if (GAME.wake) GAME.wake();
  if (id === 'wip') { GAME.wipers = !wiping(); return; } if (id === 'all' && Math.abs(p.v) >= .5) { GAME.toast((W[LANG] || W.en).fast); return; }
  const c = id[0] === 'd' ? 'Digit' + (+id[1] + 1) : KEY[id]; for (const n of ['keydown', 'keyup']) document.body.dispatchEvent(new KeyboardEvent(n, { code: c, key: LET[id].toLowerCase(), bubbles: true, cancelable: true }));
}
addEventListener('pointerdown', e => { if (e.target !== v || e.button > 0) return; const o = find(e); if (!o) return; held.add(e.pointerId); e.stopPropagation(); e.preventDefault(); press(o); }, true);
addEventListener('pointermove', e => { if (held.has(e.pointerId)) { e.stopPropagation(); return; } if (e.target !== v || e.pointerType !== 'mouse' || e.isTrusted && e.buttons || !on()) return; hot = !!find(e); const c = hot ? 'pointer' : ''; if (v.style.cursor !== c) v.style.cursor = c; }, true);
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { held.delete(e.pointerId); }, true);
(function loop() { requestAnimationFrame(loop); try { tick(); } catch (e) { if (!loop.said) { loop.said = true; console.error(e); } } })();
return { ICON, on: () => on() || typeof CARDASH !== 'undefined' && CARDASH.on(), tick, get cur() { return cur; }, find };
})();
