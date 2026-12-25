// คำอธิบายท่า: ทุกท่าที่คนกดได้ต้องมีข้อความ สั้นพอ และฉากสาธิตต้องเล่นท่านั้นจริง   เพิ่มของใหม่แล้วลืมเขียน ไฟล์นี้จะบอก
import test from 'node:test'; import assert from 'node:assert';
import { createWorld, step, NONE, MOVES, ITEMS } from '../js/sim.js'; import { SLOTS, GUIDE, slotsOf } from '../js/moves.js'; import { KITS } from '../js/kits/index.js'; import { MANA, capOf } from '../js/mana.js';
import { groups, guideOf, tipOf, wide, MAX, Show, priceOf, slotCost } from '../js/guide.js';
const K = Object.keys(ITEMS), rows = it => groups(it).flatMap(g => g.rows);
// คืนรายการที่ผิดของหนึ่งข้อความ
const flaw = t => !Array.isArray(t) || t.length !== 2 || t.some(x => typeof x !== 'string' || !x.trim()) ? 'ไม่มีข้อความ' : t.some((x, i) => wide(x) > MAX[i]) ? 'ยาวเกิน' : '';

test('ทุกช่องของทุกชิ้นมีคำอธิบายที่สั้นพอ', () => {
  const bad = []; for (const it of K) { assert.ok(guideOf(it), it + ' ไม่มี guide'); if (!guideOf(it).rule || wide(guideOf(it).rule) > 90) bad.push(it + ' rule ไม่มีหรือยาวเกิน'); for (const [k] of SLOTS) { const id = ITEMS[it].slots[k], f = id && flaw(tipOf(it, id)); if (f) bad.push(`${it} ${k} ${id}: ${f}`); } for (const r of rows(it)) { const f = flaw([r.what, r.when]); if (f) bad.push(`${it} ${r.press} ${r.id}: ${f}`); } }
  assert.deepEqual(bad, []);
});
test('ไม่มีข้อความของท่าที่ไม่มีอยู่จริง หรือเขียนไว้แล้วไม่ได้แสดง', () => {
  for (const it of K) { const g = guideOf(it), on = new Set(rows(it).map(r => r.id)); for (const id of Object.keys(g.tips)) { assert.ok(MOVES[id], `${it}: ไม่มีท่า ${id}`); assert.ok(on.has(id), `${it}: ${id} มีข้อความแต่ไม่อยู่ในรายการ`); } for (const [a, b] of Object.entries(g.also || {})) assert.ok(MOVES[a] && on.has(b), `${it}: also ${a}`); }
  for (const id of Object.keys(GUIDE.base.tips)) assert.equal(flaw(GUIDE.base.tips[id]), '');
});
// เล่นมั่วๆ ทุกปุ่ม ท่าไหนออกมาได้ต้องมีในรายการ หรือเป็นท่าต่อของท่าในรายการ   สภาพที่ปุ่มเปลี่ยนท่าจึงหลุดไม่ได้
test('เล่นจริงแบบสุ่ม ไม่มีท่าที่คนกดออกมาแล้วไม่มีคำอธิบาย', () => {
  let seed = 5; const R = () => (seed = seed * 48271 % 2147483647) / 2147483647, bad = new Set();
  for (const it of K) {
    const g = guideOf(it), ok = new Set([...rows(it).map(r => r.id), ...Object.keys(g.also || {})]); for (const id of ok) { const m = MOVES[id]; if (m.chain) ok.add(m.chain); if (m.parry) ok.add(m.parry.to); }
    for (let n = 0; n < 8; n++) {
      const w = createWorld({ items: [it, K[Math.floor(R() * K.length)]], practice: true, mana: false, seed: 3 + n }), c = [NONE, NONE], hold = [0, 0];
      for (let t = 0; t < 4000; t++) {
        if (t % 500 === 0) w.f[0].ult = 100;
        step(w, [0, 1].map(i => {
          if (t % (6 + i)) return { ...c[i], atk: false, skill: false, jump: false, ult: false }; const f = w.f[i], o = w.f[1 - i], a = R() < .6 ? Math.atan2(o.x - f.x, o.z - f.z) : R() * 6.3, mv = R() < .7 ? 1 : 0;
          if (hold[i] > 0) hold[i]--; const skill = R() < .3; if (skill && R() < .4) hold[i] = 2 + Math.floor(R() * 14); return c[i] = { x: Math.sin(a) * mv, z: Math.cos(a) * mv, run: R() < .5, atk: R() < .3, skill, jump: R() < .1, ult: R() < .05, guard: R() < .2, skillHeld: hold[i] > 0 };
        }));
        const f = w.f[0]; if (f.st === 'atk' && !ok.has(f.move) && MOVES[f.move].kit === (KITS[it] ? it : undefined)) bad.add(`${it}: ${f.move} (${MOVES[f.move].name})`);
        for (const id of Object.values(slotsOf(f))) if (id && !ok.has(id)) bad.add(`${it}: ช่อง ${id}`);
      }
    }
  }
  assert.deepEqual([...bad], []);
});
// ท่าที่เกิดผลกับตัวเราเองหรือของของเรา ไม่ต้องโดนหุ่นก็ถือว่าเห็นผลแล้ว
const CALM = new Set(['gh', 'cl', 'kite_up', 'kite_w', 'soul_b', 'ring_v', 'hero_p', 'fur_u', 'fur_ps']);
test('ฉากสาธิตทุกฉากออกท่าที่บอกไว้ เห็นผลกับหุ่น และจบเองทุกครั้งเหมือนเดิม', () => {
  const bad = []; for (const it of K) for (const r of rows(it)) {
    const play = () => { const s = new Show(it, r); let did = false, hit = false, n = 0; while (!s.done && n++ < 900) { for (const e of s.tick()) if (e.type === 'hit' && e.to === 1) hit = true; if (s.w.f[0].st === 'atk' && s.w.f[0].move === r.id) did = true; if (s.w.f[0].st === 'fall') bad.push(`${it} ${r.id} เราตกฉาก`); } return [did, hit, s.t].join(); };
    const a = play(), [did, hit, t] = a.split(','); if (did !== 'true') bad.push(`${it} ${r.press} ${r.id} ท่าไม่ออก`); if (hit !== 'true' && !CALM.has(r.id)) bad.push(`${it} ${r.press} ${r.id} ไม่โดนหุ่น`); if (+t >= 620) bad.push(`${it} ${r.id} ไม่จบ`); if (a !== play()) bad.push(`${it} ${r.id} เล่นซ้ำไม่เหมือนเดิม`);
  }
  assert.deepEqual(bad, []);
});
test('ท่าที่เขียนว่าทะลุกันหรือให้ใช้ตอนเขายืนกัน โดนคนที่ยกกันค้างจริง', () => {
  const bad = []; for (const it of K) for (const r of rows(it)) {
    if (!/ทะลุกัน|กันไม่ได้/.test(r.what + r.when) && !/เขายืนกัน/.test(r.when)) continue;
    const s = new Show(it, r); s.scene.foe = [{ a: 0, b: 500, words: ['guard'] }]; s.again(); let first = ''; for (let n = 0; n < 330 && !first; n++) first = s.tick().find(e => ['hit', 'block'].includes(e.type) && e.to === 1)?.type || ''; if (first !== 'hit') bad.push(`${it} ${r.id} ${first || 'ไม่ถึงตัว'}`);
  }
  assert.deepEqual(bad, []);
});
test('ราคาขีดในรายการมาจากกติกาจริง: ท่าตีกับอัลติไม่คิด ไม่มีท่าไหนแพงกว่าที่เก็บได้', () => {
  for (const it of K) { for (const r of rows(it)) { const n = priceOf(it, r), cap = capOf({ item: it }); assert.ok(n >= 0 && n <= cap, `${it} ${r.id} ${n}`); if (!/สกิล/.test(r.press) && !r.extra) assert.equal(n, 0, `${it} ${r.id}`); } for (const [k] of SLOTS) if (ITEMS[it].slots[k]) assert.ok(slotCost(it, k) >= 0, `${it} ${k}`); }
  assert.deepEqual(['atk', 'skill', 'hold', 'rskill', 'gskill', 'ult'].map(k => slotCost('glove', k)), [0, MANA.tap, MANA.tap + MANA.more, MANA.combo, MANA.combo, 0]);
});
test('ท่าสวนที่บอกว่ารับท่าหนักไม่ได้ รับไม่ได้จริง', () => {
  for (const it of K) for (const r of rows(it)) if (MOVES[r.id].parry) assert.equal(/ท่าหนัก/.test(r.when) && /ไม่ได้/.test(r.when), !MOVES[r.id].parry.heavy, `${it} ${r.id}`);
});
