// สู้กับเพื่อนแบบ rollback: ทุกเครื่องเดินกติกาเองเต็มๆ เดาปุ่มของเพื่อนไปก่อน พอของจริงมาไม่ตรงก็ย้อนไปเดินใหม่
// ไฟล์นี้ไม่รู้จักเว็บหรือห้อง รับส่งเป็นก้อนข้อมูลเฉยๆ จึงทดสอบใน node ได้
import { createWorld, nextRound, matchOver, step, NONE, MOVES, ITEMS } from './sim.js'; import { KITS } from './kits/index.js'; import { PIP, capOf } from './mana.js'; import { fitsDrop } from './drops.js'; import { HOME, isMap, isSalt, fitsMem } from './maps.js';

/* ---------- ปุ่ม: อัดเป็นเลข 17 บิต และปัดทิศให้หยาบเท่ากันก่อนใช้ ---------- */
const G = 15, FLAGS = ['run', 'atk', 'skill', 'jump', 'ult', 'guard', 'skillHeld'], ONCE = 0b11110; // ปุ่มกดครั้งเดียว ไม่เดาว่ากดซ้ำ
const grid = v => Math.max(-G, Math.min(G, Math.round((+v || 0) * G))) + G;
export const pack = q => { let n = grid(q.x) * 32 + grid(q.z); FLAGS.forEach((k, i) => { if (q[k]) n += 1024 << i; }); return n; };
export const REST = pack(NONE);
export const unpack = n => { const q = { x: (Math.min(2 * G, (n >> 5) & 31) - G) / G, z: (Math.min(2 * G, n & 31) - G) / G }; FLAGS.forEach((k, i) => { q[k] = !!(n >> 10 + i & 1); }); return q; };
const guessFrom = n => n & ~(ONCE << 10);
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
export const toText = list => list.map(n => ABC[n >> 12 & 63] + ABC[n >> 6 & 63] + ABC[n & 63]).join('');
export const fromText = s => { const out = []; for (let i = 0; i + 2 < s.length; i += 3) { const a = ABC.indexOf(s[i]), b = ABC.indexOf(s[i + 1]), c = ABC.indexOf(s[i + 2]); if (a < 0 || b < 0 || c < 0) break; out.push((a << 12 | b << 6 | c) & 0x1ffff); } return out; };

/* ---------- สำเนาและลายนิ้วมือของโลก ---------- */
const copy = v => { if (typeof v !== 'object' || v === null) return v; if (Array.isArray(v)) return v.map(copy); const o = {}; for (const k in v) o[k] = copy(v[k]); return o; };
export const cloneWorld = w => { const c = copy({ ...w, events: null }); c.events = []; return c; };
const F64 = new Float64Array(1), U32 = new Uint32Array(F64.buffer), names = new Map(), mix = (h, n) => { h = Math.imul(h ^ n, 0x9E3779B1); return h ^ h >>> 15; };
const word = s => { let h = names.get(s); if (h === undefined) { h = 7; for (let i = 0; i < s.length; i++) h = mix(h, s.charCodeAt(i)); if (names.size < 4000) names.set(s, h); } return h; };
function digest(v) {
  if (typeof v === 'number') { F64[0] = v + 0; return mix(mix(1, U32[0]), U32[1]); } // +0 ให้ -0 กับ 0 ได้ค่าเดียวกัน
  if (typeof v === 'string') return word(v); if (typeof v !== 'object' || v === null) return v === true ? 3 : v === false ? 5 : 9;
  if (Array.isArray(v)) { let h = v.length + 11; for (const x of v) h = mix(h, digest(x)); return h; }
  let h = 17; for (const k in v) if (k !== 'events' && v[k] !== undefined) h = h + mix(word(k), digest(v[k])) | 0; return h; // บวกกัน ลำดับช่องจึงไม่มีผล
}
export const hashWorld = w => digest(w) >>> 0;

