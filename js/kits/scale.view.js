// ภาพของตราชั่งแลกฟ้า: คานหาบสีมุกพาดบ่า สองปลายห้อยจาน ข้างหนึ่งใส่รุ่งเช้า (ส้มพีช) ข้างหนึ่งใส่กลางคืน (คราม)   สีบอกข้างเสมอ: ส้ม = เจ้าของ คราม = คนที่ถูกโยง
// ผู้แบกฟ้า: ยักษ์ที่มีแต่ดาวกับเส้นโยงดาว กางแขนเป็นคาน หงายมือรับคนสองข้าง หน้าเรียบเฉย ไม่เข้าข้างใคร
// ภาษาภาพ = จุดดาวกับเส้นตรงที่โยงถึงกัน และทุกอย่างไปในแนวตั้ง ขึ้นกับลง
import { SHADE, LIGHT } from '../look.js'; import { Build } from '../rig.js'; import { mate, GRAB, UP, HUGE, PALM } from './scale.js';
const DAWN = '#ff9b73', DUSK = '#5a52e0', PEARL = '#fff4e0', DEEP = '#1d1a52', BRASS = '#d9a05b', STAR = '#fffbe8', TAU = 6.283, H = 2.25;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a), ease = u => u * u * (3 - 2 * u);

/* ---------- ท่าทาง ---------- */
// สองมือจับคานตามแนวหน้าหลัง เหมือนหาบเร่ คนดูจากข้างสนามจึงเห็นทั้งคานและจานสองใบเสมอ   y สูง z ยื่นไปข้างหน้า k ปลายหน้าเชิด
const two = (y, z = 0, k = 0) => ({ R: [-.27, y + k * .32, z + .30], L: [.27, y - k * .32, z - .28], W: [-.64, k, .76] });
const low = { h: [0, .50, .02], hr: [.1, 0, 0], c: [.30, 0, 0], n: [-.2, 0, 0], r: [-.32, .09, -.22], l: [.32, .09, .22], rp: .4 };
const poses = {
  rest: { h: [0, .73, 0], hr: [0, .16, 0], c: [.05, .04, 0], n: [.02, -.18, .06], R: [-.21, 1.46, .34], L: [.30, .84, .10], W: [-.04, .05, 1], r: [-.18, .09, .12], l: [.20, .09, -.10] }, // คานพาดบ่าขวา จานหนึ่งนำหน้า จานหนึ่งตามหลัง
  guard: { h: [0, .58, -.04], hr: [.05, .1, 0], c: [.16, .1, 0], n: [0, -.1, 0], ...two(1.24, .30, .10), r: [-.26, .09, -.22], l: [.24, .09, .26], rp: .4 },
  stride(out, s, c, run) { if (run) { out.set([-.21, 1.36 + Math.abs(c) * .05, .36, .32, .96 + s * .10, .10 + s * .30], 12); out.set([-.04, c * .12, 1], 32); } else { out.set([-.21, 1.46 + Math.abs(c) * .03, .34, .30, .84, .08 + s * .14], 12); out.set([-.04, .05 + c * .06, 1], 32); } }, // หาบเดิน จานแกว่ง
  adjust(out, f, t, time) {
    const k = f.k; if (!k) return;
    if (f.st === 'idle') { const u = t % 240; if (u > 120 && u < 200) { const a = Math.sin((u - 120) / 80 * Math.PI); out[33] += a * .26; out[13] += a * .06; out[9] -= a * .12; out[11] += a * .14; } } // เอียงคานเล่น มองว่าข้างไหนหนักกว่า
    if (f.st === 'atk' && f.move === 'scale_h') { out[1] -= Math.min(.12, k.h.n * .004); out[13] -= Math.min(.14, k.h.n * .005); out[16] -= Math.min(.14, k.h.n * .005); out[12] += Math.sin(time * 55) * .008; }
    if (f.st === 'win') { const j = Math.sin(t * .09); out.set([-.21, 1.48, .34, .34, 1.66 + j * .14, .10], 12); out.set([-.04, j * .26, 1], 32); out[11] = j * .2; }
  },
  kneel: {
    scale_j: { h: [0, .34, -.10], hr: [-.12, 0, 0], c: [.20, 0, 0], n: [-.12, 0, 0], ...two(1.02, .16), r: [-.26, .10, .52], l: [.26, .10, .52], rp: -.3, lp: -.3 },
    scale_x: { h: [0, .30, -.02], hr: [.3, 0, .1], c: [.42, 0, 0], n: [-.1, .2, .1], R: [-.42, .30, .34], L: [.42, .34, .30], W: [1, -.1, .2], r: [-.30, .10, -.30], l: [.28, .10, .24], rp: .9 },
  },
  side: { scale_t: 'F', scale_1: 'R', scale_2: 'L' },
  moves: {
    // จานขวา จานซ้าย: บิดเอวให้ปลายคานเหวี่ยงมาข้างหน้าทีละข้าง
    scale_1: [[4, { h: [0, .68, -.06], hr: [.02, -.7, 0], c: [.06, -.5, 0], n: [0, 1.05, 0], R: [-.46, 1.16, -.24], L: [.10, 1.22, .40], W: [.55, .10, .80], r: [-.22, .09, -.24], l: [.20, .09, .22] }, 'out'], [8, { h: [.02, .64, .16], hr: [.08, .7, 0], c: [.12, .5, 0], n: [-.04, -1.0, 0], R: [.02, 1.22, .60], L: [.42, 1.10, -.02], W: [.50, .04, -.86], r: [-.18, .09, -.34], l: [.20, .09, .38], rp: .6, rs: 1.2 }, 'in'], [16, { h: [.02, .65, .12], hr: [.06, 1.0, 0], c: [.10, .6, 0], n: [-.04, -1.4, 0], R: [.24, 1.18, .46], L: [.40, 1.08, -.18], W: [.10, .02, -.99], r: [-.18, .09, -.34], l: [.20, .09, .38], rp: .6 }, 'out']],
    scale_2: [[5, { h: [.02, .62, .04], hr: [.06, 1.1, 0], c: [.14, .6, 0], n: [0, -1.4, 0], R: [.26, 1.14, .38], L: [.40, 1.06, -.22], W: [.06, -.10, -.99] }, 'out'], [9, { h: [-.02, .64, .18], hr: [.08, -.6, 0], c: [.10, -.5, 0], n: [-.04, .95, 0], R: [-.42, 1.12, .02], L: [-.02, 1.24, .62], W: [.52, .06, .85], r: [-.22, .09, .36], l: [.20, .09, -.30], lp: .6, ls: 1.2 }, 'in'], [18, { h: [-.03, .65, .12], hr: [.04, -.95, 0], c: [.06, -.6, 0], n: [-.04, 1.4, 0], R: [-.44, 1.10, -.18], L: [-.26, 1.20, .46], W: [.14, .04, .99], r: [-.22, .09, .36], l: [.20, .09, -.30], lp: .6 }, 'out']],
    // คานงัดคาง: ย่อ แล้วเสยคานขึ้นตรงๆ
    scale_3: [[8, { ...low, h: [0, .46, .04], ...two(.58, .24) }, 'out'], [12, { h: [0, .84, .18], hr: [-.10, 0, 0], c: [-.20, 0, 0], n: [.18, 0, 0], ...two(1.66, .44, .28), r: [-.20, .16, -.26], l: [.20, .12, .24], rp: .9, lp: .4, rs: 1.2, ls: 1.2 }, 'in'], [25, { h: [0, .80, .10], hr: [-.08, 0, 0], c: [-.16, 0, 0], n: [.2, 0, 0], ...two(1.72, .28, .34), r: [-.20, .12, -.22], l: [.20, .10, .22], rp: .6 }, 'io']],
    // โยนจาน: หมุนตัวเหวี่ยงจานออกจากปลายคานเหมือนขว้างจักร
    scale_s: [[13, { h: [0, .60, -.14], hr: [.04, -1.0, 0], c: [.10, -.6, 0], n: [0, 1.4, 0], R: [-.52, 1.12, -.38], L: [.16, 1.32, .44], W: [.30, .22, .92], r: [-.24, .09, -.36], l: [.22, .09, .20], rp: .4 }, 'out'], [19, { h: [.02, .60, .26], hr: [.16, .8, 0], c: [.18, .5, 0], n: [-.14, -1.1, 0], R: [.06, 1.38, .86], L: [.46, 1.00, -.20], W: [.42, .30, -.85], r: [-.18, .14, -.50], l: [.20, .09, .46], rp: .9, rs: 1.35 }, 'in'], [31, { h: [.02, .62, .20], hr: [.10, .9, 0], c: [.12, .5, 0], n: [-.08, -1.2, 0], R: [.10, 1.40, .72], L: [.44, 1.02, -.18], W: [.40, .30, -.86], r: [-.18, .10, -.44], l: [.20, .09, .44], rp: .7 }, 'io']],
    // กระทืบคาน: ยกเข่าสูงสุดตัว คานชูเหนือหัว แล้วลงทั้งเท้าทั้งคาน
    scale_t: [[16, { h: [0, .84, -.08], hr: [-.18, 0, 0], c: [-.12, 0, 0], n: [.16, 0, 0], ...two(1.92, -.02, -.10), r: [-.16, .86, .44], l: [.12, .09, -.10], rp: -.5 }, 'out'], [23, { h: [0, .44, .10], hr: [.22, 0, 0], c: [.38, 0, 0], n: [-.40, 0, 0], ...two(.74, .30, -.16), r: [-.22, .09, .34], l: [.26, .09, -.34], lp: .8, fs: 1.3 }, 'in'], [36, { h: [0, .50, .06], hr: [.18, 0, 0], c: [.30, 0, 0], n: [-.44, 0, 0], ...two(.84, .28, -.12), r: [-.22, .09, .32], l: [.26, .09, -.32], lp: .7 }, 'io']],
    scale_h: [[10, { h: [0, .46, .02], hr: [.12, 0, 0], c: [.30, 0, 0], n: [-.46, 0, 0], ...two(.76, .26, .10), r: [-.36, .09, .10], l: [.36, .09, .10] }, 'out']],
    // หาบหมุน: กางแขนคานขวาง หมุนตัวเป็นลูกข่าง
    scale_d: [[8, { h: [0, .60, -.02], hr: [.10, -1.2, 0], c: [.10, -.4, 0], n: [0, 1.2, 0], R: [-.50, 1.22, -.10], L: [.36, 1.26, .30], W: [.92, .02, .36], r: [-.24, .09, -.26], l: [.22, .09, .26] }, 'out'], [15, { h: [0, .56, .06], hr: [.06, 2.2, 0], c: [.06, .2, 0], n: [0, -.6, 0], R: [-.54, 1.12, .04], L: [.54, 1.12, .04], W: [1, 0, 0], r: [-.26, .12, -.14], l: [.26, .12, .14], rp: .3 }, 'in'], [21, { h: [0, .56, .06], hr: [.06, 5.4, 0], c: [.06, .2, 0], n: [0, -.4, 0], R: [-.54, 1.12, .04], L: [.54, 1.12, .04], W: [1, 0, 0], r: [-.26, .12, -.14], l: [.26, .12, .14] }, 'io'], [31, { h: [0, .62, 0], hr: [.10, 6.4, 0], c: [.16, 0, 0], n: [0, 0, 0], R: [-.50, 1.20, .10], L: [.50, 1.20, .10], W: [1, .06, 0], r: [-.28, .09, -.24], l: [.26, .09, .26] }, 'out']],
    // ข้ามคาน: ปักปลายคานลงพื้น ตัวเหวี่ยงขึ้นไปกลางอากาศ เท้าชี้ฟ้า
    scale_r: [[10, { h: [0, .54, .06], hr: [.20, 0, 0], c: [.30, 0, 0], n: [-.3, 0, 0], R: [-.12, .92, .64], L: [.14, 1.18, .44], W: [.10, .50, -.86], r: [-.22, .09, -.36], l: [.20, .09, .30], rp: .8 }, 'out'], [18, { h: [0, .86, -.10], hr: [.9, 0, 1.0], c: [.10, 0, .2], n: [-.4, 0, -.5], R: [-.10, .66, .34], L: [.20, .90, .30], W: [.05, .98, -.20], r: [-.62, 1.30, -.30], l: [-.40, 1.52, -.10], rp: .9, lp: .9 }, 'io'], [26, { h: [0, .90, -.04], hr: [.4, 0, .5], c: [.20, 0, .1], n: [-.2, 0, -.2], R: [-.34, 1.62, .10], L: [.36, 1.66, .10], W: [1, .1, 0], r: [-.30, .60, .30], l: [.26, .72, .36], rp: -.2 }, 'io'], [32, { h: [0, .42, .04], hr: [.18, 0, 0], c: [.36, 0, 0], n: [-.36, 0, 0], ...two(.68, .30, -.12), r: [-.34, .09, -.10], l: [.34, .09, .22], rp: .3 }, 'in'], [44, { ...low, h: [0, .52, .02], ...two(.94, .22) }, 'out']],
    // นั่งจาน: ชูคานเหนือหัวเป็นชิงช้า นั่งไขว่ห้างลงมา
    scale_j: [[8, { h: [0, .92, 0], hr: [-.10, 0, 0], c: [-.16, 0, 0], n: [.1, 0, 0], ...two(1.94, 0), r: [-.20, .50, -.16], l: [.20, .60, .06], rp: .8 }, 'out'], [12, { h: [0, .70, -.06], hr: [-.22, 0, 0], c: [.16, 0, 0], n: [.10, 0, 0], ...two(1.80, .04), r: [-.16, .56, .56], l: [.18, .50, .60], rp: -.4, lp: -.4 }, 'in']],
    // แลกฟ้า: ห้อยจากคานด้วยมือเดียว ยื่นอีกมือไปข้างหน้า แล้วมือนั้นกดลง
    scale_x: [[7, { h: [0, .84, -.04], hr: [-.06, .3, .06], c: [-.10, .1, 0], n: [-.05, -.3, 0], R: [-.30, 1.92, .04], L: [.18, 1.36, .66], W: [1, .30, 0], r: [-.16, .36, -.22], l: [.18, .46, .10], rp: .8, lp: .5, ls: 1.35 }, 'out'], [11, { h: [0, .78, 0], hr: [.10, .1, 0], c: [.14, 0, 0], n: [-.25, -.1, 0], R: [-.34, 1.86, .10], L: [.16, .86, .64], W: [1, -.42, 0], r: [-.18, .30, -.30], l: [.20, .40, .14], rp: .9, ls: 1.4 }, 'in']],
    // รับลงจาน: ยื่นคานรับแบมือ เหมือนยื่นถาด
    scale_g: [[3, { h: [0, .64, -.08], hr: [.02, .3, 0], c: [.08, .1, 0], n: [0, -.35, .08], R: [-.20, 1.10, .56], L: [.46, 1.30, .10], W: [.86, .16, -.46], r: [-.22, .09, -.10], l: [.22, .09, .16], rs: 1.2 }, 'out'], [15, { h: [0, .62, -.08], hr: [.02, .3, 0], c: [.08, .1, 0], n: [0, -.35, -.06], R: [-.20, 1.06, .56], L: [.46, 1.32, .10], W: [.86, .22, -.46], r: [-.22, .09, -.10], l: [.22, .09, .16], rs: 1.2 }, 'io'], [30, { ...low, h: [0, .60, 0], R: [-.42, 1.02, .16], L: [.42, .96, .16], W: [1, 0, .1] }, 'io']],
    scale_g2: [[4, { ...low, h: [0, .48, .06], c: [.34, .4, 0], R: [-.10, .56, .52], L: [.46, .94, .06], W: [.70, .50, -.50] }, 'out'], [7, { h: [0, .80, .22], hr: [-.08, -.3, 0], c: [-.16, -.2, 0], n: [.20, .5, 0], R: [-.24, 1.84, .60], L: [.34, 1.20, .30], W: [.62, -.76, -.10], r: [-.20, .10, .40], l: [.20, .14, -.36], lp: .9, rs: 1.4 }, 'in'], [20, { h: [0, .78, .14], hr: [-.08, -.4, 0], c: [-.16, -.2, 0], n: [.26, .6, 0], R: [-.32, 1.90, .36], L: [.34, 1.20, .24], W: [.62, -.76, -.10], r: [-.20, .09, .36], l: [.20, .10, -.32], lp: .6 }, 'io']],
    // คานค้ำฟ้า: สองมือดันคานเหนือหัว ขาถ่างมั่น
    scale_k: [[4, { h: [0, .56, 0], hr: [0, 0, 0], c: [.02, 0, 0], n: [.12, 0, 0], ...two(1.86, .10), r: [-.38, .09, .02], l: [.38, .09, .02], rs: 1.2, ls: 1.2 }, 'out'], [18, { h: [0, .52, 0], hr: [0, 0, 0], c: [.04, 0, 0], n: [.12, 0, 0], ...two(1.80, .10), r: [-.38, .09, .02], l: [.38, .09, .02], rs: 1.2, ls: 1.2 }, 'io'], [34, { ...low, h: [0, .58, 0], ...two(1.10, .20) }, 'io']],
    scale_k2: [[6, { h: [0, .86, -.06], hr: [-.14, 0, 0], c: [-.24, 0, 0], n: [.20, 0, 0], ...two(2.00, -.08, .20), r: [-.20, .16, -.20], l: [.20, .12, .10], rp: .8 }, 'out'], [11, { h: [0, .44, .24], hr: [.34, 0, 0], c: [.50, 0, 0], n: [-.50, 0, 0], ...two(.54, .66, -.20), r: [-.24, .12, -.44], l: [.22, .09, .42], rp: .9, rs: 1.3, ls: 1.3 }, 'in'], [24, { h: [0, .48, .20], hr: [.28, 0, 0], c: [.42, 0, 0], n: [-.46, 0, 0], ...two(.60, .60, -.16), r: [-.24, .10, -.40], l: [.22, .09, .40], rp: .8 }, 'io']],
    // ผู้แบกฟ้าชั่งใหม่: วางคานลง กางแขนสุดตัว หงายฝ่ามือ เหมือนเป็นคานเสียเอง
    scale_u: [[10, { h: [0, .62, .02], hr: [.06, 0, 0], c: [.24, 0, 0], n: [.36, 0, 0], ...two(1.02, .26), r: [-.18, .09, 0], l: [.18, .09, 0] }, 'out'], [22, { h: [0, .62, .02], hr: [.06, 0, 0], c: [.26, 0, 0], n: [.40, 0, 0], ...two(1.00, .26), r: [-.18, .09, 0], l: [.18, .09, 0] }, 'io'], [26, { h: [0, .80, 0], hr: [-.06, 0, 0], c: [-.20, 0, 0], n: [-.16, 0, 0], R: [-.82, 1.46, .10], L: [.82, 1.46, .10], W: [1, 0, 0], r: [-.20, .12, -.02], l: [.20, .12, -.02], rs: 1.3, ls: 1.3 }, 'in'], [66, { h: [0, .80, 0], hr: [-.06, 0, 0], c: [-.20, 0, 0], n: [-.16, 0, 0], R: [-.82, 1.50, .10], L: [.82, 1.50, .10], W: [1, 0, 0], r: [-.20, .12, -.02], l: [.20, .12, -.02], rs: 1.3, ls: 1.3 }, 'io']],
  },
};

