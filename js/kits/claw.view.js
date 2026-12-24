// ภาพของก้ามแยกพิภพ: ปูหินขี้หงุดหงิดที่เหลือแต่ก้ามข้างเดียวกับตาสองก้าน มันยืนยันว่าเดินหน้าคือเดินผิดทาง
// กลางทาง: โมเดล กับท่ากรีด กรีดขวาง สั่งพื้น และไพ่ตาย ทำจริงแล้ว   ท่าที่เหลือ เสียง และเอฟเฟกต์ยังเป็นร่างหยาบ
// ภาษาภาพ = หินดำกับทรายขาว แสงส้มอ่อนจากใต้ดิน   ทางไถลอ่านจากรูปก่อนสี: ลูกศรขาวทึบ = เข้าหาโคน   ลูกศรดำขอบส้ม = ออก
import { Build } from '../rig.js'; import { SHADE, LIGHT } from '../look.js'; import { LOOK as NEW } from '../style.js'; import { WHO } from '../crew.js';
import { WIDE, WARN, GO, SKY, where, pin, live, drift, linesOf } from './claw.js';
const ROCK = '#5a4f52', SAND = '#fff3da', GLOW = '#ffa65c', DARK = '#1b1722', TAU = 6.283;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a);

/* ---------- ท่าทาง ---------- */
const low = { h: [0, .54, 0], hr: [.10, .2, 0], c: [.24, .1, 0], n: [-.12, -.2, 0], r: [-.34, .09, -.18], l: [.32, .09, .24] };
const UP = { h: [0, .78, -.04], hr: [-.12, 0, 0], c: [-.24, 0, 0], n: [-.2, 0, 0], R: [-.24, 1.70, .06], L: [.40, 1.16, .30], W: [0, 1, -.1], r: [-.26, .09, -.16], l: [.24, .09, .18] };
const DOWN = { h: [0, .42, .12], hr: [.34, 0, 0], c: [.58, 0, 0], n: [-.4, 0, 0], R: [-.10, .92, .62], L: [.42, .82, .10], W: [0, -.95, .3], r: [-.28, .09, -.34], l: [.26, .09, .34] };
const POKE = { h: [0, .62, .16], hr: [.10, .3, 0], c: [.16, .4, 0], n: [-.1, -.6, 0], R: [-.14, 1.10, .62], L: [.36, 1.0, -.10], W: [.05, .05, 1], r: [-.22, .09, -.42], l: [.22, .09, .38] };
const BACK = { h: [0, .58, -.12], hr: [.04, -.6, 0], c: [.08, -.5, 0], n: [0, 1.0, 0], R: [-.50, 1.06, -.16], L: [.10, 1.14, .42], W: [-.75, .35, -.5], r: [-.26, .09, -.30], l: [.24, .09, .26] };
// กรีด: ชูก้ามสุดแขน อ้ากว้าง เอนหลังยกเท้าหน้า แล้วตอกลงพื้นตรงหน้า ค้างไว้ทั้งก้ามจมดิน
const HOIST = { h: [-.02, .84, -.14], hr: [-.22, -.15, 0], c: [-.40, -.15, 0], n: [.05, .15, 0], R: [-.16, 1.62, -.20], L: [.44, 1.42, .34], W: [.05, 1, -.22], r: [-.22, .09, -.22], l: [.20, .42, .34], lp: .5 };
const SPLIT = { h: [0, .44, .10], hr: [.28, .25, 0], c: [.46, .2, 0], n: [-.5, -.3, 0], R: [-.16, 1.08, .84], L: [.62, .96, -.34], W: [0, -.97, .24], r: [-.30, .09, -.52], l: [.34, .09, .40], rp: .9 };
// กรีดขวาง: บิดตัวเก็บก้ามไว้ต่ำข้างหลัง แล้วกวาดเรียดพื้นข้ามไปอีกฝั่ง
const COIL = { h: [-.10, .46, -.10], hr: [.12, -.95, 0], c: [.30, -.65, 0], n: [-.12, 1.35, 0], R: [-.62, .64, -.34], L: [-.16, 1.06, .46], W: [-.92, .12, -.38], r: [-.40, .09, -.30], l: [.34, .09, .26], rp: .5 };
const REAP = { h: [.10, .44, .10], hr: [.18, .75, 0], c: [.40, .75, 0], n: [-.20, -1.2, 0], R: [.44, .62, .60], L: [.52, 1.12, -.46], W: [.92, -.10, .40], r: [-.40, .09, -.10], l: [.40, .09, .16], rp: .6 };
// สั่งพื้น: ก้ามงับรอยไว้แน่น ย่อต่ำ สั่นทั้งตัว แล้วงัดพื้นบิดไปข้างๆ สุดแรง
const GRIP = { h: [0, .46, -.14], hr: [.10, -.25, 0], c: [.34, -.2, 0], n: [-.35, .3, 0], R: [-.10, 1.12, .62], L: [.10, 1.06, .62], W: [0, -.96, .28], r: [-.42, .09, -.10], l: [.40, .09, -.02] };
const PRY = { h: [.26, .52, -.26], hr: [-.14, .8, -.30], c: [-.26, .45, -.25], n: [.05, -1.0, 0], R: [.06, 1.10, .56], L: [.26, 1.10, .48], W: [-.62, -.72, .34], r: [-.34, .09, .30], l: [.56, .09, -.30], rp: .3 };
// ไพ่ตาย: ก้ามโตจนต้องแบกสองมือ เหวี่ยงขึ้นเหนือหัว แล้วทิ้งทั้งตัวลงไป
const HEAVE = { h: [0, .50, -.10], hr: [.10, -.5, 0], c: [.45, -.4, 0], n: [-.3, .5, 0], R: [-.36, .70, -.22], L: [-.06, .86, .30], W: [-.55, .45, -.70], r: [-.32, .09, -.26], l: [.30, .09, .30] };
const TITAN = { h: [0, .92, -.08], hr: [-.26, 0, 0], c: [-.42, 0, 0], n: [-.10, 0, 0], R: [-.15, 1.56, -.22], L: [.17, 1.54, -.18], W: [0, .74, -.67], r: [-.30, .09, -.16], l: [.30, .09, .16], rp: .45, lp: .45 };
const FELL = { h: [0, .34, .22], hr: [.55, 0, 0], c: [.80, 0, 0], n: [-.72, 0, 0], R: [-.12, 1.06, .74], L: [.16, 1.04, .72], W: [0, -.62, .78], r: [-.38, .09, -.56], l: [.40, .09, .30], rp: 1.1 };
const hitAt = (a, b, c) => [[a, BACK, 'out'], [b, POKE, 'in'], [c, { ...low }, 'io']], slam = (a, b, c) => [[a, UP, 'out'], [b, DOWN, 'in'], [c, DOWN, 'out']], shake = (o, s, k) => { for (const i of [1, 12, 13, 15, 16]) o[i] += s * k * (i % 3 ? .6 : 1); };
const poses = {
  rest: { h: [0, .68, 0], hr: [0, .55, 0], c: [.10, .2, 0], n: [.02, -.7, 0], R: [-.36, .98, .34], L: [.34, 1.00, .22], W: [-.16, .80, .56], r: [-.28, .09, .08], l: [.28, .09, -.10] },
  guard: { h: [0, .54, -.06], hr: [.06, 0, 0], c: [.24, 0, 0], n: [.1, 0, 0], R: [-.10, .84, .50], L: [.30, 1.0, .34], W: [.14, .98, .06], r: [-.30, .09, -.2], l: [.28, .09, .24] },
  adjust(o, f, t, time) {
    if (f.st === 'atk' && f.move === 'claw_x' && t > 3 && t < 17) shake(o, Math.sin(time * 70), .010 + t * .0022);
    if (f.st === 'atk' && f.move === 'claw_u' && t > 10 && t < 26) shake(o, Math.sin(time * 55), .014);
    if (f.st === 'win') { const j = Math.abs(Math.sin(t * .13)); o.set([-.30, 1.56 + j * .16, .10, .44, 1.0 + j * .3, .26], 12); o.set([-.1, 1, .12], 32); o[9] = -.12; o[0] += Math.sin(t * .13) * .16; } // เต้นไปข้างๆ
  },
  kneel: { claw_j: DOWN }, side: {},
  moves: {
    claw_1: hitAt(4, 6, 20), claw_3: hitAt(8, 11, 30), claw_d: hitAt(7, 11, 24), claw_g2: hitAt(7, 11, 24), claw_k2: hitAt(10, 15, 28), claw_j: slam(8, 12, 60),
    claw_s: [[11, HOIST, 'out'], [16, { ...HOIST, h: [-.02, .87, -.17] }, 'io'], [19, SPLIT, 'in'], [25, { ...SPLIT, h: [0, .40, .14] }, 'out'], [29, SPLIT, 'io']],
    claw_h: [[6, { ...low, R: [-.50, .84, 0], W: [-.8, .3, .2] }, 'out'], [16, COIL, 'out'], [22, { ...COIL, h: [-.14, .42, -.12] }, 'io'], [26, REAP, 'in'], [34, REAP, 'out']],
    claw_x: [[4, GRIP, 'out'], [14, { ...GRIP, h: [0, .36, -.10] }, 'io'], [17, PRY, 'in'], [23, PRY, 'out']],
    claw_u: [[8, HEAVE, 'out'], [18, TITAN, 'io'], [26, { ...TITAN, h: [0, .96, -.12] }, 'io'], [30, FELL, 'in'], [48, FELL, 'out']],
    claw_r: [[14, BACK, 'out'], [18, DOWN, 'in'], [34, DOWN, 'out']], claw_t: [[12, GRIP, 'out'], [18, PRY, 'in'], [27, PRY, 'out']],
    claw_v: [[10, { ...UP, r: [-.14, .4, .1], l: [.14, .5, .1] }, 'out'], [36, { ...UP, r: [-.14, .4, -.1], l: [.14, .5, .2] }, 'io']],
    claw_g: [[4, { ...low, R: [-.02, 1.06, .48], W: [0, .8, .5] }, 'out'], [16, { ...low, R: [-.02, 1.06, .46], W: [0, .8, .5] }, 'out']], claw_k: [[4, { ...low, h: [0, .40, 0], R: [0, .80, .40], W: [.2, .95, .1] }, 'out'], [18, { ...low, h: [0, .40, 0], R: [0, .80, .40], W: [.2, .95, .1] }, 'out']],
  },
};
/* ---------- ก้าม ---------- */
// แกน y = ปลายก้าม   แกน z = หลังก้าม (ฝั่งที่มีตา)   x = ทางที่ก้ามอ้า   กระดูก 16 = นิ้วใหญ่ที่ขยับได้ หมุนรอบ HINGE
const HINGE = [-.13, .50], ROCK2 = '#8c7d76', PIT = '#7c3b22';
function claw(b, { T, ball, cone, tube }) {
  const put = (g, c, at, scale, rot = [0, 0, 0], bone = 15) => b.add(g, c, { bone, at, scale, rot });
  put(tube, ROCK, [0, .02, 0], [.150, .20, .140]); put(tube, SAND, [0, .115, 0], [.168, .045, .156]); // ปลอกแขน
  put(ball, ROCK, [.02, .36, 0], [.300, .290, .190]); put(ball, SAND, [.02, .36, -.055], [.255, .245, .155]); // ฝ่ามือ หลังดำ ท้องขาว
  for (const [y, w, z] of [[.20, .20, .135], [.32, .25, .165], [.44, .22, .150]]) put(ball, ROCK2, [.02, y, z * .72], [w, .070, .085], [-.35, 0, 0]); // เกล็ดหลังก้ามซ้อนสามชั้น
  for (const [x, y, k] of [[.20, .27, 1], [.235, .40, .8], [-.17, .24, .75]]) { put(cone, '#e6d9c6', [x, y, .12], [.050 * k, .085 * k, .050 * k], [1.2, 0, 0]); put(ball, PIT, [x, y + .005, .155], [.022 * k, .022 * k, .016], [0, 0, 0]); } // เพรียงเกาะ
  put(ball, GLOW, [HINGE[0], HINGE[1], 0], [.098, .098, .150]); put(ball, DARK, [HINGE[0], HINGE[1], 0], [.055, .055, .172]); // บานพับ
  // นิ้วล่าง ติดกับฝ่ามือ
  for (const [x, y, r, z] of [[.150, .58, .125, .115], [.205, .72, .108, .098], [.205, .86, .086, .080], [.160, .98, .062, .060]]) put(ball, ROCK, [x, y, 0], [r, r * 1.12, z]);
  put(cone, SAND, [.095, 1.085, 0], [.056, .20, .050], [0, 0, .62]); for (const [x, y, k] of [[.085, .66, 1], [.105, .78, .9], [.095, .90, .75]]) put(cone, SAND, [x, y, 0], [.040 * k, .10 * k, .040], [0, 0, 1.45]);
  put(ball, GLOW, [.105, .72, 0], [.030, .19, .050], [0, 0, -.05]);
  // นิ้วบน ใหญ่กว่า ขยับได้ จุดศูนย์ = บานพับ
  const m = (g, c, at, sc, rot) => put(g, c, at, sc, rot, 16);
  for (const [x, y, r, z] of [[-.050, .06, .135, .125], [-.125, .20, .132, .115], [-.150, .36, .112, .098], [-.115, .51, .086, .076]]) m(ball, ROCK, [x, y, 0], [r, r * 1.15, z]);
  m(cone, SAND, [-.030, .645, 0], [.074, .25, .062], [0, 0, -.62]); for (const [x, y, k] of [[-.010, .20, 1], [-.040, .33, 1.05], [-.035, .46, .8]]) m(cone, SAND, [x, y, 0], [.044 * k, .115 * k, .044], [0, 0, -1.45]);
  m(ball, GLOW, [-.040, .28, 0], [.030, .22, .055], [0, 0, .04]); for (const [x, y, k] of [[-.235, .16, 1], [-.262, .32, .9], [-.210, .47, .7]]) m(cone, ROCK2, [x, y, .02], [.050 * k, .12 * k, .050], [.1, 0, 1.25]); // หนามหลังนิ้ว
  // ตาสองก้าน คิ้วขมวด
  for (const q of [-1, 1]) { put(tube, SAND, [q * .095 + .01, .215, .225], [.024, .15, .024], [1.0, 0, q * -.12]); put(ball, '#ffffff', [q * .110 + .01, .255, .300], [.070, .070, .070]); put(ball, DARK, [q * .108 + .01, .290, .345], [.034, .042, .030]); put(ball, '#ffffff', [q * .108 + .025, .306, .368], [.011, .011, .008]); b.add(new T.BoxGeometry(1, 1, 1), DARK, { bone: 15, at: [q * .108 + .01, .322, .318], scale: [.125, .030, .075], rot: [-.5, 0, q * -.38] }); }
  // เกราะไหล่ กับเข็มขัดเปลือก
  put(ball, ROCK, [0, .02, 0], [.165, .120, .160], [0, 0, 0], 3); put(ball, ROCK2, [0, -.045, 0], [.140, .080, .140], [0, 0, 0], 3); put(cone, SAND, [-.10, .10, 0], [.045, .15, .045], [0, 0, .7], 3); put(tube, ROCK, [0, .045, 0], [.222, .060, .186], [0, 0, 0], 0); put(ball, GLOW, [0, .045, .185], [.055, .042, .025], [0, 0, 0], 0);
}
// ก้ามอ้าแค่ไหน (เรเดียน) ตามท่าและ tick   อ้า = กำลังจะมา   งับ = มาแล้ว
const GAPE = { claw_1: t => t < 5 ? .85 : t < 16 ? 0 : .3, claw_3: t => t < 10 ? .95 : t < 22 ? 0 : .3, claw_s: t => t < 18 ? .35 + Math.min(t, 11) * .088 : .05, claw_h: t => t < 25 ? .4 + Math.min(t, 16) * .05 : .10, claw_x: t => t < 4 ? .8 : .04, claw_u: t => t < 28 ? .35 + Math.min(t, 20) * .045 : 0, claw_d: t => t < 10 ? .9 : 0, claw_r: t => t < 17 ? .7 : .1, claw_t: () => .04, claw_v: t => t < 10 ? 1 : .05, claw_j: t => t < 10 ? .9 : 0, claw_g: t => t < 14 ? .75 : .2, claw_k: () => 0, claw_g2: t => t < 10 ? .9 : 0, claw_k2: () => 0 };
const swell = t => t < 8 || t > 54 ? 1 : 1 + .75 * (t < 22 ? (t - 8) / 14 : t < 46 ? 1 : 1 - (t - 46) / 8); // ไพ่ตาย: ก้ามโตขึ้นสองเท่ากว่า
function weapon(a, { T, R, M, g, d, dt }) {
  const F = a.clawF || {}, at = F.st === 'atk', v = a.clawV ||= [new T.Vector3(), new T.Vector3(), new T.Vector3()], q = a.clawQ ||= new T.Matrix4(), [x, z, u] = v, up = Math.abs(d.y);
  // หลังก้ามกับตาหันขึ้นฟ้าตอนยื่นไปข้างหน้า และหันไปข้างหน้าตอนชูหรือตอกลง   บิดเพิ่มอีกหน่อยให้กล้องเห็นปากก้ามอ้า
  z.set(0, 0, 1).transformDirection(R).multiplyScalar(up * up).add(u.set(0, 1 - up * up * .9, 0)); z.addScaledVector(d, -z.dot(d)); if (z.lengthSq() < .001) z.set(1, 0, 0).cross(d); z.normalize(); x.crossVectors(d, z).normalize(); const r = .62 * (1 - up), c = Math.cos(r), s = Math.sin(r); u.copy(x).multiplyScalar(c).addScaledVector(z, s); z.multiplyScalar(c).addScaledVector(x, -s);
  const k = at && F.move === 'claw_u' ? 1.28 * swell(F.t) : 1.28; M[15].makeBasis(u.multiplyScalar(k), x.copy(d).multiplyScalar(k), z.multiplyScalar(k)).setPosition(g);
  const want = at ? GAPE[F.move]?.(F.t) ?? .3 : F.st === 'guard' ? 0 : F.st === 'win' ? .15 + Math.abs(Math.sin(a.time * 9)) * .7 : F.st === 'run' ? .35 + Math.abs(Math.sin(a.time * 12)) * .35 : .22 + Math.max(0, Math.sin(a.time * 2.2)) * .18; a.clawO = (a.clawO ?? .2) + (want - (a.clawO ?? .2)) * Math.min(1, (dt || .016) * (want < a.clawO ? 42 : 16));
  M[16].copy(M[15]).multiply(q.makeTranslation(HINGE[0], HINGE[1], 0)).multiply(q.makeRotationZ(a.clawO - .10));
}
const NO = { toArray() {} };
// หินกับทรายกระเด็นจากพื้นที่แตก
const rubble = (V, x, z, n, sp = 1, up = 1) => { for (let i = 0; i < n * V.fx.q; i++) { const s = rnd(.09, .22); V.fx.add({ k: 'claw_rock', ca: NO, cb: NO, p: new V.T.Vector3(x + rnd(-.2, .2), .08, z + rnd(-.2, .2)), v: new V.T.Vector3(rnd(-2.2, 2.2) * sp, rnd(2.4, 5.6) * up, rnd(-2.2, 2.2) * sp), g: 13, drag: .6, w: s, h: s, w1: s * .8, h1: s * .8, life: rnd(.4, .75) * (V.fx.style ? .7 : 1), rot: rnd(0, 6), dr: rnd(-9, 9), s: rnd(0, 1), z: 5 }); } };
const tag = (V, x, z, t, e) => V.tag({ x, y: 1.4, z }, t, e.id ? 0 : 1), thud = (s, k = 1) => { if (!s.ready()) return; s.land(6 * k); s.noise(420, 140, .22, .3 * k, { q: .8, wet: .2 }); };

