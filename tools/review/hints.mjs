// ตรวจคำใบ้จุดอ่อน: ทำตามคำใบ้แล้วดีขึ้นจริงไหม (ใช้ผ่าน node tools/review.mjs <ของ|all> --hints)
// วิธี: ให้บอตสองตัวเล่นกันจริง พอถึงจังหวะที่คำใบ้พูดถึงก็คัดลอกโลก แล้วให้คนโดนทำต่างกันในแต่ละใบ
//   ตามคำใบ้ / ยืนเฉย / ยกการ์ด / เล่นปกติแบบบอต   ทุกใบเริ่มขยับช้ากว่าสิ่งที่เห็น 15-21 tick (ราว 0.3 วินาที) จบบทแล้วบอตเล่นต่อให้
// เพิ่มของใหม่ = เพิ่มหนึ่งรายการใน HINTS เรียงข้อเดียวกับ weak ในไฟล์ของชิ้นนั้น   ข้อหนึ่งมีหลายฉากได้ (ทำตามข้อความ ทำตามป้าย)
import * as C from './core.mjs'; import { createWorld, step, nextRound, matchOver, MOVES, ITEMS, NONE } from '../../js/sim.js'; import { think, newBrain } from '../../js/bot.js'; import { KITS } from '../../js/kits/index.js';
import { FAMILY } from './scenes.mjs'; import { weak } from '../../js/loot.js'; import { ghost, ready } from '../../js/kits/clock.js';
const hyp = Math.hypot, LV = 'mid', FREE = ['idle', 'walk', 'run', 'guard', 'lower'];
export const free = f => FREE.includes(f.st) && f.y < .1 && !f.out;

/* ---------- สิ่งที่คนกด: c = { w, me คนโดน, o จอมโจร, d nx nz, r, mem, j เพี้ยนจังหวะ } ---------- */
export const go = (c, x, z, run = true) => { const { me, w, r } = c; if (r > w.R - 1.6 && x * me.x + z * me.z > 0) { const v = (x * me.x + z * me.z) / r; x -= me.x / r * v * 1.15; z -= me.z / r * v * 1.15; } const l = hyp(x, z) || 1; return { x: x / l, z: z / l, run }; }; // ไม่วิ่งตกขอบเอง
export const guard = () => ({ guard: true }), away = c => go(c, -c.nx, -c.nz), to = (c, x, z, run) => go(c, x - c.me.x, z - c.me.z, run);
export const strikeAt = (c, x, z, i) => { const d = hyp(x - c.me.x, z - c.me.z), near = c.me.st === 'run' ? 2.5 : 1.7, q = d > 1 ? to(c, x, z, d > 1.6) : { x: (x - c.me.x) / (d || 1), z: (z - c.me.z) / (d || 1) }; q.atk = d < near && i % 6 === 0; return q; };
export const hit = (c, i) => strikeAt(c, c.o.x, c.o.z, i);
export const side = c => { c.mem.s ??= c.me.x * c.nz - c.me.z * c.nx > 0 ? -1 : 1; return go(c, c.nz * c.mem.s, -c.nx * c.mem.s); };
export const sideHit = (c, i) => { const { o } = c; return o.st === 'atk' && o.t <= MOVES[o.move].to + 1 ? side(c) : hit(c, i); };
const jumpNow = (c, i) => ({ jump: !c.mem.up && (c.mem.up = 1) === 1 });
const coming = c => c.w.shots.filter(s => s.by === c.o.id && (c.me.x - s.x) * s.dx + (c.me.z - s.z) * s.dz > 0).map(s => ({ s, eta: Math.max(0, hyp(c.me.x - s.x, c.me.z - s.z) - .5) / (MOVES[s.move].shot.v * (s.k || 1)) * 60 })).sort((a, b) => a.eta - b.eta)[0];
const jumpShot = (lead, fwd = 0) => c => { const s = coming(c), m = fwd ? go(c, c.nx, c.nz) : {}; return { ...m, ...(s && s.eta < lead + c.j ? jumpNow(c) : {}) }; }; // เล็งจังหวะเอง เพี้ยนได้ ±4 tick
const sw = (...on) => ({ on });
const evt = (type, f = () => 1) => ({ see: c => c.w.events.some(e => e.type === type && f(e, c)) });
const parry = (c, i) => ({ guard: i < 2, skill: i === 0 }), late = (c, i) => coming(c) ? side(c) : hit(c, i), early = f => Object.assign((c, i) => f(c, i), { early: 1 }); // กัน+สกิล / หลบของที่ลอยมาก่อนแล้วค่อยเข้า / กดอยู่แล้วก่อนเห็น

