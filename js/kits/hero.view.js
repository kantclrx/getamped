// ภาพของเข็มขัดฮีโร่: หัวเข็มขัดเป็นโรงละครจิ๋วมีตากับหนวด (ท่านโฆษก) ม่านเขียวกำมะหยี่ หลอดไฟหน้าโรง และระเบิดกระดาษแข็งปักไม้โผล่หลังฉาก
import { SHADE, LIGHT } from '../look.js'; import { LOOK as NEW } from '../style.js'; import { Build } from '../rig.js'; import { SCENE, LOOK, HERO, ZONE } from './hero.js'; import { MOVES } from '../moves.js'; import { nearest } from '../sim.js';
const BULB = '#fff0b8', GREEN = '#0c8f68', DEEP = '#075a44', COPPER = '#e8853a', INK = '#1c1a17', SKIN = '#ffc9a0', TAU = 6.283;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a), ease = u => u * u * (3 - 2 * u);
const NO = { toArray() {} }; // เอฟเฟกต์สีเดียว ไม่ใช้สีรอง
const ACT = [], star = (w, f) => w.f.length > 2 && f.k.n > 0 && w.f[f.k.by] && !w.f[f.k.by].out ? w.f[f.k.by] : nearest(w, f), POSE = ['hero_s', 'hero_h'], TURN = ['hero_x', 'hero_r'];

