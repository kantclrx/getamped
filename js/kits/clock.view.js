// นาฬิกาย้อนเวลา: ภาพ ท่าทาง เสียง   ภาษาภาพ = ลายแกะโลหะ (เส้นขีดขนาน) หน้าปัดเลขโรมัน เฟือง สีทองเก่ากับกรมท่า
import * as T from '../../vendor/three.module.min.js';
import CLOCK, { FULL, PINNED, RUSH, PAST, LATE, ghost, past, zoneOf } from './clock.js';
const MV = CLOCK.moves, HEAVY = ['clock_s', 'clock_o', 'clock_v', 'clock_a'];
const missed = f => HEAVY.includes(f.move) && !f.hits?.length;
const GOLD = '#f2c14a', NAVY = '#2a47a8', CREAM = '#fff2c4', DEEP = '#131f4d';
const c_ = Object.fromEntries(Object.entries({ gold: GOLD, navy: '#1c2f78', cream: CREAM, white: '#fffdf2', old: '#a86f1c' }).map(([k, v]) => [k, new T.Color(v)]));
const TAU = Math.PI * 2, V3 = T.Vector3, rnd = (a, b) => a + Math.random() * (b - a), look = { cam: null };

/* ---------- เสียง: ติ๊ก ต็อก ระฆัง และเสียงดูดกลับ ---------- */
const snd = {
  tick(S, hi, v = .3) { if (!S.ready()) return; S.noise(hi ? 5200 : 3300, hi ? 4200 : 2500, .016, v, { q: 3 }); S.tone(hi ? 2100 : 1450, hi ? 1900 : 1300, .03, v * .5, { type: 'triangle', dirty: false }); },
  bell(S, f = 392, v = .3, at = 0) { if (!S.ready()) return; for (const [k, d, g] of [[1, 1.3, 1], [2.02, .9, .6], [2.76, .7, .45], [5.4, .3, .3]]) S.tone(f * k, f * k * .996, d, v * g, { at, dirty: false, wet: .7 }); S.noise(5200, 2400, .03, v * 1.4, { at }); },
  back(S) { if (!S.ready()) return; S.tone(180, 1500, .26, .2, { type: 'sawtooth', dirty: false, a: .2, wet: .3 }); S.noise(400, 5200, .24, .5, { a: .2, q: 1.2, wet: .4 }); for (let i = 0; i < 9; i++) snd.at(S, i * .026 + i * i * .0008); },
  at(S, at) { S.noise(4600, 3600, .014, .3, { at, q: 3 }); S.tone(1700, 1500, .02, .12, { at, type: 'triangle', dirty: false }); },
  gear(S, n = 5) { if (!S.ready()) return; for (let i = 0; i < n; i++) S.noise(1500 + i * 170, 1100, .02, .34, { at: i * .035, q: 4 }); },
};

/* ---------- เอฟเฟกต์ ---------- */
const X = {
  // เส้นกวาดลายแกะ: ระนาบนอน (ground) หรือระนาบตั้ง (chop)
  arc(fx, p, R, face, dir, tilt, life = .3) { // กวาดแนวนอน เอียงเข้าหากล้องให้เห็นเป็นวง
    fx.add({ k: 'clock_arc', p, mode: 'ground', rot: Math.PI / 2 - face, s: dir * .465, w: R, h: R, life, ca: c_.gold, cb: c_.navy, z: 7 });
    if (tilt) fx.add({ k: 'clock_arc', p: p.clone().setY(p.y + .02), mode: 'ground', rot: Math.PI / 2 - face, s: dir * .465, w: R * .72, h: R * .72, life: life * .8, ca: c_.cream, cb: c_.gold, z: 7.1 });
  },
  chop(fx, x, z, face, R, life = .34, A = c_.gold, B = c_.navy) { const n = new V3(Math.cos(face), 0, -Math.sin(face)); fx.add({ k: 'clock_arc', p: new V3(x, 1.0, z), n, mode: 'wall', s: -.36, w: R, h: R, life, ca: A, cb: B, z: 7 }); fx.add({ k: 'clock_arc', p: new V3(x, 1.0, z), n, mode: 'wall', s: -.36, w: R * .7, h: R * .7, life: life * .8, t: -.02, ca: c_.cream, cb: A, z: 7.1 }); },
  dial(fx, p, a, b, life, o = {}) { fx.add({ k: 'clock_dial', p, w: a, h: a, w1: b, h1: b, life, rot: rnd(-.3, .3), ca: c_.gold, cb: c_.navy, z: 6.5, pull: .35, ...o }); },
  floor(fx, x, z, a, b, life, o = {}) { fx.add({ k: 'clock_dial', p: new V3(x, .05, z), mode: 'ground', rot: rnd(0, 6), w: a, h: a, w1: b, h1: b, life, ca: c_.gold, cb: c_.navy, z: 1.4, ...o }); },
  gears(fx, p, d, n, sp = 1) { for (let i = 0; i < n * fx.q; i++) { const s = rnd(.06, .16); fx.add({ k: 'clock_gear', p, v: new V3(d.x * rnd(1, 4) + rnd(-2.6, 2.6), rnd(2, 6), d.z * rnd(1, 4) + rnd(-2.6, 2.6)).multiplyScalar(sp), g: 13, drag: .8, w: s, h: s, rot: rnd(0, 6), dr: rnd(-12, 12), life: rnd(.55, 1), ca: i % 3 ? c_.gold : c_.cream, cb: c_.navy, z: 7.6 }); } },
  nums(fx, p, n, sp = 1) { for (let i = 0; i < n * fx.q; i++) { const s = rnd(.10, .17), a = i / n * 6.28 + rnd(-.3, .3); fx.add({ k: 'clock_num', p, v: new V3(Math.cos(a) * 3 * sp, 1.4 + Math.sin(a) * 2.4 * sp, Math.sin(a) * 1.6 * sp), drag: 3.4, w: s * .4, h: s * .4, w1: s, h1: s, rot: rnd(-.4, .4), life: rnd(.4, .7), ca: c_.gold, cb: c_.navy, z: 7.8, pull: .3 }); } },
  streak(fx, p, d, l, h, life, ca, cb, z = 6) { fx.add({ k: 'streak', p, dir: d, w: l, h, life, mode: 'along', ca, cb, z }); },
};