// see / on = เริ่มเมื่อไร   near = ระยะ   ok = เงื่อนไขเพิ่ม   fix = ข้อความที่เสนอแทนของเดิม { text, on, cue } (รับไปใช้แล้วให้ลบ fix และฉากเก่าทิ้ง)   len = ทำตามบทนานเท่าไร   far = ดูผลถึงเมื่อไร   end = เลิกทำตามบทเมื่อ
// kind: 'guard' คำใบ้บอกให้กัน (เทียบกับยืนเฉย)   'dont' คำใบ้ห้ามทำ (เทียบกับ bad คือทำสิ่งที่ห้าม)   'open' คำใบ้บอกว่าตอนนี้เปิดช่อง (เทียบกับทำแบบเดียวกันตอนธรรมดาด้วย)
// also = ทางอื่นที่ลองเทียบ   mark = เหตุการณ์ที่คำใบ้สัญญาไว้ นับว่าเกิดกี่ครั้ง
const T = (name, o) => ({ name, near: 5, len: 60, far: 240, ...o });
const inShade = r => c => c.o.k.st === 'up' && hyp(c.o.k.x - c.me.x, c.o.k.z - c.me.z) < r, outShade = c => { const k = c.o.k; if (hyp(k.x - c.me.x, k.z - c.me.z) < 2.4) { let x = c.me.x - k.x, z = c.me.z - k.z; if (hyp(x, z) < .3) { x = c.nz; z = -c.nx; } return go(c, x, z); } return {}; };
const outOf = (g) => c => { const [x, z] = g(c); let a = c.me.x - x, b = c.me.z - z; if (hyp(a, b) < .3) { a = -c.nx; b = -c.nz; } return go(c, a, b); };
const round = c => { c.mem.s ??= c.me.x * c.nz - c.me.z * c.nx > 0 ? -1 : 1; const r = c.r || 1, s = c.mem.s, k = c.r > c.w.R - 2.6 ? .8 : c.r < 2.4 ? -.6 : 0; return go(c, c.me.z / r * s - c.me.x / r * k, -c.me.x / r * s - c.me.z / r * k); }; // วิ่งวนรอบสนามไม่หยุด
export const HINTS = {
  glove: [
    [T('กัน+สกิล', { ...sw('gs'), near: 3.4, follow: parry, also: { หลบข้าง: side }, mark: e => e.type === 'parry' })],
    [T('โดดตอนลูกถึงตัว', { ...sw('gb'), near: 9, len: 90, follow: jumpShot(15), also: { วิ่งเข้าหาแล้วโดดข้าม: jumpShot(12, 1), วิ่งออกข้าง: side }, mark: e => e.type === 'ballswap' }), T('ป้าย: โดดทันทีที่ป้ายขึ้น', { ...sw('gb'), near: 9, len: 90, follow: jumpNow, mark: e => e.type === 'ballswap' })],
    [T('วิ่งออกจากวง', { ...sw('gj'), near: 6, len: 34, follow: outOf(c => [c.o.t >= 14 ? c.o.tx : c.me.x, c.o.t >= 14 ? c.o.tz : c.me.z]) })],
  ],
  umb: [
    [T('รอหุบแล้วเข้า', { ...sw('up'), near: 3, kind: 'dont', follow: (c, i) => c.o.st === 'atk' && c.o.move === 'up' ? {} : hit(c, i), bad: { ตีรัวไม่ดูป้าย: early(hit) }, also: { ตีเลยพอเห็น: hit }, mark: e => e.type === 'parry' })],
    [T('อ้อมหลัง (เป่าหน้า)', { ...sw('us'), near: 5, follow: (c, i) => c.o.st === 'atk' && c.o.t < 32 ? go(c, c.nz * (c.mem.s ??= c.me.x * c.nz - c.me.z * c.nx > 0 ? -1 : 1) + c.nx * .7, -c.nx * c.mem.s + c.nz * .7) : hit(c, i), also: { วิ่งหนี: away, 'กัน+สกิล': parry } }), T('อ้อมหลัง (เป่ารอบตัว)', { ...sw('uS'), near: 5, follow: (c, i) => c.o.st === 'atk' && c.o.t < 25 ? go(c, c.nz * (c.mem.s ??= c.me.x * c.nz - c.me.z * c.nx > 0 ? -1 : 1) + c.nx * .7, -c.nx * c.mem.s + c.nz * .7) : hit(c, i), also: { วิ่งหนี: away } })],
    [T('ออกจากขอบ', { see: c => c.r > c.w.R - 2.2 && hyp(c.o.x, c.o.z) < c.r - .8 && free(c.o), near: 4.5, len: 50, follow: c => { c.mem.s ??= c.me.x * c.nz - c.me.z * c.nx > 0 ? -1 : 1; return c.r > c.w.R - 3.6 ? go(c, c.nz * c.mem.s - c.me.x / c.r * .9, -c.nx * c.mem.s - c.me.z / c.r * .9) : {}; }, mark: (e, c) => e.type === 'out' && e.id === c.me.id })],
  ],
  amp: [
    [T('โดดตอนคลื่นถึงตัว', { ...sw('ss', 'sh'), near: 7.5, len: 80, follow: jumpShot(16), also: { ยกการ์ดแล้วเข้าไปตี: (c, i) => coming(c) || c.o.st === 'atk' ? guard() : hit(c, i) } }), T('ป้าย: โดดทันทีที่ป้ายขึ้น', { ...sw('ss', 'sh'), near: 7.5, len: 80, follow: jumpNow })],
    [T('ตีลำโพง', { ...sw('st'), near: 6, len: 150, follow: (c, i) => c.o.box?.st === 'set' ? strikeAt(c, c.o.box.x, c.o.box.z, i) : {}, end: c => (c.mem.set ||= c.o.box?.st === 'set') && c.o.box?.st !== 'set', also: { ไม่สนลำโพงตีเจ้าของ: hit, วิ่งห่างลำโพง: c => c.o.box && hyp(c.o.box.x - c.me.x, c.o.box.z - c.me.z) < 3.6 ? outOf(c => [c.o.box.x, c.o.box.z])(c) : {} }, fix: { text: 'ลำโพงที่ทิ้งไว้ตีทีเดียวก็ปลิวกลับบ้าน พื้นตรงนั้นเลิกเต้น', on: ['st'], cue: 'ตีลำโพงกลับ!' }, mark: e => e.type === 'boxhit' })],
    [T('เกาะติดตัว', { see: c => free(c.o) && c.d > 3, near: 6, len: 200, far: 300, follow: hit, also: { ยืนห่าง: c => c.d < 4 ? away(c) : c.d > 5.5 ? go(c, c.nx, c.nz, false) : {} } })],
  ],
  cam: [
    [T('เข้าตอนกรอฟิล์ม', { ...sw('cl'), near: 7, kind: 'open', follow: hit, end: c => c.o.st === 'hurt' || c.o.st === 'air' })],
    [T('ออกห่างแล้วกลับมาแตะเงา', { ...evt('stamp', (e, c) => e.to === c.me.id), busy: 1, near: 9, len: 200, far: 300, follow: c => { const s = c.me.shade; if (!s) return {}; return hyp(s.x - c.me.x, s.z - c.me.z) < 1.45 && !s.arm ? outOf(c => [s.x, s.z])(c) : to(c, s.x, s.z); }, end: c => c.t > 30 && !c.me.shade, also: { ไม่สนเงาตีเขา: hit }, mark: e => e.type === 'wash' })],
    [T('ไม่ตีป้าย ไล่ตัวจริง', { ...sw('cd'), near: 6, len: 120, kind: 'dont', follow: (c, i) => { const k = c.o.cut; if (k && hyp(k.x - c.me.x, k.z - c.me.z) < 2.1) return outOf(c => [k.x, k.z])(c); return hit(c, i); }, bad: { ตีป้าย: (c, i) => c.o.cut ? strikeAt(c, c.o.cut.x, c.o.cut.z, i) : {} }, mark: e => e.type === 'boom' })],
  ],
  kite: [
    [T('วิ่งเข้าไปตี', { ...sw('kite_fly'), near: 8, len: 90, kind: 'open', follow: hit, end: c => c.o.k.st === 'lost', mark: e => e.type === 'kite.cut' })],
    [T('โดดทันที', { ...sw('kite_zap', 'kite_big'), near: 9, ok: inShade(3), len: 40, follow: jumpNow, also: { วิ่งออกจากเงา: outShade }, mark: e => e.type === 'hit' && /kite_(zap|big)/.test(e.move) })],
    [T('เกาะติดเขา', { ...sw('kite_u'), near: 8, len: 330, far: 420, follow: hit, also: { วิ่งวนไม่หยุด: round }, mark: e => e.type === 'kite.self' })],
  ],
  clock: [
    [T('เบี่ยงข้างแล้วตี', { ...sw('clock_s', 'clock_o'), near: 3.4, follow: sideHit, also: { 'กัน+สกิล': parry } })],
    [T('ป้าย: วิ่งไปตัวอดีตตอนเขาย้อน', { ...sw('clock_r'), near: 9, len: 40, kind: 'open', follow: (c, i) => { if (c.o.t <= 19 && c.o.move === 'clock_r') { const g = [c.o.k.px[0] ?? c.o.x, c.o.k.pz[0] ?? c.o.z]; return to(c, g[0], g[1]); } return hit(c, i); } }),
      T('ไปรอที่ตัวอดีตก่อน', { see: c => ready(c.o) && free(c.o) && hyp(ghost(c.o)[0] - c.o.x, ghost(c.o)[1] - c.o.z) > 1.2, near: 6, len: 150, far: 300, follow: (c, i) => { if (c.o.st === 'atk' && c.o.move === 'clock_r') return c.o.t > 18 ? hit(c, i) : {}; const g = ghost(c.o); return hyp(g[0] - c.me.x, g[1] - c.me.z) > .5 ? to(c, g[0], g[1]) : {}; }, end: c => c.mem.r && c.o.move !== 'clock_r' || (c.mem.r ||= c.o.move === 'clock_r' && c.o.st === 'atk', false), mark: e => e.type === 'hit' && e.move === 'clock_r' })],
    [T('ไปตีหมุด', { ...sw('clock_a'), near: 7, len: 150, follow: (c, i) => c.o.k.pin > 0 ? strikeAt(c, c.o.k.px[0], c.o.k.pz[0], i) : {}, end: c => c.t > 30 && !(c.o.k.pin > 0), also: { ไม่สนหมุดตีเขา: hit }, mark: e => e.type === 'clock.snap' })],
  ],
  seal: [
    [T('หลบเส้นแล้วตีปลายทาง', { ...sw('seal_w', 'seal_h'), near: 6, follow: (c, i) => { const k = c.o.k; if (c.o.st === 'atk' && ['seal_w', 'seal_h'].includes(c.o.move) && c.o.t <= MOVES[c.o.move].from) { const ax = k.tx - c.o.x, az = k.tz - c.o.z, l = hyp(ax, az) || 1; c.mem.s ??= ((c.me.x - c.o.x) * az - (c.me.z - c.o.z) * ax) >= 0 ? 1 : -1; return go(c, az / l * c.mem.s, -ax / l * c.mem.s); } return hit(c, i); }, also: { ตีเขาเลย: hit } })],
    [T('ตีมีดออกขอบ', { see: c => c.o.k.m.some(p => p[4] === 1 && hyp(p[0], p[1]) > c.w.R - 4.2 && hyp(p[0] - c.me.x, p[1] - c.me.z) < 3), near: 9, len: 110, far: 330, follow: (c, i) => { const p = c.mem.p ||= c.o.k.m.filter(p => p[4] === 1).sort((a, b) => hyp(a[0] - c.me.x, a[1] - c.me.z) - hyp(b[0] - c.me.x, b[1] - c.me.z))[0]; if (!p) return {}; const q = c.o.k.m.find(k => hyp(k[0] - p[0], k[1] - p[1]) < .3); if (!q || q[4] !== 1) return {}; const l = hyp(p[0], p[1]), ix = p[0] / l, iz = p[1] / l, sx = p[0] - ix * 1, sz = p[1] - iz * 1; if (!c.mem.in && hyp(sx - c.me.x, sz - c.me.z) > .45) return to(c, sx, sz, hyp(sx - c.me.x, sz - c.me.z) > 1.2); c.mem.in = 1; return { x: ix, z: iz, atk: i % 6 === 0 }; }, mark: e => e.type === 'seal.oops' })],
    [T('ตีตอนง้างตรา', { ...sw('seal_u'), near: 8, len: 140, follow: (c, i) => { c.mem.x0 ??= c.o.x; c.mem.z0 ??= c.o.z; return c.o.st === 'atk' && c.o.move === 'seal_u' && c.o.t > 24 && c.o.t < 110 ? (hyp(c.mem.x0 - c.me.x, c.mem.z0 - c.me.z) > 1 ? to(c, c.mem.x0, c.mem.z0) : {}) : hit(c, i); }, also: { วิ่งหนี: away }, mark: e => e.type === 'seal.snap' })],
  ],
  soul: [
    [T('วิ่งเข้าไปขัด', { ...sw('soul_c'), near: 9, kind: 'open', follow: hit, end: c => c.o.st !== 'atk', mark: e => e.type === 'soul.hush' && e.call })],
    [T('กันตรงเสียงกระดิ่ง', { ...sw('soul_S'), near: 5, len: 70, kind: 'guard', follow: c => { const k = c.o.k.cut; return c.o.t > 28 && k.t > 0 && k.t < 12 + c.j ? guard() : {}; }, also: { ตีเจ้าของก่อนเก็บดาบ: hit }, fix: { text: 'โดนฟันผ่านแล้วยังไม่เจ็บ กันให้ตรงเสียงกระดิ่งก็รอด', on: ['soul_S'], cue: 'รอกระดิ่ง!' }, mark: e => e.type === 'hit' && e.move === 'soul_x' }), T('ป้าย: ยกการ์ดทันทีค้างไว้', { ...sw('soul_S'), near: 5, len: 70, kind: 'guard', follow: guard, mark: e => e.type === 'hit' && e.move === 'soul_x' })],
    [T('ล่อให้ฟันลม', { see: c => free(c.o) && !c.o.k.rel && !c.o.k.off, near: 3.4, len: 420, far: 480, follow: (c, i) => c.o.k.off ? hit(c, i) : c.d < 2.7 ? away(c) : c.d > 3.6 ? go(c, c.nx, c.nz, false) : {}, also: { ไล่ตีตามปกติ: hit }, mark: e => e.type === 'soul.huff' })],
  ],
  ring: [
    [T('เข้าไปตีตอนไฟหอบ', { ...evt('ring.pant', (e, c) => e.id === c.o.id), near: 9, len: 78, kind: 'open', follow: late }), T('หลบไฟดวงใหญ่พ้นแล้วเข้าไปตีตอนหอบ', { see: c => c.o.k.c === 58, near: 9, len: 58, kind: 'open', follow: hit }), T('ป้าย: เข้าไปทันทีที่ป้ายขึ้น', { ...sw('ring_s', 'ring_h'), near: 8, kind: 'open', follow: hit, mark: e => e.type === 'ring.pant' })],
    [T('แค่หลบ', { on: ['ring_s', 'ring_h'], ok: c => c.o.k.a >= 2 && hyp(c.o.x, c.o.z) > c.w.R - 2.6, near: 8, len: 100, far: 240, follow: side, mark: (e, c) => ['out', 'slip', 'ring.save', 'grab'].includes(e.type) && e.id === c.o.id })],
    [T('วิ่งตอนวงหยุดตาม', { ...sw('ring_u'), near: 9, len: 100, follow: c => { if (c.o.t >= 80) c.mem.g ??= c.t; return c.mem.g !== undefined && c.t >= c.mem.g + c.lag ? outOf(c => [c.o.k.tx, c.o.k.tz])(c) : {}; }, also: { วิ่งวนตลอดไม่หยุด: round, วิ่งแล้วโดดตอนลง: c => c.o.t >= 84 + c.j ? jumpNow(c) : round(c) } }), T('ป้าย: วิ่งออกทันที', { ...sw('ring_u'), near: 9, len: 100, follow: outOf(c => [c.o.k.tx || c.o.x, c.o.k.tz || c.o.z]) })],
  ],
  flip: [
    [T('กันตอนเกือบถึงตัว', { ...sw('flip_s', 'flip_r'), near: 8, len: 110, kind: 'guard', follow: c => { const s = coming(c); if (s && s.eta < 11 + c.j) c.mem.g ??= c.t; return c.mem.g !== undefined && c.t < c.mem.g + 24 ? guard() : {}; }, mark: (e, c) => e.type === 'flip.catch' && e.to === c.me.id }), T('ป้าย: ยกการ์ดทันทีค้างไว้', { ...sw('flip_s', 'flip_r'), near: 8, len: 110, kind: 'guard', follow: guard, mark: (e, c) => e.type === 'flip.catch' && e.to === c.me.id })],
    [T('เข้าประชิดตอนแตะไม่อยู่ในมือ', { ...evt('flip.toss', (e, c) => e.id === c.o.id), near: 8, len: 90, kind: 'open', follow: hit }), T('ตีแตะให้ตกขอบ', { ...evt('flip.drop', (e, c) => e.id === c.o.id && hyp(e.x - c.me.x, e.z - c.me.z) < 3.5), near: 9, len: 110, follow: (c, i) => { const k = c.o.k; if (k.st !== 3) return {}; const l = hyp(k.x, k.z) || 1, ix = k.x / l, iz = k.z / l; if (!c.mem.in && hyp(k.x - ix - c.me.x, k.z - iz - c.me.z) > .45) return to(c, k.x - ix, k.z - iz, false); c.mem.in = 1; return { x: ix, z: iz, atk: i % 6 === 0 }; }, also: { ไม่สนแตะตีเขา: hit }, mark: e => e.type === 'flip.lost' })],
    [T('วิ่งไปตีเจ้าของ', { ...sw('flip_u'), near: 8, len: 150, follow: hit, end: c => c.t > 40 && !c.o.k.u, also: { วิ่งวนตลอดไม่หยุด: round }, mark: e => e.type === 'flip.mumoff' })],
  ],
  hero: [
    [T('โพสยาว วิ่งไปเตะ', { ...sw('hero_h'), near: 6, len: 80, follow: hit, end: c => c.o.st !== 'atk', mark: (e, c) => e.type === 'hero.cut' }), T('โพสสั้น ยกการ์ด', { ...sw('hero_s'), near: 6, len: 50, kind: 'guard', long: ['hero_h'], follow: guard, also: { วิ่งไปเตะ: hit, ถอย: away } })],
    [T('ถอยไปไกล', { ...sw('hero_s', 'hero_h'), near: 5.5, len: 90, follow: away, end: c => c.t > 30 && c.o.st !== 'atk', mark: e => e.type === 'hero.change' })],
    [T('ติดพลุแล้วยกการ์ด', { ...sw('hero_x'), near: 7, busy: 1, ok: c => c.o.k.n > 0, len: 60, kind: 'guard', follow: guard, also: { วิ่งเข้าไป: hit, ถอย: away } })],
  ],
  hook: [
    [T('กันตอนตาวาว (เห็นวาวแล้วกด)', { kind: 'guard', ...evt('hook.shine', (e, c) => e.id === c.o.id), near: 9, len: 40, follow: (c, i) => ({ guard: i < 20 }), mark: e => e.type === 'hook.cut' }), T('ป้าย: กดกันตอนป้ายขึ้น', { kind: 'guard', ...sw('hook_y', 'hook_w', 'hook_l'), near: 9, len: 40, follow: (c, i) => ({ guard: i < 20 }), mark: e => e.type === 'hook.cut' })],
    [T('วิ่งหนีจนโซ่ตึง', { see: c => c.o.k.on === 1 && free(c.o), near: 9, len: 60, follow: away, mark: (e, c) => e.type === 'hook.jerk' && e.to === c.o.id }), T('วิ่งหนีตอนเขาง้าง', { see: c => c.o.k.on === 1 && c.o.st === 'atk' && c.o.t === 1, near: 9, len: 60, follow: away, mark: (e, c) => e.type === 'hook.jerk' && e.to === c.o.id })],
    [T('กุญแจกัดพื้น เข้าไปเตะ', { ...evt('hook.floor', (e, c) => e.id === c.o.id), near: 9, kind: 'open', follow: hit }), T('ป้าย: ก้าวหลบแล้วเข้าไป', { ...sw('hook_s', 'hook_h'), near: 7, len: 110, follow: sideHit, mark: (e, c) => e.type === 'hook.floor' })],
  ],
};

