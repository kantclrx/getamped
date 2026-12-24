// ภาพของกระบวยจันทร์กลับด้าน: กระบวยไม้ไผ่ด้ามยาว ตักจันทร์เสี้ยวไว้ในถ้วย มี "น้องหงาย" ปลาจันทร์ตัวกลมลอยหงายท้องอยู่ข้างใน
// ภาษาภาพ = กระดาษตัดเป็นน้ำ: ขอบหยักเหมือนกลีบ วงซ้อนวง หยดน้ำ เสี้ยวจันทร์   น้ำเขียวขวดเข้ม จันทร์ขาวมุก ครีบส้มปะการัง
// เงาปลายทางของทุกคนอ่านจากตำแหน่งจริงกับกลางบ่อ เส้นจุดผ่ากลางบ่อบอกกติกาเอง: ใครอยู่ตรงนี้ จะไปโผล่ตรงนั้น
import { eyes, ground, under } from '../maps.js';
import { SHADE, LIGHT } from '../look.js'; import { Build } from '../rig.js'; import { WHO, SHAPE } from '../crew.js'; import { LOOK } from '../style.js'; import { WIDE, WARN, MOON, CORE, FULL, HOP, mirror } from './pool.js';
const DEEP = '#0b3f40', SEA = '#147a6c', FOAM = '#a9ecd2', PEARL = '#fbf6e4', CORAL = '#ff7a55', BAMBOO = '#d9b264', DARK = '#0a2a30', TAU = 6.283;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a), ease = u => u * u * (3 - 2 * u);

