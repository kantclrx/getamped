// คุมการสู้กับเพื่อน: หน้าเลือกห้อง รอเพื่อน เริ่มยก และบอกเมื่อเน็ตหรือเพื่อนหายไป
// ฝั่งภาพ (main.js) เห็นแค่โลกที่ตัวเราเป็นลำดับ 0 กับรายการเหตุการณ์ เหมือนตอนสู้บอต
import { ITEMS } from './sim.js';
import { Duel } from './net.js'; import { skinFor } from './kits/forms.js';
import { getRoom, inClaude, Table, Lobby, ROOMS } from './room.js'; import { newName } from './webroom.js'; import { phone } from './phone.js'; import { MAPS, HOME, suits, suited } from './maps.js';
const $ = id => document.getElementById(id), HOW = 'เลือกห้องเดียวกันทั้งสองเครื่อง แล้วเกมจะเริ่มเอง';
// เว็บของเราเอง: ห้องคือลิงก์ ใครมีลิงก์ก็เข้าได้ ชื่อห้องอยู่หลัง # จึงไม่ถูกส่งไปกับคำขอหน้าเว็บ
const ROOM = /#r=([a-z2-9]{10})(?![a-z0-9])/, LAST = 'punch-room', MADE = 'punch-room-made', fromLink = () => location.hash.match(/^#r=([a-z2-9]{10})$/)?.[1] || '', memo = v => { try { if (v) localStorage.setItem(LAST, v); return localStorage.getItem(LAST) || ''; } catch { return ''; } };
const mark = name => { try { history.replaceState(null, '', location.pathname + location.search + (name ? '#r=' + name : '')); } catch { /* บางแอปไม่ให้แก้ */ } };
const LIMIT = 'วันนี้เล่นกันครบโควตาฟรีของเว็บแล้ว เล่นกับเพื่อนได้อีกหลัง 7 โมงเช้า ระหว่างนี้ล่าของหรือสู้บอตได้ตามปกติ';
export const WHY = { limit: LIMIT, down: 'ต่อเข้าห้องไม่ได้ เช็กเน็ตแล้วกดลองใหม่ ถ้าเน็ตปกติแปลว่าตัวกลางของเว็บมีปัญหา รอสักพัก', twin: 'ห้องนี้เปิดซ้ำอยู่ในอีกแท็บ เกมย้ายไปแท็บนั้นแล้ว', crowd: 'มีคนเปิดลิงก์นี้พร้อมกันเยอะเกินไป ลองใหม่อีกที หรือสร้างลิงก์ใหม่', bad: 'ลิงก์นี้ไม่สมบูรณ์ ขอลิงก์ใหม่จากเพื่อน' };
// ร่างของของแต่ละชิ้นที่เพื่อนแต่งไว้ ค่ามาจากเครื่องเขา ตรวจก่อนใช้
export const formsOf = v => Object.fromEntries(Object.keys(ITEMS).map(k => [k, skinFor(k, v && typeof v === 'object' && Object.hasOwn(v, k) ? v[k] : '')]));
// แถวเลือกฉาก ใช้ร่วมกันทั้งห้องสองคนและห้องหลายคน   on = ฉากที่เลือกอยู่   can = กดเปลี่ยนได้ไหม (ไม่ได้ = เห็นชื่อเป็นสีจาง)   แก้ของเดิมในที่ ไม่สร้างใหม่ คีย์บอร์ดจะได้ไม่หลุด
export function mapRow(box, l, on, can, show = true) {
  box.hidden = !show || l.length < 2; const key = l.join(); if (box.dataset.l !== key) { box.dataset.l = key; box.innerHTML = l.map(k => `<label><input type="radio" name="${box.id}" value="${k}"><span>${MAPS[k].name}</span></label>`).join(''); }
  for (const r of box.querySelectorAll('input')) { if (r.checked !== (r.value === on)) r.checked = r.value === on; if (r.disabled === can) r.disabled = !can; }
}
export class Online {
  // hooks: item() start(โลก) end() resume() home() full()
  constructor(hooks) {
    Object.assign(this, { hooks, api: undefined, table: null, lobby: null, duel: null, room: 0, open: false, moved: false, ended: false, sentAt: 0, note: '', put: {}, last: [{}, {}], map: HOME, made: '' });
    $('r-maps').onchange = e => { this.map = e.target.value; if (this.duel) { this.duel.place(this.map); this.guard(() => this.send()); } this.paint(); };
    $('r-list').append(...Array.from({ length: ROOMS }, (_, i) => { const b = document.createElement('button'), n = document.createElement('b'), s = document.createElement('small'); b.className = 'room'; n.textContent = `ห้อง ${i + 1}`; b.append(n, s); b.onclick = () => this.join(i + 1); return b; }));
    $('r-back').onclick = () => { if (this.room && !this.api?.links) this.leaveRoom(); else hooks.home(); }; $('l-home').onclick = () => hooks.home();
    $('r-go').onclick = () => { this.tapped = true; if (this.table?.state === 'old') return location.reload(); if (this.duel) this.go(); else if (this.table?.state === 'error') this.enter(this.room); this.paint(); };
    $('r-share').onclick = () => this.share(); $('r-copy').onclick = () => this.copy(); $('r-new').onclick = () => { this.enter(this.make()); }; $('r-paste').onclick = () => this.paste(); $('r-paste').hidden = !phone().home;
    addEventListener('hashchange', () => { const n = fromLink(); if (n && n !== this.room && !inClaude()) { if (this.api?.links && this.open) { if (this.on) hooks.home(); this.show(false, n); } else this.boot(); } });
    document.addEventListener('visibilitychange', () => this.table?.set({ h: document.hidden ? 1 : null }));
  }
  // เลขตัวละครของเพื่อนมาจากเครื่องเขา ตรวจก่อนใช้ ถ้าซ้ำกับเราให้เห็นเป็นตัวถัดไป
  look(n, mine) { const v = this.table?.seen?.lk, k = Number.isInteger(v) && v >= 0 && v < n ? v : 0; return k === mine ? (k + 1) % n : k; }
  // ร่างของของแต่ละชิ้นที่เพื่อนแต่งไว้ (ภาพกับเสียงเท่านั้น ไม่เข้ากติกาและไม่เข้าลายนิ้วมือของโลก)  ส่งทั้งชุด จะได้ไม่บอกว่าเลือกชิ้นไหน
  forms() { return formsOf(this.table?.seen?.fm); }
  get on() { return !!this.duel?.rb; }
  // ปิดหน้าไปไม่ต้องหยุดตาม: ตัวจับเวลานี้ทำงานแม้ไม่ได้วาดภาพ
  async show(tapped = true, name = '') {
    this.hooks.use(); this.tapped = tapped; this.want = name; this.open = true; this.note = ''; $('rooms').hidden = false; this.timer ||= setInterval(() => this.beat(), 100); this.paint();
    if (this.api) return this.links(); this.api = undefined; const slow = setTimeout(() => { if (this.api === undefined && !this.note) { this.note = 'ยังต่อไม่ติด ขอเวลาอีกสักครู่...'; this.paint(); } }, 6000);
    const api = this.asking ||= getRoom(); this.api = await api; clearTimeout(slow); this.asking = null; if (!this.open) return;
    this.note = this.api ? '' : inClaude() ? 'เล่นกับเพื่อนไม่ได้จากหน้านี้ ต้องเปิดลิงก์เกมใน Claude และล็อกอินก่อน' : 'เว็บที่เปิดอยู่นี้ไม่มีตัวกลางสำหรับเล่นกับเพื่อน'; if (this.api?.links) return this.links(); if (this.api) { this.lobby = new Lobby(this.api); this.lobby.open(); } this.paint();
  }
  /* ---------- ห้องแบบลิงก์ (เว็บของเราเอง) ---------- */
  // เปิดเกมจากลิงก์ของเพื่อน: เข้าห้องให้เลย เหลือแค่กดพร้อมหนึ่งครั้ง (เบราว์เซอร์ให้เสียงกับเต็มจอเฉพาะตอนที่กด)
  boot() { const n = fromLink(); if (!n || inClaude()) return; $('intro').hidden = true; this.show(false, n); }
  // ห้องที่เครื่องนี้สร้าง: คนสร้างเป็นคนเลือกฉาก   จำไว้ข้ามการโหลดหน้าใหม่
  make() { const n = this.made = newName(); try { localStorage.setItem(MADE, n); } catch { /* จำไม่ได้ก็ใช้แค่รอบนี้ */ } return n; }
  get own() { if (!this.room) return false; if (this.made === this.room) return true; try { return localStorage.getItem(MADE) === this.room; } catch { return false; } }
  links() { if (!this.api?.links || (this.room && (!this.want || this.want === this.room))) return; const last = memo(); if (this.open && (!this.room || this.want)) this.enter(this.want || fromLink() || (/^[a-z2-9]{10}$/.test(last) ? last : this.make())); }
  enter(name) { if (this.room) this.leaveRoom(); memo(name); mark(name); this.said = ''; this.join(name); }
  // ค่า openExternalBrowser เป็นของ LINE: กดลิงก์แล้วเปิดใน Safari หรือ Chrome เลย ไม่ค้างในเบราว์เซอร์ของ LINE  แอปอื่นไม่สนใจค่านี้
  get link() { return location.origin + location.pathname + '?openExternalBrowser=1#r=' + this.room; }
  // เปิดจากไอคอนหน้าจอโฮมของ iPhone: ลิงก์ในแชตไปเปิดที่ Safari เสมอ และในนี้ไม่มีช่องที่อยู่ จึงต้องให้วางเอง
  async paste() { let t = ''; try { t = await navigator.clipboard.readText(); } catch { /* ไม่ให้อ่าน */ } let n = t.match(ROOM)?.[1]; if (!n) n = (prompt('วางลิงก์ที่เพื่อนส่งมา') || '').match(ROOM)?.[1]; if (n) { this.tapped = true; this.enter(n); } else { this.said = 'ยังไม่เจอลิงก์ห้อง คัดลอกลิงก์จากแชตแล้วลองใหม่'; this.paint(); } }
  async share() {
    if (navigator.share) try { await navigator.share({ title: document.title, text: 'มาตีกัน กดลิงก์แล้วเข้าห้องได้เลย', url: this.link }); return; } catch (e) { if (e?.name === 'AbortError') return; }
    this.copy();
  }
  async copy() { try { await navigator.clipboard.writeText(this.link); this.said = 'คัดลอกลิงก์แล้ว ส่งให้เพื่อนได้เลย'; } catch { $('r-url').focus(); $('r-url').select(); this.said = 'แตะค้างที่ลิงก์แล้วเลือกคัดลอก'; } this.paint(); }
  go() { if (this.duel && !this.duel.rb && !this.duel.waiting) this.ready(this.hooks.item()); }
  // คนอื่นในห้องที่ยังว่าง   same = เบราว์เซอร์เดิมของเพื่อน (โหลดหน้าใหม่หรือกดลิงก์ซ้ำ)
  comer() { const T = this.table, f = T?.friend; if (!this.api?.links || !f || !T.c) return null; const l = T.c.peers().filter(p => !p.sameTab && p.presence.s !== f.s && typeof p.presence.s === 'string' && !T.c.peers().some(o => o !== p && o.presence.vs?.[0] === p.peer && p.presence.vs?.[0] === o.peer)); const same = (T.away || T.state === 'gone' || performance.now() - this.duel.heard > 2000) && l.find(p => p.presence.b && p.presence.b === T.seen?.b); return same ? { same: true } : l.length ? { same: false } : null; }
  join(n) {
    if (!this.api || this.room) return; if (!this.api.links || this.tapped) this.hooks.full(); this.room = n; this.note = ''; this.lobby?.tell(n);
    this.table = new Table(this.api, this.api.links ? n : 'duel-' + n, { tag: { mk: this.api.links && this.own ? 1 : 0 }, onpair: (me, p) => this.pair(me, p.mk === 1), onmessage: m => this.guard(() => this.duel?.receive(m)) }); this.table.open(); if (document.hidden) this.table.set({ h: 1 }); this.paint();
  }
  leaveRoom(note = '') { this.table?.close(); this.table = this.duel = null; this.room = 0; this.ended = this.broken = false; this.note = note; this.lobby?.tell(0); $('lost').hidden = $('ping').hidden = true; this.paint(); }
  close() { if (!this.open || this.stay) return; this.leaveRoom(); this.open = false; this.lobby?.close(); this.lobby = null; clearInterval(this.timer); this.timer = 0; $('rooms').hidden = true; if (this.api?.links) mark(''); }
  // เพื่อนเดิมไปแล้ว รอคนใหม่ในห้องเดิม
  again() { this.duel = null; this.ended = this.broken = false; $('lost').hidden = $('ping').hidden = true; this.stay = true; this.hooks.home(); this.stay = false; $('rooms').hidden = false; if (this.table.state === 'gone') this.table.renew(); else { const n = this.room; this.leaveRoom(); this.join(n); } this.paint(); }
  // คนสร้างห้องเลือกฉาก   ถ้าไม่มีใครเป็นคนสร้าง (หรือเปิดสองแท็บในเครื่องเดียว) ใช้เลขที่นั่งตัดสิน สองเครื่องจึงได้คำตอบเดียวกันเสมอ
  pair(me, his) { const mine = this.table.tag.mk === 1, d = this.duel = new Duel({ me, lead: mine === his ? !me : mine }); d.map = suits(this.map, 2); d.drops = !!this.hooks.drops?.(); d.onstart = () => this.start(); if (this.tapped || !this.api.links) d.ready(this.hooks.item()); this.table.set({ lk: this.hooks.look(), fm: this.hooks.form() }); this.send(); this.paint(); }
  start() { this.ended = false; this.said = ''; this.last = [{}, {}]; this.put = {}; $('rooms').hidden = $('lost').hidden = true; $('ping').hidden = false; this.hooks.start(this.duel.view()); }
  ready(item) { this.table?.set({ fm: this.hooks.form() }); this.duel.drops = !!this.hooks.drops?.(); this.duel.ready(item); this.send(); }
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
    this.guard(() => { this.table?.look(); if (this.duel && performance.now() - this.sentAt > (this.api?.links && !this.duel.playing ? 400 : 90)) this.send(); });
    if (this.ended && this.duel && !this.duel.done) { this.ended = false; this.hooks.resume(); } // โดนแก้สถานะหลังคิดว่าจบยกแล้ว
    if (this.api?.links && this.duel) {
      const c = this.comer(); if (c && !document.hidden && (c.same || this.table.state === 'gone')) return this.again();
      if (!this.duel.done) this.idle = 0; else if (performance.now() - (this.idle ||= performance.now()) > 6e5) { this.hooks.home(); return; } // ลืมเปิดทิ้งไว้ ไม่ให้กินโควตา
    }
    this.paint();
  }
  text(id, v) { if (this.put[id] !== v) { this.put[id] = v; $(id).textContent = v; } }
  invite(T, D, state) {
    const alone = !D, bad = state === 'error' || state === 'denied', ask = !bad && !this.tapped; $('r-list').hidden = true; $('r-link').hidden = !this.room || !alone || (bad && T.why !== 'crowd'); const old = state === 'old'; $('r-go').hidden = !ask && !bad && !old; this.text('r-go', old ? 'โหลดหน้าใหม่' : bad ? 'ลองใหม่' : 'พร้อมสู้'); $('r-many').hidden = !alone;
    mapRow($('r-maps'), suited(2), D ? D.picked : suits(this.map, 2), D ? D.lead && !D.plan : this.own, !bad && !old && !!this.room && (D ? !!D.picked : this.own && state !== 'full'));
    if (this.put.url !== this.room) { this.put.url = this.room; $('r-url').value = this.room ? this.link : ''; }
    this.text('r-say', bad ? WHY[T.why] || WHY.down : D ? (ask ? 'เจอเพื่อนแล้ว กดพร้อมสู้ได้เลย' : T.away ? 'เจอเพื่อนแล้ว แต่เขายังเปิดหน้าอื่นอยู่ กลับมาเมื่อไรเริ่มเลย' : 'เจอเพื่อนแล้ว รอเพื่อนกดพร้อม') : state === 'full' ? 'ห้องนี้มีคนสู้กันครบสองคนแล้ว รอตรงนี้ พอว่างจะได้เข้าเอง' : state === 'old' ? 'เกมสองเครื่องเป็นคนละรุ่น ให้โหลดหน้าใหม่ทั้งสองเครื่อง' : !T || state === 'join' ? 'กำลังเข้าห้อง...' : T.cut ? 'เน็ตของคุณหลุด กำลังต่อใหม่ให้' : this.said || (ask ? 'เข้าห้องแล้ว รอเพื่อนที่ส่งลิงก์กลับมาที่เกม กดพร้อมสู้ไว้ก่อนได้' : 'ส่งลิงก์นี้ให้เพื่อน เพื่อนกดแล้วเจอกันในห้องนี้ ลิงก์เดิมใช้เล่นรอบหน้าได้อีก'));
  }
  paint() {
    const T = this.table, D = this.duel, state = T?.state;
    if (this.api?.links) this.invite(T, D, state); else $('r-link').hidden = $('r-go').hidden = $('r-many').hidden = $('r-maps').hidden = true;
    if (!D) {
      const n = this.lobby?.counts();
      [...$('r-list').children].forEach((b, i) => { const c = n?.[i + 1] || 0; b.disabled = !this.api || (this.room > 0 && this.room !== i + 1); b.setAttribute('aria-pressed', this.room === i + 1); const s = !this.api || !n ? '' : this.room === i + 1 ? 'คุณอยู่ห้องนี้' : c === 0 ? 'ว่าง' : c === 1 ? 'มีคนรออยู่ 1 คน' : 'เต็ม'; if (b.lastChild.textContent !== s) b.lastChild.textContent = s; });
      this.text('r-back', this.room && !this.api?.links ? 'ออกจากห้อง' : 'หน้าแรก'); if (this.api?.links) return;
      this.text('r-say', !this.room ? this.note || (this.api === undefined ? 'กำลังต่อเน็ต...' : HOW) : state === 'full' ? `ห้อง ${this.room} เต็ม มีคนเล่นครบสองคนแล้ว รอตรงนี้จนว่าง หรือออกไปเลือกห้องอื่น` : state === 'old' ? 'เกมสองเครื่องเป็นคนละรุ่น ให้โหลดหน้าใหม่ทั้งสองเครื่อง' : state === 'denied' ? 'บัญชีนี้เข้าห้องไม่ได้ ต้องล็อกอิน Claude และได้รับสิทธิ์เปิดเกมนี้ก่อน' : state === 'error' ? 'เข้าห้องไม่สำเร็จ ลองออกแล้วเข้าใหม่' : state === 'join' ? 'กำลังเข้าห้อง...' : `รอเพื่อนเข้าห้อง ${this.room} ... ให้เพื่อนกด "สู้กับเพื่อน" แล้วเลือกห้อง ${this.room}`);
      return;
    }
    const quiet = performance.now() - D.heard, gone = state === 'gone' || state === 'error' || state === 'denied', why = this.broken ? ['ต่อกันไม่ติด', 'ข้อมูลจากอีกเครื่องผิดปกติ ลองเริ่มใหม่'] : state === 'gone' ? ['เพื่อนออกไปแล้ว', 'จะรอคนใหม่ในห้องเดิม หรือกลับหน้าแรกก็ได้'] : gone ? ['หลุดจากห้อง', this.api?.links && WHY[T.why] || 'ห้องปิดการเชื่อมต่อ ลองเข้าใหม่อีกครั้ง'] : this.api?.links && !D.rb ? null : T.cut ? ['เน็ตของคุณหลุด', 'กำลังต่อใหม่ให้ เกมหยุดรออยู่'] : T.away && !D.done ? ['เพื่อนสลับไปหน้าอื่น', 'เกมหยุดรออยู่ กลับมาแล้วเล่นต่อได้เลย'] : quiet > 3000 ? ['สัญญาณเพื่อนหายไป', 'กำลังรออยู่ ถ้ากลับมาจะเล่นต่อได้เลย'] : null;
    $('lost').hidden = !why; if (why) { this.text('l-title', why[0]); this.text('l-text', why[1]); const c = !gone && !this.broken && this.comer(); $('l-again').hidden = !gone && !this.broken && !c; if (this.api?.links) this.text('l-again', c ? 'เล่นกับคนที่รออยู่' : gone && state !== 'gone' ? 'เข้าใหม่' : 'รอเพื่อนกลับมา'); }
    const ms = Math.round(D.rtt / 5) * 5; this.text('ping', D.rb?.stuck && quiet > 350 ? 'รอสัญญาณเพื่อน' : ms ? `เน็ตไปกลับ ${ms} ms` : 'กำลังวัดเน็ต'); $('ping').dataset.q = ms > 260 ? 2 : ms > 160 ? 1 : 0;
    if (this.ended) this.hooks.wait(D.waiting, D.friendReady);
  }
}
