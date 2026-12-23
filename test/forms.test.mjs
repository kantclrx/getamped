// ร่างใหม่ต้องเป็นแค่ภาพกับเสียง: ครบทุกท่าทุกเหตุการณ์เท่าร่างเดิม จังหวะท่าเท่ากัน และกติกาไม่รู้จักมันเลย
import test from 'node:test'; import assert from 'node:assert'; import { readFileSync, readdirSync } from 'node:fs';

import { FORMS, SKINS, skinFor, formsOf, setCast, skinOf, moveView, eventForm } from '../js/kits/forms.js'; import { VIEWS } from '../js/kits/views.js'; import { ITEMS } from '../js/sim.js'; import { MOVES } from '../js/moves.js'; import { ticksOf } from '../js/pose.js';
const js = new URL('../js/', import.meta.url), read = f => readFileSync(new URL(f, js), 'utf8');
// เลข tick ของแต่ละท่า = หลักฐานว่าคู่ต่อสู้เห็นการง้างพร้อมกัน
const ticks = mv => JSON.stringify(mv, (k, v) => v).match(/\[\d+,\{/g)?.join('') ?? '';
for (const [id, v] of Object.entries(FORMS)) {
  const o = VIEWS[v.of];
  if (!o) { // ของรุ่นแรกไม่มีไฟล์ภาพให้เทียบ: เทียบกับท่าในกติกาและจังหวะเดิมใน pose.js
    test(id + ': เป็นร่างของของที่มีจริง ชื่อไม่ซ้ำ', () => { assert.ok(ITEMS[v.of]); assert.match(id, /^[a-z]+_[a-z]+$/); assert.ok(v.name && !ITEMS[id]); assert.equal(v.id, id); });
    test(id + ': มีครบทุกท่า จังหวะเท่าร่างเดิม และวาดเหตุการณ์กลางของนวมเองครบ', () => {
      const own = new Set(Object.values(ITEMS[v.of].slots)); for (const k of [...own]) for (const q of [MOVES[k].chain, MOVES[MOVES[k].chain]?.chain, MOVES[k].parry?.to, k === 'gb' ? 'gx' : k === 'gs' ? 'gh' : MOVES[k].decoy ? 'gk' : 0]) if (q) own.add(q);
      for (const k of own) { assert.ok(v.poses.moves[k], k); assert.deepEqual(ticksOf(k, id), ticksOf(k), k); } assert.deepEqual(['fake', 'fakeswap', 'fakepop', 'hungout', 'rift', 'swap', 'fizz', 'gates', 'port', 'traded', 'ballswap', 'shot'].filter(k => !v.on[k]), []); assert.ok(v.ball && v.hitFx && v.swing && v.field && v.doll);
    }); continue;
  }
  test(id + ': เป็นร่างของของที่มีจริง ชื่อไม่ซ้ำ', () => { assert.ok(ITEMS[v.of]); assert.match(id, /^[a-z]+_[a-z]+$/); assert.ok(v.name); assert.ok(!ITEMS[id]); assert.equal(v.id, id); });
  test(id + ': มีทุกช่องทุกเหตุการณ์ที่ร่างเดิมมี', () => { assert.deepEqual(Object.keys(o).filter(k => !(k in v)), []); assert.deepEqual(Object.keys(o.ev || {}).filter(k => !v.ev?.[k]), []); });
  test(id + ': มีท่าครบ และจังหวะของท่าเท่าร่างเดิม', () => { assert.deepEqual(Object.keys(o.poses.moves).filter(k => !v.poses.moves[k]), []); for (const k in o.poses.moves) assert.equal(ticks(v.poses.moves[k]), ticks(o.poses.moves[k]), k); });
}
test('ค่าร่างจากเครื่องหรือจากเพื่อนที่ใช้ไม่ได้ กลับเป็นร่างเดิม', () => { for (const bad of [undefined, null, 5, {}, 'x', '__proto__', 'constructor', 'flip']) assert.equal(skinFor('flip', bad), 'flip'); for (const f of formsOf('flip')) { assert.equal(skinFor('flip', f.id), f.id); assert.equal(skinFor('glove', f.id), 'glove'); } });
test('สี่ที่นั่งถือคนละร่างได้ และคนที่ไม่ได้ถือใช้ร่างของเจ้าของ', () => { setCast([{ item: 'kite', skin: 'kite' }, { item: 'flip', skin: 'flip_sky' }, { item: 'flip', skin: 'flip' }, { item: 'glove', skin: 'glove' }]); assert.deepEqual([0, 1, 2, 3].map(i => skinOf('flip', i)), ['flip_sky', 'flip_sky', 'flip', 'flip_sky']); assert.ok(SKINS.flip_sky); });
test('ของรุ่นแรก: คนใส่ร่างเดิมไม่ได้อะไรจากไฟล์ร่างเลย คนใส่ร่างใหม่ได้เฉพาะเรื่องของตัวเอง', () => {
  const w = { f: [0, 1, 2].map(id => ({ id, x: id * 3, z: 0, st: 'atk', move: 'gr' })), gates: { by: 1 } }; setCast([{ item: 'glove', skin: 'glove' }, { item: 'glove', skin: 'glove_frog' }, { item: 'flip', skin: 'flip_sky' }]);
  assert.deepEqual([0, 1, 2, -1, undefined].map(i => moveView(MOVES.g1, i)?.id), [undefined, 'glove_frog', undefined, undefined, undefined]); assert.ok(!eventForm({ type: 'swap', a: 0 }, w) && eventForm({ type: 'swap', a: 1 }, w)); assert.ok(eventForm({ type: 'gates' }, w) && eventForm({ type: 'port', id: 0 }, w)); assert.ok(eventForm({ type: 'rift', x: 3.2, z: 0 }, w) && !eventForm({ type: 'rift', x: 0, z: 0 }, w)); assert.ok(!eventForm({ type: 'out', id: 1 }, w));
});
test('กติกา บอต และเน็ต ไม่รู้จักร่าง', () => { const files = ['sim.js', 'moves.js', 'bot.js', 'crowd.js', ...readdirSync(new URL('kits/', js)).filter(f => !/view|forms/.test(f)).map(f => 'kits/' + f)]; for (const f of files) assert.doesNotMatch(read(f), /forms\.js|flip_sky|glove_frog/, f); });
test('ตัวละครที่ถูกก๊อปมาแค่ชนิดของ ไม่บอกร่าง ใช้ร่างเดิมได้ไม่พัง', async () => { const { Actor } = await import('../js/rig.js'), g = (kind, skin) => Object.getOwnPropertyDescriptor(Actor.prototype, 'dressed').get.call({ kind, skin }); assert.equal(g('clock', undefined), 'clock'); assert.equal(g('clock', 'flip_sky'), 'clock'); assert.equal(g('flip', 'flip_sky'), 'flip_sky'); assert.equal(g('flip', ''), 'flip'); });
test('ร่างจากเพื่อนออนไลน์: ค่าเพี้ยนกลับเป็นร่างเดิม ไม่พัง และไม่อยู่ในลายนิ้วมือของโลก', async () => {
  const { Online } = await import('../js/online.js'), get = fm => Online.prototype.forms.call({ table: { seen: { fm } } }); assert.equal(get({ flip: 'flip_sky' }).flip, 'flip_sky');
  for (const bad of [undefined, null, 5, 'flip_sky', [], { flip: 'constructor' }, { flip: '__proto__' }, { flip: { toString: 1, valueOf: 1 } }, { flip: ['flip_sky'] }, { glove: 'flip_sky' }]) assert.deepEqual(Object.entries(get(bad)).filter(([k, v]) => k !== v), []);
  assert.deepEqual(Object.values(Online.prototype.forms.call({ table: null })), Object.keys(ITEMS)); assert.ok(!/forms|skin/.test(read('net.js')));
});
test('เส้นบอกทางของแตะเล็งคนที่ล็อกไว้ ไม่ใช่คนใกล้สุด', async () => { const { prey } = await import('../js/kits/flip.view.js'), f = (id, x) => ({ id, x, z: 0, out: 0, pr: 2 }), w = { f: [f(0, 0), f(1, 1), f(2, 5)] }; assert.equal(prey(w, w.f[0]).id, 2); w.f[2].out = 1; assert.equal(prey(w, w.f[0]).id, 1); w.f.pop(); w.f[1].out = 0; assert.equal(prey(w, w.f[0]).id, 1); });
