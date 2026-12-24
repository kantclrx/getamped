// ภาพของโซ่ล่ามคู่: ป้ากุญแจหัวดัดลอน รูกุญแจคือปาก โซ่ฟ้าสลับช็อกโกแลต หย่อนแล้วห้อยพื้น ตึงแล้วสั่น
import { eyes as floor } from '../maps.js'; import { SHADE, LIGHT } from '../look.js'; import { LOOK as NEW } from '../style.js'; import { Build } from '../rig.js'; import { SHINE, HANG, LEN, hanging } from './hook.js'; import { MOVES } from '../moves.js'; import { nearest } from '../sim.js';
const SKY = '#86ccff', DEEP = '#4b93dc', CHOC = '#63351f', DARK = '#3c1e12', CORAL = '#ff6a5e', PEARL = '#fff6ea', INK = '#1d1512', TAU = 6.283;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a), ease = u => u * u * (3 - 2 * u), mix = (a, b, u) => a + (b - a) * u;
const NO = { toArray() {} }, ACT = [], FACE = [0, 1, 2, 3, 4, 5, 6, 7].map(() => ({ talk: 0, mad: 0 })), mate = (w, f) => w.f.length > 2 ? f.k && (f.k.on === 1 || f.k.sp || f.k.big === 2) && w.f[f.k.by] || nearest(w, f) : w.f.find(q => q !== f); let VV = null;

