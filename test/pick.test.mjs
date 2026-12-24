// ใครเลือกฉากของห้องสองคน และทำไมสองเครื่องไม่มีทางเริ่มคนละฉาก: node --test test/pick.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict';
import { Duel, hashWorld } from '../js/net.js'; import { NONE } from '../js/sim.js'; import { suited, suits, MAPS } from '../js/maps.js'; import { rand } from './lib/link.mjs';
const copy = v => JSON.parse(JSON.stringify(v));
// สองเครื่อง ข้อความหน่วงและหายได้   lead = ที่นั่งไหนเป็นคนเลือก
function pair(lead, seed) {
  let t = 0; const R = rand(seed), D = [0, 1].map(me => new Duel({ me, lead: me === lead, now: () => t })), box = [[], []], L = { D, R };
  L.run = (n, each) => { for (let i = 0; i < n; i++) { t += 50; for (const k of [0, 1]) { if (D[k].playing) D[k].tick(() => NONE); if (R() > .2) box[1 - k].push([t + 40 + R() * 160, copy(D[k].message())]); } each?.(i); for (const k of [0, 1]) for (const x of box[k].filter(x => x[0] <= t).sort((a, b) => a[1].q - b[1].q)) { box[k].splice(box[k].indexOf(x), 1); D[k].receive(x[1]); } if (D.every(d => d.rb)) return i; } return -1; }; return L;
}
test('คนเลือกเปลี่ยนใจกี่ทีก็ได้ ก่อนหรือหลังเพื่อนกดพร้อม: เริ่มฉากเดียวกันเสมอ และเป็นฉากที่เพื่อนเห็นตอนกด', () => {
  const got = {}; let late = 0; for (let s = 1; s <= 400; s++) {
    const lead = s % 2, L = pair(lead, s), A = L.D[lead], B = L.D[1 - lead], at = [L.R() * 30 | 0, L.R() * 30 | 0]; A.drops = s % 3 === 0; let saw = '';
    const end = L.run(400, i => { if (i === at[0]) A.ready('umb'); if (i === at[1]) { saw = B.picked; B.ready('glove'); } if (i < 60 && L.R() < .4) { const to = L.R() < .5 ? 'cat' : 'ring'; if (i > at[1] && to !== A.map) late++; A.place(to); } B.place('wide'); });
    assert.ok(end >= 0, `ไม่เริ่ม ${s}`); const [w, v] = L.D.map(d => d.rb.w); assert.equal(w.map, v.map); assert.equal(w.salt, v.salt); assert.equal(!!w.drop, !!v.drop); assert.equal(!!w.drop, !!A.drops); assert.ok(w.map !== 'wide'); if (saw) assert.equal(w.map, saw); got[w.map] = (got[w.map] || 0) + 1;
  }
  assert.ok(got.ring > 50 && got.cat > 50, JSON.stringify(got)); assert.ok(late > 200, `ลองเปลี่ยนหลังเพื่อนกดแล้วแค่ ${late}`);
});
test('ตาหน้าเลือกฉากใหม่ได้ เลขประจำตาเปลี่ยน ส่วนยกในตาเดิมใช้ฉากเดิม', () => {
  const L = pair(1, 5), go = () => { for (let i = 0; i < 12; i++) { const [a, b] = L.D; a.receive(copy(b.message())); b.receive(copy(a.message())); } }, over = wins => { for (const d of L.D) { d.rb.w.wins = [...wins]; d.rb.over = d.rb.cur; Object.defineProperty(d.rb, 'done', { value: true }); } }, ready = () => { L.D[0].ready('umb'); L.D[1].ready('glove'); go(); };
  L.D[1].place('cat'); go(); assert.equal(L.D[0].picked, 'cat'); ready(); assert.deepEqual(L.D.map(d => [d.n, d.rb.w.map]), [[1, 'cat'], [1, 'cat']]); const salt = L.D[0].rb.w.salt;
  L.D[1].place('ring'); over([1, 0]); ready(); assert.deepEqual(L.D.map(d => [d.n, d.rb.w.map, d.rb.w.salt]), [[2, 'cat', salt], [2, 'cat', salt]]);
  over([2, 0]); ready(); assert.deepEqual(L.D.map(d => [d.n, d.rb.w.map]), [[3, 'ring'], [3, 'ring']]); assert.notEqual(L.D[0].rb.w.salt, salt); assert.equal(L.D[0].rb.w.salt, L.D[1].rb.w.salt); assert.equal(hashWorld(L.D[0].rb.w), hashWorld(L.D[1].rb.w));
});
test('ข้อเสนอเสียจากอีกเครื่องไม่ถูกใช้', () => {
  const d = new Duel({ me: 0, lead: false }), base = { n: 0, e: 0, h: 0, r: null }; let q = 0; for (const p of [[1, 'nope', 5], [1, 'constructor', 5], [1, 'cat', -1], [1, 'cat', 5, 2], ['1', 'cat', 5], { 1: 'cat' }, [1]]) { d.receive({ ...base, q: ++q, p }); assert.equal(d.offer, null, JSON.stringify(p)); assert.equal(d.picked, ''); }
  const a = new Duel({ me: 1, lead: true }); a.ready('umb'); for (const r of [[1, 'glove', 'nope', 5], [1, 'glove', 'cat', 'x'], [1, 'glove', 'cat']]) { a.receive({ ...base, q: ++q, r }); assert.equal(a.rb, null, JSON.stringify(r)); } a.receive({ ...base, q: ++q, r: [1, 'glove'] }); assert.equal(a.rb, null, 'เพื่อนยังไม่เห็นข้อเสนอ ยังไม่เริ่ม');
});
test('สองคนเลือกได้เฉพาะฉากที่เปิดและรับสองคน เริ่มที่ลานกลม', () => { for (const k of suited(2)) assert.ok(MAPS[k].open && MAPS[k].seats[0] <= 2); assert.equal(suits('ring', 2), 'ring'); assert.equal(suits('cat', 2), 'cat'); const was = MAPS.pizza.open; MAPS.pizza.open = 1; assert.equal(suits('pizza', 2), 'ring'); assert.ok(!suited(2).includes('pizza')); MAPS.pizza.open = was; });
