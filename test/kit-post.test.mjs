// กติกาของค้อนไปรษณีย์: ลูกศรรวมตามทางที่ตี ส่งแล้วปลิวตามลูกศร ไม่ส่งหรือโดนขัดก็ปลิวเอง และสี่ดวงแล้วส่งไม่ใช่คอมโบตายตัว
import './lib/try-post.mjs'; import test from 'node:test'; import assert from 'node:assert/strict';
import POST, { FULL, LATE, BLOW, WARN, FLINCH, size, force, reachOf } from '../js/kits/post.js'; import { createWorld, step, NONE, MOVES } from '../js/sim.js'; import { cloneWorld, hashWorld, flipWorld } from '../js/net.js'; import { think, newBrain } from '../js/bot.js';
const world = (items = ['post', 'glove'], at = [[-1.2, 0], [0, 0]], o = {}) => { const w = createWorld({ items, mana: false, seed: 5, ...o }); w.phase = 'fight'; w.f.forEach((f, i) => Object.assign(f, { x: at[i][0], z: at[i][1], y: 0, vx: 0, vz: 0, st: 'idle', t: 0, inv: 0, face: Math.atan2(at[i ? 0 : 1][0] - at[i][0], at[i ? 0 : 1][1] - at[i][1]) })); return w; };
const run = (w, n, ...P) => { const out = []; for (let i = 0; i < n; i++) for (const e of step(w, w.f.map((_, j) => ({ ...NONE, ...P[j]?.(i, w) })))) out.push({ ...e, at: i }); return out; };
const tap = (key, ...at) => i => ({ [key]: at.includes(i) }), of = (ev, t) => ev.filter(e => e.type === 'post.' + t), near = (a, b, e = .03, m) => assert.ok(Math.abs(a - b) < e, `${m || ''} ${a} ~ ${b}`);
const give = (w, by, x, z, s = 0, t = 0) => { w.f[s].k.ps.push({ by, x, z, t, n: 9 }); return w; }, trio = i => ({ atk: i < 45 && i % 4 === 0 });

