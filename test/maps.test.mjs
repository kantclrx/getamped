// พื้นสนาม: node --test test/maps.test.mjs   ฉากทดลองอยู่ใน lib/labmaps.mjs
import test from 'node:test'; import assert from 'node:assert/strict';
import { MAPS, slab, disc, wedge, cut, probe, edge, under, ground, groundAt, rules, eyes, spawn, haven, inland, isRound, radius, memory, mapsKey } from '../js/maps.js'; import { LAB, IDS } from './lib/labmaps.mjs';
import { createWorld, nextRound, step, NONE, ITEMS, MOVES } from '../js/sim.js'; import { hashWorld, cloneWorld, stateText, readState, flipWorld, pack, unpack, Rollback, Duel } from '../js/net.js'; import { open, readCard, turnWorld } from '../js/party.js'; import { brawl, newCrowd } from '../js/crowd.js'; import { scan } from '../tools/ground.mjs'; import { rand, link } from './lib/link.mjs';
const K = Object.keys(ITEMS), ALL = Object.keys(MAPS), FLAT = ALL.filter(k => !MAPS[k].round);
const world = (map, items = ['umb', 'umb'], o = {}) => { const w = createWorld({ items, map, ...o }); while (w.phase !== 'fight') step(w, []); return w; }, put = (w, i, x, z, o = {}) => Object.assign(w.f[i], { x, z, y: 0, vx: 0, vz: 0, vy: 0, st: 'idle', t: 0, ...o }), run = (w, n, q = () => NONE) => { const ev = []; for (let t = 0; t < n; t++) ev.push(...step(w, w.f.map((f, i) => ({ ...NONE, ...q(i, t) }))).map(e => ({ ...e }))); return ev; };
const has = (b, x, z) => { const dx = x - b.x, dz = z - b.z, X = dx * b.k - dz * b.s, Z = dx * b.s + dz * b.k; if (b.pie) return Math.hypot(X, Z) < b.w && Math.abs(Math.atan2(X, Z)) < Math.atan2(b.c, b.h); const qx = Math.max(0, Math.abs(X) - b.w + b.c), qz = Math.max(0, Math.abs(Z) - b.h + b.c); return b.c ? Math.hypot(qx, qz) < b.c : Math.abs(X) < b.w && Math.abs(Z) < b.h; };

