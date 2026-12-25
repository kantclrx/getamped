// ภาพของป้ายรถเมล์ผี: ป้ายเหล็กเคลือบเอียงๆ แขวนจากเสาโค้ง ตาปรือเหมือนอดนอน มีโคมกับกริ่งห้อย   รถสาย 61 เป็นโครงซี่ๆ โปร่งจนเห็นคนข้างใน ล้อเป็นดวงไฟ หมอกลากท้าย
// พี่ชิดใน กระเป๋ารถ: เงาแขนยาวสวมหมวกแก๊ป เขย่ากระบอกตั๋วแก๊บๆ
// ภาษาภาพ = ของบนรถเมล์เก่า: ตั๋วฉีกปลายหยัก เลขบนป้าย เส้นประถนน วงเสียงกริ่ง หมอกตัดขอบเรียบ
import { eyes } from '../maps.js'; import { span } from '../ground.view.js';
import { SHADE, LIGHT } from '../look.js'; import { Build } from '../rig.js'; import { covers } from '../crew.js'; import { WAIT, HEAD, FRAME, BIG, HANG, lane, front, rolling, where } from './bus.js';
const MIST = '#9af5dc', TEAL = '#1f8088', LAMP = '#ffd47a', DEEP = '#12404c', INK = '#0b2029', CREAM = '#fff6dc', RUST = '#b5653a', ROSE = '#ff7f6b', TAU = 6.283;
const RIDE = []; // ใครปล่อยเที่ยวสุดท้ายไปเมื่อ tick ไหน (ใช้กับกล้องเท่านั้น)
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a), ease = u => u * u * (3 - 2 * u);

