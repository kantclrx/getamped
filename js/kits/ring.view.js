// ภาพของแหวนเพลิงดื้อ: ไฟแพะหน้าบึ้งสีมิ้นต์ขอบเบอร์รี เขาม้วนสีครีม รอยกีบ และเสียงแบ๊ะ
import { eyes } from '../maps.js'; import { LOOK } from '../style.js';
import { SHADE, LIGHT } from '../look.js'; import { Build } from '../rig.js'; import { loud, slide, UP, DOWN, SLAM, LOCK, FARS, WIDE } from './ring.js'; import { MOVES } from '../moves.js';
const BERRY = '#a8124f', MINT = '#8affc8', MILK = '#effff4', HORN = '#f6e3bd', COCOA = '#6b3a2c', INK = '#2a1220', TAU = 6.283;
const lerp = (a, b, u) => a + (b - a) * u, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a), ease = u => u * u * (3 - 2 * u);
const first = (w, i) => !w.f.slice(0, i).some(o => o.item === 'ring'); // แหวนสองวงในสนาม ให้วงแรกวาดไฟที่พุ่งทั้งหมด
const BUTT = Array(8).fill(0), SNEEZE = Array(8).fill(0); // หัวไฟกำลังโขก (นับถอยหลัง) / จามตอนชนะ

/* ---------- หัวไฟแพะ: ใช้ทั้งบนแหวน ไฟที่พุ่งออกไป และตอนตกลงจากฟ้า   หน้าหันไปทาง +z ---------- */
// เขาม้วน: ท่อก้นหอยเรียวลงถึงปลาย   side = ซ้ายหรือขวา
function horn(T, side, size = 1, turns = 1.35) {
  class Spiral extends T.Curve { getPoint(t, o = new T.Vector3()) { const a = 1.15 - t * turns * TAU, R = (.225 - .115 * t) * size; return o.set(side * (.13 + .13 * t) * size, Math.sin(a) * R, Math.cos(a) * R); } }
  const c = new Spiral(), n = 30, m = 8, g = new T.TubeGeometry(c, n, 1, m, false), q = g.attributes.position, v = new T.Vector3(), o = new T.Vector3();
  for (let i = 0; i <= n; i++) { c.getPointAt(i / n, o); const r = (.088 * (1 - .78 * i / n) + (i % 5 === 0 ? .010 : 0)) * size; for (let j = 0; j <= m; j++) { const k = i * (m + 1) + j; v.fromBufferAttribute(q, k).sub(o).normalize().multiplyScalar(r).add(o); q.setXYZ(k, v.x, v.y, v.z); } } g.computeVertexNormals(); return g;
}
function goat(b, T, bone) {
  const ball = new T.SphereGeometry(1, 14, 10), cone = new T.ConeGeometry(1, 1, 9), box = new T.BoxGeometry(1, 1, 1), put = (g, c, at, scale, rot = [0, 0, 0]) => b.add(g, c, { bone, at, scale, rot });
  // หัวเป็นหยดไฟ ยอดสะบัดไปข้างหลัง   ชั้นนอกเบอร์รี ชั้นในมิ้นต์
  for (const [x, y, z, r, h, rx, rz] of [[0, .27, -.20, .17, .62, -.80, 0], [-.12, .10, -.26, .13, .50, -1.25, .25], [.12, .10, -.26, .13, .50, -1.25, -.25], [0, -.12, -.22, .13, .42, -1.65, 0]]) { put(cone, BERRY, [x, y, z], [r, h, r], [rx, 0, rz]); put(cone, MINT, [x, y + .03, z + .09], [r * .92, h * .72, r * .92], [rx, 0, rz]); }
  put(ball, MINT, [0, .03, .02], [.205, .225, .22]); put(ball, MINT, [0, -.03, .26], [.135, .120, .18]); put(ball, MILK, [0, -.075, .39], [.118, .090, .105]); // หัว จมูกยาว ปากขาว
  for (const s of [-1, 1]) {
    put(box, INK, [s * .042, -.040, .485], [.026, .018, .02], [0, 0, -s * .5]); // รูจมูก
    put(ball, '#ffffff', [s * .118, .085, .235], [.072, .086, .085]); put(ball, INK, [s * .158, .070, .275], [.036, .030, .046]); // ตาแพะ ลูกตานอน
    put(ball, BERRY, [s * .118, .160, .262], [.098, .036, .098], [.42, 0, s * .46]); // คิ้วขมวด
    put(cone, MINT, [s * .28, -.10, .06], [.055, .20, .035], [0, 0, -s * 2.1]); // หู
    b.add(horn(T, s, .86), HORN, { bone, at: [s * .050, .13, -.15] }); b.add(horn(T, s, .86, .34), COCOA, { bone, at: [s * .050, .13, -.15], scale: [1.02, 1.03, 1.03] });
  }
  put(box, INK, [0, -.105, .475], [.10, .016, .04]); put(cone, BERRY, [0, -.225, .35], [.055, .20, .05], [Math.PI + .3, 0, 0]); // ปากเบะ กับเครา
}

