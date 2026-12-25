// กล้องนิ่ง: ไม่ขยับเลยจนกว่าจะจำเป็น แล้วเลื่อนครั้งเดียวไปที่ใหม่อย่างนุ่ม (เพื่อนเล่นแล้วมึนหัวกับกล้องเดิมที่หมุนตาม ซูมเข้าออก และลอยตามทุกโดด)
// ไฟล์นี้ไม่รู้จักจอหรือ three.js รับตำแหน่งคน คืนจุดที่มองกับระยะ จึงทดสอบใน node ได้
const HALF = Math.tan(20 * Math.PI / 180), len = Math.hypot, near = (a, b, t) => a + (b - a) * t;
export const PITCH = .46; // สู้สองคน: กล้องอยู่สูงเท่านี้ต่อระยะหนึ่งเมตร ไม่เปลี่ยนตามซูม ขอบฟ้าจึงไม่ขยับ
// กรอบของคนสู้สองคน: กว้างสุดกี่ส่วนของครึ่งจอ บนสุด ล่างสุด   แนวตั้งปุ่มกินครึ่งล่างไปมาก จึงกันด้านล่างมากกว่า
const BOX = wide => wide ? { x: .76, up: .74, dn: .62 } : { x: .80, up: .60, dn: .42 };
// [แนวนอน, แนวตั้ง]   near = ใกล้สุดกี่เมตร   slack = เผื่อที่ว่างตอนย้าย   roomy/wait = กว้างเกินกี่เท่านานกี่วินาทีถึงซูมเข้า
// go rush = เลื่อนไวแค่ไหน ปกติ/มีคนกำลังหลุดจอ   out in = ซูมออก/เข้าไวแค่ไหน
export const LAW = { near: [5.8, 10.5], slack: [1.08, 1.15], roomy: [1.35, 1.35], wait: 1.4, go: 2.8, rush: 7, out: 2.6, in: 1 };
// 3-8 คน: จอดจนกว่าคนที่ต้องเห็นจะหลุดกรอบจริง (Crew.holds) ไม่ใช่แค่ตัวเขาขยับ   ย้ายช้ากว่าสู้สองคนนิดหนึ่ง
export const MANY = { ...LAW, slack: [1.05, 1.05], roomy: [1.35, 1.45], go: 2.5 }, CROWD = { ...MANY, roomy: [1.35, 1.35] }; // CROWD = 5 คนขึ้นไป
// โหมดภาพนิ่ง: แนวนอนเห็นเกือบทั้งลาน กล้องแทบไม่ต้องขยับเลย   แนวตั้งเห็นทั้งลานแล้วตัวจะเล็กเหลือ 33 พิกเซล จึงถอยแค่พอให้ขยับน้อยครั้ง
export const CALM = { near: [12, 21], slack: [1.05, 1.1], roomy: [9, 9], wait: 9, go: 1.9, rush: 4, out: 1.7, in: .7 };
// ต้องถอยอย่างน้อยเท่าไร คน pts ถึงอยู่ในกรอบ เมื่อกล้องมองที่ at   โดดธรรมดาไม่นับ ลอยสูงนับแค่บางส่วน
export function need(at, pts, aspect, tight = 1, low = false) {
  const n = len(PITCH, 1), by = PITCH / n, bz = 1 / n, tx = HALF * aspect, b = BOX(aspect > 1), dn = low ? .9 : b.dn; let L = 0;
  for (const p of pts) { const y0 = p.y > 0 ? Math.max(0, p.y - 1.4) * .6 : p.y; for (const h of [0, 1.9]) { const y = y0 + h - at.y, z = p.z - at.z, B = y * by + z * bz, U = y * bz - z * by; L = Math.max(L, B + (Math.abs(p.x - at.x) + .4) / (tx * b.x * tight), B + (U > 0 ? U / (HALF * b.up * tight) : -U / (HALF * dn * tight))); } }
  return L * bz;
}
export const AIM = 1.05; // กล้องมองสูงจากพื้นเท่านี้เสมอ
// สองคน: จุดมองกับระยะที่พอดี มีที่เหลือรอบตัวให้ขยับโดยกล้องไม่ต้องตาม
export function pair(pts, aspect, law = LAW) { const at = { x: (pts[0].x + pts[1].x) / 2, y: AIM, z: (pts[0].z + pts[1].z) / 2 }; return { at, dist: Math.max(law.near[+(aspect <= 1)], need(at, pts, aspect)) }; }

