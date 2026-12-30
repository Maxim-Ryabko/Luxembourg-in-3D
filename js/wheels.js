/* Подвеска: каждое колесо стоит на своей высоте дороги, а не на одной плоскости с кузовом. Повёрнутые колёса чуть уходят в арку. */
const WHEELS = (() => {
'use strict';
const P = new T3.Vector3();
function fit(m, steer) {
  const own = GAME.player && GAME.player.m === m, live = m.root.parent && m.root.parent === GAME.s, cam = GAME.cam && GAME.cam.position, b = m.body.position, near = live && (own || cam && (cam.x - b.x) ** 2 + (cam.z - b.z) ** 2 < 4900), now = performance.now(), dt = Math.min(.1, (now - (m.whT || 0)) / 1000), up = m.em ? .05 : .085; if (near && !own && dt < .05) return; m.whT = now;
  for (const w of m.wh) {
    const p = w.p; if (w.y0 === undefined) { w.y0 = p.position.y; w.x0 = p.position.x; w.dy = 0; }
    if (w.front) { const a = steer * (m.em ? .72 : .8); p.rotation.y = a; p.position.x = w.x0 - Math.sign(w.x0) * Math.min(m.em ? .1 : .15, Math.abs(Math.sin(a)) * .25); }
    let to = 0; if (near) { p.parent.updateWorldMatrix(true, false); P.set(w.x0, w.y0, p.position.z).applyMatrix4(p.parent.matrixWorld); const g = P.y - w.y0 - .13, h = MAP.wheels(P.x, P.z, g).y - g; to = Math.abs(h) < .45 ? clamp(h, -.1, up) : 0; }
    w.dy = w.seen === near ? damp(w.dy, to, 18, dt) : to; w.seen = near; p.position.y = w.y0 + w.dy;
  }
}
const wrapMake = O => { const make = O.make; O.make = function (...a) { const m = make.apply(this, a); if (!m || !m.wh || !m.wh.length || !m.wh[0].p || !m.place) return m; const place = m.place; m.place = function (...b) { const r = place.apply(this, b); fit(this, b[4] || 0); return r; }; return m; }; };
wrapMake(BUS); wrapMake(EM);
return { fit };
})();
