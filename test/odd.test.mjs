// ของเพี้ยน: กติกาแปลกทำงานตามที่บอก มีข้อเสียจริง และไม่ทิ้งร่องรอยในเกมปกติ
import test from 'node:test'; import assert from 'node:assert/strict';
import { createWorld, step, nextRound, NONE, MOVES } from '../js/sim.js'; import { think, newBrain } from '../js/bot.js'; import { hashWorld } from '../js/net.js'; import { ODDS, CYCLE, LOCK, RIPE, TAG } from '../js/odd.js'; import { TRY_ODD, TRIAL } from '../js/kits/trial.js';
const place = (items, odd, d = 2.2, x = 0) => { const w = createWorld({ items, odd, practice: true, seed: 7 }), [f, o] = w.f; w.phase = 'fight'; w.practice = false; Object.assign(f, { x, z: 0, face: Math.PI / 2, st: 'idle', t: 0, mp: 3000 }); Object.assign(o, { x: x + d, z: 0, face: -Math.PI / 2, st: 'idle', t: 0, mp: 3000 }); return w; };
const run = (w, n, q = () => NONE, r = () => NONE) => { const e = []; for (let i = 0; i < n; i++) e.push(...step(w, [{ ...NONE, ...q(i) }, { ...NONE, ...r(i) }])); return e; }, tap = k => i => i === 0 ? { [k]: true } : {};
const match = (items, odd, seed, n = 2500) => { const w = createWorld({ items, seed, ...(odd && { odd }) }), b = [newBrain(), newBrain()]; let e = 0; for (let t = 0; t < n; t++) { e += step(w, [0, 1].map(i => think(w, i, b[i], 'mid'))).length; if (w.phase === 'over' && w.pt > 30) nextRound(w, items); } return [w, e]; };

test('เกมปกติไม่มีของเพี้ยน', () => {
  assert.equal(TRY_ODD, false); assert.equal(TRIAL, ''); const w = createWorld({ items: ['umb', 'kite'], seed: 1 }); assert.ok(!('odd' in w)); assert.ok(w.f.every(f => !('odd' in f))); assert.ok(!('by' in w.f[1].k));
});
test('ถือแบบปกติทั้งคู่ในโลกที่เปิดระบบไว้ เล่นเหมือนเกมปกติทุกจังหวะ', () => {
  for (const it of Object.keys(ODDS)) { const [a, x] = match([it, 'glove'], null, 5), [b, y] = match([it, 'glove'], [0, 0], 5); assert.equal(x, y, it); assert.deepEqual(a.f.map(f => [f.x, f.z, f.hp, f.st]), b.f.map(f => [f.x, f.z, f.hp, f.st]), it); }
});
test('เล่นซ้ำได้ผลเดิม และเลขไม่พัง', () => {
  for (const it of Object.keys(ODDS)) { const [a] = match([it, 'pan'], [1, 0], 11), [b] = match([it, 'pan'], [1, 0], 11), [c] = match([it, it], [1, 1], 3); assert.equal(hashWorld(a), hashWorld(b), it); for (const f of [...a.f, ...c.f]) assert.ok(Number.isFinite(f.x + f.y + f.z + f.hp + f.mp), it); }
});
test('ทุกชิ้นมีข้อความครบและสั้น', () => { for (const k in ODDS) for (const t of ['name', 'say', 'bad', 'use', 'foe']) assert.ok(ODDS[k][t]?.length > 3 && ODDS[k][t].length <= 48, k + ' ' + t); });

