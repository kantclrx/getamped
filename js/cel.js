// ลุคปกติของเกม: งบความแรงของเอฟเฟกต์ กับรูปทรงแบบเซลอนิเมะ   เปิดด้วย ?look=old ไม่มีบรรทัดไหนในไฟล์นี้ทำงาน
// กติกา: หนึ่งจังหวะมีรูปหลักรูปเดียว อยู่หลังคนโดนเสมอ   เบา = ขีดเล็กขีดเดียว  กลาง = รูปหลักกับเศษไม่กี่ชิ้น  หนัก/อัลติ = เต็มชุด (เส้นความเร็วสั้นๆ จอขาวดำ)
// กันมึนหัว: ห้ามกะพริบถี่ ห้ามวาบเต็มจอตอนโดนธรรมดา ห้ามรูปใหญ่กวาดทั้งจอ
// รูปทรง: ขอบคม สองสามสีแบน ขอบเข้มตัดกับพื้น   โผล่เต็มทันที ค้างสั้นๆ แล้วแตกเป็นเสี่ยงเร็วๆ
//
// ---- ทำของหนึ่งชิ้นให้จบ ----
// 1. ทุกชิ้นมีบรรทัดใน STYLE และรูปหลักของตัวเองใน SHAPES แล้ว (ห้ามใช้รูปซ้ำกัน test/look.test.mjs ตรวจ)   ของที่ยังไม่ปล่อย ใส่ cel: {...} ในไฟล์ภาพของมันเอง ห้ามเขียนชื่อที่นี่
// 2. raw: 1 = ยังไม่ได้ตัดของแถม: ตอนโดน ฝุ่น ลงพื้น กัน สวน เป็นลุคใหม่แล้ว แต่ fx.add ที่ไฟล์ภาพของชิ้นนั้นสั่งเองยังวาดเหมือนเดิมทุกชิ้น
// 3. ลบ raw แล้วทุก fx.add ในไฟล์ภาพจะผ่านงบ (ต่อหนึ่งเหตุการณ์หรือหนึ่ง tick ของหนึ่งคน): รูปนิ่งได้ 1 (หนัก/อัลติ 3)  เศษที่มี v หรือ g ได้ 3 (9)  ของบนพื้นอยู่ไม่เกิน .34 วิ
//    ทุกอย่างหายในครึ่งวินาที ทั้งจอไม่เกิน CEIL ชิ้น คู่ที่เราไม่ได้สู้ด้วยเหลือคนละหนึ่งรูปกับหนึ่งวง (lay, other)
//    ของที่เป็นคำเตือนหรือบอกระยะ ใส่ keep: 1 ใน fx.add ของมัน จะไม่โดนตัด ไม่โดนย่ออายุ   ลุคเดิมไม่สนใจค่านี้
// 4. trail: สีเส้นตามอาวุธแบบใหม่ (wide = คูณความกว้าง)   '' = ไม่วาด   ไม่ใส่ = เส้นเดิม
// 5. hitFx ของชิ้นนั้นไม่ถูกเรียกแล้ว ถ้ามันบอกข้อมูลจริง (เช่น ขั้ว) ให้ใส่ note(fx, e, p) ในไฟล์ภาพ วาดชิ้นเล็กๆ ได้ไม่เกินหนึ่งชิ้น
// 6. วัดก่อนหลัง: node tools/clutter.cjs <ของ> <0|1> <โฟลเดอร์>   ผ่าน = คนโดนเห็นตัวอย่างน้อย 70% ใน 6 เฟรม (อัลติ 50% ตั้งแต่เฟรมแรก) อนุภาคสูงสุดตอนโดนกลางเหลือไม่เกินครึ่ง
import * as T from '../vendor/three.module.min.js';
import { wears, FORMS, SKINS, moveView } from './kits/forms.js'; import { ITEMS, MOVES } from './moves.js';
const V = T.Vector3, t0 = new V(), col = h => new T.Color(h), rnd = (a, b) => a + Math.random() * (b - a);
// main = รูปหลักตอนโดน  a = สีสว่าง  b = สีหลัก  g = สีเศษ
// up: 1 = รูปตั้งตรงหันหาจอ (ตรา ของกลม)  ไม่ใส่ = หันไปทางที่ต่อย    size = คูณขนาด   off = เลื่อนไปทางที่ต่อยกี่ส่วนของขนาด
export const STYLE = {
  glove: { main: 'cel_burst', a: '#f3e2ff', b: '#8a2cff', g: '#ffe14a', trail: '#a55bff' }, // พัดหนามม่วง
  soul: { main: 'cel_cut', a: '#fffdf2', b: '#ffd84a', g: '#fff0a6', trail: '', size: 1.07, off: -.55 }, // เสี้ยวจันทร์ทองผ่าตัว
  umb: { main: 'cel_gale', a: '#e6fffb', b: '#12bfc9', g: '#ffffff', up: 1, trail: '#12bfc9', wide: .6 }, // ลมหมุนสามริ้ว
  amp: { main: 'cel_blast', a: '#ffd9a8', b: '#ff2f7e', g: '#ff9a4e', trail: '#ff2f7e', wide: .6 }, // แท่งเสียงหัวทู่กางเป็นพัด
  cam: { main: 'cel_snap', a: '#f4ffe0', b: '#6fce12', g: '#c8ff4a', up: 1, trail: '#7ed321', wide: .42 }, // ภาพถ่ายโดนตัดขาดกลาง
  kite: { main: 'cel_zap', a: '#fff9b0', b: '#ffcf00', g: '#fffbe6', trail: '#ffcf00', wide: .3 }, // สายฟ้าแตกแขนง
  clock: { main: 'cel_cog', a: '#ffe08a', b: '#2a47a8', g: '#f2c14a', up: 1, trail: '#f2c14a' }, // เฟืองน้ำเงินกับเข็มทอง
  seal: { main: 'cel_stamp', a: '#fff3dc', b: '#e8300f', g: '#ef3818', up: 1, trail: '#e8300f', wide: .67 }, // รอยตราสี่เหลี่ยมแดง
  ring: { main: 'cel_flame', a: '#8affc8', b: '#b5145a', g: '#8affc8', up: 1, trail: '#d61f6e', wide: .42 }, // วงไฟลิ้นเลื่อย
  flip: { main: 'cel_sole', a: '#fff1cf', b: '#4f63ff', g: '#ff5442', up: 1, trail: '#4f63ff', wide: .43 }, // พื้นรองเท้าตบ
  hero: { main: 'cel_badge', a: '#17b183', b: '#f0782a', g: '#fff0b8', up: 1, trail: '#f0782a', wide: .57 }, // ตราแสงส้มใจเขียว
  hook: { main: 'cel_link', a: '#fff6ea', b: '#3d9cf0', g: '#86ccff', trail: '#3d9cf0', wide: .47 }, // ห่วงโซ่สองข้อกระชาก
  pan: { main: 'cel_gong', a: '#ffc928', b: '#e8372c', g: '#ffc928', up: 1, trail: '' }, // แผ่นแดงขอบหยักใจเหลือง
  comet: { main: 'cel_star', a: '#fff07a', b: '#ff5fa8', g: '#b9a0ff', trail: '#ff5fa8', wide: .42 }, // ดาวหางห้าแฉก
  pool: { main: 'cel_splash', a: '#d6fff0', b: '#0f9a78', g: '#ff7a55', up: 1, trail: '#0f9a78', wide: .24 }, // น้ำแตกเป็นมงกุฎ
  bus: { main: 'cel_front', a: '#ffd47a', b: '#176d78', g: '#9af5dc', up: 1, trail: '#1f8088', wide: .42 }, // หน้ารถไฟหน้าสองดวง
  mag: { main: 'cel_pole', a: '#e23b3f', b: '#2f6fe0', g: '#aeb8c6', up: 1, trail: '#7f8ea6', wide: .47 }, // เกือกม้าสองขั้ว
  // ร่างใหม่ของของ มีรูปของตัวเอง ไม่ใช้ร่วมกับร่างเดิม
  flip_sky: { main: 'cel_moon', a: '#ffe7a8', b: '#ff6fa8', g: '#ffd37a', up: 1, trail: '#ff6fa8', wide: .44 }, // เสี้ยวชมพูคาบดาวสี่แฉก
  glove_frog: { main: 'cel_web', a: '#fff3c0', b: '#1690e0', g: '#ff8a1c', up: 1, raw: 1 }, // รอยตีนกบ
  scale: { main: 'cel_pair', a: '#ff9b73', b: '#5a52e0', g: '#fff4e0', up: 1, trail: '' }, // วงกลมแยกสองซีก
};
const painted = new Map(), paint = y => { if (!y) return; let p = painted.get(y); if (!p) painted.set(y, p = { ...y, a: col(y.a), b: col(y.b), g: col(y.g) }); return p; };
// ร่างใหม่พกสไตล์มาเอง (ช่อง cel ในไฟล์ภาพของมัน) มี draw = วาดรูปหลักเอง ที่เหลือใช้งบเดียวกัน
const own = id => paint(FORMS[id]?.cel || SKINS[id]?.cel);
const W = col('#ffffff'), CREAM = col('#fff4e0'), CLAY = col('#c08a7c'), PLUM = col('#1c0b2a');

