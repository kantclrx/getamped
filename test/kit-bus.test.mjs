// กติกาของป้ายรถเมล์ผี: รถมาในสามวินาทีเป๊ะ รับทุกคนในกรอบไม่ว่าใคร ชนคนขวางเลน หันได้เมื่อโดนฟาด ไม่ทิ้งใครนอกฉาก
import test from 'node:test'; import assert from 'node:assert/strict'; import { bite } from '../js/pace.js';
import BUS, { WAIT, HEAD, FRAME, RIDE, STAY, SOON, CUT, NOTE, front } from '../js/kits/bus.js'; import { createWorld, step, MOVES, NONE } from '../js/sim.js'; import { think, newBrain } from '../js/bot.js'; import { flipWorld } from '../js/net.js';
const world = (gap = 2, items = ['bus', 'glove']) => { const w = createWorld({ items, mana: false, seed: 5 }); w.phase = 'fight'; w.f.forEach((f, i) => Object.assign(f, { x: (i ? 1 : -1) * gap / 2, z: i > 1 ? (i - 1) * 4 : 0, y: 0, st: 'idle', t: 0, inv: 0, face: i ? -Math.PI / 2 : Math.PI / 2 })); return w; };
const run = (w, n, ...P) => { const out = []; for (let i = 0; i < n; i++) for (const e of step(w, w.f.map((f, j) => ({ ...NONE, ...P[j]?.(i, w) })))) out.push({ ...e, at: i }); return out; };
const of = (ev, type) => ev.filter(e => e.type === type), hits = (ev, move) => ev.filter(e => e.type === 'hit' && e.move === move), tap = (key, at = 0) => i => ({ [key]: i === at });
// วางป้ายไว้เลย: รถวิ่งไปทาง +x อีก c tick ถึง
const stop = (w, c = 30, o = {}) => { Object.assign(w.f[0].k, { s: 1, x: 0, z: 0, a: Math.PI / 2, c, g: 0, e: 0, big: 0, hits: [], o: [], t: [], b: [] }, o); w.f[0].k.r.hits = []; return w; };
const put = (w, i, x, z, o = {}) => Object.assign(w.f[i], { x, z, st: 'idle', t: 0, ...o });
const far = w => { put(w, 0, 0, 6); return w; };

