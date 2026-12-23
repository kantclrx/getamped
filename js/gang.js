// ตะลุมบอนกับเพื่อน 3-8 คน: หน้าห้อง (ใครอยู่บ้าง เจ้าห้องกดเริ่ม) และตัวเชื่อม party.js กับเว็บ
// ฝั่งภาพ (main.js) ใช้เหมือน Online ทุกอย่าง: ตัวเราเป็นลำดับ 0 เสมอ
import { ITEMS, step } from './sim.js'; import { hashWorld, unpack } from './net.js'; import { Online, WHY, formsOf } from './online.js';
import { Party, open, seatsFrom, SEATS } from './party.js'; import { getRoom, inClaude, rulesWork, slowly } from './room.js'; import { newName } from './webroom.js'; import { phone } from './phone.js'; import { MAPS, HOME, suits, suited } from './maps.js'; import { WHO, chip } from './crew.js';
const $ = id => document.getElementById(id), PROTO = 4; // เปลี่ยนรูปแบบข้อความเมื่อไรให้บวกหนึ่ง เครื่องคนละรุ่นจะได้ไม่คุยกัน
const ROOM = /#g=([a-z2-9]{10})(?![a-z0-9])/, NAME = /^[a-z2-9]{10}$/, LAST = 'punch-gang', TRIED = 'punch-reload', TINT = ['แดง', 'เหลือง', 'ฟ้า', 'ขาว', 'เขียว', 'ม่วง', 'เทา', 'ชมพู'], fromLink = () => location.hash.match(/^#g=([a-z2-9]{10})$/)?.[1] || '';
const memo = v => { try { if (v) localStorage.setItem(LAST, v); return localStorage.getItem(LAST) || ''; } catch { return ''; } }, mark = name => { try { history.replaceState(null, '', location.pathname + location.search + (name ? '#g=' + name : '')); } catch { /* บางแอปไม่ให้แก้ */ } };
// ลายนิ้วมือ: กติกาสองคนจาก room.js + ลองเดินกติกาสี่คนกับแปดคนสั้นๆ + เลขรูปแบบข้อความ
function* many() {
  while (!rulesWork.bit()) yield; const K = Object.keys(ITEMS); let h = 7;
  for (let n = 0; n < K.length; n += 2) { const w = open({ n: 1, round: 1, items: [0, 1, 2, 3].map(j => K[(n + j) % K.length]), wins: [0, 0, 0, 0], ult: [100, 100, 100, 100], dealt: [0, 0, 0, 0] }); let r = 9 + n; const u = [0, 0, 0, 0]; for (let t = 0; t < 500; t++) { r = Math.imul(r, 1103515245) + 12345 >>> 0; if (t % 3 === 0) u[t / 3 % 4] = r >>> 8 & 0x1ffff; step(w, u.map(unpack)); if (t % 50 === 49) yield; } h = Math.imul(h ^ hashWorld(w), 16777619) >>> 0; }
  { const l = [0, 1, 2, 3, 4, 5, 6, 7], z = l.map(() => 0), w = open({ n: 1, round: 1, map: HOME, salt: 1, items: l.map(j => K[j % K.length]), wins: z, ult: l.map(() => 100), dealt: z }), u = [...z]; let r = 77; for (let t = 0; t < 420; t++) { r = Math.imul(r, 1103515245) + 12345 >>> 0; if (t % 2 === 0) u[t / 2 % 8] = r >>> 8 & 0x1ffff; step(w, u.map(unpack)); if (t % 25 === 24) yield; } h = Math.imul(h ^ hashWorld(w), 16777619) >>> 0; }
  return `g${PROTO}-${rulesWork.done}-${h.toString(36)}`;
}
export const manyWork = slowly(many), manyset = manyWork.all;
// คิดไม่เกินครั้งละ 40 ms แล้วเว้นให้หน้าเว็บได้วาด (หน้าห้องเป็นภาพนิ่ง กระตุกเท่านี้ไม่เห็น แต่สั้นกว่านี้เครื่องช้าจะรอนาน)
export const between = (work, on = () => true) => new Promise(ok => { const go = () => { if (!on()) return ok(''); const t = performance.now(); do if (work.bit()) return ok(work.done); while (performance.now() - t < 40); setTimeout(go, 0); }; setTimeout(go, 0); });

