// ปลุกพลัง: เลือกเองว่าจะเสี่ยง ชนะได้ร่างตื่นตลอดไป แพ้ของไปค้างอยู่กับโจรตามกติกาชิงคืนเดิม
import test from 'node:test'; import assert from 'node:assert/strict';
import { Book, clean, duel, evening, receive, snapOf } from '../js/bet.js'; import { arena, boss, close, fresh, heckler, load, pact, plan, tried, HEAD } from '../js/chase.js';
import { CLASH, LAWS, START, fresh as loot, tough, route } from '../js/loot.js'; import { pack, unpack } from '../js/move.js'; import { KITS } from '../js/kits/index.js'; import { FORMS, formsOf, isWake, skinFor, wakeOf } from '../js/kits/forms.js';
import { createWorld, step, ITEMS } from '../js/sim.js'; import { think, newBrain } from '../js/bot.js';
const ALL = Object.keys(ITEMS), box = raw => { let v = raw ?? null; return { get: () => v, set: x => { v = x; } }; }, own = [...START, 'kite'], tab = (io, o = own, seed = 5) => new Book(io, ALL, () => o, seed), L = ['ice', 'wind'], day = evening(1e12);
const SNAP = { hp: [12, 40], ult: [30, 5], time: 1500, items: ['kite', 'hook'], sly: 0, end: null };