/* ---------- ท่าทาง ---------- */
const base = { h: [0, .72, 0], hr: [0, 0, 0], c: [0, 0, 0], n: [0, 0, 0], R: [-.36, 1.02, .30], L: [.34, 1.06, .32], r: [-.24, .09, -.12], l: [.23, .09, .18], rp: 0, lp: 0, rs: 1, ls: 1 };
const P = o => ({ ...base, ...o });
const coil = P({ h: [-.02, .62, -.16], hr: [0, -.8, 0], c: [.05, -.6, 0], n: [.05, 1.3, 0], R: [-.60, 1.46, -.40], L: [.18, 1.22, .50], l: [.20, .20, .32], lp: -.4 });
const reachR = P({ h: [0, .60, .22], hr: [.18, .6, 0], c: [.25, .5, 0], n: [-.2, -1.0, 0], R: [.06, 1.30, .92], L: [.50, .98, -.26], r: [-.20, .14, -.48], l: [.20, .09, .48], rp: .9, rs: 1.25 });
const heave = P({ h: [0, .54, -.28], hr: [-.42, 0, 0], c: [-.25, 0, 0], n: [.35, 0, 0], R: [-.10, 1.02, .42], L: [.12, 1.08, .52], r: [-.26, .09, .26], l: [.26, .09, .34], rs: 1.2, ls: 1.2 }); // เอนหลังดึงสุดตัว
const grab = P({ h: [0, .60, .10], hr: [.15, 0, 0], c: [.25, 0, 0], n: [-.15, 0, 0], R: [-.12, 1.14, .78], L: [.14, 1.18, .74], r: [-.24, .09, -.26], l: [.24, .09, .28] });
const up = P({ h: [0, .78, 0], c: [-.2, 0, 0], n: [-.25, 0, 0], R: [-.16, 1.98, .10], L: [.38, .92, .10], rs: 1.2 });
const bum = P({ h: [0, .22, -.10], hr: [-.35, 0, 0], c: [.2, 0, 0], n: [.2, 0, 0], R: [-.44, .16, -.32], L: [.44, .16, -.32], r: [-.26, .30, .54], l: [.26, .30, .54], rp: -.6, lp: -.6 });
const flat = o => { const m = []; for (const [k, i] of [['h', 0], ['hr', 3], ['c', 6], ['n', 9], ['R', 12], ['L', 15], ['r', 18], ['l', 21]]) if (o[k]) m.push([i, o[k]]); if (o.rp !== undefined) m.push([24, [o.rp]]); if (o.lp !== undefined) m.push([25, [o.lp]]); return m; };
const mixTo = (out, m, u) => { for (const [i, v] of m) for (let j = 0; j < v.length; j++) out[i + j] += (v[j] - out[i + j]) * u; };
const F = { hop: flat({ h: [0, .74, 0], c: [.18, 0, 0], R: [-.52, 1.16, .14], L: [.52, 1.16, .14], r: [-.07, .09, .02], l: [.07, .09, .04] }), taut: flat({ h: [0, .60, -.14], hr: [-.22, 0, 0], c: [-.10, 0, 0], n: [.2, 0, 0], R: [-.08, 1.02, .52], L: [.14, 1.06, .58] }), pet: flat({ R: [-.26, 1.32, .44], L: [.02, 1.52, .46], n: [.15, -.35, .1] }), bow: flat(up) };
const poses = {
  rest: { h: [0, .73, 0], hr: [0, -.25, 0], c: [.03, -.1, 0], n: [0, .3, 0], R: [-.42, 1.18, .28], L: [.30, 1.00, .34], r: [-.23, .09, -.16], l: [.21, .09, .20], rp: 0 },
  guard: { h: [0, .58, -.10], hr: [.05, -.1, 0], c: [.15, 0, 0], n: [.1, .1, 0], R: [-.26, 1.38, .46], L: [.26, 1.10, .50], r: [-.28, .09, -.24], l: [.25, .09, .26] },
  stride(out, s, c, run) { if (run) out.set([-.50, 1.28, -.16 + s * .10, .36, 1.02 + s * .16, .04 + s * .42], 12); else out.set([-.38, 1.12, .22 + s * .08, .32, .98, .14 - s * .2], 12); },
  adjust(out, f, t, time) {
    const k = f.k, p = VV && mate(VV.w, f), o = p && !p.out ? p : null;
    if (k.d > 0 && ['idle', 'walk', 'run'].includes(f.st)) { mixTo(out, F.hop, 1); const j = Math.abs(Math.sin(f.st === 'idle' ? time * 4 : f.gait * 1.4)); out[1] += j * .10; out[19] += j * .16; out[22] += j * .16; return; } // โดนงับขา กระโดดเหยงๆ
    if (f.st === 'idle') { if (k.on === 1 && o && Math.hypot(o.x - f.x, o.z - f.z) > k.len - .2) mixTo(out, F.taut, 1); else if (k.on === 0 && t % 360 > 200 && t % 360 < 310) { const v = t % 360 - 200; mixTo(out, F.pet, ease(clamp(Math.min(v, 110 - v) / 12, 0, 1))); out[16] += Math.sin(time * 9) * .035; } } // ลูบหัวป้า
    if (f.st === 'win') { mixTo(out, F.bow, ease(clamp(t / 10, 0, 1))); out[13] += Math.sin(time * 8) * .05; out[1] += Math.abs(Math.sin(time * 8)) * .05; }
  },
  kneel: { hook_j: P({ h: [0, .42, .10], hr: [.4, 0, 0], c: [.5, 0, 0], n: [-.3, 0, 0], R: [-.10, .34, .62], L: [.12, .38, .62], r: [-.28, .09, -.24], l: [.26, .09, .24] }), hook_v: P({ h: [0, .46, 0], hr: [.1, 0, 0], c: [.35, 0, 0], n: [-.2, 0, 0], R: [-.14, .42, .46], L: [.52, 1.0, -.1], r: [-.26, .09, -.3], l: [.26, .09, .24], rp: .8 }), hook_o: P({ h: [0, .50, 0], hr: [.1, 0, 0], c: [.25, 0, 0], R: [-.50, 1.0, .1], L: [.50, 1.0, .1], r: [-.28, .09, -.2], l: [.26, .09, .2] }) },
  side: { hook_o: 'F', hook_z: 'F', hook_v: 'F' },
  moves: {
    hook_1: [[3, coil, 'out'], [6, reachR, 'in'], [12, { ...reachR, c: [.2, .7, 0], R: [.34, 1.16, .70] }, 'out']],
    hook_2: [[4, P({ h: [0, .62, .02], hr: [0, .9, 0], c: [.05, .7, 0], n: [0, -1.4, 0], R: [.42, 1.34, .22], L: [.46, 1.00, .10] }), 'out'], [8, P({ h: [0, .60, .18], hr: [.1, -.5, 0], c: [.1, -.5, 0], n: [0, .8, 0], R: [-.72, 1.18, .52], L: [.34, 1.02, .30], r: [-.18, .09, .40], l: [.24, .14, -.36], lp: .8, rs: 1.25 }), 'in'], [14, P({ h: [0, .60, .14], hr: [.1, -.7, 0], c: [.1, -.6, 0], n: [0, 1.0, 0], R: [-.78, 1.10, .20], L: [.34, 1.02, .30], r: [-.18, .09, .40], l: [.24, .14, -.36], lp: .8 }), 'out']],
    hook_3: [[8, { ...up, L: [.14, 1.94, .06], h: [0, .80, -.04], c: [-.35, 0, 0], ls: 1.2 }, 'out'], [12, P({ h: [0, .50, .16], hr: [.45, 0, 0], c: [.55, 0, 0], n: [-.5, 0, 0], R: [-.08, .50, .92], L: [.10, .54, .90], r: [-.26, .09, -.26], l: [.26, .09, .36], rs: 1.2, ls: 1.2 }), 'in'], [24, P({ h: [0, .52, .14], hr: [.42, 0, 0], c: [.5, 0, 0], n: [-.45, 0, 0], R: [-.08, .46, .86], L: [.10, .50, .84], r: [-.26, .09, -.26], l: [.26, .09, .36] }), 'io']],
    hook_s: [[13, coil, 'out'], [16, { ...coil, R: [-.62, 1.52, -.48] }, 'io'], [18, reachR, 'in'], [32, { ...reachR, R: [.02, 1.24, .84] }, 'io']],
    hook_h: [[8, up, 'out'], [26, { ...up, h: [0, .74, 0], hr: [0, -.4, 0] }, 'io'], [31, { ...reachR, h: [0, .54, .30], R: [.04, 1.26, 1.0] }, 'in'], [48, { ...reachR, R: [.02, 1.2, .88] }, 'io']],
    hook_d: [[6, { ...coil, h: [0, .56, 0], c: [.3, -.3, 0] }, 'out'], [9, P({ h: [0, .58, .22], hr: [.55, 0, 0], c: [.3, 0, 0], n: [-.6, 0, 0], R: [-.12, 1.00, .92], L: [.14, 1.02, .90], r: [-.18, .30, -.60], l: [.18, .09, .34], rp: 1.2, rs: 1.2, ls: 1.2 }), 'in'], [18, P({ h: [0, .58, .20], hr: [.5, 0, 0], c: [.3, 0, 0], n: [-.55, 0, 0], R: [-.12, 1.00, .88], L: [.14, 1.02, .86], r: [-.18, .12, -.50], l: [.18, .09, .40], rp: .8 }), 'io']],
    hook_r: [[14, P({ h: [0, .48, -.08], hr: [.1, -1.1, 0], c: [.3, -.6, 0], n: [0, 1.5, 0], R: [-.78, .60, -.36], L: [.24, 1.06, .40], r: [-.34, .09, -.14], l: [.34, .09, .14] }), 'out'], [19, P({ h: [0, .40, .06], hr: [.2, 0, 0], c: [.35, 0, 0], n: [-.1, 0, 0], R: [-.30, .46, .88], L: [.52, 1.0, -.1], r: [-.40, .09, -.20], l: [.40, .09, .20], rs: 1.2 }), 'in'], [25, P({ h: [0, .42, .04], hr: [.1, 1.1, 0], c: [.3, .6, 0], n: [0, -1.2, 0], R: [.72, .52, .40], L: [.44, 1.0, -.4], r: [-.36, .09, .22], l: [.36, .09, -.18] }), 'out']],
    hook_j: [[9, { ...up, h: [0, .92, 0], c: [-.35, 0, 0], L: [.14, 1.96, .06], r: [-.16, .52, -.32], l: [.16, .60, -.22], rp: 1.1, lp: 1.1, ls: 1.2 }, 'out'], [13, P({ h: [0, .92, 0], hr: [.5, 0, 0], c: [.45, 0, 0], n: [-.5, 0, 0], R: [-.10, .72, .72], L: [.12, .76, .70], r: [-.20, .74, -.44], l: [.20, .80, -.36], rp: 1.3, lp: 1.3, rs: 1.2, ls: 1.2 }), 'in']],
    hook_v: [[6, { ...coil, h: [0, .92, 0], r: [-.16, .56, -.2], l: [.16, .66, .1] }, 'out'], [9, { ...reachR, h: [0, .90, .1], R: [.02, .90, .94], r: [-.18, .60, -.4], l: [.18, .74, .1] }, 'in'], [13, P({ h: [0, .74, 0], hr: [-.5, 0, 0], c: [.05, 0, 0], n: [.35, 0, 0], R: [-.06, 1.10, .74], L: [.10, 1.16, .70], r: [-.10, .58, .98], l: [.10, .52, .90], rp: -.4, lp: -.4 }), 'out']],
    hook_g: [[4, P({ h: [0, .62, -.06], c: [.1, 0, 0], R: [-.48, 1.28, .48], L: [.48, 1.28, .48], r: [-.28, .09, -.18], l: [.28, .09, .20] }), 'out'], [15, P({ h: [0, .61, -.08], c: [.1, 0, 0], R: [-.52, 1.30, .48], L: [.52, 1.30, .48], r: [-.28, .09, -.18], l: [.28, .09, .20] }), 'io'], [32, P({ h: [0, .60, 0], c: [.35, 0, 0], n: [.2, 0, 0], R: [-.30, .80, .30], L: [.30, .80, .30] }), 'io']],
    hook_g2: [[6, { ...heave, n: [-.6, 0, 0], h: [0, .62, -.16] }, 'out'], [9, P({ h: [0, .62, .28], hr: [.35, 0, 0], c: [.55, 0, 0], n: [.35, 0, 0], R: [-.30, 1.02, .40], L: [.30, 1.02, .40], r: [-.24, .12, -.36], l: [.24, .09, .44], rp: .8 }), 'in'], [20, P({ h: [0, .62, .22], hr: [.3, 0, 0], c: [.45, 0, 0], n: [.25, 0, 0], R: [-.30, 1.02, .36], L: [.30, 1.02, .36], r: [-.24, .12, -.36], l: [.24, .09, .44], rp: .8 }), 'io']],
    hook_k: [[5, P({ h: [0, .56, -.10], c: [.2, 0, 0], n: [.1, 0, 0], R: [.16, 1.26, .42], L: [-.16, 1.10, .46], r: [-.32, .09, -.14], l: [.32, .09, .16] }), 'out'], [16, P({ h: [0, .54, -.12], c: [.22, 0, 0], n: [.1, 0, 0], R: [.16, 1.28, .42], L: [-.16, 1.12, .46], r: [-.32, .09, -.14], l: [.32, .09, .16] }), 'io'], [34, P({ h: [0, .62, 0], c: [.2, 0, 0], n: [.2, 0, 0] }), 'io']],
    hook_k2: [[6, { ...grab, h: [0, .48, .14] }, 'out'], [13, P({ h: [0, .74, 0], hr: [-.35, 0, 0], c: [-.45, 0, 0], n: [-.3, 0, 0], R: [-.18, 1.94, -.20], L: [.18, 1.94, -.20], r: [-.28, .09, .06], l: [.28, .09, .14], rs: 1.3, ls: 1.3 }), 'in'], [24, P({ h: [0, .62, -.14], hr: [-.6, 0, 0], c: [-.55, 0, 0], n: [-.4, 0, 0], R: [-.24, 1.40, -.70], L: [.24, 1.40, -.70], r: [-.28, .09, .20], l: [.28, .09, .28] }), 'out']],
    hook_z: [[13, { ...heave, h: [0, .48, -.20] }, 'out'], [18, P({ h: [0, .84, .10], hr: [-.7, 0, 0], c: [0, 0, 0], n: [.5, 0, 0], R: [-.08, 1.24, .74], L: [.12, 1.30, .70], r: [-.10, .84, 1.02], l: [.12, .72, .92], rp: -.4, lp: -.4, rs: 1.2 }), 'in'], [30, P({ h: [0, .78, .06], hr: [-.6, 0, 0], n: [.4, 0, 0], R: [-.08, 1.20, .70], L: [.12, 1.26, .66], r: [-.10, .78, .98], l: [.12, .66, .88], rp: -.4, lp: -.4 }), 'io'], [40, P({ h: [0, .50, 0], c: [.3, 0, 0] }), 'out']],
    hook_c1: [[5, heave, 'out'], [8, P({ h: [0, .64, .16], hr: [.05, -.5, 0], c: [.1, -.4, 0], n: [0, .7, 0], R: [-.26, .96, .22], L: [-.10, 1.40, .84], r: [-.20, .09, -.34], l: [.20, .09, .36], ls: 1.4 }), 'in'], [14, P({ h: [0, .64, .14], hr: [.05, -.8, 0], c: [.1, -.6, 0], n: [0, 1.1, 0], R: [-.26, .96, .22], L: [-.40, 1.36, .62], r: [-.20, .09, -.34], l: [.20, .09, .36], ls: 1.2 }), 'out']],
    hook_c2: [[4, P({ h: [0, .62, 0], hr: [0, -.9, 0], c: [.05, -.5, 0], n: [0, 1.2, 0], R: [-.26, .96, .22], L: [-.46, 1.34, .30] }), 'out'], [7, P({ h: [0, .64, .16], hr: [.05, .5, 0], c: [.1, .4, 0], n: [0, -.7, 0], R: [-.30, .96, .20], L: [.46, 1.42, .74], r: [-.20, .09, .34], l: [.20, .09, -.30], ls: 1.4 }), 'in'], [14, P({ h: [0, .64, .14], hr: [.05, .7, 0], c: [.1, .6, 0], n: [0, -1.0, 0], R: [-.30, .96, .20], L: [.70, 1.36, .40], r: [-.20, .09, .34], l: [.20, .09, -.30], ls: 1.2 }), 'out']],
    hook_c3: [[8, P({ h: [0, .52, -.14], hr: [.1, 0, 0], c: [.35, 0, 0], n: [-.1, 0, 0], R: [-.26, 1.10, .16], L: [.26, 1.10, .16], r: [-.24, .09, -.30], l: [.24, .09, .20] }), 'out'], [11, P({ h: [0, .62, .26], hr: [.25, 0, 0], c: [.3, 0, 0], n: [-.3, 0, 0], R: [-.16, 1.32, .98], L: [.16, 1.32, .98], r: [-.24, .12, -.46], l: [.24, .09, .44], rp: .9, rs: 1.35, ls: 1.35 }), 'in'], [24, P({ h: [0, .62, .22], hr: [.2, 0, 0], c: [.25, 0, 0], n: [-.25, 0, 0], R: [-.16, 1.28, .90], L: [.16, 1.28, .90], r: [-.24, .12, -.46], l: [.24, .09, .44], rp: .9 }), 'io']],
    hook_y: [[10, grab, 'out'], [23, { ...grab, h: [0, .52, .14], R: [-.12, 1.08, .84], L: [.14, 1.12, .80] }, 'io'], [27, { ...heave, h: [0, .50, -.38], R: [-.44, 1.22, -.10], L: [-.10, 1.18, .10], c: [-.35, -.4, 0] }, 'in'], [40, { ...heave, R: [-.40, 1.12, 0], L: [-.04, 1.10, .16] }, 'io']],
    hook_w: [[10, grab, 'out'], [25, { ...grab, h: [0, .50, 0], hr: [.1, -.5, 0] }, 'io'], [30, { ...heave, h: [0, .74, -.10], hr: [-.5, 0, 0], R: [-.10, 1.28, .70], L: [.12, 1.30, .72], r: [-.18, .30, .46], l: [.18, .24, .56], rs: 1.25, ls: 1.25 }, 'out'], [90, { ...heave, h: [0, .74, -.10], hr: [-.5, 0, 0], R: [-.10, 1.28, .70], L: [.12, 1.30, .72], r: [-.18, .30, .46], l: [.18, .24, .56] }, 'io']],
    hook_e: [[6, { ...coil, h: [0, .52, -.06], c: [.4, -.2, 0] }, 'out'], [10, P({ h: [0, .54, .16], hr: [.6, 0, 0], c: [.25, 0, 0], n: [-.6, 0, 0], R: [-.50, 1.02, -.44], L: [.46, .86, .40], r: [-.18, .34, -.62], l: [.18, .16, .40], rp: 1.2 }), 'in'], [23, P({ h: [0, .54, .16], hr: [.55, 0, 0], c: [.25, 0, 0], n: [-.55, 0, 0], R: [-.54, 1.06, -.50], L: [.46, .86, .40], r: [-.18, .16, .48], l: [.18, .34, -.56], lp: 1.2 }), 'io'], [30, P({ h: [0, .50, 0], hr: [0, -.6, 0], c: [.2, -.4, 0], n: [0, .8, 0], R: [-.60, 1.0, -.2], L: [.4, .9, .3], r: [-.34, .09, -.2], l: [.34, .09, .24] }), 'out']],
    hook_l: [[12, P({ h: [0, .60, -.02], hr: [.1, 0, 0], c: [.2, 0, 0], n: [-.1, 0, 0], R: [-.30, 1.40, -.14], L: [.40, 1.10, .20] }), 'out'], [23, P({ h: [0, .54, -.04], hr: [.25, 0, 0], c: [.3, 0, 0], n: [-.3, 0, 0], R: [-.24, 1.46, -.18], L: [.30, 1.2, .24], r: [-.20, .16, -.42], l: [.20, .09, .28], rp: .8 }), 'io'], ...[0, 1, 2, 3, 4].map(i => [27 + i * 7, P({ h: [0, .60 + (i % 2) * .04, .16], hr: [.5, 0, 0], c: [.15, 0, 0], n: [-.5, 0, 0], R: [-.20, 1.44, -.20], L: [.44, 1.0, i % 2 ? .40 : -.30], r: i % 2 ? [-.16, .40, -.56] : [-.16, .12, .50], l: i % 2 ? [.16, .12, .50] : [.16, .40, -.56], rp: i % 2 ? 1.2 : 0, lp: i % 2 ? 0 : 1.2 }), 'io']), [64, P({ h: [0, .52, -.10], hr: [-.2, 0, 0], c: [.1, 0, 0], r: [-.26, .09, .20], l: [.26, .09, .36] }), 'out']],
    hook_o: [[8, { ...heave, h: [0, .92, 0], hr: [.1, 0, 0], r: [-.14, .66, .20], l: [.14, .60, .1] }, 'out'], [12, P({ h: [0, .92, 0], hr: [-.3, 0, .9], c: [0, 0, .25], n: [0, 0, -.6], R: [-.06, 1.26, .70], L: [.12, 1.32, .66], r: [-.50, .56, -.16], l: [-.30, .34, .06], rp: .6, lp: .6 }), 'out'], [21, P({ h: [0, .92, 0], hr: [-.3, 0, .9], c: [0, 0, .25], n: [0, 0, -.6], R: [-.06, 1.26, .70], L: [.12, 1.32, .66], r: [-.50, .56, -.16], l: [-.30, .34, .06], rp: .6, lp: .6 }), 'io'], [25, P({ h: [0, .90, 0], hr: [-.6, .2, 0], c: [0, 0, 0], n: [.4, 0, 0], R: [-.40, 1.30, -.10], L: [.40, 1.30, -.10], r: [-.06, .90, 1.02], l: [.14, .74, .20], rp: -.3, lp: .8, rs: 1.1 }), 'in']],
    hook_b: [[6, P({ h: [0, .58, 0], c: [.25, 0, 0], n: [.2, 0, 0], R: [-.06, 1.10, .46], L: [.08, 1.12, .46] }), 'out'], [9, P({ h: [0, .76, 0], c: [-.2, 0, 0], n: [-.1, 0, 0], R: [-.72, 1.40, .16], L: [.72, 1.40, .16], rs: 1.25, ls: 1.25 }), 'in'], [20, P({ h: [0, .72, 0], c: [-.1, 0, 0], R: [-.66, 1.24, .16], L: [.66, 1.24, .16] }), 'io']],
    hook_u: [[12, { ...up, h: [0, .66, 0] }, 'out'], [27, { ...up, h: [0, .60, 0], hr: [0, -.5, 0], L: [.10, 1.90, .10] }, 'io'], [33, { ...reachR, h: [0, .50, .32], L: [.22, 1.24, .90], R: [-.10, 1.24, 1.0], ls: 1.2 }, 'in'], [56, { ...reachR, h: [0, .54, .26], L: [.22, 1.2, .82], R: [-.10, 1.2, .88] }, 'io'], [84, P({ h: [0, .60, 0], c: [.1, 0, 0], R: [-.5, 1.2, .1], L: [.5, 1.2, .1] }), 'io'], [100, P({ h: [0, .76, 0], c: [-.2, 0, 0], n: [-.1, 0, 0], R: [-.12, 1.10, .40], L: [.12, 1.14, .40] }), 'io']],
  },
};

