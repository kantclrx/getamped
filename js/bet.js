// เดิมพันของ: ก่อนดวลจอมโจร วางของหนึ่งชิ้นได้ แพ้แล้วเขาใส่กลับบ้าน ไปชิงคืนเมื่อไรก็ได้   ไฟล์นี้มีแต่กติกาและข้อมูลที่เก็บ ไม่มีภาพ จึงทดสอบได้ (ภาพอยู่ใน bet.view.js)
// ของที่อยู่กับโจรไม่เคยถูกลบออกจากคลัง (own) จดแยกไว้ที่นี่ที่เดียว ข้อมูลตรงนี้พังหรือหาย ของก็แค่กลับมาหาผู้เล่น
// dare = ดวลปลุกพลังที่ยังไม่จบ (ดู chase.js) แพ้แล้วของไปค้างที่เดียวกัน ใช้กติกาชิงคืนชุดเดียวกัน   มีได้ทีละอย่าง: held หรือ live หรือ dare
// n = เลขรุ่น เพิ่มทุกครั้งที่เดิมพันเปลี่ยนสถานะ   หน้าต่างหรือรหัสที่ถือเลขเก่ากว่าสั่งอะไรไม่ได้ จึงเอาของกลับสองรอบไม่ได้
import { START, LAWS, HEARTS, rand } from './loot.js'; import { MOVES, slotsOf } from './moves.js';
const TALLY = ['asked', 'bet', 'won', 'lost', 'same', 'back', 'got'], int = (v, max = 1e6) => Number.isInteger(v) && v >= 0 && v <= max, num = (v, a, b) => Number.isFinite(v) && v >= a && v <= b;
export const fresh = seed => ({ v: 1, id: (seed % 2147483646 + 1).toString(36), n: 0, held: null, live: null, dare: null, eye: [], skip: 0, tally: Object.fromEntries(TALLY.map(k => [k, 0])) });

const SLOT = { atk: 'รัวตี', skill: 'กดสกิล', hold: 'กดสกิลค้าง', dash: 'วิ่งตี', rskill: 'วิ่งแล้วสกิล', jatk: 'โดดตี', jskill: 'โดดแล้วสกิล', gatk: 'กันแล้วสวน', gskill: 'กันแล้วสกิล' };
export const slotName = s => SLOT[s] || '';
const laws = a => Array.isArray(a) && a.length === 2 && a[0] !== a[1] && a.every(l => typeof l === 'string' && Object.hasOwn(LAWS, l));
// ตรวจข้อมูลที่มาจากเครื่องหรือจากรหัส   ผิดตรงไหนทิ้งตรงนั้น ของที่ไม่มีในคลังไม่มีอะไรให้ค้าง
export function clean(o, all, own, seed) {
  const s = fresh(seed); if (!o || typeof o !== 'object' || o.v !== 1) return s; if (typeof o.id === 'string' && /^[a-z0-9]{1,8}$/.test(o.id)) s.id = o.id; if (int(o.n, 1e9)) s.n = o.n; if (int(o.skip)) s.skip = o.skip; for (const k of TALLY) if (int(o.tally?.[k])) s.tally[k] = o.tally[k];
  if (Array.isArray(o.eye)) s.eye = [...new Set(o.eye.filter(k => all.includes(k)))].slice(0, 2);
  const l = o.live, q = l?.offer, h = o.held, d = o.dare;
  if (l && own.includes(l.item) && q && all.includes(q.item) && laws(q.laws) && int(l.hearts, HEARTS) && l.hearts > 0) {
    s.live = { item: l.item, offer: { item: q.item, fresh: q.fresh === true, laws: [...q.laws], seed: int(q.seed, 2147483646) ? q.seed : 1 }, hearts: l.hearts, level: l.level === 'hard' ? 'hard' : 'mid', last: all.includes(l.last) ? l.last : '', arm: all.includes(l.arm) ? l.arm : '', eye: Array.isArray(l.eye) ? l.eye.filter(k => all.includes(k)).slice(0, 2) : [], use: use(l.use), snap: null };
    s.live.snap = cleanSnap(l.snap, all);
  } else if (d && own.includes(d.item) && all.includes(d.foe) && d.foe !== d.item && laws(d.laws)) s.dare = { item: d.item, foe: d.foe, laws: [...d.laws], use: use(d.use), snap: cleanSnap(d.snap, all) };
  else if (h && own.includes(h.item) && laws(h.laws)) s.held = { item: h.item, laws: [...h.laws], slot: Object.hasOwn(SLOT, h.slot) ? h.slot : '', day: int(h.day) ? h.day : 0, went: h.went === 1 ? 1 : 0, fail: int(h.fail) ? h.fail : 0, no: int(h.no, 1e9) ? h.no : s.n };
  return s;
}
const cleanSnap = (p, all) => p && [p.hp, p.ult].every(a => Array.isArray(a) && a.length === 2 && a.every(v => num(v, 0, 100))) && num(p.time, 0, 1e5) && Array.isArray(p.items) && p.items.length === 2 && p.items.every(k => all.includes(k)) && int(p.sly, 2) && [null, -1, 0, 1].includes(p.end) ? { hp: [...p.hp], ult: [...p.ult], time: p.time, items: [...p.items], sly: p.sly, end: p.end } : null;
const use = o => Object.fromEntries(Object.keys(SLOT).filter(k => int(o?.[k])).map(k => [k, o[k]]));

