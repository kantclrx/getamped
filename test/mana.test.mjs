// แรงท่า: ราคา การเติม การกดตอนหมด ของที่ต้องไม่ติด และย้อนเวลา: node --test test/mana.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, readdirSync } from 'node:fs';
import { createWorld, step, nextRound, bill, NONE, MOVES, ITEMS } from '../js/sim.js'; import { MANA, OWN, PIP, capOf, give } from '../js/mana.js'; import { slotsOf } from '../js/moves.js'; import { KITS } from '../js/kits/index.js'; import { think, newBrain } from '../js/bot.js'; import { brawl, newCrowd } from '../js/crowd.js'; import { hashWorld, cloneWorld, pack, unpack, flipWorld, stateText, readState } from '../js/net.js'; import { open, turnWorld } from '../js/party.js'; import { stage } from '../js/guide.js';
const K = Object.keys(ITEMS), rules = it => KITS[it]?.mana || OWN[it] || {}, num = (it, k) => rules(it)[k] ?? MANA[k], S = await new Promise(ok => { const w = createWorld({ mana: true, items: [K.find(k => KITS[k]?.pick), 'umb'], practice: true }), k = KITS[w.f[0].item], was = k.pick; k.pick = (S, ...a) => { ok(S); k.pick = was; return was.call(k, S, ...a); }; step(w, [{ ...NONE, skill: true }, NONE]); });
const mk = (it, o = {}) => { const w = createWorld({ items: [it, 'glove'], practice: true, seed: 5, mana: true, ...o }), [a, b] = w.f; Object.assign(a, { x: -1.5, z: 0, face: Math.PI / 2 }); Object.assign(b, { x: 1.5, z: 0 }); return w; };
const run = (w, n, f = () => ({}), g = () => ({})) => { const ev = []; for (let i = 0; i < n; i++) ev.push(...step(w, [{ ...NONE, ...f(i, w) }, { ...NONE, ...g(i, w) }]).map(e => ({ ...e, at: i }))); return ev; };
// กดแต่ละแบบให้ท่าออก   คืนโลกตอนก่อนกดหนึ่ง tick
const PRESS = { skill: { skill: 1 }, rskill: { skill: 1, run: 1, x: 1 }, gskill: { skill: 1, guard: 1 }, jskill: { skill: 1 } };
function stand(it, how, mp, form) {
  const w = mk(it), f = w.f[0]; form?.set(f, w.f[1]); if (how === 'rskill') run(w, 14, () => ({ x: 1, run: true })); if (how === 'gskill') run(w, 12, () => ({ guard: true })); if (how === 'jskill') run(w, 9, i => ({ jump: i === 0 })); if (form) form.set(f, w.f[1]); f.mp = mp * PIP; return w;
}