/* ---------- ท่าทาง   มือขวาใส่แหวน มือซ้ายคอยจับข้อมือไว้ไม่ให้มันพาไป ---------- */
const brace = { h: [0, .52, -.10], hr: [.02, .15, 0], c: [.10, .15, 0], n: [-.05, -.25, 0], R: [-.06, 1.24, .58], L: [.05, 1.12, .34], r: [-.30, .09, -.36], l: [.28, .09, .28], W: [0, .25, 1] };
const kicked = { h: [0, .56, -.22], hr: [-.42, .1, 0], c: [-.36, .1, 0], n: [.35, -.1, 0], R: [-.02, 1.52, .66], L: [.52, 1.40, -.10], r: [-.24, .16, .42], l: [.26, .09, .50], rp: -.5, lp: -.4, W: [0, .5, .9] };
const rocket = { h: [0, .70, .26], hr: [.75, 0, 0], c: [.42, 0, 0], n: [-1.0, 0, 0], R: [-.24, .92, -.60], L: [.30, 1.02, -.52], r: [-.14, .40, -.62], l: [.16, .24, -.50], rp: 1.3, lp: 1.2, W: [0, .05, -1] };
const planted = { h: [0, .36, .04], hr: [.35, .2, 0], c: [.45, .2, 0], n: [-.45, -.2, 0], R: [-.04, .30, .46], L: [.58, .92, -.30], r: [-.24, .09, -.36], l: [.26, .09, .34], rp: 1.0, W: [0, -1, .15] };
const flat = o => { const m = []; for (const [k, i] of [['h', 0], ['hr', 3], ['c', 6], ['n', 9], ['R', 12], ['L', 15], ['r', 18], ['l', 21], ['rr', 28], ['W', 32]]) if (o[k]) m.push([i, o[k]]); if (o.rp !== undefined) m.push([24, [o.rp]]); if (o.lp !== undefined) m.push([25, [o.lp]]); return m; };
const mixTo = (out, m, u) => { for (const [i, v] of m) for (let j = 0; j < v.length; j++) out[i + j] += (v[j] - out[i + j]) * u; };
const F = { scold: flat({ h: [0, .72, 0], hr: [0, -.15, 0], c: [.18, -.2, 0], n: [.25, -.3, .12], R: [-.12, 1.12, .52], L: [.20, 1.52, .44], W: [0, .7, .7] }), fist: flat({ h: [0, .76, 0], hr: [0, .3, 0], c: [-.12, .1, 0], n: [-.15, -.2, 0], R: [-.20, 1.96, .10], L: [.34, .86, .02], r: [-.19, .09, .04], l: [.20, .09, -.02], rp: 0, lp: 0, W: [0, 1, .1] }), blown: flat({ h: [0, .60, -.16], hr: [-.40, .2, .12], c: [-.35, .1, .1], n: [.4, -.2, 0], R: [-.30, 1.62, .56], L: [.62, 1.42, .16], r: [-.12, .34, .46], l: [.24, .09, -.20], rp: -.5, lp: 0, W: [0, .35, .9] }), tired: flat({ R: [-.18, .98, .40], L: [.02, 1.02, .42], n: [.32, -.15, 0], W: [0, .1, 1] }) };
const poses = {
  rest: { h: [0, .68, -.02], hr: [.02, -.10, 0], c: [.12, -.08, 0], n: [-.02, .1, 0], R: [-.14, 1.18, .46], L: [.22, 1.04, .24], r: [-.21, .09, -.20], l: [.20, .09, .22], rp: .1, W: [0, .35, 1] },
  guard: { h: [0, .56, -.10], hr: [.05, -.2, 0], c: [.24, -.1, 0], n: [.20, .1, 0], R: [-.02, 1.34, .46], L: [.12, 1.14, .40], r: [-.25, .09, -.24], l: [.23, .09, .24], W: [0, .85, .5] },
  // วิ่ง: ไฟลากแขนนำหน้า ตัวตามไป
  stride(out, s, c, run) { if (run) { out.set([-.10, 1.34 + Math.abs(c) * .05, .74, .34, 1.02 + s * .18, .02 + s * .44], 12); out.set([0, .15, 1, 0], 32); out[9] = -.28; } else out.set([-.15, 1.16 + Math.abs(c) * .02, .46, .24, 1.04, .22 + s * .10], 12); },
  adjust(out, f, t, time) {
    const k = f.k;
    if (f.st === 'idle') {
      if (k.c > 0) mixTo(out, F.tired, ease(clamp(k.c / 14, 0, 1)));
      else { const p = t % 260 - 120; if (p > 0 && p < 100) { const u = ease(clamp(p / 10, 0, 1)) * ease(clamp((100 - p) / 12, 0, 1)); mixTo(out, F.scold, u); out[15] += Math.sin(p * .42) * .07 * u; out[16] += Math.abs(Math.sin(p * .42)) * .05 * u; } } // ชี้หน้าดุไฟ
      out[12] += Math.sin(time * 23) * .010 * k.a; out[13] += Math.sin(time * 31) * .012 * k.a;
    }
    if (f.st === 'win') { // ชูแหวนเท่ๆ แล้วไฟจามใส่ เซถอยหลังแขนเหวี่ยง
      const c = t % 190, u = ease(clamp((c - 92) / 4, 0, 1)) * (1 - ease(clamp((c - 132) / 22, 0, 1))); out[1] = .76; mixTo(out, F.fist, 1); out[13] += Math.sin(time * 3) * .02; if (c > 78 && c < 92) { out[12] += Math.sin(c * 2.2) * .03; out[9] -= .2; } mixTo(out, F.blown, u); if (u > .2) { const a = c * .5; out[15] += Math.sin(a) * .14 * u; out[16] += Math.cos(a) * .16 * u; }
      if (c === 92 || (SNEEZE[f.id] === 0 && c > 91 && c < 98)) SNEEZE[f.id] = 1; if (c < 80) SNEEZE[f.id] = 0;
    }
    if (f.st === 'ledge' || f.st === 'fall') { out[12] += Math.sin(time * 26) * .03; }
  },
  kneel: { ring_j: { ...planted, R: [-.10, .34, .40] }, ring_v: { h: [0, .46, .02], hr: [.2, 0, 0], c: [.35, 0, 0], n: [-.3, 0, 0], R: [-.30, .72, .30], L: [.40, .92, .10], r: [-.25, .09, -.2], l: [.24, .09, .24] } },
  side: { ring_2: 'L' },
  moves: {
    ring_1: [[3, { h: [0, .63, -.06], hr: [0, -.7, 0], c: [.05, -.55, 0], n: [0, 1.1, 0], R: [-.42, 1.18, -.20], L: [.16, 1.20, .40], W: [0, .2, 1] }, 'out'], [5, { h: [0, .62, .22], hr: [.14, .55, 0], c: [.18, .5, 0], n: [-.1, -.95, 0], R: [.0, 1.30, .92], L: [.36, 1.0, .05], r: [-.18, .10, -.40], l: [.18, .09, .42], rp: .7, W: [0, .1, 1] }, 'in'], [13, { h: [0, .62, .20], hr: [.14, .6, 0], c: [.18, .55, 0], n: [-.1, -1.0, 0], R: [.02, 1.28, .84], L: [.36, 1.0, .05], r: [-.18, .10, -.40], l: [.18, .09, .42], rp: .7, W: [0, .1, 1] }, 'out']],
    ring_2: [[3, { h: [0, .56, .0], hr: [.1, .7, 0], c: [.2, .6, 0], n: [-.1, -1.0, 0], R: [-.02, 1.06, .50], L: [.56, 1.16, -.12], W: [0, .4, .9] }, 'out'], [6, { h: [0, .60, .28], hr: [.15, -.75, 0], c: [.22, -.7, 0], n: [-.1, 1.2, 0], R: [-.44, 1.02, -.12], L: [-.06, 1.22, .60], ls: 1.4, r: [-.2, .1, -.42], l: [.18, .09, .46], rp: .7, W: [-.3, .5, .4] }, 'in'], [14, { h: [0, .60, .26], hr: [.15, -.85, 0], c: [.22, -.8, 0], n: [-.1, 1.35, 0], R: [-.46, 1.02, -.16], L: [-.16, 1.20, .52], ls: 1.4, r: [-.2, .1, -.42], l: [.18, .09, .46], rp: .7, W: [-.3, .5, .4] }, 'out']],
    ring_3: [[5, { h: [0, .42, .0], hr: [.35, -.5, 0], c: [.45, -.4, 0], n: [-.4, .8, 0], R: [-.30, .46, .05], L: [.32, 1.10, .36], r: [-.26, .09, -.30], l: [.24, .09, .30], W: [0, -.4, .9] }, 'out'], [9, { h: [0, .86, .24], hr: [-.12, .4, 0], c: [-.22, .35, 0], n: [-.25, -.7, 0], R: [-.02, 1.96, .50], L: [.44, .84, -.16], r: [-.18, .14, -.34], l: [.18, .10, .30], rp: .9, lp: .4, rs: 1.6, W: [0, 1, .3] }, 'in'], [24, { h: [0, .82, .22], hr: [-.12, .45, 0], c: [-.22, .4, 0], n: [-.25, -.8, 0], R: [.0, 1.90, .44], L: [.44, .84, -.16], r: [-.18, .14, -.34], l: [.18, .10, .30], rp: .9, lp: .4, W: [0, 1, .2] }, 'out']],
    // มันดึงแขนถอยไปง้าง แล้วโขกออกหน้า ตัวเราโดนถีบไปข้างหลัง
    ring_s: [[8, { ...brace, h: [0, .54, -.18], hr: [.05, -.45, 0], c: [.05, -.4, 0], n: [0, .85, 0], R: [-.34, 1.20, -.06], L: [-.02, 1.12, .34], W: [0, .3, 1] }, 'out'], [14, { ...brace, h: [0, .50, -.22], hr: [.08, -.6, 0], c: [.0, -.5, 0], n: [.05, 1.05, 0], R: [-.42, 1.24, -.26], L: [-.10, 1.12, .24], W: [0, .35, 1] }, 'io'], [17, { ...brace, R: [-.02, 1.28, .96], L: [.06, 1.16, .66], h: [0, .55, .06], rs: 1.7 }, 'in'], [21, kicked, 'out'], [38, { ...kicked, h: [0, .58, -.18], R: [-.06, 1.42, .60] }, 'io']],
    ring_h: [[8, { ...brace, L: [-.02, 1.14, .40] }, 'out'], [30, { ...brace, h: [0, .46, -.16], c: [.02, .15, 0], n: [-.1, .75, 0], R: [-.08, 1.30, .58], L: [-.02, 1.18, .38] }, 'io'], [86, { ...brace, h: [0, .40, -.20], c: [-.10, .15, 0], n: [-.1, 1.1, 0], R: [-.08, 1.42, .56], L: [-.02, 1.28, .38], rs: 1.2 }, 'io'], [89, { ...brace, R: [-.02, 1.28, .96], L: [.06, 1.16, .66], rs: 1.7 }, 'in'], [93, kicked, 'out'], [118, kicked, 'io']],
    // หันก้นให้ไฟ: ไฟอยู่ข้างหลัง ตัวพุ่งหัวนำ
    ring_b: [[10, { h: [0, .48, .0], hr: [.35, -.3, 0], c: [.45, -.3, 0], n: [-.55, .4, 0], R: [-.40, .86, -.40], L: [.30, 1.02, .42], r: [-.22, .09, -.30], l: [.22, .09, .32], W: [0, .2, -1] }, 'out'], [16, { h: [0, .44, -.06], hr: [.4, -.35, 0], c: [.5, -.35, 0], n: [-.6, .5, 0], R: [-.42, .84, -.46], L: [.26, .98, .40], r: [-.22, .09, -.30], l: [.22, .09, .32], W: [0, .15, -1] }, 'io'], [18, rocket, 'in'], [30, rocket, 'io'], [42, { h: [0, .46, .12], hr: [.4, .1, 0], c: [.5, .1, 0], n: [-.3, 0, 0], R: [-.46, 1.02, -.18], L: [.50, 1.10, .20], r: [-.22, .12, -.44], l: [.24, .09, .40], rp: 1, W: [0, .5, -.8] }, 'out']],
    ring_d: [[4, { h: [0, .52, -.04], hr: [.35, -.2, 0], c: [.45, -.1, 0], n: [.1, .2, 0], R: [-.10, 1.12, .42], L: [.10, 1.04, .34], r: [-.16, .14, -.44], l: [.2, .09, .30], W: [0, .6, .8] }, 'out'], [9, { h: [0, .54, .36], hr: [.62, 0, 0], c: [.55, 0, 0], n: [.25, 0, 0], R: [-.06, 1.10, 1.00], L: [.10, 1.02, .86], r: [-.18, .22, -.68], l: [.18, .09, .58], rp: 1.2, W: [0, .1, 1] }, 'in'], [22, { h: [0, .56, .32], hr: [.55, 0, 0], c: [.45, 0, 0], n: [.05, 0, 0], R: [-.06, 1.24, .94], L: [.10, 1.10, .80], r: [-.18, .18, -.62], l: [.18, .09, .54], rp: 1.1, W: [0, .5, .9] }, 'out']],
    ring_r: [[6, { h: [0, .54, -.20], hr: [-.35, .2, 0], c: [-.15, .1, 0], n: [.2, -.2, 0], R: [-.32, 1.42, -.10], L: [.46, 1.20, .14], r: [-.20, .10, .42], l: [.22, .09, .54], rp: -.5, lp: -.5, W: [0, .6, .5] }, 'out'], [14, { h: [0, .46, -.26], hr: [-.35, .3, 0], c: [.05, .2, 0], n: [.1, -.4, 0], R: [-.38, 1.50, -.24], L: [.48, 1.10, .10], r: [-.20, .10, .46], l: [.22, .09, .58], rp: -.5, lp: -.5, W: [0, .7, .3] }, 'io'], [17, { h: [0, .52, -.06], hr: [.35, 0, 0], c: [.55, 0, 0], n: [-.2, 0, 0], R: [-.03, .46, .72], L: [.44, 1.24, -.20], r: [-.20, .10, .34], l: [.22, .09, .46], W: [0, -.6, .8] }, 'in'], [27, { h: [0, .82, 0], hr: [.2, 0, 0], c: [.4, 0, 0], n: [.4, 0, 0], R: [-.12, .86, .42], L: [.20, .90, .36], r: [-.14, .60, .22], l: [.14, .62, .18], rp: .9, lp: .9, rr: [-TAU, 0, 0], W: [0, -.3, 1] }, 'out'], [60, { rr: [-TAU, 0, 0], h: [0, .84, 0] }, 'io']],
    ring_j: [[7, { h: [0, .90, 0], hr: [.3, 0, 0], c: [.5, 0, 0], n: [.1, 0, 0], R: [-.10, 1.90, .06], L: [.24, 1.50, .30], r: [-.15, .62, -.10], l: [.15, .70, .14], rp: .9, lp: .9, W: [0, 1, .1] }, 'out'], [11, { h: [0, .92, 0], hr: [1.1, 0, 0], c: [.6, 0, 0], n: [-.3, 0, 0], R: [-.04, .32, .46], L: [.34, 1.52, -.30], r: [-.15, 1.02, -.58], l: [.15, .90, -.48], rp: 1.3, lp: 1.3, W: [0, -1, .15] }, 'in']],
    // นั่งยองบนหัวแพะ จับเขาสองข้าง แล้วโดนสะบัดกระเด็น แขนขาไปคนละทาง
    ring_v: [[6, { h: [0, .62, -.08], hr: [.25, 0, 0], c: [.55, 0, 0], n: [-.45, 0, 0], R: [-.30, .52, .26], L: [.30, .52, .26], r: [-.27, .30, .02], l: [.27, .30, .02], rp: .2, lp: .2, W: [0, -.9, .3] }, 'out'], [9, { h: [0, .56, -.10], hr: [.35, 0, 0], c: [.62, 0, 0], n: [-.65, 0, 0], R: [-.30, .46, .28], L: [.30, .46, .28], r: [-.28, .30, .0], l: [.28, .30, .0], rp: .2, lp: .2, W: [0, -.9, .3] }, 'io'], [12, { h: [0, 1.02, 0], hr: [-.50, 0, .10], c: [-.42, 0, .1], n: [.45, 0, .2], R: [-.56, 1.98, .12], L: [.62, 1.80, -.10], r: [-.36, .52, .30], l: [.40, .34, .08], rp: .5, lp: .3, rs: 1.4, W: [-.4, .9, .1] }, 'in'], [20, { h: [0, .96, 0], hr: [-.25, 0, -.14], c: [-.25, 0, -.12], n: [.30, .2, -.2], R: [-.62, 1.74, .30], L: [.60, 1.98, .06], r: [-.38, .36, -.10], l: [.36, .56, .32], rp: .6, lp: .8, W: [-.5, .8, .2] }, 'io']],
    ring_g: [[3, { h: [0, .56, -.04], hr: [.1, -.25, 0], c: [.15, -.2, 0], n: [.1, .3, 0], R: [-.02, 1.38, .60], L: [.06, 1.10, .46], r: [-.27, .09, -.26], l: [.25, .09, .28], rs: 1.35, W: [0, .7, .75] }, 'out'], [14, { h: [0, .55, -.06], hr: [.1, -.3, 0], c: [.15, -.25, 0], n: [.12, .35, 0], R: [-.02, 1.40, .60], L: [.06, 1.10, .46], r: [-.27, .09, -.26], l: [.25, .09, .28], rs: 1.35, W: [0, .72, .72] }, 'io'], [28, { h: [0, .60, .02], hr: [.15, .1, 0], c: [.38, .1, 0], n: [.3, -.1, 0], R: [-.14, .90, .40], L: [.26, .90, .24], W: [0, 0, 1] }, 'io']],
    ring_g2: [[3, { h: [0, .46, .0], hr: [.25, -.6, 0], c: [.35, -.5, 0], n: [-.2, .9, 0], R: [-.36, .66, -.10], L: [.24, 1.16, .40], W: [0, .1, 1] }, 'out'], [6, { h: [0, .66, .34], hr: [.05, .7, 0], c: [.0, .6, 0], n: [-.25, -1.1, 0], R: [.10, 1.60, .86], L: [.48, .90, -.20], r: [-.2, .14, -.46], l: [.18, .09, .50], rp: .9, rs: 1.6, W: [0, .7, .7] }, 'in'], [18, { h: [0, .66, .32], hr: [.05, .75, 0], c: [.0, .65, 0], n: [-.25, -1.2, 0], R: [.16, 1.64, .76], L: [.48, .90, -.20], r: [-.2, .14, -.46], l: [.18, .09, .50], rp: .9, W: [0, .8, .6] }, 'out']],
    // ลูบหัวให้มันใจเย็น
    ring_k: [[6, { h: [0, .56, 0], hr: [.05, -.2, 0], c: [.25, -.15, 0], n: [.35, .05, .22], R: [-.10, 1.02, .44], L: [-.02, 1.52, .42], r: [-.21, .09, -.18], l: [.20, .09, .18], W: [0, .25, 1] }, 'out'], ...[14, 21, 28, 35].map((t, i) => [t, { h: [0, .56, 0], hr: [.05, -.2, 0], c: [.25, -.15, 0], n: [.35, .05, i % 2 ? .24 : .12], R: [-.10, 1.02, .44], L: [i % 2 ? .02 : -.16, i % 2 ? 1.54 : 1.48, i % 2 ? .30 : .52], r: [-.21, .09, -.18], l: [.20, .09, .18], W: [0, .25, 1] }, 'io']), [44, { h: [0, .66, 0], hr: [.02, -.1, 0], c: [.12, -.1, 0], n: [.1, .1, .1], R: [-.14, 1.16, .46], L: [.22, 1.10, .28], W: [0, .35, 1] }, 'io']],
    ring_k2: [[4, { h: [0, .50, -.14], hr: [.0, -.9, 0], c: [.05, -.7, 0], n: [0, 1.5, 0], R: [-.50, 1.10, -.42], L: [.12, 1.34, .46], r: [-.24, .09, -.36], l: [.2, .09, .28], W: [0, .3, 1] }, 'out'], [9, { h: [0, .52, .46], hr: [.35, .55, 0], c: [.32, .5, 0], n: [-.45, -1.0, 0], R: [.02, 1.12, 1.26], L: [.46, 1.24, -.44], r: [-.2, .16, -.58], l: [.18, .09, .66], rp: 1.1, rs: 1.9, W: [0, .05, 1] }, 'in'], [22, { h: [0, .53, .42], hr: [.35, .6, 0], c: [.32, .55, 0], n: [-.45, -1.05, 0], R: [.04, 1.10, 1.12], L: [.46, 1.22, -.44], r: [-.2, .16, -.58], l: [.18, .09, .66], rp: 1.1, W: [0, .05, 1] }, 'out']],
    ring_u: [[12, { h: [0, .38, 0], hr: [.3, 0, 0], c: [.45, 0, 0], n: [-.65, 0, 0], R: [-.05, .34, .30], L: [.42, .96, -.20], r: [-.24, .09, -.16], l: [.24, .09, .16], W: [0, -1, .05] }, 'out'], [25, { h: [0, .34, 0], hr: [.35, 0, 0], c: [.5, 0, 0], n: [-.85, 0, 0], R: [-.05, .30, .30], L: [.46, .90, -.28], r: [-.24, .09, -.16], l: [.24, .09, .16], W: [0, -1, .05] }, 'io'], [30, { h: [0, .96, 0], hr: [-.1, 0, 0], c: [-.1, 0, 0], n: [-.5, 0, 0], R: [-.10, .30, .0], L: [.24, 2.05, .06], r: [-.12, .10, -.06], l: [.12, .30, .10], rp: 1.2, lp: .9, W: [0, -1, 0] }, 'in'], [83, { h: [0, .96, 0], hr: [-.1, 0, 0], c: [-.1, 0, 0], n: [-.5, 0, 0], R: [-.10, .30, .0], L: [.24, 2.05, .06], r: [-.12, .10, -.06], l: [.12, .30, .10], W: [0, -1, 0] }, 'io'], [86, { h: [0, .92, 0], hr: [1.2, 0, 0], c: [.5, 0, 0], n: [-.4, 0, 0], R: [-.04, .26, .40], L: [.40, 1.60, -.34], r: [-.15, 1.10, -.60], l: [.15, .96, -.50], rp: 1.3, lp: 1.3, W: [0, -1, .1] }, 'in'], [95, { h: [0, .92, 0], hr: [1.2, 0, 0], c: [.5, 0, 0], n: [-.4, 0, 0], R: [-.04, .26, .40], L: [.40, 1.60, -.34], r: [-.15, 1.10, -.60], l: [.15, .96, -.50], rp: 1.3, lp: 1.3, W: [0, -1, .1] }, 'io'], [97, planted, 'in'], [122, { ...planted, h: [0, .37, .04], n: [-.75, -.2, 0], L: [.62, 1.04, -.34] }, 'io'], [140, { h: [0, .68, 0], hr: [0, -.1, 0], c: [.12, -.08, 0], n: [-.05, .1, 0], R: [-.18, .98, .42], L: [.24, 1.0, .20], r: [-.21, .09, -.20], l: [.20, .09, .22], W: [0, .1, 1] }, 'io']],
  },
};

