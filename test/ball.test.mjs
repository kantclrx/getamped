import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, step, NONE, ARENA } from '../js/sim.js';
const mk = (items = ['glove', 'umb'], a = -3, b = 3) => { const w = createWorld({ items }); w.phase = 'fight'; w.pt = 0; Object.assign(w.f[0], { x: a, z: 0, face: Math.PI / 2 }); Object.assign(w.f[1], { x: b, z: 0, face: -Math.PI / 2 }); return w; };
const run = (w, n, a = () => ({}), b = () => ({})) => { const ev = []; for (let i = 0; i < n; i++) ev.push(...step(w, [{ ...NONE, ...a(i, w.f[0]) }, { ...NONE, ...b(i, w.f[1]) }]).map(e => ({ ...e, i }))); return ev; };
const hold = i => ({ skill: i === 0, skillHeld: i < 20 }), has = (ev, t) => ev.some(e => e.type === t);
const flying = (w, o) => { run(w, 40, hold); assert.equal(w.shots.length, 1); Object.assign(w.f[0], o || {}); return w.shots[0]; };

test('กดค้างปล่อยลูก โดนแล้วสลับที่กัน กดสั้นยังเป็นหมัดฉีกมิติ', () => {
  const w = mk(), ev = run(w, 110, hold); assert.ok(has(ev, 'traded')); assert.ok(w.f[0].x > 2 && w.f[1].x < -2); assert.equal(w.shots.length, 0);
  assert.equal(run(mk(), 60, i => ({ skill: i === 0 })).some(e => e.type === 'shot'), false);
});
test('ง้างให้เห็นอย่างน้อย 17 tick และกระโดดข้ามได้', () => {
  const w = mk(), ev = run(w, 40, hold); assert.ok(ev.find(e => e.type === 'shot').i >= 25);
  const q = mk(['glove', 'umb'], -3, 1.5); run(q, 100, hold, (i, f) => { const s = q.shots[0]; return { jump: !!s && f.y === 0 && s.x > -.9 && s.x < -.2 }; }); assert.ok(q.f[1].hp === 100 && q.f[1].x > 1);
});
test('ร่วงอยู่แล้วลูกโดน: เจ้าของกลับขึ้นมา อีกคนร่วงแทนจนตกรอบ', () => {
  const w = mk(); flying(w, { x: -ARENA - .6, y: -2.2, vy: -3, st: 'fall', t: 0, ledge: 1 }); w.f[1].ledge = 1; w.shots[0].x = 2.2;
  const ev = run(w, 90); const t = ev.find(e => e.type === 'traded'); assert.equal(t.save, 1); assert.ok(!w.f[0].out && w.f[0].y === 0 && w.f[0].x > 2); assert.ok(ev.some(e => e.type === 'out' && e.id === 1));
});
test('คนโดนลูกที่ยังไม่เคยคว้าขอบ ยังคว้าขอบได้ 1 ครั้ง', () => {
  const w = mk(); flying(w, { x: -ARENA - .4, y: -.3, vy: -2, st: 'fall', t: 0, ledge: 1 }); w.shots[0].x = 2.2; const ev = run(w, 60); assert.ok(ev.some(e => e.type === 'grab' && e.id === 1)); assert.equal(w.f[1].out, false);
});
test('ลูกโดนคนที่ลอยอยู่นอกขอบ: เจ้าของร่วงเอง', () => {
  const w = mk(); flying(w, { ledge: 1 }); Object.assign(w.f[1], { x: ARENA + .7, y: .6, vy: 1, st: 'jump', t: 0 }); w.shots[0].x = ARENA; const ev = run(w, 90);
  assert.equal(ev.find(e => e.type === 'traded').oops, 1); assert.ok(ev.some(e => e.type === 'out' && e.id === 0)); assert.equal(w.f[1].out, false);
});
test('กดซ้ำสลับที่กับลูก ลูกวิ่งต่อจากที่เดิมของเจ้าของ และเลยขอบแล้วร่วงเอง', () => {
  const w = mk(['glove', 'umb'], -3, 6); w.f[1].z = 3; flying(w); run(w, 30); const x = w.shots[0].x, ev = run(w, 8, i => ({ skill: i === 0 })); assert.ok(has(ev, 'ballswap')); assert.ok(w.f[0].x > x - .1); assert.ok(w.shots[0].x < -2); assert.equal(w.f[0].out, false);
  const q = mk(['glove', 'umb'], 2, -5); q.f[0].ledge = 1; const s = flying(q); run(q, 14); Object.assign(s, { x: ARENA + 1, dx: 1, dz: 0, t: 20 }); const e2 = run(q, 110, i => ({ skill: i === 0 })); assert.equal(e2.find(e => e.type === 'ballswap')?.oops, 1); assert.ok(e2.some(e => e.type === 'out' && e.id === 0));
});
test('ร่มสะท้อนลูกได้ แล้วลูกเป็นของคนกางร่ม', () => {
  const w = mk(['glove', 'umb'], -3, 2); const ev = run(w, 200, hold, (i, f) => { const s = w.shots[0], near = s && s.by === 0 && f.x - s.x < .95; return { guard: !!near, atk: !!near }; });
  assert.ok(has(ev, 'reflect')); const t = ev.find(e => e.type === 'traded'); assert.equal(t?.id, 1);
});
test('มีคนติดตราอยู่ กดค้างยังสลับทันทีเหมือนเดิม และปล่อยลูกได้ทีละลูก', () => {
  const w = mk(); w.f[1].mark = 240; w.f[1].markBy = 0; const ev = run(w, 50, hold); assert.ok(has(ev, 'swap') && !has(ev, 'shot'));
  const q = mk(['glove', 'umb'], -3, 5); q.f[1].z = 4; const e2 = run(q, 60, i => ({ skill: i % 3 === 0, skillHeld: true })); assert.equal(e2.filter(e => e.type === 'shot').length, 1);
});