/* ---------- มุมมองของแขก: ตัวเราต้องเป็นลำดับ 0 เสมอ ---------- */
const WHO = new Set(['id', 'by', 'markBy', 'winner']), SAID = new Set(['id', 'to', 'a', 'b', 'winner']), PAIR = new Set(['f', 'wins']), other = v => v === 0 ? 1 : v === 1 ? 0 : v;
export function flip(v, key = '', who = WHO) {
  if (typeof v === 'number') return who.has(key) ? other(v) : v; if (typeof v !== 'object' || v === null) return v;
  if (Array.isArray(v)) return key === 'hits' ? v.map(other) : PAIR.has(key) ? [flip(v[1]), flip(v[0])] : v.map(x => flip(x));
  const o = {}; for (const k in v) o[k] = flip(v[k], k, who); return o;
}
export const flipWorld = w => flip(w);
// ในเหตุการณ์ by ไม่ใช่คน (parry = ชื่อท่า, swap = ความสูงของ b) ส่วน a b เป็นคนเฉพาะ swap (gates เป็นพิกัด) และ id -1 คือคลื่นผ่านประตู
export const flipEvent = e => flip(e, '', SAID);

/* ---------- สถานะที่ส่งมาแก้เมื่อสองเครื่องไม่ตรงกัน: ไม่ไว้ใจ ตรวจรูปร่างก่อนใช้ ---------- */
const PIECE = 900;
export const stateText = w => JSON.stringify({ ...w, events: [] }).replaceAll('"', "'"); // ' ไม่ต้องใส่ \ ตอนห่อเป็น JSON อีกชั้น จึงสั้นกว่า
function clean(v, d = 0) {
  if (typeof v === 'number') return Number.isFinite(v) && Math.abs(v) < 1e10; if (typeof v === 'string') return /^\w{0,16}$/.test(v); if (typeof v !== 'object' || v === null) return true;
  if (d > 6) return false; if (Array.isArray(v)) return v.length <= 32 && v.every(x => clean(x, d + 1)); return Object.keys(v).every(k => /^[a-zA-Z]\w{0,15}$/.test(k) && clean(v[k], d + 1));
}
const alike = (a, b) => a && typeof a === 'object' && Object.keys(b).every(k => b[k] === null || typeof b[k] === 'object' ? k in a : typeof a[k] === typeof b[k]), fuel = f => f.mp === undefined || Number.isInteger(f.mp) && f.mp >= 0 && f.mp <= capOf(f) * PIP; // b = โลกใหม่เอี่ยมที่รู้ว่าถูก
export function readState(text) {
  let s; try { s = JSON.parse(text.replaceAll("'", '"')); } catch { return null; }
  const like = createWorld(); if (!clean(s) || !alike(s, like) || !['ready', 'fight', 'over'].includes(s.phase) || ![s.f, s.wins, s.shots].every(Array.isArray) || s.f.length !== 2 || s.wins.length !== 2 || !s.wins.every(Number.isInteger)) return null;
  if (!s.f.every((f, i) => alike(f, like.f[i]) && f.id === i && Object.hasOwn(ITEMS, f.item) && (KITS[f.item]?.state ? alike(f.k, KITS[f.item].state()) : f.k === null) && fuel(f) && Array.isArray(f.hits) && alike(f.buf, like.f[i].buf) && Object.hasOwn(ITEMS, f.item) && (f.move === '' || Object.hasOwn(MOVES, f.move)))) return null;
  if (!s.shots.every(q => q && Object.hasOwn(MOVES, q.move) && (q.by === 0 || q.by === 1) && Array.isArray(q.hits))) return null;
  if (!fitsDrop(s.drop, 2) || !isMap(s.map) || !isSalt(s.salt) || !fitsMem(s.map, s.mem) || s.storm && !(Number.isFinite(s.storm.x) && Number.isFinite(s.storm.z))) return null; s.events = []; return s;
}

/* ---------- หนึ่งยก ---------- */
export const TAIL = winner => winner < 0 ? 90 : 170; // หลังรู้ผล เดินต่ออีกเท่านี้แล้วจบยก (เท่ากับตอนสู้บอต)
const sure = e => e.type === 'out' || e.type === 'round' || (e.type === 'hit' && e.ko); // เรื่องที่เอาคืนไม่ได้ รอให้แน่ใจก่อนค่อยบอกหน้าจอ
const same = e => `${e.type} ${e.id} ${e.to} ${e.move} ${e.n}`, NEAR = 10;
const spot = w => w.f.map(f => [f.x, f.y, f.z]);

