// ร่างใหม่ของรองเท้าแตะแม่: "ส้นดาวท่านแม่"  แตะของแม่ตื่นเป็นส้นสูงติดปีกใบมีด ของท่านแม่ผู้ดูแลท้องฟ้ายามค่ำ
// มุก = ทุกอย่างยิ่งใหญ่ระดับจักรวาล แต่ความผิดคือลืมล้างจาน   โรลม้วนผมของท่านเป็นดาวมีวงแหวน
// ภาษาภาพ: ฉีกฟ้ากลางวันให้เห็นฟ้ากลางคืนข้างหลัง ขอบมุก   ทางบินเป็นริบบิ้นคู่จากปลายปีก   รอยส้นสูง = เครื่องหมายตกใจ
// กติกาอยู่ใน flip.js เหมือนเดิมทุกอย่าง ไฟล์นี้มีแต่ภาพ ท่าทาง และเสียง จังหวะของทุกท่าต้องตรงกับร่างเดิม
import { eyes } from '../maps.js'; import { span } from '../ground.view.js';
import { SHADE, LIGHT, shared } from '../look.js'; import { Build } from '../rig.js'; import { FOOT, OUT, BACK, FLOOR, HELD, LOST, FOE, HOME, REACH } from './flip.js'; import { keeper, prey } from './flip.view.js';
const NIGHT = '#241a5e', PEARL = '#fff3e6', ROSE = '#ff6fa8', GOLD = '#ffd37a', DEEP = '#150e3a', SKIN = '#ffc9a0', TAU = 6.283;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a), ease = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
const SEAT = [], seat = i => SEAT[i] ||= { up: 0, want: 0, hold: 0, flick: 0, hot: {}, night: 0 }; // ท่านแม่ของแต่ละที่นั่ง: โผล่แค่ไหน อยากโผล่แค่ไหน กำลังดีดนิ้ว
const FRAME = { t: 0, by: null }; // impact frame แบบของร่างนี้ เหลืออีกกี่วินาที
const SIN = ['ลืมล้างจาน!', 'นอนดึก!', 'ไม่ปิดไฟ!', 'ไม่ตอบแชต!', 'ตื่นสาย!', 'ไม่กินผัก!', 'ผ้ากองพื้น!']; let sin = 0; // ข้อหา

/* ---------- ส้นสูงหนึ่งข้าง: ปลายเท้าไปทาง +z   wing = กระดูกของปีก ---------- */
const HUB = [0, .30, -.20]; // จุดที่ปีกลอยอยู่ข้างข้อเท้า
const LINE = [[-.25, .215, .072], [-.17, .195, .078], [-.09, .13, .070], [-.01, .055, .068], [.07, .012, .092], [.15, 0, .108], [.22, .006, .092], [.29, .034, .052], [.36, .092, .006]]; // z สูง ครึ่งกว้าง
function strip(T, up, low, grow) { // แถบพื้นรองเท้าตามแนวโค้ง หน้าคมทุกด้าน
  const P = [], q = (a, b, c, d) => P.push(...a, ...b, ...c, ...a, ...c, ...d), at = (i, s, h) => [s * (LINE[i][2] + grow), LINE[i][1] + h, LINE[i][0]];
  for (let i = 0; i < LINE.length - 1; i++) { const j = i + 1; q(at(i, 1, up), at(i, -1, up), at(j, -1, up), at(j, 1, up)); q(at(i, -1, low), at(i, 1, low), at(j, 1, low), at(j, -1, low)); q(at(i, 1, low), at(i, 1, up), at(j, 1, up), at(j, 1, low)); q(at(i, -1, up), at(i, -1, low), at(j, -1, low), at(j, -1, up)); }
  q(at(0, -1, up), at(0, 1, up), at(0, 1, low), at(0, -1, low));
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g;
}
function heel(b, T, bone, wing, at = [0, 0, 0], k = 1, off = [0, 0, 0]) {
  const put = (g, c, p = [0, 0, 0], s = [1, 1, 1], rot = [0, 0, 0], B = bone) => { const o = B === wing && wing !== bone ? off : [0, 0, 0]; b.add(g, c, { bone: B, at: p.map((v, i) => (v - o[i]) * k + at[i]), scale: s.map(v => v * k), rot }); };
  const tube = (pts, r, n = 9) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), n, r, 5);
  put(strip(T, -.004, -.040, .010), NIGHT); put(strip(T, .016, -.004, 0), ROSE);
  // ส้นเป็นพระจันทร์เสี้ยว
  const c = new T.Shape(); c.moveTo(-.165, .19); c.quadraticCurveTo(-.215, .06, -.165, -.085); c.quadraticCurveTo(-.365, .02, -.268, .205); c.closePath();
  put(new T.ExtrudeGeometry(c, { depth: .040, bevelEnabled: false, curveSegments: 6 }).rotateY(-Math.PI / 2).translate(.020, 0, 0), GOLD);
  // สายคาด วงข้อเท้า และดาวสี่แฉก
  put(tube([[-.100, .0, .12], [-.082, .082, .11], [0, .118, .10], [.082, .082, .11], [.100, .0, .12]], .024), NIGHT);
  put(tube([[0, .118, .10], [0, .165, -.01], [0, .30, -.10]], .016, 6), NIGHT); put(new T.TorusGeometry(.098, .021, 5, 16).rotateX(Math.PI / 2 - .30), GOLD, [0, .325, -.185]);
  const gem = new T.OctahedronGeometry(1); put(gem, PEARL, [0, .150, .108], [.026, .088, .026], [.35, 0, 0]); put(gem, PEARL, [0, .150, .108], [.088, .026, .026], [.35, 0, 0]);
  // ปีก: ใบมีดลอยข้างละสี่ใบ ไม่ติดกับรองเท้า
  const blade = new T.Shape(); blade.moveTo(0, 0); blade.quadraticCurveTo(.21, .34, .04, 1); blade.quadraticCurveTo(-.17, .42, 0, 0);
  const bl = new T.ExtrudeGeometry(blade, { depth: .05, bevelEnabled: false, curveSegments: 4 }).translate(0, 0, -.025);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const a = .10 + i * .42, l = [.50, .47, .38, .27][i], m = new T.Matrix4().makeBasis(new T.Vector3(s * .55, 0, -.83).normalize(), new T.Vector3(0, 1, 0), new T.Vector3(.83, 0, s * .55).normalize()), g = bl.clone().scale(l * .62, l, 1).rotateZ(-a).applyMatrix4(m); put(g, i % 2 ? GOLD : PEARL, [s * (.13 + i * .012), HUB[1] + .03 - i * .030, HUB[2] - .035], [1, 1, 1], [0, 0, 0], wing); }
}

