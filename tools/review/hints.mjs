// ตรวจคำใบ้จุดอ่อน: ทำตามคำใบ้แล้วดีขึ้นจริงไหม (ใช้ผ่าน node tools/review.mjs <ของ|all> --hints)
// วิธี: ให้บอตสองตัวเล่นกันจริง พอถึงจังหวะที่คำใบ้พูดถึงก็คัดลอกโลก แล้วให้คนโดนทำต่างกันในแต่ละใบ
//   ตามคำใบ้ / ยืนเฉย / ยกการ์ด / เล่นปกติแบบบอต   ทุกใบเริ่มขยับช้ากว่าสิ่งที่เห็น 15-21 tick (ราว 0.3 วินาที) จบบทแล้วบอตเล่นต่อให้
// เพิ่มของใหม่ = เพิ่มหนึ่งรายการใน HINTS เรียงข้อเดียวกับ weak ในไฟล์ของชิ้นนั้น   ข้อหนึ่งมีหลายฉากได้ (ทำตามข้อความ ทำตามป้าย)
import * as C from './core.mjs'; import { createWorld, step, nextRound, matchOver, MOVES, ITEMS, NONE, HZ } from '../../js/sim.js'; import { think, newBrain } from '../../js/bot.js'; import { KITS } from '../../js/kits/index.js';
import { FAMILY } from './scenes.mjs'; import { weak, LAWS } from '../../js/loot.js'; import { ghost, ready } from '../../js/kits/clock.js'; import { poleOf } from '../../js/kits/mag.js';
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
const parry = (c, i) => ({ guard: i < 2, skill: i === 0 }), holdTap = (c, i) => ({ guard: true, skill: i % 7 === 0 }), late = (c, i) => coming(c) ? side(c) : hit(c, i), early = f => Object.assign((c, i) => f(c, i), { early: 1 }); // กัน+สกิล / หลบของที่ลอยมาก่อนแล้วค่อยเข้า / กดอยู่แล้วก่อนเห็น

