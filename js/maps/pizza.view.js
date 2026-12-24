// ภาพพิซซ่ายักษ์: หน้าพิซซ่า รอยกัดที่ขอบ มือยักษ์ที่มาหยิบ และชีสยืด
// มืออ่านท่าจากความจำของฉากโดยตรง (เหงากี่ส่วน ดึงไปแล้วกี่ tick) ย้อนเวลาออนไลน์แล้วมือจึงไม่เพี้ยน   ท่าชูชิ้นขึ้นไปกินเป็นภาพอย่างเดียว ชิ้นนั้นไม่มีใครเหยียบได้แล้ว
import * as T from '../../vendor/three.module.min.js'; import { Build } from '../rig.js'; import { INK, SHADE, LIGHT, shared } from '../look.js'; import { SKINS } from '../ground.view.js'; import { SLICES, BIG, MID, PULL, GRIP, FAR, pulled, need, sliceAt } from './pizza.js'; import { LOOK } from '../style.js';
const C = (was, now) => LOOK ? now : was; // สีเดิม กับสีในหน้าตาแบบใหม่ (?look=new)
const PI = Math.PI, HALF = PI / SLICES, V3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, u) => a + (b - a) * u, ease = u => u * u * (3 - 2 * u), damp = (k, dt) => 1 - Math.exp(-k * dt), mid = i => (i + .5) * 2 * HALF;
const SKIN = C('#57b9b4', '#a394e6'), SKIN2 = C('#7fd6cd', '#c2b5f5'), NAIL = '#fff1c4', CLOTH = C('#f0415c', '#d8475f'), TRIM = '#fff6e4', SAUCE = C('#d9402c', '#7f9a55'), CHEESE = C('#ffd257', '#7f9a62'), CRUST = C('#e39a4a', '#b88a62'), PEP = C('#c8402f', '#8a4652'), DOUGH = C('#fbe0a4', '#d9cba6'), HAIRS = C('#23605f', '#4b3f86');
// ชิ้นที่ตีกรอบ: x = ชิ้นที่เรายืน y = ชิ้นที่มือกำลังไปจริงๆ   ที่เหลือมีแค่รอยกัด
shared.uAim = { value: new T.Vector2(-1, -1) };
SKINS.pizza = {
  deep: .75, lip: 'mix(.33, .02, -y / .75)',
  side: `vec3 wall(vec2 p, float y, float along){ float drip = -.16 - .34 * pow(.5 + .5 * sin(along * 2.3 + sin(along * .9) * 2.), 3.); return ${C('y > drip ? vec3(1., .82, .32) : y > -.46 ? vec3(.99, .86, .62) : vec3(.86, .55, .27)', 'y > drip ? vec3(.80, .82, .66) : y > -.46 ? vec3(.78, .70, .55) : vec3(.60, .44, .33)')}; }`,
  top: `uniform vec2 uAim;
  float disc_(vec2 q, vec2 c, float r){ return length(q - c) - r; }
  vec3 skin(int top, vec2 L, vec2 P, float d, vec4 M, float e){
    const float H = ${HALF.toFixed(6)}; vec4 B = top < 0 ? vec4(0.) : uG[top * 3 + 1]; bool pie = top >= 0 && mod(B.w, 2.) > .5; float a = pie ? atan(B.y, B.z) : atan(P.x, P.y), id = mod(floor(mod(a + 6.28318, 6.28318) / (2. * H)), ${SLICES}.), r = pie ? length(L) : length(P), th = pie ? atan(L.x, L.y) : mod(atan(P.x, P.y) + 6.28318, 2. * H) - H;
    vec3 ink = vec3(.17, .13, .21), c; vec2 q = vec2(sin(th), cos(th)) * r, s = q + id * 7.3; float n = noise(s * 1.1), hot = M.y;
    // ชีส: ฟองไหม้ๆ กับมันเยิ้ม   แบบใหม่เป็นหน้าเพสโต้เขียวหม่น ชีสละลายเป็นดวงใหญ่ คนเสื้อแดงเสื้อเหลืองจึงเด่น
    ${C('c = mix(vec3(1., .80, .33), vec3(1., .88, .50), smoothstep(.45, .55, noise(s * .7 + 9.))); c = mix(c, vec3(.95, .62, .22), smoothstep(.76, .80, n) * .75);', 'c = mix(vec3(.440, .585, .400), vec3(.545, .665, .480), smoothstep(.56 - e, .56 + e, noise(s * .55 + 9.)));')}
    if (M.x > 2.5) { // กลางชีส ไม่มีวันโดนกิน: ตราหมัดเขียนด้วยซอส
      float R = length(L), star = R * (1. + .30 * cos(atan(L.y, L.x) * 5. + 1.5708)); ${C('c = mix(vec3(1., .93, .66), vec3(1., .86, .46), smoothstep(-.05, .05, sin(R * 5. + atan(L.y, L.x) * 2.)));', 'c = vec3(.330, .480, .400);')} ${C('c = mix(c, vec3(.86, .22, .16), smoothstep(.07 + e, .07, abs(R - 1.75))); c = mix(c, vec3(.86, .22, .16), smoothstep(1.05 + e, 1.05, star));', 'c = mix(c, vec3(.80, .85, .68), max(smoothstep(.05 + e, .05, abs(R - 1.75)), smoothstep(1.05 + e, 1.05, star)));')} return mix(c, ink, smoothstep(.05 + e, .05, ${MID} - R)); }
    // เปปเปอโรนี มะกอก ใบโหระพา สลับด้านทีละชิ้น
    float f = mod(id, 2.) < .5 ? 1. : -1.; vec2 g = vec2(q.x * f, q.y); float p1 = min(min(disc_(g, vec2(-1.75, 8.7), .92), disc_(g, vec2(1.55, 7.1), .86)), min(disc_(g, vec2(-.35, 5.3), .80), disc_(g, vec2(2.35, 9.6), .62)));
    vec3 ${C('pep = mix(vec3(.93, .50, .32), vec3(.85, .38, .26), smoothstep(-.16, -.10, p1)); pep = mix(pep, vec3(.98, .62, .42), step(.72, noise(s * 3.1)) * step(p1, -.2));', 'pep = mix(vec3(.560, .345, .375), vec3(.480, .280, .330), smoothstep(-.16, -.13, p1));')} c = mix(c, pep, smoothstep(e, 0., p1)); c = mix(c, ${C('vec3(.62, .24, .22), smoothstep(.03 + e, .03, abs(p1)) * .8', 'vec3(.300, .180, .260), smoothstep(.02 + e, .02, abs(p1)) * .7')});
    float ol = min(disc_(g, vec2(.25, 9.3), .27), min(disc_(g, vec2(-1.0, 6.75), .25), disc_(g, vec2(.75, 3.9), .22))); c = mix(c, ${C('vec3(.45, .32, .34)', 'vec3(.270, .300, .380)')}, smoothstep(.09 + e, .10, abs(ol)));
    vec2 l = g - vec2(-.2, 7.75), l2 = g - vec2(1.0, 8.75); l = vec2(l.x * .8 - l.y * .6, l.x * .6 + l.y * .8); l2 = vec2(l2.x * .6 + l2.y * .8, -l2.x * .8 + l2.y * .6); float lf = min(max(abs(l.x) - .20 + l.y * l.y * .55, abs(l.y) - .6), max(abs(l2.x) - .18 + l2.y * l2.y * .6, abs(l2.y) - .55)); c = mix(c, ${C('vec3(.58, .74, .34)', 'vec3(.310, .470, .330)')}, smoothstep(e, 0., lf)); c = mix(c, ${C('vec3(.36, .52, .28)', 'vec3(.250, .390, .290)')}, smoothstep(.02 + e, .02, abs(lf)));
    // ซอสเยิ้มก่อนถึงขอบ แล้วเป็นขอบแป้งนูน
    float w = r + .16 * sin(th * 26. + id * 2.) + .10 * sin(th * 61.); ${C('c = mix(c, vec3(.88, .27, .17), smoothstep(10.55 - e, 10.55, w));', 'c = mix(c, vec3(.480, .270, .300), smoothstep(10.55 - e, 10.55, w));')} float k = smoothstep(10.95 - e, 10.95, w), u = clamp((r - 10.95) / 1.05, 0., 1.); vec3 ${C('cr = mix(vec3(.78, .45, .20), vec3(.97, .70, .36), smoothstep(.12, .20, u)); cr = mix(cr, vec3(1., .86, .56), smoothstep(.30, .36, u) * smoothstep(.62, .56, u)); cr = mix(cr, vec3(.70, .38, .18), smoothstep(.84, .90, u)); cr = mix(cr, vec3(.62, .32, .16), smoothstep(.74, .79, noise(vec2(th * 24. + id * 5., r * 2.))) * .7);', 'cr = mix(vec3(.540, .390, .320), vec3(.710, .550, .420), smoothstep(.14, .18, u)); cr = mix(cr, vec3(.810, .680, .530), smoothstep(.32, .35, u) * smoothstep(.60, .57, u)); cr = mix(cr, vec3(.500, .350, .300), smoothstep(.86, .89, u));')}
    c = mix(c, cr, k); c = mix(c, ink, smoothstep(.045 + e, .045, abs(w - 10.95)) * .9);
    // รอยกัด 1-2-3-4 ที่ขอบ = อยู่คนเดียวมานานแค่ไหน
    float t = hot > .5 ? 1. : hot / .34; for (int i = 0; i < 4; i++) { float on = clamp(t * 4. - float(i), 0., 1.); if (on <= 0.) break; float R = 1.30 * (.55 + .45 * min(1., on * 4.)); vec2 b = vec2(sin((float(i) - 1.5) * H * .49), cos((float(i) - 1.5) * H * .49)) * 12.15; vec2 m = q - b; float bd = length(m) - R + .13 * abs(sin(atan(m.x, m.y) * 7.));
      vec3 ${C('bite = mix(vec3(1., .95, .80), vec3(.80, .20, .15), smoothstep(-.24, -.16, bd));', 'bite = mix(vec3(.96, .93, .82), vec3(.800, .270, .260), smoothstep(-.22, -.18, bd));')} bite = mix(bite, vec3(.45, .16, .22), smoothstep(-.86, -.94, bd)); c = mix(c, bite, smoothstep(e, 0., bd)); c = mix(c, ink, smoothstep(.06 + e, .06, abs(bd))); }
    // ชิ้นที่กำลังถูกเล็ง: กรอบประวิ่งรอบชิ้น หนาขึ้นตามเวลา
    if (t > .04 && (abs(id - uAim.x) < .5 || abs(id - uAim.y) < .5)) { float ed = min((H - abs(th)) * r, min(r - 2.55, 10.8 - r)), wd = .12 + .26 * t, ${C('run = step(.42, fract((abs(th) * r > (H * r - .6) ? r : th * r) * .55 - uTime * (.4 + t * 1.6)))', 'run = step(.42, fract((abs(th) * r > (H * r - .6) ? r : th * r) * .55 - uTime * .35))')}; c = mix(c, mix(vec3(1., .16, .20), vec3(1., .96, .86), run), smoothstep(wd + e, wd, abs(ed - .12 - wd)) * step(0., ed)); }
    // ใกล้โดนหยิบ: ทั้งชิ้นกะพริบ   แบบใหม่ไม่กะพริบ แดงทึบขึ้นเรื่อยๆ ไล่จากขอบเข้ากลาง (คนเล่นมึนหัว)
    if (hot > .5 || t > .5 && (abs(id - uAim.x) < .5 || abs(id - uAim.y) < .5)) { ${C('float str = step(.5, fract(r * .55 - uTime * 2.4)); c = mix(c, vec3(1., .20, .16), str * (hot > .5 ? .62 : (t - .5) * .9) * (.6 + .4 * step(.5, fract(uTime * (hot > .5 ? 8. : 3.)))));', 'float str = .55 + .45 * step(.5, fract(r * .55)); c = mix(c, vec3(.93, .20, .20), str * step(hot > .5 ? 0. : 12. - (t - .5) * 18., r) * (hot > .5 ? .80 : .55));')} }
    // รอยมีดระหว่างชิ้น และขอบที่ชิ้นข้างๆ หายไปแล้ว
    float cutd = (H - abs(th)) * r; ${C('c = mix(c, c * vec3(1.12, 1.06, .9), smoothstep(.22, .18, cutd));', 'c = mix(c, c * vec3(1.10, 1.08, 1.02), smoothstep(.20, .18, cutd));')} c = mix(c, ink, smoothstep(.04 + e, .04, cutd) * .7);
    if (r < 11.6) { float g2 = -d; ${C('c = mix(c, vec3(.88, .27, .17), smoothstep(.55 + e, .55, g2)); c = mix(c, vec3(1., .95, .78), smoothstep(.30 + e, .30, g2));', 'c = mix(c, vec3(.480, .270, .300), smoothstep(.55 + e, .55, g2)); c = mix(c, vec3(.860, .820, .660), smoothstep(.30 + e, .30, g2));')} c = mix(c, ink, smoothstep(.05 + e, .05, abs(g2 - .55))); }
    return c; }`,
};

