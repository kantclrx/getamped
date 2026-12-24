// ตัวลองสนามสูง (?try=tall): ความสูงกับการเคลื่อนไหว   ต้องตั้ง TRY ก่อนโหลดกติกา
process.env.TRY = 'tall'; import test from 'node:test'; import assert from 'node:assert/strict';
const { createWorld, step, NONE, MOVES } = await import('../js/sim.js'), { hashWorld } = await import('../js/net.js'), { high, BLOCKS, DROP, HALF, MID } = await import('../js/maps/tall.js'), { DMath } = await import('../js/dmath.js');
const ON = { ...NONE }, make = (items = ['glove', 'umb'], o = {}) => { const w = createWorld({ map: 'tall', items, salt: 5, ...o }); for (let i = 0; i < 80; i++) step(w, []); return w; };
const at = (w, i, x, z, more) => { const f = w.f[i], h = high(x, z, w.time); Object.assign(f, { x, z, h, y: 0, vx: 0, vz: 0, vy: 0, st: 'idle', t: 9 }, more); return f; }, run = (w, n, q, each) => { const ev = []; for (let i = 0; i < n; i++) { step(w, typeof q === 'function' ? q(i) : [q]); ev.push(...w.events.map(e => e.type)); if (each?.(i)) break; } return ev; };
const J = { ...ON, jump: true }, go = (x, z, more) => ({ ...ON, x, z, run: true, ...more });

