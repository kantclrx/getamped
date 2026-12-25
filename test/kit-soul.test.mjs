// กติกาของดาบวิญญาณขี้งอน: อารมณ์ เรียกชื่อ งอน ง้อ แหย่ รอยฟันที่ขาดทีหลัง
import test from 'node:test'; import assert from 'node:assert/strict';
import { createWorld, step, NONE, MOVES } from '../js/sim.js'; import { think, newBrain } from '../js/bot.js';
import SOUL, { FULLM, START, RELEASE, SULK, CALL, HUSH } from '../js/kits/soul.js';
const mk = (gap = 1.5, foe = 'glove') => { const w = createWorld({ items: ['soul', foe], mana: false }); w.phase = 'fight'; w.f[0].x = -gap / 2; w.f[1].x = gap / 2; w.f[0].z = w.f[1].z = 0; w.f[0].face = Math.PI / 2; w.f[1].face = -Math.PI / 2; return w; };
const run = (w, n, a = () => ({}), b = () => ({})) => { const ev = []; for (let i = 0; i < n; i++) ev.push(...step(w, [{ ...NONE, ...a(i, w.f[0]) }, { ...NONE, ...b(i, w.f[1]) }]).map(e => ({ ...e, tick: i }))); return ev; };
const at0 = o => i => i === 0 ? o : {}, has = (ev, t, f = () => true) => ev.some(e => e.type === t && f(e)), HOLD = i => ({ skill: i === 0, skillHeld: i < 30 });
const reset = (w, gap = 1.5) => { run(w, 130); for (const [i, s] of [[0, -1], [1, 1]]) Object.assign(w.f[i], { x: s * gap / 2, z: 0, y: 0, vx: 0, vz: 0, vy: 0, st: 'idle', t: 0, face: -s * Math.PI / 2, hp: 100 }); };
const sulk = w => Object.assign(w.f[0].k, { m: 0, off: SULK, x: 0, z: -3, fx: 0, fz: -3, fly: 0, poke: 0 });

