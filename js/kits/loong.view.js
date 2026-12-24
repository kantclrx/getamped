// ภาพของพู่กันมังกรยังไม่มีตา   ตอนนี้เป็นตัวลองเล่น: เส้นหมึกแบน ตัวในหมึกสามขนาดเป็นเงาแบนวิ่งไปตามเส้น ยังไม่มีงานศิลป์จริง
// อ่านจากรูปก่อนสี: ปลายเส้นมีลูกตาขาวเปล่า = หลับ   ลิ้นประยื่นออกจากปลาย = ทางที่จะกระโจน   ขอบเส้นสีเจ้าของ
import { WHO } from '../crew.js'; import { LEAP, COIL, UNROLL, WET, GROW, LIFE, BALL, segs, long, spot, drawn, DAMP } from './loong.js';
const INKY = '#17131f', CREAM = '#fff4dc', GOLD = '#ffc93c', RED = '#d8412f', WOOD = '#c98f4a', rnd = (a, b) => a + Math.random() * (b - a);
const BODY = [0, 1.25, 2.3, 4.2], WIDE = [0, .55, .85, 1.15]; // ตัวยาว กว้างครึ่งตัว

/* ---------- ท่าทาง ---------- */
const base = { h: [0, .70, 0], hr: [0, .2, 0], c: [.06, .1, 0], n: [0, -.3, 0], R: [-.34, 1.02, .40], L: [.36, 1.02, .20], W: [-.1, -.5, .86], r: [-.24, .09, -.12], l: [.24, .09, .16] }, P = o => ({ ...base, ...o });
const LIFT = P({ h: [0, .76, -.10], hr: [-.06, -.5, 0], c: [-.14, -.4, 0], n: [0, .7, 0], R: [-.52, 1.62, -.14], L: [.40, 1.20, .34], W: [-.2, .9, -.4], r: [-.24, .09, -.22], l: [.22, .09, .30] });
const SWEEP = P({ h: [0, .54, .14], hr: [.12, .6, 0], c: [.34, .5, 0], n: [-.25, -.9, 0], R: [.16, .92, .82], L: [.56, 1.06, -.26], W: [.2, -.72, .66], r: [-.26, .09, -.46], l: [.26, .09, .42], rp: .7 });
const JAB = P({ h: [0, .64, .18], hr: [.08, .5, 0], c: [.14, .5, 0], n: [-.1, -.8, 0], R: [.02, 1.16, .92], L: [.50, 1.0, -.20], W: [.04, .05, 1], r: [-.22, .09, -.42], l: [.22, .09, .42], rp: .6 });
const DRAW = P({ h: [0, .64, -.12], hr: [0, -.7, 0], c: [.04, -.5, 0], n: [0, 1.0, 0], R: [-.62, 1.10, -.22], L: [.24, 1.12, .44], W: [-.7, .2, .5], r: [-.24, .09, -.30], l: [.22, .09, .28] });
const POINT = P({ h: [0, .86, -.06], hr: [-.16, 0, 0], c: [-.26, 0, 0], n: [-.15, 0, 0], R: [-.14, 1.86, .10], L: [.46, 1.30, .22], W: [0, 1, .05], r: [-.18, .09, -.10], l: [.18, .09, .12] });
const DOT = P({ h: [0, .44, .16], hr: [.30, 0, 0], c: [.52, 0, 0], n: [-.45, 0, 0], R: [-.04, .98, .74], L: [.50, 1.16, -.30], W: [0, -.98, .16], r: [-.28, .09, -.44], l: [.28, .09, .36], rp: .8 });
const hitAt = (a, b, c, u = DRAW, v = JAB) => [[a, u, 'out'], [b, v, 'in'], [c, { ...v }, 'io']];
const poses = {
  rest: base, guard: P({ h: [0, .58, -.06], c: [.18, 0, 0], R: [-.24, 1.16, .50], L: [.30, 1.0, .46], W: [.86, .42, .12], r: [-.30, .09, -.2], l: [.28, .09, .24] }),
  adjust(o, f, t, time) { if (f.st === 'win') { o[12] += Math.sin(t * .16) * .3; o[13] = 1.4 + Math.cos(t * .16) * .2; } if (f.st === 'atk' && f.move === 'loong_r' && t > 12) { o[1] -= .12; o[12] += Math.sin(time * 9) * .1; } },
  kneel: { loong_j: DOT, loong_v: DOT }, side: { loong_r: 'F' },
  moves: {
    loong_1: hitAt(5, 7, 18), loong_2: hitAt(6, 9, 20, SWEEP, P({ ...JAB, hr: [.05, -.6, 0], c: [.1, -.5, 0], n: [0, .9, 0], R: [-.66, 1.24, .60], W: [-.8, .1, .6] })), loong_3: hitAt(9, 13, 28, LIFT, SWEEP), loong_d: hitAt(8, 11, 30, DRAW, SWEEP), loong_g2: hitAt(8, 11, 24, LIFT, SWEEP), loong_k2: hitAt(11, 15, 30, DRAW, LIFT),
    loong_s: [[9, LIFT, 'out'], [13, SWEEP, 'in'], [20, SWEEP, 'out']], loong_e: [[4, LIFT, 'out'], [10, POINT, 'out'], [14, DOT, 'in'], [26, DOT, 'out']], loong_n: [[8, LIFT, 'out'], [14, SWEEP, 'io'], [22, LIFT, 'io'], [30, base, 'io']],
    loong_r: [[8, DRAW, 'out'], [13, SWEEP, 'in'], [70, SWEEP, 'out']], loong_j: [[9, POINT, 'out'], [13, DOT, 'in'], [60, DOT, 'out']], loong_v: [[8, DRAW, 'out'], [13, SWEEP, 'io'], [17, DOT, 'in'], [70, DOT, 'out']],
    loong_g: [[4, P({ R: [-.02, 1.20, .56], W: [.7, .7, .1] }), 'out'], [16, P({ R: [-.02, 1.20, .54], W: [.7, .7, .1] }), 'out']], loong_k: [[4, P({ h: [0, .5, 0], R: [-.1, .86, .50], W: [.95, 0, .3] }), 'out'], [18, P({ h: [0, .5, 0], R: [-.3, .86, .30], W: [.95, 0, .3] }), 'io']],
    loong_u: [[8, DRAW, 'out'], [20, POINT, 'io'], [26, { ...POINT, h: [0, .92, -.1] }, 'io'], [30, DOT, 'in'], [50, DOT, 'out']],
  },
};
/* ---------- พู่กัน: ด้ามไม้ยาว ปลายหมึกอ้วน   แกน y = ทางปลาย ---------- */
function gear(b, { ball, cone, tube }) {
  const put = (g, c, at, scale, rot = [0, 0, 0], bone = 15) => b.add(g, c, { bone, at, scale, rot });
  put(tube, WOOD, [0, -.02, 0], [.046, 1.15, .046]); put(ball, RED, [0, -.62, 0], [.07, .07, .07]); put(cone, RED, [0, -.76, 0], [.05, .26, .05], [Math.PI, 0, 0]); put(tube, GOLD, [0, .56, 0], [.085, .12, .085]); put(ball, CREAM, [0, .70, 0], [.125, .15, .125]); put(ball, INKY, [0, .86, 0], [.13, .18, .13]); put(cone, INKY, [0, 1.06, 0], [.105, .30, .105]);
  put(tube, INKY, [.20, .02, .02], [.09, .20, .09], [0, 0, 0], 0); put(tube, GOLD, [.20, .135, .02], [.06, .05, .06], [0, 0, 0], 0); // ขวดหมึกข้างเอว
}
function weapon(a, { T, R, M, g, d }) { const v = a.brush ||= [new T.Vector3(), new T.Vector3(), new T.Vector3()], [x, z, y] = v; y.copy(d).multiplyScalar(1.12); z.set(0, 0, 1).transformDirection(R); z.addScaledVector(d, -z.dot(d)); if (z.lengthSq() < .001) z.set(1, 0, 0).cross(d); z.normalize(); x.crossVectors(d, z).normalize(); M[15].makeBasis(x.multiplyScalar(1.12), y, z.multiplyScalar(1.12)).setPosition(g); }

