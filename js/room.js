// ห้องออนไลน์: จับคู่สองเครื่องในห้องเดียวกัน แล้วส่งข้อความผ่าน presence ของแพลตฟอร์ม
// ข้อมูลของคนอื่นไม่น่าเชื่อถือ ตรวจชนิดก่อนใช้ทุกครั้ง และไม่เอาไปใส่ HTML
import { MOVES, ITEMS, createWorld, step } from './sim.js'; import { hashWorld, unpack, WIRE } from './net.js'; import { findRelay } from './webroom.js'; import { mapsKey } from './maps.js'; import { dropsKey } from './drops.js'; import { BITE } from './pace.js'; import { TRIAL } from './kits/trial.js';
export const ROOMS = 3;
// รุ่นของเกม: ลองเดินกติกาจริงทุกชิ้นสั้นๆ แล้วเอาผลมาเป็นลายนิ้วมือ แก้กติกาหรือตารางท่าเมื่อไรเลขก็เปลี่ยนเอง
// งานยาว จึงแบ่งเป็นท่อนสั้นๆ (yield) ให้หน้าห้องคิดทีละนิดระหว่างภาพได้   เรียก ruleset() ตรงๆ = คิดที่เหลือรวดเดียว คำตอบเท่ากัน
function* rules() {
  let h = 1; const add = t => { for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619) >>> 0; }, K = Object.keys(ITEMS); add(JSON.stringify([MOVES, ITEMS, BITE, WIRE])); add(mapsKey()); add(dropsKey());
  for (let n = 0; n < K.length; n++) { const k = K[n], w = createWorld({ items: [k, K[(n + 1) % K.length]], seed: 77 + n }), r = { n: 9 + n }, q = [0, 0], roll = () => r.n = Math.imul(r.n, 1103515245) + 12345 >>> 0; for (const f of w.f) f.ult = 100;
    for (let t = 0; t < 1500; t++) { for (const i of [0, 1]) if (t % 9 === i * 4) q[i] = roll() >>> 8 & 0x1ffff; step(w, q.map(unpack)); if (t % 100 === 99) yield; } add(String(hashWorld(w))); } return 'a' + h.toString(36);
}
// ตัวคิดทีละท่อน: bit() = คิดอีกท่อน คืนคำตอบถ้าเสร็จ ('' = ยัง)   all() = คิดให้จบ
export const slowly = work => { let v = '', run = null; const bit = () => { if (v) return v; const r = (run ||= work()).next(); return r.done ? v = r.value : ''; }; return { bit, all() { while (!bit()); return v; }, get done() { return v; } }; };
export const rulesWork = slowly(rules), ruleset = rulesWork.all;
const code = () => Math.random().toString(36).slice(2, 10) + 'x';

export const inClaude = () => !!window.claude || /(^|\.)(claude|claudeusercontent|anthropic)\.(ai|com)$/.test(location.hostname);
export async function getRoom() {
  if (TRIAL) return null; // กำลังลองของที่ยังไม่ปล่อย ออนไลน์ไม่ได้
  const fake = new URLSearchParams(location.search).get('fakeroom');
  if (fake !== null && ['localhost', '127.0.0.1'].includes(location.hostname)) return (await import('./fakeroom.js')).browserRoom(+fake || 0);
  // เว็บของเราเองใช้ตัวส่งต่อของเรา ใน Claude ใช้ห้องของ Claude เหมือนเดิม
  if (!window.claude && !inClaude() && location.origin !== 'null') return findRelay();
  try { return (await window.claude?.use?.('room')) || null; } catch { return null; }
}

