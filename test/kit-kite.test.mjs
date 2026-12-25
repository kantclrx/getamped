// กติกาเฉพาะของว่าวสายฟ้า
import test from 'node:test'; import assert from 'node:assert/strict';
import { createWorld, step, NONE, MOVES, ITEMS } from '../js/sim.js'; import { think, newBrain } from '../js/bot.js'; import { KITS } from '../js/kits/index.js'; import { FULL, BACK, LINE } from '../js/kits/kite.js';
const mk = (items = ['kite', 'glove'], gap = 4, o = {}) => { const w = createWorld({ items, practice: true, mana: false, seed: 5, ...o }); w.phase = 'fight'; w.f.forEach((f, i) => { f.x = (i ? 1 : -1) * gap / 2; f.z = 0; f.y = 0; f.vy = 0; f.st = 'idle'; f.t = 0; f.inv = 0; f.face = i ? -Math.PI / 2 : Math.PI / 2; }); return w; };
const run = (w, n, a = () => ({}), b = () => ({})) => { const ev = []; for (let i = 0; i < n; i++) for (const e of step(w, [{ ...NONE, ...a(i, w.f[0]) }, { ...NONE, ...b(i, w.f[1]) }])) ev.push({ ...e, i }); return ev; };
const up = (w, x, z, i = 0) => Object.assign(w.f[i].k, { st: 'up', t: 40, x, z, vx: 0, vz: 0 }), has = (ev, t, id) => ev.find(e => e.type === t && (id === undefined || e.id === id));
const tap = at => i => ({ skill: i === at }), hold = (n, x = 0) => i => ({ skill: i === 0, skillHeld: i < n, x: i > 14 ? x : 0 });

