// ภาพของก้ามแยกพิภพ (ร่างหยาบ ใช้ลองกติกาก่อน ท่าทาง โมเดล และเสียงจริงทำหลังกติกาผ่าน)
// ภาษาภาพ = หินดำกับทรายขาว แสงส้มอ่อนจากใต้ดิน   ทางไถลอ่านจากรูปก่อนสี: ลูกศรขาวทึบ = เข้าหาโคน   ลูกศรดำขอบส้ม = ออก
import { Build } from '../rig.js'; import { SHADE, LIGHT } from '../look.js'; import { WHO } from '../crew.js';
import { WIDE, WARN, GO, SKY, where, pin, live, drift, linesOf } from './claw.js';
const ROCK = '#39343f', SAND = '#fff3da', GLOW = '#ffa65c', DARK = '#1b1722', TAU = 6.283;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a);

/* ---------- ท่าทางหยาบ ---------- */
const low = { h: [0, .56, 0], hr: [.10, 0, 0], c: [.24, 0, 0], n: [-.12, 0, 0], r: [-.28, .09, -.22], l: [.26, .09, .26] };
const UP = { h: [0, .78, -.04], hr: [-.12, 0, 0], c: [-.24, 0, 0], n: [-.2, 0, 0], R: [-.24, 1.80, .06], L: [.40, 1.16, .30], W: [0, 1, -.1], r: [-.26, .09, -.16], l: [.24, .09, .18] };
const DOWN = { h: [0, .42, .12], hr: [.34, 0, 0], c: [.58, 0, 0], n: [-.4, 0, 0], R: [-.10, .52, .62], L: [.42, .82, .10], W: [0, -.8, .6], r: [-.28, .09, -.34], l: [.26, .09, .34] };
const POKE = { h: [0, .64, .16], hr: [.10, .3, 0], c: [.16, .3, 0], n: [-.1, -.5, 0], R: [-.14, 1.12, .74], L: [.34, 1.0, .10], W: [0, .05, 1], r: [-.20, .09, -.36], l: [.20, .09, .36] };
const BACK = { h: [0, .62, -.12], hr: [.04, -.6, 0], c: [.08, -.4, 0], n: [0, .9, 0], R: [-.52, 1.10, -.22], L: [.10, 1.10, .40], W: [-.3, .2, -.9], r: [-.24, .09, -.30], l: [.22, .09, .24] };
const hitAt = (a, b, c) => [[a, BACK, 'out'], [b, POKE, 'in'], [c, { ...low }, 'io']], slam = (a, b, c) => [[a, UP, 'out'], [b, DOWN, 'in'], [c, DOWN, 'out']];
const poses = {
  rest: { h: [0, .70, 0], hr: [0, .35, 0], c: [.06, .1, 0], n: [.02, -.4, 0], R: [-.34, .92, .30], L: [.30, 1.02, .32], W: [-.1, .45, .9], r: [-.24, .09, .10], l: [.24, .09, -.12] },
  guard: { h: [0, .56, -.06], hr: [.06, 0, 0], c: [.24, 0, 0], n: [.1, 0, 0], R: [-.04, 1.10, .44], L: [.24, 1.0, .34], W: [.2, .98, .1], r: [-.27, .09, -.2], l: [.25, .09, .24] },
  kneel: { claw_j: DOWN }, side: {},
  moves: { claw_1: hitAt(4, 6, 20), claw_2: hitAt(4, 7, 22), claw_3: hitAt(8, 11, 30), claw_s: slam(13, 19, 27), claw_h: slam(18, 26, 34), claw_x: [[5, { ...low }, 'out'], [14, { ...BACK, h: [0, .52, 0] }, 'io'], [18, { ...POKE, R: [.36, .84, .60], W: [.9, 0, .3] }, 'in']], claw_d: hitAt(7, 11, 24), claw_r: [[14, BACK, 'out'], [18, DOWN, 'in'], [34, DOWN, 'out']], claw_t: [[12, DOWN, 'out'], [18, { ...DOWN, hr: [.3, 1, 0] }, 'in'], [27, DOWN, 'out']],
    claw_j: slam(8, 12, 60), claw_v: [[10, { ...UP, r: [-.14, .4, .1], l: [.14, .5, .1] }, 'out'], [36, { ...UP, r: [-.14, .4, -.1], l: [.14, .5, .2] }, 'io']], claw_g: [[4, { ...low, R: [-.02, 1.16, .52], W: [0, .8, .5] }, 'out'], [16, { ...low, R: [-.02, 1.16, .50], W: [0, .8, .5] }, 'out']], claw_g2: hitAt(7, 11, 24), claw_k: [[4, { ...low, h: [0, .40, 0], R: [0, 1.0, .40], W: [.3, .9, .1] }, 'out'], [18, { ...low, h: [0, .40, 0], R: [0, 1.0, .40], W: [.3, .9, .1] }, 'out']], claw_k2: hitAt(10, 15, 28), claw_u: slam(22, 30, 46) },
};
const claw = (b, T) => {
  const ball = new T.SphereGeometry(1, 12, 9), cone = new T.ConeGeometry(1, 1, 7), put = (g, c, at, scale, rot = [0, 0, 0]) => b.add(g, c, { bone: 15, at, scale, rot });
  put(ball, ROCK, [0, .20, 0], [.17, .22, .13]); put(ball, ROCK, [0, .46, 0], [.26, .24, .15]); put(ball, SAND, [0, .47, .06], [.17, .17, .12]);
  for (const q of [-1, 1]) { put(ball, ROCK, [q * .22, .68, 0], [.11, .22, .11], [0, 0, q * .25]); put(cone, ROCK, [q * .16, .96, 0], [.10, .40, .10], [0, 0, -q * -.45]); put(cone, GLOW, [q * .13, .78, .02], [.04, .30, .06], [0, 0, q * .3]); put(ball, DARK, [q * .09, .64, .16], [.03, .10, .03]); put(ball, '#ffffff', [q * .09, .74, .18], [.055, .06, .055]); put(ball, DARK, [q * .09, .745, .225], [.026, .032, .02]); }
};
const tag = (V, x, z, t, e) => V.tag({ x, y: 1.4, z }, t, e.id ? 0 : 1), thud = (s, k = 1) => { if (!s.ready()) return; s.land(6 * k); s.noise(420, 140, .22, .3 * k, { q: .8, wet: .2 }); };