test('ร่ม: ลมปกติเป่าไปข้างหน้า ลมเพี้ยนพาข้ามหัวไปข้างหลังแล้วยืนได้', () => {
  const a = place(['umb', 'glove']), b = place(['umb', 'glove'], [1, 0]); run(a, 100, tap('skill')); assert.ok(a.f[1].x > 3); let top = 0, down = 0; run(b, 100, i => { top = Math.max(top, b.f[1].y); if (b.f[1].st === 'rise') down++; return tap('skill')(i); });
  assert.ok(b.f[1].x < b.f[0].x - 1, 'ตกข้างหลัง ' + b.f[1].x); assert.ok(top > 1.6, 'สูงพอข้ามหัว ' + top); assert.equal(down, 0); assert.equal(a.f[1].hp, b.f[1].hp, 'แรงเท่าเดิม');
});
test('ร่ม: หันหลังให้ขอบแล้วดูด เขาตกเวที', () => { const w = place(['umb', 'glove'], [1, 0], 2, -7.4); run(w, 105, tap('skill')); assert.ok(['fall', 'ledge'].includes(w.f[1].st), w.f[1].st); });
test('ร่ม: ข้อเสีย เขาขยับได้ก่อนเรา', () => { const w = place(['umb', 'glove'], [1, 0]); let me = 0, foe = 0; run(w, 140, i => { if (i > 40 && w.f[1].st === 'idle') foe ||= i; if (i > 40 && w.f[0].st === 'idle') me ||= i; return tap('skill')(i); }); assert.ok(foe && me && me - foe >= 15, `${foe} ${me}`); });

const wave = q => { const w = place(['amp', 'glove'], [1, 0], 12, -6); w.f[1].z = 3; const s = []; let low = 100; const e = run(w, 200, i => { low = Math.min(low, w.f[0].hp); if (w.shots[0]) s.push({ ...w.shots[0] }); return i === 0 ? { skill: true } : q?.(w, i) || {}; }); return { w, e, s, low }; };
test('ลำโพง: คลื่นสุดทางแล้วย้อนกลับมาโดนเจ้าของ', () => { const { w, e, s, low } = wave(); assert.equal(e.filter(x => x.type === 'odd.echo').length, 1); assert.equal(e.filter(x => x.type === 'odd.self').length, 1); assert.ok(low < 100, 'เสียเลือด'); assert.ok(s.some(x => x.echo && x.dx < -.9), 'หันกลับ'); assert.equal(w.shots.length, 0); });
test('ลำโพง: ฟาดทันส่งคลื่นไปหาเขา และโดดหลบได้', () => {
  const hit = wave((w, i) => { const s = w.shots[0]; return s?.echo && Math.hypot(s.x - w.f[0].x, s.z - w.f[0].z) < 3 && w.f[0].st === 'idle' ? { atk: true } : null; }); assert.ok(hit.e.some(x => x.type === 'odd.rally')); assert.ok(hit.s.some(x => !x.echo && x.k > 1));
  const hop = wave((w, i) => { const s = w.shots[0]; return s?.echo && Math.hypot(s.x - w.f[0].x, s.z - w.f[0].z) < 3 ? { jump: true } : null; }); assert.ok(!hop.e.some(x => x.type === 'odd.self')); });
test('ลำโพง: ตีกลับวนไม่รู้จบไม่ได้ เพราะเจ้าของต้องฟาดเองทุกรอบ', () => { const [w] = match(['amp', 'amp'], [1, 1], 2, 4000); assert.ok(w.shots.length < 6); });

