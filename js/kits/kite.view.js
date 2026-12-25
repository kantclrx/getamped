// ภาพของว่าวสายฟ้า: ว่าวจุฬาหน้ากวน สายไฟฟ้า ป้ายเหลืองดำไฟแรงสูง และโครงกระดูกตอนโดนช็อต
import { covers } from '../crew.js'; import { SHADE, LIGHT } from '../look.js'; import { Build } from '../rig.js'; import { FULL, FUSE, BACK } from './kite.js'; import { MOVES } from '../moves.js'; import { LOOK } from '../style.js'; import { CYCLE, late } from '../odd.js';
const Y = '#ffe92e', K = '#17141f', W = '#fffbe6', SKY = 2.7; // SKY = ว่าวลอยสูงเท่านี้
const lerp = (a, b, u) => a + (b - a) * u, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a), ease = u => u * u * (3 - 2 * u);
export const MISS = []; // ฟ้าผ่าครั้งล่าสุดไม่โดนใคร
export const TIP = []; // ปลายหลอดด้ายของแต่ละคน สายว่าวเริ่มตรงนี้

/* ---------- รูปว่าวจุฬา: แฉกหัว ปีกสองข้าง ขาสองข้าง   part แยกชิ้นที่ขยับได้ 0 ตัว 1 หาง 2 คิ้วซ้าย 3 คิ้วขวา 4 ตาดำ 5 ปากตกใจ 6 ตาขาว 7 ปากฟันเลื่อย ---------- */
export function star(T, k = 1, depth = .06) {
  const tips = [[0, 1.02], [.98, .20], [.60, -.82], [-.60, -.82], [-.98, .20]], dips = [[.23, .40], [.40, -.14], [0, -.40], [-.40, -.14], [-.23, .40]], s = new T.Shape(), bulge = (a, b, q = .16) => { const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, l = Math.hypot(mx, my) || 1; return [(mx + mx / l * q) * k, (my + my / l * q) * k]; };
  s.moveTo(tips[0][0] * k, tips[0][1] * k); for (let i = 0; i < 5; i++) { const t = tips[i], d = dips[i], n = tips[(i + 1) % 5]; s.quadraticCurveTo(...bulge(t, d), d[0] * k, d[1] * k); s.quadraticCurveTo(...bulge(d, n), n[0] * k, n[1] * k); }
  return new T.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 5 }).translate(0, 0, -depth / 2);
}
function kiteShape(b, { T, ball, tube }, bone) {
  const B = i => bone ?? i, mini = bone !== undefined, box = new T.BoxGeometry(1, 1, 1), put = (g, c, at, scale, rot = [0, 0, 0], part = 0) => b.add(g, c, { bone: B(part), at, scale, rot });
  put(star(T, 1, .07), K, [0, 0, 0], [1, 1, 1]); put(star(T, .86, .10), W, [0, .012, 0], [1, 1, 1]); put(star(T, .60, .125), Y, [0, .01, 0], [1, 1, 1]);
  put(tube, K, [0, .68, 0], [.018, .55, .07]); put(tube, K, [0, -.38, 0], [.018, .40, .07]);
  for (const s of [1, -1]) { // หน้าทั้งสองด้าน มองจากทางไหนก็เห็นมันยิ้ม
    const z = s * .075; for (const x of [-1, 1]) { put(ball, '#ffffff', [x * .165, .13, z], [.130, .150, .035], [0, 0, 0], 6); put(ball, K, [x * .135, .11, z + s * .026], [.058, .078, .022], [0, 0, 0], 4); if (!mini && x > 0) put(ball, K, [0, -.10, z], [.075, .095, .035], [0, 0, 0], 5); put(box, K, [x * .16, .285, z + s * .02], [.24, .052, .03], [0, 0, x * -.12], x < 0 ? 2 : 3); }
    // ปากฟันเลื่อยเหมือนสายฟ้า
    [[-.165, -.10, .55], [-.055, -.10, -.55], [.055, -.10, .55], [.165, -.10, -.55]].forEach(([x, y, r]) => put(box, K, [x, y, z], [.135, .042, .03], [0, 0, r], 7));
  }
  // หางริบบิ้นลายเหลืองดำ
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) put(box, i % 2 ? Y : K, [s * (.60 + Math.sin(i * 1.1) * .05), -.86 - i * .115, 0], [.115 - i * .006, .12, .03], [0, 0, Math.sin(i * 1.3) * .22], 1);
  return b;
}

