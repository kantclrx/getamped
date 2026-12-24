// หน้าตาแบบใหม่ (?look=new): หน้า ผม ชุด และสูตรลงสีของตัวเอกกับคู่ต่อสู้หนึ่งคน   กระดูก จุดจับของ และท่าทางใช้ของเดิมทั้งหมด
// mat.x = ชนิดผิว: 0 ผ้าและของ 1 หน้า 2 ผม 3 ผิวกาย   mat.y = ปลิวแค่ไหน (0-1)  ถ้าเป็นหน้า = เลขแบบหน้า
import * as T from '../vendor/three.module.min.js';

/* ---------- สีหน้า ---------- */
// เปิดตา เอียงเปลือกตา แบบตา ขนาดตาดำ | เอียงคิ้ว ยกคิ้ว ปากกว้าง ปากอ้า | มุมปาก ฟัน เงาใต้ตา แววตา    แบบตา: 0 ลืม 1 ยิ้มหลับ 2 หลับปี๋ 3 หลับสนิท
const FACES = {
  calm: [.86, .16, 0, 1, .30, .0, .034, 0, .10, 0, 0, 1], tired: [.62, -.16, 0, .92, -.34, .06, .040, .014, -.22, 0, 1, .6],
  focus: [.62, .34, 0, .88, .62, -.26, .040, .020, -.10, 1, 0, 1], shout: [.98, .38, 0, .78, .74, -.10, .062, .062, .10, 1, 0, 1],
  charge: [.54, .40, 0, .74, .78, -.34, .056, .028, -.16, 2, 0, 2], pain: [.8, 0, 2, .8, -.42, -.02, .056, .036, -.30, 2, 0, 0],
  shock: [1.16, 0, 0, .46, -.40, .34, .034, .052, -.10, 0, 1, .4], dizzy: [.42, -.2, 0, .46, -.40, .16, .046, .020, -.35, 0, 1, 0],
  out: [.8, 0, 3, .8, -.36, .04, .036, .016, -.30, 0, 0, 0], win: [.8, 0, 1, 1, .06, .30, .068, .056, .30, 1, 0, 1],
};
export const MOODS = Object.keys(FACES);
export function moodOf(f, t, M) {
  switch (f.st) {
    case 'win': return 'win'; case 'atk': { const m = M[f.move]; if (f.landed) return 'pain'; if (f.charge > 0) return 'charge'; return !m || t < (m.from ?? 6) - 2 ? (m?.from > 14 ? 'charge' : 'focus') : t <= (m.to ?? 12) + 7 ? 'shout' : 'focus'; }
    case 'hurt': return 'pain'; case 'air': return t < 16 ? 'pain' : 'shock'; case 'fall': case 'spawn': return 'shock'; case 'ledge': case 'climb': return 'charge';
    case 'stun': return 'dizzy'; case 'down': return 'out'; case 'guard': case 'rise': case 'run': return 'focus'; default: return f.hp < 25 ? 'tired' : 'calm';
  }
}
export function express(u, name, time, seed) {
  const F = FACES[name] || FACES.calm, b = (time * .31 + seed * .37) % 1, blink = F[2] === 0 && F[0] < 1 && b < .035; // กะพริบราวสามวินาทีครั้ง
  u[0].set(F[0], F[1], blink ? 3 : F[2], F[3]); u[1].set(F[4], F[5], F[6], F[7]); u[2].set(F[8], F[9], F[10], F[11]);
}