test('ระยะถึงขอบของทุกทรง: เครื่องหมายตรงกับนิยาม ทิศชี้ออก และเป็นระยะจริง', () => {
  const R = rand(3), S = [disc(1, 2, 3), slab(-1, 0, 5, 2, 1, .7), slab(0, 0, 3, 4), slab(2, 1, 4, 1.5, 1.5, -2), wedge(0, 0, 6, .4, Math.PI / 8), wedge(1, -1, 5, -2.5, 1.2)];
  for (const b of S) for (let i = 0; i < 4000; i++) { const x = (R() - .5) * 18, z = (R() - .5) * 18, [d, nx, nz] = edge(b, x, z); assert.equal(d < 0, has(b, x, z), JSON.stringify([b, x, z, d])); assert.ok(Math.abs(Math.hypot(nx, nz) - 1) < 1e-9); if (Math.abs(d) < 1e-3) continue; const [e] = edge(b, x - nx * d, z - nz * d); assert.ok(Math.abs(e) < 1e-6, `ก้าวไป ${d} แล้วไม่ถึงขอบ ${e}`); }
});
test('พื้นหลายแผ่น: มีพื้นเมื่อและเฉพาะเมื่อแผ่นบอกว่ามี ทุกฉาก ทุกช่วงเวลา', () => {
  const R = rand(4); for (const map of FLAT) { const w = world(map, ['umb', 'umb', 'umb', 'umb', 'umb'], { salt: 9 }); if (map === 'l_pizza') w.mem = { left: [0, 1, 1, 0, 0, 1, 0, 1] };
    for (const time of [0, 900, 2400, 4000]) { w.time = time; const g = ground(w); for (let i = 0; i < 3000; i++) { const x = (R() - .5) * 32, z = (R() - .5) * 28; let on = false; for (const b of g) if (b.m > 0 && has(b, x, z)) on = !b.cut; const p = probe(g, x, z); assert.equal(p.d < 0, on, `${map} ${x} ${z} ${p.d}`); assert.equal(under(g, x, z, 0) >= 0, on); } } }
});
test('ถามพื้น: เข้าข้างใน ไปที่ขอบ ทางกลับ ใช้ได้ทุกฉาก', () => {
  for (const map of ALL) { const w = world(map), R = rand(5); for (let i = 0; i < 1500; i++) { const x = (R() - .5) * 26, z = (R() - .5) * 20, [a, b] = rules.inside(w, x, z, .4), [hx, hz] = rules.home(w, x, z), [ix, iz] = inland(w, x, z), [vx, vz] = haven(w, x, z);
    assert.ok(rules.rad(w, a, b) <= w.R - .3, `${map} inside ${x} ${z} -> ${rules.rad(w, a, b) - w.R}`); assert.ok(rules.rad(w, vx, vz) <= w.R - .6, `${map} haven`); if (Math.hypot(x, z) > .01) assert.ok(Math.abs(Math.hypot(hx, hz) - 1) < 1e-9); assert.ok(Math.abs(Math.hypot(ix, iz) - 1) < 1e-9 || !x && !z);
    const r = rules.rad(w, x, z); if (r > w.R && r < w.R + .8) { const [p, q] = rules.rim(w, x, z, .28); const e = rules.rad(w, p, q) - w.R; assert.ok(e < .58 && (e > -.02 || Math.hypot(p - x, q - z) < 1 && e > -.3), `${map} rim ${e}`); /* ช่องแคบกว่า .56 ม.: เลยขอบแผ่นหนึ่งไปแตะอีกแผ่น */ } } }
});
test('ลานกลม: คำตอบคือสูตรเดิมทุกบิต', () => { const w = world('ring'), R = rand(6); for (let i = 0; i < 2000; i++) { const x = (R() - .5) * 20, z = (R() - .5) * 20; assert.equal(eyes.rad(w, x, z), Math.hypot(x, z)); const r = Math.hypot(x, z), l = Math.min(1, (w.R - .4) / r); assert.deepEqual(eyes.inside(w, x, z), [x * l, z * l]); } });
test('จุดเกิด 2-8 คน อยู่บนพื้นและไม่ซ้อนกัน', () => { for (const map of ALL) for (let n = 2; n <= 8; n++) { const w = createWorld({ items: Array.from({ length: n }, (_, i) => K[i % K.length]), map }); for (const f of w.f) { assert.ok(rules.rad(w, f.x, f.z) < w.R - .85, `${map} ${n} ${rules.rad(w, f.x, f.z) - w.R}`); for (const o of w.f) if (o !== f) assert.ok(Math.hypot(f.x - o.x, f.z - o.z) > (map === 'l_isles' || map === 'l_wrap' || map === 'l_ferry' || map === 'l_boats' ? .4 : 1.9), `${map} ${n} คน ห่าง ${Math.hypot(f.x - o.x, f.z - o.z)}`); } } });

