// ภาพของรองเท้าแตะแม่: แตะบ้านลายจุดสีฟ้าคราม หูแดงมะเขือเทศ ติดดอกเดซี่ รอยแตะประทับ และเงาแม่ยืนเท้าเอวหลังสนาม
import { eyes } from '../maps.js'; import { LOOK } from '../style.js';
import { SHADE, LIGHT } from '../look.js'; import { Build } from '../rig.js'; import { FOOT, OUT, BACK, FLOOR, HELD, LOST, FOE, HOME, REACH } from './flip.js'; import { MOVES } from '../moves.js'; import { nearest } from '../sim.js';
const BLUE = '#6d83ff', CREAM = '#fff1cf', RED = '#ff5442', COCOA = '#5b3226', YOLK = '#ffb52e', INK = '#2a1722', SKIN = '#ffc9a0', TAU = 6.283;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a), ease = u => u * u * (3 - 2 * u);
const MUM = [0, 1, 2, 3, 4, 5, 6, 7].map(() => ({ up: 0, want: 0, arm: 0 })); // เงาแม่ของแต่ละคน: โผล่แค่ไหน / อยากโผล่แค่ไหน / กำลังเหวี่ยงแขน

/* ---------- แตะหนึ่งข้าง: นิ้วหัวแม่เท้าไปทาง +z พื้นรองเท้าหันลง ---------- */
function slipper(b, T, bone, at = [0, 0, 0], k = 1) {
  const sole = (w, l, h) => { const s = new T.Shape(); s.moveTo(-w * .74, -l); s.bezierCurveTo(-w * .78, -l * 1.22, w * .78, -l * 1.22, w * .74, -l); s.bezierCurveTo(w * .72, -l * .2, w * 1.08, l * .1, w, l * .55); s.bezierCurveTo(w * .9, l * 1.16, -w * .9, l * 1.16, -w, l * .55); s.bezierCurveTo(-w * 1.08, l * .1, -w * .72, -l * .2, -w * .74, -l); return new T.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 7 }).rotateX(Math.PI / 2).translate(0, h / 2, 0); };
  const ball = new T.SphereGeometry(1, 12, 8), disc = new T.CylinderGeometry(1, 1, 1, 12), put = (g, c, p, s = [1, 1, 1], rot = [0, 0, 0]) => b.add(g, c, { bone, at: p.map((v, i) => v * k + at[i]), scale: s.map(v => v * k), rot });
  put(sole(.158, .29, .060), COCOA, [0, -.035, 0]); put(sole(.150, .28, .050), CREAM, [0, .008, 0]); put(sole(.136, .262, .030), BLUE, [0, .040, 0]);
  for (const [x, z] of [[-.06, -.20], [.05, -.13], [-.07, -.05], [.075, .01]]) put(disc, CREAM, [x, .056, z], [.024, .008, .024]);
  for (const s of [-1, 1]) put(new T.TubeGeometry(new T.CatmullRomCurve3([0, .25, .5, .75, 1].map(u => new T.Vector3(s * (.155 * (1 - u * u) + .006), .035 + Math.sin(u * 2.4) * .100, -.05 + u * .20))), 12, .040, 8), RED, [0, 0, 0]); // หูแตะอ้วนๆ
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; put(ball, CREAM, [Math.sin(a) * .058, .135, .135 + Math.cos(a) * .058], [.040, .020, .040]); } put(ball, YOLK, [0, .152, .135], [.036, .026, .036]); // ดอกเดซี่
}