const add = (item, n, name, o) => HINTS[item][n].push(T('เสนอ: ' + name, o));
// ข้อเสนอแทนข้อที่ใช้ไม่ได้ วัดคู่กับของเดิมทุกครั้ง
add('glove', 1, 'วิ่งออกข้าง', { ...sw('gb'), near: 9, len: 80, follow: side, fix: { text: 'ลูกวาร์ปวิ่งตรงเลียดพื้น วิ่งออกข้างทันที ยิ่งตอนเขาร่วงยิ่งห้ามโดน', on: ['gb'], cue: 'วิ่งออกข้าง!' } });
add('glove', 2, 'วิ่งไว้ตั้งแต่เขากระโดด', { ...evt('jump', (e, c) => e.id === c.o.id), near: 6, len: 60, by: ['gj'], follow: round, fix: { text: 'เขากระโดดเมื่อไรให้วิ่งไว้ไม่หยุด เขาจะหายตัวมาลงตรงที่เรายืนนิ่ง' } });
add('umb', 1, 'กัน+สกิล', { ...sw('us', 'uS'), near: 4.6, len: 40, follow: parry, fix: { text: 'เขากางร่มง้างจะเป่า กดกันแล้วสกิล รับลมไว้แล้วสวนกลับได้', on: ['us', 'uS'], cue: 'กัน+สกิล!' } });
add('umb', 2, 'ใกล้ขอบก็บุกใส่', { see: HINTS.umb[2][0].see, near: 4.5, len: 50, follow: hit, fix: { text: 'หลังชิดขอบอย่ามัวเดินหนี บุกใส่เขาเลย ร่มรอจังหวะเป่าเราตกอยู่' } });
add('amp', 0, 'คลื่นเล็กยกการ์ด', { ...sw('ss'), near: 7.5, kind: 'guard', follow: guard });
add('amp', 0, 'คลื่นใหญ่วิ่งออกข้าง', { ...sw('sh'), near: 7.5, len: 80, follow: side, fix: { text: 'คลื่นเล็กยกการ์ดรับได้ ถ้าง้างนานเป็นคลื่นใหญ่ให้วิ่งออกข้าง', on: ['sh'], cue: 'วิ่งออกข้าง!' } });
add('kite', 1, 'ลากว่าวอยู่ไกล วิ่งออกข้างไม่หยุด', { ...sw('kite_fly'), near: 9, ok: c => c.d > 4, len: 110, follow: side, also: { วิ่งเข้าไปตี: hit }, fix: { text: 'เขาลากว่าวอยู่ไกลเกินจะเข้าไปตี ให้วิ่งออกข้างไม่หยุด ฟ้าผ่าตามไม่ทัน' } });
add('clock', 0, 'กัน+สกิล', { ...sw('clock_s', 'clock_o'), near: 3.4, len: 45, follow: parry, fix: { text: 'เห็นเข็มเงื้อขึ้นให้กดกันแล้วสกิล ถ้าเขาสับพลาดเข็มจะค้าง รีบเข้าไปตี', on: ['clock_s', 'clock_o'], cue: 'กัน+สกิล!' } });
add('clock', 0, 'เขาสับพลาด เข้าไปตี', { see: c => c.o.st === 'atk' && ['clock_s', 'clock_o'].includes(c.o.move) && c.o.t === MOVES[c.o.move].to + 1 && !c.o.hits.length, near: 4, len: 50, kind: 'open', follow: hit });
add('clock', 1, 'เขาย้อนเมื่อไรวิ่งตามไปตี', { ...sw('clock_r'), near: 9, kind: 'open', follow: hit, fix: { text: 'เขาย้อนไปโผล่ที่ตัวอดีตแล้วจะยืนโล่งครู่หนึ่ง รีบวิ่งตามไปตี', on: ['clock_r'], cue: 'ตามไปตี!' } });
add('seal', 0, 'ไปตีปลายทางเลย ไม่ต้องหลบ', { ...sw('seal_w', 'seal_h'), near: 7, follow: hit, fix: { text: 'เขาวาร์ปไปโผล่ตรงมีดที่สว่าง ไม่ต้องหนี วิ่งไปตีตรงนั้นได้เลย', on: ['seal_w', 'seal_h'], cue: 'ตีที่มีดสว่าง!' } });
add('seal', 1, 'ปักครบสามเล่มแล้วเข้าไปตี', { see: c => free(c.o) && c.o.k.m.length + (c.o.k.tag > 0 ? 1 : 0) > 2, near: 7, len: 90, kind: 'open', follow: hit, fix: { text: 'เขามีมีดแค่สามเล่ม ปักหมดมือแล้วปาไม่ได้อีก รีบเข้าไปตีตอนนั้น' } });
add('soul', 2, 'อัลติตาแมว วิ่งออกข้าง', { ...sw('soul_u'), near: 9, len: 100, by: ['soul_u'], follow: side, also: { เข้าไปตี: hit }, fix: { text: 'อัลติตาแมวพุ่งฟันเป็นเส้นตรงและกันไม่อยู่ เห็นเขาย่อตัวให้วิ่งออกข้าง', on: ['soul_u'], cue: 'วิ่งออกข้าง!' } });
add('ring', 0, 'กดไฟค้างไว้ วิ่งเข้าไปตี', { ...sw('ring_h'), near: 8, len: 100, kind: 'open', follow: hit, fix: { text: 'เขาอัดไฟค้างไว้ให้วิ่งเข้าไปตีก่อน พ่นสุดเสียงแล้วไฟจะหอบ เข้าได้อีก', on: ['ring_h'], cue: 'เข้าไปตี!' } });
add('ring', 1, 'พุ่งชน กัน+สกิล', { ...sw('ring_b'), near: 6, follow: parry, fix: { text: 'เขาหันหลังพ่นไฟเพื่อพุ่งมาชนเรา กดกันแล้วสกิล รับไว้แล้วสวนกลับได้', on: ['ring_b'], cue: 'กัน+สกิล!' } });
add('ring', 2, 'วิ่งไม่หยุดตั้งแต่เห็นเงา', { ...sw('ring_u'), near: 9, len: 100, follow: round, fix: { text: 'เห็นเงาเขาแพะบนพื้น ให้วิ่งไม่หยุดจนกว่ามันจะตกลงมา เงาตามคนวิ่งไม่ทัน', on: ['ring_u'], cue: 'วิ่งอย่าหยุด!' } });
add('hero', 1, 'แปลงร่างแล้วเข้าไปตี', { ...evt('hero.change', (e, c) => e.id === c.o.id), busy: 1, near: 9, len: 200, far: 330, follow: hit, also: { ถอย: away }, fix: { text: 'แปลงร่างแล้วอย่าหนี เข้าไปตี ทุกทีที่โดน เวลาเป็นฮีโร่จะหดลง' } });
add('hook', 1, 'โดนล่ามแล้วเข้าไปตี', { ...evt('hook.latch', (e, c) => e.id === c.o.id), busy: 1, near: 6, len: 120, far: 300, follow: hit, also: { วิ่งหนี: away }, fix: { text: 'โดนล่ามแล้วอย่าวิ่งหนี เข้าประชิดตีเขาเลย' } });
add('hook', 2, 'ควงนาน ก้าวออกข้างแล้วเข้าไปตี', { ...sw('hook_h'), near: 7, len: 90, follow: (c, i) => c.o.k.q || c.o.st === 'atk' && c.o.t < 31 ? side(c) : hit(c, i), fix: { text: 'เขาควงโซ่นานคือจะปาไกล ก้าวออกข้างแล้วเข้าไปตี ถ้าปาสั้นให้ยกการ์ด', on: ['hook_h'], cue: 'ก้าวหลบ!' } });
add('hook', 2, 'ปาสั้น ยกการ์ด', { ...sw('hook_s'), near: 7, len: 50, kind: 'guard', follow: guard });

