// ภาพของผ้าคลุมขนจันทร์   ร่างสัตว์สองตัวกับก้อนขนตอนลุ้นอยู่ใน fur.beast.js   จันทร์ที่ไหล่กับขีดในปากพุดเดิ้ลวาดใน field
import { WHO } from '../crew.js'; import { beastOf, calm } from './fur.beast.js'; import { WOLF, POODLE, STAY, LEAP, RISE, SHOW, HANG } from './fur.js';
const NO = { toArray() {} }, NIGHT = '#35459c', DEEP = '#1f2860', MOON = '#ffe7a6', rnd = (a, b) => a + Math.random() * (b - a);
const base = { h: [0, .70, 0], hr: [0, .15, 0], c: [.12, .05, 0], n: [.0, -.2, 0], R: [-.36, .96, .26], L: [.16, 1.06, .24], W: [0, -1, .1], r: [-.22, .09, -.12], l: [.22, .09, .14] }, P = o => ({ ...base, ...o }), TAU = Math.PI * 2, lerp = (a, b, u) => a + (b - a) * u, sat = v => Math.max(0, Math.min(1, v)), io = u => u * u * (3 - 2 * u);
// ท่าทางเก็บเป็นชื่อ แล้วเรียงตามจังหวะ
const A = P({ h: [0, .66, -.04], hr: [0, -.9, 0], c: [.1, -.5, 0], n: [0, 1.2, 0], R: [-.60, 1.20, -.24], L: [.30, 1.14, .30] }), B = P({ h: [0, .64, .16], hr: [.08, .7, 0], c: [.2, .7, 0], n: [-.1, -1.2, 0], R: [.24, 1.16, .92], L: [.46, 1.0, -.30], r: [-.2, .09, -.36], l: [.2, .09, .36] });
const B2 = P({ h: [0, .64, .16], hr: [.08, -.7, 0], c: [.2, -.7, 0], n: [-.1, 1.2, 0], L: [-.24, 1.16, .92], R: [-.46, 1.0, -.30], r: [-.2, .09, .36], l: [.2, .09, -.36] }), HIGH = P({ h: [0, .82, 0], c: [-.2, 0, 0], n: [-.3, 0, 0], R: [-.40, 1.80, .10], L: [.40, 1.80, .10] }), CURL = P({ h: [0, .44, 0], hr: [.3, 0, 0], c: [.8, 0, 0], n: [.6, 0, 0], R: [.10, .80, .40], L: [-.10, .80, .40], r: [-.16, .09, -.08], l: [.16, .09, .12] });
const REAR = P({ h: [0, .72, -.10], hr: [-.1, 0, 0], c: [-.35, 0, 0], n: [-.50, 0, 0], R: [-.52, 1.10, -.30], L: [.52, 1.10, -.30], r: [-.2, .09, .10], l: [.2, .09, -.20] }), BUTT = P({ h: [0, .60, .30], hr: [.2, 0, 0], c: [.70, 0, 0], n: [.10, 0, 0], R: [-.52, .96, -.34], L: [.52, .96, -.34], r: [-.2, .09, -.40], l: [.2, .09, .40] });
const DRAW = P({ h: [0, .58, -.20], hr: [.05, -.9, 0], c: [.15, -.5, 0], n: [0, 1.3, 0], R: [-.40, 1.06, -.48], L: [.02, 1.20, .52], r: [-.24, .09, -.36], l: [.18, .09, .24] }), LANCE = P({ h: [0, .50, .30], hr: [.1, .6, 0], c: [.40, .4, 0], n: [-.35, -.9, 0], R: [.04, 1.14, 1.06], L: [.44, 1.05, -.46], r: [-.2, .09, -.62], l: [.2, .09, .54] });
const SCOOP = P({ h: [0, .50, -.10], hr: [.1, -1.2, 0], c: [.35, -.6, .1], n: [-.1, 1.6, 0], R: [-.66, .50, -.26], L: [-.02, 1.02, .44], r: [-.34, .09, -.18], l: [.26, .09, .22] }), FLING = P({ h: [0, .74, .12], hr: [0, .9, 0], c: [-.12, .8, 0], n: [0, -1.5, 0], R: [.52, 1.62, .48], L: [.40, .92, -.40], r: [-.22, .09, -.34], l: [.22, .09, .30] });
const HEAVE = P({ h: [0, .80, -.04], hr: [-.1, 0, 0], c: [-.30, 0, 0], n: [-.25, 0, 0], R: [-.22, 1.94, -.02], L: [.22, 1.94, -.02], r: [-.26, .09, -.10], l: [.26, .09, .06] }), SLAM = P({ h: [0, .42, .04], hr: [.2, 0, 0], c: [.90, 0, 0], n: [-.55, 0, 0], R: [-.18, .26, .60], L: [.18, .26, .60], r: [-.34, .09, -.14], l: [.34, .09, .10] });
const GULP = P({ h: [0, .58, -.06], c: [.45, 0, 0], n: [.35, 0, 0], R: [-.24, 1.00, .30], L: [.24, 1.00, .30] }), HOWL = P({ h: [0, .80, .02], hr: [-.1, 0, 0], c: [-.40, 0, 0], n: [-.80, 0, 0], R: [-.17, 1.62, .30], L: [.17, 1.62, .30], r: [-.24, .09, -.10], l: [.24, .09, .10] });
const LOW = P({ h: [0, .38, 0], hr: [.1, 0, 0], c: [.45, 0, 0], n: [-.4, 0, 0], R: [-.72, .62, .10], L: [.72, .62, -.10], r: [-.44, .09, .20], l: [.30, .09, -.14] }), FOUR = (u, o) => P({ h: [0, .50 + u * .05, -.34], hr: [1.0, 0, 0], c: [.42 - u * .12, 0, 0], n: [-1.15, 0, 0], R: [-.18, .10 + (u > 0 ? .20 : 0), .62 + u * .16], L: [.18, .10 + (u > 0 ? .14 : 0), .46 + u * .20], r: [-.18, .10 + (u < 0 ? .16 : 0), -.56 - u * .20], l: [.18, .10 + (u < 0 ? .10 : 0), -.42 - u * .20], ...o });
const SKID = P({ h: [0, .40, -.10], hr: [.5, .7, 0], c: [.4, .3, 0], n: [-.7, -.6, 0], R: [-.30, .10, .44], L: [.52, .74, -.20], r: [-.46, .09, -.10], l: [.30, .09, -.50] });
const TUCK = P({ h: [0, .74, 0], hr: [.4, 0, 0], c: [.7, 0, 0], n: [.5, 0, 0], R: [-.24, .84, .34], L: [.24, .84, .34], r: [-.12, .46, .22], l: [.12, .46, .22] }), STAR = P({ h: [0, .80, 0], c: [.1, .6, 0], n: [-.1, -.5, 0], R: [.10, 1.00, .84], L: [.66, 1.30, -.10], r: [-.26, .34, -.20], l: [.26, .40, .10] });
const PERCH = P({ h: [0, .76, 0], hr: [0, -.3, 0], c: [.18, .1, 0], n: [.10, .1, 0], R: [-.16, 1.66, .22], L: [.40, .98, .02], r: [-.07, .09, .02], l: [.10, .42, .16] }), DIVE = P({ h: [0, .80, 0], hr: [.5, 0, 0], c: [.4, 0, 0], n: [-.8, 0, 0], R: [-.18, 1.12, .82], L: [.18, 1.12, .82], r: [-.12, .52, -.62], l: [.12, .40, -.70], rr: [.55, 0, 0] });
const WRAP = P({ h: [0, .62, -.04], hr: [0, -.9, 0], c: [.20, -.3, 0], n: [.1, 1.0, 0], R: [.22, 1.34, .34], L: [.02, 1.06, .42] }), BARGE = P({ h: [0, .56, .30], hr: [.1, -1.25, .1], c: [.25, -.2, .2], n: [0, 1.3, 0], R: [-.10, 1.00, -.12], L: [.06, 1.02, .30], r: [-.2, .09, -.46], l: [.2, .09, .38] });
const BOW = P({ h: [0, .58, -.02], hr: [.1, 0, 0], c: [.62, 0, 0], n: [.35, 0, 0], R: [-.50, 1.00, .34], L: [.50, 1.00, .34] }), GRAB = P({ h: [0, .48, .10], hr: [.2, 0, 0], c: [.70, 0, 0], n: [.1, 0, 0], R: [-.16, .84, .66], L: [.16, .84, .66], r: [-.28, .09, -.24], l: [.28, .09, .22] }), ARCH = P({ h: [0, .62, .10], hr: [-.4, 0, 0], c: [-.80, 0, 0], n: [-.60, 0, 0], R: [-.22, 1.58, -.62], L: [.22, 1.58, -.62], r: [-.30, .09, .10], l: [.30, .09, .16] });
const shake = s => P({ h: [0, .62, 0], c: [.25, -.35 * s, 0], n: [.15, .75 * s, .25 * s], R: [-.46, .92, .14 + .16 * s], L: [.46, .92, .14 - .16 * s] });
const spin = (p, y) => ({ ...p, rr: [0, y, 0] });
const NOW = { mv: '', t: 0 };
const poses = {
  rest: base, guard: P({ h: [0, .60, -.04], c: [.3, 0, 0], n: [.2, 0, 0], R: [.12, 1.26, .42], L: [-.10, 1.10, .46] }),
  adjust(o, f, t, time) {
    if (f.st === 'idle') { const u = t % 260; if (u > 150 && u < 200) { const k = Math.sin((u - 150) / 50 * Math.PI); o[9] -= .35 * k; o[10] += .45 * k; } } // แหงนมองจันทร์ที่ไหล่
    if (f.st === 'win') { const s = Math.sin(t * .07); o.set([-.17, 1.62, .30, .17, 1.62, .30], 12); o[6] = -.34; o[9] = -.55 + s * .06; o[1] = .78; } // หอนฉลอง
  },
  kneel: { fur_j: SLAM },
  moves: {
    fur_1: [[4, A, 'out'], [6, B, 'in'], [16, B, 'out']], fur_2: [[4, B, 'out'], [7, B2, 'in'], [18, B2, 'out']], fur_3: [[8, REAR, 'out'], [11, BUTT, 'in'], [22, BUTT, 'out']],
    fur_c: [[9, DRAW, 'out'], [16, { ...DRAW, h: [0, .54, -.26] }, 'io'], [18, LANCE, 'in'], [30, LANCE, 'out']],
    fur_s: [[10, SCOOP, 'out'], [17, { ...SCOOP, h: [0, .46, -.14] }, 'io'], [20, FLING, 'in'], [34, FLING, 'out']],
    fur_f: [[10, HIGH, 'out'], [20, HEAVE, 'io'], [24, SLAM, 'in'], [42, SLAM, 'out']],
    fur_h: [[12, GULP, 'out'], [18, GULP, 'io'], [22, HOWL, 'out'], [38, HOWL, 'io']],
    fur_d: [[4, LOW, 'out'], [18, spin(LOW, TAU * 2), 'io'], [28, spin(LOW, TAU * 2), 'out']],
    fur_r: [[4, FOUR(-1), 'out'], [8, FOUR(-1), 'io'], [11, FOUR(1), 'out'], [14, FOUR(-1), 'io'], [17, FOUR(1), 'io'], [20, FOUR(-1), 'io'], [25, SKID, 'out'], [34, SKID, 'out']],
    fur_ja: [[4, TUCK, 'out'], [9, { ...TUCK, rr: [TAU * .6, 0, 0] }, 'io'], [14, { ...STAR, rr: [TAU, 0, 0] }, 'out'], [30, { ...STAR, rr: [TAU, 0, 0] }, 'out']],
    fur_j: [[6, TUCK, 'out'], [11, PERCH, 'out'], [31, PERCH, 'io'], [35, DIVE, 'in'], [90, DIVE, 'out'], [96, SLAM, 'out']],
    fur_g: [[3, WRAP, 'out'], [22, WRAP, 'out']], fur_g2: [[3, { ...WRAP, h: [0, .54, -.14] }, 'out'], [6, BARGE, 'in'], [18, BARGE, 'out']],
    fur_q: [[3, BOW, 'out'], [22, BOW, 'out']], fur_q2: [[4, GRAB, 'out'], [8, GRAB, 'io'], [12, ARCH, 'in'], [24, ARCH, 'out']],
    fur_u: [[9, HIGH, 'out'], [15, CURL, 'io'], [SHOW, CURL, 'out']], fur_e: [[2, CURL, 'out'], [5, CURL, 'out'], [8, shake(-1), 'io'], [11, shake(1), 'io'], [14, shake(-.7), 'io'], [17, shake(.4), 'io']], // คืนร่างแล้วสะบัดขนออก
  },
};
// ผ้าคลุมยาวปักจันทร์เสี้ยวกลางหลัง กับฮู้ดหน้าสัตว์ (กระดูก 16) ห้อยหลังคอ ทุกชุดใส่ได้ไม่ชนหมวก   ท่ากันแรงฮู้ดพลิกมางับเอง
function gear(b, { T, ball, cone, sheet, sweep }) {
  const F = TAU, wave = a => .05 * Math.cos(a * 7), sw = (x, y) => Math.max(0, .30 - y) * 1.1, at = (a, v, o = 0) => { const r = .178 + v * .27 + o; return [Math.sin(a) * r, .40 - v * .88 + (v > .9 ? wave(a) : 0), Math.cos(a) * r * .9 - .02]; };
  sheet(b, (u, v) => at(.80 + u * (F - 1.6), v), [18, 5], NIGHT, MOON, { bone: 1, th: .014, sway: sw });
  const moon = Array.from({ length: 9 }, (_, j) => { const q = -1.9 + j / 8 * 3.8; return at(Math.PI + Math.sin(q) * -.34 + .06, .50 + Math.cos(q) * -.20, .022); }); b.add(sweep(moon, [[.004, .004], [.034, .012], [.052, .014], [.034, .012], [.004, .004]], { seg: 12, n: 6, up: [0, 0, 1] }), MOON, { bone: 1, sway: sw, line: .6 }); // จันทร์กลางหลัง
  for (let i = 0; i < 9; i++) { const a = .62 + i / 8 * (F - 1.24); b.add(ball, MOON, { bone: 1, at: [Math.sin(a) * .190, .385, Math.cos(a) * .165 - .01], scale: [.078, .064, .072], line: .8 }); }
  b.add(ball, '#ffc93c', { bone: 1, at: [0, .345, .178], scale: [.044, .044, .02], line: .6 });
  b.add(ball, NIGHT, { bone: 16, at: [0, .02, -.02], scale: [.185, .150, .175] }).add(ball, DEEP, { bone: 16, at: [0, -.055, .060], scale: [.150, .085, .125], line: 0 });
  for (const s of [-1, 1]) {
    b.add(cone, NIGHT, { bone: 16, at: [s * .175, .135, -.03], rot: [-.10, 0, -s * .80], scale: [.080, .27, .055] }).add(cone, '#e58ba6', { bone: 16, at: [s * .172, .132, .006], rot: [-.10, 0, -s * .80], scale: [.048, .180, .034], line: 0 });
    b.add(ball, MOON, { bone: 16, at: [s * .075, .070, .135], rot: [0, 0, s * .45], scale: [.044, .017, .016], line: .6 });
    for (const x of [.035, .100]) b.add(cone, '#fffdf4', { bone: 16, at: [s * x, -.055, .150 - x * .4], rot: [Math.PI, 0, 0], scale: [.026, .080, .022], line: .6 });
  }
}
// ฮู้ด: ปกติห้อยหลังคอ   ท่างับพลิกข้ามหัวมาข้างหน้าแล้วตัวใหญ่ขึ้น
const HOOD = [[0, .45, -.235], [-.50, 0, 0], 1.32];
function weapon(a, { T, M }) {
  M[15].makeScale(0, 0, 0); const m = a.fur || NOW, t = m.t; let k = 0, chew = 0;
  if (m.mv === 'fur_q') k = io(sat(t / 5)) * .62; if (m.mv === 'fur_q2') { k = t < 9 ? 1 : 1 - io(sat((t - 14) / 12)); chew = t < 4 ? .35 * (1 - t / 4) : 0; } if (m.mv === 'fur_g') k = io(sat(t / 4)) * .35; if (m.mv === 'fur_h') k = t < 22 ? 0 : io(sat((t - 22) / 5)) * .22 * (1 - sat((t - 38) / 8));
  const q = a.fm ||= new T.Matrix4(), p = a.fp ||= new T.Vector3(), Q = a.fq ||= new T.Quaternion(), e = a.fe ||= new T.Euler(), s = a.fs ||= new T.Vector3(), g = Math.sin(k * Math.PI), z = lerp(HOOD[2], 1.95, k) + (a.squash || 0) * .3;
  p.set(0, lerp(HOOD[0][1], .78, k) + g * .22, lerp(HOOD[0][2], .44, k)); e.set(lerp(HOOD[1][0], -.45, k) - g * .3 - chew + (a.wob?.x || 0) * .6, 0, Math.sin(a.time * 1.7) * .04); s.set(z, z * (1 + chew * .5), z); M[16].copy(a.chest).multiply(q.compose(p, Q.setFromEuler(e), s));
}
const snd = (V, f) => { if (V.snd.ready()) f(V.snd); };
const growl = (s, v = 1, at = 0) => { s.tone(92, 58, .30, .5 * v, { at, type: 'sawtooth', a: .03 }); s.tone(67, 44, .34, .4 * v, { at, type: 'square', a: .04 }); s.noise(300, 160, .3, .5 * v, { at, q: 1.2, a: .03 }); }, yip = (s, k = 1, at = 0, v = 1) => { s.tone(760 * k, 1180 * k, .05, .34 * v, { at, type: 'triangle', dirty: false }); s.tone(1180 * k, 620 * k, .08, .34 * v, { at: at + .045, type: 'triangle', dirty: false }); }, snap = (s, k = 1) => { s.tone(420 * k, 110 * k, .06, .6, { type: 'square' }); s.noise(2800 * k, 900, .045, .7, { q: .6 }); };
const howl = s => { s.tone(220, 440, .30, .34, { type: 'triangle', dirty: false, wet: .7, a: .06 }); s.tone(440, 392, .55, .34, { at: .28, type: 'triangle', dirty: false, wet: .8, a: .02 }); s.tone(222, 198, .55, .2, { at: .28, type: 'sine', dirty: false, wet: .6 }); };
const poof = (V, x, z, big, y = .8) => { V.fx.dust(x, z, big ? 12 : 6, big ? 5 : 3, big ? .34 : .2); const n = big ? 7 : 5, S = big ? .30 : .18; for (let i = 0; i < n; i++) { const a = i / n * 6.28 + rnd(0, .5); V.fx.add({ k: 'fur_moon', ca: NO, cb: NO, p: new V.T.Vector3(x, y, z), v: new V.T.Vector3(Math.sin(a) * rnd(2, 4), rnd(2, 4.5), Math.cos(a) * rnd(2, 4)), g: 9, drag: 1, w: S, h: S, w1: S * .5, h1: S * .5, rot: rnd(0, 6), dr: rnd(-7, 7), life: rnd(.4, .7), z: 6 }); } };
const bite = (V, a, f, S) => { const p = a.mouth; if (!p) return; V.fx.add({ k: 'fur_fang', ca: NO, cb: NO, p: p.clone().add(new V.T.Vector3(Math.sin(f.face) * S * .3, -.02, Math.cos(f.face) * S * .3)), w: S, h: S, life: .22, z: 8, fps: 30 }); };
const flap = (V, k = 1) => snd(V, s => { s.noise(420 * k, 1500 * k, .10, .55, { q: .7, a: .02 }); s.noise(1700 * k, 500, .07, .35, { at: .06, q: .6 }); }), hum = (V, k) => snd(V, s => { s.tone(330 * k, 495 * k, .28, .20, { type: 'sine', dirty: false, wet: .6, a: .08 }); s.tone(661 * k, 990 * k, .26, .07, { type: 'sine', dirty: false, wet: .6, a: .10 }); });
const HOWLS = ['บรู๊วว', 'หอนนน', 'จันทร์จ๋า'], STEALS = ['ของเราแล้ว!', 'ขอยืมหน่อย', 'ขีดนี้ขอนะ!'];
const say = (V, e, y, s) => V.tag({ x: e.x, y, z: e.z }, s, e.id ? 1 : 0);