/* ---------- รูปวาดเอฟเฟกต์ ---------- */
const INKC = 'vec3(.07, .06, .22)';
const particles = {
  // ดาวสี่แฉกแหลม
  scale_star: `vec2 q = abs(p); float d = pow(q.x, .55) + pow(q.y, .55) - .98 * (t < .2 ? .5 + t * 2.5 : 1. - (t - .2) * .9); a = sm(d * .7); c = d > -.16 ? ${INKC} : length(p) < .22 ? vec3(1.) : vA;`,
  // กลุ่มดาว: สามจุดโยงด้วยเส้นตรง
  scale_link: `vec2 A = vec2(-.78, -.30 + s * .5), B = vec2(.05, .36 - s * .7), C = vec2(.78, .10); vec2 q = p - A, e = B - A; float l1 = length(q - e * clamp(dot(q, e) / dot(e, e), 0., 1.)); q = p - B; e = C - B; float l2 = length(q - e * clamp(dot(q, e) / dot(e, e), 0., 1.)); float dot_ = min(min(length(p - A), length(p - B) * .8), length(p - C)) - .15 * (1. - t * .6), d = min(min(l1, l2) - .035, dot_); a = sm(d) * (1. - smoothstep(.6, 1., t)); c = dot_ < -.03 ? vA : vB;`,
  // วงกวาดของจาน: พระจันทร์เสี้ยวครึ่งเช้าครึ่งคืน   s บวก = กวาดจากขวาไปซ้าย
  scale_arc: `float dir = sign(s), u = dir * (mod(an - abs(s) + 1. + 9.42478, 6.28318) - 3.14159) / 1.9 * .5 + .5, head = min(1.05, .35 + t * 2.4), tail = clamp((t - .25) * 1.5, 0., 1.); float w = .30 * smoothstep(tail - .02, tail + .5, u) * (1. - t * .5), d = max(abs(r - .74) - w, max(u - head, tail - u)); a = sm(d) * (1. - smoothstep(.75, 1., t)); c = d > -min(.045, w * .28) ? ${INKC} : abs(r - .74) < w * .22 ? vec3(1., .98, .9) : u < .5 ? vA : vB;`,
  // เส้นพุ่งแนวตั้ง หัวเป็นลูกศร บอกว่าขึ้นหรือลง
  scale_up: `float w = .16 * (1. - t * .7), body = max(abs(p.x) - w * smoothstep(-1., .4, p.y), abs(p.y) - .92), head = max(abs(p.x) * 1.1 + p.y - .96, .42 - p.y); float d = min(body, head); a = sm(d) * (1. - smoothstep(.65, 1., t)); c = d > -.05 ? ${INKC} : p.y > .3 ? vec3(1., .98, .9) : vA;`,
  // วงหน้าปัดตราชั่ง: วงบางกับขีดรอบวง
  scale_dial: `float R = .35 + t * .60, w = .055 * (1. - t * .5), tick = step(.80, fract(an / 6.28318 * 16.)) * step(r, R + .02) * step(R - .17, r); float d = abs(r - R) - w; a = max(sm(d), tick) * (1. - smoothstep(.65, 1., t)); c = d > -.018 && tick < .5 ? ${INKC} : vA;`,
  // ก้อนชน: แปดเหลี่ยมคมซ้อนสองสี ครึ่งเช้าครึ่งคืน
  scale_pop: `float k = cos(floor(.5 + an / .7854) * .7854 - an) * r, R = (t < .2 ? .55 + t * 2.1 : .97), hole = smoothstep(.40, 1., t) * 1.05, d = k - R; float ray = smoothstep(.0, .02, abs(fract(an / 6.28318 * 8. + .5) - .5) - .40) * step(.55, r); a = sm(d) * sm(hole - k); c = d > -.07 ? ${INKC} : ray > .5 ? vec3(1., .98, .9) : p.x + p.y * .3 > 0. ? vB : vA;`,
};

