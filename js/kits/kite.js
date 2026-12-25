// ว่าวสายฟ้า: ปล่อยว่าวขึ้นฟ้า ฟ้าผ่าลงตรงเงาของว่าว ใครยืนพื้นในวงโดนหมด รวมทั้งเจ้าของ ใครลอยอยู่ไม่โดน
// สถานะว่าว: hand = อยู่กับตัว, up = ลอยอยู่ (x z คือตำแหน่งเงา), dive = กำลังโฉบ, lost = สายขาด รอปลิวกลับ
export const LINE = 7.4, BACK = 80, SNIP = 110, FULL = 34, STORM = 9, GAP = 30, FUSE = 32, FLY_MAX = 130; // สายยาวสุด / เวลาที่ว่าวกลับมาเอง / ลากนานเท่านี้ฟ้าเต็มแรง / อัลติ: จำนวนครั้ง ช่วงห่าง เวลาเตือน
const BASE = { dash: 'kite_d', atk: 'kite_1', jatk: 'kite_k', gatk: 'kite_g', gskill: 'bq', ult: 'kite_u', rskill: 'kite_r', jskill: 'kite_s' };
const UP = { ...BASE, skill: 'kite_zap', hold: 'kite_fly' }, GONE = { ...BASE, skill: 'kite_w', rskill: 'kite_w', jskill: 'kick', jatk: 'kick' };
const HANDS = ['kite_up', 'kite_zap', 'kite_fly', 'kite_big', 'kite_r', 'kite_s'];
const steering = f => f.st === 'atk' && f.move === 'kite_fly', aiming = f => f.st === 'atk' && (f.move === 'kite_zap' || f.move === 'kite_big');

// ให้ว่าวอยู่ไม่เกินความยาวสาย และไม่หลุดออกนอกสนาม
function tie(S, w, f) { const k = f.k, dx = k.x - f.x, dz = k.z - f.z, d = S.hyp(dx, dz); if (d > LINE) { k.x = f.x + dx / d * LINE; k.z = f.z + dz / d * LINE; } [k.x, k.z] = S.inside(w, k.x, k.z, .1); }
function drift(S, w, f, wx, wz, k_) { const k = f.k; k.vx += (wx - k.vx) * k_; k.vz += (wz - k.vz) * k_; k.x += k.vx / S.HZ; k.z += k.vz / S.HZ; tie(S, w, f); }
export function launch(S, w, f, at = 1.8) { const k = f.k; Object.assign(k, { st: 'up', t: 0, vx: S.Math.sin(f.face) * 5, vz: S.Math.cos(f.face) * 5, x: f.x + S.Math.sin(f.face) * at, z: f.z + S.Math.cos(f.face) * at }); tie(S, w, f); S.emit(w, 'kite.up', { id: f.id, x: k.x, z: k.z }); }
function lose(S, w, f, by, how) { const k = f.k; if (k.st !== 'up' && k.st !== 'dive') return; Object.assign(k, { st: 'lost', t: 0, lag: 0, vx: 0, vz: 0, hits: [] }); S.emit(w, how, { id: f.id, to: by, x: k.x, z: k.z }); }
// ไฟดูดเจ้าของเอง: เจ็บนิดเดียวแต่เสียจังหวะ และไม่ทำให้น็อก
function shock(S, w, f, dmg = 4) {
  if (S.safe(f) || f.y > .5) return; S.cost(w, f, dmg); f.landed = false; f.vx = f.vz = 0; S.set(f, 'hurt'); f.stun = 30; f.react = 'spin'; f.stop = 5; S.emit(w, 'kite.self', { id: f.id, x: f.x, z: f.z });
}
// ไฟฟ้าสลายคลื่นที่คู่ต่อสู้ยิงมา ถ้าผ่านเข้ามาในระยะ
function zapShots(S, w, f, x, z, r) { if (!w.shots.length) return; w.shots = w.shots.filter(s => { if (s.by === f.id || S.hyp(s.x - x, s.z - z) > r) return true; S.emit(w, 'kite.fizz', { id: f.id, x: s.x, z: s.z }); return false; }); }
export function bolt(S, w, f, m, x, z, own = true) {
  S.emit(w, 'kite.bolt', { id: f.id, x, z, r: m.r, lv: m.lv }); let me = own && S.hyp(f.x - x, f.z - z) < m.r;
  for (const o of S.foes(w, f)) {
    if (S.hyp(o.x - x, o.z - z) > m.r + .2 || o.y > .5 || S.safe(o)) continue;
    // ไฟวิ่งมาตามสาย แรงดันจึงออกจากเจ้าของว่าว และกันได้เมื่อหันหน้าเข้าหาเจ้าของ
    const a = S.dirTo(f, o); if (S.touchHit(w, f, o, m, o.x, o.z, S.Math.sin(a), S.Math.cos(a)) === 'reflect') me = true;
  }
  // ของที่คู่ต่อสู้วางไว้ในวงก็โดนผ่าไปด้วย
  for (const o of S.foes(w, f)) { if (o.box?.st === 'set' && S.hyp(o.box.x - x, o.box.z - z) < m.r) Object.assign(o.box, { st: 'back', t: 0, hot: 0 }); if (o.cut && S.hyp(o.cut.x - x, o.cut.z - z) < m.r) { S.emit(w, 'fade', { x: o.cut.x, z: o.cut.z }); o.cut = null; } }
  zapShots(S, w, f, x, z, m.r + .3); if (me) shock(S, w, f);
}

