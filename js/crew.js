// ตะลุมบอน 3-8 คน ฝั่งภาพ: ใครเป็นใคร (สี + รูปทรง) ใครกำลังเล็งเรา กล้องที่เห็นครบทุกคน และป้ายพลัง
import * as T from '../vendor/three.module.min.js';
import { MOVES } from './sim.js'; import { eyes, HOME } from './maps.js'; import { skinOf, viewOf } from './kits/forms.js'; import { OLD } from './drops.js'; import { LOOK } from './style.js';
// ลำดับตรงกับหมายเลขผู้เล่น   รูปทรงใช้คู่กับสีทุกที่ คนตาบอดสีจึงแยกออก
export const WHO = [{ name: 'คุณ', color: '#f0263f', shape: 'ring' }, { name: 'บอตเหลือง', color: '#ffb81c', shape: 'square' }, { name: 'บอตฟ้า', color: '#2f8dff', shape: 'tri' }, { name: 'บอตขาว', color: '#f3f0ff', shape: 'gem' },
  { name: 'บอตเขียว', color: '#17b26a', shape: 'cross' }, { name: 'บอตม่วง', color: '#9b5cff', shape: 'star' }, { name: 'บอตเทา', color: '#4a4358', shape: 'slab' }, { name: 'บอตชมพู', color: '#ff8ac6', shape: 'half' }];
export const chip = (i, text = '') => `<span class="who" style="--c:${WHO[i].color}"><i class="sh ${WHO[i].shape}"></i>${text}</span>`;

export const SHAPE = `float shape(vec2 p, float s){ if (s < .5) return length(p); if (s < 1.5) return max(abs(p.x), abs(p.y)) * 1.12; if (s < 2.5) return max(abs(p.x) * .866 + p.y * .5, -p.y) * 1.62 - .02; if (s < 3.5) return (abs(p.x) + abs(p.y)) * .86;
  if (s < 4.5) return min(max(abs(p.x) * 2.6, abs(p.y)), max(abs(p.y) * 2.6, abs(p.x))) * .95; if (s < 5.5) { float k = 6.28318 / 5., a = abs(mod(atan(p.x, p.y) + 3.14159, k) - k * .5); return length(p) * mix(1.9, .92, a / (k * .5)); } if (s < 6.5) return max(abs(p.x) * .92, abs(p.y) * 2.2); return max(length(p), -p.y * 3. + .1); }`;
const FLOOR = `varying vec2 vU; uniform vec3 uA; ${SHAPE} void main(){ if (abs(uInk) > .5) discard; vec2 p = vU * 2. - 1.; float r = shape(p, uA.x), e = fwidth(r) * 1.2, w = uA.y;
  float dark = smoothstep(w + .07 + e, w + .07, abs(r - .74)), on = smoothstep(w + e, w, abs(r - .74)), fill = step(r, .74) * uA.z; float k = max(dark * .8, fill); if (k < .02) discard; gl_FragColor = vec4(mix(mix(uC, vec3(.11, .07, .15), step(fill, dark * .8)), uC, on), max(k, on)); }`;