test('ปิดอยู่: ไม่มีช่องใหม่ในโลก บอตไม่กินเลขสุ่มเพิ่ม และ S.pip ไม่ทำอะไร', () => {
  const w = createWorld({ items: ['amp', 'cam'], mana: false }); assert.ok(!('mana' in w) && !('mp' in w.f[0]) && !('pl' in w.f[0])); const b = [newBrain(), newBrain()]; for (let i = 0; i < 900; i++) step(w, [0, 1].map(k => think(w, k, b[k], 'hard'))); assert.ok(!('mp' in w.f[0]) && !('pl' in w.f[0]));
  assert.equal(S.pip(w, w.f[0], 1), 0); assert.equal(S.pips(w, w.f[0]), -1); assert.ok(!('mp' in w.f[0]));
});
test('เริ่มยกด้วยขีดตั้งต้น ยกใหม่ก็เริ่มใหม่ เติมเองถึงแค่ soft ขีดละ slow', () => {
  for (const it of K) { const w = createWorld({ items: [it, 'umb'], mana: true }), f = w.f[0]; assert.equal(f.mp, num(it, 'start') * PIP); while (w.phase === 'ready') step(w, []); f.mp = 0; const n = num(it, 'slow'), top = num(it, 'soft') * PIP; for (let i = 0; i < n; i++) step(w, []); assert.ok(Math.abs(f.mp - PIP) <= PIP * .05, `${it} ${f.mp}`); for (let i = 0; i < n * 8; i++) if (w.phase === 'fight') step(w, []); assert.equal(f.mp, top); f.mp = top + PIP; step(w, []); assert.equal(f.mp, top + PIP); f.mp = 0; nextRound(w, [it, 'umb']); assert.equal(w.f[0].mp, num(it, 'start') * PIP); }
});
test('ทุกชิ้น ทุกแบบกดสกิล: หักเท่าที่ bill บอก และพอดีขีดก็ยังออก', () => {
  let n = 0; for (const it of K) for (const how of Object.keys(PRESS)) {
    const w = stand(it, how, 5), f = w.f[0], b = bill(w, f, { ...NONE, ...PRESS[how] }), was = f.mp, seq = f.seq; const ev = run(w, 1, () => PRESS[how]); if (!b.id) continue; n++;
    const m = MOVES[b.id]; assert.equal(f.move, b.id, `${it} ${how}`); assert.equal(was - f.mp, b.n * PIP, `${it} ${how} ${b.id}`); assert.ok(b.n === 0 || b.how === how, `${it} ${how} ${b.how}`); assert.ok(f.seq !== seq && m && !ev.some(e => e.type === 'dry'));
    if (b.n) { const q = stand(it, how, b.n); run(q, 1, () => PRESS[how]); assert.equal(q.f[0].move, b.id, it + ' พอดี'); assert.ok(q.f[0].mp <= Math.round(PIP / num(it, 'slow')), `${it} ${how} ${b.id} พอดี`); }
  } assert.ok(n > K.length * 3, n + '');
});
test('กดตอนขีดไม่พอ: ไม่มีท่า ไม่เสียจังหวะ ไม่โผล่ทีหลัง และโลกเหมือนไม่ได้กด', () => {
  for (const it of K) for (const how of Object.keys(PRESS)) {
    const a = stand(it, how, 0), b = cloneWorld(a), c = bill(a, a.f[0], { ...NONE, ...PRESS[how] }); if (!c.n) continue; const { skill, ...calm } = PRESS[how]; void skill;
    const ea = run(a, 1, () => PRESS[how]), eb = run(b, 1, () => calm); assert.equal(ea.filter(e => e.type === 'dry').length, 1, `${it} ${how}`); assert.ok(!ea.some(e => e.type === 'swing'));
    a.f[0].mp = b.f[0].mp = 5 * PIP; a.f[0].buf.skill = b.f[0].buf.skill; const x = JSON.stringify({ ...a, events: 0 }), y = JSON.stringify({ ...b, events: 0 }); assert.equal(x, y, `${it} ${how} โลกเปลี่ยน`); assert.ok(!run(a, 40, () => calm).some(e => e.type === 'swing' && e.id === 0), `${it} ${how} โผล่ทีหลัง`); assert.ok(eb);
  }
});
test('ค้าง: จ่ายเพิ่มจากที่แตะ ไม่พอก็ยังได้ท่าแตะจนจบ', () => {
  for (const it of K) { const s = ITEMS[it].slots; if (!s.hold || !MOVES[s.skill]?.hold && s.skill !== 'gs') continue; const go = mp => { const w = stand(it, 'skill', mp); const ev = run(w, 40, i => ({ skill: i === 0, skillHeld: true })); return { w, sw: ev.filter(e => e.type === 'swing' && e.id === 0).map(e => e.move), dry: ev.filter(e => e.type === 'dry').length }; };
    const rich = go(5), tap = rules(it).cost?.[s.skill] ?? num(it, 'tap'), more = rules(it).cost?.[s.hold] ?? num(it, 'more'); if (!rich.sw.includes(s.hold)) continue; const poor = go(tap); if (more > 0) { assert.ok(!poor.sw.includes(s.hold), it); assert.equal(poor.sw[0], s.skill, it); } else assert.ok(poor.sw.includes(s.hold), it); }
});
test('หมัดเปล่า โดด กัน พุ่งตี และอัลติ ไม่ใช้ขีด แม้เหลือศูนย์', () => {
  for (const it of K) for (const q of [{ atk: 1 }, { atk: 1, run: 1, x: 1 }, { jump: 1 }, { guard: 1 }, { ult: 1 }, { atk: 1, guard: 1 }]) { const w = q.run ? stand(it, 'rskill', 0) : q.guard && q.atk ? stand(it, 'gskill', 0) : stand(it, 'skill', 0), f = w.f[0]; f.ult = 100; w.f[1].x = 6; w.f[1].z = 5; const seq = f.seq, st = f.st; const ev = run(w, 1, () => q); assert.ok(!ev.some(e => e.type === 'dry'), it); if (q.atk || q.ult) assert.ok(f.seq !== seq, `${it} ${JSON.stringify(q)}`); else assert.notEqual(f.st + st, 'idleidle'); }
});
test('หมัดเปล่าโดน กันได้ ปัดได้ เติมขีด   สกิลโดนไม่เติม   ไม่เกินเต็ม', () => {
  const near = w => { w.f[0].x = -.4; w.f[1].x = .4; w.f[1].face = -Math.PI / 2; w.f[0].face = Math.PI / 2; return w; };
  let w = near(mk('umb')); w.f[0].mp = 3 * PIP; run(w, 14, i => ({ atk: i === 0 })); assert.equal(w.f[0].mp, 3 * PIP + num('umb', 'hit') * PIP);
  w = near(mk('umb')); w.f[0].mp = 5 * PIP; run(w, 14, i => ({ atk: i === 0 })); assert.equal(w.f[0].mp, 5 * PIP);
  w = near(mk('umb')); w.f[0].mp = 4 * PIP; const e = run(w, 30, i => ({ skill: i === 0 })); assert.ok(e.some(x => x.type === 'hit')); assert.equal(w.f[0].mp, 4 * PIP - (rules('umb').cost?.us ?? num('umb', 'tap')) * PIP);
  w = near(mk('umb')); w.f[0].mp = w.f[1].mp = 3 * PIP; const g = run(w, 24, i => ({ atk: i === 14 }), () => ({ guard: true })); assert.ok(g.some(x => x.type === 'block')); assert.equal(w.f[1].mp, 3 * PIP + num('glove', 'block') * PIP); assert.equal(w.f[0].mp, 3 * PIP, 'ตีโดนการ์ดไม่ได้ขีด');
});
test('S.pip ให้ เอา และขโมย: ไม่เกินเต็ม ไม่ต่ำกว่าศูนย์ ไม่มีขีดงอก คนออกไปแล้วไม่ขยับ', () => {
  const w = mk('umb'), [a, b] = w.f; w.events = []; a.mp = 4.5 * PIP; b.mp = .4 * PIP; assert.equal(S.pip(w, a, 1), .5); assert.equal(a.mp, capOf(a) * PIP); assert.equal(S.pip(w, a, 1), 0); assert.equal(S.pip(w, b, -1), -.4); assert.equal(b.mp, 0); assert.equal(S.pip(w, b, -1), 0); assert.equal(w.events.filter(e => e.type === 'pip').length, 2); assert.equal(S.pips(w, a), 5);
  b.mp = .75 * PIP; a.mp = PIP; const sum = a.mp + b.mp; S.pip(w, a, -S.pip(w, b, -1)); assert.equal(a.mp + b.mp, sum); assert.equal(b.mp, 0); a.out = true; assert.equal(give(w, a, -1), 0);
});
test('ราคาที่แต่ละชิ้นเขียนไว้ต้องเป็นท่าที่มีจริง ไม่ติดลบ ไม่เกินเต็ม และไม่มีช่องแปลก', () => {
  for (const it of K) { const r = rules(it); for (const k of Object.keys(r)) assert.ok(k === 'cost' || k in MANA, `${it}.${k}`); for (const [id, n] of Object.entries(r.cost || {})) { assert.ok(MOVES[id], `${it} ${id}`); assert.ok(n >= 0 && n <= num(it, 'cap'), `${it} ${id}`); } assert.ok(num(it, 'start') <= num(it, 'cap') && num(it, 'soft') <= num(it, 'cap') && num(it, 'soft') >= num(it, 'combo'), it + ' ต้องเติมเองถึงท่าที่แพงสุดได้ ไม่งั้นติด'); }
});
// เล่นมั่วโดยขีดเป็นศูนย์ตลอด: ของที่หลุดไป (รองเท้า แตะ มีด ว่าว วิญญาณ ลำโพง) ต้องกลับมาใช้ท่าเดิมได้เสมอ
test('ขีดเป็นศูนย์ตลอด ของไม่หายถาวร: ทุกสภาพที่ปุ่มเปลี่ยนท่า กลับเป็นปกติได้', () => {
  let seed = 11; const R = () => (seed = seed * 48271 % 2147483647) / 2147483647;
  for (const it of K) for (let n = 0; n < 3; n++) {
    const w = createWorld({ items: [it, K[Math.floor(R() * K.length)]], practice: true, seed: 3 + n, mana: true }); let away = 0, worst = 0, c = {};
    for (let t = 0; t < 7000; t++) { const f = w.f[0], o = w.f[1]; if (t >= 1200) f.mp = Math.min(f.mp, 0); f.hp = o.hp = 100; // ช่วงแรกมีขีด ปล่อยของออกไปก่อน
      if (t % 7 === 0) { const a = R() * 6.3, mv = R() < .7 ? 1 : 0; c = { x: Math.sin(a) * mv, z: Math.cos(a) * mv, run: R() < .4, atk: R() < .3, skill: R() < .4, jump: R() < .1, guard: R() < .1, skillHeld: R() < .3 }; } else c = { ...c, atk: false, skill: false, jump: false };
      step(w, [{ ...NONE, ...c }, NONE]); const same = slotsOf(f).skill === ITEMS[it].slots.skill && slotsOf(f).atk === ITEMS[it].slots.atk || it === 'kite' && f.k.st === 'up' || it === 'fur' && !f.k.b; /* จันทร์ของผ้าคลุมมีสามรูปเท่ากันหมด เปลี่ยนด้วยหมัดฟรี ไม่ใช่ของหาย นับแค่ตอนเป็นสัตว์ */ away = t > 1200 && !same ? away + 1 : 0; worst = Math.max(worst, away); }
    assert.ok(worst < 3000, `${it} ค้างอยู่ในสภาพอื่น ${worst} tick`);
  }
});
test('บอตไม่กดเปล่ารัว และใช้สกิลอยู่', () => {
  for (const it of ['glove', 'umb', 'amp', 'cam']) { const w = createWorld({ items: [it, 'umb'], practice: true, seed: 9, mana: true }), b = [newBrain(), newBrain()]; let dry = 0, sk = 0; for (let t = 0; t < 3600; t++) { w.f[0].hp = w.f[1].hp = 100; for (const e of step(w, [0, 1].map(i => think(w, i, b[i], 'mid')))) { if (e.type === 'dry') dry++; if (e.type === 'swing' && MOVES[e.move].kind === 'skill') sk++; } } assert.ok(dry <= 8, `${it} ${dry}`); assert.ok(sk > 10, `${it} ${sk}`); }
});
test('ย้อนเวลา: เดินจากสำเนาตอนไหนก็ได้ผลเดิม 2 และ 4 คน ปุ่มผ่านการอัดแบบออนไลน์', () => {
  for (const items of [['amp', 'cam'], ['umb', 'glove'], ['comet', 'soul'], ['pan', 'mag', 'hook', 'ring'], ['cam', 'kite', 'seal', 'pool']]) {
    const w = createWorld({ items, seed: 21, mana: true }), c = items.map(newCrowd), b = items.map(newBrain), keep = [], qs = [], hs = []; let paid = 0;
    for (let t = 0; t < 2600 && w.phase !== 'over'; t++) { if (t % 90 === 0) keep.push([t, cloneWorld(w)]); const z = cloneWorld(w); z.seed = 1 + t * 48271; const q = items.map((_, i) => unpack(pack(items.length > 2 ? brawl(z, i, c[i], 'hard') : think(z, i, b[i], 'hard')))); qs.push(q); const m = w.f.map(f => f.mp); step(w, q); w.f.forEach((f, i) => { if (f.mp < m[i]) paid++; assert.ok(Number.isInteger(f.mp) && f.mp >= 0 && f.mp <= capOf(f) * PIP); }); hs.push(hashWorld(w)); }
    assert.ok(paid > 5); for (const [t, x] of keep) for (let k = t; k < Math.min(hs.length, t + 200); k++) { step(x, qs[k]); assert.equal(hashWorld(x), hs[k], `${items} ${t} ${k}`); }
    const y = cloneWorld(w); y.f[0].mp ^= 1; assert.notEqual(hashWorld(y), hashWorld(w), 'ขีดต้องอยู่ในลายนิ้วมือโลก');
  }
});
test('เปิดทุกโหมด: ไม่มีไฟล์ไหนในเกมสั่งเปิดปิดเอง ทุกโลกที่สร้างใหม่มีขีดเหมือนกันหมด', () => {
  assert.equal(createWorld().mana, 1); assert.ok(open({ n: 1, round: 1, items: ['glove', 'umb', 'amp'], wins: [0, 0, 0], ult: [0, 0, 0], dealt: [0, 0, 0] }).f.every(f => f.mp === num(f.item, 'start') * PIP)); assert.ok(createWorld({ law: ['ice'] }).mana); assert.ok(stage('glove', { gap: 2, vs: 'umb' }).f.every(f => f.mp === capOf(f) * PIP));
  const dir = new URL('../js/', import.meta.url); for (const f of readdirSync(dir).filter(f => f.endsWith('.js') && f !== 'sim.js')) assert.ok(!/\bmana: (true|false|!)/.test(readFileSync(new URL(f, dir), 'utf8')), f);
});
test('ออนไลน์: ขีดไปกับโลกทั้งใบที่ส่งมาซ่อม และตามเจ้าของเมื่อสลับมุมมอง   ขีดปลอมไม่รับ', () => {
  const w = createWorld({ items: ['umb', 'cam'], seed: 4 }), b = [newBrain(), newBrain()]; for (let t = 0; t < 700; t++) step(w, [0, 1].map(i => think(w, i, b[i], 'hard'))); w.f[0].mp = 777; w.f[1].mp = 1234; w.f[1].pl = 1;
  const r = readState(stateText(w)); assert.equal(hashWorld(r), hashWorld({ ...w, events: [] })); assert.deepEqual(r.f.map(f => [f.mp, f.pl]), w.f.map(f => [f.mp, f.pl])); assert.deepEqual(flipWorld(w).f.map(f => f.mp), [1234, 777]);
  for (const v of [-1, 1.5, 99999, null, 'x']) { const z = cloneWorld(w); z.f[1].mp = v; assert.equal(readState(stateText(z)), null, String(v)); } const old = cloneWorld(w); delete old.mana; for (const f of old.f) { delete f.mp; delete f.pl; } assert.equal(readState(stateText(old)), null, 'โลกของรุ่นก่อน');
  const p = open({ n: 1, round: 1, items: ['glove', 'umb', 'amp', 'cam'], wins: [0, 0, 0, 0], ult: [0, 0, 0, 0], dealt: [0, 0, 0, 0] }); p.f.forEach((f, i) => { f.mp = i + 1; }); assert.equal(turnWorld(p, 2).f[0].mp, 3);
});
