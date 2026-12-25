// เท้าของบอต: ฉากที่ไม่ใช่ลานกลมมีช่องว่าง หลุม และแผ่นที่ขยับ   ไฟล์นี้รับปุ่มที่สมองเลือกแล้ว แก้เฉพาะตอนที่เดินไปแบบนั้นจะตก
// ลานกลมไม่ผ่านไฟล์นี้เลย บอตจึงเล่นเหมือนเดิมทุก tick   ใช้ Math ของเบราว์เซอร์ได้ เพราะบอตคิดเครื่องเดียวแล้วส่งเป็นปุ่ม
import { eyes, ground, under, inland, isRound } from './maps.js'; import { bot } from './leap.js';
const G = 24, CELL = 1, LEAP = 4, SIDE = 40, at = (x, z) => (Math.round(z / CELL) + SIDE / 2) * SIDE + Math.round(x / CELL) + SIDE / 2, px = i => (i % SIDE - SIDE / 2) * CELL, pz = i => (Math.floor(i / SIDE) - SIDE / 2) * CELL;
const DIRS = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.4], [1, -1, 1.4], [-1, 1, 1.4], [-1, -1, 1.4]];
let maps = [];
// ตารางหยาบว่าช่องไหนยืนได้ ทำใหม่ทุกหนึ่งในสามวินาที
function table(w) {
  const key = `${w.map} ${w.salt} ${w.round} ${w.f.length} ${Math.floor(w.tick / 20)}`; let t = maps.find(m => m.key === key); if (t) return t; const ok = new Uint8Array(SIDE * SIDE), g = ground(w);
  for (let i = 0; i < ok.length; i++) if (i % SIDE && eyes.rad(w, px(i), pz(i)) < w.R - .45) { const u = g[under(g, px(i), pz(i))]; ok[i] = u?.hot > .4 ? 2 : 1; } maps = [t = { key, ok, to: new Map() }, ...maps.slice(0, 2)]; return t;
}
// ทางเดินจากทุกช่องไปหาเป้า: เดินช่องติดกัน หรือวิ่งกระโดดข้ามช่องว่างไม่เกินสี่ช่อง
function field(w, x, z) {
  const t = table(w); let s = at(x, z), bd = 1e9; if (!t.ok[s]) for (let i = 0; i < t.ok.length; i++) if (t.ok[i]) { const d = Math.hypot(px(i) - x, pz(i) - z); if (d < bd) { bd = d; s = i; } }
  let c = t.to.get(s); if (c) return c; c = new Float32Array(SIDE * SIDE).fill(1e9); c[s] = 0; let q = [s]; t.to.set(s, c);
  while (q.length) { const n = []; for (const i of q) for (const [dx, dz, l] of DIRS) for (let k = 1; k <= LEAP; k++) { const X = i % SIDE + dx * k, Z = Math.floor(i / SIDE) + dz * k; if (X < 1 || X >= SIDE || Z < 0 || Z >= SIDE || k * l > LEAP + .3) break; const j = Z * SIDE + X; if (!t.ok[j]) continue; const v = c[i] + (k === 1 ? l : k * l + 3) + (t.ok[j] > 1 ? 4 : 0); if (v < c[j] - 1e-4) { c[j] = v; n.push(j); } break; } q = n; }
  return c;
}
const clear = (w, x, z, X, Z) => { const n = Math.ceil(Math.hypot(X - x, Z - z) / .5); for (let i = 1; i <= n; i++) if (eyes.rad(w, x + (X - x) * i / n, z + (Z - z) * i / n) > w.R - .25) return false; return true; };

