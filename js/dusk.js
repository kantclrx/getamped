// ลานกลมในหน้าตาแบบใหม่ (ค่าปกติ): ฟ้าวาดมือสีเย็น เมฆก้อนใหญ่สองข้าง เว้นกลางให้โล่ง พื้นเรียบ คนกับเอฟเฟกต์จึงเด้งออกมา
import * as T from '../vendor/three.module.min.js';
import { LIGHT } from './look.js'; import { ARENA } from './sim.js';

// ลายเดียวกลางพื้น ใช้ร่วมกันทั้งลานกลมกับฉากอื่น
export const COMPASS = `vec3 compass(vec3 c, float r, float a, float e){
    float leaf = r - 5.1 * pow(abs(cos(a * 2.)), 1.7), tip = r - 3.3 * pow(abs(sin(a * 2.)), 3.), le = fwidth(leaf) + .004, te = fwidth(tip) + .004;
    c = mix(c, vec3(.375, .565, .585), smoothstep(te, -te, tip)); c = mix(c, vec3(.300, .480, .535), smoothstep(le, -le, leaf)); c = mix(c, vec3(.700, .820, .740), smoothstep(.045 + le, .045, abs(leaf + .16)) * step(1.5, r) * .85);
    float star = r * (1. + .30 * cos(a * 5. + 1.5708)); c = mix(c, vec3(.700, .820, .740), smoothstep(1.50 + e, 1.50, r)); c = mix(c, vec3(.205, .360, .430), smoothstep(1.41 + e, 1.41, r)); c = mix(c, vec3(.860, .900, .780), smoothstep(.86 + e, .86, star));
    return c; }`;
const FAR = 'vec3(.38, .60, .80)', PI = '3.14159265';
// เมฆอบเป็นผ้าใบครั้งเดียวตอนเปิด ทุกเฟรมแค่หยิบมาตัดขอบ จึงเบากว่าฟ้าเดิม   ช่องสี: เมฆใกล้ (รูปทรง แสง) เมฆไกล (รูปทรง แสง)
const BAKE = `
varying vec2 vU;
float fbm(vec2 p){ return noise(p) * .5 + noise(p * 2.1 + 3.) * .27 + noise(p * 4.3 + 9.) * .15 + noise(p * 8.7 + 1.) * .08; }
void blob(vec2 p, vec2 c, float r, inout float d, inout float l){ vec2 q = p - c; float e = r - length(q); if (e > d) { d = e; l = 1. - length(q / r - vec2(.32, .44)); } }
// เมฆหนึ่งก้อน = วงใหญ่หนึ่ง กับปุยเล็กเกาะด้านบนอีกสี่
void puffy(vec2 p, vec2 c, float r, float k, inout float d, inout float l){ blob(p, c, r, d, l); for (int j = 0; j < 4; j++) { float J = float(j), a = 1.57 + (J - 1.5) * .72 + (hash(k + J * 3.7) - .5) * .6; blob(p, c + r * (.74 + .16 * hash(k * 1.3 + J)) * vec2(cos(a), sin(a)), r * (.30 + .18 * hash(k + J * 9.1)), d, l); } }
void main(){
  vec2 p = vec2((vU.x - .5) * 3.14159, vU.y - .45), w = p + (vec2(fbm(p * 5.), fbm(p * 5. + 40.)) - .5) * .022; float d = -9., l = 0., D = -9., L = 0.;
  // กล้องเห็นฟ้าแค่แถบรอบขอบฟ้า เมฆก้อนใหญ่จึงลอยขึ้นมาจากข้างล่างสองข้าง กลางเว้นต่ำไว้ให้คนเด่น
  for (int k = 0; k < 6; k++) { float K = float(k), x = K < .5 ? -.60 : K < 1.5 ? .66 : K < 2.5 ? -1.22 : K < 3.5 ? 1.30 : K < 4.5 ? -.16 : .26, H = K < .5 ? .42 : K < 1.5 ? .36 : K < 2.5 ? .66 : K < 3.5 ? .60 : K < 4.5 ? .17 : .13, B = K < 1.5 ? .265 : K < 3.5 ? .32 : .19;
    if (abs(p.x - x) < B + .30) for (int i = 0; i < 16; i++) { float t = float(i) / 15., h = hash(float(i) * 1.7 + K * 31.), s = hash(float(i) * 3.1 + K * 7.) - .5; puffy(w, vec2(x + s * 2. * B * (1. - t * .62), -.36 + t * H), mix(.105, .050, t) * (.72 + .56 * h), h * 91. + K, d, l); } }
  for (int i = 0; i < 40; i++) { float h = hash(float(i) * 2.3 + 5.), x = (float(i) / 39. - .5) * 3.3; puffy(w, vec2(x + (h - .5) * .06, -.080 + .026 * sin(x * 5. + 1.) + h * .020), .026 + .034 * hash(float(i) * 5.1), h * 53., D, L); }
  d = max(d, -.27 - p.y); l += (p.y + .10) * 1.9; L += (p.y + .06) * 3.;
  gl_FragColor = vec4(clamp(d * 8. + .5, 0., 1.), clamp(l * .4 + .5, 0., 1.), clamp(D * 14. + .5, 0., 1.), clamp(L * .4 + .5, 0., 1.));
}`;

