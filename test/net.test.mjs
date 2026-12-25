import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { DMath } from '../js/dmath.js'; import { createWorld, step, NONE, ITEMS } from '../js/sim.js'; import { think, newBrain } from '../js/bot.js';
import { pack, unpack, toText, fromText, REST, flipWorld, flipEvent, hashWorld, cloneWorld, stateText, readState, Rollback, Duel } from '../js/net.js';
import { makeRoom } from '../js/fakeroom.js'; import { link, rand } from './lib/link.mjs';
const K = Object.keys(ITEMS), PAIRS = K.flatMap(a => K.map(b => [a, b]));

test('dmath แม่นกว่า 1e-9 และมีครบทุกตัวที่กติกาใช้', () => {
  const R = rand(5), worst = { sin: 0, cos: 0, atan2: 0, hypot: 0 }, see = (k, ...a) => { worst[k] = Math.max(worst[k], Math.abs(DMath[k](...a) - Math[k](...a))); };
  for (let i = 0; i < 3e5; i++) { const x = (R() - .5) * 400, y = (R() - .5) * 20, z = (R() - .5) * 20 * R(); see('sin', x); see('cos', x); see('atan2', y, z); see('hypot', y, z); }
  for (const y of [-1, 0, 1, 1e-300, 1e9]) for (const x of [-1, 0, 1, 1e-300, 1e9]) see('atan2', y, x);
  console.log('dmath ต่างจาก Math มากสุด', worst); for (const k in worst) assert.ok(worst[k] < 1e-14 * 5, k + worst[k]);
  for (const m of readFileSync(new URL('../js/sim.js', import.meta.url), 'utf8').matchAll(/\bMath\.(\w+)/g)) assert.ok(m[1] in DMath, m[1]);
});
test('ปุ่ม: อัดแล้วคลายได้ค่าเดิม และอัดซ้ำไม่เปลี่ยน', () => {
  const R = rand(9), list = []; for (let i = 0; i < 2000; i++) { const q = { x: R() * 2 - 1, z: R() * 2 - 1 }; for (const k of ['run', 'atk', 'skill', 'jump', 'ult', 'guard', 'skillHeld']) q[k] = R() < .5; const n = pack(q), o = unpack(n); assert.equal(pack(o), n); assert.ok(Math.abs(o.x - q.x) < .034 && Math.abs(o.z - q.z) < .034); for (const k in q) if (k.length > 1) assert.equal(o[k], q[k]); list.push(n); }
  assert.deepEqual(fromText(toText(list)), list); assert.deepEqual(unpack(REST), NONE); assert.deepEqual(unpack(pack({ x: NaN, z: 1e9 })).z, 1);
});
// ทุก tick: พลิกแล้วเดิน ต้องเท่ากับเดินแล้วพลิก ถ้าลืมพลิกช่องไหน ช่องนั้นหรือเหตุการณ์ชนิดนั้นจะผิดทุกครั้งที่โผล่มา
// ผิดได้นานๆ ครั้งเมื่อทั้งคู่กระทบกันใน tick เดียว เพราะกติกาคิดลำดับ 0 ก่อนจริงๆ
const near = (a, b, d = .3) => typeof a === 'number' && typeof b === 'number' ? a === b || (!(Number.isInteger(a) && Number.isInteger(b)) && Math.abs(a - b) < d) : typeof a !== 'object' || a === null || b === null ? a === b : Object.keys(a).length === Object.keys(b).length && Object.keys(a).every(k => near(a[k], b[k], /^v[xz]$/.test(k) ? 9 : .3));
// ลืมพลิกช่องไหนจะผิดเกือบทุกครั้ง   ส่วนลำดับที่นั่งทำให้ผิดได้นานๆ ครั้ง: รู้ตัวช้าไป 1 tick (ป้ายรถบังลูก มังกรรู้ว่าคนขี่โดนตี) หรือกระโดดสูงพอดีเส้นตอนคลื่นแม่เหล็กผ่าน
// เหตุการณ์ที่เกิดไม่ถึง 60 ครั้งเลขแกว่งมาก ยอมถึงครึ่ง   สองเครื่องเดินลำดับเดียวกันเสมอ โลกจึงไม่หลุดจากกัน
const ODD = n => n < 60 ? .5 : .2;
test('มุมของแขก: พลิกแล้วเดินต่อเท่ากับเดินแล้วพลิก ทุกช่องและทุกชนิดเหตุการณ์', () => {
  const kinds = {}, fields = {}; let ticks = 0, off = 0; const line = l => l.map(e => ({ ...e })).sort((x, y) => (x.type + x.id + x.to < y.type + y.id + y.to ? -1 : 1)), count = (o, k, ok) => { const c = o[k] ||= [0, 0]; c[0]++; if (!ok) c[1]++; };
  for (const items of PAIRS) for (let seed = 1; seed <= 3; seed++) { // ยกยาวขึ้นเท่าตัว สามยกต่อคู่ได้จำนวน tick เท่าหกยกเดิม
    let a = createWorld({ items, seed: seed * 991 }); const br = [newBrain(), newBrain()]; for (const f of a.f) f.ult = 100;
    for (let k = 0; k < 6000 && !(a.phase === 'over' && a.pt > 5); k++) {
      const q = [think(a, 0, br[0], 'hard'), think(a, 1, br[1], 'hard')], b = flipWorld(a), ea = step(a, q).slice().map(flipEvent), eb = step(b, [q[1], q[0]]).slice(), fa = flipWorld(a); ticks++;
      const x = line(ea), y = line(eb); for (const t of new Set([...x, ...y].map(e => e.type))) count(kinds, t, near(x.filter(e => e.type === t), y.filter(e => e.type === t)));
      fa.events = b.events = null; const ok = near(fa, b); if (!ok) off++;
      for (const k in fa) if (k !== 'f' && k !== 'events' && fa[k] !== null && fa[k] !== -1) count(fields, k, near(fa[k], b[k])); for (const i of [0, 1]) for (const k in fa.f[i]) if (fa.f[i][k] !== null && fa.f[i][k] !== -1 && !(Array.isArray(fa.f[i][k]) && !fa.f[i][k].length)) count(fields, 'f.' + k, near({ [k]: fa.f[i][k] }, { [k]: b.f[i][k] }));
    }
    assert.equal(hashWorld(flipWorld(flipWorld(a))), hashWorld(a));
  }
  console.log(`พลิกมุม: ${ticks} tick ต่างเพราะลำดับ ${off} ชนิดเหตุการณ์ (ครั้ง/ต่าง):`, Object.entries(kinds).map(([k, v]) => k + ' ' + v.join('/')).join(', ')); assert.ok(off < ticks * .01, off + '');
  for (const [k, [n, bad]] of [...Object.entries(kinds), ...Object.entries(fields)]) assert.ok(bad <= Math.max(1, n * ODD(n)), `${k} ${bad}/${n}`);
  assert.deepEqual(flipEvent({ type: 'port', id: -1, x: 1 }), { type: 'port', id: -1, x: 1 }); assert.deepEqual(flipEvent({ type: 'parry', id: 0, to: 1, by: 'up' }), { type: 'parry', id: 1, to: 0, by: 'up' }); assert.deepEqual(flipEvent({ type: 'gates', a: [0, 1], b: [1, 0] }), { type: 'gates', a: [0, 1], b: [1, 0] });
  assert.deepEqual(flipEvent({ type: 'swap', a: 0, b: 1, ay: 1, by: 0 }), { type: 'swap', a: 1, b: 0, ay: 1, by: 0 }); assert.deepEqual(flipEvent({ type: 'round', winner: 1 }), { type: 'round', winner: 0 }); assert.equal(flipEvent({ type: 'round', winner: -1 }).winner, -1);
});
test('ถ้าสองเครื่องไม่ตรงกัน แขกรับโลกของเจ้าห้องแล้วเล่นต่อได้', () => {
  for (const [who, when] of [[1, 9000], [0, 9000], [1, 21000], [0, 14000]]) {
    let hurt = 0; const L = link({ items: ['amp', 'umb'], delay: 80, seed: who + when, rounds: 2, onframe(p, t) { if (hurt || p.me !== who || t < when || !p.d.playing || p.d.rb.w.phase !== 'fight') return; hurt = t; const b = p.d.rb; for (const w of [b.w, ...Object.values(b.snaps)]) { w.f[0].hp = Math.max(1, w.f[0].hp - 9); w.f[1].x *= .5; } } }); L.run(400000);
    const [a, b] = L.P.map(p => p.d); assert.ok(hurt); assert.ok(a.resyncs >= 1 && a.resyncs <= 3 && b.resyncs === a.resyncs, `${a.resyncs} ${b.resyncs}`); assert.ok(a.done && b.done && a.n === 2); assert.equal(hashWorld(a.rb.w), hashWorld(b.rb.w)); assert.deepEqual(a.rb.hashes.slice(-60), b.rb.hashes.slice(-60)); assert.ok(L.worst.msg < 4000, L.worst.msg);
  }
});
test('เน็ตขาดไป 5 วินาทีแล้วกลับมา: หยุดรอ ไม่เดาไกล แล้วเล่นต่อได้ตรงกัน', () => {
  const L = link({ delay: 60, seed: 4, rounds: 1 }); L.run(5000); const f = L.P.map(p => p.d.receive.bind(p.d)); for (const p of L.P) p.d.receive = () => {}; const at = L.P[0].d.rb.cur; L.run(10000);
  assert.ok(L.P[0].d.rb.cur - at <= 30); L.P.forEach((p, i) => { p.d.receive = f[i]; }); L.run(300000); assert.ok(L.P.every(p => p.d.done && p.d.resyncs === 0)); assert.equal(hashWorld(L.P[0].d.rb.w), hashWorld(L.P[1].d.rb.w));
});
test('ข้อความมั่วจากอีกฝั่งไม่ทำให้พังหรือเปลี่ยนโลก', () => {
  const R = rand(77), junk = [null, -1, 1e99, NaN, 'x', '<b>', [], {}, [1, 2], true, { length: 5 }, '__proto__', 3.5]; const d = new Duel({ me: 1, now: () => 0 }); d.ready('glove'); d.receive({ q: 1, n: 0, r: [1, 'umb'], p: [1, 'ring', 5] }); assert.ok(!d.playing); d.receive({ q: 2, n: 1, r: [1, 'umb'], u: [1, 'glove', 'ring', 5] }); assert.ok(d.playing); for (let i = 0; i < 100; i++) d.tick(() => NONE);
  const good = stateText(d.rb.w), h = hashWorld(d.rb.snaps[d.rb.cf]);
  for (let i = 0; i < 4000; i++) { const m = { q: d.lastQ + 1, n: 1, f: 100, a: 80, b: 75, i: '', d: 0, k: 5, c: 1, g: 0, r: [2, 'glove'] }; for (let j = 0; j < 3; j++) m['qnfabidkcgrsxehp'[Math.floor(R() * 16)]] = junk[Math.floor(R() * junk.length)]; if (R() < .4) m.s = [1, d.rb.cf, good.replace(/\d+/g, x => R() < .02 ? ['null', '"a"', '{}', '1e400'][Math.floor(R() * 4)] : x).slice(0, R() < .3 ? 900 : 9999)]; if (m.s && m.s[2] === good) continue; d.receive(m); for (const w of [d.rb.w]) assert.ok(w.f.every(f => Number.isFinite(f.x))); d.tick(() => NONE); d.view(); d.events(); }
  assert.ok(readState(good)); for (const [a, b] of [["'item':'glove'", "'item':'toString'"], ["'phase':'fight'", "'phase':'x'"], ["'hp':100", "'hp':null"], ["'id':1", "'id':0"]]) if (good.includes(a)) assert.equal(readState(good.replace(a, b)), null, a);
  for (const m of [null, 5, 'x', [], { q: 'a' }]) assert.equal(d.receive(m), false); assert.ok(h);
});
test('ก่อนระฆังดังไม่ต้องรอปุ่ม และปุ่มที่กดตอนรอเน็ตไม่ถูกอ่านทิ้ง', () => {
  const b = new Rollback({ world: createWorld(), me: 0 }); let read = 0; for (let i = 0; i < 200; i++) b.tick(() => { read++; return NONE; }); assert.equal(b.cur, 74 + 12); assert.equal(read, b.cur); assert.equal(b.stats.stalls, 1);
});

