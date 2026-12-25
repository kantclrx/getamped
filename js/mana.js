// แรงท่า ใช้ทุกโหมด: สกิลใช้ขีด ตีโดนกับกันได้เติมขีด   w.mana ไม่มี (?try=nomana) = ไม่มีอะไรในไฟล์นี้ทำงาน
// f.mp = หน่วยย่อย หนึ่งขีด = PIP   f.pl = ท่าที่ออกอยู่มาจากปุ่มตีไหม   ปรับเลขทั้งหมดที่นี่ ชิ้นไหนอยากต่างใส่ mana: { ... } ในไฟล์ของชิ้นนั้น หรือ OWN ข้างล่างสำหรับสี่ชิ้นแรก
export const PIP = 600;
export const MANA = {
  cap: 5, start: 3,               // เต็มกี่ขีด เริ่มยกกี่ขีด
  soft: 2, slow: 150,             // อยู่เฉยๆ เติมเองถึงแค่ soft ขีด ขีดละ slow tick
  hit: .5, block: .25, parry: .5, // ตีธรรมดาโดน / กันได้ / ปัดได้ ได้กี่ขีด
  tap: 1, combo: 2, more: 1,      // แตะสกิล / วิ่ง โดด กัน + สกิล / ค้างต่อจากแตะ จ่ายเพิ่ม
};
// cost: { ท่า: กี่ขีด } ใช้แทนราคาปกติ   ใส่เฉพาะท่าที่มีขีดจำกัดของตัวเองอยู่แล้ว หรือเป็นการกดครั้งที่สองของของที่ปล่อยไปแล้ว
export const OWN = {
  glove: { cost: { gx: 0, gk: 0 } },
  umb: { cost: { uS: 0 } },                   // จ่ายด้วยการกันสามครั้งแล้ว
  amp: { soft: 3, slow: 100, hit: .75, more: 0, cost: { sr: 0, sd: 1 } }, // ยืนอัดเสียงนิ่งๆ เสี่ยงพอแล้ว ไม่เก็บเพิ่ม   ทิ้งลำโพงต้องแพงเต็ม เพราะเรียกกลับฟรี ไม่งั้นทิ้งกับเรียกสลับกันรัวได้
  cam: { cost: { cl: 0, cb: 0, cs: 0, cd: 0, cj: 0 } }, // ท่าที่ใช้ฟิล์มจ่ายด้วยฟิล์มแล้ว ขีดใช้กับดึงเงาและสวนหนัก
};
let KITS = {}; export const know = k => { KITS = k; };
const own = f => KITS[f.item]?.mana || OWN[f.item] || {}, num = (f, k) => own(f)[k] ?? MANA[k];
export const capOf = f => num(f, 'cap'), pips = f => Math.floor(f.mp / PIP);
export const fill = f => { f.mp = num(f, 'start') * PIP; f.pl = 0; };
export const brim = f => { f.mp = capOf(f) * PIP; }; // เติมเต็ม: ฉากสาธิตกับบทฝึก
export function rest(f) { const top = num(f, 'soft') * PIP; if (f.mp < top) f.mp = Math.min(top, f.mp + Math.round(PIP / num(f, 'slow'))); }
export const earn = (f, why) => { f.mp = Math.min(num(f, 'cap') * PIP, f.mp + Math.round(num(f, why) * PIP)); };
// ให้ (n บวก) หรือเอา (n ลบ) ขีดของใครก็ได้ เศษขีดก็ได้ ไม่เกินเต็ม ไม่ต่ำกว่าศูนย์   คืนจำนวนที่ขยับจริง 0 = ปิดระบบอยู่หรือไม่มีให้ขยับ
export function give(w, f, n) { if (!w.mana || f.out) return 0; const was = f.mp; f.mp = Math.max(0, Math.min(Math.max(was, capOf(f) * PIP), was + Math.round(n * PIP))); return (f.mp - was) / PIP; }
// ท่านี้กดจากปุ่มสกิลแบบไหน (skill rskill jskill gskill more) ราคากี่ขีด   สกิลที่ตอนนี้กลายเป็นท่าตีธรรมดา ไม่คิด
export function price(f, id, how, s) {
  const c = own(f).cost?.[id]; if (c !== undefined) return c; if (id === s.atk || id === s.jatk || id === s.gatk || id === 'kick') return 0;
  return how === 'more' ? num(f, 'more') : how === 'skill' ? num(f, 'tap') : num(f, 'combo');
}
