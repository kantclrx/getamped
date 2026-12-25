// กติกาของมังกรดาวหาง: ปล่อยแล้ววนไล่หาง ยิ่งวนยิ่งร้อน เรียกกลับต้องรับ ใครอยู่ในวงโดนหมุน กันทันมันหลงเงา   ห้ามพึ่งลำดับคนเล่นและเล่นได้ถึงสี่คน
import test from 'node:test'; import assert from 'node:assert/strict'; import { bite } from '../js/pace.js';
import COMET, { ARM, OUT, RING, HOME, DIZZY, RIDE, FAST, TURN, SWAY, LAP, LAPS, WIDE, PRAISE, VAIN, BIG, NAP, heat } from '../js/kits/comet.js'; import { createWorld, step, MOVES, NONE } from '../js/sim.js'; import { think, newBrain } from '../js/bot.js'; import { flipWorld } from '../js/net.js';
const world = (gap = 3, items = ['comet', 'glove']) => { const w = createWorld({ items, mana: false, seed: 5 }); w.phase = 'fight'; w.f.forEach((f, i) => Object.assign(f, { x: (i ? 1 : -1) * gap / 2, z: i > 1 ? (i - 1) * 4 : 0, y: 0, st: 'idle', t: 0, inv: 0, face: i ? -Math.PI / 2 : Math.PI / 2 })); return w; };
const run = (w, n, ...P) => { const out = []; for (let i = 0; i < n; i++) for (const e of step(w, w.f.map((f, j) => ({ ...NONE, ...P[j]?.(i, w) })))) out.push({ ...e, at: i }); return out; };
const of = (ev, type) => ev.filter(e => e.type === type), hits = (ev, move) => ev.filter(e => e.type === 'hit' && e.move === move), tap = (key, at = 0) => i => ({ [key]: i === at });
// วางมังกรไว้กลางวงแล้ว t = วนมานานเท่าไร
const circling = (w, t, x = 0, z = 0) => { const k = w.f[0].k; Object.assign(k, { st: RING, t, n: 0, w: 0, v: 0, cx: x, cz: z, p: 0, h: 60, hits: [], x, z: z + WIDE }); return w; };
const tapAt = (...at) => i => ({ skill: at.includes(i) });
const catcher = (lead = 8) => (i, w) => { const f = w.f[0], k = f.k; return { skill: k.st === HOME && Math.hypot(k.x - f.x, k.z - f.z) / 11.4 * 60 < lead && f.st !== 'atk' }; };