test('จอมโจรตัวจริงสู้ตรงๆ: เก่งสุด พลังเท่าเรา ไม่มีกฎห้อง ไม่สลับของ ไม่มีชนะเพราะรอดครบเวลา', () => {
  for (const it of ALL) { const q = arena(it, 'hook', KITS), b = boss(it, KITS); assert.equal(q.level, 'hard'); assert.equal(q.hp, 100); assert.deepEqual(q.laws, []); assert.equal(q.sly, 0); assert.equal(q.cap, undefined); assert.equal(q.ult, undefined); assert.ok(b.foes.length >= 3 && b.foes.every(k => ITEMS[k] && k !== it), it); }
  const w = createWorld({ items: ['kite', 'hook'], law: [], seed: 4 }), B = [newBrain(), newBrain()]; w.time = HEAD; let n = 0; while (w.phase !== 'over' && n++ < 20000) step(w, [think(w, 0, B[0], 'mid'), think(w, 1, B[1], 'hard')]); assert.equal(w.phase, 'over'); assert.deepEqual(w.f.map(f => f.item), ['kite', 'hook']);
});
test('ชนะ: ตื่นก่อนแล้วค่อยล้างดวล ได้ครั้งเดียว ของอยู่กับเรา', () => {
  const b = tab(box()), k = b.dare('kite', 'hook', L), got = []; assert.ok(k); assert.deepEqual(b.gone, ['kite']); assert.ok(!b.free); const o = b.settle(k, 0, day, x => { assert.ok(b.s.dare, 'ยังไม่ล้าง'); got.push(x); }); assert.ok(o.won); assert.deepEqual(got, ['kite']); assert.ok(b.free); assert.equal(b.s.held, null); assert.equal(b.settle(k, 0, day, x => got.push(x)), null); assert.equal(got.length, 1);
});
test('แพ้: ของไปอยู่กับโจร ไม่หายจากคลัง ชิงคืนด้วยกติกาเดิมแล้วได้ของธรรมดากลับมา', () => {
  const b = tab(box()), k = b.dare('kite', 'hook', L); assert.ok(b.keep(k, SNAP, { skill: 6, atk: 2 })); const got = [], o = b.settle(k, 1, day, x => got.push(x)); assert.ok(!o.won); assert.equal(got.length, 0); const h = b.s.held; assert.equal(h.item, 'kite'); assert.equal(h.slot, 'skill'); assert.deepEqual(h.laws, L); assert.ok(own.includes('kite'));
  assert.equal(b.dare('glove', 'hook', L), '', 'ค้างได้ทีละชิ้น'); const q = duel(h).rooms[0]; assert.equal(q.foe, 'kite'); assert.ok(b.regain(h.no)); assert.ok(b.free); assert.ok(b.dare('kite', 'umb', L), 'เสี่ยงใหม่ได้');
});
test('ของค้างหรือเดิมพันค้างอยู่ เสี่ยงซ้อนไม่ได้ และตอนเสี่ยงอยู่วางเดิมพันไม่ได้', () => { const b = tab(box()), O = { item: 'ring', fresh: true, laws: L, seed: 7 }, R = { hearts: 3, level: 'mid' }; b.place('cam', O, R); assert.equal(b.dare('kite', 'hook', L), ''); const c = tab(box()); c.dare('kite', 'hook', L); assert.equal(c.place('cam', O, R), ''); assert.equal(tab(box()).dare('soul', 'hook', L), '', 'ของที่ไม่มีเสี่ยงไม่ได้'); });
test('ตกพร้อมกัน เริ่มใหม่ ไม่เสียอะไร', () => { const b = tab(box()), k = b.dare('kite', 'hook', L), o = b.settle(k, -1, day); assert.ok(o.draw && o.key !== k); assert.equal(b.s.dare.snap, null); assert.equal(b.s.held, null); assert.ok(b.settle(o.key, 0, day, () => {}).won); });
test('ปิดหน้ากลางดวล กลับมาพลังเดิม ของไม่หาย   ร่วงแล้วปิดหน้าไม่ช่วย', () => {
  const io = box(), a = tab(io), k = a.dare('kite', 'hook', L); a.keep(k, SNAP, { atk: 3 }); const b = tab(io); assert.deepEqual(b.s.dare, { item: 'kite', foe: 'hook', laws: L, use: { atk: 3 }, snap: SNAP }); const k2 = b.again(); assert.ok(k2);
  assert.equal(a.keep(k, SNAP, {}), false, 'หน้าต่างเก่าหมดสิทธิ์'); assert.equal(a.settle(k, 0, day, () => assert.fail()), null); assert.ok(b.settle(k2, 1, day)); const w = createWorld({ items: ['kite', 'hook'], law: [], seed: 1 }); Object.assign(w.f[0], { st: 'fall', y: -2 }); assert.equal(snapOf(w).end, 1);
});
test('ข้อมูลเสียหรือรุ่นเก่า ของกลับมาหาผู้เล่น', () => {
  for (const d of [5, [], { item: 'kite' }, { item: 'hook', foe: 'umb', laws: L }, { item: 'kite', foe: 'kite', laws: L }, { item: 'kite', foe: 'umb', laws: ['ice', 'constructor'] }, { item: 'kite', foe: 'zz', laws: L }]) assert.equal(clean({ v: 1, n: 3, dare: d }, ALL, own, 1).dare, null);
  assert.equal(clean({ v: 1, n: 3, dare: { item: 'kite', foe: 'umb', laws: L, snap: { hp: [1] } } }, ALL, own, 1).dare.snap, null); const old = clean({ v: 1, id: 'a', n: 2, held: { item: 'cam', laws: L, no: 2 } }, ALL, own, 1); assert.equal(old.dare, null); assert.equal(old.held.item, 'cam');
});
test('ย้ายเครื่อง: ดวลค้าง ของค้าง และร่างตื่นตามไป   รหัสเก่าย้อนการเสียของไม่ได้', () => {
  const s = Object.assign(loot(1, 3), { own: [...own] }), a = tab(box()), k = a.dare('kite', 'hook', L), before = pack(s, a.carry(), ['soul', 'kite']); let g = unpack(before, ALL); assert.deepEqual(g.woke, ['soul', 'kite']); assert.equal(g.bet.dare.item, 'kite');
  const mine = [...START], b = tab(box(), mine); assert.deepEqual(receive(b, g.bet, g.own), []); mine.push('kite'); assert.equal(b.pull().dare.item, 'kite'); a.settle(k, 1, day); receive(a, g.bet, g.own); assert.equal(a.s.held.item, 'kite', 'รหัสก่อนแพ้เอาของคืนไม่ได้'); assert.equal(a.s.dare, null);
  for (const w of [undefined, []]) { g = unpack(pack(s, undefined, w), ALL); assert.deepEqual(g.woke, []); } const c = tab(box()); c.dare('kite', 'umb', L); assert.deepEqual(receive(c, { v: 1, id: 'zz', n: 4, dare: { item: 'ring', foe: 'umb', laws: L } }, ['ring']), ['ring'], 'ค้างอยู่แล้วหนึ่งชิ้น รับอีกชิ้นไม่ได้');
});
test('เซฟรุ่นก่อนที่ค้างยกสอง กลายเป็นหน้าเลือก   ยกซ้อมจบแล้วรอเลือก ปิดหน้าก็ยังรอ', () => {
  const s = fresh(4); s.live = { item: 'kite', at: 1, plan: plan(s, 'kite', ALL, KITS), in: true }; const o = JSON.parse(JSON.stringify(s)); for (const k of ['offered', 'kept', 'dared', 'woke', 'taken']) delete o.tally[k]; const b = load(JSON.stringify(o), ALL, own, 1); assert.equal(b.live.at, 1); assert.equal(b.tally.woke, 0);
  s.live.at = 0; tried(s, 'lost'); assert.equal(s.live.at, 1); assert.equal(s.tally.lost, 1); assert.equal(load(JSON.stringify(s), ALL, own, 1).live.at, 1); close(s); assert.equal(s.tally.lost, 1); assert.equal(s.tally.skipped, 0);
});
test('กฎห้องชิงคืนสองข้อไม่ซ้ำ ไม่ขัดกัน   จอมโจรถือของในรายชื่อของชิ้นนั้น', () => { for (const it of ALL) { const s = fresh(ALL.indexOf(it) + 3); for (let i = 0; i < 60; i++) { const live = { item: it, plan: plan(s, it, ALL, KITS) }, [a, b] = pact(live); assert.ok(LAWS[a] && LAWS[b] && a !== b && !CLASH.some(c => c.includes(a) && c.includes(b))); assert.ok(boss(it, KITS).foes.includes(live.plan[1][0]), it); assert.notEqual(live.plan[0][0], live.plan[1][0]); } } });
test('โจรร่างโหดชิ้นที่เลือกเอง ไม่ใช้เบาะแส เล่นได้ทุกชิ้น', () => { const s = loot(1, 9); for (const it of ALL) for (let i = 0; i < 20; i++) { const o = tough(s, it), r = route(s, o, ALL); assert.equal(o.fresh, false); assert.equal(r.rooms[2].foe, it); assert.ok(!CLASH.some(c => c.every(l => o.laws.includes(l))) && o.laws[0] !== o.laws[1]); } assert.equal(s.tick, 8); });
test('ร่างตื่นไม่โผล่ในแถวร่างธรรมดา ชิ้นที่ยังไม่มีร่างไม่ถูกชวน', () => {
  const fake = { id: 'cam_wake', of: 'cam', name: 'ทดสอบ' }, had = FORMS.cam_wake; FORMS.cam_wake = fake; assert.equal(wakeOf('cam'), fake); assert.ok(!formsOf('cam').includes(fake)); assert.equal(skinFor('cam', 'cam_wake'), 'cam_wake'); if (had) FORMS.cam_wake = had; else { delete FORMS.cam_wake; assert.equal(wakeOf('cam'), undefined); }
  for (const v of Object.values(FORMS)) assert.equal(isWake(v.id), v.id === v.of + '_wake', v.id);
});
test('จอมโจรแซวระหว่างดวลจริงได้ ไม่พัง', () => { const s = fresh(2); for (const it of ['kite', 'soul', 'glove']) { const w = createWorld({ items: [it, 'hook'], law: [], seed: 8 }), h = heckler(s, it, 1, KITS), B = [newBrain(), newBrain()]; let n = 0; w.time = HEAD; for (let i = 0; i < 2000; i++) if (h(w, step(w, [think(w, 0, B[0], 'mid'), think(w, 1, B[1], 'hard')]))) n++; assert.ok(n <= 1); } });
