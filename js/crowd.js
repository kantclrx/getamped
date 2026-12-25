// บอตในตะลุมบอน 3-4 คน: เลือกว่าจะสู้กับใคร แล้วให้สมองเดิมใน bot.js สู้ตามปกติ
import { NONE, MOVES, rng, busy } from './sim.js';
import { think, newBrain, LEVELS } from './bot.js'; import { thrift } from './mana.bot.js'; import { eyes, inland, mapOf } from './maps.js'; import { tread } from './tread.js'; import { KITS } from './kits/index.js';
const habit = me => KITS[me.item]?.bot || {}; // ของบางชิ้นมีนิสัยเฉพาะตอนตะลุมบอน: pal = ต้องสู้กับใคร  taste = ชอบใคร  chance = จังหวะที่คู่เดียวไม่มี  mend = กันพลาด
const PER = ['log', 'hab', 'seen', 'shot'], GONE = ['down', 'rise', 'ledge', 'climb', 'fall', 'spawn'];
// eye = กำลังดูใคร   mem = ความจำแยกต่อคน เปลี่ยนคู่แล้วไม่ลืมทางของคนเก่า   sore = แค้นใครเท่าไร   until = คิดใหม่ตอนไหน
export const newCrowd = () => ({ b: newBrain(), eye: -1, mem: {}, sore: {}, until: 0, main: -1, hp: 100 });