test('ปักแล้วรถมาในสามวินาทีเป๊ะ แม้เจ้าของโดนตีหรือค้างจังหวะโดนอยู่', () => {
  const a = run(world(9), WAIT + 40, tap('skill')), p = of(a, 'bus.plant')[0].at; assert.equal(of(a, 'bus.arrive')[0].at - p, 180 - 1 + 1 - 1); assert.equal(WAIT, 180); assert.deepEqual(of(a, 'bus.count').map(e => e.n), [2, 1]);
  const w = world(1.6), b = run(w, WAIT + 40, tap('skill'), i => ({ atk: i > 25 && i % 8 === 0 })); assert.equal(of(b, 'bus.arrive')[0].at - of(b, 'bus.plant')[0].at, 179);
});
test('ไฟหน้าติดเตือนก่อนถึงอย่างน้อย 0.6 วิ และรถไม่โผล่ในสนามก่อนไฟติด', () => { const ev = run(world(9), WAIT + 40, tap('skill')); assert.ok(of(ev, 'bus.arrive')[0].at - of(ev, 'bus.lamp')[0].at >= 36); });
test('คนยืนในกรอบโดนรับ นั่งไป แล้วเทลงก่อนถึงขอบ', () => {
  const w = far(stop(world())); put(w, 1, .3, .2); const ev = run(w, 90); assert.equal(of(ev, 'bus.board').length, 1); assert.equal(of(ev, 'bus.dump').length, 1); const d = of(ev, 'bus.dump')[0]; assert.ok(Math.hypot(d.px, d.pz) <= w.R - .8 && d.px > 5); assert.equal(hits(ev, 'bus_end').length, 1); assert.ok(d.at - of(ev, 'bus.board')[0].at <= RIDE); assert.notEqual(w.f[1].st, 'fall');
});
test('รถไม่สนว่าใครปัก: เจ้าของในกรอบก็โดนรับ ลงไม่ทันโดนเท เจ็บนิดเดียว', () => {
  const w = stop(world()); put(w, 0, 0, 0); put(w, 1, 0, 6); const ev = run(w, 90); assert.equal(of(ev, 'bus.board')[0].own, 1); assert.equal(of(ev, 'bus.dump')[0].own, 1); assert.equal(w.f[0].hp, 100 - 3 * bite(w));
});
test('อยู่บนรถกดกระโดด = กดกริ่ง ลงกลางทาง เจ็บน้อยกว่า   เจ้าของลงแล้วขยับได้เลย', () => {
  const go = (i, press) => { const w = stop(world()); put(w, i, 0, 0); put(w, 1 - i, 0, 6); const P = [undefined, undefined]; P[i] = t => ({ jump: press && t === 42 }); const ev = run(w, 90, ...P); return [w, ev]; };
  const [w, a] = go(1, 1), [v] = go(1, 0); assert.equal(of(a, 'bus.bell').length, 1); assert.equal(of(a, 'bus.dump').length, 0); assert.ok(w.f[1].hp > v.f[1].hp + 5); assert.ok(of(a, 'bus.bell')[0].px < 6);
  const [x, b] = go(0, 1); assert.equal(of(b, 'bus.bell').length, 1); assert.equal(x.f[0].hp, 100); assert.equal(run(x, 3, tap('atk')).find(e => e.type === 'swing').id, 0);
});
test('กดกระโดดค้างไว้ก่อนขึ้นรถไม่นับ และกดเร็วเกินไม่เปิดประตู', () => { const w = far(stop(world())); put(w, 1, 0, 0, { st: 'hurt', stun: 50 }); const ev = run(w, 90, undefined, i => ({ jump: i === 26 })); assert.equal(of(ev, 'bus.ring').length, 0); });
test('ขวางเลนนอกกรอบโดนชนออกข้าง ยกการ์ดหันหารถรับได้ เจ้าของก็โดน', () => {
  const go = o => { const w = far(stop(world())); put(w, 1, -4, .4, { face: -Math.PI / 2, ...o }); return run(w, 60, undefined, () => ({ guard: !!o })); }; assert.equal(hits(go(), 'bus_b').length, 1); assert.ok(hits(go(), 'bus_b')[0].dz > 0);
  const w = far(stop(world())); put(w, 1, -4, .4); let ev = run(w, 60, undefined, () => ({ guard: true, x: -1 })); assert.equal(hits(ev, 'bus_b').length + of(ev, 'block').length, 1);
  const q = stop(world()); put(q, 0, -4, 0); put(q, 1, 0, 6); ev = run(q, 60); assert.equal(of(ev, 'bus.self').length, 1); assert.equal(q.f[0].hp, 100 - 3 * bite(q));
});
test('ออกจากเลนทันไม่โดนอะไร', () => { const w = far(stop(world(), 58)); put(w, 1, .2, 0); const ev = run(w, 120, undefined, i => ({ z: i > 20 && i < 50 ? -1 : 0, run: true })); assert.equal(ev.filter(e => e.type === 'hit' || e.type === 'bus.board').length, 0); });
test('ฟาดป้ายแล้วรถเปลี่ยนเลน   ไฟหน้าติดแล้วหันไม่ได้', () => {
  const go = c => { const w = far(stop(world(), c)); put(w, 1, 0, -1.2, { face: 0 }); const ev = run(w, 20, undefined, tap('atk')); return [w, ev]; }; const [w, a] = go(120); assert.equal(of(a, 'bus.turn').length, 1); assert.ok(Math.abs(w.f[0].k.a) < .2); assert.equal(of(go(HEAD + 2)[1], 'bus.turn').length, 0);
});
test('คนติดตั๋ว: รถรับกลางเลน และกรอบกว้างขึ้น   ตั๋วหมดอายุเอง', () => {
  const w = far(stop(world())); Object.assign(w.f[0].k.p, { by: 1, t: 200 }); put(w, 1, -4, .3); const a = run(w, 90); assert.equal(of(a, 'bus.board').length, 1); assert.equal(hits(a, 'bus_b').length, 0);
  const near = t => { const w = far(stop(world(), 4)); Object.assign(w.f[0].k.p, { by: t ? 1 : -1, t: t ? 200 : 0 }); put(w, 1, .3, FRAME * 1.5); return of(run(w, 30), 'bus.board').length; }; assert.equal(near(1), 1); assert.equal(near(0), 0);
  const x = world(9); Object.assign(x.f[0].k.p, { by: 1, t: 3 }); run(x, 5); assert.equal(x.f[0].k.p.by, -1);
});
test('กัน+ตี สวนแล้วติดตั๋วให้', () => { const w = world(1.5), ev = run(w, 40, i => ({ guard: i === 3, atk: i === 3 }), tap('atk')); assert.equal(of(ev, 'parry').length, 1); assert.equal(of(ev, 'bus.ticket').length, 1); assert.ok(w.f[0].k.p.by === 1 && w.f[0].k.p.t > NOTE - 40); });
test('ชิดในหน่อย: ดันแล้วไถลไปหยุดในกรอบพอดี ทะลุการ์ด และรับขึ้นรถได้จริง', () => {
  for (const d of [1, 1.6, 2.2]) for (const guard of [false, true]) { const w = stop(world(), 45); put(w, 1, -d, 0); put(w, 0, -d - 1.3, .1); const ev = run(w, 80, i => i === 0 ? { skill: true } : i > 30 ? { z: 1, run: true } : {}, () => ({ guard })); assert.equal(hits(ev, 'bus_p').length, 1, d + ' ' + guard); if (!guard) assert.ok(of(ev, 'bus.board').some(e => e.to === 1), 'ไม่ถึงกรอบ ' + d); }
});
test('ป้ายบังตัว: ลูกที่ยิงมาโดนป้าย เวลาลดหนึ่งวินาที แต่เหลือให้หนีเสมอ', () => {
  const go = c => { const w = stop(world(5, ['bus', 'amp']), c); put(w, 0, -3, 5, { face: Math.PI / 2 }); put(w, 1, 2, 5, { face: -Math.PI / 2 }); let up = -1; const ev = run(w, 70, (i, q) => { const s = q.shots[0]; if (s && up < 0 && s.x - q.f[0].x < 1.7) up = i; return { guard: up === i, skill: up === i }; }, tap('skill')); return [w, ev]; };
  const [, a] = go(170); assert.equal(of(a, 'absorb').length, 1); assert.equal(of(a, 'bus.early').length, 1); const w = go(100)[0]; assert.ok(w.f[0].k.s && SOON + CUT > 100);
});
test('ย้ายป้าย: ลากไปด้วย เลขเดินต่อ   ไม่มีป้ายก็ไม่ปักให้', () => {
  const w = stop(world(12), 150); put(w, 0, -1, 0); const ev = run(w, 50, i => ({ x: 1, run: true, skill: i === 14 })); assert.equal(of(ev, 'bus.plant').length, 0); assert.equal(w.f[0].k.c, 100); assert.ok(w.f[0].k.x > .6);
  assert.equal(of(run(world(12), 50, i => ({ x: 1, run: true, skill: i === 14 })), 'bus.plant').length, 0);
});
test('กดค้างแล้วเอียงก้าน เลือกทิศรถได้', () => { const w = world(6); run(w, 60, i => ({ skill: i === 0, skillHeld: i < 36, x: 0, z: i > 10 ? 1 : 0 })); assert.equal(w.f[0].k.s, 1); assert.ok(Math.abs(w.f[0].k.a) < .2, 'ทิศ ' + w.f[0].k.a); });
test('โหนราว: คว้ารถที่ผ่านใต้เรา ไปกับรถ ปล่อยแล้วถีบ   ไม่กดก็ลงในสนาม', () => {
  const go = rel => { const w = stop(world(), 30); put(w, 0, -3, .3); put(w, 1, 4.5, 0); const ev = run(w, 90, i => ({ jump: i === 6, skill: i === 14, atk: i === rel })); return [w, ev]; };
  const [w, a] = go(-1); assert.equal(of(a, 'bus.strap').length, 1); assert.equal(of(a, 'bus.self').length, 0); assert.ok(w.f[0].x > 4 && w.f[0].st !== 'fall' && !w.f[0].out); assert.equal(w.f[0].hp, 100);
  const h = go(34)[1]; assert.equal(of(h, 'bus.self').length, 0); assert.equal(of(h, 'bus.board').filter(e => e.own).length, 0); assert.equal(of(h, 'swing').filter(e => e.move === 'bus_o2').length, 1);
});
test('โหนรถของเพื่อนก็ได้', () => { const w = stop(world(2, ['bus', 'bus']), 30); put(w, 0, 0, 6); put(w, 1, -3, .3); assert.equal(of(run(w, 60, undefined, i => ({ jump: i === 6, skill: i === 14 })), 'bus.strap')[0].id, 1); });
test('ไม่มีรถ: คันเล็กพาไปหนึ่งช่วงตัว ชนคนข้างหน้า แล้วลงเสียท่า ไม่ตกขอบ', () => {
  const w = world(2.6), ev = run(w, 90, i => ({ jump: i === 0, skill: i === 8 })); assert.equal(of(ev, 'bus.mini').length, 1); assert.equal(hits(ev, 'bus_m').length, 1);
  const e = world(9); put(e, 0, 7.4, 0, { face: Math.PI / 2 }); run(e, 90, i => ({ jump: i === 0, skill: i === 8, x: i > 20 ? 1 : 0 })); assert.notEqual(e.f[0].st, 'fall'); assert.ok(!e.f[0].out && Math.hypot(e.f[0].x, e.f[0].z) < e.R);
});
test('เที่ยวสุดท้าย: ยืนเฉยโดนรับทั้งเลน เทเป็นกองในสนาม   วิ่งออกข้างทันไม่โดน', () => {
  const go = B => { const w = world(4); w.f[0].ult = 100; return [w, run(w, 160, tap('ult'), B)]; }, [w, a] = go(); assert.equal(hits(a, 'bus_u2').length, 1); assert.ok(!w.f[1].out); const L = of(a, 'bus.last')[0], h = hits(a, 'bus_in')[0]; assert.ok(h.at - L.at >= 28, 'เตือน ' + (h.at - L.at));
  assert.equal(hits(go(i => ({ x: i > 48 ? 1 : 0, run: true }))[1], 'bus_u2').length, 0);
});
test('เที่ยวสุดท้ายกดตอนชิดตัว เขาโดน เราไม่โดน และขยับได้ก่อนรถมา', () => { for (const g of [.9, 1.5, 2.2]) { const w = world(g); w.f[0].ult = 100; const ev = run(w, 160, tap('ult')); assert.equal(hits(ev, 'bus_u2').length, 1, g); assert.equal(of(ev, 'bus.board').filter(e => e.own).length, 0, g); } assert.ok(MOVES.bus_u.len < 30 + 50 - 10); });
test('รถไม่ทิ้งใครนอกฉาก ไม่ว่าปักตรงไหน หันทางไหน สนามเล็กแค่ไหน', () => {
  for (const R of [8.6, 5, 2.4]) for (const law of [null, ['sumo'], ['ice'], ['moon']]) for (let a = 0; a < 12; a++) for (const big of [0, 1]) for (const press of [0, 1]) {
    const w = createWorld({ items: ['bus', 'glove'], seed: 3, law }); w.phase = 'fight'; w.R = R; const r = Math.max(0, R - .7) * ((a % 4) / 3), g = a * 2.1; stop(w, 6, { x: Math.sin(g) * r, z: Math.cos(g) * r, a: a * .5236, big }); for (const f of w.f) Object.assign(f, { x: w.f[0].k.x + (f.id ? .3 : -.3) * (r > .5 ? -Math.sin(g) : 1), z: w.f[0].k.z, st: 'idle', inv: 0 });
    let ride = 0; for (let t = 0; t < 130; t++) { step(w, w.f.map(() => ({ ...NONE, jump: press && t % 9 === 0 }))); w.R = R; const k = w.f[0].k; for (const id of k.hits) { ride++; assert.ok(Math.hypot(w.f[id].x, w.f[id].z) <= R, 'อยู่บนรถนอกสนาม'); } if (t < 100 && !press) for (const f of w.f) assert.notEqual(f.st, 'fall', `ตก R${R} a${a} big${big} ${law}`); } void ride;
  }
});
test('ทุกเที่ยวนั่งอย่างน้อย 0.6 วิ ปักตรงไหนก็กดกริ่งทัน แล้วรถจึงออก', () => {
  assert.ok(STAY < RIDE); for (const R of [8.6, 5]) for (let a = 0; a < 24; a++) for (const press of [0, 1]) {
    const w = createWorld({ items: ['bus', 'glove'], seed: 3 }); w.phase = 'fight'; w.R = R; const r = (R - .7) * ((a % 4) / 3), g = a * 2.1; stop(w, 6, { x: Math.sin(g) * r, z: Math.cos(g) * r, a: a * .2618 }); const k = w.f[0].k; put(w, 0, -k.x * .8 - Math.cos(k.a) * 3, -k.z * .8 + Math.sin(k.a) * 3); put(w, 1, k.x, k.z);
    let on = 0, off = 0, bell = 0, gone = 0; for (let t = 1; t < 130; t++) { step(w, [NONE, { ...NONE, jump: !!press && on > 0 && t === on + 30 }]); w.R = R; for (const e of w.events) { if (e.type === 'bus.board' && e.to === 1) on = t; if (['bus.dump', 'bus.bell'].includes(e.type) && e.to === 1) { off = t; bell = e.type === 'bus.bell'; } if (e.type === 'bus.leave') gone = t; } }
    assert.ok(on && off, `ต้องขึ้นและลง R${R} a${a}`); if (press) assert.ok(bell, `กดแล้วต้องลงได้ R${R} a${a}`); else assert.ok(off - on >= 36 && off - on <= RIDE, `นั่ง ${off - on}`); assert.ok(gone >= off && k.s === 0, 'รถต้องออกไป ไม่ค้าง');
  }
});
test('ท่าหนักเตือนอย่างน้อย 17 และค้างไม่เกินหนึ่งวินาที', () => { assert.ok(RIDE <= 60); for (const [id, m] of Object.entries(MOVES)) if (id.startsWith('bus_')) { if (m.kind === 'skill' && !m.parry && !m.sub && m.dmg) assert.ok(m.from >= 17, id); assert.ok((m.stun || 0) <= 60, id); } });
test('จุดอ่อนที่บอกคนเล่นมีสามข้อ และชี้ไปที่ท่าจริง', () => { assert.equal(BUS.weak.length, 3); for (const q of BUS.weak) { assert.ok(q.text.length <= 70, q.text); for (const id of q.on || []) assert.ok(MOVES[id], id); } });

