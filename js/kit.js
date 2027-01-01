/* Помощники: сборщик геометрии, текстуры, случайные числа */
'use strict';
const T3 = THREE;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const wrap = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
const hash = (x, z) => { const v = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return v - Math.floor(v); };
const rgb = h => { const c = new T3.Color(h); return [c.r * 255, c.g * 255, c.b * 255]; };   // уже в линейном цвете

/* Растущий меш: позиция, нормаль, цвет (4-й байт — вид стены), uv */
class Buf {
  constructor() { this.p = []; this.n = []; this.c = []; this.u = []; this.i = []; this.v = 0; }
  vert(x, y, z, nx, ny, nz, c, a = 0, u = 0, w = -9) { this.p.push(x, y, z); this.n.push(nx * 127, ny * 127, nz * 127); this.c.push(c[0], c[1], c[2], a); this.u.push(u, w); return this.v++; }
  /* треугольник или четырёхугольник из точек [x,y,z], лицом в сторону (dx,dy,dz) */
  face(pts, dx, dy, dz, c, a = 0, uv) {
    const [A, B, C] = pts; let ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = C[0] - A[0], vy = C[1] - A[1], vz = C[2] - A[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const L = Math.hypot(nx, ny, nz) || 1; nx /= L; ny /= L; nz /= L;
    const f = nx * dx + ny * dy + nz * dz < 0; if (f) { nx = -nx; ny = -ny; nz = -nz; }
    const s = this.v; pts.forEach((q, k) => this.vert(q[0], q[1], q[2], nx, ny, nz, c, a, uv ? uv[k][0] : 0, uv ? uv[k][1] : -9));
    for (let k = 2; k < pts.length; k++) f ? this.i.push(s, s + k, s + k - 1) : this.i.push(s, s + k - 1, s + k);
  }
  /* брусок с поворотом: центр, размеры, угол вокруг y */
  box(x, y, z, w, h, d, c, ry = 0, a = 0) {
    const s = Math.sin(ry), k = Math.cos(ry), P = (i, j, l) => { const u = i * w / 2, v = l * d / 2; return [x + u * k + v * s, y + j * h / 2, z - u * s + v * k]; };
    const D = (i, l) => [i * k + l * s, 0, -i * s + l * k];
    this.face([P(-1, 1, -1), P(1, 1, -1), P(1, 1, 1), P(-1, 1, 1)], 0, 1, 0, c, a); this.face([P(-1, -1, -1), P(1, -1, -1), P(1, -1, 1), P(-1, -1, 1)], 0, -1, 0, c, a);
    this.face([P(-1, -1, 1), P(1, -1, 1), P(1, 1, 1), P(-1, 1, 1)], ...D(0, 1), c, a); this.face([P(-1, -1, -1), P(1, -1, -1), P(1, 1, -1), P(-1, 1, -1)], ...D(0, -1), c, a);
    this.face([P(1, -1, -1), P(1, -1, 1), P(1, 1, 1), P(1, 1, -1)], ...D(1, 0), c, a); this.face([P(-1, -1, -1), P(-1, -1, 1), P(-1, 1, 1), P(-1, 1, -1)], ...D(-1, 0), c, a);
  }
  /* брус между двумя точками */
  beam(a, b, w, c) {
    const d = new T3.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length(); d.normalize(); const s = new T3.Vector3(0, 1, 0).cross(d); if (s.length() < .01) s.set(1, 0, 0); s.normalize(); const t = d.clone().cross(s), h = w / 2;
    const P = (q, i, j) => [q[0] + s.x * i * h + t.x * j * h, q[1] + s.y * i * h + t.y * j * h, q[2] + s.z * i * h + t.z * j * h];
    for (const [i, j, k, l] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) { const m = (i + k) / 2, n = (j + l) / 2; this.face([P(a, i, j), P(a, k, l), P(b, k, l), P(b, i, j)], s.x * m + t.x * n, s.y * m + t.y * n, s.z * m + t.z * n, c); }
  }
  /* конус, цилиндр или пирамида (r2 — верхний радиус) */
  cone(x, y, z, r1, r2, h, seg, c, rot = 0, a = 0) {
    const R = (r, k, Y) => [x + r * Math.cos(rot + k / seg * 2 * Math.PI), Y, z + r * Math.sin(rot + k / seg * 2 * Math.PI)];
    for (let k = 0; k < seg; k++) { const m = rot + (k + .5) / seg * 2 * Math.PI, q = r2 > .01 ? [R(r1, k, y), R(r1, k + 1, y), R(r2, k + 1, y + h), R(r2, k, y + h)] : [R(r1, k, y), R(r1, k + 1, y), [x, y + h, z]]; this.face(q, Math.cos(m), .2, Math.sin(m), c, a); }
    if (r2 > .01) { const t = []; for (let k = 0; k < seg; k++) t.push(R(r2, k, y + h)); this.face(t, 0, 1, 0, c, a); }
  }
  geo() {
    const g = new T3.BufferGeometry();
    g.setAttribute('position', new T3.BufferAttribute(new Float32Array(this.p), 3)); g.setAttribute('normal', new T3.BufferAttribute(new Int8Array(this.n), 3, true));
    g.setAttribute('color', new T3.BufferAttribute(new Uint8Array(this.c), 4, true)); g.setAttribute('uv', new T3.BufferAttribute(new Float32Array(this.u), 2));
    g.setIndex(this.v > 65535 ? new T3.BufferAttribute(new Uint32Array(this.i), 1) : new T3.BufferAttribute(new Uint16Array(this.i), 1)); g.computeBoundingSphere(); return g;
  }
}
/* Люди в салоне: показать первых n. ends — где в меше кончается каждый человек; данные общие, у каждой машины своя только граница показа */
function crowdMesh(geo, mat) { const g = new T3.BufferGeometry(), E = geo.userData.ends || []; for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); if (geo.index) g.setIndex(geo.index); g.boundingSphere = geo.boundingSphere; const m = new T3.Mesh(g, mat); m.castShadow = m.receiveShadow = false; m.userData.max = E.length; m.userData.show = n => { n = Math.max(0, Math.min(E.length, n)); m.visible = n > 0; g.setDrawRange(0, n ? E[n - 1] : 0); return n; }; m.userData.show(E.length); return m; }
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T3.CanvasTexture(c); t.colorSpace = T3.SRGBColorSpace; t.anisotropy = 8; return t; }
