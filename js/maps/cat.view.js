// ภาพแมวยักษ์กับจุดแดง: แมวทั้งตัวเป็นชิ้นเดียว ขยับทีละส่วนด้วยเมทริกซ์ จึงวาดแค่สองครั้ง (ผิวกับเส้นขอบ)
// ท่าของแมวอ่านจากความจำของฉากโดยตรง ไม่ได้จำจากเหตุการณ์ ย้อนเวลาออนไลน์แล้วอุ้งเท้าจึงไม่ค้างผิดที่
import * as T from '../../vendor/three.module.min.js'; import { Build } from '../rig.js'; import { INK, SHADE, LIGHT, shared } from '../look.js'; import { CAT, phaseOf, reach } from './cat.js'; import { LOOK } from '../style.js';
const C = (was, now) => LOOK ? now : was; // ของเดิม กับแบบใหม่ที่ไม่กะพริบ (?look=new)
const V3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, u) => a + (b - a) * u, ease = u => u * u * (3 - 2 * u), damp = (k, dt) => 1 - Math.exp(-k * dt);
const HEAD = 0, EAR = 1, EYE = 3, BODY = 5, TAIL = 6, PAW = 7, ARM = 9, PARTS = 11, FUR = '#7a68a8', DARK = '#33254a', CREAM = '#ffeed8', PINK = '#ff8fa3', TIP = '#5d4d88';