/* ---------- รูปวาดเอฟเฟกต์ ---------- */
const particles = {
  // ห่วงโซ่หนึ่งข้อ ปลิวกระจาย
  hook_link: `vec2 q2 = abs(p) - vec2(.42, .0); q2.x = max(q2.x, 0.); float d = abs(length(q2) - .40) - .15; a = sm(d); c = d > -.05 ? vec3(.11, .08, .07) : vA; if (t > .8) a *= step(fract(t * 18.), .5);`,
  hook_heart: `vec2 q2 = vec2(abs(p.x) * 1.15, p.y * 1.1 + .18 - abs(p.x) * .62); float d = length(q2) - .66; a = sm(d); c = d > -.10 ? vec3(.11, .08, .07) : vA; if (d < -.12 && length(p - vec2(-.26, .26)) < .13) c = vec3(1.); a *= 1. - smoothstep(.75, 1., t);`,
  // แรงกระแทกเป็นห่วงคล้องกันรอบวง
  hook_ring: `float n = 12., i = floor(an / 6.28318 * n), f = fract(an / 6.28318 * n) - .5, R = mix(.42, .84, sqrt(t)); vec2 q2 = vec2(abs(f * 6.28318 * R / n) , r - R); float wide = .20 * (1. - t * .5); q2.x = max(q2.x - wide * .55, 0.); float d = abs(length(q2) - wide * .62) - .040 * (1. - t * .4); a = sm(d); c = mod(i, 2.) < .5 ? vA : vB; c = d > -.012 ? vec3(.11, .08, .07) : c;`,
  // ก๊อง! แผ่นเหล็กบุบเป็นดาวมนหกแฉก
  hook_clang: `float w = abs(fract(an / 6.28318 * 6. + s) - .5) * 2., R = mix(.92, .46, smoothstep(0., .9, w)) * (1. - t * t * .5), d = r - R; a = sm(d); c = d > -.07 ? vec3(.11, .08, .07) : r > R * .62 ? vA : r > R * .36 ? vB : vec3(1.); a *= step(t, .86);`,
  // ตาวาว: ดาวสี่แฉกยาว มีวงบอกว่ายังกดทัน
  hook_wink: `vec2 q2 = abs(p); float m = min(q2.x * 7. * (1. + q2.y * 3.) + q2.y, q2.y * 7. * (1. + q2.x * 3.) + q2.x), o = sin(min(1., t * 1.15) * 3.1416), d = m - o; a = sm(d * .5); c = m < o * .55 ? vec3(1.) : vA; float g = abs(r - .74) - .045; if (g < 0. && fract(an / 6.28318 + .25) > t) { a = 1.; c = vB; }`,
  // ลูกปัดเรียงตามทางที่ป้าผ่าน
  hook_bead: `float d = r - .86; a = sm(d); c = d > -.20 ? vec3(.11, .08, .07) : vA; if (length(p - vec2(-.28, .30)) < .18) c = vec3(1.);`,
  hook_dash: `float d = abs(p.y) - .5 * (1. - abs(p.x)); a = sm(d) * (1. - t); c = vA;`,
};

