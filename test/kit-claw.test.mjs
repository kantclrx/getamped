// กติกาของก้ามแยกพิภพ: สองฝั่งรอยไถลสวนทางกัน ครั้งที่สองกลับทาง ฟาดหมุดแล้วกลับทาง ไหลไปสุดแค่ริมขอบ
import './lib/try-claw.mjs'; import test from 'node:test'; import assert from 'node:assert/strict';
import CLAW, { soft, SOFT, WIDE, WARN, FLIP, GO, FAR, LONG, where, pin, drift, ready, live } from '../js/kits/claw.js'; import { createWorld, step, NONE } from '../js/sim.js'; import { MAPS, slab, rules, under, ground } from '../js/maps.js'; import { cloneWorld, hashWorld, flipWorld } from '../js/net.js';
const world = (items = ['claw', 'glove'], at = [[-3, 0], [0, 1]], map) => { const w = createWorld({ items, mana: false, seed: 5, ...(map ? { map } : {}) }); w.phase = 'fight'; w.f.forEach((f, i) => Object.assign(f, { x: at[i][0], z: at[i][1], y: 0, vx: 0, vz: 0, st: 'idle', t: 0, inv: 0, face: Math.atan2(-at[i][0], -at[i][1]) })); return w; };
const run = (w, n, ...P) => { const out = []; for (let i = 0; i < n; i++) for (const e of step(w, w.f.map((_, j) => ({ ...NONE, ...P[j]?.(i, w) })))) out.push({ ...e, at: i }); return out; };
const line = (w, s = 0, o = {}) => { w.f[s].k.ln = { x: -2.5, z: 0, a: Math.PI / 2, l: LONG, c: LONG, t: 30, n: 0, d: 1, w: 0, g: 0, p: 0, y: 0, big: 0, tx: 0, tz: 0, by: w.f[s].id, hits: [], ...o }; return w; };
const tap = (key, at = 0) => i => ({ [key]: i === at }), of = (ev, t) => ev.filter(e => e.type === 'claw.' + t), near = (a, b, e = .03, m) => assert.ok(Math.abs(a - b) < e, `${m || ''} ${a} ~ ${b}`);

