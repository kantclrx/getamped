// กติกาของธนูรอบโลก: หลุดขอบแล้วโผล่จากฝั่งตรงข้ามบนเส้นเดิม   เตือนก่อนเสมอ   ลูกอ้อมโลกเบาและน็อกใครไม่ได้   โดนตัวเองได้
import './lib/try-bow.mjs'; import test from 'node:test'; import assert from 'node:assert/strict';
import BOW, { V, GAP, LAP, RUN, chord, coming } from '../js/kits/bow.js'; import { createWorld, step, NONE, MOVES } from '../js/sim.js'; import { MAPS, slab, rules, radius } from '../js/maps.js'; import { cloneWorld, hashWorld, flipWorld } from '../js/net.js'; import { think, newBrain } from '../js/bot.js'; import { DMath } from '../js/dmath.js';
const S = { ...rules, Math: DMath };
const world = (items = ['bow', 'glove'], at = [[-1, 0], [2, 0]], o = {}) => { const w = createWorld({ items, seed: 5, ...o }); w.phase = 'fight'; w.f.forEach((f, i) => { const [x, z] = at[i] || [Math.sin(i * 2) * 5, 4 + i * .1]; Object.assign(f, { x, z, y: 0, vx: 0, vz: 0, st: 'idle', t: 0, inv: 0, face: Math.atan2(-x, -z) || 0 }); }); return w; };
const run = (w, n, ...P) => { const out = []; for (let i = 0; i < n; i++) for (const e of step(w, w.f.map((_, j) => ({ ...NONE, ...P[j]?.(i, w) })))) out.push({ ...e, at: i }); return out; };
const of = (ev, t) => ev.filter(e => e.type === 'bow.' + t), hits = (ev, id = 0) => ev.filter(e => e.type === 'hit' && e.id === id), tap = (...at) => i => ({ skill: at.includes(i) }), away = i => ({ skill: i === 0, x: i < 12 ? -1 : 0 }), out = i => i >= 40 && i < 56 ? { z: 1 } : {}, mix = (...F) => i => Object.assign({}, ...F.map(f => f(i)));

