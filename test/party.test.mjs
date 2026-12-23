// ตะลุมบอนออนไลน์: node --test test/party.test.mjs   เน็ตจำลอง นาฬิกาจำลอง
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { hall, agree } from './lib/party.mjs'; import { open, readCard, turnWorld, turnEvent, seatsFrom, WHO } from '../js/party.js';
import { hashWorld, unpack, pack } from '../js/net.js'; import { step, ITEMS } from '../js/sim.js'; import { brawl, newCrowd } from '../js/crowd.js';
const all = (H, n) => () => H.live().every(p => p.ends.some(e => e[0] >= n)), MAX = 260000, say = (H, t) => { const s = H.ends.filter(e => e.st.rtt || 1).map(e => e.st); t.diagnostic(`ปุ่มที่ถูกปิดบัญชีก่อนมาถึง ${(100 * Math.max(...H.P.map(p => p.lost / Math.max(1, p.all)))).toFixed(1)}%  ย้อน p95 สูงสุด ${Math.max(...s.map(x => x.p95))} tick  หยุดรอ ${Math.max(...s.map(x => x.stallTicks))} tick  เพี้ยน ${Math.max(...s.map(x => x.drift))}  ข้อความยาวสุด ${H.msg}`); };
const begin = o => { const H = hall({ rounds: 1, ...o }); H.lobby(); assert.equal(H.host().length, 1, 'ต้องมีเจ้าห้องคนเดียว'); assert.ok(H.go()); return H; };
const clean = (H, max = 0) => { for (const e of H.ends) assert.ok(e.st.drift <= max, `${e.id} เพี้ยน ${e.st.drift}`); assert.ok(H.msg <= 4096, `ข้อความยาว ${H.msg}`); };

for (const [rtt, o] of [[85, {}], [160, {}], [250, {}], [85, { jitter: 25, loss: .1, order: false }], [160, { jitter: 30, loss: .2, order: false }], [250, { jitter: 40, loss: .1, order: false }]]) for (const n of [2, 3, 4])
  test(`${n} คน ไปกลับ ${rtt} ms${o.loss ? ` แกว่ง ${o.jitter} หาย ${o.loss * 100}% สลับลำดับ` : ''}`, t => { const H = begin({ n, delay: rtt / 4, seed: rtt + n, rounds: 2, size: n < 4 ? 3 : 4, ...o }); assert.ok(H.run(MAX, all(H, 2)), 'ไม่จบ'); for (const p of H.P) assert.ok(p.lost <= p.all * .02, `${p.id} ปุ่มหาย ${p.lost}/${p.all}`); assert.equal(agree(H, assert).get(2).length, n); clean(H); say(H, t); });

test('คนหนึ่งเน็ตแย่ (ช้า 400 ms สะดุดเป็นช่วง) อีกสามคนไม่หยุดรอ', t => {
  const H = begin({ n: 4, seed: 5, links: { 3: { delay: 180, jitter: 60 } } }), bad = H.P[3]; let k = 0; const kick = setIntervalLike(H, 1800, () => { bad.stall = H.t + 400; k++; });
  assert.ok(H.run(MAX, () => (kick(), all(H, 1)()))); agree(H, assert); clean(H); assert.ok(k > 5); assert.ok(bad.lost > 0); for (const p of H.P.slice(0, 3)) assert.equal(p.lost, 0); for (const e of H.ends.filter(e => e.id !== 'p3')) assert.equal(e.st.stallTicks, 0, `${e.id} หยุดรอ`); say(H, t);
});
function setIntervalLike(H, ms, f) { let at = H.t + ms; return () => { if (H.t >= at) { at += ms; f(); } }; }

