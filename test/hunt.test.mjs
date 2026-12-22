import test from 'node:test'; import assert from 'node:assert/strict';
import { fresh, load, offers, route, won, lost, clue, weekOf, LAWS, START, KEEP } from '../js/loot.js';
import { createWorld, step, NONE, ITEMS, ARENA, ROCK } from '../js/sim.js'; import { think, newBrain } from '../js/bot.js';
const ALL = [...START, 'n1', 'n2', 'n3', 'n4', 'n5'];
const world = (law, o = {}) => { const w = createWorld({ items: ['glove', 'umb'], law, seed: 5, ...o }); w.phase = 'fight'; w.pt = 0; return w; }, run = (w, n, a = NONE, b = NONE) => { const ev = []; for (let i = 0; i < n; i++) ev.push(...step(w, [a, b])); return ev; };

test('เบาะแสได้สัปดาห์ละ 2 ทบได้ 8 และถอยนาฬิกาไม่ได้เพิ่ม', () => {
  const s = fresh(100, 9); s.tick = 1; const L = w => load(JSON.stringify(s), ALL, w, 1).tick; assert.equal(L(100), 1); assert.equal(L(101), 3); assert.equal(L(103), 7); assert.equal(L(150), KEEP); assert.equal(L(90), 1);
  const mon = Date.UTC(2026, 11, 21); assert.equal(weekOf(mon) - weekOf(mon - 1), 1); assert.equal(weekOf(mon + 6.9 * 864e5), weekOf(mon));
});
test('ข้อมูลที่เก็บไว้เสียหาย ไม่ทำให้เกมพังและของเริ่มต้นยังอยู่', () => {
  for (const raw of ['', 'null', '[]', '{"v":1}', '{"v":1,"own":[1,"x","n1","n1"],"tick":-4,"offers":[{}],"clues":{"n1":99}}']) { const s = load(raw, ALL, 5, 7); for (const k of START) assert.ok(s.own.includes(k)); assert.ok(s.tick >= 0 && s.tick <= KEEP); assert.equal(offers(s, ALL).length, 3); }
  assert.deepEqual(load('{"v":1,"own":["n1","n1"]}', ALL, 5, 7).own, [...START, 'n1']);
});
test('สามใบเดิมจนกว่าจะล่าจบ และไม่เสียเบาะแสถ้าแพ้', () => {
  const s = fresh(1, 3), a = JSON.stringify(offers(s, ALL)); assert.equal(JSON.stringify(offers(load(JSON.stringify(s), ALL, 1, 99), ALL)), a); lost(s); assert.equal(s.tick, KEEP); assert.notEqual(JSON.stringify(offers(s, ALL)), a);
});
test('ชนะได้ของแน่นอน เก็บครบทุกชิ้นได้ แล้วเหลือแต่โจรร่างโหด', () => {
  const s = fresh(1, 3); let n = 0; while (offers(s, ALL).some(o => o.fresh)) { const o = offers(s, ALL).find(o => o.fresh); assert.ok(!s.own.includes(o.item)); assert.equal(won(s, o), true); n++; } assert.equal(n, 5); assert.equal(s.own.length, ALL.length); assert.equal(s.tick, KEEP - 5);
  assert.equal(won(s, offers(s, ALL)[0]), false); assert.equal(s.tick, KEEP - 5);
  const z = fresh(1, 4); z.tick = 0; assert.ok(offers(z, ALL).every(o => !o.fresh));
});
test('เส้นทาง 300 รอบ: กฎสองข้อไม่ซ้ำไม่ขัดกัน ห้องไม่เฉลยของรางวัล', () => {
  const s = fresh(1, 11), kinds = new Set(); for (let i = 0; i < 300; i++) { for (const o of offers(s, ALL)) { const [a, b] = o.laws; assert.notEqual(a, b); assert.ok(!(o.laws.includes('sumo') && o.laws.includes('glass'))); kinds.add([...o.laws].sort().join()); const r = route(s, o, ALL); assert.equal(r.rooms.length, 3); for (const q of r.rooms.slice(0, 2)) { assert.notEqual(q.foe, o.item); assert.ok(!q.lend.includes(o.item)); assert.ok(new Set(q.lend).size === q.lend.length && q.lend.length >= 2); } assert.equal(r.rooms[2].foe, o.item); assert.deepEqual(r.rooms[2].laws, o.laws); } lost(s); } assert.equal(kinds.size, 14);
});
test('คำใบ้สะสมไม่เกิน 3', () => { const s = fresh(1, 1); for (let i = 0; i < 5; i++) clue(s, 'n1'); assert.equal(s.clues.n1, 3); });

