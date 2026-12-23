// บอตในฉากแมวยักษ์: ถือจุด = ไล่คนใกล้สุด   ไม่ถือ = ห่างคนถือตอนใกล้หมดรอบ   จุดหยุดนิ่ง = วิ่งออก   เห็นช้าเท่ากับที่บอตเห็นทุกอย่าง
import { CAT, reach } from './cat.js'; // ถามตัวเลขตอนใช้เท่านั้น สองไฟล์นี้เรียกหากัน
const FREE = ['idle', 'walk', 'run', 'guard'];
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
// วิ่งออกจากจุด (x z) โดยไม่วิ่งไปติดขอบ
function flee({ me, hx, hz, r, w, go, b }, x, z, run = true) { let ax = me.x - x, az = me.z - z, l = Math.hypot(ax, az); if (l < .1) { ax = hx; az = hz; l = 1; } ax /= l; az /= l; const e = Math.max(0, r - (w.R - 2.4)) * .9, s = az * hx - ax * hz > 0 ? 1 : -1; ax += hx * e + az * s * Math.min(1, e); az += hz * e - ax * s * Math.min(1, e); const m = Math.hypot(ax, az) || 1; go(ax / m, az / m, run); return true; }
export function bot(c) {
  const { w, me, o, q, b, L, s, d, nx, nz, R, go } = c, dots = w.mem?.dots; if (!dots) return false;
  for (const p of dots) if (p.t - (p.len - CAT.aim) > L.see * .7 && dist(me, p) < reach(p, w.R) + .5) return flee(c, p.x, p.z);
  const mine = dots.find(p => p.by === me.id), left = p => p.len - CAT.aim - p.t;
  if (mine && left(mine) > 0) {
    if (mine.k > 12) return false; const hurry = left(mine) < 150;
    if (d > 2.3) { go(nx, nz, true); if (me.st === 'run' && d < 3.5 && R() < (hurry ? .2 : .1)) q.atk = true; return true; }
    if (R() < L.rate * (hurry ? 2.6 : 1.6)) { q[s.st === 'guard' && R() < .7 ? 'skill' : 'atk'] = true; return true; }
    if (d > 1.4) { go(nx * .9, nz * .9); return true; } return false;
  }
  for (const p of dots) { const h = w.f[p.by]; if (!h || h === me || left(p) <= 0) continue; const l = dist(me, h), T = left(p);
    // ตีคนถือให้เสียจังหวะพอดีตอนจุดหยุด
    if (l < 1.9 && h === o && T < 26 && R() < L.rate * L.spice * 2.5) { q.atk = true; return true; }
    if (T < 160 && l < reach(p, w.R) + 1.4 && FREE.includes(h.st)) { if (b.dk !== p.t - T % 40) { b.dk = p.t - T % 40; b.dodge = R() < L.block + .25; } if (b.dodge) return flee(c, h.x, h.z, l < 3); } }
  return false;
}
// ใครน่าสู้ (เลขน้อย = น่าสู้): ถือจุดอยู่ = คนใกล้ที่รับจุดได้   ไม่ถือ = เลี่ยงคนถือตอนใกล้หมดรอบ
export function taste(w, me, o) { const dots = w.mem?.dots || [], has = id => dots.some(p => p.by === id), soon = id => dots.some(p => p.by === id && p.len - p.t < 230); return has(me.id) ? dist(me, o) * .6 + (has(o.id) ? 5 : 0) + (FREE.includes(o.st) || o.st === 'atk' ? 0 : 1) : soon(o.id) ? 1.6 : 0; }