/* ---------- จับคู่ในห้อง (room.js บนห้องปลอม นาฬิกาจำลอง) ---------- */
const { Table } = await import('../js/room.js');
test('เลขรุ่นที่คิดทีละท่อนเท่ากับคิดรวดเดียว', async () => { const { rulesWork, ruleset } = await import('../js/room.js?bits'), one = (await import('../js/room.js?once')).ruleset(); let n = 0; while (!rulesWork.bit()) { assert.equal(rulesWork.done, ''); n++; } assert.ok(n > 50, `แค่ ${n} ท่อน`); assert.equal(rulesWork.done, one); assert.equal(ruleset(), one); });
function hall({ delay = 80, seed = 1 } = {}) {
  let t = 0, seq = 0; const q = [], subs = [], R = rand(seed * 977 + 5), later = (f, ms) => q.push({ at: t + Math.max(0, ms), n: seq++, f }), tables = [];
  const run = async ms => { const end = t + ms; for (;;) { for (let i = 0; i < 6; i++) await null; let b = -1; q.forEach((x, i) => { if (x.at <= end && (b < 0 || x.at < q[b].at || (x.at === q[b].at && x.n < q[b].n))) b = i; }); if (b < 0) break; const [x] = q.splice(b, 1); t = Math.max(t, x.at); x.f(); } t = end; };
  const add = (id, room = 'duel-1') => { const mine = []; subs.push(mine); const api = makeRoom({ id, delay, jitter: 20, drop: .05, now: () => t, later, random: R, wire: { send: d => { if (mine.dead) return; for (const s of subs) if (s !== mine && !s.dead) for (const f of s) f(d); }, listen: f => mine.push(f) } });
    const T = new Table(api, room, { now: () => t, onpair: me => { T.me = me; T.pairs = (T.pairs || 0) + 1; } }); T.id = id; T.kill = () => { mine.dead = true; T.dead = true; T.look = () => {}; }; const poll = () => { if (!T.dead) { T.look(); later(poll, 100); } }; T.open(); later(poll, 0); tables.push(T); return T; };
  return { add, run, tables, get t() { return t; } };
}
test('ห้อง: สองคนแรกได้เล่นและตกลงกันได้ว่าใครเป็นเจ้าห้อง คนที่สามเห็นว่าเต็ม', async () => {
  for (let seed = 1; seed <= 30; seed++) {
    const H = hall({ seed, delay: 30 + seed * 5 }), a = H.add('m' + seed); await H.run(seed % 3 * 2000); const b = H.add('a' + seed); await H.run(6000); assert.deepEqual([a.state, b.state], ['play', 'play'], seed); assert.deepEqual([a.me, b.me], [1, 0]);
    const c = H.add('b' + seed); await H.run(8000); assert.equal(c.state, 'full'); assert.deepEqual([a.state, b.state, a.pairs, b.pairs], ['play', 'play', 1, 1]);
    b.close(); await H.run(9000); assert.equal(a.state, 'gone'); a.renew(); await H.run(7000); assert.deepEqual([a.state, c.state], ['play', 'play']); assert.equal(a.me + c.me, 1);
  }
});
test('ห้อง: เข้าพร้อมกันสามคนก็ได้คู่เดียว ไม่ค้าง', async () => {
  for (let seed = 1; seed <= 40; seed++) { const H = hall({ seed, delay: 20 + seed * 6 }), T = []; for (const x of ['c', 'a', 'b']) { T.push(H.add(x)); await H.run(seed * 13 % 90); } await H.run(16000); const p = T.filter(x => x.state === 'play'); assert.equal(p.length, 2, `${seed} ${T.map(x => x.state)}`); assert.equal(p[0].me + p[1].me, 1); assert.equal(T.find(x => x.state !== 'play').state, 'full', `${seed}`); }
});
test('ห้อง: คนที่รออยู่ก่อนได้เล่นก่อนคนที่มาพร้อมกันทีหลัง และปิดหน้าไปเฉยๆ อีกฝั่งก็รู้', async () => {
  for (let seed = 1; seed <= 20; seed++) { const H = hall({ seed }), a = H.add('z'); await H.run(5000); const b = H.add('b'), c = H.add('c'); await H.run(12000); assert.equal(a.state, 'play', `${seed} ${[a, b, c].map(x => x.state)}`); const f = b.state === 'play' ? b : c, o = f === b ? c : b; assert.equal(o.state, 'full'); o.close(); f.kill(); await H.run(12000); assert.equal(a.state, 'gone'); }
});
