// หลายเครื่องจำลองในห้องเดียว นาฬิกาจำลอง   ทุกข้อความผ่านตัวกลาง: ขาขึ้นของคนส่ง + ขาลงของคนรับ
import { Party } from '../../js/party.js'; import { unpack, hashWorld } from '../../js/net.js'; import { step, matchOver, ITEMS } from '../../js/sim.js'; import { brawl, newCrowd } from '../../js/crowd.js'; import { open, BURST } from '../../js/party.js'; import { rand } from './link.mjs';
// p.fps = ภาพต่อวินาทีของเครื่องนั้น
export function hall({ n = 4, delay = 20, jitter = 5, loss = 0, seed = 1, size = 3, order = true, links = {}, rounds = 99, items = Object.keys(ITEMS), late = 0, wait = 15000, map, drops = false } = {}) {
  const R = rand(seed * 7919 + 3), wire = [], H = { t: 0, P: [], ends: [], cards: new Map(), msg: 0, sent: 0, bytes: 0 }, one = i => links[i]?.delay ?? delay, wob = i => links[i]?.jitter ?? jitter;
  H.add = (id = 'p' + H.P.length, o = {}) => {
    const i = H.P.length, make = () => new Party({ me: id, now: () => H.t, rand: R, level: 'hard', wait }), d = make(), p = { i, id, d, up: true, hid: false, dead: false, box: new Map(), next: H.t + R() * 16 + late * i, acc: 0, sentAt: -99, lookAt: 0, last: [], out: [], brain: newCrowd(), lost: 0, all: 0, seed: 100 + seed * 31 + i * 977, cpu: 1, ends: [], ...o }; d.pick(items[i % items.length]); d.size = size; if (map) d.map = map; d.drops = drops;
    const wire1 = d => { d.onstart = c => { p.brain = newCrowd(); p.live = c.n; const k = JSON.stringify(c), had = H.cards.get(c.n); if (had && had !== k) H.clash = (H.clash || 0) + 1; H.cards.set(c.n, k); }; }; wire1(d); p.reload = () => { const d = p.d = make(); d.pick(items[i % items.length]); d.size = size; wire1(d); p.sentAt = -99; p.acc = 0; };
    p.read = () => { const v = p.d.view(); v.seed = p.seed; const q = p.play ? p.play(v) : brawl(v, 0, p.brain, 'hard'); p.seed = v.seed; return q; };
    H.P.push(p); return p;
  };
  for (let i = 0; i < n; i++) H.add();
  const frame = p => {
    const d = p.d; d.pulse(1000 / (p.fps || 60)); if (d.book) { p.acc = Math.min(p.acc + d.pace * p.cpu * 60 / (p.fps || 60), p.cap || BURST); while (p.acc >= 1 - 1e-9) { p.acc--; d.tick(p.read); } p.out.push(...d.events().map(e => ({ ...e, n: d.n }))); H.watch?.(p); if (d.seat >= 0 && p.gone?.[0] !== d.n && d.book.w.f[d.seat].out) p.gone = [d.n, d.book.cur - 45]; 
      if (d.done && p.logged !== d.n) { p.logged = d.n; if (d.seat >= 0) for (let k = d.book.base + 1; k <= Math.min(d.book.ended, p.gone?.[0] === d.n ? p.gone[1] : 1e9); k++) { p.all++; if (d.book.fin[k][d.seat] !== d.book.loc[k]) p.lost++; } p.ends.push([d.n, d.book.over, hashWorld(d.book.w)]); H.ends.push({ id: p.id, n: d.n, over: d.book.over, fin: d.book.fin.slice(0, d.book.ended + 1), ended: d.book.ended, hash: hashWorld(d.book.w), card: d.card, st: d.stats() }); if (d.n < rounds) d.ready(d.item); } }
    if (H.t - p.sentAt < (d.playing && !(d.seat < 0) ? Math.max(33.3, d.gap - 4) : 200)) return; p.sentAt = H.t; const m = JSON.stringify(d.message()); H.msg = Math.max(H.msg, m.length); H.sent++; H.bytes += m.length;
    if (p.up) for (const o of H.P) if (o !== p && !o.dead && R() >= loss) { let at = H.t + one(p.i) + one(o.i) + (R() + R() - 1) * (wob(p.i) + wob(o.i)); if (order) at = p.last[o.i] = Math.max(p.last[o.i] || 0, at); wire.push({ at, p, o, m }); }
  };
  H.leave = p => { p.dead = true; for (const o of H.P) o.box.delete(p.id); }; // ปิดหน้า ตัวส่งต่อบอกทุกคน
  H.cut = (p, on) => { p.up = !on; if (!on) for (const o of H.P) if (o !== p && !o.dead && o.up) { p.box.set(o.id, o.now); } };
  H.hide = (p, on) => { p.hid = on; p.d.hide(on); if (on) { p.sentAt = -99; frame(p); } };
  H.run = (ms, until) => {
    const end = H.t + ms; while (H.t < end) {
      H.t++; for (let i = wire.length - 1; i >= 0; i--) if (wire[i].at <= H.t) { const [x] = wire.splice(i, 1); if (x.o.up && x.p.up && !x.p.dead && !x.o.dead) x.o.box.set(x.p.id, JSON.parse(x.m)); }
      for (const p of H.P) if (!p.dead && !p.hid && H.t >= p.next) { p.next += 1000 / (p.fps || 60); if (!p.stall || H.t > p.stall) { p.d.look([...p.box].map(([peer, m]) => ({ peer, m })), p.up); frame(p); } else p.next = p.stall; }
      if (H.t % 10 === 0 && until?.()) return true;
    } return !until;
  };
  H.live = () => H.P.filter(p => !p.dead); H.host = () => H.live().filter(p => p.d.host).map(p => p.id); H.lobby = (ms = 4000) => H.run(ms); H.go = () => H.P.find(p => p.d.host && !p.dead).d.start(); return H;
}
// เดินใหม่จากบัญชีที่ปิดแล้วรวดเดียว = เฉลย
export function truth(e) { const w = open(e.card); for (let k = 1; k <= e.over; k++) step(w, k <= e.ended ? e.fin[k].map(unpack) : []); return hashWorld(w); }
// ทุกเครื่องที่จบยกเดียวกันต้องจบ tick เดียวกัน โลกเหมือนกัน และเท่ากับเฉลย
export function agree(H, assert) { const by = new Map(); for (const e of H.ends) (by.get(e.n) || by.set(e.n, []).get(e.n)).push(e); for (const [n, l] of by) for (const e of l) { assert.deepEqual([e.over, e.hash], [l[0].over, l[0].hash], `ยก ${n} ${e.id} ไม่ตรง ${l[0].id}`); assert.equal(truth(e), e.hash, `ยก ${n} ${e.id} ไม่ตรงเฉลย`); } assert.ok(!H.clash, 'ใบเริ่มยกไม่ตรงกัน'); return by; }
