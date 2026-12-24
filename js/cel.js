// ลุคใหม่ (?look=new): งบความแรงของเอฟเฟกต์ กับรูปทรงแบบเซลอนิเมะ   ไม่เปิดลุคนี้ ไม่มีบรรทัดไหนในไฟล์นี้ทำงาน
// กติกา: หนึ่งจังหวะมีรูปหลักรูปเดียว อยู่หลังคนโดนเสมอ   เบา = ขีดเล็กขีดเดียว  กลาง = รูปหลักกับเศษไม่กี่ชิ้น  หนัก/สวน/อัลติ = เต็มชุด (เส้นความเร็ว จอขาวดำ)
// รูปทรง: ขอบคม ปลายเรียว สองสามสีแบน ขอบเข้มตัดกับพื้น   โผล่เต็มทันที ค้างสั้นๆ แล้วแตกเป็นเสี่ยงเร็วๆ
// เพิ่มของชิ้นใหม่เข้าลุคนี้ = เพิ่มหนึ่งบรรทัดใน STYLE
import * as T from '../vendor/three.module.min.js';
import { wears, FORMS } from './kits/forms.js';
const V = T.Vector3, col = h => new T.Color(h), rnd = (a, b) => a + Math.random() * (b - a);
// main = รูปหลักตอนโดน  a = สีสว่าง  b = สีหลัก  g = สีเศษ  trail = สีเส้นตามกำปั้น (ไม่มี = ไม่วาด ใช้รูปฟันของชิ้นนั้นเอง)
export const STYLE = {
  glove: { main: 'cel_burst', a: col('#f3e2ff'), b: col('#8a2cff'), g: col('#ffe14a'), trail: '#a55bff' },
  soul: { main: 'cel_cut', a: col('#fffdf2'), b: col('#ffd84a'), g: col('#fff0a6'), trail: '' },
};
// ร่างใหม่พกสไตล์มาเอง (ช่อง cel ในไฟล์ภาพของมัน) มี draw = วาดรูปหลักเอง ที่เหลือใช้งบเดียวกัน
const own = id => { const c = FORMS[id]?.cel; return c && (STYLE[id] = { ...c, a: col(c.a), b: col(c.b), g: col(c.g) }); };
const W = col('#ffffff'), CREAM = col('#fff4e0'), CLAY = col('#c08a7c'), PLUM = col('#1c0b2a');

