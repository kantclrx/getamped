// หน้าเว็บ: id ซ้ำทำให้ป้ายหนึ่งไปลบอีกป้ายเงียบๆ
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
test('ทุก id ในหน้าเว็บมีที่เดียว', () => {
  const ids = [...readFileSync(new URL('../index.html', import.meta.url), 'utf8').matchAll(/\bid="([\w-]+)"/g)].map(m => m[1]); assert.ok(ids.length > 50); assert.deepEqual(ids.filter((k, i) => ids.indexOf(k) !== i), []);
});
