// ของที่ยังไม่ปล่อย: ไม่อยู่ในเกมเลย (หน้าเลือก ล่า เดิมพัน ออนไลน์ บอต) เว้นแต่เปิดหน้าด้วย ?try=ชื่อ ซึ่งสู้กับบอตและซ้อมได้อย่างเดียว   เทสต์กับเครื่องมือใช้ TRY=ชื่อ
// ปล่อยจริงเมื่อไร ลบชื่อออกจากที่นี่ แล้วย้ายขึ้นไปในรายการหลักของ index.js และ views.js   ไฟล์นี้ห้าม import อะไร ไม่งั้นโหลดวนกัน
export const TRIALS = ['claw', 'loong', 'fur'];
const asked = new URLSearchParams(globalThis.location?.search || '').get('try') || globalThis.process?.env?.TRY || '';
export const TRY = TRIALS.find(id => id === asked) || '';
// กติกาลอง: ?try=mana สู้กับบอต 2-4 คน ของชิ้นไหนก็ได้ที่มี สกิลใช้ขีด ดู js/mana.js
// TRIAL = กำลังลองอะไรอยู่สักอย่าง
export const TRY_MANA = asked === 'mana', TRY_LEAP = asked === 'leap', TRIAL = TRY || (TRY_MANA ? 'mana' : TRY_LEAP ? 'leap' : ''); // leap = โดดซ้ำในตลาดดาดฟ้า ดู js/leap.js