/* ---------- ท่าทาง   wo: 0 = ว่าวอยู่บนหลัง 1 = ถือบังหน้าด้วยมือซ้าย 2 = โหนเหนือหัว ---------- */
const PI2 = 6.283;
const pull = { h: [0, .56, -.22], hr: [-.14, -.18, 0], c: [-.22, -.05, 0], n: [-.30, .2, 0], R: [-.13, 1.46, .30], L: [.13, 1.36, .36], r: [-.24, .09, -.34], l: [.24, .09, .42], lp: -.12, W: [0, .92, .4] };
const reach = { h: [0, .80, -.02], hr: [-.06, 0, 0], c: [-.24, 0, 0], n: [-.34, 0, 0], R: [-.12, 1.90, .16], L: [.14, 1.78, .20], r: [-.20, .13, -.10], l: [.20, .13, .14], rp: .5, lp: .5, W: [0, 1, .12] };
const yank = { h: [0, .48, .10], hr: [.25, 0, 0], c: [.52, 0, 0], n: [-.75, 0, 0], R: [-.14, .66, .48], L: [.16, .74, .46], r: [-.30, .09, -.16], l: [.28, .09, .30], W: [0, .55, .84] };
const slam = { h: [0, .40, .10], hr: [.35, .35, 0], c: [.62, .25, 0], n: [-.85, -.45, 0], R: [-.10, .42, .66], L: [.52, 1.20, -.36], r: [-.34, .12, -.46], l: [.26, .09, .40], rp: .9, W: [.1, -.25, 1] };
const slide = { h: [0, .34, .02], hr: [-.62, .4, 0], c: [-.10, .2, 0], n: [.42, -.5, 0], R: [-.46, 1.12, -.42], L: [.46, .42, -.42], r: [-.08, .10, .92], l: [.26, .26, .22], rp: -.7, lp: -.2, W: [-.35, .75, -.55] };
const hang = { h: [0, .92, .04], hr: [-.75, 0, 0], c: [.18, 0, 0], n: [.25, 0, 0], R: [-.26, 1.96, .20], L: [.26, 1.96, .20], r: [-.09, .92, .98], l: [.12, .74, .72], rp: -.9, lp: -.7, W: [-.5, -.2, -.8], wo: 2 };
const rod = { h: [0, .70, 0], hr: [0, -.35, 0], c: [-.10, -.25, 0], n: [-.12, .55, 0], R: [-.20, 1.92, .06], L: [.46, .98, .10], r: [-.27, .09, -.12], l: [.26, .09, .16], W: [0, 1, 0] };
export const flat = o => { const m = []; for (const [k, i] of [['h', 0], ['hr', 3], ['c', 6], ['n', 9], ['R', 12], ['L', 15], ['r', 18], ['l', 21], ['W', 32]]) if (o[k]) m.push([i, o[k]]); if (o.wo !== undefined) m.push([35, [o.wo]]); return m; };
export const mixTo = (out, m, u) => { for (const [i, v] of m) for (let j = 0; j < v.length; j++) out[i + j] += (v[j] - out[i + j]) * u; };
const DANGLE = flat({ h: [0, 1.22, 0], hr: [-.10, 0, 0], c: [-.10, 0, 0], n: [-.10, 0, 0], R: [-.24, 2.30, .14], L: [.24, 2.30, .14], r: [-.13, .52, .02], l: [.13, .60, .10], W: [-.6, .2, -.6], wo: 2 }), SULK = flat({ h: [0, .58, 0], hr: [.10, .1, 0], c: [.34, .1, 0], n: [.42, -.1, 0], R: [-.34, .62, .22], L: [.16, 1.62, .06], r: [-.20, .09, .06], l: [.20, .09, -.06], W: [.1, -.9, .4] });
const poses = {
  rest: { hr: [0, .25, 0], c: [.05, .1, 0], n: [-.05, -.3, 0], R: [-.33, 1.00, .32], L: [.20, 1.14, .42], r: [-.19, .09, .20], l: [.20, .09, -.18], rp: 0, lp: .25, W: [.10, .86, .50], wo: 0 },
  guard: { h: [0, .57, -.08], hr: [.06, .1, 0], c: [.22, 0, 0], n: [.08, -.1, 0], R: [-.42, 1.06, -.02], L: [.10, 1.06, .50], r: [-.25, .09, -.22], l: [.23, .09, .26], W: [-.25, .95, .1], wo: 1 },
  stride(out, s, c, run) { if (run) out.set([-.40, 1.08 - s * .08, -.16 - s * .16], 12); else out.set([-.34, 1.02 + Math.abs(c) * .02, .30], 12); out.set(run ? [-.35, .72, -.62, 0] : [.08, .88, .45, 0], 32); },
  adjust(out, f, t, time) {
    const k = f.k, up = k.st === 'up' || k.st === 'dive';
    if (up && ['idle', 'walk', 'run', 'guard'].includes(f.st)) { // จูงว่าวเดิน: ชูหลอดด้าย กระตุกสายเบาๆ เป็นจังหวะ
      const b = Math.sin(time * 3.1), run = f.st === 'run', g = f.st === 'guard'; out.set([-.27, (run ? 1.42 : 1.36) + b * .03, run ? -.10 : g ? .44 : .30], 12); if (!run) out.set(g ? [.16, 1.12, .46] : [.02, 1.52 - Math.max(0, b) * .10, .34], 15); out[9] -= .16; out.set([.02, 1, run ? -.05 : .18, 0], 32); if (g) out[35] = 0;
    }
    if (k.st === 'lost' && f.st === 'guard') { out.set([-.06, 1.22, .50], 12); out.set([.35, .92, .1, 0], 32); }
    if (f.st === 'atk' && f.move === 'kite_w') { const a = t * .85, u = Math.min(1, t / 6); out[12] += Math.cos(a) * .13 * u; out[13] += Math.sin(a) * .15 * u; out[15] -= Math.cos(a) * .06 * u; out[1] += Math.sin(a) * .015; }
    if (f.st === 'atk' && f.move === 'kite_fly') { // ตัวเอนต้านแรงลมไปตามทิศที่ว่าววิ่ง
      const s = Math.sin(f.face), c = Math.cos(f.face), lx = (k.vx * c - k.vz * s) * .035, lz = (k.vx * s + k.vz * c) * .03, q = clamp(k.c / FULL, 0, 1), j = Math.sin(time * 60) * .012 * q; out[8] -= lx * 1.4; out[0] += lx * .8; out[6] += lz; out[12] += lx * 1.6 + j; out[15] += lx * 1.6 - j; out[14] += lz; out[17] += lz; out[1] -= .05 * q;
    }
    if (f.st === 'idle' && !up && t % 260 > 236) { const j = Math.sin(time * 70) * .025; out[1] += .05; out[0] += j; out[3] -= .12; out[9] -= .3; out[13] += .16; out[14] += .10; out[15] += .20; out[16] += .22; out[30] = out[31] = 0; } // ยืนอยู่ดีๆ โดนไฟดูดเบาๆ สะดุ้ง
    if (f.st === 'atk' && (f.move === 'kite_zap' || f.move === 'kite_big') && MISS[f.id] && t > MOVES[f.move].from + 5) { const u = ease(clamp((t - MOVES[f.move].from - 5) / 6, 0, 1)), s = Math.sin(time * 9) * .06; mixTo(out, SULK, u); out[10] += s * u; } // ผ่าพลาด: คอตก เกาหัว
    if (f.st === 'win') { // ว่าวหิ้วเจ้าของลอย ขาแกว่งไปมา
      const u = ease(clamp(t / 22, 0, 1)), w = Math.sin(time * 2.4), v = Math.sin(time * 2.4 + 1.1); mixTo(out, DANGLE, u); out[1] += (Math.abs(Math.sin(time * 1.2)) * .16) * u; out[0] += w * .10 * u; out[5] += w * .10 * u; out[12] += w * .10 * u; out[15] += w * .10 * u; out[18] -= v * .10 * u; out[21] -= v * .10 * u; out[20] += w * .24 * u; out[23] -= w * .24 * u;
    }
  },
  kneel: { kite_s: { h: [0, .44, .04], hr: [.3, 0, 0], c: [.5, 0, 0], n: [-.55, 0, 0], R: [-.40, .52, .44], L: [.42, .95, -.20], r: [-.32, .09, -.10], l: [.28, .09, .22], W: [-.2, .3, .9] }, kite_k: { h: [0, .42, .02], hr: [.2, .3, 0], c: [.4, .2, 0], n: [-.3, -.4, 0], R: [-.46, 1.05, -.10], L: [.40, .30, .30], r: [-.30, .09, -.30], l: [.22, .09, .34], W: [-.4, .8, -.2], wo: .2 } },
  side: { kite_d: 'F', kite_k: 'F' },
  moves: {
    kite_1: [[3, { h: [0, .66, -.04], hr: [0, -.7, 0], c: [.05, -.7, 0], n: [0, 1.2, 0], R: [-.62, 1.34, -.22], L: [.22, 1.15, .40], W: [-.55, .75, -.4] }, 'out'], [6, { h: [0, .64, .20], hr: [.12, .35, 0], c: [.18, .45, 0], n: [-.05, -.75, 0], R: [-.02, 1.26, .82], L: [.42, 1.0, -.05], l: [.2, .09, -.24], r: [-.17, .09, .44], W: [.12, .15, 1] }, 'in'], [12, { h: [.02, .64, .20], hr: [.12, .7, 0], c: [.2, .75, 0], n: [-.05, -1.2, 0], R: [.38, 1.10, .58], L: [.45, .98, -.12], l: [.2, .09, -.24], r: [-.17, .09, .44], W: [.92, -.1, .4] }, 'out']],
    kite_2: [[6, { h: [0, .54, -.04], hr: [.1, .95, 0], c: [.22, .8, 0], n: [-.05, -1.4, 0], R: [.44, 1.02, .02], L: [.34, 1.02, .32], r: [-.24, .09, .20], l: [.22, .09, -.22], W: [.85, .05, -.5] }, 'out'], [11, { h: [0, .62, .10], hr: [.08, -.2, 0], c: [.05, -.35, 0], n: [-.05, .5, 0], R: [-.42, 1.24, .74], L: [.46, 1.02, -.18], r: [-.28, .09, .10], l: [.28, .09, -.10], W: [-.35, .05, 1], rr: [0, -PI2 * .55, 0] }, 'in'], [20, { h: [0, .66, .06], hr: [.05, -.6, 0], c: [.02, -.6, 0], n: [-.05, 1.1, 0], R: [-.76, 1.30, .04], L: [.48, 1.12, .10], r: [-.28, .09, .10], l: [.28, .09, -.10], W: [-1, .12, -.1], rr: [0, -PI2, 0] }, 'out']],
    kite_up: [[6, { h: [0, .50, -.04], hr: [.15, -.3, 0], c: [.38, -.2, 0], n: [-.1, .3, 0], R: [-.38, .86, .20], L: [.18, .72, .40], r: [-.22, .09, -.22], l: [.22, .09, .26], W: [-.1, .8, .5], wo: 1 }, 'out'], [10, { h: [0, .84, .05], hr: [-.08, .3, 0], c: [-.22, .2, 0], n: [-.45, -.1, 0], R: [-.36, 1.20, .20], L: [.16, 1.96, .34], r: [-.18, .20, -.28], l: [.18, .09, .24], rp: .9, W: [0, .9, .4], wo: 1 }, 'in'], [17, { h: [0, .76, 0], hr: [-.04, .1, 0], c: [-.14, .1, 0], n: [-.45, 0, 0], R: [-.27, 1.36, .30], L: [.22, 1.80, .30], r: [-.2, .09, -.1], l: [.2, .09, .16], W: [0, 1, .2], wo: 0 }, 'out']],
    kite_zap: [[6, reach, 'out'], [13, { ...reach, h: [0, .84, -.04], R: [-.12, 1.98, .10], L: [.14, 1.90, .14] }, 'io'], [19, { ...reach, h: [0, .84, -.05], R: [-.12, 2.0, .08], L: [.14, 1.92, .12] }, 'io'], [23, yank, 'in'], [31, { ...yank, h: [0, .52, .08], R: [-.15, .74, .46], L: [.17, .82, .44] }, 'out']],
    kite_fly: [[7, pull, 'out'], [170, { ...pull, h: [0, .54, -.24] }, 'io']],
    kite_big: [[5, { ...reach, h: [0, .86, -.06] }, 'out'], [13, { ...reach, h: [0, .90, -.06], R: [-.12, 2.04, .02], L: [.16, 1.90, .10], rs: 1.4, rp: .8, lp: .8 }, 'io'], [17, { ...slam, rs: 1.8 }, 'in'], [28, { ...slam, h: [0, .43, .10], rs: 1.3 }, 'out']],
    kite_w: [[6, { h: [0, .62, 0], hr: [.05, .2, 0], c: [.24, .1, 0], n: [.2, -.1, 0], R: [-.10, 1.05, .46], L: [.18, 1.04, .44], W: [1, .15, .1], ls: 1.1, rs: 1.1 }, 'out'], [24, { h: [0, .60, 0], hr: [.05, .2, 0], c: [.26, .1, 0], n: [.2, -.1, 0], R: [-.10, 1.05, .46], L: [.18, 1.04, .44], W: [1, .15, .1], ls: 1.1, rs: 1.1 }, 'io'], [28, { h: [0, .72, 0], hr: [-.05, .1, 0], c: [-.12, .1, 0], n: [-.25, 0, 0], R: [-.34, 1.10, .30], L: [.30, 1.62, .30], W: [0, .9, .4], wo: 1 }, 'in']],
    kite_d: [[4, { h: [0, .52, -.05], hr: [.3, -.4, 0], c: [.3, -.3, 0], n: [-.3, .6, 0], R: [-.44, 1.05, -.30], L: [.30, 1.0, .30], r: [-.2, .09, -.35], l: [.2, .12, .30], W: [-.3, .8, -.5] }, 'out'], [8, slide, 'in'], [19, { ...slide, h: [0, .33, .02] }, 'io'], [28, { h: [0, .44, .05], hr: [.1, .3, 0], c: [.35, .2, 0], n: [-.1, -.4, 0], R: [-.40, .98, -.10], L: [.38, .32, .28], r: [-.18, .09, .46], l: [.24, .09, -.22], W: [-.2, .9, -.1] }, 'out']],
    kite_r: [[9, { h: [0, .60, -.18], hr: [-.05, -.9, 0], c: [-.05, -.75, 0], n: [-.1, 1.5, 0], R: [-.56, 1.52, -.52], L: [.18, 1.40, .66], r: [-.24, .09, -.38], l: [.20, .09, .32], W: [-.3, .9, -.45], wo: 1 }, 'out'], [16, { h: [0, .58, -.22], hr: [-.05, -1.0, 0], c: [-.08, -.85, 0], n: [-.1, 1.65, 0], R: [-.56, 1.62, -.56], L: [.16, 1.44, .68], r: [-.24, .09, -.38], l: [.20, .13, .34], W: [-.3, .9, -.5], wo: 1 }, 'io'], [19, { h: [0, .54, .36], hr: [.35, .7, 0], c: [.30, .6, 0], n: [-.4, -1.2, 0], R: [.04, 1.14, 1.04], L: [.44, 1.02, -.36], r: [-.18, .12, -.48], l: [.18, .09, .62], rp: 1, W: [0, .05, 1], wo: 1 }, 'in'], [29, { h: [0, .56, .34], hr: [.32, .75, 0], c: [.28, .65, 0], n: [-.4, -1.3, 0], R: [.10, 1.02, .98], L: [.46, 1.0, -.38], r: [-.18, .12, -.48], l: [.18, .09, .62], rp: 1, W: [.1, -.12, 1], wo: 0 }, 'out']],
    kite_k: [[5, { ...hang, h: [0, .84, 0], hr: [.1, 0, 0], r: [-.14, .52, -.10], l: [.14, .60, .10] }, 'out'], [8, hang, 'in'], [40, { ...hang, h: [0, .92, .06], r: [-.09, .86, .96] }, 'io'], [52, { ...hang, hr: [-.1, 0, 0], r: [-.14, .3, .1], l: [.14, .4, .2] }, 'io']],
    kite_s: [[7, { h: [0, .90, 0], hr: [.2, 0, 0], c: [.45, 0, 0], n: [.1, 0, 0], R: [-.10, 1.12, .40], L: [.12, 1.16, .40], r: [-.13, .60, .05], l: [.13, .66, .10], rp: .8, lp: .8, W: [0, 1, .2] }, 'out'], [16, { h: [0, .94, 0], hr: [-.22, 0, 0], c: [-.35, 0, 0], n: [-.4, 0, 0], R: [-.30, 2.02, -.02], L: [.40, 1.84, .02], r: [-.18, .55, -.34], l: [.18, .66, -.22], rp: 1.1, lp: 1.1, W: [.1, 1, -.1] }, 'io'], [20, { h: [0, .90, 0], hr: [.30, 0, 0], c: [.50, 0, 0], n: [.1, 0, 0], R: [-.26, .72, .42], L: [.50, 1.42, -.22], r: [-.26, .84, .20], l: [.26, .88, .12], rp: .2, lp: .2, W: [0, -.95, .3] }, 'in'], [34, { h: [0, .86, 0], hr: [.12, 0, 0], c: [.25, 0, 0], n: [.2, 0, 0], R: [-.42, .98, .30], L: [.50, 1.40, -.05], r: [-.2, .45, .05], l: [.2, .52, .1], W: [-.1, .2, .9] }, 'out']],
    kite_g: [[3, { ...rod, rs: 1.2 }, 'out'], [17, { ...rod, h: [0, .68, 0], R: [-.20, 1.96, .06], rs: 1.2 }, 'io'], [28, { h: [0, .62, .04], hr: [.12, -.1, 0], c: [.35, 0, 0], n: [.12, .1, 0], R: [-.42, .96, .22], L: [.36, .86, .24], W: [-.2, .4, .9] }, 'io']],
    kite_g2: [[2, { ...rod, h: [0, .58, 0], R: [-.18, 1.70, .10] }, 'out'], [5, { h: [0, .80, 0], hr: [-.05, .1, 0], c: [-.28, .1, 0], n: [-.42, 0, 0], R: [-.62, 1.92, .14], L: [.78, 1.62, .14], r: [-.34, .09, -.06], l: [.34, .09, .10], rs: 1.4, ls: 1.6, W: [-.35, 1, 0] }, 'in'], [17, { h: [0, .74, 0], hr: [-.05, .1, 0], c: [-.2, .1, 0], n: [-.3, 0, 0], R: [-.56, 1.82, .16], L: [.72, 1.50, .16], r: [-.32, .09, -.06], l: [.32, .09, .10], rs: 1.2, ls: 1.2, W: [-.3, 1, 0] }, 'out']],
    kite_u: [[12, { h: [0, .46, 0], hr: [.2, -.3, 0], c: [.55, -.2, 0], n: [-.2, .3, 0], R: [-.16, .60, .46], L: [.16, .64, .46], r: [-.28, .09, -.12], l: [.28, .09, .16], W: [0, -.2, 1], rs: 1.2 }, 'out'], [24, { h: [0, .42, 0], hr: [.2, -.35, 0], c: [.6, -.2, 0], n: [-.3, .3, 0], R: [-.16, .50, .46], L: [.16, .56, .46], r: [-.28, .09, -.12], l: [.28, .09, .16], W: [0, -.3, 1], rs: 1.5 }, 'io'], [28, { h: [0, .90, 0], hr: [-.12, 0, 0], c: [-.42, 0, 0], n: [-.55, 0, 0], R: [-.14, 2.10, .0], L: [.74, 1.40, -.04], r: [-.24, .16, -.16], l: [.24, .09, .14], rp: .8, W: [0, 1, -.05], rs: 1.7 }, 'in'], [42, { h: [0, .84, 0], hr: [-.12, 0, 0], c: [-.36, 0, 0], n: [-.5, 0, 0], R: [-.14, 2.04, .02], L: [.70, 1.34, -.02], r: [-.24, .09, -.16], l: [.24, .09, .14], W: [0, 1, -.05], rs: 1.3 }, 'out']],
  },
};

