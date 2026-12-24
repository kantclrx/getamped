// ร่างตื่นพลังของดาบวิญญาณขี้งอน: "พญาแมวตาตะวัน"   ชิ้นเดิมทุกอย่าง แต่เจ้าถ่านติดไฟแล้ว ในตัวดำๆ มีตะวันดวงหนึ่ง มองเห็นผ่านช่องตา
// ลายเซ็น = รอยฟันหนึ่งครั้งคือตาแมวหนึ่งดวง: เนื้อดำขอบขาว ลืมออกเห็นสีส้มข้างใน แล้วหลับ   ท่าหนึ่งมีรูปใหญ่รูปเดียว สีแบน ขอบคม แทบไม่มีเศษ
// ที่ห้ามหาย: หน้าแมวกับสีหน้าเดิม รอยข่วนสามแฉก (อยู่ที่หางของรอยฟัน) ขาวดำ และจังหวะเดิมทุกท่า   กติกาอยู่ใน soul.js ไม่รู้จักไฟล์นี้
import base, { look, face, mood, mould, aim, link, tuck, cats, BILL, hum } from './soul.view.js';
import { covers } from '../crew.js'; import { shared as S_ } from '../look.js'; import { FULLM, RELEASE, SULK, CALL, HUSH, NIGHT, FLY } from './soul.js'; import { span } from '../ground.view.js'; import { MOVES as MV } from '../moves.js';
const INK = '#100c14', PAPER = '#fbfaf4', SUN = '#ff5a1f', HOT = '#ffe08a', TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a), ease = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); }, lerp = (a, b, u) => a + (b - a) * u, hump = u => u <= 0 || u >= 1 ? 0 : Math.sin(u * Math.PI), back = u => { u = clamp(u, 0, 1) - 1; return 1 + 2.7 * u * u * u + 1.7 * u * u; };
const SEAT = [], seat = i => SEAT[i] ||= { in: -1, rd: -1, night: 0, dawn: 0, snap: -99, big: 0, n: 0, puff: 0 };
const FRAME = { t: 0, by: null }; // impact frame ของร่างนี้: โลกเหลือแค่ช่องตา
const crowd = w => w.f.length > 2, lead = (w, i) => !crowd(w) || i === 0, near = (w, i) => !crowd(w) || i === 0 || !w.f[0].out && w.f[i].tg === 0;
// เปิดตัว: อยู่ในช่วงนับก่อนเริ่มยก (75 tick) ที่ทุกคนขยับไม่ได้อยู่แล้ว กดปุ่มอะไรก็ข้าม   ยกถัดๆ ไปเหลือแค่แผงคอฟูวูบเดียว
const LEN = 75, HIT = 24, SHUT = 50, LANDS = 58;

/* ---------- ท่าทาง: ท่าต่อสู้เท่าร่างเดิม ต่างที่เปิดตัว ยืนรอ และชนะ   wo 3 = ดาบลอยเองข้างตัว ---------- */
const P = base.poses, order = ['h', 'hr', 'c', 'n', 'R', 'L', 'r', 'l'];
const flat = p => { const o = new Float32Array(36); order.forEach((k, i) => p[k] && o.set(p[k], i * 3)); o[24] = p.rp || 0; o[25] = p.lp || 0; o[26] = o[27] = 1; if (p.W) o.set(p.W, 32); o[35] = p.wo || 0; return o; };
const mixTo = (out, p, u) => { if (u <= 0) return; for (let i = 0; i < 36; i++) if (i !== 26 && i !== 27) out[i] += (p[i] - out[i]) * u; };
const HUSHED = flat({ h: [0, .60, 0], hr: [.05, 0, 0], c: [.26, 0, 0], n: [.42, 0, 0], R: [-.04, 1.00, .40], L: [.05, .86, .40], r: [-.22, .09, -.10], l: [.22, .09, .10], W: [0, 1, .04] });
const STARE = flat({ h: [0, .78, 0], hr: [0, 0, 0], c: [-.12, 0, 0], n: [-.06, 0, 0], R: [-.62, 1.06, .12], L: [.58, .98, .10], r: [-.30, .09, -.10], l: [.30, .09, .10], W: [-.55, -.60, .35] });
const LOAF = flat({ h: [0, .30, -.06], hr: [-.42, .10, 0], c: [.02, .10, 0], n: [.18, -.15, .10], R: [-.26, 1.24, -.26], L: [.62, .72, -.24], r: [-.20, .10, .66], l: [.20, .09, .30], rp: -.5, lp: 0, W: [.12, 1, -.10], wo: 3 });
const FACE = flat({ h: [.30, .84, 0], hr: [0, -.25, 0], c: [-.04, -.25, 0], n: [.02, .32, .06], R: [-.36, .46, .12], L: [.66, .84, .08], r: [.12, .09, -.02], l: [.56, .09, .06], W: [-.10, 1, 0], wo: 4 });
const poses = { ...P, adjust(out, f, t, time) {
  if (!f.buf) { mixTo(out, FACE, 1); return; } // ถ่ายรูปประจำตัว: ชูดาบข้างหน้า เห็นหัวแมวกับแผงคอเต็มๆ
  const e = SEAT[f.id]?.in ?? -1; if (e >= 0 && f.st === 'idle') { if (!SEAT[f.id].long) return; mixTo(out, HUSHED, ease(e / 8) * (1 - ease((e - HIT + 2) / 5))); mixTo(out, STARE, ease((e - HIT + 2) / 5) * (1 - ease((e - 56) / 15))); return; }
  if (f.st === 'idle' && f.k && !f.k.off && !f.k.rel && f.k.m >= 25 && t % 250 > 222) { const u = (t % 250 - 222) / 28, r = ease(u) * TAU, y = out[33], z = out[34]; out[33] = y * Math.cos(r) - z * Math.sin(r); out[34] = y * Math.sin(r) + z * Math.cos(r); out[14] += .16 * hump(u); return; } // ควงดาบหนึ่งรอบ
  if (f.st !== 'win') { P.adjust(out, f, t, time); return; }
  const u = ease(t / 22), b = Math.sin(time * 1.7) * .02; mixTo(out, LOAF, u); out[1] += b * u; out[16] += b * 2 * u; out[15] += Math.sin(time * 5) * .03 * u; out[9] += b * 2;
} };

/* ---------- อนุภาค: ใหญ่ชิ้นเดียว สีแบน   vA = สีข้างใน vB = เนื้อดำ ---------- */
const Wc = 'vec3(.985, .98, .955)', Kc = 'vec3(.063, .047, .078)', Sc = 'vec3(1., .353, .122)', Hc = 'vec3(1., .878, .541)';
const particles = {
  // พระจันทร์เสี้ยวหนึ่งวง ปลายหางแยกเป็นสามเล็บ แกนกลางลืมเป็นสีส้มแล้วหลับ   เครื่องหมายของ s = ทิศ ขนาดของ s = เริ่มตรงไหนของวง
  sol_cut: `float g = s < 0. ? -1. : 1., q = mod(g * an + abs(s) * 6.28318 + 6.28318, 6.28318), H = 3.7 * (1. - pow(1. - min(1., t / .30), 3.)), Z = 3.7 * smoothstep(.26, .92, t), u = (q - Z) / max(.001, H - Z), y = .98 - r, W = .37 * sin(pow(clamp(u, 0., 1.), 1.3) * 3.1416), v = clamp(y / max(W, .001), 0., 1.), d = max(max(-y, y - W), (abs(fract(v * 3.) - .5) * .70 - u) * .30), op = sin(clamp((t - .04) / .80, 0., 1.) * 3.1416);
    a = step(0., u) * step(u, 1.) * sm(d); c = mix(${Wc}, vB, sm(d + .034)); float e = abs(y - W * .48) - W * .21 * op; c = mix(c, vA, sm(e) * step(.04, op) * step(.16, u));`,
  // ตาเรียว: ยาวตามแนวฟันหรือแนวพุ่ง หัวป้านปลายหางเรียว   s ลบ = ลืมจ้า ใช้ตอนโดน
  sol_slit: `float x = p.x * .5 + .5, h = .96 * pow(max(0., sin(pow(x, 1.45) * 3.1416)), .85) * (1. - smoothstep(.45, 1., t)), y = abs(p.y); a = sm(y - h) * step(x, smoothstep(0., .16, t) * 1.02); vec3 w = s < 0. ? vec3(.84, .56, .30) : vec3(.76, .40, .16); c = mix(s < 0. ? vB : ${Wc}, s < 0. ? vA : vB, sm(y - h * w.x)); c = mix(c, s < 0. ? ${Hc} : vA, sm(y - h * w.y)); c = mix(c, s < 0. ? vec3(1.) : ${Hc}, sm(y - h * w.z));`,
  // ตาแมวลืมหลังคนโดน: เปลือกตาดำ ขาวเส้นเดียว ส้มแบน วงอ่อนตรงกลาง   โผล่เต็มทันที แล้วหรี่ปิด
  sol_eye: `float op = 1. - smoothstep(.42, 1., t), w = pow(max(0., 1. - p.x * p.x), .72), y = p.y - p.x * .10 * op, h = w * (.86 * op + .02), d = abs(y) - h; a = sm(d - .10 * min(1., w * 4.)); c = mix(${Wc}, vB, sm(d - .055 * min(1., w * 4.))); c = mix(c, vA, sm(d + .02)); c = mix(c, ${Hc}, sm(max(length(vec2(p.x * 1.85, y)) - .72, d + .02)));`,
  // แมวดำกระโจน (หันขวา)
  sol_cat: `vec2 q = p * vec2(1.62, 1.0); float d = (length((q - vec2(-.08, .02)) / vec2(.74, .29)) - 1.) * .29; vec4 S[7] = vec4[7](vec4(.46, -.06, 1.30, -.30), vec4(.40, -.12, 1.02, -.56), vec4(-.56, -.02, -1.20, -.52), vec4(-.50, -.08, -.92, -.70), vec4(-.68, .10, -1.10, .28), vec4(-1.10, .28, -1.34, .74), vec4(.40, .10, .74, .26));
    for (int i = 0; i < 7; i++) { vec2 e = S[i].zw - S[i].xy, w = q - S[i].xy; float k = clamp(dot(w, e) / dot(e, e), 0., 1.); d = min(d, length(w - e * k) - (i > 5 ? .20 : mix(.15, .075, k))); } vec2 m = q - vec2(.86, .32); d = min(d, length(m * vec2(.95, 1.05)) - .25); for (int i = 0; i < 2; i++) { vec2 z = m - (i < 1 ? vec2(-.17, .20) : vec2(.09, .24)); z.x += z.y * .35; d = min(d, max(abs(z.x) * 1.5 + z.y * .55 - .13, -z.y - .08)); }
    a = sm(d - .055) * step(mix(-1.7, 1.7, smoothstep(.50, 1., t)), q.x); c = mix(${Wc}, vB, sm(d)); vec2 y = m - vec2(.10, .02); c = mix(c, vA, sm(max(length(y) - .10, y.y - .03 - y.x * .3))); c = mix(c, vA, sm(max(abs(q.y - .03 + .10 * q.x * q.x) - .055 * (1. - abs(q.x + .05) * 1.7), -1.)));`,
  // อุ้งเท้าประทับ   s บวก = มีรอยเล็บสามเส้นลากไปข้างหน้า
  sol_paw: `vec2 z = s > 0. ? vec2(p.x * 1.55, (p.y + .42) * 1.75) : p, q = vec2(abs(z.x), z.y); float dd = length((z - vec2(0., -.26)) * vec2(.86, 1.05)) - .38, b = dd + .02; dd = min(dd, length((q - vec2(.21, .50)) * vec2(1.25, 1.)) - .20); dd = min(dd, length((q - vec2(.60, .20)) * vec2(1.25, 1.)) - .19); b = min(b, dd + .02);
    float cl = 1e3; if (s > 0.) { vec2 k = vec2(q.x > .26 ? q.x - .56 : z.x, z.y - (q.x > .26 ? .56 : .84)); float L = q.x > .26 ? 1.25 : 1.60, u = k.y / L; cl = max(abs(k.x) - .13 * (1. - u) * smoothstep(-.02, .12, u), max(-k.y, k.y - L * smoothstep(0., .10, t))); }
    dd = min(dd, cl); float gone = smoothstep(.66, 1., t); a = sm(dd - .10 + gone * .5); c = mix(${Wc}, vB, sm(dd - .055)); c = mix(c, vA, sm(min(b + .05, cl + .035)));`,
  // แผงคอ: ขนแหลมรอบวง สั้นยาวสลับ   s ลบ = วงหุบเข้า (เรียกแมว)
  sol_mane: `float n = an / 6.28318 * 12. + r * .55, tip = 1. - abs(fract(n) - .5) * 2., R = mix(.60, mod(floor(n), 2.) > .5 ? 1.04 : .86, tip), in_ = s < 0. ? .42 : smoothstep(.10, 1., t) * 1.04, d = max(r - R, in_ - r); a = sm(d); c = mix(${Wc}, vB, sm(d + .035)); c = mix(c, vA, sm(max(r - mix(.50, R - .13, .92), in_ + .06 - r)));`,
  sol_ash: `float m = abs(p.x) * .8 + abs(p.y); a = sm(m - .9); c = mix(vB, vA, step(0., p.x + p.y * .4));`,
};

