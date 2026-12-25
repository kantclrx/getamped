// ตัวลอง ?try=leap เท่านั้น: โดดซ้ำกลางอากาศ   เกมปกติไม่มี w.leap จึงไม่มีบรรทัดไหนในนี้ทำงาน
//   กดโดดอีกทีกลางอากาศ ดันก้านด้วย = พุ่งไปทางนั้น ไม่ดัน = ขึ้นสูงอีก   ครั้งเดียวต่อการลอยหนึ่งครั้ง
//   เคยลองพุ่งตามคนที่เพิ่งตีลอยด้วย แล้วเอาออก: ทำสมดุลของพัง ดูตัวเลขใน docs/maps.md
import { DMath as Math } from './dmath.js';
const hyp = Math.hypot, STAND = ['idle', 'walk', 'run', 'guard', 'lower'], show = (f, k) => { f.mv = k; f.mt = 18; };
export const setUp = f => Object.assign(f, { dj: 0, bt: 0, mv: '', mt: 0 });
export function pre(f) { for (const k of ['bt', 'mt']) if (f[k] > 0) f[k]--; if (f.y <= 0 && STAND.includes(f.st)) f.dj = 0; }
export function again(S, w, f, ix, iz, mag) {
  if (f.dj || f.t < 4 || f.buf.jump <= 0) return; const go = mag > .3; f.buf.jump = 0; f.dj = 1; f.vy = go ? 6.4 : 8; if (go) { f.vx = ix * 11; f.vz = iz * 11; f.bt = 14; f.face = Math.atan2(ix, iz); }
  f.t = 0; f.serial++; show(f, go ? 'burst' : 'jump2'); S.emit(w, 'jump2', { id: f.id, x: f.x, y: f.y, z: f.z, dx: go ? ix : 0, dz: go ? iz : 0 });
}
export const swift = (f, top) => f.bt > 0 ? top + f.bt * .3 : top; // เพดานความเร็วกลางอากาศ
// เท้าของบอต (เรียกจาก tread.js)   back = กำลังจะลงนอกเวที ทางกลับอยู่ทางนี้   คืน null = ทำตามสมองเดิม
const dice = (...a) => { let h = 7; for (const v of a) h = (h * 31 + Math.floor(v) + 1) % 2147483647; for (let i = 0; i < 4; i++) h = h * 48271 % 2147483647; return h / 2147483647; };
export function bot(w, me, q, back) {
  if (me.st !== 'jump' || me.dj || me.t < 6) return null; const go = (x, z) => { const l = hyp(x, z) || 1; q.x = x / l; q.z = z / l; q.run = q.jump = true; q.guard = q.atk = q.skill = false; return q; };
  if (back) return me.vy < 0 ? go(...back) : null; const o = w.f[me.tg] && !w.f[me.tg].out ? w.f[me.tg] : w.f.find(f => f !== me && !f.out), d = o ? hyp(o.x - me.x, o.z - me.z) : 0;
  return me.vy < 1.5 && d > 2.6 && d < 7 && dice(w.salt, w.round, me.id, w.tick / 150) < .5 ? go(o.x - me.x, o.z - me.z) : null;
}