// see / on = เริ่มเมื่อไร   near = ระยะ   ok = เงื่อนไขเพิ่ม   fix = ข้อความที่เสนอแทนของเดิม { text, on, cue } (รับไปใช้แล้วให้ลบ fix และฉากเก่าทิ้ง)   len = ทำตามบทนานเท่าไร   far = ดูผลถึงเมื่อไร   end = เลิกทำตามบทเมื่อ
// kind: 'guard' คำใบ้บอกให้กัน (เทียบกับยืนเฉย)   'dont' คำใบ้ห้ามทำ (เทียบกับ bad คือทำสิ่งที่ห้าม)   'open' คำใบ้บอกว่าตอนนี้เปิดช่อง (เทียบกับทำแบบเดียวกันตอนธรรมดาด้วย)
// also = ทางอื่นที่ลองเทียบ   mark = เหตุการณ์ที่คำใบ้สัญญาไว้ นับว่าเกิดกี่ครั้ง
const T = (name, o) => ({ name, near: 5, len: 60, far: 240, ...o });
const inShade = r => c => c.o.k.st === 'up' && hyp(c.o.k.x - c.me.x, c.o.k.z - c.me.z) < r, outShade = c => { const k = c.o.k; if (hyp(k.x - c.me.x, k.z - c.me.z) < 2.4) { let x = c.me.x - k.x, z = c.me.z - k.z; if (hyp(x, z) < .3) { x = c.nz; z = -c.nx; } return go(c, x, z); } return {}; };
const outOf = (g) => c => { const [x, z] = g(c); let a = c.me.x - x, b = c.me.z - z; if (hyp(a, b) < .3) { a = -c.nx; b = -c.nz; } return go(c, a, b); };
// รถสาย 61: อยู่ในทางของรถไหม แล้วออกข้างเลนทางที่ใกล้กว่า
const laneOf = c => { const k = c.o.k, s = Math.sin(k.a), z = Math.cos(k.a), dx = c.me.x - k.x, dz = c.me.z - k.z; return [dx * s + dz * z, dx * z - dz * s, k.big ? 1.45 : .95]; }, inLane = c => c.o.k.s > 0 && Math.abs(laneOf(c)[1]) < laneOf(c)[2] + .4;
const offLane = c => { if (!c.o.k.s || c.o.k.e) return {}; const [, m, l] = laneOf(c), k = c.o.k; if (Math.abs(m) > l + .7) return {}; c.mem.g ??= (m >= 0 ? 1 : -1) * (c.r > c.w.R - 1.6 && (Math.cos(k.a) * c.me.x - Math.sin(k.a) * c.me.z) * m > 0 ? -1 : 1); return go(c, Math.cos(k.a) * c.mem.g, -Math.sin(k.a) * c.mem.g); };
const round = c => { c.mem.s ??= c.me.x * c.nz - c.me.z * c.nx > 0 ? -1 : 1; const r = c.r || 1, s = c.mem.s, k = c.r > c.w.R - 2.6 ? .8 : c.r < 2.4 ? -.6 : 0; return go(c, c.me.z / r * s - c.me.x / r * k, -c.me.x / r * s - c.me.z / r * k); }; // วิ่งวนรอบสนามไม่หยุด
// แม่เหล็กยักษ์: เศษที่นอนอยู่ระหว่างเรากับเขา / กระโดดให้แรงลอดใต้เท้า
const inLine = (c, s) => { const x = s.x - c.me.x, z = s.z - c.me.z, l = hyp(x, z) || 1; return l < 2.6 && l < c.d && (x * c.nx + z * c.nz) / l > .7; }, jumpAt = () => c => { const m = MOVES[c.o.move]; return c.o.st === 'atk' && ['mag_s', 'mag_h', 'mag_x'].includes(c.o.move) && m.from - c.o.t < 12 + c.j * .5 ? jumpNow(c) : {}; };
const seeDragon = c => { const k = c.o.k, l = k.st === 1 ? hyp(c.me.x - k.x, c.me.z - k.z) : c.d + .4; return { guard: (k.st === 1 || c.o.move === 'comet_t' && c.o.st === 'atk' && k.st === 0 && c.o.t > 12) && l < 2.7 + c.j * .1 }; }; // มังกรดาวหาง: ยกการ์ดตอนมันเกือบถึงตัว
export const HINTS = {
  glove: [
    [T('กัน+สกิล', { ...sw('gs'), near: 3.4, follow: parry, also: { หลบข้าง: side }, mark: e => e.type === 'parry' })],
    [T('วิ่งออกข้าง', { ...sw('gb'), near: 9, len: 80, follow: side, mark: e => e.type === 'ballswap' })],
    [T('โดนแปะตราแล้ว การ์ดค้างกดสกิลรัวๆ', { ...evt('hit', (e, c) => e.move === 'g3' && e.to === c.me.id && !e.ko), busy: 1, near: 9, follow: holdTap, also: { กดกันแล้วสกิลทีเดียว: parry, ตีสวน: hit }, mark: e => e.type === 'parry' }),
      T('ป้าย: เห็นหมัดที่สามแล้วทำเลย', { ...sw('g3'), busy: 1, ok: c => c.d < 2, near: 9, len: 70, follow: holdTap, also: { กดกันแล้วสกิลทีเดียว: parry }, mark: e => e.type === 'parry' })],
  ],
  umb: [
    [T('รอหุบแล้วเข้า', { ...sw('up'), near: 3, kind: 'dont', follow: (c, i) => c.o.st === 'atk' && c.o.move === 'up' ? {} : hit(c, i), bad: { ตีรัวไม่ดูป้าย: early(hit) }, also: { ตีเลยพอเห็น: hit }, mark: e => e.type === 'parry' })],
    [T('กัน+สกิล', { ...sw('us', 'uS'), near: 4.6, len: 40, follow: parry, mark: e => e.type === 'parry' })],
    [T('วิ่งห่างจากเขาจนพายุหมด', { ...sw('uu'), busy: 1, near: 12, len: 330, far: 420, by: ['uu'], follow: away, also: { วิ่งวนไม่หยุด: round, ไล่ตีเขา: hit } })],
  ],
  amp: [
    [T('คลื่นใหญ่วิ่งออกข้าง', { ...sw('sh'), near: 7.5, len: 80, follow: side }),
      T('คลื่นเล็กยกการ์ด', { ...sw('ss'), near: 7.5, kind: 'guard', follow: guard })],
    [T('ตีลำโพง', { ...sw('st'), near: 6, len: 150, follow: (c, i) => c.o.box?.st === 'set' ? strikeAt(c, c.o.box.x, c.o.box.z, i) : {}, end: c => (c.mem.set ||= c.o.box?.st === 'set') && c.o.box?.st !== 'set', also: { ไม่สนลำโพงตีเจ้าของ: hit, วิ่งห่างลำโพง: c => c.o.box && hyp(c.o.box.x - c.me.x, c.o.box.z - c.me.z) < 3.6 ? outOf(c => [c.o.box.x, c.o.box.z])(c) : {} }, mark: e => e.type === 'boxhit' })],
    [T('เกาะติดตัว', { see: c => free(c.o) && c.d > 3, near: 6, len: 200, far: 300, follow: hit, also: { ยืนห่าง: c => c.d < 4 ? away(c) : c.d > 5.5 ? go(c, c.nx, c.nz, false) : {} } })],
  ],
  cam: [
    [T('เข้าตอนกรอฟิล์ม', { ...sw('cl'), near: 7, kind: 'open', follow: hit, end: c => c.o.st === 'hurt' || c.o.st === 'air' })],
    [T('ออกห่างแล้วกลับมาแตะเงา', { ...evt('stamp', (e, c) => e.to === c.me.id), busy: 1, near: 9, len: 200, far: 300, follow: c => { const s = c.me.shade; if (!s) return {}; return hyp(s.x - c.me.x, s.z - c.me.z) < 1.45 && !s.arm ? outOf(c => [s.x, s.z])(c) : to(c, s.x, s.z); }, end: c => c.t > 30 && !c.me.shade, also: { ไม่สนเงาตีเขา: hit }, mark: e => e.type === 'wash' })],
    [T('ไม่ตีป้าย ไล่ตัวจริง', { ...sw('cd'), near: 6, len: 120, kind: 'dont', follow: (c, i) => { const k = c.o.cut; if (k && hyp(k.x - c.me.x, k.z - c.me.z) < 2.1) return outOf(c => [k.x, k.z])(c); return hit(c, i); }, bad: { ตีป้าย: (c, i) => c.o.cut ? strikeAt(c, c.o.cut.x, c.o.cut.z, i) : {} }, mark: e => e.type === 'boom' })],
  ],
  kite: [
    [T('วิ่งเข้าไปตี', { ...sw('kite_fly'), near: 8, len: 90, kind: 'open', follow: hit, end: c => c.o.k.st === 'lost', mark: e => e.type === 'kite.cut' })],
    [T('ลากว่าวอยู่ไกล วิ่งออกข้างไม่หยุด', { ...sw('kite_fly'), near: 9, ok: c => c.d > 4, len: 110, follow: side, also: { วิ่งเข้าไปตี: hit } })],
    [T('เกาะติดเขา', { ...sw('kite_u'), near: 8, len: 330, far: 420, follow: hit, also: { วิ่งวนไม่หยุด: round }, mark: e => e.type === 'kite.self' })],
  ],
  clock: [
    [T('กัน+สกิล', { ...sw('clock_s', 'clock_o'), near: 3.4, len: 45, follow: parry }),
      T('เขาสับพลาด เข้าไปตี', { see: c => c.o.st === 'atk' && ['clock_s', 'clock_o'].includes(c.o.move) && c.o.t === MOVES[c.o.move].to + 1 && !c.o.hits.length, near: 4, len: 50, kind: 'open', follow: hit })],
    [T('เขาย้อนเมื่อไรวิ่งตามไปตี', { ...sw('clock_r'), near: 9, kind: 'open', follow: hit })],
    [T('ไปตีหมุด', { ...sw('clock_a'), near: 7, len: 150, follow: (c, i) => c.o.k.pin > 0 ? strikeAt(c, c.o.k.px[0], c.o.k.pz[0], i) : {}, end: c => c.t > 30 && !(c.o.k.pin > 0), also: { ไม่สนหมุดตีเขา: hit }, mark: e => e.type === 'clock.snap' })],
  ],
  seal: [
    [T('หลบเส้นแล้วตีปลายทาง', { ...sw('seal_w', 'seal_h'), near: 6, follow: (c, i) => { const k = c.o.k; if (c.o.st === 'atk' && ['seal_w', 'seal_h'].includes(c.o.move) && c.o.t <= MOVES[c.o.move].from) { const ax = k.tx - c.o.x, az = k.tz - c.o.z, l = hyp(ax, az) || 1; c.mem.s ??= ((c.me.x - c.o.x) * az - (c.me.z - c.o.z) * ax) >= 0 ? 1 : -1; return go(c, az / l * c.mem.s, -ax / l * c.mem.s); } return hit(c, i); }, also: { ตีเขาเลย: hit } })],
    [T('ปักครบสามเล่มแล้วเข้าไปตี', { see: c => free(c.o) && c.o.k.m.length + (c.o.k.tag > 0 ? 1 : 0) > 2, near: 7, len: 90, kind: 'open', follow: hit })],
    [T('ตีตอนง้างตรา', { ...sw('seal_u'), near: 8, len: 140, follow: (c, i) => { c.mem.x0 ??= c.o.x; c.mem.z0 ??= c.o.z; return c.o.st === 'atk' && c.o.move === 'seal_u' && c.o.t > 24 && c.o.t < 110 ? (hyp(c.mem.x0 - c.me.x, c.mem.z0 - c.me.z) > 1 ? to(c, c.mem.x0, c.mem.z0) : {}) : hit(c, i); }, also: { วิ่งหนี: away }, mark: e => e.type === 'seal.snap' })],
  ],
  soul: [
    [T('วิ่งเข้าไปขัด', { ...sw('soul_c'), near: 9, kind: 'open', follow: hit, end: c => c.o.st !== 'atk', mark: e => e.type === 'soul.hush' && e.call })],
    [T('กันตรงเสียงกระดิ่ง', { ...sw('soul_S'), near: 5, len: 70, kind: 'guard', follow: c => { const k = c.o.k.cut; return c.o.t > 28 && k.t > 0 && k.t < 12 + c.j ? guard() : {}; }, also: { ตีเจ้าของก่อนเก็บดาบ: hit }, mark: e => e.type === 'hit' && e.move === 'soul_x' })],
    [T('อัลติตาแมว เข้าไปตีก่อนพุ่ง', { ...sw('soul_u'), near: 9, len: 100, by: ['soul_u'], follow: hit, also: { วิ่งออกข้าง: side } })],
  ],
  ring: [
    [T('เขาอัดไฟค้าง วิ่งเข้าไปตี', { ...sw('ring_h'), near: 8, len: 100, kind: 'open', follow: hit }),
      T('ไฟหอบแล้วเข้าได้อีก', { ...evt('ring.pant', (e, c) => e.id === c.o.id), near: 9, len: 78, kind: 'open', follow: late })],
    [T('พุ่งชน กัน+สกิล', { ...sw('ring_b'), near: 6, follow: parry })],
    [T('วิ่งไม่หยุดตั้งแต่เห็นเงา', { ...sw('ring_u'), near: 9, len: 100, follow: round })],
  ],
  flip: [
    [T('กันตอนเกือบถึงตัว', { ...sw('flip_s', 'flip_r'), near: 8, len: 110, kind: 'guard', follow: c => { const s = coming(c); if (s && s.eta < 11 + c.j) c.mem.g ??= c.t; return c.mem.g !== undefined && c.t < c.mem.g + 24 ? guard() : {}; }, mark: (e, c) => e.type === 'flip.catch' && e.to === c.me.id }), T('ป้าย: ยกการ์ดทันทีค้างไว้', { ...sw('flip_s', 'flip_r'), near: 8, len: 110, kind: 'guard', follow: guard, mark: (e, c) => e.type === 'flip.catch' && e.to === c.me.id })],
    [T('เข้าประชิดตอนแตะไม่อยู่ในมือ', { ...evt('flip.toss', (e, c) => e.id === c.o.id), near: 8, len: 90, kind: 'open', follow: hit }), T('ตีแตะให้ตกขอบ', { ...evt('flip.drop', (e, c) => e.id === c.o.id && hyp(e.x - c.me.x, e.z - c.me.z) < 3.5), near: 9, len: 110, follow: (c, i) => { const k = c.o.k; if (k.st !== 3) return {}; const l = hyp(k.x, k.z) || 1, ix = k.x / l, iz = k.z / l; if (!c.mem.in && hyp(k.x - ix - c.me.x, k.z - iz - c.me.z) > .45) return to(c, k.x - ix, k.z - iz, false); c.mem.in = 1; return { x: ix, z: iz, atk: i % 6 === 0 }; }, also: { ไม่สนแตะตีเขา: hit }, mark: e => e.type === 'flip.lost' })],
    [T('วิ่งไปตีเจ้าของ', { ...sw('flip_u'), near: 8, len: 150, follow: hit, end: c => c.t > 40 && !c.o.k.u, also: { วิ่งวนตลอดไม่หยุด: round }, mark: e => e.type === 'flip.mumoff' })],
  ],
  hero: [
    [T('โพสยาว วิ่งไปเตะ', { ...sw('hero_h'), near: 6, len: 80, follow: hit, end: c => c.o.st !== 'atk', mark: (e, c) => e.type === 'hero.cut' }), T('โพสสั้น ยกการ์ด', { ...sw('hero_s'), near: 6, len: 50, kind: 'guard', long: ['hero_h'], follow: guard, also: { วิ่งไปเตะ: hit, ถอย: away } })],
    [T('แปลงร่างแล้วเข้าไปตี', { ...evt('hero.change', (e, c) => e.id === c.o.id), busy: 1, near: 9, len: 200, far: 330, follow: hit, also: { ถอย: away } })],
    [T('ติดพลุแล้วยกการ์ด', { ...sw('hero_x'), near: 7, busy: 1, ok: c => c.o.k.n > 0, len: 60, kind: 'guard', follow: guard, also: { วิ่งเข้าไป: hit, ถอย: away } })],
  ],
  hook: [
    [T('กันตอนตาวาว (เห็นวาวแล้วกด)', { kind: 'guard', ...evt('hook.shine', (e, c) => e.id === c.o.id), near: 9, len: 40, follow: (c, i) => ({ guard: i < 20 }), mark: e => e.type === 'hook.cut' }), T('ป้าย: กดกันตอนป้ายขึ้น', { kind: 'guard', ...sw('hook_y', 'hook_w', 'hook_l'), near: 9, len: 40, follow: (c, i) => ({ guard: i < 20 }), mark: e => e.type === 'hook.cut' })],
    [T('โดนล่ามแล้วเข้าไปตี', { ...evt('hook.latch', (e, c) => e.id === c.o.id), busy: 1, near: 6, len: 120, far: 300, follow: hit, also: { วิ่งหนี: away } })],
    [T('ควงนาน ก้าวออกข้างแล้วเข้าไปตี', { ...sw('hook_h'), near: 7, len: 90, follow: (c, i) => c.o.k.q || c.o.st === 'atk' && c.o.t < 31 ? side(c) : hit(c, i) }),
      T('ปาสั้น ยกการ์ด', { ...sw('hook_s'), near: 7, len: 50, kind: 'guard', follow: guard })],
  ],
  comet: [
    [T('มังกรพุ่งมา กดกัน', { ...sw('comet_t'), near: 6, len: 60, kind: 'guard', follow: seeDragon, mark: e => e.type === 'comet.glint' }),
      T('กันแล้ววิ่งไปตีเจ้าของ', { ...sw('comet_t'), near: 6, len: 110, kind: 'guard', follow: (c, i) => { const k = c.o.k; if (k.st === 3 && k.w || c.o.st === 'atk' && c.o.move === 'comet_x') c.mem.hit = 1; return c.mem.hit ? hit(c, i) : seeDragon(c); }, also: { กันอย่างเดียวไม่ตาม: seeDragon }, mark: e => e.type === 'comet.glint' })],
    [T('มังกรวนอยู่ ออกจากวงแล้วไปตีเจ้าของ', { ...evt('comet.ring', (e, c) => e.id === c.o.id), near: 9, len: 80, follow: (c, i) => { const k = c.o.k; return k.st === 2 && hyp(c.me.x - k.cx, c.me.z - k.cz) < 1.7 ? outOf(() => [k.cx, k.cz])(c) : hit(c, i); }, also: { ถอย: away } })],
    [T('วงใหญ่ วิ่งออก', { ...sw('comet_u'), near: 9, len: 120, follow: c => { const u = c.o.k.u; return hyp(c.me.x - u.x, c.me.z - u.z) < 3.6 ? to(c, c.me.x * 2 - u.x + .01, c.me.z * 2 - u.z, true) : {}; } })]],
  mag: [
    [T('ติดขั้วแล้วเห็นเขาง้าง วิ่งไปตีให้ขั้วพลิก', { ...sw('mag_s', 'mag_h', 'mag_x'), near: 4.5, len: 60, by: ['mag_pa', 'mag_pr'], ok: c => poleOf(c.o, c.me) !== 0, follow: hit, also: { กระโดดตอนแรงมา: jumpAt(), วิ่งหนี: away }, mark: (e, c) => e.type === 'mag.jolt' })],
    [T('ตีเศษบนพื้นใส่เขา', { see: c => c.o.k.s.some(s => s.st === 0 && inLine(c, s)), near: 6.5, len: 70, follow: (c, i) => { const s = c.o.k.s.filter(s => s.st === 0 && inLine(c, s))[0]; return s ? strikeAt(c, s.x, s.z, i) : {}; }, end: c => c.w.events.some(e => e.type === 'mag.kick'), also: { วิ่งไปตีเขาเลย: hit }, mark: e => e.type === 'mag.kick' })],
    [T('แปะแล้วยกการ์ดจนเด้ง', { ...evt('mag.clang', (e, c) => c.o.k.l.some(q => q.sk > 0 && (q.by === c.me.id || q.id === c.me.id))), near: 3, len: 34, follow: guard, kind: 'guard', also: { ตีเขา: hit }, mark: (e, c) => e.type === 'mag.boing' && e.hold > 0 })],
  ],
  pool: [
    [T('เงาอยู่นอกขอบ เดินให้เงากลับเข้ามา', { see: c => { const k = c.o.k; return k.f > 20 && !c.o.out && free(c.me) && hyp(c.me.x - k.x, c.me.z - k.z) < k.r && hyp(2 * k.x - c.me.x, 2 * k.z - c.me.z) > c.w.R; }, near: 9, len: 70, follow: c => { const k = c.o.k; return k.f > 0 && hyp(2 * k.x - c.me.x, 2 * k.z - c.me.z) > c.w.R - .4 ? to(c, 2 * c.me.x - k.x + .01, 2 * c.me.z - k.z, true) : {}; }, also: { วิ่งเข้ากลางบ่อ: c => to(c, c.o.k.x, c.o.k.z, true), กระโดด: c => ({ jump: c.o.k.f > 14 && c.o.k.f <= 20 }) }, mark: e => e.type === 'pool.over' && e.oops })],
    [T('น้ำหมุน ออกจากบ่อแล้วไปตีเจ้าของ', { ...evt('pool.warn', (e, c) => e.id === c.o.id), near: 9, len: 80, follow: (c, i) => { const k = c.o.k; return k.f > 0 && hyp(c.me.x - k.x, c.me.z - k.z) < k.r + .3 ? outOf(() => [k.x, k.z])(c) : hit(c, i); }, also: { กระโดดตอนใกล้พลิก: c => ({ jump: c.o.k.f > 14 && c.o.k.f <= 20 }) } })],
    [T('จันทร์เต็มดวง พ้นกลางวงแล้วยกการ์ด', { ...sw('pool_u'), near: 9, len: 160, follow: c => { const k = c.o.k; return hyp(c.me.x - k.x, c.me.z - k.z) < 2 && (k.big || c.o.move === 'pool_u') ? outOf(() => [k.x, k.z])(c) : guard(); }, also: { วิ่งออกจากวงเลย: c => hyp(c.me.x - c.o.k.x, c.me.z - c.o.k.z) < 3.6 ? outOf(() => [c.o.k.x, c.o.k.z])(c) : {} } })]],
  bus: [
    [T('ไฟหน้าติดแล้ว ออกจากกรอบกับเลน', { ...evt('bus.lamp', (e, c) => e.id === c.o.id), near: 9, len: 60, far: 260, ok: c => inLane(c), by: ['bus_in', 'bus_b', 'bus_end'], follow: offLane, also: { ไม่สนรถตีเขา: hit, วิ่งหนีเขา: away } })],
    [T('โดนรับขึ้นรถแล้ว กดกระโดด', { ...evt('bus.board', (e, c) => e.to === c.me.id && !c.o.k.big), busy: 1, near: 14, len: 50, far: 200, by: ['bus_end'], follow: (c, i) => ({ jump: i % 10 === 0 }), mark: (e, c) => e.type === 'bus.bell' && e.to === c.me.id })],
    [T('ไฟดับ วิ่งออกข้างเลน', { ...evt('bus.last', (e, c) => e.id === c.o.id), near: 12, len: 60, far: 260, by: ['bus_in', 'bus_u2'], follow: offLane, also: { วิ่งหนีเขา: away, ตีเขา: hit } })],
  ],
  scale: [
    [T('โดนโยงแล้ว วิ่งเข้าไปตี', { ...evt('scale.tie', (e, c) => e.id === c.o.id), busy: 1, near: 9, len: 90, far: 200, follow: hit, also: { กระโดดอย่างเดียว: (c, i) => ({ jump: free(c.me) && i % 50 === 26 }), ยกการ์ด: guard, ถอย: away }, mark: e => ['scale.hop', 'scale.flip'].includes(e.type) && e.own })],
    [T('เขายกเท้าสูง กระโดด', { ...sw('scale_t'), near: 8, len: 40, by: ['scale_t2', 'scale_h1', 'scale_h2'], kind: 'jump', follow: (c, i) => ({ jump: i === 0 }), also: { ยกการ์ด: guard, ถอย: away }, mark: e => e.type === 'scale.stomp' && !e.ok })],
    [T('ฝ่ามือดาวขึ้น วิ่งออกจากวง', { ...sw('scale_u'), near: 9, len: 80, by: ['scale_u1', 'scale_u2'], follow: c => { const g = c.o.k.g; return g.s && hyp(c.me.x - g.x, c.me.z - g.z) < 2 ? outOf(() => [g.x, g.z])(c) : {}; }, also: { ยกการ์ด: guard, กระโดด: (c, i) => ({ jump: i === 0 }) }, mark: e => e.type === 'scale.close' && !e.ok })],
  ],
  pan: [
    [T('ไข่ไหม้แล้วรีบตี', { ...evt('pan.cook', (e, c) => e.id === c.o.id && e.n === 2), near: 7, len: 80, follow: hit, also: { ถอย: away }, mark: e => e.type === 'pan.flare' })],
    [T('โดนโยนแล้วกดทีเดียว', { ...evt('hit', (e, c) => ['pan_t', 'pan_k2'].includes(e.move) && e.to === c.me.id && !e.ko), busy: 1, near: 9, len: 90, follow: c => { if (c.o.move !== 'pan_c' || c.o.st !== 'atk') return {}; c.mem.p ??= c.t + 18 + c.j; return { atk: c.t === c.mem.p }; }, also: { กดรัว: (c, i) => ({ atk: i % 6 === 0 }) }, mark: e => e.type === 'pan.stomp' })],
    [T('ร้อนมือ เข้าไปตี', { ...sw('pan_ow'), near: 8, len: 60, follow: hit, also: { ถอย: away } })],
  ],
};

