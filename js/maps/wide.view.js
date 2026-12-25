// ภาพตลาดดาดฟ้า (ฉาก wide): เวทีเรียบล้วน ร้าน ป้าย ถังน้ำ ไฟราว อยู่บนดาดฟ้าตึกข้างๆ ข้ามช่องว่างไป ไม่มีอะไรอยู่ในพื้นที่เดิน
//   ห้ามวางของที่ z > 4 (ฝั่งกล้อง) หรือใกล้ขอบเวทีกว่า GAP เมตร   ช่องว่างมืดๆ รอบเวทีคือสิ่งที่บอกว่าตกตรงไหน   ทุกอย่างนิ่ง และหม่นกว่าคน
import * as T from '../../vendor/three.module.min.js'; import { Build } from '../rig.js'; import { INK, SHADE, LIGHT, shared } from '../look.js'; import { SKINS } from '../ground.view.js';
export const GAP = 4, HALF = [11, 9];
// พื้น: ลานทาสีแบบสนามกีฬาบนดาดฟ้า สนามในเขียวน้ำทะเล ขอบนอกสีทราย (สีอุ่น จะได้แยกจากหมอกน้ำเงินรอบตึก) เส้นครีม   กลางลานเป็นร่มตลาดมองจากข้างบน   ลายอยู่กับที่ มีแต่แถบเตือนที่ขยับตามขอบ
SKINS.wide = {
  side: `vec3 wall(vec2 p, float y, float along){ return y > -.30 ? vec3(.93, .80, .58) : y > -.42 ? vec3(.17, .13, .21) : mix(vec3(.62, .36, .42), vec3(.52, .29, .39), step(.5, fract(along * .45 + step(.5, fract(y * .9)) * .5))) * (1. - .45 * smoothstep(-.9, -2.6, y)); }`,
  top: `float box_(vec2 q, vec2 h, float r){ vec2 b = abs(q) - h + r; return length(max(b, 0.)) + min(max(b.x, b.y), 0.) - r; }
  vec3 skin(int top, vec2 L, vec2 P, float d, vec4 M, float e){
    const vec3 ink = vec3(.17, .13, .21), cream = vec3(.93, .90, .76); float f = box_(P, vec2(7.6, 5.7), 3.2), r = length(P);
    vec3 c = mix(vec3(.250, .600, .575), vec3(.760, .585, .450), smoothstep(-e, e, f));
    vec2 g = P / 2.2, q = abs(fract(g) - .5) * 2.2; c *= .975 + .05 * hash2(floor(g)); c = mix(c, c * vec3(.80, .85, .90), smoothstep(.02 + e * .6, .02, min(1.1 - q.x, 1.1 - q.y)));
    c = mix(c, cream, smoothstep(.07 + e, .07, abs(f)) * .55); c = mix(c, cream, smoothstep(.05 + e, .05, abs(P.x)) * step(3.2, r) * step(f, 0.) * .45);
    if (r < 3.4) { float a = atan(P.x, P.y) * 12. / 6.28318, k = abs(fract(a) - .5), rim = 2.75 + .22 * sin(k * 3.14159), w = e / max(r, .2) * 1.2; c = mix(c, mix(vec3(.205, .500, .520), vec3(.420, .700, .640), smoothstep(-w, w, fract(a * .5) - .5) * step(k, .5)), smoothstep(e, -e, r - rim)); c = mix(c, cream, smoothstep(.05 + e, .05, abs(r - rim)) * .65); c = mix(c, vec3(.96, .72, .30), smoothstep(.62 + e, .62, r)); c = mix(c, ink, smoothstep(.035 + e, .035, abs(r - .62)) * .8); }
    float b = smoothstep(-.70 - e, -.70, d); c = mix(c, mix(ink, vec3(1., .76, .20), step(.5, fract((P.x + P.y) * .85))), b); return mix(c, ink, smoothstep(.04 + e, .04, abs(d + .70))); }`,
};
// ป้ายทุกใบอยู่บนผ้าใบผืนเดียว วาดครั้งเดียว   [ข้อความ พื้น ตัวหนังสือ, x บนผ้าใบ, y, กว้าง, สูง, กลางป้ายในฉาก x, y, z, กว้างกี่เมตร]
const SIGNS = [['ตลาดดาดฟ้า', '#e9a93c', '#3a1838', 0, 0, 1024, 280, 0, 3.45, -14.9, 7.4], ['ก๋วยเตี๋ยวจรวด', '#c9505a', '#fff0d2', 0, 280, 560, 150, -10.2, 2.75, -14.1, 5.2], ['พัดลมใจดี', '#2f97a0', '#fff0d2', 0, 430, 560, 150, 10.2, 2.75, -14.1, 5.2], ['น้ำปั่น', '#7a5fb0', '#fff0d2', 560, 280, 300, 150, -18.6, 2.5, -11.9, 2.6], ['ลูกชิ้น', '#c9505a', '#fff0d2', 560, 430, 300, 150, 18.6, 2.5, -11.9, 2.6]], TW = 1024, TH = 580;
const CREAM = '#ecd9bb', DARK = '#33284a', TOP = '#48467a', EDGE = '#a79aa8', STEEL = '#59618f', WALLS = ['#8a4a63', '#4a5590', '#3d6f86'];
// ฉากทั้งหมดเป็นก้อนเดียว   bone 1 = ของที่ส่องแสงเอง (หลอดไฟ หน้าต่าง)
// big = เอาแค่ก้อนใหญ่ ไว้ทำเส้นขอบ (ของชิ้นจิ๋วไม่ต้องมีเส้น เบาเครื่อง)
export function stalls(big = false) {
  const b = new Build(), unit = new T.BoxGeometry(1, 1, 1), cyl = new T.CylinderGeometry(1, 1, 1, 14), cone = new T.ConeGeometry(1, 1, 8), bulb = new T.OctahedronGeometry(1), ball = new T.IcosahedronGeometry(1, 1);
  const put = (g, c, at, scale, rot, bone = 0) => (!big || !bone && Math.min(scale[0], scale[1]) > .3 || !bone && Math.max(...scale) > 1.2 && scale[1] > .04) && b.add(g, c, { at, scale, rot: rot || [0, 0, 0], bone }), box = (x0, x1, y0, y1, z0, z1, c, glow) => put(unit, c, [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], [x1 - x0, y1 - y0, z1 - z0], null, glow);
  // ตึกข้างๆ: พื้นดาดฟ้าสีเข้ม จะได้ไม่มีใครคิดว่าเดินไปได้ ขอบปูนบางๆ ผนังจมหายลงไปในหมอก
  const roof = (x0, x1, y, z0, z1, c) => { box(x0, x1, -11, y - .1, z0, z1, c); box(x0, x1, y - .1, y, z0, z1, TOP); box(x0 - .1, x1 + .1, y - .16, y + .12, z1 - .1, z1 + .1, EDGE); for (const x of [x0, x1]) box(x - .1, x + .1, y - .16, y + .12, z0, z1 - .1, EDGE); for (let j = 0; j < 3; j++) for (let x = x0 + 1; x < x1 - 1; x += 1.9) box(x, x + .95, y - 2.1 - j * 2, y - 1.0 - j * 2, z1, z1 + .04, (x * 3 + j * 5 & 3) ? '#2b2b55' : '#f3c56a', (x * 3 + j * 5 & 3) ? 0 : 1); };
  roof(-15.2, -5.6, -.9, -20, -13.2, WALLS[0]); roof(-5, 5, -1.2, -21, -13.4, WALLS[1]); roof(5.6, 15.2, -.9, -20, -13.2, WALLS[2]); roof(-25, -16.8, -1.8, -17, -2, WALLS[2]); roof(16.8, 25, -1.8, -17, -2, WALLS[0]); roof(-24, -15.6, -3.6, -1, 3.8, WALLS[1]); roof(15.6, 24, -3.6, -1, 3.8, WALLS[1]);
  // ร้าน: ผนังหลัง เคาน์เตอร์ กันสาดลายทาง
  const shop = (x, y, z, w, wall, stripe, goods) => { const l = x - w / 2, r = x + w / 2; box(l, r, y, y + 2.9, z - 2.2, z - .9, wall); box(l + .3, r - .3, y + 1.0, y + 2.1, z - .9, z - .86, '#f0bd68', 1); box(l, r, y, y + .95, z - .45, z, '#a8713f'); box(l - .08, r + .08, y + .95, y + 1.07, z - .55, z + .08, CREAM); for (const s of [l + .06, r - .06]) box(s - .06, s + .06, y, y + 2.7, z - .06, z + .06, DARK);
    const n = Math.round(w / .62), k = w / n; for (let i = 0; i < n; i++) put(unit, i % 2 ? CREAM : stripe, [l + (i + .5) * k, y + 2.55, z - .15], [k, .10, 1.7], [.42, 0, 0]); goods(l, y + 1.07, z - .2); };
  const row = (n, w, f) => (l, y, z) => { for (let i = 0; i < n; i++) f(l + (i + .5) * w / n, y, z, i); };
  shop(-10.2, -.9, -13.7, 6.4, '#7c3f58', '#c9505a', row(6, 6.4, (x, y, z, i) => i % 3 === 2 ? (put(cyl, '#8c96b4', [x, y + .3, z], [.36, .6, .36]), put(cyl, CREAM, [x, y + .62, z], [.39, .06, .39])) : (put(cyl, CREAM, [x, y + .1, z], [.24, .2, .24]), put(cyl, '#d98a45', [x, y + .21, z], [.2, .03, .2]))));
  shop(10.2, -.9, -13.7, 6.4, '#2d5f72', '#2f97a0', row(4, 6.4, (x, y, z) => { put(cyl, STEEL, [x, y + .15, z], [.05, .3, .05]); put(cyl, CREAM, [x, y + .55, z], [.36, .10, .36], [Math.PI / 2, 0, 0]); put(cyl, '#2f97a0', [x, y + .55, z + .04], [.29, .10, .29], [Math.PI / 2, 0, 0]); put(cyl, '#e9a93c', [x, y + .55, z + .08], [.09, .10, .09], [Math.PI / 2, 0, 0]); }));
  shop(-18.6, -1.8, -11.5, 3, '#4f3f7c', '#7a5fb0', row(4, 3, (x, y, z, i) => put(cyl, ['#e07a86', '#e9a93c', '#7fb86a', '#e07a86'][i], [x, y + .22, z], [.17, .44, .17]))); shop(18.6, -1.8, -11.5, 3, '#7c3f58', '#c9505a', row(3, 3, (x, y, z) => { for (let j = 0; j < 3; j++) put(ball, '#b9743f', [x, y + .15 + j * .2, z], [.13, .13, .13]); }));
  // ป้ายใหญ่บนนั่งร้านเหล็ก แผงผลไม้กับร่มอยู่ข้างใต้
  for (const x of [-3.4, -1.15, 1.15, 3.4]) box(x - .07, x + .07, -1.2, 4.6, -15.2, -15.06, STEEL); for (const y of [.6, 2.1]) box(-3.5, 3.5, y - .05, y + .05, -15.2, -15.08, STEEL); box(-3.85, 3.85, 2.3, 4.6, -15.06, -14.94, DARK);
  for (const [x, c] of [[-2.9, '#c9505a'], [.2, '#e9a93c'], [3.2, '#2f97a0']]) { put(cyl, STEEL, [x, -.15, -14.4], [.05, 2.1, .05]); put(cone, c, [x, 1.05, -14.4], [1.35, .62, 1.35]); put(cone, CREAM, [x, 1.13, -14.4], [.72, .50, .72]); box(x - .95, x + .95, -1.2, -.5, -14.2, -13.8, '#a8713f'); for (let i = 0; i < 5; i++) put(ball, ['#d98a45', '#7fb86a', '#c9505a'][i % 3], [x - .72 + i * .36, -.38, -13.95], [.18, .18, .18]); }
  // ถังน้ำ ห้องบันได ต้นไม้กระถาง ราวตากผ้า
  for (const [x, z] of [[20.6, -15.2], [22.2, -15.2], [20.6, -13.8], [22.2, -13.8]]) box(x - .08, x + .08, -2.1, 1.6, z - .08, z + .08, DARK); put(cyl, '#5a92bd', [21.4, 2.7, -14.5], [1.35, 2.2, 1.35]); put(cyl, CREAM, [21.4, 2.4, -14.5], [1.38, .16, 1.38]); put(cone, STEEL, [21.4, 4.15, -14.5], [1.55, .7, 1.55]);
  box(-24, -20.8, -1.8, 1.1, -16, -13.6, '#6a5488'); box(-24.2, -20.6, 1.1, 1.3, -16.2, -13.4, CREAM);
  for (const s of [-1, 1]) { for (const z of [-6.6, -3.2]) box(s * 18.6 - .05, s * 18.6 + .05, -2.1, .3, z - .05, z + .05, STEEL); box(s * 18.6 - .02, s * 18.6 + .02, .22, .26, -6.6, -3.2, DARK); for (let i = 0; i < 4; i++) box(s * 18.6 - .02, s * 18.6 + .02, -.9 + (i % 2) * .25, .22, -6.35 + i * .8, -5.75 + i * .8, ['#c9505a', CREAM, '#2f97a0', '#e9a93c'][i]); for (const [x, z, q] of [[16.6, 1.6, 1], [17.7, .4, 1.25], [17.4, 2.8, .9]]) { put(cyl, '#a65a4a', [s * x, -3.3, z], [.34 * q, .6, .34 * q]); put(ball, '#4f8f6c', [s * x, -2.55, z], [.68 * q, .74 * q, .68 * q]); } }
  // ไฟราว: พาดหน้าร้านจากเสาถึงเสา
  const P = [[-15.9, 2.9, -13.1], [-5.3, 3.8, -13.3], [5.3, 3.8, -13.3], [15.9, 2.9, -13.1]]; for (const [x, y, z] of P) box(x - .06, x + .06, -3, y + .1, z - .06, z + .06, DARK);
  for (let k = 0; k < 3; k++) { const A = P[k], B = P[k + 1], n = 14, at = u => [A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u - Math.sin(u * Math.PI) * 1.0, A[2] + (B[2] - A[2]) * u]; for (let i = 0; i < n; i++) { const p = at(i / n), q = at((i + 1) / n), dx = q[0] - p[0], dy = q[1] - p[1]; put(unit, DARK, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2], [Math.hypot(dx, dy), .035, .035], [0, 0, Math.atan2(dy, dx)]); if (i) put(bulb, i % 3 ? '#ffd98a' : '#ff9d7a', [p[0], p[1] - .12, p[2]], [.12, .15, .12], null, 1); } }
  return b.done();
}
const FADE = `vec3 far(vec3 c, vec3 w){ c = mix(c, vec3(.30, .44, .68), .16 + .30 * smoothstep(20., 46., length(cameraPosition - w))); return mix(c, vec3(.17, .33, .62), smoothstep(-.9, -5., w.y)); }`;
export class View {
  constructor(V) {
    this.lift = this.back = 0; this.sky = V.scene.getObjectByName('sky'); const u = { ...shared }, mesh = (g, side, vs, fs, more) => { const m = new T.Mesh(g, new T.ShaderMaterial({ side, uniforms: { ...u, ...more }, vertexShader: vs, fragmentShader: `precision highp float; uniform float uInk; ${INK}${SHADE}${FADE}${fs}` })); m.frustumCulled = false; m.matrixAutoUpdate = false; m.visible = false; V.scene.add(m); return m; }, g = stalls(), G = stalls(true);
    this.m = [
      mesh(g, T.FrontSide, 'attribute vec3 color; attribute float bone; varying vec3 vN, vC, vW; varying float vG; void main(){ vN = normal; vC = color; vG = bone; vW = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }', `varying vec3 vN, vC, vW; varying float vG; void main(){ float d = dot(normalize(vN), ${LIGHT}); if (abs(uInk) > .5) { float k = inkWorld(); gl_FragColor = vec4(vec3(uInk > 0. ? 1. - k * .96 : k), 1.); return; } vec3 c = mix(vC * vec3(.66, .66, .86), vC, step(.12, d)); c = vG > .5 ? vC : far(c, vW); gl_FragColor = vec4(mood(c, .85), 1.); }`),
      mesh(G, T.BackSide, 'attribute vec3 sn; varying vec3 vW; uniform vec2 uRes; void main(){ vW = position; vec4 p = projectionMatrix * viewMatrix * vec4(position, 1.); vec2 d = (projectionMatrix * viewMatrix * vec4(sn, 0.)).xy; p.xy += normalize(d + 1e-5) * 1.8 / uRes * 2. * min(p.w, 20.); gl_Position = p; }', 'varying vec3 vW; void main(){ gl_FragColor = vec4(abs(uInk) > .5 ? vec3(uInk > 0. ? 0. : 1.) : mood(far(vec3(.13, .09, .22), vW), .85), 1.); }'),
      mesh(this.boards(), T.FrontSide, 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }', 'uniform sampler2D uM; varying vec2 vU; void main(){ vec3 c = texture2D(uM, vU).rgb; if (abs(uInk) > .5) { float l = step(.5, dot(c, vec3(.3, .6, .1))); gl_FragColor = vec4(vec3(uInk > 0. ? 1. - l : l), 1.); return; } gl_FragColor = vec4(mood(mix(c, vec3(.30, .44, .68), .24), .85), 1.); }', { uM: { value: this.paint() } })];
  }
  boards() { const P = [], U = [], I = []; for (const [, , , sx, sy, sw, sh, x, y, z, w] of SIGNS) { const h = w * sh / sw, o = P.length / 3; for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { P.push(x + (a - .5) * w, y + (b - .5) * h, z); U.push((sx + a * sw) / TW, 1 - (sy + (1 - b) * sh) / TH); } I.push(o, o + 1, o + 2, o, o + 2, o + 3); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); return g; }
  paint() {
    const c = document.createElement('canvas'), g = c.getContext('2d'), t = new T.CanvasTexture(c); c.width = TW; c.height = TH;
    const draw = () => { for (const [text, bg, ink, x, y, w, h] of SIGNS) { g.fillStyle = bg; g.fillRect(x, y, w, h); g.strokeStyle = '#2a1a36'; g.lineWidth = 12; g.strokeRect(x + 5, y + 5, w - 10, h - 10); g.strokeStyle = ink; g.lineWidth = 5; g.strokeRect(x + 20, y + 20, w - 40, h - 40); g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle'; let s = h * .6; do g.font = `800 ${s -= 4}px Kanit, sans-serif`; while (g.measureText(text).width > w - 76); g.fillText(text, x + w / 2, y + h / 2 + h * .03); } t.needsUpdate = true; };
    draw(); document.fonts?.load('800 100px Kanit', SIGNS.map(s => s[0]).join('')).then(draw).catch(() => {}); return t;
  }
  on() {}
  update() {}
  show(on) { for (const m of this.m) m.visible = on; if (this.sky) this.sky.renderOrder = on ? 5 : -10; } // ฉากนี้บังฟ้าเกือบหมด วาดฟ้าทีหลังสุด เครื่องจึงไม่ต้องระบายฟ้าส่วนที่มองไม่เห็น
}
