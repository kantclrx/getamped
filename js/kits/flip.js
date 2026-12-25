// รองเท้าแตะแม่: ปาแล้วเลี้ยวหาเขาเอง พลาดก็วนกลับมา ระหว่างนั้นเจ้าของมือเปล่าเท้าเปล่า ตีเบาลง
// - รับกลางทางได้ทั้งสองฝ่าย: กดกันตอนมันเกือบถึงตัว = รับแล้วปากลับ โต้กันไปมายิ่งเร็วยิ่งแรง
// - หลบได้แม่ก็นับ หนึ่ง สอง สาม   ครบสามแล้วครั้งต่อไปเลี้ยวตามสุดๆ และกันไม่อยู่
// - ไฟล์นี้ใช้ของที่ยิงของแกน (w.shots) แต่บังคับเลี้ยวเองทุก tick ชิ้นอื่นจึงสะท้อน ฟัน ปัดได้ตามปกติ
export const FOOT = 0, OUT = 1, BACK = 2, FLOOR = 3, HELD = 4, LOST = 5, FOE = 6; // แตะอยู่ไหน: ในมือ / พุ่งไป / วนกลับ / บนพื้น / มีคนรับไว้ / ตกขอบ / กำลังพุ่งใส่เจ้าของ
export const CATCH = 12, REACH = 1.3, HOME = 130, NEW = 100, COUNT = 22, SHOES = 6, GAP = 13; // กันไม่เกินกี่ tick ถึงรับได้ / ระยะรับ / นอนนานเท่านี้แล้วกระโดดกลับเอง / รอแตะข้างใหม่ / นับทีละกี่ tick / อัลติกี่ข้าง ห่างกันกี่ tick
const TURN = { flip_f1: .050, flip_f2: .085, flip_f3: .095, flip_f4: .060, flip_f5: .022, flip_f6: .034 };
const sh = (v, len, r, over) => ({ v, len, r, grow: 0, over, pierce: 1, own: 1 });
const mine = (w, f) => w.shots.find(s => s.n === f.k.n && s.move[5] === 'f');
export const bare = f => f.k.st !== FOOT;

function launch(S, w, f, o) { // o: x z a = ออกจากไหนไปทางไหน  by = ใครปา  move  k = เร็วกี่เท่า
  const s = { n: ++w.shotN, by: o.by, move: o.move, x: o.x, z: o.z, dx: S.Math.sin(o.a), dz: S.Math.cos(o.a), t: 0, k: o.k || 1, port: 0, hits: [] }; w.shots.push(s); return s;
}
function toss(S, w, f, lead, big, trap) {
  const k = f.k, o = S.nearest(w, f), a = (o ? S.dirTo(f, o) : f.face) + lead, s = launch(S, w, f, { x: f.x + S.Math.sin(f.face) * .6, z: f.z + S.Math.cos(f.face) * .6, a, by: f.id, move: big ? 'flip_f3' : 'flip_f1' });
  Object.assign(k, { st: OUT, n: s.n, x: s.x, z: s.z, t: 0, r: 0, m: 0, v: trap ? 1 : 0 }); if (big) k.c = 0;
  S.emit(w, 'flip.toss', { id: f.id, x: s.x, z: s.z, dx: s.dx, dz: s.dz, big: big ? 1 : 0, trap: trap ? 1 : 0 });
}
const drop = (S, w, f, x, z) => { const k = f.k; w.shots = w.shots.filter(s => s.n !== k.n); k.st = FLOOR; k.t = 0; k.x = x; k.z = z; k.v = 0; if (S.rad(w, x, z) > w.R + .1) { k.st = LOST; S.emit(w, 'flip.lost', { id: f.id, x, z }); } else S.emit(w, 'flip.drop', { id: f.id, x, z }); };
function call(S, w, f) { // เรียกกลับ: ลอยอยู่ก็เลี้ยวกลับ นอนอยู่ก็ลุกขึ้นบิน โดนใครขวางทางก็โดนคนนั้น
  const k = f.k, s = mine(w, f); if (k.st === OUT || k.st === BACK) { if (s && s.by === f.id) { const a = S.Math.atan2(f.x - s.x, f.z - s.z); s.dx = S.Math.sin(a); s.dz = S.Math.cos(a); s.t = 0; s.k = 1.25; s.hits = []; s.move = 'flip_f2'; k.st = BACK; k.t = 0; k.v = 0; S.emit(w, 'flip.call', { id: f.id, x: s.x, z: s.z, ok: 1 }); return; } }
  if (k.st === FLOOR) { const q = launch(S, w, f, { x: k.x, z: k.z, a: S.Math.atan2(f.x - k.x, f.z - k.z), by: f.id, move: 'flip_f2', k: 1.25 }); k.st = BACK; k.n = q.n; k.t = 0; S.emit(w, 'flip.call', { id: f.id, x: k.x, z: k.z, ok: 1 }); return; }
  S.emit(w, 'flip.call', { id: f.id, x: f.x, z: f.z, ok: 0 });
}
const tally = (S, w, f) => { const k = f.k; if (k.c > 2) return; k.c++; S.emit(w, 'flip.count', { id: f.id, x: f.x, z: f.z, n: k.c }); };
const steer = (S, s, x, z, r) => { const a = S.Math.atan2(s.dx, s.dz), d = S.wrap(S.Math.atan2(x - s.x, z - s.z) - a), b = a + S.Math.max(-r, S.Math.min(r, d)); s.dx = S.Math.sin(b); s.dz = S.Math.cos(b); };

