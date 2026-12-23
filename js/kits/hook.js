// โซ่ล่ามคู่: กลางโซ่มี "ป้ากุญแจ" แม่สื่อที่อยากให้ทุกคนอยู่ด้วยกัน   ล่ามแล้วติดกันทั้งสองคน ใครพลาดก็พากันพลาด
// - กฎเดียวที่ทั้งคู่ใช้ได้: ตาป้าวาวเมื่อไร กดกันตอนนั้นพอดี กุญแจหลุด
// - วิ่งจนโซ่ตึงแรงๆ อีกคนเซ   แต่ถ้าเขากันอยู่ คนวิ่งหงายหลังเอง
// - ใครตก อีกคนโดนลาก   คนห้อยกดรัวเพื่อปีน คนข้างบนกันไว้เพื่อยันพื้น หรือจับจังหวะตาวาวเพื่อปลด
export const LINK = 540, LEN = 3, SHINE = 17, SELF = 64, FLOOR = 100, HANG = 54, FLASH = [12, 36], CLIMB = .19, DEEP = 1.65, DIZZY = 170; // ล่ามนานกี่ tick / ยาวกี่เมตร / ตาวาวนาน / ล็อกขาตัวเอง / กุญแจกัดพื้น / ห้อยได้นาน / ตอนห้อยวาวเมื่อไร / ปีนครั้งละ / ห้อยลึก / ปาซ้ำเร็วกว่านี้ป้ามึน
const light = o => ({ light: 1, sub: 1, ...o }), heavy = o => ({ skill: 1, sub: 1, ...o });
const LINKED = { atk: 'hook_c1', skill: 'hook_y', dash: 'hook_e', rskill: 'hook_l', jatk: 'hook_j', jskill: 'hook_o', gatk: 'hook_g', gskill: 'hook_b', ult: 'hook_u' };
const BITTEN = { atk: 'hook_1', skill: 'hook_z', dash: 'hook_d', rskill: 'hook_r', jatk: 'hook_j', jskill: 'hook_j', gatk: 'hook_g', gskill: 'hook_k', ult: 'hook_u' };
const LOW = ['fall', 'ledge', 'climb'], STAND = ['idle', 'walk', 'run', 'guard', 'lower'];
export const hanging = f => f.st === 'fall' && f.y < -1.2;
const grip = o => o.guardT === 0 && STAND.includes(o.st) ? 5 : o.st === 'air' ? 4 : o.y > .1 ? .5 : o.st === 'atk' ? 1.4 : ['down', 'rise'].includes(o.st) ? 1.2 : 1;

const ev = (S, w, type, f, o, more) => S.emit(w, 'hook.' + type, { id: f.id, x: f.x, z: f.z, ...(o ? { to: o.id, x2: o.x, z2: o.z } : {}), ...more });
// คนที่อยู่อีกปลายโซ่   สู้กันสองคนก็คือคู่ต่อสู้เสมอ   มีเกินสองคนต้องจำว่าใคร (k.by) ไม่ใช่คนที่ใกล้ที่สุด
const held = k => k.on === 1 || !!k.sp || k.big === 2;
function mate(S, w, f) { if (!S.many(w) || !held(f.k)) return S.nearest(w, f); const o = w.f[f.k.by]; return o && !o.out ? o : null; }
function stagger(S, o, n, react = 'gut') { S.set(o, 'hurt'); o.stun = n; o.react = react; o.vx = o.vz = 0; o.landed = false; }
function free(k) { k.on = 0; k.t = 0; k.sh = 0; k.sp = null; k.pn = 0; k.hg = 0; k.rf = 0; k.len = LEN; }
// ล่ามติด   ถ้าอีกฝ่ายก็ถือโซ่และเพิ่งล่ามเราใน tick เดียวกัน โซ่พันกันหลุดทั้งคู่
function latch(S, w, f, o) {
  const k = f.k, e = o.item === 'hook' ? o.k : null; if (e?.on === 1) { const tie = e.age === w.tick; free(e); ev(S, w, 'tangle', o, f); if (tie) { free(k); return false; } }
  free(k); if (S.many(w)) { k.by = o.id; k.gb = o.guardT === 0 ? 1 : 0; } k.on = 1; k.t = LINK; k.age = w.tick; k.jk = 20; k.sl = 0; k.d = 0; ev(S, w, 'latch', f, o); return true;
}
// กดกันตรงจังหวะ: กุญแจหลุด แล้วงับขาเจ้าของเอง
function cut(S, w, f, o, who) { const k = f.k; free(k); if (who !== f) { k.d = SELF; if (f.y < .1 && !LOW.includes(f.st)) stagger(S, f, 18); } ev(S, w, 'cut', f, who); who.inv = S.Math.max(who.inv, 8); if (STAND.includes(who.st)) S.set(who, 'idle'); }
function floor(S, w, f, x, z) {
  const k = f.k, out = S.hyp(x, z) > w.R; free(k); k.on = 2; k.t = FLOOR; k.wt = out ? 1 : 0; if (out) { const l = (w.R + .1) / S.hyp(x, z); x *= l; z *= l; } k.x = x; k.z = z; k.len = S.Math.max(LEN, S.hyp(x - f.x, z - f.z)); ev(S, w, out ? 'over' : 'floor', { id: f.id, x, z });
}
// ดึงเข้าหากันจนไม่เกินความยาวโซ่ ใครยึดพื้นดีกว่าขยับน้อยกว่า   ไม่ขึ้นกับว่าใครเป็นผู้เล่นหมายเลขไหน
function tie(S, w, f, o, len) {
  const dx = o.x - f.x, dz = o.z - f.z, d = S.hyp(dx, dz) || .01; if (d <= len) return 0;
  const a = grip(f), b = grip(o), e = (d - len) / d, p = f.stop ? 0 : o.stop ? 1 : b / (a + b), q = o.stop ? 0 : f.stop ? 1 : a / (a + b); f.x += dx * e * p; f.z += dz * e * p; o.x -= dx * e * q; o.z -= dz * e * q; return d - len;
}
const speed = (f, x, z) => f.vx * x + f.vz * z;