/* ---------- เสียง: โซ่กรุ๊งกริ๊ง กุญแจดังแกร๊ก ป้าบ่นเสียงขึ้นจมูก ---------- */
const jingle = (s, n = 4, v = .09, gap = .035) => { if (!s.ready()) return; for (let i = 0; i < n; i++) { const f = rnd(1700, 3300); s.tone(f, f * .96, .05, v * rnd(.6, 1), { type: 'triangle', dirty: false, at: i * gap }); s.noise(5200, 3800, .02, v * .7, { at: i * gap, q: 2 }); } };
const clack = (s, v = .5) => { if (!s.ready()) return; s.noise(2600, 1200, .03, v, { q: 1.4 }); s.tone(760, 300, .05, v * .6, { type: 'square', dirty: false }); s.noise(3400, 1700, .03, v * .8, { at: .06, q: 1.4 }); s.tone(980, 520, .06, v * .5, { type: 'square', dirty: false, at: .06 }); };
const clang = (s, v = .4) => { if (!s.ready()) return; for (const [f, g] of [[410, 1], [667, .6], [1093, .4], [1570, .25]]) s.tone(f, f * .985, .34, v * g * .5, { type: 'triangle', dirty: false, wet: .2 }); s.tone(150, 55, .16, v, { type: 'triangle' }); };
const aunt = (s, notes, v = .13) => { if (!s.ready()) return; let at = 0; for (const [f, l] of notes) { s.tone(f * .9, f * 1.06, l, v, { type: 'square', dirty: false, a: .02, at, wet: .1 }); s.tone(f * 2.02, f * 2.3, l * .7, v * .35, { type: 'sawtooth', dirty: false, a: .03, at }); at += l * .9; } };

let tint = null; const paint = V => tint ||= Object.fromEntries(Object.entries({ s: SKY, d: DEEP, c: CHOC, r: CORAL, p: PEARL }).map(([n, c]) => [n, new V.T.Color(c)]));
const vec = (V, x, y, z) => new V.T.Vector3(x, y, z), say = (V, e, id, y, text, good) => { const f = V.w.f[id]; FACE[e.id].talk = 1; V.tag({ x: f.x, y: Math.max(f.y, -.4) + y, z: f.z }, text, good ? (id ? 0 : 1) : (id ? 1 : 0)); };
const links = (V, x, y, z, n, sp = 1, hearts) => { const c = paint(V); for (let i = 0; i < n * V.fx.q; i++) { const h = hearts && i % 2, s = h ? rnd(.11, .19) : rnd(.12, .19); V.fx.add({ k: h ? 'hook_heart' : 'hook_link', p: vec(V, x, y, z), v: vec(V, rnd(-3.4, 3.4) * sp, rnd(2, 5.4) * sp, rnd(-3.4, 3.4) * sp), g: h ? 2 : 11, drag: 1.3, w: s, h: s, w1: s, h1: s, life: rnd(.5, .95) * (V.fx.style ? .6 : 1), rot: h ? rnd(-.4, .4) : rnd(0, 6), dr: h ? 0 : rnd(-10, 10), ca: h ? c.r : i % 4 < 2 ? c.s : c.c, cb: NO, z: 5 }); } };
const ring = (V, x, y, z, S, life = .36, o = {}) => { const c = paint(V); V.fx.add({ k: 'hook_ring', p: vec(V, x, y, z), mode: 'ground', w: S, h: S, w1: S * 1.1, h1: S * 1.1, life, ca: c.s, cb: c.c, z: 1, ...o }); };
const mid = (V, e) => { const p = FACE[e.id].at; return p ? [p.x, p.y, p.z] : [e.x, 1, e.z]; };

/* ---------- ป้ากุญแจ ---------- */
function auntie(b, T, bone = 0, k = 1, yaw = 0) {
  const ball = new T.SphereGeometry(1, 14, 10), box = new T.BoxGeometry(1, 1, 1), put = (g, c, at, scale = [1, 1, 1], rot = [0, 0, 0]) => b.add(g, c, { bone, at: at.map(v => v * k), scale: scale.map(v => v * k), rot });
  const w = .27, h = .20, r = .11, s = new T.Shape(); s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.quadraticCurveTo(w, -h, w, -h + r); s.lineTo(w * .92, h - r); s.quadraticCurveTo(w * .90, h, w * .92 - r, h); s.lineTo(-w * .92 + r, h); s.quadraticCurveTo(-w * .90, h, -w * .92, h - r); s.lineTo(-w, -h + r); s.quadraticCurveTo(-w, -h, -w + r, -h);
  put(new T.ExtrudeGeometry(s, { depth: .16, bevelEnabled: true, bevelThickness: .035, bevelSize: .03, bevelSegments: 2, curveSegments: 5 }), SKY, [0, 0, -.08]); put(box, DEEP, [0, -.196, 0], [.46, .05, .225]);
  put(new T.TorusGeometry(.150, .040, 8, 14, Math.PI), PEARL, [0, .40, 0], [1, 1.2, 1]); for (const q of [-1, 1]) put(new T.CylinderGeometry(.040, .040, .24, 8), PEARL, [q * .150, .29, 0]); // ห่วงกุญแจ
  for (const [x, y, z, q] of [[-.27, .20, .02, .085], [-.20, .29, .05, .088], [-.09, .325, .075, .088], [.03, .335, .08, .090], [.14, .315, .07, .088], [.24, .26, .04, .086], [.29, .16, .01, .074], [-.31, .10, .01, .070], [-.13, .30, -.08, .10], [.10, .31, -.08, .10], [-.25, .20, -.07, .085], [.25, .20, -.07, .085]]) { put(ball, CHOC, [x, y, z], [q, q, q]); } // ผมดัดลอน
  for (const q of [-1, 1]) { put(ball, CORAL, [q * .205, -.045, .112], [.045, .030, .014]); put(ball, PEARL, [q * .300, -.03, .02], [.032, .032, .032]); put(ball, CORAL, [q * .300, -.085, .02], [.026, .034, .026]); } void yaw;
}
// ปากรูกุญแจ ตา และขนตา แยกชิ้นไว้ให้ขยับได้
const eyes = (b, T, k = 1, bone = 0, dz = 0, lid = 0) => { const ball = new T.SphereGeometry(1, 12, 9), box = new T.BoxGeometry(1, 1, 1), put = (g, c, at, scale, rot = [0, 0, 0]) => b.add(g, c, { bone, at: at.map(v => v * k), scale: scale.map(v => v * k), rot }); for (const q of [-1, 1]) { if (lid) put(new T.TorusGeometry(.052, .016, 6, 10, Math.PI), INK, [q * .105, .055, .125 + dz], [1, .8, 1], [0, 0, Math.PI]); else { put(ball, '#ffffff', [q * .105, .070, .112 + dz], [.064, .072, .028]); put(ball, INK, [q * .098, .066, .136 + dz], [.028, .036, .014]); } for (const j of [0, 1, 2]) put(box, INK, [q * (.125 + j * .030), .142 - j * .016, .118 + dz], [.013, .050, .016], [0, 0, -q * (.25 + j * .4)]); } };
const mouth = (b, T, k = 1, bone = 0) => { const ball = new T.SphereGeometry(1, 12, 9), put = (g, c, at, scale) => b.add(g, c, { bone, at: at.map(v => v * k), scale: scale.map(v => v * k) }); put(ball, CORAL, [0, -.072, .112], [.074, .060, .026]); put(ball, INK, [0, -.064, .128], [.036, .036, .018]); put(ball, INK, [0, -.098, .126], [.022, .034, .016]); };

