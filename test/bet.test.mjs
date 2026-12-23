import test from 'node:test'; import assert from 'node:assert/strict';
import { Book, clean, fresh, receive, steer, pair, evening, snapOf, resume, tapes, favourite, know, duel, TAUNT, slotName, HP, PRO } from '../js/bet.js';
import { START, offers, route, fresh as loot, load, won } from '../js/loot.js'; import { pack, unpack, merge } from '../js/move.js';
import { createWorld, step, ITEMS, NONE } from '../js/sim.js'; import { think, newBrain } from '../js/bot.js'; import { slotsOf } from '../js/moves.js';
const ALL = Object.keys(ITEMS), O = { item: 'kite', fresh: true, laws: ['ice', 'wind'], seed: 77 }, RUN = { hearts: 3, level: 'mid', last: 'umb' };
const box = raw => { let v = raw ?? null; return { get: () => v, set: x => { v = x; } }; }, own = [...START, 'seal'], tab = (io, o = own, seed = 5) => new Book(io, ALL, () => o, seed);
const lose = (b, k, day = 9) => { k = b.enter(k, 'umb', null); for (let i = 0; i < 3; i++) k = b.round(k, 1, day).key; return k; };
const SNAP = { hp: [12, 40], ult: [30, 5], time: 1500, items: ['umb', 'kite'], sly: 1, end: null };