/* ---------- รูปวาดเอฟเฟกต์ ---------- */
// คู่เขาม้วนกระจกซ้ายขวา: d = ระยะถึงเส้นเขา  โคนหนาปลายเรียว
const HORNS = `vec2 hq = vec2(abs(p.x) - .40, p.y - .10); float hr = length(hq), ha = atan(hq.y, -hq.x) / 6.28318 + .5, hd = 9., hw = .10; for (int i = 0; i < 2; i++) { float tr = ha + float(i), rr = .46 - .19 * tr; if (rr > .03) { float dd = abs(hr - rr) - mix(.115, .03, tr / 2.); if (dd < hd) { hd = dd; hw = tr; } } }`;
const particles = {
  // ลิ้นไฟหนึ่งแฉก ไส้มิ้นต์ ขอบเบอร์รี
  ring_lick: `float y = p.y * .5 + .5, wob = sin(p.y * 3.4 + t * 12. + s * 9.) * .24 * y, x = p.x + wob, w = sin(3.1416 * pow(clamp(y, 0., 1.), .46)) * .80 * (1. - t * .5), d = abs(x) - w; float x2 = p.x - .42 + wob, w2 = sin(3.1416 * pow(clamp(y * 1.6, 0., 1.), .5)) * .42 * (1. - t); d = min(d, abs(x2) - w2); a = sm(d); float yi = y * 1.7 - .06, wi = sin(3.1416 * pow(clamp(yi, 0., 1.), .5)) * .44 * (1. - t * 1.2); c = abs(x) < wi ? vA : vB;`,
  // ตราเขาม้วนคู่ ใช้ตอนโดน
  ring_horns: `${HORNS} float grow = step(hw * .5, min(1., t * 5.)); a = sm(hd) * grow * step(t + noise(p * 5. + s) * .30, 1.02); c = hd > -.030 ? vB : mix(vec3(.965, .89, .74), vec3(.42, .23, .17), step(.78, fract(hw * 5.)));`,
  // รอยกีบ
  ring_hoof: `vec2 q = vec2(abs(p.x) - .36, p.y); float d = length(q * vec2(1., .62) + vec2(q.y * .22, 0.)) - .40; a = sm(d) * smoothstep(1., .6, t); c = d > -.09 ? vB : vA;`,
  // วงคลื่นกระแทก ขอบหยักเป็นลิ้นไฟ
  ring_wave: `float n = 12., k = abs(fract(an / 6.28318 * n + s) - .5) * 2., o = .80 + .19 * pow(1. - k, 1.6), w = .30 * (1. - t); float d = max(r - o, (o - w - .06) - r); a = sm(d); c = r > o - w * .28 ? vB : r > o - w * .75 ? vA : vec3(.95, 1., .96);`,
  // ควันหอบเป็นวงเล็ก
  ring_puff: `float d = abs(r - .62) - .24 * (1. - t); a = sm(d); c = d > -.07 ? vB : vec3(.88, .95, .90);`,
};