/* ---------- ท่าทาง: ถือด้ามยาวสองมือเหมือนคนตักน้ำ ---------- */
const low = { h: [0, .54, .0], hr: [.10, 0, 0], c: [.26, 0, 0], n: [-.12, 0, 0], r: [-.28, .09, -.24], l: [.26, .09, .28], rp: .5 };
const BEHIND = { h: [-.03, .58, -.16], hr: [.02, -.95, 0], c: [.08, -.55, 0], n: [0, 1.35, 0], R: [-.56, 1.02, -.34], L: [-.10, 1.14, .34], W: [-.50, -.10, -.86], r: [-.24, .09, -.38], l: [.22, .09, .30] };
const SWEEP = (a, b) => [[a, { h: [0, .62, .04], hr: [.02, 1.3, .04], c: [.12, .35, 0], n: [0, -.3, 0], R: [-.62, 1.06, .34], L: [-.20, .98, .46], W: [-.94, -.18, .30], r: [-.24, .09, .02], l: [.24, .20, .08], lp: .6, rs: 1.3 }, 'in'], [b, { h: [0, .62, .04], hr: [.02, 7.58, -.04], c: [.12, .35, 0], n: [0, -.3, 0], R: [-.62, 1.06, .34], L: [-.20, .98, .46], W: [-.94, -.18, .30], r: [-.24, .09, .02], l: [.24, .20, .08], lp: .6, rs: 1.3 }, 'io']];
const RAISE = { h: [0, .80, -.02], hr: [-.12, -.15, 0], c: [-.26, 0, 0], n: [-.42, .1, 0], R: [-.18, 1.86, .10], L: [.10, 1.62, .16], W: [.05, .98, .10], r: [-.26, .09, -.14], l: [.26, .09, .16] };
const poses = {
  rest: { h: [0, .71, 0], hr: [0, .32, 0], c: [.04, .10, 0], n: [.04, -.38, 0], R: [-.26, .98, .30], L: [.10, .86, .38], W: [-.18, .80, .56], r: [-.22, .09, .15], l: [.23, .09, -.16], lp: .2 },
  guard: { h: [0, .57, -.07], hr: [.05, .1, 0], c: [.22, .1, 0], n: [.10, -.15, 0], R: [-.24, .88, .46], L: [.16, 1.26, .44], W: [.52, .84, .10], r: [-.27, .09, -.22], l: [.24, .09, .26], rp: .4 },
  stride(out, s, c, run) { if (run) { out.set([-.30, 1.00 + Math.abs(c) * .05, .08 + s * .10, .22, 1.06, .30 + s * .10], 12); out.set([-.34, .62, -.70], 32); } else { out.set([-.27, .98 + Math.abs(c) * .03, .28, .10, .88, .36], 12); out.set([-.18, .80, .56], 32); } }, // วิ่งแบกด้ามไว้ข้างหลัง
  adjust(out, f, t, time) {
    const k = f.k;
    if (f.st === 'idle') { const u = t % 210; if (u > 120 && u < 175) { const a = Math.sin((u - 120) / 55 * Math.PI); out[9] += a * .30; out[33] -= a * .30; out[34] += a * .35; } } // ก้มดูปลาในกระบวย
    if (k?.f > 0 && ['idle', 'walk', 'run'].includes(f.st)) { const j = Math.sin(time * 16) * .12; out[12] += j; out[14] += Math.cos(time * 16) * .10; } // กวนน้ำ
    if (f.st === 'atk' && f.move === 'pool_b' && t < 30) { const j = Math.sin(time * 34) * .015 * (t / 30); out[13] += j; out[1] -= Math.abs(j); }
    if (f.st === 'win') { const j = Math.abs(Math.sin(t * .11)); out.set([-.24, 1.24 + j * .12, .52, .04, 1.02 + j * .12, .46], 12); out.set([-.04, .96, .26], 32); out[9] = -.12; }
  },
  kneel: {
    pool_j: { h: [0, .34, -.04], hr: [.12, 0, 0], c: [.30, 0, 0], n: [-.25, 0, 0], R: [-.10, .62, .44], L: [.08, .74, .34], W: [0, -.45, .90], r: [-.30, .10, -.14], l: [.26, .10, .28], rp: .6 },
    pool_v: { h: [0, .30, -.02], hr: [.10, 0, 0], c: [.34, 0, 0], n: [-.3, 0, 0], R: [-.34, .54, .30], L: [.36, .44, .32], W: [-.2, -.5, .8], r: [-.28, .10, -.16], l: [.28, .10, .10] },
  },
  side: {},
  moves: {
    pool_1: [[4, { h: [-.02, .67, -.08], hr: [0, -.5, 0], c: [-.04, -.35, 0], n: [0, .8, 0], R: [-.40, 1.46, -.04], L: [-.10, 1.36, .22], W: [-.20, .78, -.60], r: [-.20, .09, -.18], l: [.20, .09, .20] }, 'out'], [7, { h: [.02, .60, .16], hr: [.14, .3, 0], c: [.26, .25, 0], n: [-.16, -.5, 0], R: [-.10, 1.00, .66], L: [.06, .90, .44], W: [.04, -.10, 1], r: [-.18, .09, -.32], l: [.19, .09, .36], rp: .6, rs: 1.3 }, 'in'], [14, { h: [.02, .61, .13], hr: [.12, .3, 0], c: [.24, .25, 0], n: [-.16, -.5, 0], R: [-.10, .94, .60], L: [.06, .86, .40], W: [.04, -.26, .96], r: [-.18, .09, -.32], l: [.19, .09, .36], rp: .6 }, 'out']],
    pool_2: [[4, { h: [.03, .62, .02], hr: [.06, .75, 0], c: [.14, .5, 0], n: [0, -1.05, 0], R: [.26, .96, .24], L: [.42, 1.08, .16], W: [.92, .10, .30] }, 'out'], [7, { h: [-.02, .64, .20], hr: [.04, -.3, 0], c: [.08, -.35, 0], n: [-.05, .6, 0], R: [-.18, 1.06, .72], L: [.04, 1.02, .52], W: [-.34, .06, .94], r: [-.22, .09, .36], l: [.20, .09, -.32], lp: .6, rs: 1.3 }, 'in'], [15, { h: [-.03, .65, .14], hr: [.04, -.75, 0], c: [.08, -.5, 0], n: [-.05, 1.05, 0], R: [-.58, 1.04, .30], L: [-.24, 1.08, .44], W: [-.92, .14, .16], r: [-.22, .09, .36], l: [.20, .09, -.32], lp: .6 }, 'out']],
    pool_3: [[8, { h: [-.02, .46, -.04], hr: [.18, -.4, 0], c: [.40, -.3, 0], n: [-.3, .7, 0], R: [-.34, .60, .10], L: [-.04, .74, .30], W: [-.16, -.70, .40], r: [-.27, .09, -.24], l: [.23, .09, .24], rp: .5 }, 'out'], [11, { h: [.02, .80, .16], hr: [-.08, .3, 0], c: [-.16, .2, 0], n: [-.25, -.4, 0], R: [-.08, 1.40, .70], L: [.08, 1.16, .54], W: [.06, .76, .64], r: [-.18, .14, -.30], l: [.18, .09, .34], rp: 1, rs: 1.4 }, 'in'], [19, { h: [.02, .84, .08], hr: [-.18, .4, 0], c: [-.34, .2, 0], n: [-.35, -.4, 0], R: [-.06, 1.88, .16], L: [.12, 1.64, .24], W: [.08, .90, -.42], r: [-.18, .18, -.26], l: [.18, .09, .30], rp: 1 }, 'out']],
    // เท: ชูกระบวยรับแสงจันทร์ แล้วคว่ำลงตรงหน้า
    pool_s: [[11, RAISE, 'out'], [17, { h: [.02, .58, .20], hr: [.18, .2, 0], c: [.32, .2, 0], n: [-.22, -.3, 0], R: [-.12, 1.22, .74], L: [.10, 1.08, .52], W: [.08, -.42, .90], r: [-.20, .10, -.40], l: [.20, .09, .44], rp: .8, rs: 1.2 }, 'in'], [28, { h: [.02, .60, .16], hr: [.16, .2, 0], c: [.30, .2, 0], n: [-.22, -.3, 0], R: [-.14, 1.16, .70], L: [.08, 1.04, .50], W: [.30, -.60, .74], r: [-.20, .10, -.38], l: [.20, .09, .42], rp: .8 }, 'io']],
    pool_b: [[10, { h: [0, .62, -.06], hr: [.02, .2, 0], c: [.10, 0, 0], n: [-.2, 0, 0], R: [-.30, 1.30, .28], L: [.20, 1.30, .30], W: [-.1, .9, .3], r: [-.30, .09, -.08], l: [.30, .09, .10] }, 'out'], [26, { ...RAISE, h: [0, .84, -.06], hr: [-.20, -.1, 0] }, 'out'], [30, { h: [0, .44, .10], hr: [.26, 0, 0], c: [.46, 0, 0], n: [-.4, 0, 0], R: [-.12, .74, .66], L: [.10, .70, .50], W: [0, -.62, .78], r: [-.32, .09, -.26], l: [.30, .09, .30], rp: .8, rs: 1.3 }, 'in'], [42, { h: [0, .46, .08], hr: [.24, 0, 0], c: [.44, 0, 0], n: [-.4, 0, 0], R: [-.12, .74, .64], L: [.10, .70, .48], W: [0, -.62, .78], r: [-.32, .09, -.26], l: [.30, .09, .30], rp: .8 }, 'io']],
    // สั่งพลิก: หมุนกระบวยเป็นวงแล้วคว่ำมือ
    pool_f: [[6, { h: [0, .66, -.04], hr: [0, .1, 0], c: [.06, 0, 0], n: [.05, 0, 0], R: [-.10, 1.42, .44], L: [.14, 1.18, .42], W: [.30, .90, .30] }, 'out'], [12, { h: [0, .58, .06], hr: [.08, -.2, 0], c: [.22, 0, 0], n: [.06, .1, 0], R: [-.22, 1.10, .56], L: [.08, 1.02, .52], W: [-.52, -.62, .56], r: [-.26, .09, -.16], l: [.26, .09, .20] }, 'in'], [20, { h: [0, .60, .05], hr: [.06, .2, 0], c: [.20, 0, 0], n: [.06, -.1, 0], R: [-.10, 1.08, .58], L: [.14, 1.02, .50], W: [.42, -.66, .60], r: [-.26, .09, -.16], l: [.26, .09, .20] }, 'io']],
    pool_k: [[4, { h: [0, .70, -.08], hr: [-.04, -.2, 0], c: [.08, 0, 0], n: [.1, .1, 0], R: [-.44, 1.10, .16], L: [.04, 1.20, .40], W: [-.4, .8, .1], r: [-.16, .28, -.40], l: [.18, .09, .04], rp: 1 }, 'out'], [8, { h: [0, .68, .08], hr: [-.24, .1, 0], c: [.10, 0, 0], n: [.2, 0, 0], R: [-.50, 1.10, -.10], L: [-.02, 1.22, .34], W: [-.6, .7, -.2], r: [-.04, .26, .84], l: [.16, .09, -.08], rp: -.4, fs: 1.25 }, 'in'], [16, { h: [0, .69, .06], hr: [-.16, .1, 0], c: [.08, 0, 0], n: [.15, 0, 0], R: [-.48, 1.08, -.06], L: [.0, 1.20, .34], W: [-.5, .75, -.1], r: [-.06, .20, .64], l: [.16, .09, -.08], rp: -.3 }, 'out']],
    pool_d: [[7, { ...BEHIND, h: [0, .50, -.10] }, 'out'], [10, { h: [0, .34, .06], hr: [-.42, .2, 0], c: [.30, .1, 0], n: [.25, -.2, 0], R: [-.18, .72, .72], L: [.06, .84, .46], W: [.10, -.12, .99], r: [-.10, .12, .76], l: [.22, .12, -.22], rp: -.4, lp: 1.2, rs: 1.3 }, 'in'], [20, { h: [0, .34, .06], hr: [-.40, .2, 0], c: [.30, .1, 0], n: [.25, -.2, 0], R: [-.18, .76, .70], L: [.06, .86, .44], W: [.10, .06, .99], r: [-.10, .12, .74], l: [.22, .12, -.22], rp: -.4, lp: 1.2 }, 'io'], [32, { ...low, R: [-.24, .92, .44], L: [.10, .86, .40], W: [-.1, .5, .8] }, 'out']],
    pool_r: [[13, BEHIND, 'out'], ...SWEEP(18, 29), [40, { ...low, h: [0, .58, .04], hr: [.06, 6.5, 0], R: [-.24, .98, .46], L: [.08, .90, .42], W: [0, .3, .95] }, 'out']],
    pool_j: [[8, { h: [0, .92, 0], hr: [-.12, 0, 0], c: [-.16, 0, 0], n: [.2, 0, 0], R: [-.12, 1.84, -.10], L: [.12, 1.70, .02], W: [0, .60, -.80], r: [-.18, .52, -.20], l: [.18, .60, .14], rp: 1 }, 'out'], [12, { h: [0, .92, -.06], hr: [.24, 0, 0], c: [.34, 0, 0], n: [-.1, 0, 0], R: [-.10, 1.00, .56], L: [.08, 1.08, .40], W: [0, -.78, .62], r: [-.18, .72, -.40], l: [.18, .82, -.14], rp: 1.3, lp: 1.2, rs: 1.4 }, 'in']],
    // ดำน้ำหัวลง
    pool_v: [[8, { h: [0, 1.02, 0], hr: [.5, 0, 0], c: [.5, 0, 0], n: [.3, 0, 0], R: [-.28, .92, .40], L: [.28, .92, .40], W: [-.2, .4, .9], r: [-.14, .86, .16], l: [.14, .86, .16] }, 'out'], [12, { h: [0, 1.12, -.10], hr: [2.7, 0, 0], c: [-.10, 0, 0], n: [-.3, 0, 0], R: [-.10, .30, .16], L: [.10, .28, .16], W: [.1, -.98, .1], r: [-.10, 1.86, -.20], l: [.10, 1.80, -.10], rs: 1.2 }, 'in']],
    pool_v2: [[5, { h: [0, .26, 0], hr: [.1, -.6, 0], c: [.4, 0, 0], n: [-.4, .5, 0], R: [-.30, .40, .20], L: [-.02, .50, .30], W: [-.3, -.6, .6], r: [-.28, .10, -.14], l: [.28, .10, .14] }, 'out'], [9, { h: [0, 1.06, 0], hr: [-.14, 1.2, 0], c: [-.24, 0, 0], n: [-.4, -.4, 0], R: [-.12, 2.02, .16], L: [.10, 1.82, .18], W: [.05, .98, .12], r: [-.14, .34, -.16], l: [.16, .52, .10], lp: 1.1, rs: 1.5 }, 'in'], [16, { h: [0, .96, 0], hr: [-.10, 2.4, 0], c: [-.20, 0, 0], n: [-.35, 0, 0], R: [-.18, 1.96, .10], L: [.08, 1.78, .16], W: [.0, .98, .10], r: [-.14, .24, -.16], l: [.16, .38, .10], lp: 1.1 }, 'io'], [28, { ...low, hr: [.1, 6.283, 0], h: [0, .54, .02], R: [-.26, .90, .36], L: [.08, .84, .38], W: [-.1, .4, .9] }, 'out']],
    pool_g: [[3, { h: [0, .60, -.08], hr: [.04, .25, 0], c: [.12, .1, 0], n: [.10, -.3, 0], R: [-.10, .98, .52], L: [.20, 1.24, .46], W: [.30, .94, .12], r: [-.26, .09, -.26], l: [.24, .09, .28], rs: 1.1 }, 'out'], [15, { h: [0, .60, -.09], hr: [.04, .25, 0], c: [.12, .1, 0], n: [.10, -.3, 0], R: [-.10, 1.0, .52], L: [.20, 1.25, .46], W: [.30, .94, .12], r: [-.26, .09, -.26], l: [.24, .09, .28] }, 'io'], [30, { ...low, h: [0, .58, .02], R: [-.24, .84, .40], L: [.10, .82, .40], W: [-.2, .3, .9] }, 'io']],
    pool_g2: [[3, BEHIND, 'out'], [6, { h: [.02, .62, .28], hr: [.12, .35, 0], c: [.16, .35, 0], n: [-.2, -.6, 0], R: [-.12, 1.04, .84], L: [.06, 1.0, .60], W: [.05, .20, .98], r: [-.20, .12, -.44], l: [.20, .09, .48], rp: 1, rs: 1.45 }, 'in'], [18, { h: [.02, .70, .20], hr: [.0, .5, 0], c: [-.02, .4, 0], n: [-.2, -.7, 0], R: [-.04, 1.50, .62], L: [.12, 1.30, .48], W: [.1, .86, .50], r: [-.20, .10, -.40], l: [.20, .09, .44], rp: .9 }, 'out']],
    // ยกกระบวยครอบหัวตัวเอง
    pool_w: [[5, { ...low, h: [0, .52, -.04], R: [-.12, 1.52, .16], L: [.10, 1.34, .24], W: [.30, .20, -.92], r: [-.32, .09, -.10], l: [.32, .09, .12] }, 'out'], [18, { ...low, h: [0, .50, -.05], R: [-.12, 1.50, .16], L: [.10, 1.32, .24], W: [.30, .22, -.92], r: [-.32, .09, -.10], l: [.32, .09, .12] }, 'io'], [34, { ...low, h: [0, .56, .02], R: [-.24, .90, .36], L: [.10, .84, .38], W: [-.2, .4, .9] }, 'io']],
    pool_w2: [[6, { h: [-.02, .54, -.10], hr: [.10, -.8, 0], c: [.24, -.5, 0], n: [-.1, 1.2, 0], R: [-.50, .82, -.16], L: [-.10, .94, .28], W: [-.5, -.5, -.6], r: [-.24, .09, -.28], l: [.22, .09, .26] }, 'out'], [10, { h: [.02, .68, .26], hr: [.04, .5, 0], c: [.04, .4, 0], n: [-.2, -.8, 0], R: [.02, 1.24, .82], L: [.16, 1.10, .58], W: [.20, .46, .86], r: [-.20, .12, -.42], l: [.20, .09, .46], rp: 1, rs: 1.5 }, 'in'], [22, { h: [.02, .74, .18], hr: [-.06, .8, 0], c: [-.14, .5, 0], n: [-.25, -1.1, 0], R: [.14, 1.66, .44], L: [.26, 1.42, .40], W: [.4, .88, .1], r: [-.20, .12, -.38], l: [.20, .09, .42], rp: .9 }, 'out']],
    pool_u: [[9, { ...low, h: [0, .48, 0], c: [.42, 0, 0], n: [.1, 0, 0], R: [-.16, .72, .42], L: [.08, .74, .40], W: [0, -.60, .80] }, 'out'], [19, { ...RAISE, h: [0, .88, -.04], hr: [-.20, 0, 0], n: [-.55, 0, 0], R: [-.14, 2.02, .08], L: [.40, 1.56, .10], W: [.02, 1, .02] }, 'in'], [28, { ...RAISE, h: [0, .88, -.04], hr: [-.20, 0, 0], n: [-.55, 0, 0], R: [-.14, 2.02, .08], L: [.44, 1.60, .08], W: [.02, 1, .02] }, 'io'], [33, { h: [0, .50, .16], hr: [.20, 0, 0], c: [.36, 0, 0], n: [-.45, 0, 0], R: [-.10, .92, .78], L: [.52, 1.36, -.18], W: [0, -.70, .72], r: [-.30, .09, -.34], l: [.28, .09, .40], rp: .8, rs: 1.5 }, 'in'], [54, { h: [0, .54, .12], hr: [.16, 0, 0], c: [.30, 0, 0], n: [-.45, 0, 0], R: [-.10, .96, .74], L: [.50, 1.34, -.16], W: [0, -.62, .78], r: [-.30, .09, -.34], l: [.28, .09, .40], rp: .8 }, 'io']],
  },
};

