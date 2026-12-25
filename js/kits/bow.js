// ธนูรอบโลก   อะไรที่หลุดขอบสนาม จะโผล่จากขอบฝั่งตรงข้าม บนเส้นเดิม วิ่งต่อทางเดิม   มีลูกศรดอกเดียว โดนคนแรกที่ขวางรวมทั้งคนยิง
// ตอนนี้เป็นตัวลองสามท่า: ยิง (หาเขา/หนีเขา) ผิวปาก และวิ่งตกโลก   ชุดตี ท่ากัน และไม้ตายเป็นของง่ายๆ ให้เล่นครบยกได้
// - ก่อนโผล่ทุกครั้งมีเส้นกับดวงเรืองที่ขอบไม่ต่ำกว่า GAP tick   ผ่านจุดเดิมสองครั้งห่างกันไม่ต่ำกว่า LAP tick แม้สนามแคบสุด
// - ลูกที่อ้อมโลกมาแล้ว (bow_h) กันจากข้างหลังไม่ได้ จึงเบา ไม่ทำให้ลอย และน็อกใครไม่ได้   โดดข้ามได้เสมอ
// - "ขอบ" คือขอบนอกสุดของเส้นนั้น รูกลางฉาก (พิซซ่าชิ้นที่หายไป) ไม่นับ ลูกบินข้าม แต่คนวิ่งตกโลกจะร่วงลงรูจริงๆ
export const V = 13, GAP = 42, LAP = 78, FAT = .55, TALL = .1, BIG = { v: 15, gap: 62, fat: 1.15 }; // เมตรต่อวินาที / เส้นเตือนกี่ tick / รอบหนึ่งอย่างน้อยกี่ tick / ครึ่งกว้างลูก / ลอยเกินนี้ลูกลอดใต้เท้า / ดวงใหญ่ของไม้ตาย
export const RUN = { from: 7, v: 13, near: 3.6, off: .55, gap: 48, kick: 14 }; // วิ่งตกโลก: ออกตัว เร็ว / ขอบอยู่ใกล้แค่ไหนถึงใช้ได้ / เลยขอบกี่เมตรแล้วหายไป / โผล่ใน / ลูกถีบเร็ว
export const CALLS = 2; // ผิวปากได้กี่ครั้งต่อดอก
const light = o => ({ light: 1, ...o }), heavy = o => ({ skill: 1, ...o }), ev = (S, w, type, f, more) => S.emit(w, 'bow.' + type, { id: f.id, x: f.x, z: f.z, ...more });
// เส้นตรงผ่าน x z ทาง dx dz มีพื้นตั้งแต่ไหนถึงไหน (เมตรจากจุดนั้น)   null = ไม่ผ่านพื้นเลย
export function chord(S, w, x, z, dx, dz) {
  const on = u => S.rad(w, x + dx * u, z + dz * u) <= w.R; let a = null, b = null; for (let u = -30; u <= 30; u += .5) if (on(u)) { if (a === null) a = u; b = u; } if (a === null) return null;
  const fine = (hit, miss) => { for (let i = 0; i < 7; i++) { const m = (hit + miss) / 2; if (on(m)) hit = m; else miss = m; } return hit; }; return [fine(a, a - .5), fine(b, b + .5)];
}
// เส้นรอบถัดไป ผ่านจุด x z   u0 = ลูกเดินมาแล้วกี่ tick ตั้งแต่ออกจากจุดเดิม ใช้คิดว่าต้องรออีกเท่าไรถึงครบรอบ
function lane(S, w, A, x, z) {
  const c = chord(S, w, x, z, A.dx, A.dz); if (!c) return false; const l = c[1] - c[0] + 1.1, v = A.big ? BIG.v : V;
  Object.assign(A, { st: 1, t: 0, u: 0, ox: x + A.dx * (c[0] - .45), oz: z + A.dz * (c[0] - .45), l, g: A.big ? BIG.gap : S.Math.max(GAP, LAP - S.Math.floor(l / v * S.HZ)), hits: [] }); A.x = A.ox; A.z = A.oz; return true;
}
function shoot(S, w, f, a) {
  const M = S.Math, k = f.k, dx = M.sin(a), dz = M.cos(a), x = f.x + dx * .6, z = f.z + dz * .6, c = chord(S, w, x, z, dx, dz);
  k.ar = { st: 0, t: 0, u: 0, ox: x, oz: z, x, z, dx, dz, l: (c ? M.max(0, c[1]) : 0) + .6, g: 0, by: f.id, n: 1, c: 0, p: 0, big: 0, gift: (k.s + 1) % 4, hits: [] }; k.s = (k.s + 1) % 4; ev(S, w, 'shoot', f, { dx, dz, far: c ? c[1] : 0 });
}
// ลูกหมดรอบ หรือไปติดอะไรเข้า   how: 0 หมดรอบ 1 โดนคน 2 ติดการ์ด 3 โดนปัดทิ้ง
function end(S, w, f, how) { const A = f.k.ar; f.k.ar = null; ev(S, w, 'end', f, { cx: A.x, cz: A.z, dx: A.dx, dz: A.dz, how, gift: A.st ? A.gift : 0 }); }
// ลูกถูกส่งกลับ: บินหาเจ้าของใหม่ของทาง แล้วอ้อมโลกไปอีกฝั่ง
function turn(S, w, f, by, dx, dz) { const A = f.k.ar, c = chord(S, w, A.x, A.z, dx, dz); Object.assign(A, { st: 0, t: 0, u: 0, ox: A.x, oz: A.z, dx, dz, l: (c ? S.Math.max(0, c[1]) : 0) + .6, by: by.id, n: 1, p: 0, hits: [] }); ev(S, w, 'turn', f, { to: by.id, cx: A.x, cz: A.z }); }
// โดนลูกตัวเอง: เจ็บนิดเดียว ไม่น็อก   ยกการ์ดหันไปทางลูกก็รับได้
function self(S, w, f, o) {
  const A = f.k.ar, front = S.Math.abs(S.wrap(S.Math.atan2(-A.dx, -A.dz) - o.face)) < 1.75, ok = o.st === 'guard' && front && !A.big; if (!ok) { S.cost(w, o, A.big ? 7 : 4); S.set(o, 'hurt'); o.stun = A.big ? 34 : 28; o.react = 'spin'; o.landed = false; o.vx = A.dx * 3; o.vz = A.dz * 3; o.stop = 5; }
  ev(S, w, 'self', f, { to: o.id, cx: A.x, cz: A.z, dx: A.dx, dz: A.dz, ok: ok ? 1 : 0 });
}
function fly(S, w, f) {
  const k = f.k, A = k.ar, M = S.Math; if (!A) return;
  if (A.st === 1) { if (++A.t >= A.g) { A.st = 2; A.t = 0; ev(S, w, 'in', f, { cx: A.ox, cz: A.oz, dx: A.dx, dz: A.dz }); } return; }
  if (S.still(w, f, A.x, A.z)) return; const own = w.f[A.by] && !w.f[A.by].out ? w.f[A.by] : f, fat = A.big ? BIG.fat : FAT; A.t++; A.u += (A.big ? BIG.v : V) / S.HZ; A.x = A.ox + A.dx * A.u; A.z = A.oz + A.dz * A.u;
  const near = w.f.filter(o => !o.out && !A.hits.includes(o.id) && !(A.st === 0 && o === own) && o.y <= TALL && !S.safe(o) && o.st !== 'air').map(o => ({ o, a: (o.x - A.x) * A.dx + (o.z - A.z) * A.dz, s: M.abs((o.x - A.x) * A.dz - (o.z - A.z) * A.dx) })).filter(q => q.a > -.45 && q.a < .35 && q.s < fat + S.size(q.o) - S.BODY).sort((p, q) => p.a - q.a);
  for (const { o } of near) {
    A.hits.push(o.id); if (o === own) { self(S, w, f, o); if (A.big) continue; end(S, w, f, 1); return; }
    const r = S.touchHit(w, own, o, S.MOVES[A.big ? 'bow_x' : A.st ? 'bow_h' : 'bow_p'], A.x, A.z, A.dx, A.dz); if (!r || A.big) continue; if (r === 'reflect') { turn(S, w, f, o, -A.dx, -A.dz); return; } end(S, w, f, r === 'absorb' ? 3 : r === 'block' ? 2 : 1); return;
  }
  if (A.u < A.l) return; const x = A.x, z = A.z, [px, pz] = A.p ? [f.x, f.z] : [x, z]; // ผิวปากไว้ = เส้นรอบหน้าผ่านตัวเราตอนนี้
  if (A.n < 1 || !(lane(S, w, A, px, pz) || lane(S, w, A, x, z))) { end(S, w, f, 0); return; } A.n--; A.p = 0; A.gift = A.gift || 1; ev(S, w, 'away', f, { cx: x, cz: z, ex: A.ox, ez: A.oz, g: A.g });
}
// ดันก้านไปทางที่ไม่มีใคร = ยิงหนี   คืนทางที่จะยิง หรือ null   สองคน: ตรงข้ามเขาพอดี   หลายคน: ตรงข้ามคนที่อยู่หลังเราพอดีที่สุด ถ้าไม่มีใครตรง ก็ไปตามก้าน
const away = (S, w, f, q) => { if (S.hyp(q.x, q.z) <= .3) return null; const M = S.Math, a = M.atan2(q.x, q.z), l = S.foes(w, f), off = o => S.wrap(S.dirTo(f, o) - a), wide = l.length > 1 ? .95 : 1.9; if (!l.length || l.some(o => M.abs(off(o)) <= wide)) return null; let best = 0, gap = l.length > 1 ? .6 : 9; for (const o of l) { const v = S.wrap(off(o) + M.PI); if (M.abs(v) < gap) { gap = M.abs(v); best = v; } } return S.wrap(a + best); };
// วิ่งอยู่และขอบนอกสุดอยู่ข้างหน้าใกล้ๆ โดยไม่มีรูคั่น = วิ่งตกโลกได้
export function verge(S, w, f, q) { const M = S.Math, m = S.hyp(q.x, q.z), a = m > .3 ? M.atan2(q.x, q.z) : f.face, c = chord(S, w, f.x, f.z, M.sin(a), M.cos(a)); return !!c && c[1] <= RUN.near && c[1] - c[0] > 3; }

