// ก้ามแยกพิภพ: ก้ามปูยักษ์กรีดพื้นเป็นรอย แล้วพื้นสองข้างรอยไถลสวนทางกัน เหมือนใบกรรไกรสองใบ
// - ยืนที่โคนรอยมองไปทางหมุด: ข้างขวาไหลเข้าหาโคน ข้างซ้ายไหลออก   ไถลครั้งที่สองกลับทางเสมอ แล้วรอยปิด
// - พื้นไถลไม่เจ็บ คนบนพื้นขยับ ตี กัน กระโดดได้ปกติ   เจ็บเฉพาะคนที่ยืนคร่อมรอยพอดี   เจ้าของก็ไหลเหมือนทุกคน
// - ใครฟาดหมุดปลายรอย พื้นไถลทันทีแบบกลับทาง   ฟาดตอนเจ้าของกำลังสั่ง ก็กลับทางเหมือนกัน
// - ไหลไปสุดแค่ริมขอบ ไม่ตกเอง แต่ยืนหมิ่นพอดีให้หมัดถัดไปส่งลง   ช่องว่างกลางฉากนับเป็นขอบ
// - หลายรอยซ้อนกัน: ใครอยู่ใกล้รอยไหนสุดไปกับรอยนั้นรอยเดียว ใกล้เท่ากันพอดี = ไม่ไปไหน
// - กรีดซ้ำที่เดิม พื้นตรงนั้นร่วนแล้ว ได้รอยสั้นและตื้น (แทบไม่เจ็บ) ต้องเดินไปที่ใหม่ก่อนจึงได้รอยเต็ม
// - ลมแรง (ร่มกางเป่า) พัดผ่านรอย ทรายกลบรอยหาย และพื้นแถวนั้นร่วน เจ้าของต้องย้ายที่ก่อนจึงกรีดได้รอยเต็ม
// - เวลาหยุดทับรอยตรงไหน รอยนั้นหยุดทั้งเส้น พอปล่อยจึงไปต่อ
export const LONG = 5.5, WIDE = 1.8, ON = .42, RUN = 16, LIFE = 360, WARN = 17, FLIP = 13, GO = 24, FAR = 2.4, BIG = 3, SKY = 2.8, PIN = .8; // รอยยาว / กว้างข้างละ / คร่อมรอย / กรีดกี่ tick / รอยอยู่นาน / เตือนก่อนไถล / เตือนเมื่อฟาดหมุด / ไถลกี่ tick / ไกล / ไกลตอนอัลติ / วงใต้ตัวตอนหนีบฟ้า / หมุดใหญ่แค่ไหน
import { eyes } from '../maps.js';
const light = o => ({ light: 1, sub: 1, ...o }), heavy = o => ({ skill: 1, sub: 1, ...o });
const FARS = ['amp', 'cam', 'kite']; // ของที่ยิงจากไกล (บอตใช้)
export const DASH = { v: 11.5 }; // ปูไถลข้างเร็วแค่ไหน
const LOOSE = ['air', 'fall', 'ledge', 'climb', 'spawn', 'win'], LAID = { skill: 'claw_x', hold: 'claw_h', rskill: 'claw_t' }, DRAGGED = { ...LAID, rskill: 'claw_x' }; // เหวี่ยงรอยได้ครั้งเดียวต่อหนึ่งรอย ครั้งต่อไปวิ่ง+สกิล = สั่นพื้นแทน
const ev = (S, w, type, f, more) => S.emit(w, 'claw.' + type, { id: f.id, x: f.x, z: f.z, ...more });
// จุดเทียบกับรอย: u = ไกลจากโคนตามรอย   s = ห่างรอย (บวก = ข้างขวา)   ใช้ได้ทั้งกติกา บอต และภาพ
export const where = (M, n, o) => { const s = M.sin(n.a), c = M.cos(n.a), dx = o.x - n.x, dz = o.z - n.z; return { u: dx * s + dz * c, s: dz * s - dx * c }; };
export const pin = (M, n) => ({ x: n.x + M.sin(n.a) * n.l, z: n.z + M.cos(n.a) * n.l });
export const ready = n => !!n && n.c >= n.l && !n.w && !n.g, live = n => !!n && (n.w > 0 || n.g > 0);
export const next = n => n.n ? -n.d : 1; // ครั้งหน้าไถลทางไหน 1 = ขวาเข้า ซ้ายออก
const inside = (M, n, o) => { const q = where(M, n, o); return (q.u > -.2 && q.u < n.l + .2 || n.g > 0 && n.hits.includes(o.id)) && M.abs(q.s) < (n.big ? 99 : WIDE) ? q : null; }; // อยู่ในแถบตอนเริ่มไถลแล้วไปจนสุดทาง แม้เลยปลายรอย
// คนนี้ไปกับรอยไหน และไปทางไหน (ทิศยาวหนึ่ง)   null = ไม่ไปไหน   lines = รอยที่กำลังเตือนหรือไถล
export function drift(M, lines, o) {
  let best = null, bd = 1e9, tie = 0; for (const n of lines) { const q = inside(M, n, o); if (!q) continue; const d = M.abs(q.s); if (M.abs(d - bd) < 1e-6) tie = 1; else if (d < bd) { bd = d; best = [n, q]; tie = 0; } }
  if (!best || tie) return null; const [n, q] = best, k = (q.s >= 0 ? -1 : 1) * n.d; return { n, s: q.s, dx: M.sin(n.a) * k, dz: M.cos(n.a) * k };
}
const loose = o => o.out || o.y > .25 || LOOSE.includes(o.st);
export const linesOf = w => w.f.filter(f => !f.out && f.k && f.k.ln).map(f => f.k.ln);
export const SOFT = { r: 2.6, t: 300, l: 2.2 }; // พื้นร่วน: รัศมีกี่เมตรจากจุดที่กรีดล่าสุด นานกี่ tick เหลือรอยยาวเท่าไร
export const soft = (M, f) => f.k.o.some(o => (o.x - f.x) * (o.x - f.x) + (o.z - f.z) * (o.z - f.z) < SOFT.r * SOFT.r);
const land = (S, w, x, z, pad = .5) => S.rad(w, x, z) <= w.R - pad;
// กรีดรอยจาก x z ไปทาง a   ตัดหัวท้ายที่ไม่มีพื้นออก ช่องว่างกลางทางข้ามได้
function slit(S, w, f, x, z, a, l, big = 0, r = 0) {
  const s = S.Math.sin(a), c = S.Math.cos(a); let i = 0; for (; i < 60 && l > 1.4 && !land(S, w, x, z); i++) { x += s * .2; z += c * .2; l -= .2; } for (; i < 120 && l > 1.4 && !land(S, w, x + s * l, z + c * l); i++) l -= .2;
  f.k.ln = { x, z, a, l, c: 0, t: 0, n: 0, d: 1, w: 0, g: 0, p: 0, y: 0, big, r, sw: 0, tx: x, tz: z, by: f.id, hits: [] }; ev(S, w, 'cut', f, { cx: x, cz: z, dir: a, l, big });
}
// หัวรอยโดนส่งกลับ: กรีดย้อนไปหาเจ้าของ เจ็บใครเป็นของคนที่ส่งกลับ
function back(S, w, f, by) { const n = f.k.ln; if (!n || n.c >= n.l) return; Object.assign(n, { x: n.tx, z: n.tz, a: S.wrap(n.a + S.Math.PI), l: S.Math.max(1.6, n.c + 1.4), c: 0, by: by.id, hits: [] }); }
const arm = (S, w, f, d, t, p, by) => { const n = f.k.ln; n.d = d; n.w = t; n.p = p; n.by = by; };

