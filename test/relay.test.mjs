// ตัวส่งต่อจริง (server/relay.js) กับห้องฝั่งเครื่องเล่นจริง (js/webroom.js) ต่อกันด้วยท่อปลอม นาฬิกาจำลอง
import test from 'node:test'; import assert from 'node:assert/strict';
import { Room, parse, peerOf, sameSite, LIMIT, CODE } from '../server/relay.js'; import { webRoom, newName } from '../js/webroom.js';
import { Table } from '../js/room.js'; import { Duel, hashWorld } from '../js/net.js'; import { think, newBrain } from '../js/bot.js'; import { ITEMS } from '../js/sim.js';
import { pack, unpack, merge } from '../js/move.js'; import { fresh } from '../js/loot.js'; import { rand } from './lib/link.mjs';

// โลกเน็ตจำลอง: ท่อแบบ TCP (ถึงครบและเรียงลำดับ) ค้างได้ ขาดได้ ตัวส่งต่อรีสตาร์ตได้
function net({ delay = 40, jitter = 0, seed = 1 } = {}) {
  let t = 0, n = 0; const q = [], R = rand(seed * 131 + 7), rooms = new Map(), N = { up: true, reject: 0, socks: [] }, later = (f, ms) => q.push({ at: t + Math.max(0, ms), n: n++, f });
  const pipe = () => { let last = 0; return { go(f) { last = Math.max(last, t + delay + (R() + R() - 1) * jitter); later(f, last - t); } }; };
  N.open = who => url => {
    const at = parse(url), c = { readyState: 0, bufferedAmount: 0 }, s = { live: true, a: pipe(), b: pipe(), id: '' }; N.socks.push({ who, c, s });
    const end = code => { if (c.readyState < 3) { c.readyState = 3; c.onclose?.({ code }); } }, gone = code => { if (!s.live) return; s.live = false; const r = rooms.get(at.name); r?.leave(s, code); r?.set.delete(s); };
    s.send = d => s.b.go(() => { if (c.readyState === 1 && !c.cut) c.onmessage?.({ data: d }); }); s.close = code => { s.b.go(() => { if (!c.cut) end(code); }); s.a.go(() => gone(code)); };
    c.send = d => { if (c.readyState === 1 && !c.cut) s.a.go(() => { if (s.live) rooms.get(at.name).hear(s, d); }); }; c.close = (code = 1005) => { if (c.readyState > 1) return; c.readyState = 2; if (!c.cut) s.a.go(() => gone(code)); later(() => end(code), delay); };
    c.kill = () => { gone(1006); end(1006); }; c.mute = () => { c.cut = true; };
    s.a.go(() => { N.pend = peerOf(at.key).then(peer => { if (!N.up) return end(1006); if (N.reject) return end(N.reject); let r = rooms.get(at.name); if (!r) { const set = new Set(); rooms.set(at.name, r = new Room({ socks: () => set, id: x => x.id, mark: (x, id) => { x.id = id; }, now: () => t })); r.set = set; } r.set.add(s); c.readyState = 1; r.enter(s, peer); }); }); return c;
  };
  N.restart = () => { rooms.clear(); for (const { c, s } of N.socks) if (s.live) { s.live = false; if (c.readyState < 3) { c.readyState = 3; c.onclose?.({ code: 1006 }); } } };
  const calm = async () => { await N.pend; for (let i = 0; i < 3; i++) await new Promise(setImmediate); };
  N.run = async (ms, each) => { const end = t + ms; for (let i = 0; ; i++) { if (i % 8 === 0) await calm(); else { await N.pend; await null; } let at = Infinity; for (const x of q) if (x.at < at) at = x.at; if (at > end) { await calm(); if (!q.some(x => x.at <= end)) break; continue; } t = Math.max(t, at); const now = q.filter(x => x.at <= t).sort((x, y) => x.at - y.at || x.n - y.n); for (const x of now) q.splice(q.indexOf(x), 1); for (const x of now) x.f(); if (each?.()) return; } t = end; };
  N.now = () => t; N.later = later; N.rooms = rooms;
  N.api = (who, tag = who, key = (who + 'x'.repeat(24)).slice(0, 24)) => webRoom({ base: 'http://game', key, tag, open: N.open(who), ask: async () => ({ status: N.status || 200 }), now: () => t, later });
  N.last = who => N.socks.filter(x => x.who === who).at(-1).c; return N;
}
const ROOM = 'abcdefgh23';
// หนึ่งเครื่องที่มีบอตเล่นแทนคน ใช้ Table กับ Duel ตัวจริงแบบเดียวกับ online.js
function player(N, who, item, o = {}) {
  const p = { who, brain: newBrain(), ends: [], seedB: 9 + who.charCodeAt(0) }; const T = p.T = new Table(N.api(who, o.tag, o.key), ROOM, { now: N.now, onpair: me => { const d = p.d = new Duel({ me, now: N.now }); p.logged = 0; d.ready(item); T.set({ m: d.message() }); }, onmessage: m => p.d?.receive(m) }); T.open();
  const read = () => { const v = p.d.view(); v.seed = p.seedB; const q = think(v, 0, p.brain, 'hard'); p.seedB = v.seed; return q; }; let acc = 0;
  const frame = () => { if (p.dead) return; const d = p.d; if (d && !d.rb && T.state === 'play' && !p.froze && N.now() - (p.said || 0) > 90) { p.said = N.now(); T.set({ m: d.message() }); } if (d?.rb && T.state === 'play' && !p.froze) { if (d.done && p.logged !== d.n) { p.logged = d.n; p.ends.push([d.n, d.rb.cur, hashWorld(d.rb.w), d.resyncs]); if (p.ends.length < (o.rounds || 1)) d.ready(item); } acc += d.pace; while (acc >= 1) { acc--; d.tick(read); } T.set({ m: d.message() }); d.events(); } N.later(frame, 1000 / 60); }, poll = () => { if (p.dead) return; if (!p.froze) T.look(); N.later(poll, 100); }; frame(); poll(); return p;
}

