// เอฟเฟกต์: ประกาย เส้นพุ่ง ควัน คลื่น รอยแตก วาดด้วยสูตรทั้งหมด แต่ละครั้งสุ่มรูปใหม่จึงไม่ซ้ำ
import * as T from '../vendor/three.module.min.js';
import { INK, shared } from './look.js'; import { SKINS, moveView } from './kits/forms.js'; import { MOVES } from './moves.js'; import { LOOK } from './style.js'; import { cel, SHAPES, TRAIL } from './cel.js';

const MAX = 560, K = { star: 0, streak: 1, smoke: 2, ring: 3, crack: 4, shard: 5, cross: 6, glass: 7, brush: 8, rift: 9, eq: 10, frame: 11, iris: 12, photo: 13 };
// ของรุ่นใหม่เพิ่มรูปอนุภาคของตัวเองได้ เขียนเป็น GLSL ที่ตั้งค่า a (ทึบ) กับ c (สี)
for (const id in SKINS) SKINS[id].tint = SKINS[id].colors.map(c => new T.Color(c));
// แตกครึ่งไปเรื่อยๆ ห้ามต่อ else if ยาว: เบราว์เซอร์จำกัดความซ้อน ของเยอะแล้วเอฟเฟกต์ทั้งเกมหาย ("Expression too complex")
const OWN = []; for (const id in SKINS) for (const [n, src] of Object.entries(SKINS[id].particles || {})) { K[n] = Object.keys(K).length; OWN.push([K[n], src]); }
if (LOOK) for (const [n, src] of Object.entries(SHAPES)) { K[n] = Object.keys(K).length; OWN.push([K[n], src]); }
export const halve = l => { if (l.length < 2) return l[0]?.[1] || ''; const m = l.length >> 1; return `if (k < ${l[m][0] - 1}.5) { ${halve(l.slice(0, m))} } else { ${halve(l.slice(m))} }`; };
const EXTRA = OWN.length ? `if (k > ${OWN[0][0] - 1}.5) { ${halve(OWN)} } else ` : '';
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const V = T.Vector3, t1 = new V(), t2 = new V(), t3 = new V(), UP = new V(0, 1, 0);
const outQ = u => 1 - (1 - u) ** 4;