export class Rollback {
  constructor({ world, me, delay = 2, max = 12 }) {
    Object.assign(this, { me, delay, max, w: cloneWorld(world), cur: 0, cf: 0, over: 0, since: 0, loc: [], rem: [], used: [], evs: [], hashes: [], log: [], out: [], off: [[0, 0, 0], [0, 0, 0]] });
    this.stats = { ticks: 0, stalls: 0, stallTicks: 0, back: [], backN: 0 }; this.stuck = false;
    this.snaps = [cloneWorld(world)]; this.hashes[0] = hashWorld(world);
    // ก่อนระฆังดังปุ่มไม่มีผล จึงไม่ต้องรอปุ่มของกันและกันในช่วงนั้น
    const t = cloneWorld(world); let n = 0; while (t.phase === 'ready' && n < 900) { step(t, [NONE, NONE]); n++; }
    this.rc = this.ak = Math.max(0, n - 1); for (let k = 0; k <= Math.max(this.rc, delay); k++) { this.loc[k] = REST; if (k <= this.rc) this.rem[k] = REST; }
  }
  get done() { return this.over > 0 && this.cur >= this.over; }
  guess(k) { return k <= this.rc ? this.rem[k] : guessFrom(this.rem[this.rc]); }
  // read ถูกเรียกเฉพาะเมื่อเดินได้จริง ปุ่มที่กดระหว่างรอเน็ตจึงไม่หาย
  tick(read) {
    if (this.done) return false; this.stats.ticks++;
    if (!this.over && this.cur + 1 - this.rc > this.max) { this.stats.stallTicks++; if (!this.stuck) this.stats.stalls++; this.stuck = true; return false; }
    this.stuck = false; this.loc[this.cur + 1 + this.delay] = pack(read()); this.sim(++this.cur);
    for (const o of this.off) for (let i = 0; i < 3; i++) o[i] *= .8;
    this.confirm(); return true;
  }
  sim(k) {
    const theirs = this.used[k] = this.guess(k), q = [unpack(this.loc[k]), unpack(theirs)]; if (this.me) q.reverse();
    const ev = step(this.w, q).slice(); this.evs[k] = ev; this.snaps[k] = cloneWorld(this.w);
    for (const e of ev) if (!sure(e)) this.show(e, k);
  }
  // เดินซ้ำแล้วเจอเหตุการณ์เดิม (เหลื่อมกันได้นิดหน่อย) ไม่เล่นซ้ำ เจอของใหม่ค่อยเล่น
  show(e, k) {
    const key = same(e); let hit = null; for (const l of this.log) if (l.lost && l.key === key && Math.abs(l.k - k) <= NEAR && (!hit || Math.abs(l.k - k) < Math.abs(hit.k - k))) hit = l;
    if (hit) { hit.lost = false; hit.k = k; } else { this.log.push({ key, k, lost: false }); this.out.push(e); }
  }
  redo(from) {
    const old = spot(this.w); this.stats.back.push(this.cur - from + 1); this.stats.backN++; if (this.stats.back.length > 3000) this.stats.back.shift();
    for (const l of this.log) if (l.k >= from) l.lost = true;
    this.w = cloneWorld(this.snaps[from - 1]); for (let k = from; k <= this.cur; k++) this.sim(k);
    this.ease(old);
  }
  // ตำแหน่งที่แก้แล้วกระโดด: ให้ภาพไหลเข้าหาของจริงในไม่กี่เฟรม (เฉพาะภาพ กติกาไม่เกี่ยว)
  ease(old) { spot(this.w).forEach((p, i) => { const o = this.off[i]; for (let j = 0; j < 3; j++) o[j] += old[i][j] - p[j]; if (Math.abs(o[0]) + Math.abs(o[1]) + Math.abs(o[2]) > 1.8) o.fill(0); }); }
  confirm() {
    for (;;) {
      if (this.cf >= (this.over ? this.cur : Math.min(this.rc, this.cur))) break;
      const k = ++this.cf; delete this.snaps[k - 1]; this.hashes[k] = hashWorld(this.snaps[k]);
      for (const e of this.evs[k] || []) if (sure(e)) { this.out.push(e); if (e.type === 'round') this.over = k + TAIL(e.winner); } delete this.evs[k];
    }
    if (this.log.length > 60) this.log = this.log.filter(l => l.lost ? l.k > this.cur - 40 : l.k > this.cf);
  }
  // ปุ่มของเพื่อนตั้งแต่ tick ที่ b เป็นต้นไป
  take(b, list) {
    const was = this.rc; list.forEach((n, i) => { if (b + i === this.rc + 1 && this.rc < this.cur + 600) this.rem[++this.rc] = n; });
    if (this.rc === was) return; let bad = 0; for (let k = was + 1; k <= this.cur && !bad; k++) if (this.guess(k) !== this.used[k]) bad = k;
    if (bad && !this.over) this.redo(bad); this.confirm();
  }
  mine() { return this.loc.slice(this.ak + 1, Math.min(this.loc.length, this.ak + 129)); }
  // true/false = ตรง/ไม่ตรง, undefined = ยังเทียบไม่ได้
  agrees(k, h) { return k > this.cf || k < this.since || this.hashes[k] === undefined ? undefined : this.hashes[k] === h; }
  adopt(k, state) {
    const old = spot(this.w); this.since = k; this.hashes.length = 0; this.hashes[k] = hashWorld(state); this.snaps = []; this.snaps[k] = state; this.cf = k; this.over = state.phase === 'over' ? k - state.pt + TAIL(state.winner) : 0;
    for (let j = this.rc + 1; j <= k; j++) this.rem[j] = REST; this.rc = Math.max(this.rc, k);
    for (const l of this.log) if (l.k > k) l.lost = true; this.cur = Math.max(this.cur, k); if (this.over) this.cur = Math.max(k, Math.min(this.cur, this.over));
    for (let j = 0; j <= this.cur + this.delay; j++) this.loc[j] ??= REST;
    this.w = cloneWorld(state); for (let j = k + 1; j <= this.cur; j++) this.sim(j); this.ease(old); this.confirm();
  }
  view() {
    const v = this.me ? flipWorld(this.w) : cloneWorld(this.w);
    v.f.forEach((f, i) => { const o = this.off[this.me ? 1 - i : i]; if (f.out) return; const y = f.y; f.x += o[0]; f.y += o[1]; f.z += o[2]; if (y >= 0 && f.y < 0) f.y = 0; }); return v;
  }
  events() { const l = this.out; this.out = []; return this.me ? l.map(flipEvent) : l; }
}