/* ---------- รูปวาดเอฟเฟกต์ ---------- */
const particles = {
  // หยดน้ำตัดกระดาษ
  pool_drop: `vec2 q = p; q.y += .18; float k = smoothstep(-.1, 1., q.y); float d = length(vec2(q.x * (1. + k * 2.6), q.y * .86)) - .55; a = sm(d); c = d > -.10 ? vec3(.04, .16, .19) : length(p - vec2(-.16, -.30)) < .15 ? vec3(1., .98, .92) : p.x > .06 ? vB : vA;`,
  // วงน้ำขอบกลีบซ้อนสองชั้น
  pool_ring: `float g = 1. - pow(1. - t, 2.6), sc = .045 * abs(sin(an * 9. + s * 6.)), R = mix(.25, .90, g) + sc, w = .16 * (1. - t); float d = abs(r - R) - w, d2 = abs(r - R * .62) - w * .45; a = max(sm(d), sm(d2)); c = d > -.022 && d2 > -.018 ? vec3(.04, .16, .19) : r > R ? vB : vA;`,
  // มงกุฎน้ำกระเซ็น: กลีบเสี้ยวจันทร์เรียงรอบ
  pool_crown: `float n = 9., f = fract(an / 6.28318 * n + s) - .5, up = t < .3 ? t / .3 : 1., R = .40 + .52 * up; vec2 q = vec2(f * 2., (r - R * .72) / .34); float d = max(length(q) - .92, .74 - length(q - vec2(.42, .10))); a = sm(d) * step(t, .55 + .45 * fract(s * 7. + floor(an / 6.28318 * n + s) * .37)); c = d > -.09 ? vec3(.04, .16, .19) : q.x < -.35 ? vB : vA;`,
  // ทางฟาด: แถบน้ำขอบหยัก มีลายเส้นตัดในเนื้อ
  pool_arc: `float dir = sign(s), q = fract(dir * an / 6.28318 + .5), head = smoothstep(0., .42, t) * .66 + .14, tail = smoothstep(.30, 1., t) * .74 + .08, u = (q - tail) / max(.001, head - tail), e = smoothstep(0., .25, u) * smoothstep(1., .92, u), w = .17 * e; float R = .74 + .05 * abs(sin(q * 60.)) * e; float d = r > .74 ? r - R - w * .55 : .74 - w - r; a = sm(d) * step(0., u) * step(u, 1.); float l = abs(r - .70) - .012; c = d > -.022 ? vec3(.04, .16, .19) : l < 0. && fract(q * 14.) > .3 ? vec3(1., .98, .92) : r > .74 ? vA : vB;`,
  // เสี้ยวจันทร์
  pool_moon: `float d = max(r - .86, .70 - length(p - vec2(.34, .16))); a = sm(d) * (1. - smoothstep(.7, 1., t)); c = d > -.06 ? vec3(.04, .16, .19) : p.x < -.5 ? vB : vA;`,
  // เสาน้ำพุ่ง: ลำต้นหยักบานที่ยอด
  pool_spout: `float y = p.y * .5 + .5, h = t < .25 ? t * 4. : 1., w = (.22 + .42 * pow(y / max(h, .01), 3.) + .05 * abs(sin(y * 18. - t * 20.))) * (1. - t * .7); float d = max(abs(p.x) - w, y - h * .94 + .06 * abs(sin(p.x * 9.))); d = max(d, -(y - smoothstep(.35, 1., t))); a = sm(d); c = d > -.05 ? vec3(.04, .16, .19) : abs(p.x + .05) < w * .3 ? vec3(1., .98, .92) : p.x > w * .2 ? vB : vA;`,
};

