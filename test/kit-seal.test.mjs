// กติกาเฉพาะของมีดตราวาร์ป
import test from 'node:test'; import assert from 'node:assert/strict';
import { createWorld, step, NONE, MOVES } from '../js/sim.js'; import { think, newBrain } from '../js/bot.js'; import { KITS } from '../js/kits/index.js'; import { TAG } from '../js/kits/seal.js';
const mk = (items = ['seal', 'glove'], gap = 4, o = {}) => { const w = createWorld({ items, practice: true, mana: false, seed: 5, ...o }); w.phase = 'fight'; w.f.forEach((f, i) => { f.x = (i ? 1 : -1) * gap / 2; f.z = 0; f.y = 0; f.vy = 0; f.st = 'idle'; f.t = 0; f.inv = 0; f.face = i ? -Math.PI / 2 : Math.PI / 2; }); return w; };
const run = (w, n, a = () => ({}), b = () => ({})) => { const ev = []; for (let i = 0; i < n; i++) for (const e of step(w, [{ ...NONE, ...a(i, w.f[0]) }, { ...NONE, ...b(i, w.f[1]) }])) ev.push({ ...e, i }); return ev; };
const has = (ev, t, id) => ev.find(e => e.type === t && (id === undefined || e.id === id)), hits = (ev, move) => ev.filter(e => e.type === 'hit' && (!move || e.move === move));
const tap = at => i => ({ skill: i === at }), warp = (x = 0, z = 0) => i => ({ skill: i === 0, skillHeld: i < 16, x: i < 20 ? x : 0, z: i < 20 ? z : 0 }), knife = (x, z, st = 1) => [x, z, 1, 0, st, 60], tag = w => { w.f[0].k.by = 1; w.f[0].k.tag = TAG; };