export default {
  id: 'hook', colors: [PEARL, SKY, CHOC], dark: DARK, portrait: .35, poses, particles, reach: .5, trail: { width: NEW ? .075 : .16, kind: 1 },
  gear(b, { T }) {
    const tor = new T.TorusGeometry(1, .30, 7, 12); auntie(b, T, 15, .92); eyes(b, T, .92, 15); mouth(b, T, .92, 15);
    for (let i = 0; i < 3; i++) b.add(tor, i % 2 ? CHOC : SKY, { bone: 5, at: [0, -.055 - i * .038, 0], rot: [Math.PI / 2, 0, 0], scale: [.108, .108, .070] }); // โซ่พันข้อมือ
    for (let i = 0; i < 9; i++) { const u = i / 8; b.add(tor, i % 2 ? CHOC : SKY, { bone: 1, at: [mix(-.20, .20, u), mix(.36, .02, u), .175 + Math.sin(u * Math.PI) * .035], rot: [i % 2 ? .9 : 0, i % 2 ? .6 : 0, .8], scale: [.050, .038, .045] }); } // สายสะพายโซ่
  },
  // ในสนามป้าวาดจาก field   ในรูปหน้าตรงให้ป้าห้อยอยู่ที่มือ
  weapon(a, { T, M, dt }) {
    a.chainQ ||= [new T.Vector3(), new T.Quaternion(), new T.Vector3(), new T.Vector3(1, 1, 1), new T.Matrix4()]; const [p, q, s] = a.chainQ; a.inField = Math.max(0, (a.inField || 0) - 1); if (a.inField > 0 && dt !== undefined) { M[15].makeScale(0, 0, 0); M[16].makeScale(0, 0, 0); return; }
    p.set(-.30, -.02, .20).applyMatrix4(a.hip); q.setFromRotationMatrix(a.root); s.set(1, 1, 1); M[15].compose(p, q, s); M[16].makeScale(0, 0, 0);
  },
  note(fx, e, p) { const [, s] = this.tint, z = .20; fx.put({ k: 'hook_link', p, v: p.clone().set(e.dx * 2.6, 3.6, e.dz * 2.6), g: 10, drag: 1.2, w: z, h: z, life: .30, rot: rnd(0, 6), dr: 9, ca: s, cb: NO, z: 5 }); }, // ลุคใหม่: ห่วงหลุดหนึ่งข้อ
  hitFx(fx, e, { p, d, S, lv, q }) {
    const [w, s, c] = this.tint, up = p.clone(); up.y += .06;
    fx.add({ k: 'hook_ring', p: up, w: S * 1.0, h: S * 1.0, w1: S * 1.35, h1: S * 1.35, life: .22 + lv * .06, ca: s, cb: c, z: 0, pull: -.7, rot: rnd(0, 6) }); fx.add({ k: 'hook_clang', p: up, w: S * .5, h: S * .5, w1: S * (.55 + lv * .10), h1: S * (.55 + lv * .10), life: .13 + lv * .03, rot: rnd(-.4, .4), s: rnd(0, .1), ca: s, cb: w, z: 1, pull: -.5 });
    for (let i = 0; i < (1 + lv * 2) * q; i++) { const z = rnd(.10, .17), v = p.clone().set(d.x * rnd(1, 5) + rnd(-2, 2), rnd(1.5, 4.5), d.z * rnd(1, 5) + rnd(-2, 2)); fx.add({ k: 'hook_link', p, v, g: 10, drag: 1.4, w: z, h: z, w1: z, h1: z, life: rnd(.4, .7), rot: rnd(0, 6), dr: rnd(-10, 10), ca: i % 2 ? s : c, cb: NO, z: 5 }); }
  },
  ev: {
    throw(V, e) { jingle(V.snd, 7, .10, .028); if (V.snd.ready()) V.snd.noise(900, 2600, .14, .2, { q: 1.6 }); FACE[e.id].talk = 1; },
    latch(V, e) { clack(V.snd, .55); aunt(V.snd, [[330, .09], [440, .14]]); say(V, e, e.to, 1.95, 'ติดแล้ว รักกันนะ', 1); links(V, e.x2, 1, e.z2, 7, .8, 1); V.shake(.25); V.buzz([0, 30, 40, 30]); },
    back(V, e) { jingle(V.snd, 8, .1); say(V, e, e.id, 1.9, 'เขายันอยู่ ลอยไปหาเอง!', 0); },
    shine(V, e) { const s = V.snd, [x, y, z] = mid(V, e), c = paint(V); if (s.ready()) { s.tone(1568, 1568, .22, .20, { type: 'triangle', dirty: false, wet: .3 }); s.tone(2349, 2349, .26, .12, { type: 'triangle', dirty: false, at: .04, wet: .3 }); } V.fx.add({ keep: 1, k: 'hook_wink', p: vec(V, x, y + .06, z), w: .95, h: .95, w1: .95, h1: .95, life: SHINE / 60, ca: c.s, cb: c.r, z: 12, pull: .7 }); },
    yank(V, e) { jingle(V.snd, 6, .12, .02); clang(V.snd, .4); say(V, e, e.to, 1.9, 'มานี่!', 1); V.lines(.6, 2.4); V.shake(.35); for (let i = 0; i < 4; i++) V.fx.dust(mix(e.x2, e.x, i / 5), mix(e.z2, e.z, i / 5), 2, 2, .22); },
    tug(V) { jingle(V.snd, 3, .08, .02); },
    cut(V, e) { clack(V.snd, .6); aunt(V.snd, [[392, .07], [262, .18]], .15); const [x, y, z] = mid(V, e); links(V, x, y, z, 12, 1); ring(V, x, .05, z, 1.8); say(V, e, e.to, 1.95, 'ปลดได้!', 1); V.shake(.3); V.fx.style || V.flash([[1, 40]]); },
    dizzy(V, e) { aunt(V.snd, [[300, .12], [240, .12], [300, .12], [200, .2]]); say(V, e, e.id, 1.9, 'ป้ามึนแล้ว!', 0); },
    bite(V, e) { clack(V.snd, .5); aunt(V.snd, [[300, .08], [220, .16]]); say(V, e, e.id, 1.9, 'งับผิดคน!', 0); },
    loose(V) { if (V.snd.ready()) V.snd.noise(2600, 1500, .03, .2, { q: 1.4 }); },
    floor(V, e) { clang(V.snd, .32); FACE[e.id].mad = 1; V.tag({ x: e.x, y: 1, z: e.z }, 'งับพื้นแน่น!', e.id ? 1 : 0); ring(V, e.x, .05, e.z, 1.2); V.fx.dust(e.x, e.z, 6, 3, .2); },
    over(V, e) { jingle(V.snd, 8, .12, .05); aunt(V.snd, [[520, .1], [390, .1], [260, .25]]); V.tag({ x: e.x, y: .8, z: e.z }, 'ป้าร่วงขอบไปแล้ว!', e.id ? 1 : 0); },
    kick(V, e) { clang(V.snd, .4); aunt(V.snd, [[420, .06], [420, .06], [330, .12]]); V.tag({ x: e.x, y: 1, z: e.z }, 'เตะป้าทำไม!', e.id ? 1 : 0); links(V, e.x, .4, e.z, 6); },
    zip(V, e) { jingle(V.snd, 9, .1, .02); V.fx.dust(e.x, e.z, 8, 5, .26); V.lines(.5, 3); },
    spike(V, e) { clang(V.snd, .25); jingle(V.snd, 5); ring(V, e.x, .05, e.z, 1.0, .3); V.fx.dust(e.x, e.z, 5, 3, .2); },
    jerk(V, e) { clang(V.snd, .35); jingle(V.snd, 4, .1, .02); say(V, e, e.to, 1.9, 'โซ่ตึง!', e.to !== 0); const [x, y, z] = mid(V, e); links(V, x, y, z, 5, .7); V.shake(.3); },
    flop(V, e) { const s = V.snd; clang(s, .3); if (s.ready()) s.tone(420, 130, .3, .22, { type: 'triangle', dirty: false, at: .05 }); say(V, e, e.to, 1.6, 'หงายเอง!', 0); V.fx.dust(e.x2, e.z2, 9, 4, .26); V.shake(.25); },
    spin(V, e) { jingle(V.snd, 12, .1, .05); aunt(V.snd, [[262, .1], [330, .1], [392, .1], [523, .2]]); say(V, e, e.id, 2.1, 'หมุนไปด้วยกัน!', 1); },
    fling(V, e) { clang(V.snd, .5); say(V, e, e.oops ? e.id : e.to, 1.9, e.oops ? 'เราปลิวเอง!' : 'ปล่อย!', !e.oops); V.hitAt.set(e.x2, 1, e.z2); V.lines(.9, 2); V.shake(.5); ring(V, (e.x + e.x2) / 2, .05, (e.z + e.z2) / 2, 2.6, .4); },
    open(V, e) { clack(V.snd, .5); aunt(V.snd, [[262, .1], [220, .2]]); say(V, e, e.id, 1.9, 'ปลดให้ก็ได้', 1); links(V, e.x, 1, e.z, 10, 1); ring(V, e.x, .05, e.z, 2, .34); },
    bored(V, e) { clack(V.snd, .35); aunt(V.snd, [[240, .16], [200, .26]]); say(V, e, e.id, 1.8, 'ป้าเบื่อแล้ว', 0); },
    tangle(V, e) { clang(V.snd, .5); say(V, e, e.id, 1.9, 'พันกันหมด!', 0); links(V, (e.x + e.x2) / 2, 1, (e.z + e.z2) / 2, 14); },
    over2(V, e) { V.fx.dust(e.x2, e.z2, 8, 4, .26); V.shake(.35); },
    hang(V, e) { clang(V.snd, .5); jingle(V.snd, 6, .1, .04); aunt(V.snd, [[523, .08], [523, .08], [660, .2]]); say(V, e, e.to, 1.6, 'ห้อยแล้ว กดรัวๆ!', e.to === 0); V.shake(.5); V.buzz([0, 60]); },
    climb(V, e) { const s = V.snd; jingle(s, 2, .1, .03); if (s.ready()) s.tone(240, 420, .09, .2, { type: 'triangle', dirty: false }); FACE[e.id].mad = 1; },
    snip(V, e) { clack(V.snd, .6); say(V, e, e.to, 1.9, 'ปลดทัน!', 1); const [x, y, z] = mid(V, e); links(V, x, Math.max(.4, y), z, 12); V.fx.style || V.flash([[1, 45]]); V.shake(.4); },
    snap(V, e) { clack(V.snd, .5); aunt(V.snd, [[392, .12], [294, .12], [196, .3]]); say(V, e, e.to, 1.9, 'ป้าไม่ไหวแล้ว!', 0); links(V, e.x2, .3, e.z2, 10); },
    dragged(V, e) { aunt(V.snd, [[330, .08], [440, .08], [554, .22]]); say(V, e, e.to, 1.9, 'ไปด้วยกันนะ!', 0); V.lines(.8, 2); V.shake(.5); V.fx.dust(e.x2, e.z2, 9, 4, .26); },
    both() {},
    saved(V, e) { clang(V.snd, .4); say(V, e, e.id, 1.8, 'ป้าช่วยไว้!', 1); links(V, e.x, .2, e.z, 8, .8, 1); },
    aunt(V, e) { clang(V.snd, .5); aunt(V.snd, [[196, .14], [262, .14], [330, .3]], .2); say(V, e, e.id, 1.0, 'ป้าใหญ่มาเอง!', 1); V.shake(.5); V.lines(.8, 2); V.fx.dust(e.x, e.z, 12, 5, .3); },
    grabbed(V, e) { clack(V.snd, .7); links(V, e.x2, 1.1, e.z2, 10, 1, 1); V.shake(.4); },
    boomerang(V, e) { aunt(V.snd, [[420, .1], [300, .1], [420, .1], [300, .1]]); V.tag({ x: e.x, y: 1.9, z: e.z }, 'พลาด... ป้ากลับมา', e.id ? 1 : 0); },
    squash(V, e) { V.snd.hit?.(3); clang(V.snd, .5); say(V, e, e.id, 2.1, 'โดนป้าทับเอง!', 0); V.fx.dust(e.x, e.z, 14, 5, .32); ring(V, e.x, .05, e.z, 2.6, .45); V.shake(.6); },
    crush(V, e) { clang(V.snd, .7); V.hitAt.set(e.x2, .8, e.z2); say(V, e, e.id, 2.0, 'รักกันไว้ลูก!', 1); links(V, e.x2, .8, e.z2, 18, 1.3, 1); ring(V, e.x2, .05, e.z2, 4, .5); V.lines(1.2, 2); V.shake(1); V.flash([[-1, 50], [1, 45]]); V.buzz([0, 80]); },
  },
  swing(V, e, m) { const s = V.snd, id = e.move; if (['hook_y', 'hook_w', 'hook_l', 'hook_u', 'hook_h', 'hook_z'].includes(id)) { jingle(s, 9, .06, .05); if (id === 'hook_u') s.charge?.(); return true; } if (m.parry) { jingle(s, 3, .08, .02); return true; } jingle(s, 3, .06, .03); s.swing(m.lv > 1 ? 2 : 1); return true; },
  slam(V, e) { clang(V.snd, .45); ring(V, e.x, .05, e.z, 2.6, .4); V.fx.dust(e.x, e.z, 10, 5, .28); links(V, e.x, .3, e.z, 6); },
  hit(V, e) { clang(V.snd, .14 + (e.lv || 1) * .10); if (e.move === 'hook_uf' || e.move === 'hook_wf') V.shake(.4); },
  move(V, f, a, t, id) { const p1 = whirl(id, t, f), p0 = t > 1 && whirl(id, t - 1, f); if (p1 && p0) { const s = Math.sin(f.face), c = Math.cos(f.face), C = paint(V), v = Math.hypot(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]); if (v > .16) for (const u of [0, .5]) { const q = [0, 1, 2].map(j => mix(p0[j], p1[j], u)), w = .13 + v * .10; V.fx.add({ k: 'hook_bead', p: vec(V, f.x + s * q[2] + c * q[0], f.y + q[1], f.z + c * q[2] - s * q[0]), w, h: w, w1: .02, h1: .02, life: .20, ca: (t + (u ? 1 : 0)) % 2 ? C.s : C.c, cb: NO, z: 2, pull: -.3 }); } }
    const x = Math.sin(f.face), z = Math.cos(f.face); if (id === 'hook_l' && t > 25 && t < 58 && t % 2 === 0) { V.fx.dust(f.x - x * .3, f.z - z * .3, 1, 2, .18, f.face + Math.PI); const o = mate(V.w, f); if (o) V.fx.dust(o.x, o.z, 2, 2, .2); } if (id === 'hook_z' && t > 17 && t < 30) V.fx.dust(f.x, f.z, 1, 2, .18, f.face + Math.PI); },
  tick(V, f, a) { VV = V; V.acts.forEach((a, i) => { ACT[i] = a; }); const F0 = FACE[f.id]; F0.talk = Math.max(0, F0.talk - .025); F0.mad = Math.max(0, F0.mad - .03); void a; },
  pips: f => f.k?.on === 1 ? Math.ceil(clamp(f.k.t / 540, 0, 1) * 3) : 0,

  /* ---------- โซ่ ป้า และห่วงรัดเอว ---------- */
  field({ T, i, scene, cam, shared, add, PLAIN }) {
    const vs = inst => `attribute vec3 color, sn; uniform float uOut; uniform vec2 uRes; varying vec3 vN, vC, vW; void main(){ vC = color; mat4 W = modelMatrix ${inst ? '* instanceMatrix' : ''}; vec4 w = W * vec4(position, 1.); w.y = max(w.y, w.y < -.9 ? w.y : .03); vN = normalize(mat3(W) * normal); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;
      #ifdef OUTLINE
      vec2 d = (projectionMatrix * viewMatrix * vec4(normalize(mat3(W) * sn + 1e-6), 0.)).xy; gl_Position.xy += normalize(d + 1e-5) * uOut / uRes * 2. * min(gl_Position.w, 7.5);
      #endif
    }`, FS = `precision highp float; uniform float uInk, uHot; varying vec3 vN, vC, vW; ${SHADE}
      void main(){
        #ifdef OUTLINE
        gl_FragColor = vec4(uInk > .5 ? vec3(1.) : uInk < -.5 ? vec3(0.) : vec3(.11, .08, .07), 1.); return;
        #endif
        vec3 N = normalize(vN), V = normalize(cameraPosition - vW); float d = dot(N, ${LIGHT}), rim = 1. - max(dot(N, V), 0.); if (abs(uInk) > .5) { gl_FragColor = vec4(inkBody(vC, d, rim), 1.); return; }
        gl_FragColor = vec4(mix(toon(vC, max(d, .25), 0., vW.y), vec3(1., .42, .37), uHot), 1.); }`;
    const mk = inst => { const u = { ...shared, uHot: { value: 0 } }; return { u, m: [[{ OUTLINE: 1 }, T.BackSide], [{}, T.FrontSide]].map(([defines, side]) => new T.ShaderMaterial({ vertexShader: vs(inst), fragmentShader: FS, uniforms: u, defines, side })) }; }, solid = mk(false), chain = mk(true), all = [];
    const mesh = make => { const b = new Build(); make(b); const g = b.done(), l = solid.m.map(mt => { const m = new T.Mesh(g, mt); m.frustumCulled = false; m.visible = false; m.matrixAutoUpdate = false; scene.add(m); all.push(m); return m; }); return M => { for (const m of l) { m.visible = true; m.matrix.copy(M); m.matrixWorldNeedsUpdate = true; } }; };
    const body = mesh(b => auntie(b, T)), open = mesh(b => eyes(b, T)), shut = mesh(b => eyes(b, T, 1, 0, 0, 1)), lips = mesh(b => mouth(b, T)), cuff = mesh(b => { b.add(new T.TorusGeometry(1, .16, 7, 20), SKY, { rot: [Math.PI / 2, 0, 0], scale: [.30, .30, .26] }); b.add(new T.SphereGeometry(1, 10, 8), CORAL, { at: [.03, -.02, .305], scale: [.06, .06, .04] }).add(new T.SphereGeometry(1, 10, 8), CORAL, { at: [-.03, -.02, .305], scale: [.06, .06, .04] }).add(new T.ConeGeometry(.075, .10, 8), CORAL, { at: [0, -.10, .300], rot: [Math.PI, 0, 0], scale: [1, 1, .5] }); });
    // สองห่วงต่อหนึ่งชิ้น ฟ้าหนึ่ง ช็อกโกแลตหนึ่ง วางขวางกัน
    const lb = new Build(), tor = new T.TorusGeometry(1, .34, 6, 12); lb.add(tor, SKY, { at: [0, 0, -.068], rot: [Math.PI / 2, 0, 0], scale: [.062, .092, .062] }).add(tor, CHOC, { at: [0, 0, .068], rot: [Math.PI / 2, 0, Math.PI / 2], scale: [.092, .062, .062] }); const lg = lb.done(), N = 34, rope = chain.m.map(mt => { const m = new T.InstancedMesh(lg, mt, N); m.frustumCulled = false; m.visible = false; m.count = 0; scene.add(m); all.push(m); return m; });
    const mark = add(new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), PLAIN, `varying vec2 vU; varying vec3 vW; uniform vec3 uA; void main(){ if (abs(uInk) > .5 || ground(vW.xz) > 0.) discard; vec2 p = vU * 2. - 1.; float r = length(p), an = atan(p.y, p.x), n = 22., f = fract(an / 6.28318 * n) - .5, d = max(abs(r - .94) - .022, abs(f) - .34); if (d > 0.) discard; gl_FragColor = vec4(mix(vec3(.39, .21, .12), vec3(1., .42, .37), step(100., uA.x)), .75); }`); mark.renderOrder = 1; all.push(mark);
    const A = new T.Vector3(), B = new T.Vector3(), C = new T.Vector3(), D = new T.Vector3(), X = new T.Vector3(), Y = new T.Vector3(), Q = new T.Quaternion(), S = new T.Vector3(), M4 = new T.Matrix4(), E = new T.Euler(), Z = new T.Vector3(0, 0, 1), at = new T.Vector3(); let n = 0, sway = 0, init = false; const hide = () => { for (const m of all) m.visible = false; };
    // โซ่จาก p ไป q หย่อน sag เมตร สั่น buzz   ความยาวข้อคงที่ จำนวนข้อเปลี่ยนตามระยะ
    const pt = (p, q, sag, u, out, buzz, time) => { out.lerpVectors(p, q, u); const k = 4 * u * (1 - u); out.y -= sag * k; if (buzz) out.y += Math.sin(time * 95 + u * 22) * buzz * k; if (out.y < .07 && p.y > 0 && q.y > 0) out.y = .07; return out; };
    const run = (p, q, sag, buzz, time) => { const len = p.distanceTo(q) + sag * sag * 1.6, c = clamp(Math.round(len / .262), 1, N - n); for (let j = 0; j < c && n < N; j++, n++) { pt(p, q, sag, j / c, X, buzz, time); pt(p, q, sag, (j + 1) / c, Y, buzz, time); S.subVectors(Y, X); const l = S.length() || .01; Q.setFromUnitVectors(Z, S.divideScalar(l)); X.add(Y).multiplyScalar(.5); M4.compose(X, Q, S.set(1, 1, clamp(l / .262, .7, 1.5))); for (const m of rope) m.setMatrixAt(n, M4); } };
    const put = (p, size, yaw, roll, face, bob) => { Q.setFromEuler(E.set(bob || 0, yaw, roll, 'YXZ')); M4.compose(p, Q, S.setScalar(size)); body(M4); (face.shut ? shut : open)(M4); const t = face.talk; M4.compose(X.set(0, -.072 * size * t * .8, 0).applyQuaternion(Q).add(p), Q, S.set(size * (1 - t * .15), size * (1 + t * 1.1), size)); lips(M4); };
    return { hide, update(f, seen, { time, w }) {
      hide(); n = 0; if (f.out) return; const k = f.k, a = ACT[f.id] || null, me = seen[f.id] || f, o = mate(w, f), ao = o && ACT[o.id], os = o && (seen[o.id] || o), f0 = FACE[f.id], atk = f.st === 'atk', id = atk ? f.move : '', t = f.t; if (!a) return; a.inField = 3;
      const cy = Math.atan2(cam.position.x - me.x, cam.position.z - me.z), talk = f0.talk > 0 ? Math.abs(Math.sin(time * 22)) * f0.talk : 0; solid.u.uHot.value = 0; chain.u.uHot.value = 0;
      A.set(0, -.07, 0).applyMatrix4(a.m[5]); let size = .80, sag = .25, buzz = 0, roll = Math.sin(time * 3) * .10, face = { talk, shut: 0 }, yaw = cy;
      if (atk && id === 'hook_u' && k.big) { // ป้าใหญ่
        const lift = k.big === 2 ? me.y * .55 + 1.45 + (k.ut > 34 ? (40 - k.ut) * .10 - .6 : 0) : k.big === 3 ? .95 + Math.sin(clamp(k.ut / 24, 0, 1) * 3.14) * 1.7 + clamp((k.ut - 14) / 10, 0, 1) * .9 : 1.05; B.set(k.x, lift, k.z); size = k.big === 2 ? 2.0 : 2.3; roll = k.big === 2 ? Math.sin(time * 14) * .10 : k.big === 3 ? k.ut * .5 : 0;
        put(B, size, cy, roll, { talk: .5 + talk * .5, shut: k.big === 3 }); D.copy(B); D.y += .45; run(A, D, .1, .01, time); if (k.big === 2 && ao) { C.set(0, 0, 0).applyMatrix4(ao.m[0]); run(C, D, .1, .01, time); cuff(ao.m[0]); }
      } else if (atk && id === 'hook_u' && t < 34 && t > 3) { // ควงจนตัวโต
        const v = t * .11 + t * t * .012, r = .55 + t * .022; B.set(me.x + Math.sin(v) * r, me.y + 2.3, me.z + Math.cos(v) * r); put(B, .8 + t * .05, cy, 0, { talk: .4, shut: 0 }); run(A, B, .05, 0, time);
      } else if (k.on === 1 && o && !o.out && ao) { // ล่ามอยู่: ป้าอยู่กลางโซ่
        C.set(0, -.02, 0).applyMatrix4(ao.m[0]); cuff(ao.m[0]); const d = Math.hypot(os.x - me.x, os.z - me.z), slack = clamp(1 - d / k.len, 0, 1), hot = k.sh > 0, tight = d > k.len - .12 || k.pn > 0 || !!k.sp || k.hg > 0;
        sag = tight ? .03 : .10 + slack * 1.05; buzz = hot ? .035 : tight ? .014 : 0; const fall = k.hg > 0, low = hanging(f) ? me : hanging(o) ? os : null; D.lerpVectors(A, C, .5); if (fall && low) { const [x, z] = floor.rim(w, low.x, low.z, .12); D.set(x, .16, z); } else D.y = Math.max(.30, D.y - sag * .85);
        sway += ((f.vx + (o.vx || 0)) * .02 - sway) * .1; B.copy(D); run(A, B, fall ? 0 : sag * .35, buzz, time); run(B, C, fall ? 0 : sag * .35, buzz, time);
        at.copy(B); at.y += tight ? -.02 : -.10; const strain = tight ? Math.sin(time * 40) * .05 : 0; put(at, hot ? 1.08 : .88, Math.atan2(cam.position.x - at.x, cam.position.z - at.z), strain + (tight ? 0 : Math.sin(time * 2.4) * .16) + clamp(sway, -.4, .4), { talk: hot ? .1 : tight ? .7 : talk, shut: !hot && !tight && slack > .45 && f0.talk <= 0 ? 1 : 0 }); if (hot && Math.floor(time * 20) % 2) chain.u.uHot.value = .55;
        f0.at = f0.at || new T.Vector3(); f0.at.copy(at); mark.visible = !fall && !k.sp; mark.position.set((me.x + os.x) / 2, .032, (me.z + os.z) / 2); mark.scale.setScalar(k.len / 2 + .3); { const z = k.len / 2 + .3; mark.u.uA.value.set(tight || hot ? 100 : 0, 0, 0); }
      } else if (k.q) { const q = k.q, y = 1.15 + Math.sin(clamp(q.t / q.far, 0, 1) * 3.14) * .12 - clamp((q.t / q.far - .8) * 4, 0, .9); B.set(q.x, y, q.z); put(B, .92, cy, q.t * .55, { talk: 1, shut: 0 }); run(A, B, .06, .02, time);
      } else if (k.on === 2 || k.vz && atk) { const over = k.on === 2 && k.wt; B.set(k.x, over ? -.15 : .20, k.z); if (over) { const g = 1 + .5 / (Math.hypot(k.x, k.z) || 1); B.x *= g; B.z *= g; } put(B, .92, cy, over ? Math.sin(time * 6) * .3 : Math.sin(time * 30) * .05, { talk: over ? 1 : .75, shut: !over }, over ? 0 : .5); const d = Math.hypot(k.x - me.x, k.z - me.z); D.copy(B); D.y += .2; run(A, D, clamp((LEN - d) * .25, .02, .5), 0, time);
      } else if (k.d > 0) { B.set(me.x + Math.sin(me.face ?? f.face) * .18, me.y + .24, me.z + Math.cos(f.face) * .18); put(B, .86, cy, Math.sin(time * 18) * .08, { talk: .8, shut: 1 }); run(A, B, .15, 0, time);
      } else { // ห้อยจากมือ หรือเหวี่ยงตามท่า
        const p = whirl(id, t, f), s = Math.sin(f.face), c = Math.cos(f.face); if (p) B.set(me.x + s * p[2] + c * p[0], me.y + p[1], me.z + c * p[2] - s * p[0]); else { const back = f.st === 'run' ? .42 : .06; B.set(A.x - s * back + Math.sin(time * 2.2) * .04, A.y - (f.st === 'run' ? .20 : .50), A.z - c * back + Math.cos(time * 1.9) * .03); if (f.st === 'win') B.set(A.x, A.y + .42, A.z); if (['down', 'rise'].includes(f.st)) B.set(me.x + c * .7, .22, me.z - s * .7); }
        if (!init) { at.copy(B); init = true; } else at.lerp(B, p ? 1 : .35); if (at.distanceTo(B) > 2) at.copy(B); put(at, p ? .95 : .84, cy, p ? 0 : k.dz > 0 ? Math.sin(time * 7) * .4 : roll, { talk: p ? .5 : talk, shut: k.dz > 0 && f.st !== 'win' || !p && f.st === 'idle' && t > 120 && t % 360 < 190 ? 1 : 0 }); D.copy(at); D.y += p ? 0 : .42; run(A, D, p ? .04 : .05, 0, time);
      }
      for (const m of rope) { m.visible = n > 0; m.count = n; m.instanceMatrix.needsUpdate = true; } void HANG;
    } };
  },
  photo: {
    atk: [1.7, { 0: 'atk', 8: 'atk', 19: 'atk' }, [5, 13, 28, 36]], skill: [4, { 0: 'skill' }, [14, 24, 32, 44]], hold: [5.4, { 0: 'skill+hold' }, [22, 36, 46, 56]], dash: [4.6, { 0: 'run', 22: 'run,atk' }, [28, 34, 40, 50]], rskill: [4, { 0: 'run', 16: 'run,skill' }, [28, 36, 41, 52]],
    jatk: [1.4, { 0: 'jump', 8: 'atk' }, [16, 21, 28, 40]], jskill: [4, { 0: 'jump', 8: 'skill' }, [14, 20, 28, 40]], gatk: [1.5, { 2: 'guard,atk' }, [6, 14, 21, 30], 'atk'], gskill: [1.5, { 2: 'guard,skill' }, [6, 16, 26, 36], 'atk'], ult: [4, { 0: 'ult' }, [22, 38, 62, 88]],
  },
};
// ตำแหน่งป้าเทียบกับตัวคนถือ ตอนฟาดเป็นลูกตุ้ม [ขวา-ซ้าย, สูง, หน้า]
function whirl(id, t) {
  const arc = (a0, a1, r, y0, y1, t0, t1) => { const u = clamp((t - t0) / (t1 - t0), 0, 1), v = u * u * (3 - 2 * u), a = mix(a0, a1, v), q = r * (.55 + .45 * Math.sin(clamp(u * 1.25, 0, 1) * 1.57)); return [Math.sin(a) * q, mix(y0, y1, v), Math.cos(a) * q]; };
  if (id === 'hook_1' && t < 20) return arc(-2.4, 1.1, 1.65, 1.5, 1.1, 0, 9); if (id === 'hook_2' && t < 22) return arc(1.9, -1.3, 1.65, 1.3, 1.1, 2, 12); if (id === 'hook_r' && t < 38) return arc(-2.3, 1.7, 2.4, .7, .30, 8, 26); if (id === 'hook_d' && t < 34) return [0, 1.0, t < 8 ? .3 : 1.25];
  if (id === 'hook_3' && t < 34) { const u = clamp((t - 6) / 5, 0, 1), a = mix(-2.0, 1.45, u * u); return [0, 1.2 + Math.cos(a) * 1.05, Math.sin(a) * 1.55 * (a > 0 ? 1 : .5)]; } if (id === 'hook_j') { const u = clamp((t - 9) / 5, 0, 1); return [0, mix(2.3, .25, u), mix(-.3, .75, u)]; }
  if ((id === 'hook_h' || id === 'hook_s') && t < 31) { if (id === 'hook_s') return t < 17 ? [-.6 - Math.sin(t * .5) * .3, 1.5 + Math.cos(t * .5) * .35, -.6] : null; const a = t * t * .022 + t * .2; return [Math.sin(a) * 1.0, 2.15, Math.cos(a) * 1.0]; }
  if (id === 'hook_g' && t < 18) return [0, 1.12, .62]; if (id === 'hook_k' && t < 18) return [0, .72, .55]; return null;
}