export class Gang {
  // hooks: item() look() form() full() home() use() start(โลก) resume() end() wait(เราพร้อม คนพร้อม คนทั้งหมด วินาทีที่เหลือ)
  constructor(hooks) {
    Object.assign(this, { hooks, api: undefined, c: null, party: null, room: '', open: false, moved: false, ended: false, sentAt: 0, put: {}, last: WHO.map(() => ({})), live: false, said: '', bad: '', old: 0, off: 0, tapped: false, runs: 0 });
    $('p-back').onclick = () => hooks.home(); $('p-duo').onclick = () => hooks.duo(); $('p-share').onclick = () => this.share(); $('p-copy').onclick = () => this.copy(); $('p-new').onclick = () => { this.tapped = true; this.enter(newName()); }; $('p-paste').onclick = () => this.paste(); $('p-paste').hidden = !phone().home;
    $('p-go').onclick = () => { this.tapped = true; if (this.old === 1) return location.reload(); if (this.bad) this.enter(this.room); else if (this.party?.host && this.people().length > 1) { this.party.pick(hooks.item()); this.party.start(); } this.send(); this.paint(); };
    $('p-size').onchange = e => { this.party?.resize(+e.target.value); this.send(); this.paint(); }; $('p-maps').onchange = e => { this.party?.place(e.target.value); this.send(); this.paint(); };
    addEventListener('hashchange', () => { const n = fromLink(); if (n && n !== this.room) this.boot(); }); document.addEventListener('visibilitychange', () => { if (!this.party) return; this.party.hide(document.hidden); this.send(); });
  }
  get on() { return this.live && !!this.party?.book; }
  get seat() { return this.party?.seat ?? -1; }
  get pace() { return this.party.pace; }
  get link() { return location.origin + location.pathname + '?openExternalBrowser=1#g=' + this.room; }
  // ลำดับบนจอ -> คนในห้อง ('' = บอต)
  who(i) { const c = this.party.card; return c.seats[seatsFrom(c.items.length, this.seat)[i]]; }
  people() { return this.party ? this.party.people() : []; }
  seen(id) { return this.c?.peers().find(p => p.peer === id)?.presence; }
  // มีตัวละครสี่ตัว ใครซ้ำให้เลื่อนไปตัวที่ว่าง   คนจริงเกินสี่คนใช้หน้าตาซ้ำกันได้ ดูสีกับรูปทรงประจำตัวแทน
  look(n, mine, i) { const used = [this.seat < 0 ? -1 : mine]; let out = -i; for (let j = this.seat < 0 ? 0 : 1; j <= i; j++) { const id = this.who(j); if (!id) { out = -j; continue; } const v = this.seen(id)?.lk; let k = Number.isInteger(v) && v >= 0 && v < n ? v : 0; while (used.includes(k) && used.length < n) k = (k + 1) % n; used.push(k); out = k; } return out; }
  forms(i) { const id = this.who(i); return id ? formsOf(this.seen(id)?.fm) : {}; }
  name(i) { return !i && this.seat >= 0 ? 'คุณ' : (this.who(i) ? 'เพื่อน' : 'บอต') + TINT[i]; }

