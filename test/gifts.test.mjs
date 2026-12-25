// ของที่วางอยู่ตั้งแต่เริ่มยก (ตลาดดาดฟ้า พิซซ่า): ที่วาง จำนวน อายุ และการเดินตรงกันทุกเครื่อง   node --test test/gifts.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict'; import './lib/labmaps.mjs';
import { createWorld, nextRound, step, NONE, ITEMS } from '../js/sim.js'; import { OLD, FAR, EVEN, LOOSE, LOT, LIE, HOLD, THINGS, dropsKey } from '../js/drops.js'; import { MAPS, eyes, mapsKey } from '../js/maps.js';
import { hashWorld, cloneWorld, stateText, readState, flipWorld, pack, unpack, Rollback, Duel } from '../js/net.js'; import { open, readCard, turnWorld } from '../js/party.js'; import { brawl, newCrowd } from '../js/crowd.js'; import { think, newBrain } from '../js/bot.js';
const K = Object.keys(ITEMS), GIFT = Object.keys(MAPS).filter(k => MAPS[k].gifts), kit = n => K.slice(0, n), on = w => w.drop.on.filter(o => ['lie', 'warn'].includes(o.st));
const make = (map, n, salt, o = {}) => createWorld({ items: kit(n), map, salt, drops: true, ...o }), seed = (map, n, from = 1) => { for (let s = from; ; s++) if (make(map, n, s).drop.on.length) return s; };
const each = f => { for (const map of GIFT) for (let n = MAPS[map].seats[0]; n <= MAPS[map].seats[1]; n++) f(map, n); };

