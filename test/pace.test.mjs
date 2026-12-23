// ยกหนึ่งยาวแค่ไหน: เลขอยู่ใน js/pace.js   ห้องที่มีกฎพิเศษต้องไม่ขยับตาม
import test from 'node:test'; import assert from 'node:assert/strict';
import { createWorld, step, nextRound, matchOver, MOVES, NONE, HZ, ITEMS } from '../js/sim.js'; import { think, newBrain } from '../js/bot.js'; import { bite, fly, BITE, ROOM } from '../js/pace.js'; import { closing, MAPS } from '../js/maps.js'; import { END } from '../js/kits/pan.js';
const world = (n, law, map) => { const w = createWorld({ items: ['glove', 'umb', 'amp', 'cam'].slice(0, n), law, map, seed: 3 }); w.phase = 'fight'; w.f.forEach((f, i) => Object.assign(f, { x: i ? 1.2 + (i - 1) * 3 : 0, z: i > 1 ? 4 : 0, y: 0, st: 'idle', t: 0, inv: 0, face: i ? -Math.PI / 2 : Math.PI / 2 })); return w; };
const jab = w => { for (let i = 0; i < 20; i++) step(w, w.f.map((_, j) => ({ ...NONE, atk: !j && !i }))); return 100 - w.f[1].hp; };
test('หมัดเดียวกันกินหลอดตามตาราง ห้องกฎพิเศษกินเต็มเหมือนเดิม', () => {
  const dmg = MOVES.g1.dmg; for (const n of [2, 3, 4]) assert.equal(jab(world(n)), dmg * BITE[n]); assert.equal(jab(world(2, ['ice', 'wind'])), dmg);
  assert.equal(bite({ f: { length: 7 } }), BITE.at(-1)); for (const b of BITE) assert.equal(b * 16 % 1, 0, 'เศษต้องลงตัว พลังจึงถึงศูนย์พอดี');
});
test('แรงของหมัดไม่เปลี่ยน: หยุด มึน สูง เท่าเดิมทั้งสองแบบ', () => { const go = law => { const w = world(2, law), out = []; for (let i = 0; i < 90; i++) for (const e of step(w, [{ ...NONE, skill: !i }, NONE])) if (e.type === 'hit') out.push([e.move, e.dmg, e.stop, e.up, e.lv, w.f[1].st]); return out; }; assert.deepEqual(go(), go(['rain'])); assert.ok(go().length); });
test('ปลิว: หลอดเต็มกับหลอดหมดเท่าเดิม ตรงกลางน้อยลง', () => { const w = {}, r = { law: ['ice'] }; assert.equal(fly(w, 0), fly(r, 0)); assert.equal(fly(w, 1), fly(r, 1)); assert.ok(fly(w, .5) < fly(r, .5)); });
test('สนามแคบตามเวลาที่ฉากตั้งไว้ ห้องกฎพิเศษยังแคบที่ 45 วินาที', () => {
  for (const map of Object.keys(MAPS)) assert.deepEqual(closing(world(2, null, map)), MAPS[map].close); assert.deepEqual(closing(world(2, ['ice'])), ROOM.close);
  for (const [law, at] of [[null, 60], [['ice'], 45]]) { const w = world(2, law); w.time = at * HZ - 1; assert.ok(step(w, [NONE, NONE]).some(e => e.type === 'shrink')); const R = w.R; for (let i = 0; i < 60; i++) step(w, [NONE, NONE]); assert.ok(w.R < R); }
});
test('ของตัวเองย้อนใส่ไม่ทำให้น็อก และไม่เติมพลังให้', () => { for (const [hp, left] of [[.5, .5], [1, 1], [1.5, 1], [40, 39]]) { const w = createWorld({ items: ['pan', 'glove'], seed: 3 }); w.phase = 'fight'; w.f.forEach((f, i) => Object.assign(f, { st: 'idle', y: 0, x: i * 6 })); w.f[0].hp = hp; w.f[0].k.t = END; step(w, [NONE, NONE]); assert.equal(w.f[0].hp, left); } });
test('ยกหนึ่งของบอตยาวราว 50-95 วินาที ไม่ค่อยมียกสั้นกว่า 25 หรือยาวกว่า 100', () => {
  const T = [], K = Object.keys(ITEMS); for (let g = 0; g < 24; g++) { const items = [K[g % K.length], K[(g * 5 + 3) % K.length]], w = createWorld({ items, seed: g * 991 + 7 }), b = [newBrain(), newBrain()]; for (let t = 0; t < 40000; t++) { step(w, [think(w, 0, b[0], 'mid'), think(w, 1, b[1], 'mid')]); if (w.phase === 'over' && w.pt > 30) { T.push(w.time / HZ); if (matchOver(w)) break; nextRound(w, items); } } }
  T.sort((a, b) => a - b); const mid = T[T.length >> 1], share = f => T.filter(f).length / T.length; assert.ok(mid > 50 && mid < 95, 'กลาง ' + mid); assert.ok(share(t => t < 25) < .1 && share(t => t > 100) < .12, JSON.stringify(T.map(Math.round)));
});
