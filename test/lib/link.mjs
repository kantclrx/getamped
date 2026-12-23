// สองเครื่องจำลองบนเน็ตปลอม ใช้นาฬิกาจำลอง จึงเร็วและได้ผลเดิมทุกครั้ง
import { Duel, unpack, hashWorld, cloneWorld } from '../../js/net.js';
import { createWorld, step, nextRound, matchOver, NONE } from '../../js/sim.js'; import { think, newBrain } from '../../js/bot.js';
export const rand = s => () => (s = s * 48271 % 2147483647) / 2147483647;
export function link({ items = ['glove', 'umb'], delay = 60, jitter = 10, loss = .05, seed = 1, rounds = 9, level = 'hard', late = 40, input = 2, fps = 60, onframe, whole = false, max } = {}) {
  const R = rand(seed * 7919 + 3); let t = 0; const wire = [], shown = [[], []], press = [], logs = [], worst = { view: 0 };
  const P = [0, 1].map(me => {
    const d = new Duel({ me, now: () => t, delay: input }); let seedB = 100 + seed * 31 + me * 977;
    const p = { d, me, brain: newBrain(), next: me * late + R() * 16, acc: 0, sentAt: -99, box: null, need: null, out: shown[me] };
    d.onstart = () => { p.brain = newBrain(); if (max) d.rb.max = max; };
    p.read = () => { const v = d.view(); v.seed = seedB; const q = p.play ? p.play(v) : think(v, 0, p.brain, level); seedB = v.seed; if (!p.need && q.atk && !q.guard && v.phase === 'fight' && ['idle', 'walk'].includes(v.f[0].st)) p.need = { t, n: 0 }; return q; };
    return p;
  });
  const last = d => d.n >= rounds || (whole && matchOver(d.rb.w)); // whole = หยุดเมื่อจบตา
  const frame = p => {
    const { d } = p; if (!d.rb || d.done) { if (d.rb && !p.logged) { p.logged = d.n; logs.push({ me: p.me, n: d.n, hash: hashWorld(d.rb.w), loc: d.rb.loc.slice(), cur: d.rb.cur, st: d.stats(), rb: d.rb }); } if (!d.rb || !last(d)) d.ready(items[p.me]); }
    if (d.playing) p.logged = 0;
    p.acc += d.pace * 60 / fps; while (p.acc >= 1 - 1e-9) { p.acc -= 1; d.tick(p.read); }
    for (const e of d.events()) { p.out.push({ ...e, n: d.n, at: d.rb.cur }); if (p.need && e.type === 'swing' && e.id === 0) { press.push(t - p.need.t); p.need = null; } }
    if (p.need && t - p.need.t > 500) p.need = null;
    p.box = d.message(); onframe?.(p, t, P);
  };
  const send = p => { if (!p.box || t - p.sentAt < 33.3) return; p.sentAt = t; const m = JSON.stringify(p.box); worst.msg = Math.max(worst.msg || 0, m.length); p.box = null; if (R() >= loss) wire.push({ at: t + delay + (R() + R() - 1) * jitter, to: 1 - p.me, m }); };
  const run = until => { while (t < until) { t += 1; for (const p of P) { if (t >= p.next) { p.next += 1000 / fps; frame(p); } send(p); } for (let i = wire.length - 1; i >= 0; i--) if (wire[i].at <= t) { const [x] = wire.splice(i, 1); P[x.to].d.receive(JSON.parse(x.m)); } if (P.every(p => p.d.done && last(p.d) && p.logged)) break; } return t; };
  return { P, run, shown, press, logs, worst, get t() { return t; } };
}
// เดินใหม่จากปุ่มจริงของทั้งสองฝั่งรวดเดียว ไม่มีเน็ต ไม่มีการเดา = เฉลย
export function truth(items, logs) {
  const salt = logs[0]?.rb.w.salt; let w = createWorld({ items, salt }); const ev = [], hashes = [], ends = [];
  for (let n = 1; ; n++) {
    const a = logs.find(l => l.me === 0 && l.n === n), b = logs.find(l => l.me === 1 && l.n === n); if (!a || !b) return { ev, hashes, ends };
    if (n > 1) { if (matchOver(w)) w = createWorld({ items }); else { w = cloneWorld(w); nextRound(w, items); } }
    for (let k = 1; k <= a.cur; k++) { step(w, [unpack(a.loc[k]), unpack(b.loc[k])]); for (const e of w.events) ev.push({ ...e, n, at: k }); (hashes[n] ||= [])[k] = hashWorld(w); }
    ends.push({ n, a, b, hash: hashWorld(w) });
  }
}

