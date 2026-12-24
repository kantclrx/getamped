// ฉากลองกำแพงพัง: กติกาของชิ้น อะไรถูกบัง ย้อนเวลาข้ามตอนกำแพงพัง และฉากอื่นไม่รู้จักมัน: node --test test/wall.test.mjs
process.env.TRY = 'wall';
import test from 'node:test'; import assert from 'node:assert/strict'; import { execFileSync } from 'node:child_process';
const { createWorld, step, NONE, MOVES } = await import('../js/sim.js'), { hashWorld, cloneWorld, stateText, readState, flipWorld, pack, unpack } = await import('../js/net.js'), { SOLID, defsOf, open, at, standing, crosses, under } = await import('../js/solid.js'), { brawl, newCrowd } = await import('../js/crowd.js'), { think, newBrain } = await import('../js/bot.js'), { MAPS, edge } = await import('../js/maps.js');
const mk = (items = ['glove', 'umb'], o = {}) => { const w = createWorld({ items, map: 'wall', seed: 3, ...o }); while (w.phase !== 'fight') step(w, items.map(() => NONE)); return w; }, put = (f, x, z, o = {}) => Object.assign(f, { x, z, y: 0, vx: 0, vy: 0, vz: 0, st: 'idle', t: 0, ...o });
const run = (w, n, f = () => []) => { const ev = []; for (let i = 0; i < n; i++) { const q = f(i); ev.push(...step(w, w.f.map((_, j) => ({ ...NONE, ...q[j] }))).map(e => ({ ...e, at: i }))); } return ev; }, has = (ev, t) => ev.filter(e => e.type === 'wall.' + t);
const D = defsOf(mk()), W = 0, d = D[W], P = D.findIndex(x => x.kind === 'pillar'), nrm = [d.s, d.k], front = r => [d.x - nrm[0] * r, d.z - nrm[1] * r]; // front = ห่างจากกำแพงแผ่นแรกมาทางกลางสนามกี่เมตร
const fling = (w, v, r = .9) => { put(w.f[1], ...front(r), { st: 'air', y: .1, vx: nrm[0] * v, vz: nrm[1] * v, vy: 4, react: 'launch' }); put(w.f[0], -1, 0); };
const side = f => (f.x - d.x) * nrm[0] + (f.z - d.z) * nrm[1];

