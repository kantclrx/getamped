// กติกาของนาฬิกาย้อนเวลา: ย้อน ฟันซ้ำ ปักหมุด ตัดคลื่น เข็มฝืด
import test from 'node:test'; import assert from 'node:assert/strict';
import { createWorld, step, NONE, MOVES } from '../js/sim.js'; import { think, newBrain } from '../js/bot.js';
import { FULL, PAST, PINNED, WIND, EMPTY, KEEP, ghost } from '../js/kits/clock.js'; import CLOCK from '../js/kits/clock.js';
const mk = (gap = 1.6, foe = 'glove') => { const w = createWorld({ items: ['clock', foe], mana: false }); w.phase = 'fight'; w.f[0].x = -gap / 2; w.f[1].x = gap / 2; w.f[0].z = w.f[1].z = 0; w.f[0].face = Math.PI / 2; w.f[1].face = -Math.PI / 2; return w; };
const run = (w, n, a = () => ({}), b = () => ({})) => { const ev = []; for (let i = 0; i < n; i++) ev.push(...step(w, [{ ...NONE, ...a(i, w.f[0]) }, { ...NONE, ...b(i, w.f[1]) }]).map(e => ({ ...e, tick: i }))); return ev; };
const near = (a, b, d, m) => assert.ok(Math.abs(a - b) < d, `${m || ''} ${a} ~ ${b}`), D = (f, x, z) => Math.hypot(f.x - x, f.z - z);
const HOLD = n => i => ({ skill: i === n, skillHeld: i >= n && i < n + 20 });

