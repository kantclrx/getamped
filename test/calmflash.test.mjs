// เตือนในฉากต้องไม่กะพริบเกิน 3 ครั้งต่อวินาที (WCAG 2.3.1) เพื่อนเล่นแล้วมึนหัว
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, readdirSync } from 'node:fs';
test('พื้นฉากไม่มีไฟกะพริบถี่', () => {
  for (const f of ['../js/ground.view.js', ...readdirSync(new URL('../js/maps/', import.meta.url)).map(x => '../js/maps/' + x)]) {
    const s = readFileSync(new URL(f, import.meta.url), 'utf8');
    for (const m of s.matchAll(/fract\(uTime \* (\(?)([\d.]+)/g)) { assert.ok(!m[1], `${f}: ความถี่ไม่คงที่ ${m[0]}`); assert.ok(+m[2] <= 3, `${f}: กะพริบ ${m[2]} ครั้งต่อวินาที`); }
  }
});