// ออกทุกช่วงของยก ทั้งคนธรรมดาและเจ้าห้อง
for (const who of [0, 2]) for (const at of [50, 900, 1300, 4000, 12000, 'จบยก']) test(`${who ? 'คนหนึ่ง' : 'เจ้าห้อง'}ปิดเกมตอน ${at}`, () => {
  const H = begin({ n: 4, seed: 40 + who + (at | 0), rounds: 2 }); if (at === 'จบยก') assert.ok(H.run(MAX, () => H.P.some(p => p.d.done))); else H.run(at); H.leave(H.P[who]);
  assert.ok(H.run(MAX, all(H, 2)), JSON.stringify(H.live().map(p => [p.d.n, p.d.lead, p.d.ep, p.d.book?.cur, p.d.book?.fc]))); assert.equal(agree(H, assert).get(2).length, 3); assert.equal(H.host().length, 1); clean(H);
});
test('ออกสองคนพร้อมกันรวมเจ้าห้อง', () => { const H = begin({ n: 4, seed: 9 }); H.run(5000); H.leave(H.P[0]); H.leave(H.P[1]); assert.ok(H.run(MAX, all(H, 1))); agree(H, assert); clean(H); assert.deepEqual(H.host(), ['p2']); });
test('เจ้าห้องล็อกจอ 6 วินาที: คนถัดไปรับช่วง กลับมาแล้วเล่นต่อในห้องเดิม', () => { const H = begin({ n: 3, seed: 12, rounds: 2 }); H.run(6000); H.hide(H.P[0], true); H.run(6000); assert.deepEqual(H.P.slice(1).filter(p => p.d.host).map(p => p.id), ['p1']); H.hide(H.P[0], false); H.P[0].next = H.t; assert.ok(H.run(MAX, all(H, 2))); assert.equal(H.host().length, 1); agree(H, assert); clean(H); });
test('เจ้าห้องเน็ตหลุดเงียบๆ 5 วินาที แล้วกลับมา', () => { const H = begin({ n: 4, seed: 13, rounds: 2 }); H.run(5000); H.cut(H.P[0], true); H.run(5000); H.cut(H.P[0], false); assert.ok(H.run(MAX, all(H, 2))); assert.equal(H.host().length, 1); agree(H, assert); clean(H); });
test('ตัวส่งต่อรีสตาร์ต ทุกคนหลุดพร้อมกัน 1.5 วินาที', () => { const H = begin({ n: 4, seed: 14 }); H.run(5000); for (const p of H.P) H.cut(p, true); H.run(1500); for (const p of H.P) H.cut(p, false); assert.ok(H.run(MAX, all(H, 1))); assert.equal(H.host().length, 1); agree(H, assert); clean(H); });
test('คนหนึ่งหาย 4 วินาที บอตเล่นแทน แล้วได้ตัวคืน', () => {
  const H = begin({ n: 3, seed: 15 }); H.run(5000); const p = H.P[2]; H.cut(p, true); H.run(3000); assert.deepEqual(H.P[0].d.away, [2]); H.run(1000); H.cut(p, false); H.run(2500); if (!H.P[0].d.done && !H.P[0].d.book.w.f[2].out) assert.deepEqual(H.P[0].d.away, []); assert.ok(H.run(MAX, all(H, 1))); agree(H, assert); clean(H);
});
test('เข้ามากลางตา: ดูจนจบ แล้วได้นั่งตาถัดไป', () => {
  const H = begin({ n: 3, seed: 16, rounds: 99, size: 4 }); H.run(8000); const p = H.add('late'); H.run(4000); assert.equal(p.d.seat, -1); assert.ok(p.d.book && p.d.book.cur > H.P[0].d.book.cur - 40, 'ตามไม่ทัน'); assert.equal(p.d.view().f.length, 4);
  const n = p.d.n; assert.ok(H.run(600000, () => p.d.seat >= 0), 'ไม่ได้นั่ง'); assert.ok(p.d.card.round === 1 && p.d.n > n); H.run(3000); agree(H, assert); clean(H);
});
for (const who of [0, 1]) test(`${who ? 'คนหนึ่ง' : 'เจ้าห้อง'}โหลดหน้าใหม่กลางตา ได้ตัวเดิมคืน`, () => {
  const H = begin({ n: 3, seed: 60 + who, rounds: 2 }); H.run(6000); const p = H.P[who], s = p.d.seat, n = p.d.n; for (const o of H.P) o.box.delete(p.id); p.hid = true; H.run(2500); p.hid = false; p.next = H.t; p.reload(); H.run(2500);
  assert.equal(p.d.n, n); assert.equal(p.d.seat, s); assert.equal(H.host().length, 1); assert.ok(p.d.book.cur > H.P[2].d.book.cur - 40); assert.ok(H.run(MAX, all(H, 2))); agree(H, assert); clean(H);
});
test('เหลือคนเดียวในห้อง ยังเล่นต่อกับบอตได้', () => { const H = begin({ n: 3, seed: 70, rounds: 2 }); H.run(4000); H.leave(H.P[0]); H.leave(H.P[1]); assert.ok(H.run(MAX, all(H, 2))); agree(H, assert); clean(H); });
test('คนที่ห้านั่งดู ไม่แย่งที่', () => { const H = begin({ n: 5, seed: 17 }); H.run(3000); assert.equal(H.P.filter(p => p.d.seat >= 0).length, 4); assert.equal(H.P.filter(p => p.d.book).length, 5); assert.ok(H.run(MAX, all(H, 1))); assert.equal(agree(H, assert).get(1).length, 5); clean(H); });
test('มีคนไม่กดพร้อม: รอตามเวลาแล้วไปต่อ แต่ไม่มีใครกดเลยก็ไม่ไป', () => {
  const H = begin({ n: 3, seed: 18, rounds: 1, wait: 6000 }); assert.ok(H.run(MAX, all(H, 1))); H.run(20000); assert.ok(H.P.every(p => p.d.n === 1)); H.P[1].d.ready('seal'); H.run(3000); assert.equal(H.P[0].d.n, 1); assert.ok(H.P[2].d.endAt > 0); H.run(5000); assert.ok(H.P.every(p => p.d.n === 2)); assert.equal(H.P[2].d.card.items[1], 'seal');
});

