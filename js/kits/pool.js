// กระบวยจันทร์กลับด้าน: ตักจันทร์มาเทลงพื้นเป็นบ่อ ในบ่อมี "น้องหงาย" ปลาจันทร์ที่ว่ายหงายท้องและเชื่อว่าคนอื่นต่างหากที่กลับหัว
// - สั่งพลิก: ทุกคนในบ่อสลับไปอยู่ฝั่งตรงข้ามของจุดกลางบ่อพร้อมกัน ห่างกลางเท่าไร ไปโผล่อีกฝั่งเท่านั้น หันหน้ากลับด้วย
// - เห็นเงาปลายทางของตัวเองตลอดเวลา เงาอยู่นอกขอบเมื่อไร พลิกแล้วไปโผล่นอกขอบ เกาะขอบปีนกลับได้ครั้งเดียวต่อยก   เจ้าของก็โดนเหมือนกัน
// - เตะบ่อระหว่างน้ำหมุน: บ่อเลื่อนหนึ่งก้าว เงาของทุกคนเลื่อนสองก้าว คุ้มตอนเขากำลังหนีออกจากน้ำ เตะตามไปแล้วเขายังอยู่ในบ่อ
// - ไม่อยากโดน: เดินออก ยืนตรงกลางพอดี (ไม่ขยับไปไหน) หรือกระโดดให้พ้นน้ำตอนพลิก
import { eyes } from '../maps.js';
export const WIDE = 2.4, BIGW = 3, LIFE = 480, WARN = 42, KICK = 12, SLIDE = 2.6, REST = 70, HOP = 1, FULL = 3.3, MOON = 118, TURN = 26, CORE = 1.5; // บ่อปกติ / บ่อใหญ่ / อยู่นานแค่ไหน / เตือนก่อนพลิก / เลื่อนกี่ tick / เลื่อนไกลแค่ไหน / พลิกแล้วพักเท่าไร / สูงเท่านี้พ้นน้ำ / อัลติ: กว้าง นาน พลิกทุกกี่ tick วงจันทร์ตก
const light = o => ({ light: 1, sub: 1, ...o }), heavy = o => ({ skill: 1, sub: 1, ...o });
const STAY = ['ledge', 'climb', 'fall', 'spawn', 'win', 'down', 'rise'];
export const has = f => !!f.k && f.k.r > 0;
export const wet = (k, o, pad = 0) => k.r > 0 && Math.hypot(o.x - k.x, o.z - k.z) < k.r + pad;
export const mirror = (k, o) => [2 * k.x - o.x, 2 * k.z - o.z]; // เงาอยู่ตรงไหน
const ev = (S, w, type, f, more) => S.emit(w, 'pool.' + type, { id: f.id, x: f.k.x, z: f.k.z, ...more });

