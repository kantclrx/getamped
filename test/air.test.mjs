// กระโดด+สกิลของนวม (ร่างลวง) และของกล้อง (ภาพเซลฟี่)
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, step, NONE, ARENA, MOVES, FAKE, SNAP, FRAME, LATE } from '../js/sim.js';
import { think, newBrain } from '../js/bot.js';
import { hashWorld, flipWorld, flipEvent, stateText, readState } from '../js/net.js';
const mk = (items, a = -1, b = 5) => { const w = createWorld({ items }); w.phase = 'fight'; w.pt = 0; w.f.forEach((f, i) => Object.assign(f, { x: [a, b, 0, 0][i], z: [0, 0, 5, -5][i], face: i ? -Math.PI / 2 : Math.PI / 2 })); return w; };
const run = (w, n, ...who) => { const ev = []; for (let i = 0; i < n; i++) ev.push(...step(w, w.f.map((f, j) => ({ ...NONE, ...(who[j]?.(i, f) || {}) }))).map(e => ({ ...e, i }))); return ev; };
const has = (ev, t) => ev.find(e => e.type === t), leap = (more = {}) => i => ({ jump: i === 0, skill: i === 8, ...(i > 8 ? more : {}) });
const glove = (a, b, foe = 'umb') => mk(['glove', foe], a, b), cam = (a, b, foe = 'umb') => mk(['cam', foe], a, b);
const doll = (x = 0, y = 1.2, z = 0, o = {}) => ({ x, y, z, vy: 0, face: 0, t: 20, len: FAKE, used: 0, pose: 0, ...o }), pic = (x = 0, y = 1.1, z = 0, o = {}) => ({ x, y, z, face: 0, t: 20, len: SNAP, ...o });
const tap = i => ({ skill: i === 0 });