/* ---------- เสียง: ปุ๋งของน้ำกับไม้เคาะ ---------- */
const bloop = (s, f = 300, v = .22, n = 1, gap = .07) => { if (!s.ready()) return; for (let i = 0; i < n; i++) s.tone(f * (1 + i * .22), f * (2.3 + i * .3), .09, v, { type: 'sine', dirty: false, wet: .25, at: i * gap }); };
const splash = (s, v = .4, k = 1) => { if (!s.ready()) return; s.noise(2600 * k, 700, .30, v, { q: .7, wet: .3 }); s.tone(150 * k, 60, .16, v * .8, { type: 'sine' }); s.noise(5200, 2600, .22, v * .35, { at: .06, q: 1.2, wet: .4 }); };
const wood = (s, k = 1, v = .3) => { if (!s.ready()) return; s.tone(520 * k, 400 * k, .06, v, { type: 'triangle' }); s.noise(1500 * k, 700, .03, v * .8, { q: 3 }); };
const gong = (s, k = 1, v = .2) => { if (!s.ready()) return; for (const [m, a] of [[1, 1], [1.51, .55], [2.76, .35]]) s.tone(196 * k * m, 194 * k * m, 1.0, v * a, { type: 'sine', dirty: false, wet: .5 }); };

let tint = null; const paint = V => tint ||= Object.fromEntries(Object.entries({ d: DEEP, s: SEA, f: FOAM, p: PEARL, c: CORAL, k: DARK }).map(([n, c]) => [n, new V.T.Color(c)]));
const vec = (V, x, y, z) => new V.T.Vector3(x, y, z);
const drops = (V, x, y, z, n, o = {}) => { const c = paint(V), { sp = 2.8, up = 4.5, s = .11, A = 'f', B = 's', life = .7, r = .15 } = o; for (let i = 0; i < n * V.fx.q; i++) { const q = rnd(.6, 1.3) * s; V.fx.add({ k: 'pool_drop', p: vec(V, x + rnd(-r, r), y, z + rnd(-r, r)), v: vec(V, rnd(-sp, sp), rnd(.35, 1) * up, rnd(-sp, sp)), g: 13, drag: .4, w: q, h: q * 1.25, w1: q * .7, h1: q, life: rnd(.6, 1) * life, ca: c[A], cb: c[B], z: 5 }); } };
const ring = (V, x, z, R, life = .45, A = 'f', B = 's', y = .05) => { const c = paint(V); V.fx.add({ k: 'pool_ring', p: vec(V, x, y, z), mode: 'ground', w: R, h: R, w1: R * 1.12, h1: R * 1.12, life, s: rnd(0, 1), ca: c[A], cb: c[B], z: 3 }); };
const crown = (V, x, z, R, life = .4, A = 'p', B = 's', y = .08) => { const c = paint(V); V.fx.add({ k: 'pool_crown', p: vec(V, x, y, z), mode: 'ground', rot: rnd(0, 6), w: R * .8, h: R * .8, w1: R * 1.15, h1: R * 1.15, life, s: rnd(0, .1), ca: c[A], cb: c[B], z: 4 }); };
const spout = (V, x, z, H, life = .45, w = .5, A = 'f', B = 's') => { const c = paint(V); V.fx.add({ k: 'pool_spout', p: vec(V, x, H * .5, z), w, h: H * .5, w1: w * 1.1, h1: H * .52, life, ca: c[A], cb: c[B], z: 4, pull: -.5 }); };
const arc = (V, f, R, dir, life, A = 'f', B = 's', y = 1) => { const c = paint(V); V.fx.add({ k: 'pool_arc', p: vec(V, f.x + Math.sin(f.face) * .15, f.y + y, f.z + Math.cos(f.face) * .15), mode: 'ground', rot: Math.PI - f.face + (dir > 0 ? Math.PI * .5 : -Math.PI * .5), w: R, h: R, w1: R * 1.06, h1: R * 1.06, life, s: dir * .5, ca: c[A], cb: c[B], z: 6 }); };
const upArc = (V, f, R, dir, life, A = 'f', B = 's') => { const c = paint(V), n = vec(V, Math.cos(f.face), 0, -Math.sin(f.face)); V.fx.add({ k: 'pool_arc', p: vec(V, f.x + Math.sin(f.face) * .35, f.y + 1, f.z + Math.cos(f.face) * .35), n, mode: 'wall', w: R, h: R, w1: R * 1.08, h1: R * 1.08, life, s: dir * .9, ca: c[A], cb: c[B], z: 6 }); };
const cup = a => { const e = a.m[15].elements; return { x: e[12] + e[4] * .92, y: e[13] + e[5] * .92, z: e[14] + e[6] * .92 }; };
const mine = (V, e, good) => good ? (e.id ? 0 : 1) : (e.id ? 1 : 0);

/* ---------- น้องหงาย: ปลาจันทร์ตัวกลม ท้องขึ้นฟ้า (+y = หัว, up = ทิศหลังปลา) ---------- */
function fish(b, T, bone, s, at = [0, 0, 0]) {
  const ball = new T.SphereGeometry(1, 14, 10), fin = new T.ConeGeometry(1, 1, 7), put = (g, c, p, sc, rot = [0, 0, 0]) => b.add(g, c, { bone, at: p.map((v, i) => v * s + at[i]), scale: sc.map(v => v * s), rot });
  put(ball, PEARL, [0, 0, 0], [.85, 1, .92]); put(ball, FOAM, [0, -.12, .30], [.72, .82, .72]); // ท้องสีน้ำอยู่ด้านบน เพราะว่ายหงาย
  for (const q of [-1, 1]) { put(ball, '#ffffff', [q * .62, .42, -.12], [.26, .28, .30]); put(ball, DARK, [q * .78, .50, -.16], [.12, .16, .17]); put(ball, CORAL, [q * .58, .66, .26], [.12, .08, .12]); put(fin, CORAL, [q * .98, -.10, .10], [.24, .62, .10], [0, 0, q * -1.9]); }
  put(ball, CORAL, [0, .98, .02], [.20, .10, .13]); put(ball, DARK, [0, 1.05, .02], [.11, .06, .06]); // ปากจู๋
  put(fin, CORAL, [0, -.10, -1.04], [.30, .62, .12], [-1.9, 0, 0]); for (const q of [-1, 1]) put(fin, CORAL, [q * .30, -1.22, 0], [.26, .72, .10], [0, 0, q * .55 + Math.PI]); // ครีบหลังชี้ลง หางแฉก
}

