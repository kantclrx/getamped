// กติกาของแม่เหล็กยักษ์: ขั้วต่างดูด ขั้วเหมือนผลัก ใช้ได้ทั้งสองคน แปะแล้วเด้ง เศษเหล็กเป็นของทุกคน
import test from 'node:test'; import assert from 'node:assert/strict';
import { stopped } from '../js/kits/clock.js'; import MAG_KIT, { ARM, STICK, NEAR, poleOf, stuckTo } from '../js/kits/mag.js'; import { createWorld, step, nextRound, matchOver, MOVES, NONE } from '../js/sim.js'; import { think, newBrain } from '../js/bot.js';
const world = (gap = 3, items = ['mag', 'glove'], k = {}) => { const w = createWorld({ items, mana: false, seed: 5 }); w.phase = 'fight'; w.f.forEach((f, i) => { Object.assign(f, { x: (i ? 1 : -1) * gap / 2, z: 0, y: 0, st: 'idle', t: 0, inv: 0, face: i ? -Math.PI / 2 : Math.PI / 2 }); if (f.item === 'mag') Object.assign(f.k, { dr: 9999, a: [], ...k }); }); return w; };
const mark = (w, by, p, of = 0) => { w.f[of].k.m = w.f[of].k.m.filter(q => q.by !== by); w.f[of].k.m.push({ by, p, t: 400 }); return w; };
const run = (w, n, A = () => ({}), B = () => ({})) => { const out = []; for (let i = 0; i < n; i++) for (const e of step(w, [{ ...NONE, ...A(i, w) }, { ...NONE, ...B(i, w) }])) out.push({ ...e, at: i }); return out; };
const of = (ev, type) => ev.filter(e => e.type === 'mag.' + type), hits = (ev, move) => ev.filter(e => e.type === 'hit' && e.move === move), tap = (key, at = 0) => i => ({ [key]: i === at }), hold = i => ({ skill: i === 0, skillHeld: i < 40 });
const junk = (x, p, o = {}) => ({ x, z: 0, y: 0, vx: 0, vz: 0, p, n: 1, st: 0, t: 0, by: -1, ...o }), charged = (gap, o, more = {}) => mark(world(gap, undefined, more), 1, o), gap = w => w.f[1].x - w.f[0].x;