/* ---------- ท่าทาง   มือขวาถือแตะ (นิ้วเท้าแตะชี้ตาม W) มือซ้ายเท้าเอว ---------- */
const HIP = [.35, .92, .04];
const thrown = { h: [0, .56, .26], hr: [.22, .72, 0], c: [.28, .62, 0], n: [-.25, -1.15, 0], R: [.24, 1.18, .82], L: [.48, 1.02, -.32], r: [-.20, .16, -.52], l: [.20, .09, .50], rp: 1, W: [.5, .1, .8] };
const wind = { h: [-.02, .60, -.22], hr: [-.05, -1.0, 0], c: [-.05, -.8, 0], n: [.08, 1.7, 0], R: [-.54, 1.50, -.42], L: [.14, 1.26, .52], r: [-.24, .09, -.34], l: [.19, .26, .30], lp: -.5, W: [-.5, .7, -.5] };
const akimbo = { h: [0, .78, 0], hr: [0, 0, 0], c: [-.10, 0, 0], n: [.12, 0, 0], R: [-.36, .94, .05], L: HIP, r: [-.21, .09, .02], l: [.21, .09, .10], rp: 0, lp: 0, W: [-.4, -.8, .1] };
const flat = o => { const m = []; for (const [k, i] of [['h', 0], ['hr', 3], ['c', 6], ['n', 9], ['R', 12], ['L', 15], ['r', 18], ['l', 21], ['rr', 28], ['W', 32]]) if (o[k]) m.push([i, o[k]]); if (o.rp !== undefined) m.push([24, [o.rp]]); if (o.lp !== undefined) m.push([25, [o.lp]]); return m; };
const mixTo = (out, m, u) => { for (const [i, v] of m) for (let j = 0; j < v.length; j++) out[i + j] += (v[j] - out[i + j]) * u; };
const F = { hop: flat({ h: [0, .74, -.02], hr: [.04, .1, 0], c: [.10, 0, 0], R: [-.50, 1.18, .16], L: [.48, 1.22, .10], r: [-.12, .40, -.24], l: [.05, .09, .06], rp: .9 }), proud: flat(akimbo) };
const poses = {
  rest: { h: [0, .73, 0], hr: [0, -.18, 0], c: [.02, -.08, 0], n: [-.02, .22, 0], R: [-.36, 1.16, .38], L: HIP, r: [-.20, .09, -.10], l: [.20, .09, .20], rp: 0, W: [.15, .85, .45] },
  guard: { h: [0, .60, -.08], hr: [.02, -.25, 0], c: [.18, -.1, 0], n: [.12, .2, 0], R: [-.04, 1.32, .52], L: [.18, 1.16, .44], r: [-.24, .09, -.22], l: [.22, .09, .24], W: [.25, .95, .1] },
  stride(out, s, c, run) { if (run) { out.set([-.34, 1.46 + Math.abs(c) * .05, .02 - s * .16, .30, 1.04 + s * .18, .04 + s * .44], 12); out.set([-.1, .8, -.5, 0], 32); } else out.set([-.27, 1.18 + Math.abs(c) * .02, .36, .35, .94, .06], 12); }, // วิ่งชูแตะไล่
  adjust(out, f, t, time) {
    const k = f.k;
    if (f.st === 'idle') {
      if (k.st !== FOOT) { mixTo(out, F.hop, ease(clamp(t / 10, 0, 1))); const j = Math.abs(Math.sin(time * 6)); out[1] += j * .05; out[13] += Math.sin(time * 6) * .06; out[16] -= Math.sin(time * 6) * .06; } // ยืนขาเดียวรอแตะ
      else { const p = time * 7; out[24] = -.35 * Math.max(0, Math.sin(p)); out[20] = -.02; if (t % 300 > 170 && t % 300 < 260) { const u = Math.min(1, (t % 300 - 170) / 10, (260 - t % 300) / 10), b = Math.abs(Math.sin(t * .20)); out[12] += (-.02 - out[12]) * u; out[13] += (1.10 + b * .22 - out[13]) * u; out[14] += (.44 - out[14]) * u; out[15] += (.10 - out[15]) * u; out[16] += (1.04 - out[16]) * u; out[17] += (.46 - out[17]) * u; out[32] += (.9 - out[32]) * u; out[33] += (.1 - out[33]) * u; } } // เคาะเท้า แล้วเอาแตะตบมือตัวเองแปะๆ
    }
    if (f.st === 'walk' && k.st !== FOOT) { const j = Math.abs(Math.sin(f.gait)); out[18] = -.12; out[19] = .36; out[20] = -.22; out[24] = .9; out[1] += j * .10; out[22] = .09 + j * .10; out.set([-.48, 1.20, .14, .46, 1.24, .10], 12); } // กระโดดขาเดียว
    if (f.st === 'win') { mixTo(out, F.proud, 1); out[1] = .78; out[19] = .09; out[22] = .09; out[25] = -.45 * Math.max(0, Math.sin(time * 9)); out[9] = .10 + Math.sin(time * 2.2) * .05; out[11] = Math.sin(time * 2.2) * .10; } // ยืนเท้าเอวเหมือนแม่ แตะอยู่บนหัว
  },
  kneel: { flip_j: { h: [0, .38, .04], hr: [.3, .2, 0], c: [.45, .2, 0], n: [-.4, -.2, 0], R: [-.06, .36, .52], L: [.52, .98, -.26], r: [-.24, .09, -.32], l: [.24, .09, .34], rp: .9, W: [0, .05, 1] } },
  side: { flip_b: 'F', flip_d: 'W' },
  moves: {
    flip_1: [[3, { h: [0, .68, -.04], hr: [0, -.7, 0], c: [.02, -.6, 0], n: [0, 1.2, 0], R: [-.62, 1.34, -.06], L: HIP, W: [-.7, .6, -.2] }, 'out'], [5, { h: [0, .67, .14], hr: [.08, .4, 0], c: [.12, .45, 0], n: [-.05, -.75, 0], R: [.02, 1.36, .84], L: HIP, r: [-.19, .09, -.28], l: [.19, .09, .32], rp: .5, rs: 1.2, W: [.6, .3, .7] }, 'in'], [10, { h: [0, .67, .13], hr: [.08, .6, 0], c: [.12, .65, 0], n: [-.05, -1.1, 0], R: [.36, 1.30, .56], L: HIP, r: [-.19, .09, -.28], l: [.19, .09, .32], rp: .5, W: [.95, .1, .1] }, 'out']],
    flip_2: [[3, { h: [0, .66, .02], hr: [0, .7, 0], c: [.05, .7, 0], n: [0, -1.2, 0], R: [.44, 1.42, .26], L: HIP, W: [.8, .6, -.2] }, 'out'], [6, { h: [0, .66, .20], hr: [.08, -.35, 0], c: [.12, -.4, 0], n: [-.05, .65, 0], R: [-.16, 1.30, .86], L: HIP, r: [-.19, .09, -.34], l: [.19, .09, .38], rp: .6, rs: 1.2, W: [-.6, .2, .8] }, 'in'], [12, { h: [0, .66, .18], hr: [.08, -.6, 0], c: [.12, -.7, 0], n: [-.05, 1.1, 0], R: [-.64, 1.20, .36], L: HIP, r: [-.19, .09, -.34], l: [.19, .09, .38], rp: .6, W: [-1, .1, 0] }, 'out']],
    // ดีดแตะเสย: แตะตักจากพื้นขึ้นฟ้า
    flip_3: [[5, { h: [0, .46, -.02], hr: [.3, -.6, 0], c: [.4, -.5, 0], n: [-.4, .9, 0], R: [-.44, .52, -.26], L: [.34, 1.06, .30], r: [-.26, .09, -.28], l: [.24, .09, .28], W: [-.2, -.5, -.8] }, 'out'], [10, { h: [0, .84, .18], hr: [-.1, .35, 0], c: [-.2, .4, 0], n: [-.25, -.7, 0], R: [-.04, 1.94, .56], L: HIP, r: [-.17, .20, -.32], l: [.18, .09, .24], rp: 1.0, rs: 1.5, W: [.1, .8, .6] }, 'in'], [22, { h: [0, .80, .14], hr: [-.1, .5, 0], c: [-.2, .55, 0], n: [-.25, -.95, 0], R: [.14, 1.98, .26], L: HIP, r: [-.17, .14, -.30], l: [.18, .09, .24], rp: .9, W: [.4, .8, -.4] }, 'out']],
    flip_b: [[3, { h: [0, .72, -.04], hr: [-.05, .2, 0], c: [.1, .1, 0], R: [-.44, 1.10, -.08], L: [.42, 1.24, .22], r: [-.12, .48, .02], l: [.10, .09, -.04], rp: .8 }, 'out'], [6, { h: [0, .74, .06], hr: [-.40, .1, 0], c: [.02, -.15, 0], n: [.25, 0, 0], R: [-.52, 1.24, -.26], L: [.44, 1.12, .32], r: [-.04, .84, .98], l: [.10, .09, -.10], rp: -.9, rs: 1.3 }, 'in'], [14, { h: [0, .73, .05], hr: [-.36, .1, 0], c: [.05, -.15, 0], n: [.25, 0, 0], R: [-.54, 1.30, -.20], L: [.46, 1.18, .28], r: [-.05, .72, .84], l: [.10, .09, -.10], rp: -.8 }, 'out']],
    flip_s: [[8, wind, 'out'], [14, { ...wind, h: [-.03, .56, -.28], R: [-.60, 1.44, -.52], l: [.18, .36, .34], n: [.08, 1.85, 0] }, 'io'], [17, { ...thrown, R: [-.06, 1.36, 1.0], rs: 1.4 }, 'in'], [22, thrown, 'out'], [38, { ...thrown, h: [0, .62, .16], R: [.18, 1.10, .60] }, 'io']],
    flip_h: [[8, { ...wind, h: [0, .74, -.04], R: [-.40, 1.98, -.16], L: HIP, l: [.20, .09, .18], lp: 0, W: [-.1, 1, .05], n: [.05, .7, 0], c: [-.08, -.4, 0], hr: [0, -.4, 0] }, 'out'], [88, { ...wind, h: [0, .80, -.06], R: [-.42, 2.10, -.26], L: HIP, l: [.20, .09, .18], lp: 0, W: [-.1, 1, -.25], n: [.05, .8, 0], c: [-.16, -.5, 0], hr: [0, -.5, 0], rs: 1.3 }, 'io'], [91, { ...thrown, R: [-.06, 1.36, 1.0], rs: 1.6 }, 'in'], [96, thrown, 'out'], [112, thrown, 'io']],
    flip_c: [[5, { h: [0, .74, -.02], hr: [0, .1, 0], c: [-.05, .2, 0], n: [-.05, -.2, 0], R: [-.46, 1.80, .24], L: HIP, r: [-.12, .34, -.18], l: [.08, .09, .04], rp: .8 }, 'out'], [8, { h: [0, .64, .06], hr: [.1, .2, 0], c: [.22, .25, 0], n: [-.1, -.4, 0], R: [-.16, .82, .74], L: HIP, r: [-.12, .26, -.22], l: [.10, .09, .10], rp: .8, rs: 1.3 }, 'in'], [18, { h: [0, .66, .04], hr: [.1, .2, 0], c: [.18, .25, 0], n: [-.05, -.4, 0], R: [-.18, .80, .66], L: HIP, r: [-.12, .24, -.20], l: [.10, .09, .10], rp: .8 }, 'io']],
    // รับแล้วเหวี่ยงกลับ: ใช้กับคนรับทุกชิ้น
    flip_y: [[4, { h: [0, .56, -.18], hr: [-.05, .5, 0], c: [-.02, .4, 0], n: [.1, -.8, 0], R: [-.10, 1.40, .62], L: [.10, 1.38, .60], r: [-.24, .09, .26], l: [.24, .09, -.26], W: [-.4, .8, .2] }, 'out'], [10, { ...wind, W: [-.6, .5, -.6] }, 'io'], [13, { ...thrown, R: [-.04, 1.40, 1.0], rs: 1.5 }, 'in'], [20, thrown, 'out']],
    flip_d: [[5, { h: [0, .52, -.12], hr: [.1, -.4, 0], c: [.25, -.3, 0], n: [-.1, .7, 0], R: [-.44, 1.02, -.26], L: [.36, 1.10, .30], r: [-.20, .09, -.36], l: [.20, .12, .24], W: [-.3, .1, -.9] }, 'out'], [10, { h: [0, .36, .02], hr: [-.55, .35, 0], c: [-.02, .2, 0], n: [.45, -.5, 0], R: [-.52, 1.24, -.30], L: [.46, .44, -.38], r: [-.14, .28, .30], l: [.12, .10, .98], rp: .2, lp: -.7, W: [-.4, .85, -.3] }, 'in'], [21, { h: [0, .36, .02], hr: [-.55, .35, 0], c: [-.02, .2, 0], n: [.45, -.5, 0], R: [-.56, 1.40, -.24], L: [.46, .44, -.38], r: [-.14, .30, .28], l: [.12, .12, .96], rp: .2, lp: -.7, W: [-.4, .9, -.2] }, 'io'], [34, { h: [0, .56, .10], hr: [.2, .1, 0], c: [.3, 0, 0], n: [-.2, 0, 0], R: [-.34, 1.02, .22], L: [.38, .92, .16], r: [-.21, .09, -.20], l: [.20, .09, .34], W: [0, .7, .6] }, 'io']],
    // ดีดแตะออกจากปลายเท้า
    flip_r: [[8, { h: [0, .62, -.14], hr: [-.1, .3, 0], c: [.15, .1, 0], n: [.05, -.3, 0], R: [-.50, 1.20, .20], L: [.46, 1.22, .06], r: [-.16, .30, -.50], l: [.12, .09, .06], rp: 1.2, W: [0, .3, 1] }, 'out'], [14, { h: [0, .58, -.16], hr: [-.05, .45, 0], c: [.2, .2, 0], n: [.05, -.5, 0], R: [-.54, 1.26, .16], L: [.48, 1.30, .02], r: [-.22, .40, -.62], l: [.12, .09, .08], rp: 1.4, W: [0, .3, 1] }, 'io'], [17, { h: [0, .80, .08], hr: [-.55, -.35, 0], c: [.05, -.2, 0], n: [.35, .4, 0], R: [-.54, 1.36, -.24], L: [.52, 1.14, .30], r: [.10, 1.16, .92], l: [.12, .09, -.06], rp: -1.1, W: [0, .3, 1] }, 'in'], [28, { h: [0, .80, .06], hr: [-.50, -.7, 0], c: [.05, -.3, 0], n: [.35, .8, 0], R: [-.56, 1.40, -.10], L: [.54, 1.16, .20], r: [.42, 1.08, .66], l: [.12, .09, -.06], rp: -1.1, W: [0, .3, 1] }, 'out'], [40, { h: [0, .66, .06], hr: [.05, 0, 0], c: [.15, 0, 0], R: [-.44, 1.12, .20], L: [.42, 1.16, .16], r: [-.16, .20, .14], l: [.14, .09, .02], rp: 0, W: [0, .3, 1] }, 'io']],
    flip_j: [[7, { h: [0, .92, 0], hr: [-.1, 0, 0], c: [-.15, 0, 0], n: [.2, 0, 0], R: [-.30, 1.72, -.30], L: [.40, 1.40, .20], r: [-.15, .56, -.20], l: [.15, .72, .16], rp: .9, lp: .9, W: [0, .1, -1] }, 'out'], [11, { h: [0, .90, .04], hr: [.7, 0, 0], c: [.7, 0, 0], n: [-.6, 0, 0], R: [-.04, .72, .84], L: [.46, 1.36, -.26], r: [-.15, .86, -.46], l: [.15, .70, -.36], rp: 1.3, lp: 1.3, W: [0, -.35, 1] }, 'in']],
    flip_v: [[8, { h: [0, .92, 0], hr: [0, -.5, 0], c: [-.1, -.4, 0], n: [.3, .8, 0], R: [-.42, 1.98, -.20], L: [.34, 1.24, .42], r: [-.16, .60, -.10], l: [.15, .76, .16], rp: .9, lp: .9, W: [-.2, .9, -.4] }, 'out'], [12, { h: [0, .90, .06], hr: [.45, .4, 0], c: [.5, .3, 0], n: [-.1, -.6, 0], R: [-.02, .64, .72], L: [.50, 1.42, -.10], r: [-.16, .64, -.42], l: [.15, .80, -.10], rp: 1.2, lp: .9, rs: 1.4, W: [.1, -.7, .7] }, 'in'], [24, { h: [0, .90, .04], hr: [.35, .45, 0], c: [.4, .35, 0], n: [-.05, -.65, 0], R: [.08, .66, .62], L: [.52, 1.46, -.06], r: [-.16, .60, -.36], l: [.15, .76, -.06], rp: 1.2, lp: .9, W: [.1, -.7, .7] }, 'out']],
    flip_g: [[3, { h: [0, .62, -.06], hr: [.02, -.2, 0], c: [.08, -.15, 0], n: [.05, .3, 0], R: [-.02, 1.44, .58], L: [.20, 1.12, .42], r: [-.25, .09, -.26], l: [.23, .09, .26], W: [.12, 1, .12] }, 'out'], [14, { h: [0, .61, -.08], hr: [.02, -.25, 0], c: [.08, -.2, 0], n: [.05, .35, 0], R: [-.02, 1.46, .58], L: [.20, 1.12, .42], r: [-.25, .09, -.26], l: [.23, .09, .26], W: [.12, 1, .12] }, 'io'], [28, { h: [0, .64, .02], hr: [.1, .1, 0], c: [.3, .1, 0], n: [.15, -.1, 0], R: [-.18, .90, .44], L: [.30, .92, .20], W: [.1, -.2, .9] }, 'io']],
    flip_g2: [[3, { h: [0, .62, -.10], hr: [0, -.7, 0], c: [-.08, -.5, 0], n: [.1, 1.1, 0], R: [-.42, 1.86, -.30], L: [.18, 1.24, .46], W: [-.3, .8, -.5] }, 'out'], [6, { h: [0, .60, .32], hr: [.25, .35, 0], c: [.38, .3, 0], n: [-.35, -.6, 0], R: [-.02, 1.52, 1.00], L: HIP, r: [-.2, .14, -.48], l: [.18, .09, .50], rp: .9, rs: 1.5, W: [.05, .55, .85] }, 'in'], [18, { h: [0, .60, .30], hr: [.25, .4, 0], c: [.38, .35, 0], n: [-.35, -.7, 0], R: [0, 1.46, .94], L: HIP, r: [-.2, .14, -.48], l: [.18, .09, .50], rp: .9, W: [.05, .5, .85] }, 'out']],
    flip_k: [[6, akimbo, 'out'], ...[14, 20, 26, 32].map((t, i) => [t, { ...akimbo, n: [.16, i % 2 ? .12 : -.12, i % 2 ? .10 : -.10], lp: i % 2 ? 0 : -.45, h: [0, .79, .01] }, 'io']), [42, { ...akimbo, h: [0, .74, 0] }, 'io']],
    flip_k2: [[5, { ...akimbo, h: [0, .84, -.10], c: [-.30, 0, 0], n: [-.05, 0, 0], r: [-.24, .09, -.06], l: [.24, .09, .10] }, 'out'], [10, { ...akimbo, h: [0, .66, .26], hr: [.25, 0, 0], c: [.45, 0, 0], n: [-.55, 0, 0], R: [-.40, 1.02, -.08], L: [.40, 1.02, -.08], r: [-.24, .10, -.30], l: [.24, .09, .46], rp: .6 }, 'in'], [24, { ...akimbo, h: [0, .66, .24], hr: [.25, 0, 0], c: [.45, 0, 0], n: [-.58, 0, 0], R: [-.40, 1.02, -.08], L: [.40, 1.02, -.08], r: [-.24, .10, -.30], l: [.24, .09, .46], rp: .6 }, 'io']],
    // ตะโกนเรียกแม่ แล้วยืนเท้าเอวคู่กับเงาข้างหลัง
    flip_u: [[12, { h: [0, .62, -.04], hr: [.05, 0, 0], c: [.25, 0, 0], n: [-.2, 0, 0], R: [-.18, 1.36, .22], L: [.18, 1.36, .22], r: [-.24, .09, -.10], l: [.24, .09, .14], W: [-.3, .9, 0] }, 'out'], [24, { h: [0, .58, -.08], hr: [.05, 0, 0], c: [.05, 0, 0], n: [-.35, 0, 0], R: [-.17, 1.40, .30], L: [.17, 1.40, .30], r: [-.24, .09, -.12], l: [.24, .09, .16], W: [-.3, .9, 0] }, 'io'], [28, { ...akimbo, h: [0, .84, .02], c: [-.24, 0, 0], n: [-.02, 0, 0], r: [-.26, .09, .02], l: [.26, .09, .10] }, 'in'], ...[38, 48, 58, 68].map((t, i) => [t, { ...akimbo, h: [0, .80, 0], c: [-.16, 0, 0], n: [.02, i % 2 ? .10 : -.10, 0], r: [-.26, .09, .02], l: [.26, .09, .10], lp: i % 2 ? 0 : -.5 }, 'io']), [84, akimbo, 'io']],
  },
};