// all = เห็นทุกฉาก   ring = เฉพาะลานกลม
export function duskWorld(add, Build, U, land, wide) {
  const parts = [], ring = [], sheet = new T.WebGLRenderTarget(2048, 640, { depthBuffer: false }), tx = { value: sheet.texture }; sheet.texture.wrapS = T.MirroredRepeatWrapping; sheet.texture.generateMipmaps = false;
  let stale = true;
  const bake = gl => {
    stale = false; const s = new T.Scene(), c = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), was = gl.getRenderTarget(), auto = gl.autoClear, g = new T.PlaneGeometry(2, 2);
    const m = add(g, 'varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0., 1.); }', BAKE, { depthTest: false, depthWrite: false }); m.removeFromParent(); s.add(m); gl.setRenderTarget(sheet); gl.render(s, c); gl.setRenderTarget(was); gl.autoClear = auto; g.dispose(); m.material.dispose();
  };
  const sky = add(new T.SphereGeometry(150, 32, 20), `varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }`, `
  varying vec3 vD; uniform sampler2D uSky;
  float cut(float v, float at){ float e = fwidth(v) * .9 + .004; return smoothstep(at - e, at + e, v); }
  void main(){
    if (abs(uInk) > .5) { float k = inkWorld(); gl_FragColor = vec4(vec3(uInk > 0. ? 1. - k * .96 : k), 1.); return; }
    vec3 d = normalize(vD); float h = d.y, az = atan(d.x, -d.z);
    vec3 c = mix(vec3(.56, .78, .86), vec3(.22, .52, .78), smoothstep(-.05, .11, h)); c = mix(c, vec3(.08, .22, .52), smoothstep(.08, .50, h));
    vec2 q = vec2(az / ${PI} + .5, h + .45); vec4 F = texture2D(uSky, q), S = texture2D(uSky, q + vec2(uTime * .00008, 0.));
    // ทะเลหมอกใต้ขอบฟ้า แล้วเมฆไกล แล้วเมฆใกล้ที่จมหายลงข้างล่าง
    c = mix(c, mix(vec3(.36, .58, .80), vec3(.12, .27, .55), smoothstep(-.07, -.36, h)), smoothstep(-.03, -.075, h));
    c = mix(c, mix(mix(vec3(.42, .64, .82), vec3(.66, .84, .91), cut(F.w, .55)), vec3(.36, .58, .80), smoothstep(-.03, -.10, h)), cut(F.z, .5));
    vec3 near = mix(vec3(.40, .61, .82), vec3(.62, .80, .91), cut(S.y, .50)); near = mix(near, vec3(.90, .95, .96), cut(S.y, .67)); near = mix(near, mix(vec3(.22, .42, .70), vec3(.12, .28, .56), smoothstep(-.12, -.40, h)), smoothstep(.03, -.17, h)); c = mix(c, near, cut(S.x, .5));
    if (uMood > .01) { vec2 g = vec2(az * 22., h * 26.), i_ = floor(g); float tw = step(.93, hash2(i_)) * smoothstep(.16, .05, length(fract(g) - .3 - .4 * vec2(hash2(i_ + 3.), hash2(i_ + 7.)))) * (.6 + .4 * hash2(i_ + 11.)); c = mood(mix(vec3(.30), c, .66) * (1. - .30 * uMood * smoothstep(.02, .5, h)), 1.); c = mix(c, uHi, tw * smoothstep(.12, .35, h) * uMood); }
    gl_FragColor = vec4(c, 1.);
  }`, { side: T.BackSide, depthWrite: false }, { uSky: tx }); sky.renderOrder = -10; sky.name = 'sky'; parts.push(sky);
  sky.onBeforeRender = gl => { if (stale) bake(gl); }; globalThis.addEventListener?.('webglcontextrestored', () => stale = true, true);

  // พื้น: แผ่นหินใหญ่สีเดียว ร่องบาง
  ring.push(add(new T.CircleGeometry(ARENA + .35, 72).rotateX(-Math.PI / 2), `varying vec3 vW; void main(){ vW = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`, `
  uniform float uR; varying vec3 vW; ${COMPASS}
  void main(){
    vec2 p = vW.xz; float r = length(p); if (r > uR + .35) discard;
    if (abs(uInk) > .5) { float k = inkWorld(); gl_FragColor = vec4(vec3(uInk > 0. ? 1. - k * .96 : k), 1.); return; }
    float a = atan(p.y, p.x), e = fwidth(r) * .8, aa = e / max(r, .05);
    // สีเขียวหยกหม่น เข้มพอให้คนกับเอฟเฟกต์เด่น   ลายเดียวทั้งลาน: เข็มทิศสี่จักรวาลรอบดาว   ไม่มีอะไรบนพื้นขยับ
    vec3 c = vec3(.455, .640, .625); float row = floor((r + .25) / 2.2), seg = row * 6., q = a / 6.28318 * seg + row * .5; c *= .98 + .04 * hash2(vec2(floor(q), row));
    float gr = abs(fract((r + .25) / 2.2 + .5) - .5) * 2.2, ga = abs(fract(q + .5) - .5) / max(seg, 1.) * 6.28318 * r;
    c = mix(c, vec3(.355, .535, .545), max(smoothstep(.016 + e, .016, gr), row > .5 ? smoothstep(.016 + e, .016, ga) : 0.) * step(.5, r) * .8);
    c = compass(c, r, a, e);
    // แถบเตือนใกล้ขอบ
    float R = uR, inb = smoothstep(R - .50 - e, R - .50, r); c = mix(c, mix(vec3(.17, .20, .34), vec3(.93, .70, .28), step(.5, fract(a / 6.28318 * 48. + r * .9))), inb); c = mix(c, vec3(.17, .20, .34), max(smoothstep(.03 + e, .03, abs(r - R + .50)), smoothstep(R + .02, R + .04, r)));
    c = mix(c, mood(c, 1.), .72);
    if (uIce > .01) { float s = noise(p * 1.3) * .6 + noise(p * 3.1 + 5.) * .4, vein = smoothstep(.035, .0, abs(noise(p * .9 + 11.) - .5)) * .7, gl = smoothstep(.72, .95, sin((p.x * .8 + p.y) * 1.1 + s * 2.2 + cameraPosition.x * .6)); c = mix(c, mix(vec3(.55, .84, .95), vec3(.86, .97, 1.), smoothstep(.42, .60, s)), uIce * .66 * (1. - inb)); c = mix(c, vec3(1.), max(vein, gl * .55) * uIce * (1. - inb)); }
    gl_FragColor = vec4(c, 1.);
  }`, {}, { uR: land }));

  // หินลอย: เหลี่ยมใหญ่แบบระบายแปรง ไม่ใช่กรวยเรียบ
  const crag = (R, H, seed, n = 9, m = 5) => { const P = [], I = [], h = k => { const q = Math.sin(k * 127.1 + seed * 31.7) * 43758.5453; return q - Math.floor(q); };
    for (let j = 0; j <= m; j++) for (let i = 0; i < n; i++) { const t = j / m, a = (i + (j % 2) * .5) / n * 6.2832, r = R * (1 - t) ** .72 * (j ? .74 + .44 * h(i * 7 + j * 13) : 1) + .02; P.push(Math.sin(a) * r, -t * H * (j && j < m ? .84 + .3 * h(i * 3 + j) : 1), Math.cos(a) * r); if (j < m) { const o = j * n + i, q = j * n + (i + 1) % n; if (j % 2) I.push(o, o + n, q + n, o, q + n, q); else I.push(o, o + n, q, q, o + n, q + n); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); const f = g.toNonIndexed(); f.computeVertexNormals(); return f; };
  const b = new Build(), base = new Build(), box = new T.BoxGeometry(1, 1, 1), cyl = new T.CylinderGeometry(1, 1, 1, 12), cone = new T.ConeGeometry(1, 1, 8), tor = new T.TorusGeometry(1, .07, 6, 32), ball = new T.IcosahedronGeometry(1, 1), M = Math.PI;
  base.add(new T.CylinderGeometry(ARENA + .35, ARENA - .05, .6, 72, 1, true), '#5f6f96', { at: [0, -.30, 0] }).add(crag(ARENA - .05, 9, 3, 22, 6), '#4d5c86', { at: [0, -.58, 0] });
  const isle = (x, y, z, s, seed, f) => { const A = (g, c, o = {}) => b.add(g, c, { ...o, at: (o.at || [0, 0, 0]).map((v, i) => v * s + [x, y, z][i]), scale: (o.scale || [1, 1, 1]).map(v => v * s) }); A(crag(3.1, 4.2, seed), '#5d6d99', { at: [0, .1, 0] }); A(cyl, '#6fa08f', { at: [0, .16, 0], scale: [3.12, .22, 3.12] }); f(A); };
  // ศาลเจ้า เมือง ปราสาท เครื่องจักร: สี่จักรวาลเดิม ถอยไกลเป็นฉากหลังสีหม่น
  isle(-25, -1.5, -46, 1.5, 1, A => { const r = '#b9505f'; for (const s of [-1, 1]) A(cyl, r, { at: [s * 1.5, 2, 0], scale: [.17, 3.8, .17] }); A(box, '#39406b', { at: [0, 4.15, 0], scale: [4.8, .26, .6] }); A(box, r, { at: [0, 3.86, 0], scale: [4.2, .26, .42] }); A(box, r, { at: [0, 3.1, 0], scale: [3.5, .2, .28] }); for (const [X, Y, Z, S] of [[-2.2, 1.2, -1, 1.1], [2.3, .9, -.9, .85], [-1.3, .8, -1.8, .8]]) A(ball, '#c58aa6', { at: [X, Y, Z], scale: [S, S * .8, S] }); });
  isle(27, .5, -52, 1.7, 2, A => { for (const [X, h, w, c] of [[-1.5, 4.4, .8, '#4a6f9c'], [-.4, 7.6, .9, '#3f628f'], [.8, 5.6, .8, '#5580a8'], [1.8, 3.4, .7, '#46689a']]) { A(box, c, { at: [X, h / 2, 0], scale: [w, h, w] }); for (let k = 1; k < h; k += 1.2) A(box, '#d9c894', { at: [X, k, w * .5], scale: [w * .7, .16, .05] }); } A(tor, '#d9c894', { at: [-.4, 5.5, 0], rot: [1.3, .3, 0], scale: [2.3, 2.3, 2.3] }); });
  isle(3, 3.5, -92, 2.2, 3, A => { const w = '#9fb4cd', r = '#4f6aa6'; for (const [X, h] of [[-1.7, 3], [1.7, 3], [0, 4.8]]) { A(cyl, w, { at: [X, h / 2, 0], scale: [.66, h, .66] }); A(cone, r, { at: [X, h + 1, 0], scale: [.95, 2.1, .95] }); } A(box, w, { at: [0, 1.1, 0], scale: [3.4, 2, 1] }); });
  isle(-56, 7, -74, 1.8, 4, A => { const g = '#8f86a0'; A(cyl, g, { at: [0, 3, 0], rot: [M / 2, 0, 0], scale: [2.1, .6, 2.1] }); for (let i = 0; i < 10; i++) { const a = i * .628; A(box, g, { at: [Math.cos(a) * 2.3, 3 + Math.sin(a) * 2.3, 0], rot: [0, 0, a], scale: [.8, .6, .6] }); } A(cyl, '#4a4f7d', { at: [0, 3, .1], rot: [M / 2, 0, 0], scale: [1.1, .66, 1.1] }); });
  isle(60, -4, -70, 1.6, 6, A => { for (const [X, h] of [[-1, 2.4], [.3, 3.4], [1.4, 2]]) A(cone, '#5c8f86', { at: [X, h / 2 + .2, 0], scale: [.9, h, .9] }); });
  for (const [x, y, z, s, q] of [[-15, -5, -24, 1.3, 7], [17, -6, -22, 1.6, 8], [-30, 9, -60, 1.5, 9], [38, 13, -80, 2.2, 10], [-19, -8, 14, 1.6, 11], [21, -7, 12, 1.4, 12]]) b.add(crag(s, s * 2, q, 7, 4), '#66769f', { at: [x, y, z] });
  const VS = o => `attribute vec3 color; varying vec3 vN, vC, vW; uniform float uR, uWide; void main(){ vN = normal; vC = color; vec3 q = position; ${o} vW = q; gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.); }`;
  for (const [to, g, o] of [[parts, b.done(), 'if (dot(q.xz, q.xz) < 1000.) q.xz *= uWide;'], [ring, base.done(), `q.xz *= (uR + .35) / ${(ARENA + .35).toFixed(2)};`]]) to.push(add(g, VS(o), `varying vec3 vN, vC, vW; void main(){ float d = dot(normalize(vN), ${LIGHT});
    if (abs(uInk) > .5) { float k = inkWorld(), body = step(.1, d); vec3 bg = vec3(uInk > 0. ? 1. : 0.); gl_FragColor = vec4(mix(abs(bg - .78 * (1. - body)), 1. - bg, k), 1.); return; }
    vec3 c = mix(vC * vec3(.62, .64, .84), vC * 1.12, step(.12, d)); c = mix(c, min(vec3(1.), vC * 1.3 + .05), step(.80, d)); float dist = length(cameraPosition - vW);
    c = mix(c, ${FAR}, clamp((dist - 14.) / 60., 0., .80)); c = mix(c, vec3(.20, .38, .66), smoothstep(-2., -13., vW.y) * .75); gl_FragColor = vec4(mood(c, .85), 1.); }`, {}, { uR: land, uWide: wide }));
  return { all: parts, ring };
}