test('แตะ = พลิกขั้วก่อน ค้าง = ขั้วเดิม จึงดูดหรือผลักได้ตามใจ', () => {
  const a = charged(3.5, 1), e1 = run(a, 26, tap('skill')); assert.equal(a.f[0].k.p, -1); assert.equal(hits(e1, 'mag_pa').length, 1, 'ขั้วเหมือน แตะแล้วต้องดูด'); assert.ok(gap(a) < 2.6);
  const b = charged(2.5, -1), e2 = run(b, 40, tap('skill')); assert.equal(hits(e2, 'mag_pr').length, 1, 'ขั้วต่าง แตะแล้วต้องผลัก'); assert.ok(gap(b) > 2.7, String(gap(b)));
  const c = charged(3.5, -1), e3 = run(c, 45, hold); assert.equal(c.f[0].k.p, 1); assert.equal(hits(e3, 'mag_pa').length, 1, 'ขั้วต่าง ค้างแล้วต้องดูด'); const d = charged(2.5, 1), e4 = run(d, 50, hold); assert.equal(hits(e4, 'mag_pr').length, 1, 'ขั้วเหมือน ค้างแล้วต้องผลัก');
});
test('แรงดึงไม่กระตุก ขยับไม่เกิน 0.4 เมตรต่อ tick', () => { const w = charged(5.5, 1); let px = w.f[1].x, m = 0; run(w, 60, tap('skill'), (i, w) => { m = Math.max(m, Math.abs(w.f[1].x - px)); px = w.f[1].x; return {}; }); assert.ok(m < .4, String(m)); });
test('เราตีเขาได้ขั้วเรา เขาตีเราขั้วเราพลิก หนึ่งครั้งต่อชุด', () => {
  const a = world(1.5); run(a, 12, tap('atk')); assert.equal(poleOf(a.f[0], a.f[1]), 1); const b = world(1.4), ev = run(b, 50, undefined, i => ({ atk: i % 6 === 0 && i < 40 })); assert.ok(ev.filter(e => e.type === 'hit' && e.to === 0).length >= 2); assert.equal(of(ev, 'jolt').length, 1); assert.equal(b.f[0].k.p, -1);
});
test('ขั้วต่างเข้าใกล้ แปะแล้วเด้งทั้งคู่ ใครกันไว้คนนั้นอยู่กับที่', () => {
  const a = charged(1.9, -1), e = run(a, 90); assert.equal(of(e, 'clang').length, 1); assert.equal(of(e, 'boing')[0].at - of(e, 'clang')[0].at, STICK); assert.ok(a.f[0].x < -2.2 && a.f[1].x > 2.2, 'ต้องปลิวทั้งคู่'); assert.equal(poleOf(a.f[0], a.f[1]), a.f[0].k.p, 'หลังเด้งขั้วต้องเหมือนกัน');
  for (const who of [0, 1]) { const w = charged(1.9, -1), g = i => ({ guard: i > 20 }), ev = who ? run(w, 90, undefined, g) : run(w, 90, g), x = w.f.map(f => Math.abs(f.x)); assert.equal(of(ev, 'boing')[0].hold, who + 1); assert.ok(x[who] < 1.4 && x[1 - who] > 2.6, String(x)); }
});
test('ตอนแปะยังขยับและตีได้ทั้งคู่ และตีจนขั้วเปลี่ยนก็เด้งก่อนเวลา', () => { for (const who of [0, 1]) { const w = charged(1.2, -1), A = i => ({ atk: i === 8 }), ev = who ? run(w, 60, undefined, A) : run(w, 60, A), c = of(ev, 'clang')[0], b = of(ev, 'boing')[0]; assert.ok(c && b && b.at - c.at < STICK, 'ต้องเด้งก่อนเวลา'); assert.ok(ev.some(e => e.type === 'hit' && e.to === 1 - who)); } });
test('แรงประจำตัวไม่ดันคนยืนเฉยตกขอบ', () => { const w = charged(1.5, 1); w.f[1].x = w.R - .6; w.f[0].x = w.R - 2; const ev = run(w, 240); assert.ok(!ev.some(e => ['slip', 'out'].includes(e.type))); });
test('เศษขั้วต่างพุ่งหาเจ้าของ คนที่ยืนขวางโดนข้างหลัง', () => { const w = charged(3, 1); w.f[0].k.s = [junk(3.2, 1)]; const ev = run(w, 60, tap('skill')); assert.ok(hits(ev, 'mag_c').some(e => e.to === 1)); });
test('เตะเศษ: พลิกขั้วแล้วพุ่งใส่เจ้าของ แต่ถ้าออกมาขั้วเดียวกับเจ้าของจะเด้งกลับ', () => {
  const a = world(3); a.f[0].k.s = [junk(.6, 1)]; const e1 = run(a, 40, undefined, tap('atk')); assert.equal(of(e1, 'kick').length, 1); assert.equal(of(e1, 'own').length, 1); assert.ok(a.f[0].hp < 100);
  const b = world(4.4); b.f[0].k.s = [junk(1.3, -1)]; const e2 = run(b, 40, undefined, tap('atk')); assert.equal(of(e2, 'kick').length, 1); assert.equal(of(e2, 'own').length, 0); assert.ok(of(e2, 'deny').length > 0);
});
test('เขาเดินเหยียบเศษแล้วได้ขั้วของเศษ จึงเลือกขั้วตัวเองได้', () => { const w = world(4); w.f[0].k.s = [junk(1, -1)]; const ev = run(w, 40, undefined, () => ({ x: -1 })); assert.equal(of(ev, 'pickup')[0]?.p, -1); });
test('เก็บครบสามได้คอห่าน ชิ้นที่สี่สำลัก เศษหลุดหมดและเซ', () => {
  const w = world(9); w.f[0].k.a = [1, 1]; w.f[0].k.s = [junk(-3.4, -1)]; let ev = run(w, 40, () => ({ x: 1 })); assert.equal(of(ev, 'goose').length, 1); ev = run(w, 14, i => ({ atk: i === 2 })); assert.ok(ev.some(e => e.type === 'swing' && e.move === 'mag_b1'));
  const c = world(9); c.f[0].k.a = [1, 1, 1]; c.f[0].k.s = [junk(-3.6, -1)]; ev = run(c, 30, () => ({ x: 1 })); assert.equal(of(ev, 'choke').length, 1); assert.ok(c.f[0].k.a.length < ARM);
});
test('คอห่านรับหมัดหนักแทน เหลือโดนไม่เกินเจ็ด หมัดเบาหมัดกลางไม่สะเทือนคอ และไม่ช่วยถ้าน็อก', () => {
  const heavy = { ...MOVES.g3, dmg: 14 }, S = n => { const w = world(2); w.f[0].k.a = n ? [1] : []; return w; }, hurt = (w, m, ko) => { const f = w.f[0]; f.hp = ko ? 0 : 100 - m.dmg; const ev = []; MAG_KIT.hurt({ Math, HP: 100, bite: () => 1, emit: (w, type, e) => ev.push({ type, ...e }), nearest: () => w.f[1] }, w, f, w.f[1], m); return [f.hp, f.k.a.length, ev.some(e => e.type === 'mag.armor')]; };
  assert.deepEqual(hurt(S(1), heavy), [93, 0, true]); assert.deepEqual(hurt(S(1), { ...heavy, dmg: 10 }), [93, 0, true]); assert.deepEqual(hurt(S(1), { ...heavy, dmg: 9 }), [91, 1, false]); assert.deepEqual(hurt(S(0), heavy), [86, 0, false]); assert.deepEqual(hurt(S(1), { ...heavy, dmg: 4 }), [96, 1, false]); assert.deepEqual(hurt(S(1), heavy, 1), [0, 0, false]);
});
test('ห่านงับของที่ยิงมาได้หนึ่งลูก แล้วต้องเคี้ยวก่อน', () => { const w = world(5, ['mag', 'cam']); w.f[0].k.a = [1, 1]; const shot = () => w.shots.push({ move: 'cs', by: 1, x: 0, z: 0, dx: -1, dz: 0, t: 0, hits: [], k: 1 }); if (!MOVES.cs?.shot) return; shot(); let ev = run(w, 20); assert.equal(of(ev, 'eat').length, 1); shot(); ev = run(w, 20); assert.equal(of(ev, 'eat').length, 0); });
const high = (w, y = 1.4) => { Object.assign(w.f[0], { st: 'jump', y, vy: 0, t: 5, landed: false }); return w; };
test('เหยียบหน้าคู่กัด: เราเด้งขึ้นและสลับขั้ว คนข้างใต้โดนโขกแล้วติดขั้วของหน้านั้น', () => { const w = high(world(.6)); const ev = run(w, 30, tap('skill')); assert.equal(of(ev, 'pad').length, 1); assert.equal(hits(ev, 'mag_vh').length, 1); assert.equal(w.f[0].k.p, -1); assert.equal(poleOf(w.f[0], w.f[1]), -1); assert.ok(of(ev, 'spring').some(e => e.to === 0)); });
test('หน้าที่ลอยอยู่ ใครลงมาเหยียบก็เด้งและได้ขั้วไป เดินชนหน้าจะร่วงเป็นเศษ', () => {
  const w = world(6); w.f[0].k.v = { x: 3, y: 1, z: 0, t: 30, p: -1, n: 1, h: 0 }; Object.assign(w.f[1], { x: 3, st: 'jump', y: 1.8, vy: -1, t: 20, landed: false }); const ev = run(w, 20); assert.ok(of(ev, 'spring').some(e => e.to === 1)); assert.equal(poleOf(w.f[0], w.f[1]), -1); assert.ok(w.f[1].y > 1);
  const b = world(6); b.f[0].k.v = { x: 2, y: 1, z: 0, t: 30, p: -1, n: 1, h: 0 }; const e2 = run(b, 40, undefined, () => ({ x: -1 })); assert.equal(of(e2, 'bonk').length, 1); assert.equal(b.f[0].k.v, null); assert.equal(poleOf(b.f[0], b.f[1]), -1);
});
test('ถีบหน้าได้ทีละหน้า ใช้ลอยค้างนอกเวทีไม่ได้', () => { const w = world(6); w.f[0].x = w.R - .6; let up = 0, max = 0, out = false; run(w, 500, i => ({ x: 1, jump: i % 2 === 0, skill: i % 2 === 1 }), (i, w) => { const f = w.f[0]; up = f.y > .05 ? up + 1 : 0; max = Math.max(max, up); out ||= f.out || f.y < -1; return {}; }); assert.ok(max < 150, String(max)); assert.ok(out, 'ต้องตก'); });
test('คนไม่มีขั้ว แรงของจานไม่มีผล ต้องทำให้ติดขั้วก่อน เศษขั้วเดียวกันพุ่งใส่คน', () => {
  const w = world(3); const ev = run(w, 40, tap('skill')); assert.equal(ev.filter(e => e.type === 'hit').length, 0); assert.equal(poleOf(w.f[0], w.f[1]), 0);
  const s = world(5); s.f[0].k.s = [junk(-1, -1)]; const e2 = run(s, 60, tap('skill')); assert.ok(hits(e2, 'mag_c').some(e => e.to === 1), 'เศษต้องพุ่งไปหาเขา'); assert.equal(poleOf(s.f[0], s.f[1]), -1);
});
test('ปล่อยแรงซ้ำก่อนไฟเต็ม วงแคบกว่าครึ่ง', () => { const w = world(12), ev = run(w, 110, i => ({ skill: i === 0 || i === 45 })), p = of(ev, 'pulse'); assert.equal(p.length, 2); assert.ok(p[1].dim && p[1].r < p[0].r * .6); });
test('กระโดดตรงจังหวะ แรงลอดใต้เท้า', () => { const w = charged(3, 1), ev = run(w, 30, tap('skill'), tap('jump', 6)); assert.equal(of(ev, 'hop').length, 1); assert.equal(hits(ev, 'mag_pa').length, 0); });
test('ห่านยักษ์: ขั้วต่างโดนจิก ขั้วเหมือนจิกเจ้าของ และเจ้าของกดสกิลพลิกขั้วทันตอนเรียก', () => {
  const go = (o, A = tap('ult'), B) => { const w = charged(4, o); w.f[0].ult = 100; return [run(w, 160, A, B), w]; }; const [a] = go(-1); assert.ok(hits(a, 'mag_ub').length === 1); const [b, w] = go(1); assert.equal(of(b, 'oops').length, 1); assert.ok(b.filter(e => e.type === 'hit' && e.to === 1).length === 0); void w;
  const [c] = go(1, i => ({ ult: i === 0, skill: i === 14 })); assert.equal(of(c, 'oops').length, 0); assert.ok(hits(c, 'mag_ub').length === 1); const w2 = world(4); w2.f[0].ult = 100; const d = run(w2, 160, tap('ult'), () => ({ z: 1, run: true })); assert.equal(hits(d, 'mag_ub').length, 0, 'ไม่มีขั้ว วิ่งหลบได้');
});
test('แม่เหล็กทั้งคู่: ใช้ขั้วจริงของกันและกัน แปะครั้งเดียว ไม่คิดซ้ำ', () => { const w = world(2, ['mag', 'mag']); w.f[1].k.p = -1; const ev = run(w, 100); assert.equal(of(ev, 'clang').length, 1); assert.equal(of(ev, 'boing').length, 1); assert.equal(w.f[0].k.p, w.f[1].k.p); assert.ok(Math.abs(w.f[0].x + w.f[1].x) < .05); });
test('จอมโจรขโมยตอนแปะกันอยู่: ไม่ค้าง ของใหม่เริ่มสะอาด', () => { const w = charged(1.1, -1); w.law = []; run(w, 6); assert.ok(stuckTo(w.f[0].k, 1)); w.f[0].item = 'glove'; w.f[0].k = null; w.f[1].item = 'mag'; w.f[1].k = MAG_KIT.state(); const ev = run(w, 60); assert.equal(of(ev, 'boing').length, 0); assert.deepEqual(w.f[1].k.l, []); });
test('จบยกแล้วเศษ ขั้ว และห่านกลับเป็นค่าเริ่ม', () => { const w = charged(2, -1, { a: [1, 1, 1] }); w.f[0].k.s = [junk(1, 1)]; w.f[1].hp = 1; run(w, 80, i => ({ atk: i % 6 === 0 })); for (let i = 0; i < 400 && w.phase !== 'over'; i++) step(w, [{ ...NONE, atk: i % 9 === 0, x: 1 }, NONE]); if (w.phase === 'over') { nextRound(w, w.f.map(f => f.item)); assert.deepEqual(w.f[0].k, MAG_KIT.state()); } });
test('ท่าหนักเตือนอย่างน้อย 17 และคุมตัวไม่ได้ไม่เกินหนึ่งวินาที', () => { for (const [id, m] of Object.entries(MAG_KIT.moves)) { if (m.skill && m.from && !['mag_k2'].includes(id)) assert.ok(m.from >= 17, id); if (m.stun) assert.ok(m.stun <= 60, id); } assert.ok(STICK <= 60 && NEAR < 4); });
test('จุดอ่อนที่บอกคนเล่นมีสามข้อ และชี้ไปที่ท่าจริง', () => { assert.equal(MAG_KIT.weak.length, 3); for (const q of MAG_KIT.weak) { assert.ok(q.text.length <= 70, q.text); for (const id of q.on || []) assert.ok(MAG_KIT.moves[id], id); } assert.ok(MAG_KIT.item.quirk.length <= 90, String(MAG_KIT.item.quirk.length)); });
test('สลับที่นั่งแล้วผลเหมือนกัน', () => {
  const A = i => ({ skill: i === 0 || i === 170, skillHeld: i > 170 && i < 200, x: i > 60 && i < 90 ? -1 : 0 }), B = i => ({ guard: i > 40 && i < 60, x: i > 90 && i < 130 ? -1 : 0 }), a = world(3.4), b = world(3.4, ['glove', 'mag']); Object.assign(b.f[0], { x: 1.7, face: -Math.PI / 2 }); Object.assign(b.f[1], { x: -1.7, face: Math.PI / 2 }); for (const k of [a.f[0].k, b.f[1].k]) { k.s = [junk(3, 1), junk(-3, -1, { z: 1 })]; }
  mark(a, 1, 1, 0); mark(b, 0, 1, 1);
  const log = [[], []], put = (n, ev, i) => { for (const e of ev) log[n].push([[e.type, e.move || '', e.to === undefined ? '' : n ? 1 - e.to : e.to].join(':'), i]); }; for (let i = 0; i < 260; i++) { put(0, step(a, [{ ...NONE, ...A(i) }, { ...NONE, ...B(i) }]), i); put(1, step(b, [{ ...NONE, ...B(i) }, { ...NONE, ...A(i) }]), i); }
  assert.deepEqual(log[0].map(e => e[0]), log[1].map(e => e[0])); log[0].forEach((e, n) => assert.ok(Math.abs(e[1] - log[1][n][1]) <= 2, e[0])); assert.ok(log[0].some(e => e[0].startsWith('mag.clang'))); for (const [m, n] of [[a.f[0], b.f[1]], [a.f[1], b.f[0]]]) { assert.equal(m.hp, n.hp); assert.ok(Math.hypot(m.x - n.x, m.z - n.z) < .3); }
});
// ---------- สี่คน ----------
const four = (items, at) => { const w = createWorld({ items, seed: 8 }); w.phase = 'fight'; w.f.forEach((f, i) => { Object.assign(f, { x: at[i][0], z: at[i][1], y: 0, st: 'idle', t: 0, inv: 0, face: 0 }); if (f.item === 'mag') Object.assign(f.k, { dr: 9999, a: [] }); }); return w; };
const turn = (w, n, Q = {}) => { const out = []; for (let i = 0; i < n; i++) for (const e of step(w, w.f.map((f, j) => ({ ...NONE, ...(Q[j]?.(i, w) || {}) })))) out.push({ ...e, at: i }); return out; };
test('สี่คน: ขั้วใช้ได้ระหว่างทุกคู่ รวมคนที่ไม่ได้ถือแม่เหล็ก', () => {
  const w = four(['glove', 'mag', 'umb', 'amp'], [[-.8, 5], [0, -5], [.8, 5], [5, 0]]); mark(w, 0, 1, 1); mark(w, 2, -1, 1); const ev = turn(w, 90); const c = of(ev, 'clang')[0]; assert.deepEqual([c.id, c.to], [0, 2], 'ลูกมือสองคนต้องแปะกันเอง'); assert.equal(of(ev, 'boing').length, 1); assert.equal(poleOf(w.f[1], w.f[0]), poleOf(w.f[1], w.f[2]));
  const s = four(['glove', 'mag', 'umb', 'amp'], [[-.8, 5], [0, -5], [.8, 5], [5, 0]]); mark(s, 0, 1, 1); mark(s, 2, 1, 1); turn(s, 60); assert.ok(s.f[2].x - s.f[0].x > 1.8, 'ขั้วเหมือนต้องผลักกันเอง');
});
test('สี่คน: ปล่อยแรงครั้งเดียว แต่ละคนโดนตามขั้วของตัวเอง', () => { const w = four(['glove', 'umb', 'mag', 'amp'], [[3, 0], [-3, 0], [0, 0], [0, 7.5]]); mark(w, 0, 1, 2); mark(w, 1, -1, 2); const ev = turn(w, 24, { 2: tap('skill') }); assert.deepEqual(hits(ev, 'mag_pa').map(e => e.to), [0]); assert.deepEqual(hits(ev, 'mag_pr').map(e => e.to), [1]); assert.ok(!ev.some(e => e.type === 'hit' && e.to === 3)); });
test('สี่คน: คนที่แปะอยู่ตกรอบ คู่หลุดทันที คนที่เหลือไม่โดนลาก และแม่เหล็กตกรอบแล้วขั้วหมดฤทธิ์', () => {
  const w = four(['glove', 'mag', 'umb', 'amp'], [[1, 0], [0, 0], [-5, 0], [0, 6]]); mark(w, 0, -1, 1); turn(w, 6); assert.ok(stuckTo(w.f[1].k, 0)); w.f[0].out = true; const x = w.f[1].x, ev = turn(w, 60); assert.equal(of(ev, 'boing').length, 0); assert.ok(!stuckTo(w.f[1].k, 0)); assert.ok(Math.abs(w.f[1].x - x) < .05); assert.ok(!w.f[1].k.m.some(q => q.by === 0));
  const d = four(['glove', 'mag', 'umb', 'amp'], [[-.8, 5], [0, -5], [.8, 5], [5, 0]]); mark(d, 0, 1, 1); mark(d, 2, -1, 1); d.f[1].out = true; assert.equal(of(turn(d, 80), 'clang').length, 0);
});
test('สี่คน: คนที่สามเดินขวางทางเศษก็โดน และห่านจำคนที่เล็งไว้', () => {
  const w = four(['mag', 'glove', 'umb', 'amp'], [[-3, 0], [0, 5], [0, 0], [6, 0]]); w.f[0].k.s = [junk(2, 1)]; const ev = turn(w, 50, { 0: tap('skill') }); assert.ok(hits(ev, 'mag_c').some(e => e.to === 2)); assert.ok(!hits(ev, 'mag_c').some(e => e.to === 1 || e.to === 3));
  const g = four(['mag', 'glove', 'umb', 'amp'], [[0, 0], [3, 0], [-5, 0], [0, 7]]); g.f[0].ult = 100; mark(g, 1, -1); const A = turn(g, 60, { 0: tap('ult') }); assert.equal(g.f[0].k.by, 1); assert.ok(hits(A, 'mag_ua').some(e => e.to === 1)); g.f[2].x = -1.4; turn(g, 4); assert.equal(g.f[0].k.by, 1, 'มีคนเข้ามาใกล้กว่า ก็ไม่เปลี่ยนเป้า'); g.f[1].out = true; turn(g, 60); assert.equal(g.f[0].k.by, 2, 'เป้าตกรอบ ต้องหาคนใหม่');
});
test('สี่คน แม่เหล็กสองอัน: เล่นยาวกับบอตจบได้ ย้อนเวลาได้ผลเดิม สถานะไม่บวม', () => { let clang = 0, rounds = 0; for (const [items, seed] of [[['mag', 'glove', 'mag', 'hook'], 3], [['umb', 'mag', 'cam', 'soul'], 5]]) {
  const w = createWorld({ items, seed }), b = items.map(newBrain), log = []; let c = createWorld({ items, seed }); for (let t = 0; t < 5000; t++) { const q = structuredClone(w.f.map((f, i) => think(w, i, b[i], 'mid'))); log.push(q); for (const e of step(w, structuredClone(q))) { if (e.type === 'mag.clang') clang++; if (e.type === 'round') rounds++; } if (w.phase === 'over' && w.pt > 30) nextRound(w, items); for (const f of w.f) if (f.item === 'mag') { assert.ok(f.k.m.length <= 3 && f.k.l.length <= 6 && f.k.s.length <= 8); assert.ok(Number.isFinite(f.x + f.z)); } }
  const a = createWorld({ items, seed }); log.forEach((q, t) => { const adv = W => { step(W, structuredClone(q)); if (W.phase === 'over' && W.pt > 30) nextRound(W, items); }; adv(a); if (t % 11 === 0) { const keep = structuredClone(c); for (let n = 0; n < 5; n++) step(c, structuredClone(q)); c = keep; } adv(c); }); assert.deepEqual(c, a);
  } assert.ok(clang > 5, String(clang)); assert.ok(rounds > 0); });