const BOW = {
  id: 'bow',
  item: { name: 'ธนูรอบโลก', style: 'สายอ้อมโลก', range: 'ไกล', quirk: 'ลูกศรหลุดขอบแล้วโผล่จากฝั่งตรงข้าม ยิงหนีเขาให้อ้อมมาโดนหลัง แล้วหลบลูกตัวเองด้วย', slots: { atk: 'bow_1', skill: 'bow_s', rskill: 'bow_r', gatk: 'bow_g', ult: 'bow_u' } },
  weak: [
    { text: 'เห็นเส้นที่พื้นเมื่อไร ก้าวออกจากเส้น หรือโดดข้ามลูก', on: ['bow_s', 'bow_a'], cue: 'ออกจากเส้น!' },
    { text: 'มีลูกศรดอกเดียว เข้าประชิดตอนลูกยังไม่กลับ', on: ['bow_w'], cue: 'เข้าไปเลย!' },
    { text: 'ยืนให้ตัวเขาขวางเส้นไว้ ลูกจะโดนเจ้าของก่อน', on: [] },
  ],
  mana: { cost: { bow_s: 1, bow_a: 1, bow_w: 0, bow_r: 2 } }, // วิ่งแล้วยิงก็ราคาเท่ายืนยิง
  moves: {
    bow_1: light({ name: 'เกี่ยว', from: 6, to: 8, next: 13, len: 28, dmg: 4, reach: 1.45, side: .8, step: 3, push: 1.8, stun: 24, react: 'headL', chain: 'bow_2' }),
    bow_2: light({ name: 'เกี่ยวกลับ', sub: 1, from: 7, to: 9, next: 15, len: 31, dmg: 4, reach: 1.45, side: .9, step: 3, push: 1.8, stun: 27, react: 'headR', chain: 'bow_3' }),
    bow_3: light({ name: 'ดีดสาย', sub: 1, from: 11, to: 14, next: 99, len: 42, dmg: 6, lv: 2, reach: 1.6, side: .8, step: 2.4, push: 9, up: 3.8, react: 'launch' }),
    bow_s: heavy({ name: 'ยิงตรง', aim: 1, from: 17, to: 17, next: 99, len: 38, dmg: 0, quiet: 1, notrail: 1 }),
    bow_a: heavy({ name: 'ยิงหนี', aim: 1, from: 17, to: 17, next: 99, len: 38, dmg: 0, quiet: 1, notrail: 1 }),
    bow_w: heavy({ name: 'ผิวปาก', from: 8, to: 8, next: 99, len: 22, dmg: 0, quiet: 1, notrail: 1 }),
    bow_p: light({ name: 'ลูกพุ่งไป', dmg: 12, push: 3.2, stun: 27, react: 'gut' }),
    bow_h: light({ name: 'ลูกอ้อมโลก', dmg: 9, push: 2.4, stun: 30, react: 'gut', thing: 1 }), // thing = เหลือพลังไว้อย่างน้อย 1 เสมอ
    bow_r: heavy({ name: 'วิ่งตกโลก', from: 10, to: 10, next: 99, len: 62, dmg: 0, quiet: 1, notrail: 1 }),
    bow_k: heavy({ name: 'ถีบจากขอบฟ้า', sub: 1, lv: 3, from: 3, to: 34, next: 99, len: 62, dmg: 13, reach: .95, side: .85, push: 9, up: 5, react: 'blast', notrail: 1, quiet: 1 }),
    bow_g: light({ name: 'คันธนูรับหมัด', parry: { win: 15, to: 'bow_g2' }, len: 40 }),
    bow_g2: light({ name: 'ผลักคืน', sub: 1, lv: 2, from: 6, to: 9, next: 99, len: 30, dmg: 9, reach: 1.4, step: 7, push: 9, up: 4, react: 'launch' }),
    bow_u: heavy({ name: 'รุ่งอรุณผิดทิศ', aim: 1, lv: 3, from: 32, to: 32, next: 99, len: 60, dmg: 0, ult: 1, quiet: 1, notrail: 1 }),
    bow_x: heavy({ name: 'ดาวกว้างเท่าถนน', lv: 3, dmg: 22, push: 9, up: 6, react: 'blast' }),
  },
  guide: {
    rule: 'ลูกศรหลุดขอบแล้วโผล่จากฝั่งตรงข้าม บนเส้นเดิม โดนคนแรกที่ขวาง รวมทั้งเรา',
    also: { bow_k: 'bow_r' },
    tips: {
      bow_1: ['เกี่ยว เกี่ยว แล้วดีดสายผลักเขาออกไป', 'ใช้ตอนเขาเข้ามาใกล้ จะได้มีที่ยิง'],
      bow_s: ['ยิงหาเขา ถ้าพลาด ลูกอ้อมมาโผล่ข้างหลังเรา', 'ใช้ตอนเขายืนห่าง ยิงแล้วก้าวออกจากเส้น'],
      bow_a: ['ยิงไปทางตรงข้าม ลูกอ้อมโลกมาโดนหลังเขา', 'ใช้ตอนเขายกการ์ด โดนเขาแล้วไม่ถึงเรา'],
      bow_w: ['เส้นรอบหน้าย้ายมาผ่านตัวเรา ไม่ใช้ขีด', 'ใช้ล่อเขามาขวาง แล้วเรารีบออกจากเส้น'],
      bow_r: ['วิ่งออกนอกขอบ แล้วโผล่จากฝั่งตรงข้ามพร้อมลูกถีบ', 'ต้องวิ่งใกล้ขอบ ขีดไม่พอจะตกจริงๆ ลูกถีบทะลุกัน'],
      bow_g: ['คันธนูรับหมัดเขา แล้วผลักคืน', 'ใช้ตอนเขาตีเบา รับท่าหนักไม่ได้'],
      bow_u: ['ดาวดวงใหญ่วิ่งผ่ากลางสนาม มาจากหลังเขา', 'กดแล้วรีบออกจากเส้น มันโดนเราด้วย'],
    },
    more: [['ดันก้านหนีเขา + สกิล', 'bow_a', { gap: 3.4, at: [-1.2, 2.2], me: '6-22 back, 8 skill, 50-64 left', len: 170 }], ['สกิลซ้ำ ตอนลูกยังบิน', 'bow_w', { gap: 3.4, at: [-1.2, 2.2], me: '6-22 back, 8 skill, 46-60 left, 68 skill, 84-98 left', foe: '46-60 left', len: 190 }]],
    show: { bow_s: { gap: 4, me: '10 skill', len: 90 }, bow_r: { at: [5.4, -5], gap: 4, me: '0-30 run fwd, 12 skill', len: 130 }, bow_u: { gap: 4, me: '10 ult, 56-76 left', len: 190 } },
  },
  // ar = ลูกศรดอกเดียว { st 0 พุ่งออก 1 อยู่นอกโลก (เส้นเตือนขึ้น) 2 โผล่มาแล้ว  t อายุของช่วงนี้  ox oz ต้นเส้น  dx dz ทาง  u ไปได้กี่เมตร  l เส้นยาวเท่าไร  g รอนอกโลกกี่ tick  by ทางของใคร  n อ้อมได้อีกกี่รอบ  c ผิวปากไปกี่ครั้ง  p รอบหน้าย้ายมาหาเรา  gift ของฝาก }
  // s = ของฝากชิ้นล่าสุด   go 1 กำลังพุ่งออกขอบ 2 อยู่นอกโลก   v = อยู่มากี่ tick   wx wz = ทางที่วิ่ง   aim = ทางที่จะยิงหนีตอนมีหลายคน
  state: () => ({ ar: null, s: 0, go: 0, v: 0, wx: 0, wz: 0, aim: 0 }),
  pick(S, w, f, id, q) { if (id === 'bow_r') { if (verge(S, w, f, q)) return id; id = 'bow_s'; } if (id !== 'bow_s') return id; if (f.k.ar) return 'bow_w'; const a = away(S, w, f, q); if (a === null) return id; f.k.aim = a; return 'bow_a'; },
  brink: f => f.k.go > 0 && f.st === 'atk' && f.move === 'bow_r', // เลยขอบแล้วยังไม่ร่วง
  act(S, w, f, q, m, u) {
    const k = f.k, M = S.Math, t = f.t, id = m.id, o = S.nearest(w, f), stop = (d = .76) => { u.drag(d); u.move(); u.clampEdge(); }, done = () => { if (t >= m.len) S.set(f, 'idle'); return true; };
    if (id === 'bow_s' || id === 'bow_a') { stop(); if (t < m.from - 4 && o) { const a = S.wrap((id === 'bow_s' ? S.dirTo(f, o) : S.foes(w, f).length > 1 ? k.aim : S.dirTo(f, o) + M.PI) - f.face); f.face = S.wrap(f.face + M.max(-.3, M.min(.3, a))); } if (t === m.from) { shoot(S, w, f, f.face); f.vx = -M.sin(f.face) * 1.6; f.vz = -M.cos(f.face) * 1.6; } return done(); }
    if (id === 'bow_w') { stop(); if (t === m.from) {
      const A = k.ar, ok = A && !A.big && A.c < CALLS; if (!ok) { ev(S, w, 'deaf', f, { out: A ? 0 : 1 }); return done(); } A.c++; if (A.st === 1) { if (!lane(S, w, A, f.x, f.z)) { A.c--; return done(); } } else { A.p = 1; A.n = M.max(A.n, 1); } ev(S, w, 'call', f, { now: A.st === 1 ? 1 : 0 });
    } return done(); }
    if (id === 'bow_r') {
      if (k.go === 2) { f.vx = f.vz = 0; f.inv = 3; if (++k.v < RUN.gap) { f.t = 12; return true; } k.go = 0; S.start(w, f, 'bow_k', S.NONE); const a = M.atan2(k.wx, k.wz); f.face = o ? S.wrap(a + M.max(-.6, M.min(.6, S.wrap(S.dirTo(f, o) - a)))) : a; k.wx = M.sin(f.face); k.wz = M.cos(f.face); f.inv = 0; /* โผล่มาแล้วเบนหาเขาได้นิดเดียว */ ev(S, w, 'back', f, { dx: k.wx, dz: k.wz }); return true; }
      if (t < RUN.from) { u.drag(.86); u.move(); u.clampEdge(); return true; }
      if (t === RUN.from) { k.wx = M.sin(f.face); k.wz = M.cos(f.face); k.go = 0; } if (t > 34) { if (t === 35) ev(S, w, 'skid', f); stop(.8); return done(); }
      f.vx = k.wx * RUN.v; f.vz = k.wz * RUN.v; u.move(); if (!u.edge()) { k.go = 0; return true; }
      const c = chord(S, w, f.x, f.z, k.wx, k.wz); if (!c || c[1] > 0) { k.go = 0; return true; } /* ข้างหน้ายังมีพื้น นี่คือรู ร่วงตามปกติ */ k.go = 1; if (-c[1] < RUN.off) return true;
      const x = f.x, z = f.z; f.x += k.wx * (c[0] + .45); f.z += k.wz * (c[0] + .45); f.vx = f.vz = 0; f.serial++; f.inv = 3; k.go = 2; k.v = 0; ev(S, w, 'off', f, { cx: x, cz: z, dx: k.wx, dz: k.wz, jump: 1 }); return true;
    }
    if (id === 'bow_k') { if (t <= m.to && !f.hits.length) { f.vx = k.wx * RUN.kick; f.vz = k.wz * RUN.kick; u.move(); u.clampEdge(); } else stop(.82); return done(); }
    if (id === 'bow_u') { stop(.7); if (t < 26 && o) f.face = S.wrap(f.face + M.max(-.2, M.min(.2, S.wrap(S.dirTo(f, o) + M.PI - f.face)))); if (t === m.from) BOW.cast(S, w, f); return done(); }
  },
  cast(S, w, f) { const o = S.nearest(w, f), a = o ? S.dirTo(o, f) : S.wrap(f.face), A = { dx: S.Math.sin(a), dz: S.Math.cos(a), by: f.id, n: 0, c: 0, p: 0, big: 1, gift: 0, hits: [] }; if (f.k.ar) end(S, w, f, 0); if (!lane(S, w, A, o ? o.x : f.x, o ? o.z : f.z) && !lane(S, w, A, f.x, f.z)) return; f.k.ar = A; ev(S, w, 'dawn', f, { cx: A.ox, cz: A.oz, dx: A.dx, dz: A.dz }); },
  tune(S, w, f, o, m) { if (m.id === 'bow_h') o.combo = S.Math.min(o.combo, 2); return m; }, // ครบคอมโบแล้วเกมจะทำให้ลอยเอง ลูกนี้ห้าม
  tick(S, w, f) { if (f.k.go && !(f.st === 'atk' && f.move === 'bow_r')) f.k.go = 0; fly(S, w, f); },
  gone(S, w, f) { f.k.ar = null; },
  flying: f => { const A = f.k?.ar; return A && A.st !== 1 && !A.big ? [{ x: A.x, z: A.z, back(S, w, f, by) { const d = S.hyp(f.x - A.x, f.z - A.z) || 1; turn(S, w, f, by, (f.x - A.x) / d, (f.z - A.z) / d); } }] : []; },
};
// เส้นที่กำลังมา ผ่านคนนี้ไหม: ห่างแนวกี่เมตร (มีเครื่องหมาย) และอีกกี่ tick ถึงตัว   ใช้กับบอตและภาพ
export function coming(A, p) { if (!A) return null; const a = (p.x - A.ox) * A.dx + (p.z - A.oz) * A.dz, s = (p.x - A.ox) * A.dz - (p.z - A.oz) * A.dx, left = a - A.u; if (left < -.3 || a > A.l + .3) return null; return { s, a, left, t: (A.st === 1 ? A.g - A.t : 0) + Math_(left / (A.big ? BIG.v : V) * 60) }; }
const Math_ = v => v < 0 ? 0 : v;
// ก้าวออกจากเส้นไปข้างที่ใกล้กว่า ถ้าข้างนั้นเป็นขอบก็ไปอีกข้าง
function aside(c, A, p) { const e = c.s >= 0 ? 1 : -1; let x = A.dz * e, z = -A.dx * e; if (p.r > p.w.R - 1.6 && x * p.hx + z * p.hz < -.2) { x = -x; z = -z; } p.go(x, z, true); }
BOW.bot = {
  near: 1.7, range: true, rush: .1,
  think(p) {
    const { w, me, o, q, b, L, s, d, r, nx, nz, hx, hz, R, go } = p, A = me.k.ar, wide = A?.big ? BIG.fat + .5 : 1, pips = w.mana ? S_floor(me.mp / 600) : 9, down = ['down', 'air', 'rise', 'fall', 'ledge', 'climb'].includes(s.st), hot = s.st === 'atk' && s.t < 24;
    // หลบลูกตัวเอง: คิดครั้งเดียวต่อรอบ บางทีก็ลืม
    const c = A?.st && coming(A, me); if (c && c.t < 50 && (c.s < 0 ? -c.s : c.s) < wide) { const key = A.n * 10 + A.c + A.s; if (b.bowk !== key) { b.bowk = key; b.bowd = R() < L.block + .42; } const v = coming(A, o), first = v && v.t < c.t && (v.s < 0 ? -v.s : v.s) < .5; if (b.bowd && !(first && c.t > 16)) { if (c.t < 9 && me.st !== 'run' && R() < .5) q.jump = true; else aside(c, A, p); return true; } } else if (!A) b.bowk = -1;
    if (b.bowr > w.tick) { go(-hx, -hz, true); if (me.st === 'run' && r > w.R - 3.2) { q.skill = true; b.bowr = 0; } return true; } // ตั้งใจวิ่งตกโลก
    if (d < 1.9 && s.st === 'atk' && b.gk !== s.seq) { b.gk = s.seq; if (R() < L.block * .4) { q.guard = q.atk = true; return true; } }
    if (me.ult >= 100 && d > 2.2 && !hot && !down && R() < L.rate) { q.ult = true; return true; }
    if (pips >= 2 && r > w.R - 3 && d < 3.4 && !hot && R() < L.rate * .9) { b.bowr = w.tick + 26; go(-hx, -hz, true); return true; } // หลังชนขอบ: ออกไปเลย แล้วโผล่หลังเขา
    if (A && !A.big && A.c < 1 && A.st < 2 && d < 6 && d > 1.4) { const a = (me.x - o.x) * A.dx + (me.z - o.z) * A.dz, e = (me.x - o.x) * A.dz - (me.z - o.z) * A.dx; if (a > 1.2 && (e < 0 ? -e : e) < .6 && !(coming(A, o) && A.st && c && (c.s < 0 ? -c.s : c.s) < .5) && R() < L.rate * 1.5) { q.skill = true; return true; } } // เขาอยู่ก่อนถึงเราบนทางเดิม: เรียกเส้นมาผ่านเรา
    if (!A && pips >= 1 && d > 1.9 && !hot && !down && R() < L.rate * 1.5) { const shy = s.st === 'guard' ? .85 : d < 3.4 ? .5 : .35; if (R() < shy) { q.x = -nx; q.z = -nz; q.run = false; } else q.x = q.z = 0; q.skill = true; return true; }
    if (s.st === 'atk' && d < 3.4 || d < 2) return false; // ประชิดแล้ว ให้สมองกลางกันกับสวน
    if (r > w.R - 3.4 && d > 1.5) { const e = hz * nx - hx * nz > 0 ? 1 : -1; go(hx * .8 - nz * e * .6 - nx * .2, hz * .8 + nx * e * .6 - nz * .2, true); return true; } // อย่ายืนใกล้ขอบ โดนทีเดียวร่วง
    if (d < 3 && r < w.R - 3.4 && (A || pips >= 1) && s.st !== 'down') { go(-nx * .7 + nz * b.strafe * .75, -nz * .7 - nx * b.strafe * .75, d < 2.5); return true; }
    if (d > 6.4) { go(nx, nz, false); return true; } if (d > 2.4 && (A || pips < 1)) { go(nz * b.strafe * .8 + hx * .3, -nx * b.strafe * .8 + hz * .3, false); return true; } return false;
  },
  // คนที่สู้กับธนู: เห็นเส้นที่พื้นแล้วก้าวออก หรือโดดข้าม   ตัดสินใจครั้งเดียวต่อรอบ เส้นอยู่บนพื้นให้เห็น จึงหลบเก่งกว่าลูกพุ่งนิดหน่อย
  fear(p) {
    const { w, me, o, q, b, L, R } = p, A = o.k?.ar; if (!A) { b.bowf = -1; return false; } if (A.st === 1 && A.t < L.see || A.by === me.id && !A.st || A.st === 0 && A.t < L.see * .5) return false; const c = coming(A, me), wide = A.big ? BIG.fat + .5 : .95; if (!c || c.t > 46 || (c.s < 0 ? -c.s : c.s) > wide || me.y > .1) return false;
    const v = coming(A, o); if (v && A.st && v.t < c.t && (v.s < 0 ? -v.s : v.s) < .5) return false; /* เจ้าของขวางอยู่ */ const key = A.st * 100 + A.n * 10 + A.c; if (b.bowf !== key) { b.bowf = key; b.bowg = R() < (A.st ? L.block + .22 : L.block + .08) ? R() < .3 ? 2 : 1 : 0; } if (!b.bowg) return false;
    if (b.bowg === 2) { if (c.t > 15) return false; q.jump = true; b.bowg = 0; return true; } aside(c, A, p); return true;
  },
};
const S_floor = v => v | 0;
BOW.chase = { foes: ['glove', 'umb', 'cam', 'hook', 'pan'], laws: ['ice', 'moon', 'wind', 'glass'], hp: [50, 42], back: 'ลูกศรอ้อมโลกไปหนึ่งรอบ แล้วคาบคันธนูกลับมาถึงมือคุณ', say: [[(f, o, d) => !f.k.ar && d > 2.5, ['bow_a'], 'ยิงหาฉันมันง่ายไป ลองหันหลังยิงดูสิ'], [(f, o, d) => !!f.k.ar && d < 5, ['bow_w'], 'ผิวปากเรียกมันเป็นไหม']] };
export default BOW;
