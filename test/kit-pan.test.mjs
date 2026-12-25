// กติกาของกระทะเพลิง: เสิร์ฟตอนไข่สุกแค่ไหนได้ผลตอนนั้น โยนแล้วต้องวิ่งไปรับ คนโดนโยนเหยียบกลับได้ ไหม้แล้วลวกมือตัวเอง
import test from 'node:test'; import assert from 'node:assert/strict'; import { bite } from '../js/pace.js';
import PAN, { RAW, GOLD, END, DROP, WET, SIZZ, stage } from '../js/kits/pan.js'; import { createWorld, step, MOVES, NONE } from '../js/sim.js'; import { think, newBrain } from '../js/bot.js'; import { flipWorld } from '../js/net.js';
const world = (gap = 2, cook = 0, items = ['pan', 'glove']) => { const w = createWorld({ items, mana: false, seed: 5 }); w.phase = 'fight'; w.f.forEach((f, i) => Object.assign(f, { x: (i ? 1 : -1) * gap / 2, z: i > 1 ? (i - 1) * 4 : 0, y: 0, st: 'idle', t: 0, inv: 0, face: i ? -Math.PI / 2 : Math.PI / 2 })); if (w.f[0].k) w.f[0].k.t = cook; return w; };
const run = (w, n, ...P) => { const out = []; for (let i = 0; i < n; i++) for (const e of step(w, w.f.map((f, j) => ({ ...NONE, ...P[j]?.(i, w) })))) out.push({ ...e, at: i }); return out; };
const of = (ev, type) => ev.filter(e => e.type === type), hits = (ev, move) => ev.filter(e => e.type === 'hit' && e.move === move), tap = (key, at = 0) => i => ({ [key]: i === at });
// คนถือกระทะ: ตักแล้ววิ่งตามคนที่ลอย กดรับตอนใกล้ถึง
const chef = (press = 1, me = 0) => (i, w) => { const f = w.f[me], o = w.f.find(q => q.id === f.k.by); if (!o) return { skill: i === 0 }; const x = o.x - f.x, z = o.z - f.z, l = Math.hypot(x, z) || 1; return { x: x / Math.max(1, l), z: z / Math.max(1, l), atk: !!press && o.vy < 0 && o.y < 1.6 && !f.buf.atk }; };
const gold = RAW + 10, burnt = RAW + GOLD + 10;

