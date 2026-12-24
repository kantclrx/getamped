// บอตกับของตกในสนาม: แย่งไหม ใช้ตอนไหน หลบยังไง   เห็นช้าเท่าที่บอตเห็นทุกอย่าง   คืน true = ตัดสินใจแล้ว
import { MOVES } from './sim.js'; import { held, puffed, belled, FALL, REACH, LEAK, SEAT, SONG, PUFF, COVER, OLD } from './drops.js'; import { slotsOf } from './moves.js'; import { eyes } from './maps.js';
const RACE = 420; // tick แรกๆ ที่บอตยอมวิ่งแย่งของที่วางไว้
const ROOM = 4; // เมตร เขาห่างเท่านี้ค่อยไปเก็บของ
export function dropBot({ w, me, o, q, b, L, s, d, r, nx, nz, hx: cx, hz: cz, ux, uz, R, go }) {
  const D = w.drop; if (!D || w.phase !== 'fight') return false; const free = !['down', 'rise', 'air', 'fall', 'ledge'].includes(s.st), or = eyes.rad(w, o.x, o.z);
  const once = (k, key, p) => { const m = b.gifts ||= {}; if (m[k]?.[0] !== key) m[k] = [key, R() < p]; return m[k][1]; }; // ตัดสินใจครั้งเดียวต่อเหตุการณ์
  // อยู่ในระฆัง: เดินไปหาเขาแล้วตีจากข้างใน   ถ้าเขากำลังง้างหนักใส่ ตีก่อน
  const bell = belled(w, me); if (bell) { const heavy = s.st === 'atk' && MOVES[s.move].kind === 'skill' && s.t < (MOVES[s.move].from || 0); if (COVER - bell.t > L.see && ((d < 1.9 && R() < L.rate * 2) || (heavy && d < 2.6 && R() < L.parry))) q.atk = true; go(nx, nz); return true; }
  const puff = puffed(w, me); if (puff) { if (puff.t < LEAK * (.5 + L.spice * .6)) { const k = d < 3.4 ? 1 : 0; go(k ? -nx : ux, k ? -nz : uz); if (r > w.R - 1.6) go(ux, uz); return true; } if (d > 1.4) { go(nx, nz); return true; } return false; } // ใกล้หมด: หันก้นใส่เขา หรือหันก้นเข้ากลาง
  // เพลงเล่นอยู่: ไปหาเก้าอี้ว่างที่ใกล้สุด ไม่ว่างก็ไล่คนที่นั่งอยู่
  const G = D.song; if (G && SONG - G.t > L.see) {
    const at = G.c.find(c => c.by === me.id); if (at) { const x = at.x - me.x, z = at.z - me.z; if (d < 1.7 && free) { if (R() < L.rate * 1.6) q.atk = true; else if (s.st === 'atk' && R() < L.block) b.held = 10; } if (Math.hypot(x, z) > SEAT * .5) go(x, z); else if (d < 1.7) return !!q.atk || b.held > 0; return true; }
    let c = null, cs = 1e9; for (const k of G.c) { const l = Math.hypot(k.x - me.x, k.z - me.z) + (k.by >= 0 ? 2.5 : 0); if (l < cs) { cs = l; c = k; } }
    const x = c.x - me.x, z = c.z - me.z, l = Math.hypot(x, z) || .01; if (d < 1.7 && free && l < 2) return false; if (l > .25) go(x / l, z / l, l > 1.6); return true;
  }
  // เขาใส่ของอยู่: ท่าเบาไม่ได้ผล ถอยแล้วใส่ท่าหนัก
  const soft = belled(w, o) || puffed(w, o); if (soft && (soft.k === 'bell' ? COVER : PUFF) - soft.t > L.see && free) {
    const reach = MOVES[slotsOf(me).skill].reach || 2.2, wise = once('soft', soft.k + o.id + (w.tick + soft.t), L.block + .25); if (!wise) return false;
    if (d < reach + .3 && d > 1.1 && R() < L.rate * 1.6) { q.x = nx * .11; q.z = nz * .11; q.skill = true; return true; }
    if (d < 2.4) { const k = r > w.R - 2 ? 1.2 : 0; go(-nx + cx * k + nz * b.strafe * .5, -nz + cz * k - nx * b.strafe * .5, true); return true; } if (d < 3.4) { go(nz * b.strafe * .6, -nx * b.strafe * .6); return true; } return false;
  }
  if (s.st === 'atk' && ['dr_e', 'dr_m'].includes(s.move) && s.t < MOVES[s.move].from && d < 6) { go(nx, nz, true); if (d < 2) q.atk = R() < .3; return true; } // กำลังกินหรือไขกล่องเพลง: รีบเข้าไปตบ
  const mine = held(w, me);
  if (mine) {
    const late = mine.t > 170 ? 2 : 1, k = mine.k;
    if (k === 'bell' ? free && d > 1.4 && d < 5.5 && R() < L.rate * late * (s.st === 'atk' || s.st === 'stun' ? 3 : 1) : k === 'bun' ? d > 3 && R() < L.rate * 3 : d > 2.4 && (r < or + .6 || late > 1) && R() < L.rate * 2) { if (k === 'bell') { q.x = nx * .11; q.z = nz * .11; } q.atk = true; return true; }
    if (k !== 'bell' && d < 3.4 && r < w.R - 2.4 && mine.t < 200) { go(-nx, -nz, true); return true; } // ต้องถอยออกมาก่อน
    return false;
  }
  // ของที่วางไว้ตั้งแต่เริ่ม: ต้นยกเลือกครั้งเดียว วิ่งไปแย่ง หรือดักตีคนที่วิ่งไป   เขาถึงก่อนแน่หรือประชิดแล้ว = ดักตี
  const far = g => Math.hypot(g.x - me.x, g.z - me.z), old = D.on.filter(g => g.st === 'lie' && g.n >= OLD).sort((a, c) => far(a) - far(c))[0];
  if (old && w.time > L.see && w.time < RACE && free && d > 1.7 && once('race', old.n + w.round * 1000, .4 + L.spice * .3)) {
    const x = old.x - me.x, z = old.z - me.z, l = far(old) || .01; if (l < REACH - .15) { if (R() < .3 + L.block * .4) q.atk = true; return true; }
    if (Math.hypot(old.x - o.x, old.z - o.z) > l - .8) { go(x / l, z / l, l > 1.4); return true; }
  }
  // เขาอยู่ใกล้และพร้อมสู้ = สู้ก่อน ของเก็บทีหลัง   เดิมเดินไปหาของทั้งที่เขายืนตีอยู่ ชนะคนที่ไม่สนของแค่ 34% แบบนี้ได้ราว 45%
  if (free && d < ROOM || s.st === 'atk' && d < ROOM + 1) return false;
  const g = D.on.filter(x => x.st === 'lie' && x.t > L.see * .5 || x.st === 'warn' && x.t > FALL * .45).sort((a, c) => far(a) - far(c))[0]; if (!g || !once('want', g.n, .55 + L.spice * .4)) return false;
  const x = g.x - me.x, z = g.z - me.z, l = Math.hypot(x, z) || .01, od = Math.hypot(g.x - o.x, g.z - o.z);
  if (g.st === 'warn' && l < 1) { go(nz * b.strafe * .4 - x * .3, -nx * b.strafe * .4 - z * .3); return true; }
  if (g.st === 'lie' && l < REACH - .15) { if (g.rest < 1 && R() < .2 + L.block * .3) q.atk = true; return true; }
  if (g.st === 'lie' && od < l - 1.6 && free) return false; // เขาถึงก่อนแน่ ไม่ต้องไป
  go(x / l, z / l, l > 1.8); return true;
}
