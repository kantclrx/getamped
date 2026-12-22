// กติกาของของรุ่นใหม่ หนึ่งชิ้นหนึ่งไฟล์ (วิธีเขียนอยู่ใน docs/kits.md) เพิ่มของ = เพิ่มสองบรรทัดนี้ และอีกสองบรรทัดใน views.js
// ไฟล์ในกลุ่มนี้ห้าม import อะไรที่เกี่ยวกับภาพ และห้ามใช้ Math ตรงๆ ให้ใช้ S.Math
import kite from './kite.js';
import seal from './seal.js';
const list = [
  kite,
  seal,
];
export const KITS = Object.fromEntries(list.map(k => [k.id, k]));
