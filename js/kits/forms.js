// ร่างใหม่ของของ: ชิ้นเดิม กติกาเดิมทุก tick แต่ภาพ ท่าทาง และเสียงอีกชุดทั้งหมด
// กติกา บอต และเกมออนไลน์ไม่รู้จักไฟล์นี้ และห้ามให้รู้จัก  ร่างเป็นแค่ "ใครแต่งแบบไหน" เหมือนหน้าตาตัวละคร
// เพิ่มร่าง = เขียน <ของ>.<ร่าง>.view.js แบบไฟล์ภาพปกติ บวก of (ของเดิม) กับ name แล้วเพิ่มสองบรรทัดนี้
import { VIEWS } from './views.js';
import flipSky from './flip.sky.view.js';
export const FORMS = Object.fromEntries([flipSky].map(v => [v.id, v]));
export const SKINS = { ...VIEWS, ...FORMS };
export const formsOf = item => Object.values(FORMS).filter(v => v.of === item);
// ค่าที่มาจากเครื่องหรือจากเพื่อน ใช้ไม่ได้ก็กลับเป็นร่างเดิม
export const skinFor = (item, form) => typeof form === 'string' && Object.hasOwn(FORMS, form) && FORMS[form].of === item ? form : item;

// ตอนนี้แต่ละที่นั่งถืออะไร ร่างไหน (main.js บอกทุกครั้งที่แต่งตัวใหม่)
let cast = [];
export const setCast = list => { cast = list; };
// ท่าหรือเหตุการณ์ของของชิ้นนี้ที่เกิดกับที่นั่ง id ใช้ร่างไหน   ถ้าเขาไม่ได้ถือเอง (เช่นรับแตะแล้วปากลับ) ใช้ร่างของเจ้าของ
export const skinOf = (item, id) => (cast[id]?.item === item ? cast[id] : cast.find(c => c.item === item))?.skin || item;
export const viewOf = (item, id) => SKINS[skinOf(item, id)];