/* ---------- เสียง: แบ๊ะ ฟู่ และกีบกระแทก ---------- */
const baa = (s, v = .3, f = 420, n = 7, at = 0) => { if (!s.ready()) return; for (let i = 0; i < n; i++) { const u = i / n, g = f * (1 + .10 * Math.sin(u * 3.1)) * (i % 2 ? .93 : 1.06); s.tone(g, g * .97, .058, v * (1 - u * .35), { type: 'sawtooth', at: at + i * .043, dirty: false, a: .006 }); s.tone(g * 2.02, g * 1.98, .05, v * .30, { type: 'square', at: at + i * .043, dirty: false, a: .006 }); } };
const foomp = (s, lv) => { if (!s.ready()) return; s.noise(240, 1500 + lv * 300, .10 + lv * .05, .5 + lv * .16, { q: .7 }); s.noise(1700, 260, .22 + lv * .09, .34 + lv * .10, { q: .6, at: .05, wet: .2 }); s.tone(150, 46, .16 + lv * .06, .35 + lv * .18, {}); };
const crackle = (s, n = 4, v = .16) => { if (s.ready()) for (let i = 0; i < n; i++) s.noise(rnd(1800, 3600), rnd(900, 1600), .018, v * rnd(.5, 1), { at: rnd(0, .16), q: 2.5 }); };
const clop = (s, v = .4, at = 0) => { if (!s.ready()) return; s.tone(620, 300, .04, v, { type: 'triangle', at, dirty: false }); s.noise(1400, 700, .03, v * .5, { at, q: 1.6 }); };

let tint = null; const paint = V => tint ||= Object.fromEntries(Object.entries({ m: MINT, b: BERRY, w: MILK, h: HORN, k: INK }).map(([n, c]) => [n, new V.T.Color(c)]));
const vec = (V, x, y, z) => new V.T.Vector3(x, y, z);
const lick = (V, x, y, z, s, o = {}) => { const c = paint(V); V.fx.add({ k: 'ring_lick', p: vec(V, x, y, z), v: vec(V, rnd(-.3, .3), rnd(.9, 1.7), rnd(-.3, .3)), drag: 1, w: s * .8, h: s, w1: s * .34, h1: s * .9, life: rnd(.22, .36), rot: rnd(-.25, .25), s: rnd(0, 9), ca: c.m, cb: c.b, z: 3, ...o }); };
const burst = (V, x, y, z, dx, dz, lv) => { const c = paint(V), n = Math.round((3 + lv * 3) * V.fx.q); for (let i = 0; i < n; i++) { const k = rnd(1, 3 + lv * 2), sx = rnd(-1.4, 1.4), s = rnd(.16, .26) + lv * .05; V.fx.add({ k: 'ring_lick', p: vec(V, x, y + rnd(-.15, .15), z), v: vec(V, dx * k - dz * sx, rnd(-.2, 2.2), dz * k + dx * sx), drag: 3, w: s * .8, h: s, w1: s * .24, h1: s * .7, life: rnd(.25, .5), rot: rnd(-1.2, 1.2), dr: rnd(-3, 3), s: rnd(0, 9), ca: c.m, cb: c.b, z: 5 }); } };
const hoof = (V, x, z, a, s = .2, life = 1.2) => { const c = paint(V); V.fx.add({ k: 'ring_hoof', p: vec(V, x, .032, z), mode: 'ground', w: s, h: s, rot: a, life, ca: c.b, cb: c.k, z: .4 }); };
const wave = (V, x, y, z, S, life, o = {}) => { const c = paint(V); V.fx.add({ k: 'ring_wave', p: vec(V, x, y, z), mode: 'ground', w: S * .25, h: S * .25, w1: S, h1: S, life, rot: rnd(0, 6), s: rnd(0, 1), ca: c.m, cb: c.b, z: 1, ...o }); };

