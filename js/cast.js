// คนที่เหลือในหน้าตาแบบใหม่ (?look=new): อัศวิน จอมเวท จิ้งจอก จอมโจร ลูกน้อง   ทุกคนเป็นผู้ใหญ่ เห็นหน้า และเงาตัวต่างกัน
import * as T from '../vendor/three.module.min.js';
import { headShape, body, coat, lock, flow, prof, HAIR, SKIN } from './anime.js';

const FULL = Math.PI * 2, mix = (a, b, u) => a + (b - a) * u, gem = new T.OctahedronGeometry(1), hoop = (r, t, n = 18) => new T.TorusGeometry(r, t, 6, n).rotateX(Math.PI / 2);
const leg = (x, y) => y > .03 ? 0 : x > .035 ? 12 : x < -.035 ? 9 : 0;
function head(b, K, id, skin, w = 1, jaw = 1) { b.add(headShape(w, jaw), skin, { bone: 2, mat: 1, sway: () => id, line: .72 }); for (const s of [-1, 1]) b.add(K.ball, skin, { bone: 2, at: [s * .198 * w, .178, -.005], scale: [.022, .044, .032], ...SKIN, line: .6 }); }
const neck = (b, skin) => b.add(prof([[.001, .31], [.082, .30], [.064, .38], [.062, .47], [.001, .47]], 12), skin, { bone: 1, ...SKIN });
const hips = (b, c, k = 1) => b.add(prof([[.001, -.125], [.10, -.115], [.170, -.06], [.174, 0], [.148, .085], [.138, .13], [.001, .14]].map(([r, y]) => [r * k, y]), 18), c, { scale: [1, 1, .80] });
const chest = (b, c, k = 1) => b.add(prof([[.001, 0], [.138, 0], [.146, .08], [.190, .22], [.196, .31], [.122, .385], [.001, .40]].map(([r, y]) => [r * k, y]), 18), c, { bone: 1, scale: [1, 1, .76] });
const lod = (K, a, b) => K.lod ? b : a;

