// ร่างสัตว์สองตัวของผ้าคลุมขนจันทร์: หมาป่าแผงคอเป็นวงจันทร์เสี้ยว กับพุดเดิ้ลที่ปุยขนเป็นจันทร์ดวงเล็กๆ   ใช้กระดูก 17 ชิ้นเดิมของตัวละคร
// กระดูก: 0 ก้น 1 อก 2 หัว   3-5 ขาหน้าขวา 6-8 หน้าซ้าย 9-11 หลังขวา 12-14 หลังซ้าย (ท่อนบน ท่อนล่าง เท้า)   15 หาง 16 กราม
// ท่าทางคิดเองทั้งหมดจากสถานะ ไม่ได้ใช้ท่าคน   +z หน้า +y ขึ้น +x ซ้ายของตัว
import * as T from '../../vendor/three.module.min.js'; import { WHO } from '../crew.js'; import { WOLF, POODLE, LEAP, DIVE, RISE, SHOW } from './fur.js';
const PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mixN = (a, b, u) => a + (b - a) * u;
// H สูงถึงโคนขา  L อกถึงก้น  w ขาห่างกัน  at เลื่อนทั้งตัวให้จุดศูนย์อยู่ใต้ไหล่   F ขาหน้า B ขาหลัง: [ท่อนบน ท่อนล่าง ข้อเท้าสูง ข้อเท้าเยื้องหลัง]
const DIM = [null,
  { H: .90, L: .84, w: .17, at: -.44, F: [.42, .40, .13, .0], B: [.44, .42, .25, .10], neck: [0, .12, .20], up: [0, .30, .30], tail: [0, .10, -.30], jaw: [0, -.005, .20], c: .75, hs: 1.34 },
  { H: .345, L: .27, w: .085, at: -.02, F: [.15, .14, .07, .0], B: [.16, .15, .09, .03], neck: [0, .07, .06], up: [0, .17, .07], tail: [0, .07, -.10], jaw: [0, -.012, .085], c: .35, hs: 1.12 }];

/* ---------- ปั้น ---------- */
const NIGHT = '#35459c', DEEP = '#1f2860', PALE = '#aebbf0', MOON = '#ffe7a6', INK = '#1a1430', CREAM = '#fff1d6', SHADE = '#f3d3b4', GOLD = '#ffc93c';
const lump = new T.SphereGeometry(1, 9, 7), blob = new T.SphereGeometry(1, 16, 12), spike = new T.ConeGeometry(1, 1, 7).translate(0, .5, 0);
const taper = (r0, r1, l) => new T.LatheGeometry([[.001, -r0 * .6], [r0 * .8, -r0 * .35], [r0, l * .1], [mixN(r0, r1, .5), l * .55], [r1, l], [.001, l + r1 * .8]].map(p => new T.Vector2(...p)), 10);
// ปอยขนปลายแหลม
const tuft = (b, K, pts, w, color, o = {}) => b.add(K.sweep(pts, [[w * .55, w * .5], [w, w * .62], [w * .72, w * .45], [.003, .003]], { seg: K.lod ? 4 : 7, n: 6, up: o.up || [1, 0, 0] }), color, { line: .8, ...o });
const each = f => { for (const s of [-1, 1]) f(s, s < 0 ? 3 : 6, s < 0 ? 9 : 12); };
function collar(b, bone, at, rot, r, t, i) { const c = WHO[i % WHO.length].color; b.add(new T.TorusGeometry(r, t, 7, 20), c, { bone, at, rot, scale: [1, 1, 1.9] }); return c; }