/* ---------- ท่าทาง ---------- */
const down = [0, -1, .12];
const poses = {
  // ยืนแบบนักสะกดจิต: มือขวาหย่อนนาฬิกาให้แกว่ง มือซ้ายทำท่าร่ายใส่
  rest: { hr: [0, .30, 0], c: [.05, .12, 0], n: [.02, -.40, 0], R: [-.20, 1.44, .46], L: [.34, 1.20, .30], r: [-.19, .09, .20], l: [.20, .09, -.18], rp: 0, lp: .25, W: down, wo: 0 },
  guard: { h: [0, .60, -.06], hr: [.05, .15, 0], c: [.24, .05, 0], n: [.08, -.2, 0], R: [-.10, .98, .46], L: [.18, 1.16, .44], r: [-.23, .09, .22], l: [.22, .09, -.22], W: [.05, 1, .16], wo: 0 },
  stride(o, s, c, run) { if (run) { o.set([-.34, 1.10 - s * .10, .06 - s * .3], 12); o.set([-.25, -.55, -.8 + s * .15, 0], 32); } else { o.set([-.22, 1.40 + Math.abs(c) * .02, .42], 12); o.set([0, -1, s * .4, 0], 32); } },
  adjust(o, f, t, time) {
    if (['idle', 'walk'].includes(f.st)) { const s = Math.sin(time * 3.4); o[34] = .1 + s * .55; o[32] = Math.cos(time * 1.7) * .1; o[10] -= s * .10; o[15] += Math.sin(time * 6.8) * .03; o[16] += Math.cos(time * 5) * .03; }
    // ตีพลาด: ยกนาฬิกามาเคาะแล้วแนบหู เผื่อมันเสีย
    if (f.st === 'idle' && (t < 46 && missed(f) || t > 260 && t % 300 < 70)) { const q = t < 46 ? t : t % 300, u = Math.min(1, q / 7) * Math.min(1, Math.max(0, ((t < 46 ? 46 : 70) - q) / 8)), k = q % 11 < 4 ? .07 : 0; for (const [i, v] of [[12, -.20], [13, 1.36], [14, .36], [15, .10 + k], [16, 1.62], [17, .42], [7, -.1], [9, .15], [10, -.35], [11, -.42], [32, -.15], [33, 1], [34, .15], [35, 0]]) o[i] += (v - o[i]) * u; }
    // ชนะ: โยนนาฬิกาขึ้นหมุน รับไว้ แล้วโค้งคำนับ (ตัวอดีตทำตามช้าไปหนึ่งจังหวะ)
    if (f.st === 'win') {
      const q = t % 190, u = q < 14 ? 0 : q < 60 ? 1 : 2, a = Math.min(1, q / 12), bow = u === 2 ? Math.sin(Math.min(1, (q - 60) / 90) * Math.PI) : 0;
      o.set([0, .78 - bow * .10, 0, .05 + bow * .3, 0, 0, -.05 + bow * .5, 0, 0, -.1 + bow * .2, 0, 0], 0); o.set(u === 1 ? [-.30, 1.42 + Math.abs(Math.sin(q * .3)) * .05, .38, .30, .98, .06] : [-.34 - bow * .25, 1.62 - bow * .35, .30 - bow * .1, .10 + (1 - bow) * .18, 1.02 + bow * .14, .28 + bow * .14], 12); o.set([-.16, .09, .04 - bow * .22, .16, .09, .02 + bow * .12, 0, 0], 18); o.set([0, 1, .12, 0], 32); if (u === 1) { const r = (q - 14) / 46 * TAU * 2; o[32] = Math.sin(r); o[33] = Math.cos(r); } o[35] = u === 2 ? bow * .9 : 0; void a;
    }
  },
  kneel: { clock_v: { h: [0, .44, -.02], hr: [.35, 0, 0], c: [.5, 0, 0], n: [-.45, 0, 0], R: [-.05, 1.12, .42], L: [.08, 1.14, .42], r: [-.30, .09, -.08], l: [.28, .09, .18], W: [0, -1, .06], wo: .55 } },
  side: { clock_q: 'L' },
  moves: {
    clock_1: [[4, { h: [0, .67, -.04], hr: [0, .75, 0], c: [.08, .75, 0], n: [0, -1.2, 0], R: [.36, 1.26, .30], L: [.42, 1.0, -.1], W: [.85, .15, -.35], wo: .3 }, 'out'], [8, { h: [0, .66, .15], hr: [.1, -.1, 0], c: [.15, -.2, 0], n: [0, .3, 0], R: [-.12, 1.22, .82], L: [.42, 1.05, -.1], l: [.2, .09, .44], r: [-.17, .1, -.24], W: [-.05, .02, 1], wo: 1 }, 'in'], [13, { h: [0, .66, .16], hr: [.1, -.55, 0], c: [.15, -.65, 0], n: [0, 1.1, 0], R: [-.72, 1.22, .36], L: [.40, 1.1, .2], l: [.2, .09, .44], r: [-.17, .1, -.24], W: [-1, .08, .1], wo: .9 }, 'out']],
    clock_2: [[4, { h: [0, .60, -.02], hr: [.05, -.95, 0], c: [.1, -.75, 0], n: [0, 1.5, 0], R: [-.62, 1.02, -.42], L: [.22, 1.25, .45], W: [-.6, -.2, -.8], wo: .5 }, 'out'], [8, { h: [0, .62, .20], hr: [.15, .3, 0], c: [.2, .4, 0], n: [0, -.7, 0], R: [.02, 1.10, .86], L: [.44, .95, -.1], l: [.2, .09, -.24], r: [-.17, .09, .50], W: [.15, .02, 1], wo: 1.12 }, 'in'], [15, { h: [.02, .62, .20], hr: [.15, .85, 0], c: [.2, .85, 0], n: [0, -1.4, 0], R: [.60, 1.18, .36], L: [.46, .9, -.25], l: [.2, .09, -.24], r: [-.17, .09, .50], W: [1, .15, -.05], wo: 1.05 }, 'out']],
    clock_3: [[7, { h: [0, .46, -.02], hr: [.3, -.6, 0], c: [.45, -.4, 0], n: [-.45, .9, 0], R: [-.36, .70, -.44], L: [.24, 1.02, .42], r: [-.22, .1, -.30], l: [.2, .09, .32], W: [0, -.35, -.95], wo: 0 }, 'out'], [12, { h: [0, .78, .22], hr: [-.02, .3, 0], c: [-.1, .3, 0], n: [-.2, -.4, 0], R: [-.04, 1.18, .82], L: [.42, .95, -.05], r: [-.16, .2, -.20], l: [.18, .09, .34], rp: .8, W: [0, .35, .95], wo: .1 }, 'in'], [21, { h: [0, .92, .18], hr: [-.18, .5, 0], c: [-.32, .4, 0], n: [-.4, -.6, 0], R: [-.02, 1.88, .30], L: [.46, .9, -.1], r: [-.14, .36, .02], l: [.16, .16, .06], W: [0, 1, -.35], wo: .1 }, 'out']],
    clock_s: [[9, { h: [0, .66, -.16], hr: [-.12, -.35, 0], c: [-.25, -.25, 0], n: [-.05, .5, 0], R: [-.12, 1.86, -.16], L: [.10, 1.80, -.10], r: [-.22, .09, -.34], l: [.18, .30, .34], lp: -.4, W: [0, .55, -.85], wo: .7 }, 'out'], [20, { h: [0, .64, -.22], hr: [-.15, -.4, 0], c: [-.34, -.28, 0], n: [-.05, .6, 0], R: [-.12, 1.90, -.26], L: [.10, 1.84, -.20], r: [-.22, .09, -.36], l: [.18, .36, .36], lp: -.4, W: [0, .35, -.95], wo: 1.45 }, 'io'], [23, { h: [0, .50, .34], hr: [.45, .1, 0], c: [.55, .1, 0], n: [-.6, -.1, 0], R: [-.06, .92, .86], L: [.10, .96, .80], r: [-.2, .1, -.46], l: [.2, .09, .62], rp: .9, W: [0, -.10, 1], wo: 1.55 }, 'in'], [37, { h: [0, .48, .34], hr: [.45, .1, 0], c: [.6, .1, 0], n: [-.6, -.1, 0], R: [-.06, .84, .80], L: [.10, .88, .74], r: [-.2, .1, -.46], l: [.2, .09, .62], rp: .9, W: [0, -.24, 1], wo: 1.45 }, 'out']],
    clock_o: [[12, { h: [0, .60, -.16], hr: [.1, -.5, 0], c: [.1, -.5, 0], n: [.3, .7, 0], R: [-.34, 1.30, -.30], L: [-.02, 1.28, -.18], r: [-.24, .09, -.30], l: [.22, .09, .34], W: [-.3, .1, -1], wo: .5 }, 'out'], [24, { h: [0, .50, -.20], hr: [.2, -.6, 0], c: [.35, -.6, 0], n: [.2, .9, 0], R: [-.40, 1.02, -.36], L: [-.06, 1.02, -.24], r: [-.26, .09, -.34], l: [.24, .09, .36], W: [-.35, -.3, -.9], wo: .9 }, 'io'], [32, { h: [0, .66, -.18], hr: [-.1, -.4, 0], c: [-.2, -.3, 0], n: [0, .5, 0], R: [-.14, 1.74, -.18], L: [.10, 1.68, -.10], r: [-.22, .09, -.34], l: [.18, .2, .30], W: [0, .5, -.85], wo: 1 }, 'in'], [36, { h: [0, .50, .30], hr: [.45, .1, 0], c: [.55, .1, 0], n: [-.6, -.1, 0], R: [-.06, .92, .82], L: [.10, .96, .76], r: [-.2, .1, -.46], l: [.2, .09, .56], rp: .9, W: [0, -.12, 1], wo: 1.25 }, 'in'], [54, { h: [.04, .44, .30], hr: [.5, .2, .1], c: [.7, .2, .1], n: [-.3, -.1, 0], R: [-.06, .60, .74], L: [.14, .66, .66], r: [-.2, .1, -.42], l: [.2, .09, .56], rp: .9, W: [0, -.4, 1], wo: 1.1 }, 'out']],
    clock_r: [[4, { h: [0, .68, -.05], hr: [.2, 0, 0], c: [.4, 0, 0], n: [.3, 0, 0], R: [-.16, 1.50, .52], L: [.2, 1.3, .55], W: [0, 1, .2], wo: .4 }, 'out'], [8, { h: [0, .78, -.34], hr: [.75, 0, 0], c: [.55, 0, 0], n: [.1, 0, 0], R: [-.26, 1.18, .86], L: [.30, 1.10, .84], r: [-.16, .46, .62], l: [.18, .34, .54], rp: -.6, lp: -.5, W: [0, .25, 1], wo: .5 }, 'in'], [18, { h: [0, .78, -.36], hr: [.8, 0, 0], c: [.55, 0, 0], n: [.1, 0, 0], R: [-.26, 1.24, .88], L: [.30, 1.14, .84], r: [-.16, .50, .66], l: [.18, .30, .56], rp: -.6, lp: -.5, W: [0, .35, 1], wo: .5 }, 'io'], [22, { h: [0, .44, -.12], hr: [.35, -.3, 0], c: [.4, -.2, 0], n: [-.4, .4, 0], R: [-.52, .95, .30], L: [.36, .24, .36], r: [-.30, .09, -.30], l: [.28, .09, .34], W: [-.75, .3, .5], wo: .8 }, 'out']],
    clock_d: [[8, { h: [0, .50, -.10], hr: [.25, .8, 0], c: [.3, .6, 0], n: [-.3, -1.2, 0], R: [.34, .92, .22], L: [.44, 1.05, -.1], r: [-.2, .09, .34], l: [.2, .1, -.36], lp: .7, W: [.75, -.2, -.7], wo: .6 }, 'out'], [12, { h: [0, .60, .22], hr: [.5, -.2, 0], c: [.25, -.3, 0], n: [-.5, .3, 0], R: [-.66, 1.08, .52], L: [.38, 1.0, -.35], r: [-.16, .34, -.60], l: [.16, .12, .40], rp: 1.2, W: [-.75, 0, .7], wo: 1.15, rr: [0, 1.2, 0] }, 'in'], [20, { h: [0, .62, .10], hr: [.35, -.3, 0], c: [.2, -.4, 0], n: [-.3, .5, 0], R: [-.86, 1.12, .12], L: [.44, 1.0, -.25], r: [-.22, .26, -.44], l: [.18, .09, .34], rp: .9, W: [-1, .05, -.1], wo: 1.15, rr: [0, -6.283, 0] }, 'io'], [28, { h: [0, .52, -.12], hr: [.15, -.5, 0], c: [.15, -.5, 0], n: [-.1, .9, 0], R: [-.74, .98, -.22], L: [.36, 1.0, .35], r: [-.30, .09, -.30], l: [.28, .09, .34], W: [-.75, -.2, -.65], wo: .7, rr: [0, -6.283, 0] }, 'out']],
    clock_a: [[4, { h: [0, .74, 0], hr: [-.1, 0, 0], c: [-.2, 0, 0], n: [.1, 0, 0], R: [-.18, 1.80, .20], L: [.12, 1.70, .24], W: [0, .9, .2], wo: .5 }, 'out'], [7, { h: [0, .46, -.02], hr: [.4, 0, 0], c: [.6, 0, 0], n: [-.3, 0, 0], R: [-.16, .92, .26], L: [.12, .94, .28], r: [-.26, .09, -.2], l: [.24, .09, .2], W: [0, -1, 0], wo: .5 }, 'in'], [12, { h: [0, .40, .02], hr: [-.35, .55, 0], c: [.1, .35, 0], n: [.2, -.8, 0], R: [-.58, .86, -.46], L: [.50, .62, .18], r: [-.10, .10, .82], l: [.26, .10, -.20], rp: -.6, lp: .9, W: [-.35, -.30, -.9], wo: 1.0 }, 'in'], [24, { h: [0, .42, .02], hr: [-.3, .55, 0], c: [.1, .35, 0], n: [.2, -.8, 0], R: [-.62, .92, -.40], L: [.50, .66, .18], r: [-.10, .10, .78], l: [.26, .10, -.20], rp: -.6, lp: .9, W: [-.5, -.25, -.85], wo: 1.0 }, 'io']],
    clock_j: [[5, { h: [0, .90, 0], hr: [.1, -.4, 0], c: [.15, -.3, 0], n: [0, .6, 0], R: [-.24, 1.30, -.10], L: [.40, 1.50, .1], r: [-.14, .55, -.1], l: [.14, .62, .2], W: [0, -.25, -1], wo: .3 }, 'out'], [10, { h: [0, .92, -.05], hr: [-.1, .1, 0], c: [.1, .1, 0], n: [.1, 0, 0], R: [-.14, 1.12, .42], L: [.46, 1.55, -.05], r: [-.16, .66, -.25], l: [.16, .74, -.05], W: [0, -.45, .9], wo: .75 }, 'in'], [17, { h: [0, .92, -.10], hr: [-.3, .2, 0], c: [0, .1, 0], n: [.1, 0, 0], R: [-.12, 1.36, .46], L: [.48, 1.45, -.15], r: [-.16, .60, .36], l: [.16, .66, .22], W: [0, .45, .9], wo: .75 }, 'out'], [23, { h: [0, .92, .02], hr: [.1, -.3, 0], c: [.25, -.3, 0], n: [-.1, .5, 0], R: [-.22, .96, .02], L: [.40, 1.5, .25], r: [-.16, .60, -.20], l: [.16, .7, .05], W: [0, -1, -.25], wo: .75 }, 'in'], [30, { h: [0, .92, .06], hr: [.35, -.5, 0], c: [.3, -.4, 0], n: [-.3, .9, 0], R: [-.34, 1.18, -.38], L: [.36, 1.35, .4], r: [-.16, .55, -.50], l: [.16, .7, -.1], rp: .8, W: [-.1, .15, -1], wo: .75 }, 'out']],
    // ค้างกลางอากาศในท่าวิ่งค้าง แล้วทิ้งตัวเอาเข็มปักลง
    clock_v: [[6, { h: [0, .92, 0], hr: [.1, -.5, 0], c: [-.05, -.4, 0], n: [-.05, .8, 0], R: [-.52, 1.72, .10], L: [.48, .98, .38], r: [-.14, .34, -.46], l: [.16, .62, .42], rp: 1.0, lp: -.2, W: [-.3, 1, .1], wo: .3 }, 'out'], [17, { h: [0, .94, 0], hr: [.1, -.5, 0], c: [-.05, -.4, 0], n: [-.05, .8, 0], R: [-.52, 1.76, .10], L: [.48, 1.0, .38], r: [-.14, .34, -.46], l: [.16, .62, .42], rp: 1.0, lp: -.2, W: [-.3, 1, .1], wo: .3 }, 'io'], [22, { h: [0, .98, -.05], hr: [.35, 0, 0], c: [.35, 0, 0], n: [.1, 0, 0], R: [-.05, 1.22, .34], L: [.08, 1.30, .32], r: [-.15, .86, -.40], l: [.15, .98, -.18], rp: 1, lp: 1, W: [0, -1, .02], wo: 1.25 }, 'in']],
    clock_p: [[3, { h: [0, .64, 0], hr: [0, .1, 0], c: [.12, .05, 0], n: [.05, -.1, 0], R: [-.10, 1.02, .52], L: [.14, 1.06, .50], W: [0, 1, .2], wo: 0 }, 'out'], [17, { h: [0, .64, 0], hr: [0, .1, 0], c: [.12, .05, 0], n: [.05, -.1, 0], R: [-.10, 1.02, .58], L: [.14, 1.06, .56], W: [0, 1, .2], wo: 0 }, 'io'], [28, { h: [0, .60, .06], hr: [.2, .1, 0], c: [.45, .1, 0], n: [.2, 0, 0], R: [-.30, .90, .32], L: [.36, .82, .32], W: [-.1, -1, .2], wo: 0 }, 'io']],
    clock_q: [[3, { h: [0, .64, -.06], hr: [0, .5, 0], c: [.05, .6, 0], n: [0, -1.0, 0], R: [-.12, .98, .46], L: [.78, 1.36, -.22], ls: 1.4, W: [0, 1, .15], wo: 0 }, 'out'], [6, { h: [0, .66, .12], hr: [.05, -.35, 0], c: [.12, -.45, 0], n: [0, .7, 0], R: [-.16, .98, .60], L: [.06, 1.36, .58], ls: 1.5, l: [.2, .09, .42], r: [-.18, .09, -.24], W: [0, 1, .15], wo: 0 }, 'in'], [16, { h: [0, .72, .06], hr: [-.05, -.1, 0], c: [-.2, 0, 0], n: [-.2, 0, 0], R: [-.44, 1.16, .52], L: [.62, 1.42, .30], ls: 1.3, l: [.24, .09, .36], r: [-.22, .09, -.22], W: [-.25, 1, .1], wo: 0 }, 'out']],
    clock_k: [[3, { h: [0, .64, -.04], hr: [0, -.35, 0], c: [.06, -.25, 0], n: [.12, .5, 0], R: [-.06, .96, .44], L: [.30, .95, -.18], r: [-.21, .09, -.24], l: [.20, .09, .28], W: [0, 1, .03], wo: 1.1 }, 'out'], [14, { h: [0, .62, -.06], hr: [0, -.4, 0], c: [.06, -.25, 0], n: [.12, .55, 0], R: [-.06, .98, .46], L: [.30, .95, -.18], r: [-.21, .09, -.24], l: [.20, .09, .28], W: [0, 1, .03], wo: 1.15 }, 'io'], [28, { h: [0, .60, .08], hr: [.2, .2, 0], c: [.45, .2, 0], n: [.1, -.1, 0], R: [-.24, .92, .44], L: [.36, .85, .2], W: [.1, -.6, .8], wo: .3 }, 'io']],
    clock_l: [[3, { h: [0, .58, -.16], hr: [0, -.85, 0], c: [.05, -.5, 0], n: [0, 1.3, 0], R: [-.40, 1.18, -.30], L: [.10, 1.30, .50], W: [.18, .02, 1], wo: .8 }, 'out'], [7, { h: [0, .52, .42], hr: [.25, .35, 0], c: [.15, .4, 0], n: [-.3, -.7, 0], R: [0, 1.20, 1.10], L: [.46, 1.35, -.50], r: [-.17, .12, -.56], l: [.17, .09, .72], rp: 1, W: [0, .02, 1], wo: 1.1 }, 'in'], [17, { h: [0, .54, .40], hr: [.22, .4, 0], c: [.15, .45, 0], n: [-.3, -.8, 0], R: [0, 1.18, 1.02], L: [.46, 1.40, -.45], r: [-.17, .12, -.56], l: [.17, .09, .72], rp: 1, W: [0, .02, 1], wo: 1.05 }, 'out']],
    clock_u: [[10, { h: [0, .56, 0], hr: [.1, -.2, 0], c: [.35, -.1, 0], n: [.25, .2, 0], R: [-.12, .92, .40], L: [.10, .86, .44], W: [0, 1, .1], wo: 0 }, 'out'], [16, { h: [0, .54, 0], hr: [.1, -.3, 0], c: [.38, -.2, 0], n: [.25, .3, 0], R: [-.12, .92, .40], L: [.16, .76, .40], W: [0, 1, .1], wo: 0 }, 'io'], [22, { h: [0, .52, 0], hr: [.1, -.2, 0], c: [.42, -.1, 0], n: [.25, .2, 0], R: [-.12, .88, .40], L: [.06, .92, .46], W: [0, 1, .1], wo: 0 }, 'io'], [28, { h: [0, .86, 0], hr: [-.08, .15, 0], c: [-.28, .1, 0], n: [-.4, -.2, 0], R: [-.10, 1.96, .10], L: [.74, 1.30, .16], r: [-.24, .09, -.12], l: [.25, .09, .12], W: [0, 1, 0], wo: 1.25 }, 'in'], [40, { h: [0, .80, 0], hr: [-.08, .15, 0], c: [-.28, .1, 0], n: [-.4, -.2, 0], R: [-.10, 1.92, .10], L: [.72, 1.24, .16], r: [-.24, .09, -.12], l: [.25, .09, .12], W: [0, 1, 0], wo: 1.15 }, 'out']],
  },
};