// วันตัดที่ตีห้า เล่นข้ามเที่ยงคืนยังนับเป็นคืนเดียวกัน
export const evening = (ms, offMin = 0) => Math.floor((ms - offMin * 6e4 - 5 * 36e5) / 864e5);
// เป้าต่อไปสองชิ้นในสมุดของโจร: เฉพาะที่ยังไม่มี และไม่ใช่ชิ้นที่กำลังล่า
export function pair(own, all, o) { const r = rand(o.seed || 1); for (let i = 0; i < 9; i++) r(); return all.filter(k => !own.includes(k) && k !== o.item).map(k => [r(), k]).sort((a, b) => a[0] - b[0]).map(x => x[1]).slice(0, 2); }

// จัดเบาะแสสามใบ: เป้าที่เห็นตัวแล้วต้องอยู่ในนั้นและมาก่อน   โจรร่างโหดไม่ถือของที่ค้างอยู่ (ไปเจอได้ที่ห้องชิงคืนเท่านั้น)
export function steer(list, eye, gone, own) {
  const has = k => list.some(q => q.item === k), rest = own.filter(k => !gone.includes(k));
  if (list.some(q => q.fresh)) for (const k of eye) if (!has(k)) { const q = list.find(q => q.fresh && !eye.includes(q.item)); if (q) q.item = k; }
  for (const q of list) if (!q.fresh && gone.includes(q.item)) q.item = rest.find(k => !has(k)) || rest[0];
  return list.sort((a, b) => eye.includes(b.item) - eye.includes(a.item));
}

