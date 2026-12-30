/* Камеры у дверей: пока двери трамвая игрока открыты, видны два окошка — двери снаружи и салон.
   Камеры снимают по очереди и редко (на телефоне ещё реже и мельче), поэтому на скорость почти не влияют. */
'use strict';
const DOORCAM = (() => {
const W = { en: ['Doors', 'Saloon'], lb: ['Dieren', 'Bannen'], ru: ['Двери', 'Салон'] }, css = document.createElement('style'), box = document.createElement('div');
css.textContent = '#doorcam { position: fixed; top: 4.6rem; right: 1rem; z-index: 6; display: flex; flex-direction: column; gap: .5rem; pointer-events: none; } #doorcam[hidden] { display: none; } #doorcam div { width: min(24vw, 21rem); aspect-ratio: 16 / 9; border: 2px solid #10171a; border-radius: .35rem; box-shadow: 0 0 0 1px rgba(255,255,255,.25); position: relative; } #doorcam span { position: absolute; left: .4rem; bottom: .3rem; padding: .05rem .4rem; border-radius: .2rem; background: rgba(8,12,14,.72); color: #fff; font: 600 .85rem/1.35 var(--text, sans-serif); } @media (max-height: 520px) { #doorcam { flex-direction: row; top: 3.4rem; right: auto; left: 50%; transform: translateX(-50%); } #doorcam div { width: 9.5rem; } #doorcam span { font-size: .7rem; } } .phone #doorcam { top: calc(var(--st) + 50px); } .phone:has(#doorcam:not([hidden])) #toast { top: calc(var(--st) + 58px + 5.4rem); }';
document.head.append(css); box.id = 'doorcam'; box.hidden = true; const F = [0, 1].map(() => { const d = document.createElement('div'); d.append(document.createElement('span')); box.append(d); return d; }); document.body.append(box);
let T = null, cams = null, sc = null, quad = null, ort = null, n = 0, lang = '', fresh = 0, ms = 0; const A = new T3.Vector3(), small = () => innerHeight < 520 || 'ontouchstart' in window && innerWidth < 1000;
function init() { const w = small() ? 256 : 448; T = [0, 1].map(() => new T3.WebGLRenderTarget(w, w * 9 / 16 | 0, { samples: small() ? 0 : 4 })); cams = [new T3.PerspectiveCamera(58, 16 / 9, .1, 160), new T3.PerspectiveCamera(82, 16 / 9, .08, 60)]; sc = new T3.Scene(); ort = new T3.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad = new T3.Mesh(new T3.PlaneGeometry(2, 2), new T3.MeshBasicMaterial({ depthTest: false, depthWrite: false, toneMapped: false, fog: false })); sc.add(quad); }
/* сторона sd: 1 справа по ходу. У вагона правая сторона — это минус x */
function aim(m, sd) {
  const put = (c, G, a, H, b) => { G.updateWorldMatrix(true, false); H.updateWorldMatrix(true, false); c.position.set(...a).applyMatrix4(G.matrixWorld); c.lookAt(A.set(...b).applyMatrix4(H.matrixWorld)); c.updateMatrixWorld(); };
  put(cams[0], m.secs[0], [-sd * 2.05, 2.65, m.t.fo - 3.0], m.secs[1], [-sd * 1.6, 1.15, -2]); const i = m.secs.findIndex((G, k) => k && G.children.some(c => c.userData.d)), G = m.secs[i]; put(cams[1], G, [sd * .3, 2.42, 2.4], G, [-sd * .8, .8, -.6]);
}
const live = () => { const b = GAME.ride, C = GAME.tc; if (!b || !b.me || !b.m || !C || !b.m.secs) return 0; const o = b.m.open; return o.left > .02 || C.doorL ? -1 : o.right > .02 || C.doorR ? 1 : 0; };
function draw() {
  const sd = live(), on = !!sd && GAME.mode !== 'menu'; if (box.hidden === on) { box.hidden = !on; fresh = 2; } if (!on) return; if (!T) init(); const r = GAME.r, t0 = performance.now(); if (lang !== LANG) { lang = LANG; F.forEach((d, i) => { d.firstChild.textContent = (W[LANG] || W.en)[i]; }); }
  const ac = r.autoClear, sh = r.shadowMap.autoUpdate; n++; const every = small() ? 5 : 2;
  if (fresh || n % every === 0) { aim(GAME.ride.m, sd); r.shadowMap.autoUpdate = false; for (let i = 0; i < 2; i++) if (fresh || (n / every | 0) % 2 === i) { r.setRenderTarget(T[i]); r.clear(); r.render(GAME.s, cams[i]); } r.setRenderTarget(null); r.shadowMap.autoUpdate = sh; if (fresh) fresh--; }
  const cv = r.domElement.getBoundingClientRect(); r.autoClear = false; r.setScissorTest(true); F.forEach((d, i) => { const q = d.getBoundingClientRect(), x = q.left - cv.left, y = cv.bottom - q.bottom; r.setViewport(x, y, q.width, q.height); r.setScissor(x, y, q.width, q.height); quad.material.map = T[i].texture; quad.material.needsUpdate = quad.material.version === 0; r.render(sc, ort); });
  r.setScissorTest(false); r.setViewport(0, 0, cv.width, cv.height); r.autoClear = ac; ms = performance.now() - t0;
}
const tick = GAME.tick; GAME.tick = function (dt) { tick.call(this, dt); draw(); };
return { draw, get ms() { return ms; }, get cams() { return cams; } };
})();