  /* ---------- เข้าออกห้อง ---------- */
  boot() { const n = fromLink(); if (!n || inClaude()) return false; $('intro').hidden = true; this.show(false, n); return true; }
  async show(tapped = true, name = '') {
    this.hooks.use(); this.tapped = tapped; this.open = true; this.said = this.bad = ''; this.old = 0; $('gang').hidden = false; this.timer ||= setInterval(() => this.beat(), 100); this.ripen(); this.paint();
    if (!this.api) this.api = await (this.asking ||= getRoom()); this.asking = null; if (!this.open) return; if (!this.api?.links) { this.bad = 'none'; return this.paint(); }
    const last = memo(); this.enter(name || fromLink() || (NAME.test(last) ? last : newName()));
  }
  // คิดเลขรุ่นทีละนิดระหว่างภาพ หน้าห้องจึงไม่ค้าง   ยังไม่เสร็จ = ยังไม่จับกลุ่มกับใคร และคนอื่นยังไม่นับเรา
  ripen() { if (manyWork.done || this.ripe) return; this.ripe = true; between(manyWork, () => this.open).then(v => { this.ripe = false; if (v) { this.guard(() => this.look_()); this.send(); this.paint(); } }); }
  async enter(name) {
    this.drop(); this.bad = this.said = ''; this.old = 0; this.room = name; memo(name); mark(name); const run = ++this.runs; if (this.tapped) this.hooks.full(); this.paint(); let c; const fail = e => { if (run !== this.runs) return; this.bad = e?.code || 'down'; this.paint(); };
    try { c = await this.api.join(name); } catch (e) { return fail(e); } if (run !== this.runs || !this.open) return c.leave();
    this.c = c; const p = this.party = new Party({ me: c.peers().find(x => x.sameTab).peer }); p.hide(document.hidden); p.drops = !!this.hooks.drops?.(); p.onstart = () => { this.fresh = true; };
    c.onPeers(() => this.guard(() => this.look_()), fail); c.onConnection(on => { this.off = on ? 0 : this.off || performance.now(); this.guard(() => this.look_()); }, fail); this.send(); this.paint();
  }
  drop() { this.runs++; this.c?.leave(); this.c = this.party = null; this.ended = this.fresh = this.live = false; this.off = this.idle = 0; $('lost').hidden = $('ping').hidden = true; }
  close() { if (!this.open) return; this.drop(); this.open = false; this.room = ''; clearInterval(this.timer); this.timer = 0; $('gang').hidden = true; mark(''); }
  look_() {
    if (!this.party || !this.c || !manyWork.done) return; const all = this.c.peers().filter(p => !p.sameTab && p.presence.v), good = all.filter(p => p.presence.v === manyset()); this.party.look(good.map(p => ({ peer: p.peer, m: p.presence.m })), this.c.connected());
    // คนที่เพิ่งเข้ามายังคิดเลขรุ่นไม่เสร็จจะยังไม่มี v: รอก่อน ไม่นับว่าคนละรุ่น
    // เกมคนละรุ่น: โหลดหน้าใหม่ให้เองหนึ่งครั้ง ถ้ายังไม่ตรงแปลว่าอีกฝั่งเก่ากว่า ให้บอกตรงๆ
    const alien = all.length > good.length && !this.party.book; if (!alien) this.old = this.alienAt = 0; else if (performance.now() - (this.alienAt ||= performance.now()) > 1500 && !this.old) { this.old = good.length ? 2 : 1; const mine = manyset(); let was = mine; try { was = sessionStorage.getItem(TRIED); sessionStorage.setItem(TRIED, mine); } catch { /* จำไม่ได้ก็ไม่โหลดเอง */ } if (was !== mine) location.reload(); }
  }
  async paste() { let t = ''; try { t = await navigator.clipboard.readText(); } catch { /* ไม่ให้อ่าน */ } const n = t.match(ROOM)?.[1] || (prompt('วางลิงก์ที่เพื่อนส่งมา') || '').match(ROOM)?.[1]; if (n) { this.tapped = true; this.enter(n); } else { this.said = 'ยังไม่เจอลิงก์ห้อง คัดลอกลิงก์จากแชตแล้วลองใหม่'; this.paint(); } }
  async copy() { try { await navigator.clipboard.writeText(this.link); this.said = 'คัดลอกลิงก์แล้ว ส่งให้เพื่อนได้เลย'; } catch { $('p-url').focus(); $('p-url').select(); this.said = 'แตะค้างที่ลิงก์แล้วเลือกคัดลอก'; } this.paint(); }
  ready(item) { this.party.ready(item); this.send(); }
  send() { if (!this.party || !this.c) return; this.sentAt = performance.now(); Promise.resolve(this.c.presence({ ...manyWork.done && { v: manyWork.done }, t: this.tapped ? 1 : 0, lk: this.hooks.look(), fm: this.hooks.form(), m: this.party.message() })).catch(() => {}); }