// รับกลางอากาศ: กดกันใหม่ๆ ตอนแตะเกือบถึงตัว และหันหน้าเข้าหามัน
const catches = (S, o, s) => o.st === 'guard' && o.t <= (s.move === 'flip_f3' ? 7 : CATCH) && o.y < .5 && S.hyp(o.x - s.x, o.z - s.z) < REACH && S.Math.abs(S.wrap(S.Math.atan2(-s.dx, -s.dz) - o.face)) < 1.3;
function grab(S, w, f, o, s) {
  const k = f.k; if (o === f) S.look(w, f, w.f[s.by]); // รับแล้วปาคืนคนที่ปามา
  w.shots = w.shots.filter(q => q !== s); S.set(o, 'atk'); Object.assign(o, { move: 'flip_y', hits: [], blocked: 0, didBlock: false, landed: false, vx: 0, vz: 0 }); o.buf.atk = o.buf.skill = 0; o.seq++; const t = o === f ? S.nearest(w, f) : f; if (t) o.face = S.dirTo(o, t); S.gain(o, 8);
  k.st = HELD; k.by = o.id; k.r = S.Math.min(6, k.r + 1); k.t = 0; k.v = 0; k.x = o.x; k.z = o.z; S.emit(w, 'flip.catch', { id: f.id, to: o.id, x: o.x, z: o.z, n: k.r });
}

