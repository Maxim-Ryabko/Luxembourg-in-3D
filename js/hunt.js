/* Погоня: кого догоняем, видно на обеих картах и в самом городе. Подключать после js/game.
   На маленькой карте — красная метка, а когда беглец за краем карты, стрелка у её края. Вверху экрана большая стрелка
   в сторону беглеца и метры: зелёные, пока догоняем, красные, когда отстаём. Над машиной висит красная стрелка, её видно и сквозь дома */
'use strict';
{ const RED = '#d3202b', dot = document.createElement('i'), st = { q: 0, was: 0, t: 0, go: 0, who: null }, tip = document.createElement('div'), V = new T3.Vector3(); let cone = null;
  /* где сейчас машина или беглец; null, если погони нет */
  const who = () => { const R = MISSION.run; if (!R || !R.E || R.over || !GAME.player) return null; if ((R.act === 'chase' || R.act === 'tail') && R.car && R.car.f) { const c = R.car; return { id: c, x: c.f[0], y: c.f[1], z: c.f[2], h: 3.1 }; } if (R.act === 'foot' && R.run && R.run.root) return { id: R.run, x: R.run.x, y: R.run.root.position.y, z: R.run.z, h: 2.9 }; return null; };
  const dart = (g, s) => { g.beginPath(); g.moveTo(0, -s); g.lineTo(s * .72, s * .78); g.lineTo(0, s * .36); g.lineTo(-s * .72, s * .78); g.closePath(); g.fillStyle = RED; g.strokeStyle = '#fff'; g.lineWidth = 5; g.lineJoin = 'round'; g.stroke(); g.fill(); };
  const unit = () => LANG === 'ru' ? ' м' : ' m';
  const mini = () => {
    const w = who(); if (!w) return; const g = $('mini').getContext('2d'), [x, z, a] = GAME.focus(), k = GAME.k * 2.6, c = Math.cos(a - Math.PI), s = Math.sin(a - Math.PI), dx = (w.x - x) * k, dz = (w.z - z) * k, u = dx * c - dz * s, v = dx * s + dz * c, B = 176, f = Math.max(Math.abs(u), Math.abs(v)) / B, out = f > 1, X = out ? u / f : u, Y = out ? v / f : v;
    g.save(); g.setTransform(1, 0, 0, 1, 220 + X, 220 + Y);
    if (out) { g.rotate(Math.atan2(u, -v)); dart(g, 34); g.rotate(-Math.atan2(u, -v)); }
    else { g.fillStyle = RED; g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 12, 0, 7); g.stroke(); g.fill(); g.globalAlpha = .55; g.strokeStyle = RED; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, 17 + performance.now() / 50 % 13, 0, 7); g.stroke(); }
    g.restore();
  };
  /* большая стрелка вверху экрана: куда ехать, если смотреть туда же, куда камера */
  const point = w => {
    tip.hidden = !w; if (!w) return; const p = GAME.player, F = GAME.cam.getWorldDirection(V), r = Math.atan2(w.x - p.x, w.z - p.z) - Math.atan2(F.x, F.z); tip.firstChild.style.transform = 'rotate(' + (-r * 57.2958).toFixed(1) + 'deg)';
    const t = Math.round(st.q) + unit(), c = st.go > 0 ? 'near' : st.go < 0 ? 'far' : ''; if (tip.lastChild.textContent !== t) tip.lastChild.textContent = t; if (tip.className !== c) tip.className = c;
  };
  const big = w => { const on = w && !$('bigmap').hidden; dot.hidden = !on; if (!on) return; const c = $('map'), b = c.getBoundingClientRect(), e = parseFloat(getComputedStyle(c).borderLeftWidth) || 0; dot.style.left = b.left + e + (w.x - MAP.x0) / (MAP.iw * 3) * (b.width - 2 * e) + 'px'; dot.style.top = b.top + e + (w.z - MAP.z0) / (MAP.ih * 3) * (b.height - 2 * e) + 'px'; };
  const pin = w => {
    if (!w) { if (cone) cone.visible = false; return; }
    if (!cone) { const q = o => new T3.MeshBasicMaterial({ depthTest: false, depthWrite: false, transparent: true, fog: false, toneMapped: false, ...o }), G = new T3.ConeGeometry(.5, 1.1, 4); G.rotateX(Math.PI); G.translate(0, .55, 0); cone = new T3.Group(); const rim = new T3.Mesh(G, q({ color: '#ffffff' })), c = new T3.Mesh(G, q({ color: RED })); rim.scale.setScalar(1.28); rim.position.y = -.14; rim.renderOrder = 998; c.renderOrder = 999; rim.frustumCulled = c.frustumCulled = false; cone.add(rim, c); GAME.s.add(cone); }
    const p = GAME.cam.position, d = Math.hypot(p.x - w.x, p.z - w.z), k = clamp(d / 26, 1, 9); cone.visible = true; cone.scale.setScalar(k); cone.position.set(w.x, w.y + w.h + Math.sin(performance.now() / 260) * .18 * k, w.z); cone.rotation.y = performance.now() / 900;
  };
  const step = dt => {
    const w = who(), p = GAME.player; if (!w) { st.who = null; pin(null); big(null); point(null); return; } const q = Math.hypot(w.x - p.x, w.z - p.z); st.q = q;
    if (st.who !== w.id) { st.who = w.id; st.was = q; st.t = st.go = 0; } if ((st.t += dt) > .8) { const v = (q - st.was) / st.t; st.go = v < -.7 ? 1 : v > .7 ? -1 : 0; st.was = q; st.t = 0; } pin(w); big(w); point(w);
  };
  const css = document.createElement('style'); css.textContent = '#hunt { position: fixed; width: 1.5rem; height: 1.5rem; margin: -.75rem 0 0 -.75rem; border-radius: 50%; background: #d3202b; border: .22rem solid #fff; box-shadow: 0 0 0 .3rem #d3202b80; pointer-events: none; } #hunt-to { position: absolute; left: 50%; top: 4.6rem; transform: translateX(-50%); display: grid; justify-items: center; pointer-events: none; } #hunt-to[hidden] { display: none; } @media (max-height: 480px) { #hunt-to svg { width: 2.8rem !important; height: 2.8rem !important; } #hunt-to b { font-size: 1rem !important; } } #hunt-to svg { width: 4.6rem; height: 4.6rem; overflow: visible; filter: drop-shadow(0 .15rem .3rem #0007); } #hunt-to path { fill: #d3202b; stroke: #fff; stroke-width: 1.6; stroke-linejoin: round; } #hunt-to b { margin-top: .2rem; padding: .1rem .7rem; border-radius: var(--r); background: #24332d; color: #fff; font: 700 1.35rem/1.35 var(--head); font-variant-numeric: tabular-nums; } #hunt-to.near b { background: #2f7d4f; } #hunt-to.far b { background: #b3202a; } .phone #hunt-to { top: calc(var(--st) + 3.6rem); } .phone #hunt-to svg { width: 3.2rem; height: 3.2rem; } .phone #hunt-to b { font-size: 1.1rem; }'; document.head.append(css);
  /* на узком экране кнопки доходят до середины: стрелка встаёт под ними */
  const seat = () => { if (tip.hidden) return; const r = $('tools').getBoundingClientRect(), m = innerWidth / 2; tip.style.top = r.width && r.left < m + 50 && r.right > m - 50 ? r.bottom + 6 + 'px' : ''; };
  const init = NAVI.init; NAVI.init = function (...a) { const r = init.apply(this, a), m = GAME.drawMini; GAME.drawMini = function () { m.call(GAME); mini(); }; tip.id = 'hunt-to'; tip.hidden = true; tip.innerHTML = '<svg viewBox="-12 -12 24 24"><path d="M0-10L8 8L0 4L-8 8Z"/></svg><b></b>'; $('hud').append(tip); new MutationObserver(seat).observe(tip, { attributes: true, attributeFilter: ['hidden'] }); addEventListener('resize', seat); dot.id = 'hunt'; dot.hidden = true; $('bigmap').append(dot); return r; };
  const up = MISSION.update, quit = MISSION.quit; MISSION.update = dt => { up(dt); step(dt); }; MISSION.quit = () => { quit(); pin(null); big(null); point(null); st.who = null; };
  window.HUNT = { who, st };
}
