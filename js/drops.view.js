// ภาพของของที่ตกจากรอยแยก: อ่านจาก w.drop ทั้งหมด ภาพจึงถูกเสมอแม้เน็ตทำให้ต้องย้อนเดิน   รูปทรงยังเป็นแบบร่าง
import * as T from '../vendor/three.module.min.js';
import { shared, SHADE, LIGHT } from './look.js'; import { Build } from './rig.js'; import { WHO } from './crew.js'; import { MOVES } from './sim.js';
import { FALL, LIE, HOLD, LEAK, PUFF, COVER, SONG, SEAT, WAVE, THINGS } from './drops.js';
const V = T.Vector3, M4 = T.Matrix4, TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), GOLD = '#ffc02e', LEAF = '#e0912a', RED = '#d8263c', DOUGH = '#fff1dc', WOOD = '#7a3fd0';
const lathe = (b, p, c, o = {}) => b.add(new T.LatheGeometry([...p].reverse().map(q => new T.Vector2(...q)), 28), c, o); // เขียนจากบนลงล่าง = ผิวหันออก
const GEO = {
  bell() { const b = new Build(); lathe(b, [[.001, 1.02], [.16, 1.01], [.30, .94], [.38, .80], [.42, .50], [.47, .20], [.58, .02], [.60, -.06]], GOLD); lathe(b, [[.60, -.06], [.52, -.05], [.40, .20], [.34, .70], [.001, .86]], '#6b3b16'); for (const [y, r] of [[.30, .455], [.66, .405]]) b.add(new T.TorusGeometry(r, .032, 6, 30), LEAF, { at: [0, y, 0], rot: [Math.PI / 2, 0, 0] }); b.add(new T.TorusGeometry(.12, .045, 7, 16), LEAF, { at: [0, 1.12, 0] }); return b.done(); },
  bun() { const b = new Build(); b.add(new T.SphereGeometry(1, 24, 16), DOUGH, { at: [0, .27, 0], scale: [.42, .29, .42] }); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; b.add(new T.SphereGeometry(1, 8, 6), '#f3d3ae', { at: [Math.sin(a) * .12, .52, Math.cos(a) * .12], rot: [0, a, 0], scale: [.035, .05, .12] }); } b.add(new T.SphereGeometry(1, 10, 8), RED, { at: [0, .57, 0], scale: [.07, .05, .07] }); lathe(b, [[.001, .0], [.40, .0], [.42, .035]], '#8fcf5a'); return b.done(); },
  chairs() { const b = new Build(); b.add(new T.BoxGeometry(.62, .42, .46), WOOD, { at: [0, .24, 0] }); b.add(new T.BoxGeometry(.68, .07, .52), GOLD, { at: [0, .47, 0] }); b.add(new T.BoxGeometry(.68, .06, .52), GOLD, { at: [0, .03, 0] }); b.add(new T.CylinderGeometry(.03, .03, .22, 8), LEAF, { at: [.42, .26, 0], rot: [0, 0, Math.PI / 2] }); b.add(new T.CylinderGeometry(.03, .03, .22, 8), LEAF, { at: [.53, .36, 0] }); b.add(new T.SphereGeometry(.07, 10, 8), RED, { at: [.53, .48, 0] }); b.add(new T.TorusGeometry(.13, .03, 6, 18), GOLD, { at: [0, .25, .235] }); lathe(b, [[.05, .50], [.07, .62], [.20, .82], [.28, .88]], GOLD); lathe(b, [[.28, .88], [.18, .80], [.05, .62]], LEAF); return b.done(); },
  seat() { const b = new Build(); b.add(new T.CylinderGeometry(.46, .50, .10, 26), GOLD, { at: [0, .06, 0] }); b.add(new T.CylinderGeometry(.40, .40, .06, 26), RED, { at: [0, .13, 0] }); b.add(new T.BoxGeometry(.70, .95, .09), RED, { at: [0, .66, -.46] }); for (const s of [-1, 1]) { b.add(new T.CylinderGeometry(.05, .05, 1.2, 8), GOLD, { at: [s * .37, .62, -.46] }); b.add(new T.SphereGeometry(.09, 10, 8), GOLD, { at: [s * .37, 1.26, -.46] }); } b.add(new T.ConeGeometry(.16, .26, 4), GOLD, { at: [0, 1.24, -.46] }); return b.done(); },
};
const VS = `attribute vec3 color, sn; uniform float uOut; uniform vec2 uRes; varying vec3 vN, vC, vW; void main(){ vC = color; vec4 w = modelMatrix * vec4(position, 1.); vN = normalize(mat3(modelMatrix) * normal); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;
  #ifdef OUTLINE
  vec2 d = (projectionMatrix * viewMatrix * vec4(normalize(mat3(modelMatrix) * sn + 1e-6), 0.)).xy; gl_Position.xy += normalize(d + 1e-5) * uOut / uRes * 2. * min(gl_Position.w, 7.5);
  #endif
}`, FS = `precision highp float; uniform float uInk, uTime; uniform vec4 uT; varying vec3 vN, vC, vW; ${SHADE} void main(){
  if (uT.w < .99 && fract(sin(dot(floor(gl_FragCoord.xy / 2.), vec2(12.9, 78.2))) * 43758.5) > uT.w) discard;
  #ifdef OUTLINE
  gl_FragColor = vec4(uInk > .5 ? vec3(1.) : uInk < -.5 ? vec3(0.) : vec3(.11, .07, .15), 1.); return;
  #endif
  vec3 N = normalize(vN), V = normalize(cameraPosition - vW); float d = dot(N, ${LIGHT}), rim = 1. - max(dot(N, V), 0.); if (abs(uInk) > .5) { gl_FragColor = vec4(inkBody(vC, d, rim), 1.); return; }
  gl_FragColor = vec4(toon(vC, d, rim, vW.y) + uT.rgb, 1.); }`;
