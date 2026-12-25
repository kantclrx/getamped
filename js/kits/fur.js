// ผ้าคลุมขนจันทร์   จันทร์ที่ไหล่มีสามรูป เสี้ยว ครึ่ง เต็ม ทุกคนเห็น: รูปจันทร์คือรูปท่าสกิล และจันทร์ยิ่งเต็มร่างสัตว์ยิ่งอยู่นาน
// ตีครบชุดจันทร์อ้วนขึ้น กันได้จันทร์ผอมลง   ไม้ตาย = ลุ้นใต้แสงจันทร์ แล้วเป็นหมาป่าหรือพุดเดิ้ลแล้วแต่ดวง (ครึ่งต่อครึ่งเสมอ ไม่เกี่ยวกับจันทร์)
// - หมาป่า: ใหญ่ หนัก หันช้า กัดแรง กระโจนทะลุกัน ตีเบาทีเดียวไม่ชะงัก   ยกการ์ดไม่ได้
// - พุดเดิ้ล: เล็ก เร็ว หันทันใจ ขนฟูซับแรง งับแล้วเด้งหนี ลอดขาแล้วคาบขีดสกิลเขามาเป็นของเรา   ปุ่มกัน = นั่งสวย ใครตีจังหวะนั้นตีวืด
// ดวงออกตั้งแต่กดไม้ตาย มาจากเลขประจำตา ทุกเครื่องจึงได้ร่างเดียวกันและย้อนเวลาได้   ตัวเดิมติดกันได้ไม่เกินสองครั้ง นับข้ามยกด้วย   บอตไม่อ่าน k.n
export const WOLF = 1, POODLE = 2, STAY = [300, 360, 420], TOUGH = 17, FRAIL = 4, SHRUG = 50, LOOT = 2, FLUFF = .6, THIN = 60; // อยู่ได้กี่ tick ตามรูปจันทร์ / หมาป่าทนได้กี่แต้ม / พุดเดิ้ลโดนได้กี่ที / สะบัดแล้วรอกี่ tick / คาบขีดได้กี่ทีต่อการแปลงหนึ่งครั้ง / ขนฟูซับแรงได้กี่ส่วน / กันแล้วจันทร์ผอมได้ถี่แค่ไหน
// เกินสี่คน: ชุลมุนแล้วหลอดไม้ตายเต็มไว แปลงร่างได้ทุกยกและหนีรอดง่าย ร่างจึงอยู่สั้นลงและบางลง (วัดแปดคน ชนะยก 19% เหลือ 13% ส่วนแบ่งเท่ากันคือ 12.5%)
export const packed = w => w.f.length > 4, LESS = { stay: .65, fluff: .3, tough: .75 };
export const RISE = 15, SHOW = 52; // จันทร์ขึ้น (โดนขัดได้) ถึง tick ไหน / เฉลยตอน tick ไหน
export const HANG = 34; // ยืนบนจันทร์ได้นานสุดถึง tick ไหนแล้วพุ่งลง
const light = o => ({ light: 1, ...o }), heavy = o => ({ skill: 1, ...o });
export const LEAP = [22, 40], DIVE = [8, 22], HOP = 8; // กระโจนตอนไหนถึงไหน / ลอดขาตอนไหนถึงไหน / งับแล้วเด้งถอยกี่ tick
const WS = { atk: 'fur_w1', skill: 'fur_w2', hold: 'fur_w2', dash: 'fur_wd', rskill: 'fur_w2', jatk: 'fur_wj', jskill: 'fur_wj', gatk: 'fur_w1', gskill: 'fur_w2', ult: 'fur_u' }, PS = { atk: 'fur_p1', skill: 'fur_p2', hold: 'fur_p2', dash: 'fur_p1', rskill: 'fur_p2', jatk: 'fur_pj', jskill: 'fur_pj', gatk: 'fur_ps', gskill: 'fur_ps', ult: 'fur_u' };
const FORM = [null, { r: .60, run: 6.5, walk: .85, grip: .42, turn: .12, guard: '' }, { r: .28, run: 8.5, walk: 1.2, grip: 1.7, turn: .6, guard: 'fur_ps' }], SAT = { ...FORM[2], guard: '' };
const ev = (S, w, type, f, more) => S.emit(w, 'fur.' + type, { id: f.id, x: f.x, z: f.z, ...more });
const OFF = ['fall', 'ledge', 'climb', 'spawn', 'win'], FREE = ['idle', 'walk', 'run', 'guard', 'lower'];
function off(S, w, f, why) { const k = f.k, was = k.b; if (!was) return; k.b = k.t = k.d = k.sh = k.gd = 0; ev(S, w, 'off', f, { was, y: f.y, why }); }
const fat = (S, w, f, n) => { const k = f.k, was = k.m; k.m = n; if (n !== was) ev(S, w, 'moon', f, { m: n, was }); };
const BASE = { atk: 'fur_1', skill: 'fur_s', hold: 'fur_h', dash: 'fur_d', rskill: 'fur_r', jatk: 'fur_ja', jskill: 'fur_j', gatk: 'fur_g', gskill: 'fur_q', ult: 'fur_u' }, MOONS = [{ ...BASE, skill: 'fur_c' }, null, { ...BASE, skill: 'fur_f' }];
// ออกตัวไหน: ครึ่งต่อครึ่ง เว้นแต่เพิ่งได้ตัวเดิมมาสองครั้งติด
const { imul } = Math; // คูณเลขเต็ม 32 บิต ได้เท่ากันทุกเครื่อง
export function draw(S, w, f) {
  const k = f.k; if (k.r >= 2) return 3 - k.last; let h = w.salt || k.z || w.seed; // คลุกให้ทั่ว เลขตาติดๆ กันจะได้ไม่ออกตัวเดิมหมด
  for (const v of [w.round, f.id + 1, k.c + 1]) { h = imul(h ^ v * 40503, 73244475); h = imul(h ^ h >>> 16, 73244475); h ^= h >>> 15; } return h >>> 7 & 1 ? WOLF : POODLE;
}