// คู่กันเมื่อต่างฝ่ายต่างชี้หากัน (vs) เท่านั้น จึงไม่มีจังหวะที่เข้าใจไม่ตรงกัน
// tag = ข้อมูลที่ต้องรู้ตั้งแต่ตอนจับคู่ ส่งไปพร้อมเลข s เสมอ (mk: 1 = ห้องนี้เราสร้าง)
export class Table {
  constructor(room, name, { now = () => performance.now(), onpair = () => {}, onmessage = () => {}, tag = {} } = {}) { Object.assign(this, { tag, room, name, now, onpair, onmessage, state: 'join', friend: null, c: null, closed: false, away: false, off: 0 }); this.renew(); }
  renew() { Object.assign(this, { s: code(), born: this.now(), vs: null, vsAt: 0, friend: null, crowd: '', crowdAt: this.now(), alone: 0, miss: 0, seen: null, away: false, elder: 0 }); if (this.c) { this.state = 'wait'; this.set({ ...this.tag, v: ruleset(), s: this.s, vs: null, old: 0, m: null }); } }
  async open() {
    try { this.c = await this.room.join(this.name); } catch (e) { this.fail(e?.code); return; }
    if (this.closed) { this.c.leave(); return; } this.renew();
    const bad = e => this.fail(e?.code); this.c.onPeers(() => this.look(), bad); this.c.onConnection?.(on => { this.off = on ? 0 : this.off || this.now(); }, bad); this.look();
  }
  fail(why) { if (this.closed) return; this.why = why; this.state = why === 'not_granted' || why === 'not_permitted' || why === 'revoked' ? 'denied' : 'error'; }
  set(patch) { if (!this.closed && this.c) Promise.resolve(this.c.presence(patch)).catch(() => {}); }
  // เน็ตของเราเองหลุด (หลุดแวบเดียวเป็นเรื่องปกติของแพลตฟอร์ม)
  get cut() { return this.off > 0 && this.now() - this.off > 2000; }
  look() {
    if (this.closed || !this.c || ['denied', 'error', 'gone'].includes(this.state)) return; const t = this.now(), all = this.c.peers(), me = all.find(p => p.sameTab); if (!me) return;
    const others = all.filter(p => !p.sameTab && p.kind !== 'agent' && typeof p.presence?.s === 'string' && p.presence.s.length < 24), at = p => p.presence.vs, points = (p, peer, s) => Array.isArray(at(p)) && at(p)[0] === peer && at(p)[1] === s;
    if (this.friend) {
      const f = others.find(p => p.peer === this.friend.peer && p.presence.s === this.friend.s && points(p, me.peer, this.s));
      if (!f) { if (this.off) this.miss = 0; else { this.miss ||= t; if (t - this.miss > 2000) this.state = 'gone'; } return; }
      this.miss = 0; this.away = f.presence.h === 1; if (f.presence !== this.seen) { this.seen = f.presence; this.onmessage(f.presence.m); } return;
    }
    const good = others.filter(p => p.presence.v === ruleset()), free = good.filter(p => !good.some(o => o !== p && points(p, o.peer, o.presence.s) && points(o, p.peer, p.presence.s)));
    const crowd = others.map(p => p.peer).sort().join(); if (crowd !== this.crowd) { this.crowd = crowd; this.crowdAt = t; }
    if (!this.elder && t - this.born > 2500) this.set({ old: this.elder = 1 }); // คนที่รออยู่ก่อนได้สิทธิ์ก่อน
    let pick = this.vs && t - this.vsAt < 4000 && free.find(p => p.peer === this.vs[0] && p.presence.s === this.vs[1]);
    if (!pick && t - this.born > 500 && t - this.crowdAt > 250) {
      const line = [{ peer: me.peer, old: this.elder }, ...free.map(p => ({ peer: p.peer, old: p.presence.old === 1 ? 1 : 0, p }))].sort((a, b) => b.old - a.old || (a.peer < b.peer ? -1 : 1)).slice(0, 2);
      pick = line.length === 2 && line.some(q => !q.p) ? line.find(q => q.p).p : null;
    }
    const vs = pick ? [pick.peer, pick.presence.s] : null; if (String(vs) !== String(this.vs)) { this.vs = vs; this.vsAt = t; this.set({ vs }); }
    if (pick && points(pick, me.peer, this.s)) { this.friend = { peer: pick.peer, s: pick.presence.s }; this.state = 'play'; this.onpair(me.peer < pick.peer ? 0 : 1, pick.presence); this.look(); return; }
    // ห้องเต็ม: รอดูสักพักก่อนบอก เพราะเครื่องที่เพิ่งโหลดหน้าใหม่อาจยังทิ้งเงาเก่าไว้
    if (!pick && others.length) this.alone ||= t; else this.alone = 0;
    if (!this.alone) this.state = 'wait'; else if (t - this.alone > 2500) this.state = good.length > 1 ? 'full' : good.length ? 'wait' : 'old';
  }
  close() { if (this.closed) return; this.closed = true; Promise.resolve(this.c?.leave()).catch(() => {}); }
}

// ห้องรวม: บอกว่าใครอยู่ห้องไหน เพื่อโชว์จำนวนคนก่อนเข้า
export class Lobby {
  constructor(room) { this.room = room; this.at = 0; this.c = null; this.closed = false; }
  async open() { try { this.c = await this.room.join('lobby'); if (this.closed) this.c.leave(); else this.tell(this.at); } catch { /* ไม่มีก็เล่นได้ แค่ไม่เห็นจำนวนคน */ } }
  tell(n) { this.at = n; if (this.c && !this.closed) Promise.resolve(this.c.presence({ rm: n })).catch(() => {}); }
  counts() { const n = Array(ROOMS + 1).fill(0); if (!this.c) return null; for (const p of this.c.peers()) if (Number.isInteger(p.presence?.rm) && p.presence.rm > 0 && p.presence.rm <= ROOMS) n[p.presence.rm]++; return n; }
  close() { this.closed = true; Promise.resolve(this.c?.leave()).catch(() => {}); }
}