/* ---------- อนุภาค ---------- */
// สายฟ้าแนวตั้ง: หักมุมเป็นท่อนๆ ขอบดำ เนื้อเหลือง แกนขาว ปลายล่างลงกลางเป้าเสมอ
const ZIG = (y, n, sd) => `(mix(hash(floor((${y}) * ${n}) + ${sd}), hash(floor((${y}) * ${n}) + 1. + ${sd}), fract((${y}) * ${n})) - .5)`;
const particles = {
  kite_bolt: `float y = p.y * .5 + .5, fr = floor(t * 5.), am = smoothstep(0., .22, y) * 1.15, x0 = ${ZIG('y', '6.', 's + fr * 7.')} * am, w = (.17 * (1. - t * .75) + .02) * (.7 + .5 * y); float d = abs(p.x - x0);
    float y1 = .62 + hash(s) * .15, u1 = (y1 - y) / .34, x1 = x0 + sign(hash(s + 3.) - .5) * u1 * .75 + ${ZIG('y', '13.', 's + 31. + fr')} * .25; d = min(d, abs(p.x - x1) + .05 + u1 * .11 + step(u1, 0.) * 9. + step(1., u1) * 9.);
    float y2 = .36 + hash(s + 5.) * .1, u2 = (y2 - y) / .28, x2 = x0 - sign(hash(s + 3.) - .5) * u2 * .7 + ${ZIG('y', '15.', 's + 57. + fr')} * .22; d = min(d, abs(p.x - x2) + .06 + u2 * .1 + step(u2, 0.) * 9. + step(1., u2) * 9.);
    float on = step(t, .55) + step(.62, t) * step(t, .8) + step(.88, t); a = sm(d - w) * on; c = mix(vec3(.09, .08, .12), vA, sm(d - w * .70)); c = mix(c, vec3(1.), sm(d - w * .34));`,
  // เส้นไฟฟ้าสั้น
  kite_zig: `float x = p.x * .5 + .5, am = sin(x * 3.1416), o = ${ZIG('x', '6.', 's + floor(t * 4.) * 5.')} * 1.25 * am, w = (.30 * am + .04) * (1. - t * .6), d = abs(p.y - o); a = sm(d - w); c = mix(vec3(.09, .08, .12), vA, sm(d - w * .62)); c = mix(c, vec3(1.), sm(d - w * .28));`,
  // รอยไหม้แตกแขนงบนพื้น
  kite_burn: `float n = 8. + floor(hash(s) * 3.), j = ${ZIG('r', '7.', 's * 3. + floor((an / 6.28318 + .5) * n) * 9.')} * .85, q = (an / 6.28318 + .5) * n + j, i = floor(q), f = abs(fract(q) - .5) * 6.28318 / n * r, L = .55 + .43 * hash(i + s * 5.), w = .060 * (1. - r / L); float twig = abs(fract(q * 2. + r * 3.) - .5) * 3.14 / n * r + step(r, .28) * 9.;
    float g = max(sm(f - w) * step(r, L), sm(twig - w * .55) * step(r, L * .72)); g = max(g, sm(r - .13 - noise(p * 9. + s) * .10)); a = g * smoothstep(1., .75, t); c = mix(vec3(.10, .08, .13), vA, sm(f - w * .45) * step(t, .45 - r * .3)); c = mix(c, vec3(1.), step(t, .12));`,
  // ป้ายเตือนไฟแรงสูง
  kite_sign: `vec2 q = p * 1.12 + vec2(0., -.12); float d = max(abs(q.x) * .866 + q.y * .5, -q.y) - .56, e = q.y * .9 - .02, bx = q.x + e * .32 + sign(e) * .055; float bolt = max(abs(bx) - .12 * smoothstep(.44, .0, abs(e)) - .015, abs(e) - .38); a = sm(d - .10); c = mix(vec3(.09, .08, .12), vA, sm(d + .02)); c = mix(c, vec3(.09, .08, .12), sm(bolt)); a *= step(t, .8) + step(.86, t);`,
  // เห็นกระดูกตอนโดนช็อต
  kite_bone: `vec2 q = vec2(abs(p.x), p.y); float hd = length((q - vec2(0., .62)) * vec2(1., .95)) - .27, sh = min(length(vec2(q.x, max(abs(q.y - .10) - .22, 0.))) - .24, length(q - vec2(0., -.20)) - .20);
    vec2 ar = q - vec2(.22, .26), ad = vec2(.62, .50), lg = q - vec2(.12, -.30), ld = vec2(.36, -.62); float af = length(ar - ad * clamp(dot(ar, ad) / dot(ad, ad), 0., 1.)), lf = length(lg - ld * clamp(dot(lg, ld) / dot(ld, ld), 0., 1.));
    float body = min(min(hd, sh), min(af - .12, lf - .13)), jag = (noise(p * 11. + s + floor(t * 6.) * 9.) - .5) * .12; a = sm(body - .10 - jag); c = mix(vA, vec3(.07, .06, .10), sm(body - .015));
    float bone = min(length((q - vec2(0., .66)) * vec2(1., 1.05)) - .19, max(abs(q.x) - .10, abs(q.y - .47) - .06)); bone = max(bone, -(length((q - vec2(.085, .64)) * vec2(1., .85)) - .062)); bone = max(bone, -(abs(q.x) + abs(q.y - .545) - .03)); bone = max(bone, -max(abs(fract(p.x * 14.) - .5) - .10, abs(q.y - .455) - .03));
    bone = min(bone, max(q.x - .032, abs(q.y - .05) - .34)); for (int i = 0; i < 4; i++) bone = min(bone, max(abs(q.y - .30 + float(i) * .115 + q.x * .22) - .026, q.x - .19 + float(i) * .02)); bone = min(bone, max(length((q - vec2(0., -.24)) * vec2(.8, 1.)) - .13, -(length(q - vec2(.07, -.25)) - .045)));
    bone = min(bone, min(af - .032, lf - .036)); bone = min(bone, min(length(ar - ad * .5) - .058, length(ar - ad) - .085)); bone = min(bone, min(length(lg - ld * .5) - .062, length(lg - ld) - .075)); c = mix(c, vec3(1., 1., .94), sm(bone));`,
};

