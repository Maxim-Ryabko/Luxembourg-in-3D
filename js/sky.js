/* Небо, время суток и погода. Солнце идёт по настоящему пути над Люксембургом для сегодняшней даты, часы берутся с компьютера.
   Время и погоду можно выбрать в настройках, кнопками наверху или клавишами T и J. */
'use strict';
const SKY = { T: ['now', 'morning', 'noon', 'evening', 'night'], W: ['auto', 'clear', 'cloudy', 'rain', 'fog', 'snow'], time: 'now', want: 'auto', kind: 'clear', wet: 0, snow: 0, t: 0, el: 30, az: 180, grip: 1 };
SKY.P = { clear: { cover: .18, rain: 0, snow: 0, fog: 0 }, cloudy: { cover: .82, rain: 0, snow: 0, fog: .08 }, rain: { cover: 1, rain: 1, snow: 0, fog: .3 }, fog: { cover: .9, rain: 0, snow: 0, fog: 1 }, snow: { cover: 1, rain: 0, snow: 1, fog: .4 } };
SKY.cur = { ...SKY.P.clear };
{ const RAD = Math.PI / 180, LAT = 49.61 * RAD, LON = 6.13;
  /* склонение солнца и время истинного полудня по часам: зимой UTC+1, летом UTC+2 */
  const day = () => { const n = new Date(), y = new Date(n.getFullYear(), 0, 1), d = (n - y) / 864e5, B = 2 * Math.PI * (d - 81) / 365, last = m => { const e = new Date(n.getFullYear(), m + 1, 0); return new Date(n.getFullYear(), m, e.getDate() - e.getDay()); }, dst = n >= last(2) && n < last(9); return { dec: 23.44 * RAD * Math.sin(2 * Math.PI * (d - 80) / 365.25), noon: 12 + (dst ? 2 : 1) - LON / 15 - (9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B)) / 60, m: n.getMonth() }; };
  SKY.sun = h => { const q = SKY.day || (SKY.day = day()), H = (h - q.noon) * 15 * RAD, s = Math.sin(LAT) * Math.sin(q.dec) + Math.cos(LAT) * Math.cos(q.dec) * Math.cos(H), el = Math.asin(s), az = Math.atan2(-Math.cos(q.dec) * Math.sin(H), Math.sin(q.dec) * Math.cos(LAT) - Math.cos(q.dec) * Math.cos(H) * Math.sin(LAT)); return [el / RAD, az]; };
  SKY.rise = () => { const q = SKY.day || (SKY.day = day()), c = (Math.sin(-.833 * RAD) - Math.sin(LAT) * Math.sin(q.dec)) / (Math.cos(LAT) * Math.cos(q.dec)), w = Math.acos(clamp(c, -1, 1)) / RAD / 15; return [q.noon - w, q.noon + w, q.noon]; };
}
/* перевод часов: расписания трамвая и рейса сдвигаются вместе с ними, чтобы никто внезапно не опоздал */
SKY.clock = s => { s = (s % 86400 + 86400) % 86400; const d = s - TIMES.clock; TIMES.clock = s; for (const b of GAME.buses) if (b.t0 !== undefined) b.t0 += d; if (JOB.run && JOB.run.day !== undefined) JOB.run.day += d; };
SKY.save = () => { try { localStorage.setItem('lux3d-sky', JSON.stringify({ time: SKY.time, want: SKY.want })); } catch (e) { } };
SKY.setTime = (k, quiet) => { const [a, b, n] = SKY.rise(), d = new Date(); SKY.time = k; SKY.clock(k === 'now' ? d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds() : 3600 * { morning: a + .45, noon: n, evening: b - .2, night: 23 }[k]); SKY.snap = true; SKY.label(); if (!quiet) SKY.save(); };
SKY.setWeather = (k, quiet) => { SKY.want = k; if (k === 'auto') SKY.roll(); else SKY.kind = k; SKY.label(); if (!quiet) SKY.save(); };
/* переменная погода: зимой чаще облака, дождь и туман, летом ясно */
SKY.roll = () => { const m = new Date().getMonth(), w = m < 2 || m > 9 ? { clear: 22, cloudy: 36, rain: 24, fog: 12, snow: m === 10 ? 1 : 6 } : m > 3 && m < 9 ? { clear: 52, cloudy: 28, rain: 18, fog: 2 } : { clear: 34, cloudy: 36, rain: 24, fog: 6 }; let r = Math.random() * Object.values(w).reduce((a, b) => a + b); for (const k in w) if ((r -= w[k]) <= 0) { SKY.kind = k; break; } SKY.left = 240 + Math.random() * 300; };
SKY.label = () => { const a = $('b-night'), b = $('b-sky'); if (a) a.textContent = TIMES.hm(TIMES.clock).slice(0, 5) + ' · ' + t('t_' + SKY.time); if (b) b.textContent = t('w_' + (SKY.want === 'auto' ? SKY.kind : SKY.want)); for (const [id, L, v, p] of [['times', SKY.T, SKY.time, 't_'], ['weathers', SKY.W, SKY.want, 'w_']]) { const e = $(id); if (!e) continue; e.textContent = ''; for (const k of L) { const q = document.createElement('button'); q.innerHTML = '<b></b>'; q.firstChild.textContent = t(p + k); q.className = k === v ? 'on' : ''; q.setAttribute('aria-pressed', k === v); q.onclick = () => id === 'times' ? SKY.setTime(k) : SKY.setWeather(k); e.append(q); } } };
SKY.nextTime = () => { SKY.setTime(SKY.T[(SKY.T.indexOf(SKY.time) + 1) % SKY.T.length]); GAME.toast(t('t_' + SKY.time) + ', ' + TIMES.hm(TIMES.clock).slice(0, 5), true); };
SKY.nextWeather = () => { SKY.setWeather(SKY.W[(SKY.W.indexOf(SKY.want) + 1) % SKY.W.length]); GAME.toast(t('w_' + SKY.want), true); };
/* миссия просит ночь: включаем её на время, выбор игрока не трогаем */
SKY.force = n => { if (n) { SKY.back = SKY.back || SKY.time; SKY.setTime('night', true); } else if (SKY.back) { const k = SKY.back; SKY.back = null; SKY.setTime(k, true); } };