/* ---------- รูปทรง: นาฬิกาพกยักษ์ ถือที่หัวไขลาน เข็มยาว (กระดูก 16) ยืดออกเป็นคมดาบ ---------- */
const MID = .38, RAD = .275;
function gear(b, { ball, tube }) {
  const B = { bone: 15 }, hoop = (r, t, at, rot, c, seg = 28) => b.add(new T.TorusGeometry(r, t, 8, seg), c, { ...B, at, rot }), disc = (r, h, z, c) => b.add(new T.CylinderGeometry(r, r, h, 32), c, { ...B, at: [0, MID, z], rot: [Math.PI / 2, 0, 0] });
  hoop(.060, .017, [0, .0, 0], [0, 0, 0], '#c98d2b', 16); b.add(tube, '#f2c14a', { ...B, at: [0, .078, 0], scale: [.045, .05, .045] }); for (let i = 0; i < 8; i++) b.add(new T.BoxGeometry(.014, .05, .014), '#a86f1c', { ...B, at: [Math.cos(i * .785) * .046, .078, Math.sin(i * .785) * .046] });
  disc(RAD, .105, 0, '#c98d2b'); hoop(RAD, .040, [0, MID, 0], [0, 0, 0], '#f2c14a', 32); hoop(RAD - .035, .016, [0, MID, .055], [0, 0, 0], '#8a5a14', 30); hoop(RAD - .035, .016, [0, MID, -.055], [0, 0, 0], '#8a5a14', 30);
  for (const s of [-1, 1]) {
    disc(RAD - .045, .012, s * .056, '#fff2c4'); hoop(.150, .006, [0, MID, s * .062], [0, 0, 0], '#1c2f78', 26);
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832, big = i % 3 === 0, l = big ? .058 : .034; b.add(new T.BoxGeometry(big ? .026 : .013, l, .010), '#1c2f78', { ...B, at: [Math.sin(a) * (.213 - l / 2), MID + Math.cos(a) * (.213 - l / 2), s * .064], rot: [0, 0, -a] }); }
    // เข็มสั้นชี้ 12 เสมอ (ทางหัวไขลาน) เข็มยาวเดินมาทับเมื่อไรคือย้อนได้
    b.add(new T.BoxGeometry(.030, .115, .012), '#1c2f78', { ...B, at: [0, MID - .055, s * .068] }); b.add(ball, '#1c2f78', { ...B, at: [0, MID - .125, s * .068], scale: [.028, .034, .010] });
  }
  // เข็มยาวทรงใบโพธิ์ ยาว 1 หน่วยตามแกน y
  const H = { bone: 16 }, blade = (pts, z, c) => { const g = new T.ExtrudeGeometry(new T.Shape(pts.map(p => new T.Vector2(...p))), { depth: .02, bevelEnabled: false }); g.translate(0, 0, z); b.add(g, c, H); };
  const S = [[-.020, -.14], [.020, -.14], [.034, .0], [.022, .30], [.030, .56], [.092, .70], [.062, .82], [.0, 1.0], [-.062, .82], [-.092, .70], [-.030, .56], [-.022, .30], [-.034, .0]], I = [[-.007, .10], [.007, .10], [.012, .56], [.050, .70], [.032, .80], [0, .92], [-.032, .80], [-.050, .70], [-.012, .56]];
  blade(S, .066, '#2a47a8'); blade(S, -.086, '#2a47a8'); blade(I, .080, '#ffe69a'); blade(I, -.100, '#ffe69a'); b.add(ball, '#f2c14a', { ...H, scale: [.042, .042, .110] });
}
const m1 = new T.Matrix4(), m2 = new T.Matrix4(), vN = new V3(), vX = new V3(), vC = new V3();
function weapon(a, { P, M, g, d, k }) {
  // หน้าปัดหันหากล้องเสมอ (หมุนรอบก้าน) จะได้อ่านเข็มออกทุกมุม
  vC.copy(g).addScaledVector(d, MID); vN.copy(look.cam ? look.cam.position : vC).sub(vC); vN.addScaledVector(d, -vN.dot(d)); if (vN.lengthSq() < 1e-4) vN.set(0, 0, 1).addScaledVector(d, -d.z); vN.normalize(); vX.crossVectors(d, vN);
  M[15].makeBasis(vX, d, vN).setPosition(g);
  const o = Math.max(0, P[35]), s = Math.max(0, (k?.s ?? 0)) / FULL, e = Math.min(1, o * 1.6), home = Math.PI + s * TAU, ang = home + (Math.round(home / TAU) * TAU - home) * e, len = .205 + Math.max(0, o - .05) * .98;
  a.hand_ = ang; m1.makeTranslation(0, MID, 0); m2.makeRotationZ(-ang); M[16].copy(M[15]).multiply(m1).multiply(m2).multiply(m1.makeScale(1 + o * .55, len, 1));
  a.mid = (a.mid || new V3()).copy(vC);
}