const FUR = {
  id: 'fur',
  item: { name: 'ผ้าคลุมขนจันทร์', style: 'สายแปลงร่าง', range: 'ใกล้', quirk: 'ตีครบชุดจันทร์อ้วน รูปจันทร์คือรูปท่าสกิล ไม้ตายลุ้นเป็นหมาป่าดุ หรือพุดเดิ้ลจอมขโมยขีด',
    slots: BASE },
  weak: [
    { text: 'ตีไกลสุดแค่สองก้าวครึ่ง ยืนห่างไว้ แล้วใช้ของไกล', on: ['fur_c', 'fur_s', 'fur_f'], cue: 'ถอยออก!' },
    { text: 'หมาป่าหันช้า เฉหลบตอนมันหมอบ แล้วตีจากข้างหลัง', on: ['fur_w2'], cue: 'เฉออก!' },
    { text: 'ยกการ์ดรับพุดเดิ้ล งับโดนการ์ดแล้วมันมึนเอง โดนไม่กี่ทีก็คืนร่าง', on: ['fur_p1'], cue: 'ยกการ์ด!' },
  ],
  mana: { cost: { fur_u: 0, fur_e: 0, fur_w1: 0, fur_wd: 0, fur_w2: 0, fur_wj: 0, fur_p1: 0, fur_p2: 0, fur_pj: 0, fur_ps: 0 } }, // ร่างสัตว์จ่ายด้วยเวลาแล้ว
  moves: {
    fur_1: light({ name: 'สะบัดผ้าคลุม', from: 6, to: 8, next: 13, len: 28, dmg: 4, reach: 1.4, side: .8, step: 3, push: 1.8, stun: 24, react: 'headL', chain: 'fur_2' }),
    fur_2: light({ name: 'สะบัดกลับ', sub: 1, from: 7, to: 9, next: 15, len: 31, dmg: 4, reach: 1.45, side: .9, step: 3, push: 1.8, stun: 27, react: 'headR', chain: 'fur_3' }),
    fur_3: light({ name: 'จันทร์โขก', sub: 1, from: 11, to: 14, next: 99, len: 42, dmg: 6, lv: 2, reach: 1.55, side: .9, step: 3.4, push: 7, up: 4.4, react: 'launch' }),
    // สกิลสามรูปตามจันทร์   กดค้าง = หอน
    fur_c: heavy({ name: 'จันทร์เสี้ยวแทงยาว', from: 18, to: 21, next: 99, len: 50, dmg: 11, lv: 2, reach: 2.65, side: .5, step: 3, push: 6, stun: 32, react: 'gut', hold: 'fur_h', notrail: 1 }),
    fur_s: heavy({ name: 'จันทร์ครึ่งกวาด', from: 20, to: 24, next: 99, len: 57, dmg: 10, lv: 2, shape: 'cone', ang: .95, reach: 2.0, step: 2, push: 7, up: 4.6, react: 'launch', hold: 'fur_h', notrail: 1 }),
    fur_f: heavy({ name: 'จันทร์เต็มทุบรอบตัว', from: 24, to: 28, next: 99, len: 58, dmg: 16, lv: 3, shape: 'round', reach: 1.75, push: 10, up: 5.4, react: 'blast', hold: 'fur_h', notrail: 1 }),
    fur_h: light({ name: 'หอนเรียกจันทร์', sub: 1, from: 22, to: 25, next: 99, len: 48, dmg: 3, shape: 'round', reach: 1.9, push: 6.5, stun: 22, react: 'gut', quiet: 1, notrail: 1 }),
    fur_d: light({ name: 'ม้วนผ้ากวาดขา', from: 8, to: 15, next: 99, len: 46, dmg: 7, lv: 2, shape: 'round', reach: 1.25, step: 9.5, push: 6, up: 5, react: 'launch', notrail: 1 }),
    fur_r: heavy({ name: 'สี่ขามุดหลัง', aim: 1, from: 9, to: 22, next: 99, len: 44, dmg: 8, reach: .8, side: .8, push: 1, stun: 34, react: 'spin', inv: [8, 20], quiet: 1, notrail: 1 }),
    fur_ja: light({ name: 'ตีลังกาตบผ้า', air: 1, from: 6, to: 22, next: 99, len: 60, dmg: 7, lv: 2, shape: 'round', reach: 1.1, push: 5, up: 3.4, react: 'launch', land: 16 }),
    fur_j: heavy({ name: 'เหยียบจันทร์', air: 1, from: HANG, to: 90, next: 99, len: 110, dmg: 12, lv: 2, reach: .95, side: .8, push: 8, up: 4.6, react: 'launch', land: 16, quiet: 1, notrail: 1 }),
    fur_g: light({ name: 'ผ้ากลืนหมัด', parry: { win: 15, to: 'fur_g2' }, len: 38 }),
    fur_g2: light({ name: 'กระแทกไหล่คืน', sub: 1, lv: 2, from: 6, to: 9, next: 99, len: 30, dmg: 10, reach: 1.35, step: 8, push: 9, up: 4.2, react: 'launch' }),
    fur_q: heavy({ name: 'ฮู้ดงับแขน', parry: { win: 14, heavy: 1, to: 'fur_q2' }, len: 52 }),
    fur_q2: heavy({ name: 'เหวี่ยงข้ามหลัง', sub: 1, lv: 3, from: 12, to: 12, next: 99, len: 40, dmg: 14, push: 11, up: 6, react: 'blast', quiet: 1, notrail: 1 }),
    fur_u: heavy({ name: 'คืนนี้เป็นตัวอะไร', aim: 1, lv: 3, from: SHOW, to: SHOW, next: 99, len: SHOW + 14, dmg: 0, ult: 1, inv: [RISE, SHOW + 14], quiet: 1, notrail: 1 }),
    fur_e: heavy({ name: 'คืนร่าง', sub: 1, from: 1, to: 1, next: 99, len: 22, dmg: 0, quiet: 1, notrail: 1 }),
    // หมาป่า
    fur_w1: light({ name: 'งับใหญ่', from: 14, to: 18, next: 30, len: 42, dmg: 7, lv: 2, shape: 'cone', ang: .95, reach: 1.65, step: 4.5, push: 6, stun: 30, react: 'spin', quiet: 1, notrail: 1 }),
    fur_wd: light({ name: 'วิ่งงับ', from: 11, to: 16, next: 99, len: 42, dmg: 9, lv: 2, shape: 'cone', ang: .8, reach: 1.65, step: 9, push: 8, up: 4.4, react: 'launch', quiet: 1, notrail: 1 }),
    fur_w2: heavy({ name: 'กระโจนตะครุบ', aim: 1, from: LEAP[0], to: LEAP[1], next: 99, len: 74, dmg: 14, lv: 3, reach: 1.05, side: .85, push: 9, up: 5.6, react: 'blast', quiet: 1, notrail: 1 }),
    fur_wj: light({ name: 'ทิ้งตัวกระแทก', air: 1, drop: 1, lv: 2, from: 9, to: 60, next: 99, len: 90, dmg: 8, shape: 'round', reach: 1.7, push: 6, up: 4.8, react: 'launch', land: 18, quiet: 1, notrail: 1 }),
    // พุดเดิ้ล
    fur_p1: light({ name: 'งับข้อเท้า', from: 5, to: 8, next: 99, len: 24, dmg: 8, reach: .85, side: .6, step: 8, push: 1, stun: 17, react: 'gut', quiet: 1, notrail: 1 }),
    fur_p2: light({ name: 'ลอดขา', aim: 1, from: DIVE[0], to: DIVE[1], next: 99, len: 34, dmg: 6, reach: .35, side: .6, push: 0, stun: 24, react: 'spin', inv: [DIVE[0], DIVE[1]], quiet: 1, notrail: 1 }),
    fur_pj: light({ name: 'เด้งหัว', air: 1, from: 3, to: 90, next: 99, len: 120, dmg: 3, push: 1.5, stun: 24, react: 'gut', land: 5, quiet: 1, notrail: 1 }),
    fur_ps: light({ name: 'นั่งสวย', parry: { win: 16, to: 'fur_pt' }, len: 32, quiet: 1 }),
    fur_pt: light({ name: 'แผล็บไปข้างหลัง', sub: 1, from: 1, to: 1, next: 99, len: 22, dmg: 0, inv: [0, 12], quiet: 1, notrail: 1 }),
  },
  guide: {
    also: { fur_e: 'fur_u' },
    rule: 'ตีครบชุดจันทร์อ้วนขึ้น กันได้จันทร์ผอมลง รูปจันทร์คือรูปท่าสกิล เต็มเมื่อไรแปลงร่างได้นานขึ้น',
    tips: {
      fur_1: ['กดรัวสะบัดผ้าสามที ทีสุดท้ายจันทร์โขก จันทร์อ้วนขึ้น', 'ใช้ตอนยืนใกล้กัน อยากให้จันทร์เต็มก็ใช้ท่านี้'],
      fur_s: ['จันทร์ครึ่งดวง กวาดกว้างข้างหน้า ทะลุกัน', 'ใช้ตอนเขายืนกัน หรือเดินเฉไปเฉมา'],
      fur_c: ['จันทร์เสี้ยว แทงยาวแต่แคบ ทะลุกัน', 'ใช้ตอนเขายืนห่างราวสองก้าวครึ่ง เล็งให้ตรง'],
      fur_f: ['จันทร์เต็มดวง ทุบรอบตัวแรงมาก ทะลุกัน แต่สั้น', 'ใช้ตอนเขาอยู่ติดตัว ง้างนานกว่ารูปอื่น'],
      fur_h: ['หอน จันทร์เปลี่ยนไปรูปถัดไป คนใกล้ๆ ถูกดันออก', 'ใช้ตอนเขาอยู่ไกล หอนเสร็จแล้วเราช้า'],
      fur_d: ['วิ่งแล้วม้วนตัวกวาดขา เขาลอย', 'ใช้ตอนวิ่งเข้าหา'],
      fur_r: ['ลงสี่ขามุดผ่านตัวเขาไปโผล่ข้างหลัง ตีเราไม่โดน', 'ใช้ตอนเขากำลังง้าง หรือยืนกันอยู่ ทะลุกัน'],
      fur_ja: ['ตีลังกาเอาผ้าตบ โดนรอบตัว', 'ใช้ตอนโดดเข้าหาเขา'],
      fur_j: ['ยืนบนจันทร์กลางอากาศ แล้วพุ่งลงไปทางที่ชี้ ทะลุกัน', 'กดค้างเพื่อยืนรอนานขึ้น เขาเดาจังหวะยาก'],
      fur_g: ['ผ้ากลืนหมัดเขา แล้วเรากระแทกไหล่คืน', 'ใช้ตอนเขาตีเบา รับท่าหนักไม่ได้'],
      fur_q: ['ฮู้ดงับแขนเขา แล้วเหวี่ยงข้ามไปข้างหลังเรา รับท่าหนักได้', 'หลังชนขอบแล้วกดทัน เขาตกแทนเรา'],
      fur_u: ['จันทร์ขึ้นแล้วลุ้น ได้หมาป่าหรือพุดเดิ้ลเท่าๆ กัน', 'กดตอนเขาอยู่ห่าง ช่วงแรกโดนตีแล้วไม้ตายหาย'],
      fur_w1: ['หมาป่างับแรงๆ ทีเดียว', 'ใช้ตอนเขาอยู่ตรงหน้า หมาป่าหันช้า'], fur_wd: ['วิ่งแล้วงับจนกระเด็น', 'ใช้ตอนวิ่งไล่ทัน'], fur_w2: ['หมอบแล้วกระโจนตะครุบ ทะลุกัน', 'ใช้ตอนเขาอยู่ห่างราวสี่ก้าว พลาดแล้วไถลยาว'], fur_wj: ['โดดแล้วทิ้งตัวกระแทกพื้น', 'ใช้ตอนเขายืนอยู่ใต้ตัว'],
      fur_p1: ['งับข้อเท้าแล้วเด้งถอยเอง', 'ใช้แหย่ได้เรื่อยๆ แต่ถ้าเขากันได้ เราจะมึน'], fur_p2: ['ลอดขาแล้วคาบขีดสกิลเขามาเป็นของเรา ตีเราไม่โดน', 'ร่างละสามที ตีมันตอนยังคาบอยู่ ได้ขีดคืน'], fur_pj: ['เหยียบหัวเขาแล้วเด้งขึ้นไปใหม่', 'ใช้ตอนโดดอยู่เหนือหัวเขา'], fur_ps: ['นั่งสวยรอ เขาตีมาเราหลบไปข้างหลัง', 'ใช้ตอนเขาเข้ามาตี รับท่าหนักไม่ได้'],
    },
    forms: [
      { name: 'ตอนจันทร์เสี้ยว', how: 'กันได้หนึ่งที จันทร์ผอมลงหนึ่งขั้น', gap: 2.6, set(f) { f.k.m = 0; } }, { name: 'ตอนจันทร์เต็ม', how: 'ตีครบชุดสามที จันทร์อ้วนขึ้นหนึ่งขั้น', gap: 1.5, set(f) { f.k.m = 2; } },
      { name: 'ตอนเป็นหมาป่า', how: 'กดไม้ตายแล้วดวงออกหมาป่า ดุ แรง ตรงๆ', gap: 2.4, set(f) { Object.assign(f.k, { b: WOLF, t: STAY[1], d: 0 }); } }, { name: 'ตอนเป็นพุดเดิ้ล', how: 'กดไม้ตายแล้วดวงออกพุดเดิ้ล ขโมยขีดสกิล กวนจนเขาตีไม่โดน', gap: 2, set(f) { Object.assign(f.k, { b: POODLE, t: STAY[1], d: 0, lo: 0 }); } }],
    show: { fur_u: { gap: 3, len: 150 }, fur_c: { gap: 2.6 }, fur_h: { gap: 1.7 } },
  },
  // b = ร่างตอนนี้ (0 คน)  t = เหลือกี่ tick  n = ดวงที่ออกแล้วแต่ยังไม่เฉลย  m = รูปจันทร์ 0-2  th = รอผอมได้อีก  d = เจ็บไปเท่าไร  sh = รอสะบัดได้อีก  gd = กดนั่งค้างไว้  tx tz = จุดที่จะไปโผล่
  // z = เลขดวงของยกนี้  lo = คาบไปแล้วกี่ที  mo = ยังคาบอยู่ในปากอีกกี่ tick (ภาพ)  last r c = ครั้งล่าสุดได้ตัวไหน ติดกันกี่ครั้ง แปลงไปกี่ครั้ง (สามช่องนี้อยู่ข้ามยก)
  state: (v = 0) => ({ b: 0, t: 0, n: 0, m: 1, th: 0, d: 0, sh: 0, gd: 0, tx: 0, tz: 0, lo: 0, mo: 0, z: 0, last: v ? v % 2 + 1 : 0, r: v ? (v >> 1) % 2 + 1 : 0, c: v >> 2 }),
  keep: k => k.c > 0 ? k.c * 4 + (S_min(k.r, 2) - 1) * 2 + k.last - 1 : 0,
  over: k => ({ ...FUR.state(FUR.keep(k)), b: k.b, t: k.t, m: k.m, z: k.z }), // จบยกแล้วคนชนะยังเป็นสัตว์อยู่
  slots: f => f.k?.b === WOLF ? WS : f.k?.b === POODLE ? PS : MOONS[f.k?.m ?? 1],
  body: f => f.k?.gd && f.k.b === POODLE ? SAT : FORM[f.k?.b || 0],
  shrug(S, w, f, o, m) { const k = o.k; if (k.b !== WOLF || k.sh || m.kind !== 'light' || o.st === 'air' || o.y > .1 || k.d + m.dmg >= TOUGH) return false; k.sh = SHRUG; return true; },
  hurt(S, w, o, f, m, { ko, dmg }) { const k = o.k; if (!k.b) return; if (k.mo > 0 && !ko) { const v = S.pips(w, o) > 0 ? -S.pip(w, o, -1) : 0; k.mo = 0; if (v > 0) { S.pip(w, f, v); ev(S, w, 'drop', o, { to: f.id }); } } /* โดนตีตอนยังคาบอยู่ คายคืนคนตี */ if (k.b === POODLE && !ko && o.hp > 0) o.hp = S.Math.min(S.HP, o.hp + dmg * (packed(w) ? LESS.fluff : FLUFF) * S.bite(w)); /* ขนฟูซับแรง */ k.d += k.b === WOLF ? dmg : m.kind === 'light' && (m.lv || 1) < 3 ? 1 : 2; if (ko || k.d >= (k.b === WOLF ? TOUGH : FRAIL) * (packed(w) ? LESS.tough : 1)) off(S, w, o, 'hurt'); },
  cast(S, w, f) { const k = f.k, b = k.n || draw(S, w, f); Object.assign(k, { b, n: 0, t: packed(w) ? S.Math.round(STAY[k.m] * LESS.stay) : STAY[k.m], d: 0, sh: 0, gd: 1, lo: 0, mo: 0, r: b === k.last ? k.r + 1 : 1, last: b, c: k.c + 1 }); ev(S, w, 'on', f, { was: b }); k.m = 0; },
  hit(S, w, f, o, m, { ko }) {
    const k = f.k; if (m.id === 'fur_3' && k.m < 2) fat(S, w, f, k.m + 1);
    if (m.id === 'fur_p2') { f.stop = 0; if (ko) return; const v = k.lo < LOOT && S.pips(w, o) > 1 /* ขีดสุดท้ายไม่เอา เขาต้องมีสกิลใช้เสมอ */ ? -S.pip(w, o, -1) : 0; if (v > 0) { k.lo++; k.mo = 70; k.d = S.Math.max(0, k.d - 1); k.t = S.Math.min(STAY[2], k.t + 60); /* ได้กินแล้วหายเจ็บหนึ่งที อยู่ต่ออีกหนึ่งวิ */ S.pip(w, f, v); ev(S, w, 'steal', f, { to: o.id, n: v, left: LOOT - k.lo }); } else ev(S, w, 'under', f, { to: o.id }); }
  },
  block(S, w, o) { const k = o.k; if (k.b || k.th || k.m < 1) return; k.th = THIN; fat(S, w, o, k.m - 1); },
  parried(S, w, o, f) { if (o.move !== 'fur_ps') return; const k = o.k, M = S.Math, dx = f.x - o.x, dz = f.z - o.z, d = M.hypot(dx, dz) || 1, [x, z] = S.inside(w, f.x + dx / d * 1.25, f.z + dz / d * 1.25, .5); k.tx = x; k.tz = z; ev(S, w, 'slip', o, { to: f.id }); },
  act(S, w, f, q, m, u) {
    const k = f.k, M = S.Math, t = f.t, fx = M.sin(f.face), fz = M.cos(f.face), end = () => { if (f.t >= m.len) S.set(f, 'idle'); return true; };
    const track = (rate, o = S.nearest(w, f)) => { if (o) f.face = S.wrap(f.face + M.max(-rate, M.min(rate, S.wrap(S.dirTo(f, o) - f.face)))); };
    if (m.id === 'fur_u') { if (t === 1 && !k.n) k.n = draw(S, w, f); if (t > RISE) f.vx = f.vz = 0; else u.drag(.7); u.move(); u.clampEdge(); if (t === RISE) ev(S, w, 'ball', f); if (t === SHOW) FUR.cast(S, w, f); return end(); }
    if (m.id === 'fur_h') { if (t === m.from) fat(S, w, f, (k.m + 1) % 3); return false; }
    if (m.id === 'fur_r') { // มุดตรงผ่านตัวเขา แล้วไถลหันกลับ
      if (t < m.from) { u.drag(.7); track(.2); } else if (t <= m.to) { f.vx = fx * 12.5; f.vz = fz * 12.5; } else { u.drag(.72); track(.3); } u.move(); u.clampEdge(); return end();
    }
    if (m.id === 'fur_j') { // ยืนบนจันทร์: ปล่อยปุ่มแล้วพุ่งทันที
      if (t < m.from) {
        u.drag(.80); f.vy = t < 8 ? 3.4 - t * .4 : 0; f.y += f.vy / S.HZ; if (t === 8) ev(S, w, 'perch', f, { y: f.y }); u.move(); if (t >= 14 && !f.held && t < m.from - 2) f.t = m.from - 2;
        if (t < m.from - 1) return true; const o = S.nearest(w, f), far = o ? S.hyp(o.x - f.x, o.z - f.z) : 3; if (u.mag > .3) f.face = M.atan2(u.ix, u.iz); else if (o) f.face = S.dirTo(f, o);
        const go = u.mag > .3 ? 9.5 : M.min(9.5, far * 4.5); f.vx = M.sin(f.face) * go; f.vz = M.cos(f.face) * go; f.vy = -9; return true;
      }
      f.y += f.vy / S.HZ; u.move(); if (f.y <= 0 && !u.edge()) { f.y = f.vy = 0; f.vx *= .3; f.vz *= .3; f.stun = m.land; f.t = m.len - m.land; f.landed = true; S.emit(w, 'slam', { id: f.id, move: m.id, x: f.x, z: f.z }); } return true;
    }
    if (m.id === 'fur_q2') { // จับข้ามหัวไปลงข้างหลังเรา
      u.drag(.7); u.move(); u.clampEdge(); if (t === m.from) { let b = null, bd = 1.9; for (const o of S.foes(w, f)) { const d = S.hyp(o.x - f.x, o.z - f.z); if (d < bd && !S.safe(o)) { bd = d; b = o; } } if (b) { b.x = f.x; b.z = f.z; b.y = M.max(b.y, .9); ev(S, w, 'toss', f, { to: b.id, dx: -fx, dz: -fz }); S.touchHit(w, f, b, m, f.x, f.z, -fx, -fz); } } return end();
    }
    if (m.id === 'fur_w2') {
      if (t < 16) track(.07);
      if (t < LEAP[0]) { u.drag(.8); if (t > 8) { f.vx = -fx * .7; f.vz = -fz * .7; } }
      else if (t <= LEAP[1]) { if (t === LEAP[0]) ev(S, w, 'leap', f, { dx: fx, dz: fz }); const v = f.hits.length ? 4 : 15; f.vx = fx * v; f.vz = fz * v; if (t === LEAP[1]) ev(S, w, 'thud', f, { ok: f.hits.length ? 1 : 0 }); }
      else u.drag(f.hits.length ? .8 : .93);
      u.move(); u.clampEdge(); if (f.hits.length && t > 56) { S.set(f, 'idle'); return true; } return end();
    }
    if (m.id === 'fur_p1' && t > m.to) {
      if (f.blocked) { ev(S, w, 'dizzy', f); S.set(f, 'stun'); f.stun = 30; f.vx = -fx * 4; f.vz = -fz * 4; return true; }
      if (t <= m.to + HOP) { f.vx = -fx * 7.5; f.vz = -fz * 7.5; } else u.drag(.7); u.move(); u.clampEdge(); return end();
    }
    if (m.id === 'fur_p2') {
      if (t < DIVE[0]) { u.drag(.7); if (t < 5) track(.3); } else if (t <= DIVE[1]) { f.vx = fx * 13; f.vz = fz * 13; }
      else { u.drag(.74); track(.42); }
      u.move(); u.clampEdge(); return end();
    }
    if (m.id === 'fur_pj') {
      f.vx += u.ix * u.mag * .5; f.vz += u.iz * u.mag * .5; const s = M.hypot(f.vx, f.vz); if (s > 7) { f.vx *= 7 / s; f.vz *= 7 / s; } f.vy -= S.GRAV / S.HZ; f.y += f.vy / S.HZ; u.move();
      if (f.vy < 2) for (const o of S.foes(w, f)) { const dx = o.x - f.x, dz = o.z - f.z, d = M.hypot(dx, dz) || 1, up = f.y - o.y; if (d > .45 + S.size(o) || up < .7 || up > 1.9 || S.safe(o)) continue; S.touchHit(w, f, o, m, f.x, f.z, dx / d, dz / d); if (f.k.b !== POODLE) return true; f.vy = 9.4; f.y = M.max(f.y, 1); S.set(f, 'jump'); ev(S, w, 'boing', f, { y: f.y, to: o.id }); return true; }
      if (f.y <= 0 && !u.edge()) { f.y = f.vy = 0; S.set(f, 'idle'); S.emit(w, 'land', { x: f.x, z: f.z, f: 3 }); } return true;
    }
    if (m.id === 'fur_ps') { k.gd = 1; u.drag(.6); u.move(); u.clampEdge(); return end(); }
    if (m.id === 'fur_pt') { if (t <= 10) { f.vx = (k.tx - f.x) * S.HZ / (11 - t); f.vz = (k.tz - f.z) * S.HZ / (11 - t); u.move(); f.vx = f.vz = 0; } else { u.drag(.7); track(.5); u.move(); } u.clampEdge(); return end(); }
    if (m.id === 'fur_e') { u.drag(.7); u.move(); u.clampEdge(); return end(); }
  },
  tick(S, w, f) {
    if (!f.k.z) f.k.z = w.salt || w.seed; // จดเลขดวงไว้ตั้งแต่ต้นยก: ตาที่ไม่มีเลขประจำตา บอตขยับ w.seed ไปเรื่อยๆ ย้อนเวลาแล้วจะได้คนละตัว
    const k = f.k; if (k.th > 0) k.th--; if (k.mo > 0) k.mo--; if (f.guardT > 0) k.gd = 0; if (k.sh > 0) k.sh--; if (!k.b) return;
    f.ult = 0; if (k.b === WOLF) f.pl = 0; // เป็นสัตว์อยู่ หลอดไม้ตายไม่เดิน   ขีดสกิลเป็นเรื่องของพุดเดิ้ล หมาป่าไม่ได้
    if (w.phase !== 'over' && OFF.includes(f.st) || f.hp <= 0) { off(S, w, f, 'fall'); return; }
    if (w.phase === 'fight' && k.t > 0) k.t--; if (!k.t && FREE.includes(f.st) && f.y <= 0) { off(S, w, f, 'time'); S.start(w, f, 'fur_e', S.NONE); }
  },
  gone(S, w, f) { f.k.b = 0; },
  chase: { foes: ['umb', 'glove', 'cam', 'kite', 'hook'], laws: ['ice', 'moon', 'wind', 'glass'], hp: [50, 42], say: [[(f, o, d) => f.k.m === 2 && d < 2, ['fur_f'], 'จันทร์เต็มดวงแล้ว... อย่าเข้ามาใกล้นะ'], [(f, o, d) => f.ult >= 100 && d > 2.4, ['fur_u'], 'ลุ้นไหม คืนนี้เป็นตัวอะไร']], back: 'ผ้าคลุมหอนเรียกเจ้าของ แล้ววิ่งสี่ขากลับมาเอง' },
  bot: {
    near: 1.6,
    think(c) {
      const { me, o, s, d, q, b, R, L, go, nx, nz, hx, hz, ux, uz, r, w } = c, k = me.k, body = k.b, open = !['down', 'rise', 'air'].includes(s.st), t = Math.atan2(nx, nz) - me.face, off = Math.abs(Math.atan2(Math.sin(t), Math.cos(t))); if (S_busy.has(me.st)) return false; b.load = false;
      if (!body) {
        const have = w.mana ? Math.floor(me.mp / 600) : 5, swing = s.st === 'atk' && s.t < 20;
        if (me.ult >= 100 && (d > 2.4 || !open) && d < 7 && R() < (k.m > 1 ? .12 : .05) * L.spice) { q.ult = true; return true; }
        if (r > w.R - 2.4 && ux * nx + uz * nz < 0 && swing && d < 2 && have > 1 && R() < L.parry * .6) { q.guard = q.skill = true; return true; } // หลังชนขอบ: เหวี่ยงเขาออกแทน
        if (k.m < 2 && have > 2 && d > 3.6 && open && R() < L.rate * .35) { q.skill = q.skillHeld = true; b.load = true; return true; }
        if (me.st === 'run' && d > 1.4 && d < 3 && have > 1 && r < w.R - 1.5 && (swing || s.st === 'guard') && R() < L.rate * 2) { q.skill = true; return true; }
        if (k.m === 0 && open && d > 1.7 && d < 2.9 && me.st !== 'run' && R() < L.rate * 1.1) { q.skill = true; go(nx * .2, nz * .2); return true; }
        if (k.m === 2 && open && d < 1.7 && R() < L.rate * (s.st === 'guard' ? 1.6 : .5)) { q.skill = true; return true; }
        return false;
      }
      if (body === WOLF) { if (open && off < .5 && d > 2.2 && d < 4.4 && R() < L.rate * 1.2) { q.skill = true; return true; } if (open && off < .7 && d < 2 && R() < L.rate * 3) { q.atk = true; go(nx, nz); return true; } if (d > 1.4 && r < w.R - .6) { go(nx, nz, true); return true; } go(nx * .7, nz * .7); return true; }
      const mad = s.st === 'atk' && s.t < 20, loot = w.mana && k.lo < LOOT && o.mp >= 1200, tired = s.st === 'stun' || s.st === 'lower' || s.st === 'hurt'; if (tired && d < 1.2 && R() < .5) { q.atk = true; go(nx, nz); return true; } if (tired && d < 3) { go(nx, nz, d > 1.2); return true; } if (mad && d < 2.4 && R() < L.parry * .4) { if (R() < .5) q.guard = true; else q.skill = true; return true; }
      if (open && loot && d < 3 && d > .7 && r < w.R - 1 && R() < L.rate * 2.4) { q.skill = true; go(nx, nz); return true; }
      if (open && s.st !== 'guard' && d < 1.1 && R() < L.rate * 4) { q.atk = true; go(nx, nz); return true; } if (open && d < 3 && d > 1.2 && R() < L.rate * .5) { q.skill = true; go(nx, nz); return true; }
      if (d > 1) { go(nx, nz, d > 1.8); return true; } go(nz * .8, -nx * .8); return true;
    },
    atk({ me, q, b }) { if (me.k.b) b.held = 0; /* เป็นสัตว์กันค้างไม่ได้ อย่านั่งซ้ำ */ if (['fur_c', 'fur_s', 'fur_f'].includes(me.move) && me.t < 13) q.skillHeld = !!b.load; },
    air({ me, q, b, s, d, nx, nz, R, L, go }) { if (me.k.b) return false; if (me.t > 5 && d > 1.4 && d < 4.2 && s.st !== 'atk' && R() < L.rate * 1.5) { q.skill = true; go(nx, nz); return true; } return false; },
    fear({ w, me, o, q, b, L, s, d, r, nx, nz, R, go }) {
      if (s.st !== 'atk') { if (o.k.b === POODLE && d < 1.7 && !(b.held > 0) && R() < L.block * .045) { b.held = 16; q.guard = true; return true; } return false; }
      if (s.move === 'fur_u' && s.t > 4) { if (d < 3.4 && r < w.R - 2) { go(-nx, -nz); return true; } return false; } // กำลังลุ้นอยู่ ตีไม่โดน ถอยไปตั้งหลัก
      if (s.move === 'fur_s' && b.hab?.slow > 2 && s.t < 20) { if (b.fan !== s.seq) { b.fan = s.seq; b.wide = R() < L.block + .25; } if (b.wide) { if (d < 1.1 && s.t < 9) { q.atk = true; go(nx, nz); } else go(-nx, -nz, true); return true; } } // กวาดซ้ำๆ: ถอยพ้นระยะแล้วค่อยสวน
      if (s.move === 'fur_w2' && s.t < LEAP[0]) { if (b.crouch !== s.seq) { b.crouch = s.seq; b.side = R() < L.block + .1 ? R() < .5 ? 1 : -1 : 0; } if (b.side) { go(nz * b.side, -nx * b.side, true); return true; } }
      return false;
    },
  },
};
const S_min = (a, b) => a < b ? a : b;
const S_busy = new Set(['atk', 'hurt', 'stun', 'air', 'down', 'rise', 'fall', 'ledge', 'climb', 'jump', 'guard', 'lower']);
export default FUR;