/* ---------- รูปวาดเอฟเฟกต์ ---------- */
const PRINT = `vec2 q = p; float hw = mix(.40, .52, smoothstep(-.6, .5, q.y)) - .05 * smoothstep(.3, .0, abs(q.y + .1)); float pd = length(vec2(q.x / hw, max(0., abs(q.y) - .46) / hw)) - 1.; pd *= hw;`;
const particles = {
  // ดอกเดซี่
  flip_daisy: `float w = abs(fract(an / 6.28318 * 8. + s) - .5) * 2., R = mix(.92, .50, w * w), d = r - R * (1. - t * .25); a = sm(d) * step(t, .96); c = r < .30 ? vB : d > -.09 ? vec3(.36, .20, .15) : vA; if (noise(p * 4. + s) < (t - .45) * 1.9) a = 0.;`,
  // รอยแตะประทับ ลายพื้นเป็นร่อง
  flip_print: `${PRINT} a = sm(pd) * smoothstep(1., .55, t); c = pd > -.09 ? vB : step(.42, fract(q.y * 4.2 + .1)) > .5 ? vA : vB;`,
  // ลายจุดลอย
  flip_dot: `a = sm(r - .85 * (1. - t)); c = r > .85 * (1. - t) - .24 ? vB : vA;`,
  // วงกระแทกขอบหยักโค้งเหมือนชายผ้ากันเปื้อน
  flip_frill: `float n = 14., f = abs(sin(an * n * .5 + s * 6.)), o = .78 + .17 * f, w = .26 * (1. - t), d = max(r - o, (o - w) - r); a = sm(d); c = r > o - w * .35 ? vB : vA; if (r < o - w * .5 && r > o - w * .8) c = vB;`,
  // เส้นหมุนตามหลังแตะ
  flip_spin: `float d = abs(r - .72) - .13 * (1. - t) * smoothstep(0., 1., fract(an / 6.28318 * 2. + s)); a = sm(d); c = d > -.04 ? vB : vA;`,
};

