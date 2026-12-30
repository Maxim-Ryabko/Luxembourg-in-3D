/* Контроллер PS5 и другие геймпады. Руль и педали уходят в GAME.pad (плавно), остальное нажимает обычные клавиши игры. */
(() => {
const $ = id => document.getElementById(id), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), v3 = $('view');
let no = -1, sat = false, on = false, prev = [], was = '', cur = null, at = null, scopeWas = null, pick = false, nav = { d: '', t: 0 }, last = 0, idle = 0, looked = false, bump = 0, helpOwn = '', helpWas = null;
const down = {}, vis = e => !!e && !e.closest('[hidden]') && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
GAME.pad = null;

/* ---- чтение контроллера ---- */
const dead = (x, y, k = .1) => { const l = Math.hypot(x, y); if (l < k) return [0, 0]; const m = Math.min(1, (l - k) / (1 - k)) / l; return [x * m, y * m]; };
function raw() {
  let L = []; try { L = [...navigator.getGamepads()].filter(g => g && g.connected && g.buttons.length > 9); } catch (e) { return null; } if (!L.length) return null;
  const g = L.find(q => q.buttons.some(b => b.pressed) || Math.abs(q.axes[0]) > .4) || L.find(q => q.index === raw.i) || L[0]; raw.i = g.index; let b = g.buttons.map(x => x.value > 0 ? x.value : x.pressed ? 1 : 0), a = [...g.axes];
  if (g.mapping !== 'standard' && /054c|dualsense|wireless controller/i.test(g.id)) { const h = a.length > 9 ? a[9] : 9, d = h > 1.05 || h < -1.05 ? -1 : Math.round((h + 1) * 3.5), n = b, D = (...k) => k.includes(d) ? 1 : 0; b = [n[1], n[2], n[0], n[3], n[4], n[5], n[6], n[7], n[8], n[9], n[10], n[11], D(7, 0, 1), D(3, 4, 5), D(5, 6, 7), D(1, 2, 3), n[12], n[13]].map(x => x || 0); a = [a[0], a[1], a[2], a.length > 5 ? a[5] : a[3]]; }
  return { b, a: a.slice(0, 4).map(x => x || 0) };
}

/* ---- клавиши ---- */
const send = (t, c) => (document.activeElement && document.activeElement.tagName === 'INPUT' ? document.body : document.activeElement || document.body).dispatchEvent(new KeyboardEvent(t, { code: c, key: c.replace(/^Key/, ''), bubbles: true, cancelable: true }));
const tap = c => { send('keydown', c); send('keyup', c); }, hold = (c, v) => { if (!!down[c] === !!v) return; down[c] = !!v; send(v ? 'keydown' : 'keyup', c); };
const drop = () => { for (const c in down) hold(c, false); if (GAME.pad) GAME.pad = { steer: 0, gas: 0, brk: 0 }; grab(0, 0); };

/* ---- где мы ---- */
/* предложенный вызов — не меню: руль и педали работают, ✕ принимает, ○ надо подержать, чтобы отказаться */
const pol = () => em() && GAME.player.m.t.pol, ask = () => typeof CALLS !== 'undefined' && !!CALLS.ask;
function scope() { for (const id of ['lang-first', 'pause', 'navi-pick', 'garage', 'shift', 'mission', 'menu']) { const e = $(id); if (vis(e) && (id !== 'shift' && id !== 'mission' || e.querySelector('button')) && !(id === 'mission' && ask())) return e; } return null; }
function where() { if (vis($('load'))) return 'none'; if (vis($('bigmap'))) return 'map'; if (scope() || pick) return 'menu'; return GAME.mode === 'fly' ? 'fly' : GAME.player ? 'drive' : GAME.tc && GAME.ride && GAME.ride.me ? 'tram' : GAME.mode === 'ride' ? 'ride' : 'menu'; }
const cabin = () => GAME.view === 1 && window.TRAM && TRAM.cab && TRAM.cab.active, em = () => GAME.player && GAME.player.m.em && !GAME.player.m.car;
const bus = () => typeof BUSCAB !== 'undefined' && BUSCAB.on(), seat = w => w === 'tram' ? !!cabin() : w === 'drive' && bus(); /* кабина, где есть что нажимать */
const doors = () => { const C = GAME.tc; if (C.doorL) return 'KeyQ'; if (C.doorR) return 'KeyE'; return ''; };
const MAPS = {
  drive: { 0: 'KeyF', 1: 'KeyH', 3: 'KeyZ', 4: 'KeyQ', 5: 'KeyE', 9: 'Escape', 10: 'KeyO', 11: 'KeyC', 12: 'KeyL', 13: 'KeyK', 14: 'KeyN', 15: 'KeyX' },
  /* спецмашины: на крестовине сирена, мигалки, особый сигнал и патруль (у остальных обычный гудок) */
  em: { 0: 'KeyF', 1: 'KeyH', 3: 'KeyZ', 4: 'KeyQ', 5: 'KeyE', 9: 'Escape', 10: 'KeyL', 11: 'KeyC', 12: 'KeyV', 13: 'KeyB', 14: () => pol() ? 'KeyR' : 'KeyH', 15: 'KeyY' },
  tram: { 0: doors, 3: 'KeyI', 4: 'KeyQ', 5: 'KeyE', 9: 'Escape', 11: 'KeyC', 12: 'Equal', 13: 'Minus', 14: 'KeyN' },
  ride: { 0: 'KeyN', 3: 'KeyZ', 9: 'Escape', 10: 'KeyO', 11: 'KeyC', 14: 'KeyR' }, fly: { 3: 'KeyZ', 9: 'Escape', 14: 'KeyR' }
};

/* ---- меню: рамка ходит по кнопкам ---- */
const SEL = 'button,a[href],input,select,summary', root = () => was === 'map' ? $('bigmap') : scope() || $('hud');
const items = () => [...root().querySelectorAll(SEL)].filter(e => !e.disabled && !e.closest('[inert]') && vis(e) && e.getBoundingClientRect().width > 3);
function mark(e) { if (cur && cur !== e) cur.classList.remove('pad-on'); cur = e; if (!e) return; e.classList.add('pad-on'); e.scrollIntoView({ block: 'nearest', inline: 'nearest' }); const q = e.getBoundingClientRect(); at = { x: q.left + q.width / 2, y: q.top + q.height / 2, id: e.id, t: e.textContent.trim().slice(0, 40) }; }
function keep() {
  if (cur && cur.isConnected && vis(cur) && root().contains(cur)) { if (!cur.classList.contains('pad-on')) cur.classList.add('pad-on'); return; } const L = items(); if (cur) cur.classList.remove('pad-on'); cur = null; if (!L.length) return; let e = null;
  if (at) e = at.id && L.find(x => x.id === at.id) || at.t && L.find(x => x.textContent.trim().slice(0, 40) === at.t) || L.map(x => { const q = x.getBoundingClientRect(); return [Math.hypot(q.left + q.width / 2 - at.x, q.top + q.height / 2 - at.y), x]; }).sort((a, b) => a[0] - b[0])[0][1]; mark(e || L.find(x => x.matches('.g-main')) || L.find(x => x.matches('.primary,.main,.on')) || L[0]);
}
function move(d) {
  keep(); if (!cur) return; const hor = d === 'l' || d === 'r', s = d === 'r' || d === 'd' ? 1 : -1; const say = () => { for (const n of ['input', 'change']) cur.dispatchEvent(new Event(n, { bubbles: true })); };
  if (hor && cur.type === 'range') { cur.value = +cur.value + s * Math.max(+cur.step || 1, (+cur.max - +cur.min) / 20); say(); return; } if (hor && cur.tagName === 'SELECT') { cur.selectedIndex = clamp(cur.selectedIndex + s, 0, cur.options.length - 1); say(); return; }
  const a = cur.getBoundingClientRect(); let best = null, bv = 1e9; for (const e of items()) { if (e === cur) continue; const q = e.getBoundingClientRect(), c0 = hor ? a.left + a.right : a.top + a.bottom, c1 = hor ? q.left + q.right : q.top + q.bottom; if ((c1 - c0) * s < 8) continue; const gap = Math.max(0, hor ? s > 0 ? q.left - a.right : a.left - q.right : s > 0 ? q.top - a.bottom : a.top - q.bottom), side = Math.max(0, hor ? Math.max(q.top - a.bottom, a.top - q.bottom) : Math.max(q.left - a.right, a.left - q.right)), off = Math.abs(hor ? q.top + q.bottom - a.top - a.bottom : q.left + q.right - a.left - a.right) / 2, v = gap + side * 2.6 + off * .25 + (hor && side > 0 ? 160 : 0); if (v < bv) { bv = v; best = e; } } if (best) mark(best);
}
function press() { keep(); if (!cur || cur.type === 'range' || cur.tagName === 'SELECT') return; if (cur.tagName === 'INPUT') { cur.focus(); return; } cur.click(); }
function back() { if (pick) { pick = false; mark(null); return; } const s = scope(); if (!s) return; if (s.id === 'pause') GAME.pause(false); else if (s.id === 'navi-pick') tap('KeyZ'); else if (s.id === 'garage') { if (!(GARAGE.shut && GARAGE.shut())) GARAGE.close(); } else if (s.id === 'menu') for (const id of ['job-box', 'drive-box']) if (vis($(id))) { $(id).hidden = true; at = null; mark(null); $('menu').scrollTop = 0; break; } }
function roll(y) { let e = cur; while (e && e !== document.body) { if (e.scrollHeight > e.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(e).overflowY)) { e.scrollTop += y; return; } e = e.parentElement; } scrollBy(0, y); }