const FLIP = {
  mana: { cost: { flip_c: 0 } }, // เรียกแตะกลับ
  id: 'flip',
  item: { name: 'รองเท้าแตะแม่', style: 'สายเลี้ยวตาม', range: 'ไกล', quirk: 'ปาแล้วเลี้ยวตาม พลาดก็วนกลับ กดกันตอนเกือบถึงตัว = รับแล้วปากลับ โต้กันได้ทั้งคู่',
    slots: { atk: 'flip_1', skill: 'flip_s', hold: 'flip_h', dash: 'flip_d', rskill: 'flip_r', jatk: 'flip_j', jskill: 'flip_v', gatk: 'flip_g', gskill: 'flip_k', ult: 'flip_u' } },
  weak: [
    { text: 'กดกันตอนแตะเกือบถึงตัว จะรับไว้แล้วปากลับใส่เจ้าของ', on: ['flip_s', 'flip_r'], cue: 'กดกันรับ!' },
    { text: 'ตอนแตะไม่อยู่ในมือ เขาตีเบาลง รีบเข้าประชิด หรือตีแตะให้ตกขอบ' },
    { text: 'ตอนแม่เปิดตู้ วิ่งไปตีเจ้าของให้โดนสักที แม่จะกลับเข้าบ้าน', on: ['flip_u'], cue: 'ตีเขาให้หยุด!' },
  ],
  moves: {
    flip_1: { light: 1, name: 'แปะ', from: 5, to: 7, next: 11, len: 26, dmg: 5, reach: 1.32, side: .7, step: 3.2, push: 2.6, stun: 20, react: 'headR', chain: 'flip_2' },
    flip_2: { light: 1, sub: 1, name: 'แปะอีกที', from: 6, to: 8, next: 12, len: 28, dmg: 5, reach: 1.36, side: .7, step: 3.4, push: 2.6, stun: 24, react: 'headL', chain: 'flip_3' },
    flip_3: { light: 1, sub: 1, name: 'ดีดแตะเสย', from: 10, to: 13, next: 99, len: 38, dmg: 7, lv: 2, reach: 1.5, step: 3.6, push: 6.5, up: 6, react: 'launch' },
    flip_b: { light: 1, sub: 1, name: 'เตะเท้าเปล่า', from: 6, to: 8, next: 99, len: 27, dmg: 4, reach: 1.25, step: 2.6, push: 4, stun: 20, react: 'gut' },
    flip_s: { light: 1, aim: 1, name: 'ปาเลี้ยว', from: 17, to: 17, next: 99, len: 42, dmg: 0, hold: 'flip_h' },
    flip_h: { light: 1, sub: 1, aim: 1, name: 'นับหนึ่งถึงสาม', from: 17, to: 17, next: 199, len: 124, dmg: 0 },
    flip_c: { light: 1, sub: 1, name: 'กลับบ้านเดี๋ยวนี้', from: 8, to: 8, next: 99, len: 24, dmg: 0 },
    flip_y: { light: 1, sub: 1, name: 'รับแล้วปากลับ', from: 13, to: 13, next: 99, len: 24, dmg: 0, quiet: 1 },
    // แตะที่ลอยอยู่: ธรรมดา / ขากลับหรือเรียกกลับ / นับครบสาม / โต้กลับ / ในตู้ของแม่ / ข้างสุดท้ายในตู้
    flip_f1: { light: 1, sub: 1, name: 'ปาเลี้ยว', dmg: 7, push: 5, stun: 26, react: 'spin', shot: sh(10.4, 200, .40, .95) },
    flip_f2: { light: 1, sub: 1, name: 'วนกลับมาโดน', dmg: 6, push: 4, stun: 24, react: 'gut', shot: sh(9.6, 200, .40, .95) },
    flip_f3: { skill: 1, sub: 1, name: 'สาม!', lv: 3, dmg: 13, push: 10, up: 5.4, react: 'blast', shot: sh(11.4, 200, .62, 1.3) },
    flip_f4: { light: 1, sub: 1, name: 'โต้แตะ', lv: 2, dmg: 6, push: 7, up: 4.4, react: 'blast', shot: sh(11, 200, .44, .95) },
    flip_f5: { light: 1, sub: 1, name: 'รองเท้าทั้งตู้', dmg: 3, push: 1.6, stun: 11, react: 'gut', shot: sh(11, 90, .38, .95) },
    flip_f6: { skill: 1, sub: 1, name: 'ข้างโปรดของแม่', lv: 3, dmg: 11, push: 10, up: 6, react: 'blast', shot: sh(10, 100, .85, 1.45) },
    flip_t: { light: 1, sub: 1, name: 'เหยียบแตะลื่น', lv: 2, dmg: 4, push: 4, up: 4.6, react: 'launch' },
    flip_d: { light: 1, name: 'ไถลแตะ', from: 11, to: 21, next: 22, len: 46, dmg: 9, reach: 1.2, step: 9.6, push: 5, stun: 26, react: 'gut', chain: 'flip_2' },
    flip_r: { light: 1, aim: 1, name: 'เตะแตะโค้งอ้อม', from: 17, to: 17, next: 99, len: 46, dmg: 0 },
    flip_j: { light: 1, name: 'ส้นแตะทิ้งตัว', air: 1, lv: 2, from: 11, to: 60, next: 99, len: 90, dmg: 7, shape: 'round', reach: 1.4, push: 6, up: 4.6, react: 'launch', drop: 1, land: 24 },
    flip_v: { light: 1, aim: 1, name: 'ปาดักพื้น', air: 1, from: 12, to: 12, next: 99, len: 60, dmg: 0, land: 14 },
    flip_g: { light: 1, name: 'ยกแตะบัง', parry: { win: 14, to: 'flip_g2' }, len: 44 },
    flip_g2: { light: 1, sub: 1, name: 'แปะหน้าผาก', lv: 2, from: 6, to: 9, next: 99, len: 34, dmg: 8, reach: 1.6, step: 5.5, push: 6.5, up: 4.6, react: 'spin' },
    flip_k: { skill: 1, name: 'ยืนเท้าเอว', parry: { win: 14, heavy: 1, to: 'flip_k2' }, len: 46, quiet: 1 },
    flip_k2: { skill: 1, sub: 1, name: 'แม่จ้องตาเขียว', lv: 3, from: 10, to: 13, next: 99, len: 42, dmg: 7, shape: 'cone', reach: 2.7, ang: .8, push: 9, up: 4.6, react: 'blast' },
    flip_u: { skill: 1, aim: 1, name: 'แม่เปิดตู้รองเท้า', lv: 3, from: 28, to: 28, next: 99, len: 64, dmg: 0, ult: 1 },
  },
  // st = แตะอยู่ไหน  n = เลขของแตะที่ลอยอยู่  x z = ที่ล่าสุด  t = นับเวลาในช่วงนี้  c = แม่นับถึงไหน (0-3)  r = โต้กันกี่ครั้งแล้ว  by = ใครรับไว้
  // m = ขาไปพลาดแล้ว  v = ปาดักพื้น  e = โค้งออกข้างไหนก่อน  u uz = อัลติเหลือกี่ข้าง นับถอยหลังข้างต่อไป  ux ud = จุดที่ตู้ตั้งอยู่
  // คำอธิบายให้คนเล่น กับฉากสาธิต (วิธีเขียนอยู่ใน docs/kits.md)
  guide: {
    rule: 'แตะที่ปาไปจะเลี้ยวตามเขา พลาดก็วนกลับมาหาเรา ระหว่างที่แตะไม่อยู่ เราเหลือแค่เตะเบาๆ',
    tips: {
      flip_1: ['กดรัวตบด้วยแตะสามที ทีสุดท้ายเขาลอย', 'ใช้ตอนยืนใกล้กัน'],
      flip_s: ['ปาแตะเลี้ยวตามเขา กดทิศซ้ายขวาเลือกทางโค้ง', 'ใช้ตอนเขาอยู่ไกล พลาดแล้วแตะวนกลับมาเอง'],
      flip_h: ['นับ 1 2 3 นับถึงสามแล้วแตะใหญ่ยักษ์ ทะลุกัน', 'ใช้ตอนเขาล้มหรืออยู่ไกล ปล่อยปุ่มเพื่อปา'],
      flip_d: ['ยืนบนแตะไถลไปชน โดนแล้วกดตีต่อได้', 'ใช้ตอนเขาอยู่ห่าง ถ้าพลาดแตะจะหลุดปลิวไป'],
      flip_r: ['เตะแตะให้โค้งอ้อมเข้าไปโดนข้างๆ', 'ใช้ตอนวิ่งเข้าหาคนที่อยู่ไกล เขายกกันไว้ก็รับได้'],
      flip_j: ['ทิ้งตัวเอาส้นแตะเหยียบลงมา', 'ใช้ตอนโดดอยู่ใกล้ๆ ตัวเขา'],
      flip_v: ['ปาแตะไปวางดักบนพื้น ใครวิ่งเหยียบลื่นล้ม', 'ใช้ตอนเขากำลังวิ่งเข้ามา'],
      flip_g: ['ตั้งท่ารอ เขาตีมา เราเอาแตะแปะหน้าผากสวน', 'ใช้ตอนเขาเข้ามาตี รับท่าหนักไม่ได้'],
      flip_k: ['ตั้งท่ารอ รับได้แม้ท่าหนัก แล้วแม่ผลักเขากระเด็น', 'ใช้ตอนเขาง้างสกิล ไม่มีใครตีมาก็ได้นับเพิ่มหนึ่ง'],
      flip_u: ['แม่ปารองเท้าหกข้างรวด ปิดท้ายด้วยข้างใหญ่', 'ใช้ตอนเขาอยู่ไกลจากเรา ถ้าเราโดนตี แม่จะหยุดปา'],
      flip_b: ['เตะเท้าเปล่าทีเดียว เบาๆ', 'ใช้ไล่เขาไปก่อน ระหว่างรอแตะกลับมา'],
      flip_c: ['เรียกแตะกลับมา ใครขวางทางโดนตบ', 'ใช้ตอนเขายืนอยู่ระหว่างเรากับแตะ'],
      flip_y: ['รับแตะที่บินมาไว้ได้ แล้วปาคืนไปเลย', 'ใช้ตอนเขาปาแตะใส่ กดกันก่อนโดนนิดเดียว'],
    },
    more: [['กัน ตอนแตะบินมาเกือบถึงตัว', 'flip_y', { vs: 'flip', gap: 3.2, me: '37-48 guard', foe: '10 skill' }]],
    forms: [{ name: 'ตอนแตะไม่อยู่กับตัว', how: 'ปาไปแล้วยังไม่กลับ หรือหล่นอยู่บนพื้น', gap: 2, slots: { atk: 'flip_b', skill: 'flip_c', rskill: 'flip_c', jskill: 'flip_c', hold: '' }, set(f, o) { Object.assign(f.k, { st: FLOOR, t: 20, x: o.x + 1.2, z: 0, v: 0 }); }, tips: { flip_d: ['ไม่มีแตะให้ยืน วิ่งแล้วสะดุดหน้าคว่ำเอง', 'อย่ากด เรียกแตะกลับมาก่อน'] }, show: { flip_b: { gap: 1.2 }, flip_d: { gap: 5.6 } } }],
    show: { flip_s: { gap: 3.6, me: '8-14 right, 10 skill' }, flip_h: { gap: 3.6, me: '10-100 skill' }, flip_r: { gap: 3.6 }, flip_v: { gap: 3.6, me: '8 jump, 18 skill', foe: '50-110 run back' }, flip_u: { gap: 3.6 } },
  },
  state: () => ({ st: FOOT, n: 0, x: 0, z: 0, t: 0, c: 0, r: 0, by: -1, m: 0, v: 0, e: 1, go: 0, u: 0, uz: 0, ux: 0, ud: 0 }),
  pick(S, w, f, id, q) {
    const k = f.k, out = k.st !== FOOT; k.go = 0; const o = S.nearest(w, f), s = S.hyp(q.x, q.z); if (o && s > .3) { const d = S.wrap(S.Math.atan2(q.x, q.z) - S.dirTo(f, o)); if (S.Math.abs(d) > .25) k.e = d > 0 ? 1 : -1; } // ก้านเอียงไปข้างไหน แตะโค้งออกข้างนั้นก่อน
    if (out && (id === 'flip_s' || id === 'flip_r')) return 'flip_c'; if (out && id === 'flip_1') return 'flip_b';
  },
  hold: (S, w, f, m) => m.id === 'flip_s',
  act(S, w, f, q, m, u) {
    const k = f.k, id = f.move, t = f.t; if (id === 'flip_y') { u.drag(.6); u.move(); u.clampEdge(); if (t >= m.len) S.set(f, 'idle'); return true; }
    const aim = r => { const o = S.nearest(w, f); if (o) f.face = S.wrap(f.face + S.Math.max(-r, S.Math.min(r, S.wrap(S.dirTo(f, o) - f.face)))); };
    if (id === 'flip_s' || id === 'flip_h') {
      const hold = id === 'flip_h'; if (!k.go) {
        aim(.12); if (hold && u.mag > .3) { const o = S.nearest(w, f); if (o) { const d = S.wrap(S.Math.atan2(u.ix, u.iz) - S.dirTo(f, o)); if (S.Math.abs(d) > .25) k.e = d > 0 ? 1 : -1; } }
        if (hold && f.held && (t - 4) % COUNT === 0 && t > 8) tally(S, w, f);
        if (hold ? t >= m.from && (!f.held || t > 88) : t >= m.from) { if (hold) f.t = 90; k.go = f.t; toss(S, w, f, k.e * .42, k.c > 2, 0); f.vx = -S.Math.sin(f.face) * 1.5; f.vz = -S.Math.cos(f.face) * 1.5; }
      } else if (t - k.go > 12) { k.go = 0; S.set(f, 'idle'); return true; }
      u.drag(.8); u.move(); u.clampEdge(); return true;
    }
    if (id === 'flip_r') { if (t < m.from) aim(.10); if (t === m.from) toss(S, w, f, k.e * 1.15, k.c > 2, 0); u.drag(t < 12 ? .93 : .80); u.move(); u.clampEdge(); if (t >= m.len) S.set(f, 'idle'); return true; }
    if (id === 'flip_c') { u.drag(.8); u.move(); u.clampEdge(); if (t === m.from) call(S, w, f); if (t >= m.len) S.set(f, 'idle'); return true; }
    if (id === 'flip_v') { if (t < m.from) { f.vy = S.Math.max(f.vy - .3, -1.4); u.drag(.94); aim(.2); } if (t === m.from) { f.vy = 4.2; k.st === FOOT ? toss(S, w, f, 0, 0, 1) : call(S, w, f); } if (t > m.from + 12) { S.set(f, 'jump'); return true; } return; }
    if (id === 'flip_d') { if (k.st !== FOOT && t === 12) { S.set(f, 'hurt'); f.stun = 48; f.react = 'gut'; S.emit(w, 'flip.trip', { id: f.id, x: f.x, z: f.z }); return true; } if (k.st === FOOT && t === 22 && !f.hits.length) { drop(S, w, f, f.x + S.Math.sin(f.face) * 1.1, f.z + S.Math.cos(f.face) * 1.1); S.emit(w, 'flip.slip', { id: f.id, x: f.x, z: f.z }); } return; } // ไม่มีแตะให้ไถล หน้าคะมำ   ไถลวืดแล้วแตะหลุดกระเด็นไปข้างหน้า
    if (id === 'flip_k') { u.drag(.7); u.move(); if (t === 34) { tally(S, w, f); S.gain(f, 5); } if (t >= m.len) S.set(f, 'idle'); return true; }
    if (id === 'flip_u') { if (t < m.from) aim(.1); if (t === m.from) FLIP.cast(S, w, f); u.drag(.7); u.move(); u.clampEdge(); if (t >= m.len) S.set(f, 'idle'); return true; }
  },
  cast(S, w, f) { const k = f.k; k.u = SHOES + 1; k.uz = 14; k.ux = f.x - S.Math.sin(f.face) * 2.6; k.ud = f.z - S.Math.cos(f.face) * 2.6; S.emit(w, 'flip.mum', { id: f.id, x: k.ux, z: k.ud }); },
  tick(S, w, f) {
    const k = f.k, M = S.Math; k.t++;
    // ---------- แตะข้างหลัก ----------
    const s = mine(w, f);
    if (k.st === OUT || k.st === BACK || k.st === FOE) {
      if (!s) drop(S, w, f, k.x, k.z); // โดนฟัน โดนปัดทิ้ง หรือปลิวออกนอกสนาม
      else {
        k.x = s.x; k.z = s.z; const foe = S.prey(w, f), all = [f, ...S.many(w) ? S.foes(w, f) : [foe]].filter(o => o && o.id !== s.by && catches(S, o, s));
        if (s.by !== f.id && k.st !== FOE) { k.st = FOE; k.t = 0; k.r = M.min(6, k.r + 1); S.emit(w, 'flip.turn', { id: f.id, x: s.x, z: s.z }); } // ร่มสะท้อน
        if (all.length) grab(S, w, f, all[0], s);
        else if (k.st === FOE) { // พุ่งใส่เจ้าของ
          if (s.hits.length) drop(S, w, f, s.x, s.z); else { if (k.t < 44) steer(S, s, f.x, f.z, TURN[s.move]); if (k.t > 74) drop(S, w, f, s.x, s.z); }
        } else if (k.st === OUT) {
          if (k.v) { if (k.t > 20 || s.hits.length) drop(S, w, f, s.x, s.z); }
          else {
            if (foe && !s.hits.length) steer(S, s, foe.x, foe.z, TURN[s.move]); const past = foe ? (foe.x - s.x) * s.dx + (foe.z - s.z) * s.dz : -9, gone = k.t > 16 && past < -1.5 || k.t > 72;
            if (s.hits.length ? k.t > 4 : gone) {
              const big = s.move === 'flip_f3'; if (!s.hits.length && big && !k.m) { k.m = 1; k.t = 0; S.emit(w, 'flip.again', { id: f.id, x: s.x, z: s.z }); } // สาม! วนมาซ้ำอีกรอบก่อนกลับ
              else { if (!s.hits.length) tally(S, w, f); k.st = BACK; k.t = 0; s.move = 'flip_f2'; }
            }
          }
        } else { // วนกลับหาเจ้าของ ยิ่งนานยิ่งเลี้ยวไว จึงไม่วนรอบตัวค้าง
          steer(S, s, f.x, f.z, TURN.flip_f2 + k.t * .0025);
          if (S.hyp(f.x - s.x, f.z - s.z) < .62 && f.y < 1.3) {
            if (['hurt', 'stun', 'air', 'down', 'rise', 'fall', 'ledge', 'climb'].includes(f.st)) { S.emit(w, 'flip.bonk', { id: f.id, x: f.x, z: f.z }); drop(S, w, f, f.x + s.dx * .7, f.z + s.dz * .7); } // รับไม่ทัน เด้งหัวตัวเอง
            else { w.shots = w.shots.filter(q => q !== s); k.st = FOOT; k.t = 0; S.emit(w, 'flip.home', { id: f.id, x: f.x, z: f.z }); }
          } else if (k.t > 150) drop(S, w, f, s.x, s.z);
        }
      }
    } else if (k.st === HELD) {
      const o = w.f[k.by]; if (!o || o.st !== 'atk' || o.move !== 'flip_y') drop(S, w, f, k.x, k.z);
      else { k.x = o.x; k.z = o.z; if (o.t >= S.MOVES.flip_y.from) { const t = o === f ? S.nearest(w, f) : f, a = t ? S.dirTo(o, t) : o.face; o.face = a; const q = launch(S, w, f, { x: o.x + M.sin(a) * .7, z: o.z + M.cos(a) * .7, a, by: o.id, move: 'flip_f4', k: 1 + k.r * .09 }); k.n = q.n; k.st = o === f ? OUT : FOE; k.m = 0; k.t = 0; k.by = -1; S.emit(w, 'flip.return', { id: f.id, to: o.id, x: q.x, z: q.z, dx: q.dx, dz: q.dz, n: k.r }); } }
    } else if (k.st === FLOOR) {
      const d = S.hyp(f.x - k.x, f.z - k.z); if (d < .7 && f.y < .3 && ['idle', 'walk', 'run', 'guard', 'lower', 'atk'].includes(f.st) && k.t > 4) { k.st = FOOT; S.emit(w, 'flip.wear', { id: f.id, x: f.x, z: f.z }); }
      else if (k.t > HOME) { k.x += (f.x - k.x) / d * 2.6 / S.HZ; k.z += (f.z - k.z) / d * 2.6 / S.HZ; if (S.rad(w, k.x, k.z) > w.R) drop(S, w, f, k.x, k.z); } // นอนนานไปก็กระโดดกลับบ้านเอง
      if (k.st === FLOOR && k.t > 8) for (const o of S.foes(w, f)) if (o.st === 'run' && o.y < .1 && !S.safe(o) && S.hyp(o.x - k.x, o.z - k.z) < .5) { const v = S.hyp(o.vx, o.vz) || 1; S.touchHit(w, f, o, S.MOVES.flip_t, k.x, k.z, o.vx / v, o.vz / v); S.emit(w, 'flip.skid', { id: f.id, x: k.x, z: k.z }); k.x -= o.vx / v * .9; k.z -= o.vz / v * .9; k.t = 0; break; }
    } else if (k.st === LOST && k.t > NEW) { k.st = FOOT; S.emit(w, 'flip.fresh', { id: f.id, x: f.x, z: f.z }); }
    // ---------- อัลติ: รองเท้าทั้งตู้ ----------
    if (k.u > 0) {
      if (['hurt', 'stun', 'air', 'down', 'fall', 'ledge'].includes(f.st)) { k.u = 0; S.emit(w, 'flip.mumoff', { id: f.id, x: k.ux, z: k.ud }); }
      else if (--k.uz <= 0) {
        k.u--; const last = k.u === 0, o = S.prey(w, f), side = last ? 0 : ((k.u * 5) % 7 - 3) * .62, a = o ? M.atan2(o.x - k.ux, o.z - k.ud) : f.face, x = k.ux + M.cos(a) * side, z = k.ud - M.sin(a) * side, b = o ? M.atan2(o.x - x, o.z - z) : a; k.uz = k.u === 1 ? 34 : GAP;
        launch(S, w, f, { x, z, a: b, by: f.id, move: last ? 'flip_f6' : 'flip_f5' }); S.emit(w, 'flip.shelf', { id: f.id, x, z, dx: M.sin(b), dz: M.cos(b), last: last ? 1 : 0 });
      }
    }
    if (w.f.find(x => x.item === 'flip' && !x.out) === f) for (const s of w.shots) if (s.move === 'flip_f5' || s.move === 'flip_f6') { // แตะสองคู่ในสนาม ให้คนเดียวคุมทั้งหมด จะได้ไม่เลี้ยวซ้ำ
      let o = S.prey(w, w.f[s.by]); if (!o) continue;
      if (s.hits.length) { s.t = 999; continue; } if (s.t < 30) steer(S, s, o.x, o.z, TURN[s.move]); if (S.many(w)) o = S.foes(w, w.f[s.by]).find(e => catches(S, e, s)) || o;
      if (s.move === 'flip_f5' && catches(S, o, s)) { s.by = o.id; s.dx = -s.dx; s.dz = -s.dz; s.t = 0; s.hits = []; s.k = 1.15; S.gain(o, 4); S.emit(w, 'flip.bat', { id: o.id, x: s.x, z: s.z }); } // ปัดรองเท้าในตู้กลับ
    }
  },
  gone(S, w, f) { w.shots = w.shots.filter(s => s.n !== f.k.n); }, // เจ้าของตกรอบ แตะที่คนอื่นปากลับมาก็หายด้วย
  // ใครฟาดโดนแตะก็ร่วง ฟาดแตะที่นอนอยู่ก็ไถล ตกขอบแล้วเจ้าของต้องรอข้างใหม่
  touch(S, w, owner, hitter, m, arc) {
    const k = owner.k; if (![OUT, BACK, FLOOR].includes(k.st) || !arc(k.x, k.z, .5) || (k.st === FLOOR && k.t < 8)) return; const s = mine(w, owner); if (s && (s.by !== owner.id || s.move === 'flip_f3')) return;
    const l = k.st === FLOOR ? 2.6 : 1.1; drop(S, w, owner, k.x + S.Math.sin(hitter.face) * l, k.z + S.Math.cos(hitter.face) * l); S.emit(w, 'flip.swat', { id: owner.id, to: hitter.id, x: k.x, z: k.z });
  },
  bait: (S, w, owner) => owner.k.st === FLOOR && owner.k.t > 8 ? { x: owner.k.x, z: owner.k.z } : null,
  drill(f) { if (f.k) f.k.c = 0; },
  bot: {
    near: 1.75, range: true,
    think(c) {
      const { w, me, o, q, b, L, s, d, r, nx, nz, R, go, hx, hz } = c, k = me.k, out = k.st !== FOOT, up = !['down', 'rise', 'ledge', 'climb', 'air', 'fall', 'spawn'].includes(o.st), sh = mine(w, me); b.load = 0;
      // แตะถูกปากลับมา: จังหวะพอดีก็รับ
      if (sh && sh.by !== me.id) { const e = Math.hypot(sh.x - me.x, sh.z - me.z); if (e < 2.2 && b.pong !== sh.n) { b.pong = sh.n; if (R() < L.block - .05) { b.held = 16; q.guard = true; return true; } } }
      if (d < 1.9 && s.st === 'atk' && b.guardKey !== s.seq) { b.guardKey = s.seq; const x = R(); if (x < L.block * .3) { q.guard = q.atk = true; return true; } if (x < L.block * .44) { q.guard = q.skill = true; return true; } }
      if (!out && d > 2.2 && d < 5.2 && s.st === 'atk' && s.t > 6 && b.farKey !== s.seq) { b.farKey = s.seq; if (R() < L.block * .75) b.rush = w.tick + 22; } // เขายืนยิงจากไกล: วิ่งไถลเข้าไปตัด
      if (!out && b.rush > w.tick && me.st !== 'atk') { go(nx, nz, true); if (me.st === 'run' && d < 3.2) { q.atk = true; b.rush = 0; } return true; }
      if (r > w.R - 2.4 && d > 1.6) { go(hx + nx * .4, hz + nz * .4, r > w.R - 1.6); return true; } // อย่าให้หลังชนขอบ
      if (me.ult >= 100 && d > 1.8 && d < 7.5 && up && s.st !== 'atk' && R() < L.rate * 1.2) { q.ult = true; return true; }
      if (out) {
        if (k.st === FLOOR || k.st === OUT || k.st === BACK) { // เขาอยู่ระหว่างเรากับแตะ: เรียกกลับให้โดนหลัง
          const ax = me.x - k.x, az = me.z - k.z, l = Math.hypot(ax, az) || 1, t = ((o.x - k.x) * ax + (o.z - k.z) * az) / l, off = Math.abs((o.x - k.x) * az - (o.z - k.z) * ax) / l;
          if (l > 2 && t > .3 && t < l && off < .75 && up && R() < L.rate * 3) { q.skill = true; return true; } if (k.st === FLOOR && l > 2.2 && R() < L.rate * .8) { q.skill = true; return true; }
          if (k.st === FLOOR && l < 2.2 && d > 1.6) { go(-ax / l, -az / l); return true; }
        }
        if (d < 3 && r < w.R - 2.2) { go(-nx * .75 + nz * b.strafe * .7, -nz * .75 - nx * b.strafe * .7, d < 2); return true; } return false;
      }
      if (up && me.st === 'run' && d < 6 && d > 2.4 && R() < L.rate * 1.2) { q.skill = true; q.x = nx + nz * b.strafe * .7; q.z = nz - nx * b.strafe * .7; return true; }
      if (up && d > 3.6 && d < 8 && k.c < 3 && R() < L.rate * .5) { q.skill = true; b.load = 30 + Math.floor(R() * 60); go(nx * .5, nz * .5); return true; }
      if (up && d > 2.2 && d < 8 && R() < L.rate * (k.c > 2 ? 2 : 1.3)) { const e = R() < .5 ? .5 : -.5; q.skill = true; go(nx * .6 + nz * e, nz * .6 - nx * e); return true; }
      if (d > 5 && k.c < 2 && R() < L.rate * .35) { q.guard = q.skill = true; return true; }
      if (d < 2.6 && d > 1.3 && R() < L.rate * .3) { q.jump = true; return true; }
      if (d > 2.6 && d < 4.2 && me.st !== 'run' && R() < L.rate * .4) { go(nx, nz, true); return true; }
      return false;
    },
    atk({ me, q, b }) { if (me.move === 'flip_s') q.skillHeld = b.load > 0; if (me.move === 'flip_h') q.skillHeld = me.t < b.load && !me.k.go; },
    // คนที่สู้กับแตะ: กะจังหวะรับ เข้าประชิดตอนเขาเท้าเปล่า วิ่งไปขัดตอนแม่เปิดตู้
    fear(c) {
      const { w, me, o, q, b, L, s, d, nx, nz, R, go } = c, k = o.k, sh = w.shots.find(x => x.by !== me.id && x.move[5] === 'f' && x.move.startsWith('flip') && !x.hits.length && Math.hypot(x.x - me.x, x.z - me.z) < 2.3 && (me.x - x.x) * x.dx + (me.z - x.z) * x.dz > 0);
      if (sh && b.shot !== sh.n) { b.shot = sh.n; const x = R(); if (me.item === 'umb' && x < .2) { q.guard = q.atk = true; return true; } // ร่มหมุนส่งแตะกลับบ้าน
        if (sh.move !== 'flip_f6' && x < L.block * .52) { b.held = 14; q.guard = true; return true; } if (x < L.block * .95) { q.jump = true; return true; } }
      if (s.st === 'atk' && s.move === 'flip_h' && !sh) { if (b.count !== s.seq) { b.count = s.seq; b.brave = R() < Math.min(.95, L.block + .3) * L.learn; } if (b.brave) { b.held = 0; go(nx, nz, true); if (d < 1.7 && me.guardT >= 9) q.atk = true; return true; } } // ยืนนับหนึ่งถึงสามอยู่: วิ่งเข้าไปตีก่อนนับจบ
      if (k.u > 0 && d > 1.7 && R() < L.block + .2) { go(nx, nz, true); return true; }
      if (k.st === FLOOR && Math.hypot(k.x - me.x, k.z - me.z) < 1.3 && k.t > 14) { if (R() < L.rate * 2) { go((k.x - me.x) * .5, (k.z - me.z) * .5); q.atk = true; return true; } }
      if (k.st !== FOOT && d > 1.6 && d < 5 && R() < L.block + .1) { go(nx, nz, d > 2.6); return true; }
      return false;
    },
  },
};
export default FLIP;
