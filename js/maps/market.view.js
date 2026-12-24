// ตลาดนัดดาดฟ้า: รูปของฉากสนามสูง ทุกก้อนเป็นของที่ชี้แล้วเรียกชื่อได้   ชื่อร้านแต่งเองทั้งหมด
//   ซ้าย = ร้านก๋วยเตี๋ยว  ขวา = ร้านพัดลมกับถังน้ำ  กลาง = ตึกบันไดมีประตูม้วน  บันได = ลังไม้  หลัง = ป้ายไฟใหญ่สามป้าย
// ของที่พังได้มีสามหน้าตา: ปกติ / ร้าว (เอียง มีรอยแตก) / พัง (ร่วงลงไป เหลือโครง)   ขอบสว่างนิ่ง = ถ้าซัดตอนนี้โดนชิ้นนี้
import * as T from '../../vendor/three.module.min.js'; import { INK, shared } from '../look.js'; import { PIECES, BLOCKS, HALF, MID, WING, high } from './tall.js'; import { steerHit } from '../height.js';
const BACK = MID - HALF[1], WALL = '#39406a', CREAM = '#fff0d2', WOOD = '#c98d55', WOOD2 = '#8f5a36';
export const TOP = y => y > 3 ? '#f3c568' : '#dd8c9d';
const NAMES = [['ก๋วยเตี๋ยวจรวด', '#ff5a4d', '#fff3d6'], ['ตลาดดาดฟ้า', '#ffc526', '#3a1838'], ['พัดลมใจดี', '#2fc6c0', '#fff3d6']];
// ก้อนนิ่งของแต่ละส่วน (-1 ซ้าย 0 กลาง 1 ขวา)
export function build(box, part, rim) {
  for (const o of BLOCKS.filter(o => o.part === part)) {
    if (o.y < 1.5) { box(o.x0, o.x1, 0, o.y - .1, o.z0, o.z1, WOOD2); box(o.x0, o.x1, o.y - .1, o.y, o.z0, o.z1, WOOD); for (let x = o.x0; x < o.x1 - .1; x += 1.133) { box(x + .06, x + 1.07, .06, o.y - .14, o.z1, o.z1 + .03, '#b67a48'); } continue; } // ลังไม้ซ้อนเป็นขั้น
    const side = part < 0 ? '#a63f52' : part > 0 ? '#2c7480' : '#9c6a3c'; box(o.x0, o.x1, 0, o.y - .2, o.z0, o.z1, side); box(o.x0, o.x1, o.y - .2, o.y, o.z0, o.z1, TOP(o.y)); rim(o);
    // กันสาดลายทางใต้ขอบหลังคา
    const y = o.y - .5, n = Math.round((o.x1 - o.x0) / .72), w = (o.x1 - o.x0) / n; for (let i = 0; i < n; i++) { const x = o.x0 + i * w; if (part && Math.abs(x + w / 2) > 7.9 && Math.abs(x + w / 2) < 11.5) continue; box(x, x + w, y, y + .26, o.z1, o.z1 + .34, i % 2 ? CREAM : part < 0 ? '#ff6b5c' : part > 0 ? '#35b8b4' : '#ffb03a'); }
    if (!part) { box(-2, 2, 0, 2.5, o.z1, o.z1 + .03, '#1d1226'); for (let i = 0; i < 5; i++) box(-1.5 + i * .12, 1.5 - i * .12, .1 + i * .42, .34 + i * .42, o.z1, o.z1 + .05, i % 2 ? '#e0a044' : '#ffc95e'); } // หลังประตูม้วน: ช่องมืดกับบันไดไฟสว่างพาขึ้น
    if (!part) for (const x of [-4.3, 2.9]) { box(x, x + 1.4, 1.1, 2.3, o.z1, o.z1 + .05, '#33284a'); box(x + .1, x + 1.3, 1.2, 2.2, o.z1, o.z1 + .07, '#ffd98a'); } // หน้าต่างไฟเปิด
  }
  const [L, R] = part ? [part < 0 ? -HALF[0] : WING, part < 0 ? -WING : HALF[0]] : [-WING, WING], H = part ? 5.1 : 7.1; box(L, R, 0, part ? 1.6 : 3.4, BACK - .8, BACK - .3, WALL);
  for (let x = Math.ceil(L / 2) * 2; x <= R; x += 2) box(x - .07, x + .07, 0, H, BACK - .62, BACK - .5, '#59618f'); box(L, R, H - .12, H, BACK - .64, BACK - .5, '#59618f'); box(L, R, (part ? 1.8 : 3.6) + .1, (part ? 1.8 : 3.6) + .22, BACK - .64, BACK - .5, '#59618f'); // นั่งร้านเหล็กที่แขวนป้าย
  box(L, R, .30, .38, MID + HALF[1], MID + HALF[1] + .1, CREAM); for (let x = Math.ceil(L); x <= R; x += 1.5) box(x - .04, x + .04, 0, .34, MID + HALF[1] + .02, MID + HALF[1] + .1, '#8fa0c8'); // ราวหน้า
  if (part > 0) for (const [x, z] of [[12.8, -8.5], [14.3, -8.5], [12.8, -7.3], [14.3, -7.3]]) box(x - .05, x + .05, 1.8, 1.95, z - .05, z + .05, '#33284a');
}
const face = (text, bg, ink) => { const c = document.createElement('canvas'), W = c.width = 768, H = c.height = 340, g = c.getContext('2d'), t = new T.CanvasTexture(c); const draw = () => { g.fillStyle = bg; g.fillRect(0, 0, W, H); g.fillStyle = ink; g.globalAlpha = .16; for (let i = 0; i < 9; i++) g.fillRect(i * 96 - 20, 0, 40, H); g.globalAlpha = 1; g.strokeStyle = ink; g.lineWidth = 14; g.strokeRect(20, 20, W - 40, H - 40); g.textAlign = 'center'; g.textBaseline = 'middle'; let s = 170; do { g.font = `800 ${s}px Kanit, sans-serif`; s -= 6; } while (g.measureText(text).width > W - 110); g.fillText(text, W / 2, H / 2 + 8); t.needsUpdate = true; }; draw(); document.fonts?.load('800 100px Kanit', text).then(draw).catch(() => {}); return t; };
export class Market {
  constructor(V, solid) {
    this.V = V; let k = 0; this.lit = -1; this.items = PIECES.map((p, i) => {
      const w = p.x1 - p.x0, h = p.y1 - p.y0, d = p.kind === 'tank' ? p.z1 - p.z0 : .2, cx = (p.x0 + p.x1) / 2, cz = p.kind === 'tank' ? (p.z0 + p.z1) / 2 : p.kind === 'sign' ? p.z1 - .12 : p.z1 + .1, g = new T.Group(); g.position.set(cx, p.y0, cz); V.scene.add(g); const part = Math.abs(cx) > 5 ? Math.sign(cx) : 0;
      const body = solid(g, box => {
        if (p.kind === 'sign') box(-w / 2, w / 2, .25, h, -.1, .1, '#2a2140');
        else if (p.kind === 'stall') { box(-w / 2, w / 2, 0, .85, -.05, .42, '#f0b45c'); box(-w / 2 - .06, w / 2 + .06, .85, .97, -.05, .5, CREAM); for (let j = 0; j < 4; j++) box(-w / 2 + .2 + j * w / 4, -w / 2 + .62 + j * w / 4, .97, 1.2 + (j % 2) * .1, .05, .35, ['#ff5a4d', '#5bbf62', '#ffc526', '#2fc6c0'][j]); box(-w / 2, -w / 2 + .1, .97, 1.35, 0, .1, WOOD2); box(w / 2 - .1, w / 2, .97, 1.35, 0, .1, WOOD2); }
        else if (p.kind === 'door') { box(-w / 2 - .14, -w / 2, 0, h - .5, -.05, .16, '#33284a'); box(w / 2, w / 2 + .14, 0, h - .5, -.05, .16, '#33284a'); for (let y = .02, j = 0; y < h - .7; y += .3, j++) box(-w / 2, w / 2, y, y + .27, -.02, .08, j % 2 ? '#b9c4d6' : '#d5deea'); }
        else { for (const [x, z] of [[-.75, -.6], [.75, -.6], [-.75, .6], [.75, .6]]) box(x - .07, x + .07, 0, 1.25, z - .07, z + .07, '#33284a'); box(-1, 1, 1.25, 2.9, -.85, .85, '#5fb4e8'); box(-1.06, 1.06, 2.9, 3.08, -.9, .9, '#e8f4ff'); box(-1.02, 1.02, 1.9, 2.1, -.87, .87, '#e8f4ff'); }
      });
      let sign = null; if (p.kind === 'sign') { const [text, bg, ink] = NAMES[k++]; sign = this.plane(g, w - .16, h - .4, face(text, bg, ink), .115, h / 2 + .13); }
      const crack = this.crackle(g, w, p.kind === 'stall' ? 1 : h, p.kind === 'tank' ? .9 : p.kind === 'stall' ? .53 : .14), edge = this.frame(g, w, p.kind === 'stall' ? 1.25 : p.kind === 'door' ? h - .5 : h, p.kind === 'tank' ? .92 : p.kind === 'stall' ? .55 : .17); return { p, g, part, body, sign, crack, edge, at: g.position.clone(), n: 0, t: 0, v: 0 };
    });
    // หลอดไฟราวพาดหน้าป้าย
    const N = 34, m = this.bulbs = new T.InstancedMesh(new T.SphereGeometry(.09, 8, 6), new T.ShaderMaterial({ uniforms: shared, vertexShader: 'varying float vI; void main(){ vI = instanceMatrix[3].x; gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(position, 1.); }', fragmentShader: `precision highp float; uniform float uInk; varying float vI; void main(){ if (abs(uInk) > .5) { gl_FragColor = vec4(1.); return; } gl_FragColor = vec4(mix(vec3(1., .82, .42), vec3(1., .95, .8), step(.5, fract(vI * .31))), 1.); }` }), N), M = new T.Matrix4(); for (let i = 0; i < N; i++) { const x = -16.5 + i, s = ((x + 17) % 5.6) / 5.6; m.setMatrixAt(i, M.makeTranslation(x, (Math.abs(x) < 6.6 ? 7.5 : 5.6) - Math.sin(s * Math.PI) * .5, BACK - .35)); } m.frustumCulled = false; V.scene.add(m);
  }
  plane(g, w, h, map, z, y) { const u = { ...shared, uM: { value: map } }, m = new T.Mesh(new T.PlaneGeometry(w, h), new T.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'precision highp float; uniform float uInk; uniform sampler2D uM; varying vec2 vU; void main(){ vec3 c = texture2D(uM, vU).rgb; if (abs(uInk) > .5) { float l = step(.5, dot(c, vec3(.3, .6, .1))); c = vec3(uInk > 0. ? 1. - l : l); } gl_FragColor = vec4(c, 1.); }' })); m.position.set(0, y, z); g.add(m); return m; }
  crackle(g, w, h, z) { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.ShaderMaterial({ uniforms: { ...shared, uS: { value: new T.Vector2(w, h) } }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `precision highp float; uniform float uInk; uniform vec2 uS; varying vec2 vU; ${INK} void main(){ if (abs(uInk) > .5) discard; vec2 p = (vU - .5) * uS; float r = length(p), a = atan(p.y, p.x) / 6.28318, s = a * 9. + noise(vec2(r * 3., 4.)) * .9, l = abs(fract(s) - .5) / 9. * 6.28 * r; float web = min(l, abs(fract(r * 1.1 + noise(vec2(a * 12., 1.)) * .5) - .5) * .9 + .02); if (web > .035 || r > min(uS.x, uS.y) * .95) discard; gl_FragColor = vec4(.11, .07, .16, 1.); }` })); m.position.set(0, h / 2, z); m.visible = false; m.renderOrder = 1; g.add(m); return m; }
  frame(g, w, h, z) { // ขอบสว่างนิ่ง มีเส้นหมึกรองข้างหลัง เห็นชัดบนทุกสี
    const G = new T.Group(), flat = c => new T.ShaderMaterial({ uniforms: shared, vertexShader: 'void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `precision highp float; uniform float uInk; void main(){ if (abs(uInk) > .5) discard; gl_FragColor = vec4(${c}, 1.); }` });
    for (const [s, m, dz] of [[.3, flat('.11, .07, .15'), 0], [.18, flat('1., .95, .25'), .02]]) for (const [a, b, x, y] of [[w + s, s, 0, h], [w + s, s, 0, .06], [s, h, -w / 2, h / 2], [s, h, w / 2, h / 2]]) { const q = new T.Mesh(new T.PlaneGeometry(a, b), m); q.position.set(x, y, z + dz); G.add(q); }
    G.visible = false; g.add(G); return G;
  }
  show(on) { for (const q of this.items) q.g.visible = on; this.bulbs.visible = on; }
  // ใครชนชิ้นไหน
  on(e, w) {
    if (e.type !== 'smash') return; const { fx, snd } = this.V, p = PIECES[e.i], V3 = T.Vector3, at = new V3(e.x - e.nx * .3, e.y, e.z - e.nz * .3), C = c => new T.Color(c); snd.hit(e.n > 1 ? 3 : 2); snd.crack(); this.V.shake(e.n > 1 ? .7 : .4); this.V.hitAt.set(e.x, e.y + w.f[e.to].h, e.z);
    fx.up = w.f[e.to].h; const col = { sign: ['#ffc526', '#ff5a4d'], stall: ['#fff0d2', '#c98d55'], door: ['#d5deea', '#8fa0c8'], tank: ['#bfe8ff', '#2f8dff'] }[p.kind]; fx.add({ k: 'star', p: at, w: .5, h: .5, w1: e.n > 1 ? 2 : 1.3, h1: e.n > 1 ? 2 : 1.3, life: .2, ca: C('#fffdf2'), cb: C(col[0]), z: 8, pull: .5 }); for (let i = 0; i < (e.n > 1 ? 14 : 6); i++) fx.add({ k: 'shard', p: at, v: new V3((Math.random() - .5) * 8 + e.nx * 3, 2 + Math.random() * 5, Math.random() * 4 + 1), g: 14, w: .12, h: .16, dr: 9, life: .7, ca: C(col[i % 2]), cb: C(col[1]), z: 3 }); fx.up = null;
    this.V.tag({ x: e.x, y: e.y + w.f[e.to].h - (fx.floor?.(e.x, e.z) || 0) + .4, z: e.z }, e.n > 1 ? { sign: 'ป้ายพัง!', stall: 'ร้านพัง!', door: 'วิ่งเข้าไปขึ้นหลังคาได้!', tank: 'น้ำแตก!' }[p.kind] : 'ร้าวแล้ว!', e.to ? 1 : 0);
  }
  update(w, dt, time, y) {
    const s = w.mem?.s || [], f = w.f[0]; let lit = -1; // ขอบสว่างก่อนตี: ดันก้านอยู่ มีคนอยู่ในระยะ และทางที่เขาจะปลิวไปถึงชิ้นนั้น
    if (!f.out && w.phase === 'fight' && Math.hypot(f.sx || 0, f.sz || 0) > .3) { let o = null, bd = 2.7; for (const q of w.f) if (q !== f && !q.out && !['down', 'rise', 'fall'].includes(q.st)) { const d = Math.hypot(q.x - f.x, q.z - f.z); if (d < bd && Math.abs(q.h - f.h) < 1) { bd = d; o = q; } } if (o && o.st !== 'air') lit = steerHit(w, f, o, (o.x - f.x) / (bd || 1), (o.z - f.z) / (bd || 1))[2]; }
    this.litT = lit === this.lit ? 0 : (this.litT || 0) + dt; if (lit >= 0 || this.litT > .15) this.lit = lit; // ดับช้านิดหนึ่ง เส้นจึงนิ่ง
    this.items.forEach((q, i) => {
      const n = s[i] || 0; if (n !== q.n) { q.n = n; q.t = 0; } q.t += dt; const k = Math.min(1, q.t / .16), wob = n === 1 ? Math.sin(q.t * 34) * .05 * Math.max(0, 1 - q.t / .4) : 0; q.crack.visible = n === 1; q.edge.visible = this.lit === i && n < 2; q.g.position.copy(q.at); q.g.rotation.set(0, 0, n === 1 && q.p.kind !== 'door' && q.p.kind !== 'stall' ? (i % 2 ? -.045 : .045) * k + wob : wob);
      const fall = n > 1 ? q.t : 0; if (n > 1) { if (q.p.kind === 'tank') { q.g.position.y -= Math.min(1.25, 9 * fall * fall); q.g.rotation.z = Math.min(1, fall * 3) * -.32; } else { q.g.position.y -= 9 * fall * fall; q.g.position.z += Math.min(.6, fall * 1.2); q.g.rotation.x = Math.min(1.3, fall * 2.4); } } q.g.visible = !(n > 1 && fall > .9 && q.p.kind !== 'tank'); if (q.part) q.g.position.y += y; if (y < -30 && q.part) q.g.visible = false;
    }); this.bulbs.visible = true;
  }
}