/* мокрый асфальт и снег: дописываем материалы города, пока они ещё не собраны */
SKY.uni = { uWet: { value: 0 }, uSnow: { value: 0 }, uSkyC: { value: new T3.Color('#cfe6f3') }, uRn: { value: 0 }, uTm: { value: 0 } };
/* pud — сколько луж: на проезжей части, тротуаре */
SKY.patch = (m, up = .55, cap = 1, pud = 0) => {
  if (!m || m.skyed || !m.isMeshLambertMaterial) return; m.skyed = true; const key = 'sky' + up + cap + pud + m.customProgramCacheKey(), old = m.onBeforeCompile; m.customProgramCacheKey = () => key;
  m.onBeforeCompile = (s, r) => { old && old.call(m, s, r); Object.assign(s.uniforms, SKY.uni);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vUpS; varying vec2 vXzS;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvUpS = normal.y; vXzS = position.xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vUpS; varying vec2 vXzS; uniform float uWet; uniform float uSnow; uniform vec3 uSkyC;' + (pud ? '\nuniform float uRn, uTm; float skH(vec2 p){ p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); } float skN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(skH(i), skH(i + vec2(1, 0)), f.x), mix(skH(i + vec2(0, 1)), skH(i + 1.), f.x), f.y); }' : ''))
      .replace('#include <specularmap_fragment>', `#include <specularmap_fragment>
      float upS = smoothstep(${up.toFixed(2)}, ${(up + .25).toFixed(2)}, vUpS); diffuseColor.rgb *= 1. - ${pud ? '.42' : '.34'} * uWet * upS; ${pud ? `float pdS = 0.; if (uWet > .2) { float nn = skN(vXzS * vec2(.17, .13)) * .68 + skN(vXzS * .61 + 9.) * .32; pdS = ${pud.toFixed(2)} * smoothstep(.53, .62, nn) * smoothstep(.2, .85, uWet) * upS; diffuseColor.rgb *= 1. - .35 * pdS; }` : ''}
      if (uSnow > 0.) { float nS = .5 + .25 * sin(vXzS.x * .7 + sin(vXzS.y * .43) * 2.) + .25 * sin(vXzS.y * .91 + vXzS.x * .3); float bl = 1. - smoothstep(1.25, 1.6, diffuseColor.b / max(diffuseColor.r, .02)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .89, .93), bl * upS * uSnow * (.62 + .38 * nS) * ${cap.toFixed(2)}); }`)
      .replace('#include <lights_lambert_fragment>', `if (uWet > 0.) { vec3 uV = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz); float fr = pow(1. - abs(dot(normalize(vViewPosition), uV)), 5.); ${pud ? 'float c0 = 1. - abs(dot(normalize(vViewPosition), uV)), fw = fwidth(vXzS.x) + fwidth(vXzS.y), rp = uRn * (1. - smoothstep(.05, .4, fw)) * sin(vXzS.x * 11. + uTm * 9. + 3. * sin(vXzS.y * 7. - uTm * 5.)) * sin(vXzS.y * 13. - uTm * 8. + 2. * sin(vXzS.x * 9.)); fr = mix(fr * .55, (.2 + .8 * pow(c0, 3.)) * (1. + .3 * rp), pdS);' : ''} totalEmissiveRadiance += uSkyC * uWet * upS * fr * ${pud ? '.6' : '.42'}; }\n#include <lights_lambert_fragment>`); };
  m.needsUpdate = true;
};

