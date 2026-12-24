// หน้าจอล่าของ: เลือกเบาะแส -> ห้อง -> ห้อง -> จอมโจร -> ผล   การต่อสู้จริงอยู่ใน main.js
import { LAWS, HEARTS, load, offers, tough, route, won, lost, clue, weak, weekOf } from './loot.js';
import { ITEMS } from './sim.js'; import { KITS } from './kits/index.js'; import { THIEF, AIDE } from './rig.js'; import { Chase } from './chase.view.js'; import { Bet } from './bet.view.js'; import { steer } from './bet.js';
import { wakeOf } from './kits/forms.js';
const $ = id => document.getElementById(id), KEY = 'punch-hunt', WAKE = 'punch-wake', ALL = Object.keys(ITEMS), INK = '#1d1226';
const chip = l => `<i class="law" style="--l:${LAWS[l].color}">${LAWS[l].name}</i>`;

export class Hunt {
  constructor(h) { // h: { item, pick(k), look, pic(item, look, dark), start(room), home, tryout, found(item) }
    this.h = h; let raw = null; try { raw = localStorage.getItem(KEY); this.keeps = true; localStorage.setItem(KEY + '-t', '1'); localStorage.removeItem(KEY + '-t'); } catch { this.keeps = false; }
    const now = new Date(); this.s = load(raw, ALL, weekOf(now.getTime(), now.getTimezoneOffset()), now.getTime() % 2147483646); this.run = null; this.up = []; this.bet = new Bet(this); this.deal(); this.save(); this.chase = new Chase(this);
    $('h-list').onclick = e => { const b = e.target.closest('button'); if (b) this.begin(this.s.offers[+b.dataset.i]); };
    $('h-wake').onclick = e => { const b = e.target.closest('button'); if (b) { const o = tough(this.s, b.dataset.k); this.save(); this.begin(o); } };
    $('h-back').onclick = $('g-home').onclick = $('f-home').onclick = () => { this.run = null; this.hide(); h.home(); };
    $('g-go').onclick = () => this.enter(); $('f-again').onclick = () => this.show(); $('f-try').onclick = () => { this.hide(); h.pick(this.got); h.tryout(); };
    $('g-pick').onchange = e => { this.arm = e.target.value; this.note(); };
  }
  // อีกแท็บอาจเพิ่งได้ของใหม่ รวมก่อนเขียนทับ ของจะได้ไม่หาย
  sync() { try { const o = JSON.parse(localStorage.getItem(KEY)); if (o?.v === 1 && Array.isArray(o.own)) for (const k of o.own) if (ALL.includes(k) && !this.owns(k)) this.s.own.push(k); } catch { /* ของเดิมอ่านไม่ออก */ } }
  save() { this.sync(); try { localStorage.setItem(KEY, JSON.stringify(this.s)); } catch { this.keeps = false; } }
  // ของที่ตื่นแล้ว: มีแต่เพิ่ม ไม่มีลด อ่านจากเครื่องทุกครั้ง หลายหน้าต่างจึงไม่ทับกัน
  get woke() { try { const o = JSON.parse(localStorage.getItem(WAKE)); if (o?.v === 1 && Array.isArray(o.woke)) this.up = [...new Set([...this.up, ...o.woke.filter(k => ALL.includes(k))])]; } catch { /* ของเดิมอ่านไม่ออก */ } return this.up; }
  wakes(...list) { this.up = [...new Set([...this.woke, ...list.filter(k => ALL.includes(k))])]; try { localStorage.setItem(WAKE, JSON.stringify({ v: 1, woke: this.up })); } catch { /* จำไว้แค่ในหน้านี้ */ } }
  // ปลุกได้ไหม: ต้องมีของ มีร่างตื่น และยังไม่ตื่น
  sleeps(k) { return this.owns(k) && !!wakeOf(k) && !this.woke.includes(k); }
  // ตอนนี้เสี่ยงไม่ได้เพราะอะไร   ว่าง = เสี่ยงได้
  bar() { const { held, live, dare } = this.bet.book.pull(), k = held || live || dare; return !k ? '' : held ? `${ITEMS[k.item].name}ยังอยู่กับโจร ชิงคืนก่อน ถึงจะเสี่ยงปลุกพลังได้` : `ยังดวลค้างอยู่ จบก่อน ถึงจะเสี่ยงปลุกพลังได้`; }
  owns(k) { return this.s.own.includes(k); }
  hid(k) { return !this.owns(k) && !this.bet.eye.includes(k); } // ยังเห็นแค่เงา
  // เบาะแสสามใบ จัดตามเดิมพัน
  deal() { offers(this.s, ALL); return this.s.offers = steer(this.s.offers, this.bet.eye, this.bet.gone, this.s.own); }
  hide() { this.chase.hide(); for (const k of ['hunt', 'gate', 'found', 'claim', 'bet', 'dare']) $(k).hidden = true; }
  only(id) { this.hide(); $(id).hidden = false; $(id).scrollTop = 0; }

