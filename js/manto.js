/* Manto City E (по мотивам электробуса MAN) и линии 10 и 11. Подключать после js/vehicles; маршруты добавляются сразу после загрузки карты */
'use strict';
(() => {
  BUS.types.manto = { door: ['in', 'out', 'out'], name: 'Manto City E', note: 'электробус, 12 м', brand: 'manto', L: 12.1, fo: 2.75, wb: 5.9, roof: 'eco', led: '#ffae2b', col: 'multi', face: 'manto' };
  emblem.manto = (g, x, y, r, c = '#e4e9ec') => svg(g, x, y, r, c, [['M50.7 164.8L18.6 176.2L10.1 127.9L44.1 127.6ZM45.5 116.0L12.6 107.5L32.5 62.6L60.9 81.4ZM67.6 73.6L44.6 48.6L85.7 21.8L99.3 53.1ZM109.1 50.2L103.5 16.6L152.5 16.6L146.9 50.2ZM156.7 53.1L170.3 21.8L211.4 48.6L188.4 73.6ZM195.1 81.4L223.5 62.6L243.4 107.5L210.5 116.0ZM211.9 127.6L245.9 127.9L237.4 176.2L205.3 164.8ZM66.0 176.0L80.0 92.0L104.0 92.0L128.0 128.0L152.0 92.0L176.0 92.0L190.0 176.0L160.0 176.0L152.0 136.0L136.0 160.0L136.0 190.0L148.0 202.0L128.0 220.0L108.0 202.0L120.0 190.0L120.0 160.0L104.0 136.0L96.0 176.0Z', 0]]);
  REAR.manto = { w: 1.1, y0: 1.62, y1: 2.84, e: .08, r: .22 };
  /* лицо своё: узкие косые фары и тёмная полоса под стеклом */
  const front = frontTex; frontTex = function (t) {
    const m = front(t); if (t.face !== 'manto') return m; const c = m.image, g = c.getContext('2d'), W = c.width, H = c.height, s = W / WB, Y = y => H - y * s;
    rrect(g, W * .06, Y(1.06), W * .88, .32 * s, 16, '#14181b'); const reg = t.col === 'region'; if (reg) RGTR.front(g, t, x => W / 2 + x * s, Y, W, H, s, 0, true); for (const d of [-1, 1]) { const X = x => W / 2 + d * x * s; g.fillStyle = '#2a3136'; g.beginPath(); g.moveTo(X(1.2), Y(1.02)); g.lineTo(X(.62), Y(.86)); g.lineTo(X(.66), Y(.76)); g.lineTo(X(1.2), Y(.78)); g.fill(); g.fillStyle = '#f8fcff'; g.beginPath(); g.moveTo(X(1.17), Y(.99)); g.lineTo(X(.7), Y(.86)); g.lineTo(X(.71), Y(.83)); g.lineTo(X(1.17), Y(.94)); g.fill(); for (const [x, r] of [[1.08, 11], [.94, 9]]) { g.beginPath(); g.arc(X(x), Y(.85), r, 0, 7); g.fill(); } }
    emblem.manto(g, W / 2 + (reg ? 12 : 0), Y(.91), reg ? 22 : 32, reg ? '#2b3136' : '#eef2f4'); m.needsUpdate = true; return m;
  };
  const load = MAP.load; MAP.load = async function () {
    await load.call(MAP); for (const q of window.ROUTES_MANTO || []) { if (MAP.routes.some(r => r.ref === q.ref && r.a === q.a)) continue; const n = q.p.length / 3, r = { ref: q.ref, a: q.a, b: q.b, col: q.col, op: q.op, stops: q.stops, ds: q.ds, n, x: new Float32Array(n), z: new Float32Array(n), y: new Float32Array(n) }; for (let i = 0; i < n; i++) { r.x[i] = q.p[3 * i] / 10; r.z[i] = q.p[3 * i + 1] / 10; r.y[i] = q.p[3 * i + 2] / 10; }
      const v = Float32Array.from(r.y, (h, i) => { const s = MAP.surface(r.x[i], r.z[i], h); return s.w >= 0 && Math.abs(s.y - h) < 2.5 ? s.y : h; }); for (let i = 0; i < n; i++) r.y[i] = i && i < n - 1 ? v[i] * .5 + (v[i - 1] + v[i + 1]) * .25 : v[i]; MAP.routes.push(r); }
    window.ROUTES_MANTO = null; TYPE['10'] = TYPE['11'] = 'manto'; if (typeof JOB !== 'undefined') { JOB.LINES['11'] ??= 1000; JOB.LINES['10'] ??= 1100; JOB.BUSES.manto ??= 2100; }
  };
})();
