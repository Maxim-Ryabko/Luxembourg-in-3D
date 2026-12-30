/* Звук Luxtram 3D: всё синтезируется в Web Audio, без записей. Моторы, шины, двери, поезд, ветер, четыре вымышленные станции и музыка меню */
'use strict';
window.SOUND = (() => {
  let ac = null, out, fx, music, noiseBuf, S = { mode: 'menu' }, me = null, near = [], train = null, wind = null, birds = 0, vol = { music: .7, fx: .8 }, st = 0, now = () => ac.currentTime;
  const cl = (v, a, b) => v < a ? a : v > b ? b : v, to = (p, v, k = .12) => p.setTargetAtTime(v, now(), k), hz = n => 440 * 2 ** ((n - 69) / 12), pick = a => a[Math.random() * a.length | 0];
  const gain = (v, d) => { const g = ac.createGain(); g.gain.value = v; if (d) g.connect(d); return g; }, filt = (type, f, q, d) => { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; if (d) b.connect(d); return b; };
  const osc = (type, f, d) => { const o = ac.createOscillator(); o.type = type; o.frequency.value = f; o.connect(d); o.start(); return o; }, hiss = d => { const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true; s.connect(d); s.start(0, Math.random() * 1.5); return s; };

  /* ---- мотор: электрический вой, дизель и шины; один и тот же голос для своего автобуса и для соседних ---- */
  const ELEC = { mercE: 1, mercEG: .9, norvoE: 1.12, manto: 1.06, mercW: 1, mercC: 1, tram: .74 }, HYB = { mercHG: .92, norvoH: 1.05, mercD: 1, mantoW: 1.05 };
  function voice(full) {
    const v = { g: gain(0), pan: ac.createStereoPanner(), type: '', rpm: .2, on: 0 }; v.cut = filt('lowpass', 9000, .4, v.pan); v.g.connect(v.cut); v.pan.connect(fx);
    v.eg = gain(0, v.g); v.e1 = osc('sine', 100, v.eg); v.e2g = gain(.3, v.eg); v.e2 = osc('triangle', 200, v.e2g); if (full) { v.e3g = gain(0, v.eg); v.e3 = osc('sine', 1800, v.e3g); }
    v.df = filt('lowpass', 300, .8); v.dg = gain(0, v.g); v.df.connect(v.dg); v.d1 = osc('sawtooth', 42, gain(.5, v.df)); v.d2 = osc('square', 21, gain(.34, v.df)); if (full) v.d3 = osc('sawtooth', 63.4, gain(.14, v.df));
    v.tf = filt('bandpass', 500, .5); v.tg = gain(0, v.g); v.tf.connect(v.tg); hiss(v.tf); return v;
  }
  function run(v, type, sp, thr, level, dt) {
    const a = Math.abs(sp), el = ELEC[type] || HYB[type] || 0, hy = !!HYB[type]; let d = ELEC[type] ? 0 : 1;
    if (hy) { v.on = cl(v.on + (a > 4.2 ? dt / 1.1 : a < 1.5 ? -dt / 1.4 : 0), 0, 1); d = v.on; }           // гибрид: до 15 км/ч только электромотор
    const k = el || 1, w = a * k; to(v.e1.frequency, 70 + w * 38); to(v.e2.frequency, 142 + w * 76.4); if (v.e3) { to(v.e3.frequency, a < 4 ? 1450 : a < 9 ? 1900 : 2500, .03); to(v.e3g.gain, a > .2 ? .05 * Math.abs(thr) : 0); }
    to(v.eg.gain, el ? (a > .15 ? .035 + cl(a * .0055, 0, .06) + Math.abs(thr) * .06 : .006) * (hy ? 1 - d * .65 : 1) : 0);
    const gr = a < 4 ? 0 : a < 7.5 ? 1 : a < 12 ? 2 : 3, lo = [0, 4, 7.5, 12][gr], hi = [4, 7.5, 12, 26][gr], want = cl((gr ? .4 : .12) + (a - lo) / (hi - lo) * .5 + Math.max(0, thr) * .14, 0, 1.05); v.rpm += (want - v.rpm) * cl(dt * 4, 0, 1);
    const f = (/^ivaro|^sitera/.test(type) ? 40 : 44) * (.55 + v.rpm); to(v.d1.frequency, f, .06); to(v.d2.frequency, f / 2, .06); if (v.d3) to(v.d3.frequency, f * 1.503, .06); to(v.df.frequency, 210 + v.rpm * 380 + Math.max(0, thr) * 260); to(v.dg.gain, d * (.17 + v.rpm * .1 + Math.max(0, thr) * .1));
    const tr = type === 'tram'; to(v.tf.frequency, tr ? 190 + a * 22 : 320 + a * 45); to(v.tg.gain, cl(a / 16, 0, 1) ** 1.4 * (tr ? .5 : .3)); to(v.g.gain, level, .15);
  }

  /* ---- короткие звуки ---- */
  const env = (g, t, v, d, a = .008) => { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.setTargetAtTime(0, t + a, d / 4.5); };
  function tone(f, t, d, v, type = 'sine', dest = fx, f2) { const g = gain(0, dest), o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); env(g, t, v, d); o.connect(g); o.start(t); o.stop(t + d * 1.7 + .05); o.onended = () => g.disconnect(); }
  function puff(t, d, v, type, f, q = .7, f2, dest = fx, a = .02) { const g = gain(0, dest), b = filt(type, f, q, g), s = ac.createBufferSource(); if (f2) { b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(f2, t + d); } s.buffer = noiseBuf; s.loop = true; s.connect(b); env(g, t, v, d, a); s.start(t, Math.random()); s.stop(t + d * 1.7 + .05); s.onended = () => g.disconnect(); }
  function blare(t, d, F, type, cut, v) { for (const [a, b] of F) for (const c of [-5, 5]) { const g = gain(0, fx), l = filt('lowpass', cut, .7, g), o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(a, t); if (b !== a) o.frequency.exponentialRampToValueAtTime(b, t + d); o.detune.value = c; o.connect(l); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .02); g.gain.setValueAtTime(v, t + d - .04); g.gain.linearRampToValueAtTime(0, t + d); o.start(t); o.stop(t + d + .03); o.onended = () => g.disconnect(); } }
  const EV = {
    door_open(t) { puff(t, .5, .2, 'bandpass', 3000, .6, 1500); tone(95, t + .1, .75, .06, 'triangle', fx, 150); tone(82, t + .82, .12, .22); puff(t + .82, .07, .12, 'lowpass', 900); },
    door_close(t) { for (let k = 0; k < 3; k++) tone(1245, t + k * .24, .13, .075); tone(150, t + .75, .75, .06, 'triangle', fx, 92); puff(t + .75, .6, .13, 'bandpass', 1500, .6, 2600); tone(70, t + 1.5, .16, .3); puff(t + 1.5, .1, .2, 'lowpass', 700); puff(t + 1.72, .35, .12, 'highpass', 3500); },
    stop_bell(t) { for (const [f, k, v] of [[1319, 0, .13], [2638, 0, .035], [1047, .2, .13], [2094, .2, .03]]) tone(f, t + k, .75, v); },
    bump(t) { tone(68, t, .22, .5, 'sine', fx, 38); puff(t, .13, .3, 'lowpass', 420); puff(t + .04, .12, .05, 'bandpass', 2400, 2); },
    horn(t) { for (const f of [311, 392]) for (const c of [-4, 5]) { const g = gain(0, fx), b = filt('lowpass', 1500, .7, g), o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = c; o.connect(b); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.1, t + .025); g.gain.setValueAtTime(.1, t + .5); g.gain.linearRampToValueAtTime(0, t + .58); o.start(t); o.stop(t + .62); o.onended = () => g.disconnect(); } },
    call(t) { for (const k of [0, .16]) blare(t + k, .1, [[1240, 1240]], 'square', 3000, .04); puff(t + .3, .5, .07, 'bandpass', 1500); },   /* рация */
    /* спецмашины: 1 — гудок, 2 — короткий сигнал */
    pol1(t) { blare(t, .75, [[392, 392], [494, 494]], 'square', 1900, .06); }, pol2(t) { for (const k of [0, .3]) blare(t + k, .27, [[620, 1450]], 'square', 2600, .075); },
    amb1(t) { blare(t, .8, [[311, 311], [370, 370], [466, 466]], 'sawtooth', 1700, .07); }, amb2(t) { [468, 624, 468, 624].forEach((f, i) => blare(t + i * .24, .23, [[f, f], [f * 2.01, f * 2.01]], 'sawtooth', 2400, .06)); },
    hose(t) { puff(t, 1.2, .05, 'highpass', 1500); }, fire1(t) { blare(t, 1.15, [[147, 147], [185, 185], [220, 220]], 'sawtooth', 1100, .11); puff(t + 1.1, .3, .1, 'highpass', 2600); }, fire2(t) { [424, 565, 424, 565].forEach((f, i) => blare(t + i * .36, .35, [[f, f], [f * 1.5, f * 1.5]], 'sawtooth', 1700, .08)); },
    bell(t) { for (const k of [0, .19]) for (const [f, v, d] of [[1660, .13, .7], [2490, .06, .5], [4120, .035, .3]]) tone(f, t + k, d, v); puff(t, .03, .06, 'bandpass', 4200, 1, 0, fx, .002); },
    doorwarn(t) { for (let i = 0; i < 6; i++) tone(1450, t + i * .34, .15, .07, 'sine'); }, refuse(t) { tone(240, t, .1, .09, 'triangle'); tone(190, t + .13, .14, .09, 'triangle'); }, vigil(t) { for (let i = 0; i < 9; i++) tone(980, t + i * .5, .2, .09, 'square'); },
    click(t) { puff(t, .02, .16, 'bandpass', 2600, 1.4, 0, fx, .001); tone(240, t, .03, .06, 'triangle'); },
    kneel(t) { puff(t, 1.1, .16, 'highpass', 2600, .5, 1300, fx, .08); tone(125, t, 1, .05, 'triangle', fx, 78); }
  };

  /* ---- радио: у каждой станции свой строй, темп и инструменты; песня сочиняется заново каждые 32 такта ---- */
  const MIN = [0, 2, 3, 5, 7, 8, 10], MAJ = [0, 2, 4, 5, 7, 9, 11], DOR = [0, 2, 3, 5, 7, 9, 10], LYD = [0, 2, 4, 6, 7, 9, 11];
  const ST = [
    { name: 'Выключено' },
    { name: 'Radio Moselle', gain: 1.25, bpm: 116, n: 12, sc: MAJ, prog: [[0, 3, 4, 0], [0, 5, 3, 4], [0, 0, 3, 4]], bass: [0], bv: 'triangle', chop: [4, 8], cv: 'acc', lead: 'acc', lk: [0, 4, 6, 8], hat: [4, 8], kick: [0], sn: [], key: [48, 53] },
    { name: 'Kirchberg FM', bpm: 122, n: 16, sc: MIN, prog: [[0, 5, 2, 6], [0, 3, 5, 4], [5, 6, 0, 0]], bass: [2, 6, 10, 14], bv: 'saw', arp: 1, lead: 'pluck', lk: [0, 3, 6, 8, 11, 14], hat: [2, 6, 10, 14], kick: [0, 4, 8, 12], sn: [4, 12], pad: 1, key: [45, 50] },
    { name: 'Jazz am Gronn', bpm: 88, n: 12, sc: DOR, prog: [[1, 4, 0, 5], [0, 3, 1, 4], [0, 5, 1, 4]], walk: 1, bv: 'bass', chop: [0, 5], cv: 'rhodes', seventh: 1, lead: 'vibe', lk: [0, 2, 3, 5, 6, 8, 9, 11], hat: [0, 3, 5, 6, 9, 11], kick: [], sn: [], brush: 1, key: [46, 51] },
    { name: 'Uelzecht Klassik', gain: 1, bpm: 72, n: 16, sc: MAJ, prog: [[0, 4, 5, 2], [0, 5, 3, 4], [0, 3, 0, 4]], bass: [0], bv: 'bass', harp: 1, lead: 'flute', lk: [0, 4, 8, 10, 12], hat: [], kick: [], sn: [], pad: 1, key: [48, 53] }
  ];
  const MENU = { name: 'menu', bpm: 66, n: 16, sc: LYD, prog: [[0, 1, 5, 4], [0, 3, 1, 4]], bass: [0], bv: 'bass', harp: 1, lead: 'vibe', lk: [0, 6, 10], hat: [], kick: [], sn: [], pad: 1, key: [48, 52], soft: 1 };
  let cur = null, bus = null, song = null, step = 0, T = 0;
  function compose(w) { const mot = () => { const L = []; let d = pick([2, 4, 7]); for (let b = 0; b < 2; b++) for (const s of w.lk) if (Math.random() < (s ? w.soft ? .4 : .58 : .9)) { d = cl(d + pick([-2, -1, -1, 1, 1, 2, 0]), 0, 10); L.push([b, s, d, pick(w.n === 12 ? [1, 2, 3] : [2, 2, 3, 4])]); } return L; }; const A = mot(), B = mot(); return { key: w.key[0] + (Math.random() * (w.key[1] - w.key[0] + 1) | 0), A, B, pa: pick(w.prog), pb: pick(w.prog), bpm: w.bpm * (.97 + Math.random() * .06) }; }
  const nt = (w, d, o) => hz(song.key + o * 12 + w.sc[(d % 7 + 7) % 7] + 12 * Math.floor(d / 7));
  function play(kind, f, t, d, v) {
    const D = bus.g, one = (type, fr, vv, dd, cut, a = .008, det = 0, hold = 0) => { const g = gain(0, D), o = ac.createOscillator(); let dst = g; if (cut) { dst = filt('lowpass', cut, .6, g); dst.frequency.setValueAtTime(cut, t); dst.frequency.exponentialRampToValueAtTime(Math.max(180, cut * .45), t + dd); } o.type = type; o.frequency.value = fr; o.detune.value = det; o.connect(dst); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vv, t + a); if (hold) { g.gain.setValueAtTime(vv, t + Math.max(a, dd - .06)); g.gain.setTargetAtTime(0, t + Math.max(a, dd - .06), .05); } else g.gain.setTargetAtTime(0, t + a, dd / 3.2); const e = t + (hold ? dd + .35 : dd * 1.9 + .05); o.start(t); o.stop(e); o.onended = () => g.disconnect(); return o; };
    if (kind === 'acc') { one('sawtooth', f, v * .5, d, 2100, .03, -7, 1); one('sawtooth', f, v * .5, d, 2100, .03, 8, 1); one('triangle', f * 2, v * .3, d, 0, .03, 0, 1); }
    else if (kind === 'pluck') { one('sawtooth', f, v * .55, d * 1.3, 3200, .005, -6); one('sawtooth', f, v * .55, d * 1.3, 3200, .005, 6); }
    else if (kind === 'vibe') { one('sine', f, v, d * 3, 0, .004); one('sine', f * 4, v * .18, d * .8, 0, .002); }
    else if (kind === 'rhodes') { one('sine', f, v, d * 2.4, 0, .006); one('triangle', f * 2, v * .2, d, 0, .004); }
    else if (kind === 'flute') { const o = one('triangle', f, v, d, 2400, .07, 0, 1), l = ac.createOscillator(), k = gain(f * .006, o.frequency); l.frequency.value = 5.2; l.connect(k); l.start(t + .1); l.stop(t + d + .35); l.onended = () => k.disconnect(); }
    else if (kind === 'saw') one('sawtooth', f, v, d, 620, .006, 0, 1); else if (kind === 'pad') { one('sawtooth', f, v * .5, d, 850, d * .25, -9, 1); one('sawtooth', f, v * .5, d, 850, d * .25, 9, 1); }
    else one('triangle', f, v, d, kind === 'bass' ? 700 : 0, .012);
  }
  function beat(w, t, dt) {
    const bar = Math.floor(step / w.n), s = step % w.n, part = Math.floor(bar / 8) % 4, B = part === 2, ch = (B ? song.pb : song.pa)[bar % 4], soft = part === 0 && bar % 8 < 4, len = dt * w.n, D = bus.g;
    if (!soft) { if (w.kick.includes(s)) tone(128, t, .2, w.n === 12 ? .22 : .42, 'sine', D, 44); if (w.sn.includes(s)) puff(t, .15, .2, 'bandpass', 1900, .7, 0, D, .003); if (w.hat.includes(s)) puff(t, w.brush ? .12 : .045, w.brush ? (s % 6 === 3 ? .07 : .035) : .05, 'highpass', w.brush ? 5200 : 7500, .5, 0, D, .002); }
    if (w.walk) { if (s % 3 === 0) play('bass', nt(w, ch + [0, 2, 4, pick([5, 6, 3])][s / 3], -1), t, dt * 3, .3); } else if (w.bass.includes(s)) play(w.bv, nt(w, ch + (w.n === 12 && bar % 2 ? 4 : 0), w.bv === 'bass' || w.n === 12 ? -1 : -1), t, w.bass.length > 1 ? dt * 1.7 : len * (w.n === 12 ? .3 : .85), .26);
    const C = w.seventh ? [2, 4, 6, 8] : [0, 2, 4]; if (w.chop && w.chop.includes(s) && (!w.seventh || Math.random() < .75)) for (const k of C) play(w.cv, nt(w, ch + k, 1), t, dt * (w.seventh ? 5 : 1.7), .05);
    if (w.pad && s === 0) for (const k of C) play('pad', nt(w, ch + k, 1), t, len, .035); if (w.arp && s % 2 === 0) play('pluck', nt(w, ch + [0, 2, 4, 7][(s / 2) % 4], 2), t, dt * 1.6, .045); if (w.harp && s % 2 === 0 && (!w.soft || Math.random() < .8)) play('vibe', nt(w, ch + [0, 4, 7, 9, 11, 9, 7, 4][s / 2], 0), t, dt * 2.6, .06);
    if (!soft) for (const [b, q, d, l] of B ? song.B : song.A) if (b === bar % 2 && q === s) { let n = d; if (!s) { const r = ((n - ch) % 7 + 7) % 7; if (r % 2 || r === 6) n--; } play(w.lead, nt(w, n, B && !w.soft ? 2 : 1) * (w.lead === 'pluck' || w.lead === 'flute' ? 2 : 1), t, dt * l, w.soft ? .08 : .12); }
  }
  /* станция гаснет за десятую секунды, поэтому переключение без щелчка */
  function tune(w) { if (w === cur) return; cur = w; song = null; if (bus) { const o = bus; to(o.g.gain, 0, .04); setTimeout(() => o.g.disconnect(), 500); bus = null; } if (!w || !w.bpm) return; const g = gain(0), lp = filt('lowpass', 9000, .5, music), hp = filt('highpass', w.soft ? 60 : 95, .5, lp); g.connect(hp); bus = { g }; to(g.gain, w.soft ? .6 : w.gain || .8, .25); }
  function tick() { if (!ac || ac.state !== 'running') return; const inside = S.mode === 'ride' || S.mode === 'drive'; tune(S.mode === 'menu' ? MENU : inside && ST[st].bpm ? ST[st] : null); if (!cur || !bus) return; if (!song) { song = compose(cur); step = 0; T = now() + .12; } const dt = 60 / song.bpm / (cur.n === 12 ? 3 : 4); if (T < now()) T = now() + .06; while (T < now() + .3) { const sw = cur.walk && step % 3 === 2 ? dt * .12 : 0; beat(cur, T + sw, dt); T += dt; if (++step >= 32 * cur.n) { song = compose(cur); step = 0; } } }

  function start() {
    if (ac) { if (ac.state !== 'running') ac.resume().catch(() => {}); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac = new A(); ac.resume().catch(() => {});
    const L = ac.createDynamicsCompressor(); L.threshold.value = -10; L.knee.value = 8; L.ratio.value = 12; L.attack.value = .003; L.release.value = .2; out = gain(.8, L); L.connect(ac.destination); fx = gain(vol.fx, out); music = gain(vol.music * 1.25, out);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    me = voice(true); near = [voice(), voice(), voice()]; const g = gain(0), p = ac.createStereoPanner(), f = filt('lowpass', 500, .5, g); g.connect(p); p.connect(fx); hiss(f); const hum = gain(.25, g); train = { g, p, f, hum, o: osc('sawtooth', 70, filt('lowpass', 260, .7, hum)), next: 0 };
    wind = { g: gain(0, fx) }; wind.f = filt('bandpass', 320, .6, wind.g); hiss(wind.f); setInterval(tick, 80);
    document.addEventListener('visibilitychange', () => { if (document.hidden) ac.suspend(); else ac.resume().catch(() => {}); });
  }
  let last = 0;
  function set(s) {
    S = s || S; if (!ac || ac.state !== 'running') return; const t = now(), dt = cl(t - last, .02, .5), menu = S.mode === 'menu', own = S.mode === 'ride' || S.mode === 'drive', cab = !!S.cabin, h = Math.max(0, S.height || 0); last = t;
    run(me, S.type, S.speed || 0, S.throttle || 0, own ? cab ? .75 : .9 : 0, dt); to(me.cut.frequency, cab ? 2600 : 9000);
    const list = menu ? [] : (S.near || []).slice().sort((a, b) => a.dist - b.dist).slice(0, 3); near.forEach((v, i) => { const q = list[i], fade = q ? cl(1 - q.dist / 90, 0, 1) ** 2 / (1 + q.dist / 22) : 0; if (q && v.type !== q.type) { v.type = q.type; v.on = q.speed > 4 ? 1 : 0; } run(v, v.type, q ? q.speed : 0, q && q.speed > .3 ? .3 : 0, fade * (cab ? .4 : .75), dt); to(v.pan.pan, q ? cl(q.pan, -1, 1) * .85 : 0); });
    const r = menu ? null : S.train, tl = r ? cl(1 - r.dist / 260, 0, 1) ** 2 * (cab ? .45 : .8) * cl((r.speed || 0) / 12, .08, 1) : 0; to(train.g.gain, tl * .8, .2); if (r) { to(train.p.pan, cl(r.pan, -1, 1) * .8); to(train.f.frequency, 260 + r.speed * 28); to(train.o.frequency, 45 + r.speed * 5); if (r.speed > 3 && r.dist < 150 && t > train.next) { train.next = t + cl(19 / r.speed, .5, 4); for (const k of [0, .11]) { tone(105, t + k, .07, .3 * tl, 'sine', train.p, 70); puff(t + k, .05, .22 * tl, 'bandpass', 900, 1, 0, train.p, .003); } } }
    to(wind.g.gain, menu ? 0 : S.mode === 'fly' ? .05 + cl(h / 220, 0, 1) * .13 + cl((S.speed || 0) / 90, 0, 1) * .12 : cl((S.speed || 0) / 25, 0, 1) * (cab ? .03 : .07), .4); to(wind.f.frequency, 260 + cl(h, 0, 260) + 45 * Math.sin(t * .7), .4);
    if (!menu && !cab && !S.night && h < 70 && t > birds) { birds = t + 2.5 + Math.random() * 6; const f = 2600 + Math.random() * 1500; for (let k = 0, n = 2 + Math.random() * 4 | 0; k < n; k++) tone(f * (.94 + Math.random() * .12), t + k * .13, .08, .022, 'sine', fx, f * (Math.random() < .5 ? 1.2 : .85)); }
  }
  return { start, set, event(n) { if (ac && ac.state === 'running' && EV[n]) EV[n](now() + .01); }, radio(d = 1) { st = (st + (d < 0 ? -1 : 1) + ST.length) % ST.length; if (ac) tick(); return ST[st].name; }, get station() { return ST[st].name; }, volume(k, v) { if (!(k in vol)) return; vol[k] = cl(+v || 0, 0, 1); if (ac) to((k === 'fx' ? fx : music).gain, vol[k] * (k === 'fx' ? 1 : 1.25), .05); }, get ctx() { return ac; }, get out() { return out; } };
})();
