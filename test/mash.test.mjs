// คนรัวชุดตี: บอตกลางขึ้นไปต้องกันแล้วสวนให้ตรงตัว ไม่เหวี่ยงใส่ลม
import test from 'node:test'; import assert from 'node:assert/strict';
import { createWorld, step, nextRound, matchOver, NONE } from '../js/sim.js'; import { think, newBrain } from '../js/bot.js';
function run(foe, level, n) { let ctr = 0, off = 0, win = 0; for (let s = 1; s <= n; s++) { const w = createWorld({ items: ['glove', foe], seed: s * 77 }); let b = newBrain();
  for (let t = 0; t < 12000; t++) { const me = w.f[1], o = w.f[0], had = me.ctr, seq = me.seq, d = Math.hypot(o.x - me.x, o.z - me.z); step(w, [{ ...NONE, atk: true }, think(w, 1, b, level)]);
    if (had > 0 && me.st === 'atk' && me.seq !== seq && d < 2.5) { ctr++; const a = Math.atan2(o.x - me.x, o.z - me.z) - me.face; if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) > 1) off++; }
    if (w.phase === 'over' && w.pt > 30) { if (matchOver(w)) break; nextRound(w, ['glove', foe]); b = newBrain(); } } if (w.wins[0] > w.wins[1]) win++; } return { ctr, off, win }; }
test('บอตกลาง: กันหมัดรัวได้แล้วหันไปสวนตรงตัว', () => { for (const foe of ['comet', 'hook', 'pool']) { const r = run(foe, 'mid', 6); assert.ok(r.ctr > 20, `${foe} สวนแค่ ${r.ctr}`); assert.ok(r.off / r.ctr < .05, `${foe} สวนผิดทาง ${r.off}/${r.ctr}`); } });
test('รัวหมัดเดียวทั้งตาไม่ชนะบอตกลางเกินครึ่ง', () => { for (const foe of ['comet', 'hook', 'pool']) { const r = run(foe, 'mid', 16); assert.ok(r.win <= 8, `${foe} แพ้คนรัว ${r.win}/16`); } });