const VS = `
attribute vec3 aP, aR, aU, aA, aB; attribute vec4 aT; varying vec2 vQ; flat varying vec3 vA, vB; flat varying vec4 vT;
void main(){ vQ = position.xy; vA = aA; vB = aB; vT = aT; gl_Position = projectionMatrix * viewMatrix * vec4(aP + aR * position.x + aU * position.y, 1.); }`;
export const FS = `
precision highp float; uniform float uInk; ${INK}
varying vec2 vQ; flat varying vec3 vA, vB; flat varying vec4 vT;
float sm(float d){ float a = fwidth(d) * .9; return smoothstep(a, -a, d); }
void main(){
  float k = vT.x, t = vT.y, s = vT.z, al = vT.w; vec2 p = vQ; float r = length(p), an = atan(p.y, p.x);
  vec3 ink = vec3(.12, .06, .14), c = vA; float a = 0.;
  ${EXTRA}if (k < .5) {                       // ดาวกระแทก
    float n = 11. + floor(hash(s) * 6.), q = (an / 6.28318 + .5) * n, i = floor(q), f = abs(fract(q) - .5) * 2.;
    float L = mix(.42, 1., pow(hash(i + s * 9.), 1.6)); L = mix(L, 1., step(.86, hash(i * 2.3 + s)));
    float R = mix(.30, L, pow(1. - f, 1.7)), hole = smoothstep(.25, 1., t) * 1.02;
    float w = noise(vec2(an * 3., r * 5. + s * 7.)) * .16;
    a = sm(r - R) * sm(hole - r - w);
    c = mix(vB, vA, sm(r - R * .72)); c = mix(c, vec3(1., 1., .95), sm(r - R * .46)); c = mix(ink, c, sm(r - R * .90 + .012));
  } else if (k < 1.5) {               // เส้นพุ่ง หัวหนา หางเรียว
    float x = p.x * .5 + .5, w = pow(x, .7) * smoothstep(1., .93, x);
    a = sm(abs(p.y) - w * .95); c = mix(vB, vA, smoothstep(.15, .6, x)); c = mix(c, vec3(1.), sm(abs(p.y) - w * .42));
  } else if (k < 2.5) {               // ควันแบบการ์ตูน
    float n = noise(p * 2.3 + s * 11.) * .30 + noise(p * 5. + s * 3.) * .12, R = .78 + n * .5;
    float bite = length(p - vec2(-.35, -.45) * (1.6 - t)) , hole = smoothstep(.35, 1., t) * 1.35;
    a = sm(r - R) * sm(hole - bite - n * .4);
    c = mix(vB, vA, sm(length(p - vec2(.16, .22)) - R * .74)); c = mix(ink, c, sm(r - R + .085));
  } else if (k < 3.5) {               // คลื่นกระแทก
    float w = (.24 * (1. - t) + .015) * (.55 + noise(vec2(an * 4., s * 9.)) * .9);
    a = sm(abs(r - .84) - w * .5); c = mix(vB, vA, sm(abs(r - .84) - w * .26));
  } else if (k < 4.5) {               // รอยแตกบนพื้น
    float n = 9. + floor(hash(s) * 4.), j = (noise(vec2(r * 7., s * 13. + floor(an * 1.5))) - .5) * .9, q = (an / 6.28318 + .5) * n + j, i = floor(q), f = abs(fract(q) - .5) * 6.28318 / n * r;
    float L = .45 + .5 * hash(i + s * 5.), w = .055 * (1. - r / L);
    float core = noise(p * 6. + s) * .10 + .15;
    a = max(sm(f - w) * step(r, L), sm(r - core)) * step(t, .999); c = mix(vA, vB, sm(r - core * .6)); a *= smoothstep(1., .7, t);
  } else if (k < 5.5) {               // เศษแตก
    float m = max(abs(p.x) * 1.4 + abs(p.y) * .6, abs(p.y) * 1.1); a = sm(m - .9); c = mix(ink, mix(vB, vA, step(p.x * .6, p.y)), sm(m - .62));
  } else if (k > 12.5) {              // ภาพโพลารอยด์ปลิว
    vec2 q = abs(p) - vec2(.80, .94); float o = max(q.x, q.y); a = sm(o); vec2 w = p - vec2(0., .16); float in_ = max(abs(w.x) - .64, abs(w.y) - .62);
    float fig = min(length(w - vec2(.05, .16)) - .20, length((w - vec2(.0, -.42)) * vec2(1., .75)) - .36), dv = smoothstep(.0, .55, t); vec2 g = p * 9.; float ht = step(length(fract(g) - .5), .34 + .2 * hash(floor(g.x) + s));
    vec3 im = mix(vec3(.03, .18, .12), mix(vB, vA, ht), sm(fig)); c = mix(vec3(1., 1., .95), mix(vec3(1.), im, dv), sm(in_)); c = mix(c, ink, sm(-o - .055));
  } else if (k > 11.5) {              // กลีบม่านชัตเตอร์หุบ
    float seg = 6.28318 / 7., open = mix(.98, .56, smoothstep(0., .4, t)) + smoothstep(.45, 1., t) * .5, b = mod(an + r * 1.5 + s, seg) - seg * .5, d = r * cos(b); a = sm(r - .98) * sm(open * .92 - d); float e = abs(abs(b) - seg * .5) * r;
    c = mix(vB, vec3(.03, .15, .10), step(.0, sin(floor((an + r * 1.5 + s) / seg) * 2.4))); c = mix(c, vA, sm(e - .035)); c = mix(c, vec3(1.), sm(abs(d - open * .92) - .035)); a *= 1. - smoothstep(.85, 1., t);
  } else if (k > 10.5) {              // กรอบเล็ง
    vec2 q = abs(p); float o = max(q.x, q.y), arm = min(q.x, q.y); a = sm(abs(o - .88) - .055) * step(.42, arm); a = max(a, sm(min(max(q.x - .012, q.y - .12), max(q.y - .012, q.x - .12)))); a *= 1. - smoothstep(.75, 1., t); c = mix(vB, vA, sm(abs(o - .88) - .026)); if (o < .3) c = vA;
  } else if (k > 9.5) {               // วงแท่งเสียง
    float n = 28., q = (an / 6.28318 + .5) * n, i = floor(q), f = abs(fract(q) - .5) * 2., h = hash(i + floor(s * 40.)), h2 = hash(i * 1.7 + floor(t * 7.) * 3.1 + s);
    float in_ = mix(.20, .62, smoothstep(0., 1., t)), L = in_ + (.14 + .52 * mix(h, h2, .6)) * (1. - t * t) * (1. - in_ * .35), seg = fract((r - in_) * 13.);
    a = sm(f - .66) * step(in_, r) * step(r, min(L, .99)) * step(.22, seg); float u = (r - in_) / .5; c = mix(vB, vA, smoothstep(.05, .45, u)); c = mix(c, vec3(1., .97, .85), step(.72, (r - in_) / max(.01, L - in_)));
  } else if (k > 8.5) {               // รอยแยกมิติ
    float o = smoothstep(0., .18, t) * smoothstep(1., .55, t), y = p.y, w = (1. - y * y) * .62 * o + .001, j = (abs(fract(y * 4.5 + hash(s)) - .5) - .25) * .42 * o, x = abs(p.x - j);
    float sd = x - w; a = sm(sd) * step(abs(y), .99); vec2 st = p * 9. + s; float sp = step(.93, hash2(floor(st))) * smoothstep(.45, .1, length(fract(st) - .5));
    c = mix(vec3(.10, .03, .20), vec3(.35, .10, .62), noise(p * 4. + t * 6.)); c = mix(c, vec3(1.), sp); c = mix(c, vA, sm(-sd - .16 * o)); c = mix(c, vec3(1.), sm(-sd - .07 * o));
  } else if (k > 7.5) {               // เส้นพู่กันโค้ง
    float q = fract(an / 6.28318 + hash(s)), head = smoothstep(0., .45, t) * .80, tail = smoothstep(.25, 1., t) * .80, u = (q - tail) / max(.001, head - tail);
    float thin = al > 1.5 ? .42 : 1.; al = min(al, 1.); float w = (.17 * sin(clamp(u, 0., 1.) * 3.1416) + .01) * thin, dry = noise(vec2(q * 9., r * 34. + s * 5.)), R = .80 + .05 * sin(q * 9. + s);
    a = sm(abs(r - R) - w) * step(0., u) * step(u, 1.) * step(.30 + .34 * smoothstep(.5, 0., u), dry + .22 * (1. - t)); c = mix(vA, vB, step(R + w * .25, r)); c = mix(c, vec3(1.), step(abs(r - R + w * .3), w * .28));
  } else if (k > 6.5) {               // กระจกแตก
    float n = 9. + floor(hash(s) * 4.), q = (an / 6.28318 + .5) * n + (noise(vec2(r * 3., s * 9.)) - .5) * .5, i = floor(q), f = abs(fract(q) - .5) * 6.28318 / n * r;
    float R = .55 + .45 * hash(i + s * 3.), ri = r / cos((fract(q) - .5) * 6.28318 / n), r1 = .20 + .13 * hash(i * 1.7 + s), r2 = .46 + .16 * hash(i * 2.9 + s);
    float ln = min(6.28318 / n * r * .5 - f, min(abs(ri - r1), abs(ri - r2))), lw = .020 * (1. - t * .6), cell = floor(hash(i * 7. + step(r1, ri) * 3. + step(r2, ri) * 5. + s) * 8.) / 8.;
    float in_ = sm(ri - R), gone = step(t * 1.15 - .1, cell); float line = sm(ln - lw);
    a = in_ * max(line * .98, .34 * gone * step(.36, cell)) * max(gone, line * step(t, .7)); c = mix(mix(vB, vA, cell), vec3(1.), max(line, step(.8, cell) * .8)); c = mix(c, ink, sm(abs(ri - R) - .02) * .0);
  } else {                            // แสงกากบาทแวบเดียว
    vec2 q = abs(p); float m = min(q.x * 9. * (1. + q.y * 4.) + q.y, q.y * 9. * (1. + q.x * 4.) + q.x); a = sm(m - (1. - t)); c = mix(vA, vec3(1.), sm(m - (1. - t) * .6));
  }
  a *= al; if (a < .01) discard;
  if (abs(uInk) > .5) { float l = step(.62, dot(c, vec3(.3, .59, .11))); c = vec3(uInk > 0. ? 1. - l : l); if ((k > 5.5 && k < 6.5) || ${LOOK ? `(k > 7.5 && k < ${K.cel_burst}. - .5)` : 'k > 7.5'} || (k > 2.5 && k < 3.5)) discard; if (k < .5) c = vec3(uInk > 0. ? step(.35, l) : 1. - step(.35, l)); }
  gl_FragColor = vec4(c, a);
}`;