/* ---------- ลงสี ---------- */
export const VERT_NEW = { head: 'attribute vec2 mat; uniform vec3 uSway; uniform float uTime; varying vec4 vF; varying float vK;', move: 'if (mat.x != 1. && mat.y > 0.) w.xyz += uSway * mat.y + m[0].xyz * (sin(uTime * 6.5 - mat.y * 4.2) * .055 * mat.y * mat.y); vF = vec4(position, mat.x); vK = mat.y;' };
// เส้นขอบ: หนักด้านเงา เบาด้านแสง บางลงตามที่ปั้นไว้ (ความยาวของ sn)
export const LINE_NEW = L => `.80 * length(sn) * (1. - .42 * dot(n, ${L}))`;
export const FRAG_NEW = `
varying vec4 vF; varying float vK; uniform vec4 uE[3];
vec3 low(vec3 c, float id){ return id > .5 && id < 1.5 || id > 2.5 ? c * vec3(.95, .73, .74) : id > 1.5 ? c * vec3(.56, .56, .80) : c * mix(vec3(.60, .48, .80), c, .35) + vec3(.0, .0, .02); }
float on(float d, float e){ return smoothstep(-e, e, d); }
// แบบหน้า: 0 ตัวเอก 1 คู่ต่อสู้ 2 อัศวิน 3 จอมเวท 4 จิ้งจอก 5 จอมโจร 6 ลูกน้อง   SHAPE = ตากว้าง ตาสูง หางตาชี้ คิ้วหนา
const vec3 IRIS[7] = vec3[7](vec3(.86, .20, .13), vec3(.05, .55, .62), vec3(.13, .30, .84), vec3(.16, .50, .20), vec3(.52, .20, .74), vec3(.90, .58, .06), vec3(.42, .26, .16));
const vec3 GLOW[7] = vec3[7](vec3(1., .66, .22), vec3(.45, .96, .86), vec3(.52, .82, 1.), vec3(.72, .92, .42), vec3(.92, .62, 1.), vec3(1., .90, .40), vec3(.80, .56, .34));
const vec3 BROW[7] = vec3[7](vec3(.12, .10, .18), vec3(.27, .16, .20), vec3(.42, .44, .58), vec3(.40, .17, .12), vec3(.42, .43, .56), vec3(.16, .07, .24), vec3(.15, .10, .13));
const vec4 SHAPE[7] = vec4[7](vec4(1., 1., 0., 1.), vec4(1., 1.06, 0., .85), vec4(1.04, .80, .20, .62), vec4(1.06, .98, -.20, .80), vec4(1.08, .74, .34, .80), vec4(1.10, .80, .22, .70), vec4(.82, .74, -.06, 1.65));
vec3 face(vec3 skin, float lit){
  float u = atan(vF.x, vF.z) * .2, v = vF.y, sd = u < 0. ? -1. : 1.; vec3 dk = low(skin, 1.), ink = vec3(.10, .06, .13);
  int w_ = int(vK + .5); vec3 iris = IRIS[w_], glow = GLOW[w_], brow = BROW[w_]; vec4 sh = SHAPE[w_];
  // เงาผมบนหน้าผาก
  float jag = abs(fract(u * 13. + .2) - .5) * .05; vec3 c = mix(dk, skin, lit * (1. - step(.305 - jag, v)));
  if (w_ == 5) { float m = min(v - .118 - abs(u) * .22 + .030 * smoothstep(.05, .0, abs(u)), .300 - v), em = fwidth(m) + 1e-4; c = mix(c, vec3(1., .97, .92) * mix(vec3(.74, .72, .90), vec3(1.), lit), on(m, em)); c = mix(c, vec3(.96, .72, .16), on(.006 - abs(m - .004), em)); } // หน้ากากครึ่งหน้า
  if (w_ == 6) { float m = .044 - abs(v - .190) - abs(u) * .04 + .016 * smoothstep(.06, .10, abs(u)), em = fwidth(m) + 1e-4; c = mix(c, vec3(.20, .13, .30) * mix(.72, 1., lit), on(m, em)); float s = on(.075 - v - abs(u) * .1 + .02 * step(.10, abs(u)), .01); c = mix(c, mix(dk * .80, c, .45), s); } // ผ้าคาดตา ตอหนวด
  vec2 q = vec2((u * sd - .086) / .054 / sh.x, (v - .186) / .072 / sh.y); float e = fwidth(q.y) * .8 + .004, x2 = q.x * q.x;
  float open_ = uE[0].x, tilt = uE[0].y + sh.z, mode = uE[0].z;
  if (abs(q.x) < 1.6 && abs(q.y) < 3.2) {
    if (mode < .5) {
      float top = open_ * (1. - .42 * x2) + tilt * q.x * .55 - tilt * .12, bot = -(.92 - .52 * x2) * min(1., .55 + open_ * .5);
      float in_ = on(top - q.y, e) * on(q.y - bot, e) * on(1. - abs(q.x), e);
      vec2 ir = (q - vec2(-.10, -.04)) / vec2(.66, .86) / uE[0].w; float r = length(ir), er = fwidth(r) + .01;
      vec3 w = mix(w_ == 5 ? vec3(.22, .09, .32) : vec3(1.), w_ == 5 ? vec3(.12, .04, .20) : vec3(.74, .76, .90), on(q.y - top + .34, e));
      vec3 ic = mix(iris, glow, on(-ir.y - .12 + ir.x * .15, er * 1.5)); ic = mix(ic, iris * .28, on(ir.y - .22, er * 1.5)); ic = mix(ic, ink, on(.40 - length(ir * vec2(1., .82)), er)); ic = mix(ic, ink, on(r - .84, er));
      w = mix(w, ic, on(1. - r, er));
      // แววตา: จุดใหญ่บน จุดเล็กล่าง ข้างเดียวกันทั้งสองตา
      vec2 g = vec2(u - sd * .086, v - .186); w = mix(w, vec3(1.), max(on(1. - length((g - vec2(.014, .024)) / vec2(.0145, .0185)), .12), on(1. - length((g - vec2(-.013, -.026)) / vec2(.0075, .0095)), .2)) * step(.3, uE[2].w));
      c = mix(c, w, in_);
      float th = .20 + .16 * smoothstep(-1., 1., q.x), lash = on(q.y - top + .05, e) * on(top + th - q.y, e) * on(1.12 - abs(q.x - .1), e); // ขนตาบนหนา ตวัดหางตา
      lash = max(lash, on(.055 - abs(q.y - bot), e) * step(.05, q.x) * on(.95 - q.x, e)); c = mix(c, ink, lash);
      c = mix(c, dk, on(.045 - abs(q.y - top - th - .20 + .1 * x2), e) * on(.7 - abs(q.x), e) * .9 * step(.6, open_));
    } else { float y = mode < 1.5 ? .34 - x2 * .85 : mode < 2.5 ? (q.y > -.05 ? .62 : -.68) * (q.x * .5 + .5) - .05 : -.30 + x2 * .30; c = mix(c, w_ == 6 ? vec3(1., .93, .80) : ink, on((mode < 2.5 ? .19 : .15) - abs(q.y - y), e) * on(1.05 - abs(q.x), e)); }
    float by = 1.42 + (1. / sh.y - 1.) * 1.1 + uE[1].y + uE[1].x * q.x * .55 - x2 * .14, bt = .19 * sh.w * (1.1 - .45 * q.x); c = mix(c, brow, on(bt - abs(q.y - by), e) * on(1.02 - abs(q.x), e));
  }
  // จมูกเป็นแค่เงาเล็กๆ
  float ev = fwidth(v) + 1e-4; c = mix(c, dk * .92, on(.010 - abs(u + .006) - max(0., v - .125) * .45, ev) * on(.009 - abs(v - .131), ev));
  // ปาก
  float mw = uE[1].z, mh = uE[1].w, mc = uE[2].x, m = u / mw; if (abs(m) < 1.3) { float y0 = .072 + mc * mw * (m * m - .5) + (mh < .001 ? .004 * m : 0.), up_ = y0 + mh * .34 * (1. - m * m), dn = y0 - mh * .80 * sqrt(max(0., 1. - m * m));
    if (mh < .001) c = mix(c, ink, on(.0052 - abs(v - y0), ev) * on(1. - abs(m), .06));
    else { float in_ = on(up_ - v, ev) * on(v - dn, ev) * step(abs(m), 1.); vec3 mo = mix(vec3(.42, .06, .12), vec3(.95, .42, .42), on(dn + mh * .38 - v, ev)); float te = uE[2].y > 1.5 ? 1. - step(abs(v - (up_ + dn) * .5), .0032) : on(v - up_ + mh * .30, ev); if (uE[2].y > .5) mo = mix(mo, vec3(1., .98, .95), te);
      c = mix(c, ink, on(up_ + .006 - v, ev) * on(v - dn + .006, ev) * step(abs(m), 1.08)); c = mix(c, mo, in_); } }
  if (w_ == 3) { float R = length(vec2((u * sd - .086) * 1., v - .182)), g = max(on(.0052 - abs(R - .066), ev), on(.0045 - abs(v - .192), ev) * step(abs(u), .022)); g = max(g, on(.0045 - abs(v - .196), ev) * step(.152, abs(u))); c = mix(c, vec3(.36, .20, .16), g); c = mix(c, vec3(1.), on(.0035 - abs(u * sd - .086 + v * .6 - .145), ev) * step(R, .058) * .55); vec2 k = vec2(abs(u) - .080, v - .104); c = mix(c, dk * .86, max(max(on(.0052 - length(k), ev), on(.0052 - length(k - vec2(.020, .008)), ev)), on(.0052 - length(k - vec2(-.016, .010)), ev))); } // แว่นกลม กระ
  if (w_ == 2) c = mix(c, ink, on(.0055 - length(vec2(u - .120, v - .118)), ev)); // ไฝใต้ตา
  if (w_ == 4) { float k = abs(u) - .118; c = mix(c, vec3(.89, .16, .22) * mix(.78, 1., lit), max(on(.0065 - abs(v - .122 + k * .25), ev), on(.0065 - abs(v - .098 - k * .1), ev)) * on(.030 - abs(k), ev)); } // ลายแดงข้างแก้ม
  if (w_ == 0) { vec2 p = mat2(.94, .34, -.34, .94) * vec2(u + .128, v - .098); c = mix(c, vec3(1., .95, .86) * mix(.80, 1., lit), on(.024 - abs(p.x), ev) * on(.0105 - abs(p.y), ev)); c = mix(c, vec3(.90, .70, .58), on(.0075 - abs(p.x), ev) * on(.0075 - abs(p.y), ev)); } // พลาสเตอร์แปะแก้ม
  if (uE[2].z > .5) { float s = step(.55, fract(u * 95. + v * 40.)); c = mix(c, dk * vec3(.80, .80, 1.05), s * on(.030 - abs(abs(u) - .086), ev) * on(.011 - abs(v - .098), ev)); }
  return c;
}
vec3 paint(vec3 c, vec3 N, vec3 V, float d, float rim){
  float id = vF.w, aa = fwidth(d) * .75 + .002, k = smoothstep(.10 - aa, .10 + aa, d);
  if (id > .5 && id < 1.5) return face(c, k);
  vec3 o = mix(low(c, id), c, k), n = mat3(viewMatrix) * N;
  if (id > 1.5 && id < 2.5) { // แถบแสงบนผม หยักคมแบบการ์ตูน
    float a = atan(vF.x, vF.z + .02), z = abs(fract(a * 2.3 + .3) - .5), y = vF.y - .405 + .035 * cos(a) - .05 * z, w = .020 - .022 * z, l = dot(c, vec3(.3, .6, .1)); float ey = fwidth(y) + .001;
    o = mix(o, l > .5 ? vec3(1.) : c * 1.25 + vec3(.20, .24, .38), on(w - abs(y), ey) * step(.28, n.z) * (.35 + .65 * k)); }
  // แสงขอบ: ฟ้าเย็นจากหลังซ้าย
  float e = fwidth(rim) + .01; o = mix(o, mix(min(vec3(1.), o * 1.35 + vec3(.16, .26, .36)), vec3(.80, .95, 1.), .35), smoothstep(.60 - e, .60 + e, rim) * smoothstep(.22, .28, n.y * .55 - n.x * .84) * .92);
  return o;
}`;