/* ---------- สมุดเดิมพัน: อ่านของล่าสุดก่อนแก้ทุกครั้ง หลายหน้าต่างจึงไม่ทับกัน ---------- */
// io = { get, set }   own() = คลังล่าสุดที่รวมทุกหน้าต่างแล้ว
export class Book {
  constructor(io, all, own, seed) { Object.assign(this, { io, all, own, seed }); this.s = null; this.pull(); if (!io.get()) this.put(); }
  pull() { let o = null; const raw = this.io.get(); try { o = JSON.parse(raw); } catch { /* อ่านไม่ออก เริ่มใหม่ */ } if (raw || !this.s) this.s = clean(o, this.all, this.own(), this.seed); return this.s; }
  put(step) { if (step) this.s.n++; this.io.set(JSON.stringify(this.s)); return this.key; }
  get key() { return this.s.id + ':' + this.s.n; }
  ours(key) { this.pull(); return key === this.key; }
  // ของที่เอาไปล่าไม่ได้ตอนนี้
  get gone() { const { held, live, dare } = this.s; return [held?.item, live?.item, dare?.item].filter(Boolean); }
  // เป้าที่เห็นตัวแล้ว ใช้ได้จนกว่าจะล่าได้สักชิ้นในคู่นั้น
  get eye() { const own = this.own(); return this.s.eye.some(k => own.includes(k)) ? [] : this.s.eye; }
  get free() { this.pull(); return !this.gone.length && this.own().length > 1; }
  asked() { this.pull(); this.s.tally.asked++; this.put(); }
  skipped() { this.pull(); this.s.skip++; this.put(); }
  place(item, o, r) { this.pull(); if (!this.free || !this.own().includes(item)) return ''; this.s.live = { item, offer: { item: o.item, fresh: !!o.fresh, laws: [...o.laws], seed: o.seed }, hearts: r.hearts, level: r.level, last: r.last || '', arm: '', eye: pair(this.own(), this.all, o), use: {}, snap: null }; this.s.skip = 0; this.s.tally.bet++; return this.put(1); }
  // เข้าห้อง: หน้าต่างนี้เป็นเจ้าของการดวล หน้าต่างอื่นที่เปิดค้างไว้หมดสิทธิ์
  enter(key, arm, snap) { if (!this.ours(key) || !this.s.live) return ''; Object.assign(this.s.live, { arm, snap }); return this.put(1); }
  keep(key, snap, slots) { const l = this.ours(key) && (this.s.live || this.s.dare); if (!l) return false; Object.assign(l, { snap, use: slots }); this.put(); return true; }
  // จบหนึ่งห้อง   คืน { key, left } หรือ null ถ้าหน้าต่างนี้หมดสิทธิ์แล้ว
  round(key, winner, day) {
    if (!this.ours(key) || !this.s.live) return null; const s = this.s, l = s.live; l.snap = null;
    if (winner === 0) { s.eye = l.eye.filter(k => !this.own().includes(k)); if (s.eye.length < 2) s.eye = pair(this.own(), this.all, l.offer); s.live = null; s.tally.won++; return { key: this.put(1), left: l.hearts, live: l, won: true }; }
    if (winner === 1 && --l.hearts < 1) { s.held = { item: l.item, laws: [...l.offer.laws], slot: favourite(l.use), day, went: 0, fail: 0, no: s.n + 1 }; s.live = null; s.tally.lost++; return { key: this.put(1), left: 0, live: l, lost: true }; }
    return { key: this.put(1), left: l.hearts, live: l };
  }
  /* ปลุกพลัง: ลงชื่อก่อนเข้าสนาม จดผลครั้งเดียว   ปิดหน้ากลางคันกลับมาที่พลังเดิม */
  dare(item, foe, laws) { this.pull(); if (!this.free || !this.own().includes(item)) return ''; this.s.dare = { item, foe, laws: [...laws], use: {}, snap: null }; return this.put(1); }
  again() { this.pull(); return this.s.dare ? this.put(1) : ''; } // หน้าต่างนี้รับดวลต่อ หน้าต่างอื่นหมดสิทธิ์
  // wake(item) จดว่าตื่นแล้วก่อนล้างดวล ปิดหน้าตรงกลางพอดีก็ไม่เสียรางวัล
  settle(key, winner, day, wake) {
    if (!this.ours(key) || !this.s.dare) return null; const s = this.s, d = s.dare; if (winner < 0) { d.snap = null; return { key: this.put(1), item: d.item, draw: true }; } if (winner === 0) wake?.(d.item);
    s.dare = null; if (winner === 1) s.held = { item: d.item, laws: [...d.laws], slot: favourite(d.use), day, went: 0, fail: 0, no: s.n + 1 }; return { key: this.put(1), item: d.item, won: winner === 0 };
  }
  // เริ่มไปชิงคืน   นับครั้งแรกของแต่ละชิ้นว่าไปเองในคืนเดียวกันไหม
  chase(day) { this.pull(); const h = this.s.held; if (!h) return null; this.s.tally.back++; if (!h.went) { h.went = 1; if (h.day === day) this.s.tally.same++; } this.put(); return h; }
  regain(no) { this.pull(); if (this.s.held?.no !== no) return false; this.s.held = null; this.s.tally.got++; this.put(1); return true; }
  // ชิงไม่สำเร็จ ของยังอยู่กับเขา และเขาจำท่าของรอบนี้แทน
  learn(no, slot) { this.pull(); const h = this.s.held; if (h?.no !== no) return; h.fail++; if (slot) h.slot = slot; this.put(); }
  // ย้ายเครื่อง
  carry() { const { v, id, n, held, live, dare, eye } = this.pull(); return n ? { v, id, n, held, live, dare, eye } : undefined; }
}
// รับรหัสย้ายของ ก่อนรวมคลัง   คืนรายชื่อของที่ยังไม่ให้เข้าคลัง เพราะโจรถืออยู่และเครื่องนี้ค้างได้ทีละชิ้น
// สายเดียวกัน (id ตรง) เชื่อเลขรุ่นที่ใหม่กว่า รหัสเก่าจึงเอาของที่เสียไปแล้วกลับมาไม่ได้   ของที่เครื่องนี้ล่ามาเองแล้ว ไม่โดนริบ
export function receive(book, raw, coming) {
  const s = book.pull(), had = [...book.own()], o = raw && clean(raw, book.all, [...new Set([...had, ...coming])], 1), it = o?.held?.item || o?.live?.item || o?.dare?.item; if (!o || !o.n) return [];
  const adopt = n => { Object.assign(s, { n, held: o.held, live: o.live, dare: o.dare, eye: o.eye }); };
  if (o.id === s.id) { if (o.n > s.n) { adopt(o.n); book.io.set(JSON.stringify(s)); } return []; }
  if (it && had.includes(it) && !START.includes(it)) return []; // ชิ้นเริ่มต้นมีทุกเครื่องอยู่แล้ว ถ้าค้างก็ต้องค้างตามมา
  if (!s.n) { s.id = o.id; adopt(o.n); book.io.set(JSON.stringify(s)); return []; }
  if (!it) return []; if (s.held || s.live || s.dare) return [it]; const n = s.n + 1; s.held = o.held && { ...o.held, no: n }; s.live = o.live; s.dare = o.dare; s.n = n; book.io.set(JSON.stringify(s)); return [];
}