// วงบนพื้น: รอบนอกหดเข้าหาวงในพอดีตอนของตก   uA.x = เหลือกี่ส่วน (0-1)  uA.y = 1 ตอนของนอนอยู่แล้ว
const MARK = `varying vec2 vU; uniform vec3 uA; void main(){ if (abs(uInk) > .5) discard; vec2 p = (vU * 2. - 1.) * 2.2; float r = length(p), a = atan(p.y, p.x), e = fwidth(r) * 1.4, in_ = .62; float ring = smoothstep(.07 + e, .07, abs(r - in_)) * step(.35, fract(a * 1.90986 + uTime * .5)), run = smoothstep(.05 + e, .05, abs(r - in_ - uA.x * 1.45)) * (1. - uA.y), dark = step(r, in_ * (1. - uA.x * .55)) * .62 * (1. - uA.y);
  float edge = smoothstep(.13 + e, .13, abs(r - in_)) * .8; float k = max(max(ring, run), max(dark, edge * (1. - uA.y * .4))); if (k < .03) discard; vec3 c = mix(vec3(.11, .05, .2), mix(vec3(.66, .30, 1.), vec3(1., .92, .55), step(.5, uA.z)), max(ring, run)); gl_FragColor = vec4(c, k); }`;
const RIFT = `varying vec2 vU; uniform vec3 uA; void main(){ vec2 p = vU * 2. - 1.; float w = (1. - p.y * p.y) * .42 * uK, n = (noise(vec2(p.y * 9., uTime * 6.)) - .5) * .16 * uK, d = w - abs(p.x + n); if (d < 0.) discard; if (abs(uInk) > .5) { gl_FragColor = vec4(vec3(uInk > 0. ? 0. : 1.), 1.); return; } vec3 c = mix(vec3(.10, .02, .24), vec3(.48, .14, .92), step(.5, noise(p * 6. + uTime * 2.))); c = mix(c, vec3(.95, .82, 1.), smoothstep(.10, .06, d)); gl_FragColor = vec4(c, 1.); }`;
const BEAM = `varying vec2 vU; uniform vec3 uA; void main(){ if (abs(uInk) > .5) discard; float x = abs(vU.x * 2. - 1.), k = (1. - vU.y) * (1. - vU.y) * step(x, .9) * (.45 + .25 * step(.72, x)) * uK; if (k < .02) discard; gl_FragColor = vec4(uC, k); }`;
const WIDE = `varying vec2 vU; uniform vec3 uA; void main(){ if (abs(uInk) > .5) discard; vec2 p = vU * 2. - 1.; float r = length(p), e = fwidth(r) * 1.4, k = smoothstep(.03 + e, .03, abs(r - .95)) * step(.45, fract(atan(p.y, p.x) * 3.1831 + uTime * .4)) * .9 + step(r, .95) * .10; if (k < .03) discard; gl_FragColor = vec4(uC, k); }`;
const ARROW = `varying vec2 vU; uniform vec3 uA; void main(){ if (abs(uInk) > .5) discard; float x = abs(vU.x * 2. - 1.), y = vU.y, c = step(.5, fract(y * 3. + x * .6 - uTime * 2.4)); if (x > mix(.62, .3, y)) discard; gl_FragColor = vec4(mix(vec3(1., .35, .25), vec3(1., .95, .7), c), .85 * uK); }`;
export class Loot {
  constructor(scene, zones) {
    Object.assign(this, { scene, zones, geo: {}, pool: {}, used: {}, tick: -1 }); const { add, PLAIN } = zones, flat = (w, h = w) => new T.PlaneGeometry(w, h).rotateX(-Math.PI / 2);
    this.make = { mark: () => { const m = add(flat(4.4), PLAIN, MARK); m.renderOrder = 1; return m; }, rift: () => add(new T.PlaneGeometry(1.5, 1.9), PLAIN, RIFT), beam: () => add(new T.PlaneGeometry(1.1, 3.4).translate(0, 1.7, 0), PLAIN, BEAM, { depthWrite: false }), wide: () => { const m = add(flat(2), PLAIN, WIDE); m.renderOrder = 1; return m; }, arrow: () => { const m = add(flat(1.1, 2.6).translate(0, 0, 1.3), PLAIN, ARROW); m.renderOrder = 1; return m; } };
  }
  // ขอชิ้นภาพหนึ่งชิ้น   ชิ้นที่ไม่มีใครขอในเฟรมนี้ถูกซ่อน
  take(k) {
    const l = this.pool[k] ||= [], i = this.used[k] = (this.used[k] ?? -1) + 1; if (l[i]) { l[i].visible = true; return l[i]; }
    let o; if (this.make[k]) o = this.make[k](); else {
      const g = this.geo[k] ||= GEO[k](), u = { ...shared, uT: { value: new T.Vector4(0, 0, 0, 1) } }; o = new T.Group(); o.u = u; for (const [defines, side] of [[{ OUTLINE: 1 }, T.BackSide], [{}, T.FrontSide]]) { const m = new T.Mesh(g, new T.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: u, defines, side })); m.frustumCulled = false; o.add(m); } this.scene.add(o);
    }
    l[i] = o; o.visible = true; return o;
  }
  update(w, acts, seen, time, cam, yaw, snd, fx) {
    this.used = {}; const D = w.drop; if (D) this.draw(w, D, acts, seen, time, cam, yaw, snd, fx);
    for (const k in this.pool) for (let i = (this.used[k] ?? -1) + 1; i < this.pool[k].length; i++) this.pool[k][i].visible = false;
  }
  put(k, x, y, z, s = 1, ry = 0, rx = 0, rz = 0) { const o = this.take(k); o.position.set(x, y, z); o.rotation.set(rx, ry, rz, 'YXZ'); o.scale.setScalar(s); if (o.u?.uT) o.u.uT.value.set(0, 0, 0, 1); return o; }
  draw(w, D, acts, seen, time, cam, yaw, snd, fx) {
    const fresh = w.tick !== this.tick; this.tick = w.tick; const blink = (left, o) => { if (left < 100 && Math.floor(left / 6) % 2) o.visible = false; };
    for (const o of D.on) {
      if (!GEO[o.k]) continue; // มีคนตกรอบพอดี tick ที่ของประกาศ = ของไม่มีชนิด (หายไปเองใน tick หน้า) ห้ามให้ภาพค้างทั้งเกม
      const big = o.k === 'bell' ? .92 : 1.1;
      if (o.st === 'warn') {
        const m = this.put('mark', o.x, .045, o.z), left = 1 - o.t / FALL; m.u.uA.value.set(left, 0, 1); const u = clamp(o.t / 14, 0, 1), r = this.put('rift', o.x, 2.45, o.z, 1, yaw); r.u.uK.value = u * (1 + .15 * Math.sin(time * 11));
        const peek = clamp((o.t - 20) / 40, 0, 1), fall = clamp((o.t - FALL + 22) / 22, 0, 1), q = this.put(o.k, o.x + Math.sin(yaw) * .1, 2.0 * (1 - fall * fall) + (1 - peek) * .5, o.z + Math.cos(yaw) * .1, big * (.25 + .5 * peek + .25 * fall), time * 2 * (1 - fall) + yaw, 0, Math.sin(time * 9) * .15 * (1 - fall)); if (o.t < 20) q.visible = false; if (fresh && o.k === 'bell' && o.t % 45 === 20) snd.bong(.18 + .3 * o.t / FALL);
      } else if (o.st === 'lie') {
        const j = Math.max(0, 1 - o.t / 16), q = this.put(o.k, o.x, Math.abs(Math.sin(o.t * .35)) * .5 * j + .04 + .05 * (1 + Math.sin(time * 4)), o.z, big, yaw + time * .8), m = this.put('mark', o.x, .045, o.z); m.u.uA.value.set(0, 1, 1); blink(LIE - o.t, q); const g = .10 + .10 * Math.sin(time * 6); q.u.uT.value.set(g, g, g * .6, 1);
      } else if (o.st === 'held') {
        const p = seen[o.by], f = w.f[o.by]; if (!p) continue; const a = acts[o.by].m, e = f.st === 'atk' ? f.t : -1, q = this.take(o.k), R = new V().setFromMatrixPosition(a[5]), L = new V().setFromMatrixPosition(a[8]); const mid = o.k === 'bell' ? new V(p.x, Math.max(R.y, L.y, p.y + 1.62) + .12, p.z) : f.move === 'dr_e' && e >= 0 ? R.lerp(L, .5).add(new V(Math.sin(f.face) * .14, -.06, Math.cos(f.face) * .14)) : new V(p.x, p.y + 1.95 + Math.sin(time * 5) * .03, p.z), bite = f.move === 'dr_e' && e >= 0 ? 1 - .17 * Math.floor(4 * clamp(e / MOVES.dr_e.from, 0, .99)) : 1; // กัดสี่คำ
        q.position.copy(mid); q.rotation.set(0, f.face, 0); q.scale.setScalar((o.k === 'bell' ? .72 : f.move === 'dr_e' && e >= 0 ? 1.25 : .66) * bite); q.u.uT.value.set(0, 0, 0, 1); blink(HOLD - o.t, q);
      } else if (o.st === 'fly') { const s = w.shots.find(s => s.n === o.sh), u = s ? s.t / MOVES[s.move].shot.len : 1; this.put(o.k, o.x, 1.25 + Math.sin(u * Math.PI) * .9 - u * .8, o.z, o.k === 'bell' ? .95 : .75, s ? Math.atan2(s.dx, s.dz) : 0, u * (o.k === 'bell' ? TAU : TAU * 2)); }
    }
    for (const e of D.fx) {
      const p = seen[e.by], f = w.f[e.by]; if (!p || f.out) continue;
      if (e.k === 'bell') { // ระฆังคลุมถึงเอว เหลือแต่ขา
        const land = clamp((COVER - e.t) / 7, 0, 1), sh = e.s > 0 ? e.s / 30 : 0, run = f.st === 'walk' || f.st === 'run', ring = f.move === 'dr_k' && f.st === 'atk' ? clamp(f.t / 12, 0, 1) : 0, q = this.put('bell', p.x + Math.sin(time * 70) * .06 * sh, p.y + .50 + (1 - land) * 1.6 + (run ? Math.abs(Math.sin(f.gait)) * .07 : 0) + ring * .12, p.z, 1.18, f.face, Math.sin(time * 60) * .16 * sh, (run ? Math.sin(f.gait) * .13 : 0) + Math.sin(time * 38) * .10 * ring); if (e.t < 40 && Math.floor(e.t / 5) % 2) q.u.uT.value.set(.25, .2, .1, 1);
        const c = this.put('wide', p.x, .046, p.z, WAVE); c.u.uC.value.set(ring > 0 ? '#fff3b0' : GOLD); acts[e.by].m[2].multiply(new M4().makeScale(.01, .01, .01)); for (const i of [3, 4, 5, 6, 7, 8, 15, 16]) acts[e.by].m[i].multiply(new M4().makeScale(.01, .01, .01)); // หัว แขน และของในมืออยู่ข้างใน
      } else if (e.k === 'bun') { // ตัวพองกลม ใกล้หมดเวลาสั่นและมีลูกศรบอกทางที่จะปลิว
        const u = clamp((PUFF - e.t) / 14, 0, 1), soft = e.t < LEAK ? 1 - e.t / LEAK : 0, br = Math.sin(time * 5) * .03 + (soft ? Math.sin(time * 50) * .05 * soft : 0), k = (u < 1 ? u * (1.25 - .25 * u) : 1), a = acts[e.by], W = 1 + (.42 + br) * k, S = new M4().makeTranslation(p.x, p.y, p.z).multiply(new M4().makeScale(W, 1 + (.03 - br) * k, W)).multiply(new M4().makeTranslation(-p.x, -p.y, -p.z)), belly = new M4().makeScale(1 + .80 * k, 1 + .34 * k, 1 + .95 * k);
        for (const m of a.m) m.premultiply(S); a.m[0].multiply(belly); a.m[1].multiply(belly); if (soft) { a.u.uGlow.value.set('#ff5a3c').multiplyScalar(Math.floor(e.t / 5) % 2 ? .5 : 0); const r = this.put('arrow', p.x, .05, p.z, 1, f.face + Math.PI); r.u.uK.value = 1; if (fresh && e.t % 6 === 0) snd.leak?.(); }
      }
    }
    const G = D.song; if (G) for (const c of G.c) {
      const col = c.by >= 0 ? WHO[c.by % WHO.length].color : GOLD, u = clamp((SONG - G.t) / 14, 0, 1), y = (1 - u) * -1.3 + (G.t < 60 ? Math.abs(Math.sin(time * 16)) * .05 : 0), r = Math.hypot(c.x, c.z), a = r > .1 ? Math.atan2(-c.x, -c.z) : yaw, q = this.put('seat', c.x, y, c.z, 1, a); if (c.by >= 0) { const k = new T.Color(col); q.u.uT.value.set(k.r * .28, k.g * .28, k.b * .28, 1); }
      const m = this.put('wide', c.x, .046, c.z, SEAT); m.u.uC.value.set(col); const b = this.put('beam', c.x, .05, c.z, 1, yaw); b.u.uC.value.set(col); b.u.uK.value = u * (c.by >= 0 ? .6 : 1);
    }
    if (G && fresh && G.t % 12 === 0) snd.note([0, 4, 7, 12, 9, 7, 4, 2][(SONG - G.t) / 12 % 8], G.t < 72);
  }
}
