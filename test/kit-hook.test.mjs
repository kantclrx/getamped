// กติกาของโซ่ล่ามคู่: ล่ามแล้วซวยได้ทั้งสองคน ตาป้าวาวกดกันหลุด วิ่งให้โซ่ตึงได้ ใครตกอีกคนโดนลาก
import test from 'node:test'; import assert from 'node:assert/strict';
import HOOK_KIT, { LINK, LEN, SHINE, HANG } from '../js/kits/hook.js'; import { createWorld, step, nextRound, matchOver, MOVES, NONE } from '../js/sim.js'; import { think, newBrain } from '../js/bot.js';
const world = (gap = 2, items = ['hook', 'glove']) => { const w = createWorld({ items, mana: false, seed: 5 }); w.phase = 'fight'; w.f.forEach((f, i) => Object.assign(f, { x: (i ? 1 : -1) * gap / 2, z: 0, y: 0, st: 'idle', t: 0, inv: 0, face: i ? -Math.PI / 2 : Math.PI / 2 })); return w; };
const linked = (gap = 2, items, own = 0) => { const w = world(gap, items); Object.assign(w.f[own].k, { on: 1, t: LINK, len: LEN }); return w; };
const run = (w, n, A = () => ({}), B = () => ({})) => { const out = []; for (let i = 0; i < n; i++) for (const e of step(w, [{ ...NONE, ...A(i, w) }, { ...NONE, ...B(i, w) }])) out.push({ ...e, at: i }); return out; };
const of = (ev, type) => ev.filter(e => e.type === 'hook.' + type), hits = (ev, move) => ev.filter(e => e.type === 'hit' && e.move === move), tap = (key, at = 0) => i => ({ [key]: i === at });
const wink = k => k.sh > 0 && k.sh < SHINE - 3, onWink = (i, w) => ({ guard: wink(w.f[0].k) });
// คนหนึ่งตกขอบ อีกคนยืนใกล้ขอบ
const over = (who, ledge = 1) => { const w = linked(2), f = w.f[who], o = w.f[1 - who]; Object.assign(f, { x: w.R + .4, z: 0, y: .1, st: 'air', t: 0, vx: 3, ledge }); Object.assign(o, { x: w.R - 2.1, z: 0 }); return w; };