/* ---- подсказки ---- */
const W = {
  en: { sel: '✕ select   ○ back   right stick: scroll', pick: '✕ press   ○ back to driving', cur: '✕ press   ○ hide the pointer   right stick: move', map: '✕ go there   ○ close the map   right stick: pointer', drive: [['R2 L2', 'drive and brake'], ['Left stick', 'steer'], ['□', 'emergency brake'], ['✕', 'doors'], ['L1 R1', 'indicators'], ['○', 'horn'], ['△', 'navigator'], ['↑ ↓', 'lights, saloon lights'], ['→', 'hazard lights'], ['←', 'radio'], ['L3', 'wipers'], ['R3', 'camera'], ['Create', 'screen buttons']], em: [['R2 L2', 'drive and brake'], ['Left stick', 'steer'], ['□', 'emergency brake'], ['↑', 'siren'], ['↓', 'blue lights'], ['→', 'special horn'], ['←', 'horn|patrol'], ['△', 'navigator'], ['✕', 'doors'], ['L1 R1', 'indicators'], ['○', 'horn'], ['L3', 'lights'], ['R3', 'camera'], ['Create', 'screen buttons']], tram: [['R2 L2', 'lever: power and brake'], ['□', 'neutral'], ['L3 + R3', 'emergency brake'], ['↑ ↓', 'speed limit'], ['L1 R1', 'left, right doors'], ['✕', 'close doors'], ['○', 'bell'], ['→', 'horn'], ['△', 'pantograph'], ['R3', 'camera'], ['Touchpad', 'pointer in the cab']], ride: [['R3', 'driver’s seat, inside, outside'], ['✕', 'next vehicle'], ['Right stick', 'look around'], ['←', 'radio'], ['△', 'map']], fly: [['Left stick', 'fly'], ['Right stick', 'look around'], ['R2 L2', 'up and down'], ['✕', 'faster'], ['△', 'map']] },
  lb: { sel: '✕ wielen   ○ zréck   riete Stick: scrollen', pick: '✕ drécken   ○ zréck', cur: '✕ drécken   ○ Zeiger ewech   riete Stick: beweegen', map: '✕ dohinner   ○ Kaart zou   riete Stick: Zeiger', drive: [['R2 L2', 'Gas a Brems'], ['Lénke Stick', 'steieren'], ['□', 'Noutbrems'], ['✕', 'Dieren'], ['L1 R1', 'Blinker'], ['○', 'Hupp'], ['△', 'Navigatioun'], ['↑ ↓', 'Luucht, Luucht am Bus'], ['→', 'Warnblinker'], ['←', 'Radio'], ['L3', 'Wëscher'], ['R3', 'Kamera'], ['Create', 'Knäppercher um Ecran']], em: [['R2 L2', 'Gas a Brems'], ['Lénke Stick', 'steieren'], ['□', 'Noutbrems'], ['↑', 'Sireen'], ['↓', 'Bloliicht'], ['→', 'speziell Hupp'], ['←', 'Hupp|Patrull'], ['△', 'Navigatioun'], ['✕', 'Dieren'], ['L1 R1', 'Blinker'], ['○', 'Hupp'], ['L3', 'Luucht'], ['R3', 'Kamera'], ['Create', 'Knäppercher um Ecran']], tram: [['R2 L2', 'Hiewel: Traktioun a Brems'], ['□', 'neutral'], ['L3 + R3', 'Noutbrems'], ['↑ ↓', 'Vitesslimitt'], ['L1 R1', 'Diere lénks, riets'], ['✕', 'Dieren zou'], ['○', 'Klack'], ['→', 'Hupp'], ['△', 'Pantograph'], ['R3', 'Kamera'], ['Touchpad', 'Zeiger an der Kabinn']], ride: [['R3', 'Chauffeursplaz, dobannen, dobaussen'], ['✕', 'nächst Gefier'], ['Riete Stick', 'ronderëm kucken'], ['←', 'Radio'], ['△', 'Kaart']], fly: [['Lénke Stick', 'fléien'], ['Riete Stick', 'ronderëm kucken'], ['R2 L2', 'erop an erof'], ['✕', 'méi séier'], ['△', 'Kaart']] },
  ru: { sel: '✕ выбрать   ○ назад   правый стик — листать', pick: '✕ нажать   ○ назад к управлению', cur: '✕ нажать   ○ убрать курсор   правый стик — вести', map: '✕ перейти сюда   ○ закрыть карту   правый стик — курсор', drive: [['R2 L2', 'газ и тормоз'], ['Левый стик', 'руль'], ['□', 'экстренный тормоз'], ['✕', 'двери'], ['L1 R1', 'поворотники'], ['○', 'гудок'], ['△', 'навигатор'], ['↑ ↓', 'фары, свет в салоне'], ['→', 'аварийка'], ['←', 'радио'], ['L3', 'дворники'], ['R3', 'камера'], ['Create', 'кнопки на экране']], em: [['R2 L2', 'газ и тормоз'], ['Левый стик', 'руль'], ['□', 'экстренный тормоз'], ['↑', 'сирена'], ['↓', 'мигалки'], ['→', 'особый сигнал'], ['←', 'гудок|патруль'], ['△', 'навигатор'], ['✕', 'двери'], ['L1 R1', 'поворотники'], ['○', 'гудок'], ['L3', 'свет'], ['R3', 'камера'], ['Create', 'кнопки на экране']], tram: [['R2 L2', 'рычаг: ход и тормоз'], ['□', 'ноль'], ['L3 + R3', 'экстренный тормоз'], ['↑ ↓', 'предел скорости'], ['L1 R1', 'двери слева, справа'], ['✕', 'закрыть двери'], ['○', 'звонок'], ['→', 'гудок'], ['△', 'пантограф'], ['R3', 'камера'], ['Тачпад', 'курсор в кабине']], ride: [['R3', 'место водителя, салон, снаружи'], ['✕', 'следующая машина'], ['Правый стик', 'осмотреться'], ['←', 'радио'], ['△', 'карта']], fly: [['Левый стик', 'лететь'], ['Правый стик', 'осмотреться'], ['R2 L2', 'выше и ниже'], ['✕', 'быстрее'], ['△', 'карта']] }
};
const say = () => W[typeof LANG === 'string' && W[LANG] ? LANG : 'en'], bar = document.createElement('div'), dot = document.createElement('div'), css = document.createElement('style'); bar.id = 'padBar'; dot.id = 'padDot'; dot.hidden = true;
css.textContent = `.pad-on{outline:4px solid #ffb52e!important;outline-offset:2px!important;box-shadow:0 0 0 7px rgba(0,0,0,.45)!important}#padBar{position:fixed;left:50%;bottom:8px;transform:translateX(-50%);z-index:90;padding:6px 14px;border-radius:9px;background:rgba(16,28,34,.88);color:#fff;font:600 15px system-ui,sans-serif;white-space:pre;pointer-events:none;display:none}#padBar.on{display:block}#padBar.top{bottom:auto;top:10px;left:62%}@media(max-width:700px){#padBar{font-size:12px}}
#padDot{position:fixed;left:-7px;top:-7px;width:14px;height:14px;box-sizing:border-box;border-radius:50%;z-index:91;pointer-events:none;background:#fff;border:2px solid #10151f;box-shadow:0 0 0 1.5px rgba(255,255,255,.75)}#padDot[hidden]{display:none}#padDot.hot{background:#ffd23f;box-shadow:0 0 0 4px rgba(255,210,63,.6)}`; document.head.append(css); document.body.append(bar, dot);
const note = t => { if (bar.textContent !== t) bar.textContent = t; bar.classList.toggle('on', !!t); };
function label(w) { const h = $('help'); if (!h) return; if (on && helpOwn && h.innerHTML !== helpOwn) { helpWas = null; helpOwn = ''; } const L = on && (say()[w === 'drive' && em() ? 'em' : w]); if (!Array.isArray(L)) return; const s = L.map(q => `<kbd>${q[0]}</kbd> ${q[1].split('|')[pol() && q[1].includes('|') ? 1 : 0]}`).join(', '); if (label.s === s && helpOwn) return; if (helpWas === null) helpWas = h.innerHTML; label.s = s; h.innerHTML = s; helpOwn = h.innerHTML; }
function wake() { if (on) return; on = true; document.body.classList.add('pad'); if (GAME.wake) GAME.wake(); }
function sleep() { if (!on) return; drop(); on = sat = false; GAME.pad = null; pick = false; document.body.classList.remove('pad'); cursor(false); mark(null); note(''); const h = $('help'); if (h && helpOwn && h.innerHTML === helpOwn && helpWas !== null) h.innerHTML = helpWas; helpOwn = ''; helpWas = null; }
function rumble(s, ms) { try { const g = [...navigator.getGamepads()].find(q => q && q.index === raw.i), v = g && g.vibrationActuator; if (v && v.playEffect) v.playEffect('dual-rumble', { duration: ms, strongMagnitude: s, weakMagnitude: s * .7 }).catch(() => 0); } catch (e) { /* без вибрации */ } }

