/* «Exchange» Ричарда Серры, 1996, середина кольца Rond-Point Serra.
   Семь листов кортеновской стали по 37,5 т, высота 20,2 м (Fonds Kirchberg, немецкая Википедия).
   Ширина и толщина листа подобраны под этот вес, расположение снято с фотографий, поэтому оно приблизительное.
   SERRA.init(scene) — один раз, после CITY.init. */
(function () {
'use strict';
const X = 3373, Z = -2670, H = 20.2, T = .06, N = 7;
const STEP = 1.02, DEEP = 3.3, OVER = .55;      // шаг гармошки, её глубина, насколько край листа выходит за соседний
const FOOT = .95, SPREAD = .8;                   // внизу лист отходит от соседа (щель клином) и тянется дальше наружу
const TURN = .09;                               // гармошка вытянута почти точно с запада на восток
const steel = [98, 82, 74], dark = [56, 47, 45], rust = [138, 86, 56];
const line = v => Math.pow(v / 255, 2.2) * 255; // в Buf цвета линейные
const noise = (a, b) => { const i = Math.floor(a), j = Math.floor(b), u = a - i, v = b - j; return lerp(lerp(hash(i, j), hash(i + 1, j), u), lerp(hash(i, j + 1), hash(i + 1, j + 1), u), v); };
/* потёки: длинные вертикальные полосы, внизу рыжее */
function paint(k, u, h) {
  const s = noise(u * 2.6 + k * 17, h * .13 + k), r = clamp((noise(u * 1.3 + k * 31, h * .1 + 9) - .55) * 2.6 + (1 - h / H) * .22, 0, 1), o = [];
  for (let i = 0; i < 3; i++) o.push(line(lerp(lerp(dark[i], steel[i], s), rust[i], r * .6))); return o;
}
function plates() {
  const c = Math.cos(TURN), s = Math.sin(TURN), out = [], L = STEP * N;
  for (let k = 0; k < N; k++) {
    const q = k % 2 ? 1 : -1, x = -L / 2 + k * STEP, z = -q * DEEP / 2, l = Math.hypot(STEP, DEEP), dx = STEP / l, dz = q * DEEP / l, lean = (k - 3) * .05;
    const at = (d, e) => { const a = x + dx * d + e, b = z + dz * d; return [X + a * c - b * s, Z + a * s + b * c]; };
    out.push({ top: [at(T, 0), at(l + OVER, 0)], foot: [at(FOOT, lean), at(l + OVER + SPREAD, lean)] });
  }
  return out;
}
const SERRA = window.SERRA = { x: X, z: Z, height: H, plates };
SERRA.init = scene => {
  const B = new Buf(), y0 = MAP.ground(X, Z), U = 8, V = 8;
  plates().forEach((p, k) => {
    const nx = p.top[1][1] - p.top[0][1], nz = p.top[0][0] - p.top[1][0], n = Math.hypot(nx, nz), ax = nx / n * T / 2, az = nz / n * T / 2, w = n;
    const at = (u, v, e) => { const a = p.foot, b = p.top, fx = lerp(a[0][0], a[1][0], u), fz = lerp(a[0][1], a[1][1], u), gy = Math.min(y0, MAP.ground(fx, fz)) - .3; return [lerp(fx, lerp(b[0][0], b[1][0], u), v) + ax * e, lerp(gy, y0 + H, v), lerp(fz, lerp(b[0][1], b[1][1], u), v) + az * e]; };
    for (const e of [-1, 1]) {
      const s = B.v; for (let j = 0; j <= V; j++) for (let i = 0; i <= U; i++) B.vert(...at(i / U, j / V, e), nx / n * e, 0, nz / n * e, paint(k * 2 + (e > 0), i / U * w, j / V * H));
      for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) { const a = s + j * (U + 1) + i, b = a + 1, d = a + U + 1, f = d + 1; e > 0 ? B.i.push(a, d, b, b, d, f) : B.i.push(a, b, d, b, f, d); }
    }
    const rim = [120, 78, 52].map(line), t = [nz / n, 0, -nx / n];
    B.face([at(0, 0, -1), at(0, 0, 1), at(0, 1, 1), at(0, 1, -1)], t[0], 0, t[2], rim); B.face([at(1, 0, -1), at(1, 0, 1), at(1, 1, 1), at(1, 1, -1)], -t[0], 0, -t[2], rim); B.face([at(0, 1, -1), at(1, 1, -1), at(1, 1, 1), at(0, 1, 1)], 0, 1, 0, rim);
  });
  const o = SERRA.mesh = new T3.Mesh(B.geo(), CITY.mat.solid); o.castShadow = o.receiveShadow = true; o.matrixAutoUpdate = false; scene.add(o); SERRA.tris = B.i.length / 3; return o;
};
})();