test('วิ่งขึ้นบันไดเองจนถึงชั้นกลาง แล้วเดินลงขั้นได้โดยไม่ลอย', () => {
  const w = make(), f = at(w, 0, -9.7, 1); at(w, 1, 12, 3); run(w, 60, go(0, -1)); assert.equal(f.h, 1.8); assert.equal(f.y, 0);
  let up = 0; run(w, 75, go(0, 1), () => { up = Math.max(up, f.y); }); assert.equal(f.h, 0); assert.equal(up, 0);
});
test('ข้างยกพื้นเป็นกำแพง วิ่งเฉยๆ ขึ้นไม่ได้ และเดินตกขอบแล้วร่วงจริง', () => {
  const w = make(), f = at(w, 0, -6.5, 1); at(w, 1, 12, 3); run(w, 90, go(0, -1)); assert.equal(f.h, 0); assert.ok(f.z > -3 + .29, String(f.z));
  at(w, 0, -6.5, -3.4); let air = 0; run(w, 40, go(0, 1), () => { air += f.st === 'jump'; }); assert.equal(f.h, 0); assert.equal(f.y, 0); assert.ok(air > 8, String(air));
});
test('โดดซ้ำสูงกว่าโดดครั้งเดียว ใช้ได้ครั้งเดียว และดันก้าน = พุ่งไกลกว่า', () => {
  const far = (n, q) => { const w = make(), f = at(w, 0, 0, 2); at(w, 1, 12, 3); let top = 0; const ev = run(w, 90, i => [{ ...q, jump: n.includes(i) }], () => { top = Math.max(top, f.y); }); return [top, f.x, ev.filter(e => e === 'jump2').length]; };
  const a = far([0], ON), b = far([0, 18], ON), c = far([0, 18, 30], ON); assert.ok(a[0] < 1.6 && b[0] > 2.3, `${a[0]} ${b[0]}`); assert.equal(c[2], 1);
  assert.ok(far([0, 18], go(1, 0))[1] - far([0], go(1, 0))[1] > .4);
});
test('ถีบกำแพงขึ้นจากพื้นถึงชั้นบนสุดได้ และเกาะขอบแล้วปีนเอง', () => {
  const w = make(), f = at(w, 0, 0, -3.6); at(w, 1, 12, 3); let best = 0; const ev = run(w, 200, i => [go(0, -1, { jump: i % 14 === 0 })], () => { best = Math.max(best, f.h); });
  assert.ok(ev.includes('wallkick')); assert.equal(best, 3.6);
  const u = make(), g = at(u, 0, -6.5, -2.2); at(u, 1, 12, 3); const e2 = run(u, 90, i => [go(0, -1, { jump: i === 0 })], () => g.h === 1.8 && g.st === 'idle'); assert.ok(e2.includes('grab')); assert.equal(g.h, 1.8);
});
test('ตีใครลอยแล้วกดโดด = พุ่งตามไปโดนอีกหนึ่งที คอมโบเต็ม ไม่มีครั้งที่สอง', () => {
  for (const wait of [0, 8, 14]) { const w = make(['umb', 'glove']), f = at(w, 0, -1, 1, { face: Math.PI / 2 }), o = at(w, 1, .5, 1); let hit = -1, n = 0; const ev = run(w, 140, i => [{ ...ON, atk: i === 0, jump: hit >= 0 && i === hit + wait + 1 }], i => { for (const e of w.events) if (e.type === 'hit') { n++; if (hit < 0) hit = i; } if (hit === i && o.st !== 'air') { o.st = 'air'; o.vy = 8; o.y = .1; f.lc = 1; f.lt = 52; } }); assert.ok(ev.includes('leap'), 'leap ' + wait); assert.equal(n, 2, 'hits ' + wait); }
});
test('ตีทะลุพื้นไม่ได้: คนละชั้นไม่โดนหมัด คลื่น และพายุ แต่ลำโพงอัลติถึงทุกชั้น', () => {
  const w = make(['amp', 'glove']); at(w, 0, 0, -3.9, { face: Math.PI }); const o = at(w, 1, 0, -4.8); assert.equal(o.h, 3.6); run(w, 40, { ...ON, atk: true }); assert.equal(o.hp, 100);
  at(w, 0, 0, -2, { face: Math.PI }); at(w, 1, 0, -4.8); w.shots = []; run(w, 70, i => [{ ...ON, skill: i === 0 }]); assert.equal(o.hp, 100);
  const u = make(['umb', 'glove']); at(u, 0, 0, -2, { ult: 100 }); const p = at(u, 1, -10, -6); p.st = 'idle'; run(u, 30, i => [{ ...ON, ult: i === 0 }]); assert.ok(u.storm); at(u, 0, u.storm.x + 2, 2); u.f[0].ult = 0; const x = u.f[0].x; run(u, 60, ON); assert.ok(Math.abs(u.f[0].x - x) < .01);
  const v = make(['amp', 'glove']); at(v, 0, 0, 1, { ult: 100 }); const t = at(v, 1, 0, -6); run(v, 200, i => [{ ...ON, ult: i === 0 }]); assert.ok(t.hp < 100);
});
test('คลื่นจากชั้นบนไหลลงไปโดนคนข้างล่าง', () => { const w = make(['amp', 'glove']); at(w, 0, -9.7, -3.6, { face: 0 }); const o = at(w, 1, -6.8, 1.5); at(w, 1, -9.7, 2.5); run(w, 70, i => [{ ...ON, skill: i === 0 }]); assert.ok(o.hp < 100, String(o.hp)); });
test('ปีกร่วงตามเวลา คนบนปีกตก คนกลางอยู่ต่อ', () => { const w = make(); w.time = DROP - 5; at(w, 0, 0, 1); const o = at(w, 1, 12, -6); assert.equal(o.h, 1.8); run(w, 200, ON); assert.equal(w.f[0].out, false); assert.ok(o.out); });
test('ปุ่มมั่วสี่คน: ไม่มีใครค้างในกำแพงหรือลอยค้าง ย้อนโลกแล้วเดินซ้ำได้เท่าเดิม', () => {
  for (let s = 1; s < 25; s++) {
    const w = createWorld({ map: 'tall', items: ['glove', 'umb', 'amp', 'cam'].slice(0, s % 3 + 2), salt: s, drops: true }); let r = s * 77, hang = w.f.map(() => 0), q = w.f.map(() => ON), copy = null, past = []; const roll = n => { r = (r * 48271) % 2147483647; return r % n; };
    for (let t = 0; t < 2600 && w.phase !== 'over'; t++) {
      if (t % 7 === 0) q = w.f.map(() => { const a = roll(16) * .3927; return { ...ON, x: DMath.sin(a), z: DMath.cos(a), run: roll(3) > 0, atk: roll(5) === 0, skill: roll(9) === 0, jump: roll(3) === 0, ult: roll(20) === 0, guard: roll(12) === 0, skillHeld: roll(4) === 0 }; });
      if (t === 700) copy = structuredClone(w); if (t >= 700 && t < 1100) past.push(q); step(w, q); if (t === 1099) { for (const p of past) step(copy, p); assert.equal(hashWorld(copy), hashWorld(w), 'ย้อน ' + s); }
      w.f.forEach((f, i) => { if (f.out) return; for (const k of ['x', 'y', 'z', 'h', 'vx', 'vy', 'vz']) assert.ok(Number.isFinite(f[k]), `${k} ${s} ${t}`); if (!['fall', 'ledge', 'climb'].includes(f.st) && f.move !== 'cb') { assert.ok(f.y >= -.25, `y ${f.y} ${f.st} ${f.move} t${f.t} x${f.x} h${f.h} R${w.R} s${s} tick${t}`); assert.ok(f.z > MID - HALF[1] && f.z < MID + HALF[1], 'z ' + f.z); }
        hang[i] = f.y > .01 && !f.stop ? hang[i] + 1 : 0; assert.ok(hang[i] < 420, `ลอยค้าง ${s} ${t} ${f.st} ${f.move}`); if (!['fall', 'ledge', 'climb', 'atk'].includes(f.st)) assert.equal(f.h, high(f.x, f.z, w.time), `h ${f.st} ${t}`); });
    }
  }
});
