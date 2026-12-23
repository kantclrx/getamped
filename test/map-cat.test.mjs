// ฉากแมวยักษ์กับจุดแดง: node --test test/map-cat.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict';
import { createWorld, step, nextRound, NONE, ITEMS, MOVES } from '../js/sim.js'; import { CAT, cat, reach } from '../js/maps/cat.js'; import { mapsKey, rules, suits, MAPS } from '../js/maps.js'; import { slotsOf } from '../js/moves.js'; import { puffed, belled, held, COVER, PUFF } from '../js/drops.js';
import { hashWorld, cloneWorld, flipWorld, stateText, readState, pack, unpack } from '../js/net.js'; import { turnWorld } from '../js/party.js'; import { brawl, newCrowd } from '../js/crowd.js'; import { think, newBrain } from '../js/bot.js';
const K = Object.keys(ITEMS);
const world = (items = ['umb', 'umb'], o = {}) => { const w = createWorld({ items, map: 'cat', ...o }); while (w.phase !== 'fight') step(w, []); return w; };
const put = (w, i, x, z, o = {}) => Object.assign(w.f[i], { x, z, y: 0, vx: 0, vz: 0, vy: 0, st: 'idle', t: 0, inv: 0, ...o });
const dot = (w, o, i = 0) => { w.mem = { dots: w.mem.dots.map((d, j) => j === i ? { ...d, ...o } : d) }; };
const run = (w, n, q = () => NONE) => { const ev = []; for (let t = 0; t < n; t++) ev.push(...step(w, w.f.map((f, i) => ({ ...NONE, ...q(i, t) }))).map(e => ({ ...e }))); return ev; };
const by = w => w.mem.dots[0].by, AIM = 480 - CAT.aim, tap = (who, b = 'atk') => (i, t) => ({ [b]: i === who && t === 0 });

