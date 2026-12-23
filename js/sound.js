// เสียงทั้งหมดสังเคราะห์สด ไม่มีไฟล์เสียง แต่ละหมัดเพี้ยนนิดๆ จึงไม่ซ้ำ
const r = (a, b) => a + Math.random() * (b - a);
export class Sound {
  constructor() { this.on = true; }
  // firm = เรียกจากจังหวะที่เบราว์เซอร์นับว่าเป็นการแตะจริง (ยกนิ้ว คลิก)  iPhone ไม่นับจังหวะนิ้วเริ่มแตะ
  // กลับจากแอปอื่นหรือสายเข้า iPhone บางรุ่นค้างที่ interrupted ปลุกแล้วไม่ตื่นเกินวินาทีครึ่ง ให้สร้างใหม่ทั้งชุด
  unlock(firm = false) {
    if (this.ctx) {
      if (this.ctx.state === 'running') { this.stuck = 0; return; } this.ctx.resume().then(() => { this.stuck = 0; }).catch(() => {}); if (!firm) return;
      const t = performance.now(); if (!this.stuck) this.stuck = t; if (t - this.stuck < 1500 || (this.redo = (this.redo || 0) + 1) > 5) return; this.stuck = 0; this.ctx.close().catch(() => {}); this.ctx = null;
    }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const c = this.ctx = new AC({ latencyHint: 'interactive' });
    this.out = c.createGain(); this.out.gain.value = this.on ? .85 : 0;
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; comp.attack.value = .002; comp.release.value = .12;
    this.out.connect(comp).connect(c.destination);
    const n = c.sampleRate, buf = this.nb = c.createBuffer(1, n, n), d = buf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const ir = c.createBuffer(2, n * 1.1, n); for (let k = 0; k < 2; k++) { const q = ir.getChannelData(k); for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * (1 - i / q.length) ** 3.4; }
    this.rev = c.createConvolver(); this.rev.buffer = ir; const g = c.createGain(); g.gain.value = .34; this.rev.connect(g).connect(this.out);
    const sh = this.drive = c.createWaveShaper(), cv = new Float32Array(257); for (let i = 0; i < 257; i++) cv[i] = Math.tanh((i / 128 - 1) * 2.6); sh.curve = cv; sh.connect(this.out);
  }
  mute(v) { this.on = !v; if (this.out) this.out.gain.value = v ? 0 : .85; }
  env(g, t, a, peak, d) { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(peak * (this.vol ?? 1), t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); }
  tone(f0, f1, d, v, { at = 0, type = 'sine', dirty = true, wet = 0, a = .001 } = {}) {
    const c = this.ctx, t = c.currentTime + at, o = c.createOscillator(), g = c.createGain(); o.type = type;
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d * .8); this.env(g, t, a, v, d);
    o.connect(g).connect(dirty ? this.drive : this.out); if (wet) { const w = c.createGain(); w.gain.value = wet; g.connect(w).connect(this.rev); } o.start(t); o.stop(t + d + a + .02);
  }
  noise(f0, f1, d, v, { at = 0, type = 'bandpass', q = .8, wet = 0, a = .001 } = {}) {
    const c = this.ctx, t = c.currentTime + at, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.nb; s.loop = true;
    f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d); this.env(g, t, a, v, d);
    s.connect(f).connect(g).connect(this.out); if (wet) { const w = c.createGain(); w.gain.value = wet; g.connect(w).connect(this.rev); } s.start(t, r(0, .8)); s.stop(t + d + a + .02);
  }
  ready() { return this.ctx && this.on && this.ctx.state === 'running'; }
  hit(lv, combo = 1) {
    if (!this.ready()) return; const k = r(.94, 1.06) * (1 + Math.min(combo, 5) * .025);
    if (lv === 1) { this.noise(2600 * k, 1500, .035, .75, { q: .6 }); this.noise(850 * k, 420, .07, .8); this.tone(215 * k, 68, .10, .75); }
    if (lv === 2) { this.noise(3600 * k, 1200, .05, .9, { q: .5, wet: .3 }); this.noise(700 * k, 260, .14, 1, { wet: .3 }); this.tone(180 * k, 44, .24, 1); this.tone(320 * k, 90, .06, .5, { type: 'triangle' }); }
    if (lv >= 3) {
      this.noise(5200, 900, .06, 1.1, { q: .4, wet: .8 }); this.noise(1500, 130, .42, 1.1, { type: 'lowpass', wet: .8 });
      this.tone(165, 30, .62, 1.3, { wet: .15 }); this.tone(420, 70, .10, .8, { type: 'square' }); this.noise(300, 90, .7, .55, { at: .05, type: 'lowpass' });
    }
    if (lv === 4) { this.tone(110, 24, 1.1, 1.3, { at: .13 }); this.noise(6500, 400, .9, .5, { at: .13, q: .5, wet: 1 }); this.tone(1320, 1290, 1.0, .10, { at: .13, dirty: false, wet: .6 }); this.tone(1980, 1960, .8, .06, { at: .13, dirty: false, wet: .6 }); }
  }
  swing(lv) { if (!this.ready()) return; const k = r(.9, 1.12); lv === 1 ? this.noise(700 * k, 2100 * k, .085, .20, { q: 1.3, a: .03 }) : this.noise(420 * k, 1700 * k, .17, .38, { q: 1.1, a: .05 }); }
  charge() { if (!this.ready()) return; this.tone(90, 420, .30, .16, { type: 'sawtooth', a: .2, dirty: false }); this.noise(500, 4200, .30, .13, { a: .22, q: 2 }); }
  ping() { if (!this.ready()) return; this.tone(1750, 1700, .16, .16, { dirty: false, wet: .4 }); this.tone(2630, 2600, .12, .10, { dirty: false, wet: .4 }); }
  land(f) { if (!this.ready()) return; const v = Math.min(1, f / 12); this.tone(120, 38, .16 + v * .16, .5 + v * .6); this.noise(500, 140, .16 + v * .2, .4 + v * .5, { type: 'lowpass', wet: v * .4 }); }
  // เสียงประจำของแต่ละชิ้น
  glass(v = 1, at = 0) { if (!this.ready()) return; this.noise(7200, 3800, .16, .55 * v, { at, q: .5, wet: .7 }); for (let i = 0; i < 6; i++) { const f = r(2300, 6200); this.tone(f, f * .97, r(.10, .34), .09 * v, { at: at + r(0, .10), dirty: false, wet: .7, type: 'triangle' }); } }
  tear() { if (!this.ready()) return; this.tone(70, 620, .22, .22, { type: 'sawtooth', dirty: false, a: .03, wet: .4 }); this.noise(300, 5200, .20, .30, { q: 3, a: .1 }); this.glass(.7, .15); }
  wind(big) { if (!this.ready()) return; const v = big ? .95 : .6; this.noise(260, 1500, .16, v, { q: 1, a: .09, wet: .3 }); this.noise(1700, 320, .42, v, { at: .10, q: .8, a: .03, wet: .4 }); if (big) this.tone(95, 38, .5, .8, { at: .05 }); }
  pop() { if (!this.ready()) return; this.tone(330, 95, .09, .7, { type: 'triangle' }); this.noise(1900, 600, .06, .7, { q: .5 }); }
  block() { if (!this.ready()) return; const k = r(.95, 1.06); this.tone(520 * k, 380, .10, .45, { type: 'square', dirty: false }); this.noise(2100, 900, .06, .5); this.tone(170, 90, .09, .6); }
  parry() { if (!this.ready()) return; this.tone(1318, 1310, .55, .22, { dirty: false, wet: .8 }); this.tone(1976, 1970, .45, .16, { dirty: false, wet: .8 }); this.noise(6000, 2500, .10, .6, { wet: .5 }); this.tone(240, 70, .16, .8); }
  crack() { if (!this.ready()) return; this.noise(2400, 400, .22, .9, { q: .4, wet: .5 }); this.tone(300, 60, .22, .8, { type: 'square' }); }
  gate() { if (!this.ready()) return; for (const [f, g, a] of [[55, 110, 0], [220, 660, .05], [331, 990, .10]]) this.tone(f, g, .9, .22, { at: a, type: 'sawtooth', dirty: false, wet: .8, a: .12 }); this.glass(1.1, .3); }
  storm() { if (!this.ready()) return; for (let i = 0; i < 6; i++) this.noise(240 + i * 60, 900 + r(0, 700), .95, .42, { at: i * .8, q: 1.1, a: .4, wet: .3 }); this.tone(60, 42, 4.6, .4, { a: .5 }); }
  // ร่างลวง: เป่าลมเข้าฟืดเดียว กับลมรั่วปู้ดป้าดวนไปมา   ภาพเซลฟี่: กระดาษขาด
  inflate() { if (!this.ready()) return; this.noise(500, 2600, .16, .4, { q: 1.6, a: .05 }); this.tone(190, 640, .17, .28, { type: 'triangle', dirty: false, a: .03 }); this.tone(700, 1050, .07, .14, { at: .15, type: 'square', dirty: false }); }
  deflate(v = 1) { if (!this.ready()) return; for (let i = 0; i < 9; i++) { const f = 430 - i * 28 + (i % 2 ? 90 : 0); this.tone(f, f * .8, .07, .20 * v * (1 - i * .07), { at: .05 + i * .07, type: 'sawtooth', dirty: false }); } this.noise(1800, 700, .62, .22 * v, { at: .04, q: 1.4, a: .02 }); }
  paper() { if (!this.ready()) return; for (let i = 0; i < 5; i++) this.noise(2600 + i * 500, 5200, .05, .5 - i * .05, { at: i * .035, q: .7 }); this.noise(1200, 6000, .2, .45, { a: .02, q: .5 }); }
  mark() { if (!this.ready()) return; this.tone(780, 1560, .14, .18, { type: 'square', dirty: false, wet: .4 }); }
  charged() { if (!this.ready()) return; [784, 988, 1318].forEach((f, i) => this.tone(f, f, .16, .16, { at: i * .06, dirty: false, wet: .4, type: 'triangle' })); }
  // เสียงประจำลำโพง: เบสหนักสั้น วูบคลื่น เสียงหอน และแฉลบไฮแฮตเข้าจังหวะ
  bass(v = 1) { if (!this.ready()) return; this.tone(150, 41, .34, 1.15 * v, { wet: .1 }); this.tone(62, 36, .5, .8 * v); this.noise(3200, 900, .03, .5 * v, { q: .5 }); }
  hat(v = .12) { if (!this.ready()) return; this.noise(9000, 7600, .045, v, { q: .7, type: 'highpass' }); }
  shot(big) { if (!this.ready()) return; const k = r(.96, 1.05); this.bass(big ? 1.2 : .75); this.tone(big ? 420 : 560 * k, big ? 48 : 95, big ? .6 : .26, big ? .5 : .32, { type: 'sawtooth', wet: .3 }); if (big) this.noise(900, 120, .6, .7, { type: 'lowpass', wet: .5 }); }
  howl() { if (!this.ready()) return; this.tone(1500, 2900, .34, .12, { type: 'sawtooth', dirty: false, wet: .7, a: .02 }); this.tone(1530, 3050, .30, .09, { type: 'square', dirty: false, wet: .7, a: .02 }); this.bass(.8); }
  toss() { if (!this.ready()) return; this.tone(180, 420, .24, .25, { type: 'triangle', dirty: false }); this.swing(2); }
  back() { if (!this.ready()) return; this.tone(240, 900, .30, .22, { type: 'sawtooth', dirty: false, a: .04 }); this.noise(500, 3200, .28, .25, { a: .12 }); }
  // เสียงประจำกล้อง: ชัตเตอร์สองจังหวะ แฟลชอัดประจุหวีดสูง และมอเตอร์กรอฟิล์ม
  shutter(at = 0, v = 1) { if (!this.ready()) return; this.noise(4800, 3000, .018, .8 * v, { at, q: .6 }); this.tone(900, 300, .03, .3 * v, { at, type: 'square', dirty: false }); this.noise(3000, 1700, .026, .7 * v, { at: at + .055, q: .6 }); }
  whine() { if (!this.ready()) return; this.tone(1400, 7200, .34, .06, { a: .06, dirty: false, wet: .3 }); this.tone(700, 3600, .34, .05, { a: .1, dirty: false, type: 'triangle' }); }
  flash(big) { if (!this.ready()) return; this.shutter(0, 1); this.noise(9000, 2200, big ? .5 : .24, big ? 1 : .8, { q: .4, wet: .7 }); this.tone(240, 60, .16, .8); this.tone(5200, 3800, .3, .07, { dirty: false, wet: .8 }); }
  film() { if (!this.ready()) return; for (let i = 0; i < 6; i++) this.noise(1900 + i * 160, 1300, .02, .32, { at: i * .032, q: 2 }); this.shutter(.22, .7); }
  freeze() { if (!this.ready()) return; this.tone(2200, 640, .30, .12, { type: 'triangle', dirty: false, wet: .8 }); this.shutter(.03, .5); }
  rewind() { if (!this.ready()) return; this.tone(260, 2400, .20, .18, { type: 'sawtooth', dirty: false, a: .02 }); for (let i = 0; i < 7; i++) this.noise(2600 + i * 300, 1800, .016, .3, { at: i * .024, q: 2 }); this.swing(2); }
  beep(last) { if (!this.ready()) return; this.tone(last ? 1760 : 1175, last ? 1760 : 1175, last ? .26 : .11, .22, { type: 'square', dirty: false, wet: .3 }); }
  jump() { if (!this.ready()) return; this.tone(210, 430, .11, .20, { dirty: false }); this.noise(500, 1500, .09, .14); }
  fall() { if (!this.ready()) return; this.tone(880, 140, .85, .22, { type: 'triangle', dirty: false, wet: .4 }); }
  grab() { if (!this.ready()) return; this.tone(200, 120, .08, .6); this.noise(900, 400, .07, .5); }
  bell(n = 1) { if (!this.ready()) return; for (let i = 0; i < n; i++) { this.tone(660, 655, .7, .30, { at: i * .17, dirty: false, wet: .6 }); this.tone(1590, 1580, .45, .13, { at: i * .17, dirty: false, wet: .6 }); this.noise(4000, 1500, .03, .4, { at: i * .17 }); } }
  warn() { if (!this.ready()) return; for (let i = 0; i < 3; i++) this.tone(440, 440, .13, .2, { at: i * .22, type: 'square', dirty: false }); this.tone(60, 34, 1.4, .9); }
  end(win) { if (!this.ready()) return; (win ? [523, 659, 784, 1047] : [440, 370, 311]).forEach((f, i) => this.tone(f, f, .28, .24, { at: i * .12, type: 'triangle', dirty: false, wet: .5 })); }
  bong(v = .6) { if (!this.ready()) return; for (const [f, d, k] of [[164, 1.5, 1], [331, 1.1, .5], [447, .7, .35], [689, .4, .25]]) this.tone(f, f * .985, d, .5 * v * k, { dirty: false, wet: .5 }); this.noise(1800, 700, .05, .4 * v); }
  leak() { if (!this.ready()) return; this.tone(r(300, 420), 210, .07, .13, { type: 'square', dirty: false }); }
  note(n, last) { if (!this.ready()) return; const f = 523 * 2 ** (n / 12) * (last ? 1.06 : 1); this.tone(f, f, .16, .16, { type: 'triangle', dirty: false, wet: .4 }); this.tone(f * 2, f * 2, .08, .06, { dirty: false }); }
  step() { if (!this.ready()) return; this.noise(420, 180, .045, .16, { type: 'lowpass' }); }
}
