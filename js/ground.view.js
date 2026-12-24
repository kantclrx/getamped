// ภาพพื้นของทุกฉากนอกจากลานกลม: วาดจากแผ่นชุดเดียวกับที่กติกาใช้ (maps.js) เห็นตรงไหนก็เหยียบตรงนั้น
// ใช้แค่สองแผ่นใหญ่: แผ่นบนถามทุกจุดว่ามีพื้นไหม แผ่นล่างไล่ตามสายตาลงไปหาข้างพื้น จึงได้ทุกรูปทรง ทุกหลุม และแผ่นที่ขยับ โดยไม่ต้องสร้างรูปใหม่
import * as T from '../vendor/three.module.min.js'; import { SHADE, LIGHT, GROUND, PIECES, shared } from './look.js'; import { MAPS, HOME, ground, eyes, isRound, mapOf } from './maps.js'; import { LOOK } from './style.js'; import { COMPASS } from './dusk.js';
const C = (was, now) => LOOK ? now : was; // สีเดิม กับสีในหน้าตาแบบใหม่ (?look=new)
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, u) => a + (b - a) * u;
export const boundsOf = g => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const b of g) if (!b.cut && b.m > 0) { const c = Math.abs(b.k), s = Math.abs(b.s), X = b.pie ? b.w : b.w * c + b.h * s, Z = b.pie ? b.w : b.w * s + b.h * c; x0 = Math.min(x0, b.x - X); x1 = Math.max(x1, b.x + X); z0 = Math.min(z0, b.z - Z); z1 = Math.max(z1, b.z + Z); } return x1 < x0 ? { x: 0, z: 0, w: 1, h: 1 } : { x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: (x1 - x0) / 2, h: (z1 - z0) / 2 }; };
// ภาพหนึ่งเฟรมอยู่ระหว่างสอง tick แผ่นที่ขยับจึงต้องไหลไปพร้อมกับคนที่ยืนอยู่บนนั้น
const between = (a, b, u) => !a || a === b || a.length !== b.length ? b : b.map((p, i) => { const q = a[i]; if (q.x === p.x && q.z === p.z && q.a === p.a && q.w === p.w && q.h === p.h) return p; const t = lerp(q.a, p.a, u); return { ...p, x: lerp(q.x, p.x, u), z: lerp(q.z, p.z, u), a: t, s: Math.sin(t), k: Math.cos(t), ...p.pie ? {} : { w: lerp(q.w, p.w, u), h: lerp(q.h, p.h, u), c: lerp(q.c, p.c, u) } }; });
// ห่างจากกลางฉากถึงขอบไกลสุด   ลานกลม = w.R
export const span = w => { if (isRound(w)) return w.R; const b = boundsOf(ground(w)); return Math.max(b.w, b.h); };