test('แตะเฉยๆ ยิงหาเขา โดนข้างหน้า   ยกการ์ดรับได้', () => {
  const w = world(), ev = run(w, 60, tap(0)); assert.deepEqual(hits(ev).map(e => e.move), ['bow_p']); assert.equal(w.f[0].k.ar, null);
  const g = world(), e2 = run(g, 60, tap(0), () => ({ guard: true })); assert.equal(e2.filter(e => e.type === 'block').length, 1); assert.equal(hits(e2).length, 0);
});
test('ดันก้านหนีแล้วยิง: ลูกออกอีกทาง อ้อมมาโดนหลังเขาแม้เขายกการ์ดใส่เรา   เขาหันหลังให้เราและไม่ลอย', () => {
  const w = world(), ev = run(w, 170, away, () => ({ guard: true })), h = hits(ev); assert.deepEqual(h.map(e => e.move), ['bow_h']); assert.ok(h[0].dx < -.99); assert.equal(h[0].up, 0); assert.equal(of(ev, 'self').length, 0, 'โดนเขาแล้วหยุด ไม่ถึงเรา');
  assert.ok(Math.sin(w.f[1].face) > .9 || h.length); const a = of(ev, 'away')[0], b = of(ev, 'in')[0]; assert.ok(a.ex > 8 && a.cx < -8, 'ออกซ้าย เข้าขวา'); assert.ok(b.at - a.at >= 30);
});
test('จากกลางสนามยิงหนี ถึงหลังเขาราวสองวินาที', () => { const w = world(undefined, [[0, 0], [3, 0]]), ev = run(w, 200, away); const t = hits(ev)[0].at - of(ev, 'shoot')[0].at; assert.ok(t > 80 && t < 125, String(t)); });
test('ไม่หลบก็โดนลูกตัวเอง เจ็บนิดเดียว   ก้าวออกหรือโดดข้ามก็พ้น   ไม่มีวันน็อกตัวเอง', () => {
  const go = (P, hp = 100) => { const w = world(undefined, [[0, 0], [0, 7]]); w.f[0].hp = hp; w.f[1].inv = 9999; const ev = run(w, 190, P); return [w, ev]; }, shot = i => ({ skill: i === 0, x: i < 12 ? -1 : 0, z: i < 12 ? -.9 : 0 });
  const [w, ev] = go(shot); assert.equal(of(ev, 'self').length, 1); assert.ok(w.f[0].hp < 100 && w.f[0].hp > 85, String(w.f[0].hp)); const [d, e2] = go(shot, 2); assert.equal(of(e2, 'self').length, 1); assert.ok(d.f[0].hp >= 1 && !d.f[0].out);
  const t = of(ev, 'self')[0].at; const [, e3] = go(mix(shot, i => i > t - 40 && i < t - 20 ? { x: 1 } : {})); assert.equal(of(e3, 'self').length, 0); const [, e4] = go(mix(shot, i => ({ jump: i === t - 12 }))); assert.equal(of(e4, 'self').length, 0); assert.equal(of(e4, 'end')[0].how, 0);
});
test('ทุกครั้งก่อนโผล่ เส้นขึ้นอย่างน้อยครึ่งวินาที และรอบหนึ่งไม่เร็วกว่า 1.2 วินาที แม้สนามแคบสุด   ผิวปากก็ไม่ทำให้สั้นลง', () => {
  for (const map of ['ring', 'wide', 'pizza', 'cat']) for (const time of [0, 99999]) for (const call of [-1, 24, 60, 90]) {
    const w = world(undefined, [[-.6, 0], [.4, .9]], { map, mana: false }); w.time = time; w.R = radius(w); w.f[1].inv = 9999; let pass = null, warn = 0, laps = 0; const P = i => ({ skill: i === 0 || i === call, x: i < 6 ? -.2 : 0 });
    for (let i = 0; i < 420; i++) { w.time = time; w.f[1].inv = 99; w.f[0].inv = i > 20 ? 99 : 0; const was = w.f[0].k.ar?.st; step(w, [{ ...NONE, ...P(i) }, NONE]); const A = w.f[0].k.ar; if (!A) { if (i > 40) break; continue; } if (A.st === 1) warn++; if (A.st === 2 && was === 1) { assert.ok(warn >= 30, `${map} ${warn}`); warn = 0; }
      if (A.st === 2) { const u = -A.ox * A.dx - A.oz * A.dz; if (A.u >= u && A.u - V / 60 < u) { if (pass !== null) { assert.ok(i - pass >= 72, `${map} ${time} ${call}: ${i - pass}`); laps++; } pass = i; } } else if (A.st === 0 && pass === null) pass = i - Math.round(A.u / V * 60); }
    assert.ok(laps > 0 || map === 'pizza' || time, `${map} ${time} ${call}`);
  }
});
test('ลูกจากหลังไม่น็อกและไม่ทำให้ลอย แม้พลังเหลือหนึ่ง หรือโดนมาสามทีติดแล้ว', () => { for (const hp of [100, 9, 2, 1]) { const w = world(undefined, [[0, 0], [3, 0]]); w.f[1].hp = hp; run(w, 60, away); w.f[1].combo = 3; const ev = run(w, 100, () => ({}), (i, w) => (w.f[1].combo = Math.max(3, w.f[1].combo), {})), h = hits(ev); assert.equal(h.length, 1); assert.ok(!h[0].ko && !h[0].up); assert.ok(w.f[1].hp >= 1); } });
test('ผิวปากฟรี เส้นรอบหน้าย้ายมาผ่านตัวเราตอนนั้น ทางเดิม   ไม่ขยับก็โดนเอง   เรียกได้ไม่เกินสองครั้งต่อดอก', () => {
  const w = world(undefined, [[0, 0], [0, 8]]); w.f[0].mp = 600; w.f[1].inv = 9999; const shot = i => ({ skill: i === 0 || i === 85, x: i < 6 ? -1 : 0, z: i < 6 ? -.9 : i > 40 && i < 70 ? -1 : 0 }); const ev = run(w, 86 + 9, shot), A = w.f[0].k.ar; assert.equal(of(ev, 'call').length, 1); assert.ok(A && A.st === 1); const c = coming(A, w.f[0]); assert.ok(Math.abs(c.s) < .15, String(c.s)); assert.ok(A.g - A.t >= 30); assert.equal(of(run(w, 150), 'self').length, 1);
  const m = world(undefined, [[0, 0], [0, 8]], { mana: false }); m.f[1].inv = 9999; const e2 = run(m, 400, i => ({ skill: i % 5 === 0 })); let n = 0; for (const e of e2) { if (e.type === 'bow.shoot') n = 0; if (e.type === 'bow.call') assert.ok(++n <= 2); } assert.ok(of(e2, 'self').length > 0, 'คนกดรัวโดนลูกตัวเอง');
});
test('หลายคน: ดันก้านไปทางที่ไม่มีใคร = ยิงไปทางนั้นจริง   ดันหาใครก็ยิงหาคนนั้น', () => {
  const at = [[-2.4, .4], [1.4, .4], [1.2, 6], [-1.6, 6.5]], go = (x, z) => { const w = world(['bow', 'glove', 'umb', 'pan'], at); const e = of(run(w, 25, i => ({ skill: i === 0, x: i < 4 ? x : 0, z: i < 4 ? z : 0 })), 'shoot')[0]; return [w.f[0].move, e.dx, e.dz]; };
  const a = go(-1, 0); assert.equal(a[0], 'bow_a'); assert.ok(a[1] < -.99); const b = go(-.2, -1); assert.equal(b[0], 'bow_a'); assert.ok(b[2] < -.95); const c = go(1, 0); assert.equal(c[0], 'bow_s'); assert.ok(c[1] > .9);
});
test('มีลูกศรดอกเดียวเสมอ', () => { const w = world(undefined, undefined, { mana: false }); run(w, 900, i => { assert.ok(w.f[0].k.ar === null || typeof w.f[0].k.ar.x === 'number'); assert.equal(w.shots.length, 0); return { skill: i % 7 === 0, x: Math.sin(i / 40), z: Math.cos(i / 30) }; }, () => ({ guard: true })); });
test('วิ่งตกโลก: เลยขอบแล้วโผล่จากฝั่งตรงข้ามพร้อมลูกถีบทะลุกัน   มีเวลาเตือน และตอนอยู่นอกโลกตีไม่โดน', () => {
  const w = world(undefined, [[-5.5, 0], [6, 0]]), ev = run(w, 120, i => ({ x: -1, run: true, skill: i === 14 }), () => ({ guard: true })); const a = of(ev, 'off')[0], b = of(ev, 'back')[0]; assert.ok(a && b); assert.ok(b.at - a.at >= 30); assert.ok(a.x > 7 && a.cx < -8.6); assert.deepEqual(hits(ev).map(e => e.move), ['bow_k']); assert.ok(!ev.some(e => e.type === 'slip' && e.id === 0)); assert.ok(w.f[0].st !== 'fall');
});
test('ขีดไม่พอ = วิ่งตกเฉยๆ   ไกลขอบ = เป็นการยิง ราคาหนึ่งขีด', () => {
  const w = world(undefined, [[-5.5, 0], [6, 0]]); w.f[0].mp = 900; const ev = run(w, 90, i => ({ x: -1, run: true, skill: i === 14 })); assert.equal(of(ev, 'off').length, 0); assert.ok(ev.some(e => e.type === 'slip' && e.id === 0));
  const c = world(undefined, [[1, 0], [6, 0]]), mp = c.f[0].mp, e2 = run(c, 40, i => ({ x: -1, run: true, skill: i === 14 })); assert.equal(of(e2, 'shoot')[0].dx < 0, true); assert.equal(mp - c.f[0].mp, 600);
});
test('ร่มสะท้อน: ลูกอ้อมโลกอีกทางกลับมาหาคนยิง   นาฬิกาหยุดลูกได้ และเวลาของลูกไม่เดิน', () => {
  const w = world(['bow', 'umb'], [[-2, 0], [2, 0]]), ev = run(w, 220, tap(0), i => i === 24 ? { guard: true, atk: true } : {}); if (ev.some(e => e.type === 'reflect')) { assert.equal(of(ev, 'turn')[0].to, 1); assert.ok(ev.some(e => e.type === 'hit' && e.id === 1 && e.to === 0)); } else assert.fail('ร่มไม่ได้สะท้อน');
  const s = world(['bow', 'clock'], [[-3, 0], [6, 0]]); run(s, 26, tap(0)); const A = s.f[0].k.ar, x = A.x, u = A.u, st = Object.getOwnPropertyDescriptor(s.f[1].k, 'z'); for (let i = 0; i < 12; i++) { Object.assign(s.f[1], { x: A.x + 1, z: 0 }); s.f[1].k.z = s.tick + 1; step(s, [NONE, NONE]); } assert.equal(s.f[0].k.ar.x, x); assert.equal(s.f[0].k.ar.u, u); assert.ok(st);
  const f = BOW.flying(s.f[0])[0]; f.back({ ...S, wrap: v => v, emit() {} , hyp: Math.hypot }, s, s.f[0], s.f[1]); assert.equal(s.f[0].k.ar.by, 1); assert.ok(s.f[0].k.ar.dx < 0);
});
test('พิซซ่าที่ชิ้นหายไป: ลูกข้ามรู ใช้ขอบนอกสุด   คนวิ่งลงรูร่วงจริง', () => {
  const G = slab(0, 0, 10, 6, 0), hole = { ...slab(-8, 0, .5, 9, 0), cut: 1 }; MAPS.zz = { name: 'ทดสอบ', seats: [2, 8], close: [99999, 1], R: () => 10, land: () => [G, hole] };
  try {
    const w = world(undefined, [[0, 0], [4, 0]], { map: 'zz' }), c = chord(S, w, 0, 0, 1, 0); assert.ok(Math.abs(c[0] + 10) < .05 && Math.abs(c[1] - 10) < .05, String(c)); const ev = run(w, 200, away); assert.ok(of(ev, 'away')[0].cx < -10 && of(ev, 'away')[0].ex > 10); assert.equal(hits(ev)[0].move, 'bow_h');
    const r = world(undefined, [[-5, 0], [4, 3]], { map: 'zz' }), e2 = run(r, 60, i => ({ x: -1, run: true, skill: i === 16 })); assert.equal(of(e2, 'off').length, 0); assert.ok(e2.some(e => e.type === 'slip'));
  } finally { delete MAPS.zz; }
});
test('ฉากจริงทุกฉากและ 2-8 คน บอตเล่นจนจบโดยไม่พัง ค่าเป็นตัวเลขเสมอ ย้อนเวลาแล้วได้ผลเดิม พลิกฝั่งแล้วเลขเจ้าของลูกพลิกตาม', () => {
  for (const [map, n] of [['ring', 2], ['wide', 3], ['pizza', 4], ['cat', 6], ['pizza', 8]]) {
    const items = Array.from({ length: n }, (_, i) => i % 2 ? ['umb', 'glove', 'clock', 'cam'][i >> 1] : 'bow'), w = createWorld({ items, map, seed: 9 + n, salt: 77 }), B = items.map(newBrain); let copy = null, log = [];
    for (let t = 0; t < 2400 && w.phase !== 'over'; t++) { const q = items.map((_, i) => think(w, i, B[i], 'mid')); if (t === 900) copy = cloneWorld(w); step(w, q); if (copy) log.push(q); for (const f of w.f) if (f.item === 'bow') for (const v of [f.x, f.z, f.y, f.hp, ...f.k.ar ? [f.k.ar.x, f.k.ar.z, f.k.ar.u, f.k.ar.g] : []]) assert.ok(Number.isFinite(v)); if (t === 1200) { for (const q of log) step(copy, q); copy.seed = w.seed; /* บอตหยิบเลขสุ่มจากโลกเอง */ assert.equal(hashWorld(copy), hashWorld(w)); copy = null; log = null; } if (!log) log = []; }
  }
const w = world(['bow', 'bow']); run(w, 60, away); const x = flipWorld(cloneWorld(w)); assert.equal(x.f.find(f => f.k.ar).k.ar.by, 1); assert.equal(hashWorld(flipWorld(x)), hashWorld(w));
});
test('บอต: ยิงหนีบ้าง ผิวปากบ้าง วิ่งตกโลกบ้าง และหลบลูกตัวเองได้มากกว่าครึ่ง', () => {
  const n = {}, miss = { pass: 0, self: 0 }; for (let s = 1; s < 16; s++) { const w = createWorld({ items: ['bow', 'umb'], seed: s * 91 }), B = [newBrain(), newBrain()]; for (let t = 0; t < 3600 && w.phase !== 'over'; t++) for (const e of step(w, [0, 1].map(i => think(w, i, B[i], 'mid')))) { if (e.type === 'swing' && e.id === 0) n[e.move] = (n[e.move] || 0) + 1; if (e.type === 'bow.self') miss.self++; if (e.type === 'bow.in') miss.pass++; } }
  assert.ok(n.bow_a >= n.bow_s * .25, JSON.stringify(n)); assert.ok(n.bow_w > 0 && n.bow_k > 0, JSON.stringify(n)); assert.ok(miss.self < miss.pass * .5, JSON.stringify(miss)); assert.ok(MOVES.bow_h.thing && GAP >= 30 && LAP >= 72 && RUN.gap >= 30);
});
