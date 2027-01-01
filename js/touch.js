/* Телефон и планшет: кнопки под пальцы, только горизонтальный экран и картинка, которая сама подстраивается под скорость телефона.
   Подключается последним. На компьютере ничего не делает; проверить на компьютере: адрес с ?phone.
   Кнопки нажимают те же клавиши, что и клавиатура, поэтому правила управления живут в одном месте, в game.js. */
(() => {
'use strict';
const forced = /[?&]phone\b/.test(location.search); if (!forced && !matchMedia('(pointer: coarse) and (hover: none)').matches) return;
const $ = id => document.getElementById(id), root = document.documentElement; root.classList.add('phone');
const W = {
  en: { sign: 'Sign', lamp: 'Taxi light', cap: 'Max', gas: 'Gas', brk: 'Brake', door: 'Doors', horn: 'Horn', horn2: 'Short horn', cgo: 'Play', cplaces: 'Places', cride: 'Ride along', cset: 'Settings', bell: 'Bell', cam: 'Camera', more: 'More', left: 'Steer left', right: 'Steer right', il: 'Left indicator', ir: 'Right indicator', pause: 'Pause', blue: 'Beacons', siren: 'Siren', patrol: 'Patrol', lights: 'Lights', haz: 'Hazards', sal: 'Saloon light', wip: 'Wipers', radio: 'Radio', navi: 'Navigator', map: 'Map', sky: 'Weather', time: 'Time of day', snd: 'Sound', road: 'Back to the road', panto: 'Pantograph', rev: 'Reverser', on: 'Switch desk on', park: 'Parking brake', next: 'Next bus', up: 'Up', down: 'Down', close: 'Close', pic: 'Picture', auto: 'Automatic', fast: 'Faster', nice: 'Prettier', size: 'Button size', s: 'Small', m: 'Medium', l: 'Large', turn: 'Turn your phone sideways', turnD: 'The game is played with the phone held horizontally.', home: 'No browser bars: in Safari tap Share, then “Add to Home Screen”, and start the game from there.', rev1: 'To reverse, stop and hold Brake for a second.' },
  lb: { sign: 'Schëld', lamp: 'Taxiluucht', cap: 'Max', gas: 'Gas', brk: 'Brems', door: 'Dieren', horn: 'Hupp', horn2: 'Kuerz Hupp', cgo: 'Spillen', cplaces: 'Plazen', cride: 'Matfueren', cset: 'Astellungen', bell: 'Klack', cam: 'Kamera', more: 'Méi', left: 'Lénks steieren', right: 'Riets steieren', il: 'Blinker lénks', ir: 'Blinker riets', pause: 'Paus', blue: 'Bloliicht', siren: 'Sireen', patrol: 'Patrull', lights: 'Luuchten', haz: 'Warnblinker', sal: 'Luucht am Bus', wip: 'Wëscher', radio: 'Radio', navi: 'Navigatioun', map: 'Kaart', sky: 'Wieder', time: 'Dageszäit', snd: 'Toun', road: 'Zréck op d’Strooss', panto: 'Pantograph', rev: 'Richtung', on: 'Pult un', park: 'Parkbrems', next: 'Nächste Bus', up: 'Erop', down: 'Erof', close: 'Zoumaachen', pic: 'Bild', auto: 'Automatesch', fast: 'Méi séier', nice: 'Méi schéin', size: 'Gréisst vun de Knäppercher', s: 'Kleng', m: 'Mëttel', l: 'Grouss', turn: 'Dréi den Handy', turnD: 'D’Spill gëtt mat dem Handy am Queeschformat gespillt.', home: 'Ouni Browser-Läischten: a Safari op „Deelen“, dann „Op den Home-Bildschierm“, an d’Spill vun do starten.', rev1: 'Fir hannerzeg: stoe bleiwen an d’Brems eng Sekonn halen.' },
  ru: { sign: 'Табло', lamp: 'Лампочка такси', cap: 'Макс', gas: 'Газ', brk: 'Тормоз', door: 'Двери', horn: 'Гудок', horn2: 'Короткий', cgo: 'Играть', cplaces: 'Места', cride: 'Пассажиром', cset: 'Настройки', bell: 'Звонок', cam: 'Камера', more: 'Ещё', left: 'Руль влево', right: 'Руль вправо', il: 'Левый поворотник', ir: 'Правый поворотник', pause: 'Пауза', blue: 'Мигалки', siren: 'Сирена', patrol: 'Патруль', lights: 'Фары', haz: 'Аварийка', sal: 'Свет в салоне', wip: 'Дворники', radio: 'Радио', navi: 'Навигатор', map: 'Карта', sky: 'Погода', time: 'Время суток', snd: 'Звук', road: 'Вернуть на дорогу', panto: 'Пантограф', rev: 'Реверс', on: 'Включить пульт', park: 'Стояночный тормоз', next: 'Следующий автобус', up: 'Выше', down: 'Ниже', close: 'Закрыть', pic: 'Картинка', auto: 'Сама', fast: 'Быстрее', nice: 'Красивее', size: 'Размер кнопок', s: 'Маленькие', m: 'Средние', l: 'Большие', turn: 'Поверните телефон', turnD: 'В игру играют, держа телефон горизонтально.', home: 'Чтобы убрать полосы браузера: в Safari нажмите «Поделиться», затем «На экран „Домой“» и запускайте игру оттуда.', rev1: 'Задний ход: остановитесь и держите «Тормоз» секунду.' }
};
const w = k => (W[LANG] || W.en)[k], load = (k, d) => { try { return localStorage.getItem(k) ?? d; } catch (e) { return d; } }, save = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { } };

/* ---------- картинка под скорость телефона ---------- */
/* pr чёткость, far как далеко виден город, tree деревья вблизи, sh тени раз в столько кадров (0 — без теней), k сколько машин и людей от выбранного */
const LV = [{ pr: 1.75, far: 1300, tree: 550, sh: 2, k: 1 }, { pr: 1.35, far: 850, tree: 380, sh: 3, k: .7 }, { pr: 1, far: 600, tree: 260, sh: 4, k: .45 }, { pr: .8, far: 420, tree: 180, sh: 0, k: .3 }];
let pic = load('lux3d-pic', 'auto'), lv = pic === 'nice' ? 0 : pic === 'fast' ? 3 : Math.min(3, Math.max(1, +load('lux3d-lv', 1) || 1)), cap = LV[lv].far, bad = -1, good = 0, sum = 0, cnt = 0, slow = 0, wait = 0, fr = 0, set = '', real = CITY.far;
Object.defineProperty(CITY, 'far', { get: () => Math.min(real, GAME.mode === 'fly' ? cap * 1.6 : cap), set: v => { real = v; } });
function apply(n) {
  lv = n; const q = LV[n]; cap = q.far; CITY.treeFar = q.tree; if (!GAME.r) return; GAME.r.setPixelRatio(Math.min(devicePixelRatio, q.pr)); GAME.size(); GAME.sun.castShadow = q.sh > 0;
  if (GAME.sun.shadow.mapSize.x !== 1024) { GAME.sun.shadow.mapSize.set(1024, 1024); if (GAME.sun.shadow.map) { GAME.sun.shadow.map.dispose(); GAME.sun.shadow.map = null; } } GAME.r.shadowMap.autoUpdate = false; crowd();
}
function crowd() { const k = LV[lv].k, s = GAME.set.cars + '|' + GAME.set.people + '|' + k; if (s === set) return; set = s; TRAFFIC.dens = GAME.set.cars / 100 * k; if (window.PEOPLE) PEOPLE.density(GAME.set.people / 100 * k); }
GAME.adapt = () => { }; /* на компьютере чёткость меняет game.js, здесь — весь набор сразу */
function measure(ms) {
  if (document.hidden || GAME.paused || GAME.mode === 'menu' || ms > 1500) { sum = cnt = 0; return; } sum += ms; if (++cnt < 60) return; const a = sum / cnt; sum = cnt = 0; if (pic !== 'auto' || GAME.left > 0 && a < 60) return; if (bad >= 0 && ++wait > 30) { bad = -1; wait = 0; }
  if (a <= 40) slow = 0; if (a > 40 && lv < 3) { if (++slow < 2) return; slow = 0; wait = 0; bad = lv; good = 0; apply(lv + 1); save('lux3d-lv', lv); } else if (a < 35.5 && lv > 0 && lv - 1 !== bad && ++good > 8) { good = 0; apply(lv - 1); save('lux3d-lv', lv); }
}
/* ровные 30 кадров: так телефон меньше греется, а движение не дёргается */
const loop = GAME.loop; let last = 0; GAME.loop = now => { const d = now - last; if (d < 30) { requestAnimationFrame(GAME.loop); return; } last = now; const n = LV[lv].sh; if (GAME.r && (n ? fr++ % n === 0 : 0)) GAME.r.shadowMap.needsUpdate = true; measure(d); loop(now); };
/* город, от которого уехали далеко, убираем из памяти: иначе телефон закрывает вкладку */
function forget() {
  const c = GAME.cam.position; let k = null, m = cap * (GAME.mode === 'fly' ? 1.6 : 1) + 900; for (const [q, t] of CITY.tiles) { const d = Math.hypot((t.i + .5) * SIDE - c.x, (t.j + .5) * SIDE - c.z); if (d > m) { m = d; k = q; } }
  if (k === null) return; const t = CITY.tiles.get(k); CITY.tiles.delete(k); if (window.SIGNS && SIGNS.heads) SIGNS.heads.delete(k); CITY.scene.remove(t.g); const drop = g => g && g.traverse(o => { if (o.isInstancedMesh) o.dispose(); else if (o.geometry) o.geometry.dispose(); }); drop(t.g); for (const q in t.wood) drop(t.wood[q]);
}
let SIDE = 0;

/* ---------- кнопки ---------- */
const send = (n, c) => dispatchEvent(new KeyboardEvent(n, { code: c, key: c.replace(/^Key/, ''), bubbles: true, cancelable: true })), tap = c => { send('keydown', c); send('keyup', c); };
const ui = document.createElement('div'), sheet = document.createElement('div'), turn = document.createElement('div'); ui.id = 'touch'; ui.hidden = true; sheet.id = 'tmore'; sheet.hidden = true; turn.id = 'tturn'; turn.hidden = true;
const AR = d => `<svg viewBox="0 0 10 10" aria-hidden="true"><path d="${{ l: 'M8 1v8L1 5z', r: 'M2 1v8l7-4z', u: 'M1 8h8L5 1z', d: 'M1 2h8L5 9z' }[d]}"/></svg>`;
const fingers = new Map(); /* палец → кнопка, которую он держит */
const press = (id, b) => { const o = fingers.get(id); if (o === b) return; if (o) { fingers.delete(id); if (![...fingers.values()].includes(o)) { o.classList.remove('down'); send('keyup', o.dataset.hold); } } if (b) { const was = [...fingers.values()].includes(b); fingers.set(id, b); if (!was) { b.classList.add('down'); send('keydown', b.dataset.hold); } } }, free = () => { for (const id of [...fingers.keys()]) press(id, null); };
const holdAt = (x, y) => { const e = document.elementFromPoint(x, y); return e && e.closest('#touch [data-hold]'); };
ui.addEventListener('pointerdown', e => { const b = e.target.closest('[data-hold]'); if (!b) return; e.preventDefault(); try { ui.setPointerCapture(e.pointerId); } catch (x) { } press(e.pointerId, b); });
/* палец можно перевести с кнопки на соседнюю, не отрывая: с газа на тормоз, с левой стрелки на правую */
ui.addEventListener('pointermove', e => { if (!fingers.has(e.pointerId)) return; const b = holdAt(e.clientX, e.clientY); if (b && b.parentNode === fingers.get(e.pointerId).parentNode) press(e.pointerId, b); });
for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) ui.addEventListener(n, e => press(e.pointerId, null)); addEventListener('blur', free); document.addEventListener('visibilitychange', () => { if (document.hidden) { free(); GAME.pause(true); } });
ui.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.key) tap(b.dataset.key); else if (b.dataset.do === 'more') { sheet.hidden = !sheet.hidden; if (!sheet.hidden) more(); } else if (b.dataset.do === 'pause') GAME.pause(true); });

