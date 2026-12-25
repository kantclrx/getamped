import test from 'node:test'; import { bite } from '../js/pace.js';
import assert from 'node:assert/strict';
import { createWorld, step, nextRound, matchOver, NONE, MOVES, ITEMS, ARENA } from '../js/sim.js';
import { think, newBrain } from '../js/bot.js';
import { SLOTS, BEAT } from '../js/moves.js';
const mk = (items = ['glove', 'glove'], gap = 1.6) => { const w = createWorld({ items }); w.phase = 'fight'; w.pt = 0; w.f[0].x = -gap / 2; w.f[1].x = gap / 2; w.f[0].z = w.f[1].z = 0; w.f[0].face = Math.PI / 2; w.f[1].face = -Math.PI / 2; return w; };
const run = (w, n, a = () => ({}), b = () => ({})) => { const ev = []; for (let i = 0; i < n; i++) { ev.push(...step(w, [{ ...NONE, ...a(i, w.f[0]) }, { ...NONE, ...b(i, w.f[1]) }]).map(e => ({ ...e, tick: w.tick }))); } return ev; };
const at = (n, o) => i => i === n ? o : {};
const hits = (ev, id = 0) => ev.filter(e => e.type === 'hit' && e.id === id).map(e => e.move);

for (const item of Object.keys(ITEMS)) test(`${item}: ตีรัวออกครบทั้งชุดและโดนหมด`, () => {
  const ev = run(mk([item, 'glove']), 150, i => ({ atk: i % 7 === 0 && i < 70 })), want = []; for (let k = ITEMS[item].slots.atk; k; k = MOVES[k].chain) want.push(k);
  assert.deepEqual(hits(ev).slice(0, want.length), want); assert.ok(want.length >= 2);
});
for (const item of Object.keys(ITEMS)) test(`${item}: ทุกวิธีกดออกท่าตรงตาราง`, () => {
  const S = ITEMS[item].slots, how = {
    atk: at(0, { atk: true }), skill: at(0, { skill: true }), dash: i => ({ x: 1, run: true, atk: i === 25 }), rskill: i => ({ x: 1, run: true, skill: i === 25 }),
    jatk: i => ({ jump: i === 0, atk: i === 10 }), jskill: i => ({ jump: i === 0, skill: i === 10 }), gatk: i => ({ guard: i < 6, atk: i === 5 }), gskill: i => ({ guard: i < 6, skill: i === 5 }), ult: at(0, { ult: true }),
  };
  for (const [slot] of SLOTS) {
    if (slot === 'hold') continue; const w = mk([item, 'glove'], 8); if (['dash', 'rskill'].includes(slot)) w.f[0].x = -7; w.f[0].ult = 100;
    if (S[slot] === 'loong_r') { assert.equal(run(mk([item, 'glove'], 8), 40, how[slot]).find(e => e.type === 'swing').move, 'loong_s'); w.f[0].k.ln = { x: [-6, -3], z: [0, 0], g: 99, t: 0 }; } // ไถลไปบนเส้นต้องมีเส้นก่อน ยังไม่มีเส้น = วาดเส้น
    assert.equal(run(w, 40, how[slot]).find(e => e.type === 'swing')?.move, S[slot], slot);
  }
});
test('ไม่มีท่าไหนค้าง: ทุกท่ากลับมายืนได้เองภายใน 2 วินาที ทั้งตอนโดนและตอนพลาด', () => {
  for (const item of Object.keys(ITEMS)) for (const gap of [1.5, 9]) for (const [slot, id] of Object.entries(ITEMS[item].slots)) { if (id === 'uu') continue; // พายุดูดเจ้าของด้วยโดยตั้งใจ
   
    const w = mk([item, 'glove'], gap); w.f[0].ult = 100; w.f[0].x += gap > 5 ? 2 : 0; const k = { jatk: i => ({ jump: i === 0, atk: i === 10 }), jskill: i => ({ jump: i === 0, skill: i === 10 }), gatk: i => ({ guard: i < 3, atk: i === 2 }), gskill: i => ({ guard: i < 3, skill: i === 2 }), ult: at(0, { ult: true }), dash: i => ({ x: .9, run: i < 21, atk: i === 20 }), rskill: i => ({ x: i < 21 ? .9 : 0, run: i < 21, skill: i === 20 }) }[slot] || at(0, { [slot === 'atk' ? 'atk' : 'skill']: true });
    if (w.f[0].x < -4 && slot === 'ult') w.f[0].x = -3; let free = -1; run(w, 170, (i, f) => { if (i > 25 && free < 0 && ['idle', 'walk'].includes(f.st)) free = i; return i < 25 ? k(i) : {}; }); assert.ok(free > 0 && free < 145, `${item} ${slot} ${id} ${free} ${w.f[0].st}`);
  }
});
test('กันแล้วลากไปกดตีภายหลังเล็กน้อยก็ยังนับเป็นกัน+ตี', () => { assert.equal(run(mk(['glove', 'glove'], 6), 30, i => ({ guard: i < 5, atk: i === 10 })).find(e => e.type === 'swing').move, 'gp'); });
test('กฎแก้ทาง 1: ตีเร็วขัดสกิล', () => { const ev = run(mk(), 60, at(4, { atk: true }), at(0, { skill: true })); assert.equal(hits(ev, 0)[0], 'g1'); assert.equal(hits(ev, 1).length, 0); });
test('กฎแก้ทาง 2: สกิลทำลายกัน', () => { const w = mk(), ev = run(w, 40, at(0, { skill: true }), () => ({ guard: true })); assert.ok(ev.some(e => e.type === 'break')); assert.ok(w.f[1].hp < 100); });
test('กฎแก้ทาง 3: กันตีเร็วได้ แล้วสวนโดนแน่', () => { const w = mk(), ev = run(w, 60, at(0, { atk: true }), (i, f) => ({ guard: i < 12, atk: i === 11 })); assert.ok(ev.some(e => e.type === 'block')); assert.equal(w.f[1].hp, 100); assert.deepEqual(hits(ev, 1), ['gp2']); });
test('กันลมแล้วเสียจังหวะ', () => { const w = mk(['glove', 'glove'], 6); run(w, 20, i => ({ guard: i < 4 })); assert.equal(w.f[0].st, 'lower'); });
for (const [item, move] of [['glove', 'gq2'], ['umb', 'bq2']]) test(`${item}: กัน+สกิล สวนท่าหนักได้`, () => { const w = mk([item, 'glove']), ev = run(w, 70, i => ({ guard: i >= 12 && i < 15, skill: i === 14 }), at(0, { skill: true })); assert.ok(ev.some(e => e.type === 'parry')); assert.deepEqual(hits(ev, 0), [move]); assert.equal(w.f[0].hp, 100); });
test('หมัดฉีกมิติสลับที่กัน', () => { const w = mk(), ev = run(w, 40, at(0, { skill: true })); assert.ok(ev.some(e => e.type === 'swap')); assert.ok(w.f[0].x > w.f[1].x); });
test('ติดตรา 4 วินาที แล้วสกิลค้างสลับที่จากไกลได้ ถ้าไม่มีตราไม่ได้', () => {
  const w = mk(); w.f[1].mark = 240; w.f[1].markBy = 0; w.f[0].x = -6; w.f[1].x = 5; const ev = run(w, 50, i => ({ skill: i === 0, skillHeld: i < 20 })); assert.ok(ev.some(e => e.type === 'swap')); assert.ok(w.f[0].x > 3 && w.f[1].x < -3);
  assert.ok(!run(mk(['glove', 'glove'], 10), 50, i => ({ skill: i === 0, skillHeld: true })).some(e => e.type === 'swap'));
  const m = mk(); run(m, 60, i => ({ atk: i % 7 === 0 && i < 40 })); assert.ok(m.f[1].mark > 150 && m.f[1].markBy === 0);
});
test('ร่มกันครบ 3 ครั้ง สกิลถัดไปเป่ารอบตัว แล้วกลับเป็นปกติ', () => { const w = mk(['umb', 'glove']); w.f[0].charge = 2; w.f[0].guardT = 0; const e1 = run(w, 30, i => ({ guard: i < 16 }), at(2, { atk: true })); assert.ok(e1.some(e => e.type === 'charged')); run(w, 40); assert.equal(run(w, 40, at(0, { skill: true })).find(e => e.type === 'swing').move, 'uS'); assert.equal(w.f[0].charge, 0); });
test('ร่มเป่าคนข้างหน้าถอยเกือบ 2 เมตร ยิ่งเจ็บยิ่งไกล แต่ไม่โดนคนข้างหลัง', () => { const w = mk(['umb', 'glove'], 2.4), x = w.f[1].x; run(w, 60, at(0, { skill: true })); assert.ok(w.f[1].x > x + 1.8); const q = mk(['umb', 'glove'], 2.4); q.f[1].hp = 25; run(q, 60, at(0, { skill: true })); assert.ok(q.f[1].x > x + 3); });
test('ตกฉาก: ครั้งแรกคว้าขอบได้ ครั้งที่สองตกรอบ', () => {
  const w = mk(); w.f[1].x = 9.4; const ev = run(w, 120); assert.ok(ev.some(e => e.type === 'grab')); assert.ok(!w.f[1].out); assert.ok(Math.hypot(w.f[1].x, w.f[1].z) < ARENA);
  w.f[1].x = 9.4; w.f[1].y = 0; const e2 = run(w, 120); assert.ok(e2.some(e => e.type === 'out' && e.how === 'fall')); assert.equal(w.wins[0], 1);
});
test('เดินไม่ตกฉาก แต่วิ่งตกได้', () => { const a = mk(); run(a, 300, () => ({ x: -1 })); assert.equal(a.f[0].ledge, 0); const b = mk(); run(b, 200, () => ({ x: -1, run: true })); assert.equal(b.f[0].ledge, 1); });
test('ประตูมิติ: เดินทะลุได้ และต่อยทะลุไปโดนอีกฝั่ง', () => {
  const w = mk(['glove', 'glove'], 5); w.f[0].ult = 100; run(w, 60, at(0, { ult: true })); assert.ok(w.gates); const ev = run(w, 60, () => ({ x: 1 })); assert.ok(ev.some(e => e.type === 'port'));
  const p = mk(['glove', 'glove'], 9); p.gates = { t: 0, len: 480, by: 0, a: [-3.4, 0], b: [3.4, 0], face: 0 }; assert.equal(hits(run(p, 30, at(0, { atk: true }))).length, 1);
});
test('พายุดูดทุกคนรวมเจ้าของ แต่วิ่งหนีพ้น', () => { const w = mk(['umb', 'glove'], 6); w.f[0].ult = 100; const ev = run(w, 330, at(0, { ult: true }), (i, f) => i > 25 ? ({ x: 1, run: f.x < 6 }) : {}); assert.ok(ev.some(e => e.zone && e.to === 0)); assert.ok(!ev.some(e => e.zone && e.to === 1)); });
test('พายุตัวเอง: ปลิวเหมือนเดิม แต่เจ็บ 4 และไม่น็อกตัวเอง คนอื่นโดน 10', () => { for (const hp of [100, 3]) { const w = mk(['umb', 'glove'], 6); w.f[0].ult = 100; w.f[0].hp = hp; const e = run(w, 330, at(0, { ult: true })).filter(e => e.zone), me = e.filter(e => e.to === 0), you = e.filter(e => e.to === 1); assert.ok(me.length && you.length); assert.ok(me.every(e => e.dmg === 4 && !e.ko)); assert.ok(you.every(e => e.dmg === 10)); } });
test('คอมโบถูกตัดที่ 4 ฮิต', () => { const w = mk(); w.f[1].hp = 1e4; const ev = run(w, 900, (i, f) => ({ atk: i % 5 === 0, skill: i % 31 === 0, x: Math.sign(w.f[1].x - f.x) * .5, z: Math.sign(w.f[1].z - f.z) * .3 })); assert.ok(Math.max(...ev.filter(e => e.type === 'hit').map(e => e.combo)) <= 4); });
test('ปุ่มที่กดกลางภาพหยุดไม่หาย', () => { const w = mk(); let p = false; const ev = run(w, 60, (i, f) => { const n = f.stop > 0 && !p; if (n) p = true; return { atk: i === 0 || n }; }); assert.ok(p); assert.deepEqual(hits(ev).slice(0, 2), ['g1', 'g2']); });
test('เสียการบังคับไม่เกินราว 1 วินาทีต่อท่า (ไม่นับตอนล้ม)', () => { for (const m of Object.values(MOVES)) assert.ok((m.stun || 0) <= 60, m.id); });


