// คนเดินเข้ามากดรัว: บอตปกติกับเก่งดูออกแล้วใจเย็นลง   บอตง่าย โจร และวงใหญ่ไม่เปลี่ยน
import test from 'node:test'; import assert from 'node:assert';
import { createWorld, step } from '../js/sim.js'; import { think, newBrain, LEVELS } from '../js/bot.js'; import { NOTICE, minds, notice, rushed } from '../js/walkin.bot.js'; import { beginner } from '../tools/masher.mjs';
const wins = (lv, n, o = {}) => { let a = 0, seen = 0; for (let g = 1; g <= n; g++) { const w = createWorld({ items: ['glove', ['umb', 'hero', 'flip', 'amp'][g % 4]], seed: g * 613, salt: g, mana: true, drops: !o.law, ...o }), p = beginner('most', g), b = newBrain(); let hit = 0; while (w.phase !== 'over' && w.tick < 9000) { step(w, [p(w), think(w, 1, b, lv)]); if (rushed(w, b, LEVELS[lv])) hit = 1; } a += w.winner === 0; seen += hit; } return [a, seen]; };
test('ปกติกับเก่งดูออก ง่ายดูไม่ออก โจรก็ไม่ใช้', () => {
  for (const lv of ['mid', 'hard']) { const [, seen] = wins(lv, 12); assert.ok(seen > 6, lv + ' ดูออก ' + seen); } assert.equal(wins('easy', 6)[1], 0); assert.equal(wins('hard', 6, { law: [] })[1], 0);
  assert.ok(!minds({ f: [1, 2, 3] }, LEVELS.hard) && !minds({ f: [1, 2], law: [] }, LEVELS.hard) && minds({ f: [1, 2] }, LEVELS.hard));
});
test('เขายกการ์ด ถอย หรือยืนรอ = เลิกนับทันที', () => {
  const me = { x: 0, z: 0 }, rush = () => { const b = {}, w = { tick: 0, f: [1, 2] }; for (let i = 0; i <= NOTICE.hits; i++) { w.tick = i * 60; notice(w, me, b, { st: 'atk', move: 'g1', seq: i, x: 1, z: 0 }); } assert.ok(rushed(w, b, LEVELS.mid)); return [w, b]; };
  { const [w, b] = rush(); notice(w, me, b, { st: 'guard', seq: 99, x: 1, z: 0 }); assert.ok(!rushed(w, b, LEVELS.mid)); }
  { const [w, b] = rush(); for (let i = 1; i < 9; i++) notice(w, me, b, { st: 'walk', seq: 99, x: 1 + i * .04, z: 0 }); assert.ok(!rushed(w, b, LEVELS.mid)); }
  { const [w, b] = rush(); for (let i = 0; i < 24; i++) notice(w, me, b, { st: 'idle', seq: 99, x: 1, z: 0 }); assert.ok(!rushed(w, b, LEVELS.mid)); }
  { const [w, b] = rush(); for (let i = 0; i < 9; i++) notice(w, me, b, { st: 'walk', seq: 99, x: 2 - i * .04, z: 0 }); assert.ok(rushed(w, b, LEVELS.mid)); }
});