/* ---------- ของในสนาม: ตัวอดีต รอยเท้า หน้าปัดบอกลาน และช่องที่ท่ากำลังจะเกิดซ้ำ ---------- */
const hist = [[], [], [], []]; // ท่าทางย้อนหลังของแต่ละคน ใช้วาดเท่านั้น กติกาไม่ได้อ่าน
let dialTex = null;
function dial() { // หน้าปัดเลขโรมัน วาดครั้งเดียว: แดง = เส้นและเลข เขียว = วงพื้น
  if (dialTex) return dialTex; const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 512, 512); g.translate(256, 256);
  const ring = (r, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); }; ring(206, 88, '#0f0'); ring(250, 6, '#ff0'); ring(160, 5, '#ff0'); ring(150, 2, '#f00');
  for (let i = 0; i < 60; i++) { g.save(); g.rotate(i / 60 * TAU); g.fillStyle = '#ff0'; g.fillRect(-(i % 5 ? 1.5 : 4), -246, i % 5 ? 3 : 8, i % 5 ? 9 : 16); g.restore(); }
  const N = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'], W = { I: 13, V: 27, X: 27 }; g.lineCap = 'butt';
  N.forEach((t, i) => { g.save(); g.rotate(i / 12 * TAU); g.translate(0, -196); const k = t.length > 3 ? .78 : 1; g.scale(k, 1); let x = -[...t].reduce((s, q) => s + W[q], 0) / 2; g.strokeStyle = '#ff0'; for (const q of t) { const w = W[q] - 5; const L = (a, b, c, d, lw) => { g.lineWidth = lw; g.beginPath(); g.moveTo(x + a, b); g.lineTo(x + c, d); g.stroke(); }; if (q === 'I') L(w / 2, -25, w / 2, 25, 6); if (q === 'V') { L(1, -25, w / 2, 25, 7); L(w - 1, -25, w / 2, 25, 3.5); } if (q === 'X') { L(1, -25, w - 1, 25, 7); L(w - 1, -25, 1, 25, 3.5); } L(-1, -25, w + 1, -25, 3); if (q !== 'V') L(-1, 25, w + 1, 25, 3); x += W[q]; } g.restore(); });
  dialTex = new T.CanvasTexture(c); dialTex.anisotropy = 4; return dialTex;
}
// ตัวอดีต: ลายแกะโลหะ ลานเต็ม = เนื้อทองทึบขีดเส้นกรมท่า ลานไม่เต็ม = เหลือแต่เส้นบางๆ
const ETCH = `precision highp float; uniform float uInk, uFade, uTime; uniform vec2 uRes; uniform vec3 uGlow; varying vec3 vN, vC, vW;
void main(){ vec2 g = gl_FragCoord.xy / uRes.y; float l = dot(normalize(vN), vec3(.4364, .7928, .4256)) * .5 + .5, full = step(.5, uGlow.x);
  #ifdef OUTLINE
    if (full < .5 && fract((g.x + g.y) * 60. - uTime * .6) > .5) discard; if (uFade < .99 && fract(g.y * 90.) > uFade) discard; gl_FragColor = vec4(abs(uInk) > .5 ? vec3(step(0., uInk)) : mix(vec3(.11, .18, .47), vec3(1., .80, .32), full), 1.); return;
  #endif
  if (uFade < .99 && fract(g.y * 90.) > uFade) discard;
  float a = abs(fract((g.x * .8 + g.y) * 92.) - .5) * 2., b = abs(fract((g.x * .8 - g.y) * 92.) - .5) * 2., lum = dot(vC, vec3(.3, .59, .11)), v = clamp(l * .75 + lum * .45 - .12, 0., 1.);
  float ln = max(step(a, 1. - v * 1.05), step(b, .55 - v * .9)); if (full < .5 && ln < .5) discard; if (abs(uInk) > .5) discard;
  vec3 c = mix(vec3(.95, .72, .25), vec3(1., .93, .70), step(.62, v)); c = mix(c, vec3(.10, .17, .46), ln); if (full > .5) c += vec3(.25, .18, .05) * smoothstep(.9, 1., sin(vW.y * 5. - uTime * 6.)); gl_FragColor = vec4(c, 1.); }`;
