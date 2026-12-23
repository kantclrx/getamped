// ฉากทดลอง ใช้พิสูจน์ว่าระบบพื้นพูดได้ครบทุกแบบ ไม่ใช่ของจริงและไม่อยู่ในเกม   โหลดไฟล์นี้แล้วฉากจะโผล่ใน MAPS
import { MAPS, slab, disc, wedge, cut } from '../../js/maps.js'; import { DMath } from '../../js/dmath.js';
const { sin, cos, PI, min, max } = DMath, never = [1e7, 1], isNum = v => typeof v === 'number' && Number.isFinite(v), nums = (l, n) => Array.isArray(l) && l.length === n && l.every(isNum), near = (f, x, z) => DMath.hypot(f.x - x, f.z - z);
export const LAB = {
  // รูปนิ่ง
  l_big: { round: 1, close: [40 * 60, 20 * 60], R: q => 12 - 8 * q.u },
  l_isles: { close: never, R: () => 4, land: () => [slab(-7, 0, 4, 4, 1.5), slab(7, 0, 4, 4, 1.5), slab(0, 0, 4, 1.1), disc(0, 8, 2.6)], spawn: (i, n) => [(i % 2 ? 7 : -7) + (i & 4 ? 1.2 : -1.2), i & 2 ? 1.4 : -1.4] },
  l_hole: { close: never, R: () => 3, land: () => [slab(0, 0, 9, 7, 3), cut(disc(0, 0, 2.2))], spawn: (i, n) => [sin(2 * PI * i / n) * 5.6, cos(2 * PI * i / n) * 4.6] },
  // แผ่นวิ่งไปมาตามเวลาอย่างเดียว
  l_ferry: { close: never, R: () => 3, land: q => [slab(-7, 0, 3, 5, 1), slab(7, 0, 3, 5, 1), slab(sin(q.t / 150) * 2.2, 0, 1.7, 2.2, .5, q.t / 400, { tone: 1 })] },
  // พิซซ่าแปดชิ้น: ยืนคนเดียวนานไปชิ้นนั้นหาย
  l_pizza: { close: never, R: () => 12, land: q => [disc(0, 0, 12), ...q.mem.left.map((v, i) => v > 0 ? { ...cut(wedge(0, 0, 13, (i + .5) * PI / 4, PI / 8)), m: 0 } : cut(wedge(0, 0, 13, (i + .5) * PI / 4, PI / 8))), disc(0, 0, 2.4)],
    start: () => ({ left: [240, 240, 240, 240, 240, 240, 240, 240] }), fits: m => nums(m.left, 8),
    tick(S, w, m) { const on = m.left.map(() => 0); for (const f of w.f) if (!f.out && S.hyp(f.x, f.z) > 2.4) on[S.Math.floor((S.Math.atan2(f.x, f.z) + 2 * PI) % (2 * PI) / (PI / 4)) % 8]++; return { left: m.left.map((v, i) => v <= 0 ? 0 : on[i] !== 1 ? 240 : (v === 1 && S.emit(w, 'slice', { n: i }), v - 1)) }; } },
  // จานหมุนในขอบนิ่ง: ตีทัพพีแล้วหมุนเร็ว คนไถลออก
  l_table: { close: never, R: () => 10, land: q => [disc(0, 0, 10), disc(0, 0, 7.5, { a: q.mem.a, s: sin(q.mem.a), k: cos(q.mem.a), tone: 1 }), disc(0, 0, 2.4)],
    start: () => ({ a: 0, v: .0035, fast: 0 }), fits: m => isNum(m.a) && isNum(m.v) && isNum(m.fast),
    tick(S, w, m, strikes) {
      const x = sin(m.a) * 5, z = cos(m.a) * 5, hit = m.fast ? null : S.struck(strikes, x, z, .6), fast = hit ? 420 : max(0, m.fast - 1), dir = hit ? (sin(hit.face) * z - cos(hit.face) * x >= 0 ? 1 : -1) : m.v < 0 ? -1 : 1; if (hit) S.emit(w, 'ladle', { id: hit.id });
      if (fast > 300) for (const f of w.f) { const r = S.hyp(f.x, f.z); if (!f.out && f.y <= .05 && r > 2.4 && r < 7.5) { f.x += f.x / r * 2.6 / 60; f.z += f.z / r * 2.6 / 60; } }
      return { a: m.a + m.v, v: dir * (fast > 300 ? .03 : .0035), fast };
    } },
  // สายพาน: ปุ่มกลางกลับทิศ
  l_belts: { close: never, R: () => 7, land: q => [slab(0, 0, 13, 7, .5), ...[-4, 0, 4].map((z, i) => slab(0, z, 13, 1.2, 0, 0, { flow: [(i % 2 ? -1 : 1) * q.mem.dir * 2.6, 0], tone: 1 }))],
    start: () => ({ dir: 1, rest: 0 }), fits: m => (m.dir === 1 || m.dir === -1) && isNum(m.rest), tick(S, w, m, strikes) { const hit = !m.rest && S.struck(strikes, 0, 2); if (hit) S.emit(w, 'button', { id: hit.id }); return hit ? { dir: -m.dir, rest: 300 } : m.rest ? { ...m, rest: m.rest - 1 } : m; } },
  // ซ้ายทะลุขวา: พื้นยาวเลยกรอบออกไป แล้วฉากย้ายคนที่ข้ามกรอบ
  l_wrap: { close: never, R: () => 2.5, land: () => [slab(0, 0, 9, 2.5)], tick(S, w, m) { for (const f of w.f) if (!f.out && (f.x > 6 || f.x < -6)) { f.x -= f.x > 0 ? 12 : -12; S.emit(w, 'wrap', { id: f.id }); } return m; } },
  // เรือหกลำรอบท่า: ตีหัวเรือแล้วไถลออก
  l_boats: { close: never, R: () => 4, land: q => [slab(0, 0, 4, 4, .3), ...q.mem.d.map((d, i) => { const a = i * PI / 3, r = 7.6 + d; return slab(sin(a) * r, cos(a) * r, 1.3, 3, .9, a, { tone: 1 }); })],
    start: () => ({ d: [0, 0, 0, 0, 0, 0], v: [0, 0, 0, 0, 0, 0] }), fits: m => nums(m.d, 6) && nums(m.v, 6),
    tick(S, w, m, strikes) { const hit = m.d.map((d, i) => S.struck(strikes, sin(i * PI / 3) * (5.2 + d), cos(i * PI / 3) * (5.2 + d), .6)); return { d: m.d.map((d, i) => max(0, min(4, d + m.v[i] - .004))), v: m.v.map((v, i) => hit[i] ? .16 : max(0, v - .004)) }; } },
  // กติกาที่ไม่เกี่ยวกับพื้น: ใครถือจุดแดงโดนแมวตบ
  l_cat: { round: 1, say: 'ตีใคร จุดแดงย้ายไปที่คนนั้น', close: [35 * 60, 30 * 60], R: q => (q.n > 5 ? 10 : 8.6) * (1 - .6 * q.u), start: () => ({ by: -1, t: 0, x: 0, z: 0 }), fits: m => ['by', 't', 'x', 'z'].every(k => isNum(m[k])) && Number.isInteger(m.by),
    tick(S, w, m) {
      let by = m.by, { x, z } = m; const t = (m.t + 1) % 480; for (const e of w.events) if (e.type === 'hit' && e.id >= 0 && !e.guard && t < 360 && (by < 0 || by === e.id && near(w.f[e.to], w.f[e.id].x, w.f[e.id].z) < 3)) by = e.to;
      if (by >= 0 && w.f[by].out) by = -1; if (by >= 0 && t < 420) { x = w.f[by].x; z = w.f[by].z; }
      if (t === 456 && by >= 0) { S.emit(w, 'paw', { x, z }); for (const f of w.f) { const d = near(f, x, z) || .01; if (d < 2 && f.y < 1.6 && !S.safe(f)) S.zap(w, f, 12, (f.x - x) / d, (f.z - z) / d); } } return { by, t, x, z };
    } },
};
for (const k in LAB) MAPS[k] = { name: k, seats: [2, 8], ...LAB[k] };
export const IDS = Object.keys(LAB);