/* свет в салоне автобуса и трамвая: лампы двумя полосами на потолке, цвета обшивки и сидений видны, пол и сиденья светлее стен.
   Ночью горит у всех; водитель включает и гасит свой клавишей K (player.sal), у его автобуса поэтому отдельный материал */
SKY.saloon = dark => {
  // снаружи свет ярче: он идёт через тёмные стёкла
  const lvl = (on, mine) => { const out = !(mine && GAME.view); return on ? dark ? out ? 3 : 1.35 : .8 : dark ? .03 : .1; };
  for (const b of GAME.buses || []) if (b.type === 'tram' && b.m && b.m.cabin) b.m.cabin(lvl((b.me ? b.sal : undefined) ?? dark, b === GAME.ride));
  const M = BUS.inner; if (!M) return;
  if (!M.lamps) { M.lamps = true; const fix = m => { m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSalP; varying float vSalN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSalP = position; vSalN = normal.y;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vSalP; varying float vSalN;').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { float up = clamp(vSalN, 0., 1.), k = .5 + .38 * up + .14 * smoothstep(.6, 2.4, vSalP.y), lamp = step(2.5, vSalP.y) * step(vSalN, -.5) * step(abs(abs(vSalP.x) - .66), .075) * step(.12, fract(vSalP.z / 1.4)); vec3 E = totalEmissiveRadiance; totalEmissiveRadiance = E * diffuseColor.rgb * k + E * lamp * 1.3; }`); }; m.customProgramCacheKey = () => 'saloon'; m.needsUpdate = true; }; fix(M); BUS.own = M.clone(); fix(BUS.own); }
  M.emissiveIntensity = dark ? lvl(1, GAME.ride) : .16; const p = GAME.player; if (!p || p.m.em) return;
  if (SKY.salOf !== p.m) { SKY.salOf = p.m; p.m.root.traverse(o => { if (o.material === M) o.material = BUS.own; }); }
  BUS.own.emissiveIntensity = p.sal ?? dark ? GAME.view === 1 ? dark ? .9 : .7 : lvl(1, p) : lvl(0, p);
};

SKY.init = function (scene) {
  GAME.setNight = SKY.force;
  for (const k in CITY.mat) SKY.patch(CITY.mat[k], k === 'road' || k === 'mark' || k === 'slab' ? .8 : .55, k === 'mark' ? .12 : k === 'road' || k === 'slab' || k === 'ballast' ? .42 : 1, k === 'road' ? 1 : k === 'side' ? .6 : 0); SKY.patch(CITY.tree.mat, .1); scene.traverse(o => { if (o.isMesh && o.material && !Array.isArray(o.material)) SKY.patch(o.material); });
  const U = SKY.U = { uZen: { value: new T3.Color() }, uHor: { value: new T3.Color() }, uSun: { value: new T3.Vector3(0, 1, 0) }, uSunC: { value: new T3.Color() }, uMoon: { value: new T3.Vector3(.42, .62, .66).normalize() }, uStar: { value: 0 }, uCov: { value: .2 }, uCl: { value: new T3.Color() }, uT: { value: 0 } };
  const dome = SKY.dome = new T3.Mesh(new T3.SphereGeometry(500, 32, 20), new T3.ShaderMaterial({ side: T3.BackSide, depthWrite: false, depthTest: false, fog: false, uniforms: U, vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 vD; uniform vec3 uZen, uHor, uSun, uSunC, uMoon, uCl; uniform float uStar, uCov, uT;
      float h(vec2 p){ p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
      void main(){ vec3 d = normalize(vD); float y = max(d.y, 0.); vec3 c = mix(uHor, uZen, 1. - pow(1. - y, 3.)); float s = max(dot(d, uSun), 0.), op = 0.;
        c += uSunC * (.30 * pow(s, 8.) * (1. - y) + .35 * pow(s, 90.)) * (1. - uCov * .85);
        if (y > .015) { vec2 p = d.xz / (y + .12) * 1.5 + uT * vec2(.006, .003); float f = n(p) * .5 + n(p * 2.1 + 7.) * .28 + n(p * 4.3 + 3.) * .15 + n(p * 9.) * .07; op = smoothstep(.72 - uCov * .62, .98 - uCov * .5, f) * smoothstep(.015, .16, y); 
          if (uStar > 0.) { vec2 g = d.xz / (1. + y) * 170., k = floor(g); float r = h(k); c += uStar * (1. - op) * step(.985, r) * (1. - smoothstep(.05, .28, length(fract(g) - .5))) * (.4 + .6 * h(k + 9.)); float m = dot(d, uMoon); c += uStar * (1. - op) * (smoothstep(.99965, .99975, m) * vec3(.9, .92, .86) + .10 * pow(max(m, 0.), 300.) * vec3(.7, .8, 1.)); } 
          c = mix(c, uCl * (.82 + .3 * f) + uSunC * .10 * pow(s, 4.) * (1. - uCov), op * .92); }
        c += uSunC * 2. * smoothstep(.99985, .99992, s) * (1. - op) * step(uCov, .7);
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }` })); dome.renderOrder = -1000; dome.frustumCulled = false; dome.matrixAutoUpdate = true; scene.add(dome);
  // дождь и снег: коробка вокруг камеры, капли заворачиваются по модулю; внутри своей машины их нет
  const V = SKY.V = { uCam: { value: new T3.Vector3() }, uT: { value: 0 }, uA: { value: 0 }, uC: { value: new T3.Color() }, uVeh: { value: new T3.Vector4() }, uBox: { value: new T3.Vector4(0, 0, -1, 0) }, uPx: { value: 900 } }, SZ = 'vec3(44., 26., 44.)';
  const cull = 'vec2 r = p.xz - uVeh.xy; float f = r.x * uVeh.z + r.y * uVeh.w, q = abs(-r.x * uVeh.w + r.y * uVeh.z); if (f > uBox.x && f < uBox.y && q < uBox.z && p.y < uBox.w) p.y = -1e5;';
  { const N = 3400, a = new Float32Array(N * 6), e = new Float32Array(N * 2); for (let i = 0; i < N; i++) { const q = [Math.random() * 44, Math.random() * 26, Math.random() * 44]; a.set(q, i * 6); a.set(q, i * 6 + 3); e[i * 2 + 1] = 1; } const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.BufferAttribute(a, 3)); g.setAttribute('e', new T3.BufferAttribute(e, 1));
    SKY.rain = new T3.LineSegments(g, new T3.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: V, vertexShader: `attribute float e; uniform vec3 uCam; uniform float uT; uniform vec4 uVeh, uBox; varying float vF; void main(){ vec3 p = position; p.y -= uT * 15.; p.x += uT * 1.6; vec3 S = ${SZ}; p = mod(p - uCam + S * .5, S) - S * .5 + uCam; vF = 1. - smoothstep(12., 22., length(p.xz - uCam.xz)); ${cull} p += e * vec3(-.08, .85, 0.); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`, fragmentShader: 'uniform float uA; uniform vec3 uC; varying float vF; void main(){ gl_FragColor = vec4(uC, uA * vF);\n#include <colorspace_fragment>\n}' })); }
  { const N = 4200, a = new Float32Array(N * 3); for (let i = 0; i < N * 3; i++) a[i] = Math.random() * 44; const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.BufferAttribute(a, 3));
    SKY.flakes = new T3.Points(g, new T3.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: V, vertexShader: `uniform vec3 uCam; uniform float uT, uPx; uniform vec4 uVeh, uBox; varying float vF; void main(){ vec3 p = position; p.y -= uT * 1.5; p.x += sin(uT * .8 + position.z) * .5 + uT * .5; p.z += cos(uT * .6 + position.x) * .5; vec3 S = ${SZ}; p = mod(p - uCam + S * .5, S) - S * .5 + uCam; vF = 1. - smoothstep(13., 22., length(p.xz - uCam.xz)); ${cull} vec4 m = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * m; gl_PointSize = clamp(uPx * .055 / -m.z, 1.5, 12.); }`, fragmentShader: 'uniform float uA; uniform vec3 uC; varying float vF; void main(){ float d = length(gl_PointCoord - .5); if (d > .5) discard; gl_FragColor = vec4(uC, uA * vF * (1. - smoothstep(.2, .5, d)));\n#include <colorspace_fragment>\n}' })); }
  for (const o of [SKY.rain, SKY.flakes]) { o.frustumCulled = false; o.visible = false; o.renderOrder = 20; scene.add(o); }
  // пятна света под фонарями
  { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), G = g.createRadialGradient(64, 64, 2, 64, 64, 63); G.addColorStop(0, 'rgba(255,214,150,1)'); G.addColorStop(.35, 'rgba(255,196,120,.5)'); G.addColorStop(1, 'rgba(255,180,100,0)'); g.fillStyle = G; g.fillRect(0, 0, 128, 128); const tx = new T3.CanvasTexture(c); tx.colorSpace = T3.SRGBColorSpace;
    const mk = (geo, o) => { const m = new T3.InstancedMesh(geo, new T3.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, blending: T3.AdditiveBlending, fog: false, ...o }), 420); m.count = 0; m.frustumCulled = false; m.visible = false; m.renderOrder = 6; scene.add(m); return m; };
    SKY.pool = mk(new T3.PlaneGeometry(19, 19).rotateX(-Math.PI / 2), { opacity: .34, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -60 }); SKY.bulb = mk(new T3.PlaneGeometry(1.5, 1.5), { opacity: .9 }); }
  // капли на лобовом стекле
  { const c = SKY.gc = document.createElement('canvas'); c.width = 768; c.height = 384; const tx = SKY.gt = new T3.CanvasTexture(c); tx.colorSpace = T3.SRGBColorSpace; SKY.glass = new T3.Mesh(new T3.PlaneGeometry(1, 1), new T3.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, side: T3.DoubleSide, fog: false })); SKY.glass.visible = false; SKY.glass.renderOrder = 15; }
  let s = {}; try { s = JSON.parse(localStorage.getItem('lux3d-sky') || '{}'); } catch (e) { } SKY.setWeather(SKY.W.includes(s.want) ? s.want : 'auto', true); SKY.setTime(SKY.T.includes(s.time) ? s.time : 'now', true); Object.assign(SKY.cur, SKY.P[SKY.kind]); SKY.wet = SKY.cur.rain; SKY.snow = SKY.cur.snow;
};

/* цвета по высоте солнца: зенит, горизонт, цвет и сила прямого света, цвет и сила рассеянного */
SKY.K = [[-14, '#070d1c', '#182338', '#9db8e8', .5, '#7f96c4', .95], [-6, '#1b2c54', '#5b5570', '#9db8e8', .34, '#8a95bd', .9], [-1, '#40598a', '#dc9a74', '#ff9c62', .7, '#b0aabf', 1.3], [4, '#6b9ac9', '#f0cba4', '#ffc188', 2.1, '#cdd2df', 1.8], [12, '#6fa9da', '#d3e2ea', '#ffe4bd', 2.75, '#dceaf5', 2.2], [32, '#5fa5e0', '#cbe3f2', '#fff3dc', 2.55, '#dff0fb', 2.05]].map(k => [k[0], new T3.Color(k[1]), new T3.Color(k[2]), new T3.Color(k[3]), k[4], new T3.Color(k[5]), k[6]]);
SKY.dir = new T3.Vector3(-.5, .74, .41);
SKY.update = function (dt) {
  const S = SKY, c = S.cur, P = S.P[S.kind], U = S.U; S.t += dt; if (S.want === 'auto' && (S.left -= dt) < 0) { S.roll(); S.label(); }
  for (const k in c) c[k] = S.snap ? P[k] : damp(c[k], P[k], .28, dt); S.snap = false; S.wet = clamp(S.wet + dt * (c.rain > .3 ? .05 : -.012), 0, 1); if (c.snow > .3) S.snow = Math.min(1, S.snow + dt * .03); else S.snow = Math.max(0, S.snow - dt * (c.rain > .3 ? .06 : .02)); S.grip = 1 - .2 * S.wet * (1 - S.snow) - .38 * S.snow;
  const [el, az] = S.sun(TIMES.clock / 3600), K = S.K; S.el = el; let i = 0; while (i < K.length - 2 && el > K[i + 1][0]) i++; const a = K[i], b = K[i + 1], f = clamp((el - a[0]) / (b[0] - a[0]), 0, 1), d = clamp((el + 8) / 15, 0, 1), day = d * d * (3 - 2 * d), cv = clamp((c.cover - .25) / .75, 0, 1), T = S.tmp || (S.tmp = { n: new T3.Color('#121824'), g: new T3.Color('#b3babf'), z: new T3.Color('#8f9aa3'), zn: new T3.Color('#0b1019'), c: new T3.Color(), w: new T3.Color('#f4f3ef'), cn: new T3.Color('#1a2130'), h: new T3.Color('#c9d2d8') });
  T.c.copy(T.n).lerp(T.g, day); U.uHor.value.copy(a[2]).lerp(b[2], f).lerp(T.c, cv * .9); if (c.snow > 0) U.uHor.value.lerp(T.c.lerp(T.h, .5 * day), c.snow * .6); T.c.copy(T.zn).lerp(T.z, day); U.uZen.value.copy(a[1]).lerp(b[1], f).lerp(T.c, cv * .92); U.uZen.value.lerp(U.uHor.value, c.fog * .85); T.c.copy(T.cn).lerp(T.w, day); U.uCl.value.copy(T.c).lerp(U.uHor.value, .35 + .4 * cv); U.uCov.value = c.cover; U.uT.value = S.t; U.uStar.value = clamp((-el - 4) / 8, 0, 1) * (1 - c.fog);
  const ce = Math.cos(el * Math.PI / 180); U.uSun.value.set(Math.sin(az) * ce, Math.sin(el * Math.PI / 180), -Math.cos(az) * ce); const moon = el < -3.5; U.uSunC.value.copy(a[3]).lerp(b[3], f).multiplyScalar(moon ? 0 : clamp((el + 8) / 8, 0, 1) * (1 - c.fog));
  if (moon) S.dir.copy(U.uMoon.value); else { const e = Math.max(el, 13) * Math.PI / 180; S.dir.set(Math.sin(az) * Math.cos(e), Math.sin(e), -Math.cos(az) * Math.cos(e)); }
  const sun = GAME.sun, hm = GAME.hemi; sun.color.copy(a[3]).lerp(b[3], f); sun.intensity = lerp(a[4], b[4], f) * (1 - .86 * cv) * (1 - .5 * c.fog); hm.color.copy(a[5]).lerp(b[5], f); hm.intensity = lerp(a[6], b[6], f) * (1 + .1 * cv * day - .12 * c.rain);
  const N = clamp((3 - el) / 8, 0, 1); CITY.uni.uNight.value = Math.max(N, day * c.fog * .25); const dark = N > .4; if (dark !== GAME.night) { GAME.night = dark; } SKY.saloon(dark);
  S.uni.uWet.value = S.wet * (1 - S.snow); S.uni.uSnow.value = S.snow; S.uni.uSkyC.value.copy(U.uHor.value);
  const cam = GAME.cam, p = cam.position, g = MAP.ground(p.x, p.z), h = Math.max(0, p.y - g), F = GAME.s.fog; F.color.copy(U.uHor.value); const far = CITY.far * 1.03, ft = c.fog > .5 ? 360 + h * 3 : 2100 + h * 4, w = c.fog > .5 ? (c.fog - .5) * 2 : c.fog * 2; F.far = c.fog > .5 ? lerp(Math.min(far, 2100 + h * 4), Math.min(far, ft), w) : lerp(far, Math.min(far, ft), w); F.near = F.far * lerp(.5, .04, Math.min(1, c.fog * 1.4)); S.dome.position.copy(p);
  // осадки
  const V = S.V, me = GAME.ride || GAME.player, m = me && me.m, under = p.y < g - 1.5, inn = GAME.view > 0 && !!me && GAME.mode !== 'fly'; V.uCam.value.copy(p); V.uT.value = S.t % 1e4; if (m && m.body && GAME.mode !== 'fly') { const q = m.t || {}, y = m.yaw || 0, tr = GAME.ride && GAME.ride.type === 'tram', L = tr ? 45 : (q.L || 12) + (q.tail ? 7 : 0), fo = q.fo || 2.7; V.uVeh.value.set(m.body.position.x, m.body.position.z, Math.sin(y), Math.cos(y)); V.uBox.value.set(fo - L, fo + .1, m.car || m.em ? 1 : 1.4, m.body.position.y + (m.car || m.em ? 1.5 : 3.4)); } else V.uBox.value.z = -1;
  S.rain.visible = c.rain > .05 && !under && h < 160; S.flakes.visible = c.snow > .05 && !under && h < 160; V.uA.value = S.rain.visible ? c.rain * .5 : c.snow * .95; V.uC.value.set('#ffffff').lerp(U.uHor.value, .4).multiplyScalar(dark ? .45 : 1); V.uPx.value = GAME.r.domElement.height;
  S.lamps(p, N); S.drops(dt, inn && GAME.view === 1, m, c.rain); S.sound(c.rain, inn, under, h);
  if ((S.lk = (S.lk || 0) - dt) < 0) { S.lk = 5; const e = $('b-night'); if (e) e.textContent = TIMES.hm(TIMES.clock).slice(0, 5) + ' · ' + t('t_' + S.time); }
};
/* фонари рядом с камерой: раз в полсекунды или когда камера отошла */
SKY.lamps = function (p, N) {
  const A = SKY.pool, B = SKY.bulb, on = N > .25; A.visible = B.visible = on; if (!on) return; A.material.opacity = .34 * N * (1 - .4 * SKY.snow); B.material.opacity = .9 * N; const L = SKY.at; if (L && Math.hypot(L[0] - p.x, L[1] - p.z) < 18 && SKY.t - L[2] < 3) { return; } SKY.at = [p.x, p.z, SKY.t]; const Q = [];
  for (const t of CITY.tiles.values()) if (t.g.visible && t.lv === 2) for (const l of t.g.userData.lamps || []) { if (MAP.roadsAt(l[0], l[1]).length && l[2] === null) continue; const d = Math.hypot(l[0] - p.x, l[1] - p.z); if (d < 420) Q.push([d, l]); } Q.sort((a, b) => a[0] - b[0]); const M = SKY.M || (SKY.M = new T3.Matrix4()); let n = 0;
  for (const [, l] of Q.slice(0, 420)) { const y = l[2] ?? MAP.ground(l[0], l[1]), a = l[3] - Math.PI / 2, x = l[0] + Math.sin(a) * 1.5, z = l[1] + Math.cos(a) * 1.5, e = 6, gx = (MAP.ground(x + e, z) - MAP.ground(x - e, z)) / (2 * e), gz = (MAP.ground(x, z + e) - MAP.ground(x, z - e)) / (2 * e), s = l[2] === null || Math.abs(l[2] - MAP.ground(l[0], l[1])) < 1 ? 1 : 0; M.set(1, 0, 0, x, gx * s, 1, gz * s, y + .22, 0, 0, 1, z, 0, 0, 0, 1); A.setMatrixAt(n, M); const u = Math.atan2(p.x - x, p.z - z), cs = Math.cos(u), sn = Math.sin(u); M.set(cs, 0, sn, x, 0, 1, 0, y + 7.05, -sn, 0, cs, z, 0, 0, 0, 1); B.setMatrixAt(n++, M); }
  A.count = B.count = n; A.instanceMatrix.needsUpdate = B.instanceMatrix.needsUpdate = true;
};
/* капли копятся на стекле, дворники их сгоняют */
SKY.drops = function (dt, inn, m, r) {
  const G = SKY.glass, on = inn && m && m.body && (r > .05 || SKY.gn > 0); G.visible = !!on; if (!on) { if (SKY.gn) { SKY.gc.getContext('2d').clearRect(0, 0, 768, 384); SKY.gt.needsUpdate = true; SKY.gn = 0; } return; }
  if (G.parent !== m.body) { m.body.add(G); const tr = GAME.ride && GAME.ride.type === 'tram', car = m.car || m.em, e = m.t.eye || (tr ? [0, 2.05, m.t.fo - 1.1] : [.62, 1.86, m.t.fo - 1.7]); G.rotation.y = Math.PI; G.position.set(car ? 0 : tr ? 0 : 0, e[1] + (car ? .05 : .15), e[2] + (car ? .62 : tr ? .95 : 1.3)); G.scale.set(car ? 1.4 : 2.3, car ? .55 : 1.5, 1); }
  if ((SKY.gk = (SKY.gk || 0) - dt) > 0) return; SKY.gk = .09; const g = SKY.gc.getContext('2d'), wipe = GAME.tc ? GAME.tc.wipers : GAME.wipers, W = 768, H = 384; if (wipe && (SKY.gw = (SKY.gw || 0) + .09) > 1.15) { SKY.gw = 0; g.clearRect(W * .03, H * .08, W * .94, H * .92); SKY.gn = 1; }
  if (r > .05) for (let i = 0; i < 7 * r; i++) { const x = Math.random() * W, y = Math.random() * H, q = 1.2 + Math.random() ** 3 * 4.6; g.fillStyle = 'rgba(225,235,242,.30)'; g.beginPath(); g.ellipse(x, y, q * .8, q, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(30,42,52,.28)'; g.beginPath(); g.ellipse(x, y - q * .35, q * .6, q * .45, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect(x - q * .2, y + q * .35, q * .4, q * .25); SKY.gn = Math.min(900, (SKY.gn || 0) + 1); } if (SKY.gn >= 900 || r <= .05) { g.globalCompositeOperation = 'destination-out'; g.fillStyle = `rgba(0,0,0,${r > .05 ? .03 : .08})`; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; if (r <= .05) SKY.gn = Math.max(0, SKY.gn - 40); } SKY.gt.needsUpdate = true;
};
/* шум дождя; в кабине глуше */
SKY.sound = function (r, inn, under, h) {
  const ac = GAME.sndOn && window.SOUND && SOUND.ctx; if (!ac) return; let o = SKY.ao; if (!o) { if (r < .05) return; const n = ac.sampleRate * 2, b = ac.createBuffer(1, n, ac.sampleRate), D = b.getChannelData(0); for (let i = 0; i < n; i++) D[i] = Math.random() * 2 - 1; const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; s.loop = true; f.type = 'lowpass'; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(SOUND.out || ac.destination); s.start(); o = SKY.ao = { f, g }; }
  const v = GAME.mode === 'menu' || under ? 0 : r * (inn ? .05 : .07) * GAME.set.fx / 100 / (1 + h / 60); if (Math.abs(v - (o.v ?? -1)) > .001) { o.v = v; o.g.gain.setTargetAtTime(v, ac.currentTime, .4); } const q = inn ? 900 : 5200; if (q !== o.q) { o.q = q; o.f.frequency.setTargetAtTime(q, ac.currentTime, .1); }
};