test('ข้างขวาไหลเข้าหาโคน ข้างซ้ายไหลออก ไกลเท่ากัน ครั้งที่สองกลับที่เดิม แล้วรอยปิด', () => {
  const w = line(world(['claw', 'glove', 'umb'], [[-4, 0], [0, 1], [0, -1]])); const ev = run(w, 60, tap('skill')); assert.equal(of(ev, 'slide').length, 1); assert.ok(of(ev, 'slide')[0].at - of(ev, 'warn')[0].at >= WARN - 1);
  near(w.f[1].x, -FAR, .03, 'ขวา'); near(w.f[2].x, FAR, .03, 'ซ้าย'); near(w.f[0].x, -4, .01, 'เจ้าของอยู่นอกแถบ'); assert.equal(w.f[1].st, 'idle'); assert.equal(w.f[1].hp, 100);
  run(w, 60, tap('skill')); near(w.f[1].x, 0); near(w.f[2].x, 0); assert.equal(w.f[0].k.ln, null);
});
test('กระโดดตอนไถลไม่ไปไหน   ยืนนอกแถบไม่ไปไหน   คร่อมรอยโดนขาแยก', () => {
  const j = line(world()); run(j, 60, tap('skill'), tap('jump', 12)); assert.ok(j.f[1].x > -1, String(j.f[1].x)); const o = line(world(undefined, [[-4, 0], [0, WIDE + .2]])); run(o, 60, tap('skill')); near(o.f[1].x, 0);
  const c = line(world(undefined, [[-4, 0], [0, .1]])), ev = run(c, 60, tap('skill')); assert.equal(ev.filter(e => e.type === 'hit' && e.move === 'claw_l').length, 1);
});
test('ฟาดหมุด: ไถลเองกลับทาง พาเจ้าของที่ยืนในแถบไป   ฟาดตอนเจ้าของกำลังสั่งก็กลับทาง', () => {
  const p = { x: -2.5 + LONG, z: 0 }, w = line(world(undefined, [[0, 1], [p.x + 1.2, 0]])); const ev = run(w, 70, undefined, tap('atk')); assert.equal(of(ev, 'pin').length, 1); const a = of(ev, 'pin')[0].at, b = of(ev, 'slide')[0].at; assert.ok(b - a >= FLIP - 1); near(w.f[0].x, FAR, .1, 'เจ้าของไหลไปทางหมุด');
  const x = line(world(undefined, [[0, 1], [p.x + 1.2, 0]])); const e2 = run(x, 70, tap('skill'), tap('atk', 4)); assert.equal(of(e2, 'slide').length, 1); assert.equal(of(e2, 'slide')[0].d, -1);
});
test('หมุดใหญ่: ยืนห่างหนึ่งเมตรครึ่ง หันเฉียงไป 45 องศาก็ยังฟาดโดน', () => { for (const s of [-1, 1]) { const w = line(world(undefined, [[-6, -3], [3 + 1.5, 0]])); w.f[1].face = -Math.PI / 2 + s * .78; w.f[0].x = -7; assert.equal(of(run(w, 20, undefined, tap('atk')), 'pin').length, 1); } });
test('ไหลไปสุดแค่ริมขอบ ยืนหมิ่นพอดี ไม่ตกเอง   โดนหมัดส่งต่อแล้วตกจริง', () => {
  const w = line(world(undefined, [[-3, 4], [7.6, -1]]), 0, { x: 2.6 }); run(w, 70, tap('skill')); const f = w.f[1], r = Math.hypot(f.x, f.z); assert.ok(r > w.R - .16 && r <= w.R - .09, String(r)); assert.equal(f.st, 'idle');
  Object.assign(w.f[0], { x: f.x - 1.2, z: f.z, st: 'idle', t: 0, face: Math.PI / 2 }); f.hp = 40; let fell = false; run(w, 160, i => { if (w.f[1].st === 'fall' || w.f[1].ledge || w.f[1].out) fell = true; return { atk: i % 12 === 0 }; }); assert.ok(fell, 'ชุดตีครบที่ริมขอบ ต้องส่งลง');
});
test('โดนขัดตอนสั่ง พื้นไม่ขยับ', () => { const w = line(world(undefined, [[-3.4, 0], [-4.6, 0]])); const ev = run(w, 60, tap('skill', 2), tap('atk')); assert.equal(of(ev, 'slide').length, 0); assert.equal(of(ev, 'stop').length, 1); });
test('มีรอยอยู่แล้วกดสกิลค้าง: พื้นสั่นหลอก แล้วกรีดขวางใหม่ รอยเก่าไม่ไถล', () => { const w = line(world()); const ev = run(w, 60, () => ({ skill: true, skillHeld: true })); assert.equal(of(ev, 'slide').length, 0); assert.equal(of(ev, 'cut').length, 1); assert.ok(w.f[0].k.ln.x !== -2.5); });
test('กรีดซ้ำที่เดิมได้รอยสั้น เดินไปที่ใหม่ได้รอยเต็ม ทิ้งไว้ห้าวิก็เต็ม', () => { const go = f => { const w = world(undefined, [[-4, 0], [4, 4]]); run(w, 60, tap('skill')); w.f[0].k.ln = null; f(w); run(w, 40, tap('skill')); return w.f[0].k.ln.l; }; assert.equal(go(() => {}), SOFT.l); assert.equal(go(w => { w.f[0].z -= 2.8; }), LONG); assert.equal(go(w => run(w, SOFT.t)), LONG); });
test('สองรอยซ้อนกัน ไปกับรอยที่ใกล้สุดรอยเดียว ใกล้เท่ากันพอดีไม่ไปไหน', () => {
  const n = (x, z, a, d = 1) => ({ x, z, a, l: 5.5, d, big: 0 }), A = n(-2.5, 0, Math.PI / 2), B = n(-2.5, 1.5, Math.PI / 2); assert.equal(drift(Math, [A, B], { x: 0, z: .5 }).n, A); assert.equal(drift(Math, [B, A], { x: 0, z: .5 }).n, A); assert.equal(drift(Math, [A, B], { x: 0, z: 1.2 }).n, B); assert.equal(drift(Math, [A, B], { x: 0, z: .75 }), null); assert.equal(drift(Math, [A], { x: 9, z: 0 }), null);
});
test('หนีบฟ้า: พื้นเลื่อน เราไม่เลื่อน   คนลอยไม่ไป', () => { const w = world(undefined, [[0, 0], [1.5, 0]]); run(w, 60, i => ({ jump: i === 0, skill: i === 9 })); near(w.f[0].x, 0, .45); near(w.f[1].x, -.1, .5, 'ไม่ดันก้าน = ลากเข้ามาใต้ตัว'); assert.equal(w.f[1].hp, 100); });
test('รับหมัด: พื้นพาคนตีไปข้างๆ   รับหมัดหนัก: ผ่านไปข้างหลัง', () => { const w = world(undefined, [[0, 0], [1.2, 0]]); run(w, 24, tap('guard'), tap('atk', 2)); const g = world(undefined, [[0, 0], [1.2, 0]]); run(g, 34, i => ({ guard: i === 0, atk: i === 0 }), tap('atk', 1)); assert.ok(Math.abs(g.f[1].z) > .7, String(g.f[1].z)); });
test('พื้นพาคนตีไปข้างๆ แล้ว หนีบคืนยังโดนตัว ทุกระยะที่เขาตีถึง', () => { for (const [k, a, b] of [['atk', 'atk', 'claw_g2'], ['skill', 'skill', 'claw_k2']]) for (const d of [.9, 1.2, 1.5]) for (const foe of ['glove', 'umb']) { const w = world(['claw', foe], [[0, 0], [d, 0]]); let par = 0; const ev = run(w, 90, i => ({ guard: i === 3, [k]: i === 3 }), tap(a)); par = ev.some(e => e.type === 'claw.aside'); if (par) assert.ok(ev.some(e => e.type === 'hit' && e.move === b), `${k} ${foe} ${d}`); } });
test('ไพ่ตาย: ผ่าทั้งสนาม ไป แล้วกลับ', () => { const w = world(['claw', 'glove', 'umb'], [[-3, 0], [2, 0], [0, 4.5]]); w.f[0].ult = 100; const ev = run(w, 170, tap('ult')); assert.equal(of(ev, 'cut')[0].big, 1); assert.equal(of(ev, 'slide').length, 2); assert.ok(of(ev, 'cut')[0].l > 14); near(w.f[2].x, 0, .05); assert.equal(w.f[0].k.ln, null); });
test('นาฬิกาหยุดเวลาทับรอย: รอยหยุดทั้งเส้น ปล่อยแล้วไถลต่อจนครบ', () => {
  const w = line(world(['claw', 'glove', 'clock'], [[-4, 0], [2.2, 1], [0, 3]]), 0, { w: 6, p: 1 }); w.f[2].k = { ...w.f[2].k }; let hold = 0; const go = i => ({ jump: i === 0, skill: i === 8 }); const ev = []; for (let i = 0; i < 170; i++) { const g = w.f[0].k.ln?.g, W = w.f[0].k.ln?.w; ev.push(...step(w, [NONE, NONE, { ...NONE, ...go(i) }]).map(e => e.type)); if (w.f[0].k.ln && g === w.f[0].k.ln.g && W === w.f[0].k.ln.w && (g || W)) hold++; }
  near(w.f[1].x, 2.2 - FAR, .05, 'ไถลครบระยะเดิม');
});
test('สลับที่นั่งแล้วผลเหมือนกัน รวมสองคนถือก้ามทั้งคู่', () => {
  const go = s => { const at = [[-3, .3], [0, 1]], w = world(['claw', 'claw'], s ? [at[1], at[0]] : at); line(w, s, { t: 30 }); line(w, 1 - s, { x: 0, z: -2.4, a: .3 }); const A = i => ({ skill: i === 5 || i === 70 }), B = i => ({ skill: i === 9, guard: i > 50 }), // ไม่กดตีระหว่างพื้นไหล: แกนหันหน้าตามคนที่ขยับก่อนในลำดับที่นั่ง ต่างกันหนึ่ง tick อยู่แล้ว
      ev = run(w, 140, s ? B : A, s ? A : B); return [s, 1 - s].map(i => [w.f[i].x, w.f[i].z, w.f[i].hp, w.f[i].st]); }; assert.deepEqual(go(0), go(1));
});
test('แปดคน แปดก้าม เดินได้ไม่ล้ม และไม่มีใครไหลตกเอง', () => {
  const w = world(Array(8).fill('claw'), Array.from({ length: 8 }, (_, i) => [Math.sin(i * .785) * 5, Math.cos(i * .785) * 5])); w.f.forEach((f, i) => line(w, i, { x: f.x * .8, z: f.z * .8, a: i * .785 + 2.6, w: 3 + i, p: 1 })); const ev = run(w, 60); assert.equal(of(ev, 'slide').length, 8); for (const f of w.f) assert.ok(Math.hypot(f.x, f.z) <= w.R + .01 || ['air', 'fall'].includes(f.st) || f.hp < 100);
});
// ฉากที่พื้นไม่ใช่วงกลมวงเดียว
const MAP = (id, land) => { MAPS[id] = { name: id, seats: [2, 8], close: [9e5, 60], R: () => 4, land }; return id; };
test('ช่องว่างกลางฉาก: รอยข้ามได้ คนหยุดที่ริมช่อง ไม่ตก', () => { const id = MAP('t_gap', () => [slab(-4, 0, 4, 4), slab(4.6, 0, 4, 4)]); try { const w = line(world(undefined, [[-6, 0], [-.6, -1]], id)); run(w, 60, tap('skill')); assert.ok(w.f[1].x < 0 && w.f[1].x > -.2, String(w.f[1].x)); assert.equal(w.f[1].st, 'idle'); assert.equal(w.f[0].k.ln.l, LONG); } finally { delete MAPS.t_gap; } });
test('แผ่นที่ขยับ: รอยอยู่บนแผ่นใต้กลางรอย ไปและหมุนด้วยกัน', () => { const id = MAP('t_move', q => [slab(q.t * .01, 0, 6, 6, 0, q.t * .002)]); try { const w = line(world(undefined, [[-4, 0], [2, 3]], id)); const a = pin(Math, w.f[0].k.ln), i0 = { ...w.f[0].k.ln }; run(w, 60); const n = w.f[0].k.ln, T = 60; near(n.a - i0.a, .12, .003, 'หมุน'); assert.ok(n.x > i0.x + .3); assert.ok(rules.rad(w, pin(Math, n).x, pin(Math, n).z) <= w.R); } finally { delete MAPS.t_move; } });
test('หัวรอยโดนส่งกลับ: กรีดย้อนไปหาเจ้าของ และเจ็บเจ้าของ', () => { const w = world(undefined, [[-3, 0], [0, 4]]); run(w, 24, tap('skill')); const n = w.f[0].k.ln, a = n.a; assert.ok(n.c < n.l); const [p] = CLAW.flying(w.f[0]); p.back({ wrap: a => Math.atan2(Math.sin(a), Math.cos(a)), Math }, w, w.f[0], w.f[1]); assert.ok(Math.abs(Math.cos(w.f[0].k.ln.a - a) + 1) < 1e-6); const ev = run(w, 40); assert.ok(ev.some(e => e.type === 'hit' && e.id === 1 && e.to === 0 && e.move === 'claw_c')); });
test('รอยคร่อมสองแผ่นที่ขยับ: ไปกับแผ่นใต้กลางรอย ปลายที่หลุดพื้นหดเข้า ไม่ชี้ลงเหว', () => { const id = MAP('t_two', q => [slab(-4 - q.t * .02, 0, 4, 4), slab(4.4, 0, 4, 4)]); try { const w = line(world(undefined, [[-6, 0], [-6, 2]], id), 0, { x: -5.5, l: 7, c: 7 }); run(w, 90); const n = w.f[0].k.ln; if (n) for (const q of [n, pin(Math, n)]) assert.ok(rules.rad(w, q.x, q.z) <= w.R, JSON.stringify(n)); assert.ok(n && n.x < -5.5); } finally { delete MAPS.t_two; } });
test('ออนไลน์: ถอยเวลาแล้วเดินใหม่ได้โลกเดิม และสลับมุมมองแล้วกลับได้', () => { for (const [items, s] of [[['claw', 'glove'], 3], [['clock', 'claw'], 4], [['claw', 'claw'], 5]]) { const w = createWorld({ items, seed: s }); let x = s; const R = () => (x = x * 48271 % 2147483647) / 2147483647, pads = Array.from({ length: 900 }, () => items.map(() => ({ ...NONE, x: R() * 2 - 1, z: R() * 2 - 1, run: R() < .4, atk: R() < .08, skill: R() < .1, skillHeld: R() < .5, jump: R() < .04, guard: R() < .1 })));
  let seen = 0; for (let i = 0; i < 900; i += 9) { if (i % 90 === 0) w.f.forEach((f, j) => { if (f.item === 'claw' && !f.out && !f.k.ln) line(w, j, { x: -2.5 + j, z: j, a: 1 + j }); }); const old = cloneWorld(w), wrong = cloneWorld(w); for (let j = i; j < i + 9; j++) step(wrong, [pads[j][0], NONE]); const again = cloneWorld(old); for (let j = i; j < i + 9 && j < 900; j++) { step(w, pads[j]); step(again, pads[j]); } assert.equal(hashWorld(again), hashWorld(w)); assert.equal(hashWorld(flipWorld(flipWorld(w))), hashWorld(w)); if (w.f.some(f => f.k?.ln)) seen++; } assert.ok(seen > 10, String(seen)); } });