const add = (item, n, name, o) => HINTS[item][n].push(T('เสนอ: ' + name, o));
// ข้อเสนอแทนข้อที่ใช้ไม่ได้ วัดคู่กับของเดิมทุกครั้ง
add('seal', 0, 'ไปตีปลายทางเลย ไม่ต้องหลบ', { ...sw('seal_w', 'seal_h'), near: 7, follow: hit, fix: { text: 'เขาวาร์ปไปโผล่ตรงมีดที่สว่าง ไม่ต้องหนี วิ่งไปตีตรงนั้นได้เลย', on: ['seal_w', 'seal_h'], cue: 'ตีที่มีดสว่าง!' } });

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
  const w = C.clone(w0), B = B0.map(b => { const { log, ...r } = b; return { ...C.clone(r), log: log.slice() }; }), mem = {}, out = { hit: 0, by: 0, taken: 0, dealt: 0, mark: 0, v: 0 }; if (!w.law) w.f[0].hp = w.f[1].hp = 60; let on = act !== null; // พลังเท่ากันทั้งคู่ ผลจึงมาจากช่วงนี้ล้วนๆ
  for (let t = 1; t <= T_.far && w.phase === 'fight'; t++) {
    if (w.sly === 2) on = false; const q = [think(w, 0, B[0], LV), think(w, 1, B[1], LV)]; if (on) { const c = view(w, me, mem, t, lag, j); if (t > T_.len || (t > lag && T_.end?.(c))) on = false; else { const L = act.early ? 0 : lag; q[me] = { ...NONE, ...(t > L ? act(c, t - L - 1) : {}) }; }; }
    step(w, q); const c = view(w, me, mem, t, lag, j);
    for (const e of w.events) { if (e.type === 'hit') { if (e.to === me && t <= T_.len + 20) { out.hit = 1; if ((T_.by || T_.on)?.some(m => e.move === m || KIN[e.move]?.includes(m))) out.by = 1; } out[e.to === me ? 'taken' : 'dealt'] += e.dmg || 0; } if (T_.mark?.(e, c)) out.mark = 1; }
  }
  out.v = C.worth(w, me); return out;
}
const PAIRS = Object.keys(LAWS).flatMap((a, i, L) => L.slice(i + 1).map(b => [a, b])).filter(p => !(p.includes('sumo') && p.includes('glass')));
export function runHints({ item, foe, want, seeds, known = -1, slow = 0, hunt = 0 }) {
  const tests = (known < 0 ? HINTS[item] || [] : [[KNOWN[known].t]]).flatMap((h, n) => h.map((t, k) => ({ ...t, n, k, key: n + '.' + k }))), out = Object.fromEntries(tests.map(t => [t.key, { rows: [], same: [] }])), done = t => out[t.key].rows.length >= want;
  for (const seed of seeds) {
    if (tests.every(done)) break; const th = hunt ? 1 : seed & 1, me = 1 - th, items = th ? [foe, item] : [item, foe], w = createWorld({ items, seed: seed * 617 + 5, ...(hunt ? { law: PAIRS[seed % PAIRS.length] } : {}) }), B = [newBrain(), newBrain()], rest = {}, ask = {}; let ticks = 0, n = 0; if (hunt) { w.sly = 1; w.time = 15 * HZ; } // ห้องจอมโจร: กฎสองข้อ พลังจริง 100 ยกเดียวจบ เลิกนับเมื่อเขาสลับของกับเราแล้ว
    while (ticks++ < 12000) {
      if (w.phase === 'over' && w.pt > 30) { if (hunt || matchOver(w)) break; nextRound(w, items); }
      step(w, [think(w, 0, B[0], LV), think(w, 1, B[1], LV)]); if (w.sly === 2) break; if (w.phase !== 'fight') continue; const c = view(w, me, {}, 0, 0, 0); if (c.me.out || c.o.out || c.me.hp <= 0 || c.o.hp <= 0) continue;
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