test('ตัวอดีตเดินตามรอยเท้าจริงช้าไป 1.5 วินาที', () => {
  const w = mk(9), log = []; run(w, 150, (i, f) => { log.push([f.x, f.z]); return { x: i < 60 ? 1 : 0, z: i > 60 && i < 110 ? 1 : 0 }; });
  const g = ghost(w.f[0]), p = log[150 - PAST]; near(g[0], p[0], .15); near(g[1], p[1], .15);
});
test('กดสกิลค้าง: ย้อนไปยืนที่ตัวอดีต ไม่คืนพลัง และลานหมด', () => {
  const w = mk(9); run(w, 60, () => ({ x: 1 })); run(w, 20); w.f[0].hp = 50; const g = ghost(w.f[0]), ev = run(w, 60, HOLD(0));
  assert.ok(ev.some(e => e.type === 'clock.back') && ev.some(e => e.type === 'clock.home')); assert.equal(w.f[0].hp, 50); assert.ok(w.f[0].k.s < 60); assert.ok(D(w.f[0], ...g) < 1.2, 'ห่าง ' + D(w.f[0], ...g));
});
test('ลานไม่เต็ม ย้อนไม่ได้', () => { const w = mk(9); w.f[0].k.s = 100; const ev = run(w, 90, HOLD(0)); assert.ok(!ev.some(e => e.type === 'clock.back')); assert.ok(ev.some(e => e.type === 'swing' && e.move === 'clock_s')); });
test('คนที่ยืนทับรอยเท้าโดนชน ถ้ากันไว้ก็กันได้', () => {
  for (const guard of [false, true]) {
    const w = mk(4); w.f[0].x = -2; w.f[1].x = 3; run(w, 40, () => ({ x: 1, run: true })); run(w, 25); w.f[1].x = 0; w.f[1].z = 0; const ev = run(w, 60, HOLD(0), () => ({ guard }));
    assert.equal(ev.some(e => e.type === (guard ? 'block' : 'hit') && e.move === 'clock_r'), true, guard ? 'กัน' : 'โดน');
  }
});
test('ย้อนไปถึงแล้วโล่ง: คนที่ดักรอตีสวนได้', () => {
  const w = mk(9); run(w, 60, () => ({ x: 1 })); run(w, 20); const g = ghost(w.f[0]); w.f[1].x = g[0] - 1.1; w.f[1].z = g[1]; w.f[1].face = Math.PI / 2;
  const ev = run(w, 70, HOLD(0), (i, f) => ({ atk: w.f[0].st === 'atk' && w.f[0].move === 'clock_r' && w.f[0].t === 16 })); assert.ok(ev.some(e => e.type === 'hit' && e.id === 1), JSON.stringify(ev.map(e => e.type)));
});
test('ตีพลาดแล้วกดสกิล = ย้อนหนี แต่ตีโดนแล้วย้อนไม่ได้', () => {
  const far = mk(9); run(far, 40, () => ({ x: 1 })); assert.ok(run(far, 70, i => ({ skill: i === 0 || i === 30 })).some(e => e.type === 'clock.back'));
  const hit = mk(1.6); assert.ok(!run(hit, 60, i => ({ skill: i === 0 || i === 30 })).some(e => e.type === 'clock.back'));
});
test('ร่วงขอบแล้วย้อนกลับมายืนบนลานได้ แต่ลานติดลบ', () => {
  const w = mk(9), f = w.f[0]; f.x = 5; run(w, 60); f.x = w.R + .9; f.st = 'fall'; f.t = 0; f.y = -.2; f.vy = 0; f.vx = f.vz = 0; const ev = run(w, 50, i => ({ skill: i === 4 }));
  assert.ok(ev.some(e => e.type === 'clock.back' && e.jump === 1)); assert.ok(!f.out && f.y === 0 && Math.hypot(f.x, f.z) < w.R); assert.ok(f.k.s < 0);
  const v = mk(9), h = v.f[0]; h.k.s = 10; h.x = v.R + .9; h.st = 'fall'; h.t = 0; h.y = -.2; h.vy = 0; run(v, 60, i => ({ skill: i === 4 })); assert.ok(h.out || h.st === 'fall' || h.st === 'ledge');
});
test('ท่าสับเกิดซ้ำที่เดิมหลัง 1.5 วินาที กันได้ และเดินออกจากช่องก็พ้น', () => {
  for (const [z, guard, want] of [[0, false, 'hit'], [0, true, 'block'], [2.4, false, null]]) {
    const w = mk(9), t0 = MOVES.clock_s.from; run(w, 60, at0({ skill: true })); w.f[1].x = w.f[0].k.e[0][1] + 1.4; w.f[1].z = z; w.f[0].z = 5; const ev = run(w, 90, () => ({}), () => ({ guard })), e = ev.find(e => e.type === 'clock.echo'); assert.ok(e); near(60 + e.tick, t0 + PAST, 4, 'จังหวะ');
    assert.equal(ev.find(e => ['hit', 'block'].includes(e.type) && e.move === 'clock_e')?.type ?? null, want);
  }
});
const at0 = o => i => i === 0 ? o : {};
test('ฟันซ้อนก่อนอดีตฟันเสร็จ = เข็มฝืด ช้ากว่าและไม่มีครั้งที่สอง', () => {
  const w = mk(9), ev = run(w, 260, i => ({ skill: i === 0 || i === 66 })); assert.deepEqual(ev.filter(e => e.type === 'swing').map(e => e.move), ['clock_s', 'clock_o']); assert.equal(ev.filter(e => e.type === 'clock.echo').length, 1); assert.ok(MOVES.clock_o.from >= 34);
});
test('ปักหมุดแล้วตัวอดีตอยู่กับที่ อีกฝ่ายตีทิ้งได้', () => {
  const pin = () => { const w = mk(9); w.f[0].x = -6; run(w, 60, i => ({ x: i < 34 ? 1 : 0, run: true, skill: i === 22 })); assert.ok(w.f[0].k.pin > 60); return w; };
  const w = pin(), g = ghost(w.f[0]); run(w, 40, () => ({ x: 1 })); assert.deepEqual(ghost(w.f[0]), g);
  const v = pin(), p = ghost(v.f[0]); v.f[0].z = 6; v.f[1].x = p[0] + 1; v.f[1].z = p[1]; v.f[1].face = -Math.PI / 2; const ev = run(v, 30, () => ({}), at0({ atk: true })); assert.ok(ev.some(e => e.type === 'clock.snap')); assert.equal(v.f[0].k.pin, 0); assert.ok(v.f[0].k.s <= FULL / 2 + 30);
});
test('หมุดหมดเวลาเอง', () => { const w = mk(9); w.f[0].x = -6; const ev = run(w, 60 + PINNED, i => ({ x: i < 34 ? 1 : 0, run: true, skill: i === 22 })); assert.ok(ev.some(e => e.type === 'clock.free')); });
test('คมเข็มตัดคลื่นเสียงขาด', () => { const w = mk(7, 'amp'), ev = run(w, 90, (i, f) => { const s = w.shots[0]; return { atk: !!s && f.st === 'idle' && s.x - f.x < 4 }; }, at0({ skill: true })); assert.ok(ev.some(e => e.type === 'clock.cut')); assert.ok(!ev.some(e => e.type === 'hit' && e.id === 1)); });
test('รับท่าหนักแล้วคืนเวลา: สวนเบา แล้วอดีตฟันซ้ำใส่', () => {
  const w = mk(1.5), T = MOVES.gs.from; const ev = run(w, 170, i => ({ guard: i >= T - 8 && i < T - 3, skill: i === T - 4 }), at0({ skill: true })); assert.ok(ev.some(e => e.type === 'hit' && e.id === 0 && e.move === 'clock_l'), JSON.stringify(ev.map(e => e.type + (e.move || '')))); assert.ok(ev.some(e => e.type === 'hit' && e.move === 'clock_e'));
});
test('อัลติ: หมัดเดียวเกิดซ้ำสามครั้ง และไม่แช่แข็งใคร', () => {
  const w = mk(9); w.f[0].ult = 100; const ev = run(w, 200, i => ({ ult: i === 0, atk: i === 60 })); assert.equal(ev.filter(e => e.type === 'clock.echo').length, 3);
  const v = mk(1.7); v.f[0].ult = 100; let held = 0, most = 0; run(v, 400, i => ({ ult: i === 0, atk: i > 50 && i % 9 === 0 }), (i, f) => { const free = ['idle', 'walk', 'guard', 'run'].includes(f.st); held = free ? 0 : held + 1; if (f.combo) most = Math.max(most, f.combo); return {}; }); assert.ok(most <= 4, 'คอมโบ ' + most);
});
test('สถานะเล็กและเป็นเลขล้วน', () => { const w = mk(3), b = [newBrain(), newBrain()]; for (let i = 0; i < 3000; i++) { w.f[0].hp = w.f[1].hp = 100; if (i % 500 === 0) w.f[0].ult = 100; step(w, [think(w, 0, b[0], 'hard'), think(w, 1, b[1], 'hard')]); const k = w.f[0].k; assert.ok(k.px.length <= 32 && k.e.length <= 32); assert.deepEqual(JSON.parse(JSON.stringify(k)), k); if (w.phase !== 'fight') break; } });
test('คำใบ้วิธีเอาชนะครบ 3 ข้อ', () => { assert.equal(CLOCK.weak.length, 3); for (const x of CLOCK.weak) { assert.ok([...x.text].length <= 70); for (const m of x.on || []) assert.ok(MOVES[m], m); } });
// ชกขัดตอนเข็มยังง้าง แล้วทำ b ต่อ   h = กี่ tick หลังชกโดน
const cutIn = (foe, b, set = () => {}) => { const w = mk(1.4, foe), ev = []; set(w); let h = 0; for (let i = 0; i < 90; i++) { const e = step(w, [{ ...NONE, atk: i === (foe === 'glove' ? 0 : 1) }, { ...NONE, atk: i === 0, ...b(i, h) }]); ev.push(...e); if (h || e.some(x => x.type === 'hit' && x.id === 1)) h++; } return { w, ev, f: ev.find(e => ['hit', 'block'].includes(e.type) && e.move === 'clock_f') }; };
test('โดนขัดตอนตวัดแรก: อดีตฟันต่อให้จบ ใครต่อชุดเพลินโดน ชกแล้วกันไว้ก็พ้น', () => {
  const chain = cutIn('glove', i => ({ atk: i % 3 === 0 })); assert.ok(chain.ev.some(e => e.type === 'clock.slip')); assert.equal(chain.f?.type, 'hit');
  for (const foe of ['glove', 'ring']) assert.equal(cutIn(foe, (i, h) => h > 1 ? { guard: true } : {}).f?.type, 'block', foe);
});
test('อดีตฟันต่อเสียลาน ลานไม่พอก็ไม่มา', () => {
  assert.ok(cutIn('glove', () => ({})).ev.some(e => e.type === 'clock.slip')); const dry = cutIn('glove', () => ({}), w => { w.f[0].k.s = 20; }); assert.ok(!dry.ev.some(e => e.type === 'clock.slip')); assert.ok(!dry.f);
});

