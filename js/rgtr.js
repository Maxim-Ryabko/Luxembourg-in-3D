/* Региональные автобусы RGTR: ливрея 2022 года, модели и линии 111, 223, 422, 812, 822. Подключать после js/manto.
   Рисунок снят по фотографиям Wikimedia Commons (категория «RGTR buses in 2022 design»): тёмная корма с именем перевозчика, косая полоса его цвета,
   мозаика из косых плиток, вторая полоса, белая середина с надписью REGIO, мозаика у передней оси. Рисунок один у всех, цвет полосы у каждого перевозчика свой.
   Марки автобусов вымышлены. Маршруты лежат в data/routes-rgtr.js и добавляются после загрузки карты, поэтому ширина улиц от них не зависит. */
'use strict';
(() => {
  const DARK = '#3c434a', WHITE = '#f3f4f2', INK = '#24282c', GREY = '#8d9398';
  const OP = {
    demy: { c: '#f6b81c', n: 'Demy Schandeler', seat: ['#b3202c', '#d9c8a4'] }, weber: { c: '#7d1f4e', n: 'emile weber', seat: ['#33373c', '#5a2342'] },
    sales: { c: '#a9d81c', n: 'Sales-Lentz', seat: ['#3a3f45', '#5c6b2a'] }, cfl: { c: '#c5392b', n: 'CFL', seat: ['#34383d', '#8c2a22'] }
  };
  const T = BUS.types, add = (k, o) => { T[k] = { col: 'region', ...o }; };
  Object.assign(T.ivaro, { op: OP.demy, paint: undefined }); Object.assign(T.ivaroY, { op: OP.sales, paint: undefined, name: 'Ivaro Crossline S', led: '#f3f6f8' });
  add('mercW', { door: ['in', 'out'], name: 'Mercator eUrban R', note: 'электробус, 12 м', brand: 'mercator', L: 12.1, fo: 2.8, wb: 5.9, roof: 'eco', led: '#eef4ff', face: 'dark', op: OP.weber, line: '111' });
  add('mercC', { door: ['in', 'out'], name: 'Mercator eUrban CFL', note: 'электробус, 12 м', brand: 'mercator', L: 12.1, fo: 2.8, wb: 5.9, roof: 'eco', led: '#eef4ff', face: 'dark', op: OP.cfl, line: '223' });
  add('mercD', { door: ['in', 'out'], name: 'Mercator Urban Hybrid', note: 'гибрид, 12 м', brand: 'mercator', L: 12.1, fo: 2.75, wb: 5.9, roof: 'hyb', led: '#f3f6f8', face: 'old', op: OP.demy, line: '812' });
  add('mantoW', { door: ['in', 'out'], name: 'Manto City R', note: 'гибрид, 12 м', brand: 'manto', L: 12.1, fo: 2.75, wb: 5.9, roof: 'hyb', led: '#d9ecd8', face: 'manto', op: OP.weber, line: '422' });
  add('sitera', { door: ['arc', 'arc'], name: 'Sitera S 12 LE', note: 'региональный, 12 м', brand: 'sitera', L: 12.2, fo: 2.75, wb: 6.0, roof: 'flat', led: '#ffb43a', face: 'sitera', op: OP.sales, line: '822' });

  /* марка Sitera: широкие рубленые буквы */
  const GL = { S: 'M20 0H0V10H20V20H0', I: 'M6 0V20', T: 'M0 0H20M10 0V20', E: 'M20 0H0V20H20M0 10H16', R: 'M0 20V0H20V11H0M10 11L20 20', A: 'M0 20V0H20V20M0 12H20' };
  const word = (g, s, x, y, h, c, lw, L = GL, step = 27) => { const w = [...s].reduce((a, q) => a + (q === 'I' && L === GL ? 13 : step), 0) - 7, k = h / 20; g.save(); g.translate(x - w * k / 2, y - h / 2); g.scale(k, k); g.strokeStyle = c; g.lineWidth = lw; g.lineJoin = 'miter'; for (const q of s) { g.stroke(new Path2D(L[q])); g.translate(q === 'I' && L === GL ? 13 : step, 0); } g.restore(); };
  emblem.sitera = (g, x, y, r, c = '#e4e9ec') => word(g, 'SITERA', x, y, r * .62, c, 4.6);
  /* вместо знака сети стоит нейтральное слово: разрешения на настоящий знак нет */
  const logo = (g, x, y, h, c = '#3a4045') => { g.save(); g.fillStyle = c; g.font = `800 ${h * 1.12}px Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('REGIO', x, y + h * .06); g.restore(); };
  /* мозаика в прямоугольнике x0..x1, y0..y1; m — пикселей в метре, dir — куда наклонены плитки */
  const tiles = (g, x0, x1, y0, y1, m, dir, seed) => {
    g.fillStyle = WHITE; g.fillRect(x0, y0, x1 - x0, y1 - y0); const cw = .15 * m, ch = .115 * m, sk = cw * .3 * dir; g.lineWidth = Math.max(1, m * .008); let r = 0;
    for (let y = y0; y < y1; y += ch, r++) { let run = 0; for (let x = x0 - cw, c = 0; x < x1 + cw; x += cw, c++) { const h = hash(c * 1.7 + seed, r * 2.3 + 5), p = i => { g.beginPath(); g.moveTo(x + i, y + i); g.lineTo(x + cw - i, y + i); g.lineTo(x + cw - i + sk, y + ch - i); g.lineTo(x + i + sk, y + ch - i); g.closePath(); }; if (run > 0) run--; else if (h > .86) run = 3;
        if (run || h < .2) { p(m * .008); g.fillStyle = h < .06 ? GREY : INK; g.fill(); } else { g.strokeStyle = h > .6 ? '#4b5157' : '#a2a7aa'; p(m * .006); g.stroke(); if (h > .45) { g.fillStyle = INK; g.beginPath(); g.moveTo(x + cw * .55 + sk, y + ch * .92); g.lineTo(x + cw * .92 + sk * .8, y + ch * .92); g.lineTo(x + cw * .92, y + ch * .45); g.fill(); } } } } };
  const clip = (g, P, f) => { g.save(); g.beginPath(); P.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.clip(); f(); g.restore(); }, poly = (g, P, c) => { g.fillStyle = c; g.beginPath(); P.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); };
  const RGTR = window.RGTR = { OP, tiles, logo,
    /* борт: d — метры от кормы, поэтому на обоих бортах рисунок одинаково смотрит вперёд */
    side(g, t, X, Y, W, H, z0, z1, right) {
      const o = t.op, L = z1 - z0, D = d => X(z0 + d), a = right ? 1 : -1, t0 = 1.18, b0 = .3, M = (d0, d1, y0, y1, s) => { const u = Math.min(D(d0), D(d1)), v = Math.max(D(d0), D(d1)); tiles(g, u, v, Y(y1), Y(y0), PX, a, s); };
      g.fillStyle = WHITE; g.fillRect(0, 0, W, H);
      poly(g, [[D(0), Y(t0)], [D(2.4), Y(t0)], [D(2.4), Y(b0)], [D(0), Y(b0)]], DARK);
      clip(g, [[D(1.85), Y(t0)], [D(6.9), Y(t0)], [D(7.65), Y(b0)], [D(2.6), Y(b0)], [D(2.6), Y(.7)]], () => M(1.7, 8.4, b0, t0, 3));
      poly(g, [[D(1.4), Y(t0)], [D(1.92), Y(t0)], [D(2.62), Y(.66)], [D(2.62), Y(b0)], [D(2.24), Y(b0)], [D(2.24), Y(.7)]], o.c);
      poly(g, [[D(6.72), Y(t0)], [D(7.17), Y(t0)], [D(7.86), Y(b0)], [D(7.41), Y(b0)]], o.c);
      clip(g, [[D(L - 2.95), Y(t0)], [D(L), Y(t0)], [D(L), Y(b0)], [D(L - 2.25), Y(b0)]], () => M(L - 3.1, L, b0, t0, 11));
      /* низ у самого носа тёмный, как на фото */
      if (right) poly(g, [[D(L - .42), Y(t0)], [D(L), Y(t0)], [D(L), Y(b0)], [D(L - .42), Y(b0)]], DARK);
      /* пояс над окнами */
      const y0 = 2.62, y1 = HB; g.fillStyle = WHITE; g.fillRect(0, 0, W, Y(y0)); clip(g, [[D(.7), Y(y1)], [D(5.9), Y(y1)], [D(5.7), Y(y0)], [D(.55), Y(y0)]], () => M(.4, 6, y0, y1, 23));
      poly(g, [[D(0), Y(y1)], [D(.72), Y(y1)], [D(.55), Y(y0)], [D(0), Y(y0)]], o.c); poly(g, [[D(5.65), Y(y1)], [D(6.15), Y(y1)], [D(6.4), Y(y0)], [D(5.9), Y(y0)]], o.c);
      poly(g, [[D(8.0), Y(2.88)], [D(L), Y(2.88)], [D(L), Y(y0)], [D(8.25), Y(y0)]], DARK);
      g.fillStyle = '#f4f6f6'; g.textBaseline = 'middle'; g.textAlign = 'center'; g.font = `700 ${.13 * PX}px Arial`; g.fillText('LUXEMBOURG', D(L - 1.05), Y(2.76));
      if (/^эл/.test(t.note)) { g.font = `600 ${.14 * PX}px Arial`; g.fillText('E L E C T R I C', D(L - 3.1), Y(2.755)); }
      RGTR.late = () => { logo(g, D(8.1), Y(.9), .23 * PX); g.fillStyle = '#eef1f1'; g.textAlign = 'center'; g.textBaseline = 'middle'; const n = o.n; g.font = `${n === 'CFL' ? 'italic 800' : '700'} ${(n === 'CFL' ? .3 : .15) * PX}px Arial`; g.fillText(n, D(.92), Y(n === 'CFL' ? .82 : 1.09)); };
    },
    front(g, t, XF, Y, W, H, s, gb, over) {
      const o = t.op, f = t.face, top = { manto: 1.02, sitera: 1.13 }[f] || gb, [yb, hw, lx, ly, lh] = { dark: [.66, 1.2, -.42, .74, .11], old: [.66, 1.2, -.42, .79, .13], ivaro: [.6, 1.27, -.36, .72, .1], manto: [.8, .6, -.3, .93, .1], sitera: [.93, 1.27, -.28, 1.03, .1] }[f];
      if (!over) { g.fillStyle = DARK; g.fillRect(0, Y(top), W, H); } const P = [[XF(-hw), Y(top)], [XF(hw), Y(top)], [XF(f === 'manto' ? hw : hw * .72), Y(yb)], [XF(f === 'manto' ? -hw : -hw * .72), Y(yb)]];
      clip(g, P, () => { g.fillStyle = WHITE; g.fillRect(0, 0, W, H); clip(g, [[XF(-1.3), Y(top)], [XF(-.68), Y(top)], [XF(-.86), Y(yb)], [XF(-1.3), Y(yb)]], () => tiles(g, XF(-1.3), XF(-.3), Y(top), Y(yb), s, -1, 7)); if (f === 'manto') { g.fillStyle = WHITE; g.fillRect(XF(-.55), Y(top), .5 * s, (top - yb) * s); } poly(g, [[XF(f === 'manto' ? .42 : .78), Y(top)], [XF(1.3), Y(top)], [XF(1.3), Y(yb)], [XF(f === 'manto' ? .3 : .5), Y(yb)]], o.c); logo(g, XF(lx), Y(ly), lh * s); });
      if (f === 'sitera') { poly(g, [[XF(-.78), Y(.92)], [XF(.78), Y(.92)], [XF(.62), Y(.66)], [XF(-.62), Y(.66)]], '#c3c8ca'); g.strokeStyle = '#e8ebec'; g.lineWidth = 2; g.beginPath(); g.moveTo(XF(-.64), Y(.65)); g.lineTo(XF(.64), Y(.65)); g.stroke(); }
    },
    rear(g, t, X, Y, W, H, s) {
      const o = t.op; g.fillStyle = DARK; g.fillRect(0, 0, W, H); const P = [[X(-.55), Y(1.62)], [X(1.0), Y(1.62)], [X(1.0), Y(.62)], [X(.86), Y(.52)], [X(-.86), Y(.52)], [X(-1.0), Y(.62)], [X(-1.0), Y(.98)]];
      clip(g, P, () => { g.fillStyle = WHITE; g.fillRect(0, 0, W, H); poly(g, [[X(1.05), Y(1.2)], [X(1.05), Y(.5)], [X(.45), Y(.5)]], o.c); }); poly(g, [[0, 0], [W, 0], [W, Y(2.92)], [0, Y(2.92)]], WHITE); poly(g, [[X(-1.3), 0], [X(-.7), 0], [X(-.85), Y(2.92)], [X(-1.3), Y(2.92)]], o.c); poly(g, [[X(1.3), 0], [X(.7), 0], [X(.85), Y(2.92)], [X(1.3), Y(2.92)]], o.c);
      RGTR.late = () => logo(g, X(-.47), Y(t.face === 'ivaro' ? .98 : 1.16), .19 * s);
    } };

  REAR.sitera = { w: 1.06, y0: 1.7, y1: 2.86, e: .07, r: .28 };
  BD.HEAD.sitera = { p: [[1.235, 1.06], [.98, .99], [.66, .74], [.72, .66], [1.235, .62]], l: [[1.1, .8, .07], [.92, .75, .055]], d: [[1.2, .66], [.98, .68], [.76, .7]], t: .97 };

  Object.assign(BUS.text, { '223>Junglinster': ['P+R JUNGLINSTER', 'via Findel-Aéroport'], '422>Medingen': ['MEDINGEN', ''], '822>Schwebach': ['SCHWEBACH', 'Pont P&R'] });
  const load = MAP.load; MAP.load = async function () {
    await load.call(MAP); for (const q of window.ROUTES_RGTR || []) { const n = q.p.length / 3, r = { ref: q.ref, a: q.a, b: q.b, col: q.col, op: q.op, stops: q.stops, ds: q.ds, n, x: new Float32Array(n), z: new Float32Array(n), y: new Float32Array(n) }; for (let i = 0; i < n; i++) { r.x[i] = q.p[3 * i] / 10; r.z[i] = q.p[3 * i + 1] / 10; r.y[i] = q.p[3 * i + 2] / 10; }
      const v = Float32Array.from(r.y, (h, i) => { const s = MAP.surface(r.x[i], r.z[i], h); return s.w >= 0 && Math.abs(s.y - h) < 2.5 ? s.y : h; }); for (let i = 0; i < n; i++) r.y[i] = i && i < n - 1 ? v[i] * .5 + (v[i - 1] + v[i + 1]) * .25 : v[i]; MAP.routes.push(r); }
    window.ROUTES_RGTR = null; for (const k in T) if (T[k].line) TYPE[T[k].line] = k;
    if (typeof JOB !== 'undefined') { Object.assign(JOB.LINES, { 822: 1000, 111: 1050, 422: 1100, 812: 1300, 223: 1400 }); Object.assign(JOB.BUSES, { sitera: 2600, mercD: 2700, mantoW: 2700, mercW: 3000, mercC: 3000 }); }
  };
})();