/* ---------- ท่าทาง ---------- */
const stand = { h: [0, .76, 0], hr: [0, 0, 0], c: [-.16, 0, 0], n: [.02, 0, 0], R: [-.52, .84, .02], L: [.52, .84, .02], r: [-.27, .09, -.04], l: [.27, .09, .06], rp: 0, lp: 0, rs: 1, ls: 1 };
const crouch = { h: [0, .50, 0], hr: [.1, 0, 0], c: [.45, 0, 0], n: [.2, 0, 0], R: [.22, .98, .30], L: [-.22, 1.00, .34], r: [-.24, .09, -.08], l: [.24, .09, .10] };
// สามฉาก: คุกเข่าชี้ฟ้า / ยืนขาเดียวแหวกม่าน / ย่อกว้างกำหมัดไขว้ แล้วกางแขนรับระเบิด
const S1 = { h: [-.02, .50, .02], hr: [-.05, .35, .10], c: [-.12, .25, .12], n: [-.35, -.35, .1], R: [-.34, 2.02, .16], L: [.42, .72, -.24], r: [-.36, .10, -.40], l: [.30, .09, .34], rp: 1.1, rs: 1.25 };
const S2 = { h: [0, .82, 0], hr: [0, 0, -.10], c: [-.10, 0, -.12], n: [-.05, 0, .20], R: [-.66, 1.66, .08], L: [.70, 1.24, .12], r: [-.04, .56, .30], l: [.04, .09, 0], rp: .7, rs: 1.2, ls: 1.2 };
const S3 = { h: [.04, .46, 0], hr: [.05, -.25, 0], c: [.12, -.2, 0], n: [.05, .4, 0], R: [.24, 1.36, .40], L: [-.24, 1.30, .44], r: [-.58, .09, -.06], l: [.42, .09, .10], rs: 1.25, ls: 1.25 };
const BANG = { h: [0, .84, .05], hr: [-.12, 0, 0], c: [-.32, 0, 0], n: [-.22, 0, 0], R: [-.60, 1.88, -.06], L: [.60, 1.88, -.06], r: [-.32, .09, -.10], l: [.32, .09, .12], rs: 1.3, ls: 1.3 };
const COOL = { h: [0, .74, .02], hr: [0, -.25, 0], c: [-.06, -.2, 0], n: [.32, .5, 0], R: [-.62, 1.20, .02], L: [.18, 1.04, .30], r: [-.30, .09, -.14], l: [.24, .09, .18], rs: 1.2 };
const SWOOP = { h: [0, .90, 0], hr: [1.05, 0, 0], c: [-.15, 0, 0], n: [-.6, 0, 0], R: [-.80, 1.16, .34], L: [.80, 1.16, .34], r: [-.20, .92, -.62], l: [.20, .84, -.56], rp: 1.4, lp: 1.4, rs: 1.35, ls: 1.35 }, BOW = { h: [0, .70, -.14], hr: [.45, 0, 0], c: [.62, 0, 0], n: [-.15, 0, 0], R: [.12, .74, .44], L: [.72, 1.02, -.22], r: [-.24, .09, -.34], l: [.14, .09, .22], rp: .4, ls: 1.2 };
const flat = o => { const m = []; for (const [k, i] of [['h', 0], ['hr', 3], ['c', 6], ['n', 9], ['R', 12], ['L', 15], ['r', 18], ['l', 21], ['rr', 28]]) if (o[k]) m.push([i, o[k]]); if (o.rp !== undefined) m.push([24, [o.rp]]); if (o.lp !== undefined) m.push([25, [o.lp]]); return m; };
const mixTo = (out, m, u) => { for (const [i, v] of m) for (let j = 0; j < v.length; j++) out[i + j] += (v[j] - out[i + j]) * u; };
const F = { hero: flat({ ...stand }), hug: flat({ h: [0, .62, -.02], hr: [.1, 0, 0], c: [.38, 0, 0], n: [-.1, 0, 0], R: [-.20, .74, .20], L: [.20, .74, .20], r: [-.10, .09, .02], l: [.10, .09, .04] }), s1: flat(S1), s2: flat(S2), s3: flat(BANG) };
const over = (a, b, c, d) => [[5, a, 'out'], [8, b, 'in'], [13, c, 'io'], [17, d, 'out']]; // กระโดดข้าม: ย่อ ฟาด ม้วน ลง
const LANDED = { h: [0, .46, .06], hr: [.15, 0, 0], c: [.25, 0, 0], n: [-.2, 0, 0], R: [-.56, .92, -.30], L: [.34, .40, .36], r: [-.30, .09, -.34], l: [.26, .09, .32], rp: .8, rr: [0, 0, 0] };
const poses = {
  rest: { h: [0, .75, 0], hr: [0, -.22, 0], c: [-.10, -.1, 0], n: [.02, .28, 0], R: [-.12, 1.20, .38], L: [.48, .94, .16], r: [-.23, .09, -.14], l: [.22, .09, .20], rp: 0 },
  guard: { h: [0, .62, -.06], hr: [.02, -.25, 0], c: [.16, -.1, 0], n: [.12, .2, 0], R: [-.02, 1.40, .44], L: [.12, 1.18, .48], r: [-.25, .09, -.22], l: [.23, .09, .24] },
  stride(out, s, c, run) { if (run) { out.set([-.44, 1.02 + s * .2, .06 + s * .40, .44, 1.02 - s * .2, .06 - s * .40], 12); out[6] = -.02; } else out.set([-.34, .98, .10 + s * .18, .34, .98, .10 - s * .18], 12); }, // วิ่งยืดอก แขนแกว่งเกินจริง
  adjust(out, f, t, time) {
    const k = f.k;
    if (k.d > 0 && ['idle', 'walk', 'run'].includes(f.st)) { mixTo(out, F.hug, 1); const j = Math.abs(Math.sin(f.st === 'idle' ? time * 3 : f.gait * 1.6)); out[1] += j * .05; out[19] += j * .07; out[22] += (1 - j) * .05; return; } // หนีบขาดึงกางเกงไว้ เดินเตาะแตะ
    if (f.st === 'idle') {
      if (k.h) { mixTo(out, F.hero, ease(clamp(t / 8, 0, 1))); out[1] += Math.sin(time * 3) * .012; out[6] -= Math.sin(time * 3) * .03; }
      else if (t % 340 > 190 && t % 340 < 300) { const v = t % 340 - 190, u = Math.min(1, v / 10, (110 - v) / 10), p = Math.floor(v / 37) % 2 ? F.s2 : F.s1; mixTo(out, p, u * .9); out[1] += Math.sin(time * 9) * .01; } // ซ้อมโพสคนเดียว
    }
    if (f.st === 'win') { const v = t % 120; mixTo(out, v < 40 ? F.s1 : v < 80 ? F.s2 : F.s3, ease(clamp((v % 40) / 8, 0, 1))); out[19] = Math.max(.09, out[19]); }
  },
  kneel: { hero_j: { h: [0, .22, .10], hr: [1.35, 0, 0], c: [.05, 0, 0], n: [-.7, 0, 0], R: [-.62, .20, .62], L: [.62, .20, .62], r: [-.22, .22, -.62], l: [.22, .22, -.62], rp: 1.5, lp: 1.5 }, hero_jh: LANDED, hero_v: { h: [0, .50, 0], hr: [.1, 0, 0], c: [.3, 0, 0], n: [-.2, 0, 0], R: [-.55, 1.0, -.1], L: [.55, 1.0, -.1], r: [-.26, .09, -.2], l: [.26, .09, .2] } },
  side: { hero_2: 'L', hero_3: 'F', hero_j: 'W', hero_a2: 'F', hero_e: 'F', hero_jh: 'F' },
  moves: {
    hero_1: [[3, { h: [0, .70, -.04], hr: [0, -.6, 0], c: [.02, -.55, 0], n: [0, 1.0, 0], R: [-.58, 1.24, -.10], L: [.30, 1.26, .34] }, 'out'], [5, { h: [0, .68, .14], hr: [.06, .4, 0], c: [.10, .4, 0], n: [-.05, -.7, 0], R: [-.06, 1.34, .90], L: [.44, 1.04, -.16], r: [-.19, .09, -.28], l: [.19, .09, .32], rp: .5, rs: 1.3 }, 'in'], [10, { h: [0, .68, .13], hr: [.06, .5, 0], c: [.10, .5, 0], n: [-.05, -.9, 0], R: [.10, 1.32, .78], L: [.44, 1.04, -.16], r: [-.19, .09, -.28], l: [.19, .09, .32], rp: .5 }, 'out']],
    hero_2: [[3, { h: [0, .66, .02], hr: [0, .6, 0], c: [.05, .6, 0], n: [0, -1.0, 0], R: [-.40, 1.06, .10], L: [.60, 1.30, -.02] }, 'out'], [6, { h: [0, .66, .20], hr: [.08, -.7, 0], c: [.10, -.7, 0], n: [-.05, 1.2, 0], R: [-.48, 1.00, -.20], L: [.16, 1.40, .58], r: [-.19, .09, -.34], l: [.19, .09, .38], rp: .6, ls: 1.3 }, 'in'], [12, { h: [0, .66, .18], hr: [.08, -1.0, 0], c: [.10, -.9, 0], n: [-.05, 1.6, 0], R: [-.48, 1.00, -.20], L: [-.14, 1.38, .52], r: [-.19, .09, -.34], l: [.19, .09, .38], rp: .6 }, 'out']],
    hero_3: [[5, { h: [0, .70, -.10], hr: [.1, .3, 0], c: [.3, .2, 0], n: [-.1, -.3, 0], R: [-.40, 1.10, .22], L: [.38, 1.16, .30], r: [-.08, .62, .24], l: [.12, .09, -.06], rp: .4 }, 'out'], [9, { h: [0, .76, .12], hr: [-.45, .1, 0], c: [-.1, 0, 0], n: [.4, 0, 0], R: [-.58, 1.30, -.24], L: [.56, 1.22, -.10], r: [-.02, 1.02, 1.06], l: [.10, .09, -.12], rp: -1.2, rs: 1.2 }, 'in'], [18, { h: [0, .74, .08], hr: [-.40, .1, 0], c: [-.05, 0, 0], n: [.35, 0, 0], R: [-.60, 1.36, -.20], L: [.58, 1.28, -.08], r: [-.03, .92, .96], l: [.10, .09, -.12], rp: -1.1 }, 'out']],
    hero_s: [[8, crouch, 'out'], [14, S1, 'out'], [21, { ...S1, h: [-.02, .47, .02] }, 'io'], [23, BANG, 'in'], [38, { ...BANG, h: [0, .80, .04] }, 'io']],
    hero_h: [[10, S1, 'out'], [23, { ...S1, h: [-.02, .47, .02] }, 'io'], [29, S2, 'out'], [43, { ...S2, h: [0, .84, 0] }, 'io'], [50, S3, 'out'], [65, { ...S3, h: [.04, .42, 0] }, 'io'], [68, BANG, 'in'], [84, { ...BANG, h: [0, .80, .04] }, 'io']],
    hero_p: [[6, { h: [0, .42, 0], hr: [.5, 0, 0], c: [.7, 0, 0], n: [-.3, 0, 0], R: [-.24, .26, .24], L: [.24, .26, .24], r: [-.13, .09, 0], l: [.13, .09, .04] }, 'out'], [16, { h: [0, .92, 0], hr: [-.1, 0, 0], c: [-.2, 0, 0], n: [.3, 0, 0], R: [-.24, .98, .16], L: [.24, .98, .16], r: [-.14, .18, 0], l: [.14, .18, .04], rp: .7, lp: .7 }, 'in'], [24, { h: [0, .78, 0], R: [-.24, .84, .16], L: [.24, .84, .16], r: [-.18, .09, 0], l: [.18, .09, .06], rp: 0, lp: 0 }, 'out']],
    // บินที่ยังบินไม่ได้: พุ่งหัวนำแขนเหยียด แล้วเอาพุงลงพื้น
    hero_d: [[6, { ...crouch, R: [-.44, .74, -.42], L: [.44, .74, -.42], c: [.6, 0, 0], n: [-.4, 0, 0] }, 'out'], [10, { h: [0, .84, .10], hr: [1.30, 0, 0], c: [-.10, 0, 0], n: [-.85, 0, 0], R: [-.12, .98, 1.10], L: [.46, .86, -.02], r: [-.12, .86, -.86], l: [.14, .72, -.80], rp: 1.5, lp: 1.5, rs: 1.4 }, 'in'], [19, { h: [0, .66, .12], hr: [1.38, 0, 0], c: [-.10, 0, 0], n: [-.85, 0, 0], R: [-.12, .84, 1.12], L: [.48, .74, 0], r: [-.12, .74, -.84], l: [.14, .60, -.78], rp: 1.5, lp: 1.5, rs: 1.3 }, 'io'], [26, { h: [0, .22, .10], hr: [1.45, 0, 0], c: [.05, 0, 0], n: [-.6, 0, 0], R: [-.40, .16, .86], L: [.46, .16, .72], r: [-.20, .20, -.70], l: [.20, .20, -.66], rp: 1.5, lp: 1.5 }, 'in'], [38, { h: [0, .26, .06], hr: [1.1, 0, 0], c: [.2, 0, 0], n: [-.6, 0, 0], R: [-.34, .14, .52], L: [.34, .14, .52], r: [-.18, .12, -.52], l: [.18, .12, -.40], rp: 1.2, lp: 1.2 }, 'io']],
    hero_j: [[8, { h: [0, .92, 0], hr: [-.3, 0, 0], c: [-.35, 0, 0], n: [.1, 0, 0], R: [-.72, 1.66, -.10], L: [.72, 1.66, -.10], r: [-.26, .50, -.30], l: [.26, .50, -.30], rp: 1.0, lp: 1.0 }, 'out'], [12, { h: [0, .80, 0], hr: [1.35, 0, 0], c: [-.15, 0, 0], n: [-.8, 0, 0], R: [-.74, .86, .30], L: [.74, .86, .30], r: [-.42, .84, -.66], l: [.42, .84, -.66], rp: 1.5, lp: 1.5 }, 'in']],
    // ไถลเข่าผ่านขาเขา แล้วหยุดโพสหันหลังให้
    hero_r: [[5, { h: [0, .52, .02], hr: [-.2, 0, 0], c: [.2, 0, 0], n: [.1, 0, 0], R: [-.46, .96, -.20], L: [.46, .96, -.20], r: [-.20, .12, .30], l: [.20, .12, .10] }, 'out'], [9, { h: [0, .30, -.04], hr: [-.62, 0, 0], c: [-.15, 0, 0], n: [.5, 0, 0], R: [-.60, .92, -.38], L: [.60, .92, -.38], r: [-.24, .09, .46], l: [.24, .09, .40], rp: -.1, lp: -.1 }, 'out'], [18, { h: [0, .30, -.04], hr: [-.66, 0, 0], c: [-.15, 0, 0], n: [.5, 0, 0], R: [-.66, 1.02, -.36], L: [.66, 1.02, -.36], r: [-.24, .09, .46], l: [.24, .09, .40] }, 'io'], [24, { ...S1, R: [-.60, 1.80, .10], L: [.60, 1.80, .10], n: [-.2, 0, 0], hr: [-.05, 0, 0], c: [-.2, 0, 0], ls: 1.2 }, 'in'], [42, { ...S1, R: [-.58, 1.76, .10], L: [.58, 1.76, .10], n: [-.2, 0, 0], hr: [-.05, 0, 0], c: [-.2, 0, 0] }, 'io']],
// มุกซ้ำ: ไถลแล้วเข่าฝืด หน้าคว่ำ
    hero_r2: [[5, { h: [0, .52, .02], hr: [-.2, 0, 0], c: [.2, 0, 0], n: [.1, 0, 0], R: [-.46, .96, -.20], L: [.46, .96, -.20], r: [-.20, .12, .30], l: [.20, .12, .10] }, 'out'], [16, { h: [0, .30, -.04], hr: [-.5, 0, 0], c: [-.05, 0, 0], n: [.5, 0, 0], R: [-.72, 1.10, .10], L: [.72, .86, .20], r: [-.24, .09, .46], l: [.24, .09, .40] }, 'io'], [24, { h: [0, .30, .08], hr: [1.3, 0, 0], c: [.1, 0, 0], n: [-.5, 0, 0], R: [-.56, .16, .72], L: [.56, .16, .72], r: [-.18, .50, -.62], l: [.18, .20, -.60], rp: 1.6, lp: 1.4 }, 'in'], [50, { h: [0, .22, .08], hr: [1.45, 0, 0], c: [.05, 0, 0], n: [-.4, 0, 0], R: [-.60, .14, .70], L: [.60, .14, .70], r: [-.18, .20, -.66], l: [.18, .20, -.64], rp: 1.5, lp: 1.5 }, 'io']],
    hero_v: [[8, { h: [0, .92, 0], hr: [.2, 0, 0], c: [.5, 0, 0], n: [.2, 0, 0], R: [.16, 1.20, .34], L: [-.16, 1.16, .38], r: [-.16, .66, .16], l: [.16, .62, .06], rp: .6, lp: .6 }, 'out'], [14, { h: [0, .92, 0], hr: [-.1, 0, 0], c: [-.35, 0, 0], n: [-.2, 0, 0], R: [-.70, 1.70, -.10], L: [.70, 1.70, -.10], r: [-.50, .42, -.16], l: [.50, .42, -.16], rp: .9, lp: .9, rs: 1.3, ls: 1.3 }, 'in'], [26, { h: [0, .90, 0], hr: [.35, 0, 0], c: [-.2, 0, 0], n: [-.3, 0, 0], R: [-.68, 1.44, -.24], L: [.68, 1.44, -.24], r: [-.24, .46, -.46], l: [.24, .56, -.36], rp: 1.2, lp: 1.2 }, 'out']],
    hero_g: [[3, { h: [0, .64, -.04], hr: [0, -.5, 0], c: [.05, -.4, 0], n: [.05, .8, 0], R: [.08, 1.52, .42], L: [.30, .98, .40], r: [-.22, .09, -.20], l: [.20, .09, .22] }, 'out'], [14, { h: [0, .63, -.05], hr: [0, -.55, 0], c: [.05, -.45, 0], n: [.05, .9, 0], R: [.10, 1.54, .42], L: [.30, .98, .40], r: [-.22, .09, -.20], l: [.20, .09, .22] }, 'io'], [30, { h: [0, .60, .02], c: [.3, 0, 0], n: [.2, 0, 0], R: [-.26, .92, .30], L: [.28, .92, .22] }, 'io']],
    hero_g2: [[4, { h: [0, .60, 0], hr: [0, -1.0, 0], c: [.2, -.5, 0], n: [0, 1.0, 0], R: [.2, 1.2, .3], L: [.4, 1.3, .2] }, 'out'], [8, { h: [.14, .72, .16], hr: [.1, 1.6, .25], c: [.2, .6, .2], n: [-.1, -1.2, 0], R: [-.40, 1.50, .24], L: [.52, 1.46, -.10], r: [-.14, .24, .20], l: [.12, .20, -.24], rp: .8 }, 'in'], [16, { h: [0, .62, .02], hr: [0, 6.283, 0], c: [.05, .2, 0], n: [.1, -.3, 0], R: [-.60, 1.30, .02], L: [.58, 1.02, .04], r: [-.28, .09, -.14], l: [.26, .09, .16], rp: 0 }, 'out'], [26, { h: [0, .70, .02], hr: [0, 6.283, 0], c: [-.08, 0, 0], n: [.1, .3, 0], R: [-.58, 1.26, .02], L: [.30, .88, .14], r: [-.28, .09, -.14], l: [.26, .09, .16] }, 'io']],
    hero_k: [[5, { ...stand, h: [0, .74, -.02], c: [-.22, 0, 0], n: [.12, 0, 0], R: [.16, 1.22, .34], L: [-.16, 1.14, .38], r: [-.30, .09, 0], l: [.30, .09, .04] }, 'out'], [16, { ...stand, h: [0, .76, -.02], c: [-.28, 0, 0], n: [.16, 0, 0], R: [.16, 1.24, .34], L: [-.16, 1.16, .38], r: [-.30, .09, 0], l: [.30, .09, .04] }, 'io'], [32, { ...stand, h: [0, .68, 0], c: [.1, 0, 0], n: [.1, 0, 0] }, 'io']],
    hero_k2: [[5, { h: [0, .62, -.18], hr: [.1, 0, 0], c: [.35, 0, 0], n: [-.2, 0, 0], R: [-.44, 1.02, -.22], L: [.44, 1.02, -.22], r: [-.26, .09, -.34], l: [.24, .09, .18] }, 'out'], [10, { h: [0, .78, .34], hr: [-.25, 0, 0], c: [-.45, 0, 0], n: [-.1, 0, 0], R: [-.62, 1.10, -.36], L: [.62, 1.10, -.36], r: [-.24, .14, -.36], l: [.24, .09, .46], rp: .9 }, 'in'], [22, { h: [0, .76, .30], hr: [-.22, 0, 0], c: [-.40, 0, 0], n: [-.05, 0, 0], R: [-.60, 1.06, -.32], L: [.60, 1.06, -.32], r: [-.24, .14, -.36], l: [.24, .09, .46], rp: .9 }, 'io']],
    // ร่างฮีโร่
    hero_a1: over({ ...crouch, R: [-.50, 1.2, -.3], L: [.36, 1.1, .3] }, { h: [0, .80, .10], hr: [.5, .3, 0], c: [.4, .3, 0], n: [-.4, -.4, 0], R: [-.02, .78, .82], L: [.56, 1.44, -.20], r: [-.16, .66, -.50], l: [.18, .74, -.06], rp: 1.2, lp: .8, rs: 1.4 }, { h: [0, .84, 0], hr: [1.0, .6, 0], c: [.5, 0, 0], n: [-.3, 0, 0], R: [-.40, .70, .36], L: [.54, 1.0, .10], r: [-.24, .96, -.52], l: [.22, .98, -.36], rp: 1.4, lp: 1.4 }, LANDED),
    hero_a2: over({ ...crouch, R: [-.40, 1.0, .3], L: [.50, 1.2, -.2] }, { h: [0, .84, .06], hr: [-.7, 0, 0], c: [-.2, 0, 0], n: [.3, 0, 0], R: [-.60, 1.2, -.24], L: [.60, 1.2, -.24], r: [-.06, 1.24, .70], l: [.18, .60, .10], rp: -.6, rs: 1.2 }, { h: [0, .84, 0], hr: [.2, 0, 0], c: [.6, 0, 0], n: [.4, 0, 0], R: [-.26, .74, .34], L: [.26, .74, .34], r: [-.14, .62, .22], l: [.14, .62, .22], rr: [3.4, 0, 0] }, { ...LANDED, rr: [6.283, 0, 0], R: [-.34, .40, .36], L: [.56, .92, -.30] }),
    hero_a3: [[6, { ...crouch, h: [0, .44, -.06], R: [-.56, 1.0, -.4], L: [.56, 1.0, -.4] }, 'out'], [9, { h: [0, .86, .10], hr: [.2, 0, 0], c: [.5, 0, 0], n: [-.3, 0, 0], R: [-.08, 1.02, .84], L: [.08, 1.02, .84], r: [-.20, .60, -.44], l: [.20, .60, -.44], rp: 1.3, lp: 1.3, rs: 1.5, ls: 1.5 }, 'in'], [14, { h: [0, .84, 0], hr: [1.3, 1.6, 0], c: [.2, 0, 0], n: [-.4, 0, 0], R: [-.66, 1.0, .1], L: [.66, 1.0, .1], r: [-.26, .92, -.5], l: [.26, .92, -.5], rp: 1.4, lp: 1.4 }, 'io'], [19, { ...LANDED, h: [0, .42, .04], R: [-.30, .30, .34], L: [.62, 1.30, -.30] }, 'out'], [32, { ...stand, h: [0, .66, 0] }, 'io']],
    hero_e: [[7, { ...crouch, h: [0, .46, -.10], R: [-.52, 1.1, -.2], L: [.44, 1.1, .3] }, 'out'], [12, { h: [0, .92, .04], hr: [-.75, .35, 0], c: [.05, .2, 0], n: [.55, -.5, 0], R: [-.54, 1.28, -.34], L: [.36, 1.36, .10], r: [-.02, .98, 1.02], l: [.16, .72, -.12], rp: -.3, lp: 1.2, rs: 1.2 }, 'in'], [20, { h: [0, .90, .04], hr: [-.70, .35, 0], c: [.05, .2, 0], n: [.5, -.5, 0], R: [-.58, 1.36, -.30], L: [.38, 1.40, .06], r: [-.02, .92, 1.00], l: [.16, .70, -.10], rp: -.3, lp: 1.2 }, 'io'], [24, LANDED, 'out'], [38, { ...stand, h: [0, .70, 0] }, 'io']],
    hero_jh: [[8, { h: [0, .92, 0], hr: [-.2, 0, 0], c: [-.2, 0, 0], n: [.4, 0, 0], R: [-.62, 1.5, -.1], L: [.62, 1.5, -.1], r: [-.05, 1.34, .50], l: [.16, .60, -.2], rp: -.2, lp: .9 }, 'out'], [12, { h: [0, .92, 0], hr: [.1, 0, 0], c: [.35, 0, 0], n: [.1, 0, 0], R: [-.66, 1.48, -.34], L: [.66, 1.48, -.34], r: [-.04, .22, .30], l: [.16, .84, -.30], rp: -.5, lp: 1.3 }, 'in']],
    hero_x: [[8, { ...crouch, h: [0, .62, 0], R: [.18, 1.24, .34], L: [.30, .92, .24] }, 'out'], [19, { ...COOL, R: [.16, 1.30, .36], h: [0, .72, .02] }, 'io'], [21, COOL, 'in'], [38, { ...COOL, h: [0, .75, .02] }, 'io']],
// ปิดม่าน: ลอยกางผ้าคลุมทับหัวเขา ลงอีกฝั่ง แล้วโค้งคำนับคนดูทั้งที่ข้างหลังกำลังระเบิด
    hero_u: [[10, crouch, 'out'], [28, { ...S3, h: [.04, .42, 0] }, 'io'], [34, { h: [0, .92, 0], hr: [-.1, 0, 0], c: [-.25, 0, 0], n: [-.1, 0, 0], R: [-.86, 1.56, -.06], L: [.86, 1.56, -.06], r: [-.10, .30, -.16], l: [.10, .40, .02], rp: 1.2, lp: 1.0, rs: 1.3, ls: 1.3 }, 'in'], [46, { h: [0, .92, 0], hr: [.1, 0, 0], c: [-.1, 0, 0], n: [.2, 0, 0], R: [-.88, 1.62, -.16], L: [.88, 1.62, -.16], r: [-.10, .36, -.20], l: [.10, .46, -.04], rp: 1.2, lp: 1.0, rs: 1.3, ls: 1.3 }, 'io'], [50, SWOOP, 'in'], [57, { ...SWOOP, R: [-.30, 1.00, .80], L: [.30, 1.00, .80] }, 'io'], [63, LANDED, 'out'], [72, BOW, 'io'], [88, { ...BOW, h: [0, .67, -.14], c: [.70, 0, 0] }, 'io'], [92, BANG, 'in'], [112, { ...BANG, h: [0, .80, .04] }, 'io']],
  },
};

