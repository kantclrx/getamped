// ตะลุมบอนออนไลน์ 3-8 คน   ทุกเครื่องส่งปุ่มให้กันตรงๆ แล้วเดากับย้อนเหมือนสู้สองคน (net.js)
// ต่างกันที่มีเจ้าห้องคอย "ปิดบัญชี" ว่าแต่ละ tick ใครกดอะไร ทุกเครื่องเดินตามบัญชีนั้น จึงตรงกันแม้มีคนช้า หลุด หรือออก
// ไฟล์นี้ไม่รู้จักเว็บหรือห้อง รับส่งเป็นก้อนข้อมูลเฉยๆ จึงทดสอบใน node ได้
import { createWorld, nextRound, matchOver, step, NONE, ITEMS } from './sim.js'; import { KITS } from './kits/index.js';
import { pack, unpack, REST, toText, fromText, cloneWorld, hashWorld, TAIL, Rollback } from './net.js';
import { brawl, newCrowd } from './crowd.js'; import { HOME, isMap, isSalt, suits } from './maps.js';

export const BURST = 15, BACK = 600; // เครื่องวาดช้าเดินได้มากสุดกี่ tick ต่อภาพ   คนที่บอตเล่นแทนต้องเดินทันกี่ ms ติดกันถึงได้ตัวคืน (หลุดซ้ำใน 10 วินาทีต้องพิสูจน์นานขึ้น ไม่เกิน 1.4 วินาที)
export const HOLD = 15, AWAY = 60, SEATS = 8, ROOM = 12, MARK = 30; // รอปุ่มคนช้ากี่ tick   เงียบนานแค่ไหนบอตเล่นแทน   ที่นั่งมากสุด   เทียบลายนิ้วมือทุกกี่ tick   ROOM = คนในห้องรวมคนดู
// เกิน 4 คน: ทั้งห้องส่งรวมกันไม่เกิน RATE ข้อความต่อวินาที (โควตาฟรีเล่นได้นานเท่าสี่คน)   เก็บโลกสำรองทุก 3 tick แทนทุก tick (ต้องหาร MARK ลงตัว) ย้อนแล้วคัดลอกโลกน้อยลง
export const RATE = 120, thin = n => n > 4 ? 3 : 1;
const KEEP = 180, near_ = n => n > 4 ? Math.floor(400 / n) : 100, far_ = n => n > 4 ? Math.floor(520 / n) : 130, ONCE = 0b11110 << 10, sure = e => e.type === 'out' || e.type === 'round' || (e.type === 'hit' && e.ko);
const int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b, spot = w => w.f.map(f => [f.x, f.y, f.z]), isItem = v => typeof v === 'string' && Object.hasOwn(ITEMS, v), isId = v => typeof v === 'string' && /^[\w-]{1,24}$/.test(v);

/* ---------- มุมมอง: ตัวเราต้องเป็นลำดับ 0 เสมอ ที่เหลือเรียงตามที่นั่ง ---------- */
export const WHO = new Set(['id', 'by', 'markBy', 'winner', 'tg', 'pr']); const SAID = new Set(['id', 'to', 'a', 'b', 'winner']), ROW = new Set(['f', 'wins']);
// เกิน 4 คน: แค่สลับเรากับที่นั่ง 0 คนเดียวกันจึงได้รูปทรงกับสีเดียวกันบนทุกเครื่อง (ยกเว้นคนที่นั่ง 0)
export const seatsFrom = (n, me) => { const l = Array.from({ length: n }, (_, i) => i); if (n > 4 && me > 0) { l[0] = me; l[me] = 0; return l; } return me > 0 ? [me, ...l.filter(i => i !== me)] : l; }; // ลำดับบนจอ -> ที่นั่งจริง
function turn(v, to, from, key = '', who = WHO) {
  if (typeof v === 'number') return who.has(key) && v >= 0 && v < to.length ? to[v] : v; if (typeof v !== 'object' || v === null) return v;
  if (Array.isArray(v)) return key === 'hits' ? v.map(x => to[x] ?? x) : ROW.has(key) ? from.map(i => turn(v[i], to, from, '', who)) : v.map(x => turn(x, to, from, '', who));
  const o = {}; for (const k in v) o[k] = turn(v[k], to, from, k, who); return o;
}
const maps = (n, me) => { const from = seatsFrom(n, me), to = []; from.forEach((s, i) => { to[s] = i; }); return [to, from]; };
export const turnWorld = (w, me) => turn(w, ...maps(w.f.length, me));
export const turnEvent = (e, n, me) => turn(e, ...maps(n, me), '', SAID);