/* ---------- เสียง: กระดาษพึ่บพั่บ ไฟฟ้าช็อต และฟ้าผ่า ---------- */
export const flap = (s, n = 4, v = .3) => { if (s.ready()) for (let i = 0; i < n; i++) s.noise(rnd(1300, 1900), 700, .035, v * rnd(.6, 1), { at: i * .055, q: 1.4 }); };
export const buzz = (s, d = .16, v = .2, at = 0) => { if (!s.ready()) return; s.tone(118, 112, d, v, { type: 'square', at, dirty: false }); s.tone(1180, 960, d, v * .28, { type: 'sawtooth', at, dirty: false }); s.noise(5200, 6400, d, v * .7, { at, q: 3 }); };
export const crackle = (s, n = 5, v = .4) => { if (s.ready()) for (let i = 0; i < n; i++) s.noise(rnd(3500, 8000), 2200, .014, v * rnd(.4, 1), { at: rnd(0, .14), q: .7 }); };
const thunder = (s, big) => { if (!s.ready()) return; const v = big ? 1.15 : .75; s.noise(9000, 1100, .05, v, { q: .3, wet: .5 }); s.noise(3600, 240, .16, v * .8, { at: .012, q: .5, wet: .6 }); s.tone(210, 34, big ? .5 : .28, v, { wet: .2 }); if (big) { s.noise(420, 60, 1.1, .8, { at: .07, type: 'lowpass', wet: 1 }); s.tone(64, 30, .9, .7, { at: .06 }); } crackle(s, big ? 9 : 5, v * .5); };

