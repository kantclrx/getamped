// ลุคใหม่อยู่หลัง ?look=new   ไม่เปิด = โปรแกรมวาดต้องไม่มีรูปใหม่ปนมา   เปิด = งบความแรงต้องคุมจริง
import test from 'node:test'; import assert from 'node:assert'; import { execFileSync } from 'node:child_process'; import { FS, FX } from '../js/fx.js'; import { SHAPES, STYLE } from '../js/cel.js'; import { SKINS } from '../js/kits/forms.js';
const has = (src, n) => src.includes(SHAPES[n]);
test('ไม่เปิดลุคใหม่ ไม่มีรูปใหม่ในโปรแกรมวาด และไม่มีงบ', () => { for (const n in SHAPES) assert.ok(!has(FS, n), n); assert.equal(FX.prototype.puffs, undefined); });
const run = code => JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', `globalThis.location = { search: '?look=new' }; const url = ${JSON.stringify(new URL('../js/', import.meta.url).href)}; ${code}`], { encoding: 'utf8' }));
test('เปิดแล้วทุกรูปอยู่ในโปรแกรมวาด และไม่ซ้อนลึก', () => {
  const r = run(`const { FS } = await import(url + 'fx.js'); const { SHAPES } = await import(url + 'cel.js'); let d = 0, top = 0; for (const c of FS) { if (c === '{') top = Math.max(top, ++d); else if (c === '}') d--; } console.log(JSON.stringify({ miss: Object.keys(SHAPES).filter(n => !FS.includes(SHAPES[n])), top, d }));`);
  assert.deepEqual(r.miss, []); assert.equal(r.d, 0); assert.ok(r.top < 60);
});
test('งบ: เบาหนึ่งชิ้น กลางรูปหลักหนึ่งรูป หนักใหญ่กว่ากลาง เส้นความเร็วเก็บไว้ให้หนัก คนที่ไม่มีบรรทัดใน STYLE เหมือนเดิม', () => {
  const r = run(`const T = await import(url + '../vendor/three.module.min.js'); const { FX } = await import(url + 'fx.js'); const { setCast } = await import(url + 'kits/forms.js'); const out = {};
    const { STYLE } = await import(url + 'cel.js'); for (const skin of [...Object.keys(STYLE), 'nobody']) for (const lv of [1, 2, 3]) { const cam = new T.PerspectiveCamera(); cam.position.set(0, 2, 6); const fx = new FX(new T.Scene(), cam); setCast([{ item: skin === 'nobody' ? 'glove' : skin.split('_')[0], skin }, { item: 'umb', skin: 'umb' }]); const e = { type: 'hit', id: 0, to: 1, x: 0, y: 1, z: 0, dx: 1, dz: 0, lv, react: 'gut', move: 'g1' };
      fx.from = e; fx.hit(e); fx.lines.v = 1; const main = fx.list.filter(o => o.k === STYLE[skin]?.main); out[skin + lv] = { n: fx.list.length, main: main.length, w: main[0]?.w || 0, behind: main.every(o => o.p.z < 0), lines: fx.lines.v, cel: fx.list.filter(o => o.k.startsWith('cel_')).length }; }
    console.log(JSON.stringify(out));`);
  for (const s of Object.keys(STYLE)) { assert.equal(r[s + 1].n, 1, s); assert.equal(r[s + 2].main, 1, s); assert.equal(r[s + 3].main, 1, s); assert.ok(r[s + 2].behind && r[s + 3].behind, s); assert.ok(r[s + 3].w > r[s + 2].w * 1.4, s); assert.ok(r[s + 3].n > r[s + 2].n, s); assert.ok(r[s + 2].n <= 9, s); assert.equal(r[s + 1].lines, 0); assert.equal(r[s + 2].lines, 0); assert.ok(r[s + 3].lines > 0 && r[s + 3].lines < 1); }
  for (const lv of [1, 2, 3]) { assert.equal(r['nobody' + lv].cel, 0); assert.equal(r['nobody' + lv].lines, 1); }
});
test('ทุกชิ้นและทุกร่างมีรูปหลักของตัวเอง ไม่ซ้ำกัน', () => {
  const l = Object.entries(SKINS).map(([k, v]) => [k, STYLE[k] || v.cel]).concat(['glove', 'umb', 'amp', 'cam'].map(k => [k, STYLE[k]])); for (const [k, y] of l) { assert.ok(y, k); assert.ok(SHAPES[y.main], k); for (const c of 'abg') assert.match(y[c], /^#[0-9a-f]{6}$/, k); }
  assert.equal(new Set(l.map(([, y]) => y.main)).size, l.length); assert.equal(new Set(l.map(([, y]) => y.b)).size, l.length); assert.equal(new Set(Object.values(SHAPES)).size, Object.keys(SHAPES).length);
});