// คำใบ้ที่รู้คำตอบอยู่แล้ว ไว้ตรวจตัวเครื่องมือ (node tools/review.mjs --hints --selftest)   n = ผลเล็ก ต้องใช้ตัวอย่างกี่เท่า
export const KNOWN = [
  { item: 'ring', want: 'ใช้ได้', about: 'จริง: วิ่งไม่หยุดตอนเงาเขาแพะ', t: T('จริง', { ...sw('ring_u'), near: 9, len: 100, follow: round }) },
  { item: 'hero', want: 'คำใบ้ผิด', n: 3, about: 'เท็จ: วิ่งไปเตะโพสสั้น (คำใบ้เก่าที่เคยทำให้คนโดน)', t: T('เท็จ', { ...sw('hero_s'), near: 6, len: 50, long: ['hero_h'], follow: hit }) },
  { item: 'kite', want: 'คำใบ้ผิด', about: 'เท็จ: ยืนนิ่งตอนเขาลากว่าว', t: T('เท็จ', { ...sw('kite_fly'), near: 9, len: 90, follow: () => ({}) }) },
  { item: 'umb', want: 'ไม่ดีกว่ายกการ์ด', about: 'หลอก: คำใบ้ที่ทำแล้วเท่ากับยกการ์ดเป๊ะ', t: T('หลอก', { ...sw('us'), near: 5, follow: guard }) },
];

