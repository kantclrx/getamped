// ตะลุมบอนออนไลน์: node --test test/party.test.mjs   เน็ตจำลอง นาฬิกาจำลอง
import { test } from 'node:test'; import assert from 'node:assert/strict';
import './lib/labmaps.mjs'; import { hall, agree } from './lib/party.mjs'; import { open, readCard, turnWorld, turnEvent, seatsFrom, WHO } from '../js/party.js';
import { hashWorld, unpack, pack } from '../js/net.js'; import { step, ITEMS } from '../js/sim.js'; import { HOME, suits, suited, isMap } from '../js/maps.js'; import { brawl, newCrowd } from '../js/crowd.js';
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
// เครื่องสะดุดแล้วหาย: ต้องได้ตัวคืนเร็ว อยู่ยาว และทุกเครื่องยังเห็นโลกเดียวกัน   ทุกคนยืนกัน ยกจะได้ไม่จบก่อน
const calm = o => { const H = begin({ n: 2, size: 4, map: 'ring', ...o }); H.run(6000); for (const p of H.P) p.play = () => ({ guard: true }); const host = H.P.find(p => p.d.host); return [H, host, H.P.find(p => p !== host)]; }, chief = H => H.P.find(p => p.d.host)?.d;
const same = H => { const [a, b] = H.P.map(p => p.d.book); assert.equal(H.P[0].d.n, H.P[1].d.n); let n = 0; for (let k = 1; k <= Math.min(a.cf, b.cf); k++) { assert.equal(String(a.fin[k]), String(b.fin[k]), `บัญชี tick ${k}`); if (a.hashes[k] !== undefined && b.hashes[k] !== undefined) { n++; assert.equal(a.hashes[k], b.hashes[k], `โลก tick ${k}`); } } assert.ok(n > 10, 'เทียบน้อยไป'); assert.equal(a.drift + b.drift, 0); };
for (const delay of [1, 20, 40]) for (const how of ['ค้าง 3 วิ', 'วาดช้า 5 วิ', 'พับจอ 5 วิ']) for (const both of [false, true]) test(`${both ? 'ทั้งคู่' : 'แขก'}${how} แล้วหาย ได้ตัวคืนใน 2 วินาทีและไม่หลุดอีก (ไปกลับ ${delay * 4} ms)`, () => { for (const seed of [1, 2, 3]) {
  const [H, , g] = calm({ delay, jitter: delay / 5, seed }), who = both ? H.P : [g]; let off = 0; const see = () => { off ||= chief(H)?.away.length || 0; return false; };
  for (const p of who) if (how[0] === 'ค') p.stall = H.t + 3000; else if (how[0] === 'พ') H.hide(p, true); else { p.fps = 5; p.cap = 6; } H.run(how[0] === 'ค' ? 3000 : 5000, see); // cap 6 = เครื่องที่เดินไม่ทันจริงๆ
  for (const p of who) { if (how[0] === 'พ') H.hide(p, false); p.fps = 60; p.cap = 0; p.stall = 0; p.next = H.t; } if (!both && delay > 1) assert.ok(off, 'ไม่เคยถูกแทน การทดสอบไม่ได้วัดอะไร');
  const t = H.t; H.run(200); assert.ok(H.run(1800, () => H.host().length === 1 && !chief(H).away.length && H.live().every(p => p.d.playing && !p.d.book.chasing)), `ไม่ได้ตัวคืน seed ${seed}: ${JSON.stringify(chief(H)?.away)}`);
  assert.ok(!H.run(5000, () => chief(H)?.away.length > 0), `หลุดอีกครั้งใน ${H.t - t} ms`); const b = g.d.book; let bad = 0; for (let k = b.fc - 120; k <= b.fc; k++) if (b.fin[k][b.seat] !== b.loc[k]) bad++; assert.equal(bad, 0, 'ปุ่มไม่ถึงตัวละคร'); same(H); } });
