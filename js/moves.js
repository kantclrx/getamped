// รายการท่าและของทั้งหมด เวลาเป็น tick (60 = 1 วินาที)
// kind: light = กันได้ / skill = ทำลายกัน   from-to = ช่วงที่โดนได้   next = ต่อท่าได้เมื่อโดน   len = จบท่า
// lv: 1 เบา 2 กลาง 3 หนัก (มี impact frame)   shape: front (หมัด) cone (พัด) round (รอบตัว)
import { KITS } from './kits/index.js'; import { DROP_MOVES } from './drops.js'; import { TRY_MAP } from './kits/trial.js'; import { LEAP_MOVE } from './height.js';
const L = { kind: 'light', lv: 1, y: 1.25, side: .75 }, S = { kind: 'skill', lv: 2, y: 1.15, side: .85 };
export const MOVES = {
  // ท่าพื้นฐาน ใช้เมื่อของชิ้นนั้นไม่มีท่าในช่องนั้น
  dash:  { ...L, name: 'หมัดพุ่ง', from: 7, to: 13, next: 99, len: 36, dmg: 8, lv: 2, reach: 1.30, step: 9.5, push: 8, up: 4.2, react: 'launch' },
  kick:  { ...L, name: 'เตะลอยตัว', air: 1, from: 5, to: 22, next: 99, len: 60, dmg: 6, reach: 1.15, push: 6, stun: 26, react: 'headR', land: 9 },
  bq:    { ...S, name: 'สวนหนัก', parry: { win: 14, heavy: 1, to: 'bq2' }, len: 44 },
  bq2:   { ...S, name: 'สวนหนัก', sub: 1, lv: 3, from: 7, to: 10, next: 99, len: 34, dmg: 16, reach: 1.4, step: 8, push: 12, up: 5.5, react: 'blast' },

  // นวมสลับร่าง: สายหลอก
  g1: { ...L, name: 'หมัดรัว', from: 4, to: 6, next: 10, len: 20, dmg: 4, reach: 1.20, step: 3.2, push: 2.4, stun: 24, react: 'headL', chain: 'g2' },
  g2: { ...L, name: 'หมัดรัว', sub: 1, from: 5, to: 7, next: 12, len: 23, dmg: 5, reach: 1.24, step: 3.6, push: 2.6, stun: 27, react: 'headR', chain: 'g3' },
  g3: { ...L, name: 'หมัดแปะตรา', sub: 1, from: 8, to: 10, next: 99, len: 32, dmg: 7, lv: 2, reach: 1.20, step: 4, push: 5, stun: 26, react: 'gut', mark: 240 },
  gs: { ...S, name: 'หมัดฉีกมิติ', from: 27, to: 30, next: 40, len: 52, dmg: 13, reach: 1.50, step: 7, push: 0, stun: 32, react: 'spin', swap: 1, hold: 'gb' },
  gh: { ...S, name: 'สลับที่ทางไกล', from: 22, to: 22, next: 30, len: 40, dmg: 0, warp: 1 },
  // ลูกวาร์ป: โดนใคร เจ้าของสลับที่กับคนนั้นทันที ไม่ว่าเจ้าของจะอยู่ตรงไหน แม้กำลังร่วงจากขอบ
  gb: { ...S, name: 'ลูกวาร์ป', from: 24, to: 24, next: 99, len: 42, dmg: 4, lv: 2, push: 0, stun: 26, react: 'spin', shot: { v: 7.2, len: 104, r: .42, grow: 0, over: 1.15, ball: 1 } },
  gx: { ...S, name: 'สลับที่กับลูก', from: 4, to: 4, next: 99, len: 18, dmg: 0 },
  gr: { ...S, name: 'พุ่งทะลุตัว', from: 12, to: 24, next: 34, len: 46, dmg: 7, reach: .85, push: 0, stun: 34, react: 'spin', through: 1 },
  // ร่างลวง: ทิ้งตัวปลอมค้างไว้กลางอากาศแล้วถีบตัวออก กดสกิลอีกครั้งสลับที่กับมัน (ครั้งเดียว)   ใครฟาดตัวปลอมโดนตราแปะหน้า
  gj: { ...S, name: 'ทิ้งร่างลวง', air: 1, from: 7, to: 7, next: 99, len: 15, dmg: 0, decoy: 1, notrail: 1 },
  gk: { ...S, name: 'สลับกับร่างลวง', sub: 1, from: 4, to: 4, next: 99, len: 14, dmg: 0, notrail: 1 },
  gp: { ...L, name: 'ปัดแล้วสวน', parry: { win: 16, to: 'gp2' }, len: 38 },
  gp2: { ...L, name: 'ปัดแล้วสวน', sub: 1, lv: 2, from: 5, to: 8, next: 99, len: 28, dmg: 11, reach: 1.35, step: 8, push: 8, up: 5.5, react: 'launch' },
  gq: { ...S, name: 'รับหมัดแล้วสลับที่', parry: { win: 14, heavy: 1, swap: 1, to: 'gq2' }, len: 46 },
  gq2: { ...S, name: 'รับหมัดแล้วสลับที่', sub: 1, lv: 3, from: 8, to: 11, next: 99, len: 34, dmg: 14, reach: 1.45, step: 8, push: 12, up: 5.2, react: 'blast' },
  gu: { ...S, name: 'ประตูมิติ', lv: 3, shape: 'round', from: 26, to: 28, next: 99, len: 48, dmg: 9, reach: 2.1, push: 8, up: 5, react: 'launch', ult: 'gate' },

  // ร่มพายุ: สายคุมพื้นที่
  u1: { ...L, name: 'ฟาดร่ม', from: 9, to: 12, next: 18, len: 34, dmg: 4, reach: 1.75, side: 1.1, step: 2.8, push: 4, stun: 28, react: 'headR', chain: 'u2' },
  u2: { ...L, name: 'ฟาดร่ม', sub: 1, from: 9, to: 12, next: 19, len: 36, dmg: 5, reach: 1.9, side: 1.1, step: 3, push: 4, stun: 31, react: 'headL', chain: 'u3' },
  u3: { ...L, name: 'ฟาดเสยร่ม', sub: 1, from: 12, to: 15, next: 99, len: 44, dmg: 6, lv: 2, reach: 1.95, side: 1, step: 3.4, push: 5, up: 8, react: 'launch' },
  us: { ...S, name: 'กางร่มเป่า', from: 27, to: 31, next: 99, len: 54, dmg: 9, shape: 'cone', reach: 3.9, ang: .75, push: 11.5, up: 2.6, react: 'blast', wind: 1 },
  uS: { ...S, name: 'เป่ารอบตัว', sub: 1, lv: 3, from: 20, to: 24, next: 99, len: 50, dmg: 11, shape: 'round', reach: 3.7, push: 14, up: 4.5, react: 'blast', wind: 2 },
  ud: { ...L, name: 'แทงร่มพุ่ง', from: 9, to: 16, next: 99, len: 42, dmg: 7, lv: 2, reach: 2.05, step: 10.5, push: 8, up: 3.6, react: 'blast' },
  ur: { ...S, name: 'ขี่ร่มไถล', from: 12, to: 50, next: 99, len: 66, dmg: 8, reach: .95, side: .9, push: 9, up: 7, react: 'launch', ride: 9.5 },
  uj: { ...L, name: 'ปักร่ม', air: 1, from: 10, to: 60, next: 99, len: 90, dmg: 9, lv: 2, shape: 'round', reach: 1.6, push: 6, up: 6, react: 'launch', drop: 1, land: 25 },
  uf: { ...S, name: 'ลอยตัวเป่าลม', air: 1, from: 12, to: 70, next: 99, len: 74, dmg: 3, lv: 1, shape: 'round', reach: 1.7, push: 7, stun: 18, react: 'gut', float: 1, multi: 18, land: 8 },
  up: { ...L, name: 'หมุนร่มสวน', parry: { win: 18, to: 'up2' }, len: 40 },
  up2: { ...L, name: 'หมุนร่มสวน', sub: 1, lv: 2, from: 5, to: 12, next: 99, len: 30, dmg: 7, shape: 'round', reach: 2.1, step: 2, push: 11, up: 4, react: 'blast', wind: 2 },
  uu: { ...S, name: 'พายุกลางสนาม', lv: 3, from: 28, to: 28, next: 99, len: 48, dmg: 0, ult: 'storm' },

  // ลำโพงระเบิดเบส: สายจังหวะ ยิงคลื่นได้ และทิ้งลำโพงไว้ในสนามได้
  // shot = ยิงคลื่นออกไป (v เร็ว, len อยู่นานกี่ tick, r กว้าง, over = กระโดดสูงเท่านี้ถึงพ้น)
  s1: { ...L, name: 'ฟาดกล่อง', from: 8, to: 11, next: 17, len: 34, dmg: 5, reach: 1.5, side: .95, step: 2.6, push: 3.6, stun: 29, react: 'headR', chain: 's2' },
  s2: { ...L, name: 'ผลักด้วยกล่อง', sub: 1, from: 10, to: 13, next: 99, len: 42, dmg: 6, lv: 2, reach: 1.55, step: 3.2, push: 10, up: 3.6, react: 'blast' },
  ss: { ...L, name: 'ยิงเบส', lv: 2, from: 17, to: 17, next: 99, len: 40, dmg: 8, push: 6, stun: 23, react: 'gut', shot: { v: 13, len: 32, r: .65, grow: .35, over: .55 }, hold: 'sh' },
  sh: { ...S, name: 'อัดเบสเต็มลำ', lv: 3, from: 46, to: 46, next: 99, len: 78, dmg: 12, push: 12, up: 4.2, react: 'blast', shot: { v: 11.5, len: 44, r: 1.05, grow: .5, over: .95, pierce: 1 } },
  st: { ...S, name: 'ทิ้งลำโพง', from: 13, to: 13, next: 99, len: 38, dmg: 9, push: 4, up: 5, react: 'launch', toss: 1 },
  sr: { ...L, name: 'เรียกลำโพงกลับ', lv: 2, from: 9, to: 9, next: 99, len: 38, dmg: 9, push: 7, up: 6, react: 'launch', recall: 1 },
  sz: { ...L, name: 'ลำโพงกระแทกจังหวะ', sub: 1, dmg: 7, push: 2.5, up: 6.4, react: 'launch' },
  sd: { ...S, name: 'ดรอปเบส', air: 1, from: 11, to: 60, next: 99, len: 90, dmg: 10, shape: 'round', reach: 2.0, push: 7, up: 7, react: 'launch', drop: 1, land: 28 },
  sp: { ...L, name: 'เสียงหอนสวน', parry: { win: 17, to: 'sp2' }, len: 40 },
  sp2: { ...L, name: 'เสียงหอนสวน', sub: 1, lv: 2, from: 5, to: 9, next: 99, len: 32, dmg: 9, shape: 'round', reach: 2.0, push: 3, stun: 34, react: 'spin' },
  su: { ...S, name: 'คอนเสิร์ตเบส', lv: 3, from: 28, to: 28, next: 99, len: 48, dmg: 0, ult: 'beat' },
  sb: { ...S, name: 'คอนเสิร์ตเบส', sub: 1, dmg: 8, push: 4, up: 8, react: 'launch' },
  sB: { ...S, name: 'คอนเสิร์ตเบส', sub: 1, lv: 3, dmg: 12, push: 8, up: 9, react: 'launch' },
  // กล้องหยุดเงา: สายไกล แฟลชโดนแล้วเงาค้างอยู่ตรงนั้น ดึงเจ้าตัวกลับไปที่เงาได้ แต่ฟิล์มมีจำกัด
  // flash = แสงพุ่งตรงถึงทันที (w กว้างตอนต้น k บานออกต่อเมตร over = กระโดดสูงเท่านี้ถึงพ้น)   shade = เงาค้างกี่ tick
  c1: { ...L, name: 'เหวี่ยงกล้อง', from: 8, to: 11, next: 16, len: 33, dmg: 5, reach: 1.5, side: 1, step: 3, push: 3, stun: 28, react: 'headR', chain: 'c2' },
  c2: { ...L, name: 'กรอฟิล์มกระแทก', sub: 1, from: 10, to: 13, next: 99, len: 42, dmg: 5, lv: 2, reach: 1.5, step: 3.2, push: 10, up: 3.4, react: 'blast', film: 1 },
  cs: { ...L, name: 'แฟลชหยุดเงา', lv: 2, from: 22, to: 22, next: 99, len: 44, dmg: 12, push: 6, stun: 27, react: 'headL', flash: { len: 6.8, w: .34, k: .06, over: .5 }, shade: 240, hold: 'ch' },
  ch: { ...S, name: 'ดึงกลับเข้าเงา', from: 18, to: 18, next: 24, len: 32, dmg: 6, pull: 1 },
  cl: { ...L, name: 'เปลี่ยนฟิล์ม', sub: 1, from: 26, to: 26, next: 99, len: 36, dmg: 0, reload: 1, hold: 'ch' },
  cd: { ...S, name: 'ทิ้งป้ายหลอก', from: 10, to: 10, next: 99, len: 38, dmg: 0, cut: 1, glide: 9 },
  cx: { ...L, name: 'ป้ายหลอกระเบิดแฟลช', sub: 1, lv: 2, dmg: 10, push: 7, stun: 34, react: 'headL', shade: 240 },
  // เซลฟี่: ภาพตัวเองค้างอยู่ตรงที่ถ่าย กดสกิลตอนตัวลอยหรือกำลังร่วง = โดนดูดกลับเข้าภาพ ใครยืนขวางในเฟรมโดนเบียดออก
  cj: { ...L, name: 'เซลฟี่กลางอากาศ', air: 1, from: 9, to: 9, next: 99, len: 14, dmg: 0, selfie: 1, notrail: 1 },
  cb: { ...L, name: 'กลับเข้าภาพ', sub: 1, air: 1, from: 16, to: 16, next: 99, len: 40, dmg: 0, reel: 1, inv: [1, 16], notrail: 1 },
  cf: { ...L, name: 'เบียดตกเฟรม', sub: 1, lv: 2, dmg: 7, push: 7, stun: 30, react: 'gut', shade: 240 },
  cp: { ...L, name: 'แฟลชสวน', parry: { win: 17, to: 'cp2' }, len: 40 },
  cp2: { ...L, name: 'แฟลชสวน', sub: 1, lv: 2, from: 5, to: 8, next: 24, len: 34, dmg: 6, shape: 'round', reach: 2.1, push: 3, stun: 38, react: 'spin', shade: 240 },
  cu: { ...S, name: 'ภาพหมู่ 3 2 1', lv: 3, from: 28, to: 28, next: 99, len: 46, dmg: 0, ult: 'photo' },
  cu2: { ...S, name: 'ภาพหมู่ 3 2 1', sub: 1, lv: 3, dmg: 20, push: 5, up: 9, react: 'launch' },
  // มือเปล่าระหว่างที่ลำโพงอยู่ในสนาม
  j1: { ...L, name: 'หมัดเปล่า', from: 5, to: 7, next: 11, len: 22, dmg: 4, reach: 1.18, step: 3.2, push: 2.6, stun: 24, react: 'headL', chain: 'j2' },
  j2: { ...L, name: 'หมัดเปล่า', sub: 1, from: 5, to: 7, next: 12, len: 24, dmg: 4, reach: 1.2, step: 3.4, push: 2.8, stun: 26, react: 'headR', chain: 'j3' },
  j3: { ...L, name: 'หมัดเปล่า', sub: 1, from: 9, to: 11, next: 99, len: 36, dmg: 6, lv: 2, reach: 1.2, step: 4, push: 8, up: 4, react: 'blast' },
};
// ท่าของของรุ่นใหม่: เขียน light: 1 หรือ skill: 1 แล้วได้ค่าพื้นฐานชุดเดียวกับข้างบน
for (const id in KITS) for (const [k, { light, skill, ...m }] of Object.entries(KITS[id].moves)) MOVES[k] = { ...(skill ? S : L), ...m, kit: id };
Object.assign(MOVES, DROP_MOVES); for (const k in MOVES) MOVES[k].id = k;
export const BEAT = 48; // หนึ่งจังหวะ = 0.8 วินาที

