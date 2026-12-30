/* Раскраски на выбор и линии 606 и 608 для Ivaro Crossline S. Подключать после js/rgtr и до js/doors: здесь обёртка над BUS.make.
   Старая белая снята с фотографий Wikimedia Commons (Iveco Crossway компании Sales-Lentz на линиях 606 и 608, июль 2022): белый кузов, зелёные овалы у кормы.
   Старая зелёная — фирменная раскраска той же компании, она снята с её автобусов другой марки; на такой модели её на фото нет.
   Раскрашенный автобус — скрытый тип BUS.types (в списках его нет), поэтому картинки кузова хранятся отдельно для каждой раскраски. */
'use strict';
const LIVERY = (() => {
  const T = BUS.types, R = window.RGTR, KEY = 'lux3d-livery', GREEN = '#9fce2e', DARK = '#33393c';
  const LIST = { ivaroY: ['white', 'green', 'new'] }, W = {
    en: { h: 'Livery', white: 'Old white', green: 'Old green', new: 'New' }, lb: { h: 'Faarf', white: 'Al, wäiss', green: 'Al, gréng', new: 'Nei' }, ru: { h: 'Раскраска', white: 'Старая белая', green: 'Старая зелёная', new: 'Новая' }
  };
  let S = {}; try { S = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { }
  const has = k => !!LIST[k], get = k => LIST[k] && LIST[k].includes(S[k]) ? S[k] : LIST[k][0], real = k => has(k) && T[k + '~' + get(k)] ? k + '~' + get(k) : k;
  for (const [n, o] of [['white', { paint: '#f3f4f1', ink: '#868d91' }], ['green', { paint: GREEN, ink: '#ffffff' }]]) Object.defineProperty(T, 'ivaroY~' + n, { value: { ...T.ivaroY, led: '#f3f6f8', ...o, skin: n }, enumerable: false });

  const oval = (g, x, y, rx, ry, c, a = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, 7); g.fill(); };
  /* имя компании и горстка зелёных точек слева от него; h — высота букв */
  const name = (g, x, y, h, ink, dot) => { g.save(); g.font = `600 ${h}px Arial, sans-serif`; g.textBaseline = 'middle'; g.textAlign = 'left'; const s = 'Sales-Lentz', w = g.measureText(s).width, x0 = x - w / 2 + h * .55; g.fillStyle = ink; g.fillText(s, x0, y); for (const [a, b, r] of [[-1.25, .32, .2], [-.8, .46, .17], [-.42, .3, .13], [-1.42, -.08, .15], [-1.2, -.4, .11], [-.86, -.52, .08], [-.75, .02, .1]]) oval(g, x0 + a * h, y + b * h, r * h * 1.25, r * h, dot); g.restore(); };
  /* овалы у кормы: d — метры от кормы, y — высота; вверху мельче и светлее */
  const LOW = [[1.75, .98, .17, .3, '#6fb62c'], [2.35, .74, .25, .34, '#86c534'], [1.2, .62, .13, .2, '#a9d765']], HIGH = [[2.55, 1.46, .11, .25, '#b9d86c'], [2.44, 1.88, .095, .2, '#bcd97a'], [2.24, 2.16, .08, .14, '#c2dc88'], [2.02, 2.36, .06, .095, '#c8e096'], [1.8, 2.5, .045, .06, '#cfe4a5']];
  const old = {
    side(g, t, X, Y, W, H, z0, z1, right) {
      const D = d => X(z0 + d), L = z1 - z0, m = Math.abs(X(1) - X(0)), k = Math.abs(Y(1) - Y(0)), dots = (Q, c) => { for (const [d, y, a, b, q] of Q) oval(g, D(d), Y(y), a * m, b * k, c || q); }; g.fillStyle = t.paint; g.fillRect(0, 0, W, H);
      const mid = right ? L - 4.28 : L - 5.05, big = right ? .19 : .26;   /* справа имя стоит между дверью и колесом */
      if (t.skin === 'white') dots(LOW); else { const a = Math.min(D(4.1), D(L - 3.6)), b = Math.max(D(4.1), D(L - 3.6)); g.fillStyle = DARK; g.fillRect(a, Y(1.18), b - a, .9 * k); g.fillStyle = '#f4f5f2'; g.fillRect(0, 0, W, Y(2.86)); }
      R.late = () => { dots(HIGH, t.skin === 'green' ? GREEN : ''); name(g, D(mid), Y(.84), big * k, t.ink, t.skin === 'green' ? GREEN : '#8cc63a'); };
    },
    front(g, t, XF, Y, W, H, s) {
      g.fillStyle = t.paint; g.fillRect(0, Y(1.13), W, H);
      name(g, XF(.1), Y(.735), .1 * s, t.skin === 'green' ? '#2b3033' : t.ink, t.skin === 'green' ? '#f4f5f2' : '#8cc63a'); for (const x of [-.5, -.37]) { oval(g, XF(x), Y(.735), .052 * s, .052 * s, '#1f5fb0'); oval(g, XF(x), Y(.758), .012 * s, .012 * s, '#fff'); g.fillStyle = '#fff'; g.fillRect(XF(x) - .009 * s, Y(.742), .018 * s, .036 * s); }
    },
    rear(g, t, X, Y, W, H, s) { g.fillStyle = t.paint; g.fillRect(0, 0, W, H); if (t.skin === 'green') { g.fillStyle = '#f4f5f2'; g.fillRect(0, 0, W, Y(2.92)); } R.late = () => name(g, X(-.05), Y(.76), .15 * s, t.skin === 'green' ? '#2b3033' : t.ink, t.skin === 'green' ? '#f4f5f2' : '#8cc63a'); }
  };
  for (const k of ['side', 'front', 'rear']) { const f = R[k]; R[k] = function (g, t, ...a) { return t.skin ? old[k](g, t, ...a) : f.call(R, g, t, ...a); }; }
  const make = BUS.make; BUS.make = function (k, ...a) { return make.call(BUS, real(k), ...a); };

  /* город: на 606 и 608 ездит Ivaro Crossline S, его можно купить и водить по региональным линиям */
  const load = MAP.load; MAP.load = async function () { await load.call(MAP); TYPE['606'] = TYPE['608'] = 'ivaroY'; if (typeof JOB !== 'undefined') { Object.assign(JOB.LINES, { 606: 1000, 608: 1000 }); JOB.BUSES.ivaroY = 2800; } };
  /* новую раскраску сразу получают и такие автобусы в городе: их модель соберётся заново, когда они окажутся рядом */
  const set = (k, n) => {
    if (!has(k) || !LIST[k].includes(n) || get(k) === n) return false; S[k] = n; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { }
    for (const b of [...GAME.buses, ...(typeof HUBS !== 'undefined' && HUBS.parked || [])]) if (b.type === k && b.m && b !== GAME.ride) { b.m.root.removeFromParent(); b.m = null; } return true;
  };
  return { has, get, set, list: k => LIST[k], w: n => (W[LANG] || W.en)[n] };
})();