export default {
  mana: { soft: 3, slow: 90, combo: 1, cost: { kite_w: 0, kite_up: 0, kite_fly: 0, kite_r: 1, kite_s: 1 } }, // เล่นด้วยสกิลเกือบทั้งหมดและแทบไม่ได้ต่อย จึงเติมเองเร็วกว่า   ปล่อยว่าว เก็บว่าว และยืนลาก ไม่คิด
  id: 'kite',
  item: {
    name: 'ว่าวสายฟ้า', style: 'สายล่อเป้า', range: 'ไกล', quirk: 'กดสกิลค้างลากว่าว ปล่อยแล้วฟ้าผ่าตรงเงา ใครยืนพื้นในวงโดนหมด แม้แต่คนเล่นว่าว',
    slots: { ...BASE, skill: 'kite_up', hold: 'kite_fly' },
  },
  weak: [
    { text: 'ตอนลากว่าวเขายืนนิ่ง วิ่งตรงเข้าไปตี สายจะขาด', on: ['kite_fly'], cue: 'พุ่งใส่!' },
    { text: 'เขาลากว่าวอยู่ไกลเกินจะเข้าไปตี ให้วิ่งออกข้างไม่หยุด ฟ้าผ่าตามไม่ทัน' },
    { text: 'เกาะติดตัวเขาไว้ ฟ้าผ่าเจ้าของว่าวได้เหมือนกัน', on: ['kite_u'], cue: 'เกาะเขาไว้!' },
  ],
  moves: {
    kite_1: { light: 1, name: 'เหวี่ยงหลอดด้าย', from: 6, to: 8, next: 13, len: 28, dmg: 6, reach: 1.42, step: 3.2, push: 2.8, stun: 26, react: 'headL', chain: 'kite_2' },
    kite_2: { light: 1, sub: 1, name: 'ตวัดสายไล่', from: 11, to: 14, next: 99, len: 40, dmg: 6, lv: 2, reach: 1.85, side: 1.15, step: 2.6, push: 10, up: 3.6, react: 'blast' },
    kite_up: { skill: 1, lv: 1, name: 'ปล่อยว่าว', from: 10, to: 10, next: 99, len: 26, dmg: 0, hold: 'kite_fly' },
    kite_zap: { light: 1, name: 'ฟ้าผ่าใต้เงา', lv: 2, from: 23, to: 23, next: 99, len: 44, dmg: 9, r: 1.3, push: 6, up: 6, react: 'launch', hold: 'kite_fly' },
    kite_fly: { skill: 1, name: 'ลากเงาว่าว', from: 150, to: 150, next: 999, len: 170, dmg: 0, quiet: 1 },
    kite_big: { skill: 1, sub: 1, name: 'ฟ้าผ่าเต็มแรง', lv: 3, from: 17, to: 17, next: 99, len: 38, dmg: 17, r: 1.6, push: 9, up: 6.5, react: 'launch' },
    kite_w: { light: 1, sub: 1, name: 'กรอสายเก็บว่าว', from: 26, to: 26, next: 99, len: 36, dmg: 0, quiet: 1 },
    kite_d: { light: 1, name: 'สไลด์เกี่ยวขา', from: 8, to: 17, next: 99, len: 42, dmg: 7, lv: 2, reach: 1.15, y: .5, step: 10, push: 4, up: 5.6, react: 'launch' },
    kite_r: { skill: 1, name: 'ว่าวโฉบ', from: 19, to: 19, next: 99, len: 38, dmg: 13, push: 9, up: 5, react: 'blast' },
    kite_k: { light: 1, air: 1, name: 'โหนว่าวถีบ', from: 7, to: 38, next: 99, len: 70, dmg: 7, lv: 2, reach: 1.1, push: 8, up: 3.4, react: 'blast', land: 12 },
    kite_s: { light: 1, air: 1, name: 'เรียกฟ้าใส่ใต้เท้า', lv: 2, from: 20, to: 20, next: 99, len: 90, dmg: 9, r: 1.75, push: 7, up: 6, react: 'launch', land: 16 },
    kite_g: { light: 1, name: 'สายล่อฟ้า', parry: { win: 17, to: 'kite_g2' }, len: 42 },
    kite_g2: { light: 1, sub: 1, name: 'สายล่อฟ้า', lv: 2, from: 5, to: 9, next: 99, len: 32, dmg: 6, shape: 'round', reach: 2, push: 3, up: 7.5, react: 'launch' },
    kite_u: { skill: 1, name: 'ฟ้าไล่ผ่า', lv: 3, from: 28, to: 28, next: 99, len: 48, dmg: 0, ult: 1 },
    kite_ub: { skill: 1, sub: 1, name: 'ฟ้าไล่ผ่า', lv: 2, dmg: 10, r: 1.35, push: 4, up: 6.5, react: 'launch' },
  },
  // คำอธิบายให้คนเล่น กับฉากสาธิต (วิธีเขียนอยู่ใน docs/kits.md)
  guide: {
    rule: 'ฟ้าผ่าลงตรงเงาของว่าวเสมอ ใครยืนในวงโดนหมดรวมทั้งเรา งานของเราคือพาเงาไปทับเขา',
    tips: {
      kite_1: ['กดรัวเหวี่ยงหลอดด้ายสองที ทีที่สองกวาดเขากระเด็น', 'ใช้ตอนยืนใกล้กัน'],
      kite_up: ['ปล่อยว่าวขึ้นฟ้า มันลอยไปหาเขา เงาบนพื้นคือจุดผ่า', 'ใช้ทันทีที่เริ่มสู้ ต้องมีว่าวลอยก่อนถึงเรียกฟ้าได้'],
      kite_fly: ['ยืนนิ่ง กดทิศลากเงาว่าว ปล่อยปุ่มแล้วฟ้าผ่าตรงเงา', 'ใช้ตอนเขาอยู่ไกล ลากนานขึ้นจะผ่าแรงและทะลุกัน'],
      kite_zap: ['ฟ้าผ่าลงตรงเงาว่าว ใครยืนในวงโดนหมด', 'ใช้ตอนเงาว่าวทับตัวเขา เราอย่ายืนในวงด้วย'],
      kite_w: ['กรอสายดึงว่าวกลับมือ', 'ใช้ตอนเขาอยู่ไกล ถ้าไม่กด ว่าวก็กลับเองแต่ช้ากว่า'],
      kite_d: ['สไลด์ต่ำๆ ไปเกี่ยวขาเขาล้ม', 'ใช้ตอนเขาอยู่ห่าง อยากเข้าถึงตัวเร็วๆ'],
      kite_r: ['สั่งว่าวพุ่งลงมาชนเขา ทะลุกัน', 'ใช้ตอนเขายืนกันหรืออยู่ไกล'],
      kite_k: ['โหนว่าวถีบไปข้างหน้า กดทิศเลี้ยวกลางอากาศได้', 'ใช้ตอนเขาอยู่ห่าง หรืออยากลอยข้ามระยะ'],
      kite_s: ['ลอยค้างไว้ แล้วฟ้าผ่าลงใต้เท้า เราไม่โดน', 'ใช้ตอนเขาวิ่งเข้ามาอยู่ใต้ตัวเรา'],
      kite_g: ['ตั้งท่ารอ เขาตีมาก็โดนไฟช็อตกระเด็น', 'ใช้ตอนเขาเข้ามาตี รับท่าหนักไม่ได้'],
      kite_u: ['ฟ้าผ่าไล่ตามเขาติดๆ กัน 9 ครั้ง', 'ใช้ตอนเขาล้มหรือลอยอยู่ อย่ายืนใกล้เขา เราก็โดนได้'],
    },
    forms: [
      { name: 'ตอนว่าวลอยอยู่', how: 'กดสกิลปล่อยว่าวแล้ว', gap: 3, set(f, o) { Object.assign(f.k, { st: 'up', t: 60, x: o.x, z: o.z }); } },
      { name: 'ตอนสายว่าวขาด', how: 'โดนตีใกล้ๆ ระหว่างคุมว่าว', gap: 3, set(f) { Object.assign(f.k, { st: 'lost', t: 0, x: f.x + 1, z: 1.6 }); } },
    ],
    show: { kite_up: { gap: 3.4, len: 120 }, kite_fly: { gap: 3.6, me: '10-75 skill, 18-46 fwd' }, kite_r: { gap: 3.6, foe: '10-70 guard' }, kite_k: { gap: 3 }, kite_s: { gap: 1.1, me: '8 jump, 18 skill' }, kite_u: { gap: 3.4, foe: '120-200 fwd right' } },
    also: { kite_big: 'kite_fly' }, // ท่าที่เกมต่อให้เอง อธิบายไว้ในข้อความของท่าไหน
  },
  state: () => ({ lag: 0, st: 'hand', t: 0, x: 0, z: 0, vx: 0, vz: 0, dx: 0, dz: 1, c: 0, hits: [], m: [], n: 0, ut: 0, w: 0 }), // w = มือกำลังคุมว่าวอยู่  c = ลากมานานแค่ไหน  m = จุดที่ฟ้าจะผ่าในอัลติ [x, z, เวลา]
  slots: f => f.k.st === 'up' || f.k.st === 'dive' ? UP : f.k.st === 'lost' ? GONE : null,
  hold: (S, w, f, m) => m.id === 'kite_zap' ? f.k.st === 'up' && !f.k.c : f.k.st === 'up' || f.k.st === 'hand', // เพิ่งปล่อยปุ่มแล้ว กลับไปลากต่อไม่ได้
  act(S, w, f, q, m, u) {
    const k = f.k, id = f.move, fx = S.Math.sin(f.face), fz = S.Math.cos(f.face), o = S.nearest(w, f);
    if (id === 'kite_up' && f.t === m.from && k.st === 'hand') launch(S, w, f);
    if (id === 'kite_w' && f.t === m.from && k.st === 'lost') { k.st = 'hand'; k.t = 0; S.emit(w, 'kite.home', { id: f.id, fast: 1 }); }
    if (id === 'kite_fly') {
      // มือไม่ว่าง ยืนนิ่ง จอยคุมว่าวแทนตัว ปล่อยปุ่ม = ฟ้าผ่า
      if (f.t <= 5) k.c = 0; if (k.st === 'hand' && f.t >= 6) launch(S, w, f); if (k.st === 'up') { k.c++; drift(S, w, f, u.ix * u.mag * 6.2, u.iz * u.mag * 6.2, .18); }
      if (S.hyp(k.x - f.x, k.z - f.z) > .8) f.face = S.wrap(f.face + S.Math.max(-.14, S.Math.min(.14, S.wrap(S.dirTo(f, k) - f.face))));
      if (k.st === 'up' && f.t > 10 && (!f.held || k.c >= FLY_MAX)) { const big = k.c >= FULL; S.start(w, f, big ? 'kite_big' : 'kite_zap', S.NONE); f.t = big ? 1 : 6; f.face = S.dirTo(f, k); return true; }
      if (q.guard && f.t > 5) { S.set(f, 'idle'); return true; } // กดกัน = ทิ้งการลากกลับมาป้องกันตัว
      if (k.st !== 'up' && k.st !== 'hand') { S.set(f, 'idle'); return true; }
      u.drag(.7); u.move(); u.clampEdge(); return true;
    }
    if (aiming(f)) {
      if (f.t === 1) k.c = 0;
      if (f.t < m.from - 9 && S.hyp(k.x - f.x, k.z - f.z) > .8) f.face = S.wrap(f.face + S.Math.max(-.14, S.Math.min(.14, S.wrap(S.dirTo(f, k) - f.face))));
      if (k.st !== 'up') { if (f.t < m.from) { S.set(f, 'idle'); return true; } }
      else if (f.t < m.from - 9) drift(S, w, f, ...toward(S, k, o, 2.6), .12); // ว่าวยังไหลตามได้ แล้วหยุดนิ่งก่อนผ่า 1/6 วินาที
      else if (f.t < m.from) k.vx = k.vz = 0;
      else if (f.t === m.from) { bolt(S, w, f, m, k.x, k.z); if (f.st !== 'atk') return true; }
    }
    if (id === 'kite_r') {
      if (f.t === 2) { const from = k.st === 'up' ? k : f, a = o && S.hyp(o.x - from.x, o.z - from.z) > .3 && (k.st === 'up' || S.Math.abs(S.wrap(S.dirTo(f, o) - f.face)) < .7) ? S.dirTo(from, o) : f.face; k.dx = S.Math.sin(a); k.dz = S.Math.cos(a); if (k.st === 'hand') { k.x = f.x; k.z = f.z; } k.vx = k.vz = 0; }
      if (f.t === m.from && (k.st === 'up' || k.st === 'hand')) { if (k.st === 'hand') { k.x = f.x + k.dx * .6; k.z = f.z + k.dz * .6; } k.st = 'dive'; k.t = 0; k.hits = []; S.emit(w, 'kite.dive', { id: f.id, x: k.x, z: k.z, dx: k.dx, dz: k.dz }); }
    }
    if (id === 'kite_k') { // โหนว่าวร่อนไปข้างหน้า เลี้ยวได้ พลาดออกนอกขอบก็วกกลับได้
      if (f.t < 5) { u.drag(.9); f.vy = 2.6 + S.GRAV / S.HZ; } else if (f.t <= m.to) { if (u.mag > .2) f.face = S.wrap(f.face + S.Math.max(-.07, S.Math.min(.07, S.wrap(S.Math.atan2(u.ix, u.iz) - f.face)))); const v = f.hits.length ? 3 : 8.2; f.vx = S.Math.sin(f.face) * v; f.vz = S.Math.cos(f.face) * v; f.vy = S.Math.max(f.vy, -1.5) ; if (f.vy < -1.4) f.vy = -1.4 + S.GRAV / S.HZ; }
      if (k.st === 'up') { k.x = f.x; k.z = f.z; k.vx = k.vz = 0; }
    }
    if (id === 'kite_s') { // ลอยค้างแล้วเรียกว่าวมาเหนือหัว ฟ้าผ่าใต้เท้าตัวเอง ตัวลอยอยู่จึงไม่โดน
      if (f.t <= m.from) { u.drag(.84); f.vy = (f.y < 1.1 ? 3 : .25) + S.GRAV / S.HZ; if (k.st === 'hand' && f.t === 6) launch(S, w, f, 0); if (k.st === 'up') { k.x += (f.x - k.x) * .3; k.z += (f.z - k.z) * .3; k.vx = k.vz = 0; } }
      if (f.t === m.from && k.st === 'up') { bolt(S, w, f, m, f.x, f.z, false); f.vy = 4; }
    }
  },
  flying: f => f.k.st === 'dive' ? [{ x: f.k.x, z: f.k.z, back: (S, w, f, by) => lose(S, w, f, by.id, 'kite.swat') }] : [],
  tick(S, w, f) {
    const k = f.k, o = S.prey(w, f); k.t++; k.w = f.st === 'atk' && HANDS.includes(f.move) && f.t <= S.MOVES[f.move].from + 2 ? 1 : 0;
    if (k.st === 'up' && !steering(f) && !aiming(f) && !(f.st === 'atk' && ['kite_r', 'kite_k', 'kite_s'].includes(f.move))) drift(S, w, f, ...toward(S, k, o, 2.1), .05); // ปล่อยสายไว้เฉยๆ ว่าวลอยช้าๆ ไปหาคู่ต่อสู้
    else if (k.st === 'dive' && S.still(w, f, k.x, k.z)) k.t--;
    else if (k.st === 'dive') {
      const v = 13.5; k.x += k.dx * v / S.HZ; k.z += k.dz * v / S.HZ; zapShots(S, w, f, k.x, k.z, 1.1);
      if (k.t > 1 && k.t < 26) for (const e of S.foes(w, f)) {
        if (k.hits.includes(e.id) || e.y > 1.15 || S.hyp(e.x - k.x, e.z - k.z) > .85) continue; k.hits.push(e.id);
        const r = S.touchHit(w, f, e, S.MOVES.kite_r, k.x, k.z, k.dx, k.dz); if (r === 'reflect' || r === 'absorb') { lose(S, w, f, e.id, 'kite.swat'); return; }
      }
      if (k.t >= 30 || S.rad(w, k.x, k.z) > w.R + 1.2 || S.hyp(k.x - f.x, k.z - f.z) > LINE + 1) { k.st = 'up'; k.t = 0; k.vx = k.dx * 5; k.vz = k.dz * 5; tie(S, w, f); }
    } else if (k.st === 'lost' && k.t >= BACK + k.lag) { k.st = 'hand'; k.t = 0; S.emit(w, 'kite.home', { id: f.id, fast: 0 }); }
    // อัลติ: เล็งจุดที่คู่ต่อสู้ยืน สลับกับจุดที่กำลังวิ่งไป ผ่าทุกคนที่อยู่ในวง ล่อกลับมาใส่เจ้าของได้
    if (k.n > 0 && ++k.ut % GAP === 0) { k.n--; if (o) { const lead = k.n % 2 ? .5 : 0, [x, z] = S.inside(w, o.x + o.vx * lead, o.z + o.vz * lead, .3); k.m.push([x, z, 0]); S.emit(w, 'kite.mark', { id: f.id, x, z }); } }
    for (const p of k.m) if (++p[2] === FUSE) bolt(S, w, f, S.MOVES.kite_ub, p[0], p[1]);
    if (k.m.length) k.m = k.m.filter(p => p[2] < FUSE);
  },
  cast(S, w, f) { const k = f.k; if (k.st === 'hand' || k.st === 'lost') launch(S, w, f, .5); k.n = STORM; k.ut = GAP - 8; k.m = []; S.emit(w, 'kite.storm', { id: f.id, x: f.x, z: f.z }); },
  hit(S, w, f, o, m) { if (m.id === 'kite_g2' && f.k.st === 'up') { f.k.x = o.x; f.k.z = o.z; f.k.vx = f.k.vz = 0; } }, // สวนติดแล้วว่าวพุ่งมาคุมเหนือหัวคนโดน
  // โดนตีถึงตัวตอนมือกำลังคุมว่าว (ปล่อย ลาก สั่งผ่า) สายขาด   โดนยิงจากไกลหรือโดนตอนอื่น ว่าวแค่สะบัดกลับมาใกล้ตัว
  hurt(S, w, f, by) { const k = f.k; if (k.w && S.hyp(by.x - f.x, by.z - f.z) < 2.6) lose(S, w, f, by.id, 'kite.cut'); else if (k.st === 'up') { k.vx = (f.x - k.x) * 1.5; k.vz = (f.z - k.z) * 1.5; } },
  // กระโดดตบว่าวร่วงได้ ตอนว่าวโฉบต่ำตีจากพื้นก็โดน
  touch(S, w, f, by, m, arc) { const k = f.k;
    if (m.snip && k.st === 'up') for (let i = 1; i < 6; i++) if (arc(f.x + (k.x - f.x) * i / 6, f.z + (k.z - f.z) * i / 6, .3)) { lose(S, w, f, by.id, 'kite.cut'); k.lag = SNIP; by.stop = S.Math.max(by.stop, 4); return; } // ของมีคมวิ่งฟันผ่านสาย: ขาดสนิท ว่าวกลับมาช้ากว่าปกติ
    if ((k.st === 'up' && by.y > .35 && arc(k.x, k.z, .7)) || (k.st === 'dive' && k.t > 2 && k.t < 26 && arc(k.x, k.z, .5))) { lose(S, w, f, by.id, 'kite.swat'); by.stop = S.Math.max(by.stop, 4); } },
  bait(S, w, f, by) { const k = f.k; return k.st === 'up' && by.y > .35 ? k : null; },
  bot: {
    near: 1.9, slow: { hard: 2 }, range: true,
    from: (f, id) => id === 'kite_r' && f.k.st === 'up' ? f.k : null, // ว่าวโฉบมาจากตัวว่าว ไม่ใช่จากเจ้าของ
    till: { kite_r: 34 }, // ว่าวยังพุ่งต่อหลังมือปล่อยแล้ว
    think(c) {
      const { me, o, q, L, d, nx, nz, R, go, w, b, r, hx, hz } = c, k = me.k, rate = .04 + L.rate * .45, tired = ['down', 'rise', 'ledge', 'climb', 'air'].includes(o.st);
      // ถอยแบบโค้งเข้ากลางสนาม ไม่วิ่งตกขอบ
      const back = run => { const e = Math.max(0, r - (w.R - 3.4)) * .9; let x = -nx + nz * b.strafe * .5 + hx * e, z = -nz - nx * b.strafe * .5 + hz * e; const l = Math.hypot(x, z) || 1; go(x / l, z / l, run && r < w.R - 1.4); return true; };
      if (k.st === 'lost') { if (d > 2.8 && R() < rate * 2.5) { q.skill = true; return true; } return d < 3.4 && R() < .6 ? back(d < 2.8) : false; }
      if (tired && d > 1.5) { if (R() < rate * 3) { q.skill = true; b.load = true; return true; } return d < 3 ? back(false) : false; }
      if (d < 2.1) {
        if (c.s.st === 'atk' && b.rod !== c.s.seq) { b.rod = c.s.seq; if (R() < .16) { q.guard = q.atk = true; return true; } } // ชูหลอดด้ายล่อฟ้า
        if (w.tick < (b.flee || 0)) return back(true); if (R() < rate * .35) { q.jump = true; b.sky = w.tick + 40; return true; } if (R() < .035) b.flee = w.tick + 30; if (d < 1.8 && c.s.st !== 'guard' && R() < .06 - L.rate * .4) { q.atk = true; return true; }
        return false;
      }
      if (r > w.R - 3.2 && d > 2.2 && R() < .8) { const x = hx + nz * b.strafe * .5, z = hz - nx * b.strafe * .5, l = Math.hypot(x, z) || 1; go(x / l, z / l, r < w.R - 1); if (me.st === 'run' && R() < .05) q.jump = true; return true; } // กลับเข้ากลางก่อน ค่อยลากว่าว
      if (c.s.st === 'atk' && d > 2.4 && R() < .85) { go(nz * b.strafe, -nx * b.strafe, r < w.R - 2); return true; } // เขากำลังออกท่า อย่าเพิ่งยืนนิ่งลากว่าว
      if (me.st === 'run' && d < 5.5 && R() < rate * .7) { q.skill = true; return true; }
      if (d < 3.6 && mashing(b)) { b.held = 12; q.guard = d < 3; if (d >= 3) return back(true); return true; } // เขารัวชุดไล่มา: กันแล้วสวน หรือถอยให้พ้นก่อนค่อยลาก
      if (d < 3.8 && c.s.st === 'run') return R() < .5 ? back(true) : false; // เขาวิ่งเข้ามาใกล้: อย่าเพิ่งลาก
      if (d > 2.4 && R() < rate * 2) { b.load = k.st !== 'up' || Math.hypot(k.x - o.x, k.z - o.z) > .9 || R() < .5; q.skill = true; return true; }
      return d < 3.4 && R() < .6 ? back(d < 2.8) : false;
    },
    // ลากเงาไปดักหน้า แล้วปล่อยเมื่อทับตัว
    atk(c) {
      const { me, o, q, b, L, R, nx, nz } = c, k = me.k; if (me.move === 'kite_up' || me.move === 'kite_zap') q.skillHeld = !!b.load;
      if (me.move === 'kite_k' && c.r > c.w.R - 2.2) { c.go(c.hx, c.hz); return; } if (me.move !== 'kite_fly') return; q.atk = false; const g = b.log, see = Math.round(L.see * .4 + 9), p = g[Math.max(0, g.length - 1 - see)], e = g[Math.max(0, g.length - 5 - see)], T = (see + 16) * .8 / 4;
      let tx = p.x + (p.x - e.x) * T, tz = p.z + (p.z - e.z) * T; const near = Math.hypot(tx - me.x, tz - me.z), ahead = (tx - me.x) * nx + (tz - me.z) * nz; if (near < 1.5 || ahead < 1.2) { tx = me.x + nx * 1.6; tz = me.z + nz * 1.6; } // เขาวิ่งเข้าหา: วางวงขวางหน้าเรา
      const dx = tx - k.x, dz = tz - k.z, l = Math.hypot(dx, dz) || 1, own = Math.hypot(k.x - me.x, k.z - me.z), v = Math.min(1, l * 1.6); q.x = dx / l * v; q.z = dz / l * v;
      const ripe = k.c >= FULL, come = -((p.x - e.x) * nx + (p.z - e.z) * nz) / 4, eta = come > .05 ? (Math.hypot(p.x - me.x, p.z - me.z) - 1.7) / come : 99, up = !['down', 'rise', 'air', 'ledge', 'climb', 'fall'].includes(o.st), now = up && own > 1.35 && l < .9 && k.c > 6; // รอให้ลุกก่อน ไม่ผ่าคนที่นอนอยู่
      q.skillHeld = !(now && R() < (eta < see + 20 ? .46 : ripe ? .3 : .02)) && !(up && own > 1.4 && k.c > 100); 
      // มีอะไรพุ่งมาหา: ทิ้งการลากแล้วกัน (ตัดสินใจครั้งเดียวต่อครั้ง)
      const shot = c.w.shots.find(s => s.by !== me.id && s.t > L.see * .6 && Math.hypot(me.x - s.x, me.z - s.z) < 3), rush = c.s.st === 'atk' && (c.d < 3.2 || (c.d < 6.5 && ['cs', 'ss', 'sh'].includes(c.s.move))), charge = c.d < 3.4 && (come > .07 || mashing(b)) && !now, key = shot ? shot.n : rush ? -c.s.seq : charge ? 'r' + Math.floor(c.w.tick / 40) : 0;
      if (key && b.bail !== key) { b.bail = key; if (R() < (shot || c.d > 3.2 ? .92 : .72)) { q.guard = true; b.held = 20; } } if (c.d < 1.7 && R() < L.block * .2) { q.guard = true; b.held = 16; }
    },
    // คนที่สู้กับว่าว: เห็นคนลากว่าวให้วิ่งเข้าใส่ เห็นวงจะผ่าให้หลบหรือโดด
    fear(c) {
      const { me, o, q, b, L, s, d, nx, nz, R, go, w, r, hx, hz } = c, k = o.k; let mx = 0, mz = 0, md = 9;
      for (const p of k.m) if (p[2] > L.see * .6) { const l = Math.hypot(me.x - p[0], me.z - p[1]); if (l < md) { md = l; mx = p[0]; mz = p[1]; } }
      const see = s.st === 'atk' && (s.move === 'kite_zap' || s.move === 'kite_big') && s.seq === o.seq && o.st === 'atk', ds = Math.hypot(me.x - k.x, me.z - k.z);
      if (see && ds < md) { md = ds; mx = k.x; mz = k.z; }
      if (md < 1.9) { // จุดเดียวตัดสินใจครั้งเดียว
        const key = mx + mz * 7; if (b.zapKey !== key) { b.zapKey = key; const x = R(); b.zapDo = x < L.block * .7 ? 1 : x < L.block * .7 + .12 ? 2 : x < L.block * .7 + .12 + L.parry * (me.item === 'umb' ? 1.2 : .4) ? 3 : 0; }
        if (b.zapDo === 1) { const l = md || 1, hug = md === ds ? .5 : .9; let gx = (me.x - mx) / l + nx * hug, gz = (me.z - mz) / l + nz * hug; const g = Math.hypot(gx, gz) || 1; if (r > w.R - 1.2) { gx += hx; gz += hz; } go(gx / g, gz / g, true); return true; }
        // กัน+ตี หันหาเจ้าของว่าว: ปัดฟ้าทิ้งได้ ถ้าเป็นร่มจะส่งไฟย้อนสายกลับไป
        if (b.zapDo === 3 && see && s.t > MOVES_FROM[s.move] - 14 - L.see) { go(nx * .5, nz * .5); q.guard = q.atk = true; b.zapDo = 0; return true; }
        if (b.zapDo === 2 && see && s.t > MOVES_FROM[s.move] - 12 - L.see) { q.jump = true; b.zapDo = 0; return true; }
      }
      // วิ่งเข้าหาตอนไฟเต็มแล้วเงาอยู่บนหัว: โดดข้ามวง
      if (s.st === 'atk' && s.move === 'kite_fly' && k.c >= FULL - 8 && ds < 1.5 && b.hop !== s.seq) { b.hop = s.seq; if (R() < (L.block - .35) * .55) { q.jump = true; go(nx, nz, true); return true; } }
      if (L.learn < 1 && s.st === 'atk' && s.move === 'kite_zap' && d < 4) { go(nz * .5, -nx * .5); return true; } // บอทง่ายยังไม่รู้ว่าต้องวิ่งเข้าหา ได้แต่เดินวนงงๆ
      // เห็นลากว่าวอยู่ = มือไม่ว่าง
      if (s.st === 'atk' && (s.move === 'kite_fly' || (s.move === 'kite_zap' && d < 6 && L.learn === 1)) && d > 1.7) { const a = (Math.floor(w.tick / 20) % 2 ? .8 : -.8) * (1 - L.block); go(nx + nz * a, nz - nx * a, true); // วิ่งตรงเข้าหาคือคำตอบที่ดีสุด ยิ่งเก่งยิ่งส่ายน้อย
         if (me.st === 'run' && d < 3.6 && R() < .08 + L.block * .14) q[R() < (c.rush ?? .25) ? 'skill' : 'atk'] = true; return true; }
      if (k.st === 'up' && ds < .8 && R() < L.rate * .25) { q.jump = true; return true; }
      return false;
    },
  },
};
const mashing = b => b.hab?.use && b.hab.rep > 2 && b.hab.mash;
const MOVES_FROM = { kite_zap: 23, kite_big: 17 };
function toward(S, k, o, v) { if (!o) return [0, 0]; const dx = o.x - k.x, dz = o.z - k.z, d = S.hyp(dx, dz), s = S.Math.min(v, d * 3); return d < .02 ? [0, 0] : [dx / d * s, dz / d * s]; }
