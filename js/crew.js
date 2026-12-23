// ตะลุมบอน 3-4 คน ฝั่งภาพ: ใครเป็นใคร (สี + รูปทรง) ใครกำลังเล็งเรา กล้องที่เห็นครบทุกคน และป้ายพลัง
import * as T from '../vendor/three.module.min.js';
import { MOVES } from './sim.js'; import { eyes, HOME } from './maps.js'; import { skinOf } from './kits/forms.js';
// ลำดับตรงกับหมายเลขผู้เล่น   รูปทรงใช้คู่กับสีทุกที่ คนตาบอดสีจึงแยกออก
export const WHO = [{ name: 'คุณ', color: '#f0263f', shape: 'ring' }, { name: 'บอตเหลือง', color: '#ffb81c', shape: 'square' }, { name: 'บอตฟ้า', color: '#2f8dff', shape: 'tri' }, { name: 'บอตขาว', color: '#f3f0ff', shape: 'gem' }];
export const chip = (i, text = '') => `<span class="who" style="--c:${WHO[i].color}"><i class="sh ${WHO[i].shape}"></i>${text}</span>`;

const SHAPE = `float shape(vec2 p, float s){ if (s < .5) return length(p); if (s < 1.5) return max(abs(p.x), abs(p.y)) * 1.12; if (s < 2.5) return max(abs(p.x) * .866 + p.y * .5, -p.y) * 1.62 - .02; return (abs(p.x) + abs(p.y)) * .86; }`;
const FLOOR = `varying vec2 vU; uniform vec3 uA; ${SHAPE} void main(){ if (abs(uInk) > .5) discard; vec2 p = vU * 2. - 1.; float r = shape(p, uA.x), e = fwidth(r) * 1.2, w = uA.y;
  float dark = smoothstep(w + .07 + e, w + .07, abs(r - .74)), on = smoothstep(w + e, w, abs(r - .74)), fill = step(r, .74) * uA.z; float k = max(dark * .8, fill); if (k < .02) discard; gl_FragColor = vec4(mix(mix(uC, vec3(.11, .07, .15), step(fill, dark * .8)), uC, on), max(k, on)); }`;
const HEAD = `varying vec2 vU; uniform vec3 uA; ${SHAPE} void main(){ if (abs(uInk) > .5) discard; float r = shape(vU * 2. - 1., uA.x), e = fwidth(r) * 1.2; if (r > .92) discard; gl_FragColor = vec4(mix(vec3(.11, .07, .15), uC, smoothstep(.62 + e, .62, r)), 1.); }`;
// ลูกศรเตือนรอบตัวเรา ชี้มาจากทางคนที่เล็ง   uA.x: 0 = แค่จับตา 1 = กำลังตี   uK = ใกล้โดนแค่ไหน
const WARN = `varying vec2 vU; uniform vec3 uA; void main(){ if (abs(uInk) > .5) discard; vec2 p = (vU * 2. - 1.) * 2.; float r = length(p), a = abs(atan(p.x, -p.y)), big = uA.x;
  float inn = .92, out_ = mix(1.12, 1.86, big), half_ = mix(.13, .46, big) * (r - inn + .06) / (out_ - inn), e = fwidth(r) * 1.3; if (r < inn - .05 || r > out_ + .06 || a > half_ + .09 / r) discard;
  float edge = step(half_, a) + step(out_, r) + step(r, inn); float u = (out_ - r) / (out_ - inn), full = step(1. - uK, 1. - u); vec3 c = big < .5 ? uC : mix(vec3(1., .98, .90), vec3(.94, .10, .18), full); if (big > .5 && uK > .7 && fract(uTime * 7.) < .4) c = vec3(1., .85, .1); if (edge > .5) c = vec3(.11, .07, .15); gl_FragColor = vec4(c, mix(.75, 1., big)); }`;

// ของชิ้นใหญ่ที่ลอยอยู่ (จุด p รัศมี r) บังคนที่ยังอยู่แค่ไหน 0-1   สู้สองคน = 0 เสมอ
const A = new T.Vector3(), B = new T.Vector3();
export function covers(cam, w, seen, p, r) {
  if (w.f.length < 3) return 0; let k = 0; A.set(p.x, p.y, p.z).applyMatrix4(cam.matrixWorldInverse);
  w.f.forEach((f, i) => { if (f.out || !seen[i]) return; B.set(seen[i].x, seen[i].y + 1, seen[i].z).applyMatrix4(cam.matrixWorldInverse); if (A.z < B.z - .4) return; const z = -B.z, dx = A.x / -A.z * z - B.x, dy = A.y / -A.z * z - B.y; k = Math.max(k, Math.min(1, (r + .35 - Math.hypot(dx, Math.max(0, Math.abs(dy) - .6))) / .5)); });
  return Math.max(0, k);
}

