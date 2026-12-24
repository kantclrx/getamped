// เท้าของบอตในฉากที่มีความสูง: ปีนไปหาคนที่อยู่คนละชั้น กระโดดลงไปหา พุ่งตามคนที่เพิ่งตีลอย และแย่งของที่วางบนที่สูง   เรียกจาก tread.js ที่เดียว
// สมองเดิมคิดแบบพื้นราบ ไฟล์นี้แก้ปุ่มเฉพาะตอนที่ความสูงเปลี่ยนคำตอบ   ไม่จำอะไรเอง ใช้เลขจากโลกกับหมายเลขคน จึงทดสอบซ้ำได้
import { base, ahead, AIM } from './height.js'; import { WARNS, WING } from './maps/tall.js'; import { MOVES } from './moves.js'; import { held, REACH } from './drops.js';
const dice = (...a) => { let h = 7; for (const v of a) h = (h * 31 + Math.floor(v) + 1) % 2147483647; for (let i = 0; i < 4; i++) h = h * 48271 % 2147483647; return h / 2147483647; }, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const floorOf = (x, h) => h > 3 ? 'T' : h > 1.5 ? x < 0 ? 'L' : 'R' : 'G';
// จากชั้น a ไป b ก้าวแรกคือชั้นไหน
const next = (a, b, r) => a === b || b === 'G' ? b : a === 'G' ? b === 'T' && r > .45 ? r > .72 ? 'L' : 'R' : b : a === 'T' ? b : b === 'T' ? 'T' : r > .5 ? 'T' : 'G';
export const AIMS = [1, 1, 1, 1]; // บอตคนไหนดันก้านเล็งของที่พังได้ (tools/tall.mjs ปิดบางคนเพื่อเทียบ)
export function climb(w, me, q) {
  const go = (x, z, run = true) => { const l = Math.hypot(x, z) || 1; q.x = x / l; q.z = z / l; q.run = run; q.guard = false; return q; };
  if (me.st === 'ledge' && me.hold) { q.jump = true; return go(-me.hold[2], -me.hold[3]); }
  const foe = w.f[me.tg] && !w.f[me.tg].out ? w.f[me.tg] : w.f.find(f => f !== me && !f.out); if (!foe || w.phase !== 'fight') return null; const T3 = Math.floor(w.tick / 150), luck = dice(w.salt, w.round, me.id, T3);
  // เพิ่งตีเขาลอย: พุ่งตาม
  if (me.lt > 0 && me.lt < 44) { const o = w.f[me.lc]; if (o && !o.out && o.st === 'air' && o.combo < 4 && Math.hypot(o.x - me.x, o.z - me.z) < 7.5 && dice(w.salt, o.seq, me.seq, me.id) < .7) { q.jump = true; q.atk = q.skill = false; return go(o.x - me.x, o.z - me.z); } }
  // ท่าที่ซัดลอยกำลังจะออก: ดันก้านไปทางของที่พังได้ที่อยู่ใกล้ทางที่เขาจะปลิว
  if (me.st === 'atk') {
    const m = MOVES[me.move]; if (!m.up || me.t > (m.to || m.from) + 1) return null; if (!AIMS[me.id]) { q.x = q.z = 0; return q; } const a = Math.atan2(foe.x - me.x, foe.z - me.z); let best = 9, turn = null; for (let k = -6; k <= 6; k++) { const u = k * AIM / 6, [i, d] = ahead(w, foe.x, foe.z, foe.h + foe.y, Math.sin(a + u), Math.cos(a + u)); if (i >= 0 && d + Math.abs(u) < best) { best = d + Math.abs(u); turn = a + u; } }
    if (turn !== null) { q.x = Math.sin(turn); q.z = Math.cos(turn); return q; } return null;
  }
  if (!['idle', 'walk', 'run', 'guard', 'jump'].includes(me.st)) return null;
  const my = floorOf(me.x, me.h), A = me.h + me.y, fd = Math.hypot(foe.x - me.x, foe.z - me.z);
  // ไปไหน: ของบนที่สูงก่อน ถ้าไม่มีใครประชิดและตั้งใจจะแย่ง   ไม่งั้นไปหาคน
  let at = { x: foe.x, z: foe.z, r: floorOf(foe.x, foe.h) }, loot = null; if (WARNS(w.time) && Math.abs(me.x) > WING - 1) { at = { x: Math.sign(me.x) * 3.4, z: -.6, r: 'G' }; if (my === 'G' || me.st !== 'jump') { q.atk = q.skill = false; return go(at.x - me.x, Math.max(at.z, me.z > -3 ? -.6 : 0) - me.z); } }
  else if (w.drop && !held(w, me) && (fd > 2.2 || Math.abs(foe.h - me.h) > 1)) { let bd = 13; for (const o of w.drop.on) if (o.st === 'lie' && o.rest < 1) { const d = Math.hypot(o.x - me.x, o.z - me.z); if (d < bd && dice(w.salt, w.round, o.n, me.id) < .6) { bd = d; loot = o; } } if (loot) at = { x: loot.x, z: loot.z, r: floorOf(loot.x, base(w, loot.x, loot.z)) }; }
  if (loot && at.r === my && me.st !== 'jump') { const x = loot.x - me.x, z = loot.z - me.z, l = Math.hypot(x, z); q.atk = l < REACH - .15; q.skill = false; return go(x, z, l > 1.4); }
  // กลางอากาศ
  if (me.st === 'jump') {
    if (me.wt > 5 && me.wy > A + .3 && at.r !== 'G' && floorOf(me.x, me.wy) !== 'G') { q.atk = q.skill = false; if (me.wy - A > 1.3 && me.vy < 2.5) q.jump = true; return go(-me.wx, -me.wz); } // แนบกำแพงอยู่: ถีบขึ้นหรือรอเกาะขอบ
    const dy = A - foe.h - foe.y; if (fd < 1.6 && Math.abs(dy) < 1.4 && me.vy < 2) q.atk = true; else if (at.r === my && !me.dj && me.vy < 1.5 && fd > 2.6 && fd < 7 && luck < .5) { q.jump = true; return go(foe.x - me.x, foe.z - me.z); }
    if (at.r !== my && at.r !== 'G' && me.z > -4.3) { q.atk = q.skill = false; return go(clamp(at.x, me.x - 1, me.x + 1) - me.x, -1); } return null;
  }
  if (at.r === my) { // ชั้นเดียวกัน: ให้สมองเดิมสู้   มีขั้นบันไดขวางก็อ้อมหน้า   ไกลหน่อยก็กระโดดพุ่งเข้าไปบ้าง
    const l = Math.hypot(q.x, q.z); if (l > .3 && base(w, me.x + q.x / l * .8, me.z + q.z / l * .8) > me.h + .5) return go(Math.sign(foe.x - me.x) * .6, 1);
    if (fd > 3.6 && fd < 7 && me.st === 'run' && luck < .4 && w.tick % 150 < 60 && (q.x * (foe.x - me.x) + q.z * (foe.z - me.z)) > 0) q.jump = true; return null;
  }
  // คนละชั้น: ตีไม่ถึง เดินไปหา
  const shoots = me.h > foe.h + 1 && ['amp'].includes(me.item) && fd < 6; if (!shoots) q.atk = q.skill = false; if (q.ult && me.item !== 'amp') q.ult = false; if (shoots && q.skill) return null;
  const to = next(my, at.r, luck), side = to === 'L' || my === 'L' && to === 'T' ? -1 : 1;
  if (to === 'G') return go(at.x - me.x, Math.max(1.2, at.z - me.z)); if (my === 'T') return go(side * (to === 'L' ? 1 : 1), .15);
  if (to === 'T' && my !== 'G') { const x = side * 5.4, z = clamp(me.z, -8, -5.4); if (Math.abs(me.x - x) < 1.2 && Math.abs(me.z - z) < .5) q.jump = true; return go(x - me.x - side * .4, z - me.z); }
  if (to === 'T') { const x = clamp(me.x, -4.2, 4.2); if (me.z < -2.6 && Math.abs(me.x - x) < .3) { q.jump = me.z < -3.2; return go(0, -1); } return go(x - me.x, (Math.abs(me.x - x) > .5 ? -2 : -5) - me.z); }
  // ขึ้นชั้นกลาง: ใกล้บันไดก็วิ่งขึ้น ไม่ใกล้ก็โดดเกาะขอบตรงหน้า
  const s = side * 9.7; if (me.h > .2 || Math.abs(me.x - s) < 1.5 && me.z > -.4) return go((s - me.x) * 1.5, -3);
  if (Math.abs(me.x - s) < (me.z > .2 ? 3.4 : 1.9)) return me.z > .5 ? go(s - me.x, .4 - me.z) : go(s - me.x, 1);
  const x = Math.abs(me.x) > 9.7 ? side * clamp(Math.abs(me.x), 12, 14.4) : side * clamp(Math.abs(me.x), 5.6, 7.4); if (Math.abs(me.x - x) < .4 && me.z < -1.9) { q.jump = true; return go(0, -1); } return go(x - me.x, (Math.abs(me.x - x) > 1.5 ? -1.6 : -4) - me.z);
}