  /* ---------- เรียกจากลูปเกม ---------- */
  tick(read) { this.moved = false; if (this.fresh) { this.begin(); return []; } return this.guard(() => { this.moved = this.party.tick(read); if (performance.now() - this.sentAt >= this.party.gap - 4) this.send(); return this.party.events(); }) || []; }
  // ยกใหม่มาถึง: เริ่มภาพจากลูปเกมหรือตัวจับเวลา ไม่ใช่กลางการรับข้อความ
  begin() { this.fresh = this.ended = false; this.live = true; this.said = ''; this.last = WHO.map(() => ({})); this.put = {}; $('gang').hidden = $('lost').hidden = true; $('ping').hidden = false; WHO.forEach((w, i) => { if (i < this.party.card.items.length) w.name = this.name(i); }); this.hooks.start(this.party.view()); }
  view() { return this.party.view(); }
  settle() { if (this.party.done && !this.ended && !this.fresh) { this.ended = true; this.hooks.end(); } }
  beat() {
    const p = this.party; if (p) this.guard(() => { p.pick(this.hooks.item()); this.look_(); if (performance.now() - this.sentAt > (p.playing ? Math.max(90, p.gap) : 300)) this.send(); }); if (!this.party) return this.paint();
    if (this.fresh && p.book) this.guard(() => this.begin()); if (this.ended && !p.done) { this.ended = false; this.hooks.resume(); }
    if (p.playing || this.bad) this.idle = 0; else if (performance.now() - (this.idle ||= performance.now()) > 6e5) return this.hooks.home(); // ลืมเปิดทิ้งไว้ ไม่ให้กินโควตา
    this.paint();
  }
  paint() {
    const p = this.party; if (!this.open) return; if (this.on || this.ended) return this.play(); const all = this.people(), me = p?.me, line = !p ? [] : Math.max(p.size, all.length) > 4 && all.includes(me) ? seatsFrom(Math.max(5, all.length), all.indexOf(me)).map(i => all[i]).filter(Boolean) : [me, ...all.filter(id => id !== me)], over = line.length > SEATS, host = !!p?.host, bad = !!this.bad, url = this.room ? this.link : '';
    $('p-link').hidden = !this.room || (bad && this.bad !== 'crowd'); if (this.put.url !== url) { this.put.url = url; $('p-url').value = url; } const n = Math.min(SEATS, Math.max(p?.size || 3, line.length)); const S = $('p-size'); S.hidden = !p || bad || line.length >= SEATS; S.disabled = !host; for (const o of S.options) o.disabled = +o.value < line.length; if (S.value !== String(n)) S.value = n; this.maps(n, host, bad);
    const list = line.slice(0, SEATS).map((id, i) => chip(i, (i ? 'เพื่อน' + TINT[i] : 'คุณ') + (id === p.lead ? ' (เจ้าห้อง)' : '') + (i && !p.alive(id) ? ' หลุดอยู่' : i && this.seen(id)?.t === 0 ? ' ยังไม่กดพร้อม' : ''))).join('') + (over ? `<span class="who">นั่งดู ${line.length - SEATS} คน</span>` : ''); if (this.put.list !== list) { this.put.list = list; $('p-list').innerHTML = list; }
    const start = host && line.length > 1 && !bad && this.old !== 1; $('p-go').hidden = !start && !bad && this.old !== 1 && this.tapped; this.text('p-go', this.old === 1 ? 'โหลดหน้าใหม่' : bad ? 'ลองใหม่' : start ? 'เริ่มเลย' : 'พร้อมสู้'); const bots = p ? Math.max(0, p.size - line.length) : 0;
    this.text('p-say', this.bad === 'none' ? 'เว็บที่เปิดอยู่นี้ไม่มีตัวกลางสำหรับเล่นกับเพื่อน' : bad ? WHY[this.bad] || WHY.down : !p || !manyWork.done ? 'กำลังเข้าห้อง...' : this.off && performance.now() - this.off > 2000 ? 'เน็ตของคุณหลุด กำลังต่อใหม่ให้' : this.old ? 'เกมคนละรุ่นกับเพื่อน ให้ทุกคนโหลดหน้าใหม่' : this.said || (this.c?.peers().some(x => !x.sameTab && !x.presence.v) ? 'เพื่อนกำลังเข้ามา รอแป๊บเดียว' : line.length < 2 ? 'ส่งลิงก์นี้ให้เพื่อน 1 ถึง 7 คน เพื่อนกดแล้วเจอกันในห้องนี้' : start ? bots ? `ครบแล้วกดเริ่มได้เลย ที่ว่าง ${bots} ที่บอตเล่นแทน` : 'ครบแล้วกดเริ่มได้เลย' : this.tapped ? 'รอเจ้าห้องกดเริ่ม' : 'เจอเพื่อนแล้ว กดพร้อมสู้ได้เลย'));
  }
  // ฉากที่เปิดให้เลือกและเหมาะกับจำนวนคน   มีฉากเดียวไม่ต้องถาม
  maps(n, host, bad) {
    const l = suited(n), box = $('p-maps'), on = this.party && suits(this.party.map, n), key = l + '|' + on + host; box.hidden = !this.party || bad || l.length < 2; if (this.put.maps === key) return; this.put.maps = key;
    box.innerHTML = l.map(k => `<label><input type="radio" name="pmap" value="${k}"${k === on ? ' checked' : ''}${host ? '' : ' disabled'}><span>${MAPS[k].name}</span></label>`).join('');
  }
  // ป้ายระหว่างสู้
  play() {
    const p = this.party, cut = this.off > 0 && performance.now() - this.off > 2000, why = this.broken ? ['ต่อกันไม่ติด', 'ข้อมูลจากอีกเครื่องผิดปกติ ลองเข้าห้องใหม่'] : this.bad ? ['หลุดจากห้อง', WHY[this.bad] || 'ลองเข้าใหม่อีกครั้ง'] : cut ? ['เน็ตของคุณหลุด', 'กำลังต่อใหม่ให้ ระหว่างนี้บอตเล่นแทน'] : null;
    $('lost').hidden = !why; if (why) { this.text('l-title', why[0]); this.text('l-text', why[1]); $('l-again').hidden = cut && !this.bad && !this.broken; this.text('l-again', 'เข้าใหม่'); }
    const ms = Math.round(p.rtt / 5) * 5, seats = seatsFrom(p.card.items.length, p.seat), gone = p.away.map(s => WHO[seats.indexOf(s)]?.name).filter(Boolean); this.text('ping', p.seat < 0 ? 'กำลังดูอยู่ ตาหน้าได้เล่น' : gone.length ? `${gone.join(' ')} หลุด บอตเล่นแทน` : p.seat > 0 && seats.length > 4 && p.book.w.phase === 'ready' ? `เพื่อนเห็นคุณเป็นสี${TINT[p.seat]}` : p.host ? 'คุณเป็นเจ้าห้อง' : ms ? `เน็ตไปกลับ ${ms} ms` : 'กำลังวัดเน็ต'); $('ping').dataset.q = p.host || ms <= 160 ? 0 : ms > 260 ? 2 : 1;
    $('ping').hidden = this.ended; if (this.ended) { const line = this.people().filter(id => p.alive(id)); this.hooks.wait(p.waiting, line.filter(id => p.isReady(id)).length, line.length, p.endAt ? Math.max(0, Math.ceil((p.endAt - p.now()) / 1000)) : 0); }
  }
  again() { const n = this.room; this.drop(); this.broken = false; this.tapped = true; this.hooks.home(); this.show(true, n); }
}
for (const k of ['steps', 'share', 'text', 'guard']) Gang.prototype[k] = Online.prototype[k];