export const SLOTS = [
  ['atk', 'ตีชุด'], ['skill', 'สกิล'], ['hold', 'สกิลค้าง'], ['dash', 'วิ่ง + ตี'], ['rskill', 'วิ่ง + สกิล'],
  ['jatk', 'กระโดด + ตี'], ['jskill', 'กระโดด + สกิล'], ['gatk', 'กัน + ตี'], ['gskill', 'กัน + สกิล'], ['ult', 'อัลติ'],
];
const BASE = { dash: 'dash', jatk: 'kick', gskill: 'bq' };
export const ITEMS = {
  glove: { name: 'นวมสลับร่าง', style: 'สายหลอก', quirk: 'สกิลค้างปล่อยลูกวาร์ปสลับที่กัน กระโดด+สกิลทิ้งร่างลวงไว้ กดสกิลอีกทีสลับไปอยู่ตรงนั้น', slots: { ...BASE, atk: 'g1', skill: 'gs', hold: 'gb', rskill: 'gr', jskill: 'gj', gatk: 'gp', gskill: 'gq', ult: 'gu' } },
  umb: { name: 'ร่มพายุ', style: 'สายคุมพื้นที่', quirk: 'กันสำเร็จครบ 3 ครั้ง ร่มจะเรืองแสง แล้วสกิลครั้งถัดไปจะเป่ารอบตัว', slots: { ...BASE, atk: 'u1', skill: 'us', dash: 'ud', rskill: 'ur', jatk: 'uj', jskill: 'uf', gatk: 'up', ult: 'uu' } },
};
ITEMS.amp = { name: 'ลำโพงระเบิดเบส', style: 'สายจังหวะ', quirk: 'วิ่ง+สกิลทิ้งลำโพงไว้ มันจะกระแทกพื้นทุกจังหวะ กดสกิลอีกครั้งเรียกกลับมาชน', slots: { ...BASE, atk: 's1', skill: 'ss', hold: 'sh', rskill: 'st', jskill: 'sd', gatk: 'sp', ult: 'su' } };
ITEMS.cam = { name: 'กล้องหยุดเงา', style: 'สายไกล', quirk: 'แฟลชโดนแล้วเงาค้าง สกิลค้างดึงเขากลับไปที่เงา กระโดด+สกิลถ่ายตัวเองไว้ แล้วกลับเข้าภาพได้', slots: { ...BASE, atk: 'c1', skill: 'cs', hold: 'ch', rskill: 'cd', jskill: 'cj', gatk: 'cp', ult: 'cu' } };
for (const id in KITS) { const { slots, ...it } = KITS[id].item; ITEMS[id] = { ...it, slots: { ...BASE, ...slots } }; }
export const FILM = 3;
const BARE = { ...BASE, atk: 'j1', skill: 'sr', rskill: 'sr', jskill: 'kick', gatk: 'sp', ult: 'su' };
// ท่าที่ใช้ได้ตอนนี้ (ถ้าลำโพงอยู่ในสนาม จะเหลือหมัดเปล่ากับเรียกกลับ)
export const slotsOf = f => f.box ? BARE : KITS[f.item]?.slots?.(f) || ITEMS[f.item].slots;
export const isBase = (item, slot) => BASE[slot] && ITEMS[item].slots[slot] === BASE[slot];
// คำอธิบายให้คนเล่น อยู่นอก MOVES กับ ITEMS เพื่อไม่ให้แก้คำแล้วเลขรุ่นของห้องออนไลน์เปลี่ยน   วิธีเขียนอยู่ใน docs/kits.md
// rule = กติกาข้อเดียวที่ทำให้เข้าใจทุกปุ่มของชิ้นนั้น   tips: { ท่า: [กดแล้วเกิดอะไร, ใช้ตอนไหน] }   forms = สภาพที่ปุ่มเดิมกลายเป็นท่าอื่น   more = ท่าที่กดต่อหรือกดเงื่อนไขพิเศษ   show = ฉากสาธิต
export const GUIDE = {
  base: {
    tips: {
      dash: ['วิ่งแล้วพุ่งต่อยหมัดเดียว เขาลอยกระเด็น', 'ใช้ตอนเขาอยู่ห่าง อยากเข้าไปเปิดก่อน'],
      kick: ['เตะกลางอากาศ เบาแต่ออกไว', 'ใช้ตอนโดดข้ามท่าของเขา แล้วอยากตีต่อ'],
      bq: ['ตั้งท่ารอ เขาตีหรือใช้สกิลมา เรารับได้แล้วสวนแรง', 'ใช้ตอนเห็นเขาง้างท่าหนัก กดลอยๆ จะเสียจังหวะ'],
    }, show: {},
  },
  glove: {
    rule: 'นวมนี้ทำให้เรากับเขาสลับที่กันได้ ใช้ตอนเราอยู่ริมขอบยิ่งดี เพราะเขาจะไปอยู่ตรงนั้นแทน',
    tips: {
      g1: ['กดรัวต่อยสามหมัด หมัดที่สามแปะตราไว้บนตัวเขา', 'ใช้ตอนยืนใกล้กัน ระหว่างมีตรา สกิลค้างจะสลับที่ได้'],
      gs: ['ต่อยหนักทะลุกัน โดนแล้วเรากับเขาสลับที่กัน', 'ใช้ตอนหลังเราติดขอบ เขาจะไปยืนริมขอบแทน'],
      gb: ['ปล่อยลูกกลมลอยไป โดนใคร เราสลับที่กับคนนั้น', 'ใช้ตอนใกล้โดนตีตกขอบ ให้เขาไปตกแทนเรา'],
      gh: ['สลับที่กับคนที่ติดตราทันที ไกลแค่ไหนก็ได้', 'ใช้ตอนเราโดนไล่ไปริมขอบ ตราหายเองใน 3-4 วินาที'],
      gx: ['เราสลับไปอยู่ตรงที่ลูกกลมลอยอยู่', 'ใช้พุ่งเข้าหาเขาหรือหนี ถ้าลูกเลยขอบไปแล้วเราจะตก'],
      gr: ['พุ่งทะลุตัวเขาไปโผล่ข้างหลัง ตอนทะลุไม่มีใครตีโดน', 'ใช้ตอนเขากำลังออกท่าใส่เรา'],
      gj: ['ทิ้งร่างลวงไว้กลางอากาศ ใครตีโดน หน้าติดตราและมึน', 'ใช้ตอนเขาล้มหรือยกกัน กดทิศเพื่อดีดตัวหนีออกไป'],
      gk: ['เราสลับที่กับร่างลวง ไปโผล่กลางอากาศตรงนั้น', 'หลุดขอบแล้วก็กดได้ แต่ถ้าร่างลวงอยู่นอกขอบเราจะตก'],
      gp: ['ตั้งท่ารอ เขาตีมา เราปัดทิ้งแล้วต่อยสวน', 'ใช้ตอนเขาเข้ามาตี แต่ถ้าเขาใช้ท่าหนักจะรับไม่ได้'],
      gq: ['ตั้งท่ารอ รับได้แม้ท่าหนัก แล้วสลับที่ต่อยสวน', 'ใช้ตอนเห็นเขาง้างสกิลใส่ใกล้ๆ'],
      gu: ['เปิดประตูสองบาน เดินหรือต่อยเข้าบานหนึ่ง โผล่อีกบาน', 'ใช้ตอนอยากตีจากที่ไกล ประตูเปิดอยู่ 8 วินาที'],
    },
    more: [['สกิลซ้ำ ตอนลูกยังลอยอยู่', 'gx', { gap: 5, me: '10-40 skill, 58 skill' }], ['สกิลซ้ำ ตอนร่างลวงยังลอยอยู่', 'gk', { gap: 5, me: '20 skill, 36 fwd atk', set(f, o) { f.fake = { x: o.x - 1.5, y: 1.2, z: 0, vy: 0, face: f.face, t: 10, len: 150, used: 0, pose: 0 }; } }]],
    forms: [{ name: 'ตอนเขาติดตรา', how: 'หมัดที่สามของตีชุดโดนเขา', slots: { hold: 'gh' }, set(f, o) { o.mark = 240; o.markBy = f.id; }, gap: 4 }],
    show: { gb: { gap: 3.4 }, gh: { gap: 4.4 }, gj: { gap: 2, me: '8 jump, 17 skill, 18-34 back, 66-90 run fwd, 84 atk', foe: '44 atk' }, gu: { gap: 2.4, me: '10 ult, 68-100 fwd, 103-118 run back, 114 atk' } },
  },
  umb: {
    rule: 'ลมจากร่มเป่าคนให้ปลิว กันสำเร็จครบ 3 ครั้งร่มจะเรืองแสง แล้วสกิลครั้งต่อไปเป่ารอบตัว',
    tips: {
      u1: ['กดรัวฟาดร่มสามที ทีสุดท้ายเขาปลิว', 'ใช้ตอนเขาอยู่พ้นระยะหมัดนิดเดียว ร่มยาวกว่า'],
      us: ['กางร่มพรึบ ลมเป่าคนข้างหน้ากระเด็น ทะลุกัน', 'ใช้ตอนเขายืนริมขอบ หรือยืนกันอยู่'],
      uS: ['ร่มเป่าลมรอบตัวทุกทิศ คนใกล้ๆ กระเด็นหมด', 'ใช้ตอนเขาประชิดตัว หรือโดนรุม'],
      ud: ['วิ่งแทงร่มไปข้างหน้า ไกลกว่าหมัด เขาถอยกรูด', 'ใช้ตอนเขาอยู่ห่าง หรือยืนใกล้ขอบ'],
      ur: ['ขึ้นขี่ร่มไถลไปชน กดทิศเพื่อเลี้ยวได้', 'ใช้ตอนไล่คนที่วิ่งหนี'],
      uj: ['ปักร่มดิ่งลงพื้น โดนคนที่อยู่ข้างล่าง', 'ใช้ตอนโดดอยู่ใกล้ๆ ตัวเขา'],
      uf: ['กางร่มลอยลงช้าๆ เป่าคนข้างล่างซ้ำๆ กดทิศเพื่อลอยไป', 'ใช้ตอนเขาอยู่ข้างล่าง กดตีเพื่อปักร่มลงทันที'],
      up: ['ตั้งท่ารอ เขาตีมาก็หมุนร่มสวน ของที่ยิงมาเด้งกลับ', 'ใช้ตอนเขาจะตีหรือยิงใส่ รับท่าหนักประชิดตัวไม่ได้'],
      uu: ['เรียกพายุกลางสนาม ดูดทุกคนเข้าไปแล้วเหวี่ยงออก', 'ใช้ตอนเขาอยู่กลางสนาม เราก็โดนดูด ให้วิ่งออกมา'],
    },
    forms: [{ name: 'ตอนร่มเรืองแสง', how: 'กันสำเร็จครบ 3 ครั้ง', slots: { skill: 'uS' }, set(f) { f.charge = 3; } }],
    show: { ur: { gap: 4 }, uf: { gap: 1.2, me: '8-20 fwd, 8 jump, 20 skill, 24-60 fwd' }, uu: { gap: 3, me: '10 ult, 50-90 run back, 91-240 back' } },
  },
  amp: {
    rule: 'ลำโพงถือไว้ฟาดก็ได้ หรือโยนไปวางให้มันกระแทกพื้นเองเป็นจังหวะ แล้วเรียกกลับมาชนเขา',
    tips: {
      s1: ['กดรัวฟาดลำโพงสองที ทีที่สองผลักเขากระเด็น', 'ใช้ตอนยืนใกล้กัน'],
      ss: ['ยิงคลื่นเสียงพุ่งตรงไปข้างหน้า', 'ใช้ตอนเขาอยู่ไกล เขากันหรือโดดข้ามได้'],
      sh: ['ยืนอัดเสียงแล้วยิงคลื่นใหญ่ ทะลุกัน', 'ใช้ตอนเขายืนกันหรือเพิ่งล้ม ระหว่างอัดเราขยับไม่ได้'],
      st: ['โยนลำโพงไปวาง มันกระแทกพื้นเองเป็นจังหวะ', 'ใช้ตอนไม่อยากให้เขาเข้ามาตรงนั้น เราเหลือมือเปล่าแทน'],
      sd: ['ทิ้งตัวกระแทกพื้น เสียงเบสซัดคนรอบตัว ทะลุกัน', 'ใช้ตอนเขายืนกันอยู่ใกล้ๆ'],
      sp: ['ตั้งท่ารอ เขาตีมา ลำโพงหอนใส่จนคนรอบตัวมึน', 'ใช้ตอนเขาเข้ามาตี รับท่าหนักไม่ได้'],
      su: ['เล่นเบสสี่จังหวะ ใครยืนบนพื้นโดนหมดทั้งสนาม', 'ใช้ได้ทุกระยะ เขาต้องโดดให้ตรงจังหวะถึงหลบได้'],
      j1: ['กดรัวต่อยมือเปล่าสามหมัด', 'ใช้ตอนเขาหลบลำโพงมาใกล้เรา'],
      sr: ['เรียกลำโพงบินกลับมือ ใครขวางทางโดนชน', 'ใช้ตอนเขายืนอยู่ระหว่างเรากับลำโพง'],
    },
    forms: [{ name: 'ตอนวางลำโพงไว้', how: 'วิ่ง + สกิล โยนลำโพงออกไปแล้ว', set(f, o) { f.box = { st: 'set', t: 0, x: o.x + 1.3, y: 0, z: 0, vx: 0, vy: 0, vz: 0, hot: 0, hits: [] }; } }],
    show: { ss: { gap: 3.6 }, sh: { gap: 3.6, foe: '20-90 guard' }, st: { gap: 3.4, len: 190 }, sd: { gap: 1.7, foe: '10-90 guard' }, su: { gap: 3 } },
  },
  cam: {
    rule: 'ถ่ายโดนเขาแล้ว เงาของเขาจะค้างอยู่ตรงนั้น กดสกิลค้างดึงเขากลับมาที่เงาได้ ฟิล์มมีสามใบ',
    tips: {
      c1: ['กดรัวเหวี่ยงกล้องสองที ทีที่สองโดนได้ฟิล์มคืนหนึ่งใบ', 'ใช้ตอนยืนใกล้กัน หรือฟิล์มใกล้หมด'],
      cs: ['ยิงแฟลชไปไกล โดนแล้วเงาของเขาค้างอยู่ตรงนั้น', 'ใช้ตอนเขาอยู่ไกล เสียฟิล์มหนึ่งใบจากสามใบ'],
      ch: ['ดึงเขากลับไปที่เงาแล้วยืนมึน ให้เราตีต่อ', 'ใช้ตอนเงาเขาค้างอยู่ ถ้าไม่มีเงาจะได้แฟลชธรรมดา'],
      cd: ['ทิ้งป้ายรูปเราไว้แล้วไถลหนี ใครแตะป้ายโดนแฟลช', 'ใช้ตอนเขาวิ่งไล่ตาม เสียฟิล์มหนึ่งใบ'],
      cj: ['ถ่ายตัวเองทิ้งไว้กลางอากาศ ภาพอยู่ได้ 3 วินาที', 'ถ่ายเผื่อไว้ก่อนโดนตีตกขอบ เสียฟิล์มหนึ่งใบ'],
      cb: ['เราถูกดูดกลับเข้าภาพ ใครยืนใต้ภาพโดนแฟลช เงาค้าง', 'กดตอนตัวลอยหรือกำลังร่วง ถ้าเขาตีภาพขาดก็กลับไม่ได้'],
      cp: ['ตั้งท่ารอ เขาตีมาก็แฟลชรอบตัว เขามึนและเงาค้าง', 'ใช้ตอนเขาเข้ามาตี รับท่าหนักไม่ได้'],
      cu: ['ถ่ายทุกคนไว้ นับ 3 2 1 แล้วกระชากกลับมาที่เดิม', 'ใช้ตอนเขาอยู่ตรงไหนก็ได้ เขาแก้ได้ถ้ากลับไปแตะเงา'],
      cl: ['ยืนเปลี่ยนฟิล์มครึ่งวินาที ได้ฟิล์มครบสามใบ', 'ใช้ตอนเขาอยู่ไกลหรือล้มอยู่ เพราะโดนตีได้'],
    },
    more: [['สกิลซ้ำ กลางอากาศ ตอนภาพยังอยู่', 'cb', { gap: 3.4, me: '20-28 back, 20 jump, 32 skill', set(f, o) { f.snap = { x: o.x - .6, y: 1.1, z: 0, face: f.face, t: 10, len: 180 }; } }]],
    forms: [{ name: 'ตอนฟิล์มหมด', how: 'ใช้ฟิล์มครบสามใบแล้ว', slots: { skill: 'cl', hold: 'cl', rskill: 'cl', jskill: 'kick' }, set(f) { f.film = 0; } }],
    show: { cs: { gap: 3.6 }, ch: { gap: 2.4, me: '0 skill, 56-90 skill', foe: '46-60 fwd right' }, cd: { gap: 3, me: '0-10 run back, 7 skill, 14-34 back', foe: '24-80 back' }, cj: { gap: 2.4, me: '8 jump, 17 skill, 44-66 back, 84 jump, 94 skill', foe: '56-88 back' }, cl: { gap: 3.6 }, cu: { gap: 2.4, foe: '60-120 right' } },
  },
};

if (TRY_MAP === 'tall') MOVES.lp = LEAP_MOVE; // ตัวลองสนามสูงเท่านั้น
