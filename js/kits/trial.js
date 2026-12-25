// ของที่ยังไม่ปล่อย: ไม่อยู่ในเกมเลย (หน้าเลือก ล่า เดิมพัน ออนไลน์ บอต) เว้นแต่เปิดหน้าด้วย ?try=ชื่อ ซึ่งสู้กับบอตและซ้อมได้อย่างเดียว   เทสต์กับเครื่องมือใช้ TRY=ชื่อ
// ปล่อยจริงเมื่อไร ลบชื่อออกจากที่นี่ แล้วย้ายขึ้นไปในรายการหลักของ index.js และ views.js   ไฟล์นี้ห้าม import อะไร ไม่งั้นโหลดวนกัน
export const TRIALS = ['claw', 'loong', 'post', 'bow'];
const asked = new URLSearchParams(globalThis.location?.search || '').get('try') || globalThis.process?.env?.TRY || '';
export const TRY = TRIALS.find(id => id === asked) || '';
// ทางถอยของแรงท่า (js/mana.js) หนึ่งรุ่น: ?try=nomana สู้กับบอตแบบเดิมที่สกิลไม่ใช้ขีด ออนไลน์ไม่ได้   ?try=mana ลิงก์เก่า = เกมปกติ   ไม่ต้องใช้แล้วลบ NO_MANA ทิ้ง
// TRIAL = กำลังลองอะไรอยู่สักอย่าง
export const NO_MANA = asked === 'nomana', TRY_LEAP = asked === 'leap', TRY_ODD = asked === 'odd', TRIAL = TRY || (NO_MANA || TRY_LEAP || TRY_ODD ? asked : ''); // leap = โดดซ้ำในตลาดดาดฟ้า ดู js/leap.js   odd = ของเพี้ยนสามชิ้น สู้กับบอตสองคน ดู js/odd.js
