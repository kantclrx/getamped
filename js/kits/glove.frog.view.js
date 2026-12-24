// ร่างใหม่ของนวมสลับร่าง: "กบกินเดือน"  นวมสองข้างตื่นเป็นกบคู่ ตัวฟ้าเป็นฝ่ายกลืน ตัวส้มเป็นฝ่ายคาย
// มุก = สลับที่ไม่ใช่เวทมนตร์ แต่โดนกบกลืนตรงนี้แล้วคายตรงโน้น   ลูกวาร์ป = พระจันทร์ที่มันแอบกัดไปแล้วคำหนึ่ง
// ที่ยังเหมือนเดิมให้คู่ต่อสู้รู้ว่าเป็นนวม: ถือสองมือ ข้างในปากเป็นมิติม่วง ตราบนหัว เส้นโยง ขนาดลูก ความสูง วงบนพื้น และจังหวะทุกท่า
// ร่างที่ตัดทิ้ง: 1) จอมโจรไพ่ กำปั้นยังเป็นกำปั้น ไพ่แบนๆ ก็คือเศษแก้วเดิม = แค่เปลี่ยนสี   2) มือยักษ์ลอยต่อยแทน บังคู่ต่อสู้ และเหมือนของคนอื่น
// กติกาอยู่ใน moves.js sim.js ไม่รู้จักไฟล์นี้
import { eyes } from '../maps.js'; import { span } from '../ground.view.js';
import { LIGHT, shared as S_ } from '../look.js'; import { LOOK as NEW } from '../style.js';
const AZURE = '#19a9f5', TANG = '#ff8a1c', MOON = '#fff3c0', INKB = '#10204f', BELLY = '#ffe7b4', LICK = '#ff4f7b', WARP = '#7a35f0', WATER = '#58d6ff', TAU = 6.283;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a), ease = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); }, lerp = (a, b, u) => a + (b - a) * u, hump = u => u <= 0 || u >= 1 ? 0 : Math.sin(u * Math.PI);
const SEAT = [], fresh = () => ({ a: null, sky: 0, night: 0, chew: [-99, -99], jaw: 0, eat: null, hot: {}, link: null }), seat = i => SEAT[i] ||= fresh();
const FRAME = { t: 0, by: null }; // impact frame แบบของร่างนี้: วงน้ำ
const crowd = w => w.f.length > 2, star = (w, i) => !crowd(w) || i === 0, near = (w, i) => !crowd(w) || i === 0 || !w.f[0].out && w.f[i].tg === 0;
const good = (id, yes = true) => (id ? !yes : yes) ? 1 : 0; // สีป้าย: ดีกับเราไหม

