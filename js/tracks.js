/* Настройка «Стоять на трамвайных путях»: нельзя или можно. Когда нельзя, через 2 секунды стоянки на рельсах предупреждаем, через 6 — штраф на рейсе.
   Не считается: машина с включёнными маячками, остановка по расписанию и улица, где рельсы лежат вдоль полосы движения */
'use strict';
const TRACKS = (() => {
const W = { en: { h: 'Stopping on tram tracks', no: 'Not allowed', yes: 'Allowed', say: 'Do not stop on the tracks! Drive on' }, lb: { h: 'Op de Gleiser stoe bleiwen', no: 'Verbueden', yes: 'Erlaabt', say: 'Net op de Gleiser stoe bleiwen! Fuert weider' }, ru: { h: 'Стоять на трамвайных путях', no: 'Нельзя', yes: 'Можно', say: 'На путях стоять нельзя! Проезжайте' } }, w = k => (W[LANG] || W.en)[k];
let want = true, T = 0, step = 0, was = ''; try { want = localStorage.getItem('lux3d-tracks') !== 'yes'; } catch (e) { }
const set = v => { want = v; T = 0; try { localStorage.setItem('lux3d-tracks', v ? 'no' : 'yes'); } catch (e) { } menu(); };
function menu() { const L = $('langs'); if (!L || was === LANG + want) return; was = LANG + want; let c = $('tracks'); if (!c) { const h = document.createElement('h2'); h.id = 'tracks-h'; c = document.createElement('div'); c.id = 'tracks'; c.className = 'chips'; L.previousElementSibling.before(h, c); }
  $('tracks-h').textContent = w('h'); c.textContent = ''; for (const [k, v] of [['no', true], ['yes', false]]) { const b = document.createElement('button'); b.textContent = w(k); b.classList.toggle('on', want === v); b.setAttribute('aria-pressed', want === v); b.onclick = () => set(v); c.append(b); } }
/* стоит ли хоть какая-то часть машины поперёк рельсов */
function on(p) { const t = p.m.t, sx = Math.sin(p.a), cz = Math.cos(p.a), f = (t.fo || 1) - .2, L = (t.L || 4.5) - .4;
  for (let u = f; u > f - L; u -= 1) { const x = p.x + sx * u, z = p.z + cz * u, R = MAP.roadsAt(x, z, 0).filter(r => Math.abs(r.y - p.y) < 1.6 && !(MAP.wayF[r.w] & 4)), q = R.find(r => MAP.wayCls[r.w] === 10); if (!q) continue;
    const along = Math.abs(Math.cos(Math.atan2(MAP.X[q.a + 1] - MAP.X[q.a], MAP.Z[q.a + 1] - MAP.Z[q.a]) - p.a)) > .87; if (along && R.some(r => MAP.wayCls[r.w] < 10)) continue; return true; }
  return false; }
function update(dt) { const p = GAME.player; if (!want || !p || GAME.paused || GAME.mode !== 'drive' || Math.abs(p.v) > .4 || p.m.em && p.m.mode > 0 && !p.m.car || JOB.run && JOB.run.here) { T = 0; return; }
  if ((step -= dt) > 0) { if (T) T += dt; } else { step = .25; if (!on(p)) { T = 0; return; } T += dt; }
  if (!T) return; if (T > 2 && T - dt <= 2) GAME.toast(w('say')); if (T > 6) { JOB.fine('rail'); if (!JOB.run) GAME.toast(w('say')); T = 2.01; } }
const tick = GAME.tick; GAME.tick = function (dt) { update(dt); tick.call(this, dt); }; const ui = GAME.ui; GAME.ui = function () { const r = ui.apply(this, arguments); was = ''; menu(); return r; };
return { set, on, get want() { return want; }, get t() { return T; } };
})();