/* ---------- เสียง: ชามสำริดเคาะ ไม้คานเอี๊ยด เสียงไถลขึ้นกับลง ---------- */
const bowl = (s, k = 1, v = .2, l = .8, at = 0) => { if (!s.ready()) return; for (const [f, g, d] of [[392, 1, 1], [1062, .42, .7], [2030, .18, .45]]) s.tone(f * k, f * k * .998, l * d, v * g, { type: 'sine', dirty: false, wet: .45, at }); };
const creak = (s, v = .2, k = 1) => { if (!s.ready()) return; s.tone(210 * k, 330 * k, .13, v, { type: 'sawtooth', dirty: false, a: .03 }); s.tone(300 * k, 240 * k, .10, v * .7, { type: 'sawtooth', dirty: false, a: .02, at: .10 }); };
const slide = (s, up, v = .22, l = .24) => { if (s.ready()) s.tone(up ? 330 : 1100, up ? 1240 : 300, l, v, { type: 'triangle', dirty: false, a: .02, wet: .25 }); };
const swish = (s, v = .4, k = 1) => { if (!s.ready()) return; s.noise(500 * k, 1900 * k, .12, v, { a: .04, q: 1.2 }); s.tone(1180 * k, 1100 * k, .16, v * .16, { type: 'sine', dirty: false, wet: .3, at: .03 }); };

let tint = null; const paint = V => tint ||= Object.fromEntries(Object.entries({ d: DAWN, n: DUSK, p: PEARL, k: DEEP, s: STAR, b: BRASS }).map(([n, c]) => [n, new V.T.Color(c)]));
const vec = (V, x, y, z) => new V.T.Vector3(x, y, z), tag = (V, x, y, z, text, id, good) => V.tag({ x, y, z }, text, good ? (id ? 0 : 1) : (id ? 1 : 0));
const stars = (V, x, y, z, n, o = {}) => { const c = paint(V), { sp = 2.2, up = 3, s = .16, A = 's', life = .7, g = 3 } = o; for (let i = 0; i < n * V.fx.q; i++) { const q = rnd(.7, 1.3) * s; V.fx.add({ k: i % 4 === 3 ? 'scale_link' : 'scale_star', p: vec(V, x + rnd(-.25, .25), y + rnd(-.1, .1), z + rnd(-.25, .25)), v: vec(V, rnd(-sp, sp), rnd(.3, 1) * up, rnd(-sp, sp)), g, drag: 2.4, w: q * (i % 4 === 3 ? 2.4 : 1), h: q * (i % 4 === 3 ? 1.6 : 1), w1: q * .5, h1: q * .5, life: rnd(.7, 1.1) * life * (V.fx.style ? .7 : 1), s: rnd(0, 1), ca: c[i % 3 ? A : 'p'], cb: c.p, z: 5 }); } };
const far = (V, p) => V.fx.style ? V.fx.back(p, .75) : p; // ลุคใหม่: ลำแสงอยู่หลังคน ไม่ขีดทับตัว
const column = (V, x, y, z, up, A, n = 3, S = 1.5) => { const c = paint(V); for (let i = 0; i < n; i++) V.fx.add({ k: 'scale_up', p: far(V, vec(V, x + rnd(-.42, .42), y + S * .5 + rnd(-.1, .3), z + rnd(-.42, .42))), v: vec(V, 0, up ? rnd(3, 5) : rnd(-5, -3), 0), drag: 1.5, w: .22, h: S * rnd(.7, 1.1), life: rnd(.24, .36), rot: up ? 0 : Math.PI, ca: c[A], cb: c.p, z: 4 }); };
const sweep = (V, f, dir, R, y = 1.0, life = .28, lean = .62) => { // แผ่นเอียงเข้าหาคนดู วงกวาดจึงเห็นเป็นเสี้ยว ไม่แบนเป็นขีด
  const c = paint(V), x = Math.sin(f.face), z = Math.cos(f.face), n = vec(V, 0, 1 - lean * .5, lean).normalize(), up = vec(V, 0, 1, 0), u = vec(V, 0, 0, 0).crossVectors(n, up).normalize(), r = vec(V, 0, 0, 0).crossVectors(n, u).normalize(), A = (Math.atan2(x * u.x + z * u.z, x * r.x + z * r.z) + TAU) % TAU;
  const at = vec(V, f.x + x * .15, y, f.z + z * .15), N = V.fx.style; if (N) R *= .88; // ลุคใหม่: เสี้ยวกวาดอยู่หลังคน แล้วส่งไม้ต่อให้รูปตอนโดน
  V.fx.add({ k: 'scale_arc', p: N ? V.fx.back(at, .75) : at, mode: 'wall', n, s: dir * (1 + A) / 10, w: R, h: R, life: N ? life * .8 : life, sw: 1, ca: c.d, cb: c.n, z: 7 }); };
