// กติกาเฉพาะของรองเท้าแตะแม่
import test from 'node:test'; import assert from 'node:assert/strict';
import { createWorld, step, NONE, MOVES } from '../js/sim.js'; import { think, newBrain } from '../js/bot.js'; import { KITS } from '../js/kits/index.js'; import { bare, FOOT, OUT, FLOOR, FOE, LOST, CATCH, HOME, NEW } from '../js/kits/flip.js';
const mk = (items = ['flip', 'glove'], gap = 5, o = {}) => { const w = createWorld({ items, practice: true, mana: false, seed: 5, ...o }); w.phase = 'fight'; w.f.forEach((f, i) => { f.x = (i ? 1 : -1) * gap / 2; f.z = 0; f.y = 0; f.vy = 0; f.st = 'idle'; f.t = 0; f.inv = 0; f.face = i ? -Math.PI / 2 : Math.PI / 2; }); return w; };
const run = (w, n, a = () => ({}), b = () => ({})) => { const ev = []; for (let i = 0; i < n; i++) for (const e of step(w, [{ ...NONE, ...a(i, w.f[0], w) }, { ...NONE, ...b(i, w.f[1], w) }])) ev.push({ ...e, i }); return ev; };
const has = (ev, t, id) => ev.find(e => e.type === t && (id === undefined || e.id === id)), hits = (ev, move) => ev.filter(e => e.type === 'hit' && (!move || e.move === move)), tap = at => i => ({ skill: i === at });
const near = (me, w, r = 1.6) => { const s = w.shots.find(x => x.by !== me.id); return !!s && Math.hypot(s.x - me.x, s.z - me.z) < r && (me.x - s.x) * s.dx + (me.z - s.z) * s.dz > 0; };
const laid = (w, x = 0, z = 0, t = 20) => { Object.assign(w.f[0].k, { st: FLOOR, x, z, t }); return w; }, timed = (r = 1.6) => { let on = 0; return (i, f, w) => { if (!on && near(f, w, r)) on = i || 1; return { guard: on > 0 && i < on + 10 }; }; };

