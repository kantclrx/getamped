// ยืนนิ่งกดปุ่มยิงปุ่มเดียว: บอตต้องไม่กันแล้วสวนลมจากไกลๆ จนโดนลูกถัดไป
import test from 'node:test'; import assert from 'node:assert/strict';
import { createWorld, step, nextRound, matchOver, NONE } from '../js/sim.js'; import { think, newBrain } from '../js/bot.js';
const REACH = { mag_g2: 4.8, mag_k2: 2.4, flip_g2: 3.9, flip_k2: 3.1 }; // วัดจากของจริง: ไกลกว่านี้ตีไม่ถึงคนยืนนิ่ง
function run(item, foe, level, n, hold, near = 0) { // near = ใกล้กว่านี้กดตีแทนยิง
   let block = 0, air = 0, win = 0; for (let s = 1; s <= n; s++) { const w = createWorld({ items: [item, foe], seed: s * 77 }); let b = newBrain();
  for (let t = 0; t < 40000; t++) { const f = w.f[0], o = w.f[1], r = Math.hypot(f.x, f.z) || 1, q = { ...NONE, skillHeld: !!hold, atk: t % 4 === 0 && Math.hypot(o.x - f.x, o.z - f.z) < near, skill: t % 4 === 0 && Math.hypot(o.x - f.x, o.z - f.z) >= near && !(hold && f.st === 'atk'), jump: f.st === 'ledge' && t % 9 === 0 }; if (r > w.R - 1.1) { q.x = -f.x / r; q.z = -f.z / r; }
    const seq = o.seq, d = Math.hypot(o.x - f.x, o.z - f.z), ctr = o.ctr; for (const e of step(w, [q, think(w, 1, b, level)])) if (e.type === 'block' && e.to === 1) block++;
    if (ctr > 0 && o.st === 'atk' && o.seq !== seq && d > (REACH[o.move] ?? 99)) air++;
    if (w.phase === 'over' && w.pt > 30) { if (matchOver(w)) break; nextRound(w, [item, foe]); b = newBrain(); } } if (w.wins[0] > w.wins[1]) win++; } return { block, air, win }; }
test('กันลูกที่ยิงมาจากไกลแล้ว ไม่สวนตอนที่สวนไม่ถึง', () => { for (const foe of ['mag', 'flip']) for (const lv of ['mid', 'hard']) { const r = run('amp', foe, lv, 6); assert.ok(r.block > 20, `${foe} ${lv} กันแค่ ${r.block}`); assert.ok(r.air <= r.block * .05, `${foe} ${lv} สวนลม ${r.air} จากกัน ${r.block} ครั้ง`); } });
test('ยืนนิ่งแตะปุ่มยิงปุ่มเดียว ชนะบอตปกติกับเก่งไม่ได้บ่อย', () => { for (const foe of ['mag', 'flip', 'hook']) for (const lv of ['mid', 'hard']) { const r = run('amp', foe, lv, 12); assert.ok(r.win <= 4, `${foe} ${lv} แพ้คนยืนยิง ${r.win}/12`); } });
test('ยืนนิ่งกดค้างอย่างเดียว ก็ไม่ชนะ: ยันต์แปะหน้า แตะยักษ์', () => { for (const [item, foe] of [['seal', 'ring'], ['seal', 'hero'], ['flip', 'pan']]) for (const lv of ['mid', 'hard']) { const r = run(item, foe, lv, 12, true); assert.ok(r.win <= 4, `${item} ชนะ ${foe} ${lv} ${r.win}/12`); } });
// มีแรงท่าแล้ว ยิงปุ่มเดียวขีดหมด ไม่ควรชนะ แต่คนที่ไกลก็ยิง ใกล้ก็ต่อย ต้องยังชนะบอตง่ายได้
test('บอตง่ายยังแพ้คนที่ยืนยิงแล้วต่อยตอนเขาเข้ามาใกล้', () => { const r = run('glove', 'umb', 'easy', 10, false, 1.6); assert.ok(r.win >= 5, `ชนะบอตง่ายได้แค่ ${r.win}/10`); });
test('กดปุ่มสกิลอย่างเดียว ท่าง้างช้าทั้งนั้น บอตต้องชิงตีก่อน', () => { for (const [item, foe, lv, hold] of [['clock', 'mag', 'mid'], ['clock', 'hero', 'mid'], ['hook', 'umb', 'hard', true], ['hook', 'hero', 'hard', true], ['glove', 'bus', 'mid'], ['glove', 'cam', 'mid']]) { const r = run(item, foe, lv, 12, hold); assert.ok(r.win <= 4, `${item} ชนะ ${foe} ${lv} ${r.win}/12`); } });
