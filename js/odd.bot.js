// บอตกับของเพี้ยน: ถือเองให้ใช้กติกาแปลกเป็น และเจอคนถือให้แก้ทางเป็น   ไม่มีใครถือของเพี้ยน = ไม่ทำอะไรเลย ไม่สุ่มเพิ่มด้วย
import { MOVES, rng, busy } from './sim.js'; import { eyes, inland } from './maps.js'; import { KITS } from './kits/index.js'; import { CYCLE, LOCK, holder } from './odd.js';
const FREE = ['idle', 'walk', 'run'], hyp = Math.hypot, off = (w, x, z) => eyes.rad(w, x, z) > w.R;
const go = (q, x, z, run) => { const l = hyp(x, z) || 1; q.x = x / l; q.z = z / l; q.run = !!run; };
const once = (w, b, name, key, p) => { const m = b.odd ||= {}; if (m[name]?.[0] !== key) m[name] = [key, rng(w) < p]; return m[name][1]; }; // ตัดสินใจครั้งเดียวต่อเรื่อง
// เรียกหลังสมองเดิมคิดเสร็จ แก้เฉพาะปุ่มที่กติกาแปลกทำให้ความหมายเปลี่ยน
export function mind(w, me, b, L, q) {
  const o = w.f[b.eye] || w.f[me.tg] || w.f.find(f => f !== me && !f.out); if (!L || !o || me.out || !(me.odd || o.odd)) return q;
  const dx = o.x - me.x, dz = o.z - me.z, d = hyp(dx, dz) || .01, nx = dx / d, nz = dz / d, R = () => rng(w), low = ['down', 'rise', 'air', 'fall', 'ledge', 'climb'].includes(o.st);
  if (me.odd && me.item === 'umb' && FREE.includes(me.st) && !q.guard) {
    const cliff = off(w, me.x - nx * 2.8, me.z - nz * 2.8); // ข้างหลังเราไม่มีพื้น = ดูดข้ามหัวแล้วตก
    if (q.skill && me.st !== 'run' && !cliff && o.st !== 'guard' && me.charge < 3 && R() < .15) q.skill = false;
    if (cliff && !low && d > .9 && d < 3.8 && R() < L.rate * 1.6) { q.atk = q.jump = false; q.skill = true; q.run = false; q.x = nx * .2; q.z = nz * .2; }
    else if (cliff && !low && d >= 3.8 && d < 6.5 && !off(w, me.x - nx * .9, me.z - nz * .9) && once(w, b, 'bait', Math.floor(w.tick / 90), .1)) { q.run = q.atk = q.skill = false; q.x = nx * .1; q.z = nz * .1; } // ยืนล่อให้เขาเข้ามา
  }
  if (me.odd && me.item === 'amp') {
    const s = w.shots.find(s => s.by === me.id && s.echo); if (s) {
      const v = MOVES[s.move].shot.v * s.k / 60, x = s.x - me.x, z = s.z - me.z, l = hyp(x, z), m = MOVES[me.box ? 'j1' : 's1'], how = once(w, b, 'echo', s.n + '.' + s.dx, .45 + L.parry);
      if (FREE.includes(me.st) && l < v * m.from + m.reach + .5) { q.guard = q.skill = q.atk = q.jump = false; b.held = 0; if (how) { go(q, x, z); q.x *= .5; q.z *= .5; q.atk = true; } else if (once(w, b, 'hop', s.n + '.' + s.dx, L.block)) { if (l < v * 12) q.jump = true; } }
      else if (FREE.includes(me.st) && how && d > 2.6) { q.skill = q.atk = q.jump = q.run = false; go(q, x, z); q.x *= .3; q.z *= .3; } // หันไปรอรับ
    }
  }
  if (o.odd && o.item === 'umb' && o.st === 'atk' && MOVES[o.move].wind && o.t > MOVES[o.move].to && FREE.includes(me.st) && d < 4 && once(w, b, 'jam', o.serial, .35 + L.block * .7)) { q.guard = q.jump = q.skill = false; b.held = 0; go(q, nx, nz, d > 2.2); q.atk = d < 2; return q; } // ร่มเขาพลิกค้างอยู่ สวนเลย
  if (o.odd && o.item === 'umb' && FREE.includes(me.st) && !q.guard && d > 1.7 && d < 4.6 && !busy(o) && off(w, o.x + nx * 3, o.z + nz * 3) && once(w, b, 'cliff', Math.floor(w.tick / 40), L.block * .4)) { q.skill = q.atk = false; const s = b.strafe || 1; go(q, nz * s + nx * .35, -nx * s + nz * .35, true); } // เขาหันหลังให้ขอบ: อย่าเดินเข้าตรงๆ อ้อมข้าง
  return q;
}
/* ---------- ว่าวติดคน: สมองคนละแบบกับว่าวเดิม (เดิมเล่นไกล อันนี้ต้องเข้าไปแตะตัว) ---------- */
const leave = (c, x, z, r) => { const { me, w, nx, nz } = c, X = me.x - x, Z = me.z - z, l = hyp(X, Z); if (l > r) return false; const [hx, hz] = inland(w, me.x, me.z), e = eyes.rad(w, me.x, me.z) > w.R - 1.6 ? 1.2 : 0; if (l < .25) go(c.q, nz + hx * e, -nx + hz * e, true); else go(c.q, X / l + nx * .3 + hx * e, Z / l + nz * .3 + hz * e, true); c.q.atk = c.q.skill = c.q.guard = false; c.b.held = 0; return true; };
const near = (c, k) => k.ct >= CYCLE - LOCK + c.L.see * .7 && once(c.w, c.b, 'ring', c.w.round * 1e4 + Math.floor((c.w.tick - k.ct) / 9), .45 + c.L.block) && leave(c, k.x, k.z, 1.75); // เห็นวงหยุดนิ่งแล้ว ออกจากวง
const B = KITS.kite.bot, { think, atk, fear } = B; // ช่องเดิมของว่าว: ของเพี้ยนแยกทางตรงนี้ ไม่ต้องแก้ kite.js
B.think = c => {
  if (!c.me.odd) return think(c); const { me, o, q, L, d, nx, nz, R, w, b, open } = c, k = me.k, mine = holder(w, me) === me; if (k.st === 'up' && near(c, k)) return true;
  const kd = hyp(k.x - o.x, k.z - o.z), own = hyp(k.x - me.x, k.z - me.z), low = ['down', 'rise', 'air', 'ledge', 'climb', 'fall'].includes(o.st);
  if (k.st === 'up' && !mine && kd < .9 && own > 1.7 && !low && R() < L.rate * (k.ct >= CYCLE - LOCK ? 4 : open ? 1.5 : .5)) { q.skill = true; q.x = q.z = 0; return true; } // เงาทับเขาอยู่ เร่งให้ผ่า
  if (mine && d > 1.9 && !low) { go(q, nx, nz, true); if (me.st === 'run' && d < 3.4 && R() < .10) q[R() < .7 ? 'atk' : 'skill'] = true; return true; } // เงาอยู่บนหัวเรา รีบไปแตะเขา
  if (!mine && d < 2 && k.ct > CYCLE - LOCK - 30 && R() < .5) { go(q, -nx + c.hx * .6, -nz + c.hz * .6, false); return true; } // ใกล้ผ่าแล้ว ถอยออกมา
  return false;
};
B.atk = c => { if (!c.me.odd || c.me.move === 'kite_k') atk(c); };
B.fear = c => {
  if (!c.o.odd) return fear(c); const { me, o, q, L, s, d, nx, nz, R, w, b } = c, k = o.k; for (const p of k.m) if (p[2] > L.see * .6 && leave(c, p[0], p[1], 1.8)) return true;
  if (k.st === 'up' && near(c, k)) return true;
  if (s.st === 'atk' && s.move === 'kite_zap' && s.t > 4 && o.move === 'kite_zap' && o.st === 'atk' && hyp(k.x - me.x, k.z - me.z) < 1.8 && once(w, b, 'zap', s.seq, L.block + .2)) return leave(c, k.x, k.z, 1.8);
  if (holder(w, o) === me && d > 2 && d < 7 && !['down', 'rise', 'air'].includes(o.st) && once(w, b, 'tag', Math.floor(w.tick / 50), .5 + L.block * .5)) { go(q, nx, nz, true); if (me.st === 'run' && d < 3.4 && R() < .10) q.atk = true; return true; } // เงาอยู่บนหัวเรา ตีคืน
  return false;
};