/* ---------- ใบเริ่มยก: ทุกเครื่องสร้างโลกจากใบนี้ ไม่ใช่จากโลกเดิมของตัวเอง ---------- */
export function open(card) {
  const w = createWorld({ items: card.items, map: card.map, salt: card.salt, drops: !!card.drops }); w.wins = [...card.wins]; w.round = card.round - 1; w.f.forEach((f, i) => { f.ult = card.ult[i]; f.dealt = card.dealt[i]; if (card.kept?.[i]) f.k = KITS[f.item]?.state?.(card.kept[i]) ?? f.k; }); nextRound(w, card.items); return w;
}
export function readCard(c) {
  if (!c || typeof c !== 'object' || !int(c.n, 1, 1e6) || !int(c.round, 1, 99) || !Array.isArray(c.items) || !isMap(c.map) || !isSalt(c.salt) || c.drops !== undefined && c.drops !== 1) return null; const n = c.items.length, nums = (l, max) => Array.isArray(l) && l.length === n && l.every(v => typeof v === 'number' && v >= 0 && v <= max);
  return n >= 2 && n <= SEATS && c.items.every(isItem) && nums(c.wins, 2) && nums(c.ult, 1e4) && nums(c.dealt, 1e7) && Array.isArray(c.seats) && c.seats.length === n && c.seats.every(s => s === '' || isId(s)) ? { n: c.n, round: c.round, map: c.map, salt: c.salt, ...(c.drops ? { drops: 1 } : {}), items: [...c.items], wins: [...c.wins], ult: [...c.ult], dealt: [...c.dealt], ...(Array.isArray(c.kept) && nums(c.kept, 1e6) ? { kept: [...c.kept] } : {}), seats: [...c.seats] } : null;
}

