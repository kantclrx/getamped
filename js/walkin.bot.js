// เจอคนเดินเข้ามากดรัวอย่างเดียว ไม่กัน ไม่ถอย ไม่เว้นจังหวะเลย: บอตใจเย็นลง ใช้แต่ของที่ทุกชิ้นมี กัน สวนหลังกัน ต่อยแทรกท่าช้า ก้าวหลบ
// เห็นช้าเท่าคนเหมือนเดิม และต้องดูอยู่พักหนึ่งก่อนถึงจะรู้   บอตง่ายไม่มีข้อนี้ มือใหม่ยังรัวชนะได้   เขากัน ถอย หรือยืนรอจังหวะเมื่อไร บอตก็กลับไปสู้แบบปกติ
import { MOVES } from './sim.js'; import { slotsOf } from './moves.js';
export const NOTICE = { hits: 24, ticks: 480 }; // บอตเก่งต้องเห็นกดกี่ท่า (บอตปกติดู wise ใน LEVELS) และนานกี่ tick โดยไม่มีท่าทีระวังตัวเลย
const NEAR = 3.4, BACK = 5, WAIT = 20, FAST = .3;

// จดว่าเขารัวมานานแค่ไหนแล้ว   ใช้แต่ภาพที่เห็นช้า (s) เทียบกับภาพก่อนหน้า ไม่สุ่มอะไร
export function notice(w, me, b, s) {
  const k = b.rush1 ||= { n: 0, t: 0, seq: -1, away: 0, idle: 0, fast: 0, x: s.x, z: s.z }, x = me.x - s.x, z = me.z - s.z, d = Math.hypot(x, z) || 1, calm = () => { k.n = 0; k.away = k.idle = 0; };
  if (s.st === 'guard') calm();
  if (s.st === 'walk' || s.st === 'run') { k.away = d < 4 && (s.x - k.x) * x + (s.z - k.z) * z < .005 * d ? k.away + 1 : 0; if (k.away > BACK) calm(); }
  if (s.st === 'atk') k.idle = 0; else if ((s.st === 'idle' || s.st === 'walk') && d < 2.2 && ++k.idle > WAIT) calm();
  if (s.st === 'atk' && s.seq !== k.seq) { k.seq = s.seq; const m = MOVES[s.move]; if (!m.sub) k.fast = k.fast * .75 + (m.kind === 'skill' && m.dmg && !m.reach && !m.shot && !m.air && m.from < 26 ? .25 : 0); if (d < NEAR && ++k.n === 1) k.t = w.tick; }
  k.x = s.x; k.z = s.z; return k;
}
// วงใหญ่ไม่ใช้: ยืนรออยู่เฉยๆ กลับโดนคนอื่นรุม   โจรในห้องล่าก็ไม่ใช้ (w.law) ไม่งั้นมือใหม่ล่ายากขึ้น วัดแล้วชนะน้อยลงห้องละราว 5%
export const minds = (w, L) => L.learn === 1 && w.f.length === 2 && !w.law;
export const rushed = (w, b, L) => minds(w, L) && b.rush1?.n >= (L.wise || NOTICE.hits) && w.tick - b.rush1.t > NOTICE.ticks;

// คืน true = ตัดสินใจแล้ว
export function steady({ w, me, o, q, b, L, s, d, r, nx, nz, R, go, hx, hz }) {
  if (!rushed(w, b, L)) return false; const S = slotsOf(me), my = MOVES[S.atk], near = my.reach + .55, m = s.st === 'atk' && MOVES[s.move], age = s.t + L.see;
  const key = m ? s.seq : -1 - Math.floor(w.tick / 40); if (b.cool1 !== key) { b.cool1 = key; b.keen = R(); } if (b.keen > L.block + .3) return false; // ไม่ได้ทำถูกทุกครั้ง
  const hit = () => { b.held = 0; q.guard = false; q.atk = true; go(nx * .3, nz * .3); return true; };
  if (me.ctr > 4 && d < 3) { if (R() < .35) { hit(); return true; } b.held = 2; q.guard = true; return true; } // เพิ่งกันได้: สวน
  if (m && m.kind === 'skill' && !m.parry) { // ง้างท่าช้า: แทรกทันก็ต่อย   กันอยู่หมัดยังไม่ออก ใช้ท่ารับหนัก   ไม่งั้นก้าวหลบ
    const left = (m.from || 0) - age, P = MOVES[S.gskill]?.parry; if (!m.air && d < near && left > my.from - 1 && me.guardT > 8) return hit();
    if (m.reach && !m.air && P?.heavy && left > 1 && left < P.win && d < m.reach + 1 && b.keen < L.parry + .2) { b.held = 0; q.guard = q.skill = true; return true; }
    if (m.reach && age < (m.to || 0) + 2 && d < 4) { b.held = 0; q.guard = false; const e = r > w.R - 2 ? 1 : 0; go(-nx * (1 - e) + nz * .5 + hx * e, -nz * (1 - e) - nx * .5 + hz * e, true); return true; } return false;
  }
  if (m && m.parry) return false;
  const open = ['stun', 'lower'].includes(s.st) || m && age > (m.to || 0) + 3 && age + my.from < (m.next < 90 ? m.next : m.len); if (open && d < near && me.guardT > 8) return hit();
  if (b.rush1.fast > FAST) { // เขาชอบสกิลที่ออกไวจนดูไม่ทันและตารางไม่บอกระยะ: ไม่ยืนกัน ชิงต่อยก่อน หรืออยู่ให้พ้นระยะ
    if (d < near && me.guardT > 8 && !['down', 'air', 'rise'].includes(s.st)) return hit(); if (d < NEAR && !['down', 'air', 'hurt'].includes(s.st)) { const e = r > w.R - 2.5 ? 1.2 : 0; go(-nx * .7 + nz * .6 + hx * e, -nz * .7 - nx * .6 + hz * e, d < 2.4); return true; } return false;
  }
  if (d < 2.7 && !['down', 'air', 'hurt'].includes(s.st)) { b.held = 2; q.guard = true; return true; }
  if (d > NEAR || me.ult >= 100) return false; // อยู่ห่างแล้ว: เล่นแบบของตัวเองต่อ
  if (r > w.R - 2.5) go(hx, hz); else if (s.st === 'down' && d > 1.5) go(nx * .7, nz * .7); return true; // ไม่บุกก่อน รอเขาเดินเข้ามาเอง
}