test('แพ้เดิมพัน: ของอยู่กับโจร ไม่หายจากคลัง ชิงคืนได้ครั้งเดียว', () => {
  const io = box(), b = tab(io); assert.ok(b.free); const k = b.place('seal', O, RUN); assert.ok(k); assert.deepEqual(b.gone, ['seal']); assert.ok(!b.free, 'ค้างได้ทีละชิ้น'); assert.equal(b.place('cam', O, RUN), '');
  lose(b, k); assert.equal(b.s.held.item, 'seal'); assert.equal(b.s.live, null); assert.deepEqual(own.includes('seal'), true); assert.equal(b.s.tally.lost, 1); assert.ok(!b.free);
  const h = b.chase(9); assert.equal(b.s.tally.same, 1); b.chase(9); assert.equal(b.s.tally.same, 1, 'นับครั้งแรกครั้งเดียว'); assert.ok(b.regain(h.no)); assert.ok(!b.regain(h.no), 'ได้คืนครั้งเดียว'); assert.ok(b.free); assert.equal(b.s.tally.got, 1);
});
test('ชนะเดิมพัน: ของอยู่กับเรา ได้เห็นเป้าสองชิ้นที่ยังไม่มี และเบาะแสมีเป้านั้นก่อน', () => {
  const b = tab(box()), k = b.enter(b.place('cam', O, RUN), 'umb', null), r = b.round(k, 0, 1); assert.ok(r.won); assert.equal(b.s.held, null); const e = b.eye; assert.equal(e.length, 2); assert.ok(e.every(x => !own.includes(x) && x !== 'kite'));
  const s = loot(1, 3); s.own = [...own, 'kite']; const l = steer(offers(s, ALL), e, [], s.own); assert.deepEqual(l.slice(0, 2).map(q => q.item).sort(), [...e].sort()); assert.equal(new Set(l.map(q => q.item)).size, 3); assert.equal(offers(s, ALL), s.offers, 'เบาะแสไม่ถูกสุ่มใหม่');
  assert.deepEqual(pair(own, ALL, O), pair(own, ALL, O), 'ออกแล้วเข้าใหม่ได้คู่เดิม');
});
test('ได้เป้าในสมุดไปแล้วหนึ่งชิ้น อีกชิ้นกลับเป็นเงา', () => { const o = [...own], b = tab(box(), o); b.s.eye = ['ring', 'soul']; b.put(); assert.equal(b.eye.length, 2); o.push('ring'); b.pull(); assert.equal(b.eye.length, 0); });
test('ตกพร้อมกันไม่เสียหัวใจ แพ้ห้องเดียวยังไม่เสียของ', () => { const b = tab(box()); let k = b.enter(b.place('cam', O, RUN), 'umb', null); k = b.round(k, -1, 1).key; assert.equal(b.s.live.hearts, 3); b.round(k, 1, 1); assert.equal(b.s.live.hearts, 2); assert.equal(b.s.held, null); });
test('สองหน้าต่าง: หน้าต่างเก่าหมดสิทธิ์ทันทีที่อีกหน้าต่างเข้าดวลต่อ', () => {
  const io = box(), a = tab(io), k = a.enter(a.place('cam', O, RUN), 'umb', null), b = tab(io, own, 99); assert.equal(b.s.id, a.s.id); const k2 = b.enter(b.key, 'amp', b.s.live.snap); assert.ok(k2);
  assert.ok(!a.keep(k, SNAP, {})); assert.equal(a.round(k, 0, 1), null, 'ชนะในหน้าต่างเก่าไม่นับ'); assert.ok(b.round(k2, 1, 1)); assert.equal(b.s.live.hearts, 2);
});
test('สองหน้าต่าง: ชิงคืนพร้อมกันได้คืนครั้งเดียว และวางซ้อนไม่ได้', () => { const io = box(), a = tab(io), b = tab(io); lose(a, a.place('cam', O, RUN)); assert.equal(b.place('umb', O, RUN), ''); const h = b.chase(9); assert.ok(a.regain(h.no)); assert.ok(!b.regain(h.no)); const k = a.place('umb', O, RUN); lose(a, k); assert.ok(!b.regain(h.no), 'เลขเก่าเอาชิ้นใหม่คืนไม่ได้'); });
test('ปิดหน้ากลางดวล: กลับมาพลังเดิม ปิดตอนร่วงแล้วผลเป็นแพ้', () => {
  const io = box(), a = tab(io), k = a.enter(a.place('cam', O, RUN), 'umb', null); assert.ok(a.keep(k, SNAP, { atk: 4, zz: 9 })); const b = tab(io); assert.deepEqual(b.s.live.snap, SNAP); assert.deepEqual(b.s.live.use, { atk: 4 });
  const w = createWorld({ items: ['umb', 'kite'], law: O.laws, seed: 3 }); resume(w, SNAP); assert.deepEqual(w.f.map(f => f.hp), [12, 40]); assert.equal(w.time, 1500); assert.equal(snapOf(w).end, null);
  Object.assign(w.f[0], { st: 'fall', y: -2 }); assert.equal(snapOf(w).end, 1, 'ร่วงแล้วปิดเกมไม่ช่วย'); w.f[1].hp = 0; assert.equal(snapOf(w).end, -1);
});
test('ข้อมูลเสียหรือไม่มี: เริ่มใหม่ ของกลับมาหาผู้เล่น', () => {
  for (const raw of ['', 'x', 'null', '[]', '{"v":2}', '{"v":1,"n":-1,"held":5,"live":[],"eye":{},"tally":7}', '{"v":1,"held":{"item":"zzz","laws":["ice","wind"]}}', '{"v":1,"held":{"item":"hook","laws":["ice","wind"]}}', '{"v":1,"held":{"item":"cam","laws":["ice","ice"]}}', '{"v":1,"live":{"item":"cam","offer":{"item":"kite","laws":["constructor","ice"]},"hearts":2}}']) { const b = tab(box(raw)); assert.equal(b.s.held, null, raw); assert.equal(b.s.live, null, raw); assert.ok(b.free, raw); }
  const s = clean({ v: 1, id: 'a1', n: 4, held: { item: 'cam', laws: ['ice', 'wind'], slot: 'constructor', day: -4, no: 'x' } }, ALL, own, 1); assert.equal(s.held.slot, ''); assert.equal(s.held.day, 0); assert.equal(s.held.no, 4); assert.deepEqual(clean(fresh(3), ALL, own, 3), fresh(3));
});
test('เซฟล่าของรุ่นเก่าใช้ต่อได้ ไม่มีสมุดเดิมพันก็เล่นได้', () => { const s = load(JSON.stringify({ v: 1, own: ['kite'], tick: 3, week: 9, wins: 2, runs: 4, seed: 6 }), ALL, 9, 1), b = tab(box(), s.own); assert.deepEqual(b.gone, []); assert.equal(s.own.length, 5); });
test('มีของไปล่าเสมอ แม้วางชิ้นเริ่มต้น', () => { for (const k of START) { const b = tab(box(), [...START]); b.place(k, O, RUN); assert.equal(START.filter(x => !b.gone.includes(x)).length, 3); const r = route(Object.assign(loot(1, 5), {}), O, ALL.filter(x => x !== k)); for (const q of r.rooms.slice(0, 2)) { assert.equal(q.lend.length, 3); assert.ok(!q.lend.includes(k) && q.foe !== k); } } });
test('โจรร่างโหดไม่ถือของที่ค้างอยู่', () => { for (let i = 1; i < 60; i++) { const s = loot(1, i); s.own = i % 2 ? [...ALL] : [...START]; s.tick = 0; const l = steer(offers(s, ALL), [], ['cam'], s.own); assert.ok(l.every(q => q.item !== 'cam')); assert.equal(new Set(l.map(q => q.item)).size, 3); } });