function wolf(K, i) {
  const { b } = K;
  // ลำตัว: อกลึก เอวคอด
  b.add(blob, NIGHT, { bone: 1, at: [0, -.02, .02], scale: [.285, .345, .38] }).add(blob, NIGHT, { bone: 1, at: [0, .02, -.27], scale: [.225, .265, .34] }).add(blob, NIGHT, { at: [0, .02, .27], scale: [.185, .205, .34] }).add(blob, NIGHT, { at: [0, .0, -.02], scale: [.205, .235, .31] });
  b.add(blob, PALE, { bone: 1, at: [0, -.13, .10], scale: [.225, .255, .30], line: .5 }).add(K.sweep([[0, .02, .10], [0, .22, .30], [0, .38, .44]], [[.25, .27], [.22, .24], [.18, .20]], { seg: 6, n: 10, up: [1, 0, 0] }), NIGHT, { bone: 1, line: .6 });
  // แผงคอ: วงจันทร์เสี้ยวใหญ่ล้อมหัว เขาบนเลยหู เขาล่างอยู่ใต้คาง
  const cy = .36, cz = .46, R = .50, arc = a => [0, cy + sin(a) * R, cz - cos(a) * R], A0 = -1.05, A1 = 2.45, N = K.lod ? 12 : 22;
  b.add(K.sweep(Array.from({ length: 9 }, (_, j) => arc(mixN(A0, A1, j / 8))), [[.006, .006], [.10, .055], [.185, .11], [.235, .165], [.245, .185], [.20, .14], [.11, .075], [.006, .006]], { seg: N, n: 10, up: [1, 0, 0] }), MOON, { bone: 1, scale: [1.42, 1, 1], sway: () => .10 });
  for (let j = 0; j < 5; j++) { const a = mixN(-.35, 1.45, j / 4), o = arc(a), l = [.22, .30, .34, .32, .26][j], dy = sin(a - .75), dz = -cos(a - .75); for (const s of j % 2 ? [-1, 1] : [0]) tuft(b, K, [[s * .16, o[1] + dy * .02, o[2] + dz * .02], [s * .22, o[1] + dy * l * .45, o[2] + dz * l * .45], [s * .25, o[1] + dy * l * .8 + .02, o[2] + dz * l * .85], [s * .26, o[1] + dy * l + .07, o[2] + dz * l * 1.15]], .115, MOON, { bone: 1, sway: () => .3 }); }
  collar(b, 1, [0, .25, .345], [-.86, 0, 0], .245, .036, i); b.add(blob, GOLD, { bone: 1, at: [0, .075, .545], scale: [.062, .062, .024], line: .6 });
  // หัว: หน้าผากแบน จมูกยาว ตาเฉียงเรืองแสง
  b.add(K.sweep([[0, -.20, -.16], [0, -.06, -.05], [0, .05, .06]], [[.15, .15], [.15, .15], [.12, .12]], { seg: 4, n: 9, up: [1, 0, 0] }), NIGHT, { bone: 2, line: .4 });
  b.add(blob, NIGHT, { bone: 2, at: [0, .075, .08], scale: [.165, .145, .185] }).add(K.sweep([[0, .07, .15], [0, .06, .28], [0, .045, .40], [0, .04, .475]], [[.105, .095], [.082, .072], [.066, .056], [.040, .038]], { seg: 6, n: 10, up: [0, 1, 0] }), PALE, { bone: 2 });
  b.add(K.sweep([[0, .155, .08], [0, .135, .24], [0, .092, .43]], [[.075, .03], [.050, .025], [.030, .015]], { seg: 5, n: 8, up: [0, 1, 0] }), DEEP, { bone: 2, line: .4 }).add(blob, INK, { bone: 2, at: [0, .075, .485], scale: [.042, .034, .034], line: .5 });
  each(s => {
    b.add(blob, INK, { bone: 2, at: [s * .098, .108, .205], rot: [0, s * .62, s * .42], scale: [.064, .032, .024], line: .3 }).add(blob, '#ffd83d', { bone: 2, at: [s * .104, .108, .216], rot: [0, s * .62, s * .42], scale: [.050, .022, .022], line: 0 }).add(lump, INK, { bone: 2, at: [s * .108, .108, .236], scale: [.010, .017, .008], line: 0 });
    b.add(K.sweep([[s * .045, .135, .255], [s * .10, .162, .222], [s * .155, .205, .150]], [[.014, .016], [.026, .022], [.004, .004]], { seg: 4, n: 6 }), DEEP, { bone: 2, line: .5 });
    b.add(spike, NIGHT, { bone: 2, at: [s * .105, .165, .015], rot: [-.20, s * .35, -s * .34], scale: [.105, .27, .060] }).add(spike, '#e58ba6', { bone: 2, at: [s * .103, .172, .040], rot: [-.20, s * .35, -s * .34], scale: [.062, .195, .042], line: 0 });
    tuft(b, K, [[s * .11, .06, .12], [s * .16, -.03, .07], [s * .17, -.12, .02], [s * .15, -.20, -.04]], .065, PALE, { bone: 2, sway: () => .2, up: [0, 1, 0] });
    b.add(spike, '#ffffff', { bone: 2, at: [s * .036, .030, .435], rot: [PI, 0, 0], scale: [.014, .070, .014], line: .35 }); for (const z of [.33, .27]) b.add(spike, '#ffffff', { bone: 2, at: [s * .060, .025, z], rot: [PI, 0, 0], scale: [.013, .036, .013], line: 0 });
  });
  b.add(K.sweep([[0, -.012, 0], [0, -.022, .12], [0, -.012, .235]], [[.070, .032], [.054, .026], [.028, .018]], { seg: 5, n: 8, up: [0, 1, 0] }), PALE, { bone: 16 }).add(K.sweep([[0, .008, .02], [0, .006, .12], [0, .012, .215]], [[.052, .012], [.042, .012], [.018, .008]], { seg: 4, n: 8, up: [0, 1, 0] }), '#e0405f', { bone: 16, line: 0 });
  each(s => { b.add(spike, '#ffffff', { bone: 16, at: [s * .026, .0, .205], scale: [.012, .052, .012], line: .35 }); });
  // ขา: ท่อนบนหนา ปลายเรียว อุ้งเท้าใหญ่
  each((s, a, l) => {
    b.add(taper(.125, .075, .42), NIGHT, { bone: a }).add(taper(.078, .052, .40), PALE, { bone: a + 1, line: .8 }); b.add(taper(.170, .080, .44), NIGHT, { bone: l, scale: [.85, 1, 1] }).add(taper(.080, .046, .42), NIGHT, { bone: l + 1 }).add(taper(.050, .044, .20), PALE, { bone: l + 2, at: [0, .04, -.012], rot: [-.36, 0, 0], line: .8 }).add(taper(.054, .048, .08), PALE, { bone: a + 2, at: [0, .05, 0], line: .6 });
    for (const q of [a + 2, l + 2]) { b.add(blob, PALE, { bone: q, at: [0, .050, .045], scale: [.084, .056, .115] }); for (const x of [-.05, 0, .05]) b.add(lump, PALE, { bone: q, at: [x, .036, .135 - Math.abs(x) * .4], scale: [.032, .036, .044], line: .6 }).add(spike, INK, { bone: q, at: [x, .030, .165 - Math.abs(x) * .4], rot: [1.9, 0, 0], scale: [.011, .046, .011], line: 0 }); }
    tuft(b, K, [[s * .02, .30, -.05], [s * .03, .36, -.12], [s * .03, .36, -.20], [s * .03, .33, -.29]], .055, DEEP, { bone: a, sway: () => .2 }); tuft(b, K, [[s * .05, .10, -.10], [s * .06, .18, -.19], [s * .05, .24, -.25], [s * .04, .30, -.31]], .075, DEEP, { bone: l, sway: () => .2 });
  });
  // ผ้าคลุมเดิม กลายเป็นขนหลังสีเข้ม ปลายแตก
  for (const [s, z, l] of [[0, .02, .52], [-1, -.02, .44], [1, -.02, .44]]) tuft(b, K, [[s * .10, .22, z + .10], [s * .16, .25 - .03 * Math.abs(s), z - .12], [s * .19, .20 - .06 * Math.abs(s), z - l * .8], [s * .17, .20 - .07 * Math.abs(s), z - l * 1.35]], .13, DEEP, { bone: 1, sway: (x, y, q) => Math.max(0, -q) * .5 });
  // หางพวงใหญ่ ปลายสีจันทร์
  const sw = (x, y, z) => Math.max(0, -z) * .75;
  b.add(K.sweep([[0, 0, .04], [0, .03, -.20], [0, .0, -.46], [0, .05, -.72], [0, .16, -.92]], [[.06, .06], [.11, .10], [.165, .15], [.13, .12], [.008, .008]], { seg: K.lod ? 7 : 11, n: 9, up: [1, 0, 0] }), NIGHT, { bone: 15, sway: sw }); b.add(K.sweep([[0, .035, -.62], [0, .06, -.74], [0, .16, -.93], [0, .24, -1.02]], [[.145, .13], [.140, .125], [.075, .07], [.004, .004]], { seg: 6, n: 9, up: [1, 0, 0] }), MOON, { bone: 15, sway: sw });
  return b.done();
}