export class Crew {
  constructor(zones) {
    this.on = false; this.keep = []; const { add, PLAIN } = zones, flat = s => new T.PlaneGeometry(s, s).rotateX(-Math.PI / 2);
    this.rings = WHO.map((q, i) => { const m = add(flat(i ? 1.55 : 1.8), PLAIN, FLOOR); m.renderOrder = 1; m.u.uC.value.set(q.color); m.u.uA.value.set(i, i ? .05 : .09, i ? .22 : .3); return m; });
    this.heads = WHO.map((q, i) => { const m = add(new T.PlaneGeometry(.34, .34), PLAIN, HEAD, { depthTest: false }); m.renderOrder = 8; m.u.uC.value.set(q.color); m.u.uA.value.x = i; return m; });
    const twin = (l, W) => l.map((m, i) => { const t = add(m.geometry, PLAIN, W, W === HEAD ? { depthTest: false } : undefined); t.renderOrder = m.renderOrder; t.u.uC.value.copy(m.u.uC.value); t.u.uA.value.copy(m.u.uA.value); return t; });
    this.rings2 = twin(this.rings, FLOOR); this.heads2 = twin(this.heads, HEAD); // ป้ายของร่างลวง หน้าตาเหมือนของจริงทุกอย่าง ไม่งั้นดูป้ายก็รู้แล้วว่าใครตัวปลอม
    this.warn = WHO.map(q => { const m = add(flat(4), PLAIN, WARN, { depthTest: false }); m.renderOrder = 3; m.u.uC.value.set(q.color); return m; });
    this.all = [...this.rings, ...this.heads, ...this.rings2, ...this.heads2, ...this.warn];
  }
  // คนนี้กำลังจะตีเราไหม ถ้าใช่ ใกล้โดนแค่ไหน 0-1   ไม่ใช่ = -1
  threat(w, o) {
    const me = w.f[0], d = Math.hypot(o.x - me.x, o.z - me.z); if (me.out || o.out) return -1;
    for (const s of w.shots) if (s.by === o.id) { const x = me.x - s.x, z = me.z - s.z, l = Math.hypot(x, z); if (l < 6 && x * s.dx + z * s.dz > 0 && Math.abs(x * s.dz - z * s.dx) < 1) return 1 - l / 6; }
    if (o.st !== 'atk' || o.landed) return -1; const m = MOVES[o.move]; if (!m || m.parry || m.reload || m.recall ) return -1; const hold = !m.dmg && m.next > 60, end = m.to || m.from || 0; if (o.t > (hold ? m.next : end + 1)) return -1; // hold = ท่ากดค้าง ยังปล่อยใส่เราได้ตลอด
    const turn = Math.atan2(me.x - o.x, me.z - o.z) - o.face, facing = Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))) < .6, reach = m.shot || m.flash || m.aim || m.ult ? 99 : m.kind === 'skill' || m.from > 16 || m.step > 6 || m.ride ? 6 : 2.9;
    return d < reach && (o.tg === 0 || facing && d < 2.6) ? hold && o.t > end ? .6 : Math.min(1, o.t / (m.from || 10)) : -1;
  }
  update(w, seen, cam, playing) {
    this.on = w.f.length > 2; for (const m of this.all) m.visible = false; if (!this.on) return;
    w.f.forEach((f, i) => {
      if (f.out) return; const p = seen[i], g = this.rings[i], h = this.heads[i], v = this.warn[i];
      g.visible = !['fall', 'ledge'].includes(f.st) && eyes.rad(w, f.x, f.z) < w.R + .4; g.position.set(p.x, .030 + i * .002, p.z);
      const k_ = f.fake; if (k_ && i) { const G = this.rings2[i], H = this.heads2[i]; G.visible = eyes.rad(w, k_.x, k_.z) < w.R + .4 && k_.y > -.1; G.position.set(k_.x, .030 + i * .002, k_.z); H.visible = true; H.position.set(k_.x, k_.y + 2.12, k_.z); H.quaternion.copy(cam.quaternion); }
      if (!i) return; h.visible = true; h.position.set(p.x, p.y + (['down', 'rise'].includes(f.st) ? 1.1 : 2.12), p.z); h.quaternion.copy(cam.quaternion);
      if (w.f[0].out || !playing || w.phase !== 'fight') return; const k = this.threat(w, f); if (k < 0 && (f.tg !== 0 || f.fake)) return; // มีร่างลวงค้างอยู่ ลูกศรแค่จับตาต้องไม่ชี้เฉลยว่าใครตัวจริง
      v.visible = true; v.u.uA.value.x = k < 0 ? 0 : 1; v.u.uK.value = Math.max(0, k); v.position.set(seen[0].x, .05 + i * .003, seen[0].z); v.rotation.y = Math.atan2(p.x - seen[0].x, p.z - seen[0].z);
    });
  }
  /* ---------- กล้อง: ทุกคนที่ยังอยู่ต้องอยู่ในกรอบ และเข้าใกล้ที่สุดเท่าที่ทำได้ ---------- */
  // บนมือถือแนวนอน มุมล่างสองข้างมีก้านกับปุ่มบังอยู่ คนที่ยืนด้านหน้าจึงต้องอยู่กลางจอกว่าคนด้านหลัง
  // แนวตั้งจอแคบ: ถ้าเก็บครบทุกคนแล้วตัวเล็กเกินไป ให้เลือกเรากับคนที่กำลังยุ่งกับเรา ที่เหลือมีป้ายชี้ที่ขอบจอ
  // เรากำลังจะหลุดกรอบไหม (กล้องรีบตามได้)
  losing(p, cam) { A.set(p.x, p.y + 1, p.z).project(cam); return Math.abs(A.x) > .8 || Math.abs(A.y) > .8; }
  frame(w, pts, cam, touch) {
    const NEAR = cam.aspect > 1 ? SIDE : TALL; if (cam.aspect > 1 && w.map === HOME || w.f[0].out) return this.fit(w, pts.filter((_, i) => !w.f[i].out), pts, cam, touch);
    const all = this.fit(w, pts.filter((_, i) => !w.f[i].out), pts, cam, touch); if (all.far <= NEAR) return all;
    const me = pts[0], T = w.tick; w.f.forEach((f, i) => { const d = Math.hypot(pts[i].x - me.x, pts[i].z - me.z); if (!i || !f.out && d < 6 && (this.threat(w, f) >= 0 || f.tg === 0 && d < 4 || w.f[0].tg === i && d < 5)) this.keep[i] = T + 70; else if (this.keep[i] > T + 70) this.keep[i] = 0; });
    let P = pts.filter((_, i) => !w.f[i].out && this.keep[i] > T); if (P.length < 2) { let b = null, bd = 99; pts.forEach((p, i) => { const d = Math.hypot(p.x - me.x, p.z - me.z); if (i && !w.f[i].out && d < bd) { bd = d; b = p; } }); if (b && bd < 5) P = [me, b]; }
    const q = this.fit(w, P, pts, cam, touch); if (q.far < NEAR) q.dist *= NEAR / q.far; return q;
  }
  // คนอื่นที่ถูกตีลอยไม่ต้องถอยกล้องตาม เดี๋ยวก็ตกลงมา ภาพจะได้ไม่ปั๊มเข้าออก
  fit(w, live, pts, cam, touch) {
    const a = Math.atan2(TILT, 1), by = Math.sin(a), bz = Math.cos(a), ty = Math.tan(20 * Math.PI / 180), tx = ty * cam.aspect, wide = cam.aspect > 1, P = live.length ? live : pts;
    let x0 = 99, x1 = -99, z0 = 99, z1 = -99; for (const p of P) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); }
    const at = { x: (x0 + x1) / 2, y: .9, z: (z0 + z1) / 2 }, mx = wide ? .84 : .86, up = wide ? .71 : .62, dn = wide ? .71 : .56; let far = wide ? 7.4 : 10;
    for (const p of P) for (const h of [-.1, 2.35]) { const low = wide && touch ? Math.max(0, Math.min(1, (p.z - at.z) / 1.6)) : 0, side = mx - .32 * low, x = Math.abs(p.x - at.x) + .45, y = (p === pts[0] ? p.y : Math.min(p.y, .7)) + h - at.y, z = p.z - at.z, B = y * by + z * bz, U = y * bz - z * by; far = Math.max(far, B + x / (tx * side), B + (U > 0 ? U / (ty * up) : -U / (ty * dn))); }
    far = Math.min(far, 34); if (wide) at.y += .13 * ty * far; // ป้ายพลังกินที่ด้านบน เลื่อนภาพลงนิดหนึ่ง คนจะได้ไม่ไปอยู่หลังนาฬิกา
    return { at, dist: far * bz, far };
  }
  // คนที่ยังอยู่แต่หลุดกรอบ: ป้ายรูปทรงประจำตัวที่ขอบจอ ชี้ไปทางที่เขาอยู่ กะพริบถ้ากำลังตีเรา
  edges(w, seen, cam, box, playing) {
    const e = box.children, put = [], gx = 2 * 46 / (box.clientWidth || 850), gy = 2 * 46 / (box.clientHeight || 390); w.f.forEach((f, i) => { if (!i) return; const m = e[i - 1]; if (!m) return; A.set(seen[i].x, seen[i].y + 1, seen[i].z).project(cam); const off = playing && !f.out && f.st !== 'fall' && (Math.abs(A.x) > 1.02 || Math.abs(A.y) > 1.02);
      if (m.hidden === off) m.hidden = !off; if (!off) return; const x = Math.max(-.90, Math.min(.90, A.x)); let y = Math.max(-.30, Math.min(.52, A.y)); for (const p of put) if (Math.abs(p[0] - x) < gx && Math.abs(p[1] - y) < gy) y = p[1] - gy; put.push([x, y]); // สองคนอยู่ทางเดียวกัน ป้ายต้องไม่ทับกัน
      m.style.transform = `translate(${((x + 1) * 50).toFixed(1)}cqw,${((1 - y) * 50).toFixed(1)}cqh) translate(-50%,-50%)`; m.style.setProperty('--r', Math.atan2(A.x * cam.aspect, A.y).toFixed(2) + 'rad'); const hot = this.threat(w, f) >= 0 ? '1' : '0'; if (m.dataset.hot !== hot) m.dataset.hot = hot; });
  }
  /* ---------- ป้ายพลังของบอต ---------- */
  build(w, box, items) {
    box.innerHTML = w.f.slice(1).map((f, j) => { const i = j + 1; return `<div class="foe" id="fo${i}" style="--c:${WHO[i].color}"><p><i class="sh ${WHO[i].shape}"></i><span class="nm"></span></p><div class="bar" role="meter" aria-label="พลังของ${WHO[i].name}" aria-valuemin="0" aria-valuemax="100"><i><span class="lag"></span><span class="hp"></span></i></div><div class="gauge"><span></span></div><span class="wins" role="img"></span></div>`; }).join('');
    this.box = box; this.items = items; const e = document.getElementById('edges'); e.innerHTML = w.f.slice(1).map((_, j) => `<div class="edge" hidden style="--c:${WHO[j + 1].color}"><b></b><i class="sh ${WHO[j + 1].shape}"></i></div>`).join(''); this.edge = e;
  }
  hud(f, i, wins, put) {
    const e = this.box.children[i - 1], q = s => e.querySelector(s); if (!e) return;
    put('hp' + i, f.out ? 0 : f.hp, v => { q('.hp').style.width = q('.lag').style.width = v + '%'; q('.bar').setAttribute('aria-valuenow', v); });
    put('ul' + i, Math.round(f.ult), v => { q('.gauge span').style.width = v + '%'; q('.gauge').dataset.full = v >= 100 ? 1 : 0; });
    const sk = skinOf(f.item, i); put('it' + i, sk + f.out, () => { q('.nm').textContent = f.out ? 'ตกรอบ' : this.items[f.item].name + (sk === f.item ? '' : ' ✦'); e.dataset.out = f.out ? 1 : 0; });
    put('wn' + i, wins, v => { q('.wins').dataset.n = v; q('.wins').setAttribute('aria-label', `ชนะ ${v} ยก`); });
  }
}
const TALL = 17, SIDE = 22; // แนวตั้ง: กล้องถอยได้ไกลสุดเท่านี้ก่อนจะเริ่มเลือกคน
export const TILT = .56; // กล้องก้มกว่าตอนสู้สองคน คนยืนหน้าหลังกันจึงไม่บังกัน