/* ---------- ท่าทาง ---------- */
const low = { h: [0, .52, .02], hr: [.1, 0, 0], c: [.34, 0, 0], n: [-.15, 0, 0], r: [-.28, .09, -.26], l: [.26, .09, .28], rp: .5 };
const poses = {
  rest: { h: [0, .72, 0], hr: [0, .22, .03], c: [.02, .06, -.04], n: [.10, -.24, .08], R: [-.36, 1.16, .20], L: [.24, .84, .22], W: [-.16, .98, .10], r: [-.19, .09, .14], l: [.22, .09, -.14], lp: .2 }, // ยืนเอียงพิงเสาเหมือนรอรถมานาน
  guard: { h: [0, .58, -.06], hr: [.05, .1, 0], c: [.20, .1, 0], n: [.08, -.1, 0], R: [-.18, .94, .48], L: [.12, 1.34, .46], W: [.34, .93, .12], r: [-.26, .09, -.22], l: [.24, .09, .26], rp: .4 },
  stride(out, s, c, run) { if (run) { out.set([-.32, 1.42 + Math.abs(c) * .04, -.06, .42, 1.02 + s * .12, .06 + s * .42], 12); out.set([.05, .50, -.86], 32); } else { out.set([-.36, 1.18 + Math.abs(c) * .03, .20 + c * .05, .36, .92, .08 + s * .18], 12); out.set([-.12, .98, .14], 32); } }, // แบกป้ายพาดบ่าวิ่ง
  adjust(out, f, t, time) {
    const k = f.k, v = Math.hypot(f.vx, f.vz); void v;
    if (f.st === 'idle' && k) { const u = t % 210; if (u > 100 && u < 160) { const a = Math.sin((u - 100) / 60 * Math.PI); out[15] -= a * .16; out[16] += a * .62; out[17] += a * .16; out[9] += a * .16; out[10] += a * .3; } if (k.s && !k.big && k.c < 60 && k.c > 0) { out[9] -= .08; out[1] += Math.abs(Math.sin(time * 9)) * .02; } } // ยกข้อมือดูนาฬิกา
    if (f.st === 'atk' && f.move === 'bus_o' && k) { const s = Math.sin(time * (k.h.by >= 0 ? 9 : 5)) * (k.h.by >= 0 ? .16 : .08); out[19] += s; out[22] += s * .8; out[5] += s * .3; if (k.h.by >= 0) { out[20] += .12; out[23] += .10; out[21] -= .22; out[24] -= .30; } }
    if (f.st === 'atk' && f.move === 'bus_p' && t > 6 && t < 19) out[12] += Math.sin(time * 60) * .015;
    if (f.st === 'win') { const j = Math.abs(Math.sin(t * .10)); out.set([-.34, 1.20, .16, .30, 1.72 + j * .16, .22], 12); out.set([-.10, .99, .05], 32); out[9] = -.12; out[10] = .3; } // โบกรถกลับบ้าน
  },
  kneel: {
    bus_j: { h: [0, .36, -.02], hr: [.14, 0, 0], c: [.34, 0, 0], n: [-.3, 0, 0], R: [-.10, .62, .52], L: [.10, .84, .44], W: [.02, -.42, .90], r: [-.30, .10, -.18], l: [.26, .10, .28], rp: .6 },
    bus_o: { h: [0, .24, -.10], hr: [-.35, .2, .1], c: [.45, 0, 0], n: [.2, .2, .2], R: [-.42, .22, -.24], L: [.44, .24, -.20], W: [-.3, .5, .8], r: [-.20, .12, .66], l: [.24, .24, .58], rp: -.5, lp: -.4 },
    bus_o2: { h: [0, .50, 0], c: [.26, 0, 0], n: [-.1, 0, 0], R: [-.40, 1.06, .10], L: [.44, .96, .16], W: [-.4, .8, -.4], r: [-.24, .09, -.24], l: [.24, .09, .26] },
  },
  side: { bus_o2: 'F', bus_p: 'L' },
  moves: {
    bus_1: [[5, { h: [-.02, .66, -.10], hr: [.02, -.8, 0], c: [.06, -.5, 0], n: [0, 1.15, 0], R: [-.50, 1.16, -.18], L: [-.10, 1.18, .30], W: [-.86, .30, -.40], r: [-.22, .09, -.26], l: [.20, .09, .22] }, 'out'], [9, { h: [.02, .64, .18], hr: [.08, .5, 0], c: [.14, .45, 0], n: [-.06, -.8, 0], R: [-.02, 1.16, .66], L: [.26, 1.10, .46], W: [.30, .02, .95], r: [-.18, .09, -.36], l: [.20, .09, .38], rp: .6, rs: 1.2 }, 'in'], [17, { h: [.02, .65, .14], hr: [.06, .8, 0], c: [.12, .6, 0], n: [-.06, -1.2, 0], R: [.24, 1.08, .52], L: [.44, 1.02, .22], W: [.88, -.10, .45], r: [-.18, .09, -.36], l: [.20, .09, .38], rp: .6 }, 'out']],
    bus_2: [[5, { h: [.03, .62, .02], hr: [.06, .9, 0], c: [.16, .6, 0], n: [0, -1.2, 0], R: [.34, 1.02, .22], L: [.46, 1.24, .02], W: [.90, .26, -.22] }, 'out'], [9, { h: [-.02, .64, .20], hr: [.06, -.4, 0], c: [.10, -.45, 0], n: [-.05, .8, 0], R: [-.22, 1.10, .62], L: [.02, 1.04, .52], W: [-.42, .04, .90], r: [-.22, .09, .38], l: [.20, .09, -.32], lp: .6, rs: 1.2 }, 'in'], [17, { h: [-.03, .65, .14], hr: [.04, -.9, 0], c: [.06, -.6, 0], n: [-.05, 1.3, 0], R: [-.56, 1.02, .24], L: [-.24, 1.12, .34], W: [-.94, .10, .10], r: [-.22, .09, .38], l: [.20, .09, -.32], lp: .6 }, 'out']],
    // กดกริ่ง: ชูป้ายขึ้นแล้วกระทุ้งโคนเสาไปข้างหน้า
    bus_3: [[9, { h: [0, .72, -.12], hr: [-.04, -.4, 0], c: [-.10, -.2, 0], n: [.05, .5, 0], R: [-.30, 1.50, .02], L: [.02, 1.40, .28], W: [-.08, .98, -.18], r: [-.22, .09, -.28], l: [.20, .13, .26] }, 'out'], [12, { h: [0, .58, .24], hr: [.16, .1, 0], c: [.24, .1, 0], n: [-.24, -.15, 0], R: [-.12, 1.16, .74], L: [.14, 1.02, .70], W: [-.02, .96, -.28], r: [-.20, .12, -.46], l: [.20, .09, .46], rp: .9, rs: 1.25, ls: 1.25 }, 'in'], [22, { h: [0, .60, .20], hr: [.12, .1, 0], c: [.18, .1, 0], n: [-.18, -.15, 0], R: [-.12, 1.20, .66], L: [.14, 1.06, .62], W: [-.02, .97, -.22], r: [-.20, .10, -.42], l: [.20, .09, .44], rp: .8 }, 'io']],
    bus_s: [[13, { h: [0, .82, -.08], hr: [-.12, 0, 0], c: [-.22, 0, 0], n: [.10, 0, 0], R: [-.16, 1.86, .02], L: [.14, 1.66, .06], W: [0, .99, -.10], r: [-.20, .12, -.18], l: [.20, .20, .10], lp: .4 }, 'out'], [19, { h: [0, .44, .14], hr: [.24, 0, 0], c: [.40, 0, 0], n: [-.34, 0, 0], R: [-.12, .92, .72], L: [.10, .72, .70], W: [0, 1, .02], r: [-.30, .10, -.36], l: [.26, .09, .36], rp: .7, rs: 1.2 }, 'in'], [30, { h: [0, .50, .10], hr: [.18, 0, 0], c: [.28, 0, 0], n: [-.26, 0, 0], R: [-.12, 1.02, .66], L: [.10, .82, .64], W: [0, 1, .02], r: [-.28, .09, -.32], l: [.26, .09, .34], rp: .6 }, 'io']],
    bus_h: [[8, { h: [0, .66, -.02], hr: [.02, .2, 0], c: [.06, .1, 0], n: [.04, -.2, 0], R: [-.10, 1.34, .46], L: [.14, 1.10, .46], W: [0, 1, 0], r: [-.24, .09, -.12], l: [.24, .09, .16] }, 'out']],
    // ชิดในหน่อย: หันหน้าป้ายดันด้วยสองมือ มีเงาพี่ชิดในช่วยดันข้างหลัง
    bus_p: [[14, { h: [0, .56, -.22], hr: [.02, -.3, 0], c: [.16, -.2, 0], n: [-.05, .45, 0], R: [-.26, 1.10, .06], L: [.24, 1.16, .10], W: [.94, .30, .10], r: [-.24, .09, -.46], l: [.22, .09, .22], rp: .5 }, 'out'], [19, { h: [0, .58, .32], hr: [.30, 0, 0], c: [.18, 0, 0], n: [-.38, 0, 0], R: [-.24, 1.20, .92], L: [.26, 1.24, .92], W: [.96, .26, .04], r: [-.20, .16, -.56], l: [.22, .09, .48], rp: 1.1, rs: 1.35, ls: 1.35 }, 'in'], [32, { h: [0, .60, .26], hr: [.24, 0, 0], c: [.14, 0, 0], n: [-.30, 0, 0], R: [-.24, 1.18, .84], L: [.26, 1.22, .84], W: [.96, .26, .04], r: [-.20, .12, -.52], l: [.22, .09, .46], rp: 1 }, 'io']],
    // วิ่งไล่รถ: สไลด์ก้นไถพื้น มือซ้ายเอื้อมไปข้างหน้า ป้ายกวาดต่ำ
    bus_d: [[7, { ...low, h: [0, .54, -.02], R: [-.44, .90, -.24], L: [.20, 1.40, .52], W: [-.70, -.10, -.70] }, 'out'], [10, { h: [0, .28, -.06], hr: [-.40, .5, .1], c: [.30, .2, 0], n: [.12, -.5, 0], R: [-.22, .44, .50], L: [.26, 1.16, .74], W: [-.44, -.20, .88], r: [-.10, .10, .62], l: [.24, .10, -.24], rp: -.2, lp: 1.2, ls: 1.3 }, 'in'], [20, { h: [0, .28, -.06], hr: [-.36, .9, .1], c: [.30, .3, 0], n: [.12, -.9, 0], R: [.16, .42, .52], L: [.30, 1.20, .72], W: [.66, -.18, .72], r: [-.10, .10, .62], l: [.24, .10, -.24], rp: -.2, lp: 1.2, ls: 1.3 }, 'io'], [34, { h: [0, .34, -.02], hr: [.2, .2, 0], c: [.42, 0, 0], n: [.2, 0, 0], R: [-.24, .40, .30], L: [.26, .36, .34], W: [-.3, .3, .9], r: [-.20, .10, -.30], l: [.20, .10, .20], rp: 1 }, 'out']],
    // ลากป้าย: หลังค้อม สองมือดึงเสาข้ามบ่าเหมือนลากรถ
    bus_r: [[11, { h: [0, .52, -.02], hr: [.10, .4, 0], c: [.24, .3, 0], n: [-.1, -.6, 0], R: [-.24, 1.18, -.16], L: [.04, 1.32, .04], W: [-.10, .30, -.95], r: [-.24, .09, -.24], l: [.22, .09, .26] }, 'out'], [17, { h: [0, .52, .22], hr: [.62, 0, 0], c: [.20, 0, 0], n: [-.70, 0, 0], R: [-.20, 1.24, .22], L: [.16, 1.26, .24], W: [0, .16, -.98], r: [-.18, .26, -.62], l: [.20, .16, .30], rp: 1.2 }, 'in'], [32, { h: [0, .54, .22], hr: [.58, 0, 0], c: [.20, 0, 0], n: [-.66, 0, 0], R: [-.20, 1.22, .20], L: [.16, 1.24, .22], W: [0, .18, -.98], r: [-.18, .16, .32], l: [.20, .26, -.60], lp: 1.2 }, 'io'], [44, { h: [0, .56, -.08], hr: [-.08, 0, 0], c: [.24, 0, 0], n: [.05, 0, 0], R: [-.20, 1.02, .10], L: [.24, .92, .22], W: [-.1, .7, -.7], r: [-.22, .09, .34], l: [.22, .09, -.26] }, 'out']],
    bus_j: [[8, { h: [0, .94, 0], hr: [-.22, 0, 0], c: [-.28, 0, 0], n: [.3, 0, 0], R: [-.14, 1.92, -.10], L: [.12, 1.80, -.08], W: [0, .50, -.86], r: [-.20, .46, -.30], l: [.20, .62, .10], rp: 1.1 }, 'out'], [12, { h: [0, .92, -.02], hr: [.34, 0, 0], c: [.46, 0, 0], n: [-.3, 0, 0], R: [-.10, 1.08, .66], L: [.10, 1.22, .60], W: [0, -.36, .93], r: [-.20, .70, -.46], l: [.20, .80, -.20], rp: 1.3, lp: 1.2, rs: 1.3 }, 'in']],
    // โหนราว: ชูมือขวาสุดแขน ตัวห้อย ขาแกว่ง
    bus_o: [[6, { h: [0, .80, -.02], hr: [.02, .2, .04], c: [-.08, 0, .06], n: [-.16, 0, .1], R: [-.10, 2.06, .10], L: [.38, .92, .06], W: [-.25, -.90, -.30], r: [-.14, .20, -.10], l: [.14, .26, .08], rp: .9, lp: .8, rs: 1.15 }, 'out']],
    bus_o2: [[2, { h: [0, .90, -.06], hr: [-.2, .2, 0], c: [.25, 0, 0], n: [.1, 0, 0], R: [-.40, 1.72, -.24], L: [.44, 1.30, -.10], W: [-.3, .5, -.8], r: [-.12, .80, .30], l: [.14, .74, .24] }, 'out'], [5, { h: [0, .92, .06], hr: [-.52, .1, 0], c: [.20, 0, 0], n: [.35, 0, 0], R: [-.48, 1.56, -.30], L: [.48, 1.36, -.26], W: [-.3, .4, -.86], r: [-.08, .84, .98], l: [.12, .74, .92], rp: -.5, lp: -.5, fs: 1.35 }, 'in'], [26, { h: [0, .90, .06], hr: [-.44, .1, 0], c: [.20, 0, 0], n: [.3, 0, 0], R: [-.48, 1.50, -.26], L: [.48, 1.32, -.22], W: [-.3, .4, -.86], r: [-.08, .80, .92], l: [.12, .70, .86], rp: -.4, lp: -.4 }, 'io']],
    // ขอดูตั๋ว: ยื่นมือแบไปข้างหน้า ป้ายตั้งข้างตัว
    bus_g: [[3, { h: [0, .66, -.06], hr: [.02, -.3, 0], c: [.06, -.1, 0], n: [.05, .3, .14], R: [-.42, 1.06, .02], L: [.14, 1.26, .62], W: [-.10, .99, .02], r: [-.22, .09, -.18], l: [.20, .09, .20], ls: 1.2 }, 'out'], [15, { h: [0, .66, -.06], hr: [.02, -.3, 0], c: [.06, -.1, 0], n: [.05, .3, -.12], R: [-.42, 1.06, .02], L: [.14, 1.24, .62], W: [-.10, .99, .02], r: [-.22, .09, -.18], l: [.20, .09, .20], ls: 1.2 }, 'io'], [30, { ...low, h: [0, .60, .0], R: [-.38, .98, .16], L: [.36, .80, .20], W: [-.1, .95, .3] }, 'io']],
    bus_g2: [[3, { h: [.02, .60, -.10], hr: [.04, .8, 0], c: [.10, .5, 0], n: [0, -1.2, 0], R: [-.30, 1.06, .20], L: [.58, 1.46, -.24], W: [-.3, .94, .1] }, 'out'], [6, { h: [-.02, .62, .28], hr: [.18, -.5, 0], c: [.18, -.4, 0], n: [-.2, .8, 0], R: [-.54, 1.02, -.18], L: [.02, 1.48, 1.00], W: [-.4, .88, -.2], r: [-.20, .12, -.46], l: [.20, .09, .48], rp: .9, ls: 1.5 }, 'in'], [18, { h: [-.02, .66, .20], hr: [.08, -.6, 0], c: [.08, -.4, 0], n: [-.1, .9, .1], R: [-.52, 1.04, -.12], L: [-.06, 1.42, .80], W: [-.4, .88, -.2], r: [-.20, .10, -.40], l: [.20, .09, .42], rp: .7 }, 'io']],
    // ป้ายบังตัว: หมอบหลังแผ่นป้าย โผล่มาแค่ตา
    bus_k: [[4, { ...low, h: [0, .46, -.10], c: [.30, 0, 0], n: [-.12, 0, 0], R: [-.16, .84, .52], L: [.18, .96, .50], W: [.08, .30, .95], r: [-.32, .09, -.22], l: [.30, .09, .16] }, 'out'], [18, { ...low, h: [0, .45, -.12], c: [.30, 0, 0], n: [-.12, 0, 0], R: [-.16, .84, .50], L: [.18, .96, .48], W: [.08, .30, .95], r: [-.32, .09, -.22], l: [.30, .09, .16] }, 'io'], [34, { ...low, h: [0, .56, .02], R: [-.36, .94, .20], L: [.36, .9, .2], W: [-.1, .9, .4] }, 'io']],
    bus_k2: [[5, { h: [0, .56, -.12], hr: [.06, .9, 0], c: [.16, .6, 0], n: [0, -1.2, 0], R: [.30, .82, .20], L: [.50, 1.02, -.06], W: [.82, -.30, -.40] }, 'out'], [9, { h: [-.02, .72, .26], hr: [.02, -.5, 0], c: [-.04, -.45, 0], n: [-.12, .8, 0], R: [-.26, 1.44, .74], L: [.10, 1.32, .62], W: [-.24, .76, .60], r: [-.22, .09, .46], l: [.20, .12, -.42], lp: 1, rs: 1.35 }, 'in'], [20, { h: [-.03, .74, .18], hr: [-.04, -1.1, 0], c: [-.14, -.6, 0], n: [-.1, 1.5, 0], R: [-.70, 1.66, .06], L: [-.30, 1.56, .22], W: [-.72, .66, -.22], r: [-.22, .09, .42], l: [.20, .10, -.38], lp: .9 }, 'out']],
    // เที่ยวสุดท้าย: ถอนหายใจดูนาฬิกา แล้วยื่นแขนโบกรถสุดตัว ไม่หันไปมอง
    bus_u: [[10, { h: [0, .70, 0], hr: [0, .3, 0], c: [.08, .1, 0], n: [.34, .3, .1], R: [-.38, 1.14, .14], L: [.10, 1.42, .36], W: [-.08, .99, .06], r: [-.20, .09, .10], l: [.22, .09, -.10] }, 'out'], [24, { h: [0, .70, 0], hr: [0, .3, 0], c: [.08, .1, 0], n: [.36, .3, .1], R: [-.38, 1.14, .14], L: [.10, 1.44, .36], W: [-.08, .99, .06], r: [-.20, .09, .10], l: [.22, .09, -.10] }, 'io'], [30, { h: [-.06, .70, .04], hr: [0, -.5, -.10], c: [-.06, -.3, -.10], n: [-.05, 1.1, .06], R: [-.50, 1.10, -.02], L: [.86, 1.42, .30], W: [-.24, .97, 0], r: [-.28, .09, .02], l: [.28, .09, .12], ls: 1.45, lp: .3 }, 'in'], [88, { h: [-.06, .70, .04], hr: [0, -.5, -.10], c: [-.06, -.3, -.10], n: [-.05, 1.1, .06], R: [-.50, 1.10, -.02], L: [.88, 1.46, .28], W: [-.24, .97, 0], r: [-.28, .09, .02], l: [.28, .09, .12], ls: 1.45, lp: .3 }, 'io']],
  },
};