/* ---------- เสียง: ทุ้มกว่าเดิม คมน้อยลงแต่หนักขึ้น เสียงครางของแมวตัวใหญ่ จำนวนเสียงต่อครั้งไม่เกินเดิม ---------- */
const snd = {
  cut(S, v = .4) { if (!S.ready()) return; S.noise(6400, 1300, .09, v, { q: .9, wet: .25 }); S.tone(190, 62, .13, v * 1.1, { type: 'triangle', dirty: false }); },
  purr(S, v = .2, d = .5, at = 0) { if (!S.ready()) return; S.tone(58, 44, d, v, { type: 'sawtooth', at, a: .06, wet: .3 }); S.noise(300, 170, d, v * .8, { at, a: .08, q: 1.4, wet: .4 }); },
  mrow(S, k = 1, v = .2, at = 0) { if (!S.ready()) return; S.tone(300 * k, 470 * k, .10, v, { at, type: 'sawtooth', wet: .3, a: .02 }); S.tone(470 * k, 190 * k, .30, v, { at: at + .09, type: 'sawtooth', wet: .5 }); S.noise(900 * k, 500 * k, .34, v * .5, { at, a: .05, q: 1.6, wet: .4 }); },
  gong(S, big) { if (!S.ready()) return; for (const [f, d] of [[523, .9], [1245, .6], [2349, .35]]) S.tone(f, f * .996, big ? d * 2 : d, .13, { dirty: false, wet: .9 }); S.noise(5200, 2400, .03, .35, { q: 1.4 }); },
  open(S, v = .5) { if (!S.ready()) return; S.noise(180, 2600, .22, v, { a: .10, q: .8, wet: .5 }); S.tone(46, 74, .5, v, { type: 'triangle', dirty: false, wet: .3 }); },
};

let tint = null; const paint = V => tint ||= Object.fromEntries(Object.entries({ s: SUN, k: INK, w: PAPER, h: HOT }).map(([n, c]) => [n, new V.T.Color(c)]));
const vec = (V, x, y, z) => new V.T.Vector3(x, y, z);
const F = { // รูปใหญ่ชิ้นเดียวของแต่ละท่า
  arc(V, f, y, k, R, g, life, o = {}) { const c = paint(V); V.fx.add({ k: 'sol_cut', p: vec(V, f.x + Math.sin(f.face) * k, f.y + y, f.z + Math.cos(f.face) * k), mode: 'ground', rot: Math.PI / 2 - f.face, s: g * .027, w: R, h: R, life, ca: c.s, cb: c.k, z: 7, sw: 1, ...o }); },
  wall(V, f, y, k, R, life, o = {}) { const c = paint(V); V.fx.add({ k: 'sol_cut', p: vec(V, f.x + Math.sin(f.face) * k, f.y + y, f.z + Math.cos(f.face) * k), n: vec(V, Math.cos(f.face), 0, -Math.sin(f.face)), mode: 'wall', s: .096, w: R, h: R, life, ca: c.s, cb: c.k, z: 7, sw: 1, ...o }); },
  slit(V, p, d, l, h, life, o = {}) { const c = paint(V); V.fx.add({ k: 'sol_slit', p, dir: d, mode: 'cone', w: l, h, life, s: .5, ca: c.s, cb: c.k, z: 8, ...o }); },
  mane(V, p, a, b, life, o = {}) { const c = paint(V); V.fx.add({ k: 'sol_mane', p, w: a, h: a, w1: b, h1: b, life, s: .5, ca: c.s, cb: c.k, z: -2, ...o }); },
  paw(V, p, a, life, o = {}) { const c = paint(V); V.fx.add({ k: 'sol_paw', p, w: a * .7, h: a * .7, w1: a, h1: a, life, s: -.5, ca: c.s, cb: c.k, z: 7, ...o }); },
  ash(V, p, d, n, sp = 1) { const c = paint(V); for (let i = 0; i < n * V.fx.q; i++) { const s = rnd(.05, .10); V.fx.add({ k: 'sol_ash', p, v: vec(V, d.x * rnd(2, 5) + rnd(-2, 2), rnd(1.5, 5), d.z * rnd(2, 5) + rnd(-2, 2)).multiplyScalar(sp), g: 13, drag: 1.2, w: s, h: s * 1.5, rot: rnd(0, 6), dr: rnd(-12, 12), life: rnd(.25, .45), ca: i % 3 ? c.s : c.w, cb: c.k, z: 7.6 }); } },
  behind(V, x, y, z, k) { const q = V.cam.position, dx = x - q.x, dz = z - q.z, l = Math.hypot(dx, dz) || 1; return vec(V, x + dx / l * k, y, z + dz / l * k); },
};
const side = (V, f) => { const e = V.cam.matrixWorld.elements; return Math.sin(f.face) * e[0] + Math.cos(f.face) * e[2] >= 0 ? 1 : -1; }, foe = i => i ? 1 : 0;