// ทุกรูป: p = -1..1  t = 0..1  s = เลขสุ่ม  vA สว่าง  vB หลัก  ink เข้ม   a = ทึบ  c = สี
export const SHAPES = {
  // แฉกพุ่งไปทางที่ต่อย (+x) ปลายแหลมยาวไม่เท่ากัน   หลังค้างแล้วโคนหาย เหลือปลายปลิวเป็นเสี่ยง
  cel_burst: `vec2 q = p + vec2(.52, 0.); float rr = length(q), aa = atan(q.y, q.x), n = 13., u = (aa / 6.28318 + .5) * n, i = floor(u), f = abs(fract(u) - .5) * 2., fw = .5 + .5 * cos(aa), L = mix(.16, .42, hash(i + s)) + pow(fw, 2.2) * mix(.55, 1.05, hash(i * 1.7 + s * 3.)), R = mix(.13 + .12 * fw, L, pow(1. - f, 1.35)); float k2 = max(0., (t - .34) / .66), d0 = k2 * (1.1 + .5 * hash(i * 3.1 + s)), cut = d0 * L; R *= 1. - k2 * .12; float e = max(rr - R, cut - rr); a = sm(e); c = mix(ink, vB, sm(e + .035)); c = mix(c, vA, sm(max(rr - R * .74, cut * 1.15 - rr) + .02)); c = mix(c, vec3(1.), sm(max(rr - R * .46, cut * 1.3 - rr) + .02));`,
  // เสี้ยวพระจันทร์ฟันผ่าน มีร่องเล็บสองร่องที่หาง   แตกเป็นท่อนจากหางไปหัว
  cel_cut: `float k2 = max(0., (t - .36) / .64), seg = floor((an + 3.2) * 2.6), h = hash(seg + s); vec2 q = p - vec2(cos(an), sin(an)) * k2 * .12 * h; float l = length(q), o = l - .92, in_ = length(q - vec2(-.30, 0.)) - .84, th = -in_, gr = .016 - abs(l - .80), e = max(max(o, th + k2 * (.16 + .16 * h)), step(q.y, -.10) > .5 ? gr : -1.); a = sm(e); c = mix(ink, vB, sm(e + .028)); c = mix(c, vA, sm(max(e + .028, .80 - l)));`,
  // ฟันกวาดบนพื้นราบ: หัวหนา หางเรียว ร่องเล็บหนึ่งร่อง
  cel_arc: `float g = s < 0. ? -1. : 1., q = mod(g * an + abs(s) * 6.28318 + 12.56637, 6.28318), H = 3.7 * (1. - pow(1. - min(1., t / .26), 3.)), Z = 3.7 * smoothstep(.38, 1., t), u = clamp((q - Z) / max(.001, H - Z), 0., 1.), w = .44 * u * smoothstep(1., .86, u), y = .97 - r, on = step(Z, q) * step(q, H), e = max(-y, y - w); if (w > .14) e = max(e, .008 - abs(y - w * .72)); a = on * sm(e) * step(.012, w); c = mix(ink, vB, sm(e + .018)); c = mix(c, vA, sm(max(e + .018, y - w * .66)));`,
  // ขีดกระแทกเบา: ลิ่มสั้นห้าแฉกกางไปข้างหน้า
  cel_tick: `vec2 q = p + vec2(.25, 0.); float rr = length(q), aa = atan(q.y, q.x), st = 1.0472, i = floor(aa / st + .5), f = abs(aa - i * st), k2 = smoothstep(.35, 1., t), fw = .5 + .5 * cos(i * st), A = .10 + k2 * .85, B = (.48 + .70 * fw + .10 * hash(i + s)), x = clamp((rr - A) / max(.01, B - A), 0., 1.), w = .24 * (1. - k2 * .5) * smoothstep(0., .28, x) * (1. - x); float e = f * rr - w; a = sm(e) * step(A, rr) * step(rr, B) * step(.2, fw); c = mix(ink, vB, sm(e + .030)); c = mix(c, vec3(1.), sm(e + .075));`,
  // ฝุ่นแบน ก้นเรียบ สองสี ไม่มีเส้นขอบดำ หดหายเร็ว
  cel_puff: `float k2 = smoothstep(.30, 1., t), e = 9.; for (int i = 0; i < 4; i++) { float z = float(i), h = hash(z + s); e = min(e, length(p - vec2(-.52 + z * .33, -.30 + .34 * h * (1. - abs(z - 1.5) * .4) + k2 * .30)) - (.34 + .16 * h - abs(z - 1.5) * .06) * (1. - k2 * (.75 + .5 * h))); } e = max(e, -.52 - p.y); a = sm(e); c = mix(vB, vA, sm(e + .13 + p.x * .10 - p.y * .10));`,
  // พื้นมืดวูบใต้จังหวะโดน ขอบเป็นลิ่มแหลม ทำให้รูปหลักเด้งออกจากพื้น
  cel_shade: `float n = 18., u = (an / 6.28318 + .5) * n, i = floor(u), f = abs(fract(u) - .5) * 2., h = hash(i + s), R = mix(.40, .62 + .38 * h, 1. - f), k2 = smoothstep(.45, 1., t); a = sm(max(r - R, k2 * (.55 + .5 * h) - r)) * .42; c = vB;`,
  // เสี่ยงแหลม
  cel_bit: `float w = .42 * (1. - p.x) * step(-.86, p.x) * (1. - t * .6), e = abs(p.y - .12 * p.x) - w; a = sm(e) * step(p.x, .98); c = mix(ink, vA, sm(e + .13));`,
  // วงเหลี่ยมแตกเป็นท่อน (สวนได้ กันแตก)
  cel_ring: `float n = 9., u = (an / 6.28318 + .5) * n + s, i = floor(u), f = abs(fract(u) - .5) * 2., h = hash(i + s), k2 = smoothstep(.35, 1., t), w = mix(.16, .09, h) * max(0., 1. - f / max(.01, 1.02 - k2 * (.8 + .3 * h))), e = abs(r - .80 + .05 * h) - w + .02; a = sm(e); c = mix(ink, vB, sm(e + .022)); c = mix(c, vA, sm(e + .06));`,
};

