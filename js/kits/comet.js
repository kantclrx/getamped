// มังกรดาวหาง: "เจ้าหาง" ลูกมังกรขี้โอ่ ผูกสายดาวไว้กับแขนเรา   ปล่อยออกไปแล้วมันเหลือบเห็นหางตัวเองวิบวับ เลยวิ่งไล่งับหางเป็นวง
// - ยิ่งวนยิ่งร้อน ครบรอบละขั้น   ครบสามรอบเวียนหัวล้มตึง
// - เรียกแล้วมันบินมาหา "ที่ที่เรายืนอยู่ตอนนี้" เราจึงเดินเลือกแนวขากลับได้   ร้อนแล้วต้องกดรับให้ทัน ไม่งั้นโดนลากไปทั้งตัว
// - ใครยืนในวงตอนเรียก โดนสายพันแล้วหมุนเป็นลูกข่าง ไม่เลือกว่าใคร เจ้าของก็ด้วย
// - มันหลงของเงา: กันตอนมันเกือบถึงตัว มันเห็นเงาตัวเองในการ์ด ตื่นเต้นบินกลับไปชนเจ้าของ
export const ARM = 0, OUT = 1, RING = 2, HOME = 3, DIZZY = 4; // มังกรอยู่ไหน: บนแขน / พุ่งไป / วนไล่หาง / บินกลับ / นอนเวียนหัว
export const LAP = 40, LAPS = 3, WIDE = 1.15, FLY = 26, LONG = 5.4, HOLD = 14, GLINT = 9, NAP = 110, PRAISE = 28, VAIN = 84, BIG = 92, BITE = 1.55, KEEN = 22; // วนรอบละกี่ tick / กี่รอบถึงเวียนหัว / วงกว้างแค่ไหน / ขาไปนานเท่าไร / สายยาวสุด / กดรับก่อนถึงได้กี่ tick / กันใหม่ๆ ไม่เกินกี่ tick / นอนนานแค่ไหน / ชมนานเท่านี้ร้อนขึ้นขั้นหนึ่ง / ชมเกินนี้ไม่ยอมไป / อัลติ / วนนานเท่านี้ถึงยอมทำงานตอนเรียก
export const loose = f => !!f.k && f.k.st !== ARM;
export const heat = k => { const n = k.n + (k.st === RING ? (k.t / LAP | 0) : 0); return n > 2 ? 2 : n; }; // ร้อนขั้นไหน 0-2
const light = o => ({ light: 1, sub: 1, ...o }), heavy = o => ({ skill: 1, sub: 1, ...o });
const BARE = { atk: 'comet_k1', skill: 'comet_c', dash: 'comet_z', rskill: 'comet_c', jatk: 'comet_q', jskill: 'comet_q', gatk: 'comet_k1', gskill: 'comet_c', ult: 'comet_u' }; // ไม่มีมังกรบนแขนก็ไม่มีอะไรให้พันกัน
const FREE = ['idle', 'walk', 'run', 'guard', 'lower'], BUSY = ['hurt', 'stun', 'air', 'down', 'rise', 'fall', 'ledge', 'climb'];
const BACK = ['comet_b0', 'comet_b1', 'comet_b2'];
const ev = (S, w, type, f, more) => S.emit(w, 'comet.' + type, { id: f.id, x: f.k.x, z: f.k.z, ...more });
const go = (k, st) => { k.st = st; k.t = 0; k.hits = []; };

// ออกจากแขน: n = ร้อนมาแล้วกี่ขั้น
function fly(S, w, f, n) { const k = f.k, M = S.Math; go(k, OUT); k.n = n; k.w = 0; k.a = f.face; k.x = f.x + M.sin(f.face) * .7; k.z = f.z + M.cos(f.face) * .7; ev(S, w, 'go', f, { n }); }
function ring(S, w, f, x, z) { const k = f.k; go(k, RING); [k.cx, k.cz] = S.inside(w, x, z, .9); k.p = S.Math.atan2(k.x - k.cx, k.z - k.cz); k.h = 26; ev(S, w, 'ring', f); }
const home = (S, w, f, n, wild) => { const k = f.k; go(k, HOME); k.n = n; k.w = wild ? 1 : 0; k.a = S.Math.atan2(f.x - k.x, f.z - k.z); };
const faint = (S, w, f, x, z) => { const k = f.k; go(k, DIZZY); [k.x, k.z] = S.inside(w, x, z, .5); k.n = 0; k.w = 0; ev(S, w, 'dizzy', f); };
// เห็นเงาตัวเองในการ์ดที่เพิ่งยก: หลงตัวเอง บินกลับทั้งที่ร้อนจี๋
function dazzle(S, w, f, o) {
  const k = f.k; if (o.st !== 'guard' || o.t > GLINT || S.Math.abs(S.wrap(S.Math.atan2(k.x - o.x, k.z - o.z) - o.face)) > 1.5) return false;
  o.didBlock = true; o.ctr = 26; S.gain(o, 10); home(S, w, f, 2, true); k.hits.push(o.id); ev(S, w, 'glint', f, { to: o.id }); return true;
}
// เรียกกลับ: คนที่อยู่ในวงโดนสายพันก่อน แล้วมังกรค่อยบินมา
function call(S, w, f) {
  const k = f.k, M = S.Math; if (k.st === DIZZY) { home(S, w, f, 0); k.v = 1; ev(S, w, 'tug', f); return; } if (k.st !== RING) { ev(S, w, 'call', f, { n: k.n, no: 1 }); return; }
  if (k.t < KEEN) { home(S, w, f, 0); k.v = 1; k.hits = w.f.map(o => o.id); ev(S, w, 'call', f, { n: 0, no: 2 }); return; } // เพิ่งได้เล่น: งอน โดนลากกลับมาเฉยๆ ไม่โดนใคร
  const n = heat(k), a = k.d > 8 ? M.atan2(k.cx - f.x, k.cz - f.z) : k.d, inn = o => S.hyp(o.x - k.cx, o.z - k.cz) < WIDE + .3 && o.y < .8, spun = [];
  for (const o of S.foes(w, f)) if (inn(o) && !S.safe(o)) { if (S.touchHit(w, f, o, S.MOVES[n > 1 ? 'comet_w2' : 'comet_w'], k.cx, k.cz, M.sin(a), M.cos(a)) === 'hit') { spun.push(o.id); ev(S, w, 'spin', f, { to: o.id }); } }
  if (inn(f) && f.st === 'atk') { if (!w.practice) f.hp = M.max(1, f.hp - 2); S.set(f, 'hurt'); f.stun = 40; f.react = 'spin'; f.vx = M.sin(f.face) * 3; f.vz = M.cos(f.face) * 3; ev(S, w, 'spin', f, { to: f.id, own: 1 }); faint(S, w, f, k.x, k.z); return; } // พันตัวเอง
  home(S, w, f, n); k.v = 0; k.hits = spun; ev(S, w, 'call', f, { n });
}