// ปุยขน: จันทร์ดวงเล็ก มีลอนรอบตัว
function puff(b, K, color, bone, at, r, sway, sq = [1, 1, 1]) {
  b.add(blob, color, { bone, at, scale: sq.map(v => v * r * .86), sway }); const n = K.lod ? 6 : 9;
  for (let j = 0; j < n; j++) { const y = 1 - 2 * (j + .5) / n, q = Math.sqrt(1 - y * y), a = j * 2.4; b.add(lump, color, { bone, at: [at[0] + cos(a) * q * r * .60 * sq[0], at[1] + y * r * .60 * sq[1], at[2] + sin(a) * q * r * .60 * sq[2]], scale: sq.map(v => v * r * .50), sway, line: .8 }); }
}
function poodle(K, i) {
  const { b } = K, s1 = () => .10, flop = () => .55;
  b.add(blob, SHADE, { at: [0, .01, .03], scale: [.082, .085, .15], line: .8 }).add(blob, SHADE, { bone: 1, at: [0, .0, -.10], scale: [.082, .088, .12], line: .6 });
  puff(b, K, CREAM, 1, [0, .02, .02], .165, s1); each(s => puff(b, K, CREAM, 0, [s * .055, .025, -.06], .085, s1));
  b.add(K.sweep([[0, .04, .04], [0, .16, .09], [0, .26, .13]], [[.075, .075], [.060, .060], [.050, .050]], { seg: 4, n: 9, up: [1, 0, 0] }), CREAM, { bone: 1, line: .7 });
  const own = collar(b, 1, [0, .185, .102], [-1.20, 0, 0], .074, .022, i); b.add(blob, GOLD, { bone: 1, at: [0, .145, .172], scale: [.028, .028, .012], line: .6 });
  // ผ้าคลุมจิ๋วสีกลางคืน
  K.sheet(b, (u, v) => { const x = (u - .5) * 2, w = .085 + v * .10; return [x * w, .205 - v * .05 - x * x * .05 * (1 + v), .055 - v * .34 + (v > .9 ? .025 * cos(u * 19) : 0)]; }, [K.lod ? 6 : 10, 4], MOON, NIGHT, { bone: 1, th: .010, sway: (x, y, z) => Math.max(0, .05 - z) * 2.4 });
  // หัว: จมูกเรียว ตาโตใส เปลือกตาตก ทำหน้ารู้ทัน
  b.add(blob, CREAM, { bone: 2, at: [0, .045, .030], scale: [.098, .092, .098] }).add(K.sweep([[0, .022, .10], [0, .012, .165], [0, .010, .215]], [[.050, .044], [.035, .031], [.026, .024]], { seg: 5, n: 9, up: [0, 1, 0] }), CREAM, { bone: 2, line: .8 }).add(blob, INK, { bone: 2, at: [0, .028, .232], scale: [.024, .020, .018], line: .4 });
  each(s => {
    b.add(blob, INK, { bone: 2, at: [s * .056, .062, .103], rot: [0, s * .45, 0], scale: [.029, .040, .018], line: .3 }).add(lump, '#ffffff', { bone: 2, at: [s * .052 + .010, .078, .120], scale: [.010, .012, .006], line: 0 }).add(lump, '#ffffff', { bone: 2, at: [s * .060 - .008, .045, .119], scale: [.005, .006, .004], line: 0 });
    b.add(blob, SHADE, { bone: 2, at: [s * .056, .094, .104], rot: [-.35, s * .45, s * .10], scale: [.038, .015, .026], line: .7 }).add(lump, '#ff9fb0', { bone: 2, at: [s * .070, .015, .105], scale: [.020, .012, .008], line: 0 });
    puff(b, K, CREAM, 2, [s * .118, -.005, -.005], .072, flop, [.72, 1.45, .95]);
  });
  puff(b, K, CREAM, 2, [0, .170, -.005], .125, () => .25, [1.05, .95, 1]);
  each(s => b.add(spike, own, { bone: 2, at: [.080, .128, .088], rot: [.2, .5, -s * 1.35 - .35], scale: [.042, .088, .022], line: .7 })); b.add(lump, own, { bone: 2, at: [.080, .128, .094], scale: [.022, .022, .018], line: .6 }); // โบว์สีเจ้าของ
  b.add(K.sweep([[0, 0, 0], [0, -.004, .055], [0, .002, .105]], [[.030, .014], [.024, .012], [.012, .008]], { seg: 3, n: 7, up: [0, 1, 0] }), CREAM, { bone: 16, line: .7 }).add(blob, '#ff6f8d', { bone: 16, at: [0, .010, .070], scale: [.017, .008, .046], line: .3 });
  each((s, a, l) => {
    b.add(taper(.040, .026, .15), SHADE, { bone: a }).add(taper(.026, .020, .14), SHADE, { bone: a + 1 }).add(taper(.052, .028, .16), SHADE, { bone: l }).add(taper(.028, .020, .15), SHADE, { bone: l + 1 }).add(taper(.020, .018, .08), SHADE, { bone: l + 2, at: [0, .015, 0], rot: [-.3, 0, 0], line: .6 });
    for (const q of [a + 2, l + 2]) { puff(b, K, CREAM, q, [0, .068, 0], .050, s1); b.add(blob, SHADE, { bone: q, at: [0, .020, .022], scale: [.031, .023, .043], line: .8 }); }
  });
  b.add(K.sweep([[0, 0, .02], [0, .07, -.03], [0, .155, -.045]], [[.020, .020], [.015, .015], [.013, .013]], { seg: 3, n: 6, up: [1, 0, 0] }), SHADE, { bone: 15 }); puff(b, K, CREAM, 15, [0, .195, -.05], .070, () => .35);
  return b.done();
}