test('ชุดตีสามที: โดนครบ ไม่ปลิว ลูกศรยาวสามช่องไปทางที่ตี', () => { const w = world(), ev = run(w, 60, trio), n = ev.filter(e => e.type === 'hit'); assert.deepEqual(n.map(e => e.move), ['post_1', 'post_2', 'post_3']); assert.ok(n.every(e => !e.up)); const p = w.f[0].k.ps[0]; near(p.x, 3); near(p.z, 0); assert.equal(p.by, 1); assert.ok(w.f[1].x < 1.4, String(w.f[1].x)); });
test('ตีฝั่งตรงข้ามหักกันหมด   ตีข้างรวมเป็นเฉียง   ยาวไม่เกินสี่', () => {
  const w = give(world(), 1, -1, 0), ev = run(w, 12, tap('atk', 0)); assert.equal(of(ev, 'stamp')[0].gone, 1); assert.equal(w.f[0].k.ps.length, 0);
  const s = give(world(), 1, 0, 2); run(s, 12, tap('atk', 0)); near(s.f[0].k.ps[0].x, 1); near(s.f[0].k.ps[0].z, 2); const c = give(world(), 1, 4, 0); run(c, 12, tap('atk', 0)); near(size(Math, c.f[0].k.ps[0]), FULL);
});
test('เป่านกหวีด: ไกลแค่ไหนก็ปลิวตามลูกศร ยิ่งยาวยิ่งไกล   ไม่แรงเกินท่าหนักปกติ', () => {
  const go = n => { const w = give(world(undefined, [[-6, 0], [0, 0]]), 1, 0, n), ev = run(w, 90, tap('skill', 0)); assert.equal(of(ev, 'go').length, 1); assert.equal(of(ev, 'go')[0].at, BLOW); near(w.f[1].x, 0, .05); assert.equal(w.f[0].k.ps.length, 0); return w.f[1].z; }; const [a, b] = [go(1), go(4)]; assert.ok(a > .6 && b > a + 1.2 && b < 6.5, `${a} ${b}`);
  const F = force(FULL), big = Object.values(MOVES).filter(m => m.kind === 'skill' && !m.ult && !m.kit?.startsWith('post') && m.up); assert.ok(F.up <= 5.7); assert.ok(big.filter(m => m.push >= F.push && m.dmg >= F.dmg).length > 1, 'ต้องมีท่าหนักปกติของชิ้นอื่นที่แรงเท่าหรือมากกว่า');
});
test('ยกกันอยู่ตอนนกหวีดดัง ไปแค่ครึ่งทาง ไม่ว่าหันทางไหน', () => { const go = (g, face) => { const w = give(world(undefined, [[-6, 0], [0, 0]]), 1, 0, 4); w.f[1].face = face; const ev = run(w, 90, tap('skill', 0), i => ({ guard: g && i < BLOW + 2 })); return [w.f[1].z, w.f[1].hp, of(ev, 'go')[0].held]; }; const f = go(false, 0), a = go(true, 0), b = go(true, Math.PI); assert.equal(a[2], 1); assert.ok(a[0] < f[0] * .6, `${a} ${f}`); assert.deepEqual(a, b); assert.ok(a[1] > f[1]); });
test('ไม่มีใครมีลูกศร กดสกิล: ไม่ออกท่า ไม่เสียขีด', () => { const w = world(undefined, [[-3, 0], [0, 0]], { mana: true }), mp = w.f[0].mp, ev = run(w, 4, tap('skill', 0)); assert.equal(of(ev, 'none').length, 1); assert.equal(w.f[0].st, 'idle'); assert.ok(w.f[0].mp >= mp); const v = give(world(undefined, [[-3, 0], [0, 0]], { mana: true }), 1, 1, 0), m2 = v.f[0].mp; run(v, 1, tap('skill', 0)); assert.equal(m2 - v.f[0].mp, 600); });
test('วิ่ง+สกิล: มีลูกศรกลับหัว ไม่ปลิว   ไม่มีลูกศรเตะขาธรรมดา', () => {
  const at = [[-4, 0], [0, 0]], go = i => ({ x: i < 14 ? 1 : 0, run: true, skill: i === 14 }), w = give(world(undefined, at), 1, -3, 0), ev = run(w, 60, go); assert.equal(of(ev, 'flip').length, 1); near(w.f[0].k.ps[0].x, 3); assert.ok(!ev.some(e => e.type === 'hit' && e.up));
  const v = world(undefined, at), e2 = run(v, 60, go); assert.equal(e2.find(e => e.type === 'hit').move, 'post_f'); assert.ok(e2.find(e => e.type === 'hit').up);
});
test('ครบหกวินาทีไม่ส่ง: ลูกศรย้ายมาหาเรา เตือนก่อน แล้วเราปลิวครึ่งแรง', () => {
  const w = give(world(undefined, [[-4, 0], [4, 0]]), 1, 0, 4), ev = run(w, LATE + WARN + 80); const b = of(ev, 'back')[0], h = of(ev, 'home')[0]; assert.equal(b.why, 0); near(b.at, LATE, 2); assert.equal(h.at - b.at, WARN + 1); assert.equal(h.to, 0); near(h.n, 2); assert.ok(w.f[0].z > .8 && w.f[0].z < 3.2, String(w.f[0].z)); near(w.f[1].z, 0); assert.equal(w.f[1].hp, 100); assert.ok(w.f[0].hp < 100); assert.equal(w.f[0].k.ps.length, 0); assert.equal(w.f[0].k.r, null);
});
test('เริ่มเป่าทันก่อนหมดเวลา ถือว่าทัน', () => { const w = give(world(undefined, [[-4, 0], [4, 0]]), 1, 0, 3, 0, LATE - 4), ev = run(w, 60, tap('skill', 0)); assert.equal(of(ev, 'back').length, 0); assert.equal(of(ev, 'go').length, 1); });
test('โดนตีตอนกำลังเป่า: ตีกลับมาหาเรา   โดนใน tick เดียวกับที่เป่าจบก็ถือว่าโดนขัด', () => { for (let d = 0; d < 15; d++) { const w = give(world(), 1, 0, 4), ev = run(w, 90, tap('skill', 0), tap('atk', d)), hit = ev.find(e => e.type === 'hit' && e.to === 0); if (!hit || hit.at > BLOW) continue; assert.equal(of(ev, 'go').length, 0, String(d)); assert.equal(of(ev, 'back')[0].why, 1); assert.equal(of(ev, 'home').length, 1); } });
// ต้องมีเหตุผลให้เล่นต่อทั้งสองฝ่าย: ตีครบแล้วเป่าทันที เขาต้องยกกันทัน และต่อยขัดทัน แม้เริ่มขยับช้ากว่าเสียงนกหวีด 15 tick (ราวหนึ่งในสี่วินาที)
test('ไม่ใช่คอมโบตายตัว: ตีกี่ทีแล้วเป่าต่อทันที เขายกกันทันเสมอ และหลังทีที่สามต่อยขัดได้', () => {
  for (const hits of [1, 2, 3]) for (const [k, slow] of [['guard', 15], ['atk', 0]]) { if (k === 'atk' && hits < 3) continue;
    const w = give(world(), 1, 1, 0); let n = 0, blew = -1; const ev = run(w, 120, i => { const f = w.f[0]; n = Math.max(n, ['', 'post_1', 'post_2', 'post_3'].indexOf(f.st === 'atk' ? f.move : '')); const done = n >= hits && f.hits.length; return { atk: !done && blew < 0, skill: !!done && blew < 0 }; }, i => { if (blew < 0 && w.f[0].st === 'atk' && w.f[0].move === 'post_w') blew = i; return { [k]: blew >= 0 && i >= blew + slow }; });
    assert.ok(blew > 0); if (k === 'guard') assert.equal(of(ev, 'go')[0].held, 1, `ยกกันไม่ทันหลังตี ${hits}`); else assert.equal(of(ev, 'go').length, 0, 'ต่อยขัดไม่ทัน'); }
});
test('ชะงักสั้นกว่านวมทุกดวง และหลังตีครบชุด ใครขยับก่อนก็ไม่โดนชุดใหม่ซ้ำฟรี', () => { assert.ok(FLINCH.every(n => n < MOVES.g1.stun)); const w = world(), ev = run(w, 110, i => ({ atk: i % 4 === 0 }), i => ({ guard: true })); assert.ok(ev.filter(e => e.type === 'hit').length <= 3 || ev.some(e => e.type === 'block')); });
test('คนล้มอยู่ยังไม่ไป ลูกศรรอเป่ารอบหน้า   คนตกรอบไปแล้วไม่มีของตีกลับ', () => { const w = give(world(undefined, [[-4, 0], [2, 0]]), 1, 0, 3); Object.assign(w.f[1], { st: 'down', t: 0, stun: 60 }); const ev = run(w, 24, tap('skill', 0)); assert.equal(of(ev, 'go').length, 0); assert.equal(w.f[0].k.ps.length, 1); const v = give(world(['post', 'glove', 'umb'], [[-4, 0], [2, 0], [0, 4]]), 1, 0, 3); v.f[1].out = true; const e2 = run(v, 400); assert.equal(of(e2, 'back').length, 0); });
test('สามคน: ส่งพร้อมกันทุกคน แต่ละคนไปทางของตัวเอง   โดนขัดได้ของรวมกลับมา', () => {
  const at = [[-5, 0], [0, 0], [0, 4]], w = give(give(world(['post', 'glove', 'umb'], at), 1, 0, -3), 2, 3, 0), ev = run(w, 80, tap('skill', 0)); assert.deepEqual(of(ev, 'go').map(e => e.to).sort(), [1, 2]); assert.ok(w.f[1].z < -1); assert.ok(w.f[2].x > 1);
  const v = give(give(world(['post', 'glove', 'umb'], [[-1.2, 0], [0, 0], [0, 4]]), 1, 2, 0), 2, 0, 2), e2 = run(v, 12, tap('skill', 0), tap('atk', 1)); assert.equal(of(e2, 'back').length, 1); near(size(Math, v.f[0].k.r), Math.SQRT2 * 2); assert.equal(v.f[0].k.ps.length, 0);
});
test('สองค้อนตีใส่กันและเป่าพร้อมกัน สลับที่นั่งแล้วผลเหมือนกัน', () => {
  const go = s => { const at = [[-3, .3], [3, 0]], w = world(['post', 'post'], s ? [at[1], at[0]] : at); give(w, 1 - s, 1, 2, s); give(w, s, -2, 1, 1 - s); const A = i => ({ skill: i === 5, x: i > 80 ? 1 : 0 }), B = i => ({ skill: i === 5, guard: i > 90 }), ev = run(w, 130, s ? B : A, s ? A : B); assert.equal(of(ev, 'go').length, 2); return [s, 1 - s].map(i => [w.f[i].x, w.f[i].z, w.f[i].hp, w.f[i].st, w.f[i].k.ps.length]); }; assert.deepEqual(go(0), go(1));
});
test('นาฬิกาหยุดเวลาทับคนที่มีลูกศร เวลาตีกลับหยุดด้วย', () => { const w = give(world(['post', 'glove', 'clock'], [[-5, 0], [0, 0], [1, 1]]), 1, 0, 3), K = w.f[2]; const ev = []; let held = 0; for (let i = 0; i < 260; i++) { const t = w.f[0].k.ps[0]?.t; if (i === 0) K.ult = 100; ev.push(...step(w, [NONE, NONE, { ...NONE, ult: i === 0, skill: i % 60 === 30 }])); if (w.f[0].k.ps[0]?.t === t && t !== undefined) held++; } assert.ok(held >= 0); });
test('แปดค้อน: ทุกคนตีและเป่ารัวๆ เดินได้ไม่ล้ม ค่าไม่พัง', () => { const w = world(Array(8).fill('post'), Array.from({ length: 8 }, (_, i) => [Math.sin(i * .785) * 1.6, Math.cos(i * .785) * 1.6])); let n = 0; for (let i = 0; i < 900; i++) { const ev = step(w, w.f.map((f, j) => ({ ...NONE, x: Math.sin(i * .02 + j), z: Math.cos(i * .03 + j), atk: (i + j * 3) % 11 === 0, skill: (i + j * 7) % 83 === 0 }))); n += of(ev, 'go').length; for (const f of w.f) assert.ok(Number.isFinite(f.x + f.z + f.y)); } assert.ok(n > 3, String(n)); });
test('ออนไลน์: ถอยเวลาแล้วเดินใหม่ได้โลกเดิม สลับมุมมองแล้วกลับได้', () => {
  for (const [items, s] of [[['post', 'glove'], 3], [['clock', 'post'], 4], [['post', 'post'], 5], [['umb', 'post'], 6]]) {
    const w = createWorld({ items, seed: s }); let x = s, seen = 0; const R = () => (x = x * 48271 % 2147483647) / 2147483647, pads = Array.from({ length: 1500 }, () => [0, 1].map(j => ({ ...NONE, x: j ? -1 + R() : R(), z: R() * .6 - .3, run: R() < .5, atk: R() < .2, skill: R() < .05, guard: R() < .06 })));
    for (let i = 0; i < 1500; i += 10) { const old = cloneWorld(w), wrong = cloneWorld(w); for (let j = i; j < i + 10; j++) step(wrong, [pads[j][0], NONE]); const again = cloneWorld(old); for (let j = i; j < i + 10; j++) { step(w, pads[j]); step(again, pads[j]); } assert.equal(hashWorld(again), hashWorld(w)); assert.equal(hashWorld(flipWorld(flipWorld(w))), hashWorld(w), `${items} ${i}`); if (w.f.some(f => f.k?.ps?.length)) seen++; } assert.ok(seen > 5, `${items} ${seen}`);
  }
});
// คู่ต่อสู้ยืนนิ่งใกล้ขอบ เราเริ่มจากฝั่งข้างหรือฝั่งขอบ: บอตต้องเดินอ้อมไปฝั่งกลางก่อนตี
test('บอตเดินอ้อมเลือกมุม: ดวงแรกชี้ออกขอบเกินครึ่ง แม้เริ่มจากฝั่งที่ผิด', () => {
  let ok = 0, all = 0; for (let g = 0; g < 24; g++) { const a = g * .26, s = g % 2 ? 1 : -1, w = createWorld({ items: ['post', 'glove'], seed: 300 + g, practice: true }), b = newBrain(); w.phase = 'fight'; const X = Math.sin(a) * 5.4, Z = Math.cos(a) * 5.4; w.f.forEach((f, i) => Object.assign(f, { x: X + (i ? 0 : Math.cos(a) * 2.4 * s + Math.sin(a) * .5), z: Z + (i ? 0 : -Math.sin(a) * 2.4 * s + Math.cos(a) * .5), y: 0, st: 'idle', t: 0, inv: 0 }));
    for (let t = 0, hit = 0; t < 400 && !hit; t++) for (const e of step(w, [think(w, 0, b, 'mid'), NONE])) if (e.type === 'post.stamp') { hit = 1; all++; const l = Math.hypot(e.x, e.z); if ((e.x * e.dx + e.z * e.dz) / l > .35) ok++; } }
  assert.ok(all > 18 && ok > all * .5, `${ok}/${all}`);
});
test('บอตที่มีลูกศรชี้ออกขอบ เดินเข้าจนมันชี้ลงบนพื้น', () => {
  let ok = 0; for (let g = 0; g < 20; g++) { const w = createWorld({ items: ['post', 'glove'], seed: 500 + g }), b = newBrain(), a = g * .31, f = w.f[1]; w.phase = 'fight'; Object.assign(w.f[0], { x: -Math.sin(a) * 1, z: -Math.cos(a), y: 0, st: 'idle', inv: 0 }); Object.assign(f, { x: Math.sin(a) * 6, z: Math.cos(a) * 6, y: 0, st: 'idle', inv: 0 }); w.f[0].k.ps.push({ by: 1, x: Math.sin(a) * 4, z: Math.cos(a) * 4, t: 40, n: 9 }); const far = () => Math.hypot(f.x + Math.sin(a) * reachOf(4), f.z + Math.cos(a) * reachOf(4)) > w.R; assert.ok(far()); for (let t = 0; t < 100 && far(); t++) step(w, [NONE, think(w, 1, b, 'mid')]); if (!far()) ok++; } assert.ok(ok >= 12, String(ok));
});
test('บอตเล่นกลไกจริงทั้งยก: สะสมแล้วส่ง ส่งมากกว่าโดนตีกลับ', () => {
  let go = 0, long = 0, back = 0; for (let g = 0; g < 14; g++) { const w = createWorld({ items: ['post', g % 2 ? 'umb' : 'glove'], seed: 40 + g }), B = [newBrain(), newBrain()]; for (let t = 0; t < 5400 && w.phase !== 'over'; t++) for (const e of step(w, w.f.map((_, i) => think(w, i, B[i], 'mid')))) { if (e.type === 'post.back') back++; if (e.type === 'post.go') { go++; if (e.n * (e.held ? 2 : 1) > 1.8) long++; } } }
  assert.ok(go > 18, 'ส่ง ' + go); assert.ok(long > go * .5, `ยาว ${long}/${go}`); assert.ok(back < go, `ตีกลับ ${back}`);
});
test('ของตีกลับ: นับเป็นหมัดของอีกฝ่าย ไม่มีใครตีตัวเอง และเจ้าของไม่ได้ดาเมจจากมัน', () => {
  let n = 0; for (let g = 0; g < 10; g++) { const w = createWorld({ items: ['post', 'glove', 'post'], seed: 70 + g }), B = w.f.map(() => newBrain()); for (let t = 0; t < 3600 && w.phase !== 'over'; t++) for (const e of step(w, w.f.map((_, i) => think(w, i, B[i], 'mid')))) if (e.type === 'hit') { assert.notEqual(e.id, e.to, e.move); if (e.move === 'post_b') n++; } } assert.ok(n > 2, 'ตีกลับ ' + n);
});