// ฉากสาธิต: วางรอยพร้อมใช้จากเราไปหาเขา
function lay(f, o, off = 0) { const a = Math.atan2(o.x - f.x, o.z - f.z) + off; f.k.ln = { x: f.x + Math.sin(a) * .35, z: f.z + Math.cos(a) * .35, a, l: LONG, c: LONG, t: 0, n: 0, d: 1, w: 0, g: 0, p: 0, y: 0, big: 0, tx: 0, tz: 0, by: f.id, hits: [] }; }
const see0 = L => Math.round(L.see * .8); // บอตเห็นก้ามเงื้อช้าแค่ไหน
const CLAW = {
  id: 'claw',
  item: { name: 'ก้ามแยกพิภพ', style: 'สายแยกแผ่นดิน', range: 'ผสม', quirk: 'กรีดพื้นเป็นรอย แล้วสั่งให้สองฝั่งไถลสวนทางกัน ระวังคนฟาดหมุดให้พื้นพาเราไปเอง',
    slots: { atk: 'claw_1', skill: 'claw_s', hold: 'claw_h', dash: 'claw_d', rskill: 'claw_r', jatk: 'claw_j', jskill: 'claw_v', gatk: 'claw_g', gskill: 'claw_k', ult: 'claw_u' } },
  weak: [
    { text: 'ฟาดหมุดปลายรอย พื้นกลับทาง   ลมร่มเป่าผ่าน รอยหายเลย', on: ['claw_x'], cue: 'ฟาดหมุด!' },
    { text: 'พื้นเริ่มสั่น กระโดดให้ลอยตอนมันไถล จะไม่ไปไหนเลย', on: ['claw_x', 'claw_u'], cue: 'โดด!' },
    { text: 'ก้ามเงื้อสูง ก้าวออกข้าง รอยกรีดวิ่งตรงอย่างเดียว', on: ['claw_s'] },
  ],
  moves: {
    claw_1: { light: 1, name: 'หนีบ', from: 6, to: 8, next: 13, len: 28, dmg: 6, reach: 1.5, side: .7, step: 2.8, push: 1.4, stun: 21, react: 'headL', chain: 'claw_3' },
    claw_3: light({ name: 'ดีดก้าม', from: 11, to: 14, next: 24, len: 42, dmg: 9, lv: 2, reach: 1.7, side: .8, step: 3, push: 5.6, up: 5, react: 'launch' }),
    claw_s: { skill: 1, aim: 1, name: 'กรีดพิภพ', from: 19, to: 19, next: 99, len: 34, dmg: 0, hold: 'claw_h', quiet: 1 },
    claw_h: heavy({ aim: 1, name: 'กรีดขวาง', from: 26, to: 26, next: 99, len: 42, dmg: 0, quiet: 1 }),
    claw_c: heavy({ name: 'โดนรอยกรีด', dmg: 9, lv: 2, push: 1.6, stun: 20, react: 'gut' }),
    claw_x: { skill: 1, name: 'ขยับพิภพ', hold: 'claw_h', from: WARN, to: WARN, next: 99, len: 27, dmg: 0, quiet: 1 },
    claw_l: heavy({ name: 'ขาแยก', dmg: 12, lv: 3, push: 4.6, up: 5.6, react: 'blast' }),
    claw_c0: heavy({ name: 'โดนรอยตื้น', dmg: 2, lv: 1, push: 1.4, stun: 24, react: 'gut' }), claw_l0: heavy({ name: 'ขาแยก', dmg: 4, lv: 2, push: 4, up: 5, react: 'launch' }), // รอยบนพื้นร่วน ตื้นจนแทบไม่เจ็บ
    claw_d: { light: 1, name: 'ปูไถลข้าง', from: 11, to: 19, next: 99, len: 42, dmg: 9, lv: 2, reach: 1.45, side: .8, push: 4.4, up: 4.6, react: 'launch' },
    claw_r: { skill: 1, name: 'วิ่งไถพื้น', from: 19, to: 34, next: 99, len: 55, dmg: 6, lv: 2, reach: 1.05, side: .7, push: 5, up: 5, react: 'launch' },
    claw_t: { skill: 1, name: 'ลากปลายรอย', from: 17, to: 17, next: 99, len: 36, dmg: 0, quiet: 1 },
    claw_j: { light: 1, name: 'ก้ามปักพื้น', air: 1, lv: 2, from: 12, to: 60, next: 99, len: 90, dmg: 6, shape: 'round', reach: 1.4, push: 3.6, up: 4.6, react: 'launch', drop: 1, land: 22 },
    claw_b: heavy({ name: 'รอยดีดเด้ง', dmg: 7, lv: 2, push: 1.4, up: 7.2, react: 'launch' }),
    claw_v: { skill: 1, name: 'หนีบฟ้า เลื่อนดิน', air: 1, from: 12, to: 12, next: 99, len: 36, dmg: 0, quiet: 1 },
    claw_g: { light: 1, name: 'หนีบหมัด', parry: { win: 14, to: 'claw_g2' }, len: 44 },
    claw_g2: light({ name: 'หนีบคืน', lv: 2, from: 11, to: 14, next: 99, len: 36, dmg: 7, reach: 2.2, shape: 'cone', ang: 1.2, step: 5, push: 5, up: 5, react: 'launch' }),
    claw_k: { skill: 1, name: 'หดเข้ากระดอง', parry: { win: 14, heavy: 1, to: 'claw_k2' }, len: 46, quiet: 1 },
    claw_k2: heavy({ name: 'ถีบหลังกระดอง', lv: 3, from: 15, to: 18, next: 99, len: 44, dmg: 7, shape: 'round', reach: 1.9, push: 4, up: 6.4, react: 'blast', quiet: 1 }),
    claw_u: { skill: 1, aim: 1, name: 'ผ่ากลางพิภพ', lv: 3, from: 30, to: 30, next: 199, len: 60, dmg: 0, ult: 1, quiet: 1 },
    claw_uc: heavy({ name: 'รอยผ่าพิภพ', dmg: 10, lv: 3, push: 3, up: 5, react: 'blast' }),
  },
  // ln = รอย: x z โคน  a ทิศ  l ยาว  c กรีดไปถึงไหน  n ไถลไปกี่ครั้ง  d ทาง  w เตือนอีกกี่ tick  g ไถลอีกกี่ tick  p 1 = คนอื่นสั่งหรืออัลติ ยกเลิกไม่ได้  y มุมที่ยังต้องลาก  by คนที่ได้ดาเมจ
  // v = พื้นใต้ก้ามที่หนีบฟ้า   m = คนที่พื้นพาไปหลังรับหมัด   to = คนที่จะสวนกลับ   o = สามจุดล่าสุดที่กรีด พื้นยังร่วน   far = กรีดขวางไกลกี่เมตร   j = เพิ่งลงพื้น
  state: () => ({ ln: null, v: null, m: null, j: 0, to: null, o: [], far: 3.5 }),
  slots: f => ready(f.k?.ln) ? { ...CLAW.item.slots, ...(f.k.ln.sw ? DRAGGED : LAID) } : null,
  act(S, w, f, q, m, u) {
    const k = f.k, M = S.Math, id = f.move, t = f.t, o = S.nearest(w, f), fx = M.sin(f.face), fz = M.cos(f.face), end = () => { if (t >= m.len) S.set(f, 'idle'); return true; }, still = () => { u.drag(.75); u.move(); u.clampEdge(); }, aim = () => { if (o) f.face = S.dirTo(f, o); };
    if (id === 'claw_s' || id === 'claw_h') {
      still(); if (t < m.from - 6) aim(); if (id === 'claw_h' && t === m.from - 10) k.far = o ? M.max(2, M.min(4.6, S.hyp(o.x - f.x, o.z - f.z))) : 3.5; if (t !== m.from) return end(); // กรีดขวาง: เล็งไกลใกล้ไว้ก่อน 10 tick ขยับทันก็หลบได้
      const len = soft(M, f) ? SOFT.l : LONG; k.o = [...k.o.slice(-2), { x: f.x, z: f.z, t: 0 }];
      if (id === 'claw_s') slit(S, w, f, f.x + fx * .35, f.z + fz * .35, f.face, len, 0, len < LONG ? 1 : 0);
      else { const d = len < LONG ? 2 : k.far || 3.5, a = S.wrap(f.face - M.PI / 2); slit(S, w, f, f.x + fx * d - M.sin(a) * len / 2, f.z + fz * d - M.cos(a) * len / 2, a, len, 0, len < LONG ? 1 : 0); }
      return end();
    }
    if (id === 'claw_x') { still(); if (t === 1 && ready(k.ln)) { arm(S, w, f, next(k.ln), WARN, 0, f.id); ev(S, w, 'warn', f, { dir: k.ln.a, d: k.ln.d }); } return end(); }
    if (id === 'claw_t') { still(); if (t < 10) aim(); if (t === m.from && ready(k.ln)) { const n = k.ln; n.sw = 1; const r = o ? S.wrap(M.atan2(o.x - n.x, o.z - n.z) - n.a) : .7; n.y = M.max(-.7, M.min(.7, r + (r < 0 ? -.25 : .25))); n.hits = []; ev(S, w, 'drag', f); } return end(); }
    if (id === 'claw_g2' || id === 'claw_k2') { const v = k.to && w.f.find(p => p.id === k.to.by && !p.out); if (v && t < m.from) f.face = S.dirTo(f, v); return false; } // พื้นพาเขาไปแล้ว หันตามไปหนีบให้ถึงตัว
    if (id === 'claw_d') { // เดินข้างแบบปู: อ้อมไปหาด้านข้างเขา
      if (t < 5) aim(); if (t < 18 && t > 3) { const d = o ? S.hyp(o.x - f.x, o.z - f.z) : 3, a = f.face + (d > 1.3 ? M.max(0, 1.15 - t * .075) : 0); f.vx = M.sin(a) * (d > 1.1 ? DASH.v : 2); f.vz = M.cos(a) * (d > 1.1 ? DASH.v : 2); u.move(); u.clampEdge(); if (o && t < 14) f.face = S.dirTo(f, o); } else still(); return end();
    }
    if (id === 'claw_r') {
      if (t < 9) aim(); if (t < m.from) { still(); return true; } if (t === m.from) { const r = soft(M, f) ? 1 : 0; k.o = [...k.o.slice(-2), { x: f.x, z: f.z, t: 0 }]; slit(S, w, f, f.x + fx * .3, f.z + fz * .3, f.face, r ? SOFT.l : 3.6, 0, 1); }
      if (t <= m.to) { f.vx = fx * 12; f.vz = fz * 12; u.move(); u.clampEdge(); } else still(); return end();
    }
    if (id === 'claw_v') { // หนีบฟ้าไว้ ตัวเราอยู่กับที่ พื้นข้างล่างต่างหากที่เลื่อน
      f.vx *= .7; f.vz *= .7; f.vy = t < 8 ? M.max(f.vy * .8, 1.6) : 0; f.y += f.vy / S.HZ; u.move();
      if (t === m.from - 1) { let dx = u.ix, dz = u.iz; if (u.mag < .3) { dx = o ? f.x - o.x : -fx; dz = o ? f.z - o.z : -fz; } const l = S.hyp(dx, dz) || 1; k.v = { x: f.x, z: f.z, dx: dx / l, dz: dz / l, t: 0 }; ev(S, w, 'sky', f, { dx: k.v.dx, dz: k.v.dz }); }
      if (t > 28 && f.buf.atk > 0) { k.v = null; f.vy = 0; S.start(w, f, 'claw_j', q); return true; } if (t >= m.len) { k.v = null; f.vy = 0; S.set(f, 'jump'); } return true;
    }
    if (id === 'claw_u') { still(); if (t < 22) aim(); if (t === m.from) CLAW.cast(S, w, f); return end(); }
  },
  cast(S, w, f) { const M = S.Math, s = M.sin(f.face), c = M.cos(f.face); let b = 0, l = 0; for (; b < 12 && land(S, w, f.x - s * (b + .3), f.z - c * (b + .3)); b += .3); for (; l < 14 && land(S, w, f.x + s * (l + .3), f.z + c * (l + .3)); l += .3); slit(S, w, f, f.x - s * b, f.z - c * b, f.face, M.max(2, b + l), 1); },
  // รับได้: พื้นใต้คนตีเลื่อนไปข้างๆ (ไพ่ตายหมัดหนัก = เลื่อนผ่านตัวเราไปข้างหลัง)
  parried(S, w, o, f) { const M = S.Math; o.k.to = { by: f.id }; if (o.move === 'claw_k') { const dx = o.x - f.x, dz = o.z - f.z, d = S.hyp(dx, dz) || 1, l = d + 1.3; o.k.m = { by: f.id, dx: dx / d * l / 10, dz: dz / d * l / 10, t: 10 }; } else o.k.m = { by: f.id, dx: -M.cos(o.face) * .15, dz: M.sin(o.face) * .15, t: 10 }; ev(S, w, 'aside', o, { to: f.id }); },
  touch(S, w, o, f, m, arc) { const n = o.k.ln; if (!n || n.big || n.c < n.l || n.g || n.p) return; const p = pin(S.Math, n); if (!arc(p.x, p.z, PIN)) return; const d = n.w ? -n.d : -next(n); arm(S, w, o, d, FLIP, 1, f.id); ev(S, w, 'pin', o, { to: f.id, cx: p.x, cz: p.z, dir: n.a, d }); },
  bait(S, w, o) { const n = o.k.ln; return n && !n.big && n.c >= n.l && !n.g && !n.p ? pin(S.Math, n) : null; },
  flying(f) { const n = f.k?.ln; return n && n.c < n.l && !n.big ? [{ x: n.tx, z: n.tz, back }] : []; }, // หัวรอยที่กำลังวิ่ง โดนส่งกลับได้
  // รอยวางอยู่บนพื้นแผ่นไหน (ดูที่กลางรอย) ก็ไปกับแผ่นนั้นทั้งเส้น หมุนด้วย
  carry(S, w, f, move) { const n = f.k.ln; if (!n) return; const M = S.Math, h = n.l / 2, q = { x: n.x + M.sin(n.a) * h, z: n.z + M.cos(n.a) * h, face: n.a }; move(q, .05); n.a = q.face; n.x = q.x - M.sin(n.a) * h; n.z = q.z - M.cos(n.a) * h; },
  tick(S, w, f) { const L = w.f.filter(o => !o.out && o.item === 'claw' && o.k && 'ln' in o.k); if (L[0] === f) shift(S, w, L); }, // คิดทุกรอยพร้อมกันครั้งเดียว ใครเป็นผู้เล่น 0 จึงไม่มีผล
  guide: {
    rule: 'กรีดพื้นเป็นรอย กดสกิลอีกที สองฝั่งไถลสวนทางกัน ใครฟาดหมุดปลายรอย พื้นกลับทาง',
    tips: {
      claw_1: ['หนีบหนึ่งที กดอีกทีดีดเขาลอย', 'ใช้ตอนยืนใกล้กัน หรือตอนพื้นพาเขามาหาเรา'],
      claw_s: ['กรีดพื้นเป็นรอยยาวตรงไปหาเขา', 'ใช้ตอนเขาอยู่ห่าง แล้วกดสกิลอีกทีให้พื้นไถล'],
      claw_h: ['กรีดรอยขวางไว้ตรงตัวเขา', 'ใช้ตอนเขาอยู่ใกล้ขอบ พื้นจะพาเขาออกข้าง'],
      claw_d: ['วิ่งข้างแบบปู อ้อมไปหนีบเขาลอย', 'ใช้ตอนเขาอยู่ห่างสองสามก้าว'],
      claw_r: ['ไถก้ามไปกับพื้นชนเขา ทิ้งรอยสั้นไว้ข้างหลัง', 'ใช้ตอนวิ่งเข้าหา ได้ทั้งชนทั้งรอย'],
      claw_j: ['ปักก้ามลงพื้น ลงบนรอยแล้วคนบนรอยเด้ง', 'ใช้ตอนโดดอยู่เหนือตัวเขา หรือเหนือรอยเรา'],
      claw_v: ['หนีบฟ้าค้างไว้ พื้นข้างล่างเลื่อนไปทางที่ดัน', 'ใช้ลากเขามาใต้ตัว แล้วกดตีปักลงไป'],
      claw_g: ['ตั้งท่ารอ เขาตีมา พื้นพาเขาหลบข้าง แล้วหนีบคืน', 'ใช้ตอนเขาเข้ามาตี รับท่าหนักไม่ได้'],
      claw_k: ['หดเข้ากระดอง เขาไถลผ่านไปข้างหลัง แล้วโดนถีบ', 'ใช้ตอนเขาง้างสกิลใส่เรา'],
      claw_u: ['ผ่าทั้งสนามเป็นสองซีก ไถลไปแล้วไถลกลับ', 'ใช้ตอนเขาอยู่ตรงหน้า เราก็ไหลด้วยนะ'],
      claw_x: ['พื้นสองข้างรอยไถลสวนทาง คนคร่อมรอยลอย', 'ใช้ตอนเขายืนบนรอย หรือยืนฝั่งที่ไหลไปขอบ'],
      claw_t: ['เหวี่ยงปลายรอยไปหาเขา', 'ใช้ตอนวิ่งอยู่ แล้วเขาหลบออกจากรอยไปแล้ว'],
    },
    forms: [{ name: 'ตอนมีรอยอยู่บนพื้น', how: 'กดสกิลกรีดไว้แล้ว ลูกศรบนพื้นบอกว่าใครไปทางไหน', gap: 2.6, set: lay, show: { claw_h: { gap: 3.4, me: '10-50 skill' }, claw_t: { gap: 3, me: '0-20 run fwd, 16 skill', set: (f, o) => lay(f, o, .5) } } }],
    show: { claw_s: { gap: 3.4, len: 120 }, claw_h: { gap: 3.4, me: '10-60 skill', len: 130 }, claw_d: { gap: 3 }, claw_r: { gap: 3.2 }, claw_v: { gap: 1.8, me: '8 jump, 18 skill, 50 atk' }, claw_u: { gap: 3, len: 190 } },
  },
  chase: { foes: ['glove', 'umb', 'cam', 'hook', 'kite'], laws: ['ice', 'moon', 'wind', 'glass'], hp: [50, 42], back: 'ปูเดินข้างหนีออกจากกระเป๋าโจร กว่าโจรจะรู้ มันก็ถึงบ้านคุณแล้ว',
    say: [[(f, o, d) => ready(f.k.ln) && d < 5, ['claw_x'], 'รอยสวยดี ไม่เห็นขยับเลย กดสกิลอีกทีไม่เป็นเหรอ'], [(f, o, d) => !f.k.ln && d > 2.5, ['claw_s', 'claw_h'], 'ปูไม่กรีดพื้น ก็แค่ปูธรรมดานะ']] },
  bot: {
    rush: .3, near: 1.4, range: true, cut: 3, side: 4.2, back: .06, shell: .03, // cut = อยากกรีดแค่ไหน  back = เดินข้างถอยออกบ่อยแค่ไหน  side = ปูไถลข้างจากไกลสุดกี่เมตร
    think(c) {
      const { w, me, o, q, b, L, s, d, r, nx, nz, R, go } = c, k = me.k, n = k.ln, down = ['down', 'air', 'rise'].includes(s.st), free = ['idle', 'walk', 'run'].includes(me.st);
      if (d < 1.8 && s.st === 'atk' && b.gk !== s.seq) { b.gk = s.seq; const x = R(); if (x < L.block * .13) { q.guard = q.atk = true; return true; } if (x < L.block * (.13 + CLAW.bot.shell)) { q.guard = q.skill = true; return true; } }
      if (n && n.p && n.w > 0 && inside(Math, n, me) && b.jk !== w.tick - n.t && R() < L.block * .3) { b.jk = w.tick - n.t; q.jump = true; return true; } // เขาฟาดหมุดเรา โดดหนีพื้นของตัวเอง
      if (me.ult >= 100 && d < 6 && !down && s.st !== 'atk' && R() < L.rate) { q.ult = true; return true; }
      if (!free) return false;
      if ((!n || n.n && !live(n)) && !down && d > 2.2 && d < 6 && s.st === 'atk' && s.t > 22 && b.cx !== s.seq && !soft(Math, me)) { b.cx = s.seq; if (R() < .35 + L.block * .5) { q.skill = true; b.load = 0; return true; } } // เขาเพิ่งพลาด กรีดใส่ตอนยังขยับไม่ได้
      const far = FARS.includes(s.item); // คนยิงไกล: ถอยไปกรีดใหม่มีแต่เสีย ขี่พื้นของตัวเองเข้าไปหาแทน
      if (far && d > 1.8 && !live(n) && eyes.rad(w, me.x, me.z) > w.R - 2.2 && s.st !== 'atk') { const l = Math.hypot(me.x, me.z) || 1; go(-me.x / l + nx * .5, -me.z / l + nz * .5, true); return true; } // หลังชิดขอบโดนคลื่นทีเดียวก็ตก เข้ากลางก่อน
      if (far && d > 2.3 && ready(n)) { const m = where(Math, n, me), dir = next(n); if (m.u > -.6 && m.u < n.l - 1 && Math.abs(m.s) < WIDE - .1 && Math.cos(Math.atan2(nx, nz) - n.a) > .75) { if (m.s * dir < -.1) { q.skill = true; b.load = 0; go(nx, nz, true); return true; } go(Math.cos(n.a) * dir * .8 + nx * .6, -Math.sin(n.a) * dir * .8 + nz * .6, true); return true; } }
      if (ready(n)) {
        const u = where(Math, n, s), on = u.u > -.1 && u.u < n.l + .1 ? Math.abs(u.s) : 9, dir = next(n), side = u.s >= 0 ? 1 : -1, to = -side * dir, mine = inside(Math, n, me);
        const ex = s.x + Math.sin(n.a) * to * 2, ez = s.z + Math.cos(n.a) * to * 2, toMe = Math.hypot(ex - me.x, ez - me.z), rim = eyes.rad(w, ex, ez) > w.R - .5;
        if (!down && d > 1.5 && (on < ON + .2 || on < WIDE && (rim || toMe < 2.2 && d > 2.4))) { if (R() < L.rate * (on < ON + .2 ? 2.4 : 1)) { q.skill = true; b.load = 0; return true; } }
        if (on > WIDE && d > 2.4 && d < 5 && u.u > .5 && u.u < n.l + .5 && me.st === 'run' && R() < L.rate * .7) { q.skill = true; go(nx, nz, true); return true; }
        if (on > WIDE && !down && d > 2.4 && d < 6 && s.st !== 'atk' && R() < L.rate * 1.1) { q.skill = true; b.load = 1; return true; } // เขาออกไปนอกแถบ: ขู่ให้พื้นสั่นแล้วกรีดขวางใหม่
        if (on < .7 && d < 2.6 && R() < L.rate * .5) { q.jump = true; b.v = 0; return true; }
        if (mine && !far && d > 2.6 && R() < .5) { go(Math.cos(n.a) * (mine.s < 0 ? 1 : -1) , -Math.sin(n.a) * (mine.s < 0 ? 1 : -1)); return true; }
      } else if ((!n || n.n && !live(n)) && soft(Math, me) && !down && d > 2) { if (!b.os) b.os = R() < .5 ? 1 : -1; if (eyes.rad(w, me.x + nz * b.os * 1.2, me.z - nx * b.os * 1.2) > w.R - 1) b.os = -b.os; go(nz * b.os * .9 + nx * .3, -nx * b.os * .9 + nz * .3, true); return true; // พื้นร่วน เดินข้างไปหาที่ใหม่
      } else if (!n || n.n) { if (!live(n) && !down && d > 2 && d < 6 && s.st !== 'atk' && R() < L.rate * CLAW.bot.cut) { q.skill = true; b.load = R() < .3 || eyes.rad(w, s.x, s.z) > w.R - 2 && R() < .5 ? 1 : 0; if (d > 3 && me.st === 'run' && R() < .6) go(nx, nz, true); return true; } }
      if (d < 2.6 && !far && !down && s.st !== 'atk' && !s.st.startsWith('hurt') && eyes.rad(w, me.x, me.z) < w.R - 2.4 && R() < CLAW.bot.back) { b.out = w.tick + 26; b.os = R() < .5 ? 1 : -1; } // เดินข้างแบบปูถอยไปกรีดใหม่
      if (b.out > w.tick) { go(-nx * .8 + nz * b.os * .6, -nz * .8 - nx * b.os * .6, true); return true; }
      if (far && d > 1.6 && !down && !(d > 3 && d < 5.5 && !n && R() < .2)) { if (d < 3.5 && me.st === 'run' && R() < L.rate * 1.5) q.atk = true; if (!(b.zig > w.tick)) { b.zig = w.tick + 18 + R() * 22; b.os = b.os === 1 ? -1 : 1; } const k = d > 2.6 ? .75 : .2; go(nx * .8 + nz * b.os * k, nz * .8 - nx * b.os * k, true); return true; } // เดินเฉียงซ้ายขวาแบบปู คลื่นวิ่งตรงจะไม่โดน
      if (d > 2.6 && d < CLAW.bot.side && !down && me.st === 'run' && R() < L.rate * 1.4) { q.atk = true; go(nx, nz, true); return true; }
      if (d > 1.4 && d < 3 && !down && R() < L.rate * .06) { q.jump = true; b.v = 1; return true; }
      return false;
    },
    atk({ me, q, b }) { if (me.move === 'claw_s' || me.move === 'claw_x') q.skillHeld = !!b.load; if (me.move === 'claw_v' && me.t > 29) q.atk = true; },
    air({ me, q, b, d, L, R }) { if (me.t > 6 && d < 3 && R() < .3) { if (b.v) q.skill = true; else q.atk = true; return true; } return false; },
    // คนที่สู้กับก้าม: ขี่พื้นไปตี ข้ามฝั่ง กระโดด ออกจากแถบ หรือไปฟาดหมุดใส่เจ้าของ   b.force = บังคับคำตอบ (ใช้วัดผล)
    // ก้ามอยู่ริมขอบบ่อย: ร่มหยุดวิ่งก่อนแล้วค่อยเป่า (กดตอนวิ่งจะกลายเป็นขี่ร่มไถลเลยขอบไปเอง)   รอยพุ่งมาถึงตัว กางร่มส่งกลับ
    fear(c) {
      const { w, me, o, q, b, L, s, d, r, nx, nz, R, go } = c, n = o.k?.ln; if (me.item === 'umb' && d < 3.6 && !['down', 'rise', 'air', 'fall', 'ledge'].includes(s.st) && eyes.rad(w, o.x + nx * 3.4, o.z + nz * 3.4) > w.R) { if (me.st === 'run' || me.ran > 0) { go(nx * .5, nz * .5); return true; } if (['idle', 'walk'].includes(me.st) && R() < L.rate) { q.skill = true; return true; } if (d > 1.7) { go(nx, nz); return true; } } if (o.st === 'atk' && (o.move === 'claw_s' || o.move === 'claw_h' || o.move === 'claw_r' && o.t < 30) && o.t >= see0(L) && d > (o.move === 'claw_r' ? 1.1 : 1.7) && d < 6.4) { if (b.ds !== o.seq) { b.ds = o.seq; b.dg = R() < .3 + L.block * .6; b.de = R() < .5 ? 1 : -1; } if (b.dg) { if (o.move === 'claw_h') { const e = d > 3.4 || o.t > 20 ? 1 : -1; go(nx * e, nz * e, true); } else go(nz * b.de, -nx * b.de, true); return true; } } if (!n) { b.cl = 0; return false; } const free = ['idle', 'walk', 'run'].includes(me.st), see = Math.round(L.see * .6);
      const key = w.tick - n.t; if (b.cl !== key) { b.cl = key; b.cs = 0; b.ca = b.force || (v => v < .3 ? 'ride' : v < .5 ? 'cross' : v < .8 ? 'jump' : 'leave')(R()); b.pinit = !b.force && R() < .55 || b.force === 'pin'; }
      if (me.item === 'umb' && ['idle', 'walk'].includes(me.st) && !(me.ran > 0) && ready(n) && n.t > see && d > 1.4 && !n.big && blown(Math, { reach: 3.2, ang: .6 }, { x: me.x, z: me.z, face: Math.atan2(nx, nz) }, n) && R() < L.rate * .6) { q.skill = true; return true; }
      const u = where(Math, n, me), here = inside(Math, n, me), p = pin(Math, n), px = p.x - me.x, pz = p.z - me.z, pl = Math.hypot(px, pz) || .01, act = b.ca;
      if (n.c < n.l) { if (n.t < see * .5 || Math.abs(u.s) > .9) return false; if (me.item === 'umb' && free && Math.abs(u.s) < .6 && u.u > n.c && u.u - n.c < 3 && u.u < n.l + .3 && b.back !== key) { b.back = key; if (R() < .2 + L.block * .7) { q.guard = q.atk = true; return true; } } if (n.t < see || !here) return false; const e = u.s < 0 ? 1 : -1; go(Math.cos(n.a) * e, -Math.sin(n.a) * e, true); return true; }
      if (live(n)) { b.cs ||= w.tick; if (w.tick - b.cs < see) return false; if (!here || n.g) return false;
        if (act === 'jump' || n.big || Math.abs(u.s) < ON) { if (n.w > 0 && n.w < 5 && free) { q.jump = true; return true; } if (Math.abs(u.s) > ON) return false; }
        if (act === 'cross' || Math.abs(u.s) < ON) { const e = act === 'cross' ? (u.s < 0 ? -1 : 1) : (u.s < 0 ? 1 : -1); go(Math.cos(n.a) * e, -Math.sin(n.a) * e, true); return true; }
        if (act === 'leave') { const e = u.s < 0 ? 1 : -1; go(Math.cos(n.a) * e, -Math.sin(n.a) * e, true); return true; }
        return false; }
      if (n.t < see) return false;
      if (b.pinit && pl < 4 && d > 1.8 && !n.big && (inside(Math, n, o) || pl < 1.8 || b.force === 'pin')) { go(px / pl, pz / pl, pl > 2); if (pl < 1.9 && free && R() < .35) q.atk = true; return true; }
      if (act === 'leave' && here && d > 1.6) { const e = u.s < 0 ? 1 : -1; go(Math.cos(n.a) * e, -Math.sin(n.a) * e, true); return true; }
      if (Math.abs(u.s) < ON + .25 && here && d > 1.5) { const e = act === 'ride' ? -next(n) : u.s < 0 ? 1 : -1; go(Math.cos(n.a) * e, -Math.sin(n.a) * e); return true; }
      return false;
    },
  },
  drill(f) { if (f.k) f.k.ln = null; },
};
for (const m of Object.values(CLAW.moves)) m.notrail = 1;