const kite = (d = 1.3) => { const w = place(['kite', 'glove'], [1, 0], d); run(w, 40); return w; };
test('ว่าว: ลอยเอง อยู่บนหัวเรา ยังไม่ผ่าจนกว่าจะมีคนโดนตี', () => { const w = kite(); assert.equal(w.f[0].k.st, 'up'); const e = run(w, CYCLE * 2 + 60); assert.ok(!e.some(x => x.type === 'kite.bolt')); assert.ok(Math.hypot(w.f[0].k.x - w.f[0].x, w.f[0].k.z - w.f[0].z) < .5); });
test('ว่าว: ตีโดนเงาย้ายไปหาเขาแล้วผ่า   โดนตีคืนเงากลับมาหาเรา', () => {
  const w = kite(); let e = run(w, 200, tap('atk')); assert.ok(e.some(x => x.type === 'odd.pass' && x.to === 1)); assert.ok(e.some(x => x.type === 'kite.bolt')); assert.ok(e.some(x => x.type === 'hit' && x.move === 'kite_zap' && x.to === 1));
  const v = kite(); run(v, 30, tap('atk')); assert.equal(v.f[0].k.by, 1); Object.assign(v.f[1], { st: 'idle', t: 0, vx: 0, vz: 0, x: v.f[0].x + 1.2, z: v.f[0].z, y: 0, face: -Math.PI / 2 }); Object.assign(v.f[0], { st: 'idle', t: 0 }); e = run(v, 40, undefined, tap('atk')); assert.equal(v.f[0].k.by, -1); assert.ok(CYCLE - v.f[0].k.ct > LOCK, 'เหลือเวลาหนี');
});
test('ว่าว: วงหยุดนิ่งก่อนผ่า เดินออกทัน', () => { const w = kite(); run(w, 30, tap('atk')); const k = w.f[0].k; let n = 0; const e = []; while (n++ < 300 && k.ct < CYCLE - LOCK) e.push(...run(w, 1)); assert.ok(n < 300); const at = [k.x, k.z]; w.f[1].st = 'idle'; w.f[1].y = 0; const after = run(w, LOCK + 2, undefined, () => ({ x: 1, z: 0, run: true })); assert.ok(Math.hypot(k.x - at[0], k.z - at[1]) < 2.2); assert.ok(after.some(x => x.type === 'kite.bolt')); assert.ok(!after.some(x => x.type === 'hit' && x.to === 1)); });
test('ว่าว: กดค้างลากไม่ได้', () => { const w = kite(5); let m = false; run(w, 60, i => { if (w.f[0].move === 'kite_fly') m = true; return { skill: i === 0, skillHeld: true }; }); assert.equal(m, false); });
test('ว่าว: กดสกิลตอนวงหยุดผ่าแรงกว่าผ่าเอง   ตีซ้ำคนเดิมนับใหม่', () => {
  const w = kite(); run(w, 30, tap('atk')); const k = w.f[0].k; let n = 0; while (n++ < 300 && k.ct < CYCLE - LOCK + 2) run(w, 1); const e = run(w, 40, tap('skill')); assert.ok(e.some(x => x.type === 'kite.bolt' && x.lv === 3));
  const v = kite(); run(v, 30, tap('atk')); while (v.f[0].k.ct < CYCLE - 60) run(v, 1); Object.assign(v.f[1], { st: 'idle', t: 0, y: 0, vx: 0, vz: 0, x: v.f[0].x + 1.2, z: v.f[0].z }); run(v, 20, tap('atk')); assert.ok(v.f[0].k.ct <= CYCLE - TAG + 14, 'นับใหม่ ' + v.f[0].k.ct);
});
test('ว่าว: กดสกิลแล้วเงาหยุดทันที เดินออกจากวงทัน', () => {
  const w = kite(); run(w, 30, tap('atk')); const k = w.f[0].k, o = w.f[1]; let n = 0; while (n++ < 300 && !(k.ct >= CYCLE - RIPE && o.st === 'idle')) run(w, 1); assert.ok(n < 300);
  run(w, 1, tap('skill')); const at = [k.x, k.z], e = []; for (let i = 0; i < 30; i++) { e.push(...run(w, 1, undefined, () => ({ x: 1, z: 0, run: true }))); if (!e.some(x => x.type === 'kite.bolt')) assert.deepEqual([k.x, k.z], at, 'เงาขยับ ' + i); }
  assert.ok(e.some(x => x.type === 'kite.bolt' && x.lv === 3)); assert.ok(!e.some(x => x.type === 'hit' && x.to === 1), 'ออกไม่ทัน');
});