test('ขว้างแล้วมีดปักค้างในสนาม มีได้ 3 เล่ม โดนตัวกลายเป็นยันต์แปะหลัง', () => {
  const w = mk(['seal', 'glove'], 8); w.f[1].z = 4; w.f[0].face = Math.PI / 2; let ev = []; for (let j = 0; j < 4; j++) { w.f[0].face = Math.PI / 2; ev.push(...run(w, 60, i => ({ skill: i === 0 }))); w.f[1].x = 4; w.f[1].z = 6; }
  assert.ok(ev.filter(e => e.type === 'seal.throw').length >= 3); assert.ok(w.f[0].k.m.length <= 3);
  const v = mk(), e2 = run(v, 60, tap(0)); assert.ok(hits(e2, 'seal_t').length === 1 && has(e2, 'seal.stick')); assert.equal(v.f[0].k.by, 1); assert.ok(v.f[0].k.tag > 0);
});
test('ก้านเลือกมีดเล่มที่จะไป และตัวไปโผล่ตรงนั้นจริง', () => {
  for (const [x, z, k] of [[0, 1, 0], [0, -1, 1], [-1, 0, 2]]) { const w = mk(['seal', 'glove'], 7); w.f[0].x = 0; w.f[1].x = 7; w.f[0].k.m = [knife(0, 4), knife(0, -4), knife(-4, 0)]; const want = w.f[0].k.m[k].slice(0, 2), b = has(run(w, 45, warp(x, z)), 'seal.blink'); assert.ok(b && b.jump); assert.ok(Math.hypot(b.x - want[0], b.z - want[1]) < .6, `${x},${z}`); }
});
test('ใครยืนขวางเส้นโดนฟัน ก้าวออกข้างแล้วไม่โดน และเห็นจุดหมายล่วงหน้า', () => {
  const go = b => { const w = mk(['seal', 'glove'], 4); w.f[0].k.m = [knife(5, 0)]; return hits(run(w, 45, warp(1, 0), b), 'seal_w').length; }; assert.equal(go(() => ({})), 1); assert.equal(go(i => i > 8 ? { z: 1, run: true } : {}), 0);
  assert.ok(MOVES.seal_w.from >= 17 && MOVES.seal_r.from >= 17 && MOVES.seal_c.from >= 17 && MOVES.seal_u.from >= 17);
  const w = mk(['seal', 'glove'], 6); w.f[1].z = 5; w.f[0].k.m = [knife(3, -2)]; let seen = 0; run(w, 45, warp(1, 0), () => { const f = w.f[0]; if (f.st === 'atk' && f.move === 'seal_w' && f.t < 18 && f.k.to >= 0) { assert.ok(Math.hypot(f.k.tx - 3, f.k.tz + 2) < .6); seen++; } return {}; }); assert.ok(seen >= 12, seen + '');
});
test('โผล่มาแล้วมีช่องให้สวน: คนที่ยืนรอตรงมีดตีโดนก่อนเจ้าของขยับได้', () => {
  let ok = 0; for (let j = 16; j < 40; j += 2) { const w = mk(['seal', 'glove'], 4); w.f[1].x = 4.2; w.f[1].z = 1.2; w.f[1].face = Math.PI; w.f[0].k.m = [knife(4.2, 0)]; const ev = run(w, 60, warp(1, 0), i => ({ atk: i === j })); if (ev.find(e => e.type === 'hit' && e.id === 1)) ok++; } assert.ok(ok >= 3, ok + '');
});
test('ไปโผล่หลังคนที่โดนแปะไม่ทำดาเมจเอง สะกิดแล้วเขาหันผิดทาง', () => {
  const w = mk(['seal', 'glove'], 3); tag(w); const ev = run(w, 45, warp()); assert.ok(has(ev, 'seal.blink')); assert.equal(hits(ev).length, 0); assert.ok(w.f[0].x > w.f[1].x);
  const v = mk(['seal', 'glove'], 3); tag(v); const e2 = run(v, 70, i => ({ ...warp()(i), atk: i === 34 })), h = hits(e2, 'seal_p')[0]; assert.ok(h && has(e2, 'seal.tap')); assert.ok(h.dmg <= 2); assert.ok(Math.cos(v.f[1].face - Math.PI / 2) * (v.f[0].x - v.f[1].x) < 0, 'หันหลังให้เจ้าของ');
});
test('กระโดดกดสกิล: มีมีดปักอยู่ก็วาร์ปไป ไม่มีก็ปาลงพื้นไว้ก่อน', () => { const j = i => ({ jump: i === 0, skill: i === 10 }), w = mk(['seal', 'glove'], 8), ev = run(w, 60, j); assert.ok(has(ev, 'seal.throw') && !has(ev, 'seal.blink')); w.f[0].x = -4; w.f[0].z = 3; assert.ok(has(run(w, 60, i => i > 5 ? j(i - 6) : {}), 'seal.blink')); });
test('วาร์ปต่อกลับจุดเดิมได้', () => { const w = mk(['seal', 'glove'], 6); w.f[1].z = 5; w.f[0].k.m = [knife(2, -3)]; const x0 = w.f[0].x, ev = run(w, 90, i => ({ ...warp(1, -1)(i), skill: i === 0 || i === 36 })); const b = ev.filter(e => e.type === 'seal.blink'); assert.equal(b.length, 2); assert.ok(Math.abs(b[1].x - x0) < .4); });
test('เตะมีดที่ปักอยู่ไถลได้ และเตะตกขอบแล้วเจ้าของวาร์ปตามลงไปร่วง', () => {
  const w = mk(['seal', 'glove'], 6); w.f[1].x = 1; w.f[1].face = Math.PI / 2; w.f[0].k.m = [knife(2, 0)]; const ev = run(w, 40, () => ({}), i => ({ atk: i === 0, x: i < 2 ? 1 : 0 })); assert.ok(has(ev, 'seal.kick')); assert.ok(w.f[0].k.m[0][0] > 3);
  const v = mk(['seal', 'glove'], 6); v.f[1].z = 5; v.f[0].k.m = [[9.2, 0, 1.4, 0, 3, 30]]; const e2 = run(v, 60, warp(1, 0)); assert.ok(has(e2, 'seal.oops', 0)); assert.ok(['fall', 'ledge', 'climb'].includes(v.f[0].st) || v.f[0].ledge);
});
test('ตกขอบแล้ววาร์ปกลับได้ครั้งเดียว ใช้แทนการคว้าขอบ', () => {
  const w = mk(['seal', 'glove'], 6, { practice: false }); w.phase = 'fight'; w.f[0].k.m = [knife(0, 2), knife(0, -2)]; const drop = () => Object.assign(w.f[0], { x: 9.6, z: 0, y: -.6, vy: -2, st: 'fall', t: 5, inv: 0 });
  drop(); w.f[0].buf.skill = 0; assert.ok(has(run(w, 4, tap(1)), 'seal.save')); assert.ok(Math.abs(w.f[0].x) < 1); run(w, 60); drop(); assert.ok(!has(run(w, 6, tap(1)), 'seal.save'));
});
test('ร่มปัดมีดกลับ และคลื่นเสียงปัดมีดที่ปักปลิว', () => {
  let ok = 0; for (const t of [10, 14, 18, 22, 26]) { const w = mk(['seal', 'umb'], 4.5); run(w, 60, tap(0), i => ({ guard: i === t, atk: i === t })); if (w.f[0].k.tag === 0) ok++; } assert.ok(ok >= 1);
  const w = mk(['seal', 'amp'], 7); w.f[0].k.m = [knife(0, 0)]; assert.ok(has(run(w, 90, () => ({}), i => ({ skill: i === 0 })), 'seal.kick'));
});
test('ตุ๊กตากระดาษรับหมัดแทน แล้วโผล่ข้างหลัง กดเปล่าๆ เปิดช่องยาว', () => { let ok = 0; for (const j of [2, 5, 8]) { const w = mk(['seal', 'glove'], 1.4), ev = run(w, 70, i => ({ guard: i === 4, atk: i === 4 }), i => ({ atk: i === j })); if (has(ev, 'seal.doll') && hits(ev, 'seal_g2').length) ok++; } assert.ok(ok >= 1); assert.ok(MOVES.seal_g.len >= 45); });
test('แปะยันต์ใส่หน้าแตกการ์ด แต่หมัดเร็วขัดได้', () => {
  const w = mk(['seal', 'glove'], 1.3), ev = run(w, 60, tap(4), () => ({ guard: true })); assert.ok(ev.find(e => e.type === 'swing' && e.move === 'seal_c')); assert.ok(ev.find(e => (e.type === 'hit' || e.type === 'crack' || e.type === 'break') && e.id === 0) || w.f[1].st !== 'guard');
  const v = mk(['seal', 'glove'], 1.3), e2 = run(v, 40, tap(0), i => ({ atk: i === 4 })); assert.ok(e2.find(e => e.type === 'hit' && e.id === 1)); assert.ok(!hits(e2, 'seal_c').length);
});
const ULT = (set, b, gap = 4) => { const w = mk(['seal', 'glove'], gap); w.f[0].ult = 100; set(w); return [w, run(w, 200, i => ({ ult: i === 0 }), b)]; };
test('อัลติ: เดินผ่านทุกเล่มแล้วกลับที่เดิม โดนทั้งบนเส้นและในวง ยิ่งหลายเส้นยิ่งแรง', () => {
  const tri = w => { w.f[0].x = -3; w.f[1].x = .4; w.f[1].z = .2; w.f[0].k.m = [knife(3, 3), knife(3, -3)]; }, [, a] = ULT(tri, () => ({})), h = hits(a, 'seal_u'); assert.equal(a.filter(e => e.type === 'seal.line').length, 3); assert.equal(h.length, 1);
  const [, b] = ULT(w => { w.f[0].k.m = []; }, () => ({})); assert.ok(hits(b, 'seal_u')[0].dmg < h[0].dmg); const cut = has(a, 'seal.cut').i, last = a.filter(e => e.type === 'seal.line').at(-1).i; assert.ok(cut - last >= 25, 'มีเวลาวิ่งออก');
});
test('อัลติ: วิ่งออกจากวงทัน หรือตีเจ้าของตอนค้างท่าแล้วเส้นขาด', () => {
  const side = w => { w.f[1].x = 0; w.f[1].z = 1.2; w.f[0].k.m = [knife(3, 0)]; }; assert.equal(hits(ULT(side, i => i > 30 ? { z: 1, run: true } : {})[1], 'seal_u').length, 0);
  let ok = 0; for (const j of [60, 66, 72, 78]) { const [w, ev] = ULT(w => { w.f[0].k.m = [knife(-2, 3)]; }, i => ({ x: i < j ? -1 : 0, atk: i >= j && i % 9 === 0 }), 3.4); if (has(ev, 'seal.snap') && !hits(ev, 'seal_u').length) ok++; } assert.ok(ok >= 1);
});
test('อัลติจบแล้วยังมีจังหวะค้างให้สวน', () => { const [, ev] = ULT(w => { w.f[0].k.m = [knife(2, 4)]; w.f[1].z = -5; }, () => ({})); const c = has(ev, 'seal.cut'); assert.ok(c); assert.ok(MOVES.seal_u.len - 138 >= 16); });
test('บอตใช้ของชิ้นนี้จริง: ปัก วาร์ป ฟันตอนโผล่ อัลติสองเส้นขึ้นไป', () => {
  const u = {}; let long = 0; for (let s = 1; s <= 10; s++) { const w = createWorld({ items: ['seal', 'umb'], seed: s * 31 }), b = [newBrain(), newBrain()]; for (let t = 0; t < 4000 && w.phase !== 'over'; t++) for (const e of step(w, [think(w, 0, b[0], 'mid'), think(w, 1, b[1], 'mid')])) { if (e.type === 'swing' && e.id === 0) u[e.move] = (u[e.move] || 0) + 1; if (e.type === 'seal.seal' && e.n > 1) long++; } }
  for (const m of ['seal_t', 'seal_w', 'seal_x', 'seal_1', 'seal_c', 'seal_u']) assert.ok(u[m] > 0, m); assert.ok(long > 0);
});
test('จุดอ่อนที่บอกผู้เล่นมี 3 ข้อ สั้นพอ และอ้างท่าที่มีจริง', () => { const k = KITS.seal.weak; assert.equal(k.length, 3); for (const x of k) { assert.ok(x.text.length <= 70); for (const id of x.on || []) assert.ok(MOVES[id]); } });