/* ---------- รูปวาดเอฟเฟกต์ ---------- */
const INKC = 'vec3(.05, .13, .17)';
const particles = {
  // ตั๋วฉีก: สี่เหลี่ยมยาว ปลายหยัก มีรอยปรุกับรูตอก
  bus_tix: `vec2 q = p; q.x *= 1.; float saw = abs(fract(q.y * 4.) - .5) * .16, d = max(abs(q.x) - .92 + (q.x > 0. ? saw : 0.), abs(q.y) - .46); a = sm(d) * (t > .85 ? (1. - t) * 6.6 : 1.); float hole = length(q - vec2(-.55, .0)) - .16, perf = max(abs(q.x + .18) - .025, abs(fract(q.y * 5.) - .5) - .26); c = d > -.09 ? ${INKC} : hole < 0. ? ${INKC} : perf < 0. ? ${INKC} : abs(q.y + .02) < .07 && q.x > .02 && q.x < .66 ? vB : q.x < -.18 ? vB : vA;`,
  // หมอก: ก้อนม้วนตัดขอบเรียบ
  bus_fog: `float n = noise(p * 2.2 + s * 9.) * .5 + noise(p * 4.6 - t * 2. + s * 5.) * .25; float d = length(p * vec2(1., 1.25)) - (.62 + n * .5) * (t < .2 ? .5 + t * 2.5 : 1.), hole = length(p - vec2(.2, .15)) - t * 1.05; a = sm(d) * sm(-hole) * .82; c = d > -.13 ? vB : vA;`,
  // วงกริ่ง: ซีกโค้งซ้อนสามชั้นสองข้าง
  bus_ding: `float R = .28 + t * .62, w = .07 * (1. - t * .6), side = step(.35, abs(p.x) / max(r, .01)); float d = min(abs(r - R), min(abs(r - R * .72), abs(r - R * .44))) - w; a = sm(d) * side * (1. - smoothstep(.7, 1., t)); c = d > -.028 ? ${INKC} : r > R * .86 ? vA : vB;`,
  // เส้นถนนวิ่งผ่าน
  bus_road: `float w = .30 * (1. - t), d = max(abs(p.y) - w, abs(p.x) - .95); float cut = step(.30, fract(p.x * 1.6 + s)); a = sm(d) * cut; c = abs(p.y) > w - .10 ? ${INKC} : vA;`,
  // ชน: ตราประทับหน้าตั๋ว ดาวแฉกเหลี่ยมมีวงใน
  bus_stamp: `float n = 12., k = abs(fract(an / 6.28318 * n + s) - .5) * 2., pop = t < .2 ? .6 + t * 2.1 : 1.02; float R = mix(.76, .98, step(.5, k)) * pop, hole = smoothstep(.45, 1., t) * 1.05, d = r - R; a = sm(d) * sm(hole - r); float bar = max(abs(p.y) - .20, abs(p.x) - .66); c = d > -.06 ? ${INKC} : bar < 0. ? (bar > -.05 ? ${INKC} : vec3(1., .97, .87)) : abs(r - R * .80) < .035 ? ${INKC} : r < R * .78 ? vA : vB;`,
  // แสงไฟหน้า: เส้นแนวนอนยาวกับวงกลม
  bus_beam: `float d = min(length(p * vec2(.75, 4.5)) - .8 * (1. - t), length(p) - .42 * (1. - t)); a = sm(d); c = length(p) < .3 * (1. - t) ? vec3(1.) : vA;`,
};

/* ---------- เสียง: กระบอกตั๋วแก๊บๆ กริ่งรถเมล์ เครื่องดีเซลเก่า ---------- */
const clack = (s, n = 2, v = .3, at = 0) => { if (!s.ready()) return; for (let i = 0; i < n; i++) { s.noise(3600, 2400, .025, v, { at: at + i * .085, q: 5 }); s.tone(1250 + i * 160, 900, .035, v * .6, { type: 'square', dirty: false, at: at + i * .085 }); } };
const ding = (s, v = .22, k = 1, n = 1) => { if (!s.ready()) return; for (let i = 0; i < n; i++) for (const [f, g, l] of [[1568, 1, .7], [3951, .45, .35], [2349, .3, .5]]) s.tone(f * k, f * k * .997, l, v * g, { type: 'sine', dirty: false, wet: .4, at: i * .13 }); };
const horn = (s, v = .24, k = 1) => { if (!s.ready()) return; for (const f of [233, 294, 349]) s.tone(f * k, f * k * .97, .42, v * .5, { type: 'sawtooth', a: .03, wet: .45 }); };
const motor = (s, v = .5, l = .7, k = 1) => { if (!s.ready()) return; s.tone(58 * k, 96 * k, l, v, { type: 'sawtooth', a: .05 }); s.noise(180, 420 * k, l, v * .7, { a: .08, q: .7 }); };
const brake = (s, v = .22) => { if (!s.ready()) return; s.tone(2100, 1500, .24, v, { type: 'triangle', dirty: false, a: .02, wet: .3 }); s.noise(5200, 1800, .30, v * .9, { q: 1.2 }); };
const swish = (s, v = .4, k = 1) => { if (!s.ready()) return; s.noise(420 * k, 2200 * k, .12, v, { a: .04, q: 1 }); s.tone(320 * k, 250 * k, .10, v * .22, { type: 'square', dirty: false, at: .04 }); };

let tint = null; const paint = V => tint ||= Object.fromEntries(Object.entries({ m: MIST, t: TEAL, l: LAMP, d: DEEP, c: CREAM, r: ROSE }).map(([n, c]) => [n, new V.T.Color(c)]));
const vec = (V, x, y, z) => new V.T.Vector3(x, y, z), tell = (V, x, y, z, id, text, good) => V.tag({ x, y, z }, text, good ? (id ? 0 : 1) : (id ? 1 : 0));
const say = (V, id, y, text, good) => { const f = V.w.f[id]; tell(V, f.x, f.y + y, f.z, id, text, good); };
const tix = (V, x, y, z, n, o = {}) => { const c = paint(V), { sp = 2.6, up = 3.4, s = .17, A = 'c', B = 'r', life = .9 } = o; for (let i = 0; i < n * V.fx.q; i++) { const q = rnd(.8, 1.25) * s; V.fx.add({ k: 'bus_tix', p: vec(V, x + rnd(-.1, .1), y + rnd(-.1, .1), z + rnd(-.1, .1)), v: vec(V, rnd(-sp, sp), rnd(.4, 1) * up, rnd(-sp, sp)), g: 5, drag: 2.2, w: q, h: q, w1: q, h1: q, life: rnd(.7, 1.1) * life, rot: rnd(0, 6), dr: rnd(-7, 7), ca: c[A], cb: c[B], z: 5 }); } };
const fog = (V, x, y, z, S, o = {}) => { const c = paint(V), { life = .6, vx = 0, vy = .5, vz = 0, A = 'm', B = 't' } = o; V.fx.add({ k: 'bus_fog', p: vec(V, x, y, z), v: vec(V, vx, vy, vz), drag: 1.5, w: S * .6, h: S * .5, w1: S * 1.3, h1: S, life, rot: rnd(-.4, .4), s: rnd(0, 1), ca: c[A], cb: c[B], z: 2 }); };
const bell = (V, x, y, z, S, life = .4) => { const c = paint(V); V.fx.add({ k: 'bus_ding', p: vec(V, x, y, z), w: S, h: S, w1: S * 1.15, h1: S * 1.15, life, ca: c.l, cb: c.c, z: 7 }); };
const stamp = (V, x, y, z, S, life = .3, A = 'l', B = 't') => { const c = paint(V); V.fx.add({ k: 'bus_stamp', p: vec(V, x, y, z), w: S * .7, h: S * .7, w1: S, h1: S, life, rot: rnd(-.35, .35), s: rnd(0, .1), ca: c[A], cb: c[B], z: 6, pull: -.8 }); };
const road = (V, x, y, z, a, L, w = .2, life = .28, A = 'c') => { const c = paint(V); V.fx.add({ k: 'bus_road', p: vec(V, x, y, z), mode: 'ground', rot: Math.PI / 2 - a, w: L, h: w, w1: L * 1.15, h1: w * .6, life, s: rnd(0, 1), ca: c[A], cb: c.t, z: 3 }); };
const top = a => { const e = a.m[15].elements; return { x: e[12] + e[4] * .85, y: e[13] + e[5] * .85, z: e[14] + e[6] * .85 }; };