function pour(S, w, f, x, z, r) { const k = f.k; [k.x, k.z] = S.inside(w, x, z, .5); k.r = r; k.t = 0; k.f = 0; k.c = 0; k.v = 0; ev(S, w, 'pour', f, { r }); }
const dry = (S, w, f, why = 0) => { const k = f.k; if (k.r) ev(S, w, 'dry', f, { why }); k.r = 0; k.f = 0; k.v = 0; };
// ย้ายคนหนึ่งคนไปฝั่งตรงข้าม   ไกลสุดเลยขอบไปนิดเดียว จะได้คว้าขอบทันในครั้งแรก   เงาพ้นขอบแม้นิดเดียวก็ต้องร่วงจริง เกมกลางดึงคนที่พ้นขอบไม่ถึง .7 กลับเข้ามา จึงวางให้เลยระยะนั้น
function over(S, w, f, o, cx, cz) {
  const x = o.x, z = o.z; let nx = 2 * cx - x, nz = 2 * cz - z; const past = S.rad(w, nx, nz) - w.R; if (past > 0 && (past < .85 || past > 1.4)) [nx, nz] = S.rim(w, nx, nz, past < .85 ? .85 : 1.4);
  for (let i = 0; past > 0 && i < 6 && S.rad(w, nx, nz) - w.R < .8; i++) [nx, nz] = S.rim(w, nx, nz, .85); // มุมในระหว่างสองแผ่น: พ้นขอบหนึ่งแล้วไปชิดอีกขอบ ดันต่อจนพ้นทั้งคู่
  o.x = nx; o.z = nz; o.vx = -o.vx; o.vz = -o.vz; o.face = S.wrap(o.face + S.Math.PI); o.serial++; S.emit(w, 'pool.over', { id: f.id, to: o.id, x, z, x2: nx, z2: nz, jump: 1, oops: S.rad(w, nx, nz) > w.R ? 1 : 0 });
}
// พลิกทั้งบ่อ: คนอื่นมึนนิดหน่อย เจ้าของไม่มึน แต่ย้ายที่เหมือนกัน   อ่านที่ยืนของทุกคนให้ครบก่อนค่อยย้าย
function flip(S, w, f, id) {
  const k = f.k, m = S.MOVES[id], L = w.f.filter(o => !o.out && !STAY.includes(o.st) && o.y < HOP && S.hyp(o.x - k.x, o.z - k.z) < k.r), moved = [];
  for (const o of L) { if (o === f) { if (!f.inv || k.big) moved.push(o); continue; } if (S.safe(o)) continue; const x = o.x - k.x, z = o.z - k.z, d = S.hyp(x, z) || 1; if (S.touchHit(w, f, o, m, k.x, k.z, x / d, z / d) === 'hit') moved.push(o); }
  ev(S, w, 'flip', f, { n: moved.length, r: k.r }); for (const o of moved) if (!(k.big && o === f)) over(S, w, f, o, k.x, k.z);
}