test('ปาเลี้ยว: เลี้ยวตามคนที่เดินหลบข้าง โดนแล้ววนกลับเข้ามือ', () => {
  const w = mk(), ev = run(w, 170, tap(0), i => ({ z: i > 10 && i < 40 ? .8 : 0 })); assert.equal(hits(ev, 'flip_f1').length, 1); assert.ok(has(ev, 'flip.home')); assert.equal(w.f[0].k.st, FOOT);
  const zs = [1, -1].map(z => { const q = mk(); let far = 0; run(q, 45, i => ({ skill: i === 0, z: i < 3 ? z : 0 }), () => ({})); const s = q.shots[0]; far = s ? s.z : 0; return far; }); assert.ok(zs[0] * zs[1] < 0 || Math.abs(zs[0] - zs[1]) > .1, 'ก้านเลือกข้างที่โค้ง');
});
test('พลาดแล้วแม่นับเพิ่ม และขากลับยังโดนได้', () => {
  let ok = 0; for (const j of [22, 26, 30, 34]) { const w = mk(), ev = run(w, 190, tap(0), i => ({ jump: i === j })); if (!hits(ev, 'flip_f1').length && has(ev, 'flip.count')) ok++; } assert.ok(ok >= 1);
  let back = 0; for (const j of [18, 22, 26]) if (hits(run(mk(), 190, tap(0), i => ({ jump: i === j, x: i > j ? -.6 : 0 })), 'flip_f2').length) back++; assert.ok(back >= 1);
});
test('อีกฝ่ายกดกันพอดีรับได้ แล้วปากลับใส่เจ้าของ กดกันค้างไว้นานแล้วรับไม่ได้ แค่กัน', () => {
  const w = mk(), ev = run(w, 150, tap(0), timed()); assert.equal(has(ev, 'flip.catch').to, 1); assert.ok(has(ev, 'flip.return')); assert.ok(ev.some(e => e.type === 'hit' && e.id === 1 && e.move === 'flip_f4'));
  const old = run(mk(), 120, tap(0), () => ({ guard: true })); assert.ok(!has(old, 'flip.catch')); assert.ok(has(old, 'block')); assert.ok(CATCH <= 12);
});
test('เจ้าของรับคืนได้ โต้กันเร็วขึ้นเรื่อยๆ', () => {
  const w = mk(), sp = []; const catcher = () => { let on = -99; return (i, f, q) => { if (i - on > 24 && near(f, q)) on = i; return { guard: i - on < 10 }; }; }, a = catcher(), b = catcher(), ev = run(w, 420, (i, f, q) => ({ skill: i === 0, ...a(i, f, q) }), (i, f, q) => { const s = q.shots.find(x => x.move === 'flip_f4'); if (s && sp.at(-1) !== s.k) sp.push(s.k); return b(i, f, q); });
  const c = ev.filter(e => e.type === 'flip.catch'); assert.ok(c.length >= 3, 'โต้ ' + c.length); assert.ok(c.some(e => e.to === 0)); for (let i = 1; i < sp.length; i++) assert.ok(sp[i] >= sp[i - 1]); assert.ok(sp.at(-1) <= 1.6);
});
test('นับครบสาม: ปาทะลุการ์ด พลาดแล้ววนมาซ้ำ และใช้แล้วเริ่มนับใหม่', () => {
  const g = mk(); g.f[0].k.c = 3; const ev = run(g, 90, tap(0), () => ({ guard: true })); assert.ok(has(ev, 'flip.toss').big); assert.ok(has(ev, 'break')); assert.equal(g.f[0].k.c, 0);
  let again = 0; for (const j of [20, 24, 28, 32]) { const w = mk(); w.f[0].k.c = 3; if (has(run(w, 150, tap(0), i => ({ jump: i === j })), 'flip.again')) again++; } assert.ok(again >= 1);
});
test('กดค้าง: นับหนึ่ง สอง สาม ไม่ปล่อยก็ปาเอง', () => { const w = mk(), ev = run(w, 130, i => ({ skill: i === 0, skillHeld: true })); assert.deepEqual(ev.filter(e => e.type === 'flip.count').map(e => e.n).slice(0, 3), [1, 2, 3]); const t = has(ev, 'flip.toss'); assert.ok(t.big); assert.ok(t.i > 60 && t.i < 110); });
test('เรียกกลับบ้าน: แตะที่นอนหลังเขาพุ่งกลับมาโดนหลัง', () => { const w = laid(mk(), 5, 0), ev = run(w, 60, tap(0)); assert.ok(has(ev, 'flip.call').ok); assert.equal(hits(ev, 'flip_f2').length, 1); assert.ok(!hits(ev, 'flip_f2')[0].blocked); });
test('ไม่มีแตะ: ตีได้แค่เตะเบาๆ และไถลไม่ได้ หน้าคะมำเอง', () => {
  const w = laid(mk(['flip', 'glove'], 1.3), 0, 5), ev = run(w, 30, i => ({ atk: i === 0 })); assert.equal(hits(ev, 'flip_b').length, 1); assert.ok(MOVES.flip_b.dmg < MOVES.flip_1.dmg); assert.ok(bare(w.f[0]));
  const v = laid(mk(['flip', 'glove'], 9), 0, 6), e2 = run(v, 110, i => ({ x: i < 25 ? 1 : 0, run: true, atk: i === 20 })); assert.ok(has(e2, 'flip.trip')); assert.equal(hits(e2, 'flip_d').length, 0); assert.notEqual(v.f[0].st, 'hurt');
});
test('ไถลแตะ: โดนแล้วต่อแปะได้ ไถลวืดแตะหลุดไปข้างหน้า', () => {
  const go = gap => { const w = mk(['flip', 'glove'], gap); return [w, run(w, 80, i => ({ x: i < 14 ? 1 : 0, run: true, atk: i === 12 || i > 22 && i % 4 === 0 }))]; }, [, a] = go(5); assert.equal(hits(a, 'flip_d').length, 1); assert.ok(hits(a, 'flip_2').length, 'ต่อท่า'); assert.ok(!has(a, 'flip.slip')); const [, b] = go(13); assert.ok(has(b, 'flip.slip')); assert.ok(!hits(b).length);
});
test('แตะบนพื้น: เดินไปใส่คืนได้ นอนนานกระโดดกลับเอง คนวิ่งทับลื่น', () => {
  const w = laid(mk(), -1.6, 0), ev = run(w, 40, () => ({ x: .8 })); assert.ok(has(ev, 'flip.wear')); const h = laid(mk(), 0, 0, HOME); assert.ok(has(run(h, 160), 'flip.wear')); const s = laid(mk(), 0, 0), e = run(s, 50, () => ({}), () => ({ x: -1, run: true })); assert.ok(has(e, 'flip.skid')); assert.equal(hits(e, 'flip_t').length, 1);
});
test('ตีแตะตกขอบ เจ้าของต้องรอแม่โยนข้างใหม่', () => { const w = laid(mk(['flip', 'glove'], 12), 7.6, 0); w.f[1].x = 6.7; w.f[1].face = Math.PI / 2; const ev = run(w, 40, () => ({}), i => ({ atk: i === 0, x: i < 3 ? .2 : 0 })); assert.ok(has(ev, 'flip.swat')); assert.ok(has(ev, 'flip.lost')); assert.equal(w.f[0].k.st, LOST); assert.ok(has(run(w, NEW + 5), 'flip.fresh')); assert.equal(w.f[0].k.st, FOOT); });
test('เจ้าของล้มอยู่ตอนแตะกลับมา: โดนหัวตัวเองแล้วตกพื้น', () => { const w = mk(); let done = 0; const ev = run(w, 170, (i, f) => { if (f.k.st !== FOOT && f.k.st !== OUT && !done) { done = 1; } if (done) { f.st = 'hurt'; f.t = 0; f.stun = 30; } return { skill: i === 0 }; }); assert.ok(has(ev, 'flip.bonk')); assert.equal(w.f[0].k.st, FLOOR); });
test('ร่มสะท้อนแตะ นาฬิกาฟันแตะร่วง', () => {
  let back = 0; for (let t = 16; t < 46; t += 3) { const w = mk(['flip', 'umb'], 4.4); if (has(run(w, 90, tap(0), i => ({ guard: i === t, atk: i === t })), 'flip.turn')) { back++; } } assert.ok(back >= 1);
  let cut = 0; for (let t = 12; t < 44; t += 3) { const w = mk(['flip', 'clock'], 4.4), ev = run(w, 70, tap(0), i => ({ atk: i === t })); if (has(ev, 'clock.cut') || has(ev, 'flip.drop')) cut++; } assert.ok(cut >= 1);
});
test('ท่าปาทุกท่าเห็นก่อนโดน และไม่มีท่าไหนล็อกตัวเกินหนึ่งวินาที', () => { for (const id of ['flip_s', 'flip_h', 'flip_r', 'flip_u']) assert.ok(MOVES[id].from >= 17, id); for (const [id, m] of Object.entries(KITS.flip.moves)) assert.ok((m.stun || 0) <= 60, id); });
const ULT = (b, n = 260) => { const w = mk(['flip', 'glove'], 5); w.f[0].ult = 100; return [w, run(w, n, i => ({ ult: i === 0 }), b)]; };
test('อัลติ: ยืนเฉยโดนข้างสุดท้าย ปัดคืนได้ และตีเจ้าของแล้วแม่กลับบ้าน', () => {
  const [, ev] = ULT(() => ({})); assert.equal(ev.filter(e => e.type === 'flip.shelf').length, 7); assert.equal(hits(ev, 'flip_f6').length, 1); assert.ok(hits(ev).length <= 8);
  let on = -99; const [, e2] = ULT((i, f, w) => { if (i - on > 14 && near(f, w)) on = i; return { guard: i - on < 6 }; }); assert.ok(has(e2, 'flip.bat', 1));
  const w = mk(['flip', 'glove'], 5); w.f[0].ult = 100; const e3 = run(w, 220, (i, f) => { if (i === 60) { f.st = 'hurt'; f.t = 0; f.stun = 20; } return { ult: i === 0 }; }); assert.ok(has(e3, 'flip.mumoff')); assert.equal(hits(e3, 'flip_f6').length, 0);
});
test('แตะเจอแตะ: ของใครของมัน อัลติชนกันไม่เลี้ยวซ้ำ และเล่นต่อจากสำเนาได้ผลเดิม', () => {
  const w = mk(['flip', 'flip'], 6); w.f[0].ult = w.f[1].ult = 100; const ev = run(w, 300, i => ({ ult: i === 0, skill: i === 120 }), i => ({ ult: i === 3, skill: i === 125 })); assert.ok(hits(ev).every(e => e.id !== e.to)); assert.ok(ev.filter(e => e.type === 'flip.shelf').length >= 7);
  for (const foe of ['umb', 'flip', 'clock']) { const a = createWorld({ items: ['flip', foe], seed: 3 }), b = [newBrain(), newBrain()]; for (let i = 0; i < 700; i++) step(a, [think(a, 0, b[0], 'hard'), think(a, 1, b[1], 'hard')]); const c = JSON.parse(JSON.stringify(a)); for (let i = 0; i < 300; i++) { const q = [{ ...NONE, skill: i % 50 === 0, x: i % 80 < 30 ? -.7 : 0, guard: i % 60 > 45 }, { ...NONE, atk: i % 30 === 4, guard: i % 60 > 50 }]; step(a, q); step(c, q); } assert.deepEqual(JSON.parse(JSON.stringify(a)), JSON.parse(JSON.stringify(c)), foe); }
});
test('จุดอ่อนบอกไว้ครบ และชี้ไปที่ท่าจริง', () => { const W = KITS.flip.weak; assert.equal(W.length, 3); for (const x of W) { assert.ok(x.text.length <= 70); for (const m of x.on || []) assert.ok(KITS.flip.moves[m], m); } });
test('บอตใช้ครบทุกท่าของแตะ', () => { const u = {}; for (let s = 1; s <= 16; s++) { const w = createWorld({ items: ['flip', 'cam'], seed: s * 31 }), b = [newBrain(), newBrain()]; for (let t = 0; t < 4000 && w.phase !== 'over'; t++) for (const e of step(w, [think(w, 0, b[0], 'hard'), think(w, 1, b[1], 'mid')])) { if (e.type === 'swing' && e.id === 0) u[e.move] = 1; if (e.type === 'flip.return' && e.to === 0) u.flip_y = 1; } } for (const id of ['flip_1', 'flip_2', 'flip_3', 'flip_b', 'flip_s', 'flip_h', 'flip_c', 'flip_y', 'flip_d', 'flip_r', 'flip_j', 'flip_v', 'flip_g', 'flip_g2', 'flip_k', 'flip_k2', 'flip_u']) assert.ok(u[id], id); });
