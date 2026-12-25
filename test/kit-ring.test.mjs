// กติกาเฉพาะของแหวนเพลิงดื้อ
import test from 'node:test'; import assert from 'node:assert/strict';
import { createWorld, step, NONE, MOVES } from '../js/sim.js'; import { think, newBrain } from '../js/bot.js'; import { KITS } from '../js/kits/index.js'; import { loud, slide, PANT, UP, DOWN, SLAM } from '../js/kits/ring.js';
const mk = (items = ['ring', 'glove'], gap = 4, o = {}) => { const w = createWorld({ items, practice: true, mana: false, seed: 5, ...o }); w.phase = 'fight'; w.f.forEach((f, i) => { f.x = (i ? 1 : -1) * gap / 2; f.z = 0; f.y = 0; f.vy = 0; f.st = 'idle'; f.t = 0; f.inv = 0; f.face = i ? -Math.PI / 2 : Math.PI / 2; }); return w; };
const run = (w, n, a = () => ({}), b = () => ({})) => { const ev = []; for (let i = 0; i < n; i++) for (const e of step(w, [{ ...NONE, ...a(i, w.f[0]) }, { ...NONE, ...b(i, w.f[1]) }])) ev.push({ ...e, i }); return ev; };
const has = (ev, t, id) => ev.find(e => e.type === t && (id === undefined || e.id === id)), hits = (ev, move) => ev.filter(e => e.type === 'hit' && (!move || e.move === move)), tap = at => i => ({ skill: i === at }), angry = (w, a = 2) => { w.f[0].k.a = a; w.f[0].k.r = 999; return w; };