test('ปาโดนแล้วล่ามติด และดึงเข้าหากัน', () => { const w = world(4), ev = run(w, 60, tap('skill')); assert.equal(of(ev, 'latch').length, 1); assert.equal(w.f[0].k.on, 1); assert.ok(w.f[1].x - w.f[0].x < 3.1); });
test('เขากันลูกปา: เจ้าของลอยไปหาเขาแทน', () => { const w = world(4), ev = run(w, 60, tap('skill'), () => ({ guard: true })), move = [w.f[0].x + 2, 2 - w.f[1].x]; assert.equal(of(ev, 'back').length, 1); assert.ok(move[0] > move[1] + .5, String(move)); });
test('ปาพลาด: กุญแจกัดพื้นแล้วล่ามเจ้าของ เดินไกลเกินโซ่ไม่ได้ หลุดเองทีหลัง', () => {
  const w = world(4); let jump = 0, px = w.f[0].x; const ev = run(w, 60, i => { jump = Math.max(jump, Math.abs(w.f[0].x - px)); px = w.f[0].x; return { skill: i === 0 }; }, i => ({ z: i > 12 && i < 45 ? 1 : 0, run: true })); assert.equal(of(ev, 'floor').length, 1); assert.ok(jump < .3, 'ต้องค่อยๆ โดนลาก ไม่ใช่วาบไป ' + jump); assert.equal(w.f[0].k.on, 2);
  run(w, 30, () => ({ x: -1 })); assert.ok(Math.hypot(w.f[0].x - w.f[0].k.x, w.f[0].z - w.f[0].k.z) < LEN + .1); run(w, 60); assert.equal(w.f[0].k.on, 0);
});
test('ปาซ้ำเร็วไปป้ามึน งับไม่ติด พักแล้วค่อยงับได้อีก', () => { const w = world(2.2); w.f[0].k.dz = 60; const ev = run(w, 50, tap('skill')); assert.equal(of(ev, 'dizzy').length, 1); assert.equal(of(ev, 'latch').length, 0); assert.equal(hits(ev, 'hook_sm').length, 1); const x = world(2.2); run(x, 200); assert.equal(of(run(x, 50, tap('skill')), 'latch').length, 1); });
test('กระชาก: เขาลอยมาหา ถ้ายันกันไว้เราลอยไปหา ถ้ากดกันตอนตาวาวโซ่หลุดไปงับขาเจ้าของ', () => {
  const a = linked(2.8), e1 = run(a, 50, tap('skill')); assert.equal(hits(e1, 'hook_yb').length, 1); assert.ok(1.4 - a.f[1].x > a.f[0].x + 1.4);
  const b = linked(2.8), e2 = run(b, 50, tap('skill'), () => ({ guard: true })); assert.equal(hits(e2, 'hook_yb').length, 0); assert.equal(of(e2, 'back').length, 1); assert.ok(b.f[0].x > -.9);
  const c = linked(2.8), e3 = run(c, 50, tap('skill'), onWink); assert.equal(of(e3, 'cut').length, 1); assert.equal(c.f[0].k.on, 0); assert.ok(c.f[0].k.d > 0); assert.equal(e3.filter(e => e.type === 'hit' && e.to === 1).length, 0);
});
test('ตาวาวเปิดให้กดทันอย่างน้อย 14 tick ก่อนโดนทุกท่าหนัก', () => { for (const [name, A] of [['yank', tap('skill')], ['spin', i => ({ skill: i === 0, skillHeld: true })], ['drag', i => ({ x: i < 60 ? -1 : 0, run: true, skill: i === 12 })]]) { const w = linked(name === 'drag' ? 1.6 : 2.8), ev = run(w, 70, A), s = of(ev, 'shine')[0], h = ev.find(e => e.type === 'hook.' + name || e.type === 'hit' && e.to === 1 && e.at > (s?.at ?? 0)); assert.ok(s && h && h.at - s.at >= 14, name + ' ' + s?.at + ' ' + h?.at); } });
test('เหวี่ยงคู่: ปกติเขาปลิว ถ้าเขากันค้าง เจ้าของปลิวเอง และโดนเหวี่ยงไม่เกินหนึ่งวินาที', () => {
  const hold = i => ({ skill: i === 0, skillHeld: i < 44 }), a = linked(2.8), e1 = run(a, 90, hold); assert.equal(of(e1, 'fling').length, 1); assert.ok(!of(e1, 'fling')[0].oops); assert.equal(hits(e1, 'hook_wf').length, 1);
  const b = linked(2.8), e2 = run(b, 130, i => ({ skill: i === 0, skillHeld: i < 110 }), i => ({ guard: i > 1 })); assert.ok(of(e2, 'fling')[0]?.oops, 'เจ้าของต้องปลิวเอง'); const s = of(e2, 'spin')[0].at, f = of(e2, 'fling')[0].at; assert.ok(f - s <= 60, String(f - s));
});
test('วิ่งจนโซ่ตึง: ใครก็ทำให้อีกคนเซได้ แต่ถ้าอีกคนยันไว้ คนวิ่งหงายเอง', () => {
  const go = x => i => ({ x: i < 40 ? x : 0, run: true }), a = run(linked(1.6), 60, go(-1)); assert.equal(of(a, 'jerk')[0]?.to, 1); const b = run(linked(1.6), 60, undefined, go(1)); assert.equal(of(b, 'jerk')[0]?.to, 0);
  const c = run(linked(1.6), 60, go(-1), i => ({ guard: i < 60 })); assert.equal(of(c, 'flop')[0]?.to, 0); const d = run(linked(1.6), 60, i => ({ guard: i < 60 }), go(1)); assert.equal(of(d, 'flop')[0]?.to, 1);
});
test('คนตก: ห้อยจากโซ่ อีกคนโดนลากลงไป หรือปลดทันตอนตาวาว ใช้กฎเดียวกันทั้งสองคน', () => {
  for (const who of [0, 1]) {
    const w = over(who), ev = run(w, 40); assert.equal(of(ev, 'hang')[0]?.to, who); const top = w.f[1 - who], x0 = w.R - 2.1; assert.ok(top.x > x0 + .2, 'คนข้างบนต้องโดนลาก');
    const near = over(who); near.f[1 - who].x = near.R - .9; assert.equal(of(run(near, 90), 'dragged')[0]?.to, 1 - who);
    const s = over(who), G = (i, w) => ({ guard: wink(w.f[0].k) }), e = who ? run(s, 100, G) : run(s, 100, undefined, G); assert.equal(of(e, 'snip').length, 1); assert.equal(s.f[1 - who].out, false); assert.ok(e.some(q => q.type === 'out' && q.id === who));
  }
});
test('คนห้อยกดรัวแล้วปีนกลับได้ และห้อยได้ไม่เกินกำหนด', () => {
  const w = over(1), ev = run(w, 90, () => ({ guard: true }), i => ({ jump: i % 6 === 0 })); assert.ok(of(ev, 'climb').length >= 3); assert.ok(w.f[1].y >= -1.2 && !w.f[1].out);
  const x = over(1), e2 = run(x, 120, () => ({ guard: true })), h = of(e2, 'hang')[0].at, s = of(e2, 'snap')[0].at; assert.ok(s - h <= HANG + 2 && HANG <= 60);
});
test('ยังมีสิทธิ์เกาะขอบ: โซ่ขาดแล้วยังได้เกาะตามเดิม', () => { const w = over(1, 0), ev = run(w, 140, () => ({ guard: true })); assert.equal(of(ev, 'hang').length, 1); assert.ok(!w.f[1].out, 'ต้องไม่เสียสิทธิ์เกาะขอบเพราะโดนล่าม'); });
test('ตกพร้อมกันใน tick เดียว: เสมอ แล้วรอบใหม่ไม่มีโซ่ค้าง', () => {
  const w = linked(2); w.f.forEach((f, i) => Object.assign(f, { x: w.R + .5, z: i ? 1 : -1, y: .2, st: 'air', t: 0, vx: 2, ledge: 1 })); const ev = run(w, 90), r = ev.find(e => e.type === 'round'); assert.equal(of(ev, 'both').length, 1); assert.ok(r); assert.equal(r.winner, -1);
  nextRound(w, w.f.map(f => f.item)); assert.equal(w.f[0].k.on, 0); assert.ok(w.f.every(f => !f.out && f.y >= 0));
});
test('ยกจบตอนยังล่ามอยู่: ไม่ค้าง ไม่ลากกันต่อ เริ่มยกใหม่ได้', () => { const w = linked(2); w.f[1].hp = 1; const ev = run(w, 60, tap('atk')); assert.ok(ev.some(e => e.type === 'round')); run(w, 60); nextRound(w, ['hook', 'glove']); assert.equal(w.f[0].k.on, 0); run(w, 120, () => ({ x: 1 }), () => ({ x: -1 })); assert.ok(w.f.every(f => Number.isFinite(f.x) && !f.out)); });
test('จอมโจรขโมยโซ่ตอนล่ามกันอยู่: โซ่หลุดหมด ไม่มีใครค้าง และเจ้าของใหม่ใช้ได้ทันที', () => {
  for (const f0 of [0, 1, 2]) { const w = linked(2); w.law = []; w.gust = null; w.rocks = []; w.sly = 1; w.f[1].hp = 40; if (f0) { w.f[0].k.on = 2; w.f[0].k.x = -2; w.f[0].k.z = 0; w.f[0].k.t = 60; } if (f0 === 2) { w.f[0].k.on = 0; w.f[0].k.q = { x: 0, z: 0, dx: 0, dz: 1, t: 1, far: 20, v: 14 }; }
    run(w, 2); assert.equal(w.f[1].item, 'hook'); assert.equal(w.f[0].item, 'glove'); assert.equal(w.f[1].k.on, 0); assert.ok(!w.f[1].k.q); assert.ok(!w.f[0].k?.on);
    const ev = run(w, 170, undefined, i => ({ skill: i % 20 === 0 && i < 75 })); assert.equal(of(ev, 'latch').length, 1); assert.equal(of(ev, 'latch')[0].to, 0); }
});
test('ถือโซ่ทั้งคู่: ล่ามได้ทีละเส้น ล่ามพร้อมกันพันกันหลุดทั้งคู่', () => {
  const w = world(4, ['hook', 'hook']), ev = run(w, 60, tap('skill'), tap('skill')); assert.ok(!(w.f[0].k.on === 1 && w.f[1].k.on === 1)); if (of(ev, 'latch').length > 1) assert.ok(of(ev, 'tangle').length);
  const x = linked(3, ['hook', 'hook']); run(x, 60, undefined, tap('skill')); assert.ok(x.f[0].k.on + x.f[1].k.on <= 1 || x.f[0].k.on !== x.f[1].k.on);
});
test('ป้าใหญ่: ยืนเฉยโดนคว้า เดินหลบแล้วป้ากลับมาทับเจ้าของ', () => {
  const a = world(4); a.f[0].ult = 100; const e1 = run(a, 140, tap('ult')); assert.equal(hits(e1, 'hook_uf').length, 1);
  const b = world(4); b.f[0].ult = 100; const e2 = run(b, 140, tap('ult'), i => ({ z: i > 20 ? 1 : 0, run: true })); assert.equal(hits(e2, 'hook_ub').length, 0); assert.equal(of(e2, 'squash').length, 1);
});
test('โซ่หลุดเองเมื่อหมดเวลา และล่ามไม่ยาวเกินโซ่', () => { const w = linked(2), ev = []; for (let i = 0; i < LINK + 4; i++) { ev.push(...run(w, 1, () => ({ x: -1 }), () => ({ x: 1 }))); if (w.f[0].k.on === 1) assert.ok(Math.hypot(w.f[0].x - w.f[1].x, w.f[0].z - w.f[1].z) < LEN + .35); } assert.equal(of(ev, 'bored').length, 1); assert.equal(w.f[0].k.on, 0); });
test('ท่าหนักเตือนอย่างน้อย 17 และค้างไม่เกินหนึ่งวินาที', () => { for (const [id, m] of Object.entries(MOVES)) if (id.startsWith('hook_')) { if (['hook_s', 'hook_h', 'hook_y', 'hook_w', 'hook_l', 'hook_r', 'hook_z', 'hook_u'].includes(id)) assert.ok(m.from >= 17, id); assert.ok((m.stun || 0) <= 60, id); } });
test('จุดอ่อนที่บอกคนเล่นมีสามข้อ และชี้ไปที่ท่าจริง', () => { const k = HOOK_KIT.weak; assert.equal(k.length, 3); for (const q of k) { assert.ok(q.text.length <= 70, q.text); for (const id of q.on || []) assert.ok(MOVES[id], id); } });
test('สลับที่นั่งแล้วผลเหมือนกัน', () => { // ผู้เล่น 0 ถือโซ่ กับผู้เล่น 1 ถือโซ่ กดเหมือนกัน ต้องจบเหมือนกัน
  const A = i => ({ skill: i === 0 || i === 70, x: i > 110 && i < 150 ? -1 : 0, run: true, skillHeld: i > 70 && i < 80, atk: i === 170 || i === 180 }), B = i => ({ guard: i > 150 && i < 165, x: i > 200 ? 1 : 0, run: true });
  const a = world(4, ['hook', 'glove']), b = world(4, ['glove', 'hook']); Object.assign(b.f[0], { x: 2, face: -Math.PI / 2 }); Object.assign(b.f[1], { x: -2, face: Math.PI / 2 });
  // โดนกลางท่าของตัวเอง คนที่ขยับก่อนหรือหลังต่างกันได้หนึ่ง tick (แกนกลางเป็นแบบนี้กับทุกชิ้น) ลำดับเรื่องต้องเหมือนกัน และเวลาห่างกันไม่เกิน 2 tick
  const log = [[], []], put = (n, ev, i) => { for (const e of ev) log[n].push([[e.type, e.move || '', e.to === undefined ? '' : n ? 1 - e.to : e.to].join(':'), i]); };
  for (let i = 0; i < 260; i++) { put(0, step(a, [{ ...NONE, ...A(i) }, { ...NONE, ...B(i) }]), i); put(1, step(b, [{ ...NONE, ...B(i) }, { ...NONE, ...A(i) }]), i); }
  assert.deepEqual(log[0].map(e => e[0]), log[1].map(e => e[0])); log[0].forEach((e, n) => assert.ok(Math.abs(e[1] - log[1][n][1]) <= 2, e[0])); assert.ok(log[0].some(e => e[0].startsWith('hook.latch'))); for (const [m, n] of [[a.f[0], b.f[1]], [a.f[1], b.f[0]]]) { assert.equal(m.hp, n.hp); assert.ok(Math.hypot(m.x - n.x, m.z - n.z) < .3); }
});
test('บอตใช้ครบทุกท่า และเรื่องโซ่เกิดขึ้นจริง', () => {
  const used = new Set(), seen = {}; let rounds = 0;
  for (let s = 1; s <= 24; s++) { const w = createWorld({ items: ['hook', ['glove', 'umb', 'amp', 'cam'][s % 4]], seed: s * 77 }), b = [newBrain(), newBrain()], lv = s % 2 ? 'hard' : 'mid'; for (let t = 0; t < 14000; t++) { for (const e of step(w, [think(w, 0, b[0], lv), think(w, 1, b[1], lv)])) { if (e.type === 'swing' && e.id === 0) used.add(e.move); if (e.type === 'round') rounds++; seen[e.type] = (seen[e.type] || 0) + 1; } if (w.phase === 'over' && w.pt > 30) { if (matchOver(w)) break; nextRound(w, w.f.map(f => f.item)); } } }
  for (const [id, m] of Object.entries(HOOK_KIT.moves)) if (m.name && !['hook_sb', 'hook_sm', 'hook_yb', 'hook_wf', 'hook_lb', 'hook_ub', 'hook_uf'].includes(id)) assert.ok(used.has(id), 'บอตไม่ใช้ ' + id); assert.ok(seen['hook.latch'] > rounds, 'ล่ามน้อยไป'); assert.ok(seen['hook.cut'] > rounds * .2, 'ไม่มีใครปลดโซ่');
});
test('โซ่ย้อนเวลาแล้วได้ผลเดิม ทุกที่นั่ง รวมตอนล่าม ตกคู่ และจบยก', () => { // บอตสุ่มจาก seed ของโลก จึงอัดปุ่มไว้ก่อน แล้วเล่นซ้ำโดยไม่มีบอตเหมือนตอนต่อเน็ต
  const met = new Set();
  for (const [items, seed] of [[['hook', 'hook'], 9], [['glove', 'hook'], 4], [['hook', 'umb'], 21], [['cam', 'hook'], 33]]) {
    const start = () => { const w = createWorld({ items, seed }); return w; }, w = start(), b = [newBrain(), newBrain()], log = []; const adv = (q, W) => { const e = step(W, structuredClone(q)); if (W.phase === 'over' && W.pt > 30) nextRound(W, W.f.map(f => f.item)); return e; };
    for (let t = 0; t < 5200; t++) { const q = structuredClone([think(w, 0, b[0], 'hard'), think(w, 1, b[1], 'hard')]); log.push(q); for (const e of adv(q, w)) met.add(e.type); }
    const a = start(); let c = start(); log.forEach((q, t) => { adv(q, a); if (t % 9 === 0) { const keep = structuredClone(c); for (let n = 0; n < 6; n++) step(c, structuredClone(log[Math.max(0, t - 1)])); c = keep; } adv(q, c); assert.deepEqual(c, a, 'ต่างกันที่ tick ' + t); });
  }
  for (const e of ['hook.latch', 'hook.shine', 'round']) assert.ok(met.has(e), 'ต้องได้ลอง ' + e);
  // ตกคู่ และห้อย ก็ย้อนได้
  for (const make of [() => over(0), () => over(1), () => { const w = linked(2); w.f.forEach((f, i) => Object.assign(f, { x: w.R + .5, z: i ? 1 : -1, y: .2, st: 'air', t: 0, vx: 2, ledge: 1 })); return w; }]) { const a = make(); let c = make(); for (let t = 0; t < 110; t++) { const q = [{ ...NONE, guard: t % 30 > 20, atk: t % 7 === 0 }, { ...NONE, guard: t % 26 > 20, jump: t % 8 === 0 }], keep = structuredClone(c); for (let n = 0; n < 5; n++) step(c, [{ ...NONE }, { ...NONE, x: 1 }]); c = keep; step(a, structuredClone(q)); step(c, structuredClone(q)); assert.deepEqual(c, a); } }
});