test('ปล่อย: พุ่งไปโดนคน แล้ววนไล่หางเป็นวง ร้อนขึ้นรอบละขั้น ครบสามรอบเวียนหัว นอนพักแล้วกลับเอง', () => {
  const w = world(3), ev = run(w, 60, tap('skill')); assert.equal(hits(ev, 'comet_f').length, 1); assert.equal(w.f[0].k.st, RING); Object.assign(w.f[1], { x: 6, z: 3 });
  const more = run(w, LAP * LAPS); assert.deepEqual(of(more, 'comet.hot').map(e => e.n), [1, 2]); assert.equal(of(more, 'comet.dizzy').length, 1); run(w, NAP + 90); assert.equal(w.f[0].k.st, ARM);
});
test('เลี้ยวขาไปได้ด้วยก้าน', () => { const go = z => { const w = world(9); run(w, 60, i => ({ skill: i === 0, z: i > 17 ? z : 0 })); return w.f[0].k.cz; }; assert.ok(go(1) > .8 && go(-1) < -.8); });
test('ชม: นานพอร้อนมาหนึ่งขั้น นานไปหลงตัวเองไม่ยอมไป', () => {
  const go = n => { const w = world(9); return run(w, 140, i => ({ skill: i === 0, skillHeld: i < n })); }; const a = go(12 + PRAISE + 4); assert.equal(of(a, 'comet.proud').length, 1); assert.equal(of(a, 'comet.go')[0].n, 1);
  assert.equal(of(go(4), 'comet.go')[0].n, 0); const v = go(VAIN + 20); assert.equal(of(v, 'comet.vain').length, 1); assert.equal(of(v, 'comet.go').length, 0);
});
test('เรียกตอนเย็น: กลับขึ้นแขนเฉยๆ   ตอนร้อน: กดรับทัน = เหวี่ยง ไม่กดหรือกดเร็วไป = โดนลาก', () => {
  const cold = run(circling(world(9), 20), 90, tap('skill')); assert.equal(of(cold, 'comet.home').length, 1); assert.equal(of(cold, 'comet.drag').length, 0);
  const ok = run(circling(world(9), LAP * 2 + 5), 90, (i, w) => i ? catcher()(i, w) : { skill: true }); assert.equal(of(ok, 'comet.catch').length, 1); assert.ok(ok.some(e => e.type === 'swing' && e.move === 'comet_s'));
  const w = circling(world(9), LAP * 2 + 5), no = run(w, 90, tap('skill')); assert.equal(of(no, 'comet.drag').length, 1); assert.ok(w.f[0].hp < 100);
  const early = run(circling(world(9), LAP * 2 + 5), 90, tapAt(0, 12)); assert.equal(of(early, 'comet.drag').length, 1);
});
test('เรียกเร็วไปมันงอน กลับมาเฉยๆ ไม่โดนใคร กดรัวจึงไม่คุ้ม', () => { const ev = run(circling(world(4), 2, 2, 0), 90, tap('skill')); assert.equal(of(ev, 'comet.call')[0].no, 2); assert.equal(of(ev, 'hit').length, 0); assert.equal(of(ev, 'comet.home').length, 1); });
test('ใครอยู่ในวงตอนเรียกหมุนเป็นลูกข่าง เจ้าของก็ไม่เว้น', () => {
  const a = circling(world(4), 20, 2, 0), ev = run(a, 30, tap('skill')); assert.equal(hits(ev, 'comet_w').length, 1); assert.equal(of(ev, 'comet.spin')[0].to, 1);
  const b = circling(world(6), 20, -3, 0), own = run(b, 30, tap('skill')); assert.equal(of(own, 'comet.spin')[0].own, 1); assert.equal(b.f[0].k.st, DIZZY); assert.equal(b.f[0].hp, 100 - 2 * bite(b));
});
test('ขากลับไปหาที่ที่เจ้าของยืนอยู่ เดินขยับแล้วแนวเปลี่ยน โดนคนที่ขวางอยู่', () => {
  const w = circling(world(8), LAP + 5, 2, 0); Object.assign(w.f[1], { x: 0, z: 0 }); assert.equal(hits(run(w, 60, tap('skill')), 'comet_b1').length, 1);
  const v = circling(world(8), LAP + 5, 2, 0); Object.assign(v.f[0], { x: 0, z: 4 }); Object.assign(v.f[1], { x: 0, z: 0 }); assert.equal(hits(run(v, 60, tap('skill')), 'comet_b1').length, 0);
});
test('จุดอ่อนข้อหนึ่ง: เห็นมันพุ่งมาแล้วกันใน 0.3 วิ มันบินกลับไปลากเจ้าของ   ยกการ์ดค้างไว้ก่อนไม่ได้ผล', () => {
  const w = world(4.2), ev = run(w, 120, tap('skill'), i => ({ guard: i >= 25 })); assert.equal(of(ev, 'comet.glint').length, 1); assert.equal(of(ev, 'comet.drag').length, 1); assert.equal(hits(ev, 'comet_f').length, 0);
  assert.equal(of(run(world(4.2), 60, tap('skill'), () => ({ guard: true })), 'comet.glint').length, 0);
});
test('จุดอ่อนข้อสอง: มังกรไม่อยู่ ท่าที่ใช้เหลือแค่มือเปล่า', () => {
  const w = circling(world(9), 5, 3, 0); run(w, 2, tap('atk')); assert.equal(w.f[0].move, 'comet_k1'); const g = circling(world(9), 30, 0, 0); run(g, 8, i => ({ guard: true, skill: i === 5 })); assert.equal(g.f[0].move, 'comet_c'); assert.ok(MOVES.comet_k1.dmg < MOVES.comet_1.dmg);
});
test('ฟาดมังกรที่วนอยู่ มันเวียนหัวทันที', () => {
  const w = circling(world(8), 20, .8, 0); Object.assign(w.f[1], { x: 3, z: 0 }); const ev = run(w, 40, undefined, i => ({ atk: i % 8 === 0 })); assert.equal(of(ev, 'comet.bonk')[0].to, 1); assert.equal(w.f[0].k.st, DIZZY);
});
test('เดินไกลเกินสาย มันตกใจบินกลับมา', () => { const w = circling(world(9), 5, 1, 0); assert.equal(of(run(w, 60, () => ({ x: -.2 })), 'comet.taut').length, 1); });
test('โดนลากไปชนใคร คนนั้นล้มด้วย และลากตกขอบได้', () => {
  const w = circling(world(4), LAP * 2 + 5, -4.5, 0); Object.assign(w.f[0], { x: -1 }); Object.assign(w.f[1], { x: 1 }); assert.equal(hits(run(w, 90, tap('skill')), 'comet_x1').length, 1);
  const v = circling(world(9), LAP * 2 + 5, 2, 0); v.f[0].x = 0; v.f[0].z = 0; v.f[0].x = v.R - 1.2; Object.assign(v.f[1], { x: 0, z: 5 }); run(v, 90, tap('skill')); assert.ok(['ledge', 'fall', 'climb'].includes(v.f[0].st) || v.f[0].y < 0 || v.f[0].out);
});
test('อัลติ (จุดอ่อนข้อสาม): ยืนในวงโดนงับ วิ่งออกก่อนวงแคบไม่โดน จบแล้วมังกรเวียนหัว', () => {
  const go = B => { const w = world(4); w.f[0].ult = 100; return [run(w, 40 + BIG, tap('ult'), B), w]; }, [a, w] = go(); assert.equal(hits(a, 'comet_u2').length, 1); assert.equal(w.f[0].k.st, DIZZY);
  assert.equal(hits(go(i => ({ x: i > 18 ? 1 : 0, z: i > 18 ? .3 : 0, run: true }))[0], 'comet_u2').length, 0);
});
test('ท่าหนักเตือนอย่างน้อย 17 และค้างไม่เกินหนึ่งวินาที', () => { for (const [id, m] of Object.entries(MOVES)) if (id.startsWith('comet_')) { if (m.kind === 'skill' && !m.parry && !m.sub && m.dmg) assert.ok(m.from >= 17, id); assert.ok((m.stun || 0) <= 60, id); } assert.ok(MOVES.comet_t.from >= 17 && MOVES.comet_u.from >= 17); });
test('จุดอ่อนที่บอกคนเล่นมีสามข้อ และชี้ไปที่ท่าจริง', () => { assert.equal(COMET.weak.length, 3); for (const q of COMET.weak) { assert.ok(q.text.length <= 70, q.text); for (const id of q.on || []) assert.ok(MOVES[id], id); } });