function shape() {
  const b = new Build(), ball = new T.SphereGeometry(1, 26, 18), small = new T.SphereGeometry(1, 14, 10), cone = new T.ConeGeometry(1, 1, 14), add = (bone, g, c, at, scale, rot) => b.add(g, c, { bone, at, scale, rot });
  add(HEAD, ball, FUR, [0, 0, 0], [3, 2.2, 2]); for (const s of [-1, 1]) {
    add(HEAD, small, DARK, [s * 1.44, .22, .95], [1.36, 1.06, .98], [0, s * .28, s * -.12]);        // หน้ากากโจร
    add(HEAD, cone, FUR, [s * 2.75, -.55, .2], [.55, 1.5, .5], [0, 0, s * -1.95]); add(HEAD, cone, FUR, [s * 2.55, -1.1, .3], [.5, 1.3, .5], [0, 0, s * -2.25]); // ขนแก้ม
    add(HEAD, small, CREAM, [s * .52, -.92, 1.62], [.78, .56, .55]); for (const k of [-1, 0, 1]) add(HEAD, new T.CylinderGeometry(.035, .012, 2.3, 5), '#fff8ec', [s * 2.25, -.85 + k * .2, 1.75], [1, 1, 1], [0, s * -.35, s * (1.5708 + k * .16)]); // หนวด
    add(EAR + (s > 0 ? 1 : 0), cone, FUR, [0, .8, 0], [1.05, 2.1, .62]); add(EAR + (s > 0 ? 1 : 0), cone, PINK, [0, .66, .26], [.62, 1.45, .42]);
    add(EYE + (s > 0 ? 1 : 0), ball, '#ffffff', [0, 0, 0], [1, 1, .62]);
  }
  add(EAR + 1, new T.TorusGeometry(.26, .075, 8, 18), '#ffc93c', [.72, .45, .3]);                       // ตุ้มหู ลูกน้องจอมโจร
  add(HEAD, small, PINK, [0, -.52, 2.08], [.34, .22, .2]); add(HEAD, cone, '#ffffff', [.36, -1.42, 1.98], [.13, .36, .12], [Math.PI, 0, 0]); // จมูก กับเขี้ยวข้างเดียว
  for (const k of [-1, 0, 1]) add(HEAD, small, DARK, [k * .55, 1.62 - Math.abs(k) * .1, 1.12], [.15, .52, .3], [-.75, 0, k * -.25]);
  add(BODY, ball, FUR, [0, 0, 0], [2.7, 2.2, 2.4]); for (const k of [-1, 0, 1]) add(BODY, small, DARK, [k * .9, 2.0 - Math.abs(k) * .16, .5], [.22, .3, 1.1]);
  const curve = new T.CatmullRomCurve3([V3(0, 0, 0), V3(.3, 1.5, -.2), V3(-.35, 3, 0), V3(.5, 4.3, .1), V3(1.3, 4.7, .1)]); add(TAIL, new T.TubeGeometry(curve, 24, .42, 10), FUR); add(TAIL, small, DARK, [1.3, 4.7, .1], [.62, .5, .5]);
  for (const i of [0, 1]) {
    add(PAW + i, ball, FUR, [0, .72, 0], [1.42, .84, 1.36]); for (const [x, z] of [[-1.05, .8], [-.38, 1.22], [.38, 1.22], [1.05, .8]]) { add(PAW + i, small, CREAM, [x, .55, z], [.5, .56, .58]); add(PAW + i, small, PINK, [x, .13, z + .12], [.27, .16, .27]); }
    add(PAW + i, small, PINK, [0, .12, -.12], [.72, .18, .52]); add(ARM + i, new T.CylinderGeometry(1.15, .92, 1, 16, 1, true), FUR, [0, 0, -.5], [1, 1, 1], [-Math.PI / 2, 0, 0]);
  }
  return b.done();
}
const VERT = `attribute vec3 color, sn; attribute float bone; uniform mat4 uP[${PARTS}];`;
// ช่องมองทะลุ: อุ้งเท้ากับแขนเจาะเป็นช่องตรงตัวเราและตรงปุ่มบนจอ   uH = แกนของช่อง (หน่วยเป็นความสูงจอ)  uHr = รัศมี กับไกลสุดกี่เมตรที่ยังเจาะ
const HOLES = 4, HOLE = `uniform vec4 uH[${HOLES}]; uniform vec2 uHr[${HOLES}]; float hole(vec3 W, float B, vec2 R){ float k = 1.; if (B < ${PAW}. - .5) return k; vec2 p = gl_FragCoord.xy / R.y; float D = length(W - cameraPosition); for (int i = 0; i < ${HOLES}; i++) { vec4 s = uH[i]; if (uHr[i].x <= 0. || D > uHr[i].y) continue; vec2 d = s.zw - s.xy; k = min(k, length(p - s.xy - d * clamp(dot(p - s.xy, d) / max(dot(d, d), 1e-6), 0., 1.)) - uHr[i].x); } return k; }`;
export class View {
  constructor(V) {
    Object.assign(this, { V, lift: .45, back: 1.1, P: Array.from({ length: PARTS }, () => new T.Matrix4()), eye: [new T.Vector4(0, 0, .2, 1), new T.Vector4(0, 0, .2, 1)], ang: 0, dots: [], hits: [], joy: 0, huh: 0, low: 0, sway: 0, look: V3(), R: 8.6 });
    const g = shape(), u = { ...shared, uP: { value: this.P }, uE: { value: this.eye }, uH: { value: this.hole = Array.from({ length: HOLES }, () => new T.Vector4()) }, uHr: { value: this.wide = Array.from({ length: HOLES }, () => new T.Vector2()) } }, mesh = (vs, fs, o = {}) => { const m = new T.Mesh(g, new T.ShaderMaterial({ vertexShader: vs, fragmentShader: `precision highp float; uniform float uInk; ${INK}${SHADE}${fs}`, uniforms: u, ...o })); m.frustumCulled = false; V.scene.add(m); return m; };
    this.body = [mesh(`${VERT} varying vec3 vN, vC, vW, vL; varying float vB; void main(){ mat4 M = uP[int(bone + .5)]; vC = color; vB = bone; vL = position; vec4 q = M * vec4(position, 1.); vW = q.xyz; vN = mat3(M) * normal; gl_Position = projectionMatrix * viewMatrix * q; }`,
      `uniform vec4 uE[2]; varying vec3 vN, vC, vW, vL; varying float vB; ${HOLE} void main(){ float cut = hole(vW, vB, uRes); if (cut < 0.) discard; vec3 N = normalize(vN), V = normalize(cameraPosition - vW); float d = dot(N, ${LIGHT}), rim = 1. - max(dot(N, V), 0.); vec3 c = vC; bool eye = abs(vB - ${EYE}.5) < .75; float ink = -1.;
      if (eye) { // ตา: ม่านตาเป็นขีดแล้วกลมโตเมื่อจ้องเหยื่อ   ปิดตายิ้มเมื่อตบโดน
        vec4 E = vB < ${EYE}.5 ? uE[0] : uE[1]; vec2 p = vL.xy, q = p - E.xy; float e = fwidth(p.x) + fwidth(p.y), r = length(p);
        c = mix(vec3(.62, .95, .32), vec3(1., .88, .25), smoothstep(-.7, .5, p.y)); c = mix(c, vec3(.95, .60, .12), smoothstep(.72, .98, r));
        float w = abs(q.x) / E.z, h = abs(q.y) / mix(.80, .66, E.z), pup = smoothstep(1. + e * 2., 1. - e * 2., length(vec2(pow(w, 1.35), h))); c = mix(c, vec3(.07, .04, .12), pup);
        c = mix(c, vec3(1.), smoothstep(.17 + e, .17, length(q - vec2(-.24, .30)))); c = mix(c, vec3(1.), smoothstep(.085 + e, .085, length(q - vec2(.22, -.22)))); ink = pup;
        float lid = mix(-.05, 1.05, E.w) - p.x * p.x * .25, shut = step(E.w, .12); if (p.y > lid || shut > .5) { c = vec3(.20, .145, .29); ink = 1.; } if (shut > .5 && abs(p.y + .62 * p.x * p.x - .24) < .13) { c = vec3(1., .88, .25); ink = 0.; } d = .5; rim = 0.; }
      if (abs(uInk) > .5) { float k = inkWorld(), b = ink >= 0. ? 1. - ink : step(.1, d); vec3 bg = vec3(uInk > 0. ? 1. : 0.); gl_FragColor = vec4(mix(abs(bg - .78 * (1. - b)), 1. - bg, k), 1.); return; }
      gl_FragColor = vec4(cut < .007 ? vec3(.12, .07, .17) : eye ? c : mood(toon(c, d, rim * .85, vW.y), .7), 1.); }`),
    mesh(`${VERT} uniform vec2 uRes; varying vec3 vW; varying float vB; void main(){ mat4 M = uP[int(bone + .5)]; vec4 q = M * vec4(position, 1.); vW = q.xyz; vB = bone; vec4 p = projectionMatrix * viewMatrix * q; vec2 d = (projectionMatrix * viewMatrix * vec4(mat3(M) * sn, 0.)).xy; p.xy += normalize(d + 1e-5) * 3.2 / uRes * 2. * min(p.w, 16.); gl_Position = p; }`, `varying vec3 vW; varying float vB; ${HOLE} void main(){ if (hole(vW, vB, uRes) < 0.) discard; gl_FragColor = vec4(uInk < -.5 ? vec3(1.) : vec3(.12, .07, .17), 1.); }`, { side: T.BackSide })];
    this.marks = []; this.show(true);
  }
  // เครื่องหมายของจุดหนึ่งจุด: บนพื้น (วงตบกับรอยอุ้งเท้า) บนอก และป้ายเหนือหัว
  mark(i) {
    if (this.marks[i]) return this.marks[i]; const { zones: Z } = this.V, PRINT = 'float print_(vec2 p){ float d = length((p + vec2(0., .22)) / vec2(.52, .40)) - 1.; for (int i = 0; i < 4; i++) { float x = float(i) - 1.5; d = min(d, length((p - vec2(x * .40, .52 - x * x * .16)) / vec2(.185, .25)) - 1.); } return d; }';
    const floor = Z.add(new T.PlaneGeometry(5, 5).rotateX(-Math.PI / 2), Z.PLAIN, `varying vec2 vU; uniform vec3 uA; ${PRINT} void main(){ if (abs(uInk) > .5) discard; vec2 p = (vU * 2. - 1.) * 2.5; float r = length(p), a = atan(p.x, p.y) / 6.28318 + .5, e = fwidth(r) * 1.5, ph = uA.x, t = uA.y, R = ${CAT.r.toFixed(2)};
      float dash = step(.35, fract(a * 20. + uTime * (ph > .5 ? .9 : .15))), wid = ph > 1.5 ? .10 : ph > .5 ? .075 : .03, ring = smoothstep(wid + e, wid, abs(r - R + wid)) * (ph > 1.5 ? 1. : dash) * step(a, ph > .5 ? 1. : t) * (ph > .5 ? 1. : .55);
      float red = smoothstep(.17 + e, .17, r) * uA.z, pulse = fract(uTime * (ph > .5 ? 3. : 1.1)), wave = smoothstep(.05 + e, .05, abs(r - .2 - pulse * .7)) * (1. - pulse) * uA.z;
      float sh = ph > 1.5 ? smoothstep(.06, -.06, print_(p / R / mix(.35, 1.02, uK))) * mix(.25, .72, uK) : 0.; vec4 c = vec4(.13, .05, .2, sh); c = mix(c, vec4(1., .13, .22, 1.), max(ring, wave * .9)); if (ph > 1.5) c = mix(c, vec4(1., .95, .8, 1.), ring * ${C('step(.5, fract(uTime * 4.))', 'step(abs(r - R + .05), .05)')}); c = mix(c, vec4(1., .13, .22, 1.), red); c = mix(c, vec4(1.), smoothstep(.07 + e, .07, r) * uA.z); if (c.a < .02) discard; gl_FragColor = c; }`); floor.renderOrder = 1; floor.position.y = .035;
    const spot = Z.add(new T.PlaneGeometry(.95, .95), Z.PLAIN, `varying vec2 vU; void main(){ if (abs(uInk) > .5) discard; vec2 p = vU * 2. - 1.; float r = length(p), a = atan(p.y, p.x), s = .28 + .10 * step(.5, fract(a / 6.28318 * 8. + uTime * 2.)); float k = smoothstep(.30, .26, r), g = smoothstep(.95, .2, r) * .55 + smoothstep(s + .12, s, r) * .4; gl_FragColor = vec4(mix(vec3(1., .10, .20), vec3(1., .93, .9), smoothstep(.17, .10, r)), max(k, g)); }`, { depthTest: false }); spot.renderOrder = 7;
    const badge = Z.add(new T.PlaneGeometry(1.05, 1.05), Z.PLAIN, `varying vec2 vU; uniform vec3 uA; ${PRINT} void main(){ if (abs(uInk) > .5) discard; vec2 p = (vU * 2. - 1.) * 1.12; float r = length(p), e = fwidth(r) * 1.4, a = atan(p.x, p.y) / 6.28318 + .5; if (p.y < -.7 && abs(p.x) < (p.y + 1.1) * .7) { gl_FragColor = vec4(.12, .06, .17, 1.); return; } if (r > 1.) discard; float hot = uA.x > .5 ? ${C('step(.5, fract(uTime * 4.))', '1.')} : 0.;
      vec3 c = vec3(.12, .06, .17); if (r < .90) c = a < uA.y ? vec3(1., .13, .22) : vec3(1., .93, .84); if (r < .70) c = mix(vec3(1., .93, .84), vec3(1., .80, .2), hot); c = mix(c, vec3(.12, .06, .17), smoothstep(.05, -.05, print_(p / .60))); gl_FragColor = vec4(c, 1.); }`, { depthTest: false }); badge.renderOrder = 9;
    return this.marks[i] = { floor, spot, badge };
  }
  show(on) { for (const m of this.body) m.visible = on; if (!on) for (const m of this.marks) for (const k in m) m[k].visible = false; if (!on) this.dots = []; }
  on(e, w) {
    const { V } = this, s = V.snd, rdy = s.ready();
    if (e.type === 'cat.pass') { const f = w.f[e.to]; if (rdy) { s.tone(1500, 3100, .06, .22, { type: 'square', dirty: false }); s.tone(3100, 2200, .09, .16, { at: .06, type: 'square', dirty: false, wet: .4 }); } const m = this.mid || f, k = e.to ? 1 : .5; V.tag({ x: m.x + (f.x - m.x) * k, y: 1.9, z: m.z + (f.z - m.z) * k }, e.to ? 'จุดแดงไปแล้ว!' : 'อยู่ที่เรา! ตีใครก็ได้', e.to ? 1 : 0); if (!e.to) V.buzz(30); }
    if (e.type === 'cat.wig' && rdy) { for (let i = 0; i < 9; i++) s.noise(500 + i * 40, 260, .07, .22 + i * .02, { at: i * .105, q: 1.4, type: 'lowpass' }); for (let i = 0; i < 22; i++) s.tone(62 + i * 1.5, 50, .035, .20, { at: i * .044, type: 'sawtooth', dirty: false }); }
    if (e.type === 'cat.aim' && rdy) { s.tone(430, 980, .20, .30, { type: 'triangle', dirty: false, a: .04, wet: .3 }); s.tone(860, 1900, .18, .08, { type: 'sawtooth', dirty: false, a: .04 }); s.tone(980, 640, .20, .22, { at: .2, type: 'triangle', dirty: false, wet: .3 }); }
    if (e.type === 'cat.drop' && rdy) s.tone(2600, 900, .16, .2, { type: 'square', dirty: false, wet: .5 });
    if (e.type === 'cat.paw') { if (rdy) { s.bass(1.2); s.noise(420, 90, .3, .9, { type: 'lowpass', wet: .3 }); if (e.hit) { s.tone(620, 1500, .10, .3, { at: .05, type: 'square', dirty: false }); s.tone(1500, 520, .16, .26, { at: .15, type: 'square', dirty: false }); } else s.tone(700, 560, .22, .2, { at: .35, type: 'triangle', dirty: false, a: .05 }); }
      V.shake(e.hit ? .7 : .4); V.fx.pulse(e.x, e.z, e.r, true); for (let i = 0; i < 8; i++) { const a = i * .785; V.fx.dust(e.x + Math.sin(a) * e.r * .85, e.z + Math.cos(a) * e.r * .85, 2, 3, .28); } if (e.hit) { this.joy = 1.1; V.tag({ x: e.x, y: 2.2, z: e.z }, 'แปะ!', 1); } else this.huh = 1.4; }
  }
  // เวลากับปุ่มหยุดอยู่กลางจอด้านบน แมวจึงโผล่เยื้องซ้ายพอให้ตาทั้งสองข้างพ้นปุ่ม: ลากเส้นจากกล้องผ่านจุดนั้นบนจอ ไปตัดวงที่แมวเดินอยู่รอบเกาะ
  seat(cam, view, D, dt) {
    const F = innerHeight / (2 * Math.tan(cam.fov * Math.PI / 360)), b = this.rects().stop, gap = (b ? b.width / 2 + 10 : 0) / F, { x, z } = cam.position; let t = D + 8, az = 0; for (let i = 0; i < 3; i++) { const h = view + Math.atan(gap + 4.2 / t), ux = Math.sin(h), uz = Math.cos(h), k = x * ux + z * uz; t = -k + Math.sqrt(Math.max(1, k * k - x * x - z * z + D * D)); az = Math.atan2(x + ux * t, z + uz * t); }
    this.az = this.az === undefined ? az : this.az + Math.atan2(Math.sin(az - this.az), Math.cos(az - this.az)) * damp(3, dt); return this.az;
  }
  rects() { if (this.box && (this.tick = (this.tick + 1) % 30)) return this.box; this.tick = 0; const get = id => { const r = document.getElementById(id)?.getBoundingClientRect(); return r?.width ? r : null; }; return this.box = { stop: get('open'), pads: ['skill', 'guard', 'ult'].map(get) }; }
  peek(cam, w, seen) {
    const H = innerHeight, me = seen[0], v = this.v ||= V3(), f = 1 / (2 * Math.tan(cam.fov * Math.PI / 360)); cam.updateMatrixWorld(); const at = y => { v.set(me.x, me.y + y, me.z).project(cam); return [(v.x + 1) / 2 * cam.aspect, (v.y + 1) / 2]; };
    if (me && !w.f[0].out) { const d = Math.hypot(me.x - cam.position.x, me.y + 1 - cam.position.y, me.z - cam.position.z); this.hole[0].set(...at(.3), ...at(1.5)); this.wide[0].set(.85 * f / d, d + 2.4); } else this.wide[0].x = 0;
    this.rects().pads.forEach((r, i) => { if (!r) { this.wide[i + 1].x = 0; return; } const x = (r.left + r.width / 2) / H, y = 1 - (r.top + r.height / 2) / H; this.hole[i + 1].set(x, y, x, y); this.wide[i + 1].set((r.width / 2 + 7) / H, 1e6); });
  }
  update(w, prev, a, time, dt, seen, C) { this.mid = C.at; // ป้ายของเราเขยิบเข้ากลางจอ ไม่ให้ไปอยู่ใต้ปุ่ม
   
    const cam = this.V.cam, dots = w.mem?.dots || [], P = this.P, tmp = this.tmp ||= { p: V3(), q: new T.Quaternion(), e: new T.Euler(), s: V3(), m: new T.Matrix4() }; this.R += (w.R - this.R) * damp(2, dt); this.joy = Math.max(0, this.joy - dt); this.huh = Math.max(0, this.huh - dt);
    // แมวเดินอ้อมหลังเกาะให้อยู่ตรงข้ามกล้องเสมอ
    const want = Math.atan2(C.at.x - cam.position.x, C.at.z - cam.position.z); this.ang += Math.atan2(Math.sin(want - this.ang), Math.cos(want - this.ang)) * (this.on1 ? damp(3, dt) : 1); this.on1 = 1;
    const D = this.R + 4.7, az = this.seat(cam, want, D, dt), face = this.ang + Math.PI + Math.atan2(Math.sin(az - this.ang), Math.cos(az - this.ang)) * .5, sn = Math.sin(face), cs = Math.cos(face), bx = Math.sin(az) * D, bz = Math.cos(az) * D; this.peek(cam, w, seen); // หน้าแมวหันมาหาเรา
    const toLocal = (x, z) => { const X = x - bx, Z = z - bz; return [X * cs - Z * sn, X * sn + Z * cs]; }, set = (i, x, y, z, rx = 0, ry = 0, rz = 0, s = 1, sx = s, sy = s, sz = s) => { tmp.p.set(bx + x * cs + z * sn, y, bz - x * sn + z * cs); tmp.q.setFromEuler(tmp.e.set(rx, ry, rz, 'YXZ')); tmp.m.compose(tmp.p, tmp.q2 ||= new T.Quaternion(), tmp.s.set(1, 1, 1)); tmp.q2.setFromAxisAngle(tmp.up ||= V3(0, 1, 0), face).multiply(tmp.q); P[i].compose(tmp.p, tmp.q2, tmp.s.set(sx, sy, sz)); };
    // จุดไหลจากคนหนึ่งไปอีกคนเร็วๆ ตาแมวกวาดตามทัน
    let wig = 0, tense = 0, near = null, nl = 1e9; const N = dots.length; dots.forEach((d, i) => { const o = this.dots[i] ||= { x: d.x, z: d.z }, h = w.f[d.by], ph = phaseOf(d), at = h && ph < 2 ? seen[d.by] : d, k = damp(ph > 1 ? 40 : 22, dt); o.x += (at.x - o.x) * k; o.z += (at.z - o.z) * k; const T_ = d.t + a - 1, left = d.len - T_; o.big = reach(d, w.R) / CAT.r; o.ph = ph; o.t = T_; o.left = left; if (ph) wig = Math.max(wig, ph === 1 ? clamp((CAT.wig + CAT.aim - left) / 14) : clamp(1 - (CAT.aim - left) / 10)); tense = Math.max(tense, clamp(1 - (left - CAT.aim - CAT.wig) / 200)); if (left < nl) { nl = left; near = o; } });
    const fun = this.joy > .25 ? 1 : 0, low = this.low += ((wig ? .75 : 0) - this.low) * damp(9, dt), S = 1.5, aimAt = near || { x: 0, z: 0 }, [lx, lz] = toLocal(aimAt.x, aimAt.z), yaw = Math.atan2(lx, Math.max(3, lz)), hy = (this.up = (this.up ?? 1.6) + ((this.joy > 0 ? 1.5 : this.huh > 0 ? 1 : w.phase === 'fight' ? .45 : 1.6) - (this.up ?? 1.6)) * damp(6, dt)) - low * .3 + Math.sin(time * 1.7) * .07 + (this.joy > 0 ? Math.abs(Math.sin(this.joy * 14)) * .25 : 0);
    this.look.x += (clamp(yaw, -.7, .7) * .55 - this.look.x) * damp(7, dt); const tilt = this.huh > 0 ? Math.sin(clamp(this.huh / 1.4) * Math.PI) * .30 : this.look.x * .18, shove = Math.sin(time * 26) * wig;
    set(HEAD, this.look.x * 1.2 + shove * .2, hy, 0, .10 + low * .12, this.look.x, shove * .05 - tilt, S);
    const on = (i, x, y, z, rx, ry, rz, sx, sy = sx, sz = sx) => { tmp.m2 ||= new T.Matrix4(); tmp.m2.compose(tmp.p.set(x, y, z), tmp.q.setFromEuler(tmp.e.set(rx, ry, rz, 'YXZ')), tmp.s.set(sx, sy, sz)); P[i].multiplyMatrices(P[HEAD], tmp.m2); };
    for (const s of [-1, 1]) { const i = s > 0 ? 1 : 0, flat = wig * .75 + (this.huh > 0 && s > 0 ? .7 : 0), tw = Math.max(0, Math.sin(time * 1.3 + i * 2.1) - .96) * 6; on(EAR + i, s * 1.75, 1.35 - flat * .15, -.1, -.1 - flat * .3, s * -.25, s * (-.22 - flat * .75 + tw), 1);
      on(EYE + i, s * 1.42, .24, 1.56, -.08, s * .26, 0, .86); const o = this.dots[N > 1 ? i : 0] || aimAt, [ex, ez] = toLocal(o.x, o.z), E = this.eye[i], hx = ex - s * 2.1, blink = Math.sin(time * .9) > .992 ? .1 : 1;
      E.x += (clamp(hx / Math.max(4, ez) * 1.1 - this.look.x * .9, -.42, .42) - E.x) * damp(26, dt); E.y += (clamp(-.10 - (6 - ez) * -.028, -.34, .2) - E.y) * damp(20, dt); E.z += (lerp(.17, .60, Math.max(wig, tense * .55)) - E.z) * damp(9, dt); E.w = fun ? 0 : Math.max(.13, lerp(.74, 1.1, Math.max(wig, tense)) * blink); }
    const sw = Math.sin(time * 21) * wig; this.sway += (sw - this.sway) * damp(40, dt); set(BODY, this.look.x * -1.2 + this.sway * 1.5, .6 + low * 3.2, -6.2, 0, this.sway * .18, this.sway * -.16, S); set(TAIL, this.look.x * -.6 + 6.9, -5.6 + low * .8, -2.4, 0, 0, (this.tw = (this.tw || 0) + (Math.sin(time * (wig ? 12 : 2.2)) * (.16 + wig * .22) - .1 - (this.tw || 0)) * damp(18, dt)), S, S, S * 1.6); // หางโผล่ข้างตัว ส่ายแรงตอนจะตะครุบ
    // อุ้งเท้า: เกาะขอบเกาะอยู่ -> ยกขึ้นเหนือจุด -> ฟาด -> ค้างให้ดู -> ยกกลับ
    for (const i of [0, 1]) {
      const s = i ? 1 : -1, home = [s * 5.1 + this.look.x * .5, -.25 - low * .1 + Math.sin(time * 1.7 + i) * .04 + wig * Math.max(0, Math.sin(time * 20 + i * Math.PI)) * .45, 3.1]; let [x, y, z] = home, sq = 1, rx = 0, g = 1.35;
      dots.forEach((d, j) => { const o = this.dots[j]; if (N > 1 ? j !== i : false) return; if (o.ph === 2) { if (!o.aim) { const [X] = toLocal(d.x, d.z); o.aim = 1; o.side = N > 1 ? j : X > 0 ? 1 : 0; } o.hx = d.x; o.hz = d.z; } else if (o.t > 45) o.aim = 0; if (!o.aim || o.side !== i) return;
        if (o.ph === 2) o.g = o.big; const [X, Z] = toLocal(o.hx, o.hz); if (o.ph === 2) { const u = CAT.aim - o.left, up = ease(clamp(u / 13)), dn = clamp((u - CAT.aim + 7) / 7); x = lerp(x, X, up); z = lerp(z, Z, up); y = lerp(y, 4.1 + Math.sin(time * 50) * .06, up) * (1 - dn * dn); rx = -.55 * up * (1 - dn); g = lerp(g, o.g, up); // อุ้งเท้าตอนลงพื้นกว้างเท่าวงตบจริง
          }
        else { const u = clamp((o.t - 5) / 18), k = ease(u); x = lerp(X, x, k); z = lerp(Z, z, k); y = lerp(0, y, k) + Math.sin(u * Math.PI) * 3.2; sq = 1 - .28 * clamp(1 - o.t / 7); g = lerp(o.g || 1, g, k); } });
      set(PAW + i, x, y, z, rx, 0, 0, g, g * (2 - sq), g * sq, g * (2 - sq)); // แขนยืดจากไหล่ถึงอุ้งเท้า
      const p0 = tmp.a ||= V3(), p1 = tmp.b ||= V3(), loc = (v, X, Y, Z) => v.set(bx + X * cs + Z * sn, Y, bz - X * sn + Z * cs); loc(p0, x, y + .95, z - .5); loc(p1, s * 3.8, .1 + Math.max(0, y) * .35, -1.6); const dir = p0.clone().sub(p1), l = dir.length(); tmp.q.setFromUnitVectors(tmp.f ||= V3(0, 0, 1), dir.normalize()); P[ARM + i].compose(p0, tmp.q, tmp.s.set(1, 1, l));
    }
    for (let i = 0; i < Math.max(this.marks.length, N); i++) { const m = this.mark(i), d = dots[i], on = !!d && w.phase !== 'over', o = this.dots[i], h = on && w.f[d.by], own = !!h && o.ph < 2; m.floor.visible = on; m.spot.visible = m.badge.visible = own && !h.out; if (!on) continue;
      m.floor.position.x = o.x; m.floor.position.z = o.z; m.floor.u.uA.value.set(o.ph, clamp(1 - (o.left - CAT.aim) / (d.len - CAT.aim)), own ? .0 : 1); m.floor.u.uK.value = o.ph === 2 ? ease(clamp((CAT.aim - o.left) / CAT.aim)) : 0; m.floor.rotation.y = face; m.floor.scale.setScalar(o.big); if (!own) continue; const p = seen[d.by], q = cam.quaternion, hop = o.ph ? Math.abs(Math.sin(time * 16)) * .16 : Math.sin(time * 4) * .04;
      m.spot.position.set(p.x + Math.sin(time * 31) * .03, p.y + 1.02 + Math.sin(time * 23) * .03, p.z); m.spot.quaternion.copy(q); const far = Math.hypot(p.x - cam.position.x, p.y - cam.position.y, p.z - cam.position.z); m.badge.position.set(p.x, p.y + 2.62 + hop, p.z).project(cam); m.badge.position.y = Math.min(m.badge.position.y, .36); m.badge.position.unproject(cam); m.badge.scale.setScalar(clamp(far / 13, .55, 1.15)); // ไม่ลอยไปซ่อนหลังแถบเลือด
      m.badge.quaternion.copy(q); m.badge.u.uA.value.set(o.ph, clamp((o.left - CAT.aim) / (d.len - CAT.aim)), 0); }
  }
}