/* ---------- ทั้งการพบกัน: หลายยก เลือกของ วัดเน็ต เทียบนาฬิกา ---------- */
const int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
// รูปแบบข้อความของห้องสองคน เปลี่ยนเมื่อไรให้บวกหนึ่ง เครื่องคนละรุ่นจะได้ไม่จับคู่กัน (อยู่ในเลขรุ่นที่ room.js)
export const WIRE = 4;
/* ฉากของตาใหม่: คนเลือก (lead = คนสร้างห้อง) ส่งข้อเสนอ p = [ยก, ฉาก, เลขประจำตา, มีของตก] เปลี่ยนใจได้เรื่อยๆ จนกว่าเพื่อนจะกดพร้อม
   เพื่อนกดพร้อม = ลอกข้อเสนอที่เห็นอยู่ลงใน r ของตัวเอง ทั้งสองเครื่องเริ่มจากใบนั้นใบเดียว จึงไม่มีทางได้คนละฉาก
   ใครเริ่มยก: ที่นั่ง 0 คนเดียว พอเห็นว่าพร้อมทั้งคู่ก็เริ่มแล้วบอก u = r ของแขกใบที่ใช้   แขกเริ่มตามใบนั้น แม้จะเพิ่งกดยกเลิกหรือเปลี่ยนของไป (ข้อความสวนกัน) จึงเลิกพร้อมได้โดยไม่มีทางได้คนละยก */