test('พ่นไปทางไหน เจ้าของไถลไปอีกทาง ยิ่งดังยิ่งไกล และตรงกับที่เครื่องหมายบนพื้นบอก', () => {
  let last = 0; for (const a of [0, 1, 2]) { const w = angry(mk(['ring', 'glove'], 5), a); w.f[0].x = 0; w.f[1].x = 7; run(w, 58, tap(0)); const d = -w.f[0].x; assert.ok(d > last + .3, `ขั้น ${a} ไถล ${d}`); assert.ok(Math.abs(d - slide(a + 1)) < .6, `คาด ${slide(a + 1)} ได้ ${d}`); last = d; }
});
test('พ่นติดกันดังขึ้นทีละขั้น ครั้งที่สามแล้วหอบ พ่นไม่ออก แล้วค่อยหาย', () => {
  const w = mk(['ring', 'glove'], 6); w.f[1].z = 6; const lv = []; for (let j = 0; j < 4; j++) { w.f[0].x = 0; w.f[0].z = 0; for (const e of run(w, 56, i => ({ skill: i === 0, z: 0 }))) if (e.type === 'ring.blast') lv.push(e.lv); }
  assert.deepEqual(lv, [1, 2, 3, 0]); assert.ok(PANT <= 90); run(w, PANT); assert.equal(loud(w.f[0].k), 1);
});
test('ก้านชี้หนีเขาแล้วกดสกิล = พ่นหลังตัวเอง พุ่งชนเขา', () => { const w = mk(['ring', 'glove'], 3.4), ev = run(w, 60, i => ({ skill: i === 0, x: i < 3 ? -1 : 0 })); assert.ok(ev.some(e => e.type === 'ring.blast' && e.move === 'ring_b' && e.dx < -.9)); assert.equal(hits(ev, 'ring_b').length, 1); assert.ok(w.f[0].x > -1); });
test('ขั้นแรกไม่พาตกขอบ แต่ไฟที่หงุดหงิดพาเจ้าของตกเอง', () => {
  const go = a => { const w = angry(mk(['ring', 'glove'], 4), a); w.f[0].x = -8.1; w.f[1].x = -4; let fell = false; run(w, 70, i => { if (['fall', 'ledge'].includes(w.f[0].st)) fell = true; return { skill: i === 0 }; }); return fell; }; assert.equal(go(0), false); assert.equal(go(2), true);
});
test('กดค้าง: หงุดหงิดขึ้นเรื่อยๆ ไม่ปล่อยก็พ่นเอง', () => { const w = mk(['ring', 'glove'], 5), ev = run(w, 130, i => ({ skill: i === 0, skillHeld: true })), b = has(ev, 'ring.blast'); assert.ok(ev.filter(e => e.type === 'ring.huff' && !e.hurt).length === 2); assert.equal(b.lv, 3); assert.ok(b.i > 70 && b.i < 110); });
test('พ่นพื้นบิน: ลอยได้ครั้งเดียวต่อการกระโดด ขออีกมันไม่ให้', () => {
  const w = mk(['ring', 'glove'], 8); let top = 0; const ev = run(w, 200, (i, f) => { top = Math.max(top, f.y); return { jump: i === 0, skill: i === 9 || i > 24 && f.st === 'jump' }; }), d = ev.filter(e => e.type === 'ring.down'); assert.ok(d.length >= 2); assert.deepEqual(d.map(e => e.lv).slice(0, 2), [1, 0]); assert.ok(top > 1.6 && top < 4); assert.equal(w.f[0].y, 0);
});
test('ตกขอบแล้วพ่นกลับได้ครั้งเดียว ใช้แทนการคว้าขอบ', () => {
  const w = mk(['ring', 'glove'], 6, { practice: false }); w.phase = 'fight'; const drop = () => { Object.assign(w.f[0], { x: 9.6, z: 0, y: -.6, vy: -2, st: 'fall', t: 5, inv: 0 }); w.f[0].buf.skill = 0; }; drop(); assert.ok(has(run(w, 4, tap(1)), 'ring.save')); run(w, 70); assert.ok(Math.hypot(w.f[0].x, w.f[0].z) < w.R); drop(); assert.ok(!has(run(w, 6, tap(1)), 'ring.save'));
});
test('ลูบหัวแล้วใจเย็น โดนตีแล้วหงุดหงิด', () => {
  const w = angry(mk(['ring', 'glove'], 6)); assert.ok(has(run(w, 50, i => ({ guard: i === 0, skill: i === 0 })), 'ring.pet')); assert.equal(w.f[0].k.a, 0); const v = mk(['ring', 'glove'], 1.3); assert.ok(run(v, 30, () => ({}), i => ({ atk: i === 0 })).find(e => e.type === 'ring.huff' && e.hurt)); assert.equal(v.f[0].k.a, 1);
});
test('ไฟแพะเป็นของที่ยิง: ร่มสะท้อนกลับใส่เจ้าของ นาฬิกาฟันขาด กระโดดข้ามได้ การ์ดกันขั้นแรกได้แต่กันขั้นสามไม่ได้', () => {
  let back = 0; for (const t of [10, 14, 18, 22, 26]) { const w = mk(['ring', 'umb'], 3.6), ev = run(w, 90, tap(0), i => ({ guard: i === t, atk: i === t })); if (has(ev, 'reflect') && ev.some(e => e.type === 'hit' && e.id === 1 && e.move.startsWith('ring_f'))) back++; } assert.ok(back >= 1);
  let cut = 0; for (const t of [8, 11, 14, 17, 20]) { const w = mk(['ring', 'clock'], 4.4); if (has(run(w, 60, tap(0), i => ({ atk: i === t })), 'clock.cut')) cut++; } assert.ok(cut >= 1);
  let miss = 0; for (const j of [10, 14, 18]) { const w = angry(mk(['ring', 'glove'], 4)); if (!hits(run(w, 70, tap(0), i => ({ jump: i === j }))).length) miss++; } assert.ok(miss >= 1, 'กระโดดพ้น');
  const g = a => { const w = angry(mk(['ring', 'glove'], 3.2), a); return run(w, 60, tap(0), () => ({ guard: true })); }; assert.ok(has(g(0), 'block')); assert.equal(hits(g(0)).length, 0); assert.ok(has(g(2), 'break'));
});
test('หนักต้องเห็นก่อน และไฟหอบแทบไม่เจ็บ', () => { for (const id of ['ring_s', 'ring_h', 'ring_b', 'ring_r', 'ring_u']) assert.ok(MOVES[id].from >= 17, id); assert.ok(MOVES.ring_f0.dmg <= 2); });
const ULT = (b, o = {}) => { const w = mk(['ring', 'glove'], 4); Object.assign(w.f[1], o); w.f[0].ult = 100; return [w, run(w, 170, i => ({ ult: i === 0, ...(o.steer && i > UP ? { x: 1 } : {}) }), b)]; };
test('อัลติ: ยืนเฉยโดน วิ่งออกตอนเงาหยุดตามแล้วรอด และเงาบอกที่ตกจริง', () => {
  assert.equal(hits(ULT(() => ({}))[1], 'ring_u').length, 1); let safe = 0; for (const z of [1, -1]) if (!hits(ULT(i => i > UP + 20 ? { z, run: true } : {})[1], 'ring_u').length) safe++; assert.ok(safe >= 1); const [, ev] = ULT(() => ({})), s = has(ev, 'ring.slam'); assert.ok(s.i >= DOWN - 2); assert.ok(SLAM < 2.6);
});
test('อัลติ: ลากเงาออกนอกสนามเอง ก็ตกเอง', () => { const w = mk(['ring', 'glove'], 4, { practice: false }); w.phase = 'fight'; w.f[0].x = 5; w.f[1].x = 8.2; w.f[0].ult = 100; let fell = false; const ev = run(w, 170, i => { if (['fall', 'ledge'].includes(w.f[0].st)) fell = true; return { ult: i === 0, x: i > UP ? 1 : 0 }; }); assert.equal(has(ev, 'ring.slam').off, 1); assert.ok(fell); });
test('จุดอ่อนบอกไว้ครบ และรูปตรงกับกติกา', () => { const W = KITS.ring.weak; assert.equal(W.length, 3); for (const x of W) { assert.ok(x.text.length <= 70); for (const m of x.on || []) assert.ok(KITS.ring.moves[m], m); } });
test('แหวนเจอแหวน: ไฟของใครของมัน ไม่ทำเจ้าของเจ็บ และรับช่วงเล่นต่อจากสำเนาได้ผลเดิม', () => {
  const w = mk(['ring', 'ring'], 6), ev = run(w, 90, tap(0), tap(3)); assert.equal(ev.filter(e => e.type === 'ring.blast').length, 2); assert.ok(hits(ev).every(e => e.id !== e.to));
  const a = createWorld({ items: ['ring', 'umb'], seed: 3 }), b = [newBrain(), newBrain()]; for (let i = 0; i < 700; i++) step(a, [think(a, 0, b[0], 'hard'), think(a, 1, b[1], 'hard')]); const c = JSON.parse(JSON.stringify(a)); for (let i = 0; i < 300; i++) { const q = [{ ...NONE, skill: i % 50 === 0, x: i % 80 < 30 ? -.7 : 0, jump: i % 70 === 9 }, { ...NONE, atk: i % 30 === 4, guard: i % 60 > 50 }]; step(a, q); step(c, q); } assert.equal(JSON.stringify({ ...c, events: 0 }), JSON.stringify({ ...a, events: 0 }));
});
test('บอตใช้ครบทุกท่าของแหวน', () => { const u = {}; for (let s = 1; s <= 16; s++) { const w = createWorld({ items: ['ring', 'cam'], seed: s * 31 }), b = [newBrain(), newBrain()]; for (let t = 0; t < 4000 && w.phase !== 'over'; t++) for (const e of step(w, [think(w, 0, b[0], 'hard'), think(w, 1, b[1], 'mid')])) if (e.type === 'swing' && e.id === 0) u[e.move] = 1; } for (const [id, m] of Object.entries(MOVES)) if (id.startsWith('ring_') && !m.shot) assert.ok(u[id], id); });