/* ---------- ลำโพง ---------- */
const amp = (gap = 5, foe = 'glove') => mk(['amp', foe], gap);
test('ยิงเบส: โดนจากไกล 5 เมตร กันได้ และกระโดดข้ามได้', () => {
  assert.deepEqual(hits(run(amp(), 80, at(0, { skill: true }))), ['ss']);
  const g = amp(), e = run(g, 80, at(0, { skill: true }), () => ({ guard: true })); assert.ok(e.some(x => x.type === 'block')); assert.equal(g.f[1].hp, 100);
  const j = amp(); run(j, 80, at(0, { skill: true }), at(20, { jump: true })); assert.equal(j.f[1].hp, 100);
});
test('คลื่นเบสทุกระยะต้องมีช่วงให้กระโดดหลบอย่างน้อย 15 เฟรม', () => { for (const held of [false, true]) for (const gap of [2.5, 3.5, 5, 6.5]) { let ok = 0; for (let j = 0; j < 80; j++) { const w = amp(gap); run(w, 110, i => ({ skill: i === 0, skillHeld: held && i < 20 }), at(j, { jump: true })); if (w.f[1].hp === 100) ok++; } assert.ok(ok >= 15 && ok < 80, `${held} ${gap} ${ok}`); } });
test('อัดเบส: กดสกิลค้าง ทำลายกัน แต่ช้าพอให้เห็นก่อนเกิน 0.7 วินาที', () => { const w = amp(), ev = run(w, 120, i => ({ skill: i === 0, skillHeld: i < 20 }), () => ({ guard: true })); assert.ok(ev.some(e => e.type === 'break')); assert.ok(ev.find(e => e.type === 'shot').tick > 42); });
test('แก้ทางด้วยชุดเริ่มต้น: ร่มหมุนสะท้อนคลื่นกลับไปโดนคนยิง', () => { for (const held of [false, true]) { const w = amp(5, 'umb'), ev = run(w, 200, i => ({ skill: i === 0, skillHeld: held && i < 20 }), (i, f) => { const s = w.shots[0]; return s && s.by === 0 && f.x - s.x < 1.6 && f.x > s.x ? { guard: true, atk: true } : {}; }); assert.ok(ev.some(e => e.type === 'reflect')); assert.equal(w.f[1].hp, 100); assert.ok(w.f[0].hp < 100); } });
test('ทิ้งลำโพง: กระแทกตามจังหวะ ยืนอยู่โดน กระโดดตรงจังหวะไม่โดน เจ้าของไม่โดน', () => {
  const drop = () => { const w = amp(8); w.f[0].box = { st: 'set', t: 0, x: 3, y: 0, z: 0, vx: 0, vy: 0, vz: 0, hot: 1, hits: [] }; return w; };
  const a = drop(), ea = run(a, BEAT + 5); assert.deepEqual(hits(ea), ['sz']); assert.equal(a.f[0].hp, 100);
  const b = drop(); run(b, BEAT * 5 + 60, () => ({}), i => ({ jump: i < 236 && i % BEAT === BEAT - 10 })); assert.equal(b.f[1].hp, 100); assert.equal(b.f[0].box, null);
});
test('ลำโพงในสนาม: มือเปล่าใช้หมัดเปล่า เรียกกลับแล้วชนคนที่ขวางทาง', () => {
  const w = amp(3); w.f[0].x = -4; w.f[1].x = 0; const e = run(w, 100, i => ({ x: i < 24 ? 1 : 0, run: i < 24, skill: i === 23 })); assert.ok(e.some(x => x.type === 'boxset')); assert.ok(w.f[0].box);
  const q = amp(3); q.f[0].box = { st: 'set', t: 10, x: 4, y: 0, z: 0, vx: 0, vy: 0, vz: 0, hot: 1, hits: [] }; const ev = run(q, 60, at(0, { skill: true })); assert.equal(ev.find(x => x.type === 'swing').move, 'sr'); assert.ok(hits(ev).includes('sr')); assert.equal(q.f[0].box, null);
});
test('ตีลำโพงที่วางอยู่ มันกระเด็นกลับไปหาเจ้าของ', () => { const w = amp(9); w.f[0].box = { st: 'set', t: 0, x: 3.4, y: 0, z: 0, vx: 0, vy: 0, vz: 0, hot: 1, hits: [] }; const ev = run(w, 80, () => ({}), at(2, { atk: true })); assert.ok(ev.some(e => e.type === 'boxhit')); assert.equal(w.f[0].box, null); assert.equal(w.f[1].hp, 100); });
test('คอนเสิร์ต: 4 จังหวะ โดดทันทุกครั้งไม่โดนเลย', () => { const go = b => { const w = amp(6); w.f[0].ult = 100; let n = 0; const ev = run(w, 260, at(0, { ult: true }), () => ({ jump: b && w.beat && w.beat.t % BEAT === BEAT - 10 })); assert.equal(ev.filter(e => e.type === 'beat').length, 4); return w.f[1].hp; }; assert.equal(go(true), 100); assert.ok(go(false) < 100); });

