// สนามสู้ปกติสำหรับเครื่องมือวัดทุกตัว: ลานกลม เปิดของตก เหมือนที่คนเล่นจริง
// DROPS=off ปิดของตก (ล่า เดิมพัน ปลุกพลัง ฝึก ปิดอยู่)   MAP=wide เปลี่ยนฉาก
import { createWorld } from '../js/sim.js';
export const DROPS = process.env.DROPS !== 'off', MAP = process.env.MAP || 'ring', WHERE = `ฉาก ${MAP} ของตก${DROPS ? 'เปิด' : 'ปิด'}`;
export const arena = o => createWorld({ map: MAP, drops: DROPS, salt: o.seed, ...o });