// ทุกรูป: p = -1..1  t = 0..1  s = เลขสุ่ม  vA สว่าง  vB หลัก  ink เข้ม   a = ทึบ  c = สี
// ครอบครัวรูป: BREAK(n) ตัดรูปเป็น n ชิ้นตามมุมแล้วดันออก (หลังค้าง 36% ของอายุ) ได้ q แทน p   TONE = ขอบเข้ม สีหลัก สีสว่าง   e < 0 คือข้างในรูป
const BREAK = n => `float k2 = max(0., (t - .36) / .64), sg = floor((an + 3.2) * ${(n / 6.4).toFixed(3)}), h = hash(sg + s); vec2 q = p - vec2(cos(an), sin(an)) * k2 * (.14 + .40 * h); float l = length(q), aq = atan(q.y, q.x);`;
const TONE = (light, rim = '.04') => `a = sm(e) * step(k2, .45 + .5 * h); c = mix(ink, vB, sm(e + ${rim})); c = mix(c, vA, sm(max(e + ${rim}, ${light})));`;
export const SHAPES = {
  // แฉกพุ่งไปทางที่ต่อย (+x) ปลายแหลมยาวไม่เท่ากัน   หลังค้างแล้วโคนหาย เหลือปลายปลิวเป็นเสี่ยง
  cel_burst: `vec2 q = p + vec2(.52, 0.); float rr = length(q), aa = atan(q.y, q.x), n = 13., u = (aa / 6.28318 + .5) * n, i = floor(u), f = abs(fract(u) - .5) * 2., fw = .5 + .5 * cos(aa), L = mix(.16, .42, hash(i + s)) + pow(fw, 2.2) * mix(.55, 1.05, hash(i * 1.7 + s * 3.)), R = mix(.13 + .12 * fw, L, pow(1. - f, 1.35)); float k2 = max(0., (t - .34) / .66), d0 = k2 * (1.1 + .5 * hash(i * 3.1 + s)), cut = d0 * L; R *= 1. - k2 * .12; float e = max(rr - R, cut - rr); a = sm(e); c = mix(ink, vB, sm(e + .035)); c = mix(c, vA, sm(max(rr - R * .74, cut * 1.15 - rr) + .02)); c = mix(c, vec3(1.), sm(max(rr - R * .46, cut * 1.3 - rr) + .02));`,
  // เสี้ยวพระจันทร์ฟันผ่าน มีร่องเล็บสองร่องที่หาง   แตกเป็นท่อนจากหางไปหัว
  cel_cut: `float k2 = max(0., (t - .36) / .64), seg = floor((an + 3.2) * 2.6), h = hash(seg + s); vec2 q = p - vec2(cos(an), sin(an)) * k2 * .12 * h; float l = length(q), o = l - .92, in_ = length(q - vec2(-.30, 0.)) - .84, th = -in_, gr = .016 - abs(l - .80), e = max(max(o, th + k2 * (.16 + .16 * h)), step(q.y, -.10) > .5 ? gr : -1.); a = sm(e); c = mix(ink, vB, sm(e + .028)); c = mix(c, vA, sm(max(e + .028, .80 - l)));`,
  // ฟันกวาดบนพื้นราบ: หัวหนา หางเรียว ร่องเล็บหนึ่งร่อง
  cel_arc: `float g = s < 0. ? -1. : 1., q = mod(g * an + abs(s) * 6.28318 + 12.56637, 6.28318), H = 3.7 * (1. - pow(1. - min(1., t / .26), 3.)), Z = 3.7 * smoothstep(.38, 1., t), u = clamp((q - Z) / max(.001, H - Z), 0., 1.), w = .44 * u * smoothstep(1., .86, u), y = .97 - r, on = step(Z, q) * step(q, H), e = max(-y, y - w); if (w > .14) e = max(e, .008 - abs(y - w * .72)); a = on * sm(e) * step(.012, w); c = mix(ink, vB, sm(e + .018)); c = mix(c, vA, sm(max(e + .018, y - w * .66)));`,
  // ---- ลมกับน้ำ: ริ้วโค้ง ----
  cel_gale: `${BREAK(6)} float g = 2.0944, u = mod(aq + l * 2.3 + s, g) - g * .5, w = .62 * pow(max(0., sin(clamp((l - .06) / .92, 0., 1.) * 3.1416)), .8) * (1.15 - l * .55), e = max(abs(u) * l - w * .50, l - .98); ${TONE('(u * l + w * .10)', '.045')}`,
  cel_splash: `${BREAK(7)} vec2 o = q + vec2(0., .66); float lo = length(o), ao = atan(o.x, o.y), n = .50, i = clamp(floor(ao / n + .5), -2., 2.), da = clamp(ao - i * n, -1.2, 1.2), f = sin(da) * lo, m = 1. - abs(i) * .20, R = 1.34 * m, w = .24 * max(0., 1. - lo / R) + .035, e = max(abs(f) - w, lo * cos(da) - R); e = min(e, length(vec2(f, lo * cos(da) - R)) - .17 * m); e = min(e, lo - .50); e = max(e, -o.y - .06 + .05 * sin(o.x * 9.)); ${TONE('max(f + .02, -lo + .2)', '.04')}`,
  // ---- แรงกดหัวทู่ ----
  cel_blast: `vec2 q = p + vec2(.72, 0.); float rr = length(q), aa = atan(q.y, q.x), n = .40, i = clamp(floor(aa / n + .5), -3., 3.), f = abs(aa - i * n) * rr, h = hash(i + s), k2 = max(0., (t - .36) / .64), R = .98 + .30 * cos(aa * 1.1) + floor(h * 3.) * .20 - .1, in_ = .30 + k2 * 1.25, e = max(f - .165 * rr - .005, max(rr - R, in_ - rr)); e = max(e, abs(mod(rr, .335) - .1675) - .147); a = sm(e); c = mix(ink, vB, sm(e + .032)); c = mix(c, vA, sm(max(e + .032, R - .32 - rr)));`,
  cel_gong: `${BREAK(8)} float e = l - .80 - .13 * cos(aq * 14.); float yolk = length(q - vec2(-.16, .14)) - .36, hole = abs(l - .66) - .022; ${TONE('yolk', '.05')} c = mix(c, ink, sm(hole)); c = mix(c, vec3(1.), sm(length(q - vec2(-.26, .28)) - .10));`,
  cel_sole: `${BREAK(6)} vec2 z = vec2(q.x + .08 * q.y, q.y); float toe = length(z * vec2(1., .92) - vec2(0., .40)) - .42, heel = length(z - vec2(.02, -.50)) - .31, mid = max(abs(z.x - .02) - .29, abs(z.y + .08) - .44), e = min(min(toe, heel), mid); float st = max(abs(abs(z.x) - (.52 - z.y) * .62) - .065, max(-.05 - z.y, z.y - .54)), n = 1.0472, u = abs(mod(aq + .5, n) - n * .5) * l, d2 = max(u - .075, abs(l - .86) - .13); e = min(e, d2); ${TONE('st', '.04')} c = mix(c, vA, sm(d2 + .03));`,
  cel_front: `${BREAK(6)} vec2 b = abs(q - vec2(0., .04)) - vec2(.66, .74); float e = length(max(b, 0.)) + min(max(b.x, b.y), 0.) - .16, win = max(abs(q.x) - .60, abs(q.y - .38) - .26), lamp = length(vec2(abs(q.x) - .46, q.y + .42)) - .19, gr = max(abs(q.x) - .20, abs(abs(q.y + .42) - .07) - .03); ${TONE('lamp', '.05')} c = mix(c, vec3(.80, 1., .95), sm(win)); c = mix(c, ink, sm(abs(q.x + q.y * .5 - .1) - .03) * sm(win)); c = mix(c, vec3(1.), sm(lamp + .09)); c = mix(c, ink, sm(gr));`,
  // ---- กรอบ ชัตเตอร์ ตรา ----
  cel_snap: `float k2 = max(0., (t - .36) / .64), side = p.x * .55 + p.y - .02 > 0. ? 1. : -1., h = hash(side + s) * .4; vec2 q = p - vec2(.876, -.482) * side * (.055 + k2 * .30); float e = max(abs(q.x) - .84, abs(q.y) - .66), pic = max(abs(q.x) - .70, abs(q.y + .07) - .44), cu = abs(p.x * .55 + p.y - .02) - .035; e = max(e, -cu); ${TONE('-pic', '.04')} vec2 g = q * 7.; c = mix(c, vec3(.03, .20, .10), sm(pic) * step(length(fract(g) - .5), .40 - .28 * (q.y + .6)));`,
  cel_stamp: `${BREAK(4)} float w = noise(q * 6. + s * 3.) * .07, o = max(abs(q.x), abs(q.y)), e = o - .84 + w, fr = abs(o - .66) - .045, sp = abs(mod(l * 5.2 - aq / 6.28318, 1.) - .5) * .19 - .042; ${TONE('min(fr, max(sp, l - .50))', '.035')}`,
  // ---- รอยข่วน ----
  cel_rake: `float k2 = max(0., (t - .36) / .64), e = 9.; for (int i = 0; i < 3; i++) { float z = float(i) - 1., x = p.x + abs(z) * .12, y = p.y - z * .54 - .24 * (1. - x * x) + .12, w = .23 * pow(max(0., 1. - abs(x) / (.98 - abs(z) * .10)), .7), cut = (x + 1.) * .5 - k2 * 1.3; e = min(e, max(abs(y) - w, -cut)); } a = sm(e) * step(-.94, p.x) * step(p.x, .94); c = mix(ink, vB, sm(e + .04)); c = mix(c, vA, sm(e + .105));`,
  cel_zap: `float k2 = max(0., (t - .36) / .64), sg = floor((p.x + 1.) * 2.6), h = hash(sg + s); vec2 q = p; q.y -= (h - .5) * k2 * .9; float e = 9.; for (int i = 0; i < 3; i++) { float z = float(i) - 1., x0 = i == 1 ? -1. : -.30, u = (q.x - x0) / (.98 - x0 - abs(z) * .16), f = abs(fract(u * (i == 1 ? 1.5 : 1.) + .25) - .5) * 2. - .5, y = q.y - z * u * .82 - f * (i == 1 ? .72 : .52), w = (i == 1 ? .36 : .25) * (1.02 - u); e = min(e, max(abs(y) - w, max(-u, u - 1.) * 1.2)); } a = sm(e) * step(k2, .45 + .5 * h); c = mix(ink, vB, sm(e + .05)); c = mix(c, vA, sm(e + .13));`,
  // ---- ดาว เฟือง ตรากลม ----
  cel_star: `float k2 = max(0., (t - .36) / .64); vec2 o = p - vec2(.27, 0.); float ao = atan(o.y, o.x), sg = floor((ao + 3.2) * .78), h = hash(sg + s); o -= vec2(cos(ao), sin(ao)) * k2 * .45 * h; float n = 1.25664, u = abs(mod(atan(o.y, o.x) + n * .5, n) - n * .5), l = length(o), e = l - .74 * (.38 / (.38 * cos(u) + .72 * sin(u))); float tx = (p.x + .98) / 1.2, tl = 9.; for (int i = 0; i < 3; i++) { float z = float(i) - 1.; tl = min(tl, max(abs(p.y - z * .30 * (.6 + tx)) - .12 * tx, k2 * 1.3 - tx)); } tl = max(tl, max(p.x - .12, -.98 - p.x)); float both = min(e, tl); a = sm(both) * (e < tl ? step(k2, .60 + .40 * h) : 1.); c = mix(ink, vB, sm(both + .035)); c = mix(c, vA, sm(e + .10));`,
  cel_cog: `${BREAK(7)} float n = .5236, u = abs(mod(aq + s, n) - n * .5) * l, e = max(l - .76, .44 - l); e = min(e, max(u - .115, abs(l - .84) - .12)); float hand = max(abs(q.x * .5 - q.y * .866) - .10 * (1. - (q.x * .866 + q.y * .5) / .98), max(-(q.x * .866 + q.y * .5) - .16, (q.x * .866 + q.y * .5) - .98)), hub = l - .15, gold = min(hand, hub); e = min(e, gold); ${TONE('gold + .035', '.035')} c = mix(c, vA, sm(abs(l - .60) - .035) * step(.0, gold));`,
  cel_badge: `${BREAK(10)} float n = .62832, u = mod(aq, n) - n * .5, hx = l * cos(mod(aq, 1.0472) - .5236), disc = hx - .42, ray = max((abs(u) - .20) * l, max(.55 - l, l - (mod(floor(aq / n), 2.) < .5 ? .99 : .80))), e = min(disc, ray); ${TONE('disc', '.04')} c = mix(c, vec3(1., .96, .78), sm(hx - .20));`,
  cel_flame: `${BREAK(9)} float u = fract((aq + (l - .5) * 1.5 + s) / 6.28318 * 9.), R = .60 + .38 * pow(1. - u, 1.4), e = max(l - R, .36 - l + .05 * u); ${TONE('l - .54 - .16 * (1. - u)', '.04')}`,
  cel_pair: `float k2 = max(0., (t - .36) / .64), sd = p.y - p.x * .35 > 0. ? 1. : -1., h = hash(sd + s) * .4; vec2 q = p - vec2(.20, .02) * sd - vec2(.1, .28) * sd * k2; float l = length(q), hf = (q.y - q.x * .35) * sd - .045, e = max(l - .78, -hf), in_ = max(l - .50, -(hf - .10)); a = sm(e) * step(k2, .7 + h); vec3 m = sd > 0. ? vA : vB, m2 = sd > 0. ? vB : vA; c = mix(ink, m, sm(e + .04)); c = mix(c, vec3(1., .97, .90), sm(abs(in_) - .028));`,
  cel_moon: `${BREAK(6)} float cr = max(l - .92, .74 - length(q - vec2(.34, .10))); vec2 z = q - vec2(.36, .10); float st = pow(abs(z.x), .55) + pow(abs(z.y), .55) - .74, e = min(cr, st * .5); ${TONE('st * .5', '.045')} c = mix(c, vec3(1.), sm(pow(abs(z.x), .55) + pow(abs(z.y), .55) - .46));`,
  cel_web: `${BREAK(6)} vec2 o = q + vec2(0., .58); float lo = length(o), ao = atan(o.x, o.y), n = .62, i = clamp(floor(ao / n + .5), -1., 1.), da = clamp(ao - i * n, -1.3, 1.3), R = i == 0. ? 1.30 : 1.12, e = max(lo - R * (.62 + .30 * pow(abs(cos(da * 5.)), 3.)), abs(ao) - .78); e = min(e, length(vec2(sin(da) * lo, lo * cos(da) - R)) - .20); e = min(e, lo - .30); ${TONE('min(length(vec2(sin(da) * lo, lo * cos(da) - R)) - .10, length(q + vec2(0., .10)) - .22)', '.045')}`,
  // ---- ของคล้องกัน ----
  cel_link: `float k2 = max(0., (t - .36) / .64), h = 0., pl = .10 + k2 * .34; float e = 9., li = 9.; for (int i = 0; i < 2; i++) { float z = float(i) * 2. - 1.; vec2 q = p - vec2(z * (.32 + pl * .4), z * .09); q = vec2(q.x * .985 + q.y * .17 * z, q.y * .985 - q.x * .17 * z); float d = length(vec2(max(abs(q.x) - .20, 0.), q.y)) - .32, b = abs(d) - .145; if (i == 1 && p.y < .0 && b > -.0 && b < .05) e = max(e, .0); e = (i == 1 && p.y < 0. && e < 0.) ? e : min(e, b); } float sp = max(abs(p.x) * 3.2 + abs(p.y) - .98, .50 - abs(p.y)); e = min(e, sp); ${TONE('min(sp, e + .10)', '.035')}`,
  cel_pole: `float k2 = max(0., (t - .36) / .64), h = hash(floor(p.y * 2.) + s); vec2 q = p - vec2(0., p.y > 0. ? 1. : -1.) * k2 * .24; float x = q.x - .10, d = (x < 0. ? length(vec2(x, q.y)) : abs(q.y)) - .56, e = max(abs(d) - .21, x - .66), tip = .42 - x; a = sm(e) * step(k2, .7 + .3 * h); vec3 m = q.y > 0. ? vA : vB; c = mix(ink, m, sm(e + .04)); c = mix(c, vec3(1., 1., .97), sm(max(e + .04, tip))); c = mix(c, ink, sm(abs(tip) - .02) * sm(e)); float fl = max(abs(abs(q.y) - .20 - .0) - .035, abs(x - .56) - .24); a = max(a, sm(fl) * step(t, .5)); if (fl < 0.) c = vec3(1.);`,
  // ขีดกระแทกเบา: ลิ่มสั้นห้าแฉกกางไปข้างหน้า
  cel_tick: `vec2 q = p + vec2(.25, 0.); float rr = length(q), aa = atan(q.y, q.x), st = 1.0472, i = floor(aa / st + .5), f = abs(aa - i * st), k2 = smoothstep(.35, 1., t), fw = .5 + .5 * cos(i * st), A = .10 + k2 * .85, B = (.48 + .70 * fw + .10 * hash(i + s)), x = clamp((rr - A) / max(.01, B - A), 0., 1.), w = .24 * (1. - k2 * .5) * smoothstep(0., .28, x) * (1. - x); float e = f * rr - w; a = sm(e) * step(A, rr) * step(rr, B) * step(.2, fw); c = mix(ink, vB, sm(e + .030)); c = mix(c, vec3(1.), sm(e + .075));`,
  // ฝุ่นแบน ก้นเรียบ สองสี ไม่มีเส้นขอบดำ หดหายเร็ว
  cel_puff: `float k2 = smoothstep(.30, 1., t), e = 9.; for (int i = 0; i < 4; i++) { float z = float(i), h = hash(z + s); e = min(e, length(p - vec2(-.52 + z * .33, -.30 + .34 * h * (1. - abs(z - 1.5) * .4) + k2 * .30)) - (.34 + .16 * h - abs(z - 1.5) * .06) * (1. - k2 * (.75 + .5 * h))); } e = max(e, -.52 - p.y); a = sm(e); c = mix(vB, vA, sm(e + .13 + p.x * .10 - p.y * .10));`,
  // พื้นมืดวูบใต้จังหวะโดน ขอบเป็นลิ่มแหลม ทำให้รูปหลักเด้งออกจากพื้น
  cel_shade: `float n = 18., u = (an / 6.28318 + .5) * n, i = floor(u), f = abs(fract(u) - .5) * 2., h = hash(i + s), R = mix(.40, .62 + .38 * h, 1. - f), k2 = smoothstep(.45, 1., t); a = sm(max(r - R, k2 * (.55 + .5 * h) - r)) * .42; c = vB;`,
  // เสี่ยงแหลม
  cel_bit: `float w = .42 * (1. - p.x) * step(-.86, p.x) * (1. - t * .6), e = abs(p.y - .12 * p.x) - w; a = sm(e) * step(p.x, .98); c = mix(ink, vA, sm(e + .13));`,
  // วงเหลี่ยมแตกเป็นท่อน (สวนได้ กันแตก)
  cel_ring: `float n = 9., u = (an / 6.28318 + .5) * n + s, i = floor(u), f = abs(fract(u) - .5) * 2., h = hash(i + s), k2 = smoothstep(.35, 1., t), w = mix(.16, .09, h) * max(0., 1. - f / max(.01, 1.02 - k2 * (.8 + .3 * h))), e = abs(r - .80 + .05 * h) - w + .02; a = sm(e); c = mix(ink, vB, sm(e + .022)); c = mix(c, vA, sm(e + .06));`,
};