// เครื่องค้าง แล้วไม่ถึงสิบวินาทีสลับไปแอปอื่น: การสลับแอปบอกสาเหตุมาแล้ว ต้องไม่โดนพิสูจน์นานเป็นสองเท่า   ตามบัญชีห้าวินาทีทันในไม่กี่เที่ยว   jitter 0 = ข้อความถึงตามลำดับเหมือนเว็บซ็อกเก็ตจริง (สายจำลองสลับลำดับได้ คำบอกลาจะหาย)
for (const [rtt, most] of [[0, 850], [85, 1000], [170, 1600], [330, 2200]]) test(`ค้างแล้วพับจอต่อเลย: คืนตัวใน ${most} ms ที่ไปกลับ ${rtt} ms`, () => { for (const seed of [1, 2, 3, 4, 5]) {
  const [H, h, g] = calm({ delay: rtt / 4, jitter: 0, seed }); g.stall = H.t + 3000; H.run(3000); g.stall = 0; g.next = H.t; H.run(4000); H.hide(g, true); H.run(5000); assert.deepEqual(h.d.away, [g.d.seat]); assert.equal(h.d.need[g.d.seat], 600);
  H.hide(g, false); g.next = H.t; assert.ok(H.run(most, () => !h.d.away.length), `ช้าไป seed ${seed}`); assert.ok(!H.run(5000, () => h.d.away.length > 0), 'หลุดอีก'); assert.ok(H.msg < 4000); same(H); } });
// เจ้าห้องเงียบ สองเครื่องรับช่วงพร้อมกันได้เลขรุ่นเดียวกัน แล้วต่างคนต่างปิดบัญชีไปก่อนจะได้ยินกัน   เจอจริงตอนแปดหน้าเปิดพร้อมกันในเครื่องช้า
for (const n of [3, 4, 8]) for (const apart of [100, 400, 900]) test(`สองเครื่องรับช่วงพร้อมกัน บัญชีต้องกลับมาเล่มเดียวกัน (${n} คน ห่างกัน ${apart} ms)`, () => { for (const seed of [1, 2]) {
  const H = begin({ n, size: n, map: 'ring', delay: 40, jitter: 10, seed }); H.run(6000); const old = H.P.find(p => p.d.host), [x, y] = H.P.filter(p => p !== old), log = []; old.stall = H.t + 6000;
  x.d.claim(); log.push(x.d.ep); const send = y.d.look; y.d.look = () => y.d.choose(); H.run(apart); y.d.ep = x.d.ep - 1; for (const p of y.d.peers.values()) p.ep = Math.min(p.ep, y.d.ep); y.d.claim(); log.push(y.d.ep); H.run(150); y.d.look = send; assert.equal(log[0], log[1]);
  H.run(12000); assert.equal(H.host().length, 1); const book = H.P.map(p => p.d.book), n0 = H.P[0].d.n; assert.ok(H.P.every(p => p.d.n === n0)); assert.equal(book.reduce((a, b) => a + b.drift, 0), 0, 'ต้องเดินใหม่ทั้งยก'); for (const b of book) for (let k = 1; k <= Math.min(b.cf, book[0].cf); k++) assert.equal(String(b.fin[k]), String(book[0].fin[k]), `บัญชี tick ${k}`); agree(H, assert); } });