/* ---------- หยุดเวลากลางอากาศ ---------- */
// โดดที่ tick j แล้วกดหยุดเวลา   again = กดสกิลอีกทีที่ tick ไหน
const leap = (j, again = -1) => i => ({ jump: i === j, skill: i === j + 2 || i === again });
const airborne = ev => ev.filter(e => e.type.startsWith('clock.')).map(e => e.type.slice(6));
test('หยุดเวลาแล้วไม่มีอะไรเข้ามา: ไม่ได้อะไร ร่วงลงมาตรงๆ เวลาเท่าเดิมทุกครั้ง และโล่งพอให้ตี', () => {
  const w = mk(5), ev = run(w, 90, leap(0)); assert.deepEqual(airborne(ev), ['stop', 'dud']); const land = ev.find(e => e.type === 'land').tick; assert.ok(land < 62, 'ลงพื้น ' + land); assert.equal(w.f[1].hp, 100); near(w.f[0].x, -2.5, .01);
  const v = mk(2.2), hit = run(v, 100, leap(0), i => ({ atk: i === land + 6 })); assert.ok(hit.some(e => e.type === 'hit' && e.id === 1), 'ยืนรอแล้วตีตอนลงได้');
  const early = run(mk(5), 90, leap(0, 24)); assert.ok(early.find(e => e.type === 'land').tick < land - 6, 'กดอีกทีแล้วลงก่อน');
});
test('คนที่เดินเข้ามาเฉยๆ ไม่ค้าง มีแต่คนที่พุ่งเข้ามาตี', () => {
  const w = mk(4), ev = run(w, 60, leap(0), () => ({ x: -1, run: true })); assert.deepEqual(airborne(ev), ['stop', 'dud']);
  const v = mk(5); let most = 0, held = 0; const x0 = []; const e2 = run(v, 130, leap(8), (i, f) => { held = f.stop && v.f[0].k.h > 0 ? held + 1 : 0; most = Math.max(most, held); if (held === 1) x0.push(f.x); return { x: i < 24 ? -1 : 0, run: true, atk: i === 18 }; });
  assert.deepEqual(airborne(e2), ['stop', 'held', 'turn', 'sent']); assert.ok(most > 20 && most <= KEEP + 2, 'ค้าง ' + most); assert.ok(e2.some(e => e.type === 'hit' && e.move === 'clock_b' && e.to === 1)); assert.ok(v.f[1].x > x0[0] + .8, 'ปลิวกลับไปทางที่มา');
});
// ของทุกชิ้นที่ปล่อยออกไปได้: [ของ, เริ่มโดดตอนไหน, ปุ่มของเขา, เกิดอะไรกับเจ้าของตอนมันกลับไปถึง]
const skillAt = n => i => ({ skill: i === n }), hurt = move => (ev, w) => ev.some(e => e.type === 'hit' && e.to === 1 && e.id === 0 && e.move === move), dashS = i => ({ x: i < 16 ? -1 : 0, run: true, skill: i === 10 });
const THROWN = {
  ss: ['amp', 0, skillAt(0), hurt('ss')], sh: ['amp', 28, i => ({ skill: i === 0, skillHeld: i < 40 }), hurt('sh')], gb: ['glove', 20, i => ({ skill: i === 0, skillHeld: i < 20 }), hurt('gb')], flip: ['flip', 10, skillAt(0), hurt('flip_f1')], ring: ['ring', 4, skillAt(0), hurt('ring_f1'), 3.2],
  box: ['amp', 6, dashS, (ev, w) => ev.some(e => e.type === 'boxhome') && !ev.some(e => e.type === 'boxset')], hook: ['hook', 5, skillAt(0), ev => ev.some(e => e.type === 'hook.bite'), 4.5], comet: ['comet', 6, skillAt(0), ev => ev.some(e => e.type === 'comet.drag')], seal: ['seal', 2, skillAt(0), (ev, w) => w.f[1].k.m.length > 0 && w.f[1].k.m.every(p => p[0] > 0)],
};
test('ของที่ปล่อยมาทุกแบบค้างในวง แล้วกลับไปหาเจ้าของ ไม่โดนเรา', () => {
  for (const [name, [foe, j, b, back, gap = 5]] of Object.entries(THROWN)) {
    const w = mk(gap, foe), ev = run(w, 170, leap(j), b); assert.ok(ev.some(e => e.type === 'clock.turn' && e.to === 1), name + ' ไม่ค้าง'); assert.ok(back(ev, w), name + ' ไม่ถึงเจ้าของ'); assert.equal(w.f[0].hp, 100, name + ' โดนเรา');
  }
});
test('ว่าวที่โฉบมา: ค้างอยู่กับที่ ปล่อยแล้วสายขาด', () => {
  const w = mk(5, 'kite'); Object.assign(w.f[1].k, { st: 'up', x: 1.5, z: 0 }); let still = 0, last = null; const ev = run(w, 130, leap(4), i => { const k = w.f[1].k; if (k.st === 'dive' && last === k.x) still++; last = k.x; return { x: i < 12 ? -1 : 0, run: true, skill: i === 8 }; }); assert.ok(still > 20, 'ค้าง ' + still); assert.ok(ev.some(e => e.type === 'kite.swat'));
});
test('ของใหญ่ไม่หยุด: พายุ จังหวะจากพื้น ภาพหมู่ ประตู และลำโพงที่วางแล้ว เดินต่อ', () => {
  for (const [foe, key] of [['umb', 'storm'], ['amp', 'beat'], ['cam', 'photo'], ['glove', 'gates']]) { const w = mk(5, foe); w.f[1].ult = 100; run(w, 40, () => ({}), at0({ ult: true })); assert.ok(w[key], key); const t = w[key].t; run(w, 30, leap(0)); assert.equal(w[key].t, t + 30, key); }
});
test('โดนตีกลางคัน เวลาเดินต่อ ของที่ค้างอยู่พุ่งต่อตามเดิม', () => {
  const w = mk(5, 'amp'); run(w, 40, leap(0), at0({ skill: true })); const s = w.shots[0]; assert.equal(s.k, 0); const x = s.x; Object.assign(w.f[0], { st: 'hurt', t: 0, stun: 20 }); run(w, 6); assert.equal(w.shots[0].k, 1); assert.ok(w.shots[0].x < x - .5); assert.equal(w.shots[0].by, 1);
});
test('ลอยหนึ่งครั้งหยุดเวลาได้ครั้งเดียว และค้างฟ้าได้ไม่นาน', () => {
  const w = mk(5, 'amp'), ev = run(w, 160, i => ({ jump: i === 0, skill: i > 1 && i % 4 === 0 }), i => ({ skill: i % 30 === 0 })); let up = 0, most = 0; assert.ok(ev.filter(e => e.type === 'clock.stop').length <= 2);
  const v = mk(5, 'amp'); run(v, 600, (i, f) => { up = f.y > .05 ? up + 1 : 0; most = Math.max(most, up); return { jump: i % 5 === 0, skill: i % 7 === 0 }; }, i => ({ skill: i % 3 === 0 })); assert.ok(most <= WIND + EMPTY + KEEP + 60, 'ลอย ' + most);
});
test('หยุดเวลา: สลับที่นั่งแล้วผลเหมือนกัน และย้อนเดินใหม่จากกลางทางได้ผลเดิม', () => {
  for (const [name, [foe, j, b]] of Object.entries(THROWN)) {
    const A = createWorld({ items: ['clock', foe] }), B = createWorld({ items: [foe, 'clock'] }); for (const [w, c] of [[A, 0], [B, 1]]) { w.phase = 'fight'; const s = [w.f[c], w.f[1 - c]]; s[0].x = -2.5; s[1].x = 2.5; s[0].z = s[1].z = 0; s[0].face = Math.PI / 2; s[1].face = -Math.PI / 2; } let C = null;
    for (let i = 0; i < 150; i++) { const p = { ...NONE, ...leap(j)(i) }, q = { ...NONE, ...b(i) }; step(A, [p, q]); step(B, [q, p]); if (C) step(C, [p, q]); if (i === j + 30) C = JSON.parse(JSON.stringify(A)); for (const [k, l] of [[0, 1], [1, 0]]) assert.deepEqual([A.f[k].x, A.f[k].y, A.f[k].hp, A.f[k].st], [B.f[l].x, B.f[l].y, B.f[l].hp, B.f[l].st], `${name} tick ${i}`); }
    assert.deepEqual(JSON.parse(JSON.stringify(A)), JSON.parse(JSON.stringify(C)), name);
  }
});
test('สี่คน: ของของแต่ละคนกลับไปหาเจ้าของมันเอง และสถานะยังเล็ก', () => {
  const w = createWorld({ items: ['clock', 'amp', 'amp', 'flip'] }); w.phase = 'fight'; [[0, 0], [4.6, 0], [-4.6, 0], [0, 4.6]].forEach(([x, z], i) => Object.assign(w.f[i], { x, z, face: Math.atan2(-x, -z) })); const all = [];
  for (let i = 0; i < 150; i++) { all.push(...step(w, w.f.map((f, n) => ({ ...NONE, ...(n ? { skill: i === 0 } : leap(2)(i)) })))); const c = w.f[0].k.c; assert.ok(c.hits.length <= 3 && c.n.length <= 24); }
  assert.deepEqual(all.filter(e => e.type === 'clock.turn').map(e => e.to).sort(), [1, 2, 3]); assert.equal(all.find(e => e.type === 'clock.sent').n, 3); assert.deepEqual([...new Set(all.filter(e => e.type === 'hit' && e.id === 0).map(e => e.to))].sort(), [1, 2, 3]); assert.equal(w.f[0].hp, 100);
});
test('บอตใช้หยุดเวลาเป็น: รับของได้มากกว่าหยุดว่างเปล่า', () => {
  let sent = 0, dud = 0; for (let s = 1; s <= 50; s++) { const w = createWorld({ items: ['clock', 'amp'], seed: s * 71 }), b = [newBrain(), newBrain()]; for (let i = 0; i < 5400 && w.phase !== 'over'; i++) for (const e of step(w, [think(w, 0, b[0], 'mid'), think(w, 1, b[1], 'mid')])) { if (e.type === 'clock.sent') sent++; if (e.type === 'clock.dud') dud++; } } assert.ok(sent >= 5 && sent > dud * 2, `ส่งคืน ${sent} ว่าง ${dud}`);
});