test('ไข่สุกเอง ดิบ สุกพอดี ไหม้ แล้วลวกมือ', () => {
  const w = world(9), ev = run(w, END + 4); assert.deepEqual(of(ev, 'pan.cook').map(e => e.n), [1, 2]); assert.equal(of(ev, 'pan.ouch').length, 1); assert.equal(w.f[0].hp, 100 - 2 * bite(w)); assert.equal(stage(w.f[0].k), 0);
});
test('ปุ่มสกิลปุ่มเดียวได้สามท่าตามไข่', () => { for (const [t, id] of [[0, 'pan_e'], [gold, 'pan_t'], [burnt, 'pan_b']]) assert.equal(run(world(1.8, t), 3, tap('skill')).find(e => e.type === 'swing').move, id); });
test('กดค้างเร่งไฟ ปล่อยตอนสุกพอดีได้ตักโยน ค้างนานไปลวกมือ', () => {
  const w = world(1.8), ev = run(w, 90, i => ({ skill: i === 0, skillHeld: i < 40 })); assert.equal(hits(ev, 'pan_t').length, 1);
  assert.equal(of(run(world(6), 120, i => ({ skill: i === 0, skillHeld: true })), 'pan.ouch').length, 1);
});
test('ตักโยนแล้วรับทัน = โดนสองจังหวะ กดเร็วไปคว้าลม ไม่กดก็ไม่ได้อะไร', () => {
  const a = run(world(1.6, gold), 110, chef()); assert.equal(hits(a, 'pan_t').length, 1); assert.equal(of(a, 'pan.catch').length, 1); assert.equal(hits(a, 'pan_f').length, 1);
  const b = run(world(1.6, gold), 110, (i, w) => ({ ...chef(0)(i, w), atk: w.f[1].y > 2.2 && w.f[1].vy < 0 })); assert.equal(of(b, 'pan.catch').length, 0); assert.ok(b.some(e => e.type === 'swing' && e.move === 'pan_w'));
  assert.equal(hits(run(world(1.6, gold), 110, chef(0)), 'pan_f').length, 0);
});
test('คนโดนโยน: เห็นป้ายแล้วกดทีเดียวใน 0.3 วิ เหยียบกลับได้ กดรัวไม่ได้ผล', () => {
  let at = -1; const once = (i, w) => { if (w.f[0].move === 'pan_c' && at < 0) at = i; return { atk: at >= 0 && i === at + 18 }; };
  const w = world(1.6, gold), a = run(w, 110, chef(), once); assert.equal(of(a, 'pan.stomp').length, 1); assert.equal(hits(a, 'pan_st')[0].id, 1); assert.equal(hits(a, 'pan_f').length, 0); assert.ok(w.f[0].hp < 100);
  const m = run(world(1.6, gold), 110, chef(), i => ({ atk: i > 24 && i % 7 === 0 })); assert.equal(of(m, 'pan.stomp').length, 0); assert.equal(of(m, 'pan.catch').length, 1);
});
test('ไหม้: แรงกว่า แต่จบท่าแล้วลวกมือ   โดนตีตอนไหม้ไฟลุกใส่มือ', () => {
  const w = world(1.8, burnt), ev = run(w, 60, tap('skill')); assert.equal(hits(ev, 'pan_b').length, 1); assert.equal(of(ev, 'pan.ouch').length, 1);
  const loss = t => { const x = world(1.3, t); run(x, 12, undefined, tap('atk')); return (100 - x.f[0].hp) / bite(x); }; assert.equal(loss(burnt) - loss(gold), 3);
});
test('คราบไข่: วิ่งเหยียบลื่น เดินข้ามได้ เจ้าของก็ลื่น แล้วหายเอง', () => {
  const go = (who, o) => { const w = world(6); w.f[0].k.p = [[who ? 1 : -1, 0, 20]]; const P = [undefined, undefined]; P[who] = () => ({ x: who ? -1 : 1, ...o }); return of(run(w, 70, ...P), 'pan.slip'); };
  assert.equal(go(1, { run: true }).length, 1); assert.equal(go(1, {}).length, 0); assert.equal(go(0, { run: true })[0].own, 1);
  const w = world(9); w.f[0].k.p = [[0, 0, WET - 3]]; run(w, 5); assert.equal(w.f[0].k.p.length, 0);
});
test('คราบไข่โดนไฟ: ฉ่าเตือนก่อนอย่างน้อย 0.5 วิ แล้วเด้ง   เดินออก โดด หรือกันไว้ก็รอด   เจ้าของไม่โดน', () => {
  const fan = i => ({ skill: i === 0, skillHeld: i < 70 }), go = (B, st) => { const w = world(2.2); w.f[0].k.p = [[1.1, 0, 20, 0]]; return run(w, 60, fan, B); };
  const a = go(), z = of(a, 'pan.sizz')[0], p = of(a, 'pan.pop')[0]; assert.ok(p.at - z.at >= 32 && p.at - z.at <= SIZZ + 1); assert.equal(hits(a, 'pan_p').length, 1); assert.equal(hits(a, 'pan_p')[0].to, 1);
  assert.equal(hits(go(i => i > z.at + 18 ? { x: 1, run: true } : {}), 'pan_p').length, 0); assert.equal(hits(go(i => ({ jump: i === z.at + 18 })), 'pan_p').length, 0); assert.equal(hits(go(i => ({ guard: i > z.at + 14 })), 'pan_p').filter(e => !e.blocked && e.dmg > 2).length, 0);
});
test('คราบไข่: กระทะร้อนตักผ่านก็ฉ่า กระทะไข่ดิบไม่ฉ่า และไม่ลื่นแล้วตอนกำลังฉ่า', () => {
  const go = t => { const w = world(6, t); w.f[0].k.p = [[-1.4, 0, 20, 0]]; return of(run(w, 60, tap('skill')), 'pan.sizz').length; }; assert.ok(go(gold) >= 1); assert.equal(go(0), 0);
  const w = world(6); w.f[0].k.p = [[1, 0, 20, 2]]; assert.equal(of(run(w, 24, undefined, () => ({ x: -1, run: true })), 'pan.slip').length, 0);
});
test('ไข่เด้งตอนเรายังเร่งไฟอยู่: วิ่งไปรับต่อได้เหมือนตักโยน', () => {
  const w = world(2.2); w.f[0].k.p = [[1.1, 0, 20, 0]]; let on = true; const ev = run(w, 130, (i, q) => { const f = q.f[0]; if (f.k.by >= 0) { on = false; return chef()(1, q); } return on ? { skill: i === 0, skillHeld: true } : {}; }); assert.equal(hits(ev, 'pan_p').length, 1); assert.equal(of(ev, 'pan.catch').length, 1);
});
test('โปรยพริก: จามครั้งแรก จมูกชินครั้งถัดไป', () => {
  const w = world(1.8), once = i => ({ jump: i === 0, skill: i === 9 }); assert.equal(hits(run(w, 60, once), 'pan_v').length, 1); Object.assign(w.f[0], { x: -.9, z: 0 }); Object.assign(w.f[1], { x: .9, z: 0, st: 'idle' }); const ev = run(w, 60, once); assert.equal(of(ev, 'pan.chili').length, 1); assert.equal(hits(ev, 'pan_v').length, 0);
});
test('อัลติ: ยืนเฉยโดนกระทะกับไข่ยักษ์ วิ่งออกทันไม่โดน', () => {
  const go = B => { const w = world(4); w.f[0].ult = 100; return run(w, 40 + DROP + 10, tap('ult'), B); }, a = go(); assert.equal(hits(a, 'pan_u1').length, 1); assert.equal(hits(a, 'pan_u2').length, 1);
  assert.equal(hits(go(i => ({ x: i > 18 ? .4 : 0, z: i > 18 ? 1 : 0, run: true })), 'pan_u2').length, 0);
});
test('ท่าหนักเตือนอย่างน้อย 17 และค้างไม่เกินหนึ่งวินาที', () => { for (const [id, m] of Object.entries(MOVES)) if (id.startsWith('pan_')) { if (m.kind === 'skill' && !m.parry && !m.sub && m.dmg) assert.ok(m.from >= 17, id); assert.ok((m.stun || 0) <= 60, id); } });
test('จุดอ่อนที่บอกคนเล่นมีสามข้อ และชี้ไปที่ท่าจริง', () => { assert.equal(PAN.weak.length, 3); for (const q of PAN.weak) { assert.ok(q.text.length <= 70, q.text); for (const id of q.on || []) assert.ok(MOVES[id], id); } });

