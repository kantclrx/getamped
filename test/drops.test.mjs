// ของที่ตกจากรอยแยก: วงจรชีวิต ปุ่ม ผลของแต่ละชิ้น ความเสมอภาค และการเดินตรงกันทุกเครื่อง
import test from 'node:test'; import assert from 'node:assert/strict'; import { bite } from '../js/pace.js';
import { createWorld, step, nextRound, NONE, MOVES, ITEMS, verbOf } from '../js/sim.js'; import { THINGS, DROP_MOVES, FALL, LIE, HOLD, PUFF, COVER, SONG, fitsDrop, held, puffed, belled, when } from '../js/drops.js';
import { cloneWorld, flipWorld, hashWorld, readState, stateText, unpack, pack } from '../js/net.js'; import { think, newBrain } from '../js/bot.js'; import { brawl, newCrowd } from '../js/crowd.js';
const K = Object.keys(ITEMS), Q = o => ({ ...NONE, ...o });
// โลกที่เริ่มสู้แล้ว ไม่มีของตกเอง ใส่ของเองได้
const mk = (items = ['umb', 'glove'], o = {}) => { const w = createWorld({ items, seed: 3, drops: true, ...o }); while (w.phase !== 'fight') step(w, items.map(() => NONE)); for (let i = 0; i < 30; i++) step(w, items.map(() => NONE)); w.drop.n = 900; return w; };
const at = (f, x, z, face) => Object.assign(f, { x, z, y: 0, vx: 0, vz: 0, vy: 0, st: 'idle', t: 0, stop: 0, inv: 0, face: face ?? f.face });
const thing = (k, st, o = {}) => ({ n: 1, k, st, x: 0, z: 0, t: 0, by: -1, rest: 0, u: 0, sh: 0, ...o }), fxOf = (k, by, t) => ({ k, by, t, s: 0, hits: [] });
const run = (w, n, f = () => []) => { const ev = []; for (let i = 0; i < n; i++) { const q = f(i); ev.push(...step(w, w.f.map((_, j) => Q(q[j] || {}))).map(e => ({ ...e, at: i }))); } return ev; };
const has = (ev, t) => ev.filter(e => e.type === t);

