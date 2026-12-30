/* Пожары для пожарной машины: горящая машина, мусорный контейнер или окна дома, дым и струя воды с крыши машины.
   FIRE.start(вид, места у дороги) — зажечь; lvl идёт от 1 до 0, гасит его миссия (mission.js); from — откуда сейчас бьёт струя */
'use strict';
const FIRE = window.FIRE = { list: [] };
{ const F = FIRE, soft = (a, b, c) => canvasTex(64, 64, g => { const q = g.createRadialGradient(32, 36, 0, 32, 32, 31); q.addColorStop(0, a); q.addColorStop(.45, b); q.addColorStop(1, c); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }), one = A => A[Math.random() * A.length | 0]; let M = null;
  const mats = () => M || (M = { hot: new T3.SpriteMaterial({ map: soft('rgba(255,240,170,1)', 'rgba(255,140,30,.75)', 'rgba(220,40,0,0)'), blending: T3.AdditiveBlending, depthWrite: false, fog: false }), smoke: soft('rgba(60,60,62,.75)', 'rgba(70,70,74,.42)', 'rgba(90,90,95,0)'), steam: soft('rgba(240,244,246,.7)', 'rgba(225,232,236,.35)', 'rgba(220,228,232,0)'), drop: soft('rgba(255,255,255,.95)', 'rgba(205,232,246,.6)', 'rgba(190,225,245,0)') });
  /* стена дома напротив места у дороги: идём от тротуара прочь от улицы */
  const wall = (q, [x, z]) => { const l = Math.hypot(x - q.x, z - q.z) || 1, nx = (x - q.x) / l, nz = (z - q.z) / l; for (let d = 1; d < 17; d += .4) { const b = MAP.buildingAt(x + nx * d, z + nz * d); if (b >= 0) return MAP.bH[b] / 4 > 5.5 && !CITY.custom.has(b) ? { x: x + nx * (d - .5), z: z + nz * (d - .5), nx, nz, h: MAP.bH[b] / 4 } : null; } return null; };
  F.start = (kind, spots, high) => {
    const m = mats(); let s = spots[0], w = null; if (!s) return null; if (kind === 'house') { for (const q of spots.slice(0, 60)) if (w = wall(q.q, q.k)) { s = q; break; } if (!w) kind = 'bin'; }
    const [x, z] = s.k, a = s.q.a, sx = Math.sin(a), cz = Math.cos(a), y = high(x, z), root = new T3.Group(), P = [], f = { kind, x, z, y, a, lvl: 1, t: 0, off: 0, root, from: null, need: kind === 'house' ? 15 : kind === 'car' ? 11 : 7, v: 0 };
    if (kind === 'car') { const c = EM.make(one(['birdie', 'lynx', 'cela', 'auron3'])), b = c.t.wb; c.place([x + sx * b / 2, y - .02, z + cz * b / 2], [x - sx * b / 2, y - .02, z - cz * b / 2], null, 0, 0); if (c.lights) c.lights.visible = false; root.add(c.root); f.L = c.t.L; f.W = c.t.W; P.push([x + sx * b * .5, y + .95, z + cz * b * .5, 1], [x, y + 1.2, z, 1.15]); }
    else if (kind === 'bin') { const B = new Buf(), g = rgb('#2f6b45'), k = rgb('#1c2023'); for (const e of [-.85, .85]) { const X = x + sx * e, Z = z + cz * e; B.box(X, y + .62, Z, 1.0, 1.05, 1.3, g, a); B.box(X, y + 1.18, Z, 1.06, .1, 1.36, k, a); } const o = new T3.Mesh(B.geo(), CITY.mat.solid); o.castShadow = true; root.add(o); P.push([x - sx * .85, y + 1.2, z - cz * .85, .8], [x + sx * .85, y + 1.2, z + cz * .85, .9]); }
    else { const g = MAP.ground(w.x, w.z), H = Math.min(w.h - 1.6, 5); for (const e of [-1.5, 1.4]) P.push([w.x + sx * e, g + H, w.z + cz * e, 1.1]); }
    f.hot = []; f.sm = []; f.P = P; const cen = P.reduce((q, p) => [q[0] + p[0] / P.length, q[1] + p[1] / P.length, q[2] + p[2] / P.length], [0, 0, 0]); f.at0 = cen;
    P.forEach((p, i) => { for (let k = 0; k < 8; k++) { const o = new T3.Sprite(m.hot); o.userData = { p, ph: k / 8 + i * .07, ox: (Math.random() - .5) * .9, oz: (Math.random() - .5) * .9 }; root.add(o); f.hot.push(o); } });
    for (let k = 0; k < 9; k++) { const o = new T3.Sprite(new T3.SpriteMaterial({ map: m.smoke, depthWrite: false, transparent: true })); o.userData = { ph: k / 9, ox: Math.random() - .5, oz: Math.random() - .5 }; root.add(o); f.sm.push(o); }
    const n = 420, geo = new T3.BufferGeometry(); geo.setAttribute('position', new T3.BufferAttribute(new Float32Array(n * 3), 3)); f.jet = new T3.Points(geo, new T3.PointsMaterial({ map: m.drop, size: .3, opacity: .85, transparent: true, depthWrite: false })); f.jet.frustumCulled = false; f.jet.visible = false; f.rnd = Array.from({ length: n }, () => [Math.random(), Math.random() - .5, Math.random() - .5, Math.random() - .5]); root.add(f.jet);
    GAME.s.add(root); F.list.push(f); return f;
  };
  F.drop = f => { GAME.s.remove(f.root); for (const o of f.sm) o.material.dispose(); f.jet.geometry.dispose(); f.jet.material.dispose(); F.list = F.list.filter(q => q !== f); };
  F.clear = () => { for (const f of F.list.slice()) F.drop(f); };
  F.update = dt => {
    const p = GAME.player; for (const f of F.list.slice()) {
      f.t += dt; if (f.lvl <= 0) f.off += dt; if (f.free && (!p || Math.hypot(p.x - f.x, p.z - f.z) > 160)) { F.drop(f); continue; }
      for (const o of f.hot) { const u = o.userData, k = (f.t * 1.15 + u.ph) % 1, q = u.p, s = q[3] * (.35 + .65 * f.lvl); o.visible = f.lvl > .02; o.position.set(q[0] + u.ox * s * (1 - k * .5) + Math.sin(f.t * 5 + u.ph * 9) * .08, q[1] + k * 1.9 * s, q[2] + u.oz * s * (1 - k * .5)); o.scale.setScalar(Math.max(.05, 1.35 * s * Math.sin(Math.min(1, k * 1.15 + .15) * Math.PI))); }
      const steam = f.lvl < .55, live = f.off < 7; for (const o of f.sm) { const u = o.userData, k = (f.t * .17 + u.ph) % 1, m = o.material; o.visible = live; m.map = steam ? M.steam : M.smoke; m.opacity = Math.sin(Math.PI * Math.min(1, k + .08)) * .8 * (f.lvl > 0 ? 1 : Math.max(0, 1 - f.off / 7)); o.position.set(f.at0[0] + u.ox * 1.2 + k * 3.2, f.at0[1] + 1 + k * 9, f.at0[2] + u.oz * 1.2 + k * 1.2); o.scale.setScalar(1.6 + k * 4.4); }
      f.jet.visible = !!f.from; if (f.from) { const A = f.jet.geometry.attributes.position, [x, y, z] = f.from, [X, Y, Z] = f.at0, h = Math.hypot(X - x, Z - z) * .06 + .3; f.rnd.forEach((r, i) => { const k = (f.t * 1.5 + r[0]) % 1, e = .08 + k * k * 1.1; A.setXYZ(i, lerp(x, X, k) + r[1] * e, lerp(y, Y, k) + 4 * h * k * (1 - k) + r[2] * e, lerp(z, Z, k) + r[3] * e); }); A.needsUpdate = true; if ((f.hs = (f.hs || 0) - dt) < 0) { f.hs = 1; GAME.snd('event', 'hose'); } } f.from = null;
    }
  };
  /* горящая машина твёрдая */
  F.init = () => { const u = EM.update, s = TRAFFIC.solid; EM.update = function (dt, ...a) { u.call(EM, dt, ...a); if (F.list.length) F.update(dt); }; TRAFFIC.solid = function (...a) { s.apply(TRAFFIC, a); for (const f of F.list) if (f.kind === 'car') TRAFFIC.addBox(f.x, f.z, f.a, f.L / 2, f.W / 2, f); }; };
}