  /* ---------- เลือกเบาะแส ---------- */
  show() {
    const s = this.s, o = this.deal(), left = ALL.filter(k => !this.owns(k)).length; this.save(); this.run = null;
    $('h-say').textContent = o.some(q => q.fresh) ? 'จอมโจรถือของที่คุณยังไม่มี ล้มเขาได้ ของเป็นของคุณแน่นอน' : left ? 'เบาะแสหมดแล้ว ได้เพิ่ม 2 ใบทุกวันจันทร์ ระหว่างนี้ลองมือกับโจรร่างโหดได้' : 'คุณมีครบทุกชิ้นแล้ว ลองมือกับโจรร่างโหดได้';
    $('h-n').textContent = `เบาะแสเหลือ ${s.tick} ใบ เสียใบก็ต่อเมื่อล่าสำเร็จ` + (this.keeps ? '' : ' (เครื่องนี้ไม่ให้เกมจำข้อมูล ปิดหน้าแล้วของจะหาย)');
    $('h-list').innerHTML = o.map((q, i) => this.offer(q, i)).join('');
    const away = this.bet.book.pull().held?.item; $('h-own').innerHTML = ALL.map(k => `<li${this.owns(k) && k !== away ? '' : ' class="no"'}><img alt="" src="${this.h.pic(k, this.owns(k) && k !== away ? this.h.look() : THIEF, this.owns(k) ? '' : '#6b5a7d')}"><span>${k === away ? 'อยู่กับโจร' : this.owns(k) ? ITEMS[k].name : 'ยังไม่เจอ'}</span></li>`).join(''); $('h-count').textContent = `คลังของคุณ ${s.own.length} จาก ${ALL.length} ชิ้น` + (this.h.risky ? ' (iPhone อาจลบของถ้าไม่ได้เข้าเกมเกิน 7 วัน วิธีกันหายอยู่ท้ายหน้า ตั้งค่า)' : '');
    this.chase.banner(); this.bet.banner(); this.beds(); this.only('hunt'); $('h-list').querySelector('button').focus({ preventScroll: true });
  }
  offer(q, i) { const seen = q.fresh && !this.hid(q.item); return `<button class="offer" data-i="${i}" style="--l:${LAWS[q.laws[0]].color};--m:${LAWS[q.laws[1]].color}"><img alt="" src="${this.h.pic(q.item, THIEF, q.fresh && !seen ? INK : '')}"><span><b>${seen ? ITEMS[q.item].name : q.fresh ? 'ของที่ยังไม่มี' : 'โจรร่างโหด'}</b>${q.laws.map(chip).join('')}<small>${q.fresh ? this.known(q.item) : this.sleeps(q.item) ? 'ชนะแล้วเลือกเสี่ยงปลุกพลังได้' : 'ไม่มีของใหม่ แต่เก่งกว่าเดิม'}</small></span></button>`; }
  // แถวของที่ยังไม่ตื่น: ทางกลับมาเสี่ยงของทุกชิ้นที่มีอยู่ รวมของสี่ชิ้นแรก
  beds() { const L = ALL.filter(k => this.sleeps(k)), no = this.bar(), b = $('h-wake'); b.hidden = !L.length; if (L.length) b.innerHTML = `<p><b>ปลุกพลังของที่มี</b> ${no || 'ล้มโจรร่างโหดก่อนหนึ่งรอบ แล้วค่อยเลือกว่าจะเสี่ยงไหม'}</p>` + (no ? '' : `<div class="cards kit">${L.map(k => `<button class="card" data-k="${k}"><span><img alt="" src="${this.h.wakePic(k)}"><b>${ITEMS[k].name}</b></span></button>`).join('')}</div>`); }
  known(item) { const n = Math.min(this.s.clues[item] || 0, weak(item, KITS).length); return n ? `รู้จุดอ่อนแล้ว ${n} จาก 3` : 'ยังไม่รู้จุดอ่อน'; }
  begin(o, shade = 0) { this.chase.started(shade); this.run = route(this.s, o, ALL.filter(k => !this.bet.gone.includes(k))); this.arm = ''; this.gate(); }