const POOL = {
  mana: { cost: { pool_k: 0 } }, // เตะบ่อที่สั่งพลิกไปแล้ว
  id: 'pool',
  item: { name: 'กระบวยจันทร์กลับด้าน', style: 'สายสลับฝั่ง', range: 'ผสม', quirk: 'เทจันทร์เป็นบ่อ แล้วสั่งพลิก ทุกคนในบ่อโผล่ฝั่งตรงข้ามตรงที่เงายืน เราก็ด้วย',
    slots: { atk: 'pool_1', skill: 'pool_s', hold: 'pool_b', dash: 'pool_d', rskill: 'pool_r', jatk: 'pool_j', jskill: 'pool_v', gatk: 'pool_g', gskill: 'pool_w', ult: 'pool_u' } },
  weak: [
    { text: 'เงาตัวเองอยู่นอกขอบเมื่อไร รีบเดินให้เงากลับเข้าสนาม', on: ['pool_f'], cue: 'ดูเงา!' },
    { text: 'น้ำเริ่มหมุน รีบออกจากบ่อแล้ววิ่งไปตีเจ้าของเลย', on: ['pool_f'] },
    { text: 'จันทร์เต็มดวงตกตรงกลาง ก้าวพ้นกลางวงแล้วยกการ์ดค้างไว้', on: ['pool_u'], cue: 'พ้นกลางแล้วกัน!' },
  ],
  chase: { foes: ['glove', 'pan', 'amp', 'clock', 'umb'], laws: ['sumo', 'ice', 'wind', 'glass'], hp: [36, 29], back: 'โจรสั่งพลิกตอนเงาตัวเองอยู่นอกขอบ น้องหงายคาบกระบวยว่ายหงายท้องกลับมาหาคุณ',
    say: [[(f, o, d) => !f.k.r && d > 1.6 && d < 4, ['pool_s', 'pool_b'], 'ปลานั่นว่ายหงายท้อง ป่วยหรือเปล่า อย่ากดสกิลเทน้ำใส่ฉันนะ'], [(f, o, d, w) => f.k.r > 0 && !f.k.f && !f.k.c && wet(f.k, o) && Math.hypot(...mirror(f.k, o)) > w.R, ['pool_f'], 'บ่อตื้นแค่นี้ ฉันยืนแช่เท้าได้ทั้งวัน คุณไม่กล้าสั่งพลิกหรอก']] },
  moves: {
    pool_1: { light: 1, name: 'เคาะกระบวย', from: 7, to: 9, next: 15, len: 31, dmg: 5, reach: 1.45, side: .7, step: 2.8, push: 2.4, stun: 21, react: 'headL', chain: 'pool_2' },
    pool_2: light({ name: 'ตบน้ำกระจาย', from: 8, to: 10, next: 17, len: 35, dmg: 4, reach: 1.45, side: .9, step: 3, push: 2.4, stun: 24, react: 'headR', chain: 'pool_3' }),
    pool_3: light({ name: 'ตักหงายท้อง', from: 12, to: 15, next: 26, len: 46, dmg: 7, lv: 2, reach: 1.5, side: .8, step: 3.2, push: 5.6, up: 5.4, react: 'launch' }),
    // ---------- บ่อ ----------
    pool_s: { light: 1, name: 'เทจันทร์', from: 17, to: 17, next: 26, len: 40, dmg: 0, hold: 'pool_b', quiet: 1 },
    pool_s1: light({ name: 'น้ำจันทร์สาด', dmg: 4, push: 1.2, stun: 24, react: 'gut' }),
    pool_b: { light: 1, sub: 1, name: 'เทหมดกระบวย', from: 30, to: 30, next: 40, len: 50, dmg: 0, quiet: 1 },
    pool_f: { light: 1, sub: 1, name: 'สั่งพลิก', from: 14, to: 14, next: 22, len: 28, dmg: 0, hold: 'pool_b', quiet: 1, notrail: 1 },
    pool_x: heavy({ name: 'จันทร์กลับด้าน', dmg: 9, push: 4, stun: 26, react: 'stagger' }),
    pool_k: { light: 1, sub: 1, name: 'เตะบ่อ', from: 8, to: 10, next: 20, len: 28, dmg: 0, quiet: 1, notrail: 1 },
    // ---------- ตัวกระบวย ----------
    pool_d: { light: 1, name: 'ไถลผิวน้ำ', from: 10, to: 19, next: 99, len: 44, dmg: 7, lv: 2, reach: 1.4, step: 10, push: 5, up: 4.6, react: 'launch' },
    pool_r: { skill: 1, name: 'วนน้ำสามรอบ', from: 18, to: 28, next: 99, len: 54, dmg: 10, lv: 2, shape: 'round', reach: 1.95, push: 6.5, up: 5, react: 'spin' },
    pool_j: { light: 1, name: 'กระบวยหล่นตุ้บ', air: 1, lv: 2, from: 12, to: 60, next: 99, len: 90, dmg: 8, shape: 'round', reach: 1.45, push: 5.5, up: 4.8, react: 'launch', drop: 1, land: 24 },
    pool_v: { skill: 1, name: 'ดำลงบ่อ', air: 1, lv: 2, from: 12, to: 60, next: 99, len: 90, dmg: 6, shape: 'round', reach: 1.2, push: 4, up: 4, react: 'launch', drop: 1, land: 26 },
    pool_v2: heavy({ name: 'โผล่อีกฝั่ง', lv: 3, from: 9, to: 14, next: 99, len: 40, dmg: 11, shape: 'round', reach: 1.9, push: 6.5, up: 6, react: 'blast' }),
    pool_g: { light: 1, name: 'กระบวยบังหน้า', parry: { win: 14, to: 'pool_g2' }, len: 44 },
    pool_g2: light({ name: 'ตักสวน', lv: 2, from: 6, to: 9, next: 99, len: 34, dmg: 8, reach: 1.75, side: .85, step: 6, push: 6, up: 4.8, react: 'spin' }),
    pool_w: { skill: 1, name: 'พลิกคนเดียว', parry: { win: 14, heavy: 1, to: 'pool_w2' }, len: 47, quiet: 1 },
    pool_w2: heavy({ name: 'โผล่ข้างหลัง', lv: 3, from: 10, to: 13, next: 99, len: 42, dmg: 10, reach: 1.8, side: .9, step: 5, push: 8, up: 5.6, react: 'blast' }),
    pool_u: { skill: 1, aim: 1, name: 'จันทร์เต็มดวง', lv: 3, from: 32, to: 32, next: 199, len: 66, dmg: 0, ult: 1, inv: [32, 42] },
    pool_u1: light({ name: 'ฟ้าพลิก', dmg: 2, push: 0, stun: 14, react: 'stagger' }),
    pool_u2: heavy({ name: 'จันทร์ตกน้ำ', lv: 3, dmg: 16, push: 8, up: 6.6, react: 'blast' }),
  },
  // คำอธิบายให้คนเล่น กับฉากสาธิต (วิธีเขียนอยู่ใน docs/kits.md)
  guide: {
    rule: 'สั่งพลิกบ่อ ทุกคนไปโผล่ตรงที่เงาตัวเองยืน เงาส้มทึบคือไม่มีพื้น เกาะขอบรอดได้ครั้งเดียว',
    tips: {
      pool_1: ['กดรัว เคาะด้วยกระบวยสามที ทีสุดท้ายเขาลอย', 'ใช้ตอนยืนใกล้กัน'],
      pool_s: ['เทจันทร์เป็นบ่อที่พื้น ใครอยู่ในบ่อจะมีเงาบอกที่ลง', 'ใช้ตอนเขาอยู่ใกล้ขอบ แล้วกดสกิลอีกทีเพื่อสั่งพลิก'],
      pool_b: ['ค้างไว้เทหมดกระบวย ได้บ่อใหญ่ขึ้น', 'ช้ากว่า ใช้ตอนเขาล้มหรืออยู่ห่าง'],
      pool_f: ['น้ำหมุนครู่หนึ่งแล้วพลิก ทุกคนในบ่อสลับฝั่ง ทะลุกัน', 'เราก็โดนย้าย ดูเงาตัวเองก่อนว่าอยู่ในสนาม'],
      pool_k: ['เตะบ่อให้เลื่อน เงาของทุกคนเลื่อนไกลสองเท่า', 'ใช้ตอนเขากำลังหนีออกจากน้ำ กดทิศไปทางเขา บ่อจะไล่ตาม'],
      pool_d: ['ไถลเข้าไปเสยเขา ถ้าผ่านบ่อจะทะลุไปอีกฝั่ง', 'ใช้ตอนเขาอยู่ห่าง'],
      pool_r: ['เหวี่ยงกระบวยรอบตัว ทะลุกัน', 'ใช้ตอนวิ่งเข้าไปแล้วเขายืนกัน หรือโดนรุม'],
      pool_j: ['ทิ้งตัวเอากระบวยทุบลงมา', 'ใช้ตอนโดดอยู่ใกล้ๆ ตัวเขา'],
      pool_v: ['ดำหัวลงมาใส่เขา ถ้าลงในบ่อจะโผล่อีกฝั่ง', 'ใช้ตอนโดดอยู่เหนือตัวเขา'],
      pool_v2: ['ดำลงบ่อแล้วพุ่งขึ้นอีกฝั่ง ฟาดคนรอบๆ ทะลุกัน', 'ใช้ตอนเขายืนอยู่ฝั่งตรงข้ามของบ่อ'],
      pool_g: ['ตั้งท่ารอ เขาตีมา เราตักสวนจนเขาหมุน', 'ใช้ตอนเขาเข้ามาตี รับท่าหนักไม่ได้'],
      pool_w: ['ตั้งท่ารอ รับได้แม้ท่าหนัก แล้วโผล่ไปฟาดข้างหลัง', 'ใช้ตอนเห็นเขาง้างสกิลใส่ใกล้ๆ'],
      pool_u: ['บ่อยักษ์พลิกเขาไปมาหลายที แล้วจันทร์ตกกลางบ่อ', 'ใช้ตอนเขาล้มหรือมึนอยู่ใกล้ๆ เราไม่โดนย้าย'],
    },
    more: [['กระโดด + สกิล ให้ลงในบ่อ', 'pool_v2', { gap: 3.4, me: '8 jump, 20 skill', set(f, o) { Object.assign(f.k, { x: 0, z: 0, r: WIDE, t: 0 }); o.x = 1.9; } }]],
    forms: [
      { name: 'ตอนมีบ่ออยู่', how: 'กดสกิลเทบ่อไว้แล้ว', gap: 3.6, set(f, o) { Object.assign(f.k, { x: o.x + .9, z: 0, r: WIDE, t: 0 }); }, show: { pool_f: { me: '10 skill', len: 110 } } },
      { name: 'ตอนน้ำกำลังหมุน', how: 'สั่งพลิกไปแล้ว หรือเพิ่งพลิกเสร็จ', gap: 3.6, slots: { skill: 'pool_k', hold: undefined }, set(f, o) { Object.assign(f.k, { x: o.x - 1.7, z: 0, r: WIDE, t: 0, f: WARN }); }, show: { pool_k: { me: '8 skill fwd, 9-16 fwd', len: 100 } } },
    ],
    show: { pool_s: { gap: 3, me: '10 skill, 62 skill', len: 150 }, pool_b: { gap: 2.6, me: '10-60 skill, 76 skill', len: 170 }, pool_r: { gap: 3, foe: '0-60 guard' }, pool_u: { gap: 3, len: 200 } },
  },
  // x z r = บ่ออยู่ไหน กว้างแค่ไหน (r 0 = ไม่มีบ่อ)  t = บ่อมีมานานเท่าไร  f = นับถอยหลังก่อนพลิก  c = พักก่อนสั่งพลิกอีก  v dx dz = กำลังเลื่อน  big = อัลติเหลือกี่ tick  by = อัลติเล็งใคร  s = ไถลรอบนี้ทะลุบ่อไปแล้ว
  state: () => ({ x: 0, z: 0, r: 0, t: 0, f: 0, c: 0, v: 0, dx: 0, dz: 0, big: 0, by: -1, s: 0 }),
  slots: f => has(f) && !f.k.big ? { ...POOL.item.slots, skill: 'pool_f' } : null,
  pick(S, w, f, id, q) { const k = f.k; if (id === 'pool_f' && (k.f > 0 || k.c > 0)) return 'pool_k'; if (id === 'pool_u' && k.big) return 'pool_1'; void q; }, // น้ำกำลังหมุนอยู่ กดซ้ำ = เตะบ่อเลื่อน
  act(S, w, f, q, m, u) {
    const k = f.k, id = f.move, t = f.t, M = S.Math, still = () => { u.drag(.76); u.move(); u.clampEdge(); }, turn = v => { const o = S.nearest(w, f), a = u.mag > .3 ? M.atan2(u.ix, u.iz) : o ? S.dirTo(f, o) : f.face; f.face = S.wrap(f.face + M.max(-v, M.min(v, S.wrap(a - f.face)))); };
    if (id === 'pool_s' || id === 'pool_b') {
      still(); if (t < m.from) turn(.12); if (t === m.from) { const b = id === 'pool_b', o = S.nearest(w, f), d = b ? 1.2 : M.max(1.6, M.min(4.2, u.mag > .3 || !o ? 2.6 : S.hyp(o.x - f.x, o.z - f.z) + 1.1)), x = M.sin(f.face), z = M.cos(f.face); pour(S, w, f, f.x + x * d, f.z + z * d, b ? BIGW : WIDE); for (const e of S.foes(w, f)) if (S.hyp(e.x - k.x, e.z - k.z) < .9 && e.y < 1 && !S.safe(e)) S.touchHit(w, f, e, S.MOVES.pool_s1, k.x, k.z, x, z); }
      if (t >= m.len) S.set(f, 'idle'); return true;
    }
    if (id === 'pool_f') { f.vx += (u.ix * u.mag * 2.6 - f.vx) * .2; f.vz += (u.iz * u.mag * 2.6 - f.vz) * .2; u.move(); u.clampEdge(); if (t === m.from && k.r > 0 && !k.f) { k.f = WARN; ev(S, w, 'warn', f, { r: k.r }); } if (t >= m.len) S.set(f, 'idle'); return true; }
    if (id === 'pool_k') { still(); if (t < m.from) turn(.2); if (t === m.from && k.r > 0) { k.v = KICK; k.dx = M.sin(f.face); k.dz = M.cos(f.face); ev(S, w, 'kick', f); } if (t >= m.len) S.set(f, 'idle'); return true; }
    if (id === 'pool_d') { // ไถลเข้าบ่อแล้วทะลุไปโผล่อีกฝั่ง
      if (t === 1) k.s = 0;
      if (t > m.from && t < m.to && k.r > 0 && !k.big && !k.s && S.hyp(f.x - k.x, f.z - k.z) < k.r - .25) { const x = k.x - f.x, z = k.z - f.z, d = S.hyp(x, z); if (d > .8 && (x * M.sin(f.face) + z * M.cos(f.face)) > 0) { k.s = 1; const ax = f.x, az = f.z; [f.x, f.z] = S.inside(w, 2 * k.x - ax, 2 * k.z - az, .3); f.serial++; S.emit(w, 'pool.dive', { id: f.id, x: ax, z: az, x2: f.x, z2: f.z, jump: 1 }); } }
      return;
    }
    if (id === 'pool_r') { u.drag(t < 12 ? .75 : .9); if (t >= 14 && t <= m.to && u.mag > .2) { f.vx += u.ix * u.mag * .6; f.vz += u.iz * u.mag * .6; } u.move(); u.clampEdge(); if (t >= m.len + f.blocked) S.set(f, 'idle'); return true; }
    if (id === 'pool_w2' && t === 1) { const o = S.nearest(w, f); if (o) { const ax = f.x, az = f.z; [f.x, f.z] = S.inside(w, 2 * o.x - ax, 2 * o.z - az, .3); f.serial++; f.vx = f.vz = 0; f.face = S.dirTo(f, o); S.emit(w, 'pool.dive', { id: f.id, x: ax, z: az, x2: f.x, z2: f.z, jump: 1 }); } return; }
    if (id === 'pool_u') { still(); if (t === m.from) POOL.cast(S, w, f); if (t >= m.len) S.set(f, 'idle'); return true; }
  },
  cast(S, w, f) { const k = f.k; k.r = FULL; k.big = MOON; k.t = 0; k.f = 0; k.v = 0; k.c = 0; ev(S, w, 'full', f); },
  tick(S, w, f) {
    // อัลติ: จันทร์ลงข้างๆ เขา ไม่ใช่ใต้เท้า พลิกแล้วเขาจึงกระเด็นข้ามไปข้ามมา
    const k = f.k, M = S.Math; if (f.st === 'atk' && f.move === 'pool_u' && f.t < 26) { if (f.t === 1) { dry(S, w, f, 1); k.by = S.nearest(w, f)?.id ?? -1; } const o = w.f.find(o => o.id === k.by && !o.out); if (o) { const a = S.dirTo(o, f); [k.x, k.z] = S.inside(w, o.x + M.sin(a) * 1.2, o.z + M.cos(a) * 1.2, 1.2); f.face = S.dirTo(f, o); } else if (f.t === 1) { k.x = f.x; k.z = f.z; } }
    if (f.st === 'atk' && f.move === 'pool_v' && f.landed && k.r > 0 && !k.big && S.hyp(f.x - k.x, f.z - k.z) < k.r) { // ดำลงกลางบ่อ ไปโผล่อีกฝั่ง
      const ax = f.x, az = f.z; [f.x, f.z] = S.inside(w, 2 * k.x - ax, 2 * k.z - az, .3); f.serial++; f.landed = false; f.y = 0; f.vx = f.vz = f.vy = 0; S.start(w, f, 'pool_v2', S.NONE); S.emit(w, 'pool.dive', { id: f.id, x: ax, z: az, x2: f.x, z2: f.z, jump: 1 });
    }
    if (f.stop || !k.r) return; k.t++;
    if (k.big) { // ฟ้ากับน้ำสลับกันไปมา แล้วจันทร์ตกตรงกลาง
      k.big--; if (k.big > 30 && k.big % TURN === 8) flip(S, w, f, 'pool_u1'); if (k.big > 0) return;
      ev(S, w, 'moon', f); for (const e of S.foes(w, f)) { const x = e.x - k.x, z = e.z - k.z, d = S.hyp(x, z) || .01; if (d < CORE && e.y < 2 && !S.safe(e)) S.touchHit(w, f, e, S.MOVES.pool_u2, k.x, k.z, x / d, z / d); }
      dry(S, w, f, 2); return;
    }
    if (k.c > 0) k.c--; if (k.v > 0) { k.v--; [k.x, k.z] = S.inside(w, k.x + k.dx * SLIDE / KICK, k.z + k.dz * SLIDE / KICK, .5); }
    if (k.f > 0 && --k.f === 0) { k.c = REST; flip(S, w, f, 'pool_x'); k.t = M.max(k.t, LIFE - 200); }
    if (k.t > LIFE && !k.f) dry(S, w, f);
  },
  drill(f, o) { if (f.k && f.k.r && f.k.t > 260) f.k.r = 0; void o; },
  bot: {
    near: 1.9, rush: .3,
    think(c) {
      const { w, me, q, b, L, s, d, r, nx, nz, R, go } = c, k = me.k, down = ['down', 'air', 'rise'].includes(s.st), sr = Math.hypot(s.x, s.z);
      if (d < 1.9 && s.st === 'atk' && b.guardKey !== s.seq) { b.guardKey = s.seq; const x = R(); if (x < .12) { q.guard = q.atk = true; return true; } if (x < .19) { q.guard = q.skill = true; return true; } }
      if (me.ult >= 100 && d < 6 && !down && s.st !== 'jump' && !k.big && R() < L.rate) { q.ult = true; return true; }
      if (k.big) { if (wet(k, me, .4) && Math.hypot(me.x - k.x, me.z - k.z) < CORE + .4 && k.big < 40) { const x = me.x - k.x, z = me.z - k.z, l = Math.hypot(x, z) || 1; go(x / l, z / l, true); return true; } return false; }
      if (!has(me)) { // ใกล้ขอบยิ่งอยากเทบ่อ
        const rim = sr > w.R - 3.4 ? 2 : 1.2; if (d > (s.st === 'run' ? 2.6 : 1.9) && d < 4.2 && !down && s.st !== 'atk' && R() < L.rate * rim) { b.all = 0; q.skill = true; return true; }
        if (down && s.st !== 'rise' && d < 3 && d > 1 && R() < L.rate * .8) { b.all = 1; q.skill = true; return true; } return false;
      }
      const [gx, gz] = mirror(k, s), gr = Math.hypot(gx, gz), in_ = wet(k, s, -.1), [hx, hz] = mirror(k, me), mine = wet(k, me, .1);
      if (mine && eyes.rad(w, hx, hz) > w.R - .5 && (k.f > 0 || in_)) { const x = me.x - k.x, z = me.z - k.z, l = Math.hypot(x, z) || 1, e = eyes.rad(w, me.x, me.z) > w.R - 1.4 ? -1 : 1; go(x / l * e, z / l * e, true); return true; } // เงาเราอยู่นอกขอบ ออกก่อน
      if (!k.f && !in_ && sr > 3.9 && d > 1.8 && d < 4.4 && s.st !== 'atk' && k.t > 50 && R() < L.rate * 1.2) { b.all = 1; q.skill = true; return true; } // เขาอยู่ริม เทบ่อใหม่ตรงนั้น
      if (!k.f && !k.c && in_ && s.y < .3 && (d > 2 && s.st !== 'atk' || gr > w.R || s.st === 'hurt') && R() < L.rate * (gr > w.R ? 6 : sr > 3.4 ? 4 : k.t > 150 ? 1.6 : .7)) { q.skill = true; return true; }
      if (k.f > KICK * .6 && k.f < 36 && !k.v && b.kf !== k.t - WARN + k.f && Math.hypot(s.x - k.x, s.z - k.z) > 1.3) { // เขากำลังหนีออกจากน้ำ เตะบ่อไปทางไหนแล้วเขายังอยู่ในบ่อ ถ้าเงาหลุดขอบด้วยยิ่งดี
        let best = 0; for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, x = Math.sin(a), z = Math.cos(a); let cx = k.x + x * SLIDE, cz = k.z + z * SLIDE; [cx, cz] = eyes.inside(w, cx, cz, .5); const e = Math.hypot(s.x - cx, s.z - cz), g = eyes.rad(w, 2 * cx - s.x, 2 * cz - s.z), v = e < k.r - .35 ? (g > w.R + .05 ? 3 : 1) - e * .1 : 0; if (v > best) { best = v; b.kx = x; b.kz = z; } }
        if (best > 0 && gr < w.R && R() < L.rate * (best > 1.5 ? 12 : 6)) { q.skill = true; return true; }
      }
      if (k.f > 0 && d > 1.8) { const x = gx - me.x, z = gz - me.z, l = Math.hypot(x, z) || 1; if (gr < w.R - .4 && l > 1.3) { go(x / l, z / l, l > 2.6); return true; } return false; } // ไปดักที่เงาของเขา
      if (!k.f && !in_ && d > 2 && d < 5 && R() < L.rate * .5 && k.c === 0) { b.kx = 0; }
      if (mine && !in_ && d < 4.6 && d > 2.2 && Math.hypot(hx - s.x, hz - s.z) < 1.6 && R() < L.rate * 2) { q.jump = true; b.dive = w.tick + 30; return true; } // โผล่อีกฝั่งแล้วถึงตัวพอดี
      if (d < 3 && d > 1.4 && R() < L.rate * .2) { q.jump = true; return true; } void nx; void nz; void r; return false;
    },
    atk({ w, me, q, b, s, d }) {
      const k = me.k; if (me.move === 'pool_f') q.skillHeld = b.all > 0; if (me.move === 'pool_f' && me.t > 13 || me.move === 'pool_b' && me.t > 28) b.all = 0; if (me.move === 'pool_s' || me.move === 'pool_b') { if (me.move === 'pool_s') q.skillHeld = b.all > 0; const e = eyes.rad(w, s.x, s.z); if (e > w.R - 5 && d < 3.4) { const [hx, hz] = eyes.home(w, s.x, s.z), x = s.x - hx * 1.5 - me.x, z = s.z - hz * 1.5 - me.z, l = Math.hypot(x, z) || 1; q.x = x / l; q.z = z / l; } } if (me.move === 'pool_k') { q.x = b.kx || 0; q.z = b.kz || 0; }
      if (me.move === 'pool_d' && k.r > 0) { const x = k.x - me.x, z = k.z - me.z, l = Math.hypot(x, z) || 1; if (l < 4 && d > 2.5) { q.x = x / l; q.z = z / l; } }
    },
    fear(c) {
      const { w, me, o, q, b, L, R, go } = c, k = o.k; if (!k.r) return false; const x = me.x - k.x, z = me.z - k.z, l = Math.hypot(x, z) || .01, key = w.tick - k.t;
      if (b.pk !== key) { b.pk = key; b.care = R() < L.block + .15; b.hop = R() < L.block * .55; b.when = 11 + R() * 18; }
      if (k.big) { if (b.care && l < CORE + 1 && k.big < 62) { go(x / l, z / l, true); return true; } return false; }
      const [gx, gz] = mirror(k, me), out = eyes.rad(w, gx, gz) > w.R - .4, rim = eyes.rad(w, me.x, me.z) > w.R - 1.5; if (l > k.r + .1) return false;
      if (b.held > 0 && !k.c) b.held = 0; // การ์ดกันการพลิกไม่ได้ ยืนกันอยู่ในบ่อมีแต่เสีย
      if (k.f > 0 && k.f < WARN - L.see * .6) { if (b.hop && k.f < b.when) { q.jump = true; return true; } if (b.care || out) { const e = l < .9 || rim ? -1 : 1; go(x / l * e, z / l * e, l > 1); return true; } }
      if (out && b.care && !k.f && !k.c) { const e = rim ? -1 : 1; go(x / l * e, z / l * e, true); return true; }
      return false;
    },
  },
};
export default POOL;