test('บอตใช้ครบทุกท่า และแปะแล้วเด้งเกิดบ่อยจริง', () => {
  const used = new Set(), seen = {}; let rounds = 0; for (let s = 1; s <= 28; s++) { const w = createWorld({ items: ['mag', ['glove', 'umb', 'amp', 'cam'][s % 4]], seed: s * 77 }), b = [newBrain(), newBrain()], lv = s % 2 ? 'hard' : 'mid'; for (let t = 0; t < 14000; t++) { for (const e of step(w, [think(w, 0, b[0], lv), think(w, 1, b[1], lv)])) { if (e.type === 'swing' && e.id === 0) used.add(e.move); if (e.type === 'round') rounds++; seen[e.type] = (seen[e.type] || 0) + 1; } if (w.phase === 'over' && w.pt > 30) { if (matchOver(w)) break; nextRound(w, w.f.map(f => f.item)); } } }
  for (const id of Object.keys(MAG_KIT.moves)) if (!['mag_pa', 'mag_pr', 'mag_vh', 'mag_c', 'mag_ua', 'mag_ub'].includes(id)) assert.ok(used.has(id), 'บอตไม่ใช้ ' + id); assert.ok(seen['mag.boing'] > rounds * 1.5, `เด้ง ${seen['mag.boing']} ใน ${rounds} ยก`); assert.ok(seen['mag.kick'] > rounds, 'ไม่มีใครเตะเศษ');
});
test('ย้อนเวลาแล้วได้ผลเดิม ทุกที่นั่ง', () => { // อัดปุ่มบอตไว้ก่อน แล้วเล่นซ้ำโดยไม่มีบอตเหมือนตอนต่อเน็ต
  const met = new Set(); for (const [items, seed] of [[['mag', 'mag'], 9], [['glove', 'mag'], 4], [['mag', 'cam'], 21], [['hook', 'mag'], 33]]) {
    const start = () => createWorld({ items, seed }), w = start(), b = [newBrain(), newBrain()], log = [], adv = (q, W) => { const e = step(W, structuredClone(q)); if (W.phase === 'over' && W.pt > 30) nextRound(W, W.f.map(f => f.item)); return e; }; for (let t = 0; t < 6600; t++) { const q = structuredClone([think(w, 0, b[0], 'hard'), think(w, 1, b[1], 'hard')]); log.push(q); for (const e of adv(q, w)) met.add(e.type); }
    const a = start(); let c = start(); log.forEach((q, t) => { adv(q, a); if (t % 9 === 0) { const keep = structuredClone(c); for (let n = 0; n < 6; n++) step(c, structuredClone(log[Math.max(0, t - 1)])); c = keep; } adv(q, c); assert.deepEqual(c, a, 'ต่างกันที่ tick ' + t); });
  } for (const e of ['mag.clang', 'mag.boing', 'mag.kick', 'mag.goose', 'round']) assert.ok(met.has(e), 'ต้องได้ลอง ' + e);
});
for (const seat of [0, 1]) test('เศษที่กำลังพุ่งค้างอยู่กับที่ตอนนาฬิกาหยุดเวลา ปล่อยแล้ววิ่งกลับไปโดนเจ้าของ เศษที่นอนอยู่ไม่นับ ที่นั่ง ' + seat, () => {
  const w = world(6, seat ? ['clock', 'mag'] : ['mag', 'clock']), m = w.f[seat], c = w.f[1 - seat], dir = Math.sign(c.x - m.x), T = (n, fn) => { const out = []; for (let i = 0; i < n; i++) { const q = [{ ...NONE }, { ...NONE }]; Object.assign(q[1 - seat], fn?.(i)); step(w, q); out.push(...w.events.map(e => ({ ...e }))); } return out; };
  T(8, i => i === 0 ? { jump: true } : {}); let n = 0; T(1, () => ({ skill: true })); while (!stopped(c) && n++ < 40) T(1); assert.ok(stopped(c), 'นาฬิกาหยุดเวลาได้');
  m.k.s = [{ x: c.x - dir * 1.4, z: 0, y: .7, vx: dir * 12, vz: 0, p: m.k.p, n: 0, st: 2, t: 3, by: m.id }, { x: c.x - dir * 5, z: 3, y: 0, vx: 0, vz: 0, p: m.k.p, n: 0, st: 0, t: 9, by: -1 }];
  const at = m.k.s[0].x, y = m.hp; assert.equal(MAG_KIT.flying(m).length, 1); T(8); assert.equal(m.k.s[0].x, at); assert.equal(m.k.s[0].t, 3);
  const ev = T(50, i => i === 0 ? { skill: true } : {}); assert.ok(ev.some(e => e.type === 'mag.own'), 'เศษวิ่งกลับมาโขกเจ้าของ'); assert.ok(m.hp < y);
});
test('ถีบหน้าแล้วไม่ขยับเลย เด้งซ้ำได้อีกทีเดียว กลับมายืนใน 2 วินาที', () => {
  const w = world(8), ev = run(w, 130, i => ({ jump: i === 0, skill: i === 10 })); assert.equal(of(ev, 'spring').length, 2); assert.equal(of(ev, 'padout').length, 1); assert.equal(w.f[0].k.v, null); assert.ok(['idle', 'walk'].includes(w.f[0].st), w.f[0].st);
  const b = world(8); run(b, 60, i => ({ jump: i === 0, skill: i === 10, x: i > 22 ? -1 : 0 })); assert.ok(b.f[0].k.v, 'เบี่ยงออกแล้วหน้ายังลอยอยู่ให้คนอื่นใช้');
});
test('บอตที่ติดขั้วกระโดดข้ามแรงค้างได้จริง', () => { // ต้องกดกระโดดก่อนแรงออกอย่างน้อย 9 tick
  let hop = 0, n = 0; for (let s = 0; s < 80; s++) { const w = createWorld({ items: ['mag', 'glove'], seed: s * 77 + 1 }), b = newBrain(), at = 8 + s % 12; w.phase = 'fight'; w.f.forEach((f, i) => Object.assign(f, { x: (i ? 1 : -1) * 3.4, z: 0, y: 0, st: 'idle', t: 0, inv: 0, face: i ? -Math.PI / 2 : Math.PI / 2 })); Object.assign(w.f[0].k, { dr: 9999, a: [], s: [], m: [{ by: 1, p: w.f[0].k.p, t: 400 }] });
    for (let i = 0; i < at + 50; i++) for (const e of step(w, [{ ...NONE, skill: i === at, skillHeld: true }, think(w, 1, b, 'hard')])) if (e.type === 'mag.hop') hop++; else if (e.type === 'mag.pulse') n++; } assert.ok(n >= 40 && hop >= n * .1, `พ้น ${hop} จาก ${n}`);
});
test('สำลักแล้วพักก่อนกินใหม่: ยืนทับกองเศษก็ไม่สำลักวน', () => {
  const w = world(9), pile = () => { w.f[0].k.s = Array.from({ length: 6 }, (_, i) => ({ ...junk(w.f[0].x + .1 * i, -w.f[0].k.p), z: w.f[0].z })); }; w.f[0].k.a = [1, 1, 1]; const ev = []; for (let i = 0; i < 30; i++) { pile(); ev.push(...run(w, 10)); }
  assert.ok(of(ev, 'choke').length >= 1 && of(ev, 'choke').length <= 2, of(ev, 'choke').length + ' ครั้งใน 5 วินาที');
});