/* ---------- ปั้น ---------- */
export const UA = .27, TH = .34, FULL = Math.PI * 2;
// หัว: กะโหลกกลม แก้มเรียว คางมน จมูกเป็นสันเล็ก   ทิศผิวเป็นทรงกระบอกเรียบ เงาบนหน้าจึงเป็นเส้นเดียวสะอาด
export function headShape(W0 = 1, jaw = 1) {
  const R = [[.008, .030, .160, .030], [.030, .072, .182, .055], [.065, .112, .194, .085], [.105, .146, .199, .12], [.131, .163, .200, .145], [.158, .177, .200, .165], [.21, .193, .200, .195], [.28, .199, .200, .208], [.35, .188, .185, .20], [.41, .150, .145, .16], [.452, .085, .08, .09], [.466, .004, .004, .004]], C = 24, P = [], n = [], I = [];
  R.forEach(([y, w, f, b], r) => { for (let c = 0; c < C; c++) { const a = c / C * FULL, s = Math.sin(a), k = Math.cos(a), nose = c === 0 ? { 4: .030, 5: .016 }[r] || 0 : 0; P.push(s * w * W0 * (y < .14 ? jaw : 1), y, (k > 0 ? f * k ** .86 : b * k) + nose); const l = Math.hypot(s, .30, k); n.push(s / l, .30 / l, k / l); if (r < R.length - 1) { const o = r * C + c, q = r * C + (c + 1) % C; I.push(o, q, o + C, q, q + C, o + C); } } });
  const o = P.length / 3; P.push(0, .004, .10); n.push(0, -1, 0); for (let c = 0; c < C; c++) I.push(o, (c + 1) % C, c);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setIndex(I); return g;
}
export const HAIR = { mat: 2, line: .72, bone: 2 }, SKIN = { mat: 3 };
export const prof = (q, n = 14) => new T.LatheGeometry(q.map(p => new T.Vector2(...p)), n);

