// หน้าจอของเดิมพัน: ถามก่อนดวล เสียแล้วโจรโค้งลา ไปชิงคืน กลับมาดวลต่อ   กติกาอยู่ใน bet.js
import { KITS } from './kits/index.js'; import { ITEMS } from './sim.js'; import { THIEF } from './rig.js'; import { clue, route, weak, HEARTS } from './loot.js';
import { spec } from './chase.js'; import { Book, BOW, TAUNT, duel, evening, favourite, know, pair, resume, slotName, snapOf, tapes } from './bet.js';
const $ = id => document.getElementById(id), KEY = 'punch-bet', ALL = Object.keys(ITEMS), INK = '#1d1226', nm = k => ITEMS[k].name, QUIET = 2; // ข้ามติดกันสองครั้ง เลิกถามเอง เหลือแค่ปุ่ม
const today = () => { const d = new Date(); return evening(d.getTime(), d.getTimezoneOffset()); };

export class Bet {
  constructor(hunt) {
    this.t = hunt; this.h = hunt.h; let mem = null; const io = { get: () => { try { return localStorage.getItem(KEY) ?? mem; } catch { return mem; } }, set: v => { mem = v; try { localStorage.setItem(KEY, v); } catch { /* จำไว้แค่ในหน้านี้ */ } } };
    this.book = new Book(io, ALL, () => (hunt.sync(), hunt.s.own), Date.now() % 2147483646);
    $('b2-no').onclick = () => { this.book.skipped(); hunt.gate(); }; $('b2-yes').onclick = () => this.place(); $('g-bet').onclick = () => this.ask();
    $('b2-pick').onchange = e => { this.pick = e.target.value; $('b2-yes').disabled = false; $('b2-yes').textContent = `วาง${nm(this.pick)}`; };
    $('f-back').onclick = () => this.back(); $('h-bet').onclick = e => { if (e.target.closest('button')) { const { live, dare } = this.book.pull(); dare ? this.t.chase.resume() : live ? this.resume() : this.back(); } };
  }
  get gone() { this.book.pull(); return this.book.gone; }
  get eye() { this.book.pull(); return this.book.eye; }
  // วางได้เฉพาะก่อนดวลครั้งแรกของรอบ และต้องมีเป้าใหม่ให้เปิดดู
  may(r) { return !!r && r.rooms[r.at].boss && !r.grudge && !r.bet && !r.tried && this.book.free && pair(this.t.s.own, ALL, r.offer).length > 0; }
  // เจอหน้าดวลครั้งแรกของรอบ ถามเลยถ้ายังไม่ได้ข้ามติดกันหลายครั้ง
  first(r) { if (r.asked || !this.may(r)) return false; r.asked = 1; if (this.book.s.skip >= QUIET) return false; this.ask(); return true; }
  ask() {
    const r = this.t.run; if (!this.may(r)) return this.t.gate(); const two = pair(this.t.s.own, ALL, r.offer); this.book.asked(); this.pick = '';
    $('b2-foe').src = this.h.pic(r.offer.item, THIEF, this.t.hid(r.offer.item) ? INK : ''); $('b2-prize').innerHTML = two.map(k => `<img alt="" src="${this.h.pic(k, THIEF, INK)}">`).join('');
    $('b2-win').textContent = two.length > 1 ? 'ได้เปิดสมุดโจร เห็นตัวเป้าต่อไปสองชิ้น เลือกเองได้' : 'ได้เปิดสมุดโจร เห็นตัวเป้าชิ้นสุดท้าย';
    $('b2-pick').innerHTML = this.t.s.own.map(k => this.t.card(k, 'b2-pick', false)).join(''); $('b2-yes').disabled = true; $('b2-yes').textContent = 'เลือกของที่จะวาง'; this.t.only('bet'); $('b2-no').focus({ preventScroll: true });
  }
  place() { const r = this.t.run, k = this.book.place(this.pick, r.offer, { ...r, level: r.rooms[r.at].level }); if (k) { r.bet = k; r.item = this.pick; this.h.snd('charged'); } this.t.gate(); }
  // ปุ่มกับข้อความบนหน้าเข้าห้อง
  dress(r) {
    $('g-bet').hidden = !this.may(r); $('g-home').textContent = r.bet ? 'พักไว้ก่อน' : r.grudge ? 'ไว้ทีหลัง' : 'เลิกล่ารอบนี้';
    if (r.bet) $('g-ask').innerHTML = `เลือกของไปสู้ <b>${nm(r.item)}วางอยู่บนโต๊ะ</b>`;
    if (r.grudge) { const q = r.rooms[0], s = slotName(q.slot); $('g-road').innerHTML = '<li aria-current="step">ชิงของคืน</li>'; $('g-title').textContent = `ชิง${nm(q.foe)}คืน`; $('g-ask').innerHTML = s ? `คราวก่อนคุณ<b>${s}</b>บ่อย เขารอสวนอยู่ ลองเปลี่ยนท่า` : 'เลือกของไปสู้'; }
  }

