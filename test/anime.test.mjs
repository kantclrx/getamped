// หน้าตาแบบใหม่ (?look=new): ปั้นได้ครบทุกชิ้น ไม่หนักกว่าร่างเดิม และมีสีหน้าครบทุกสถานะ
import test from 'node:test'; import assert from 'node:assert/strict';
globalThis.location = { search: '?look=new' };
const { heroGeometry, dummyGeometry, light, BONES, LOOKS, THIEF, AIDE } = await import('../js/rig.js'), { MOODS, moodOf } = await import('../js/anime.js'), { LOOK } = await import('../js/style.js'), { ITEMS } = await import('../js/sim.js'), { SKINS } = await import('../js/kits/forms.js'), { MOVES } = await import('../js/moves.js');
test('เปิดด้วยลิงก์เท่านั้น', () => assert.equal(LOOK, true));
test('ทุกชิ้นทุกร่างปั้นได้ จุดอยู่ในกระดูกจริง และไม่เกินงบเหลี่ยม', () => {
  for (const id of new Set([...Object.keys(ITEMS), ...Object.keys(SKINS)])) for (const make of [...[...LOOKS.keys(), THIEF, AIDE].map(l => () => heroGeometry(id, l)), () => dummyGeometry(id, '#2f8dff')]) for (const [tol, most] of [[0, 18500], [.003, 10000], [.008, 6500]]) {
    const g = tol ? light(tol, make) : make(), a = g.attributes; if (id === 'umb') assert.ok(g.index.count / 3 < most, `${tol} ${g.index.count / 3}`); assert.equal(a.mat.count, a.position.count);
    for (const k of ['position', 'normal', 'sn', 'mat']) assert.ok(a[k].array.every(Number.isFinite), `${id} ${k}`); assert.ok(a.bone.array.every(b => b >= 0 && b < BONES && b === Math.floor(b)), id);
  }
});
test('ทุกสถานะมีสีหน้า', () => {
  const f = { hp: 100, charge: 0, move: 'g1' }; for (const st of ['idle', 'walk', 'run', 'jump', 'guard', 'lower', 'hurt', 'stun', 'air', 'down', 'rise', 'fall', 'ledge', 'climb', 'spawn', 'win', 'bow', 'recover']) assert.ok(MOODS.includes(moodOf({ ...f, st }, 5, MOVES)), st);
  for (const move of Object.keys(MOVES)) for (const t of [0, 8, 30]) assert.ok(MOODS.includes(moodOf({ ...f, st: 'atk', move }, t, MOVES)), move);
  assert.equal(moodOf({ ...f, st: 'atk', move: 'nope' }, 3, MOVES), 'focus'); assert.equal(moodOf({ ...f, st: 'hurt' }, 3, MOVES), 'pain'); assert.equal(moodOf({ ...f, st: 'idle', hp: 10 }, 3, MOVES), 'tired');
});