export default {
  id: 'pool', colors: [FOAM, SEA, CORAL], dark: '#0d4a4a', portrait: .5, poses, particles, reach: .95, trail: { width: .17, kind: 1 },
  gear(b, { T }) {
    const tube = new T.CylinderGeometry(1, 1, 1, 12), ball = new T.SphereGeometry(1, 16, 10), bowl = new T.SphereGeometry(1, 18, 10, 0, TAU, Math.PI * .5, Math.PI * .5), ringG = new T.TorusGeometry(1, .13, 8, 22);
    // ด้ามไผ่เป็นข้อ ปลายผูกเชือกแดง ถ้วยใหญ่สีเขียวขวด ขอบมุก มีน้ำกับจันทร์เสี้ยว
    b.add(tube, BAMBOO, { bone: 15, at: [0, .16, 0], scale: [.032, 1.12, .032] }); for (const y of [-.34, -.08, .20, .46]) b.add(tube, '#b98a3e', { bone: 15, at: [0, y, 0], scale: [.041, .035, .041] });
    b.add(ball, CORAL, { bone: 15, at: [0, -.42, 0], scale: [.050, .050, .050] }); b.add(tube, CORAL, { bone: 15, at: [.03, -.54, .0], scale: [.014, .18, .014], rot: [0, 0, .2] });
    b.add(bowl, SEA, { bone: 15, at: [0, .92, .02], scale: [.235, .215, .235], rot: [-Math.PI / 2, 0, 0] }); b.add(bowl, SEA, { bone: 15, at: [0, .92, .02], scale: [.225, .200, .225], rot: [-Math.PI / 2, 0, 0] });
    b.add(ringG, PEARL, { bone: 15, at: [0, .92, .02], scale: [.232, .232, .20] }); b.add(tube, FOAM, { bone: 15, at: [0, .92, .035], scale: [.205, .02, .205], rot: [Math.PI / 2, 0, 0] });
    fish(b, T, 16, .125);
    // คนตักน้ำ: ผ้าคาดเอวลายคลื่น หัวเข็มขัดเสี้ยวจันทร์ ใบบัวบังไหล่ ปลอกแขนไผ่
    b.add(tube, SEA, { bone: 0, at: [0, .055, 0], scale: [.205, .085, .165] }); b.add(tube, PEARL, { bone: 0, at: [0, .015, 0], scale: [.210, .018, .170] }); b.add(new T.TorusGeometry(.062, .022, 7, 16, 4.4), PEARL, { bone: 0, at: [0, .055, .175], rot: [0, 0, 1.2] });
    b.add(new T.BoxGeometry(1, 1, 1), SEA, { bone: 0, at: [-.12, -.10, .165], scale: [.085, .24, .03], rot: [-.12, 0, -.08] }); b.add(ball, CORAL, { bone: 0, at: [-.12, -.235, .185], scale: [.026, .026, .026] });
    b.add(new T.SphereGeometry(1, 14, 7, 0, TAU, 0, 1.25), SEA, { bone: 5, at: [.0, .055, 0], scale: [.155, .085, .155] }); b.add(tube, BAMBOO, { bone: 4, at: [0, .15, 0], scale: [.078, .10, .078] });
  },
  // ปลาลอยอยู่ในถ้วย โผล่หน้ามองเอง   เทบ่อแล้วปลาไปอยู่ในบ่อ
  weapon(a, { T, M, k, dt }) {
    const F = a.poolF || {}, q = a.poolQ ||= new T.Matrix4(), away = k && k.r > 0, t = a.time; a.poolIn = clamp((a.poolIn ?? 1) + (away ? -9 : 3) * (dt || .016), 0, 1); const s = a.poolIn, jump = (a.poolHop = Math.max(0, (a.poolHop || 0) - (dt || .016) * 2.2));
    if (s < .02) { M[16].makeScale(0, 0, 0).setPosition(0, -9, 0); return; } const hit = F.st === 'atk' && /_(1|2|3|g2|w2|d|r)$/.test(F.move);
    M[16].copy(M[15]).multiply(q.makeTranslation(Math.sin(t * 1.7) * .035, .92 + Math.sin(t * 2.3) * .02, -.07 - Math.sin(t * 3.1) * .02 - Math.sin(jump * Math.PI) * .35 - (hit ? .05 : 0))).multiply(q.makeRotationZ(Math.sin(t * .9) * .7 + jump * TAU)).multiply(q.makeRotationX(2.79 + Math.sin(t * 2.3) * .12)).multiply(q.makeScale(s, s, s));
  },
  hitFx(fx, e, { p, d, S, lv, q }) {
    const [f, s, c] = this.tint; fx.add({ k: 'pool_crown', p: p.clone(), w: S * .5, h: S * .5, w1: S * .95, h1: S * .95, life: .18 + lv * .05, rot: rnd(0, 6), s: rnd(0, .1), ca: f, cb: lv > 2 ? c : s, z: 8, pull: -.6 });
    for (let i = 0; i < (4 + lv * 3) * q; i++) { const r = rnd(.07, .13) * (.8 + lv * .15), v = p.clone().set(d.x * rnd(1, 6) + rnd(-2.6, 2.6), rnd(1, 5), d.z * rnd(1, 6) + rnd(-2.6, 2.6)); fx.add({ k: 'pool_drop', p, v, g: 11, drag: 1, w: r, h: r * 1.25, life: rnd(.4, .75), ca: f, cb: i % 4 ? s : c, z: 6 }); }
  },
  ev: {
    pour(V, e) { const s = V.snd; splash(s, .5); gong(s, 1.5, .10); bloop(s, 260, .2, 2); crown(V, e.x, e.z, e.r * 1.1, .5); ring(V, e.x, e.z, e.r * 1.2, .5); drops(V, e.x, .15, e.z, 12, { sp: 3, up: 5, r: e.r * .5 }); V.tag({ x: e.x, y: .9, z: e.z }, e.r > WIDE + .3 ? 'บ่อใหญ่!' : 'ตุ๋ม!', e.id ? 0 : 1); if (e.r > WIDE + .3) V.shake(.35); },
    warn(V, e) { const s = V.snd; gong(s, 1.12, .20); if (s.ready()) for (let i = 0; i < 4; i++) s.tone(330 + i * 60, 350 + i * 60, .08, .13, { type: 'sine', dirty: false, at: .10 + i * .16, wet: .2 }); ring(V, e.x, e.z, e.r * 1.05, .5, 'p', 'c'); V.tag({ x: e.x, y: 1.2, z: e.z }, 'จะพลิกแล้วนะ', e.id ? 0 : 1); },
    kick(V, e) { const s = V.snd; bloop(s, 200, .24, 1); splash(s, .28, 1.3); crown(V, e.x, e.z, 1.4, .3, 'f', 's'); V.tag({ x: e.x, y: 1.0, z: e.z }, 'เลื่อน!', e.id ? 0 : 1); },
    dry(V, e) { if (e.why) return; if (V.snd.ready()) V.snd.tone(420, 130, .22, .14, { type: 'sine', dirty: false }); ring(V, e.x, e.z, 1.2, .5, 's', 'd'); const a = V.acts[e.id]; if (a) a.poolHop = 1; },
    flip(V, e) { const s = V.snd; splash(s, .7, .85); gong(s, .75, .24); bloop(s, 180, .2, 3, .05); crown(V, e.x, e.z, e.r * 1.35, .5, 'p', 's'); ring(V, e.x, e.z, e.r * 1.4, .34, 'p', 'c'); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + rnd(0, .6), r = e.r * .72; spout(V, e.x + Math.sin(a) * r, e.z + Math.cos(a) * r, rnd(1.1, 1.8), .42, .34); } drops(V, e.x, .2, e.z, 14, { sp: 4, up: 6, r: e.r * .7 }); V.shake(.45); V.lines(.4, 3); if (e.n) V.buzz([0, 30]); },
    over(V, e) { const c = paint(V), L = Math.hypot(e.x2 - e.x, e.z2 - e.z); for (const [x, z] of [[e.x, e.z], [e.x2, e.z2]]) { spout(V, x, z, 2.1, .4, .55); drops(V, x, .3, z, 5, { up: 5 }); } if (L > .8) V.fx.add({ k: 'pool_moon', p: vec(V, (e.x + e.x2) / 2, 1.5, (e.z + e.z2) / 2), w: .5, h: .5, w1: .75, h1: .75, life: .32, rot: rnd(0, 6), dr: 9, ca: c.p, cb: c.f, z: 5 }); V.tag({ x: e.x2, y: 2.1, z: e.z2 }, e.oops ? 'อ้าว พื้นไปไหน!' : L < .9 ? 'ไม่ขยับเลย' : 'สลับฝั่ง!', e.to ? 1 : 0); if (e.oops) V.shake(.6); },
    dive(V, e) { const s = V.snd; bloop(s, 340, .24, 2, .10); splash(s, .4, 1.2); for (const [x, z] of [[e.x, e.z], [e.x2, e.z2]]) { crown(V, x, z, 1.2, .35); spout(V, x, z, 1.6, .4, .5); } drops(V, e.x2, .2, e.z2, 8); V.tag({ x: e.x2, y: 2.0, z: e.z2 }, 'โผล่!', mine(V, e, 1)); },
    full(V, e) { const s = V.snd; gong(s, .5, .34); gong(s, .76, .2); splash(s, .8, .7); V.hitAt.set(e.x, .8, e.z); crown(V, e.x, e.z, FULL * 1.2, .7, 'p', 's'); V.tag({ x: V.w.f[e.id].x, y: 2.2, z: V.w.f[e.id].z }, 'จันทร์เต็มดวง!', mine(V, e, 1)); V.lines(.8, 2); V.shake(.5); V.flash([[1, 45]]); },
    moon(V, e) { const s = V.snd; s.land(13); splash(s, 1, .55); gong(s, .5, .3); V.hitAt.set(e.x, .8, e.z); crown(V, e.x, e.z, 3.4, .6, 'p', 'c'); ring(V, e.x, e.z, 4.2, .7, 'p', 's'); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; spout(V, e.x + Math.sin(a) * 1.5, e.z + Math.cos(a) * 1.5, rnd(2, 3), .55, .5); } drops(V, e.x, .4, e.z, 26, { sp: 6, up: 9, s: .16, r: 1.2, life: 1 }); V.tag({ x: e.x, y: 2.6, z: e.z }, 'ตู้มมม!', mine(V, e, 1)); V.shake(1); V.lines(1.1, 2); },
  },
  swing(V, e, m) { const s = V.snd, id = e.move; if (id === 'pool_f') { bloop(s, 420, .16, 2, .09); return true; } if (id === 'pool_s' || id === 'pool_b') { if (s.ready()) { s.noise(700, 1600, .24, .22, { a: .1, q: 1.2, wet: .3 }); s.tone(330, 520, .22, .10, { type: 'sine', dirty: false }); } return true; } if (id === 'pool_u') { gong(s, 1, .2); bloop(s, 240, .18, 4, .12); return true; } if (id === 'pool_k') { if (s.ready()) s.noise(900, 1800, .08, .25, { q: 1.2 }); return true; } if (m.parry) { wood(s, 1.4, .25); return true; } s.swing(m.lv); if (s.ready()) s.noise(1800, 900, .12, .14, { at: .04, q: 1.4, wet: .3 }); return true; },
  slam(V, e) { V.snd.land(9); V.fx.dust(e.x, e.z, 8, 5, .26); crown(V, e.x, e.z, 1.7, .4); drops(V, e.x, .2, e.z, 10, { sp: 4, up: 5 }); splash(V.snd, .4); V.shake(.35); },
  move(V, f, a, t, id) {
    if (id === 'pool_1' && t === 6) upArc(V, f, 1.65, -1, .22); if (id === 'pool_2' && t === 6) arc(V, f, 1.8, -1, .24, 'f', 's'); if (id === 'pool_3' && t === 10) { upArc(V, f, 1.75, 1, .32, 'p', 's'); drops(V, f.x + Math.sin(f.face), .4, f.z + Math.cos(f.face), 5, { up: 7, sp: 1.4 }); }
    if (id === 'pool_g2' && t === 5) upArc(V, f, 1.9, 1, .28, 'p', 'c'); if (id === 'pool_w2' && t === 9) { arc(V, f, 2.0, 1, .32, 'p', 'c', 1.1); upArc(V, f, 1.9, 1, .32, 'p', 's'); }
    if (id === 'pool_r' && t > 16 && t < 29 && t % 6 === 0) { arc(V, f, 2.15, 1, .3, t % 12 ? 'p' : 'f', 's', .9); drops(V, f.x, .8, f.z, 4, { r: 1.4, sp: 3 }); }
    if (id === 'pool_d' && t > 8 && t < 21) { drops(V, f.x, .15, f.z, 1, { sp: 1.6, up: 3 }); if (t % 4 === 0) ring(V, f.x, f.z, .8, .35); }
    if (id === 'pool_v2' && t === 8) { spout(V, f.x, f.z, 2.8, .5, .9, 'p', 's'); crown(V, f.x, f.z, 2.0, .4, 'p', 'c'); drops(V, f.x, .4, f.z, 12, { sp: 4, up: 7 }); }
    if ((id === 'pool_s' && t > 4 && t < 17 || id === 'pool_b' && t > 6 && t < 30) && t % 4 === 0) { const p = cup(a), c = paint(V); V.fx.add({ k: 'pool_moon', p: vec(V, p.x + rnd(-.7, .7), p.y + rnd(.3, .9), p.z + rnd(-.7, .7)), v: vec(V, 0, -1.6, 0), w: .10, h: .10, w1: .04, h1: .04, life: .4, rot: rnd(0, 6), ca: c.p, cb: c.f, z: 5 }); }
    if (id === 'pool_u' && t > 10 && t < 32 && t % 3 === 0) { const p = cup(a), c = paint(V); V.fx.add({ k: 'pool_moon', p: vec(V, p.x + rnd(-1, 1), p.y + rnd(.2, 1.2), p.z + rnd(-1, 1)), v: vec(V, 0, -1.4, 0), w: .16, h: .16, w1: .05, h1: .05, life: .5, rot: rnd(0, 6), ca: c.p, cb: c.f, z: 5 }); }
    if (id === 'pool_u' && t === 20) { const p = cup(a); crown(V, p.x, p.z, 1.2, .5, 'p', 'c', p.y); }
  },
  tick(V, f, a) {
    a.poolF = { st: f.st, move: f.move, t: f.t }; const k = f.k, n = V.w.tick; if (f.out || !k || !k.r) return;
    if (n % 40 === 0) ring(V, k.x + rnd(-1, 1), k.z + rnd(-1, 1), .5, .7, 's', 's', .045); if (k.f > 0 && n % 7 === 0) { const q = rnd(0, 6), r = k.r * .85; drops(V, k.x + Math.sin(q) * r, .1, k.z + Math.cos(q) * r, 1, { up: 3.4, sp: .8 }); }
    if (k.f === 20 && V.snd.ready()) V.snd.tone(520, 700, .10, .16, { type: 'sine', dirty: false }); if (k.f === 8 && V.snd.ready()) V.snd.tone(700, 980, .10, .2, { type: 'sine', dirty: false });
    if (k.v > 0 && n % 3 === 0) ring(V, k.x, k.z, k.r, .25, 'f', 's'); for (const o of V.w.f) if (!o.out && o.y < .1 && ['walk', 'run'].includes(o.st) && n % (o.st === 'run' ? 8 : 14) === o.id && Math.hypot(o.x - k.x, o.z - k.z) < k.r) { ring(V, o.x, o.z, .55, .5, 'f', 's', .05); if (o.st === 'run') drops(V, o.x, .1, o.z, 2, { up: 2.6, sp: 1.2, s: .08 }); }
  },
  hit(V, e) { const s = V.snd, id = e.move; if (['pool_1', 'pool_2', 'pool_3', 'pool_g2', 'pool_w2', 'pool_r', 'pool_d', 'pool_j'].includes(id)) { wood(s, id === 'pool_2' ? 1.2 : e.lv > 1 ? .75 : 1, e.lv > 1 ? .5 : .36); if (e.lv > 1) splash(s, .25, 1.3); } if (id === 'pool_v2') { splash(s, .6); V.shake(.5); } },
  glow(G, f, t, time) { const k = f.k; if (k && k.f > 0 && Math.hypot(f.x - k.x, f.z - k.z) < k.r) G.set(FOAM).multiplyScalar(.08 + .06 * Math.sin(time * 22)); },
  pips: f => !f.k ? 0 : !f.k.r ? 0 : f.k.f > 0 ? 3 : f.k.c > 0 ? 1 : 2,

  /* ---------- บ่อ เงาปลายทาง เส้นผ่ากลาง ปลาในบ่อ และจันทร์ดวงใหญ่ ---------- */
  field({ T, scene, cam, shared, add, PLAIN }) {
    const HEADF = `varying vec2 vU; uniform vec3 uA; `, flat = new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
    // บ่อ   uA: x นับถอยหลังไปแล้วกี่ส่วน (0 = ยังไม่สั่ง) y อายุที่เหลือ z 1 = อัลติ
    const pool = add(flat, PLAIN, `${HEADF}float h2(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 4375.5); } void main(){ if (abs(uInk) > .5) discard; vec2 p = (vU * 2. - 1.) * 1.16; float r = length(p), an = atan(p.x, -p.y), sp = uA.x > 0. ? uTime * ${LOOK ? '1.3' : '(1.5 + uA.x * 9.)'} : uTime * .25, e = fwidth(r) * 1.4;
      float lobe = abs(sin(an * 7. + sp * .5)), R = .93 + .055 * lobe, a = smoothstep(e, -e, r - R); if (a < .02) discard;
      vec3 K = vec3(.04, .16, .19), D = vec3(.045, .25, .255), S = vec3(.08, .48, .43), F = vec3(.66, .93, .82), P = vec3(.985, .965, .895), C = vec3(1., .48, .33), c = D;
      if (r > R - .05) c = K; else if (r > R - .12) c = F; else if (r > R - .15) c = K;
      else { float r2 = .66 + .04 * abs(sin(an * 6. - sp)); if (r > r2) c = mix(D, S, .75); if (abs(r - r2) < .012) c = K; float arm = fract(an / 6.28318 * 3. + r * (uA.x > 0. ? 1.6 : .5) - sp * .32); if (r > .40 && arm < .16 * smoothstep(.40, .55, r) * (uA.x > 0. ? 1.6 : .8)) c = uA.x > 0. ? F : S; }
      float mr = uA.z > .5 ? .455 : .30; vec2 q = p; if (r < mr + .03) { c = K; if (r < mr) { c = P; float cr = min(min(length(q - vec2(.09, .07)) - .05, length(q - vec2(-.10, -.04)) - .07), length(q - vec2(.03, -.14)) - .035); if (cr < 0.) c = vec3(.90, .87, .76); if (uA.x > 0.) { float w = fract(an / 6.28318 + .5); if (w < uA.x) c = mix(C, P, step(r, mr * .62)); } } }
      if (uA.y < .22 && fract(uTime * 3.) < .5 && r > R - .12 && r < R - .05) c = S; gl_FragColor = vec4(c, uA.y < .02 ? 0. : .93); }`); pool.renderOrder = 1;
    // เงาคน: ตัวสีประจำคนนั้น หัวเป็นป้ายรูปทรงเดียวกับที่พื้นใต้เท้า   uA: x 1 = ที่ลงไม่มีพื้น y 1 = กำลังนับ z เลขคน
    // ลงได้ = ลายทางโปร่ง   ลงไม่ได้ = ทึบสีส้ม ขอบขาวกะพริบ   ดูลายก็รู้ ไม่ต้องแยกสีแดงกับส้มออก
    const GH = `${HEADF}${SHAPE} float cap(vec2 p, vec2 a, vec2 b, float r){ vec2 q = p - a, d = b - a; return length(q - d * clamp(dot(q, d) / dot(d, d), 0., 1.)) - r; } void main(){ if (abs(uInk) > .5) discard; vec2 p = (vU * 2. - 1.) * 1.1; p.x += .05 * sin(p.y * 7. + uTime * 5.); p.y = -p.y - .06; p.x = abs(p.x); float d = length(p - vec2(0., .52)) - .22; d = min(d, cap(p, vec2(0., .22), vec2(0., -.14), .17)); d = min(d, cap(p, vec2(.10, .16), vec2(.46, .30), .075)); d = min(d, cap(p, vec2(.09, -.18), vec2(.24, -.72), .095)); float e = fwidth(d) * 1.2, bl = uA.x > .5 || uA.y > .5 ? .5 + .5 * sin(uTime * (uA.y > .5 ? 20. : 11.)) : 0.;
      float bz = length(((vU * 2. - 1.) * 1.1 - vec2(0., -.60)) / .37) - 1.; if (d > .10 && bz > 0.) discard; vec3 K = vec3(.04, .16, .19), P = vec3(.985, .965, .895), C = vec3(1., .40, .10), c = d > .035 ? K : d > 0. ? P : uA.x > .5 ? mix(C, P, bl * .55) : mix(uC, P, bl * .5);
      if (bz < 0.) { float s = shape(((vU * 2. - 1.) * 1.1 - vec2(0., -.60)) / .37, uA.z), q = fwidth(s) * 1.2; vec3 B = dot(uC, vec3(1.)) < 1. ? P : K; c = bz > -.12 ? P : mix(B, uC, smoothstep(.68 + q, .68, s)); }
      else if (d < 0. && uA.x < .5 && fract((vU.x + vU.y) * 9.) < .42) discard; gl_FragColor = vec4(c, 1.); }`;
    const LINE = `${HEADF}void main(){ if (abs(uInk) > .5) discard; float y = abs(vU.y * 2. - 1.), x = fract(vU.x * uA.x - uTime * (uA.z > .5 ? 3. : .9)) - .5, d = length(vec2(x * 1.15, y * .55)) - .30; if (d > .0) discard; gl_FragColor = vec4(d > -.09 ? vec3(.04, .16, .19) : uA.y > .5 ? vec3(1., .40, .10) : uC, 1.); }`;
    // พื้นตรงที่จะลงกำลังโดนเอาไป เช่น ชิ้นพิซซ่าที่มือยักษ์ดึงอยู่
    const leaving = (w, x, z) => { const g = ground(w), i = under(g, x, z); return i >= 0 && g[i].hot > .5; };
    // เงายืนกลับหัวเป็นกระดาษตัด หันหากล้องเสมอ ตัวคนจึงบังไม่มิด
    const ghosts = [0, 1, 2, 3, 4, 5, 6, 7].map(i => { const g = add(new T.PlaneGeometry(2, 2), PLAIN, GH), l = add(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), PLAIN, LINE); g.renderOrder = 3; l.renderOrder = 2; g.u.uC.value.set(WHO[i].color); l.u.uC.value.set(WHO[i].color); return [g, l]; });
    const VS = `attribute vec3 color, sn; uniform float uOut; uniform vec2 uRes; varying vec3 vN, vC, vW; void main(){ vC = color; vec4 w = modelMatrix * vec4(position, 1.); vN = normalize(mat3(modelMatrix) * normal); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;
      #ifdef OUTLINE
      vec2 d = (projectionMatrix * viewMatrix * vec4(normalize(mat3(modelMatrix) * sn + 1e-6), 0.)).xy; gl_Position.xy += normalize(d + 1e-5) * uOut / uRes * 2. * min(gl_Position.w, 7.5);
      #endif
    }`, FS = `precision highp float; uniform float uInk; varying vec3 vN, vC, vW; ${SHADE}
      void main(){
        #ifdef OUTLINE
        gl_FragColor = vec4(uInk > .5 ? vec3(1.) : uInk < -.5 ? vec3(0.) : vec3(.05, .14, .17), 1.); return;
        #endif
        vec3 N = normalize(vN), V = normalize(cameraPosition - vW); float d = dot(N, ${LIGHT}), rim = 1. - max(dot(N, V), 0.); if (abs(uInk) > .5) { gl_FragColor = vec4(inkBody(vC, d, rim), 1.); return; } gl_FragColor = vec4(toon(vC, max(d, .28), 0., vW.y) + .03, 1.); }`;
    const mats = [[{ OUTLINE: 1 }, T.BackSide], [{}, T.FrontSide]].map(([defines, side]) => new T.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: shared, defines, side })), pair = fn => { const b = new Build(); fn(b); const g = b.done(); return mats.map(m => { const o = new T.Mesh(g, m); o.frustumCulled = false; o.visible = false; o.rotation.order = 'YXZ'; scene.add(o); return o; }); };
    const FISH = pair(b => fish(b, T, 0, .34)), MO = pair(b => { const s = new T.SphereGeometry(1, 30, 20), c = new T.SphereGeometry(1, 12, 8); b.add(s, PEARL, {}); for (const [x, y, z, r] of [[.5, .62, .5, .20], [-.62, .30, .62, .26], [.1, -.5, .8, .16], [.78, -.1, .5, .15], [-.3, .8, -.4, .22], [-.7, -.4, -.5, .2]]) { const l = Math.hypot(x, y, z); b.add(c, '#e6dcb9', { at: [x / l * .93, y / l * .93, z / l * .93], scale: [r, r, r] }); } for (const q of [-1, 1]) { b.add(c, DARK, { at: [q * .30, .10, .94], scale: [.13, .045, .06] }); b.add(c, CORAL, { at: [q * .48, .28, .84], scale: [.10, .06, .06] }); } b.add(c, DARK, { at: [0, .30, .96], scale: [.06, .05, .05] }); }); // หน้าจันทร์หลับตากลับหัว
    const show = (H, x, y, z, yaw, pitch, s, roll = 0) => { for (const m of H) { m.visible = true; m.position.set(x, y, z); m.rotation.set(pitch, yaw, roll); m.scale.setScalar(s); } }, all = [pool, ...ghosts.flat(), ...FISH, ...MO], hide = () => { for (const m of all) m.visible = false; }; let grow = 0, world = null, last = 0;
    return { hide() { hide(); grow = 0; }, update(f, seen, { time, w }) {
      hide(); const k = f.k; if (w !== world) { world = w; grow = 0; } const dt = clamp(time - last, 0, .05); last = time; const wake = f.st === 'atk' && f.move === 'pool_u' && f.t > 3 && f.t < 33; if (f.out || !k || !k.r && !wake) { grow = 0; return; }
      const big = k.big > 0 || wake, R = big ? FULL : k.r; grow = Math.min(1, grow + dt * 5); const pop = wake && !k.big ? ease(clamp((f.t - 3) / 24, 0, 1)) : 1 - Math.pow(1 - grow, 3) * Math.cos(grow * 7); const left = big ? 1 : clamp(1 - k.t / 480, .03, 1);
      pool.visible = true; pool.position.set(k.x, .026, k.z); pool.scale.setScalar(R * 1.16 * pop); pool.u.uA.value.set(big ? (k.big > 30 ? 1 - ((k.big - 8 + 26) % 26) / 26 : k.big ? .99 : 0) : k.f > 0 ? 1 - k.f / WARN + .02 : 0, left, big ? 1 : 0);
      const run = k.f > 0 || k.big > 30; w.f.forEach((o0, i) => { const o = seen[o0.id] || o0, [g, l] = ghosts[i]; if (o0.out || k.big && o0 === f || wake && !k.big || ['ledge', 'climb', 'fall', 'spawn', 'win', 'down'].includes(o0.st) || o.y > HOP) return; const d = Math.hypot(o.x - k.x, o.z - k.z); if (d > R || k.c > 0 && !k.f || k.big && k.big <= 30) return; const [x, z] = mirror(k, o), off = eyes.rad(w, x, z) > w.R || leaving(w, x, z); g.visible = true; g.position.set(x, .92, z); g.rotation.set(0, Math.atan2(cam.position.x - x, cam.position.z - z), 0); g.scale.setScalar((off ? 1.05 : .92) + (run ? Math.sin(time * 20) * .04 : 0)); g.u.uA.value.set(off ? 1 : 0, run ? 1 : 0, i);
        if (d > .5) { l.visible = true; l.position.set(k.x, .040, k.z); l.rotation.set(0, Math.atan2(x - o.x, z - o.z) - Math.PI / 2, 0); l.scale.set(d * 2, 1, .28); l.u.uA.value.set(d * 2 / .48, off ? 1 : 0, run ? 1 : 0); } });
      if (!big) { const a = time * (k.f > 0 ? 7 : 1.1), r = k.f > 0 ? .75 : 1.0; show(FISH, k.x + Math.sin(a) * r, .20 + Math.sin(time * 3) * .05 + (k.f > 0 && k.f < 12 ? (12 - k.f) * .07 : 0), k.z + Math.cos(a) * r, a + Math.PI / 2, Math.PI / 2, .95 * Math.min(1, pop), Math.sin(time * 8) * .12); }
      if (k.big > 0) { const u = clamp(1 - k.big / MOON, 0, 1), fall = k.big < 20 ? 1 - Math.pow(1 - k.big / 20, 2.4) : 1; show(MO, k.x, 1.0 * (1 - fall) * .75 + 2.75 * fall + Math.sin(time * 2) * .08, k.z, Math.sin(time * 1.2) * .25, .35, CORE * .78 * ease(clamp(u * 5, 0, 1))); }
    } };
  },
  photo: {
    atk: [1.4, { 0: 'atk', 11: 'atk', 26: 'atk' }, [5, 18, 36, 46]], skill: [2.8, { 0: 'skill' }, [11, 19, 32, 60]], hold: [2.4, { 0: 'skill+hold', until: 60 }, [22, 40, 48, 66]], flip: [2.4, { 0: 'skill', 60: 'skill' }, [72, 100, 122, 132]], dash: [4.4, { 0: 'run', 22: 'run,atk' }, [28, 34, 44, 56]], rskill: [3.6, { 0: 'run', 14: 'run,skill' }, [26, 34, 40, 56]],
    jatk: [1.2, { 0: 'jump', 8: 'atk' }, [16, 21, 28, 40]], jskill: [2, { 0: 'jump', 8: 'skill' }, [16, 22, 30, 44]], gatk: [1.5, { 2: 'guard,atk' }, [6, 13, 17, 28], 'atk'], gskill: [1.5, { 2: 'guard,skill' }, [6, 16, 24, 34], 'atk'], ult: [3, { 0: 'ult' }, [22, 50, 100, 152]],
  },
};