let tint = null; const paint = V => tint ||= Object.fromEntries(Object.entries({ y: Y, k: K, w: '#ffffff', p: W }).map(([n, c]) => [n, new V.T.Color(c)]));
const vec = (V, x, y, z) => new V.T.Vector3(x, y, z);
// ฟ้าผ่าหนึ่งเส้น จากว่าวลงพื้น
function strike(V, x, z, r, big) {
  const { fx } = V, c = paint(V), H = 4.6, q = fx.q; for (let i = 0; i < (big ? 3 : 2); i++) fx.add({ k: 'kite_bolt', p: vec(V, x, H / 2 - .02, z), w: big ? 1.25 : .85, h: H / 2, life: (big ? .34 : .26) - i * .05, t: -i * .035, ca: c.y, cb: c.k, z: 8.8 - i * .1, pull: .1 + i * .12 });
  fx.add({ k: 'kite_burn', p: vec(V, x, .032, z), mode: 'ground', rot: rnd(0, 6), w: r * 1.15, h: r * 1.15, life: big ? 2.6 : 1.5, ca: c.y, cb: c.k, z: .2 });
  fx.add({ k: 'star', p: vec(V, x, .28, z), w: r * .3, h: r * .3, w1: r * (big ? 1.05 : .75), h1: r * (big ? 1.05 : .75), life: .17, rot: rnd(0, 6), ca: c.w, cb: c.y, z: 7.6, fps: 30 });
  for (const [w0, w1, l, t] of big ? [[.2, 1.25, .34, 0], [.1, 1.7, .42, -.05]] : [[.2, 1.1, .3, 0]]) fx.add({ k: 'ring', p: vec(V, x, .05, z), mode: 'ground', w: r * w0, h: r * w0, w1: r * w1, h1: r * w1, life: l, t, ca: c.w, cb: c.y, z: 1.4 });
  for (let i = 0; i < (big ? 11 : 6) * q; i++) { const a = i / (big ? 11 : 6) * 6.28 + rnd(0, .5), l = r * rnd(.55, 1); fx.add({ k: 'kite_zig', p: vec(V, x + Math.sin(a) * l * .6, rnd(.06, .30), z + Math.cos(a) * l * .6), dir: vec(V, Math.sin(a), rnd(0, .35), Math.cos(a)).normalize(), v: vec(V, Math.sin(a) * 2.4, .3, Math.cos(a) * 2.4), drag: 3, w: l * .55, h: .13, life: rnd(.14, .30), t: -rnd(0, .05), mode: 'along', ca: c.y, cb: c.k, z: 6 }); }
  for (let i = 0; i < (big ? 14 : 7) * q; i++) fx.add({ k: 'shard', p: vec(V, x, .1, z), v: vec(V, rnd(-4, 4), rnd(2, big ? 9 : 6), rnd(-4, 4)), g: 17, w: rnd(.03, .08), h: rnd(.04, .1), rot: rnd(0, 6), dr: rnd(-16, 16), life: rnd(.4, .8), ca: i % 2 ? c.y : c.p, cb: c.k, z: 3 });
  fx.dust(x, z, big ? 7 : 4, big ? 5 : 3, big ? .28 : .2);
}
const crack = (V, p, n, len = .3, z = 7) => { const c = paint(V); for (let i = 0; i < n; i++) { const d = vec(V, rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize(); V.fx.add({ k: 'kite_zig', p: p.clone().addScaledVector(d, len * .5), dir: d, w: len * rnd(.6, 1.1), h: .07 + len * .12, life: rnd(.08, .16), mode: 'along', ca: c.y, cb: c.k, z }); } };
const sign = (V, x, y, z, s = .3) => { const c = paint(V); V.fx.add({ k: 'kite_sign', p: vec(V, x, y, z), v: vec(V, rnd(-.6, .6), 2.2, 0), drag: 4, w: s * .4, h: s * .4, w1: s, h1: s, rot: rnd(-.25, .25), life: .55, ca: c.y, cb: c.k, z: 9.6, pull: .7 }); };

export default {
  id: 'kite', colors: [Y, '#ffc800', '#fffbe6'], dark: '#665200', portrait: 2.55, poses, particles, reach: .50, trail: { width: .15, kind: 0 },
  gear(b, G) {
    const { tube, ball, T } = G, put = (g, c, at, scale, rot) => b.add(g, c, { bone: 15, at, scale, rot }), hoop = new T.TorusGeometry(1, .16, 7, 20).rotateX(Math.PI / 2);
    // หลอดด้าย: ด้ามจับ จานดำสองข้าง ด้ายเหลืองพันเป็นวง
    put(tube, '#8a4b2a', [0, .10, 0], [.030, .46, .030]); put(ball, K, [0, -.13, 0], [.05, .05, .05]); put(tube, K, [0, .16, 0], [.175, .045, .175]); put(tube, K, [0, .47, 0], [.175, .045, .175]); put(tube, W, [0, .197, 0], [.15, .03, .15]); put(tube, W, [0, .433, 0], [.15, .03, .15]);
    put(tube, '#e6b400', [0, .315, 0], [.120, .22, .120]); for (let i = 0; i < 5; i++) put(hoop, i % 2 ? Y : '#fff6a8', [0, .225 + i * .045, 0], [.128, .115, .128]); put(ball, Y, [0, .52, 0], [.045, .055, .045]);
    kiteShape(b, G, 16);
  },
  weapon(a, { T, P, R, M, k }) {
    const wo = clamp(P[35], 0, 2), show = k && (k.st === 'hand' || wo > 1.15); if (!show) { M[16].makeScale(0, 0, 0).setPosition(a.at.x, -9, a.at.z); return; }
    const w = a.kw ||= { p: [0, 1, 2].map(() => new T.Vector3()), q: [0, 1, 2].map(() => new T.Quaternion()), s: [.50, .52, .92], t: new T.Vector3(), e: new T.Euler(), r: new T.Quaternion(), r2: new T.Quaternion(), sc: new T.Vector3() }, tm = a.time || 0;
    a.chest.decompose(w.t, w.r, w.sc); w.p[0].set(0, .16, -.30).applyMatrix4(a.chest); w.q[0].copy(w.r).multiply(w.r2.setFromEuler(w.e.set(-.10 + Math.sin(tm * 2.3) * .02, 0, .16)));
    R.decompose(w.t, w.r, w.sc); w.p[1].set(P[15], P[16] + .02, P[17] + .13).applyMatrix4(R); w.q[1].copy(w.r).multiply(w.r2.setFromEuler(w.e.set(-.08, -.80, .10)));
    w.p[2].set((P[12] + P[15]) / 2, (P[13] + P[16]) / 2 + .16, (P[14] + P[17]) / 2 - .02).applyMatrix4(R); w.q[2].copy(w.r).multiply(w.r2.setFromEuler(w.e.set(.80, .75 + Math.sin(tm * 5) * .08, .10)));
    const i = wo > 1 ? 1 : 0, u = ease(wo - i), s = lerp(w.s[i], w.s[i + 1], u); M[16].compose(w.p[i].lerp(w.p[i + 1], u), w.q[i].slerp(w.q[i + 1], u), w.sc.set(s, s, s));
  },
  hitFx(fx, e, { p, d, S, lv, q }) {
    const [y, , w] = this.tint, k = this.ink ||= new y.constructor(K), n = Math.round((2 + lv * 2) * q);
    for (let i = 0; i < n; i++) { const v = d.clone().multiplyScalar(rnd(.2, 1)); v.x += rnd(-1, 1); v.y += rnd(-.7, 1); v.z += rnd(-1, 1); v.normalize(); fx.add({ k: 'kite_zig', p: p.clone().addScaledVector(v, S * .5), dir: v.clone(), v: v.clone().multiplyScalar(3 + lv), drag: 5, w: S * rnd(.45, .85), h: .07 + S * .10, life: rnd(.12, .22 + lv * .03), mode: 'along', ca: y, cb: k, z: 9.2 }); }
    if (lv > 1) fx.add({ k: 'kite_sign', p: p.clone(), v: d.clone().multiplyScalar(1.4).add(p.clone().set(0, 2.6, 0)), drag: 3, w: S * .2, h: S * .2, w1: S * .40, h1: S * .40, rot: rnd(-.4, .4), dr: rnd(-1.5, 1.5), life: .5 + lv * .06, ca: y, cb: w, z: 9.7, pull: .7 });
  },
  ev: {
    up(V, e) { flap(V.snd, 6, .4); if (V.snd.ready()) V.snd.noise(420, 1900, .26, .35, { a: .08, q: 1.2 }); V.fx.dust(e.x, e.z, 3, 2, .16); const f = V.w.f[e.id]; for (let i = 0; i < 6 * V.fx.q; i++) V.fx.add({ k: 'streak', p: vec(V, lerp(f.x, e.x, Math.random()), rnd(1, 2), lerp(f.z, e.z, Math.random())), v: vec(V, 0, rnd(5, 9), 0), drag: 5, w: rnd(.2, .4), h: .025, life: .22, mode: 'along', ca: paint(V).w, cb: paint(V).y, z: 5 }); },
    bolt(V, e) {
      const o = V.w.f[e.id], end = e.r === MOVES.kite_ub.r && !o.k.n && !o.k.m.length, big = e.lv > 2 || end, me = V.w.f[0]; MISS[e.id] = !V.w.f.some(p => p !== o && p.st === 'hurt' && p.t < 3) && o.st === 'atk'; strike(V, e.x, e.z, e.r, big); thunder(V.snd, big); V.shake(big ? .62 : .34); if (Math.hypot(me.x - e.x, me.z - e.z) < 3) V.buzz(big ? 45 : 18);
      if (big && !o.odd) { V.hitAt.set(e.x, .8, e.z); V.lines(1, 2.6); V.flash([[-1, 42]]); } // ว่าวเพี้ยนผ่าบ่อย ไม่กะพริบจอ
    },
    fizz(V, e) { crack(V, vec(V, e.x, 1, e.z), 6, .5, 8); crackle(V.snd, 6, .4); V.fx.add({ k: 'ring', p: vec(V, e.x, 1, e.z), mode: 'face', w: .7, h: .7, w1: .2, h1: .2, life: .18, ca: paint(V).w, cb: paint(V).y, z: 7 }); },
    self(V, e) { const a = V.acts[e.id]; a.zap = 26; a.flash = 1; buzz(V.snd, .34, .3); V.shake(.3); sign(V, e.x, 2.1, e.z, .34); if (!V.w.f[e.id].odd) V.tag({ x: e.x, y: 1.5, z: e.z }, e.id ? 'ช็อตตัวเอง!' : 'โดนฟ้าตัวเอง!', e.id ? 1 : 0); if (!e.id) V.buzz(40); },
    cut(V, e) { crack(V, vec(V, e.x, SKY, e.z), 5, .5); if (V.snd.ready()) { V.snd.tone(980, 240, .12, .3, { type: 'triangle', dirty: false }); V.snd.noise(3000, 800, .06, .5); } flap(V.snd, 7, .3); const f = V.w.f[e.id]; V.tag({ x: f.x, y: 1.6, z: f.z }, 'สายขาด!', e.id ? 1 : 0); },
    swat(V, e) { const y = V.w.f[e.to]?.y > .3 ? 2.2 : 1; V.fx.hit({ x: e.x, y, z: e.z, dx: 0, dz: 0, id: e.to, to: e.id, move: 'kite_1', lv: 2, react: 'launch' }); V.snd.hit(1); flap(V.snd, 8, .4); V.tag({ x: e.x, y: y - .4, z: e.z }, 'ตบว่าวร่วง!', e.id ? 1 : 0); },
    home(V, e) { flap(V.snd, 3, .35); V.snd.grab(); const f = V.w.f[e.id]; V.acts[e.id].thump = 1; crack(V, vec(V, f.x, 1.3, f.z), 3, .3); },
    dive(V, e) { if (V.snd.ready()) { V.snd.noise(700, 3400, .30, .55, { a: .06, q: 1.6 }); V.snd.tone(700, 190, .32, .22, { type: 'sawtooth', dirty: false }); } flap(V.snd, 5, .3); V.shake(.2); V.fx.dust(e.x, e.z, 3, 3, .18); },
    mark(V) { if (V.snd.ready()) V.snd.tone(1320, 1760, .07, .16, { type: 'square', dirty: false }); },
    storm(V, e) {
      const c = paint(V); thunder(V.snd, true); V.shake(.8); V.hitAt.set(e.x, 1.8, e.z); V.lines(1.3, 1.8); V.flash([[-1, 50], [1, 50]]); V.call(e.id ? 'วิ่ง! ฟ้าไล่ผ่า' : 'ฟ้าไล่ผ่า!', 1); sign(V, e.x, 2.6, e.z, .55); V.acts[e.id].flash = 1.2;
      for (let i = 0; i < 3; i++) V.fx.add({ k: 'kite_bolt', p: vec(V, e.x, 3.4, e.z), w: 1.5, h: 1.7, life: .4 - i * .08, t: -i * .06, ca: c.y, cb: c.k, z: 8.6, pull: -.3 }); for (let i = 0; i < 12 * V.fx.q; i++) { const a = i / 12 * 6.28; V.fx.add({ k: 'kite_zig', p: vec(V, e.x + Math.sin(a), .1, e.z + Math.cos(a)), dir: vec(V, Math.sin(a), 0, Math.cos(a)), v: vec(V, Math.sin(a) * 9, 0, Math.cos(a) * 9), drag: 4, w: .8, h: .16, life: .4, mode: 'along', ca: c.y, cb: c.k, z: 5 }); }
    },
  },
  swing(V, e, m) {
    const s = V.snd; if (m.parry) { buzz(s, .10, .10); s.swing(1); } else if (e.move === 'kite_fly') { buzz(s, .2, .08); } else if (e.move === 'kite_zap' || e.move === 'kite_big') { if (s.ready()) { s.tone(160, m.lv > 2 ? 980 : 640, m.from / 60, .16, { type: 'sawtooth', dirty: false, a: .1 }); s.noise(900, 5200, m.from / 60, .14, { a: .12, q: 2 }); } } else if (e.move === 'kite_w') { if (s.ready()) for (let i = 0; i < 8; i++) s.noise(2600 + i * 120, 1700, .016, .26, { at: i * .045, q: 2.5 }); } else if (e.move === 'kite_u') s.charge(); else s.swing(m.lv > 1 ? 2 : 1); return true;
  },
  move(V, f, a, t, id) {
    const c = paint(V), { fx } = V, k = f.k;
    if (id === 'kite_fly' && k.st === 'up') { const q = clamp(k.c / FULL, 0, 1); if (t % (q < 1 ? 7 : 4) === 0) crack(V, vec(V, k.x + rnd(-.4, .4), SKY + rnd(-.4, .3), k.z), 1 + (q >= 1), .25 + q * .25, 5); if (k.c === FULL) { V.snd.ping(); buzz(V.snd, .14, .16); fx.add({ k: 'cross', p: vec(V, k.x, SKY, k.z), w: 1.6, h: .9, life: .2, ca: c.w, cb: c.y, z: 10, pull: .5 }); fx.add({ k: 'ring', p: vec(V, k.x, .05, k.z), mode: 'ground', w: 2.4, h: 2.4, w1: 1.5, h1: 1.5, life: .22, ca: c.w, cb: c.y, z: 1.4 }); } if (t % 22 === 0) buzz(V.snd, .09, .05 + q * .06); }
    if ((id === 'kite_zap' || id === 'kite_big') && t < MOVES[id].from && t % 3 === 0) { const u = t / MOVES[id].from; crack(V, vec(V, lerp(f.x, k.x, u), lerp(1.6, SKY, u), lerp(f.z, k.z, u)), 1, .22 + u * .3, 6); }
    if ((id === 'kite_zap' || id === 'kite_big') && MISS[f.id] && t === MOVES[id].from + 12) { if (V.snd.ready()) { V.snd.tone(420, 300, .12, .14, { type: 'triangle', dirty: false }); V.snd.tone(300, 170, .22, .14, { type: 'triangle', at: .13, dirty: false }); } fx.dust(k.x, k.z, 2, 1.5, .2); }
    if (id === 'kite_2' && t > 8 && t < 17 && (!fx.steady || t % 4 === 1)) { crack(V, a.tip.clone(), 1, .34, 7); fx.add({ k: 'ring', p: vec(V, f.x, .9, f.z), mode: 'ground', w: 1.2, h: 1.2, w1: 2.1, h1: 2.1, life: .14, ca: c.y, cb: c.k, a: .7, z: 4 }); }
    if (id === 'kite_d' && t > 6 && t < 24 && t % 2 === 0) { fx.dust(f.x, f.z, 2, 2.4, .22, f.face + Math.PI); crack(V, vec(V, f.x + Math.sin(f.face) * .7, .14, f.z + Math.cos(f.face) * .7), 1, .26, 6); }
    if (id === 'kite_k' && t > 6 && t < 40 && t % 3 === 0) fx.add({ k: 'streak', p: vec(V, f.x + rnd(-.5, .5), f.y + rnd(.8, 2.2), f.z + rnd(-.5, .5)), v: vec(V, -Math.sin(f.face) * 7, 0, -Math.cos(f.face) * 7), drag: 3, w: rnd(.3, .55), h: .025, life: .22, mode: 'along', ca: c.w, cb: c.y, z: 5 });
    if (id === 'kite_s' && t > 4 && t < 20 && t % 3 === 0) crack(V, vec(V, f.x + rnd(-.3, .3), f.y + rnd(.6, 1.9), f.z), 1, .3, 6);
    if (id === 'kite_g' && t < 17 && t % 4 === 1) crack(V, a.tip.clone(), 1, .28, 7);
    if (id === 'kite_g2' && t === 4) { strike(V, f.x, f.z, 1.9, false); thunder(V.snd, false); V.shake(.35); a.flash = 1; }
    if (id === 'kite_u' && t < 28 && t % 2 === 0) crack(V, vec(V, f.x + rnd(-.5, .5), rnd(.3, 1.6), f.z + rnd(-.4, .4)), 1, .2 + t * .012, 7);
  },
  tick(V, f, a) {
    TIP[f.id] = a.tip; const c = paint(V), k = f.k;
    if (f.st === 'idle' && k.st === 'hand' && f.t % 260 > 236 && f.t % 5 === 0) { crack(V, a.tip.clone(), 2, .3, 7); if (f.t % 260 < 242) crackle(V.snd, 3, .12); }
    if (f.st === 'win' && f.t % 24 === 0) flap(V.snd, 2, .14);
    // โครงกระดูกกะพริบตามตัวคนโดนช็อต ทั้งคู่ต่อสู้และเจ้าของที่ช็อตตัวเอง   ลุคใหม่ (steady) โผล่นิ่งๆ ครั้งเดียว ไม่กะพริบ
    if (V.w.f.find(o => o.item === 'kite').id === f.id) V.acts.forEach((b, i) => {
      if (!(b.zap > 0)) return; b.zap--; const o = V.w.f[i]; if (o.out) { b.zap = 0; return; } b.zap0 = b.zap === 0 ? 0 : Math.max(b.zap0 || 0, b.zap + 1); const n = b.zap0 - b.zap; if (V.fx.steady ? n > 6 && n < 13 : Math.floor(b.zap / 3) % 2 === 0) V.fx.add({ k: 'kite_bone', p: vec(V, o.x, o.y + .98, o.z), w: .84, h: .99, life: .020, s: b.zap * .013, ca: c.y, cb: c.k, z: 9.4, pull: .55 }); if (b.zap % 3 === 0) crack(V, vec(V, o.x, o.y + rnd(.5, 1.5), o.z), 1, .42, 9.5);
    });
    if (k.st === 'dive' && k.t % 2 === 0) { const p = vec(V, k.x, .95, k.z); V.fx.add({ k: 'ring', p, n: vec(V, k.dx, .15, k.dz).normalize(), mode: 'wall', w: .35, h: .35, w1: .85, h1: .85, life: .2, ca: c.w, cb: c.y, z: 5 }); crack(V, p, 1, .4, 6); V.fx.dust(k.x, k.z, 1, 2, .18); }
    if (k.st === 'lost' && k.t < 60 && k.t % 14 === 0) flap(V.snd, 1, .16);
  },
  hit(V, e) { MISS[e.id] = false; const m = MOVES[e.move]; if (m.r || e.move === 'kite_g2') { V.acts[e.to].zap = e.lv > 2 ? 24 : 16; buzz(V.snd, e.lv > 2 ? .34 : .22, .26); } else { buzz(V.snd, .06, .16); crackle(V.snd, 3, .3); } },
  glow(G, f, t, time) { if (f.k.n > 0 || (f.st === 'atk' && f.move === 'kite_fly' && f.k.c >= FULL)) G.set(Y).multiplyScalar(.45 + .3 * Math.sin(time * 40)); },
  pips: f => f.k.st === 'lost' ? Math.min(2, Math.floor(f.k.t / (BACK + f.k.lag) * 3)) : 3,

  /* ---------- ของในสนาม: ว่าวบนฟ้า สาย เงา วงฟ้าผ่า และแนวโฉบ ---------- */
  field({ T, i, scene, cam, shared, add, PLAIN }) {
    const b = new Build(), ball = new T.SphereGeometry(1, 14, 10), tube = new T.CylinderGeometry(1, 1, 1, 12); kiteShape(b, { T, ball, tube }); const geo = b.done();
    const u = { ...shared, uSee: { value: 0 }, uMood: { value: 0 }, uHot: { value: 0 }, uSway: { value: 0 } };
    const VS = `attribute float bone; attribute vec3 color, sn; uniform float uTime, uMood, uSway, uOut; uniform vec2 uRes; varying vec3 vN, vC, vW;
      void main(){ vec3 q = position; vC = color; if (bone > .5 && bone < 1.5) { float y = max(0., -.8 - q.y); q.x += sin(uTime * 9. + y * 7. + sign(q.x)) * y * .42 - uSway * y * 1.3; q.y += y * y * .25 * abs(uSway); }
        if (bone > 3.5) { float x = step(uMood, -.45), m = step(4.5, bone) * (1. - step(5.5, bone)) + step(6.5, bone), k = bone < 4.5 ? mix(1., .42, x) : bone < 5.5 ? x : bone < 6.5 ? mix(1., 1.25, x) : 1. - x; vec2 e = m > .5 ? vec2(0., -.10) : vec2(sign(q.x) * .165, .13); q.xy = mix(e, q.xy, k); if (k < .01) q.z = 0.; } else if (bone > 1.5) { float s = bone < 2.5 ? -1. : 1., a = s * uMood * .62; vec2 c = vec2(s * .16, .285), d = q.xy - c; q.xy = c + vec2(d.x * cos(a) - d.y * sin(a), d.x * sin(a) + d.y * cos(a)) + vec2(0., -.05 * max(0., uMood)); }
        vec4 w = modelMatrix * vec4(q, 1.); vN = normalize(mat3(modelMatrix) * normal); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;
        #ifdef OUTLINE
        vec2 d2 = (projectionMatrix * viewMatrix * vec4(normalize(mat3(modelMatrix) * sn + 1e-6), 0.)).xy; gl_Position.xy += normalize(d2 + 1e-5) * uOut / uRes * 2. * min(gl_Position.w, 7.5);
        #endif
      }`;
    const FS = `precision highp float; uniform float uInk, uHot, uTime, uSee; varying vec3 vN, vC, vW; ${SHADE}
      void main(){
        if (uSee > .01) { vec2 g = mod(floor(gl_FragCoord.xy / 2.), 2.); if ((g.x * 2. + abs(g.x - g.y)) / 4. + .12 < uSee) discard; } // บังคนอยู่: โปร่งแบบตาราง
        #ifdef OUTLINE
        gl_FragColor = vec4(uInk > .5 ? vec3(1.) : uInk < -.5 ? vec3(0.) : vec3(.09, .07, .12), 1.); return;
        #endif
        vec3 N = normalize(vN), V = normalize(cameraPosition - vW); float d = dot(N, ${LIGHT}), rim = 1. - max(dot(N, V), 0.); if (abs(uInk) > .5) { gl_FragColor = vec4(inkBody(vC, d, rim), 1.); return; }
        vec3 c = toon(vC, max(d, .2), 0., vW.y); c = mix(c, vec3(1., 1., .82), uHot * step(.4, vC.g) * (.6 + .4 * step(.5, fract(uTime * ${LOOK ? '3.' : '14.'})))); gl_FragColor = vec4(c, 1.); }`;
    const mk = (def, side) => { const m = new T.Mesh(geo, new T.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: u, defines: def, side })); m.frustumCulled = false; m.visible = false; scene.add(m); return m; }, body = [mk({ OUTLINE: 1 }, T.BackSide), mk({}, T.DoubleSide)];
    // สาย: หย่อนนิดๆ มีประจุวิ่งขึ้นตอนกำลังสะสมไฟ
    const strip = new T.PlaneGeometry(1, 1, 22, 1), string = add(strip, `uniform vec3 uA, uB; uniform float uK, uTime; varying vec2 vU; void main(){ vU = uv; float x = uv.x, sg = (1. - uK) * .34 + .05; vec3 p = mix(uA, uB, x); p.y -= sin(x * 3.1416) * sg; p.x += sin(uTime * 7. + x * 9.) * .03 * sin(x * 3.1416); vec3 d = normalize(uB - uA + 1e-4), s = normalize(cross(d, normalize(cameraPosition - p))); p += s * position.y * .062; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
      `varying vec2 vU; void main(){ if (abs(uInk) > .5) { gl_FragColor = vec4(vec3(uInk > 0. ? 0. : 1.), 1.); return; } float y = abs(vU.y - .5) * 2., run = step(.72, fract(vU.x * 3. - uTime * 3.4)) * step(.05, uK); vec3 c = mix(vec3(.09, .08, .12), mix(vec3(1., .99, .90), vec3(1., .91, .18), step(.5, fract(vU.x * 14.))), step(y, .48)); if (run > .5) c = y < .8 ? vec3(1.) : vec3(1., .9, .2); gl_FragColor = vec4(c, 1.); }`);
    // วงเป้า   uA: x = โหมด (0 ลอยเฉยๆ 1 กำลังลาก 2 กำลังจะผ่า 3 ล็อกแล้ว) y = ไฟสะสม z = มีเงาว่าวไหม   uK = ใกล้ผ่าแค่ไหน
    const ring = () => { const m = add(new T.PlaneGeometry(3, 3).rotateX(-Math.PI / 2), PLAIN, `varying vec2 vU; uniform vec3 uA; void main(){ if (abs(uInk) > .5) discard; vec2 p = (vU * 2. - 1.) * 1.5; float r = length(p), an = atan(p.x, -p.y), e = fwidth(r) * 1.3, md = uA.x; if (r > 1.48) discard;
      vec3 blk = vec3(.09, .08, .12), yel = vec3(1., .90, .16); float a = 0.; vec3 c = yel;
      float w5 = abs(fract(an / 6.28318 * 5.) - .5) * 2., S = mix(.27, .70, pow(w5, 1.45)) * (.94 + .06 * sin(uTime * 6. + an * 3.)), sh = smoothstep(e, -e, r - S) * uA.z; // เงาว่าวห้าแฉก
      float st = step(.5, fract(an / 6.28318 * 18. + r * 2.2 - uTime * (md > .5 ? 1.1 : .25))), th = md < .5 ? .045 : .085, band = smoothstep(th + e, th, abs(r - 1. + th));
      if (md < .5) { a = band * .80 * step(.35, fract(an / 6.28318 * 12.)); c = yel; } else { a = band; c = mix(blk, yel, st); }
      if (md > .5 && md < 1.5) { float jag = .34 + .52 * uA.y + .07 * sin(an * 23. + uTime * 30.), f = smoothstep(e, -e, r - jag) * step(.5, fract(an / 6.28318 * 22. + r * 1.5)); a = max(a, f * .34); }
      if (md > 1.5) { float R = mix(1.46, 1., uK), run = smoothstep(.04 + e, .04, abs(r - R)), f = step(r, uK) * (.30 + .30 * step(.5, fract((p.x + p.y) * 4. - uTime * 2.))); a = max(a, max(run, f)); c = mix(c, vec3(1.), max(run, step(r, .9) * .15)); }
      if (md > 2.5) { a = max(a, step(r, .92) * .62); c = mix(vec3(1.), yel, step(.5, fract(uTime * ${LOOK ? '3.' : '15.'})) * step(r, .9)); if (r > .9) c = vec3(1.); }
      c = mix(c, blk, sh * step(a, sh)); a = max(a, sh * .72); if (a < .02) discard; gl_FragColor = vec4(c, a); }`); m.renderOrder = 1; return m; }, rings = [0, 1, 2, 3, 4, 5, 6, 7].map(ring);
    // แนวโฉบ: ลูกศรเหลืองดำวิ่งไปข้างหน้า
    const lane = add(new T.PlaneGeometry(1.7, 6.4).rotateX(-Math.PI / 2).translate(0, 0, 3.2), PLAIN, `varying vec2 vU; void main(){ if (abs(uInk) > .5) discard; float x = abs(vU.x - .5) * 2., y = (1. - vU.y) * 6.4; float ch = fract(y * .95 + x * .62 - uTime * 3.2), k = step(ch, .5), side = step(.90, x), on = step(y, uK * 7.); float a = max(k * .80 * step(x, .84), side) * on * smoothstep(6.4, 5.2, y); if (a < .02) discard; gl_FragColor = vec4(mix(vec3(.09, .08, .12), vec3(1., .90, .16), max(step(ch, .36), side)), a); }`); lane.renderOrder = 1;
    const at = new T.Vector3(0, -9, 0), aim = new T.Vector3(), hand = new T.Vector3(), Q = new T.Quaternion(), q2 = new T.Quaternion(), E = new T.Euler(), X = new T.Vector3(); let was = 'hand', last = 0, roll = 0, see = 0; // see = กำลังบังตัวคนแค่ไหน (มีเกินสองคนเท่านั้น)
    const all = [...body, string, ...rings, lane], show = v => { for (const m of all) m.visible = v; };
    return {
      hide: () => show(false),
      update(f, seen, { time, w, seen: all_, mind = () => true }) {
        const k = f.k, see_ = mind(k.st === 'up' ? [[k.x, k.z]] : []), m = f.st === 'atk' ? f.move : '', dt = clamp(time - last, 0, .05); last = time; show(false); if (f.out) { was = 'hand'; return; }
        const hang = m === 'kite_k' || f.st === 'win'; if (TIP[i]) hand.copy(TIP[i]); else hand.set(seen.x, seen.y + 1.7, seen.z);
        if (k.st !== 'hand' && !hang) {
          // จุดที่ว่าวควรอยู่ แล้วไหลตามไป จึงลื่นแม้กติกาเดินทีละก้าว
          const aiming = m === 'kite_zap' || m === 'kite_big', steer = m === 'kite_fly'; let mood = .1, hot = 0, sc = k.n > 0 || k.m.length ? 1.15 : .78;
          if (k.st === 'up') {
            aim.set(k.x, SKY + Math.sin(time * 2.6) * .07 - (aiming && f.t >= MOVES[m].from ? .35 : 0), k.z); if (k.t < 18) { const g = ease(k.t / 18); aim.set(lerp(hand.x, k.x, g), lerp(1.7, SKY, g), lerp(hand.z, k.z, g)); }
            if (m === 'kite_s') { aim.y = Math.max(aim.y, seen.y + 2.75); mood = 1; hot = Math.min(1, f.t / 20); } else mood = MISS[i] && aiming && f.t > MOVES[m].from + 8 ? -.4 : aiming || steer || k.n > 0 ? 1 : .1; if (m !== 'kite_s') hot = k.n > 0 ? .8 : steer ? clamp(k.c / FULL, 0, 1) * (k.c >= FULL ? 1 : .35) : aiming ? Math.min(1, f.t / MOVES[m].from) : 0;
            if (m === 'kite_r') { const g = clamp(f.t / 17, 0, 1); aim.y = SKY + .25 * Math.sin(g * 3.14); aim.x -= k.dx * g * .8; aim.z -= k.dz * g * .8; mood = 1; }
          }
          // ท่าโปสเตอร์: ว่าวยักษ์โผล่หน้าบึ้งอยู่ข้างหลังเจ้าของ
          if (m === 'kite_u' && k.st === 'up') { X.set(0, 0, -1).applyQuaternion(cam.quaternion); const g = ease(clamp((f.t - 26) / 4, 0, 1)) * (1 - ease(clamp((f.t - 40) / 8, 0, 1))), l = Math.hypot(X.x, X.z) || 1; aim.set(lerp(aim.x, seen.x + X.x / l * 2.4, g), lerp(SKY, 2.5, g), lerp(aim.z, seen.z + X.z / l * 2.4, g)); sc = lerp(1.15, 2.3, g); mood = 1; hot = .8; if (f.t < 32) at.copy(aim); }
          if (k.st === 'dive') { aim.set(k.x, lerp(1.0, SKY, Math.max(0, clamp(k.t / 30, 0, 1) * 2.2 - 1.2)), k.z); mood = 1; hot = .5; sc = .9; }
          if (k.st === 'lost') { const v = k.t / (BACK + k.lag), g = clamp((v - .55) / .45, 0, 1), sw = Math.sin(k.t * .11) * .9 * (1 - g); aim.set(lerp(k.x, seen.x, ease(g)) + sw, Math.max(.5, SKY * (1 - Math.min(1, v * 1.9)) + .5) + ease(g) * 1.2, lerp(k.z, seen.z, ease(g))); mood = -1; sc = lerp(.78, .5, g); }
          if (was === 'hand' || at.distanceTo(aim) > 6) at.copy(aim); const px = at.x, pz = at.z; at.lerp(aim, 1 - Math.exp(-(k.st === 'dive' ? 40 : 18) * dt));
          see += (covers(cam, w, all_, at, sc * .95) - see) * (1 - Math.exp(-12 * dt)); X.setFromMatrixColumn(cam.matrixWorld, 0); const side = dt > 0 ? ((at.x - px) * X.x + (at.z - pz) * X.z) / dt : 0; roll += (clamp(side * .11, -.75, .75) - roll) * (1 - Math.exp(-9 * dt));
          Q.copy(cam.quaternion).multiply(q2.setFromEuler(E.set(k.st === 'dive' ? .55 : .20, Math.sin(time * 1.7) * .16, -roll + Math.sin(time * 2.1) * .06 + (k.st === 'lost' ? Math.sin(k.t * .11) * .9 : 0))));
          for (const b of body) { b.visible = true; b.position.copy(at); b.quaternion.copy(Q); b.scale.setScalar(sc * (1 - .42 * see)); } u.uSee.value = see * (i ? .72 : .5); u.uMood.value += (mood - u.uMood.value) * (1 - Math.exp(-14 * dt)); u.uHot.value = hot; u.uSway.value = clamp(side * .06, -.5, .5);
          if (k.st !== 'lost') { string.visible = see_; string.u.uA.value.copy(hand); string.u.uB.value.copy(at); string.u.uK.value = steer || aiming ? 1 : 0; }
        }
        was = hang ? 'hand' : k.st;
        const put = (r, x, z, R, mode, prog, charge, dark) => { r.visible = true; r.position.set(x, .038 + i * .004, z); r.scale.setScalar(R); r.u.uA.value.set(mode, charge, dark); r.u.uK.value = prog; };
        if (k.st === 'up' && !hang && m !== 'kite_r' && m !== 'kite_u') {
          const M = MOVES[m], strike = m === 'kite_zap' || m === 'kite_big' || m === 'kite_s'; if (strike && f.t < M.from) put(rings[0], k.x, k.z, f.odd && late(k) ? MOVES.kite_big.r : M.r, f.t >= M.from - 9 ? 3 : 2, clamp(f.t / (M.from - 9), 0, 1), 0, 1); else if (f.odd) put(rings[0], k.x, k.z, MOVES.kite_zap.r, k.ct < CYCLE - 90 ? 0 : k.ct < CYCLE - 9 ? 2 : 3, Math.min(1, (k.ct - CYCLE + 90) / 81), 0, Math.min(1, k.t / 14)); // วงหดเข้ามา ชนขอบเมื่อไรผ่า
          else if (see_) { const q = m === 'kite_fly' ? clamp(k.c / FULL, 0, 1) : 0; put(rings[0], k.x, k.z, q >= 1 ? MOVES.kite_big.r : MOVES.kite_zap.r, m === 'kite_fly' ? 1 : 0, 0, q, Math.min(1, k.t / 14)); }
        }
        k.m.slice(0, 3).forEach((p, j) => put(rings[j + 1], p[0], p[1], MOVES.kite_ub.r, p[2] > FUSE - 8 ? 3 : 2, clamp(p[2] / (FUSE - 8), 0, 1), 0, 0));
        if (m === 'kite_r' && f.t >= 2 && f.t < MOVES.kite_r.from && k.st !== 'lost') { lane.visible = true; lane.position.set(k.x, .046 + i * .003, k.z); lane.rotation.y = Math.atan2(k.dx, k.dz); lane.u.uK.value = clamp(f.t / 12, 0, 1); }
      },
    };
  },
  photo: {
    atk: [1.6, { 0: 'atk', 9: 'atk' }, [4, 8, 23, 30]], skill: [4.4, { 0: 'skill' }, [6, 12, 20, 34]], hold: [4.4, { 0: 'skill+hold' }, [12, 20, 33, 40]], dash: [4.5, { 0: 'run', 22: 'run,atk' }, [26, 31, 38, 46]], rskill: [5, { 0: 'run', 14: 'run,skill' }, [24, 31, 38, 48]],
    jatk: [3.4, { 0: 'jump', 8: 'atk' }, [13, 20, 30, 40]], jskill: [1.6, { 0: 'jump', 8: 'skill' }, [16, 24, 29, 38]], gatk: [1.6, { 2: 'guard,atk' }, [6, 11, 16, 22], 'atk'], ult: [3.6, { 0: 'ult' }, [20, 30, 66, 96]],
  },
};