test('เกาะ: เดินข้ามสะพานได้ เดินลงช่องว่างแล้วเกาะขอบได้ครั้งเดียว', () => {
  let w = world('l_isles'); put(w, 0, -6, 0); put(w, 1, 7, 3); run(w, 200, i => i ? {} : { x: 1 }); assert.ok(w.f[0].x > 4 && w.f[0].y === 0, `x ${w.f[0].x}`);
  w = world('l_isles'); put(w, 1, 7, 3); put(w, 0, 0, 1.6, { y: 0, st: 'jump' }); const ev = run(w, 200); assert.ok(ev.some(e => e.type === 'grab' && e.id === 0)); assert.ok(!w.f[0].out && rules.rad(w, w.f[0].x, w.f[0].z) < w.R);
});
test('หลุม: เดินตกหลุมกลางสนามได้ ปีนขึ้นได้', () => { const w = world('l_hole'); put(w, 1, -7, 0); put(w, 0, 0, 1.2, { st: 'jump' }); const ev = run(w, 240); assert.ok(ev.some(e => e.type === 'grab' && e.id === 0)); assert.ok(!w.f[0].out && Math.hypot(w.f[0].x, w.f[0].z) > 2.2); });
test('แผ่นขยับพาคนและของที่วางไป ไม่ตกเอง', () => {
  const w = world('l_ferry'); w.time = 100; const g = ground(w)[2]; put(w, 0, g.x + .5, .8); put(w, 1, 7, 0); w.f[1].shade = null; const a = w.f[0].face; run(w, 400); const b = ground(w)[2], d = Math.hypot(w.f[0].x - b.x, w.f[0].z - b.z); assert.equal(w.f[0].y, 0); assert.ok(Math.abs(d - Math.hypot(.5, .8)) < .15, `ห่างกลางแผ่น ${d}`); assert.ok(Math.abs(w.f[0].face - a) > .3);
});
test('พิซซ่า: ยืนคนเดียวครบเวลา ชิ้นหาย คนตก กลางไม่หาย', () => { const w = world('l_pizza'), a = Math.PI / 8; put(w, 0, Math.sin(a) * 8, Math.cos(a) * 8); put(w, 1, 0, 0); const ev = run(w, 260); assert.equal(ev.filter(e => e.type === 'slice').length, 1); assert.deepEqual(w.mem.left.map(v => v > 0), [false, true, true, true, true, true, true, true]); assert.ok(w.f[0].y < 0 || w.f[0].st === 'ledge' || w.f[0].out, w.f[0].st); assert.equal(w.f[1].y, 0); });
test('โต๊ะหมุน: พาคนบนกระจกวน ขอบกับกลางนิ่ง ตีทัพพีแล้วไถลออก', () => {
  const w = world('l_table', ['umb', 'umb', 'umb']); put(w, 0, 6, 0); put(w, 1, 9, 0); put(w, 2, 1, 0); w.mem = { a: 2, v: .0035, fast: 0 }; run(w, 120); assert.ok(Math.abs(Math.hypot(w.f[0].x, w.f[0].z) - 6) < .01); assert.ok(Math.abs(Math.atan2(-w.f[0].z, w.f[0].x) - .42) < .02, `${w.f[0].x} ${w.f[0].z}`); assert.deepEqual([w.f[1].x, w.f[1].z, w.f[2].x, w.f[2].z], [9, 0, 1, 0]);
  const a = w.mem.a, x = Math.sin(a) * 5, z = Math.cos(a) * 5; put(w, 1, x - 1, z, { face: Math.PI / 2 }); const ev = run(w, 60, (i, t) => ({ atk: i === 1 && t === 0 })); assert.equal(ev.filter(e => e.type === 'ladle').length, 1); assert.ok(Math.hypot(w.f[0].x, w.f[0].z) > 6.8);
});
test('สายพาน: พาคนที่ยืนเฉยไป 2.6 ม./วิ ปุ่มกลับทิศ', () => { const w = world('l_belts'); put(w, 0, -5, 0); put(w, 1, 0, 6); run(w, 60); assert.ok(Math.abs(w.f[0].x + 7.6) < .01, `${w.f[0].x}`); assert.equal(w.f[1].x, 0); put(w, 1, 0, 1.6 + .9, { face: Math.PI }); const ev = run(w, 60, (i, t) => ({ atk: i === 1 && t === 0 })); assert.equal(ev.filter(e => e.type === 'button').length, 1); assert.equal(w.mem.dir, -1); });
test('ซ้ายทะลุขวา: ความเร็วติดไปด้วย', () => { const w = world('l_wrap'); put(w, 0, 5, 0); put(w, 1, 0, 2); const ev = run(w, 40, i => i ? {} : { x: 1, run: true }); assert.ok(ev.some(e => e.type === 'wrap')); assert.ok(w.f[0].x < 0 && w.f[0].vx > 3); });
test('เรือ: ตีหัวเรือแล้วเรือไถลพาคนบนเรือไป', () => { const w = world('l_boats'); put(w, 0, 0, 8); put(w, 1, 0, 3.9, { face: 0 }); const ev = run(w, 40, (i, t) => ({ atk: i === 1 && t === 0 })); assert.ok(w.mem.d[0] > 1.5, `${w.mem.d}`); assert.ok(Math.abs(w.f[0].z - 8 - w.mem.d[0]) < .05, `${w.f[0].z} ${w.mem.d[0]}`); assert.equal(w.f[0].y, 0); assert.equal(ev.filter(e => e.type === 'out').length, 0); });
test('กติกาที่ไม่เกี่ยวกับพื้น: จุดแดงย้ายตามคนโดนตี แมวตบ และสนามกว้างขึ้นตามจำนวนคน', () => { const w = world('l_cat'); put(w, 0, 0, 0, { face: 0 }); put(w, 1, 0, 1); const ev = run(w, 40, (i, t) => ({ atk: !i && t === 0 })); assert.ok(ev.some(e => e.type === 'hit')); assert.equal(w.mem.by, 1); assert.equal(flipWorld(w).mem.by, 0); assert.ok(run(w, 470).some(e => e.type === 'paw')); assert.equal(world('l_cat', K.slice(0, 6)).R, 10); assert.equal(turnWorld({ ...world('l_cat', K.slice(0, 6)), mem: { by: 3, t: 0, x: 0, z: 0 } }, 3).mem.by, 0); });