test('ปิดของตก = ไม่มี w.drop เลย   ห้องซ้อมกับห้องล่าไม่มีของตกแม้ขอมา', () => { for (const o of [{}, { drops: true, practice: true }, { drops: true, law: ['ice'] }]) assert.equal(createWorld(o).drop, undefined); assert.ok(createWorld({ drops: true }).drop); });
test('วงจรชีวิต: ประกาศ → ตกหลัง 3 วินาที → เก็บด้วยปุ่มตี → ถือ → ปา → หาย', () => {
  const w = mk(); w.drop.n = 0; at(w.f[0], -6, 0); at(w.f[1], 6, 0); const ev = run(w, when(w, 0) - w.time + FALL + 2), a = has(ev, 'dropsoon')[0], b = has(ev, 'dropland')[0]; assert.ok(a && b); assert.ok(b.at - a.at >= 175 && b.at - a.at <= 185); assert.deepEqual([a.x, a.z], [b.x, b.z]);
  w.drop.on = [thing('bun', 'lie')]; at(w.f[0], .5, 0); run(w, 8); assert.equal(held(w, w.f[0]), undefined, 'เดินทับเฉยๆ ยังไม่เก็บ'); assert.equal(verbOf(w, w.f[0]).word, 'เก็บ');
  assert.equal(has(run(w, 20, i => [{ atk: i === 0 }]), 'dropget').length, 1); assert.equal(verbOf(w, w.f[0]).word, 'กิน'); assert.equal(has(run(w, 60, i => [{ jump: i === 0, atk: i === 12 }]), 'dropthrow').length, 1, 'โดดแล้วตี = ปาทิ้ง'); run(w, 60); assert.equal(w.drop.on.length, 0);
});
test('นอนนานหรือถือนานเกินไป ของหายเอง', () => { for (const [st, by, n] of [['lie', -1, LIE], ['held', 0, HOLD]]) { const w = mk(); w.drop.on = [thing('bell', st, { by, x: 4 })]; run(w, n - 5); assert.equal(w.drop.on.length, 1); run(w, 10); assert.equal(w.drop.on.length, 0, st); } });
test('มีคนยืนในระยะหมัด กดตี = ต่อย ไม่ใช่ก้มเก็บ', () => { const w = mk(); w.drop.on = [thing('bun', 'lie')]; at(w.f[0], .3, 0, 1.57); at(w.f[1], 1.4, 0); assert.equal(verbOf(w, w.f[0]), null); run(w, 2, i => [{ atk: i === 0 }]); assert.ok(!w.f[0].move.startsWith('dr_')); });
test('โดนตีแล้วของหลุดมือ กระเด้งเข้าหากลางสนาม ไม่ใช่ไปหาคนตี', () => {
  const w = mk(); w.drop.on = [thing('bun', 'held', { by: 0 })]; at(w.f[0], 5, 0, 1.57); at(w.f[1], 6.2, 0, -1.57); const ev = run(w, 14, i => [{}, { atk: i === 0 }]); assert.ok(has(ev, 'hit').length); const o = w.drop.on[0]; assert.equal(o.st, 'lie'); assert.ok(Math.hypot(o.x, o.z) < 4 && Math.hypot(o.x, o.z) > 2.5);
});
test('ก้มเก็บพร้อมกัน: คนใกล้กว่าได้ ใกล้เท่ากันเป๊ะไม่มีใครได้ และไม่ขึ้นกับลำดับผู้เล่น', () => {
  for (const [a, b, who] of [[-.9, 1, 0], [-1, .9, 1], [-1, 1, -1]]) { const w = mk(); w.drop.on = [thing('bell', 'lie')]; at(w.f[0], a, 0, 1.57); at(w.f[1], b, 0, -1.57); run(w, 7, i => [{ atk: i === 0 }, { atk: i === 0 }]); assert.equal(w.drop.on[0].by, who, `${a} ${b}`); }
});
test('กินต้องหยุดยืน 0.7 วินาที โดนตีตอนนั้น = ไม่ได้กิน', () => {
  const w = mk(); w.drop.on = [thing('bun', 'held', { by: 0 })]; at(w.f[0], 0, 0); at(w.f[1], 5, 0); assert.equal(has(run(w, 50, i => [{ atk: i === 0 }]), 'dropeat')[0].at, MOVES.dr_e.from); assert.ok(puffed(w, w.f[0]));
  const v = mk(); v.drop.on = [thing('bun', 'held', { by: 0 })]; at(v.f[0], 0, 0, 1.57); at(v.f[1], 1.1, 0, -1.57); const ev = run(v, 60, i => [{ atk: i === 0 }, { atk: i === 12 }]); assert.equal(has(ev, 'dropeat').length, 0); assert.equal(v.drop.on[0].st, 'lie');
});
test('ซาลาเปา: หมัดเบาเด้งออก ท่าหนักทำลมออก พุ่งถอยหลังตามทางที่หัน ราวสามเมตร', () => {
  const w = mk(); w.drop.fx = [fxOf('bun', 0, 300)]; at(w.f[0], 0, 0, 1.57); at(w.f[1], 1.2, 0, -1.57); let ev = run(w, 14, i => [{}, { atk: i === 0 }]); assert.equal(has(ev, 'dropboing').length, 1); assert.equal(has(ev, 'hit').length, 0); assert.ok(!['hurt', 'air'].includes(w.f[0].st)); assert.ok(puffed(w, w.f[0]));
  at(w.f[0], 0, 0, 1.57); at(w.f[1], 1.2, 0, -1.57); ev = run(w, 40, i => [{}, { skill: i === 0 }]); assert.equal(has(ev, 'dropburst').length, 1); assert.ok(!puffed(w, w.f[0])); run(w, 40); assert.ok(w.f[0].x < -2.4 && w.f[0].x > -3.8, String(w.f[0].x));
  const v = mk(); v.drop.fx = [fxOf('bun', 0, 5)]; at(v.f[0], 7, 0, -1.57); at(v.f[1], -5, 0); run(v, 60); assert.ok(['fall', 'ledge', 'climb', 'idle'].includes(v.f[0].st) && v.f[0].ledge, 'หันก้นให้ขอบ = ปลิวตกขอบเอง');
});
test('ระฆัง: ครอบแล้วยังเดินได้ ตีจากข้างในได้ ไม่เสียการบังคับเกิน 1 วินาทีแม้โดนรัว', () => {
  const w = mk(); w.drop.on = [thing('bell', 'held', { by: 0 })]; at(w.f[0], -2, 0, 1.57); at(w.f[1], 2, 0); let ev = run(w, 45, i => [{ atk: i === 0 }]); assert.equal(has(ev, 'dropcover').length, 1); assert.ok(belled(w, w.f[1])); at(w.f[0], -5, 0); const x = w.f[1].z; run(w, 20, () => [{}, { z: 1, run: true }]); assert.ok(w.f[1].z - x > .7, 'เดินได้');
  run(w, 10, () => [{}, { jump: true, skill: true, guard: true }]); assert.ok(w.f[1].y === 0 && !['jump', 'guard', 'atk'].includes(w.f[1].st));
  // โดนรัวหมัด: ช่วงที่บังคับไม่ได้ยาวสุดต้องไม่เกิน 1 วินาที
  let off = 0, worst = 0; for (let i = 0; i < 90 && belled(w, w.f[1]); i++) { at(w.f[0], w.f[1].x - 1, w.f[1].z, 1.57); const s = belled(w, w.f[1]).s; step(w, [Q({ atk: i % 2 === 0 }), NONE]); off = s > 0 || w.f[1].st === 'hurt' ? off + 1 : 0; worst = Math.max(worst, off); } assert.ok(worst <= 60, String(worst));
  const v = mk(); v.drop.fx = [fxOf('bell', 1, 100)]; at(v.f[0], -.8, 0, 1.57); at(v.f[1], .8, 0); ev = run(v, 30, i => [{}, { atk: i === 0 }]); assert.equal(has(ev, 'dropring').length, 1); assert.ok(has(ev, 'hit').some(e => e.to === 0 && e.move === 'dr_kw')); assert.ok(!belled(v, v.f[1])); assert.ok(v.f[0].x < -1.8);
});
test('ระฆัง: อยู่ข้างในตกขอบไม่ได้ ครอบซ้ำทันทีไม่ได้ ปาพลาดแล้วยังอยู่ให้คนอื่นเก็บ', () => {
  const w = mk(); w.drop.fx = [fxOf('bell', 1, COVER)]; at(w.f[1], 7.5, 0); at(w.f[0], -5, 0); run(w, COVER - 5, () => [{}, { x: 1, run: true }]); assert.ok(Math.hypot(w.f[1].x, w.f[1].z) < w.R && w.f[1].y === 0); run(w, 10); assert.ok(!belled(w, w.f[1]));
  at(w.f[0], -2, 0, 1.57); at(w.f[1], 1, 0); w.drop.on = [thing('bell', 'held', { by: 0 })]; run(w, 40, i => [{ atk: i === 0 }]); assert.ok(!belled(w, w.f[1]), 'เพิ่งหลุดมา ครอบซ้ำไม่ได้');
  const v = mk(); v.drop.on = [thing('bell', 'held', { by: 0 })]; at(v.f[0], -5, 0, 0); at(v.f[1], 6, 5); run(v, 80, i => [{ z: 1, atk: i === 0 }]); const o = v.drop.on[0]; assert.ok(o?.st === 'lie' && Math.hypot(o.x, o.z) < v.R);
});
test('เก้าอี้: น้อยกว่าคนหนึ่งตัว ห่างกลางเท่ากัน คนไม่ได้นั่งโดนดีด คนนั่งไม่โดน', () => {
  for (const n of [2, 3, 4]) { const w = mk(K.slice(0, n)); w.drop.on = [thing('chairs', 'held', { by: 0 })]; w.f.forEach((f, i) => at(f, Math.sin(i * 6.28 / n) * 5.5, Math.cos(i * 6.28 / n) * 5.5)); run(w, 26, i => [{ atk: i === 0 }]); const c = w.drop.song.c; assert.equal(c.length, n - 1); assert.ok(c.every(k => Math.abs(Math.hypot(k.x, k.z) - Math.hypot(c[0].x, c[0].z)) < 1e-9)); c.forEach((k, i) => at(w.f[i], k.x, k.z)); const ev = run(w, SONG + 2), hit = has(ev, 'hit'); assert.deepEqual(hit.map(e => e.to), [n - 1]); assert.ok(hit[0].dmg <= 5); assert.equal(w.drop.song, null); }
});
test('เก้าอี้: สองคนก้าวขึ้นพร้อมกันเป๊ะ ไม่มีใครได้   ใครนั่งก่อนได้นั่งต่อจนโดนตี', () => {
  const w = mk(), song = () => ({ by: 0, t: 200, c: [{ x: 0, z: 0, by: -1 }] }); w.drop.song = song(); at(w.f[0], -.5, 0); at(w.f[1], .5, 0); step(w, [NONE, NONE]); assert.equal(w.drop.song.c[0].by, -1);
  w.drop.song = song(); at(w.f[0], .1, 0, 1.57); at(w.f[1], 5, 0); run(w, 2); assert.equal(w.drop.song.c[0].by, 0); at(w.f[1], 1.2, 0, -1.57); run(w, 14, i => [{}, { atk: i === 0 }]); assert.notEqual(w.drop.song.c[0].by, 0);
});
test('พลังเหลือเป็นเศษ: ระฆังครอบอยู่โดนตีไม่น็อก ไม่เติมพลังให้ และกินหลอดตามตารางความยาวยก', () => {
  const B = bite({ f: [0, 0] }); for (const [hp, left] of [.5, 1, 1.5, 2, 3.5, 40].map(a => [a, a - Math.min(3, Math.floor(Math.max(0, a - 1) / B)) * B])) { const w = mk(); w.f[1].hp = hp; w.drop.fx = [fxOf('bell', 1, 100)]; at(w.f[0], 0, 0, Math.PI / 2); at(w.f[1], 1.1, 0); const ev = run(w, 12, i => [{ atk: i === 0 }]); assert.equal(has(ev, 'dropbong').length, 1); assert.equal(w.f[1].hp, left); assert.ok(left <= hp && left >= Math.min(1, hp)); }
});
test('ของที่เก็บได้น็อกใครไม่ได้ และเบากว่าท่าหนักของตัวเอง', () => {
  for (const m of Object.values(DROP_MOVES)) assert.ok(m.dmg <= 8 && (m.stun || 0) <= 60, m.name); const w = mk(); w.f[1].hp = 2; w.drop.fx = [fxOf('bell', 0, 100)]; at(w.f[0], 0, 0); at(w.f[1], 1, 0); const ev = run(w, 40, i => [{ atk: i === 0 }]); assert.ok(has(ev, 'hit').length); assert.equal(w.f[1].hp, 1);
});
test('ไม่มีของใหม่ตอนสนามแคบแล้ว และเวลากับจุดมาจากเลขประจำตาเท่านั้น', () => {
  const go = (salt, seed) => { const w = createWorld({ items: ['umb', 'glove'], drops: true, salt, seed }), l = []; for (let t = 0; t < 6000; t++) { for (const f of w.f) f.hp = 100; step(w, [NONE, NONE]); for (const e of w.events) if (e.type === 'dropsoon') l.push([w.time, e.x, e.z, e.what, w.R]); } return l; }, a = go(5, 1), b = go(5, 99), c = go(6, 1); assert.deepEqual(a, b); assert.notDeepEqual(a, c); assert.ok(a.length >= 3 && a.every(q => q[4] > 5.4));
});
test('เก้าอี้ดนตรีตกเมื่อเหลืออย่างน้อยสามคน   ตัวต่อตัวมีแค่ระฆังกับซาลาเปา และทุกแบบมาครบก่อนซ้ำ', () => {
  const kinds = (n, salt, gone = 0) => { const w = createWorld({ items: K.slice(0, n), drops: true, salt }), l = []; for (let t = 0; t < 4200; t++) { for (const f of w.f) { f.hp = 100; if (f.id >= n - gone) f.out = true; } step(w, w.f.map(() => NONE)); for (const e of w.events) if (e.type === 'dropsoon') l.push(e.what); } return l; };
  for (let salt = 1; salt <= 12; salt++) {
    const two = kinds(2, salt); assert.ok(two.length >= 3); assert.ok(!two.includes('chairs'), two.join()); assert.ok(two.every((k, i) => !i || k !== two[i - 1]), two.join());
    for (const n of [3, 4]) assert.equal(new Set(kinds(n, salt).slice(0, 3)).size, 3, n + ' คน');
    assert.ok(!kinds(4, salt, 2).includes('chairs'), 'ตะลุมบอนเหลือสองคนแล้ว');
  }
});
test('ตกบนพื้นที่หายไปแล้ว = ลงกลางแทน', () => { const w = mk(); w.time = 9000; w.R = 2.4; w.drop.on = [thing('bell', 'warn', { x: 4, t: FALL - 2 })]; run(w, 3); assert.deepEqual([w.drop.on[0].st, w.drop.on[0].x], ['lie', 0]); });
test('ของของแต่ละชิ้นจัดการลูกที่ปามาได้เอง: ร่มปัดระฆังกลับไปครอบคนปา', () => {
  const w = mk(['glove', 'umb']); w.drop.on = [thing('bell', 'held', { by: 0 })]; at(w.f[0], -2, 0, 1.57); at(w.f[1], 1.6, 0, -1.57); const ev = run(w, 90, i => [{ atk: i === 0 }, { guard: i > 18 && i < 24, atk: i === 23 }]); assert.ok(has(ev, 'reflect').length, 'ปัดได้'); assert.ok(has(ev, 'dropcover').some(e => e.to === 0));
});
test('บอตสู้ก่อนเก็บ: เขายืนอยู่ใกล้ไม่หันไปหาของ เขาล้มหรืออยู่ไกลค่อยไป', () => {
  const walks = (gap, st) => { let n = 0; for (let seed = 1; seed <= 20; seed++) { const w = mk(['umb', 'glove']); w.seed = seed * 77; w.drop.on = [thing('bun', 'lie', { x: 0, z: 4, t: 60 })]; at(w.f[0], 0, 0); at(w.f[1], 0, -gap); const b = newBrain(); let q; for (let t = 0; t < 24; t++) { w.f[1].st = st; q = think(w, 0, b, 'hard'); } if (q.z > .5) n++; } return n; };
  assert.ok(walks(3, 'idle') <= 3, 'ใกล้'); assert.ok(walks(7, 'idle') >= 10, 'ไกล'); assert.ok(walks(3, 'down') >= 10, 'ล้มอยู่');
});
test('บอตทุกชิ้นสู้กับของตกได้ครบทุกแบบ ไม่พัง และสถานะถูกรูปทุก tick (2 และ 4 คน)', () => {
  const seen = new Set(); for (let g = 0; g < K.length * 2; g++) for (const n of [2, 4]) { if (n === 4 && g % 3) continue; const it = Array.from({ length: n }, (_, i) => K[(g + i * 4) % K.length]), w = createWorld({ items: it, seed: g + 1, salt: g * 7 + 1, drops: true }), B = it.map(() => n > 2 ? newCrowd() : newBrain());
    for (let t = 0; t < 2600 && w.phase !== 'over'; t++) { step(w, w.f.map((f, i) => n > 2 ? brawl(w, i, B[i], 'hard') : think(w, i, B[i], 'mid'))); for (const e of w.events) if (e.type.startsWith('drop')) seen.add(e.type); for (const f of w.f) assert.ok(Number.isFinite(f.x + f.y + f.z), it.join()); if (t % 7 === 0) assert.ok(fitsDrop(JSON.parse(JSON.stringify(w.drop)), n), JSON.stringify(w.drop)); } }
  for (const e of ['dropget', 'droplost', 'dropthrow', 'dropcover', 'dropring', 'dropeat', 'dropboing', 'dropleak', 'dropsong', 'dropstop', 'dropseat']) assert.ok(seen.has(e), e);
});
test('ย้อนเวลา กลับฝั่ง และส่งสถานะ: ได้โลกเดิมทุกบิต', () => {
  const w = createWorld({ items: ['umb', 'ring'], seed: 5, salt: 12, drops: true }), B = [newBrain(), newBrain()], tape = []; let snap, h, m; const all = [];
  for (let t = 0; t < 2400; t++) { const e = cloneWorld(w), q = [think(e, 0, B[0], 'mid'), think(e, 1, B[1], 'mid')].map(x => unpack(pack(x))); if (t % 60 === 0) { all.push([t, cloneWorld(w)]); } tape.push(q); step(w, q); if (w.phase === 'over') break; }
  h = hashWorld(w); for (const [t, s] of all) { const v = cloneWorld(s); for (const q of tape.slice(t)) step(v, q); assert.equal(hashWorld(v), h); m = readState(stateText(s)); assert.ok(m, 'อ่านกลับได้'); assert.equal(hashWorld(m), hashWorld(s)); if (s.drop.on.some(o => o.by >= 0)) assert.equal(flipWorld(cloneWorld(s)).drop.on.find(o => o.by >= 0).by, 1 - s.drop.on.find(o => o.by >= 0).by); }
});
test('สถานะปลอมจากเน็ตถูกปฏิเสธ', () => {
  const w = mk(); w.drop.on = [thing('bell', 'held', { by: 0 })]; w.drop.fx = [fxOf('bun', 1, 50)]; w.drop.song = { by: 0, t: 9, c: [{ x: 0, z: 0, by: 1 }] }; assert.ok(readState(stateText(w)));
  for (const bad of [d => { d.on[0].k = 'constructor'; }, d => { d.on[0].by = 7; }, d => { d.on[0].by = -1; }, d => { d.on[0].x = null; }, d => { d.fx[0].by = 5; }, d => { d.fx[0].hits = [9]; }, d => { d.fx[0].t = 1e9; }, d => { d.fx.push({ ...d.fx[0] }); }, d => { d.song.c = []; }, d => { d.song.c[0].by = 4; }, d => { d.on = {}; }, d => { d.x = 1; }, d => { d.s = -1; }, d => { d.on[0].st = 'gone'; }]) { const v = cloneWorld(w); bad(v.drop); assert.equal(readState(stateText(v)), null, String(bad)); } const v = cloneWorld(w); v.drop = null; assert.equal(readState(stateText(v)), null);
});
const { Duel } = await import('../js/net.js'), { readCard, open } = await import('../js/party.js');
test('ออนไลน์: เจ้าห้องเป็นคนเลือกว่ามีของตกไหม สองเครื่องได้โลกเดียวกัน และเดินตรงกันจนของตกถูกใช้', tt => {
  let r = 7; const was = Math.random; Math.random = () => (r = r * 16807 % 2147483647) / 2147483647; tt.after(() => { Math.random = was; }); // เมล็ดคงที่ บางตาสุ่มบอตไม่เก็บของเลย
  for (const on of [true, false]) {
    let t = 0; const now = () => t, d = [0, 1].map(me => new Duel({ me, now })); d[0].drops = on; d[1].drops = !on; d[0].ready('umb'); d[1].ready('ring'); const post = i => d[1 - i].receive(JSON.parse(JSON.stringify(d[i].message()))); post(0); post(1); post(0); assert.ok(d[0].rb && d[1].rb); assert.equal(!!d[0].rb.w.drop, on); assert.equal(hashWorld(d[0].rb.w), hashWorld(d[1].rb.w)); if (!on) continue;
    const B = [newBrain(), newBrain()], seen = new Set(), late = [[], []]; for (let i = 0; i < 2600 && !d[0].rb.done; i++) { t += 1000 / 60; for (const k of [0, 1]) { d[k].tick(() => { const v = cloneWorld(d[k].rb.w); for (const o of v.drop.on) seen.add(o.st); return think(v, k, B[k], 'hard'); }); if (i % 3 === 0) late[k].push([i + 5, JSON.stringify(d[k].message())]); while (late[k][0]?.[0] <= i) d[1 - k].receive(JSON.parse(late[k].shift()[1])); } }
    const n = Math.min(...d.map(x => x.rb.cf)); assert.ok(n > 900, String(n)); assert.equal(d[0].rb.hashes[n], d[1].rb.hashes[n]); assert.equal(d[0].resyncs + d[1].resyncs, 0); assert.ok(seen.has('held'), [...seen].join());
  }
});
test('ใบเริ่มยกของห้องหลายคนพกค่าของตก และไม่รับค่าแปลก', () => { const c = { n: 1, round: 2, map: 'ring', salt: 4, drops: 1, items: ['umb', 'glove', 'amp'], wins: [0, 0, 0], ult: [0, 0, 0], dealt: [0, 0, 0], seats: ['a', 'b', ''] }; assert.deepEqual(readCard(c), c); assert.ok(open(c).drop); for (const v of [0, 2, true, '1', null]) assert.equal(readCard({ ...c, drops: v }), null); const { drops, ...d } = c; assert.equal(open(readCard(d)).drop, undefined); });
test('น็อกพร้อมจังหวะประกาศของตกพอดี: ของยังมีชนิดเสมอ', () => {
  const w = mk(); w.drop.n = 0; w.time = when(w, 0) - 1; at(w.f[0], -3, 0); at(w.f[1], 3, 0); w.f[1].hp = 0; w.f[1].st = 'ko'; w.f[1].out = true;
  const ev = has(run(w, 2), 'dropsoon'); for (const e of ev) assert.ok(THINGS[e.what], 'ชนิดของที่ประกาศ'); for (const o of w.drop.on) assert.ok(THINGS[o.k]); assert.ok(ev.length, 'ต้องประกาศจริงถึงจะพิสูจน์ได้');
});