// มือสองข้าง ข้างละ 4 ส่วน: แขนกับฝ่ามือ / โคนนิ้ว / ปลายนิ้ว / นิ้วโป้ง   แกน +z ชี้จากพิซซ่าออกไปหาไหล่
const ARM = 0, ROOT = 1, TIP = 2, THUMB = 3, PARTS = 8;
function hands() {
  const b = new Build(), ball = new T.SphereGeometry(1, 18, 12), cap = (r, l) => new T.CapsuleGeometry(r, l, 5, 12).rotateX(PI / 2).translate(0, 0, -l / 2);
  for (const h of [0, 1]) {
    const s = h ? -1 : 1, o = h * 4, add = (p, g, c, at, scale, rot) => b.add(g, c, { bone: o + p, at, scale, rot });
    add(ARM, ball, SKIN, [0, 0, .2], [2.0, .80, 1.75]); add(ARM, ball, SKIN2, [0, .42, .35], [1.45, .48, 1.2]);
    add(ARM, new T.CylinderGeometry(1.0, 1.35, 7, 16).rotateX(PI / 2), SKIN, [0, 0, 4.4]);
    for (const [x, z, r] of [[.5, 3.2, .4], [-.4, 3.6, -.3], [.1, 4.2, .1], [-.7, 2.9, -.6], [.75, 4.1, .6]]) add(ARM, new T.ConeGeometry(.09, .75, 5), HAIRS, [x, .98, z], [1, 1, 1], [.7, 0, r]); // ขนแขน
    add(ARM, new T.CylinderGeometry(1.75, 1.75, .9, 18).rotateX(PI / 2), TRIM, [0, 0, 5.4]); add(ARM, new T.CylinderGeometry(1.6, 2.3, 9, 18).rotateX(PI / 2), CLOTH, [0, 0, 10.2]);
    for (let i = 0; i < 9; i++) add(ARM, ball, TRIM, [Math.sin(i * 2.4) * 1.75, Math.cos(i * 2.4) * 1.75, 6.9 + i * .55], [.34, .34, .34]);
    for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 1.02, l = [1.0, 1.3, 1.25, .85][h ? 3 - i : i]; add(ARM, ball, SKIN2, [x, .34, -1.05], [.52, .46, .5]); add(ROOT, cap(.47, l), SKIN, [x, 0, 0]); add(TIP, cap(.43, l * .7), SKIN, [x, 0, .15 + 1.15 - l]); const z = .15 + 1.15 - l - l * .7; add(TIP, ball, NAIL, [x, .30, z - .12], [.28, .16, .34]); add(TIP, ball, SAUCE, [x, -.22, z - .12], [.36, .26, .38]); }
    add(THUMB, cap(.52, 1.1), SKIN, [0, 0, 0]); add(THUMB, cap(.46, .5), SKIN, [0, 0, -1.0]); add(THUMB, ball, NAIL, [s * .1, .33, -1.75], [.32, .16, .36]);
  }
  return b.done();
}
// ชิ้นที่มือชูขึ้นไปกิน ชี้ปลายไปทาง -z ขอบอยู่ที่ 0
function piece() {
  const b = new Build(), N = 10, tri = (r0, r1, y0, y1) => { const s = new T.Shape(); s.moveTo(Math.sin(-HALF) * r0, Math.cos(HALF) * r0); for (let i = 0; i <= N; i++) { const a = -HALF + i * 2 * HALF / N; s.lineTo(Math.sin(a) * r1, Math.cos(a) * r1); } for (let i = N; i >= 0; i--) { const a = -HALF + i * 2 * HALF / N; s.lineTo(Math.sin(a) * r0, Math.cos(a) * r0); } return new T.ExtrudeGeometry(s, { depth: y1 - y0, bevelEnabled: false }).rotateX(PI / 2).scale(1, 1, 1).translate(0, y1, 0); };
  const put = (g, c) => b.add(g, c, { at: [0, 0, -BIG] }); put(tri(.01, 11, -.5, 0), CHEESE); put(tri(.01, 11, -.72, -.5), DOUGH); put(tri(11, 12, -.72, .22), CRUST);
  const c = new T.CylinderGeometry(1, 1, .16, 18); for (const [x, z, r] of [[-1.75, 8.7, .92], [1.55, 7.1, .86], [-.35, 5.3, .8], [2.35, 9.6, .62]]) b.add(c, PEP, { at: [x, .06, z - BIG], scale: [r, 1, r] });
  return b.done();
}
// เส้นชีสระหว่างชิ้นที่โดนดึงกับเพื่อนบ้าน   aA = จุดเกาะในแกนของชิ้น   aR = ตามเส้นกี่ส่วน, มุมรอบเส้น, ความอ้วน
function strings() {
  const at = [], A = [], R = [], ix = [], U = 14, K = 6, add = (x, z, fat) => { const o = A.length / 2; for (let i = 0; i <= U; i++) for (let k = 0; k < K; k++) { at.push(0, 0, 0); A.push(x, z); R.push(i / U, k / K * 2 * PI, fat); } for (let i = 0; i < U; i++) for (let k = 0; k < K; k++) { const p = o + i * K + k, q = o + i * K + (k + 1) % K; ix.push(p, q, p + K, q, q + K, p + K); } };
  for (const s of [-1, 1]) for (const [r, f] of [[3.1, 1], [4.2, .7], [5.4, 1.15], [6.7, .8], [7.8, 1.1], [9.1, .75], [10.2, 1]]) add(Math.sin(s * HALF) * r, Math.cos(HALF) * r, f); for (const x of [-.75, -.4, 0, .35, .72]) add(x, 2.25, 1.15 + (x === 0) * .3);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(at, 3)); g.setAttribute('aA', new T.Float32BufferAttribute(A, 2)); g.setAttribute('aR', new T.Float32BufferAttribute(R, 3)); g.setIndex(ix); return g;
}
const COLOR = `if (abs(uInk) > .5) { float k = inkWorld(), b = step(.1, d); vec3 bg = vec3(uInk > 0. ? 1. : 0.); gl_FragColor = vec4(mix(abs(bg - .78 * (1. - b)), 1. - bg, k), 1.); return; } gl_FragColor = vec4(mood(toon(c, d, rim * .8, 0.), .7), 1.);`;

