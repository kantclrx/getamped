// สถานะที่ส่งมาซ่อมตอนสองเครื่องไม่ตรงกัน ต้องอ่านได้กับของทุกชิ้น ทุกจังหวะของยก (เคยพังกับดาบวิญญาณตั้งแต่ต้นยก)
import test from 'node:test'; import assert from 'node:assert/strict';
import { createWorld, step, ITEMS } from '../js/sim.js'; import { think, newBrain } from '../js/bot.js'; import { stateText, readState, hashWorld } from '../js/net.js';
const K = Object.keys(ITEMS);
for (const a of K) test(`ซ่อมได้ทุกจังหวะ: ${a}`, () => {
  for (const [n, b] of [a, 'glove', K[(K.indexOf(a) + 5) % K.length]].entries()) {
    const w = createWorld({ items: [a, b], seed: 40 + n }), x = newBrain(), y = newBrain();
    for (let t = 0; t < 1500 && w.phase !== 'over'; t++) {
      if (t % 7 === 0) { const r = readState(stateText(w)); assert.ok(r, `${a}-${b} tick ${t}: อ่านไม่ผ่าน`); assert.equal(hashWorld(r), hashWorld(w), `${a}-${b} tick ${t}`); }
      step(w, [think(w, 0, x, 'mid'), think(w, 1, y, 'hard')]);
    }
  }
});