test('คนแรกที่โดนตีได้จุด แล้วตีคืนก็ส่งจุดคืน', () => {
  const w = world(); put(w, 0, 0, 0, { face: Math.PI / 2 }); put(w, 1, 1, 0); let ev = run(w, 30, tap(0)); assert.equal(by(w), 1); assert.deepEqual(ev.filter(e => e.type === 'cat.pass').map(e => [e.id, e.to]), [[-1, 1]]);
  run(w, 60); put(w, 0, 0, 0); put(w, 1, 1, 0, { face: -Math.PI / 2 }); ev = run(w, 30, tap(1)); assert.equal(by(w), 0); assert.equal(ev.filter(e => e.type === 'cat.pass').length, 1);
});
test('กันได้ จุดอยู่ที่เดิม   คนไม่ถือตีคนถือ จุดก็อยู่ที่เดิม', () => {
  const w = world(); put(w, 0, 0, 0, { face: Math.PI / 2 }); put(w, 1, 1, 0, { face: -Math.PI / 2 }); dot(w, { by: 0 }); let ev = run(w, 40, (i, t) => ({ guard: i === 1, atk: !i && t === 12 })); assert.ok(ev.some(e => e.type === 'block')); assert.equal(by(w), 0);
  const v = world(); put(v, 0, 0, 0, { face: Math.PI / 2 }); put(v, 1, 1, 0); dot(v, { by: 1 }); ev = run(v, 30, tap(0)); assert.ok(ev.some(e => e.type === 'hit')); assert.equal(by(v), 1);
});
test('ยิงโดนกันพร้อมกันพอดี (หมัดแลกกันไม่ได้อยู่แล้ว ใครโดนก่อนท่าหลุด): จุดย้ายครั้งเดียว ถ้ายังไม่มีคนถือก็ยังไม่มีใครได้', () => {
  for (const own of [-1, 0, 1]) { const w = world(['amp', 'amp']); put(w, 0, -1.3, 0, { face: Math.PI / 2 }); put(w, 1, 1.3, 0, { face: -Math.PI / 2 }); dot(w, { by: own }); const ev = run(w, 40, (i, t) => ({ skill: t === 0 })); assert.equal(ev.filter(e => e.type === 'hit').length, 2, 'ต้องแลกกันจริง'); assert.equal(ev.filter(e => e.type === 'cat.pass').length, own < 0 ? 0 : 1); assert.equal(by(w), own < 0 ? -1 : 1 - own); }
});
test('ท่ากวาดโดนหลายคน: คนใกล้สุดได้ไปคนเดียว ไม่ว่าอยู่ลำดับไหน', () => {
  for (const near of [1, 2]) { const w = world(['umb', 'glove', 'glove']); put(w, 0, 0, 0, { face: Math.PI / 2 }); put(w, near, 1.1, .3); put(w, 3 - near, 1.7, -.3); dot(w, { by: 0 }); w.f[0].charge = 3; const ev = run(w, 60, tap(0, 'skill')), hit = new Set(ev.filter(e => e.type === 'hit').map(e => e.to)); assert.equal(hit.size, 2); assert.equal(ev.filter(e => e.type === 'cat.pass')[0].to, near); assert.ok(ev.filter(e => e.type === 'cat.pass').length <= 1); }
});
test('ทุกท่าของทุกชิ้น: หนึ่งครั้งที่กด จุดย้ายไม่เกินหนึ่งหน และไม่เด้งกลับภายในครึ่งวินาที', () => {
  let passes = 0; for (const it of K) for (const [slot, id] of Object.entries(slotsOf({ item: it, ...createWorld({ items: [it, 'umb'] }).f[0] }))) { if (!id) continue; const w = world([it, 'glove']); put(w, 0, 0, 0, { face: Math.PI / 2, ult: 100 }); put(w, 1, 1.2, 0, { face: -Math.PI / 2, hp: 1e6 }); dot(w, { by: 0, t: -600 });
    const g = { atk: { atk: 1 }, skill: { skill: 1 }, dash: { atk: 1 }, rskill: { skill: 1 }, ult: { ult: 1 }, gatk: { guard: 1, atk: 1 }, gskill: { guard: 1, skill: 1 } }[slot]; if (!g) continue; if (slot === 'dash' || slot === 'rskill') w.f[0].ran = 8; const ev = run(w, 200, (i, t) => !i && t < 3 ? g : {}), p = ev.filter(e => e.type === 'cat.pass'); passes += p.length; assert.ok(p.length <= 1, `${it} ${slot} ย้าย ${p.length} หน`); }
  assert.ok(passes > 40, `ส่งจุดได้ ${passes} ท่า`);
});
test('อุ้งเท้า: เห็นก่อนลงอย่างน้อยครึ่งวินาที ตบตรงที่จุดหยุด ล้มอยู่ก็โดน โดดสูงหรือเดินออกทันไม่โดน', () => {
  assert.ok(CAT.aim >= 30); const w = world(['umb', 'umb', 'umb', 'umb']); put(w, 0, 0, 0); put(w, 1, 1, 0, { st: 'down' }); put(w, 2, 0, CAT.r + .3); put(w, 3, -5, 0); dot(w, { by: 0, t: AIM - 1 }); const ev = [], at = {}; for (let t = 0; t < 60; t++) for (const e of run(w, 1)) { ev.push(e); at[e.type] ??= t; }
  assert.equal(at['cat.paw'] - at['cat.aim'], CAT.aim); assert.deepEqual(ev.filter(e => e.type === 'hit').map(e => [e.id, e.to]), [[-1, 0], [-1, 1]]); assert.equal(w.f[2].hp, 100);
  const v = world(); put(v, 0, 0, 0); put(v, 1, -6, 0); dot(v, { by: 0, t: AIM - 1 }); const e2 = run(v, 60, i => i ? {} : { x: 1, run: true }); assert.ok(e2.some(e => e.type === 'cat.paw' && e.hit === 0)); assert.equal(v.mem.dots[0].by, 0);
});
test('จุดหยุดนิ่งแล้วส่งต่อไม่ได้ ส่วนตอนแมวส่ายก้นยังส่งได้', () => {
  for (const [t, to] of [[AIM - 30, 1], [AIM, 0]]) { const w = world(); put(w, 0, 0, 0, { face: Math.PI / 2 }); put(w, 1, 1, 0); dot(w, { by: 0, t }); run(w, 14, tap(0)); assert.equal(by(w), to); }
});
test('ตีจากไกลเกิน 3 เมตร จุดไม่ไป   นวมสลับที่กัน จุดไปกับคนที่โดนตี', () => {
  const w = world(['cam', 'umb']); put(w, 0, 0, 0, { face: Math.PI / 2 }); put(w, 1, 5, 0); dot(w, { by: 0 }); let ev = run(w, 60, tap(0, 'skill')); assert.ok(ev.some(e => e.type === 'hit')); assert.equal(by(w), 0);
  const v = world(['glove', 'umb']); put(v, 0, 0, 0, { face: Math.PI / 2 }); put(v, 1, 1, 0); dot(v, { by: 0 }); ev = run(v, 40, tap(0, 'skill')); assert.ok(ev.some(e => e.type === 'swap')); assert.equal(by(v), 1);
});
test('คนถือตกรอบ: จุดกลับไปวางกลางสนาม แล้วไปหาคนโดนตีคนถัดไป', () => {
  const w = world(['umb', 'umb', 'umb']); put(w, 0, 12, 0, { st: 'fall', ledge: 1, y: -6.9, vy: -9 }); put(w, 1, 0, 0, { face: Math.PI / 2 }); put(w, 2, 1, 0); dot(w, { by: 0 }); const ev = run(w, 5); assert.ok(ev.some(e => e.type === 'cat.drop')); assert.deepEqual([w.mem.dots[0].by, w.mem.dots[0].x, w.mem.dots[0].z], [-1, 0, 0]); run(w, 30, tap(1)); assert.equal(by(w), 2);
});
test('เวลาหยุด: นาฬิกาหยุดคนได้ แต่แมวเดินต่อ', () => { const w = world(['clock', 'umb']); put(w, 0, 0, 0); put(w, 1, 4, 0, { stop: 200 }); dot(w, { by: 1, t: AIM - 10 }); const ev = run(w, 60); assert.ok(ev.some(e => e.type === 'cat.paw' && e.hit === 1)); assert.ok(w.f[1].hp < 100); });
test('หกคนขึ้นไป: สองจุด คนละคนเสมอ อุ้งเท้าสลับข้างกัน', () => {
  for (const n of [6, 7, 8]) { const items = K.slice(0, n), w = world(items, { seed: n }), B = items.map(newCrowd), paws = []; assert.equal(w.R, CAT.R); for (let t = 0; t < 1500 && w.phase === 'fight'; t++) { step(w, w.f.map((f, i) => brawl(w, i, B[i], 'mid'))); const d = w.mem.dots; if (d.length < 2) { assert.ok(w.f.filter(f => !f.out).length <= CAT.few); break; } assert.ok(d[0].by < 0 || d[0].by !== d[1].by); for (const e of w.events) if (e.type === 'cat.paw') paws.push([e.n, w.time]); } for (let i = 1; i < paws.length; i++) assert.ok(paws[i][1] - paws[i - 1][1] > 60, `ตบติดกันเกินไป ${paws}`); }
});
test('จังหวะสั้นลงตามเวลา ห้องซ้อมไม่เร่ง', () => { const w = world(['umb', 'umb']); w.f.forEach(f => f.hp = 1e6); const at = []; for (let t = 0; t < 3400; t++) { put(w, 0, 0, 1); put(w, 1, 0, -1); for (const e of run(w, 1)) if (e.type === 'cat.paw') at.push(w.time); } const gap = at.slice(1).map((t, i) => t - at[i]); assert.deepEqual([...new Set(gap)], [480, 360, 240]);
  const p = createWorld({ items: ['umb', 'umb'], map: 'cat', practice: true }); let n = 0; for (let t = 0; t < 4800; t++) for (const e of step(p, [])) if (e.type === 'cat.paw') n++; assert.equal(n, 10); });