/* ---------- ปุ่มสองปุ่มบนมือถือ ---------- */
for (const gap of [6, 10, 14, 18]) test(`แตะกันแล้วยกนิ้วไปแตะตีในอีก ${Math.round(gap / .06)} ms ยังออกท่าสวน`, () => { assert.equal(run(mk(['glove', 'glove'], 6), 40, i => ({ guard: i < 3, atk: i === 3 + gap })).find(e => e.type === 'swing').move, 'gp'); });
test('ผ่อนจอยก่อนกดปุ่มไม่เกิน 0.1 วินาที ยังออกท่าวิ่ง', () => { for (const [k, m] of [['atk', 'dash'], ['skill', 'gr']]) { const w = mk(['glove', 'glove'], 14); w.f[0].x = -7; assert.equal(run(w, 60, i => ({ x: i < 25 ? 1 : 0, run: i < 25, [k]: i === 30 })).find(e => e.type === 'swing').move, m); } });

export function match(items, lv, seed) {
  const w = createWorld({ items, seed }), b = [newBrain(), newBrain()], st = { t: 0, falls: 0, ko: 0, used: {}, parry: 0, block: 0, len: [] };
  for (; st.t < 60 * 60 * 8; st.t++) {
    for (const e of step(w, [think(w, 0, b[0], lv[0]), think(w, 1, b[1], lv[1])])) { if (e.type === 'out') e.how === 'ko' ? st.ko++ : st.falls++; if (e.type === 'swing') st.used[e.move] = (st.used[e.move] || 0) + 1; if (e.type === 'parry') st.parry++; if (e.type === 'block') st.block++; if (e.type === 'round') st.len.push(w.time / 60); }
    for (const f of w.f) for (const k of ['x', 'y', 'z', 'vx', 'vy', 'vz', 'face', 'hp', 'ult']) if (!Number.isFinite(f[k])) throw Error(k);
    if (w.phase === 'over' && w.pt > 60) { if (matchOver(w)) break; nextRound(w, items); }
  }
  return { ...st, wins: w.wins, done: matchOver(w) };
}
test('บอตสู้บอต 40 ตาจบทุกตา และผลซ้ำได้จาก seed เดิม', () => { for (let s = 1; s <= 40; s++) assert.ok(match([['glove', 'umb'], ['amp', 'glove'], ['umb', 'amp'], ['amp', 'amp']][s % 4], ['mid', 'mid'], s * 77).done, 'seed ' + s); assert.deepEqual(match(['amp', 'umb'], ['mid', 'hard'], 5), match(['amp', 'umb'], ['mid', 'hard'], 5)); });

