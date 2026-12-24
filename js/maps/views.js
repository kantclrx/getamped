// ภาพเฉพาะของแต่ละฉาก โหลดตอนเล่นฉากนั้นครั้งแรก ลานปกติจึงไม่หนักขึ้น   พื้นที่เหยียบได้ไม่ต้องวาดเอง ground.view.js วาดให้จากแผ่นชุดเดียวกับกติกา
// ไฟล์ภาพส่งออก class View { constructor(V)  on(e, w)  update(w, prev, a, time, dt, seen, C)  show(bool)  lift = 0  back = 0 }
//   V = { scene, zones, calm } + เครื่องมือชุดเดียวกับภาพของแต่ละชิ้น (fx snd cam tag call shake flash ...)   prev = ภาพโลก tick ก่อน: ตำแหน่งคนตามลำดับ, prev.land = แผ่นพื้น, prev.mem = ความจำของฉาก
//   a = อยู่ระหว่างสอง tick แค่ไหน 0-1   lift back = ให้กล้องยกขึ้นและถอยหลังอีกกี่เมตร
import { TRY_MAP } from '../kits/trial.js';
export const MAP_VIEWS = { cat: () => import('./cat.view.js'), pizza: () => import('./pizza.view.js'), wall: () => import('./wall.view.js'), tall: () => import('./tall.view.js') };
if (TRY_MAP) MAP_VIEWS[TRY_MAP]?.().catch(() => {}); // ตัวลอง: โหลดรอไว้ตั้งแต่หน้าแรก กดสู้แล้วเห็นฉากทันที