export default {
  id: 'claw', colors: [SAND, ROCK, GLOW], dark: '#2a2530', portrait: .5, poses, particles: {}, reach: 1, trail: { width: .2, kind: 1 },
  gear(b, { T }) { claw(b, T); },
  ev: {
    cut(V, e) { thud(V.snd, 1); V.shake(.25); }, laid(V, e) { thud(V.snd, 1.4); V.shake(.2); }, warn(V, e) { if (V.snd.ready()) V.snd.tone(70, 110, .28, .3, { type: 'sawtooth' }); },
    slide(V, e) { thud(V.snd, 2); V.shake(.5); tag(V, e.x, e.z, 'ครืน!', e); }, pin(V, e) { thud(V.snd, 1.2); tag(V, e.cx, e.cz, 'กลับทาง!', e); }, pop(V, e) { thud(V.snd, 1.6); V.shake(.4); }, sky(V, e) { tag(V, e.x, e.z, 'หนีบฟ้า!', e); },
  },
  photo: { atk: [1.4, { 0: 'atk', 11: 'atk', 26: 'atk' }, [5, 18, 36, 46]], skill: [3, { 0: 'skill' }, [14, 24, 32, 44]] },
  pips: f => f.k?.ln ? 2 - f.k.ln.n : 0,
  field({ T, scene, add, PLAIN, shared, i }) {
    const flat = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), H = `varying vec2 vU; uniform vec3 uA, uB; `;
    // รอย: แกนสว่าง ฟันเลื่อยขอบดำ   uA: x ยาวกี่เมตร y กรีดไปกี่ส่วน z กำลังเตือนหรือไถล
    const line = add(flat, PLAIN, `${H}void main(){ if (abs(uInk) > .5) discard; float y = (.5 - (vU.y - .5) - .0), u = vU.y * uA.x, s = (vU.x - .5) * .8; if (vU.y > uA.y) discard; float z = abs(fract(u * 1.6 + (s > 0. ? .5 : 0.)) - .5) * 2., open = uA.z > .5 ? .10 : .05, w = open + z * .10, end = min(u, uA.x * uA.y - u); w *= smoothstep(0., .35, end); float d = abs(s) - w, e = fwidth(s) * 1.2; float k = smoothstep(.075 + e, .075, d); if (k < .02) discard; vec3 c = d > 0. ? vec3(.10, .08, .13) : abs(s) < open * .9 ? vec3(1., .66, .34) : vec3(1., .97, .88); gl_FragColor = vec4(c, k); }`); line.renderOrder = 3;
    // สองข้างรอย: ข้างละลูกศรใหญ่หนึ่งดอก หัวอยู่ปลายที่คนจะไป เห็นเฉพาะตอนเตือนกับไถล   uA: x ยาว y ทิศ z 1 = กำลังไถล   uB: x กว้างข้างละ y ไหลไปแล้วกี่เมตร
    const strip = add(flat, PLAIN, `${H}void main(){ if (abs(uInk) > .5) discard; float u = vU.y * uA.x, s = (vU.x - .5) * 2. * uB.x, go = (s > 0. ? -1. : 1.) * uA.y, mid = min(uB.x, 1.8) * .55, m = abs(abs(s) - mid), v = go * (u - uA.x * .5), L = uA.x * .5 - .25;
      float sh = max(m - .30, max(v - L + 1.0, -v - L)), hd = max(m * 1.02 + (v - L) * .62, (L - 1.25 - v)), d = min(sh, hd), e = fwidth(u) * 1.2 + fwidth(s) * .6; float k = smoothstep(.10 + e, .10, d), core = smoothstep(e, 0., d); bool inn = go < 0.; vec3 K = vec3(.10, .08, .13), W = vec3(1., .97, .88), O = vec3(1., .60, .28);
      float run = step(fract((v - uB.y) * .9 + m * .5), .30) * step(v, L - 1.0); vec3 c = inn ? mix(K, run > .5 ? vec3(1., .80, .50) : W, core) : mix(O, run > .5 ? vec3(.42, .34, .44) : K, core);
      float edge = smoothstep(.05, .03, abs(abs(s) - uB.x + .05)) * step(.45, fract(u * 1.2 - go * uB.y)); if (edge > k) { k = edge; c = K; } if (k < .02) discard; gl_FragColor = vec4(c, k); }`); strip.renderOrder = 2;
    const arrow = add(flat, PLAIN, `${H}void main(){ if (abs(uInk) > .5) discard; vec2 p = vec2((vU.x - .5) * 2., vU.y * 2. - 1.); float x = abs(p.x), sh = max(x - .26, abs(p.y + .35) - .55), hd = max(x * 1.0 + p.y - .92, -p.y + .10), d = min(sh, hd), e = fwidth(d) * 1.2; float k = smoothstep(.14 + e, .14, d); if (k < .02) discard; gl_FragColor = vec4(d > 0. ? vec3(.10, .08, .13) : uC, k); }`, { depthTest: false }); arrow.renderOrder = 6;
    const sky = add(flat, PLAIN, `${H}void main(){ if (abs(uInk) > .5) discard; vec2 p = vU * 2. - 1.; float r = length(p); if (r > 1.) discard; float q = fract((vU.y * uA.x - uB.y) / 1.2 + abs(p.x) * 1.2), k = max(step(q, .35) * .75, step(.95, r)) * uA.z; if (k < .02) discard; gl_FragColor = vec4(r > .95 ? vec3(.10, .08, .13) : vec3(1., .97, .88), k); }`); sky.renderOrder = 2;
    // หมุด: ก้ามหินปักพื้น ปลอกสีประจำตัวเจ้าของ
    const VS = `attribute vec3 color, sn; uniform float uOut; uniform vec2 uRes; varying vec3 vN, vC, vW; void main(){ vC = color; vec4 w = modelMatrix * vec4(position, 1.); vN = normalize(mat3(modelMatrix) * normal); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;
      #ifdef OUTLINE
      vec2 d = (projectionMatrix * viewMatrix * vec4(normalize(mat3(modelMatrix) * sn + 1e-6), 0.)).xy; gl_Position.xy += normalize(d + 1e-5) * uOut / uRes * 2. * min(gl_Position.w, 7.5);
      #endif
    }`, FS = `precision highp float; uniform float uInk; varying vec3 vN, vC, vW; ${SHADE}
      void main(){
        #ifdef OUTLINE
        gl_FragColor = vec4(uInk > .5 ? vec3(1.) : uInk < -.5 ? vec3(0.) : vec3(.08, .06, .11), 1.); return;
        #endif
        vec3 N = normalize(vN), V = normalize(cameraPosition - vW); float d = dot(N, ${LIGHT}), rim = 1. - max(dot(N, V), 0.); if (abs(uInk) > .5) { gl_FragColor = vec4(inkBody(vC, d, rim), 1.); return; } gl_FragColor = vec4(toon(vC, max(d, .28), 0., vW.y) + .03, 1.); }`;
    const own = WHO[i % WHO.length].color, B = new Build(), ball = new T.SphereGeometry(1, 12, 8), cone = new T.ConeGeometry(1, 1, 8), tube = new T.CylinderGeometry(1, 1, 1, 12);
    B.add(tube, ROCK, { at: [0, .16, 0], scale: [.34, .32, .34] }); B.add(tube, own, { at: [0, .46, 0], scale: [.27, .30, .27] }); B.add(ball, ROCK, { at: [0, .78, 0], scale: [.36, .28, .24] }); for (const q of [-1, 1]) { B.add(ball, ROCK, { at: [q * .30, 1.0, 0], scale: [.13, .24, .13], rot: [0, 0, q * .2] }); B.add(cone, SAND, { at: [q * .22, 1.30, 0], scale: [.12, .44, .12], rot: [0, 0, q * .42] }); }
    const g = B.done(), post = [[{ OUTLINE: 1 }, T.BackSide], [{}, T.FrontSide]].map(([defines, side]) => { const o = new T.Mesh(g, new T.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: shared, defines, side })); o.frustumCulled = false; o.visible = false; scene.add(o); return o; });
    const all = [line, strip, arrow, sky, ...post], hide = () => { for (const m of all) m.visible = false; }, M = Math;
    return { hide, update(f, _, { w, seen, time, i }) {
      hide(); const k = f.k, n = k?.ln; if (f.out || !k) return; if (k.v) { sky.visible = true; sky.position.set(k.v.x, .032, k.v.z); sky.rotation.y = M.atan2(k.v.dx, k.v.dz) + M.PI; sky.scale.set(SKY * 2, 1, SKY * 2); sky.u.uA.value.set(SKY * 2, 1, .9); sky.u.uB.value.set(0, time * 3, 0); }
      if (!n) return; const on = live(n), lay = (m, wide, y, l = n.l) => { m.visible = true; m.position.set(n.x + M.sin(n.a) * l / 2, y, n.z + M.cos(n.a) * l / 2); m.rotation.y = n.a + M.PI; m.scale.set(wide, 1, l); };
      lay(line, .8, .036); line.u.uA.value.set(n.l, n.c / n.l, on ? 1 : 0); if (n.c < n.l) return;
      const p = pin(M, n), jump = on ? M.abs(M.sin(time * 26)) * .10 : 0; if (!n.big) for (const m of post) { m.visible = true; m.position.set(p.x, jump, p.z); m.rotation.set(0, n.a + M.PI / 2, on ? M.sin(time * 40) * .06 : 0); m.scale.setScalar(on ? .74 : .66); }
      if (!on) return; const W = n.big ? 5 : WIDE; lay(strip, W * 2, .030); strip.u.uA.value.set(n.l, n.d, 1); strip.u.uB.value.set(W, n.g ? (GO - n.g) * .11 + 2 : (n.p ? 10 - n.w : WARN - n.w) * .06, 0);
      const me = w.f[0], d = me.out || me.y > .25 ? null : drift(M, linesOf(w).filter(live), seen[0]); if (d && d.n === n) { const s = seen[0]; arrow.visible = true; arrow.position.set(s.x + d.dx * 1.25, .07, s.z + d.dz * 1.25); arrow.rotation.y = M.atan2(d.dx, d.dz) + M.PI; arrow.scale.set(.95, 1, 1.5); arrow.u.uC.value.set('#ff3b52'); }
    } };
  },
};