  /* ---------- ก่อนเข้าห้อง ---------- */
  gate(note = '') {
    const r = this.run, q = r.rooms[r.at], own = q.boss; if (this.bet.first(r)) return; const gone = this.bet.gone, list = own ? [...new Set([...this.s.own, r.last].filter(k => k && ITEMS[k] && !gone.includes(k)))] : q.lend; if (!list.includes(this.arm)) this.arm = own && list.includes(this.h.item()) ? this.h.item() : list[0];
    $('g-road').innerHTML = ['ห้อง 1', 'ห้อง 2', 'จอมโจร'].map((t, i) => `<li${i === r.at ? ' aria-current="step"' : i < r.at ? ' class="done"' : ''}>${t}</li>`).join(''); $('g-hearts').innerHTML = '<u></u>'.repeat(r.hearts) + '<u class="off"></u>'.repeat(HEARTS - r.hearts); $('g-hearts').setAttribute('aria-label', `เหลือหัวใจ ${r.hearts}`);
    $('g-title').textContent = q.boss ? 'ดวลจอมโจร' : LAWS[q.laws[0]].name;
    $('g-text').innerHTML = (note ? `<b>${note}</b> ` : '') + (q.boss ? 'ห้องนี้รวมกฎของทั้งสองห้อง ' + q.laws.map(chip).join('') + (r.grudge ? '' : ' ระวังมือไวของเขาตอนพลังเหลือครึ่ง') : LAWS[q.laws[0]].text);
    const w = weak(q.foe, KITS).slice(0, q.boss ? this.s.clues[q.foe] || 0 : 0); $('g-weak').hidden = !w.length; $('g-weak').innerHTML = w.map(x => `<li>${x.text}</li>`).join('');
    $('g-foe').src = this.h.pic(q.foe, q.boss ? THIEF : AIDE, q.boss && this.hid(q.foe) ? INK : ''); $('g-foe').style.setProperty('--l', LAWS[q.laws[0]].color); $('g-foe').style.setProperty('--m', LAWS[q.laws.at(-1)].color);
    $('g-ask').textContent = own ? 'เลือกของไปสู้' : 'ของที่จอมโจรทำหล่นไว้ หยิบไปใช้ได้หนึ่งชิ้น'; $('g-pick').innerHTML = list.map(k => this.card(k, 'g-pick', k === this.arm, this.owns(k) ? '' : 'ยืม')).join(''); $('g-go').textContent = q.boss ? 'เข้าดวล' : 'เข้าห้อง'; this.bet.dress(r); this.note(); this.only('gate'); const gp = $('g-pick'), pick = gp.querySelector('input:checked')?.parentElement; if (pick) gp.scrollLeft = pick.offsetLeft - (gp.clientWidth - pick.offsetWidth) / 2; $('g-go').focus({ preventScroll: true });
  }
  card(k, name, on, mark = '') { return `<label class="card" data-k="${k}"><input type="radio" name="${name}" value="${k}"${on ? ' checked' : ''}><span><img alt="" src="${this.h.pic(k, this.h.look())}"><b>${ITEMS[k].name}</b>${mark ? `<em>${mark}</em>` : ''}</span></label>`; }
  note() { $('g-info').textContent = ITEMS[this.arm].quirk; }
  enter() { const q = this.run.rooms[this.run.at]; this.hide(); this.run.last = this.arm; if (!this.bet.enter(this.run, q, this.arm)) return; this.h.start({ ...q, arm: this.arm, title: q.boss ? 'จอมโจร!' : LAWS[q.laws[0]].name }); }
  // จอมโจรง้างท่าที่เรารู้จุดอ่อนแล้ว
  cue(move) { const q = this.run?.rooms[this.run.at]; if (!q?.boss) return ''; for (const k of ALL) for (const x of weak(k, KITS).slice(0, this.s.clues[k] || 0)) if (x.on?.includes(move)) return x.cue; return ''; }

