// ทั้งตาบนเน็ตจำลอง ทุกคู่ของ (แยกสองไฟล์ให้รันพร้อมกันได้)
import test from 'node:test'; import assert from 'node:assert/strict'; import { ITEMS } from '../js/sim.js'; import { flipEvent } from '../js/net.js'; import { sweep } from './lib/link.mjs';
const K = Object.keys(ITEMS), PAIRS = K.flatMap(a => K.map(b => [a, b]));
for (const delay of [60, 150]) test(`ทุกคู่ของที่ขาเดียว ${delay} ms: สองเครื่องตรงกันทุก tick ไม่ต้องซ่อม เหตุการณ์ไม่หายไม่ซ้ำ`, () => {
  const S = sweep(delay, PAIRS, assert, flipEvent); assert.equal(S.resyncs, 0); assert.equal(S.missing, 0); assert.ok(S.extra < S.truth * .08, S.extra + ''); assert.ok(S.checks > 1000);
});