export default {
  id: 'ring', colors: [MINT, BERRY, HORN], dark: '#7a1040', portrait: .9, poses, particles, reach: .34, trail: { width: .13, kind: 1 },
  gear(b, { T }) {
    // แหวนเขาแพะวงโตสวมทับหมัด เป็นปล้องสลับสี ไม่ครบวง ปลายเชิดออก
    const ball = new T.SphereGeometry(1, 10, 8); for (let i = 0; i < 13; i++) { const a = -2.75 + i * .46, th = .064 - Math.abs(i - 6) * .0025; b.add(ball, i % 2 ? COCOA : HORN, { bone: 15, at: [Math.sin(a) * .155, .045 + (i === 0 || i === 12 ? .03 : 0), Math.cos(a) * .155], scale: [th, th * 1.15, th], rot: [0, a, 0] }); }
    goat(b, T, 16);
  },
  weapon(a, { T, R, M, g, k, dt }) {
    const q = a.gt ||= { p: new T.Vector3(), t: new T.Vector3(), f: new T.Vector3(), x: new T.Vector3(), y: new T.Vector3(), z: new T.Vector3(), s: .8, w: 0, on: false }; q.w += dt; const lv = k ? loud(k) : 1, hot = k ? k.a : 0, tired = lv === 0;
    const i = a.owner ?? 0; BUTT[i] = Math.max(0, BUTT[i] - dt); const butt = BUTT[i], jab = butt > 0 ? Math.sin(Math.min(1, (.30 - butt) / .30) * 3.14) : 0;
    q.f.set(M[15].elements[4], M[15].elements[5] * .45, M[15].elements[6]).normalize(); q.t.copy(g).addScaledVector(q.f, .20 + jab * .30); q.t.y += tired ? .10 : .22 + hot * .035; if (!q.on || q.p.distanceTo(q.t) > 1.4) { q.p.copy(q.t); q.on = true; } q.p.lerp(q.t, 1 - Math.exp(-26 * dt));
    const size = (tired ? .52 : .80 + hot * .24) * (1 + Math.sin(q.w * (9 + hot * 6)) * (.025 + hot * .02)) * (1 + jab * .25); q.s += (size - q.s) * (1 - Math.exp(-12 * dt));
    q.z.copy(q.f); if (Math.abs(q.z.y) > .92) { q.x.set(1, 0, 0).transformDirection(R); } else q.x.set(0, 1, 0).cross(q.z).normalize(); q.y.crossVectors(q.z, q.x).normalize(); const tilt = Math.sin(q.w * 2.3) * .10 + (tired ? .35 : 0), c = Math.cos(tilt), s = Math.sin(tilt); q.t.copy(q.x).multiplyScalar(c).addScaledVector(q.y, s); q.y.multiplyScalar(c).addScaledVector(q.x, -s); q.x.copy(q.t);
    const st = 1 + jab * .3; M[16].makeBasis(q.x.multiplyScalar(q.s / Math.sqrt(st)), q.y.multiplyScalar(q.s / Math.sqrt(st)), q.z.multiplyScalar(q.s * st)).setPosition(q.p); a.goat = q.p;
  },
  hitFx(fx, e, { p, d, S, lv, q }) {
    const [m, b, h] = this.tint, up = p.clone(); up.y += .10;
    fx.add({ k: 'ring_horns', p: up, w: S * .7, h: S * .7, w1: S * 1.35, h1: S * 1.35, life: .26 + lv * .07, rot: rnd(-.25, .25), ca: h, cb: b, z: 0, pull: -.75, s: rnd(0, 9) });
    if (lv > 1) fx.add({ k: 'ring_wave', p, w: S * .3, h: S * .3, w1: S * 1.15, h1: S * 1.15, life: .22 + lv * .04, rot: rnd(0, 6), ca: m, cb: b, z: 0, pull: -.6, s: rnd(0, 1) });
    for (let i = 0; i < (2 + lv * 2) * q; i++) { const s = rnd(.14, .24) + lv * .03; fx.add({ k: 'ring_lick', p, v: p.clone().set(d.x * rnd(1, 5) + rnd(-2, 2), rnd(.5, 4), d.z * rnd(1, 5) + rnd(-2, 2)), drag: 3, g: -1, w: s * .8, h: s, w1: s * .24, h1: s * .7, life: rnd(.25, .5), rot: rnd(-1, 1), dr: rnd(-3, 3), s: rnd(0, 9), ca: m, cb: b, z: 5 }); }
  },
  ev: {
    blast(V, e) {
      const s = V.snd, a = V.acts[e.id], lv = e.lv; BUTT[e.id] = .30;
      if (!lv) { crackle(s, 3, .2); if (s.ready()) { s.noise(700, 300, .12, .3, { q: 1 }); s.tone(210, 120, .16, .16, { type: 'sawtooth', dirty: false }); } V.fx.add({ k: 'ring_puff', p: vec(V, e.x + e.dx * .8, 1.1, e.z + e.dz * .8), w: .08, h: .08, w1: .3, h1: .3, life: .5, v: vec(V, e.dx, .5, e.dz), ca: paint(V).m, cb: paint(V).b, z: 6 }); V.tag({ x: e.x, y: 1.4, z: e.z }, 'แค่ก...', e.id ? 1 : 0); return; }
      foomp(s, lv); baa(s, .14 + lv * .06, [0, 470, 400, 300][lv], 5 + lv * 2, .03); burst(V, e.x + e.dx * .8, 1.15, e.z + e.dz * .8, e.dx, e.dz, lv); V.fx.dust(e.x + e.dx * .2, e.z + e.dz * .2, 2 + lv, 2 + lv, .2, Math.atan2(-e.dx, -e.dz));
      const c = paint(V); V.fx.add({ k: 'ring_wave', p: vec(V, e.x + e.dx * .7, 1.15, e.z + e.dz * .7), n: vec(V, e.dx, 0, e.dz), mode: 'wall', w: .2, h: .2, w1: .5 + lv * .28, h1: .5 + lv * .28, life: .18 + lv * .03, rot: rnd(0, 6), ca: c.m, cb: c.b, z: 5, s: 0 });
      V.shake(.06 + lv * lv * .05); if (lv > 1) V.tag({ x: e.x, y: 1.65, z: e.z }, lv > 2 ? 'แบ๊ะะะ!!' : 'แบ๊ะ!', e.id ? 0 : 1); if (lv > 2 && !e.id) V.buzz(25);
    },
    huff(V, e) { const a = V.acts[e.id]; baa(V.snd, .12 + e.n * .05, 430 + e.n * 70, 3 + e.n * 2); crackle(V.snd, 5, .2); if (a.goat) { const c = paint(V); V.fx.add({ k: 'ring_wave', p: a.goat.clone(), w: .15, h: .15, w1: .5 + e.n * .16, h1: .5 + e.n * .16, life: .24, ca: c.m, cb: c.b, z: 0, pull: -.2, s: .3 }); } V.tag({ x: e.x, y: 1.6, z: e.z }, e.hurt ? 'หงุดหงิด!' : e.n > 1 ? 'จะไม่ไหวแล้ว!' : 'ฮึ่ม!', e.id ? 0 : 1); },
    shake(V, e) { clop(V.snd, .3); V.shake(.05); },
    pant(V, e) { if (V.snd.ready()) for (let i = 0; i < 3; i++) V.snd.noise(900, 500, .10, .16, { at: .35 + i * .24, q: 1.5, a: .04 }); V.tag({ x: e.x, y: 1.35, z: e.z }, 'ไฟหอบ', e.id ? 1 : 0); },
    ready(V, e) { baa(V.snd, .10, 560, 3); },
    pet(V, e) { const c = paint(V), a = V.acts[e.id]; if (V.snd.ready()) for (let i = 0; i < 3; i++) V.snd.tone(330 - i * 24, 300 - i * 24, .13, .12, { type: 'triangle', at: i * .12, dirty: false, a: .03 }); V.tag({ x: e.x, y: 1.6, z: e.z }, 'เด็กดี...', e.id ? 0 : 1); if (a.goat) V.fx.add({ k: 'ring_puff', p: a.goat.clone(), v: vec(V, 0, .8, 0), w: .06, h: .06, w1: .22, h1: .22, life: .6, ca: c.m, cb: c.b, z: 5 }); },
    skid(V, e) { const s = V.snd, a = Math.atan2(e.dx, e.dz); BUTT[e.id] = .3; if (!e.lv) { crackle(s, 4, .2); return; } foomp(s, e.lv); baa(s, .2, 440, 7); for (const k of [.9, 1.6, 2.2]) wave(V, e.x + e.dx * k, .05, e.z + e.dz * k, .45 + k * .34, .26 + k * .06, { t: -k * .03 }); burst(V, e.x + e.dx, .35, e.z + e.dz, e.dx, e.dz, 3); V.fx.dust(e.x, e.z, 5, 4, .24, a); hoof(V, e.x + e.dx, e.z + e.dz, -a, .4, 2); V.shake(.22); },
    down(V, e) { const s = V.snd; BUTT[e.id] = .3; if (!e.lv) { crackle(s, 3, .2); V.tag({ x: e.x, y: e.y + 1.2, z: e.z }, 'ไม่ให้แล้ว!', e.id ? 1 : 0); return; } foomp(s, e.lv); baa(s, .18, 520 - e.lv * 60, 5 + e.lv); for (let i = 0; i < 5 * V.fx.q; i++) lick(V, e.x + rnd(-.2, .2), Math.max(.2, e.y), e.z + rnd(-.2, .2), rnd(.25, .4) + e.lv * .05, { v: vec(V, rnd(-1, 1), -5, rnd(-1, 1)), rot: Math.PI + rnd(-.3, .3) }); wave(V, e.x, .05, e.z, .8 + e.lv * .3, .32); V.fx.dust(e.x, e.z, 3 + e.lv, 3 + e.lv, .2); // งัดขึ้น: เสียงดีดพุ่งสูง วงไฟกลางอากาศ และรอยเขาบนพื้นข้างล่าง
      const c = paint(V); if (s.ready()) s.tone(170, 760 + e.lv * 160, .22, .26, { type: 'triangle', dirty: false }); clop(s, .5, .02); clop(s, .5, .07); V.fx.add({ k: 'ring_wave', p: vec(V, e.x, e.y + .35, e.z), mode: 'ground', w: .3, h: .3, w1: .9 + e.lv * .22, h1: .9 + e.lv * .22, life: .26, rot: rnd(0, 6), ca: c.m, cb: c.b, z: 5, s: .2 }); V.fx.add({ k: 'ring_horns', p: vec(V, e.x, .045, e.z), mode: 'ground', w: .5, h: .5, w1: .8 + e.lv * .16, h1: .8 + e.lv * .16, life: .9, ca: c.h, cb: c.b, z: .6, s: 4 }); V.shake(.10 + e.lv * .10); V.acts[e.id].squash = .25; },
    save(V, e) { const s = V.snd; foomp(s, e.lv); baa(s, .3, 480, 9); burst(V, e.x, .2, e.z, 0, 0, 3); wave(V, e.x, .1, e.z, 1.3, .4); V.tag({ x: e.x, y: 1.5, z: e.z }, e.lv > 2 ? 'แรงไปมั้ย!?' : 'ถีบกลับมาได้!', e.id ? 0 : 1); if (!e.id) V.buzz(25); },
    up(V, e) { const s = V.snd, c = paint(V); BUTT[e.id] = .4; V.hitAt.set(e.x, 1, e.z); V.lines(.8, 2.4); V.fx.style || V.flash([[1, 50]]); V.call('แพะตกสวรรค์', 1); V.shake(.6); foomp(s, 3); baa(s, .34, 300, 14); if (s.ready()) s.tone(160, 1500, .5, .22, { type: 'sawtooth', dirty: false, a: .03 }); wave(V, e.x, .05, e.z, 2.4, .5); wave(V, e.x, .05, e.z, 1.5, .4, { t: -.06 }); for (let i = 0; i < 16 * V.fx.q; i++) lick(V, e.x + rnd(-.3, .3), i * .32, e.z + rnd(-.3, .3), rnd(.35, .6), { v: vec(V, rnd(-.6, .6), rnd(3, 8), rnd(-.6, .6)), t: -i * .012, life: .5 }); V.fx.dust(e.x, e.z, 10, 6, .32); V.fx.crack(e.x, e.z, 1.1); },
    dive(V, e) { const s = V.snd; if (s.ready()) s.tone(1500, 190, .20, .3, { type: 'triangle', dirty: false }); baa(s, .3, 620, 5); },
    slam(V, e) {
      const s = V.snd, c = paint(V); if (e.off) { V.tag({ x: e.x, y: 1.4, z: e.z }, e.id ? 'ลงผิดที่!' : 'เล็งเลยสนาม!', e.id ? 1 : 0); if (s.ready()) s.tone(900, 140, .7, .24, { type: 'triangle', at: .05, dirty: false }); return; }
      foomp(s, 3); baa(s, .4, 230, 16, .06); if (s.ready()) { s.tone(110, 30, .6, 1.1, {}); s.noise(1200, 90, .5, 1, { q: .4, wet: .4 }); } clop(s, .6); clop(s, .6, .09);
      V.hitAt.set(e.x, .6, e.z); V.lines(.55, 2.6); V.flash([[-1, 60], [1, 45]]); V.shake(1); if (!e.id) V.buzz([30, 30, 40]); for (const [S, l, t] of [[SLAM * 1.15, .5, 0], [SLAM * .8, .42, -.05], [SLAM * 1.5, .6, -.10]]) wave(V, e.x, .06, e.z, S, l, { t });
      V.fx.add({ k: 'ring_horns', p: vec(V, e.x, .045, e.z), mode: 'ground', w: 1.2, h: 1.2, w1: 2.3, h1: 2.3, life: 1.5, ca: c.h, cb: c.b, z: .6, s: 3 }); V.fx.add({ k: 'ring_horns', p: vec(V, e.x, 1.75, e.z), w: 1, h: 1, w1: 2.5, h1: 2.5, life: V.fx.style ? .36 : .55, ca: c.h, cb: c.b, z: 0, pull: -1.2, s: 1 });
      for (let i = 0; i < 16 * V.fx.q; i++) { const a = (V.fx.style ? i * 7 % 16 : i) / 16 * TAU + rnd(-.1, .1), r = SLAM * rnd(.78, 1); lick(V, e.x + Math.sin(a) * r, .28, e.z + Math.cos(a) * r, rnd(.34, .60), { v: vec(V, Math.sin(a) * 2.4, rnd(1, 2.4), Math.cos(a) * 2.4), life: rnd(.35, .6) }); } V.fx.dust(e.x, e.z, 14, 8, .4); V.fx.crack(e.x, e.z, 2.2);
    },
  },
  swing(V, e, m) {
    const s = V.snd; if (e.move === 'ring_k') { crackle(s, 2, .1); return true; } if (m.parry) { clop(s, .4); crackle(s, 4, .18); return true; }
    if (['ring_s', 'ring_b', 'ring_h'].includes(e.move)) { crackle(s, 6, .22); if (s.ready()) s.tone(180, 520, m.from / 60, .10, { type: 'sawtooth', dirty: false, a: .1 }); } else if (e.move === 'ring_u') { s.charge(); baa(s, .2, 340, 6, .1); } else if (e.move === 'ring_r') { if (s.ready()) s.noise(3000, 1300, .22, .4, { q: 3 }); clop(s, .3); clop(s, .3, .07); } else if (e.move === 'ring_d') { s.swing(2); for (let i = 0; i < 3; i++) clop(s, .28, i * .06); } else s.swing(m.lv > 1 ? 2 : 1); return true;
  },
  move(V, f, a, t, id) {
    const c = paint(V), { fx } = V, k = f.k, g = a.goat; if (!g) return; const wind = id === 'ring_s' && !k.go || id === 'ring_h' && !k.go || id === 'ring_b' && t < 17;
    if (wind && k.c <= 0 && t % 3 === 0) { const an = rnd(0, TAU), r = .55 + k.a * .15; fx.add({ k: 'ring_lick', p: vec(V, g.x + Math.sin(an) * r, g.y + rnd(-.2, .4), g.z + Math.cos(an) * r), v: vec(V, -Math.sin(an) * 3, 0, -Math.cos(an) * 3), w: .06, h: .13, w1: .02, h1: .05, rot: rnd(-1, 1), life: .18, s: rnd(0, 9), ca: c.m, cb: c.b, z: 5 }); }
    if ((id === 'ring_s' || id === 'ring_h') && k.go && k.lv > 1 && t - k.go < 20 && t % 2 === 0) { fx.dust(f.x, f.z, 1, 1.4, .16); if (t % 6 === 0) hoof(V, f.x + rnd(-.14, .14), f.z + rnd(-.14, .14), 0, .10, .8); }
    if (id === 'ring_b' && t >= 17 && t < 32) for (let i = 0; i < 2; i++) lick(V, f.x - Math.sin(f.face) * (.55 + i * .3), .9 + rnd(-.15, .15), f.z - Math.cos(f.face) * (.55 + i * .3), .34, { v: vec(V, -Math.sin(f.face) * 3, .6, -Math.cos(f.face) * 3), w: .2 });
    if (id === 'ring_d' && t > 7 && t < 18 && t % 2) lick(V, g.x, g.y, g.z, .32);
    if (id === 'ring_j' && !f.landed && t > 11) lick(V, f.x + rnd(-.15, .15), f.y + 1.1, f.z + rnd(-.15, .15), .44, { v: vec(V, 0, 2, 0) });
    if (id === 'ring_v') { // รอยกีบไฟไต่ขึ้นตามทางที่กระเด็น
      if (t === 1) baa(V.snd, .16, 300, 4); if (t < 9 && t % 3 === 0) clop(V.snd, .16 + t * .03); if (t < 9 && t % 2) lick(V, f.x + rnd(-.4, .4), f.y + .1, f.z + rnd(-.4, .4), .26);
      if (t > 9 && k.lv && t % 2 === 0) fx.add({ k: 'ring_hoof', p: vec(V, f.x + (t % 4 ? .24 : -.24), f.y - .05, f.z), w: .20, h: .20, rot: t % 4 ? -.25 : .25, life: .6, ca: c.m, cb: c.b, z: 2 });
    }
    if ((id === 'ring_v' || id === 'ring_r') && f.y > .1 && k.lv && t % 2) lick(V, f.x, f.y + .2, f.z, .3 + k.lv * .05, { v: vec(V, rnd(-.4, .4), -2, rnd(-.4, .4)), rot: Math.PI });
    if (id === 'ring_u') { if (t < UP && t % 3 === 0) { const an = t * .9, r = 1.5 - t * .035; lick(V, f.x + Math.sin(an) * r, .2, f.z + Math.cos(an) * r, .34 + t * .006); } if (t > UP && t < UP + 14) lick(V, f.x + rnd(-.1, .1), f.y, f.z + rnd(-.1, .1), .7, { v: vec(V, 0, -2, 0), rot: Math.PI }); if (t > UP + 14 && t < DOWN - 14 && t % 14 === 0) clop(V.snd, .16); if (t > DOWN - 12 && t < DOWN) for (let i = 0; i < 3; i++) lick(V, f.x + rnd(-.3, .3), f.y + 1 + i * .5, f.z + rnd(-.3, .3), .7, { v: vec(V, 0, 3, 0), life: .3 }); if (t > DOWN + 6 && t < DOWN + 26 && t % 5 === 0) { const an = rnd(0, TAU), r = rnd(1.5, 2.3); lick(V, f.x + Math.sin(an) * r, .2, f.z + Math.cos(an) * r, .3); } }
  },
  tick(V, f, a) {
    a.owner = f.id; const k = f.k, c = paint(V), g = a.goat, n = f.t; if (!g || f.out) return;
    if (SNEEZE[f.id] === 1) { SNEEZE[f.id] = 2; const x = Math.sin(f.face), z = Math.cos(f.face); BUTT[f.id] = .3; foomp(V.snd, 1); baa(V.snd, .26, 560, 6); burst(V, g.x, g.y, g.z, x, z, 1); V.fx.dust(f.x, f.z, 4, 3, .2); V.tag({ x: f.x, y: 1.9, z: f.z }, 'ฮัดแบ๊ะ!', f.id ? 0 : 1); }
    if (first(V.w, f.id)) for (const p of V.w.shots) { const lv = +p.move[6], s = lv * .1; if (p.move.startsWith('ring_f') && lv && V.w.tick % 2 === 0) lick(V, p.x - p.dx * .3 + rnd(-s, s), 1.05 + rnd(-.1, .1), p.z - p.dz * .3 + rnd(-s, s), .26 + lv * .09, { v: vec(V, -p.dx * 1.5, .7, -p.dz * 1.5) }); }
    if (f.st === 'atk' && f.move === 'ring_u' && n > UP && n < DOWN) return;
    const every = k.c > 0 ? 16 : [8, 5, 3][k.a]; if (V.w.tick % every === 0) { if (k.c > 0) V.fx.add({ k: 'ring_puff', p: vec(V, g.x, g.y + .12, g.z), v: vec(V, rnd(-.2, .2), .7, rnd(-.2, .2)), w: .04, h: .04, w1: .14, h1: .14, life: .55, ca: c.m, cb: c.b, z: 3 }); else lick(V, g.x + rnd(-.1, .1), g.y + .20 + k.a * .06, g.z + rnd(-.1, .1), .17 + k.a * .07); }
  },
  slam(V, e) { // ทิ้งตัวขวิด: วงไฟกับรอยเขาบนพื้น แทนลมหมุนของแกน
    const s = V.snd, c = paint(V); foomp(s, 2); clop(s, .5); clop(s, .4, .07); wave(V, e.x, .05, e.z, 1.9, .36); wave(V, e.x, .06, e.z, 1.2, .28, { t: -.04 }); V.fx.add({ k: 'ring_horns', p: vec(V, e.x, .045, e.z), mode: 'ground', w: .5, h: .5, w1: 1.15, h1: 1.15, life: .8, ca: c.h, cb: c.b, z: .6, s: 2 });
    for (let i = 0; i < 9 * V.fx.q; i++) { const a = (V.fx.style ? i * 3 + (i / 3 | 0) : i) / 9 * TAU + rnd(-.15, .15); lick(V, e.x + Math.sin(a) * 1.0, .2, e.z + Math.cos(a) * 1.0, rnd(.26, .42), { v: vec(V, Math.sin(a) * 2.4, rnd(.8, 1.8), Math.cos(a) * 2.4) }); } for (const x of [-.22, .22]) hoof(V, e.x + x, e.z, 0, .24, 1.6);
  },
  hit(V, e) { if (e.move?.startsWith('ring_f')) { burst(V, e.x, 1, e.z, 0, 0, +e.move[6]); wave(V, e.x, .05, e.z, .7 + e.move[6] * .35, .3); } clop(V.snd, .22 + e.lv * .1); if (e.lv > 1) baa(V.snd, .10 + e.lv * .03, 520, 3, .05); },
  hidden: f => f.st === 'atk' && f.move === 'ring_u' && f.t > UP + 13 && f.t < DOWN - 11,
  glow(G, f, t, time) { if (f.st === 'atk' && !f.k.go && ['ring_h', 'ring_u'].includes(f.move) && t < 90) G.set(MINT).multiplyScalar(.10 + .10 * f.k.a + .08 * Math.sin(time * 30)); },
  pips: f => f.k ? loud(f.k) : 1,

  /* ---------- ไฟที่วิ่งอยู่ เครื่องหมายว่าจะโดนถีบไปตรงไหน และเงาตอนตกจากฟ้า ---------- */
  field({ T, i, scene, cam, shared, add, PLAIN }) {
    const bd = new Build(); goat(bd, T, 0); const geo = bd.done();
    const VS = `attribute vec3 color, sn; uniform float uOut, uTime, uWob; uniform vec2 uRes; varying vec3 vN, vC, vW; void main(){ vC = color; vec3 q = position; float bk = max(0., -q.z - .05); q.xy += vec2(sin(uTime * 26. + q.z * 14.), cos(uTime * 21. + q.z * 11.)) * bk * uWob; vec4 w = modelMatrix * vec4(q, 1.); vN = normalize(mat3(modelMatrix) * normal); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;
      #ifdef OUTLINE
      vec2 d = (projectionMatrix * viewMatrix * vec4(normalize(mat3(modelMatrix) * sn + 1e-6), 0.)).xy; gl_Position.xy += normalize(d + 1e-5) * uOut / uRes * 2. * min(gl_Position.w, 7.5);
      #endif
    }`, FS = `precision highp float; uniform float uInk, uTime; varying vec3 vN, vC, vW; ${SHADE}
      void main(){
        #ifdef OUTLINE
        gl_FragColor = vec4(uInk > .5 ? vec3(1.) : uInk < -.5 ? vec3(0.) : vec3(.16, .05, .11), 1.); return;
        #endif
        vec3 N = normalize(vN), V = normalize(cameraPosition - vW); float d = dot(N, ${LIGHT}), rim = 1. - max(dot(N, V), 0.); if (abs(uInk) > .5) { gl_FragColor = vec4(inkBody(vC, d, rim), 1.); return; }
        gl_FragColor = vec4(toon(vC, max(d, .30), 0., vW.y), 1.); }`;
    const head = () => { const u = { ...shared, uWob: { value: .5 } }; return [[{ OUTLINE: 1 }, T.BackSide], [{}, T.DoubleSide]].map(([def, side]) => { const m = new T.Mesh(geo, new T.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: u, defines: def, side })); m.frustumCulled = false; m.visible = false; scene.add(m); return m; }); };
    const heads = [head(), head(), head(), head()], big = head(); let toss = null; // หัวแพะที่งัดเราขึ้น: ค้างอยู่ตรงจุดงัดอีกครู่
    // แนวไฟข้างหน้า   uA: x ไกล y กว้าง z ขั้น
    const lane = add(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, .5), PLAIN, `varying vec2 vU; uniform vec3 uA; void main(){ if (abs(uInk) > .5) discard; float x = (vU.x - .5) * 2., y = (1. - vU.y) * uA.x, e = fwidth(x) * 1.4, tip = smoothstep(uA.x, uA.x - .8, y); float w = .70 + .30 * tip; float edge = smoothstep(.10 + e, .10, abs(abs(x) - w + .06)), tooth = step(abs(x), (w - .2) * (1. - fract(y * 1.25 - uTime * (2. + uA.z)))); float a = max(edge, tooth * .5) * step(y, uK * uA.x * 1.1) * step(abs(x), w); if (a < .04) discard; gl_FragColor = vec4(mix(vec3(.66, .07, .31), vec3(.54, 1., .78), max(tooth * (1. - edge), 0.)), a * .85); }`); lane.renderOrder = 1;
    // จุดที่เจ้าของจะไถลไปหยุด: ลูกศรถอยหลังกับรอยกีบ ถ้าเลยขอบขึ้นเครื่องหมายตกใจ   uA: x ไกล y อันตราย
    const back = add(new T.PlaneGeometry(.7, 1).rotateX(-Math.PI / 2).translate(0, 0, .5), PLAIN, `varying vec2 vU; uniform vec3 uA; void main(){ if (abs(uInk) > .5) discard; float x = (vU.x - .5) * .7, y = (1. - vU.y) * uA.x, h = fract(y * 2.2 - uTime * 3.), v = abs(abs(x) * .9 - (h - .35) * .5); float a = smoothstep(.075, .05, v) * step(abs(x), .24) * step(.35, y); if (a < .1) discard; vec3 c = mix(vec3(.965, .89, .74), vec3(.95, .10, .20), uA.y * step(.4, fract(uTime * ${LOOK ? '3.' : '5.'}))); gl_FragColor = vec4(c, .95); }`); back.renderOrder = 1;
    const spot = add(new T.PlaneGeometry(1.1, 1.1).rotateX(-Math.PI / 2), PLAIN, `varying vec2 vU; uniform vec3 uA; void main(){ if (abs(uInk) > .5) discard; vec2 p = (vU * 2. - 1.) * 1.1; float r = length(p), a, e = fwidth(r) * 1.5; vec2 q = vec2(abs(p.x) - .24, p.y); float hoof = length(q * vec2(1., .62) + vec2(q.y * .22, 0.)) - .27; float bang = min(max(abs(p.x) - .11 - .06 * p.y, abs(p.y - .2) - .42), length(p - vec2(0., -.5)) - .13); float d = uA.y > .5 ? bang : hoof; a = max(smoothstep(e, 0., d), smoothstep(.04 + e, .04, abs(r - .92))); if (a < .05) discard; vec3 c = uA.y > .5 ? mix(vec3(.95, .10, .20), vec3(1.), step(.5, fract(uTime * ${LOOK ? '3.' : '5.'}))) : vec3(.965, .89, .74); if (uA.y < .5 && d > -.05 && r < .8) c = vec3(.42, .23, .17); gl_FragColor = vec4(c, .95); }`); spot.renderOrder = 1;
    // เงาเขาแพะ: วงเท่าที่โดนจริง   uA: x คืบหน้า y ล็อกแล้ว z เลยขอบ
    const sky = add(new T.PlaneGeometry(SLAM * 2.5, SLAM * 2.5).rotateX(-Math.PI / 2), PLAIN, `varying vec2 vU; uniform vec3 uA; void main(){ if (abs(uInk) > .5) discard; vec2 P = (vU * 2. - 1.) * 1.25; float R = length(P), an = atan(P.y, P.x), e = fwidth(R) * 1.4; vec2 p = P / mix(.55, .92, uA.x); ${HORNS} float a = step(R, 1.) * (.30 + .28 * uA.x), rim = smoothstep(.035 + e, .035, abs(R - 1. + .035)), run = smoothstep(.02 + e, .02, abs(R - mix(1.22, 1., uA.x))) * step(.5, fract(an / 6.28318 * 16. + uTime)); vec3 c = vec3(.30, .05, .17); if (hd < 0.) { c = mix(vec3(.965, .89, .74), vec3(.54, 1., .78), uA.y * step(.5, fract(uTime * ${LOOK ? '3.' : '14.'}))); a = .92; if (hd > -.03) c = vec3(.30, .05, .17); } if (rim > .1) { c = mix(vec3(.54, 1., .78), vec3(1.), uA.y * step(.5, fract(uTime * ${LOOK ? '3.' : '14.'}))); a = max(a, rim); } if (run > a) { c = vec3(.66, .07, .31); a = run; } if (uA.z > .5) c = mix(c, vec3(.95, .10, .20), .6); if (a < .04) discard; gl_FragColor = vec4(c, a); }`); sky.renderOrder = 1;
    const all = [...heads.flat(), ...big, lane, back, spot, sky], hide = () => { for (const m of all) m.visible = false; }, z = new T.Vector3(), x = new T.Vector3(), y = new T.Vector3(), M = new T.Matrix4();
    const place = (H, px, py, pz, dx, dy, dz, s, st) => { z.set(dx, dy, dz).normalize(); if (Math.abs(dy) > .9) { x.set(0, 0, dy).addScaledVector(z, -z.z * dy).normalize(); } else x.set(0, 1, 0).cross(z).normalize(); y.crossVectors(z, x); M.makeBasis(x, y, z); for (const m of H) { m.visible = true; m.quaternion.setFromRotationMatrix(M); m.position.set(px, py, pz); m.scale.set(s, s, s * st); } };
    return {
      hide,
      update(f, seen, { time, w }) {
        hide(); const k = f.k, mv = f.st === 'atk' ? f.move : '';
        if (first(w, i)) w.shots.filter(p => p.move.startsWith('ring_f')).forEach((p, j) => { if (!heads[j]) return; const lv = +p.move[6], s = [.7, 1.25, 1.7, 2.4][lv] * Math.min(1, .55 + p.t * .09); place(heads[j], p.x, 1.02 + lv * .06 + Math.sin(p.t * .7) * .05, p.z, p.dx, .02, p.dz, s, 1.12); }); if (f.out) return;
        const wind = !k.go && (mv === 'ring_s' || mv === 'ring_h') || mv === 'ring_b' && f.t < 17; if (wind) {
          const lv = loud(k), away = mv === 'ring_b', a = away ? f.face + Math.PI : k.w, L = FARS[lv] + .5, u = clamp(f.t / 15, 0, 1), s = away ? 3.6 + lv * .6 : slide(lv), bx = f.x - Math.sin(a) * s, bz = f.z - Math.cos(a) * s, bad = eyes.rad(w, bx, bz) > w.R && (lv > 1) ? 1 : 0;
          lane.visible = true; lane.position.set(f.x, .038 + i * .003, f.z); lane.rotation.y = a; lane.scale.set(WIDE[lv] * 2.6, 1, L); lane.u.uA.value.set(L, 0, lv); lane.u.uK.value = u;
          if (lv > 0) { if (s > .9) { back.visible = true; back.position.set(f.x, .042 + i * .003, f.z); back.rotation.y = a + Math.PI; back.scale.set(1, 1, s); back.u.uA.value.set(s, bad, 0); } spot.visible = lv > 1 || away; const [px, pz] = bad ? eyes.inside(w, bx, bz, .1) : [bx, bz]; spot.position.set(px, .05 + i * .003, pz); // เลยขอบ: ปักเตือนไว้ตรงขอบให้เห็นในจอ
            spot.scale.setScalar(.6 + lv * .1); spot.u.uA.value.set(0, bad, 0); }
        }
        if (mv === 'ring_v') toss = { at: w.tick, t: f.t, x: seen.x, y: seen.y, z: seen.z, a: f.face, lv: f.t < 9 ? loud(k) : k.lv, ...(f.t > 9 && toss && w.tick >= toss.at ? { x: toss.x, y: toss.y, z: toss.z } : {}) };
        if (toss) { const t = toss.t + w.tick - toss.at; if (w.tick < toss.at || t > 27 || (mv && mv !== 'ring_v')) toss = null; else { // มุดออกจากใต้เท้า ก้มหัว แล้วเหวี่ยงขึ้น   เลเวล 0 = ส่ายหน้าไม่ยอม
          const no = !toss.lv, u = clamp(t / 6, 0, 1), up = t < 9 ? -.45 * u : clamp((t - 9) / 3, 0, 1) * 1.6 - .45, an = toss.a + (no && t > 8 ? Math.sin(t * 1.1) * .5 : 0), s = (no ? .95 : 1.45 + toss.lv * .30) * (.25 + .75 * u) * (1 - clamp((t - 19) / 8, 0, 1) ** 2), P = no ? -.2 : Math.min(1.15, up);
          place(big, toss.x, toss.y + (t < 9 ? .10 : .10 + (no ? 0 : .42 * clamp((t - 9) / 3, 0, 1) - .03 * Math.max(0, t - 14))), toss.z, Math.sin(an) * Math.cos(P), Math.sin(P), Math.cos(an) * Math.cos(P), s, 1.05); } }
        if (mv === 'ring_u' && f.t >= UP && f.t < DOWN) { sky.visible = true; sky.position.set(k.tx, .046 + i * .003, k.tz); const u = clamp((f.t - UP) / (DOWN - UP), 0, 1); sky.u.uA.value.set(u, f.t >= DOWN - LOCK ? 1 : 0, eyes.rad(w, k.tx, k.tz) > w.R ? 1 : 0); if (f.t > DOWN - 12) place(big, seen.x, seen.y + .35, seen.z, 0, -1, .12, 3.4, 1.15); else if (f.t < UP + 14) place(big, seen.x, seen.y + 1.9, seen.z, 0, 1, .15, 2.4, 1.2); }
        else if (mv === 'ring_u' && f.t >= DOWN && f.t < DOWN + 5) place(big, f.x, .75, f.z, 0, -1, .12, 2.8 - (f.t - DOWN) * .4, .6);
      },
    };
  },
  photo: {
    atk: [1.5, { 0: 'atk', 8: 'atk', 19: 'atk' }, [5, 14, 32, 40]], skill: [4.2, { 0: 'skill' }, [12, 18, 26, 34]], hold: [5.4, { 0: 'skill+hold' }, [12, 20, 26, 38]], dash: [4.5, { 0: 'run', 22: 'run,atk' }, [26, 32, 38, 46]], rskill: [4.6, { 0: 'run', 18: 'run,skill' }, [30, 37, 44, 52]],
    jatk: [1.6, { 0: 'jump', 8: 'atk' }, [16, 21, 28, 40]], jskill: [1.4, { 0: 'jump', 8: 'skill' }, [14, 19, 22, 32]], gatk: [1.5, { 2: 'guard,atk' }, [6, 13, 21, 28], 'atk'], gskill: [3, { 2: 'guard,skill' }, [10, 18, 26, 40]], ult: [3.6, { 0: 'ult' }, [22, 34, 92, 104]],
  },
};
