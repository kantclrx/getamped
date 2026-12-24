// ภาพของฉากลองสนามสูง (กล่องล้วน ยังไม่ใช่งานศิลป์จริง): สีบอกความสูง   แถบสว่างที่ขอบบน = ตรงนี้คือขอบ   เงากลมใต้เท้า = จะลงตรงไหนที่ความสูงไหน
import * as T from '../../vendor/three.module.min.js'; import { Build } from '../rig.js'; import { INK, SHADE, LIGHT, shared } from '../look.js'; import { BLOCKS, HALF, MID, high, standing } from './tall.js';
const COLOR = y => y > 3 ? ['#f3c568', '#b9793f'] : y > 1.5 ? ['#d98fa0', '#8d5470'] : ['#a9b6c6', '#66748f'], RIM = '#fff3d6', BACK = 4.6;
export class View {
  constructor(V) {
    Object.assign(this, { V, lift: 0, back: 0 }); this.parts = [-1, 0, 1].map(p => this.solid(V.scene, BLOCKS.filter(o => o.part === p), p)); this.spots = Array.from({ length: 4 }, () => { const m = V.zones.add(new T.CircleGeometry(.62, 28).rotateX(-Math.PI / 2), V.zones.PLAIN, `varying vec2 vU; void main(){ if (abs(uInk) > .5) discard; float r = length(vU * 2. - 1.); gl_FragColor = vec4(.10, .06, .18, (r > .82 ? .8 : .42) * uK); }`); m.renderOrder = 1; return m; }); this.show(true);
  }
  solid(scene, list, part) {
    const b = new Build(), box = (x0, x1, y0, y1, z0, z1, c) => b.add(new T.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), c);
    for (const o of list) { const [top, side] = COLOR(o.y); box(o.x0, o.x1, 0, o.y - .16, o.z0, o.z1, side); box(o.x0, o.x1, o.y - .16, o.y, o.z0, o.z1, top); box(o.x0, o.x1, o.y - .16, o.y + .012, o.z1 - .14, o.z1 + .03, RIM); }
    const [L, R] = part ? [part < 0 ? -HALF[0] : 7, part < 0 ? -7 : HALF[0]] : [-7, 7]; box(L, R, 0, BACK, MID - HALF[1] - .5, MID - HALF[1], '#4c5a80'); box(L, R, BACK, BACK + .2, MID - HALF[1] - .5, MID - HALF[1] + .05, '#8fa0c8'); // กำแพงหลัง
    box(L, R, 0, .34, MID + HALF[1], MID + HALF[1] + .25, '#8fa0c8'); // ราวหน้า เตี้ย ไม่บังคน
    const g = b.done(), u = { ...shared }, pair = [[T.FrontSide, `varying vec3 vN, vC, vW; void main(){ vN = normal; vC = color; vec4 q = modelMatrix * vec4(position, 1.); vW = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }`, `varying vec3 vN, vC, vW; void main(){ vec3 N = normalize(vN); float d = dot(N, ${LIGHT}); if (abs(uInk) > .5) { float q = inkWorld(); gl_FragColor = vec4(vec3(uInk > 0. ? 1. - q : q), 1.); return; }
      vec3 c = vC * (N.y > .5 ? 1. : .72 + .28 * smoothstep(0., .5, abs(d))); vec2 g = N.y > .5 ? vW.xz : vec2(vW.x + vW.z, vW.y), f = abs(fract(g / 2.2) - .5) * 2.2; float e = fwidth(g.x) + fwidth(g.y); c = mix(c, c * .86, smoothstep(.03 + e, .03, min(f.x, f.y))); gl_FragColor = vec4(mood(c, .8), 1.); }`],
    [T.BackSide, `uniform vec2 uRes; void main(){ vec4 p = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.); vec2 d = (projectionMatrix * viewMatrix * vec4(sn, 0.)).xy; p.xy += normalize(d + 1e-5) * 2.2 / uRes * 2. * min(p.w, 20.); gl_Position = p; }`, `void main(){ gl_FragColor = vec4(uInk < -.5 ? vec3(1.) : vec3(.12, .07, .17), 1.); }`]];
    return pair.map(([side, vs, fs]) => { const m = new T.Mesh(g, new T.ShaderMaterial({ side, uniforms: u, vertexShader: `attribute vec3 color, sn; ${vs}`, fragmentShader: `precision highp float; uniform float uInk; ${INK}${SHADE}${fs}` })); m.frustumCulled = false; scene.add(m); return m; });
  }
  show(on) { this.on_ = on; for (const p of this.parts) for (const m of p) m.visible = on; for (const m of this.spots) m.visible = false; }
  on() {}
  update(w, prev, a, time, dt, seen) {
    const left = standing(w.time); this.parts.forEach((p, i) => { const up = i === 1 || left.length === BLOCKS.length; for (const m of p) m.visible = this.on_ && up; });
    this.spots.forEach((m, i) => { const s = seen[i], f = w.f[i]; m.visible = !!f && !f.out && s.y > .05; if (m.visible) { const y = high(s.x, s.z, w.time); m.position.set(s.x, y + .03, s.z); m.u.uK.value = 1; } });
  }
}
