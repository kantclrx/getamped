// หน้าจอของโจรตามทวง: จอฉลองแตก จอมโจรโผล่ สู้สองยก แล้วไล่เงาต่อ   กติกาอยู่ใน chase.js
import { KITS } from './kits/index.js'; import { ITEMS } from './sim.js'; import { THIEF } from './rig.js';
import { load, plan, room, heckler, close, spec, CLAIM, patience, FLEE } from './chase.js';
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
    $('c-go').onclick = () => this.fight(); $('c-no').onclick = $('c-skip').onclick = () => this.end('skip'); $('f-redo').onclick = () => { this.s.live = this.last; this.last = null; this.fight(); };
    $('h-chase').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.go) this.fight(); else { close(this.s, 'skip'); this.save(); this.banner(); } };
    $('f-shades').onclick = e => { const b = e.target.closest('button'); if (b) hunt.begin(hunt.s.offers[+b.dataset.i], 1); };
    addEventListener('resize', () => { if (this.job && !$('claim').hidden) this.glass.hide(); });
  }
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.s)); } catch { /* ไม่จำก็ยังเล่นได้ */ } }
  hide() { cancelAnimationFrame(this.job); this.job = 0; this.glass.hide(); $('claim').hidden = true; $('found').style.translate = ''; $('heckle').hidden = true; delete $('hud').dataset.chase; delete $('hud').dataset.flee; }
  pic(live) { const k = live.plan[1][0]; return this.h.pic(['kite', 'ring', 'cam'].includes(k) ? 'hero' : k, THIEF); } // สามชิ้นนี้บังหน้ากาก

  /* ---------- จอฉลองแตก ---------- */
  claim(item) {
    const s = this.s; s.live = { item, at: 0, plan: plan(s, item, ALL, KITS), in: false }; s.tally.met++; s.claim++; this.save(); const live = s.live, G = this.glass; let t = 0, was = performance.now(), n = 0, open = 0, flash = 0;
    $('c-pic').src = this.pic(live); $('c-say').innerHTML = words(CLAIM[s.claim % CLAIM.length].replace('{}', ITEMS[item].name)); $('c-go').style.setProperty('--u', 0);
    const f = $('f-pic').getBoundingClientRect(); const at = [f.x + f.width * .62, f.y + f.height * .45];
    const tick = now => { this.job = requestAnimationFrame(tick); const dt = Math.max(0, Math.min(.05, (now - was) / 1000)); was = now; t += dt * 1000;
      if (n < 2 && t > KNOCK[n]) { if (!n) G.aim(...at); G.lines(n ? .62 : .2); n++; this.h.snd('crack'); if (n > 1) this.h.snd('glass', .6); }
      if (n < 3) { const k = this.calm ? 0 : Math.max(0, 1 - (t - (KNOCK[n - 1] ?? 1e9)) / 180); $('found').style.translate = n && k ? `${R(-9, 9) * k}px ${R(-9, 9) * k}px` : ''; }
      if (n === 2 && t > BREAK) { n = 3; $('found').style.translate = ''; const img = !this.calm && photo($('found'), this.h.snap); this.t.only('claim'); this.job = requestAnimationFrame(tick); // only() หยุดงานเดิมไปแล้ว
        if (img) { G.aim(...at); G.shatter(img, innerHeight > 340); } this.h.snd('glass', 1.4); this.h.snd('tear'); this.guard(); open = t; flash = this.h.flash() && !this.calm ? .8 : 0; }
      if (n < 3) return; if (G.bits) { if (!G.draw(dt) && !G.bits.some(b => b.wait > 9)) G.hide(); if (flash > 0) { G.g.fillStyle = `rgba(255,253,242,${flash})`; G.g.fillRect(0, 0, G.w, G.h); flash -= dt * 9; } }
      if (this.calm || !s.saw) return; /* เจอครั้งแรกในชีวิต รอให้กดเอง */ const u = (t - open) / FUSE; $('c-go').style.setProperty('--u', Math.min(1, u)); if (u >= 1) this.fight(); };
    this.job = requestAnimationFrame(tick);
  }
  guard() { $('claim').inert = true; setTimeout(() => { $('claim').inert = false; if (!$('claim').hidden) $('c-go').focus({ preventScroll: true }); }, 350); } // นิ้วที่ยังรัวอยู่จะได้ไม่กดโดนปุ่มทันที

  /* ---------- สู้ ---------- */
  fight(title) {
    const l = this.s.live, wipe = title && !this.calm && photo(null, this.h.snap); if (!l) return this.t.show(); this.s.saw = 1; if (!l.in) { l.in = true; this.s.tally.played++; } this.save(); this.t.hide(); if (l.at === 0) this.h.pick(l.item);
    const rooms = [0, 1].map(i => room(l, i, KITS)), q = rooms[l.at]; this.t.run = { chase: 1, at: l.at, rooms }; this.tease = heckler(this.s, l.item, l.at, KITS); this.wait = patience(q.cap); this.told = 0; this.live = { ...q, title: title || (l.at ? 'จอมโจรมาเอง!' : 'ลูกน้องมาก่อน!') }; this.h.start(this.live); $('hud').dataset.chase = 1;
    if (wipe) { const G = this.glass; G.aim(innerWidth / 2, innerHeight * .45); G.shatter(wipe, false); let was = performance.now(); const go = now => { this.job = requestAnimationFrame(go); if (!G.draw(Math.min(.05, (now - was) / 1000))) { cancelAnimationFrame(this.job); this.job = 0; G.hide(); } was = now; }; go(was); this.h.snd('glass', 1); }
  }
  tick(w, ev) {
    if (!this.t.run?.chase) return []; const p = this.wait, out = p.tick(w, ev); let say = this.tease(w, ev); if (p.flee && !this.told) { this.told = 1; say = FLEE[(this.s.claim + this.t.run.at) % FLEE.length]; }
    this.live.cap = p.end; $('hud').dataset.flee = p.flee ? 1 : 0; // นาฬิกาบนจออ่านจาก cap
    if (say) { $('heckle-p').src = this.pic(this.s.live); $('heckle-t').innerHTML = words(say); $('heckle').hidden = false; this.sayT = w.time + 210; this.save(); } else if (!$('heckle').hidden && (w.phase !== 'fight' || w.time > this.sayT)) $('heckle').hidden = true;
    if (out.length) this.h.call('ครบเวลา! ของยังอยู่กับคุณ'); return out;
  }
  done(winner) {
    const l = this.s.live; if (!l) return this.t.show(); if (winner < 0) return this.fight('ตกพร้อมกัน เอาใหม่!'); if (winner === 1) { this.last = { ...l, in: false }; return this.end('lost'); } if (l.at) return this.end('won'); l.at = 1; this.fight('จอมโจรมาเอง!');
  }

  /* ---------- จบ: เงาสองเงา ---------- */
  end(how) {
    const l = close(this.s, how); this.s.saw = 1; this.save(); const mid = this.t.run?.chase && how === 'skip'; this.t.run = null; if (!l) return this.t.show(); if (mid) this.h.rest(); const n = ITEMS[l.item].name, t = this.t, o = t.deal(), fresh = o.some(q => q.fresh), left = ALL.some(k => !t.owns(k)); t.got = l.item;
    $('f-title').textContent = how === 'won' ? 'โจรเผ่นไปแล้ว!' : how === 'lost' ? 'โดนฉกไป... เดี๋ยวนะ' : `${n}อยู่กับคุณแล้ว`; $('f-text').textContent = how === 'won' ? `${n}ยังอยู่กับคุณ` : how === 'lost' ? spec(l.item, KITS).back || `${n}ไม่ยอมไปกับโจร วิ่งกลับมาหาคุณเอง` : ITEMS[l.item].quirk;
    $('f-count').textContent = fresh && t.bet.eye.length > 1 ? 'ชนะเดิมพันมาแล้ว เห็นตัวเป้าทั้งสองชิ้น ล่าชิ้นไหนดี' : fresh ? how === 'skip' ? 'จอมโจรทิ้งเงาไว้สองเงา ตามไปได้เลย' : 'เขาทำเงาหล่นไว้สองเงา ไล่เงาไหนดี' : left ? 'เบาะแสหมดแล้ว ได้เพิ่ม 2 ใบทุกวันจันทร์ สองเงานี้ไม่มีของใหม่ มีแต่โจรร่างโหดให้ลองมือ' : 'คุณมีครบทุกชิ้นแล้ว สองเงานี้ไม่มีของใหม่ มีแต่โจรร่างโหดให้ลองมือ';
    $('f-pic').src = this.h.pic(l.item, this.h.look()); $('found').dataset.win = how === 'lost' ? 0 : 1; $('f-shades').innerHTML = o.slice(0, 2).map((q, i) => t.offer(q, i)).join(''); $('f-shades').hidden = false; $('found').dataset.after = how; $('f-redo').hidden = how !== 'lost'; t.bet.button(false); $('f-try').hidden = false; $('f-try').className = $('f-again').className = 'plain'; $('f-again').textContent = 'เบาะแสทั้งหมด';
    this.tally(); t.bet.tally(); t.only('found'); if (how !== 'skip') this.h.found(null, how === 'won'); $('f-shades').querySelector('button').focus({ preventScroll: true });
  }
  plainFound(win) { $('f-shades').hidden = true; $('f-redo').hidden = true; $('f-try').className = 'main'; delete $('found').dataset.after; $('f-again').textContent = 'ล่าต่อ'; this.tally(); if (win) $('f-tally').textContent = ''; }
  // นับไว้ดูเองในเครื่อง ไม่ส่งไปไหน
  tally() { const c = this.s.tally; $('f-tally').textContent = c.hunts + c.met ? `นับในเครื่องนี้: เริ่มล่าเอง ${c.hunts} (ไล่เงา ${c.shade}) · โจรตามทวง ${c.met} เล่น ${c.played} ชนะ ${c.won} แพ้ ${c.lost} ข้าม ${c.skipped}` : ''; }
  drop() { if (this.s.live) { close(this.s, 'skip'); this.save(); } }
  started(shade) { this.drop(); this.s.tally.hunts++; if (shade) this.s.tally.shade++; this.save(); }
  // ปิดหน้าไปกลางคัน กลับมาแล้วเลือกได้ว่าจะสู้ต่อหรือปล่อย
  banner() { const l = this.s.live, b = $('h-chase'); b.hidden = !l; if (l) b.innerHTML = `<img alt="" src="${this.pic(l)}"><p>จอมโจรยังรอทวง${ITEMS[l.item].name}อยู่</p><button class="main" data-go="1">ไปรับมือ</button><button class="plain">ช่างเขา</button>`; }
}