/* ---------- ท่าทาง: ค่าทั้งหมดของท่าหนึ่งท่า ---------- */
// y z ตัวขึ้นลง หน้าหลัง   p ก้มทั้งตัว(+)  fl โก่งหลัง(+)  ro เอียง  tw บิดตัว   np คอก้ม  hp หัวก้ม  ny หันหัว  nr เอียงหัว  jaw อ้า   tp หางชี้ลง ty ส่ายหาง   rf lf rh lh เท้าขยับจากที่ยืน   rx ry rz ly หมุนและลอยทั้งตัว   sc ขยายทั้งตัว
const NAME = { y: 0, z: 1, p: 2, fl: 3, ro: 4, tw: 5, np: 6, hp: 7, ny: 8, nr: 9, jaw: 10, tp: 11, ty: 12, rf: 13, lf: 16, rh: 19, lh: 22, rx: 25, ry: 26, rz: 27, ly: 28, sc: 29, hz: 30 }, N = 31, LEG = [13, 16, 19, 22];
const Q = o => { const a = new Float32Array(N); for (const k in o) { const v = o[k]; if (Array.isArray(v)) a.set(v, NAME[k]); else a[NAME[k]] = v; } return a; };
const EASE = { in: u => u * u * u, out: u => 1 - (1 - u) ** 3, io: u => u * u * (3 - 2 * u), li: u => u };
const blend = (o, a, b, u) => { for (let i = 0; i < N; i++) o[i] = a[i] + (b[i] - a[i]) * u; return o; };
const track = (keys, t, o, from) => { let pt = 0, pp = from; for (const [kt, kp, e] of keys) { const k = kp || from; if (t <= kt) return blend(o, pp, k, EASE[e](clamp((t - pt) / Math.max(.01, kt - pt), 0, 1))); pt = kt; pp = k; } return blend(o, pp, pp, 0); };
// หนึ่งขาในรอบก้าว: s = ช่วงที่เท้าติดพื้น ไถลถอยหลังเท่ากับพื้น   ที่เหลือยกแล้วเหวี่ยงไปข้างหน้า
function step(q, i, ph, s, A, H, z0 = 0) { const p = ph - Math.floor(ph), k = LEG[i]; if (p < s) { q[k + 2] = z0 + A * (1 - 2 * p / s); q[k + 1] = 0; } else { const u = (p - s) / (1 - s), e = EASE.io(u); q[k + 2] = z0 - A + 2 * A * e; q[k + 1] = H * sin(PI * Math.min(1, u * 1.12) ** .8); } }

const MOVE = {
  // งับใหญ่: ถอยตั้งหลัก อ้าปากกว้าง แล้วพุ่งหุบ สะบัดหัว
  fur_w1: [[6, Q({ y: -.10, z: -.16, p: .04, fl: .12, np: -.50, hp: .20, jaw: .55, tp: -.3 }), 'out'], [12, Q({ y: -.12, z: -.24, p: -.12, fl: .22, np: -.78, hp: .18, jaw: 1.05, tp: -.5, rf: [0, .20, .10] }), 'io'], [14, Q({ y: -.08, z: .16, p: .10, fl: -.24, np: .42, hp: -.36, jaw: 1.0, hz: .16, tp: .3, rf: [0, 0, .40], lf: [0, 0, .12], rh: [0, 0, -.12], lh: [0, .04, -.22] }), 'in'], [16, Q({ y: -.10, z: .20, p: .12, fl: -.22, np: .62, hp: -.40, jaw: 0, hz: .20, tp: .4, rf: [0, 0, .42], lf: [0, 0, .12], rh: [0, 0, -.12], lh: [0, .02, -.22] }), 'in'], [19, Q({ y: -.10, z: .16, p: .10, np: .50, hp: -.30, ny: .62, nr: .5, ro: .08, ty: .5, rf: [0, 0, .42], lf: [0, 0, .12] }), 'out'], [23, Q({ y: -.10, z: .13, p: .10, np: .46, hp: -.30, ny: -.62, nr: -.5, ro: -.08, ty: -.5, rf: [0, 0, .40], lf: [0, 0, .12] }), 'io'], [28, Q({ y: -.06, z: .08, p: .05, np: .2, hp: -.2, ny: .25, nr: .2, rf: [0, 0, .24] }), 'io'], [42, null, 'io']],
  // หมอบ ส่ายก้น แล้วกระโจน
  fur_w2: [[9, Q({ y: -.34, z: -.20, p: .10, fl: .16, np: .55, hp: -.62, jaw: .10, tp: -.5, rf: [0, 0, .16], lf: [0, 0, .22], rh: [0, 0, .12], lh: [0, 0, .04] }), 'out'], [LEAP[0] - 2, Q({ y: -.40, z: -.30, p: .12, fl: .30, np: .62, hp: -.70, jaw: .25, tp: -.8, rf: [0, 0, .12], lf: [0, 0, .20], rh: [0, 0, .16], lh: [0, 0, .08] }), 'io'],
    [LEAP[0] + 4, Q({ y: .02, z: .10, p: -.42, fl: -.26, np: -.10, hp: .34, jaw: .95, tp: .5, hz: .10, rf: [.02, .52, .52], lf: [-.02, .44, .44], rh: [0, .08, -.62], lh: [0, .12, -.68] }), 'out'], [LEAP[0] + 11, Q({ y: .02, z: .10, p: -.06, fl: -.14, np: .10, hp: .02, jaw: 1.05, tp: .2, rf: [.03, .42, .58], lf: [-.03, .36, .52], rh: [0, .34, -.52], lh: [0, .38, -.56] }), 'io'],
    [LEAP[1], Q({ y: -.20, z: .10, p: .34, fl: .10, np: .35, hp: -.50, jaw: .20, tp: -.6, rf: [.06, 0, .38], lf: [-.06, 0, .32], rh: [0, .30, .10], lh: [0, .36, .02] }), 'in'], [LEAP[1] + 8, Q({ y: -.36, z: -.10, p: -.06, fl: .10, np: .10, hp: .02, tw: .16, ro: .10, tp: -.3, jaw: .15, rf: [.10, 0, .40], lf: [-.10, 0, .44], rh: [-.08, 0, .30], lh: [.08, 0, .26] }), 'out'], [60, Q({ y: -.26, z: -.06, p: .02, np: .25, hp: -.1, rf: [.06, 0, .20], lf: [-.06, 0, .24], ny: .3 }), 'io'], [74, null, 'io']],
  fur_wj: [[8, Q({ p: -.50, fl: .30, np: -.30, hp: .3, jaw: .5, rf: [.05, .50, .30], lf: [-.05, .56, .34], rh: [0, .10, .10], lh: [0, .14, .06] }), 'out'], [13, Q({ p: .42, fl: -.15, np: .30, hp: -.5, jaw: .9, tp: -.8, rf: [.08, .05, .34], lf: [-.08, .05, .30], rh: [0, .46, -.30], lh: [0, .50, -.34] }), 'in'], [90, Q({ p: .42, fl: -.15, np: .30, hp: -.5, jaw: .9, tp: -.8, rf: [.08, .05, .34], lf: [-.08, .05, .30], rh: [0, .46, -.30], lh: [0, .50, -.34] }), 'li']],
  fur_wdown: [[4, Q({ y: -.44, p: .10, np: .45, hp: -.35, jaw: .3, tp: -.4, rf: [.14, 0, .18], lf: [-.14, 0, .18], rh: [-.12, 0, .10], lh: [.12, 0, .10] }), 'out'], [18, null, 'io']],
  // งับข้อเท้าแล้วเด้งหนี
  fur_p1: [[3, Q({ y: -.05, z: -.06, p: .10, fl: .3, np: -.35, hp: .1, jaw: .7, tp: -.2 }), 'out'], [5, Q({ y: -.04, z: .15, p: .16, fl: -.3, np: .65, hp: -.45, jaw: .95, rf: [0, 0, .14], lf: [0, 0, .10], rh: [0, .02, -.10], lh: [0, .02, -.12] }), 'in'], [7, Q({ y: -.04, z: .18, p: .18, fl: -.3, np: .80, hp: -.50, jaw: 0, rf: [0, 0, .14], lf: [0, 0, .10], rh: [0, .04, -.10], lh: [0, .04, -.12] }), 'in'],
    [11, Q({ ly: .22, p: -.30, fl: .35, np: -.2, hp: .1, jaw: .4, rf: [0, .10, .12], lf: [0, .12, .10], rh: [0, .05, .06], lh: [0, .05, .06] }), 'out'], [15, Q({ ly: .04, p: .14, np: .1, hp: -.2, rf: [.03, .02, .08], lf: [-.03, .02, .08] }), 'in'], [18, Q({ y: -.10, p: .22, fl: .1, np: -.15, hp: -.2, jaw: .5, rf: [.04, 0, .10], lf: [-.04, 0, .10] }), 'out'], [24, null, 'io']],
  fur_pt: [[2, Q({ y: -.08, p: .1, np: .4, hp: -.4, fl: -.3, rf: [0, .03, .14], lf: [0, .02, .12], rh: [0, .03, -.14], lh: [0, .02, -.12] }), 'out'], [9, Q({ y: -.10, p: .1, np: .4, hp: -.4, fl: -.3, rf: [0, .03, .14], lf: [0, .02, .12], rh: [0, .03, -.14], lh: [0, .02, -.12] }), 'li'], [13, Q({ ly: .10, p: -.25, np: -.2, jaw: .9, rf: [0, .06, .05], lf: [0, .06, .05] }), 'out'], [22, null, 'io']],
};
const SIT = Q({ y: -.115, z: -.02, p: -.72, np: .18, hp: .42, jaw: .28, tp: .55, rf: [.0, .22, .10], lf: [.0, .22, .10], rh: [-.03, 0, .10], lh: [.03, 0, .10] }), WAKEUP = [Q({ y: -.36, p: -.32, fl: .1, np: -.50, hp: -.42, jaw: .75, tp: .2, rf: [0, 0, .06], lf: [0, 0, .06], rh: [0, 0, .24], lh: [0, 0, .24] }), Q({ ly: .16, p: -.5, np: -.2, jaw: .8, rf: [.03, .14, .10], lf: [-.03, .14, .10] })];
const a0 = new Float32Array(N), a1 = new Float32Array(N);

