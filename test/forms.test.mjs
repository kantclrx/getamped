// ร่างใหม่ต้องเป็นแค่ภาพกับเสียง: ครบทุกท่าทุกเหตุการณ์เท่าร่างเดิม จังหวะท่าเท่ากัน และกติกาไม่รู้จักมันเลย
import test from 'node:test'; import assert from 'node:assert'; import { readFileSync, readdirSync } from 'node:fs';

import { FORMS, SKINS, skinFor, formsOf, setCast, skinOf } from '../js/kits/forms.js'; import { VIEWS } from '../js/kits/views.js'; import { ITEMS } from '../js/sim.js';
const js = new URL('../js/', import.meta.url), read = f => readFileSync(new URL(f, js), 'utf8');
// เลข tick ของแต่ละท่า = หลักฐานว่าคู่ต่อสู้เห็นการง้างพร้อมกัน
const ticks = mv => JSON.stringify(mv, (k, v) => v).match(/\[\d+,\{/g)?.join('') ?? '';
for (const [id, v] of Object.entries(FORMS)) {
  const o = VIEWS[v.of];
  test(id + ': เป็นร่างของของที่มีจริง ชื่อไม่ซ้ำ', () => { assert.ok(ITEMS[v.of] && o); assert.match(id, /^[a-z]+_[a-z]+$/); assert.ok(v.name); assert.ok(!ITEMS[id]); assert.equal(v.id, id); });
  test(id + ': มีทุกช่องทุกเหตุการณ์ที่ร่างเดิมมี', () => { assert.deepEqual(Object.keys(o).filter(k => !(k in v)), []); assert.deepEqual(Object.keys(o.ev || {}).filter(k => !v.ev?.[k]), []); });
  test(id + ': มีท่าครบ และจังหวะของท่าเท่าร่างเดิม', () => { assert.deepEqual(Object.keys(o.poses.moves).filter(k => !v.poses.moves[k]), []); for (const k in o.poses.moves) assert.equal(ticks(v.poses.moves[k]), ticks(o.poses.moves[k]), k); });
}
test('ค่าร่างจากเครื่องหรือจากเพื่อนที่ใช้ไม่ได้ กลับเป็นร่างเดิม', () => { for (const bad of [undefined, null, 5, {}, 'x', '__proto__', 'constructor', 'flip']) assert.equal(skinFor('flip', bad), 'flip'); for (const f of formsOf('flip')) { assert.equal(skinFor('flip', f.id), f.id); assert.equal(skinFor('glove', f.id), 'glove'); } });
test('สี่ที่นั่งถือคนละร่างได้ และคนที่ไม่ได้ถือใช้ร่างของเจ้าของ', () => { setCast([{ item: 'kite', skin: 'kite' }, { item: 'flip', skin: 'flip_sky' }, { item: 'flip', skin: 'flip' }, { item: 'glove', skin: 'glove' }]); assert.deepEqual([0, 1, 2, 3].map(i => skinOf('flip', i)), ['flip_sky', 'flip_sky', 'flip', 'flip_sky']); assert.ok(SKINS.flip_sky); });
test('กติกา บอต และเน็ต ไม่รู้จักร่าง', () => { const files = ['sim.js', 'moves.js', 'bot.js', 'crowd.js', ...readdirSync(new URL('kits/', js)).filter(f => !/view|forms/.test(f)).map(f => 'kits/' + f)]; for (const f of files) assert.doesNotMatch(read(f), /forms\.js|flip_sky/, f); });
test('ตัวละครที่ถูกก๊อปมาแค่ชนิดของ ไม่บอกร่าง ใช้ร่างเดิมได้ไม่พัง', async () => { const { Actor } = await import('../js/rig.js'), g = (kind, skin) => Object.getOwnPropertyDescriptor(Actor.prototype, 'dressed').get.call({ kind, skin }); assert.equal(g('clock', undefined), 'clock'); assert.equal(g('clock', 'flip_sky'), 'clock'); assert.equal(g('flip', 'flip_sky'), 'flip_sky'); assert.equal(g('flip', ''), 'flip'); });
