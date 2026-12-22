// คุมการสู้กับเพื่อน: หน้าเลือกห้อง รอเพื่อน เริ่มยก และบอกเมื่อเน็ตหรือเพื่อนหายไป
// ฝั่งภาพ (main.js) เห็นแค่โลกที่ตัวเราเป็นลำดับ 0 กับรายการเหตุการณ์ เหมือนตอนสู้บอต
import { ITEMS } from './sim.js';
import { Duel } from './net.js';
import { getRoom, Table, Lobby, ROOMS } from './room.js';
const $ = id => document.getElementById(id), HOW = 'เลือกห้องเดียวกันทั้งสองเครื่อง แล้วเกมจะเริ่มเอง';
export class Online {
  // hooks: item() start(โลก) end() resume() home() full()
  constructor(hooks) {
    Object.assign(this, { hooks, api: undefined, table: null, lobby: null, duel: null, room: 0, open: false, moved: false, ended: false, sentAt: 0, note: '', put: {}, last: [{}, {}] });
    $('r-list').append(...Array.from({ length: ROOMS }, (_, i) => { const b = document.createElement('button'), n = document.createElement('b'), s = document.createElement('small'); b.className = 'room'; n.textContent = `ห้อง ${i + 1}`; b.append(n, s); b.onclick = () => this.join(i + 1); return b; }));
    $('r-back').onclick = () => { if (this.room) this.leaveRoom(); else hooks.home(); }; $('l-home').onclick = () => hooks.home(); $('l-again').onclick = () => this.again();
    document.addEventListener('visibilitychange', () => this.table?.set({ h: document.hidden ? 1 : null }));
  }
  // เลขตัวละครของเพื่อนมาจากเครื่องเขา ตรวจก่อนใช้ ถ้าซ้ำกับเราให้เห็นเป็นตัวถัดไป
  look(n, mine) { const v = this.table?.seen?.lk, k = Number.isInteger(v) && v >= 0 && v < n ? v : 0; return k === mine ? (k + 1) % n : k; }
  get on() { return !!this.duel?.rb; }
  // ปิดหน้าไปไม่ต้องหยุดตาม: ตัวจับเวลานี้ทำงานแม้ไม่ได้วาดภาพ
  async show() {
    this.open = true; this.note = ''; $('rooms').hidden = false; this.timer ||= setInterval(() => this.beat(), 100); this.paint();
    if (this.api) return; this.api = undefined; const slow = setTimeout(() => { if (this.api === undefined && !this.note) { this.note = 'ยังต่อไม่ติด ขอเวลาอีกสักครู่...'; this.paint(); } }, 6000);
    const api = this.asking ||= getRoom(); this.api = await api; clearTimeout(slow); this.asking = null; if (!this.open) return;
    this.note = this.api ? '' : 'เล่นกับเพื่อนไม่ได้จากหน้านี้ ต้องเปิดลิงก์เกมใน Claude และล็อกอินก่อน'; if (this.api) { this.lobby = new Lobby(this.api); this.lobby.open(); } this.paint();
  }
  join(n) {
    if (!this.api || this.room) return; this.hooks.full(); this.room = n; this.note = ''; this.lobby?.tell(n);
    this.table = new Table(this.api, 'duel-' + n, { onpair: me => this.pair(me), onmessage: m => this.guard(() => this.duel?.receive(m)) }); this.table.open(); if (document.hidden) this.table.set({ h: 1 }); this.paint();
  }
  leaveRoom(note = '') { this.table?.close(); this.table = this.duel = null; this.room = 0; this.ended = this.broken = false; this.note = note; this.lobby?.tell(0); $('lost').hidden = $('ping').hidden = true; this.paint(); }
  close() { if (!this.open || this.stay) return; this.leaveRoom(); this.open = false; this.lobby?.close(); this.lobby = null; clearInterval(this.timer); this.timer = 0; $('rooms').hidden = true; }
  // เพื่อนเดิมไปแล้ว รอคนใหม่ในห้องเดิม
  again() { this.duel = null; this.ended = this.broken = false; $('lost').hidden = $('ping').hidden = true; this.stay = true; this.hooks.home(); this.stay = false; $('rooms').hidden = false; if (this.table.state === 'gone') this.table.renew(); else { const n = this.room; this.leaveRoom(); this.join(n); } this.paint(); }
  pair(me) { const d = this.duel = new Duel({ me }); d.onstart = () => this.start(); d.ready(this.hooks.item()); this.table.set({ lk: this.hooks.look() }); this.send(); }
  start() { this.ended = false; this.last = [{}, {}]; this.put = {}; $('rooms').hidden = $('lost').hidden = true; $('ping').hidden = false; this.hooks.start(this.duel.view()); }
  ready(item) { this.duel.ready(item); this.send(); }
  send() { this.sentAt = performance.now(); this.table?.set({ m: this.duel.message() }); }
  // ข้อมูลเพี้ยนจากอีกฝั่งต้องไม่ทำให้หน้าเว็บเราพัง
  guard(f) { try { return f(); } catch (e) { console.warn('net', e); this.broken = true; return undefined; } }