/* ---------- หนึ่งยก ---------- */
export class Book {
  // seat = ที่นั่งของเรา  -1 = นั่งดู
  constructor({ card, seat, delay = 2, max = 40 }) {
    const w = open(card), N = card.items.length; Object.assign(this, { card, seat, delay, max, N, loc: [], fin: [], seen: card.items.map(() => []), top: card.items.map(() => 0), stats: { ticks: 0, stalls: 0, stallTicks: 0, back: [], backN: 0 }, stuck: false, chasing: false, front: 0, told: new Map(), out: [], drift: 0 });
    const t = cloneWorld(w); let n = 0; while (t.phase === 'ready' && n < 900) { step(t, []); n++; } this.gap = thin(N); this.base = Math.max(0, n - 1); // ก่อนระฆังดังปุ่มไม่มีผล ปิดบัญชีไว้ล่วงหน้าได้
    for (let k = 1; k <= this.base; k++) this.fin[k] = card.items.map(() => REST); this.fc = this.base; this.reset(w);
  }
  reset(w = open(this.card)) { Object.assign(this, { w: cloneWorld(w), cur: 0, cf: 0, over: 0, ended: 0, dirty: 0, used: [], evs: [], hashes: {}, log: [], outs: [], snaps: { 0: w }, off: w.f.map(() => [0, 0, 0]) }); for (let k = 0; k <= this.delay; k++) this.loc[k] ??= REST; }
  get done() { return this.over > 0 && this.cur >= this.over; }
  guess(s, k) {
    if (k <= this.fc) return this.fin[k][s]; if (s === this.seat) return this.loc[k] ?? REST; const q = this.seen[s]; if (q[k] !== undefined) return q[k];
    let j = Math.min(k, this.top[s]); while (j > this.fc && q[j] === undefined) j--; return (j > this.fc ? q[j] : this.fin[this.fc]?.[s] ?? REST) & ~ONCE;
  }
  tick(read, mind) {
    this.flush(); if (this.done) return false; this.stats.ticks++;
    if (this.cur < this.front - 30 && this.cur < this.fc - 12 && !this.over) return this.chase(90); // front = เจ้าห้องเดินถึงไหนแล้ว
    this.chasing = false;
    if (!this.over && this.cur + 1 - this.fc > this.max) { this.stats.stallTicks++; if (!this.stuck) this.stats.stalls++; this.stuck = true; return false; }
    this.stuck = false; const k = this.cur + 1 + this.delay; if (this.seat >= 0) this.loc[k] = pack(read()); mind?.(k); this.sim(++this.cur); for (const o of this.off) for (let i = 0; i < 3; i++) o[i] *= .8;
    this.confirm(); return true;
  }
  // ตามหลังบัญชีอยู่ไกล (เพิ่งเข้ามาดู หรือเพิ่งเปิดจอ): เดินรวดเดียวตามบัญชี ไม่ต้องเดา ไม่เล่นเอฟเฟกต์
  chase(n) {
    this.chasing = true; for (const l of this.log) l.lost = false;
    while (n-- > 0 && this.cur < this.fc - 2 && !this.over) { const k = ++this.cur; for (const e of step(this.w, this.fin[k].map(unpack))) if (e.type === 'round') this.shut(k, e); else if (e.type === 'out') this.outs[e.id] = k; if (k % MARK === 0) this.hashes[k] = hashWorld(this.w); }
    this.cf = this.cur; this.snaps = { [this.cur]: cloneWorld(this.w) }; this.evs = []; this.used = []; this.dirty = 0; for (const o of this.off) o.fill(0); for (let k = this.cur; k <= this.cur + this.delay; k++) this.loc[k] ??= REST; return true;
  }
  shut(k, e) { this.ended = k; this.over = k + TAIL(e.winner); }
  sim(k) {
    const u = this.used[k] = this.w.f.map((_, s) => this.guess(s, k)), ev = step(this.w, u.map(unpack)).slice(); this.evs[k] = ev; if (k % this.gap === 0) this.snaps[k] = cloneWorld(this.w); else delete this.snaps[k]; for (const e of ev) if (!sure(e)) this.show(e, k);
  }
  // โลกหลัง tick ที่ k: เริ่มจากตัวสำรองที่ใกล้ที่สุดก่อนหน้า แล้วเดินซ้ำด้วยปุ่มเดิม   ไม่มีแล้ว = null
  at(k) { let j = k; while (j > 0 && !this.snaps[j] && k - j < this.gap) j--; if (!this.snaps[j]) return null; const w = cloneWorld(this.snaps[j]); while (j < k) step(w, this.used[++j].map(unpack)); return w; }
  // ปุ่มใหม่หรือบัญชีใหม่ไม่ตรงกับที่เดา: ย้อนครั้งเดียวต่อภาพ ไม่ว่าจะมีข้อความเข้ามากี่ก้อน
  flush() {
    const from = this.dirty; this.dirty = 0; if (!from) return; if (this.over && from > this.ended) return this.confirm(); let bad = 0;
    for (let k = Math.max(from, this.cf + 1); k <= this.cur && !bad; k++) for (let s = 0; s < this.N; s++) if (this.guess(s, k) !== this.used[k][s]) { bad = k; break; }
    if (bad) {
      const old = spot(this.w); this.stats.back.push(this.cur - bad + 1); this.stats.backN++; if (this.stats.back.length > 3000) this.stats.back.shift(); for (const l of this.log) if (l.k >= bad) l.lost = true;
      this.w = this.at(bad - 1); for (let k = bad; k <= this.cur; k++) this.sim(k); this.ease(old);
    }
    this.confirm();
  }
  confirm() {
    for (;;) {
      if (this.cf >= (this.over ? this.cur : Math.min(this.fc, this.cur))) break; const k = ++this.cf; delete this.snaps[k - KEEP]; if (k % MARK === 0) this.hashes[k] = hashWorld(this.snaps[k]);
      for (const e of this.evs[k] || []) if (sure(e)) { if (e.type === 'out') this.outs[e.id] = k; const key = `${e.type} ${e.id} ${e.to} ${e.winner}`; if (!(Math.abs(this.told.get(key) - k) < 60)) this.out.push(e); this.told.set(key, k); if (e.type === 'round') this.shut(k, e); } delete this.evs[k];
    }
    if (this.log.length > 60) this.log = this.log.filter(l => l.lost ? l.k > this.cur - 40 : l.k > this.cf);
  }
  touch(k) { this.dirty = this.dirty ? Math.min(this.dirty, k) : k; }
  // ปุ่มที่เจ้าตัวส่งมาเอง ใช้เดาได้ทันที แต่ยังไม่นับจนกว่าเจ้าห้องจะปิดบัญชี
  take(s, b, list) { if (s === this.seat) return; list.forEach((n, i) => { const k = b + i; if (k <= this.fc || k > this.cur + 240 || this.seen[s][k] === n) return; this.seen[s][k] = n; this.top[s] = Math.max(this.top[s], k); this.touch(k); }); }
  add(row) { this.fin[++this.fc] = row; this.touch(this.fc); }
  rows(from, to) { const l = []; for (let k = from; k <= Math.min(to, this.fc); k++) l.push(...this.fin[k]); return toText(l); }
  read(from, text) { const l = fromText(text); for (let i = 0, k = from; i + this.N <= l.length; i += this.N, k++) if (k === this.fc + 1) this.add(l.slice(i, i + this.N)); }
  mine() { return this.seat < 0 ? [] : this.loc.slice(this.fc + 1, this.cur + this.delay + 1); }
  // เจ้าห้องคนใหม่เริ่มบัญชีจาก tick ที่ base ของที่เกินมาใช้ไม่ได้แล้ว
  rewind(base) {
    base = Math.max(base, this.base); if (this.fc <= base) return; this.fin.length = base + 1; this.fc = base; for (const k in this.hashes) if (k > base) delete this.hashes[k];
    if (this.cf <= base) return this.touch(base + 1); const w = this.at(base); if (!w) { this.out.length = 0; return this.reset(); }
    this.cf = base; this.outs = this.outs.map(k => k > base ? 0 : k); if (this.ended > base) this.over = this.ended = 0; const old = spot(this.w); for (const l of this.log) if (l.k > base) l.lost = true; this.w = w; for (let k = base + 1; k <= this.cur; k++) this.sim(k); this.ease(old); this.confirm();
  }
  // true/false = ตรง/ไม่ตรงกับเจ้าห้อง   ไม่ตรง (ไม่ควรเกิด) = เดินใหม่จากใบเริ่มยกครั้งเดียว ยกหน้าเริ่มจากใบใหม่อยู่แล้ว
  check(k, h) { if (k > this.cf || this.hashes[k] === undefined) return undefined; if (this.hashes[k] === h) return true; if (!this.drift++) this.reset(); return false; }
  view() {
    const v = this.seat > 0 ? turnWorld(this.w, this.seat) : cloneWorld(this.w); v.events = []; const from = seatsFrom(this.N, this.seat);
    v.f.forEach((f, i) => { const o = this.off[from[i]]; if (f.out) return; const y = f.y; f.x += o[0]; f.y += o[1]; f.z += o[2]; if (y >= 0 && f.y < 0) f.y = 0; }); return v;
  }
  events() { const l = this.out; this.out = []; return this.seat > 0 ? l.map(e => turnEvent(e, this.N, this.seat)) : l; }
}
for (const k of ['show', 'ease']) Book.prototype[k] = Rollback.prototype[k];