const wave = (S, i, n) => S.Math.PI / 2 / n * S.Math.sin(S.Math.PI * (i + .5) / n); // เริ่มช้า เร็วตรงกลาง จบช้า รวมกันได้หนึ่ง
function shift(S, w, L) {
  const M = S.Math, go = [], push = w.f.map(() => [0, 0]);
  for (const f of L) {
    const k = f.k, n = k.ln; if (k.v) k.v.t++; for (const o of k.o) o.t++; if (k.o.length && k.o[0].t > SOFT.t) k.o.shift(); if (!n) continue; const s = M.sin(n.a), c = M.cos(n.a); if ([.05, .5, 1].some(u => S.still(w, f, n.x + s * n.l * u, n.z + c * n.l * u))) continue;
    if (!n.big && w.f.some(o => o !== f && !o.out && o.st === 'atk' && S.MOVES[o.move].wind && o.t === S.MOVES[o.move].from && blown(M, S.MOVES[o.move], o, n))) { ev(S, w, 'sand', f, { cx: n.x, cz: n.z, dir: n.a, l: n.c }); k.o = [...k.o.slice(-1), { x: n.x + s * n.c / 2, z: n.z + c * n.c / 2, t: 0 }, { x: f.x, z: f.z, t: 0 }]; k.ln = null; continue; }
    n.t++; const tail = land(S, w, n.x, n.z, .2), tip = land(S, w, n.x + s * n.l, n.z + c * n.l, .2); if (!tail) { n.x += s * .15; n.z += c * .15; } if (!tail || !tip) { n.l -= .15; if (n.c > n.l) n.c = n.l; if (n.l < 1.2) { shut(S, w, f); continue; } }
    if (n.c < n.l) { const a = n.c; n.c = M.min(n.l, n.c + (n.big ? n.l : LONG) / RUN); n.tx = n.x + s * n.c; n.tz = n.z + c * n.c; const from = w.f.find(o => o.id === n.by && !o.out) || f; let ret = null; for (const o of w.f) if (o !== from && !o.out && o.y < .6 && !n.hits.includes(o.id)) { const q = where(M, n, o); if (M.abs(q.s) < .55 && q.u > a - .4 && q.u < n.c + .4) { n.hits.push(o.id); const e = q.s < 0 ? 1 : -1; if (S.touchHit(w, from, o, S.MOVES[n.big ? 'claw_uc' : n.r ? 'claw_c0' : 'claw_c'], n.x + s * q.u, n.z + c * q.u, c * e, -s * e) === 'reflect' && !n.big) ret ||= o; } } if (ret) { back(S, w, f, ret); continue; } if (n.c >= n.l) { n.by = f.id; ev(S, w, 'laid', f, { big: n.big }); if (n.big) arm(S, w, f, 1, WARN, 1, f.id); } continue; }
    if (n.y) { const r = M.max(-.07, M.min(.07, n.y)), was = n.a; n.y = M.abs(n.y - r) < 1e-6 ? 0 : n.y - r; n.a = S.wrap(n.a + r); for (const o of w.f) if (o !== f && !o.out && o.y < .4 && !n.hits.includes(o.id)) { const q = where(M, n, o), p = where(M, { ...n, a: was }, o); if (q.u > .3 && q.u < n.l + .2 && (q.s * p.s <= 0 || M.abs(q.s) < .3)) { n.hits.push(o.id); const e = r > 0 ? 1 : -1; S.touchHit(w, f, o, S.MOVES[n.r ? 'claw_c0' : 'claw_c'], n.x + s * q.u, n.z + c * q.u, c * e, -s * e); } } continue; }
    if (n.w > 0) { if (!n.p && !(f.st === 'atk' && f.move === 'claw_x')) { n.w = 0; ev(S, w, 'stop', f); continue; } if (--n.w === 0) { n.hits = w.f.filter(o => !loose(o) && inside(M, n, o)).map(o => o.id); n.g = GO; n.n++; ev(S, w, 'slide', f, { dir: n.a, d: n.d, l: n.l, big: n.big, cx: n.x, cz: n.z }); go.push([f, n, 1]); } continue; }
    if (n.g > 0) go.push([f, n, 0]); else if (n.t > LIFE) shut(S, w, f);
  }
  // ยืนคร่อมรอยตอนเริ่มไถล = ขาแยก   คนสั่งเองไม่โดน
  for (const [f, n, first] of go) if (first) { const by = w.f.find(o => o.id === n.by && !o.out) || f; for (const o of w.f) { if (o === by || loose(o)) continue; const q = where(M, n, o); if (q.u < -.1 || q.u > n.l + .1 || M.abs(q.s) > ON) continue; const e = (q.s >= 0 ? -1 : 1) * n.d; S.touchHit(w, by, o, S.MOVES[n.r ? 'claw_l0' : 'claw_l'], n.x, n.z, M.sin(n.a) * e, M.cos(n.a) * e); } }
  const run = go.map(g => g[1]); if (run.length) for (let i = 0; i < w.f.length; i++) { const o = w.f[i]; if (loose(o)) continue; const d = drift(M, run, o); if (!d) continue; const v = wave(S, GO - d.n.g, GO) * (d.n.big ? BIG : M.min(FAR, w.R * .6)); push[i][0] += d.dx * v; push[i][1] += d.dz * v; }
  for (const f of L) { const v = f.k.v, c = f.k.m;
    if (v && v.t > 0 && v.t <= 18) for (let i = 0; i < w.f.length; i++) { const o = w.f[i]; if (o === f || loose(o) || S.hyp(o.x - v.x, o.z - v.z) > SKY) continue; const p = wave(S, v.t - 1, 18) * 1.6; push[i][0] += v.dx * p; push[i][1] += v.dz * p; }
    if (c) { const i = w.f.findIndex(o => o.id === c.by); if (i >= 0 && !loose(w.f[i])) { push[i][0] += c.dx; push[i][1] += c.dz; } if (--c.t <= 0) f.k.m = null; }
    const down = f.st === 'atk' && f.move === 'claw_j' && f.landed; if (down && !f.k.j) pop(S, w, f); f.k.j = down ? 1 : 0; if (f.k.v && !(f.st === 'atk' && f.move === 'claw_v')) f.k.v = null; }
  // ไปสุดแค่ริมขอบ   ยืนหมิ่นพอดี
  for (let i = 0; i < w.f.length; i++) { const [px, pz] = push[i], o = w.f[i]; if (!px && !pz || loose(o)) continue; let x = o.x + px, z = o.z + pz; if (S.rad(w, x, z) > w.R - .1) { [x, z] = S.inside(w, x, z, .1); } o.x = x; o.z = z; }
  for (const [f, n] of go) { n.g--; if (n.g > 0) continue; n.g = 0; n.p = 0; n.by = f.id; if (n.n > 1) shut(S, w, f); else if (n.big) arm(S, w, f, -n.d, WARN, 1, f.id); }
}
// ท่าลมแรง (wind) เป่าผ่านรอย: ทรายกลบรอยหาย   รอยของไพ่ตายใหญ่เกินกว่าจะกลบ
export const blown = (M, m, o, n) => { for (let u = 0; u <= n.c + .01; u += .5) { const x = n.x + M.sin(n.a) * u - o.x, z = n.z + M.cos(n.a) * u - o.z, d = M.sqrt(x * x + z * z); if (d < m.reach && (d < .6 || !m.ang || (x * M.sin(o.face) + z * M.cos(o.face)) / d > M.cos(m.ang))) return true; } return false; };
const shut = (S, w, f) => { ev(S, w, 'shut', f); f.k.ln = null; };
function pop(S, w, f) { const n = f.k.ln, M = S.Math; if (!n || n.c < n.l) return; const me = where(M, n, f); if (M.abs(me.s) > .9 || me.u < -.6 || me.u > n.l + .6) return; ev(S, w, 'pop', f, { dir: n.a, l: n.l, cx: n.x, cz: n.z }); for (const o of w.f) { if (o === f || loose(o)) continue; const q = where(M, n, o); if (M.abs(q.s) < .6 && q.u > -.2 && q.u < n.l + .2) S.touchHit(w, f, o, S.MOVES.claw_b, f.x, f.z, M.sin(n.a) * (q.u > me.u ? 1 : -1), M.cos(n.a) * (q.u > me.u ? 1 : -1)); } }
export default CLAW;
