/* Табло трамвая игрока: само по маршруту или надпись на выбор. Клавиша Y, кнопка «Табло» или «Ещё» на телефоне.
   BOARD.closed(b) — на табло «Ne prend pas de voyageurs» или «Luxtram»: пассажиров не берём */
'use strict';
const BOARD = window.BOARD = (() => {
const W = { en: { b: 'Sign', auto: 'By route', h: 'Destination sign' }, lb: { b: 'Schëld', auto: 'No der Linn', h: 'Zilschëld' }, ru: { b: 'Табло', auto: 'По маршруту', h: 'Табло трамвая' } }, w = k => (W[LANG] || W.en)[k];
const ENDS = ['Stadion', 'Lycée Bouneweg', 'Luxexpo', 'Findel - Luxembourg Airport'], OFF = ['Ne prend pas de voyageurs', 'Luxtram'], LIST = ['', ...ENDS, ...OFF];
const mine = () => { const b = GAME.ride; return b && b.me && b.type === 'tram' ? b : null; };
const own = b => { const d = b.r.b; return d.includes('Findel') ? ENDS[3] : d.includes('Dépôt') ? 'Luxexpo' : d; }, text = b => b.sign || own(b);
const show = b => { if (!b.m) return; const s = text(b); if (b.m.sgn !== s) { b.m.sgn = s; b.m.set('', s); } };
const set = s => { const b = mine(); if (!b) return; b.sign = s; b.sgR = b.r; show(b); GAME.snd('event', 'click'); GAME.toast(w('b') + ': ' + text(b), true); paint(); };
/* ---------- список ---------- */
const btn = document.createElement('button'), box = document.createElement('div'), css = document.createElement('style'); btn.id = 'b-sign'; btn.title = 'Y'; btn.hidden = true; box.id = 'signs'; box.hidden = true; box.setAttribute('role', 'dialog');
css.textContent = '#signs { position: fixed; inset: 0; z-index: 40; display: grid; place-items: center; padding: .8rem; background: rgba(16,24,22,.45); } #signs[hidden] { display: none; } #signs > div { width: min(30rem, 100%); max-height: 100%; overflow-y: auto; display: grid; gap: .4rem; padding: .9rem; border-radius: var(--r); background: var(--panel); } #signs h2 { margin: 0 0 .2rem; font: 700 1.3rem/1.1 var(--head); color: var(--ink); } #signs button { min-height: 2.75rem; padding: .3rem .9rem; border: 3px solid transparent; border-radius: var(--r); background: #0a0808; color: #ff8a2e; font: 700 1.2rem/1.1 "Arial Narrow", "Roboto Condensed", Arial, sans-serif; text-align: center; } #signs button.on { border-color: var(--gold); } #signs button.auto { background: var(--press); color: var(--ink); } #signs button.auto small { opacity: .75; font-weight: 400; } html.phone #signs > div { width: min(40rem, 100%); grid-template-columns: 1fr 1fr; } html.phone #signs h2 { grid-column: 1 / -1; font-size: 1.1rem; }';
document.head.append(css); document.body.append(box);
function paint() { const b = mine(); if (!b || box.hidden) return; const P = document.createElement('div'), h = document.createElement('h2'); h.textContent = w('h'); P.append(h); for (const s of LIST) { const e = document.createElement('button'); e.textContent = s || w('auto'); if (!s) { const m = document.createElement('small'); m.textContent = ' · ' + own(b); e.className = 'auto'; e.append(m); } const on = (b.sign || '') === s; e.classList.toggle('on', on); e.setAttribute('aria-pressed', on); e.onclick = () => { set(s); open(false); }; P.append(e); } box.replaceChildren(P); }
const open = v => { v = v && !!mine() && !GAME.paused; box.hidden = !v; if (v) paint(); };
box.addEventListener('pointerdown', e => e.stopPropagation()); box.addEventListener('click', e => { if (e.target === box) open(false); }); btn.onclick = () => { btn.blur(); open(box.hidden); };
addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return; if (!box.hidden && e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); open(false); return; } if (e.code === 'KeyY' && mine() && !GAME.paused && !(window.TURNBACK && TURNBACK.w)) { e.stopImmediatePropagation(); open(box.hidden); } }, true);
/* ---------- каждый кадр: надпись на модели (модель может смениться) ---------- */
const draw = GAME.drawBuses; GAME.drawBuses = function (...a) {
  const r = draw.apply(this, a), b = mine(); if (btn.hidden === !!b) btn.hidden = !b; if (!b) { if (!box.hidden) box.hidden = true; return r; } if (btn.textContent !== w('b')) btn.textContent = w('b');
  if (b.sgR !== b.r) { b.sgR = b.r; if (ENDS.includes(b.sign)) b.sign = ''; } /* сменили кабину: прошлая конечная уже не верна */ show(b); return r;
};
const cab = TIMES.cab; TIMES.cab = b => { const r = cab.call(TIMES, b); return b.sign ? { ...r, dest: b.sign } : r; }; /* и на экране в кабине */
document.getElementById('b-cam').after(btn);
return { LIST, set, open, text, closed: b => !!b && OFF.includes(b.sign) };
})();