/* ---------- ทั้งห้อง: ใครเป็นเจ้าห้อง ใครนั่งไหน เริ่มยก ปิดบัญชี และรับช่วงต่อ ---------- */
export class Party {
  constructor({ me, now = () => performance.now(), delay = 2, level = 'mid', rand = Math.random, wait = 15000 }) {
    Object.assign(this, { me, now, delay, level, rand, wait, s: Math.floor(rand() * 1e9), q: 0, ep: 0, lead: '', r: 0, order: [], phase: 'lobby', size: 3, card: null, book: null, bases: [], peers: new Map(), item: 'glove', map: HOME, drops: false, ready_: 0, up: false, upAt: now(), born: now(), hid: false, crowd: [], seed: 1, got: [], away: [], endAt: 0, ahead: 0, raw: 0, fresh: true, rtt: 0, rests: 0, trial: [], need: [], backAt: [], frame: 0 });
    this.onstart = () => {}; this.onend = () => {};
  }
  get host() { return this.lead === this.me; }
  get seat() { return this.book ? this.book.seat : -1; }
  get playing() { return !!this.book && !this.book.done; }
  get done() { return !!this.book && this.book.done; }
  get n() { return this.card?.n || 0; }
  // อยู่หน้าห้อง (ยังไม่เริ่ม หรือจบตาแล้ว): เลือกของ เปลี่ยนฉาก เปลี่ยนจำนวนคนได้ เจ้าห้องเป็นคนกดเริ่ม
  get free() { return this.phase === 'lobby' || this.done && matchOver(this.book.w); }
  get waiting() { return !!this.card && this.ready_ === this.n + 1; }
  // เราเพิ่งกลับมา แต่ตานี้คนอื่นจบกันไปแล้ว: ตามบัญชีเงียบๆ ไม่ต้องฉายยกเก่า
  get stale() { return this.playing && [...this.peers.values()].some(p => p.o && p.n === this.n); }
  // ใครยังอยู่จริง: อยู่ในห้อง ไม่ได้สลับไปหน้าอื่น และเพิ่งได้ยินเสียง (นับใหม่ทุกครั้งที่เน็ตเราเองเพิ่งกลับมา)
  alive(id) { if (id === this.me) return !this.hid; const p = this.peers.get(id); return !!p && !p.hid && this.now() - Math.max(p.heard, this.upAt) < (this.playing ? 1500 : 5000); }
  people() { return this.order.filter(id => id === this.me || this.peers.has(id)); }
  isReady(id) { return id === this.me ? this.waiting : this.peers.get(id)?.rd === this.n + 1; }

