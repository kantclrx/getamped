// ร่างตื่นพลังของว่าวสายฟ้า: "จอมพายุจุฬา"   ชิ้นเดิมทุกอย่าง แต่ที่แท้ตัวว่าวคือฝาปิดพายุ พอตื่น แฉกทั้งห้าหลุดล็อกกางออก เมฆที่ถูกขังไว้ทะลักออกมาเป็นแผงคอ
// ลายเซ็น = ฟ้าผ่าหนึ่งครั้งคือห้าสาย ออกจากห้าแฉกแล้วรวบลงกลางเงา   ตอนง้าง แฉกติดไฟทีละแฉกพร้อมเสียงไล่ขึ้นห้าโน้ต คู่ต่อสู้จึงนับถอยหลังได้
// ที่ห้ามหาย: หน้าบึ้งเดิม ดาวห้าแฉก เหลืองดำ สายว่าว วงเตือนขนาดเดิม และท่าทุกท่าจังหวะเดิม   กติกาอยู่ใน kite.js ไม่รู้จักไฟล์นี้
import base, { MISS, TIP, star, flat, mixTo, flap, buzz, crackle } from './kite.view.js';
import { covers } from '../crew.js'; import { SHADE, LIGHT, shared as S_ } from '../look.js'; import { Build } from '../rig.js'; import { FULL, FUSE, BACK } from './kite.js'; import { span } from '../ground.view.js'; import { MOVES } from '../moves.js';
const Y = '#ffe92e', W = '#fffdf0', NAVY = '#191544', INDI = '#3a3aa8', PUFF = '#4b4fc4', CY = '#86f4ff', K = '#120e24', SKY = 2.7, TAU = 6.283;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a), ease = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); }, lerp = (a, b, u) => a + (b - a) * u, hump = u => u <= 0 || u >= 1 ? 0 : Math.sin(u * Math.PI), back = u => { u = clamp(u, 0, 1) - 1; return 1 + 2.7 * u * u * u + 1.7 * u * u; };
const SEAT = [], seat = i => SEAT[i] ||= { roar: 0, sky: 0, night: 0, flick: 0, look: 0, in: -1, rd: -1 };
const FRAME = { t: 0, by: null }; // impact frame แบบของร่างนี้: ดาวห้าแฉก
const crowd = w => w.f.length > 2, lead = (w, i) => !crowd(w) || i === 0, near = (w, i) => !crowd(w) || i === 0 || !w.f[0].out && w.f[i].tg === 0;
// เปิดตัว: อยู่ในช่วงนับก่อนเริ่มยก (75 tick) ที่ทุกคนขยับไม่ได้อยู่แล้ว จึงไม่มีใครต้องรอเพิ่ม กดปุ่มอะไรก็ข้าม   ยกถัดๆ ไปเหลือแค่แฉกกางวูบเดียว
const LEN = 75, HIT = 24, LANDS = 58, big = w => w.round === 1;

/* ---------- หน้าว่าว: ใช้ทั้งตัวว่าวและหน้าพายุบนฟ้า   part: 2 3 คิ้ว 4 ตาดำ 6 ตาขาว 7 ปากปิดฟันเลื่อย 11 ปากอ้าคำราม ---------- */
function face(put, { ball, box, T }, z, s, dark = K) {
  const maw = new T.Shape(); maw.moveTo(-.26, -.02); for (const [x, y] of [[-.17, -.09], [-.09, -.01], [0, -.09], [.09, -.01], [.17, -.09], [.26, -.02], [.21, -.25], [.13, -.18], [.05, -.29], [-.05, -.20], [-.13, -.29], [-.21, -.19]]) maw.lineTo(x, y);
  for (const x of [-1, 1]) { put(ball, dark, [x * .205, .115, z - s * .004], [.200, .190, .030], [0, 0, 0], 6); put(ball, W, [x * .205, .115, z + s * .008], [.158, .150, .035], [0, 0, 0], 6); put(ball, dark, [x * .160, .085, z + s * .036], [.066, .088, .020], [0, 0, 0], 4); put(ball, CY, [x * .142, .118, z + s * .056], [.022, .028, .008], [0, 0, 0], 4); put(box, dark, [x * .205, .285, z + s * .036], [.40, .115, .04], [0, 0, x * .34], x < 0 ? 2 : 3); }
  [[-.21, -.17, .55], [-.07, -.17, -.55], [.07, -.17, .55], [.21, -.17, -.55]].forEach(([x, y, r]) => put(box, dark, [x, y, z + s * .012], [.180, .070, .03], [0, 0, r], 7));
  put(new T.ExtrudeGeometry(maw, { depth: .02, bevelEnabled: false }), dark, [0, -.03, z + s * .012 - .01], [1.45, 1.35, 1], [0, 0, 0], 11);
}
/* ---------- ตัวว่าว   part เพิ่ม: 1 หางสายฟ้า 8 แฉกที่กางได้ 9 แผงคอเมฆ 10 แกนไฟ ---------- */
function kite(b, G, bone) {
  const { T, ball } = G, box = new T.BoxGeometry(1, 1, 1), mini = bone !== undefined, puff = new T.SphereGeometry(1, 9, 6), put = (g, c, at, scale, rot = [0, 0, 0], part = 0) => b.add(g, c, { bone: bone ?? part, at, scale, rot });
  put(star(T, .92, .04), CY, [0, 0, 0], [1, 1, 1], [0, 0, 0], 10); put(star(T, .90, .08), K, [0, 0, 0], [1, 1, 1]); put(star(T, .80, .135), Y, [0, .01, 0], [1, 1, 1]);
  // แฉกใบมีด: ขอบดำ เนื้อเหลือง สันขาว
  const blade = (w, a, z) => { const s = new T.Shape(); s.moveTo(0, a); s.quadraticCurveTo(w * .55, .92, w, .60); s.lineTo(0, .40); s.lineTo(-w, .60); s.quadraticCurveTo(-w * .55, .92, 0, a); return new T.ExtrudeGeometry(s, { depth: z, bevelEnabled: false, curveSegments: 3 }).translate(0, 0, -z / 2); };
  for (let i = 0; i < 5; i++) { const r = [0, 0, -i * TAU / 5], L = i === 0 ? 1.44 : i === 1 || i === 4 ? 1.36 : 1.22; put(blade(.25, L, .13), K, [0, 0, 0], [1, 1, 1], r, 8); put(blade(.185, L - .11, .155), Y, [0, .015, 0], [1, 1, 1], r, 8); put(blade(.080, L - .28, .18), W, [0, .03, 0], [1, 1, 1], r, 8); }
  // แผงคอเมฆ: บางกว่าใบมีดเสมอ ขอบสายฟ้าต้องคมชัดอยู่หน้าเมฆ
  for (let i = 0; i < 5; i++) { const a = (i + .5) * TAU / 5, x = Math.sin(a), y = Math.cos(a), q = i % 2 ? 1 : -1; put(puff, INDI, [x * .60, y * .58, 0], [.245, .225, .045], [0, 0, 0], 9); put(puff, PUFF, [x * .74 + y * .12 * q, y * .72 - x * .12 * q, 0], [.135, .125, .055], [0, 0, 0], 9); }
  for (const s of [1, -1]) face(put, { ball: puff, box, T }, s * .072, s);
  // หางหักมุมเป็นสายฟ้า ยาวเป็นสองเท่าของเดิม
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const q = i % 2 ? 1 : -1, k = 1 - i * .062; put(box, i % 3 === 1 ? K : i % 3 ? CY : Y, [s * .60 + q * .035, -.90 - i * .135, 0], [.075 * k, .185, .035], [0, 0, q * .62], 1); }
  return b;
}

/* ---------- ท่าทาง: ท่าหลักเท่าร่างเดิมทุกท่า ต่างที่ตอนเปิดตัว ยืนรอ และชนะ   wo 3 = ว่าวเป็นกระดานใต้เท้า ---------- */
const P = base.poses, CALL = flat({ h: [0, .60, .02], hr: [.1, -.2, 0], c: [.30, -.1, 0], n: [.25, .2, 0], R: [-.30, .74, .34], L: [.26, .80, .30], r: [-.24, .09, -.16], l: [.22, .09, .22], W: [0, .5, .9] });
const THROW = flat({ h: [0, .84, 0], hr: [-.1, .1, 0], c: [-.34, .1, 0], n: [-.52, 0, 0], R: [-.26, 2.02, .06], L: [.44, 1.62, .16], r: [-.24, .09, -.18], l: [.24, .09, .18], W: [0, 1, 0] }), CLAIM = flat({ h: [0, .60, .02], hr: [.05, -.45, 0], c: [.05, -.35, 0], n: [.10, .75, 0], R: [-.64, 1.36, -.16], L: [.24, 1.24, .46], r: [-.36, .09, -.22], l: [.32, .09, .24], W: [-.55, .75, -.2] });
const RIDE = flat({ h: [0, 1.42, 0], hr: [0, -.95, 0], c: [-.10, -.1, 0], n: [.12, .95, 0], R: [-.17, 2.00, .27], L: [.17, 1.94, .30], r: [-.34, .74, -.10], l: [.34, .74, .10], rp: 0, lp: 0, W: [.9, .35, .1], wo: 3 });
const FACE = flat({ h: [.34, .84, 0], hr: [0, -.25, 0], c: [-.04, -.25, 0], n: [.04, .35, 0], R: [.12, 1.00, .36], L: [.68, 1.02, .20], r: [.16, .09, -.02], l: [.60, .09, .06], W: [.42, .88, .12], wo: 4 });
const poses = { ...P, adjust(out, f, t, time) {
  if (!f.buf) { mixTo(out, FACE, 1); return; } // ถ่ายรูปประจำตัว: ยืนคู่กับว่าว เห็นหน้ามันเต็มๆ
  const q = SEAT[f.id], e = q?.in ?? -1; if (e >= 0 && f.st === 'idle') { // เปิดตัว: เรียก ชูรับฟ้า แล้วตั้งท่า
    if (!q.long) return; mixTo(out, CALL, ease(e / 7) * (1 - ease((e - 10) / 6))); mixTo(out, THROW, ease((e - 10) / 6) * (1 - ease((e - 46) / 7))); mixTo(out, CLAIM, ease((e - 46) / 7) * (1 - ease((e - 66) / 9))); const j = e > HIT && e < HIT + 14 ? Math.sin(time * 90) * .02 : 0; out[0] += j; out[13] += j; return;
  }
  if (f.st === 'idle' && f.k.st === 'hand' && t % 260 > 236) { const u = hump((t % 260 - 236) / 24); out[13] += .34 * u; out[9] -= .22 * u; out[30] += .2 * u; return; } // ร่างนี้ไม่โดนดูดแล้ว โยนหลอดด้ายเล่น
  if (f.st !== 'win') { P.adjust(out, f, t, time); return; }
  const u = ease(t / 24), w = Math.sin(time * 1.9), v = Math.sin(time * 1.9 + .9); mixTo(out, RIDE, u); for (const i of [1, 13, 16, 19, 22]) out[i] += w * .07 * u; out[5] += v * .07 * u; out[6] += v * .04 * u;
} };