function mould(scene, src) { const G = new src.constructor(scene, src.parts[2].geometry); for (const p of G.parts) { const m = p.material; p.material = new T.ShaderMaterial({ vertexShader: m.vertexShader, fragmentShader: ETCH, uniforms: G.u, defines: m.defines, side: m.side }); } G.kind = 'clock'; G.k = { s: 0 }; return G; }
const STRIP = `varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`, PTS = 36;

function field({ i, scene, add, PLAIN }) {
  const flat = (s, fs, order = 1) => { const m = add(new T.PlaneGeometry(s, s).rotateX(-Math.PI / 2), PLAIN, `uniform sampler2D uT; uniform vec3 uA; varying vec2 vU; ${fs}`); m.material.uniforms.uT = { value: dial() }; m.renderOrder = order; return m; };
  // ใต้เท้าตัวอดีต: เข็มเดินครบรอบ = ลานเต็ม
  const HAND = `float hnd(vec2 p, float a, float L, float w){ vec2 d = vec2(sin(a), cos(a)); float y = dot(p, d), x = abs(dot(p, vec2(d.y, -d.x))); float k = w * (.55 + 1.5 * smoothstep(L * .45, L * .7, y) * smoothstep(L, L * .7, y)); return step(-.12, y) * step(y, L) * step(x, k * step(y, L) * (1. - smoothstep(L * .75, L, y))); }`;
  const base = flat(2.3, `${HAND} void main(){ if (abs(uInk) > .5) discard; vec2 p = vU * 2. - 1.; float r = length(p); if (r > .99) discard; vec4 q = texture2D(uT, vU); float on = uA.x, a = atan(p.x, p.y) / 6.28318 + .5; float go = step(fract(a + .5), uK);
    float h = max(hnd(p, uK * 6.28318, .60, .055), hnd(p, 0., .40, .06)); vec3 gold = mix(vec3(.72, .55, .24), vec3(1., .82, .36), on), c = mix(vec3(.09, .14, .36), gold, q.r); c = mix(c, vec3(.24, .36, .80), (1. - q.r) * go * .75 * q.g); float k = q.g * mix(.55, .92, on); k = max(k, q.r * mix(.7, 1., on));
    c = mix(c, vec3(1., .95, .75), h); k = max(k, h * .95); k = max(k, step(r, .58) * mix(.10, .30, on)); if (uA.y > .0) { float n = 10., w = abs(fract(a * n + uTime * .2) - .5); k = max(k, step(.93 - .07 * step(.25, w), r) * .95); c = mix(c, vec3(1., .35, .22), step(.90, r) * step(a, uA.y)); } if (k < .02) discard; gl_FragColor = vec4(c, k * uB_); }`.replace('uB_', 'uA.z'));
  // รอยเท้า: ขีดนาทีเรียงกัน ไหลย้อนไปหาตัวอดีต
  const g = new T.BufferGeometry(), ix = [], uv = new Float32Array(PTS * 4), ps = new Float32Array(PTS * 6); for (let n = 0; n < PTS - 1; n++) ix.push(n * 2, n * 2 + 1, n * 2 + 2, n * 2 + 1, n * 2 + 3, n * 2 + 2);
  g.setIndex(ix); g.setAttribute('position', new T.BufferAttribute(ps, 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('uv', new T.BufferAttribute(uv, 2).setUsage(T.DynamicDrawUsage));
  const road = add(g, STRIP, `varying vec2 vU; uniform vec3 uA; void main(){ if (abs(uInk) > .5) discard; float x = vU.x, y = vU.y, f = fract(x * 3.2 + uTime * 1.6 * uA.x), big = step(mod(floor(x * 3.2 + uTime * 1.6 * uA.x), 4.), .5), e = fwidth(y) * 1.2;
    float tk = step(abs(f - .5), .5 * mix(.30, .55, big)) * smoothstep(mix(.42, .80, big) + e, mix(.42, .80, big), abs(y)), rail = smoothstep(.05 + e, .05, abs(abs(y) - .93)); float k = max(tk, rail); vec3 c = mix(vec3(.11, .18, .47), vec3(1., .80, .30), max(tk * big, rail) * uA.x); if (uA.x > .5 && k < .02) { c = vec3(.11, .18, .47); k = .22; } if (k < .02) discard; gl_FragColor = vec4(c, k * mix(.30, .95, uA.x) * smoothstep(.0, .5, x) ); }`); road.renderOrder = 1;
  // ช่องที่ท่ากำลังจะเกิดซ้ำ: แถบเข็มยาว หรือวงกลม เนื้อเต็มเมื่อไรคือฟัน
  const lanes = [0, 1, 2, 3, 4, 5].map(() => { const m = add(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), PLAIN, `varying vec2 vU; uniform vec3 uA; void main(){ if (abs(uInk) > .5) discard; vec2 p = vec2((vU.x - .5) * uA.x * 2., (1. - vU.y) * uA.y); float hot = step(.74, uK), k, y = p.y / uA.y, e = fwidth(p.x) * 1.4; vec3 c;
      if (uA.z > .5) { vec2 q = vU * 2. - 1.; float r = length(q), a = atan(q.x, q.y) / 6.28318 + .5; if (r > 1.) discard; float ed = smoothstep(.05 + fwidth(r), .05, abs(r - .93)); k = max(ed, step(a, uK) * step(.3, fract(r * 11.)) * .62 * step(r, .9)); k = max(k, .42); }
      else { float w = uA.x * (.40 + .60 * smoothstep(.40, .72, y) * smoothstep(1.0, .74, y) + .0) * (1. - smoothstep(.76, 1., y) * .9), d = abs(p.x) - w; k = smoothstep(.045 + e, .045, abs(d + .045)); k = max(k, step(d, 0.) * step(y, uK * 1.02) * step(.3, fract((p.x + p.y) * 7.)) * .85); k = max(k, step(d, 0.) * .42); }
      c = mix(vec3(.12, .20, .55), mix(vec3(1., .80, .30), vec3(1., .36, .20), hot * step(.5, fract(uTime * 9.))), smoothstep(.43, .60, k)); gl_FragColor = vec4(c, k * uB_); }`.replace('uB_', '.95')); m.renderOrder = 1; return m; });
  // อัลติ: หน้าปัดยักษ์เต็มลาน เข็มเดินหนึ่งรอบ = หมดเวลา
  const big = flat(2, `${HAND} void main(){ if (abs(uInk) > .5) discard; vec2 p = vU * 2. - 1.; float r = length(p); if (r > .995) discard; vec4 q = texture2D(uT, vU); float h = max(hnd(p, (1. - uK) * 6.28318, .60, .030), hnd(p, floor((1. - uK) * 12.) / 12. * 6.28318 * .5, .40, .034)), sw = step(.0, 1.), a = fract(atan(p.x, p.y) / 6.28318 + 1.), left = step(1. - uK, a);
    vec3 c = mix(vec3(.10, .16, .42), vec3(1., .82, .36), q.r); float k = max(q.g * .62, q.r * .95) * mix(.35, 1., left); k = max(k, h * .95); c = mix(c, vec3(1., .93, .66), h); k = max(k, step(r, .60) * step(.75, fract(r * 13.)) * .22 * left); if (k < .02) discard; gl_FragColor = vec4(c, k * uA.x); }`);
  const men = [], hide = () => { for (const m of [base, road, big, ...lanes]) m.visible = false; for (const G of men) G.show(false); }; let act = null;
  return {
    hide, update(f, seen, { w, R, i }) {
      look.i = i; const k = f.k, src = look.acts?.[i]; if (!k || f.out || !src || src.kind !== 'clock') { hide(); return; }
      if (w.phase === 'over') { // ฉลองชนะ: ตัวอดีตทำตามช้าไปหนึ่งจังหวะ
        hide(); const H = hist[i], h = H[H.length - 46]; if (f.st !== 'win' || f.t < 50 || !h) return; const G = men[0] ||= mould(scene, src); if (G.parts[2].geometry !== src.parts[2].geometry) G.wear(src.parts[2].geometry, 'clock'); G.pose.set(h.p); G.wob.set(0, 0); G.squash = 0; const e = w.R - .8, x = seen.x - Math.cos(f.face) * 1.15, z = seen.z + Math.sin(f.face) * 1.15, l = Math.hypot(x, z), c = l > e ? e / l : 1; G.at.set(x * c, 0, z * c); G.face = f.face; G.k = { s: FULL }; G.solve(G.pose); G.show(true, false); G.u.uGlow.value.setRGB(1, 0, 0); G.u.uFade.value = Math.min(1, (f.t - 50) / 20); return;
      }
      const full = k.s >= FULL, trip = f.st === 'atk' && f.move === 'clock_r', p = ghost(f), far = Math.hypot(p[0] - seen.x, p[1] - seen.z), H = hist[i];
      if (trip && f.t <= 5 && k.px.length > 2 || trip && !H.trip) { const n = k.px.length; H.trip = [.06, .34, .62, .88].map(v => { const a = v * (n - 1), j = Math.min(n - 2, Math.floor(a)), r = a - j; return n < 2 ? null : { v, x: k.px[j] + (k.px[j + 1] - k.px[j]) * r, z: k.pz[j] + (k.pz[j + 1] - k.pz[j]) * r, h: H[Math.max(0, H.length - 1 - f.t - Math.round((1 - v) * (n - 1) * 6))] }; }); } else if (!trip) H.trip = null;
      if (trip) for (let n = 0; n < 4; n++) { // ย้อนรอย: ตัวเองทุกจังหวะที่ผ่านมายืนเรียงตามทาง แล้วถูกกวาดกลับเข้าตัว
        const q = H.trip?.[n], U = Math.max(0, (f.t - 5) / 14), G = men[n] ||= mould(scene, src), on = q?.h && 1 - U > q.v + .04; G.show(!!on, false); if (!on) continue; if (G.parts[2].geometry !== src.parts[2].geometry) G.wear(src.parts[2].geometry, 'clock');
        G.pose.set(q.h.p); G.wob.set(0, 0); G.squash = 0; G.at.set(q.x, q.h.y, q.z); G.face = q.h.f; G.k = k; G.solve(G.pose); G.u.uGlow.value.setRGB(1, 0, 0); G.u.uFade.value = 1;
      } else if (men[3]) men[3].show(false);
      const spots = trip ? null : k.u > 0 ? [[PAST / 3, .34], [PAST * 2 / 3, .67], [PAST, 1]] : [[PAST, 1]];
      if (spots) for (let n = 0; n < 3; n++) {
        let G = men[n]; const s = spots[n], q = s && (n === spots.length - 1 ? p : past(f, s[0])), d = q ? Math.hypot(q[0] - seen.x, q[1] - seen.z) : 0, last = n === spots.length - 1, hot = last && H.hot > 0, on = !!s && (d > .75 || hot || (k.pin > 0 && d > .5)); if (!on) { G?.show(false); continue; }
        G ||= men[n] = mould(scene, src); if (G.parts[2].geometry !== src.parts[2].geometry) G.wear(src.parts[2].geometry, 'clock');
        const h = k.pin > 0 && n === spots.length - 1 ? H.pin || H[0] : H[Math.max(0, H.length - 1 - s[0])]; G.pose.set(h ? h.p : src.pose); G.wob.set(0, 0); G.squash = 0; G.at.set(q[0], h ? h.y : 0, q[1]); G.face = h ? h.f : f.face; if (hot && H.due[4] === 3) { const u = Math.min(1, Math.max(0, (LATE - H.due[0]) / 14)), sx = Math.sin(H.due[3]), cx = Math.cos(H.due[3]), C = look.cam?.position, g = C && (C.x - H.due[1]) * cx - (C.z - H.due[2]) * sx < 0 ? -1 : 1; G.at.set(H.due[1] + (sx * .12 + cx * g * .72) * u, 0, H.due[2] + (cx * .12 - sx * g * .72) * u); G.face = H.due[3] - g * .38 * u; G.from.set(src.from); G.fistAt(vC, 'clock_1', Math.max(0, MV.clock_1.from - H.due[0])); G.pose.set(G.scratch); } // โดนขัด: อดีตก้าวออกมาข้างตัว (ฝั่งกล้อง) แล้วฟันต่อให้จบ
        if (hot && H.due[4] === 0) { G.at.set(H.due[1], 0, H.due[2]); G.face = H.due[3]; G.from.set(src.from); G.fistAt(vC, 'clock_s', MV.clock_s.from - H.due[0]); G.pose.set(G.scratch); } // กำลังจะฟันซ้ำ: เห็นอดีตง้างอยู่ตรงจุดนั้นเลย
        G.k = k; G.solve(G.pose); G.show(true, false);
        G.u.uGlow.value.setRGB(full || k.u > 0 ? 1 : 0, 0, 0); G.u.uFade.value = hot ? 1 : Math.min(1, (d - .4) / .7) * (full || k.u > 0 ? 1 : .8); if (hot) G.u.uGlow.value.setRGB(1, 0, 0);
      }
      const show = !trip && far > .75; base.visible = show || (trip && k.px.length > 1); base.position.set(p[0], .04 + i * .004, p[1]); base.u.uK.value = Math.max(0, k.s) / FULL; base.u.uA.value.set(full || trip ? 1 : 0, k.pin / PINNED, Math.min(1, (far - .5) * 2)); base.rotation.y = 0;
      const n = k.px.length; road.visible = n > 1 && far > .9 || trip; if (road.visible) { let x = 0; const U = trip ? Math.max(0, (f.t - 5) / 14) : 0, last = Math.max(1, Math.ceil((1 - U) * (n - 1))), L = []; for (let j = 0; j <= last && j < n; j++) L.push([k.px[j], k.pz[j]]); L.push([seen.x, seen.z]); if (k.pin <= 0 && L.length > 2) L[0] = p;
        for (let j = 0; j < PTS; j++) { const q = L[Math.min(j, L.length - 1)], a = L[Math.max(0, Math.min(j, L.length - 1) - 1)], b = L[Math.min(L.length - 1, j + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; if (j && j < L.length) x += Math.hypot(q[0] - a[0], q[1] - a[1]); const W = l > .02 ? .20 : 0; for (const s of [0, 1]) { const o = (j * 2 + s) * 3, e = s ? 1 : -1; ps[o] = q[0] - dz / l * W * e; ps[o + 1] = .034 + i * .004; ps[o + 2] = q[1] + dx / l * W * e; uv[(j * 2 + s) * 2] = x; uv[(j * 2 + s) * 2 + 1] = e; } }
        g.attributes.position.needsUpdate = g.attributes.uv.needsUpdate = true; road.u.uA.value.set(full || trip ? 1 : 0, 0, 0); }
      lanes.forEach((m, j) => { const e = k.e.slice().sort((a, b) => a[0] - b[0])[j]; m.visible = !!e && !trip && e[0] < 62; if (!m.visible) return; const z = zoneOf(e), r = z.r; m.scale.set(r ? r * 2 : z.side * 2, 1, r ? r * 2 : z.reach); const s = Math.sin(e[3]), c = Math.cos(e[3]); m.rotation.y = e[3]; m.position.set(e[1] + (r ? 0 : s * z.reach / 2), .046 + j * .002, e[2] + (r ? 0 : c * z.reach / 2)); m.u.uA.value.set(z.side || 1, z.reach || 1, r ? 1 : 0); m.u.uK.value = 1 - e[0] / 62; });
      big.visible = k.u > 0; if (big.visible) { big.position.set(0, .03, 0); big.scale.setScalar(R); big.u.uK.value = k.u / RUSH; big.u.uA.value.x = Math.min(1, (RUSH - k.u) / 12, k.u / 20) * .8; }
    },
  };
}

export default {
  id: 'clock', portrait: 0, colors: [GOLD, NAVY, CREAM], dark: DEEP, trail: { width: .16, kind: 0 }, reach: 1.32, poses, gear, weapon, field,
  particles: {
    // หน้าปัด: แถบกรมท่า ขีดชั่วโมงสีทอง เข็มหมุนไล่ แล้วขาดเป็นท่อนตามเข็ม
    clock_dial: `float w = fract(an / 6.28318 + s), gone = step(smoothstep(.35, 1., t), w); float o = sm(r - .98) * sm(.80 - r); float tk = abs(fract(an / 6.28318 * 12.) - .5), lg = step(mod(floor(an / 6.28318 * 12. + .001), 3.), .5); float tick = step(.5 - mix(.05, .10, lg), tk) * step(mix(.86, .82, lg), r) * step(r, .95);
      float ed = sm(min(abs(r - .965), abs(r - .815)) - .014), ha = an - t * 9. - s, hx = r * cos(ha), hy = abs(r * sin(ha)), hand = step(0., hx) * step(hx, .66) * sm(hy - .05 * (1. - hx)); a = max(o, hand) * gone; c = mix(vB, vA, max(max(tick, ed), hand)); c = mix(c, vec3(1., .98, .86), hand * .6);`,
    // เส้นกวาด: ร่องลายแกะซ้อนกัน หนาที่คมเข็มแล้วบางไปทางหาง (s ลบ = กวาดกลับทิศ)
    clock_arc: `float g = s < 0. ? -1. : 1., q = mod(g * (an - g * abs(s)) + 12.56637, 6.28318); q = mod(g * an + abs(s) + 12.56637, 6.28318); float L = 3.7 * (1. - pow(1. - min(1., t / .42), 3.)), Z = 3.7 * smoothstep(.22, 1., t), u = (q - Z) / max(.001, L - Z);
      float e = abs(fract(r * 8.) - .5) * 2., in_ = step(0., u) * step(u, 1.) * sm(r - .97) * sm(.30 - r); float ln = step(e, mix(.10, .86, u * u)); a = in_ * max(ln, smoothstep(.93, .95, u)); c = mix(vB, vA, step(.5, fract(r * 4.))); c = mix(c, vec3(1., .98, .86), step(.90, u)); a = max(a, in_ * sm(abs(r - .945) - .022)); if (abs(r - .945) < .022 && u < .9) c = vA;`,
    clock_gear: `float n = 9., q = abs(fract(an / 6.28318 * n) - .5) * 2., R = mix(.66, .95, smoothstep(.42, .58, q)); a = sm(r - R) * sm(.24 - r); c = mix(vB, vA, sm(r - R + .13) * sm(.36 - r)); if (abs(r - .52) < .05) c = vB; a *= step(t, .999);`,
    clock_coil: `float y = p.y * 5.5, d = abs(p.x - .62 * sin(y * 3.14159)) * .55; a = sm(d - .13) * step(abs(p.y), .92); c = mix(vB, vA, sm(d - .06)); a = max(a, sm(max(abs(p.x) - .7, abs(abs(p.y) - .92) - .05)));`,
    clock_num: `float y = p.y, x = p.x, d; float k_ = floor(mod(s, 3.)); if (k_ < .5) d = abs(x) - .13; else if (k_ < 1.5) d = min(abs(x + .5 - (.85 - y) * .29) - .15, abs(x - .5 + (.85 - y) * .29) - .08); else d = min(abs(x - y * .55) - .08, abs(x + y * .55) - .15);
      float ser = max(abs(abs(y) - .82) - .07, abs(x) - (k_ < .5 ? .32 : .72)); if (k_ > .5 && k_ < 1.5 && y < 0.) ser = 1.; d = min(max(d, abs(y) - .85), ser); a = sm(d - .10) * (1. - smoothstep(.7, 1., t)); c = mix(vB, vA, sm(d));`,
  },
  hitFx(fx, e, { p, d, S, lv }) {
    X.dial(fx, p, S * .45, S * (.80 + lv * .12), .20 + lv * .04, { z: lv > 1 ? 1.5 : 8.4 }); X.gears(fx, p, d, [0, 1, 4, 8, 11][lv]); if (lv > 1) X.nums(fx, p, lv > 2 ? 7 : 3, .8 + lv * .2);
    if (lv > 2) { X.dial(fx, p, S * .3, S * 1.7, .34, { t: -.05, z: 1.2 }); X.floor(fx, e.x, e.z, .5, 3.1, .6); }
  },
  swing(V, e, m) {
    const id = e.move; if (id === 'clock_s') { snd.gear(V.snd, 6); return true; } if (id === 'clock_o') { snd.gear(V.snd, 12); V.tag({ x: V.w.f[e.id].x, y: 1.3, z: V.w.f[e.id].z }, 'เข็มฝืด!', e.id ? 1 : 0); return true; } if (id === 'clock_u') { snd.gear(V.snd, 9); return true; } if (id === 'clock_r') return true; if (id === 'clock_v') { snd.tick(V.snd, true); snd.tick(V.snd, false, .4); return true; } if (id === 'clock_p' || id === 'clock_k') { snd.tick(V.snd, true, .4); return true; }
    V.snd.swing(m.lv); snd.tick(V.snd, ['clock_1', 'clock_3'].includes(id), .28); return true;
  },
  move(V, f, a, t, id) {
    if (HEAVY.includes(id) && missed(f) && (id === 'clock_v' ? f.landed && t === MV[id].len - f.stun + 5 : t === MV[id].to + 6)) { // พลาด: สปริงหลุดเด้งออกมา
      const p = new V3(f.x + Math.sin(f.face) * .7, 1.0, f.z + Math.cos(f.face) * .7); for (let i = 0; i < 3; i++) V.fx.add({ k: 'clock_coil', p, v: new V3(rnd(-2, 2), rnd(4, 6), rnd(-2, 2)), g: 13, w: .13, h: .24, rot: rnd(-.6, .6), dr: rnd(-6, 6), life: rnd(.6, .9), ca: c_.gold, cb: c_.navy, z: 8 }); if (V.snd.ready()) { V.snd.tone(620, 180, .30, .16, { type: 'triangle', dirty: false }); V.snd.tone(760, 260, .22, .12, { at: .07, type: 'triangle', dirty: false }); }
    }
    const { fx } = V, s = Math.sin(f.face), c = Math.cos(f.face), at = (y = 1.15, k = .3) => new V3(f.x + s * k, f.y + y, f.z + c * k);
    if (id === 'clock_1' && t === 7) X.arc(fx, at(1.18), 1.5, f.face, 1, false, .24);
    if (id === 'clock_2' && t === 7) X.arc(fx, at(1.10), 1.75, f.face, -1, true, .28);
    if (id === 'clock_3' && t === 11) { const n = new V3(c, 0, -s); fx.add({ k: 'clock_arc', p: at(1.1, .1), n, mode: 'wall', s: .16, w: 1.25, h: 1.25, life: .30, ca: c_.gold, cb: c_.navy, z: 7 }); }
    if (id === 'clock_s') { if (t === 20) snd.tick(V.snd, true, .5); if (t === 22) { X.chop(fx, f.x + s * .2, f.z + c * .2, f.face, 2.15); V.snd.swing(2); } if (t === 24) { snd.bell(V.snd, 330, .34); fx.crack(f.x + s * 2.0, f.z + c * 2.0, .9); fx.dust(f.x + s * 1.9, f.z + c * 1.9, 6, 3.4, .24); X.floor(fx, f.x + s * 1.9, f.z + c * 1.9, .3, 1.15, .42); V.shake(.3); } }
    if (id === 'clock_o') { if (t === 35) { X.chop(fx, f.x + s * .2, f.z + c * .2, f.face, 1.75, .28, c_.old, c_.navy); V.snd.swing(1); } if (t === 38) { fx.dust(f.x + s * 1.6, f.z + c * 1.6, 5, 2.6, .22); snd.gear(V.snd, 3); } }
    if (id === 'clock_d') { if (t === 12) { X.arc(fx, at(1.0, 0), 1.5, f.face, -1, true, .30); V.snd.swing(2); } if (t > 11 && t < 21 && t % 2 === 0) { X.streak(fx, at(.6 + (t % 4) * .25, -.6), new V3(s, 0, c), .8, .05, .2, c_.cream, c_.gold); fx.dust(f.x, f.z, 1, 2, .2, f.face + Math.PI); } if (t === 16) X.arc(fx, at(1.0, 0), 1.3, f.face + 2.4, -1, false, .26); }
    if (id === 'clock_a') { if (t > 9 && t < 24 && t % 2 === 0) { fx.dust(f.x, f.z, 2, 2.2, .2, f.face + Math.PI); fx.add({ k: 'streak', p: new V3(f.x - s * .9, .12, f.z - c * .9), v: new V3(-s * 4 + rnd(-1.5, 1.5), rnd(1, 4), -c * 4 + rnd(-1.5, 1.5)), g: 9, w: .2, h: .03, life: .25, mode: 'along', ca: c_.cream, cb: c_.gold, z: 7 }); } }
    if (id === 'clock_j') { if (t === 7 || t === 20) { const n = new V3(c, 0, -s); fx.add({ k: 'clock_arc', p: at(1.05, 0), n, mode: 'wall', s: t === 7 ? .11 : -.21, w: 1.4, h: 1.4, life: .3, ca: c_.gold, cb: c_.navy, z: 7 }); snd.tick(V.snd, t === 7, .5); V.snd.swing(1); } }
    if (id === 'clock_v') { if (t === 7) { X.dial(fx, at(1, 0), 1.5, 1.15, .34, { z: 2, pull: -.5 }); } if (t < 18 && t > 4 && t % 5 === 0) snd.tick(V.snd, t % 2, .3); if (t === 19) { X.floor(fx, f.x, f.z, 1.9, 1.5, .26, { t: 0 }); snd.tick(V.snd, true, .5); } if (t > 19 && t % 2 === 0) X.streak(fx, at(1.5, 0), new V3(0, -1, 0), .7, .06, .2, c_.cream, c_.gold); }
    if (id === 'clock_p' && t === 3) X.dial(fx, at(1.35, .55), .75, .5, .32, { z: 7 }); if (id === 'clock_k' && t === 3) X.dial(fx, at(1.3, .5), .95, .62, .3, { z: 7 });
    if (id === 'clock_q' && t === 6) { const p = at(1.3, .5); snd.bell(V.snd, 523, .42); X.dial(fx, p, .3, 1.55, .40); X.dial(fx, p, .2, 1.05, .34, { t: -.05 }); X.floor(fx, f.x, f.z, .5, 2.3, .45); X.nums(fx, p, 8, 1.2); V.shake(.3); }
    if (id === 'clock_l' && t === 7) { const p = at(1.2, 1.7); X.streak(fx, p, new V3(s, 0, c), 1.3, .22, .16, c_.gold, c_.navy, 6.5); X.streak(fx, p, new V3(s, 0, c), 1.4, .09, .2, c_.white, c_.gold, 7); V.snd.swing(2); }
    if (id === 'clock_r') { // วิ่งถอยหลัง: หน้าปัดเรียงตามทาง เลขปลิว
      if (t > 5 && t < 20) { const p = at(1.0, 0); if (t % 3 === 0) X.dial(fx, p, .85, .35, .34, { z: 2, pull: -.4, s: rnd(0, 1) }); fx.add({ k: 'streak', p: at(rnd(.4, 1.6), .5), dir: new V3(s, 0, c), w: rnd(.5, 1), h: rnd(.03, .09), life: .22, mode: 'along', ca: t % 2 ? c_.cream : c_.gold, cb: c_.navy, z: 6 }); if (t % 4 === 0) X.nums(fx, p, 2, .5); }
    }
    if (id === 'clock_u') { if (t < 26 && t % 4 === 0) { X.floor(fx, f.x, f.z, 2.4 - t * .06, .7, .22, { t: 0 }); snd.tick(V.snd, t % 8 === 0, .4); } }
  },
  slam(V, e) { snd.bell(V.snd, 262, .34); X.floor(V.fx, e.x, e.z, .5, 2.0, .45); X.dial(V.fx, new V3(e.x, .9, e.z), .4, 1.5, .30, { z: 1.5 }); X.nums(V.fx, new V3(e.x, .4, e.z), 8, 1.1); },
  tick(V, f, a) {
    look.cam = V.cam; look.acts = V.acts; const k = f.k, H = hist[f.id]; if (!k) return;
    if (V.w.phase !== 'over' && k.px.length < 2 && H.length > 4 && k.n === 0 && f.st !== 'atk') H.length = 0; H.push({ p: Float32Array.from(a.pose), f: f.face, y: Math.max(0, f.y) }); if (H.length > PAST + 8) H.shift(); if (k.pin > 0 && (k.pin >= PINNED - 1 || !H.pin)) H.pin = H.at(-1); else if (!k.pin) H.pin = null;
    { const e = k.e.find(e => e[4] === 3) || k.e.find(e => e[4] < 2 && e[0] < 28); H.hot = e ? 16 : (H.hot || 0) - 1; if (e) H.due = [...e]; else if (H.due) H.due[0]--; } for (const e of k.e) if (e[0] === 45 || e[0] === 30 || e[0] === 15) { snd.tick(V.snd, e[0] === 30, .32); }
    if (k.s >= FULL && !f.stop && a.mid && V.w.tick % 34 === 0 && ['idle', 'walk', 'run', 'guard'].includes(f.st)) V.fx.add({ k: 'cross', p: a.mid, w: .42, h: .30, life: .2, ca: c_.white, cb: c_.gold, z: 9, pull: .2 });
    if (k.u > 0 && k.u % 20 === 0) snd.tick(V.snd, k.u % 40 === 0, .35);
  },
  ev: {
    cut(V, e) { const p = new V3(e.x, 1.1, e.z), n = new V3(-e.dz, 0, e.dx); X.dial(V.fx, p, .4, 1.3, .26, { z: 7 }); X.nums(V.fx, p, 5, 1.1); for (const k of [-1, 1]) X.streak(V.fx, p.clone().addScaledVector(n, k * .3), new V3(e.dx + n.x * k * .7, 0, e.dz + n.z * k * .7).normalize(), 1.4, .12, .24, c_.white, c_.gold, 7); snd.bell(V.snd, 988, .2); V.snd.swing(1); V.shake(.2); V.tag({ x: e.x, y: 1.5, z: e.z }, 'ตัดขาด!', e.id ? 0 : 1); },
    back(V, e) { const p = new V3(e.x, Math.max(-1.5, e.y) + 1, e.z); snd.back(V.snd); X.dial(V.fx, p, 1.5, .3, .30, { z: 1.5 }); X.gears(V.fx, p, { x: 0, z: 0 }, 6); V.shake(.3); V.hitAt.copy(p); V.lines(.7, 2.6); if (e.jump) { X.nums(V.fx, p, 9, 1.2); V.tag({ x: e.x, y: 1.2, z: e.z }, 'ย้อนทัน!', e.id ? 0 : 1); } if (!e.id) V.buzz(18); },
    home(V, e) { const p = new V3(e.x, 1, e.z); X.dial(V.fx, p, .3, 1.35, .30, { z: 1.5 }); X.floor(V.fx, e.x, e.z, .4, 1.7, .5); V.fx.dust(e.x, e.z, 7, 3.4, .24); snd.bell(V.snd, 440, .22); V.shake(.22); V.acts[e.id].flash = .8; },
    echo(V, e) { const f = Math.atan2(e.dx, e.dz); if (e.kind === 3) { const p = new V3(e.x + e.dx * .75, 1.18, e.z + e.dz * .75); X.arc(V.fx, p, 1.7, f, 1, true, .3); X.gears(V.fx, p, { x: e.dx, z: e.dz }, 4); snd.bell(V.snd, 659, .24); } else if (e.kind === 1) { V.fx.land({ x: e.x, z: e.z, f: 12 }); X.floor(V.fx, e.x, e.z, .4, 2.0, .45); X.dial(V.fx, new V3(e.x, 1, e.z), .3, 1.2, .3); } else { const R = zoneOf([0, 0, 0, 0, e.kind]).reach; X.chop(V.fx, e.x + e.dx * .1, e.z + e.dz * .1, f, R * (e.kind ? .85 : .95), e.kind ? .24 : .34, c_.gold, c_.navy); if (!e.kind) { V.fx.crack(e.x + e.dx * 1.9, e.z + e.dz * 1.9, .7); V.fx.dust(e.x + e.dx * 1.8, e.z + e.dz * 1.8, 5, 3, .22); } } if (e.kind < 2) { snd.bell(V.snd, 262, .3); V.shake(.24); } V.snd.swing(2); },
    slip(V, e) { snd.tick(V.snd, true, .5); snd.tick(V.snd, false, .5); X.dial(V.fx, new V3(e.x, 1.1, e.z), .4, 1.1, .24, { z: 1.5 }); V.tag({ x: e.x, y: 1.9, z: e.z }, 'อดีตฟันต่อ!', e.id ? 0 : 1); },
    pin(V, e) { X.floor(V.fx, e.x, e.z, 1.9, 1.0, .4); X.dial(V.fx, new V3(e.x, 1, e.z), 1.4, .8, .34); V.fx.crack(e.x, e.z, .6); X.gears(V.fx, new V3(e.x, .3, e.z), { x: 0, z: 0 }, 5); snd.gear(V.snd, 4); snd.bell(V.snd, 294, .22); if (e.id) V.tag({ x: e.x, y: 1.3, z: e.z }, 'ปักเวลาไว้ ไปตีทิ้งได้', 0); },
    free(V, e) { X.floor(V.fx, e.x, e.z, .8, 1.6, .4); snd.gear(V.snd, 5); },
    snap(V, e) { const p = new V3(e.x, 1, e.z); X.gears(V.fx, p, { x: 0, z: 0 }, 14, 1.2); X.nums(V.fx, p, 6); X.dial(V.fx, p, .5, 1.5, .3); V.snd.crack(); snd.gear(V.snd, 8); V.shake(.35); V.tag(e, 'หมุดเวลาแตก', e.id ? 1 : 0); },
    wound(V, e) { if (e.id) { snd.tick(V.snd, true, .2); return; } snd.bell(V.snd, 880, .13); snd.bell(V.snd, 1175, .10, .09); X.floor(V.fx, e.x, e.z, .4, 1.1, .4); V.tag({ x: e.x, y: 1.3, z: e.z }, 'ลานเต็ม ย้อนได้', 1); },
    rush(V, e) { const p = new V3(e.x, 1.7, e.z); V.hitAt.copy(p); for (let i = 0; i < 4; i++) snd.bell(V.snd, [523, 415, 466, 311][i], .34, i * .16); X.dial(V.fx, p, .4, 2.6, .5); X.floor(V.fx, e.x, e.z, .5, 5.5, .7); X.nums(V.fx, p, 14, 1.8); X.gears(V.fx, p, { x: 0, z: 0 }, 12, 1.2); V.shake(.7); V.lines(1.1, 2); V.flash([[1, 60]]); V.call(e.id ? 'ระวังตัวอดีต!' : 'ชั่วโมงเร่งด่วน!', 1); },
  },
  hit(V, e) { if (e.move === 'clock_r') { V.flash([[-1, 55]]); V.lines(1.1, 2.2); snd.bell(V.snd, 392, .3); snd.bell(V.snd, 196, .26); return; } if (['clock_s', 'clock_3', 'clock_e', 'clock_v'].includes(e.move)) snd.bell(V.snd, e.move === 'clock_s' ? 392 : 494, .26); else snd.tick(V.snd, e.combo % 2, .5); if (e.move === 'clock_e' && e.to) V.tag(e, 'อดีตฟันซ้ำ!', 1); },
  glow(G, f, t, time) { if (f.k?.s >= FULL) G.set(GOLD).multiplyScalar(.22 + .12 * Math.sin(time * 3.4)); if (f.k?.u > 0) G.set(GOLD).multiplyScalar(.6 + .3 * Math.sin(time * 14)); },
  hidden: f => f.st === 'atk' && f.move === 'clock_r' && f.k?.v > 0 && f.t < 6,
  pips: f => Math.max(0, Math.min(3, Math.floor((f.k?.s ?? 0) / FULL * 3 + 1e-6))),
  photo: {
    atk: [1.6, { 0: 'atk', 10: 'atk', 24: 'atk' }, [4, 9, 25, 43]], skill: [2.2, { 0: 'skill' }, [18, 22, 25, 36]], hold: [4, { 0: 'run', 26: 'skill+hold' }, [20, 36, 42, 54]], dash: [4, { 0: 'run', 20: 'run,atk' }, [26, 33, 37, 46]], rskill: [5, { 0: 'run', 14: 'run,skill' }, [20, 28, 36, 60]],
    jatk: [2, { 0: 'jump', 8: 'atk' }, [14, 18, 24, 34]], jskill: [2, { 0: 'jump', 8: 'skill' }, [16, 25, 31, 36]], gatk: [1.6, { 2: 'guard,atk' }, [5, 12, 18, 26], 'atk'], gskill: [1.6, { 19: 'guard,skill' }, [22, 32, 42, 58], 'skill'], ult: [3, { 0: 'ult' }, [16, 27, 32, 80]],
  },
};