/* ---------- รูปวาดเอฟเฟกต์ ---------- */
const particles = {
  // ระเบิดกระดาษแข็ง: เมฆแฉกสามชั้น มีลายพิมพ์ไม่ตรงแผ่น และไม้เสียบข้างล่าง   s เกิน 1 = ลูกจริงไม่มีไม้
  hero_boom: `float re = step(1., s), sd = fract(s), n = 11., w = abs(fract(an / 6.28318 * n + sd) - .5) * 2., pop = t < .16 ? t / .16 * 1.12 : mix(1.12, 1., min(1., (t - .16) * 8.)), rr = r / pop; float R = .92 - .30 * pow(w, 1.4), d = rr - R, d2 = rr - R * .70, d3 = rr - R * .40; float a1 = sm(d); c = d > -.055 ? vec3(.11, .10, .09) : d2 > 0. ? vA : d3 > 0. ? vB : vec3(1., .97, .86); if (d2 > 0. && d < -.055 && step(.5, fract((p.x + p.y) * 7.)) > .5) c *= .90; float st = max(abs(p.x) - .045, abs(p.y + .78) - .24); if (re < .5 && st < 0. && a1 < .5) { a1 = 1.; c = st > -.02 ? vec3(.11, .10, .09) : vec3(.80, .55, .32); } a = a1; float br = smoothstep(.62, 1., t); if (re > .5) { if (noise(p * 3.4 + sd * 9.) < br * 1.25) a = 0.; } else a *= step(t, .94);`,
  // หลอดไฟหน้าโรงเรียงเป็นวง วิ่งไล่กัน
  hero_ring: `float n = 18., f = fract(an / 6.28318 * n) - .5, i = floor(an / 6.28318 * n), R = mix(.40, .86, sqrt(t)); vec2 q2 = vec2(f * 6.28318 * R / n, r - R); float d = length(q2) - .075 * (1. - t * .55); a = sm(d); c = d > -.022 ? vec3(.11, .10, .09) : mod(i + floor(t * 14.), 2.) < .5 ? vA : vB;`,
  // แสงไฟฉากพุ่งเป็นลายพัด
  hero_rays: `float w = abs(fract(an / 6.28318 * 9. + s) - .5) * 2.; a = step(w, .52) * smoothstep(1., .3, r) * step(.16 + t * .5, r) * (1. - t); c = vA;`,
  // กระดาษโปรย
  hero_bit: `vec2 q2 = abs(p); float d = max(q2.x - .62, q2.y - .40); a = sm(d); c = d > -.15 ? vec3(.11, .10, .09) : vA; if (t > .85) a *= 1. - (t - .85) * 6.;`,
  hero_spark: `float w = abs(fract(an / 6.28318 * 4. + s) - .5) * 2., R = mix(.95, .22, sqrt(w)) * (1. - t * .6); a = sm(r - R); c = r < R * .55 ? vec3(1., .98, .9) : vA;`,
};