const polc = () => !!GAME.player && !!GAME.player.m.em && !!GAME.player.m.t.pol, mode = () => GAME.player ? GAME.player.m.em && !GAME.player.m.car ? 'em' : 'drive' : GAME.tc && GAME.ride && GAME.ride.me ? 'tram' : GAME.mode === 'fly' ? 'fly' : GAME.mode === 'ride' ? 'ride' : '';
const H = (c, t, s, cls = '') => `<button data-hold="${c}" class="${cls}" aria-label="${t}">${s || t}</button>`, K = (c, t, s) => `<button data-key="${c}" aria-label="${t}">${s || t}</button>`;
const TOP = () => `<div class="t-top">${GAME.mode === 'fly' ? '' : K('KeyC', w('cam'))}<button data-do="more">${w('more')}</button><button data-do="pause" aria-label="${w('pause')}"><i class="t-pause"></i></button></div>`;
const STEER = () => `<div class="t-steer">${H('KeyA', w('left'), AR('l'))}${H('KeyD', w('right'), AR('r'))}</div>`, PEDAL = () => `<div class="t-pedal">${H('KeyS', w('brk'))}${H('KeyW', w('gas'), '', 'gas')}</div>`;
const VIEW = {
  drive: () => TOP() + `<div class="t-left"><div class="t-row">${K('KeyQ', w('il'), AR('l')).replace('<button', '<button class="t-ind"')}${K('KeyE', w('ir'), AR('r')).replace('<button', '<button class="t-ind"')}</div>${STEER()}</div><div class="t-right"><div class="t-doors"></div><div class="t-row">${K('KeyF', w('door'))}${K('KeyH', w('horn'))}</div>${PEDAL()}</div>`,
  em: () => TOP() + `<div class="t-left"><div class="t-row">${K('KeyQ', w('il'), AR('l')).replace('<button', '<button class="t-ind"')}${K('KeyE', w('ir'), AR('r')).replace('<button', '<button class="t-ind"')}</div>${STEER()}</div><div class="t-right"><div class="t-row">${H('KeyY', w('horn2'))}${H('KeyH', w('horn'))}</div><div class="t-row">${K('KeyB', w('blue'))}${K('KeyV', w('siren'))}</div>${polc() ? `<div class="t-row t-pat">${K('KeyR', w('patrol'))}</div>` : ''}${PEDAL()}</div>`,
  tram: () => TOP() + `<div class="t-left"><div class="t-row">${K('KeyF', w('door'))}${H('KeyB', w('bell'))}</div><div class="t-row t-cap">${K('Minus', w('cap') + ' −', '−')}<span>${w('cap')}<b>${GAME.tc && GAME.tc.cap || '–'}</b></span>${K('Equal', w('cap') + ' +', '+')}</div></div><div class="t-right"><div class="t-row">${H('KeyH', w('horn'))}</div>${PEDAL()}</div>`,
  fly: () => TOP() + `<div class="t-left"><div class="t-cross">${H('KeyW', '↑', AR('u'))}${H('KeyA', '←', AR('l'))}${H('KeyD', '→', AR('r'))}${H('KeyS', '↓', AR('d'))}</div></div><div class="t-right"><div class="t-pedal">${H('KeyQ', w('down'))}${H('KeyE', w('up'))}</div></div>`,
  ride: () => TOP()
};
const MORE = { drive: ['sign KeyY', 'lights KeyL', 'sal KeyK', 'haz KeyX', 'wip KeyO', 'radio KeyN', 'navi KeyZ', 'sky KeyJ', 'snd KeyM', 'road KeyT'], em: ['lights KeyL', 'sal KeyK', 'haz KeyX', 'door KeyF', 'radio KeyN', 'navi KeyZ', 'sky KeyJ', 'snd KeyM', 'road KeyT'], tram: ['sign KeyY', 'on Digit0', 'rev KeyT', 'panto KeyI', 'park KeyR', 'lights KeyL', 'sal KeyK', 'wip KeyO', 'radio KeyN', 'map KeyZ', 'sky KeyJ', 'snd KeyM'], ride: ['next KeyN', 'radio KeyR', 'map KeyZ', 'time KeyT', 'sky KeyJ', 'wip KeyO', 'snd KeyM'], fly: ['map KeyZ', 'time KeyT', 'sky KeyJ', 'radio KeyR', 'snd KeyM'] };
let size = load('lux3d-btn', 'm'), was = '';
function more() {
  const m = mode(), pick = (n, cur, L) => `<div class="t-pick"><span>${w(n)}</span><div>${L.map(k => `<button data-set="${n} ${k}" class="${k === cur ? 'on' : ''}" aria-pressed="${k === cur}">${w(k)}</button>`).join('')}</div></div>`, alone = navigator.standalone || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;
  sheet.innerHTML = `<div class="t-box"><div class="t-grid">${[...(GAME.player && GAME.player.m.t.taxi ? ['lamp KeyB'] : []), ...(MORE[m] || []).filter(q => m !== 'drive' || q !== 'sign KeyY' || !GAME.player.m.em)].map(q => q.split(' ')).map(([k, c]) => `<button data-key="${c}">${w(k)}</button>`).join('')}</div>${pick('pic', pic, ['auto', 'fast', 'nice'])}${pick('size', size, ['s', 'm', 'l'])}${m === 'drive' || m === 'em' ? `<p>${w('rev1')}</p>` : ''}${alone ? '' : `<p>${w('home')}</p>`}<button class="primary" data-do="close">${w('close')}</button></div>`;
}
sheet.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) { if (e.target === sheet) sheet.hidden = true; return; } if (b.dataset.do) { sheet.hidden = true; return; } if (b.dataset.key) { if (b.dataset.key === 'KeyZ') sheet.hidden = true; tap(b.dataset.key); return; }
  const [n, k] = b.dataset.set.split(' '); if (n === 'size') { size = k; save('lux3d-btn', k); root.dataset.btn = k; } else { pic = k; save('lux3d-pic', k); bad = -1; good = 0; apply(k === 'nice' ? 0 : k === 'fast' ? 3 : 1); } more();
}); root.dataset.btn = size;