const HEAD = `varying vec2 vU; uniform vec3 uA; ${SHAPE} void main(){ if (abs(uInk) > .5) discard; float r = shape(vU * 2. - 1., uA.x), e = fwidth(r) * 1.2; if (r > .92) discard; gl_FragColor = vec4(mix(dot(uC, vec3(1.)) < .5 ? vec3(1., .95, .86) : vec3(.11, .07, .15), uC, smoothstep(.62 + e, .62, r)), 1.); }`;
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
    this.on = w.f.length > 2; for (const m of this.all) m.visible = false; if (!this.on) return this.peek(w, seen, cam);
    w.f.forEach((f, i) => {
      // วงใต้เท้ามีแต่ของเรา คนอื่นดูที่ป้ายบนหัว (ร่างลวงก็ไม่มีวงเหมือนกัน จะได้ไม่เฉลย)
      if (f.out) return; const p = seen[i], g = this.rings[i], h = this.heads[i], v = this.warn[i];
      g.visible = !(LOOK && i) && !['fall', 'ledge'].includes(f.st) && eyes.rad(w, f.x, f.z) < w.R + .4; g.position.set(p.x, .030 + i * .002, p.z);
      const k_ = f.fake; if (k_ && i) { const G = this.rings2[i], H = this.heads2[i]; G.visible = !LOOK && eyes.rad(w, k_.x, k_.z) < w.R + .4 && k_.y > -.1; G.position.set(k_.x, .030 + i * .002, k_.z); H.visible = true; H.position.set(k_.x, k_.y + 2.12, k_.z); H.quaternion.copy(cam.quaternion); }
      if (!i) return; h.visible = true; h.position.set(p.x, p.y + (['down', 'rise'].includes(f.st) ? 1.1 : viewOf(f.item, i)?.tall?.(f) ?? 2.12), p.z); h.quaternion.copy(cam.quaternion);
      if (w.f[0].out || !playing || w.phase !== 'fight') return; const k = this.threat(w, f); if (k < 0 && (f.tg !== 0 || f.fake)) return; // มีร่างลวงค้างอยู่ ลูกศรแค่จับตาต้องไม่ชี้เฉลยว่าใครตัวจริง
      v.visible = true; v.u.uA.value.x = k < 0 ? 0 : 1; v.u.uK.value = Math.max(0, k); v.position.set(seen[0].x, .05 + i * .003, seen[0].z); v.rotation.y = Math.atan2(p.x - seen[0].x, p.z - seen[0].z);
    });
  }
  // ตัวต่อตัว: คู่ต่อสู้ยืนอยู่หลังเราพอดีจนมองไม่เห็น ขึ้นป้ายสีของเขาเหนือหัวให้รู้ว่าอยู่ตรงไหน (เราถูกบังไม่เป็นไร มีลูกศรแดงอยู่แล้ว)   เข้าง่ายออกยาก ป้ายจะได้ไม่กะพริบ
  peek(w, seen, cam) {
    const [a, b] = seen, h = this.heads[1]; if (!a || !b || w.f.some(f => f.out)) { this.hid = false; return; } const k = this.hid ? 1.45 : 1, step = (a.h || 0) - (b.h || 0), up = (a.z - b.z) * .44 + (b.y - a.y - step) * .9; // step = เรายืนพื้นสูงกว่าเขากี่เมตร
    this.hid = a.z > b.z - (this.hid ? .1 : 0) && Math.abs(a.x - b.x) < .55 * k && up < .9 * k && up > -.5 * k; if (!this.hid) return;
    h.visible = true; h.position.set(b.x, Math.max(b.y + (['down', 'rise'].includes(w.f[1].st) ? 1.1 : 2.2), a.y + step + 2.85 - (a.z - b.z) * .49), b.z); h.quaternion.copy(cam.quaternion);
  }
  /* ---------- กล้อง: ทุกคนที่ยังอยู่ต้องอยู่ในกรอบ และเข้าใกล้ที่สุดเท่าที่ทำได้ ---------- */
  // บนมือถือแนวนอน มุมล่างสองข้างมีก้านกับปุ่มบังอยู่ คนที่ยืนด้านหน้าจึงต้องอยู่กลางจอกว่าคนด้านหลัง
  // แนวตั้งจอแคบ: ถ้าเก็บครบทุกคนแล้วตัวเล็กเกินไป ให้เลือกเรากับคนที่กำลังยุ่งกับเรา ที่เหลือมีป้ายชี้ที่ขอบจอ
  // เรากำลังจะหลุดกรอบไหม (กล้องรีบตามได้)
  losing(p, cam) { A.set(p.x, p.y + 1, p.z).project(cam); const k = this.many ? .6 : .8; return Math.abs(A.x) > k || Math.abs(A.y) > k; }
  frame(w, pts, cam, touch, free) {
    this.many = w.f.length > 4; this.eye = this.subject(w, free); if (this.many) return this.close(w, pts, cam, this.eye);
    const NEAR = cam.aspect > 1 ? SIDE : TALL; if (cam.aspect > 1 && w.map === HOME || w.f[0].out) return this.fit(w, pts.filter((_, i) => !w.f[i].out), pts, cam, touch);
    const all = this.fit(w, pts.filter((_, i) => !w.f[i].out), pts, cam, touch); if (all.far <= NEAR) return all;
    const me = pts[0], T = w.tick; w.f.forEach((f, i) => { const d = Math.hypot(pts[i].x - me.x, pts[i].z - me.z); if (!i || !f.out && d < 6 && (this.threat(w, f) >= 0 || f.tg === 0 && d < 4 || w.f[0].tg === i && d < 5)) this.keep[i] = T + 70; else if (this.keep[i] > T + 70) this.keep[i] = 0; });
    let P = pts.filter((_, i) => !w.f[i].out && this.keep[i] > T); if (P.length < 2) { let b = null, bd = 99; pts.forEach((p, i) => { const d = Math.hypot(p.x - me.x, p.z - me.z); if (i && !w.f[i].out && d < bd) { bd = d; b = p; } }); if (b && bd < 5) P = [me, b]; }
    const q = this.fit(w, P, pts, cam, touch); if (q.far < NEAR) q.dist *= NEAR / q.far; return q;
  }
  /* ---------- 5 คนขึ้นไป: ตามเรากับคนที่ยุ่งกับเรา ---------- */
  // ตามใครอยู่: ปกติคือเรา   ตกรอบหรือนั่งดู = คนที่สู้กับเราล่าสุด แล้วค่อยเป็นคนที่พลังเยอะสุด แตะจอเปลี่ยนคนได้   จบยก = คนชนะ
  subject(w, free) {
    if (w.f.length < 5) return 0; if (w.phase === 'over' && w.winner >= 0) return w.winner; if (!w.f[0].out && !free) { this.pick = -1; return 0; } const up = i => w.f[i] && !w.f[i].out; if (up(this.pick)) return this.pick;
    let b = up(w.f[0].tg) ? w.f[0].tg : -1; if (b < 0) w.f.forEach((f, i) => { if (!f.out && (b < 0 || f.hp > w.f[b].hp)) b = i; }); return this.pick = Math.max(0, b);
  }
  turn(w) { if (w.f.length < 5) return; for (let k = 1, i = this.eye; k < w.f.length; k++) if (!w.f[(i + k) % w.f.length].out) { this.pick = (i + k) % w.f.length; return; } }
  // ที่ว่างบนจอเป็นพิกเซล: ใต้ป้ายพลังกับนาฬิกา เหนือขอบล่าง และไม่อยู่ใต้ก้านกับปุ่ม   วัดตอนเริ่มยก ตอนหมุนจอ และตอนปุ่มอัลติโผล่ (ก้านวัดครั้งแรกครั้งเดียว เพราะเลื่อนตามนิ้ว)
  survey(W, H, box) {
    const r = id => { const q = document.getElementById(id)?.getBoundingClientRect(); return q?.width ? q : null; }, tops = ['foes', 'open'].map(r).filter(Boolean).map(q => q.bottom - box.top), old = this.room, stick = r('stick'), pads = ['atk', 'skill', 'guard', 'jump', 'ult'].map(r).filter(Boolean);
    this.room = { W, H, top: Math.min(H * .34, Math.max(H * .12, ...tops) + 4), low: H - 10, stick: old?.stick && stick && old.W === W && old.H === H ? old.stick : stick && [stick.top - box.top - 6, stick.right - box.left + 4], pads: pads.map(q => [q.top - box.top - 6, q.left - box.left - 4]) };
    // ที่วางป้ายขอบจอ: ขอบของที่ว่าง ห่างปุ่มกับก้านพอให้ทั้งป้ายกับลูกศรไม่ทับ
    const same = old?.keep && old.W === W && old.H === H, ball = q => [(q.left + q.right) / 2 - box.left, (q.top + q.bottom) / 2 - box.top, q.width / 2 + 27], keep = this.room.keep = [...same ? old.keep.slice(0, 1) : stick ? [ball(stick)] : [[-999, -999, 0]], ...pads.map(ball)], x0 = W * .05, x1 = W * .95, y0 = this.room.top + 20, y1 = H * .65;
    const free = (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1 && !keep.some(([a, b, c]) => Math.hypot(x - a, y - b) < c), spots = this.room.spots = []; for (let y = y0; y <= y1; y += 6) for (let x = x0; x <= x1; x += 6) if (free(x, y) && !(free(x - 6, y) && free(x + 6, y) && free(x, y - 6) && free(x, y + 6))) spots.push([x, y]);
  }
  // จุดวางป้ายที่ใกล้ (x, y) ที่สุดและไม่ทับป้ายที่วางไปแล้ว
  spot(x, y, put, gap) { let best = null, far = 1e9; for (const s of this.room.spots) { const d = Math.hypot(s[0] - x, s[1] - y); if (d < far && !put.some(p => Math.hypot(p[0] - s[0], p[1] - s[1]) < gap)) { far = d; best = s; } } return best; }
  // ถอยไป far เมตรแล้วทุกคนใน P อยู่ในที่ว่างได้ไหม   ได้ = จุดที่กล้องมอง   ไม่ได้ = null
  inside(P, far, cam, bare) {
    const { W, H, top, low, stick, pads } = this.room, a = Math.atan2(TILT, 1), by = Math.sin(a), bz = Math.cos(a), ty = Math.tan(20 * Math.PI / 180), tx = ty * cam.aspect; let x0 = 99, x1 = -99, z0 = 99, z1 = -99; for (const p of P) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); }
    const at = { x: (x0 + x1) / 2, y: .9, z: (z0 + z1) / 2 }, both = (u, v) => u > 0 && v > 0 ? (u - v) / 2 : u > 0 ? u : v > 0 ? -v : 0;
    for (let n = 0; n < 6; n++) {
      let L = 0, R = 0, U = 0, D = 0; for (const p of P) for (const h of [0, 1.1, 2.3]) {
        const y = Math.min(p.y, p === P[0] ? 2 : .7) + h - .9, z = p.z - at.z, d = far - y * by - z * bz, X = (1 + (p.x - at.x) / (tx * d)) * W / 2, Y = (1 - (y * bz - z * by) / (ty * d)) * H / 2, w = .4 / (tx * d) * W / 2; let l = 8, r = W - 8;
        if (!bare) { if (stick && Y > stick[0]) l = stick[1]; for (const q of pads) if (Y > q[0]) r = Math.min(r, q[1]); } L = Math.max(L, l - X + w); R = Math.max(R, X + w - r); U = Math.max(U, top - Y); D = Math.max(D, Y - low);
      }
      if (Math.max(L, R, U, D) < 3) return at; const sx = both(L, R), sy = both(U, D); at.x -= sx / (W / 2) * tx * far; at.z -= sy / (H / 2) * ty * far / by;
    }
    return null;
  }
  // กล้องที่จอดอยู่ (มองที่ x z ระยะ d ยกจุดมองขึ้น vy ต่อเมตร) ยังเห็นคนที่ต้องเห็นครบไหม   ผ่อนกว่ากรอบตอนเลือกที่จอด กล้องจึงไม่ไหลตามทุกก้าว
  holds(s, vy, cam, bare) {
    const { W, H, top, low, stick, pads } = this.room, a = Math.atan2(TILT, 1), by = Math.sin(a), bz = Math.cos(a), ty = Math.tan(20 * Math.PI / 180), tx = ty * cam.aspect, far = s.d / bz, y0 = .9 + vy * s.d, m = 8;
    return this.P.every((p, i) => [0, 1.1, 1.9].every(h => {
      const y = Math.min(p.y, i ? .7 : 2) + h - y0, z = p.z - s.z, d = far - y * by - z * bz, X = (1 + (p.x - s.x) / (tx * d)) * W / 2, Y = (1 - (y * bz - z * by) / (ty * d)) * H / 2, w = .3 / (tx * d) * W / 2;
      return X - w > 4 && X + w < W - 4 && Y > top - m && Y < low + 4 && (h !== 1.1 || bare || !(stick && Y > stick[0] + m && X < stick[1] - m || pads.some(([t, l]) => Y > t + m && X > l + m)));
    }));
  }
  // คนที่กำลังตีเราต้องอยู่ในจอก่อน (ถอยได้ไกลกว่า) แล้วค่อยคนที่ยุ่งกันอยู่ แล้วค่อยคนใกล้ๆ ถ้าไม่ต้องถอยไกล   ใครเก็บไม่ลงมีป้ายชี้ที่ขอบจอ
  close(w, pts, cam, s) {
    if (!this.room) return this.fit(w, [pts[s]], pts, cam, false); const me = pts[s], T = w.tick, wide = cam.aspect > 1, bare = w.f[0].out, near = wide ? 9 : 10.5, cap = wide ? 13 : 17, more = wide ? 17 : 22, calm = wide ? 11.5 : 14; if (this.of !== s) { this.of = s; this.keep = []; this.hot = []; }
    const on = []; w.f.forEach((f, i) => { if (this.keep[i] > T + 80) this.keep[i] = 0; if (this.hot[i] > T + 80) this.hot[i] = 0; if (i === s || f.out) return; const d = Math.hypot(pts[i].x - me.x, pts[i].z - me.z); if (!s && this.threat(w, f) >= 0) this.hot[i] = T + 45; if (d < 7 && (f.tg === s && d < 5 || w.f[s].tg === i)) this.keep[i] = T + 72; on.push({ p: pts[i], d, k: this.hot[i] > T ? 0 : this.keep[i] > T ? 1 : d < (wide ? 12 : 9) ? 2 : 3 }); });
    on.sort((a, b) => a.k - b.k || a.d - b.d); const P = [me]; let far = calm; for (const o of on) { if (o.k > 2) break; const m = Math.max(far, [more, cap, calm][o.k]); if (this.inside([...P, o.p], m, cam, bare)) { P.push(o.p); far = m; } }
    this.P = P; let lo = near, hi = far, at = this.inside(P, lo, cam, bare); if (at) hi = lo; else { at = this.inside(P, hi, cam, bare) || { x: me.x, y: .9, z: me.z }; for (let n = 0; n < 5; n++) { const m = (lo + hi) / 2, q = this.inside(P, m, cam, bare); if (q) { at = q; hi = m; } else lo = m; } }
    return { at, dist: hi * Math.cos(Math.atan2(TILT, 1)), far: hi, n: P.length };
  }
  // คนอื่นที่ถูกตีลอยไม่ต้องถอยกล้องตาม เดี๋ยวก็ตกลงมา ภาพจะได้ไม่ปั๊มเข้าออก
  fit(w, live, pts, cam, touch) {
    const a = Math.atan2(TILT, 1), by = Math.sin(a), bz = Math.cos(a), ty = Math.tan(20 * Math.PI / 180), tx = ty * cam.aspect, wide = cam.aspect > 1, P = live.length ? live : pts; this.P = P;
    let x0 = 99, x1 = -99, z0 = 99, z1 = -99; for (const p of P) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); }
    const at = { x: (x0 + x1) / 2, y: .9, z: (z0 + z1) / 2 }, mx = wide ? .84 : .86, up = wide ? .71 : .62, dn = wide ? .71 : .56; let far = wide ? 7.4 : 10;
    for (const p of P) for (const h of [-.1, 2.35]) { const low = wide && touch ? Math.max(0, Math.min(1, (p.z - at.z) / 1.6)) : 0, side = mx - .32 * low, x = Math.abs(p.x - at.x) + .45, y = (p === pts[0] ? p.y : Math.min(p.y, .7)) + h - at.y, z = p.z - at.z, B = y * by + z * bz, U = y * bz - z * by; far = Math.max(far, B + x / (tx * side), B + (U > 0 ? U / (ty * up) : -U / (ty * dn))); }
    far = Math.min(far, 34); if (wide) at.y += .13 * ty * far; // ป้ายพลังกินที่ด้านบน เลื่อนภาพลงนิดหนึ่ง คนจะได้ไม่ไปอยู่หลังนาฬิกา
    return { at, dist: far * bz, far };
  }
  // อยู่ในจอแต่มองไม่เห็นเพราะอยู่ใต้ป้ายพลังหรือปุ่ม
  covered(A, bare) { const q = this.room; if (!q) return false; const X = (1 + A.x) * q.W / 2, Y = (1 - A.y) * q.H / 2; return Y < q.top - 24 || !bare && q.pads.some(([t, l]) => Y > t + 20 && X > l + 20); }
  // คนที่ยังอยู่แต่หลุดกรอบ: ป้ายรูปทรงประจำตัวที่ขอบจอ ชี้ไปทางที่เขาอยู่ กะพริบถ้ากำลังตีเรา
  edges(w, seen, cam, box, playing) {
    const e = box.children, put = [], many = w.f.length > 4, wide = many ? 36 : 46, gx = 2 * wide / (box.clientWidth || 850), gy = 2 * wide / (box.clientHeight || 390), q = this.room, W = q?.W || 850, H = q?.H || 390, taken = [], roof = .52, out = () => Math.abs(A.x) > 1.02 || Math.abs(A.y) > 1.02;
    const pin = m => {
      let x = Math.max(-.90, Math.min(.90, A.x)), y = Math.max(-.30, Math.min(roof, A.y)); for (const p of put) if (Math.abs(p[0] - x) < gx && Math.abs(p[1] - y) < gy) y = p[1] - gy; // สองคนอยู่ทางเดียวกัน ป้ายต้องไม่ทับกัน
      const X = (x + 1) * W / 2, Y = (1 - y) * H / 2, s = q && (many || q.keep.some(([a, b, c]) => Math.hypot(X - a, Y - b) < c)) && (many ? this.spot((1 + Math.max(-.9, Math.min(.9, A.x))) * W / 2, (1 - A.y) * H / 2, taken, 42) : this.spot(X, Y, taken, 46)); if (s) { x = s[0] * 2 / W - 1; y = 1 - s[1] * 2 / H; } put.push([x, y]); taken.push([(x + 1) * W / 2, (1 - y) * H / 2]); // ป้ายต้องไม่ทับปุ่มหรือก้าน
      m.style.transform = `translate(${((x + 1) * 50).toFixed(1)}cqw,${((1 - y) * 50).toFixed(1)}cqh) translate(-50%,-50%)`; m.style.setProperty('--r', Math.atan2(A.x * cam.aspect, A.y).toFixed(2) + 'rad');
    };
    w.f.forEach((f, i) => { if (!i) return; const m = e[i - 1]; if (!m) return; A.set(seen[i].x, seen[i].y + (seen[i].h || 0) + 1, seen[i].z).project(cam); const off = playing && !f.out && f.st !== 'fall' && (out() || many && this.covered(A, w.f[0].out)) && !(many && w.phase === 'over');
      if (m.hidden === off) m.hidden = !off; if (!off) return; pin(m); const hot = this.threat(w, f) >= 0 ? '1' : '0'; if (m.dataset.hot !== hot) m.dataset.hot = hot; });
    // ของที่วางไว้ตั้งแต่เริ่ม: ไม่มีชิ้นไหนอยู่ในจอเลย ชี้ชิ้นใกล้เราให้หนึ่งป้าย   แนวตั้งเห็นไม่ทั้งลาน ไม่รู้ว่ามีของก็ไม่ได้เลือกว่าจะแย่งไหม
    const g = e[w.f.length - 1], me = seen[0], near = playing && !w.f[0].out ? (w.drop?.on || []).filter(o => o.n >= OLD && o.st === 'lie').sort((a, b) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z)) : [], see = o => A.set(o.x, .5, o.z).project(cam), show = near.length > 0 && near.every(o => (see(o), out()));
    if (g) { if (g.hidden === show) g.hidden = !show; if (show) { see(near[0]); pin(g); } }
  }
  /* ---------- ป้ายพลังของบอต ---------- */
  build(w, box, items) {
    box.innerHTML = w.f.slice(1).map((f, j) => { const i = j + 1; return `<div class="foe" id="fo${i}" style="--c:${WHO[i].color}"><p><i class="sh ${WHO[i].shape}"></i><span class="nm"></span></p><div class="bar" role="meter" aria-label="พลังของ${WHO[i].name}" aria-valuemin="0" aria-valuemax="100"><i><span class="lag"></span><span class="hp"></span></i></div><div class="gauge"><span></span></div><span class="wins" role="img"></span></div>`; }).join('');
    this.box = box; this.items = items; this.pins(w);
  }
  // ป้ายชี้ที่ขอบจอ   ฉากกว้างใช้ตอนสู้กันสองคนด้วย
  pins(w) {
    const e = document.getElementById('edges'); e.innerHTML = w.f.slice(1).map((_, j) => `<div class="edge" hidden style="--c:${WHO[j + 1].color}"><b></b><i class="sh ${WHO[j + 1].shape}"></i></div>`).join('') + '<div class="edge gift" hidden><b></b><svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M4 11h16v9H4zM3 7h18v4H3zM12 7v13M12 7C9 7 7 5 8 3.5s4 0 4 3.5c0-3.5 3-5 4-3.5S15 7 12 7" fill="#ffc526" stroke="#1d1226" stroke-width="2" stroke-linejoin="round"/></svg></div>'; this.edge = e;
  }
  hud(f, i, wins, put) {
    const e = this.box.children[i - 1], q = s => e.querySelector(s); if (!e) return;
    put('hp' + i, f.out ? 0 : f.hp, v => { q('.hp').style.width = q('.lag').style.width = v + '%'; q('.bar').setAttribute('aria-valuenow', v); });
    put('ul' + i, Math.round(f.ult), v => { q('.gauge span').style.width = v + '%'; q('.gauge').dataset.full = v >= 100 ? 1 : 0; });
    const sk = skinOf(f.item, i); put('it' + i, sk + f.out, () => { q('.nm').textContent = f.out ? 'ตกรอบ' : this.items[f.item].name + (sk === f.item ? '' : ' ✦'); e.dataset.out = f.out ? 1 : 0; });
    put('wn' + i, wins, v => { q('.wins').dataset.n = v; q('.wins').setAttribute('aria-label', `ชนะ ${v} ยก`); });
  }
}
const TALL = 18.5, SIDE = 22; // แนวตั้ง: กล้องถอยได้ไกลสุดเท่านี้ก่อนจะเริ่มเลือกคน
export const TILT = .56; // กล้องก้มกว่าตอนสู้สองคน คนยืนหน้าหลังกันจึงไม่บังกัน