/* ---------- ท่าทาง: ยืนตรงเชิดหน้า ขยับแค่นิ้ว ให้รองเท้าลอยไปทำงานแทน ---------- */
const HIP = [.35, .94, .02], UPR = { c: [-.06, 0, 0], n: [-.10, 0, 0], L: HIP };
const point = { ...UPR, h: [0, .74, .10], hr: [.02, .45, 0], c: [-.04, .30, 0], n: [-.06, -.75, 0], R: [.04, 1.32, .96], r: [-.17, .09, -.26], l: [.17, .09, .26], rp: .7, W: [.1, .1, 1] };
const hawk = { h: [0, .72, -.12], hr: [-.05, -.75, 0], c: [-.14, -.50, 0], n: [.02, 1.25, 0], R: [-.42, 1.78, -.16], L: [.08, 1.36, .74], r: [-.20, .09, -.32], l: [.18, .09, .22], W: [-.1, 1, .1] };
const throne = { h: [0, .86, -.16], hr: [-.34, 0, 0], c: [.10, 0, 0], n: [.10, 0, 0], R: [-.26, 1.34, .30], L: [.46, .98, -.10], r: [-.10, .74, .62], l: [.09, .58, .74], rp: -.5, lp: -.2, W: [0, 1, 0] };
const hover = { h: [0, .90, 0], hr: [0, 0, 0], c: [-.12, 0, 0], n: [-.02, 0, 0], R: [-.35, 1.10, .02], L: [.35, 1.10, .02], r: [-.07, .24, .02], l: [.08, .30, .10], rp: 1.0, lp: .9, W: [-.4, .5, .1] };
const flat = o => { const m = []; for (const [k, i] of [['h', 0], ['hr', 3], ['c', 6], ['n', 9], ['R', 12], ['L', 15], ['r', 18], ['l', 21], ['rr', 28], ['W', 32]]) if (o[k]) m.push([i, o[k]]); if (o.rp !== undefined) m.push([24, [o.rp]]); if (o.lp !== undefined) m.push([25, [o.lp]]); return m; };
const mixTo = (out, m, u) => { for (const [i, v] of m) for (let j = 0; j < v.length; j++) out[i + j] += (v[j] - out[i + j]) * u; };
const WAIT = flat({ h: [0, .77, 0], hr: [0, -.1, 0], c: [-.08, 0, 0], n: [-.12, .1, 0], R: [-.16, 1.16, .56], L: HIP, r: [-.02, .34, -.16], l: [.05, .09, .03], rp: 1.1 }), SIT = flat(throne);
const poses = {
  rest: { h: [0, .77, 0], hr: [0, -.30, 0], c: [-.06, -.10, 0], n: [-.10, .38, 0], R: [-.60, 1.02, -.16], L: HIP, r: [-.13, .09, -.05], l: [.15, .09, .10], rp: 0, W: [0, 1, .1] },
  guard: { h: [0, .66, -.10], hr: [-.04, -.35, 0], c: [.04, -.1, 0], n: [.02, .4, 0], R: [-.02, 1.28, .56], L: HIP, r: [-.22, .09, -.26], l: [.20, .09, .20], W: [.1, .2, 1] },
  // วิ่ง = ลอยเลียดพื้น แขนลู่หลัง
  stride(out, s, c, run) { if (run) { out.set([0, .84 + Math.sin(c) * .02, .06, .46, s * .05, 0, .10, 0, 0, -.50, 0, 0, -.52, 1.16, -.30, .52, 1.10 + s * .03, -.34, -.10, .26 + s * .05, -.40, .10, .20 - s * .05, -.30, 1.3, 1.2], 0); } else out.set([-.38, 1.12 + Math.abs(c) * .015, .32, .35, .94, .04], 12); },
  adjust(out, f, t, time) {
    const k = f.k; if (f.st === 'idle' && k.st !== FOOT) { mixTo(out, WAIT, ease(t / 10)); out[14] += Math.sin(time * 9) * .02; out[13] += Math.max(0, Math.sin(time * 9)) * .03; } // ยื่นมือรอ กระดิกนิ้วเรียก
    if (f.st === 'walk' && k.st !== FOOT) { const j = Math.abs(Math.sin(f.gait)); out[1] += j * .05; out[18] = -.10; out[19] = .12 + j * .16; out[24] = 1.0; out.set([-.16, 1.18, .54], 12); }
    if (f.st === 'win') { mixTo(out, SIT, 1); out[24] = -.5 + Math.sin(time * 2.4) * .22; out[9] = .06 + Math.sin(time * 1.6) * .05; out[12] += Math.sin(time * 5) * .05 * Math.max(0, Math.sin(time * .9)); } // นั่งไขว่ห้างบนส้นสูงยักษ์
  },
  kneel: { flip_j: { h: [0, .84, 0], hr: [-.05, 0, 0], c: [-.10, 0, 0], n: [.10, 0, 0], R: [-.62, 1.52, .06], L: [.62, 1.44, .06], r: [-.02, .22, .04], l: [.14, .62, .10], rp: .2, lp: .9, W: [0, -1, 0] } },
  side: { flip_b: 'F', flip_d: 'W' },
  moves: {
    flip_1: [[3, { ...UPR, h: [0, .75, -.02], hr: [0, -.35, 0], c: [-.06, -.35, 0], n: [-.04, .65, 0], R: [-.70, 1.42, .16], W: [-.9, .4, .0] }, 'out'], [5, { ...UPR, h: [0, .74, .12], hr: [.03, .25, 0], c: [-.02, .25, 0], n: [-.06, -.45, 0], R: [.00, 1.34, .84], r: [-.17, .09, -.22], l: [.17, .09, .28], rp: .4, W: [.45, .1, .88] }, 'in'], [10, { ...UPR, h: [0, .74, .12], hr: [.03, .4, 0], c: [-.02, .42, 0], n: [-.08, -.75, 0], R: [.42, 1.30, .56], r: [-.17, .09, -.22], l: [.17, .09, .28], rp: .4, W: [1, .15, .2] }, 'out']],
    flip_2: [[3, { ...UPR, h: [0, .75, .04], hr: [0, .4, 0], c: [-.04, .45, 0], n: [-.06, -.8, 0], R: [.42, 1.44, .30], W: [.9, .5, 0] }, 'out'], [6, { ...UPR, h: [0, .74, .18], hr: [.03, -.25, 0], c: [-.04, -.3, 0], n: [-.06, .45, 0], R: [-.10, 1.28, .88], r: [-.17, .09, -.28], l: [.17, .09, .34], rp: .5, W: [-.4, .05, .9] }, 'in'], [12, { ...UPR, h: [0, .74, .16], hr: [.03, -.45, 0], c: [-.06, -.5, 0], n: [-.08, .85, 0], R: [-.74, 1.30, .36], r: [-.17, .09, -.28], l: [.17, .09, .34], rp: .5, W: [-1, .2, .1] }, 'out']],
    // เหมือนวาทยกรยกจังหวะ: กวาดมือจากต่ำขึ้นสุดปลายเท้า
    flip_3: [[5, { h: [0, .60, -.04], hr: [.10, -.4, 0], c: [.15, -.3, 0], n: [-.25, .6, 0], R: [-.34, .66, .34], L: [.44, 1.30, -.14], r: [-.20, .09, -.22], l: [.18, .09, .24], W: [.1, -.8, .6] }, 'out'], [10, { h: [0, .86, .12], hr: [-.10, .2, 0], c: [-.24, .2, 0], n: [-.30, -.35, 0], R: [-.06, 1.94, .54], L: [.60, .96, -.26], r: [-.10, .16, -.12], l: [.10, .16, .14], rp: .9, lp: .7, rs: 1.3, W: [0, .7, .7] }, 'in'], [22, { h: [0, .85, .10], hr: [-.12, .2, 0], c: [-.30, .2, 0], n: [-.40, -.3, 0], R: [-.10, 2.06, .10], L: [.62, .94, -.28], r: [-.10, .15, -.12], l: [.10, .15, .14], rp: .9, lp: .7, W: [0, 1, -.1] }, 'out']],
    flip_b: [[3, { h: [0, .76, -.02], hr: [0, -.5, 0], c: [-.05, -.2, 0], R: [-.56, 1.26, .04], L: [.52, 1.24, .10], r: [-.10, .62, .16], l: [.08, .09, -.02], rp: .6 }, 'out'], [6, { h: [0, .76, .02], hr: [-.42, -.9, .10], c: [-.10, -.3, .1], n: [.25, 1.1, 0], R: [-.62, 1.46, -.10], L: [.60, 1.18, -.10], r: [-.02, 1.12, .92], l: [.08, .09, -.06], rp: -.5, rs: 1.1 }, 'in'], [14, { h: [0, .76, .02], hr: [-.40, -.9, .10], c: [-.10, -.3, .1], n: [.25, 1.1, 0], R: [-.64, 1.52, -.06], L: [.62, 1.22, -.08], r: [-.04, 1.06, .84], l: [.08, .09, -.06], rp: -.5 }, 'out']],
    flip_s: [[8, hawk, 'out'], [14, { ...hawk, h: [0, .74, -.16], R: [-.40, 1.92, -.28], c: [-.24, -.55, 0] }, 'io'], [17, { ...point, R: [-.02, 1.36, 1.02], rs: 1.2 }, 'in'], [22, point, 'out'], [38, { ...point, h: [0, .76, .06], R: [.0, 1.24, .74], rp: .3 }, 'io']],
    flip_h: [[8, { ...UPR, h: [0, .78, -.02], hr: [0, -.25, 0], n: [-.22, .3, 0], R: [-.16, 2.02, .06], r: [-.12, .10, -.06], l: [.13, .10, .08], W: [0, 1, 0] }, 'out'], [88, { ...UPR, h: [0, .96, -.02], hr: [0, -.25, 0], c: [-.16, 0, 0], n: [-.28, .3, 0], R: [-.14, 2.20, .02], r: [-.09, .28, -.06], l: [.10, .24, .06], rp: 1.0, lp: .8, rs: 1.2, W: [0, 1, 0] }, 'io'], [91, { ...point, R: [-.02, 1.36, 1.02], rs: 1.4 }, 'in'], [96, point, 'out'], [112, point, 'io']],
    flip_c: [[5, { ...UPR, h: [0, .77, .06], hr: [0, .3, 0], c: [-.02, .2, 0], n: [-.05, -.4, 0], R: [-.02, 1.44, .92], r: [-.10, .20, -.20], l: [.08, .09, .06], rp: .9, W: [0, .3, 1] }, 'out'], [8, { ...UPR, h: [0, .74, -.10], hr: [-.05, -.5, 0], c: [-.12, -.3, 0], n: [.02, .8, 0], R: [-.46, 1.30, .02], r: [-.14, .16, -.26], l: [.10, .09, .10], rp: .8, rs: 1.2, W: [-.3, .6, -.3] }, 'in'], [18, { ...UPR, h: [0, .76, -.06], hr: [-.03, -.4, 0], c: [-.10, -.2, 0], n: [.0, .6, 0], R: [-.42, 1.26, .12], r: [-.12, .14, -.22], l: [.09, .09, .08], rp: .8, W: [-.2, .8, 0] }, 'io']],
    // รับแล้วหมุนตัวหนึ่งรอบส่งคืน
    flip_y: [[4, { h: [0, .70, -.10], hr: [0, .2, 0], c: [-.10, .1, 0], n: [-.05, -.3, 0], R: [-.18, 1.72, .46], L: [.18, 1.72, .46], r: [-.12, .09, -.14], l: [.12, .09, .10], W: [0, 1, .2] }, 'out'], [10, { h: [0, .82, 0], hr: [0, 0, 0], c: [-.05, 0, 0], n: [0, 0, 0], R: [-.70, 1.40, .10], L: [.62, 1.20, .0], r: [-.06, .34, -.20], l: [.04, .12, .02], rp: 1, lp: .6, rr: [0, 4.4, 0], W: [-1, .2, .2] }, 'io'], [13, { ...point, R: [-.02, 1.38, 1.0], rs: 1.3, rr: [0, 6.283, 0] }, 'in'], [20, { ...point, rr: [0, 6.283, 0] }, 'out']],
    // ขี่รองเท้าเป็นกระดานโต้คลื่น
    flip_d: [[5, { h: [0, .66, -.06], hr: [.10, -.5, 0], c: [.20, -.3, 0], n: [-.1, .8, 0], R: [-.60, 1.30, .02], L: [.56, 1.26, .06], r: [-.10, .30, -.18], l: [.12, .22, .16], W: [0, -.8, .3] }, 'out'], [10, { h: [.02, .74, -.02], hr: [.06, -1.15, .10], c: [.10, -.25, .10], n: [-.05, 1.30, 0], R: [-.30, 1.36, -.66], L: [.10, 1.44, .68], r: [-.06, .26, -.30], l: [.04, .26, .34], rp: .1, lp: -.1, W: [0, -1, .1] }, 'in'], [21, { h: [.02, .70, .0], hr: [.10, -1.20, .14], c: [.14, -.25, .14], n: [-.05, 1.35, 0], R: [-.34, 1.48, -.60], L: [.12, 1.34, .72], r: [-.06, .26, -.30], l: [.04, .26, .34], rp: .1, lp: -.1, W: [0, -1, .1] }, 'io'], [34, { ...UPR, h: [0, .74, .06], hr: [.03, -.3, 0], R: [-.40, 1.10, .24], r: [-.14, .09, -.12], l: [.15, .09, .16] }, 'io']],
    // หมุนตัวเตะส้น ส่งรองเท้าออกอ้อม
    flip_r: [[8, { h: [0, .76, -.10], hr: [0, .9, 0], c: [-.05, .5, 0], n: [0, -1.2, 0], R: [-.50, 1.24, .26], L: [.48, 1.36, -.10], r: [-.14, .40, -.34], l: [.08, .09, .0], rp: 1.1, W: [-.6, -.5, -.4] }, 'out'], [14, { h: [0, .76, -.10], hr: [0, 1.25, 0], c: [-.05, .6, 0], n: [0, -1.5, 0], R: [-.54, 1.36, .18], L: [.50, 1.44, -.14], r: [-.20, .52, -.44], l: [.08, .09, .0], rp: 1.3, W: [-.6, -.5, -.6] }, 'io'], [17, { h: [0, .80, .04], hr: [-.35, -.6, .12], c: [-.05, -.3, .1], n: [.20, .8, 0], R: [-.62, 1.30, -.14], L: [.62, 1.42, .06], r: [.02, 1.10, .96], l: [.08, .12, -.04], rp: -.4, lp: .4, rr: [0, -6.283, 0], W: [0, .3, 1] }, 'in'], [28, { h: [0, .80, .04], hr: [-.35, -1.1, .12], c: [-.05, -.3, .1], n: [.20, 1.2, 0], R: [-.64, 1.36, -.08], L: [.64, 1.46, .02], r: [.30, 1.02, .78], l: [.08, .12, -.04], rp: -.4, lp: .4, rr: [0, -6.283, 0], W: [0, .3, 1] }, 'out'], [40, { ...UPR, h: [0, .77, .02], hr: [0, -.2, 0], R: [-.34, 1.12, .34], r: [-.11, .14, .06], l: [.12, .09, .02], rr: [0, -6.283, 0], W: [0, .3, 1] }, 'io']],
    // ปักส้น: ยืนขาเดียวบนส้นแล้วดิ่งลง
    flip_j: [[7, { h: [0, .98, 0], hr: [-.10, 0, 0], c: [-.15, 0, 0], n: [.25, 0, 0], R: [-.56, 1.60, .0], L: [.56, 1.60, .0], r: [-.03, .52, .02], l: [.14, .82, .12], rp: .5, lp: 1.0, W: [0, -1, 0] }, 'out'], [11, { h: [0, .92, 0], hr: [.02, 0, 0], c: [-.05, 0, 0], n: [.35, 0, 0], R: [-.40, 2.0, -.10], L: [.40, 2.0, -.10], r: [-.02, .26, .02], l: [.13, .74, .12], rp: .3, lp: 1.0, W: [0, -1, 0] }, 'in']],
    flip_v: [[8, { h: [0, .92, 0], hr: [0, -.3, 0], c: [-.20, -.2, 0], n: [.25, .4, 0], R: [-.18, 2.06, .0], L: [.52, 1.30, .10], r: [-.08, .42, -.16], l: [.09, .52, .02], rp: 1.2, lp: 1.1, W: [0, 1, 0] }, 'out'], [12, { h: [0, .92, .04], hr: [.18, .2, 0], c: [.15, .15, 0], n: [.10, -.3, 0], R: [.0, .92, .84], L: [.58, 1.46, -.12], r: [-.08, .38, -.26], l: [.09, .48, -.14], rp: 1.3, lp: 1.2, rs: 1.2, W: [.05, -.6, .8] }, 'in'], [24, { h: [0, .92, .02], hr: [.12, .2, 0], c: [.08, .15, 0], n: [.10, -.3, 0], R: [.02, .96, .76], L: [.58, 1.50, -.10], r: [-.08, .40, -.22], l: [.09, .50, -.10], rp: 1.3, lp: 1.2, W: [.05, -.5, .8] }, 'out']],
    flip_g: [[3, { ...UPR, h: [0, .73, -.08], hr: [-.03, -.3, 0], c: [-.08, -.2, 0], n: [-.02, .45, 0], R: [.00, 1.32, .66], r: [-.18, .09, -.24], l: [.17, .09, .20], W: [0, .1, 1] }, 'out'], [14, { ...UPR, h: [0, .73, -.10], hr: [-.03, -.32, 0], c: [-.08, -.2, 0], n: [-.02, .47, 0], R: [.00, 1.34, .68], r: [-.18, .09, -.24], l: [.17, .09, .20], W: [0, .1, 1] }, 'io'], [28, { ...UPR, h: [0, .74, 0], R: [-.26, 1.00, .40], n: [.15, 0, 0], W: [0, -.4, .8] }, 'io']],
    // ดีดหน้าผากด้วยนิ้วเดียว
    flip_g2: [[3, { ...UPR, h: [0, .74, -.04], hr: [0, -.5, 0], c: [-.10, -.3, 0], n: [-.02, .75, 0], R: [-.24, 1.66, .16], W: [0, 1, -.2] }, 'out'], [6, { ...UPR, h: [0, .76, .26], hr: [.10, .5, 0], c: [.05, .35, 0], n: [-.10, -.8, 0], R: [.00, 1.60, 1.04], r: [-.12, .13, -.34], l: [.15, .09, .36], rp: 1.0, rs: 1.3, W: [0, .15, 1] }, 'in'], [18, { ...UPR, h: [0, .76, .24], hr: [.08, .5, 0], c: [.02, .35, 0], n: [-.12, -.8, 0], R: [.00, 1.62, .98], r: [-.12, .13, -.34], l: [.15, .09, .36], rp: 1.0, W: [0, .3, 1] }, 'out']],
    flip_k: [[6, hover, 'out'], ...[14, 20, 26, 32].map((t, i) => [t, { ...hover, h: [0, .92 + (i % 2) * .03, 0], n: [-.02, i % 2 ? .16 : -.16, 0] }, 'io']), [42, { ...hover, h: [0, .80, 0], r: [-.12, .10, .0], l: [.13, .10, .08], rp: .2, lp: .2 }, 'io']],
    flip_k2: [[5, { ...hover, h: [0, 1.0, -.08], c: [-.30, 0, 0], n: [-.15, 0, 0] }, 'out'], [10, { ...hover, h: [0, .92, .20], hr: [.35, 0, 0], c: [.30, 0, 0], n: [-.45, 0, 0], R: [-.42, 1.10, -.02], L: [.42, 1.10, -.02], r: [-.08, .40, -.36], l: [.09, .34, -.26], rp: 1.4, lp: 1.3 }, 'in'], [24, { ...hover, h: [0, .90, .18], hr: [.33, 0, 0], c: [.28, 0, 0], n: [-.48, 0, 0], R: [-.42, 1.08, -.02], L: [.42, 1.08, -.02], r: [-.08, .38, -.34], l: [.09, .32, -.24], rp: 1.4, lp: 1.3 }, 'io']],
    // เปิดแขนเรียกฟ้า แล้วชี้นิ้วตัดสิน
    flip_u: [[12, { h: [0, .70, -.02], hr: [0, 0, 0], c: [.10, 0, 0], n: [.30, 0, 0], R: [-.12, 1.20, .42], L: [.12, 1.20, .42], r: [-.12, .09, -.05], l: [.12, .09, .07], W: [0, 1, 0] }, 'out'], [24, { h: [0, .88, -.04], hr: [-.05, 0, 0], c: [-.35, 0, 0], n: [-.45, 0, 0], R: [-.56, 1.86, .10], L: [.56, 1.86, .10], r: [-.08, .20, -.05], l: [.08, .24, .05], rp: 1, lp: 1, W: [0, 1, 0] }, 'io'], [28, { ...point, h: [0, .92, .06], R: [-.02, 1.52, .96], r: [-.08, .24, -.16], l: [.09, .28, .06], rp: 1.1, lp: .9, rs: 1.3 }, 'in'], ...[38, 48, 58, 68].map((t, i) => [t, { ...point, h: [0, .90 + (i % 2) * .03, .04], R: [i % 2 ? .06 : -.08, 1.52, .92], r: [-.08, .24, -.16], l: [.09, .28, .06], rp: 1.1, lp: .9 }, 'io']), [84, { ...point, h: [0, .76, 0] }, 'io']],
  },
};