export function tread(w, me, q) {
  if (isRound(w) || !me || me.out) return q; const go = (x, z, run = q.run) => { const l = Math.hypot(x, z) || 1; q.x = x / l; q.z = z / l; q.run = run; return q; }, bad = (x, z, pad = .15) => eyes.rad(w, x, z) > w.R - pad;
  if (w.leap) { let off = null; if (me.st === 'jump') { const T = (me.vy + Math.sqrt(Math.max(0, me.vy * me.vy + 2 * G * Math.max(0, me.y)))) / G, x = me.x + me.vx * T, z = me.z + me.vz * T; if (bad(x, z, .3)) { const [a, b] = eyes.inside(w, x, z, .9); off = [a - me.x, b - me.z]; } } const r = bot(w, me, q, off); if (r) return r; }
  // กลางอากาศ: ดูว่าจะลงตรงไหน ถ้าไม่มีพื้นก็เอนเข้าหาพื้นที่ใกล้จุดลงที่สุด
  if (me.st === 'jump') { const T = (me.vy + Math.sqrt(Math.max(0, me.vy * me.vy + 2 * G * Math.max(0, me.y)))) / G, x = me.x + me.vx * T, z = me.z + me.vz * T; if (bad(x, z, .3)) { const [a, b] = eyes.inside(w, x, z, .9); go(a - me.x, b - me.z, true); } return q; }
  if (!['idle', 'walk', 'run', 'guard'].includes(me.st)) return q; const g = ground(w), i = under(g, me.x, me.z), on = g[i], flow = on?.flow;
  // พื้นกำลังจะหาย หรือสายพานกำลังพาไปตก: ออกก่อน
  if (on?.hot > .35 || flow && bad(me.x + flow[0] * .9, me.z + flow[1] * .9, .8)) { const [x, z] = inland(w, me.x, me.z), f = flow || [0, 0]; q.guard = false; go(x - f[0] * .5, z - f[1] * .5, true); }
  const l = Math.hypot(q.x, q.z); if (l < .12 || q.guard) return q; let x = q.x / l, z = q.z / l; const o = w.f[me.tg] && !w.f[me.tg].out ? w.f[me.tg] : w.f.find(f => f !== me && !f.out), d = o ? Math.hypot(o.x - me.x, o.z - me.z) : 0;
  // อยากไปหาเขาแต่ทางตรงมีช่องว่าง: เดินตามตาราง
  if (o && d > 1.5 && (x * (o.x - me.x) + z * (o.z - me.z)) / d > .35 && !clear(w, me.x, me.z, o.x, o.z)) {
    const c = field(w, o.x, o.z), s = at(me.x, me.z), X = s % SIDE, Z = Math.floor(s / SIDE); let best = null, bv = c[s] < 1e8 ? c[s] : 1e9; for (const [dx, dz, L] of DIRS) for (let k = 1; k <= LEAP && k * L <= LEAP + .3; k++) { const a = X + dx * k, b = Z + dz * k; if (a < 1 || a >= SIDE || b < 0 || b >= SIDE) break; const j = b * SIDE + a, v = c[j]; if (v > 1e8) continue; const V = v + (k === 1 ? L : k * L + 3) * .999; if (V < bv + .01) { bv = V; best = [px(j), pz(j), k]; } break; }
    if (best) { x = best[0] - me.x; z = best[1] - me.z; const L = Math.hypot(x, z) || 1; x /= L; z /= L; q.atk = q.skill = false; go(x, z, true); }
  }
  // ก้าวต่อไปไม่มีพื้น: กระโดดข้ามถ้าอีกฝั่งมีที่ลงและวิ่งมาเร็วพอ ไม่งั้นเบี่ยง
  const fast = Math.hypot(me.vx, me.vz), look = Math.max(.7, fast * .22); if (!bad(me.x + x * look, me.z + z * look)) return q;
  const sp = me.vx * x + me.vz * z; if (sp > 4.5 && bad(me.x + x * .9, me.z + z * .9, -.1)) for (const k of [3, 3.8, 4.4]) if (!bad(me.x + x * k * sp / 7, me.z + z * k * sp / 7, .5)) { q.jump = true; return go(x, z, true); }
  const side = me.id % 2 ? 1 : -1; for (const a of [.5, 1, 1.5, 2.1]) for (const s of [side, -side]) { const c = Math.cos(a * s), n = Math.sin(a * s), X = x * c + z * n, Z = z * c - x * n; if (!bad(me.x + X * 1.1, me.z + Z * 1.1, .25)) return go(X, Z, a < 1.1 && q.run); }
  q.x = q.z = 0; return q;
}