/* ---------- เศษหมึก กับเสียง ---------- */
const NO = { toArray() {} }, splat = (V, x, z, n, sp = 1, y = .15) => { for (let i = 0; i < n * V.fx.q; i++) { const s = rnd(.10, .24); V.fx.add({ k: 'loong_ink', ca: NO, cb: NO, p: new V.T.Vector3(x + rnd(-.15, .15), y, z + rnd(-.15, .15)), v: new V.T.Vector3(rnd(-3, 3) * sp, rnd(2, 5) * Math.min(1.2, sp), rnd(-3, 3) * sp), g: 14, drag: .8, w: s, h: s, w1: s * .5, h1: s * .5, life: rnd(.3, .55), s: rnd(0, 1), z: 5 }); } };
const tag = (V, x, z, t, e, y = 1.3) => V.tag({ x, y, z }, t, e.to === undefined ? (e.id ? 0 : 1) : e.to);
const ROAR = [0, s => { s.tone(190, 520, .16, .34, { type: 'sawtooth' }); s.tone(520, 150, .34, .30, { at: .14, type: 'sawtooth', wet: .3 }); }, s => { s.tone(95, 210, .16, .5, { type: 'sawtooth' }); s.tone(210, 60, .5, .5, { at: .14, type: 'sawtooth', wet: .4 }); s.noise(300, 900, .4, .3, { at: .1, wet: .3 }); }, s => { s.tone(52, 130, .24, .8, { type: 'sawtooth' }); s.tone(130, 38, .9, .8, { at: .2, type: 'sawtooth', wet: .6 }); s.noise(200, 1400, .8, .5, { at: .12, wet: .5, a: .1 }); }];
const snd = (V, f) => { if (V.snd.ready()) f(V.snd); }, wet = s => { s.noise(900, 300, .12, .5, { q: 1.4 }); s.tone(260, 90, .12, .4, { type: 'triangle' }); };
const YELL = ['', 'โฮกกก! (จิ้งจก)', 'โฮกกก!!', 'โฮกกกกกก!!!'];