test('ข้อมูลจากเน็ต: ความจำผิดรูปถูกทิ้ง หมายเลขคนเกินจำนวนไม่พังเกม มุมของแขกพลิกถูก', () => {
  const w = world(); dot(w, { by: 1 }); assert.ok(readState(stateText(w))); assert.equal(flipWorld(w).mem.dots[0].by, 0); const d = w.mem.dots[0];
  for (const mem of [null, 5, {}, { dots: [] }, { dots: [d, d, d] }, { dots: [null] }, { dots: [{ ...d, by: 9 }] }, { dots: [{ ...d, by: .5 }] }, { dots: [{ ...d, x: 'a' }] }, { dots: [{ ...d, len: 0 }] }, { dots: [{ ...d, t: 1e9 }] }, { dots: { 0: d } }]) assert.equal(readState(stateText({ ...w, mem })), null, JSON.stringify(mem));
  const s = readState(stateText({ ...w, mem: { dots: [{ ...d, by: 6 }] } })); if (s) { s.f.forEach(f => f.k = null); run(s, 500); assert.ok(s.mem.dots[0].by < 2); }
  const six = world(K.slice(0, 6)); dot(six, { by: 3 }); assert.equal(turnWorld(six, 3).mem.dots[0].by, 0);
});
test('เดินต่อจากกลางทางได้ผลเดิม และความจำก้อนเก่าไม่ถูกแก้', () => {
  for (const n of [2, 4, 8]) { const items = K.slice(-n), w = createWorld({ items, map: 'cat', seed: 3 }), B = items.map(newCrowd), log = []; let mid; for (let t = 0; t < 1800; t++) { Object.freeze(w.mem); w.mem.dots.forEach(Object.freeze); if (t === 900) mid = cloneWorld(w); const q = w.f.map((f, i) => unpack(pack(n > 2 ? brawl(w, i, B[i], 'hard') : think(w, i, B[i].b, 'hard')))); if (t >= 900) log.push(q); step(w, q); } for (const q of log) step(mid, q); mid.seed = w.seed; assert.equal(hashWorld(mid), hashWorld(w), `${n} คน`); }
});
test('กติกาเปลี่ยน ลายเซ็นรุ่นเปลี่ยน', () => { const a = mapsKey(), old = CAT.aim; CAT.aim = 30; assert.notEqual(mapsKey(), a); CAT.aim = old; assert.equal(mapsKey(), a); });
test('หนีอย่างเดียวไม่คุ้ม: คนถือรอดแต่ละครั้งวงตบใหญ่ขึ้น โดนเมื่อไรกลับมาเท่าเดิม และไม่ใหญ่เกินสองในสามของสนาม', () => {
  const w = world(['umb', 'umb', 'umb']); w.f.forEach(f => f.hp = 1e6); const r = []; for (let k = 0; k < 4; k++) { put(w, 0, 0, 0); put(w, 1, 6, 0); put(w, 2, -6, 0); dot(w, { by: 0, x: 0, z: 0, t: AIM - 1, k: 0 }); run(w, 1); put(w, 0, 7, 0); r.push(run(w, CAT.aim + 1).find(e => e.type === 'cat.paw')); }
  assert.ok(r[0].r === CAT.r && r[1].r > r[0].r && r[2].r > r[1].r, r.map(e => e.r).join()); assert.ok(r[3].r <= 8.6 * .66 + 1e-9); assert.ok(reach({ n: 9 }, 3.4) <= 3.4 * .66 + 1e-9);
  put(w, 0, 0, 0); dot(w, { by: 0, x: 0, z: 0, t: AIM - 1 }); const e = run(w, CAT.aim + 1).find(e => e.type === 'cat.paw'); assert.equal(e.own, 1); assert.equal(w.mem.dots[0].n, 0); assert.equal(by(w), -1);
});
test('จุดไม่มีเจ้าของนานเกินไป วิ่งไปหาคนที่อยู่ไกลสุด ไม่สุ่ม   ไกลเท่ากันสลับกันทุกยก', () => {
  const w = world(['umb', 'umb', 'umb']); put(w, 0, 1, 0); put(w, 1, 2, 0); put(w, 2, 0, 5); dot(w, { by: -1, x: 0, z: 0, f: 0 }); run(w, CAT.lone + 1); assert.equal(by(w), 2);
  const got = [1, 2].map(round => { const v = world(); v.round = round; put(v, 0, 2, 0); put(v, 1, -2, 0); dot(v, { by: -1, x: 0, z: 0, f: 0 }); run(v, CAT.lone + 1); return by(v); }); assert.notEqual(got[0], got[1]);
});
test('คนถือวิ่งไวขึ้นเฉพาะตอนวิ่งเข้าหาคน', () => {
  const far = (x, own) => { const w = world(); put(w, 0, 0, 0); put(w, 1, 6, 0); dot(w, { by: own, k: 0 }); run(w, 40, i => i ? {} : { x, run: true }); return Math.abs(w.f[0].x); };
  assert.ok(far(1, 0) > far(1, 1) + .1); assert.equal(far(-1, 0).toFixed(6), far(-1, 1).toFixed(6));
});
test('หกคนขึ้นไป เหลือสี่คนแล้วจุดที่สองหายไป สองคนสุดท้ายจึงส่งจุดกันได้', () => { const w = world(K.slice(0, 6)); w.f.forEach((f, i) => { if (i > 1) f.out = true; }); run(w, 960); assert.equal(w.mem.dots.length, 1); });

