// ลุคใหม่เป็นค่าปกติ   ?look=old = โปรแกรมวาดต้องไม่มีรูปใหม่ปนมา   ลุคใหม่ = งบความแรงต้องคุมจริง
import test from 'node:test'; import assert from 'node:assert'; import { execFileSync } from 'node:child_process'; import { SHAPES, STYLE } from '../js/cel.js'; import { SKINS } from '../js/kits/forms.js';
const run = (code, look = '') => JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', `globalThis.location = { search: '${look}' }; const url = ${JSON.stringify(new URL('../js/', import.meta.url).href)}; ${code}`], { encoding: 'utf8' }));
test('?look=old ไม่มีรูปใหม่ในโปรแกรมวาดและไม่มีงบ   ไม่ใส่อะไรหรือใส่ลิงก์เก่า ?look=new = ลุคใหม่', () => {
  const ask = look => run(`const { FS, FX } = await import(url + 'fx.js'); const { SHAPES } = await import(url + 'cel.js'); console.log(JSON.stringify([Object.keys(SHAPES).filter(n => FS.includes(SHAPES[n])).length, !!FX.prototype.puffs]));`, look);
  assert.deepEqual(ask('?look=old'), [0, false]); for (const q of ['', '?look=new', '?room=abc']) assert.deepEqual(ask(q), [Object.keys(SHAPES).length, true], q);
});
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
  const l = Object.entries(SKINS).map(([k, v]) => [k, STYLE[k] || v.cel]).concat(['glove', 'umb', 'amp', 'cam'].map(k => [k, STYLE[k]])); for (const [k, y] of l) { assert.ok(y, k); assert.ok(y.draw || SHAPES[y.main], k); /* ร่างที่พก draw มาเอง วาดรูปของตัวเอง */ for (const c of 'abg') assert.match(y[c], /^#[0-9a-f]{6}$/, k); }
  assert.equal(new Set(l.map(([, y]) => y.draw || y.main)).size, l.length); assert.equal(new Set(l.map(([, y]) => y.b)).size, l.length); assert.equal(new Set(Object.values(SHAPES)).size, Object.keys(SHAPES).length);
});
test('วงที่บอกระยะจริงเท่าเดิม ของแถมน้อยลง และไม่มีอะไรกะพริบ', () => {
  const r = run(`const T = await import(url + '../vendor/three.module.min.js'); const { FX } = await import(url + 'fx.js'); const { setCast } = await import(url + 'kits/forms.js'); const out = {};
    const calls = { pulse: ['amp', f => f.pulse(0, 0, 2.4, true)], pulseS: ['amp', f => f.pulse(0, 0, 1.8)], burst: ['cam', f => f.burst(0, 0, 2.2)], stamp: ['cam', f => f.stamp(1, 1)], gust: ['umb', f => f.gust(0, 1, 0, 0, false)], gustR: ['umb', f => f.gust(0, 1, 0, 0, true)], muzzle: ['amp', f => f.muzzle(0, 1, 0, 1, 0, true)], howl: ['amp', f => f.howl(0, 0)], flash: ['cam', f => f.flash(0, 1, 0, 1, 0, 6.6)], pull: ['cam', f => f.pull(new T.Vector3(3, 1, 0), new T.Vector3(0, 1, 0))] };
    for (const n in calls) { const [skin, go] = calls[n], one = who => { const cam = new T.PerspectiveCamera(); cam.position.set(0, 2, 6); const fx = new FX(new T.Scene(), cam); setCast([{ item: skin, skin: who }]); fx.from = { type: 'x', id: 0 }; go(fx); const g = fx.list.filter(o => o.mode === 'ground' && o.k !== 'cel_shade').map(o => Math.max(o.w, o.w1 || 0)); return { n: fx.list.length, reach: Math.max(0, ...g) }; }; out[n] = [one('nobody'), one(skin)]; }
    const cam = new T.PerspectiveCamera(); cam.position.set(0, 2, 6); const fx = new FX(new T.Scene(), cam); setCast([{ item: 'umb', skin: 'umb' }]); let most = 0; for (let i = 0; i < 120; i++) { fx.from = { id: 0, st: 'air' }; if (i % 6 === 0) fx.swirl(0, .1, 0, 1.6, .4); fx.from = null; fx.update(1 / 60); most = Math.max(most, fx.list.length); if (i === 60) out.gap = fx.list.length; } out.most = most;
    fx.from = { id: 0, type: 'hit', lv: 3 }; fx.lines.v = 1.4; fx.lines.fall = 2; out.lines = fx.lines.v / fx.lines.fall; console.log(JSON.stringify(out));`);
  for (const k of ['pulse', 'pulseS', 'burst', 'stamp']) assert.ok(Math.abs(r[k][0].reach - r[k][1].reach) < .01, k + JSON.stringify(r[k]));
  for (const k of ['pulse', 'pulseS', 'burst', 'gust', 'gustR', 'muzzle', 'howl', 'flash', 'pull']) assert.ok(r[k][1].n <= Math.max(5, r[k][0].n * .5), k + JSON.stringify(r[k]));
  assert.ok(r.most <= 2 && r.gap >= 1); assert.ok(r.lines <= .2);
});
test('ร่างที่พกสไตล์มาเองใช้งบเดียวกัน: รูปหลักไม่เกินหนึ่งและอยู่หลังคนโดน เศษไม่เกินร่างเดิม เส้นความเร็วเก็บไว้ให้หนัก', () => {
  const r = run(`const T = await import(url + '../vendor/three.module.min.js'); const { FX } = await import(url + 'fx.js'); const { setCast, FORMS } = await import(url + 'kits/forms.js'); const { MOVES } = await import(url + 'moves.js'); const out = {}, SMALL = ['cel_tick', 'cel_shade', 'cel_bit', 'cel_puff', 'streak', 'ring'];
    for (const v of Object.values(FORMS).filter(v => v.cel)) for (const move of Object.keys(MOVES).filter(m => MOVES[m].kit === v.of)) for (const lv of [1, 2, 3]) { const cam = new T.PerspectiveCamera(); cam.position.set(0, 2, 6); const fx = new FX(new T.Scene(), cam); setCast([{ item: v.of, skin: v.id }, { item: 'umb', skin: 'umb' }]); const e = { type: 'hit', id: 0, to: 1, x: 0, y: 1, z: 0, dx: 1, dz: 0, lv, react: 'gut', move };
      fx.from = e; fx.hit(e); fx.lines.v = 1; const main = fx.list.filter(o => !SMALL.includes(o.k)); out[v.id + ' ' + move + ' ' + lv] = [fx.list.length, main.length, main.every(o => o.p.z < 0), fx.lines.v, lv]; }
    console.log(JSON.stringify(out));`);
  assert.ok(Object.keys(r).length > 40); for (const [k, [n, main, behind, lines, lv]] of Object.entries(r)) { assert.ok(main <= (lv > 1 ? 1 : 0), k); assert.ok(behind, k); assert.ok(n <= [0, 1, 8, 17][lv], k + ' ' + n); assert.ok(lv > 2 ? lines > 0 && lines <= .62 : lines === 0, k + ' ' + lines); /* เพดานใหม่กันมึนหัว: เดิมเต็ม 1 */ }
});
test('คู่ที่เราไม่ได้สู้ด้วย: โดนกี่ทีก็คนละหนึ่งรูปบนตัว ไม่มีเศษ ไม่มีฝุ่น   ลูกที่ลอยมายังเห็นขนาดเท่าจริง', () => {
  const r = run(`const T = await import(url + '../vendor/three.module.min.js'); const { FX } = await import(url + 'fx.js'); const { setCast, SKINS } = await import(url + 'kits/forms.js'); const { STYLE } = await import(url + 'cel.js'); const out = {};
    for (const skin of Object.keys(STYLE)) { const cam = new T.PerspectiveCamera(); cam.position.set(0, 2, 6); const fx = new FX(new T.Scene(), cam); setCast([{ item: 'umb', skin: 'umb' }, { item: skin.split('_')[0], skin }]); const hit = lv => { const e = { type: 'hit', id: 1, to: 2, x: 0, y: 1, z: 0, dx: 1, dz: 0, lv, react: 'gut', move: 'g1' }; fx.soft = true; fx.from = e; fx.hit(e); fx.dust(0, 0, 9, 2, .3); fx.soft = false; fx.from = null; };
      hit(1); const light = fx.list.length; hit(2); hit(3); out[skin] = [light, fx.list.filter(o => o.t < o.life).length, fx.list.filter(o => o.t < o.life).map(o => o.k), STYLE[skin].main]; }
    const cam = new T.PerspectiveCamera(); cam.position.set(0, 2, 6); const ball = soft => { const fx = new FX(new T.Scene(), cam); setCast([{ item: 'umb', skin: 'umb' }, { item: 'glove', skin: 'glove' }]); fx.soft = soft; fx.from = { id: 1, st: 'idle' }; fx.ball({ by: 1, t: 4, x: 0, z: 0, dx: 1, dz: 0 }, .5); return fx.list.filter(o => o.life < .1).map(o => [o.k, o.w]); }; out.ball = [ball(false), ball(true)]; console.log(JSON.stringify(out));`);
  assert.deepEqual(r.ball[0], r.ball[1]); assert.ok(r.ball[0].length); delete r.ball; for (const [k, [light, n, kinds, main]] of Object.entries(r)) { assert.equal(light, 0, k); assert.deepEqual([n, kinds], [1, [main]], k); }
});
test('ไม่มีอะไรค้างเกินครึ่งวินาที และทั้งจอมีเพดาน แต่รูปหลักกับของที่ใส่ keep ไม่โดนตัด', () => {
  const r = run(`const T = await import(url + '../vendor/three.module.min.js'); const { FX } = await import(url + 'fx.js'); const { CEIL } = await import(url + 'cel.js'); const { setCast } = await import(url + 'kits/forms.js'); setCast([{ item: 'glove', skin: 'glove' }, { item: 'umb', skin: 'umb' }]); const cam = new T.PerspectiveCamera(); cam.position.set(0, 2, 6); const fx = new FX(new T.Scene(), cam), p = new T.Vector3();
    for (const who of [null, { id: 0, st: 'idle' }]) { fx.from = who; fx.crack(0, 0, 2); fx.dust(0, 0, 9, 3, .3); fx.land({ x: 0, z: 0, f: 15 }); fx.add({ k: 'star', p, life: 2 }); fx.add({ k: 'smoke', p, v: p.clone(), life: 2 }); } const long = Math.max(...fx.list.map(o => o.life)); fx.from = null; fx.add({ keep: 1, k: 'ring', p, life: 2 }); const kept = fx.list.at(-1).life;
    for (let i = 0; i < 400; i++) fx.add({ k: 'shard', p, v: p.clone(), g: 9, life: .4 }); fx.add({ k: 'cel_burst', p, life: .3 }); console.log(JSON.stringify({ long, kept, n: fx.list.length, CEIL, keep: fx.list.filter(o => o.keep).length, main: fx.list.at(-1).k }));`);
  assert.ok(r.long <= .5); assert.equal(r.kept, 2); assert.ok(r.n <= r.CEIL + 1); assert.equal(r.keep, 1); assert.equal(r.main, 'cel_burst');
});