class Base {
  constructor(scene, camera) {
    this.cam = camera; this.list = []; this.q = 1; this.pale = 1; // pale = ตัวคนโดนขาวแค่ไหน
    const g = this.g = new T.InstancedBufferGeometry(), quad = new T.PlaneGeometry(2, 2);
    g.index = quad.index; g.setAttribute('position', quad.attributes.position);
    this.a = {}; for (const [n, k] of [['aP', 3], ['aR', 3], ['aU', 3], ['aA', 3], ['aB', 3], ['aT', 4]]) { const at = this.a[n] = new T.InstancedBufferAttribute(new Float32Array(MAX * k), k).setUsage(T.DynamicDrawUsage); g.setAttribute(n, at); }
    const mk = (top) => { const m = new T.Mesh(g, new T.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: shared, transparent: true, depthWrite: false, depthTest: !top, side: T.DoubleSide })); m.frustumCulled = false; m.renderOrder = 6; scene.add(m); return m; };
    this.mesh = mk(false);
    this.scene = scene; this.trails = [this.initTrail(scene), this.initTrail(scene)]; this.initLines(scene);
  }
  // soft = เอฟเฟกต์ของคู่ที่เราไม่ได้สู้ด้วย: ประกายครึ่งเดียวและเล็กลง
  // floor = ฉากที่มีความสูงบอกว่าพื้นตรงนั้นสูงเท่าไร   up = ยกเอฟเฟกต์ชุดนี้ขึ้นชั้นนี้ (ไม่บอก = ดูพื้นตรงจุดนั้น)
  add(o) { if (this.floor) { const h = this.up ?? this.floor(o.p.x, o.p.z); if (h) { o = { ...o, p: o.p.clone(), base: h }; o.p.y += h; } } if (this.soft) { if ((o.v || o.g) && Math.random() < (this.thin || .5)) return; const k = .72; o = { ...o, w: (o.w ?? 1) * k, h: (o.h ?? 1) * k, w1: o.w1 == null ? null : o.w1 * k, h1: o.h1 == null ? null : o.h1 * k }; } if (this.list.length >= MAX) this.list.shift(); this.list.push({ t: 0, life: .3, s: rnd(), a: 1, w: 1, h: 1, w1: null, h1: null, drag: 0, g: 0, v: null, rot: 0, dr: 0, mode: 'face', z: 0, ...o, p: o.p.clone() }); }

  update(dt) {
    const cam = this.cam, R = t1.setFromMatrixColumn(cam.matrixWorld, 0).clone(), U = t2.setFromMatrixColumn(cam.matrixWorld, 1).clone(), F = t3.setFromMatrixColumn(cam.matrixWorld, 2).clone();
    this.list = this.list.filter(q => (q.t += dt) < q.life);
    // ของที่อยู่บนพื้นวาดก่อน ดาวกระแทกวาดท้ายสุด
    this.list.sort((a, b) => a.z - b.z);
    const { aP, aR, aU, aA, aB, aT } = this.a; let i = 0; const r = new V(), u = new V(), p = new V();
    for (const q of this.list) {
      if (q.t < 0) continue;
      const raw = q.t / q.life, st = q.fps ? Math.min(.999, Math.floor(q.t * q.fps) / q.fps / q.life) : raw, e = outQ(st);
      if (q.v) { q.p.addScaledVector(q.v, dt); q.v.multiplyScalar(Math.exp(-q.drag * dt)); q.v.y -= q.g * dt; if (q.g && q.p.y < .05 + (q.base || 0) && q.v.y < 0) { q.p.y = .05 + (q.base || 0); q.v.y *= -.45; q.v.x *= .6; q.v.z *= .6; q.dr *= .5; } }
      q.rot += q.dr * dt;
      const w = q.w1 === null ? q.w : q.w + (q.w1 - q.w) * e, h = q.h1 === null ? q.h : q.h + (q.h1 - q.h) * e;
      p.copy(q.p);
      if (q.mode === 'face') { const c = Math.cos(q.rot), s = Math.sin(q.rot); r.copy(R).multiplyScalar(c).addScaledVector(U, s).multiplyScalar(w); u.copy(R).multiplyScalar(-s).addScaledVector(U, c).multiplyScalar(h); p.addScaledVector(F, q.pull || 0); }
      else if (q.mode === 'along') { r.copy(q.dir || q.v).normalize(); u.crossVectors(F, r).normalize().multiplyScalar(h * (1 - raw * raw)); r.multiplyScalar(w * (1 - raw * .85)); }
      else if (q.mode === 'cone') { r.copy(q.dir); u.crossVectors(F, r).normalize().multiplyScalar(h); r.multiplyScalar(w); } // แผ่นยาวตามทิศ ขนาดคงที่
      else if (q.mode === 'ground') { const c = Math.cos(q.rot), s = Math.sin(q.rot); r.set(c * w, 0, s * w); u.set(-s * h, 0, c * h); }
      else { u.crossVectors(q.n, UP).normalize(); r.crossVectors(q.n, u).normalize().multiplyScalar(w); u.multiplyScalar(h); }
      p.toArray(aP.array, i * 3); r.toArray(aR.array, i * 3); u.toArray(aU.array, i * 3); q.ca.toArray(aA.array, i * 3); q.cb.toArray(aB.array, i * 3);
      aT.array.set([K[q.k], st, q.s * 10, q.a], i * 4); i++;
    }
    for (const n in this.a) { this.a[n].clearUpdateRanges(); this.a[n].addUpdateRange(0, i * this.a[n].itemSize); this.a[n].needsUpdate = true; }
    this.g.instanceCount = i;
    this.lines.v = Math.max(0, this.lines.v - dt * this.lines.fall); this.lines.u.uL.value = this.lines.v; this.lines.mesh.visible = this.lines.v > .02;
    if (Math.floor(shared.uTime.value * 24) !== this.lines.f) { this.lines.f = Math.floor(shared.uTime.value * 24); this.lines.u.uS.value = rnd(100); }
  }

  /* ---- เส้นความเร็วขอบจอ ---- */
  initLines(scene) {
    const u = { uL: { value: 0 }, uS: { value: 0 }, uC: { value: new T.Color('#fff8e8') } };
    const m = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: { ...shared, ...u }, vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: `precision highp float; uniform float uInk, uL, uS; uniform vec3 uC; ${INK} void main(){ if (abs(uInk) > .5) discard; vec2 p = fromHit(); float k = wedge(p, 110., 1.25 - uL * .62, 1.1, uS); ${LOOK ? 'vec2 e = abs(gl_FragCoord.xy / uRes * 2. - 1.); k *= smoothstep(.55, 1., max(e.x, e.y));' : ''}if (k < .01) discard; gl_FragColor = vec4(uC, k * min(1., uL * 1.3) * .85); }`, transparent: true, depthTest: false, depthWrite: false }));
    m.frustumCulled = false; m.renderOrder = 9; m.visible = false; scene.add(m); this.lines = { mesh: m, u, v: 0, fall: 4, f: 0 };
  }

  /* ---- เส้นตามกำปั้น ---- */
  initTrail(scene) {
    this.TN = 18; const n = this.TN, g = new T.BufferGeometry(), ix = [], uv = [];
    for (let i = 0; i < n; i++) { uv.push(i / (n - 1), 0, i / (n - 1), 1); if (i < n - 1) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
    g.setIndex(ix); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 6), 3).setUsage(T.DynamicDrawUsage));
    const u = { uA: { value: 0 }, uK: { value: 0 }, uC: { value: new T.Color('#ff5a3c') } };
    const m = new T.Mesh(g, new T.ShaderMaterial({ uniforms: { ...shared, ...u }, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }', fragmentShader: `precision highp float; uniform float uInk, uA, uK; uniform vec3 uC; varying vec2 vU; ${INK}
      void main(){ ${LOOK ? TRAIL : ''}float y = abs(vU.y - .5) * 2., w = 1. - vU.x, n = noise(vec2(vU.x * 3., vU.y * 13. + uSeed)); float a = step(y, w) * step(vU.x * .95, n + .30 - (1. - uA) * .6);
        if (uK > 1.5) a = step(y, sqrt(w) * min(1., .15 + vU.x * 5.)) * step(.22 + vU.x * .55 + (1. - uA) * .5, noise(vec2(vU.x * 2., vU.y * 26. + uSeed)) + .30); else if (uK > .5) { float z = floor(vU.x * 9.), k = hash(z + 3.); a = step(y, (1. - z / 9.) * (.55 + .45 * k)) * step(vU.x, uA + .1); }
        float rim = 0.; if (uK > 2.5 && uK < 3.5) { float yy = vU.y * 2. - 1., e = sqrt(max(w, 0.)) * min(1., vU.x * 9. + .25); rim = min((yy + e) * .5, (e * .82 - yy)); a = step(0., rim) * step(vU.x, .35 + uA * .65); } // เคียวดวงจันทร์: ข้างในเป็นฟ้ากลางคืน
        float wet = 0.; if (uK > 3.5) { float x = vU.x, yy = vU.y * 2. - 1., e = sqrt(max(w, 0.)) * (.80 + .20 * sin(x * 21. + uSeed)), bead = length(vec2((fract(x * 7.) - .5) * 1.7, yy * 1.15)) - .62 * w; rim = 0.; wet = e - abs(yy); a = x < .45 + .2 * uA ? step(0., wet) : step(bead, 0.); if (x >= .45 + .2 * uA) wet = -bead; } // สายน้ำ: ลำใสตอนต้น ปลายขาดเป็นหยด
        if (a < .5) discard;
        vec3 c = mix(uC, vec3(1.), step(y, w * .58)); if (uK > 2.5 && uK < 3.5) { vec2 g = vec2(vU.x * 16., vU.y * 5.); c = mix(vec3(.10, .06, .34), vec3(.44, .20, .68), smoothstep(.35, .7, noise(g * .5 + uSeed))); c = mix(c, vec3(1., .96, .9), max(step(rim, .13), step(.78, hash(dot(floor(g), vec2(7., 31.)))) * step(length(fract(g) - .5), .22))); } if (uK > 3.5) { float yy = vU.y * 2. - 1.; c = wet < .13 ? vec3(.08, .36, .78) : yy > .12 && yy < .42 ? vec3(1.) : mix(vec3(.35, .84, 1.), uC, .25); } if (abs(uInk) > .5) c = y < w * .58 ? vec3(uInk > 0. ? 1. : 0.) : vec3(.95, .08, .16); gl_FragColor = vec4(c, .94); }`, transparent: true, depthWrite: false, side: T.DoubleSide }));
    m.frustumCulled = false; m.renderOrder = 5; m.visible = false; scene.add(m); return { m, u };
  }
  drawTrail(i_, pts, width, alpha, color, kind = 0) {
    const { m, u } = this.trails[i_]; m.visible = !!pts && alpha > .02; if (!m.visible) return;
    u.uA.value = alpha; u.uK.value = kind; u.uC.value.set(color); const a = m.geometry.attributes.position, d = new V(), s = new V(), c = this.cam.position;
    for (let i = 0; i < this.TN; i++) { d.subVectors(pts[Math.max(0, i - 1)], pts[Math.min(this.TN - 1, i + 1)]); if (d.lengthSq() < 1e-7) d.set(0, 1, 0); s.subVectors(c, pts[i]).cross(d).normalize().multiplyScalar(width); a.setXYZ(i * 2, pts[i].x + s.x, pts[i].y + s.y, pts[i].z + s.z); a.setXYZ(i * 2 + 1, pts[i].x - s.x, pts[i].y - s.y, pts[i].z - s.z); }
    a.needsUpdate = true;
  }

  /* ---- ชุดเอฟเฟกต์ตามระดับแรงกระแทก ---- */
  hit(e) {
    const p = new V(e.x, e.y, e.z), d = new V(e.dx, 0, e.dz), lv = e.lv, q = this.q;
    const kv = moveView(MOVES[e.move], e.id), th = kv ? 9 : { g: 1, u: 2, s: 3, c: 4 }[e.move[0]] || 0, A = kv ? kv.tint[0] : [C.hot, C.lilac, C.aqua, C.pink, C.lime][th], B = kv ? kv.tint[1] : [lv >= 3 ? C.red : C.orange, C.violet, C.teal, C.orange, C.green][th], G = kv ? kv.tint[2] || A : [C.gold, C.lilac, C.aqua, C.peach, C.lime][th], up = e.react === 'launch';
    if (up) d.set(e.dx * .5, 1, e.dz * .5).normalize();
    // เอียงวงคลื่นเข้าหากล้อง จะได้เห็นเป็นวง ไม่ใช่เส้นบางๆ
    const face = this.cam.position.clone().sub(p).setY(0).normalize().multiplyScalar(.75).add(d).normalize();
    const S = [0, .52, .85, 1.15, 1.6][lv], T_ = th ? .72 : 1;
    if (kv?.hitFx?.(this, e, { p, d, face, S, lv, q }) === true) return; // true = ชิ้นนี้วาดจังหวะโดนเองทั้งหมด
    if (th === 1) { this.add({ k: 'glass', p, w: S * .9, h: S * .9, w1: S * 1.35, h1: S * 1.35, life: .20 + lv * .07, rot: rnd(6.28), ca: C.lilac, cb: C.violet, z: 8.5, pull: .5 }); }
    if (th === 2) for (let i = 0; i < 1 + lv; i++) this.add({ k: 'brush', p, n: face.clone().add(t1.set(rnd(-.5, .5), rnd(-.4, .4), rnd(-.5, .5))).normalize(), mode: 'wall', w: S * .5, h: S * .5, w1: S * rnd(1.2, 2), h1: S * rnd(1.2, 2), life: rnd(.26, .42), t: -i * .025, ca: i % 2 ? C.white : C.aqua, cb: C.teal, z: 8.5 });
    if (th === 3) for (let i = 0; i < 1 + (lv > 1); i++) this.add({ k: 'eq', p, w: S * .6, h: S * .6, w1: S * (1.5 + i * .5), h1: S * (1.5 + i * .5), life: .26 + lv * .05, t: -i * .05, rot: rnd(6.28), ca: i ? C.peach : C.pink, cb: C.orange, z: 8.5, pull: .5 });
    if (th === 4) { // กรอบเล็งดีดออก ม่านชัตเตอร์ และภาพปลิว
      this.add({ k: 'frame', p, w: S * 1.9, h: S * 1.5, w1: S * 1.15, h1: S * .92, life: .26 + lv * .05, rot: rnd(-.16, .16), ca: C.white, cb: C.green, z: 9.5, pull: .6 }); if (lv > 1) this.add({ k: 'iris', p, w: S * 1.05, h: S * 1.05, w1: S * 1.25, h1: S * 1.25, life: .24 + lv * .03, rot: rnd(6), dr: 4, ca: C.lime, cb: C.green, z: 8.4, pull: .45 });
      for (let i = 0; i < Math.round([0, 1, 3, 6, 9][lv] * q); i++) this.photo(p, d, 1 + lv * .25);
    }
    this.add({ k: 'star', p, w: S * .55 * T_, h: S * .55 * T_, w1: S * T_, h1: S * T_, life: [0, .17, .23, .28, .40][lv], rot: rnd(6.28), ca: A, cb: B, z: 9, pull: .55, fps: 30 });
    if (lv >= 2) this.add({ k: 'star', p: p.clone().addScaledVector(d, .3), w: S * .3, h: S * .3, w1: S * 1.35, h1: S * 1.35, life: .22, t: -.03, rot: rnd(6.28), ca: C.white, cb: G, z: 8, pull: .3, fps: 30 });
    this.add({ k: 'cross', p, w: S * 1.5, h: S * .8, life: .10, rot: rnd(-.5, .5), ca: C.white, cb: A, z: 10, pull: .6 });
    // ประกายพุ่งทะลุไปทางที่ต่อย
    const n = Math.round([0, 7, 14, 26, 38][lv] * q);
    for (let i = 0; i < n; i++) {
      const v = d.clone().multiplyScalar(rnd(.4, 1.3)).add(t1.set(rnd(-1, 1), rnd(-.6, 1), rnd(-1, 1)).multiplyScalar(lv > 2 ? .75 : .55)).normalize().multiplyScalar(rnd(5, 11) * (1 + lv * .32));
      this.add({ k: 'streak', p, v, drag: 7, w: rnd(.16, .34) * (1 + lv * .22), h: rnd(.022, .045) * (1 + lv * .2), life: rnd(.14, .28) * (1 + lv * .14), mode: 'along', ca: i % 3 ? G : C.white, cb: B, z: 7 });
    }
    const m = Math.round([0, 1, 5, 11, 16][lv] * q);
    for (let i = 0; i < m; i++) this.add({ k: 'shard', p, v: d.clone().multiplyScalar(rnd(2, 6)).add(t1.set(rnd(-3, 3), rnd(1, 6), rnd(-3, 3))), g: 16, drag: .6, w: rnd(.04, .10), h: rnd(.05, .12), rot: rnd(6), dr: rnd(-18, 18), life: rnd(.5, .95), ca: th === 1 && i % 2 ? C.white : G, cb: th ? B : C.char, z: 3 });
    if (lv >= 2) this.add({ k: 'ring', p, n: face, mode: 'wall', w: .2, h: .2, w1: S * 1.25, h1: S * 1.25, life: .30 + lv * .04, ca: C.white, cb: G, z: 6 });
    if (lv >= 3) {
      this.add({ k: 'ring', p: p.clone().addScaledVector(d, -.3), n: face, mode: 'wall', w: .1, h: .1, w1: S * 1.7, h1: S * 1.7, life: .34, t: -.04, ca: G, cb: B, z: 5 });
      this.add({ k: 'ring', p: new V(e.x, .045, e.z), mode: 'ground', w: .4, h: .4, w1: 4.4, h1: 4.4, life: .55, ca: C.white, cb: C.dust, z: 1 });
      this.dust(e.x + e.dx * .5, e.z + e.dz * .5, 7, 5.6, .30);
    } else if (lv === 2) this.dust(e.x, e.z, 4, 3, .28);
  }
  dust(x, z, n, sp, size, dir) {
    n = Math.round(n * this.q);
    for (let i = 0; i < n; i++) { const a = dir === undefined ? i / n * 6.28 + rnd(.5) : dir + rnd(-.6, .6), k = rnd(.6, 1); this.add({ k: 'smoke', p: new V(x + Math.sin(a) * .2, size * .5, z + Math.cos(a) * .2), v: new V(Math.sin(a) * sp * k, rnd(.3, 1.2), Math.cos(a) * sp * k), drag: 5, w: size * .35, h: size * .35, w1: size * rnd(.8, 1.2), h1: size * rnd(.8, 1.2), rot: rnd(6), dr: rnd(-2, 2), life: rnd(.32, .6), ca: C.cream, cb: C.dust, z: 2, fps: 20 }); }
  }
  land(e) {
    const f = Math.min(1, e.f / 13);
    this.dust(e.x, e.z, 5 + f * 9, 2.4 + f * 4, .2 + f * .26);
    this.add({ k: 'ring', p: new V(e.x, .045, e.z), mode: 'ground', w: .3, h: .3, w1: 1 + f * 2.6, h1: 1 + f * 2.6, life: .38, ca: C.white, cb: C.dust, z: 1 });
    if (f > .5) this.add({ k: 'crack', p: new V(e.x, .03, e.z), mode: 'ground', rot: rnd(6), w: .6 + f, h: .6 + f, life: 5, ca: C.crack, cb: C.char, z: 0 });
  }
  crack(x, z, s) { this.add({ k: 'crack', p: new V(x, .03, z), mode: 'ground', rot: rnd(6), w: s, h: s, life: 6, ca: C.crack, cb: C.char, z: 0 }); }
  // กันได้: ประกายสั้นๆ ไม่ใหญ่เท่าโดนจริง
  block(e) { const p = new V(e.x + e.dx * .1, e.y, e.z + e.dz * .1); this.add({ k: 'cross', p, w: .7, h: .5, life: .12, rot: rnd(6), ca: C.white, cb: C.cyan, z: 9, pull: .5 }); this.add({ k: 'ring', p, w: .15, h: .15, w1: .55, h1: .55, life: .2, ca: C.white, cb: C.cyan, z: 6, pull: .4 });
    for (let i = 0; i < 6 * this.q; i++) this.add({ k: 'streak', p, v: new V(-e.dx * rnd(2, 6) + rnd(-4, 4), rnd(-2, 5), -e.dz * rnd(2, 6) + rnd(-4, 4)), drag: 8, w: .16, h: .025, life: rnd(.1, .2), mode: 'along', ca: C.white, cb: C.cyan, z: 7 }); }
  // กันแตก / สวนได้: วงใหญ่ ให้รู้ทันทีว่าใครได้เปรียบ
  crash(e, good) { const p = new V(e.x, e.y, e.z), A = good ? C.white : C.gold, B = good ? C.cyan : C.red; this.add({ k: 'glass', p, w: .5, h: .5, w1: 1.0, h1: 1.0, life: .28, rot: rnd(6), ca: A, cb: B, z: 9, pull: .5 }); this.add({ k: 'ring', p, w: .3, h: .3, w1: 1.25, h1: 1.25, life: .26, ca: A, cb: B, z: 6, pull: .3 }); this.add({ k: 'cross', p, w: 2, h: 1.1, life: .16, rot: .4, ca: C.white, cb: A, z: 10, pull: .6 }); }
  rift(x, y, z, s = 1) { const p = new V(x, y, z); this.add({ k: 'rift', p, w: .48 * s, h: 1.12 * s, life: .36, rot: rnd(-.25, .25), ca: C.lilac, cb: C.violet, z: 3, pull: -.55 }); this.add({ k: 'glass', p, w: .3 * s, h: .3 * s, w1: .8 * s, h1: .8 * s, life: .26, rot: rnd(6), ca: C.lilac, cb: C.violet, z: 3, pull: -.5 });
    for (let i = 0; i < 9 * this.q; i++) this.add({ k: 'shard', p, v: new V(rnd(-4, 4), rnd(-1, 5), rnd(-4, 4)), g: 12, w: rnd(.04, .1), h: rnd(.06, .16), rot: rnd(6), dr: rnd(-14, 14), life: rnd(.3, .6), ca: C.white, cb: C.violet, z: 3 }); }
  aim(x, z, life, A = C.lilac, B = C.violet, r = 1.25) { this.add({ k: 'ring', p: new V(x, .05, z), mode: 'ground', w: r * 2.2, h: r * 2.2, w1: r, h1: r, life, ca: A, cb: B, z: 1 }); this.add({ k: 'glass', p: new V(x, .045, z), mode: 'ground', w: r * .5, h: r * .5, w1: r, h1: r, life: life * 1.3, ca: A, cb: B, z: .5 }); }
  // ลมจากร่ม: พัดไปข้างหน้า หรือกวาดรอบตัว
  gust(x, y, z, face, round) {
    const n = Math.round((round ? 9 : 8) * this.q), f = new V(Math.sin(face), 0, Math.cos(face));
    for (let i = 0; i < n; i++) {
      if (round) this.add({ k: 'brush', p: new V(x, .10 + i * .13, z), mode: 'ground', a: 2, rot: i * .8, dr: 5, w: .5, h: .5, w1: 2.6 + i % 4 * .45, h1: 2.6 + i % 4 * .45, life: .34 + i * .025, ca: i % 2 ? C.white : C.aqua, cb: C.teal, z: 7 });
      else this.add({ k: 'brush', p: new V(x, y, z).addScaledVector(f, .7 + i * .12), v: f.clone().multiplyScalar(6 + i * 1.3), drag: 2.4, n: f.clone().add(t1.set(rnd(-.35, .35), rnd(-.2, .3), rnd(-.35, .35))).normalize(), mode: 'wall', w: .3, h: .3, w1: .8 + i * .16, h1: .7 + i * .13, life: rnd(.32, .5), t: -i * .012, ca: i % 2 ? C.white : C.aqua, cb: C.teal, z: 7 });
    }
    for (let i = 0; i < 16 * this.q; i++) { const a = round ? rnd(6.28) : face + rnd(-.6, .6), d = t1.set(Math.sin(a), rnd(-.05, .25), Math.cos(a)); this.add({ k: 'streak', p: new V(x, y + rnd(-.6, .6), z).addScaledVector(d, rnd(.3, 1)), v: d.clone().multiplyScalar(rnd(9, 17)), drag: 4, w: rnd(.3, .6), h: rnd(.018, .035), life: rnd(.18, .34), mode: 'along', ca: C.white, cb: C.aqua, z: 6 }); }
    this.dust(x + (round ? 0 : f.x), z + (round ? 0 : f.z), round ? 10 : 6, round ? 6 : 7, .28, round ? undefined : face);
  }
  // ลูกวาร์ป: ลูกแก้วม่วงแตกร้าว กลิ้งเลียดพื้น ทิ้งรอยฉีกไว้ข้างหลัง เงาวงบอกว่าโดนตรงไหน
  ball(s, r) {
    const y = .62 + Math.abs(Math.sin(s.t * .16)) * .16, p = new V(s.x, y, s.z), v = new V(s.dx, 0, s.dz).multiplyScalar(7.2), R = r * 1.9;
    this.add({ k: 'glass', p, v, w: R * 1.35, h: R * 1.35, life: .06, rot: s.t * .11, ca: C.lilac, cb: C.violet, z: 7 });
    if (s.t % 2) this.add({ k: 'ring', p, v, w: R * 1.15, h: R * 1.15, life: .07, rot: s.t * -.2, ca: C.white, cb: C.violet, z: 8 });
    if (s.t % 6 === 1) this.add({ k: 'star', p, v, w: R * .5, h: R * .5, w1: R * .9, h1: R * .9, life: .14, rot: rnd(6), ca: C.white, cb: C.lilac, z: 8.5, fps: 30 });
    if (s.t % 3 === 0) this.add({ k: 'shard', p: p.clone().add(t1.set(rnd(-.2, .2), rnd(-.2, .2), rnd(-.2, .2))), v: new V(-s.dx * 2 + rnd(-1, 1), rnd(.5, 2.4), -s.dz * 2 + rnd(-1, 1)), g: 7, w: .10, h: .15, dr: 9, life: .42, ca: C.white, cb: C.violet, z: 4 });
    if (s.t % 5 === 0) this.add({ k: 'rift', p: p.clone().setY(.5), w: .16, h: .55, life: .3, rot: rnd(-.5, .5), ca: C.lilac, cb: C.violet, z: 3 });
    if (s.t % 4 === 0) this.add({ k: 'ring', p: new V(s.x, .05, s.z), v, mode: 'ground', w: r * 2.2, h: r * 2.2, life: .1, ca: C.white, cb: C.violet, z: 1 });
  }
  // คลื่นเสียง: วงแหวนซ้อนกันพุ่งไปข้างหน้า ลูกใหญ่มีแท่งเสียงนำ
  wave(s, r, big) {
    // เอียงวงเข้าหากล้องเสมอ มองจากด้านข้างจึงยังเห็นเป็นคลื่น ไม่ใช่เส้นบาง
    const d = new V(s.dx, 0, s.dz), y = big ? 1.0 : .85, p = new V(s.x, y, s.z), c = this.cam.position.clone().sub(p).setY(0).normalize(), n = d.clone().multiplyScalar(c.dot(d) < 0 ? -1 : 1).addScaledVector(c, .62).normalize(), R = r * (big ? 1.15 : 1.05), v = d.clone().multiplyScalar(big ? 6.5 : 6.5);
    const ring = (k, w, w1, life, ca, cb, z, back = 0) => this.add({ k, p: p.clone().addScaledVector(d, -back), v, drag: 2, n, mode: 'wall', w, h: w, w1, h1: w1, life, rot: rnd(6), ca, cb, z });
    if (s.t % 4 === 1) { ring('ring', R * 1.05, R * 1.3, big ? .30 : .22, C.white, C.pink, 7); ring('ring', R * .62, R * .85, big ? .30 : .22, C.peach, C.orange, 7, .12); }
    if (s.t % 2 === 0) ring('eq', R * 1.1, R * 1.25, .075, C.pink, C.orange, 8);
    if (s.t % 5 === 0) this.add({ k: 'ring', p: new V(s.x, .05, s.z), mode: 'ground', w: R * .6, h: R * .6, w1: R * 1.1, h1: R * 1.1, life: .22, ca: C.white, cb: C.pink, z: 1 });
    if (big) { if (s.t % 2) this.dust(s.x, s.z, 2, 3, .26); if (s.t % 6 === 0) this.add({ k: 'star', p, v, w: R * .5, h: R * .5, w1: R * .9, h1: R * .9, life: .12, rot: rnd(6), ca: C.white, cb: C.pink, z: 7.5, fps: 30 }); }
  }
  muzzle(x, y, z, dx, dz, big) {
    const n = new V(dx, 0, dz), p = new V(x, y, z), S = big ? 1.5 : .85; this.add({ k: 'star', p, w: S * .5, h: S * .5, w1: S, h1: S, life: .18, rot: rnd(6), ca: C.white, cb: C.pink, z: 9, pull: .3, fps: 30 });
    this.add({ k: 'eq', p, n, mode: 'wall', w: S * .5, h: S * .5, w1: S * 1.5, h1: S * 1.5, life: .3, ca: C.pink, cb: C.orange, z: 8 });
    for (let i = 0; i < (big ? 18 : 8) * this.q; i++) this.add({ k: 'streak', p, v: n.clone().add(t1.set(rnd(-.5, .5), rnd(-.3, .5), rnd(-.5, .5))).multiplyScalar(rnd(7, 15)), drag: 5, w: rnd(.2, .45), h: rnd(.02, .04), life: rnd(.14, .28), mode: 'along', ca: C.white, cb: C.pink, z: 7 });
    this.dust(x - dx, z - dz, big ? 8 : 4, big ? 6 : 3, .28);
  }
  // พื้นกระแทกตามจังหวะ
  pulse(x, z, R, big) {
    const g = (k, w1, life, t, ca, cb, zi) => this.add({ k, p: new V(x, .05, z), mode: 'ground', rot: rnd(6), w: w1 * .2, h: w1 * .2, w1, h1: w1, life, t, ca, cb, z: zi });
    g('eq', R * 1.08, .42, 0, C.pink, C.orange, 1.6); g('ring', R * 1.05, .36, 0, C.white, C.pink, 1.5); g('ring', R * .8, .4, -.07, C.peach, C.orange, 1.4); if (big) g('ring', R * 1.05, .5, -.12, C.pink, C.orange, 1.3);
    const n = Math.round((big ? 26 : 12) * this.q); for (let i = 0; i < n; i++) { const a = i / n * 6.28 + rnd(.3), l = R * rnd(.25, .95); this.add({ k: 'streak', p: new V(x + Math.sin(a) * l, .1, z + Math.cos(a) * l), v: new V(0, rnd(5, 10), 0), drag: 5, g: 6, w: rnd(.16, .36), h: rnd(.03, .055), life: rnd(.2, .36), mode: 'along', ca: C.white, cb: i % 2 ? C.pink : C.orange, z: 6 }); }
    this.dust(x, z, big ? 12 : 6, big ? 9 : 4, .24);
  }
  photo(p, d, sp = 1) { const s = rnd(.10, .17); this.add({ k: 'photo', p, v: new V(d.x * rnd(1, 4) * sp + rnd(-2.4, 2.4), rnd(3, 6) * sp, d.z * rnd(1, 4) * sp + rnd(-2.4, 2.4)), g: 9, drag: 1.4, w: s, h: s * 1.15, rot: rnd(6), dr: rnd(-7, 7), life: rnd(.8, 1.3), ca: C.lime, cb: C.green, z: 7.8 }); }
  // แฟลช: ลำแสงบานออกไปข้างหน้า สว่างสุดตรงหน้ากล้อง
  flash(x, y, z, dx, dz, len) {
    const d = new V(dx, 0, dz), p = new V(x, y, z).addScaledVector(d, .55); this.add({ k: 'star', p, w: .9, h: .9, w1: 1.7, h1: 1.7, life: .20, rot: rnd(6), ca: C.white, cb: C.lime, z: 9, pull: .4, fps: 30 }); this.add({ k: 'cross', p, w: 3.6, h: 1.8, life: .20, rot: 0, ca: C.white, cb: C.lime, z: 10, pull: .6 });
    for (let i = 0; i < 3; i++) this.add({ k: 'streak', p: p.clone().addScaledVector(d, len * .5), dir: d.clone(), w: len * .5, h: [.85, .55, .26][i], life: [.22, .17, .13][i], mode: 'along', ca: [C.lime, C.white, C.white][i], cb: [C.green, C.lime, C.white][i], a: [.55, .8, 1][i], z: 6 + i * .2 });
    this.add({ k: 'iris', p, w: .5, h: .5, w1: .75, h1: .75, life: .22, rot: rnd(6), ca: C.white, cb: C.green, z: 8, pull: .2 });
    for (let i = 0; i < 16 * this.q; i++) { const l = rnd(.5, len), s = rnd(-.1, .1) * l; this.add({ k: 'streak', p: new V(x + dx * l - dz * s, y + rnd(-.5, .5), z + dz * l + dx * s), v: d.clone().multiplyScalar(rnd(6, 13)), drag: 4, w: rnd(.2, .5), h: rnd(.014, .03), life: rnd(.14, .3), mode: 'along', ca: C.white, cb: C.lime, z: 7 }); }
  }
  // แสงวาบลงพื้นเป็นวง ใช้กับถ่ายมุมสูง ป้ายหลอก และแฟลชสวน
  burst(x, z, R) {
    const g = (k, w, w1, life, t = 0, ca = C.white, cb = C.lime) => this.add({ k, p: new V(x, .05, z), mode: 'ground', rot: rnd(6), w, h: w, w1, h1: w1, life, t, ca, cb, z: 1.6 }); g('iris', R * 1.0, R * 1.05, .32, 0, C.lime, C.green); g('ring', R * .3, R * 1.1, .34); g('ring', R * .2, R * .85, .36, -.06, C.lime, C.green);
    const p = new V(x, 1, z); this.add({ k: 'star', p, w: Math.min(R, 2.4) * .4, h: Math.min(R, 2.4) * .4, w1: Math.min(R, 2.4) * .8, h1: Math.min(R, 2.4) * .8, life: .2, rot: rnd(6), ca: C.white, cb: C.lime, z: 9, pull: .3, fps: 30 }); this.add({ k: 'cross', p, w: Math.min(R, 3) * 1.7, h: Math.min(R, 3) * .9, life: .18, ca: C.white, cb: C.lime, z: 10, pull: .5 }); for (let i = 0; i < 5 * this.q; i++) this.photo(p, t3.set(rnd(-1, 1), 0, rnd(-1, 1)), 1.1);
  }
  // เงาเพิ่งถูกตรึง หรือเพิ่งหาย
  stamp(x, z, out) { this.add({ k: 'frame', p: new V(x, 1.0, z), w: out ? 1.0 : 2.0, h: out ? 1.25 : 2.2, w1: out ? 1.7 : 1.0, h1: out ? 1.9 : 1.25, life: out ? .28 : .42, ca: C.lime, cb: C.green, z: 7 }); this.add({ k: 'ring', p: new V(x, .05, z), mode: 'ground', w: 1.4, h: 1.4, w1: .6, h1: .6, life: .3, ca: C.white, cb: C.green, z: 1.5 }); if (out) for (let i = 0; i < 8 * this.q; i++) this.add({ k: 'shard', p: new V(x, rnd(.3, 1.6), z), v: new V(rnd(-2, 2), rnd(0, 3), rnd(-2, 2)), g: 7, w: .05, h: .07, rot: rnd(6), dr: rnd(-9, 9), life: rnd(.3, .6), ca: C.lime, cb: C.green, z: 4 }); }
  // ถูกดึงกลับ: ภาพติดตาเรียงเป็นแถบฟิล์มตามทาง
  pull(a, b) { const d = b.clone().sub(a), l = d.length(); if (l < .1) return; d.divideScalar(l); const n = Math.min(9, Math.ceil(l / .6)); for (let i = 0; i < n; i++) this.add({ k: 'frame', p: a.clone().addScaledVector(d, l * (i + .5) / n), n: d, mode: 'face', w: .5, h: .75, w1: .62, h1: .95, t: -i * .016, life: .24, ca: i % 2 ? C.lime : C.white, cb: C.green, z: 6 }); this.add({ k: 'streak', p: a.clone().addScaledVector(d, l * .5), dir: d, w: l * .5, h: .34, life: .22, mode: 'along', ca: C.white, cb: C.green, z: 5.5 }); }
  howl(x, z) { for (let i = 0; i < 3; i++) this.add({ k: i % 2 ? 'ring' : 'eq', p: new V(x, 1.1, z), w: .3, h: .3, w1: 1.7 + i * .5, h1: 1.7 + i * .5, life: .3, t: -i * .04, rot: rnd(6), ca: i % 2 ? C.white : C.pink, cb: C.orange, z: 7 }); this.pulse(x, z, 2.2); }
  swirl(x, y, z, r, life = .35) { this.add({ k: 'brush', p: new V(x, y, z), mode: 'ground', a: 2, rot: rnd(6), dr: 9, w: r * .8, h: r * .8, w1: r, h1: r, life, ca: rnd() < .5 ? C.white : C.aqua, cb: C.teal, z: 5 }); }
  crumble(x, z, nx, nz) { this.add({ k: 'smoke', p: new V(x, .05, z), v: new V(nx * .4, -.8, nz * .4), g: 3, w: .1, h: .1, w1: rnd(.2, .4), h1: rnd(.2, .4), rot: rnd(6), life: .6, ca: C.cream, cb: C.dust, z: 2, fps: 20 }); this.add({ k: 'shard', p: new V(x, 0, z), v: new V(nx * .8, rnd(0, 2), nz * .8), w: rnd(.1, .22), h: rnd(.1, .24), rot: rnd(6), dr: rnd(-6, 6), life: .8, ca: C.cream, cb: C.crack, z: 2 }); }
  // พลังรวมเข้ากำปั้นระหว่างง้างหมัดหนัก
  gather(p, big, th, tint) { const col = tint ? tint[0] : [0, C.lilac, C.aqua, C.pink, C.lime][th], col2 = tint ? tint[1] : [0, C.violet, C.teal, C.orange, C.green][th]; const o = new V(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize(), l = rnd(.6, 1.1); this.add({ k: 'streak', p: p.clone().addScaledVector(o, l), v: o.clone().multiplyScalar(-l / .16), w: .2, h: .022 + big * .01, life: .15, mode: 'along', ca: col || C.gold, cb: col2 || C.red, z: 7 }); }
  charge(p, A = C.gold, B = C.red) { this.add({ k: 'cross', p, w: 1.1, h: .6, life: .16, rot: rnd(6), ca: C.white, cb: A, z: 10, pull: .5 }); this.add({ k: 'ring', p, w: 1.2, h: 1.2, w1: .1, h1: .1, life: .16, ca: A, cb: B, z: 6 }); }
  smokeTrail(x, y, z) { this.add({ k: 'smoke', p: new V(x + rnd(-.15, .15), y + rnd(-.1, .2), z + rnd(-.15, .15)), v: new V(0, rnd(.2, .7), 0), w: .12, h: .12, w1: rnd(.2, .34), h1: rnd(.2, .34), rot: rnd(6), life: rnd(.25, .42), ca: C.cream, cb: C.dust, z: 2, fps: 20 }); }
}
const C = Object.fromEntries(Object.entries({ hot: '#ffe14a', gold: '#ffc526', orange: '#ff7a1f', red: '#f2263a', white: '#fffdf2', cream: '#fff1d8', dust: '#dba58a', crack: '#6a3b44', char: '#2b2030', cyan: '#3fd6dc', lilac: '#d3a6ff', violet: '#6a1fe0', aqua: '#4fe3d2', teal: '#0c7f9c', pink: '#ff3d86', peach: '#ffb45e', lime: '#c8ff4a', green: '#0fa052' }).map(([k, v]) => [k, new T.Color(v)]));
export const FX = LOOK ? cel(Base) : Base;
