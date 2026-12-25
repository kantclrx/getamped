// แบบจำลองคน ไม่ใช่คนจริง: เห็นท่าง้างแล้วใช้เวลาตอบสนองเฉลี่ย 290 ms (แกว่ง ±45) บวกเน็ตหน่วง 100 ms แล้วกดกัน+สกิล
import test from 'node:test'; import assert from 'node:assert/strict';
import { createWorld, step, NONE } from '../js/sim.js'; import { think, newBrain } from '../js/bot.js'; import { busy } from '../js/sim.js'; import { brim } from '../js/mana.js';
const seed0 = { s: 11 }, R = () => (seed0.s = seed0.s * 48271 % 2147483647) / 2147483647, gauss = () => Math.sqrt(-2 * Math.log(R())) * Math.cos(6.283 * R());
export function drill(foe, lag, react = 290, sd = 45, N = 200) {
  const w = createWorld({ items: ['glove', foe], practice: true, seed: 5 }), b = newBrain(); let ok = 0, n = 0, due = -1, seen = -1, open = false;
  for (let i = 0; i < 1e6 && n < N; i++) {
    const o = w.f[1]; if (o.st === 'atk' && ['gs', 'us'].includes(o.move) && o.seq !== seen) { seen = o.seq; open = true; due = w.tick + Math.round((react + gauss() * sd + lag) * .06); }
    for (const f of w.f) if (!busy(f)) brim(f); // เหมือนบทฝึกสวนในเกม
    const p = w.tick === due; for (const e of step(w, [{ ...NONE, guard: p, skill: p }, think(w, 1, b, 'heavy')])) { if (!open) continue; if (e.type === 'parry' && e.to === 0) { ok++; n++; open = false; } else if (e.type === 'hit' && e.to === 0) { n++; open = false; } }
  }
  return ok / n;
}
test('เน็ตหน่วง 100 ms ยังสวนท่าหนักได้อย่างน้อย 6 ใน 10 (แบบจำลอง)', () => { for (const f of ['glove', 'umb']) assert.ok(drill(f, 100) >= .6, f + ' ' + drill(f, 100)); });
