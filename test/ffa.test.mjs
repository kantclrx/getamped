// ตะลุมบอน 3-4 คน: เป้าไม่เปลี่ยนกลางท่า ของที่ล่ามหรือแปะไว้จำคนได้ คนที่สามเข้ามายุ่งแล้วไม่ค้าง
import test from 'node:test'; import assert from 'node:assert';
import { createWorld, step, nextRound, matchOver, NONE, ITEMS, nearest } from '../js/sim.js'; import { brawl, breathe, newCrowd } from '../js/crowd.js'; import { KITS } from '../js/kits/index.js';
const K = Object.keys(ITEMS), still = w => w.f.map(() => ({ ...NONE }));
// วางคนตามจุด หันหน้าเข้าหาคนแรก แล้วเริ่มสู้ทันที
function arena(items, at) { const w = createWorld({ items, seed: 5 }); w.phase = 'fight'; at.forEach(([x, z], i) => { const f = w.f[i]; f.x = x; f.z = z; f.face = Math.atan2(at[0][0] - x, at[0][1] - z); }); return w; }
function run(w, n, by = {}, watch) { const ev = []; for (let t = 0; t < n; t++) { const q = still(w); for (const i in by) Object.assign(q[i], by[i](t, w) || {}); ev.push(...step(w, q)); watch?.(t); } return ev; }
const tap = (key, more = {}) => t => t === 0 ? { [key]: true, ...more } : more;

