// ตราชั่งแลกฟ้า: ใครเท้ากระแทกพื้น อีกคนโดนดีด ใช้ได้สองฝ่าย และทุกท่ามีทางแก้
import test from 'node:test'; import assert from 'node:assert/strict';
import { createWorld, step, ITEMS, MOVES, NONE } from '../js/sim.js'; import { flipWorld } from '../js/net.js'; import { think, newBrain } from '../js/bot.js'; import { ROPE, REST, GRAB, UP, PALM, HIGH, mate } from '../js/kits/scale.js';
const world = (gap = 2, items = ['scale', 'glove']) => { const w = createWorld({ items, mana: false, seed: 5 }); w.phase = 'fight'; w.f.forEach((f, i) => Object.assign(f, { x: (i ? 1 : -1) * gap / 2, z: i > 1 ? (i - 1) * 4 : 0, y: 0, st: 'idle', t: 0, inv: 0, face: i ? -Math.PI / 2 : Math.PI / 2 })); return w; };
const run = (w, n, ...P) => { const out = []; for (let i = 0; i < n; i++) for (const e of step(w, w.f.map((f, j) => ({ ...NONE, ...P[j]?.(i, w) })))) out.push({ ...e, at: i }); return out; };
const of = (ev, type) => ev.filter(e => e.type === type), hits = (ev, move) => ev.filter(e => e.type === 'hit' && e.move === move), tap = (key, at = 0) => i => ({ [key]: i === at });
const link = (w, by = 1, t = ROPE) => { Object.assign(w.f[0].k, { by, t, a: 0, b: 0 }); return w; }, put = (w, i, x, z, o = {}) => Object.assign(w.f[i], { x, z, st: 'idle', t: 0, ...o });

