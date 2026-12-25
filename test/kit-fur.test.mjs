// ผ้าคลุมขนจันทร์: แปลงร่างแล้วย้อนเวลาได้ ดวงยุติธรรมไม่ซ้ำสามครั้ง บอตไม่รู้ผลก่อนเฉลย ขีดที่ขโมยไม่งอกเอง ไม่มีร่างไหนโดนตีค้าง
process.env.TRY = 'fur'; import test from 'node:test'; import assert from 'node:assert/strict';
const { createWorld, step, NONE, nextRound, ITEMS, MOVES } = await import('../js/sim.js'), { think, newBrain } = await import('../js/bot.js'), { cloneWorld, hashWorld } = await import('../js/net.js'), { default: FUR, WOLF, POODLE, STAY, SHOW, RISE, LOOT, draw } = await import('../js/kits/fur.js'), { open, readCard } = await import('../js/party.js');
const rand = s => () => (s = s * 48271 % 2147483647) / 2147483647, S = { Math };
const fight = (items, s, each, max = 4000) => { const w = createWorld({ items, seed: s * 101 + 3, salt: s }), B = items.map(newBrain); for (let t = 0; t < max && w.phase !== 'done'; t++) { const q = items.map((_, i) => w.phase === 'fight' && !w.f[i].out ? think(w, i, B[i], 'mid') : NONE); each(w, q, step(w, q)); } return w; };
const ring = (items = ['fur', 'glove'], o = {}) => { const w = createWorld({ items, mana: true, ...o }); for (let t = 0; t < 300 && (w.phase !== 'fight' || w.f.some(f => f.st !== 'idle')); t++) step(w, items.map(() => NONE)); w.f.forEach((f, i) => { f.x = 0; f.z = i * 1.5; f.y = 0; f.vx = f.vz = 0; f.face = i ? Math.PI : 0; }); return w; };
const run = (w, n, q0 = NONE, q1 = NONE) => { const ev = []; for (let t = 0; t < n; t++) ev.push(...step(w, [typeof q0 === 'function' ? q0(t) : q0, typeof q1 === 'function' ? q1(t) : q1])); return ev; };
const tap = (k, x = {}) => t => t ? { ...NONE, ...x, [k]: false } : { ...NONE, ...x, [k]: true };

