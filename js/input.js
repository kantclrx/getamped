// รับจอยสัมผัสและคีย์บอร์ด แล้วส่งออกเป็นคำสั่งแบบเดียวกัน
const RUN_AT = .90, R = 58, KEYS = { KeyJ: 'atk', KeyK: 'skill', KeyL: 'guard', Space: 'jump', KeyI: 'ult' };
const SLIDE = ['atk', 'skill'], FLICK = 26; // ปัดนิ้วจากปุ่มกันหรือโดดไปทางปุ่มเหล่านี้ ไม่ต้องลากให้ถึง
export class Input {
  constructor(stage, stick, knob, buttons) {
    this.v = { x: 0, y: 0 }; this.run = false; this.keys = new Set(); this.on = false; this.edit = false; this.edge = {}; this.down = {}; this.linger = 0; this.queue = []; this.lag = 0; this.onpress = () => {};
    this.buttons = buttons; let id = null, ox = 0, oy = 0;
    const press = n => { if (!this.on) return; if (n !== 'guard') this.edge[n] = true; this.onpress(n); }; this.press = press;
    stage.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse' || !this.on || id !== null || e.clientX > innerWidth * .5) return;
      id = e.pointerId; const b = stick.parentElement.getBoundingClientRect(); ox = e.clientX; oy = e.clientY;
      stick.style.left = ox - b.left + 'px'; stick.style.top = oy - b.top + 'px'; stick.style.bottom = 'auto'; e.preventDefault();
    });
    // Safari: ลากจากขอบจอแล้วย้อนหน้า และแตะสองทีค้างแล้วแว่นขยายขึ้น  touch-action ห้ามไม่ได้ ต้องกันที่ touchstart  ปุ่มทั่วไปยังกดได้ตามปกติ
    if ('ongesturestart' in window) stage.addEventListener('touchstart', e => { if (this.on && e.cancelable && (e.target.closest('.btn') || !e.target.closest('button,a,input,label,summary,select'))) e.preventDefault(); }, { passive: false });
    addEventListener('pointermove', e => {
      if (e.pointerId !== id) return;
      let dx = e.clientX - ox, dy = e.clientY - oy; const l = Math.hypot(dx, dy);
      // นิ้วเลยขอบจอยไป ให้ฐานจอยไหลตาม จะได้กลับทิศได้ทันที
      if (l > R * 1.25) { const k = (l - R * 1.25) / l; ox += dx * k; oy += dy * k; dx -= dx * k; dy -= dy * k; const b = stick.parentElement.getBoundingClientRect(); stick.style.left = ox - b.left + 'px'; stick.style.top = oy - b.top + 'px'; }
      const m = Math.min(1, l / R), s = m < .14 ? 0 : m / Math.max(1, Math.hypot(dx, dy)); this.v.x = dx * s; this.v.y = dy * s; this.run = m >= RUN_AT;
      const c = Math.min(R, l) / Math.max(1, l); knob.style.transform = `translate(${dx * Math.min(1, c * 1.1)}px,${dy * Math.min(1, c * 1.1)}px)`; stick.dataset.run = this.run ? 1 : 0;
    });
    const up = e => { if (e.pointerId !== id) return; id = null; this.v.x = this.v.y = 0; this.run = false; knob.style.transform = ''; stick.removeAttribute('style'); stick.dataset.run = 0; };
    addEventListener('pointerup', up); addEventListener('pointercancel', up);

    const inside = (el, x, y) => { const b = el.getBoundingClientRect(); return b.width && Math.hypot(x - b.left - b.width / 2, y - b.top - b.height / 2) < b.width / 2 + 10; };
    for (const n in buttons) {
      const el = buttons[n]; let pid = null, ax = 0, ay = 0, last = n;
      el.addEventListener('pointerdown', e => { if (this.edit || !this.on || pid !== null) return; e.preventDefault(); e.stopPropagation(); pid = e.pointerId; last = n; ax = e.clientX; ay = e.clientY; el.dataset.down = 1; this.down[n] = true; if (n === 'guard') this.hint(true); try { el.setPointerCapture(pid); } catch { /* บางเบราว์เซอร์ไม่ให้จับนิ้ว */ } press(n); });
      if (n === 'guard' || n === 'jump') el.addEventListener('pointermove', e => {
        if (e.pointerId !== pid) return; const x = e.clientX, y = e.clientY, dx = x - ax, dy = y - ay, l = Math.hypot(dx, dy);
        let hit = SLIDE.find(k => inside(buttons[k], x, y)) || '';
        // ดูแค่ทิศที่ปัด เทียบกับทิศของปุ่มจริงบนจอ จึงใช้ได้แม้ย้ายปุ่มไปแล้ว
        if (!hit && last === n && l > FLICK) { const g = el.getBoundingClientRect(); let best = .55; for (const k of SLIDE) { const q = buttons[k].getBoundingClientRect(), tx = q.left + q.width / 2 - g.left - g.width / 2, ty = q.top + q.height / 2 - g.top - g.height / 2, c = (dx * tx + dy * ty) / l / (Math.hypot(tx, ty) || 1); if (c > best) { best = c; hit = k; } } }
        if (hit && hit !== last) { for (const k of SLIDE) delete buttons[k].dataset.down; buttons[hit].dataset.down = 1; press(hit); last = hit; }
        else if (!hit && last !== n && inside(el, x, y)) { last = n; ax = x; ay = y; for (const k of SLIDE) delete buttons[k].dataset.down; }
      });
      const end = e => { if (e.pointerId !== pid) return; pid = null; delete el.dataset.down; this.down[n] = false; if (n === 'guard') { this.linger = 6; this.hint(false); } if (n === 'guard' || n === 'jump') for (const k of SLIDE) if (!this.down[k]) delete buttons[k].dataset.down; };
      for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(t, end);
    }
    addEventListener('keydown', e => {
      if (!this.on || e.ctrlKey || e.metaKey || e.altKey) return;
      if (/^(Arrow|Space)/.test(e.code)) e.preventDefault();
      if (!e.repeat && KEYS[e.code]) press(KEYS[e.code]); this.keys.add(e.code);
    });
    addEventListener('keyup', e => this.keys.delete(e.code)); addEventListener('blur', () => this.keys.clear());
    for (const t of ['contextmenu', 'gesturestart', 'dblclick']) document.addEventListener(t, e => e.preventDefault());
  }
  // ระหว่างกดกัน ปุ่มตีกับสกิลเปลี่ยนป้ายเป็นท่าสวน และค้างไว้ครู่หนึ่งหลังปล่อย
  hint(on) { clearTimeout(this.hintT); const set = v => { for (const k of SLIDE) { const el = this.buttons[k]; el.dataset.ctr = v ? 1 : 0; el.firstChild.nodeValue = v ? { atk: 'สวน', skill: 'สวนหนัก' }[k] : { atk: 'ตี', skill: 'สกิล' }[k]; } }; if (on) set(1); else this.hintT = setTimeout(() => set(0), 260); }
  clear() { this.edge = {}; this.queue.length = 0; this.linger = 0; }
  // yaw = มุมกล้อง เพื่อให้ดันขึ้นคือเดินเข้าไปในจอเสมอ
  read(yaw) {
    const k = this.keys, h = (a, b) => (k.has(a) || k.has(b) ? 1 : 0), E = this.edge;
    let x = this.v.x + h('KeyD', 'ArrowRight') - h('KeyA', 'ArrowLeft'), y = this.v.y + h('KeyS', 'ArrowDown') - h('KeyW', 'ArrowUp');
    const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
    if (this.linger > 0) this.linger--;
    const c = Math.cos(yaw), s = Math.sin(yaw), o = { x: x * c + y * s, z: -x * s + y * c, run: this.run || k.has('ShiftLeft') || k.has('ShiftRight'), atk: !!E.atk, skill: !!E.skill, jump: !!E.jump, ult: !!E.ult, guard: !!this.down.guard || this.linger > 0 || k.has('KeyL'), skillHeld: !!this.down.skill || k.has('KeyK') };
    this.edge = {};
    // จำลองเน็ตหน่วง: คำสั่งไปถึงกติกาช้าลงตามเวลาไปกลับทั้งหมด ซึ่งเป็นกรณีแย่สุดของการเล่นผ่านเซิร์ฟเวอร์
    this.queue.push(o); const n = Math.round(this.lag * .06); while (this.queue.length > n + 1) this.queue.shift();
    return this.queue.length > n ? this.queue[0] : { ...o, x: 0, z: 0, run: false, atk: false, skill: false, jump: false, ult: false, guard: false, skillHeld: false };
  }
}