/* ---------- ในห้อง ---------- */
// ปิดเกมกลางคันแล้วกลับมาที่พลังเท่าเดิม   ตัดสินไปแล้วหรือร่วงพ้นขอบแล้ว จำผลไว้เลย
export function snapOf(w) {
  const gone = f => f.hp <= 0 || f.out || f.st === 'fall' && f.y < -1.2, [a, b] = w.f.map(gone), end = w.phase === 'over' ? w.winner : a && b ? -1 : a ? 1 : b ? 0 : null;
  return { hp: w.f.map(f => Math.max(0, Math.min(100, f.hp))), ult: w.f.map(f => Math.max(0, Math.min(100, f.ult))), items: w.f.map(f => f.item), time: w.time, sly: w.sly || 0, end };
}
export function resume(w, p) { w.f.forEach((f, i) => { f.hp = p.hp[i]; f.ult = p.ult[i]; }); w.time = p.time; w.sly = p.sly; }

// นับว่าเรากดอะไรบ่อย   ท่าต่อชุดไม่นับ อัลติไม่นับ
export function tapes(w, ev, n) { for (const e of ev) if (e.type === 'swing' && e.id === 0) { const f = w.f[0], S = slotsOf(f), k = Object.keys(SLOT).find(k => S[k] === e.move) || (MOVES[e.move].kind === 'skill' && !MOVES[e.move].sub && !MOVES[e.move].ult ? 'skill' : ''); if (k) n[k] = (n[k] || 0) + 1; } return n; }
export const favourite = n => Object.entries(n).sort((a, b) => b[1] - a[1])[0]?.[0] || '';
// จอมโจรจำท่าที่เรากดบ่อยได้ตั้งแต่เริ่ม: เติมความจำเรื่อง "คนกดท่าเดิมซ้ำ" ที่บอตมีอยู่แล้ว ไม่มีกติกาใหม่   เปลี่ยนไปใช้ท่าอื่นเขาก็ลืม
export const MIND = 7;
export function know(w, brain, slot) { const id = slotsOf(w.f[0])[slot]; if (!id) return false; brain.hab = { mv: [id, id], seq: -1, at: w.tick - 30, old: 0, keep: MIND, gap: 0, rep: MIND, key: 0, use: false, par: false, dk: -1, dx: 0, dz: 0, gx: 0, gz: 0, mash: !!MOVES[id].chain }; return true; }
// ห้องชิงคืน: ดวลเลย ไม่ต้องผ่านห้องลูกน้อง   ปรับ level hp จาก tools/bet-odds.mjs ให้มือใหม่ชนะห้องนี้ 40-60%
// คนที่ล่าสำเร็จมาแล้วสามครั้งเจอโจรเก่งเหมือนห้องดวลปกติ แต่ถ้าไปชิงแล้วพลาดหนึ่งรอบ เขากลับมาระดับมือใหม่ จะได้ไม่มีทางตัน
export const HP = 60, TUNE = { umb: 54, amp: 54, cam: 52, kite: 56, flip: 56, soul: 67, pan: 70 }, PRO = { wins: 3, hp: 90 };
export const duel = (h, wins = 0) => ({ grudge: h.no, at: 0, hearts: HEARTS, last: '', rooms: [{ laws: [...h.laws], foe: h.item, boss: true, sly: 0, lend: null, slot: h.slot, ...(wins >= PRO.wins && !h.fail ? { level: 'hard', hp: PRO.hp } : { level: 'mid', hp: TUNE[h.item] || HP }) }] });

export const BOW = ['ขอบคุณที่ดูแลมาให้ {} เข้ากับหมวกฉันพอดี', 'รับไว้ด้วยความเคารพ ส่วน{}ฉันรับไว้ด้วยความอยากได้', '{}ของคุณ เอ๊ย ของฉัน สวยจัง', 'ไม่ต้องลุกมาส่ง {}กับฉันกลับกันเองได้', 'ไว้คิดถึง{}เมื่อไร รู้ใช่ไหมว่าฉันอยู่ไหน'];
export const TAUNT = { '': 'มาเอาคืนเหรอ ได้ เข้ามา' }; for (const k in SLOT) TAUNT[k] = `จะ${SLOT[k]}อีกใช่ไหม ฉันซ้อมรับมาแล้ว`;