  /* ---------- เรียกจากลูปเกม ---------- */
  tick(read) { this.moved = false; return this.guard(() => { this.moved = this.duel.tick(read); this.send(); return this.duel.events(); }) || []; }
  view() { return this.duel.view(); }
  settle() { if (this.duel.done && !this.ended) { this.ended = true; this.hooks.end(); } }
  // ย้อนเดินแล้วเวลาในท่าอาจข้ามไปหลายจังหวะ ไล่ให้ครบ เอฟเฟกต์ที่ผูกกับจังหวะจะได้ไม่หาย และไม่เล่นซ้ำ
  steps(f, i) { const key = f.serial + f.st + f.move, l = this.last[i], from = l.key === key ? l.t + 1 : Math.max(1, f.t - 12), out = []; for (let t = from; t < f.t; t++) out.push({ ...f, t }); if (f.t >= from) out.push(f); this.last[i] = { key, t: l.key === key ? Math.max(l.t, f.t) : f.t }; return out; }
  get pace() { return this.duel.pace; }

  /* ---------- ทุก 0.1 วินาที แม้หน้าจอไม่ได้วาด ---------- */
  beat() {
    this.guard(() => { this.table?.look(); if (this.duel && performance.now() - this.sentAt > 90) this.send(); });
    if (this.ended && this.duel && !this.duel.done) { this.ended = false; this.hooks.resume(); } // โดนแก้สถานะหลังคิดว่าจบยกแล้ว
    this.paint();
  }
  text(id, v) { if (this.put[id] !== v) { this.put[id] = v; $(id).textContent = v; } }
  paint() {
    const T = this.table, D = this.duel, state = T?.state;
    if (!D) {
      const n = this.lobby?.counts();
      [...$('r-list').children].forEach((b, i) => { const c = n?.[i + 1] || 0; b.disabled = !this.api || (this.room > 0 && this.room !== i + 1); b.setAttribute('aria-pressed', this.room === i + 1); const s = !this.api || !n ? '' : this.room === i + 1 ? 'คุณอยู่ห้องนี้' : c === 0 ? 'ว่าง' : c === 1 ? 'มีคนรออยู่ 1 คน' : 'เต็ม'; if (b.lastChild.textContent !== s) b.lastChild.textContent = s; });
      this.text('r-back', this.room ? 'ออกจากห้อง' : 'หน้าแรก');
      this.text('r-say', !this.room ? this.note || (this.api === undefined ? 'กำลังต่อเน็ต...' : HOW) : state === 'full' ? `ห้อง ${this.room} เต็ม มีคนเล่นครบสองคนแล้ว รอตรงนี้จนว่าง หรือออกไปเลือกห้องอื่น` : state === 'old' ? 'เกมสองเครื่องเป็นคนละรุ่น ให้โหลดหน้าใหม่ทั้งสองเครื่อง' : state === 'denied' ? 'บัญชีนี้เข้าห้องไม่ได้ ต้องล็อกอิน Claude และได้รับสิทธิ์เปิดเกมนี้ก่อน' : state === 'error' ? 'เข้าห้องไม่สำเร็จ ลองออกแล้วเข้าใหม่' : state === 'join' ? 'กำลังเข้าห้อง...' : `รอเพื่อนเข้าห้อง ${this.room} ... ให้เพื่อนกด "สู้กับเพื่อน" แล้วเลือกห้อง ${this.room}`);
      return;
    }
    const quiet = performance.now() - D.heard, gone = state === 'gone' || state === 'error' || state === 'denied', why = this.broken ? ['ต่อกันไม่ติด', 'ข้อมูลจากอีกเครื่องผิดปกติ ลองเริ่มใหม่'] : state === 'gone' ? ['เพื่อนออกไปแล้ว', 'จะรอคนใหม่ในห้องเดิม หรือกลับหน้าแรกก็ได้'] : gone ? ['หลุดจากห้อง', 'ห้องปิดการเชื่อมต่อ ลองเข้าใหม่อีกครั้ง'] : T.cut ? ['เน็ตของคุณหลุด', 'กำลังต่อใหม่ให้ เกมหยุดรออยู่'] : T.away && !D.done ? ['เพื่อนสลับไปหน้าอื่น', 'เกมหยุดรออยู่ กลับมาแล้วเล่นต่อได้เลย'] : quiet > 3000 ? ['สัญญาณเพื่อนหายไป', 'กำลังรออยู่ ถ้ากลับมาจะเล่นต่อได้เลย'] : null;
    $('lost').hidden = !why; if (why) { this.text('l-title', why[0]); this.text('l-text', why[1]); $('l-again').hidden = !gone && !this.broken; }
    const ms = Math.round(D.rtt / 5) * 5; this.text('ping', D.rb?.stuck && quiet > 350 ? 'รอสัญญาณเพื่อน' : ms ? `เน็ตไปกลับ ${ms} ms` : 'กำลังวัดเน็ต'); $('ping').dataset.q = ms > 260 ? 2 : ms > 160 ? 1 : 0;
    if (this.ended) this.hooks.wait(D.waiting, D.friendReady);
  }
}
