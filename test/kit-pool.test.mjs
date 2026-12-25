// กติกาของกระบวยจันทร์กลับด้าน: เทบ่อ สั่งพลิก ทุกคนในบ่อไปโผล่ฝั่งตรงข้าม เตะบ่อเลื่อนเงาสองเท่า กระโดดหรือยืนกลางบ่อไม่โดน   ห้ามพึ่งลำดับคนเล่นและเล่นได้ถึงสี่คน
import test from 'node:test'; import assert from 'node:assert/strict';
import POOL, { WIDE, BIGW, LIFE, WARN, KICK, SLIDE, REST, FULL, MOON, CORE, mirror } from '../js/kits/pool.js'; import { createWorld, step, MOVES, NONE } from '../js/sim.js'; import { think, newBrain } from '../js/bot.js'; import { flipWorld } from '../js/net.js';
const world = (gap = 3, items = ['pool', 'glove']) => { const w = createWorld({ items, mana: false, seed: 5 }); w.phase = 'fight'; w.f.forEach((f, i) => Object.assign(f, { x: (i ? 1 : -1) * gap / 2, z: i > 1 ? (i - 1) * 4 : 0, y: 0, st: 'idle', t: 0, inv: 0, face: i ? -Math.PI / 2 : Math.PI / 2 })); return w; };
const run = (w, n, ...P) => { const out = []; for (let i = 0; i < n; i++) for (const e of step(w, w.f.map((f, j) => ({ ...NONE, ...P[j]?.(i, w) })))) out.push({ ...e, at: i }); return out; };
const of = (ev, type) => ev.filter(e => e.type === type), hits = (ev, move) => ev.filter(e => e.type === 'hit' && e.move === move), tap = (...at) => i => ({ skill: at.includes(i) }), near = (a, b, d = .05) => assert.ok(Math.abs(a - b) < d, `${a} ควรใกล้ ${b}`);
const put = (w, i, x, z) => Object.assign(w.f[i], { x, z }), lake = (w, x = 0, z = 0, more = {}) => { Object.assign(w.f[0].k, { x, z, r: WIDE, t: 5, ...more }); return w; };