/* ---------- เงาในหมึก: s = ห่างแกนกลาง  v = ห่างจากปลายปาก (เมตร) ---------- */
const SHAPE = `
  float seg(vec2 p, vec2 a, vec2 b, float r) { vec2 q = p - a, d = b - a; return length(q - d * clamp(dot(q, d) / dot(d, d), 0., 1.)) - r; }
  float legs(vec2 p, float v, float l, float r, float w) { float k = sin(uB.x * w + v * 5.) * .10 * l; vec2 q = vec2(abs(p.x), p.y - v); float s = sign(p.x) * k; return min(seg(q, vec2(0.), vec2(l * .62, -.10 * l + s), r), seg(q, vec2(l * .62, -.10 * l + s), vec2(l * .80, -.42 * l + s), r * .9)); }
  float gecko(vec2 p) { p.x += sin(p.y * 7. - uB.x * 16.) * .05 * smoothstep(.2, 1.1, p.y); float d = length((p - vec2(0., .17)) * vec2(1., .82)) - .155; d = min(d, length((p - vec2(0., .50)) * vec2(1., .55)) - .135); d = min(d, max(abs(p.x) - .085 * (1. - smoothstep(.55, 1.22, p.y)) - .012, abs(p.y - .88) - .36)); d = min(d, legs(p, .40, .42, .034, 26.)); return min(d, legs(p, .66, .42, .034, 26.)); }
  float croc(vec2 p) { p.x += sin(p.y * 3.4 - uB.x * 12.) * .09 * smoothstep(.6, 2.2, p.y); float y = p.y, w = y < .62 ? .06 + .08 * smoothstep(0., .12, y) + .10 * smoothstep(.42, .62, y) : y < 1.35 ? .30 - .03 * abs(y - 1.) : .28 * (1. - smoothstep(1.3, 2.25, y)) + .02; w += y > .7 ? .035 * abs(fract(y * 5.) - .5) * 2. : 0.; float d = max(abs(p.x) - w, max(.03 - y, y - 2.24)); d = min(d, legs(p, .86, .60, .065, 20.)); return min(d, legs(p, 1.34, .56, .06, 20.)); }
  float loong(vec2 p) { float y = p.y; p.x += sin(y * 2.6 - uB.x * 11.) * .26 * smoothstep(.5, 1.8, y); float w = y < .34 ? .10 + .09 * smoothstep(0., .14, y) : y < .80 ? .27 - .12 * smoothstep(.6, .8, y) : .235 * (1. - smoothstep(2., 4.1, y)) + .02; w += y > .8 ? .13 * (1. - fract(y * 2.6)) * (1. - smoothstep(3., 4.1, y)) : 0.; float d = max(abs(p.x) - w, max(.03 - y, y - 4.12)); vec2 q = vec2(abs(p.x), y); d = min(d, seg(q, vec2(.15, .52), vec2(.48, 1.16), .058)); d = min(d, seg(q, vec2(.40, .98), vec2(.62, .98), .04)); d = min(d, seg(q, vec2(.13, .12), vec2(.50, .02 + sin(uB.x * 14.) * .08), .024)); d = min(d, legs(p, 1.45, .66, .06, 18.)); return min(d, legs(p, 2.75, .60, .055, 18.)); }`;

