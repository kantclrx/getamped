// ของที่ยังไม่ปล่อย: ไม่อยู่ในเกมเลย (หน้าเลือก ล่า เดิมพัน ออนไลน์ บอต) เว้นแต่เปิดหน้าด้วย ?try=ชื่อ ซึ่งสู้กับบอตและซ้อมได้อย่างเดียว   เทสต์กับเครื่องมือใช้ TRY=ชื่อ
// ปล่อยจริงเมื่อไร ลบชื่อออกจากที่นี่ แล้วย้ายขึ้นไปในรายการหลักของ index.js และ views.js   ไฟล์นี้ห้าม import อะไร ไม่งั้นโหลดวนกัน
export const TRIALS = ['claw', 'loong', 'fur'];
const asked = new URLSearchParams(globalThis.location?.search || '').get('try') || globalThis.process?.env?.TRY || '';
export const TRY = TRIALS.find(id => id === asked) || '';
// ทางถอยของแรงท่า (js/mana.js) หนึ่งรุ่น: ?try=nomana สู้กับบอตแบบเดิมที่สกิลไม่ใช้ขีด ออนไลน์ไม่ได้   ?try=mana ลิงก์เก่า = เกมปกติ   ไม่ต้องใช้แล้วลบ NO_MANA ทิ้ง
// ฉากลอง: ?try=wall สู้กับบอตในฉากนั้นอย่างเดียว ใช้ได้แค่ของสี่ชิ้นแรก   TRIAL = กำลังลองอะไรอยู่สักอย่าง
export const TRIAL_MAPS = ['wall', 'tall'], TRY_MAP = TRIAL_MAPS.find(id => id === asked) || '', NO_MANA = asked === 'nomana', TRIAL = TRY || TRY_MAP || (NO_MANA ? asked : ''), FOUR = ['glove', 'umb', 'amp', 'cam'];