// ---------- สี่คน ----------
const four = ['bus', 'glove', 'umb', 'amp'];
test('สี่คน: รับหมดทุกคนในกรอบพร้อมกัน เทลงครบ เจ้าของด้วย', () => {
  const w = stop(world(2, four), 10); w.f.forEach((f, i) => put(w, i, (i % 2 ? .45 : -.45), (i > 1 ? .45 : -.45))); const ev = run(w, 90); assert.deepEqual(of(ev, 'bus.board').map(e => e.to).sort(), [0, 1, 2, 3]); assert.deepEqual(of(ev, 'bus.dump').map(e => e.to).sort(), [0, 1, 2, 3]); assert.ok(w.f.every(f => !f.out));
});
test('สี่คน: เจ้าของตกรอบระหว่างรถวิ่ง คนบนรถเป็นอิสระทันที', () => {
  const w = stop(world(2, four), 4); put(w, 1, 0, 0); put(w, 0, 0, 6); run(w, 12); assert.deepEqual(w.f[0].k.hits, [1]); Object.assign(w.f[0], { x: 0, z: 0, y: -8, st: 'fall', ledge: 1 }); put(w, 0, 0, w.R + 2, { y: -8, st: 'fall', ledge: 1 }); run(w, 14); assert.ok(w.f[0].out); assert.deepEqual(w.f[0].k.hits, []); assert.equal(w.f[1].st, 'idle');
});
test('สี่คน: คนบนรถโดนคนอื่นตีหลุด รถไม่ลากต่อ   ตั๋วของคนที่ออกไปแล้วถูกทิ้ง', () => {
  const w = stop(world(2, four), 4); put(w, 1, 0, 0); put(w, 0, 0, 6); run(w, 10); Object.assign(w.f[1], { st: 'air', vy: 5, y: .5, t: 0 }); run(w, 3); assert.deepEqual(w.f[0].k.hits, []);
  Object.assign(w.f[0].k.p, { by: 2, t: 100 }); w.f[2].out = true; run(w, 2); assert.equal(w.f[0].k.p.by, -1);
});
test('สี่คนเล่นจริงหลายตา: ไม่ค้าง ค่าไม่เพี้ยน เริ่มใหม่ได้ผลเดิม', () => {
  let ko = 0; for (const items of [['bus', 'bus', 'bus', 'bus'], ['bus', 'hook', 'flip', 'bus'], ['soul', 'bus', 'umb', 'seal']]) for (let s = 1; s <= 3; s++) {
    const go = () => { const w = createWorld({ items, seed: s * 31 }), b = items.map(newBrain); for (let t = 0; t < 9000 && w.phase !== 'over'; t++) { step(w, items.map((_, i) => think(w, i, b[i], 'hard'))); for (const f of w.f) { assert.ok([f.x, f.y, f.z, f.hp].every(Number.isFinite)); if (f.item === 'bus') { const k = f.k; assert.ok(k.hits.length <= 4 && [k.o, k.t, k.b].every(l => l.length === k.hits.length) && k.p.by !== f.id && Number.isFinite(front(k))); } } } return w; };
    const a = go(); assert.deepEqual(structuredClone(go().f), structuredClone(a.f)); if (a.phase === 'over') ko++;
  } assert.ok(ko >= 7, 'จบยกได้จริง ' + ko);
});
// ---------- เล่นกับเพื่อน ----------
const same = (a, b) => typeof a === 'number' && typeof b === 'number' ? Math.abs(a - b) < .05 : typeof a !== 'object' || !a || !b ? a === b : Object.keys(a).length === Object.keys(b).length && Object.keys(a).every(k => same(a[k], b[k]));
test('สลับที่นั่งแล้วผลเหมือนเดิม ทั้งถือข้างเดียวและสองข้าง', () => {
  let all = 0, off = 0, air = 0; const why = {};
  for (const items of [['bus', 'glove'], ['bus', 'bus'], ['hook', 'bus']]) for (let s = 1; s <= 3; s++) {
    const a = createWorld({ items, seed: s * 17 }), b = [newBrain(), newBrain()]; for (const f of a.f) f.ult = 100;
    for (let t = 0; t < 2400 && a.phase !== 'over'; t++) { const q = structuredClone([think(a, 0, b[0], 'hard'), think(a, 1, b[1], 'hard')]), m = flipWorld(a); step(a, structuredClone(q)); step(m, structuredClone([q[1], q[0]])); const y = flipWorld(m); all++; for (const i of [0, 1]) for (const k of ['k', 'st', 'hp', 'move']) if (!same(y.f[i][k], a.f[i][k])) { off++; why[items + k] = (why[items + k] || 0) + 1; break; } if (a.f.some(f => f.k?.hits?.length)) air++; }
  }
  assert.ok(air > 50, 'ต้องได้ลองตอนมีคนบนรถ ' + air); assert.ok(off < all * .003, `ต่าง ${off}/${all} ${JSON.stringify(why)}`);
});
test('ย้อนเวลาแล้วได้ผลเดิม', () => {
  let air = 0;
  for (const items of [['bus', 'bus'], ['glove', 'bus'], ['bus', 'kite']]) {
    const w = createWorld({ items, seed: 9 }), b = [newBrain(), newBrain()], log = []; for (let t = 0; t < 2600; t++) { const q = structuredClone([think(w, 0, b[0], 'hard'), think(w, 1, b[1], 'hard')]); log.push(q); step(w, q); }
    const a = createWorld({ items, seed: 9 }); let c = createWorld({ items, seed: 9 }); log.forEach((q, t) => { step(a, structuredClone(q)); if (t % 9 === 0) { const keep = JSON.parse(JSON.stringify(c)); for (let n = 0; n < 6; n++) step(c, structuredClone(log[Math.max(0, t - 1)])); c = keep; } step(c, structuredClone(q)); if (a.f.some(f => f.k?.hits?.length)) air++; assert.deepEqual(JSON.parse(JSON.stringify(c.f)), JSON.parse(JSON.stringify(a.f))); });
  } assert.ok(air > 30, 'ต้องได้ลองตอนมีคนบนรถด้วย ' + air);
});
test('บอตใช้ครบทุกท่า และมุกหลักเกิดเกือบทุกยก', () => {
  const used = new Set(), n = {}; let rounds = 0; for (let s = 1; s <= 40; s++) { const w = createWorld({ items: ['bus', ['glove', 'umb', 'amp', 'cam'][s % 4]], seed: s * 77 }), b = [newBrain(), newBrain()]; for (let t = 0; t < 6000 && w.phase !== 'over'; t++) for (const e of step(w, [think(w, 0, b[0], 'hard'), think(w, 1, b[1], 'hard')])) { if (e.type === 'swing' && e.id === 0) used.add(e.move); if (e.type.startsWith('bus.')) n[e.type] = (n[e.type] || 0) + 1; } rounds++; }
  for (const id of ['bus_1', 'bus_2', 'bus_3', 'bus_s', 'bus_h', 'bus_p', 'bus_d', 'bus_r', 'bus_j', 'bus_o', 'bus_o2', 'bus_g', 'bus_g2', 'bus_k', 'bus_k2', 'bus_u']) assert.ok(used.has(id), 'บอตไม่ใช้ ' + id);
  assert.ok(n['bus.arrive'] / rounds > 1.5, 'รถมา ' + n['bus.arrive'] / rounds); assert.ok(n['bus.board'] / rounds > .5, 'มีคนขึ้นรถ ' + n['bus.board'] / rounds);
});
test('ตรงเวลาเป๊ะทุกคันในเกมจริง แม้นาฬิกาหยุดเวลาหรือโซ่ลากคน', () => {
  let n = 0; for (const foe of ['clock', 'hook', 'amp']) for (let s = 1; s <= 4; s++) { const w = createWorld({ items: ['bus', foe], seed: s * 53 }), b = [newBrain(), newBrain()]; let at = -1, cut = 0; for (let t = 0; t < 5000 && w.phase !== 'over'; t++) for (const e of step(w, [think(w, 0, b[0], 'hard'), think(w, 1, b[1], 'hard')])) { if (e.type === 'bus.plant') { at = t; cut = 0; } else if (e.type === 'bus.early') cut = 1; else if (e.type === 'bus.last') at = -1; else if (e.type === 'bus.arrive' && !e.big && at >= 0 && !cut) { assert.equal(t - at, 179); n++; } } } assert.ok(n > 25, 'รถมา ' + n);
});
test('บอตชิ้นอื่นกดกริ่งเป็น: ง่ายนานๆ ที ปกติราวครึ่ง เก่งเกือบทุกครั้ง', () => {
  const rate = lv => { let on = 0, rung = 0; for (const foe of ['glove', 'amp', 'umb']) for (let s = 1; s <= 24; s++) { const w = createWorld({ items: ['bus', foe], seed: s * 37 }); for (let i = 0; i < 120 && w.phase !== 'fight'; i++) step(w, [NONE, NONE]); const b = newBrain(), f = w.f[0], o = w.f[1]; Object.assign(o, { x: 0, z: 0 }); Object.assign(f, { x: 0, z: 3.4 }); Object.assign(f.k, { s: 1, x: 0, z: 0, a: s % 2 ? Math.PI / 2 : 0, c: 2 }); let seen = 0, r = 0; for (let t = 0; t < 70; t++) for (const e of step(w, [NONE, f.k.hits.includes(1) ? think(w, 1, b, lv) : (think(w, 1, b, lv), NONE)])) { if (e.type === 'bus.board' && e.to === 1) seen = 1; if (e.type === 'bus.ring' && e.to === 1) r = 1; } on += seen; rung += r; } assert.ok(on > 50, 'ขึ้นรถ ' + on); return rung / on; };
  const e = rate('easy'), m = rate('mid'), h = rate('hard'); assert.ok(e > .03 && e < .35, 'ง่าย ' + e); assert.ok(m > .3 && m < .7, 'ปกติ ' + m); assert.ok(h > .65, 'เก่ง ' + h);
});