/* ---------- เสียง: โฆษกปากแตรกับเครื่องเป่า ---------- */
const mouth = (s, notes, v = .16) => { if (!s.ready()) return; let at = 0; for (const [f, l] of notes) { s.tone(f * .82, f, l, v, { type: 'sawtooth', dirty: false, a: .03, at, wet: .15 }); s.tone(f * 1.64, f * 2.4, l * .8, v * .45, { type: 'square', dirty: false, a: .04, at }); at += l * .86; } };
const brass = (s, n, v = .14) => { if (!s.ready()) return; for (const f of [[262, 330], [330, 392], [392, 494, 659, 784]][clamp(n, 1, 3) - 1]) for (const [k, g] of [[1, 1], [2, .4]]) s.tone(f * k * .97, f * k, n > 2 ? .55 : .22, v * g, { type: 'sawtooth', dirty: false, a: .015, wet: .25 }); };
const bang = (s, v = .6) => { if (!s.ready()) return; s.tone(130, 38, .34 + v * .2, v, { type: 'triangle' }); s.noise(1400, 180, .26 + v * .2, v * .9, { q: .5 }); s.noise(3400, 900, .07, v * .6); };
const pop = s => { if (s.ready()) { s.tone(620, 900, .05, .16, { dirty: false }); s.noise(2400, 3600, .10, .12, { at: .03, q: 2 }); } };

