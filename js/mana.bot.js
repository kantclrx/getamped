// บอตกับแรงท่า: รู้ขีดของตัวเองกับของเขา ไม่กดเปล่า เก็บไว้สวน และบุกตอนเขาหมด   w.mana ไม่มี = ไม่แตะอะไร ไม่กินเลขสุ่ม
import { MOVES, bill, nearest, rng } from './sim.js'; import { PIP } from './mana.js';
export function thrift(w, me, b, L, q) {
  if (!w.mana || !L || me.out) return q; const o = w.f[b.eye] || nearest(w, me); if (!o) return q; const d = Math.hypot(o.x - me.x, o.z - me.z), R = () => rng(w), wise = L.learn === 1;
  // เขาหมดขีดแล้ว: เห็นช้าเท่าที่เห็นอย่างอื่น แล้วค่อยเข้าหา
  b.dry = o.mp < PIP ? (b.dry || 0) + 1 : 0; if (wise && b.dry === L.see + 10 && me.hp > 15 && R() < L.block + .35) b.mad = w.tick + 90;
  // บอตง่าย: เขาหมดขีดแล้วกดสกิลไม่ออก ไม่ค่อยซ้ำ ให้มือใหม่ได้หายใจ
  if (L.kind && o.mp < PIP && !['atk', 'hurt', 'stun', 'lower'].includes(me.st) && (q.atk || q.skill || q.ult || q.run) && R() < L.kind) q.atk = q.skill = q.ult = q.run = false;
  // เขายืนกันค้างเกินหนึ่งวินาที (กันปกติสั้นกว่านี้ ห้ามถอย ไม่งั้นชิ้นที่ไม่มีท่าแตะทะลุกันจะเสียเปรียบ): หมัดเบาใส่การ์ดคือแจกขีดให้เขา   มีขีดพอก็ใช้สกิลทะลุกัน ไม่พอก็ถอยไปรอให้เติม
  const s = b.log[Math.max(0, b.log.length - 1 - L.see)], shut = wise && s?.st === 'guard' && s.t > 60 && o.ctr < 1 && ['idle', 'walk', 'run'].includes(me.st);
  if (shut && (q.atk || d < 2.6) && !q.guard && !q.ult && !q.jump) { q.atk = false; const id = bill(w, me, { ...q, guard: false }), m = MOVES[id.id]; if (m?.kind === 'skill' && !m.parry && me.mp >= id.n * PIP) { if (R() < L.rate * 1.5) { q.skill = true; return q; } } else if (d < 2.2 && !(b.held > 0)) { q.x = -(o.x - me.x) / d * .7; q.z = -(o.z - me.z) / d * .7; q.run = false; } if (!q.skill) return q; }
  // เขาวิ่งเบียดตัวมาแต่ขีดไม่พอออกท่าวิ่ง: ไม่ต้องหลบท่าที่ไม่มีทางมา ต่อยเลย ไม่งั้นโดนดันตกขอบ
  if (wise && s?.st === 'run' && d < 1.35 && ['idle', 'walk', 'run'].includes(me.st) && !q.atk && !q.skill && !q.guard && !q.jump && !q.ult && o.mp < bill(w, o, { x: 1, run: true }).n * PIP && R() < L.rate * 3) { q.atk = true; q.run = false; q.x = (o.x - me.x) / d * .3; q.z = (o.z - me.z) / d * .3; return q; }
  if (!q.skill || me.st === 'atk' && !me.hits.length) return q; const { n, how } = bill(w, me, q); if (!n) return q; const have = me.mp / PIP;
  if (have >= n) { // เหลือน้อย: เก็บไว้สวน เว้นแต่เขาก็หมดเหมือนกัน หรือกำลังเสียจังหวะ   ตัดสินใจทีละครึ่งวินาที
    if (!wise || have - n >= 1 || how === 'gskill' || o.mp < PIP || ['stun', 'lower', 'hurt'].includes(o.st)) return q;
    if (!(b.save > w.tick)) { b.save = w.tick + 30; b.thrift = R() < L.block; } if (!b.thrift) return q;
  }
  q.skill = q.skillHeld = false; if (how === 'gskill' || d < 2.2) q.atk = true; return q; // ไม่พอ: ใช้หมัดแทน ซึ่งเติมขีดด้วย
}