export function body(b, c, K, S) {
  const { ball, tube } = K, st = S.st || {}, thick = c.small || c.fist !== S.fist; // ของที่สวมทับหมัดปั้นมาจากหมัดขนาดเดิม
  const up = prof([[.001, -.055], [.05, -.045], [.086, -.005], [.088, .05], [.070, .17], [.062, UA], [.001, UA + .02]]), fore = prof(S.long ? [[.001, -.03], [.058, -.02], [.070, .05], [.066, .15], [.056, .215], [.001, .23]] : [[.001, -.03], [.050, -.02], [.064, .055], [.052, .16], [.043, .225], [.001, .24]]);
  const th = prof(S.thigh || [[.001, -.075], [.075, -.06], [.112, 0], [.114, .06], [.093, .20], [.074, TH - .01], [.001, TH + .035]]), sh = prof(S.shin || [[.001, -.03], [.062, -.02], [.080, .06], [.074, .13], [.055, .24], [.050, .29], [.001, .30]]);
  for (const s of [-1, 1]) {
    const a = s < 0 ? 3 : 6, l = s < 0 ? 9 : 12, k = c.small || 1, z = q => q.map(v => v * k), F = thick ? 1 : .78;
    b.add(up, c.sleeve, { bone: a }).add(fore, c.fore, { bone: a + 1, ...(S.long ? {} : SKIN) }); if (!S.long) b.add(tube, c.sleeve, { bone: a, at: [0, UA - .045, 0], scale: [.080, .062, .080] });
    b.add(th, c.thigh, { bone: l }).add(sh, c.shin, { bone: l + 1 });
    if (st.arm) b.add(tube, st.arm, { bone: a, at: [0, .10, 0], scale: [.086, .03, .086], line: .5 });
    b.add(ball, c.fist, { bone: a + 2, at: [0, .06, 0], scale: z([.142 * F, .138 * F, .15 * F]) });
    if (!c.small) b.add(ball, c.fist, { bone: a + 2, at: [0, .145 * F + .006, .01], scale: [.125 * F, .075 * F, .118 * F] }).add(ball, c.fist2, { bone: a + 2, at: [-s * .095 * F, .07, .085 * F], scale: [.055 * F, .085 * F, .052 * F], rot: [0, 0, s * .5], line: .7 });
    b.add(prof([[.001, -.04], [.080, -.04], [.092, .03], [.001, .035]]), c.cuff, { bone: a + 2, at: [0, -.065, 0] });
    // รองเท้าหุ้มข้อ พื้นหนา หัวรองเท้าเรียว
    b.add(ball, c.shoe, { bone: l + 2, at: [0, .015, .066], scale: [.086, .080, .180] }).add(ball, c.sole, { bone: l + 2, at: [0, -.052, .070], scale: [.098, .040, .200] }).add(ball, c.sole, { bone: l + 2, at: [0, -.012, .190], scale: [.074, .046, .066], line: .6 });
    b.add(prof([[.001, -.03], [.084, -.03], [.076, .06], [.082, .10], [.001, .10]]), c.shoe, { bone: l + 2, at: [0, .03, -.03] }).add(tube, c.shoe2, { bone: l + 2, at: [0, .125, -.03], scale: [.086, .03, .086], line: .6 });
  }
}
// เสื้อคลุมเปิดหน้า ชายเสื้อปลิว
export function coat(b, K, R, gap, out, inn, { sway = .16, top = .40, low = 0, z = .74, nu = 18, nv = 6 } = {}) {
  const at = v => { const y = top + (low - top) * v, k = v * (R.length - 1), i = Math.min(R.length - 2, Math.floor(k)); return [y, R[i] + (R[i + 1] - R[i]) * (k - i)]; };
  K.sheet(b, (u, v) => { const a = gap + .10 * v + u * (FULL - 2 * gap - .20 * v), [y, r] = at(v); return [Math.sin(a) * r, y - (v > .9 ? .018 * Math.cos(a) : 0), Math.cos(a) * r * z]; }, [K.lod ? 12 : nu, K.lod ? Math.min(4, nv) : nv], out, inn, { bone: 1, th: .016, sway: (x, y) => sway * Math.max(0, (top * .45 + low * .55 - y) / (top - low)) ** 1.2 * 2 });
}
export const lock = (b, K, pts, w, t, color, o = {}) => b.add(K.sweep(pts, w.map((q, i) => [q, t[i] ?? q * .55]), { seg: K.lod ? 5 : o.seg || 8, n: K.lod ? 5 : 7, up: o.up || [0, 0, 1] }), color, { ...HAIR, ...o.mat });
export const flow = (z0, len) => (x, y, z) => Math.min(1, Math.max(0, (z0 - z) / len));