// ใครน่าสู้ที่สุดตอนนี้ (เลขน้อย = น่าสู้)   คนยืนยิงสบายๆ เลือดเต็มจะโดนรุมหาเอง คนที่โดนจับคู่อยู่แล้วจะถูกเลี่ยง
function worth(w, me, o, c, L) {
  const d = Math.hypot(o.x - me.x, o.z - me.z), all = w.f.filter(x => !x.out), avg = all.reduce((a, x) => a + x.hp, 0) / all.length;
  const on = all.filter(x => x !== me && x !== o && x.tg === o.id).length;
  const free = all.every(x => x === o || Math.hypot(x.x - o.x, x.z - o.z) > 2.6); // ไม่มีใครอยู่ใกล้เขาเลย ยืนยิงสบาย
  return d * .25 - (free && !GONE.includes(o.st) ? 2.4 : 0) + on * 1.9 - (o.hp - avg) * .06 - Math.min(3, (c.sore[o.id] || 0) * .12) - (o.id === c.main ? 1 : 0) + (GONE.includes(o.st) ? 1.5 : 0) + (habit(me).taste?.(w, me, o) || 0) + (mapOf(w).taste?.(w, me, o, L) || 0);
}
function pick(w, me, c, L) {
  const foes = w.f.filter(o => o !== me && !o.out); if (!foes.length) return -1;
  for (const e of w.events) if (e.type === 'hit' && e.to === me.id && e.id >= 0 && e.id !== me.id) { c.sore[e.id] = (c.sore[e.id] || 0) + e.dmg; c.until = Math.min(c.until, w.tick + L.see); } // โดนตี: เห็นว่าใคร แล้วคิดใหม่
  for (const k in c.sore) c.sore[k] *= .997;
  const pal = w.f[habit(me).pal?.(me) ?? -1]; if (pal && !pal.out && pal !== me) return c.main = pal.id;
  const now = w.f[c.main]; if (now && !now.out && now !== me && w.tick < c.until) return watch(w, me, c, L);
  let best = null, bs = 1e9; for (const o of foes) { const s = worth(w, me, o, c, L) + rng(w) * 1.2; if (s < bs) { bs = s; best = o; } }
  c.main = best.id; c.until = w.tick + 70 + Math.floor(rng(w) * 80); return watch(w, me, c, L);
}
// มีคนอื่นกำลังง้างใส่เราอยู่ใกล้ๆ: หันไปรับก่อน แล้วค่อยกลับไปหาคู่เดิม   เห็นช้าเท่ากับที่บอตเห็นทุกอย่าง
function watch(w, me, c, L) {
  for (const o of w.f) if (o !== me && !o.out && o.id !== c.main) {
    const log = c.mem[o.id]?.log, s = log?.[Math.max(0, log.length - 1 - L.see)]; if (!s || s.st !== 'atk' || o.tg !== me.id || Math.hypot(o.x - me.x, o.z - me.z) > 3.4 || s.t > (MOVES[s.move].to || 30)) continue;
    const m = c.mem[o.id]; if (m.key !== s.seq) { m.key = s.seq; m.turn = rng(w) < L.block + .25; } if (m.turn) return o.id;
  }
  return c.main;
}
const shot = o => ({ st: o.st, move: o.move, t: o.t, seq: o.seq, x: o.x, z: o.z, y: o.y, land: o.landed });
// แลกกันแล้วถอยออกมาหายใจราว 3 วิ ปล่อยให้คนอื่นสู้กัน (อยู่กลางวงนานโดนรุม)   มีคนเดียวตามมาก็สู้   ใช้กับของที่บอกใน bot.rest ว่าตอนนี้ถอยได้
export function breathe(w, me, b, q) {
  if (!['idle', 'walk', 'run'].includes(me.st)) return false; const D = o => Math.hypot(o.x - me.x, o.z - me.z);
  if (me.hp !== b.hp0) { b.hp0 = me.hp; b.rest = w.tick + 200; } if (me.hits.length && me.seq !== b.hit0) { b.hit0 = me.seq; b.rest = w.tick + 170; }
  if (!(b.rest > w.tick) || !habit(me).rest?.(me) || w.f.filter(f => !f.out).length < 3) return false;
  const near = w.f.filter(o => o !== me && !o.out && !['fall', 'ledge'].includes(o.st) && D(o) < 4.2); if (!near.length || near.filter(o => o.tg === me.id && D(o) < 3.4 && !['down', 'rise'].includes(o.st)).length === 1) return false;
  let x = 0, z = 0; for (const o of near) { const l = D(o) || 1, g = (4.4 - l) / 4.4 / l; x += (me.x - o.x) * g; z += (me.z - o.z) * g; } // ห่างจากทุกคนที่อยู่ใกล้ แต่ไม่ถอยไปติดขอบ
  const [hx, hz] = inland(w, me.x, me.z), e = Math.max(0, eyes.rad(w, me.x, me.z) - (w.R - 3.2)) * .8, s = b.strafe * .5; if (e > 0) { x += hx * e + hz * s; z += hz * e - hx * s; }
  const l = Math.hypot(x, z) || 1; q.x = x / l; q.z = z / l; q.run = near.some(o => D(o) < 3); return true;
}
export function brawl(w, id, c, level) {
  const me = w.f[id]; if (me.out || !LEVELS[level]) return { ...NONE }; const L = LEVELS[level], b = c.b, eye = pick(w, me, c, L); if (eye < 0) return { ...NONE };
  for (const o of w.f) if (o !== me && o.id !== eye) { const m = c.mem[o.id] ||= { log: [], hab: null, seen: -1, shot: 0 }, log = o.id === c.eye ? b.log : m.log; log.push(shot(o)); if (log.length > 30) log.shift(); }
  if (eye !== c.eye) { const old = c.mem[c.eye], m = c.mem[eye] ||= { log: [], hab: null, seen: -1, shot: 0 }; if (old) for (const k of PER) old[k] = b[k]; for (const k of PER) b[k] = m[k]; c.eye = eye; b.plan = ''; }
  b.eye = eye; const hq = { ...NONE }, o = w.f[eye], own = breathe(w, me, b, hq) || habit(me).chance?.({ w, me, q: hq, b, L, R: () => rng(w) }), q = own ? tread(w, me, thrift(w, me, b, L, hq)) : think(w, id, b, level); if (own) { b.log.push(shot(o)); if (b.log.length > 30) b.log.shift(); } // ยังมองคู่อยู่ตลอด
  if (hq.skill) return q; habit(me).mend?.({ w, me, q });
  // กดท่าโดยไม่ดันก้าน: เอนก้านไปทางคนที่ตั้งใจตีนิดเดียว ไม่พอให้ขยับ เหมือนที่คนเล่นชี้เป้า
  if ((q.atk || q.skill || q.ult) && !busy(me) && Math.hypot(q.x, q.z) < .11) { const x = o.x - me.x, z = o.z - me.z, l = Math.hypot(x, z) || 1; q.x = x / l * .11; q.z = z / l * .11; }
  return q;
}