/* ---- указатель: поддельное касание холста ---- */
function poke(e, n, x, y, id) { const own = Object.prototype.hasOwnProperty.call(e, 'setPointerCapture'); if (!own) e.setPointerCapture = () => 0; try { e.dispatchEvent(new PointerEvent(n, { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: id, pointerType: 'mouse', isPrimary: true, button: n === 'pointermove' ? -1 : 0, buttons: n === 'pointerup' ? 0 : 1 })); } finally { if (!own) delete e.setPointerCapture; } }
/* голова в кабине трамвая: пульт сам водит взгляд за касанием мимо кнопок, поэтому тянем за точку вне экрана */
const G0 = { on: false, x: 0, y: 0 }; function grab(dx, dy) { if (!dx && !dy) { if (G0.on) { G0.on = false; poke(v3, 'pointerup', G0.x, G0.y, 78); } return; } if (!G0.on) { G0.on = true; G0.x = G0.y = -99999; poke(v3, 'pointerdown', G0.x, G0.y, 78); } G0.x += dx; G0.y += dy; poke(v3, 'pointermove', G0.x, G0.y, 78); }
const H = { on: false, x: 0, y: 0, hot: false, t: 0, say: 0, held: null };
function cursor(v) { if (H.on === v) return; if (H.held) { poke(H.held, 'pointerup', H.x, H.y, 77); H.held = null; } H.on = v; dot.hidden = !v; H.hot = false; if (v) { H.x = innerWidth / 2; H.y = innerHeight / 2; /* всегда ровно в центре */ H.t = 0; H.say = performance.now() + 4000; } else { note(''); v3.style.cursor = ''; } }
const under = () => { const e = document.elementFromPoint(H.x, H.y); return e && e.closest(SEL) || e; };
function guide(w, x, y, dt, now, b, hit) {
  const sp = Math.min(innerWidth, innerHeight) * 1.5 * dt * (H.hot && !H.held ? .5 : 1), c = v => Math.sign(v) * Math.abs(v) ** 1.4, nx = H.x + c(x) * sp, ny = H.y + c(y) * sp; H.x = clamp(nx, 8, innerWidth - 8); H.y = clamp(ny, 8, innerHeight - 8);
  if (w !== 'map' && !H.held) grab(nx !== H.x ? x * 500 * dt : 0, ny !== H.y ? y * 500 * dt : 0); const e = under();
  if (H.held) { if (x || y) poke(H.held, 'pointermove', H.x, H.y, 77); if (!b[0]) { poke(H.held, 'pointerup', H.x, H.y, 77); H.held = null; } }
  else if (x || y || now > H.t) { H.t = now + 120; if (e === v3) { poke(v3, 'pointermove', H.x, H.y, 77); H.hot = v3.style.cursor === 'pointer'; } else H.hot = !!e && (e.matches(SEL) || e.id === 'map'); }
  dot.style.transform = `translate(${H.x}px,${H.y}px)`; dot.classList.toggle('hot', H.hot);
  if (hit(0) && e && !H.held) { if (e === v3) { if (w !== 'map' && H.hot) { H.held = v3; poke(v3, 'pointerdown', H.x, H.y, 77); } } else if (e.id === 'map') e.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: H.x, clientY: H.y })); else if (e.matches(SEL)) e.click(); }
  note(w === 'map' ? say().map : now < H.say ? say().cur : '');
}