export const TRAIL = `if (uK > 4.5) { float x = vU.x, yy = abs(vU.y - .5) * 2., n = max(.05, min(.86, uA)), w = 1. - x / n; w = w * (.55 + .45 * w); if (yy > w) discard; vec3 c = yy > w * .84 ? vec3(.12, .06, .14) : yy > w * .36 ? uC : vec3(1.); if (abs(uInk) > .5) c = vec3(yy > w * .5 ? 0. : 1.); gl_FragColor = vec4(c, 1.); return; }`;

const MOVED = { smoke: 'cel_puff', shard: 'cel_bit' };
// เพดานทั้งจอ: เกินนี้เศษเก่าสุดหายก่อน   รูปหลัก วงบอกระยะ และของที่ใส่ keep ไม่โดนตัด
export const CEIL = 50;
const TINY = new Set(['cel_tick', 'cel_shade', 'cel_puff', 'cel_bit', 'streak', 'shard', 'smoke', 'crack', 'cross']), small = o => !o.keep && (o.v && (o.life ?? .3) > .1 && !BIG.test(o.k) || !!o.g || TINY.has(o.k)), BIG = /^(cel_(?!tick|shade|puff|bit)|brush$|rift$)/;
export const cel = Base => class extends Base {
  constructor(...a) { super(...a); this.struck = {}; this.now = 0; this.steady = true; this.hush = false; let v = 0; const F = this; Object.defineProperty(this.lines, 'v', { get: () => v, set(x) { if (x < v) v = x; else if (!F.hush && (F.full || !F.style)) v = F.style ? Math.min(x, .62) : x; } }); let fall = this.lines.fall; Object.defineProperty(this.lines, 'fall', { get: () => fall, set(x) { fall = F.style ? Math.max(x, 3.4) : x; } }); } // ลุคใหม่ เส้นความเร็วอยู่แค่ขอบจอ ไม่เกิน .2 วิ
  // เรื่องที่กำลังวาดเป็นของใคร (main.js บอกก่อนทุกเหตุการณ์และทุกท่า) งบเริ่มนับใหม่ทุกครั้ง
  set from(e) { this.src = e; this.full = !!e && this.grand(e); this.shapes = 0; this.bits = 0; this.style = this.styleFor(e); }
  styleAt(id) { const s = wears(id); return paint(STYLE[s]) || own(s); }
  // จังหวะใหญ่: โดนหนัก หรืออัลติ   เส้นความเร็วกับงบเต็มใช้ได้แค่ตอนนี้
  grand(e) { if (e.lv > 2 || ['gates', 'storm', 'concert', 'pose'].includes(e.type)) return true; const f = e.st ? e : this.crowd?.()[e.id], m = f && f.st === 'atk' && f.move; return !!m && (!!MOVES[m]?.ult || ITEMS[f.item]?.slots.ult === m); }
  worn(k) { return [0, 1, 2, 3, 4, 5, 6, 7].some(i => wears(i) === k) ? paint(STYLE[k]) : null; }
  styleFor(e) {
    if (!e) return null; if (e.type === 'storm') return this.worn('umb'); // เหตุการณ์พายุไม่บอกว่าใคร
    if (e.type === 'land' && e.id === undefined) { const f = this.crowd?.().find(q => Math.hypot(q.x - e.x, q.z - e.z) < .05); if (f) return this.styleFor({ ...e, id: f.id }); } // กระโดดลงพื้นเอง เหตุการณ์ไม่บอกว่าใคร
    if (e.type === 'rift' || e.type === 'fizz' || e.type === 'ballswap' || e.type === 'swap' || e.type === 'gates') return this.styleAt(e.id ?? e.a) || this.worn('glove');
    const own = this.styleAt(e.id); if (own) return own; const s = this.struck[e.id]; return s && this.now - s.at < 1.6 && (e.type === 'land' || e.st === 'air') ? s.style : null; // คนที่เพิ่งโดนลุคใหม่ซัดปลิว ฝุ่นตอนตกพื้นก็ลุคใหม่
  }
  // ของที่โค้ดเดิมสั่งวาดเอง: ผ่านงบก่อน รูปใหญ่ได้รูปเดียว ของพื้นได้หนึ่ง เศษได้ไม่กี่ชิ้น
  add(o) {
    if (this.soft) return this.other(o); if (this.free || !this.style || this.style.raw || o.keep || o.k.startsWith('cel_')) return this.lay(o);
    const full = this.full; if (o.t < 0 && !full) return;
    if (o.v || o.g || o.t < 0) { if (this.bits++ >= (full ? 9 : 3)) return; return this.lay({ ...o, k: MOVED[o.k] || o.k, life: (o.life || .3) * .6 }); }
    if (o.mode === 'ground') return this.lay({ ...o, life: Math.min(o.life || .3, .34) });
    if (this.shapes++ >= (full ? 3 : 1)) return; this.lay(o.pull > 0 ? { ...o, p: this.back(o.p, .55), pull: 0 } : o);
  }
  // ด่านสุดท้ายของทุกชิ้น: ไม่มีอะไรค้างเกินครึ่งวินาที (รอยแตก ฝุ่น ดาว รอยเท้า) และทั้งจอมีเพดาน
  lay(o) {
    const s = small(o), life = o.keep ? o.life : Math.min(o.life ?? .3, s ? .45 : .5), L = this.list;
    if (L.length >= CEIL && s) { const i = L.findIndex(small); if (i < 0) return; L.splice(i, 1); }
    super.add(this.settle(life === o.life ? o : { ...o, life }));
  }
  // กันมึนหัว: รูปกว้างเกินเมตรกว่าโผล่ตรงไหนอยู่ตรงนั้น หมุนได้ไม่เกินราวยี่สิบแปดองศา เลื่อนได้ไม่เกินครึ่งเมตร   โหมดภาพนิ่งไม่หมุน ไม่เลื่อน ไม่ขยาย (วงบอกระยะยังขยายตามจริง)
  // ลูกที่ลอยมา (วาดใหม่ทุก tick) ไม่เกี่ยว มันต้องไปตามทางจริง
  settle(o) {
    const S = Math.max(o.w ?? 1, o.w1 || 0), life = o.life ?? .3; if (S < .6 || life <= .1 || small(o)) return o;
    if (this.still) return { ...o, dr: 0, v: null, ...o.mode === 'ground' || o.w1 == null ? {} : { w: o.w1, h: o.h1 ?? o.h } };
    const spin = Math.abs(o.dr || 0) * life, go = o.v ? o.v.length() * (o.drag ? (1 - Math.exp(-o.drag * life)) / o.drag : life) : 0; if (spin <= .5 && go <= .5) return o;
    return { ...o, dr: spin > .5 ? o.dr * .5 / spin : o.dr, v: go > .5 ? o.v.clone().multiplyScalar(.5 / go) : o.v };
  }
  // คู่ที่เราไม่ได้สู้ด้วย: คนละหนึ่งรูปบนตัวกับหนึ่งวงบนพื้น ไม่มีเศษ ไม่มีฝุ่น   ลูกที่ลอยมา (วาดใหม่ทุก tick) กับของที่ใส่ keep อยู่ครบ ขนาดเท่าจริง
  other(o) {
    const at = this.src?.id ?? this.src?.a ?? -1, hit = this.src?.type === 'hit', floor = o.mode === 'ground', go = q => { this.soft = false; this.lay(q); this.soft = true; };
    if (o.keep) return go(o); if (small(o) || o.t < 0) return; if (!hit && (o.life ?? .3) <= .1) return go(o); if (floor && hit) return;
    const old = this.list.find(q => q.far === at && q.floor === floor && q.t < q.life * .6); if (old) { if (!hit || old.of === this.src) return; old.t = old.life; }
    const k = floor ? 1 : .8; go({ ...o, far: at, floor, of: this.src, w: (o.w ?? 1) * k, h: (o.h ?? 1) * k, w1: o.w1 == null ? null : o.w1 * k, h1: o.h1 == null ? null : o.h1 * k });
  }
  put(o) { this.free = true; this.add(o); this.free = false; }
  // จุดที่อยู่ลึกกว่าคนโดน มองจากกล้อง: รูปหลักไปอยู่ตรงนั้น ตัวคนจึงบังรูป ไม่ใช่รูปบังตัวคน
  back(p, k) { const c = this.cam.position; return p.clone().add(new V(p.x - c.x, 0, p.z - c.z).normalize().multiplyScalar(k)); }
  update(dt) { this.now += dt; super.update(dt); this.hush = false; }

  hit(e) {
    const y = e.move?.startsWith('dr_') ? null : this.styleAt(e.id); this.hush = false; this.pale = 1; if (!y) { const s = this.style; this.style = null; delete this.struck[e.to]; super.hit(e); this.style = s; return; }
    const lv = e.lv, up = e.react === 'launch', p = new V(e.x, e.y, e.z), d = up ? new V(e.dx * .6, .8, e.dz * .6).normalize() : new V(e.dx, .10, e.dz).normalize(), S = [0, .60, 1.22, 1.75, 2.2][lv], q = this.q;
    this.struck[e.to] = { at: this.now, style: y }; this.shapes = 1; this.hush = lv < 3; this.pale = [1, .6, .5, 1, 1][lv];
    if (lv > 1) for (const o of this.list) if (o.sw || o.k.endsWith('_arc')) o.t = Math.max(o.t, o.life * .72); // เส้นฟันส่งไม้ต่อให้รูปตอนโดน ไม่ซ้อนกันสองรูป
    this.put({ k: 'cel_tick', p: p.clone().addScaledVector(d, lv > 1 ? -.10 : .04), dir: d, mode: 'cone', w: lv > 1 ? .50 : .86, h: lv > 1 ? .50 : .70, life: lv > 1 ? .12 : .18, ca: y.a, cb: y.b, z: 10, pull: .75, fps: 30 }); if (lv < 2) return;
    this.put({ k: 'cel_shade', p: new V(e.x + e.dx * .2, .035, e.z + e.dz * .2), mode: 'ground', w: S * 1.05, h: S * 1.05, life: [0, 0, .16, .24, .30][lv], ca: PLUM, cb: PLUM, z: .5 });
    const cut = y.main === 'cel_cut', tilt = cut && !up ? new V(e.dx, this.side = -(this.side || .45), e.dz).normalize() : d, c = this.cam.position, away = Math.max(0, (e.dx * (p.x - c.x) + e.dz * (p.z - c.z)) / (Math.hypot(p.x - c.x, p.z - c.z) || 1)), at = this.back(p, .62 + away * [0, 0, .5, 1.3, 1.6][lv]), z = S * (y.size || 1), R = t0.setFromMatrixColumn(this.cam.matrixWorld, 0), sx = R.dot(d) < 0 ? -1 : 1;
    if (y.draw) { this.free = true; y.draw(this, e, p, new V(e.dx, 0, e.dz), S, lv, y.a); this.free = false; }
    else if (y.up) this.put({ k: y.main, p: at.addScaledVector(d, S * (y.off ?? .34)).setY(Math.max(at.y + S * .16, S * .62)), w: z * .84 * sx, h: z * .84, rot: rnd(-.10, .10) - .10 * sx, life: [0, 0, .27, .36, .50][lv], ca: y.a, cb: y.b, z: 6, fps: 24 });
    else this.put({ k: y.main, p: at.addScaledVector(tilt, S * (y.off ?? .46)), dir: tilt, mode: 'cone', w: S * 1.05, h: z * (cut ? 1.05 : .92), life: [0, 0, .27, .36, .50][lv], ca: y.a, cb: y.b, z: 6, fps: 24 });
    if (cut && lv > 2) this.put({ k: 'soul_line', p, dir: new V(-d.z * .8, .7, d.x * .8).normalize(), w: S * .85, h: .035, life: .09, mode: 'along', ca: W, cb: PLUM, z: 9 });
    const n = Math.round([0, 0, 3, 8, 12][lv] * q); for (let i = 0; i < n; i++) { const v = d.clone().add(new V(rnd(-.6, .6), rnd(-.3, .7), rnd(-.6, .6))).normalize().multiplyScalar(rnd(7, 12) * (1 + lv * .12)); this.put({ k: lv < 3 || i % 2 ? 'cel_bit' : 'streak', p: at.clone(), v, drag: 6, w: lv < 3 || i % 2 ? rnd(.12, .20) : rnd(.22, .38), h: lv < 3 || i % 2 ? rnd(.06, .10) : .035, life: rnd(.16, .26) + lv * .02, mode: 'along', ca: i % 2 ? y.a : y.g, cb: y.b, z: 5 }); }
    if (lv > 2) this.put({ k: 'ring', p: new V(e.x, .045, e.z), mode: 'ground', w: .6, h: .6, w1: lv > 3 ? 4.6 : 3.4, h1: lv > 3 ? 4.6 : 3.4, life: .34, ca: W, cb: y.b, z: 1 });
    moveView(MOVES[e.move], e.id)?.note?.(this, e, p);
    this.puffs(e.x + e.dx * (lv > 2 ? 1 : .4), e.z + e.dz * (lv > 2 ? 1 : .4), [0, 0, 2, 3, 5][lv], [0, 0, .30, .34, .44][lv], Math.atan2(e.dx, e.dz));
  }
  puffs(x, z, n, size, dir) { for (let i = 0; i < n; i++) { const a = dir === undefined ? i / n * 6.28 + rnd(0, .6) : dir + (i / Math.max(1, n - 1) - .5) * 1.7, k = rnd(.8, 1.2), s = Math.sin(a), c = Math.cos(a); this.put({ k: 'cel_puff', p: new V(x + s * .25, size * .50 * k, z + c * .25), v: new V(s * 3.2 * k, 0, c * 3.2 * k), drag: 7, w: size * .75 * k, h: size * .62 * k, w1: size * 1.15 * k, h1: size * .80 * k, life: rnd(.16, .25), ca: CREAM, cb: CLAY, z: 2, fps: 24 }); } }
  dust(x, z, n, sp, size, dir) { if (!this.style) return super.dust(x, z, n, sp, size, dir); this.puffs(x, z, Math.min(4, Math.max(1, Math.round(n * .35))), Math.min(.40, size * 1.3), dir); }
  land(e) {
    if (!this.style) return super.land(e); const f = Math.min(1, e.f / 13); this.puffs(e.x, e.z, f > .5 ? 4 : 2, .18 + f * .14);
    if (f > .5) { this.put({ k: 'ring', p: new V(e.x, .045, e.z), mode: 'ground', w: .5, h: .5, w1: 1 + f * 1.4, h1: 1 + f * 1.4, life: .22, ca: W, cb: CLAY, z: 1 }); this.crack(e.x, e.z, .5 + f * .8); }
  }
  smokeTrail(x, y, z) { if (!this.style) return super.smokeTrail(x, y, z); if (this.puffed = !this.puffed) return; this.put({ k: 'cel_puff', p: this.back(new V(x + rnd(-.1, .1), y + rnd(-.1, .1), z), .3), w: .16, h: .10, w1: .20, h1: .10, life: .13, ca: CREAM, cb: CLAY, z: 2, fps: 24 }); }
  gather(p, big, th, tint) { if (!this.style) return super.gather(p, big, th, tint); if (this.puffed = !this.puffed) return; const y = this.style, o = new V(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize(), l = rnd(.6, 1); this.put({ k: 'streak', p: p.clone().addScaledVector(o, l), v: o.clone().multiplyScalar(-l / .13), w: .24, h: .035, life: .12, mode: 'along', ca: y.a, cb: y.b, z: 7 }); }
  charge(p, A, B) { if (!this.style) return super.charge(p, A, B); this.put({ k: 'cross', p, w: 1.0, h: .7, life: .15, rot: .4, ca: W, cb: this.style.b, z: 10, pull: .5 }); }
  block(e) { const y = this.styleAt(e.id); if (!y) return super.block(e); const d = new V(-e.dx, .15, -e.dz).normalize(), p = new V(e.x, e.y, e.z); this.put({ k: 'cel_tick', p, dir: d, mode: 'cone', w: .36, h: .36, life: .13, ca: W, cb: y.b, z: 9, fps: 30 }); }
  // สวนได้ / กันแตก: วงเหลี่ยมแตกหลังตัว กับประกายเดียวตรงจุดปะทะ
  crash(e, good) { const y = this.styleAt(good ? e.to : e.id); if (!y || e.to === undefined) { const s = this.style; if (s && !this.free) { const p = new V(e.x, e.y, e.z); return this.put({ k: 'cel_ring', p: this.back(p, .5), w: .5, h: .5, w1: 1.0, h1: 1.0, life: .24, rot: rnd(0, 6), ca: s.a, cb: s.b, z: 6, fps: 24 }); } return super.crash(e, good); }
    const p = new V(e.x, e.y, e.z); this.put({ k: 'cel_ring', p: this.back(p, .7), w: .7, h: .7, w1: 1.45, h1: 1.45, life: .30, rot: rnd(0, 6), ca: W, cb: good ? y.b : CLAY, z: 6, fps: 24 }); this.put({ k: 'cross', p, w: 1.1, h: .7, life: .13, rot: .4, ca: W, cb: y.a, z: 10, pull: .6 }); this.put({ k: 'cel_shade', p: new V(e.x, .035, e.z), mode: 'ground', w: 1.6, h: 1.6, life: .2, ca: PLUM, cb: PLUM, z: .5 }); }
  // ฉีกมิติ: รอยแยกเดียวหลังตัว ไม่มีวงแก้วซ้อน
  rift(x, y, z, s = 1) { const q = this.style; if (!q) return super.rift(x, y, z, s); if (this.shapes++ > 1) return; const p = this.back(new V(x, y, z), .6); this.put({ k: 'rift', p, w: .42 * s, h: 1.1 * s, life: .26, rot: rnd(-.2, .2), ca: q.a, cb: q.b, z: 3, fps: 24 });
    for (let i = 0; i < 3; i++) this.put({ k: 'cel_bit', p, v: new V(rnd(-5, 5), rnd(0, 5), rnd(-5, 5)), drag: 4, w: .13, h: .08, life: .2, mode: 'along', ca: q.a, cb: q.b, z: 3 }); }
  // ลูกวาร์ป: ลูกแก้วลูกเดียว เงาวงบอกจุด เสี่ยงตามหลังนานๆ ชิ้น
  ball(s, r) {
    const q = this.styleAt(s.by) || paint(STYLE.glove), p = new V(s.x, .62 + Math.abs(Math.sin(s.t * .16)) * .16, s.z), v = new V(s.dx, 0, s.dz).multiplyScalar(7.2), R = r * 1.9;
    this.put({ k: 'glass', p, v, w: R * 1.35, h: R * 1.35, life: .034, rot: s.t * .11, ca: q.a, cb: q.b, z: 7 }); if (s.t % 4 === 0) this.put({ k: 'ring', p: new V(s.x, .05, s.z), v, mode: 'ground', w: r * 2.2, h: r * 2.2, life: .08, ca: W, cb: q.b, z: 1 });
    if (s.t % 5 === 0) this.put({ k: 'cel_bit', p, v: new V(-s.dx * 3, rnd(.5, 1.6), -s.dz * 3), w: .2, h: .09, life: .22, mode: 'along', ca: q.a, cb: q.b, z: 4 });
  }
  // เส้นเร็วสั้นๆ ไม่กี่เส้น
  dashes(p, d, n, sp, spread = .4) { const y = this.style; for (let i = 0; i < n; i++) { const v = d.clone().add(new V(rnd(-spread, spread), rnd(-.1, .3), rnd(-spread, spread))).normalize(); this.put({ k: 'streak', p: p.clone().addScaledVector(v, rnd(.3, .8)), v: v.multiplyScalar(rnd(9, 14)), drag: 5, w: rnd(.28, .44), h: .045, life: rnd(.12, .18), mode: 'along', ca: W, cb: y.b, z: 5 }); } }
  // ลม: กังหันสามริ้วแผ่นเดียว พัดไปข้างหน้า หรือกางบนพื้นรอบตัว
  gust(x, y, z, face, round) {
    const q = this.style; if (!q) return super.gust(x, y, z, face, round); const f = new V(Math.sin(face), 0, Math.cos(face)), k = q.main === 'cel_gale' ? 'cel_gale' : 'cel_ring';
    if (round) { this.put({ k, p: new V(x, .07, z), mode: 'ground', rot: rnd(6), dr: 5, w: 1.3, h: 1.3, w1: 2.7, h1: 2.7, life: .32, ca: q.a, cb: q.b, z: 1.4 }); this.puffs(x, z, 4, .28); return; }
    this.put({ k, p: new V(x, y, z).addScaledVector(f, .75), v: f.clone().multiplyScalar(7), drag: 5, n: f, mode: 'wall', rot: rnd(6), dr: 9, w: .45, h: .45, w1: .95, h1: .95, life: .22, ca: q.a, cb: q.b, z: 5 }); this.dashes(new V(x, y - .3, z), f, 4); this.puffs(x + f.x, z + f.z, 2, .24, face);
  }
  // ลมหมุนใต้ตัว: มีทีละแผ่น แผ่นใหม่มาตอนแผ่นเก่าใกล้หมด จะได้ไม่กะพริบ
  swirl(x, y, z, r, life) { const q = this.style; if (!q) return super.swirl(x, y, z, r, life); if (this.now < (this.spun || 0)) return; this.spun = this.now + .24; this.put({ k: 'cel_gale', p: new V(x, y, z), mode: 'ground', rot: rnd(6), dr: 7, w: r * .8, h: r * .8, w1: r, h1: r, life: .34, ca: q.a, cb: q.b, z: 1.4 }); }
  // คลื่นเสียง: วงหนาวงเดียวเลื่อนไปต่อเนื่อง ขนาดเท่าที่โดนจริง
  wave(s, r, big) {
    const q = this.styleAt(s.by); if (!q || q.raw) return super.wave(s, r, big); const d = new V(s.dx, 0, s.dz), p = new V(s.x, big ? 1.0 : .85, s.z), c = this.cam.position.clone().sub(p).setY(0).normalize(), n = d.clone().multiplyScalar(c.dot(d) < 0 ? -1 : 1).addScaledVector(c, .62).normalize(), R = r * (big ? 1.12 : 1.05), v = d.clone().multiplyScalar(6.5);
    const one = (k, w, z) => this.put({ k, p, v, n, mode: 'wall', w, h: w, rot: s.t * .05, life: .034, ca: q.a, cb: q.b, z }); one('eq', R * 1.1, 7);
    if (s.t % 4 === 0) this.put({ k: 'ring', p: new V(s.x, .05, s.z), v, mode: 'ground', w: R, h: R, life: .08, ca: W, cb: q.b, z: 1 }); if (big && s.t % 6 === 0) this.puffs(s.x, s.z, 1, .3);
  }
  muzzle(x, y, z, dx, dz, big) { const q = this.style; if (!q) return super.muzzle(x, y, z, dx, dz, big); const d = new V(dx, 0, dz), p = new V(x, y, z), S = big ? 1.0 : .62; this.put({ k: 'cel_blast', p: this.back(p, .3).addScaledVector(d, S * .4), dir: d, mode: 'cone', w: S, h: S * .9, life: .17, ca: q.a, cb: q.b, z: 6, fps: 24 }); this.dashes(p, d, big ? 5 : 2, .5); this.puffs(x - dx, z - dz, big ? 3 : 1, .3, Math.atan2(-dx, -dz)); }
  // วงบนพื้นบอกระยะจริง: ขนาดเท่าเดิมทุกวง เหลือวงเสียงกับขอบ
  pulse(x, z, R, big) {
    const q = this.style; if (!q) return super.pulse(x, z, R, big); const g = (k, w1, life, zi) => this.put({ k, p: new V(x, .05, z), mode: 'ground', rot: rnd(6), w: w1 * .2, h: w1 * .2, w1, h1: w1, life, ca: k === 'ring' ? W : q.a, cb: q.b, z: zi }); g('eq', R * 1.08, .40, 1.6); g('ring', R * 1.05, .36, 1.5);
    for (let i = 0; i < (big ? 6 : 3); i++) { const a = i / (big ? 6 : 3) * 6.28 + rnd(0, .8), l = Math.min(R, 3.2) * rnd(.45, .9); this.put({ k: 'cel_bit', p: new V(x + Math.sin(a) * l, .1, z + Math.cos(a) * l), v: new V(0, rnd(4, 7), 0), drag: 5, w: .16, h: .10, life: .2, mode: 'along', ca: q.a, cb: q.b, z: 4 }); } this.puffs(x, z, big ? 4 : 2, .24);
  }
  howl(x, z) { const q = this.style; if (!q) return super.howl(x, z); this.put({ k: 'cel_ring', p: this.back(new V(x, 1.1, z), .5), w: .8, h: .8, w1: 1.7, h1: 1.7, life: .26, rot: rnd(0, 6), ca: q.a, cb: q.b, z: 4, fps: 24 }); this.pulse(x, z, 2.2); }
  // แฟลช: ลำแสงผอมสองขอบบอกทาง ไม่มีกากบาทกลางจอ
  flash(x, y, z, dx, dz, len) {
    const q = this.style; if (!q) return super.flash(x, y, z, dx, dz, len); const d = new V(dx, 0, dz), p = new V(x, y, z).addScaledVector(d, .55); this.put({ k: 'cross', p, w: 1.0, h: .7, life: .12, rot: .4, ca: W, cb: q.b, z: 9, pull: .4 }); this.put({ k: 'iris', p: this.back(p, .4), w: .5, h: .5, w1: .8, h1: .8, life: .18, rot: rnd(0, 6), ca: q.a, cb: q.b, z: 5 });
    for (const s of [-1, 1]) { const v = new V(dx - dz * .10 * s, .04 * s, dz + dx * .10 * s).normalize(); this.put({ k: 'streak', p: p.clone().addScaledVector(v, len * .24), dir: v, w: len * .24, h: .07, life: .14, mode: 'along', ca: W, cb: q.b, z: 5 }); }
    this.put({ k: 'streak', p: new V(x, .08, z).addScaledVector(d, .55 + len * .5), dir: d, w: len * .5, h: .30, life: .18, mode: 'along', ca: q.a, cb: q.b, z: 1.5 });
  }
  burst(x, z, R) { const q = this.style; if (!q) return super.burst(x, z, R); const g = (k, w, w1, life) => this.put({ k, p: new V(x, .05, z), mode: 'ground', rot: rnd(6), w, h: w, w1, h1: w1, life, ca: k === 'ring' ? W : q.a, cb: q.b, z: 1.6 }); g('iris', R, R * 1.05, .30); g('ring', R * .4, R * 1.1, .30); const p = new V(x, 1, z); for (let i = 0; i < 3; i++) this.photo(p, new V(rnd(-1, 1), 0, rnd(-1, 1)), 1.1); }
  // กรอบบอกว่าเงาอยู่ไหน ต้องเห็นครบเสมอ
  stamp(x, z, out) { const f = this.free; this.free = !out || f; super.stamp(x, z, out); this.free = f; }
  pull(a, b) { const q = this.style; if (!q) return super.pull(a, b); const d = b.clone().sub(a), l = d.length(); if (l < .1) return; d.divideScalar(l); for (let i = 0; i < 3; i++) this.put({ k: 'frame', p: a.clone().addScaledVector(d, l * (i + .5) / 3), w: .45, h: .68, life: .10 + i * .06, ca: q.a, cb: q.b, z: 5 }); this.put({ k: 'streak', p: a.clone().addScaledVector(d, l * .5), dir: d, w: l * .5, h: .12, life: .16, mode: 'along', ca: W, cb: q.b, z: 5 }); }
  drawTrail(i, pts, width, alpha, color, kind = 0) { const y = this.styleAt(i); if (y && pts) { if (y.trail === '') return super.drawTrail(i, null); if (y.trail) return super.drawTrail(i, pts, width * (y.wide || 1.15), alpha, y.trail, 5); } super.drawTrail(i, pts, width, alpha, color, kind); }
  // เส้นฟันของชิ้นที่มีรูปฟันเอง
  slash(p, R, face, dir, life = .24) { if (this.shapes++) return; const y = this.style || paint(STYLE.soul); this.put({ k: 'cel_arc', p, mode: 'ground', rot: Math.PI / 2 - face, s: dir * .31, w: R, h: R, life, ca: y.a, cb: y.b, z: 6, sw: 1 }); }
  wall(p, R, face, s, life = .26) { if (this.shapes++) return; const y = this.style || paint(STYLE.soul); this.put({ k: 'cel_arc', p: this.back(p, .3), n: new V(Math.cos(face), 0, -Math.sin(face)), mode: 'wall', s, w: R, h: R, life, ca: y.a, cb: y.b, z: 6, sw: 1 }); }
};