/* ---------- รูปวาดเอฟเฟกต์   vA = ขอบ  vB = พื้นฟ้ากลางคืน ---------- */
const VOID = `vec2 gq = gl_FragCoord.xy / uRes.y * 52.; float nz = noise(gq * .16 + s * 3. + uTime * .5); vec3 nv = mix(vB, vec3(.62, .22, .66), smoothstep(.45, .85, nz) * .75); nv = mix(nv, vec3(1., .95, .88), step(.86, hash2(floor(gq))) * smoothstep(.36, .16, length(fract(gq) - .5)));`;
const particles = {
  // พระจันทร์เสี้ยวกวาด: ข้างในเห็นฟ้ากลางคืน
  sky_moon: `float o = r - .96, in_ = length(p - vec2(-.34 - .20 * t, 0.)) - (.86 + .16 * t), d = max(o, -in_), sw = p.y + 1. - smoothstep(0., .22, t) * 2.2; d = max(d, sw); a = sm(d) * step(t, .97); if (a > 0.) { ${VOID} c = d > -.055 ? vA : nv; }`,
  // ฟ้าฉีกสี่แฉก
  sky_tear: `vec2 q = abs(p) + 1e-4; float k_ = pow(q.x, .52) + pow(q.y, .52), R = 1. - .55 * t * t, d = (k_ - R) * .5; a = sm(d); if (a > 0.) { ${VOID} c = d > -.055 - .09 * t ? vA : nv; }`,
  // รอยส้นสูง ดูเหมือนเครื่องหมายตกใจ
  sky_mark: `vec2 q = p; float u = clamp((q.y + .30) / 1.2, 0., 1.), w = .10 + .30 * sin(pow(u, .75) * 2.5), d = max(abs(q.x) - w, max(-.30 - q.y, q.y - .94)), e = length((q - vec2(0., -.72)) * vec2(1., .9)) - .20; d = min(d, e); a = sm(d) * smoothstep(1., .6, t); c = d > -.075 ? vA : vB;`,
  // กลุ่มดาว: จุดต่อเส้น
  sky_net: `if (r > .30 && r < 1.12) { float d = 9., nd = 9., g = smoothstep(0., .5, t), k0 = floor(fract(an / 6.28318) * 7.); vec2 p0; for (float i = -1.; i < 2.; i += 1.) { float m = mod(k0 + i, 7.), h = hash(m + floor(s * 7.)), an_ = (m + .5 * h) / 7. * 6.28318; vec2 q = vec2(cos(an_), sin(an_)) * (.52 + .40 * h), z = abs(p - q); nd = min(nd, z.x + z.y + min(z.x, z.y) * 2.2); if (i > -1.) { vec2 ba = q - p0, pa = p - p0; float hh = clamp(dot(pa, ba) / dot(ba, ba), 0., 1.); if (hh < g * 1.02) d = min(d, length(pa - ba * hh)); } p0 = q; } float ln = d - .022 * (1. - t), st = nd - .15 * (1. - .6 * t), k_ = min(ln, st); a = sm(k_ - .030); c = k_ < 0. ? vA : vB; }`,
  // เศษใบมีดปีก
  sky_blade: `float d = abs(p.x) * (2.6 + p.y) + abs(p.y) - 1. + t * .5; a = sm(d); c = d > -.16 ? vB : p.x > 0. ? vA : mix(vA, vB, .35);`,
  // ดวงตาเปิด
  sky_eye: `float o = smoothstep(0., .28, t) * smoothstep(1., .72, t), y0 = (1. - p.x * p.x) * .46 * o, d = abs(p.y) - y0, iris = length(p * vec2(1., 1.)) - .34, lash = 9.; for (float i = -2.; i <= 2.; i += 1.) { vec2 b = vec2(i * .34, (1. - i * i * .1156) * .46 * o), q = p - b; lash = min(lash, max(abs(q.x - i * .16 * q.y / .3) - .055 * (1. - q.y / .34), max(-q.y, q.y - .34))); } a = max(sm(d - .07), sm(lash)) * step(abs(p.x), .99); c = vB; if (d < 0.) { c = iris < 0. ? (length(p) < .13 ? vB : mix(vec3(1., .44, .66), vA, step(.18, noise(vec2(an * 5., 3.)) - .3))) : vec3(1., .97, .93); vec2 q = abs(p - vec2(-.10, .12)); if (q.x + q.y < .09) c = vec3(1.); }`,
  // ม่านแสงเหนือ
  sky_veil: `float x = p.x * 3. + s, f = noise(vec2(x * 3., s)), top = -.2 + 1.1 * f - t * .5, y = (p.y + 1.) * .5, b = step(.5, fract(x * 4. + f * 2.)); a = step(p.y, top) * smoothstep(1., .92, abs(p.x)) * (1. - t) * (y < .10 ? 1. : .62 + .2 * b); c = y < .10 ? vec3(1., .97, .92) : mix(vA, vB, smoothstep(.1, .75, y + .12 * b));`,
  // ลำแสงตั้งจากฟ้า
  sky_beam: `float w = (1. - t) * (.46 + .16 * p.y), d = abs(p.x) - w, y = fract(p.y * 3. - t * 4. + hash(floor(p.x * 9.)) * 5.); a = sm(d) * (d > -.10 ? .95 : .55) * smoothstep(1., .5, p.y); c = d > -.10 ? vA : vB; if (abs(fract(p.x * 9.) - .5) + abs(y - .5) * .6 < .22) { c = vec3(1., .97, .92); a = max(a, step(d, 0.)); }`,
};

/* ---------- เสียง: ส้นแก้วเคาะ ระฆังแก้ว กับเสียงประสานจากฟ้า ---------- */
const SCALE = [523, 587, 698, 784, 880, 1047, 1175, 1397], note = n => SCALE[clamp(n, 0, 7)];
const bell = (s, f, v = .16, d = .7, at = 0) => { if (!s.ready()) return; for (const [m, g, l] of [[1, 1, 1], [2.76, .42, .55], [5.4, .22, .3]]) s.tone(f * m, f * m * .998, d * l, v * g, { at, dirty: false, wet: .7 }); };
const tok = (s, v = .6, k = 1) => { if (!s.ready()) return; s.tone(1500 * k, 760 * k, .035, v * .8, { type: 'triangle', dirty: false }); s.tone(420 * k, 210 * k, .06, v, { type: 'triangle' }); s.noise(5200, 3000, .02, v * .5, { q: .5 }); };
const choir = (s, f, v = .10, d = .7, at = 0) => { if (!s.ready()) return; for (const [m, g] of [[1, 1], [1.006, .8], [1.498, .7], [2.003, .5], [2.52, .3]]) s.tone(f * m, f * m * 1.004, d, v * g, { at, type: 'triangle', dirty: false, a: d * .35, wet: .9 }); };
const wing = (s, v = .16, k = 1) => { if (!s.ready()) return; s.noise(1500 * k, 380 * k, .12, v, { q: .7, a: .03 }); s.noise(6200, 7400, .07, v * .4, { q: 3, at: .02, a: .02, wet: .4 }); };
const boom = (s, v = .8) => { if (!s.ready()) return; s.tone(82, 31, .7, v, { wet: .2 }); s.noise(240, 80, .5, v * .5, { type: 'lowpass', wet: .4 }); };
// ปล่อยครั้งที่สาม: หนักด้วยเสียงต่ำที่ลากยาวและมาทีละชั้น ไม่ใช่ด้วยความดัง
const knell = s => { if (!s.ready()) return; s.tone(74, 34, 1.5, .46, { wet: .3, a: .012 }); s.tone(148, 62, .8, .17, { type: 'triangle', at: .02, wet: .3 }); s.noise(190, 60, 1.3, .16, { type: 'lowpass', at: .05, a: .08, wet: .5 }); wing(s, .15, .5); bell(s, 392, .06, 1.6, .16); choir(s, 98, .04, 1.7, .10); };

let tint = null, tintN = null; const paint = V => tint ||= Object.fromEntries(Object.entries({ p: PEARL, n: NIGHT, r: ROSE, g: GOLD, d: DEEP }).map(([n, c]) => [n, new V.T.Color(c)]));
const vec = (V, x, y, z) => new V.T.Vector3(x, y, z);
const put = (V, k, x, y, z, w, w1, life, o = {}) => { const c = paint(V); V.fx.add({ k, p: vec(V, x, y, z), w, h: w * (o.tall || 1), w1, h1: w1 * (o.tall || 1), life, s: rnd(0, 1), ca: c.p, cb: c.n, z: 4, ...o }); };
const blades = (V, x, y, z, dx, dz, n, sp = 1) => { const c = paint(V); for (let i = 0; i < n * V.fx.q; i++) { const s = rnd(.07, .13); V.fx.add({ k: i % 4 ? 'sky_blade' : 'sky_tear', p: vec(V, x, y, z), v: vec(V, dx * rnd(1, 5) * sp + rnd(-2, 2), rnd(1.2, 4.4), dz * rnd(1, 5) * sp + rnd(-2, 2)), g: 3.4, drag: 1.7, w: s, h: s * (i % 4 ? 2 : 1), w1: s * .7, h1: s * (i % 4 ? 1.5 : .7), life: rnd(.45, .9), rot: rnd(0, 6), dr: rnd(-5, 5), s: rnd(0, 1), ca: i % 3 ? c.p : c.g, cb: i % 3 ? c.r : c.n, z: 5 }); } };
const net = (V, x, y, z, S, life, o = {}) => put(V, 'sky_net', x, y, z, S * .55, S, life, { mode: 'ground', rot: rnd(0, 6), z: 1.2, ...o });
const mark = (V, x, z, a, s = .34, life = 1.4) => { const c = paint(V); put(V, 'sky_mark', x, .034, z, s, s, life, { mode: 'ground', rot: a, tall: 1.25, ca: c.p, cb: c.n, z: .4 }); };
const beam = (V, x, z, w, h, life, o = {}) => { const c = paint(V); V.fx.add({ k: 'sky_beam', p: vec(V, x, h * .98, z), w, h, w1: w * .7, h1: h, life, s: rnd(0, 1), ca: c.p, cb: c.r, z: 2, ...o }); };
const mum = (id, v) => { const q = seat(id); q.want = Math.max(q.want, v); };
const charge = () => 'ข้อหา ' + SIN[sin = (sin + 1 + Math.floor(Math.random() * (SIN.length - 1))) % SIN.length];
const good = (e, yes) => (e.id ? !yes : yes) ? 1 : 0; // สีป้าย: ดีกับเราไหม
const HEAD = (V, e, y = 1.9) => ({ x: V.w.f[e.id].x, y, z: V.w.f[e.id].z });