/* ---------- ของตกจากรอยแยกในฉากนี้ ---------- */
const loot = (items, on = [], fx = []) => { const w = world(items, { drops: true }); w.drop.n = 900; w.drop.on = on; w.drop.fx = fx; return w; };
const thing = (k, st, o = {}) => ({ n: 1, k, st, x: 0, z: 0, t: 0, by: -1, rest: 0, u: 0, sh: 0, ...o }), wear = (k, by, t) => ({ k, by, t, s: 0, hits: [] });
test('วงตบกับวงเตือนของตกไม่ซ้อนกันเกินหนึ่งเฟรม แม้คนถือเดินพาวงไปทับ และของยังตกจริง', () => {
  let near = 0, seen = 0, land = 0, moved = 0; for (let g = 0; g < 24; g++) {
    const n = [2, 4, 8][g % 3], items = Array.from({ length: n }, (_, i) => K[(g * 5 + i) % K.length]), w = createWorld({ items, map: 'cat', drops: true, seed: g + 1, salt: g * 77 }), B = items.map(n > 2 ? newCrowd : newBrain); let long = 0; const soon = {};
    for (let t = 0; t < 3600 && w.phase !== 'over'; t++) { for (const e of step(w, w.f.map((f, i) => n > 2 ? brawl(w, i, B[i], 'mid') : think(w, i, B[i], 'mid')))) { if (e.type === 'dropsoon') { seen++; if (soon[e.n]) moved++; soon[e.n] = 1; } if (e.type === 'dropland') land++; }
      let on = 0; for (const o of w.drop.on) if (o.st === 'warn') for (const d of w.mem.dots) if (d.t >= d.len - CAT.aim - CAT.wig) { near++; if (Math.hypot(o.x - d.x, o.z - d.z) < reach(d, w.R) + 1) on = 1; } long = on ? long + 1 : 0; assert.ok(long < 2, `ซ้อนกัน ${long} เฟรม ยก ${g}`); } }
  assert.ok(near > 200, `สองวงเปิดพร้อมกันแค่ ${near} เฟรม`); assert.ok(moved > 0, 'ไม่เคยได้ลองย้าย'); assert.ok(land > seen * .4, `ประกาศ ${seen} ตก ${land}`);
});
test('ฉากที่ไม่มีช่อง hot ไม่เคยเล็งอะไร และแมวเล็งเฉพาะตั้งแต่ส่ายก้น', () => { const r = createWorld({ items: ['umb', 'umb'] }); assert.equal(rules.hot(r, 0, 0), false); const w = world(); dot(w, { by: 0, x: 2, z: 0, t: 100 }); assert.equal(rules.hot(w, 2, 0), false); dot(w, { t: AIM - CAT.wig }); assert.equal(rules.hot(w, 2, 0), true); assert.equal(rules.hot(w, -5, 0), false); });
test('อุ้งเท้าตบคนใส่ระฆัง พองลม ถือของ หรือกำลังกิน: เจ็บเต็ม ลอยเหมือนคนอื่น ของหลุด ไม่มีอะไรค้าง', () => {
  const slap = (on, fx, o = {}) => { const w = loot(['umb', 'umb'], on, fx); put(w, 0, 0, 0, o); put(w, 1, 6, 0); dot(w, { by: 0, x: 0, z: 0, t: 478 }); const ev = run(w, 4), up = w.f[0].st; ev.push(...run(w, 200)); assert.equal(w.f[0].hp, 100 - CAT.dmg); assert.equal(up, 'air'); assert.ok(['idle', 'walk'].includes(w.f[0].st), w.f[0].st); assert.ok(!w.f[0].out); return [w, ev]; };
  let [w, ev] = slap([], [wear('bell', 0, COVER)]); assert.ok(!belled(w, w.f[0])); assert.equal(ev.filter(e => e.type === 'dropoff').length, 1);
  [w, ev] = slap([], [wear('bun', 0, PUFF)]); assert.ok(!puffed(w, w.f[0])); assert.equal(ev.filter(e => e.type === 'dropleak').length, 0);
  [w, ev] = slap([thing('bun', 'held', { by: 0 })], []); assert.ok(!held(w, w.f[0])); assert.equal(ev.filter(e => e.type === 'droplost').length, 1); assert.equal(w.drop.on[0]?.st, 'lie');
  [w, ev] = slap([thing('bun', 'held', { by: 0 })], [], { st: 'atk', move: 'dr_e', t: 20 }); assert.ok(!puffed(w, w.f[0])); assert.equal(ev.filter(e => e.type === 'dropeat').length, 0);
});
test('ใส่ระฆังหรือพองลมไม่ใช่ที่ซ่อนจากจุดแดง: ตีโดนก็ได้จุดไป แล้วส่งต่อได้', () => {
  for (const [k, t] of [['bell', COVER], ['bun', PUFF]]) for (const b of ['atk', 'skill']) { const w = loot(['umb', 'umb'], [], [wear(k, 1, t)]); put(w, 0, 0, 0, { face: Math.PI / 2 }); put(w, 1, 1.1, 0); dot(w, { by: 0 }); const ev = run(w, 30, tap(0, b)); assert.equal(by(w), 1, k + b); assert.equal(ev.filter(e => e.type === 'cat.pass').length, 1, k + b); }
});
test('ฉากเริ่มต้น: 2-4 คนลานกลม 5-8 คนพิซซ่า (เมื่อเปิดแล้ว) ส่วนแมวเลือกเองได้ทุกจำนวน', () => {
  const was = MAPS.pizza.open; MAPS.pizza.open = 1; try { for (const n of [2, 3, 4]) assert.equal(suits('ring', n), 'ring'); for (const n of [5, 6, 7, 8]) assert.equal(suits('ring', n), 'pizza'); for (const n of [2, 3, 4, 5, 6, 7, 8]) assert.equal(suits('cat', n), 'cat'); } finally { MAPS.pizza.open = was; }
});