export default {
  ...base, id: 'soul_wake', of: 'soul', wake: true, name: 'พญาแมวตาตะวัน', colors: [SUN, INK, PAPER], dark: '#3a1408', portrait: .12, poses, particles, trail: { width: .14, kind: 0 },
  /* ---------- ดาบ: หัวแมวใหญ่ขึ้นมีแผงคอ กลางใบมีรอยแยกเห็นไฟ โกร่งอุ้งเท้ากางเล็บ หางมีพู่ไฟ   กระดูก 16 = แผงคอ ตอนแมวออกมาบานเป็นกรงเล็บยักษ์ ---------- */
  gear(b, { T, ball, tube }) {
    const B = { bone: 15 }, ex = (pts, d, c, o = B) => { const g = new T.ExtrudeGeometry(new T.Shape(pts.map(p => new T.Vector2(...p))), { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); b.add(g, c, o); }, both = q => [...q, ...q.slice().reverse().map(([x, y]) => [-x, y])];
    b.add(tube, INK, { ...B, at: [0, -.04, 0], scale: [.038, .30, .038] }); for (const y of [-.13, -.05, .03]) b.add(tube, PAPER, { ...B, at: [0, y, 0], scale: [.043, .028, .043] });
    for (const s of [-1, 1]) { b.add(ball, INK, { ...B, at: [s * .135, .135, 0], scale: [.100, .076, .080] }); for (const [u, r] of [[-.055, .25], [0, 0], [.055, -.25]]) ex([[-.024, 0], [0, .150], [.024, 0]], .030, u ? PAPER : SUN, { ...B, at: [s * .140 + u, .185, 0], rot: [0, 0, r] }); } b.add(ball, SUN, { ...B, at: [0, .135, .050], scale: [.060, .060, .045] }); b.add(ball, INK, { ...B, at: [0, .135, .088], scale: [.014, .044, .014] });
    ex(both([[-.082, .18], [-.108, .46], [-.092, .80], [-.172, .90], [-.205, 1.04], [-.235, 1.36], [-.090, 1.20]]), .034, PAPER); ex(both([[-.054, .18], [-.078, .46], [-.062, .82], [-.138, .92], [-.170, 1.04], [-.198, 1.275], [-.076, 1.160]]), .056, INK);
    ex(both([[0, .26], [-.034, .44], [-.034, .62], [0, .82]]), .066, SUN); ex(both([[0, .34], [-.013, .46], [-.013, .62], [0, .74]]), .074, HOT); // รอยแยกกลางใบ
    for (const s of [-1, 1]) for (const z of [-.030, .030]) { b.add(ball, SUN, { ...B, at: [s * .078, 1.030, z], rot: [0, 0, s * .42], scale: [.056, .038, .012] }); b.add(ball, INK, { ...B, at: [s * .074, 1.030, z * 1.28], scale: [.010, .032, .008] }); ex([[-.030, 0], [0, .10], [.030, 0]], .062, SUN, { ...B, at: [s * .150, 1.135, 0], rot: [0, 0, -s * .20] }); }
    const tail = [[0, -.20], [.03, -.29], [.10, -.36], [.19, -.37], [.27, -.31], [.30, -.22]]; tail.forEach((p, i) => { b.add(ball, INK, { ...B, at: [p[0], p[1], 0], scale: [.036, .042, .036] }); if (i) b.add(ball, INK, { ...B, at: [(p[0] + tail[i - 1][0]) / 2, (p[1] + tail[i - 1][1]) / 2, 0], scale: [.034, .038, .034] }); });
    ex([[-.075, 0], [-.10, .09], [-.055, .08], [-.03, .20], [.02, .10], [.075, .15], [.075, .03], [0, -.05]], .05, SUN, { ...B, at: [.305, -.20, 0], rot: [0, 0, -.15] });
    // ถุงเท้าลายทางใส่ดาบ ใบเดิม
    const V = T.Vector3, fwd = new V(.12, -.42, -.9).normalize(), at = k => [.17 + fwd.x * k, -.02 + fwd.y * k, .10 + fwd.z * k], H = { bone: 0, rot: new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new V(0, 1, 0), fwd)).toArray().slice(0, 3) };
    for (let i = 0; i < 6; i++) b.add(new T.BoxGeometry(.074, .125, .17 + i * .008), i % 2 ? PAPER : INK, { ...H, at: at(.08 + i * .12) }); b.add(ball, INK, { ...H, at: at(.76), scale: [.05, .08, .11] }); b.add(new T.BoxGeometry(.088, .05, .19), SUN, { ...H, at: at(.03) });
    // แผงคอ/กรงเล็บ: เจ็ดเล่มรอบหัวแมว สามเล่มหน้ายาวสุด
    const K = { bone: 16 }, nail = (w, l) => { const L = [], Q = []; for (let i = 0; i <= 7; i++) { const u = i / 7, bx = -.16 * u * u, hw = w * (1 - u) ** .8 + .002; L.push([bx - hw, u * l]); Q.push([bx + hw, u * l]); } return [...L, ...Q.reverse()]; };
    for (const [r, l, w] of [[.40, 1.0, .125], [0, 1.18, .135], [-.40, 1.0, .125], [1.02, .66, .115], [-1.02, .66, .115], [1.68, .50, .10], [-1.68, .50, .10]]) { const o = { ...K, at: [-Math.sin(r) * .10, Math.cos(r) * .10, 0], rot: [0, r < 0 ? Math.PI : 0, Math.abs(r)] }; ex(nail(w, l), .018, INK, o); ex(nail(w * .66, l * .90), .032, SUN, o); if (l > .9) ex(nail(w * .26, l * .66), .042, HOT, o); }
  },
  weapon(a, X) {
    const { T, P, R, M, k } = X, wo = P[35], w = a.sol ||= { g: new T.Vector3(), d: new T.Vector3(), x: new T.Vector3(), m: new T.Matrix4() }; base.weapon(a, X); const time = a.time || 0;
    if (wo > 3.5) { w.g.set(-.36, .44, .10).applyMatrix4(R); w.d.set(-.06, 1, 0).transformDirection(R); w.x.set(-.15, 0, 1).transformDirection(R); aim(M[15], w.g, w.d, w.x); M[15].multiply(w.m.makeScale(.92, .92, .92)); } // รูปประจำตัว: หันหน้าแมวบนใบดาบเข้ากล้อง
    else if (wo > 0) { const u = clamp(wo / 3, 0, 1); w.g.set(1.02, .52 + Math.sin(time * 1.7) * .05, .10).applyMatrix4(R); w.d.set(.16, 1, -.05).transformDirection(R); w.x.set(1, 0, 0).transformDirection(R); w.g.lerp(a.hilt, 1 - u); aim(M[15], w.g, w.d, w.x); } // ชนะ: ดาบลอยนั่งเป็นเพื่อนข้างๆ
    const g = a.grow < .02 ? 0 : a.grow, calm = k?.off > 0 ? .20 : a.sheath ? .0001 : .30 + .10 * Math.min(1, (k?.m ?? 100) / FULLM) + (k?.m >= FULLM ? .03 * Math.sin(time * 9) : 0) + (a.maneUp || 0) * .12, s = lerp(calm, k?.rel < 50 && k?.rel > 0 ? 1.0 + .08 * Math.sin(time * 12) : 1.08, g);
    M[16].copy(M[15]).multiply(w.m.makeTranslation(0, 1.05, 0)).multiply(w.m.makeScale(s, s, s));
  },
  // โดนแรง = ตาแมวลืมข้างหลังคนโดน ตัวคนโดนเป็นรูม่านตา แล้วหลับ   บางท่ามีรูปใหญ่ของมันเองตรงนั้นแล้ว (อุ้งเท้า แมวกระโจน ตาตามแนวฟัน)
  cel: { a: HOT, b: SUN, g: PAPER, trail: '', draw(fx, e, p, d, S, lv, tint) {
    if (lv > 2 && !fx.soft) FRAME.t = .13; if (['soul_x', 'soul_y', 'soul_l', 'soul_v', 'soul_d'].includes(e.move)) return;
    const V3 = p.constructor, q = (this.side = -(this.side || 1)) * .42, V = { fx, T: { Vector3: V3, Color: tint.constructor }, cam: fx.cam }, c = paint(V); fx.add({ k: 'sol_eye', p: F.behind(V, p.x, p.y, p.z, .62), dir: new V3(d.x + .001, q, d.z).normalize(), mode: 'cone', w: S * 1.12, h: S * .60, life: [0, 0, .27, .36, .46][lv], ca: c.s, cb: c.k, z: 6 });
  } },
  hitFx(fx, e, { p, d, S, lv }) { // ลุคเดิม (ยังไม่เปิดลุคใหม่) รูปเดียวกัน
    const V = { fx, T: { Vector3: p.constructor, Color: this.tint[0].constructor }, cam: fx.cam }; if (lv < 2) F.slit(V, p, d.clone().setY(this.cel.up = -(this.cel.up || .9)).normalize(), S * .85, .13, .16, { s: -.5, z: 8.6 }); else this.cel.draw(fx, e, p, d, S * 1.42, lv, this.tint[0]);
    F.ash(V, p, d, [0, 0, 3, 5, 7][lv]); if (lv > 1) fx.dust(e.x, e.z, lv, 3, .22); return true;
  },
  swing(V, e, m) {
    const S = V.snd, id = e.move; if (id === 'soul_s') { snd.purr(S, .22, .4); hum.draw(S, .14); return true; } if (id === 'soul_c') { snd.purr(S, .26, .8); return true; } if (id === 'soul_S' || id === 'soul_u') { snd.purr(S, id === 'soul_u' ? .3 : .16, .5); hum.draw(S, .16); return true; }
    if (id === 'soul_b') { snd.mrow(S, .8, .10); V.tag({ x: V.w.f[e.id].x, y: 1.2, z: V.w.f[e.id].z }, 'ขอโทษครับท่าน…', foe(e.id)); return true; } if (id === 'soul_k') { snd.mrow(S, 1.2, .14); return true; } if (id === 'soul_p') { snd.gong(S); return true; }
    if (id === 'soul_r') { snd.mrow(S, 1.1, .20); return true; } snd.cut(S, .24 + m.lv * .07); S.swing(m.lv); return true;
  },
  move(V, f, a, t, id) {
    const c = paint(V), { fx } = V, S = V.snd, x = Math.sin(f.face), z = Math.cos(f.face), fw = vec(V, x, 0, z), at = (y, k) => vec(V, f.x + x * k, f.y + y, f.z + z * k);
    if (id === 'soul_1' && t === 6) F.arc(V, f, 1.08, .20, 1.45, 1, .20); if (id === 'soul_2' && t === 7) F.arc(V, f, 1.18, .20, 1.55, -1, .22);
    if (id === 'soul_3' && t === 11) F.slit(V, at(1.2, 1.25), fw, 1.35, .26, .19, { sw: 1 });
    if (id === 'soul_s') { if (t === 19) fx.add({ k: 'cross', p: a.tipp || at(1, 0), w: .6, h: .4, life: .16, ca: c.w, cb: c.s, z: 9 }); if (t === 23) { F.wall(V, f, 1.15, .15, 2.10, .32); snd.cut(S, .55); snd.mrow(S, .7, .16, .03); S.swing(2); fx.dust(f.x + x, f.z + z, 3, 3, .22, f.face); V.shake(.25); } }
    // เรียก: เส้นตาที่หลับอยู่ข้างหลังยาวขึ้นเรื่อยๆ (อยู่ใน field) กับเสียงไล่ขึ้นสามขั้น
    if (id === 'soul_c') { if (t === 8) V.tag({ x: f.x, y: 2.2, z: f.z }, 'ถ่าน…', foe(f.id)); if (t === 26) V.tag({ x: f.x, y: 2.2, z: f.z }, 'ถ่านนน ตื่น!', foe(f.id)); if (t === 2 || t === 16 || t === 30) { snd.purr(S, .16 + t * .004, .22); if (S.ready()) S.tone(196 * 1.26 ** (t / 14), 200 * 1.26 ** (t / 14), .22, .12, { type: 'triangle', dirty: false, wet: .4 }); } }
    if (id === 'soul_d' && t === 8) { const d = side(V, f); fx.add({ k: 'sol_cat', p: at(1.22, .75), v: vec(V, x * 6, 0, z * 6), drag: 5, w: d * 2.05, h: 1.27, pull: -.9, life: .27, ca: c.s, cb: c.k, z: 7 }); fx.dust(f.x, f.z, 4, 3.5, .22, f.face + Math.PI); snd.mrow(S, 1.5, .10); }
    if (id === 'soul_r') { if (t === 13) { S.swing(2); fx.dust(f.x, f.z, 5, 3, .22); mood(f.id, 'yay', V.w.tick + 26); if (!f.id) V.tag({ x: f.x, y: 1.5, z: f.z }, 'เดี๋ยววว!', 0); } if (t > 13 && t < 37 && t % 6 === 0) snd.cut(S, .13); if (t === 38) { fx.dust(f.x, f.z, 6, 3.4, .26); S.land?.(6); } }
    if (id === 'soul_j' && t > 4 && t < 22 && t % 6 === 0) snd.cut(S, .22);
    if (id === 'soul_v' && !f.landed) { if (t === 2) { mood(f.id, 'mad', V.w.tick + 60); snd.purr(S, .28, .3); } if (t === 12) { snd.mrow(S, .6, .26); snd.cut(S, .3); } } if (id === 'soul_v' && f.landed && t === MV.soul_v.len - f.stun + 7) V.tag({ x: f.x, y: 1.2, z: f.z }, 'ดึงไม่ออก!', foe(f.id));
    if (id === 'soul_q' && t === 5) { F.wall(V, f, 1.15, .2, 1.85, .28); snd.cut(S, .5); }
    if (id === 'soul_l' && t === 8) { F.paw(V, F.behind(V, f.x + x * 1.25, f.y + 1.12, f.z + z * 1.25, .6), 1.02, .26, { rot: side(V, f) * -.35 }); if (S.ready()) S.noise(1500, 600, .07, .9, { q: .6 }); }
    if ((id === 'soul_A' && t === 7) || (id === 'soul_B' && t === 8)) { F.arc(V, f, id === 'soul_A' ? 1.0 : 1.2, .1, 2.55, id === 'soul_A' ? 1 : -1, .28); snd.cut(S, .55); }
    if (id === 'soul_C') { if (t === 13 || t === 17) snd.cut(S, .5); if (t === 15) fx.dust(f.x, f.z, 6, 5, .26); }
    tuck(a, id, t);
  },
  slam(V, e) { // ป้าบ! อุ้งเท้ากับเล็บสามเส้นเป็นรอยเดียวกัน เห็นไฟอยู่ใต้พื้น
    const f = V.w.f[e.id]?.face || 0, S = V.snd; if (S.ready()) { S.tone(130, 44, .22, .9, { type: 'triangle', dirty: false }); S.noise(600, 200, .12, .8, { q: .5 }); S.noise(5200, 1800, .07, .34, { at: .05, q: 1.6 }); S.noise(5200, 1800, .07, .26, { at: .10, q: 1.6 }); }
    F.paw(V, vec(V, e.x + Math.sin(f) * .75, .06, e.z + Math.cos(f) * .75), 2.05, .85, { mode: 'ground', s: .5, z: 8, rot: -f, w: 2.05, h: 2.05 }); F.ash(V, vec(V, e.x, .3, e.z), { x: 0, z: 0 }, 5); V.shake(.3);
  },
  tick(V, f, a) {
    link(V, f, a, false); const k = f.k, w = V.w, q = seat(f.id), S = V.snd; q.calm = V.calm || !V.opt.flash; if (!k) return;
    if (w.phase === 'ready' && !w.practice) { // เปิดตัว: ตาดวงยักษ์ลืมข้างหลัง เจ้าของยืนเป็นรูม่านตา
      if (q.rd !== w.round + w.seed * 9) { q.rd = w.round + w.seed * 9; q.skip = 0; } q.long = w.round === 1; if (Object.values(f.buf).some(v => v > 0)) q.skip = 1; const t = q.in = q.skip ? -1 : w.pt;
      if (q.long) { if (t === 4) snd.purr(S, .2, .6); if (t === HIT) { snd.open(S, .7); snd.mrow(S, .5, .3, .06); V.shake(.3); V.hitAt.set(f.x, 1.7, f.z); } if (t === SHUT) hum.draw(S, .2); if (t === LANDS) { snd.gong(S); q.puff = 1; } } else if (t === 12) { q.puff = 1; snd.mrow(S, .8, .16); }
    } else q.in = -1; if (q.in >= LEN) q.in = -1; q.puff = Math.max(0, q.puff - .03); a.maneUp = q.puff;
    if (k.off > 0 && !k.fly && w.tick % 50 === 0) { const c = paint(V); V.fx.add({ k: 'soul_vein', p: vec(V, k.x + .3, 2.35, k.z), v: vec(V, 0, .6, 0), w: .12, h: .12, w1: .24, h1: .24, life: .5, ca: c.s, cb: c.k, z: 9 }); snd.purr(S, .10, .2); }
    if (k.off === 0 && !k.rel && k.m < 25 && f.st !== 'atk' && w.tick % 34 === 0) snd.purr(S, .10, .14);
    if (f.st === 'win') { if (f.t === 18) snd.mrow(S, .5, .2); if (f.t % 70 === 40) snd.purr(S, .26, .9); }
  },
  ev: {
    mood(V, e) {
      const p = { x: e.x, y: 1.55, z: e.z }, T0 = V.w.tick, S = V.snd; if (e.why === 'new') { mood(e.id, 'yay', T0 + 40); hum.say(S, 392, 588, .10, .12); } else if (e.why === 'again') { mood(e.id, 'mad', T0 + 46); snd.mrow(S, .75, .13); V.tag(p, 'ท่าเดิมอีกแล้ว', foe(e.id)); } else if (e.why === 'miss') mood(e.id, 'meh', T0 + 40);
      if (e.full) { F.mane(V, F.behind(V, e.x, 1.5, e.z, 1.5), .7, 1.3, .36); snd.mrow(S, 1, .22); V.tag(p, 'อารมณ์ดีสุดๆ เรียกได้!', e.id ? 0 : 1); if (!e.id) V.buzz(18); } else if (e.low) { V.tag(p, 'แมวเริ่มงอน', foe(e.id)); snd.purr(S, .22, .3); }
    },
    huff(V, e) { hum.hiss(V.snd, .5); snd.mrow(V.snd, .7, .2, .16); const p = vec(V, e.x, 1.4, e.z); F.slit(V, p, vec(V, e.x2 - e.x, .4, e.z2 - e.z).normalize(), 1.6, .16, .28); F.mane(V, vec(V, e.x, 1.7, e.z), .3, .75, .34, { z: 6 }); V.tag({ x: e.x, y: 1.5, z: e.z }, 'ฮึ! ไม่เล่นด้วยแล้ว', foe(e.id)); if (!e.id) V.buzz([20, 40, 20]); },
    back(V, e) { const S = V.snd, d = vec(V, e.x2 - e.x, 0, e.z2 - e.z); F.slit(V, vec(V, (e.x + e.x2) / 2, 1.4, (e.z + e.z2) / 2), d.clone().normalize(), Math.max(.5, d.length() * .5), .16, .26); hum.draw(S, .3); seat(e.id).puff = 1; if (e.how === 'bonk') { V.acts[e.id].jolt(7, 0); V.acts[e.id].squash = .2; if (S.ready()) { S.tone(900, 420, .06, .5, { type: 'square', dirty: false }); S.noise(1200, 600, .04, .6); } V.tag({ x: e.x2, y: 1.5, z: e.z2 }, 'โป๊ก! หายงอนก็ได้', 1); } else { snd.mrow(S, .9, .16); if (e.how === 'bow') V.tag({ x: e.x2, y: 1.3, z: e.z2 }, 'ก็ได้…', 1); } mood(e.id, e.how === 'self' ? 'meh' : 'yay', V.w.tick + 60); },
    poke(V, e) { F.mane(V, vec(V, e.x, 1.4, e.z), .4, .8, .24, { z: 7 }); snd.cut(V.snd, .4); hum.hiss(V.snd, .4); V.tag({ x: e.x, y: 1.6, z: e.z }, 'อย่าแหย่นะ!', foe(e.id)); },
    snap(V, e) { const o = V.w.f[e.to], d = vec(V, o.x - e.x, 0, o.z - e.z).normalize(); F.slit(V, vec(V, (e.x + o.x) / 2, 1.2, (e.z + o.z) / 2), d, 1.3, .34, .28); F.ash(V, vec(V, e.x, 1.2, e.z), d, 6); snd.cut(V.snd, .6); hum.hiss(V.snd, .7); snd.mrow(V.snd, 1.2, .22, .1); V.shake(.35); V.tag({ x: e.x, y: 1.6, z: e.z }, 'ก็บอกว่าอย่าแหย่!', e.id ? 0 : 1); },
    boing(V, e) { const S = V.snd; mood(e.id, 'yay', V.w.tick + 40); seat(e.id).puff = 1; hum.say(S, 520, 880, .10, .18, .06); if (S.ready()) S.tone(150, 520, .22, .32, { type: 'triangle', dirty: false }); },
    swat(V, e) { F.paw(V, vec(V, e.x, 1.1, e.z), .62, .24); F.ash(V, vec(V, e.x, 1.1, e.z), { x: -e.dx * .4, z: -e.dz * .4 }, 4); snd.cut(V.snd, .5); snd.mrow(V.snd, 1.4, .12); V.shake(.2); V.tag({ x: e.x, y: 1.5, z: e.z }, 'แมวตบทิ้งให้!', e.id ? 0 : 1); mood(e.id, 'yay', V.w.tick + 30); },
    hush(V, e) { if (e.call) F.mane(V, vec(V, e.x, 1.3, e.z), .8, .3, .22, { s: -.5, z: 6 }); snd.mrow(V.snd, 1.5, .20); mood(e.id, 'eek', V.w.tick + 40); if (e.call) V.tag({ x: e.x, y: 1.5, z: e.z }, 'ขัดจังหวะ!', foe(e.id)); },
    // ตาลืมขึ้นข้างหลัง แล้วแมวยักษ์ก้าวออกมา (ตาอยู่ใน field)
    free(V, e) { const S = V.snd; snd.open(S, .9); snd.mrow(S, .45, .5, .05); if (S.ready()) S.tone(62, 44, 1.1, .7, { wet: .5 }); V.hitAt.set(e.x, 1.7, e.z); Object.assign(seat(e.id), { born: V.w.tick, of: V.w }); F.ash(V, vec(V, e.x, 1.2, e.z), { x: 0, z: 0 }, 6, 1.4); if (!V.fx.soft) FRAME.t = .16; V.flash([[-1, 90]]); V.lines(.7, 2.8); V.shake(.5); V.call(e.id ? 'แมวยักษ์ออกมาแล้ว!' : 'พญาแมวตื่น!', 1); if (!e.id) V.buzz([30, 30, 60]); },
    fade(V, e) { F.mane(V, F.behind(V, e.x, 1.9, e.z, 1.2), 1.5, .3, .32, { s: -.5 }); snd.mrow(V.snd, .7, .14); mood(e.id, 'meh', V.w.tick + 70); },
    pass(V, e) { const d = vec(V, e.dx, 0, e.dz), m = vec(V, e.x + e.dx * e.len / 2, 1.12, e.z + e.dz * e.len / 2); snd.cut(V.snd, .75); F.slit(V, m, d, e.len * .60, .42, .16, { z: 8.4 }); V.fx.dust(e.x, e.z, 4, 4, .24, Math.atan2(-e.dx, -e.dz)); V.hitAt.copy(m); if (e.big) V.shake(.25); },
    line(V, e) { F.slit(V, vec(V, e.x, 1.1, e.z), vec(V, e.dz * .4, 1, -e.dx * .4).normalize(), .9, .07, .34, { z: 8.6 }); V.acts[e.to].flash = .6; if (!e.to) V.tag({ x: e.x, y: 1.4, z: e.z }, 'กันตอนกระดิ่งดัง!', 0); },
    click(V, e) { const q = seat(e.id); q.snap = V.w.tick; q.of = V.w; q.big = e.big; q.n = e.n; snd.gong(V.snd, e.big); if (e.n) snd.open(V.snd, e.big ? .8 : .45); },
  },
  hit(V, e) {
    const S = V.snd; if (e.move === 'soul_l') { if (S.ready()) { S.noise(900, 380, .09, 1, { q: .5 }); S.tone(330, 130, .10, .6, { type: 'square' }); } V.tag(e, 'เพี๊ยะ!', 1); return; }
    if (e.move === 'soul_x' || e.move === 'soul_y') { V.shake(.6); if (S.ready()) S.tone(64, 34, .8, .9, { wet: .5 }); if (e.move === 'soul_y') snd.mrow(S, .4, .4, .08); }
    snd.cut(S, .3 + (e.lv || 1) * .08);
  },
  glow(G, f, t, time) { const k = f.k, e = SEAT[f.id]?.in ?? -1; if (e > HIT && e < SHUT && SEAT[f.id].long) G.set(SUN).multiplyScalar(.55); else if (k?.rel > 0) G.set(SUN).multiplyScalar(.45 + .15 * Math.sin(time * 9)); else if (k?.m >= FULLM && !k.off) G.set(SUN).multiplyScalar(.28 + .14 * Math.sin(time * 6)); },

  /* ---------- ของในสนาม ---------- */
  field({ T, i, scene, cam, add, PLAIN }) {
    const V3 = T.Vector3, quad = () => new T.PlaneGeometry(2, 2), floor = () => new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), up_ = (m, o) => { m.renderOrder = o; return m; };
    // แผ่นหันหากล้อง   uB: xy = ครึ่งกว้างครึ่งสูง (x ลบ = กลับซ้ายขวา) z = เอียง
    const BOARD = 'varying vec2 vU; uniform vec3 uB; void main(){ vU = position.xy; vec4 q = viewMatrix * modelMatrix * vec4(0., 0., 0., 1.); float c = cos(uB.z), n = sin(uB.z); q.xy += mat2(c, n, -n, c) * (position.xy * uB.xy); gl_Position = projectionMatrix * q; }';
    const FN = `float sm(float d){ float a = fwidth(d) * .9 + 1e-4; return smoothstep(a, -a, d); } const vec3 K = ${Kc}, W = ${Wc}, S = ${Sc}, H = ${Hc}; float ear(vec2 p, float w, float h){ return max(abs(p.x) * h + p.y * w - w * h, -p.y - h * .5) / length(vec2(w, h)); }
      void ink(inout vec3 c){ if (uInk > .5) c = vec3(dot(c, vec3(.33)) > .5 ? 0. : 1.); if (uInk < -.5) c = c.b < .7 && c.r > .9 ? c : vec3(dot(c, vec3(.33)) > .5 ? 1. : .05); } `;
    // หน้าแมว: ตัวเดิมสีหน้าเดิม วงอารมณ์กลายเป็นแผงคอสิบสองแฉก ติดไฟทีละแฉก ครบวง = เรียกได้
    const coin = up_(add(quad(), BILL, cats('vec3(1., .62, .16)', `{ float r = length(p), n = (atan(p.x, p.y) / 6.28318 + .5) * 12., R = mix(.92, mod(floor(n), 2.) > .5 ? 1.52 : 1.36, 1. - abs(fract(n + (r - .9) * .45) - .5) * 2.), o = sm(r - R); vec3 rc = mix(W, mix(vec3(.34, .30, .38), ${Sc}, step(floor(n) + .5, uK * 12.)), sm(r - R + .085)); rc = mix(rc, K, sm(abs(r - R + .085) - .025)); c = mix(rc, c, a); a = max(a, o); }`)), 6);
    const spot = up_(add(floor(), PLAIN, `varying vec2 vU; ${FN} void main(){ if (abs(uInk) > .5) discard; vec2 p = vU * 2. - 1.; float r = length(p), n = (atan(p.x, p.y) / 6.28318 + .5) * 12., R = mix(.62, .98, 1. - abs(fract(n) - .5) * 2.), a = sm(r - R); if (a < .02) discard; vec3 c = mix(W, K, sm(r - R + .05)); c = mix(c, S, sm(max(r - R + .13, .52 - r)) * step(floor(n) + .5, uK * 12.)); gl_FragColor = vec4(c, a * .92); }`), 1);
    // แนวที่จะฟันผ่าน: กว้างยาวเท่าเดิม ตาบนพื้นเรียวออกไปเรื่อยๆ พอล็อกทิศแล้วลืม
    const lane = up_(add(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), PLAIN, `varying vec2 vU; uniform vec3 uA; ${FN} void main(){ if (abs(uInk) > .5) discard; float x = abs(vU.x - .5) * uA.x, y = (1. - vU.y) * uA.y, L = uA.y * uK, u = y / max(L, .01), h = uA.x * .5, e = h * mix(.16, .50, uA.z) * pow(max(0., sin(clamp(u, 0., 1.) * 3.1416)), .7); float ed = sm(abs(x - h + .07) - .05), m = step(u, 1.); vec3 c = mix(K, W, ed); c = mix(c, W, m * sm(x - e - .035)); c = mix(c, S, m * sm(x - e)); c = mix(c, H, uA.z * m * sm(x - e * .45)); gl_FragColor = vec4(c, max(max(ed, m * sm(x - e - .035)), .42) * .92); }`), 1);
    // ตาที่ค้างกลางอากาศตามแนวฟัน: หลับอยู่ พอกระดิ่งดังก็ลืม   uK = ลืมแค่ไหน uC.r = ครึ่งสูงเต็มที่ (เมตร) uC.g = หนาแค่ไหนตอนหลับ
    const slit = up_(add(new T.PlaneGeometry(1, 1), 'varying vec2 vU; varying float vL; uniform vec3 uA, uB, uC; void main(){ vU = uv; vL = length(uB - uA); vec3 p = mix(uA, uB, uv.x), v = normalize(cameraPosition - p), s = normalize(cross(uB - uA + 1e-4, v)); p += s * position.y * 2. * (uC.r + .12) - v * .45; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }', `varying vec2 vU; varying float vL; ${FN} void main(){ float x = vU.x, y = abs(vU.y - .5) * 2. * (uC.r + .12), w = pow(max(0., sin(x * 3.1416)), .75), h = w * (uC.r * uK + uC.g), d = y - h; float a = sm(d - .085 * min(1., w * 4.)); if (a < .02) discard; vec3 c = mix(W, K, sm(d - .05)); c = mix(c, S, sm(d)); float q = (x - uC.b) * vL; vec2 e = vec2(q, y); if (uK > .3) { c = mix(c, H, sm(max(length(e) - uC.r * .92, d))); c = mix(c, K, sm(max(abs(q) - .11 * sqrt(max(0., 1. - y * y / (uC.r * uC.r * .81))), d))); } ink(c); gl_FragColor = vec4(c, a); }`), 5);
    // อุ้งเท้าพญาแมว: แขนยาวลงมาจากฟ้า   uA: x กางเล็บ  uB: xy ยืดหด  uK เห็นแค่ไหน
    const paw = up_(add(new T.PlaneGeometry(2, 2, 1, 2), 'varying vec2 vU; uniform vec3 uB; void main(){ vU = vec2(position.x, position.y > .5 ? 2.6 : position.y); vec4 q = viewMatrix * modelMatrix * vec4(0., 0., 0., 1.); float s = length(modelMatrix[0].xyz); q.xy += vU * uB.xy * s; q.z -= .30; gl_Position = projectionMatrix * q; }', `varying vec2 vU; uniform vec3 uA; ${FN} float el(vec2 p, vec2 c, vec2 r){ return (length((p - c) / r) - 1.) * min(r.x, r.y); }
      void main(){ if (abs(uInk) > .5) discard; vec2 p = vU, q = vec2(abs(p.x), p.y); if (p.y > -1. + 3.6 * uK) discard; float arm = max(q.x - .34 - .05 * p.y, -p.y - .4), d = min(arm, el(p, vec2(0., -.32), vec2(.60, .38))); d = min(d, el(q, vec2(.18, -.60), vec2(.20, .25))); d = min(d, el(q, vec2(.54, -.46), vec2(.19, .23)));
        vec2 k = q.x > .36 ? vec2(q.x - .56, p.y + .68) : vec2(q.x - .18, p.y + .84); float L = .34 * uA.x, y = -k.y / max(.01, L), cl = max(abs(k.x + y * y * .03) - .080 * (1. - clamp(y, 0., 1.)), max(-.06 + k.y, -k.y - L)), o = min(d, cl + .012); if (o > .055) discard;
        vec3 c = W; if (cl < 0.) c = S; if (d < 0.) { c = K; float sl = length((p - vec2(0., -.26)) * vec2(1., 1.5)); if (sl < .24) c = S; if (sl < .11) c = H; float st = abs(fract(p.y * 1.15 - q.x * .7) - .5); if (p.y > .10 && st < .10 * smoothstep(.02, .30, q.x)) c = S; if (abs(q.x - .365) < .016 && p.y < -.44 || abs(p.x) < .016 && p.y < -.56) c = W; } else if (cl > 0. && d > .032) c = K; gl_FragColor = vec4(c, 1.); }`), 2); let pw = null;
    // แมวขดเป็นล้อไล่หางตัวเอง (ม้วนกลางอากาศ กับหมุนไล่หาง)   uA.x = มุมหัว  uA.y = กว้างของเส้นขอบ
    const WHEEL = p => `varying vec2 vU; uniform vec3 uA; ${FN} void main(){ vec2 p = ${p}; float r = length(p), an = atan(p.y, p.x) + uA.x, u = mod(an + .25, 6.28318) - .25, k = clamp(u / 5.0, 0., 1.), R = .74 - .05 * k; float d = max(abs(r - R) - mix(.17, .045, k * k), max(u - 5.05, -u) * r); vec2 h = vec2(r * cos(an), r * sin(an)) - vec2(.74, -.02); d = min(d, length(h * vec2(1., .95)) - .215);
        for (int i = 0; i < 2; i++) { vec2 z = h - vec2(i < 1 ? .13 : -.13, .13); d = min(d, ear(vec2(z.x - z.y * (i < 1 ? .35 : -.35), z.y), .085, .22)); } float a = sm(d - uA.y) * uK; if (a < .02) discard; vec3 c = mix(W, K, sm(d)); c = mix(c, S, sm(abs(r - R) - .055 * sin(clamp((u - .5) / 3.9, 0., 1.) * 3.1416))); vec2 e = vec2(abs(h.x) - .085, h.y + .03); c = mix(c, S, sm(max(length(e) - .062, e.y - .02 - e.x * .4))); ink(c); gl_FragColor = vec4(c, a); }`;
    const wheel = up_(add(quad(), BOARD, WHEEL('vU')), 5), chase = up_(add(floor(), PLAIN, WHEEL('vU * 2. - 1.')), 5);
    // ตาดวงยักษ์ข้างหลังเจ้าของ (เปิดตัว กับตอนแมวออกมา)   uK = ลืม  uA.xy = มองไปทางไหน  uA.z = รูม่านตากว้าง
    const iris = up_(add(quad(), BOARD, `varying vec2 vU; uniform vec3 uA; ${FN} void main(){ if (abs(uInk) > .5) discard; vec2 p = vU * vec2(1.75, 1.), z = vec2(p.x, p.y - p.x * .07); float w = pow(max(0., 1. - z.x * z.x / 2.72), .70), h = w * (.80 * uK + .018), d = abs(z.y) - h, a = sm(d - .13 * min(1., w * 5.)); if (a < .02) discard; vec3 c = mix(W, K, sm(d - .085)); c = mix(c, S, sm(d)); vec2 e = z - uA.xy; if (uK > .1) { c = mix(c, H, sm(max(length(e) - .66, d))); c = mix(c, K, sm(max(abs(e.x) - uA.z * sqrt(max(0., 1. - e.y * e.y / .56)), d))); c = mix(c, W, sm(max(length(e - vec2(-.36, .34)) - .09, d))); } gl_FragColor = vec4(c, a); }`), -1);
    // พญาแมวทั้งหัวหลังขอบสนาม   uK = ลืมตา  uA.x = เผยตัว (ฟ้าเป็นสีส้ม) uA.y = มองไปทางไหน
    const titan = up_(add(quad(), BOARD, `varying vec2 vU; uniform vec3 uA; ${FN} void main(){ if (abs(uInk) > .5) discard; vec2 p = vU * vec2(1.5, 1.), q = vec2(abs(p.x), p.y + .16); float r = length(vec2(p.x, q.y)), n = atan(p.x, q.y) / 6.28318 * 18. + .5, R = mix(.76, mod(floor(n), 2.) > .5 ? 1.10 : .98, 1. - abs(fract(n + (r - .7) * .5) - .5) * 2.), hd = length(vec2(p.x * .90, q.y)) - .62, er = ear(vec2((q.x - .40) - (q.y - .42) * .30, q.y - .42), .20, .42), d = min(hd, er); vec3 c = K; float a = 0.;
        if (uA.x > .5) { a = sm(r - R); c = mix(K, H, sm(r - R + .040)); c = mix(c, K, sm(d - .035)); c = mix(c, S, sm(ear(vec2((q.x - .42) - (q.y - .44) * .30, q.y - .44), .10, .24)) * step(0., hd)); vec2 pw = vec2(abs(q.x - .92), q.y + .74); float pd = max(length(pw * vec2(1., .85)) - .24, -1.); a = max(a, sm(pd)); c = mix(c, W, sm(pd)); c = mix(c, K, sm(pd + .03)); if (abs(pw.x - .075) < .014 && pw.y < .0 && pd < -.03) c = W; }
        vec2 e = vec2(q.x - .32, q.y - .06 - (q.x - .32) * .32); float w = sqrt(max(0., 1. - e.x * e.x / .070)), h = .235 * w * uK, ed = abs(e.y) - h; float ea = sm(ed - .012) * step(.001, w); c = mix(c, S, ea); a = max(a, ea); c = mix(c, H, sm(max(length(e - vec2(uA.y * sign(p.x), 0.)) - .175, ed))); c = mix(c, K, sm(max(abs(e.x - uA.y * sign(p.x)) - mix(.075, .022, uA.x) * w, ed)));
        if (uA.x > .5) { vec2 m = vec2(q.x, q.y + .24); c = mix(c, S, sm(max(abs(m.x) * .8 + abs(m.y) - .055, m.y - .02))); c = mix(c, W, sm(abs(length(m - vec2(.085, -.03)) - .085) - .012 + step(-.03, m.y))); } if (a < .02) discard; gl_FragColor = vec4(c, a); }`), .4);
    // ชนะ: พญาแมวหมอบเป็นหมอนให้เจ้าของพิง ครางไปเรื่อยๆ
    const loaf = up_(add(quad(), BOARD, `varying vec2 vU; uniform vec3 uA; ${FN} void main(){ if (abs(uInk) > .5) discard; vec2 p = vU * vec2(1.6, 1.); float br = 1. + .035 * uA.x; vec2 b = p - vec2(.18, -1.); float bd = (length(b / vec2(1.22, 1.18 * br)) - 1.) * .95; vec2 h = p - vec2(-.72, -.18 + .03 * uA.x), q = vec2(abs(h.x), h.y); float r = length(h), n = atan(h.x, h.y) / 6.28318 * 16. + .5, R = mix(.56, mod(floor(n), 2.) > .5 ? .80 : .70, 1. - abs(fract(n + (r - .5) * .6) - .5) * 2.), hd = length(h * vec2(.92, 1.)) - .44, er = ear(vec2((q.x - .29) - (q.y - .30) * .3, q.y - .30), .15, .32), fd = min(hd, er);
        float td = 1e3; vec2 t0 = vec2(1.25, -.72); for (int i = 1; i < 6; i++) { float u = float(i) / 5.; vec2 t1 = vec2(1.25 + .22 * sin(u * 3.) , -.72 + u * .95) + vec2(uA.y * u * u * .35, 0.), e = t1 - t0, w = p - t0; td = min(td, length(w - e * clamp(dot(w, e) / dot(e, e), 0., 1.)) - .085); t0 = t1; } float d = min(min(bd, td), r - R), a = sm(d - .045); if (a < .02) discard; vec3 c = mix(W, K, sm(d)); c = mix(c, S, sm(max(td + .03, .02 - p.y)));
        float st = abs(fract(b.x * 2.1 + b.y * .5) - .5) - .15 * smoothstep(.25, .95, b.y); c = mix(c, S, sm(max(st, bd + .09)) * step(.35, b.y) * step(-.35, b.x)); c = mix(c, K, sm(r - R - .03)); c = mix(c, S, sm(r - R + .04)); c = mix(c, K, sm(fd - .03)); c = mix(c, H, sm(max(abs(length(vec2(q.x - .185, h.y + .02)) - .105) - .026, -.0 - h.y - .0)));
        c = mix(c, S, sm(max(q.x * .8 + abs(h.y + .13) - .045, h.y + .115))); c = mix(c, W, sm(abs(length(vec2(q.x - .06, h.y + .17)) - .06) - .012 + step(-.17, h.y))); gl_FragColor = vec4(c, a); }`), -1);
    // impact frame: เปลือกตาปิดบนล่าง เหลือช่องตารอบจุดที่โดน   อยู่หลังตัวคนเสมอ
    const inkF = up_(add(quad(), `varying vec3 vD; uniform float uInk; void main(){ vec4 h = inverse(projectionMatrix * viewMatrix) * vec4(position.xy, 1., 1.); vD = h.xyz / h.w - cameraPosition; gl_Position = abs(uInk) < .5 ? vec4(0., 0., 2., 1.) : vec4(position.xy, 0., 1.); }`, `varying vec3 vD; uniform vec3 uA; uniform mat4 projectionMatrix;
      void main(){ if (abs(uInk) < .5) discard; vec3 d = normalize(vD); float far = (length(cameraPosition.xz) + uA.x) / max(length(d.xz), .01), t = d.y < -.001 ? min(far, -(cameraPosition.y - .03) / d.y) : far; vec4 c = projectionMatrix * viewMatrix * vec4(cameraPosition + d * t, 1.); gl_FragDepth = clamp(c.z / c.w * .5 + .5, 0., .99999);
        vec2 p = fromHit(); p.y -= p.x * .10; float w = pow(max(0., 1. - p.x * p.x / 3.4), .75), y = abs(p.y) - .78 * w, o = step(y, 0.); o = max(o, step(abs(y - .10), .022)); o = min(o, 1. - step(abs(p.x), .30 * sqrt(max(0., 1. - p.y * p.y / .56))) * .0); gl_FragColor = vec4(vec3(uInk > 0. ? o : o * .0 + (1. - o)), 1.); }`, { transparent: false, depthWrite: false }), .5);
    // วิญญาณร่างใหญ่: ดำล้วน ขอบขาว ชายล่างตัดเป็นคลื่นคม ไม่มีควัน
    const SPIRIT = `precision highp float; uniform float uInk, uFade, uTime; varying vec3 vN, vC, vW; void main(){ float an = atan(vW.x, vW.z); if (vW.y < .62 + .16 * abs(fract(vW.x * 1.6 + vW.z * 1.6 - uTime * .9) - .5) * 2. + (1. - uFade) * 3.) discard;
      #ifdef OUTLINE
        gl_FragColor = vec4(uInk > .5 ? vec3(0.) : ${Wc}, 1.); return;
      #endif
      float rim = 1. - max(dot(normalize(vN), normalize(cameraPosition - vW)), 0.); vec3 c = mix(${Kc}, ${Sc}, step(.74, rim)); gl_FragColor = vec4(uInk > .5 ? 1. - c : c, 1.); }`;

    const at = new V3(), to = new V3(), sc = new T.Matrix4(), m1 = new T.Matrix4(), hist = [], O = new V3(), A = new V3(), B = new V3(), eye = new V3(), me = seat(i); let first = true, k0 = 0, G = null, fade = 0, roll = 0, see = 0, last = 0, stare = 0, cut = null, run = null;
    const all = [coin, spot, lane, slit, paw, wheel, chase, iris, titan, loaf, inkF], hide = () => { for (const m of all) m.visible = false; G?.show(false); pw = cut = run = null; fade = 0; first = true; me.night = me.dawn = 0; dusk(); if (FRAME.by === i) { FRAME.t = 0; FRAME.by = null; } };
    // จุดหลังตัวละครเมื่อมองจากกล้อง
    const rear = (out, p, y, d) => { const dx = p.x - cam.position.x, dz = p.z - cam.position.z, l = Math.hypot(dx, dz) || 1; return out.set(p.x + dx / l * d, y, p.z + dz / l * d); };
    return {
      hide, update(f, seen, { w, time, R, seen: all_, calm, mind = () => true }) {
        const k = f.k, src = look.acts?.[i]; if (FRAME.t > 0 && (FRAME.by ?? i) === i) { FRAME.by = i; inkF.visible = true; inkF.u.uA.value.x = span(w) + 2; if ((FRAME.t -= clamp(time - last, 0, .05)) <= 0) FRAME.by = null; } else inkF.visible = false;
        if (!k || f.out || !src || src.kind !== 'soul') { const t = FRAME.t, by = FRAME.by; hide(); FRAME.t = t; FRAME.by = by; last = time; return; }
        const rel = k.rel > 0, off = k.off > 0, m = f.st === 'atk' ? f.move : '', M = MV[m], s = Math.sin(f.face), c = Math.cos(f.face), dt = clamp(time - last, 0, .05), many = crowd(w), T0 = w.tick, live = me.of === w, e_ = cam.matrixWorld.elements, dir = s * e_[0] + c * e_[2] >= 0 ? 1 : -1; last = time; for (const q of [wheel, chase, iris, titan, loaf, slit]) q.visible = false;
        // ---------- วิญญาณยืนซ้อนหลัง ทำท่าตามช้าไปนิด ----------
        hist.push([Float32Array.from(src.pose), src.face]); if (hist.length > 7) hist.shift(); const quiet = (m === 'soul_S' || m === 'soul_u') && f.t >= M.from && f.t < M.len - 1; fade += ((rel && !quiet ? 1 : 0) - fade) * (1 - Math.exp(-10 * dt));
        if (fade > .03) {
          G ||= mould(scene, src, SPIRIT, 'soul_wake'); if (G.parts[2].geometry !== src.parts[2].geometry) G.wear(src.parts[2].geometry, 'soul', 'soul_wake'); const h = hist[0], Z = 1.68; G.pose.set(h[0]); G.wob.set(0, 0); G.squash = 0; G.face = h[1]; rear(G.at, seen, seen.y, .7); G.at.x -= s * .8; G.at.z -= c * .8; G.k = { rel: 99, off: 0 }; G.sheath = src.sheath; G.win = -1; G.dt = dt; G.time = time; G.solve(G.pose);
          sc.makeTranslation(G.at.x, G.at.y, G.at.z).multiply(m1.makeScale(Z, Z, Z)).multiply(m1.makeTranslation(-G.at.x, -G.at.y, -G.at.z)); for (const b of G.m) b.premultiply(sc); G.top = (G.top || new V3()).setFromMatrixPosition(G.m[2]); for (const j of [2, 15, 16]) G.m[j].makeScale(0, 0, 0); G.show(true, false); G.u.uFade.value = fade * (k.rel < 40 ? .84 + .16 * Math.cos(k.rel * .25) : 1);
        } else G?.show(false);
        // ---------- หน้าแมว ----------
        let size = .36; const Q = face[i]; if (Q.t > T0 + 80) Q.t = 0; const enter = me.in >= 0 && me.long && me.in < LANDS;
        const ex = off ? 3 : Q.t > T0 ? { yay: 1, mad: 2, meh: 4, eek: 5 }[Q.k] ?? 0 : rel ? 2 : k.m >= FULLM ? 1 : k.m < 25 ? 2 : k.m < 40 ? 4 : 0;
        if (off) { const h = src.hilt; to.set(h.x, h.y + .52, h.z); } else if (rel && fade > .3) { to.copy(G.top); to.y += .22; size = .84; } else { const b = Math.sin(time * 2.6) * .06; rear(to, seen, seen.y + 1.92 + b + (f.st === 'down' ? -.7 : 0), -.2); to.x -= s; to.z -= c; }
        if (first || at.distanceTo(to) > 5) { at.copy(to); first = false; } at.lerp(to, 1 - Math.exp(-(rel ? 30 : 11) * dt)); const tgt = rel ? k.rel / RELEASE : Math.max(.085, k.m / FULLM); k0 += (tgt - k0) * (1 - Math.exp(-9 * dt));
        const jit = !off && !rel && k.m < 25 ? Math.sin(time * 14) * .03 : 0; roll += ((ex === 4 ? .35 : ex === 1 ? Math.sin(time * 9) * .22 : 0) - roll) * .2; coin.visible = (w.phase !== 'over' || off) && f.st !== 'win' && !enter && (off || rel || mind()); coin.position.set(at.x + jit, at.y, at.z); see += (covers(cam, w, all_, at, size) - see) * (1 - Math.exp(-12 * dt)); coin.scale.setScalar(size * (1 - .4 * see) * (1 + .30 * hump(me.puff)) * (Q.t > T0 ? 1 + .22 * Math.max(0, (Q.t - T0 - 30) / 20) : k.m >= FULLM && !rel ? 1.12 + .08 * Math.sin(time * 9) : 1)); coin.u.uK.value = k0; coin.u.uA.value.set(ex, 0, roll); coin.u.uB.value.set(rel && fade > .3 ? 1 : 0, i * .37, see * (i ? .7 : .45));
        spot.visible = off; if (off) { const u = 1 - k.fly / FLY; spot.position.set(k.fx + (k.x - k.fx) * u, .045 + i * .004, k.fz + (k.z - k.fz) * u); spot.scale.setScalar(.80); spot.u.uK.value = k.off / SULK; }
        // ---------- ตายักษ์: เปิดตัว และตอนปลดร่าง ----------
        const born = live ? T0 - (me.born ?? -99) : -1; const call = m === 'soul_c' && f.t < CALL; if (enter || call || born >= 0 && born < 26) { const e = me.in, o = call ? Math.max(0, (f.t - 34) / 12) * .10 : enter ? e < HIT ? 0 : back((e - HIT) / 7) * (1 - ease((e - SHUT) / 6)) : back(born / 6) * (1 - ease((born - 14) / 10)), g = call ? ease(f.t / 40) : enter ? ease(e / 12) * (1 - ease((e - 55) / 3)) : 1, Z = (many ? .95 : 1.22) * (enter ? 1 : 1.12); iris.visible = g > .02 && (enter || call || o > .02); rear(iris.position, seen, enter ? 1.50 : 1.75, 1.1); iris.u.uB.value.set(Z * 1.75 * (.35 + .65 * g), Z, 0); iris.u.uK.value = o; const v = w.f.find(p => p.id !== i && !p.out); if (v) { O.set(seen.x, 1, seen.z).project(cam); eye.set(all_[v.id].x, 1, all_[v.id].z).project(cam); } iris.u.uA.value.set(clamp((eye.x - O.x) * .5, -.42, .42) * ease((e - 32) / 4) * (enter ? 1 - ease((e - 43) / 4) : 0), 0, enter ? lerp(.42, .15, ease((e - HIT - 2) / 8)) : .12); }
        // ---------- ล้อแมว ----------
        if (m === 'soul_j' && f.t > 3 && f.t < 26 && !f.landed) { wheel.visible = true; wheel.position.set(seen.x, seen.y + 1.0, seen.z); const Z = 1.12 * back((f.t - 2) / 5) * (1 - ease((f.t - 21) / 5)); wheel.u.uB.value.set(Z * dir, Z, 0); wheel.u.uA.value.set(f.t * .70, .055, 0); wheel.u.uK.value = 1; }
        if (m === 'soul_C' && f.t > 11 && f.t < 26) { chase.visible = true; chase.position.set(seen.x, 1.05, seen.z); const Z = 2.45 * back((f.t - 10) / 5); chase.scale.set(Z, 1, Z); chase.u.uA.value.set(-f.face + 2.2 - (f.t - 11) * .72, .035, 0); chase.u.uK.value = 1 - ease((f.t - 22) / 4); chase.rotation.set(Math.PI, 0, 0); }
        // ---------- อุ้งเท้าจากฟ้า ----------
        if (m === 'soul_v') { const land = f.landed ? f.t - (MV.soul_v.len - f.stun) : -1; pw = { at: T0, x: seen.x, y: seen.y, z: seen.z, t: f.t, land }; } else if (pw && pw.land < 0 && T0 - pw.at < 12 && T0 >= pw.at) pw.land = 0;
        paw.visible = false; if (pw) { const age = pw.land < 0 ? -1 : pw.land + T0 - pw.at, up = Math.min(1, pw.t / 9), hang = pw.land < 0 && pw.t < 14, sq = age >= 0 ? Math.max(0, 1 - age / 8) : 0, Z = 1.18; if (T0 < pw.at || age > 9) pw = null; else { paw.visible = true; paw.scale.setScalar(Z); paw.u.uB.value.set((.55 + .45 * up) * (1 + .38 * sq), hang ? .62 + .38 * up : 1 - .34 * sq, 0); paw.u.uA.value.set(hang ? up * .35 : 1, 0, 0); paw.u.uK.value = age >= 0 ? .92 - age / 11 : up; paw.position.set(pw.x, (age >= 0 ? 0 : pw.y) + (hang ? 1.42 : .80) * Z - .30 * sq, pw.z); } }
        // ---------- ฟันผ่าน: แนวบนพื้น → ตาหลับค้างกลางอากาศ → กระดิ่งดัง ตาลืม ----------
        const go = (m === 'soul_S' || m === 'soul_u') && !off, big = m === 'soul_u', L = big ? 8 : 4.6; lane.visible = !!(go && f.t < M.from);
        if (lane.visible) { const wd = big ? 2.0 : 1.6; let len = L; while (len > 1 && Math.hypot(seen.x + s * len, seen.z + c * len) > R) len -= .25; lane.position.set(seen.x + s * len / 2, .05 + i * .004, seen.z + c * len / 2); lane.rotation.y = f.face; lane.scale.set(wd, 1, len); lane.u.uA.value.set(wd, len, f.t >= M.from - 7 ? ease((f.t - M.from + 7) / 4) : 0); lane.u.uK.value = Math.min(1, f.t / (M.from - 4)); A.set(seen.x, 1.12, seen.z); cut = null; }
        if (go && k.cut.t > 0 && f.t >= M.from) cut = { mid: cut?.mid ?? .5, a: A.clone(), b: B.set(seen.x + s * .6, 1.12, seen.z + c * .6).clone(), t: T0, big, left: k.cut.t }; const age = cut && live ? T0 - me.snap : 99;
        if (cut) { const open = live && me.snap >= cut.t && me.n > 0; if (T0 < cut.t || T0 - cut.t > (open ? 20 : 7)) cut = null; else { const T1 = cut.big ? NIGHT + 7 : HUSH + 5; slit.visible = true; if (T0 === cut.t) { const v = w.f.find(p => k.cut.hits.includes(p.id)), l = cut.a.distanceTo(cut.b); if (v && l > 1) cut.mid = clamp(((all_[v.id].x - cut.a.x) * (cut.b.x - cut.a.x) + (all_[v.id].z - cut.a.z) * (cut.b.z - cut.a.z)) / l / l, .12, .88); } slit.u.uC.value.b = cut.mid; slit.u.uA.value.copy(cut.a); slit.u.uB.value.copy(cut.b); slit.u.uC.value.r = cut.big ? .62 : .52; slit.u.uC.value.g = open ? 0 : T0 > cut.t ? .05 * (1 - (T0 - cut.t) / 7) : .04 + .22 * Math.max(0, 1 - (T1 - cut.left) / 8); slit.u.uK.value = open ? back(age / 4) * (1 - ease((age - 9) / 8)) : cut.left < 6 && T0 === cut.t ? .12 : 0; } }
        // ดาบลากเจ้าของ: ทางที่ผ่านมาเป็นตาเรียวยาวไล่หลัง
        if (m === 'soul_r' && f.t >= 13) { if (f.t < 15 || !run) run = { x: seen.x, z: seen.z }; const q = clamp((f.t - 38) / 8, 0, 1), d = Math.hypot(seen.x - run.x, seen.z - run.z), l = Math.min(3.0, d) * (1 - q); if (l > .3 && q < 1) { slit.visible = true; slit.u.uA.value.set(seen.x - s * l, .98, seen.z - c * l); slit.u.uB.value.set(seen.x + s * .5, .98, seen.z + c * .5); slit.u.uC.value.r = .46; slit.u.uC.value.g = .36 * (1 - q) * Math.min(1, l / 1.8); slit.u.uC.value.b = .5; slit.u.uK.value = 0; } } else run = null;
        // ---------- อัลติ: มืด มีตาคู่หนึ่งค่อยๆ ลืม พอกระดิ่งดัง ฟ้าเป็นตะวัน ถึงเห็นว่าอะไรนั่งดูอยู่ ----------
        const sn = T0 - me.snap, dawn = live && m === 'soul_u' && me.big && me.n > 0 && sn >= 0 && sn < 30, dark = big && k.cut.t > 0 && f.t >= M.from, own = near(w, i) ? 1 : .12; me.night += ((dark || dawn ? 1 : 0) - me.night) * (1 - Math.exp(-(dark ? 6 : dawn ? 14 : 8) * dt)); if (me.night < .02) me.night = 0; me.own = own * (many ? .85 : .95) * (calm ? .45 : 1); me.dawn = dawn && !me.calm ? 1 : 0; dusk();
        if (me.night > .04) {
          const yaw = Math.atan2(cam.position.x, cam.position.z), D = Math.max(12.4, span(w) + 5), p = titan.position; O.set(Math.cos(yaw), 0, -Math.sin(yaw)); p.set(-Math.sin(yaw) * D, 0, -Math.cos(yaw) * D); const far = p.distanceTo(cam.position), tan = far * Math.tan(cam.fov * Math.PI / 360), Z = tan * (many ? .42 : Math.min(.72, cam.aspect * .62)), sx = many ? [-.62, .62, -.24, .24][i % 4] : 0, sy = many ? .46 : .47; for (let q = 0; q < 2; q++) { eye.copy(p).project(cam); p.addScaledVector(O, (sx - eye.x) * tan * cam.aspect); p.y += (sy - eye.y) * tan; }
          const o = dawn ? back(sn / 4) * (1 - ease((sn - 24) / 5)) : dark ? ease((M.from + 2 + NIGHT - k.cut.t - 34) / (NIGHT - 12)) * .62 : 0; eye.set(seen.x, 1, seen.z).project(cam); stare += (clamp((eye.x - sx) * .10, -.07, .07) - stare) * (1 - Math.exp(-8 * dt)); titan.visible = true; titan.u.uB.value.set(Z * 1.5 * (dawn ? 1 + .06 * hump(sn / 10) : 1), Z * (dawn ? 1 + .06 * hump(sn / 10) : 1), 0); titan.u.uK.value = Math.max(0, o); titan.u.uA.value.set(dawn ? 1 : 0, stare, 0);
        }
        // ชนะ: จอตั้งหันหัวแมวเข้ากลางจอ
        if (f.st === 'win') { const u = back(f.t / 16); loaf.visible = true; rear(loaf.position, seen, 1.18, .55); const turn = cam.aspect < 1 && O.set(seen.x, 1, seen.z).project(cam).x < -.1 ? -1 : 1; loaf.u.uB.value.set(2.05 * u * turn, 1.28 * u, 0); loaf.u.uA.value.set(Math.sin(time * 1.7), Math.sin(time * 2.3), 0); }
      },
    };
  },
  photo: { ...base.photo },
};
// ฟ้าตามอัลติ: มืดก่อน แล้วเป็นตะวัน   ถ้าห้องล่าหรือร่างอื่นย้อมสีอยู่ ไม่ไปยุ่ง
let mine = 0; const dusk = () => { const u = S_.uMood; if (u.value !== mine && u.value !== 0) return; let v = 0, d = 0; for (const q of SEAT) if (q) { v = Math.max(v, q.night * (q.own ?? 1)); d = Math.max(d, q.night > 0 ? q.dawn : 0); } if (v > 0) { S_.uLo.value.set(d ? '#1a070a' : '#040306'); S_.uMi.value.set(d ? '#e0400f' : '#07050a'); S_.uHi.value.set(d ? '#ff9a3a' : '#15101c'); } u.value = mine = v; };