test('ย้ายเครื่อง: ของที่ค้างตามไปด้วย รหัสเก่าเอาคืนมาไม่ได้', () => {
  const s = loot(1, 2); s.own = [...own]; const io = box(), a = tab(io, s.own), before = pack(s, a.carry()); lose(a, a.place('seal', O, RUN)); const mid = pack(s, a.carry());
  const paste = (code, hs, b) => { const g = unpack(code, ALL); assert.ok(!g.error); const wait = receive(b, g.bet, g.own); g.own = g.own.filter(k => !wait.includes(k)); merge(hs, g); return wait; };
  paste(before, s, a); assert.deepEqual(a.gone, ['seal'], 'รหัสก่อนเสียของ'); a.pull(); assert.deepEqual(a.gone, ['seal']);
  const n = loot(1, 8), b = tab(box(), n.own, 50); paste(mid, n, b); b.pull(); assert.ok(n.own.includes('seal')); assert.deepEqual(b.gone, ['seal'], 'เครื่องใหม่ก็ยังค้าง');
  const h = b.chase(1); b.regain(h.no); assert.deepEqual(b.gone, []); paste(mid, n, b); b.pull(); assert.deepEqual(b.gone, [], 'รหัสเก่าไม่ริบของที่ชิงคืนแล้ว'); paste(pack(n, b.carry()), s, a); a.pull(); assert.deepEqual(a.gone, [], 'รหัสใหม่กว่าบอกเครื่องเดิมว่าได้คืนแล้ว');
});
test('ย้ายเครื่อง: เครื่องปลายทางมีของค้างอยู่แล้ว ของในรหัสที่ค้างเหมือนกันรอไว้ก่อน', () => {
  const s = loot(1, 2); s.own = [...own]; const a = tab(box(), s.own); lose(a, a.place('seal', O, RUN)); const n = loot(1, 8), b = tab(box(), n.own, 50); lose(b, b.place('cam', O, RUN)); const g = unpack(pack(s, a.carry()), ALL), wait = receive(b, g.bet, g.own); assert.deepEqual(wait, ['seal']); assert.deepEqual(b.gone, ['cam']);
  const c = tab(box(), [...own], 60); receive(c, g.bet, g.own); assert.deepEqual(c.gone, [], 'มีอยู่แล้วไม่ค้าง ไม่โดนริบ');
});
test('ย้ายเครื่อง: ชิ้นเริ่มต้นที่เสียไป ย้ายไปเครื่องใหม่ก็ยังอยู่กับโจร', () => { const s = loot(1, 2), a = tab(box(), s.own); lose(a, a.place('amp', O, RUN)); const g = unpack(pack(s, a.carry()), ALL), b = tab(box(), [...START], 50); assert.deepEqual(receive(b, g.bet, g.own), []); b.pull(); assert.deepEqual(b.gone, ['amp']); });
test('รหัสรุ่นก่อนยังใช้ได้ และรหัสที่ส่วนเดิมพันเสียก็ยังได้ของ', () => { const s = loot(1, 2); s.own = [...own]; for (const x of [undefined, 5, { v: 1, n: 3, held: { item: 'zzz' } }, { v: 1, n: 'x' }]) { const g = unpack(pack(s, x), ALL), b = tab(box(), [...START]); assert.deepEqual(receive(b, g.bet, g.own), []); assert.ok(g.own.includes('seal')); assert.deepEqual(b.gone, []); } });

test('คืนเดียวกันตัดที่ตีห้า', () => { const t = Date.UTC(2026, 0, 5, 22), z = 0; assert.equal(evening(t, z), evening(t + 4 * 36e5, z)); assert.notEqual(evening(t, z), evening(t + 8 * 36e5, z)); });
test('จำท่าที่กดบ่อย: ท่าต่อชุดไม่นับ และโจรจำได้ตั้งแต่เริ่ม', () => {
  const w = createWorld({ items: ['glove', 'umb'], seed: 4 }), S = slotsOf(w.f[0]), n = {}, sw = m => ({ type: 'swing', id: 0, move: m }); tapes(w, [sw(S.atk), sw('g2'), sw('g3'), sw(S.gskill), sw(S.gskill), { type: 'swing', id: 1, move: S.atk }], n); assert.equal(favourite(n), 'gskill'); assert.ok(TAUNT.gskill && slotName('gskill')); assert.equal(favourite({}), '');
  const b = newBrain(); assert.ok(know(w, b, 'atk')); assert.ok(!know(w, newBrain(), 'nope'));
});
test('ห้องชิงคืนเล่นได้ทุกชิ้น ผลซ้ำเดิมเมื่อเลขสุ่มเดิม', () => { for (const it of ALL) { const run = () => { const q = duel({ item: it, laws: ['moon', 'rain'], slot: 'atk', no: 3, fail: 0 }).rooms[0], w = createWorld({ items: [it === 'umb' ? 'cam' : 'umb', it], law: q.laws, seed: 9 }), b = newBrain(); w.f[1].hp = q.hp; w.sly = q.sly; w.time = 900; let set = false; for (let i = 0; i < 1500; i++) { step(w, [NONE, think(w, 1, b, q.level)]); if (!set && w.phase === 'fight') set = know(w, b, q.slot); } return w.f.map(f => [f.hp, f.x, f.z]).join(); }; assert.equal(run(), run()); } });
test('คนล่าเก่งเจอโจรเก่ง แต่พลาดแล้วเบาลง', () => { const h = { item: 'glove', laws: ['ice', 'wind'], slot: '', no: 1, fail: 0 }; assert.equal(duel(h, 0).rooms[0].hp, HP); assert.equal(duel(h, 3).rooms[0].hp, PRO.hp); assert.equal(duel(h, 3).rooms[0].level, 'hard'); assert.equal(duel({ ...h, fail: 1 }, 9).rooms[0].level, 'mid'); });