function idle(q, W, time, id) {
  q.fill(0); const s = sin(time * (W ? 2.4 : 5)), u = (time * .5 + id * .37) % 4;
  if (W) { q[0] = -.02 + s * .012; q[6] = .16 + s * .03; q[7] = -.12; q[8] = sin(time * .7 + id) * .22; q[10] = .06; q[11] = -.55; q[12] = sin(time * 1.3) * .28; q[13] = .02; q[15] = .10; q[21] = -.08; q[24] = .06; }
  else if (u > 3) { // ชวนเล่น: หน้าหมอบ ก้นโด่ง ส่ายหางรัว
    const k = clamp(Math.min(u - 3, 4 - u) * 9, 0, 1); q[0] = -.045 * k; q[2] = .42 * k; q[6] = -.35 * k; q[7] = -.05 * k; q[10] = .5 * k; q[12] = sin(time * 26) * .55; q[15] = q[18] = .10 * k; q[11] = .15; q[8] = sin(time * 9) * .14 * k;
  } else { q[0] = Math.abs(sin(time * 5)) * .010; q[6] = s * .04; q[9] = [.34, 0, -.34][Math.floor(u)] || 0; q[12] = sin(time * 17) * .42; q[10] = .10; if (u > 1 && u < 2) { q[14] = .05 + .02 * sin(time * 11); q[15] = .04; } }
}
function run(q, W, g) {
  q.fill(0); const ph = g / TAU * (W ? 1 : 1.55), w = a => cos(TAU * (ph - a));
  if (W) { // ควบหนัก: สองขาหลังถีบพร้อมกัน ลอยยืดตัว ขาหน้ารับน้ำหนัก แล้วม้วนตัวเก็บขา
    step(q, 2, ph, .30, .44, .26, .06); step(q, 3, ph - .09, .30, .44, .24, .06); step(q, 0, ph - .46, .28, .46, .30, .08); step(q, 1, ph - .57, .28, .46, .28, .08);
    q[0] = -.09 + .075 * cos(TAU * 2 * (ph - .40)) + .03 * w(.40); q[2] = .19 * w(.66); q[3] = .34 * w(.93); q[6] = .42 + .20 * w(.70); q[7] = -.42 - .10 * w(.66); q[10] = .24 + .14 * w(.4); q[11] = .10 + .34 * w(.55); q[12] = .16 * w(.2); q[4] = .05 * w(.1); q[1] = .05 * w(.35); q[30] = .05 * w(.42);
  } else { // กระโดดหยอยๆ แบบม้าโยก หูกับหัวเด้งตามทีหลัง
    step(q, 2, ph, .26, .15, .075, .02); step(q, 3, ph - .05, .26, .15, .075, .02); step(q, 0, ph - .44, .26, .15, .10, .02); step(q, 1, ph - .50, .26, .15, .10, .02);
    q[28] = .055 + .055 * cos(TAU * 2 * (ph - .38)); q[2] = .30 * w(.62); q[3] = .34 * w(.90); q[6] = -.10 - .22 * w(.58); q[7] = -.10 * w(.52); q[10] = .34; q[9] = .10 * w(.25); q[11] = -.05 + .3 * w(.5); q[12] = .25 * w(.3);
    for (const k of LEG) q[k + 1] = Math.max(0, q[k + 1] - q[28] * .9 * (q[k + 1] > 0 ? 0 : 1)); }
}
function walk(q, W, g) {
  q.fill(0); const ph = g / TAU * (W ? 1.45 : 2.6), w = a => cos(TAU * (ph - a));
  if (W) { [.5, 0, .25, .75].forEach((o, i) => step(q, [2, 3, 0, 1][i], ph + o, .62, .28, .12)); q[0] = -.04 + .018 * cos(TAU * 2 * ph); q[4] = .05 * w(.1); q[5] = .09 * w(.35); q[6] = .34 + .05 * cos(TAU * 2 * ph); q[7] = -.26; q[8] = -.07 * w(.35); q[10] = .06; q[11] = -.40; q[12] = .30 * w(.2); }
  else { [0, .5, .5, 0].forEach((o, i) => step(q, i, ph + o, .48, .085, .075)); q[28] = .012 + .012 * cos(TAU * 2 * (ph - .25)); q[4] = .06 * w(0); q[5] = .14 * w(.25); q[6] = -.16; q[7] = .06; q[9] = .12 * w(0); q[12] = .5 * w(.1); q[11] = .1; q[10] = .16; }
}
function pose(q, b, f, t, time) {
  const W = b === WOLF; let bl = 5;
  switch (f.st) {
    case 'run': run(q, W, f.gait); bl = 5; break;
    case 'walk': walk(q, W, f.gait); bl = 6; break;
    case 'jump': { q.fill(0); const v = clamp((f.vy || 0) / 8.4, -1.1, 1); q[2] = -v * (W ? .42 : .55); q[3] = W ? .1 - .25 * Math.abs(v) : .2; q[6] = v * .2; q[7] = v * .2; q[11] = v * .6; const k = W ? 1 : .36; q[14] = q[17] = (.30 + .20 * v) * k; q[15] = q[18] = .24 * k; q[20] = q[23] = .22 * k; q[21] = q[24] = -.30 * v * k; q[10] = W ? .1 : .5; bl = 4; break; }
    case 'atk': {
      idle(a1, W, time, f.id); const id = f.move;
      if (id === 'fur_u') { const u = clamp((t - SHOW) / 14, 0, 1); blend(q, WAKEUP[b - 1], a1, EASE.io(u ** 2)); q[29] = u < .3 ? -.55 + .70 * u / .3 : .15 * (1 - EASE.out((u - .3) / .7)); if (!W) q[26] = -TAU * (1 - EASE.out(u)); return q; }
      if (id === 'fur_ps') { track([[4, SIT, 'out'], [24, SIT, 'io'], [32, null, 'io']], t, q, a1); if (t > 3 && t < 26) { q[12] = sin(time * 24) * .6; q[9] = .26; q[14] += .035 * sin(time * 16); q[17] -= .035 * sin(time * 16); if (t > 13) { q[6] += .3; q[9] = 0; q[10] = 0; q[8] = sin(t * .5) * .3; } } bl = 2; break; }
      if (id === 'fur_p2') { // แบนราบ ขาถี่ๆ มุดผ่าน แล้วไถลกลับตัวเห่า
        if (t < DIVE[0]) track([[DIVE[0], Q({ y: -.13, z: -.06, p: .16, fl: .25, np: .3, hp: -.4, tp: -.3 }), 'out']], t, q, a1);
        else if (t <= DIVE[1] + 1) { run(q, false, t * 1.7); q[28] = 0; q[0] = -.13; q[2] = .06 * sin(t * 1.3); q[6] = .75; q[7] = -.75; q[11] = -.9; q[10] = 0; q[3] *= .5; }
        else track([[27, Q({ y: -.09, p: -.05, ro: .28, tw: .5, np: -.1, ny: .4, rf: [.05, 0, .10], lf: [-.05, 0, .12], rh: [.06, 0, .06] }), 'out'], [30, Q({ ly: .07, p: -.22, np: -.25, jaw: 1, tp: .2, rf: [0, .05, .05], lf: [0, .05, .05] }), 'out'], [35, null, 'io']], t, q, a1);
        bl = 3; break; }
      if (id === 'fur_pj') { track([[5, Q({ p: .1, fl: .4, np: .3, rf: [0, .12, .05], lf: [0, .12, .05], rh: [0, .10, .04], lh: [0, .10, .04] }), 'out'], [120, Q({ p: -.12, fl: -.1, np: .1, jaw: .7, rf: [.06, .10, .10], lf: [-.06, .10, .10], rh: [.05, .03, -.04], lh: [-.05, .03, -.04] }), 'io']], Math.max(0, t - 14), q, Q({ fl: .4, np: .3, rf: [0, .12, .03], lf: [0, .12, .03], rh: [0, .10, .04], lh: [0, .10, .04] })); q[25] = t < 20 ? -TAU * EASE.io(t / 20) : 0; bl = 2; break; }
      if (id === 'fur_wj' && f.landed) { track(MOVE.fur_wdown, t - 72, q, a1); bl = 2; break; }
      const K = id === 'fur_wd' ? MOVE.fur_w1 : MOVE[id]; if (!K) { q.set(a1); break; }
      track(K, id === 'fur_wd' ? t < 11 ? t * 14 / 11 : t + 3 : t, q, a1); bl = 2.5;
      if (id === 'fur_w2') { if (t > 9 && t < LEAP[0] - 2) { q[5] += sin(t * 1.5) * .16; q[12] = sin(t * 1.1) * .7; } if (t > LEAP[0] && t < LEAP[1]) q[28] += sin((t - LEAP[0]) / (LEAP[1] - LEAP[0]) * PI) * .72; }
      if (id === 'fur_wd' && t < 11) { const k = 1 - t / 11; run(a1, true, f.gait + t * .4); for (const i of LEG) for (let j = 0; j < 3; j++) q[i + j] = mixN(q[i + j], a1[i + j], k); }
      break;
    }
    case 'hurt': { idle(a1, W, time, f.id); const k = 1 - EASE.io(clamp((t - 6) / Math.max(8, f.stun - 6), 0, 1)), d = f.react === 'headR' ? -1 : 1; blend(q, a1, W ? Q({ y: -.10, z: -.24, p: -.10, fl: .20, np: -.35, hp: .30, ny: .8 * d, nr: .5 * d, ro: .16 * d, jaw: .5, tp: -.9, rf: [.05, 0, .10], lf: [0, .16, .16] }) : Q({ ly: .07, z: -.05, p: -.28, fl: .3, np: -.4, ny: .7 * d, nr: .6 * d, jaw: .8, tp: -.8, rf: [.04, .08, .08], lf: [-.04, .07, .08], rh: [0, .02, .04], lh: [0, .03, .05] }), k); if (f.react === 'spin') q[26] = -TAU * EASE.out(Math.min(1, t / (f.stun * .7))); bl = 1.4; break; }
    case 'stun': { q.set(SIT); if (W) q.set(Q({ y: -.36, p: -.35, np: .2, hp: .3, rf: [.05, 0, .1], lf: [-.05, 0, .1], rh: [-.05, 0, .28], lh: [.05, 0, .28] })); else q[14] = q[17] = 0, q[15] = q[18] = .09, q[2] = -.5, q[0] = -.09; const s = time * 9; q[4] = sin(s) * .16; q[9] = sin(s) * .5; q[8] = cos(s) * .5; q[6] += .2 + .1 * cos(s); q[10] = .5; q[12] = sin(s) * .3; bl = 4; break; }
    case 'fall': case 'air': { q.fill(0); const k = W ? 1 : .34; q[25] = -t * (W ? .13 : .26); q[27] = .35; q[3] = .35; q[6] = -.3; q[10] = .9; q[11] = -.6; for (const [j, i] of LEG.entries()) { q[i + 1] = (.24 + .10 * sin(t * .7 + j * 1.7)) * k; q[i + 2] = .22 * k * cos(t * .7 + j * 1.7); } bl = 1.6; break; }
    case 'down': { q.fill(0); const k = W ? 1 : .36; q[27] = 2.75; q[28] = W ? -.50 : -.20; q[3] = .2; q[6] = -.4; q[10] = .6; q[11] = -.4; for (const [j, i] of LEG.entries()) { q[i + 1] = (.36 + .05 * sin(t * .9 + j * 2)) * k; } bl = 3; break; } // หงายท้อง ขาชี้ฟ้า
    case 'rise': { idle(a1, W, time, f.id); track([[6, Q({ y: W ? -.36 : -.12, p: .1, ro: .3, np: .3 }), 'out'], [16, Q({ y: -.02, ny: .5, nr: .7, ro: .15 }), 'io'], [24, null, 'io']], t, q, a1); if (t < 9) { const u = 1 - EASE.io(t / 9); q[27] = 2.75 * u; q[28] = (W ? -.50 : -.20) * u; } if (t > 6 && t < 18) { q[4] = sin(t * 2.4) * .16; q[9] = sin(t * 2.4 + 1) * .6; } bl = 3; break; } // ลุกแล้วสะบัดขน
    case 'win': { idle(a1, W, time, f.id); blend(q, a1, WAKEUP[W ? 0 : 1], W ? 1 : .5 + .5 * sin(t * .3)); bl = 9; break; }
    default: idle(q, W, time, f.id);
  }
  return bl;
}

