// กติกาของเข็มขัดฮีโร่: ฉากนับเมื่อมีคนดู ระเบิดอยู่ข้างหลังเสมอ โดนเตะกลางโพสต้องถ่ายใหม่
import test from 'node:test'; import assert from 'node:assert/strict';
import HERO_KIT from '../js/kits/hero.js'; import { createWorld, step, nextRound, matchOver, MOVES, NONE } from '../js/sim.js'; import { think, newBrain } from '../js/bot.js'; import { SCENE, HERO } from '../js/kits/hero.js';
const world = (gap = 2, foe = 'glove', items = ['hero', foe]) => { const w = createWorld({ items, mana: false, seed: 5 }); w.phase = 'fight'; w.f.forEach((f, i) => Object.assign(f, { x: (i ? 1 : -1) * gap / 2, z: 0, y: 0, st: 'idle', t: 0, inv: 0, face: i ? -Math.PI / 2 : Math.PI / 2 })); return w; };
const run = (w, n, A = () => ({}), B = () => ({})) => { const out = []; for (let i = 0; i < n; i++) for (const e of step(w, [{ ...NONE, ...A(i) }, { ...NONE, ...B(i) }])) out.push({ ...e, at: i }); return out; };
const of = (ev, type) => ev.filter(e => e.type === type), hits = (ev, move) => ev.filter(e => e.type === 'hit' && e.move === move), hold = i => ({ skill: i === 0, skillHeld: i < 110 }), tap = (key, at = 0) => i => ({ [key]: i === at });
const heroic = (w, n = 0) => { Object.assign(w.f[0].k, { h: 1, t: 390, n, ft: n ? 300 : 0 }); return w; };