/* ---------- กล้องหยุดเงา ---------- */
const cam = (gap = 5, foe = 'glove') => mk(['cam', foe], gap), snap = i => ({ skill: i === 0 });
test('แฟลช: โดนจากไกล 5 เมตรแล้วเงาค้าง กันได้ กระโดดพ้น และเสียฟิล์ม 1 ใบทุกครั้ง', () => {
  const w = cam(); assert.deepEqual(hits(run(w, 60, snap)), ['cs']); assert.ok(w.f[1].shade); assert.equal(w.f[0].film, 2);
  const g = cam(); run(g, 60, snap, () => ({ guard: true })); assert.equal(g.f[1].hp, 100); assert.equal(g.f[1].shade, null); assert.equal(g.f[0].film, 2);
});
test('แฟลชทุกระยะต้องมีช่วงให้กระโดดหลบอย่างน้อย 15 เฟรม และวิ่งเฉียงหลังเห็นไฟล็อกก็พ้น', () => {
  for (const gap of [2.5, 4, 6]) { let ok = 0; for (let j = 0; j < 40; j++) { const w = cam(gap); run(w, 60, snap, at(j, { jump: true })); if (w.f[1].hp === 100) ok++; } assert.ok(ok >= 15 && ok < 40, `${gap} ${ok}`); }
  const w = cam(4); run(w, 60, snap, i => i > 6 ? { z: 1, run: true } : {}); assert.equal(w.f[1].hp, 100);
});
test('ดึงกลับเข้าเงา: เจ้าตัวโผล่ที่เงา ถ้ากันอยู่จะไม่เสียจังหวะ ถ้าไม่มีเงาจะได้แฟลชธรรมดา', () => {
  for (const guard of [false, true]) { const w = cam(8); w.f[1].shade = { x: -2, z: 0, face: 0, t: 0, len: 240, by: 0, arm: 1, hot: 0 }; const ev = run(w, 34, i => ({ skill: i === 0, skillHeld: true }), () => ({ guard })); assert.ok(ev.some(e => e.type === 'pull')); assert.ok(Math.abs(w.f[1].x + 2) < .6); assert.equal(w.f[1].st, guard ? 'guard' : 'hurt'); }
  assert.ok(!run(cam(8), 50, i => ({ skill: i === 0, skillHeld: true })).some(e => e.move === 'ch'));
});
test('ล้างเงาเองได้ด้วยการออกห่างแล้วกลับมาแตะ', () => { const w = cam(6); w.f[1].shade = { x: 3, z: 0, face: 0, t: 0, len: 400, by: 0, arm: 0, hot: 0 }; const ev = run(w, 120, () => ({}), i => ({ z: i < 40 ? 1 : -1 })); assert.ok(ev.some(e => e.type === 'wash')); assert.equal(w.f[1].shade, null); });
test('ฟิล์มหมดแล้วต้องเปลี่ยนฟิล์ม ระหว่างนั้นโดนตีได้', () => { const w = cam(9); w.f[0].film = 0; const ev = run(w, 60, snap); assert.ok(ev.some(e => e.type === 'reload')); assert.ok(!ev.some(e => e.type === 'flash')); assert.equal(w.f[0].film, 3); const h = cam(1.5); h.f[0].film = 0; run(h, 40, snap, at(10, { atk: true })); assert.equal(h.f[0].film, 0); });
test('ป้ายหลอก: ใครตีหรือเดินชนโดนแฟลช เจ้าของไม่โดน ปล่อยไว้ก็หายเอง', () => {
  const set = () => { const w = cam(8); w.f[0].cut = { x: 2.6, z: 0, face: 0, t: 0 }; return w; };
  const a = set(); assert.ok(run(a, 60, () => ({}), at(20, { atk: true })).some(e => e.type === 'boom')); assert.ok(a.f[1].hp < 100);
  const b = set(); assert.ok(run(b, 80, () => ({}), () => ({ x: -1 })).some(e => e.type === 'boom'));
  const c = set(); run(c, 220); assert.equal(c.f[0].cut, null); assert.equal(c.f[1].hp, 100);
  const d = set(); assert.ok(!run(d, 100, i => ({ x: 1 }), () => ({ z: 1 })).some(e => e.type === 'boom'));
});
test('ป้ายหลอกบังได้เฉพาะตอนขวางอยู่หน้าเจ้าของ ป้ายที่อยู่ข้างหลังไม่ช่วย', () => {
  const go = (me, sign) => { const w = cam(8); Object.assign(w.f[0], { x: me, z: 0, cut: { x: sign, z: 0, face: 0, t: 20 } }); Object.assign(w.f[1], { x: 0, z: 0, face: Math.atan2(me, 0) }); const ev = run(w, 30, () => ({}), at(0, { atk: true })); return { boom: ev.some(e => e.type === 'boom'), hurt: 100 - w.f[0].hp }; };
  const back = go(1.1, 1.6), front = go(1.6, 1.0); assert.ok(!back.boom && back.hurt > 0, JSON.stringify(back)); assert.ok(front.boom, JSON.stringify(front));
});
test('ทิ้งป้ายหลอกรัวๆ อย่างเดียวชนะบอตไม่ได้: บอตเห็นซ้ำแล้วเลิกรอปัด เข้าไปตีเลย', () => {
  let win = 0; for (const foe of ['hook', 'umb', 'kite']) for (let s = 1; s <= 5; s++) { const items = ['cam', foe], w = createWorld({ items, seed: s * 77 }), b = newBrain();
    for (let t = 0; t < 30000; t++) { const f = w.f[0], o = w.f[1], dx = o.x - f.x, dz = o.z - f.z, d = Math.hypot(dx, dz) || 1; step(w, [{ ...NONE, x: dx / d, z: dz / d, run: true, skill: f.st === 'run' && d < 4 }, think(w, 1, b, 'hard')]); if (w.phase === 'over' && w.pt > 30) { if (matchOver(w)) break; nextRound(w, items); } }
    if (w.wins[0] > w.wins[1]) win++; } assert.ok(win <= 3, `ชนะ ${win} จาก 15`);
});
test('แก้ทางด้วยชุดเริ่มต้น: ร่มหมุนสะท้อนแฟลชใส่คนถ่าย', () => { const w = cam(4, 'umb'), ev = run(w, 60, snap, i => ({ guard: i === 14, atk: i === 14 })); assert.ok(ev.some(e => e.type === 'reflect')); assert.ok(w.f[0].hp < 100); assert.equal(w.f[1].hp, 100); });
test('ภาพหมู่: ไม่ทำอะไรโดนแน่ กลับมาแตะเงาทันแล้วไม่โดน', () => {
  const go = b => { const w = cam(8); w.f[0].ult = 100; run(w, 200, at(0, { ult: true }), b); return 100 - (100 - w.f[1].hp) / bite(w); };
  assert.ok(go(() => ({ z: .5 })) <= 80); assert.equal(go(i => i < 29 ? {} : ({ z: i < 80 ? 1 : -1 })), 100);
});