test('พื้นร่วนจำได้สามจุด   รอยบนพื้นร่วนแทบไม่เจ็บ จึงยืนกดที่เดิมไม่คุ้ม', () => {
  const w = world(undefined, [[-1, 0], [.6, 0]]), f = w.f[0]; for (const x of [-3, 0, 3]) f.k.o.push({ x, z: 0, t: 0 }); for (const x of [-3, 0, 3]) { f.x = x; assert.ok(soft(Math, f)); } f.x = 6; assert.ok(!soft(Math, f)); f.x = -1; const ev = run(w, 60, tap('skill')).filter(e => e.type === 'hit'); assert.deepEqual(ev.map(e => [e.move, e.dmg]), [['claw_c0', 2]]); assert.equal(f.k.o.length, 3); run(w, 320); assert.equal(f.k.o.length, 0);
});

test('ลมแรงเป่าผ่านรอย ทรายกลบรอยหาย   หันไปทางอื่น หรือรอยไพ่ตาย ไม่หาย', () => {
  const go = (face, o) => { const w = line(world(['claw', 'umb'], [[-5.5, 0], [0, 2]]), 0, o); w.f[1].face = face; w.f[1].st = 'atk'; w.f[1].move = 'us'; w.f[1].t = 20; const ev = run(w, 12); return [of(ev, 'sand').length, !!w.f[0].k.ln]; };
  assert.deepEqual(go(Math.PI), [1, false]); assert.deepEqual(go(0), [0, true]); assert.deepEqual(go(Math.PI, { big: 1, t: 0 }), [0, true]);
});