/* ---------- เสียง ---------- */
const slap = (s, v = .6, k = 1) => { if (!s.ready()) return; s.noise(2100 * k, 900 * k, .035, v, { q: .6 }); s.tone(250 * k, 120 * k, .07, v * .9, { type: 'triangle' }); s.noise(700, 320, .06, v * .5, { at: .012 }); };
const bonk = (s, v = .4) => { if (!s.ready()) return; s.tone(700, 640, .09, v, { type: 'triangle', dirty: false, wet: .2 }); s.tone(1420, 1300, .05, v * .4, { dirty: false }); };
const flap = (s, v = .14, k = 1) => { if (s.ready()) { s.noise(420 * k, 900 * k, .05, v, { q: 1.4, a: .015 }); s.noise(900 * k, 420 * k, .05, v * .7, { q: 1.4, at: .05, a: .015 }); } };
const voice = (s, n, v = .16) => { if (!s.ready()) return; const f = [0, 262, 330, 440][n] || 262; for (const [m, g] of [[1, 1], [2, .5], [3.02, .28]]) s.tone(f * m * 1.06, f * m * .94, .20 + n * .03, v * g, { type: 'sawtooth', dirty: false, a: .02, wet: .2 }); }; // แม่นับ
const whistle = s => { if (s.ready()) { s.tone(1150, 1900, .12, .13, { dirty: false, a: .02 }); s.tone(1900, 1300, .14, .13, { at: .14, dirty: false, a: .02 }); } };

let tint = null; const paint = V => tint ||= Object.fromEntries(Object.entries({ b: BLUE, w: CREAM, r: RED, k: COCOA, y: YOLK, i: INK }).map(([n, c]) => [n, new V.T.Color(c)]));
const vec = (V, x, y, z) => new V.T.Vector3(x, y, z);
const daisies = (V, x, y, z, dx, dz, n, sp = 1) => { const c = paint(V); for (let i = 0; i < n * V.fx.q; i++) { const s = rnd(.13, .24), pink = i % 3 === 2; V.fx.add({ k: i % 3 ? 'flip_daisy' : 'flip_dot', p: vec(V, x, y, z), v: vec(V, dx * rnd(1, 4) * sp + rnd(-1.8, 1.8), rnd(1, 3.6), dz * rnd(1, 4) * sp + rnd(-1.8, 1.8)), g: 7, drag: 1.4, w: s, h: s, w1: s * .8, h1: s * .8, life: rnd(.4, .7), rot: rnd(0, 6), dr: rnd(-7, 7), s: rnd(0, 1), ca: pink ? c.w : i % 3 ? c.w : c.b, cb: i % 3 ? c.y : c.w, z: 5 }); } };
const frill = (V, x, y, z, S, life, o = {}) => { const c = paint(V); V.fx.add({ k: 'flip_frill', p: vec(V, x, y, z), mode: 'ground', w: S * .3, h: S * .3, w1: S, h1: S, life, rot: rnd(0, 6), s: rnd(0, 1), ca: c.w, cb: c.b, z: 1, ...o }); };
const print = (V, x, z, a, s = .3, life = 1.4) => { const c = paint(V); V.fx.add({ k: 'flip_print', p: vec(V, x, .033, z), mode: 'ground', w: s * .62, h: s, rot: a, life, ca: c.b, cb: c.i, z: .4 }); };
const mum = (id, v) => { MUM[id].want = Math.max(MUM[id].want, v); };