  /* ---------- รับ ---------- */
  // list = [{ peer, m }] ทุกคนในห้องที่เกมรุ่นเดียวกัน   up = เน็ตเราต่ออยู่ไหม
  look(list, up) {
    const t = this.now(); if (up && !this.up) this.upAt = t; this.up = up; const here = new Set();
    for (const { peer, m } of list) { if (!isId(peer) || peer === this.me) continue; here.add(peer); this.hear(peer, m); } if (up) for (const id of this.peers.keys()) if (!here.has(id)) this.peers.delete(id);
    this.choose(); if (this.host) this.manage();
  }
  hear(id, m) {
    if (!m || typeof m !== 'object' || !int(m.q, 1, 1e9) || !int(m.s, 0, 1e9)) return; const t = this.now(); let p = this.peers.get(id); if (!p || p.s !== m.s) this.peers.set(id, p = { s: m.s, q: 0, heard: t, rtt: 0, raw: 0, sent: new Map() }); if (m.q <= p.q) return;
    Object.assign(p, { q: m.q, heard: t, hid: m.h === 1, rd: int(m.rd, 0, 1e6) ? m.rd : 0, o: m.o === 1, it: isItem(m.it) ? m.it : p.it, ep: int(m.ep, 0, 1e6) ? m.ep : 0, n: int(m.n, 0, 1e6) ? m.n : 0, a: int(m.a, 0, 1e6) ? m.a : 0, f: int(m.f, 0, 1e6) ? m.f : 0, r: int(m.r, 0, 1e6) ? m.r : 0 }); const L = m.L && typeof m.L === 'object' ? m.L : null;
    if (L && p.ep > 0 && (p.ep > this.ep || (p.ep === this.ep && this.lead !== id && (!this.lead || id < this.lead)))) { this.ep = p.ep; this.lead = id; this.r = 0; this.fresh = true; }
    const echo = L ? L.e?.[this.me] : this.host ? m.e : null; if (Array.isArray(echo) && int(echo[1], 0, 9999) && p.sent.has(echo[0])) { const v = Math.max(0, t - p.sent.get(echo[0]) - echo[1]); p.rtt = p.rtt ? p.rtt + (v - p.rtt) * .1 : v || 1; for (const k of p.sent.keys()) if (k <= echo[0]) p.sent.delete(k); else break; }
    if (L && this.lead === id && p.ep === this.ep) this.obey(p, m, L, echo);
    const b = this.book; if (b && p.n === this.n) { const s = this.card.seats.indexOf(id); if (s >= 0 && Array.isArray(m.i) && int(m.i[0], 1, 1e6) && typeof m.i[1] === 'string' && m.i[1].length < 900) { b.take(s, m.i[0], fromText(m.i[1])); if (this.host) this.back(s, p.f + b.delay - b.cur); } p.raw = b.cur - p.f; }
  }
  // เจ้าห้องฟังว่าคนนี้ยังเดินทันไหม   late = ปุ่มใหม่สุดของเขาเทียบกับเวลาเรา (ติดลบ = มาช้า)
  // ห้ามดูจากปุ่มที่รับเข้าบัญชีได้: ตอนบอตเล่นแทน บัญชีปิดล่วงหน้าไปแล้ว ปุ่มที่มาทันเวลาก็ยังตกบัญชีทุกอัน เขาจะไม่มีวันได้ตัวคืน
  back(s, late) {
    const b = this.book, t = this.now(); if (!this.gone(s)) { if (b.top[s] > b.cur - HOLD + 1) this.got[s] = Math.max(this.got[s] ?? 0, b.fc); return; }
    const q = this.trial[s]; if (late <= 3 - HOLD || !q || t - q[1] > 500) { this.trial[s] = late > 3 - HOLD ? [t, t] : null; return; } q[1] = t; if (t - q[0] < (this.need[s] || BACK)) return; // ตามไม่ทันหรือเงียบไปครึ่งวินาที เริ่มนับใหม่
    this.got[s] = b.fc; this.trial[s] = null; this.backAt[s] = t;
  }
  gone(s) { return this.book.fc - (this.got[s] ?? -999) > AWAY; }
  // ทำตามเจ้าห้อง
  obey(p, m, L, echo) {
    if (L.S && typeof L.S === 'object' && L.r !== this.r && int(L.r, 1, 1e6)) {
      const S = L.S, c = S.c ? readCard(S.c) : null; if (!Array.isArray(S.o) || S.o.length > 16 || !S.o.every(isId) || (S.c && !c)) return; if (!c && this.card) { this.lead = ''; return; }
      this.r = L.r; this.order = [...S.o]; this.size = int(S.z, 3, SEATS) ? S.z : 3; if (isMap(S.m)) this.map = S.m; this.phase = c ? 'play' : 'lobby'; if (!c) { this.card = this.book = null; } else if (!this.card || c.n !== this.n || !this.book || JSON.stringify(c) !== JSON.stringify(this.card)) this.begin(c); // เลขยกเดียวกันแต่คนละใบ = มีเจ้าห้องสองคนแจกพร้อมกัน เอาใบของคนที่ชนะ
    }
    const b = this.book; if (L.r !== this.r || !b || p.n !== this.n) return;
    b.front = p.f; this.trace(Array.isArray(L.b) ? L.b.slice(0, 40).filter(x => Array.isArray(x) && int(x[0], 1, 1e6) && int(x[1], 0, 1e6) && isId(x[2])) : []);
    for (const g of [L.g, L.w]) if (Array.isArray(g) && int(g[0], 1, 1e6) && typeof g[1] === 'string' && g[1].length < 4000) b.read(g[0], g[1]);
    if (L.x && typeof L.x === 'object' && int(L.x.k, 1, 1e6)) for (let s = 0; s < b.N; s++) if (typeof L.x[s] === 'string' && L.x[s].length < 900) b.take(s, L.x.k, fromText(L.x[s]));
    this.away = Array.isArray(L.a) ? L.a.filter(s => int(s, 0, SEATS - 1)) : []; this.endAt = int(L.t, 0, 60000) ? this.now() + L.t : 0; if (Array.isArray(L.h) && int(L.h[0], 1, 1e6)) b.check(L.h[0], L.h[1]);
    if (!b.done && !b.chasing && Array.isArray(echo) && int(echo[2], -9999, 9999)) { const a = (b.cur - p.f - echo[2]) / 2; this.ahead = this.fresh ? a : this.ahead + (a - this.ahead) * .15; this.fresh = false; } this.rtt = p.rtt;
  }