const freeze = v => { if (v && typeof v === 'object') { Object.values(v).forEach(freeze); Object.freeze(v); } return v; };
test('เดินซ้ำได้เหมือนเดิมทุกบิต และความจำของฉากไม่ถูกแก้ก้อนเดิม: ทุกฉาก 2 5 8 คน', () => {
  let kinds = 0; for (const map of ALL) for (const n of [2, 5, 8]) {
    const items = Array.from({ length: n }, (_, i) => K[(i * 4 + n) % K.length]), w = createWorld({ items, map, salt: 77 }), B = items.map(newCrowd), log = []; let mid = null; for (let t = 0; t < 1500; t++) { freeze(w.mem); if (t === 700) mid = cloneWorld(w); const q = w.f.map((f, i) => unpack(pack(brawl(w, i, B[i], 'hard')))); log.push(q); step(w, q); if (w.phase === 'over' && w.pt > 60) nextRound(w, items); }
    const a = createWorld({ items, map, salt: 77 }); for (const [t, q] of log.entries()) { if (t === 700) break; step(a, q); a.seed = 0; if (a.phase === 'over' && a.pt > 60) nextRound(a, items); } mid.seed = a.seed = 0; if (n === 2) assert.equal(hashWorld(a), hashWorld(mid), `${map} ${n}`); let b = cloneWorld(mid); for (const q of log.slice(700)) { step(b, q); if (b.phase === 'over' && b.pt > 60) nextRound(b, items); } b.seed = w.seed = 0; assert.equal(hashWorld(b), hashWorld(w), `${map} ${n} คน เดินต่อจากกลางทาง`); kinds++;
  } assert.equal(kinds, ALL.length * 3);
});
test('ย้อนเวลา: ปุ่มเพื่อนมาช้า ทุกฉากจบที่โลกเดียวกัน', () => {
  for (const map of ALL) { const R = rand(8), mk = () => createWorld({ items: ['hook', 'bus'], map, salt: 5 }), A = new Rollback({ world: mk(), me: 0 }), B = new Rollback({ world: mk(), me: 1 }), key = () => ({ ...NONE, x: R() * 2 - 1, z: R() * 2 - 1, atk: R() < .1, skill: R() < .06, jump: R() < .04, run: R() < .5 }); let ka = key(), kb = key();
    for (let t = 0; t < 900; t++) { if (t % 14 === 0) ka = key(); if (t % 17 === 0) kb = key(); A.tick(() => ka); B.tick(() => kb); if (t % 6 === 0) { const a = A.mine(), b = B.mine(); B.take(A.ak + 1, a); A.take(B.ak + 1, b); A.ak = B.rc; B.ak = A.rc; } }
    const k = Math.min(A.cf, B.cf); assert.ok(k > 800 || A.done && B.done, `${map} ${k}`); assert.ok(A.stats.backN > 20); assert.equal(A.hashes[k], B.hashes[k], map); }
});
test('ฉากจากเน็ตไม่น่าเชื่อถือ: ชื่อ เลขประจำตา และความจำผิดรูปถูกทิ้ง', () => {
  const card = { n: 1, round: 1, map: 'ring', salt: 4, items: ['umb', 'glove', 'amp'], wins: [0, 0, 0], ult: [0, 0, 0], dealt: [0, 0, 0], seats: ['a', 'b', ''] }; assert.deepEqual(readCard(card), card);
  for (const bad of [{ map: 'nope' }, { map: '__proto__' }, { map: 'constructor' }, { map: 3 }, { map: undefined }, { salt: -1 }, { salt: 1.5 }, { salt: '4' }, { salt: 2 ** 40 }]) assert.equal(readCard({ ...card, ...bad }), null, JSON.stringify(bad)); assert.equal(open({ ...card, map: 'wide' }).map, 'wide');
  const w = world('l_cat'); assert.ok(readState(stateText(w))); for (const bad of [{ map: 'nope' }, { map: '__proto__' }, { salt: -3 }, { mem: null }, { mem: { by: 'x' } }, { mem: 5 }, { map: 'ring' }]) assert.equal(readState(stateText({ ...w, ...bad })), null, JSON.stringify(bad));
  assert.equal(readState(stateText({ ...world('ring'), mem: { a: 1 } })), null); const st = s => readState(stateText({ ...world('ring'), storm: s })); assert.ok(st({ t: 1, len: 300, by: 1, x: 0, z: 0 })); assert.equal(st({ t: 1, len: 300, by: 1 }), null);
});
test('สู้สองคนออนไลน์: ฉากตามเจ้าห้องทั้งสองเครื่อง ฉากปลอมไม่เริ่มเกม', () => {
  const go = (map, twist = m => m) => { let t = 0; const a = new Duel({ me: 0, now: () => t }), b = new Duel({ me: 1, now: () => t }); a.map = map; b.map = 'ring'; a.ready('umb'); b.ready('glove'); for (let i = 0; i < 6; i++) { t += 20; const x = JSON.parse(JSON.stringify(a.message())), y = JSON.parse(JSON.stringify(b.message())); b.receive(twist(x)); a.receive(y); } return [a, b]; };
  const [a, b] = go('wide'); assert.equal(a.rb.w.map, 'wide'); assert.equal(b.rb.w.map, 'wide'); assert.equal(a.rb.w.salt, b.rb.w.salt); assert.equal(a.rb.hashes[0], b.rb.hashes[0]);
  for (const f of [m => { m.r[2] = 'zzz'; return m; }, m => { m.r[3] = -1; return m; }, m => { m.r.length = 2; return m; }]) assert.equal(go('wide', f)[1].rb, null);
});
test('ไฟล์ของแต่ละชิ้นและบอตไม่คิดว่าสนามเป็นวงกลม', () => assert.deepEqual(scan(), []));
test('ลายเซ็นฉากเปลี่ยนเมื่อฉากเปลี่ยน', () => { const a = mapsKey(), old = MAPS.wide.close; MAPS.wide.close = [1, 2]; assert.notEqual(mapsKey(), a); MAPS.wide.close = old; assert.equal(mapsKey(), a); MAPS.wide.key = () => 'x'; assert.notEqual(mapsKey(), a); delete MAPS.wide.key; });