/* ---------- «Город»: слева разделы, справа один раздел во всю ширину ---------- */
const city = document.createElement('nav'); city.id = 'ctabs'; $('menu').append(city); let part = 'go', sub = false;
function tabs() {
  const s = !$('drive-box').hidden || !$('job-box').hidden; if (s && !sub) part = 'go'; sub = s; $('menu').dataset.part = part; const k = LANG + part; if (city.dataset.k === k) return; city.dataset.k = k; $('places-box').open = true;
  city.innerHTML = ['go', 'places', 'ride', 'set'].map(p => `<button data-part="${p}" class="${p === part ? 'on' : ''}"${p === part ? ' aria-current="page"' : ''}>${w('c' + p)}</button>`).join('');
}
city.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; part = b.dataset.part; if (part === 'go') $('drive-box').hidden = $('job-box').hidden = true; sub = !$('drive-box').hidden || !$('job-box').hidden; tabs(); });

/* ---------- раз в пятую долю секунды: какие кнопки нужны и как держат телефон ---------- */
let stopped = false, ready = false, n = 0;
function check() {
  const up = innerHeight > innerWidth * 1.02, typing = /INPUT/.test((document.activeElement || {}).tagName || ''); if (turn.hidden === (up && !typing)) { turn.hidden = !(up && !typing); if (!turn.hidden) { turn.innerHTML = `<div><i></i><h2>${w('turn')}</h2><p>${w('turnD')}</p></div>`; free(); if (!GAME.paused && GAME.mode !== 'menu') { GAME.pause(true); stopped = true; } } else if (stopped) { stopped = false; GAME.pause(false); } }
  if (!$('menu').hidden) tabs(); if (!GAME.r || !GAME.last) return; if (!ready) { ready = true; SIDE = [...CITY.tiles.values()].length ? tileSide() : 0; apply(lv); } if (++n % 5 === 0) { crowd(); if (SIDE) forget(); }
  { const p = GAME.player, L = ui.querySelectorAll('.t-ind'); if (p && L.length) L.forEach((b, i) => b.classList.toggle('on', !!p.haz || p.ind === (i ? -1 : 1))); }
  { const b = ui.querySelector('.t-pat button'); if (b) b.classList.toggle('on', CALLS.onPatrol()); }
  { const d = ui.querySelector('.t-doors'); if (d && typeof DOORS !== 'undefined') DOORS.paint(d); }
  const m = !$('hud').hidden && $('bigmap').hidden && !GAME.paused ? mode() : '', s = m + LANG + (GAME.view === 1) + polc() + (m === 'tram' ? GAME.tc.cap || 0 : ''); if (s !== was) { was = s; free(); sheet.hidden = true; ui.hidden = !m; root.dataset.play = m; if (m) ui.innerHTML = VIEW[m](); }
}
/* сторона квадрата города: берём из самого города, чтобы не хранить число дважды */
const tileSide = () => typeof TILE === 'number' ? TILE : 0;
document.body.append(ui, sheet, turn); setInterval(check, 200); addEventListener('resize', check); check();
/* после поворота iPhone сообщает новый размер с опозданием и может сдвинуть страницу: возвращаем её на место и меряем ещё раз */
addEventListener('orientationchange', () => { for (const t of [100, 400, 1000]) setTimeout(() => { scrollTo(0, 0); if (GAME.r) GAME.size(); check(); }, t); });
/* Safari: без масштабирования двумя пальцами и меню по долгому нажатию; звук включается только на отпускании пальца */
for (const g of ['gesturestart', 'dblclick', 'contextmenu']) document.addEventListener(g, e => e.preventDefault(), { passive: false }); addEventListener('touchend', () => { if (GAME.sndOn) GAME.snd('start'); }, { passive: true });
window.TOUCH = { get level() { return lv; }, get far() { return cap; }, apply, measure, forget };
})();