// ---------- สี่คน ----------
const four = (items = ['comet', 'glove', 'umb', 'amp']) => { const w = world(4, items); Object.assign(w.f[2], { x: 5, z: 6 }); Object.assign(w.f[3], { x: 6, z: 5 }); return w; };
test('สี่คน: ทุกคนในวงโดนหมุนพร้อมกัน คนนอกวงไม่โดน', () => { const w = circling(four(), 20, 2, 0); Object.assign(w.f[2], { x: 2.4, z: .6 }); const ev = run(w, 30, tap('skill')); assert.deepEqual(hits(ev, 'comet_w').map(e => e.to).sort(), [1, 2]); });
test('สี่คน: คนที่สามกันมังกรได้ มันก็ยังกลับไปลากเจ้าของคนเดิม', () => { const w = world(4.2, ['comet', 'glove', 'umb', 'amp']); Object.assign(w.f[2], { x: 0, z: 0, face: -Math.PI / 2 }); const ev = run(w, 120, tap('skill'), undefined, i => ({ guard: i >= 17 })); assert.equal(of(ev, 'comet.glint')[0].to, 2); assert.equal(of(ev, 'comet.drag')[0].id, 0); });
test('สี่คน: คนที่สามเตะมังกรระหว่างที่คนอื่นสู้กับเจ้าของ', () => { const w = circling(four(), 10, 1, 2); Object.assign(w.f[2], { x: 3.1, z: 2, face: -Math.PI / 2 }); const ev = run(w, 40, undefined, undefined, i => ({ atk: i % 8 === 0 })); assert.equal(of(ev, 'comet.bonk')[0].to, 2); });
test('สี่คน: เจ้าของโดนคนที่สามตีตอนมังกรกำลังกลับ มันลงไปนอนเอง', () => { const w = circling(four(['comet', 'glove', 'glove', 'amp']), LAP * 2 + 5, 2, 0); Object.assign(w.f[1], { x: 0, z: 6 }); run(w, 14, tap('skill')); Object.assign(w.f[0], { st: 'hurt', t: 0, stun: 50 }); const ev = run(w, 40); assert.equal(of(ev, 'comet.drag').length, 0); assert.equal(w.f[0].k.st, DIZZY); });
test('สี่คน: อัลติล็อกคนเดิม คนเดิมหายไปก็ยังจบเอง', () => {
  const w = four(); w.f[0].ult = 100; run(w, 35, tap('ult')); assert.equal(w.f[0].k.u.by, 1); w.f[1].out = true; Object.assign(w.f[2], { x: -1.6, z: .5 }); const { x, z } = w.f[0].k.u, e = of(run(w, BIG + 4), 'comet.bite')[0]; assert.ok(Math.hypot(e.x - x, e.z - z) < .01);
});
test('สี่คนเล่นจริงหลายตา: ไม่ค้าง ค่าไม่เพี้ยน เริ่มใหม่ได้ผลเดิม', () => {
  let ko = 0; for (const items of [['comet', 'comet', 'comet', 'comet'], ['comet', 'hook', 'flip', 'comet'], ['soul', 'comet', 'pan', 'seal']]) for (let s = 1; s <= 3; s++) {
    const go = () => { const w = createWorld({ items, seed: s * 31 }), b = items.map(newBrain); for (let t = 0; t < 9000 && w.phase !== 'over'; t++) { step(w, items.map((_, i) => think(w, i, b[i], 'hard'))); for (const f of w.f) { assert.ok([f.x, f.y, f.z, f.hp].every(Number.isFinite)); if (f.item === 'comet') { const k = f.k; assert.ok([k.x, k.z, k.a, k.t, k.p].every(Number.isFinite)); assert.ok(k.hits.length <= 4 && k.st >= ARM && k.st <= RIDE && heat(k) <= 2 && k.u.by !== f.id); assert.ok(Math.hypot(k.x, k.z) < w.R + 6); } } } return w; };
    const a = go(); assert.deepEqual(structuredClone(go().f), structuredClone(a.f)); if (a.phase === 'over') ko++;
  } assert.ok(ko >= 7, 'จบยกได้จริง ' + ko);
});
// ---------- เล่นกับเพื่อน ----------
const same = (a, b) => typeof a === 'number' && typeof b === 'number' ? Math.abs(a - b) < .05 : typeof a !== 'object' || !a || !b ? a === b : Object.keys(a).length === Object.keys(b).length && Object.keys(a).every(k => same(a[k], b[k])), out = w => w.f.some(f => f.item === 'comet' && f.k.st !== ARM);
test('สลับที่นั่งแล้วผลเหมือนเดิม ทั้งถือข้างเดียวและสองข้าง', () => {
  let all = 0, off = 0, air = 0;
  for (const items of [['comet', 'glove'], ['comet', 'comet'], ['hook', 'comet']]) for (let s = 1; s <= 3; s++) {
    const a = createWorld({ items, seed: s * 17 }), b = [newBrain(), newBrain()]; for (const f of a.f) f.ult = 100;
    for (let t = 0; t < 2400 && a.phase !== 'over'; t++) { const q = structuredClone([think(a, 0, b[0], 'hard'), think(a, 1, b[1], 'hard')]), m = flipWorld(a); step(a, structuredClone(q)); step(m, structuredClone([q[1], q[0]])); const y = flipWorld(m); all++; for (const i of [0, 1]) for (const k of ['k', 'st', 'hp', 'move']) if (!same(y.f[i][k], a.f[i][k])) { off++; break; } if (out(a)) air++; }
  }
  assert.ok(air > 500, 'ต้องได้ลองตอนมังกรออกไปแล้ว'); assert.ok(off < all * .003, `ต่าง ${off}/${all}`);
});
test('ย้อนเวลาแล้วได้ผลเดิม', () => {
  let air = 0;
  for (const items of [['comet', 'comet'], ['glove', 'comet'], ['comet', 'kite']]) {
    const w = createWorld({ items, seed: 9 }), b = [newBrain(), newBrain()], log = []; for (let t = 0; t < 1500; t++) { const q = structuredClone([think(w, 0, b[0], 'hard'), think(w, 1, b[1], 'hard')]); log.push(q); step(w, q); }
    const a = createWorld({ items, seed: 9 }); let c = createWorld({ items, seed: 9 }); log.forEach((q, t) => { step(a, structuredClone(q)); if (t % 9 === 0) { const keep = JSON.parse(JSON.stringify(c)); for (let n = 0; n < 6; n++) step(c, structuredClone(log[Math.max(0, t - 1)])); c = keep; } step(c, structuredClone(q)); if (out(a)) air++; assert.equal(JSON.stringify(c.f), JSON.stringify(a.f), 'tick ' + t); });
  } assert.ok(air > 300, 'ต้องได้ลองตอนมังกรออกไปแล้วด้วย');
});
test('บอตใช้ครบทุกท่า และมุกหลักเกิดทุกยก', () => {
  const used = new Set(), n = {}; let rounds = 0; for (let s = 1; s <= 32; s++) { const w = createWorld({ items: ['comet', ['glove', 'umb', 'amp', 'cam'][s % 4]], seed: s * 77 }), b = [newBrain(), newBrain()]; for (let t = 0; t < 6000 && w.phase !== 'over'; t++) for (const e of step(w, [think(w, 0, b[0], 'hard'), think(w, 1, b[1], 'hard')])) { if (e.type === 'swing' && e.id === 0) used.add(e.move); if (e.type.startsWith('comet.')) n[e.type] = (n[e.type] || 0) + 1; } rounds++; }
  for (const id of ['1', '2', '3', 't', 'h', 'c', 'y', 's', 'x', 'd', 'r', 'j', 'o', 'g', 'g2', 'k', 'k2', 'k1', 'k3', 'z', 'q', 'u']) assert.ok(used.has('comet_' + id), 'บอตไม่ใช้ ' + id);
  assert.ok(n['comet.ring'] / rounds > 2); assert.ok(n['comet.spin'] / rounds > .7); assert.ok((n['comet.catch'] + n['comet.drag']) / rounds > .6);
});
/* ---------- ขี่มังกรดื้อ ---------- */
const mountUp = (hop = -1, dir = {}) => (i, w) => ({ jump: i === 0, skill: i === 4 || i === hop, ...(typeof dir === 'function' ? dir(i, w) : dir) });
const kinds = ev => ev.filter(e => /^comet\.(mount|ride|scoop|hop|buck|spill|glint)$/.test(e.type)).map(e => e.type.slice(6));
test('ขี่: ขึ้นหลังให้เห็นก่อน 16 tick แล้วค่อยพุ่ง ยิ่งนานยิ่งร้อน ไม่โดดลงโดนสะบัดแล้วโล่งให้ตี', () => {
  const w = world(12), ev = run(w, 150, mountUp(-1, { z: 1 })), at = t => ev.find(e => e.type === t).at; assert.deepEqual(kinds(ev), ['mount', 'ride', 'buck']); assert.ok(at('comet.ride') - at('comet.mount') >= 15); assert.deepEqual(of(ev, 'comet.boil').map(e => e.n), [1, 2]); assert.ok(at('comet.buck') - at('comet.mount') <= 76);
  const v = world(9); v.f[0].x = -2; const e2 = run(v, 118, mountUp(-1)), down = v.f[0]; assert.equal(down.move, 'comet_p'); assert.ok(down.landed && down.st === 'atk', 'ค้างอยู่กับพื้น'); assert.ok(e2.length);
});
test('ขี่: ยิ่งร้อนยิ่งเร็วและเลี้ยวยาก', () => { for (let n = 1; n < 3; n++) assert.ok(FAST[n] > FAST[n - 1] && TURN[n] < TURN[n - 1] && SWAY[n] > SWAY[n - 1]); });
test('ขี่ชน: เขาติดไปด้วยไม่เกินหนึ่งวินาที กดอีกทีเราโดดลง เขาปลิวไปทางมังกร', () => {
  const w = world(4), ev = run(w, 60, mountUp(52)); assert.deepEqual(kinds(ev), ['mount', 'ride', 'scoop', 'hop']); assert.equal(hits(ev, 'comet_e1').length, 1); assert.equal(w.f[0].st, 'jump'); assert.equal(w.f[0].k.st, RING); assert.ok(w.f[1].vx > 2);
  const v = world(3.4); let held = 0; run(v, 120, (i, w) => { if (w.f[0].k.r.by >= 0) held++; return mountUp()(i, w); }); assert.ok(held > 30 && held <= 60, 'ติด ' + held);
});
test('ขี่เลยขอบแล้วไม่โดดลง: ร่วงด้วยกันทั้งคู่   โดดลงทัน: เจ้าของกลับมายืนได้', () => {
  const go = hop => { const w = world(3.6); w.f[0].x = 2.4; w.f[1].x = 6; let a = 0, b = 0; run(w, 200, (i, w) => { if (['fall', 'ledge'].includes(w.f[0].st)) a = 1; if (['fall', 'ledge'].includes(w.f[1].st) || w.f[1].out) b = 1; return mountUp(hop, { x: hop > 0 && i > hop ? -1 : 0 })(i, w); }); return [a, b]; };
  assert.deepEqual(go(-1), [1, 1]); assert.deepEqual(go(60), [0, 1]);
});
test('คนที่ติดอยู่ดึงหัวมังกรได้ด้วย', () => { const go = z => { const w = world(4); run(w, 70, mountUp(), () => ({ z })); return w.f[0].z; }; assert.ok(go(1) > .4, go(1)); assert.ok(go(-1) < -.4); });
test('แก้ขี่มังกร: กัน = มันเห็นเงา เบรก คนขี่ปลิว   เดินหลบข้าง   ชกคนขี่', () => {
  const g = world(4), ev = run(g, 100, mountUp(), i => ({ guard: i > 14 })); assert.deepEqual(kinds(ev), ['mount', 'ride', 'glint', 'buck']); assert.equal(g.f[1].hp, 100); assert.equal(g.f[0].k.st, DIZZY);
  const s = run(world(5), 100, mountUp(), i => ({ z: i > 26 && i < 50 ? 1 : 0, run: true })); assert.equal(of(s, 'comet.scoop').length, 0);
  let beat = 0; for (let j = 22; j < 44; j++) { const w = world(4), e = run(w, 70, mountUp(), tap('atk', j)); if (of(e, 'comet.spill').length) { beat++; assert.equal(w.f[0].k.st, DIZZY); assert.ok(w.f[0].hp < 100); } } assert.ok(beat >= 3, 'ชกทัน ' + beat);
});
test('ขี่ได้ครั้งเดียวต่อการลอย และไม่มีท่าหนีขอบฟรี: ลอยไม่เกินสองวินาทีครึ่ง', () => {
  const w = world(12); let up = 0, most = 0; run(w, 700, (i, w) => { up = w.f[0].y > .05 ? up + 1 : 0; most = Math.max(most, up); return { jump: i % 5 === 0, skill: i % 7 === 0, z: Math.sin(i / 20) }; }); assert.ok(most < 150, 'ลอย ' + most);
  const v = world(9); Object.assign(v.f[0], { x: v.R + 1, y: -.2, st: 'fall' }); assert.equal(of(run(v, 40, i => ({ jump: true, skill: i % 3 === 0 })), 'comet.mount').length, 0);
});
test('ขี่เข้าวงหยุดเวลาของนาฬิกา: ค้าง แล้วคนขี่ปลิวกลับ', () => { const w = world(5, ['comet', 'clock']), ev = run(w, 120, mountUp(), i => ({ jump: i === 4, skill: i === 6 })); assert.equal(of(ev, 'clock.held')[0].to, 0); assert.equal(hits(ev, 'clock_b').length, 1); assert.equal(of(ev, 'comet.spill').length, 1); });
test('สี่คน: คนที่สามตีคนขี่ คนที่ติดหลุดทันที   ตีคนที่ติด ก็หลุดเหมือนกัน   คนขวางทางโดนชน', () => {
  const scoop = () => { const w = four(); Object.assign(w.f[2], { x: 3, z: 7 }); Object.assign(w.f[3], { x: -3, z: 7 }); let i = 0; while (w.f[0].k.r.by < 0 && i < 80) { step(w, w.f.map((f, n) => ({ ...NONE, ...(n ? {} : mountUp()(i, w)) }))); i++; } assert.equal(w.f[0].k.r.by, 1); return w; };
  const a = scoop(); Object.assign(a.f[0], { st: 'hurt', t: 0, stun: 20 }); run(a, 1); assert.equal(a.f[0].k.r.by, -1); assert.equal(a.f[0].k.st, DIZZY);
  const b = scoop(); b.f[1].combo++; run(b, 1); assert.equal(b.f[0].k.r.by, -1); assert.equal(b.f[0].k.st, RIDE);
  const c = scoop(); Object.assign(c.f[2], { x: c.f[0].x + 1.8, z: 0 }); const ev = run(c, 20); assert.equal(hits(ev, 'comet_f')[0].to, 2); assert.equal(c.f[0].k.r.by, 1);
  const d = scoop(); d.f[1].out = true; run(d, 2); assert.equal(d.f[0].k.r.by, -1);
});
test('โดนพาเลยขอบแต่ทิ้งร่างลวงไว้ก่อน: กดสกิลสลับกลับเข้าสนามได้ มังกรปล่อยเอง ไม่ดึงตามไป', () => {
  const w = world(3.6); w.f[0].x = 2.4; w.f[1].x = 6; let swap = -1, ok = 0; run(w, 130, (i, w) => mountUp()(i, w), (i, w) => { const f = w.f[1]; if (i === 20) f.fake = { x: -3, y: 0, z: 0, vy: 0, face: 0, t: 30, len: 150, used: 0, pose: 0 }; const go = swap < 0 && w.f[0].k.r.by === 1 && f.x > w.R + .1; if (go) swap = i; if (swap > 0 && i === swap + 2) { ok = f.x < 0 && w.f[0].k.r.by < 0; } return { skill: go }; });
  assert.ok(swap > 0, 'ไม่เคยถูกพาเลยขอบ'); assert.ok(ok, 'สลับแล้วยังติดอยู่'); assert.ok(!w.f[1].out);
});
test('ขี่แล้วพาคนไป: สลับที่นั่งและย้อนเวลาได้ผลเดิม', () => {
  for (const hop of [-1, 45, 58]) { const a = world(4), b = world(4, ['glove', 'comet']); Object.assign(b.f[0], { x: 2, face: -Math.PI / 2 }); Object.assign(b.f[1], { x: -2, face: Math.PI / 2 }); let c = null;
    for (let i = 0; i < 150; i++) { const p = { ...NONE, ...mountUp(hop, { z: .5 })(i) }, q = { ...NONE, z: i > 30 ? -1 : 0 }; step(a, [p, q]); step(b, [q, p]); if (c) step(c, [p, q]); if (i === 44) c = JSON.parse(JSON.stringify(a)); for (const n of [0, 1]) assert.deepEqual([a.f[n].x, a.f[n].z, a.f[n].y, a.f[n].st, a.f[n].hp], [b.f[1 - n].x, b.f[1 - n].z, b.f[1 - n].y, b.f[1 - n].st, b.f[1 - n].hp], `กด ${hop} tick ${i}`); }
    assert.deepEqual(JSON.parse(JSON.stringify(a)), JSON.parse(JSON.stringify(c))); }
});
test('บอตขี่แล้วพาคนไปได้ และบอตที่เจอแก้ได้ทั้งสามทาง   ระดับปกติขี่น้อยกว่าแต่ยังได้เห็น', () => {
  const go = lv => { const n = {}; for (let s = 1; s <= 60; s++) { const w = createWorld({ items: ['comet', ['glove', 'umb', 'amp', 'cam'][s % 4]], seed: s * 53 }), b = [newBrain(), newBrain()]; for (let t = 0; t < 5000 && w.phase !== 'over'; t++) for (const e of step(w, [think(w, 0, b[0], lv), think(w, 1, b[1], lv)])) if (e.type.startsWith('comet.')) n[e.type.slice(6)] = (n[e.type.slice(6)] || 0) + 1; } return n; };
  const n = go('hard'), m = go('mid'), say = JSON.stringify([n, m]); assert.ok(n.mount >= 25 && n.scoop >= 8 && n.hop >= 8 && n.spill >= 2 && n.buck >= 2, say); assert.ok(m.mount >= 8 && m.scoop >= 2, say);
});
void OUT;