// กดปุ่มเดียวซ้ำ ต้องไม่มีท่าไหนล็อกคนโดนไว้จนครบเพดานคอมโบ
for (const [item, from] of [['soul', 'soul_r'], ['amp', 'st']]) test(`${item}: วิ่งแล้วสกิลซ้ำๆ ต่อเองได้ไม่เกินสองที`, () => {
  const w = mk([item, 'glove'], 3); w.practice = true; let best = 0;
  for (let i = 0; i < 400; i++) { const f = w.f[0], o = w.f[1], dx = o.x - f.x, dz = o.z - f.z, d = Math.hypot(dx, dz) || 1, go = { ...NONE, x: dx / d, z: dz / d, run: true }; step(w, [f.st === 'run' && d < 4 ? { ...go, skill: true } : go, NONE]); best = Math.max(best, o.combo); if (Math.hypot(o.x, o.z) > 6) { o.x = o.z = 0; f.x = -3; f.z = 0; } }
  assert.ok(MOVES[from]); assert.ok(best >= 1 && best <= 2, `${best}`);
});
test('บอทจับทางคนกดท่าเดิมซ้ำ: ปัดรัวๆ ชนะบอทกลางไม่ได้บ่อย', () => {
  let win = 0; const N = 24; for (let s = 1; s <= N; s++) { const w = createWorld({ items: ['glove', 'glove'], seed: s * 313 }), b = newBrain(); for (let t = 0; t < 5400 && w.phase !== 'over'; t++) step(w, [{ ...NONE, ...(['idle', 'walk'].includes(w.f[0].st) ? { guard: true, atk: true } : {}) }, think(w, 1, b, 'mid')]); if (w.winner === 0) win++; }
  assert.ok(win <= N * .3, `${win}/${N}`);
});
test('บอทเลิกกันค้างเมื่อเห็นว่าเบสอัดเต็มลำกำลังมา: กดค้างอย่างเดียวชนะบอทกลางไม่ได้บ่อย', () => {
  let win = 0; const N = 24; for (let s = 1; s <= N; s++) { const w = createWorld({ items: ['amp', 'umb'], seed: s * 313 }), b = newBrain(); for (let t = 0; t < 5400 && w.phase !== 'over'; t++) step(w, [{ ...NONE, skill: ['idle', 'walk'].includes(w.f[0].st), skillHeld: true }, think(w, 1, b, 'mid')]); if (w.winner === 0) win++; }
  assert.ok(win <= N * .3, `${win}/${N}`);
});
test('มือใหม่เดินเข้าหาแล้วรัวตีเบา ชนะบอทง่ายได้เกินครึ่ง', async () => {
  const { beginner } = await import('../tools/masher.mjs'); let win = 0, n = 0;
  for (const it of ['glove', 'umb', 'amp', 'cam']) for (let s = 1; s <= 10; s++) { const w = createWorld({ items: [it, 'umb'], seed: s * 613 }), p = beginner('atk', s), b = newBrain(); for (let t = 0; t < 5400 && w.phase !== 'over'; t++) step(w, [p(w), think(w, 1, b, 'easy')]); n++; if (w.winner === 0) win++; }
  assert.ok(win >= n * .5, `${win}/${n}`);
});
