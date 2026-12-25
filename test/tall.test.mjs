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
      w.f.forEach((f, i) => { if (f.out) return; for (const k of ['x', 'y', 'z', 'h', 'vx', 'vy', 'vz']) assert.ok(Number.isFinite(f[k]), `${k} ${s} ${t}`); if (!['fall', 'ledge', 'climb'].includes(f.st) && f.move !== 'cb') { assert.ok(f.y >= (f.st === 'atk' && !f.t ? -.4 : -.25) /* เตะซ้ำพอดีจังหวะลงพื้นจากที่สูง: ลงพื้นใน tick ถัดไป */, `y ${f.y} ${f.st} ${f.move} t${f.t} x${f.x} h${f.h} R${w.R} s${s} tick${t}`); assert.ok(f.z > MID - HALF[1] && f.z < MID + HALF[1], 'z ' + f.z); }
        hang[i] = f.y > .01 && !f.stop ? hang[i] + 1 : 0; assert.ok(hang[i] < 420, `ลอยค้าง ${s} ${t} ${f.st} ${f.move}`); if (!['fall', 'ledge', 'climb', 'atk'].includes(f.st)) assert.equal(f.h, high(f.x, f.z, w.time), `h ${f.st} ${t}`); });
    }
  }
});
const { PIECES, FLOOD } = await import('../js/maps/tall.js'), { steerHit, ahead, AIM, base } = await import('../js/height.js'), { MAPS, fitsMem } = await import('../js/maps.js');
const fly = (w, i, x, z, vx, vz, more) => at(w, i, x, z, { st: 'air', y: .6, vx, vz, vy: 3, by: 1 - i, combo: 1, ...more });
test('ของพังได้: ชนแรกร้าว ชนสองพัง เจ็บเพิ่ม เด้งขึ้น และคนซัดพุ่งตามได้', () => {
  const w = make(), o = fly(w, 1, -6.4, -2.1, 0, -7), i = PIECES.findIndex(p => p.kind === 'stall'); at(w, 0, -6.4, .5); const a = run(w, 12, ON); assert.ok(a.includes('smash')); assert.equal(w.mem.s[i], 1); assert.ok(o.hp < 100 && o.st === 'air'); assert.ok(w.f[0].lt > 0);
  const hp = o.hp; w.time += 60; fly(w, 1, -6.4, -2.1, 0, -7); run(w, 12, ON); assert.equal(w.mem.s[i], 2); assert.ok(hp - o.hp > 0); const h2 = o.hp; w.time += 60; fly(w, 1, -6.4, -2.1, 0, -7); assert.ok(!run(w, 12, ON).includes('smash')); assert.equal(o.hp, h2);
  const v = make(); fly(v, 1, -6.4, -2.1, 0, -1.5); at(v, 0, -6.4, .5); assert.ok(!run(v, 20, ON).includes('smash'), 'ชนเบาไม่นับ');
});
test('ดันก้านตอนซัดเบนทางได้ไม่เกิน 35 องศา ไม่ดันก้าน = ทางเดิม', () => {
  const w = make(), f = at(w, 0, 0, 1), o = at(w, 1, 1, 1); for (let k = 0; k < 64; k++) { const a = k * .0982; f.sx = DMath.sin(a); f.sz = DMath.cos(a); const [x, z] = steerHit(w, f, o, 1, 0); assert.ok(x >= DMath.cos(AIM) - 1e-6, `${k} ${x} ${z}`); }
  f.sx = f.sz = 0; assert.deepEqual(steerHit(w, f, o, 1, 0).slice(0, 2), [1, 0]); assert.ok(ahead(w, -6.4, 0, 0, 0, -1)[0] >= 0); assert.equal(ahead(w, -6.4, 0, 0, 0, 1)[0], -1);
});
test('ประตูม้วนพังแล้วเดินเข้า = โผล่ชั้นบนสุด   ถังน้ำแตก = คนบนหลังคานั้นไหลลงมา', () => {
  const w = make(), f = at(w, 0, 0, -3); at(w, 1, 12, 3); run(w, 40, go(0, -1)); assert.equal(f.h, 0); w.mem = { ...w.mem, s: PIECES.map(p => p.kind === 'door' ? 2 : 0) }; run(w, 40, go(0, -1)); assert.equal(f.h, 3.6);
  const u = make(), o = at(u, 1, 11, -6); at(u, 0, 0, 2); u.mem = { ...u.mem, t: FLOOD }; run(u, 110, ON); assert.ok(o.h < 1.5, 'หลุดจากหลังคานั้นแล้ว (อาจค้างบนขั้นบันได)'); assert.equal(u.mem.t, 0); assert.ok(!o.out);
});
test('ความจำของฉากจากเน็ตต้องหน้าตาถูก', () => { const ok = MAPS.tall.start(); assert.ok(fitsMem('tall', ok)); for (const bad of [null, {}, { s: [0], t: 0 }, { ...ok, t: -1 }, { ...ok, t: 1e9 }, { ...ok, s: ok.s.map(() => 7) }]) assert.ok(!fitsMem('tall', bad)); });
test('ท่าพุ่งตามมีชื่อท่าในเหตุการณ์ (หน้าจอใช้เลือกภาพกับเสียง)', async () => { const { MOVES } = await import('../js/sim.js'); for (const k in MOVES) assert.equal(MOVES[k].id, k); });
test('กลางยกมีของมาส่งบนที่สูงอีกรอบ และตกลงมาวางให้เก็บได้', async () => {
  const { AGAIN } = await import('../js/maps/tall.js'), w = createWorld({ items: ['glove', 'umb', 'amp'], map: 'tall', salt: 9, seed: 9, drops: true }); while (w.phase !== 'fight') step(w, []); w.f.forEach((f, i) => at(w, i, -4 + i * 4, 3)); w.drop.on = []; w.time = AGAIN - 1; const ev = run(w, 3); assert.ok(ev.includes('dropsoon')); run(w, 190); const l = w.drop.on.filter(o => o.st === 'lie'); assert.ok(l.length > 0); for (const o of l) assert.ok(base(w, o.x, o.z) > 1.5);
});
test('ปีกร่วงแล้ว ชิ้นที่อยู่บนปีกไม่เหลือให้ชน แต่ชิ้นตรงกลางยังอยู่', () => {
  const w = make(); w.time = DROP + 5; w.mem = MAPS.tall.start(); assert.equal(ahead(w, -6.4, -1, 0, 0, -1)[0], -1); assert.ok(ahead(w, 0, -2, 0, 0, -1)[0] >= 0);
});
test('ไม่มีใครวิ่งหนีได้ตลอดไป: เลย 75 วิ พื้นกับตึกกลางบีบเข้าหากัน', async () => {
  const { END, half, THIN } = await import('../js/maps/tall.js'); assert.equal(half(END), 5); assert.ok(Math.abs(half(END + 1200) - THIN) < 1e-9); const w = make(); w.time = END + 1200; assert.equal(base(w, 0, -6), 3.6); assert.equal(base(w, 2, -6), 0); assert.equal(base(w, 0, 2), 0);
  at(w, 0, 3, 2); at(w, 1, 0, 2); assert.ok(run(w, 90, []).includes('out')); // ยืนนอกแผ่นที่เหลือ = ตก
});
test('พุ่งตาม: มีเวลาพัก ตบลงตรงๆ ไม่ส่งใครตกฉาก และนวมก็เปิดทางพุ่งตามได้', async () => {
  const { REST, lift, launched } = await import('../js/height.js'), { MOVES } = await import('../js/sim.js'), w = make(), f = w.f[0], o = w.f[1]; assert.ok(lift(w, o, MOVES.g3) > 0); assert.equal(lift(createWorld({ items: ['glove', 'umb'] }), o, MOVES.g3), 0);
  at(w, 0, 0, 2); at(w, 1, 1.5, 2, { st: 'air', y: 1, vy: 4, vx: 6 }); launched(w, f, o, MOVES.u3); const ev = run(w, 40, { ...NONE, jump: true }); assert.ok(ev.includes('leap')); assert.ok(Math.abs(o.x) < 6, `ปลิวไป ${o.x}`); f.lt = 0; launched(w, f, o, MOVES.u3); assert.equal(f.lt, 0, 'ยังพักอยู่'); w.time += REST; launched(w, f, o, MOVES.u3); assert.ok(f.lt > 0);
});