  /* ---------- ในห้อง ---------- */
  enter(r, q, arm) {
    r.tried = q.boss; this.on = null; if (!r.bet && !r.grudge) return true; this.slots = r.bet ? { ...this.book.pull().live?.use } : r.use ||= {}; this.on = r; this.set = false; this.hp = '';
    if (r.bet && !(r.bet = this.book.enter(r.bet, arm, r.snap || null))) { this.lostGrip(); return false; } return true;
  }
  tick(w, ev, brain) {
    const r = this.t.run; if (!r || r !== this.on) return; tapes(w, ev, this.slots);
    if (r.snap) { resume(w, r.snap); r.snap = null; }
    if (r.grudge && !this.set && w.phase === 'fight') { this.set = true; const q = r.rooms[0]; know(w, brain, q.slot); $('heckle-p').src = this.h.pic('hero', THIEF); $('heckle-t').textContent = TAUNT[q.slot] || TAUNT['']; $('heckle').hidden = false; this.till = w.time + 200; }
    if (r.grudge && (w.time > this.till || w.phase === 'over')) $('heckle').hidden = true;
    if (r.bet || r.dare) { const s = snapOf(w), k = s.hp.map(Math.ceil).join() + s.end; if (k !== this.hp || w.tick % 60 === 0) { this.hp = k; if (!this.book.keep(r.bet || r.dare, s, this.slots)) this.lostGrip(); } }
  }
  // เปิดดวลเดียวกันไว้อีกหน้าต่าง หน้าต่างนี้จึงหยุด
  lostGrip() { this.on = null; this.t.run = null; this.h.rest(); this.t.show(); $('h-say').textContent = 'ดวลนี้ย้ายไปอีกหน้าต่างแล้ว หน้านี้จึงหยุดไว้'; }
  // จบห้องที่มีเดิมพัน   คืน false ถ้าหน้าต่างนี้หมดสิทธิ์
  round(winner) { const r = this.t.run, o = this.book.round(r.bet, winner, today()); if (!o) { this.lostGrip(); return false; } r.bet = o.key; this.end = o.won ? 'won' : o.lost ? 'lost' : ''; this.item = o.live.item; return true; }
  // กลับมาดวลต่อจากพลังเท่าเดิม   ปิดหน้าตอนรู้ผลแล้ว ผลเดิมยังอยู่
  resume() {
    const l = this.book.pull().live; if (!l) return this.t.show(); const t = this.t, r = route(t.s, l.offer, ALL); this.t.chase.drop(); Object.assign(r, { at: 2, hearts: l.hearts, last: l.last, bet: this.book.key, item: l.item, asked: 1, tried: 1 }); r.rooms[2].level = l.level; t.run = r; t.arm = l.arm; const p = l.snap; if (!p) return t.gate();
    if (p.end !== null) return t.done(p.end); r.snap = p; r.rooms[2] = { ...r.rooms[2], foe: p.items[1] }; t.arm = p.items[0]; t.enter(); r.rooms[2].foe = l.offer.item; r.last = l.arm;
  }