test('กดสกิลครั้งแรกว่าวขึ้น ครั้งต่อไปฟ้าผ่าตรงเงา ไม่ใช่ตรงที่เจ้าของยืน', () => {
  const w = mk(), ev = run(w, 40, tap(0)); assert.ok(has(ev, 'kite.up')); assert.equal(w.f[0].k.st, 'up'); up(w, 2, 0);
  const e2 = run(w, 60, tap(0)), b = has(e2, 'kite.bolt'); assert.ok(b && Math.hypot(b.x - 2, b.z) < .6); assert.ok(e2.find(e => e.type === 'hit' && e.move === 'kite_zap'));
});
test('ลากครบเวลาได้ฟ้าเต็มแรง ปล่อยเร็วได้แค่ฟ้าเล็ก', () => {
  const big = run(mk(), 160, hold(30 + FULL)), small = run(mk(), 160, hold(24)); assert.ok(big.find(e => e.type === 'swing' && e.move === 'kite_big')); assert.ok(small.find(e => e.type === 'swing' && e.move === 'kite_zap')); assert.ok(!small.find(e => e.move === 'kite_big'));
});
test('ฟ้าทุกแบบมีเวลาให้หลบ: เงาหยุดนิ่งก่อนผ่าอย่างน้อย 8 tick และง้างไม่ต่ำกว่า 17', () => {
  assert.ok(MOVES.kite_big.from >= 17 && MOVES.kite_zap.from >= 17 && MOVES.kite_r.from >= 17 && MOVES.kite_u.from >= 17);
  const w = mk(); up(w, 0, 1); const pos = []; run(w, 24, i => { pos.push([w.f[0].k.x, w.f[0].k.z, w.f[0].t]); return { skill: i === 0 }; }, () => ({ z: 1 })); const a = pos.at(-1), b = pos.at(-9); assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-9);
});
test('วิ่งออกจากวงหรือกระโดดให้ลอยตอนฟ้าลง ไม่โดน', () => {
  const go = b => { const w = mk(); up(w, 2, 0); return !!run(w, 60, tap(0), b).find(e => e.type === 'hit'); };
  assert.ok(go(() => ({}))); assert.ok(!go(i => i > 3 ? { z: 1, run: true } : {})); assert.ok([6, 8, 10, 12, 14, 16].filter(j => !go(i => ({ jump: i === j }))).length >= 3);
});
test('ฟ้าผ่าเจ้าของได้ แต่ไม่ทำให้น็อก', () => {
  const w = mk(['kite', 'glove'], 6, { practice: false }); w.phase = 'fight'; up(w, w.f[0].x, .3); w.f[0].hp = 2; w.f[1].x = 6; let ev = [];
  for (let i = 0; i < 40; i++) { if (w.f[0].st === 'atk') Object.assign(w.f[0].k, { x: w.f[0].x, z: w.f[0].z }); ev.push(...step(w, [{ ...NONE, skill: i === 0 }, { ...NONE }])); } assert.ok(has(ev, 'kite.self', 0)); assert.equal(w.f[0].hp, 1); assert.equal(w.f[0].st, 'hurt');
});
test('ตีเจ้าของตอนกำลังลาก สายขาด แล้วว่าวกลับมาเอง หรือกรอสายเร็วขึ้น', () => {
  const w = mk(['kite', 'glove'], 1.5), ev = run(w, 60, () => ({ skill: true, skillHeld: true }), i => ({ atk: i === 20 })); assert.ok(has(ev, 'kite.cut', 0)); assert.equal(w.f[0].k.st, 'lost');
  const late = structuredClone(w); assert.ok(has(run(late, BACK + 5), 'kite.home')); assert.equal(late.f[0].k.st, 'hand'); w.f[1].x = 6; const fast = has(run(w, 90, i => ({ skill: i === 40 })), 'kite.home'); assert.ok(fast && fast.fast);
});
test('โดนยิงจากไกลตอนลาก เสียจังหวะแต่สายไม่ขาด', () => {
  const w = mk(['kite', 'amp'], 4.4), ev = run(w, 70, () => ({ skill: true, skillHeld: true }), tap(2)); assert.ok(ev.find(e => e.type === 'hit' && e.move === 'ss')); assert.ok(!has(ev, 'kite.cut')); assert.equal(w.f[0].k.st, 'up');
});
test('กระโดดตบว่าวร่วงได้', () => { let ok = 0; for (const j of [8, 12, 16]) { const w = mk(['kite', 'glove'], 6); up(w, 2, 0); if (has(run(w, 60, () => ({}), i => ({ jump: i === 0, atk: i === j, x: -.2 })), 'kite.swat')) ok++; } assert.ok(ok > 0); });
test('กดกันระหว่างลาก กลับมาป้องกันตัวได้ทันที', () => { const w = mk(); run(w, 30, i => ({ skill: i === 0, skillHeld: true, guard: i > 26 })); assert.equal(w.f[0].st, 'guard'); });
test('ร่มปัดฟ้า ไฟย้อนสายกลับไปช็อตเจ้าของว่าว', () => { let ok = 0; for (const t of [10, 14, 18, 20]) { const w = mk(['kite', 'umb']); up(w, 2, 0); const ev = run(w, 60, tap(0), i => ({ guard: i === t, atk: i === t })); if (has(ev, 'reflect') && has(ev, 'kite.self', 0)) ok++; } assert.ok(ok >= 1); });
test('ฟ้าผ่าลำโพงที่วางไว้ให้กระเด็นกลับ และผ่าป้ายหลอกของกล้องทิ้ง', () => {
  const w = mk(['kite', 'amp'], 6); up(w, 1, 0); w.f[1].box = { st: 'set', x: 1, z: 0, t: 5, hot: 0, y: 0 }; w.f[0].k.st = 'up'; run(w, 24, tap(0)); assert.notEqual(w.f[1].box?.st, 'set');
  const v = mk(['kite', 'cam'], 6); up(v, 1, 0); v.f[1].cut = { x: 1, z: 0, t: 0, face: 0 }; const ev = run(v, 24, tap(0)); assert.ok(!v.f[1].cut && has(ev, 'fade'));
});
test('โฉบสลายคลื่นเสียงที่ยิงมา', () => { let ok = 0; for (const t of [4, 8, 12, 16, 20]) { const w = mk(['kite', 'amp'], 6.4), ev = run(w, 80, i => i < 12 ? { x: 1, run: true, skill: i === 11 } : {}, tap(t)); if (has(ev, 'kite.fizz')) ok++; } assert.ok(ok); });
test('อัลติ: ยืนเฉยๆ โดนหลายครั้ง วิ่งวนรอดเกือบหมด และล่อมาใส่เจ้าของได้', () => {
  const n = (b, o = {}) => { const w = mk(['kite', 'glove'], o.gap || 5); w.f[0].ult = 100; const ev = run(w, 340, i => ({ ult: i === 0 }), b); return [ev.filter(e => e.type === 'hit' && e.move === 'kite_ub').length, ev.filter(e => e.type === 'kite.self').length]; };
  const still = n(() => ({}))[0]; assert.ok(still >= 3, still + ''); const moving = n(i => { const a = i / 38; return { x: Math.cos(a), z: Math.sin(a), run: true }; })[0]; assert.ok(moving < still, moving + ' ' + still); assert.ok(n(() => ({}), { gap: 1.1 })[1] >= 1);
});
test('ว่าวอยู่ไม่เกินความยาวสายและไม่ออกนอกสนาม', () => { const w = mk(['kite', 'glove'], 6); for (let i = 0; i < 400; i++) { step(w, [{ ...NONE, skill: i === 0, skillHeld: true, x: Math.sin(i / 30), z: Math.cos(i / 17) }, { ...NONE }]); const f = w.f[0], k = f.k; if (k.st === 'up') { assert.ok(Math.hypot(k.x - f.x, k.z - f.z) <= LINE + .01); assert.ok(Math.hypot(k.x, k.z) <= w.R); } } });
test('บอตใช้ว่าวจริง: ลาก ผ่าเต็มแรง โฉบ ปล่อยอัลติ', () => {
  const u = {}; for (let s = 1; s <= 8; s++) { const w = createWorld({ items: ['kite', 'cam'], seed: s * 31 }), b = [newBrain(), newBrain()]; for (let t = 0; t < 4000 && w.phase !== 'over'; t++) for (const e of step(w, [think(w, 0, b[0], 'mid'), think(w, 1, b[1], 'mid')])) if (e.type === 'swing' && e.id === 0) u[e.move] = (u[e.move] || 0) + 1; }
  for (const m of ['kite_fly', 'kite_big', 'kite_r', 'kite_1', 'kite_u']) assert.ok(u[m] > 0, m);
});
test('จุดอ่อนที่บอกผู้เล่นมี 3 ข้อ สั้นพอ และอ้างท่าที่มีจริง', () => { const k = KITS.kite.weak; assert.equal(k.length, 3); for (const x of k) { assert.ok(x.text.length <= 70); for (const m of x.on || []) assert.ok(MOVES[m]); } assert.ok(ITEMS.kite); });
test('ของมีคมวิ่งฟันผ่านสาย สายขาดและว่าวกลับช้ากว่าปกติ   หมัดธรรมดาผ่านสายไม่ขาด', () => {
  const go = (foe, press) => { const w = mk(['kite', foe], 5); up(w, 4.2, 0); w.f[0].x = -2.5; w.f[1].x = 1.6; w.f[1].face = -Math.PI / 2; const ev = run(w, 60, () => ({}), i => ({ x: -1, run: true, [press]: i > 8 })); return { w, cut: ev.find(e => e.type === 'kite.cut') }; };
  const a = go('clock', 'atk'); assert.ok(a.cut, 'เข็มนาฬิกาตัดสาย'); assert.equal(a.w.f[0].k.st, 'lost'); assert.ok(a.w.f[0].k.lag > 0);
  const b = go('glove', 'atk'); assert.ok(!(b.w.f[0].k.lag > 0), 'ถุงมือไม่มีคม');
});
