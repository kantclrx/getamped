// รายการท่าและของทั้งหมด เวลาเป็น tick (60 = 1 วินาที)
// kind: light = กันได้ / skill = ทำลายกัน   from-to = ช่วงที่โดนได้   next = ต่อท่าได้เมื่อโดน   len = จบท่า
// lv: 1 เบา 2 กลาง 3 หนัก (มี impact frame)   shape: front (หมัด) cone (พัด) round (รอบตัว)
import { KITS } from './kits/index.js';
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
  u1: { ...L, name: 'ฟาดร่ม', from: 9, to: 12, next: 18, len: 34, dmg: 6, reach: 1.95, side: 1.1, step: 2.8, push: 4, stun: 28, react: 'headR', chain: 'u2' },
  u2: { ...L, name: 'ฟาดร่ม', sub: 1, from: 9, to: 12, next: 19, len: 36, dmg: 5, reach: 1.9, side: 1.1, step: 3, push: 4, stun: 31, react: 'headL', chain: 'u3' },
  u3: { ...L, name: 'ฟาดเสยร่ม', sub: 1, from: 12, to: 15, next: 99, len: 44, dmg: 7, lv: 2, reach: 1.95, side: 1, step: 3.4, push: 5, up: 8, react: 'launch' },
  us: { ...S, name: 'กางร่มเป่า', from: 27, to: 31, next: 99, len: 54, dmg: 9, shape: 'cone', reach: 3.9, ang: .75, push: 11.5, up: 2.6, react: 'blast', wind: 1 },
  uS: { ...S, name: 'เป่ารอบตัว', sub: 1, lv: 3, from: 20, to: 24, next: 99, len: 50, dmg: 11, shape: 'round', reach: 3.7, push: 14, up: 4.5, react: 'blast', wind: 2 },
  ud: { ...L, name: 'แทงร่มพุ่ง', from: 9, to: 16, next: 99, len: 42, dmg: 8, lv: 2, reach: 2.05, step: 10.5, push: 8, up: 3.6, react: 'blast' },
  ur: { ...S, name: 'ขี่ร่มไถล', from: 12, to: 50, next: 99, len: 66, dmg: 8, reach: .95, side: .9, push: 9, up: 7, react: 'launch', ride: 9.5 },
  uj: { ...L, name: 'ปักร่ม', air: 1, from: 10, to: 60, next: 99, len: 90, dmg: 9, lv: 2, shape: 'round', reach: 1.6, push: 6, up: 6, react: 'launch', drop: 1, land: 25 },
  uf: { ...S, name: 'ลอยตัวเป่าลม', air: 1, from: 12, to: 70, next: 99, len: 74, dmg: 3, lv: 1, shape: 'round', reach: 1.7, push: 7, stun: 18, react: 'gut', float: 1, multi: 18, land: 8 },
  up: { ...L, name: 'หมุนร่มสวน', parry: { win: 18, to: 'up2' }, len: 40 },
  up2: { ...L, name: 'หมุนร่มสวน', sub: 1, lv: 2, from: 5, to: 12, next: 99, len: 30, dmg: 9, shape: 'round', reach: 2.1, step: 2, push: 11, up: 4, react: 'blast', wind: 2 },
  uu: { ...S, name: 'พายุกลางสนาม', lv: 3, from: 28, to: 28, next: 99, len: 48, dmg: 0, ult: 'storm' },

  // ลำโพงระเบิดเบส: สายจังหวะ ยิงคลื่นได้ และทิ้งลำโพงไว้ในสนามได้
  // shot = ยิงคลื่นออกไป (v เร็ว, len อยู่นานกี่ tick, r กว้าง, over = กระโดดสูงเท่านี้ถึงพ้น)
  s1: { ...L, name: 'ฟาดกล่อง', from: 8, to: 11, next: 17, len: 34, dmg: 5, reach: 1.5, side: .95, step: 2.6, push: 3.6, stun: 29, react: 'headR', chain: 's2' },
  s2: { ...L, name: 'ผลักด้วยกล่อง', sub: 1, from: 10, to: 13, next: 99, len: 42, dmg: 6, lv: 2, reach: 1.55, step: 3.2, push: 10, up: 3.6, react: 'blast' },
  ss: { ...L, name: 'ยิงเบส', lv: 2, from: 17, to: 17, next: 99, len: 40, dmg: 7, push: 6, stun: 23, react: 'gut', shot: { v: 13, len: 32, r: .65, grow: .35, over: .55 }, hold: 'sh' },
  sh: { ...S, name: 'อัดเบสเต็มลำ', lv: 3, from: 46, to: 46, next: 99, len: 78, dmg: 12, push: 12, up: 4.2, react: 'blast', shot: { v: 11.5, len: 44, r: 1.05, grow: .5, over: .95, pierce: 1 } },
  st: { ...S, name: 'ทิ้งลำโพง', from: 13, to: 13, next: 99, len: 38, dmg: 5, push: 4, up: 5, react: 'launch', toss: 1 },
  sr: { ...L, name: 'เรียกลำโพงกลับ', lv: 2, from: 9, to: 9, next: 99, len: 38, dmg: 9, push: 7, up: 6, react: 'launch', recall: 1 },
  sz: { ...L, name: 'ลำโพงกระแทกจังหวะ', sub: 1, dmg: 7, push: 2.5, up: 6.4, react: 'launch' },
  sd: { ...S, name: 'ดรอปเบส', air: 1, from: 11, to: 60, next: 99, len: 90, dmg: 10, shape: 'round', reach: 2.0, push: 7, up: 7, react: 'launch', drop: 1, land: 28 },
  sp: { ...L, name: 'เสียงหอนสวน', parry: { win: 17, to: 'sp2' }, len: 40 },
  sp2: { ...L, name: 'เสียงหอนสวน', sub: 1, lv: 2, from: 5, to: 9, next: 99, len: 32, dmg: 6, shape: 'round', reach: 2.0, push: 3, stun: 34, react: 'spin' },
  su: { ...S, name: 'คอนเสิร์ตเบส', lv: 3, from: 28, to: 28, next: 99, len: 48, dmg: 0, ult: 'beat' },
  sb: { ...S, name: 'คอนเสิร์ตเบส', sub: 1, dmg: 8, push: 4, up: 8, react: 'launch' },
  sB: { ...S, name: 'คอนเสิร์ตเบส', sub: 1, lv: 3, dmg: 12, push: 8, up: 9, react: 'launch' },
  // กล้องหยุดเงา: สายไกล แฟลชโดนแล้วเงาค้างอยู่ตรงนั้น ดึงเจ้าตัวกลับไปที่เงาได้ แต่ฟิล์มมีจำกัด
  // flash = แสงพุ่งตรงถึงทันที (w กว้างตอนต้น k บานออกต่อเมตร over = กระโดดสูงเท่านี้ถึงพ้น)   shade = เงาค้างกี่ tick
  c1: { ...L, name: 'เหวี่ยงกล้อง', from: 8, to: 11, next: 16, len: 33, dmg: 5, reach: 1.5, side: 1, step: 3, push: 3, stun: 28, react: 'headR', chain: 'c2' },
  c2: { ...L, name: 'กรอฟิล์มกระแทก', sub: 1, from: 10, to: 13, next: 99, len: 42, dmg: 5, lv: 2, reach: 1.5, step: 3.2, push: 10, up: 3.4, react: 'blast', film: 1 },
  cs: { ...L, name: 'แฟลชหยุดเงา', lv: 2, from: 22, to: 22, next: 99, len: 44, dmg: 11, push: 6, stun: 27, react: 'headL', flash: { len: 6.8, w: .34, k: .06, over: .5 }, shade: 240, hold: 'ch' },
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
for (const k in MOVES) MOVES[k].id = k;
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