test('สองเครื่องแจกใบคนละใบในยกเดียวกัน ทุกคนต้องลงเอยที่ใบเดียว', () => { const H = begin({ n: 4, size: 6, map: 'ring', delay: 40, jitter: 10, seed: 3 }); H.run(3000); const h = H.P.find(p => p.d.host), y = H.P.find(p => p !== h), c = h.d.card; y.d.begin({ ...c, items: c.items.map((x, i) => c.seats[i] ? x : x === 'umb' ? 'cam' : 'umb') }); y.d.r = 0; H.run(3000); assert.equal(JSON.stringify(y.d.card), JSON.stringify(h.d.card)); assert.equal(H.P.reduce((a, p) => a + p.d.book.drift, 0), 0); });
for (const fps of [5, 8, 15]) test(`เครื่องแขกวาดช้าคงที่ ${fps} ภาพต่อวินาที ยังได้เล่นตัวเอง`, () => { const [H, , g] = calm({ delay: 40, jitter: 10, seed: fps }); g.fps = fps; assert.ok(!H.run(20000, () => chief(H).away.length > 0), 'ถูกบอตเล่นแทน'); const b = g.d.book; let bad = 0, n = 0; const to = Math.min(b.fc, (b.outs[b.seat] || 1e9) - 1); /* ตกรอบแล้วไม่มีปุ่มให้นับ */ for (let k = to - 900; k <= to; k++) { n++; if (b.fin[k][b.seat] !== b.loc[k]) bad++; } assert.ok(bad / n < .01, `ปุ่มหาย ${bad}/${n}`); same(H); });
test('เครื่องที่ตามไม่ทันจริงๆ ไม่สลับคนกับบอตไปมา', () => { const [H, , g] = calm({ delay: 40, jitter: 10, seed: 4 }); g.fps = 8; g.cap = 6; let was = 0, n = 0; H.run(40000, () => { const a = chief(H)?.away.length || 0; if (a !== was) n++; was = a; return false; }); assert.ok(n >= 1 && n <= 8, `สลับ ${n} ครั้งใน 40 วินาที`); same(H); });
test('เข้ามากลางตา: ดูจนจบ แล้วได้นั่งตาถัดไป', () => {
  const H = begin({ n: 3, seed: 16, rounds: 99, size: 4 }); H.run(8000); const p = H.add('late'); H.run(4000); assert.equal(p.d.seat, -1); assert.ok(p.d.book && p.d.book.cur > H.P[0].d.book.cur - 40, 'ตามไม่ทัน'); assert.equal(p.d.view().f.length, 4);
  const n = p.d.n; assert.ok(H.run(600000, () => p.d.seat >= 0), 'ไม่ได้นั่ง'); assert.ok(p.d.card.round === 1 && p.d.n > n); H.run(3000); agree(H, assert); clean(H);
});
for (const who of [0, 1]) test(`${who ? 'คนหนึ่ง' : 'เจ้าห้อง'}โหลดหน้าใหม่กลางตา ได้ตัวเดิมคืน`, () => {
  const H = begin({ n: 3, seed: 60 + who, rounds: 2 }); H.run(6000); const p = H.P[who], s = p.d.seat, n = p.d.n; for (const o of H.P) o.box.delete(p.id); p.hid = true; H.run(2500); p.hid = false; p.next = H.t; p.reload(); H.run(2500);
  assert.equal(p.d.n, n); assert.equal(p.d.seat, s); assert.equal(H.host().length, 1); assert.ok(p.d.book.cur > H.P[2].d.book.cur - 40); assert.ok(H.run(MAX, all(H, 2))); agree(H, assert); clean(H);
});
test('เหลือคนเดียวในห้อง ยังเล่นต่อกับบอตได้', () => { const H = begin({ n: 3, seed: 70, rounds: 2 }); H.run(4000); H.leave(H.P[0]); H.leave(H.P[1]); assert.ok(H.run(MAX, all(H, 2))); agree(H, assert); clean(H); });
test('คนที่เก้านั่งดู ไม่แย่งที่', () => { const H = begin({ n: 9, seed: 17, map: 'wide' }); H.run(3000); assert.equal(H.P.filter(p => p.d.seat >= 0).length, 8); assert.equal(H.P.filter(p => p.d.book).length, 9); assert.ok(H.run(MAX, all(H, 1))); assert.equal(agree(H, assert).get(1).length, 9); clean(H); });

test('เกิน 4 คน: เพื่อนคนเดียวกันได้รูปทรงเดียวกันบนทุกเครื่อง ยกเว้นที่นั่ง 0   สี่คนลงมาเรียงแบบเดิม', () => {
  for (const n of [5, 8]) for (let me = 0; me < n; me++) { const l = seatsFrom(n, me); assert.equal(l[0], me); assert.deepEqual([...l].sort((a, b) => a - b), Array.from({ length: n }, (_, i) => i)); for (let s = 1; s < n; s++) if (s !== me) assert.equal(l.indexOf(s), s); }
  assert.deepEqual(seatsFrom(4, 2), [2, 0, 1, 3]); assert.deepEqual(seatsFrom(3, 1), [1, 0, 2]);
});

/* ---------- 5-8 คน: ส่งห่างลงและเก็บโลกสำรองห่างขึ้น ---------- */
for (const [n, rtt, o] of [[5, 85, {}], [6, 160, {}], [8, 85, {}], [8, 180, { jitter: 25, loss: .05, order: false }], [8, 250, { jitter: 30 }]])
  test(`${n} คน ไปกลับ ${rtt} ms${o.jitter ? ` แกว่ง ${o.jitter}` : ''}${o.loss ? ` หาย ${o.loss * 100}% สลับลำดับ` : ''}`, t => { const H = begin({ n, delay: rtt / 4, seed: rtt + n, rounds: 2, map: 'wide', ...o }), s0 = H.sent, t0 = H.t; H.run(10000); assert.ok((H.sent - s0) / (H.t - t0) * 1000 < 125, `ส่งรวม ${(H.sent - s0) / (H.t - t0) * 1000}/วิ`); assert.ok(H.run(MAX, all(H, 2)), 'ไม่จบ'); for (const p of H.P) assert.ok(p.lost <= p.all * .02, `${p.id} ปุ่มหาย ${p.lost}/${p.all}`); assert.equal(agree(H, assert).get(2).length, n); clean(H); say(H, t); });