  /* ---------- ชิงคืน ---------- */
  back() { const h = this.book.chase(today()); if (!h) return this.t.show(); this.t.chase.started(0); this.t.run = duel(h, this.t.s.wins); this.t.arm = ''; this.t.gate(TAUNT[h.slot]); }
  done(winner) {
    const t = this.t, r = t.run, q = r.rooms[0]; if (winner < 0) return t.gate('ตกพร้อมกัน เอาใหม่ ไม่เสียหัวใจ'); if (winner === 1) {
      const all = weak(q.foe, KITS), had = t.s.clues[q.foe] || 0; if (had < all.length) { clue(t.s, q.foe, all.length); t.save(); } if (--r.hearts > 0) return t.gate(had < all.length ? 'ได้จุดอ่อนใหม่!' : `แพ้ห้องนี้ เหลือหัวใจ ${r.hearts} ดวง`);
      this.book.learn(r.grudge, favourite(this.slots)); return this.page('still', q.foe, 'วันนี้เขายังไม่คืน', `${nm(q.foe)}ยังอยู่ดีที่บ้านโจร ใช้สู้กับเพื่อนกับบอตได้ตามเดิม`); }
    this.book.regain(r.grudge); t.s.runs++; this.page('got', q.foe, `ได้${nm(q.foe)}คืนแล้ว!`, spec(q.foe, KITS).back || 'จอมโจรถอดคืนให้ดีๆ แล้วบ่นว่ากำลังเริ่มติดใจ');
  }
  // หน้าผลใช้หน้าเดิมร่วมกับการล่า
  page(how, item, title, text) {
    const t = this.t, got = how === 'got', o = t.deal(); t.save(); t.run = null; t.chase.plainFound(false); t.got = item; $('f-title').textContent = title; $('f-text').textContent = text; $('f-pic').src = this.h.pic(item, got ? this.h.look() : THIEF); $('found').dataset.win = got ? 1 : 0; $('f-try').hidden = true; $('f-again').className = got ? 'main' : 'plain';
    $('f-count').textContent = ''; if (got) { $('f-shades').innerHTML = o.slice(0, 2).map((q, i) => t.offer(q, i)).join(''); $('f-shades').hidden = false; $('found').dataset.after = how; $('f-again').className = 'plain'; $('f-again').textContent = 'เบาะแสทั้งหมด'; }
    this.button(!got); this.tally(); t.only('found'); this.h.found(null, got); $(got ? 'f-again' : 'f-back').focus({ preventScroll: true });
  }
  button(on) { $('f-back').hidden = !on; delete $('found').dataset.bow; $('f-bow').hidden = true; }
  // ต่อท้ายหน้าผลของการล่าปกติ
  after(win) {
    const how = this.end, k = this.item; this.end = ''; this.button(how === 'lost');
    if (how === 'won') { const e = this.eye; $('f-count').textContent = e.length > 1 ? `ชนะเดิมพัน! ในสมุดโจรคือ${nm(e[0])}กับ${nm(e[1])}` : e.length ? `ชนะเดิมพัน! ในสมุดโจรเหลือ${nm(e[0])}` : ''; }
    if (how === 'lost') this.bow(k);
    this.tally(win);
  }
  // โจรใส่ของเดินลับไป: ใช้ทั้งแพ้เดิมพันและแพ้ตอนปลุกพลัง
  bow(k) { $('f-title').textContent = `เขาใส่${nm(k)}กลับบ้านไปแล้ว`; $('f-text').textContent = '"' + BOW[this.book.s.n % BOW.length].replaceAll('{}', nm(k)) + '"'; $('f-count').textContent = `${nm(k)}ยังใช้สู้กับเพื่อนกับบอตได้ ขาดแค่ตอนล่า จนกว่าจะชิงคืน`; $('f-pic').src = this.h.pic(k, THIEF); $('f-bow').src = this.h.pic(k, THIEF, '', 'bow'); $('f-bow').hidden = false; $('found').dataset.bow = 1; $('f-again').className = 'plain'; $('f-back').focus({ preventScroll: true }); }
  // นับไว้ดูเองในเครื่อง ไม่ส่งไปไหน   เกณฑ์ผ่าน: เสียของแล้วไปชิงคืนเองในคืนนั้น
  tally(quiet) { const c = this.book.pull().tally; if (!quiet && c.asked) $('f-tally').textContent += `${$('f-tally').textContent ? ' · ' : 'นับในเครื่องนี้: '}เดิมพัน ถาม ${c.asked} วาง ${c.bet} ชนะ ${c.won} เสีย ${c.lost} · ไปชิงคืนเองคืนนั้น ${c.same} จาก ${c.lost} ได้คืน ${c.got}`; }
  banner() {
    const { held, live, dare } = this.book.pull(), b = $('h-bet'), k = (live || dare || held)?.item; b.hidden = !k; if (!k) return; const now = (live || dare)?.snap?.hp.map(Math.ceil), hp = now ? ` พลังคุณ ${now[0]} เขา ${now[1]}` : '';
    b.innerHTML = `<img alt="" src="${this.h.pic(live ? live.offer.item : k, THIEF, live && this.t.hid(live.offer.item) ? INK : '')}"><p>${live ? `ดวลค้างอยู่ ${nm(k)}วางอยู่บนโต๊ะ` + hp : dare ? `ปลุกพลัง${nm(k)}ค้างอยู่` + hp : `จอมโจรใส่${nm(k)}อยู่ เอาไปล่าไม่ได้จนกว่าจะชิงคืน`}</p><button class="main">${live || dare ? 'ดวลต่อ' : 'ไปชิงคืน'}</button>`;
  }
}