// ---------- สี่คน ----------
test('สี่คน: ใครเข้ามาใกล้กว่าก็ไม่แย่งที่คนในกระทะ คนที่สามไม่โดนรับแทน', () => {
  const w = world(1.6, gold, ['pan', 'glove', 'umb', 'amp']); Object.assign(w.f[2], { x: 5, z: 6 }); Object.assign(w.f[3], { x: 6, z: 5 }); const seen = new Set(), ev = run(w, 110, (i, q) => { if (i === 40) Object.assign(q.f[2], { x: q.f[0].x - .5, z: q.f[0].z + .4 }); if (q.f[0].k.by >= 0) seen.add(q.f[0].k.by); return chef()(i, q); });
  assert.deepEqual([...seen], [1]); assert.equal(hits(ev, 'pan_f').length, 1); assert.equal(hits(ev, 'pan_f')[0].to, 1);
});
test('สี่คน: คนในกระทะออกจากสนามกลางอากาศ เจ้าของเลิกรับเอง', () => {
  const w = world(1.6, gold, ['pan', 'glove', 'umb', 'amp']); run(w, 40, chef(0)); assert.equal(w.f[0].k.by, 1); w.f[1].out = true; const ev = run(w, 40, tap('atk', 3)); assert.equal(w.f[0].k.by, -1); assert.equal(of(ev, 'pan.catch').length, 0); assert.notEqual(w.f[0].move === 'pan_c' && w.f[0].st === 'atk', true);
});
test('สี่คน: คนที่สามตีเจ้าของกระทะระหว่างรอรับ คนที่ลอยรอดไป', () => {
  const w = world(1.6, gold, ['pan', 'glove', 'glove', 'amp']); run(w, 34, chef(0)); Object.assign(w.f[2], { x: w.f[0].x - 1.1, z: w.f[0].z, face: Math.PI / 2, st: 'idle', t: 0 }); const ev = run(w, 60, chef(), undefined, tap('atk')); assert.ok(ev.some(e => e.type === 'hit' && e.id === 2 && e.to === 0)); assert.equal(w.f[0].k.by, -1); assert.equal(of(ev, 'pan.catch').length, 0);
});
test('สี่คน: กระทะยักษ์ตามคนเดิม และคนเดิมหายไปไข่ก็ยังตกที่เดิม', () => {
  const w = world(4, 0, ['pan', 'glove', 'umb', 'amp']); w.f[0].ult = 100; run(w, 35, tap('ult')); assert.equal(w.f[0].k.g.by, 1); w.f[1].out = true; Object.assign(w.f[2], { x: -1.6, z: .5 }); const { x, z } = w.f[0].k.g, e = of(run(w, DROP + 4), 'pan.egg')[0]; assert.ok(Math.hypot(e.x - x, e.z - z) < .01);
});
test('สี่คนเล่นจริงหลายตา: ไม่ค้าง ค่าไม่เพี้ยน เริ่มใหม่ได้ผลเดิม', () => {
  let ko = 0; for (const items of [['pan', 'pan', 'pan', 'pan'], ['pan', 'hook', 'flip', 'pan'], ['soul', 'pan', 'umb', 'seal']]) for (let s = 1; s <= 3; s++) {
    const go = () => { const w = createWorld({ items, seed: s * 31 }), b = items.map(newBrain); for (let t = 0; t < 9000 && w.phase !== 'over'; t++) { step(w, items.map((_, i) => think(w, i, b[i], 'hard'))); for (const f of w.f) { assert.ok([f.x, f.y, f.z, f.hp].every(Number.isFinite)); if (f.item === 'pan') { assert.ok(f.k.by >= -1 && f.k.by < 4 && f.k.by !== f.id); assert.ok(f.k.p.length <= 2 && f.k.t <= END + 3); } } } return w; };
    const a = go(); assert.deepEqual(structuredClone(go().f), structuredClone(a.f)); if (a.phase === 'over') ko++;
  } assert.ok(ko >= 7, 'จบยกได้จริง ' + ko);
});
// ---------- เล่นกับเพื่อน ----------
const same = (a, b) => typeof a === 'number' && typeof b === 'number' ? Math.abs(a - b) < .05 : typeof a !== 'object' || !a || !b ? a === b : Object.keys(a).length === Object.keys(b).length && Object.keys(a).every(k => same(a[k], b[k]));
test('สลับที่นั่งแล้วผลเหมือนเดิม ทั้งถือข้างเดียวและสองข้าง', () => {
  let all = 0, off = 0, air = 0;
  for (const items of [['pan', 'glove'], ['pan', 'pan'], ['hook', 'pan']]) for (let s = 1; s <= 3; s++) {
    const a = createWorld({ items, seed: s * 17 }), b = [newBrain(), newBrain()]; for (const f of a.f) f.ult = 100; // เทียบทีละ tick เหมือน net.test เพราะแกนเกมเองหันหน้าต่างกันนิดเดียวตามลำดับ
    for (let t = 0; t < 2400 && a.phase !== 'over'; t++) { const q = structuredClone([think(a, 0, b[0], 'hard'), think(a, 1, b[1], 'hard')]), m = flipWorld(a); step(a, structuredClone(q)); step(m, structuredClone([q[1], q[0]])); const y = flipWorld(m); all++; for (const i of [0, 1]) for (const k of ['k', 'st', 'hp', 'move']) if (!same(y.f[i][k], a.f[i][k])) { off++; break; } if (a.f.some(f => f.k?.by >= 0)) air++; }
  }
  assert.ok(air > 50, 'ต้องได้ลองตอนมีคนอยู่ในกระทะ'); assert.ok(off < all * .003, `ต่าง ${off}/${all}`);
});
test('ย้อนเวลาแล้วได้ผลเดิม', () => {
  let air = 0;
  for (const items of [['pan', 'pan'], ['glove', 'pan'], ['pan', 'kite']]) {
    const w = createWorld({ items, seed: 9 }), b = [newBrain(), newBrain()], log = []; for (let t = 0; t < 1500; t++) { const q = structuredClone([think(w, 0, b[0], 'hard'), think(w, 1, b[1], 'hard')]); log.push(q); step(w, q); }
    const a = createWorld({ items, seed: 9 }); let c = createWorld({ items, seed: 9 }); log.forEach((q, t) => { step(a, structuredClone(q)); if (t % 9 === 0) { const keep = JSON.parse(JSON.stringify(c)); for (let n = 0; n < 6; n++) step(c, structuredClone(log[Math.max(0, t - 1)])); c = keep; } step(c, structuredClone(q)); if (a.f.some(f => f.k?.by >= 0)) air++; assert.deepEqual(JSON.parse(JSON.stringify(c.f)), JSON.parse(JSON.stringify(a.f)), 'tick ' + t); });
  } assert.ok(air > 50, 'ต้องได้ลองตอนมีคนอยู่ในกระทะด้วย');
});
test('บอตใช้ครบทุกท่า และมุกหลักเกิดเกือบทุกยก', () => {
  const used = new Set(), n = {}; let rounds = 0; for (let s = 1; s <= 24; s++) { const w = createWorld({ items: ['pan', ['glove', 'umb', 'amp', 'cam'][s % 4]], seed: s * 77 }), b = [newBrain(), newBrain()]; for (let t = 0; t < 6000 && w.phase !== 'over'; t++) for (const e of step(w, [think(w, 0, b[0], 'hard'), think(w, 1, b[1], 'hard')])) { if (e.type === 'swing' && e.id === 0) used.add(e.move); if (e.type.startsWith('pan.')) n[e.type] = (n[e.type] || 0) + 1; } rounds++; }
  for (const id of ['pan_1', 'pan_2', 'pan_3', 'pan_e', 'pan_t', 'pan_b', 'pan_h', 'pan_c', 'pan_f', 'pan_d', 'pan_r', 'pan_j', 'pan_v', 'pan_g', 'pan_g2', 'pan_k', 'pan_k2', 'pan_ow', 'pan_u']) assert.ok(used.has(id), 'บอตไม่ใช้ ' + id);
  assert.ok((n['pan.ouch'] + n['pan.flare']) / rounds > 1.2); assert.ok(n['pan.catch'] / rounds > .5);
});
test('ตะลุมบอน: บอตวิ่งเข้าหาแล้วมีคนขวางหน้า ใช้หมุนตัวหรือไถตัก แต่ไม่ทำตอนใกล้ตกขอบ', async () => {
  const { KITS } = await import('../js/kits/index.js'), chance = KITS.pan.bot.chance, w = createWorld({ items: ['pan', 'umb', 'glove'], seed: 3, mana: true }); w.phase = 'fight';
  const at = (x, z, mp) => { w.f.forEach((f, i) => Object.assign(f, { x: [x, x + 2, x + 2][i], z: z + [0, 0, .8][i], st: 'idle', mp })); w.f[0].st = 'run'; w.f[0].face = Math.PI / 2; const q = {}; return [chance({ w, me: w.f[0], q, b: { eye: 1 }, R: () => 0 }), q]; };
  assert.ok(at(0, 0, 3000)[1].skill); assert.ok(at(0, 0, 0)[1].atk); assert.equal(at(w.R - 2, 0, 3000)[0], false);
});