test('แตะสกิล: ถ่ายได้หนึ่งฉาก และระเบิดโดนคนที่อยู่ข้างหลัง', () => {
  const w = world(2), ev = run(w, 60, tap('skill')); assert.equal(of(ev, 'hero.scene').length, 1); assert.equal(hits(ev, 'hero_b1').length, 1); assert.equal(w.f[0].k.s, 1); assert.ok(of(ev, 'hero.scene')[0].at >= SCENE - 1);
});
test('กดค้างครบสามฉาก: แปลงร่าง ระเบิดใหญ่ แล้วหมดเวลาเอง', () => {
  const w = world(4), ev = run(w, 100, hold); assert.deepEqual(of(ev, 'hero.scene').map(e => e.n), [1, 2, 3]); assert.equal(of(ev, 'hero.change').length, 1); assert.equal(w.f[0].k.h, 1);
  const x = heroic(world(6)); x.f[0].k.t = HERO; assert.equal(of(run(x, HERO + 2), 'hero.over').length, 1); assert.equal(x.f[0].k.h, 0);
});
test('ฉากที่ถ่ายเสร็จแล้วเก็บไว้ต่อเทกหน้าได้', () => { const w = world(4.4); w.f[0].k.s = 2; const ev = run(w, 50, tap('skill')); assert.equal(of(ev, 'hero.change').length, 1); });
test('ไม่มีคนดู ฉากไม่เดิน และเข็มขัดเลิกถ่าย', () => { const w = world(12), ev = run(w, 90, hold); assert.equal(of(ev, 'hero.scene').length, 0); assert.equal(of(ev, 'hero.alone').length, 1); assert.equal(w.f[0].st, 'idle'); });
test('โดนเตะกลางโพส: คัต ฉากหาย กางเกงหลุด แล้วดึงขึ้นได้', () => {
  const w = world(1.6); w.f[0].k.s = 2; const ev = run(w, 24, tap('skill'), tap('atk', 6)); assert.equal(of(ev, 'hero.cut').length, 1); assert.equal(w.f[0].k.s, 0); assert.ok(w.f[0].k.d > 0);
  const x = world(5); x.f[0].k.d = 50; const up = run(x, 30, tap('skill')); assert.equal(up.find(e => e.type === 'swing').move, 'hero_p'); assert.equal(of(up, 'hero.up').length, 1); assert.equal(x.f[0].k.d, 0);
});
test('ร่างฮีโร่: หมัดกระโดดข้ามไปอีกฝั่งและติดพลุทีละดอก ไม่เกินสาม', () => {
  const w = heroic(world(1.6)), ev = run(w, 20, tap('atk')); assert.equal(of(ev, 'hero.plant').length, 1); assert.ok(w.f[0].x > w.f[1].x, 'ต้องข้ามไปแล้ว');
  const x = heroic(world(1.6)); run(x, 75, i => ({ atk: i % 5 === 0 && i < 62 })); assert.equal(x.f[0].k.n, 3);
});
test('กันอยู่ ข้ามไม่ได้ และไม่โดนติดพลุ', () => { const w = heroic(world(1.6)), ev = run(w, 40, tap('atk'), () => ({ guard: true })); assert.equal(of(ev, 'hero.plant').length, 0); assert.ok(w.f[0].x < w.f[1].x); });
test('พลุทำงานเฉพาะคนที่อยู่ข้างหลัง: อยู่ข้างหน้าด้าน ล้มอยู่พลุยังไม่หาย', () => {
  const back = heroic(world(2), 3); back.f[0].face = -Math.PI / 2; assert.equal(hits(run(back, 30, tap('skill')), 'hero_n3').length, 1);
  const front = heroic(world(2.4), 2); front.f[0].face = -Math.PI / 2; const ev = run(front, 40, tap('skill'), i => ({ x: i < 19 ? -1 : 0, z: i < 8 ? .8 : i < 19 ? -.7 : 0, run: true })); assert.equal(hits(ev, 'hero_n2').length + of(ev, 'hero.dud').length, 1);
  const down = heroic(world(2), 2); down.f[0].face = -Math.PI / 2; const e2 = run(down, 24, i => { Object.assign(down.f[1], { st: 'down', t: 5 }); return tap('skill')(i); }); assert.equal(of(e2, 'hero.wait').length, 1); assert.equal(down.f[0].k.n, 2);
});
test('โดนตีตอนเป็นฮีโร่เสียเวลา โดนกลางโพสเสียเวลามากกว่าและพลุหาย', () => {
  const lose = pose => { const w = heroic(world(1.4), 2); const b = w.f[0].k.t; run(w, 12, pose ? tap('skill') : undefined, tap('atk', 1)); return [b - w.f[0].k.t, w.f[0].k.n]; }; const a = lose(0), b = lose(1); assert.ok(a[0] > 12 && a[1] === 2); assert.ok(b[0] > a[0] + 50 && b[1] === 0);
});
test('ไถลเข่า: ครั้งแรกระเบิด เล่นซ้ำเร็วไปเข็มขัดไม่เล่นด้วย', () => {
  const k = i => ({ x: i % 90 < 14 ? 1 : 0, run: true, skill: i % 90 === 12 }), w = world(8); w.f[1].z = 5; const ev = run(w, 170, k); assert.deepEqual(ev.filter(e => e.type === 'swing' && e.id === 0).map(e => e.move), ['hero_r', 'hero_r2']); assert.equal(of(ev, 'hero.boom').length, 1); assert.equal(of(ev, 'hero.stale').length, 1);
});
test('โพสกลางฟ้าได้ครั้งเดียวต่อหนึ่งกระโดด', () => { const w = world(5), ev = run(w, 60, i => ({ jump: i === 0, skill: i === 6 || i === 34 })); assert.equal(ev.filter(e => e.type === 'swing' && e.move === 'hero_v').length, 1); });
test('ปิดม่าน: ยืนเฉยโดนสองครั้ง เดินออกข้างไม่โดน เตะตอนโค้งก็คัต', () => {
  const go = B => { const w = world(4); w.f[0].ult = 100; return run(w, 130, tap('ult'), B); }; const a = go(); assert.equal(hits(a, 'hero_uk').length, 1); assert.equal(hits(a, 'hero_uf').length, 1);
  const b = go(i => ({ z: i > 43 ? 1 : 0, run: true })); assert.equal(hits(b, 'hero_uk').length, 0);
  const w = world(4); w.f[0].ult = 100; run(w, 62, tap('ult'), i => ({ z: i > 43 ? 1 : 0, run: true })); Object.assign(w.f[1], { x: w.f[0].x + 1.1, z: w.f[0].z, y: 0, st: 'idle', t: 0, face: -Math.PI / 2 }); assert.equal(of(run(w, 26, undefined, tap('atk')), 'hero.cut').length, 1);
});
test('ท่าหนักเตือนอย่างน้อย 17 และค้างไม่เกินหนึ่งวินาที', () => { for (const [id, m] of Object.entries(MOVES)) if (id.startsWith('hero_')) { if (m.kind === 'skill' && m.dmg === 0 && !m.parry) assert.ok(m.from >= 17, id); assert.ok((m.stun || 0) <= 60, id); } assert.ok(MOVES.hero_u.from >= 17); });
test('จุดอ่อนที่บอกคนเล่นมีสามข้อ และชี้ไปที่ท่าจริง', () => { const k = HERO_KIT.weak; assert.equal(k.length, 3); for (const q of k) { assert.ok(q.text.length <= 70, q.text); for (const id of q.on || []) assert.ok(MOVES[id], id); } });
test('บอตใช้ครบทุกท่า และแปลงร่างได้จริงแต่ไม่ฟรี', () => {
  const used = new Set(); let change = 0, cut = 0, rounds = 0;
  for (let s = 1; s <= 16; s++) { const w = createWorld({ items: ['hero', ['glove', 'umb', 'amp', 'cam'][s % 4]], seed: s * 77 }), b = [newBrain(), newBrain()]; for (let t = 0; t < 14000; t++) { for (const e of step(w, [think(w, 0, b[0], 'hard'), think(w, 1, b[1], 'hard')])) { if (e.type === 'swing' && e.id === 0) used.add(e.move); if (e.type === 'hero.change') change++; if (e.type === 'hero.cut') cut++; if (e.type === 'round') rounds++; } if (w.phase === 'over' && w.pt > 30) { if (matchOver(w)) break; nextRound(w, ['hero', w.f[1].item]); } } }
  for (const id of ['hero_1', 'hero_2', 'hero_3', 'hero_s', 'hero_h', 'hero_d', 'hero_j', 'hero_r', 'hero_v', 'hero_g', 'hero_k', 'hero_a1', 'hero_a2', 'hero_a3', 'hero_e', 'hero_jh', 'hero_x', 'hero_u']) assert.ok(used.has(id), 'บอตไม่ใช้ ' + id); assert.ok(change > rounds * .5, 'แปลงร่างน้อยไป'); assert.ok(cut > rounds * .3, 'โพสฟรีไป');
});
test('ระเบิดหลังฉากทำให้ซาลาเปาแตกและระฆังหลุด หมัดเบายังเด้งออก', () => {
  const go = (k, A) => { const w = createWorld({ items: ['hero', 'glove'], mana: false, seed: 5, drops: true }), p = world(1.6); w.phase = 'fight'; w.f = p.f; w.drop.n = 900; w.drop.fx = [{ k, by: 1, t: 60, s: 0, hits: [] }]; const ev = run(w, 40, A); return [ev, w.drop.fx.filter(x => x.k === k).length]; };
  const [a, n] = go('bun', tap('skill')); assert.equal(of(a, 'dropburst').length, 1); assert.equal(n, 0); assert.equal(go('bell', tap('skill'))[1], 0);
  const [b, m] = go('bun', tap('atk')); assert.equal(of(b, 'dropburst').length, 0); assert.equal(m, 1);
});
test('บอตตั้งท่ารอเฉพาะตอนหมัดเขากำลังจะถึงตัว', () => {
  const guards = t => { const w = world(1.4), q = {}; HERO_KIT.bot.think({ S: { MOVES }, w, me: w.f[0], o: w.f[1], q, b: {}, L: { see: 12, block: .7, rate: 0, combo: 1 }, s: { st: 'atk', move: 'gs', seq: 7, t }, d: 1.4, r: 1, nx: 1, nz: 0, R: () => 0, go() {} }); return !!q.guard; }, F = MOVES.gs.from; // t = ที่บอตเห็น ช้ากว่าจริง 12
  assert.equal(guards(F - 12 - 5), true); assert.equal(guards(F - 12 - 20), false, 'เร็วไป ท่ารอหมดก่อน'); assert.equal(guards(F - 12 + 1), false, 'หมัดผ่านไปแล้ว');
});
test('ใส่เข็มขัดทั้งคู่ และย้อนเวลาแล้วได้ผลเดิม', () => { // บอตสุ่มจาก seed ของโลก จึงอัดปุ่มไว้ก่อน แล้วเล่นซ้ำโดยไม่มีบอตเหมือนตอนออนไลน์
  for (const items of [['hero', 'hero'], ['glove', 'hero']]) {
    const w = createWorld({ items, seed: 9 }), b = [newBrain(), newBrain()], log = []; for (let t = 0; t < 1500; t++) { const q = structuredClone([think(w, 0, b[0], 'hard'), think(w, 1, b[1], 'hard')]); log.push(q); step(w, q); }
    const a = createWorld({ items, seed: 9 }); let c = createWorld({ items, seed: 9 }), changed = 0;
    log.forEach((q, t) => { step(a, structuredClone(q)); if (t % 9 === 0) { const keep = structuredClone(c); for (let n = 0; n < 6; n++) step(c, structuredClone(log[Math.max(0, t - 1)])); c = keep; } step(c, structuredClone(q)); if (a.f.some(f => f.k?.h)) changed = 1; assert.deepEqual(c, a, 'ต่างกันที่ tick ' + t); });
    assert.ok(changed, 'ต้องได้ลองตอนเป็นฮีโร่ด้วย');
  }
});