test('มีเฉพาะตลาดดาดฟ้ากับพิซซ่า   ลานกลมกับแมวไม่มีของวางไว้เลย', () => {
  assert.deepEqual(GIFT, ['wide', 'pizza']); for (const map of ['ring', 'cat']) for (let s = 1; s < 150; s++) { const w = make(map, 4, s); assert.equal(w.drop.on.length, 0); nextRound(w, kit(4)); assert.equal(w.drop.on.length, 0); }
});
test('ปิดสวิตช์ ห้องซ้อม ห้องล่า: ไม่มีทั้งของตกและของที่วางไว้', () => { for (const map of GIFT) for (const o of [{ drops: false }, { practice: true }, { law: ['ice'] }]) for (let s = 1; s < 30; s++) assert.equal(make(map, 3, s, o).drop, undefined); });
test('ที่วาง: ทุกคนไกลเท่ากัน ไม่ใกล้กว่า 3 เมตร ไม่เกินจำนวน อยู่บนพื้น ตรงกันทุกครั้งที่ถาม', () => each((map, n) => {
  let some = 0, none = 0; const spots = new Set(), kinds = new Set();
  for (let s = 1; s <= 150; s++) { const w = make(map, n, s * 7919), items = kit(n); let gap = false; assert.deepEqual(make(map, n, s * 7919).drop, w.drop);
    for (let r = 1; r < 4; r++) { const D = w.drop.on; assert.ok(D.length <= LOT(n)); if (!D.length) { assert.ok(!gap, 'ว่างสองยกติด'); gap = true; none++; } else { gap = false; some++;
      const d = w.f.map(f => Math.min(...D.map(o => Math.hypot(o.x - f.x, o.z - f.z)))); assert.ok(Math.min(...d) >= FAR - 1e-9, `${map} ${n} ใกล้ ${Math.min(...d)}`); assert.ok(Math.max(...d) - Math.min(...d) <= (n < 3 ? 1e-6 : n < 5 ? EVEN : LOOSE) + 1e-9, `${map} ${n} ไม่เท่ากัน`);
      for (const o of D) { assert.ok(o.z < (n < 3 ? 0 : 3.61), 'หลุดจอด้านใกล้'); spots.add(o.x.toFixed(1) + o.z.toFixed(1)); kinds.add(o.k); assert.equal(o.st, 'lie'); assert.ok(n >= (THINGS[o.k].min || 2)); assert.ok(eyes.rad(w, o.x, o.z) < w.R - 1); } } nextRound(w, items); } }
  assert.ok(some > none && none > 60, `${map} ${n} มี ${some} ไม่มี ${none}`); assert.ok(spots.size > 20, `${map} ${n} ที่ ${spots.size}`); assert.equal(kinds.size, n < 3 ? 2 : 3);
}));
test('เห็นตั้งแต่ก่อนเริ่มสู้ ไม่มีใครเก็บก็นอนอยู่จนพื้นหาย แล้วหายไปพร้อมพื้น', () => {
  const w = make('wide', 2, seed('wide', 2)), o = w.drop.on[0]; while (w.phase === 'ready') { assert.equal(w.drop.on[0].n, OLD); step(w, []); } w.drop.on = [{ ...o, x: 0, z: -5.1 }]; let gone = 0;
  for (let t = 0; t < 4200 && !gone; t++) { for (const f of w.f) Object.assign(f, { x: f.id ? 1 : -1, z: 0, st: 'idle', hp: 100 }); const under = eyes.rad(w, 0, -5.1) <= w.R; step(w, []); if (!w.drop.on.some(x => x.n === OLD)) { gone = w.time; assert.ok(!under || eyes.rad(w, 0, -5.1) > w.R, 'หายก่อนพื้น'); } }
  assert.ok(gone > LIE * 3, String(gone));
});
test('เก็บแล้วกลับไปใช้อายุปกติ: ถือได้ไม่เกิน 5 วินาที', () => {
  const w = make('wide', 2, seed('wide', 2)); while (w.phase !== 'fight') step(w, []); w.drop.n = 700; const o = w.drop.on[0]; Object.assign(w.f[0], { x: o.x, z: o.z }); Object.assign(w.f[1], { x: 0, z: -o.z }); for (let i = 0; i < 40; i++) step(w, [{ ...NONE, atk: i === 0 }, NONE]);
  assert.equal(w.drop.on[0].st, 'held'); assert.ok(w.drop.on[0].n < OLD); let t = 0; for (; w.drop.on.length && t < 900; t++) step(w, []); assert.ok(t < HOLD + 5, String(t));
});
test('ของบนพื้นพร้อมกันไม่เกินจำนวน ตลอดยกที่บอตสู้กันจริง', () => each((map, n) => {
  const w = make(map, n, seed(map, n)), B = w.f.map(newCrowd); let most = 0; for (let t = 0; t < 2600 && w.phase !== 'over'; t++) { step(w, w.f.map((f, i) => brawl(w, i, B[i], 'mid'))); most = Math.max(most, on(w).length); assert.ok(on(w).length <= LOT(n), `${map} ${n}`); } assert.ok(most > 0);
}));
test('ย้อนเวลาและส่งสถานะตอนมีของวางไว้: โลกเดิมทุกบิต ทั้งก่อนเริ่มสู้ ตอนแย่ง และหลังเก็บ', () => { for (const map of ['wide', 'pizza']) {
  const w = make(map, 2, seed(map, 2)), B = [newBrain(), newBrain()], tape = [], all = [], st = new Set();
  for (let t = 0; t < 900 && w.phase !== 'over'; t++) { const e = cloneWorld(w); if (t % 15 === 0) all.push([t, cloneWorld(w)]); for (const o of w.drop.on) st.add(o.st + (o.n >= OLD)); const q = [0, 1].map(i => unpack(pack(think(e, i, B[i], 'hard')))); tape.push(q); step(w, q); }
  const h = hashWorld(w); for (const [t, s] of all) { const v = cloneWorld(s); for (const q of tape.slice(t)) step(v, q); assert.equal(hashWorld(v), h); const m = readState(stateText(s)); assert.ok(m); assert.equal(hashWorld(m), hashWorld(s)); assert.equal(hashWorld(flipWorld(flipWorld(cloneWorld(s)))), hashWorld(s)); }
  assert.ok(st.has('lietrue') && st.has('heldfalse'), [...st].join()); } });