let tint = null; const paint = V => tint ||= Object.fromEntries(Object.entries({ b: BULB, g: GREEN, d: DEEP, o: COPPER, i: INK }).map(([n, c]) => [n, new V.T.Color(c)]));
const vec = (V, x, y, z) => new V.T.Vector3(x, y, z), say = (V, id, y, text, good) => { const f = V.w.f[id]; V.acts[id].talk = 1; V.tag({ x: f.x, y: f.y + y, z: f.z }, text, good ? (id ? 0 : 1) : (id ? 1 : 0)); };
const bits = (V, x, y, z, n, sp = 1) => { const c = paint(V); for (let i = 0; i < n * V.fx.q; i++) { const s = rnd(.09, .16); V.fx.add({ k: 'hero_bit', cb: NO, p: vec(V, x, y, z), v: vec(V, rnd(-3.2, 3.2) * sp, rnd(2, 5.4) * sp, rnd(-3.2, 3.2) * sp), g: 7, drag: 1.6, w: s, h: s, w1: s, h1: s, life: rnd(.6, 1.1), rot: rnd(0, 6), dr: rnd(-9, 9), ca: [c.b, c.g, c.o][i % 3], z: 5 }); } };
const ring = (V, x, y, z, S, life, o = {}) => { const c = paint(V); V.fx.add({ k: 'hero_ring', p: vec(V, x, y, z), mode: 'ground', w: S, h: S, w1: S, h1: S, life, ca: c.b, cb: c.o, z: 1, ...o }); };
// ระเบิดโผล่หลังฉาก: ลูกเล็กเป็นกระดาษแข็งปักไม้ ลูกใหญ่ของจริง
const boom = (V, x, z, S, real, y) => { const c = paint(V); const B = V.fx.style ? S * .82 : S; V.fx.add({ k: 'hero_boom', p: vec(V, x, y ?? B * .42, z), w: B * .7, h: B * .7, w1: B, h1: B, life: V.fx.style ? .4 : real ? .62 : .5, rot: real ? rnd(-.3, .3) : rnd(-.12, .12), ca: c.o, cb: c.b, z: 0, pull: -.9, s: (real ? .1 : 0) + rnd(.005, .095) }); ring(V, x, .05, z, S * 1.15, .4); V.fx.dust(x, z, real ? 12 : 5, real ? 6 : 3, real ? .34 : .2); };

/* ---------- หัวเข็มขัดท่านโฆษก ---------- */
function buckle(b, T, bone) {
  const box = new T.BoxGeometry(1, 1, 1), ball = new T.SphereGeometry(1, 12, 9), put = (g, c, at, scale, rot = [0, 0, 0]) => b.add(g, c, { bone, at, scale, rot }), tube = (p, r, c) => b.add(new T.TubeGeometry(new T.CatmullRomCurve3(p.map(v => new T.Vector3(...v))), 10, r, 7), c, { bone });
  put(box, COPPER, [0, 0, 0], [.310, .200, .070]); put(box, INK, [0, .004, .030], [.262, .150, .026]); put(new T.CylinderGeometry(1, 1, 1, 16, 1, false, 0, Math.PI), COPPER, [0, .098, 0], [.120, .070, .062], [Math.PI / 2, Math.PI / 2, 0]);
  for (const s of [-1, 1]) { put(ball, GREEN, [s * .108, -.004, .044], [.030, .074, .020]); put(ball, '#ffffff', [s * .042, .034, .046], [.037, .042, .020]); put(ball, INK, [s * .036, .030, .062], [.016, .021, .010]); tube([[0, -.024, .062], [s * .050, -.046, .066], [s * .096, -.030, .060], [s * .128, .012, .056]], .017, BULB); }
  put(ball, GREEN, [0, .076, .046], [.120, .020, .018]); for (const x of [-.13, -.065, 0, .065, .13]) put(ball, BULB, [x, -.100, .034], [.017, .017, .017]); put(ball, BULB, [0, .176, .020], [.024, .024, .024]);
}