for (const n of [4, 8]) test(`${n} คน เปิดของตกจากรอยแยก: ทุกเครื่องเห็นของเดียวกัน คนเข้ามาดูกลางยกก็ตรง`, () => {
  const H = begin({ n, delay: 40, jitter: 25, loss: .05, order: false, seed: 300 + n, rounds: 2, drops: true, ...n > 4 && { map: 'wide' } }); let got = 0; const look = () => { got = Math.max(got, H.P[0].d.book?.w.drop?.n || 0); };
  assert.equal(H.P[0].d.card.drops, 1); assert.ok(H.run(MAX, () => (look(), got > 0))); const late = H.add('late'); assert.ok(H.run(MAX, all(H, 2))); assert.ok(late.ends.length || late.d.book, 'คนมาทีหลังไม่ได้ดู'); agree(H, assert); clean(H); assert.ok(got > 0, 'ไม่มีของตก');
});
for (const at of [900, 9000]) test(`แปดคน เจ้าห้องปิดเกมตอน ${at} แล้วอีกคนหาย 4 วินาที`, () => { const H = begin({ n: 8, seed: 80 + at, rounds: 2, map: 'wide' }); H.run(at); H.leave(H.P[0]); H.run(2500); H.cut(H.P[3], true); H.run(4000); H.cut(H.P[3], false); assert.ok(H.run(MAX, all(H, 2)), 'ไม่จบ'); assert.equal(H.host().length, 1); agree(H, assert); clean(H); });
test('แปดคน มีคนเข้ามาดูกลางยกสองคน ตามทันโดยข้อความไม่เกินที่ตัวส่งต่อรับ', () => { const H = begin({ n: 8, seed: 88, map: 'wide' }); H.run(9000); const a = H.add('late1'), b = H.add('late2'); a.next = b.next = H.t; for (const p of [a, b]) for (const o of H.P) if (o !== p) p.box.set(o.id, o.d.message()); assert.ok(H.run(MAX, () => H.P.slice(0, 8).every(p => p.ends.length))); H.run(1500); assert.ok(a.ends.length && b.ends.length, 'คนดูตามไม่ทัน'); agree(H, assert); clean(H); });
test('โลกสำรองห่าง 3 tick ให้โลกเดิมทุก tick', () => { const H = begin({ n: 6, seed: 61, map: 'wide' }); H.run(9000); const b = H.P[1].d.book; assert.equal(b.gap, 3); const w = open(b.card); for (let k = 1; k <= b.cf; k++) { step(w, b.fin[k].map(unpack)); if (k > b.cf - 60) assert.equal(hashWorld(b.at(k)), hashWorld(w), `tick ${k}`); } });
test('ฉากที่ไม่เหมาะกับจำนวนคนถูกเปลี่ยน แต่ฉากลองที่เปิดด้วยลิงก์ไม่ถูกเปลี่ยน', () => { for (let n = 2; n <= 8; n++) { const m = suits(HOME, n); assert.ok(suited(n).includes(m) || !suited(n).length && m === HOME); assert.equal(suits('l_isles', n), 'l_isles'); assert.ok(isMap(suits('ไม่มี', n))); } });
test('มีคนไม่กดพร้อม: รอตามเวลาแล้วไปต่อ แต่ไม่มีใครกดเลยก็ไม่ไป', () => {
  const H = begin({ n: 3, seed: 18, rounds: 1, wait: 6000 }); assert.ok(H.run(MAX, all(H, 1))); H.run(20000); assert.ok(H.P.every(p => p.d.n === 1)); H.P[1].d.ready('seal'); H.run(3000); assert.equal(H.P[0].d.n, 1); assert.ok(H.P[2].d.endAt > 0); H.run(5000); assert.ok(H.P.every(p => p.d.n === 2)); assert.equal(H.P[2].d.card.items[1], 'seal');
});