export const CAST = {
  // อัศวิน: นักบิดสายเกราะ หมวกเปิดหน้ากระบังยกขึ้น พู่ยาว ไหล่ซ้ายใหญ่ข้างเดียว (ไหล่ขวาว่างไว้แบกลำโพง) ผมเปียเงิน
  1(item, K, over) {
    const blue = '#2f62f0', deep = '#1d3fb8', steel = '#e4ebf8', gray = '#a9b6d3', dark = '#2a3158', skin = '#f7cfae', hair = '#cfd6ea', gold = '#f2b632', b = K.b;
    body(b, { sleeve: dark, fore: steel, thigh: dark, shin: steel, fist: steel, fist2: gray, cuff: blue, shoe: steel, sole: dark, shoe2: blue, ...over }, K, { fist: steel, long: true }); K.gear();
    hips(b, dark); chest(b, blue, 1.04); neck(b, skin); b.add(K.tube, gold, { at: [0, .088, 0], scale: [.158, .036, .128], line: .6 });
    // เกราะอกและแถบเฉียง
    K.sheet(b, (u, v) => { const a = (u - .5) * 2.0, r = mix(.222, .172, v) + .012; return [Math.sin(a) * r * 1.02, .345 - v * .23 - (1 - Math.abs(u - .5) * 2) * v * .05, Math.cos(a) * r * .80]; }, [lod(K, 10, 6), 3], steel, gray, { bone: 1, th: .014 });
    b.add(gem, blue, { bone: 1, at: [0, .245, .186], scale: [.042, .062, .020], line: .5 });
    K.sheet(b, (u, v) => { const a = .5 + u * (FULL - 1.0), r = .112 + v * .040; return [Math.sin(a) * r * 1.1, .372 + v * .078, Math.cos(a) * r - .010]; }, [lod(K, 14, 9), 2], blue, deep, { bone: 1, th: .014 });
    for (const s of [-1, 1]) { K.sheet(b, (u, v) => { const a = (u - .5) * 2.3 + s * .75, r = .134 + v * .020; return [-Math.sin(a) * r, .02 + v * .17, Math.cos(a) * r]; }, [lod(K, 8, 5), 2], blue, dark, { bone: s < 0 ? 9 : 12, th: .014 }); b.add(K.ball, blue, { bone: s < 0 ? 10 : 13, at: [0, .01, .040], scale: [.066, .080, .058], line: .7 }); }
    for (const [x, y, rx, c, rz] of [[.365, .245, .118, deep, -.75], [.335, .320, .150, blue, -.55]]) b.add(K.ball, c, { bone: 1, at: [x, y, 0], rot: [0, 0, rz], scale: [rx, rx * .72, rx] }).add(hoop(rx * .985, .014), steel, { bone: 1, at: [x, y - .010, 0], rot: [0, 0, rz], line: .5 });
    // ผ้าท้ายเอว
    K.sheet(b, (u, v) => { const a = mix(2.05, 4.23, u), r = .165 + v * .15; return [Math.sin(a) * r, .085 - v * (.44 + .05 * Math.cos((u - .5) * 12.5)), Math.cos(a) * r * .9]; }, [lod(K, 10, 6), lod(K, 5, 3)], blue, deep, { th: .012, sway: (x, y) => Math.max(0, .05 - y) * 1.5 });
    head(b, K, 2, skin, .97);
    // หมวกเปิดหน้า กระบังยก
    b.add(K.ball, steel, { bone: 2, at: [0, .322, -.034], scale: [.240, .188, .234] });
    K.sheet(b, (u, v) => { const a = mix(1.02, FULL - 1.02, u); return [Math.sin(a) * (.236 - v * .022), .37 - v * (.29 - .05 * Math.cos(a)), Math.cos(a) * (.232 - v * .02) - .022]; }, [lod(K, 16, 9), 3], steel, dark, { bone: 2, th: .014 });
    for (const s of [-1, 1]) { K.sheet(b, (u, v) => { const k = s > 0 ? u : 1 - u, a = s * k * 1.30; return [Math.sin(a) * (.262 - .012 * v), .365 + v * .100 - (1 - k) * .014, Math.cos(a) * (.262 - .05 * v) - .020 + (1 - k) * .034]; }, [6, 2], blue, dark, { bone: 2, th: .013 }); b.add(K.tube, gold, { bone: 2, at: [s * .246, .330, -.045], rot: [0, 0, Math.PI / 2], scale: [.044, .030, .044], line: .6 }); }
    lock(b, K, [[.05, .39, .13], [.075, .365, .20], [.045, .315, .222], [.012, .262, .222]], [.03, .046, .034, .003], [.02, .024, .02, .003], hair); lock(b, K, [[-.06, .39, .12], [-.10, .36, .185], [-.125, .305, .188], [-.128, .240, .170]], [.03, .042, .030, .003], [.02, .024, .02, .003], hair, { up: [-.4, 0, .9] });
    for (const s of [-1, 1]) lock(b, K, [[s * .185, .27, .06], [s * .212, .18, .075], [s * .200, .08, .085], [s * .172, -.02, .10]], [.022, .032, .026, .003], [.02, .02, .016, .003], hair, { up: [s, 0, .2] });
    lock(b, K, [[0, .14, -.18], [.02, .05, -.255], [.05, -.10, -.275], [.07, -.27, -.31]], [.045, .058, .046, .003], [.04, .05, .04, .003], hair, { up: [0, 0, 1], mat: { sway: (x, y) => Math.max(0, .10 - y) * 2 } });
    for (const [x, l, y, w] of [[.0, .50, .05, .078], [.055, .36, -.03, .056], [-.055, .42, .0, .058]]) b.add(K.sweep([[0, .48, .03], [x * .6, .62 + y, -.05], [x, .64 + y, -.05 - l * .45], [x * 1.4, .50 + y, -.05 - l * .85], [x * 1.2, .34 + y, -.07 - l]], [[.03, .03], [w * .75, .05], [w, .062], [w * .75, .046], [.004, .004]], { seg: lod(K, 10, 6), n: lod(K, 7, 5) }), y < -.02 ? deep : blue, { bone: 2, sway: flow(-.02, .5), line: .8 });
    return b.done();
  },
};