/* เล่นครบทุกคู่ของที่ดีเลย์หนึ่ง แล้วเทียบกับเฉลย คืนสถิติไว้ทำตาราง */
export function sweep(delay, pairs, assert, flipEvent, o = {}) {
  const S = { delay, back: [], press: [], ticks: 0, stalls: 0, stallTicks: 0, resyncs: 0, rounds: 0, matches: 0, checks: 0, truth: 0, extra: 0, missing: 0, msg: 0, rtt: 0, gap: 0 };
  pairs.forEach((items, i) => {
    const L = link({ items, delay, jitter: Math.max(8, delay * .15), loss: .05, seed: i * 4 + delay, whole: true, late: 10 + i * 17, ...o }); L.run(900000); const T = truth(items, L.logs), tag = `${items} ${delay}ms`;
    assert.ok(L.P.every(p => p.d.done && matchOver(p.d.rb.w)), tag + ' ไม่จบ'); S.matches++; S.rounds += T.ends.length; S.msg = Math.max(S.msg, L.worst.msg);
    for (const { n, a, b, hash } of T.ends) { assert.equal(a.cur, b.cur, tag); assert.deepEqual([a.hash, b.hash], [hash, hash], tag); for (const l of [a, b]) { assert.deepEqual(l.rb.hashes, Object.assign([l.rb.hashes[0]], T.hashes[n].map((h, k) => k ? h : l.rb.hashes[0])), tag); const s = l.rb.stats; S.back.push(...s.back); S.ticks += s.ticks; S.stalls += s.stalls; S.stallTicks += s.stallTicks; } }
    for (const p of L.P) { S.resyncs += p.d.resyncs; S.checks += p.d.checks; S.rtt += p.d.rtt / 2; }
    for (const me of [0, 1]) {
      const c = {}, key = e => [e.n, e.type, e.id, e.to, e.move].join(); for (const e of T.ev) (c[key(me ? flipEvent(e) : e)] ||= [0, 0])[0]++; for (const e of L.shown[me]) (c[key(e)] ||= [0, 0])[1]++;
      for (const k in c) { const [t, s] = c[k], type = k.split(',')[1]; S.truth += t; if (s < t) S.missing += t - s; else S.extra += s - t; if (type === 'out' || type === 'round') assert.equal(s, t, `${tag} ${k}`); }
      const kos = l => l.filter(e => e.type === 'hit' && e.ko).length; assert.equal(kos(L.shown[me]), kos(T.ev), tag + ' ko');
    }
    S.press.push(...L.press);
  });
  const sort = l => [...l].sort((a, b) => a - b), avg = l => l.reduce((a, b) => a + b, 0) / l.length, q = (l, p) => sort(l)[Math.floor(l.length * p)], mins = S.ticks / 3600; S.rtt /= S.matches;
  console.log(`ขาเดียว ${delay} ms | ${S.matches} ตา ${S.rounds} ยก | ไปกลับวัดได้ ${S.rtt.toFixed(0)} ms | ย้อนเฉลี่ย ${avg(S.back).toFixed(1)} p95 ${q(S.back, .95)} tick | ครั้งที่ย้อน/นาที ${(S.back.length / mins).toFixed(0)} | หยุดรอ/นาที ${(S.stalls / mins).toFixed(1)} (${(S.stallTicks / mins * 16.67).toFixed(0)} ms) | กดถึงออกท่า ${avg(S.press).toFixed(0)} p95 ${q(S.press, .95)} ms (${S.press.length} ครั้ง) | เทียบสถานะ ${S.checks} ครั้ง ซ่อม ${S.resyncs} | เหตุการณ์จริง ${S.truth} หาย ${S.missing} เกิน ${S.extra} | ข้อความใหญ่สุด ${S.msg} B`);
  return S;
}