/* ---------- ร่างลวงของนวม ---------- */
test('ร่างลวง: ค้างกลางอากาศตรงที่ทิ้ง อยู่ได้จำกัด แล้วแฟบเอง', () => {
  const w = glove(), ev = run(w, 40, leap()), k = w.f[0].fake; assert.ok(has(ev, 'fake')); assert.ok(k.y > .9); const y = k.y; run(w, 60); assert.equal(w.f[0].fake.y, y);
  assert.ok(has(run(w, FAKE), 'hungout')); assert.equal(w.f[0].fake, null);
});
test('ร่างลวง: ดันก้านแล้วตัวจริงพุ่งหนีออกไป ไม่ดันแล้วทิ้งตัวลงตรงๆ', () => {
  const a = glove(); run(a, 40, leap({ x: -1 })); assert.ok(a.f[0].fake.x - a.f[0].x > 1.5); const b = glove(); run(b, 30, leap()); assert.ok(Math.abs(b.f[0].x - b.f[0].fake.x) < .3); assert.equal(b.f[0].y, 0);
});
test('ร่างลวง: มีได้ทีละตัว กดซ้ำคือสลับ ไม่ใช่ทิ้งเพิ่ม และทิ้งได้ครั้งเดียวต่อการลอยหนึ่งครั้ง', () => {
  const w = glove(), ev = run(w, 60, i => ({ jump: i === 0, skill: i === 8 || i === 30 || i === 42, x: i > 8 && i < 25 ? -1 : 0 })); assert.equal(ev.filter(e => e.type === 'fake').length, 1); assert.equal(ev.filter(e => e.type === 'fakeswap').length, 1);
  const q = glove(); q.f[0].fake = doll(2, 1.4); q.f[0].y = 1; q.f[0].st = 'jump'; const e2 = run(q, 40, i => ({ skill: i === 0 || i === 14 })); assert.ok(has(e2, 'fakeswap')); assert.equal(has(e2, 'fake'), undefined); assert.equal(has(e2, 'swing'), undefined, 'กดสกิลเกินไม่กลายเป็นท่าอื่น');
});
test('ร่างลวง: ยืนอยู่ก็สลับได้ มีจังหวะตบมือให้เห็น 4 tick แล้วร่างลวงยืนแทนที่เดิม', () => {
  const w = glove(-3); w.f[0].fake = doll(1); const ev = run(w, 20, tap), e = has(ev, 'fakeswap'); assert.ok(e.i >= MOVES.gk.from - 1); assert.ok(w.f[0].x > .8); assert.ok(Math.abs(w.f[0].fake.x + 3) < .1); assert.equal(w.f[0].fake.y, 0); assert.equal(w.f[0].fake.used, 1);
  run(w, 10, tap); assert.ok(w.f[0].x > .8, 'ใช้แล้วสลับกลับไม่ได้');
});
test('ร่างลวง: หลุดขอบแล้วสลับกลับขึ้นมาได้ ตัวปลอมร่วงแทน', () => {
  const w = glove(); w.f[0].fake = doll(6); Object.assign(w.f[0], { x: -ARENA - .8, y: -1.5, vy: -3, st: 'fall', ledge: 1 }); const ev = run(w, 90, tap); assert.equal(has(ev, 'fakeswap').save, 1); assert.equal(w.f[0].out, false); assert.ok(w.f[0].x > 5); assert.equal(w.f[0].fake, null);
});
test('ร่างลวง: ทิ้งไว้นอกขอบแล้วสลับไปหา ร่วงเอง', () => {
  const w = glove(-6); w.f[0].fake = doll(-ARENA - 1.5); w.f[0].ledge = 1; const ev = run(w, 120, tap); assert.equal(has(ev, 'fakeswap').oops, 1); assert.ok(ev.some(e => e.type === 'out' && e.id === 0));
});
test('ร่างลวง: ตอนโดนตีมึนอยู่กดไม่ได้', () => { const w = glove(-3); w.f[0].fake = doll(1); Object.assign(w.f[0], { st: 'hurt', t: 0, stun: 20 }); assert.equal(has(run(w, 14, i => ({ skill: i === 2 })), 'fakeswap'), undefined); });
test('ฟาดร่างลวง: ไม่เจ็บ แต่หน้าติดตราของนวมและมึนไม่ถึงครึ่งวินาที นวมกดค้างสลับที่ต่อได้', () => {
  const w = glove(-5, 1.3); w.f[0].fake = doll(0, 1.2); const ev = run(w, 14, null, i => ({ atk: i === 0 })); assert.equal(has(ev, 'fakepop').to, 1); assert.equal(w.f[1].hp, 100); assert.equal(w.f[1].markBy, 0); assert.ok(w.f[1].mark > 160 && w.f[1].mark <= 180); assert.equal(w.f[1].st, 'hurt'); assert.ok(w.f[1].stun <= 30); assert.equal(w.f[0].fake, null);
  assert.ok(has(run(w, 50, i => ({ skill: i === 0, skillHeld: i < 20 })), 'swap'));
});
test('ฟาดร่างที่ใช้แล้วก็ยังติดตรา', () => { const w = glove(-5, 1.3); w.f[0].fake = doll(0, 0, 0, { used: 1, pose: 1 }); assert.equal(has(run(w, 14, null, i => ({ atk: i === 0 })), 'fakepop').to, 1); assert.equal(w.f[1].markBy, 0); });
test('ร่างลวง: ยิงจากไกลแตกได้โดยไม่ติดตรา', () => {
  const w = mk(['glove', 'amp'], -7, 5); w.f[0].fake = doll(0, .4); const ev = run(w, 80, null, i => ({ skill: i === 0, x: 0 })); assert.equal(has(ev, 'fakepop')?.to, -1); assert.equal(w.f[1].mark, 0);
});
test('ลูกวาร์ปมาก่อนเสมอ: ลูกลอยอยู่ กดสกิลคือสลับกับลูก ร่างลวงยังอยู่', () => {
  const w = glove(-3, 6); w.f[1].z = 6; run(w, 56, i => ({ skill: i === 0, skillHeld: i < 20 })); assert.equal(w.shots.length, 1); w.f[0].fake = doll(-3, 1.2, -5); const ev = run(w, 10, tap); assert.ok(has(ev, 'ballswap')); assert.equal(has(ev, 'fakeswap'), undefined); assert.equal(w.f[0].fake.used, 0);
});

test('ร่างลวง: โผล่จากการสลับแล้วเตะทันทีไม่ได้ และทิ้งตัวใหม่ไม่ได้จนตัวเก่าหาย', () => {
  const w = glove(-3); w.f[0].fake = doll(1); const ev = run(w, 40, i => ({ skill: i === 0, atk: i > 4 && i < 30 })); assert.ok(ev.find(e => e.type === 'swing' && e.move === 'kick').i - has(ev, 'fakeswap').i >= LATE);
  const q = glove(-3); q.f[0].fake = doll(3, 0, 3, { used: 1, pose: 1 }); assert.equal(has(run(q, 40, leap()), 'fake'), undefined); assert.equal(q.f[0].fake.used, 1);
});