  tick(w, ev, brain) { this.bet.tick(w, ev, brain); return this.chase.tick(w, ev); }

  /* ---------- ผล ---------- */
  done(winner) {
    const r = this.run; if (!r) return; if (r.chase) return this.chase.done(winner); if (r.dare) return this.chase.settle(winner); if (r.grudge) return this.bet.done(winner); if (r.bet && !this.bet.round(winner)) return; const q = r.rooms[r.at];
    if (winner < 0) return this.gate('ตกพร้อมกัน เอาใหม่ ไม่เสียหัวใจ');
    if (winner === 1) {
      r.hearts--; let hint = ''; if (q.boss) { const all = weak(q.foe, KITS), had = this.s.clues[q.foe] || 0; if (had < all.length) { clue(this.s, q.foe, all.length); hint = all[had].text; } this.save(); }
      if (r.hearts > 0) return this.gate(hint ? 'ได้จุดอ่อนใหม่!' : `แพ้ห้องนี้ เหลือหัวใจ ${r.hearts} ดวง`); lost(this.s); this.deal(); this.save(); return this.result(null, q, hint);
    }
    if (++r.at < r.rooms.length) return this.gate();
    const got = won(this.s, r.offer); this.deal(); this.save(); this.result(r.offer, q, '', got);
  }
  result(o, q, hint, got) {
    this.run = null; this.chase.plainFound(!!o); this.got = got ? o.item : ''; $('f-title').textContent = got ? `ได้${ITEMS[o.item].name}แล้ว!` : o ? 'ล้มโจรร่างโหดได้!' : 'จอมโจรหนีไปได้';
    $('f-pic').src = this.h.pic(o ? o.item : q.foe, o ? this.h.look() : q.boss ? THIEF : AIDE, o || !q.boss || this.owns(q.foe) ? '' : INK); $('found').dataset.win = o ? 1 : 0;
    $('f-text').textContent = got ? ITEMS[o.item].quirk : o ? this.sleeps(o.item) ? this.bar() || 'เขายอมรับฝีมือคุณแล้ว' : this.woke.includes(o.item) ? 'ชิ้นนี้ตื่นแล้ว ไปปลุกชิ้นอื่นต่อได้' : 'ชิ้นนี้ยังไม่มีร่างตื่นให้ปลุก รอบนี้ได้ฝีมือล้วนๆ' : hint ? 'รู้จุดอ่อนเพิ่ม: ' + hint : 'เบาะแสยังอยู่ ลองเส้นทางอื่นได้';
    $('f-try').hidden = !got; $('f-again').className = got ? 'plain' : 'main'; $('f-count').textContent = `คลังของคุณ ${this.s.own.length} จาก ${ALL.length} ชิ้น`; this.bet.after(!!o); this.only('found'); this.h.found(got ? o.item : null, !!o); $(got ? 'f-try' : $('f-back').hidden ? 'f-again' : 'f-back').focus({ preventScroll: true }); if (got || o && this.sleeps(o.item) && !this.bar()) this.chase.claim(o.item, got); // ของใหม่ = ยกซ้อมก่อน   ของที่มีอยู่แล้ว = ไปหน้าเลือกเลย
  }
}