test('ย้อนเวลาคร่อมการแปลงร่างแล้วได้ผลเดิมทุก tick', () => {
  for (const items of [['fur', 'glove'], ['umb', 'fur'], ['fur', 'glove', 'fur', 'umb']]) {
    const w = createWorld({ items, seed: 7, mana: true }), R = rand(31), on = new Set(); let keep = null, log = [], n = 0;
    for (let t = 0; t < 3600; t++) {
      const q = items.map(() => { const a = R() * 6.3; return { ...NONE, x: Math.sin(a), z: Math.cos(a), run: R() < .6, atk: R() < .1, skill: R() < .06, skillHeld: R() < .5, jump: R() < .03, ult: R() < .05, guard: R() < .15 }; });
      if (t % 12 === 0) { if (keep) { const c = cloneWorld(keep); for (const p of log) step(c, p); assert.equal(hashWorld(c), hashWorld(w), items + ' ' + t); n++; const bad = cloneWorld(keep); for (const p of log) step(bad, p.map((x, i) => i ? NONE : x)); } if (t % 300 === 0) for (const f of w.f) f.ult = 100; keep = cloneWorld(w); log = []; }
      for (const e of step(w, q)) if (e.type === 'fur.on') on.add(e.was); log.push(q); for (const f of w.f) if (f.item === 'fur') assert.deepEqual(JSON.parse(JSON.stringify(f.k)), f.k);
    }
    assert.ok(n > 200 && on.size === 2, `${items} ${[...on]}`);
  }
});
test('ดวงครึ่งต่อครึ่ง ไม่ซ้ำสามครั้งติด และจำข้ามยกได้ ทั้งดวลและใบเริ่มยก', () => {
  let W = 0, N = 0;
  for (let salt = 1; salt <= 300; salt++) { let k = FUR.state(), run = 0, last = 0; for (let i = 0; i < 12; i++) { const w = { salt, round: 1 + (i >> 1) }, b = draw(S, w, { id: salt % 2, k }); run = b === last ? run + 1 : 1; last = b; assert.ok(run < 3, `เกลือ ${salt} ครั้ง ${i}`); W += b === WOLF; N++; Object.assign(k, { r: b === k.last ? k.r + 1 : 1, last: b, c: k.c + 1 }); if (i % 2) { const v = FUR.keep(k), n = FUR.state(v); assert.deepEqual([n.last, n.r, n.c], [k.last, Math.min(k.r, 2), k.c]); k = n; } } }
  assert.ok(Math.abs(W / N - .5) < .03, `หมาป่า ${(W / N * 100).toFixed(1)}%`);
  const w = ring(); Object.assign(w.f[0].k, { last: WOLF, r: 2, c: 5 }); nextRound(w, ['fur', 'glove']); assert.deepEqual([w.f[0].k.last, w.f[0].k.r, w.f[0].k.c, w.f[0].k.m], [WOLF, 2, 5, 1]); nextRound(w, ['glove', 'fur']); assert.equal(w.f[1].k.c, 0, 'เปลี่ยนของแล้วเริ่มนับใหม่');
  const z = [0, 0, 0], c = { n: 1, round: 2, map: w.map, salt: 9, items: ['fur', 'glove', 'fur'], wins: z, ult: z, dealt: z, seats: ['', '', ''], kept: [FUR.keep({ last: POODLE, r: 2, c: 3 }), 0, 0] }, card = readCard(JSON.parse(JSON.stringify(c))); assert.deepEqual(card.kept, c.kept); const p = open(card); assert.deepEqual([p.f[0].k.last, p.f[0].k.r, p.f[0].k.c, p.f[2].k.c], [POODLE, 2, 3, 0]); assert.ok(!('kept' in readCard({ ...c, kept: undefined }))); assert.equal(readCard({ ...c, kept: ['x', 0, 0] }).kept, undefined);
});
test('ลุ้นไม่เกินหนึ่งวินาที: ช่วงแรกโดนขัดได้ ช่วงเป็นก้อนขนตีไม่โดน แล้วค่อยเฉลย', () => {
  assert.ok(SHOW <= 60);
  const go = hit => { const w = ring(); w.f[0].ult = 100; return [w, run(w, SHOW + 3, tap('ult'), t => t === hit ? { ...NONE, atk: true } : NONE)]; };
  let [w, ev] = go(0); assert.ok(!ev.some(e => e.type === 'fur.on') && !w.f[0].k.b && w.f[0].ult < 50, 'ขัดทัน ไม้ตายหาย');
  [w, ev] = go(RISE + 4); assert.ok(ev.some(e => e.type === 'fur.on') && w.f[0].k.b && !ev.some(e => e.type === 'hit'), 'ก้อนขนตีไม่โดน'); assert.equal(w.f[0].k.n, 0);
});
test('บอตไม่รู้ผลก่อนเฉลย: สลับดวงที่ออกแล้ว บอตทุกตัวยังกดเหมือนเดิม', () => {
  let n = 0;
  for (let s = 1; s <= 4; s++) for (const level of ['mid', 'hard']) { const items = ['fur', 'umb', 'fur', 'glove'], w = createWorld({ items, seed: s * 77, salt: s, mana: true }), B = items.map(newBrain); for (let t = 0; t < 2200 && w.phase !== 'over'; t++) { if (t % 400 === 0) for (const f of w.f) f.ult = 100; const fight = w.phase === 'fight', hid = fight && w.f.some(f => f.k?.n); if (hid) { const c = cloneWorld(w), C = JSON.parse(JSON.stringify(B)); for (const f of c.f) if (f.k?.n) f.k.n = 3 - f.k.n; const D = JSON.parse(JSON.stringify(B)), a = cloneWorld(w); for (const f of w.f) if (!f.out) assert.deepEqual(think(c, f.id, C[f.id], level), think(a, f.id, D[f.id], level)); n++; } step(w, items.map((_, i) => fight && !w.f[i].out ? think(w, i, B[i], level) : NONE)); } }
  assert.ok(n > 200, `ได้ดูแค่ ${n} ครั้ง`);
});
test('จันทร์: ครบชุดอ้วนขึ้น กันแล้วผอมลง หอนแล้วหมุน และรูปจันทร์คือท่าสกิล', () => {
  let w = ring(); w.f[1].z = 1.1; run(w, 110, t => ({ ...NONE, atk: t % 6 === 0 && t < 60 })); assert.equal(w.f[0].k.m, 2);
  for (const [m, id] of [[0, 'fur_c'], [1, 'fur_s'], [2, 'fur_f']]) { w = ring(); w.f[0].k.m = m; run(w, 2, tap('skill')); assert.equal(w.f[0].move, id); w = ring(); w.f[0].k.m = m; w.f[1].z = 4; run(w, 60, { ...NONE, skillHeld: true, skill: true }); assert.equal(w.f[0].k.m, (m + 1) % 3, 'หอน'); }
  w = ring(); w.f[1].z = 1.1; run(w, 40, { ...NONE, guard: true }, t => t === 4 ? { ...NONE, atk: true } : NONE); assert.equal(w.f[0].k.m, 0);
});
test('ท่าของคน: มุดไปโผล่หลัง เหวี่ยงข้ามหลัง เหยียบจันทร์จบเองทุกทาง', () => {
  let w = ring(); w.f[1].z = 2; let ev = run(w, 60, t => ({ ...NONE, z: t < 16 ? 1 : 0, run: true, skill: t === 13 })); assert.ok(ev.some(e => e.type === 'hit' && e.move === 'fur_r'), 'มุดแล้วโดน'); assert.ok(w.f[0].z > w.f[1].z, 'อยู่ข้างหลังเขา');
  w = ring(); w.f[1].z = 1.2; ev = run(w, 70, t => ({ ...NONE, guard: t >= 2 && t < 5, skill: t === 4 }), tap('atk')); assert.ok(ev.some(e => e.type === 'fur.toss'), 'เหวี่ยง'); assert.ok(w.f[1].z < w.f[0].z - .6, 'เขาไปอยู่ข้างหลังเรา');
  for (const held of [1, 60]) for (const x of [0, 1]) { w = ring(); run(w, 130, t => ({ ...NONE, x, jump: t === 0, skill: t === 8, skillHeld: t >= 8 && t < 8 + held })); assert.ok(w.f[0].move !== 'fur_j' || w.f[0].st !== 'atk', `ค้าง ${held} ${x}`); }
});
test('พุดเดิ้ลคาบขีด: ขีดรวมไม่งอก ได้ไม่เกินสองที ไม่เอาขีดสุดท้าย หมาป่าไม่ได้ขีด', () => {
  const w = ring(), f = w.f[0], o = w.f[1]; Object.assign(f.k, { b: POODLE, t: 400, gd: 1 }); let got = 0;
  for (let i = 0; i < 5; i++) { f.x = o.x = 0; f.z = 0; o.z = 1.4; f.face = 0; f.st = o.st = 'idle'; f.y = o.y = 0; o.inv = 0; f.k.t = 400; f.mp = 600; o.mp = 1800; for (const e of run(w, 30, tap('skill'))) if (e.type === 'fur.steal') { got += e.n; assert.ok(f.mp <= 1200 + 60 && o.mp <= 1200 + 60, `${f.mp} ${o.mp}`); } }
  assert.equal(got, LOOT);
  const z = ring(); z.f[0].k.b = POODLE; z.f[0].k.t = 400; z.f[1].mp = 0; assert.ok(!run(z, 30, tap('skill')).some(e => e.type === 'fur.steal'), 'เขาไม่มีขีดก็ไม่ได้อะไร');
  for (const mp of [600, 1000]) { const y = ring(); y.f[0].k.b = POODLE; y.f[0].k.t = 400; y.f[1].mp = mp; const e = run(y, 30, tap('skill')); assert.ok(e.some(q => q.type === 'hit') && !e.some(q => q.type === 'fur.steal'), 'ขีดสุดท้ายไม่เอา'); }
  const v = ring(['fur', 'glove'], { mana: false }); v.f[0].k.b = POODLE; v.f[0].k.t = 400; assert.ok(!run(v, 30, tap('skill')).some(e => e.type === 'fur.steal'), 'ปิดระบบขีด');
});
test('ร่างอยู่ไม่เกินเวลา และหลุดเมื่อเจ็บครบ', () => {
  for (const b of [WOLF, POODLE]) for (const T of STAY) { const w = createWorld({ items: ['fur', 'glove'], practice: true }), f = w.f[0]; f.x = 6; w.f[1].x = -6; Object.assign(f.k, { b, t: T }); let n = 0; while (f.k.b && n < 2000) { step(w, [NONE, NONE]); n++; } assert.ok(n <= T + 2, `${b} ${n}`); }
});
// บอตสู้บอต: ทุกร่างต้องโดนตีบ้าง ทำเขาเจ็บบ้าง และไม่มีช่วงที่ขยับเองไม่ได้ยาวเกินไป
for (const items of [['fur', 'glove'], ['fur', 'umb', 'glove', 'amp']]) test(`บอตจับได้ทั้งสองร่าง และไม่มีใครโดนตีค้าง (${items.length} คน)`, () => {
  const took = [0, 0, 0], gave = [0, 0, 0], time = [0, 0, 0]; let worst = 0;
  for (let s = 1; s <= 10; s++) { let lock = 0, b = 0, n = 0; fight(items, s, (w, q, ev) => { const f = w.f[0]; if (n++ === 200) f.ult = 100; if (w.phase === 'fight') { time[b]++; for (const e of ev) if (e.type === 'hit') { if (e.to === 0) took[b]++; if (e.id === 0) gave[b]++; } } b = f.k.b; lock = b && ['hurt', 'stun', 'air', 'down'].includes(f.st) ? lock + 1 : 0; worst = Math.max(worst, lock); }, 2500); }
  if (process.env.SAY) console.log(items.length, { took, gave, time, worst }); for (const b of [WOLF, POODLE]) assert.ok(took[b] > 1 && gave[b] > 2, `ร่าง ${b}: โดน ${took[b]} ให้ ${gave[b]}`); assert.ok(worst < 200, `ค้างอยู่ ${worst}`); // สี่คนโดนต่อกันหลายมือ นานๆ ครั้งถึงราว 180 tick
});
test('ไม้ตายไม่ใช่ทางหนีฟรี: โดนชุดตีของชิ้นไหนอยู่ กดรัวก็ไม่หลุดกลางชุด และช่วงแรกโดนตีแล้วไม้ตายหาย', () => {
  const chain = (it, mash) => { const w = ring(['fur', it]), f = w.f[0]; w.f[1].z = .9; w.f[1].face = Math.PI; let n = 0, first = 0; for (let t = 0; t < 110; t++) { f.ult = 100; for (const e of step(w, [{ ...NONE, ult: mash && first > 0 }, { ...NONE, atk: t % 4 === 0 }])) if (e.type === 'hit' && e.to === 0) { n++; first ||= t + 1; } } return n; };
  for (const it of Object.keys(ITEMS)) if (it !== 'fur') assert.ok(chain(it, true) >= Math.min(chain(it, false), 3) , `${it} ${chain(it, true)} ${chain(it, false)}`);
  const hitAt = at => { const w = ring(), f = w.f[0], o = w.f[1]; o.z = 1; f.ult = 100; let lost = false; for (let t = 0; t < 90; t++) { const swing = (MOVES[ITEMS.glove.slots.atk].from) + 1; for (const e of step(w, [{ ...NONE, ult: t === 20 }, { ...NONE, atk: t === 20 + at - swing }])) if (e.type === 'hit' && e.to === 0) lost = true; } return [lost, f.k.b]; };
  assert.deepEqual(hitAt(8), [true, 0]); assert.equal(hitAt(24)[0], false); assert.ok(hitAt(24)[1] > 0);
});
test('ขีดเป็นศูนย์ก็เปลี่ยนรูปจันทร์ได้ด้วยหมัดฟรี และทุกรูปใช้ขีดเท่ากัน', async () => {
  const w = ring(); w.f[0].k.m = 0; let top = 0; for (let t = 0; t < 400; t++) { const f = w.f[0], o = w.f[1]; f.mp = 0; o.hp = 100; if (o.st === 'idle') { o.x = f.x; o.z = f.z + 1; f.face = 0; } step(w, [{ ...NONE, atk: t % 5 === 0 }, NONE]); top = Math.max(top, f.k.m); } assert.ok(top > 0);
  const { price } = await import('../js/mana.js'); assert.equal(new Set(['fur_c', 'fur_s', 'fur_f'].map(m => price(w.f[0], m, 'skill', FUR.slots({ k: { b: 0, m: ['fur_c', 'fur_s', 'fur_f'].indexOf(m) } }) || ITEMS.fur.slots))).size, 1);
});
test('เกินสี่คน ร่างอยู่สั้นลงและโดนน้อยทีกว่าก็หลุด สี่คนลงไปเท่าเดิม', () => {
  const life = n => { const w = ring(['fur', 'glove', 'umb', 'amp', 'cam', 'kite', 'seal', 'soul'].slice(0, n)); w.f.slice(1).forEach((f, i) => { f.x = 3 + i % 3; f.z = i - 3; }); w.f[0].ult = 100; let t = 0; for (let i = 0; i < 700; i++) { step(w, w.f.map((_, j) => ({ ...NONE, ult: !j && i === 0 }))); w.f.forEach(f => { f.hp = 100; }); if (w.f[0].k.b) t++; } return t; };
  assert.ok(Math.abs(life(2) - STAY[1]) < 20, life(2) + ''); assert.equal(life(4), life(2)); assert.ok(life(5) < life(2) * .75 && life(8) === life(5), `${life(5)} ${life(8)}`);
});
test('ตาที่ไม่มีเลขประจำตา: บอตขยับเลขสุ่มไปแค่ไหน ย้อนเวลาแล้วก็ได้สัตว์ตัวเดิม', () => {
  const got = new Set(); for (let seed = 1; seed <= 12; seed++) { const w = createWorld({ items: ['fur', 'glove'], seed: seed * 991 }); for (let t = 0; t < 120; t++) step(w, [NONE, NONE]); w.f[0].x = -4; w.f[1].x = 4;
    const out = [0, 777, 123456].map(add => { const z = cloneWorld(w); z.f[0].ult = 100; z.seed = w.seed + add; for (let t = 0; t < 60; t++) step(z, [{ ...NONE, ult: t === 0 }, NONE]); return z.f[0].k.b; }); assert.ok(out[0] > 0 && out.every(b => b === out[0]), out.join()); got.add(out[0]); } assert.equal(got.size, 2);
});