/* ---------- มุมมอง ---------- */
test('หมุนที่นั่ง: หมุนแล้วหมุนกลับได้โลกเดิม และไม่มีช่องไหนเป็นเลขที่นั่งที่ลืมหมุน', () => {
  // lk = ขั้นการล็อกทางของตัวหมึก (0-2) เลขที่นั่งในตัวหมึกตรวจตรงๆ ใน kit-loong.test.mjs   why = เหตุที่บ่อของกระบวยแห้ง (0-2)
  // to = ลำดับยันต์ใน k.to ของผนึก (0-9)   ส่วน to ของเหตุการณ์หมุนแยกที่ turnEvent
  const ks = Object.keys(ITEMS), known = new Set([...WHO, 'hits']), count = new Set('charge film dmg n lv no how kind k u c s a v e j o w big pw on rep arm hot bounce ledge call at fc p h ga gb rf vz both dir g uo rd to last lk why'.split(' ')), odd = new Map();
  const back = v => turnWorld(turnWorld(turnWorld(v, 1), 1), 0), look = (v, key) => { if (typeof v === 'number') { if (known.has(key) || count.has(key)) return; const o = odd.get(key) || odd.set(key, { ok: false, top: new Set() }).get(key); if (!Number.isInteger(v) || v > 3 || v < -1) o.ok = true; else o.top.add(v); } else if (Array.isArray(v)) v.forEach(x => look(x, key)); else if (v && typeof v === 'object') for (const k in v) look(v[k], k); };
  for (let i = 0; i < ks.length; i++) { const items = [0, 1, 2, 3].map(j => ks[(i + j * 3) % ks.length]), w = open({ n: 1, round: 1, items, wins: [0, 1, 0, 1], ult: [100, 100, 100, 100], dealt: [0, 0, 0, 0], seats: ['', '', '', ''] }), c = items.map(() => newCrowd());
    for (let k = 0; k < 1500 && w.phase !== 'over'; k++) { step(w, items.map((_, s) => unpack(pack(brawl(w, s, c[s], 'hard'))))); if (k % 25) continue; look(w, ''); assert.equal(hashWorld(back(w)), hashWorld(w)); for (const s of [1, 2, 3]) { const v = turnWorld(w, s); assert.deepEqual(v.f.map(f => f.id), [0, 1, 2, 3]); assert.deepEqual(v.f.map(f => f.item), seatsFrom(4, s).map(j => items[j])); assert.deepEqual(v.wins, seatsFrom(4, s).map(j => w.wins[j])); } } }
  assert.deepEqual([...odd].filter(([, o]) => !o.ok && Math.max(...o.top) > 1).map(([k]) => k), [], 'มีช่องใหม่ที่อาจเป็นเลขที่นั่ง: ถ้าใช่ใส่ใน WHO ของ party.js ถ้าเป็นตัวนับใส่ใน count ข้างบน');
  assert.deepEqual(turnEvent({ type: 'hit', id: 2, to: 0, dmg: 2 }, 4, 2), { type: 'hit', id: 0, to: 1, dmg: 2 });
});
test('หมุนที่นั่งแปดคน: ทุกที่นั่งเห็นตัวเองเป็นลำดับ 0 หมุนกลับได้โลกเดิม', () => {
  const ks = Object.keys(ITEMS), items = [0, 1, 2, 3, 4, 5, 6, 7].map(j => ks[j * 2 % ks.length]), z = items.map(() => 0), w = open({ n: 1, round: 1, map: 'wide', salt: 3, items, wins: z, ult: items.map(() => 100), dealt: z, seats: items.map(() => '') }), c = items.map(() => newCrowd());
  for (let k = 0; k < 1200 && w.phase !== 'over'; k++) { step(w, items.map((_, s) => unpack(pack(brawl(w, s, c[s], 'hard'))))); if (k % 40) continue; for (let s = 1; s < 8; s++) { const v = turnWorld(w, s), from = seatsFrom(8, s); assert.deepEqual(v.f.map(f => f.id), [0, 1, 2, 3, 4, 5, 6, 7]); assert.deepEqual(v.f.map(f => f.item), from.map(j => items[j])); v.f.forEach((f, i) => { const o = w.f[from[i]]; if (o.tg >= 0) assert.equal(from[f.tg], o.tg); }); } let v = w; for (let i = 0; i < 2; i++) v = turnWorld(v, 1); assert.equal(hashWorld(v), hashWorld(w)); }
});
test('ข้อความขยะ: ไม่ล้ม ไม่เปลี่ยนโลก', () => {
  const H = begin({ n: 3, seed: 21 }); H.run(5000); const d = H.P[1].d, junk = [null, 5, 'x', [], { q: 1 }, { q: 1e9 + 5, s: 1 }, { s: 1, q: 5, L: 7, ep: 3 }, { s: 1, q: 6, ep: -1, L: { S: { o: 'x' } } }, { s: 1, q: 7, n: 1, i: [1, 'ก'.repeat(5000)] }, { s: 1, q: 8, n: 1, i: ['a', 5] }];
  for (const m of junk) d.hear('bad1', m); for (const c of [null, {}, { n: 1, round: 1, items: ['glove', '__proto__'], wins: [0, 0], ult: [0, 0], dealt: [0, 0], seats: ['', ''] }, { n: 1, round: 1, items: ['glove', 'glove'], wins: [0, NaN], ult: [0, 0], dealt: [0, 0], seats: ['', ''] }]) assert.equal(readCard(c), null);
  assert.ok(H.run(MAX, all(H, 1))); agree(H, assert);
});
