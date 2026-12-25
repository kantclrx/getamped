// ผ้าคลุมขนจันทร์ (ตัวลอง): แปลงร่างแล้วย้อนเวลาได้ ไม่มีร่างไหนโดนตีค้างจนขยับไม่ได้ บอตจับได้ทั้งสองร่าง
process.env.TRY = 'fur'; import test from 'node:test'; import assert from 'node:assert/strict';
const { createWorld, step, NONE } = await import('../js/sim.js'), { think, newBrain } = await import('../js/bot.js'), { cloneWorld, hashWorld } = await import('../js/net.js'), { WOLF, POODLE, STAY } = await import('../js/kits/fur.js');
const rand = s => () => (s = s * 48271 % 2147483647) / 2147483647;
const fight = (items, s, each, max = 4000) => { const w = createWorld({ items, seed: s * 101 + 3, salt: s }), B = items.map(newBrain); for (let t = 0; t < max && w.phase !== 'done'; t++) { const q = items.map((_, i) => w.phase === 'fight' && !w.f[i].out ? think(w, i, B[i], 'mid') : NONE); each(w, q, step(w, q)); } return w; };

test('ย้อนเวลาคร่อมการแปลงร่างแล้วได้ผลเดิมทุก tick', () => {
  for (const items of [['fur', 'glove'], ['umb', 'fur'], ['fur', 'glove', 'fur', 'umb']]) {
    const w = createWorld({ items, seed: 7 }), R = rand(31), on = new Set(); let keep = null, log = [], n = 0;
    for (let t = 0; t < 2600; t++) {
      const q = items.map(() => { const a = R() * 6.3; return { ...NONE, x: Math.sin(a), z: Math.cos(a), run: R() < .6, atk: R() < .1, skill: R() < .06, jump: R() < .03, ult: R() < .02, guard: R() < .15 }; });
      if (t % 12 === 0) { if (keep) { const c = cloneWorld(keep); for (const p of log) step(c, p); assert.equal(hashWorld(c), hashWorld(w), items + ' ' + t); n++; const bad = cloneWorld(keep); for (const p of log) step(bad, p.map((x, i) => i ? NONE : x)); } keep = cloneWorld(w); log = []; }
      for (const e of step(w, q)) if (e.type === 'fur.on') on.add(e.was); log.push(q); for (const f of w.f) if (f.item === 'fur') assert.deepEqual(JSON.parse(JSON.stringify(f.k)), f.k);
    }
    assert.ok(n > 200 && on.size === 2, `${items} ${[...on]}`);
  }
});
test('ร่างอยู่ไม่เกินเวลา และหลุดเมื่อเจ็บครบ', () => {
  for (const b of [WOLF, POODLE]) { const w = createWorld({ items: ['fur', 'glove'], practice: true }), f = w.f[0]; f.x = 6; w.f[1].x = -6; Object.assign(f.k, { b, t: STAY }); let n = 0; while (f.k.b && n < 2000) { step(w, [NONE, NONE]); n++; } assert.ok(n <= STAY + 2, `${b} ${n}`); }
});
// บอตสู้บอต: ทุกร่างต้องโดนตีบ้าง ทำเขาเจ็บบ้าง และไม่มีช่วงที่ขยับเองไม่ได้ยาวเกินไป
for (const items of [['fur', 'glove'], ['fur', 'umb', 'glove', 'amp']]) test(`บอตจับได้ทั้งสองร่าง และไม่มีใครโดนตีค้าง (${items.length} คน)`, () => {
  const took = [0, 0, 0], gave = [0, 0, 0], time = [0, 0, 0]; let worst = 0;
  for (let s = 1; s <= 6; s++) { let lock = 0, b = 0; fight(items, s, (w, q, ev) => { const f = w.f[0]; if (w.phase === 'fight') { time[b]++; for (const e of ev) if (e.type === 'hit') { if (e.to === 0) took[b]++; if (e.id === 0) gave[b]++; } } b = f.k.b; lock = b && ['hurt', 'stun', 'air', 'down'].includes(f.st) ? lock + 1 : 0; worst = Math.max(worst, lock); }); }
  if (process.env.SAY) console.log(items.length, { took, gave, time, worst }); for (const b of [WOLF, POODLE]) assert.ok(took[b] > 2 && gave[b] > 2, `ร่าง ${b}: โดน ${took[b]} ให้ ${gave[b]}`); assert.ok(worst < 200, `ค้างอยู่ ${worst}`); // สี่คนโดนต่อกันหลายมือ นานๆ ครั้งถึงราว 180 tick (วัด 60 ตา ก่อนปรับสมดุล 151 หลังปรับ 180)
});