// ใครวาดรองเท้าจากตู้ (และข้างที่ปามั่ว): คนที่ปา   ถ้าเขาไม่ได้ถือรองเท้าก็ให้เจ้าของรองเท้าคนแรก   ใช้ร่วมกันทุกร่าง
// คนที่แตะจะเลี้ยวไปหา ตรงกับกติกา: เกินสองคนคือคนที่ล็อกไว้ ไม่ใช่คนที่ใกล้สุด
export const prey = (w, f) => { const o = w.f.length > 2 && w.f[f.pr]; return o && !o.out ? o : nearest(w, f); };
export const keeper = (w, s) => { const o = w.f[s.by]; return o?.item === 'flip' && !o.out ? s.by : w.f.find(q => q.item === 'flip' && !q.out)?.id; };
export default {
  id: 'flip', colors: [CREAM, BLUE, RED], dark: '#3f51c4', portrait: -.3, poses, particles, reach: .5, trail: { width: .14, kind: 1 },
  gear(b, { T }) {
    const ball = new T.SphereGeometry(1, 14, 10), tube = new T.CylinderGeometry(1, 1, 1, 14), put = (g, bone, c, at, scale) => b.add(g, c, { bone, at, scale });
    for (const n of [11, 14]) { // ถอดรองเท้าเดิมออก เห็นเท้าเปล่าอ้วนๆ ห้านิ้ว
      const s = n === 11 ? 1 : -1; put(ball, n, SKIN, [0, -.004, .060], [.130, .106, .200]); put(tube, n, SKIN, [0, .085, -.03], [.116, .095, .116]); put(ball, n, SKIN, [s * .078, -.018, .262], [.060, .056, .066]); for (let i = 0; i < 4; i++) put(ball, n, SKIN, [s * (.014 - i * .040), -.030, .268 - i * .020], [.034, .038, .044]); put(ball, n, '#ffe9dc', [s * .080, .020, .300], [.030, .016, .022]);
    }
    slipper(b, T, 14, [0, -.080, .080], 1.02); // ซ้ายใส่แตะ ขวาเท้าเปล่า
    slipper(b, T, 16);
  },
  // แตะในมือ: จับส้นไว้ ปกติหันหน้าแตะลายจุดให้เห็น ตอนตีพลิกเอาพื้นรองเท้าฟาด   ชนะแล้ววางบนหัว
  weapon(a, { T, R, M, g, d, bx, by, bz, k }) {
    const st = k ? k.st : FOOT; if (st !== FOOT) { M[16].makeScale(0, 0, 0).setPosition(g); return; } const q = a.fl ||= { x: new T.Vector3(), y: new T.Vector3(), z: new T.Vector3(), p: new T.Vector3() };
    if (a.hat) { M[16].copy(M[2]).multiply(q.m ||= new T.Matrix4().makeTranslation(0, .52, -.02)); return; }
    a.top = (a.top ?? 1) + ((a.slap ? 0 : 1) - (a.top ?? 1)) * .35; q.z.copy(by); q.y.copy(bz).negate().applyAxisAngle(by, a.top * 3.14); q.x.crossVectors(q.y, q.z); q.p.copy(g).addScaledVector(by, .20); M[16].makeBasis(q.x, q.y, q.z).setPosition(q.p);
  },
  note(fx, e, p) { const [w, , r] = this.tint, s = .20; fx.put({ k: 'flip_daisy', p, v: p.clone().set(e.dx * 2.4, 3.6, e.dz * 2.4), g: 9, drag: 1.2, w: s, h: s, life: .30, rot: rnd(0, 6), dr: 8, s: 0, ca: w, cb: r, z: 5 }); }, // ลุคใหม่: ดอกไม้หนึ่งดอกปลิว
  hitFx(fx, e, { p, d, S, lv, q }) {
    const [w, b, r] = this.tint, up = p.clone(); up.y += .08;
    fx.add({ k: 'flip_daisy', p: up, w: S * .55, h: S * .55, w1: S * 1.2, h1: S * 1.2, life: .22 + lv * .06, rot: rnd(0, 6), dr: 2, ca: w, cb: r, z: 0, pull: -.75, s: rnd(0, 1) });
    fx.add({ k: 'flip_print', p: up, w: S * .42, h: S * .68, w1: S * .36, h1: S * .58, life: .13 + lv * .03, rot: rnd(-.7, .7), ca: b, cb: w, z: 9, pull: .45 }); // รอยแตะแปะลงตรงที่โดน
    if (lv > 1) fx.add({ k: 'flip_frill', p, w: S * .4, h: S * .4, w1: S * 1.3, h1: S * 1.3, life: .24 + lv * .04, rot: rnd(0, 6), ca: w, cb: b, z: 0, pull: -.6, s: rnd(0, 1) });
    for (let i = 0; i < (2 + lv * 2) * q; i++) { const s = rnd(.10, .19), v = p.clone().set(d.x * rnd(1, 5) + rnd(-2, 2), rnd(1, 4), d.z * rnd(1, 5) + rnd(-2, 2)); fx.add({ k: i % 2 ? 'flip_daisy' : 'flip_dot', p, v, g: 8, drag: 1.6, w: s, h: s, w1: s * .7, h1: s * .7, life: rnd(.3, .55), rot: rnd(0, 6), dr: rnd(-7, 7), s: rnd(0, 1), ca: i % 2 ? w : b, cb: i % 2 ? r : w, z: 5 }); }
  },
  ev: {
    toss(V, e) { const s = V.snd; s.swing(2); flap(s, .3, 1.2); if (e.big) { voice(s, 3, .24); V.tag({ x: e.x, y: 1.9, z: e.z }, 'สาม!!', e.id ? 0 : 1); V.shake(.2); mum(e.id, .95); frill(V, e.x, .05, e.z, 1.3, .34); } daisies(V, e.x, 1.2, e.z, e.dx, e.dz, e.big ? 8 : 4, .7); },
    count(V, e) { voice(V.snd, e.n); V.tag({ x: e.x, y: 1.85, z: e.z }, ['', 'หนึ่ง...', 'สอง...', 'สะ-!'][e.n], e.id ? 0 : 1); mum(e.id, [0, .46, .68, .88][e.n]); },
    call(V, e) { whistle(V.snd); V.tag({ x: V.w.f[e.id].x, y: 1.85, z: V.w.f[e.id].z }, e.ok ? 'กลับบ้าน!' : 'แตะหาย!?', e.id ? 1 : e.ok); if (e.ok) { frill(V, e.x, .06, e.z, .9, .28); daisies(V, e.x, .6, e.z, 0, 0, 4); } },
    catch(V, e) { const s = V.snd; slap(s, .8, 1.3); s.ping(); V.hitAt.set(e.x, 1.3, e.z); V.tag({ x: e.x, y: 1.9, z: e.z }, e.n > 1 ? `โต้ ${e.n}!` : 'รับได้!', e.to ? 0 : 1); frill(V, e.x, 1.3, e.z, 1.1, .22, { mode: 'face', pull: -.5, z: 0 }); V.shake(.12); if (e.n > 2) V.lines(.35); },
    return(V, e) { V.snd.swing(2); flap(V.snd, .3, 1 + e.n * .15); daisies(V, e.x, 1.2, e.z, e.dx, e.dz, 4, .8); },
    turn(V, e) { V.tag({ x: e.x, y: 1.6, z: e.z }, 'ตีกลับ!', e.id ? 1 : 0); },
    again(V, e) { V.tag({ x: e.x, y: 1.4, z: e.z }, 'ยังไม่จบ!', e.id ? 0 : 1); frill(V, e.x, .06, e.z, 1, .3); },
    home(V, e) { slap(V.snd, .35, 1.4); const g = V.acts[e.id].tip; if (g) frill(V, g.x, g.y, g.z, .6, .18, { mode: 'face', z: 4 }); },
    wear(V, e) { slap(V.snd, .25, 1.2); },
    drop(V, e) { slap(V.snd, .22, .8); V.fx.dust(e.x, e.z, 3, 1.6, .15); print(V, e.x, e.z, rnd(0, 6), .34, 1); },
    swat(V, e) { slap(V.snd, .5, 1.1); V.tag({ x: e.x, y: 1.2, z: e.z }, 'ปัดแตะ!', e.id ? 1 : 0); daisies(V, e.x, .7, e.z, 0, 0, 5); },
    lost(V, e) { if (V.snd.ready()) V.snd.tone(760, 130, .7, .16, { type: 'triangle', dirty: false }); V.tag({ x: e.x * .92, y: .9, z: e.z * .92 }, 'แตะตกไปแล้ว', e.id ? 1 : 0); },
    fresh(V, e) { bonk(V.snd, .28); V.tag({ x: e.x, y: 1.9, z: e.z }, 'แม่โยนมาให้ใหม่', e.id ? 0 : 1); daisies(V, e.x, 2, e.z, 0, 0, 6, .4); mum(e.id, .5); },
    bonk(V, e) { bonk(V.snd, .5); V.tag({ x: e.x, y: 1.9, z: e.z }, 'โป๊ก!', e.id ? 1 : 0); V.acts[e.id].jolt?.(0, 5); daisies(V, e.x, 1.8, e.z, 0, 0, 5, .4); },
    trip(V, e) { bonk(V.snd, .4); if (V.snd.ready()) V.snd.tone(300, 900, .18, .14, { dirty: false }); V.tag({ x: e.x, y: 1.5, z: e.z }, 'ลืมว่าไม่มีแตะ', e.id ? 1 : 0); V.fx.dust(e.x, e.z, 8, 4, .24); },
    slip(V, e) { V.tag({ x: e.x, y: 1.5, z: e.z }, 'แตะหลุด!', e.id ? 1 : 0); flap(V.snd, .25, 1.4); },
    skid(V, e) { if (V.snd.ready()) V.snd.tone(420, 1500, .20, .18, { dirty: false }); V.tag({ x: e.x, y: 1.4, z: e.z }, 'ลื่น!', e.id ? 0 : 1); },
    bat(V, e) { slap(V.snd, .5, 1.5); V.tag({ x: e.x, y: 1.5, z: e.z }, 'ตีกลับ!', e.id ? 0 : 1); },
    mum(V, e) { const s = V.snd, f = V.w.f[e.id]; mum(e.id, 1); V.hitAt.set(f.x, 1.2, f.z); V.lines(.7, 2.2); V.flash([[-1, 55], [1, 45]]); V.call('แม่เปิดตู้รองเท้า', 1); V.shake(.6); voice(s, 1, .3); if (s.ready()) { s.tone(90, 44, .8, .8, {}); s.noise(300, 1200, .35, .4, { at: .1, q: 1.4, a: .1 }); } frill(V, f.x, .05, f.z, 2.4, .5); daisies(V, f.x, 1, f.z, 0, 0, 10); },
    shelf(V, e) { const s = V.snd; MUM[e.id].arm = 1; MUM[e.id].hold = .9; s.swing(e.last ? 2 : 1); flap(s, .24, e.last ? .7 : 1.3); if (e.last) { voice(s, 3, .30); V.tag({ x: e.x, y: 2.2, z: e.z }, 'ข้างโปรด!', e.id ? 0 : 1); V.shake(.3); } frill(V, e.x, 1.1, e.z, e.last ? 1.8 : .8, .24, { mode: 'face', z: 1 }); },
    mumoff(V, e) { V.tag({ x: V.w.f[e.id].x, y: 1.9, z: V.w.f[e.id].z }, 'แม่กลับเข้าบ้าน', e.id ? 1 : 0); MUM[e.id].hold = 0; },
  },
  swing(V, e, m) { const s = V.snd; if (e.move === 'flip_k') { bonk(s, .10); return true; } if (m.parry) { slap(s, .3, 1.5); return true; } if (e.move === 'flip_u') { s.charge(); if (s.ready()) s.tone(300, 620, .4, .16, { type: 'sawtooth', dirty: false, a: .1 }); return true; } if (e.move === 'flip_y') return true; s.swing(m.lv > 1 || m.from > 16 ? 2 : 1); if (m.from > 16) flap(s, .2); return true; },
  slam(V, e) { const s = V.snd; slap(s, .9, .8); frill(V, e.x, .05, e.z, 1.9, .36); print(V, e.x, e.z, rnd(-.4, .4), .9, 1.6); daisies(V, e.x, .3, e.z, 0, 0, 9, 1); V.fx.dust(e.x, e.z, 6, 4, .24); },
  move(V, f, a, t, id) {
    if (id === 'flip_d' && t > 9 && t < 22) { V.fx.dust(f.x + Math.sin(f.face) * .7, f.z + Math.cos(f.face) * .7, 1, 2, .18, f.face + Math.PI); if (t % 4 === 0) print(V, f.x + Math.sin(f.face) * .7, f.z + Math.cos(f.face) * .7, -f.face, .36, .8); if (t % 5 === 0) flap(V.snd, .14, 1.6); }
    if (id === 'flip_k2' && t === 9) { const c = paint(V), x = Math.sin(f.face), z = Math.cos(f.face); mum(f.id, .75); voice(V.snd, 1, .3); for (const k of [.8, 1.6, 2.4]) V.fx.add({ k: 'flip_frill', p: vec(V, f.x + x * k, 1.2, f.z + z * k), n: vec(V, x, 0, z), mode: 'wall', w: .3, h: .3, w1: .8 + k * .5, h1: .8 + k * .5, life: .26, t: -k * .05, ca: c.w, cb: c.r, z: 1, s: k }); }
    if ((id === 'flip_k' || id === 'flip_u') && t > 10 && t % 12 === 0) { bonk(V.snd, .08); V.fx.dust(f.x + .2, f.z + .1, 1, .8, .10); }
    if (id === 'flip_h' && !f.k.go && t % 5 === 0 && a.tip) { const c = paint(V), an = rnd(0, TAU); V.fx.add({ k: 'flip_dot', p: vec(V, a.tip.x + Math.sin(an) * .6, a.tip.y + Math.cos(an) * .6, a.tip.z), v: vec(V, -Math.sin(an) * 2.4, -Math.cos(an) * 2.4, 0), w: .10, h: .10, life: .22, ca: f.k.c > 2 ? c.r : c.b, cb: c.w, z: 4 }); }
  },
  tick(V, f, a) {
    const k = f.k, c = paint(V), n = V.w.tick; a.hat = f.st === 'win'; a.slap = f.st === 'atk'; const main = k.st === OUT || k.st === BACK || k.st === FOE, s = main && V.w.shots.find(x => x.n === k.n);
    if (s) { if (n % 9 === 0) flap(V.snd, .13, .8 + s.k * .4); if (n % 2 === 0) V.fx.add({ k: 'flip_spin', p: vec(V, s.x - s.dx * .2, 1, s.z - s.dz * .2), mode: 'ground', w: .7, h: .7, w1: .5, h1: .5, life: .16, rot: n, s: rnd(0, 1), ca: c.w, cb: s.move === 'flip_f3' || k.st === FOE ? c.r : c.b, z: 1 }); if (n % 5 === 0) V.fx.add({ k: n % 10 ? 'flip_dot' : 'flip_daisy', p: vec(V, s.x, 1, s.z), v: vec(V, rnd(-.6, .6), rnd(.2, .9), rnd(-.6, .6)), g: 3, w: .15, h: .15, life: .4, rot: rnd(0, 6), ca: n % 10 ? c.b : c.w, cb: n % 10 ? c.w : c.y, z: 2 }); }
    if (k.st === FLOOR && k.t > HOME && n % 14 === 0) { slap(V.snd, .12, 1.5); V.fx.dust(k.x, k.z, 1, 1, .10); }
  },
  hit(V, e) { slap(V.snd, .45 + e.lv * .14, 1.15 - e.lv * .12); if (e.move === 'flip_f3' || e.move === 'flip_f6') { V.tag({ x: e.x, y: 1.9, z: e.z }, 'แปะ!!', e.id ? 0 : 1); frill(V, e.x, .05, e.z, 2, .4); } else if (e.lv > 1) V.tag({ x: e.x, y: 1.8, z: e.z }, 'แปะ!', e.id ? 0 : 1); },
  glow(G, f, t, time) { if (f.st === 'atk' && f.move === 'flip_h' && !f.k.go) G.set(f.k.c > 2 ? RED : BLUE).multiplyScalar(.06 + .08 * f.k.c + .05 * Math.sin(time * 26)); },
  pips: f => f.k ? f.k.c : 0,

  /* ---------- แตะที่ลอยอยู่ ทางที่จะเลี้ยวไป วงบอกจังหวะรับ และเงาแม่ ---------- */
  field({ T, i, scene, cam, shared, add, PLAIN }) {
    const bd = new Build(); slipper(bd, T, 0); const geo = bd.done(), u = { ...shared };
    const VS = `attribute vec3 color, sn; uniform float uOut; uniform vec2 uRes; varying vec3 vN, vC, vW; void main(){ vC = color; vec4 w = modelMatrix * vec4(position, 1.); vN = normalize(mat3(modelMatrix) * normal); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;
      #ifdef OUTLINE
      vec2 d = (projectionMatrix * viewMatrix * vec4(normalize(mat3(modelMatrix) * sn + 1e-6), 0.)).xy; gl_Position.xy += normalize(d + 1e-5) * uOut / uRes * 2. * min(gl_Position.w, 7.5);
      #endif
    }`, FS = `precision highp float; uniform float uInk; varying vec3 vN, vC, vW; ${SHADE}
      void main(){
        #ifdef OUTLINE
        gl_FragColor = vec4(uInk > .5 ? vec3(1.) : uInk < -.5 ? vec3(0.) : vec3(.16, .09, .13), 1.); return;
        #endif
        vec3 N = normalize(vN), V = normalize(cameraPosition - vW); float d = dot(N, ${LIGHT}), rim = 1. - max(dot(N, V), 0.); if (abs(uInk) > .5) { gl_FragColor = vec4(inkBody(vC, d, rim), 1.); return; }
        gl_FragColor = vec4(toon(vC, max(d, .28), 0., vW.y), 1.); }`;
    const mats = [[{ OUTLINE: 1 }, T.BackSide], [{}, T.DoubleSide]].map(([def, side]) => new T.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: u, defines: def, side }));
    const pair = () => mats.map(mt => { const m = new T.Mesh(geo, mt); m.frustumCulled = false; m.visible = false; m.rotation.order = 'YXZ'; scene.add(m); return m; }), shoes = Array.from({ length: 8 }, pair), put = (H, x, y, z, ry, rx, rz, s) => { for (const m of H) { m.visible = true; m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.scale.setScalar(s); } };
    // เงาใต้แตะ และวงบอกจังหวะรับ   uA: x โหมด (0 เงา 1 วงรับ 2 แตะนอนรออยู่) y ใกล้แค่ไหน z = รับได้แล้ว
    const disc = () => { const m = add(new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), PLAIN, `varying vec2 vU; uniform vec3 uA; void main(){ if (abs(uInk) > .5) discard; vec2 p = (vU * 2. - 1.) * 1.06; float r = length(p), an = atan(p.y, p.x), e = fwidth(r) * 1.4, a; vec3 c = vec3(.28, .13, .18); if (uA.x < .5) a = smoothstep(e, -e, r - .8) * .34; else { float n = uA.x > 1.5 ? 10. : 16., f = fract(an / 6.28318 * n + uTime * (uA.x > 1.5 ? .12 : .5)) - .5; vec2 q = vec2(f * 6.28318 * .86 / n, r - .86); float d = length(q) - (uA.x > 1.5 ? .075 : .085); a = smoothstep(e, 0., d); c = uA.z > .5 ? mix(vec3(1., .33, .26), vec3(1.), step(.5, fract(uTime * ${LOOK ? '3.' : '9.'}))) : uA.x > 1.5 ? vec3(.43, .51, 1.) : vec3(1., .945, .81); if (d > -.026) c = vec3(.16, .09, .13); } if (a < .04) discard; gl_FragColor = vec4(c, a); }`); m.renderOrder = 1; return m; };
    const shade = Array.from({ length: 8 }, disc), timing = disc(), dots = Array.from({ length: 13 }, () => { const m = add(new T.CircleGeometry(1, 14).rotateX(-Math.PI / 2), PLAIN, `varying vec2 vU; uniform vec3 uA; void main(){ if (abs(uInk) > .5) discard; float r = length(vU - .5) * 2.; vec3 c = r > .70 ? vec3(.16, .09, .13) : uA.x > .5 ? vec3(1., .33, .26) : vec3(1., .945, .81); gl_FragColor = vec4(c, .95); }`); m.renderOrder = 1; return m; });
    // เงาแม่: ตัวยืนเท้าเอว ผมม้วนโรล กระโปรงลายจุด แขนขวาเหวี่ยงได้ เท้าซ้ายเคาะพื้น
    const ov = (x, y, rx, ry, a = 0) => { const s = new T.Shape(); s.absellipse(x, y, rx, ry, 0, TAU, false, a); return s; }, poly = pts => { const s = new T.Shape(); pts.forEach(([x, y], j) => j ? s.lineTo(x, y) : s.moveTo(x, y)); s.closePath(); return s; };
    const body = [ov(0, 5.15, .62, .70), ...[[-.55, 5.55], [-.30, 5.88], [.02, 6.0], [.34, 5.88], [.58, 5.52], [-.68, 5.12], [.68, 5.10]].map(([x, y]) => ov(x, y, .23, .23)), poly([[-.20, 4.7], [.20, 4.7], [.95, 4.28], [.62, 2.95], [-.62, 2.95], [-.95, 4.28]]), poly([[-.62, 3.05], [.62, 3.05], [1.30, 1.05], [-1.30, 1.05]]), ...[-1.05, -.7, -.35, 0, .35, .7, 1.05].map(x => ov(x, 1.06, .20, .16)), poly([[-.62, 1.2], [-.24, 1.2], [-.28, .1], [-.56, .1]]), ov(-.55, .10, .46, .17)];
    const arm = s => [poly([[s * .72, 4.38], [s * .98, 4.20], [s * 1.78, 3.42], [s * 1.48, 3.22]]), poly([[s * 1.80, 3.50], [s * 1.52, 3.16], [s * .52, 2.90], [s * .56, 3.20]]), ov(s * 1.62, 3.34, .20, .20)], leg = [poly([[-.19, 0], [.19, 0], [.14, -1.1], [-.14, -1.1]]), ov(.16, -1.12, .48, .16)];
    const upper = [poly([[-.17, 0], [.17, 0], [.15, 1.55], [-.15, 1.55]]), ov(0, 1.62, .22, .22), ov(.05, 2.18, .30, .62)];
    const flat2 = `varying vec2 vU; uniform vec3 uA; void main(){ float al = uA.x; vec2 p = vU; vec3 c = mix(vec3(.22, .10, .24), vec3(.33, .16, .36), smoothstep(0., 6., p.y)); if (uA.y > .5) { vec2 g = fract(p * 2.2 + vec2(step(1., mod(p.y * 2.2, 2.)) * .5, 0.)) - .5; if (p.y < 3. && p.y > 1.2 && length(g) < .17) c = vec3(.45, .30, .62); vec2 e = vec2(abs(p.x) - .25, p.y - 5.10); float d = length(e) - .17, lid = uA.z > .5 ? .10 : .01; if (d < 0. && e.y < lid) { c = vec3(1., .945, .81); if (length(e - vec2(-.02, -.05)) < .065) c = vec3(.22, .10, .24); } vec2 bw = vec2(abs(p.x) - .27, p.y - 5.40 - (p.x > 0. ? .07 : 0.)); if (abs(bw.y - bw.x * .25) < .032 && abs(bw.x) < .17) c = vec3(1., .945, .81); vec2 fl = p - vec2(-.38, 3.95); float fr = length(fl), fa = atan(fl.y, fl.x); if (fr < .20 * (.72 + .28 * abs(cos(fa * 3.)))) c = fr < .065 ? vec3(1., .71, .18) : vec3(1., .945, .81); vec2 m = vec2(p.x, p.y - 4.74 + p.x * .10); if (abs(m.y) < .030 && abs(m.x) < .15) c = vec3(1., .945, .81); } if (abs(uInk) > .5) { c = uInk > 0. ? vec3(c.r > .8 ? 0. : 1.) : vec3(c.r > .8 ? 1. : 0.); } if (al < .02) discard; gl_FragColor = vec4(c, al); }`;
    const M = { body: add(new T.ShapeGeometry(body, 10), PLAIN, flat2), al: add(new T.ShapeGeometry(arm(-1), 10), PLAIN, flat2), ar: add(new T.ShapeGeometry(arm(1), 10), PLAIN, flat2), up: add(new T.ShapeGeometry(upper, 10), PLAIN, flat2), leg: add(new T.ShapeGeometry(leg, 10), PLAIN, flat2) }, parts = Object.values(M); for (const m of parts) { m.renderOrder = -1; m.material.side = T.DoubleSide; m.frustumCulled = false; }
    const all = [...shoes.flat(), ...shade, timing, ...dots, ...parts], hide = () => { for (const m of all) m.visible = false; }, P = MUM[i], off = new T.Vector3(); let last = 0; P.up = P.want = P.arm = P.hold = 0;
    return {
      hide() { hide(); P.up = P.want = P.hold = 0; },
      update(f, seen, { time, w, mind = () => true }) {
        hide(); const dt = clamp(time - last, 0, .05), k = f.k; last = time;
        // ---------- เงาแม่ โผล่หลังสนามฝั่งตรงข้ามกล้องเสมอ ----------
        P.hold = Math.max(0, P.hold - dt); if (f.k.u > 0 || P.hold > 0 || f.st === 'atk' && f.move === 'flip_u' && f.t > 27) P.want = Math.max(P.want, 1); if (f.st === 'atk' && f.move === 'flip_h' && !k.go) P.want = Math.max(P.want, [.20, .46, .68, .88][k.c]);
        P.up += (P.want - P.up) * (1 - Math.exp(-(P.want > P.up ? 9 : 5) * dt)); P.want = Math.max(0, P.want - dt * 1.5); P.arm = Math.max(0, P.arm - dt * 3.4);
        if (P.up > .03 && !f.out) {
          const yaw = Math.atan2(cam.position.x, cam.position.z), [ex, ez] = eyes.rim(w, -Math.sin(yaw) * 40, -Math.cos(yaw) * 40, 1.6 + i * .3), S = .78, y0 = -1.4 - (1 - ease(clamp(P.up, 0, 1))) * 6.6 * S, sway = Math.sin(time * 1.7) * .05; off.set(Math.cos(yaw), 0, -Math.sin(yaw)); const sx = (i ? 1 : -1) * 1.5, X = ex + off.x * sx, Z = ez + off.z * sx;
          const at = (m, x, y, r = 0) => { m.visible = true; m.position.set(X + off.x * x * S, y0 + y * S, Z + off.z * x * S); m.rotation.set(0, yaw, r, 'YXZ'); m.scale.setScalar(S); m.u.uA.value.set(.90, m === M.body ? 1 : 0, k.c > 2 || k.u === 0 && P.hold > 0 ? 1 : 0); };
          at(M.body, 0, 0, sway * .3); at(M.al, 0, 0, sway * .3); if (P.arm > 0) { const v = 1 - P.arm; at(M.up, .80, 4.2, v < .35 ? .5 + v * 1.4 : 1.0 - (v - .35) * 3.6); } else at(M.ar, 0, 0, sway * .3); at(M.leg, .42, 1.2, Math.max(0, Math.sin(time * 9)) * .16);
        }
        // ---------- แตะทุกข้าง ----------
        let n = 0; const mainHeld = k.st === HELD || k.st === FLOOR, spin = time * 17, fly = (x, y, z, s, ang) => { if (n > 7) return; put(shoes[n], x, y, z, ang, .22, .16, s); const d = shade[n]; d.visible = true; d.position.set(x, .03, z); d.scale.setScalar(.30 * s); d.u.uA.value.set(0, 0, 0); n++; };
        for (const s of w.shots) { if (!s.move.startsWith('flip_f')) continue; const c = s.move[6], big = c === '6', main = '1234'.includes(c); if (main && s.n !== k.n || !main && keeper(w, s) !== i) continue; fly(s.x, (big ? 1.25 : 1.0 + Math.sin(s.t * .22) * .07) + (big || c === '5' ? 1.05 * (1 - ease(clamp((s.t - 6) / 18, 0, 1))) : 0), s.z, big ? 3.6 : c === '3' ? 2.2 : c === '5' ? 1.15 : 1.5, big ? Math.atan2(s.dx, s.dz) + Math.sin(time * 6) * .15 : spin * (.8 + s.k * .4) + s.n); if (big) { for (const m of shoes[n - 1]) m.rotation.x = -.5 + Math.sin(time * 9) * .1; } }
        if (f.out) return;
        if (k.st === FLOOR) { const hop = k.t > HOME ? Math.abs(Math.sin(k.t * .225)) * .5 : 0, lift = k.t < 10 ? Math.sin(k.t / 10 * 3.14) * .5 : 0; put(shoes[7], k.x, .06 + hop + lift, k.z, k.t > HOME ? Math.atan2(f.x - k.x, f.z - k.z) : k.x * 3 + k.z, k.t < 10 ? k.t * .63 : -hop * .8, 0, 1.25); const d = shade[7]; d.visible = true; d.position.set(k.x, .034, k.z); d.scale.setScalar(.62); d.u.uA.value.set(2, 0, 0); }
        if (k.st === HELD) { const o = w.f[k.by]; if (o) { const v = clamp(o.t / 13, 0, 1), a = o.face - .35 - v * .5, r = .62 - v * .9; put(shoes[7], o.x + Math.sin(a) * r, 1.42 + v * .12, o.z + Math.cos(a) * r, o.face + v * 6, -1.0, 0, 1.35); } }
        if (k.st === LOST && k.t > 78) put(shoes[7], f.x, 2.2 + (100 - k.t) * .22, f.z, time * 9, .4, 0, 1.3); // ข้างใหม่ตกลงมาจากฟ้า
        const s = w.shots.find(x => x.n === k.n && '134'.includes(x.move[6]) && x.move.startsWith('flip_f')); // วงบอกจังหวะรับ หดลงมาถึงตัวพอดีตอนรับได้
        if (s && !s.hits.length) { const o = w.f.reduce((b, q) => q.id === s.by || q.out ? b : !b || Math.hypot(q.x - s.x, q.z - s.z) < Math.hypot(b.x - s.x, b.z - s.z) ? q : b, null), e = o ? Math.hypot(o.x - s.x, o.z - s.z) : 9, to = o && (o.x - s.x) * s.dx + (o.z - s.z) * s.dz > 0; if (to && e < 4.2 && (!o.id || mind())) { timing.visible = true; timing.position.set(o.x, .036, o.z); timing.scale.setScalar(.55 + Math.max(0, e - REACH) * .55); timing.u.uA.value.set(1, 0, e < REACH + .7 ? 1 : 0); } }
        // ทางที่แตะจะเลี้ยวไป เป็นลายจุดบนพื้น
        const mv = f.st === 'atk' ? f.move : '', o = prey(w, f); if (o && !k.go && ((mv === 'flip_s' || mv === 'flip_r') && f.t < 17 && f.t > 3 || mv === 'flip_h')) { const big = k.c > 2, turn = big ? .095 : .050, v = (big ? 11.4 : 10.4) / 60; let x = f.x, z = f.z, a = Math.atan2(o.x - x, o.z - z) + k.e * (mv === 'flip_r' ? 1.15 : .42), j = 0; for (let q = 1; q < 80 && j < dots.length; q++) { const d = Math.atan2(Math.sin(Math.atan2(o.x - x, o.z - z) - a), Math.cos(Math.atan2(o.x - x, o.z - z) - a)); a += clamp(d, -turn, turn); x += Math.sin(a) * v; z += Math.cos(a) * v; if (Math.hypot(o.x - x, o.z - z) < .5) break; if (q % 4 === 0) { const m = dots[j++]; m.visible = q < f.t * 7; m.position.set(x, .037, z); m.scale.setScalar((big ? .19 : .145) * (1 + .3 * Math.sin(time * 12 - j))); m.u.uA.value.set(big ? 1 : 0, 0, 0); } } }
      },
    };
  },
  photo: {
    atk: [1.5, { 0: 'atk', 8: 'atk', 19: 'atk' }, [5, 14, 30, 38]], skill: [4.6, { 0: 'skill' }, [12, 19, 30, 44]], hold: [5.4, { 0: 'skill+hold' }, [12, 20, 28, 40]], dash: [4.6, { 0: 'run', 22: 'run,atk' }, [27, 34, 40, 50]], rskill: [5, { 0: 'run', 16: 'run,skill' }, [28, 35, 46, 60]],
    recall: [4, { 0: 'skill', 60: 'skill' }, [40, 56, 68, 84]], jatk: [1.5, { 0: 'jump', 8: 'atk' }, [16, 21, 28, 40]], jskill: [3, { 0: 'jump', 8: 'skill' }, [16, 21, 30, 50]], gatk: [1.5, { 2: 'guard,atk' }, [6, 13, 21, 28], 'atk'], gskill: [3, { 2: 'guard,skill' }, [10, 18, 26, 40]], ult: [4, { 0: 'ult' }, [22, 32, 60, 100]],
  },
};
