/* Камеры трамвая игрока. В кабине — отдельный дисплей у правого края лобового стекла: в пути видно борта слева и справа, при открытых дверях — двери и салон.
   Снаружи и из салона то же показывают два окошка, пока открыты двери. Камеры снимают по очереди и редко, поэтому на скорость почти не влияют. */
'use strict';
const DOORCAM = (() => {
const W = { en: ['Doors', 'Saloon', 'Left', 'Right'], lb: ['Dieren', 'Bannen', 'Lénks', 'Riets'], ru: ['Двери', 'Салон', 'Слева', 'Справа'] }, css = document.createElement('style'), box = document.createElement('div');
css.textContent = '#doorcam { position: fixed; top: 4.6rem; right: 1rem; z-index: 6; display: flex; flex-direction: column; gap: .5rem; pointer-events: none; } #doorcam[hidden] { display: none; } #doorcam div { width: min(24vw, 21rem); aspect-ratio: 16 / 9; border: 2px solid #10171a; border-radius: .35rem; box-shadow: 0 0 0 1px rgba(255,255,255,.25); position: relative; } #doorcam span { position: absolute; left: .4rem; bottom: .3rem; padding: .05rem .4rem; border-radius: .2rem; background: rgba(8,12,14,.72); color: #fff; font: 600 .85rem/1.35 var(--text, sans-serif); } @media (max-height: 520px) { #doorcam { flex-direction: row; top: 3.4rem; right: auto; left: 50%; transform: translateX(-50%); } #doorcam div { width: 9.5rem; } #doorcam span { font-size: .7rem; } } .phone #doorcam { top: calc(var(--st) + 50px); } .phone:has(#doorcam:not([hidden])) #toast { top: calc(var(--st) + 58px + 5.4rem); }';
document.head.append(css); box.id = 'doorcam'; box.hidden = true; const F = [0, 1].map(() => { const d = document.createElement('div'); d.append(document.createElement('span')); box.append(d); return d; }); document.body.append(box);
const PW = .4, PH = PW * 9 / 16, GAPY = .012, A = new T3.Vector3(), clr = new T3.Color(), old = new T3.Color(), small = () => innerHeight < 520 || 'ontouchstart' in window && innerWidth < 1000;
let T = null, cams = null, sc = null, quad = null, ort = null, mon = null, n = 0, lang = '', fresh = 0, ms = 0, mode = null, turn = 0, avg = 16, last = 0;
/* картинка камеры уже в цветах экрана; flip — как в зеркале: левое слева */
const pic = () => new T3.ShaderMaterial({ depthWrite: false, uniforms: { map: { value: null }, flip: { value: 0 }, on: { value: 1 } }, vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform sampler2D map; uniform float flip, on; varying vec2 vU; void main() { gl_FragColor = vec4(mix(vec3(.02, .03, .035), texture2D(map, vec2(mix(vU.x, 1. - vU.x, flip), vU.y)).rgb, on), 1.); }' });
function init() {
  const w = small() ? 256 : 448; T = [0, 1].map(() => { const t = new T3.WebGLRenderTarget(w, w * 9 / 16 | 0, { samples: small() ? 0 : 4 }); t.isXRRenderTarget = true; t.texture.colorSpace = T3.SRGBColorSpace; t.texture.internalFormat = 'RGBA8'; /* те же программы, что у экрана: материалы не собираются второй раз */ return t; });
  cams = [new T3.PerspectiveCamera(58, 16 / 9, .1, 160), new T3.PerspectiveCamera(82, 16 / 9, .08, 60)]; sc = new T3.Scene(); ort = new T3.OrthographicCamera(-1, 1, 1, -1, 0, 1); const m = pic(); m.depthTest = false; quad = new T3.Mesh(new T3.PlaneGeometry(2, 2), m); sc.add(quad);
}
/* дисплей: корпус, два экрана друг над другом, подписи */
function monitor() {
  const G = new T3.Group(), dark = new T3.MeshLambertMaterial({ color: '#171b1e', emissive: '#171b1e', emissiveIntensity: .25 }), H = PH * 2 + GAPY, add = (w, h, d, x, y, z) => { const o = new T3.Mesh(new T3.BoxGeometry(w, h, d), dark); o.position.set(x, y, z); G.add(o); };
  add(PW + .036, H + .036, .035, 0, 0, -.02); add(.05, .03, .12, 0, H / 2 + .02, -.06); G.userData.s = [1, -1].map(q => { const y = q * (PH + GAPY) / 2, o = new T3.Mesh(new T3.PlaneGeometry(PW, PH), pic()); o.position.y = y; G.add(o); const c = document.createElement('canvas'); c.width = 256; c.height = 56; const tx = new T3.CanvasTexture(c); tx.colorSpace = T3.SRGBColorSpace; const l = new T3.Mesh(new T3.PlaneGeometry(.137, .03), new T3.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, fog: false })); l.position.set(-PW / 2 + .074, y - PH / 2 + .02, .002); l.renderOrder = 3; G.add(l); return { o, l, c, tx }; });
  G.traverse(o => { o.frustumCulled = false; }); return G;
}
const say = (s, k) => { const x = s.c.getContext('2d'), L = (W[LANG] || W.en)[k]; x.clearRect(0, 0, 256, 56); x.font = '600 34px "Segoe UI", "Helvetica Neue", Arial, sans-serif'; const w = Math.min(250, x.measureText(L).width + 28); x.fillStyle = 'rgba(8,12,14,.74)'; x.beginPath(); x.roundRect(0, 2, w, 52, 10); x.fill(); x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.fillText(L, 14, 30, 224); s.tx.needsUpdate = true; };
/* место дисплея: правее водителя, под потолком; на телефоне крупнее */
const SPOT = { wide: [-.68, -.02, .74, .64], phone: [-.62, -.075, .66, .68], tall: [-.22, .24, .66, .62] };
function place(m) {
  const G = mon, e = m.t.eye, a = GAME.cam.aspect, k = a < .95 ? 'tall' : document.documentElement.classList.contains('phone') ? 'phone' : 'wide', s = SPOT[k]; if (G.parent === m.body && G.userData.k === k) return; if (G.parent !== m.body) m.body.add(G); G.userData.k = k; G.position.set(e[0] + s[0], e[1] + s[1], e[2] + s[2]); G.scale.setScalar(s[3]); G.quaternion.setFromRotationMatrix(new T3.Matrix4().lookAt(A.set(e[0] + s[0] * .25, e[1], e[2]), G.position, new T3.Vector3(0, 1, 0)));
}
/* сторона sd: 1 справа по ходу. У вагона правая сторона — это минус x. Без открытых дверей (sd 0) обе камеры смотрят назад вдоль бортов */
function aim(m, sd) {
  const put = (c, G, a, H, b, fov, far) => { G.updateWorldMatrix(true, false); H.updateWorldMatrix(true, false); c.position.set(...a).applyMatrix4(G.matrixWorld); c.lookAt(A.set(...b).applyMatrix4(H.matrixWorld)); if (c.fov !== fov || c.far !== far) { c.fov = fov; c.far = far; c.updateProjectionMatrix(); } c.updateMatrixWorld(); };
  if (!sd) { for (const i of [0, 1]) { const q = i ? -1 : 1; put(cams[i], m.secs[0], [q * 1.62, 2.5, m.t.fo - 2.3], m.secs[1], [q * 2.35, 1.1, -2], 50, small() ? 90 : 150); } return; }
  put(cams[0], m.secs[0], [-sd * 2.05, 2.65, m.t.fo - 3.0], m.secs[1], [-sd * 1.6, 1.15, -2], 58, 160); const i = m.secs.findIndex((G, k) => k && G.children.some(c => c.userData.d)), G = m.secs[i]; put(cams[1], G, [sd * .3, 2.42, 2.4], G, [-sd * .8, .8, -.6], 82, 60);
}
const live = () => { const b = GAME.ride, C = GAME.tc; if (!b || !b.me || !b.m || !C || !b.m.secs) return 0; const o = b.m.open; return o.left > .02 || C.doorL ? -1 : o.right > .02 || C.doorR ? 1 : 0; };
/* небо дальше, чем видит камера: вместо него его цвет, как в зеркалах автобуса */
function shoot(i) {
  const R = GAME.r, S = GAME.s, f = S.fog, n0 = f.near, f0 = f.far, au = R.shadowMap.autoUpdate, nu = R.shadowMap.needsUpdate, bg = S.background, a = R.getClearAlpha(), far = cams[i].far, hid = [mon, SKY.rain, SKY.flakes, SKY.glass, window.RAIN && RAIN.near].filter(o => o && o.visible); R.getClearColor(old); clr.copy(SKY.U.uHor.value).lerp(SKY.U.uZen.value, .35).convertLinearToSRGB();
  for (const o of hid) o.visible = false; f.near = Math.min(n0, far * .5); f.far = Math.min(f0, far); R.shadowMap.autoUpdate = R.shadowMap.needsUpdate = false; R.setClearColor(clr, 1); S.background = clr;
  try { R.setRenderTarget(T[i]); R.clear(); R.render(S, cams[i]); } finally { R.setRenderTarget(null); S.background = bg; R.setClearColor(old, a); f.near = n0; f.far = f0; R.shadowMap.autoUpdate = au; R.shadowMap.needsUpdate = nu; for (const o of hid) o.visible = true; }
}
function draw() {
  const t0 = performance.now(); avg += (Math.min(100, t0 - last) - avg) * .05; last = t0; const sd = live(), b = GAME.ride, cab = !!(b && b.me && b.m && b.m.secs && window.TRAM && TRAM.cab && TRAM.cab.active && GAME.view === 1), over = !!sd && !cab && GAME.mode !== 'menu'; if (box.hidden === over) { box.hidden = !over; fresh = 2; }
  if (mon) mon.visible = cab; if (!cab && !over) { mode = null; return; } if (!T) init(); const r = GAME.r, on = !cab || TRAM.cab.controls.master !== false;
  if (cab) { if (!mon) { mon = monitor(); lang = ''; } place(b.m); mon.visible = true; }
  const M = sd + (on ? '' : '-'); if (M !== mode || lang !== LANG) { mode = M; lang = LANG; fresh = 2; const k = sd ? 0 : 2; F.forEach((d, i) => { d.firstChild.textContent = (W[LANG] || W.en)[k + i]; }); if (mon) mon.userData.s.forEach((s, i) => { say(s, k + i); s.l.visible = on; s.o.material.uniforms.map.value = T[i].texture; s.o.material.uniforms.flip.value = !sd || !i ? 1 : 0; s.o.material.uniforms.on.value = on ? 1 : 0; }); }
  /* дисплей не в кадре или выключен — не снимаем. В пути снимаем вдвое реже, чем у дверей, на медленном устройстве ещё реже */
  const see = !cab || on && Math.abs(TRAM.cab.look.yaw) < 1.5; n++; const every = (small() ? 5 : 2) * (sd ? 1 : 2) * (avg > 30 ? 2 : 1); if (see && (fresh || n % every === 0)) { aim(b.m, sd); if (fresh) { shoot(0); shoot(1); fresh--; } else shoot(turn ^= 1); }
  if (over) { const ac = r.autoClear, cv = r.domElement.getBoundingClientRect(); r.autoClear = false; r.setScissorTest(true); F.forEach((d, i) => { const q = d.getBoundingClientRect(), x = q.left - cv.left, y = cv.bottom - q.bottom, u = quad.material.uniforms; r.setViewport(x, y, q.width, q.height); r.setScissor(x, y, q.width, q.height); u.map.value = T[i].texture; u.flip.value = i ? 0 : 1; r.render(sc, ort); }); r.setScissorTest(false); r.setViewport(0, 0, cv.width, cv.height); r.autoClear = ac; }
  ms = ms * .9 + (performance.now() - t0) * .1;
}
const tick = GAME.tick; GAME.tick = function (dt) { tick.call(this, dt); draw(); };
return { draw, get ms() { return ms; }, get cams() { return cams; }, get monitor() { return mon; }, get targets() { return T; } };
})();