/* ---------- จัดกระดูก ---------- */
const m0 = new T.Matrix4(), m1 = new T.Matrix4(), R = new T.Matrix4(), mid = new T.Matrix4(), e = new T.Euler(), qa = new T.Quaternion(), qb = new T.Quaternion(), v = new T.Vector3(), s3 = new T.Vector3(), one = new T.Vector3(1, 1, 1), pole = new T.Vector3(), at = new T.Vector3(), to = new T.Vector3();
const rel = (out, parent, x, y, z, rx, ry, rz) => out.compose(v.set(x, y, z), qa.setFromEuler(e.set(rx, ry, rz, 'YXZ')), one).premultiply(parent);
function solve(A, f, t, time, dt) {
  const b = this.b, W = b === WOLF, D = DIM[b], M = A.m, S = A.bs && A.bs.b === b ? A.bs : A.bs = { b, q: new Float32Array(N), from: new Float32Array(N), sn: -1, face: A.face, lean: 0, wag: 0 }, q = S.q;
  if (S.sn !== f.serial) { S.from.set(q); S.sn = f.serial; }
  const bl = pose(q, b, f, t, time); if (typeof bl === 'number' && t < bl) { const u = EASE.out(t / bl); for (let i = 0; i < N; i++) if (i < 25 || i > 27) q[i] = S.from[i] + (q[i] - S.from[i]) * u; }
  // เลี้ยวแล้วตัวเอียง คอหันนำ ก้นกับหางตามทีหลัง
  const d = Math.atan2(sin(A.face - S.face), cos(A.face - S.face)), rate = dt > 0 ? clamp(d / dt, -9, 9) : 0; S.face = A.face; S.lean += (rate - S.lean) * (1 - Math.exp(-(W ? 7 : 14) * dt)); const L = S.lean, fast = f.st === 'run' ? 1 : .55;
  q[4] -= L * (W ? .055 : .05) * fast; q[5] += L * (W ? .080 : .06); q[8] += clamp(L * (W ? .16 : .12), -.7, .7); q[12] += -L * .12; q[8] += A.wob.y * .5; q[6] += A.wob.x * .6; q[9] += A.wob.y * .3;
  if (f.st === 'idle' && f.hp > 0 && A.gaze) q[8] += clamp(A.gaze, -.6, .6) * .7;
  const c = D.c, sq = A.squash, k = 1 + q[29], yaw = A.face + (A.turn || 0);
  R.compose(v.copy(A.at).add(s3.set(0, c * k + q[28], 0)), qb.setFromEuler(e.set(0, yaw, 0, 'XYZ')).multiply(qa.setFromEuler(e.set(q[25], q[26], q[27], 'YXZ'))), s3.set(k * (1 + sq * .5), k * (1 - sq), k * (1 + sq * .5))).multiply(m0.makeTranslation(0, -c, D.at));
  rel(mid, R, 0, D.H + q[0], q[1], q[2], 0, q[4]);
  rel(M[0], mid, 0, 0, -D.L / 2, -q[3], -q[5], 0); rel(M[1], mid, 0, 0, D.L / 2, q[3] * .8, q[5], 0);
  // คอกับหัว: หัวรักษาระดับสายตาไว้ ไม่ก้มเงยตามตัวทั้งหมด
  rel(m1, M[1], ...D.neck, q[6], q[8] * .4, 0); rel(M[2], m1, D.up[0], D.up[1], D.up[2] + q[30], q[7] - q[6] * .55 - (q[2] + q[3] * .8) * .55, q[8] * .6, q[9]); M[2].scale(s3.set(D.hs, D.hs, D.hs));
  rel(M[16], M[2], ...D.jaw, q[10] * (W ? .85 : .62), 0, 0); rel(M[15], M[0], ...D.tail, q[11], q[12], 0);
  for (let i = 0; i < 4; i++) {
    const front = i < 2, s = i % 2 ? 1 : -1, n = front ? (s < 0 ? 3 : 6) : (s < 0 ? 9 : 12), P = front ? D.F : D.B, g = LEG[i], lift = q[g + 1] / D.H;
    v.set(s * D.w * (front ? 1 : .85), front ? -.05 * D.H : -.02 * D.H, front ? .03 : -.03).applyMatrix4(front ? M[1] : M[0]); at.copy(v);
    rel(M[n + 2], R, s * D.w * 1.02 + q[g], q[g + 1], (front ? 1 : -1) * D.L / 2 + (front ? .02 : -.06) * D.H + q[g + 2], clamp(lift * (front ? 2.6 : 2.2), 0, 1.25), 0, 0);
    to.set(0, P[2], -P[3]).applyMatrix4(M[n + 2]); pole.set(s * .10, 0, front ? -1 : 1).transformDirection(front ? M[1] : M[0]);
    A.limb(at, to, P[0], P[1], pole, M[n], M[n + 1]);
  }
  this.mouth.set(0, 0, W ? .45 : .20).applyMatrix4(M[2]); (A.mouth ||= new T.Vector3()).copy(this.mouth);
}
// ก้อนขนตอนลุ้น: ตัวไหนก็หน้าตาเหมือนกัน   กระดูก 0 ก้อน 1 หูแหลม 2 หูฟู 16 ตา   หูผลัดกันโผล่ตามเวลา ไม่ได้ดูดวง
export const BALL = 3, calm = { on: false };
function ball(K) {
  const { b } = K, n = K.lod ? 16 : 34; b.add(blob, DEEP, { scale: [.45, .42, .45] }); // ขนหนาหวีลงข้าง ปลายงอนออก
  for (let j = 0; j < n; j++) { const y = .96 - 1.75 * (j + .5) / n, q = Math.sqrt(1 - y * y), a = j * 2.4, X = cos(a), Z = sin(a), at = (r, h) => [X * r, h, Z * r]; tuft(b, K, [at(q * .36, y * .40 + .05), at(q * .44 + .05, y * .42 - .02), at(q * .47 + .10, y * .42 - .13), at(q * .47 + .17, y * .42 - .17)], .165, j % 4 === 1 ? NIGHT : DEEP, { up: [Z, 0, -X] }); }
  each(s => { b.add(spike, NIGHT, { bone: 1, at: [s * .21, .30, 0], rot: [0, 0, -s * .28], scale: [.165, .46, .09] }).add(spike, '#e58ba6', { bone: 1, at: [s * .212, .31, .035], rot: [0, 0, -s * .28], scale: [.09, .32, .07], line: 0 }); puff(b, K, NIGHT, 2, [s * .47, .16, .06], .21, () => .3, [.8, 1.3, .9]); b.add(blob, MOON, { bone: 16, at: [s * .16, .05, .535], rot: [0, s * .3, 0], scale: [.062, .088, .035], line: .8 }); });
  puff(b, K, NIGHT, 2, [0, .47, 0], .19, () => .2); return b.done();
}
function roll(A, f, t, time) {
  const M = A.m, u = clamp((t - RISE) / (SHOW - RISE), 0, 1), k = .55 + .45 * EASE.out(clamp((t - RISE) / 7, 0, 1)) + .10 * u, sh = calm.on ? 0 : sin(t * 1.9) * (.02 + .07 * u * u), yaw = A.eye ? Math.atan2(A.eye.x - A.at.x, A.eye.z - A.at.z) : A.face, y = .50 + (calm.on ? 0 : Math.abs(sin(t * .32)) * .10);
  R.compose(v.copy(A.at).add(s3.set(0, y, 0)), qb.setFromEuler(e.set(sh * .6, yaw + sh, sh * 1.4)), s3.set(k * (1 + sh * .5), k * (1 - sh * .5), k * (1 + sh * .5)));
  for (let i = 0; i < M.length; i++) M[i].makeScale(0, 0, 0).setPosition(A.at.x, A.at.y + .4, A.at.z);
  const p = (t - RISE) / 11, w = calm.on ? 0 : Math.max(0, sin((p % 1) * PI)) ** .5 * (p < 3 ? 1 : 0), sharp = Math.floor(p) % 2 === 0; // แหลม ฟู แหลม แล้วหด
  M[0].copy(R); rel(M[1], R, 0, 0, 0, 0, 0, 0).scale(s3.setScalar(sharp ? .02 + w : .02)); rel(M[2], R, 0, 0, 0, 0, 0, 0).scale(s3.setScalar(sharp ? .02 : .02 + w)); rel(M[16], R, 0, 0, 0, 0, 0, 0).scale(s3.set(1, t % 23 < 3 ? .12 : 1, 1));
  (A.mouth ||= new T.Vector3()).copy(A.at).setY(A.at.y + .5); A.bs = null;
}
const bag = {}, MAKE = [null, wolf, poodle, ball], make = (b, id) => ({ b, mouth: new T.Vector3(), solve: b === BALL ? roll : solve, geo: (K, f, lod) => bag[b + '/' + id + '/' + lod] ||= MAKE[b](K, id) }), forms = {};
export const beastOf = f => { const b = f.item === 'fur' && f.k ? f.k.b || (f.st === 'atk' && f.move === 'fur_u' && f.t >= RISE && f.t < SHOW ? BALL : 0) : 0; return b ? forms[b + '/' + f.id] ||= make(b, f.id) : null; };