export default {
  id: 'claw', colors: [SAND, ROCK, GLOW], dark: '#2a2530', portrait: .45, poses, cel: { main: 'cel_rake', a: '#ff8a3c', b: '#4a3a40', g: '#ffb45e', trail: '#ff8a3c' }, // ลุคใหม่ ดู ../cel.js
 
  particles: { claw_rock: `vec2 q = abs(p); float d = max(q.x * .8 + q.y * .5, q.y * (.85 + s * .3)) - .72; a = sm(d); c = d > -.16 ? vec3(.10, .08, .13) : s < .3 ? vec3(1., .95, .84) : p.y > .1 ? vec3(.42, .38, .47) : vec3(.27, .24, .31); if (s > .85 && d < -.35) c = vec3(1., .65, .36);` },
  reach: 1.1, trail: { width: NEW ? .10 : .2, kind: 1 },
  gear: claw, weapon,
  tick(V, f, a) { a.clawF = { st: f.st, move: f.move, t: f.t }; const n = f.k?.ln; const thin = V.fx.style && V.w.tick % 3; if (n && n.c < n.l && !f.out && !thin) rubble(V, n.tx, n.tz, n.big ? 3 : 1.6, .7); if (n && n.g > 0 && V.w.tick % 3 === 0) { const u = rnd(.1, .9) * n.l; rubble(V, n.x + Math.sin(n.a) * u, n.z + Math.cos(n.a) * u, 1.2, .5, .7); } },
  ev: {
    cut(V, e) { thud(V.snd, 1); V.shake(.25); rubble(V, e.cx, e.cz, e.big ? 16 : 8, 1.1, 1.2); }, laid(V, e) { thud(V.snd, 1.4); V.shake(.2); }, warn(V, e) { if (V.snd.ready()) V.snd.tone(70, 110, .28, .3, { type: 'sawtooth' }); },
    slide(V, e) { thud(V.snd, 2); V.shake(.5); tag(V, e.x, e.z, 'ครืน!', e); }, pin(V, e) { thud(V.snd, 1.2); tag(V, e.cx, e.cz, 'กลับทาง!', e); }, sand(V, e) { tag(V, e.cx + Math.sin(e.dir) * e.l / 2, e.cz + Math.cos(e.dir) * e.l / 2, 'ทรายกลบ!', e); if (V.snd.ready()) V.snd.noise(1800, 500, .3, .3, { q: 1 }); for (let u = 0; u < e.l; u += .7) V.fx.add({ k: 'smoke', p: new V.T.Vector3(e.cx + Math.sin(e.dir) * u, .15, e.cz + Math.cos(e.dir) * u), v: new V.T.Vector3(rnd(-1, 1), rnd(.6, 1.4), rnd(-1, 1)), drag: 1, w: .3, h: .3, w1: .8, h1: .8, life: rnd(.4, .7), s: rnd(0, 1), ca: new V.T.Color(SAND), cb: new V.T.Color('#d9b78c'), z: 3 }); }, pop(V, e) { thud(V.snd, 1.6); V.shake(.4); }, sky(V, e) { tag(V, e.x, e.z, 'หนีบฟ้า!', e); },
  },
  photo: { idle: [2.4, {}, [2, 30]], run: [6, { 0: 'run' }, [18, 26]], guard: [2.4, { 0: 'guard' }, [8]], atk: [1.4, { 0: 'atk', 11: 'atk', 26: 'atk' }, [5, 18, 36, 46]], skill: [3.6, { 0: 'skill' }, [12, 17, 20, 30]], hold: [3.6, { 0: 'skill+hold' }, [12, 20, 26, 34]], shake: [3.2, { 0: 'skill', 50: 'skill' }, [58, 64, 69, 82]], ult: [3.4, { 0: 'ult' }, [10, 24, 31, 44]] },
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