export class View {
  constructor(V) {
    Object.assign(this, { V, lift: .3, back: 1.6, P: Array.from({ length: PARTS }, () => new T.Matrix4()), see: new T.Vector2(), H: [0, 1].map(() => ({ on: 0, i: -1, mode: '', r: 20, y: 6, curl: 0, a: 0 })), was: null, eat: null, badge: [], warned: 0 });
    const mesh = (g, vs, fs, u, o = {}) => { const m = new T.Mesh(g, new T.ShaderMaterial({ uniforms: { ...shared, ...u }, vertexShader: vs, fragmentShader: `precision highp float; uniform float uInk; ${INK}${SHADE}${fs}`, ...o })); m.frustumCulled = false; m.visible = false; V.scene.add(m); return m; };
    const OUT = 'void main(){ gl_FragColor = vec4(abs(uInk) > .5 ? vec3(uInk > 0. ? 0. : 1.) : vec3(.12, .06, .17), 1.); }', LIT = `varying float vS; varying vec3 vN, vC, vW; void main(){ vec2 g = mod(gl_FragCoord.xy, 4.) - 1.5; if (vS > .02 && max(abs(g.x), abs(g.y)) > 2.4 - vS * 1.2) discard; vec3 N = normalize(vN), W = normalize(cameraPosition - vW); float d = dot(N, ${LIGHT}), rim = 1. - max(dot(N, W), 0.); vec3 c = vC; ${COLOR} }`;
    const body = (g, n) => { const at = n ? 'attribute float bone; uniform mat4 uP[8];' : 'uniform mat4 uP;', M = n ? 'uP[int(bone + .5)]' : 'uP', u = { uP: { value: n ? this.P : new T.Matrix4() }, uSee: { value: this.see } }, side = n ? 'vS = bone < 3.5 ? uSee.x : uSee.y;' : 'vS = 0.;'; return { u, m: [mesh(g, `attribute vec3 color; ${at} uniform vec2 uSee; varying float vS; varying vec3 vN, vC, vW; void main(){ ${side} mat4 M = ${M}; vec4 q = M * vec4(position, 1.); vW = q.xyz; vN = mat3(M) * normal; vC = color; gl_Position = projectionMatrix * viewMatrix * q; }`, LIT, u),
      mesh(g, `attribute vec3 sn; ${at} uniform vec2 uRes; void main(){ mat4 M = ${M}; vec4 p = projectionMatrix * viewMatrix * M * vec4(position, 1.); vec2 d = (projectionMatrix * viewMatrix * vec4(mat3(M) * sn, 0.)).xy; p.xy += normalize(d + 1e-5) * 3.2 / uRes * 2. * p.w; gl_Position = p; }`, OUT, u, { side: T.BackSide })] }; };
    this.hand = body(hands(), 1); this.food = body(piece(), 0);
    const g = strings(), u = this.str = { uS: { value: new T.Vector4(0, 1, 0, 1) } }, vs = fat => `attribute vec2 aA; attribute vec3 aR; uniform vec4 uS; varying vec3 vN, vW; varying float vU; void main(){ vec2 f = uS.xy, n = vec2(f.y, -f.x), a0 = n * aA.x + f * aA.y; float d = uS.z, side = step(2.6, length(aA)); vec2 a = a0 * (1. + side * d * .72 / length(aA)); float u = aR.x, m = 4. * u * (1. - u), thin = mix(1., .40 + .6 * pow(abs(u * 2. - 1.), 3.), clamp(d * .9, 0., 1.)) * aR.z * .32 * uS.w * smoothstep(.12, .6, d), sag = (.05 + .16 * d) * m;
      vec2 g = mix(a, a0 + f * d, u); vec3 c = vec3(g.x, .05 - sag, g.y), N = vec3(n.x, 0., n.y) * cos(aR.y) + vec3(0., 1., 0.) * sin(aR.y); vN = N; vU = u; vec4 q = vec4(c + N * (thin + ${fat}), 1.); vW = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }`;
    this.cheese = [mesh(g, vs('0.'), `varying vec3 vN, vW; varying float vU; void main(){ float d = dot(normalize(vN), ${LIGHT}), rim = 0.; ${C('vec3 c = vec3(1., .84, .36);', 'vec3 c = vec3(.90, .88, .70);')} ${COLOR} }`, u), mesh(g, vs('(.026 * step(.001, thin))'), OUT, u, { side: T.BackSide })];
    this.all = [...this.hand.m, ...this.food.m, ...this.cheese]; this.show(true);
  }
  show(on) { for (const m of this.all) m.visible = false; for (const m of this.badge) m.visible = false; this.live = on; this.was = null; this.eat = null; for (const h of this.H) h.on = 0; }
  // ป้ายเหนือหัวคนที่อยู่คนเดียว: มือยักษ์ในวงที่เต็มขึ้นเรื่อยๆ
  sign(i) {
    return this.badge[i] ||= this.V.zones.add(new T.PlaneGeometry(1, 1), this.V.zones.PLAIN, `varying vec2 vU; uniform vec3 uA; void main(){ if (abs(uInk) > .5) discard; vec2 p = (vU * 2. - 1.) * 1.1; float r = length(p), e = fwidth(r) * 1.3, a = atan(p.x, p.y) / 6.28318; if (a < 0.) a += 1.; if (r > 1.04) discard; float t = uA.x;
      vec3 k = vec3(.12, .06, .17), c = k; if (r < .94) c = a < t ? mix(vec3(1., .16, .22), vec3(.16, .66, .86), uA.z) : vec3(1., .93, .84); if (r < .72) c = mix(vec3(1., .88, .46), vec3(1., .62, .3), step(.75, t)${C(' * step(.5, fract(uTime * 5.))', '')});
      vec2 q = p * vec2(1., 1.) + vec2(0., .06); float h = length(max(abs(q - vec2(0., -.16)) - vec2(.17, .10), 0.)) - .14; for (int i = 0; i < 4; i++) { float x = (float(i) - 1.5) * .165, y = .36 - abs(float(i) - 1.3) * .06 - uA.y * .16 * step(.5, fract(uTime * 3. + float(i) * .25)); vec2 m = q - vec2(x, 0.); h = min(h, length(vec2(m.x, m.y - clamp(m.y, -.1, y))) - .075); } vec2 m = q - vec2(-.30, -.12); h = min(h, length(m - vec2(-.62, .78) * clamp(dot(m, vec2(-.62, .78)), 0., .22)) - .085);
      c = mix(c, k, smoothstep(e, 0., h - .06)); c = mix(c, vec3(.34, .73, .70), smoothstep(e, 0., h)); gl_FragColor = vec4(c, smoothstep(1.04, 1.04 - e, r)); }`);
  }
  on(e, w) {
    const { V } = this, s = V.snd, rdy = s.ready(), a = mid(e.n), x = Math.sin(a), z = Math.cos(a);
    if (e.type === 'slice') { if (rdy) { s.bass(.7); s.noise(260, 700, .16, .7, { at: .26, type: 'lowpass' }); for (let i = 0; i < 9; i++) s.tone(150 + i * 26, 210 + i * 34, .09, .12, { at: .42 + i * .1, type: 'triangle', dirty: false, wet: .2 }); } V.shake(.25); const me = w.f[0]; if (!me.out && sliceAt(Math, me.x, me.z) === e.n) { V.warn({ x: me.x, y: 2.9, z: me.z }, 'หนีออกจากชิ้นนี้!'); V.buzz([30, 40, 30]); } else V.tag({ x: x * 8, y: 1.4, z: z * 8 }, 'ขอชิ้นนี้นะ!', 0); }
    if (e.type === 'gulp') { const me = w.f[0], mine = !me.out && me.st === 'fall'; if (rdy) { s.tone(900, 240, .12, .35, { type: 'square', dirty: false }); for (const t of [.55, .82, 1.09]) { s.noise(900, 300, .10, .8, { at: t, type: 'lowpass' }); s.noise(3200, 1600, .05, .35, { at: t }); } s.tone(e.k ? 120 : 95, 62, .5, .5, { at: 1.45, type: 'sawtooth', a: .04, wet: .4 }); } V.tag({ x: x * 9, y: 2.4, z: z * 9 }, e.k ? 'หม่ำทั้งคน!' : 'ง่ำ!', 1); if (mine) V.buzz(60); }
  }
  update(w, prev, a, time, dt, seen, C) {
    if (!this.live) return; const m = w.mem, { cam } = this.V, X = this.x ||= { p: V3(), q: new T.Quaternion(), r: new T.Quaternion(), e: new T.Euler(), s: V3(1, 1, 1), m: new T.Matrix4() }; if (!m?.s) return;
    const up = i => { const s = m.s[i]; return s.up ? s.up + a - 1 : 0; };
    // เพิ่งหลุดไป: เริ่มท่าชูขึ้นไปกิน
    if (this.was) m.s.forEach((s, i) => { const o = this.was[i]; if (s.up > PULL && o > 0 && o <= PULL) { const h = this.H.find(h => h.i === i) || this.H[0]; this.eat = { i, t: 0, h }; } }); this.was = m.s.map(s => s.up); if (this.eat && (this.eat.t += dt) > 1.5) { this.eat.h.on = 0; this.eat.h.i = -1; this.eat = null; }
    // ใครควรมีมือ: ชิ้นที่กำลังโดนดึง แล้วก็ชิ้นที่ใกล้ครบที่สุด (มือมาด้อมๆ รอ)
    const act = m.s.findIndex(s => s.up > 0 && s.up <= PULL), home = m.p.find(c => c.by === 0)?.on, rank = i => m.s[i].t + (i === home ? 1 : 0), want = m.s.map((s, i) => i).filter(i => i === act || !m.s[i].up && m.s[i].t > .35 && (i === home || !m.s.some((s, j) => j !== i && (s.up && s.up <= PULL || s.t > m.s[i].t)))).sort((i, j) => (j === act) - (i === act) || rank(j) - rank(i)).slice(0, this.eat ? 1 : 2), next = act >= 0 ? act : m.s.reduce((b, s, i) => !s.up && s.t > .12 && (b < 0 || s.t > m.s[b].t) ? i : b, -1); shared.uAim.value.set(home ?? -1, next);
    for (const h of this.H) if (h !== this.eat?.h && !want.includes(h.i)) { h.on = Math.max(0, h.on - dt * 5); if (!h.on || h.i >= 0 && want.length > 1) h.i = -1; }
    for (const i of want) if (!this.H.some(h => h.i === i && h !== this.eat?.h)) { const h = this.H.find(h => h !== this.eat?.h && h.i < 0); if (h) { h.i = i; h.on = 0; h.r = BIG + 9; h.y = NaN; h.curl = 0; } }
    this.H.forEach((h, k) => {
      const P = this.P, o = k * 4; if (h.i < 0) { this.see[k ? 'y' : 'x'] = 0; for (let j = 0; j < 4; j++) P[o + j].makeScale(0, 0, 0); return; }
      const e = this.eat?.h === h ? this.eat : null, i = h.i, b = mid(i), sx = Math.sin(b), sz = Math.cos(b), u = up(i), wig = Math.sin(time * 9); let r, y, curl, roll = 0, tilt = 0; const cx = cam.position.x - C.at.x, cz = cam.position.z - C.at.z, near = ease(clamp(((cx * sx + cz * sz) / (Math.hypot(cx, cz) || 1) + .55) / 1.1)); if (!e) h.on = Math.min(1, h.on + dt * 5);
      if (e) { const q = clamp(e.t / .6), g = ease(q), n = e.near ??= near; r = BIG + FAR + g * 5; y = .55 + g * lerp(8.5, -9, n) + Math.max(0, e.t - .6) * lerp(1.5, -6, n); tilt = g * .6; curl = 1; }
      else if (u > 0) { const q = clamp(u / 13), g = q * q; r = lerp(BIG + 1.6, BIG + .15, g) + pulled(u); y = lerp(lerp(3.4, -.6, near), .62, g); curl = clamp((u - 12) / 8); if (u > GRIP) y += Math.sin(time * 60) * .03; }
      else { const t = m.s[i].t; r = BIG + lerp(3.6, 1.6, clamp((t - .35) / .6)) + Math.sin(time * 3) * .15 + near * .9; y = lerp(2.6 + t * .8, -1.5 + t * .7, near) + Math.sin(time * 4.1) * .2; curl = .15 + .15 * wig * wig; roll = Math.sin(time * 2.3) * .08; }
      this.see[k ? 'y' : 'x'] = near; const f = u > 0 || e ? 1 : damp(8, dt); h.r += (r - h.r) * f; h.y = Number.isNaN(h.y) ? (near > .5 ? -6 : 5) : h.y + (y - h.y) * f; h.curl += (curl - h.curl) * (u > 0 || e ? 1 : damp(14, dt));
      // แขนฝั่งไกลลงมาจากฟ้า ฝั่งใกล้กล้องยื่นขึ้นจากข้างล่าง ไม่บังจอ
      const pitch = lerp(-.55, .62, near) * (1 - tilt * .4), S = 1;
      X.q.setFromEuler(X.e.set(pitch, b, roll, 'YXZ')); X.p.set(sx * h.r, h.y, sz * h.r); X.m.compose(X.p, X.q, X.s.setScalar(S)); P[o].copy(X.m);
      const on = (j, x, y, z, rx, ry, rz) => { X.r.setFromEuler(X.e.set(rx, ry, rz, 'YXZ')); P[o + j].compose(X.p.set(x, y, z), X.r, X.s.setScalar(1)); };
      const c = h.curl, w1 = u > 0 || e ? 0 : wig * .22, s = k ? -1 : 1; on(ROOT, 0, .1, -1.1, -pitch * .9 + .55 - c * .95 + w1, 0, 0); P[o + ROOT].premultiply(P[o]); on(TIP, 0, 0, -1.15, -.35 - c * .55 + w1, 0, 0); P[o + TIP].premultiply(P[o + ROOT]); on(THUMB, s * -1.75, -.25, -.1, -pitch * .9 - .15 - c * .25, s * (-.75 + c * .55), 0); P[o + THUMB].premultiply(P[o]);
    });
    for (const q of this.hand.m) q.visible = this.H.some(h => h.i >= 0);
    // ชิ้นที่ชูอยู่: เงยขึ้นแล้วสั้นลงทีละคำ
    const e = this.eat; for (const q of this.food.m) q.visible = !!e; if (e) { const b = mid(e.i), g = ease(clamp(e.t / .55)), bites = e.t < .62 ? 0 : Math.min(3, 1 + Math.floor((e.t - .62) / .27)), k = 1 - bites * .27; X.q.setFromEuler(X.e.set(g * lerp(-.62, .5, e.near || 0), b, Math.sin(e.t * 30) * .03 * bites, 'YXZ')); X.p.set(Math.sin(b) * e.h.r, e.h.y - .55, Math.cos(b) * e.h.r); this.food.u.uP.value.compose(X.p, X.q, X.s.set(1, 1, Math.max(.05, k))); }
    // ชีสยืด แล้วขาดตอนชิ้นหลุด
    const u = act >= 0 ? up(act) : 0, d = pulled(u), on = d > .02 || e && e.t < .22; for (const q of this.cheese) q.visible = !!on; if (on) { const b = mid(d > .02 ? act : e.i); this.str.uS.value.set(Math.sin(b), Math.cos(b), d > .02 ? d : FAR + e.t * 3, d > .02 ? 1 : Math.max(0, 1 - e.t / .22)); }
    // ป้ายคนเหงา
    const N = need(w.time); let mine = 0; m.p.forEach(c => { const f = w.f[c.by], p = seen[c.by], t = c.t / N, was = prev.mem?.p?.find(q => q.by === c.by)?.t ?? c.t, held = c.t <= was, on = f && p && !f.out && t > .06 && c.t >= was && c.on >= 0 && w.phase === 'fight', b = on || this.badge[c.by] ? this.sign(c.by) : null; if (c.by === 0) mine = t; if (!b) return; b.visible = !!on; if (!on) return; const far = Math.hypot(p.x - cam.position.x, p.y - cam.position.y, p.z - cam.position.z);
      b.position.set(p.x, p.y + 2.65 + (t > .7 ? Math.abs(Math.sin(time * 14)) * .14 : 0), p.z); b.quaternion.copy(cam.quaternion); b.scale.setScalar(clamp(far / 12, .6, 1.4) * (c.by ? .8 : 1.05)); b.u.uA.value.set(t, t > .5 && !held ? 1 : 0, held ? 1 : 0); if (!c.by && !held && t > .25 && !this.told) { this.told = 1; this.V.warn({ x: p.x, y: 2.9, z: p.z }, 'อยู่คนเดียว มือเล็งชิ้นนี้!'); } });
    if (mine > .5 && !this.warned) { this.warned = 1; this.V.warn({ x: seen[0].x, y: 2.9, z: seen[0].z }, 'รีบไปหาคนอื่น!'); this.V.buzz(20); } else if (mine < .1) this.warned = this.told = 0;
  }
}