test('ที่อยู่ห้อง กุญแจ และที่มาของหน้าเว็บ', async () => {
  assert.deepEqual(parse('/room/abcdefgh23?k=' + 'a'.repeat(24)), { name: 'abcdefgh23', key: 'a'.repeat(24) }); for (const u of ['/room/', '/room/ABCDEFGH23?k=' + 'a'.repeat(24), '/room/abcdefgh23', '/room/abcdefgh23?k=short', '/room/abcdefgh23/x?k=' + 'a'.repeat(24), '/room/%2e%2e?k=' + 'a'.repeat(24)]) assert.equal(parse(u), null, u);
  assert.ok(sameSite('https://a.b:1', 'a.b:1')); for (const [o, h] of [['https://evil.com', 'a.b'], [null, 'a.b'], ['', ''], ['null', 'a.b'], ['https://a.b.evil.com', 'a.b']]) assert.ok(!sameSite(o, h), o);
  const a = await peerOf('x'.repeat(20)); assert.match(a, /^[0-9a-f]{16}$/); assert.equal(a, await peerOf('x'.repeat(20))); assert.notEqual(a, await peerOf('y'.repeat(20))); for (let i = 0; i < 500; i++) assert.match(newName(), /^[a-z2-9]{10}$/);
});
const fake = room => { const s = { id: '', got: [], closed: 0, send: d => s.got.push(d), close: c => { s.closed = c; } }; room.set.add(s); return s; };
const bare = (now = () => 0) => { const set = new Set(), r = new Room({ socks: () => set, id: s => s.id, mark: (s, id) => { s.id = id; }, now }); r.set = set; return r; }, id = c => c.repeat(16);
test('ตัวส่งต่อ: เข้า ออก หลุด ต่อใหม่ทับท่อเดิม และห้องเต็ม', () => {
  const r = bare(), a = fake(r), b = fake(r); r.enter(a, id('a')); r.enter(b, id('b')); assert.deepEqual(a.got, [`H{"me":"${id('a')}","here":[]}`, '+' + id('b')]); assert.deepEqual(JSON.parse(b.got[0].slice(1)).here, [id('a')]);
  r.hear(a, '{"x":1}'); assert.equal(b.got.at(-1), '=' + id('a') + '{"x":1}'); assert.equal(a.got.length, 2); r.hear(a, 'p'); assert.equal(a.got.at(-1), 'o');
  const a2 = fake(r); r.enter(a2, id('a')); assert.equal(a.closed, CODE.twin); const n = b.got.length; r.leave(a, 4001); assert.equal(b.got.length, n, 'ท่อเก่าปิดทีหลังต้องไม่บอกว่าคนออก'); r.hear(a, '{}'); assert.equal(b.got.length, n);
  r.leave(a2, 1006); assert.equal(b.got.at(-1), '~' + id('a')); const a3 = fake(r); r.enter(a3, id('a')); r.leave(a3, 1001); assert.equal(b.got.at(-1), '-' + id('a'));
  const many = [...'cdefghijklmnopq'].slice(0, LIMIT.people + 1).map(c => { const s = fake(r); r.enter(s, id(c)); return s; }); assert.deepEqual(many.map(s => s.closed), many.map((_, i) => i < LIMIT.people - 1 ? 0 : CODE.full)); assert.ok(LIMIT.people >= 12, 'แปดคนเล่นกับคนดู');
});
test('ตัวส่งต่อ: ข้อความใหญ่เกิน ข้อความไบนารี และส่งถี่เกิน', () => {
  let t = 0; const r = bare(() => t), a = fake(r), b = fake(r), c = fake(r); r.enter(a, id('a')); r.enter(b, id('b')); r.enter(c, id('c')); const n = () => b.got.filter(x => x[0] === '=').length;
  r.hear(a, 'x'.repeat(4096)); assert.equal(n(), 1); r.hear(a, 'x'.repeat(4097)); assert.equal(a.closed, CODE.bad); assert.equal(n(), 1); r.hear(c, 'ก'.repeat(1366)); assert.equal(c.closed, CODE.bad);
  const d = fake(r); r.enter(d, id('d')); r.hear(d, new ArrayBuffer(4)); assert.equal(d.closed, CODE.bad);
  const f = fake(r); r.enter(f, id('f')); const n0 = n(); for (let i = 0; i < 300; i++) r.hear(f, '{}'); assert.equal(n() - n0, LIMIT.burst); t = 1000; for (let i = 0; i < 100; i++) r.hear(f, '{}'); assert.equal(n() - n0, LIMIT.burst + 40); assert.equal(f.closed, 0); for (let i = 0; i < 400; i++) r.hear(f, '{}'); assert.equal(f.closed, CODE.fast);
});
const both = (a, b, n) => () => a.ends.length >= n && b.ends.length >= n;
for (const [delay, jitter] of [[20, 5], [75, 30]]) test(`เล่นจบสองยกผ่านตัวส่งต่อ ขาเดียวถึงตัวกลาง ${delay} ms: สองเครื่องตรงกัน`, async () => {
  const N = net({ delay, jitter, seed: delay }), a = player(N, 'aa', 'umb', { rounds: 2 }), b = player(N, 'bb', 'cam', { rounds: 2 }); await N.run(300000, both(a, b, 2)); assert.equal(a.ends.length, 2); assert.deepEqual(a.ends, b.ends); assert.equal(a.d.resyncs, 0);
  const s = a.T.c.stats, sec = N.now() / 1000; assert.ok(Math.abs(a.d.rtt - delay * 4) < 60, a.d.rtt + ''); assert.ok(s.out / sec < 33, s.out / sec + '');
});
test('เน็ตหลุดกลางยก สลับเครือข่ายแบบท่อตายเงียบ และตัวส่งต่อรีสตาร์ต: ต่อเองแล้วเล่นจบตรงกัน', async () => {
  const N = net({ delay: 40, jitter: 10 }), a = player(N, 'aa', 'umb', { rounds: 3 }), b = player(N, 'bb', 'glove', { rounds: 3 }), moved = async (what, ms) => { const was = [a.d.n, a.d.rb.cur]; await N.run(ms); assert.ok(a.d.n > was[0] || a.d.rb.cur > was[1], what); }; await N.run(6000); assert.deepEqual([a.T.state, b.T.state], ['play', 'play']);
  N.last('aa').kill(); await N.run(1500); await moved('หลุดแล้วต่อใหม่', 1000); const dials = b.T.c.stats.dials; N.last('bb').mute(); await N.run(9000); assert.ok(b.T.c.stats.dials > dials); await moved('ท่อตายเงียบแล้วต่อใหม่', 1000);
  N.restart(); await N.run(2000); assert.deepEqual([a.T.state, b.T.state], ['play', 'play']); await N.run(400000, both(a, b, 3)); assert.deepEqual(a.ends, b.ends); assert.equal(a.ends.length, 3);
});
test('เพื่อนล็อกจอสองนาทีแล้วกลับมา: ยังเป็นคู่เดิม   แต่ถ้าปิดหน้าไป รู้ภายใน 3 วินาที', async () => {
  const N = net(), a = player(N, 'aa', 'umb'), b = player(N, 'bb', 'glove'); await N.run(5000); b.froze = true; const c = N.last('bb'), s = N.socks.find(x => x.c === c).s; c.onclose = null; c.kill(); s.live = false; await N.run(120000); assert.equal(a.T.state, 'play'); assert.ok(a.T.c.stats.out < 600, 'เพื่อนหายต้องเลิกส่งถี่ ' + a.T.c.stats.out);
  b.froze = false; await N.run(3000); assert.deepEqual([a.T.state, b.T.state], ['play', 'play']); const was = a.d.rb.cur; await N.run(1000); assert.ok(a.d.done || a.d.rb.cur > was); b.dead = true; b.T.close(); await N.run(3000); assert.equal(a.T.state, 'gone');
});
test('คนที่สามเห็นว่าเต็ม ไม่กวนคู่ที่เล่นอยู่ และได้เข้าเมื่อว่าง', async () => {
  const N = net(), a = player(N, 'aa', 'umb'), b = player(N, 'bb', 'glove'); await N.run(5000); const c = player(N, 'cc', 'cam'); await N.run(6000); assert.deepEqual([a.T.state, b.T.state, c.T.state], ['play', 'play', 'full']); assert.ok(c.T.c.stats.out < 10, 'คนรอแทบไม่ส่งอะไร ' + c.T.c.stats.out);
  b.dead = true; b.T.close(); await N.run(3000); assert.equal(a.T.state, 'gone'); a.d = null; a.T.renew(); await N.run(6000); assert.deepEqual([a.T.state, c.T.state], ['play', 'play']);
});
test('รอคนเดียวครึ่งชั่วโมงไม่ส่งสถานะเลย และต่อไม่ได้บอกเหตุผลถูก', async () => {
  const N = net(), T = new Table(N.api('aa'), ROOM, { now: N.now }); T.open(); await N.run(1800000); assert.equal(T.c.stats.out, 0); assert.equal(T.c.stats.dials, 1);
  for (const [set, why] of [[{ up: false }, 'down'], [{ reject: CODE.limit }, 'limit'], [{ up: false, status: 429 }, 'limit'], [{ reject: CODE.full }, 'crowd']]) { const M = net(); Object.assign(M, set); const p = player(M, 'zz', 'umb'); await M.run(30000); assert.deepEqual([p.T.state, p.T.why], ['error', why]); }
  const M = net(), p = player(M, 'aa', 'umb'); await M.run(3000); const q = player(M, 'dd', 'umb', { key: ('aa' + 'x'.repeat(24)).slice(0, 24) }); await M.run(5000); assert.deepEqual([p.T.state, p.T.why, q.T.state], ['error', 'twin', 'wait']);
});
test('ขยะจากคนในห้องไม่ทำให้เครื่องเราพัง', async () => {
  const N = net(), a = player(N, 'aa', 'umb'), b = player(N, 'bb', 'glove'); await N.run(5000); const e = N.api('ee').join(ROOM); await N.run(500); await e; const c = N.last('ee'); for (const t of ['', '{', 'null', '[]', '5', '"x"', '{"s":5,"vs":1,"m":{}}', '{"s":"q","v":null,"vs":[null,{}],"m":[1]}', '{"__proto__":{"s":"z"}}', '=', 'H{}', '{"s":"<img>","vs":"' + 'x'.repeat(3000) + '"}']) { c.send(t); await N.run(100); }
  assert.deepEqual([a.T.state, b.T.state], ['play', 'play']); await N.run(200000, both(a, b, 1)); assert.deepEqual(a.ends, b.ends);
});