const dial = (V, x, z, S, A = 'p', life = .4, y = .06) => V.fx.add({ k: 'scale_dial', p: vec(V, x, y, z), mode: 'ground', rot: 0, w: S * .7, h: S * .7, w1: S, h1: S, life, ca: paint(V)[A], cb: paint(V).k, z: 2 });
const pop = (V, x, y, z, S, life = .28) => { const c = paint(V); V.fx.add({ k: 'scale_pop', p: vec(V, x, y, z), w: S * .7, h: S * .7, w1: S, h1: S, life, rot: rnd(-.3, .3), ca: c.d, cb: c.n, z: 6, pull: -.8 }); };
const tone = (e, f) => e.to === f ? 'd' : 'n';

/* ---------- รูปทรง ---------- */
const B2 = .76; // ครึ่งความยาวคานในมือ
// จานหนึ่งข้าง: ปากบาน ก้นตื้น มีเส้นห้อยสามเส้น ข้างในมีฟ้าหนึ่งก้อน   x y z ของจุดแขวน
function dish(b, T, bone, x, R, L, c, o = {}) {
  const { sx = 1, thin = .010 } = o, tube = new T.CylinderGeometry(1, 1, 1, 6), ball = new T.SphereGeometry(1, 14, 9), pts = [[0, -.10], [.45, -.085], [.82, -.03], [1, .06], [.94, .06], [.76, -.005], [.4, -.05], [0, -.06]].map(p => new T.Vector2(p[0], p[1]));
  b.add(new T.LatheGeometry(pts, 22), BRASS, { bone, at: [x, -L, 0], scale: [R * sx, R, R] }); b.add(new T.TorusGeometry(.98, .055, 6, 24).rotateX(Math.PI / 2), PEARL, { bone, at: [x, -L + .06 * R, 0], scale: [R * sx, R, R] });
  for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + .5, px = Math.cos(a) * R * .95, pz = Math.sin(a) * R * .95, l = Math.hypot(R * .95, L); b.add(tube, PEARL, { bone, at: [x + px * sx / 2, -L / 2, pz / 2], scale: [thin * sx, l, thin], rot: [pz / l * 1, 0, -px / l * 1] }); }
  if (o.orb) { b.add(ball, c, { bone, at: [x, -L + R * .12, 0], scale: [R * .62 * sx, R * .52, R * .62] }); b.add(ball, STAR, { bone, at: [x + R * .22 * sx, -L + R * .44, R * .26], scale: [R * .13 * sx, R * .13, R * .13] }); }
}
function staff(b, T, bone) {
  const tube = new T.CylinderGeometry(1, 1, 1, 10), ball = new T.SphereGeometry(1, 12, 8), oct = new T.OctahedronGeometry(1);
  b.add(tube, PEARL, { bone, scale: [.032, B2 * 2, .032] }); for (const s of [-1, 1]) { b.add(tube, s > 0 ? DUSK : DAWN, { bone, at: [0, s * (B2 - .16), 0], scale: [.040, .22, .040] }); b.add(ball, BRASS, { bone, at: [0, s * B2, 0], scale: [.052, .052, .052] }); b.add(tube, BRASS, { bone, at: [0, s * .16, 0], scale: [.042, .03, .042] }); }
  b.add(oct, BRASS, { bone, scale: [.085, .12, .085] }); b.add(oct, STAR, { bone, at: [0, 0, .05], scale: [.045, .07, .05] });
}