/* ---------- ภาพเซลฟี่ของกล้อง ---------- */
test('เซลฟี่: เสียฟิล์มหนึ่งใบ ภาพค้างจำกัดเวลา ฟิล์มหมดแล้วกลายเป็นเตะ', () => {
  const w = cam(), ev = run(w, 40, leap()); assert.ok(has(ev, 'snap')); assert.equal(w.f[0].film, 2); assert.ok(has(run(w, SNAP), 'hungout')); assert.equal(w.f[0].snap, null);
  const q = cam(); q.f[0].film = 0; const e2 = run(q, 40, leap()); assert.equal(has(e2, 'snap'), undefined); assert.ok(e2.some(e => e.type === 'swing' && e.move === 'kick'));
});
test('กลับเข้าภาพ: กดได้เฉพาะตอนลอย ยืนอยู่กดสกิลยังเป็นแฟลช และภาพหายไปหลังใช้', () => {
  const g = cam(-3); g.f[0].snap = pic(1); const e1 = run(g, 30, tap); assert.ok(e1.some(e => e.type === 'swing' && e.move === 'cs')); assert.equal(has(e1, 'framed'), undefined);
  const w = cam(-3); w.f[0].snap = pic(1); const ev = run(w, 40, leap()); assert.ok(has(ev, 'framed')); assert.ok(Math.abs(w.f[0].x - 1) < .5); assert.equal(w.f[0].snap, null); assert.equal(has(ev, 'framed').i - ev.find(e => e.move === 'cb').i >= 14, true);
});
test('กลับเข้าภาพแล้วถ่ายใหม่กลางอากาศเดิมไม่ได้ ต้องแตะพื้นก่อน', () => { const w = cam(-3); w.f[0].snap = pic(1); const ev = run(w, 60, i => ({ jump: i === 0, skill: i === 8 || i === 28 })); assert.equal(has(ev, 'snap'), undefined); assert.equal(w.f[0].film, 3); });
test('กลับเข้าภาพ: ช่วยตอนหลุดขอบ แต่กดตอนมึนไม่ได้ และภาพที่อยู่นอกขอบไม่ช่วย', () => {
  const off = p => { const w = cam(); w.f[0].snap = p; Object.assign(w.f[0], { x: -ARENA - .8, y: -1.5, vy: -3, st: 'fall', ledge: 1 }); return w; };
  const a = off(pic(-5)); assert.ok(has(run(a, 90, tap), 'framed')); assert.equal(a.f[0].out, false); assert.ok(Math.abs(a.f[0].x + 5) < .6);
  const b = off(pic(-ARENA - 2)); assert.ok(run(b, 150, tap).some(e => e.type === 'out' && e.id === 0));
  const c = cam(-3); c.f[0].snap = pic(1); Object.assign(c.f[0], { st: 'air', t: 0, y: 1.5, vy: 3 }); assert.equal(has(run(c, 20, i => ({ skill: i % 4 === 0 })), 'framed'), undefined);
});
test('คนยืนในเฟรมตอนเจ้าของกลับมา: โดนแฟลชและเงาค้าง กันได้ ยืนนอกวงไม่โดน', () => {
  const go = (x, b) => { const w = cam(-3.5, x); w.f[0].snap = pic(1); w.f[0].film = 1; run(w, 45, leap(), b); return { ...w.f[1], film: w.f[0].film }; };
  const a = go(1.6); assert.ok(a.hp < 100); assert.ok(a.shade); assert.equal(a.film, 2, 'จับได้ ได้ฟิล์มคืนหนึ่งใบ'); const g = go(1.6, () => ({ guard: true })); assert.equal(g.hp, 100); assert.equal(g.shade, null); assert.equal(g.film, 1); const n = go(1 + FRAME + .6); assert.equal(n.hp, 100); assert.equal(n.film, 1);
});
test('ฉีกภาพ: ตีโดนภาพแล้วภาพหาย เจ้าของที่กำลังถูกดูดอยู่ร่วงตรงนั้น', () => {
  const w = cam(-5, 1.3); w.f[0].snap = pic(0); const ev = run(w, 14, null, i => ({ atk: i === 0, x: i < 2 ? -1 : 0 })); assert.equal(has(ev, 'rip').to, 1); assert.equal(w.f[0].snap, null); assert.equal(w.f[1].hp, 100);
  const q = cam(-ARENA - 3, 1.3); q.f[0].snap = pic(0); Object.assign(q.f[0], { y: -1, vy: -2, st: 'fall', ledge: 1 }); const e2 = run(q, 150, i => ({ skill: i === 6 }), i => ({ atk: i === 0, x: i < 2 ? -1 : 0 })); assert.ok(has(e2, 'rip')); assert.equal(has(e2, 'framed'), undefined); assert.ok(e2.some(e => e.type === 'out' && e.id === 0));
});

