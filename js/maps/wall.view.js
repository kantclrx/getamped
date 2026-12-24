// ภาพของฉากลองกำแพงพัง (กล่องล้วน ยังไม่ใช่งานศิลป์จริง): ทุกก้อนเป็นชิ้นเดียว ขยับด้วยเมทริกซ์ วาดสองครั้ง (ผิวกับเส้นขอบ)
// ตำแหน่งของทุกก้อน รวมเศษที่ปลิว คำนวณจาก w.mem.s ตรงๆ ไม่จำจากเหตุการณ์ ย้อนเวลาแล้วจึงไม่ค้างผิดที่   รอยร้าวบอกว่าเหลืออีกกี่ขั้น
import * as T from '../../vendor/three.module.min.js'; import { Build } from '../rig.js'; import { INK, SHADE, LIGHT, shared } from '../look.js'; import { SOLID, defsOf, under } from '../solid.js';
const V3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), rnd = n => { const s = Math.sin(n * 127.1 + 3.7) * 43758.5453; return s - Math.floor(s); };
const COLS = 3, ROWS = 2, TALL = 2.05, DRUMS = 4, HOLES = 4, LIFE = 54, COLOR = { wall: ['#cfc6e2', '#bdb2d6'], thick: ['#7f8fb0', '#6b7a9c'], pillar: ['#ffd98a', '#f2b95c'] };
const count = d => d.kind === 'wall' ? COLS * ROWS : DRUMS;
function shape(D) {
  const b = new Build(); let n = 0; for (const d of D) for (let j = 0; j < count(d); j++, n++) { const c = COLOR[d.hard > 1 ? 'thick' : d.kind][(j + (j / COLS | 0)) % 2];
    if (d.kind === 'wall') b.add(new T.BoxGeometry(d.w * 2 / COLS - .03, TALL / ROWS - .03, d.h * 2), c, { bone: n }); else b.add(new T.CylinderGeometry(d.w * (j ? .92 : 1.08), d.w * (j ? .92 : 1.12), SOLID.len / DRUMS * .93, 10), c, { bone: n }); } return [b.done(), n];
}
export class View {
  constructor(V) {
    Object.assign(this, { V, lift: 0, back: 0 }); const D = this.D = defsOf({ map: 'wall' }), [g, n] = shape(D); this.P = Array.from({ length: n }, () => new T.Matrix4()); this.K = new Float32Array(n);
    const u = { ...shared, uP: { value: this.P }, uC: { value: this.K }, uH: { value: this.hole = Array.from({ length: HOLES }, () => new T.Vector4()) }, uHr: { value: this.wide = Array.from({ length: HOLES }, () => new T.Vector2()) } };
    const HOLE = `uniform vec4 uH[${HOLES}]; uniform vec2 uHr[${HOLES}]; float hole(vec3 W, vec2 R){ float k = 1.; vec2 p = gl_FragCoord.xy / R.y; float D = length(W - cameraPosition); for (int i = 0; i < ${HOLES}; i++) { vec4 s = uH[i]; if (uHr[i].x <= 0. || D > uHr[i].y) continue; vec2 d = s.zw - s.xy; k = min(k, length(p - s.xy - d * clamp(dot(p - s.xy, d) / max(dot(d, d), 1e-6), 0., 1.)) - uHr[i].x); } return k; }`;
    const VERT = `attribute vec3 color, sn; attribute float bone; uniform mat4 uP[${n}]; uniform float uC[${n}];`, mesh = (vs, fs, o = {}) => { const m = new T.Mesh(g, new T.ShaderMaterial({ vertexShader: vs, fragmentShader: `precision highp float; uniform float uInk; ${INK}${SHADE}${fs}`, uniforms: u, ...o })); m.frustumCulled = false; V.scene.add(m); return m; };
    this.body = [mesh(`${VERT} varying vec3 vN, vC, vW, vL; varying float vB, vK; void main(){ int i = int(bone + .5); mat4 M = uP[i]; vK = uC[i]; vB = bone; vC = color; vL = position; vec4 q = M * vec4(position, 1.); vW = q.xyz; vN = mat3(M) * normal; gl_Position = projectionMatrix * viewMatrix * q; }`,
      `varying vec3 vN, vC, vW, vL; varying float vB, vK; ${HOLE} float shard(vec2 p){ vec2 i = floor(p), f = fract(p); float a = hash2(i), b = hash2(i + vec2(1, 0)), c = hash2(i + vec2(0, 1)), d = hash2(i + 1.); return f.x + f.y < 1. ? a + (b - a) * f.x + (c - a) * f.y : d + (c - d) * (1. - f.x) + (b - d) * (1. - f.y); } void main(){ float cut = hole(vW, uRes); if (cut < 0.) discard; vec3 N = normalize(vN), V = normalize(cameraPosition - vW); float d = dot(N, ${LIGHT}); vec3 c = vC * (.72 + .28 * smoothstep(.0, .5, vW.y));
      // เส้นร้าว: ขอบของค่าสุ่มแบบเหลี่ยม หนาคงที่บนจอ   ขั้นแรกเส้นดำบาง   ขั้นสองหนาและข้างในเป็นสีส้ม = อีกทีเดียวพัง
      vec2 p = vec2(vL.x + vL.z, vL.y) * vec2(2.3, 1.7) + vB * 5.3; float v = shard(p), r = abs(v - .5) / max(fwidth(v), 1e-4), px = uRes.y / 390., line = vK > .5 ? smoothstep(px + .8, px, r - (vK > 1.5 ? 1.6 : .3) * px) : 0.; c = mix(c, vec3(.20, .13, .28), line); if (vK > 1.5) c = mix(c, vec3(1., .50, .12), smoothstep(px * 1.2 + .5, px * 1.2, r));
      if (abs(uInk) > .5) { float q = inkWorld(), b = step(.1, d) * (1. - line); vec3 bg = vec3(uInk > 0. ? 1. : 0.); gl_FragColor = vec4(mix(abs(bg - .78 * (1. - b)), 1. - bg, q), 1.); return; }
      gl_FragColor = vec4(cut < .006 ? vec3(.12, .07, .17) : mood(toon(c, d, 0., vW.y), .7), 1.); }`),
    mesh(`${VERT} uniform vec2 uRes; varying vec3 vW; void main(){ mat4 M = uP[int(bone + .5)]; vec4 q = M * vec4(position, 1.); vW = q.xyz; vec4 p = projectionMatrix * viewMatrix * q; vec2 d = (projectionMatrix * viewMatrix * vec4(mat3(M) * sn, 0.)).xy; p.xy += normalize(d + 1e-5) * 2.6 / uRes * 2. * min(p.w, 16.); gl_Position = p; }`, `varying vec3 vW; ${HOLE} void main(){ if (hole(vW, uRes) < 0.) discard; gl_FragColor = vec4(uInk < -.5 ? vec3(1.) : vec3(.12, .07, .17), 1.); }`, { side: T.BackSide })];
    // ที่ที่เสาจะล้มใส่: แถบแดงเต็มความยาวตั้งแต่แรก แล้วสีเข้มไล่ไปถึงปลายตอนถึงพื้นพอดี
    this.mark = V.zones.add(new T.PlaneGeometry(SOLID.wide * 2, SOLID.len).rotateX(-Math.PI / 2).translate(0, 0, SOLID.len / 2), V.zones.PLAIN, `varying vec2 vU; void main(){ if (abs(uInk) > .5) discard; vec2 p = vec2((vU.x - .5) * ${(SOLID.wide * 2).toFixed(2)}, (1. - vU.y) * ${SOLID.len.toFixed(2)}); float e = fwidth(p.x) * 1.5, b = min(${SOLID.wide.toFixed(2)} - abs(p.x), min(p.y, ${SOLID.len.toFixed(2)} - p.y)), edge = smoothstep(.11 + e, .11, b), st = step(.5, fract((p.x + p.y) * 1.1 - uTime * 1.5)); vec4 c = vec4(1., .12, .14, .30 + .25 * st); if (p.y < uK * ${SOLID.len.toFixed(2)}) c.a = .8; c = mix(c, vec4(.78, .02, .10, 1.), edge); gl_FragColor = c; }`);
    this.mark.renderOrder = 1; this.mark.position.y = .035; this.tmp = { p: V3(), q: new T.Quaternion(), r: new T.Quaternion(), e: new T.Euler(), s: V3(), v: V3() }; this.show(true);
  }
  show(on) { for (const m of this.body) m.visible = on; if (!on) this.mark.visible = false; }
  on(e, w) {
    if (!e.type.startsWith('wall.')) return; const { V } = this, s = V.snd, k = e.type.slice(5), rdy = s.ready(), f = w.f[e.id];
    if (k === 'crack' || k === 'bump') { if (rdy) { s.noise(900, 260, .09, k === 'bump' ? .7 : .45, { type: 'lowpass' }); s.tone(210, 90, .08, .3, { type: 'square' }); } if (k === 'bump') V.shake(.3); V.fx.dust(e.x, e.z, 2, 2, .2); }
    if (k === 'smash' || k === 'break') { if (rdy) { s.bass(k === 'smash' ? 1.3 : .8); s.noise(2600, 180, .32, .9, { type: 'lowpass', wet: .25 }); s.noise(500, 120, .4, .5, { at: .05, type: 'lowpass' }); } V.shake(k === 'smash' ? .85 : .4); V.fx.dust(e.x, e.z, 3, 4, .35); if (f && !e.id) V.buzz(60); if (f) V.tag({ x: e.x, y: 2.3, z: e.z }, 'ทะลุ!', e.id ? 1 : 0); }
    if (k === 'tip') { if (rdy) { s.tone(120, 60, .8, .4, { type: 'sawtooth' }); s.noise(300, 90, .8, .4, { type: 'lowpass' }); } const d = this.D[e.i]; if (!w.f[0].out && under(d, w.mem.s[e.i], w.f[0].x, w.f[0].z, .4)) V.warn({ x: w.f[0].x, y: 1.9, z: w.f[0].z }, 'เสาล้มใส่!'); }
    if (k === 'fall') { if (rdy) { s.bass(1.5); s.noise(1200, 90, .5, .9, { type: 'lowpass', wet: .3 }); } V.shake(.7); for (const u of [.35, .75]) V.fx.dust(e.x + e.dx * SOLID.len * u, e.z + e.dz * SOLID.len * u, 2, 3, .3); }
    if (k === 'fizz' && rdy) s.noise(1400, 500, .06, .3, { type: 'lowpass' });
  }
  // คนที่อยู่หลังกำแพง: เจาะกำแพงเป็นช่องรอบตัว
  peek(cam, w, seen) {
    const v = this.tmp.v, f = 1 / (2 * Math.tan(cam.fov * Math.PI / 360)); cam.updateMatrixWorld(); for (let i = 0; i < HOLES; i++) { const me = seen[i]; if (!me || w.f[i].out) { this.wide[i].x = 0; continue; } const at = y => { v.set(me.x, me.y + y, me.z).project(cam); return [(v.x + 1) / 2 * cam.aspect, (v.y + 1) / 2]; }, d = Math.hypot(me.x - cam.position.x, me.y + 1 - cam.position.y, me.z - cam.position.z); this.hole[i].set(...at(.25), ...at(1.5)); this.wide[i].set(.72 * f / d, d - .1); }
  }
  update(w, prev, a, time, dt, seen) {
    const S = w.mem?.s, { p, q, r, e, s } = this.tmp; if (!S) return; this.peek(this.V.cam, w, seen); let n = 0, tip = null;
    this.D.forEach((d, i) => {
      const o = S[i], t = Math.max(0, o.t + a - 1), u = t / 60, stage = Math.min(o.n, 2), N = count(d), first = n;
      for (let j = 0; j < N; j++, n++) {
        const R = k => rnd(first * 7 + j * 3.3 + k) - .5, col = j % COLS, row = j / COLS | 0, off = d.kind === 'wall' ? (col - 1) * d.w * 2 / COLS : 0, y0 = d.kind === 'wall' ? (row + .5) * TALL / ROWS : (j + .5) * SOLID.len / DRUMS, jig = o.n < 3 && o.n && t < 9 ? (9 - t) / 9 * .05 * Math.sin(time * 90 + j) : 0; let k = 1;
        // ยังตั้งอยู่: ยิ่งร้าว ก้อนยิ่งเอียงและเลื่อนตามแรงที่โดน
        const bad = [0, .35, 1][stage]; p.set(d.x + d.k * off + o.x * (bad * .10 * (row + 1) + jig) * (.6 + R(1)), y0, d.z - d.s * off + o.z * (bad * .10 * (row + 1) + jig) * (.6 + R(1))); q.setFromEuler(e.set(R(2) * .16 * bad, (d.kind === 'wall' ? d.a : 0) + R(3) * .20 * bad, R(4) * .16 * bad, 'YXZ'));
        const fly = (T0, vx, vy, vz) => { const g = 13; p.x += vx * T0; p.z += vz * T0; p.y += vy * T0 - g * T0 * T0; if (p.y < .3 && Math.hypot(p.x, p.z) < w.R) p.y = .3; q.premultiply(r.setFromAxisAngle(V3(R(5), R(6), R(7)).normalize(), T0 * (5 + R(8) * 6))); k = clamp((LIFE - T0 * 60) / 16); };
        if (d.kind === 'wall') {
          if (o.n === 2 && j === COLS * ROWS - 1 - (i % 2) * 2) fly(u, o.x * 3, 3, o.z * 3); // ร้าวขั้นสอง ก้อนบนหลุดไปหนึ่ง
          if (o.n === 3) { const v = 2.2 + Math.min(12, o.v) * .42; fly(u, o.x * v * (1 + R(9) * .7) + d.k * off * 1.6, 3.4 + R(10) * 3 + row, o.z * v * (1 + R(9) * .7) - d.s * off * 1.6); }
        } else if (o.n === 3 || o.n === 4) { // เอนช้าๆ แล้วฟาดลงพร้อมกับที่กติกานับ
          const T0 = o.n === 4 ? 1 : clamp(t / SOLID.warn), lean = o.n === 4 ? 1 : .07 * T0 + .93 * Math.pow(clamp((T0 - .62) / .38), 2), ang = lean * Math.PI / 2; p.set(d.x + o.x * Math.sin(ang) * y0, Math.max(d.w * .8 * lean, Math.cos(ang) * y0), d.z + o.z * Math.sin(ang) * y0); q.setFromAxisAngle(V3(o.z, 0, -o.x), ang); if (o.n === 4) k = clamp((44 - t) / 14);
        }
        if (o.n === 5) { p.y -= 12 * u * u; k = clamp((70 - t) / 20); }
        this.P[n].compose(p, q, s.setScalar(Math.max(k, .0001))); this.K[n] = o.n > 2 ? 2 : o.n;
      }
      if (d.kind === 'pillar' && o.n === 3) tip = [d, o, t];
    });
    this.mark.visible = !!tip; if (tip) { this.mark.position.x = tip[0].x; this.mark.position.z = tip[0].z; this.mark.rotation.y = Math.atan2(tip[1].x, tip[1].z); this.mark.u.uK.value = clamp(tip[2] / SOLID.warn); }
  }
}