export default {
  id: 'loong', colors: [INKY, CREAM, GOLD], dark: '#241d2e', portrait: .5, poses, gear, weapon, reach: 1.2, trail: { width: .2, kind: 1 },
  cel: { main: 'loong_dash', a: CREAM, b: INKY, g: GOLD, trail: '#5a4a72', wide: .5 }, // ลุคใหม่ ดู ../cel.js
  // จังหวะโดนในลุคเดิม: ปาดหมึกหนึ่งทีผ่านตัว กับหยดหมึกไม่กี่หยด แทนดาวกระแทก
  hitFx(fx, e, { p, d, S, lv, q }) {
    fx.add({ k: 'loong_dash', ca: NO, cb: NO, p: p.clone().addScaledVector(d, S * .35), dir: d.clone(), mode: 'cone', w: S * 1.25, h: S * 1.0, life: [0, .18, .27, .36, .50][lv], s: rnd(0, 1), z: 7, fps: 24 });
    for (let i = 0; i < Math.round([0, 2, 4, 7, 11][lv] * q); i++) { const s = rnd(.09, .17) * (1 + lv * .1), v = d.clone().multiplyScalar(rnd(2.5, 6)); v.x += rnd(-2, 2); v.y += rnd(1, 4); v.z += rnd(-2, 2); fx.add({ k: 'loong_ink', ca: NO, cb: NO, p: p.clone(), v, g: 14, drag: .8, w: s, h: s, w1: s * .5, h1: s * .5, life: rnd(.28, .5), s: rnd(0, 1), z: 5 }); }
    if (lv > 2) fx.dust(e.x + e.dx * .5, e.z + e.dz * .5, 5, 4.5, .28); return true;
  },
  particles: {
    // รอยปาดพู่กัน: หัวอ้วนเปียกพุ่งไปทางที่ตี หางแห้งแตกเป็นเส้นขน   หลังค้างแล้วหายจากหางไปหัว
    loong_dash: `float k2 = max(0., (t - .36) / .64), u = (p.x + 1.) * .5, y = p.y - .16 * sin(u * 3.6 - .5) + .06, w = mix(.13, .44, smoothstep(0., .62, u)) * sqrt(max(0., 1. - pow(max(0., (u - .66) / .32), 2.))) + .015 * sin(u * 31. + s * 9.); float hair = abs(fract(y * 6.5 + s) - .5) * .30, dry = hair - (.60 - u) * (u < .60 ? .21 : .7); float e = max(abs(y) - w, u - .98); e = max(e, -dry); e = max(e, k2 * 1.35 - u - hair * 1.6); float dr = min(min(length(p - vec2(.86, .44)) - .085, length(p - vec2(.70, -.56)) - .065), length(p - vec2(.36, .66)) - .05) + k2 * .12; e = min(e, dr); a = sm(e); c = mix(vec3(1., .955, .86), vec3(.09, .075, .12), sm(e + .05)); c = mix(c, vec3(.44, .40, .56), sm(max(abs(y - w * .45) - .028, max(.42 - u, u - .84))));`,
    loong_ink: `float d = length(p * vec2(1., .8 + s * .3)) - .62; a = sm(d); c = d > -.20 ? vec3(1., .95, .84) : vec3(.10, .08, .13);`, loong_blot: `float n = 11., u = (an / 6.28318 + .5) * n, i = floor(u), f = abs(fract(u) - .5) * 2., d = r - mix(.50, .66 + .30 * hash(i + s), pow(1. - f, 1.6)); d = max(d, (t * 1.5 - .7) - r); a = sm(d); c = d > -.07 ? vec3(1., .95, .84) : vec3(.10, .08, .13);` },
  slam(V, e) { snd(V, wet); V.snd.land(7); splat(V, e.x, e.z, 8, 1); if (e.move === 'loong_j') V.fx.add({ k: 'loong_blot', ca: NO, cb: NO, p: new V.T.Vector3(e.x, .05, e.z), mode: 'ground', w: 1.1, h: 1.1, w1: 1.9, h1: 1.9, life: .34, s: rnd(0, 1), z: 1.4 }); },
  pips: f => f.k?.n ?? 0,
  move(V, f, m, t) { if (f.move === 'loong_s' && t === 1) V.snd.swing(1); if (f.move === 'loong_e' && t === 4) snd(V, s => s.tone(660, 1320, .16, .14, { type: 'triangle', dirty: false, wet: .4 })); if (f.move === 'loong_u' && t === 6) snd(V, s => s.tone(110, 440, .4, .2, { type: 'triangle', dirty: false, wet: .6, a: .2 })); },
  ev: {
    draw(V, e) { snd(V, s => { s.noise(500, 1900 + e.n * 500, .16, .4, { q: 1.2, a: .02 }); s.tone([0, 392, 494, 587][e.n] || 392, 380 + e.n * 90, .14, .18, { type: 'triangle', dirty: false, wet: .3 }); }); splat(V, e.cx, e.cz, 3, .5); },
    dry(V, e) { snd(V, s => s.noise(2400, 1600, .10, .2)); tag(V, e.x, e.z, 'หมึกแห้ง', { id: e.id }, 2); }, shake(V, e) { snd(V, wet); splat(V, e.x, e.z, 6, .8, 1); },
    wake(V, e) { snd(V, ROAR[e.n]); V.shake([0, .10, .22, .4][e.n]); tag(V, e.cx, e.cz, YELL[e.n], { id: e.id }); splat(V, e.cx, e.cz, 3 + e.n * 3, .5 + e.n * .25); },
    leap(V, e) { snd(V, s => s.noise(300, 1500, .16, .3 + e.n * .12, { q: .9, a: .03 })); splat(V, e.cx, e.cz, 2 + e.n * 2, .7); },
    home(V, e) { splat(V, e.cx, e.cz, 4 + e.n * 5, 1 + e.n * .25, .6); V.shake([0, .15, .35, .7][e.n]); snd(V, wet); }, sleep(V, e) { splat(V, e.cx, e.cz, 3, .6); },
    pearl(V, e) { snd(V, s => s.tone(700, 350, .14, .22, { type: 'triangle', dirty: false })); splat(V, e.cx, e.cz, 3, .5); }, lost(V, e) { snd(V, s => s.tone(500, 120, .3, .15, { type: 'triangle', dirty: false })); },
    take(V, e) { const own = e.to === e.id; snd(V, s => { s.tone(620, 1240, .12, .24, { type: 'triangle', dirty: false }); if (!own) s.tone(930, 1860, .14, .22, { at: .08, type: 'triangle', dirty: false }); }); tag(V, e.cx, e.cz, own ? 'ได้หมึกคืน' : 'ฉกหมึก!', own ? { id: e.id } : e); },
    cut(V, e) { snd(V, s => { s.noise(5200, 700, .16, .8, { q: .5 }); s.tone(880, 1320, .16, .3, { at: .05, type: 'square', dirty: false }); }); V.shake(.3); tag(V, e.cx, e.cz, e.how ? 'ตัดเส้น!' : 'เส้นขาด!', e, 1.5); const n = 6; for (let i = 0; i <= n; i++) splat(V, e.cx + (e.x2 - e.cx) * i / n, e.cz + (e.z2 - e.cz) * i / n, 2.4, .8); },
    slip(V, e) { snd(V, s => { s.tone(900, 260, .26, .28, { type: 'sine', dirty: false }); }); splat(V, e.cx, e.cz, 5, 1); }, nip(V, e) { snd(V, s => { s.tone(420, 120, .07, .5, { type: 'square' }); s.noise(2600, 900, .05, .5); }); tag(V, e.cx, e.cz, 'งั่บ!', { id: e.id }, .9); },
    self(V, e) { snd(V, s => { s.noise(2600, 500, .10, .9, { q: .6 }); s.tone(300, 90, .14, .6); }); tag(V, e.cx, e.cz, 'ขวางทาง!', { to: 1 - (e.to ? 1 : 0) }, 1.7); splat(V, e.cx, e.cz, 6, 1, .8); },
    gulp(V, e) { snd(V, s => { s.tone(300, 80, .16, .5, { type: 'triangle' }); s.tone(120, 200, .12, .4, { at: .14 }); }); tag(V, e.cx, e.cz, 'งั่ม!', { id: e.id }, 1.1); },
    turn(V, e) { snd(V, ROAR[1]); tag(V, e.x, e.z, 'กลับหลังหัน!', e, 1.8); }, surf(V) { snd(V, s => s.noise(400, 1800, .4, .4, { q: 1, a: .05 })); }, roll(V, e) { snd(V, s => s.tone(420, 840, .16, .2, { type: 'triangle', dirty: false })); tag(V, e.x, e.z, `เก็บหมึก +${e.n}`, { id: e.id }, 2); },
    coil(V) { snd(V, s => s.noise(700, 1800, .18, .3, { q: 1.3, a: .04 })); }, unroll(V, e) { snd(V, ROAR[1]); V.shake(.25); splat(V, e.x, e.z, 8, 1.1); }, dried(V, e) { snd(V, s => s.noise(1500, 500, .2, .12)); },
    ring(V, e) { snd(V, s => { s.noise(300, 2600, .5, .5, { q: 1, a: .2 }); s.tone(196, 392, .5, .3, { type: 'triangle', dirty: false, wet: .6 }); }); V.shake(.3); tag(V, e.x, e.z, 'มังกรมีตาแล้ว', { id: e.id }, 2.4); }, open(V) { snd(V, ROAR[3]); V.shake(.6); }, cross(V) { snd(V, ROAR[3]); V.shake(.6); },
  },
  photo: { idle: [2.4, {}, [2, 30]], run: [6, { 0: 'run' }, [18, 26]], guard: [2.4, { 0: 'guard' }, [8]], atk: [1.4, { 0: 'atk', 11: 'atk', 26: 'atk' }, [6, 18, 36, 46]], skill: [4, { 0: 'skill', 32: 'skill' }, [12, 17, 30, 60]], hold: [5, { 0: 'skill', 32: 'skill', 64: 'skill+hold' }, [70, 78, 86, 96]], big: [7, { 0: 'skill', 32: 'skill', 64: 'skill', 96: 'skill+hold' }, [90, 112, 120, 128]], jatk: [1.6, { 0: 'jump', 10: 'atk' }, [18, 24, 30]], jskill: [1.6, { 0: 'jump', 10: 'skill' }, [22, 30, 40, 50]], ult: [5, { 0: 'ult' }, [24, 50, 90, 150]] },
  field({ T, add, PLAIN, cam, i }) {
    const own = new T.Color(WHO[i % WHO.length].color), H = 'varying vec2 vU; uniform vec3 uA, uB; ';
    // ริบบิ้นทอดไปตามเส้น   vU = (ห่างแกนกลางกี่เมตร, ไกลจากต้นเส้นกี่เมตร)
    const ribbon = n => { const g = new T.BufferGeometry(), at = new Float32Array(n * 6), uv = new Float32Array(n * 4), ix = []; for (let j = 0; j < n - 1; j++) ix.push(j * 2, j * 2 + 1, j * 2 + 2, j * 2 + 1, j * 2 + 3, j * 2 + 2); g.setAttribute('position', new T.BufferAttribute(at, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(ix); return { g, n, at, uv }; };
    const lay = (r, p, a, b, w, y, soft) => { const n = r.n; for (let j = 0; j < n; j++) { const u = a + (b - a) * j / (n - 1), A = at(p, u - soft), B = at(p, u + soft), q = at(p, u), dx = B[0] - A[0], dz = B[1] - A[1], l = Math.hypot(dx, dz) || 1, X = -dz / l * w, Z = dx / l * w; r.at.set([q[0] - X, y, q[1] - Z, q[0] + X, y, q[1] + Z], j * 6); r.uv.set([-w, u, w, u], j * 4); } r.g.attributes.position.needsUpdate = r.g.attributes.uv.needsUpdate = true; };
    // ตัวในหมึกยืนขึ้นจากพื้น หันแบนให้กล้องเสมอ วิ่งไปทางไหนก็เห็นเป็นตัวเต็มๆ
    const eyeV = new T.Vector3(), dir = new T.Vector3(), up = new T.Vector3(), rise = (r, p, a, b, w) => { const n = r.n; for (let j = 0; j < n; j++) { const u = a + (b - a) * j / (n - 1), A = at(p, u - .3), B = at(p, u + .3), q = at(p, u); dir.set(B[0] - A[0], 0, B[1] - A[1]).normalize(); eyeV.set(cam.position.x - q[0], cam.position.y, cam.position.z - q[1]).normalize(); up.crossVectors(eyeV, dir).normalize(); if (up.y < 0) up.negate(); const y = .06 + w * .82 * up.y; r.at.set([q[0] - up.x * w, y - up.y * w, q[1] - up.z * w, q[0] + up.x * w, y + up.y * w, q[1] + up.z * w], j * 6); r.uv.set([-w, u, w, u], j * 4); } r.g.attributes.position.needsUpdate = r.g.attributes.uv.needsUpdate = true; };
    const at = (p, u) => { const L = long(Math, p); if (u < 0 || u > L) { const e = spot(Math, p, u < 0 ? 0 : L), k = u < 0 ? u : u - L; return [e.x + e.dx * k, e.z + e.dz * k]; } const e = spot(Math, p, u); return [e.x, e.z]; };
    const RL = ribbon(64), RB = ribbon(40), flat = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    // เส้น   uK = หมึกยังเปียก (ตัดไม่ขาด): มีเงาวาวทอดยาวนิ่งๆ แห้งแล้วเงาหด เหลือรอยประจางๆ   uA: x ต้นทางที่เหลือ y ปลาย z ลิ้นยาวเท่าไร   uB: x เวลา y ใกล้แห้ง z 1 = ตื่นแล้ว
    const line = add(RL.g, PLAIN, `${H}void main(){ if (abs(uInk) > .5) discard; float s = abs(vU.x), u = vU.y, w = ${WET.toFixed(2)} * (.80 + .12 * sin(u * 5.3) + .08 * sin(u * 13.)), e = fwidth(s) * 1.2; float cap = u < uA.x + w ? length(vec2(s, uA.x + w - u)) : u > uA.y - w ? length(vec2(s, u - uA.y + w)) : s, d = cap - w; if (u < uA.x || u > uA.y) d = 9.; vec3 c = d < -.05 ? vec3(.09, .075, .12) : vec3(1., .955, .86); if (uB.z > .5) c = d < -.10 ? vec3(1., .955, .86) : vec3(.36, .30, .38); if (d > .02) c = uC; float k = smoothstep(.09 + e, .09, d);
      if (uB.z < .5 && d < -.08 && uB.y > .0 && fract(u * 3. + vU.x * 4.) < uB.y) c = vec3(.45, .42, .46); if (d < -.05 && uB.z < .5) { if (uK > 0.) { if (abs(vU.x + .10) < .062 * uK) c = vec3(.80, .90, 1.); if (abs(vU.x - .10) < .022 * uK) c = vec3(.55, .62, .80); } else if (s < .035 && fract(u * 1.25) < .55) c = vec3(.36, .32, .42); }
      if (u > uA.y && uA.z > 0.) { float v = (u - uA.y) / uA.z, t = max(s - .20 * (1. - v * .5), 0.); float g = step(fract((u - uA.y) * 1.9), .52), tip = v > .82 ? s - (1. - v) * 1.3 : s - .10; k = smoothstep(.055 + e, .055, tip) * max(g, step(.82, v)) * step(v, 1.); c = tip < .0 ? vec3(1., .955, .86) : vec3(.09, .075, .12); }
      if (k < .02) discard; gl_FragColor = vec4(c, k); }`); line.renderOrder = 2;
    // ลูกตาที่ปลายเส้น: ขาวเปล่า = ยังหลับ   uA.x = มีตาดำแล้วกี่ส่วน
    const eye = add(flat, PLAIN, `${H}void main(){ if (abs(uInk) > .5) discard; vec2 p = vU * 2. - 1.; float r = length(p), e = fwidth(r) * 1.2; if (r > .98) discard; vec3 c = r > .80 ? uC : r > .66 ? vec3(.09, .075, .12) : vec3(1., .98, .93); if (r < .66 && uA.x < .5 && abs(p.y + p.x * p.x * .5 - .10) < .10) c = vec3(.09, .075, .12); if (uA.x > .5) { if (r < .66) c = vec3(1., .79, .24); if (length(p * vec2(2.4, 1.)) < .56) c = vec3(.09, .075, .12); } gl_FragColor = vec4(c, smoothstep(.98, .98 - e, r)); }`); eye.renderOrder = 5;
    // ตัวที่ตื่น   uA: x หัวอยู่ที่ไหน y ขนาด 1-3 z ย่อขยาย   uB: x เวลา
    const beast = add(RB.g, PLAIN, `${H}${SHAPE}void main(){ if (abs(uInk) > .5) discard; vec2 p = vec2(vU.x, uA.x - vU.y) / uA.z; float d = uA.y < 1.5 ? gecko(p) : uA.y < 2.5 ? croc(p) : loong(p), e = fwidth(d) * 1.2, b = .055 + .012 * uA.y; float k = smoothstep(b + .035 + e, b + .035, d); if (k < .02) discard; vec3 c = d > b ? uC : d > 0. ? vec3(1., .955, .86) : vec3(.09, .075, .12); vec2 q = vec2(abs(p.x), p.y); float ey = uA.y < 1.5 ? length(q - vec2(.075, .13)) - .045 : uA.y < 2.5 ? length(q - vec2(.10, .56)) - .06 : length(q - vec2(.105, .40)) - .07; if (ey < 0.) c = vec3(1., .79, .24); if (uA.y > 1.5 && d < 0. && p.y > .75 && abs(p.x) < .035 && fract(p.y * 2.6) < .5) c = vec3(.42, .37, .48); gl_FragColor = vec4(c, k); }`, { depthTest: true }); beast.renderOrder = 4;
    // ลูกหมึก   uA.x = มีกี่หยด
    const ball = [0, 1].map(() => { const m = add(flat, PLAIN, `${H}void main(){ if (abs(uInk) > .5) discard; vec2 p = vU * 2. - 1.; float r = length(p), e = fwidth(r) * 1.2; if (r > .98) discard; vec3 c = r > .86 ? uC : r > .72 ? vec3(1., .955, .86) : vec3(.09, .075, .12); float a = 6.28318 / uA.x, g = atan(p.x, -p.y) + uB.x, h = abs(mod(g, a) - a * .5) * r; if (uA.x < 1.5) h = length(p); else h = length(vec2(h, r - .36)); if (h < .19) c = vec3(1., .79, .24); gl_FragColor = vec4(c, smoothstep(.98, .98 - e, r)); }`); m.renderOrder = 3; return m; });
    // ขดใต้ตัว
    const coil = add(flat, PLAIN, `${H}void main(){ if (abs(uInk) > .5) discard; vec2 p = (vU * 2. - 1.) * uA.x; float r = length(p), g = atan(p.y, p.x) / 6.28318, q = abs(fract(r / .62 - g - uB.x) - .5) * .62, w = .15, d = max(q - w, r - uA.y), e = fwidth(r) * 1.4; float k = smoothstep(.07 + e, .07, d); if (k < .02) discard; gl_FragColor = vec4(d > .0 ? vec3(1., .955, .86) : vec3(.09, .075, .12), k); }`); coil.renderOrder = 2;
    const all = [line, eye, beast, coil, ...ball], hide = () => { for (const m of all) m.visible = false; }, put = (m, x, z, s, y) => { m.visible = true; m.position.set(x, y, z); m.scale.set(s, 1, s); m.u.uC.value.copy(own); };
    return { hide, update(f, seen, { time, w }) {
      hide(); const k = f.k; if (f.out || !k) return; const cry = w.f.length > 2 ? .85 : 1;
      const sf = k.sf, n = k.ln, W = k.w;
      if (n) { const L = drawn(Math, n), done = n.g >= GROW, z = done ? LEAP[Math.min(3, segs(n))] * cry : 0; lay(RL, n, 0, L + z + .1, WET + .14, .034, .12); line.visible = true; line.u.uC.value.copy(own); line.u.uA.value.set(0, L, z); line.u.uB.value.set(time, Math.max(0, (n.t - LIFE + 150) / 200), 0); line.u.uK.value = Math.min(1, Math.max(0, (DAMP - n.t) / 14)); const e = spot(Math, n, L); put(eye, e.x, e.z, .52 + segs(n) * .12, .05); eye.u.uA.value.set(0, 0, 0); eye.rotation.y = Math.atan2(e.dx, e.dz) + Math.PI; }
      else if (sf) { const L = long(Math, sf); lay(RL, sf, sf.u, L, WET + .14, .034, .12); line.visible = true; line.u.uC.value.copy(own); line.u.uA.value.set(sf.u, L, 0); line.u.uB.value.set(time, 0, 1); }
      if (W) {
        const L = long(Math, W), b = W.b, S = W.big ? 1.5 : 1, up = W.t <= 0 ? 0 : 1, len = BODY[b] * S, head = W.u + .35; if (L - W.u > .3) { const a = W.big && W.t < 0 ? 0 : W.u; lay(RL, W, a, W.big && W.t < 0 ? L * Math.min(1, (W.t + 34) / 26) : L, WET + .14, .034, .12); line.visible = true; line.u.uC.value.copy(own); line.u.uA.value.set(a, W.big && W.t < 0 ? L * Math.min(1, (W.t + 34) / 26) : L, 0); line.u.uB.value.set(time, 0, 1); }
        if (up) { rise(RB, W, Math.max(W.big ? -99 : -.35, head - len - .1), head + .30, WIDE[b] * S); beast.visible = true; beast.u.uC.value.copy(own); beast.u.uA.value.set(head, b, S); beast.u.uB.value.set(time, 0, 0); }
      }
      k.pr.forEach((p, j) => { const m = ball[j]; if (!m) return; put(m, p.x, p.z, (.56 + p.n * .16 + Math.sin(time * 5) * .04) * Math.min(1, .35 + (BALL - p.t) / 90), .06); m.u.uA.value.set(p.n, 0, 0); m.u.uB.value.set(time, 0, 0); });
      const c = k.co; if (c || k.cv) { const r = c ? .4 + (COIL - .4) * Math.min(1, Math.max(0, c.t - 5) / UNROLL) : .7, q = c || f, R = r + .15; put(coil, q.x, q.z, R * 2, .036); coil.u.uA.value.set(R, r, 0); coil.u.uB.value.set(c ? c.t * .05 : 0, 0, 0); }
    } };
  },
};
