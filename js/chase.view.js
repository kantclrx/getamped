// หน้าจอหลังได้ของ: จอฉลองแตก ลูกน้องมายกซ้อม แล้วเลือก เก็บของ หรือเสี่ยงปลุกพลังกับจอมโจร   กติกาอยู่ใน chase.js
import { KITS } from './kits/index.js'; import { ITEMS } from './sim.js'; import { THIEF } from './rig.js';
import { load, plan, room, heckler, close, tried, arena, pact, CLAIM, patience, FLEE } from './chase.js'; import { evening } from './bet.js'; import { wakeOf } from './kits/forms.js';
const $ = id => document.getElementById(id), KEY = 'punch-chase', ALL = Object.keys(ITEMS), R = (a, b) => a + Math.random() * (b - a);
const KNOCK = [850, 1200], BREAK = 1550, FUSE = 2800; // ms: เคาะกระจกสองที / แตก / ปุ่มนับเองแล้วเริ่ม

/* ---------- กระจกแตก ---------- */
class Glass {
  constructor(c) { this.c = c; this.g = c.getContext('2d'); this.bits = null; }
  // ใยแมงมุมรอบจุดกระแทก เส้นร้าวกับเศษใช้จุดชุดเดียวกัน
  aim(x, y) {
    const c = this.c, k = Math.min(1.5, devicePixelRatio || 1); c.hidden = false; this.w = c.clientWidth; this.h = c.clientHeight; c.width = this.w * k; c.height = this.h * k; this.g.setTransform(k, 0, 0, k, 0, 0); this.k = k; this.x = x; this.y = y;
    const far = Math.hypot(Math.max(x, this.w - x), Math.max(y, this.h - y)) * 1.15, n = 13, ring = [0, .10, .24, .46, .74, 1.2]; this.far = far;
    this.p = ring.map((r, i) => Array.from({ length: n }, (_, j) => { const a = (j + (i % 2 ? .5 : 0) * .5 + R(-.22, .22)) / n * Math.PI * 2, d = far * r * (i ? R(.84, 1.16) : 0); return [x + Math.sin(a) * d, y + Math.cos(a) * d]; })); this.n = n;
  }
  lines(u) { // u = ร้าวไปไกลแค่ไหน 0-1
    const g = this.g, { p, n } = this; g.clearRect(0, 0, this.w, this.h); g.lineJoin = 'round';
    for (const [dx, col, wd] of [[1.5, '#1d1226aa', 3.4], [0, '#fffdf2', 1.7]]) { g.strokeStyle = col; g.beginPath();
      for (let j = 0; j < n; j++) { const top = 1 + Math.floor(u * 4.9 * (.72 + (j * 7 % 5) / 14)); g.moveTo(this.x + dx, this.y + dx); for (let i = 1; i <= Math.min(5, top); i++) g.lineTo(p[i][j][0] + dx, p[i][j][1] + dx); for (let i = 1; i < Math.min(5, top); i++) if ((i * 3 + j * 5) % 4) { const q = p[i][(j + 1) % n]; g.moveTo(p[i][j][0] + dx, p[i][j][1] + dx); g.lineTo(q[0] + dx, q[1] + dx); } }
      g.lineWidth = wd; g.stroke(); }
  }
  shatter(img, keep) { // img = ภาพทั้งจอ  keep = เศษขอบจอค้างไว้เป็นกรอบ
    const { p, n, w, h } = this; this.img = img; this.bits = []; this.t = 0; const add = (q, o) => { const cx = q.reduce((s, v) => s + v[0], 0) / q.length, cy = q.reduce((s, v) => s + v[1], 0) / q.length; this.bits.push({ q, cx, cy, vx: 0, vy: 0, r: 0, s: 0, wait: 99, ...o?.(cx, cy) }); };
    if (keep) for (const [L, D, at] of [[w, h, (u, v) => [u, v]], [w, h, (u, v) => [u, h - v]], [h, w, (u, v) => [v, u]], [h, w, (u, v) => [w - v, u]]]) for (let u = R(-90, 0); u < L;) { const b = R(50, 150); if (Math.random() < .8) add([at(u, -2), at(u + b, -2), at(u + b * R(.2, .8), R(.3, 1) * Math.min(58, D * (D < 600 ? .05 : .13)))]); u += b; }
    for (let i = 0; i < 5; i++) for (let j = 0; j < n; j++) { const q = i ? [p[i][j], p[i][(j + 1) % n], p[i + 1][(j + 1) % n], p[i + 1][j]] : [p[0][0], p[1][j], p[1][(j + 1) % n]]; add(q, (cx, cy) => { const dx = cx - this.x, dy = cy - this.y, d = Math.hypot(dx, dy) || 1, v = R(380, 900) * (1.15 - .5 * d / this.far); return { vx: dx / d * v, vy: dy / d * v - R(60, 260), r: R(-4, 4), s: R(.5, 2), wait: d / this.far * .13, dim: R(0, .28) }; }); }
  }
  draw(dt) {
    const g = this.g, S = this.img.width / this.w; this.t += dt; g.clearRect(0, 0, this.w, this.h); let live = 0;
    for (const b of this.bits) { const t = Math.max(0, this.t - b.wait), a = 1 - Math.max(0, t - .34) / .3; if (a <= 0) continue; if (b.wait < 9) live++; g.save(); g.globalAlpha = Math.min(1, a); g.translate(b.cx + b.vx * t, b.cy + b.vy * t + 1500 * t * t); g.rotate(b.r * t); g.scale((1 + b.s * t) * Math.cos(b.r * t * 1.3), 1 + b.s * t);
      g.beginPath(); for (const [x, y] of b.q) g.lineTo(x - b.cx, y - b.cy); g.closePath(); g.save(); g.clip(); const xs = b.q.map(v => v[0]), ys = b.q.map(v => v[1]), x0 = Math.max(0, Math.min(...xs)), y0 = Math.max(0, Math.min(...ys)), x1 = Math.min(this.w, Math.max(...xs)), y1 = Math.min(this.h, Math.max(...ys)); if (x1 > x0 && y1 > y0) g.drawImage(this.img, x0 * S, y0 * S, (x1 - x0) * S, (y1 - y0) * S, x0 - b.cx, y0 - b.cy, x1 - x0, y1 - y0);
      g.fillStyle = b.wait > 9 ? '#1d122670' : `rgba(29,18,38,${b.dim})`; g.fill(); g.restore(); g.strokeStyle = b.wait > 9 ? '#fffdf290' : '#fffdf2'; g.lineWidth = 1.4; g.stroke(); g.restore(); }
    return live > 0;
  }
  hide() { this.c.hidden = true; this.bits = this.img = null; }
}
// วาดหน้าที่เห็นอยู่ลงแผ่นเดียว เศษกระจกจึงเป็นชิ้นของหน้าฉลองจริงๆ
function photo(box, snap) {
  const k = Math.min(1.5, devicePixelRatio || 1), W = innerWidth, H = innerHeight, c = Object.assign(document.createElement('canvas'), { width: W * k, height: H * k }), g = c.getContext('2d'); g.scale(k, k); snap(g, W, H); if (!box) return c;
  const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#1d122699'); sky.addColorStop(.55, '#1d1226ee'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
  for (const el of box.querySelectorAll('img,button,p,.big')) { const b = el.getBoundingClientRect(); if (!b.width || el.closest('[hidden]')) continue;
    if (el.tagName === 'IMG') { g.save(); g.beginPath(); g.rect(b.x, b.y, b.width, b.height); g.clip(); for (let i = 0; i < 48; i++) { g.fillStyle = i % 2 ? '#ff9a2e' : '#ffc526'; g.beginPath(); g.moveTo(b.x + b.width / 2, b.y + b.height / 2); g.arc(b.x + b.width / 2, b.y + b.height / 2, b.width, i * .1309, (i + 1) * .1309 + .01); g.fill(); } try { g.drawImage(el, b.x, b.y, b.width, b.height); } catch { /* ยังโหลดไม่เสร็จ */ } g.restore(); continue; }
    const s = getComputedStyle(el), t = el.firstChild; if (el.tagName === 'BUTTON') { g.fillStyle = s.backgroundColor; g.fillRect(b.x, b.y, b.width, b.height); } if (t?.nodeType !== 3) continue;
    g.font = `${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`; g.fillStyle = s.color; g.textBaseline = 'middle'; const r = document.createRange(), L = [];
    for (let i = 0; i < t.length; i++) { r.setStart(t, i); r.setEnd(t, i + 1); const q = r.getClientRects()[0]; if (!q) continue; const o = L.at(-1); if (o && Math.abs(o.y - q.y) < q.height / 2) o.s += t.data[i]; else L.push({ x: q.x, y: q.y, h: q.height, s: t.data[i] }); } for (const l of L) g.fillText(l.s, l.x, l.y + l.h / 2); }
  return c;
}