const COMET = {
  id: 'comet',
  item: { name: 'มังกรดาวหาง', style: 'สายเลี้ยงมังกร', range: 'ใกล้', quirk: 'ปล่อยไปมันวิ่งไล่หางตัวเองเป็นวง ยิ่งวนยิ่งร้อน เรียกกลับแล้วต้องรับให้ทัน ไม่งั้นโดนลาก',
    slots: { atk: 'comet_1', skill: 'comet_t', hold: 'comet_h', dash: 'comet_d', rskill: 'comet_r', jatk: 'comet_j', jskill: 'comet_o', gatk: 'comet_g', gskill: 'comet_k', ult: 'comet_u' } },
  weak: [
    { text: 'กดกันตอนมังกรเกือบถึงตัว มันบินไปลากเจ้าของ แล้ววิ่งไปตีซ้ำ', on: ['comet_t', 'comet_c'], cue: 'กดกัน!' },
    { text: 'มังกรวนอยู่ เขามือเปล่า รีบออกจากวงแล้ววิ่งไปตีเจ้าของ' },
    { text: 'วงมังกรใหญ่แคบลงช้าๆ วิ่งออกนอกวงให้ทันก่อนมันงับหาง', on: ['comet_u'], cue: 'วิ่งออก!' },
  ],
  chase: { foes: ['glove', 'soul', 'clock', 'amp', 'umb'], laws: ['ice', 'sumo', 'wind', 'glass'], hp: [48, 38], back: 'โจรชมมังกรนานไปหน่อย มันหลงตัวเองไม่ยอมไปด้วย เลื้อยกลับมาขดบนแขนคุณ',
    say: [[(f, o, d) => d > 2 && d < 4.6 && f.k.st === ARM, ['comet_t', 'comet_h'], 'มังกรอ้วนนั่นบินไหวเหรอ อย่ากดสกิลปล่อยมันมานะ'], [(f, o) => f.k.st === RING && f.k.t > KEEN && o.y < .4 && Math.hypot(o.x - f.k.cx, o.z - f.k.cz) < WIDE + .3, ['comet_c'], 'ฉันยืนกลางวงแล้วไง คุณไม่กล้ากดสกิลเรียกมันกลับหรอก']] },
  moves: {
    comet_1: { light: 1, name: 'งับ', from: 6, to: 8, next: 13, len: 26, dmg: 5, reach: 1.42, side: .75, step: 3.2, push: 2.4, stun: 21, react: 'headL', chain: 'comet_2' },
    comet_2: light({ name: 'งับซ้ำ', from: 7, to: 9, next: 14, len: 30, dmg: 5, reach: 1.4, side: .75, step: 3.4, push: 2.4, stun: 24, react: 'gut', chain: 'comet_3' }),
    comet_3: light({ name: 'หางดาวเสย', from: 11, to: 14, next: 24, len: 38, dmg: 8, lv: 2, reach: 1.55, side: .9, step: 3.6, push: 5.4, up: 5.6, react: 'launch' }),
    // ---------- ปล่อย วน เรียก รับ ----------
    comet_t: { light: 1, name: 'ไปเลยเจ้าหาง', from: 17, to: 17, next: 199, len: 60, dmg: 0, hold: 'comet_h', quiet: 1 },
    comet_h: light({ name: 'ชมก่อนปล่อย', from: 199, to: 199, next: 199, len: 200, dmg: 0, quiet: 1 }),
    comet_v: light({ name: 'หลงตัวเอง', from: 99, to: 99, next: 99, len: 40, dmg: 0, quiet: 1 }),
    comet_c: { light: 1, sub: 1, name: 'กลับมานี่', from: 10, to: 10, next: 99, len: 22, dmg: 0, quiet: 1, notrail: 1 },
    comet_y: { light: 1, sub: 1, name: 'กางแขนรับ', from: 99, to: 99, next: 99, len: 30, dmg: 0, quiet: 1, notrail: 1 },
    comet_s: heavy({ name: 'รับแล้วเหวี่ยง', lv: 3, from: 5, to: 13, next: 20, len: 34, dmg: 11, shape: 'round', reach: 2.1, push: 8.5, up: 5.6, react: 'blast' }),
    comet_x: light({ name: 'โดนลาก', from: 99, to: 99, next: 99, len: 48, dmg: 0, quiet: 1, notrail: 1 }),
    comet_x1: light({ name: 'ลากไปชน', lv: 2, dmg: 5, push: 4.5, up: 4.6, react: 'launch' }),
    // ---------- ตัวมังกรโดนใคร ----------
    comet_f: light({ name: 'ดาวหางพุ่ง', dmg: 6, push: 1.4, stun: 26, react: 'gut' }),
    comet_f2: light({ name: 'โดนหางฟาด', dmg: 3, push: 2.2, stun: 17, react: 'headR' }),
    comet_w: heavy({ name: 'ลูกข่าง', lv: 2, dmg: 6, push: 6, up: 4.8, react: 'spin' }),
    comet_w2: heavy({ name: 'ลูกข่างดาวตก', lv: 3, dmg: 9, push: 8, up: 5.8, react: 'spin' }),
    comet_b0: light({ name: 'ขากลับ', dmg: 6, push: 3.4, stun: 24, react: 'gut' }),
    comet_b1: light({ name: 'ขากลับร้อน', lv: 2, dmg: 8, push: 5.5, up: 4.8, react: 'launch' }),
    comet_b2: heavy({ name: 'ดาวหางเต็มดวง', lv: 3, dmg: 13, push: 8.5, up: 6, react: 'blast' }),
    // ---------- มีมังกรอยู่บนแขน ----------
    comet_d: { light: 1, name: 'มังกรลากวิ่ง', from: 11, to: 20, next: 99, len: 47, dmg: 9, lv: 2, reach: 1.45, step: 11, push: 5, up: 4.8, react: 'launch' },
    comet_r: { skill: 1, name: 'ควงดาว', from: 18, to: 30, next: 99, len: 52, dmg: 10, lv: 2, shape: 'round', reach: 1.9, push: 7, up: 5, react: 'spin' },
    comet_j: { light: 1, name: 'ขี่ดาวตก', air: 1, lv: 2, from: 12, to: 60, next: 99, len: 90, dmg: 8, shape: 'round', reach: 1.45, push: 5.5, up: 4.8, react: 'launch', drop: 1, land: 24 },
    comet_o: { light: 1, name: 'เกาะหางลอย', air: 1, from: 99, to: 99, next: 199, len: 62, dmg: 0, land: 12, quiet: 1 },
    comet_g: { light: 1, name: 'พันแขนกัน', parry: { win: 14, to: 'comet_g2' }, len: 44 },
    comet_g2: light({ name: 'งับสวน', lv: 2, from: 6, to: 9, next: 99, len: 34, dmg: 8, reach: 1.6, side: .85, step: 6, push: 6, up: 4.8, react: 'spin' }),
    comet_k: { skill: 1, name: 'ขดเป็นโล่', parry: { win: 14, heavy: 1, to: 'comet_k2' }, len: 47, quiet: 1 },
    comet_k2: heavy({ name: 'ปั่นลูกข่าง', lv: 3, from: 9, to: 12, next: 99, len: 42, dmg: 10, reach: 1.8, side: .9, step: 6, push: 8, up: 5.6, react: 'spin' }),
    // ---------- มือเปล่า ----------
    comet_k1: light({ name: 'เตะเก้อ', from: 7, to: 9, next: 15, len: 30, dmg: 4, reach: 1.25, step: 2.8, push: 3, stun: 20, react: 'gut', chain: 'comet_k3', notrail: 1 }),
    comet_k3: light({ name: 'เข่าเก้อ', from: 9, to: 11, next: 99, len: 36, dmg: 5, reach: 1.3, step: 3, push: 5, up: 4.6, react: 'launch', notrail: 1 }),
    comet_z: light({ name: 'ไถลเก็บมังกร', from: 10, to: 17, next: 99, len: 42, dmg: 6, reach: 1.2, step: 10, push: 4, stun: 26, react: 'gut', notrail: 1 }),
    comet_q: light({ name: 'เตะจากฟ้า', air: 1, lv: 2, from: 12, to: 60, next: 99, len: 90, dmg: 6, shape: 'round', reach: 1.3, push: 5, up: 4.4, react: 'launch', drop: 1, land: 24, notrail: 1 }),
    comet_u: { skill: 1, aim: 1, name: 'ดาวหางกินหาง', lv: 3, from: 30, to: 30, next: 199, len: 70, dmg: 0, ult: 1, inv: [30, 40] },
    comet_u1: light({ name: 'ชนตัวมังกรใหญ่', lv: 2, dmg: 6, push: 4.6, stun: 28, react: 'gut' }),
    comet_u2: heavy({ name: 'งับหางเจอแล้ว', lv: 3, dmg: 17, push: 7.5, up: 6.8, react: 'blast' }),
  },
  // st = มังกรอยู่ไหน  x z a = ตำแหน่งกับทิศ  t = นับเวลาในช่วงนี้  n = ร้อนมาแล้วกี่ขั้น  w = ตื่นเต้นหลงเงา  v = โดนกระตุกลากกับพื้น  cx cz p = กลางวงกับมุมที่วิ่งอยู่  h = พักก่อนชนใครอีก
  // d = ก้านชี้ทางไหน (9 = ไม่ชี้)  hits = เลขคนที่ขานี้โดนไปแล้ว  g = ลอยไปแล้วในรอบกระโดดนี้  u = อัลติ: ใคร เหลือกี่ tick กลางวงอยู่ไหน มุมไหน
  // คำอธิบายให้คนเล่น กับฉากสาธิต (วิธีเขียนอยู่ใน docs/kits.md)
  guide: {
    rule: 'ปล่อยมังกรไปมันจะวนไล่หางจนร้อน เรียกกลับแล้วกดตีรับให้ทัน ไม่งั้นโดนมันลาก',
    tips: {
      comet_1: ['กดรัว มังกรบนแขนงับสามที ทีสุดท้ายเขาลอย', 'ใช้ตอนยืนใกล้กัน'],
      comet_t: ['ปล่อยมังกรพุ่งไป แล้วมันวนไล่หางตัวเองจนตัวร้อน', 'ใช้ตอนเขาอยู่ไกล กดทิศเลือกทางได้ แล้วค่อยเรียกกลับ'],
      comet_h: ['ค้างไว้ชมมังกร ปล่อยไปแล้วมันร้อนเร็วขึ้น', 'ชมครึ่งวินาทีพอ ชมนานไปมันหลงตัวเอง ไม่ยอมไป'],
      comet_d: ['มังกรลากเราวิ่งชนเขาจนลอย', 'ใช้ตอนเขาอยู่ห่าง'],
      comet_r: ['จับหางมังกรเหวี่ยงรอบตัว ทะลุกัน', 'ใช้ตอนวิ่งเข้าไปแล้วเขายืนกัน หรือโดนรุม'],
      comet_j: ['ขี่มังกรพุ่งลงมาใส่เขา', 'ใช้ตอนโดดอยู่ใกล้ๆ ตัวเขา'],
      comet_o: ['เกาะหางมังกรลอยไป กดทิศเพื่อเลี้ยว กดตีเพื่อทิ้งตัวลง', 'ใช้หนีหรือข้ามท่าของเขา'],
      comet_g: ['ตั้งท่ารอ เขาตีมา มังกรงับสวนจนหมุน', 'ใช้ตอนเขาเข้ามาตี รับท่าหนักไม่ได้'],
      comet_k: ['ตั้งท่ารอ รับได้แม้ท่าหนัก แล้วเขาหมุนเป็นลูกข่าง', 'ใช้ตอนเห็นเขาง้างสกิลใส่ใกล้ๆ'],
      comet_u: ['มังกรยักษ์วนล้อมเขา วงแคบลงเรื่อยๆ แล้วงับตรงกลาง', 'ใช้ตอนเขาล้มหรือมึนอยู่ เราอย่าเข้าไปในวง'],
      comet_k1: ['กดรัวเตะสองที ไม่มีมังกรช่วย', 'ใช้ไล่เขาระหว่างมังกรไม่อยู่ กัน + ตี ก็ไม่สวนแล้ว'],
      comet_z: ['สไลด์ไปข้างหน้า ชนเขาเบาๆ', 'ใช้ไปเก็บมังกรที่มึนอยู่บนพื้น'],
      comet_q: ['ทิ้งตัวเตะลงมาจากฟ้า', 'ใช้ตอนโดดอยู่ใกล้ๆ ตัวเขา'],
      comet_c: ['เรียกมังกรกลับมาหา คนในวงและคนขวางทางโดนหมด', 'รอมันวนสักรอบก่อน เรียกเร็วไปมันงอน ไม่ชนใคร'],
      comet_y: ['รับหางมังกรร้อนๆ แล้วเหวี่ยงฟาดเต็มแรง', 'ใช้ตอนมังกรร้อนบินเกือบถึงตัว ไม่กดจะโดนมันลากเจ็บ'],
    },
    more: [['เรียกมังกรร้อนกลับ แล้วกดตีตอนมันเกือบถึง', 'comet_y', { gap: 3, me: '10 skill, 54-85 back, 115 skill, 138 atk', foe: '80-120 back left', set(f, o) { o.x = 1; o.z = 1.8; } }]],
    forms: [{ name: 'ตอนมังกรไม่อยู่บนแขน', how: 'กดสกิลปล่อยไปแล้ว', gap: 3, lead: '0 skill', at: 75, show: { comet_k1: { gap: 1.1, raw: 1, me: '80-120 mash', set(f) { Object.assign(f.k, { st: DIZZY, x: f.x - 1.6, z: 1, t: 0 }); } }, comet_z: { gap: 3, raw: 1, me: '0-20 run fwd, 18 atk', set(f) { Object.assign(f.k, { st: DIZZY, x: f.x + 1.4, z: .4, t: 0 }); } }, comet_q: { gap: 1.7, raw: 1, set(f) { Object.assign(f.k, { st: DIZZY, x: f.x - 1.6, z: 1, t: 0 }); } }, comet_c: { raw: 1, gap: 3, me: '10 skill, 95 skill' } } }],
    show: { comet_t: { gap: 3, len: 150 }, comet_h: { gap: 3, me: '10-50 skill', len: 150 }, comet_r: { gap: 3, foe: '0-60 guard' }, comet_o: { gap: 2, me: '8 jump, 18 skill, 20-60 fwd, 62 atk' }, comet_u: { gap: 3, len: 190 } },
    also: { comet_s: 'comet_y', comet_x: 'comet_y' }, // ท่าที่เกมต่อให้เอง อธิบายไว้ในข้อความของท่าไหน
  },
  state: () => ({ st: ARM, x: 0, z: 0, a: 0, t: 0, n: 0, w: 0, v: 0, cx: 0, cz: 0, p: 0, h: 0, d: 9, g: 0, hits: [], u: { by: -1, t: 0, x: 0, z: 0, p: 0, h: 0 } }),
  slots: f => loose(f) ? BARE : null,
  pick(S, w, f, id) {
    const k = f.k; if (id === 'comet_o' && k.g) return 'comet_j';
    if (k.st === HOME && (k.w || k.n > 1) && (id === 'comet_k1' || id === 'comet_c')) return 'comet_y'; // ร้อนกำลังมา: ปุ่มไหนก็คือรับ
  },
  hold: () => true,
  act(S, w, f, q, m, u) {
    const k = f.k, id = f.move, t = f.t, M = S.Math, still = () => { u.drag(.76); u.move(); u.clampEdge(); }; k.d = u.mag > .3 ? M.atan2(u.ix, u.iz) : 9;
    if (id === 'comet_t') { // ปล่อยแล้วเอียงก้านเลี้ยวมันได้จนกว่ามันจะเห็นหางตัวเอง
      still(); if (t < m.from) { const o = S.nearest(w, f), a = k.d < 9 ? k.d : o ? S.dirTo(f, o) : f.face; f.face = S.wrap(f.face + M.max(-.1, M.min(.1, S.wrap(a - f.face)))); }
      if (t === m.from && k.st === ARM) { fly(S, w, f, k.n); f.vx = -M.sin(f.face) * 2; f.vz = -M.cos(f.face) * 2; }
      if (t > m.from && k.st !== OUT && t > m.from + 6) S.set(f, 'idle'); return true;
    }
    if (id === 'comet_h') { // ชมนานกำลังดี = ตัวพองร้อนมาหนึ่งขั้น   ชมมากไป = หลงตัวเอง ไม่ยอมไป
      still(); const o = S.nearest(w, f); if (o) f.face = S.wrap(f.face + M.max(-.1, M.min(.1, S.wrap((k.d < 9 ? k.d : S.dirTo(f, o)) - f.face)))); if (t === PRAISE) { k.n = 1; ev(S, w, 'proud', f, { px: f.x, pz: f.z }); }
      if (q.guard && t > 6) { k.n = 0; S.set(f, 'idle'); return true; } if (t > VAIN) { k.n = 0; S.start(w, f, 'comet_v', S.NONE); ev(S, w, 'vain', f, { px: f.x, pz: f.z }); return true; }
      if (t > 6 && !f.held) { const n = k.n; S.start(w, f, 'comet_t', S.NONE); f.t = 13; k.n = n; } return true;
    }
    if (id === 'comet_c') { still(); if (t === m.from) call(S, w, f); if (f.st === 'atk' && t >= m.len) S.set(f, 'idle'); return true; }
    if (id === 'comet_y') { f.vx += (u.ix * u.mag * 2 - f.vx) * .2; f.vz += (u.iz * u.mag * 2 - f.vz) * .2; u.move(); u.clampEdge(); if (k.st === HOME) f.face = S.wrap(f.face + S.wrap(M.atan2(k.x - f.x, k.z - f.z) - f.face) * .3); if (t >= m.len) S.set(f, 'idle'); return true; }
    if (id === 'comet_x') { const v = t < 24 ? 8.2 * (1 - t / 40) : 0; if (t < 24) { f.vx = M.sin(f.face) * v; f.vz = M.cos(f.face) * v; u.move(); } else still(); if (t >= m.len) S.set(f, 'idle'); return true; } // ไม่มีขอบกั้น ลากตกได้
    if (id === 'comet_r') { u.drag(t < 12 ? .75 : .9); if (t >= 14 && t <= m.to && u.mag > .2) { f.vx += u.ix * u.mag * .7; f.vz += u.iz * u.mag * .7; } u.move(); u.clampEdge(); if (t >= m.len + f.blocked) S.set(f, 'idle'); return true; }
    if (id === 'comet_o') { // เกาะหางลอย เอียงไปทางไหนก็ได้ กดตีเพื่อทิ้งตัว
      k.g = 1; f.vy = t < 8 ? 3.2 : M.max(f.vy - .3, -1.5); f.vx += u.ix * u.mag * .42; f.vz += u.iz * u.mag * .42; u.drag(.93); if (t > 10 && f.buf.atk > 0) { S.start(w, f, 'comet_j', q); return true; } f.vy += 0; if (t >= m.len - 1) { S.set(f, 'jump'); return true; } return;
    }
    if (id === 'comet_u') { still(); if (t === 1) { k.u.by = -1; if (k.st !== ARM) { go(k, ARM); } } if (t === m.from) COMET.cast(S, w, f); if (t >= m.len) S.set(f, 'idle'); return true; }
  },
  cast(S, w, f) { const u = f.k.u; u.t = BIG; u.p = S.Math.atan2(f.x - u.x, f.z - u.z); u.h = 12; go(f.k, OUT); f.k.x = u.x; f.k.z = u.z; S.emit(w, 'comet.wake', { id: f.id, x: u.x, z: u.z }); },
  // มีคนฟาดโดนมังกรตอนวนหรือนอน: กลิ้งไป เวียนหัวต่อ
  touch(S, w, f, h, m, arc) { const k = f.k; if (k.u.t > 0 || h === f || k.st !== RING && k.st !== DIZZY || k.st === DIZZY && k.t < 14 || !arc(k.x, k.z, .5)) return; const M = S.Math; ev(S, w, 'bonk', f, { to: h.id }); faint(S, w, f, k.x + M.sin(h.face) * 1.4, k.z + M.cos(h.face) * 1.4); },
  flying: f => [OUT, RING, HOME].includes(f.k.st) && !(f.k.u.t > 0) ? [{ x: f.k.x, z: f.k.z, back(S, w, f, by) { home(S, w, f, 2, true); f.k.hits.push(by.id); } }] : [],
  tick(S, w, f) {
    const k = f.k, M = S.Math, DT = 1 / S.HZ; if (f.y <= 0) k.g = 0; if (f.stop && k.st !== HOME) return;
    if (f.st === 'atk' && f.move === 'comet_u' && f.t < 24) { const u = k.u; if (u.by < 0) u.by = S.nearest(w, f)?.id ?? -1; const o = w.f.find(o => o.id === u.by && !o.out); if (o) { [u.x, u.z] = S.inside(w, o.x, o.z, 1.2); f.face = S.dirTo(f, o); } }
    if (k.u.t > 0) { big(S, w, f); return; } if (k.st === ARM) { if (f.st !== 'atk') k.n = 0; return; }
    if (k.st !== DIZZY && S.still(w, f, k.x, k.z)) return; k.t++; if (k.h > 0) k.h--; const near = (o, r) => S.hyp(o.x - k.x, o.z - k.z) < r && o.y < 1.1;
    if (k.st === OUT) {
      const o = S.prey(w, f), st = f.st === 'atk' && f.move === 'comet_t', a = st && k.d < 9 ? k.d : o ? M.atan2(o.x - k.x, o.z - k.z) : k.a, r = st && k.d < 9 ? .105 : .035; k.a = S.wrap(k.a + M.max(-r, M.min(r, S.wrap(a - k.a)))); k.x += M.sin(k.a) * 9.4 * DT; k.z += M.cos(k.a) * 9.4 * DT;
      for (const e of S.foes(w, f)) if (near(e, .85) && !S.safe(e)) { if (dazzle(S, w, f, e)) return; const r = S.touchHit(w, f, e, S.MOVES.comet_f, k.x, k.z, M.sin(k.a), M.cos(k.a)); if (r === 'reflect') { home(S, w, f, 2, true); return; } ring(S, w, f, e.x, e.z); return; }
      if (k.t >= FLY || S.hyp(k.x, k.z) > w.R - .5) ring(S, w, f, k.x + M.sin(k.a) * .5, k.z + M.cos(k.a) * .5); return;
    }
    if (k.st === RING) {
      const n = heat(k); k.p = S.wrap(k.p + M.PI * 2 / LAP); k.x = k.cx + M.sin(k.p) * WIDE; k.z = k.cz + M.cos(k.p) * WIDE; k.a = S.wrap(k.p + M.PI / 2); if (k.t % LAP === 0 && k.t < LAP * LAPS && n > heat({ ...k, t: k.t - 1 })) ev(S, w, 'hot', f, { n });
      if (k.t >= LAP * LAPS) { faint(S, w, f, k.x, k.z); return; }
      if (S.hyp(f.x - k.cx, f.z - k.cz) > LONG && FREE.includes(f.st)) { home(S, w, f, 2, true); ev(S, w, 'taut', f); return; } // เดินไกลเกินสาย: มันโดนกระชาก ตกใจบินกลับมา
      if (!k.h) for (const e of S.foes(w, f)) if (near(e, .62) && !S.safe(e)) { if (dazzle(S, w, f, e)) return; k.h = 48; const x = k.cx - e.x, z = k.cz - e.z, l = S.hyp(x, z) || 1; S.touchHit(w, f, e, S.MOVES.comet_f2, k.x, k.z, l > .2 ? x / l : M.sin(k.a), l > .2 ? z / l : M.cos(k.a)); break; }
      return;
    }
    if (k.st === HOME) {
      const hot = k.w || k.n > 1, a = M.atan2(f.x - k.x, f.z - k.z), v = k.v ? 5 : 8.4 + k.n * 1.5, d = S.hyp(f.x - k.x, f.z - k.z), up = f.y > .95; const r = .1 + k.t * .004; k.a = d < 1.4 && !up ? a : S.wrap(k.a + M.max(-r, M.min(r, S.wrap(a - k.a)))); k.x += M.sin(k.a) * v * DT; k.z += M.cos(k.a) * v * DT;
      for (const e of S.foes(w, f)) if (!k.hits.includes(e.id) && near(e, .82) && !S.safe(e)) { if (!k.w && !k.v && dazzle(S, w, f, e)) return; k.hits.push(e.id); if (S.touchHit(w, f, e, S.MOVES[BACK[M.min(2, k.n)]], k.x, k.z, M.sin(k.a), M.cos(k.a)) === 'reflect') { k.w = 1; k.n = 2; } }
      if (up || S.hyp(f.x - k.x, f.z - k.z) > .72) { if (k.t > 200) faint(S, w, f, k.x, k.z); return; }
      if (BUSY.includes(f.st)) { faint(S, w, f, k.x, k.z); return; } // เจ้าของเพิ่งโดนตี ไม่มีใครรับ
      const dir = k.a, tug = k.v; k.v = 0; go(k, ARM); k.n = 0;
      if (!hot) { k.w = 0; ev(S, w, 'home', f, { px: f.x, pz: f.z, tug }); return; }
      if (f.st === 'atk' && f.move === 'comet_y' && f.t <= HOLD) { k.w = 0; f.face = dir; S.start(w, f, 'comet_s', S.NONE); S.gain(f, 6); ev(S, w, 'catch', f, { px: f.x, pz: f.z }); return; }
      if (f.st === 'atk' && f.move === 'comet_u') return;
      k.w = 0; if (!w.practice) f.hp = M.max(1, f.hp - 3); S.start(w, f, 'comet_x', S.NONE); f.face = dir; ev(S, w, 'drag', f, { px: f.x, pz: f.z }); return; // รับไม่ทัน
    }
    if (k.st === DIZZY) { if (k.t > 20 && FREE.includes(f.st) && near(f, 1.15)) { go(k, ARM); k.n = 0; ev(S, w, 'pick', f); } else if (k.t > NAP) { home(S, w, f, 0); k.v = 1; ev(S, w, 'tug', f, { self: 1 }); } }
  },
  hit(S, w, f, o, m) { if (m.id === 'comet_s' && f.item === 'comet') S.emit(w, 'comet.star', { id: f.id, x: o.x, z: o.z }); },
  drill(f) { if (f.k && f.k.st !== ARM && f.k.t > 200) f.k.st = ARM; },
  bot: {
    near: 1.8, rush: .3,
    think(c) {
      const { w, me, q, b, L, s, d, r, nx, nz, R, go, open } = c, k = me.k, down = ['down', 'air', 'rise'].includes(s.st);
      if (d < 1.9 && s.st === 'atk' && b.guardKey !== s.seq) { b.guardKey = s.seq; const x = k.st === ARM ? R() : 1; if (x < .09) { q.guard = q.atk = true; return true; } if (x < .13) { q.guard = q.skill = true; return true; } }
      if (me.ult >= 100 && d < 6 && !down && s.st !== 'jump' && k.st !== HOME && R() < L.rate) { q.ult = true; return true; }
      if (k.st === ARM) {
        if (d > 2 && d < 4.4 && !down && r < w.R - 1.2 && R() < L.rate * (s.st === 'run' ? 1.6 : 1.1)) { b.praise = d > 3 && s.st !== 'run' && R() < .5 ? PRAISE + 2 + R() * 8 : 0; q.skill = true; return true; }
        if (down && s.st !== 'rise' && d > 1.4 && d < 3.6 && R() < L.rate * .8) { b.praise = PRAISE + 2 + R() * 6; q.skill = true; return true; } // เขาล้มอยู่ ชมมังกรรอ
        return false;
      }
      if (k.st === RING) {
        const n = heat(k), ox = s.x - k.cx, oz = s.z - k.cz, inn = Math.hypot(ox, oz) < WIDE + .1, mine = Math.hypot(me.x - k.cx, me.z - k.cz) < WIDE + .5; if (b.ring !== k.cx) { b.ring = k.cx; b.want = R() < .4 ? 2 : R() < .5 ? 1 : 0; }
        if (mine) { const x = me.x - k.cx, z = me.z - k.cz, l = Math.hypot(x, z) || 1; go(x / l - me.x / (r || 1) * .4, z / l - me.z / (r || 1) * .4); return true; } // ออกจากวงตัวเองก่อน
        const lx = me.x - k.cx, lz = me.z - k.cz, ll = Math.hypot(lx, lz) || 1, along = (ox * lx + oz * lz) / ll, off = Math.abs(ox * lz - oz * lx) / ll, lane = along > -.3 && along < ll && off < .8; // เขาอยู่บนแนวขากลับไหม
        const poke = !inn && Math.hypot(ox, oz) < WIDE + 1.3 && s.st !== 'atk' && k.t > 26;
        if ((inn && k.t > (b.want ? 22 : 13) || poke && lane || lane && n >= b.want && k.t > 13 || n === 2 && k.t % LAP > 12) && s.st !== 'jump' && R() < L.rate * (inn ? 3 : 2.2)) { q.skill = true; const e = Math.hypot(s.x, s.z) || 1; if (Math.hypot(s.x, s.z) > 3) { q.x = s.x / e; q.z = s.z / e; } return true; }
        if (d < 2.7 && d > 1.5 && s.st !== 'atk' && R() < L.rate * .25) { q.jump = true; return true; }
        if (d < 1.9) return false; // เขามาถึงตัว ใช้เท้าสู้
        if (ll > LONG - .9) { if (n > 0 && s.st !== 'jump') { q.skill = true; return true; } go(-lx / ll, -lz / ll); return true; } // ใกล้สุดสายแล้ว อย่าให้มันโดนกระชาก
        const back = d < 3.2 ? 1 : 0, sx = -ox, sz = -oz; go(-nx * back * .6 + (off > .6 ? (sx * .3) : nz * b.strafe * .3), -nz * back * .6 + (off > .6 ? sz * .3 : -nx * b.strafe * .3)); if (r > w.R - 2) go(-me.x / r, -me.z / r); return true;
      }
      if (k.st === HOME && (k.w || k.n > 1)) { const x = Math.hypot(k.x - me.x, k.z - me.z), v = 8.4 + k.n * 1.5; if (b.fly !== k.hits.length + k.st * 9 + w.tick - k.t) { b.fly = k.hits.length + k.st * 9 + w.tick - k.t; b.early = (R() - .5) * (1.15 - L.block) * 20; } if (x / v * 60 < HOLD - 5 + b.early) { q.skill = true; return true; } go(0, 0); return true; }
      if (k.st === DIZZY && k.t > 12 && d > 1.4) { const x = k.x - me.x, z = k.z - me.z, l = Math.hypot(x, z) || 1; if (l < 4 && (d > 2.2 || (x * nx + z * nz) < 0)) { go(x / l, z / l, l > 1.6); return true; } if (R() < L.rate * .6) { q.skill = true; return true; } }
      if (d < 2.6 && d > 1.3 && k.st === ARM && R() < L.rate * .2) { q.jump = true; return true; } void open;
      return false;
    },
    atk({ w, me, q, b, s, d }) {
      const k = me.k; if (me.move === 'comet_t' && me.t < 13) q.skillHeld = b.praise > 0; if (me.move === 'comet_h') q.skillHeld = me.t < b.praise && !(d < 2 && s.st === 'atk');
      if (me.move === 'comet_t' && k.st === OUT) { const x = s.x - k.x, z = s.z - k.z, l = Math.hypot(x, z) || 1; q.x = x / l; q.z = z / l; } void w;
      if (me.move === 'comet_c') { const e = Math.hypot(s.x, s.z) || 1; if (e > 3) { q.x = s.x / e; q.z = s.z / e; } }
    },
    fear(c) {
      const { w, me, o, q, b, L, s, d, r, nx, nz, R, go } = c, k = o.k; if (k.u.t > 0) { // มังกรใหญ่: วิ่งออกก่อนวงแคบ
        const x = me.x - k.u.x, z = me.z - k.u.z, l = Math.hypot(x, z) || 1; if (b.big !== o.seq) { b.big = o.seq; b.brave = R() < L.block + .25; } if (b.brave && l < span(k.u.t) + .9) { const e = r > w.R - 1.6 ? 1 : 0; go(x / l - me.x / (r || 1) * e + nz * .3, z / l - me.z / (r || 1) * e - nx * .3, true); return true; } return false;
      }
      if (k.st === ARM || k.t < L.see * .5) return false; const x = k.x - me.x, z = k.z - me.z, l = Math.hypot(x, z) || 1;
      if ((k.st === OUT || k.st === HOME && !k.w && !k.v) && !k.hits.includes(me.id)) { // กันตอนมันเกือบถึงตัว
        const to = (Math.sin(k.a) * -x + Math.cos(k.a) * -z) / l, v = k.st === OUT ? 9.4 : 8.4 + k.n * 1.5; const key = w.tick - k.t; if (b.dz !== key) { b.dz = key; b.glint = R() < L.block * .6; b.off = (R() - .5) * 12; }
        if (to > .8 && l < 4 && b.glint) { if ((l - .8) / v * 60 < 6 + b.off) { q.guard = true; b.held = 10; } return true; }
        if (to > .8 && l < 2.6 && k.n > 1 && !b.glint && R() < L.block) { go(z / l, -x / l, true); return true; }
        return false;
      }
      if (k.st === RING) {
        const inn = Math.hypot(me.x - k.cx, me.z - k.cz) < WIDE + .35; if (b.rg !== k.cx) { b.rg = k.cx; b.kick = R() < L.block * .5; b.leave = R() < L.block + .3; }
        if (b.kick && l < 1.7 && me.st !== 'run') { go(x / l * .6, z / l * .6); if (l < 1.4) q.atk = true; return true; }
        if (inn && b.leave) { const e = Math.hypot(me.x - k.cx, me.z - k.cz) || 1, a = (me.x - k.cx) / e, h = (me.z - k.cz) / e, t = nx * a + nz * h > -.3 ? 1 : 0; go(a + nx * t * .7, h + nz * t * .7, true); return true; }
        if (d > 1.8 && R() < .8) { const cx = k.cx - me.x, cz = k.cz - me.z, cl = Math.hypot(cx, cz) || 1, way = (cx * nx + cz * nz) / cl > .7 && cl < d ? .9 : 0; go(nx + nz * b.strafe * way, nz - nx * b.strafe * way, true); if (me.st === 'run' && d < 3.2 && R() < .14) q.atk = true; return true; } // เขามือเปล่า อ้อมวงไปหา
      }
      if (k.st === DIZZY && d > 1.6 && s.st !== 'atk') { go(nx, nz, d > 2.4); return true; }
      if (s.st === 'atk' && s.move === 'comet_x' && d < 4) { go(nx, nz, d > 2); if (d < 1.9) q.atk = true; return true; }
      return false;
    },
  },
};
// ลากเจ้าของไปชนใคร คนนั้นล้มด้วย
const bump = (S, w, f) => { const k = f.k; if (f.st !== 'atk' || f.move !== 'comet_x' || f.t > 22) return; for (const e of S.foes(w, f)) if (!f.hits.includes(e.id) && S.hyp(e.x - f.x, e.z - f.z) < 1 && e.y < .8 && !S.safe(e)) { f.hits.push(e.id); S.touchHit(w, f, e, S.MOVES.comet_x1, f.x, f.z, S.Math.sin(f.face), S.Math.cos(f.face)); S.emit(w, 'comet.crash', { id: f.id, to: e.id, x: e.x, z: e.z }); } void k; };
// อัลติ: มังกรใหญ่วิ่งเป็นวงแคบลงเรื่อยๆ แล้วงับหางตัวเองตรงกลาง
export const span = t => .7 + 2.1 * t / BIG;
function big(S, w, f) {
  const k = f.k, u = k.u, M = S.Math; u.t--; if (u.h > 0) u.h--; const r = span(u.t), o = w.f.find(o => o.id === u.by && !o.out); if (o && u.t > 24) { const x = o.x - u.x, z = o.z - u.z, l = S.hyp(x, z) || 1, v = M.min(l, .02); u.x += x / l * v; u.z += z / l * v; }
  u.p = S.wrap(u.p + .115); k.x = u.x + M.sin(u.p) * r; k.z = u.z + M.cos(u.p) * r; k.a = S.wrap(u.p + M.PI / 2);
  if (!u.h && u.t > 6) for (const e of S.foes(w, f)) { const x = e.x - u.x, z = e.z - u.z, d = S.hyp(x, z) || .01, lag = S.wrap(u.p - M.atan2(x, z)); if (M.abs(d - r) < .5 && lag > -.25 && lag < 1.9 && e.y < 1 && !S.safe(e)) { u.h = 34; const s = d > r ? 1 : -1; S.touchHit(w, f, e, S.MOVES.comet_u1, k.x, k.z, x / d * s, z / d * s); break; } }
  if (u.t > 0) return;
  S.emit(w, 'comet.bite', { id: f.id, x: u.x, z: u.z }); for (const e of S.foes(w, f)) { const x = e.x - u.x, z = e.z - u.z, d = S.hyp(x, z) || .01; if (d < BITE && e.y < 2 && !S.safe(e)) S.touchHit(w, f, e, S.MOVES.comet_u2, u.x, u.z, x / d, z / d); }
  if (S.hyp(f.x - u.x, f.z - u.z) < BITE && FREE.includes(f.st)) { S.set(f, 'hurt'); f.stun = 34; f.react = 'spin'; f.vx = f.vz = 0; S.emit(w, 'comet.spin', { id: f.id, to: f.id, x: f.x, z: f.z, own: 1 }); }
  k.x = u.x; k.z = u.z; faint(S, w, f, u.x, u.z);
}
const base = COMET.tick; COMET.tick = (S, w, f) => { base(S, w, f); bump(S, w, f); };
export default COMET;