test('โยนจานโดนแล้วโยงห้าวินาที แล้วหลุดเอง   ยกการ์ดไว้หรือหลบข้างแล้วไม่ติด', () => {
  const w = world(3.4), a = run(w, 60, tap('skill')); assert.equal(of(a, 'scale.tie').length, 1); assert.equal(mate(w, w.f[0]), w.f[1]); const b = run(w, ROPE); assert.equal(of(b, 'scale.loose').length, 1); assert.equal(w.f[0].k.by, -1);
  assert.equal(of(run(world(3.4), 60, tap('skill'), () => ({ guard: true })), 'scale.tie').length, 0); assert.equal(of(run(world(3.4), 60, tap('skill'), i => ({ z: i > 8 ? 1 : 0, run: true })), 'scale.tie').length, 0);
});
test('ไม้กระดกใช้ได้สองฝ่าย: เราโดดลง เขาเด้ง   เขาโดดลง เราเด้ง', () => {
  const a = run(link(world(4)), 60, tap('jump')); assert.deepEqual(of(a, 'scale.hop').map(e => [e.to, e.own]), [[1, 0]]);
  const b = run(link(world(4)), 60, undefined, tap('jump')); assert.deepEqual(of(b, 'scale.hop').map(e => [e.to, e.own]), [[0, 1]]);
  assert.equal(of(run(world(4), 60, tap('jump')), 'scale.hop').length, 0);
});
test('ลงพื้นดีดคนที่กำลังเสียหลักได้ โดดละครั้งเดียว', () => {
  for (const st of ['hurt', 'stun']) { const w = link(world(4)), ev = run(w, 70, tap('jump'), (i, w) => { if (i < 40) Object.assign(w.f[1], { st, t: 1, stun: 60 }); return {}; }); assert.equal(hits(ev, 'scale_w').length, 1, st); assert.equal(w.f[1].hp < 100, true); }
});
// สิ่งที่หยุดการเด้ง: คานข้างที่เพิ่งดีดพัก REST tick, คนโดนดีดลงมานอนแล้วลุกแบบแตะไม่ได้, และสายคานหมดอายุ
test('เด้งกันไม่รู้จบไม่ได้: ฝ่ายหนึ่งโดดรัว หรือโดดรัวทั้งคู่ ทุกคนได้ยืนพื้นเองเสมอ', () => {
  const mash = i => ({ jump: i % 3 === 0 }), smash = i => ({ jump: i % 40 === 0, atk: i % 40 === 14 }), stand = () => ({});
  for (const [name, A, B] of [['เราโดดรัว', mash, stand], ['เขาโดดรัว', stand, mash], ['โดดรัวทั้งคู่', mash, mash], ['ทิ้งตัวรัว', smash, stand], ['ทิ้งตัวรัว เขาโดดหนี', smash, mash]]) for (const gap of [2, 4, 7]) {
    const w = link(world(gap)); w.practice = true; const last = [-999, -999], air = [0, 0], most = [0, 0]; for (let i = 0; i < 900; i++) { if (w.f[0].k.t < 5) link(w); /* สายไม่มีวันหมด ร้ายกว่าของจริง */ for (const e of step(w, [{ ...NONE, ...A(i) }, { ...NONE, ...B(i) }])) if (e.type === 'scale.hop' || e.type === 'scale.flip') { assert.ok(i - last[e.to] >= REST, `${name} ${gap}: ดีดซ้ำใน ${i - last[e.to]} tick`); last[e.to] = i; }
      w.f.forEach((f, j) => { const own = (j ? B : A) !== stand; air[j] = f.y > .05 && !own ? air[j] + 1 : 0; most[j] = Math.max(most[j], air[j]); }); }
    assert.ok(Math.max(...most) < 75, `${name} ${gap}: ลอยนานสุด ${most}`);
  }
});
test('คนที่โดนดีดได้ยืนตั้งตัวก่อนโดนดีดอีก: ในสายเส้นเดียวไม่เกินห้าครั้ง และกันได้', () => {
  const w = link(world(4)), ev = run(w, ROPE + 60, i => ({ jump: i % 3 === 0 })); assert.ok(of(ev, 'scale.hop').length + of(ev, 'scale.flip').length <= 5); assert.equal(w.f[0].k.by, -1);
  const g = link(world(4)), e2 = run(g, ROPE, i => ({ jump: i % 3 === 0 }), () => ({ guard: true })); assert.equal(of(e2, 'scale.hop').length + of(e2, 'scale.flip').length, 0);
});
// โยงติดแล้วกระทืบต่อทันทีเร็วสุด คนโดนต้องยังโดดหนีทันหลังเห็นเท้ายก 0.3 วินาที
test('โยงแล้วกระทืบต่อทันที เห็นแล้วกดโดดช้า 18 tick ยังหนีทัน ไม่กดเลยโดนเต็ม', () => {
  for (const gap of [1.6, 2.2, 3, 4]) for (const see of [15, 18, 0]) { const w = world(gap), ev = []; let up = -1, tied = 0;
    for (let i = 0; i < 160; i++) { const f = w.f[0]; if (up < 0 && f.st === 'atk' && f.move === 'scale_t') up = i; if (up < 0 && f.k.t) tied = 1;
      ev.push(...step(w, [{ ...NONE, skill: i === 0 || tied && up < 0 }, { ...NONE, jump: see > 0 && up >= 0 && i === up + see }])); if (up >= 0 && i > up + 40) break; }
    assert.ok(up > 0, 'ต้องได้กระทืบ'); assert.equal(hits(ev, 'scale_t2').length, see ? 0 : 1, `ห่าง ${gap} เห็นช้า ${see}`); }
});
const wear = (w, i, k, s = 0) => { w.drop = { s: 1, n: 0, on: [], fx: [{ k, by: i, t: 200, s, hits: [] }], song: null }; return w; };
test('ระฆังกับซาลาเปา: หนักเกินคาน ไม่ลอย   คนพองลงพื้นแล้วอีกข้างโดนเต็มแรง   ท่าหนักจบฤทธิ์', () => {
  for (const k of ['bell', 'bun']) { const w = wear(link(world(4)), 1, k), ev = run(w, 60, tap('jump')); assert.equal(of(ev, 'scale.brace').length, 1, k); assert.equal(of(ev, 'scale.hop').length, 0); assert.ok(w.f[1].y < .05); }
  const fat = wear(link(world(4)), 1, 'bun'), a = run(fat, 60, undefined, tap('jump')); assert.equal(of(a, 'scale.flip').filter(e => e.own).length, 1);
  const bell = wear(link(world(4)), 1, 'bell'), b = run(bell, 40, tap('skill')); assert.equal(hits(b, 'scale_t2').length, 1); assert.ok(!bell.drop.fx.some(e => e.k === 'bell'));
  for (const key of ['hold', 'jump', 'ult']) { const w = wear(link(world(3)), 1, 'bun'); w.f[0].ult = 100; run(w, 130, i => key === 'hold' ? { skill: i === 0, skillHeld: i < 60 } : key === 'jump' ? { jump: i === 0, skill: i === 14 } : { ult: i === 0 }); assert.ok(!w.drop.fx.some(e => e.k === 'bun'), key); assert.ok(w.f.every(f => Number.isFinite(f.x + f.y + f.z)) && w.f[1].st !== 'air', key + w.f[1].st); }
  const tray = wear(world(3.4), 1, 'bell'), c = run(tray, 60, tap('skill')); assert.equal(of(c, 'scale.tie').length, 0);
});
test('โดดหนึ่งครั้งดีดได้หนึ่งครั้ง ไม่เด้งกันไม่รู้จบ', () => { const ev = run(link(world(4)), 300, tap('jump')); assert.equal(of(ev, 'scale.hop').length, 1); assert.equal(of(ev, 'scale.thud').length, 1); });
test('โดนดีดตอนยืนเฉยๆ ไม่เจ็บ และยังออกท่ากลางอากาศได้', () => { const w = link(world(4)), ev = run(w, 90, tap('jump'), i => ({ atk: i === 58 })); assert.equal(w.f[1].hp, 100); assert.ok(of(ev, 'swing').some(e => e.id === 1)); });
test('โดนดีดตอนกำลังออกท่า ตีลังกา   ทั้งสองฝ่าย เจ้าของเจ็บด้วย', () => {
  const a = link(world(4)), x = run(a, 60, tap('jump'), tap('skill', 32)); assert.equal(hits(x, 'scale_w').length, 1); assert.ok(a.f[1].hp < 100);
  const b = link(world(4)), y = run(b, 60, tap('ult', 26), i => ({ jump: i === 0 })); void y; const c = link(world(4)), z = run(c, 60, tap('atk', 36), tap('jump')); assert.equal(of(z, 'scale.flip').filter(e => e.own).length, 1); assert.equal(c.f[0].hp, 98); assert.equal(c.f[0].st, 'air');
});
test('ยกการ์ดยันคานไว้ได้   ลอยอยู่ก็ไม่โดน', () => {
  const w = link(world(4)), a = run(w, 60, tap('jump'), () => ({ guard: true })); assert.equal(of(a, 'scale.brace').length, 1); assert.equal(of(a, 'scale.hop').length, 0); assert.equal(w.f[1].hp, 100);
  const b = run(link(world(4)), 60, tap('jump'), tap('jump', 20)); assert.equal(of(b, 'scale.hop').filter(e => !e.own).length, 0);
});
test('กระทืบคาน: ดีดคนที่โยงจากไกลแค่ไหนก็ถึง ทะลุการ์ด   กระโดดทันแล้ววืด', () => {
  for (const guard of [false, true]) { const w = link(world(9)), ev = run(w, 60, tap('skill'), () => ({ guard })); assert.equal(hits(ev, 'scale_t2').length, 1); assert.ok(w.f[1].hp <= (guard ? 97 : 95), String(w.f[1].hp)); }
  const v = link(world(9)), b = run(v, 60, tap('skill'), tap('jump', 14)); assert.equal(hits(b, 'scale_t2').length, 0); assert.equal(of(b, 'scale.stomp')[0].ok, 0);
});
test('กดคานค้าง: ยิ่งค้างยิ่งสูงยิ่งเจ็บ คุมเขาไว้ไม่เกินหนึ่งวินาที   เราโดนตี เขาหลุด', () => {
  const go = n => { const w = link(world(4)); let top = 0, up = 0; const ev = []; for (let i = 0; i < 130; i++) { ev.push(...step(w, [{ ...NONE, skill: i === 0, skillHeld: i < n }, NONE]).map(e => ({ ...e, at: i }))); if (w.f[0].k.h.by === 1) { up++; top = Math.max(top, w.f[1].y); } } return { w, ev, top, up }; };
  const a = go(34), b = go(120); assert.equal(of(a.ev, 'scale.lift').length, 1); assert.equal(of(b.ev, 'scale.drop').length, 1); assert.ok(b.top > a.top + .3 && b.top <= HIGH + .2, `${a.top} ${b.top}`); assert.ok(b.w.f[1].hp < a.w.f[1].hp); assert.ok(b.up <= 60, 'คุมไว้ ' + b.up);
  const w = link(world(4, ['scale', 'glove', 'glove'])); put(w, 2, -3.2, 0, { face: Math.PI / 2 }); const ev = run(w, 90, i => ({ skill: i === 0, skillHeld: true }), undefined, tap('atk', 26)); assert.ok(of(ev, 'scale.lift').length); assert.equal(of(ev, 'scale.drop').length, 0); assert.equal(w.f[0].k.h.by, -1);
});
test('แลกฟ้า: เราลงพื้น เขาขึ้นไปแทน แล้วเขาขยับต่อได้เอง   ไกลไปคว้าไม่ถึง', () => {
  const w = world(2.4), ev = run(w, 40, i => ({ jump: i === 0, skill: i === 14 })); assert.equal(of(ev, 'scale.trade').length, 1); assert.equal(of(ev, 'scale.traded').length, 1); const at = of(ev, 'scale.traded')[0].at, v = world(2.4); run(v, at + 1, i => ({ jump: i === 0, skill: i === 14 })); assert.ok(v.f[0].y < .1 && v.f[1].y > 1); assert.equal(v.f[1].st, 'jump');
  const far = run(world(6), 60, i => ({ jump: i === 0, skill: i === 14 })); assert.equal(of(far, 'scale.trade').length, 0); assert.equal(of(far, 'scale.miss').length, 1);
});
test('ข้ามคาน: ไปลงอีกฝั่งของเขา   โยงอยู่ลงพื้นแล้วดีดเขา', () => { const go = l => { const w = world(6); if (l) link(w); const ev = run(w, 70, i => ({ x: 1, run: true, skill: i === 16 })); return [w, ev]; }; const [w, a] = go(0); assert.equal(of(a, 'scale.vault').length, 1); assert.ok(w.f[0].x > w.f[1].x - 1); const [, b] = go(1); assert.ok(of(b, 'scale.hop').length + of(b, 'scale.flip').length + hits(b, 'scale_w').length > 0); });
test('รับลงจาน กับ คานค้ำฟ้า: สวนแล้วโยงคานให้   ท่าหนักต้องใช้อันหลัง', () => {
  const a = world(1.5), x = run(a, 60, i => ({ guard: i === 3, atk: i === 3 }), tap('atk')); assert.equal(of(x, 'parry').length, 1); assert.equal(hits(x, 'scale_g2').length, 1); assert.equal(a.f[0].k.by, 1);
  const go = key => { const w = world(1.7), from = MOVES[ITEMS.glove.slots.skill].from; return run(w, 90, i => ({ guard: i === from - 6, [key]: i === from - 6 }), tap('skill')); }; assert.equal(of(go('atk'), 'parry').length, 0); assert.equal(of(go('skill'), 'parry').length, 1); assert.equal(of(go('skill'), 'scale.flat').length, 1);
});
const palm = (w, n = 0) => { Object.assign(w.f[0].k.g, { s: 1, t: n, x: w.f[1].x, z: w.f[1].z, u: w.f[0].x, v: w.f[0].z }); w.f[0].k.g.hits = []; return w; };
test('ผู้แบกฟ้า: อยู่ในวงโดนยกแล้วทุ่ม คุมไว้ราวครึ่งวินาที   ออกทันแล้วมือดีดเจ้าของ', () => {
  const w = palm(world(4)), a = run(w, UP + 30); assert.equal(hits(a, 'scale_u1').length, 1); assert.equal(hits(a, 'scale_u2').length, 1); assert.ok(UP - GRAB <= 60); assert.equal(w.f[0].hp, 100); assert.equal(w.f[0].k.g.s, 0);
  const v = palm(world(4)), b = run(v, UP + 30, undefined, i => ({ z: i > 16 ? 1 : 0, run: true })); assert.equal(hits(b, 'scale_u1').length, 0); assert.equal(of(b, 'scale.close')[0].own, 1); assert.equal(v.f[0].hp, 98); assert.ok(Math.hypot(v.f[1].x - 2, v.f[1].z) > PALM);
  const u = palm(world(4)), c = run(u, UP + 30, i => ({ z: i > 16 ? -1 : 0, run: true }), i => ({ z: i > 16 ? 1 : 0, run: true })); assert.equal(of(c, 'scale.close')[0].own, 0); assert.equal(u.f[0].hp, 100);
});
test('ท่าไม้ตายเตือนก่อนมือหุบอย่างน้อย 0.6 วินาที', () => { const w = world(4); w.f[0].ult = 100; const ev = run(w, 160, tap('ult')); assert.ok(of(ev, 'scale.close')[0].at - of(ev, 'scale.giant')[0].at >= 36); assert.equal(hits(ev, 'scale_u2').length, 1); });
test('คนหนึ่งร่วงขอบ อีกคนเหินขึ้นฟ้าไม่เจ็บ', () => { const w = link(world(4)); put(w, 1, w.R + .6, 0, { y: -.2 }); const ev = run(w, 30); assert.ok(of(ev, 'scale.fly').length <= 1); assert.equal(w.f[0].hp, 100); if (of(ev, 'scale.fly').length) assert.equal(of(ev, 'scale.fly')[0].to, 0); });
const four = ['scale', 'glove', 'amp', 'umb'];
test('สี่คน: คนที่โยงออกไปแล้วคานหลุด   เจ้าของออก ไม่มีใครค้างกลางอากาศ', () => {
  const w = link(world(4, four), 2); w.f[2].out = true; run(w, 2); assert.equal(w.f[0].k.by, -1);
  const v = palm(world(4, four), GRAB - 1); run(v, 8); assert.deepEqual(v.f[0].k.g.hits, [1]); put(v, 0, 0, v.R + 2, { y: -8, st: 'fall', ledge: 1 }); run(v, 90); assert.ok(v.f[0].out); assert.ok(v.f[1].y < .1);
});
test('สี่คน: ฝ่ามือยกทุกคนในวง   กระทืบดีดคนที่โยงกับคนที่ยืนชิดเขา', () => {
  const w = palm(world(4, four)); put(w, 2, 2.5, .4); put(w, 3, -5, 4); const a = run(w, UP + 5); assert.deepEqual(hits(a, 'scale_u2').map(e => e.to).sort(), [1, 2]);
  const v = link(world(4, four)); put(v, 2, 2.7, .3); put(v, 3, -5, 4); const b = run(v, 40, tap('skill')); assert.deepEqual([hits(b, 'scale_t2').length, hits(b, 'scale_w').length], [1, 1]);
});
test('สี่คนเล่นจริงหลายตา: ไม่ค้าง ค่าไม่เพี้ยน เริ่มใหม่ได้ผลเดิม', () => {
  let ko = 0; for (const items of [['scale', 'scale', 'scale', 'scale'], ['scale', 'hook', 'bus', 'scale'], ['soul', 'scale', 'umb', 'seal']]) for (let s = 1; s <= 3; s++) {
    const go = () => { const w = createWorld({ items, seed: s * 31 }), b = items.map(newBrain); for (let t = 0; t < 6000 && w.phase !== 'over'; t++) { step(w, items.map((_, i) => think(w, i, b[i], 'hard'))); for (const f of w.f) { assert.ok([f.x, f.y, f.z, f.hp].every(Number.isFinite)); if (f.item === 'scale') assert.ok(f.k.by !== f.id && f.k.g.hits.length <= 3 && f.k.t >= 0); } } return w; };
    const a = go(); assert.deepEqual(structuredClone(go().f), structuredClone(a.f)); if (a.phase === 'over') ko++;
  } assert.ok(ko === 9, 'จบยกได้จริง ' + ko);
});
// ---------- เล่นกับเพื่อน ----------
const same = (a, b) => typeof a === 'number' && typeof b === 'number' ? Math.abs(a - b) < .05 : typeof a !== 'object' || !a || !b ? a === b : Object.keys(a).length === Object.keys(b).length && Object.keys(a).every(k => same(a[k], b[k]));
test('สลับที่นั่งแล้วผลเหมือนเดิม ทั้งถือข้างเดียวและสองข้าง', () => {
  let all = 0, off = 0, tied = 0; const why = {};
  for (const items of [['scale', 'glove'], ['scale', 'scale'], ['hook', 'scale']]) for (let s = 1; s <= 3; s++) {
    const a = createWorld({ items, seed: s * 17 }), b = [newBrain(), newBrain()]; for (const f of a.f) f.ult = 100;
    for (let t = 0; t < 2400 && a.phase !== 'over'; t++) { const q = structuredClone([think(a, 0, b[0], 'hard'), think(a, 1, b[1], 'hard')]), m = flipWorld(a); step(a, structuredClone(q)); step(m, structuredClone([q[1], q[0]])); const y = flipWorld(m); all++; for (const i of [0, 1]) for (const k of ['k', 'st', 'hp', 'move']) if (!same(y.f[i][k], a.f[i][k])) { off++; why[items + k] = (why[items + k] || 0) + 1; break; } if (a.f.some(f => f.item === 'scale' && f.k.t)) tied++; }
  } assert.ok(tied > 200, 'ต้องได้ลองตอนโยงอยู่ ' + tied); assert.ok(off < all * .003, `ต่าง ${off}/${all} ${JSON.stringify(why)}`);
});
test('ย้อนเวลาแล้วได้ผลเดิม', () => {
  let tied = 0; for (const items of [['scale', 'scale'], ['glove', 'scale'], ['scale', 'kite']]) {
    const w = createWorld({ items, seed: 9 }), b = [newBrain(), newBrain()], log = []; for (let t = 0; t < 2600; t++) { const q = structuredClone([think(w, 0, b[0], 'hard'), think(w, 1, b[1], 'hard')]); log.push(q); step(w, q); }
    const a = createWorld({ items, seed: 9 }); let c = createWorld({ items, seed: 9 }); log.forEach((q, t) => { step(a, structuredClone(q)); if (t % 9 === 0) { const keep = JSON.parse(JSON.stringify(c)); for (let n = 0; n < 6; n++) step(c, structuredClone(log[Math.max(0, t - 1)])); c = keep; } step(c, structuredClone(q)); if (a.f.some(f => f.item === 'scale' && f.k.t)) tied++; assert.deepEqual(JSON.parse(JSON.stringify(c.f)), JSON.parse(JSON.stringify(a.f))); });
  } assert.ok(tied > 100, 'ต้องได้ลองตอนโยงอยู่ ' + tied);
});
test('บอตใช้ครบทุกท่า และไม้กระดกเกิดเกือบทุกยก   คู่ต่อสู้โดดดีดกลับเป็น', () => {
  const used = new Set(), n = {}; let rounds = 0; for (let s = 1; s <= 40; s++) { const w = createWorld({ items: ['scale', ['glove', 'umb', 'amp', 'cam'][s % 4]], seed: s * 77 }), b = [newBrain(), newBrain()]; for (let t = 0; t < 6000 && w.phase !== 'over'; t++) for (const e of step(w, [think(w, 0, b[0], 'hard'), think(w, 1, b[1], 'hard')])) { if (e.type === 'swing' && e.id === 0) used.add(e.move); if (e.type.startsWith('scale.')) { const q = e.type + (e.own ? '!' : ''); n[q] = (n[q] || 0) + 1; } } rounds++; }
  for (const id of ['scale_1', 'scale_2', 'scale_3', 'scale_s', 'scale_t', 'scale_h', 'scale_d', 'scale_r', 'scale_j', 'scale_x', 'scale_g', 'scale_g2', 'scale_k', 'scale_k2', 'scale_u']) assert.ok(used.has(id), 'บอตไม่ใช้ ' + id);
  const up = ((n['scale.flip'] || 0) + (n['scale.hop'] || 0)) / rounds, back = ((n['scale.flip!'] || 0) + (n['scale.hop!'] || 0)) / rounds; assert.ok(up > .7, 'ดีดเขา ' + up); assert.ok(back > .1, 'โดนดีดกลับ ' + back);
});
