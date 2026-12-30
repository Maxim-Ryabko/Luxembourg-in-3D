/* Кабина автобуса: рамы окон, козырёк, приборная доска; маршрутное табло справа; рабочие зеркала слева и справа.
   Всё это видно только из кабины. Зеркала — это второй и третий взгляд на город, поэтому рисуются маленькими, близко и по очереди. */
const CABIN = (() => {
'use strict';
const W = {
  en: { h: 'Mirrors in the bus cab', both: 'Both', left: 'Left only', right: 'Right only', off: 'Off', next: 'Next stop', at: 'At the stop', dest: 'To', ok: 'On time', late: 'Late', early: 'Early', free: 'Free drive', noline: 'No line' },
  lb: { h: 'Spigelen an der Buskabinn', both: 'Béid', left: 'Nëmme lénks', right: 'Nëmme riets', off: 'Aus', next: 'Nächsten Arrêt', at: 'Um Arrêt', dest: 'Richtung', ok: 'Pénktlech', late: 'Ze spéit', early: 'Ze fréi', free: 'Fräi Faart', noline: 'Keng Linn' },
  ru: { h: 'Зеркала в кабине автобуса', both: 'Оба', left: 'Только левое', right: 'Только правое', off: 'Без зеркал', next: 'Следующая остановка', at: 'Остановка', dest: 'Куда', ok: 'Вовремя', late: 'Опоздание', early: 'Раньше', free: 'Свободная езда', noline: 'Без линии' }
}, w = k => (W[LANG] || W.en)[k], KEYS = ['both', 'left', 'right', 'off'];
let want = 'both'; try { const s = localStorage.getItem('lux3d-mirrors'); if (KEYS.includes(s)) want = s; } catch (e) { }
const phone = () => document.documentElement.classList.contains('phone'), FOV = 66, PW = .3, PH = .5;

/* ---------- выбор в меню ---------- */
let lang = '';
function menu() {
  const L = $('langs'); if (!L || lang === LANG + want) return; lang = LANG + want; let c = $('mirrors'); if (!c) { const h = document.createElement('h2'); h.id = 'mirrors-h'; c = document.createElement('div'); c.id = 'mirrors'; c.className = 'chips'; L.previousElementSibling.before(h, c); }
  $('mirrors-h').textContent = w('h'); c.textContent = ''; for (const k of KEYS) { const b = document.createElement('button'); b.textContent = w(k); b.className = k === want ? 'on' : ''; b.setAttribute('aria-pressed', k === want); b.onclick = () => set(k); c.append(b); }
}
function set(k) { if (!KEYS.includes(k)) return; want = k; try { localStorage.setItem('lux3d-mirrors', k); } catch (e) { } menu(); }

/* ---------- то, что вокруг водителя ---------- */
const geos = {};
function cabGeo(z1) {
  if (geos[z1]) return geos[z1]; const B = new Buf(), dk = rgb('#23292d'), md = rgb('#343c41'), lt = rgb('#4a545a'), bk = rgb('#14181a'), ye = rgb('#f0c21e'), gr = rgb('#c4c8c4');
  B.box(0, 1.165, z1 - .4, 2.36, .05, .44, md); B.box(0, 1.13, z1 - .63, 2.36, .1, .03, dk); B.box(0, 1.19, z1 - .625, 2.36, .012, .02, lt); for (const x of [-.95, -.55, .02, 1.02]) for (let i = 0; i < 4; i++) B.box(x, 1.193, z1 - .33 - i * .035, .26, .006, .016, bk);
  B.box(.62, 1.535, z1 - .7, .43, .022, .15, dk); for (const s of [-1, 1]) B.box(.62 + s * .208, 1.44, z1 - .69, .02, .2, .12, dk);
  /* левый борт: подоконник, стойка, верх окна */
  B.box(1.2, .8, z1 - 1.55, .07, .74, 2.1, md); B.box(1.17, 1.185, z1 - 1.55, .14, .04, 2.1, dk); B.box(1.13, .98, z1 - 1.5, .05, .06, .6, lt); B.beam([1.225, 1.15, z1 - .72], [1.18, 2.62, z1 - .92], .055, bk); B.beam([1.17, 2.5, z1 - .92], [1.17, 2.5, z1 - 2.5], .08, bk); B.beam([1.21, 1.18, z1 - 2.02], [1.17, 2.55, z1 - 2.02], .07, bk); B.box(1.185, 1.72, z1 - 1.46, .02, .035, 1.1, bk);
  /* верх: балка, козырёк от солнца, салонное зеркало */
  B.box(0, 2.52, z1 - .52, 2.36, .17, .07, dk); B.box(0, 2.62, z1 - .85, 2.3, .03, .7, gr); B.box(.62, 2.375, z1 - .6, .86, .13, .014, lt); B.box(.62, 2.305, z1 - .6, .88, .02, .024, bk); for (const s of [-1, 1]) B.beam([.62 + s * .38, 2.46, z1 - .58], [.62 + s * .38, 2.32, z1 - .6], .012, bk);
  B.box(-.12, 2.37, z1 - .62, .36, .13, .03, bk); B.box(-.12, 2.37, z1 - .637, .33, .105, .004, rgb('#9db0ba')); B.beam([-.12, 2.44, z1 - .6], [-.12, 2.52, z1 - .55], .02, bk);
  /* перегородка между водителем и салоном */
  B.box(.02, .78, z1 - 1.55, .04, .8, .8, md); B.box(.02, 1.2, z1 - 1.55, .05, .04, .84, ye); B.beam([.02, 1.18, z1 - 1.95], [.02, 2.58, z1 - 1.95], .04, ye); B.box(1.02, .75, z1 - 1.5, .2, .5, .45, dk);
  const g = B.geo(); g.userData.keep = true; return geos[z1] = g;
}

/* ---------- маршрутное табло ---------- */
const TW = 640, TH = 400; let cv = null, tx = null, seen = '';
function board() { cv = document.createElement('canvas'); cv.width = TW; cv.height = TH; tx = new T3.CanvasTexture(cv); tx.colorSpace = T3.SRGBColorSpace; tx.anisotropy = 8; }
const mmss = q => (q / 60 | 0) + ':' + String(q % 60).padStart(2, '0');
/* late — секунды: больше нуля опаздываем. Счёт тот же, что в строке рейса: с учётом пути до остановки */
function trip() {
  const R = JOB.run, b = GAME.ride; if (GAME.player && R && !R.over) { const d = Math.max(0, R.dist || 0); return { ref: R.r.ref, col: R.r.col, dest: R.r.b, stop: R.r.stops[R.next][1], here: !!R.here, dist: d, late: Math.round(R.T - R.A[R.next] + d / 8) }; }
  if (!GAME.player && b && b.r) { const q = TIMES.cab(b), end = b.stop < 0; return { ref: b.r.ref, col: b.r.col, dest: b.r.b, stop: end ? b.r.b : b.r.stops[b.stop][1], here: b.wait > 0, dist: Math.max(0, (end ? b.r.n - 1 : b.r.stops[b.stop][0]) * b.r.ds - b.s), late: q.late }; } return null;
}
function paint() {
  const T = trip(), hm = TIMES.hm(TIMES.clock).slice(0, 5), street = $('street') ? $('street').textContent : '', d = T ? T.dist >= 1000 ? (T.dist / 1000).toFixed(1).replace('.', LANG === 'ru' ? ',' : '.') + (LANG === 'ru' ? ' км' : ' km') : Math.round(T.dist / 5) * 5 + (LANG === 'ru' ? ' м' : ' m') : '', q = T ? Math.abs(T.late) : 0, st = !T ? 0 : q < 30 ? 0 : T.late > 0 ? 1 : -1, s = [LANG, hm, street, T && [T.ref, T.dest, T.stop, T.here, d, st, st ? mmss(q) : '', Math.round(Math.min(1, T.dist / 400) * 60)].join()].join('|'); if (s === seen) return; seen = s;
  const g = cv.getContext('2d'), F = ' Barlow, "PT Sans Narrow", system-ui, sans-serif', put = (x, a, y, px, col, al = 'left', max = 600, wt = 700) => { g.font = wt + ' ' + px + 'px' + F; const m = g.measureText(x).width, k = Math.min(1, max / m); g.save(); g.translate(a, y); g.scale(k, 1); g.textAlign = al; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(x, 0, 0); g.restore(); };
  g.fillStyle = '#0b1420'; g.fillRect(0, 0, TW, TH); g.fillStyle = '#16263a'; g.fillRect(0, 0, TW, 84);
  if (!T) { put(w('free'), 24, 43, 40, '#e9f1f8', 'left', 420); put(hm, TW - 24, 43, 46, '#e9f1f8', 'right', 160); put(w('noline'), 24, 140, 30, '#8fa6bb', 'left', 590, 600); put(street || '–', 24, 226, 68, '#ffffff', 'left', 592); g.fillStyle = '#22364d'; g.fillRect(24, 330, TW - 48, 8); }
  else {
    g.fillStyle = T.col; g.beginPath(); g.roundRect(18, 12, 112, 60, 10); g.fill(); put(T.ref, 74, 44, 46, '#fff', 'center', 98); put('→ ' + T.dest.split(', ').pop(), 148, 44, 36, '#e9f1f8', 'left', 340); put(hm, TW - 20, 43, 42, '#e9f1f8', 'right', 130);
    put(w(T.here ? 'at' : 'next'), 24, 116, 28, '#8fa6bb', 'left', 590, 600); put(T.stop, 24, 172, 60, '#fff', 'left', 592);
    put(T.here ? '0' + d.replace(/^[\d.,]+/, '').replace(/к?м|k?m/, LANG === 'ru' ? 'м' : 'm') : d, 24, 262, 84, T.here ? '#59d38c' : '#7fd0ff', 'left', 300); g.fillStyle = '#22364d'; g.fillRect(24, 318, 290, 10); g.fillStyle = T.here ? '#59d38c' : '#7fd0ff'; g.fillRect(24, 318, 290 * (1 - Math.min(1, T.dist / 400)), 10);
    const c = st === 0 ? '#1f7a4d' : st > 0 ? '#c2412d' : '#b07a12'; g.fillStyle = c; g.beginPath(); g.roundRect(346, 218, 270, 156, 14); g.fill(); if (st) { put(w(st > 0 ? 'late' : 'early'), 481, 252, 32, '#fff', 'center', 240, 600); put((st > 0 ? '+' : '−') + mmss(q), 481, 322, 82, '#fff', 'center', 240); } else put(w('ok'), 481, 298, 52, '#fff', 'center', 240);
  } tx.needsUpdate = true;
}

/* ---------- зеркала ---------- */
const mir = {}, rc = new T3.PerspectiveCamera(48, PW / PH, .12, 160), p1 = new T3.Vector3(), p2 = new T3.Vector3(), clr = new T3.Color(), old = new T3.Color(); let frameG = null, turn = 0, next = 0, avg = 16, lastT = 0, cost = 0;
function glass(s) {
  const ph = phone(), rt = new T3.WebGLRenderTarget(ph ? 168 : 300, ph ? 280 : 500, { samples: ph ? 0 : 4 }), G = new T3.Group(); rt.isXRRenderTarget = true; rt.texture.colorSpace = T3.SRGBColorSpace; rt.texture.internalFormat = 'RGBA8'; /* так зеркало рисуется теми же программами, что и экран: иначе каждый материал собирался бы второй раз */
  if (!frameG) { const B = new Buf(), k = rgb('#1a1f22'), e = rgb('#0d1012'); for (const q of [-1, 1]) { B.box(q * (PW / 2 + .014), 0, .02, .028, PH + .056, .09, k); B.box(0, q * (PH / 2 + .014), .02, PW + .056, .028, .09, k); } B.box(0, 0, .055, PW + .05, PH + .05, .03, e); B.beam([0, PH / 2, .03], [0, PH / 2 + .22, -.02], .045, k); frameG = B.geo(); frameG.userData.keep = true; }
  G.add(new T3.Mesh(frameG, CITY.mat.solid)); const pg = new T3.PlaneGeometry(PW, PH), uv = pg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i)); /* отражение: лево и право меняются местами */ pg.rotateY(Math.PI); const o = new T3.Mesh(pg, new T3.ShaderMaterial({ uniforms: { map: { value: rt.texture } }, vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform sampler2D map; varying vec2 vU; void main() { gl_FragColor = vec4(texture2D(map, vU).rgb * vec3(.92, .95, .96), 1.); }' })); G.add(o); return { s, rt, G, fresh: false };
}
const has = s => want === 'both' || want === (s > 0 ? 'left' : 'right');
/* зеркало смотрит назад вдоль борта и немного наружу */
function look(M, m) {
  const R = GAME.r, S = GAME.s, up = m.sus && m.sus !== m.body ? m.sus : m.body, z = m.t.fo, f = S.fog, n0 = f.near, f0 = f.far, au = R.shadowMap.autoUpdate, nu = R.shadowMap.needsUpdate, t0 = performance.now(); up.updateWorldMatrix(true, false); p1.set(M.s * 1.52, 2.14, z - .02).applyMatrix4(up.matrixWorld); p2.set(M.s * 3, .95, z - 10).applyMatrix4(up.matrixWorld); rc.position.copy(p1); rc.lookAt(p2); rc.updateMatrixWorld();
  const hid = [cur.G, SKY.rain, SKY.flakes, typeof BUSCAB !== 'undefined' && BUSCAB.cur && BUSCAB.cur.G].filter(o => o && o.visible); for (const o of hid) o.visible = false; const far = phone() ? 95 : 158; if (rc.far !== far + 2) { rc.far = far + 2; rc.updateProjectionMatrix(); } f.near = Math.min(n0, far * .45); f.far = Math.min(f0, far); R.shadowMap.autoUpdate = false; R.shadowMap.needsUpdate = false; R.getClearColor(old); const a = R.getClearAlpha(); const bg = S.background; clr.copy(SKY.U.uHor.value).lerp(SKY.U.uZen.value, .35).convertLinearToSRGB(); /* купол неба дальше, чем видит зеркало: берём его цвет */ R.setClearColor(clr, 1); S.background = clr;
  try { R.setRenderTarget(M.rt); R.clear(); R.render(S, rc); M.fresh = true; } finally { S.background = bg; R.setRenderTarget(null); R.setClearColor(old, a); f.near = n0; f.far = f0; R.shadowMap.autoUpdate = au; R.shadowMap.needsUpdate = nu; for (const o of hid) o.visible = true; } cost = cost * .9 + (performance.now() - t0) * .1;
}

/* ---------- каждый кадр ---------- */
const root = document.documentElement.classList; { const css = document.createElement('style'); css.textContent = 'html.cabin:not(.buscab):not(.phone) #hud #mini { right: auto; left: 1rem; bottom: 9rem; width: 10.5rem; height: 10.5rem; }'; document.head.append(css); } /* пассажиром: карта слева, чтобы не закрывала табло */
let cur = null, on = false, bt = 0, lens = false;
const who = () => { if (GAME.view !== 1 || GAME.mode === 'fly' || GAME.mode === 'menu' || typeof GARAGE !== 'undefined' && GARAGE.on) return null; const m = GAME.player ? GAME.player.m : GAME.ride && GAME.ride.type !== 'tram' ? GAME.ride.m : null; return m && !m.em && m.sec && m.t && m.t.face ? m : null; };
function build(m) {
  const z = m.t.fo, G = new T3.Group(); G.add(new T3.Mesh(cabGeo(z), BUS.inner)); if (!cv) board(); const s = new T3.Group(); s.rotation.order = 'YXZ'; s.rotation.set(-.46, Math.PI - .1, 0); s.position.set(.14, 1.44, z - .67); const c = new T3.Mesh(new T3.BoxGeometry(.47, .305, .05), new T3.MeshLambertMaterial({ color: '#1c2226', emissive: '#1c2226', emissiveIntensity: .3 })); c.position.z = -.03; s.add(c, new T3.Mesh(new T3.PlaneGeometry(.44, .275), new T3.MeshBasicMaterial({ map: tx }))); G.add(s); seen = '';
  for (const q of [1, -1]) { const M = mir[q] || (mir[q] = glass(q)); M.G.position.set(q * 1.47, 2.13, z + .02); M.G.rotation.y = q * -.12; G.add(M.G); } (m.sus && m.sus !== m.body ? m.sus : m.body).add(G); return { m, G };
}
function tick(now) {
  menu(); const m = who(), c = GAME.cam; avg += (Math.min(100, now - lastT) - avg) * .05; lastT = now;
  root.toggle('cabin', !!m); if (!m) { if (cur) cur.G.visible = false; if (on) { on = false; if (!(typeof GARAGE !== 'undefined' && GARAGE.on)) { c.fov = 58; c.updateProjectionMatrix(); } } return; }
  if (!cur || cur.m !== m) { if (cur) cur.G.removeFromParent(); cur = build(m); } cur.G.visible = true; on = true; if (!lens) { lens = true; /* garage.js каждый кадр возвращает обычный угол, поэтому кабинный ставим после него */ const near = GAME.camera; GAME.camera = function (dt) { near.call(GAME, dt); if (on && c.fov !== FOV && who()) { c.fov = FOV; c.updateProjectionMatrix(); } }; }
  if (now - bt > 200) { bt = now; paint(); }
  /* правое зеркало на узком экране подвигаем ближе, чтобы его было видно, не поворачивая головы */
  const k = Math.tan(FOV / 2 * Math.PI / 180) * c.aspect, y = clamp(Math.abs(GAME.orb.yaw) / .5, 0, 1); for (const q of [1, -1]) { const M = mir[q]; M.G.visible = has(q); const x = .62 + q * (k * .86 * 1.72 - PW / 2); M.G.position.x = q > 0 ? Math.min(1.47, x) : lerp(Math.max(-1.03, x), -1.47, y) /* не дальше −1,03: там его закрыл бы поручень двери */; }
  if (GAME.paused) return; const L = [1, -1].filter(has); if (!L.length || now < next) return; next = now + (phone() ? 95 : avg > 24 ? 45 : 0); turn = (turn + 1) % L.length; look(mir[L[turn]], m);
}
(function loop(now) { requestAnimationFrame(loop); if (!GAME.r || !GAME.last) return; try { tick(now || performance.now()); } catch (e) { if (!loop.said) { loop.said = true; console.error('cabin', e); } } })();
return { set, get want() { return want; }, get on() { return on; }, get mirrors() { return on && want !== 'off'; }, get cost() { return cost; }, mir, look, get cur() { return cur; }, trip };
})();