test('แตะ = บ่อปกติ ค้าง = บ่อใหญ่   บ่ออยู่ในสนามเสมอ และแห้งเองเมื่อหมดเวลา', () => {
  const a = world(4), ev = run(a, 30, tap(0)); assert.equal(of(ev, 'pool.pour')[0].r, WIDE); const b = world(4); assert.equal(of(run(b, 60, i => ({ skill: i === 0, skillHeld: true })), 'pool.pour')[0].r, BIGW);
  const c = world(4); put(c, 0, 7.8, 0); put(c, 1, 0, 6); run(c, 30, i => ({ skill: i === 0, x: 1 })); assert.ok(Math.hypot(c.f[0].k.x, c.f[0].k.z) <= c.R - .4); assert.equal(of(run(a, LIFE + 5), 'pool.dry').length, 1); assert.equal(a.f[0].k.r, 0);
});
test('พลิก: เตือนก่อน แล้วโผล่จุดตรงข้ามของกลางบ่อพอดี หันหน้ากลับด้วย', () => {
  const w = lake(world(9)); put(w, 0, 5, 0); put(w, 1, 1.2, .8); const f = w.f[1].face, ev = run(w, 16 + WARN, tap(0)), o = of(ev, 'pool.over')[0]; assert.equal(of(ev, 'pool.warn').length, 1); near(of(ev, 'pool.flip')[0].at - of(ev, 'pool.warn')[0].at, WARN, 2);
  assert.equal(o.to, 1); near(o.x2, -1.2); near(o.z2, -.8); assert.equal(hits(ev, 'pool_x').length, 1); assert.ok(Math.cos(w.f[1].face - f) < 0);
});
test('เจ้าของก็โดนพลิก แต่ไม่เสียพลัง', () => { const w = lake(world(9)); put(w, 0, 1.5, 0); put(w, 1, 6, 3); const ev = run(w, 18 + WARN, tap(0)); assert.equal(of(ev, 'pool.over')[0].to, 0); assert.ok(w.f[0].x < -.8); assert.equal(w.f[0].hp, 100); });
test('จุดอ่อนข้อหนึ่ง: เงาอยู่นอกขอบ ยืนเฉยๆ ร่วง เดินให้เงากลับเข้ามาไม่ร่วง', () => {
  const go = B => { const w = lake(world(9), 6.6, 0); put(w, 0, 0, 5); put(w, 1, 4.55, 0); const ev = run(w, 60 + WARN, tap(0), B); return [of(ev, 'slip').filter(e => e.id === 1).length, of(ev, 'pool.over').filter(e => e.to === 1)]; };
  const [a, o] = go(); assert.equal(o[0].oops, 1); assert.equal(a, 1); assert.equal(go(i => ({ x: i > 32 ? -1 : 0, run: i > 32 }))[0], 0);
});
test('จุดอ่อนข้อสอง: เห็นน้ำหมุนแล้ว 0.3 วิ วิ่งออกทันจากครึ่งนอกของบ่อ   ใกล้กลางออกไม่ทัน แต่ก็แทบไม่ขยับ', () => {
  const go = z => { const w = lake(world(9)); put(w, 0, 5, 0); put(w, 1, 0, z); return of(run(w, 20 + WARN, tap(0), i => ({ z: i > 32 ? 1 : 0, run: i > 32 })), 'pool.over').length; }; let least = 9; for (let z = 0; z < WIDE; z += .1) if (!go(z)) { least = z; break; } assert.ok(least <= WIDE / 2, 'ออกทันตั้งแต่ ' + least.toFixed(1));
});
test('กระโดดพ้นน้ำตอนพลิกไม่โดน   ยืนกลางบ่อพอดีไม่ขยับไปไหน', () => {
  const w = lake(world(9)); put(w, 0, 5, 0); put(w, 1, 1.2, 0); assert.equal(of(run(w, 20 + WARN, tap(0), i => ({ jump: i === WARN - 6 })), 'pool.over').length, 0);
  const v = lake(world(9)); put(v, 0, 5, 0); put(v, 1, 0, 0); const o = of(run(v, 16 + WARN, tap(0)), 'pool.over')[0]; near(o.x2, 0); near(o.z2, 0);
});
test('เตะบ่อ: บ่อเลื่อนหนึ่งก้าว เงาเลื่อนสองก้าว', () => {
  const w = lake(world(9), 0, 0, { f: 40 }); put(w, 0, -5, 0); put(w, 1, .5, 0); const [a] = mirror(w.f[0].k, w.f[1]); run(w, 10 + KICK, i => ({ skill: i === 0, x: 1 })); near(w.f[0].k.x, SLIDE, .1); near(mirror(w.f[0].k, w.f[1])[0] - a, SLIDE * 2, .3);
});
test('พลิกแล้วต้องพักก่อนสั่งใหม่ กดรัวได้แค่เตะบ่อ', () => { const w = lake(world(9)); put(w, 0, 5, 0); const ev = run(w, 200, i => ({ skill: i % 12 === 0 })), t = of(ev, 'pool.warn').map(e => e.at); assert.ok(t.length >= 1); for (let i = 1; i < t.length; i++) assert.ok(t[i] - t[i - 1] >= WARN + REST); });
test('ไถลเข้าบ่อทะลุไปอีกฝั่ง   ดำลงบ่อโผล่อีกฝั่งพร้อมฟาด', () => {
  const w = lake(world(9), .6, 0); put(w, 0, -4.4, 0); put(w, 1, 6, 4); const ev = run(w, 50, i => ({ x: 1, run: true, atk: i === 8 })); assert.equal(of(ev, 'pool.dive').length, 1); assert.ok(of(ev, 'pool.dive')[0].x2 > .6);
  const v = lake(world(9)); put(v, 0, -1.4, 0); put(v, 1, 1.9, 0); const e2 = run(v, 70, i => ({ jump: i === 0, skill: i === 14 })); assert.equal(of(e2, 'pool.dive').length, 1); assert.equal(hits(e2, 'pool_v2').length, 1);
});
test('รับท่าหนักแล้วโผล่ข้างหลังคนตี', () => { const w = world(1.5); w.f[0].x = -.75; const ev = run(w, 60, i => ({ guard: i >= 2, skill: i === 4 }), i => ({ atk: i === 0 })), d = of(ev, 'pool.dive'); if (d.length) assert.ok(d[0].x2 > w.f[1].x - 3); assert.ok(d.length === 1); });
test('อัลติ (จุดอ่อนข้อสาม): อยู่ในวงโดนจันทร์ ออกจากวงไม่โดน', () => {
  const go = B => { const w = world(4); w.f[0].ult = 100; const ev = run(w, 36 + MOON, i => ({ ult: i === 0 }), B); assert.equal(of(ev, 'pool.moon').length, 1); return ev; }; assert.ok(of(go(), 'pool.flip').length >= 3);
  assert.equal(hits(go(i => ({ x: i > 18 ? 1 : 0, z: i > 18 ? .3 : 0, run: true })), 'pool_u2').length, 0); const w = lake(world(9), 0, 0, { big: 2, r: FULL }); put(w, 0, 5, 0); put(w, 1, CORE - .5, 0); assert.equal(hits(run(w, 4), 'pool_u2').length, 1);
});
test('ท่าหนักเตือนอย่างน้อย 17 และค้างไม่เกินหนึ่งวินาที', () => { for (const [id, m] of Object.entries(MOVES)) if (id.startsWith('pool_')) { if (m.kind === 'skill' && !m.parry && !m.sub && m.dmg && !m.air) assert.ok(m.from >= 17, id); assert.ok((m.stun || 0) <= 60, id); } assert.ok(MOVES.pool_s.from >= 17 && MOVES.pool_u.from >= 17 && WARN >= 40); });
test('จุดอ่อนที่บอกคนเล่นมีสามข้อ และชี้ไปที่ท่าจริง', () => { assert.equal(POOL.weak.length, 3); for (const q of POOL.weak) { assert.ok(q.text.length <= 70, q.text); for (const id of q.on || []) assert.ok(MOVES[id], id); } });