/* ---- осмотреться ---- */
function look(w, x, y, dt) {
  const O = GAME.orb, F = GAME.fly; if (w === 'fly') { F.yaw -= x * 2.4 * dt; F.pit = clamp(F.pit - y * 1.8 * dt, -1.5, 1.2); return; }
  if (cabin()) { grab(x * 900 * dt, y * 620 * dt); return; } grab(0, 0);
  if (x || y) { idle = 0; looked = true; O.yaw -= x * 5 * dt; if (O.yaw > Math.PI) O.yaw -= Math.PI * 2; if (O.yaw < -Math.PI) O.yaw += Math.PI * 2; O.pit = clamp(O.pit + y * 2.2 * dt, GAME.view ? -.6 : -.02, 1.35); return; }
  if (looked && w === 'drive' && (idle += dt) > .6 && Math.abs(GAME.player.v) > 1) { const q = Math.exp(-3 * dt); O.yaw *= q; O.pit = .28 + (O.pit - .28) * q; if (Math.abs(O.yaw) < .004) { O.yaw = 0; looked = false; } }
}

/* ---- каждый кадр ---- */
function tick(now) {
  requestAnimationFrame(tick); const dt = Math.min(.1, (now - last) / 1000 || 0); last = now; const p = raw(); if (!p) { if (on) { sleep(); prev = []; } return; } const w = where(); if (w === 'none') return;
  const b = p.b.map((v, i) => prev[i] ? v > .18 : v > .28), hit = i => b[i] && !prev[i], [lx, ly] = dead(p.a[0], p.a[1]), [rx, ry] = dead(p.a[2], p.a[3]); if (b.some((v, i) => v && !prev[i]) || lx || ly || rx || ry) wake(); if (!on) { prev = b; return; }
  if (w !== was) { drop(); if (w !== 'tram' && w !== 'drive' && w !== 'menu') sat = false; cursor(w === 'map' || sat && seat(w)); if (w === 'map') { const q = $('map').getBoundingClientRect(); H.x = q.left + q.width / 2; H.y = q.top + q.height / 2; } mark(null); at = null; note(''); bar.classList.remove('top'); was = w; }
  if (w === 'menu') {
    const s = scope(); if (s !== scopeWas) { mark(null); at = null; scopeWas = s; if (pick && s) pick = false; } keep(); let d = b[12] ? 'u' : b[13] ? 'd' : b[14] ? 'l' : b[15] ? 'r' : ''; if (!d && Math.hypot(lx, ly) > .45) d = Math.abs(lx) > Math.abs(ly) ? lx > 0 ? 'r' : 'l' : ly > 0 ? 'd' : 'u';
    if (d !== nav.d) { nav = { d, t: now + 260 }; if (d) move(d); } else if (d && now > nav.t) { nav.t = now + 75; move(d); }
    if (hit(0)) press(); else if (hit(1) || pick && (hit(8) || hit(17))) back(); if (s && s.id === 'garage') { GAME.orb.yaw -= rx * 3 * dt; if (hit(11)) tap('KeyC'); if (hit(2)) tap('KeyF'); } if (ry) roll(ry * 1100 * dt); bar.classList.toggle('top', !!s && s.id === 'garage'); note(pick ? say().pick : say().sel); if (hit(9) && s) { const e = items().find(x => x.matches('.g-main,.primary')); if (e) e.click(); }
  } else if (w === 'map') { const d = hit(12) ? 'u' : hit(13) ? 'd' : hit(14) ? 'l' : hit(15) ? 'r' : ''; if (d) { move(d); if (cur) { H.x = at.x; H.y = at.y; H.t = 0; } } else if (rx || ry || lx || ly) mark(null); guide(w, rx || lx, ry || ly, dt, now, b, hit); if (hit(1) || hit(9) || hit(3)) tap('Escape'); }
  else {
    { const k = seat(w); if (k !== sat) { sat = k; cursor(k); prev = b; return; } } /* сел в кабину трамвая или автобуса — курсор появляется сам, ○ или тачпад его убирает */ const c0 = H.on; if (c0 && !seat(w)) cursor(false); const free = w === 'drive' && !H.hot; /* в автобусе ✕ мимо тумблеров открывает двери */ if (H.on) guide(w, rx, ry, dt, now, b, hit); else look(w, rx, ry, dt);
    if (hit(8) || hit(17)) { if (seat(w)) cursor(!H.on); else { pick = true; at = null; drop(); prev = b; return; } } else if (c0 && hit(1) && !ask()) cursor(false);
    const tr = i => p.b[i] > .04 ? clamp(((p.b[i] - .04) / .62) ** .8, .15, 1) : 0;
    if (w === 'drive') { GAME.pad = { steer: Math.sign(lx) * Math.abs(lx) ** 1.15, gas: tr(7), brk: tr(6) }; hold('Space', b[2]); const q = GAME.player.bump || 0; if (q > bump + .3) rumble(.8, 260); bump = q; }
    else if (w === 'tram') { hold('KeyW', b[7]); hold('KeyS', b[6]); hold('Space', b[10] && b[11]); hold('KeyB', b[1] && !c0); hold('KeyH', b[15]); hold('KeyX', b[2]); }
    else if (w === 'fly') { for (const [c, v] of [['KeyW', ly < -.3], ['KeyS', ly > .3], ['KeyA', lx < -.3], ['KeyD', lx > .3], ['KeyE', b[7]], ['KeyQ', b[6]], ['ShiftLeft', b[0] || b[10]]]) hold(c, v); }
    const q0 = w === 'drive' && ask(); if (q0) { if (hit(0) && !(c0 && H.hot)) CALLS.answer(true); /* курсор на кнопке пульта: ✕ нажимает её, а не принимает вызов */ else if (b[1] && prev[1] !== undefined) { if (hit(1)) no = 0; if (no >= 0 && (no += dt) > .7) { no = -1; CALLS.answer(false); } } else if (prev[1] && no > 0) { no = -1; tap('KeyH'); } } const M = MAPS[w === 'drive' && em() ? 'em' : w]; for (const i in M) if (hit(+i) && !(q0 && +i < 2) && !(c0 && +i < 2 && !(free && +i === 0)) && !(w === 'tram' && +i === 11 && b[10])) { const c = typeof M[i] === 'function' ? M[i]() : M[i]; if (c) tap(c); if (where() !== w) break; } label(w);
  }
  prev = b;
}
for (const n of ['keydown', 'pointerdown', 'mousemove']) addEventListener(n, e => { if (!e.isTrusted || n === 'mousemove' && Math.abs(e.movementX) + Math.abs(e.movementY) < 6) return; if (on) sleep(); }, true);
window.PAD = { get on() { return on; }, get where() { return where(); }, get cur() { return cur; }, get hand() { return H; } }; requestAnimationFrame(tick);
})();