test('ชี้ก้านไปทางใคร ท่าไปหาคนนั้น ไม่ใช่คนที่ใกล้กว่า', () => {
  const w = arena(['glove', 'umb', 'umb'], [[0, 0], [1.2, 0], [-1.9, 0]]); w.f[0].face = 1.57;
  const ev = run(w, 20, { 0: tap('atk', { x: -.6, z: 0 }) }); assert.deepEqual(ev.filter(e => e.type === 'hit').map(e => e.to), [2]);
});
test('ไม่ชี้ก้าน ตีคนใกล้ข้างหน้า', () => { const w = arena(['glove', 'umb', 'umb'], [[0, 0], [1.2, 0], [-2.6, 0]]); w.f[0].face = 1.2; assert.equal(run(w, 20, { 0: tap('atk') }).find(e => e.type === 'hit').to, 1); });
test('ล็อกเป้าตลอดท่า แม้มีคนวิ่งเข้ามาใกล้กว่า', () => {
  const w = arena(['amp', 'umb', 'umb'], [[0, 0], [0, 5], [6, 0]]); run(w, 12, { 0: tap('skill', { x: 0, z: .5 }) }, () => { w.f[2].x = .9; w.f[2].z = .3; }); assert.equal(nearest(w, w.f[0]).id, 1); assert.ok(Math.abs(w.f[0].face) < .3);
});
test('โซ่ล่ามคนไหน กระชากคนนั้น แม้คนอื่นยืนใกล้กว่า', () => {
  const w = arena(['hook', 'umb', 'umb'], [[0, 0], [0, 3], [6, 0]]); const e = run(w, 40, { 0: tap('skill', { x: 0, z: .5 }) }); assert.equal(e.find(x => x.type === 'hook.latch')?.to, 1);
  Object.assign(w.f[2], { x: 1, z: 0 }); run(w, 60); w.f[1].z = 2.8; w.f[1].x = 0; assert.equal(w.f[0].k.on, 1); const x2 = w.f[2].x, ev = run(w, 40, { 0: tap('skill', { x: .5, z: 0 }) });
  assert.equal(ev.find(x => x.type === 'hook.yank')?.to, 1); assert.ok(ev.filter(x => x.type === 'hit').every(x => x.to === 1)); assert.ok(Math.abs(w.f[2].x - x2) < .9);
});
test('กุญแจงับคนแรกที่ขวางทาง ไม่ทะลุไปหาคนที่เล็ง', () => { const w = arena(['hook', 'umb', 'umb'], [[0, 0], [0, 4.4], [.1, 2.4]]); w.f[2].inv = 0; const ev = run(w, 45, { 0: (t, w) => { w.f[0].tg = 1; return t ? {} : { skill: true }; } }); assert.equal(ev.find(x => x.type === 'hook.latch')?.to, 2); });
test('คนที่ถูกล่ามตกรอบ โซ่หลุด', () => { const w = arena(['hook', 'umb', 'umb'], [[0, 0], [0, 3], [6, 0]]); run(w, 40, { 0: tap('skill', { x: 0, z: .5 }) }); assert.equal(w.f[0].k.on, 1); Object.assign(w.f[1], { hp: 0, st: 'down', t: 0, y: 0 }); run(w, 4); assert.ok(w.f[1].out); assert.equal(w.f[0].k.on, 0); });
test('โดนคนที่สามขัดตอนอุ้มขึ้นฟ้า ไม่มีใครค้างกลางอากาศ', () => {
  const w = arena(['hook', 'umb', 'glove'], [[0, 0], [0, 3], [7, 0]]); w.f[0].ult = 100; run(w, 90, { 0: tap('ult', { x: 0, z: .5 }) }, () => { if (w.f[0].k.big === 2 && w.f[0].y > 1.2 && w.f[0].st === 'atk') { w.f[0].st = 'hurt'; w.f[0].t = 0; w.f[0].stun = 20; w.f[0].serial++; w.cutAt = w.tick; } });
  assert.ok(w.cutAt, 'ฉากทดสอบต้องได้อุ้มจริง'); run(w, 60); for (const f of w.f) assert.ok(f.y < .1, f.item + ' y=' + f.y);
});
test('พลุติดคนไหน ระเบิดที่คนนั้น   ตีคนใหม่ พลุย้ายไปเริ่มนับหนึ่ง', () => {
  const w = arena(['hero', 'umb', 'umb'], [[0, 0], [0, -3], [1.4, 0]]), k = w.f[0].k; Object.assign(k, { h: 1, t: 390, n: 2, ft: 300, by: 1 }); w.f[0].face = 0;
  const ev = run(w, 40, { 0: tap('skill') }); assert.equal(ev.find(x => x.type === 'hero.pop')?.x, 0); assert.deepEqual(ev.filter(x => x.type === 'hit').map(x => x.to), [1]);
  const v = arena(['hero', 'umb', 'umb'], [[0, 0], [0, -5], [1.4, 0]]); Object.assign(v.f[0].k, { h: 1, t: 390, n: 2, ft: 300, by: 1 }); v.f[0].face = 1.57; run(v, 18, { 0: tap('atk', { x: .5, z: 0 }) }); assert.equal(v.f[0].k.by, 2); assert.equal(v.f[0].k.n, 1);
});
test('ยันต์วาร์ปย้ายไปติดคนล่าสุด', () => { const w = arena(['seal', 'umb', 'umb'], [[0, 0], [5, 0], [0, 1.5]]); Object.assign(w.f[0].k, { tag: 60, by: 1 }); w.f[0].face = 0; const ev = run(w, 30, { 0: t => ({ x: 0, z: .4, skill: t === 0 }) }); assert.ok(ev.some(e => e.type === 'hit' && e.to === 2)); assert.equal(w.f[0].k.by, 2); });
test('แตะที่ปาออกไปแล้วยังตามคนเดิม และคนที่สามรับแทนได้', () => {
  const w = arena(['flip', 'umb', 'umb'], [[0, 0], [0, 6], [6, 0]]); run(w, 20, { 0: tap('skill', { x: 0, z: .5 }) }); assert.equal(w.f[0].k.st, 1); run(w, 25, { 0: () => ({ x: .9, z: 0, run: true }) }); assert.equal(w.f[0].pr, 1);
  const v = arena(['flip', 'umb', 'umb'], [[0, 0], [0, 6], [0, 6.4]]); let done = false; const ev = run(v, 60, { 0: tap('skill', { x: 0, z: .5 }), 2: () => { const s = v.shots[0]; if (s && !done && s.t > 5) { Object.assign(v.f[2], { x: s.x + s.dx * 1.5, z: s.z + s.dz * 1.5, face: Math.atan2(-s.dx, -s.dz) }); done = true; } return { guard: done }; } });
  assert.equal(ev.find(e => e.type === 'flip.catch')?.to, 2);
});
test('คนตกรอบแล้ว ของที่ปล่อยไว้หายไปหมด', () => {
  const w = arena(['amp', 'umb', 'cam'], [[0, 0], [2, 0], [-2, 0]]); w.f[0].box = { st: 'set', t: 5, x: 2, y: 0, z: 0, vx: 0, vy: 0, vz: 0, hot: 1, hits: [] }; w.beat = { t: 0, n: 4, by: 0 }; w.shots.push({ n: 1, by: 0, move: 'ss', x: 0, z: 0, dx: 1, dz: 0, t: 0, k: 1, port: 0, hits: [] }); w.f[1].mark = 100; w.f[1].markBy = 0;
  Object.assign(w.f[0], { hp: 0, st: 'down', t: 0 }); const hp = w.f[1].hp; run(w, 200); assert.ok(w.f[0].out && !w.f[0].box && !w.beat && !w.f[1].mark); assert.equal(w.f[1].hp, hp); assert.equal(w.phase, 'fight');
});
test('ถ่ายภาพหมู่ซ้อนกัน คนถ่ายคนหลังไม่ตีตัวเอง', () => { const w = arena(['cam', 'cam', 'umb'], [[0, 0], [3, 0], [-3, 0]]); w.f[0].ult = w.f[1].ult = 100; const ev = run(w, 260, { 0: tap('ult'), 1: t => ({ ult: t === 60 }) }); assert.ok(ev.filter(e => e.type === 'pose').length === 2); assert.ok(ev.every(e => e.type !== 'hit' || e.id !== e.to)); });
test('ยกการ์ดแล้วหันไปหาคนที่กำลังตีเรา ไม่ใช่คนที่ใกล้กว่า', () => { const w = arena(['umb', 'umb', 'glove'], [[0, 0], [0, 1.2], [0, -1.9]]); w.f[0].face = 0; const ev = run(w, 24, { 2: tap('atk', { x: 0, z: .5 }), 0: t => ({ guard: t > 1 }) }); assert.ok(ev.some(e => e.type === 'block' && e.to === 0)); });
test('ภาพหยุดเฉพาะคู่ที่ตีกัน คนที่สามเดินต่อ', () => { const w = arena(['glove', 'umb', 'umb'], [[0, 0], [1.2, 0], [0, 5]]); w.f[0].face = 1.57; let moved = 0, froze = 0; run(w, 20, { 0: tap('atk'), 2: () => ({ x: .9, z: 0 }) }, () => { if (w.f[1].stop) { froze++; if (!w.f[2].stop && w.f[2].vx > .5) moved++; } }); assert.ok(froze > 0); assert.equal(moved, froze); });
test('บอตทุกชิ้นสู้กันสี่คนจนจบตา ไม่พัง ไม่ค้าง', () => {
  for (let g = 0; g < 6; g++) { const it = [0, 1, 2, 3].map(i => K[(g * 4 + i * 5 + (g > 2 ? 3 : 0)) % K.length]), w = createWorld({ items: it, seed: 77 + g }), b = it.map(newCrowd), up = [0, 0, 0, 0]; let t = 0;
    for (; t < 40000; t++) { step(w, w.f.map((f, i) => brawl(w, i, b[i], 'mid'))); for (const f of w.f) { assert.ok(Number.isFinite(f.x + f.y + f.z)); up[f.id] = !f.out && f.y > .1 && ['idle', 'walk', 'run', 'hurt', 'stun', 'down', 'rise'].includes(f.st) ? up[f.id] + 1 : 0; assert.ok(up[f.id] < 130, f.item); } if (w.phase === 'over' && w.pt > 30) { if (matchOver(w)) break; nextRound(w, it); } } assert.ok(t < 40000); }
});
test('สองคนยังไม่มีช่องของตะลุมบอนติดมา', () => { const w = createWorld({ items: ['hook', 'hero'] }); assert.ok(!('tg' in w.f[0]) && !('pr' in w.f[0]) && !('by' in w.f[0].k)); });
test('บอตถือโซ่ ล่ามใครแล้วสู้กับคนนั้น', () => { const w = arena(['hook', 'umb', 'umb'], [[0, 0], [2.5, 0], [-1, 0]]), c = newCrowd(); Object.assign(w.f[0].k, { on: 1, t: 400, len: 3, by: 1 }); for (let i = 0; i < 20; i++) { brawl(w, 0, c, 'mid'); w.tick++; } assert.equal(c.main, 1); });
test('บอตฮีโร่ที่ติดพลุใครไว้ ไปหาคนนั้น   ถ้ามีคนจ้องอยู่ใกล้ๆ ไม่ยืนโพส', () => {
  const w = arena(['hero', 'umb', 'umb'], [[0, 0], [4, 0], [-1, 0]]), c = newCrowd(); Object.assign(w.f[0].k, { h: 1, t: 300, n: 2, by: 1 }); brawl(w, 0, c, 'mid'); assert.equal(c.main, 1);
  const pose = (gap, tg) => { const w = arena(['hero', 'umb', 'umb'], [[0, 0], [gap, 0], [0, 4]]), k = KITS.hero.bot; w.f[1].tg = tg; let n = 0; for (let i = 0; i < 300; i++) if (k.chance({ w, me: w.f[0], q: { ...NONE }, b: {}, L: { rate: .1 }, R: () => (i % 100) / 100 })) n++; return n; };
  assert.equal(pose(2, 0), 0); assert.ok(pose(4, 2) > 10);
});
test('บอตโซ่โดนตีแล้วถอยห่างคนอื่น   เหลือสองคนหรือมีคนเดียวตามมาก็สู้', () => {
  const go = (tg, out) => { const w = arena(['hook', 'umb', 'umb'], [[0, 0], [2, 0], [2, 1]]), b = { hp0: 100, strafe: 1 }, q = { ...NONE }; w.f[0].hp = 80; w.f[1].tg = tg; w.f[2].tg = 1; w.f[2].out = out; return [breathe(w, w.f[0], b, q), q]; };
  const [own, q] = go(2, false); assert.ok(own && q.x < -.5); assert.equal(go(0, false)[0], false); assert.equal(go(2, true)[0], false);
});
test('บอตกระทะถอยเฉพาะตอนไข่ยังดิบ', () => { const go = t => { const w = arena(['pan', 'umb', 'umb'], [[0, 0], [2, 0], [2, 1]]); w.f[0].k.t = t; w.f[1].tg = 2; w.f[2].tg = 1; w.f[0].hp = 80; return breathe(w, w.f[0], { hp0: 100, strafe: 1 }, { ...NONE }); }; assert.equal(go(10), true); assert.equal(go(100), false); });
test('คนที่ยืนไกลสบายๆ ไม่มีใครอยู่ใกล้ โดนบอตเลือกบ่อยกว่าคนที่กำลังแลกกัน', () => { let far = 0; const N = 60; for (let s = 1; s <= N; s++) { const w = createWorld({ items: ['glove', 'umb', 'hero', 'amp'], seed: s * 991 }); w.phase = 'fight'; [[0, 2], [-.8, -1], [.8, -1], [0, -6]].forEach(([x, z], i) => { w.f[i].x = x; w.f[i].z = z; w.f[i].hp = 60; }); const c = newCrowd(); brawl(w, 0, c, 'mid'); if (c.main === 3) far++; } assert.ok(far > N * .5, `เลือกคนยืนไกล ${far}/${N}`); });