// ---------- สี่คน ----------
const four = (items = ['pool', 'glove', 'umb', 'amp']) => { const w = world(4, items); put(w, 0, 5, 0); put(w, 1, 1, 0); put(w, 2, 0, 1.5); put(w, 3, -6, 5); return w; };
test('สี่คน: ทุกคนในบ่อสลับพร้อมกัน อ่านที่ยืนก่อนย้าย คนนอกบ่อไม่โดน', () => { const w = lake(four()), o = of(run(w, 16 + WARN, tap(0)), 'pool.over'); assert.deepEqual(o.map(e => e.to).sort(), [1, 2]); near(o.find(e => e.to === 1).x2, -1); near(o.find(e => e.to === 2).z2, -1.5); });
test('สี่คน: คนหนึ่งตกรอบหรือเจ้าของโดนคนที่สามตี น้ำยังพลิกให้คนที่เหลือ', () => { const w = lake(four(), 0, 0, { f: 20 }); w.f[1].out = true; Object.assign(w.f[0], { st: 'hurt', t: 0, stun: 40 }); assert.deepEqual(of(run(w, 24), 'pool.over').map(e => e.to), [2]); });
test('สี่คน: อัลติเล็งคนเดิม คนเดิมหายไปก็จบเอง', () => { const w = four(); w.f[0].ult = 100; run(w, 10, i => ({ ult: i === 0 })); const by = w.f[0].k.by; assert.ok(by > 0); w.f[by].out = true; assert.equal(of(run(w, 40 + MOON), 'pool.moon').length, 1); assert.equal(w.f[0].k.r, 0); });
test('สี่คนเล่นจริงหลายตา: ไม่ค้าง ค่าไม่เพี้ยน เริ่มใหม่ได้ผลเดิม', () => {
  let ko = 0; for (const items of [['pool', 'pool', 'pool', 'pool'], ['pool', 'hook', 'flip', 'comet'], ['soul', 'pan', 'pool', 'seal']]) for (let s = 1; s <= 3; s++) {
    const go = () => { const w = createWorld({ items, seed: s * 31 }), b = items.map(newBrain); for (let t = 0; t < 4500 && w.phase !== 'over'; t++) { step(w, items.map((_, i) => think(w, i, b[i], 'hard'))); for (const f of w.f) { assert.ok([f.x, f.y, f.z, f.hp].every(Number.isFinite)); if (f.item === 'pool') assert.ok(Object.values(f.k).every(Number.isFinite)); } } return w; };
    const a = go(); assert.deepEqual(structuredClone(go().f), structuredClone(a.f)); if (a.phase === 'over') ko++;
  } assert.ok(ko >= 7, 'จบยกได้จริง ' + ko);
});
// ---------- เล่นกับเพื่อน ----------
const same = (a, b) => typeof a === 'number' && typeof b === 'number' ? Math.abs(a - b) < .05 : typeof a !== 'object' || !a || !b ? a === b : Object.keys(a).length === Object.keys(b).length && Object.keys(a).every(k => same(a[k], b[k])), out = w => w.f.some(f => f.item === 'pool' && f.k.r > 0);
test('สลับที่นั่งแล้วผลเหมือนเดิม ทั้งถือข้างเดียวและสองข้าง', () => {
  let all = 0, off = 0, on = 0;
  for (const items of [['pool', 'glove'], ['pool', 'pool'], ['hook', 'pool']]) for (let s = 1; s <= 3; s++) {
    const a = createWorld({ items, seed: s * 17 }), b = [newBrain(), newBrain()]; for (const f of a.f) f.ult = 100;
    for (let t = 0; t < 2400 && a.phase !== 'over'; t++) { const q = structuredClone([think(a, 0, b[0], 'hard'), think(a, 1, b[1], 'hard')]), m = flipWorld(a); step(a, structuredClone(q)); step(m, structuredClone([q[1], q[0]])); const y = flipWorld(m); all++; for (const i of [0, 1]) for (const k of ['k', 'st', 'hp', 'move']) if (!same(y.f[i][k], a.f[i][k])) { off++; break; } if (out(a)) on++; }
  }
  assert.ok(on > 500, 'ต้องได้ลองตอนมีบ่อ'); assert.ok(off < all * .003, `ต่าง ${off}/${all}`);
});
test('ย้อนเวลาแล้วได้ผลเดิม', () => {
  let on = 0; for (const items of [['pool', 'pool'], ['glove', 'pool'], ['pool', 'kite']]) {
    const w = createWorld({ items, seed: 9 }), b = [newBrain(), newBrain()], log = []; for (let t = 0; t < 1500; t++) { const q = structuredClone([think(w, 0, b[0], 'hard'), think(w, 1, b[1], 'hard')]); log.push(q); step(w, q); }
    const a = createWorld({ items, seed: 9 }); let c = createWorld({ items, seed: 9 }); log.forEach((q, t) => { step(a, structuredClone(q)); if (t % 9 === 0) { const keep = JSON.parse(JSON.stringify(c)); for (let n = 0; n < 6; n++) step(c, structuredClone(log[Math.max(0, t - 1)])); c = keep; } step(c, structuredClone(q)); if (out(a)) on++; assert.equal(JSON.stringify(c.f), JSON.stringify(a.f), 'tick ' + t); });
  } assert.ok(on > 300, 'ต้องได้ลองตอนมีบ่อด้วย');
});
test('บอตใช้ครบทุกท่า และสั่งพลิกเกือบทุกยก', () => {
  const used = new Set(), n = {}; let rounds = 0; for (let s = 1; s <= 32; s++) { const w = createWorld({ items: ['pool', ['glove', 'umb', 'amp', 'cam'][s % 4]], seed: s * 77 }), b = [newBrain(), newBrain()]; for (let t = 0; t < 6000 && w.phase !== 'over'; t++) for (const e of step(w, [think(w, 0, b[0], 'hard'), think(w, 1, b[1], 'hard')])) { if (e.type === 'swing' && e.id === 0) used.add(e.move); n[e.type] = (n[e.type] || 0) + 1; if (e.type === 'round') rounds++; } }
  for (const id of ['1', '2', '3', 's', 'b', 'f', 'k', 'd', 'r', 'j', 'v', 'v2', 'g', 'g2', 'w', 'w2', 'u']) assert.ok(used.has('pool_' + id), 'บอตไม่ใช้ ' + id); rounds ||= 64; assert.ok(n['pool.warn'] / rounds > 1); assert.ok(n['pool.kick'] / rounds > .3);
});
test('ฉากไม่กลม: เงาพ้นขอบต้องร่วงจริง แม้ตรงมุมในระหว่างสะพานกับเกาะ', async () => {
  await import('./lib/labmaps.mjs'); const { eyes } = await import('../js/maps.js');
  for (const [map, px, pz] of [['l_isles', 3.8, .4], ['l_isles', -4.7, -1.5], ['wide', 9.6, 0], ['wide', 0, 7.8]]) { let n = 0; for (let i = 0; i < 48; i++) {
    const w = createWorld({ items: ['pool', 'glove'], seed: 5, map }); w.phase = 'fight'; const [f, o] = w.f, a = i * 2.4, l = .4 + i % 6 * .3; Object.assign(f, { x: px > 0 ? -6 : 6, z: 0, y: 0, st: 'idle', inv: 0 }); Object.assign(o, { x: px + Math.sin(a) * l, z: pz + Math.cos(a) * l, y: 0, st: 'idle', inv: 0 });
    if (eyes.rad(w, o.x, o.z) > w.R - .1) continue; Object.assign(f.k, { x: px, z: pz, r: WIDE, t: 40, f: 0, c: 0, v: 0 }); const past = eyes.rad(w, ...mirror(f.k, o)) - w.R; if (Math.abs(past) < .05) continue;
    let fell = false; for (let t = 0; t < 130; t++) { step(w, [{ ...NONE, skill: t === 0 }, NONE]); if (['ledge', 'fall'].includes(w.f[1].st) || w.f[1].out) fell = true; } n++; assert.equal(fell, past > 0, `${map} บ่อ ${px},${pz} เงาพ้น ${past.toFixed(2)}`); } assert.ok(n > 8, map + n); }
});
test('เตะตามคนที่กำลังหนีออกจากน้ำ เขายังโดนพลิก   ไม่เตะ เขาหนีพ้น', () => {
  const go = kick => { const w = lake(world(6), 0, 0, { f: 34 }); put(w, 0, -2, 0); put(w, 1, 1.6, 0); w.f[0].face = Math.PI / 2; return hits(run(w, 45, i => ({ x: kick && i < 12 ? 1 : 0, skill: kick && i === 0 }), () => ({ x: 1 })), 'pool_x').filter(e => e.to === 1).length; };
  assert.equal(go(false), 0); assert.equal(go(true), 1);
});
test('บอตที่ยืนยกการ์ดอยู่ในบ่อปล่อยการ์ด   อยู่นอกบ่อหรือบ่อเพิ่งพลิกไป ยกต่อได้', () => {
  for (const [x, c, keep] of [[1, 0, false], [4, 0, true], [1, 40, true]]) { const w = lake(world(8), 0, 0, { c }); put(w, 1, x, 0); const b = newBrain(), q = { ...NONE }, o = w.f[0]; b.held = 10; POOL.bot.fear({ w, me: w.f[1], o, q, b, L: { block: .5, see: 12 }, R: () => .99, go: () => {} }); assert.equal(b.held > 0, keep, `ห่างกลางบ่อ ${x} พัก ${c}`); }
});