const isPlan = l => isMap(l[0]) && isSalt(l[1]) && (l[2] === undefined || l[2] === 1), newSalt = () => Math.floor(Math.random() * 2 ** 31);
export class Duel {
  // me: 0 เจ้าห้อง 1 แขก    now: นาฬิกา ms
  constructor({ me, lead = !me, delay = 2, now = () => performance.now() }) {
    Object.assign(this, { me, lead, salt: newSalt(), offer: null, delay, now, n: 0, rb: null, mineR: null, theirR: null, q: 0, sent: new Map(), lastQ: 0, heard: now(), rtt: 0, raw: 0, ahead: 0, fresh: true, resyncs: 0, chk: null, ask: false, push: null, pushN: 0, got: 0, checks: 0, map: HOME, drops: false, said: [], used: null, hisN: 0 });
    this.onstart = () => {};
  }
  get playing() { return !!this.rb && !this.rb.done; }
  get done() { return !!this.rb && this.rb.done; }
  get waiting() { return !!this.mineR && this.mineR[0] === this.n + 1; }
  get friendReady() { return !!this.theirR && this.theirR[0] === this.n + 1; }
  // said = ทุกใบที่เราเคยส่งสำหรับยกหน้า เจ้าห้องอาจหยิบใบไหนก็ได้ที่ไปถึงเขา
  ready(item) { if (this.waiting || this.playing) return; this.mineR = [this.n + 1, item]; this.said.push(this.mineR); this.begin(); }
  unready() { if (this.waiting && !this.playing) this.mineR = null; }
  get anew() { return !this.rb || matchOver(this.rb.w); } // ยกหน้าเป็นตาใหม่ ต้องมีฉาก
  // ใบที่ตกลงแล้ว: อยู่ใน r ของเพื่อนที่ไม่ได้เป็นคนเลือก   null = ยังเปลี่ยนได้
  get plan() { const r = this.lead ? this.friendReady && this.theirR : this.waiting && this.mineR; return r && r.length > 3 ? r.slice(2) : null; }
  // ฉากที่จะได้เล่น ใช้ขึ้นจอ   '' = ยังไม่รู้
  get picked() { return this.plan?.[0] || (this.lead ? this.map : this.offer?.[1]) || ''; }
  place(map) { if (this.lead && !this.plan && isMap(map)) this.map = map; }
  begin() {
    if (this.waiting && !this.lead && this.anew && this.mineR.length < 3 && this.offer?.[0] === this.n + 1) this.mineR.push(...this.offer.slice(1));
    if (!this.me && this.waiting && this.friendReady && !this.playing && (!this.anew || this.plan)) this.deal();
  }
  // แขก: เจ้าห้องเริ่มยกหน้าไปแล้ว เริ่มตามด้วยใบที่เขาใช้
  follow(m) { if (!this.me || this.playing || m.n !== this.n + 1 || !this.friendReady || !Array.isArray(m.u)) return; const r = this.said.find(r => r[0] === m.n && JSON.stringify(r) === JSON.stringify(m.u)); if (r) { this.mineR = r; if (!this.anew || this.plan) this.deal(); } }
  deal() {
    const items = this.me ? [this.theirR[1], this.mineR[1]] : [this.mineR[1], this.theirR[1]]; let w;
    if (this.anew) { const [map, salt, drops] = this.plan; w = createWorld({ items, map, salt, drops: !!drops }); } else { w = cloneWorld(this.rb.w); nextRound(w, items); }
    this.used = this.theirR; this.said = []; this.n++; this.salt = newSalt(); this.rb = new Rollback({ world: w, me: this.me, delay: this.delay }); this.fresh = true; this.ahead = this.raw = 0; this.chk = this.push = null; this.ask = false; this.got = this.pushN = 0; this.onstart();
  }
  // เครื่องที่เดินนำหน้าเดินช้าลงนิดเดียว จะได้ไม่มีฝั่งไหนโดนย้อนอยู่ฝั่งเดียว
  get pace() { if (!this.playing) return 1; const early = this.rb.w.phase === 'ready', a = this.ahead - .5; return a <= 0 ? 1 : 1 - Math.min(early ? .3 : .05, a * (early ? .08 : .015)); }
  tick(read) { return this.rb ? this.rb.tick(read) : false; }
  view() { return this.rb.view(); }
  events() { return this.rb ? this.rb.events() : []; }
  message() {
    const t = this.now(), m = { n: this.n, q: ++this.q, e: this.lastQ, h: this.lastQ ? Math.min(9999, Math.round(t - this.heard)) : 0, r: this.mineR }, b = this.rb;
    this.sent.set(this.q, t); this.sent.delete(this.q - 400);
    if (this.lead && !this.playing && this.anew) m.p = [this.n + 1, this.map, this.salt, ...(this.drops ? [1] : [])];
    if (b && !this.me && this.hisN < this.n) m.u = this.used;
    if (b) { Object.assign(m, { f: b.cur, a: b.rc, b: b.ak + 1, i: toText(b.mine()), d: this.raw, k: b.cf, c: b.hashes[b.cf], g: this.got }); if (this.ask) m.x = 1; if (this.push) m.s = this.push; }
    return m;
  }
  receive(m) {
    if (!m || typeof m !== 'object' || !int(m.q, this.lastQ + 1, 1e9) || !int(m.n, 0, 1e6)) return false;
    const t = this.now(); this.lastQ = m.q; this.heard = t; this.hisN = m.n; if (m.r === null) this.theirR = null; // เพื่อนเลิกพร้อม
    if (int(m.e, 1, this.q) && int(m.h, 0, 9999) && this.sent.has(m.e)) { const r = Math.max(0, t - this.sent.get(m.e) - m.h); this.rtt = this.rtt ? this.rtt + (r - this.rtt) * .1 : r || 1; for (const k of this.sent.keys()) if (k < m.e) this.sent.delete(k); else break; }
    if (Array.isArray(m.r) && int(m.r[0], 1, 1e6) && typeof m.r[1] === 'string' && Object.hasOwn(ITEMS, m.r[1]) && (m.r.length < 3 || isPlan(m.r.slice(2)))) this.theirR = m.r.slice(0, this.lead ? 5 : 2);
    if (!this.lead && Array.isArray(m.p) && int(m.p[0], 1, 1e6) && isPlan(m.p.slice(1))) this.offer = m.p.slice(0, 4);
    const b = this.rb;
    if (b && m.n === this.n && int(m.f, 0, 1e6) && int(m.a, 0, 1e6) && int(m.b, 0, 1e6) && typeof m.i === 'string' && m.i.length < 600) {
      if (m.a > b.ak && m.a < b.loc.length) b.ak = m.a;
      const d = b.cur - m.f; if (Math.abs(d) < 600 && !b.done) { this.raw = d; if (int(m.d, -600, 600)) { const a = (d - m.d) / 2; this.ahead = this.fresh ? a : this.ahead + (a - this.ahead) * .15; this.fresh = false; } }
      this.repair(m); b.take(m.b, fromText(m.i)); this.compare(m);
    }
    this.follow(m); this.begin(); return true;
  }
  /* สถานะไม่ตรงกัน (ไม่ควรเกิด): เจ้าห้องส่งโลกทั้งใบมาให้แขกใช้แทน */
  compare(m) {
    const b = this.rb; if (!this.me && this.push) { if (m.g === this.push[0]) this.push = null; else return; }
    if (!this.me && m.x === 1 && m.g === this.pushN) return this.send();
    if (int(m.k, 0, 1e6) && int(m.c, 0, 2 ** 32) && (this.me || m.g === this.pushN)) this.chk ||= [m.k, m.c];
    if (!this.chk) return; const ok = b.agrees(...this.chk); if (ok === undefined) { if (this.chk[0] < b.since || (b.done && this.chk[0] > b.cf)) { const late = this.chk[0] > b.cf; this.chk = null; if (late) this.wrong(); } return; }
    this.checks++; this.chk = null; if (!ok) this.wrong();
  }
  wrong() { if (this.me) this.ask = true; else this.send(); }
  send() { const s = stateText(this.rb.snaps[this.rb.cf]), l = [++this.pushN, this.rb.cf]; for (let i = 0; i < s.length; i += PIECE) l.push(s.slice(i, i + PIECE)); this.push = l; this.resyncs++; this.chk = null; }
  repair(m) {
    const s = m.s; if (!this.me || !Array.isArray(s) || s.length > 8 || !int(s[0], this.got + 1, 1e6) || !int(s[1], 0, 1e6) || s[1] > this.rb.cur + 60) return; const w = readState(s.slice(2).join('')); if (!w || w.map !== this.rb.w.map || w.salt !== this.rb.w.salt || !w.drop !== !this.rb.w.drop) return;
    this.got = s[0]; this.ask = false; this.chk = null; this.resyncs++; this.rb.adopt(s[1], w);
  }
  stats() { const s = this.rb?.stats, b = s ? [...s.back].sort((x, y) => x - y) : []; return { rtt: Math.round(this.rtt), backs: s?.backN || 0, avg: b.length ? b.reduce((x, y) => x + y, 0) / b.length : 0, p95: b.length ? b[Math.floor(b.length * .95)] : 0, stalls: s?.stalls || 0, stallTicks: s?.stallTicks || 0, ticks: s?.ticks || 0, resyncs: this.resyncs, ahead: +this.ahead.toFixed(2) }; }
}