/* ---------- ป้าย: เสาโค้งปลายงอ แผ่นป้ายห้อยเอียง โคมกับกริ่ง ---------- */
const HOOKP = [.17, .86, 0];
function pole(b, T, bone, y0, y1) {
  const tube = new T.CylinderGeometry(1, 1, 1, 10), ball = new T.SphereGeometry(1, 10, 8); b.add(tube, TEAL, { bone, at: [0, (y0 + y1) / 2, 0], scale: [.028, y1 - y0, .028] }); for (const y of [y0 + .04, -.06, .30]) b.add(tube, y > .2 ? LAMP : RUST, { bone, at: [0, y, 0], scale: [.040, .05, .040] });
  b.add(new T.TorusGeometry(.13, .027, 7, 14, Math.PI), TEAL, { bone, at: [.13, y1 - .01, 0] }); b.add(ball, LAMP, { bone, at: [.26, y1 - .03, 0], scale: [.045, .05, .045] }); // ปลายงอเหมือนตะขอ
  b.add(ball, LAMP, { bone, at: [-.10, y1 - .16, .02], scale: [.055, .05, .055] }); b.add(tube, RUST, { bone, at: [-.10, y1 - .215, .02], scale: [.064, .018, .064] }); b.add(tube, TEAL, { bone, at: [-.05, y1 - .11, .01], scale: [.012, .10, .012], rot: [0, 0, -1.1] }); // กริ่ง
}
// แผ่นป้าย: ศูนย์อยู่ที่จุดแขวน   หน้าเป็นรูปรถมองตรงๆ ตาปรือ
function plate(b, T, bone, s = 1) {
  const box = new T.BoxGeometry(1, 1, 1), ball = new T.SphereGeometry(1, 12, 9), shape = (w, h, r) => { const q = new T.Shape(), x = w / 2, y = h / 2; q.moveTo(-x + r, -y); q.lineTo(x - r, -y); q.quadraticCurveTo(x, -y, x, -y + r); q.lineTo(x, y - r); q.quadraticCurveTo(x, y, x - r, y); q.lineTo(-x + r, y); q.quadraticCurveTo(-x, y, -x, y - r); q.lineTo(-x, -y + r); q.quadraticCurveTo(-x, -y, -x + r, -y); return q; }, slab = (w, h, r, d) => new T.ExtrudeGeometry(shape(w, h, r), { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2), put = (g, c, at, scale = [1, 1, 1], rot = [0, 0, 0]) => b.add(g, c, { bone, at: at.map(v => v * s), scale: scale.map(v => v * s), rot });
  for (const x of [-.13, .13]) put(box, RUST, [x, -.035, 0], [.014, .09, .014]);
  put(slab(.50, .54, .10, .045), CREAM, [0, -.34, 0]); put(slab(.44, .48, .08, .062), TEAL, [0, -.34, 0]);
  for (const z of [1, -1]) { // หน้ารถ: กระจกคือเปลือกตา ไฟหน้าคือแก้ม
    put(slab(.32, .30, .07, .012), CREAM, [0, -.32, z * .034]); put(slab(.26, .13, .04, .012), INK, [0, -.275, z * .042]);
    for (const x of [-.066, .066]) { put(ball, LAMP, [x, -.292, z * .048], [.040, .036, .012]); put(ball, INK, [x + .008, -.300, z * .058], [.016, .018, .008]); put(box, MIST, [x, -.258, z * .055], [.100, .036, .022], [0, 0, x > 0 ? -.10 : .10]); put(ball, ROSE, [x * 1.7, -.405, z * .044], [.028, .024, .010]); }
    put(box, INK, [0, -.415, z * .044], [.075, .012, .010]); put(box, LAMP, [0, -.195, z * .044], [.17, .030, .012]);
  }
  for (const x of [-.10, .10]) put(ball, INK, [x, -.49, 0], [.034, .034, .036]);
}

export default {
  id: 'bus', colors: [MIST, TEAL, LAMP], dark: '#0d3a45', portrait: .35, poses, particles, reach: .80, trail: { width: .16, kind: 0 },
  gear(b, { T }) {
    pole(b, T, 15, -.72, .86); plate(b, T, 16); const ball = new T.SphereGeometry(1, 12, 8), tube = new T.CylinderGeometry(1, 1, 1, 14), box = new T.BoxGeometry(1, 1, 1);
    // ชุดเด็กรถ: ผ้าขนหนูพาดคอ กระบอกตั๋วที่เอว นาฬิกาข้อมือเรือนใหญ่
    b.add(new T.TorusGeometry(.150, .045, 8, 18), CREAM, { bone: 1, at: [0, .335, 0], rot: [Math.PI / 2 - .18, 0, 0], scale: [1.05, 1, 1.1] }); for (const x of [-.10, .10]) { b.add(box, CREAM, { bone: 1, at: [x, .20, .185], scale: [.075, .26, .03], rot: [-.12, 0, x] }); b.add(box, TEAL, { bone: 1, at: [x * 1.12, .10, .205], scale: [.077, .03, .032], rot: [-.12, 0, x] }); }
    b.add(tube, LAMP, { bone: 0, at: [.235, -.02, .06], scale: [.050, .20, .050], rot: [0, 0, .25] }); b.add(tube, RUST, { bone: 0, at: [.235, -.02, .06], scale: [.054, .03, .054], rot: [0, 0, .25] }); b.add(box, CREAM, { bone: 0, at: [.265, -.15, .075], scale: [.05, .09, .012], rot: [0, 0, .3] });
    b.add(tube, RUST, { bone: 7, at: [0, .20, 0], scale: [.082, .035, .082] }); b.add(ball, CREAM, { bone: 7, at: [0, .20, .078], scale: [.050, .050, .018] });
  },
  // แผ่นป้ายแกว่งจากปลายเสา ช้ากว่าเสาหนึ่งจังหวะ
  weapon(a, { T, M, k, dt }) {
    const F = a.busF || {}, d = Math.min(.05, dt || .016), q = a.busQ ||= new T.Matrix4(), e = M[15].elements, t = a.busT ||= { x: e[4], z: e[6], v: 0, r: 0 }; const right = e[4] * e[0] + 0, spin = ((e[4] - t.x) * e[0] + (e[6] - t.z) * e[2]) / d; void right; t.x = e[4]; t.z = e[6];
    const lean = Math.atan2(e[1], Math.max(.25, e[5])), rest = clamp(-lean, -1.3, 1.3) + Math.sin(a.time * 1.7) * .05; t.v += ((rest - t.r) * 90 - t.v * 9 - clamp(spin, -14, 14) * 6) * d; t.r = clamp(t.r + t.v * d, -1.6, 1.6);
    const flat = F.st === 'atk' && ['bus_k', 'bus_p'].includes(F.move) ? 1 : 0; a.busFl = (a.busFl || 0) + (flat - (a.busFl || 0)) * Math.min(1, d * 22); const g = 1 + a.busFl * .55;
    M[16].copy(M[15]).multiply(q.makeTranslation(HOOKP[0] + .01, HOOKP[1] + (k ? 0 : 0), 0)).multiply(q.makeRotationZ(t.r * (1 - a.busFl))).multiply(q.makeRotationX(F.st === 'atk' && F.move === 'bus_k' ? -1.2 * a.busFl : 0)).multiply(q.makeScale(g, g, g));
    if (F.st === 'atk' && F.move === 'bus_r' && F.t > 14 && F.t < 38) M[16].multiply(q.makeRotationZ(Math.sin(a.time * 50) * .12));
  },
  hitFx(fx, e, { p, d, S, lv, q }) {
    const [m, t, l] = this.tint, up = p.clone(); up.y += .05; fx.add({ k: 'bus_stamp', p: up, w: S * .5, h: S * .5, w1: S * .82, h1: S * .82, life: .17 + lv * .05, rot: rnd(-.4, .4), s: rnd(0, .1), ca: lv > 2 ? l : m, cb: t, z: 8, pull: -.6 });
    for (let i = 0; i < (2 + lv * 3) * q; i++) { const s = rnd(.10, .17) * (.85 + lv * .12), w = p.clone().set(d.x * rnd(1, 6) + rnd(-2.6, 2.6), rnd(1, 5), d.z * rnd(1, 6) + rnd(-2.6, 2.6)); fx.add({ k: 'bus_tix', p, v: w, g: 7, drag: 1.8, w: s, h: s, life: rnd(.5, .9), rot: rnd(0, 6), dr: rnd(-9, 9), ca: i % 3 ? m : l, cb: t, z: 6 }); }
  },
  ev: {
    plant(V, e) { const s = V.snd; s.land(8); clack(s, 2, .3, .08); if (s.ready()) s.tone(520, 480, .22, .18, { type: 'triangle', dirty: false, wet: .3 }); V.fx.dust(e.x, e.z, 9, 3, .22); for (let i = 0; i < 4; i++) fog(V, e.x + rnd(-.6, .6), .25, e.z + rnd(-.6, .6), .5, { vx: rnd(-1, 1), vz: rnd(-1, 1) }); V.shake(.2); say(V, e.id, 2, 'อีกสามวิรถมา', 1); },
    count(V, e) { clack(V.snd, e.n > 1 ? 2 : 3, .30); if (V.snd.ready()) V.snd.tone(e.n > 1 ? 660 : 880, e.n > 1 ? 640 : 860, .10, .16, { type: 'triangle', dirty: false }); },
    lamp(V, e) { const s = V.snd; horn(s, .26); motor(s, .4, .7); const k = V.w.f[e.id].k, q = -HEAD * .3; for (let i = 0; i < 5; i++) fog(V, k.x + Math.sin(k.a) * Math.max(q, -9), .6, k.z + Math.cos(k.a) * Math.max(q, -9), 1.3, { vx: Math.sin(k.a) * 4 + rnd(-1, 1), vz: Math.cos(k.a) * 4 + rnd(-1, 1), life: .8 }); void e; },
    arrive(V, e) { const s = V.snd; ding(s, .24, 1); brake(s, .16); motor(s, .5, .5, 1.3); V.shake(e.big ? .7 : .4); bell(V, e.x, 1.7, e.z, 1.5, .45); if (e.big) V.lines(1, 2); },
    board(V, e) { const s = V.snd; clack(s, 2, .26); if (s.ready()) s.noise(900, 260, .16, .4, { q: 1 }); tix(V, e.px, 1.2, e.pz, 6, { A: 'c', B: 't' }); const o = V.w.f[e.to]; V.tag({ x: o.x, y: 2.2, z: o.z }, e.own ? 'รับเจ้าของป้ายไปด้วย!' : 'ชิดในค่ะ!', e.own ? (e.id ? 1 : 0) : (e.to ? 1 : 0)); if (!e.to) V.buzz([0, 40]); },
    ring(V, e) { ding(V.snd, .26, 1.12, 2); bell(V, e.px, 1.9, e.pz, 1.1); V.tag({ x: e.px, y: 2.3, z: e.pz }, 'ติ๊ง! ลงด้วย', e.to ? 0 : 1); },
    bell(V, e) { brake(V.snd, .14); V.fx.dust(e.px, e.pz, 6, 3, .2); fog(V, e.px, .5, e.pz, .8); },
    dump(V, e) { const s = V.snd; brake(s, .3); s.land(e.big ? 14 : 10); for (let i = 0; i < 5; i++) fog(V, e.px + rnd(-.4, .4), .5, e.pz + rnd(-.4, .4), .9, { vx: rnd(-2, 2), vz: rnd(-2, 2) }); tix(V, e.px, 1, e.pz, e.big ? 18 : 9, { sp: 4, up: 5 }); stamp(V, e.px, 1.1, e.pz, e.big ? 2.3 : 1.5, .34, 'l', e.big ? 'r' : 't'); V.shake(e.big ? .9 : .5); V.tag({ x: e.px, y: 2.1, z: e.pz }, e.own ? 'นั่งเลยป้าย!' : e.big ? 'ถึงปลายทางแล้วค่ะ' : 'สุดสายแล้วค่ะ!', e.own ? (e.id ? 1 : 0) : (e.to ? 1 : 0)); if (e.big) { V.hitAt.set(e.px, .8, e.pz); V.lines(1, 2); } },
    leave(V, e) { motor(V.snd, .35, .7, 1.2); const f = V.w.f[e.id]; void f; },
    self(V, e) { V.snd.hit(2); V.tag({ x: e.px, y: 1.7, z: e.pz }, 'ยืนขวางรถตัวเอง!', e.id ? 1 : 0); stamp(V, e.px, .9, e.pz, 1.3); tix(V, e.px, .9, e.pz, 6); V.shake(.5); if (!e.id) V.buzz([0, 40]); },
    turn(V, e) { const s = V.snd; if (s.ready()) { s.tone(700, 380, .20, .3, { type: 'square', dirty: false, wet: .2 }); s.noise(2600, 1200, .06, .4, { q: 3 }); } stamp(V, e.x, 1.4, e.z, 1, .24, 'm', 't'); V.tag({ x: e.x, y: 2.5, z: e.z }, 'ป้ายหัน รถเปลี่ยนเลน!', e.to ? 0 : 1); const k = V.w.f[e.id].k; for (let i = 0; i < 4; i++) road(V, e.x + Math.sin(k.a) * i * .8, .08, e.z + Math.cos(k.a) * i * .8, k.a, .7, .2, .4, 'l'); },
    drag(V, e) { if (V.snd.ready()) V.snd.noise(1900, 1200, .34, .4, { q: 3 }); say(V, e.id, 2, 'ขอย้ายป้าย!', 1); },
    early(V, e) { clack(V.snd, 4, .3); ding(V.snd, .15, 1.3); V.tag({ x: e.x, y: 2.5, z: e.z }, 'รถมาก่อนเวลา!', e.id ? 0 : 1); stamp(V, e.x, 1.6, e.z, 1, .24, 'r', 'l'); },
    ticket(V, e) { const o = V.w.f[e.to], s = V.snd; clack(s, 3, .34); if (s.ready()) s.noise(5200, 2600, .10, .35, { q: 2, at: .02 }); tix(V, o.x, 1.5, o.z, 8, { A: 'c', B: 'r', sp: 3 }); V.tag({ x: o.x, y: 2.1, z: o.z }, e.to ? 'ติดตั๋วแล้ว!' : 'ติดตั๋ว! รถรับกลางทาง', e.to ? 1 : 0); },
    inside(V, e) { const o = V.w.f[e.to]; ding(V.snd, .14, 1.5); V.tag({ x: o.x, y: 2, z: o.z }, 'ชิดในหน่อย!', e.id ? 0 : 1); },
    strap(V, e) { const s = V.snd; clack(s, 1, .4); if (s.ready()) s.tone(500, 900, .14, .22, { type: 'triangle', dirty: false }); say(V, e.id, 1.0, 'ห้อยไปด้วย!', 1); bell(V, e.x, 2.5, e.z, .8); },
    mini(V, e) { const s = V.snd; if (s.ready()) { s.tone(520, 500, .08, .2, { type: 'square', dirty: false }); s.tone(520, 500, .10, .2, { type: 'square', dirty: false, at: .12 }); } motor(s, .2, .4, 2.2); say(V, e.id, 1.2, 'คันเล็กก็ได้', 1); },
    last(V, e) { const s = V.snd; ding(s, .32, .75); motor(s, .6, 1.1, .8); if (s.ready()) s.noise(300, 90, .9, .5, { q: .6, wet: .5 }); say(V, e.id, 2.2, 'เที่ยวสุดท้าย!', 1); V.hitAt.set(e.x, .8, e.z); V.shake(.4); V.lines(.6, 2); },
  },
  swing(V, e, m) {
    const s = V.snd, id = e.move; if (id === 'bus_o' || id === 'bus_h') { clack(s, 1, .2); return true; } if (id === 'bus_u') { clack(s, 2, .25); if (s.ready()) s.tone(330, 240, .5, .14, { type: 'sine', dirty: false, wet: .5 }); return true; }
    if (id === 'bus_p') { const f = V.w.f[e.id]; clack(s, 2, .3); if (s.ready()) for (const q of [392, 494, 587]) s.tone(q, q * 1.02, .10, .12, { type: 'square', dirty: false, at: (q - 392) / 1400 }); void f; return true; }
    if (id === 'bus_g') { clack(s, 3, .3); return true; } if (m.parry) { if (s.ready()) s.noise(1500, 900, .07, .4, { q: 3 }); return true; }
    swish(s, .3 + m.lv * .08, m.lv > 1 ? .8 : 1); return true;
  },
  slam(V, e) { V.snd.land(11); clack(V.snd, 1, .4); V.fx.dust(e.x, e.z, 14, 6, .3); stamp(V, e.x, .4, e.z, 1.4, .26, 'm', 't'); tix(V, e.x, .4, e.z, 7, { sp: 4 }); V.shake(.35); },
  move(V, f, a, t, id) {
    const x = Math.sin(f.face), z = Math.cos(f.face), P = () => top(a);
    if (id === 'bus_3' && t === 12) { ding(V.snd, .26); const p = { x: f.x + x * 1.1, z: f.z + z * 1.1 }; bell(V, p.x, 1.25, p.z, 1.5, .4); } if (id === 'bus_h' && t % 14 === 0) clack(V.snd, 1, .12);
    if (id === 'bus_p' && t === 19) { for (let i = 0; i < 4; i++) fog(V, f.x + x * (.6 + i * .35) + rnd(-.3, .3), .9 + rnd(-.3, .5), f.z + z * (.6 + i * .35) + rnd(-.3, .3), .7, { vx: x * 6, vz: z * 6, vy: .2, life: .4 }); }
    if (id === 'bus_d' && t > 9 && t < 21) { V.fx.dust(f.x, f.z, 1, 2.4, .2); if (t % 3 === 0) { road(V, f.x + x * .6, .07, f.z + z * .6, f.face, .9, .16); const p = P(); fog(V, p.x, .2, p.z, .4, { life: .35 }); } }
    if (id === 'bus_r' && t > 13 && t < 34) { V.fx.dust(f.x - x * .9, f.z - z * .9, 1, 2, .18); if (t % 4 === 0) { road(V, f.x - x * 1.2, .07, f.z - z * 1.2, f.face, 1, .14, .5, 'l'); if (V.snd.ready()) V.snd.noise(2200, 1500, .06, .16, { q: 4 }); } }
    if (id === 'bus_o' && f.k && f.k.m && t % 3 === 0) fog(V, f.x - x * .8, .3, f.z - z * .8, .5, { life: .4 });
    if (id === 'bus_o2' && t < 16 && t % 2 === 0) { road(V, f.x - x * .5, f.y + .8, f.z - z * .5, f.face, 1.1, .2, .22, 'l'); fog(V, f.x - x * .6, f.y + .7, f.z - z * .6, .5, { life: .35 }); }
    if (id === 'bus_u' && t === 30) { const p = P(); bell(V, p.x, p.y, p.z, 1.8, .5); }
    if (id === 'bus_g2' && t === 6) tix(V, f.x + x * 1.1, 1.45, f.z + z * 1.1, 3, { sp: 1.5 });
  },
  tick(V, f, a) {
    a.busF = { st: f.st, move: f.move, t: f.t }; const k = f.k, n = V.w.tick; if (f.out || !k) return; if (f.st === 'idle' && f.t % 210 === 118) clack(V.snd, 2, .10);
    if (k.p.t > 0 && n % 16 === 0) { const o = V.w.f.find(q => q.id === k.p.by); if (o) tix(V, o.x, o.y + 1.7, o.z, 1, { sp: .6, up: 1, s: .11 }); }
    if (!rolling(k)) return; const s = Math.sin(k.a), c = Math.cos(k.a), p = front(k), x = k.x + s * (p - 1.2), z = k.z + c * (p - 1.2); if (eyes.rad(V.w, x, z) > V.w.R + 3) return;
    if (n % 2 === 0) { const q = rnd(-1, 1) * lane(k); fog(V, x - s * 2 + c * q, .35, z - c * 2 - s * q, k.big ? 1.3 : .85, { vx: s * 3, vz: c * 3, life: .6 }); } if (n % 3 === 0) for (const q of [-1, 1]) road(V, x + c * q * lane(k), .06, z - s * q * lane(k), k.a, 1.4, .16, .4, 'l');
  },
  hit(V, e) { const s = V.snd, id = e.move; if (id === 'bus_b' || id === 'bus_m') { horn(s, .2, id === 'bus_m' ? 1.8 : 1.1); if (id === 'bus_b') { V.shake(.6); V.lines(.6, 3); stamp(V, e.x, 1, e.z, 1.6, .3, 'l', 'r'); V.tag({ x: e.x, y: 1.9, z: e.z }, 'ขวางถนน!', e.to ? 1 : 0); } } else if (['bus_1', 'bus_2', 'bus_j', 'bus_k2', 'bus_s'].includes(id)) { if (s.ready()) { s.tone(740, 700, .12, .26, { type: 'square', dirty: false, wet: .2 }); s.tone(1130, 1080, .18, .14, { type: 'triangle', dirty: false }); } } },
  glow(G, f, t, time) { const k = f.k; if (f.st === 'atk' && f.move === 'bus_u' && f.t > 24) G.set(LAMP).multiplyScalar(.10 + .05 * Math.sin(time * 20)); else if (k && k.s && !k.big && k.c < HEAD && k.c > 0) G.set(MIST).multiplyScalar(.06); },
  pips: f => !f.k?.s || f.k.e ? 0 : f.k.big ? 3 : f.k.c > 120 ? 1 : f.k.c > 60 ? 2 : 3,

  /* ---------- ป้ายที่ปัก กรอบ เลนถนน รถสาย 61 พี่ชิดใน และคืนเที่ยวสุดท้าย ---------- */
  aside(f, w, cam) { const k = f.k; if (!k?.hits?.length) return 0; let x = 0; for (const o of w.f) if (k.hits.includes(o.id)) x = Math.max(x, (o.x - cam.position.x) * cam.matrixWorld.elements[0] + (o.z - cam.position.z) * cam.matrixWorld.elements[2] + 1.2); return clamp(x, 0, 1); }, // คนบนรถอยู่ครึ่งขวาของจอ = ใต้ปุ่ม
  // เที่ยวสุดท้าย: ใครอยู่บนรถหรือยังกลิ้งไม่หยุด   กล้องมองไปตรงที่จะหยุดเลย ไม่วิ่งตามรถ   null = กล้องปกติ
  lean(f, w) {
    const k = f.k, T = w.tick, r = RIDE[f.id] ||= { t: -1e9, men: [] }; if (k?.s && k.big && k.hits.length) { r.t = T; r.men = [...k.hits]; } if (T < r.t || T - r.t > 110) return null; // ลงรถแล้วกติกาลืมว่าใครเคยนั่ง
    const men = w.f.filter(o => r.men.includes(o.id)), lying = o => ['down', 'rise'].includes(o.st); return r.t === T || men.some(o => o.st === 'air' || lying(o)) ? men.filter(o => !lying(o)).map(o => o.id) : null;
  },
  field({ T, i, scene, cam, shared, add, PLAIN }) {
    const NUM = `float sg(vec2 p, vec2 a, vec2 b){ vec2 q = p - a, d = b - a; return length(q - d * clamp(dot(q, d) / dot(d, d), 0., 1.)); }
      float dig(vec2 p, float n){ if (n > 5.5) return min(min(min(sg(p, vec2(.20, .5), vec2(-.12, .26)), sg(p, vec2(-.12, .26), vec2(-.28, -.10))), min(sg(p, vec2(-.28, -.10), vec2(-.22, -.40)), sg(p, vec2(-.22, -.40), vec2(.02, -.5)))), min(min(sg(p, vec2(.02, -.5), vec2(.26, -.36)), sg(p, vec2(.26, -.36), vec2(.24, -.08))), min(sg(p, vec2(.24, -.08), vec2(.0, .04)), sg(p, vec2(.0, .04), vec2(-.26, -.12)))));
        if (n > 2.5) return min(min(sg(p, vec2(-.26, .5), vec2(.26, .5)), sg(p, vec2(.26, .5), vec2(-.02, .08))), min(min(sg(p, vec2(-.02, .08), vec2(.26, -.08)), sg(p, vec2(.26, -.08), vec2(.24, -.36))), min(sg(p, vec2(.24, -.36), vec2(.02, -.5)), sg(p, vec2(.02, -.5), vec2(-.28, -.42)))));
        if (n > 1.5) return min(min(sg(p, vec2(-.26, .32), vec2(-.08, .5)), sg(p, vec2(-.08, .5), vec2(.16, .5))), min(min(sg(p, vec2(.16, .5), vec2(.27, .28)), sg(p, vec2(.27, .28), vec2(-.27, -.5))), sg(p, vec2(-.27, -.5), vec2(.29, -.5))));
        return min(sg(p, vec2(-.16, .32), vec2(.06, .5)), sg(p, vec2(.06, .5), vec2(.06, -.5))); }`;
    // ตัวแข็ง: สีการ์ตูน ขอบเรืองมินต์ ชายล่างละลายเป็นหมอก ไกลขอบสนามก็ละลาย ชิดกล้องก็ละลาย จอไม่โดนบัง   uE: x โปร่ง y เรือง z ไม่มีชายหมอก
    const VS = `attribute vec3 color, sn; uniform float uOut; uniform vec2 uRes; varying vec3 vN, vC, vW; void main(){ vC = color; vec4 w = modelMatrix * vec4(position, 1.); vN = normalize(mat3(modelMatrix) * normal); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;
      #ifdef OUTLINE
      vec2 d = (projectionMatrix * viewMatrix * vec4(normalize(mat3(modelMatrix) * sn + 1e-6), 0.)).xy; gl_Position.xy += normalize(d + 1e-5) * uOut / uRes * 2. * min(gl_Position.w, 7.5);
      #endif
    }`, FS = `precision highp float; uniform float uInk; uniform vec3 uE; uniform vec2 uFar; varying vec3 vN, vC, vW; ${SHADE}
      float dith(){ vec2 q = mod(floor(gl_FragCoord.xy / 2.), 4.); return fract((q.x * 5. + q.y * 7. + mod(q.x, 2.) * 3. + mod(q.y, 2.) * 11.) / 16.); }
      void main(){ float hem = uE.z > .5 ? 1. : smoothstep(.02, .30, vW.y + sin(vW.x * 5. + vW.z * 4.) * .06), far = 1. - smoothstep(uFar.x, uFar.y, length(vW.xz)), a = min(uE.x, min(min(hem, far), smoothstep(1.2, 3.8, distance(cameraPosition, vW)))); if (a < dith() + .03) discard;
        #ifdef OUTLINE
        gl_FragColor = vec4(uInk > .5 ? vec3(1.) : uInk < -.5 ? vec3(0.) : vec3(.04, .12, .16), 1.); return;
        #endif
        vec3 N = normalize(vN), V = normalize(cameraPosition - vW); float d = dot(N, ${LIGHT}), rim = 1. - max(dot(N, V), 0.); if (abs(uInk) > .5) { gl_FragColor = vec4(inkBody(vC, d, rim), 1.); return; }
        vec3 c = toon(vC, max(d, .25), 0., vW.y); float lit = step(.95, vC.r) * step(.7, vC.g) * step(vC.b, .6); c = mix(c, vC * 1.05, lit); gl_FragColor = vec4(c + vec3(.35, .95, .80) * (step(.72, rim) * .28 + uE.y * .16), 1.); }`;
    const solid = (geo, uE) => { const U = { ...shared, uE: { value: uE }, uFar: FAR }, g = [[{ OUTLINE: 1 }, T.BackSide], [{}, T.FrontSide]].map(([defines, side]) => { const m = new T.Mesh(geo, new T.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: U, defines, side })); m.frustumCulled = false; m.visible = false; m.rotation.order = 'YXZ'; scene.add(m); return m; }); g.E = uE; return g; }, FAR = { value: new T.Vector2(9, 13) };
    const make = fn => { const b = new Build(); fn(b); return b.done(); }, box = new T.BoxGeometry(1, 1, 1), ball = new T.SphereGeometry(1, 12, 9), tube = new T.CylinderGeometry(1, 1, 1, 12), put = (H, x, y, z, yaw, s = 1, tilt = 0, roll = 0) => { for (const m of H) { m.visible = true; m.position.set(x, y, z); m.rotation.set(tilt, yaw, roll); if (s.length) m.scale.set(...s); else m.scale.setScalar(s); } };
    const POST = solid(make(b => { pole(b, T, 0, -1.35, .86); b.add(ball, RUST, { at: [0, -1.33, 0], scale: [.17, .10, .17] }); }), new T.Vector3(1, .3, 1)), PLATE = solid(make(b => plate(b, T, 0, 1.12)), new T.Vector3(1, .3, 1));
    // รถ: โครงซี่ๆ เห็นคนข้างใน หน้ารถเป็นหน้าคนง่วง   +z = หน้ารถ จุดศูนย์อยู่ที่หน้ารถ
    const W2 = .98, L = 4.7, H = 2.05, bar = (b, c, at, s, rot) => b.add(box, c, { at, scale: s, rot }), BUSG = make(b => {
      for (const s of [-1, 1]) {
        for (let j = 0; j < 6; j++) bar(b, j % 5 ? MIST : TEAL, [s * W2, 1.22, -.12 - j * .88], [.055, 1.44, .075]); bar(b, TEAL, [s * W2, .55, -L / 2], [.05, .46, L - .1]); bar(b, CREAM, [s * W2 * 1.01, .70, -L / 2], [.06, .07, L - .05]); bar(b, LAMP, [s * W2 * 1.01, .42, -L / 2], [.06, .035, L - .05]); bar(b, TEAL, [s * W2, H - .08, -L / 2], [.10, .16, L]);
        for (let j = 0; j < 5; j++) { const z = -.56 - j * .88; b.add(tube, MIST, { at: [s * .56, 1.72, z], scale: [.012, .26, .012] }); b.add(new T.TorusGeometry(.075, .017, 6, 12), LAMP, { at: [s * .56, 1.53, z], rot: [0, Math.PI / 2, 0] }); }
        for (const z of [-.95, -3.7]) { b.add(ball, MIST, { at: [s * W2 * .98, .30, z], scale: [.13, .30, .32] }); b.add(ball, LAMP, { at: [s * W2 * 1.06, .28, z], scale: [.08, .16, .17] }); }
        bar(b, TEAL, [s * .72, 1.16, .02], [.52, .09, .07], [0, 0, s * -.10]); b.add(ball, LAMP, { at: [s * .66, .56, .06], scale: [.17, .17, .09] }); b.add(ball, CREAM, { at: [s * .66, .56, .12], scale: [.10, .10, .06] }); b.add(ball, ROSE, { at: [s * .88, .80, .04], scale: [.08, .055, .04] });
        b.add(ball, LAMP, { at: [s * .42, 1.36, .02], scale: [.145, .15, .04] }); b.add(ball, INK, { at: [s * .40, 1.33, .06], scale: [.06, .075, .03] }); bar(b, MIST, [s * .43, 1.53, .06], [.40, .15, .07], [0, 0, s * -.14]); bar(b, TEAL, [s * W2 * .98, 1.2, .0], [.10, 1.5, .10]);
      }
      bar(b, TEAL, [0, .56, 0], [1.9, .56, .08]); bar(b, INK, [0, .52, .05], [.42, .055, .03]); bar(b, CREAM, [0, .80, .02], [1.9, .06, .08]); bar(b, TEAL, [0, 1.92, .02], [1.95, .34, .12]); bar(b, RUST, [0, .28, .06], [1.86, .10, .12]); bar(b, TEAL, [0, .56, -L], [1.9, .5, .07]); bar(b, TEAL, [0, 1.95, -L], [1.95, .22, .08]);
      for (let j = 0; j < 4; j++) bar(b, MIST, [0, H, -.6 - j * 1.15], [1.9, .035, .06]);
      const petal = [ROSE, LAMP, CREAM]; for (let j = 0; j < 11; j++) { const u = j / 10 * Math.PI; b.add(ball, petal[j % 3], { at: [Math.cos(u) * .34, .98 - Math.sin(u) * .20, .10], scale: [.045, .045, .035] }); } // พวงมาลัยหน้ารถ
    }), CAR = [0, 1].map(() => solid(BUSG, new T.Vector3(.97, .4, 0)));
    // พี่ชิดใน: เงาโค้งๆ หมวกแก๊ป ตากลมเหลือง แขนยาวฝ่ามือใหญ่ยื่นไปข้างหน้า
    const COND = solid(make(b => {
      b.add(ball, DEEP, { at: [0, .95, 0], scale: [.27, .62, .22] }); b.add(ball, DEEP, { at: [0, 1.66, .06], scale: [.22, .24, .21] }); b.add(tube, TEAL, { at: [0, 1.86, .05], scale: [.25, .11, .25] }); b.add(tube, INK, { at: [0, 1.80, .16], scale: [.24, .03, .24] }); b.add(ball, LAMP, { at: [0, 1.87, .30], scale: [.05, .05, .02] });
      for (const s of [-1, 1]) { b.add(ball, LAMP, { at: [s * .085, 1.68, .235], scale: [.045, .055, .03] }); b.add(tube, DEEP, { at: [s * .28, 1.27, .42], scale: [.055, .92, .055], rot: [Math.PI / 2 - .10, 0, 0] }); b.add(ball, MIST, { at: [s * .28, 1.24, .96], scale: [.17, .21, .06] }); for (let j = -1; j < 3; j++) b.add(ball, MIST, { at: [s * .28 + j * .085 - .04, 1.45, .97], scale: [.036, .11, .04] }); }
      b.add(tube, LAMP, { at: [.02, 1.05, .22], scale: [.05, .24, .05], rot: [0, 0, 1.2] }); bar(b, CREAM, [0, 1.36, .20], [.26, .09, .04]);
    }), new T.Vector3(.8, .5, 0));
    const ARMS = solid(make(b => { b.add(tube, DEEP, { at: [0, .62, 0], scale: [.06, 1.30, .06] }); b.add(new T.TorusGeometry(.12, .030, 7, 14), LAMP, { at: [0, 1.42, 0] }); b.add(ball, MIST, { at: [0, 1.24, 0], scale: [.10, .10, .08] }); }), new T.Vector3(1, .5, 1));
    const flat = () => new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
    // เลน: เส้นขอบกับลูกศรเดินไปตามทิศรถ   uA: x หน้ารถอยู่ไหน (เมตร) y กำลังร้อนแค่ไหน 0-1 z ครึ่งกว้าง   uK ชัดแค่ไหน
    const road_ = add(flat(), PLAIN, `varying vec2 vU; varying vec3 vW; uniform vec3 uA; void main(){ if (abs(uInk) > .5 || ground(vW.xz) > -.02) discard; float y = (.5 - vU.y) * 24., x = (vU.x * 2. - 1.) * (uA.z + .10), e = fwidth(x) * 1.2, hot = uA.y; float edge = abs(abs(x) - uA.z + .04) - .045, dash = step(.28, fract(y * .7 - uTime * (.5 + hot * 2.))); vec3 c = mix(vec3(.60, .96, .86), vec3(1., .80, .38), hot); float a = smoothstep(e, -e, edge) * dash;
      float q = fract((y - abs(x) * -.9) * .42 - uTime * (.4 + hot * 1.6)), v = smoothstep(.0, .03, q) * step(q, .17) * step(abs(x), uA.z * .5); a = max(a, v * (.45 + hot * .4)); float back = uA.x - y; float beam = back < 0. ? smoothstep(-4.5, 0., back) * smoothstep(uA.z * 1.05, uA.z * .5, abs(abs(x) - uA.z * .55 * (1. + back * .10))) : 0.; if (hot > .5 && beam > a) { c = vec3(1., .96, .74); a = beam * .55; } if (back > .6 && hot > .5) a *= .3; a = max(a, hot * .13); a *= uK; if (a < .02) discard; gl_FragColor = vec4(c, a); }`); road_.renderOrder = 1;
    // กรอบป้าย: วงเส้นประ กับรอยเท้าสองคู่   uA: x เหลืออีกกี่ส่วน y ร้อน
    const ring = add(flat(), PLAIN, `varying vec2 vU; uniform vec3 uA; void main(){ if (abs(uInk) > .5) discard; vec2 p = (vU * 2. - 1.) * 1.16; float r = length(p), an = atan(p.x, p.y) / 6.28318 + .5, e = fwidth(r) * 1.3; vec3 I = vec3(.04, .12, .16), c = mix(vec3(.60, .96, .86), vec3(1., .80, .38), uA.y); float d = abs(r - .96) - .055, a = smoothstep(e, -e, d - .022); if (d > 0.) c = I; else if (an > uA.x) c = mix(c, I, .72);
      vec2 f = vec2(abs(p.x) - .20, p.y); float foot = min(length((f - vec2(0., .16)) * vec2(1.5, 1.)) - .17, length((f - vec2(0., -.17)) * vec2(1.6, 1.)) - .11); if (foot < .0) { a = .9; c = mix(vec3(.60, .96, .86), vec3(1., .80, .38), uA.y); } else if (foot < .03) { a = .8; c = I; } else if (r < .9 && a < .3) { a = .22 + uA.y * .16 * (.5 + .5 * sin(uTime * 18.)); } if (a < .02) discard; gl_FragColor = vec4(c, a); }`); ring.renderOrder = 2;
    // เลขบนป้าย หันหากล้องเสมอ   uA: x เลข y ส่วนของวินาทีที่เหลือ z ร้อน
    const num = add(new T.PlaneGeometry(1, 1), PLAIN, `varying vec2 vU; uniform vec3 uA; ${NUM} void main(){ if (abs(uInk) > .5) discard; vec2 p = (vU * 2. - 1.) * 1.05, b = abs(p) - .76; float d = length(max(b, 0.)) + min(max(b.x, b.y), 0.) - .20, e = fwidth(p.x) * 1.4; if (d > e) discard; vec3 I = vec3(.04, .12, .16), P = uA.z > .5 ? vec3(1., .80, .38) : vec3(1., .97, .87), c = d > -.10 ? I : P; float two = step(5.5, uA.x), g = two > .5 ? min(dig((p - vec2(-.36, .06)) * 1.02, 6.), dig((p - vec2(.34, .06)) * 1.02, 1.)) : dig((p - vec2(0., .14)) * .98, uA.x); if (g < .125) c = I; if (two < .5 && abs(p.y + .66) < .07 && abs(p.x) < .62) c = p.x < -.62 + 1.24 * uA.y ? vec3(.12, .50, .53) : mix(P, I, .25); gl_FragColor = vec4(c, 1.); }`, { depthTest: false }); num.renderOrder = 7;
    const DARK = 'varying vec2 vU; void main(){ if (abs(uInk) > .5) discard; gl_FragColor = vec4(.015, .06, .09, uK); }', sky = add(new T.SphereGeometry(13, 20, 10), PLAIN, DARK), soil = add(new T.CircleGeometry(13, 32).rotateX(-Math.PI / 2), PLAIN, DARK); sky.material.side = T.BackSide; sky.renderOrder = .2; soil.renderOrder = .3; soil.position.y = .030;
    const all = [...POST, ...PLATE, ...CAR.flat(), ...COND, ...ARMS, road_, ring, num, sky, soil], hide = () => { for (const m of all) m.visible = false; }, eye = new T.Vector3(), keep = v => { eye.copy(v).project(cam); if (eye.z < 1 && eye.y > .52) v.y = Math.max(1.1, v.y - (eye.y - .52) * v.distanceTo(cam.position) / cam.projectionMatrix.elements[5]); return v; }; let night = 0, sway = 0, born = 0, had = 0, last = 0, tilt = 0, yaw = 0;
    return { hide() { hide(); night = 0; had = 0; }, update(f, seen, { time, w, calm }) {
      hide(); const dt = clamp(time - last, 0, .05); last = time; const k = f.k; if (f.out || !k) { night = 0; had = 0; return; } const me = seen[f.id] || f, soft = Math.min(calm ? .42 : 1, w.f.length > 2 && f.id > 0 ? .5 : 1); FAR.value.set(Math.max(span(w) + .6, 5), Math.max(span(w) + 4.2, 9));
      const ul = f.st === 'atk' && f.move === 'bus_u' && f.t > 8 || k.s && k.big && !k.e; night += ((ul ? 1 : 0) - night) * (1 - Math.exp(-(calm ? 3.5 : ul ? 9 : 6) * dt)); if (night > .02) { sky.visible = soil.visible = true; sky.u.uK.value = night * .90 * soft; soil.u.uK.value = night * .66 * soft; }
      // โหมดภาพนิ่ง: ค่ำลงช้าๆ แค่ครึ่งทาง จอทั้งจอไม่วูบ
      // พี่ชิดในมาช่วย: ดันคนเข้ารถ กับฉีกตั๋ว
      const mv = f.st === 'atk' ? f.move : ''; if (mv === 'bus_p' || mv === 'bus_g2' || mv === 'bus_u' && f.t > 26) { const x = Math.sin(me.face), z = Math.cos(me.face), u = mv === 'bus_p' ? (f.t < 14 ? -.75 : f.t < 20 ? -.75 + (f.t - 14) / 6 * 1.25 : .5 - (f.t - 20) * .02) : -.55, q = mv === 'bus_p' ? clamp(f.t / 10, 0, 1) * clamp((46 - f.t) / 10, 0, 1) : clamp(f.t / 5, 0, 1) * .9; COND.E.set(Math.min(.97, q * 1.6), .5, 0); put(COND, me.x + x * u, .12 + Math.sin(time * 5) * .04, me.z + z * u, me.face, 1.18, mv === 'bus_p' && f.t > 14 ? .22 : -.05); }
      const mini = mv === 'bus_o' && k.m; if (mini) { CAR[0].E.set(.95, .4, 1); const y = me.face; put(CAR[0], me.x + Math.sin(y) * .75, me.y - .72, me.z + Math.cos(y) * .75, y, .42); put(ARMS, me.x, me.y + .72, me.z, y, .9); } else CAR[0].E.set(.97, .4, 0);
      if (!k.s) { had = 0; return; } const p = front(k), s = Math.sin(k.a), c = Math.cos(k.a), run = rolling(k), W = lane(k), hot = run ? 1 : k.c < 60 ? (60 - k.c) / 20 * .35 : 0;
      if (!had) { had = 1; born = time; yaw = k.a; } const pop = clamp((time - born) / .16, 0, 1); let da = Math.atan2(Math.sin(k.a - yaw), Math.cos(k.a - yaw)); yaw += da * Math.min(1, dt * 14); sway += (da * 3 - sway) * Math.min(1, dt * 10);
      const near = !k.e; road_.visible = near; road_.position.set(k.x, .036 + i * .004, k.z); road_.rotation.y = k.a; road_.scale.set(W + .10, 1, 12); road_.u.uA.value.set(p, hot, W); road_.u.uK.value = (k.big ? 1 : k.c > 60 ? .75 : .95) * pop;
      if (!k.big) { // ป้ายกับกรอบ
        const go = k.e ? clamp(1 - k.e / 12, 0, 1) : 1, up = ease(pop) * go, shake = run ? Math.sin(time * 55) * .03 : Math.sin(time * 2) * .015; tilt = .07 + shake; POST.E.set(go, .3 + hot * .5, 1); PLATE.E.set(go, .3 + hot * .5, 1); const py = yaw + Math.PI / 2, ps = Math.sin(py), pc = Math.cos(py); put(POST, k.x, 1.35 * up, k.z, py, [1, Math.max(.01, up), 1], 0, tilt); const hx = HOOKP[0] * Math.cos(tilt) - (HOOKP[1]) * Math.sin(tilt), hy = HOOKP[1] * Math.cos(tilt); put(PLATE, k.x + pc * hx, (1.35 + hy) * up, k.z - ps * hx, py, Math.max(.01, up), 0, Math.sin(time * 2.4) * .08 + sway * .3 + (run ? Math.sin(time * 22) * .10 : 0));
        ring.visible = near; ring.position.set(k.x, .040 + i * .004, k.z); ring.rotation.y = k.a; ring.scale.setScalar(FRAME * 1.16 * pop); ring.u.uA.value.set(k.c / WAIT, clamp(hot, 0, 1));
        if (near && k.c > 0) { const n = Math.ceil(k.c / 60), beat = 1 + Math.max(0, .28 - (60 - (k.c % 60 || 60)) / 60) * .9, at = num.position.set(k.x, 2.75 * up, k.z), see = covers(cam, w, seen, at, .5); num.visible = true; keep(num.position); num.quaternion.copy(cam.quaternion); num.scale.setScalar((w.f.length > 2 ? .70 : .92) * beat * pop * (1 - see * .45)); num.u.uA.value.set(n, (k.c % 60 || 60) / 60, run ? 1 : 0); }
      }
      if (run || k.e) { const q = k.e ? p + k.e * .3 : p, gone = k.e ? clamp(1 - k.e / 20, 0, 1) : 1, sx = W / .95; CAR.forEach((B, j) => { if (j && !k.big) return; const at = q + .55 - j * L * 1.04; if (Math.abs(at) > 24) return; B.E.set(.97 * gone, .4 + night * .4, 0); put(B, k.x + s * at, Math.abs(Math.sin(time * 17 + j)) * .03, k.z + c * at, k.a, [sx, (k.big ? 1.12 : 1) * (w.f.length > 2 ? .84 : 1), 1], Math.sin(time * 13) * .008); });
        if (!mv.startsWith('bus_p') && !k.big) { const at = q - 3.2, sd = W + .10; COND.E.set(.92 * gone, .5, 0); put(COND, k.x + s * at + c * sd, .16, k.z + c * at - s * sd, k.a, .95, -.12, -.12); } // ห้อยประตูหลังโบกมือ
        if (k.big && near) { num.visible = true; keep(num.position.set(k.x + s * (q + .6), 3.0, k.z + c * (q + .6))); num.quaternion.copy(cam.quaternion); num.scale.setScalar((w.f.length > 2 ? .70 : .95) * clamp((w.R + 3 - eyes.rad(w, num.position.x, num.position.z)) / 2, 0, 1)); num.u.uA.value.set(6, 1, 1); } }
      for (const o of w.f) if (!o.out && o.st === 'atk' && o.move === 'bus_o' && o.k?.h?.by === f.id) { const v = seen[o.id] || o; put(ARMS, v.x, v.y + .58, v.z, k.a, 1.05, 0, Math.sin(time * 9) * .05); }
    } };
  },
  photo: {
    atk: [1.3, { 0: 'atk', 10: 'atk', 26: 'atk' }, [5, 20, 36, 48]], skill: [3.4, { 0: 'skill' }, [14, 21, 90, 176]], hold: [3.4, { 0: 'skill+hold', until: 44 }, [24, 40, 56, 120]], call: [1.5, { 0: 'skill', 176: 'skill' }, [186, 196, 204, 214]], dash: [4.4, { 0: 'run', 22: 'run,atk' }, [29, 34, 42, 60]], rskill: [6, { 0: 'skill', 40: 'run', 54: 'run,skill' }, [66, 76, 86, 100]],
    jatk: [1.2, { 0: 'jump', 8: 'atk' }, [16, 21, 28, 40]], jskill: [3, { 0: 'jump', 8: 'skill' }, [14, 24, 38, 60]], strap: [6, { 0: 'skill', 184: 'jump', 190: 'skill', 206: 'atk' }, [193, 199, 204, 212]], gatk: [1.5, { 2: 'guard,atk' }, [6, 13, 17, 28], 'atk'], gskill: [1.5, { 2: 'guard,skill' }, [6, 16, 24, 34], 'atk'], ult: [3, { 0: 'ult' }, [20, 44, 74, 100]],
  },
};