const words = t => t.split(' ').map(x => `<span>${x}</span>`).join(' '); // ขึ้นบรรทัดใหม่ตรงช่องไฟ ไม่ผ่ากลางคำ
export class Chase {
  constructor(hunt) { // hunt.h เพิ่ม: snap(ctx, w, h) วาดฉากปัจจุบัน, snd(ชื่อ, ...), call(ข้อความ), flash() ยอมให้วาบไหม, rest() ฉากพักหลังเลิกกลางคัน
    this.t = hunt; this.h = hunt.h; this.glass = new Glass($('shards')); this.job = 0; this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raw = null; try { raw = localStorage.getItem(KEY); } catch { /* ไม่จำก็ยังเล่นได้ */ } this.s = load(raw, ALL, hunt.s.own, Date.now() % 2147483646);
    $('c-go').onclick = () => this.fight(); $('c-no').onclick = $('c-skip').onclick = () => this.trial('skip'); $('d-no').onclick = () => { this.s.tally.kept++; this.end('kept'); }; $('d-yes').onclick = () => this.dare(); $('f-redo').onclick = () => { this.s.live = this.last; this.last = null; this.fight(); };
    if (this.s.live?.at && !hunt.sleeps(this.s.live.item)) close(this.s); // เซฟเก่าค้างอยู่ที่ชิ้นซึ่งไม่มีร่างตื่น
    $('h-chase').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.go) this.s.live.at ? this.choice() : this.fight(); else { close(this.s, 'skip'); this.save(); this.banner(); } };
    $('f-shades').onclick = e => { const b = e.target.closest('button'); if (b) hunt.begin(hunt.s.offers[+b.dataset.i], 1); };
    addEventListener('resize', () => { if (this.job && !$('claim').hidden) this.glass.hide(); });
  }
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.s)); } catch { /* ไม่จำก็ยังเล่นได้ */ } }
  hide() { cancelAnimationFrame(this.job); this.job = 0; this.glass.hide(); $('claim').hidden = true; $('found').style.translate = ''; $('heckle').hidden = true; delete $('hud').dataset.chase; delete $('hud').dataset.flee; }
  pic(live) { return this.h.pic(live.plan[0][0], -1); }
  thief(k) { return this.h.pic(['kite', 'ring', 'cam'].includes(k) ? 'hero' : k, THIEF); } // สามชิ้นนี้บังหน้ากาก

  /* ---------- จอฉลองแตก ---------- */
  // got = ของใหม่ แตกแล้วเจอลูกน้อง   ของที่มีอยู่แล้ว แตกแล้วเจอหน้าเลือก
  claim(item, got = true) {
    const s = this.s; s.live = { item, at: got ? 0 : 1, plan: plan(s, item, ALL, KITS), in: false }; if (got) s.tally.met++; s.claim++; this.save(); const live = s.live, G = this.glass; let t = 0, was = performance.now(), n = 0, open = 0, flash = 0;
    $('c-pic').src = this.pic(live); $('c-say').innerHTML = words(CLAIM[s.claim % CLAIM.length].replace('{}', ITEMS[item].name)); $('c-go').style.setProperty('--u', 0);
    if (!got) this.fill(); const f = $('f-pic').getBoundingClientRect(), at = [f.x + f.width * .62, f.y + f.height * .45];
    const tick = now => { this.job = requestAnimationFrame(tick); const dt = Math.max(0, Math.min(.05, (now - was) / 1000)); was = now; t += dt * 1000;
      if (n < 2 && t > KNOCK[n]) { if (!n) G.aim(...at); G.lines(n ? .62 : .2); n++; this.h.snd('crack'); if (n > 1) this.h.snd('glass', .6); }
      if (n < 3) { const k = this.calm ? 0 : Math.max(0, 1 - (t - (KNOCK[n - 1] ?? 1e9)) / 180); $('found').style.translate = n && k ? `${R(-9, 9) * k}px ${R(-9, 9) * k}px` : ''; }
      if (n === 2 && t > BREAK) { n = 3; $('found').style.translate = ''; const img = !this.calm && photo($('found'), this.h.snap); this.t.only(got ? 'claim' : 'dare'); this.job = requestAnimationFrame(tick); // only() หยุดงานเดิมไปแล้ว
        if (img) { G.aim(...at); G.shatter(img, innerHeight > 340); } this.h.snd('glass', 1.4); this.h.snd('tear'); this.guard(got ? 'claim' : 'dare', got ? 'c-go' : 'd-no'); open = t; flash = this.h.flash() && !this.calm ? .8 : 0; }
      if (n < 3) return; if (G.bits) { if (!G.draw(dt) && !G.bits.some(b => b.wait > 9)) G.hide(); if (flash > 0) { G.g.fillStyle = `rgba(255,253,242,${flash})`; G.g.fillRect(0, 0, G.w, G.h); flash -= dt * 9; } }
      if (!got) { if (!G.bits) this.hush(); return; } if (this.calm || !s.saw) return; /* เจอครั้งแรกในชีวิต รอให้กดเอง   หน้าเลือกไม่นับเวลาเลย */ const u = (t - open) / FUSE; $('c-go').style.setProperty('--u', Math.min(1, u)); if (u >= 1) this.fight(); };
    this.job = requestAnimationFrame(tick);
  }
  guard(id, to, ms = 350) { $(id).inert = true; setTimeout(() => { $(id).inert = false; if (!$(id).hidden) $(to).focus({ preventScroll: true }); }, ms); } // นิ้วที่ยังรัวอยู่จะได้ไม่กดโดนปุ่มทันที

  hush() { cancelAnimationFrame(this.job); this.job = 0; }
  // ภาพสุดท้ายของสนามแตกร่วงลงมา เผยหน้าถัดไป
  wipe(img) {
    if (!img) return; const G = this.glass; G.aim(innerWidth / 2, innerHeight * .45); G.shatter(img, false); let was = performance.now(); const go = now => { this.job = requestAnimationFrame(go); if (!G.draw(Math.min(.05, (now - was) / 1000))) { this.hush(); G.hide(); } was = now; }; go(was); this.h.snd('glass', 1);
  }
  still() { return !this.calm && photo(null, this.h.snap); }

  /* ---------- ยกซ้อมกับลูกน้อง ---------- */
  fight(title) {
    const l = this.s.live, img = title && this.still(); if (!l) return this.t.show(); this.s.saw = 1; if (!l.in) { l.in = true; this.s.tally.played++; } this.save(); this.t.hide(); this.h.pick(l.item);
    const q = room(l, KITS); this.t.run = { chase: 1, at: 0, rooms: [q] }; this.tease = heckler(this.s, l.item, 0, KITS); this.wait = patience(q.cap); this.told = 0; this.face = this.pic(l); this.live = { ...q, title: title || 'ยกซ้อม!' }; this.h.start(this.live); $('hud').dataset.chase = 1; this.wipe(img);
  }
  tick(w, ev) {
    const r = this.t.run; if (!r?.chase && !r?.dare) return []; const p = r.chase ? this.wait : null, out = p ? p.tick(w, ev) : []; let say = this.tease(w, ev); if (p?.flee && !this.told) { this.told = 1; say = FLEE[this.s.claim % FLEE.length]; }
    if (p) { this.live.cap = p.end; $('hud').dataset.flee = p.flee ? 1 : 0; } // นาฬิกาบนจออ่านจาก cap
    if (say) { $('heckle-p').src = this.face; $('heckle-t').innerHTML = words(say); $('heckle').hidden = false; this.sayT = w.time + 210; this.save(); } else if (!$('heckle').hidden && (w.phase !== 'fight' || w.time > this.sayT)) $('heckle').hidden = true;
    if (out.length) this.h.call('ครบเวลา! คุณยังยืนอยู่'); return out;
  }
  done(winner) { if (!this.s.live) return this.t.show(); if (winner < 0) return this.fight('ตกพร้อมกัน เอาใหม่!'); this.trial(winner ? 'lost' : 'won'); }
  // ยกซ้อมจบหรือข้าม   ชิ้นที่ปลุกได้ไปหน้าเลือก ชิ้นอื่นไปไล่เงาต่อ
  trial(how) {
    const l = this.s.live; if (!l) return this.t.show(); const mid = this.t.run?.chase, img = mid && this.still(); this.s.saw = 1; if (how === 'lost') this.last = { ...l, in: false }; tried(this.s, how); this.save(); this.t.run = null;
    if (this.t.sleeps(l.item) && !this.t.bar()) { if (mid) this.h.rest(); this.choice(img); } else this.end(how, mid);
  }

  /* ---------- เลือก: เก็บของกลับบ้าน หรือเสี่ยงปลุกพลัง ---------- */
  fill() {
    const l = this.s.live, n = ITEMS[l.item].name; if (!l.in) { l.in = true; this.s.tally.offered++; this.save(); }
    $('d-foe').src = this.thief(l.plan[1][0]); $('d-now').src = this.h.pic(l.item, this.h.look()); $('d-wake').src = this.h.wakePic(l.item); $('d-t').innerHTML = words(`ปลุกพลัง ${n} ไหม`);
    $('d-why').innerHTML = words('มันยังจำจอมโจร เจ้าของเก่าอยู่ ล้มเขาด้วยมัน แล้วมันจะตื่นเพื่อคุณ'); $('d-keep').innerHTML = words('เป็นของคุณแล้ว ปลุกวันหลังก็ได้'); $('d-how').innerHTML = words('ดวลจอมโจรตัวจริง ยกเดียว เขาเก่งมาก'); $('d-win').innerHTML = words(`ได้ร่าง ${wakeOf(l.item).name} ตลอดไป เท่ขึ้น แรงเท่าเดิม`); $('d-lose').innerHTML = words('โจรเอากลับบ้าน ใช้ล่าไม่ได้ จนกว่าจะชิงคืน');
  }
  choice(img) { const l = this.s.live, no = this.t.bar(); if (!l || !this.t.sleeps(l.item) || no) { this.end('kept'); return; } this.t.run = null; this.fill(); this.t.only('dare'); this.guard('dare', 'd-no', 500); this.wipe(img); }
  dare() {
    const l = this.s.live; if (!l) return this.t.show(); const key = this.t.bet.book.dare(l.item, l.plan[1][0], pact(l)); if (!key) return this.choice(); close(this.s); this.s.tally.dared++; this.save(); this.duel(key);
  }
  duel(key, title = 'จอมโจรตัวจริง!') {
    const { bet } = this.t, d = bet.book.s.dare, img = this.t.run && this.still(), q = arena(d.item, d.foe, KITS), r = this.t.run = { dare: key, at: 0, rooms: [q], snap: d.snap }; this.t.hide(); this.h.pick(d.item);
    bet.on = r; bet.slots = { ...d.use }; bet.hp = ''; this.tease = heckler(this.s, d.item, 1, KITS); this.face = this.thief(d.foe); this.h.start({ ...q, title }); this.wipe(img);
  }
  // กลับมาดวลต่อ   ปิดหน้าตอนรู้ผลแล้ว ผลเดิมยังอยู่
  resume() { const { book } = this.t.bet, key = book.again(), d = book.s.dare; if (!key) return this.t.show(); this.drop(); const end = d.snap?.end ?? null; if (end === null) return this.duel(key, 'ดวลต่อ!'); this.t.run = { dare: key, rooms: [] }; this.settle(end); }
  settle(winner) {
    const t = this.t, d = new Date(), o = t.bet.book.settle(t.run.dare, winner, evening(d.getTime(), d.getTimezoneOffset()), k => t.wakes(k)); if (!o) return t.bet.lostGrip(); if (o.draw) return this.duel(o.key, 'ตกพร้อมกัน เอาใหม่!');
    this.s.tally[o.won ? 'woke' : 'taken']++; const img = o.won && this.still(); if (o.won) this.h.wear(o.item); this.page(o.item, o.won ? 'woke' : 'taken'); this.wipe(img);
  }

  /* ---------- จบ: เงาสองเงา ---------- */
  end(how, mid) { const l = close(this.s); this.s.saw = 1; this.save(); this.t.run = null; if (!l) return this.t.show(); if (mid && how === 'skip') this.h.rest(); this.page(l.item, how); }
  page(item, how) {
    const n = ITEMS[item].name, t = this.t; t.run = null; const o = t.deal(), fresh = o.some(q => q.fresh), left = ALL.some(k => !t.owns(k)), late = t.sleeps(item), no = late && t.bar(), taken = how === 'taken'; t.save(); this.save(); t.got = item;
    const [title, text] = { won: ['ลูกน้องยอมแล้ว!', `เขาจะกลับไปบอกหัวหน้าว่า${n}เลือกคนถูก`], lost: ['โดนไปหนึ่งยก', `ยกซ้อมไม่เสียอะไร ${n}ยังเป็นของคุณ`], skip: [`${n}อยู่กับคุณแล้ว`, ITEMS[item].quirk], kept: [`${n}กลับบ้านกับคุณ`, ITEMS[item].quirk], woke: [`${n}ตื่นแล้ว!`, `มันเลือกคุณ ได้ร่าง ${wakeOf(item)?.name} แล้ว สลับร่างได้ตรงที่เลือกของ`], taken: ['', ''] }[how];
    $('f-title').textContent = title; $('f-text').textContent = text; $('f-pic').src = how === 'woke' ? this.h.wakePic(item) : this.h.pic(item, this.h.look());
    $('f-count').textContent = no || (late && how === 'kept' ? 'อยากปลุกเมื่อไร ไปที่ ปลุกพลังของที่มี ในหน้าล่าของ' : fresh && t.bet.eye.length > 1 ? 'ชนะเดิมพันมาแล้ว เห็นตัวเป้าทั้งสองชิ้น ล่าชิ้นไหนดี' : fresh ? 'เห็นเงาจอมโจรอีกสองเงา ไล่เงาไหนดี' : left ? 'เบาะแสหมดแล้ว ได้เพิ่ม 2 ใบทุกวันจันทร์ ระหว่างนี้มีโจรร่างโหดให้ลองมือ' : 'คุณมีครบทุกชิ้นแล้ว เหลือโจรร่างโหดให้ลองมือ');
    $('found').dataset.win = how === 'lost' ? 0 : 1; $('f-shades').innerHTML = o.slice(0, 2).map((q, i) => t.offer(q, i)).join(''); $('f-shades').hidden = taken; $('found').dataset.after = how; $('f-redo').hidden = how !== 'lost'; t.bet.button(taken); $('f-try').hidden = taken; $('f-try').textContent = how === 'woke' ? 'ลองร่างตื่น' : 'ลองของใหม่'; $('f-try').className = $('f-again').className = 'plain'; $('f-again').textContent = 'เบาะแสทั้งหมด';
    if (taken) { delete $('found').dataset.after; $('found').dataset.win = 0; t.bet.bow(item); } this.tally(); t.bet.tally(); t.only('found'); if (how === 'woke') this.h.found(item, true); else if (how !== 'skip' && how !== 'kept') this.h.found(null, how === 'won'); (taken ? $('f-back') : $('f-shades').querySelector('button')).focus({ preventScroll: true });
  }
  plainFound(win) { $('f-try').textContent = 'ลองของใหม่'; $('f-shades').hidden = true; $('f-redo').hidden = true; $('f-try').className = 'main'; delete $('found').dataset.after; $('f-again').textContent = 'ล่าต่อ'; this.tally(); if (win) $('f-tally').textContent = ''; }
  // นับไว้ดูเองในเครื่อง ไม่ส่งไปไหน
  tally() { const c = this.s.tally; $('f-tally').textContent = c.hunts + c.met + c.offered ? `นับในเครื่องนี้: เริ่มล่าเอง ${c.hunts} (ไล่เงา ${c.shade}) · ยกซ้อม ${c.met} เล่น ${c.played} ชนะ ${c.won} แพ้ ${c.lost} ข้าม ${c.skipped}` + (c.offered ? ` · ปลุกพลัง ถาม ${c.offered} เก็บ ${c.kept} เสี่ยง ${c.dared} ตื่น ${c.woke} เสีย ${c.taken}` : '') : ''; }
  drop() { if (this.s.live) { close(this.s, 'skip'); this.save(); } }
  started(shade) { this.drop(); this.s.tally.hunts++; if (shade) this.s.tally.shade++; this.save(); }
  // ปิดหน้าไปกลางคัน กลับมาแล้วเลือกได้ว่าจะสู้ต่อหรือปล่อย
  banner() { const l = this.s.live, b = $('h-chase'), n = l && ITEMS[l.item].name; b.hidden = !l; if (l) b.innerHTML = l.at ? `<img alt="" src="${this.thief(l.plan[1][0])}"><p>ยังไม่ได้เลือกว่าจะปลุกพลัง${n}ไหม</p><button class="main" data-go="1">ดูตัวเลือก</button><button class="plain">เก็บไว้ก่อน</button>` : `<img alt="" src="${this.pic(l)}"><p>ลูกน้องโจรยังรอซ้อมกับ${n}อยู่</p><button class="main" data-go="1">ไปซ้อม</button><button class="plain">ไม่ซ้อมแล้ว</button>`; }
}
