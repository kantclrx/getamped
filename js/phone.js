// ข้อจำกัดของ iPhone และเบราว์เซอร์ในแอปแชต รวมไว้ที่เดียว   เครื่องอื่นได้ค่าว่างทั้งหมด หน้าตาจึงเหมือนเดิม
//   iphone = เว็บขอเต็มจอไม่ได้   home = เปิดจากไอคอนหน้าจอโฮม   app = อยู่ในเบราว์เซอร์ของแอปไหน   touchy = นิ้วลากจากขอบจอแล้วย้อนหน้าได้ (Safari ทุกเครื่องที่แตะได้)
export function phone(n = navigator, d = document, w = window) {
  const u = n.userAgent || '', iphone = /iPhone|iPod/.test(u) || (/Macintosh/.test(u) && n.maxTouchPoints > 1 && !d.fullscreenEnabled); // ขอเว็บแบบคอม iPhone จะบอกว่าเป็นแมค
  return { iphone, home: iphone && n.standalone === true, app: / Line\//.test(u) ? 'LINE' : /Instagram/.test(u) ? 'Instagram' : /FBA[NV]|FB_IAB/.test(u) ? 'Facebook' : '', touchy: 'ongesturestart' in w };
}
const HOME = 'กดแชร์ แล้วเลือก "เพิ่มไปยังหน้าจอโฮม"';
export const fullTip = p => p.home ? 'เปิดจากหน้าจอโฮมแล้ว ไม่มีแถบเบราว์เซอร์' : `iPhone ไม่ให้เว็บเต็มจอ ${p.app ? `เปิดลิงก์นี้ใน Safari ก่อน (เมนูของ ${p.app}) แล้ว` : 'ใน Safari '}${HOME} เปิดจากไอคอนนั้นจะไม่มีแถบบัง`;
// Safari ลบข้อมูลของเว็บที่ไม่ได้แตะครบ 7 วันที่ใช้ Safari ยกเว้นเว็บที่เปิดจากหน้าจอโฮม   ที่เก็บของสองที่นี้แยกกัน จึงต้องย้ายด้วยรหัส
export const keepTip = p => p.home ? 'ของที่ล่าในไอคอนนี้แยกจากใน Safari ย้ายข้ามกันด้วยรหัสได้' : `iPhone อาจลบของที่ล่าได้ ถ้าไม่ได้เข้าเกมเกิน 7 วัน กันหายได้สองทาง: สร้างรหัสเก็บไว้ในแชตของตัวเอง หรือ${p.app ? 'เปิดใน Safari ' : ''}${HOME} แล้ววางรหัสในนั้น (ของไม่ย้ายไปเอง)`;