test('โดนด้วยท่าใหม่ อารมณ์ขึ้น   โดนด้วยท่าเดิม อารมณ์ลง', () => {
  const w = mk(); run(w, 40, at0({ skill: true })); const a = w.f[0].k.m; assert.ok(a > START + 20, 'ใหม่ ' + a); reset(w); const b = w.f[0].k.m; const ev = run(w, 40, at0({ skill: true })); assert.ok(w.f[0].k.m < b, `ซ้ำ ${b} -> ${w.f[0].k.m}`); assert.ok(has(ev, 'soul.mood', e => e.why === 'again'));
});
test('สลับสามท่า วงเต็มแล้วค้างไว้ ไม่ลดเอง', () => {
  const w = mk(); w.f[0].k.m = START; for (const b of [{ skill: true }, { atk: true }]) { run(w, 60, at0(b)); reset(w); } run(w, 40, i => i < 1 ? { x: 1, run: true } : i < 14 ? { x: 1, run: true } : i === 14 ? { x: 1, run: true, atk: true } : {}); assert.equal(w.f[0].k.m, FULLM); run(w, 300); assert.equal(w.f[0].k.m, FULLM);
});
test('มือใหม่กดปุ่มเดียว: ตีชุดธรรมดาฟันลมหลายครั้งแรกยังไม่งอน แต่ท่าสกิลซ้ำๆ งอนเร็วกว่า', () => {
  const huffAt = key => { const w = mk(9); w.f[1].z = 5; return run(w, 1500, (i, f) => ({ [key]: f.st === 'idle' })).find(e => e.type === 'soul.huff')?.tick ?? 9999; };
  assert.ok(huffAt('atk') > 100, 'ตีธรรมดา ' + huffAt('atk')); assert.ok(huffAt('skill') < 400, 'สกิล ' + huffAt('skill'));
});
test('เรียกชื่อสำเร็จ: ร่างใหม่อยู่ 5 วินาทีแล้วหมดเอง ท่าเปลี่ยน', () => {
  const w = mk(9); w.f[0].k.m = FULLM; const ev = run(w, 90, HOLD); assert.ok(has(ev, 'soul.free')); assert.ok(w.f[0].k.rel > 0); assert.equal(SOUL.slots(w.f[0]).atk, 'soul_A'); const e2 = run(w, RELEASE); assert.ok(has(e2, 'soul.fade')); assert.equal(w.f[0].k.rel, 0); assert.equal(SOUL.slots(w.f[0]), null);
});
test('วงไม่เต็ม กดค้างเรียกไม่ได้', () => { const w = mk(9); w.f[0].k.m = 99; assert.ok(!has(run(w, 90, HOLD), 'soul.free')); });
test('ตีเข้าไปตอนกำลังเรียก แมวไม่ออกมา วงหายเกือบครึ่ง', () => {
  const w = mk(1.5); w.f[0].k.m = FULLM; const ev = run(w, 90, HOLD, i => ({ atk: i === 18 })); assert.ok(has(ev, 'soul.hush', e => e.call === 1)); assert.ok(!has(ev, 'soul.free')); assert.ok(w.f[0].k.m <= 62);
});
test('ร่างใหม่ไกลขึ้นจริง แต่ไม่ได้แรงขึ้นมาก', () => {
  for (const [a, b] of [['soul_1', 'soul_A'], ['soul_2', 'soul_B'], ['soul_3', 'soul_C']]) { assert.ok(MOVES[b].reach > MOVES[a].reach + .4); assert.ok(MOVES[b].dmg - MOVES[a].dmg <= 2); assert.ok(MOVES[b].from > MOVES[a].from); }
  assert.ok(MOVES.soul_x.dmg <= MOVES.soul_s.dmg + 1);
});
test('ข่วนแล้วเงียบ: ฟันผ่านไปก่อน เจ็บตอนกระดิ่งดัง กันได้ และตีเจ้าของก่อนก็ยกเลิก', () => {
  const go = (b, fix) => { const w = mk(3); w.f[0].k.rel = 200; fix?.(w); return run(w, 90, at0({ skill: true }), (i, f) => b(i, f, w)); };
  const a = go(() => ({})), pass = a.find(e => e.type === 'soul.line'), hit = a.find(e => e.type === 'hit'); assert.ok(pass && hit); assert.ok(hit.tick - pass.tick >= HUSH - 6, `${pass.tick} ${hit.tick}`); assert.ok(a.some(e => e.type === 'soul.click' && e.tick === hit.tick));
  const g = go((i, f, w) => ({ guard: i > 32 })); assert.ok(g.some(e => e.type === 'block') && !g.some(e => e.type === 'hit'), 'กัน');
  const w = mk(3); w.f[0].k.rel = 200; let pushed = 0; const c = run(w, 90, at0({ skill: true }), () => { if (w.f[0].k.cut.t === 14 && !pushed) { pushed = 1; w.f[1].x = w.f[0].x - .9; w.f[1].z = w.f[0].z; w.f[1].face = Math.PI / 2; return { atk: true }; } return {}; });
  assert.ok(c.some(e => e.type === 'hit' && e.id === 1), 'ตีเจ้าของโดน'); assert.ok(!c.some(e => e.type === 'hit' && e.move === 'soul_x')); assert.ok(has(c, 'soul.hush'));
});
test('งอนแล้วเหลือมือเปล่า: ท่าเบากว่า และเดินไปหาแล้วได้คืน', () => {
  const w = mk(9); sulk(w); assert.equal(SOUL.slots(w.f[0]).atk, 'j1'); w.f[0].x = 0; w.f[0].z = -1; const ev = run(w, 60, () => ({ z: -1 })); assert.ok(has(ev, 'soul.back', e => e.how === 'bonk')); assert.equal(w.f[0].k.off, 0); assert.ok(w.f[0].k.m >= 60);
});
test('ก้มขอโทษจากไกลๆ ได้คืน   ปล่อยไว้มันกลับเองใน 4.5 วินาที   อัลติเรียกกลับทันที', () => {
  let w = mk(9); sulk(w); assert.ok(has(run(w, 80, at0({ skill: true })), 'soul.back', e => e.how === 'bow')); w = mk(9); sulk(w); assert.ok(has(run(w, SULK + 2), 'soul.back', e => e.how === 'self')); assert.ok(SULK <= 300);
  w = mk(3); sulk(w); w.f[0].ult = 100; assert.ok(has(run(w, 8, at0({ ult: true })), 'soul.back', e => e.how === 'ult'));
});
test('คู่ต่อสู้แหย่ดาบ: ครั้งแรกมันหนี ครั้งที่สองมันฟาดกลับและหายงอน', () => {
  const w = mk(9), f = w.f[0], o = w.f[1]; sulk(w); const poke = () => { o.x = f.k.x + 1; o.z = f.k.z; o.face = -Math.PI / 2; o.st = 'idle'; return run(w, 40, () => ({}), at0({ atk: true })); };
  assert.ok(has(poke(), 'soul.poke')); assert.ok(f.k.off > 0); const hp = o.hp, ev = poke(); assert.ok(has(ev, 'soul.snap')); assert.ok(o.hp < hp); assert.equal(f.k.off, 0); assert.equal(f.k.m, FULLM);
});
test('อารมณ์ดีจัด แมวตบของที่ยิงมาทิ้งหนึ่งครั้ง อารมณ์ไม่ดีไม่ช่วย', () => {
  for (const [m, want] of [[90, true], [50, false]]) { const w = mk(5, 'amp'); w.f[0].k.m = m; const ev = run(w, 130, () => ({}), at0({ skill: true })); assert.ok(has(ev, 'swing', e => e.id === 1)); assert.equal(has(ev, 'soul.swat'), want, 'อารมณ์ ' + m); assert.equal(has(ev, 'hit', e => e.id === 1), !want); if (want) assert.ok(w.f[0].k.m <= 61); }
});
test('ดาบลากเจ้าของ: ลากตกขอบได้จริง', () => { const w = mk(9), f = w.f[0]; f.x = w.R - 1.6; f.z = 0; f.face = Math.PI / 2; w.f[1].x = -5; const ev = run(w, 60, i => i < 4 ? { x: 1, run: true } : i === 4 ? { x: 1, run: true, skill: true } : {}); assert.ok(has(ev, 'swing', e => e.move === 'soul_r')); assert.ok(['fall', 'ledge', 'climb'].includes(f.st) || f.out || Math.hypot(f.x, f.z) > w.R - .5, f.st); });
test('ขี่ดาบเด้ง: โดนแล้วเด้งขึ้นมาต่อได้ พลาดแล้วดาบติดพื้น', () => {
  const hit = mk(1.0), a = run(hit, 60, i => ({ jump: i === 0, skill: i === 8 })); assert.ok(has(a, 'soul.boing')); const miss = mk(6), b = run(miss, 60, i => ({ jump: i === 0, skill: i === 8 })); assert.ok(!has(b, 'soul.boing')); assert.ok(miss.f[0].stun >= 24 || miss.f[0].st === 'atk');
});
test('จุดอ่อนที่ใช้บอกผู้เล่นครบสามข้อ สั้น และอ้างท่าที่มีจริง', () => { assert.equal(SOUL.weak.length, 3); for (const x of SOUL.weak) { assert.ok(x.text.length <= 70, x.text); for (const id of x.on || []) assert.ok(MOVES[id], id); } });
test('ข้อมูลที่เก็บเป็น JSON ธรรมดาและไม่บวม ตลอดการสู้ของบอต', () => {
  const w = mk(4, 'umb'), b = [newBrain?.(3), newBrain?.(4)]; let big = 0; for (let i = 0; i < 1500 && w.phase === 'fight'; i++) { step(w, [think(w, 0, b[0], 'hard') || NONE, think(w, 1, b[1], 'hard') || NONE]); const s = JSON.stringify(w.f[0].k); assert.deepEqual(JSON.parse(s), w.f[0].k); big = Math.max(big, s.length); } assert.ok(big < 320, big); assert.ok(CALL >= 40);
});