/* ---------- ทั้งสองอย่าง ---------- */
test('หมดยก ตกรอบ และเริ่มยกใหม่ ไม่มีของค้าง', () => {
  for (const it of ['glove', 'cam']) { const w = mk([it, 'umb']); w.f[0].fake = doll(); w.f[0].snap = pic(); w.f[1].hp = 1; w.f[0].x = 3.9; w.f[0].fake && (w.f[0].fake.x = -5); run(w, 170, i => ({ atk: i === 0 })); assert.equal(w.phase, 'over'); assert.equal(w.f[0].fake, null); assert.equal(w.f[0].snap, null); }
});
test('ตะลุมบอน 4 คน: ใครก็ตีร่างลวงได้ ตราเป็นของเจ้าของ และภาพแฟลชโดนทุกคนในเฟรม', () => {
  const w = mk(['umb', 'glove', 'cam', 'amp'], 6, -6); Object.assign(w.f[2], { x: 1.3, z: 0, face: -Math.PI / 2 }); w.f[1].fake = doll(0); const ev = run(w, 14, null, null, i => ({ atk: i === 0 })); assert.equal(has(ev, 'fakepop').id, 1); assert.equal(w.f[2].markBy, 1);
  const q = mk(['cam', 'glove', 'umb', 'amp'], -4, 1.6); Object.assign(q.f[2], { x: .5, z: .5 }); Object.assign(q.f[3], { x: 1, z: -.6 }); q.f[0].snap = pic(1); run(q, 45, leap()); assert.ok(q.f.slice(1).every(f => f.hp < 100));
});
test('ย้อนเดินแล้วได้โลกเดิมเป๊ะ และส่งสถานะข้ามเครื่องได้ ตอนมีร่างลวงหรือภาพค้างอยู่', () => {
  const seen = {}; let checked = 0; for (const [items, seed] of [[['glove', 'cam'], 5], [['cam', 'glove'], 9], [['glove', 'glove'], 21], [['cam', 'cam'], 33], [['glove', 'umb'], 40], [['cam', 'umb'], 41], [['glove', 'cam'], 42], [['cam', 'glove'], 43], [['glove', 'amp'], 44], [['cam', 'amp'], 45], [['glove', 'kite'], 46], [['cam', 'kite'], 47], [['cam', 'cam'], 48], [['glove', 'glove'], 49], ...[50, 51, 52, 53, 54, 55].map(s => [['cam', 'kite'], s])]) {
    const w = createWorld({ items, seed }), br = [newBrain(), newBrain()]; let back = null, log = [];
    for (let t = 0; t < 3600 && w.phase !== 'over'; t++) {
      const q = [think(w, 0, br[0], 'hard'), think(w, 1, br[1], 'hard')]; const sd = w.seed; if (!back && w.f.some(f => f.fake || f.snap)) { back = readState(stateText(w)); assert.ok(back); assert.equal(hashWorld(back), hashWorld(w)); log = []; }
      for (const e of step(w, q)) seen[e.type] = 1; if (!back) continue; log.push([q, sd]); if (log.length < 24) continue; for (const [x, s] of log) { back.seed = s; step(back, x); } assert.equal(hashWorld(back), hashWorld(w)); back = null; checked++;
    }
  }
  assert.ok(checked > 40, checked + ''); for (const k of ['fake', 'fakeswap', 'fakepop', 'snap', 'framed']) assert.ok(seen[k], k);
});
test('มุมของแขก: เหตุการณ์และของที่ค้างอยู่พลิกข้างถูกคน', () => {
  for (const [set, key, b] of [[w => { w.f[0].fake = doll(0); }, 'fakepop', i => ({ atk: i === 0 })], [w => { w.f[0].snap = pic(0); }, 'rip', i => ({ atk: i === 0, x: i < 2 ? -1 : 0 })]]) {
    const w = glove(-5, 1.3); set(w); const f = flipWorld(w); assert.ok(f.f[1].fake || f.f[1].snap); const a = run(w, 14, null, b), c = run(f, 14, b).map(flipEvent), x = has(a, key), y = has(c, key); assert.equal(x.id, 0); assert.deepEqual([y.id, y.to, y.i], [x.id, x.to, x.i]); assert.equal(flipWorld(f).f[1].markBy, w.f[1].markBy);
  }
});