test('ปลิวแรงทะลุ ปลิวกลางเด้งและร้าว ยิ่งร้าวขีดยิ่งต่ำ ไม่มีใครน็อกเพราะกำแพง', () => {
  assert.ok(SOLID.smash[0] > SOLID.smash[1] && SOLID.smash[1] > SOLID.smash[2] && SOLID.smash[2] > SOLID.crack);
  for (const n of [0, 1, 2]) for (const [v, through] of [[SOLID.smash[n] + .1, true], [SOLID.smash[n] - .1, false]]) {
    const w = mk(); w.mem.s[W].n = n; w.f[1].hp = 1.2; fling(w, v); const ev = run(w, 60); assert.equal(has(ev, 'smash').length, through ? 1 : 0, `ขั้น ${n} แรง ${v}`); assert.equal(has(ev, 'bump').length, through ? 0 : 1); assert.equal(w.mem.s[W].n, through ? 3 : n + 1); assert.ok(through ? side(w.f[1]) > 1.2 : side(w.f[1]) < -.6, `อยู่ผิดฝั่ง ${side(w.f[1])}`); assert.ok(w.f[1].hp >= 1 && !w.f[1].out);
  }
});
test('เดิน วิ่ง หรือโดนดันเบาๆ ไม่ทะลุ ไม่ร้าว และไถลไปได้', () => {
  for (const q of [{ x: nrm[0], z: nrm[1], run: true }, { x: nrm[0], z: nrm[1] }]) { const w = mk(); put(w.f[0], ...front(1.2)); put(w.f[1], -4, -4); run(w, 90, () => [q]); assert.ok(side(w.f[0]) < -SOLID.body - d.h + .15); assert.equal(w.mem.s[W].n, 0); }
  const w = mk(); put(w.f[0], ...front(1)); put(w.f[1], -4, -4); const a = .7, q = { x: nrm[0] * a + nrm[1] * a, z: nrm[1] * a - nrm[0] * a, run: true }, x0 = w.f[0].x, z0 = w.f[0].z; run(w, 40, () => [q]); assert.ok(Math.hypot(w.f[0].x - x0, w.f[0].z - z0) > 1.5, 'ต้องไถล');
  const h = mk(); put(h.f[1], ...front(.75), { st: 'hurt', stun: 30, vx: nrm[0] * 9, vz: nrm[1] * 9 }); put(h.f[0], -4, 0); assert.equal(has(run(h, 30), 'smash').length, 0); assert.equal(h.mem.s[W].n, 0);
});
test('ยืนตรงไหนก็เดินออกจากกำแพงได้ แม้เริ่มจากกลางเนื้อกำแพง', () => {
  for (const s of D) for (let k = 0; k < 24; k++) { const w = mk(), a = k * Math.PI / 12; put(w.f[0], s.x + Math.sin(a) * .1 * (k % 5), s.z + Math.cos(a) * .1 * (k % 5)); put(w.f[1], s.x > 0 ? -6 : 6, 0); run(w, 25); for (const q of D) assert.ok(edge(q, w.f[0].x, w.f[0].z)[0] > SOLID.body - .02); const x = w.f[0].x, z = w.f[0].z; run(w, 40, () => [{ x: Math.sin(a), z: Math.cos(a), run: true }]); const go = Math.hypot(w.f[0].x - x, w.f[0].z - z); run(w, 40, () => [{ x: -Math.sin(a), z: -Math.cos(a), run: true }]); assert.ok(Math.max(go, Math.hypot(w.f[0].x - x, w.f[0].z - z)) > .8, `${s.kind} ${k}`); }
});
test('หมัด ลม แสงแฟลช และคลื่น ไม่ผ่านกำแพงที่ยังตั้งอยู่ แต่ผ่านเมื่อพังแล้ว', () => {
  const shot = (item, q, gone, far = 1) => { const w = mk([item, 'umb']); if (gone) w.mem.s[W].n = 3; put(w.f[0], ...front(far)); put(w.f[1], ...front(-.95)); w.f[0].face = Math.atan2(nrm[0], nrm[1]); w.f[1].face = w.f[0].face; const hp = w.f[1].hp; run(w, 80, i => [i === 0 ? q : i < 60 && q.hold ? { skillHeld: true } : {}]); return hp - w.f[1].hp; };
  for (const [item, q] of [['umb', { skill: true }], ['cam', { skill: true }], ['amp', { skill: true }]]) { assert.equal(shot(item, q, false), 0, item); assert.ok(shot(item, q, true) > 0, item + ' หลังพัง'); }
});
test('ลูกวาร์ปค้างที่กำแพง ยังสลับไปหาได้   ไม่ทำให้กำแพงร้าว', () => {
  const w = mk(['glove', 'umb']); put(w.f[0], ...front(2.2)); put(w.f[1], ...front(-1.5)); w.f[0].face = Math.atan2(nrm[0], nrm[1]); run(w, 70, i => [{ skill: i === 0, skillHeld: true }]); const s = w.shots.find(s => s.move === 'gb'); assert.ok(s, 'ลูกยังอยู่'); assert.ok((s.x - d.x) * nrm[0] + (s.z - d.z) * nrm[1] < 0); const [x, z] = [s.x, s.z]; run(w, 12, i => [{ skill: i === 0 }]); assert.ok(Math.hypot(w.f[0].x - x, w.f[0].z - z) < .8); assert.equal(w.mem.s[W].n, 0);
});
test('ตีหนักสามครั้งพัง ตีเบาไม่ร้าว', () => {
  const w = mk(['umb', 'glove']), hit = q => { put(w.f[0], ...front(1.1)); w.f[0].face = Math.atan2(nrm[0], nrm[1]); put(w.f[1], -5, -2); return run(w, 60, i => [i === 0 ? q : {}]); }; hit({ atk: true }); assert.equal(w.mem.s[W].n, 0); for (const n of [1, 2, 3]) { hit({ skill: true, x: nrm[0] * .4, z: nrm[1] * .4 }); assert.equal(w.mem.s[W].n, n); }
});
test('เสา: หนักครั้งที่สามเริ่มล้ม เตือนอย่างน้อย 0.8 วินาที ล้มไปทางแรง โดนทุกคนรวมคนตี และทับกำแพงพัง', () => {
  assert.ok(SOLID.warn / 60 >= .8); const w = mk(['umb', 'glove']), p = D[P]; w.mem.s[P].n = 2; put(w.f[0], p.x + 1.3, p.z, { face: -Math.PI / 2 }); put(w.f[1], 0, 5); const ev = run(w, 60, i => [i === 0 ? { skill: true, x: -.4 } : {}]), tip = has(ev, 'tip')[0]; assert.ok(tip); assert.ok(tip.dx < -.9);
  const s = w.mem.s[P]; assert.equal(s.n, 3); put(w.f[0], p.x + s.x * 2, p.z + s.z * 2); put(w.f[1], p.x + s.x * 3.4, p.z + s.z * 3.4 + .3); const ev2 = run(w, 60), fall = has(ev2, 'fall')[0]; assert.ok(fall); assert.equal(fall.hit, 2); assert.equal(ev2.filter(e => e.type === 'hit' && e.id === -1).length, 2); assert.equal(w.mem.s[P].n, 4);
  const c = mk(); Object.assign(c.mem.s[P], { n: 3, t: SOLID.warn - 2, x: 1, z: 0 }); put(c.f[0], -5, 3); put(c.f[1], p.x + 2, p.z, { combo: 3, st: 'hurt', stun: 40, react: 'headL' }); run(c, 5); assert.ok(c.f[1].combo >= 3, 'เสาล้มใส่ต้องไม่ล้างตัวนับ ไม่งั้นโดนต่อได้อีกชุด');
  const v = mk(); Object.assign(v.mem.s[P], { n: 3, t: SOLID.warn - 2, x: (d.x - p.x) / Math.hypot(d.x - p.x, d.z - p.z), z: (d.z - p.z) / Math.hypot(d.x - p.x, d.z - p.z) }); put(v.f[0], -5, 3); put(v.f[1], -5, -1); run(v, 5); assert.equal(v.mem.s[W].n, 3);
});
test('ย้อนเวลาข้ามตอนกำแพงพังและเสาล้ม ได้โลกเดิมทุกบิต   ส่งผ่านเน็ตและพลิกมุมก็เหมือนเดิม', () => {
  const seen = {}; for (let g = 0; g < 14; g++) {
    const n = g % 3 ? 2 : 4, F = ['glove', 'umb', 'amp', 'cam'], w = createWorld({ items: Array.from({ length: n }, (_, i) => F[(g + i) % 4]), map: 'wall', seed: g * 77 + 1, salt: g }), B = w.f.map(n > 2 ? newCrowd : newBrain), tape = [], snaps = [cloneWorld(w)], hash = [hashWorld(w)], marks = [];
    for (let t = 0; t < 4500 && w.phase !== 'over'; t++) { const e = cloneWorld(w), q = w.f.map((_, i) => unpack(pack((n > 2 ? brawl : think)(e, i, B[i], 'mid')))); tape.push(q); step(w, q); for (const x of w.events) if (/^wall\.(smash|break|tip|fall|sink|bump)$/.test(x.type)) { marks.push(t + 1); seen[x.type.slice(5)] = 1; } snaps.push(cloneWorld(w)); hash.push(hashWorld(w)); }
    for (const m of marks) { const a = Math.max(0, m - 12), x = cloneWorld(snaps[a]), y = n === 2 ? readState(stateText(snaps[a])) : cloneWorld(JSON.parse(JSON.stringify(snaps[a]))); assert.ok(y); for (let t = a; t < Math.min(tape.length, m + 20); t++) { step(x, tape[t]); step(y, tape[t]); assert.equal(hashWorld(x), hash[t + 1], `เมล็ด ${g} tick ${t}`); assert.equal(hashWorld(y), hash[t + 1]); } }
    if (n === 2) for (const s of snaps.filter((_, i) => i % 300 === 0)) assert.equal(hashWorld(flipWorld(flipWorld(s))), hashWorld(s));
  } for (const k of ['smash', 'break', 'bump', 'tip', 'fall']) assert.ok(seen[k], k + ' ไม่เคยเกิด');
});
test('ความจำเพี้ยนจากเน็ตไม่ผ่าน', () => { const w = mk(); for (const bad of [s => { s.pop(); }, s => { s[0].n = 9; }, s => { s[1].x = null; }, s => { s[2] = null; }, s => { s[0].t = '1'; }]) { const v = cloneWorld(w); bad(v.mem.s); assert.equal(readState(stateText(v)), null, String(bad)); } });
test('ไม่ใส่ลิงก์ลอง = ไม่มีฉากนี้   ฉากอื่นไม่มีของแข็ง', () => {
  for (const [k, m] of Object.entries(MAPS)) if (k !== 'wall') { assert.equal(m.solid, undefined); const w = createWorld({ map: k }); assert.ok(open(w, -5, 0, 5, 0)); assert.equal(at(w, d.x, d.z), -1); } assert.ok(!MAPS.wall.open);
  const env = { ...process.env }; delete env.TRY; const url = new URL('../js/maps.js', import.meta.url).href; for (const [t, r] of [['', 'false'], ['claw', 'false'], ['WALL', 'false'], ['wall', 'true']]) assert.equal(execFileSync(process.execPath, ['--input-type=module', '-e', `const m = await import(${JSON.stringify(url)}); console.log('wall' in m.MAPS)`], { env: { ...env, TRY: t }, encoding: 'utf8' }).trim(), r, t);
});
test('กำแพงหนาที่ขอบ: แรงที่ทะลุแผ่นบางได้ ยังไม่ทะลุแผ่นหนา และยังกันคนไม่ให้เลยขอบ', () => {
  const i = D.findIndex(x => x.hard > 1), t = D[i]; assert.ok(i >= 0); for (const [v, n] of [[SOLID.smash[0] + .3, 1], [SOLID.smash[0] * t.hard + .3, 3]]) { const w = mk(), r = Math.hypot(t.x, t.z), a = [t.x / r, t.z / r]; put(w.f[0], -a[0] * 3, -a[1] * 3); put(w.f[1], t.x - a[0] * 1.1, t.z - a[1] * 1.1, { st: 'air', y: .1, vx: a[0] * v, vz: a[1] * v, vy: 4, react: 'launch' }); run(w, 20); assert.equal(w.mem.s[i].n, n, `แรง ${v}`); }
});
