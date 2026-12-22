// สองเครื่องจำลองบนเน็ตปลอม ใช้นาฬิกาจำลอง จึงเร็วและได้ผลเดิมทุกครั้ง
import { Duel, unpack, hashWorld, cloneWorld } from '../../js/net.js';
import { createWorld, step, nextRound, matchOver, NONE } from '../../js/sim.js'; import { think, newBrain } from '../../js/bot.js';
export const rand = s => () => (s = s * 48271 % 2147483647) / 2147483647;
export function link({ items = ['glove', 'umb'], delay = 60, jitter = 10, loss = .05, seed = 1, rounds = 9, level = 'hard', late = 40, input = 2, fps = 60, onframe, keep = true, max } = {}) {
  const R = rand(seed * 7919 + 3); let t = 0; const wire = [], shown = [[], []], press = [], logs = [], worst = { view: 0 };
  const P = [0, 1].map(me => {
    const d = new Duel({ me, now: () => t, delay: input }); let seedB = 100 + seed * 31 + me * 977;
    const p = { d, me, brain: newBrain(), next: me * late + R() * 16, acc: 0, sentAt: -99, box: null, need: null, out: shown[me] };
    d.onstart = () => { p.brain = newBrain(); if (max) d.rb.max = max; };
    p.read = () => { const v = d.view(); v.seed = seedB; const q = p.play ? p.play(v) : think(v, 0, p.brain, level); seedB = v.seed; if (!p.need && q.atk && !q.guard && v.phase === 'fight' && ['idle', 'walk'].includes(v.f[0].st)) p.need = { t, n: 0 }; return q; };
    return p;
  });
  const frame = p => {
    const { d } = p; if (!d.rb || d.done) { if (d.rb && !p.logged) { p.logged = d.n; logs.push({ me: p.me, n: d.n, hash: hashWorld(d.rb.w), loc: d.rb.loc.slice(), cur: d.rb.cur, st: d.stats(), rb: d.rb }); } if (!d.rb || (d.n < rounds && !(p.stop && p.stop()))) d.ready(items[p.me]); }
    if (d.playing) p.logged = 0;
    p.acc += d.pace * 60 / fps; while (p.acc >= 1 - 1e-9) { p.acc -= 1; d.tick(p.read); }
    for (const e of d.events()) { p.out.push({ ...e, n: d.n, at: d.rb.cur }); if (p.need && e.type === 'swing' && e.id === 0) { press.push(t - p.need.t); p.need = null; } }
    if (p.need && t - p.need.t > 500) p.need = null;
    p.box = d.message(); onframe?.(p, t, P);
  };
  const send = p => { if (!p.box || t - p.sentAt < 33.3) return; p.sentAt = t; const m = JSON.stringify(p.box); worst.msg = Math.max(worst.msg || 0, m.length); p.box = null; if (R() >= loss) wire.push({ at: t + delay + (R() + R() - 1) * jitter, to: 1 - p.me, m }); };
  const run = until => { while (t < until) { t += 1; for (const p of P) { if (t >= p.next) { p.next += 1000 / fps; frame(p); } send(p); } for (let i = wire.length - 1; i >= 0; i--) if (wire[i].at <= t) { const [x] = wire.splice(i, 1); P[x.to].d.receive(JSON.parse(x.m)); } if (P.every(p => p.d.done && p.d.n >= rounds && p.logged)) break; } return t; };
  return { P, run, shown, press, logs, worst, get t() { return t; } };
}
// เดินใหม่จากปุ่มจริงของทั้งสองฝั่งรวดเดียว ไม่มีเน็ต ไม่มีการเดา = เฉลย
export function truth(items, logs) {
  let w = createWorld({ items }); const ev = [], hashes = [], ends = [];
  for (let n = 1; ; n++) {
    const a = logs.find(l => l.me === 0 && l.n === n), b = logs.find(l => l.me === 1 && l.n === n); if (!a || !b) return { ev, hashes, ends };
    if (n > 1) { if (matchOver(w)) w = createWorld({ items }); else { w = cloneWorld(w); nextRound(w, items); } }
    for (let k = 1; k <= a.cur; k++) { step(w, [unpack(a.loc[k]), unpack(b.loc[k])]); for (const e of w.events) ev.push({ ...e, n, at: k }); (hashes[n] ||= [])[k] = hashWorld(w); }
    ends.push({ n, a, b, hash: hashWorld(w) });
  }
}
