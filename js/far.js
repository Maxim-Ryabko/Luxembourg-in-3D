/* Загородные линии: выезжают из города за край карты (311 — Махтум, 303 — Трир, 405 — Саарлуи, 222 — Бофор, 901 — Мартеланж) и возвращаются.
   Это только движение на улицах: водить их нельзя. Поэтому линии и модели записаны скрыто (не перечисляются) и не попадают в меню, гараж и работу.
   Маршруты — data/routes-far.js, настоящие, из OpenStreetMap. Марка вымышлена; какие именно автобусы ходят на 311, по источникам не подтверждено. Подключать после js/livery. */
'use strict';
(() => {
  const T = BUS.types, add = (k, from, o) => Object.defineProperty(T, k, { value: { ...T[from], line: undefined, ...o }, enumerable: false }), hide = (ref, k) => Object.defineProperty(TYPE, ref, { value: k, enumerable: false });
  add('siteraL', 'sitera', { name: 'Sitera S 14 LE', note: 'региональный, 15 м, три оси', L: 14.6, wb: 6.9, ax3: 1.45, op: T.mercW.op });
  add('siteraW', 'sitera', { name: 'Sitera S 12 LE', op: T.mercW.op });
  add('siteraC', 'sitera', { name: 'Sitera S 12 LE', op: T.mercC.op });
  const LINE = { 311: 'siteraL', 303: 'siteraL', 405: 'siteraW', 222: 'siteraC', 901: 'sitera' };
  Object.assign(BUS.text, { '311>Machtum': ['MACHTUM', 'via Grevenmacher'], '303>Trier': ['TRIER', 'Hauptbahnhof'], '405>Saarlouis': ['SAARLOUIS', 'Kleiner Markt'], '222>Beaufort': ['BEAUFORT', 'via Junglinster'], '901>Martelange': ['MARTELANGE', 'Gare'] });
  const load = MAP.load; MAP.load = async function () {
    await load.call(MAP); for (const q of window.ROUTES_FAR || []) { const n = q.p.length / 3, r = { ref: q.ref, a: q.a, b: q.b, col: q.col, op: q.op, stops: q.stops, ds: q.ds, far: true, n, x: new Float32Array(n), z: new Float32Array(n), y: new Float32Array(n) }; for (let i = 0; i < n; i++) { r.x[i] = q.p[3 * i] / 10; r.z[i] = q.p[3 * i + 1] / 10; r.y[i] = q.p[3 * i + 2] / 10; }
      const v = Float32Array.from(r.y, (h, i) => { const s = MAP.surface(r.x[i], r.z[i], h); return s.w >= 0 && Math.abs(s.y - h) < 2.5 ? s.y : h; }); for (let i = 0; i < n; i++) r.y[i] = i && i < n - 1 ? v[i] * .5 + (v[i - 1] + v[i + 1]) * .25 : v[i]; MAP.routes.push(r); }
    window.ROUTES_FAR = null; for (const k in LINE) hide(k, LINE[k]);
  };
})();
