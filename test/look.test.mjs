// ลุคใหม่อยู่หลัง ?look=new   ไม่เปิด = โปรแกรมวาดต้องไม่มีรูปใหม่ปนมา   เปิด = งบความแรงต้องคุมจริง
import test from 'node:test'; import assert from 'node:assert'; import { execFileSync } from 'node:child_process'; import { FS, FX } from '../js/fx.js'; import { SHAPES } from '../js/cel.js';
const has = (src, n) => src.includes(SHAPES[n]);
test('ไม่เปิดลุคใหม่ ไม่มีรูปใหม่ในโปรแกรมวาด และไม่มีงบ', () => { for (const n in SHAPES) assert.ok(!has(FS, n), n); assert.equal(FX.prototype.puffs, undefined); });
const run = code => JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', `globalThis.location = { search: '?look=new' }; const url = ${JSON.stringify(new URL('../js/', import.meta.url).href)}; ${code}`], { encoding: 'utf8' }));
test('เปิดแล้วทุกรูปอยู่ในโปรแกรมวาด และไม่ซ้อนลึก', () => {
  const r = run(`const { FS } = await import(url + 'fx.js'); const { SHAPES } = await import(url + 'cel.js'); let d = 0, top = 0; for (const c of FS) { if (c === '{') top = Math.max(top, ++d); else if (c === '}') d--; } console.log(JSON.stringify({ miss: Object.keys(SHAPES).filter(n => !FS.includes(SHAPES[n])), top, d }));`);
  assert.deepEqual(r.miss, []); assert.equal(r.d, 0); assert.ok(r.top < 60);
});
test('งบ: เบาหนึ่งชิ้น กลางรูปหลักหนึ่งรูป หนักใหญ่กว่ากลาง เส้นความเร็วเก็บไว้ให้หนัก ของชิ้นอื่นเหมือนเดิม', () => {
  const r = run(`const T = await import(url + '../vendor/three.module.min.js'); const { FX } = await import(url + 'fx.js'); const { setCast } = await import(url + 'kits/forms.js'); const out = {};
    for (const skin of ['glove', 'soul', 'umb', 'glove_frog']) for (const lv of [1, 2, 3]) { const cam = new T.PerspectiveCamera(); cam.position.set(0, 2, 6); const fx = new FX(new T.Scene(), cam); setCast([{ item: skin.split('_')[0], skin }, { item: 'umb', skin: 'umb' }]); const e = { type: 'hit', id: 0, to: 1, x: 0, y: 1, z: 0, dx: 1, dz: 0, lv, react: 'gut', move: 'g1' };
      fx.from = e; fx.hit(e); fx.lines.v = 1; const main = fx.list.filter(o => o.k === 'cel_burst' || o.k === 'cel_cut'); out[skin + lv] = { n: fx.list.length, main: main.length, w: main[0]?.w || 0, behind: main.every(o => o.p.z < 0), lines: fx.lines.v, cel: fx.list.filter(o => o.k.startsWith('cel_')).length }; }
    console.log(JSON.stringify(out));`);
  for (const s of ['glove', 'soul']) { assert.equal(r[s + 1].n, 1); assert.equal(r[s + 2].main, 1); assert.equal(r[s + 3].main, 1); assert.ok(r[s + 2].behind && r[s + 3].behind); assert.ok(r[s + 3].w > r[s + 2].w * 1.4); assert.ok(r[s + 3].n > r[s + 2].n); assert.equal(r[s + 1].lines, 0); assert.equal(r[s + 2].lines, 0); assert.equal(r[s + 3].lines, 1); }
  for (const s of ['umb', 'glove_frog']) for (const lv of [1, 2, 3]) { assert.equal(r[s + lv].cel, 0); assert.equal(r[s + lv].lines, 1); }
});
test('ร่างที่พกสไตล์มาเองใช้งบเดียวกัน: รูปหลักไม่เกินหนึ่งและอยู่หลังคนโดน เศษไม่เกินร่างเดิม เส้นความเร็วเก็บไว้ให้หนัก', () => {
  const r = run(`const T = await import(url + '../vendor/three.module.min.js'); const { FX } = await import(url + 'fx.js'); const { setCast, FORMS } = await import(url + 'kits/forms.js'); const { MOVES } = await import(url + 'moves.js'); const out = {}, SMALL = ['cel_tick', 'cel_shade', 'cel_bit', 'cel_puff', 'streak', 'ring'];
    for (const v of Object.values(FORMS).filter(v => v.cel)) for (const move of Object.keys(MOVES).filter(m => MOVES[m].kit === v.of)) for (const lv of [1, 2, 3]) { const cam = new T.PerspectiveCamera(); cam.position.set(0, 2, 6); const fx = new FX(new T.Scene(), cam); setCast([{ item: v.of, skin: v.id }, { item: 'umb', skin: 'umb' }]); const e = { type: 'hit', id: 0, to: 1, x: 0, y: 1, z: 0, dx: 1, dz: 0, lv, react: 'gut', move };
      fx.from = e; fx.hit(e); fx.lines.v = 1; const main = fx.list.filter(o => !SMALL.includes(o.k)); out[v.id + ' ' + move + ' ' + lv] = [fx.list.length, main.length, main.every(o => o.p.z < 0), fx.lines.v, lv]; }
    console.log(JSON.stringify(out));`);
  assert.ok(Object.keys(r).length > 40); for (const [k, [n, main, behind, lines, lv]] of Object.entries(r)) { assert.ok(main <= (lv > 1 ? 1 : 0), k); assert.ok(behind, k); assert.ok(n <= [0, 1, 8, 17][lv], k + ' ' + n); assert.equal(lines, lv > 2 ? 1 : 0, k); }
});