test('น้ำแข็ง: ปล่อยจอยแล้วไถลไกลกว่าพื้นปกติ', () => { const go = law => { const w = world(law), f = w.f[0]; Object.assign(f, { x: -6, z: 0 }); w.f[1].z = 6; run(w, 40, { ...NONE, x: 1, run: true }); const x = f.x; run(w, 60); return f.x - x; }; assert.ok(go(['ice']) > go([]) + 1.2); });
test('แรงดึงดูดต่ำ: โดดสูงและลอยนานกว่าเดิม', () => { const go = law => { const w = world(law); let n = 0, top = 0; step(w, [{ ...NONE, jump: true }, NONE]); do { step(w, [NONE, NONE]); n++; top = Math.max(top, w.f[0].y); } while (w.f[0].y > 0 && n < 300); return [n, top]; }; const a = go([]), b = go(['moon']); assert.ok(b[0] > a[0] * 1.8 && b[1] > a[1] * 1.8); });
test('ลม: พัดตามทิศที่เตือน และคนยืนเฉยๆ ไม่ถูกพัดตกฉาก', () => { const w = world(['wind']); const ev = run(w, 60), g = ev.find(e => e.type === 'gust'); assert.ok(g); const x = w.f[0].x, z = w.f[0].z; run(w, 150); assert.ok((w.f[0].x - x) * g.x + (w.f[0].z - z) * g.z > 1); run(w, 1500); assert.ok(w.f.every(f => !f.out)); });
test('หินตก: เตือนอย่างน้อย 1 วินาที เดินออกแล้วไม่โดน ยืนเฉยแล้วโดน', () => { assert.ok(ROCK >= 60); const w = world(['rain']); run(w, 95); assert.equal(w.rocks.length, 1); const me = w.f.find(f => Math.hypot(f.x - w.rocks[0].x, f.z - w.rocks[0].z) < .5), hp = me.hp; run(w, ROCK); assert.ok(me.hp < hp);
  const u = world(['rain']); run(u, 95); const i = u.f.findIndex(f => Math.hypot(f.x - u.rocks[0].x, f.z - u.rocks[0].z) < .5), q = { ...NONE, z: 1 }; run(u, ROCK, i ? NONE : q, i ? q : NONE); assert.equal(u.f[i].hp, 100); });
test('ตีไม่เจ็บ: พลังไม่ลดแต่ปลิวไกลขึ้น   ตัวแก้ว: เจ็บเกินสองเท่า', () => { const go = law => { const w = world(law); Object.assign(w.f[0], { x: 0, z: 0, face: Math.PI / 2 }); Object.assign(w.f[1], { x: 1.2, z: 0 }); run(w, 1, { ...NONE, skill: true }); const ev = run(w, 60), h = ev.find(e => e.type === 'hit'); return { hp: w.f[1].hp, x: w.f[1].x, h }; }; const a = go([]), s = go(['sumo']), g = go(['glass']); assert.ok(a.h && s.h && g.h); assert.equal(s.hp, 100); assert.ok(100 - g.hp > (100 - a.hp) * 1.9); });
test('จอมโจรสลับของครั้งเดียวเมื่อพลังเหลือครึ่ง ของค้างหายหมด เราเสียการบังคับไม่ถึงวินาที', () => {
  const w = world([], { items: ['amp', 'cam'] }); w.sly = 1; w.f[1].hp = 50; w.f[1].film = 0; const ev = run(w, 1); assert.equal(ev.filter(e => e.type === 'steal').length, 1); assert.deepEqual(w.f.map(f => f.item), ['cam', 'amp']); assert.equal(w.f[0].film, 3);
  let n = 0; while (w.f[0].st === 'stun') { step(w, [NONE, NONE]); n++; } assert.ok(n < 60); assert.equal(run(w, 200).filter(e => e.type === 'steal').length, 0); assert.deepEqual(w.f.map(f => f.item), ['cam', 'amp']);
});
test('ทุกคู่กฎจบเอง บอตเล่นได้ครบทุกของ และไม่มีค่าพัง', () => {
  const ks = Object.keys(LAWS), items = Object.keys(ITEMS); let n = 0, steal = 0; for (const a of ks) for (const b of ks) if (a < b && !(a === 'glass' && b === 'sumo')) for (const it of items) { const w = createWorld({ items: [items[(items.indexOf(it) + 1 + n % (items.length - 1)) % items.length], it], law: [a, b], seed: ++n * 31 }), B = [newBrain(), newBrain()]; w.sly = 1; w.time = 15 * 60; let t = 0; while (w.phase !== 'over' && t++ < 120 * 60) for (const e of step(w, [think(w, 0, B[0], 'mid'), think(w, 1, B[1], n % 2 ? 'hard' : 'mid')])) if (e.type === 'steal') steal++; assert.equal(w.phase, 'over', a + b + it); assert.ok(w.f.every(f => Number.isFinite(f.x + f.y + f.z + f.hp))); } assert.ok(steal > 8);
});
test('ไม่มีกฎ = โลกเดิมทุกค่า ออนไลน์จึงไม่เปลี่ยน', () => { const w = createWorld(); assert.ok(!('law' in w) && !('rocks' in w)); });