// ท่าที่พาคนไปไกลทางหน้าจอ (รถเมล์เที่ยวสุดท้าย): ถอยให้เห็นครบต้องถอยสิบกว่าเมตร จึงเลื่อนจุดมองเข้าหาคนหน้าสุดแทน เท่าที่พอให้ยังอยู่ในจอ   set = ที่จอดอยู่ (z กับระยะ d) เลื่อนจากตรงนั้นน้อยที่สุด พอแล้วก็ไม่ซูม
export function lean(pts, aspect, set) {
  const at = { x: (pts[0].x + pts[1].x) / 2, y: AIM, z: (pts[0].z + pts[1].z) / 2 }, far = Math.max(pts[0].z, pts[1].z), z0 = Math.min(set.z, far); let best = 1e9;
  for (let i = 0; i <= 40; i++) { const z = z0 + (far - z0) * i / 40, d = need({ ...at, z }, pts, aspect, 1, true); if (d < best - .02) { best = d; at.z = z; } if (d <= set.d * .96) break; }
  return { at, dist: best };
}

// ตัวหน่วง: จำที่จอดของกล้องไว้ แล้วตัดสินว่าต้องย้ายที่จอดไหม   ค่าที่ใช้จริงไหลไปหาที่จอดโดยไม่มีกระตุกหัวท้าย
export class Steady {
  constructor() { this.cut(); }
  cut() { this.set = null; this.loose = 0; this.v = { x: 0, y: 0, z: 0, d: 0 }; } // ฉากใหม่ = ตัดภาพ ไม่ต้องไหลมา
  // want = จุดกับระยะที่พอดีตอนนี้   short(at) = ถ้ามองที่ at ต้องถอยอย่างน้อยเท่าไร   law = LAW หรือ CALM   rush = มีคนกำลังหลุดจอ   cap = เลื่อนเร็วสุดกี่เมตรต่อวินาที (มีคนหายตัวไปโผล่ไกลๆ เลื่อนเสมอกันทั้งทาง ไม่พุ่ง) 0 = ไม่จำกัด
  step(dt, want, short, { law = LAW, tall = false, rush = false, slack = law.slack[+tall], still = false, cap = 0 } = {}) {
    let s = this.set; if (!s) { s = this.set = { ...want.at, d: want.dist * slack }; this.now = { ...s }; return this.now; }
    const must = short(s), wide = must > s.d, roomy = s.d > want.dist * law.roomy[+tall]; this.loose = roomy && !still ? this.loose + dt : 0;
    if (wide) { // หลุดกรอบ: ย้ายที่จอดไปกลางคู่ ถอยเท่าที่ต้องถอย   ระยะเดิมพอถ้าแค่เลื่อน ก็ไม่ซูม
      s.x = want.at.x; s.z = want.at.z; if (want.dist > s.d * .97) s.d = want.dist * slack;
    } else if (this.loose > law.wait) { s.x = want.at.x; s.z = want.at.z; s.d = want.dist * slack; this.loose = 0; }
    s.y = want.at.y; const n = this.now, soft = (k, to, w) => { const a = w * w * (to - n[k]) - 2 * w * this.v[k]; this.v[k] += a * dt; if (cap) { const c = k === 'd' ? cap * 2 : cap; this.v[k] = Math.max(-c, Math.min(c, this.v[k])); } n[k] += this.v[k] * dt; };
    // สปริงหน่วงพอดี: ออกตัวและจอดนุ่ม   คนใกล้หลุดจอถึงยอมเร็ว   ซูมเข้าช้ากว่าออกเสมอ
    const h = Math.max(1, Math.ceil(dt * 120)), w = rush ? law.rush : law.go, wd = s.d < n.d ? law.in : rush ? law.rush * .85 : law.out; dt /= h;
    for (let i = 0; i < h; i++) { soft('x', s.x, w); soft('z', s.z, w); soft('y', s.y, 2); soft('d', s.d, wd); }
    return n;
  }
}

// จังหวะภาพแวบทั้งจอ: หมัดหนักธรรมดาห่างกันอย่างน้อย 1.5 วินาที   น็อกกับอัลติถี่กว่าได้ แต่ไม่เกินสองครั้งในหนึ่งวินาที   ไม่มีขาวสลับดำ
export class Blink { constructor() { this.at = []; } ask(now, big) { this.at = this.at.filter(t => now - t < 1500 && now >= t); const last = this.at.at(-1) ?? -1e9; if (big ? now - last < 450 || this.at.filter(t => now - t < 1000).length > 1 : now - last < 1500) return false; this.at.push(now); return true; } }