const BIG = { scale_1: [8, 10], scale_2: [9, 11], scale_3: [12, 15], scale_d: [10, 20], scale_g2: [7, 10], scale_k2: [11, 14] }; // ช่วงที่จานกำลังเหวี่ยงโดน
export default {
  id: 'scale', colors: [DAWN, DUSK, PEARL], dark: '#241f63', portrait: .1, poses, particles, reach: .80, trail: { width: .26, kind: 0 },
  gear(b, { T }) {
    staff(b, T, 15); dish(b, T, 16, 1, .19, .40, DUSK, { orb: 1, sx: 1 / B2 }); dish(b, T, 16, -1, .19, .40, DAWN, { orb: 1, sx: 1 / B2 });
    // ผ้าพาดบ่ารองคาน กับสายคาดเอวห้อยดาว
    const box = new T.BoxGeometry(1, 1, 1), oct = new T.OctahedronGeometry(1); b.add(new T.TorusGeometry(.165, .055, 8, 18), DEEP, { bone: 1, at: [0, .325, -.01], rot: [Math.PI / 2 - .10, 0, 0], scale: [1.25, 1.02, .8] });
    for (const s of [-1, 1]) { b.add(box, s < 0 ? DAWN : DUSK, { bone: 0, at: [s * .10, -.10, .165], scale: [.085, .26, .02], rot: [.10, 0, s * .08] }); b.add(oct, STAR, { bone: 0, at: [s * .11, -.22, .185], scale: [.034, .046, .014] }); }
  },
  // จานสองใบใช้กระดูกเดียว: แกน x ของกระดูกคือครึ่งคาน แกน y คือทิศที่สายห้อย จานจึงห้อยลงพื้นเสมอไม่ว่าคานเอียงแค่ไหน
  weapon(a, { T, M, dt }) {
    const F = a.scF || {}, d = Math.min(.05, dt || .016), e = M[15].elements, q = a.scV ||= { v: new T.Vector3(), u: new T.Vector3(0, 1, 0), s: new T.Vector3(), p: new T.Vector3(), z: new T.Vector3(), m: new T.Matrix4(), sl: 0, on: 0 };
    const act = F.st === 'atk', to = act && ['scale_d', 'scale_u'].includes(F.move) ? .46 : act && ['scale_1', 'scale_2', 'scale_s', 'scale_g', 'scale_x', 'scale_g2'].includes(F.move) ? .24 : act || F.st === 'guard' ? -.36 : -.32; q.sl += (to - q.sl) * Math.min(1, d * 26); M[15].multiply(q.m.makeTranslation(0, q.sl, 0));
    const y = q.v.set(e[4], e[5], e[6]), L = y.length() || 1, c = q.s.set(e[12], e[13], e[14]); if (!q.on) { q.on = 1; q.p.copy(c); q.w = new T.Vector3(); } // แรงเหวี่ยงดันสายให้เอียงสวนทาง
    const vx = clamp((c.x - q.p.x) / d, -14, 14), vz = clamp((c.z - q.p.z) / d, -14, 14), vy = clamp((c.y - q.p.y) / d, -9, 9); q.p.copy(c); q.w.x += (-(q.u.x - vx * .055) * 120 - q.w.x * 10) * d; q.w.z += (-(q.u.z - vz * .055) * 120 - q.w.z * 10) * d; q.u.x = clamp(q.u.x + q.w.x * d, -1.2, 1.2); q.u.z = clamp(q.u.z + q.w.z * d, -1.2, 1.2); q.u.y = clamp(1 + vy * .05, .35, 1.2);
    const l = q.u.length(), u = q.u, X = y.multiplyScalar(B2 / L), Z = q.z.crossVectors(X, u).normalize(); if (Z.lengthSq() < .5) Z.set(0, 0, 1); const w = act && BIG[F.move], hot = !!w && F.t >= w[0] - 3 && F.t <= w[1] + 4; q.g = (q.g || 0) + ((hot ? 1 : act ? .35 : 0) - (q.g || 0)) * Math.min(1, d * 34); const g = q.g, gx = 1 + g * .16, gy = (1 + g * .55) / l, gz = 1 + g * 1.5; // เหวี่ยงแล้วจานโตและยืดตามทางที่เหวี่ยง
    M[16].set(X.x * gx, u.x * gy, Z.x * gz, c.x, X.y * gx, u.y * gy, Z.y * gz, c.y, X.z * gx, u.z * gy, Z.z * gz, c.z, 0, 0, 0, 1);
  },
  hitFx(fx, e, { p, d, S, lv, q }) {
    const [a, b, c] = this.tint, at = p.clone(); at.y += .05; fx.add({ k: 'scale_pop', p: at, w: S * .5, h: S * .5, w1: S * .8, h1: S * .8, life: .16 + lv * .05, rot: rnd(-.4, .4), ca: a, cb: b, z: 8, pull: -.6 });
    for (let i = 0; i < (2 + lv * 3) * q; i++) { const s = rnd(.12, .20) * (.8 + lv * .12), w = p.clone().set(d.x * rnd(1, 5) + rnd(-2, 2), rnd(1.5, 5.5), d.z * rnd(1, 5) + rnd(-2, 2)); fx.add({ k: i % 4 ? 'scale_star' : 'scale_link', p, v: w, g: 5, drag: 2, w: s * (i % 4 ? 1 : 2.4), h: s * (i % 4 ? 1 : 1.6), life: rnd(.4, .75), s: rnd(0, 1), ca: i % 2 ? a : c, cb: c, z: 6 }); }
  },
  ev: {
    tie(V, e) { const s = V.snd; bowl(s, 1, .2); bowl(s, 1.5, .14, .7, .09); creak(s, .14); dial(V, e.x, e.z, 1.5, 'd'); dial(V, e.px, e.pz, 1.5, 'n'); tag(V, e.px, 2.1, e.pz, 'โยงติด!', e.id, 1); stars(V, e.px, .3, e.pz, 6, { A: 'n', up: 4 }); },
    loose(V, e) { const s = V.snd, o = V.w.f[e.to]; if (s.ready()) s.tone(900, 420, .3, .12, { type: 'sine', dirty: false, wet: .4 }); for (const p of [e, o]) stars(V, p.x, 2.1, p.z, 4, { up: 1, g: 6 }); },
    thud(V, e) { creak(V.snd, .16, 1.2); if (e.n > 1) V.snd.land(9); dial(V, e.px, e.pz, e.n > 1 ? 2.4 : 1.6, tone(e, e.id)); column(V, e.px, .1, e.pz, 0, tone(e, e.id), 2, 1); },
    hop(V, e) { slide(V.snd, 1, .22); bowl(V.snd, e.own ? .8 : 1.25, .14); column(V, e.px, 0, e.pz, 1, e.own ? 'd' : 'n', 4, 1.5); },
    flip(V, e) { slide(V.snd, 1, .3, .3); bowl(V.snd, e.own ? .7 : 1.4, .22); creak(V.snd, .22, .8); column(V, e.px, 0, e.pz, 1, e.own ? 'd' : 'n', e.big ? 8 : 5, e.big ? 2.6 : 1.8); dial(V, e.px, e.pz, e.big ? 2.8 : 2, e.own ? 'd' : 'n'); V.shake(e.big ? .6 : .35); if (e.own && !e.id) V.buzz([0, 40]); if (e.big) { V.hitAt.set(e.px, 1, e.pz); V.lines(.6, 3); } },
    brace(V, e) { creak(V.snd, .24, .7); if (e.fat) { creak(V.snd, .3, .45); V.fx.dust(e.px, e.pz, 5, 2, .2); } dial(V, e.px, e.pz, 1.3, 'p', .3); },
    creak(V) { creak(V.snd, .10, 1.4); },
    fly(V, e) { slide(V.snd, 1, .34, .5); column(V, e.px, 0, e.pz, 1, tone(e, e.id), 8, 2.6); },
    stomp(V, e) { V.snd.land(e.ok ? 13 : 9); bowl(V.snd, .5, .26, 1); dial(V, e.x, e.z, 2.6, 'd'); V.fx.dust(e.x, e.z, 12, 5, .26); V.shake(.35); },
    lift(V, e) { slide(V.snd, 1, .2, .7); creak(V.snd, .2, .6); dial(V, e.px, e.pz, 1.8, 'n'); },
    drop(V, e) { slide(V.snd, 0, .3, .2); column(V, e.px, e.py - 1, e.pz, 0, 'n', 7, 2); dial(V, e.px, e.pz, 2.4, 'n'); V.shake(.3 + e.n * .04); },
    vault(V, e) { swish(V.snd, .4, .8); creak(V.snd, .2); V.fx.dust(e.x, e.z, 6, 3, .2); },
    trade(V, e) { const s = V.snd; bowl(s, 1.2, .2); bowl(s, .8, .2, .8, .10); slide(s, 1, .16, .22); slide(s, 0, .16, .22); column(V, e.px, .1, e.pz, 1, 'n', 5, 1.8); column(V, e.x, .6, e.z, 0, 'd', 5, 1.8); tag(V, (e.x + e.px) / 2, 2.6, (e.z + e.pz) / 2, 'แลกที่กัน!', e.id, 1); V.shake(.25); },
    traded(V, e) { V.snd.land(7); dial(V, e.x, e.z, 1.8, 'd'); },
    miss(V, e) { creak(V.snd, .16, 1.6); },
    flat(V, e) { V.snd.land(12); column(V, e.px, .3, e.pz, 0, 'n', 6, 2); dial(V, e.px, e.pz, 2.2, 'n'); V.shake(.5); },
    giant(V, e) { const s = V.snd; bowl(s, .25, .4, 2.2); bowl(s, .5, .24, 1.6, .2); if (s.ready()) { s.noise(120, 320, 1.0, .35, { a: .4, q: .6, wet: .5 }); for (const [i, f] of [196, 294, 392].entries()) s.tone(f, f, 1.1, .07, { type: 'triangle', dirty: false, a: .25, at: i * .12, wet: .5 }); } tag(V, e.x, -.3, e.z, 'ชั่งใหม่ทั้งฟ้า!', e.id, 1); V.hitAt.set(e.px, 1, e.pz); V.shake(.35); },
    close(V, e) { const s = V.snd; creak(s, .3, .5); if (e.ok) { slide(s, 1, .3, .6); column(V, e.px, 0, e.pz, 1, 'n', 8, 2.6); V.shake(.4); } else if (e.own) { slide(s, 1, .34, .3); const f = V.w.f[e.id]; column(V, f.x, 0, f.z, 1, 'd', 9, 2.8); tag(V, f.x, 2.1, f.z, 'มือดีดเจ้าของแทน!', e.id, 0); V.shake(.5); if (!e.id) V.buzz([0, 60]); } },
    crash(V, e) { const s = V.snd; s.land(16); bowl(s, .3, .4, 1.6); if (s.ready()) s.noise(160, 60, .5, .8, { q: .6 }); V.shake(1); V.fx.dust(e.px, e.pz, 22, 8, .36); dial(V, e.px, e.pz, 4.2, 'n', .5); dial(V, e.px, e.pz, 2.8, 'd', .4, .08); pop(V, e.px, 1.5, e.pz, 2.2, .36); stars(V, e.px, .4, e.pz, 18, { sp: 5, up: 6, s: .22 }); tag(V, e.px, 2.2, e.pz, 'ฟ้ากับดินเท่ากัน', e.id, 1); V.hitAt.set(e.px, .8, e.pz); V.lines(1, 2); },
  },
  swing(V, e, m) {
    const s = V.snd, id = e.move; if (id === 'scale_u') { bowl(s, .75, .2, 1.2); return true; } if (id === 'scale_h') return true; if (id === 'scale_t') { slide(s, 1, .10, .3); creak(s, .16); return true; } if (id === 'scale_x') { creak(s, .18, 1.3); return true; } if (m.parry) { bowl(s, 1.6, .12, .4); return true; }
    swish(s, .32 + m.lv * .06, m.lv > 1 ? .8 : 1); return true;
  },
  slam(V, e) { V.snd.land(11); bowl(V.snd, .6, .2); V.fx.dust(e.x, e.z, 14, 6, .3); dial(V, e.x, e.z, 2.8, 'd'); V.shake(.35); },
  move(V, f, a, t, id) {
    const x = Math.sin(f.face), z = Math.cos(f.face);
    if (id === 'scale_1' && t === 7) sweep(V, f, 1, 1.75); if (id === 'scale_2' && t === 8) sweep(V, f, -1, 1.75, 1.05); if (id === 'scale_d' && (t === 10 || t === 15)) sweep(V, f, 1, 1.7, .95, .3);
    if (id === 'scale_3' && t === 12) column(V, f.x + x, .3, f.z + z, 1, 'd', 3, 1.3); if (id === 'scale_g2' && t === 7) column(V, f.x + x * 1.2, .2, f.z + z * 1.2, 1, 'n', 4, 1.7);
    if (id === 'scale_h' && f.k?.h.by >= 0 && t % 6 === 0) { stars(V, f.x, .2, f.z, 1, { A: 'd', up: 2, sp: 1 }); if (t % 18 === 0) creak(V.snd, .10, .7 + f.k.h.n * .012); }
    if (id === 'scale_d' && t > 9 && t < 22 && t % 3 === 0) { dial(V, f.x, f.z, 2.2, t % 2 ? 'd' : 'n', .22, .9); V.fx.dust(f.x, f.z, 1, 2, .16); }
    if (id === 'scale_r' && t > 12 && t < 32 && t % 4 === 0) stars(V, f.x, f.y + 1, f.z, 1, { sp: .6, up: .6, g: 1 }); if (id === 'scale_j' && t > 12 && f.y > .4 && t % 2 === 0) column(V, f.x, f.y + .6, f.z, 0, 'd', 1, 1.1);
  },
  tick(V, f, a) { a.scF = { st: f.st, move: f.move, t: f.t }; const k = f.k; if (f.out || !k) return; if (f.st === 'idle' && f.t % 240 === 130) creak(V.snd, .05, 1.5); if (k.t === 60) { creak(V.snd, .14, 1.8); } },
  hit(V, e) { const id = e.move; if (['scale_1', 'scale_2', 'scale_s', 'scale_d', 'scale_k2'].includes(id)) bowl(V.snd, id === 'scale_1' ? 1.9 : id === 'scale_2' ? 2.2 : 1.1, .16, .35); },
  glow(G, f) { if (f.st === 'atk' && f.move === 'scale_u' && f.t > 20) G.set(DAWN).multiplyScalar(.10); else if (f.st === 'atk' && f.move === 'scale_t' && f.t > 8 && f.t < 24) G.set(DAWN).multiplyScalar(.08); },
  pips: f => !f.k?.t ? 0 : f.k.t > 200 ? 3 : f.k.t > 90 ? 2 : 1,

  sky: f => f.st === 'atk' && f.move === 'scale_u' && f.t > 4 || f.k?.g.s && f.k.g.t < UP + 4 ? 1 : 0, // ผู้แบกฟ้าอยู่บนฟ้า กล้องเงยให้เห็นหน้าแก

  /* ---------- คานระหว่างสองคน จานใต้เท้า จานที่โยนไป และผู้แบกฟ้า ---------- */
  field({ T, i, scene, cam, shared, add, PLAIN }) {
    const VS = `attribute vec3 color, sn; uniform float uOut; uniform vec2 uRes; varying vec3 vN, vC, vW; void main(){ vC = color; vec4 w = modelMatrix * vec4(position, 1.); vN = normalize(mat3(modelMatrix) * normal); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;
      #ifdef OUTLINE
      vec2 d = (projectionMatrix * viewMatrix * vec4(normalize(mat3(modelMatrix) * sn + 1e-6), 0.)).xy; gl_Position.xy += normalize(d + 1e-5) * uOut / uRes * 2. * min(gl_Position.w, 7.5);
      #endif
    }`, FS = `precision highp float; uniform float uInk; uniform vec3 uE; varying vec3 vN, vC, vW; ${SHADE}
      float dith(){ vec2 q = mod(floor(gl_FragCoord.xy / 2.), 4.); return fract((q.x * 5. + q.y * 7. + mod(q.x, 2.) * 3. + mod(q.y, 2.) * 11.) / 16.); }
      void main(){ float a = min(uE.x, smoothstep(.8, 2.6, distance(cameraPosition, vW))); if (a < dith() + .03) discard; if (vW.y < .01 && uE.z > .5) discard;
        #ifdef OUTLINE
        gl_FragColor = vec4(uInk > .5 ? vec3(1.) : uInk < -.5 ? vec3(0.) : vec3(.07, .06, .22), 1.); return;
        #endif
        vec3 N = normalize(vN), V = normalize(cameraPosition - vW); float d = dot(N, ${LIGHT}), rim = 1. - max(dot(N, V), 0.); if (abs(uInk) > .5) { gl_FragColor = vec4(inkBody(vC, d, rim), 1.); return; }
        vec3 c = toon(vC, max(d, .2), 0., vW.y); float lit = step(1.6, vC.r + vC.g); c = mix(c, vC, lit * .8); gl_FragColor = vec4(c + vec3(.55, .50, 1.) * step(.70, rim) * .22 + uE.y * vec3(.30, .26, .20), 1.); }`;
    const solid = geo => { const uE = new T.Vector3(1, 0, 0), U = { ...shared, uE: { value: uE } }, g = [[{ OUTLINE: 1 }, T.BackSide], [{}, T.FrontSide]].map(([defines, side]) => { const m = new T.Mesh(geo, new T.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: U, defines, side })); m.frustumCulled = false; m.visible = false; m.rotation.order = 'YXZ'; scene.add(m); return m; }); g.E = uE; return g; };
    const make = fn => { const b = new Build(); fn(b); return b.done(); }, put = (G, x, y, z, yaw = 0, s = 1, rx = 0, rz = 0) => { for (const m of G) { m.visible = true; m.position.set(x, y, z); m.rotation.set(rx, yaw, rz); if (s.length) m.scale.set(...s); else m.scale.setScalar(s); } };
    const tube = new T.CylinderGeometry(1, 1, 1, 8), ball = new T.SphereGeometry(1, 14, 10), oct = new T.OctahedronGeometry(1), box = new T.BoxGeometry(1, 1, 1), lie = [Math.PI / 2, 0, 0];
    // คานใหญ่: ยาวหนึ่งหน่วยตามแกน z ครึ่งใกล้เราส้ม ครึ่งเขาคราม
    const BEAM = solid(make(b => { b.add(tube, DAWN, { at: [0, 0, -.25], rot: lie, scale: [.040, .5, .040] }); b.add(tube, DUSK, { at: [0, 0, .25], rot: lie, scale: [.040, .5, .040] }); })), HUB = solid(make(b => { b.add(oct, BRASS, { scale: [.15, .24, .15] }); b.add(oct, STAR, { at: [0, 0, 0], scale: [.20, .09, .20] }); }));
    const TRAY = [DAWN, DUSK].map(c => solid(make(b => { b.add(new T.TorusGeometry(.60, .034, 7, 30).rotateX(Math.PI / 2), c, { at: [0, .05, 0] }); b.add(new T.TorusGeometry(.13, .026, 6, 12), c, { at: [0, H, 0] }); for (let j = 0; j < 3; j++) { const a = j / 3 * TAU + .52, x = Math.cos(a) * .60, z = Math.sin(a) * .60, l = Math.hypot(.6, H); b.add(tube, PEARL, { at: [x / 2, H / 2 + .02, z / 2], scale: [.011, l, .011], rot: [-Math.asin(z / l), 0, Math.asin(x / l)] }); b.add(ball, c, { at: [x, .06, z], scale: [.055, .055, .055] }); } })));
    const DISC = solid(make(b => dish(b, T, 0, 0, .36, 0, DUSK, { orb: 1 })));
    // ฝ่ามือดาว: อุ้งมือกับห้านิ้ว สีครามเข้ม มีดาวเป็นข้อนิ้ว   ศูนย์อยู่กลางอุ้งมือ หน้ามือชี้ขึ้น
    const HAND = solid(make(b => {
      b.add(ball, DEEP, { at: [0, -.16, 0], scale: [1.02, .26, .92] }); b.add(ball, DUSK, { at: [0, -.03, .02], scale: [.78, .16, .70] }); for (let j = 0; j < 4; j++) { const x = -.66 + j * .44, l = [.62, .80, .76, .56][j]; for (let n = 0; n < 2; n++) { const u = n * .5 + .25; b.add(ball, DEEP, { at: [x * (1 + u * .16), -.06 + u * u * .50, .78 + u * l], scale: [.20 - n * .02, .19 - n * .02, l * .38], rot: [-.25 - n * .55, 0, 0] }); b.add(oct, STAR, { at: [x * (1 + u * .16), .12 + u * u * .52, .76 + u * l], scale: [.055, .055, .055] }); } }
      b.add(ball, DEEP, { at: [.98, -.02, .18], scale: [.42, .19, .21], rot: [0, -.6, .45] }); b.add(ball, DEEP, { at: [1.28, .24, .42], scale: [.27, .17, .18], rot: [0, -.6, .9] }); b.add(oct, STAR, { at: [1.10, .20, .30], scale: [.055, .055, .055] });
      b.add(tube, DEEP, { at: [0, -.24, -1.05], rot: [Math.PI / 2 + .30, 0, 0], scale: [.40, 1.0, .30] }); for (const s of [-1, 1]) b.add(oct, STAR, { at: [s * .34, .12, -.22], scale: [.07, .07, .07] }); b.add(oct, STAR, { at: [0, .15, .22], scale: [.09, .09, .09] });
    })), HANDS = [HAND, solid(HAND[0].geometry)];
    const flat = () => new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
    // วงฝ่ามือบนพื้น   uA: x เหลือเวลาอีกกี่ส่วน y เป็นวงของเจ้าของ
    const mk = () => { const m = add(flat(), PLAIN, `varying vec2 vU; uniform vec3 uA; void main(){ if (abs(uInk) > .5) discard; vec2 p = (vU * 2. - 1.) * 1.12; float r = length(p), an = atan(p.x, p.y) / 6.28318 + .5, e = fwidth(r) * 1.3; vec3 I = vec3(.07, .06, .22), c = uA.y > .5 ? vec3(1., .61, .45) : vec3(.50, .47, 1.); float d = abs(r - .96) - .05, a = smoothstep(e, -e, d - .025); if (d > 0.) c = I; else if (an > uA.x) c = mix(c, I, .7);
      float tick = step(.72, fract(an * 24.)) * step(.80, r) * step(r, .90); if (tick > .5) { a = .9; } if (r < .9 && a < .3) a = r < (1. - uA.x) * .9 ? .42 : .18; if (r > 1.02 + e) a = 0.; a *= uK; if (a < .02) discard; gl_FragColor = vec4(c, a); }`); m.renderOrder = 2; return m; }, rings = [mk(), mk()];
    // ฟ้าครึ่งเช้าครึ่งคืน กับยักษ์ดาวกางแขน อยู่หลังสนามเสมอ   วาดบนแผ่นที่หันหากล้อง
    const sky = add(new T.PlaneGeometry(2, 2), PLAIN, `varying vec2 vU; float hs(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 4375.5); } void main(){ if (abs(uInk) > .5) discard; vec2 p = vU * 2. - 1.; float side = p.x, e = fwidth(p.x) * 1.5; vec3 a = mix(vec3(1., .70, .47), vec3(.98, .44, .42), clamp(p.y * .5 + .5, 0., 1.)), b = mix(vec3(.23, .20, .60), vec3(.08, .07, .26), clamp(p.y * .5 + .6, 0., 1.)); float m = smoothstep(-e, e, side); vec3 c = mix(a, b, m); vec2 g = vec2(p.x * 26., p.y * 15.), q = floor(g); float s = hs(q); vec2 o = fract(g) - .5 - (vec2(hs(q + 3.), hs(q + 7.)) - .5) * .5; if (s > .72 && m > .5 && length(o) < .10 * s) c = vec3(1., .98, .9);
      gl_FragColor = vec4(c, uK); }`, { depthTest: true });
    // ยักษ์: หน้านิ่งมีวงขีดหลังหัว สองแขนกางออกแล้วงอขึ้น มือหงายถือจานใบใหญ่ ข้างซ้ายใส่ตะวัน ข้างขวาใส่เดือน   หน่วย = หนึ่งช่วงหัว  uA: x เอียงไปทางไหน y ลืมตา z กางแขนกว้างแค่ไหน
    const body = add(new T.PlaneGeometry(2, 2), PLAIN, `varying vec2 vU; uniform vec3 uA; const vec3 I = vec3(.07, .06, .22); float cap(vec2 p, vec2 a, vec2 b, float r, float s){ vec2 q = p - a, d = b - a; float h = clamp(dot(q, d) / dot(d, d), 0., 1.); return length(q - d * h) - mix(r, s, h); } float dot2(vec2 p, vec2 a, float r){ return length(p - a) - r; }
      void main(){ if (abs(uInk) > .5) discard; vec2 p = (vU * 2. - 1.) * vec2(3., 2.), P = p; float e = fwidth(p.x) * 1.2, day = step(p.x, 0.), S = p.x < 0. ? -1. : 1.; p.x = abs(p.x); float tilt = uA.x * S * .30;
        vec2 sh = vec2(.52, -.62), el = vec2(mix(.95, 1.45, uA.z), -.66 + tilt * .5), ha = vec2(mix(1.12, 1.95, uA.z), .02 + tilt); float R = mix(.42, .60, uA.z);
        float ring = abs(length(p) - .56) - .022, an = atan(p.x, p.y), tick = max(abs(length(p) - .63) - .07, abs(fract(an / 6.28318 * 24.) - .5) - .12); ring = min(ring, tick);
        float f = length(p * vec2(1.12, .92) + vec2(0., .02)) - .36; f = min(f, cap(p, vec2(0., -.30), vec2(0., -1.6), .20, .75)); f = min(f, cap(p, vec2(0., -.72), sh, .24, .22)); f = min(f, cap(p, sh, el, .20, .15)); f = min(f, cap(p, el, ha - vec2(0., .10), .15, .10));
        float hand = min(cap(p, ha + vec2(-.20, -.02), ha + vec2(.20, -.02), .085, .085), min(cap(p, ha + vec2(-.24, 0.), ha + vec2(-.34, .14), .055, .04), cap(p, ha + vec2(.24, 0.), ha + vec2(.34, .14), .055, .04))); f = min(f, hand);
        vec2 q = p - ha - vec2(0., .30); float bowl = max(length(q * vec2(1., 2.1)) - R, q.y - .02), rim = cap(q, vec2(-R, .03), vec2(R, .03), .035, .035), orb = length(q - vec2(0., .20)) - R * .52, bite = length(q - vec2(-.15, .29)) - R * .42; if (S > 0.) orb = max(orb, -bite); orb = max(orb, .03 - q.y);
        vec3 c = mix(vec3(.17, .14, .46), vec3(.34, .29, .78), smoothstep(-.9, .5, p.y)); if (day > .5) c = mix(c, vec3(.84, .36, .42), .55); float a = 0.; vec3 G = vec3(1., .92, .78);
        if (ring < e) { a = smoothstep(e, -e, ring); c = mix(c, G, .0) * 0. + (day > .5 ? vec3(1., .80, .55) : vec3(.62, .58, 1.)); }
        if (f < .05) { a = 1.; vec3 b = mix(vec3(.17, .14, .46), vec3(.34, .29, .78), smoothstep(-1., .4, p.y)); if (day > .5) b = mix(b, vec3(.80, .33, .42), .6); float l = fract(p.x * 2.1 + floor(p.y * 4.) * .37), m = fract(p.y * 4.) - .5; if (length(vec2((l - .5) * .47, m * .25)) < .022 + .006 * sin(uTime * 4. + p.x * 9.) && f < -.05 && p.y < -.42) b = vec3(1.); c = f > .012 ? I : f > -.03 ? G : b;
          if (P.y > -.40 && length(P) < .5) { vec2 y = vec2(p.x - .145, P.y + .02); float lid = max(abs(y.x) - .085, abs(y.y - y.x * .12) - (.014 + uA.y * .05)); if (lid < 0.) c = vec3(1.); if (uA.y > .3 && length(y) < .028) c = I; if (max(p.x - .016, abs(P.y + .09) - .08) < 0.) c = mix(b, I, .5); if (max(p.x - .085, abs(P.y + .235) - .012) < 0.) c = I; vec2 k = abs(P - vec2(0., .19)); if (k.x + k.y * .6 < .055) c = G; } }
        if (orb < .04) { a = 1.; c = orb > 0. ? I : S < 0. ? (length(q - vec2(-.08, .28)) < R * .14 ? vec3(1., .97, .85) : vec3(1., .74, .36)) : vec3(1., .97, .86); }
        if (bowl < .04) { a = 1.; c = bowl > 0. ? I : S < 0. ? vec3(1., .55, .40) : vec3(.45, .40, .95); if (bowl < -.06 && abs(fract(q.x / R * 3.) - .5) < .06) c = I; } if (rim < .03) { a = 1.; c = rim > 0. ? I : vec3(1., .96, .86); }
        a *= uK * smoothstep(-1.9, -1.3, P.y); if (a < .02) discard; gl_FragColor = vec4(c, a); }`);
    sky.renderOrder = -.6; body.renderOrder = -.5; for (const m of [sky, body]) m.material.depthWrite = false;
    // เส้นดาวจากมือเราถึงจานที่ลอยอยู่
    const line = add(new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), PLAIN, `varying vec2 vU; uniform vec3 uA; void main(){ if (abs(uInk) > .5) discard; float x = abs(vU.x * 2. - 1.), y = vU.y * uA.x, k = fract(y * 1.6 - uTime * 1.); float d = min(x - .22, length(vec2(x * .10, (k - .5) / 1.6)) - .085); if (d > .12) discard; gl_FragColor = vec4(d > 0. ? vec3(.07, .06, .22) : mix(vec3(1., .61, .45), vec3(.50, .47, 1.), vU.y), 1.); }`); line.material.side = T.DoubleSide;
    const all = [...BEAM, ...HUB, ...TRAY.flat(), ...DISC, ...HANDS.flat(), ...rings, sky, body, line], hide = () => { for (const m of all) m.visible = false; }, fwd = new T.Vector3(), pos = new T.Vector3(); let last = 0, dusk = 0, born = 0, had = 0;
    return { hide() { hide(); dusk = 0; had = 0; }, update(f, seen, { time, w }) {
      hide(); const dt = clamp(time - last, 0, .05); last = time; const k = f.k; if (f.out || !k) { dusk = 0; had = 0; return; } const me = seen[f.id] || f, many = w.f.length > 2, S = many ? .84 : 1;
      const o = mate(w, f); if (o) { // คานกับจานสองข้าง: ปลายคานสูงตามเท้าของแต่ละคนเสมอ
        const q = seen[o.id] || o; if (!had) { had = 1; born = time; } const u = ease(clamp((time - born) / .18, 0, 1)), fade = k.t < 60 ? .55 + .45 * Math.sign(Math.sin(time * 22)) : 1, P = [me, q], hang = H * S; 
        const y = P.map((p, j) => Math.max(-.02, p.y) + (P[1 - j].y > .2 && p.y < .1 ? -.03 : 0)); P.forEach((p, j) => { TRAY[j].E.set(fade, P[1 - j].y > .25 && p.y < .15 ? .5 + .5 * Math.sin(time * 30) : 0, 0); put(TRAY[j], p.x, y[j], p.z, time * .3 + j, [S, S * u, S]); });
        const a = [me.x, y[0] + hang * u, me.z], b = [q.x, y[1] + hang * u, q.z], x = b[0] - a[0], h = b[1] - a[1], z = b[2] - a[2], l = Math.hypot(x, h, z) || .01; BEAM.E.set(fade, 0, 0); put(BEAM, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, Math.atan2(x, z), [S, S, l + .25], -Math.asin(clamp(h / l, -1, 1))); put(HUB, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, time * 1.4, S);
      } else had = 0;
      const s = w.shots.find(s => s.move === 'scale_s' && (s.by === f.id || w.f[s.by]?.item !== 'scale' && w.f.find(e => e.item === 'scale') === f)); if (s) { put(DISC, s.x, .95, s.z, time * 14, 1.1, .16); const e = seen[s.by] || w.f[s.by], x = s.x - e.x, z = s.z - e.z, l = Math.hypot(x, z) || .01; line.visible = true; line.position.set(e.x + x / 2, 1.0, e.z + z / 2); line.rotation.set(0, Math.atan2(x, z) + Math.PI, 0); line.scale.set(.05, 1, l / 2); line.u.uA.value.set(l, 0, 0); }
      // ผู้แบกฟ้า
      const g = k.g, on = g.s && g.t < UP + 8 || f.st === 'atk' && f.move === 'scale_u' && f.t > 8; dusk += ((on ? 1 : 0) - dusk) * (1 - Math.exp(-(on ? 9 : 5) * dt)); if (dusk > .02) {
        cam.getWorldDirection(fwd); const D = 34, hh = Math.tan(cam.fov * Math.PI / 360) * D; if (!(many && f.id)) { sky.visible = true; sky.position.copy(cam.position).addScaledVector(fwd, D); sky.quaternion.copy(cam.quaternion); sky.scale.set(hh * cam.aspect * 1.06, hh * 1.06, 1); sky.u.uK.value = dusk * .96; }
        // หน้าอยู่เหนือขอบสนามและใต้นาฬิกากับปุ่มหยุดเสมอ   ช่องแคบก็ย่อ จอแคบก็หุบแขนเข้ามา
        const bh = hh * 26 / D, wide = cam.aspect > 1 ? 1 : 0, ext = wide ? 2.62 : 1.62, up = 1 - 2 * 96 / innerHeight, fx = fwd.x, fz = fwd.z, fl = Math.hypot(fx, fz) || 1, edge = pos.set(fx / fl * w.R, .35, fz / fl * w.R).project(cam).y, rim = clamp(edge, -.2, up - .22), face = Math.min((up - rim) / 1.02, cam.aspect * .97 / ext, .62) * (many && f.id ? .55 : 1), y = Math.min(rim + face * .52, up - face * .5) + (many && f.id ? .2 : 0);
        body.visible = up - edge > .24 && w.map !== 'cat'; /* กล้องก้มจนไม่เหลือฟ้า (สี่คนจอนอน) หรือแมวยักษ์นั่งอยู่ตรงนั้น: เหลือฟ้าสองสีกับมือสองข้าง ไม่โผล่มาแค่เศษ */ body.position.copy(cam.position).addScaledVector(fwd, 26).addScaledVector(pos.setFromMatrixColumn(cam.matrixWorld, 1), bh * (y - (1 - dusk) * .7)); if (many && f.id) body.position.addScaledVector(pos.setFromMatrixColumn(cam.matrixWorld, 0), bh * cam.aspect * (f.id % 2 ? .55 : -.55)); body.quaternion.copy(cam.quaternion); body.scale.set(bh * face * 3, bh * face * 2, 1); const lift = g.s && g.t > GRAB ? clamp((g.t - GRAB) / 20, 0, 1) * clamp((UP + 4 - g.t) / 5, -1, 1) : 0; body.u.uA.value.set(lift * (g.hits.length || g.t >= UP ? 1 : -1), clamp(lift, 0, 1), wide); body.u.uK.value = dusk;
      }
      if (g.s) { const n = g.t, warn = clamp(n / GRAB, 0, 1), got = n > GRAB && n < UP && g.hits.length > 0, yaw = Math.atan2(cam.position.x - g.x, cam.position.z - g.z) + Math.PI, rise = u => HUGE * u * (2 - u), gone = clamp((UP + 26 - n) / 10, 0, 1);
        if (n < GRAB) { [[g.x, g.z, 0], [g.u, g.v, 1]].forEach(([x, z, own], j) => { const r = rings[j]; r.visible = true; r.position.set(x, .042 + (i * 2 + j) * .003, z); r.scale.setScalar(PALM * 1.12); r.u.uA.value.set(1 - warn, own, 0); r.u.uK.value = own ? .75 : 1; HANDS[j].E.set(clamp(n / 8, 0, 1), own ? 0 : .25 + .25 * Math.sin(time * 20), 1); put(HANDS[j], x, -.62 + ease(warn) * .56, z, yaw + (own ? .5 : 0), PALM / 1.18); }); }
        else { const u = clamp((n - GRAB) / 24, 0, 1), y = n < UP ? rise(u) : 0, own = !g.hits.length && n < UP; HANDS[0].E.set(gone, .2, n < UP ? 0 : 1); if (got) put(HANDS[0], g.x, y - .02, g.z, yaw, PALM / 1.18); else if (n >= UP) { let y = -1; for (const e of w.f) if (e !== f && !e.out && e.st === 'air' && Math.hypot(e.x - g.x, e.z - g.z) < PALM + .6) y = Math.max(y, (seen[e.id] || e).y); put(HANDS[0], g.x, n < UP + 12 && y > .2 ? y + .75 : .42, g.z, yaw, PALM / 1.05, Math.PI); } HANDS[1].E.set(gone, .1, 1); if (n < UP) put(HANDS[1], g.u, own && n < GRAB + 14 ? ease(clamp((n - GRAB) / 5, 0, 1)) * 1.1 - .06 : -.06 - u * .7, g.v, yaw + .5, PALM / 1.18); }
      }
    } };
  },
  photo: {
    atk: [1.3, { 0: 'atk', 10: 'atk', 26: 'atk' }, [5, 20, 36, 48]], skill: [3.4, { 0: 'skill' }, [14, 21, 30, 46]], stomp: [3, { 0: 'skill', 62: 'skill' }, [76, 84, 90, 104]], hold: [3, { 0: 'skill', 62: 'skill+hold', until: 116 }, [80, 96, 112, 122]], hop: [3, { 0: 'skill', 60: 'jump' }, [70, 84, 104, 116]], dash: [4.4, { 0: 'run', 22: 'run,atk' }, [29, 36, 42, 60]], rskill: [4.6, { 0: 'run', 14: 'run,skill' }, [22, 32, 40, 48]],
    jatk: [1.2, { 0: 'jump', 8: 'atk' }, [16, 21, 28, 40]], jskill: [2.6, { 0: 'jump', 14: 'skill' }, [22, 28, 34, 46]], gatk: [1.5, { 2: 'guard,atk' }, [6, 13, 19, 30], 'atk'], gskill: [1.5, { 2: 'guard,skill' }, [6, 16, 26, 36], 'atk'], ult: [3, { 0: 'ult' }, [20, 50, 84, 101]],
  },
};