/* ---------- อนุภาค   w5 = 1 ตรงปลายแฉก 0 ตรงร่อง ---------- */
const W5 = 'float w5 = abs(fract(an / 6.28318 * 5. - 1.25) - .5) * 2.;', INKC = 'vec3(.07, .055, .16)', CYC = 'vec3(.52, .96, 1.)';
const particles = {
  // ห้าสายจากห้าแฉก รวบลงจุดเดียวกลางเงา แล้วเสากลางพุ่งทับ
  // (วาดสองเส้นแล้วพับซ้ายขวา + เส้นกลาง รอยหยักสุ่มชุดเดียว: แผ่นนี้ใหญ่ วนห้ารอบต่อพิกเซลแล้วแพงเกิน)
  wake_crown: `float y = p.y * .5 + .5, n = y * 5.4, h = s * 40. + floor(t * 5.) * 5., k = floor(n), j = (mix(hash(k + h), hash(k + 1. + h), fract(n)) - .5) * smoothstep(0., .30, y), Y_ = sqrt(max(y, 0.)), x = p.x - j * .38, q = abs(x), jj = j * (x < 0. ? -.62 : .50), d = min(min(abs(q - .74 * Y_ - jj * .7), abs(q - .40 * Y_ + jj)), abs(x + j * .18));
    float pl = smoothstep(.08, .22, t) * (1. - t) * .17, w = .070 * (1. - t * .6), b = abs(p.x) - pl * (.75 + .25 * y); a = max(sm(d - w * 1.75) * step(t, .62), sm(b - .035) * step(.09, t) * step(t, .80)); c = mix(${INKC}, vA, sm(d - w)); c = mix(c, vec3(1.), sm(d - w * .42)); if (b < .035 && t > .09) { c = mix(${INKC}, ${CYC}, sm(b)); c = mix(c, vec3(1.), sm(b + pl * .45)); }`,
  // ตราหน้าบึ้งในดาว ปากอ้าออกเรื่อยๆ
  wake_face: `${W5} float S = mix(.40, .98, pow(w5, 1.35)), d = r - S; a = sm(d) * (step(t, .62) + step(.70, t) * step(t, .86)); c = mix(${INKC}, vA, sm(d + .07)); c = mix(c, vec3(1.), sm(d + .24)); vec2 q = vec2(abs(p.x), p.y - .02); float ey = length((q - vec2(.17, .06)) * vec2(1., .8)) - .070, br = max(abs(p.y - .10 - q.x * .62) - .055, abs(q.x - .19) - .16);
    float o = .05 + .10 * smoothstep(0., .4, t), mz = (abs(fract(p.x * 6.5) - .5) - .25) * .22, m = max(abs(p.y + .20 - mz) - o * (1. - q.x * 1.6), q.x - .28); c = mix(c, ${INKC}, max(sm(min(ey, br)), sm(m)));`,
  // รอยบนพื้น: ดาวห้าแฉกไหม้ ร้อนก่อนแล้วค่อยดำ
  wake_burn: `${W5} float j = .05 + sin(an * 23. + s * 9.) * sin(r * 19. + s * 5.) * .05, S = mix(.30, .93, pow(w5, 1.7)), d = r - S + j, sp = (1. - w5) * .628 * r - .030 * (1. - r) - .004, hot = smoothstep(.34, .10, t + r * .12); a = max(sm(abs(d + .05) - .045), sm(sp + j * .12) * step(r, .97)); a = max(a, sm(d) * .42) * smoothstep(1., .72, t); c = mix(${INKC}, vA, sm(abs(d + .05) - .022) * hot); c = mix(c, vec3(1.), max(sm(sp + .012) * hot, step(t, .06)));`,
  // เส้นไฟแตกสองง่ามเหมือนก้ามปู
  wake_fork: `float x = p.x * .5 + .5, fr = floor(t * 4.) * 5. + s * 30., n = x * 5., j = (mix(hash(floor(n) + fr), hash(floor(n) + 1. + fr), fract(n)) - .5) * .8 * sin(min(x * 2., 1.) * 1.57), u = max(0., x - .42), d = abs(p.y - j * (1. - u) - u * 1.25), d2 = abs(p.y - j * (1. - u) + u * 1.15) + step(x, .42) * 9.; d = min(d, d2); float w = .20 * (1. - x * .75) * (1. - t * .7); a = sm(d - w * 1.7) * step(x, .97); c = mix(${INKC}, vA, sm(d - w)); c = mix(c, vec3(1.), sm(d - w * .42));`,
  // ดาวกระแทกห้าแฉก
  wake_spark: `${W5} float g = .08 + .06 * sin(an * 7. + s * 40.), S = mix(.30, .98 - g, pow(w5, 2.0)), hole = smoothstep(.35, 1., t); a = sm(r - S) * sm(hole * .9 - r); c = mix(${INKC}, vB, sm(r - S * .92)); c = mix(c, vA, sm(r - S * .80)); c = mix(c, vec3(1.), sm(r - S * .62));`,
  // คลื่นรูปดาวมน
  wake_wave: `${W5} float R = .84 + .10 * w5 * w5, w = .10 * (1. - t) + .012, d = abs(r - R) - w; a = max(sm(d), sm(abs(r - R + .17) - .020) * step(t, .55)); c = mix(vB, vA, sm(d + w * .55));`,
  // แท่งกรงไฟ
  wake_rod: `float e = smoothstep(0., .25, t), y = p.x * .5 + .5, d = abs(p.y) - .34 * (1. - smoothstep(.75, 1., t)), k = max(d, y - e); float n = max(abs(p.y) - .95, abs(fract(y * 5.) - .5) - .09); a = max(sm(k), sm(max(n, y - e))); c = mix(${INKC}, vA, sm(k + .16)); c = mix(c, vec3(1.), sm(k + .26)); if (n < 0.) c = mix(${INKC}, ${CYC}, sm(n + .03));`,
  // กรงเล็บสายฟ้าสามเส้นตามรอยเหวี่ยง
  wake_claw: `float q = fract(an / 6.28318 + .5), hd = smoothstep(0., .40, t) * .62, tl = smoothstep(.25, 1., t) * .62, u = clamp((q - tl) / max(.001, hd - tl), 0., 1.), in_ = step(tl, q) * step(q, hd), j = (noise(vec2(q * 22., s * 9.)) - .5) * .07, w = .078 * sin(u * 3.1416), d = min(abs(r - .88 - j) - w, min(abs(r - .63 - j) - w * 1.2, abs(r - .40 - j) - w * .8)); a = sm(d - .022) * in_; c = mix(${INKC}, vA, sm(d)); c = mix(c, vec3(1.), sm(d + w * .55));`,
};

/* ---------- เสียง: ฟ้าลึกกว่าเดิม เสียงคำราม และโน้ตห้าตัวของห้าแฉก ---------- */
const NOTE = [0, 3, 5, 7, 10].map(n => 392 * 2 ** (n / 12));
const lit = (s, i, v = .13) => { if (!s.ready() || !(i >= 0)) return; i = Math.min(4, i | 0); s.tone(NOTE[i], NOTE[i] * .995, .16, v, { type: 'triangle', dirty: false, a: .003, wet: .5 }); s.noise(4200 + i * 700, 6000, .02, v * 1.6, { q: 2 }); };
const roar = (s, v = .5, d = .6, at = 0) => { if (!s.ready()) return; s.tone(92, 46, d, v, { type: 'sawtooth', at, a: .05, wet: .4 }); s.tone(139, 61, d * .9, v * .5, { type: 'square', at: at + .02, a: .06 }); s.noise(520, 190, d, v * .9, { at, a: .06, q: 1.2, wet: .7 }); };
const boom = (s, lv) => { if (!s.ready()) return; const v = [.62, .82, 1.12][lv]; s.noise(9500, 1500, .04, v, { q: .3, wet: .5 }); s.noise(7000, 900, .05, v * .7, { at: .045, q: .4, wet: .5 }); s.noise(3000, 180, .20, v * .8, { at: .06, q: .5, wet: .6 }); s.tone(230, 30, .30 + lv * .16, v, { at: .05, wet: .25 }); if (lv > 1) { s.noise(360, 55, 1.4, .8, { at: .12, type: 'lowpass', wet: 1 }); s.tone(58, 27, 1.1, .7, { at: .1 }); } };