/* ---------- มุมมอง ---------- */
test('หมุนที่นั่ง: หมุนแล้วหมุนกลับได้โลกเดิม และไม่มีช่องไหนเป็นเลขที่นั่งที่ลืมหมุน', () => {
  const ks = Object.keys(ITEMS), known = new Set([...WHO, 'hits']), count = new Set('charge film dmg n lv no how kind k u c s a v e j o w big pw on rep arm hot bounce ledge call at fc p h ga gb rf vz both dir g uo rd'.split(' ')), odd = new Map();
  const back = v => turnWorld(turnWorld(turnWorld(v, 1), 1), 0), look = (v, key) => { if (typeof v === 'number') { if (known.has(key) || count.has(key)) return; const o = odd.get(key) || odd.set(key, { ok: false, top: new Set() }).get(key); if (!Number.isInteger(v) || v > 3 || v < -1) o.ok = true; else o.top.add(v); } else if (Array.isArray(v)) v.forEach(x => look(x, key)); else if (v && typeof v === 'object') for (const k in v) look(v[k], k); };
  for (let i = 0; i < ks.length; i++) { const items = [0, 1, 2, 3].map(j => ks[(i + j * 3) % ks.length]), w = open({ n: 1, round: 1, items, wins: [0, 1, 0, 1], ult: [100, 100, 100, 100], dealt: [0, 0, 0, 0], seats: ['', '', '', ''] }), c = items.map(() => newCrowd());
    for (let k = 0; k < 1500 && w.phase !== 'over'; k++) { step(w, items.map((_, s) => unpack(pack(brawl(w, s, c[s], 'hard'))))); if (k % 25) continue; look(w, ''); assert.equal(hashWorld(back(w)), hashWorld(w)); for (const s of [1, 2, 3]) { const v = turnWorld(w, s); assert.deepEqual(v.f.map(f => f.id), [0, 1, 2, 3]); assert.deepEqual(v.f.map(f => f.item), seatsFrom(4, s).map(j => items[j])); assert.deepEqual(v.wins, seatsFrom(4, s).map(j => w.wins[j])); } } }
  assert.deepEqual([...odd].filter(([, o]) => !o.ok && Math.max(...o.top) > 1).map(([k]) => k), [], 'มีช่องใหม่ที่อาจเป็นเลขที่นั่ง: ถ้าใช่ใส่ใน WHO ของ party.js ถ้าเป็นตัวนับใส่ใน count ข้างบน');
  assert.deepEqual(turnEvent({ type: 'hit', id: 2, to: 0, dmg: 2 }, 4, 2), { type: 'hit', id: 0, to: 1, dmg: 2 });
});
test('ข้อความขยะ: ไม่ล้ม ไม่เปลี่ยนโลก', () => {
  const H = begin({ n: 3, seed: 21 }); H.run(5000); const d = H.P[1].d, junk = [null, 5, 'x', [], { q: 1 }, { q: 1e9 + 5, s: 1 }, { s: 1, q: 5, L: 7, ep: 3 }, { s: 1, q: 6, ep: -1, L: { S: { o: 'x' } } }, { s: 1, q: 7, n: 1, i: [1, 'ก'.repeat(5000)] }, { s: 1, q: 8, n: 1, i: ['a', 5] }];
  for (const m of junk) d.hear('bad1', m); for (const c of [null, {}, { n: 1, round: 1, items: ['glove', '__proto__'], wins: [0, 0], ult: [0, 0], dealt: [0, 0], seats: ['', ''] }, { n: 1, round: 1, items: ['glove', 'glove'], wins: [0, NaN], ult: [0, 0], dealt: [0, 0], seats: ['', ''] }]) assert.equal(readCard(c), null);
  assert.ok(H.run(MAX, all(H, 1))); agree(H, assert);
});