// ฉากที่อยากได้ลายพื้นของตัวเองใส่ไว้ที่ SKINS[ไอดี] = { top, side, deep, lip }   รูปพื้นยังมาจากแผ่นชุดเดิม เปลี่ยนได้แค่สี (docs/maps.md)
//   top = GLSL: vec3 skin(int top, vec2 L, vec2 P, float d, vec4 M, float e)   side = GLSL: vec3 wall(vec2 p, float y, float along)
export const SKINS = {};
export class Ground {
  constructor(add) { this.sets = {}; this.u = { uBox: { value: new T.Vector4(0, 0, 1, 1) } }; this.make = (id, k = {}) => { const m = this.sets[id] = this.build(add, k); m.top.visible = m.side.visible = false; return m; }; this.make('', {}); }
  build(add, { top, side, deep: DEEP = 2.6, lip }) {
    const flat = () => new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), { u } = this, out = {};
    out.top = add(flat(), `uniform vec4 uBox; varying vec2 vP; void main(){ vP = uBox.xy + position.xz * (uBox.zw + .4); gl_Position = projectionMatrix * viewMatrix * vec4(vP.x, 0., vP.y, 1.); }`, `${GROUND}${top || C('', COMPASS)}
    varying vec2 vP;
    vec3 tone(float t){ return t < .5 ? ${C('vec3(.96, .82, .62) : t < 1.5 ? vec3(.47, .80, .77) : t < 2.5 ? vec3(.98, .62, .66) : vec3(1., .80, .36)', 'vec3(.455, .640, .625) : t < 1.5 ? vec3(.40, .56, .70) : t < 2.5 ? vec3(.62, .52, .64) : vec3(.40, .57, .58)')}; }
    void main(){
      // แผ่นบนสุดตรงนี้คือแผ่นไหน และเส้นต่อระหว่างแผ่นต่างสี
      float d = 99., seam = 9.; int top = -1; vec2 L = vP;
      for (int i = 0; i < ${PIECES}; i++) { if (i >= uGn) break; vec2 q; float e = piece(i, vP, q); if (uG[i * 3 + 1].w > 1.5) { d = max(d, -e); if (e < 0.) { top = -1; seam = 9.; } } else { d = min(d, e); if (e < 0.) { top = i; L = q; seam = uG[i * 3 + 2].x > .5 ? -e : 9.; } else if (uG[i * 3 + 2].x > .5) seam = min(seam, e); } }
      if (d > .35) discard;
      if (abs(uInk) > .5) { float k = inkWorld(); gl_FragColor = vec4(vec3(uInk > 0. ? 1. - k * .96 : k), 1.); return; }
      vec4 M = top < 0 ? vec4(0.) : uG[top * 3 + 2]; float e = fwidth(vP.x) + fwidth(vP.y); vec3 c = tone(M.x);
${top ? `      c = skin(top, L, vP, d, M, e);
` : `      // กระเบื้องเรียงสลับแถว ติดไปกับแผ่น
      vec2 g = L / vec2(2.1, 1.45); g.x += .5 * mod(floor(g.y), 2.); vec2 f = abs(fract(g + .5) - .5) * vec2(2.1, 1.45); ${C('c *= .955 + .075 * hash2(floor(g) + float(max(top, 0)) * 7.); c = mix(c, c * vec3(.73, .57, .64), smoothstep(.022 + e * .6, .022, min(f.x, f.y)) * .8);', 'c *= .98 + .04 * hash2(floor(g) + float(max(top, 0)) * 7.); c = mix(c, c * vec3(.78, .83, .88), smoothstep(.016 + e * .6, .016, min(f.x, f.y)) * .8);')}
      // ตราหมัดบนแผ่นแรก
      if (top == 0) { ${C('float r = length(L), star = r * (1. + .30 * cos(atan(L.y, L.x) * 5. + 1.5708)); c = mix(c, vec3(.87, .24, .23), smoothstep(1.18 + e, 1.18, r) * .92); c = mix(c, vec3(1., .91, .72), smoothstep(.74 + e, .74, star)); c = mix(c, vec3(.87, .24, .23), smoothstep(.045 + e, .045, abs(r - 1.38)));', 'c = compass(c, length(L), atan(L.y, L.x), e);')} }
`}      // สายพาน: ลูกศรไหลไปทางที่พื้นพาไป
      float v = length(M.zw); if (v > .01) { vec2 n = M.zw / v; float s = dot(vP, n), t = abs(dot(vP, vec2(-n.y, n.x)) - floor(dot(vP, vec2(-n.y, n.x)) / 1.2 + .5) * 1.2), q = fract((s - uTime * v) / 1.6 + t * .55); c = mix(c, vec3(.17, .13, .21), step(q, .30) * step(t, .46) * .85); }
${top ? '' : `      if (M.y > .01) c = mix(c, vec3(1., .22, .16), ${C('step(.5, fract((vP.x + vP.y) * 1.3 - uTime * 2.)) * M.y * (.55 + .35 * step(.5, fract(uTime * (2. + M.y * 5.))))', '(.35 + .65 * step(.5, fract((vP.x + vP.y) * .65))) * M.y * .85')}); // กำลังจะหาย
      c = mix(c, vec3(.17, .13, .21), smoothstep(.045 + e, .045, seam) * .9);
      // แถบเตือนใกล้ขอบ เหมือนลานกลม
      float inb = smoothstep(-.62 - e, -.62, d), st = step(.5, fract((vP.x + vP.y) * .95)); c = mix(c, ${C('mix(vec3(.17, .13, .21), vec3(1., .74, .16), st)', 'mix(vec3(.17, .20, .34), vec3(.93, .70, .28), st)')}, inb);
      c = mix(c, vec3(.17, .13, .21), max(smoothstep(.035 + e, .035, abs(d + .62)), smoothstep(.02, .04, d)));`}
      c = mix(c, vec3(.17, .13, .21), smoothstep(.02, .04, d)); gl_FragColor = vec4(mix(c, mood(c, 1.), .72), 1.);
    }`, {}, u);
    out.side = add(flat(), `uniform vec4 uBox; varying vec3 vQ; void main(){ vQ = vec3(uBox.x + position.x * (uBox.z + 11.), -${DEEP}, uBox.y + position.z * (uBox.w + 11.)); gl_Position = projectionMatrix * viewMatrix * vec4(vQ, 1.); }`, `${GROUND}
    varying vec3 vQ; ${side || ''} float lip(float y){ return ${lip || `y > -.7 ? .33 : mix(.05, -1.5, (-y - .7) / ${(DEEP - .7).toFixed(2)})`}; }
    void main(){
      vec3 D = vQ - cameraPosition; if (D.y > -.01) discard; vec2 a = (cameraPosition + D * (cameraPosition.y / -D.y)).xz, H = vQ.xz - a; float l = length(H), s = 0., y = 0., hit = 0.; if (l > 30. || ground(a) < .3) discard; // ใต้แผ่นบน มองไม่เห็น ไม่ต้องไล่
      for (int i = 0; i < 18; i++) { y = -${DEEP} * s; float g = ground(a + H * s) - lip(y); if (g < .012) { hit = 1.; break; } s += max(g, .015) / l; if (s > 1.) break; }
      if (hit < .5) discard; if (abs(uInk) > .5) { float k = inkWorld(); gl_FragColor = vec4(vec3(uInk > 0. ? 1. - k * .96 : k), 1.); return; }
      vec2 p = a + H * s, h = vec2(.03, 0.); vec3 N = normalize(vec3(ground(p + h) - ground(p - h), y > -.7 ? .001 : -.02, ground(p + h.yx) - ground(p - h.yx)) + 1e-5); float d = dot(N, ${LIGHT}), along = p.x * N.z - p.y * N.x;
${side ? `      vec3 c = toon(wall(p, y, along), d * .6 + .3, 0., y);` : `      vec3 c = y > -.7 ? ${C('vec3(.91, .63, .42) : mix(vec3(.54, .30, .39), vec3(.45, .25, .35),', 'vec3(.40, .48, .64) : mix(vec3(.33, .39, .57), vec3(.28, .33, .50),')} step(.5, hash(floor(along * 1.1 + floor(y * 1.6) * .5)))); c = toon(c, d * .6 + .3, 0., y); c = mix(c, vec3(.17, .13, .21), max(smoothstep(.10, .06, abs(y + .7)), smoothstep(-.06, -.02, y)));
      c = mix(c, mood(${C('vec3(.98, .66, .52)', 'vec3(.20, .38, .66)')}, 1.), smoothstep(-.9, -${DEEP}, y) * .55);`} gl_FragColor = vec4(mood(c, .8), 1.);
    }`, {}, u); return out;
  }
  show(id) { for (const k in this.sets) this.sets[k].top.visible = this.sets[k].side.visible = k === id; }
  // was = แผ่นของ tick ก่อน   a = อยู่ระหว่างสอง tick แค่ไหน
  set(w, was, a = 1) {
    const g = between(was, ground(w), a).filter(b => b.m > 0); shared.uGn.value = Math.min(g.length, PIECES); g.slice(0, PIECES).forEach((b, i) => { const G = shared.uG.value; G[i * 3].set(b.x, b.z, b.w, b.h); G[i * 3 + 1].set(b.c, b.s, b.k, b.pie + (b.cut ? 2 : 0)); G[i * 3 + 2].set(b.tone || 0, b.hot || 0, ...b.flow || [0, 0]); });
    const on = mapOf(w) !== MAPS[HOME], id = on && SKINS[w.map] ? w.map : ''; if (id && !this.sets[id]) this.make(id, SKINS[id]); this.show(on ? id : null); if (on) { const b = boundsOf(g); this.u.uBox.value.set(b.x, b.z, b.w, b.h); } return on;
  }
}
// เศษหินร่วงจากขอบตรงไหนสักที่ [x, z, ทางออก x, z]
export function crumb(w) { const g = ground(w).filter(b => !b.cut && b.m > 0), b = g[Math.floor(Math.random() * g.length)], a = Math.random() * 6.28, D = b.w + b.h + 2, p = eyes.rim(w, b.x + Math.sin(a) * D, b.z + Math.cos(a) * D, .3), [x, z] = eyes.home(w, ...p); return [...p, -x, -z]; }