test('ปุ่มเพื่อนมาช้า: เดาผิดว่าใครเก็บของที่วางไว้ แล้วย้อนกลับมาตรงกัน', () => { let wrong = 0; for (let g = 1; g <= 12; g++) {
  const s = seed('wide', 2, g * 40), mk = () => make('wide', 2, s), A = new Rollback({ world: mk(), me: 0 }), C = new Rollback({ world: mk(), me: 1 }), a = newBrain(), c = newBrain(), late = [[], []];
  for (let t = 0; t < 800; t++) { A.tick(() => think(cloneWorld(A.w), 0, a, 'hard')); C.tick(() => think(cloneWorld(C.w), 1, c, 'hard')); if (t % 4 === 0) { late[0].push([t + 6, A.ak + 1, A.mine(), A.rc]); late[1].push([t + 6, C.ak + 1, C.mine(), C.rc]); } for (const [i, me, to] of [[0, A, C], [1, C, A]]) while (late[i][0]?.[0] <= t) { const [, from, keys, rc] = late[i].shift(); to.take(from, keys); to.ak = Math.max(to.ak, rc); } const x = A.w.drop.on[0], y = C.w.drop.on[0]; if (x?.st !== y?.st || x?.by !== y?.by) wrong++; }
  const k = Math.min(A.cf, C.cf); assert.ok(k > 600 || A.done && C.done, String(k)); assert.ok(A.stats.backN > 5); assert.equal(A.hashes[k], C.hashes[k]); } assert.ok(wrong > 0, 'ไม่เคยเห็นไม่ตรงกันเลย แปลว่าไม่ได้ลองย้อนจริง'); });
test('สองเครื่องออนไลน์เริ่มด้วยของชิ้นเดียวกัน   ปิดของตก = ไม่มีทั้งคู่', () => { let some = 0; for (let g = 0; g < 14; g++) for (const drops of [true, false]) { let t = 0; const d = [0, 1].map(me => new Duel({ me, now: () => t })); d[0].map = 'wide'; d[0].drops = drops; d[0].ready('umb'); d[1].ready('ring'); for (const i of [0, 1, 0]) d[1 - i].receive(JSON.parse(JSON.stringify(d[i].message()))); const [a, b] = d.map(x => x.rb.w); assert.equal(a.map, 'wide'); assert.equal(hashWorld(a), hashWorld(b)); if (drops) some += a.drop.on.length; else assert.equal(a.drop, undefined); } assert.ok(some > 2); });
test('ใบเริ่มยกหลายคน: ทุกเครื่องได้ของที่เดียวกัน และหมุนที่นั่งแล้วของไม่ย้าย', () => { let some = 0; for (const [map, n] of [['wide', 3], ['pizza', 4], ['pizza', 8]]) for (let s = 1; s < 12; s++) { const z = kit(n).map(() => 0), card = { n: 1, round: 2, map, salt: s, drops: 1, items: kit(n), wins: z, ult: z, dealt: z, seats: kit(n).map((_, i) => 'p' + i) }, got = readCard(JSON.parse(JSON.stringify(card))); assert.ok(got); const w = open(got), h = hashWorld(w); assert.equal(hashWorld(open(card)), h); some += w.drop.on.length; const at = JSON.stringify(w.drop.on.map(o => [o.k, o.x, o.z])), v = turnWorld(cloneWorld(w), 1); assert.equal(JSON.stringify(v.drop.on.map(o => [o.k, o.x, o.z])), at); } assert.ok(some > 5); });
test('ของวางไว้ปลอมจากเน็ตถูกปฏิเสธ', () => { const w = make('wide', 2, seed('wide', 2)); assert.ok(readState(stateText(w))); for (const bad of [o => { o.k = 'chair'; }, o => { o.x = 1e9; }, o => { o.by = 0; }, o => { o.t = 1e9; }, o => { o.n = -1; }, o => { o.extra = 1; }, o => { o.st = 'floor'; }]) { const v = cloneWorld(w); bad(v.drop.on[0]); assert.equal(readState(stateText(v)), null, String(bad)); } });
test('ลายเซ็นกติกาเปลี่ยนเมื่อขนาดลานหรือช่องของวางไว้เปลี่ยน', () => { const a = mapsKey(), { land, gifts, spawn } = MAPS.wide; MAPS.wide.gifts = 0; assert.notEqual(mapsKey(), a); MAPS.wide.gifts = gifts; MAPS.wide.land = q => land({ ...q, u: q.u * .9 }); assert.notEqual(mapsKey(), a); MAPS.wide.land = land; MAPS.wide.spawn = () => [0, 0]; assert.notEqual(mapsKey(), a); MAPS.wide.spawn = spawn; assert.equal(mapsKey(), a); assert.ok(dropsKey().length > 100); });
