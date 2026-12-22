// ภาพ ท่าทาง เสียง และเอฟเฟกต์ของของรุ่นใหม่ หนึ่งชิ้นหนึ่งไฟล์
import kite from './kite.view.js';
const list = [
  kite,
];
export const VIEWS = Object.fromEntries(list.map(v => [v.id, v]));
