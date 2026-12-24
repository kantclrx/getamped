// ร่างใหม่ของของ: ชิ้นเดิม กติกาเดิมทุก tick แต่ภาพ ท่าทาง และเสียงอีกชุดทั้งหมด
// กติกา บอต และเกมออนไลน์ไม่รู้จักไฟล์นี้ และห้ามให้รู้จัก  ร่างเป็นแค่ "ใครแต่งแบบไหน" เหมือนหน้าตาตัวละคร
// เพิ่มร่าง = เขียน <ของ>.<ร่าง>.view.js แบบไฟล์ภาพปกติ บวก of (ของเดิม) กับ name แล้วเพิ่มสองบรรทัดนี้
import { VIEWS } from './views.js';
import flipSky from './flip.sky.view.js'; import gloveFrog from './glove.frog.view.js'; import kiteWake from './kite.wake.view.js'; import soulWake from './soul.wake.view.js';
export const FORMS = Object.fromEntries([flipSky, gloveFrog, kiteWake, soulWake].map(v => [v.id, v]));
export const SKINS = { ...VIEWS, ...FORMS };
// ร่างตื่น = ไฟล์ <ของ>.wake.view.js รหัส <ของ>_wake   ต้องล้มจอมโจรตัวจริงก่อนถึงใส่ได้ (ดู chase.js) จึงไม่อยู่ใน formsOf   ชิ้นที่ยังไม่มีร่างนี้เกมไม่ชวนเสี่ยง
const WAKE = /_wake$/;
export const wakeOf = item => FORMS[item + '_wake'];
export const isWake = form => WAKE.test(form);
export const formsOf = item => Object.values(FORMS).filter(v => v.of === item && !isWake(v.id));
// ค่าที่มาจากเครื่องหรือจากเพื่อน ใช้ไม่ได้ก็กลับเป็นร่างเดิม
export const skinFor = (item, form) => typeof form === 'string' && Object.hasOwn(FORMS, form) && FORMS[form].of === item ? form : item;

// ตอนนี้แต่ละที่นั่งถืออะไร ร่างไหน (main.js บอกทุกครั้งที่แต่งตัวใหม่)
let cast = [];
export const setCast = list => { cast = list; };
export const wears = id => cast[id]?.skin; // ที่นั่งนี้ใส่ร่างไหน
// ท่าหรือเหตุการณ์ของของชิ้นนี้ที่เกิดกับที่นั่ง id ใช้ร่างไหน   ถ้าเขาไม่ได้ถือเอง (เช่นรับแตะแล้วปากลับ) ใช้ร่างของเจ้าของ
export const skinOf = (item, id) => (cast[id]?.item === item ? cast[id] : cast.find(c => c.item === item))?.skin || item;
export const viewOf = (item, id) => SKINS[skinOf(item, id)];

// ของรุ่นแรก (เช่น นวม) ไม่มีไฟล์ภาพ ภาพเดิมอยู่ใน main fx zones ท่าของมันก็ไม่บอกว่าเป็นของชิ้นไหน จึงถามจากคนที่ใช้ท่าแทน
// ร่างเดิม = ไม่ได้อะไรกลับไป ทุกอย่างวาดแบบเดิม
export const formBy = id => { const v = FORMS[cast[id]?.skin]; return v && !VIEWS[v.of] ? v : undefined; };
export const moveView = (m, id) => m?.kit ? viewOf(m.kit, id) : formBy(id);
// เหตุการณ์กลาง (swap ballswap gates ...) เป็นเรื่องของใคร   ที่ไม่มี id บอกไว้ ดูจากที่ที่มันเกิด
const far = (f, e) => f.st === 'atk' && ['gr', 'gh', 'gk'].includes(f.move) ? Math.min(Math.hypot(f.x - e.x, f.z - e.z), Math.hypot((f.tx ?? 99) - e.x, (f.tz ?? 99) - e.z)) : 9, at = (e, w) => { const f = w.f.reduce((a, b) => far(b, e) < far(a, e) ? b : a); return far(f, e) < 2 ? f.id : -1; }, OF = { swap: e => e.a, parry: e => e.to, gates: (e, w) => w.gates?.by, port: (e, w) => w.gates?.by, rift: at, fizz: at };
export const eventForm = (e, w) => { const i = cast.some((c, i) => formBy(i)) ? (OF[e.type] || (e => e.id))(e, w) : -1, v = formBy(i); return v?.on?.[e.type] && ((V, e) => v.on[e.type](V, e, i)); };