/* ---------- กบหนึ่งตัวสวมทับกำปั้น   +y = ทางที่ชก  -z = บนหัว   ขากรรไกรบนเป็นกระดูกแยก อ้าหุบได้ ---------- */
const HINGE = [0, -.045, -.005];
function frog(b, { T }, hand, head, skin, back) {
  const ball = new T.SphereGeometry(1, 10, 6), dot = new T.SphereGeometry(1, 7, 5); // ชิ้นเล็กใช้ลูกหยาบ มองไม่ออกและเบากว่ามาก
  const low = (g, c, at, scale, rot) => b.add(g, c, { bone: hand, at, scale, rot }), up = (g, c, at, scale, rot) => b.add(g, c, { bone: head, at: at.map((v, i) => v - HINGE[i]), scale, rot });
  const half = new T.SphereGeometry(1, 14, 5, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(-Math.PI / 2), disc = new T.CircleGeometry(1, 14); // โดมหันไปทาง -z
  // ล่าง: คางกับพุงสีครีม ลิ้น ขาหน้าห้อยเกาะข้อมือ
  low(half, BELLY, [0, .105, 0], [.196, .185, -.135]); low(disc, '#c02a62', [0, .105, -.002], [.186, .175, 1], [Math.PI, 0, 0]);
  low(ball, LICK, [0, .150, -.018], [.088, .125, .026]); low(new T.TorusGeometry(1, .085, 3, 14), skin, [0, .105, .004], [.192, .182, .20]);
  for (const s of [-1, 1]) { low(dot, skin, [s * .175, -.02, .055], [.050, .085, .05], [0, 0, s * .5]); for (const q of [-1, 0, 1]) low(dot, back, [s * (.215 + Math.abs(q) * -.012), -.085, .055 + q * .036], [.024, .034, .020]); }
  // บน: หัวแบนกว้าง ตาโปนสองลูก ลายจุด
  up(half, skin, [0, .100, -.004], [.206, .196, .125]); up(disc, '#8f1c58', [0, .100, -.005], [.190, .180, 1]);
  for (const s of [-1, 1]) {
    up(ball, skin, [s * .112, .055, -.128], [.082, .080, .076]); up(ball, '#fffbe2', [s * .124, .068, -.150], [.066, .066, .064]); up(dot, INKB, [s * .142, .098, -.182], [.040, .036, .026]); up(dot, '#ffffff', [s * .128, .116, -.200], [.013, .013, .011]);
    up(dot, back, [s * .110, .205, -.064], [.034, .030, .020]); up(dot, INKB, [s * .030, .272, -.052], [.010, .010, .010]);
  }
  up(dot, back, [0, .130, -.120], [.040, .052, .014]); up(dot, back, [.055, .010, -.090], [.038, .036, .028]); up(dot, back, [-.060, .005, -.085], [.032, .032, .028]);
}

/* ---------- ปากของกบสองตัว: [อ้าขวา อ้าซ้าย พองขวา พองซ้าย] ตามจังหวะท่า ---------- */
const SNAP = (t, from, to = from + 3) => t < from ? .35 + .65 * ease(t / from) : t < to ? 0 : .08;
const MOUTH = {
  g1: t => [.1, SNAP(t, 5), 0, 0], g2: t => [SNAP(t, 6), .1, 0, 0], g3: t => [.1, t < 9 ? .3 + t * .07 : t < 17 ? .75 : 0, 0, t < 8 ? t / 10 : 0],
  gs: t => t < 24 ? [.08 + .06 * Math.sin(t * 1.4), .1, t / 24, 0] : [t < 37 ? 1 : 0, .1, 0, 0], gh: t => [t < 21 ? .8 : 0, .1, t > 22 ? .8 : 0, 0],
  gb: t => t < 22 ? [.04, t < 9 ? .5 : .15, t / 22, 0] : [t < 31 ? 1.1 : .12, t > 30 ? .4 : .2, 0, 0], gx: t => t < 5 ? [1.1, 1.1, 0, 0] : [0, 0, 1 - t / 18, 1 - t / 18],
  gr: t => t < 9 ? [0, 0, t / 9, t / 9] : t < 25 ? [.9, .9, 0, 0] : [0, 0, .7, .7], gj: t => t < 7 ? [0, .1, ease(t / 6), .2] : [t < 13 ? 1.15 : .3, .4, 0, 0], gk: t => t < 4 ? [1.1, 1.1, 0, 0] : [0, 0, 1 - t / 14, 1 - t / 14],
  gp: t => t < 17 ? [0, 0, 0, ease(t / 3)] : [.3, .3, 0, 0], gq: t => t < 15 ? [0, 0, ease(t / 3), ease(t / 3)] : [.4, .4, 0, 0], gp2: t => t < 5 ? [0, 0, 1 - t / 5, 0] : [t < 14 ? 1 : .1, .1, 0, 0], gq2: t => t < 8 ? [0, 0, .8, .8] : t < 18 ? [1.1, 1.1, 0, 0] : [0, 0, 0, 0],
  gu: t => t < 26 ? [.05, .05, ease(t / 22), ease(t / 22)] : [1.15, 1.15, 0, 0], dash: t => [SNAP(t, 10, 14), .5, 0, 0], kick: t => [.5 + .4 * Math.sin(t * .8), t < 9 ? .55 : .06, 0, ease(t / 5) * (.92 + .08 * Math.sin(t * 1.1))],
};
const LIFE = { // นอกจากตอนออกท่า: กบมีชีวิตของมันเอง
  idle(t, time) { const u = time % 3.1 / 3.1, s = Math.floor(time / 3.1) % 2, p = hump(u * 2.4), o = u > .42 && u < .62 ? .34 * Math.abs(Math.sin((u - .42) * 31)) : .03; return s ? [o, .03, p * .75, 0] : [.03, o, 0, p * .75]; },
  run: (t, time) => [.12 + .2 * Math.abs(Math.sin(time * 9)), .12 + .2 * Math.abs(Math.cos(time * 9)), 0, 0], guard: () => [0, 0, .45, .45], hurt: () => [.75, .75, 0, 0], fall: (t, time) => [.8 + .3 * Math.sin(time * 26), .8 - .3 * Math.sin(time * 26), 0, 0],
  win: t => { const [a, b] = duet(t), eat = chomp(t); return eat > 0 ? [eat < 1 ? 1 : .28 + .10 * Math.sin(t * .5), .5 * Math.abs(Math.sin(t * .3)), 0, 0] : [.55 * a, .55 * b, a, b]; },
};
Object.assign(LIFE, { walk: LIFE.idle, air: LIFE.fall, stun: LIFE.fall, ledge: LIFE.fall, down: LIFE.hurt });
// ท่าชนะ: กบร้องคู่กันก่อน แล้วตัวฟ้าหันมางับหัวเจ้าของ
const duet = t => t > 47 ? [0, 0] : [hump(t % 24 / 12), hump((t % 24 - 12) / 12)], chomp = t => clamp((t - 50) / 12, 0, 1);

// หันหน้าไปหาคู่ต่อสู้แค่ไหน (0 = ตามแขน)
const LOOK = { gs: () => 1, gb: t => t < 20 ? .75 : .1, gq2: () => .9, gp2: () => .5, gp: () => .9, gq: () => 1, gh: t => t < 22 ? 1 : .6, g3: t => t < 9 ? .5 : 0, gj: t => t < 7 ? .55 : .9, gk: () => .3, gr: () => .3, gu: t => t < 26 ? .2 : .1, gx: () => .35, kick: () => .45 };

/* ---------- ท่าทาง: นั่งยองแบบกบ ออกหมัดทีไรโดนกบลากไปทั้งตัว ---------- */
const FLY = { r: [-.16, .26, -.52], l: [.13, .20, -.38], rp: 1.5, lp: 1.3 }, SQUAT = { r: [-.31, .09, -.04], l: [.31, .09, .06] };
const lungeR = { h: [0, .74, .22], hr: [.55, .45, 0], c: [.18, .40, 0], n: [-.62, -.75, 0], R: [.02, 1.26, 1.20], L: [.48, .84, -.20], ...FLY, rs: 1.5 }, lungeL = { h: [0, .72, .18], hr: [.48, -.5, 0], c: [.18, -.40, 0], n: [-.56, .85, 0], L: [-.02, 1.29, 1.12], R: [-.48, .86, -.20], ...FLY, ls: 1.45 };
const heave = { h: [-.03, .50, -.22], hr: [-.12, -.9, 0], c: [-.05, -.6, 0], n: [.12, 1.35, 0], R: [-.44, 1.22, -.60], L: [.10, 1.30, .66], r: [-.33, .09, -.38], l: [.27, .09, .30], rs: 1.75 };
const lash = { h: [0, .58, .30], hr: [.22, .55, 0], c: [.20, .50, 0], n: [-.30, -.95, 0], R: [.02, 1.22, .98], L: [.42, 1.34, -.30], r: [-.24, .12, -.46], l: [.24, .09, .52], rp: .9, rs: 1.95 };
const cheeks = { h: [0, .54, -.04], hr: [.05, 0, 0], c: [.12, 0, 0], n: [.05, 0, 0], R: [-.17, 1.24, .54], L: [.17, 1.24, .54], ...SQUAT };
const droop = { h: [0, .56, .08], hr: [.20, 0, 0], c: [.46, 0, 0], n: [.25, 0, 0], L: [.32, .66, .46], R: [-.32, .66, .46], ...SQUAT };
const poses = {
  bare: 1, // ของชิ้นนี้ไม่มีสถานะ f.k แต่ร่างนี้ปรับท่าตามเวลาเอง
  rest: { h: [0, .60, -.02], hr: [.04, -.18, 0], c: [.12, -.05, 0], n: [-.08, .22, 0], R: [-.25, 1.02, .64], L: [.23, 1.22, .60], r: [-.30, .09, -.10], l: [.29, .09, .16], rp: 0, lp: 0, rs: 1.2, ls: 1.2, W: [0, 1, 0] },
  guard: { h: [0, .50, -.06], hr: [.06, 0, 0], c: [.24, 0, 0], n: [.10, 0, 0], R: [-.15, 1.18, .42], L: [.15, 1.18, .42], ...SQUAT, rs: 1.2, ls: 1.2 },
  // เดินโยกเยก วิ่ง = กระโดดกบ ยืดทั้งตัวแล้วหดลงพื้น
  stride(out, s, c, run) {
    if (!run) { out[5] = s * .16; out[1] = .61 + Math.abs(c) * .03; out[18] -= .12; out[21] += .12; out.set([-.27, 1.03 + s * .07, .60, .25, 1.16 - s * .07, .58], 12); return; }
    const k = Math.abs(s), u = k * k; out[0] = 0; out[1] = .50 + u * .34; out[2] = .04; out[3] = .30 + u * .55; out[4] = out[5] = 0; out[6] = .22 - u * .1; out[7] = 0; out[9] = -.40 - u * .35; out[10] = 0;
    out.set([-.22, .74 + u * .50, .40 + u * .34, .22, .78 + u * .50, .40 + u * .34, -.27, .09 + u * .34, .16 - u * .70, .27, .09 + u * .30, .20 - u * .66], 12); out[24] = out[25] = u * 1.4;
  },
  adjust(out, f, t, time) {
    if (f.st === 'idle') { const u = time % 3.1 / 3.1, s = Math.floor(time / 3.1) % 2 ? 12 : 15, p = hump(u * 2.4); out[s + 1] += p * .07; out[s] += (s === 12 ? .07 : -.07) * p; out[10] += (s === 12 ? -.25 : .25) * p; } // ตัวที่จะร้องชูคอขึ้น เจ้าของหันไปมอง
    if (f.st === 'win') {
      const [a, b] = duet(t), k = chomp(t), w = Math.sin(t * .5) * k; out.set([0, .56, 0, 0, 0, 0, -.10, 0, 0, -.12, (a - b) * .5, 0, -.42, 1.22 + a * .46, .26, .42, 1.22 + b * .46, .26, -.31, .09, 0, .31, .09, .04, 0, 0], 0); out[26] = 1.15 + a * .2; out[27] = 1.15 + b * .2; out[1] += (a + b) * .16;
      if (k > 0) { const e = ease(k); out[1] = .60 + Math.abs(w) * .06; out[5] = w * .10; out[9] = .15 * e; out[11] = w * .22; out.set([lerp(-.42, -.05, e), lerp(1.22, 1.70, e) + hump(k) * .35, lerp(.26, -.06, e)], 12); out[26] = lerp(1.15, 1.9, e); out.set([.52, 1.20 + Math.sin(t * .9) * .20, .20 + Math.cos(t * .9) * .14], 15); out[21] = .31; out[22] = .09 + Math.max(0, w) * .25; }
    }
  },
  moves: {
    g1: [[2, { h: [0, .56, -.06], hr: [0, .25, 0], c: [.10, .2, 0], n: [0, -.4, 0], L: [.30, 1.10, .02], R: [-.24, 1.08, .42], ls: 1.2 }, 'out'], [4, lungeL, 'in'], [8, { ...lungeL, L: [-.02, 1.27, 1.03], ls: 1.2 }, 'out']],
    g2: [[2, { h: [0, .56, -.02], hr: [0, -.6, 0], c: [.05, -.35, 0], n: [0, .95, 0], R: [-.34, 1.06, -.04], L: [.22, 1.20, .42] }, 'out'], [5, lungeR, 'in'], [10, { ...lungeR, R: [.02, 1.24, 1.10], rs: 1.25 }, 'out']],
    // ย่อต่ำ แล้วดีดตัวเลียขึ้นตั้งแต่คางถึงหัว
    g3: [[4, { h: [.02, .44, .0], hr: [.15, .5, 0], c: [.25, .45, 0], n: [-.25, -.85, 0], L: [.42, .56, .12], R: [-.20, 1.10, .34], ...SQUAT, ls: 1.2 }, 'out'], [8, { h: [0, .70, .18], hr: [.02, -.6, 0], c: [.0, -.6, 0], n: [-.12, 1.1, 0], L: [-.06, 1.10, .84], R: [-.44, .96, -.10], r: [-.20, .10, -.30], l: [.18, .14, .26], ls: 1.7 }, 'in'], [15, { h: [0, .92, .16], hr: [-.18, -.7, 0], c: [-.24, -.6, 0], n: [-.35, 1.2, 0], L: [-.02, 1.78, .66], R: [-.48, .92, -.16], r: [-.14, .32, -.22], l: [.14, .40, .10], rp: 1.2, lp: .9, ls: 1.45 }, 'out']],
    // กบฟ้าพองจนเจ้าของต้องยันไว้ แล้วแลบลิ้นฟาด
    gs: [[8, heave, 'out'], [24, { ...heave, h: [-.03, .46, -.26], R: [-.46, 1.30, -.62], rs: 2.2 }, 'io'], [27, lash, 'in'], [38, { ...lash, h: [0, .62, .16], R: [-.04, 1.18, .74], rs: 1.4 }, 'out']],
    // เจ้าของเขย่ากบให้คายพระจันทร์ เสร็จแล้วกบส้มตบหลังให้
    gb: [[9, { h: [0, .62, -.04], hr: [.05, -.2, 0], c: [.15, -.1, 0], n: [.25, .25, 0], R: [-.15, 1.18, .50], L: [.18, 1.12, .44], ...SQUAT, rs: 1.45 }, 'out'], [19, { h: [0, .66, -.16], hr: [-.18, -.35, 0], c: [-.30, -.2, 0], n: [-.30, .5, 0], R: [-.30, 1.74, -.24], L: [.02, 1.50, .16], r: [-.28, .09, -.26], l: [.26, .09, .26], rs: 2.0 }, 'io'], [24, { h: [0, .44, .20], hr: [.60, .1, 0], c: [.45, .1, 0], n: [-.85, -.2, 0], R: [-.06, .74, .86], L: [.44, 1.24, -.10], r: [-.32, .09, -.48], l: [.26, .09, .40], rs: 1.75 }, 'in'], [33, { h: [0, .54, .08], hr: [.25, .2, 0], c: [.30, .2, 0], n: [-.10, -.3, 0], R: [-.16, .92, .60], L: [.02, 1.18, .38], ...SQUAT, rs: 1.25 }, 'out']],
    gx: [[3, { h: [0, .42, 0], hr: [.2, 0, 0], c: [.5, 0, 0], n: [.2, 0, 0], R: [-.12, 1.00, .42], L: [.12, 1.00, .42], ...SQUAT }, 'out'], [8, { h: [0, .92, 0], hr: [-.1, 0, 0], c: [-.25, 0, 0], n: [-.2, 0, 0], R: [-.58, 1.66, .16], L: [.58, 1.66, .16], r: [-.42, .36, .0], l: [.42, .36, .0], rp: .8, lp: .8, rs: 1.35, ls: 1.35 }, 'in']],
    gh: [[10, { h: [0, .58, .02], hr: [0, .2, 0], c: [.05, .3, 0], n: [-.05, -.5, 0], R: [-.08, 1.34, .82], L: [.36, 1.04, .10], ...SQUAT, rs: 1.4 }, 'out'], [19, { h: [0, .54, .06], hr: [.1, .3, 0], c: [.10, .35, 0], n: [-.05, -.6, 0], R: [-.02, 1.38, .92], L: [.36, 1.04, .10], ...SQUAT, rs: 1.75 }, 'io'], [22, { h: [0, .50, -.24], hr: [-.25, -.6, 0], c: [-.20, -.5, 0], n: [.05, 1.1, 0], R: [-.44, .92, -.34], L: [.30, 1.24, .46], r: [-.30, .09, -.42], l: [.24, .12, .34], lp: -.4, rs: 1.8 }, 'in'], [30, { h: [0, .52, -.18], hr: [-.18, -.5, 0], c: [-.15, -.4, 0], n: [.05, .9, 0], R: [-.42, .98, -.24], L: [.30, 1.22, .44], r: [-.30, .09, -.40], l: [.24, .09, .32], rs: 1.5 }, 'out']],
    // กระโจนกบ: พุ่งขนานพื้นทั้งตัว
    gr: [[8, { h: [0, .34, -.10], hr: [.45, 0, 0], c: [.45, 0, 0], n: [-.80, 0, 0], R: [-.26, .30, .34], L: [.26, .30, .34], r: [-.36, .09, -.14], l: [.36, .09, -.10], rs: 1.3, ls: 1.3 }, 'out'], [12, { h: [0, .72, .20], hr: [1.25, 0, 0], c: [.12, 0, 0], n: [-1.05, 0, 0], R: [-.16, 1.02, 1.06], L: [.16, 1.02, 1.06], r: [-.18, .62, -.72], l: [.18, .56, -.70], rp: 1.6, lp: 1.6, rs: 1.45, ls: 1.45 }, 'in'], [24, { h: [0, .42, .02], hr: [.35, 0, 0], c: [.30, 0, 0], n: [-.55, 0, 0], R: [-.30, .46, .44], L: [.30, .46, .44], ...SQUAT, rs: 1.3, ls: 1.3 }, 'out']],
    // กอดกบที่พองไว้กับพุง แล้วกบคายตัวปลอมแรงจนเจ้าของกระเด็นถอยหลัง
    gj: [[5, { h: [0, .84, -.02], hr: [.55, 0, 0], c: [.85, 0, 0], n: [.35, .25, 0], R: [-.03, 1.06, .52], L: [.20, .90, .50], r: [-.22, .62, .20], l: [.22, .62, .20], rp: .6, lp: .6, rs: 1.85, ls: 1.1 }, 'out'], [8, { h: [0, .90, -.10], hr: [-.75, 0, 0], c: [-.15, 0, 0], n: [.35, 0, 0], R: [-.06, 1.34, .92], L: [.56, 1.62, -.06], r: [-.30, .72, .66], l: [.30, .66, .62], rp: -.6, lp: -.6, rs: 2.1, ls: 1.4 }, 'in'], [15, { h: [0, .90, -.04], hr: [-.35, 0, 0], c: [-.10, 0, 0], n: [.10, 0, 0], R: [-.40, 1.42, .50], L: [.52, 1.52, .16], r: [-.34, .46, .34], l: [.34, .42, .26], rp: -.2, lp: -.2, rs: 1.4, ls: 1.3 }, 'out']],
    // กบสองตัวงับหัวเจ้าของคนละข้าง แล้วคายโผล่อีกที่
    gk: [[3, { h: [0, .46, 0], hr: [.15, 0, 0], c: [.55, 0, 0], n: [.35, 0, 0], R: [-.15, 1.46, .22], L: [.15, 1.46, .22], ...SQUAT, rs: 1.7, ls: 1.7 }, 'out'], [7, { h: [0, .78, 0], hr: [-.1, .45, 0], c: [-.3, .3, 0], n: [-.3, -.4, 0], R: [-.70, 1.40, .10], L: [.34, 1.86, .10], r: [-.40, .30, .10], l: [.18, .09, -.02], rp: .7, rs: 1.4, ls: 1.5 }, 'in']],
    gp: [[3, { h: [0, .56, .04], hr: [0, -.6, 0], c: [.10, -.3, 0], n: [0, .8, 0], L: [-.04, 1.34, .72], R: [-.34, .96, .04], ...SQUAT, ls: 1.45 }, 'out'], [16, { h: [0, .56, .04], hr: [0, -.65, 0], c: [.10, -.35, 0], n: [0, .85, 0], L: [.02, 1.32, .74], R: [-.34, .96, .04], ...SQUAT, ls: 1.4 }, 'io'], [26, droop, 'io']],
    gq: [[3, { ...cheeks, rs: 1.45, ls: 1.45 }, 'out'], [14, { ...cheeks, h: [0, .52, -.06], rs: 1.55, ls: 1.55 }, 'io'], [28, droop, 'io']],
    gp2: [[2, { h: [0, .46, -.02], hr: [0, -.7, 0], c: [.15, -.5, 0], n: [0, 1.1, 0], R: [-.42, .78, -.20], L: [.24, 1.24, .32], ...SQUAT, rs: 1.4 }, 'out'], [5, { ...lungeR, h: [0, .88, .24], hr: [.20, .5, 0], R: [.02, 1.42, 1.28], rs: 2.0 }, 'in'], [13, { ...lungeR, h: [0, .96, .22], hr: [.05, .5, 0], R: [.02, 1.62, 1.05], rs: 1.5 }, 'out']],
    // สองตัวงับพร้อมกัน
    gq2: [[4, { h: [0, .52, -.20], hr: [-.20, 0, 0], c: [-.40, 0, 0], n: [.20, 0, 0], R: [-.40, 1.72, -.36], L: [.40, 1.72, -.36], r: [-.28, .09, -.36], l: [.26, .12, .32], rs: 1.7, ls: 1.7 }, 'out'], [8, { h: [0, .60, .42], hr: [.55, 0, 0], c: [.25, 0, 0], n: [-.70, 0, 0], R: [-.24, 1.20, 1.44], L: [.24, 1.20, 1.44], ...FLY, rs: 2.05, ls: 2.05 }, 'in'], [18, { h: [0, .56, .38], hr: [.45, 0, 0], c: [.25, 0, 0], n: [-.60, 0, 0], R: [-.20, 1.10, 1.24], L: [.20, 1.10, 1.24], r: [-.26, .09, -.40], l: [.24, .09, .52], rs: 1.5, ls: 1.5 }, 'out']],
    gu: [[8, { h: [0, .36, .02], hr: [.35, 0, 0], c: [.35, 0, 0], n: [-.60, 0, 0], R: [-.34, .30, .52], L: [.34, .30, .52], ...SQUAT, rs: 1.3, ls: 1.3 }, 'out'], [22, { h: [0, .32, 0], hr: [.35, 0, 0], c: [.40, 0, 0], n: [-.75, 0, 0], R: [-.36, .32, .50], L: [.36, .32, .50], ...SQUAT, rs: 1.8, ls: 1.8 }, 'io'], [26, { h: [0, 1.02, .04], hr: [-.12, 0, 0], c: [-.35, 0, 0], n: [-.35, 0, 0], R: [-.66, 1.92, .22], L: [.66, 1.92, .22], r: [-.40, .52, -.06], l: [.40, .52, -.02], rp: .9, lp: .9, rs: 2.0, ls: 2.0 }, 'in'], [40, { h: [0, .60, .02], hr: [-.05, 0, 0], c: [-.22, 0, 0], n: [-.25, 0, 0], R: [-.62, 1.66, .22], L: [.62, 1.66, .22], ...SQUAT, rs: 1.5, ls: 1.5 }, 'out']],
    // กบฟ้าเห็นของกิน พุ่งไปเลย เจ้าของเกาะอยู่ข้างหลัง
    dash: [[3, { h: [0, .50, -.10], hr: [.20, -.5, 0], c: [.20, -.4, 0], n: [-.2, .9, 0], R: [-.36, .98, -.16], L: [-.04, 1.06, .10], ...SQUAT, rs: 1.3 }, 'out'], [7, { h: [0, .80, .16], hr: [1.15, .15, 0], c: [.15, .20, 0], n: [-1.0, -.3, 0], R: [.02, 1.18, 1.40], L: [.06, 1.04, .86], r: [-.16, .74, -.80], l: [.14, .58, -.74], rp: 1.6, lp: 1.6, rs: 1.75 }, 'in'], [18, { h: [0, .60, .24], hr: [.55, .2, 0], c: [.25, .3, 0], n: [-.6, -.4, 0], R: [.02, 1.10, 1.24], L: [.14, 1.0, .72], r: [-.26, .12, -.50], l: [.24, .09, .22], rp: 1.0, rs: 1.3 }, 'out']],
    // ไม่ถีบแล้ว: พองกบส้มเป็นลูกบอลเด้ง ขี่ทับลงไปทั้งตัว ขากางสองข้าง
    kick: [[3, { h: [0, .96, -.04], hr: [.10, 0, 0], c: [.30, 0, 0], n: [-.20, 0, 0], L: [.05, .92, .52], R: [-.30, 1.36, .30], r: [-.30, .56, .12], l: [.30, .56, .12], rp: .3, lp: .3, ls: 1.9 }, 'out'], [5, { h: [0, 1.00, .02], hr: [.42, 0, 0], c: [.38, 0, 0], n: [-.85, 0, 0], L: [.02, .52, .74], R: [-.10, .98, .62], r: [-.56, .60, .34], l: [.56, .60, .34], rp: -.5, lp: -.5, ls: 3.0, rs: 1.0 }, 'in'], [30, { h: [0, 1.04, 0], hr: [.30, 0, 0], c: [.30, 0, 0], n: [-.65, 0, 0], L: [.02, .52, .66], R: [-.52, 1.72, .10], r: [-.58, .68, .26], l: [.58, .68, .26], rp: -.4, lp: -.4, ls: 2.5, rs: 1.3 }, 'out']],
  },
};

/* ---------- รูปวาดเอฟเฟกต์: กลมและเปียกทั้งหมด ไม่มีเศษแหลมแบบร่างเดิม   vA = สีอ่อน  vB = สีเข้ม ---------- */
const PIT = `vec2 pg = p * 5.; float pw = noise(vec2(r * 5. - uTime * 2.4, abs(an) * 2. + s)); vec3 pit = mix(vec3(.08, .02, .18), vec3(.42, .12, .80), smoothstep(.35, .8, pw)); pit = mix(pit, vec3(1.), step(.88, hash2(floor(pg) + floor(s))) * smoothstep(.4, .1, length(fract(pg) - .5)));`;
const particles = {
  // ปากกบมองตรงๆ อ้าแล้วงับ: ใช้แทนรอยแยกมิติ   ข้างในคือมิติม่วงอันเดิม
  frog_gulp: `float o = smoothstep(0., .22, t) * smoothstep(.74, .56, t), sq = 1. + .16 * smoothstep(.60, .72, t) * smoothstep(1., .75, t); vec2 q = p / vec2(.96 * sq, .96 / sq); q *= 1. + .9 * smoothstep(.84, 1., t); float ys = .30 + .30 * o, hd = length((q + vec2(0., .10)) / vec2(.92, ys + .14)) - 1., ey = length(vec2(abs(q.x) - .48, q.y - ys * .95)) - .27, d = min(hd * .5, ey); a = sm(d);
    c = d > -.055 ? ink : vA; if (q.y < -.10 && hd > -.42 && c == vA) c = vec3(1., .92, .72); float w = length(vec2(abs(q.x) - .50, q.y - ys * 1.02)); if (w < .185) c = vec3(1., 1., .90); if (w < .185 && abs(q.y - ys * 1.02) < .055 + .02 * o) c = ink; float m = length((q + vec2(0., .14)) / vec2(.74, .035 + .52 * o)) - 1.; if (m < 0.) { ${PIT} c = pit; if (length((q + vec2(0., .14 + .42 * o)) / vec2(.40, .20 * o + .001)) < 1.) c = vec3(1., .31, .48); } if (abs(m) * (.05 + .5 * o) < .035) c = ink;`,
  // หัวกบด้านข้าง งับไปทาง +x
  frog_chomp: `float g = .62 * (1. - smoothstep(.0, .30, t)) + .02, z = smoothstep(1., .72, t); vec2 q = p / max(z, .01); float d = length(q / vec2(.94, .60)) - 1.; d *= .6; float ey = length(q - vec2(-.02, .54)) - .25; d = min(d, ey); float mo = abs(q.y + .04) - (q.x + .42) * g; d = max(d, -mo * .8 * step(-.42, q.x) - 9. * step(q.x, -.42)); a = sm(d) * step(t, .97); c = q.y < -.04 ? vec3(1., .91, .70) : vA; vec2 e = q - vec2(.05, .57); if (length(e) < .165) c = vec3(1., 1., .90); if (length(e - vec2(.05, 0.)) < .085) c = ink; if (length(q - vec2(-.45, .16)) < .11 || length(q - vec2(-.22, .32)) < .07) c = vB; if (d > -.055) c = ink;`,
  // น้ำแตกเป็นมงกุฎ ปลายเป็นหยดกลม
  frog_splat: `if (r < .99) { float n = 9., q = (an / 6.28318 + .5) * n + hash(s), i = floor(q), f = fract(q) - .5, h = hash(i + floor(s * 3.)), R = .16 + .42 * sqrt(t), w = .30 * (1. - t) + .02, sp = sqrt(max(0., 1. - f * f * 6.2)) * (.10 + .26 * h) * (1. - .5 * t), d = max(r - R - sp, R - w - r), L = R + .22 + .22 * h; d = min(d, length(vec2(r - min(L, .90), f * 6.28318 / n * r)) - (.045 + .05 * h) * smoothstep(1., .5, t)); a = sm(d) * step(t, .98); c = d > -.030 ? vB : r > R + sp - .09 ? vec3(1.) : vA; }`,
  // วงน้ำซ้อนกัน
  frog_ripple: `if (r < .97) { vec3 u = clamp(vec3(1.25 * t, 1.25 * t - .16, 1.25 * t - .32), 0., 1.), e = abs(vec3(r + .012 * sin(an * 7. + s)) - .22 - .72 * u) - (.058 - .052 * u) * step(.001, u); float d = min(e.x, min(e.y, e.z)); a = sm(d) * smoothstep(1., .6, t); c = d < -.012 ? vA : vB; }`,
  // พระจันทร์ข้างแรม ค่อยๆ หายไป = ทางที่ลูกผ่าน
  frog_tad: `float w_ = .20 * sin(p.x * 6. + t * 46. + s * 6.) * smoothstep(.35, -.9, p.x), d = min(length((p - vec2(.46, 0.)) / vec2(1.05, .9)) - .42, max(abs(p.y - w_) - .17 * smoothstep(-1., .3, p.x), max(p.x - .3, -p.x - .98))); a = sm(d); c = d > -.07 ? vA : vB; if (length(p - vec2(.60, .14)) < .11) c = vec3(1.);`,
  frog_phase: `float sh = length(p - vec2(1.9 * (1. - t) - .05, 0.)) - .90, d = max(r - .88, -sh); a = sm(d) * step(t, .94); c = d > -.13 ? vB : vA;`,
  frog_drop: `vec2 q = p; float w = .62 * sqrt(max(0., 1. - q.y * q.y)) * (1. - .55 * q.y), d = abs(q.x) - w; a = sm(d) * step(abs(q.y), .99); c = d > -.14 ? vB : mix(vA, vec3(1.), step(length(q - vec2(-.18, -.30)), .16));`,
  // เสียงร้อง: โค้งสามเส้นออกไปทาง +x
  frog_croak: `float d = 9.; for (float i = 0.; i < 3.; i += 1.) { float R = .24 + i * .26 + t * .14; d = min(d, abs(r - R) - .055 * step(i * .16, t)); } d = max(d, abs(an) - .62); a = sm(d) * smoothstep(1., .7, t); c = d > -.025 ? vB : vA;`,
  frog_shoe: `float d = min(length((p - vec2(.18, -.30)) / vec2(.78, .34)) - 1., length((p - vec2(-.34, .10)) / vec2(.36, .62)) - 1.) * .4; float so = max(abs(p.y + .60) - .13, abs(p.x - .16) - .82); a = sm(min(d, so)); c = so < 0. ? vec3(1.) : p.y > .45 ? ink : vA; if (min(d, so) > -.05) c = ink;`,
};

/* ---------- เสียง: อ๊บ กลืน คาย ลิ้นตวัด น้ำจ๋อม ---------- */
// เสียงอ๊บ = พัลส์รัวๆ   ใช้ตัวกำเนิดเสียงสองตัวแล้วตั้งเวลาพัลส์ไว้ล่วงหน้า ไม่สร้างใหม่ทุกพัลส์ (ท่าของกบร้องแทบทุกท่า)
const oob = (s, f = 150, v = .3, n = 6, at = 0, up = 1.35) => { if (!s.ready()) return; const c = s.ctx, t0 = c.currentTime + at, vol = s.vol ?? 1, o = c.createOscillator(), g = c.createGain(), w = c.createGain(), b = c.createBufferSource(), q = c.createBiquadFilter(), h = c.createGain(); o.type = 'square'; b.buffer = s.nb; b.loop = true; q.type = 'bandpass'; q.Q.value = 3; w.gain.value = .15;
  const beat = (a, t, peak, rise, d) => { const P = Math.max(peak * vol, .0002); a.setValueAtTime(.0001, t); a.exponentialRampToValueAtTime(P, t + rise); a.exponentialRampToValueAtTime(P * (.0001 / P) ** Math.min(1, (.0265 - rise) / d), t + .0265); };
  for (let i = 0; i < n; i++) { const u = i / Math.max(1, n - 1), k = f * (1 + (up - 1) * u), t = t0 + i * .027; o.frequency.setValueAtTime(k, t); o.frequency.exponentialRampToValueAtTime(k * .86, t + .0265); q.frequency.setValueAtTime(k * 6, t); q.frequency.exponentialRampToValueAtTime(k * 5, t + .024); beat(g.gain, t, v * (.55 + .45 * Math.sin((u * .8 + .15) * 3.14)), .003, .034); beat(h.gain, t, v * .5, .001, .024); } g.gain.linearRampToValueAtTime(0, t0 + n * .027 + .01); h.gain.linearRampToValueAtTime(0, t0 + n * .027 + .01);
  o.connect(g).connect(s.out); g.connect(w).connect(s.rev); b.connect(q).connect(h).connect(s.out); const end = t0 + n * .027 + .03; o.start(t0); o.stop(end); b.start(t0, Math.random() * .5); b.stop(end); };
const gulp = (s, v = .5, at = 0, k = 1) => { if (!s.ready()) return; s.tone(420 * k, 95 * k, .11, v, { at, dirty: false, a: .01 }); s.tone(110 * k, 330 * k, .08, v * .8, { at: at + .11, dirty: false, a: .01 }); s.noise(700 * k, 240 * k, .10, v * .5, { at, q: 2 }); };
const plop = (s, v = .3, k = 1, at = 0) => { if (!s.ready()) return; s.tone(360 * k, 1250 * k, .075, v, { at, dirty: false, a: .004, wet: .35 }); };
const slap = (s, v = .5, k = 1) => { if (!s.ready()) return; s.noise(3400 * k, 900 * k, .045, v, { q: .6, wet: .2 }); s.tone(820 * k, 170 * k, .06, v * .8, { type: 'triangle' }); s.noise(620, 260, .09, v * .5, { at: .015, q: 1.5 }); };
const boing = (s, v = .3, k = 1, at = 0) => { if (!s.ready()) return; for (let i = 0; i < 5; i++) { const f = (i % 2 ? 250 : 165) * k * (1 + i * .10); s.tone(f, f * (i % 2 ? .66 : 1.6), .060, v * (1 - i * .16), { at: at + i * .055, type: 'triangle', dirty: false, a: .006 }); } };
const splash = (s, v = .5) => { if (!s.ready()) return; s.noise(900, 260, .30, v, { type: 'lowpass', wet: .4 }); s.noise(3800, 1400, .22, v * .5, { q: .5, at: .02, a: .02, wet: .5 }); for (let i = 0; i < 4; i++) plop(s, v * .22, rnd(.8, 1.7), .08 + i * .05); };
const thump = (s, v = .8) => { if (!s.ready()) return; s.tone(96, 34, .5, v, { wet: .15 }); s.noise(260, 90, .3, v * .5, { type: 'lowpass', wet: .3 }); };
const lunar = (s, f = 294, v = .1, d = 1, at = 0) => { if (!s.ready()) return; for (const [m, g] of [[1, 1], [1.007, .8], [2.01, .35], [2.98, .16]]) s.tone(f * m, f * m * .985, d, v * g, { at, dirty: false, a: d * .25, wet: .9 }); };
const spit = (s, v = .4) => { if (!s.ready()) return; s.noise(1400, 5200, .07, v, { q: 1 }); s.tone(140, 520, .09, v, { type: 'triangle', dirty: false }); };

let tint = null; const paint = V => tint ||= Object.fromEntries(Object.entries({ a: AZURE, t: TANG, m: MOON, i: INKB, l: LICK, v: WARP, w: WATER, d: '#1580d8', W: '#ffffff', b: BELLY, deep: '#3d1590' }).map(([n, c]) => [n, new V.T.Color(c)]));
const vec = (V, x, y, z) => new V.T.Vector3(x, y, z);
const put = (V, k, x, y, z, w, w1, life, o = {}) => { const c = paint(V), h = o.tall || 1; V.fx.add({ k, p: vec(V, x, y, z), w, h: Math.abs(w) * h, w1, h1: Math.abs(w1) * h, life, s: rnd(0, 1), ca: c.m, cb: c.i, z: 4, ...o }); };
const drops = (V, x, y, z, n, sp = 1, dx = 0, dz = 0, o = {}) => { const c = paint(V); for (let i = 0; i < n * V.fx.q; i++) { const s = rnd(.05, .11); V.fx.add({ k: 'frog_drop', p: vec(V, x, y, z), v: vec(V, dx * rnd(1, 5) * sp + rnd(-2.6, 2.6) * sp, rnd(1.5, 5) * sp, dz * rnd(1, 5) * sp + rnd(-2.6, 2.6) * sp), g: 13, drag: .5, w: s, h: s * 1.35, w1: s * .8, h1: s, life: rnd(.4, .75), rot: rnd(-.5, .5), dr: rnd(-3, 3), s: rnd(0, 1), ca: i % 3 ? c.w : c.W, cb: c.d, z: 4, ...o }); } };
const ripple = (V, x, z, R, life = .5, o = {}) => { const c = paint(V); put(V, 'frog_ripple', x, .05, z, R, R, life, { mode: 'ground', ca: c.W, cb: c.d, z: 1, ...o }); };
const mouth = (V, x, y, z, S, body, life = .40, o = {}) => { const c = paint(V); put(V, 'frog_gulp', x, y, z, S, S, life * (V.fx.style ? .8 : 1), { keep: 1, ca: c[body], cb: c.i, z: 3, pull: -.5, ...o }); };
const splat = (V, x, y, z, S, life = .3, o = {}) => { const c = paint(V); put(V, 'frog_splat', x, y, z, S * .4, S, life, { ca: c.w, cb: c.d, z: 5, ...o }); };
const croak = (V, x, y, z, S, right = 1, o = {}) => { const c = paint(V); put(V, 'frog_croak', x, y, z, S, S * 1.25, .32, { rot: right > 0 ? 0 : Math.PI, ca: c.m, cb: c.i, z: 6, ...o }); };
const side = (V, dx, dz) => { const e = V.cam.matrixWorld.elements; return dx * e[0] + dz * e[2] >= 0 ? 1 : -1; }; // ชี้ไปทางขวาหรือซ้ายของจอ
const mouthAt = (a, hand) => { const m = a.m[hand].elements; return [m[12] + m[4] * .20, m[13] + m[5] * .20, m[14] + m[6] * .20]; };

export default {
  id: 'glove_frog', side: { kick: 'L' }, of: 'glove', name: 'กบกินเดือน', colors: [MOON, AZURE, TANG], dark: '#0f3f86', portrait: .62, poses, particles, zones: 1, trail: { width: .15, kind: 4 },
  limbs: { fist: '#a01c5a', fist2: '#a01c5a', cuff: INKB, small: .62, shoe: AZURE, sole: BELLY, shoe2: INKB },
  gear(b, K) {
    frog(b, K, 5, 15, AZURE, INKB); frog(b, K, 8, 16, TANG, '#7a1f1a');
    // ตีนกบ: พังผืดสามนิ้ว ข้างละสี
    const { T } = K, dot = new T.SphereGeometry(1, 7, 5), web = new T.Shape(); web.moveTo(-.07, 0); web.lineTo(-.19, .30); web.quadraticCurveTo(-.09, .24, 0, .36); web.quadraticCurveTo(.09, .24, .19, .30); web.lineTo(.07, 0); web.closePath(); const g = new T.ExtrudeGeometry(web, { depth: .035, bevelEnabled: false, curveSegments: 3 }).rotateX(Math.PI / 2);
    for (const [l, c] of [[11, AZURE], [14, TANG]]) { b.add(g, c, { bone: l, at: [0, -.030, .10] }); for (const [x, z] of [[-.19, .40], [0, .46], [.19, .40]]) b.add(dot, BELLY, { bone: l, at: [x, -.040, z], scale: [.034, .030, .038] }); }
    // พระจันทร์ซีกหลังหัวไหล่ = ชิ้นที่กัดไปแล้ว ห้อยเป็นเครื่องราง
    b.add(dot, MOON, { bone: 1, at: [.02, .37, .185], scale: [.050, .050, .022] }).add(dot, INKB, { bone: 1, at: [.045, .385, .196], scale: [.028, .028, .020] });
  },
  // อ้าหุบและพองแก้มของกบสองตัว
  wrists(a, M, T) {
    const q = a.frog ||= { o: [.5, .1], p: [0, 0], x: new T.Matrix4(), s: new T.Vector3() }, dt = a.dt || 0, k = q.live ? 1 - .50 ** (dt * 60) : 1, W = q.want || [.5, .1, 0, 0];
    // กบมองคู่ต่อสู้เสมอ ไม่ว่าแขนจะชี้ไปไหน ตอนง้างจึงยังเห็นหน้ากับปาก
    const v = q.v ||= [0, 1, 2, 3, 4].map(() => new T.Vector3()), F = v[0].set(Math.sin(a.face), .12, Math.cos(a.face)), look = q.look ?? .75; q.k = q.live ? (q.k ?? look) + (look - (q.k ?? look)) * (1 - .55 ** (dt * 60)) : look;
    for (const b of [5, 8]) { const m = M[b], y = v[1].setFromMatrixColumn(m, 1), sc = y.length(), at = v[2].setFromMatrixPosition(m); y.normalize().multiplyScalar(1.001 - q.k).addScaledVector(F, q.k); if (y.lengthSq() < .02) y.copy(F); y.normalize(); const z = v[3].set(0, -1, 0).addScaledVector(y, y.y); if (z.lengthSq() < .03) z.setFromMatrixColumn(m, 2); z.normalize(); const x = v[4].crossVectors(y, z); m.makeBasis(x.multiplyScalar(sc), y.multiplyScalar(sc), z.multiplyScalar(sc)).setPosition(at); }
    for (let i = 0; i < 2; i++) { q.o[i] += (W[i] - q.o[i]) * k; q.p[i] += (W[i + 2] - q.p[i]) * k; const g = 1 + q.p[i] * .16; M[15 + i].copy(M[i ? 8 : 5]).multiply(q.x.makeTranslation(...HINGE)).multiply(q.x.makeRotationX(-q.o[i] * 1.15)).multiply(q.x.makeScale(g, g, g)); }
  },
  // โดนแล้ว = โดนงับ น้ำแตกกระจาย ไม่ใช่ดาวกระแทก
  cel: { main: 'cel_web', a: MOON, b: '#1690e0', g: TANG, up: 1, trail: '#1690e0', wide: .45 }, // ลุคใหม่: รอยตีนกบแปะข้างหลังคนโดน
  note(fx, e, p) { const c = tint, r = this.tint; if (e.lv > 2 && !fx.soft) FRAME.t = .16; const s = .20; fx.put({ k: 'frog_tad', p, v: p.clone().set(e.dx * 2.2, 4, e.dz * 2.2), g: 11, drag: 1, w: s, h: s * .62, life: .30, rot: rnd(-.5, .5), dr: 7, s: rnd(0, 1), ca: c ? c.w : r[1], cb: c ? c.i : r[2], z: 5 }); }, // ลุคใหม่: ลูกอ๊อดกระเด็นหนึ่งตัว
  hitFx(fx, e, { p, d, S, lv, q }) {
    const c = tint; if (!c) return; const m = fx.cam.matrixWorld.elements, r = e.dx * m[0] + e.dz * m[2] >= 0 ? 1 : -1, up = e.react === 'launch', add = (k, w, w1, life, o) => fx.add({ k, p, w, h: Math.abs(w), w1, h1: Math.abs(w1), life, s: rnd(0, 1), ca: c.w, cb: c.d, z: 8, pull: .4, ...o }), body = ['g1', 'g3', 'kick'].includes(e.move) ? c.t : c.a;
    add('frog_splat', S * .5, S * (lv > 1 ? 1.2 : 1.05), .17 + lv * .04, { rot: rnd(0, 6), z: 7, pull: .3 });
    if (!['gs', 'gu'].includes(e.move)) { const B = S * (lv > 1 ? .60 : .66); add('frog_chomp', B * r, B * 1.1 * r, .17 + lv * .035, { rot: up ? r * .8 : e.move === 'kick' ? r * -.9 : r * rnd(-.15, .25), ca: body, cb: c.i, z: 9.2, pull: .6, p: p.clone().addScaledVector(d, -.12) }); if (e.move === 'gq2') add('frog_chomp', -B * r, -B * 1.1 * r, .28, { rot: 0, ca: c.t, cb: c.i, z: 9.1, pull: .6, p: p.clone().addScaledVector(d, .95) }); }
    add('cross', S * 1.4, S * 1.4, .09, { h: S * .6, h1: S * .6, rot: rnd(-.4, .4), ca: c.W, cb: c.m, z: 10, pull: .6 });
    fx.add({ k: 'frog_ripple', p, mode: 'face', w: S * .9, h: S * .9, w1: S * (1.1 + lv * .13), h1: S * (1.1 + lv * .13), life: .22 + lv * .04, s: rnd(0, 1), ca: c.W, cb: c.a, z: 6 });
    if (lv > 1) fx.add({ k: 'frog_ripple', p: p.clone().setY(.045), mode: 'ground', w: S, h: S, w1: S * (lv > 2 ? 2.1 : 1.4), h1: S * (lv > 2 ? 2.1 : 1.4), life: .36 + lv * .04, s: rnd(0, 1), ca: c.W, cb: c.d, z: 1 });
    if (lv > 2) { add('frog_splat', S * .7, S * 1.55, .28, { t: -.05, rot: rnd(0, 6), ca: c.m, cb: c.t, z: 6.4, pull: -.2 }); fx.dust(e.x, e.z, 6, 5.6, .28); if (!fx.soft) FRAME.t = .16; } else if (lv === 2) fx.dust(e.x, e.z, 3, 3, .24);
    for (let i = 0; i < (3 + lv * 6) * q; i++) { const s = rnd(.045, .10) * (1 + lv * .12), v = d.clone().multiplyScalar(rnd(1.5, 7) * (1 + lv * .18)); v.x += rnd(-2.6, 2.6); v.y += rnd(1, 5.5); v.z += rnd(-2.6, 2.6); fx.add({ k: 'frog_drop', p, v, g: 14, drag: .7, w: s, h: s * 1.4, w1: s * .8, h1: s, life: rnd(.4, .85), rot: rnd(-.6, .6), dr: rnd(-3, 3), s: rnd(0, 1), ca: i % 3 ? c.w : c.W, cb: c.d, z: 4 }); }
    for (let i = 0; i < (3 + lv * 4) * q; i++) { const v = d.clone().multiplyScalar(rnd(6, 12) * (1 + lv * .2)); v.x += rnd(-4, 4); v.y += rnd(-2, 5); v.z += rnd(-4, 4); fx.add({ k: 'streak', p, v, drag: 7, w: rnd(.18, .36) * (1 + lv * .2), h: rnd(.02, .036), life: rnd(.14, .28), mode: 'along', ca: c.W, cb: c.w, z: 7 }); }
    return true;
  },
  swing(V, e, m) {
    const s = V.snd, id = e.move, f = V.w.f[e.id];
    if (id === 'gs') { oob(s, 84, .17, 13, .02, 1.9); if (s.ready()) s.noise(300, 1500, .42, .10, { a: .3, q: 2 }); } else if (id === 'gb') { oob(s, 70, .15, 8, .02, 1.3); oob(s, 88, .17, 5, .27, 1.5); } else if (id === 'gu') { oob(s, 60, .20, 14, .0, 2.4); lunar(s, 98, .16, .7); }
    else if (m.parry) { if (s.ready()) s.tone(180, 420, .10, .22, { dirty: false, type: 'triangle' }); oob(s, m.heavy || id === 'gq' ? 120 : 190, .12, 3); }
    else if (id === 'gx' || id === 'gk') { gulp(s, .3); } else if (id === 'gj') { oob(s, 74, .18, 4, 0, 1.8); } else if (id === 'gh') { if (s.ready()) s.noise(900, 3600, .16, .2, { q: 2, a: .05 }); oob(s, 130, .12, 4); } else if (id === 'gr') { plop(s, .25, .7); if (s.ready()) s.noise(500, 1500, .2, .26, { q: 1, a: .08 }); }
    else { oob(s, id === 'g2' || id === 'dash' ? 170 : 230, .10, 2 + (m.lv > 1 ? 2 : 0), 0, 1.5); if (s.ready()) s.noise(520, 1700, .09, .16 + .06 * m.lv, { q: 1.1, a: .03 }); }
    return true;
  },
  hit(V, e) { const s = V.snd, k = 1 + Math.min(e.combo || 1, 6) * .07, l = ['g1', 'g3', 'kick'].includes(e.move); slap(s, .26 + e.lv * .10, 1.15 - e.lv * .1); oob(s, (l ? 235 : 165) * k / (1 + (e.lv - 1) * .18), .11 + e.lv * .03, 2 + e.lv, .02); if (e.move === 'g3') { plop(s, .22, 1.4, .10); V.tag({ x: e.x, y: 1.9, z: e.z }, 'โดนเลียแล้ว!', good(e.id)); } if (e.move === 'kick') { boing(s, .34, 1.15); V.acts[e.id].jolt(-6, 0); V.tag({ x: e.x, y: 1.9, z: e.z }, 'เด้งดึ๋ง!', good(e.id)); } if (e.move === 'gr') V.tag({ x: e.x, y: 1.8, z: e.z }, 'แผล็บ!', good(e.id)); if (e.lv > 2) thump(s, .5); if (e.lv > 3) lunar(s, 196, .10, 1.2, .1); seat(e.id).hot[e.to] = { at: V.w.tick, on: 1 }; },
  /* ---------- ตัวปลอมที่กบคายไว้: เจ้าของแบบน้ำทั้งตัว ข้างในมีลูกอ๊อดว่าย   ไกลๆ เหมือนตัวจริง ใกล้ๆ ผิดอยู่สองอย่าง: เด้งเป็นวุ้น และถือกบสลับมือ ---------- */
  doll(d, k, { M4, time, sag, born, b }) {
    const m = d.m, x = d.swap ||= new M4(); for (const [p, q] of [[5, 8], [15, 16]]) { x.copy(m[p]); m[p].copy(m[q]); m[q].copy(x); }
    if (d.frog) d.frog.want = LIFE.air(k.t, time + 2);
    const jig = Math.exp(-k.t / 9) * Math.cos(k.t * .75) * .30 + (b - .5) * .05, tall = (.30 + .70 * born) * (1 + jig) * (1 - sag * .72), fat = (1.05 - jig * .6) * (.45 + .55 * born) * (1 + sag * .55); // เกิดมาเด้งดึ๋ง ใกล้หมดเวลาละลายกองลงมา
    d.u.uGlow.value.set(WATER).multiplyScalar(.30 + .20 * b); return new M4().makeRotationZ(Math.sin(time * 2.6) * (k.used ? .03 : .07) + sag * .16 * Math.sin(time * 21)).multiply(new M4().makeScale(fat, tall, fat));
  },
  /* ---------- เหตุการณ์กลางที่ร่างเดิมวาดเป็นรอยแยกกับเศษแก้ว   คืน true = ร่างนี้วาดเองทั้งหมด ---------- */
  on: {
    rift(V, e) { mouth(V, e.x, .85, e.z, .82, 'a', .34, { z: 3, pull: -.3 }); gulp(V.snd, .34); return true; },
    swap(V, e, i) { const s = V.snd, S = clamp(Math.hypot(e.ax - e.bx, e.az - e.bz) * .42, .62, .92); mouth(V, e.ax, e.ay + 1, e.az, S, 'a', .42); mouth(V, e.bx, e.by + 1, e.bz, S, 't', .42); for (const [x, y, z] of [[e.ax, e.ay, e.az], [e.bx, e.by, e.bz]]) drops(V, x, y + 1, z, 5, .8); gulp(s, .55); spit(s, .34); oob(s, 150, .2, 4, .17, 1.6); seat(i).link = { t: 0, a: [e.ax, e.ay + 1, e.az], b: [e.bx, e.by + 1, e.bz] }; for (const a of V.acts) a.flash = Math.max(a.flash, .6); return true; },
    fizz(V, e) { mouth(V, e.x, 1.2, e.z, .42, 'a', .36); oob(V.snd, 190, .14, 4, 0, .5); return true; },
    parry(V, e) { drops(V, e.x, e.y, e.z, 9, 1.1); plop(V.snd, .3, 1.5); oob(V.snd, 260, .14, 3, .05); }, // วงกับเสียงสวนได้ยังเป็นของกลาง ทุกชิ้นต้องอ่านเหมือนกัน
    ballswap(V, e, i) { const s = V.snd, y = e.y + 1; mouth(V, e.x, y, e.z, .95, 'a', .42); mouth(V, e.x2, y, e.z2, 1.15, 't', .44); drops(V, e.x2, y, e.z2, 9, 1); ripple(V, e.x2, e.z2, 1.6, .45); seat(i).link = { t: 0, a: [e.x, y, e.z], b: [e.x2, y, e.z2] }; gulp(s, .6, 0, 1.15); spit(s, .4); lunar(s, 392, .09, .5, .1); oob(s, 180, .2, 3, .16, 1.7); V.acts[e.id].flash = Math.max(V.acts[e.id].flash, .6); if (e.oops) V.tag({ x: e.x2, y: 1.6, z: e.z2 }, 'จันทร์ตกเหวไปแล้ว!', 1); return true; },
    traded(V, e) { mouth(V, e.x, 1, e.z, 1.5, 't', .48); drops(V, e.x, 1, e.z, 12, 1.2); gulp(V.snd, .6, 0, .8); oob(V.snd, 120, .24, 6, .16, 2); V.shake(.5); if (e.save) { V.tag({ x: e.x, y: 2.1, z: e.z }, 'กลืนไปตกแทนที!', 1); V.buzz(60); } else if (e.oops) V.tag({ x: e.x, y: 1.6, z: e.z }, 'คายผิดที่!', 1); return true; },
    port(V, e, i) { const g = V.w.gates, q = seat(i); for (const [x, z] of [[e.x, e.z], [e.x2, e.z2]]) { drops(V, x, 1, z, 5, .9); if (g) for (const [n, p] of [g.a, g.b].entries()) if (Math.hypot(p[0] - x, p[1] - z) < 1.3) q.chew[n] = g.t; } gulp(V.snd, .42, 0, 1.1); spit(V.snd, .26); return true; },
    gates(V, e, i) { const s = V.snd, q = seat(i); q.chew = [-99, -99]; thump(s, .9); splash(s, .7); oob(s, 92, .30, 9, .02, 2.2); oob(s, 138, .22, 7, .24, 1.8); lunar(s, 147, .13, 1.6, .05); for (const p of [e.a, e.b]) { splat(V, p[0], .55, p[1], 1.0, .26, { pull: .5 }); ripple(V, p[0], p[1], 1.35, .34); drops(V, p[0], .3, p[1], 10, 1.3); } V.shake(.6); if (star(V.w, i)) { V.lines(1, 2); V.hitAt.set(e.a[0], 1.2, e.a[1]); FRAME.t = .16; V.flash([[-1, 60]]); } return true; },
    fake(V, e) { // กบไอเอาตัวปลอมออกมา   วงหุบขนาดเดียวกับร่างเดิม
      const s = V.snd, c = paint(V), y = e.y + .9, l = Math.hypot(e.dx, e.dz) || 1; splat(V, e.x, y, e.z, 1.1, .28, { z: 3, pull: -.4 }); V.fx.add({ k: 'frog_ripple', p: vec(V, e.x, y, e.z), w: 1.5, h: 1.5, w1: .5, h1: .5, life: .22, s: 0, ca: c.W, cb: c.v, z: 6 }); drops(V, e.x, y, e.z, 9, .9, -e.dx / l, -e.dz / l);
      for (let n = 0; n < 5; n++) drops(V, e.x + e.dx * .03 * n, e.y + .4, e.z + e.dz * .03 * n, 1, .3); oob(s, 92, .22, 5, 0, .7); spit(s, .5); plop(s, .3, .7, .10); s.tone?.(150, 420, .16, .16, { at: .12, dirty: false, a: .03 }); V.tip(e); return true; },
    fakeswap(V, e, i) { const s = V.snd, a = [e.x, e.y + 1, e.z], b = [e.x2, e.y2 + 1, e.z2]; mouth(V, ...a, .92, 'a', .40); mouth(V, ...b, 1.12, 't', .44); drops(V, ...a, 5, .8); drops(V, ...b, 8, 1); seat(i).link = { t: 0, a, b }; gulp(s, .55, 0, 1.1); spit(s, .4); oob(s, 170, .2, 4, .16, 1.7); V.acts[e.id].flash = 1; V.shake(.3); if (!e.id) V.buzz(25);
      if (e.save) { V.tag({ x: e.x2, y: e.y2 + 1.4, z: e.z2 }, 'ให้ตัวปลอมตกแทน!', 1); V.shake(.5); } else if (e.oops) V.tag({ x: e.x2, y: 1.6, z: e.z2 }, 'ตัวปลอมอยู่นอกขอบ!', 1); return true; },
    fakepop(V, e) { // แตกโพละ ลูกอ๊อดกระโดดใส่หน้าคนตี
      const s = V.snd, c = paint(V), y = e.y + .9, o = V.w.f[e.to], tad = (p, v, S, life, q = {}) => V.fx.add({ k: 'frog_tad', p, v, g: 11, w: S, h: S * .62, w1: S, h1: S * .62, life, rot: Math.atan2(v?.y || 0, (v?.x || .1) * side(V, 1, 0)), dr: rnd(-4, 4), s: rnd(0, 1), ca: c.w, cb: c.i, z: 9.4, pull: .5, ...q });
      splat(V, e.x, y, e.z, 1.35, .32, { z: 8, pull: .4 }); V.fx.add({ k: 'cross', p: vec(V, e.x, y, e.z), w: 1.7, h: .75, life: .09, ca: c.W, cb: c.w, z: 9, pull: .6 }); V.fx.add({ k: 'frog_ripple', p: vec(V, e.x, y, e.z), w: .8, h: .8, w1: 1.5, h1: 1.5, life: .34, s: rnd(0, 1), ca: c.W, cb: c.a, z: 7 }); drops(V, e.x, y, e.z, 16, 1.4);
      for (let n = 0; n < 11 * V.fx.q; n++) tad(vec(V, e.x + rnd(-.3, .3), y + rnd(-.5, .5), e.z), vec(V, rnd(-4, 4), rnd(2, 6), rnd(-3, 3)), rnd(.13, .20), rnd(.5, .85)); slap(s, .5, .9); splash(s, .5); s.pop?.();
      if (!o) return true; const h = [o.x, o.y + 1.55, o.z]; for (let n = 0; n < 4; n++) tad(vec(V, h[0] + rnd(-.16, .16), h[1] + rnd(-.13, .16), h[2]), vec(V, 0, -.15, 0), .32, .60 + n * .07, { g: .4, rot: n * 1.7, dr: n % 2 ? 3 : -3, z: 9.8, pull: .7 });
      splat(V, ...h, .72, .28, { z: 9.5, pull: .6 }); V.fx.add({ k: 'frog_ripple', p: vec(V, ...h), w: 1.3, h: 1.3, w1: .3, h1: .3, life: .24, s: 0, ca: c.W, cb: c.v, z: 9, pull: .6 }); V.acts[e.to].flash = 1; V.acts[e.to].jolt(-13, 8); V.shake(.3); V.hitAt.set(...h); if (!e.to) V.buzz([0, 30, 30, 20]); for (let n = 0; n < 4; n++) plop(s, .14, 1.3 + n * .22, .10 + n * .07); oob(s, 200, .2, 6, .14, 1.6);
      V.tag({ x: o.x, y: o.y + 1.5, z: o.z }, e.to ? 'ลูกอ๊อดเต็มหน้า!' : 'ตัวปลอม! ลูกอ๊อดเต็มหน้า', e.to ? 1 : 0); return true; },
    hungout(V, e) { // หมดเวลา: ละลายเป็นน้ำ ลูกอ๊อดหนีไป
      const s = V.snd, c = paint(V); splat(V, e.x, e.y + .35, e.z, .8, .26, { z: 4 }); drops(V, e.x, e.y + .3, e.z, 8, .6); for (let n = 0; n < 4 * V.fx.q; n++) V.fx.add({ k: 'frog_tad', p: vec(V, e.x, e.y + .4, e.z), v: vec(V, rnd(-2, 2), rnd(1, 3), rnd(-1, 1)), g: 10, w: .15, h: .09, w1: .15, h1: .09, life: .6, rot: rnd(0, 6), dr: 3, s: rnd(0, 1), ca: c.w, cb: c.i, z: 4 }); gulp(s, .25, 0, .8); plop(s, .16, .7, .1); oob(s, 130, .08, 4, .12, .5); return true; },
    shot(V, e) { const s = V.snd, c = paint(V), r = side(V, e.dx, e.dz); splat(V, e.x, .75, e.z, .85, .26, { rot: rnd(0, 6) }); drops(V, e.x, .8, e.z, 9, .9, e.dx * .8, e.dz * .8, { ca: c.w }); croak(V, e.x + e.dx * .2, 1.15, e.z + e.dz * .2, .7, r); oob(s, 105, .30, 5, 0, .7); spit(s, .5); lunar(s, 330, .10, .7, .04); V.shake(.2); return true; },
  },
  // ลูกวาร์ป: ตัวลูกอยู่ใน field   ที่นี่มีแค่รอยที่ทิ้งไว้ วงบนพื้นขนาดและจังหวะเดิม
  ball(V, s, r) {
    const c = paint(V), y = .62 + Math.abs(Math.sin(s.t * .16)) * .16, v = vec(V, s.dx, 0, s.dz).multiplyScalar(7.2);
    if (s.t % 4 === 0) V.fx.add({ keep: 1, k: 'ring', p: vec(V, s.x, .05, s.z), v, mode: 'ground', w: r * 2.2, h: r * 2.2, life: .1, ca: c.W, cb: c.v, z: 1 });
    if (s.t % 6 === 0) V.fx.add({ k: 'frog_phase', p: vec(V, s.x - s.dx * .35, y, s.z - s.dz * .35), w: r * 1.15, h: r * 1.15, w1: r * .62, h1: r * .62, life: V.fx.style ? .26 : .50, rot: rnd(-.4, .4), ca: c.m, cb: c.v, z: 3 });
    if (s.t % 4 === 1) drops(V, s.x - s.dx * .3, y, s.z - s.dz * .3, 1, .35, -s.dx, -s.dz);
    if (Math.abs(Math.sin(s.t * .16)) < .10 && s.t > 4) { ripple(V, s.x, s.z, .75, .35); plop(V.snd, .12, rnd(.8, 1.1)); }
  },
  move(V, f, a, t, id) {
    const x = Math.sin(f.face), z = Math.cos(f.face), c = paint(V), r = side(V, x, z);
    if (id === 'gs' && t === 27) { slap(V.snd, .5, .8); if (V.snd.ready()) V.snd.tone(240, 1300, .10, .16, { dirty: false }); }
    if (id === 'g3' && t === 8) slap(V.snd, .24, 1.4);
    if (id === 'gh' && t === 9) slap(V.snd, .3, 1.1);
    if (id === 'gr') { if (t === 11) { splat(V, f.x, .35, f.z, .65, .24); ripple(V, f.x, f.z, .8, .34); drops(V, f.x, .2, f.z, 6, 1, -x, -z); splash(V.snd, .3); } if (t > 12 && t < 25 && t % 4 === 0) { ripple(V, f.x, f.z, .5, .28); drops(V, f.x - x * .4, .5, f.z - z * .4, 2, .6, -x, -z); } if (t === 25) { splat(V, f.x, .06, f.z, .75, .26, { mode: 'ground', z: 1.4 }); plop(V.snd, .2, .9); } }
    if (id === 'dash' && t > 6 && t < 20 && t % 4 === 0) { ripple(V, f.x, f.z, .6, .34); drops(V, f.x - x * .4, .3, f.z - z * .4, 2, .6, -x, -z); }
    if (id === 'kick' && t === 5) { boing(V.snd, .22, .8); if (V.snd.ready()) V.snd.noise(900, 300, .08, .16, { q: 1.4 }); }
    if (id === 'gp' || id === 'gq') { if (t === 3) { const p = mouthAt(a, 8); put(V, 'frog_ripple', p[0], p[1], p[2], .3, id === 'gq' ? .95 : .7, .26, { ca: c.W, cb: id === 'gq' ? c.t : c.a, z: 6, pull: .4 }); } }
    if (id === 'gq2' && t === 8) { oob(V.snd, 100, .22, 5); croak(V, f.x + x * .9, 1.35, f.z + z * .9, .85, r); }
    if (id === 'gp2' && t === 5) croak(V, f.x + x * .8, 1.55, f.z + z * .8, .6, r, { rot: r > 0 ? .6 : Math.PI - .6 });
    if (id === 'gb' && t > 8 && t < 23 && t % 5 === 0) { const p = mouthAt(a, 5); drops(V, p[0], p[1], p[2], 2, .4); }
    if (id === 'gu' && t < 26 && t % 5 === 0) { if (t % 10 === 0) ripple(V, f.x, f.z, .9 + t * .03, .34); V.fx.add({ k: 'frog_drop', p: vec(V, f.x + rnd(-1.2, 1.2), .1, f.z + rnd(-1.2, 1.2)), v: vec(V, 0, rnd(2, 4), 0), g: -1, w: .06, h: .09, life: .5, ca: c.w, cb: c.d, z: 4 }); }
    if (id === 'gu' && t === 1) seat(f.id).sky = Math.max(seat(f.id).sky, .01);
  },
  tick(V, f, a) {
    const q = seat(f.id), w = V.w, n = w.tick, F = a.frog ||= { o: [.03, .03], p: [0, 0], x: new V.T.Matrix4(), s: vec(V, 0, 0, 0) }; q.a = a; F.live = 1; F.look = f.st === 'atk' ? LOOK[f.move]?.(f.t) ?? .35 : f.st === 'win' ? .5 * (1 - chomp(f.t)) : .8; const time = V.shared.uTime.value; F.want = f.st === 'atk' ? MOUTH[f.move]?.(f.t) || [.2, .2, 0, 0] : (LIFE[f.st] || LIFE.idle)(f.t, time + f.id * 1.3);
    if (f.fake?.t % 12 === 6) drops(V, f.fake.x + rnd(-.15, .15), f.fake.y + .12, f.fake.z, 1, .12);
    // เสียงของกบระหว่างรอ และตอนชนะ
    if (f.st === 'idle' && !crowd(w) && Math.floor((time + f.id * 1.3 - 1 / 60) / 3.1 - .45) !== Math.floor((time + f.id * 1.3) / 3.1 - .45)) oob(V.snd, Math.floor((time + f.id * 1.3) / 3.1) % 2 ? 125 : 185, .045, 5);
    if (f.st === 'win') { const u = f.t % 24; if (f.t < 47 && (u === 2 || u === 14)) { const L = u > 9, p = mouthAt(a, L ? 8 : 5); oob(V.snd, L ? 210 : 140, .22, 6, 0, 1.5); croak(V, p[0], p[1] + .2, p[2], .55, L ? 1 : -1, { rot: L ? .7 : 2.4, cb: paint(V)[L ? 't' : 'a'] }); } if (f.t === 61) { gulp(V.snd, .6, 0, .8); V.tag({ x: f.x, y: 2, z: f.z }, 'งับ!', 1); } if (f.t > 80 && f.t % 40 === 0) oob(V.snd, 90, .13, 5, 0, .8); }
    // เขาตกฉากเพราะเรา: กบยักษ์โผล่จากข้างล่างมางับ เรอ แล้วคายรองเท้า
    for (const o of w.f) if (o !== f) { const h = q.hot[o.id]; if (h?.on && n - h.at < 260 && o.st === 'fall' && o.y < -1) { h.on = 0; q.eat = { t: 0, id: o.id, x: o.x, z: o.z, y: o.y }; splash(V.snd, .4); oob(V.snd, 80, .2, 6, 0, 2); } if (h && !o.out && n % 60 === 0 && n - h.at > 260) h.on = 0; }
    const E = q.eat; if (E) { const T = E.t += 1, [hx, hz] = eyes.home(w, E.x, E.z), [X, Z] = eyes.rim(w, E.x, E.z, Math.min(Math.max(eyes.rad(w, E.x, E.z) - w.R, 1.2), 1.7)), c = paint(V); E.X = X; E.Z = Z; if (T === 13) { gulp(V.snd, .8, 0, .7); drops(V, X, .1, Z, 10, 1.1); V.shake(.25); V.tag({ x: X + hx, y: .9, z: Z + hz }, 'งั่ม!', good(f.id)); } if (T === 50) { oob(V.snd, 62, .34, 12, 0, .8); croak(V, X + hx * .3, .75, Z + hz * .3, 1, side(V, hx, hz)); V.tag({ x: X + hx, y: 1.1, z: Z + hz }, 'เอิ๊กกก', good(f.id)); V.fx.add({ k: 'frog_shoe', p: vec(V, X, .5, Z), v: vec(V, hx * 4.2, 6.2, hz * 4.2), g: 13, w: .26, h: .24, life: 1.6, dr: 7, s: 0, ca: c.l, cb: c.i, z: 8 }); plop(V.snd, .3, .8); } if (T > 84) q.eat = null; }
  },

  /* ---------- ของที่ต้องอยู่ต่อเนื่อง: พระจันทร์ที่กลิ้ง ลิ้น ตราบนหัว ถุงลม ประตูกบยักษ์ เดือนบนฟ้า และภาพแทรก ---------- */
  field({ T, i, scene, cam, shared, add, PLAIN }) {
    const me = SEAT[i] = Object.assign(fresh(), { a: SEAT[i]?.a });
    const PEN = `float E(vec2 p, vec2 r){ float a = length(p / r), b = length(p / (r * r)); return a * (a - 1.) / max(b, 1e-4); }
      void L(inout vec4 o, float d, vec3 c, float w){ float e = fwidth(d) + 1e-5; o = mix(o, vec4(.09, .05, .16, 1.), smoothstep(e, -e, d - w)); o = mix(o, vec4(c, 1.), smoothstep(e, -e, d)); }
      vec3 pit(vec2 p){ float r = length(p), k = r * 2.6 + uTime * .7, w = noise(mat2(cos(k), sin(k), -sin(k), cos(k)) * p / max(r, .02) * (1.1 + r) + vec2(r * 3. - uTime * 1.2, 7.)); vec3 c = mix(vec3(.08, .02, .18), vec3(.42, .12, .80), smoothstep(.35, .8, w) * (1. - r * .3)); vec2 s = p * 6. + vec2(uTime * .3, 0.); return mix(c, vec3(1.), step(.90, hash2(floor(s))) * smoothstep(.4, .1, length(fract(s) - .5))); }
      vec4 done(vec4 o){ if (abs(uInk) > .5) { float l = step(.55, dot(o.rgb, vec3(.35, .5, .15))); o.rgb = vec3(uInk > 0. ? 1. - l : l); } return o; }`;
    // กบยักษ์มองตรง  p หน่วยเมตร จุดกลางปาก   uA: x อ้า  y แก้มป่อง  z ตามองข้าง
    const BIG = `uniform vec3 uA, uB; vec4 big(vec2 p){ float o = uA.x, b = uA.y, ax = abs(p.x), sg = p.x < 0. ? -1. : 1.; vec4 c = vec4(0.); vec3 sk = uC, bl = vec3(1., .91, .70), dk = uB; float top = .50 + .62 * o + .14 * b, W = 1.08 + .20 * b;
      if (p.y > top - .55) { L(c, length(vec2(ax - .62, p.y - top + .04)) - .40, sk, .035); }
      float hd = E(p - vec2(0., -.10 + .02 * b), vec2(W, top + .10)); L(c, hd, p.y < -.12 - .25 * o ? bl : sk, .035);
      if (hd < 0.) { if (p.y > .1) { L(c, min(E(p - vec2(-.74, .30 * top), vec2(.13, .16)), E(p - vec2(.80, .46 * top), vec2(.10, .12))), dk, 0.); L(c, length(vec2(ax - .10, p.y - top * .70)) - .028, dk, 0.); }
        vec2 m = p - vec2(0., -.20); float lip = E(m, vec2(.88 + .05 * b, .035 + .84 * o)); L(c, lip - .05, sk * .72, 0.); if (lip < 0.) { c.rgb = pit(m); float tg = E(m - vec2(0., -.72 * o), vec2(.52, .30 * o + .001)); if (o > .2 && tg < .03) L(c, max(tg, lip), m.x < 0. ? vec3(1., .31, .48) : vec3(.93, .22, .42), .02); if (lip > -.035) c.rgb = vec3(.09, .05, .16); } }
      if (p.y > top - .42 && ax < 1.1) { vec2 e = vec2(p.x - sg * .62, p.y - top - .02); float bk = step(.965, fract(uTime * .31)); L(c, length(e) - .30, vec3(1., 1., .90), .022); vec2 u = (e - vec2(uA.z * .10, -.02)); L(c, E(u, vec2(.17, bk > .5 ? .02 : .085)), dk * .5, 0.); L(c, length(u - vec2(-.06, .035)) - .03, vec3(1.), 0.); }
      if (p.y < -.70) { vec2 h = vec2(ax - .84, p.y + 1.06 + .10 * o); L(c, E(h, vec2(.26, .22)), sk, .03); for (float k = -1.; k < 2.; k += 1.) L(c, length(h - vec2(k * .17, -.17 + abs(k) * .05)) - .085, bl, .022); }
      return c; }`;
    const giant = body => { const m = add(new T.PlaneGeometry(2.7, 3.0), PLAIN, `varying vec2 vU; ${PEN}${BIG} void main(){ vec2 p = (vU - .5) * vec2(2.7, 3.0); vec4 o = big(p); if (o.a < .5) discard; gl_FragColor = done(o); }`); m.u.uC.value.set(body); m.u.uB.value.set(...body === AZURE ? [.06, .13, .31] : [.48, .12, .10]); return m; };
    const gate = [giant(AZURE), giant(TANG)], maw = giant(AZURE); maw.renderOrder = 5;
    // พระจันทร์ที่โดนกัด: ลายหมุนตามที่กลิ้ง แต่แสงไม่หมุน
    const moon = () => { const m = add(new T.PlaneGeometry(2, 2), PLAIN, `varying vec2 vU; uniform vec3 uA; ${PEN} void main(){ vec2 p = vU * 2. - 1.; float cs = cos(uA.x), sn = sin(uA.x); vec2 q = mat2(cs, sn, -sn, cs) * p; float d = length(p) - .86, b = min(length(q - vec2(.78, .30)) - .25, min(length(q - vec2(.62, .60)) - .22, length(q - vec2(.88, -.02)) - .20)); d = max(d, -b); if (d > .075) discard; vec4 o = vec4(.24, .08, .56, 1.);
      if (d < .02) o.rgb = vec3(1.); if (d < -.045) { o.rgb = dot(p, vec2(.55, .80)) > -.30 ? vec3(1., .953, .753) : vec3(.98, .84, .52); float k = min(min(length(q - vec2(-.45, .36)) - .17, length(q - vec2(-.10, -.52)) - .20), length(q - vec2(.10, .56)) - .10); if (k < 0.) o.rgb = vec3(.93, .76, .40);
        vec2 e = vec2(abs(q.x + .08) - .24, q.y + .02); if (abs(length(e) - .11) < .030 && e.y < 0.) o.rgb = vec3(.24, .12, .36); if (length(q - vec2(-.08, -.22)) < .065) o.rgb = vec3(.24, .12, .36); }
      gl_FragColor = done(o); }`); m.renderOrder = 6; return m; };
    const moons = [moon()], balls = new Map();
    // ลิ้น: แถบเนื้อหนา ปลายเป็นก้อน   uA ปาก  uB ปลาย  uC.x = หย่อนลงกี่เมตร
    const strip = new T.PlaneGeometry(1, 1, 20, 1), tongue = o => { const m = add(strip, `uniform vec3 uA, uB, uC; uniform float uK, uTime; varying vec2 vU; varying float vL; void main(){ vU = uv; float x = uv.x; vec3 d = uB - uA; vL = length(d); vec3 p = mix(uA, uB, x); p.y -= uC.x * 4. * x * (1. - x); vec3 t = normalize(d + 1e-4 + vec3(0., -uC.x * 4. * (1. - 2. * x), 0.)), s = normalize(cross(t, normalize(cameraPosition - p))); p += s * sin(x * 9. - uTime * 22.) * .035 * uC.y * x; float e = min(1., (1. - x) * vL / (uK * 1.7)); p += s * position.y * 2. * uK * (.55 + .75 * smoothstep(1.6, 0., (1. - x) * vL / uK) ) * sqrt(max(.02, 1. - (1. - e) * (1. - e))); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
      `varying vec2 vU; varying float vL; void main(){ if (uC.z > .5 && fract(uTime * ${NEW ? '3.' : '8.'}) < .4) discard; float y = abs(vU.y - .5) * 2.; vec3 c = y > .74 ? vec3(.30, .05, .20) : vec3(1., .31, .48); if (y < .30 && y > .12 && vU.y > .5) c = vec3(1., .72, .80); if (uC.y < .5 && uK < .08) c = mix(c, vec3(1.), step(fract(vU.x * vL * 2.2 - uTime * 3.), .22) * step(y, .74)); if (abs(uInk) > .5) c = y > .74 ? vec3(uInk > 0. ? 0. : 1.) : vec3(.95, .08, .16); gl_FragColor = vec4(c, 1.); }`, o); return m; };
    const lick = tongue(), link = tongue({ depthTest: false }), leash = []; link.renderOrder = 7;
    // ตราบนหัว: พระจันทร์ข้างแรมเท่ากับเวลาที่เหลือ
    const marks = [], mark = () => { const m = add(new T.PlaneGeometry(.66, .66), PLAIN, `varying vec2 vU; ${PEN} void main(){ if (abs(uInk) > .5) discard; vec2 p = (vU * 2. - 1.) * 1.04; float r = length(p); if (r > 1.) discard; float sh = length(p - vec2(2. * uK - .02, 0.)) - .84; vec3 c = r > .84 ? vec3(.30, .09, .66) : sh < 0. ? vec3(.16, .07, .32) : vec3(1., .95, .72); if (r > .93) c = vec3(1.); if (r < .84 && sh > 0. && length(p - vec2(-.42, .2)) < .13) c = vec3(.93, .76, .40); if (uK < .25 && fract(uTime * ${NEW ? '3.' : '8.'}) < .4 && r < .84) c = vec3(1., .31, .48); gl_FragColor = vec4(c, 1.); }`, { depthTest: false }); m.renderOrder = 8; return m; };
    // ลูกอ๊อดที่ว่ายอยู่ในตัวปลอม
    const pads = add(new T.PlaneGeometry(.66, .96), PLAIN, `varying vec2 vU; void main(){ if (abs(uInk) > .5) discard; vec2 p = (vU - .5) * vec2(.66, .96); float d = 9., eye = 9.; for (float i = 0.; i < 4.; i += 1.) { float k = uTime * (.9 + .23 * i) + i * 1.9, j = k * .8 + i; vec2 g = normalize(vec2(cos(k) * .19, -sin(j) * .23) + 1e-4), l = p - vec2(.19 * sin(k), .29 * cos(j)); l = vec2(dot(l, g), dot(l, vec2(-g.y, g.x))); float w = .022 * sin(l.x * 34. + uTime * 20.) * smoothstep(0., -.14, l.x); d = min(d, min(length(l) - .042, max(abs(l.y - w) - .017 * smoothstep(-.17, .0, l.x), max(l.x, -.16 - l.x)))); eye = min(eye, length(l - vec2(.014, .014)) - .012); }
      if (d > .010) discard; gl_FragColor = vec4(eye < 0. ? vec3(1.) : d > 0. ? vec3(.55, .90, 1.) : vec3(.06, .13, .31), 1.); }`); pads.renderOrder = 4;
    // ถุงลมใต้คาง: ฟองใสสีจันทร์
    const orb = new T.SphereGeometry(1, 16, 12), sac = body => { const m = add(orb, `varying vec3 vN, vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vN = normalize(mat3(modelMatrix) * normal); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`, `varying vec3 vN, vW; void main(){ vec3 N = normalize(vN), V = normalize(cameraPosition - vW); float r = 1. - max(dot(N, V), 0.), d = dot(N, ${LIGHT}); vec3 c = mix(vec3(1., .96, .80), uC, smoothstep(.25, .7, r)); if (d > .90) c = vec3(1.); if (r > .74) c = vec3(.09, .05, .16); if (abs(uInk) > .5) c = vec3(r > .74 ? uInk > 0. ? 0. : 1. : uInk > 0. ? 1. : 0.); gl_FragColor = vec4(c, r > .74 ? 1. : .62 + .3 * r); }`, { side: T.FrontSide }); m.u.uC.value.set(body); m.renderOrder = 5; return m; }, sacs = [sac('#6fd2ff'), sac('#ffb867')];
    // เดือนบนฟ้าตอนอัลติ: กบสองตัวแทะคนละข้าง จนมืด   uA: x แทะไปแค่ไหน  y มืดเต็มดวง
    const sky = add(new T.PlaneGeometry(2.6, 2.6), PLAIN, `varying vec2 vU; uniform vec3 uA; ${PEN} float bite(vec2 p, vec2 c){ return min(length(p - c) - .30, min(length(p - c - vec2(.05, .30)) - .22, length(p - c - vec2(.05, -.30)) - .22)); }
      void main(){ vec2 p = (vU - .5) * 2.6; float r = length(p); if (r > 1.28) discard; vec4 o = vec4(0.); float an = atan(p.y, p.x), cor = r - .80 - (.10 + .16 * noise(vec2(an * 4., uTime * .8))) * uA.y; if (uA.y > .02 && r > .78) { o = vec4(mix(vec3(.62, .32, 1.), vec3(1., .95, .72), step(cor + .09, 0.)), step(cor, 0.)); }
        float d = r - .80, e = 1.05 - .62 * uA.x; vec2 q = vec2(abs(p.x), p.y - (p.x > 0. ? .12 : -.12)); d = max(d, -bite(q, vec2(e, 0.))); if (uA.y < .98) L(o, d, r + p.x * .25 > .62 ? vec3(.98, .84, .52) : vec3(1., .953, .753), .03); if (d < -.03 && min(length(p - vec2(-.10, .38)) - .15, length(p - vec2(.12, -.30)) - .11) < 0.) o.rgb = vec3(.93, .76, .40); if (uA.y > .02 && r < .80 * uA.y) o = vec4(.10, .03, .24, 1.);
        if (o.a < .5) discard; gl_FragColor = done(o); }`); sky.renderOrder = -2;
    // ภาพแทรก: จอทั้งจอโดนงับ มองจากในปาก   สองแถบบนล่าง ตรงกลางเปิดไว้ให้เห็นคู่ต่อสู้เสมอ
    const band = new T.PlaneGeometry(2, 1, 1, 1), jaws = add(band, `varying vec2 vP; uniform vec3 uA; void main(){ vP = vec2(position.x, uv.y); gl_Position = vec4(position.x, uA.z * (1. - uv.y * .62 * uA.x), 0., 1.); }`, `varying vec2 vP; uniform vec3 uA; void main(){ if (abs(uInk) > .5) discard; float x = vP.x, y = vP.y, lip = .62 + .30 * x * x + ${NEW ? '0.' : '.02 * sin(uTime * 30.)'}, d = y - lip; if (d > 0.) discard; vec3 c = mix(vec3(.55, .07, .30), vec3(.93, .22, .42), smoothstep(.0, .5, y)); if (uA.z < 0. && y < .50 + .06 * cos(x * 3.) && abs(x) < .62) c = abs(x) < .02 ? vec3(.80, .14, .34) : vec3(1., .42, .56); if (uA.z > 0. && fract(y * 7. + x * x * 1.2) < .16 && y < .46) c *= .82; if (d > -.13) c = uC; if (d > -.10 && d < -.07) c = min(vec3(1.), uC * 1.35 + .08); if (d > -.025 || abs(d + .13) < .014) c = vec3(.09, .05, .16); gl_FragColor = vec4(c, 1.); }`, { depthTest: false }); jaws.renderOrder = 10; const jaw2 = new T.Mesh(band, jaws.material.clone()); jaw2.material.uniforms = { ...jaws.material.uniforms, uA: { value: new T.Vector3() }, uC: { value: new T.Color(TANG) } }; jaw2.frustumCulled = false; jaw2.visible = false; jaw2.renderOrder = 10; scene.add(jaw2); jaws.u.uC.value.set(AZURE);
    // impact frame: วงน้ำกับหยดกลม แทนลิ่มหมึก   อยู่หลังตัวคน จึงเขียนความลึกเท่าพื้นสนาม
    const inkF = add(new T.PlaneGeometry(2, 2), `varying vec3 vD; uniform float uInk; void main(){ vec4 h = inverse(projectionMatrix * viewMatrix) * vec4(position.xy, 1., 1.); vD = h.xyz / h.w - cameraPosition; gl_Position = abs(uInk) < .5 ? vec4(0., 0., 2., 1.) : vec4(position.xy, 0., 1.); }`, `varying vec3 vD; uniform vec3 uA; uniform mat4 projectionMatrix;
      void main(){ if (abs(uInk) < .5) discard; vec3 d = normalize(vD); float far = (length(cameraPosition.xz) + uA.x) / max(length(d.xz), .01), t = d.y < -.001 ? min(far, -(cameraPosition.y - .03) / d.y) : far; vec4 c = projectionMatrix * viewMatrix * vec4(cameraPosition + d * t, 1.); gl_FragDepth = clamp(c.z / c.w * .5 + .5, 0., .99999);
        vec2 p = fromHit(); float sd = fract(uSeed * .37) * 6., r = length(p), an = atan(p.y, p.x), rr = r + .035 * sin(an * 5. + sd) + .02 * sin(an * 9. - sd), o = step(rr, .34); o = max(o, step(abs(rr - .56), .055)); o = max(o, step(abs(rr - .86), .040)); o = max(o, step(abs(rr - 1.22), .028)); o = max(o, step(abs(rr - 1.62), .018));
        float q = (an / 6.28318 + .5) * 11. + sd, k = floor(q), h = hash(k + sd), f = (fract(q) - .5) * .571 * r, R = .70 + h * .9; o = max(o, step(length(vec2((r - R) * .62, f)), .035 + .05 * hash(k * 3. + sd))); gl_FragColor = vec4(vec3(uInk > 0. ? 1. - o : o), 1.); }`, { transparent: false, depthWrite: false }); inkF.renderOrder = .5;
    const all = [pads, ...gate, maw, lick, link, ...sacs, sky, jaws, jaw2, inkF], hide = () => { for (const m of all) m.visible = false; for (const l of [moons, marks, leash]) for (const m of l) m.visible = false; }, eye = new T.Vector3(), off = new T.Vector3(); let last = 0, rd = -1, tk = 0;
    const tail = (m, A, B, w, sag, wob, late) => { m.visible = true; m.u.uA.value.set(...A); m.u.uB.value.set(...B); m.u.uK.value = w; m.u.uC.value.setRGB(sag, wob, late ? 1 : 0); };
    return {
      hide() { hide(); balls.clear(); if (FRAME.by === i) { FRAME.t = 0; FRAME.by = null; } me.sky = me.night = 0; me.eat = me.link = null; dusk(); },
      update(f, seen, { time, w, seen: all_, calm, tidy = false }) {
        hide(); const dt = clamp(time - last, 0, .05), mv = f.st === 'atk' ? f.move : '', a = me.a, many = crowd(w); last = time; if (w.round !== rd || w.tick < tk - 60) { me.eat = me.link = null; me.hot = {}; me.sky = 0; balls.clear(); } rd = w.round; tk = w.tick;
        const face = (m, x, y, z, S = 1) => { m.visible = true; m.position.set(x, y, z); m.rotation.y = Math.atan2(cam.position.x - x, cam.position.z - z); m.scale.setScalar(S); };
        // ---------- พระจันทร์ที่กลิ้งอยู่: ไหลลื่นระหว่าง tick เหมือนตัวคน ----------
        let n = 0; for (const s of w.shots) { if (s.move !== 'gb' || s.by !== i) continue; let q = balls.get(s) || { x: s.x, z: s.z, px: s.x, pz: s.z, t: s.t, at: time, roll: 0 }; if (q.t !== s.t) { const far = Math.hypot(s.x - q.x, s.z - q.z) > .6; q.px = far ? s.x : q.x; q.pz = far ? s.z : q.z; q.x = s.x; q.z = s.z; q.t = s.t; q.at = time; } balls.set(s, q); q.on = 1;
          const u = clamp((time - q.at) * 60, 0, 1), x = lerp(q.px, q.x, u), z = lerp(q.pz, q.z, u), tt = s.t - 1 + u, r = .42 * 1.9 * 1.18, m = moons[n] ||= moon(), grow = ease((s.t + 1) / 5); n++; const e = cam.matrixWorld.elements, dir = s.dx * e[0] + s.dz * e[2] >= 0 ? 1 : -1; m.visible = true; m.position.set(x, .62 + Math.abs(Math.sin(tt * .16)) * .16, z); m.quaternion.copy(cam.quaternion); m.scale.setScalar(r * (.5 + .5 * grow)); m.u.uA.value.x = dir * tt * .115; }
        for (const [s, q] of balls) { if (!q.on) balls.delete(s); q.on = 0; }
        // ---------- ลิ้น ----------
        if (a && !f.out) { const x = Math.sin(f.face), z = Math.cos(f.face), len = mv === 'gs' ? f.t < 26 ? 0 : f.t < 30 ? ease((f.t - 25) / 2) : 1 - ease((f.t - 30) / 7) : mv === 'g3' ? f.t < 7 ? 0 : f.t < 11 ? 1 : 1 - ease((f.t - 11) / 6) : 0;
          if (len > .03) { const L = mv === 'g3', A = mouthAt(a, L ? 8 : 5), R = (L ? 1.36 : 1.66) * len; tail(lick, A, L ? [f.x + x * Math.max(R, .9), A[1] + .28 * len, f.z + z * Math.max(R, .9)] : [f.x + x * Math.max(R, 1.0), 1.18, f.z + z * Math.max(R, 1.0)], L ? .062 : .095, 0, 1); }
          if (mv === 'gh' && f.t > 7 && f.t < 23) { const o = w.f.find(q => q.mark > 0 && q.markBy === i && !q.out); if (o) { const u = ease((f.t - 7) / 7), A = mouthAt(a, 5), p = all_[o.id]; tail(lick, A, [lerp(A[0], p.x, u), lerp(A[1], p.y + 1.1, u), lerp(A[2], p.z, u)], .075, 0, 1); } }
          // ถุงลม: กบซ้ายขวาพองตามที่ท่าบอก
          const F = a.frog; for (let k = 0; k < 2; k++) if (F?.p[k] > .06 && a.parts[2].visible) { const M = a.m[k ? 8 : 5].elements, sc = Math.hypot(M[0], M[1], M[2]), R = .155 * F.p[k] * sc, m = sacs[k], y = .13, z_ = .10 + .10 * F.p[k]; m.visible = true; m.position.set(M[12] + M[4] * y + M[8] * z_, M[13] + M[5] * y + M[9] * z_, M[14] + M[6] * y + M[10] * z_); m.scale.setScalar(R * (1 + .03 * Math.sin(time * 30))); } }
        if (me.link) { const q = me.link; q.t += dt; if (q.t > .24) me.link = null; else { const u = ease(q.t / .20); tail(link, q.b.map((v, k) => lerp(v, q.a[k], 1 - u * .02)), q.a.map((v, k) => lerp(v, q.b[k], u)), .07 * (1 - u * .4), -.35, 1); } } // ลิ้นดึงจากที่เก่าไปที่ใหม่ ให้ตามทันว่าใครไปไหน
        const K = f.fake; if (K && !f.out && K.t > 5 && K.len - K.t > 14) { const cx = cam.position.x - K.x, cz = cam.position.z - K.z, l = Math.hypot(cx, cz) || 1; face(pads, K.x + cx / l * .34, K.y + 1.0, K.z + cz / l * .34); }
        // ---------- ตราและเส้นโยง ----------
        let c = 0; for (const o of w.f) if (o.mark > 0 && o.markBy === i && !o.out && !f.out && (!tidy || !f.id || !o.id)) { const A = seen, B = all_[o.id], m = marks[c] ||= mark(), l = leash[c] ||= tongue({ depthTest: false }); c++; tail(l, [A.x, A.y + .95, A.z], [B.x, B.y + .95, B.z], .062, .16, 0, o.mark < 60); m.visible = true; m.u.uK.value = clamp(o.mark / 240, 0, 1); m.position.set(B.x, B.y + 2.15, B.z); m.quaternion.copy(cam.quaternion); }
        // ---------- ประตู = กบยักษ์สองตัว ใครเข้าปากนี้ออกปากโน้น ----------
        const g = w.gates; if (g && g.by === i) for (let k = 0; k < 2; k++) { const p = k ? g.b : g.a, m = gate[k], up = ease(g.t / 8) * (1 - ease((g.t - g.len + 16) / 15)), ch = clamp((g.t - me.chew[k]) / 14, 0, 1), sh = hump(ch), end = ease((g.t - g.len + 30) / 10); face(m, p[0], 1.30 - (1 - up) * 2.9 + .10 * Math.max(0, 1 - Math.abs(g.t - 9) / 5), p[1], 1); m.u.uA.value.set(clamp((.93 + .05 * Math.sin(time * 3 + k * 2)) * ease((g.t - 2) / 6) * (1 - .62 * sh) * (1 - end * .95), .02, 1), sh * .8 + end * .6, clamp(p[0] ? -Math.sign(p[0]) : 0, -1, 1)); }
        // ---------- กลืนคนตกฉาก ----------
        const e = me.eat; if (e) { const t = e.t, S = star(w, i) ? .92 : .60, y = t < 13 ? lerp(-3.4, -.75, ease(t / 8)) : t < 66 ? lerp(-.75, .05, ease((t - 13) / 9)) + .05 * Math.sin(t * .5) : lerp(.05, -3.6, ease((t - 66) / 16)); face(maw, e.X ?? e.x, y, e.Z ?? e.z, S); const bur = hump((t - 49) / 12); maw.u.uA.value.set(t < 10 ? 1 : t < 14 ? 1 - ease((t - 10) / 4) : bur * .55, t < 14 ? 0 : t < 50 ? .75 + .25 * Math.sin(t * .7) : bur * .2, t > 14 && t < 48 ? Math.sin(t * .2) : 0); }
        // ---------- อัลติ: กลางวันมืดลงเพราะเดือนโดนกิน ----------
        const ult = mv === 'gu' && !f.out, on = ult || g && g.by === i && g.t < g.len - 20; me.sky = clamp(me.sky + (on ? dt * 2.6 : -dt * 1.8), 0, 1); me.night = f.out ? 0 : ease(me.sky) * (!many ? .72 : near(w, i) ? .5 : .25); dusk();
        if (me.sky > .02) { const yaw = Math.atan2(cam.position.x, cam.position.z), D = 12.4, P = sky.position, up = ease(me.sky * 1.6); off.set(Math.cos(yaw), 0, -Math.sin(yaw)); P.set(-Math.sin(yaw) * D, 0, -Math.cos(yaw) * D); const far = P.distanceTo(cam.position), tan = far * Math.tan(cam.fov * Math.PI / 360), S = (many ? 1.05 : 2.0) * far / (far + 9.6) * (cam.aspect < 1 ? .8 : 1); for (let q = 0; q < 2; q++) { eye.copy(P).project(cam); P.addScaledVector(off, (SPOT[many ? i % 4 : i + 4] - eye.x) * tan * cam.aspect); P.y += ((many ? .42 : .50) - eye.y) * tan; } P.y -= (1 - up) * 2.4 * S; sky.visible = true; sky.rotation.set(0, yaw, 0); sky.scale.setScalar(S); const t = ult ? f.t : 60; sky.u.uA.value.set(clamp((t - 6) / 18, 0, 1), ease((t - 23) / 5), 0); }
        if (ult && !calm && star(w, i) && f.t > 15 && f.t < 36) { const k = (f.t < 25 ? ease((f.t - 15) / 9) : 1 - ease((f.t - 26) / 8)) * (NEW ? .42 : 1); /* ลุคใหม่: ปากโผล่แค่ขอบจอ ไม่กวาดทั้งจอ */ if (k > .01) { jaws.visible = jaw2.visible = true; jaws.u.uA.value.set(k, 0, 1); jaw2.material.uniforms.uA.value.set(k, 0, -1); } }
        if (FRAME.t > 0 && (FRAME.by ?? i) === i) { FRAME.by = i; inkF.visible = true; inkF.u.uA.value.x = span(w) + 2; if ((FRAME.t -= dt) <= 0) FRAME.by = null; }
      },
    };
  },
  photo: {
    atk: [1.5, { 0: 'atk', 8: 'atk', 18: 'atk' }, [5, 14, 27, 34]], skill: [2.2, { 0: 'skill' }, [16, 26, 29, 36]], ball: [6, { 0: 'skill+hold' }, [16, 27, 44, 62]], ballx: [4.6, { 0: 'skill+hold', 48: 'skill' }, [44, 52, 56, 64]], hold: [5, { 0: 'skill+hold' }, [10, 20, 24, 32]], dash: [4.6, { 0: 'run', 22: 'run,atk' }, [27, 34, 40, 50]], rskill: [4, { 0: 'run', 22: 'run,skill' }, [32, 38, 44, 52]],
    jatk: [1.5, { 0: 'jump', 8: 'atk' }, [12, 18, 24, 34]], jskill: [2.4, { 0: 'jump', 8: 'skill' }, [13, 18, 40, 60]], fake: [2.4, { 0: 'jump', 8: 'skill', 52: 'skill' }, [48, 57, 60, 72]], gatk: [1.5, { 2: 'guard,atk' }, [6, 11, 16, 22], 'atk'], gskill: [1.6, { 19: 'guard,skill' }, [24, 32, 42, 50], 'skill'], ult: [3, { 0: 'ult' }, [20, 29, 44, 70]],
  },
};
const SPOT = [-.76, .76, -.5, .5, -.42, .42];
// ฟ้ามืดตามเดือน   ถ้าห้องล่าหรือร่างอื่นย้อมสีอยู่ ไม่ไปยุ่ง
let mine = 0; const dusk = () => { const u = S_.uMood; if (u.value !== mine && u.value !== 0) return; const v = Math.max(0, ...SEAT.filter(Boolean).map(q => q.night || 0)), n = v < .01 ? 0 : v; if (n) { S_.uLo.value.set('#0b1238'); S_.uMi.value.set('#2f4fa8'); S_.uHi.value.set('#ffe9b0'); } u.value = mine = n; };
