// ตัวลอง: ลานกว้างมีความสูง เปิดด้วย ?try=tall เท่านั้น   ไฟล์นี้มีแค่ผัง กติกาความสูงกับการเคลื่อนไหวอยู่ใน js/height.js
// กล้องมองจากด้านหน้า (z บวก) ที่สูงจึงอยู่ด้านหลังทั้งหมด ไม่มีอะไรบังคนที่สู้อยู่ข้างหน้า
//   ซ้ายขวาเปิด = ตกได้   หลังเป็นกำแพง หน้าเป็นราวเตี้ย = ตกไม่ได้   ช่วงท้ายปีกซ้ายขวาร่วงไปทั้งแถบ เหลือกลาง
import { DMath } from '../dmath.js'; import { THINGS } from '../drops.js'; const { max } = DMath, HZ = 60;
export const HALF = [17, 6.75], MID = -2.25, WING = 7, DROP = 45 * HZ, WARN = 5 * HZ, LAST = 5; // ครึ่งกว้างครึ่งลึก กลางลานอยู่ z ไหน (หลังสุด -9 หน้าสุด 4.5)   ปีกเริ่มที่ x เท่าไร   ร่วงวินาทีไหน เตือนก่อนกี่ tick   ตอนจบเหลือครึ่งกว้างเท่าไร
export const STEP = .5; // สูงต่างกันไม่เกินนี้ วิ่งขึ้นได้เลย
// [ซ้าย, ขวา, หลัง, หน้า, สูง, สี]   part = อยู่บนปีกไหน (-1 ซ้าย 0 กลาง 1 ขวา)
const b = (x0, x1, z0, z1, y, part) => ({ x0, x1, z0, z1, y, part });
export const BLOCKS = [
  b(-15, -5, -9, -3, 1.8, -1), b(5, 15, -9, -3, 1.8, 1), b(-5, 5, -9, -4.4, 3.6, 0),                         // สองข้างชั้นกลาง ตรงกลางชั้นบนสุด
  b(-11.4, -8, -3, -2, 1.35, -1), b(-11.4, -8, -2, -1, .9, -1), b(-11.4, -8, -1, 0, .45, -1),            // บันไดซ้าย
  b(8, 11.4, -3, -2, 1.35, 1), b(8, 11.4, -2, -1, .9, 1), b(8, 11.4, -1, 0, .45, 1),                     // บันไดขวา
];
// ชิ้นที่พังได้: เป็นส่วนหนึ่งของกำแพงกับหน้าร้านที่มีอยู่แล้ว ไม่มีแผ่นลอยๆ กลางลาน   [ซ้าย, ขวา, หลัง, หน้า, ล่าง, บน]   n = หันหน้าไปทางไหน   โดนครั้งแรกร้าว ครั้งที่สองพัง
const piece = (kind, x0, x1, z0, z1, y0, y1, nx = 0, nz = 1) => ({ kind, x0, x1, z0, z1, y0, y1, nx, nz });
export const PIECES = [
  piece('sign', -13.6, -7.4, -9.4, -9, 1.8, 5), piece('sign', -3.4, 3.4, -9.4, -9, 3.6, 7), piece('sign', 6.6, 11.6, -9.4, -9, 1.8, 5), // ป้ายไฟบนกำแพงหลัง
  piece('stall', -7.8, -5.1, -3.3, -3, 0, 1.8), piece('stall', 5.1, 7.8, -3.3, -3, 0, 1.8),                                         // หน้าร้านใต้ชั้นกลาง
  piece('door', -2, 2, -4.7, -4.4, 0, 3), piece('tank', 12.5, 14.6, -8.8, -7, 1.8, 5),                                                   // ประตูม้วนของตึกกลาง   ถังน้ำบนขา
];
export const FLOOD = 75; // น้ำจากถังไหลกี่ tick
const gone = (o, t) => o.part !== 0 && t >= DROP;
// พื้นตรงนี้สูงกี่เมตร (ไม่นับว่ามีพื้นไหม อันนั้น maps.js ตอบ)   pad = กินขอบเข้ามา ใช้ตอนถามว่าทั้งตัวพ้นขอบหรือยัง
export const high = (x, z, t = 0, pad = 0) => { let y = 0; for (const o of t > END ? standing(t) : BLOCKS) if (!gone(o, t) && x > o.x0 + pad && x < o.x1 - pad && z > o.z0 + pad && z < o.z1 - pad) y = max(y, o.y); return y; };
// เลย 75 วิแล้วยังไม่จบ: พื้นกับตึกกลางบีบเข้าหากัน วิ่งวนหนีไปเรื่อยๆ ไม่ได้
export const END = 75 * HZ, THIN = 1.4; export const half = t => t > END ? LAST - (LAST - THIN) * DMath.min(1, (t - END) / (20 * HZ)) : LAST;
export const standing = t => { const l = BLOCKS.filter(o => !gone(o, t)); if (t <= END) return l; const k = half(t); return l.map(o => ({ ...o, x0: max(o.x0, -k), x1: DMath.min(o.x1, k) })); };
// ก่อนปีกร่วง พื้นเป็นแผ่นเดียว ไม่มีรอยต่อให้สะดุด   ร่วงแล้วเหลือแผ่นกลาง
export const WARNS = t => t > DROP - WARN && t < DROP; // ใกล้ร่วงแล้ว ภาพขึ้นลายเตือน บอตเดินออก
// ถังน้ำแตก: น้ำไหลลงหน้าร้านชั้นขวา พาคนที่ยืนบนนั้นลงไปด้วย
export const AGAIN = 1200; // กลางยกมีของมาส่งบนหลังคาอีกรอบ จะได้มีเหตุให้ปีนกลับขึ้นไป
export function market(S, w, m) {
  if (w.phase === 'fight' && w.time === AGAIN && w.drop && !w.drop.on.some(o => o.st === 'lie')) { const K = Object.keys(THINGS).filter(k => (THINGS[k].min || 2) <= w.f.length), s = w.salt % 997 + w.round * 7; LAID(w.f.length, s % 2).forEach(([x, z], i) => { const n = w.drop.n++, k = K[(s + i) % K.length]; w.drop.on.push({ n, k, st: 'warn', x, z, t: 0, by: -1, rest: 0, u: 0, sh: 0 }); S.emit(w, 'dropsoon', { x, z, what: k, n }); }); }
  if (!m.t) return m; for (const f of w.f) if (!f.out && f.h > 1.5 && f.h < 3 && f.x > 5 && f.y < .3 && !f.hold) { const k = Math.min(1, m.t / 20) * 6 / 60; f.z += k; if (f.x > 9) f.x -= k * .35; }
  return { ...m, t: m.t - 1 };
}
const LAID = (n, r) => n < 3 ? r ? [[0, -6.6]] : [[-10, -6.2], [10, -6.2]] : [[-10, -6.2], [10, -6.2], [0, -6.6]];
export const makeTall = (slab, mix) => ({ name: 'ลองสนามสูง', seats: [2, 4], gifts: 1, close: [DROP, 25 * HZ], R: q => mix(HALF[1], LAST, q.u),
  start: () => ({ s: PIECES.map(() => 0), t: 0 }), fits: m => Array.isArray(m.s) && m.s.length === PIECES.length && m.s.every(v => v === 0 || v === 1 || v === 2) && Number.isInteger(m.t) && m.t >= 0 && m.t <= FLOOD, tick: market, key: 'tall',
  tall: { high, blocks: standing, pieces: PIECES, there: (p, t) => t < DROP || t <= END && p.x0 > -5 && p.x1 < 5, step: STEP, deep: [MID - HALF[1], MID + HALF[1]] },
  land: q => [slab(0, MID, q.t > END ? half(q.t) : q.t >= DROP ? mix(WING, LAST, q.u) : HALF[0], HALF[1], 0)],
  hot: (w, x) => WARNS(w.time) && (x < -WING || x > WING),
  // ของวางบนที่สูง ทุกคนห่างเท่ากัน: สองคน = ชั้นบนสุดชิ้นเดียว หรือซ้ายขวาข้างละชิ้น   มากกว่านั้นมีครบทั้งสามที่
  laid: LAID,
  spawn: (i, n) => n < 3 ? [i ? 3.5 : -3.5, 1] : [[-4.5, 2.4], [4.5, 2.4], [-4.5, -1.8], [4.5, -1.8]][i % 4] });