  // ที่มาของบัญชี = [เลขรุ่น, ปิดต่อจาก tick ไหน, ใครปิด] เรียงกัน   สองคนรับช่วงพร้อมกันได้เลขรุ่นเดียวกัน ดูแค่เลขรุ่นจึงไม่พอ
  // ที่มาไม่เหมือนเจ้าห้อง: ย้อนไปถึงจุดสุดท้ายที่ยังเหมือนกัน แล้วรับบัญชีของเจ้าห้องต่อจากนั้น
  trace(l) { const has = (a, x) => a.some(y => String(y) === String(x)), odd = [...l.filter(x => !has(this.bases, x)), ...this.bases.filter(x => !has(l, x))]; if (!odd.length) return; this.bases = l.map(x => x.slice(0, 3)); this.book.rewind(Math.min(...odd.map(x => x[1]))); }
  mark() { this.bases.push([this.ep, this.book.fc, this.me.slice(0, 6)]); }

  /* ---------- เลือกเจ้าห้อง ---------- */
  choose() {
    if (!this.up || this.hid) return; const t = this.now(); if (this.lead && this.alive(this.lead)) return;
    if (!this.card && [...this.peers].some(([id, p]) => p.n > 0 && this.alive(id))) return; // เขาเล่นกันอยู่ ให้คนที่มีโลกอยู่ในมือเป็นเจ้าห้อง
    if (!this.lead && t - Math.max(this.born, this.upAt) < 1200) return; if (this.lead && t - this.upAt < 1500) return; // เพิ่งเข้ามา: ฟังก่อนว่ามีเจ้าห้องอยู่แล้วไหม
    const all = [this.me, ...this.peers.keys()].filter(id => this.alive(id)).sort(), seats = this.card?.seats || [], line = [...seats, ...this.order].filter(id => all.includes(id)); if ((line[0] || all[0]) === this.me) this.claim();
  }
  claim() {
    this.ep = Math.max(this.ep, ...[...this.peers.values()].map(p => p.ep || 0)) + 1; this.lead = this.me; this.r = Math.max(this.r, ...[...this.peers.values()].map(p => p.r || 0)) + 1; this.crowd = []; this.trial = []; this.seed = 1 + Math.floor(this.rand() * 1e9); this.ahead = 0; this.rests = this.now();
    const b = this.book; if (!b) return; this.mark(); this.got = this.card.seats.map(id => id && this.alive(id) ? b.fc : -AWAY * 2);
  }