test('ย้ายของ: รวม ไม่ทับ ไม่หาย และรหัสเสียถูกปฏิเสธ', () => {
  const all = Object.keys(ITEMS), old = fresh(10, 5), now = fresh(12, 9); old.own.push('kite', 'hook'); old.clues = { kite: 2, soul: 1 }; old.wins = 4; old.runs = 9; now.own.push('soul'); now.clues = { kite: 1, seal: 3 }; now.runs = 20; now.tick = 1; const code = pack(old);
  const got = unpack('  รหัส ' + code.slice(0, 20) + '\n ' + code.slice(20) + ' ', all); assert.ok(!got.error, got.error); assert.deepEqual(merge(now, got).sort(), ['hook', 'kite']); assert.deepEqual([...now.own].sort(), ['amp', 'cam', 'glove', 'hook', 'kite', 'soul', 'umb']); assert.deepEqual(now.clues, { kite: 2, soul: 1, seal: 3 }); assert.deepEqual([now.runs, now.wins, now.tick], [20, 4, 1]);
  assert.deepEqual(merge(now, got), []); assert.equal(unpack(pack({ own: ['glove', 'newthing'], clues: {}, runs: 0, wins: 0 }), all).strange, 1);
  const R = rand(3); let ok = 0; for (let i = 0; i < 3000; i++) { const j = Math.floor(R() * code.length), t = R() < .5 ? code.slice(0, j) : code.slice(0, j) + 'aZ9_-'[Math.floor(R() * 5)] + code.slice(j + 1); if (t !== code && !unpack(t, all).error) ok++; } assert.equal(ok, 0);
  for (const x of [null, '', 5, 'GA1-', 'x'.repeat(5000), pack({ own: 'zz' }), pack({ own: [1, {}, '__proto__', 'constructor'], clues: { kite: 99, __proto__: 3 }, runs: -1, wins: 'a' })]) { const u = unpack(x, all); if (!u.error) { assert.deepEqual([u.own, u.clues, u.runs, u.wins], [[], {}, 0, 0]); } }
});
