// ฉาก: ลานฝึกลอยฟ้าตรงรอยต่อของหลายจักรวาล
import * as T from '../vendor/three.module.min.js';
import { Build } from './rig.js';
import { INK, SHADE, LIGHT, shared } from './look.js';
import { ARENA } from './sim.js'; import { Ground, boundsOf } from './ground.view.js'; import { ground } from './maps.js';
import { LOOK } from './style.js'; import { duskWorld } from './dusk.js';

const HAZE = 'vec3(.99, .80, .58)';
export function createWorldView(scene) {
  const U = shared, land = { value: ARENA }, wide = { value: 1 }, old = [], far = [];
  const add = (g, vs, fs, o = {}, uniforms = {}) => { const m = new T.Mesh(g, new T.ShaderMaterial({ vertexShader: vs, fragmentShader: `precision highp float; uniform float uInk; ${INK}${SHADE}${fs}`, uniforms: { ...U, ...uniforms }, ...o })); m.frustumCulled = false; scene.add(m); return m; };
  const plate = new Ground(add);

  // ท้องฟ้า
  const sky = add(new T.SphereGeometry(150, 32, 20), `varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }`, `
  varying vec3 vD;
  float puff(vec2 p, float s){ return noise(p * s) * .55 + noise(p * s * 2.1 + 7.) * .3 + noise(p * s * 4.3) * .15; }
  void main(){
    if (abs(uInk) > .5) { float k = inkWorld(); gl_FragColor = vec4(vec3(uInk > 0. ? 1. - k * .96 : k), 1.); return; }
    vec3 d = normalize(vD); float h = d.y;
    vec3 c = mix(vec3(1., .82, .55), vec3(1., .56, .42), smoothstep(-.12, .10, h));
    c = mix(c, vec3(.20, .66, .70), smoothstep(.06, .34, h)); c = mix(c, vec3(.06, .36, .52), smoothstep(.32, .9, h));
    // ดวงอาทิตย์กับลายจุดแบบสิ่งพิมพ์
    vec3 s = normalize(vec3(-.18, .16, -1.)); float a = acos(clamp(dot(d, s), -1., 1.));
    vec2 g = gl_FragCoord.xy / uRes.y * 86.; g = mat2(.8, -.6, .6, .8) * g; float dot_ = length(fract(g) - .5);
    float ring = smoothstep(.62, .30, a);
    c = mix(c, vec3(1., .80, .46), step(dot_, ring * .52) * .75);
    c = mix(c, vec3(1., .96, .80), smoothstep(.262, .258, a));
    // เมฆสองชั้น ขอบคมแบบภาพวาด
    float az = atan(d.x, -d.z);
    for (int i = 0; i < 2; i++) {
      float fi = float(i); vec2 p = vec2(az * (2.2 + fi) + uTime * (.004 + fi * .004) + fi * 9., h * 7.);
      float base = .20 - fi * .17, n = puff(p, 1.7) * .34 - abs(h - base) * (h < base ? 5. : 1.7);
      float e = fwidth(n) * 1.2;
      vec3 cc = mix(vec3(.98, .63, .52), vec3(1., .95, .84), smoothstep(-e, e, puff(p + vec2(.10, -.16), 1.7) * .34 - abs(h - base) * (h < base ? 5. : 1.7) - .055 + (h - base) * .8));
      c = mix(c, cc, smoothstep(.02 - e, .02 + e, n));
    }
    if (uMood > .01) { vec2 q = vec2(az * 22., h * 26.); vec2 i_ = floor(q); float tw = step(.93, hash2(i_)) * smoothstep(.16, .05, length(fract(q) - .3 - .4 * vec2(hash2(i_ + 3.), hash2(i_ + 7.)))) * (.6 + .4 * sin(uTime * 2. + hash2(i_) * 50.)); c = mood(c * (1. - .42 * uMood * smoothstep(.02, .5, h)), 1.); c = mix(c, uHi, tw * smoothstep(.12, .35, h) * uMood); }
    gl_FragColor = vec4(c, 1.);
  }`, { side: T.BackSide, depthWrite: false }); sky.renderOrder = -10;

  // พื้นสนาม
  const disc = new T.CircleGeometry(ARENA + .35, 72).rotateX(-Math.PI / 2);
  old.push(add(disc, `varying vec3 vW; void main(){ vW = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`, `
  uniform float uR; varying vec3 vW;
  float band(float r, float a, float w){ float e = fwidth(r); return smoothstep(w + e, w - e, abs(r - a)); }
  void main(){
    if (length(vW.xz) > uR + .35) discard;
    if (abs(uInk) > .5) { float k = inkWorld(); gl_FragColor = vec4(vec3(uInk > 0. ? 1. - k * .96 : k), 1.); return; }
    vec2 p = vW.xz; float r = length(p), a = atan(p.y, p.x);
    vec3 c = vec3(.96, .82, .62);
    // แผ่นพื้นรูปพัด มีร่องและสีเพี้ยนเล็กน้อยแต่ละแผ่น
    float row = floor(r / 1.45), seg = max(6., row * 8.), q = a / 6.28318 * seg + row * .5;
    c *= .955 + .075 * hash2(vec2(floor(q), row));
    float e = fwidth(r) * .8, gr = abs(fract(r / 1.45 + .5) - .5) * 1.45, ga = abs(fract(q + .5) - .5) / seg * 6.28318 * r;
    float gap = max(smoothstep(.022 + e, .022, gr), r > 1.45 ? smoothstep(.022 + e, .022, ga) : 0.);
    c = mix(c, vec3(.70, .47, .40), gap * .8);
    // ตราหมัดกลางลาน
    float star = r * (1. + .30 * cos(a * 5. + 1.5708));
    c = mix(c, vec3(.87, .24, .23), smoothstep(1.18 + e, 1.18, r) * .92);
    c = mix(c, vec3(1., .91, .72), smoothstep(.74 + e, .74, star));
    c = mix(c, vec3(.87, .24, .23), band(r, 1.38, .045));
    // แถบเตือนใกล้ขอบ
    float R = uR;
    float inb = smoothstep(R - .62 - e, R - .62, r), st = step(.5, fract(a / 6.28318 * 60. + r * .9));
    c = mix(c, mix(vec3(.17, .13, .21), vec3(1., .74, .16), st), inb);
    c = mix(c, vec3(.17, .13, .21), max(band(r, R - .62, .035), smoothstep(R + .02, R + .04, r)));
    float shade = smoothstep(2., 9., r) * .10; c = mix(c, c * vec3(.95, .72, .76), shade * 3. * step(length(fract(p * 7.) - .5), shade * 3.));
    c = mix(c, mood(c, 1.), .72);
    // น้ำแข็ง: พื้นเงา รอยไถล และแสงวาบเฉียง
    if (uIce > .01) { float sh = noise(p * 1.3) * .6 + noise(p * 3.1 + 5.) * .4, vein = smoothstep(.035, .0, abs(noise(p * .9 + 11.) - .5)) * .7, gl = smoothstep(.72, .95, sin((p.x * .8 + p.y) * 1.1 + sh * 2.2 + cameraPosition.x * .6)); c = mix(c, mix(vec3(.55, .84, .95), vec3(.86, .97, 1.), smoothstep(.42, .60, sh)), uIce * .66 * (1. - inb)); c = mix(c, vec3(1.), max(vein, gl * .55) * uIce * (1. - inb)); }
    gl_FragColor = vec4(c, 1.);
  }`, {}, { uR: land }));

  // ของแข็งในฉากทั้งหมดรวมเป็นชิ้นเดียว
  const b = new Build(), base = new Build(), rock = new T.IcosahedronGeometry(1, 1), box = new T.BoxGeometry(1, 1, 1), cyl = new T.CylinderGeometry(1, 1, 1, 14), cone = new T.ConeGeometry(1, 1, 9), tor = new T.TorusGeometry(1, .1, 8, 40), ball = new T.SphereGeometry(1, 16, 12);
  base.add(new T.CylinderGeometry(ARENA + .35, ARENA - .1, .7, 72, 1, true), '#e8a06a', { at: [0, -.35, 0] });
  base.add(new T.CylinderGeometry(ARENA - .1, ARENA - 1.6, .5, 40, 1, true), '#7d4460', { at: [0, -.95, 0] });
  base.add(new T.ConeGeometry(ARENA - 1.6, 9, 11, 3), '#8a4d63', { at: [0, -5.7, 0], rot: [Math.PI, 0, 0] });
  for (let i = 0; i < 9; i++) { const a = i * .7 + .3; base.add(new T.ConeGeometry(1.1, 3 + i % 3, 6), '#744058', { at: [Math.sin(a) * 6.2, -2.8 - i % 3 * .5, Math.cos(a) * 6.2], rot: [Math.PI, a, 0] }); }
  const isle = (x, y, z, s, f) => {
    const A = (g, c, o = {}) => b.add(g, c, { ...o, at: (o.at || [0, 0, 0]).map((v, i) => v * s + [x, y, z][i]), scale: (o.scale || [1, 1, 1]).map(v => v * s) });
    A(cyl, '#8fc06a', { scale: [3, .5, 3] }); A(cone, '#93566a', { at: [0, -2.4, 0], scale: [2.9, 4.4, 2.9], rot: [Math.PI, 0, 0] }); f(A);
  };
  // เกาะศาลเจ้า
  isle(-23, 3, -36, 1.5, A => { const r = '#e23a3a'; for (const s of [-1, 1]) A(cyl, r, { at: [s * 1.5, 2, 0], scale: [.2, 3.8, .2] }); A(box, '#33263c', { at: [0, 4.15, 0], scale: [4.6, .32, .6] }); A(box, r, { at: [0, 3.85, 0], scale: [4.2, .3, .45] }); A(box, r, { at: [0, 3.05, 0], scale: [3.5, .24, .3] }); A(ball, '#ff9bb0', { at: [-2.2, 1.5, -1], scale: [1.1, .9, 1.1] }); A(ball, '#ffb4c2', { at: [2.4, 1.1, -.8], scale: [.8, .7, .8] }); });
  // เกาะเมืองอนาคต
  isle(24, 5, -40, 1.7, A => { [[-1.2, 5, .7, '#3b7f95'], [.2, 7.5, .8, '#2e6680'], [1.5, 4, .7, '#4f97a5']].forEach(([X, h, w, c]) => { A(box, c, { at: [X, h / 2, 0], scale: [w, h, w] }); for (let k = 1; k < h; k++) A(box, '#ffe27a', { at: [X, k, w * .5], scale: [w * .72, .22, .06] }); }); A(tor, '#ffe27a', { at: [.2, 5.4, 0], rot: [1.3, .3, 0], scale: [2.6, 2.6, 2.6] }); A(cone, '#e23a3a', { at: [.2, 8.6, 0], scale: [.16, 2.4, .16] }); });
  // เกาะปราสาท
  isle(5, 9, -62, 2.2, A => { const w = '#f0dcc0', r = '#4b6fa8'; for (const [X, h] of [[-1.7, 3], [1.7, 3], [0, 4.6]]) { A(cyl, w, { at: [X, h / 2, 0], scale: [.72, h, .72] }); A(cone, r, { at: [X, h + .9, 0], scale: [1, 1.9, 1] }); } A(box, w, { at: [0, 1.1, 0], scale: [3.4, 2, 1] }); });
  // เกาะเครื่องจักร
  isle(-42, 12, -50, 1.8, A => { A(cyl, '#c98a3c', { at: [0, 3, 0], rot: [Math.PI / 2, 0, 0], scale: [2.1, .6, 2.1] }); for (let i = 0; i < 10; i++) { const a = i * .628; A(box, '#c98a3c', { at: [Math.cos(a) * 2.3, 3 + Math.sin(a) * 2.3, 0], rot: [0, 0, a], scale: [.8, .6, .6] }); } A(cyl, '#5b3a4a', { at: [0, 3, .1], rot: [Math.PI / 2, 0, 0], scale: [1.1, .66, 1.1] }); });
  // เศษหินลอยรอบลาน และดาวแหวน
  for (let i = 0; i < 16; i++) { const a = i * 2.399, r = 13 + i % 5 * 2.6, s = .35 + (i * 7 % 5) * .18; b.add(rock, i % 3 ? '#a86472' : '#d58a5c', { at: [Math.sin(a) * r, -2.5 + (i * 5 % 7) * .7, Math.cos(a) * r], scale: [s, s * 1.4, s], rot: [i, i * 2, 0] }); }
  b.add(ball, '#e8705a', { at: [46, 34, -88], scale: [8, 8, 8] }); b.add(tor, '#ffd98c', { at: [46, 34, -88], rot: [1.25, .35, 0], scale: [14, 14, 6] });
  const SQ = `q.xz *= (uR + .35) / ${(ARENA + .35).toFixed(2)};`;
  const VS = o => `attribute vec3 color; attribute vec3 sn; varying vec3 vN, vC, vW; uniform float uOut; uniform vec2 uRes_; uniform float uR, uWide; void main(){ vN = normal; vC = color; vec3 q = position; ${o} vW = q; gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.); }`;
  for (const [g, o] of [[b.done(), 'if (dot(q.xz, q.xz) < 700.) q.xz *= uWide;'], [base.done(), SQ]]) { let mine = o === SQ ? old : [];
  if (LOOK && mine !== old) mine = far; mine.push(add(g, VS(o), `varying vec3 vN, vC, vW; void main(){ vec3 N = normalize(vN), V = normalize(cameraPosition - vW); float d = dot(N, ${LIGHT}), rim = 1. - max(dot(N, V), 0.);
    if (abs(uInk) > .5) { float k = inkWorld(); float body = step(.1, d); vec3 bg = vec3(uInk > 0. ? 1. : 0.); gl_FragColor = vec4(mix(abs(bg - .78 * (1. - body)), 1. - bg, k), 1.); return; }
    vec3 c = mood(toon(vC, d, rim * .8, vW.y), .8); float dist = length(cameraPosition - vW);
    c = mix(c, mood(${HAZE} * (1. - .35 * uMood), 1.), clamp((dist - 22.) / 95., 0., .62)); c = mix(c, mood(vec3(.98, .66, .52), 1.), smoothstep(-1.5, -10., vW.y) * .8);
    gl_FragColor = vec4(c, 1.); }`, {}, { uR: land, uWide: wide }));
  // เส้นขอบเฉพาะของในฉาก ใช้การขยายผิวแบบเดียวกับตัวละคร
  mine.push(add(g, `attribute vec3 sn; varying float vD; uniform vec2 uRes; uniform float uR, uWide; void main(){ vec3 q = position; ${o} vec4 p = projectionMatrix * viewMatrix * vec4(q, 1.); vec2 d = (projectionMatrix * viewMatrix * vec4(sn, 0.)).xy; p.xy += normalize(d + 1e-5) * 2.4 / uRes * 2. * min(p.w, 16.); vD = p.w; gl_Position = p; }`,
    `varying float vD; void main(){ vec3 c = mix(vec3(.25, .12, .22), mood(${HAZE} * (1. - .35 * uMood), 1.), clamp((vD - 16.) / 80., 0., .7)); gl_FragColor = vec4(uInk > .5 ? vec3(0.) : uInk < -.5 ? vec3(1.) : c, 1.); }`, { side: T.BackSide }, { uR: land, uWide: wide }));
  }

  // หน้าตาแบบใหม่มีเฉพาะลานกลม ฉากอื่นยังเป็นฟ้าเดิม
  const fresh = LOOK ? duskWorld(add, Build, U, land) : null, warm = [sky, ...far];
  // ฉากไหนก็ตาม: พื้นของ tick ก่อน แผ่นไหลระหว่างสอง tick   เศษหินรอบลานถอยออกไปให้พ้นพื้นที่กว้างขึ้น
  return { set(w, was, a) { land.value = w.R; const on = plate.set(w, was, a); if (fresh) { for (const m of fresh) m.visible = !on; for (const m of warm) m.visible = on; for (const m of old) m.visible = false; } else for (const m of old) m.visible = !on; const b = on && boundsOf(ground(w)); wide.value = on ? Math.max(1, wide.value, (Math.max(b.w + Math.abs(b.x), b.h + Math.abs(b.z)) + 4) / 13) : 1; } };
}