  /* ---------- งานของเจ้าห้อง ---------- */
  change() { this.r++; }
  manage() {
    if (!this.host) return; const before = String(this.order), gone = id => id !== this.me && !this.peers.has(id), seated = this.card?.seats || [];
    this.order = this.order.filter(id => !gone(id) || seated.includes(id)); for (const id of [this.me, ...[...this.peers.keys()].sort()]) if (!this.order.includes(id) && this.order.length < ROOM) this.order.push(id); if (String(this.order) !== before) this.change();
    if (!this.done) { this.rests = this.now(); this.endAt = 0; return; }
    // จบยก: ครบทุกคนที่อยู่ก็เริ่ม   มีคนพร้อมแล้วแต่คนอื่นเงียบ รอไม่เกินเวลาที่กำหนด
    const now = this.now(), line = matchOver(this.book.w) ? this.people() : this.people().filter(id => seated.includes(id)), here = line.filter(id => this.alive(id)), yes = here.filter(id => this.isReady(id)); if (!yes.length) { this.rests = now; this.endAt = 0; return; } this.endAt = this.rests + this.wait * (this.free ? 3 : 1); if (yes.length === here.length || now >= this.endAt) this.next();
  }
  // เจ้าห้องกดเริ่ม
  start() { if (!this.host || !this.free) return false; this.deal(); return true; }
  resize(n) { if (this.host && this.free) { this.size = int(n, 3, SEATS) ? n : 3; this.change(); } }
  place(map) { if (this.host && this.free && isMap(map) && map !== this.map) { this.map = map; this.change(); } }
  itemOf(id) { return id === this.me ? this.item : this.peers.get(id)?.it || 'glove'; }
  bots(items) { return items.map((it, i) => { if (it) return it; const free = Object.keys(ITEMS).filter(k => !items.includes(k)); return items[i] = free[Math.floor(this.rand() * free.length)]; }); }
  deal() { // ตาใหม่
    const here = this.people().filter(id => this.alive(id)).slice(0, SEATS), n = Math.max(this.size, here.length), seats = Array.from({ length: n }, (_, i) => here[i] || ''), z = seats.map(() => 0);
    this.write({ n: this.n + 1, round: 1, map: suits(this.map, n), salt: Math.floor(this.rand() * 2 ** 31), ...(this.drops ? { drops: 1 } : {}), items: this.bots(seats.map(id => id && this.itemOf(id))), wins: z, ult: z, dealt: z, seats });
  }
  next() { const w = this.book.w; if (matchOver(w)) return this.deal(); const r = w.winner, kept = w.f.map(f => f.k && KITS[f.item]?.keep?.(f.k) || 0); this.write({ n: this.n + 1, round: w.round + 1, map: w.map, salt: w.salt, ...(w.drop ? { drops: 1 } : {}), items: this.bots(this.card.seats.map((id, i) => id && this.peers.has(id) || id === this.me ? this.itemOf(id) : i !== r && this.rand() < .35 ? '' : w.f[i].item)), wins: [...w.wins], ult: w.f.map(f => f.ult), dealt: w.f.map(f => f.dealt), ...(kept.some(v => v) ? { kept } : {}), seats: [...this.card.seats] }); }
  write(card) { this.phase = 'play'; this.change(); this.begin(card); this.mark(); this.crowd = []; this.got = card.seats.map(id => id ? this.book.base : -1); }
  begin(card) { this.card = card; this.book = new Book({ card, seat: card.seats.indexOf(this.me), delay: this.delay }); this.bases = []; this.away = []; this.trial = []; this.ahead = 0; this.fresh = true; this.endAt = 0; this.told = false; this.onstart(card); }
  mind(s) { // บอตคิดที่เครื่องเจ้าห้องเครื่องเดียว   ตัวสุ่มแยกจากโลก ไม่งั้นโลกเจ้าห้องจะไม่เหมือนคนอื่น
    const w = this.book.w, was = w.seed; w.seed = this.seed; const q = pack(brawl(w, s, this.crowd[s] ||= newCrowd(), this.level)); this.seed = w.seed; w.seed = was; return q;
  }
  close() {
    const b = this.book, seats = this.card.seats; if (!this.up || this.hid) return; // ตกรอบแล้วไม่ต้องรอปุ่ม
    while (b.fc < b.cur + b.delay && !b.over) {
      const k = b.fc + 1, row = []; let hold = false;
      for (let s = 0; s < b.N && !hold; s++) {
        const id = seats[s], v = s === b.seat ? b.loc[k] ?? REST : b.seen[s][k]; if (b.outs[s]) { row.push(REST); this.got[s] = k; continue; }
        const lost = s !== b.seat && id && (k - (this.got[s] ?? -999) > AWAY || !this.peers.has(id)); if (lost) { row.push(this.mind(s)); continue; } // บอตเล่นแทนอยู่ก็เล่นคนเดียว ไม่ปนกับปุ่มที่หลงมาทัน จนกว่า back() จะคืนตัวให้
        if (v !== undefined) { row.push(v); if (id) this.got[s] = k; continue; }
        if (!id) row.push(this.mind(s)); else if (b.cur - k >= HOLD) row.push(b.guess(s, k)); else hold = true;
      }
      if (hold) break; b.add(row);
    }
    const was = this.away; this.away = seats.map((id, s) => s).filter(s => seats[s] && s !== b.seat && !b.outs[s] && (this.gone(s) || !this.peers.has(seats[s])));
    // เขาบอกมาเองว่าสลับไปแอปอื่น (hid) = รู้สาเหตุแล้ว ไม่ใช่เครื่องสะดุดซ้ำ ไม่ต้องพิสูจน์นานขึ้น
    for (const s of this.away) if (!was.includes(s)) { this.trial[s] = null; this.need[s] = !this.peers.get(seats[s])?.hid && this.now() - (this.backAt[s] ?? -1e9) < 10000 ? Math.min(1400, (this.need[s] || BACK) * 2) : BACK; }
  }

  /* ---------- เรียกจากลูปเกม ---------- */
  pick(item) { if (isItem(item)) this.item = item; }
  ready(item) { this.pick(item); if ((this.done || this.stale) && !this.waiting) { this.ready_ = this.n + 1; if (this.host) this.manage(); } }
  // เลิกพร้อม: เจ้าห้องเป็นคนแจกใบอยู่แล้ว ถ้าเขาแจกไปก่อนก็ได้เล่นตามใบนั้น ทุกเครื่องยังตรงกัน
  unready() { if (this.waiting) { this.ready_ = 0; if (this.host) this.manage(); } }
  hide(v) { this.hid = v; }
  // เว้นอย่างน้อยกี่ ms ระหว่างข้อความ   0 = ส่งทุกครั้งที่ตัวส่งยอม (30 ครั้งต่อวินาที)   นับเฉพาะคนจริงที่นั่งอยู่ บอตไม่ส่งอะไร   คนดูแค่บอกว่ายังอยู่และตามถึงไหน
  get gap() { if (!this.book) return 0; const n = this.card.seats.filter(Boolean).length; return this.seat < 0 && !this.host ? 250 : n > 4 ? n * 1000 / RATE : 0; }
  // เน็ตไกลมากต้องเดินนำเจ้าห้องนิดหน่อย ปุ่มจึงไปถึงก่อนปิดบัญชี
  // เครื่องวาดช้าส่งปุ่มเป็นก้อนทีละหลาย tick ก็ต้องเผื่อเหมือนกัน (30 ภาพต่อวินาทีขึ้นไปไม่มีผล)
  pulse(ms) { this.frame += (Math.min(ms, 250) - this.frame) * .2; }
  get goal() { return Math.max(0, Math.min(14, this.rtt * .03 + 8 + Math.max(0, Math.max(this.gap, this.frame) * .06 - 2) - this.delay - HOLD)); }
  get pace() { const b = this.book; if (this.host || !this.playing || this.fresh || b.chasing) return 1; const early = b.w.phase === 'ready', a = this.ahead - this.goal; return Math.abs(a) < .5 ? 1 : a < -12 ? 1.5 : a < -3 ? 1.2 : 1 - Math.max(-(early ? .3 : .05), Math.min(early ? .3 : .05, a * (early ? .08 : .015))); }
  tick(read) {
    const b = this.book; if (!b) return false; const was = b.done, ok = b.tick(read, this.host && !this.hid ? k => this.card.seats.forEach((id, s) => { if (!id) b.take(s, k, [this.mind(s)]); }) : null); if (this.host) this.close();
    if (!was && b.done) this.onend(); return ok;
  }
  view() { return this.book.view(); }
  events() { return this.book ? this.book.events() : []; }