const HOOK_KIT = {
  id: 'hook',
  item: { name: 'โซ่ล่ามคู่', style: 'สายพาซวย', range: 'ผสม', quirk: 'ปากุญแจล่ามเขาไว้กับเรา กระชาก เหวี่ยง หรือลากไปด้วยกัน ใครตกอีกคนโดนลาก ตาป้ากุญแจวาวเมื่อไร กดกันได้หลุดทั้งคู่',
    slots: { atk: 'hook_1', skill: 'hook_s', hold: 'hook_h', dash: 'hook_d', rskill: 'hook_r', jatk: 'hook_j', jskill: 'hook_v', gatk: 'hook_g', gskill: 'hook_k', ult: 'hook_u' } },
  weak: [
    { text: 'ตาป้ากุญแจวาวตอนเขาจะกระชาก กดกันพอดี โซ่หลุดไปงับขาเขาเอง', on: ['hook_y', 'hook_w', 'hook_l'], cue: 'กันตอนวาว!' },
    { text: 'โดนล่ามแล้วอย่าวิ่งหนี เข้าประชิดตีเขาเลย' },
    { text: 'เขาควงโซ่นานคือจะปาไกล ก้าวออกข้างแล้วเข้าไปตี ถ้าปาสั้นให้ยกการ์ด', on: ['hook_h'], cue: 'ก้าวหลบ!' },
  ],
  moves: {
    // ยังไม่ล่าม
    hook_1: { light: 1, name: 'ฟาดโซ่', from: 5, to: 7, next: 11, len: 26, dmg: 4, reach: 1.75, side: .7, step: 2.4, push: 2.4, stun: 21, react: 'headL', chain: 'hook_2' },
    hook_2: light({ name: 'ฟาดกลับ', from: 7, to: 9, next: 13, len: 29, dmg: 4, reach: 1.55, side: .8, step: 2.6, push: 2.4, stun: 24, react: 'headR', chain: 'hook_3' }),
    hook_3: light({ name: 'ทุ่มป้าใส่', from: 11, to: 14, next: 22, len: 40, dmg: 6, lv: 2, reach: 1.7, step: 2.6, push: 6, up: 5.2, react: 'launch' }),
    hook_s: { skill: 1, aim: 1, name: 'ปากุญแจ', from: 17, to: 17, next: 99, len: 44, dmg: 0, hold: 'hook_h', quiet: 1 },
    hook_h: heavy({ aim: 1, name: 'ควงแล้วปาไกล', from: 30, to: 30, next: 99, len: 62, dmg: 0, quiet: 1 }),
    hook_sb: light({ name: 'ล่ามติดแล้ว', dmg: 4, push: 1, stun: 30, react: 'gut' }),
    hook_sm: light({ name: 'ป้ามึนโขก', dmg: 2, push: 2, stun: 14, react: 'headL' }),
    hook_d: { light: 1, name: 'วิ่งเอาป้านำ', from: 9, to: 17, next: 99, len: 42, dmg: 9, lv: 2, reach: 1.45, step: 7.6, push: 6, stun: 26, react: 'gut' },
    hook_r: { skill: 1, name: 'กวาดขา', from: 19, to: 23, next: 99, len: 50, dmg: 11, lv: 2, shape: 'cone', reach: 2.5, ang: 1.15, push: 3, up: 4.2, react: 'launch' },
    hook_j: { light: 1, name: 'ป้าตกใส่', air: 1, lv: 2, from: 13, to: 60, next: 99, len: 90, dmg: 10, shape: 'round', reach: 1.4, push: 4.5, up: 4.6, react: 'launch', drop: 1, land: 24 },
    hook_v: { light: 1, name: 'ปักพื้นแล้วพุ่ง', air: 1, from: 9, to: 60, next: 99, len: 70, dmg: 9, lv: 2, reach: 1.1, side: .75, push: 6, up: 4.4, react: 'launch', land: 14 },
    hook_g: { light: 1, name: 'ขึงโซ่รับ', parry: { win: 14, to: 'hook_g2' }, len: 44 },
    hook_g2: light({ name: 'รัดข้อมือแล้วโขก', lv: 2, from: 9, to: 12, next: 22, len: 38, dmg: 4, reach: 1.6, step: 3, push: 2, stun: 30, react: 'headL' }),
    hook_k: { skill: 1, name: 'พันโซ่รับหนัก', parry: { win: 14, heavy: 1, to: 'hook_k2' }, len: 46, quiet: 1 },
    hook_k2: heavy({ name: 'ทุ่มข้ามหัว', lv: 3, from: 14, to: 14, next: 99, len: 46, dmg: 8, push: 8, up: 5.4, react: 'blast', quiet: 1 }),
    // กุญแจกัดพื้นอยู่
    hook_z: { skill: 1, name: 'รูดโซ่พุ่งชน', from: 17, to: 30, next: 99, len: 50, dmg: 9, lv: 2, reach: 1.15, side: .75, push: 6, up: 4.6, react: 'launch' },
    // ล่ามอยู่
    hook_c1: { light: 1, aim: 1, name: 'ดึงมาตบ', from: 7, to: 9, next: 13, len: 28, dmg: 4, reach: 1.35, side: .8, step: 2.4, push: 1.2, stun: 23, react: 'headL', chain: 'hook_c2' },
    hook_c2: light({ name: 'ดึงมาตบอีกที', from: 7, to: 9, next: 13, len: 29, dmg: 4, reach: 1.45, side: .8, step: 2.8, push: 1.2, stun: 25, react: 'headR', chain: 'hook_c3' }),
    hook_c3: light({ name: 'ผลักให้สุดโซ่', from: 11, to: 14, next: 99, len: 42, dmg: 7, lv: 2, reach: 1.6, step: 3, push: 7, up: 4.8, react: 'launch' }),
    hook_y: { skill: 1, aim: 1, name: 'กระชาก', from: 26, to: 26, next: 99, len: 54, dmg: 0, hold: 'hook_w', quiet: 1 },
    hook_w: heavy({ aim: 1, name: 'เหวี่ยงคู่', from: 27, to: 27, next: 199, len: 110, dmg: 0, quiet: 1 }),
    hook_yb: heavy({ name: 'มานี่!', dmg: 10, lv: 2, push: .5, stun: 30, react: 'gut' }),
    hook_wf: heavy({ name: 'ปล่อยมือ', dmg: 14, lv: 3, push: 9, up: 5.6, react: 'blast' }),
    hook_e: { light: 1, aim: 1, name: 'วิ่งลอดพันตัว', from: 10, to: 22, next: 99, len: 46, dmg: 5, lv: 2, reach: 1.2, side: .8, push: .5, stun: 32, react: 'spin' },
    hook_l: { skill: 1, name: 'พาไปเที่ยว', from: 25, to: 58, next: 99, len: 78, dmg: 0, quiet: 1 },
    hook_lb: heavy({ name: 'โดนลากไปเที่ยว', dmg: 5, lv: 1, push: .5, stun: 12, react: 'gut' }),
    hook_o: { light: 1, aim: 1, name: 'ชิงช้าวนหลัง', air: 1, from: 8, to: 26, next: 99, len: 60, dmg: 6, lv: 2, push: 7, up: 4.6, react: 'launch', land: 14 },
    hook_b: { light: 1, name: 'ปลดให้ก็ได้', from: 9, to: 11, next: 99, len: 34, dmg: 4, lv: 2, shape: 'round', reach: 1.6, push: 7, stun: 22, react: 'gut' },
    // อัลติ
    hook_u: { skill: 1, aim: 1, name: 'ป้าใหญ่มาเอง', lv: 3, from: 32, to: 32, next: 199, len: 126, dmg: 0, ult: 1, quiet: 1 },
    hook_ub: heavy({ name: 'ป้าใหญ่คว้า', dmg: 5, lv: 2, push: .5, stun: 58, react: 'gut' }),
    hook_uf: heavy({ name: 'ป้าใหญ่ทับ', dmg: 19, lv: 3, push: 7, up: 6, react: 'blast' }),
  },
  // on = 0 ว่าง 1 ล่ามอยู่ 2 กัดพื้น  t = เหลือเวลา  len = โซ่ยาวเท่าไร  x z = จุดที่กัดพื้น  wt = ห้อยขอบอยู่ไหม  q = กุญแจที่กำลังลอย  d = งับขาตัวเองอยู่
  // sh = ตาวาวเหลือ  jk = พักก่อนกระตุกได้อีก  sl = โซ่หย่อนมานาน  pn pw = กำลังดึงอีกกี่ tick ใครเป็นคนโดนดึง (1 เขา 0 เรา)  sp = กำลังเหวี่ยง  hg = ห้อยมานาน  cg = พักก่อนปีนอีก  ga gb = เรากับเขากดกันค้างอยู่ไหม  age = ล่ามตอนไหน  vz = พุ่งหากุญแจอยู่
  // คำอธิบายให้คนเล่น กับฉากสาธิต (วิธีเขียนอยู่ใน docs/kits.md)
  guide: {
    rule: 'ปากุญแจโดนเขา โซ่จะล่ามเราสองคนไว้ แล้วหลายปุ่มกลายเป็นดึง เหวี่ยง ลาก ใครตกอีกคนโดนลากตาม',
    tips: {
      hook_1: ['กดรัวฟาดโซ่สามที ทีสุดท้ายเขาลอย', 'ใช้ตอนยืนใกล้กัน'],
      hook_s: ['ปากุญแจไปคล้องเขา โดนแล้วโซ่ล่ามเราสองคนติดกัน', 'ใช้ตอนเขาอยู่ไม่ไกล พลาดแล้วกุญแจงับพื้นครู่หนึ่ง'],
      hook_h: ['ควงก่อนแล้วปา ไปไกลและเร็วกว่ากดแตะ', 'ใช้ตอนเขาอยู่ไกล'],
      hook_d: ['วิ่งเอาแม่กุญแจโขกเขา', 'ใช้ตอนเขาอยู่ห่าง'],
      hook_r: ['กวาดโซ่ต่ำๆ เป็นวงกว้าง เขาล้มลอย ทะลุกัน', 'ใช้ตอนวิ่งเข้าไปแล้วเขายืนกันอยู่'],
      hook_j: ['ทุ่มแม่กุญแจลงมาใส่เขา', 'ใช้ตอนโดดอยู่ใกล้ๆ ตัวเขา'],
      hook_v: ['ปักกุญแจลงพื้นข้างหน้า แล้วพุ่งถีบไปตรงนั้น', 'ใช้ตอนเขาอยู่ห่าง อยากพุ่งเข้าหา'],
      hook_g: ['ตั้งท่ารอ เขาตีมา เราโขกสวนแล้วล่ามโซ่เขาเลย', 'ใช้ตอนเขาเข้ามาตี รับท่าหนักไม่ได้'],
      hook_k: ['ตั้งท่ารอ รับได้แม้ท่าหนัก แล้วทุ่มเขาข้ามหัว', 'ใช้ตอนหลังเราติดขอบ เขาจะลอยออกไปแทน'],
      hook_u: ['แม่กุญแจยักษ์คว้าเขาหมุนขึ้นฟ้า แล้วทับลงมา', 'ใช้ตอนเขาอยู่ใกล้ๆ คว้าพลาดมันจะกลับมาทับเรา'],
      hook_c1: ['กดรัว ดึงเขากลับมาตบสามที ทีสุดท้ายเขาลอย', 'ใช้ตอนเขาพยายามเดินหนี'],
      hook_y: ['กระชากเขาลอยมาหาเรา แล้วกดตีต่อได้', 'ใช้ตอนเขาออกท่าอยู่ ถ้าเขากดกันพอดี โซ่จะหลุด'],
      hook_w: ['เหวี่ยงเขาหมุนรอบตัว ปล่อยปุ่มแล้วเขากระเด็น', 'ใช้ตอนอยู่ใกล้ขอบ กดซ้ายขวาเพื่อเลือกทางเหวี่ยง'],
      hook_e: ['วิ่งอ้อมรอบตัวเขา โซ่พันจนเขาหมุนมึน', 'ใช้ตอนล่ามกันแล้วเขายืนเฉย ถ้าเขายกกันไว้จะรับได้'],
      hook_l: ['ลากเขาไถลไปตามพื้น กดทิศเพื่อเลี้ยว', 'ใช้ลากเขาไปใกล้ขอบ ระวังพากันตก'],
      hook_o: ['โหนโซ่เหวี่ยงตัวอ้อมไปถีบจากอีกฝั่ง', 'ใช้ตอนเราอยู่ฝั่งใกล้ขอบ อยากสลับฝั่ง'],
      hook_b: ['ปลดโซ่แล้วผลักเขาออกไป', 'ใช้ตอนใกล้ขอบ เพราะใครตก อีกคนโดนลากตาม'],
      hook_z: ['โซ่ดึงเราพุ่งไปหากุญแจ ชนทุกคนที่ขวาง', 'ใช้ตอนเขายืนอยู่แถวกุญแจ'],
    },
    forms: [
      { name: 'ตอนล่ามติดกันอยู่', how: 'ปากุญแจโดนเขา อยู่ได้ 9 วินาที', gap: 2.4, set(f, o) { Object.assign(f.k, { on: 1, t: LINK, len: LEN, by: o.id, age: 0 }); }, show: { hook_w: { gap: 1.8, me: '10-60 skill' }, hook_l: { gap: 1.8, me: '0-20 run fwd, 18 skill, 40-80 fwd left' }, hook_o: { gap: 1.8 }, hook_e: { gap: 2.4, me: '0-10 run fwd, 8 atk' }, hook_b: { gap: 1.4, me: '20 guard skill', foe: '' } } },
      { name: 'ตอนกุญแจงับพื้น', how: 'ปากุญแจแล้วไม่โดนใคร', gap: 1.8, slots: { hold: '' }, set(f, o) { Object.assign(f.k, { on: 2, t: FLOOR, x: o.x + .6, z: 0, wt: 0 }); } },
    ],
    show: { hook_s: { gap: 2.4, len: 90 }, hook_h: { gap: 3.8, me: '10-46 skill', len: 100 }, hook_r: { gap: 3, foe: '0-60 guard' }, hook_v: { gap: 2.6 }, hook_u: { gap: 2 } },
  },
  state: () => ({ on: 0, t: 0, len: LEN, x: 0, z: 0, wt: 0, q: null, d: 0, sh: 0, jk: 0, sl: 0, pn: 0, pw: 0, sp: null, hg: 0, cg: 0, ga: 0, gb: 0, rf: 0, age: -1, vz: 0, big: 0, go: 0, both: 0, dz: 0, sw: 0, ut: 0, ua: 0, px: 0, pz: 0, ox: 0, oz: 0 }),
  slots: f => f.k?.on === 1 ? LINKED : f.k?.on === 2 ? BITTEN : null,
  pick(S, w, f, id) { const k = f.k; if ((id === 'hook_s' || id === 'hook_v') && k.q) return id === 'hook_s' ? 'hook_r' : 'hook_j'; if (id === 'hook_z' && k.wt) return 'hook_r'; },
  hold: (S, w, f, m) => m.id === 'hook_s' ? !f.k.on : f.k.on === 1,
  act(S, w, f, q, m, u) {
    const k = f.k, M = S.Math, id = f.move, t = f.t, o = mate(S, w, f), still = () => { u.drag(.75); u.move(); u.clampEdge(); }, end = () => { if (t >= m.len) S.set(f, 'idle'); return true; }, aim = () => { if (o) f.face = S.dirTo(f, o); };
    if (id === 'hook_s' || id === 'hook_h') { // ปาออกไปตรงๆ พลาดแล้วกัดพื้น
      still(); if (id === 'hook_h' && t < 20) aim();
      if (t === m.from && !k.on) { k.q = { x: f.x + M.sin(f.face) * .6, z: f.z + M.cos(f.face) * .6, dx: M.sin(f.face), dz: M.cos(f.face), m: k.dz > 0 ? 1 : 0, t: 0, r: 0, far: (id === 'hook_h' ? 27 : 23) - (k.dz > 0 ? 15 : 0), v: id === 'hook_h' ? 19 : 16 }; ev(S, w, 'throw', f); if (k.dz > 0) ev(S, w, 'dizzy', f); k.dz = DIZZY; } return end();
    }
    if (id === 'hook_y') { // กระชาก: ตาวาวก่อน แล้วค่อยดึง
      still(); if (t < 14) aim(); if (k.on !== 1 && t < m.from) { S.set(f, 'idle'); return true; } if (t === 7) shine(S, w, f, o);
      if (t === m.from && o && k.on === 1) {
        if (o.guardT === 0 && STAND.includes(o.st)) { k.pn = 9; k.pw = 0; ev(S, w, 'back', f, o); return true; } // เขายันพื้นอยู่ เราเลยลอยไปหาเขา
        aim(); const h = S.touchHit(w, f, o, S.MOVES.hook_yb, o.x, o.z, M.sin(f.face), M.cos(f.face)); if (h === 'hit') { k.pn = 9; k.pw = 1; ev(S, w, 'yank', f, o); } else if (h) cut(S, w, f, o, o);
      }
      if (t > m.from + 11 && !k.pn && f.buf.atk > 0 && k.on === 1) { S.start(w, f, 'hook_c2', q); return true; } return end();
    }
    if (id === 'hook_w') {
      if (k.on !== 1 && !k.sp) { still(); return t > 34 ? (S.set(f, 'idle'), true) : end(); }
      if (t < m.from) { still(); aim(); if (t === 7) shine(S, w, f, o); return true; }
      if (t === m.from && o) { // จุดหมุนอยู่กลางโซ่ จึงลอยทั้งคู่
        if (S.safe(o)) { S.set(f, 'idle'); return true; } const d = M.max(1.5, M.min(LEN, S.hyp(o.x - f.x, o.z - f.z))), a = S.dirTo(f, o); k.sp = { a, p: .5, r: d, t: 0, x: (f.x + o.x) / 2, z: (f.z + o.z) / 2, dir: M.abs(q.x) > .3 && q.x < 0 ? -1 : 1 }; stagger(S, o, 60, 'spin'); f.y = o.y = .4; ev(S, w, 'spin', f, o); k.go = 0;
      }
      if (k.sp && t > m.from + 12 && !f.held) k.go = 1; return true;
    }
    if (id === 'hook_l') { // ลากไปทางที่หัน
      if (t < m.from) { still(); if (q.x || q.z) f.face = S.wrap(f.face + S.wrap(M.atan2(q.x, q.z) - f.face) * .25); if (t === 6) shine(S, w, f, o); if (k.on !== 1) S.set(f, 'idle'); return true; }
      if (t === m.from && o && k.on === 1 && o.guardT === 0 && STAND.includes(o.st)) { stagger(S, f, 36, 'headL'); f.vx = -M.sin(f.face) * 3; f.vz = -M.cos(f.face) * 3; ev(S, w, 'flop', f, f); return true; }
      if (t <= m.to && k.on === 1 && o && !o.out) {
        if (u.mag > .2) f.face = S.wrap(f.face + M.max(-.07, M.min(.07, S.wrap(M.atan2(u.ix, u.iz) - f.face)))); f.vx = M.sin(f.face) * 8; f.vz = M.cos(f.face) * 8; u.move();
        if ((t - m.from) % 11 === 8 && S.hyp(o.x - f.x, o.z - f.z) > LEN - .5 && !S.safe(o)) S.touchHit(w, f, o, S.MOVES.hook_lb, o.x, o.z, -M.sin(f.face), -M.cos(f.face)); return true;
      }
      still(); return end();
    }
    if (id === 'hook_e') { // วิ่งผ่านตัวเขา โซ่พันรอบตัว
      if (t < 8) { still(); if (t < 6) aim(); return true; } if (t <= m.to && !f.blocked) { f.vx = M.sin(f.face) * 12; f.vz = M.cos(f.face) * 12; } else u.drag(.72); u.move(); u.clampEdge(); if (f.hits.length && t > m.to + 3 && !f.blocked && f.buf.atk > 0) { aim(); S.start(w, f, 'hook_c1', q); return true; } return end();
    }
    if (id === 'hook_o') { // เอาเขาเป็นเสา แกว่งวนไปอีกฝั่ง
      if (f.landed) return; if (t === 1) { k.sw = 0; aim(); } if (k.on !== 1 || !o || t > m.to || o.out || LOW.includes(o.st)) { if (t > m.to) f.hits = f.hits.length ? f.hits : [o ? o.id : 0]; return; }
      if (t < m.from) { f.vy = 3; f.y += f.vy / S.HZ; u.drag(.9); u.move(); return true; }
      const n = m.to - m.from, v = (t - m.from) / n, a0 = M.atan2(f.x - o.x, f.z - o.z), a = a0 + 3.1 / (n + 1), r = M.max(1.15, M.min(2.4, S.hyp(f.x - o.x, f.z - o.z) * .94)), [x, z] = S.inside(w, o.x + M.sin(a) * r, o.z + M.cos(a) * r, .3); f.vx = (x - f.x) * S.HZ; f.vz = (z - f.z) * S.HZ; f.x = x; f.z = z; f.y = .5 + 1 * M.sin(v * 3.14); f.vy = -2; aim();
      if (t === m.to) { f.vx *= .1; f.vz *= .1; const d = S.hyp(o.x - f.x, o.z - f.z) || 1; if (d < 1.9 && o.y < 1.4) S.touchHit(w, f, o, m, o.x, o.z, (o.x - f.x) / d, (o.z - f.z) / d); } return true;
    }
    if (id === 'hook_v') { // ปาปักพื้นข้างหน้า แล้วรูดตามไป
      if (f.landed) return; if (t < m.from) { f.vy = M.max(f.vy, 1); u.drag(.92); return; }
      if (t === m.from) { const [x, z] = S.inside(w, f.x + M.sin(f.face) * 3.6, f.z + M.cos(f.face) * 3.6, .5); k.x = x; k.z = z; k.vz = 1; ev(S, w, 'spike', { id: f.id, x, z }); } const dx = k.x - f.x, dz = k.z - f.z, d = S.hyp(dx, dz) || .01, n = M.max(1, 16 - (t - m.from)); if (t - m.from < 16) { f.vx = dx / n * S.HZ; f.vz = dz / n * S.HZ; f.y = M.max(.12, f.y * .86); f.vy = 0; u.move(); if (d > .05 && t < m.from + 3) f.face = M.atan2(dx, dz); return true; } k.vz = 0; return;
    }
    if (id === 'hook_z') { // รูดตัวไปหากุญแจที่กัดพื้น ชนใครก็ปลิว
      if (t < m.from) { still(); f.face = M.atan2(k.x - f.x, k.z - f.z); return true; } if (t === m.from) ev(S, w, 'zip', f); const dx = k.x - f.x, dz = k.z - f.z, n = m.to - t + 1; if (t <= m.to && !f.blocked) { f.vx = dx / n * S.HZ; f.vz = dz / n * S.HZ; } else u.drag(.6); u.move(); u.clampEdge(); if (t === m.to) free(k); return end();
    }
    if (id === 'hook_k2') { // จับมือที่ต่อยมา ทุ่มข้ามหัวไปข้างหลัง
      still(); if (t === m.from && o && !S.safe(o) && S.hyp(o.x - f.x, o.z - f.z) < 3) { const x = M.sin(f.face), z = M.cos(f.face), [px, pz] = S.inside(w, f.x - x * 1.2, f.z - z * 1.2, .2); o.x = px; o.z = pz; o.y = .9; o.serial++; S.touchHit(w, f, o, m, px, pz, -x, -z); ev(S, w, 'over2', f, o); } return end();
    }
    if (id === 'hook_b') { still(); if (t === m.from - 1) { const had = k.on; free(k); if (had) ev(S, w, 'open', f, o); } return end(); }
    if (id === 'hook_u') return ult(S, w, f, q, m, u, o);
    if (id === 'hook_c1' && t === 6 && k.on === 1 && o && !S.safe(o)) { // ดึงตัวเข้าหากันก่อนตบ ขยับทั้งคู่
      const d = S.hyp(o.x - f.x, o.z - f.z); if (d > 1.3) { k.pn = 4; k.pw = 2; ev(S, w, 'tug', f, o); }
    }
  },
  cast() {},
  hit(S, w, f, o, m, r) { if (m.id === 'hook_g2' && !r.ko && f.k.on !== 1) latch(S, w, f, o); },
  parried(S, w, o) { if (o.move === 'hook_k') return; },
  // เตะกุญแจที่กัดพื้น เจ้าของโดนโซ่ดึงเซ
  touch(S, w, o, f, m, arc) { const k = o.k; if (k.on !== 2 || k.wt || !arc(k.x, k.z, .35) || f.hits.includes(9)) return; f.hits.push(9); free(k); if (STAND.includes(o.st)) { stagger(S, o, 20); const a = S.Math.atan2(k.x - o.x, k.z - o.z); o.vx = S.Math.sin(a) * 6; o.vz = S.Math.cos(a) * 6; } ev(S, w, 'kick', { id: o.id, x: k.x, z: k.z }, f); },
  flying: f => f.k.q ? [{ x: f.k.q.x, z: f.k.q.z, back(S, w, f) { const q = f.k.q; q.r = 1; q.v = 19; q.t = 0; q.far = 70; } }] : [],
  tick(S, w, f) {
    const k = f.k, M = S.Math, o = mate(S, w, f), pf = f.guardT === 0 && !k.ga, po = !!o && o.guardT === 0 && !k.gb; k.ga = f.guardT === 0 ? 1 : 0; k.gb = o && o.guardT === 0 ? 1 : 0;
    if (k.dz > 0) k.dz--; if (k.sh > 0) k.sh--; if (k.jk > 0) k.jk--; if (k.cg > 0) k.cg--;
    if (k.d > 0) { k.d--; if (k.d === 0) ev(S, w, 'loose', f); if (f.st === 'run' || f.st === 'walk') { f.vx *= .84; f.vz *= .84; } } // กุญแจงับขาตัวเอง กระโดดเหยงๆ
    if (k.q) fly(S, w, f, S.many(w) ? S.foes(w, f).find(e => !S.safe(e) && e.y < 1.3 && S.hyp(e.x - k.q.x, e.z - k.q.z) < .72) : o); // กุญแจงับคนแรกที่ขวางทาง
    if (k.big === 2 && !(f.st === 'atk' && f.move === 'hook_u')) k.big = 0; // โดนขัดตอนป้าอุ้มอยู่ ปล่อยมือทันที
    if (k.on === 2) return bitten(S, w, f);
    if (k.on !== 1) return; if (!o || o.st === 'spawn' || f.st === 'spawn' || o.st === 'win' || f.st === 'win') return free(k);
    if (k.sp) return spin(S, w, f, o, po);
    // ใครตก อีกคนโดนลาก
    const fl = LOW.includes(f.st), ol = LOW.includes(o.st);
    if (fl || ol) { hang(S, w, f, o, fl, ol, pf, po); return; } k.hg = 0;
    if (k.sh > 0 && po) { cut(S, w, f, o, o); return; }
    if (--k.t <= 0 && f.st !== 'atk') { free(k); ev(S, w, 'bored', f, o); return; }
    if (k.pn > 0) { // กำลังดึง: 1 เขามาหาเรา 0 เราไปหาเขา 2 เข้าหากัน
      const dx = o.x - f.x, dz = o.z - f.z, d = S.hyp(dx, dz) || .01, go = M.max(0, d - 1.05) / k.pn / d, a = k.pw === 1 ? 0 : k.pw === 0 ? 1 : .5; if (!f.stop && !o.stop) { f.x += dx * go * a; f.z += dz * go * a; o.x -= dx * go * (1 - a); o.z -= dz * go * (1 - a); if (--k.pn === 0 && k.pw === 0 && f.y < .1) stagger(S, f, 24); } return;
    }
    const dx = o.x - f.x, dz = o.z - f.z, d = S.hyp(dx, dz) || .01, x = dx / d, z = dz / d, vf = -speed(f, x, z), vo = speed(o, x, z), drag = f.st === 'atk' && f.move === 'hook_l';
    if (d < k.len - .15) k.sl++; else if (d >= k.len) {
      if (!drag && k.sl > 8 && k.jk <= 0 && !f.stop && !o.stop) { // โซ่ตึงปังตอนวิ่งแรงกว่าอีกคน
        const p = vf - vo > 4.5 ? f : vo - vf > 4.5 ? o : null; if (p && p.y < .1) {
          const v = p === f ? o : f, s = p === f ? 1 : -1; k.jk = 60;
          if (v.guardT === 0 && STAND.includes(v.st)) { stagger(S, p, 30, 'headL'); p.vx = x * s * 3; p.vz = z * s * 3; ev(S, w, 'flop', f, p); }
          else if (!S.safe(v) && v.y < .1) { stagger(S, v, 20); v.vx = -x * s * 7; v.vz = -z * s * 7; ev(S, w, 'jerk', f, v); }
        }
      } k.sl = 0;
    }
    tie(S, w, f, o, k.len);
  },
  holds: f => f.k.sp || f.k.big === 2 ? f.k.by : -1, // กำลังหิ้วใครลอยอยู่
  drill(f) { if (f.k) { free(f.k); f.k.d = 0; f.k.q = null; } },
  bot: {
    // ตะลุมบอน: ล่ามใครแล้วสู้กับคนนั้นให้จบ
    pal: me => held(me.k) ? me.k.by : -1,
    rest: me => me.k.on !== 1 && !(me.k.d > 0), // ล่ามติดแล้วไม่หนี
    // ปักพื้นแล้วพุ่งแรงเลยจุดปักไปอีก ใกล้ขอบอย่าใช้
    mend({ w, me, q }) { if (!q.skill && !q.atk || me.y < .05 || me.st === 'atk' || held(me.k)) return; const l = Math.hypot(q.x, q.z), x = l > .1 ? q.x / l : Math.sin(me.face), z = l > .1 ? q.z / l : Math.cos(me.face); if (Math.hypot(me.x + x * 5.2, me.z + z * 5.2) > w.R - .4) { q.skill = q.atk = false; const r = Math.hypot(me.x, me.z) || 1; q.x = -me.x / r; q.z = -me.z / r; } },
    rush: .3,
    think(c) {
      const { w, me, o, q, b, L, s, d, r, nx, nz, R, go } = c, k = me.k, or = Math.hypot(o.x, o.z), down = ['down', 'air', 'rise'].includes(s.st), tricky = s.st === 'atk' && b.guardKey !== s.seq;
      if (hanging(o) || LOW.includes(o.st) && k.on === 1) return save(c, k);
      if (d < 1.9 && tricky) { b.guardKey = s.seq; const x = R(); if (x < L.block * .14) { q.guard = q.atk = true; return true; } if (x < L.block * .24 && k.on !== 1) { q.guard = q.skill = true; return true; } }
      if (me.ult >= 100 && d > 1.3 && d < 5.5 && !down && s.st !== 'atk' && R() < L.rate) { q.ult = true; return true; }
      if (k.on === 1) {
        const inn = r < or - .4, edge = or > w.R - 3; b.load = 0;
        if (b.trip > w.tick) { go(or > .5 ? o.x / or : nx, or > .5 ? o.z / or : nz, true); if (me.st === 'run') { q.skill = true; b.trip = 0; } return true; } // พาไปเที่ยวทางที่เขาใกล้ขอบ
        if (r > w.R - 1.6 && !inn && R() < L.rate * .6) { q.guard = q.skill = true; return true; } // เราใกล้ขอบกว่า รีบปลด
        if (d < 2.8 && (r > or + .4 ? R() < L.rate * 1.2 : R() < L.rate * .25)) { q.jump = true; b.swing = w.tick + 20; return true; }
        if (!down && d > 1.7 && R() < L.rate * (s.st === 'guard' ? .4 : 2.4)) { q.skill = true; b.load = R() < (edge ? .75 : .45) ? 1 : 0; return true; }
        if (me.st === 'run' && d > 1.2 && d < 3 && !down && R() < L.rate * 1.4) { q[R() < (edge ? .5 : .3) ? 'skill' : 'atk'] = true; go(nx, nz, true); return true; }
        if (d > 1.9 && !down) { go(nx, nz, true); return true; }
        if (!down && d < 2 && R() < L.rate * (edge ? 1.6 : .7)) { q.skill = true; b.load = R() < .75 ? 1 : 0; return true; }
        if (d < 2 && !down && R() < L.rate) { q.atk = true; go(nx, nz); return true; }
        if (d > 1.5 && d < 2.8 && s.st !== 'atk' && R() < L.rate * .7) { go(or > .5 ? o.x / or : nx, or > .5 ? o.z / or : nz, true); b.trip = w.tick + 16; return true; } return false;
      }
      if (k.on === 2) { const kx = k.x - me.x, kz = k.z - me.z, kd = Math.hypot(kx, kz) || 1; if (!k.wt && kd > 1 && (kx * nx + kz * nz) / kd > .6 && !down && R() < L.rate * 4) { q.skill = true; return true; } return false; }
      if (!k.q && !k.dz && d > 2 && d < 5.4 && !down && s.st !== 'atk' && R() < L.rate * 1.4) { q.skill = true; b.load = d > 4.4 || R() < .2 ? 1 : 0; return true; }
      if (me.st === 'run' && d > 1.3 && d < 2.8 && R() < L.rate) { q[R() < .4 ? 'skill' : 'atk'] = true; go(nx, nz, true); return true; }
      if (d > 2 && d < 4.4 && R() < L.rate * .25) { q.jump = true; return true; }
      if (d > 5 && !down) { go(nx, nz, true); return true; }
      return false;
    },
    atk({ w, me, o, q, b, r }) { const k = me.k; if (me.move === 'hook_s' || me.move === 'hook_y') q.skillHeld = !!b.load; if (me.move === 'hook_w' && k.sp) { const a = k.sp.a, x = Math.sin(a) * k.sp.dir, z = Math.cos(a) * k.sp.dir, out = (o.x * z - o.z * x) / (Math.hypot(o.x, o.z) || 1); q.skillHeld = !(k.sp.t > 14 && out > .5); } if (me.move === 'hook_l') { const l = Math.hypot(me.x, me.z); if (l > w.R - 2.4) { q.x = -me.x / l; q.z = -me.z / l; } } if (me.move === 'hook_y' && me.t > 30) q.atk = true; if (me.move === 'hook_w' && !k.sp) q.skillHeld = true; },
    // คนโดนล่าม: เห็นตาวาวกดกัน ไม่ก็วิ่งให้โซ่ตึง
    fear(c) {
      const { w, me, o, q, b, L, s, d, r, nx, nz, R, go } = c, k = o.k; if (w.f.length > 2 && held(k) && k.by !== me.id) return false; // เขาล่ามคนอื่นอยู่ ไม่เกี่ยวกับเรา
      if (k.on === 1) {
        if (LOW.includes(o.st)) return save(c, k);
        if (k.sh > 0) { if (b.wink !== o.seq) { b.wink = o.seq; const x = R(); b.pop = x < L.parry * .7 ? w.tick + 6 + Math.floor(R() * 5) : 0; b.dig = !b.pop && x < L.block * .75 ? 1 : 0; } if (b.pop && w.tick >= b.pop) { b.pop = 0; b.held = 0; q.guard = true; return true; } if (b.pop) { q.guard = false; return true; } if (b.dig) { b.held = 0; q.guard = false; if (k.sh < 3) b.late = w.tick + 3; return true; } return false; }
        if (b.dig && b.late >= w.tick - 1) { b.dig = 0; b.held = 44; q.guard = true; return true; } // เลิกวาวแล้วค่อยกันค้าง ยันพื้นไว้
        if (d > 1.4 && d < 2.7 && o.st === 'atk' && R() < L.block * .5 || b.pull > w.tick) { if (!(b.pull > w.tick)) b.pull = w.tick + 16; const i = r > w.R - 2.2 ? 1 : 0; go(-nx - me.x / (r || 1) * i, -nz - me.z / (r || 1) * i, true); return true; }
        return false;
      }
      if (k.on === 2 && !k.wt && d > 1.6 && R() < L.block * .3) { go(nx, nz, true); if (d < 2.6 && me.st === 'run') q.atk = true; return true; }
      if (s.st === 'atk' && (s.move === 'hook_s' || s.move === 'hook_h') && d > 1.8) { if (b.dodge !== s.seq) { b.dodge = s.seq; b.brave = R() < L.block; } if (b.brave) { go(nz * b.strafe, -nx * b.strafe, true); return true; } }
      if (s.st === 'atk' && s.move === 'hook_u' && s.t < 40) { if (b.dodge !== s.seq) { b.dodge = s.seq; b.brave = R() < L.block + .1; } if (b.brave) { if (d < 2 && s.t < 26) q.atk = true; go(nz * b.strafe, -nx * b.strafe, true); return true; } }
      return false;
    },
  },
};
// อีกคนห้อยอยู่: จับจังหวะตาวาว ไม่ก็ยันพื้น
function save({ w, me, q, b, L, R }, k) { if (k.sh > 0 && b.wink !== k.t) { b.wink = k.t; b.pop = R() < L.parry * 1.1 ? w.tick + 5 : 0; } if (b.pop && w.tick === b.pop) { q.guard = true; b.held = 0; return true; } b.held = 0; q.guard = !(k.sh > 0 || k.hg < 10 || k.hg > 32 && k.hg < 37); return true; }
function shine(S, w, f, o) { if (f.k.on !== 1 || !o) return; f.k.sh = SHINE; ev(S, w, 'shine', f, o); }
function fly(S, w, f, o) {
  const k = f.k, q = k.q, v = q.v / S.HZ; if (S.still(w, f, q.x, q.z)) return;
  if (q.r) { // โดนส่งกลับ: ป้าบินกลับมาหาเจ้าของ แล้วงับขาเจ้าของเอง
    const a = S.Math.atan2(f.x - q.x, f.z - q.z); q.dx = S.Math.sin(a); q.dz = S.Math.cos(a); if (S.hyp(f.x - q.x, f.z - q.z) < .7) { k.q = null; if (S.safe(f) || f.y > 1.3) ev(S, w, 'loose', f); else { k.d = SELF; ev(S, w, 'bite', f); } return; } o = null;
  } q.x += q.dx * v; q.z += q.dz * v; q.t++;
  if (o && !S.safe(o) && o.y < 1.3 && S.hyp(o.x - q.x, o.z - q.z) < .72) {
    k.q = null; const h = S.touchHit(w, f, o, S.MOVES[q.m ? 'hook_sm' : 'hook_sb'], q.x, q.z, q.dx, q.dz); if (q.m) { ev(S, w, 'loose', f); return; } // ยังมึน งับไม่ติด
    if (h === 'hit' || h === 'block') { if (o.hp > 0 && latch(S, w, f, o)) { k.pn = 10; k.pw = h === 'block' ? 0 : 2; if (h === 'block') ev(S, w, 'back', f, o); } } // เขากันไว้ โซ่พันแขนเขา เราเลยลอยไปหา
    else if (h) { k.d = SELF; ev(S, w, 'bite', f); } return;
  }
  if (q.t >= q.far || S.hyp(q.x, q.z) > w.R + .5) { k.q = null; floor(S, w, f, q.x, q.z); }
}
// กุญแจกัดพื้น: เจ้าของไปไกลเกินโซ่ไม่ได้   ห้อยขอบอยู่ก็ค่อยๆ ลากเจ้าของไปหาขอบ   แต่ถ้าเจ้าของตก โซ่ก็ช่วยไว้
function bitten(S, w, f) {
  const k = f.k; if (--k.t <= 0 && f.st !== 'atk') { free(k); ev(S, w, 'loose', f); return; }
  if (f.st === 'fall' && f.y < -.95 && !k.wt && f.hp > 0) { const r = S.hyp(f.x, f.z), l = (w.R + .28) / r; f.x *= l; f.z *= l; f.y = -1.18; f.vx = f.vy = f.vz = 0; f.face = S.Math.atan2(-f.x, -f.z); S.set(f, 'ledge'); free(k); ev(S, w, 'saved', f); return; }
  if (LOW.includes(f.st) || f.stop) return; if (k.len > LEN) k.len = S.Math.max(LEN, k.len - .11); else if (k.wt && k.len > .9) k.len -= f.guardT === 0 ? .008 : .034;
  const dx = k.x - f.x, dz = k.z - f.z, d = S.hyp(dx, dz) || .01; if (d > k.len) { const e = (d - k.len) / d; f.x += dx * e; f.z += dz * e; const v = -(f.vx * dx + f.vz * dz) / d; if (v > 5.5 && f.y < .1 && f.st === 'run') { stagger(S, f, 24, 'headL'); ev(S, w, 'flop', f, f); } }
}
// ตกแล้วห้อย: คนข้างบนโดนลาก คนข้างล่างปีน
function hang(S, w, f, o, fl, ol, pf, po) {
  const k = f.k, M = S.Math; if (k.sh > 0 && k.hg === 0) k.sh = 0; if (fl && ol) { if (!k.both) { k.both = 1; ev(S, w, 'both', f, o); } if (f.st === 'fall' && o.st === 'fall') return; } else k.both = 0;
  for (const p of [f, o]) { const e = p === f ? o : f; if (p.st === 'ledge' && p.t < 2 && !k.hg && !LOW.includes(e.st)) { S.set(p, 'fall'); p.y = -DEEP; k.rf = 1; } } // โซ่รับไว้ก่อนถึงขอบ สิทธิ์เกาะขอบยังอยู่ ได้คืนตอนโซ่หลุด
  const v = fl && f.st === 'fall' ? f : ol && o.st === 'fall' ? o : null, top = v === f ? o : f, press = v === f ? po : pf; if (!v || (v.y > -1.75 && !k.hg) || v.hp <= 0) { if (!v && !fl !== !ol) { const g = fl ? f : o, h = fl ? o : f, d = S.hyp(h.x - g.x, h.z - g.z); if (d > k.len && !h.stop) { const e = (d - k.len) / d; h.x += (g.x - h.x) * e; h.z += (g.z - h.z) * e; } } return; }
  if (k.hg === 0) { v.y = -DEEP; ev(S, w, 'hang', f, v); } k.hg++; const r = S.hyp(v.x, v.z) || 1, l = (w.R + .34) / r; v.x *= l; v.z *= l; v.vx = v.vz = v.vy = 0; v.face = M.atan2(-v.x, -v.z); if (k.hg === FLASH[0] || k.hg === FLASH[1]) { k.sh = 16; ev(S, w, 'shine', f, top); }
  const back = () => { if (k.rf) v.ledge = 0; }; if (press && k.sh > 0) { back(); free(k); ev(S, w, 'snip', f, top); return; } if (k.hg > HANG) { back(); free(k); ev(S, w, 'snap', f, v); return; }
  v.y = M.max(v.y, -DEEP - .2); let pull = top.guardT === 0 && STAND.includes(top.st) ? .012 : .042;
  if ((v.buf.jump > 0 || v.buf.atk > 0) && !k.cg) { v.buf.jump = v.buf.atk = 0; k.cg = 6; v.y += CLIMB; pull += .2; ev(S, w, 'climb', f, v); if (v.y > -.95) { v.y = -1.18; S.set(v, 'ledge'); v.t = 2; k.hg = 0; k.rf = 0; return; } }
  if (LOW.includes(top.st) || top.stop) return; const dx = v.x - top.x, dz = v.z - top.z, d = S.hyp(dx, dz) || .01; top.x += dx / d * pull; top.z += dz / d * pull; const far = S.hyp(v.x - top.x, v.z - top.z); if (far > k.len) { const e = (far - k.len) / far; top.x += (v.x - top.x) * e; top.z += (v.z - top.z) * e; }
  if (S.hyp(top.x, top.z) > w.R - .085) { const a = (w.R + .2) / (S.hyp(top.x, top.z) || 1); top.x *= a; top.z *= a; top.y = 0; top.vy = 0; top.vx = top.vz = 0; top.landed = false; S.set(top, 'fall'); ev(S, w, 'dragged', f, top); }
}
// เหวี่ยงคู่: จุดหมุนอยู่กลางโซ่   คนโดนกันค้างไว้ จุดหมุนเลื่อนไปหาเขา แล้วเจ้าของกลายเป็นคนปลิว
function spin(S, w, f, o, po) {
  const k = f.k, s = k.sp, M = S.Math; if (f.stop || o.stop) return; const busy = f.st !== 'atk' || f.move !== 'hook_w' || o.st !== 'hurt';
  s.t++; if (o.guardT === 0) s.p = M.min(1, s.p + .028); s.r += (LEN * .92 - s.r) * .08; const W = .055 + M.min(.12, s.t * .005); s.a += W * s.dir; const sx = M.sin(s.a), cz = M.cos(s.a);
  // จุดหมุนไม่ออกนอกฉาก แต่คนที่แกว่งอยู่ข้างนอกได้
  [s.x, s.z] = S.inside(w, s.x, s.z, .6); f.x = s.x - sx * s.r * s.p; f.z = s.z - cz * s.r * s.p; o.x = s.x + sx * s.r * (1 - s.p); o.z = s.z + cz * s.r * (1 - s.p); f.y = o.y = .4; f.vx = f.vz = f.vy = o.vx = o.vz = o.vy = 0; f.face = s.a; o.face = S.wrap(s.a + M.PI);
  if (!busy && s.t < 46 && !k.go) return; const tx = cz * s.dir, tz = -sx * s.dir, p = s.p; k.sp = null; k.go = 0; if (f.st !== 'atk') { f.y = f.y > .3 ? .3 : f.y; if (f.st === 'hurt') S.set(f, 'air'); if (o.st === 'hurt') { S.set(o, 'air'); o.vy = 3; } return; }
  k.sl = 0; k.jk = 30; k.t = 85; k.dz = DIZZY; ev(S, w, 'fling', f, o, { oops: p > .75 ? 1 : 0 });
  if (p < .75) { S.touchHit(w, f, o, S.MOVES.hook_wf, o.x, o.z, tx, tz); const v = 5 * p; f.vx = -tx * v; f.vz = -tz * v; f.vy = 3.5; S.set(f, 'jump'); f.face = s.a; } // โซ่ยังล่ามอยู่ เขาปลิวไปไหน เราก็โดนลากไปด้วย
  else { S.set(o, 'idle'); o.y = 0; o.inv = 10; f.vx = -tx * 9.5; f.vz = -tz * 9.5; f.vy = 6; f.react = 'blast'; f.bounce = 0; f.landed = false; S.set(f, 'air'); }
}
// อัลติ: ป้าใหญ่พุ่งไป คว้าได้หมุนขึ้นฟ้าทั้งคู่แล้วทับลงมา   พลาดแล้วป้ากลับมาทับเจ้าของเอง
function ult(S, w, f, q, m, u, o) {
  const k = f.k, M = S.Math, t = f.t, end = () => { if (t >= m.len) S.set(f, 'idle'); return true; };
  if (t === 1) { k.big = 0; if (k.on === 2) free(k); } if (t < m.from) { u.drag(.75); u.move(); u.clampEdge(); if (t < 24 && o) f.face = S.dirTo(f, o); return true; }
  if (t === m.from) { k.big = 1; k.x = f.x + M.sin(f.face) * .8; k.z = f.z + M.cos(f.face) * .8; ev(S, w, 'aunt', f); }
  if (k.big === 1) { // พุ่งออกไป 6.5 เมตร
    u.drag(.7); u.move(); u.clampEdge(); k.x += M.sin(f.face) * .29; k.z += M.cos(f.face) * .29; if (S.many(w)) o = S.foes(w, f).find(e => !S.safe(e) && e.y < 1.7 && S.hyp(e.x - k.x, e.z - k.z) < 1.15);
    if (o && !S.safe(o) && o.y < 1.7 && S.hyp(o.x - k.x, o.z - k.z) < 1.15) { const h = S.touchHit(w, f, o, S.MOVES.hook_ub, k.x, k.z, M.sin(f.face), M.cos(f.face)); if (h === 'hit' && o.hp > 0) { if (S.many(w)) k.by = o.id; k.big = 2; k.ut = 0; k.on = 0; k.sp = null; k.px = f.x; k.pz = f.z; k.ox = o.x; k.oz = o.z; [k.x, k.z] = S.inside(w, (f.x + o.x) / 2, (f.z + o.z) / 2, 1.6); k.ua = S.dirTo(f, o); ev(S, w, 'grabbed', f, o); return true; } if (h) { k.big = 3; k.ut = 0; } }
    if (t >= m.from + 22) { k.big = 3; k.ut = 0; } if (k.big === 3) ev(S, w, 'boomerang', { id: f.id, x: k.x, z: k.z }); return true;
  }
  if (k.big === 3) { k.ut++; u.drag(.7); u.move(); const n = 24 - k.ut; if (n > 0) { k.x += (f.x - k.x) / n; k.z += (f.z - k.z) / n; return true; } k.big = 0; stagger(S, f, 46, 'gut'); ev(S, w, 'squash', f); return true; }
  if (k.big === 2) {
    if (!o || o.out) { k.big = 0; f.y = 0; return end(); } if (o.stop) return true; k.ut++; const n = k.ut, v = M.min(1, n / 10), a = k.ua + n * n * .0052, r = 1.25, y = n < 34 ? 2 * M.sin(n / 34 * 1.57) : 2 * M.max(0, 1 - (n - 34) / 6), at = (p, s, X, Z) => { const x = k.x + M.sin(a) * r * s, z = k.z + M.cos(a) * r * s; p.x = X + (x - X) * v; p.z = Z + (z - Z) * v; p.y = y; p.vx = p.vy = p.vz = 0; };
    at(f, -1, k.px, k.pz); at(o, 1, k.ox, k.oz); f.face = a; o.face = S.wrap(a + M.PI); if (o.st !== 'hurt') { S.set(o, 'hurt'); o.react = 'gut'; } o.stun = 60;
    if (n >= 40) { k.big = 0; f.y = o.y = 0; S.touchHit(w, f, o, S.MOVES.hook_uf, o.x, o.z, M.sin(a), M.cos(a)); ev(S, w, 'crush', f, o); } return true;
  }
  u.drag(.7); u.move(); u.clampEdge(); return end();
}
for (const m of Object.values(HOOK_KIT.moves)) m.notrail = 1; // ชิ้นนี้วาดรอยเหวี่ยงป้าเอง
export default HOOK_KIT;
