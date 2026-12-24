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
  // จอมเวท: คนชอบเดินป่า หมวกปีกกว้างปลายพับ แว่นกลม ผ้าคลุมไหล่ ผมเปียสองข้าง
  2(item, K, over) {
    const green = '#23a854', deep = '#0f6b3f', cream = '#fff3d8', skin = '#ffdcc0', hair = '#b0492c', dark = '#4a3140', boot = '#7a432f', gold = '#ffc93c', lime = '#cbe56a', b = K.b;
    body(b, { sleeve: cream, fore: cream, thigh: dark, shin: dark, fist: cream, fist2: '#e9d9c2', cuff: green, shoe: boot, sole: cream, shoe2: gold, ...over }, K, { fist: cream, long: true }); K.gear();
    hips(b, dark, .96); chest(b, cream, .98); neck(b, skin);
    // กระโปรงเสื้อผ่าหน้า แล้วผ้าคลุมไหล่ทับ
    K.sheet(b, (u, v) => { const a = mix(.30 + v * .22, FULL - .30 - v * .22, u), r = mix(.158, .275, v ** .85); return [Math.sin(a) * r, .115 - v * .30, Math.cos(a) * r * .88]; }, [lod(K, 20, 11), lod(K, 4, 3)], green, deep, { pick: leg, sway: (x, y) => Math.max(0, -y) * .5 });
    b.add(K.tube, boot, { at: [0, .100, 0], scale: [.160, .050, .130] }).add(new T.BoxGeometry(.062, .062, .026), gold, { at: [0, .100, .128], line: .6 });
    const capelet = (u, v, k = 0) => { const a = mix(.42 + v * .10, FULL - .42 - v * .10, u), r = mix(.125, .315, v ** .7) + k; return [Math.sin(a) * r * 1.10, .405 - v * .235 - (v > .9 ? .018 * Math.cos(a * 3) : 0), Math.cos(a) * r * .86 - .012]; };
    K.sheet(b, capelet, [lod(K, 20, 12), lod(K, 5, 3)], green, deep, { bone: 1, th: .014, sway: (x, y) => Math.max(0, .30 - y) * 1.3 }); K.sheet(b, (u, v) => capelet(u, .82 + v * .19, .010), [lod(K, 20, 12), 2], lime, lime, { bone: 1, th: .010, line: .6, sway: (x, y) => Math.max(0, .30 - y) * 1.3 });
    b.add(gem, gold, { bone: 1, at: [0, .372, .122], scale: [.040, .040, .024], line: .6 });
    head(b, K, 3, skin, .98, 1.06);
    b.add(K.ball, hair, { ...HAIR, at: [0, .305, -.040], scale: [.222, .180, .212] }).add(K.ball, hair, { ...HAIR, at: [0, .19, -.075], scale: [.196, .15, .150] });
    // หน้าม้าปัดข้าง แสกขวา ปลายแหลมไม่เท่ากัน
    for (const [p, w, up] of [[[[.07, .42, .11], [.045, .385, .205], [-.015, .335, .232], [-.070, .262, .222]], .056, [0, 0, 1]], [[[.04, .43, .10], [-.040, .395, .190], [-.110, .335, .205], [-.158, .245, .172]], .058, [-.3, 0, 1]], [[[.08, .42, .10], [.105, .385, .185], [.110, .335, .212], [.085, .280, .218]], .040, [.2, 0, 1]], [[[.09, .43, .08], [.150, .385, .145], [.182, .310, .150], [.186, .220, .125]], .048, [.6, 0, .8]]])
      lock(b, K, p, [w * .7, w, w * .72, .003], [.022, .024, .020, .003], hair, { up });
    // เปียหนาสองข้างพาดหน้าไหล่
    for (const s of [-1, 1]) { const sw = { sway: (x, y) => Math.max(0, .12 - y) * 1.1 }; lock(b, K, [[s * .175, .32, .03], [s * .235, .22, .050], [s * .225, .10, .090], [s * .205, .0, .130]], [.045, .062, .058, .044], [.04, .050, .050, .040], hair, { up: [s, 0, .2], mat: sw }); lock(b, K, [[s * .206, .02, .128], [s * .215, -.06, .150], [s * .205, -.15, .160], [s * .200, -.23, .150]], [.040, .058, .040, .003], [.034, .046, .034, .003], hair, { up: [s, 0, .2], mat: sw }); b.add(hoop(.044, .014, 10), gold, { bone: 2, at: [s * .206, .008, .130], line: .5, sway: () => .12 }); }
    // หมวก: ปีกหน้างอนขึ้น เห็นตาจากกล้องที่อยู่สูงกว่า   พับหลบของที่ถือเหมือนร่างเดิม
    const H = { bone: 2, at: [0, .345, -.020], rot: [-.20, 0, K.base === 'amp' ? -.14 : -.08] }, fold = { amp: a => -Math.sin(a), glove: a => Math.cos(a), cam: a => Math.cos(a) }[K.base] || (() => 0);
    K.sheet(b, (u, v) => { const a = u * FULL, front = Math.max(0, Math.cos(a)), k = Math.max(0, fold(a)) ** 2 * v, r = mix(.15, .425 - .11 * front, v) * (1 - k * .34); return [Math.sin(a) * r, .02 + Math.sin(a * 2 + .6) * .030 * v * v + front * v * v * .085 - v * v * .03 + k * v * .22, Math.cos(a) * r]; }, [lod(K, 24, 14), 3], green, deep, { ...H, th: .018 });
    b.add(K.sweep([[0, .0, 0], [0, .13, -.01], [0, .27, -.035], [.01, .40, -.10], [.05, .47, -.22], [.09, .40, -.35]], [[.232, .228], [.200, .196], [.145, .14], [.098, .094], [.060, .058], [.006, .006]], { seg: lod(K, 12, 7), n: lod(K, 12, 8), up: [0, 0, 1] }), green, { ...H, sway: (x, y, z) => Math.max(0, y - .62) * .7 });
    b.add(prof([[.222, -.036], [.240, -.034], [.226, .034], [.208, .036]], 18), cream, { ...H, at: [0, .388, -.028], line: .7 }).add(new T.CylinderGeometry(.050, .050, .028, 5), gold, { bone: 2, at: [-.045, .435, .196], rot: [Math.PI / 2 - .30, 0, 0], line: .6 });
    return b.done();
  },
  // จิ้งจอก: นักวิ่งข้ามตึก ฮู้ดมีหู หน้ากากดันไว้ข้างหัว ผิวเข้ม ผมเงิน ผ้าพันคอสองหาง
  3(item, K, over) {
    const coal = '#46507c', deep = '#2a2f52', white = '#f6f8ff', red = '#e8283c', skin = '#bd7f55', hair = '#d5daec', b = K.b;
    body(b, { sleeve: coal, fore: white, thigh: coal, shin: white, fist: deep, fist2: '#1d2140', cuff: red, shoe: deep, sole: white, shoe2: red, ...over }, K, { fist: deep, long: true, thigh: [[.001, -.075], [.08, -.06], [.120, 0], [.138, .12], [.146, .25], [.118, .325], [.07, .35], [.001, .37]] }); K.gear();
    for (const [n, y0, r] of [[1, .10, .078], [1, .17, .068]]) for (const s of [-1, 1]) { b.add(K.tube, coal, { bone: (s < 0 ? 9 : 12) + n, at: [0, y0, 0], scale: [r, .018, r], line: .4 }); b.add(K.tube, coal, { bone: (s < 0 ? 3 : 6) + n, at: [0, y0 - .03, 0], scale: [r - .008, .014, r - .008], line: .4 }); }
    hips(b, coal); chest(b, deep, .96); neck(b, skin); b.add(K.tube, red, { at: [0, .090, 0], scale: [.158, .050, .128] });
    coat(b, K, [.200, .234, .226, .196, .176, .186], .22, coal, deep, { top: .395, low: .03, sway: .14 });
    for (const s of [-1, 1]) K.sheet(b, (u, v) => [s * mix(.125, -.035, v) + (u - .5) * .055, mix(.375, .07, v), .125 + Math.sin(v * 2.5) * .070], [2, 5], s > 0 ? white : red, deep, { bone: 1, th: .012, line: .6 });
    head(b, K, 4, skin, .96, .94);
    // ฮู้ดเปิดหน้า หูตั้งคมสองข้าง
    b.add(K.ball, coal, { bone: 2, at: [0, .300, -.052], scale: [.246, .208, .226] }); K.sheet(b, (u, v) => { const a = mix(1.10, FULL - 1.10, u), r = .244 - v * .030; return [Math.sin(a) * r, .36 - v * .34, Math.cos(a) * r * .96 - .028]; }, [lod(K, 14, 9), 3], coal, deep, { bone: 2, th: .016 });
    for (const s of [-1, 1]) { b.add(K.sweep([[s * .120, .42, -.03], [s * .160, .55, -.04], [s * .200, .68, -.07], [s * .225, .79, -.12]], [[.100, .055], [.086, .046], [.050, .030], [.004, .004]], { seg: lod(K, 7, 5), n: lod(K, 8, 5), up: [0, 0, 1] }), coal, { bone: 2 }).add(K.sweep([[s * .130, .46, .012], [s * .162, .55, .004], [s * .194, .66, -.036]], [[.052, .016], [.046, .016], [.004, .004]], { seg: 4, n: 6, up: [0, 0, 1] }), red, { bone: 2, line: .4 }); }
    lock(b, K, [[.05, .47, .08], [.06, .455, .17], [.005, .375, .232], [-.045, .262, .224]], [.05, .072, .054, .003], [.03, .032, .026, .003], hair); lock(b, K, [[-.05, .46, .07], [-.10, .435, .15], [-.150, .35, .186], [-.172, .235, .150]], [.05, .062, .046, .003], [.03, .032, .024, .003], hair, { up: [-.5, 0, .85] }); lock(b, K, [[.10, .46, .06], [.150, .42, .135], [.178, .335, .160], [.182, .225, .135]], [.045, .056, .040, .003], [.03, .03, .022, .003], hair, { up: [.6, 0, .8] });
    // หน้ากากข้างหัวซ้าย
    const M = { bone: 2, rot: [-.45, .95, 0] }; b.add(K.ball, white, { ...M, at: [.185, .425, .075], scale: [.096, .100, .040] }).add(K.ball, white, { ...M, at: [.222, .395, .115], scale: [.036, .030, .052], line: .7 }).add(K.ball, '#1b1830', { ...M, at: [.252, .394, .150], scale: [.014, .012, .012], line: .3 });
    for (const s of [-1, 1]) b.add(K.ball, red, { ...M, at: [.203 - s * .024, .440, .098 + s * .030], rot: [-.45, .95, s * .5], scale: [.026, .008, .022], line: .3 });
    // ผ้าพันคอ
    b.add(hoop(.150, .054, lod(K, 16, 10)), white, { bone: 1, at: [0, .420, .004], rot: [.10, 0, 0], scale: [1, 1, .92] }).add(K.ball, white, { bone: 1, at: [.03, .425, -.165], scale: [.055, .050, .045] });
    for (const [p, w, c] of [[[[.03, .43, -.17], [-.02, .47, -.36], [-.05, .39, -.58], [-.12, .42, -.82], [-.18, .50, -1.04]], .105, white], [[[.03, .42, -.17], [.08, .36, -.34], [.12, .23, -.52], [.20, .20, -.74]], .085, '#cfd6e8']]) b.add(K.sweep(p, [[w * .4, .024], [w * .8, .018], [w, .018], [w * 1.1, .016], [w * .3, .006]], { seg: lod(K, 12, 7), n: lod(K, 8, 6), up: [.88, .47, 0] }), c, { bone: 1, sway: flow(-.18, .8) });
    return b.done();
  },
  // จอมโจร: หมวกทรงสูงเอียง หน้ากากครึ่งหน้า ผมยาวรวบ เสื้อหางยาว ผ้าคลุมหางนกนางแอ่น
  4(item, K, over) {
    const plum = '#5a2182', deep = '#2b1246', gold = '#ffc93c', white = '#fff6e6', wine = '#d41f63', skin = '#f6d9cd', hair = '#3b1f5e', b = K.b;
    body(b, { sleeve: plum, fore: plum, thigh: deep, shin: deep, fist: white, fist2: '#dccfe8', cuff: white, shoe: deep, sole: gold, shoe2: gold, ...over }, K, { fist: white, long: true }); K.gear();
    hips(b, deep, .94); chest(b, wine, .94); neck(b, skin); b.add(K.tube, gold, { at: [0, .090, 0], scale: [.150, .030, .122], line: .6 });
    for (const y of [.08, .16, .24]) b.add(K.ball, gold, { bone: 1, at: [0, y, .118 + y * .13], scale: [.015, .015, .012], line: .4 });
    coat(b, K, [.200, .236, .222, .186, .166, .180], .52, plum, wine, { top: .395, low: .02, sway: .12 });
    // หางเสื้อสองแฉก
    for (const s of [-1, 1]) K.sheet(b, (u, v) => { const a = s * mix(1.45, 3.05, u), r = .160 + v * .13; return [Math.sin(a) * r, .115 - v * (.20 + .30 * u), Math.cos(a) * r * .9]; }, [lod(K, 6, 4), lod(K, 5, 3)], plum, wine, { th: .012, sway: (x, y) => Math.max(0, .05 - y) * 1.2 });
    // ผ้าผูกคอจีบ
    b.add(K.ball, white, { bone: 1, at: [0, .372, .112], scale: [.050, .036, .036], line: .7 }); for (const s of [-1, 0, 1]) b.add(K.sweep([[0, .37, .125], [s * .025, .31, .165], [s * .050, .235, .170]], [[.012, .012], [.032, .016], [.036, .008]], { seg: 4, n: 6, up: [0, 0, 1] }), white, { bone: 1, line: .6 }); b.add(gem, gold, { bone: 1, at: [0, .368, .152], scale: [.026, .032, .018], line: .5 });
    // ผ้าคลุม
    const on = (x, y) => y > .02 ? 1 : 0, cape = (u, v, k = 0) => { const a = mix(1.35, FULL - 1.35, u), r = mix(.150, .50, v ** .9) + Math.cos(u * 31) * .018 * v + k, tail = Math.abs(Math.sin(u * FULL)) ** .6; return [Math.sin(a) * r * 1.02, .54 - v * (.48 + .44 * tail), Math.cos(a) * r - .02 - v * v * .12]; }, sw = (x, y) => Math.max(0, .35 - y) * .75;
    K.sheet(b, cape, [lod(K, 22, 14), lod(K, 7, 4)], deep, wine, { pick: on, th: .014, sway: sw }); K.sheet(b, (u, v) => cape(u, .90 + v * .11, .012), [lod(K, 22, 14), 2], gold, gold, { pick: on, line: .6, sway: sw });
    for (const s of [-1, 1]) K.sheet(b, (u, v) => { const a = s * mix(.75, 2.7, u), r = .150 + v * .085; return [Math.sin(a) * r, .385 + v * .150 * Math.sin(u * 2.4 + .5), Math.cos(a) * r - .012]; }, [lod(K, 9, 6), 2], deep, wine, { bone: 1, th: .012 });
    head(b, K, 5, skin, .93, .92);
    b.add(K.ball, hair, { ...HAIR, at: [0, .315, -.040], scale: [.214, .172, .206] }).add(K.ball, hair, { ...HAIR, at: [0, .20, -.080], scale: [.186, .15, .145] });
    lock(b, K, [[-.05, .44, .08], [-.09, .425, .165], [-.140, .335, .196], [-.176, .205, .150]], [.05, .062, .046, .003], [.03, .032, .024, .003], hair, { up: [-.5, 0, .85] }); lock(b, K, [[.05, .44, .09], [.10, .425, .155], [.160, .34, .170], [.190, .185, .120]], [.05, .066, .048, .003], [.03, .032, .024, .003], hair, { up: [.5, 0, .85] });
    lock(b, K, [[0, .22, -.17], [.0, .13, -.27], [.03, -.04, -.315], [.05, -.26, -.36], [.03, -.44, -.44]], [.05, .066, .070, .050, .003], [.045, .056, .056, .04, .003], hair, { seg: 11, mat: { sway: (x, y) => Math.max(0, .14 - y) * 1.5 } }); b.add(hoop(.052, .016, 10), gold, { bone: 2, at: [0, .13, -.262], rot: [1.0, 0, 0], line: .5 });
    // หมวก ปีกหน้างอน โบทอง ขนนก
    const H = { bone: 2, at: [.018, .395, -.030], rot: [-.20, 0, -.17] }, rim = K.base === 'amp' ? .28 : .315;
    K.sheet(b, (u, v) => { const a = u * FULL, r = mix(.14, rim - .05 * Math.max(0, Math.cos(a)), v); return [Math.sin(a) * r, .01 + v * v * (.065 * Math.abs(Math.sin(a)) + .030 * Math.max(0, Math.cos(a))), Math.cos(a) * r]; }, [lod(K, 22, 13), 2], deep, plum, { ...H, th: .013 });
    b.add(prof([[.001, .0], [.190, .0], [.180, .10], [.196, .28], [.216, .36], [.198, .38], [.001, .375]], 18), deep, H).add(prof([[.186, -.030], [.198, -.028], [.196, .032], [.184, .034]], 18), gold, { ...H, at: [.030, .455, -.042], line: .6 });
    b.add(K.sweep([[.18, .46, .0], [.29, .57, -.06], [.34, .72, -.15], [.30, .84, -.27]], [[.012, .012], [.052, .012], [.060, .012], [.004, .004]], { seg: lod(K, 9, 6), n: 6, up: [.6, 0, .8] }), wine, { bone: 2, line: .7, sway: (x, y) => Math.max(0, y - .55) * .5 });
    return b.done();
  },
  // ลูกน้อง: ช่างซ่อมตัวตัน หมวกไหมพรม ผ้าคาดตา ชุดหมีพับแขน ผ้าผูกคอสีทองของแก๊ง
  5(item, K, over) {
    const suit = '#7d55b8', deep = '#4b2f7a', gold = '#ffc93c', tan = '#d9a066', skin = '#dc9f72', knit = '#33284e', white = '#fff3dc', b = K.b;
    body(b, { sleeve: suit, fore: skin, thigh: suit, shin: suit, fist: tan, fist2: '#b87f4a', cuff: deep, shoe: '#5b3a2c', sole: white, shoe2: gold, ...over }, K, { fist: tan, thigh: [[.001, -.075], [.09, -.06], [.128, 0], [.130, .08], [.112, .22], [.092, .33], [.001, .375]], shin: [[.001, -.03], [.078, -.02], [.094, .06], [.090, .17], [.094, .245], [.070, .262], [.001, .27]] }); K.gear();
    hips(b, suit, 1.10); chest(b, suit, 1.12); neck(b, skin);
    b.add(K.tube, '#5b3a2c', { at: [0, .085, 0], scale: [.176, .050, .144] }).add(new T.BoxGeometry(.066, .058, .026), gold, { at: [0, .085, .142], line: .6 });
    // ซิปหน้า กระเป๋า ตราหมวกทรงสูงของแก๊ง
    b.add(new T.BoxGeometry(.018, .29, .016, 1, 4, 1), gold, { bone: 1, at: [0, .165, .148], rot: [.14, 0, 0], line: .4 }); for (const s of [-1, 1]) K.sheet(b, (u, v) => { const a = s * (.42 + u * .42), r = .200 - v * .012 + .020; return [Math.sin(a) * r, .270 - v * .095, Math.cos(a) * r * .78]; }, [3, 2], deep, deep, { bone: 1, th: .010, line: .6 });
    b.add(K.tube, gold, { bone: 1, at: [0, .262, -.168], rot: [Math.PI / 2 - .10, 0, 0], scale: [.082, .016, .082], line: .6 }).add(new T.BoxGeometry(.066, .062, .02), deep, { bone: 1, at: [0, .272, -.182], line: .3 }).add(new T.BoxGeometry(.112, .016, .02), deep, { bone: 1, at: [0, .236, -.180], line: .3 });
    b.add(hoop(.118, .036, 14), gold, { bone: 1, at: [0, .405, .004], rot: [.12, 0, 0] }).add(K.sweep([[0, .41, .115], [0, .35, .172], [0, .27, .172]], [[.085, .020], [.066, .016], [.004, .006]], { seg: 4, n: 6, up: [0, 0, 1] }), gold, { bone: 1 });
    for (const s of [-1, 1]) b.add(K.sweep([[s * .03, .405, -.13], [s * .06, .37, -.21], [s * .09, .30, -.27]], [[.016, .012], [.036, .010], [.004, .006]], { seg: 4, n: 6, up: [.8, .4, 0] }), gold, { bone: 1, sway: flow(-.13, .3), line: .7 });
    head(b, K, 6, skin, 1.05, 1.24);
    // หมวกไหมพรมพับขอบ จอนสั้น
    b.add(prof([[.001, .0], [.226, .0], [.226, .07], [.196, .145], [.120, .200], [.050, .216], [.001, .218]], 18), knit, { bone: 2, at: [0, .325, -.022] }).add(prof([[.224, -.032], [.244, -.026], [.244, .028], [.224, .034]], 20), suit, { bone: 2, at: [0, .345, -.022], rot: [.10, 0, 0] }).add(K.ball, gold, { bone: 2, at: [0, .555, -.022], scale: [.040, .036, .040], line: .7 });
    b.add(K.ball, '#2a1d26', { ...HAIR, at: [0, .235, -.075], scale: [.206, .13, .158] }); for (const s of [-1, 1]) lock(b, K, [[s * .196, .31, .03], [s * .210, .25, .045], [s * .202, .175, .055]], [.03, .034, .010], [.02, .018, .006], '#2a1d26', { up: [s, 0, .2] });
    return b.done();
  },
};
