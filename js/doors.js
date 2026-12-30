/* Двери по отдельности, как в «Эволюции ПАЗика»: 1, 2, 3 выбирают двери (1 — передняя), F открывает и закрывает выбранные.
   При открытых дверях цифра сразу открывает или закрывает свою. m.doorTo остаётся общим: 1, если открыта хотя бы одна дверь. */
const DOORS = (() => {
'use strict';
const W = {
  en: { open: 'F opens doors: ', one: 'At least one door must stay selected', n: 'Door ' },
  lb: { open: 'F mécht op, Dieren: ', one: 'Op d’mannst eng Dier muss gewielt sinn', n: 'Dier ' },
  ru: { open: 'F откроет двери: ', one: 'Хотя бы одна дверь должна быть выбрана', n: 'Дверь ' }
}, w = k => (W[LANG] || W.en)[k];
const count = m => m && !m.em && m.sec && m.sec.leaves ? m.sec.leaves.length / 2 : 0, chosen = (m, i) => !m.doorSel || m.doorSel[i], state = (m, i) => m.doorK ? m.doorK[i] : m.door;
/* створка i-й двери: движение знает модель, m.part(i, k) в vehicles.js */
function part(m, i, k) { if (m.part) return m.part(i, k); const q = Math.min(1, k * 4), z = Math.max(0, (k - .15) / .85); for (const o of m.sec.leaves.slice(i * 2, i * 2 + 2)) { o.position.x = o.userData.x0 - q * .07; o.position.z = o.userData.z + o.userData.e * z * .58; } }
const make = BUS.make; BUS.make = function (...a) {
  const m = make.apply(this, a); if (!count(m)) return m; for (const o of m.sec.leaves) o.userData.x0 = o.position.x; const place = m.place, all = m.doors;
  m.doors = function (k) { if (!this.doorSel) all.call(this, k); };
  m.place = function (...b) {
    place.apply(this, b); if (!this.doorSel) return; const now = performance.now(), dt = Math.min(.1, (now - (this.doorT || now)) / 1000); this.doorT = now; /* place бывает несколько раз за кадр, поэтому время настоящее */
    for (let i = 0; i < this.doorK.length; i++) { const to = this.doorTo > .5 && this.doorSel[i] ? 1 : 0, k = this.doorK[i]; if (k !== to) part(this, i, this.doorK[i] = clamp(k + Math.sign(to - k) * dt / 1.1, 0, 1)); }
  };
  return m;
};
function pick(m, i, say) {
  const n = count(m); if (i >= n || i < 0) return; if (!m.doorSel) { m.doorSel = Array(n).fill(true); m.doorK = Array(n).fill(m.door); } const S = m.doorSel, open = m.doorTo > .5, last = S[i] && S.filter(Boolean).length === 1;
  if (last && !open) { say(w('one')); return; } if (last) { m.doorTo = 0; GAME.snd('event', 'door_close'); return; }
  S[i] = !S[i]; if (open) GAME.snd('event', S[i] ? 'door_open' : 'door_close'); else say(w('open') + S.map((v, k) => v ? k + 1 : 0).filter(Boolean).join(', '));
}
const drive = GAME.driveKey; GAME.driveKey = c => { const d = /^(?:Digit|Numpad)([1-5])$/.exec(c); if (d && GAME.player) pick(GAME.player.m, d[1] - 1, q => GAME.toast(q, true)); else drive(c); };
/* клетки 1 2 3 на панели автобуса: жёлтая — выбрана, зелёная — открыта */
const row = document.createElement('div'), css = document.createElement('style'); row.id = 'doorSel'; row.hidden = true; row.setAttribute('role', 'group');
css.textContent = '#doorSel { display: flex; gap: .3rem; align-self: center; padding-left: .3rem; } #doorSel button { width: 2rem; height: 2.3rem; border: 2px solid transparent; border-radius: var(--r); background: var(--press); color: var(--soft); font: 700 1.2rem/1 var(--head); } #doorSel button.sel { border-color: var(--gold); color: var(--ink); } #doorSel button.open { background: #2f7d5b; color: #fff; }'; document.head.append(css);
function paint(box) { const m = GAME.player && GAME.player.m, n = count(m); if (!n) return 0; if (box.children.length !== n) { box.replaceChildren(); for (let i = 0; i < n; i++) { const b = document.createElement('button'); b.textContent = i + 1; b.onclick = e => { e.stopPropagation(); GAME.driveKey('Digit' + (i + 1)); b.blur(); }; box.append(b); } } [...box.children].forEach((b, i) => { b.classList.toggle('sel', !!chosen(m, i)); b.classList.toggle('open', state(m, i) > .5); b.setAttribute('aria-label', w('n') + (i + 1)); b.setAttribute('aria-pressed', !!chosen(m, i)); }); return n; }
const hud = GAME.hud; GAME.hud = function (...a) { const r = hud.apply(this, a); if (!row.parentNode) $('speed').before(row); row.hidden = !paint(row); return r; };
return { count, pick, paint, state };
})();