/* ---------- เล่นจริงแล้วแยกโลก ---------- */
// ท่าที่คำใบ้พูดถึงทำให้โดนด้วยท่าไหนบ้าง (ของที่ปล่อยออกมาใช้ชื่อท่าอื่น)
const KIN = { ...Object.fromEntries(Object.entries(FAMILY).map(([k, v]) => [k, [v].flat()])), kite_ub: ['kite_u'], hook_yb: ['hook_y'], hook_wf: ['hook_w'], hook_lb: ['hook_l'], hook_sb: ['hook_s', 'hook_h'], hook_sm: ['hook_s', 'hook_h'], hook_ub: ['hook_u'], hook_uf: ['hook_u'] };
const view = (w, me, mem, t, lag, j) => { const a = w.f[me], o = w.f[1 - me], dx = o.x - a.x, dz = o.z - a.z, d = hyp(dx, dz) || .01; return { w, me: a, o, d, nx: dx / d, nz: dz / d, r: hyp(a.x, a.z) || .01, mem, t, lag, j }; };
function branch(w0, B0, me, T_, act, lag, j) {
  const w = C.clone(w0), B = B0.map(b => { const { log, ...r } = b; return { ...C.clone(r), log: log.slice() }; }), mem = {}, out = { hit: 0, by: 0, taken: 0, dealt: 0, mark: 0, v: 0 }; w.f[0].hp = w.f[1].hp = 60; let on = act !== null; // พลังเท่ากันทั้งคู่ ผลจึงมาจากช่วงนี้ล้วนๆ
  for (let t = 1; t <= T_.far && w.phase === 'fight'; t++) {
    const q = [think(w, 0, B[0], LV), think(w, 1, B[1], LV)]; if (on) { const c = view(w, me, mem, t, lag, j); if (t > T_.len || (t > lag && T_.end?.(c))) on = false; else { const L = act.early ? 0 : lag; q[me] = { ...NONE, ...(t > L ? act(c, t - L - 1) : {}) }; }; }
    step(w, q); const c = view(w, me, mem, t, lag, j);
    for (const e of w.events) { if (e.type === 'hit') { if (e.to === me && t <= T_.len + 20) { out.hit = 1; if ((T_.by || T_.on)?.some(m => e.move === m || KIN[e.move]?.includes(m))) out.by = 1; } out[e.to === me ? 'taken' : 'dealt'] += e.dmg || 0; } if (T_.mark?.(e, c)) out.mark = 1; }
  }
  out.v = C.worth(w, me); return out;
}
export function runHints({ item, foe, want, seeds, known = -1, slow = 0 }) {
  const tests = (known < 0 ? HINTS[item] || [] : [[KNOWN[known].t]]).flatMap((h, n) => h.map((t, k) => ({ ...t, n, k, key: n + '.' + k }))), out = Object.fromEntries(tests.map(t => [t.key, { rows: [], same: [] }])), done = t => out[t.key].rows.length >= want;
  for (const seed of seeds) {
    if (tests.every(done)) break; const th = seed & 1, me = 1 - th, items = th ? [foe, item] : [item, foe], w = createWorld({ items, seed: seed * 617 + 5 }), B = [newBrain(), newBrain()], rest = {}, ask = {}; let ticks = 0, n = 0;
    while (ticks++ < 12000) {
      if (w.phase === 'over' && w.pt > 30) { if (matchOver(w)) break; nextRound(w, items); }
      step(w, [think(w, 0, B[0], LV), think(w, 1, B[1], LV)]); if (w.phase !== 'fight') continue; const c = view(w, me, {}, 0, 0, 0); if (c.me.out || c.o.out || c.me.hp <= 0 || c.o.hp <= 0) continue;
      for (const t of tests) {
        const wants = ask[t.key] ||= [], go_ = (list, same) => {
          const h = (seed * 7919 + ticks * 31 + n++ * 13) >>> 0, lag = 15 + slow + h % 7, j = (h >> 5) % 9 - 4, run = a => branch(w, B, me, t, a, lag, j);
          const r = { follow: run(t.follow), idle: same ? null : run(() => ({})), guard: run(guard) }; if (!same) { r.play = run(null); for (const [k, a] of Object.entries({ ...t.also, ...t.bad })) r[k] = run(a); } list.push(r);
        };
        // ตัวเทียบของคำใบ้ "เปิดช่อง": ทำแบบเดียวกันที่ระยะเดียวกัน ตอนเขาไม่ได้ทำอะไร
        if (t.kind === 'open' && wants.length && free(c.o) && free(c.me) && !(rest[t.key] > ticks)) { const i = wants.findIndex(d => Math.abs(d - c.d) < .35); if (i >= 0) { wants.splice(i, 1); rest[t.key] = ticks + 45; go_(out[t.key].same, true); } }
        if (done(t) || rest[t.key] > ticks || c.d > t.near) continue;
        const e = t.on && w.events.find(e => e.type === 'swing' && e.id === c.o.id && t.on.includes(e.move)); if (t.on ? !e : !t.see(c)) continue;
        if (!t.busy && !free(c.me) || t.ok && !t.ok(c)) continue; if (t.long && B[1 - me].load > 0) continue; // บอตตั้งใจกดค้าง ไม่ใช่โพสสั้น
        rest[t.key] = ticks + 75; if (t.kind === 'open') wants.push(c.d); go_(out[t.key].rows, false);
      }
    }
  }
  return out;
}
export const hintsOf = item => weak(item, KITS);