export const TRAIL = `if (uK > 4.5) { float x = vU.x, yy = abs(vU.y - .5) * 2., n = max(.05, min(.86, uA)), w = 1. - x / n; w = w * (.55 + .45 * w); if (yy > w) discard; vec3 c = yy > w * .84 ? vec3(.12, .06, .14) : yy > w * .36 ? uC : vec3(1.); if (abs(uInk) > .5) c = vec3(yy > w * .5 ? 0. : 1.); gl_FragColor = vec4(c, 1.); return; }`;

const MOVED = { smoke: 'cel_puff', shard: 'cel_bit' };
export const cel = Base => class extends Base {
  constructor(...a) { super(...a); this.struck = {}; this.now = 0; this.hush = false; let v = 0; const F = this; Object.defineProperty(this.lines, 'v', { get: () => v, set(x) { if (!F.hush || x < v) v = x; } }); }
  // เรื่องที่กำลังวาดเป็นของใคร (main.js บอกก่อนทุกเหตุการณ์และทุกท่า) งบเริ่มนับใหม่ทุกครั้ง
  set from(e) { this.src = e?.type === 'gates' ? { ultra: 1 } : e; this.shapes = 0; this.bits = 0; this.style = this.styleFor(e); }
  styleAt(id) { const s = wears(id); return STYLE[s] || own(s); }
  styleFor(e) {
    if (!e || e.type === 'storm') return null;
    if (e.type === 'land' && e.id === undefined) { const f = this.crowd?.().find(q => Math.hypot(q.x - e.x, q.z - e.z) < .05); if (f) return this.styleFor({ ...e, id: f.id }); } // กระโดดลงพื้นเอง เหตุการณ์ไม่บอกว่าใคร
    if (e.type === 'rift' || e.type === 'fizz' || e.type === 'ballswap' || e.type === 'swap' || e.type === 'gates') return this.styleAt(e.id ?? e.a) || [0, 1, 2, 3, 4, 5, 6, 7].map(i => wears(i)).includes('glove') && STYLE.glove;
    const own = this.styleAt(e.id); if (own) return own; const s = this.struck[e.id]; return s && this.now - s.at < 1.6 && (e.type === 'land' || e.st === 'air') ? s.style : null; // คนที่เพิ่งโดนลุคใหม่ซัดปลิว ฝุ่นตอนตกพื้นก็ลุคใหม่
  }
  // ของที่โค้ดเดิมสั่งวาดเอง: ผ่านงบก่อน รูปใหญ่ได้รูปเดียว ของพื้นได้หนึ่ง เศษได้ไม่กี่ชิ้น
  add(o) {
    if (this.free || !this.style || o.k.startsWith('cel_')) return super.add(o);
    const full = this.src?.lv > 2 || this.src?.ultra, small = o.v || o.g || o.t < 0; if (o.t < 0 && !full) return;
    if (small) { if (this.bits++ >= (full ? 9 : 3)) return; return super.add({ ...o, k: MOVED[o.k] || o.k, life: (o.life || .3) * .6 }); }
    if (o.mode === 'ground') return super.add({ ...o, life: Math.min(o.life || .3, .34) });
    if (this.shapes++ >= (full ? 3 : 1)) return; super.add(o.pull > 0 ? { ...o, p: this.back(o.p, .55), pull: 0 } : o);
  }
  put(o) { this.free = true; this.add(o); this.free = false; }
  // จุดที่อยู่ลึกกว่าคนโดน มองจากกล้อง: รูปหลักไปอยู่ตรงนั้น ตัวคนจึงบังรูป ไม่ใช่รูปบังตัวคน
  back(p, k) { const c = this.cam.position; return p.clone().add(new V(p.x - c.x, 0, p.z - c.z).normalize().multiplyScalar(k)); }
  update(dt) { this.now += dt; super.update(dt); this.hush = false; }

  hit(e) {
    const y = e.move?.startsWith('dr_') ? null : this.styleAt(e.id); this.hush = false; this.pale = 1; if (!y) { const s = this.style; this.style = null; delete this.struck[e.to]; super.hit(e); this.style = s; return; }
    const lv = e.lv, up = e.react === 'launch', p = new V(e.x, e.y, e.z), d = up ? new V(e.dx * .6, .8, e.dz * .6).normalize() : new V(e.dx, .10, e.dz).normalize(), S = [0, .60, 1.22, 1.95, 2.5][lv], q = this.q;
    this.struck[e.to] = { at: this.now, style: y }; this.shapes = 1; this.hush = lv < 3; this.pale = [1, .6, .5, 1, 1][lv];
    if (lv > 1) for (const o of this.list) if (o.sw) o.t = Math.max(o.t, o.life * .72); // เส้นฟันส่งไม้ต่อให้รูปตอนโดน ไม่ซ้อนกันสองรูป
    this.put({ k: 'cel_tick', p: p.clone().addScaledVector(d, -.10), dir: d, mode: 'cone', w: lv > 1 ? .50 : S, h: lv > 1 ? .50 : S, life: lv > 1 ? .12 : .16, ca: y.a, cb: y.b, z: 10, pull: .75, fps: 30 }); if (lv < 2) return;
    this.put({ k: 'cel_shade', p: new V(e.x + e.dx * .2, .035, e.z + e.dz * .2), mode: 'ground', w: S * 1.05, h: S * 1.05, life: [0, 0, .16, .24, .30][lv], ca: PLUM, cb: PLUM, z: .5 });
    const cut = y.main === 'cel_cut' || !!y.draw, tilt = cut && !up ? new V(e.dx, this.side = -(this.side || .45), e.dz).normalize() : d, at = this.back(p, .62).addScaledVector(tilt, y.draw ? 0 : cut ? -S * .55 : S * .46); if (y.draw) { this.free = true; y.draw(this, e, p, new V(e.dx, 0, e.dz), S, lv, y.a); this.free = false; } else this.put({ k: y.main, p: at, dir: tilt, mode: 'cone', w: S * 1.05, h: S * (cut ? 1.12 : .92), life: [0, 0, .27, .36, .50][lv], ca: y.a, cb: y.b, z: 6, fps: 24 });
    if (cut && !y.draw && lv > 2) this.put({ k: 'soul_line', p, dir: new V(-d.z * .8, .7, d.x * .8).normalize(), w: S * .85, h: .035, life: .09, mode: 'along', ca: W, cb: PLUM, z: 9 });
    const n = Math.round([0, 0, 3, 8, 12][lv] * q); for (let i = 0; i < n; i++) { const v = d.clone().add(new V(rnd(-.6, .6), rnd(-.3, .7), rnd(-.6, .6))).normalize().multiplyScalar(rnd(7, 12) * (1 + lv * .12)); this.put({ k: lv < 3 || i % 2 ? 'cel_bit' : 'streak', p: at.clone(), v, drag: 6, w: lv < 3 || i % 2 ? rnd(.12, .20) : rnd(.22, .38), h: lv < 3 || i % 2 ? rnd(.06, .10) : .035, life: rnd(.16, .26) + lv * .02, mode: 'along', ca: i % 2 ? y.a : y.g, cb: y.b, z: 5 }); }
    if (lv > 2) this.put({ k: 'ring', p: new V(e.x, .045, e.z), mode: 'ground', w: .6, h: .6, w1: lv > 3 ? 4.6 : 3.4, h1: lv > 3 ? 4.6 : 3.4, life: .34, ca: W, cb: y.b, z: 1 });
    this.puffs(e.x + e.dx * .4, e.z + e.dz * .4, [0, 0, 2, 4, 6][lv], [0, 0, .30, .42, .52][lv], Math.atan2(e.dx, e.dz));
  }
  puffs(x, z, n, size, dir) { for (let i = 0; i < n; i++) { const a = dir === undefined ? i / n * 6.28 + rnd(0, .6) : dir + (i / Math.max(1, n - 1) - .5) * 1.7, k = rnd(.8, 1.2), s = Math.sin(a), c = Math.cos(a); this.put({ k: 'cel_puff', p: new V(x + s * .25, size * .50 * k, z + c * .25), v: new V(s * 3.2 * k, 0, c * 3.2 * k), drag: 7, w: size * .75 * k, h: size * .62 * k, w1: size * 1.15 * k, h1: size * .80 * k, life: rnd(.16, .25), ca: CREAM, cb: CLAY, z: 2, fps: 24 }); } }
  dust(x, z, n, sp, size, dir) { if (!this.style) return super.dust(x, z, n, sp, size, dir); this.puffs(x, z, Math.min(4, Math.max(1, Math.round(n * .35))), Math.min(.40, size * 1.3), dir); }
  land(e) {
    if (!this.style) return super.land(e); const f = Math.min(1, e.f / 13); this.puffs(e.x, e.z, f > .5 ? 4 : 2, .18 + f * .14);
    if (f > .5) { this.put({ k: 'ring', p: new V(e.x, .045, e.z), mode: 'ground', w: .5, h: .5, w1: 1 + f * 1.4, h1: 1 + f * 1.4, life: .22, ca: W, cb: CLAY, z: 1 }); this.crack(e.x, e.z, .5 + f * .8); }
  }
  smokeTrail(x, y, z) { if (!this.style) return super.smokeTrail(x, y, z); if (this.puffed = !this.puffed) return; this.put({ k: 'cel_puff', p: this.back(new V(x + rnd(-.1, .1), y + rnd(-.1, .1), z), .3), w: .16, h: .10, w1: .20, h1: .10, life: .13, ca: CREAM, cb: CLAY, z: 2, fps: 24 }); }
  gather(p, big, th, tint) { if (!this.style) return super.gather(p, big, th, tint); if (this.puffed = !this.puffed) return; const y = this.style, o = new V(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize(), l = rnd(.6, 1); this.put({ k: 'streak', p: p.clone().addScaledVector(o, l), v: o.clone().multiplyScalar(-l / .13), w: .24, h: .035, life: .12, mode: 'along', ca: y.a, cb: y.b, z: 7 }); }
  charge(p, A, B) { if (!this.style) return super.charge(p, A, B); this.put({ k: 'cross', p, w: 1.0, h: .7, life: .15, rot: .4, ca: W, cb: this.style.b, z: 10, pull: .5 }); }
  block(e) { const y = this.styleAt(e.id); if (!y) return super.block(e); const d = new V(-e.dx, .15, -e.dz).normalize(), p = new V(e.x, e.y, e.z); this.put({ k: 'cel_tick', p, dir: d, mode: 'cone', w: .36, h: .36, life: .13, ca: W, cb: y.b, z: 9, fps: 30 }); }
  // สวนได้ / กันแตก: วงเหลี่ยมแตกหลังตัว กับประกายเดียวตรงจุดปะทะ
  crash(e, good) { const y = this.styleAt(good ? e.to : e.id); if (!y || e.to === undefined) { const s = this.style; if (s && !this.free) { const p = new V(e.x, e.y, e.z); return this.put({ k: 'cel_ring', p: this.back(p, .5), w: .5, h: .5, w1: 1.0, h1: 1.0, life: .24, rot: rnd(0, 6), ca: s.a, cb: s.b, z: 6, fps: 24 }); } return super.crash(e, good); }
    const p = new V(e.x, e.y, e.z); this.put({ k: 'cel_ring', p: this.back(p, .7), w: .7, h: .7, w1: 1.45, h1: 1.45, life: .30, rot: rnd(0, 6), ca: W, cb: good ? y.b : CLAY, z: 6, fps: 24 }); this.put({ k: 'cross', p, w: 1.1, h: .7, life: .13, rot: .4, ca: W, cb: y.a, z: 10, pull: .6 }); this.put({ k: 'cel_shade', p: new V(e.x, .035, e.z), mode: 'ground', w: 1.6, h: 1.6, life: .2, ca: PLUM, cb: PLUM, z: .5 }); }
  // ฉีกมิติ: รอยแยกเดียวหลังตัว ไม่มีวงแก้วซ้อน
  rift(x, y, z, s = 1) { const q = this.style; if (!q) return super.rift(x, y, z, s); if (this.shapes++ > 1) return; const p = this.back(new V(x, y, z), .6); this.put({ k: 'rift', p, w: .42 * s, h: 1.1 * s, life: .26, rot: rnd(-.2, .2), ca: q.a, cb: q.b, z: 3, fps: 24 });
    for (let i = 0; i < 3; i++) this.put({ k: 'cel_bit', p, v: new V(rnd(-5, 5), rnd(0, 5), rnd(-5, 5)), drag: 4, w: .13, h: .08, life: .2, mode: 'along', ca: q.a, cb: q.b, z: 3 }); }
  // ลูกวาร์ป: ลูกแก้วลูกเดียว เงาวงบอกจุด เสี่ยงตามหลังนานๆ ชิ้น
  ball(s, r) {
    const q = this.styleAt(s.by) || STYLE.glove, p = new V(s.x, .62 + Math.abs(Math.sin(s.t * .16)) * .16, s.z), v = new V(s.dx, 0, s.dz).multiplyScalar(7.2), R = r * 1.9;
    this.put({ k: 'glass', p, v, w: R * 1.35, h: R * 1.35, life: .034, rot: s.t * .11, ca: q.a, cb: q.b, z: 7 }); if (s.t % 4 === 0) this.put({ k: 'ring', p: new V(s.x, .05, s.z), v, mode: 'ground', w: r * 2.2, h: r * 2.2, life: .08, ca: W, cb: q.b, z: 1 });
    if (s.t % 5 === 0) this.put({ k: 'cel_bit', p, v: new V(-s.dx * 3, rnd(.5, 1.6), -s.dz * 3), w: .2, h: .09, life: .22, mode: 'along', ca: q.a, cb: q.b, z: 4 });
  }
  drawTrail(i, pts, width, alpha, color, kind = 0) { const y = this.styleAt(i); if (y && pts) { if (!y.trail) return super.drawTrail(i, null); return super.drawTrail(i, pts, width * 1.15, alpha, y.trail, 5); } super.drawTrail(i, pts, width, alpha, color, kind); }
  // เส้นฟันของชิ้นที่มีรูปฟันเอง
  slash(p, R, face, dir, life = .24) { if (this.shapes++) return; const y = this.style || STYLE.soul; this.put({ k: 'cel_arc', p, mode: 'ground', rot: Math.PI / 2 - face, s: dir * .31, w: R, h: R, life, ca: y.a, cb: y.b, z: 6, sw: 1 }); }
  wall(p, R, face, s, life = .26) { if (this.shapes++) return; const y = this.style || STYLE.soul; this.put({ k: 'cel_arc', p: this.back(p, .3), n: new V(Math.cos(face), 0, -Math.sin(face)), mode: 'wall', s, w: R, h: R, life, ca: y.a, cb: y.b, z: 6, sw: 1 }); }
};