export default {
  id: 'flip_sky', of: 'flip', name: 'ส้นดาวท่านแม่', colors: [PEARL, ROSE, GOLD], dark: '#4a2fa8', portrait: -.42, poses, particles, reach: .5, trail: { width: .17, kind: 3 },
  gear(b, { T }) {
    const ball = new T.SphereGeometry(1, 14, 10), tube = new T.CylinderGeometry(1, 1, 1, 14), put = (g, bone, c, at, scale, rot) => b.add(g, c, { bone, at, scale, rot });
    // ขวาเท้าเปล่าทาเล็บใส่กำไล ซ้ายใส่ส้นสูงอยู่ข้างเดียว
    put(ball, 11, SKIN, [0, -.004, .060], [.126, .106, .215]); put(tube, 11, SKIN, [0, .080, -.03], [.114, .11, .114]); put(new T.TorusGeometry(.122, .026, 5, 16).rotateX(Math.PI / 2), 11, GOLD, [0, .10, -.03], [1, 1, 1]);
    for (let i = 0; i < 4; i++) { put(ball, 11, SKIN, [.072 - i * .046, -.030, .268 - i * .018], [i ? .034 : .050, .040, .052]); put(ball, 11, ROSE, [.072 - i * .046, -.004, .300 - i * .018], [.022, .018, .020]); }
    put(ball, 14, SKIN, [0, .005, .060], [.126, .110, .215], [.12, 0, 0]); put(tube, 14, SKIN, [0, .080, -.03], [.114, .10, .114]); heel(b, T, 14, 14, [0, -.090, .060], .98);
    heel(b, T, 15, 16, [0, 0, 0], 1.08, HUB);
    // โรลม้วนผมของท่านแม่: ดาวมีวงแหวนดวงเล็กลอยข้างหัว
    put(ball, 2, ROSE, [.36, .56, -.06], [.075, .075, .075]); put(new T.TorusGeometry(.125, .016, 4, 18).rotateX(1.25).rotateZ(.4), 2, PEARL, [.36, .56, -.06], [1, 1, 1]);
  },
  // รองเท้าลอยเหนือมือ ไม่เคยแตะมือ   ตอนตีหันพื้นใส่เขาเหมือนมีขาล่องหนเตะ   ปีกหุบกางตามจังหวะง้าง
  weapon(a, { T, P, R, M, g, d, k, dt }) {
    const q = a.sky ||= { x: new T.Vector3(), y: new T.Vector3(0, 1, 0), z: new T.Vector3(0, 0, 1), p: g.clone(), ty: new T.Vector3(), tz: new T.Vector3(), tp: new T.Vector3(), w: new T.Matrix4(), s: 1, wide: 1, tall: 1, up: new T.Vector3(0, 1, 0), f: new T.Vector3(), l: new T.Vector3() };
    const st = k ? k.st : FOOT, mv = a.skyMove || '', t = a.skyT || 0, time = a.time || 0; if (st !== FOOT || a.skySit) { M[15].makeScale(0, 0, 0).setPosition(g); M[16].copy(M[15]); q.p.copy(g); return; }
    const F = q.f.set(0, 0, 1).transformDirection(R); let s = 1, wide = .66 + Math.sin(time * 2.2) * .10, tall = .85, snap = .30; q.ty.copy(q.up).addScaledVector(F, Math.sin(time * 1.7) * .10); q.tz.copy(F).applyAxisAngle(q.up, Math.sin(time * .9) * .35); q.tp.copy(g).addScaledVector(q.up, .20 + Math.sin(time * 2.4) * .025);
    const foot = i => q.tp.set(P[i], P[i + 1], P[i + 2]).applyMatrix4(R);
    if (a.skyMove === undefined) { q.tz.copy(F).applyAxisAngle(q.up, -1.25).addScaledVector(q.up, .25); q.tp.copy(g).addScaledVector(q.up, .16).addScaledVector(F, .10); s = .92; wide = .34; tall = .62; snap = 1; } // รูปการ์ด: หันข้างให้เห็นส้นกับปีกครบ
    else if (mv === 'flip_d' && t > 4 && t < 30) { foot(18).lerp(q.l.set(P[21], P[22], P[23]).applyMatrix4(R), .5); q.tp.addScaledVector(q.up, -.10); q.ty.copy(q.up); q.tz.copy(F); s = 1.55; wide = 1.05; tall = .55 + Math.sin(time * 40) * .10; snap = .6; }
    else if (mv === 'flip_j') { foot(18); q.tp.addScaledVector(q.up, -.10); q.ty.copy(q.up).addScaledVector(F, .75).normalize(); q.tz.copy(F).addScaledVector(q.up, -.6); s = 1.6; wide = 1.1; tall = 1.25; snap = .6; }
    else if (['flip_s', 'flip_v', 'flip_u'].includes(mv) && t < 17 || mv === 'flip_h') { const u = clamp(t / 17, 0, 1), c = mv === 'flip_h' ? k.c : 0; q.tp.copy(g).addScaledVector(q.up, .26 + u * .10 + c * .05); q.ty.copy(q.up).addScaledVector(F, -.45 * u); q.tz.copy(F).addScaledVector(q.up, .45 * u); s = 1 + u * .16 + c * .13; wide = .25 + u * 1.0 + c * .10; tall = .55 + u * .75 + c * .10; if (mv === 'flip_h') q.tz.applyAxisAngle(q.up, t * (.10 + c * .05)); }
    else if (mv === 'flip_r' && t < 17) { const v = t / 17 * 7.2; q.tp.copy(a.at).addScaledVector(q.up, .55 + t * .012); q.tz.copy(F).applyAxisAngle(q.up, v); q.tp.addScaledVector(q.tz, .74); q.tz.applyAxisAngle(q.up, 1.4); wide = 1.1; snap = .6; s = 1.12; }
    else if (mv.startsWith('flip_k')) { q.tz.copy(F).applyAxisAngle(q.up, time * 5.5); q.tp.copy(a.at).addScaledVector(q.up, 1.0).addScaledVector(q.tz, .80); q.tz.applyAxisAngle(q.up, 1.5); wide = 1; snap = .5; }
    else if (mv === 'flip_g' && t < 24 || mv === 'flip_g2' && t < 4) { q.tp.copy(g).addScaledVector(F, .22).addScaledVector(q.up, .10); q.ty.copy(F).negate(); q.tz.copy(q.up).negate(); s = 1.55; wide = 1.7; tall = .8; snap = .7; }
    else if (a.skyHit) { q.tp.copy(g).addScaledVector(d, .30); q.ty.copy(d).negate(); q.tz.copy(q.up).addScaledVector(d, -d.y); if (q.tz.lengthSq() < .05) q.tz.copy(F).negate(); s = 1.22; wide = 1; tall = 1.05; snap = .8; }
    else if (a.skyFlap > 0) { a.skyFlap -= dt; wide = 1.15; tall = .5 + Math.sin(time * 30) * .8; }
    const u = 1 - (1 - snap) ** (dt * 60); if (q.p.distanceToSquared(q.tp) > 9) q.p.copy(q.tp); q.p.lerp(q.tp, u); q.y.lerp(q.ty, u); q.z.lerp(q.tz, u); q.y.normalize(); q.z.addScaledVector(q.y, -q.z.dot(q.y)); if (q.z.lengthSq() < .01) q.z.copy(F); q.z.normalize(); q.x.crossVectors(q.y, q.z).normalize(); q.s += (s - q.s) * u; q.wide += (wide - q.wide) * u; q.tall += (tall - q.tall) * u;
    M[15].makeBasis(q.x, q.y, q.z).scale(q.f.setScalar(q.s)).setPosition(q.p); M[16].copy(M[15]).multiply(q.w.makeTranslation(HUB[0] * 1.08, HUB[1] * 1.08, HUB[2] * 1.08)).multiply(q.w.makeScale(q.wide, q.tall, .55 + q.wide * .45));
  },
  // โดนแล้วไม่ใช่ดาวกระแทก แต่ฟ้าตรงนั้นฉีก เห็นกลางคืนข้างหลัง แล้วกลุ่มดาวกางออก
  hitFx(fx, e, { p, d, S, lv, q }) {
    const [w, r, g] = this.tint, n = tintN ||= new w.constructor(NIGHT), side = (e.dx >= 0 ? 0 : Math.PI) + rnd(-.35, .35), add = (k, a, b, life, o) => fx.add({ k, p, w: a, h: a, w1: b, h1: b, life, s: rnd(0, 1), ca: w, cb: n, z: 8, pull: .4, ...o });
    add('sky_moon', S * .6, S * (lv > 1 ? 1.05 : 1.15), .18 + lv * .05, { rot: e.react === 'launch' ? 1.57 : side });
    add('sky_tear', S * .5, S * (1.0 + lv * .16), .20 + lv * .05, { rot: rnd(-.25, .25), z: 9, pull: .55 }); add('cross', S * 1.7, null, .10, { h: S * .7, w1: null, h1: null, rot: rnd(-.4, .4), ca: w, cb: g, z: 10, pull: .6 });
    add('sky_mark', S * .34, S * .30, .16 + lv * .05, { h: S * .46, h1: S * .40, rot: rnd(-.3, .3), z: 9.5, pull: .65 });
    if (lv > 1) { add('sky_net', S * .7, S * 1.7, .34 + lv * .06, { rot: rnd(0, 6), z: 7 }); if (!['flip_f3', 'flip_f6', 'flip_j'].includes(e.move)) add('sky_net', .6, S * 1.7, .45 + lv * .05, { p: p.clone().setY(.045), mode: 'ground', rot: rnd(0, 6), z: 1, pull: 0 }); }
    if (lv > 2) { add('sky_beam', .6, .5, .36, { p: p.clone().setY(3), h: 3, h1: 3, cb: r, z: 3, pull: -.4 }); add('sky_tear', S * .6, S * 1.8, .18, { z: 6.5, pull: -.2, rot: .785 }); fx.dust(e.x, e.z, 7, 5.6, .30); if (!fx.soft) FRAME.t = .16; } else if (lv === 2) fx.dust(e.x, e.z, 3, 3, .24);
    for (let i = 0; i < (4 + lv * 5) * q; i++) { const s = rnd(.06, .12) * (1 + lv * .1), v = d.clone().multiplyScalar(rnd(2, 8) * (1 + lv * .2)); v.x += rnd(-2.6, 2.6); v.y += rnd(.5, 4.5); v.z += rnd(-2.6, 2.6); fx.add({ k: i % 5 ? 'sky_blade' : 'sky_tear', p, v, g: 5, drag: 2.2, w: s, h: s * (i % 5 ? 2.1 : 1), w1: s * .7, h1: s * (i % 5 ? 1.5 : .7), life: rnd(.35, .75), rot: rnd(0, 6), dr: rnd(-6, 6), s: rnd(0, 1), ca: i % 3 ? w : g, cb: i % 3 ? r : n, z: 6 }); }
    for (let i = 0; i < (4 + lv * 4) * q; i++) { const v = d.clone().multiplyScalar(rnd(6, 13) * (1 + lv * .2)); v.x += rnd(-4, 4); v.y += rnd(-2, 5); v.z += rnd(-4, 4); fx.add({ k: 'streak', p, v, drag: 7, w: rnd(.2, .4) * (1 + lv * .2), h: rnd(.02, .036), life: rnd(.14, .28), mode: 'along', ca: w, cb: i % 2 ? r : n, z: 7 }); }
    return true;
  },
  ev: {
    toss(V, e) { const s = V.snd, c = paint(V), a = V.acts[e.id]; if (!e.big) { bell(s, note(3), .14); wing(s, .34); } put(V, 'sky_moon', e.x, 1.25, e.z, .3, e.big ? .95 : .60, .24, { rot: e.dx > 0 ? 0 : Math.PI, z: 5 }); blades(V, e.x, 1.25, e.z, e.dx, e.dz, e.big ? 9 : 5, .7); if (a) a.jolt?.(-3, 0);
      if (e.big) { knell(s); V.tag({ x: e.x, y: 2, z: e.z }, 'สาม! ตัดสินแล้ว!', good(e, 1)); V.shake(.25); mum(e.id, 1); seat(e.id).flick = 1; net(V, e.x, .05, e.z, 2, .5); V.fx.add({ k: 'sky_net', p: vec(V, e.x, 1.3, e.z), n: vec(V, e.dx, 0, e.dz), mode: 'wall', w: .4, h: .4, w1: 1.4, h1: 1.4, life: .32, ca: c.p, cb: c.r, z: 5 }); } },
    count(V, e) { const s = V.snd, f = V.w.f[e.id]; bell(s, note(e.n * 2 - 2), .10 + e.n * .01, 1.1); choir(s, [0, 131, 165, 196][e.n], .03 + e.n * .01, .7); boom(s, .10 * e.n); V.tag(HEAD(V, e, 1.5), ['', 'ท่านแม่นับ หนึ่ง', 'ท่านแม่นับ สอง', 'ครั้งสุดท้ายแล้วนะ'][e.n], good(e, 1)); mum(e.id, [0, .52, .76, 1][e.n]); net(V, f.x, .05, f.z, .8 + e.n * .4, .45); },
    call(V, e) { const s = V.snd, f = V.w.f[e.id]; bell(s, 1175, .12, .35); bell(s, 1568, .10, .35, .09); V.tag(HEAD(V, e), e.ok ? 'กลับมาหาแม่' : 'รองเท้าหาย!?', e.ok ? good(e, 1) : good(e, 0)); if (e.ok) { const c = paint(V), dx = f.x - e.x, dz = f.z - e.z, l = Math.hypot(dx, dz) || 1; V.fx.add({ k: 'streak', p: vec(V, (f.x + e.x) / 2, .9, (f.z + e.z) / 2), dir: vec(V, dx / l, .15, dz / l), w: l / 2, h: .05, life: .26, mode: 'along', ca: c.p, cb: c.r, z: 6 }); put(V, 'sky_tear', e.x, .8, e.z, .7, .2, .22, { rot: .785 }); blades(V, e.x, .6, e.z, 0, 0, 5); } },
    catch(V, e) { const s = V.snd; tok(s, .8, 1.3); bell(s, note(1 + e.n), .22, .6); V.hitAt.set(e.x, 1.3, e.z); V.tag({ x: e.x, y: 1.9, z: e.z }, e.n > 1 ? `โต้ ${e.n}!` : 'รับได้!', e.to ? 0 : 1); put(V, 'sky_net', e.x, 1.4, e.z, 1.5, .5, .24, { z: 7, pull: .3 }); put(V, 'sky_tear', e.x, 1.6, e.z, .2, .9, .2, { z: 8, pull: .4 }); V.shake(.12); if (e.n > 2) V.lines(.35); },
    return(V, e) { wing(V.snd, .32, 1 + e.n * .12); bell(V.snd, note(2 + e.n), .12); put(V, 'sky_moon', e.x, 1.25, e.z, .3, .6 + e.n * .06, .22, { rot: e.dx > 0 ? 0 : Math.PI, z: 5 }); blades(V, e.x, 1.2, e.z, e.dx, e.dz, 4, .8); },
    turn(V, e) { V.tag({ x: e.x, y: 1.6, z: e.z }, 'ตีกลับ!', good(e, 0)); },
    again(V, e) { V.tag({ x: e.x, y: 1.4, z: e.z }, 'อุทธรณ์ไม่ได้!', good(e, 1)); net(V, e.x, .06, e.z, 1.3, .4); bell(V.snd, 587, .14); },
    home(V, e) { const a = V.acts[e.id], g = a.tip; bell(V.snd, 1397, .10, .3); wing(V.snd, .14, 1.4); a.skyFlap = .45; if (g) put(V, 'sky_tear', g.x, g.y + .15, g.z, .5, .12, .18, { z: 4 }); }, // เกาะมือเหมือนเหยี่ยว สะบัดปีกสองที
    wear(V, e) { bell(V.snd, 1175, .10, .3); V.acts[e.id].skyFlap = .3; },
    drop(V, e) { tok(V.snd, .3, .9); net(V, e.x, .035, e.z, .7, .35); V.fx.dust(e.x, e.z, 2, 1.4, .13); },
    swat(V, e) { tok(V.snd, .55, 1.2); wing(V.snd, .3, 1.5); V.tag({ x: e.x, y: 1.2, z: e.z }, 'ปัดตก!', good(e, 0)); blades(V, e.x, .7, e.z, 0, 0, 9); },
    lost(V, e) { bell(V.snd, 2093, .16, .9, .18); if (V.snd.ready()) V.snd.tone(1600, 260, .5, .09, { dirty: false, wet: .5 }); V.tag({ x: e.x * .92, y: .9, z: e.z * .92 }, 'กลายเป็นดาวตก', good(e, 0)); beam(V, e.x, e.z, .22, 2.4, .5); put(V, 'sky_tear', e.x * 1.1, .3, e.z * 1.1, .1, .8, .4, { z: 6 }); },
    fresh(V, e) { choir(V.snd, 262, .09, .6); bell(V.snd, 1047, .14); V.tag(HEAD(V, e), 'ท่านแม่ส่งคู่สำรองมา', good(e, 1)); beam(V, e.x, e.z, .5, 2.6, .55); blades(V, e.x, 2, e.z, 0, 0, 7, .4); mum(e.id, .52); V.acts[e.id].skyFlap = .5; },
    bonk(V, e) { tok(V.snd, .8, .7); bell(V.snd, 349, .18, .5); V.tag(HEAD(V, e), 'โป๊ก! ผิดคนครับแม่', good(e, 0)); V.acts[e.id].jolt?.(0, 5); for (let i = 0; i < 3; i++) put(V, 'sky_tear', e.x + Math.sin(i * 2.1) * .3, 2, e.z + Math.cos(i * 2.1) * .3, .24, .08, .5, { t: -i * .05, z: 6 }); },
    trip(V, e) { tok(V.snd, .6, .6); if (V.snd.ready()) V.snd.tone(300, 900, .18, .12, { dirty: false, wet: .3 }); V.tag({ x: e.x, y: 1.5, z: e.z }, 'ลืมว่าไม่ได้ใส่', good(e, 0)); V.fx.dust(e.x, e.z, 7, 4, .22); blades(V, e.x, .4, e.z, 0, 0, 4); },
    slip(V, e) { V.tag({ x: e.x, y: 1.5, z: e.z }, 'ตกส้น!', good(e, 0)); wing(V.snd, .3, 1.6); tok(V.snd, .4, .8); blades(V, e.x, .4, e.z, 0, 0, 5); },
    skid(V, e) { bell(V.snd, 1397, .14, .3); if (V.snd.ready()) V.snd.tone(420, 1500, .20, .14, { dirty: false, wet: .3 }); V.tag({ x: e.x, y: 1.4, z: e.z }, 'สะดุดส้น!', good(e, 1)); net(V, e.x, .05, e.z, 1.1, .35); },
    bat(V, e) { tok(V.snd, .5, 1.5); bell(V.snd, 1175, .14, .4); V.tag({ x: e.x, y: 1.5, z: e.z }, 'ตีกลับ!', e.id ? 0 : 1); put(V, 'sky_tear', e.x, 1.1, e.z, .2, .8, .18, { z: 8 }); },
    mum(V, e) { const s = V.snd, f = V.w.f[e.id]; mum(e.id, 1); seat(e.id).hold = 1; V.hitAt.set(f.x, 1.5, f.z); V.lines(.5, 2.6); if (!V.fx.soft && star(V.w, e.id)) FRAME.t = .30; V.flash([[-1, 60], [1, 45]]); V.call('ท่านแม่ลงมาเอง!', 1); V.shake(.6); boom(s, 1.1); choir(s, 131, .16, 1.6); choir(s, 196, .10, 1.4, .12); [0, 2, 4, 7].forEach((n, i) => bell(s, note(n), .13, 1, i * .07)); beam(V, f.x, f.z, .8, 3.6, .5); net(V, f.x, .05, f.z, 2.8, .55); blades(V, f.x, 1.2, f.z, 0, 0, 14); },
    shelf(V, e) { const s = V.snd, q = seat(e.id), c = paint(V); q.flick = 1; q.hold = 1; bell(s, note(rnd(2, 6) | 0), .15, .5); wing(s, .24, e.last ? .6 : 1.3); const y = e.last ? 3.2 : 2.3, S = e.last ? crowd(V.w) ? 1.1 : 1.8 : crowd(V.w) ? .6 : .85; put(V, 'sky_tear', e.x, y, e.z, .15, S * 1.1, .34, { rot: .785, z: 1, life: .4 }); put(V, 'sky_net', e.x, y, e.z, S * .4, S, .34, { z: 1.1, cb: c.r }); // ประตูดาวเปิดกลางอากาศ
      if (e.last) { choir(s, 262, .16, 1); boom(s, .8); V.tag({ x: e.x, y: 2.6, z: e.z }, 'คู่โปรดของท่านแม่!', good(e, 1)); V.shake(.35); } },
    mumoff(V, e) { V.tag(HEAD(V, e), 'ท่านแม่ไปดูละครต่อ', good(e, 0)); seat(e.id).hold = 0; wing(V.snd, .3, .5); },
  },
  swing(V, e, m) {
    const s = V.snd, id = e.move; if (id === 'flip_k') { choir(s, 220, .07, .5); return true; } if (m.parry) { wing(s, .3, 1.7); bell(s, 1397, .08, .25); return true; } if (id === 'flip_y') return true;
    if (id === 'flip_u') { choir(s, 98, .14, .45); if (s.ready()) { s.tone(196, 784, .45, .10, { type: 'triangle', dirty: false, a: .15, wet: .7 }); s.noise(600, 5200, .42, .10, { q: 2, a: .3, wet: .5 }); } return true; }
    if (m.from > 16) { wing(s, .20, .8); if (s.ready()) s.tone(392, 784, .26, .07, { type: 'triangle', dirty: false, a: .12, wet: .6 }); return true; } if (V.w.f[e.id]?.k?.c > 2 && id === 'flip_s') return true; wing(s, m.lv > 1 ? .34 : .22, m.lv > 1 ? .8 : 1.2); if (s.ready()) s.tone(1760, 2640, .06, .05, { dirty: false, wet: .4 }); return true;
  },
  slam(V, e) { const s = V.snd; tok(s, 1, .7); boom(s, .9); bell(s, 392, .2, .9); beam(V, e.x, e.z, .8, 3, .4); put(V, 'sky_tear', e.x, .06, e.z, .5, 2.4, .5, { mode: 'ground', z: 1.4, rot: .3 }); net(V, e.x, .05, e.z, 2.4, .6); mark(V, e.x, e.z, rnd(-.4, .4), .6, 1.8); blades(V, e.x, .3, e.z, 0, 0, 10); },
  move(V, f, a, t, id) {
    const x = Math.sin(f.face), z = Math.cos(f.face), c = paint(V);
    if ((id === 'flip_1' && t === 5) || (id === 'flip_2' && t === 6)) put(V, 'sky_moon', f.x + x * .7, 1.25, f.z + z * .7, .3, .55, .15, { rot: x > 0 ? 0 : Math.PI, z: 5 });
    if (id === 'flip_3') { if (t === 9) { V.fx.add({ k: 'sky_moon', p: vec(V, f.x + x * .75, 1.35, f.z + z * .75), w: .4, h: .6, w1: .62, h1: 1.15, life: .28, rot: x > 0 ? .25 : Math.PI - .25, s: rnd(0, 1), ca: c.p, cb: c.n, z: 5 }); tok(V.snd, .3, 1.4); } if (t > 9 && t < 16) blades(V, f.x + x * .8, .4 + (t - 9) * .3, f.z + z * .8, 0, 0, 2, .3); }
    if (id === 'flip_b' && t === 6) { net(V, f.x, .05, f.z, 1.1, .35); put(V, 'sky_moon', f.x + x * .75, 1.05, f.z + z * .75, .2, .45, .16, { rot: x > 0 ? 0 : Math.PI, z: 5 }); }
    if (id === 'flip_d' && t > 9 && t < 24) { if (t % 2 === 0) V.fx.add({ k: 'sky_veil', p: vec(V, f.x - x * .5, .62, f.z - z * .5), n: vec(V, z, 0, -x), mode: 'wall', w: .62, h: .56, w1: .75, h1: 1.0, life: .55, s: t * .13, ca: c.r, cb: c.n, z: 2 }); if (t % 4 === 0) blades(V, f.x, .3, f.z, -x, -z, 2, .6); if (t === 10) wing(V.snd, .4, .6); if (t % 5 === 0) bell(V.snd, note((t / 5) | 0), .07, .3); }
    if (id === 'flip_r' && t < 17 && t % 3 === 0) put(V, 'sky_moon', f.x, .7 + t * .012, f.z, .75, .95, .20, { mode: 'ground', rot: -f.face - t * .42, z: 2 });
    if (id === 'flip_r' && t === 17) put(V, 'sky_moon', f.x + x * .6, 1.15, f.z + z * .6, .35, .85, .24, { rot: x > 0 ? -.3 : Math.PI + .3, z: 5 });
    if (id === 'flip_j' && t > 11 && f.y > .2 && t % 3 === 0) V.fx.add({ k: 'streak', p: vec(V, f.x + rnd(-.3, .3), f.y + 1.6, f.z + rnd(-.3, .3)), dir: vec(V, 0, 1, 0), w: .7, h: .04, life: .16, mode: 'along', ca: c.p, cb: c.r, z: 5 });
    if (id === 'flip_g' && t === 2) { const n = vec(V, x, 0, z); put(V, 'sky_net', f.x + x * .85, 1.15, f.z + z * .85, .5, .95, .34, { n, mode: 'wall', z: 5, cb: c.r }); }
    if (id === 'flip_g2' && t === 6) { put(V, 'sky_mark', f.x + x * 1.25, 1.6, f.z + z * 1.25, .7, .34, .26, { tall: 1.3, z: 9, pull: .5 }); bell(V.snd, 1397, .2, .5); }
    if (id === 'flip_k') { if (t % 9 === 0) net(V, f.x, .05, f.z, .9, .32); if (t === 6) V.fx.add({ k: 'sky_beam', p: vec(V, f.x, 2.6, f.z), w: .34, h: 2.6, w1: .10, h1: 2.6, life: .26, s: rnd(0, 1), ca: c.p, cb: c.r, z: 1 }); }
    if (id === 'flip_k2' && t === 5) { mum(f.id, .9); V.fx.add({ k: 'sky_eye', p: vec(V, f.x - x * .2, 2.25, f.z - z * .2), w: 1.25, h: 1.25, life: .62, s: rnd(0, 1), ca: c.g, cb: c.n, z: 6 }); choir(V.snd, 147, .14, .7); }
    if (id === 'flip_k2' && t === 10) { boom(V.snd, .8); for (const k of [.9, 1.7, 2.5]) V.fx.add({ k: 'sky_moon', p: vec(V, f.x + x * k, 1.15, f.z + z * k), w: .25, h: .25, w1: .30 + k * .22, h1: .40 + k * .30, rot: x > 0 ? 0 : Math.PI, life: .30, t: -k * .035, s: k, ca: k > 2 ? c.r : c.p, cb: c.n, z: 5 }); }
    if (id === 'flip_h' && !f.k.go && t > 8) { if (t % 6 === 0 && a.sky) { const an = rnd(0, TAU), q = a.sky.p; V.fx.add({ k: 'streak', p: vec(V, q.x + Math.sin(an) * 1.1, q.y + Math.cos(an) * 1.1, q.z), v: vec(V, -Math.sin(an) * 5.5, -Math.cos(an) * 5.5, 0), w: .16, h: .026, life: .18, mode: 'along', ca: c.p, cb: c.r, z: 5 }); } if (t % 22 === 0) net(V, f.x, .05, f.z, 1 + f.k.c * .35, .5); }
    if (id === 'flip_u' && t < 28 && t % 4 === 0) { const an = rnd(0, TAU); put(V, 'sky_blade', f.x + Math.sin(an) * 1.2, .2, f.z + Math.cos(an) * 1.2, .07, .05, .5, { v: vec(V, -Math.sin(an) * 1.4, 4.5, -Math.cos(an) * 1.4), tall: 2, cb: c.r }); }
  },
  tick(V, f, a) {
    const k = f.k, c = paint(V), n = V.w.tick, q = seat(f.id); a.skySit = f.st === 'win'; a.skyMove = f.st === 'atk' ? f.move : f.st === 'guard' ? 'flip_g' : ''; a.skyT = f.st === 'guard' ? 5 : f.t; a.skyHit = f.st === 'atk' && ['flip_1', 'flip_2', 'flip_3', 'flip_g2', 'flip_s', 'flip_v', 'flip_y'].includes(f.move);
    const s = (k.st === OUT || k.st === BACK || k.st === FOE) && V.w.shots.find(x => x.n === k.n);
    if (s) { const big = s.move === 'flip_f3', hot = big || k.st === FOE; if (n % 14 === 0) wing(V.snd, .13, .8 + s.k * .4); if (n % (big ? 3 : 6) === 0) V.fx.add({ k: n % 12 ? 'sky_blade' : 'sky_tear', p: vec(V, s.x, 1.1, s.z), v: vec(V, rnd(-.5, .5), rnd(.1, .8), rnd(-.5, .5)), g: 1.6, w: .06, h: n % 12 ? .13 : .08, life: .55, rot: rnd(0, 6), dr: 4, ca: c.p, cb: hot ? c.r : c.n, z: 3 }); if (big && n % 5 === 0) V.fx.add({ k: 'sky_moon', p: vec(V, s.x, 1.1, s.z), w: .5, h: .5, w1: .95, h1: .95, rot: s.dx > 0 ? 0 : Math.PI, life: .22, s: rnd(0, 1), ca: c.r, cb: c.n, z: 2 }); }
    if (k.st === FLOOR && k.t > HOME && n % 14 === 0) { wing(V.snd, .16, 1.7); blades(V, k.x, .3, k.z, 0, 0, 1, .3); }
    // เขาตกฉากเพราะเรา: ฟ้าประทับตรา แล้วเขากลายเป็นดาว
    for (const o of V.w.f) if (o !== f) { const h = q.hot[o.id]; if (h?.on && n - h.at < 260 && (o.out ? o.outBy === 'fall' : o.st === 'fall' && o.y < -3.5)) { h.on = 0; mum(f.id, 1); q.flick = 1; const [x, z] = eyes.rim(V.w, o.x, o.z, .4); beam(V, x, z, 1.0, 4.4, .8); put(V, 'sky_mark', x, 1.7, z, 1.5, .8, .95, { tall: 1.25, z: 8 }); put(V, 'sky_net', x, 1.7, z, .5, 1.9, .8, { z: 7 }); blades(V, x, .6, z, 0, 0, 14); boom(V.snd, .8); bell(V.snd, 2093, .2, 1.4, .35); V.tag({ x: x * .85, y: 1.6, z: z * .85 }, 'ไล่ออกจากบ้าน!', f.id ? 0 : 1); } if (!o.out && n % 60 === 0 && h && n - h.at > 260) h.on = 0; }
  },
  hit(V, e) {
    const s = V.snd, q = seat(e.id); q.hot[e.to] = { at: V.w.tick, on: 1 }; tok(s, .36 + e.lv * .11, 1.15 - e.lv * .12); bell(s, note((e.combo || 1) + e.lv - 1), .10 + e.lv * .035, .3 + e.lv * .2); if (e.lv > 2) choir(s, 165, .10, .6);
    if (e.move === 'flip_f3' || e.move === 'flip_f6') { V.tag({ x: e.x, y: 1.9, z: e.z }, charge(), good(e, 1)); net(V, e.x, .05, e.z, 3, .7); mark(V, e.x, e.z, rnd(-.4, .4), .8, 1.8); } else if (e.lv > 1) V.tag({ x: e.x, y: 1.8, z: e.z }, ['ผิด!', 'เตือนแล้ว!', 'อย่าเถียง!'][V.w.tick % 3], good(e, 1));
  },
  glow(G, f, t, time) { if (f.st === 'atk' && f.move === 'flip_h' && !f.k.go) G.set(f.k.c > 2 ? ROSE : '#8f7bff').multiplyScalar(.10 + .10 * f.k.c + .05 * Math.sin(time * 18)); },
  pips: f => f.k ? f.k.c : 0,

  /* ---------- รองเท้าที่บินอยู่ ริบบิ้นจากปลายปีก เส้นกลุ่มดาวบอกทาง วงบอกจังหวะรับ ท่านแม่บนฟ้า และภาพแทรกดวงตา ---------- */
  field({ T, i, scene, cam, shared, add, PLAIN }) {
    const bd = new Build(); heel(bd, T, 0, 1); const geo = bd.done(), me = seat(i); Object.assign(me, { up: 0, want: 0, hold: 0, flick: 0, night: 0, cut: 0 });
    // uW: ปีกกระพือกี่เรเดียน กางแค่ไหน ยืดแค่ไหน
    const VS = `attribute vec3 color, sn; attribute float bone; uniform float uOut; uniform vec2 uRes; uniform vec3 uW; varying vec3 vN, vC, vW; void main(){ vC = color; vec3 q = position, n = normal, o = sn;
      if (bone > .5) { vec3 h = vec3(${HUB.map(v => v.toFixed(3))}); q -= h; float s = sign(q.x), a = uW.x * s, c = cos(a), d = sin(a); q *= vec3(uW.y, uW.z, .55 + uW.y * .45); mat2 m = mat2(c, d, -d, c); q.xy = m * q.xy; n.xy = m * n.xy; o.xy = m * o.xy; q += h; }
      vec4 w = modelMatrix * vec4(q, 1.); vN = normalize(mat3(modelMatrix) * n); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;
      #ifdef OUTLINE
      vec2 d2 = (projectionMatrix * viewMatrix * vec4(normalize(mat3(modelMatrix) * o + 1e-6), 0.)).xy; gl_Position.xy += normalize(d2 + 1e-5) * uOut / uRes * 2. * min(gl_Position.w, 7.5);
      #endif
    }`, FS = `precision highp float; uniform float uInk; uniform vec2 uRes; varying vec3 vN, vC, vW; ${SHADE} float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main(){
        #ifdef OUTLINE
        gl_FragColor = vec4(uInk > .5 ? vec3(1.) : uInk < -.5 ? vec3(0.) : vec3(.10, .06, .22), 1.); return;
        #endif
        vec3 N = normalize(vN), V = normalize(cameraPosition - vW); float d = dot(N, ${LIGHT}), rim = 1. - max(dot(N, V), 0.); if (abs(uInk) > .5) { gl_FragColor = vec4(inkBody(vC, d, rim), 1.); return; }
        vec3 c = toon(vC, max(d, .28), 0., vW.y); if (vC.b > vC.r * 1.8) { vec2 g = gl_FragCoord.xy / uRes.y * 60.; c = mix(vC * 1.15, vec3(1., .95, .88), step(.80, h2(floor(g))) * smoothstep(.40, .15, length(fract(g) - .5))); } gl_FragColor = vec4(c, 1.); }`; // ตัวรองเท้าเป็นช่องมองเห็นดาว
    const base = [[{ OUTLINE: 1 }, T.BackSide], [{}, T.DoubleSide]].map(([defines, side]) => new T.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: { ...shared, uW: { value: new T.Vector3() } }, defines, side }));
    const pair = () => { const W = { value: new T.Vector3(0, 1, 1) }, H = base.map(mt => { const mm = mt.clone(); mm.uniforms = { ...shared, uW: W }; const m = new T.Mesh(geo, mm); m.frustumCulled = false; m.visible = false; m.matrixAutoUpdate = false; scene.add(m); return m; }); H.W = W.value; return H; };
    const shoes = Array.from({ length: 8 }, pair), Mx = new T.Matrix4(), eu = new T.Euler(0, 0, 0, 'YXZ');
    // yaw หันไปทางไหน pitch ก้มเงย roll เอียงปีก  o: flap wide tall
    const put = (H, x, y, z, yaw, pitch, roll, s, flap, wide = 1, tall = 1) => { Mx.makeRotationFromEuler(eu.set(pitch, yaw, roll)).scale(sc.setScalar(s)).setPosition(x, y, z); H.W.set(flap, wide, tall); for (const m of H) { m.visible = true; m.matrix.copy(Mx); m.matrixWorld.copy(Mx); } }, sc = new T.Vector3();
    // uA.x: 0 เงา  1 วงบอกจังหวะรับ  2 เข็มทิศรอบรองเท้าที่รออยู่บนพื้น   uA.z = รับได้แล้ว
    const disc = () => { const m = add(new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), PLAIN, `varying vec2 vU; uniform vec3 uA; void main(){ if (abs(uInk) > .5) discard; vec2 p = (vU * 2. - 1.) * 1.06; float r = length(p), e = fwidth(r) * 1.4, a; vec3 c = vec3(.13, .08, .34);
      if (uA.x < .5) a = smoothstep(e, -e, r - .8) * .36; else { float q = uTime * (uA.x > 1.5 ? .7 : -1.4), cs = cos(q), sn = sin(q); vec2 z = mat2(cs, sn, -sn, cs) * p; float an = atan(z.y, z.x), n = 4., f = abs(fract(an / 6.28318 * n) - .5) * 2., tip = mix(.50, 1.0, pow(f, 5.)), ring = uA.x > 1.5 ? .50 : .86; float d = uA.x > 1.5 ? max(r - tip, .40 - r) : max(r - .90, .72 - length(z - vec2(.13, 0.)));
        a = smoothstep(e, -e, d - .035); c = d < 0. ? (uA.z > .5 ? mix(vec3(1., .30, .55), vec3(1.), step(.5, fract(uTime * 9.))) : uA.x > 1.5 ? vec3(1., .83, .48) : vec3(1., .95, .90)) : vec3(.14, .10, .37); }
      if (a < .04) discard; gl_FragColor = vec4(c, a); }`); m.renderOrder = 1; return m; };
    const shade = Array.from({ length: 8 }, disc), timing = disc();
    // แถบต่อเนื่อง: ใช้ทั้งเส้นบอกทางบนพื้นและริบบิ้นตามหลังรองเท้า
    const band = (strips, n, frag, vert = '') => { const g = new T.BufferGeometry(), ix = [], dyn = (k, s) => { const a = new T.BufferAttribute(new Float32Array(strips * n * 2 * s), s).setUsage(T.DynamicDrawUsage); g.setAttribute(k, a); return a; }, P = dyn('position', 3), U = dyn('aU', 3); for (let s = 0; s < strips; s++) for (let j = 0; j < n - 1; j++) { const o = (s * n + j) * 2; ix.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } g.setIndex(ix); const m = add(g, `attribute vec3 aU; varying vec3 vU; varying vec4 vS; void main(){ vU = aU; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`, `varying vec3 vU; uniform vec3 uA; void main(){ if (abs(uInk) > .5) discard; ${frag} }`); return { m, P, U, n, strips, used: 0 }; };
    const path = band(1, 40, `if (vU.x > uA.x) discard; float x = (fract(vU.x / .44) - .5) * 2.4, y = vU.y, big = vU.z, k = pow(abs(x) + 1e-4, .55) + pow(abs(y) + 1e-4, .55), st = (k - 1.05) * .5, ln = abs(y) - .09, d = min(st, ln); vec3 rim = vec3(.14, .10, .37), c = d < 0. ? mix(vec3(1., .95, .90), vec3(1., .44, .66), big) : rim; if (d > .085) discard; gl_FragColor = vec4(c, .96);`); path.m.renderOrder = 1;
    const rib = band(11, 18, `float y = abs(vU.y), w = 1. - vU.x, k = vU.z; vec3 c; float a = .95; if (k > 1.5) { float tr = 1. - .55 * vU.x - .22 * noise(vec2(vU.x * 9. - uTime * 6., vU.y * 3.)); if (y > tr) discard; vec2 g = gl_FragCoord.xy / uRes.y * 52.; c = mix(vec3(.14, .10, .37), vec3(.55, .20, .62), smoothstep(.4, .8, noise(g * .15 + uTime))); c = mix(c, vec3(1., .95, .88), step(.84, hash2(floor(g))) * smoothstep(.38, .16, length(fract(g) - .5))); if (y > tr - .16) c = vec3(1., .44, .66); } else { if (y > .25 + .75 * w) discard; c = mix(mix(vec3(1., .95, .90), vec3(1., .44, .66), clamp(vU.x * 1.4 + k * .8, 0., 1.)), vec3(.14, .10, .37), step(.62, y / (.25 + .75 * w))); if (fract(vU.x * 7. + uTime * 3.) < vU.x * .7) discard; } gl_FragColor = vec4(c, a);`); rib.m.renderOrder = 3;
    const A = new T.Vector3(), B = new T.Vector3(), N = new T.Vector3();
    const lay = (b, pts, wid, kind, flatY, uOf) => { if (b.used >= b.strips) return; const o = b.used++ * b.n, L = pts.length; for (let j = 0; j < b.n; j++) { const q = pts[Math.min(j, L - 1)], p0 = pts[Math.max(0, Math.min(j, L - 1) - 1)], p1 = pts[Math.min(L - 1, j + 1)]; A.set(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]); if (flatY) N.set(A.z, 0, -A.x); else N.subVectors(cam.position, B.set(q[0], q[1], q[2])).cross(A); if (N.lengthSq() < 1e-9) N.set(0, 1, 0); N.normalize().multiplyScalar(wid); const v = (o + j) * 2, un = uOf ? uOf(Math.min(j, L - 1)) : Math.min(1, j / Math.max(1, L - 1)); b.P.setXYZ(v, q[0] + N.x, q[1] + N.y, q[2] + N.z); b.P.setXYZ(v + 1, q[0] - N.x, q[1] - N.y, q[2] - N.z); b.U.setXYZ(v, un, 1, kind); b.U.setXYZ(v + 1, un, -1, kind); } };
    const flush = b => { b.m.visible = b.used > 0; if (!b.used) return; b.m.geometry.setDrawRange(0, b.used * (b.n - 1) * 6); b.P.needsUpdate = b.U.needsUpdate = true; };

    /* ---------- ท่านแม่: วาดด้วยสูตรแผ่นเดียว อยู่หลังเกาะหลังหินทั้งหมด ---------- */
    const PEN = `float E(vec2 p, vec2 r){ float a = length(p / r), b = length(p / (r * r)); return a * (a - 1.) / max(b, 1e-4); } float K(vec2 p, vec2 a, vec2 b, float r){ vec2 q = p - a, d = b - a; return length(q - d * clamp(dot(q, d) / dot(d, d), 0., 1.)) - r; }
      void L(inout vec4 o, float d, vec3 c, float w){ float e = fwidth(d) + 1e-5; o = mix(o, vec4(.09, .05, .22, 1.), smoothstep(e, -e, d - w)); o = mix(o, vec4(c, 1.), smoothstep(e, -e, d)); }
      vec3 sky(vec2 p, float k){ float n = noise(p * 2.6 + vec2(uTime * .10, k)) * .6 + noise(p * 6. - uTime * .07) * .4, b = floor(clamp(n * 1.5 - .15 + p.y * .10, 0., .99) * 4.) / 3.; vec3 c = mix(vec3(.17, .11, .43), vec3(.42, .20, .66), smoothstep(0., .5, b)); c = mix(c, vec3(1., .47, .68), smoothstep(.5, 1., b) * .85); vec2 g = p * 13.; float h = hash2(floor(g)); return mix(c, vec3(1., .96, .88), step(.80, h) * smoothstep(.30, .10, length(fract(g) - .5)) * (.6 + .4 * sin(uTime * 3. + h * 40.))); }
      // ตาหนึ่งข้าง หน่วย = ครึ่งความกว้างตา มุมนอกอยู่ทาง +x   o = ลืมแค่ไหน
      void eye(inout vec4 c, vec2 p, float o, float w){ float b = max(0., 1. - p.x * p.x), sl = p.x * .20, u = mix(-.16, .66, o) * b + sl, l = mix(-.16, -.36, o) * b + sl;
        L(c, max(max(p.y - u - .34 - .10 * p.x, u - p.y), abs(p.x + .02) - 1.02), mix(vec3(1., .44, .66), vec3(1., .80, .52), step(.0, p.x + p.y - .5)), 0.);
        if (o > .03) { float d = max(max(p.y - u, l - p.y), abs(p.x) - 1.); L(c, d, vec3(1., .97, .95), w); vec2 q = p - vec2(-.04, .10 + sl); float r = length(q); if (d < 0.) { vec3 ic = mix(vec3(1., .78, .40), vec3(.93, .22, .52), smoothstep(-.35, .35, q.y)); vec2 z = abs(q) + 1e-4; float st = pow(z.x, .55) + pow(z.y, .55) - pow(.34, .55) * 1.1; ic = mix(ic, vec3(.10, .05, .25), step(st, 0.)); ic = mix(ic, vec3(.30, .06, .36), step(.40, r)); ic = mix(ic, vec3(1.), step(length(q - vec2(-.17, .20)), .10)); c.rgb = mix(c.rgb, ic, smoothstep(.49, .47, r)); c.rgb *= mix(1., .72, smoothstep(.26, .16, u - p.y)); } }
        L(c, max(abs(p.y - u) - (.075 + .045 * p.x), abs(p.x + .02) - 1.08), vec3(.10, .05, .24), 0.);
        for (float i = 0.; i < 4.; i += 1.) { float x = .30 + i * .24; vec2 a = vec2(x, mix(-.16, .66, o) * (1. - x * x) + x * .20), t = a + vec2(.14 + i * .07, mix(-.24, .30, o) - i * .02); float hh = clamp(dot(p - a, t - a) / dot(t - a, t - a), 0., 1.); L(c, length(p - mix(a, t, hh)) - .060 * (1. - hh) - .008, vec3(.10, .05, .24), 0.); }
        vec2 br = p - vec2(.10, 1.02 + .20 * p.x - .16 * p.x * p.x); L(c, max(abs(br.y) - .085 * (1.05 - p.x * .55), abs(br.x) - 1.), vec3(.20, .11, .42), 0.); }`;
    // uA: x ลืมตา  y ดีดนิ้ว  z ดุแค่ไหน
    const lady = add(new T.PlaneGeometry(3.6, 3.0), PLAIN, `varying vec2 vU; uniform vec3 uA; ${PEN}
      void planet(inout vec4 o, vec2 p, vec2 c, float r, vec3 col, float k){ p -= c; if (dot(p, p) > r * r * 3.8) return; float a = .45 + k * .5, cs = cos(a), sn = sin(a); vec2 q = mat2(cs, sn, -sn, cs) * p; float ring = abs(E(q, vec2(r * 1.75, r * .48))) - .018; if (q.y > 0.) L(o, ring, vec3(1., .95, .88), .012); vec3 cc = mix(col, col * vec3(.62, .48, .80), step(.12, sin(q.y / r * 7. + k) * .5 + (q.x - q.y) / r * .4)); L(o, length(p) - r, cc, .018); if (q.y <= 0.) L(o, ring, vec3(1., .95, .88), .012); }
      void main(){ vec2 p = (vU - .5) * vec2(3.6, 3.0); vec4 o = vec4(0.); float sw = sin(uTime * .9) * .012;
        vec2 h = p - vec2(sw, sw * .6); // หัวโยกเบาๆ   ทุกส่วนคิดเฉพาะแถวที่มันอยู่ มือถือจะได้ไม่ต้องคิดทั้งแผ่น
        if (h.y > 1.42 || p.x < -1.5 || (p.x < -1.0 && p.y > -.5) || (p.x > 1.0 && p.y > .15)) discard;
        if (h.y > -.62 && abs(h.x) < 1.02) { float hair = min(E(h - vec2(0., .62), vec2(.86, .66)), min(E(h - vec2(-.56, .20), vec2(.34, .66)), E(h - vec2(.56, .20), vec2(.34, .66)))); if (abs(hair) < .10) hair += (noise(h * 5. + vec2(0., uTime * .25)) - .5) * .085; if (hair < .06) L(o, hair, hair < .02 ? sky(h, 1.) : vec3(0.), .022); }
        // ตัวชุด แขนเท้าเอว และผ้ากันเปื้อนลายกลุ่มดาว
        if (p.y < -.05) { if (p.x < -.45) { float arm = min(K(p, vec2(-.72, -.70), vec2(-1.28, -1.24), .15), K(p, vec2(-1.28, -1.24), vec2(-.80, -1.62), .13)); L(o, arm, vec3(.23, .15, .52), .022); } float body = max(abs(p.x) - .82 + .32 * smoothstep(-.95, -.48, p.y) + .10 * smoothstep(-1., -1.5, p.y), p.y + .46 - .16 * abs(p.x)); if (body < .06) L(o, body, body < .02 ? sky(p * 1.3, 5.) : vec3(0.), .022);
        if (abs(p.x) < .62) { L(o, max(abs(p.x) - .14, abs(p.y + .42) - .22), vec3(.84, .76, .94), .02); float bib = max(abs(p.x) - .40, p.y + .86), fr = max(abs(abs(p.x) - .43) - .085 - .03 * abs(sin(p.y * 16.)), p.y + .54); L(o, bib, vec3(1., .95, .91), .02); L(o, fr, vec3(1., .78, .86), .02); vec2 z = abs(p - vec2(0., -1.16)) + 1e-4; L(o, (pow(z.x, .55) + pow(z.y, .55) - .52) * .3, vec3(1., .47, .68), .012);
        float neckl = K(vec2(abs(p.x), p.y), vec2(.0, -.60), vec2(.20, -.44), .022); L(o, neckl, vec3(1., .83, .48), .01); } }
        // หน้า
        if (h.y > -.52 && abs(h.x) < .62 && h.y < .80) { for (float s = -1.; s < 2.; s += 2.) L(o, length(h - vec2(s * .45, .02)) - .055, vec3(1., .83, .48), .015);
        float face = max(E(h - vec2(0., .10), vec2(.445, .50)), dot(vec2(abs(h.x), -h.y), vec2(.78, .62)) - .42); L(o, face, mix(vec3(1., .93, .93), vec3(.86, .74, .95), step(.0, h.x - .19 - .18 * h.y)), .022);
        if (h.y < .0) { L(o, E(vec2(abs(h.x) - .29, h.y + .13), vec2(.075, .034)), vec3(1., .68, .76), 0.);
        if (abs(h.y - .10) < .20 && abs(abs(h.x) - .195) < .20) { float s = h.x < 0. ? -1. : 1.; eye(o, (h - vec2(s * .195, .055)) * vec2(s, 1.) / .150, uA.x, .05); }
        L(o, K(h, vec2(.018, -.055), vec2(.030, -.085), .008), vec3(.55, .34, .62), 0.); float lip = min(E(h - vec2(0., -.205), vec2(.072, .020 + .012 * uA.z)), E(h - vec2(0., -.223), vec2(.046, .022))); L(o, lip, vec3(.93, .22, .45), .008); vec2 ms = abs(h - vec2(.155, -.17)) + 1e-4; L(o, (pow(ms.x, .6) + pow(ms.y, .6) - .13) * .3, vec3(.93, .22, .52), 0.); }
        // ผมหน้าม้าแสกกลาง กับโรลม้วนผมที่เป็นดาว
        float bang = max(-E(h - vec2(0., -.02), vec2(.36, .46)), max(E(h - vec2(0., .14), vec2(.50, .54)), -.24 - h.y + abs(h.x) * .9)); if (bang < .05) L(o, bang, bang < .02 ? sky(h * 1.2, 2.) : vec3(0.), .018); }
        if (h.y > .30) { planet(o, h, vec2(-.60, .62), .150, vec3(1., .62, .55), 0.); planet(o, h, vec2(-.25, .84), .165, vec3(1., .83, .48), 1.); planet(o, h, vec2(.17, .87), .150, vec3(.62, .84, 1.), 2.2); planet(o, h, vec2(.55, .66), .165, vec3(1., .47, .68), 3.4); planet(o, h, vec2(-.02, 1.13), .115, vec3(.80, .66, 1.), 4.4); }
        // มือขวา: กระดิกนิ้วจุๆ แล้วดีดลงมา
        if (p.x > .5 && p.y < .15) { float wg = uA.y > .01 ? -.2 + 1.5 * sin(uA.y * 3.14) : sin(uTime * 7.) * .20, cs = cos(wg), sn = sin(wg); vec2 q = p - vec2(1.12, -.62); L(o, K(p, vec2(.74, -.76), vec2(1.20, -1.36), .15), vec3(.23, .15, .52), .022); L(o, K(p, vec2(1.20, -1.36), vec2(1.12, -.86), .115), vec3(.23, .15, .52), .022); q = mat2(cs, sn, -sn, cs) * q; vec3 sk = vec3(1., .93, .93); L(o, K(q, vec2(-.04, .10), vec2(-.06, .58), .058), sk, .02); L(o, E(q, vec2(.165, .175)), sk, .02); for (float i = 0.; i < 3.; i += 1.) L(o, K(q, vec2(.045 + i * .055, .10 - i * .035), vec2(.035 + i * .050, -.01 - i * .02), .046), sk, .014); L(o, K(q, vec2(-.14, -.02), vec2(-.02, .05), .046), sk, .014); L(o, E(q - vec2(-.062, .605), vec2(.030, .044)), vec3(.93, .22, .52), .0); }
        o.a *= smoothstep(-1.5, -1.25, p.y); if (o.a < .02) discard; if (abs(uInk) > .5) { float l = step(.62, dot(o.rgb, vec3(.35, .5, .15))); o.rgb = vec3(uInk > 0. ? 1. - l : l); } gl_FragColor = o; }`); lady.renderOrder = -2; lady.material.depthTest = true;
    // ภาพแทรก: ดวงตาท่านแม่ผ่ากลางจอ หลับอยู่ตอนเรียก ลืมตอนตัดสิน   uA: x เลื่อนเข้า  y ลืมตา  z ข้าง
    const cutin = add(new T.PlaneGeometry(2, 2), 'varying vec2 vU; void main(){ vU = vec2(position.x, .60 + position.y * .29); gl_Position = vec4(vU, 0., 1.); }', `varying vec2 vU; uniform vec3 uA; ${PEN} void main(){ float as = uRes.x / uRes.y, x = vU.x * as, y = vU.y - .60 - vU.x * .05; float H = .20 * uA.x, d = abs(y) - H; if (d > .022 || H < .004) discard; if (abs(uInk) > .5) discard; if (d > 0.) { gl_FragColor = vec4(1., .95, .90, 1.); return; } if (vU.x * uA.z > uA.x * 2.6 - 1.) discard;
      vec2 p = vec2(x, y); vec4 o = vec4(sky(p * 1.6 + vec2(uTime * .8 * uA.z, 0.), 3.), 1.); float ln = step(.72, noise(vec2(x * .8 + uTime * 9. * uA.z, y * 46.))); o.rgb = mix(o.rgb, vec3(1., .47, .68), ln * .35); float fc = E(p - vec2(0., -.16), vec2(.78, .64)); L(o, fc, mix(vec3(1., .93, .93), vec3(.86, .74, .95), step(.30, p.x - p.y * .4)), .014); if (abs(p.x) < .72) { float s = p.x < 0. ? -1. : 1.; eye(o, (p - vec2(s * .35, -.040)) * vec2(s, 1.) / .195, uA.y, .04); } gl_FragColor = o; }`, { depthTest: false }); cutin.renderOrder = 10;
    // impact frame ของร่างนี้: ดาวสี่แฉกกับวงโคจร แทนลิ่มหมึก   อยู่หลังตัวคน จึงเขียนความลึกเท่าพื้นสนาม
    const inkF = add(new T.PlaneGeometry(2, 2), `varying vec3 vD; varying vec2 vU; uniform vec3 uA; uniform float uInk; void main(){ vU = position.xy; vec4 h = inverse(projectionMatrix * viewMatrix) * vec4(position.xy, 1., 1.); vD = h.xyz / h.w - cameraPosition; gl_Position = abs(uInk) < .5 ? vec4(0., 0., 2., 1.) : vec4(position.xy, 0., 1.); }`, `varying vec3 vD; varying vec2 vU; uniform vec3 uA; uniform mat4 projectionMatrix;
      void main(){ if (abs(uInk) < .5) discard; vec3 d = normalize(vD); float far = (length(cameraPosition.xz) + uA.x) / max(length(d.xz), .01), t = d.y < -.001 ? min(far, -(cameraPosition.y - .03) / d.y) : far; vec4 c = projectionMatrix * viewMatrix * vec4(cameraPosition + d * t, 1.); gl_FragDepth = clamp(c.z / c.w * .5 + .5, 0., .99999);
        vec2 p = fromHit(); float r = length(p), an = atan(p.y, p.x), sd = fract(uSeed * .37), cs = cos(sd * .5 - .25), sn = sin(sd * .5 - .25); vec2 q = abs(mat2(cs, sn, -sn, cs) * p) + 1e-4; float st = pow(q.x, .46) + pow(q.y, .46), e = fwidth(r) * 1.2, k = step(st, 1.22) , ed = step(st, 1.34); float o = 0.; for (float i = 0.; i < 4.; i += 1.) { float R = .46 + i * .30, a0 = hash(i + sd) * 6.28 + i, z = mod(an - a0, 6.28318); o = max(o, smoothstep(.007 + e, .007, abs(r - R)) * step(z, 5.0)); vec2 b = vec2(cos(a0), sin(a0)) * R; o = max(o, step(length(p - b), .035 + .012 * i)); }
        vec2 g = p * 7. + sd * 9.; float h = hash2(floor(g)); vec2 w = abs(fract(g) - .5) + 1e-4; o = max(o, step(.80, h) * step(pow(w.x, .6) + pow(w.y, .6), .28 + .25 * h)); o = mix(o, 1., ed - k); o = mix(o, 0., k); float v = uInk > 0. ? 1. - o : o; if (k > .5) v = uInk > 0. ? 1. : 1.; if (ed > .5 && k < .5) v = 0.; if (uInk < 0. && ed < .5) v = o; gl_FragColor = vec4(vec3(v), 1.); }`, { transparent: false, depthWrite: false }); inkF.renderOrder = .5;
    const all = [...shoes.flat(), ...shade, timing, path.m, rib.m, lady, cutin, inkF], hide = () => { for (const m of all) m.visible = false; }, off = new T.Vector3(), eye_ = new T.Vector3(), track = new Map(); let last = 0, tk = 0, rd = 0;
    return {
      hide() { hide(); me.up = me.want = me.hold = me.night = 0; track.clear(); dusk(); },
      update(f, seen, { time, w }) {
        hide(); const dt = clamp(time - last, 0, .05), k = f.k, mv = f.st === 'atk' ? f.move : ''; last = time; if (w.tick < tk - 60 || w.round !== rd) { me.up = me.want = me.hold = 0; me.hot = {}; track.clear(); } tk = w.tick; rd = w.round; // ขึ้นยกใหม่ ท่านแม่กลับไปก่อน
        // ---------- ท่านแม่ขึ้นมาพร้อมกลางคืน ----------
        me.hold = Math.max(0, me.hold - dt); if (k.u > 0 || me.hold > 0 || mv === 'flip_u' && f.t > 24) me.want = Math.max(me.want, 1); if (mv === 'flip_h' && !k.go) me.want = Math.max(me.want, [.30, .56, .78, 1][k.c]);
        me.up += (me.want - me.up) * (1 - Math.exp(-(me.want > me.up ? 8 : 4) * dt)); me.want = Math.max(0, me.want - dt * 1.4); me.flick = Math.max(0, me.flick - dt * 3.2); me.night = f.out ? 0 : clamp(me.up * 1.1 - .12, 0, !crowd(w) ? .82 : near(w, f) ? .6 : .3); dusk();
        if (me.up > .04 && !f.out) { const yaw = Math.atan2(cam.position.x, cam.position.z), D = 12.4, many = crowd(w), up = ease(clamp(me.up, 0, 1)), P = lady.position; off.set(Math.cos(yaw), 0, -Math.sin(yaw)); lady.visible = true; P.set(-Math.sin(yaw) * D, 0, -Math.cos(yaw) * D);
          // หน้าอยู่จุดเดิมบนจอเสมอ เยื้องข้างและใต้แถบพลัง ไม่ไปอยู่หลังปุ่มหยุด   ยืนหน้าหินลอย หินจึงไม่บังหน้า   หลายคนยืนมุมจอและตัวเล็กลง
          const far = P.distanceTo(cam.position), tan = far * Math.tan(cam.fov * Math.PI / 360), S = (many ? 2.5 : 3.3) * far / (far + 9.6); for (let q = 0; q < 2; q++) { eye_.copy(P).setY(P.y + .1 * S).project(cam); P.addScaledVector(off, (SPOT[many ? i % 4 : i + 4] - eye_.x) * tan * cam.aspect); P.y += ((many ? .36 : .52) - eye_.y) * tan; } P.y -= (1 - up) * 2.6 * S - Math.sin(time * .8) * .06;
          lady.rotation.set(0, yaw, 0); lady.scale.setScalar(S); lady.u.uA.value.set(k.u > 0 || me.hold > 0 ? 1 : clamp((me.up - .45) * 2, 0, 1), me.flick, k.c > 2 ? 1 : 0); }
        if (mv === 'flip_u' && f.t < 46 && star(w, i)) { cutin.visible = true; cutin.u.uA.value.set(ease((f.t - 3) / 6) * (1 - ease((f.t - 37) / 8)), ease((f.t - 22) / 6), i ? -1 : 1); }
        if (FRAME.t > 0 && (FRAME.by ?? i) === i) { FRAME.by = i; inkF.visible = true; inkF.u.uA.value.x = span(w) + 2; if ((FRAME.t -= dt) <= 0) FRAME.by = null; }
        // ---------- รองเท้าทุกข้าง ----------
        rib.used = path.used = 0; let n = 0; for (const q of track.values()) q.on = false;
        const under = (x, z, s) => { const d = shade[n]; d.visible = true; d.position.set(x, .03, z); d.scale.setScalar(s); d.u.uA.value.set(0, 0, 0); };
        for (const s of w.shots) {
          if (!s.move.startsWith('flip_f') || n > 6) continue; const c = s.move[6], main = '1234'.includes(c); if (main ? s.n !== k.n : keeper(w, s) !== i) continue;
          const q = track.get(s.n) || { a: Math.atan2(s.dx, s.dz), roll: 0, L: [], R: [], C: [] }; track.set(s.n, q); q.on = true; const a = Math.atan2(s.dx, s.dz), turn = Math.atan2(Math.sin(a - q.a), Math.cos(a - q.a)); q.a = a; q.roll += (clamp(-turn / Math.max(dt, .008) * .22, -1.25, 1.25) - q.roll) * (1 - Math.exp(-12 * dt)); q.kind = c;
          const fall = 1 - ease((s.t - 4) / 20), age = s.t, big = c === '6', y = big ? 1.30 + 2.6 * fall : c === '5' ? .95 + 1.5 * fall : 1.0 + Math.sin(age * .16) * .10, sz = big ? star(w, i) ? 3.3 : 2.3 : c === '3' ? 2.2 : c === '5' ? 1.25 : 1.55; let pitch = 0, roll = q.roll, flap = Math.max(0, 1 - age / 14) * Math.sin(age * 1.1) * .9 + Math.sin(age * .35) * .12, wide = 1.05, tall = .75;
          if (c === '3') { pitch = 2.0; roll = time * 15; flap = .2; wide = .75; tall = 1.25; } // สาม! พุ่งเอาส้นนำ หมุนเป็นสว่าน
          else if (big) { pitch = 1.15 + .75 * fall; flap = Math.sin(time * 14) * .14; wide = 1.2; tall = 1.1; } else if (c === '5') { pitch = .15 + fall * .9; flap = .15; wide = .55; tall = .55; } else if (c === '4') { roll = time * 13; flap = .3; } else if (c === '2') { flap = Math.sin(age * .75) * .55; wide = .9; pitch = -.12; }
          put(shoes[n], s.x, y - (c === '3' ? 0 : .12 * sz), s.z, a, pitch, roll, sz, flap, wide, tall); under(s.x, s.z, .28 * (big ? 3.3 : sz)); n++;
          const rx = Math.cos(a) * Math.cos(roll), ry = Math.sin(roll), rz = -Math.sin(a) * Math.cos(roll), sp = .36 * sz * wide, bx = s.x - s.dx * .28 * sz, bz = s.z - s.dz * .28 * sz, L = q.L[0], P0 = c === '3' ? [0, .02] : [.26 * sz, .1]; if (!L || Math.hypot(L[3] - s.x, L[4] - s.z) > .10) { q.L.unshift([bx - rx * sp, y + P0[0] - ry * sp, bz - rz * sp, s.x, s.z]); q.R.unshift([bx + rx * sp, y + P0[0] + ry * sp, bz + rz * sp]); q.C.unshift([bx, y + .05, bz]); for (const g of [q.L, q.R, q.C]) if (g.length > 18) g.pop(); }
        }
        for (const [id, q] of track) { if (!q.on) for (const g of [q.L, q.R, q.C]) { g.pop(); g.pop(); } if (q.L.length < 2) { if (!q.on) track.delete(id); continue; } const hot = q.kind === '3' || k.st === FOE ? 1 : 0; if ('1234'.includes(q.kind)) { if (q.kind === '3') lay(rib, q.C, .46, 2); lay(rib, q.L, q.kind === '3' ? .06 : .085, hot); lay(rib, q.R, q.kind === '3' ? .06 : .085, hot); } else lay(rib, q.C, q.kind === '6' ? .60 : .13, q.kind === '6' ? 2 : 0); }
        flush(rib); if (f.out) return;
        // ยืนรอบนพื้น: ตั้งบนส้น หุบปีกเป็นดักแด้ มีเข็มทิศหมุนรอบ   นอนนานไปก็กระพือปีกกลับบ้านแบบลูกนก
        if (k.st === FLOOR) { const go = k.t > HOME, hop = go ? Math.abs(Math.sin(k.t * .225)) * .45 : 0, lift = k.t < 12 ? Math.sin(k.t / 12 * 3.14) * .6 : 0; put(shoes[7], k.x, .14 + hop + lift + Math.sin(time * 2.6) * .03, k.z, go ? Math.atan2(f.x - k.x, f.z - k.z) : k.x * 3 + k.z + time * .8, k.t < 12 ? k.t * .52 : 0, 0, 1.4, go ? Math.sin(time * 34) * .7 : -.55, go ? .8 : .42, go ? .7 : .95); const d = shade[7]; d.visible = true; d.position.set(k.x, .034, k.z); d.scale.setScalar(.72); d.u.uA.value.set(2, 0, 0); }
        if (k.st === HELD) { const o = w.f[k.by]; if (o) { const v = clamp(o.t / 13, 0, 1), r = .5 * (1 - v), a = o.face; put(shoes[7], o.x + Math.sin(a) * r, 1.95 - v * .5, o.z + Math.cos(a) * r, a + v * 12, -.2, 0, 1.45, Math.sin(time * 40) * .5, .9, .8); } }
        if (k.st === LOST && k.t > 78) put(shoes[7], f.x, 2.0 + (100 - k.t) * .16, f.z, time * 2, 0, 0, 1.4, Math.sin(time * 26) * .6);
        if (f.st === 'win') put(shoes[7], seen.x - Math.sin(f.face) * .02, .30, seen.z - Math.cos(f.face) * .02, f.face, 0, 0, 3.5, Math.sin(time * 2) * .10, .9, 1.05); // บัลลังก์ส้นสูง
        // วงบอกจังหวะรับ หดลงมาถึงตัวพอดีตอนรับได้
        const s = w.shots.find(x => x.n === k.n && '134'.includes(x.move[6]) && x.move.startsWith('flip_f')); if (s && !s.hits.length) { const o = w.f.reduce((b, q) => q.id === s.by || q.out ? b : !b || Math.hypot(q.x - s.x, q.z - s.z) < Math.hypot(b.x - s.x, b.z - s.z) ? q : b, null), e = o ? Math.hypot(o.x - s.x, o.z - s.z) : 9, to = o && (o.x - s.x) * s.dx + (o.z - s.z) * s.dz > 0; if (to && e < 4.2) { timing.visible = true; timing.position.set(o.x, .036, o.z); timing.scale.setScalar(.62 + Math.max(0, e - REACH) * .58); timing.u.uA.value.set(1, 0, e < REACH + .7 ? 1 : 0); } }
        // เส้นกลุ่มดาวบอกทางที่จะเลี้ยวไป สูตรเดียวกับร่างเดิม
        const o = prey(w, f); if (o && !k.go && ((mv === 'flip_s' || mv === 'flip_r') && f.t < 17 && f.t > 3 || mv === 'flip_h')) { const big = k.c > 2, turn = big ? .095 : .050, v = (big ? 11.4 : 10.4) / 60, pts = []; let x = f.x, z = f.z, a = Math.atan2(o.x - x, o.z - z) + k.e * (mv === 'flip_r' ? 1.15 : .42); for (let q = 1; q < 80 && pts.length < 40; q++) { const d = Math.atan2(Math.sin(Math.atan2(o.x - x, o.z - z) - a), Math.cos(Math.atan2(o.x - x, o.z - z) - a)); a += clamp(d, -turn, turn); x += Math.sin(a) * v; z += Math.cos(a) * v; if (Math.hypot(o.x - x, o.z - z) < .5) break; if (q % 2 === 0) pts.push([x, .04, z]); } if (pts.length > 1) { lay(path, pts, big ? .28 : .22, big ? 1 : 0, true, j => j * v * 2); path.m.u.uA.value.x = f.t * 7 * v; } }
        flush(path);
      },
    };
  },
  photo: {
    atk: [1.5, { 0: 'atk', 8: 'atk', 19: 'atk' }, [5, 14, 30, 38]], skill: [4.6, { 0: 'skill' }, [12, 19, 30, 44]], hold: [5.4, { 0: 'skill+hold' }, [12, 20, 28, 40]], dash: [4.6, { 0: 'run', 22: 'run,atk' }, [27, 34, 40, 50]], rskill: [5, { 0: 'run', 16: 'run,skill' }, [28, 35, 46, 60]],
    recall: [4, { 0: 'skill', 60: 'skill' }, [40, 56, 68, 84]], jatk: [1.5, { 0: 'jump', 8: 'atk' }, [16, 21, 28, 40]], jskill: [3, { 0: 'jump', 8: 'skill' }, [16, 21, 30, 50]], gatk: [1.5, { 2: 'guard,atk' }, [6, 13, 21, 28], 'atk'], gskill: [3, { 2: 'guard,skill' }, [10, 18, 26, 40]], ult: [4, { 0: 'ult' }, [22, 32, 60, 100]],
  },
};
// คนที่จะโดน: ตะลุมบอนล็อกเป้าไว้แล้ว ไม่ใช่คนใกล้สุดเสมอ   near = เรื่องที่เกี่ยวกับเรา ถึงจะยอมให้ภาพใหญ่ขึ้นกลางจอ
// ตะลุมบอน: ฉากใหญ่เต็มจอเก็บไว้ให้คนที่เล่นเครื่องนี้ (ที่นั่ง 0) ของคนอื่นย่อลง ไม่บังวงอื่น
const SPOT = [-.76, .76, -.5, .5, -.42, .42], crowd = w => w.f.length > 2, star = (w, i) => !crowd(w) || i === 0, near = (w, f) => w.f.length < 3 || f.id === 0 || !w.f[0].out && f.tg === 0;
// กลางวันกลายเป็นกลางคืนตามที่ท่านแม่ขึ้นมา   ถ้าห้องล่าย้อมสีของตัวเองอยู่ ไม่ไปยุ่ง
let mine = 0; const dusk = () => { const u = shared.uMood; if (u.value !== mine && u.value !== 0) return; const v = Math.max(0, ...SEAT.filter(Boolean).map(q => q.night || 0)), n = v < .01 ? 0 : v; if (n) { shared.uLo.value.set('#0d0830'); shared.uMi.value.set('#3b33a0'); shared.uHi.value.set('#b3adff'); } u.value = mine = n; };