let tint = null; const paint = V => tint ||= Object.fromEntries(Object.entries({ y: Y, k: NAVY, w: '#ffffff', p: PUFF, i: INDI, c: CY }).map(([n, c]) => [n, new V.T.Color(c)]));
const vec = (V, x, y, z) => new V.T.Vector3(x, y, z);
const cloud = (V, x, y, z, n, sp = 1, S = .26, o = {}) => { const c = paint(V); for (let i = 0; i < n * V.fx.q; i++) { const a = i / n * TAU + rnd(0, .8), s = S * rnd(.7, 1.2); V.fx.add({ k: 'smoke', p: vec(V, x + Math.sin(a) * .15, y, z + Math.cos(a) * .15), v: vec(V, Math.sin(a) * 2.6 * sp, rnd(.3, 1.4) * sp, Math.cos(a) * 2.6 * sp), drag: 4, w: s * .5, h: s * .5, w1: s, h1: s, life: rnd(.30, .55), rot: rnd(0, 6), ca: i % 3 ? c.p : c.i, cb: c.k, z: 2.4, ...o }); } };
const fork = (V, p, d, len, o = {}) => { const c = paint(V); V.fx.add({ k: 'wake_fork', p: p.clone().addScaledVector(d, len * .5), dir: d, w: len * .5, h: .05 + len * .16, life: rnd(.12, .2), mode: 'along', ca: c.y, cb: c.k, z: 7, ...o }); };
const spit = (V, p, n, len = .4, o) => { for (let i = 0; i < n; i++) fork(V, p, vec(V, rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize(), len * rnd(.7, 1.2), o); };
const mask = (V, x, y, z, S, life = .34, o = {}) => { const c = paint(V); V.fx.add({ k: 'wake_face', p: vec(V, x, y, z), w: S * .5, h: S * .5, w1: S, h1: S, life, ca: c.y, cb: c.k, z: 5, ...o }); };
// ฟ้าผ่าหนึ่งครั้ง   lv 0 = ลูกในอัลติ 1 = ธรรมดา 2 = เต็มแรง
function strike(V, x, z, r, lv, H = 4.6) {
  const { fx } = V, c = paint(V), hi = lv > 1, q = fx.q; fx.add({ k: 'wake_crown', p: vec(V, x, H / 2 - .02, z), w: [.80, .95, 1.25][lv], h: H / 2, life: [.26, .32, .42][lv], ca: c.y, cb: c.k, z: 8.8, pull: .1 });
  fx.add({ k: 'wake_burn', p: vec(V, x, .032, z), mode: 'ground', rot: Math.PI, w: r * 1.04, h: r * 1.04, life: [1.1, 1.6, 2.6][lv], ca: c.y, cb: c.k, z: .2 }); fx.add({ k: 'wake_wave', p: vec(V, x, .05, z), mode: 'ground', w: r * .3, h: r * .3, w1: r * 1.12, h1: r * 1.12, life: .30, ca: c.w, cb: c.c, z: 1.4 });
  fx.add({ k: 'wake_spark', p: vec(V, x, .34, z), w: r * .3, h: r * .3, w1: r * (hi ? .95 : .7), h1: r * (hi ? .95 : .7), life: .18, rot: rnd(-.3, .3), ca: c.y, cb: c.c, z: 7.6 });
  if (hi) { mask(V, x, 1.55, z, 1.05, .34, { pull: -.7, z: 1.5 }); }
  for (let i = 0; i < 5; i++) { const a = i * TAU / 5, d = vec(V, Math.sin(a), .10, Math.cos(a)).normalize(); fork(V, vec(V, x + d.x * r * .12, .16, z + d.z * r * .12), d, r * .86, { life: .16 + lv * .05, z: 6, h: .13 + lv * .03 }); }
  for (let i = 0; i < [4, 7, 13][lv] * q; i++) fx.add({ k: 'shard', p: vec(V, x, .1, z), v: vec(V, rnd(-4, 4), rnd(2, hi ? 9 : 6), rnd(-4, 4)), g: 17, w: rnd(.03, .08), h: rnd(.05, .12), rot: rnd(0, 6), dr: rnd(-16, 16), life: rnd(.4, .8), ca: i % 2 ? c.y : c.c, cb: c.k, z: 3 });
  cloud(V, x, .16, z, [3, 5, 9][lv], hi ? 1.7 : 1.2, hi ? .34 : .25);
}
const wake = (V, i, v = 1) => { const q = seat(i); q.roar = Math.max(q.roar, v); };

export default {
  ...base, id: 'kite_wake', of: 'kite', wake: true, name: 'จอมพายุจุฬา', colors: [Y, CY, W], dark: '#3b3400', portrait: .12, poses, particles, trail: { width: .19, kind: 0 },
  gear(b, G) {
    const { tube, ball, T } = G, put = (g, c, at, scale, rot) => b.add(g, c, { bone: 15, at, scale, rot }), hoop = new T.TorusGeometry(1, .16, 5, 14).rotateX(Math.PI / 2), disc = star(T, .245, .05).rotateX(Math.PI / 2);
    // หลอดด้าย: จานกลายเป็นเฟืองดาวห้าแฉก ด้ายกลายเป็นขดไฟ ปลายเป็นฉนวนสามชั้น
    put(tube, NAVY, [0, .08, 0], [.032, .44, .032]); put(ball, Y, [0, -.15, 0], [.055, .055, .055]); for (const y of [-.05, .03]) put(tube, Y, [0, y, 0], [.042, .022, .042]);
    for (const [y, r] of [[.155, 0], [.475, .63]]) { put(disc, K, [0, y, 0], [1.12, 1, 1.12], [0, r, 0]); put(disc, Y, [0, y, 0], [.90, 1.25, .90], [0, r, 0]); }
    put(tube, '#d8fbff', [0, .315, 0], [.095, .27, .095]); for (let i = 0; i < 4; i++) put(hoop, i % 2 ? Y : CY, [0, .222 + i * .062, 0], [.130, .130, .130], [i % 2 ? .22 : -.22, 0, 0]);
    for (const [y, r] of [[.535, .070], [.585, .054], [.63, .038]]) put(ball, y > .6 ? CY : INDI, [0, y, 0], [r, .026, r]);
    kite(b, G, 16);
  },
  weapon(a, X) {
    const { T, P, R, M, k } = X, wo = P[35], sl = k?.st === 'hand' && a.sled ? 1 : 0; a.sk = (a.sk || 0) + (sl - (a.sk || 0)) * (1 - Math.exp(-26 * (X.dt || .016))); base.weapon(a, X); if (a.fly) { M[16].makeScale(0, 0, 0).setPosition(a.at.x, -9, a.at.z); return; } if (wo <= 2.02 && a.sk < .04) return;
    // ว่าวเป็นกระดาน: ใต้เท้าตอนชนะ ใต้ตัวตอนสไลด์
    let S = 0; const w = a.kr ||= { p: new T.Vector3(), q: new T.Quaternion(), e: new T.Euler(), t: new T.Vector3(), s: new T.Vector3(), r: new T.Quaternion(), g: new T.Quaternion() }, sd = wo <= 2.02, u = sd ? a.sk : ease(wo - 2); S = lerp(.5, sd ? .84 : 1.0, u); R.decompose(w.t, w.r, w.s); if (sd) { w.p.set((P[0] + P[18] + P[21]) / 3, .14, (P[2] + P[20] + P[23]) / 3 + .06).applyMatrix4(R); w.q.copy(w.r).multiply(w.g.setFromEuler(w.e.set(-1.42, 0, 0))); M[16].decompose(w.t, w.r, w.s); w.p.lerpVectors(w.t, w.p, u); w.q.copy(w.r.slerp(w.q, u)); }
    else if (wo > 3.5) { w.p.set(-.30, 1.18, -.42).applyMatrix4(R); w.q.copy(w.r).multiply(w.g.setFromEuler(w.e.set(0, .10, .14))); S = .60; }
    else { w.p.set(0, (P[19] + P[22]) / 2 - .16, .02).applyMatrix4(R); w.q.copy(w.r).multiply(w.g.setFromEuler(w.e.set(-.98, 0, P[5] * .6))); } M[16].compose(w.p, w.q, w.s.set(S, S, S));
  },
  hitFx(fx, e, { p, d, S, lv, q }) {
    const [y, c, w] = this.tint, k = this.ink ||= new y.constructor(NAVY), up = e.react === 'launch', n = Math.round((2 + lv * 1.5) * q);
    fx.add({ k: 'wake_spark', p, w: S * .5, h: S * .5, w1: S * (.85 + lv * .14), h1: S * (.85 + lv * .14), life: .16 + lv * .03, rot: rnd(-.6, .6), ca: y, cb: c, z: 9, pull: .5 });
    for (let i = 0; i < n; i++) { const v = d.clone(); v.x += rnd(-1, 1); v.y += rnd(-.7, 1) + (up ? .8 : 0); v.z += rnd(-1, 1); v.normalize(); const l = S * rnd(.7, 1.15); fx.add({ k: 'wake_fork', p: p.clone().addScaledVector(v, l * .5), dir: v, v: v.clone().multiplyScalar(2 + lv), drag: 5, w: l * .5, h: .08 + S * .17, life: rnd(.14, .24), mode: 'along', ca: y, cb: k, z: 9.2 }); }
    for (let i = 0; i < (3 + lv * 3) * q; i++) fx.add({ k: 'shard', p, v: d.clone().multiplyScalar(rnd(2, 6)).add(p.clone().set(rnd(-2, 2), rnd(1, 5), rnd(-2, 2))), g: 16, w: rnd(.03, .07), h: rnd(.05, .10), rot: rnd(0, 6), dr: rnd(-14, 14), life: rnd(.3, .6), ca: i % 2 ? y : c, cb: k, z: 6 });
    if (lv > 1) { fx.add({ k: 'wake_face', p: p.clone(), v: d.clone().multiplyScalar(1.2).add(p.clone().set(0, 2.4, 0)), drag: 3, w: S * .3, h: S * .3, w1: S * .58, h1: S * .58, rot: rnd(-.3, .3), life: .5 + lv * .06, ca: y, cb: k, z: 9.7, pull: .7 }); fx.dust(e.x, e.z, lv * 2, 3 + lv, .24); }
    if (lv > 2) { fx.add({ k: 'wake_wave', p, w: S * .3, h: S * .3, w1: S * 1.3, h1: S * 1.3, life: .26, ca: w, cb: c, z: 8, pull: .3 }); if (!fx.soft) FRAME.t = .16; }
    return true;
  },
  ev: {
    ...base.ev,
    up(V, e) { const s = V.snd, f = V.w.f[e.id], c = paint(V); flap(s, 5, .35); roar(s, .22, .28); if (s.ready()) s.noise(300, 2600, .30, .4, { a: .1, q: 1.4, wet: .4 }); wake(V, e.id, .8); cloud(V, f.x, .25, f.z, 6, 1.2, .24, { z: 1 }); for (let i = 0; i < 4; i++) { const u = i / 4; V.fx.add({ k: 'wake_wave', p: vec(V, lerp(f.x, e.x, u * .7), 1.3 + u * 1.3, lerp(f.z, e.z, u * .7)), mode: 'ground', w: .2, h: .2, w1: .75 - u * .3, h1: .75 - u * .3, t: -u * .09, life: .26, ca: c.w, cb: c.c, z: 5 }); } },
    bolt(V, e) {
      const o = V.w.f[e.id], ub = e.r === MOVES.kite_ub.r, end = ub && !o.k.n && !o.k.m.length, lv = e.lv > 2 || end ? 2 : ub ? 0 : 1, me = V.w.f[0]; MISS[e.id] = !V.w.f.some(p => p !== o && p.st === 'hurt' && p.t < 3) && o.st === 'atk'; strike(V, e.x, e.z, e.r, lv, ub ? 5.2 : 4.6); boom(V.snd, lv); wake(V, e.id, lv > 1 ? 1.2 : .7); seat(e.id).flick = 1; if (lv > 1) roar(V.snd, .42, .7, .12);
      V.shake(lv > 1 ? .66 : .34); if (Math.hypot(me.x - e.x, me.z - e.z) < 3) V.buzz(lv > 1 ? 45 : 18); if (lv > 1) { V.hitAt.set(e.x, .8, e.z); if (!V.fx.soft) FRAME.t = .16; V.lines(1, 2.6); V.flash([[-1, 42]]); }
    },
    fizz(V, e) { const c = paint(V); spit(V, vec(V, e.x, 1, e.z), 5, .6); crackle(V.snd, 5, .4); mask(V, e.x, 1, e.z, .34, .26, { z: 8 }); V.fx.add({ k: 'wake_wave', p: vec(V, e.x, 1, e.z), w: .7, h: .7, w1: .2, h1: .2, life: .18, ca: c.w, cb: c.c, z: 7 }); },
    self(V, e) { const b = V.acts[e.id]; b.zap = 26; b.flash = 1; buzz(V.snd, .34, .3); V.shake(.3); mask(V, e.x, 2.15, e.z, .40, .7, { z: 9.6, v: vec(V, 0, .5, 0) }); V.tag({ x: e.x, y: 1.5, z: e.z }, e.id ? 'ช็อตตัวเอง!' : 'โดนฟ้าตัวเอง!', e.id ? 1 : 0); if (!e.id) V.buzz(40); },
    cut(V, e) { const f = V.w.f[e.id], s = V.snd; spit(V, vec(V, e.x, SKY, e.z), 5, .6); cloud(V, e.x, SKY, e.z, 8, 1.3, .32); if (s.ready()) { s.tone(980, 180, .20, .3, { type: 'triangle', dirty: false, wet: .4 }); s.noise(3000, 700, .08, .5); s.tone(300, 90, .5, .2, { type: 'sawtooth', at: .08, dirty: false, a: .04 }); } flap(s, 7, .3); V.tag({ x: f.x, y: 1.6, z: f.z }, 'สายขาด!', e.id ? 1 : 0); },
    swat(V, e) { base.ev.swat(V, e); const y = V.w.f[e.to]?.y > .3 ? 2.2 : 1; cloud(V, e.x, y, e.z, 7, 1.4, .30); },
    home(V, e) { const f = V.w.f[e.id], s = V.snd; flap(s, 3, .35); s.grab(); for (let i = 0; i < 3; i++) lit(s, i * 2, .08); V.acts[e.id].thump = 1; cloud(V, f.x, 1.3, f.z, 5, .8, .24); spit(V, vec(V, f.x, 1.3, f.z), 3, .4); },
    dive(V, e) { const s = V.snd, c = paint(V); if (s.ready()) { s.noise(500, 4200, .34, .6, { a: .06, q: 1.6, wet: .3 }); s.tone(880, 150, .36, .24, { type: 'sawtooth', dirty: false }); } roar(s, .34, .4); wake(V, e.id, 1.3); V.shake(.24); cloud(V, e.x - e.dx * .5, .3, e.z - e.dz * .5, 6, 1.4, .24, { z: 1 }); V.fx.add({ k: 'wake_wave', p: vec(V, e.x, .95, e.z), n: vec(V, e.dx, .1, e.dz).normalize(), mode: 'wall', w: .3, h: .3, w1: 1.15, h1: 1.15, life: .24, ca: c.w, cb: c.c, z: 6 }); },
    mark(V, e) { const s = V.snd; if (s.ready()) { s.tone(NOTE[4], NOTE[4] * 1.5, .07, .15, { type: 'square', dirty: false }); s.noise(700, 1500, .16, .10, { a: .08, q: 2 }); } seat(e.id).look = 1; },
    storm(V, e) {
      const c = paint(V), s = V.snd, y = 1.5; boom(s, 2); roar(s, .7, 1.2, .1); V.shake(.8); V.hitAt.set(e.x, 1.8, e.z); if (!V.fx.soft) FRAME.t = .3; V.lines(1.3, 1.8); V.flash([[-1, 50], [1, 50]]); V.call(e.id ? 'วิ่ง! ฟ้าไล่ผ่า' : 'พายุลืมตา!', 1); V.acts[e.id].flash = 1.2; Object.assign(seat(e.id), { roar: 1.6, flick: 1 });
      V.fx.add({ k: 'wake_crown', p: vec(V, e.x, 2.6, e.z), w: 1.3, h: 2.6, life: .5, ca: c.y, cb: c.k, z: 1, pull: -.9 }); for (let i = 0; i < 5; i++) { const a = i * TAU / 5; fork(V, vec(V, e.x + Math.sin(a) * .5, .12, e.z + Math.cos(a) * .5), vec(V, Math.sin(a), .04, Math.cos(a)).normalize(), 2.2, { v: vec(V, Math.sin(a) * 6, 0, Math.cos(a) * 6), drag: 4, life: .42, z: 5 }); } cloud(V, e.x, .2, e.z, 9, 3.2, .28, { z: 1 }); V.fx.add({ k: 'wake_wave', p: vec(V, e.x, .06, e.z), mode: 'ground', w: .5, h: .5, w1: 2.5, h1: 2.5, life: .32, ca: c.c, cb: c.i, z: 1.4 });
    },
  },
  swing(V, e, m) {
    const s = V.snd; if (m.parry) { buzz(s, .10, .08); for (let i = 0; i < 5; i++) if (s.ready()) s.tone(NOTE[i] * 2, NOTE[i] * 2, .05, .07, { at: i * .022, type: 'triangle', dirty: false }); s.swing(1); } else if (e.move === 'kite_fly') { roar(s, .10, .4); } else if (e.move === 'kite_zap' || e.move === 'kite_big') { if (s.ready()) { s.noise(300, 2400, m.from / 60, .20, { a: .16, q: 1.4, wet: .4 }); s.tone(55, 110, m.from / 60, .22, { type: 'sawtooth', a: .12 }); } } else if (e.move === 'kite_w') { base.swing(V, e, m); if (s.ready()) s.tone(180, 520, .40, .12, { type: 'triangle', dirty: false, a: .05 }); } else if (e.move === 'kite_u') { s.charge(); roar(s, .3, .5); } else { s.swing(m.lv > 1 ? 2 : 1); if (s.ready()) s.noise(5200, 2600, .09, .14, { q: 2, at: .03 }); } return true;
  },
  move(V, f, a, t, id) {
    const c = paint(V), { fx } = V, k = f.k, x = Math.sin(f.face), z = Math.cos(f.face), m = MOVES[id], e = fx.cam.matrixWorld.elements, dir = x * e[0] + z * e[2] >= 0 ? 1 : -1;
    // ฝนเทลงมาในเสาใต้ว่าว ยิ่งลากนานยิ่งหนัก
    if (id === 'kite_fly' && k.st === 'up') { const q = clamp(k.c / FULL, 0, 1); if (t % (q < 1 ? 5 : 3) === 0) { const r = rnd(0, 1), n = rnd(0, 6.28); fx.add({ k: 'streak', p: vec(V, k.x + Math.sin(n) * r, rnd(1.4, 2.4), k.z + Math.cos(n) * r), v: vec(V, 0, -9, 0), w: .20, h: .018, life: .17, mode: 'along', ca: c.c, cb: c.p, z: 3 }); } if (t % (q < 1 ? 9 : 6) === 0) fork(V, vec(V, k.x + rnd(-.5, .5), SKY - .4, k.z), vec(V, rnd(-.5, .5), -1, rnd(-.3, .3)).normalize(), .4 + q * .5, { z: 5 }); const n = Math.floor(q * 5); if (k.c > 1 && Math.floor((k.c - 1) / FULL * 5) < n && k.c <= FULL) lit(V.snd, n - 1);
      if (k.c === FULL) { roar(V.snd, .34, .5); wake(V, f.id, 1.2); cloud(V, k.x, SKY, k.z, 9, 1.4, .32); fx.add({ k: 'wake_spark', p: vec(V, k.x, SKY, k.z), w: .8, h: .8, w1: 1.7, h1: 1.7, life: .22, ca: c.y, cb: c.c, z: 4, pull: -.4 }); fx.add({ k: 'wake_wave', p: vec(V, k.x, .05, k.z), mode: 'ground', w: 2.4, h: 2.4, w1: 1.6, h1: 1.6, life: .22, ca: c.w, cb: c.c, z: 1.4 }); } if (t % 40 === 0) roar(V.snd, .05 + q * .10, .5); }
    if ((id === 'kite_zap' || id === 'kite_big') && t < m.from) { const L = m.from - 4, n = Math.floor(t / L * 5); if (t <= L && Math.floor((t - 1) / L * 5) < n) { lit(V.snd, n - 1); const A = (n - 1) * TAU / 5; fork(V, vec(V, k.x + e[0] * Math.sin(A) * .8, SKY + Math.cos(A) * .8, k.z + e[2] * Math.sin(A) * .8), vec(V, e[0] * Math.sin(A), Math.cos(A), e[2] * Math.sin(A)).normalize(), .5, { z: 6 }); } }
    if ((id === 'kite_zap' || id === 'kite_big') && MISS[f.id] && t === m.from + 12) { if (V.snd.ready()) { V.snd.tone(300, 210, .16, .14, { type: 'triangle', dirty: false }); V.snd.tone(210, 90, .34, .16, { type: 'sawtooth', at: .17, dirty: false, a: .04 }); } cloud(V, k.x, .2, k.z, 3, .6, .24); }
    if (id === 'kite_1' && t === m.from - 1) fx.add({ k: 'wake_claw', p: vec(V, f.x + x * .45, 1.16, f.z + z * .45), w: dir * .88, h: .74, life: .20, rot: dir * -.35, ca: c.y, cb: c.k, z: 7 });
    if (id === 'kite_2' && t === m.from - 2) { fx.add({ k: 'wake_claw', p: vec(V, f.x + x * .3, .95, f.z + z * .3), mode: 'ground', w: 1.75, h: 1.75, life: .26, rot: -f.face + 1.2, ca: c.y, cb: c.k, z: 5 }); fx.add({ k: 'wake_claw', p: vec(V, f.x + x * .5, 1.1, f.z + z * .5), w: dir * 1.2, h: .62, life: .22, ca: c.c, cb: c.k, z: 6 }); } if (id === 'kite_2' && t > 9 && t < 17 && t % 2 === 0) spit(V, a.tip.clone(), 1, .5);
    if (id === 'kite_d') { if (t === 2) fx.add({ k: 'wake_wave', p: vec(V, f.x, .05, f.z), mode: 'ground', w: 1, h: 1, w1: .3, h1: .3, life: .12, ca: c.w, cb: c.c, z: 1.4 }); if (t > 6 && t < 24 && t % 3 === 0) { fork(V, vec(V, f.x + x * .9, .10, f.z + z * .9), vec(V, -x, .06, -z).normalize(), 1.7, { z: 2, life: .28, h: .34 }); fx.add({ k: 'wake_claw', p: vec(V, f.x + x * .75, .36, f.z + z * .75), w: -dir * .72, h: .72, life: .15, rot: dir * .5, ca: c.c, cb: c.k, z: 6 }); cloud(V, f.x, .12, f.z, 2, .7, .22); } }
    if (id === 'kite_r' && t < m.from && t % 4 === 1) { const o = k.st === 'up' ? k : { x: f.x + x * .4, z: f.z + z * .4 }; spit(V, vec(V, o.x, k.st === 'up' ? SKY : 1.3, o.z), 1, .45); }
    if (id === 'kite_k' && t > 6 && t < 40) { if (t % 3 === 0) cloud(V, f.x - x * .5, f.y + 2.0, f.z - z * .5, 1, .4, .24, { z: 1 }); if (t % 4 === 0) fx.add({ k: 'wake_claw', p: vec(V, f.x + x * .85, f.y + .82, f.z + z * .85), w: -dir * .50, h: .50, life: .14, rot: dir * .5, ca: c.y, cb: c.k, z: 6 }); if (t % 3 === 1) fx.add({ k: 'streak', p: vec(V, f.x + rnd(-.5, .5), f.y + rnd(.8, 2.2), f.z + rnd(-.5, .5)), v: vec(V, -x * 7, 0, -z * 7), drag: 3, w: rnd(.4, .7), h: .03, life: .22, mode: 'along', ca: c.c, cb: c.p, z: 5 }); }
    if (id === 'kite_s' && t > 3 && t < 20) { const n = Math.floor(t / 3.6); if (t % 4 === 0) { lit(V.snd, Math.min(4, n - 1)); const A = n * TAU / 5; fork(V, vec(V, f.x + Math.sin(A) * .55, f.y + 2.3, f.z + Math.cos(A) * .55), vec(V, 0, -1, 0), 1.5, { life: .22, h: .14 }); } }
    if (id === 'kite_g' && t === 1) for (let i = 0; i < 5; i++) { const A = f.face + (i + .5) * TAU / 5; fx.add({ k: 'wake_rod', p: vec(V, f.x + Math.sin(A) * .72, .86, f.z + Math.cos(A) * .72), dir: vec(V, 0, 1, 0), mode: 'along', w: .84, h: .070, life: m.parry.win / 60 + .04, ca: c.y, cb: c.k, z: 4 }); } if (id === 'kite_g' && t < 17 && t % 6 === 1) spit(V, a.tip.clone(), 1, .4);
    if (id === 'kite_g2' && t === 4) { strike(V, f.x, f.z, 1.9, 1); boom(V.snd, 1); V.shake(.35); a.flash = 1; for (let i = 0; i < 5; i++) { const A = (i + .5) * TAU / 5; fx.add({ k: 'wake_rod', p: vec(V, f.x + Math.sin(A) * .8, .9, f.z + Math.cos(A) * .8), v: vec(V, Math.sin(A) * 5, 1.5, Math.cos(A) * 5), drag: 4, dir: vec(V, Math.sin(A) * .7, 1, Math.cos(A) * .7).normalize(), mode: 'along', w: .5, h: .07, t: -.0, life: .24, ca: c.c, cb: c.k, z: 5 }); } }
    if (id === 'kite_u' && t < 28) { if (t % 3 === 0) { const A = rnd(0, 6.28); fork(V, vec(V, f.x + Math.sin(A) * 1.3, rnd(.2, 2), f.z + Math.cos(A) * 1.3), vec(V, -Math.sin(A), rnd(-.2, .2), -Math.cos(A)).normalize(), .8, { z: 7 }); } const n = Math.floor(t / 25 * 5); if (t <= 25 && Math.floor((t - 1) / 25 * 5) < n) lit(V.snd, n - 1, .16); }
  },
  tick(V, f, a) {
    const c = paint(V), k = f.k, w = V.w, q = seat(f.id), s = V.snd; TIP[f.id] = a.tip; a.sled = f.st === 'atk' && f.move === 'kite_d' && f.t > 4 && f.t < 27; q.calm = !V.opt.flash;
    // ---- เปิดตัว ----
    if (w.phase === 'ready' && !w.practice) {
      if (q.rd !== w.round + w.seed * 9) { q.rd = w.round + w.seed * 9; q.skip = 0; } q.long = big(w); if (Object.values(f.buf).some(v => v > 0)) q.skip = 1; const t = q.in = q.skip ? -1 : w.pt, L = q.long, hit = L ? HIT : 12;
      const X_ = q.ex ?? f.x, Z_ = q.ez ?? f.z; if (t >= 0) { if (t === 2 && L) roar(s, .12, .5); if (t === 12 && L) { flap(s, 6, .4); cloud(V, f.x, .3, f.z, 5, 1, .2, { z: 1 }); } if (t === hit) { q.roar = 1.6; if (L) { V.fx.add({ k: 'wake_crown', p: vec(V, X_, 3.7, Z_), w: crowd(w) ? .6 : .95, h: 2.0, life: .34, ca: c.y, cb: c.k, z: 4, pull: -.2 }); boom(s, 1); roar(s, .5, .8, .08); V.shake(.36); cloud(V, X_, 1.72, Z_, 8, 3.6, .24, { z: 1, pull: -.6, life: .26 }); V.fx.add({ k: 'wake_spark', p: vec(V, X_, 1.72, Z_), w: .9, h: .9, w1: 2.0, h1: 2.0, life: .22, ca: c.y, cb: c.c, z: 1, pull: -.6 }); V.fx.add({ k: 'wake_wave', p: vec(V, X_, 1.72, Z_), w: .8, h: .8, w1: crowd(w) ? 1.5 : 2.3, h1: crowd(w) ? 1.5 : 2.3, life: .30, ca: c.w, cb: c.c, z: 1, pull: -.6 }); if (lead(w, f.id)) V.flash([[-1, 42]]); } else { roar(s, .2, .4); spit(V, vec(V, f.x, 1.5, f.z), 4, .5); } } if (L && t > hit && t < 44 && t % 6 === 0) { spit(V, vec(V, X_, 1.72, Z_), 1, .9); lit(s, Math.min(4, (t - hit) / 6 | 0), .10); } if (L && t === LANDS) { V.acts[f.id].thump = 1; cloud(V, f.x, .3, f.z, 5, 1.1, .2, { z: 1 }); s.grab?.(); } }
    } else q.in = -1; if (q.in >= LEN) q.in = -1; a.fly = q.in >= 12 && q.in < LANDS && q.long;
    if (f.st === 'idle' && k.st === 'hand' && f.t % 260 > 236 && f.t % 8 === 0) spit(V, a.tip.clone(), 1, .36);
    // ---- ชนะ: ขี่ว่าว แล้วเมฆก้อนเล็กตามไปฝนตกใส่คนแพ้ ----
    if (f.st === 'win') { if (f.t === 10) roar(s, .3, .6); if (f.t % 20 === 0) flap(s, 2, .10); if (f.t % 5 === 0) cloud(V, f.x + rnd(-.4, .4), f.y + .55, f.z, 1, .5, .20, { z: 1 }); if (w.phase === 'over') for (const o of w.f) { if (o.id === f.id || o.out || o.st === 'win') continue; if (f.t % 8 === 0) for (let j = -1; j < 2; j++) V.fx.add({ k: 'smoke', p: vec(V, o.x + j * .32, 1.5 + (j ? 0 : .10), o.z), s: .3 + j * .1, w: j ? .26 : .34, h: j ? .22 : .30, w1: j ? .28 : .36, h1: j ? .24 : .32, life: .30, ca: j ? c.i : c.p, cb: c.k, z: 6 }); if (f.t % 2 === 0) V.fx.add({ k: 'streak', p: vec(V, o.x + rnd(-.42, .42), 1.2, o.z + rnd(-.3, .3)), v: vec(V, 0, -5, 0), w: .13, h: .028, life: .22, mode: 'along', ca: c.c, cb: c.p, z: 5 }); } }
    // กระดูกตอนโดนช็อต: วาดให้ทุกคนจากคนถือว่าวคนแรกเท่านั้น ร่างนี้โครงกระดูกเต้นสลับท่า
    if (w.f.find(o => o.item === 'kite').id === f.id) V.acts.forEach((b, i) => { if (!(b.zap > 0)) return; b.zap--; const o = w.f[i]; if (o.out) { b.zap = 0; return; } const n = Math.floor(b.zap / 3); if (n % 2 === 0) V.fx.add({ k: 'kite_bone', p: vec(V, o.x, o.y + .98 + (n % 4 ? .10 : 0), o.z), w: n % 4 ? .84 : -.92, h: n % 4 ? .99 : .90, rot: n % 4 ? .18 : -.18, life: .020, s: b.zap * .013, ca: n % 4 ? c.y : c.c, cb: c.k, z: 9.4, pull: .55 }); if (b.zap % 4 === 0) spit(V, vec(V, o.x, o.y + rnd(.5, 1.5), o.z), 1, .55, { z: 9.5 }); });
    if (k.st === 'dive' && k.t % 2 === 0) { const p = vec(V, k.x, .95, k.z); fork(V, vec(V, k.x + rnd(-.3, .3), .95 + rnd(-.3, .3), k.z), vec(V, -k.dx, rnd(-.2, .3), -k.dz).normalize(), 1.1, { z: 5 }); if (k.t % 4 === 0) V.fx.add({ k: 'wake_wave', p, n: vec(V, k.dx, .15, k.dz).normalize(), mode: 'wall', w: .35, h: .35, w1: .9, h1: .9, life: .2, ca: c.w, cb: c.c, z: 5 }); if (k.t % 4 === 0) cloud(V, k.x - k.dx * .8, .45, k.z - k.dz * .8, 1, .4, .19, { z: 1, life: .26 }); }
    if (k.st === 'lost' && k.t < 60 && k.t % 14 === 0) { flap(s, 1, .16); cloud(V, k.x, 1.4, k.z, 1, .4, .2); }
  },
  hit(V, e) { base.hit(V, e); if (e.lv > 1) roar(V.snd, .14, .2); },
  glow(G, f, t, time) { const q = SEAT[f.id]; if (f.k.n > 0 || (f.st === 'atk' && f.move === 'kite_fly' && f.k.c >= FULL)) G.set(Y).multiplyScalar(q?.calm ? .4 : .40 + .22 * Math.sin(time * 30)); else if (q?.in > HIT && q.in < 46 && q.long) G.set(CY).multiplyScalar(.45 * (1 - (q.in - HIT) / 22)); },

  /* ---------- ของในสนาม ---------- */
  field({ T, i, scene, cam, shared, add, PLAIN }) {
    const G = { T, ball: new T.SphereGeometry(1, 10, 7), box: new T.BoxGeometry(1, 1, 1) }, b = new Build(); kite(b, G); const geo = b.done(), mkU = () => ({ ...shared, uSee: { value: 0 }, uMood: { value: 0 }, uHot: { value: 0 }, uSway: { value: 0 }, uOpen: { value: 0 }, uRoar: { value: 0 }, uFold: { value: 0 }, uLit: { value: 0 }, uShut: { value: 0 }, uLook: { value: new T.Vector2() } }), u = mkU(), us = mkU();
    // หน้าพายุ: ก้อนเมฆรูปดาวห้าแฉก หน้าเดียวกับว่าว
    const S = new Build(), blob = new T.SphereGeometry(1, 10, 6), sp = (g, c, at, scale, rot = [0, 0, 0], part = 0) => S.add(g, c, { bone: part, at, scale, rot }); sp(blob, INDI, [0, 0, -.10], [.62, .56, .10]); for (let n = 0; n < 5; n++) { const a = n * TAU / 5; for (const [r, q, c, o] of [[.50, .235, INDI, 0], [.76, .155, PUFF, .05], [.94, .085, PUFF, -.04], [.58, .150, NAVY, .52], [.50, .120, PUFF, -.42]]) sp(blob, c, [Math.sin(a + o) * r, Math.cos(a + o) * r, -.12], [q, q * .92, .08], [0, 0, 0], 9); } face(sp, { ball: blob, box: G.box, T }, .03, 1, '#0c0a22'); const sgeo = S.done();
    const VS = `attribute float bone; attribute vec3 color, sn; uniform float uTime, uMood, uSway, uOut, uOpen, uRoar, uFold, uShut; uniform vec2 uRes, uLook; varying vec3 vN, vC, vW; varying vec2 vP;
      void main(){ vec3 q = position; vC = color; vP = vec2(bone, 0.); if (bone > .5 && bone < 1.5) { float y = max(0., -.8 - q.y); q.x += sin(uTime * 8. + y * 5. + sign(q.x) * 1.4) * y * .30 * (1. - uShut * .8) - uSway * y * 1.2; q.y += y * y * .20 * abs(uSway) + y * .30 * uFold; }
        else if (bone > 7.5 && bone < 9.5) { float A = atan(q.x, q.y), id = floor(A / 1.25664 + .5), c = bone < 8.5 ? id * 1.25664 : A, o = bone < 8.5 ? uOpen * .24 : uOpen * .16 + (sin(uTime * 3. + A * 4.) * .025); vP.y = mod(id + 5., 5.); q.xy += vec2(sin(c), cos(c)) * o; if (bone < 8.5) { float w = -id * .52 * uFold, s = sin(w), k = cos(w); q.xy = vec2(q.x * k + q.y * s, q.y * k - q.x * s); } }
        else if (bone > 10.5) { q.y = -.10 + (q.y + .10) * uRoar; if (uRoar < .08) q *= 0.; }
        else if (bone > 6.5 && bone < 7.5) { if (uRoar > .08) q *= 0.; }
        else if (bone > 3.5 && bone < 6.5) { vec2 e = vec2(sign(q.x) * .205, .115); float k = mix(1., .10, uShut); q.y = e.y + (q.y - e.y) * k; if (bone < 4.5) { q.xy += uLook * .045; if (uShut > .5) q *= 0.; } if (uMood < -.45 && bone > 5.5) q.xy = e + (q.xy - e) * 1.18; }
        else if (bone > 1.5 && bone < 3.5) { float s = bone < 2.5 ? -1. : 1., a = s * ((uMood - 1.) * .45 - uShut * .3); vec2 c = vec2(s * .205, .285), d = q.xy - c; q.xy = c + vec2(d.x * cos(a) - d.y * sin(a), d.x * sin(a) + d.y * cos(a)) + vec2(0., -.03 * max(0., uMood) + .03 * uRoar); }
        vec4 w = modelMatrix * vec4(q, 1.); vN = normalize(mat3(modelMatrix) * normal); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;
        #ifdef OUTLINE
        if (bone > 9.5 && bone < 10.5) { gl_Position = vec4(0., 0., 2., 1.); return; } vec2 d2 = (projectionMatrix * viewMatrix * vec4(normalize(mat3(modelMatrix) * sn + 1e-6), 0.)).xy; gl_Position.xy += normalize(d2 + 1e-5) * uOut / uRes * 2. * min(gl_Position.w, 7.5);
        #endif
      }`;
    const FS = `precision highp float; uniform float uInk, uHot, uTime, uSee, uLit, uShut; varying vec3 vN, vC, vW; varying vec2 vP; ${SHADE}
      void main(){
        #ifndef SOLID
        if (uSee > .01) { vec2 g = mod(floor(gl_FragCoord.xy / 2.), 2.); if ((g.x * 2. + abs(g.x - g.y)) / 4. + .12 < uSee) discard; }
        #endif
        #ifdef OUTLINE
        gl_FragColor = vec4(uInk > .5 ? vec3(1.) : uInk < -.5 ? vec3(0.) : vec3(.07, .055, .16), 1.); return;
        #endif
        vec3 N = normalize(vN), V = normalize(cameraPosition - vW); float d = dot(N, ${LIGHT}), rim = 1. - max(dot(N, V), 0.); if (abs(uInk) > .5) { bool mane = vP.x > 8.5 && vP.x < 9.5; gl_FragColor = vec4(mane ? inkBody(vec3(0.), -1., 0.) : inkBody(vC, d, rim), 1.); return; }
        vec3 c = toon(vC, max(d, .2), 0., vW.y); if (vP.x > 9.5 && vP.x < 10.5) c = mix(vec3(.30, .55, .95), mix(vec3(.52, .96, 1.), vec3(1.), step(.5, fract(uTime * 5. + vW.y * 2.)) * .6), 1. - uShut);
        else if (vP.x > 7.5 && vP.x < 8.5 && vC.g > .4) c = mix(c, vec3(1., 1., .92), step(vP.y + .5, uLit)); else if (vP.x > 8.5 && vP.x < 9.5) c = mix(c, vec3(.62, .84, 1.), uHot * .55 * step(.35, d)); else if (vP.x > 5.5 && vP.x < 6.5) c = mix(vec3(1.), vec3(.70, .97, 1.), step(.5, fract(uTime * 3.)) * uHot);
        gl_FragColor = vec4(c, 1.); }`;
    const mk = (g, U, def, side, o = {}) => { const m = new T.Mesh(g, new T.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: U, defines: def, side, ...o })); m.frustumCulled = false; m.visible = false; scene.add(m); return m; }, body = [mk(geo, u, { OUTLINE: 1 }, T.BackSide), mk(geo, u, {}, T.DoubleSide)], storm = [mk(sgeo, us, { OUTLINE: 1, SOLID: 1 }, T.BackSide), mk(sgeo, us, { SOLID: 1 }, T.FrontSide)]; storm[1].renderOrder = -2; storm[0].renderOrder = -1; // เนื้อก่อนแล้วค่อยขอบ ขอบที่ถูกบังจะไม่ต้องคิดสี
    // สาย: ไฟสองเส้นพันเกลียว
    const strip = new T.PlaneGeometry(1, 1, 22, 1), string = add(strip, `uniform vec3 uA, uB; uniform float uK, uTime; varying vec2 vU; varying float vL; void main(){ vU = uv; float x = uv.x, sg = (1. - uK) * .34 + .05; vL = length(uB - uA); vec3 p = mix(uA, uB, x); p.y -= sin(x * 3.1416) * sg; p.x += sin(uTime * 7. + x * 9.) * .03 * sin(x * 3.1416); vec3 d = normalize(uB - uA + 1e-4), s = normalize(cross(d, normalize(cameraPosition - p))); p += s * position.y * .19; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
      `varying vec2 vU; varying float vL; void main(){ float y = (vU.y - .5) * 2., q = vU.x * vL * 5.5 - uTime * (2. + uK * 9.), a = sin(q) * .55, f = abs(cos(q)) * .55 + .45, d1 = abs(y - a) * f, d2 = abs(y + a) * f, w = .20 + .07 * uK; float d = min(d1, d2); if (d > w + .14) discard; if (abs(uInk) > .5) { gl_FragColor = vec4(vec3(uInk > 0. ? 0. : 1.), 1.); return; } vec3 c = vec3(.07, .055, .16); bool one = cos(q) > 0.; float n = one ? d1 : d2; vec3 A = one ? vec3(1., .91, .18) : vec3(.52, .96, 1.), B = one ? vec3(.52, .96, 1.) : vec3(1., .91, .18); if ((one ? d2 : d1) < w) c = B; if (n < w + .14) c = vec3(.07, .055, .16); if (n < w) c = A; if (min(d1, d2) < w * .40) c = vec3(1.); gl_FragColor = vec4(c, 1.); }`);
    // วงเป้า ขนาดเท่าร่างเดิม   uA: x = โหมด (0 ลอยเฉยๆ 1 ลาก 2 กำลังจะผ่า 3 ล็อก) y = ไฟสะสม z = มีเงาว่าวไหม   ห้าจุดบนขอบติดทีละจุด แล้วห้าเส้นวิ่งเข้ากลาง
    const ring = () => { const m = add(new T.PlaneGeometry(3, 3).rotateX(-Math.PI / 2), PLAIN, `varying vec2 vU; uniform vec3 uA; void main(){ if (abs(uInk) > .5) discard; vec2 p = (vU * 2. - 1.) * 1.5; float r = length(p), an = atan(p.x, -p.y), e = fwidth(r) * 1.3, md = uA.x; if (r > 1.12) discard;
      vec3 blk = vec3(.07, .055, .16), yel = vec3(1., .90, .16), cy = vec3(.52, .96, 1.); float n5 = an / 6.28318 * 5., w5 = abs(fract(n5) - .5) * 2., id = mod(floor(n5 + .5) + 5., 5.), sp = (1. - w5) * .628 * r, a = 0.; vec3 c = yel; float S = mix(.25, .74, pow(w5, 1.7)), sh = smoothstep(e, -e, r - S) * uA.z, prog = md > 1.5 ? uK : uA.y;
      float th = md < .5 ? .045 : .085, band = smoothstep(th + e, th, abs(r - 1. + th)), on = step(id + .5, prog * 5.);
      if (md < .5) { a = band * .85 * step(.22, 1. - w5); c = yel; } else { a = band; c = mix(blk, yel, step(.5, fract(an / 6.28318 * 20. + r * 2.2 - uTime * 1.1))); if (w5 > .62) c = mix(blk, vec3(1.), on); }
      float nd = length(vec2(sp, r - .90)) - (md < .5 ? .075 : .125); if (nd < .045) { a = 1.; c = nd > 0. ? blk : on > .5 ? vec3(1.) : md < .5 ? cy : yel * .72; }
      if (md > .5) { float z = (abs(fract(r * 5. + uTime * 4. * on) - .5) - .25) * .10, ln = abs(sp + z) - .030; if (on > .5 && ln < .028 && r < .84) { a = max(a, .95); c = ln < 0. ? vec3(1.) : cy; } if (md > 1.5) { a = max(a, step(r, uK) * .28); } }
      if (md > 2.5) { a = max(a, step(r, .92) * .66); float bl = step(.5, fract(uTime * 7.)); c = mix(yel, vec3(1.), max(smoothstep(e, -e, r - S), bl * .6)); if (r > .9) c = vec3(1.); }
      float eye = length(vec2(abs(p.x) - .13, p.y + .05) * vec2(1., 1.2)) - .07; if (sh > a) c = eye < 0. && uA.z > .5 ? cy : blk; a = max(a, sh * .74); if (a < .02) discard; gl_FragColor = vec4(c, a); }`); m.renderOrder = 1; return m; }, rings = Array.from({ length: 8 }, ring);
    // แนวโฉบ: ทางเท่าเดิม ลูกศรเป็นปีกว่าวไล่กันไป
    const lane = add(new T.PlaneGeometry(1.7, 6.4).rotateX(-Math.PI / 2).translate(0, 0, 3.2), PLAIN, `varying vec2 vU; void main(){ if (abs(uInk) > .5) discard; float x = abs(vU.x - .5) * 2., y = (1. - vU.y) * 6.4, q = y * .80 + x * x * .55 - uTime * 3.0, ch = fract(q), n = mod(floor(q), 2.), side = step(.88, x), on = step(y, uK * 7.), wing = step(ch, .52 - x * .34) * step(x, .84); float a = max(wing * .90, side) * on * smoothstep(6.4, 5.2, y); if (a < .02) discard; vec3 c = mix(vec3(.07, .055, .16), n > .5 ? vec3(1., .90, .16) : vec3(.52, .96, 1.), step(.10, ch) * step(ch, .42 - x * .34)); if (side > .5) c = step(.5, fract(y * 1.6 - uTime * 3.)) > .5 ? vec3(1., .90, .16) : vec3(.07, .055, .16); gl_FragColor = vec4(c, a); }`); lane.renderOrder = 1;
    // คัตอิน: ฟ้าแยกเป็นรอยหยัก ข้างในคือตาว่าวลืมขึ้น   uA: x = กางแค่ไหน y = ลืมตาแค่ไหน
    const cutin = add(new T.PlaneGeometry(2, 2), 'varying vec2 vU; void main(){ vU = vec2(position.x, position.y * .30); gl_Position = vec4(position.x, .56 + position.y * .30, 0., 1.); }', `varying vec2 vU; uniform vec3 uA; void main(){ if (abs(uInk) > .5) discard; float as = uRes.x / uRes.y, x = vU.x * as, y = vU.y - vU.x * .035, n = x * 3.2 + 40., z = (abs(fract(n) - .5) - .25) * .10 * (.5 + hash(floor(n))), H = .205 * uA.x, d = abs(y - z * uA.x) - H; if (d > .030 || H < .004) discard; if (d > .016) { gl_FragColor = vec4(.07, .055, .16, 1.); return; } if (d > 0.) { gl_FragColor = vec4(1., .91, .18, 1.); return; }
      float ln = step(.72, hash(floor(y * 44.) + 60.)) * step(.4, fract(x * .4 - uTime * 3. + hash(floor(y * 44.) + 9.))); vec3 c = mix(vec3(.10, .085, .27), vec3(.23, .23, .66), step(.5, .5 + .5 * sin(x * 3. - uTime * 3. + sin(y * 26.) * 1.4) + ln * .3)); vec2 q = vec2(abs(x) - .40, y + .035); float s = 1., br = q.y - .055 - q.x * .42, ey = length(q * vec2(.62, 1.)) - .125 * (.2 + .8 * uA.y), lid = max(ey, br + (1. - uA.y) * .12); if (ey < .055 && br < .115) c = vec3(.07, .055, .16); if (lid < 0.) { c = vec3(1.); float ir = length(q + vec2(.045, .005)); if (ir < .088) c = vec3(.07, .055, .16); if (ir < .072) c = vec3(.52, .96, 1.); if (ir < .042) c = vec3(.07, .055, .16); if (length(q + vec2(.065, -.025)) < .018) c = vec3(1.); }
      if (br > 0. && br < .115 && abs(q.x) < .27) c = br > .012 && br < .103 && abs(q.x) < .258 ? vec3(1., .91, .18) : vec3(.07, .055, .16); gl_FragColor = vec4(c, 1.); }`, { depthTest: false }); cutin.renderOrder = 10;
    // impact frame: ดาวห้าแฉกแตกออกจากจุดชน   อยู่หลังตัวคน จึงเขียนความลึกเท่าพื้นสนาม
    const inkF = add(new T.PlaneGeometry(2, 2), `varying vec3 vD; uniform float uInk; void main(){ vec4 h = inverse(projectionMatrix * viewMatrix) * vec4(position.xy, 1., 1.); vD = h.xyz / h.w - cameraPosition; gl_Position = abs(uInk) < .5 ? vec4(0., 0., 2., 1.) : vec4(position.xy, 0., 1.); }`, `varying vec3 vD; uniform vec3 uA; uniform mat4 projectionMatrix;
      void main(){ if (abs(uInk) < .5) discard; vec3 d = normalize(vD); float far = (length(cameraPosition.xz) + uA.x) / max(length(d.xz), .01), t = d.y < -.001 ? min(far, -(cameraPosition.y - .03) / d.y) : far; vec4 c = projectionMatrix * viewMatrix * vec4(cameraPosition + d * t, 1.); gl_FragDepth = clamp(c.z / c.w * .5 + .5, 0., .99999);
        vec2 p = fromHit(); float r = length(p), an = atan(p.y, p.x), n5 = an / 6.28318 * 5. - 1.25, w5 = abs(fract(n5) - .5) * 2., sp = (1. - w5) * .628 * r, S = mix(.24, .78, pow(w5, 1.8)), z = (abs(fract(r * 3.5) - .5) - .25) * .12, o = step(r, S); o = max(o, step(abs(r - S - .13), .030)); o = max(o, step(abs(sp + z), .045 * step(.8, r))); o = max(o, step(abs(r - mix(1.05, 1.75, w5)), .05) * step(.25, hash(floor(n5 * 6.) + uSeed))); gl_FragColor = vec4(vec3(uInk > 0. ? 1. - o : o), 1.); }`, { transparent: false, depthWrite: false }); inkF.renderOrder = .5;

    const at = new T.Vector3(0, -9, 0), aim = new T.Vector3(), hand = new T.Vector3(), Q = new T.Quaternion(), q2 = new T.Quaternion(), E = new T.Euler(), X = new T.Vector3(), eye = new T.Vector3(), off = new T.Vector3(); let was = 'hand', last = 0, roll = 0, see = 0, open = 0, spin = 0;
    const all = [...body, ...storm, string, ...rings, lane, cutin, inkF], hideAll = () => { for (const m of all) m.visible = false; }, me = seat(i);
    return {
      hide() { hideAll(); me.sky = me.night = 0; dusk(); if (FRAME.by === i) { FRAME.t = 0; FRAME.by = null; } },
      update(f, seen, { time, w, seen: all_ }) {
        const k = f.k, m = f.st === 'atk' ? f.move : '', M = MOVES[m], dt = clamp(time - last, 0, .05), many = crowd(w); last = time; hideAll(); if (FRAME.t > 0 && (FRAME.by ?? i) === i) { FRAME.by = i; inkF.visible = true; inkF.u.uA.value.x = span(w) + 2; if ((FRAME.t -= dt) <= 0) FRAME.by = null; }
        if (f.out || k?.st === undefined) { was = 'hand'; me.sky = Math.max(0, me.sky - dt * 2); me.night = 0; dusk(); return; }
        me.roar = Math.max(0, me.roar - dt * 2.4); me.flick = Math.max(0, me.flick - dt * 3.6);
        const enter = me.in >= 12 && me.in < LANDS && me.long, hang = m === 'kite_k' || f.st === 'win'; if (TIP[i]) hand.copy(TIP[i]); else hand.set(seen.x, seen.y + 1.7, seen.z);
        if ((k.st !== 'hand' && !hang) || enter) {
          const aiming = m === 'kite_zap' || m === 'kite_big', steer = m === 'kite_fly', charge = steer ? clamp(k.c / FULL, 0, 1) : 0; let mood = .35, hot = .15, sc = k.n > 0 || k.m.length ? 1.05 : .72, wide = .18, fold = 0, shut = 0, lit_ = 0, turn = 0;
          if (enter) { const e = me.in, g = back((e - 12) / 12) * (1 - ease((e - 48) / 10)); // อยู่ข้างเจ้าของตามแนวจอ เยื้องไปหลังเสมอ จะยืนมุมไหนก็ไม่บังตัวคน
            const e_ = cam.matrixWorld.elements, rl = Math.hypot(e_[0], e_[2]) || 1, rx = e_[0] / rl, rz = e_[2] / rl, fr = Math.sin(f.face) * rx + Math.cos(f.face) * rz, o = (cam.aspect < 1 ? .85 : fr > -.3 ? -1.05 : 1.05) * (cam.aspect < 1 && fr < 0 ? -1 : 1) * (many ? .8 : 1) * g, cx = cam.position.x - seen.x, cz = cam.position.z - seen.z, cl = Math.hypot(cx, cz) || 1; aim.set(seen.x + rx * o - cx / cl * .7 * g, lerp(1.3, 1.72, g), seen.z + rz * o - cz / cl * .7 * g); me.ex = aim.x; me.ez = aim.z; shut = e < HIT ? 1 : 0; wide = e < HIT ? 0 : 1 - ease((e - 44) / 10); mood = e < HIT ? 0 : 1; hot = e < HIT ? 0 : 1; sc = lerp(.5, .90 + .12 * hump((e - HIT) / 12), g) * (many ? .78 : 1); turn = e > 46 ? ease((e - 46) / 11) * TAU : 0; lit_ = e >= HIT ? 5 : 0; if (e <= 13) at.copy(aim); }
          else if (k.st === 'up') {
            aim.set(k.x, SKY + Math.sin(time * 2.6) * .07 - (aiming && f.t >= M.from ? .45 : 0), k.z); if (k.t < 18) { const g = ease(k.t / 18); aim.set(lerp(hand.x, k.x, g), lerp(1.7, SKY, g), lerp(hand.z, k.z, g)); turn = (1 - g) * -TAU; }
            if (m === 'kite_s') { aim.y = Math.max(aim.y, seen.y + 2.75); mood = 1; hot = Math.min(1, f.t / 20); wide = hot; lit_ = f.t / 18 * 5; }
            else { mood = MISS[i] && aiming && f.t > M.from + 8 ? -.5 : aiming || steer || k.n > 0 ? 1 : .35; hot = k.n > 0 ? .8 : steer ? charge : aiming ? Math.min(1, f.t / M.from) : .15; if (steer) { wide = .25 + charge * .75; lit_ = charge * 5; sc *= 1 + charge * .14; } else if (aiming) { wide = f.t < M.from ? .3 + .7 * f.t / M.from : 1 - ease((f.t - M.from) / 16) * .8; lit_ = f.t < M.from + 6 ? f.t / (M.from - 4) * 5 : 0; } else if (k.n > 0) { wide = .8; lit_ = 5; } }
            if (m === 'kite_r') { const g = clamp(f.t / 17, 0, 1); aim.y = SKY + .25 * Math.sin(g * 3.14); aim.x -= k.dx * g * .8; aim.z -= k.dz * g * .8; mood = 1; hot = g; wide = 1 - g; fold = ease(g); lit_ = g * 5; }
          }
          // ท่าโปสเตอร์: ว่าวยักษ์กางเต็มห้าแฉกอยู่หลังเจ้าของ
          if (m === 'kite_u' && k.st === 'up') { X.set(0, 0, -1).applyQuaternion(cam.quaternion); const g = ease((f.t - 26) / 4) * (1 - ease((f.t - 40) / 8)), l = Math.hypot(X.x, X.z) || 1; aim.set(lerp(aim.x, seen.x + X.x / l * 2.4, g), lerp(SKY, 2.5, g), lerp(aim.z, seen.z + X.z / l * 2.4, g)); sc = lerp(1.05, 1.95, g); mood = 1; hot = 1; wide = 1; lit_ = 5; if (f.t < 32) at.copy(aim); }
          if (k.st === 'dive') { aim.set(k.x, lerp(1.0, SKY, Math.max(0, clamp(k.t / 30, 0, 1) * 2.2 - 1.2)), k.z); mood = 1; hot = 1; sc = .88; fold = 1; wide = 0; lit_ = 5; }
          if (k.st === 'lost') { const v = k.t / (BACK + k.lag), g = clamp((v - .55) / .45, 0, 1), sw = Math.sin(k.t * .11) * .9 * (1 - g); aim.set(lerp(k.x, seen.x, ease(g)) + sw, Math.max(.5, SKY * (1 - Math.min(1, v * 1.9)) + .5) + ease(g) * 1.2, lerp(k.z, seen.z, ease(g))); mood = -1; sc = lerp(.72, .5, g); wide = 0; hot = 0; shut = v < .3 ? 0 : .6; }
          if (was === 'hand' || at.distanceTo(aim) > 6) at.copy(aim); const px = at.x, pz = at.z; at.lerp(aim, 1 - Math.exp(-(k.st === 'dive' ? 40 : 18) * dt)); open += (wide - open) * (1 - Math.exp(-(wide > open ? 22 : 9) * dt));
          see += (covers(cam, w, all_, at, sc * 1.15) - see) * (1 - Math.exp(-12 * dt)); X.setFromMatrixColumn(cam.matrixWorld, 0); const side = dt > 0 ? ((at.x - px) * X.x + (at.z - pz) * X.z) / dt : 0; roll += (clamp(side * .11, -.75, .75) - roll) * (1 - Math.exp(-9 * dt)); if (k.st === 'dive') { const v = k.dx * X.x + k.dz * X.z; spin = -Math.sign(v || 1) * 1.35 * Math.min(1, Math.abs(v) * 1.6); } else spin *= Math.exp(-12 * dt);
          Q.copy(cam.quaternion).multiply(q2.setFromEuler(E.set(k.st === 'dive' ? .35 : .20, Math.sin(time * 1.7) * .16 + turn, -roll + spin + Math.sin(time * 2.1) * .06 + (k.st === 'lost' ? Math.sin(k.t * .11) * .9 : 0))));
          for (const b of body) { b.visible = true; b.position.copy(at); b.quaternion.copy(Q); b.scale.setScalar(sc * (1 - .42 * see)); } u.uSee.value = see * (i ? .72 : .5); u.uMood.value += (mood - u.uMood.value) * (1 - Math.exp(-14 * dt)); u.uHot.value = hot; u.uSway.value = clamp(side * .06, -.5, .5); u.uOpen.value = open + (hot > .9 && !me.calm ? Math.sin(time * 40) * .03 : 0); u.uFold.value += (fold - u.uFold.value) * (1 - Math.exp(-20 * dt)); u.uRoar.value = clamp(me.roar, 0, 1.25); u.uShut.value = shut; u.uLit.value = lit_;
          if (k.st !== 'lost') { string.visible = true; string.u.uA.value.copy(hand); string.u.uB.value.copy(at); string.u.uK.value = steer || aiming ? 1 : 0; }
        }
        was = hang ? 'hand' : enter ? 'up' : k.st;
        const put = (r, x, z, R, mode, prog, charge, dark) => { r.visible = true; r.position.set(x, .038 + i * .004, z); r.scale.setScalar(R); r.u.uA.value.set(mode, charge, dark); r.u.uK.value = prog; };
        if (k.st === 'up' && !hang && m !== 'kite_r' && m !== 'kite_u') { const hit = m === 'kite_zap' || m === 'kite_big' || m === 'kite_s'; if (hit && f.t < M.from) put(rings[0], k.x, k.z, M.r, f.t >= M.from - 9 ? 3 : 2, clamp(f.t / (M.from - 9), 0, 1), 0, 1); else { const q = m === 'kite_fly' ? clamp(k.c / FULL, 0, 1) : 0; put(rings[0], k.x, k.z, q >= 1 ? MOVES.kite_big.r : MOVES.kite_zap.r, m === 'kite_fly' ? 1 : 0, 0, q, Math.min(1, k.t / 14)); } }
        k.m.slice(0, 7).forEach((p, j) => put(rings[j + 1], p[0], p[1], MOVES.kite_ub.r, p[2] > FUSE - 8 ? 3 : 2, clamp(p[2] / (FUSE - 8), 0, 1), 0, 0));
        if (m === 'kite_r' && f.t >= 2 && f.t < M.from && k.st !== 'lost') { lane.visible = true; lane.position.set(k.x, .046 + i * .003, k.z); lane.rotation.y = Math.atan2(k.dx, k.dz); lane.u.uK.value = clamp(f.t / 12, 0, 1); }
        // ---------- อัลติ: ฟ้ามืด พายุมีหน้า จ้องคนที่กำลังจะโดน อ้าปากทุกครั้งที่ผ่า ----------
        const ult = m === 'kite_u' && f.t > 20 || k.n > 0 || k.m.length > 0; me.sky = clamp(me.sky + (ult ? dt * 2.4 : -dt * 1.5), 0, 1); me.night = ease(me.sky) * (!many ? .95 : near(w, i) ? .85 : .12) * (1 - me.flick * .45 * (me.calm ? 0 : 1)); dusk();
        if (me.sky > .02) {
          const yaw = Math.atan2(cam.position.x, cam.position.z), D = Math.max(12.4, span(w) + 5), V_ = storm[1].position, up = ease(me.sky * 1.3); off.set(Math.cos(yaw), 0, -Math.sin(yaw)); V_.set(-Math.sin(yaw) * D, 0, -Math.cos(yaw) * D); const far = V_.distanceTo(cam.position), tan = far * Math.tan(cam.fov * Math.PI / 360), Z = tan * (many ? .44 : Math.min(.80, cam.aspect * .85)), sx = many ? [-.62, .62, -.24, .24][i % 4] : cam.aspect < 1 ? 0 : i ? .36 : -.36, sy = many ? .50 : .45; for (let q = 0; q < 2; q++) { eye.copy(V_).project(cam); V_.addScaledVector(off, (sx - eye.x) * tan * cam.aspect); V_.y += (sy - eye.y) * tan; } const p = k.m[0] || (k.n > 0 && w.f.find(o => o.id !== i && !o.out)); if (p) { eye.set(p.x ?? p[0], 1, p.z ?? p[1]).project(cam); us.uLook.value.x += (clamp((eye.x - sx) * 1.6, -1, 1) - us.uLook.value.x) * (1 - Math.exp(-10 * dt)); } us.uLook.value.y = -1;
          V_.y -= (1 - up) * 1.9 * Z; for (const b of storm) { b.visible = Math.abs(S_.uInk.value) < .5; b.position.copy(V_); b.rotation.set(-.10, yaw, Math.sin(time * 1.1) * .04); b.scale.setScalar(Z * (1 + .05 * me.flick)); } us.uMood.value = 1; us.uShut.value = me.sky < .75 ? 1 : 0; us.uRoar.value = clamp(me.flick * 1.5, 0, 1.2); us.uHot.value = me.calm ? .2 : me.flick; us.uOpen.value = .3 + me.flick * .3;
        }
        if (m === 'kite_u' && f.t < 34 && lead(w, i)) { cutin.visible = true; cutin.u.uA.value.set(back((f.t - 3) / 7) * (1 - ease((f.t - 27) / 6)), ease((f.t - 11) / 4), 0); }
      },
    };
  },
  photo: { ...base.photo },
};
// ฟ้ามืดตามพายุ   ถ้าห้องล่าหรือร่างอื่นย้อมสีอยู่ ไม่ไปยุ่ง
let mine = 0; const dusk = () => { const u = S_.uMood; if (u.value !== mine && u.value !== 0) return; const v = Math.max(0, ...SEAT.filter(Boolean).map(q => q.night || 0)), n = v < .01 ? 0 : v; if (n) { S_.uLo.value.set('#080a22'); S_.uMi.value.set('#262a72'); S_.uHi.value.set('#6f8fe0'); } u.value = mine = n; };