// ตัวเอก: แจ็กเก็ตแดงสั้น เสื้อยืดขาว กางเกงสีกรมท่า ผ้าคาดหัวชายยาว
export function heroNew(item, K, over) {
  const red = '#e8283c', dark = '#2c2f55', white = '#fff8ec', skin = '#ffd2ac', hair = '#25233f', b = K.b;
  const c = { sleeve: red, fore: skin, thigh: dark, shin: dark, fist: white, fist2: '#e9dfe6', cuff: red, shoe: red, sole: white, shoe2: white, ...over };
  body(b, c, K, { fist: white, st: { arm: white } }); K.gear();
  b.add(prof([[.001, -.125], [.10, -.115], [.172, -.06], [.176, 0], [.150, .085], [.140, .13], [.001, .14]], 18), dark, { scale: [1, 1, .80] }).add(K.tube, '#f2b632', { at: [0, .088, 0], scale: [.158, .034, .128], line: .6 });
  b.add(prof([[.001, 0], [.132, 0], [.136, .08], [.175, .22], [.185, .31], [.12, .385], [.001, .40]], 18), white, { bone: 1, scale: [1, 1, .76] });
  coat(b, K, [.205, .238, .225, .190, .172, .178], .46, red, '#7c1636', { top: .392, low: .035 });
  b.add(prof([[.001, .31], [.085, .30], [.066, .38], [.064, .47], [.001, .47]], 12), skin, { bone: 1, ...SKIN });
  K.sheet(b, (u, v) => { const a = .62 + u * (FULL - 1.24), r = .118 + v * .040; return [Math.sin(a) * r * 1.12, .372 + v * .088, Math.cos(a) * r - .012]; }, [K.lod ? 9 : 14, 2], red, '#7c1636', { bone: 1, th: .014 });
  for (const s of [-1, 1]) K.sheet(b, (u, v) => [s * (.092 + v * .050 + u * .018), .372 - v * .33, .158 - v * .010 + (.5 - Math.abs(v - .5)) * .055 - u * .008], [2, 5], white, white, { bone: 1, th: .008, line: .5 }); // แถบขาวสาบเสื้อ
  b.add(new T.CylinderGeometry(.085, .085, .02, 5), '#ffc21f', { bone: 1, at: [0, .245, -.182], rot: [Math.PI / 2 - .06, 0, 0], line: .6 });
  // หัว
  b.add(headShape(), skin, { bone: 2, mat: 1, line: .72 }); for (const s of [-1, 1]) b.add(K.ball, skin, { bone: 2, at: [s * .198, .178, -.005], scale: [.022, .044, .032], rot: [0, 0, s * -.15], ...SKIN, line: .6 });
  b.add(K.ball, hair, { ...HAIR, at: [0, .318, -.040], scale: [.224, .178, .212] }).add(K.ball, hair, { ...HAIR, at: [0, .20, -.085], scale: [.188, .15, .145] });
  b.add(prof([[.213, -.022], [.226, -.018], [.226, .018], [.213, .022]], 20), red, { bone: 2, at: [0, .334, -.016], rot: [.10, 0, 0], scale: [1, 1, .98], line: .6 });
  // ผมหน้า จอน
  lock(b, K, [[.03, .455, .08], [.055, .47, .175], [.035, .385, .238], [-.006, .262, .226]], [.05, .068, .050, .003], [.03, .034, .026, .003], '#ff5a3c');
  lock(b, K, [[-.04, .455, .06], [-.085, .465, .155], [-.120, .375, .208], [-.118, .272, .196]], [.05, .066, .046, .003], [.03, .034, .024, .003], hair);
  lock(b, K, [[-.12, .43, .04], [-.178, .42, .10], [-.206, .33, .130], [-.196, .235, .134]], [.045, .054, .036, .003], [.03, .03, .022, .003], hair, { up: [-.8, 0, .6] });
  lock(b, K, [[.10, .45, .05], [.155, .45, .12], [.182, .355, .160], [.172, .258, .160]], [.05, .062, .042, .003], [.03, .032, .024, .003], hair, { up: [.6, 0, .8] });
  for (const s of [-1, 1]) lock(b, K, [[s * .185, .36, .02], [s * .222, .27, .035], [s * .214, .165, .055], [s * .186, .082, .078]], [.04, .046, .032, .003], [.03, .026, .018, .003], hair, { up: [s, 0, .2] });
  // กลุ่มผมใหญ่ลู่ไปข้างหลัง
  for (const [x, y, z, w] of [[0, .690, -.30, .105], [.115, .655, -.24, .095], [-.125, .640, -.27, .095]]) lock(b, K, [[x * .7, .40, .07], [x * 1.1, .535, .045], [x * 1.5, .60, -.09], [x * 2, y - .03, z]], [w * .9, w, w * .72, .003], [.06, .062, .046, .003], hair, { up: [0, .3, 1] });
  for (const s of [-1, 1]) { lock(b, K, [[s * .13, .38, -.06], [s * .215, .45, -.12], [s * .275, .465, -.24], [s * .33, .505, -.37]], [.08, .085, .058, .003], [.06, .055, .038, .003], hair, { up: [s * .7, .5, 0] }); lock(b, K, [[s * .09, .22, -.15], [s * .135, .17, -.225], [s * .150, .085, -.265], [s * .185, -.005, -.30]], [.07, .075, .052, .003], [.05, .045, .03, .003], hair, { up: [0, .2, -1] }); }
  lock(b, K, [[0, .34, -.16], [0, .36, -.29], [.02, .31, -.40], [.05, .33, -.51]], [.10, .10, .07, .003], [.06, .06, .045, .003], hair, { up: [0, 1, 0] });
  // ชายผ้าคาดหัว
  b.add(K.ball, red, { bone: 2, at: [.05, .325, -.238], scale: [.042, .034, .034], line: .7 });
  for (const [p, w] of [[[[.05, .325, -.245], [.10, .30, -.38], [.13, .235, -.52], [.17, .20, -.70], [.19, .13, -.86]], .046], [[[.05, .315, -.245], [.05, .235, -.35], [.075, .13, -.46], [.09, .06, -.60]], .040]]) b.add(K.sweep(p, [[w * .5, .010], [w, .011], [w * 1.15, .011], [w * 1.2, .010], [w * .5, .006]], { seg: K.lod ? 6 : 12, n: 6, up: [.9, .3, 0] }), red, { bone: 2, sway: flow(-.25, .55), line: .7 });
  return b.done();
}