export default {
  id: 'fur', colors: [MOON, NIGHT, '#ffc93c'], dark: DEEP, portrait: 1.05, poses, gear, weapon, reach: .3, trail: { width: .34, kind: 0 }, beast: beastOf,
  tall: f => { const lie = ['down', 'rise'].includes(f.st); return f.k?.b === WOLF ? lie ? 1.45 : 1.98 + (f.move === 'fur_w2' && f.st === 'atk' && f.t > LEAP[0] && f.t < LEAP[1] ? Math.sin((f.t - LEAP[0]) / (LEAP[1] - LEAP[0]) * Math.PI) * .8 : 0) : f.k?.b === POODLE ? lie ? .9 : 1.18 : 2.12; }, // ป้ายชื่อลอยสูงเท่าไร
  cel: { a: MOON, b: NIGHT, g: '#ffc93c', trail: NIGHT, wide: .46, draw(fx, e, p, d, S, lv) {
    const id = e.move || '', w = id.startsWith('fur_w'), c = fx.cam.position, back = new p.constructor(p.x - c.x, 0, p.z - c.z).normalize().multiplyScalar(.7), sx = d.x < 0 ? -1 : 1;
    fx.add({ k: w ? 'fur_claw' : 'fur_moon', ca: NO, cb: NO, p: p.clone().add(back).addScaledVector(d, S * .3).setY(Math.max(p.y, S * .5)), w: S * (w ? 1.05 : .62) * sx, h: S * (w ? 1.05 : .62), rot: -.12 * sx, life: [0, 0, .27, .36, .50][lv], z: 6, fps: 24 });
  } },
  particles: {
    // จันทร์เสี้ยวขอบเข้ม
    fur_moon: `float d = max(length(p) - .80, .62 - length(p - vec2(.42, .16))) + t * t * .35; a = sm(d); c = mix(vec3(.12, .16, .38), vec3(1., .91, .66), sm(d + .10)); c = mix(c, vec3(1.), sm(max(d + .20, p.x + .30)));`,
    // เขี้ยวสองแถวหุบเข้าหากัน
    fur_fang: `float o = mix(.52, .0, smoothstep(0., .30, t)), y = abs(p.y) - o, w = .30, x = p.x, k = abs(fract(x / w + .5) - .5) * w, i = abs(floor(x / w + .5)), h = i < .5 ? .30 : i < 1.5 ? .52 : .30; float d = max(max(k - w * .5 * (y / h), y - h), -y), g = max(abs(x) - .62, abs(y - h - .02) - .10); d = max(min(d * .8, g), abs(x) - .70) + max(0., t - .6) * .9; a = sm(d); c = mix(vec3(.12, .10, .28), vec3(1., .98, .90), sm(d + .055));`,
    // จันทร์เสี้ยวเรียวยาวพุ่งไปข้างหน้า (สกิลตอนจันทร์เสี้ยว)
    fur_lance: `float x = p.x * .5 + .5, s = smoothstep(0., .16, t + x * .10), cut = smoothstep(.35, 1., t), w = max(0., x * (1. - x) * 4.), y = p.y + .30 - .55 * w; float d = max(abs(y) - .30 * pow(w, .8) * (1. - x * .25), max(x - s, cut * 1.1 - x - .02)); a = sm(d); c = mix(vec3(.12, .16, .38), vec3(1., .91, .66), sm(d + .13)); c = mix(c, vec3(1.), sm(max(d + .13, .10 - y)));`,
    // จันทร์ครึ่งดวงกวาดเป็นพัด (วางบนพื้นระดับเอว)
    fur_fan: `float r = length(p), an = atan(p.y, p.x), go = smoothstep(0., .22, t) * 2.5 - 1.25, k = max(0., 1. - pow(abs(an) / 1.25, 2.)); float d = max(abs(r - .74 - .06 * k) - .24 * k * (1. - t * .75), max(an - go, -p.x)); a = sm(d * 1.1); c = mix(vec3(.12, .16, .38), vec3(1., .91, .66), sm(d + .075)); c = mix(c, vec3(1.), sm(max(d + .075, .84 - r)));`,
    // จันทร์เต็มดวงประทับพื้น
    fur_full: `float r = length(p), z = max(0., t - .30) * 1.5; float d = max(r - .90, z - r - .02); float cr = min(length(p - vec2(.30, .28)) - .17, min(length(p - vec2(-.34, .10)) - .24, length(p - vec2(.10, -.42)) - .13)); a = sm(d) * .92; c = mix(vec3(.12, .16, .38), vec3(1., .91, .66), sm(d + .09)); c = mix(c, vec3(.94, .74, .45), sm(max(cr, d + .09)));`,
    // เสียงหอนเป็นวงโค้งซ้อนกัน
    fur_call: `float r = length(p), an = abs(atan(p.y, p.x)); float d = 9.; for (int i = 0; i < 3; i++) { float q = .30 + float(i) * .24 + t * .12; d = min(d, max(abs(r - q) - .050, an - .75)); } d += max(0., t - .5) * .22; a = sm(d); c = mix(vec3(.12, .16, .38), vec3(1., .91, .66), sm(d + .030));`,
    // รอยเท้าสัตว์
    fur_paw: `float d = length((p - vec2(0., -.26)) * vec2(.95, 1.2)) - .40; for (int i = 0; i < 4; i++) { float f = float(i) - 1.5; d = min(d, length((p - vec2(f * .42, .52 - abs(f) * .22)) * vec2(1.15, .9)) - .185); } d += t * t * .25; a = sm(d) * .85; c = vec3(.17, .20, .46);`,
    // รอยเล็บสามเส้น
    fur_claw: `vec2 q = vec2(p.x * .80 + p.y * .60, p.y * .80 - p.x * .60); float d = 9.; for (int i = 0; i < 3; i++) { float f = float(i) - 1., l = .84 - abs(f) * .16, u = q.x + .10 * f, v = q.y - f * .40 - .14 * u * u; d = min(d, max(abs(v) - .15 * (1. - (u * u) / (l * l)), abs(u) - l)); } d += max(0., t - .45) * .4; a = sm(d); c = mix(vec3(.12, .16, .38), vec3(1., .91, .66), sm(d + .065));`,
  },
  tick(V, f, a) { const m = a.fur ||= { mv: '', t: 0 }; m.mv = f.st === 'atk' ? f.move : ''; m.t = f.t; },
  move(V, f, a, t) {
    const id = f.move, s = V.snd, X = V.fx, F = f.face, dx = Math.sin(F), dz = Math.cos(F), at = (d, y) => new V.T.Vector3(f.x + dx * d, f.y + y, f.z + dz * d), put = (k, p, o) => X.add({ k, ca: NO, cb: NO, p, z: 5, ...o }), paw = (d, side, w = .17) => put('fur_paw', new V.T.Vector3(f.x + dx * d - dz * side, .035, f.z + dz * d + dx * side), { mode: 'ground', w, h: w, rot: -F, life: .5, z: 1 }); calm.on = !!V.calm;
    if (id === 'fur_1' && t === 5 || id === 'fur_2' && t === 5) flap(V, 1); if (id === 'fur_3' && t === 9) { flap(V, .8); snd(V, s => s.tone(300, 520, .08, .25, { type: 'triangle', dirty: false })); }
    if (id === 'fur_c' && t === 4 || id === 'fur_s' && t === 5 || id === 'fur_f' && t === 5) hum(V, id === 'fur_c' ? 1.5 : id === 'fur_s' ? 1.12 : .75);
    if (id === 'fur_c' && t === 17) { put('fur_lance', at(1.55, 1.02), { mode: 'cone', dir: new V.T.Vector3(dx, 0, dz), w: 1.25, h: .42, life: .30 }); snd(V, s => { s.noise(5200, 1500, .12, .5, { q: 1.2 }); s.tone(1500, 700, .12, .24, { type: 'triangle', dirty: false }); }); }
    if (id === 'fur_s' && t === 19) { put('fur_fan', at(.35, .72), { mode: 'ground', w: 1.95, h: 1.95, rot: Math.PI / 2 - F, life: .34 }); s.swing(2); snd(V, s => s.tone(820, 380, .18, .28, { type: 'triangle', dirty: false })); }
    if (id === 'fur_f' && t === 23) { put('fur_full', at(0, .05), { mode: 'ground', w: .5, h: .5, w1: 1.80, h1: 1.80, life: .52, z: 1 }); X.dust(f.x, f.z, 8, 4.5, .28); s.land(12); V.shake(.4); snd(V, s => { s.tone(150, 48, .30, .8, { type: 'sine' }); s.tone(660, 640, .5, .16, { type: 'sine', dirty: false, wet: .7 }); }); }
    if (id === 'fur_h' && t === 21) { put('fur_call', at(.35, 1.72), { mode: 'cone', dir: new V.T.Vector3(dx * .5, .86, dz * .5), w: .95, h: .95, life: .42 }); snd(V, howl); say(V, { id: f.id, x: f.x, z: f.z }, 2.3, HOWLS[f.seq % HOWLS.length]); }
    if (id === 'fur_d' && (t === 6 || t === 12)) { put('fur_fan', at(0, .34), { mode: 'ground', w: 1.32, h: 1.32, rot: Math.PI / 2 - F + (t > 6 ? 3 : 0), life: .24 }); flap(V, 1.2); }
    if (id === 'fur_r') { if (t === 3) snd(V, s => growl(s, .35)); if (t > 8 && t < 23 && t % 3 === 0) { paw(-.3, t % 2 ? .13 : -.13); if (t % 6 === 0) X.dust(f.x, f.z, 1, 2, .16); } if (t === 9) s.swing(1); if (t === 24) X.dust(f.x, f.z, 5, 3, .24); }
    if (id === 'fur_ja' && t === 6) flap(V, 1.3); if (id === 'fur_g' && t === 2) flap(V, .8);
    if (id === 'fur_g2' && t === 5) { flap(V, .7); s.swing(2); } if (id === 'fur_q' && t === 3) snd(V, s => growl(s, .4)); if (id === 'fur_q2' && t === 2) snd(V, s => snap(s, .9)); if (id === 'fur_q2' && t === 11) s.swing(3);
    if (id === 'fur_j' && t === HANG) { s.swing(3); flap(V, 1.1); }
    if (id === 'fur_u' && t === 3) snd(V, s => { s.noise(400, 1600, .3, .3, { q: 1, a: .1 }); s.tone(196, 294, .7, .20, { type: 'sine', dirty: false, wet: .8, a: .15 }); }); if (id === 'fur_u' && (t === 18 || t === 29 || t === 40)) snd(V, s => t === 29 ? yip(s, .8, 0, .5) : growl(s, .35)); if (id === 'fur_u' && t === 44) snd(V, s => s.tone(240, 720, .13, .3, { type: 'triangle', dirty: false, a: .03 }));
    if (id === 'fur_w1' && t === 3 || id === 'fur_wd' && t === 1) snd(V, s => growl(s, .8)); if (id === 'fur_w2' && t === 5) snd(V, s => { growl(s, 1); growl(s, .7, .16); });
    if (id === 'fur_w1' && t === 14 || id === 'fur_wd' && t === 11) { bite(V, a, f, .92); s.swing(2); } if (id === 'fur_w1' && t === 16 || id === 'fur_wd' && t === 13) snd(V, s => snap(s, .8));
    if (id === 'fur_p1' && t === 5) bite(V, a, f, .42); if (id === 'fur_p1' && t === 6) snd(V, s => snap(s, 1.9)); if (id === 'fur_p1' && t === 9) snd(V, s => yip(s, 1.15, 0, .7));
    if (id === 'fur_p2' && t === 7) s.swing(1); if (id === 'fur_p2' && t > 8 && t < 22 && t % 4 === 0) { X.dust(f.x, f.z, 1, 2, .15); paw(-.2, t % 8 ? .06 : -.06, .08); } if (id === 'fur_p2' && t === 29) snd(V, s => { yip(s, 1); yip(s, 1.2, .13); });
    if (id === 'fur_ps' && t === 3) snd(V, s => yip(s, .8, 0, .6)); if (id === 'fur_pt' && t === 12) snd(V, s => { yip(s, 1.1); yip(s, 1.35, .11); });
    if (id === 'fur_w2' && t > LEAP[1] && t < LEAP[1] + 16 && t % 4 === 0) X.dust(f.x, f.z, 2, 2.5, .26);
  },
  slam(V, e) { V.snd.land(13); V.shake(.45); V.fx.pulse(e.x, e.z, 2.1, true); V.fx.dust(e.x, e.z, 10, 5, .32); },
  ev: {
    moon(V, e) { snd(V, s => { const up = (e.m - e.was + 3) % 3 === 1, k = [1, 1.26, 1.5][e.m]; s.tone(520 * k, 540 * k, .22, .22, { type: 'sine', dirty: false, wet: .6 }); s.tone((up ? 780 : 390) * k, (up ? 790 : 380) * k, .26, .14, { at: .07, type: 'sine', dirty: false, wet: .6 }); }); if (e.m === 2) say(V, e, 2.35, 'จันทร์เต็มดวง'); },
    ball(V, e) { poof(V, e.x, e.z, 0, .5); snd(V, s => { s.noise(700, 1800, .12, .4, { q: .8 }); s.tone(180, 420, .12, .3, { type: 'sine', dirty: false }); }); },
    perch(V, e) { snd(V, s => { s.tone(980, 1000, .20, .20, { type: 'sine', dirty: false, wet: .6 }); s.tone(1470, 1480, .16, .10, { at: .05, type: 'sine', dirty: false, wet: .6 }); }); },
    toss(V, e) { V.shake(.3); V.fx.dust(e.x, e.z, 6, 4, .26); say(V, e, 2.3, 'ง่ำ! ไปโน่นเลย'); },
    steal(V, e) { snd(V, s => { s.tone(1320, 1980, .07, .34, { type: 'square', dirty: false }); s.tone(1980, 2640, .10, .26, { at: .06, type: 'square', dirty: false }); yip(s, 1.3, .16, .7); }); say(V, e, 1.5, STEALS[e.left % STEALS.length]); },
    drop(V, e) { snd(V, s => { s.tone(1700, 700, .16, .3, { type: 'square', dirty: false }); yip(s, .7, .05, .7); }); say(V, e, 1.4, 'คายคืน!'); },
    on(V, e) { const W = e.was === WOLF; poof(V, e.x, e.z, 1); V.shake(W ? .4 : .15); snd(V, W ? howl : s => { s.pop?.(); yip(s, 1); yip(s, 1.25, .14); yip(s, 1.5, .26, .8); }); say(V, e, W ? 2.3 : 1.5, W ? 'บรู๊ววว!' : 'บ๊อก!'); },
    off(V, e) { poof(V, e.x, e.z, e.was === WOLF, Math.max(.4, (e.y || 0) + .5)); snd(V, s => { s.noise(900, 300, .16, .5, { q: .8 }); s.tone(500, 240, .14, .3, { type: 'triangle', dirty: false }); }); if (e.why === 'hurt') say(V, e, 2.2, 'หลุดร่าง!'); },
    leap(V, e) { V.fx.dust(e.x, e.z, 8, 4, .3); V.snd.swing(3); snd(V, s => growl(s, 1.1)); }, thud(V, e) { V.snd.land(11); V.shake(e.ok ? .2 : .35); V.fx.dust(e.x, e.z, 8, 4, .32); },
    under(V, e) { say(V, e, 1.5, 'ลอดขา!'); }, slip(V, e) { V.fx.dust(e.x, e.z, 5, 3, .2); say(V, e, 1.4, 'ตีไม่โดนหรอก'); snd(V, s => s.tone(600, 1500, .12, .3, { type: 'sine', dirty: false })); },
    boing(V, e) { snd(V, s => { s.tone(260, 780, .16, .5, { type: 'sine', dirty: false }); yip(s, 1.3, .06, .6); }); V.fx.pulse(e.x, e.z, .8); }, dizzy(V, e) { say(V, e, 1.3, 'มึนตึ้บ'); snd(V, s => { s.tone(900, 420, .22, .3, { type: 'triangle', dirty: false }); s.tone(700, 330, .22, .25, { at: .14, type: 'triangle', dirty: false }); }); },
  },
  photo: {
    idle: [2.4, {}, [2, 30]], atk: [1.5, { 0: 'atk', 8: 'atk', 26: 'atk' }, [6, 26, 44, 52]], skill: [1.9, { 0: 'skill' }, [16, 20, 23, 30]], hold: [4, { 0: 'skill+hold' }, [12, 26, 32, 42]], dash: [4, { 0: 'run', 22: 'run,atk' }, [26, 32, 36, 42]], rskill: [4, { 0: 'run', 22: 'run,skill' }, [30, 36, 42, 50]],
    jatk: [1.2, { 0: 'jump', 6: 'atk' }, [10, 14, 20, 28]], jskill: [2.4, { 0: 'jump', 8: 'skill+hold' }, [16, 30, 44, 50]], gatk: [1.4, { 2: 'guard,atk' }, [6, 14, 20, 26], 'atk'], gskill: [1.4, { 2: 'guard,skill' }, [6, 14, 24, 32], 'atk'], ult: [4, { 0: 'ult' }, [8, 20, 32, 44, 54, 62]],
  },
  // วงเวลาบนพื้น กับลูกศรสีเจ้าของเหนือตัวสัตว์
  field({ T, add, PLAIN, cam, i }) {
    const own = new T.Color(WHO[i % WHO.length].color), flat = new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
    const ring = add(flat, PLAIN, `varying vec2 vU; void main(){ if (abs(uInk) > .5) discard; vec2 p = vU * 2. - 1.; float r = length(p), e = fwidth(r) * 1.3, a = atan(p.x, p.y) / 6.28318 + .5; float d = abs(r - .90) - .055; float k = 1. - smoothstep(-e, e, d); if (k < .02) discard; vec3 c = a < uK ? uC : vec3(.12, .10, .20); gl_FragColor = vec4(c, k * (a < uK ? 1. : .45)); }`); ring.renderOrder = 1;
    const tag = add(new T.PlaneGeometry(.40, .40), PLAIN, `varying vec2 vU; void main(){ if (abs(uInk) > .5) discard; vec2 p = vU * 2. - 1.; float d = max(abs(p.x) * .87 - p.y * .5 - .38, p.y - .52), e = fwidth(d) * 1.3, k = 1. - smoothstep(-e, e, d - .14); if (k < .02) discard; gl_FragColor = vec4(mix(vec3(.10, .07, .16), uC, 1. - smoothstep(-e, e, d)), k); }`, { depthTest: false }); tag.renderOrder = 8;
    // จันทร์คู่ใจ: uK 0 เสี้ยว 1 ครึ่ง 2 เต็ม   uA.x ความทึบ   ดวงเดียวใช้ทุกงาน ที่ไหล่ ในมือ ใต้เท้า และดวงใหญ่ตอนลุ้น
    const moon = add(new T.PlaneGeometry(2.3, 2.3), PLAIN, `uniform vec3 uA; varying vec2 vU; void main(){ if (abs(uInk) > .5) discard; vec2 p = (vU * 2. - 1.) * 1.15; float r = length(p), e = fwidth(r) * 1.2, k = uK < 1. ? mix(.50, .02, uK) : mix(.02, -1.02, uK - 1.), l = p.x * .92 - p.y * .39, m = p.y * .92 + p.x * .39; float d = r - 1.; if (d > .13) discard;
      float lit = k * sqrt(max(0., 1. - m * m)) - l, cr = min(length(p - vec2(.34, .30)) - .15, min(length(p - vec2(.42, -.34)) - .20, length(p - vec2(-.30, -.10)) - .24)); vec3 c = mix(vec3(.17, .21, .48), mix(vec3(1., .91, .66), vec3(.95, .78, .50), smoothstep(e, -e, cr)), smoothstep(e, -e, lit)); c = mix(vec3(.09, .08, .20), c, smoothstep(e, -e, d)); float n = smoothstep(e, -e, d - .10); gl_FragColor = vec4(c, n * uA.x * mix(.72, 1., smoothstep(e, -e, lit))); }`); moon.renderOrder = 3;
    const pip = add(new T.PlaneGeometry(.30, .30), PLAIN, `varying vec2 vU; void main(){ if (abs(uInk) > .5) discard; vec2 p = vU * 2. - 1.; float d = abs(p.x - p.y * .22) * .9 + abs(p.y) * 1.05 - .62, e = fwidth(d) * 1.2; float k = smoothstep(e, -e, d - .20); if (k < .02) discard; gl_FragColor = vec4(mix(vec3(.10, .07, .16), mix(vec3(1., .88, .29), vec3(1.), step(.18, p.y - p.x)), smoothstep(e, -e, d)), k); }`); pip.renderOrder = 7;
    for (const m of [ring, tag]) m.u.uC.value.copy(own); const hide = () => { ring.visible = tag.visible = moon.visible = pip.visible = false; }, R = new T.Vector3(), F = new T.Vector3(), g = new T.Vector3(); let ph = 1, pop = 0, was = 1;
    const sky = (f, seen, time, calm, many) => {
      const k = f.k, atk = f.st === 'atk', id = atk ? f.move : '', t = f.t; if (['down', 'fall', 'ledge', 'climb'].includes(f.st)) return; if (k.m !== was) { was = k.m; pop = 1; } pop *= .88; let to = k.m; if (id === 'fur_u') to = 2; ph += (to - ph) * .22; if (Math.abs(to - ph) < .01) ph = to;
      R.setFromMatrixColumn(cam.matrixWorld, 0); F.set(cam.position.x - seen.x, 0, cam.position.z - seen.z).normalize(); const dx = Math.sin(seen.face ?? f.face), dz = Math.cos(seen.face ?? f.face), side = dx * R.x + dz * R.z > 0 ? -1 : 1; // ลอยอยู่ฝั่งหลังไหล่ ไม่บังหน้า
      let s = (many ? .27 : .20) + pop * .12, al = 1; g.set(seen.x, seen.y + 1.72 + (calm ? 0 : Math.sin(time * 2.2 + i) * .04), seen.z).addScaledVector(R, side * .50).addScaledVector(F, -.05);
      const go = (x, y, z, u) => { g.x = lerp(g.x, x, u); g.y = lerp(g.y, y, u); g.z = lerp(g.z, z, u); };
      if (id === 'fur_u') { const u = t < RISE ? io(sat(t / RISE)) : 1, end = sat((t - SHOW + 4) / 6); go(seen.x - F.x * .75, seen.y + lerp(.2, 1.05, u), seen.z - F.z * .75, 1); s = lerp(.25, 1.18, u) * (1 - end); al = .80; }
      else if (id === 'fur_c' || id === 'fur_s' || id === 'fur_f') { const from = { fur_c: 17, fur_s: 19, fur_f: 23 }[id], u = io(sat(t / 9)), big = id === 'fur_f'; if (t >= from) { const v = sat((t - from - 14) / 10); if (!v) return; s *= v; } else { if (big) go(seen.x + dx * .1, seen.y + 2.28, seen.z + dz * .1, u); else go(seen.x - dx * .52 + F.x * .4, seen.y + (id === 'fur_c' ? 1.02 : .42), seen.z - dz * .52 + F.z * .4, u); s = lerp(s, big ? .46 : .25, u); } }
      else if (id === 'fur_3' && t < 24) { const u = io(sat(t / 7)) * (1 - sat((t - 16) / 8)); go(seen.x + dx * (t < 9 ? .12 : .62), seen.y + (t < 9 ? 1.92 : 1.42), seen.z + dz * (t < 9 ? .12 : .62), u); s = lerp(s, .30, u); }
      else if (id === 'fur_h') { const u = io(sat(t / 14)) * (1 - sat((t - 36) / 10)); go(seen.x + dx * .1, seen.y + 2.42, seen.z + dz * .1, u); s = lerp(s, .34, u) + pop * .06; }
      else if (id === 'fur_j' && t < HANG + 6) { const u = io(sat(t / 8)), v = sat((t - HANG) / 6); go(seen.x, (t < HANG ? seen.y : f.y + v) - .28, seen.z, u); s = lerp(s, .34, u) * (1 - v); }
      else if (f.st === 'guard') s *= .9;
      if (s < .02) return; moon.visible = true; moon.position.copy(g); moon.scale.setScalar(s); moon.quaternion.copy(cam.quaternion); moon.u.uK.value = ph; moon.u.uA.value.x = al;
    };
    return { hide, update(f, seen, { w, time, calm, mind = () => true }) { hide(); const k = f.k, b = k?.b; if (f.out || !k) return; if (!b) { sky(f, seen, time, calm, w.f.length > 2); return; } was = ph = k.m; const W = b === WOLF, r = .64;
      ring.visible = f.y > -.2 && mind(); ring.position.set(seen.x, .04 + i * .002, seen.z); ring.scale.set(r, 1, r); ring.u.uK.value = f.k.t / STAY[2];
      if (!W && k.mo > 0) { const m = beastOf(f)?.mouth; if (m) { pip.visible = true; pip.position.copy(m); pip.position.y += .02; F.set(cam.position.x - m.x, cam.position.y - m.y, cam.position.z - m.z).normalize(); pip.position.addScaledVector(F, .16); pip.scale.setScalar(k.mo > 62 ? 1 + (k.mo - 62) * .12 : Math.min(1, k.mo / 10)); pip.quaternion.copy(cam.quaternion); } }
      if (W || !i || w.f.length > 2) return; /* คนอื่นในวงใหญ่กับตัวเรามีป้ายของเกมอยู่แล้ว */ tag.visible = true; tag.position.set(seen.x, seen.y + 1.16 + Math.sin(time * 6) * .03, seen.z); tag.quaternion.copy(cam.quaternion); } };
  },
};
