// แพ็กเก็ตหายหนึ่งใบทำอะไรกับการเล่น: WebSocket ผ่านตัวส่งต่อ (TCP ใบหลังต้องรอใบที่หาย) เทียบกับช่องแบบ UDP (ใบหลังมาแทนได้เลย)
//   node tools/tcp.mjs     แบบจำลองล้วน นาฬิกาจำลอง กติกาและ rollback ตัวจริง บอตเล่นแทนคน
import { Duel, hashWorld } from '../js/net.js'; import { think, newBrain } from '../js/bot.js'; import { rand } from '../test/lib/link.mjs';
const PAIRS = [['glove', 'umb'], ['amp', 'cam'], ['kite', 'seal'], ['hook', 'flip']];
function play({ kind, delay, loss = 0, stall = 0, every = 5000, items, seed }) {
  const R = rand(seed * 7919 + 3), leg = delay / 2, wire = []; let t = 0;
  // หนึ่งขา: ผู้เล่น -> ตัวส่งต่อ หรือ ตัวส่งต่อ -> ผู้เล่น   ใบที่หายใน TCP กลับมาช้าลงราว 1.25 รอบไปกลับของขานั้น + ระยะห่างข้อความ (ต้องเห็นใบถัดไปก่อนถึงรู้ว่าหาย)
  const legs = [0, 1].map(() => [0, 1].map(() => ({ last: 0, hold: 0 }))), cross = (L, at) => { const j = (R() + R() - 1) * leg * .3; let to = at + leg + j; if (R() < loss) { if (kind === 'udp') return -1; to += 33 + leg * 2.5; } if (kind === 'udp') return at < L.hold ? -1 : to; return L.last = Math.max(L.last, to, L.hold); };
  let next = every * (.5 + R()), count = 0; const S = { back: [], pause: [], ticks: 0, count: 0 };
  const P = [0, 1].map(me => { const p = { me, d: new Duel({ me, now: () => t }), brain: newBrain(), next: me * 7, acc: 0, sent: -99, box: null, since: 0, s: 100 + seed * 31 + me * 977 }; p.d.onstart = () => { p.brain = newBrain(); }; p.read = () => { const v = p.d.view(); v.seed = p.s; const q = think(v, 0, p.brain, 'hard'); p.s = v.seed; return q; }; p.d.ready(items[me]); return p; });
  for (; t < 400000; t++) {
    if (stall && t >= next) { const L = legs[count++ % 2]; for (const l of L) l.hold = t + stall; next = t + every * (.5 + R()); }
    for (const p of P) {
      const { d } = p; if (t >= p.next) { p.next += 1000 / 60; p.acc += d.pace; while (p.acc >= 1 - 1e-9) { p.acc--; const live = d.playing && d.rb.w.phase === 'fight', ok = d.tick(p.read); if (live) { S.ticks++; if (!ok) p.since ||= t; else if (p.since) { S.pause.push(t - p.since); p.since = 0; } } } d.events(); p.box = d.message(); }
      if (p.box && t - p.sent >= 33) { p.sent = t; const at = cross(legs[p.me][0], t), to = at < 0 ? -1 : cross(legs[1 - p.me][1], at); if (to >= 0) wire.push({ at: to, to: 1 - p.me, m: JSON.stringify(p.box) }); p.box = null; }
    }
    for (let i = 0; i < wire.length; i++) if (wire[i].at <= t) { const [x] = wire.splice(i--, 1); P[x.to].d.receive(JSON.parse(x.m)); } if (P.every(p => p.d.done)) break;
  }
  if (!P.every(p => p.d.done) || hashWorld(P[0].d.rb.w) !== hashWorld(P[1].d.rb.w)) throw new Error('ไม่จบหรือไม่ตรงกัน'); for (const p of P) { S.back.push(...p.d.rb.stats.back); S.resync = p.d.resyncs; } S.count = count; return S;
}
const row = o => { const A = { back: [], pause: [], ticks: 0 }; PAIRS.forEach((items, i) => { for (let s = 1; s <= 3; s++) { const r = play({ ...o, items, seed: i * 10 + s }); A.back.push(...r.back); A.pause.push(...r.pause); A.ticks += r.ticks; } }); const q = (l, p) => [...l].sort((a, b) => a - b)[Math.floor(l.length * p)] || 0, min = A.ticks / 3600, big = A.pause.filter(x => x >= 100);
  console.log(`${o.kind} | ${o.delay} ms | ${o.stall ? 'ค้าง ' + o.stall + ' ms ทุก ~5 วิ' : 'หาย ' + (o.loss * 100) + '%'} | ย้อน p95 ${q(A.back, .95)} tick | หยุดรอ/นาที ${(A.pause.length / min).toFixed(1)} | ที่ยาว ≥100 ms/นาที ${(big.length / min).toFixed(1)} | ยาวกลาง ${q(A.pause, .5).toFixed(0)} ยาวสุด ${Math.max(0, ...A.pause).toFixed(0)} ms | เวลาที่หยุด ${(A.pause.reduce((a, b) => a + b, 0) / (min * 600)).toFixed(1)}%`); };
console.log('ชนิด | ขาเดียวระหว่างผู้เล่น | ปัญหา | ผล'); for (const delay of [40, 80, 150]) { for (const loss of [0, .01, .03]) for (const kind of ['tcp', 'udp']) row({ kind, delay, loss }); for (const stall of [200, 300, 500]) for (const kind of ['tcp', 'udp']) row({ kind, delay, stall }); }