  /* ---------- ส่ง: ทั้งก้อนทุกครั้ง อันใหม่ทับอันเก่า ---------- */
  message() {
    const t = this.now(), b = this.book, q = ++this.q, m = { s: this.s, q, ep: this.ep, rd: this.ready_, it: this.item, r: this.r, n: this.n }; if (this.hid) m.h = 1; if (this.done && this.free) m.o = 1; // จบตาแล้ว คนที่เพิ่งกลับมาจะได้ไม่ต้องดูยกเก่า
    for (const p of this.peers.values()) { p.sent.set(q, t); p.sent.delete(q - 300); } const echo = p => [p.q, Math.min(9999, Math.round(t - p.heard)), Math.max(-9999, Math.min(9999, p.raw))];
    if (b) { m.f = b.cur; m.a = b.fc; if (b.seat >= 0) m.i = [b.fc + 1, toText(b.mine().slice(0, 120))]; }
    if (!this.host) { const p = this.peers.get(this.lead); if (p) m.e = echo(p); return m; }
    const L = m.L = { r: this.r, e: {} }; for (const [id, p] of this.peers) L.e[id] = echo(p); if ([...this.peers.values()].some(p => p.r !== this.r || p.ep !== this.ep)) L.S = { o: this.order, z: this.size, m: this.map, c: this.card }; if (this.endAt) L.t = Math.max(0, Math.round(this.endAt - t));
    if (!b) return m; if (this.bases.length) L.b = this.bases.slice(-30); if (this.away.length) L.a = this.away;
    const at = [...this.peers.values()].filter(p => t - p.heard < 5000).map(p => { const a = p.n !== this.n ? b.base : p.ep === this.ep ? p.a : Math.min(p.a, ...this.bases.filter(x => x[0] > p.ep).map(x => x[1])); return Math.max(b.base, a); }), edge = b.fc - near_(b.N), near = at.filter(a => a >= edge), far = at.filter(a => a < edge);
    if (near.length && Math.min(...near) < b.fc) { const k = Math.min(...near) + 1; L.g = [k, b.rows(k, b.fc)]; } if (far.length) { const k = Math.min(...far) + 1; L.w = [k, b.rows(k, k + far_(b.N) + (near.length ? 0 : near_(b.N)))]; } // ไม่มีใครตามใกล้ ที่ว่างของ g ยกให้คนที่เพิ่งกลับมา จะได้ตามทันในรอบเดียว
    const x = { k: b.fc + 1 }; let some = false; this.card.seats.forEach((id, s) => { if (!id && b.top[s] > b.fc) { x[s] = toText(b.seen[s].slice(b.fc + 1, b.top[s] + 1).slice(0, b.N > 4 ? 30 : 60).map(v => v ?? REST)); some = true; } }); if (some) L.x = x;
    const h = b.cf - b.cf % MARK; if (b.hashes[h] !== undefined) L.h = [h, b.hashes[h]]; if (L.w && JSON.stringify(m).length > 3600) { L.w[1] = b.rows(L.w[0], L.w[0] + far_(b.N)); if (JSON.stringify(m).length > 3600) delete L.w; } return m; // เกินที่ตัวส่งต่อรับ: คนที่ตามอยู่ไกลรอรอบหน้า
  }
  stats() { const s = this.book?.stats, l = s ? [...s.back].sort((x, y) => x - y) : []; return { rtt: Math.round(this.rtt), ep: this.ep, avg: l.length ? l.reduce((x, y) => x + y, 0) / l.length : 0, p95: l[Math.floor(l.length * .95)] || 0, stalls: s?.stalls || 0, stallTicks: s?.stallTicks || 0, drift: this.book?.drift || 0, lag: this.book ? this.book.cur - this.book.fc : 0, ahead: +this.ahead.toFixed(1) }; }
}