export default {
  id: 'hero', colors: [BULB, GREEN, COPPER], dark: DEEP, portrait: .12, poses, particles, reach: .12, trail: { width: NEW ? .085 : .15, kind: 1 },
  gear(b, { T }) {
    const tube = new T.CylinderGeometry(1, 1, 1, 22), ball = new T.SphereGeometry(1, 10, 8); b.add(tube, GREEN, { at: [0, .040, 0], scale: [.222, .100, .186] }); for (const y of [-.012, .092]) b.add(tube, COPPER, { at: [0, y, 0], scale: [.227, .016, .190] });
    for (let i = 0; i < 9; i++) { const a = .75 + i / 8 * (TAU - 1.5); b.add(ball, BULB, { at: [Math.sin(a) * .222, .040, Math.cos(a) * .188], scale: [.022, .022, .022] }); } buckle(b, T, 15);
    for (const n of [5, 8]) { b.add(tube, GREEN, { bone: n, at: [0, -.075, 0], scale: [.118, .060, .118] }); b.add(tube, COPPER, { bone: n, at: [0, -.045, 0], scale: [.123, .014, .123] }); }
  },
  // หัวเข็มขัดขยับปากเอง: พูดแล้วเด้ง กางเกงหลุดก็ห้อยต่องแต่ง
  weapon(a, { T, M, k, dt }) {
    a.talk = Math.max(0, (a.talk || 0) - (dt || 0) * 1.6); const q = a.hb ||= new T.Matrix4(), e = a.he ||= new T.Euler(), v = a.talk > 0 ? Math.sin(a.time * 34) * a.talk : 0, off = k?.d > 0;
    M[15].copy(a.hip).multiply(q.makeRotationFromEuler(e.set(off ? .7 : -.06, 0, off ? Math.sin(a.time * 7) * .5 : v * .10))).scale(a.hs ||= new T.Vector3()); M[15].copy(a.hip).multiply(q.compose(a.hp ||= new T.Vector3(), (a.hq ||= new T.Quaternion()).setFromEuler(e), a.hs)); M[16].makeScale(0, 0, 0);
    a.hp.set(0, off ? -.10 : .040 + v * .012, .205); a.hs.set(1 + v * .10, 1 + Math.abs(v) * .22, 1);
  },
  hitFx(fx, e, { p, d, S, lv, q }) {
    const [w, g, o] = this.tint, up = p.clone(); up.y += .08;
    fx.add({ k: 'hero_ring', p: up, w: S * .9, h: S * .9, w1: S * 1.25, h1: S * 1.25, life: .20 + lv * .06, ca: w, cb: o, z: 0, pull: -.7 }); fx.add({ k: 'hero_rays', cb: NO, p: up, w: S * .8, h: S * .8, w1: S * 1.6, h1: S * 1.6, life: .16 + lv * .04, rot: rnd(0, 6), s: rnd(0, 1), ca: w, z: 0, pull: -.8 });
    fx.add({ k: 'hero_spark', cb: NO, p: up, w: S * .5, h: S * .5, w1: S * .34, h1: S * .34, life: .10 + lv * .03, rot: rnd(0, 6), s: rnd(0, 1), ca: o, z: 9, pull: .4 });
    for (let i = 0; i < (2 + lv * 3) * q; i++) { const s = rnd(.08, .14), v = p.clone().set(d.x * rnd(1, 5) + rnd(-2, 2), rnd(1.5, 4.5), d.z * rnd(1, 5) + rnd(-2, 2)); fx.add({ k: 'hero_bit', cb: NO, p, v, g: 8, drag: 1.6, w: s, h: s, w1: s, h1: s, life: rnd(.4, .7), rot: rnd(0, 6), dr: rnd(-9, 9), ca: [w, g, o][i % 3], z: 5 }); }
  },
  ev: {
    scene(V, e) { brass(V.snd, e.n); mouth(V.snd, [[210 + e.n * 40, .10], [260 + e.n * 50, .14]], .10); say(V, e.id, 1.9, ['', 'ฉากหนึ่ง!', 'ฉากสอง!', 'ฉากสาม เปิดม่าน!!'][e.n], 1); bits(V, e.x, 1.6, e.z, 4); },
    boom(V, e) { bang(V.snd, e.big ? .9 : .45); boom(V, e.x, e.z, e.r * (e.big ? 1.45 : 1.7), e.big); V.shake(e.big ? .7 : .25); if (e.big) V.lines(.6, 2); },
    change(V, e) { V.hitAt.set(e.x, 1.1, e.z); V.flash([[-1, 55], [1, 45]]); V.lines(1.1, 2); brass(V.snd, 3, .2); mouth(V.snd, [[196, .12], [262, .12], [392, .4]], .16); bits(V, e.x, 1.2, e.z, 16, 1.2); ring(V, e.x, .05, e.z, 3.4, .55); V.buzz([0, 40, 40, 90]); V.acts[e.id].flash = 1; V.acts[e.id].talk = 1; },
    over(V, e) { mouth(V.snd, [[262, .14], [220, .14], [165, .3]], .12); say(V, e.id, 1.8, 'หมดเวลาถ่าย', 0); V.fx.dust(e.x, e.z, 8, 3, .24); bits(V, e.x, 1, e.z, 6, .6); },
    cut(V, e) { const s = V.snd; mouth(s, [[330, .08], [150, .34]], .2); if (s.ready()) { s.noise(3000, 1500, .03, .7); s.tone(900, 180, .35, .16, { type: 'triangle', dirty: false, at: .08 }); } say(V, e.id, 1.9, 'คัต! ถ่ายใหม่หมด!', 0); bits(V, e.x, 1, e.z, 8); V.shake(.3); },
    up(V, e) { const s = V.snd; if (s.ready()) s.tone(300, 900, .12, .18, { dirty: false }); V.acts[e.id].talk = .5; },
    alone(V, e) { mouth(V.snd, [[220, .16], [180, .3]], .1); say(V, e.id, 1.8, 'ไม่มีคนดูเลย...', 0); },
    plant(V, e) { pop(V.snd); say(V, e.id, 1.9, ['', 'ติดพลุ!', 'สองดอก!', 'ครบชุด!'][e.n], 1); const c = paint(V); for (let i = 0; i < 5; i++) V.fx.add({ k: 'hero_spark', cb: NO, p: vec(V, e.x, 1.1, e.z), v: vec(V, rnd(-2, 2), rnd(0, 3), rnd(-2, 2)), g: 5, w: .16, h: .16, w1: .05, h1: .05, life: .35, ca: c.o, s: rnd(0, 1), z: 6 }); },
    pop(V, e) { bang(V.snd, .35 + e.n * .2); V.hitAt.set(e.x, 1, e.z); boom(V, e.x, e.z, 1.7 + e.n * .75, e.n > 1); bits(V, e.x, 1, e.z, 4 + e.n * 4); say(V, e.id, 1.9, ['', 'ตูม!', 'ตูมมม!', 'อย่าหันไปมอง!'][e.n], 1); if (e.n > 2) { V.lines(.8, 2); V.shake(.7); } },
    end(V, e) { bang(V.snd, 1); V.hitAt.set(e.x, 1, e.z); boom(V, e.x, e.z, 3.5, 1); bits(V, e.x, 1, e.z, 18, 1.3); say(V, e.id, 1.9, 'จบบริบูรณ์!', 1); V.lines(1.2, 2); V.shake(1); V.flash([[1, 50]]); },
    dud(V, e) { mouth(V.snd, [[300, .1], [240, .1], [160, .26]], .12); if (V.snd.ready()) V.snd.noise(1800, 300, .3, .16, { q: 2 }); say(V, e.id, 1.9, e.front ? 'เขาอยู่ข้างหน้า! ด้านเลย' : 'พลุชื้นหมดแล้ว', 0); for (let i = 0; i < 4; i++) V.fx.smokeTrail(e.x, 1 + i * .1, e.z); },
    stale(V, e) { mouth(V.snd, [[250, .1], [210, .1], [170, .24]], .13); if (V.snd.ready()) V.snd.land(4); say(V, e.id, 1.6, 'มุกซ้ำ!', 0); V.fx.dust(e.x, e.z, 6, 3, .22); },
    wait(V, e) { mouth(V.snd, [[240, .1], [260, .1]], .1); say(V, e.id, 1.8, 'รอเขาลุกก่อน', 0); },
    finale(V, e) { const s = V.snd; brass(s, 3, .2); mouth(s, [[196, .1], [247, .1], [294, .1], [392, .3]], .16); say(V, e.id, .7, 'ปิดม่าน!!', 1); V.fx.dust(e.x, e.z, 10, 5, .3); },
    stand(V, e) { V.snd.land(6); V.fx.dust(e.x, e.z, 6, 4, .22); },
  },
  swing(V, e, m) { const s = V.snd, id = e.move; if (POSE.includes(id) || id === 'hero_x') { if (s.ready()) for (let i = 0; i < 6; i++) s.noise(1000, 700, .025, .10 + i * .02, { at: i * .035, q: 1.2 }); V.acts[e.id].talk = .6; return true; } if (id === 'hero_u') { s.charge(); mouth(s, [[165, .3], [196, .3]], .12); say(V, e.id, 1.9, 'ขอเชิญชม...', 1); return true; } if (id === 'hero_p') { if (s.ready()) s.noise(500, 1500, .2, .12, { q: 2 }); return true; } if (m.parry) { pop(s); return true; } s.swing(m.lv > 1 || m.far ? 2 : 1); return true; },
  slam(V, e) { const s = V.snd; if (e.move === 'hero_j') { if (s.ready()) { s.tone(170, 70, .16, .6, { type: 'triangle' }); s.noise(600, 250, .08, .4); s.tone(420, 260, .10, .12, { at: .05, dirty: false }); } } else bang(s, .35); ring(V, e.x, .05, e.z, 2.6, .4); V.fx.dust(e.x, e.z, 10, 5, .28); bits(V, e.x, .3, e.z, 5); },
  move(V, f, a, t, id) {
    const c = paint(V), x = Math.sin(f.face), z = Math.cos(f.face); if ((id === 'hero_r' || id === 'hero_r2') && t < 19 || id === 'hero_d' && t > 21 && t < 34) V.fx.dust(f.x - x * .3, f.z - z * .3, 1, 2, .17, f.face + Math.PI);
    if (f.k.h && MOVES[id].far && t > MOVES[id].from - 3 && t <= MOVES[id].to && t % 2 === 0) { V.fx.add({ k: 'hero_bit', cb: NO, p: vec(V, f.x, f.y + .9, f.z), v: vec(V, rnd(-.6, .6), rnd(-.4, 1), rnd(-.6, .6)), g: 4, w: .13, h: .13, life: .5, rot: rnd(0, 6), dr: 6, ca: t % 4 ? c.b : c.o, z: 3 }); }
  },
  tick(V, f, a) {
    ACT[f.id] = a; const k = f.k, c = paint(V), n = V.w.tick; if (k.n > 0 && n % 3 === 0) { const o = star(V.w, f); if (o) V.fx.add({ k: 'hero_spark', cb: NO, p: vec(V, o.x + rnd(-.28, .28), o.y + 1.35 + rnd(-.1, .2), o.z + rnd(-.28, .28)), v: vec(V, rnd(-.8, .8), rnd(.4, 1.6), rnd(-.8, .8)), g: 4, w: .10 + k.n * .03, h: .10 + k.n * .03, w1: .03, h1: .03, life: .3, s: rnd(0, 1), ca: c.o, z: 5 }); }
  },
  hit(V, e) { if (e.move === 'hero_n3' || e.move === 'hero_uf' || e.move === 'hero_b3') V.shake(.5); const s = V.snd; if (s.ready() && !/_[bnu]/.test(e.move)) s.tone(180, 90, .08, .3, { type: 'triangle' }); },
  glow(G, f, t, time) { if (f.k.h) G.set(GREEN).multiplyScalar(f.k.t < 120 && Math.floor(time * 6) % 2 ? .32 : .10); },
  pips: f => f.k ? f.k.h ? f.k.n : f.k.s : 0,

  /* ---------- ชุดฮีโร่ กางเกงหลุด วงคนดู เขตระเบิดข้างหลัง และพลุที่ติดตัวเขา ---------- */
  field({ T, i, scene, shared, add, PLAIN }) {
    const u = { ...shared, uWind: { value: new T.Vector3() } }, ball = new T.SphereGeometry(1, 12, 9), tube = new T.CylinderGeometry(1, 1, 1, 16), box = new T.BoxGeometry(1, 1, 1);
    const VS = `attribute vec3 color, sn; attribute float bone; uniform float uOut; uniform vec2 uRes; uniform vec3 uWind; varying vec3 vN, vC, vW; void main(){ vC = color; vec3 p = position; if (bone > .5) { float v = clamp((.34 - p.y) / 1.15, 0., 1.); p.z -= v * v * (uWind.x + .06 * sin(uWind.y * 7. - v * 5. + p.x * 4.)) ; p.y += v * v * uWind.x * .42; p.x += v * .05 * sin(uWind.y * 5. - v * 4.); } vec4 w = modelMatrix * vec4(p, 1.); w.y = max(w.y, .04); vN = normalize(mat3(modelMatrix) * normal); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;
      #ifdef OUTLINE
      vec2 d = (projectionMatrix * viewMatrix * vec4(normalize(mat3(modelMatrix) * sn + 1e-6), 0.)).xy; gl_Position.xy += normalize(d + 1e-5) * uOut / uRes * 2. * min(gl_Position.w, 7.5);
      #endif
    }`, FS = `precision highp float; uniform float uInk; varying vec3 vN, vC, vW; ${SHADE}
      void main(){
        #ifdef OUTLINE
        gl_FragColor = vec4(uInk > .5 ? vec3(1.) : uInk < -.5 ? vec3(0.) : vec3(.11, .10, .09), 1.); return;
        #endif
        vec3 N = normalize(vN) * (gl_FrontFacing ? 1. : -1.), V = normalize(cameraPosition - vW); float d = dot(N, ${LIGHT}), rim = 1. - max(dot(N, V), 0.); if (abs(uInk) > .5) { gl_FragColor = vec4(inkBody(vC, d, rim), 1.); return; }
        gl_FragColor = vec4(toon(vC, max(d, .28), 0., vW.y), 1.); }`;
    const mats = [[{ OUTLINE: 1 }, T.BackSide], [{}, T.DoubleSide]].map(([def, side]) => new T.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: u, defines: def, side }));
    const piece = (bones, make) => { const b = new Build(); make(b, (g, c, at, scale, rot = [0, 0, 0], bone = 0) => b.add(g, c, { at, scale, rot, bone })); const geo = b.done(); return { bones, on: bones.map(n => ({ n, m: mats.map(mt => { const m = new T.Mesh(geo, mt); m.frustumCulled = false; m.visible = false; m.matrixAutoUpdate = false; scene.add(m); return m; }) })) }; };
    // ผ้าคลุม = ม่านโรงละคร จีบสลับเข้มอ่อน ชายครุยทองแดง   บ่าเป็นไฟเวที   หน้าผากเป็นป้ายหน้าโรง
    const strip = j => { const g = new T.PlaneGeometry(1, 1, 3, 9), P = g.attributes.position; for (let q = 0; q < P.count; q++) { const v = .5 - P.getY(q), x = (j + P.getX(q) + .5) / 7 - .5, W = .46 + .66 * v; P.setXYZ(q, x * W, .34 - v * 1.12, -.185 - .05 * v - .035 * Math.cos((P.getX(q)) * TAU)); } g.computeVertexNormals(); return g; };
    const suit = [
      piece([1], (b, put) => { for (let j = 0; j < 7; j++) { b.add(strip(j), j % 2 ? DEEP : GREEN, { bone: 1 }); put(ball, COPPER, [((j + .5) / 7 - .5) * 1.12, -.79, -.235], [.078, .040, .030], [0, 0, 0], 1); } put(tube, COPPER, [0, .345, -.02], [.195, .050, .175]); for (const s of [-1, 1]) { put(tube, COPPER, [s * .275, .345, 0], [.115, .060, .115], [0, 0, -s * .35]); put(ball, BULB, [s * .288, .385, 0], [.085, .062, .085]); } put(ball, COPPER, [0, .16, .185], [.085, .060, .030]); for (const s of [-1, 1]) put(ball, BULB, [s * .055, .165, .205], [.050, .022, .016], [0, 0, s * .45]); }),
      // กรอบเวทีจิ๋วครอบหัว: หน้าคนใส่อยู่กลางเวทีพอดี มีม่านรวบสองข้าง ระบายข้างบน และป้ายไฟโค้ง
      piece([2], (b, put) => {
        for (const s of [-1, 1]) { put(box, COPPER, [s * .325, .20, .09], [.050, .50, .070]); put(box, COPPER, [s * .325, -.055, .09], [.095, .045, .110]); for (let q = 0; q < 3; q++) put(ball, q % 2 ? DEEP : GREEN, [s * (.292 - q * .026), .27 - q * .012, .125], [.026, .175 - q * .018, .026], [0, 0, s * q * .10]); put(ball, COPPER, [s * .272, .145, .140], [.045, .020, .030]); }
        b.add(new T.TorusGeometry(.325, .034, 7, 18, Math.PI), COPPER, { bone: 2, at: [0, .44, .09], scale: [1, .52, 1] }); put(new T.CylinderGeometry(1, 1, 1, 18, 1, false, -Math.PI / 2, Math.PI), DEEP, [0, .44, .075], [.305, .030, .155], [-Math.PI / 2, 0, 0]);
        for (let q = 0; q < 5; q++) { put(ball, q % 2 ? DEEP : GREEN, [(q - 2) * .118, .425, .125], [.066, .052, .030]); put(ball, COPPER, [(q - 2) * .118, .378, .130], [.020, .016, .016]); }
        for (let q = 0; q < 7; q++) { const a = (q + .5) / 7 * Math.PI; put(ball, BULB, [Math.cos(a) * .325, .44 + Math.sin(a) * .169, .130], [.027, .027, .024]); }
      }),
    ];
    // กางเกงหลุด: บ็อกเซอร์ลายหัวใจ ขาเปล่า และกางเกงกองที่ข้อเท้า
    const heart = (put, at, s) => { for (const q of [-1, 1]) put(ball, '#ff4d5e', [at[0] + q * .016 * s, at[1] + .010 * s, at[2]], [.022 * s, .022 * s, .012]); put(ball, '#ff4d5e', [at[0], at[1] - .014 * s, at[2]], [.022 * s, .024 * s, .012]); };
    const fallen = [
      piece([0], (b, put) => { put(ball, '#fffaf0', [0, -.045, 0], [.232, .135, .195]); put(tube, '#ff4d5e', [0, .03, 0], [.226, .022, .190]); heart(put, [-.10, -.04, .184], 2); heart(put, [.10, -.06, .184], 2); heart(put, [0, -.05, -.200], 2.6); }),
      piece([9, 12], (b, put) => { put(tube, '#fffaf0', [0, .09, 0], [.140, .20, .140]); heart(put, [0, .09, .142], 1.8); heart(put, [0, .08, -.142], 1.8); put(tube, SKIN, [0, .25, 0], [.112, .22, .112]); }),
      piece([10, 13], (b, put) => { put(tube, SKIN, [0, .11, 0], [.098, .30, .098]); put(ball, SKIN, [0, 0, 0], [.108, .10, .108]); for (const [y, r] of [[.27, .140], [.31, .165]]) put(ball, '#2b2536', [0, y, 0], [r, .045, r]); }),
    ];
    // พลุที่ปักตัวเขา
    const st = new Build(); st.add(tube, '#caa06a', { at: [0, -.16, 0], scale: [.012, .26, .012] }).add(tube, GREEN, { at: [0, .04, 0], scale: [.052, .17, .052] }).add(tube, BULB, { at: [0, .04, 0], scale: [.055, .045, .055] }).add(new T.ConeGeometry(1, 1, 10), COPPER, { at: [0, .17, 0], scale: [.070, .10, .070] }); const sg = st.done(); sg.attributes.bone.array.fill(0);
    const sticks = [0, 1, 2].map(() => mats.map(mt => { const m = new T.Mesh(sg, mt); m.frustumCulled = false; m.visible = false; m.rotation.order = 'YXZ'; scene.add(m); return m; }));
    // หลอดไฟบนพื้น   uA: x สว่างไหม
    const dot = () => { const m = add(new T.CircleGeometry(1, 14).rotateX(-Math.PI / 2), PLAIN, `varying vec2 vU; uniform vec3 uA; void main(){ if (abs(uInk) > .5) discard; float r = length(vU - .5) * 2.; vec3 c = r > .70 ? vec3(.11, .10, .09) : uA.x > 1.5 ? vec3(.91, .52, .23) : uA.x > .5 ? vec3(1., .94, .72) : vec3(.42, .38, .36); gl_FragColor = vec4(c, .96); }`); m.renderOrder = 1; return m; }, crowd = Array.from({ length: 24 }, dot), clock = Array.from({ length: 12 }, dot);
    const back = add(new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), PLAIN, `varying vec2 vU; uniform vec3 uA; void main(){ if (abs(uInk) > .5) discard; vec2 p = vU * 2. - 1.; float r = length(p), e = fwidth(r) * 1.5, a = smoothstep(1., 1. - e, r); if (r > .93) { gl_FragColor = vec4(.11, .10, .09, a * .8); return; } float s = step(.5, fract((p.x + p.y) * 3. + uTime * .8)); vec3 c = mix(vec3(.91, .52, .23), vec3(1., .94, .72), s); float g = step(r, uA.x * .93); gl_FragColor = vec4(c, a * mix(.20, .62, g)); }`); back.renderOrder = 1;
    const beam = add(new T.CylinderGeometry(.35, 1, 1, 24, 1, true).translate(0, .5, 0), PLAIN, `varying vec2 vU; varying vec3 vW; uniform vec3 uA; void main(){ if (abs(uInk) > .5) discard; gl_FragColor = vec4(1., .95, .76, (1. - vU.y) * .26 * uA.x); }`, { blending: T.AdditiveBlending });
    const mark = add(new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), PLAIN, `varying vec2 vU; uniform vec3 uA; void main(){ if (abs(uInk) > .5) discard; vec2 p = vU * 2. - 1.; float r = length(p), an = atan(p.y, p.x), n = 14., f = fract(an / 6.28318 * n + uTime * .6) - .5; float d = length(vec2(f * 6.28318 * .84 / n, r - .84)) - .085, x = max(min(abs(p.x - p.y), abs(p.x + p.y)) - .12, r - .55), a = step(min(d, x), 0.); if (a < .5) discard; gl_FragColor = vec4(x < 0. ? vec3(.91, .52, .23) : d > -.026 ? vec3(.11, .10, .09) : vec3(1., .94, .72), 1.); }`); mark.renderOrder = 1;
    const all = [...suit, ...fallen].flatMap(p => p.on.flatMap(o => o.m)).concat(sticks.flat(), crowd, clock, [back, beam, mark]), hide = () => { for (const m of all) m.visible = false; }, show = (p, A) => { for (const o of p.on) for (const m of o.m) { m.visible = true; m.matrix.copy(A.m[o.n]); m.matrixWorldNeedsUpdate = true; } }; let wind = 0;
    return { hide, update(f, seen, { time, w }) {
      hide(); if (f.out) return; const k = f.k, A = ACT[f.id], me = seen[f.id] || f, at = f.st === 'atk', id = at ? f.move : '', o = star(w, f);
      if (A && k.h) { const v = Math.hypot(f.vx, f.vz) + Math.abs(f.vy) * .4, boomed = at && (k.e && f.t - k.e < 14 || id === 'hero_x' && f.t > 19 && f.t < 34) ? .55 : 0; wind += (clamp(.10 + v * .055 + boomed, 0, .85) - wind) * .14; u.uWind.value.set(wind, time, 0); for (const p of suit) show(p, A); }
      if (A && k.d > 0) for (const p of fallen) show(p, A);
      // เวลาฮีโร่ที่เหลือ: หลอดไฟรอบเท้าดับทีละดวง
      if (k.h) clock.forEach((m, j) => { const an = f.face + j / 12 * TAU; m.visible = true; m.position.set(me.x + Math.sin(an) * .78, .034, me.z + Math.cos(an) * .78); m.scale.setScalar(.085); m.u.uA.value.set(j < Math.ceil(k.t / HERO * 12) ? k.t < 120 ? 2 : 1 : 0, 0, 0); });
      // วงคนดู: อยู่ในวงถึงจะนับ
      if (POSE.includes(id) && !k.e) { const near = o && Math.hypot(o.x - f.x, o.z - f.z) < LOOK, lit = (k.s + k.q / SCENE) / 3 * 24; crowd.forEach((m, j) => { const an = j / 24 * TAU; m.visible = true; m.position.set(me.x + Math.sin(an) * LOOK, .033, me.z + Math.cos(an) * LOOK); m.scale.setScalar(j < lit ? .17 : .12); m.u.uA.value.set(!near ? 0 : j < lit ? 2 : 1, 0, 0); }); beam.visible = true; beam.position.set(me.x, 0, me.z); beam.scale.set(1.15, 5, 1.15); beam.u.uA.value.set(near ? 1 : .35, 0, 0); }
      // เขตระเบิดข้างหลัง
      const z3 = POSE.includes(id) && k.s > 1, zone = POSE.includes(id) && !k.e && f.t > 5 ? ZONE[z3 ? 'hero_b3' : 'hero_b1'] : TURN.includes(id) && k.p && !(k.n > 0) ? ZONE.hero_b1 : id === 'hero_u' && f.t > 60 && f.t < 90 ? ZONE.hero_uf : null;
      if (zone) { const [D, r] = zone; back.visible = true; back.position.set(me.x - Math.sin(f.face) * D, .031, me.z - Math.cos(f.face) * D); back.scale.setScalar(r); back.u.uA.value.set(POSE.includes(id) ? k.q / SCENE : id === 'hero_u' ? (f.t - 60) / 30 : f.t / (24 + k.g), 0, 0); }
      if (id === 'hero_u' && f.t >= 38 && f.t <= 60) { mark.visible = true; mark.position.set(k.x, .036, k.z); mark.scale.setScalar(.8); }
      if (k.n > 0 && o) { const s = seen[o.id] || o, lie = ['down', 'air'].includes(o.st) ? .5 : 1; for (let j = 0; j < k.n; j++) { const an = o.face + [2.6, -2.4, 3.1][j]; for (const m of sticks[j]) { m.visible = true; m.position.set(s.x + Math.sin(an) * .22, s.y + (1.20 + (j === 2 ? .12 : 0)) * lie, s.z + Math.cos(an) * .22); m.rotation.set(.5, an, 0); m.scale.setScalar(1.25); } } }
    } };
  },
  photo: {
    atk: [1.4, { 0: 'atk', 8: 'atk', 19: 'atk' }, [5, 14, 30, 38]], skill: [3.4, { 0: 'skill' }, [10, 18, 24, 34]], hold: [3.6, { 0: 'skill+hold', until: 110 }, [18, 37, 58, 71]], dash: [4.6, { 0: 'run', 22: 'run,atk' }, [29, 35, 44, 56]], rskill: [4, { 0: 'run', 16: 'run,skill' }, [24, 32, 42, 52]],
    jatk: [1.4, { 0: 'jump', 8: 'atk' }, [16, 21, 28, 40]], jskill: [2.4, { 0: 'jump', 8: 'skill' }, [15, 23, 27, 36]], gatk: [1.5, { 2: 'guard,atk' }, [6, 13, 21, 28], 'atk'], gskill: [1.5, { 2: 'guard,skill' }, [6, 13, 20, 28], 'atk'], ult: [4, { 0: 'ult' }, [22, 40, 56, 92]],
  },
};
