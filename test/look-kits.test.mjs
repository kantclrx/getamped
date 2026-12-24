// ลุคใหม่ของ ring flip hero hook pan mag seal scale claw: เลิกใช้ raw แล้ว ชิ้นเล็กต่อหมัดไม่เกินหนึ่ง
import test from 'node:test'; import assert from 'node:assert'; import { execFileSync } from 'node:child_process';
const LIST = ['ring', 'flip', 'flip_sky', 'hero', 'hook', 'pan', 'mag', 'seal', 'scale', 'claw', 'glove_frog'];
const run = (look, code) => JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', `globalThis.location = { search: '${look}' }; const url = ${JSON.stringify(new URL('../js/', import.meta.url).href)}, LIST = ${JSON.stringify(LIST)}; ${code}`], { encoding: 'utf8' }));
test('ทุกชิ้นผ่านงบแล้ว และโดนหนึ่งหมัดวาดชิ้นเล็กของตัวเองไม่เกินหนึ่ง', () => {
  const r = run('?look=new&try=claw', `const T = await import(url + '../vendor/three.module.min.js'); const { FX } = await import(url + 'fx.js'), { STYLE } = await import(url + 'cel.js'), { SKINS, setCast } = await import(url + 'kits/forms.js'); const out = {};
    for (const k of LIST) { const cam = new T.PerspectiveCamera(); cam.position.set(0, 2, 6); const fx = new FX(new T.Scene(), cam), v = SKINS[k], item = k.split('_')[0]; setCast([{ item, skin: k }, { item: 'umb', skin: 'umb' }]); v.tint ||= v.colors.map(c => new T.Color(c));
      const e = { type: 'hit', id: 0, to: 1, x: 0, y: 1, z: 0, dx: 1, dz: 0, lv: 2, react: 'gut', move: 'g1' }; fx.from = e; v.note?.(fx, e, new T.Vector3(0, 1, 0)); out[k] = { raw: !!(STYLE[k] || v.cel).raw, note: fx.list.length, life: Math.max(0, ...fx.list.map(o => o.life)) }; }
    console.log(JSON.stringify(out));`);
  for (const k of LIST) { assert.ok(!r[k].raw, k); assert.ok(r[k].note <= 1, k); assert.ok(r[k].life <= .34, k); } assert.equal(r.mag.note, 0); // ขั้วมีป้ายบนหัวอยู่แล้ว ไม่บอกซ้ำ
});
test('กันมึนหัว: ลุคใหม่ไม่มีลายไหนในไฟล์ภาพของของกะพริบเกินสามครั้งต่อวินาที', async () => {
  const { readdirSync, readFileSync } = await import('node:fs'), dir = new URL('../js/kits/', import.meta.url);
  for (const f of readdirSync(dir).filter(f => /view\.js$/.test(f))) for (const m of readFileSync(new URL(f, dir), 'utf8').matchAll(/step\(\.\d+, fract\(uTime \* (\d+)\.\)\)|fract\(uTime \* (\d+)\.\) < \.4/g)) assert.ok(+(m[1] || m[2]) <= 3, f + ' ' + m[0]);
});