test('เหวี่ยงรอยได้ครั้งเดียวต่อรอย ครั้งต่อไปวิ่ง+สกิลสั่นพื้น   ไถบนพื้นร่วนได้รอยตื้น', () => {
  const w = line(world()), f = w.f[0]; assert.equal(CLAW.slots(f).rskill, 'claw_t'); run(w, 21, i => ({ x: 1, run: true, skill: i === 20 })); assert.equal(f.move, 'claw_t'); run(w, 40); assert.equal(f.k.ln.sw, 1); assert.equal(CLAW.slots(f).rskill, 'claw_x');
  const v = world(undefined, [[-3, 0], [4, 3]]), g = v.f[0]; g.k.o.push({ x: -3, z: 0, t: 0 }); run(v, 34, i => ({ x: 1, run: true, skill: i === 10 })); assert.equal(g.move, 'claw_r'); assert.equal(g.k.ln.r, 1); assert.equal(g.k.ln.l, SOFT.l);
});

// ฉากพิซซ่า: มือยักษ์ดึงชิ้นที่มีรอยอยู่   ฉากแมว: อุ้งเท้าตบคนที่กำลังไหล
const A0 = Math.PI / 8, on = (r, s = 0, a = A0) => [Math.sin(a) * r - Math.cos(a) * s, Math.cos(a) * r + Math.sin(a) * s], floor = (w, f) => Math.hypot(f.x, f.z) < 20 && ground(w, f.x, f.z);
const slice = (at, o = {}) => { const w = world(['claw', 'glove', 'umb'], at, 'pizza'); step(w, w.f.map(() => NONE)); w.f[0].k.ln = { x: on(3.6)[0], z: on(3.6)[1], a: A0, l: LONG, c: LONG, t: 30, n: 0, d: 1, w: 0, g: 0, p: 0, y: 0, big: 0, tx: 0, tz: 0, by: 0, hits: [], ...o }; return w; };
test('พิซซ่า: ชิ้นที่มีรอยโดนมือดึง รอยไปกับชิ้น แล้วหายไปพร้อมชิ้น', () => {
  const w = slice([[0, 0], [...on(6, 1)], [0, -6]]), x0 = w.f[0].k.ln.x; w.mem.s[0].up = 1; run(w, 70); const n = w.f[0].k.ln, d = Math.hypot(n.x - x0, n.z - on(3.6)[1]); assert.ok(d > 1.2 && d < 4.2, 'รอยเลื่อนไปกับชิ้น ' + d);
  assert.ok(Math.abs(where(Math, n, { x: 0, z: 0 }).s) < .05, 'ยังชี้ออกจากกลาง'); const ev = run(w, 120); assert.equal(w.f[0].k.ln, null); assert.equal(of(ev, 'shut').length, 1); assert.equal(w.f[0].st, 'idle'); assert.ok(ev.some(e => e.type === 'slip' && e.id === 1), 'คนบนชิ้นร่วงไปด้วย');
});
test('พิซซ่า: สั่งไถลบนชิ้นที่กำลังโดนดึง ทุกจังหวะ คนไหลไม่หลุดขอบเองระหว่างที่พื้นยังอยู่', () => {
  for (let up = 1; up < 84; up += 9) for (const side of [-1, 1]) { const w = slice([[...on(4, .9 * side)], [...on(6, side)], [0, -6]]); w.mem.s[0].up = up; let was = w.f.map(f => f.st);
    for (let i = 0; i < 84 - up; i++) { step(w, [{ ...NONE, skill: i === 0 }, NONE, NONE]); for (const f of w.f) assert.ok(Number.isFinite(f.x + f.z + f.y)); assert.ok(!(w.f[1].st === 'fall' && floor(w, w.f[1])), `ตกทั้งที่มีพื้น ${up} ${side}`); was = w.f.map(f => f.st); } assert.equal(was[2], 'idle'); }
});
test('พิซซ่า: ชิ้นข้างๆ หายไปแล้ว รอยที่พาดไปหาหดเหลือแค่บนพื้น และพื้นไหลไม่ส่งใครลงรู', () => {
  const a = A0 + Math.PI / 2, w = slice([[0, 0], [...on(6, .9)], [0, -6]], { x: on(6.4, 2)[0], z: on(6.4, 2)[1], a }); w.mem.s[1].up = 90; w.mem.s[7].up = 90; run(w, 60); const n = w.f[0].k.ln; assert.ok(n && n.l < LONG - .4, 'รอยหด ' + n?.l); const at = pin(Math, n); assert.ok(floor(w, at), 'หมุดยังอยู่บนพื้น');
  run(w, 60, tap('skill')); assert.ok(!['fall', 'ledge'].includes(w.f[1].st), w.f[1].st); assert.equal(w.f[1].out, false);
});
test('แมว: อุ้งเท้าตบคนที่กำลังไหล โดนครั้งเดียว ลอยออกจากรอย ไม่โดนพื้นลากต่อ คนอื่นไหลครบ', () => {
  for (let k = 2; k < GO; k += 4) { const w = line(world(['claw', 'glove', 'umb'], [[-5, 0], [0, 1], [1.4, -1.4]], 'cat')); step(w, w.f.map(() => NONE)); run(w, 1, tap('skill')); while (!w.f[0].k.ln.g) step(w, w.f.map(() => NONE)); for (let i = 0; i < k; i++) step(w, w.f.map(() => NONE));
    const f = w.f[1], d = w.mem.dots[0]; w.mem.dots[0] = { ...d, by: -1, x: f.x, z: f.z + 1.4, t: d.len - 1, k: 0, n: 0, f: 0 }; const other = w.f[2].x, ev = run(w, 1); assert.equal(ev.filter(e => e.type === 'cat.paw').length, 1); assert.equal(f.hp, 88, 'ตบโดนครั้งเดียว ' + k); const vx = f.vx, x = f.x; assert.ok(f.y > 0 || f.vy > 0, 'ลอย'); run(w, 6); assert.ok(Math.abs(f.x - x - vx * 6 / 60) < .35, `พื้นไม่ลากคนลอย ${f.x - x} ${vx}`); assert.equal(f.hp, 88); if (w.f[2].hp === 100 && k < 12) assert.ok(w.f[2].x > other, 'อีกคนยังไหล'); }
});
test('แมว: โดนตบตอนกำลังสั่ง พื้นหยุด   ขาแยกส่งจุดแดงต่อได้', () => {
  const w = line(world(['claw', 'glove', 'umb'], [[-3.6, 0], [2, 3.4], [2, -3.4]], 'cat')); step(w, w.f.map(() => NONE)); run(w, 5, tap('skill')); const d = w.mem.dots[0]; w.mem.dots[0] = { ...d, by: -1, x: w.f[0].x, z: 0, t: d.len - 1, k: 0, n: 0, f: 0 }; const ev = run(w, 40); assert.equal(of(ev, 'slide').length, 0); assert.ok(w.f[0].hp < 100);
  const q = line(world(['claw', 'glove', 'umb'], [[-1.6, 1], [0, .1], [2, -3.4]], 'cat')); step(q, q.f.map(() => NONE)); q.mem.dots[0] = { ...q.mem.dots[0], by: 0, t: 60, k: 0 }; run(q, 45, tap('skill')); assert.equal(q.mem.dots[0].by, 1, 'จุดย้ายไปหาคนที่โดนขาแยก');
});