// คู่ต่อสู้: เสื้อกันลมตัวใหญ่มีฮู้ดสีประจำตัว กางเกงขาสั้น เลกกิ้งอ่อน ผมรวบหางม้า หูฟังคล้องคอ
const TINT = { '#ffb81c': '#8a4a3a', '#2f8dff': '#f0d9a6', '#f3f0ff': '#5a3a6e', '#17b26a': '#c9573a', '#9b5cff': '#dfe2f2', '#4a4358': '#e08a3c', '#ff8ac6': '#3a3f78' };
export function rivalNew(item, y, K, over) {
  const skin = '#ffd9bb', navy = '#273056', pale = '#e6eaf6', white = '#fbfaff', hair = TINT[y] || '#8a4a3a', b = K.b, dim = '#' + new T.Color(y).multiply(new T.Color(.52, .42, .62)).getHexString();
  const c = { sleeve: y, fore: y, thigh: navy, shin: pale, fist: pale, fist2: '#c9cfe4', cuff: navy, shoe: navy, sole: white, shoe2: y, ...over };
  body(b, c, K, { fist: pale, long: true, st: { arm: white }, thigh: [[.001, -.075], [.08, -.06], [.118, 0], [.128, .10], [.134, .23], [.120, .235], [.074, .225], [.070, TH], [.001, TH + .035]] }); K.gear();
  for (const l of [9, 12]) b.add(K.tube, pale, { bone: l, at: [0, .285, 0], scale: [.076, .12, .076], line: .7 });
  b.add(prof([[.001, -.12], [.10, -.11], [.168, -.06], [.172, 0], [.140, .09], [.13, .13], [.001, .14]], 18), navy, { scale: [1, 1, .80] });
  b.add(prof([[.001, 0], [.128, 0], [.130, .08], [.165, .22], [.172, .31], [.11, .385], [.001, .40]], 18), navy, { bone: 1, scale: [1, 1, .76] });
  coat(b, K, [.195, .240, .246, .234, .226, .212], .30, y, dim, { top: .395, low: -.045, sway: .20 });
  coat(b, K, [.262, .264], .315, white, white, { top: .262, low: .215, sway: 0, nv: 2 }); // แถบอก
  b.add(prof([[.001, .31], [.080, .30], [.062, .38], [.060, .47], [.001, .47]], 12), skin, { bone: 1, ...SKIN });
  // ฮู้ดพับหลังคอ
  b.add(K.sweep([[.135, .385, .10], [.185, .415, -.02], [.125, .420, -.165], [0, .405, -.225], [-.125, .420, -.165], [-.185, .415, -.02], [-.135, .385, .10]], [[.02, .02], [.042, .05], [.060, .068], [.075, .080], [.060, .068], [.042, .05], [.02, .02]], { seg: K.lod ? 8 : 16, n: K.lod ? 6 : 8 }), y, { bone: 1 });
  // หูฟัง
  for (const s of [-1, 1]) b.add(K.tube, white, { bone: 1, at: [s * .108, .375, .135], rot: [1.25, 0, s * -.55], scale: [.050, .036, .050], line: .7 }).add(K.tube, '#ff5f7e', { bone: 1, at: [s * .116, .371, .153], rot: [1.25, 0, s * -.55], scale: [.032, .024, .032], line: .4 });
  // หัว
  b.add(headShape(.95), skin, { bone: 2, mat: 1, sway: () => 1, line: .72 }); for (const s of [-1, 1]) b.add(K.ball, skin, { bone: 2, at: [s * .188, .178, -.005], scale: [.021, .042, .030], ...SKIN, line: .6 });
  b.add(K.ball, hair, { ...HAIR, at: [0, .318, -.036], scale: [.216, .176, .212] }).add(K.ball, hair, { ...HAIR, at: [0, .22, -.080], scale: [.184, .14, .142] });
  // หน้าม้าปัดข้าง จอนยาว
  lock(b, K, [[.06, .47, .06], [.075, .475, .165], [-.005, .400, .232], [-.082, .285, .218]], [.05, .080, .066, .003], [.03, .034, .026, .003], hair);
  lock(b, K, [[.02, .47, .05], [-.045, .47, .150], [-.122, .385, .194], [-.166, .268, .166]], [.05, .074, .056, .003], [.03, .034, .024, .003], hair, { up: [-.4, 0, .9] });
  lock(b, K, [[.09, .46, .05], [.145, .45, .13], [.165, .360, .175], [.140, .272, .186]], [.05, .066, .048, .003], [.03, .032, .024, .003], hair, { up: [.5, 0, .85] });
  for (const s of [-1, 1]) lock(b, K, [[s * .175, .38, .04], [s * .212, .27, .065], [s * .206, .13, .085], [s * .168, .0, .108]], [.04, .050, .040, .003], [.03, .026, .020, .003], hair, { up: [s, 0, .2], mat: { sway: (x, Y) => Math.max(0, .15 - Y) * .8 } });
  // หางม้าสูง
  b.add(new T.TorusGeometry(.052, .022, 6, 12), y, { bone: 2, at: [0, .435, -.205], rot: [-.75, 0, 0], line: .7 });
  lock(b, K, [[0, .41, -.17], [0, .505, -.29], [.02, .470, -.45], [.045, .30, -.555], [.075, .085, -.565], [.10, -.06, -.62]], [.045, .092, .115, .102, .066, .003], [.045, .080, .088, .070, .042, .003], hair, { seg: 14, up: [0, .5, 1], mat: { sway: flow(-.24, .42) } });
  lock(b, K, [[0, .43, -.20], [-.05, .475, -.33], [-.10, .38, -.46], [-.13, .20, -.52]], [.04, .06, .055, .003], [.03, .045, .036, .003], hair, { up: [0, .5, 1], mat: { sway: flow(-.24, .42) } });
  return b.done();
}
