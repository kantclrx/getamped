// สร้างตัวละครจากรูปทรงง่ายๆ แล้วรวมเป็นชิ้นเดียว วาดครั้งเดียวต่อตัว (บวกเส้นขอบและเงา)
import * as T from '../vendor/three.module.min.js';
import { N, poseFor, attackPose, trailSide } from './pose.js';
import { LIGHT, SHADE, shared } from './look.js'; import { SKINS, skinOf } from './kits/forms.js'; import { MOVES } from './moves.js';
import { LOOK } from './style.js'; import { heroNew, rivalNew, moodOf, express, VERT_NEW, FRAG_NEW, LINE_NEW } from './anime.js'; import { CAST } from './cast.js';

export const BONES = 17; // 0 สะโพก 1 อก 2 หัว 3-5 แขนขวา 6-8 แขนซ้าย 9-11 ขาขวา 12-14 ขาซ้าย 15 ด้ามร่ม 16 ผ้าร่ม
const UA = .27, FA = .27, TH = .34, SH = .34;

/* ---------- ตัวเบาสำหรับตะลุมบอน ---------- */
// ลดเหลี่ยมโดยเลือกบางแถวบางหลักของตารางจุดเดิม   TOL = ขอบเพี้ยนจากของจริงได้ไม่เกินกี่เมตร (0 = ไม่ลด)
let TOL = 0;
// จุดที่ไม่ได้ใช้ตัดทิ้งไปด้วย การ์ดจอจะได้ไม่ต้องคำนวณ
function slim(geo, scale) {
  const ix = thin(geo, scale); if (!ix) return geo; const g = new T.BufferGeometry(), map = new Map(), I = ix.map(i => { if (!map.has(i)) map.set(i, map.size); return map.get(i); });
  for (const n of ['position', 'normal']) { const s = geo.attributes[n], a = new Float32Array(map.size * 3); for (const [i, k] of map) a.set([s.getX(i), s.getY(i), s.getZ(i)], k * 3); g.setAttribute(n, new T.BufferAttribute(a, 3)); } g.setIndex(I); return g;
}
export const light = (tol, fn) => { TOL = tol; try { return fn(); } finally { TOL = 0; } };
const sides = (r, max, min = 5) => Math.min(max, Math.max(min, Math.ceil(Math.PI / Math.acos(Math.max(-1, 1 - TOL / Math.max(r, TOL)))))), picks = (n, k) => Array.from({ length: k + 1 }, (_, i) => Math.round(i * n / k));
function thin(g, scale) {
  const p = g.parameters, z = Math.max(...scale.map(Math.abs)), I = []; if (!p) return null;
  const grid = (R, C, at) => { for (let r = 0; r < R.length - 1; r++) for (let c = 0; c < C.length - 1; c++) at(R[r], R[r + 1], C[c], C[c + 1]); };
  if (g.type === 'SphereGeometry') { const W = p.widthSegments, H = p.heightSegments, k = sides(p.radius * z, W), C = picks(W, k), R = picks(H, Math.min(H, Math.max(4, Math.ceil(k * .6)))), w = W + 1; grid(R, C, (a, b, c, d) => { if (a > 0) I.push(a * w + d, a * w + c, b * w + d); if (b < H) I.push(a * w + c, b * w + c, b * w + d); }); }
  else if (g.type === 'CapsuleGeometry') { const W = p.radialSegments, n = p.capSegments, H = n * 2 + p.heightSegments, w = W + 1, m = Math.min(n, 3), R = [...picks(n, m), ...picks(n, m).map(v => v + n + p.heightSegments)], C = picks(W, sides(p.radius * z, W)); grid(R, C, (a, b, c, d) => I.push(a * w + c, a * w + d, b * w + c, a * w + d, b * w + d, b * w + c)); if (R.at(-1) !== H) return null; }
  else if (g.type === 'TorusGeometry') { const W = p.tubularSegments, H = p.radialSegments, w = W + 1; grid(picks(H, sides(p.tube * z, H, 4)), picks(W, sides(p.radius * z, W, 6)), (a, b, c, d) => I.push(b * w + c, a * w + c, b * w + d, a * w + c, a * w + d, b * w + d)); }
  else if (g.type === 'LatheGeometry') { const n = p.points.length, W = p.segments; grid(picks(W, sides(Math.max(...p.points.map(q => q.x)) * z, W, 6)), picks(n - 1, n - 1), (a, b, c, d) => I.push(a * n + c, b * n + c, a * n + d, b * n + d, a * n + d, b * n + c)); }
  else if (g.type === 'CylinderGeometry' && !p.openEnded) { const W = p.radialSegments, H = p.heightSegments, w = W + 1, C = picks(W, sides(Math.max(p.radiusTop, p.radiusBottom) * z, W)); grid([0, H], C, (a, b, c, d) => { if (p.radiusTop > 0 || a > 0) I.push(a * w + c, b * w + c, a * w + d); if (p.radiusBottom > 0 || b < H) I.push(b * w + c, b * w + d, a * w + d); });
    let o = (H + 1) * w; for (const top of [1, 0]) { if (!(top ? p.radiusTop : p.radiusBottom)) continue; for (let j = 0; j < C.length - 1; j++) { const x = o + W + C[j], y = o + W + C[j + 1]; I.push(...(top ? [x, y, o] : [y, x, o])); } o += W * 2 + 1; } }
  else return null;
  return I;
}

/* ---------- รวมรูปทรง ---------- */
export class Build {
  constructor() { this.p = []; this.n = []; this.c = []; this.b = []; this.s = []; this.i = []; this.m = LOOK ? [] : null; }
  add(geo, color, { at = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1], bone = 0, mat = 0, sway, line = 1 } = {}) {
    if (TOL) geo = slim(geo, scale);
    const g = geo.clone().applyMatrix4(new T.Matrix4().compose(new T.Vector3(...at), new T.Quaternion().setFromEuler(new T.Euler(...rot)), new T.Vector3(...scale)));
    const pos = g.attributes.position, nor = g.attributes.normal, col = new T.Color(color), o = this.p.length / 3;
    // เส้นขอบต้องขยายตามทิศเฉลี่ยของผิว ไม่อย่างนั้นมุมแหลมจะขาด
    const sum = new Map(), key = i => `${pos.getX(i).toFixed(3)},${pos.getY(i).toFixed(3)},${pos.getZ(i).toFixed(3)}`;
    for (let i = 0; i < pos.count; i++) { const k = key(i), v = sum.get(k) || new T.Vector3(); v.x += nor.getX(i); v.y += nor.getY(i); v.z += nor.getZ(i); sum.set(k, v); }
    for (const v of sum.values()) v.normalize();
    for (let i = 0; i < pos.count; i++) {
      this.p.push(pos.getX(i), pos.getY(i), pos.getZ(i)); this.n.push(nor.getX(i), nor.getY(i), nor.getZ(i));
      this.c.push(col.r, col.g, col.b); this.b.push(bone); const v = sum.get(key(i)); this.s.push(v.x * line, v.y * line, v.z * line);
      if (this.m) this.m.push(mat, sway ? sway(pos.getX(i), pos.getY(i), pos.getZ(i)) : 0);
    }
    const flip = scale[0] * scale[1] * scale[2] < 0, ix = g.index ? g.index.array : [...Array(pos.count).keys()];
    for (let i = 0; i < ix.length; i += 3) this.i.push(o + ix[i], o + ix[i + (flip ? 2 : 1)], o + ix[i + (flip ? 1 : 2)]);
    return this;
  }
  done() {
    const g = new T.BufferGeometry(), f = (n, a, k) => g.setAttribute(n, new T.Float32BufferAttribute(a, k));
    f('position', this.p, 3); f('normal', this.n, 3); f('color', this.c, 3); f('bone', this.b, 1); f('sn', this.s, 3); if (this.m) f('mat', this.m, 2);
    g.setIndex(this.i); return g;
  }
}
const ball = new T.SphereGeometry(1, 20, 14), cone = new T.ConeGeometry(1, 1, 9), tube = new T.CylinderGeometry(1, 1, 1, 20);
const cap = (r, l) => new T.CapsuleGeometry(r, l, 5, 14).translate(0, l / 2, 0);
const torso = pts => new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), 22);

function limbs(b, c) {
  for (const s of [-1, 1]) {
    const a = s < 0 ? 3 : 6, l = s < 0 ? 9 : 12, k = c.small || 1, z = q => q.map(v => v * k); // small = ย่อกำปั้นให้หลบเข้าไปในของที่สวมทับ
    b.add(cap(.078, UA), c.sleeve, { bone: a }).add(ball, c.shoulder, { bone: a, scale: [.112, .11, .112] });
    b.add(cap(.068, FA - .04), c.fore, { bone: a + 1 }).add(ball, c.elbow, { bone: a + 1, scale: [.08, .08, .08] });
    b.add(cap(.108, TH), c.thigh, { bone: l }).add(cap(.09, SH - .06), c.shin, { bone: l + 1 }).add(ball, c.knee, { bone: l + 1, scale: [.104, .10, .104] });
    // กำปั้นใหญ่กว่าจริง เพราะเป็นพระเอกของเกม
    b.add(ball, c.fist, { bone: a + 2, at: [0, .06, 0], scale: z([.142, .138, .15]) });
    if (!c.small) b.add(ball, c.fist, { bone: a + 2, at: z([0, .145, .01]), scale: z([.125, .075, .118]) });
    if (!c.small) b.add(ball, c.fist2, { bone: a + 2, at: z([-s * .095, .07, .085]), scale: z([.055, .085, .052]), rot: [0, 0, s * .5] });
    b.add(tube, c.cuff, { bone: a + 2, at: [0, -.065, 0], scale: [.105, .075, .105] });
    b.add(ball, c.shoe, { bone: l + 2, at: [0, .015, .075], scale: [.108, .098, .195] });
    b.add(ball, c.sole, { bone: l + 2, at: [0, -.045, .075], scale: [.118, .05, .21] });
    b.add(tube, c.shoe2, { bone: l + 2, at: [0, .075, -.03], scale: [.106, .08, .106] });
  }
}

// ของที่ถือ: เปลี่ยนรูปทรงจริง ไม่ใช่แค่เปลี่ยนสี
const GLOVE = { fist: '#8a45ff', fist2: '#6a2be0', cuff: '#1d1528' };
function gear(b, item) {
  if (SKINS[item]) SKINS[item].gear(b, { T, ball, cone, tube, cap, torso, sweep, sheet });
  else if (item === 'glove') for (const a of [5, 8]) {
    for (const [x, z, l] of [[-.07, .05, .13], [0, .08, .17], [.07, .05, .13], [0, -.05, .12]]) b.add(cone, '#d9b8ff', { bone: a, at: [x, .21, z], rot: [z * 2, 0, -x * 3], scale: [.042, l, .042] });
    b.add(tube, '#d9b8ff', { bone: a, at: [0, -.02, 0], scale: [.115, .022, .115] });
  } else if (item === 'cam') {
    // กล้องวินเทจ: แกน y คือทิศที่เลนส์หันไป กระดูก 16 คือจานแฟลชที่สว่างวาบ
    const box = (c, at, sc) => b.add(new T.BoxGeometry(1, 1, 1), c, { bone: 15, at, scale: sc }), can = (c, at, r, h, rot = [0, 0, 0]) => b.add(tube, c, { bone: 15, at, rot, scale: [r, h, r] }), hoop = (c, at, r, t) => b.add(new T.TorusGeometry(r, t, 8, 24), c, { bone: 15, at, rot: [Math.PI / 2, 0, 0] });
    box('#17352a', [0, .09, 0], [.46, .19, .27]); box('#e9f6df', [0, .09, -.155], [.47, .195, .055]); box('#e9f6df', [0, .09, .155], [.47, .195, .03]); box('#0d1f19', [0, .195, 0], [.40, .02, .22]);
    can('#e9f6df', [0, .20, 0], .118, .05); can('#0d1f19', [0, .28, 0], .104, .15); hoop('#b9ff3a', [0, .305, 0], .106, .014); can('#0d1f19', [0, .365, 0], .118, .05); hoop('#e9f6df', [0, .39, 0], .108, .014); b.add(ball, '#1fd06b', { bone: 15, at: [0, .372, 0], scale: [.092, .045, .092] }); b.add(ball, '#e8ffc4', { bone: 15, at: [.03, .405, -.035], scale: [.024, .016, .024] });
    // ก้านและจานแฟลชเหนือกล้อง
    can('#e9f6df', [-.15, .09, -.22], .026, .13, [Math.PI / 2, 0, 0]); can('#b9ff3a', [.15, .08, -.195], .042, .045, [Math.PI / 2, 0, 0]); can('#ff3b30', [.06, .08, -.19], .024, .035, [Math.PI / 2, 0, 0]);
    b.add(torso([[.001, 0], [.055, .0], [.15, .085], [.165, .10], [.145, .10], [.05, .025], [.001, .02]]), '#dfe9e2', { bone: 16 }); b.add(ball, '#f4ffd0', { bone: 16, at: [0, .062, 0], scale: [.052, .055, .052] });
  } else if (item === 'amp') {
    // ตู้ลำโพง: แกน y คือทิศที่ดอกลำโพงหันไป กระดูก 16 คือดอกลำโพงที่เต้นตามจังหวะ
    const box = (c, at, sc, bone = 15) => b.add(new T.BoxGeometry(1, 1, 1), c, { bone, at, scale: sc }), ring = (c, at, r, t, bone = 15) => b.add(new T.TorusGeometry(r, t, 8, 26), c, { bone, at, rot: [Math.PI / 2, 0, 0] });
    box('#33233f', [0, .35, 0], [.52, .34, .46]); box('#ff4f8b', [0, .505, 0], [.56, .05, .50]); box('#ff4f8b', [0, .19, 0], [.56, .05, .50]);
    for (const x of [-1, 1]) { b.add(tube, '#ffd9a0', { bone: 15, at: [x * .13, .08, 0], scale: [.022, .2, .022] }); for (let i = 0; i < 4; i++) box(i % 2 ? '#ff9a2e' : '#ffd23e', [x * .264, .35, -.135 + i * .09], [.02, [.12, .20, .15, .23][i], .055]); }
    b.add(tube, '#ffd9a0', { bone: 15, at: [0, 0, 0], rot: [0, 0, Math.PI / 2], scale: [.028, .30, .028] });
    ring('#ff9a2e', [0, .535, 0], .185, .028); b.add(tube, '#fff3dc', { bone: 16, at: [0, .0, 0], scale: [.165, .03, .165] }); b.add(tube, '#4a2f5e', { bone: 16, at: [0, .018, 0], scale: [.135, .03, .135] }); b.add(ball, '#ff9a2e', { bone: 16, at: [0, .03, 0], scale: [.07, .05, .07] });
    for (const [x, z] of [[-.2, .17], [.2, .17], [-.2, -.17], [.2, -.17]]) b.add(ball, '#ffd9a0', { bone: 15, at: [x, .53, z], scale: [.024, .02, .024] });
  } else {
    b.add(tube, '#6b3b2a', { bone: 15, at: [0, .42, 0], scale: [.022, 1.04, .022] }); b.add(ball, '#ffc526', { bone: 15, at: [0, -.12, 0], scale: [.05, .06, .05] }); b.add(cone, '#ffc526', { bone: 15, at: [0, 1.02, 0], scale: [.032, .18, .032] });
    // ผ้าร่ม 8 แฉก ขนาด 1 หน่วย แล้วย่อขยายตอนหุบกาง
    const seg = 8;
    for (let i = 0; i < seg; i++) { const g = new T.BufferGeometry(), a0 = i / seg * 6.2832, a1 = (i + 1) / seg * 6.2832, P = [], I = []; const n = 4, R = 5;
      for (let r_ = 0; r_ <= R; r_++) for (let k = 0; k <= n; k++) { const u = r_ / R, v = k / n, a = a0 + (a1 - a0) * v, sag = 1 - .10 * Math.sin(v * Math.PI) * u; P.push(Math.cos(a) * u * sag, -(u * u * .82 + u * .18) + .10 * Math.sin(v * Math.PI) * u * u, Math.sin(a) * u * sag); if (r_ < R && k < n) { const q0 = r_ * (n + 1) + k; I.push(q0, q0 + 1, q0 + n + 1, q0 + 1, q0 + n + 2, q0 + n + 1); } }
      g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
      const col = i % 2 ? '#fffdf2' : '#1fb6cf', inn = i % 2 ? '#cfeeee' : '#0f7f99'; b.add(g, col, { bone: 16 });
      // ด้านในร่ม กลับทิศผิวเพื่อให้เห็นตอนกาง
      const h = g.clone(); h.setIndex(I.slice().reverse()); h.computeVertexNormals(); b.add(h, inn, { bone: 16, at: [0, -.02, 0], scale: [.985, 1, .985] }); }
  }
}
const kit = item => { const b = new Build(); return { b, ball, tube, sweep, sheet, lod: TOL > 0, base: SKINS[item]?.of || item, gear: () => gear(b, item) }; }, worn = item => item === 'glove' ? GLOVE : SKINS[item]?.limbs;
export function heroGeometry(item, look = 0) {
  if (LOOK) return (CAST[look] || heroNew)(item, kit(item), worn(item));
  if (look) return OUTFIT[look](item);
  const red = '#e3243b', dark = '#2a2438', white = '#fff6e6', skin = '#ffc79a', hair = '#23202f', b = new Build();
  limbs(b, { sleeve: red, shoulder: red, fore: skin, elbow: skin, thigh: dark, shin: dark, knee: dark, fist: white, fist2: '#ffe2c0', cuff: red, shoe: red, sole: white, shoe2: white, ...(item === 'glove' ? GLOVE : SKINS[item]?.limbs) }); gear(b, item);
  b.add(ball, dark, { scale: [.205, .17, .17] });
  b.add(tube, white, { at: [0, .085, 0], scale: [.20, .055, .165] });
  b.add(ball, white, { at: [.13, .02, .13], scale: [.045, .13, .03], rot: [-.2, 0, .25] });
  b.add(torso([[.001, 0], [.175, .0], [.205, .10], [.245, .24], [.235, .33], [.15, .40], [.001, .43]]), red, { bone: 1, scale: [1, 1, .76] });
  b.add(torso([[.10, .36], [.155, .37], [.17, .43], [.13, .47], [.09, .45]]), white, { bone: 1, scale: [1, 1, .85] });
  b.add(new T.BoxGeometry(.055, .36, .02, 1, 6, 1), white, { bone: 1, at: [0, .17, .168], rot: [.13, 0, 0] });
  // สัญลักษณ์กำปั้นดาวบนหลัง
  b.add(new T.CylinderGeometry(.10, .10, .02, 5), '#ffc21f', { bone: 1, at: [0, .24, -.182], rot: [Math.PI / 2 - .1, 0, 0] });
  b.add(ball, skin, { bone: 2, at: [0, .24, .005], scale: [.225, .235, .22] });
  b.add(ball, hair, { bone: 2, at: [0, .30, -.035], scale: [.248, .215, .235] });
  b.add(tube, red, { bone: 2, at: [0, .285, -.005], scale: [.236, .048, .232], rot: [.08, 0, 0] });
  for (const [x, y, z, rx, rz, l, r, k] of [
    [0, .50, .06, .75, 0, .30, .09, 1], [.10, .49, .04, .65, -.45, .27, .085, 0], [-.10, .49, .04, .65, .45, .27, .085, 0], [.02, .53, -.08, -.15, -.1, .32, .10, 0],
    [.15, .46, -.08, -.2, -.8, .29, .09, 0], [-.15, .46, -.08, -.2, .8, .29, .09, 0], [.08, .44, -.21, -.95, -.35, .33, .10, 0], [-.08, .44, -.21, -.95, .35, .33, .10, 0], [0, .30, -.24, -1.6, 0, .28, .11, 0], [.14, .28, -.18, -1.6, -.7, .24, .09, 0], [-.14, .28, -.18, -1.6, .7, .24, .09, 0],
  ]) b.add(cone, k ? '#ff4d3a' : hair, { bone: 2, at: [x, y, z], rot: [rx, 0, rz], scale: [r, l, r] });
  for (const s of [-1, 1]) {
    b.add(ball, '#ffffff', { bone: 2, at: [s * .083, .222, .196], scale: [.046, .052, .022], rot: [0, s * .35, 0] });
    b.add(ball, '#1b1626', { bone: 2, at: [s * .076, .218, .212], scale: [.023, .036, .014], rot: [0, s * .35, 0] });
    b.add(new T.BoxGeometry(.092, .024, .02), hair, { bone: 2, at: [s * .083, .272, .212], rot: [0, s * .35, s * .38] });
    b.add(ball, skin, { bone: 2, at: [s * .222, .215, -.01], scale: [.03, .05, .038] });
  }
  b.add(ball, '#f0a878', { bone: 2, at: [0, .180, .224], scale: [.02, .017, .018] });
  b.add(new T.BoxGeometry(.062, .013, .014), '#7a2c35', { bone: 2, at: [.01, .125, .200], rot: [0, .05, .1] });
  return b.done();
}

/* ---------- หน้าตาผู้เล่นอีกสามแบบ: กระดูกและขนาดตัวเดิม ต่างกันแค่หน้าตา ---------- */
export const THIEF = 4, AIDE = LOOK ? 5 : -1; // ลูกน้องของจอมโจร: หน้าตาเดิมคือหุ่นเหลือง
export const LOOKS = [
  { id: 'red', name: 'หมัดแดง', color: '#e3243b', lift: LOOK ? .20 : 0 },
  { id: 'knight', name: 'อัศวิน', color: '#2f5cf0' },
  { id: 'mage', name: 'จอมเวท', color: '#1f9d4d' },
  { id: 'fox', name: 'จิ้งจอก', color: '#4b5478' },
];
const orb = new T.SphereGeometry(1, 14, 9), pip = new T.SphereGeometry(1, 9, 6), spike = new T.ConeGeometry(1, 1, 7), hoop = (r, t, n = 18) => new T.TorusGeometry(r, t, 6, n).rotateX(Math.PI / 2);
// ประกอบผิวจากตารางจุด แล้วกลับด้านเองถ้าผิวหันเข้าใน
function solid(P, I) {
  const v = [new T.Vector3(), new T.Vector3(), new T.Vector3()]; let vol = 0;
  for (let i = 0; i < I.length; i += 3) { v.forEach((q, k) => q.fromArray(P, I[i + k] * 3)); vol += v[0].dot(v[1].cross(v[2])); }
  if (vol < 0) I.reverse(); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
// ท่อเรียวตามเส้นโค้ง: rad = [กว้าง, หนา] ต่อจุด, up = ทิศด้านหนา
function sweep(pts, rad, { seg = 14, n = 8, up = [0, 1, 0] } = {}) {
  const c = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), U = new T.Vector3(...up), P = [], I = [], t = new T.Vector3(), a = new T.Vector3(), d = new T.Vector3(), p = new T.Vector3();
  for (let i = 0; i <= seg; i++) {
    const u = i / seg, k = u * (rad.length - 1), j = Math.min(rad.length - 2, Math.floor(k)), f = k - j, w = rad[j][0] + (rad[j + 1][0] - rad[j][0]) * f, h = rad[j][1] + (rad[j + 1][1] - rad[j][1]) * f;
    c.getPoint(u, p); c.getTangent(u, t); a.crossVectors(U, t).normalize(); d.crossVectors(t, a);
    for (let q = 0; q < n; q++) { const x = Math.cos(q / n * 6.2832) * w, y = Math.sin(q / n * 6.2832) * h; P.push(p.x + a.x * x + d.x * y, p.y + a.y * x + d.y * y, p.z + a.z * x + d.z * y); if (i < seg) { const o = i * n, r = (q + 1) % n; I.push(o + q, o + r, o + n + q, o + r, o + n + r, o + n + q); } }
  }
  for (const [i, s] of [[0, 1], [seg, 0]]) { const o = P.length / 3; c.getPoint(i / seg, p); P.push(p.x, p.y, p.z); for (let q = 0; q < n; q++) { const x = i * n + q, y = i * n + (q + 1) % n; I.push(o, s ? y : x, s ? x : y); } }
  return solid(P, I);
}
// แผ่นบางสองด้าน (ผ้า เกราะ ปีกหมวก) f(u, v) = จุดบนแผ่น ขอบแผ่นบางลงจนชิดกัน เส้นขอบจึงไม่ขาด
function sheet(b, f, [nu, nv], out, inn, { th = .012, bone = 0, at, rot, pick, sway, line } = {}) {
  const P = [], I = [], m = (nu + 1) * (nv + 1), A = new T.Vector3(), B = new T.Vector3(), e_ = .01, F = (u, v) => new T.Vector3(...f(u, v));
  for (const s of [1, -1]) for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = i / nu, v = j / nv, p = F(u, v), u0 = Math.max(0, u - e_), u1 = Math.min(1, u + e_), v0 = Math.max(0, v - e_), v1_ = Math.min(1, v + e_);
    A.subVectors(F(u1, v), F(u0, v)); B.subVectors(F(u, v1_), F(u, v0)); B.cross(A).normalize(); const k = i && j && i < nu && j < nv ? th * s : 0; P.push(p.x + B.x * k, p.y + B.y * k, p.z + B.z * k);
    if (i < nu && j < nv) { const o = (s > 0 ? 0 : m) + j * (nu + 1) + i, q = [o, o + 1, o + nu + 1, o + 1, o + nu + 2, o + nu + 1]; I.push(...(s > 0 ? q : q.reverse())); }
  }
  const o = b.b.length, ci = new T.Color(inn), g = solid(P, I); b.add(g, out, { bone, at, rot, sway, line });
  for (let i = o + m; i < o + 2 * m; i++) { b.c[i * 3] = ci.r; b.c[i * 3 + 1] = ci.g; b.c[i * 3 + 2] = ci.b; }
  if (pick) bind(b, o, pick); return b;
}
// ผ้าที่ยึดกับกระดูกหลายชิ้น: ปั้นในท่ายืนตรง (จุดศูนย์ = สะโพก) แล้วย้ายแต่ละจุดเข้ากระดูกที่ pick เลือก ชายผ้าจึงขยับตามขา
function bind(b, from, pick) {
  for (let i = from; i < b.b.length; i++) {
    const x = b.p[i * 3], y = b.p[i * 3 + 1], z = b.p[i * 3 + 2], k = pick(x, y, z); b.b[i] = k;
    if (k < 9) { b.p[i * 3 + 1] = y - (k ? .10 : 0); continue; }
    const s = k < 12 ? -1 : 1, nx = s * .27, nz = .963, into = (a, X, Y, Z) => { a[i * 3] = -nz * X + nx * Z; a[i * 3 + 1] = -Y; a[i * 3 + 2] = nx * X + nz * Z; };
    into(b.p, x - s * .115, y + .02, z); into(b.n, b.n[i * 3], b.n[i * 3 + 1], b.n[i * 3 + 2]); into(b.s, b.s[i * 3], b.s[i * 3 + 1], b.s[i * 3 + 2]);
  }
}
const eyes = (b, lid, tilt = .38) => { for (const s of [-1, 1]) {
  b.add(orb, '#ffffff', { bone: 2, at: [s * .083, .222, .196], scale: [.046, .052, .022], rot: [0, s * .35, 0] });
  b.add(orb, '#1b1626', { bone: 2, at: [s * .076, .218, .212], scale: [.023, .036, .014], rot: [0, s * .35, 0] });
  b.add(new T.BoxGeometry(.092, .024, .02), lid, { bone: 2, at: [s * .083, .280, .212], rot: [0, s * .35, s * tilt] });
} };
const arc = (a, r, y, push = 0) => [Math.sin(a) * r, y, Math.cos(a) * r + push];
const lerp = (a, b, u) => a + (b - a) * u;

const OUTFIT = {
  // อัศวิน: หมวกเกราะปากแหลม พู่ยาว ไหล่ซ้ายใหญ่ข้างเดียว (ไหล่ขวาว่างไว้แบกลำโพง)
  1(item) {
    const blue = '#2f5cf0', deep = '#1c3bb0', steel = '#dfe7f5', gray = '#a9b6d3', dark = '#262b45', b = new Build();
    limbs(b, { sleeve: dark, shoulder: blue, fore: steel, elbow: blue, thigh: dark, shin: steel, knee: blue, fist: steel, fist2: gray, cuff: blue, shoe: steel, sole: dark, shoe2: blue, ...(item === 'glove' ? GLOVE : SKINS[item]?.limbs) }); gear(b, item);
    b.add(orb, dark, { scale: [.205, .17, .17] }).add(tube, steel, { at: [0, .085, 0], scale: [.212, .06, .178] });
    b.add(torso([[.001, 0], [.18, .0], [.215, .10], [.275, .24], [.265, .33], [.17, .41], [.001, .43]]), blue, { bone: 1, scale: [1, 1, .78] });
    b.add(hoop(.165, .038), steel, { bone: 1, at: [0, .41, 0], scale: [1, 1, .9] });
    // สันอกและตราเพชร
    b.add(new T.OctahedronGeometry(1), steel, { bone: 1, at: [0, .235, .212], rot: [.05, 0, 0], scale: [.078, .115, .03] }).add(new T.OctahedronGeometry(1), steel, { bone: 1, at: [0, .24, -.212], scale: [.085, .125, .03] });
    // แผ่นเกราะต้นขา ขยับตามขา
    for (const s of [-1, 1]) for (const [r, y0, y1, c] of [[.150, .12, .27, deep], [.165, .0, .16, blue]]) sheet(b, (u, v) => { const a = (u - .5) * 2.9 + s * .62; return [-Math.sin(a) * (r + v * .02), lerp(y0, y1, v), Math.cos(a) * (r + v * .02)]; }, [8, 3], c, dark, { bone: s < 0 ? 9 : 12, th: .014 });
    // ไหล่
    for (const [x, y, rx, ry, c, rz] of [[.395, .225, .140, .10, deep, -.80], [.375, .305, .175, .125, blue, -.62], [.340, .385, .200, .145, blue, -.45]]) { b.add(orb, c, { bone: 1, at: [x, y, 0], rot: [0, 0, rz], scale: [rx, ry, rx] }); b.add(hoop(rx * .985, .017), steel, { bone: 1, at: [x, y - .012, 0], rot: [0, 0, rz] }); }
    // หมวกเกราะ
    b.add(new T.LatheGeometry([[.001, .0], [.175, .005], [.225, .07], [.246, .20], [.236, .33], [.17, .44], [.08, .485], [.001, .495]].map(p => new T.Vector2(...p)), 18), steel, { bone: 2, scale: [1, 1, 1] });
    b.add(new T.CylinderGeometry(.253, .253, .062, 20, 1, false, -1.2, 2.4), '#15182b', { bone: 2, at: [0, .238, .004] });
    for (const s of [-1, 1]) b.add(pip, '#ffffff', { bone: 2, at: [s * .082, .238, .236], rot: [0, s * .34, s * .22], scale: [.040, .019, .02] });
    // กระบังหน้าแยกซ้ายขวา สันกลางจึงคม
    const vis = (s, u, v) => arc(s * u * 1.38, .254 - .030 * v * v, .214 - v * .185 + (1 - u) * .004, (1 - u) ** 1.25 * (.165 - .075 * v)), brow = (s, u, v) => arc(s * u * 1.38, .232 + .028 * v, .375 - v * .108 - (1 - u) * .012, (1 - u) * (.01 + .055 * v));
    for (const s of [-1, 1]) {
      sheet(b, (u, v) => vis(s, s > 0 ? u : 1 - u, v), [6, 4], steel, dark, { bone: 2, th: .012 }); sheet(b, (u, v) => brow(s, s > 0 ? u : 1 - u, v), [6, 2], blue, dark, { bone: 2, th: .012 });
      for (const [u, v] of [[.20, .42], [.34, .42], [.48, .42]]) { const p = vis(s, u, v); b.add(new T.BoxGeometry(.017, .072, .016), dark, { bone: 2, at: [p[0] + s * .007, p[1], p[2] + .005], rot: [0, s * .95, 0] }); }
    }
    for (const s of [-1, 1]) { b.add(tube, blue, { bone: 2, at: [s * .243, .245, -.02], rot: [0, 0, Math.PI / 2], scale: [.05, .035, .05] }); }
    // พู่
    b.add(sweep([[0, .42, .15], [0, .52, .02], [0, .47, -.15]], [[.022, .03], [.03, .04], [.022, .03]], { seg: 6, n: 6 }), blue, { bone: 2 });
    for (const [x, l, y, w] of [[0, .50, .06, .085], [.05, .36, -.03, .06], [-.05, .40, .0, .06], [0, .34, -.10, .07]]) b.add(sweep([[0, .48, .03], [x * .6, .63 + y, -.05], [x, .66 + y, -.05 - l * .45], [x * 1.4, .50 + y, -.05 - l * .85], [x * 1.2, .34 + y, -.07 - l]], [[.03, .03], [w * .75, .06], [w, .075], [w * .75, .055], [.004, .004]], { seg: 10, n: 7 }), y < -.02 ? deep : blue, { bone: 2 });
    return b.done();
  },
  // จอมเวท: หมวกปีกกว้างปลายพับ ผ้าคลุม ชุดบาน
  2(item) {
    const green = '#1f9d4d', deep = '#0f6b3a', cream = '#fff3d8', skin = '#ffc79a', hair = '#7a3420', dark = '#23323a', boot = '#5a2f2a', gold = '#ffc21f', lime = '#c9e265', b = new Build();
    limbs(b, { sleeve: green, shoulder: green, fore: skin, elbow: green, thigh: dark, shin: cream, knee: cream, fist: cream, fist2: '#ffe2c0', cuff: deep, shoe: boot, sole: cream, shoe2: boot, ...(item === 'glove' ? GLOVE : SKINS[item]?.limbs) }); gear(b, item);
    b.add(orb, dark, { scale: [.19, .16, .16] });
    b.add(torso([[.001, 0], [.165, .0], [.180, .10], [.215, .24], [.205, .33], [.14, .40], [.001, .43]]), green, { bone: 1, scale: [1, 1, .76] });
    b.add(tube, boot, { at: [0, .085, 0], scale: [.188, .055, .155] }).add(new T.BoxGeometry(.08, .075, .03), gold, { at: [0, .085, .155] });
    for (const s of [-1, 1]) {
      const a = s < 0 ? 3 : 6, l = s < 0 ? 9 : 12;
      for (const y of [.06, .15]) b.add(tube, green, { bone: l + 1, at: [0, y, 0], scale: [.1, .042, .1] });
      b.add(spike, boot, { bone: l + 2, at: [0, .055, .285], rot: [1.05, 0, 0], scale: [.062, .15, .055] });
      b.add(new T.LatheGeometry([[.001, -.02], [.07, -.02], [.095, .06], [.150, .175], [.135, .185], [.001, .15]].map(p => new T.Vector2(...p)), 14), green, { bone: a + 1 }).add(hoop(.146, .016, 14), cream, { bone: a + 1, at: [0, .178, 0] });
    }
    const leg = (x, y) => y > .03 ? 0 : x > .035 ? 12 : x < -.035 ? 9 : 0;
    // ชุดบานผ่าหน้า
    sheet(b, (u, v) => { const a = lerp(.16 + v * .16, 6.123 - v * .16, u), r = lerp(.175, .30, v ** .8); return [Math.sin(a) * r, .10 - v * .37 - (v > .9 ? .02 * Math.cos(u * 44) : 0), Math.cos(a) * r * .9]; }, [22, 5], green, deep, { pick: leg });
    // ผ้าคลุม
    const cape = (u, v, k = 0) => { const a = lerp(1.25, 5.033, u), r = lerp(.17, .44, v ** .85) + Math.cos(u * 25) * .018 * v + k; return [Math.sin(a) * r * 1.12, .535 - v * .74 - (v > .9 ? .05 * Math.abs(Math.sin(u * 12.57)) : 0), Math.cos(a) * r - .015 - v * .07]; }, on = (x, y) => y > .16 ? 1 : 0;
    sheet(b, cape, [18, 7], deep, lime, { pick: on, th: .014 }); sheet(b, (u, v) => cape(u, .84 + v * .165, .012), [18, 2], lime, lime, { pick: on });
    for (const [x, y] of [[.046, .165], [.125, .046]]) b.add(new T.OctahedronGeometry(1), lime, { bone: 1, at: [0, .19, -.325], rot: [.43, 0, 0], scale: [x, y, .034] });
    b.add(hoop(.155, .036), cream, { bone: 1, at: [0, .425, 0], scale: [1, 1, .9] }).add(new T.OctahedronGeometry(1), gold, { bone: 1, at: [0, .385, .165], scale: [.05, .05, .03] });
    // หัว
    b.add(ball, skin, { bone: 2, at: [0, .24, .005], scale: [.222, .235, .218] }).add(orb, hair, { bone: 2, at: [0, .22, -.055], scale: [.245, .20, .205] });
    for (const s of [-1, 1]) { b.add(sweep([[s * .18, .33, .05], [s * .25, .24, .05], [s * .255, .10, .02], [s * .32, -.02, .0]], [[.05, .05], [.07, .075], [.075, .08], [.006, .006]], { seg: 8, n: 7, up: [0, 0, 1] }), hair, { bone: 2 }); b.add(spike, hair, { bone: 2, at: [s * .10, .315, .185], rot: [2.6, 0, s * -.5], scale: [.07, .13, .04] }); }
    eyes(b, hair, .15);
    b.add(pip, '#f0a878', { bone: 2, at: [0, .180, .224], scale: [.02, .017, .018] }).add(new T.BoxGeometry(.06, .013, .014), '#7a2c35', { bone: 2, at: [.01, .125, .200], rot: [0, .05, .16] });
    // หมวก
    const H = { bone: 2, at: [0, .335, -.01], rot: [-.16, 0, item === 'amp' ? -.16 : -.10] };
    // พับปีกหมวกหลบของ: ลำโพงอยู่ไหล่ขวา นวมยกบังหน้า
    const fold = { amp: a => -Math.sin(a), glove: a => Math.cos(a), cam: a => Math.cos(a) }[SKINS[item]?.of || item] || (() => 0);
    sheet(b, (u, v) => { const a = u * 6.2832, k = Math.max(0, fold(a)) ** 2 * v, r = lerp(.15, .45, v) * (1 - k * .38); return [Math.sin(a) * r, .02 + Math.sin(a * 2 + .6) * .035 * v * v - v * v * .035 + k * v * .27, Math.cos(a) * r]; }, [26, 4], green, deep, { ...H, th: .02 });
    b.add(sweep([[0, .0, 0], [0, .14, -.01], [0, .30, -.035], [.01, .45, -.10], [.05, .53, -.23], [.08, .47, -.36]], [[.245, .24], [.215, .21], [.155, .15], [.105, .10], [.065, .062], [.008, .008]], { seg: 14, n: 14, up: [0, 0, 1] }), green, H);
    b.add(tube, cream, { ...H, at: [0, .372, -.013], scale: [.243, .095, .24] });
    b.add(new T.CylinderGeometry(.055, .055, .03, 5), gold, { bone: 2, at: [-.03, .425, .242], rot: [Math.PI / 2 - .16, 0, 0] });
    return b.done();
  },
  // จิ้งจอก: หูตั้ง หน้ากากขาว ผ้าพันคอยาวสองหาง
  3(item) {
    const coat = '#3b4263', deep = '#262a42', white = '#f4f6fb', red = '#e3243b', b = new Build();
    limbs(b, { sleeve: coat, shoulder: coat, fore: white, elbow: deep, thigh: coat, shin: white, knee: coat, fist: white, fist2: '#cfd6e6', cuff: deep, shoe: deep, sole: white, shoe2: deep, ...(item === 'glove' ? GLOVE : SKINS[item]?.limbs) }); gear(b, item);
    b.add(orb, coat, { scale: [.21, .175, .175] }).add(tube, white, { at: [0, .085, 0], scale: [.196, .07, .162] });
    b.add(torso([[.001, 0], [.165, .0], [.185, .10], [.232, .24], [.225, .33], [.145, .40], [.001, .43]]), coat, { bone: 1, scale: [1, 1, .74] });
    for (const s of [-1, 1]) {
      const a = s < 0 ? 3 : 6, l = s < 0 ? 9 : 12;
      b.add(new T.LatheGeometry([[.001, .0], [.12, .02], [.150, .20], [.165, .33], [.13, .41], [.001, .42]].map(p => new T.Vector2(...p)), 14), coat, { bone: l });
      for (const y of [.10, .17]) b.add(tube, deep, { bone: l + 1, at: [0, y, 0], scale: [.096, .018, .096] });
      for (const y of [.09, .15]) b.add(tube, deep, { bone: a + 1, at: [0, y, 0], scale: [.074, .014, .074] });
      sheet(b, (u, v) => [s * lerp(.15, -.05, v) + (u - .5) * .07, lerp(.39, .07, v), .125 + Math.sin(v * 2.6) * .055], [2, 6], s > 0 ? white : deep, deep, { bone: 1, th: .016 });
    }
    // ฮู้ดและหู
    b.add(ball, coat, { bone: 2, at: [0, .25, -.015], scale: [.255, .255, .245] }).add(spike, coat, { bone: 2, at: [0, .27, -.24], rot: [-1.9, 0, 0], scale: [.15, .2, .15] });
    for (const s of [-1, 1]) {
      b.add(sweep([[s * .125, .40, -.02], [s * .165, .54, -.03], [s * .205, .68, -.05], [s * .235, .80, -.09]], [[.115, .07], [.10, .055], [.06, .035], [.004, .004]], { seg: 7, n: 8, up: [0, 0, 1] }), coat, { bone: 2 });
      b.add(sweep([[s * .135, .44, .03], [s * .165, .54, .025], [s * .195, .65, -.01]], [[.06, .02], [.055, .02], [.004, .004]], { seg: 4, n: 6, up: [0, 0, 1] }), white, { bone: 2 });
    }
    // หน้ากาก
    sheet(b, (u, v) => { const a = (u - .5) * 2.1, w = 1 - Math.abs(u - .5) * 2; return arc(a, .258 - .03 * v * v, lerp(.40 - (1 - w) * .02 - w * .05, .10 - w * .06, v), w * .05 * v); }, [10, 6], white, deep, { bone: 2, th: .014 });
    b.add(orb, white, { bone: 2, at: [0, .135, .285], rot: [.18, 0, 0], scale: [.075, .058, .115] }).add(pip, '#15182b', { bone: 2, at: [0, .158, .392], scale: [.03, .024, .024] });
    for (const s of [-1, 1]) {
      b.add(orb, '#15182b', { bone: 2, at: [s * .100, .240, .252], rot: [0, s * .4, s * .55], scale: [.068, .024, .022] }).add(pip, '#ffffff', { bone: 2, at: [s * .092, .238, .272], rot: [0, s * .4, s * .5], scale: [.018, .014, .012] });
      b.add(spike, red, { bone: 2, at: [s * .150, .160, .218], rot: [0, s * .6, s * -1.15], scale: [.026, .13, .016] });
    }
    b.add(new T.OctahedronGeometry(1), red, { bone: 2, at: [0, .318, .262], scale: [.03, .052, .015] });
    // ผ้าพันคอ
    b.add(hoop(.175, .062, 16), white, { bone: 1, at: [0, .425, .01], rot: [.12, 0, 0], scale: [1, 1, .95] });
    b.add(orb, white, { bone: 1, at: [0, .43, -.19], scale: [.065, .06, .05] });
    b.add(sweep([[0, .43, -.18], [-.05, .50, -.36], [-.08, .43, -.58], [-.16, .50, -.84], [-.24, .64, -1.08]], [[.035, .03], [.08, .022], [.105, .022], [.125, .022], [.01, .006]], { seg: 14, n: 8, up: [.88, .47, 0] }), white, { bone: 1 });
    b.add(sweep([[0, .42, -.18], [.07, .37, -.34], [.11, .24, -.52], [.20, .26, -.74], [.30, .38, -.92]], [[.03, .03], [.07, .022], [.09, .022], [.10, .022], [.01, .006]], { seg: 12, n: 8, up: [.88, .47, 0] }), '#cfd6e6', { bone: 1 });
    return b.done();
  },
  // จอมโจร: หมวกทรงสูงเอียง หน้ากากยิ้ม ผ้าคลุมหางนกนางแอ่น  ผู้เล่นเลือกไม่ได้
  4(item) {
    const plum = '#3a1552', deep = '#1f0c31', gold = '#ffc93c', white = '#fff6e6', wine = '#c2185b', b = new Build();
    limbs(b, { sleeve: plum, shoulder: deep, fore: plum, elbow: plum, thigh: deep, shin: deep, knee: deep, fist: white, fist2: '#e5d8ef', cuff: white, shoe: deep, sole: gold, shoe2: deep, ...(item === 'glove' ? GLOVE : SKINS[item]?.limbs) }); gear(b, item);
    b.add(orb, deep, { scale: [.185, .16, .155] }).add(tube, gold, { at: [0, .085, 0], scale: [.182, .035, .150] });
    b.add(torso([[.001, 0], [.155, .0], [.172, .10], [.235, .25], [.232, .34], [.145, .40], [.001, .43]]), plum, { bone: 1, scale: [1, 1, .74] });
    // เสื้อกั๊ก กระดุมทอง และผ้าผูกคอ
    b.add(orb, wine, { bone: 1, at: [0, .20, .115], rot: [-.12, 0, 0], scale: [.085, .20, .085] });
    for (const y of [.09, .17, .25]) b.add(pip, gold, { bone: 1, at: [0, y, .188 + y * .06], scale: [.017, .017, .014] });
    for (const s of [-1, 1]) b.add(spike, white, { bone: 1, at: [s * .055, .355, .185], rot: [0, 0, s * 1.75], scale: [.045, .11, .03] });
    b.add(new T.OctahedronGeometry(1), gold, { bone: 1, at: [0, .36, .205], scale: [.032, .04, .022] });
    // ผ้าคลุมแฉกสองหาง ข้างในสีไวน์
    const on = (x, y) => y > .02 ? 1 : 0, cape = (u, v, k = 0) => { const a = lerp(1.12, 5.163, u), r = lerp(.165, .54, v ** .9) + Math.cos(u * 31) * .02 * v + k, tail = Math.abs(Math.sin(u * 6.2832)) ** .6; return [Math.sin(a) * r * 1.05, .55 - v * (.50 + .44 * tail), Math.cos(a) * r - .02 - v * v * .12]; };
    sheet(b, cape, [24, 8], deep, wine, { pick: on, th: .014 }); sheet(b, (u, v) => cape(u, .90 + v * .11, .012), [24, 2], gold, gold, { pick: on });
    for (const s of [-1, 1]) sheet(b, (u, v) => { const a = s * lerp(.55, 2.6, u), r = .175 + v * .10; return [Math.sin(a) * r, .40 + v * .20 * Math.sin(u * 2.6 + .3), Math.cos(a) * r - .01]; }, [9, 3], deep, wine, { bone: 1, th: .012 });
    // หัว หน้ากากขาวยิ้มกว้าง ตาทองเป็นรอยผ่า
    b.add(orb, deep, { bone: 2, at: [0, .25, -.02], scale: [.232, .235, .222] });
    sheet(b, (u, v) => { const a = (u - .5) * 2.25, w = 1 - Math.abs(u - .5) * 2; return arc(a, .246 - .022 * v * v, lerp(.385, .055 - w * .055, v), w * .035 * v); }, [12, 7], white, deep, { bone: 2, th: .014 });
    for (const s of [-1, 1]) { b.add(orb, '#1f0c31', { bone: 2, at: [s * .096, .255, .238], rot: [0, s * .4, s * .42], scale: [.066, .034, .022] }).add(pip, gold, { bone: 2, at: [s * .092, .254, .256], rot: [0, s * .4, s * .42], scale: [.036, .013, .014] }); b.add(spike, wine, { bone: 2, at: [s * .098, .185, .238], rot: [0, s * .4, Math.PI], scale: [.016, .07, .01] }); }
    b.add(sweep([[-.115, .155, .225], [-.06, .108, .258], [0, .094, .268], [.06, .108, .258], [.115, .155, .225]], [[.004, .004], [.017, .01], [.022, .012], [.017, .01], [.004, .004]], { seg: 12, n: 6 }), wine, { bone: 2 });
    // หมวกทรงสูงเอียง ปีกโค้ง โบทอง และขนนก
    const H = { bone: 2, at: [.03, .385, -.02], rot: [-.14, 0, -.20] }, rim = item === 'amp' ? .30 : .345;
    sheet(b, (u, v) => { const a = u * 6.2832, r = lerp(.15, rim, v); return [Math.sin(a) * r, .01 + v * v * .07 * Math.abs(Math.sin(a)) - v * .015, Math.cos(a) * r]; }, [24, 3], deep, plum, { ...H, th: .014 });
    b.add(new T.LatheGeometry([[.001, .0], [.205, .0], [.195, .10], [.212, .30], [.232, .38], [.215, .40], [.001, .395]].map(p => new T.Vector2(...p)), 18), deep, H);
    b.add(tube, gold, { ...H, at: [.042, .445, -.028], scale: [.208, .062, .208] });
    b.add(sweep([[.20, .44, .0], [.31, .56, -.06], [.36, .72, -.15], [.32, .84, -.27]], [[.012, .012], [.055, .012], [.065, .012], [.004, .004]], { seg: 10, n: 6, up: [.6, 0, .8] }), wine, { bone: 2 });
    return b.done();
  },
};

export function dummyGeometry(item, y = '#ffb81c') {
  if (LOOK) return rivalNew(item, y, kit(item), worn(item));
  const k = '#2b2a33', w = '#fff3d6', b = new Build();
  limbs(b, { sleeve: y, shoulder: k, fore: y, elbow: k, thigh: y, shin: y, knee: k, fist: y, fist2: y, cuff: k, shoe: k, sole: w, shoe2: y, ...(item === 'glove' ? GLOVE : SKINS[item]?.limbs) }); gear(b, item);
  b.add(ball, k, { scale: [.20, .16, .17] });
  b.add(tube, k, { bone: 1, at: [0, .02, 0], scale: [.12, .12, .11] });
  b.add(torso([[.001, .03], [.165, .04], [.215, .14], [.255, .26], [.235, .35], [.13, .42], [.001, .43]]), y, { bone: 1, scale: [1, 1, .78] });
  b.add(tube, k, { bone: 1, at: [0, .45, 0], scale: [.075, .10, .075] });
  // เป้ากลางอก
  [[.125, w], [.09, '#e3243b'], [.052, w]].forEach(([r, c], i) => b.add(tube, c, { bone: 1, at: [0, .225, .178 + i * .009], rot: [Math.PI / 2, 0, 0], scale: [r, .022, r] }));
  b.add(ball, y, { bone: 2, at: [0, .24, 0], scale: [.215, .24, .215] });
  b.add(tube, k, { bone: 2, at: [0, .24, 0], scale: [.219, .035, .219] });
  // เครื่องหมายหุ่นทดสอบการชนที่ขมับสองข้างและหน้า
  const mark = (at, ry, r) => { for (let q = 0; q < 4; q++) b.add(new T.CylinderGeometry(r, r, .03, 8, 1, false, q * Math.PI / 2, Math.PI / 2), q % 2 ? k : w, { bone: 2, at, rot: [Math.PI / 2, ry, 0] }); };
  mark([0, .27, .205], 0, .088);
  for (const s of [-1, 1]) b.add(tube, k, { bone: 2, at: [s * .205, .24, 0], rot: [0, 0, Math.PI / 2], scale: [.075, .05, .075] });
  b.add(ball, k, { bone: 2, at: [0, .485, 0], scale: [.05, .035, .05] });
  return b.done();
}

/* ---------- วัสดุ ---------- */
const VERT = `
attribute float bone; attribute vec3 color; attribute vec3 sn;
uniform mat4 B[${BONES}]; uniform float uOut; uniform vec2 uRes;
varying vec3 vN, vC, vW; ${LOOK ? VERT_NEW.head : ''}
void main(){
  int i = int(bone + .5);
  mat4 m = B[i];
  vec4 w = m * vec4(position, 1.);
  // ร่มยืดหดไม่เท่ากันทุกแกน ต้องแก้ทิศผิวให้ถูกก่อนลงแสง
  vec3 s2 = vec3(dot(m[0].xyz, m[0].xyz), dot(m[1].xyz, m[1].xyz), dot(m[2].xyz, m[2].xyz)) + 1e-6;
  ${LOOK ? VERT_NEW.move : ''}
  vN = normalize(mat3(m) * (normal / s2)); vC = color; vW = w.xyz;
  #ifdef SHADOW
    w.xyz -= ${LIGHT} * (max(w.y, 0.) / ${LIGHT}.y); w.y = .02;
  #endif
  gl_Position = projectionMatrix * viewMatrix * w;
  #ifdef OUTLINE
    vec3 n = normalize(mat3(m) * (sn / s2) + 1e-6);
    vec2 d = (projectionMatrix * viewMatrix * vec4(n, 0.)).xy;
    // ความหนาคงที่บนจอ แต่บางลงเมื่ออยู่ไกล
    gl_Position.xy += normalize(d + 1e-5) * uOut / uRes * 2. * min(gl_Position.w, 7.5)${LOOK ? ' * ' + LINE_NEW(LIGHT) : ''};
  #endif
}`;
const FRAG = `
precision highp float;
uniform float uFlash, uInk, uGhost, uFade, uTime; uniform vec2 uRes; uniform vec3 uFlashC, uGlow; varying vec3 vN, vC, vW;
${SHADE}${LOOK ? FRAG_NEW : ''}
float cell(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main(){
  #ifndef SHADOW
  if (uGhost > .5) { // ภาพถ่ายที่ค้างอยู่: เม็ดสกรีนเขียวดำ ใกล้หมดเวลาจะขาดเป็นริ้ว
    vec2 g = gl_FragCoord.xy / uRes.y * 150.; if (cell(vec2(floor(g.y * .5), floor(uTime * 12.))) > uFade * 1.6 + .02) discard;
    #ifdef OUTLINE
      gl_FragColor = vec4(uGhost > 1.5 ? vec3(1., 1., .96) : abs(uInk) > .5 ? vec3(step(0., uInk)) : vec3(.78, 1., .30), 1.); return;
    #endif
    if (uGhost < 1.5 && abs(uInk) < .5) { vec3 n = normalize(vN); float l = dot(n, ${LIGHT}) * .5 + .5; vec2 q = mat2(.8, .6, -.6, .8) * g; float dot_ = length(fract(q) - .5), k = step(dot_, l * .62), lum = dot(vC, vec3(.3, .59, .11)); gl_FragColor = vec4(mix(vec3(.02, .20, .13), mix(vec3(.05, .62, .32), vec3(.72, 1., .42), step(.62, lum * .5 + l * .55)), k), 1.); return; }
  }
  #endif
  #ifdef SHADOW
    if (abs(uInk) > .5) discard;
    gl_FragColor = vec4(.30, .13, .27, .42); return;
  #endif
  #ifdef OUTLINE
    gl_FragColor = vec4(uInk > .5 ? vec3(1.) : uInk < -.5 ? vec3(0.) : ${LOOK ? 'mix(vec3(.10, .06, .15), vC * vec3(.34, .22, .36), .62)' : 'vec3(.11, .07, .14)'}, 1.); return;
  #endif
  vec3 N = normalize(vN), V = normalize(cameraPosition - vW);
  float d = dot(N, ${LIGHT}), rim = 1. - max(dot(N, V), 0.);
  if (abs(uInk) > .5) { ${LOOK ? 'vec3 k_ = inkBody(vC, d, rim); if (vF.w > .5 && vF.w < 1.5) k_ = abs(k_ - step(dot(face(vC, 1.), vec3(.3, .59, .11)), .34)); gl_FragColor = vec4(k_, 1.); return;' : 'gl_FragColor = vec4(inkBody(vC, d, rim), 1.); return;'} }
  vec3 c = ${LOOK ? 'paint(vC, N, V, d, rim)' : 'toon(vC, d, rim, vW.y)'};
  c = mix(c, uFlashC, uFlash) + uGlow * smoothstep(.35, 1., rim);
  gl_FragColor = vec4(c, 1.);
}`;

/* ---------- ตัวละคร ---------- */
const X = new T.Vector3(1, 0, 0), v1 = new T.Vector3(), v2 = new T.Vector3(), v3 = new T.Vector3(), pole = new T.Vector3(), mid = new T.Vector3();
const e = new T.Euler(), q = new T.Quaternion(), q2 = new T.Quaternion(), one = new T.Vector3(1, 1, 1);
const bx = new T.Vector3(), by = new T.Vector3(), bz = new T.Vector3();
const damp = (k, dt) => 1 - Math.exp(-k * dt);

export class Actor {
  constructor(scene, geo) {
    this.m = Array.from({ length: BONES }, () => new T.Matrix4());
    this.root = new T.Matrix4(); this.hip = new T.Matrix4(); this.chest = new T.Matrix4(); this.head = new T.Matrix4();
    this.pose = new Float32Array(N); this.from = new Float32Array(N); this.scratch = new Float32Array(N);
    this.u = { B: { value: this.m }, uFlash: { value: 0 }, uFlashC: { value: new T.Color('#ffffff') }, uGlow: { value: new T.Color(0, 0, 0) }, uGhost: { value: 0 }, uFade: { value: 1 }, ...shared };
    if (LOOK) { this.u.uE = { value: [new T.Vector4(), new T.Vector4(), new T.Vector4()] }; this.u.uSway = { value: new T.Vector3() }; this.swayV = new T.Vector3(); this.was = new T.Vector3(); this.eye = null; this.gaze = 0; express(this.u.uE.value, 'calm', 0, .2); }
    this.kind = this.skin = ''; this.box = null; this.thump = 0; this.serial = -1; this.wob = new T.Vector2(); this.wobV = new T.Vector2(); this.shake = 0; this.flash = 0; this.squash = 0;
    const mat = (defines, o = {}) => new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: this.u, defines, ...o });
    const S = { stencilWrite: true, stencilRef: 0, stencilFunc: T.EqualStencilFunc, stencilZPass: T.IncrementStencilOp };
    this.parts = [
      new T.Mesh(geo, mat({ SHADOW: 1 }, { transparent: true, depthWrite: false, ...S })),
      new T.Mesh(geo, mat({ OUTLINE: 1 }, { side: T.BackSide })),
      new T.Mesh(geo, mat({})),
    ];
    this.parts[0].renderOrder = 2;
    for (const p of this.parts) { p.frustumCulled = false; scene.add(p); }
    if (LOOK) this.parts[2].onBeforeRender = (g, s, cam) => { (this.eye ||= new T.Vector3()).setFromMatrixPosition(cam.matrixWorld); };
    this.shown = true;
    this.at = new T.Vector3(); this.face = 0;
  }
  // ร่างที่ใช้จริง: ไฟล์ของชิ้นอื่นอาจก๊อปตัวละครมาแค่ kind ถ้าร่างไม่ตรงกับของ ใช้ร่างเดิม
  get dressed() { return this.skin === this.kind || SKINS[this.skin]?.of === this.kind ? this.skin : this.kind; }
  // ร่างที่ไม่ใช่คน: ไฟล์ภาพมี beast(f) คืน { geo(K, f, lod), solve(actor, f, t, time, s) } หรือ null   ถามใหม่ทุกภาพ ย้อนเวลาตอนออนไลน์แล้วจึงถูกเสมอ
  become(f) {
    const B = f.k && SKINS[this.dressed]?.beast?.(f) || null; if (B === this.wild) return;
    this.own ||= this.parts.map(p => p.geometry); this.wild = B; if (!B) { this.parts.forEach((p, i) => { p.geometry = this.own[i]; }); this.own = null; return; }
    const K = kit(this.dressed), g = this.own[0] !== this.own[2] ? light(.01, () => B.geo(K, f, 1)) : B.geo(K, f, 0); for (const p of this.parts) p.geometry = g;
  }
  wear(geo, item, skin = item, shade = geo) { this.wild = this.own = null; this.kind = item; this.odd = skin.endsWith('~'); this.skin = this.odd ? item : skin; // ~ = ของเพี้ยน (odd.view.js)
    for (const p of this.parts) p.geometry = geo; this.parts[0].geometry = shade; }
  show(v, shadow = true) { this.parts[0].visible = v && shadow; this.parts[1].visible = this.parts[2].visible = v; }
  // เห็นตัวเองทะลุของที่บังอยู่ (ตะลุมบอน): ลายเส้นสีเดียว วาดเฉพาะจุดที่มีอย่างอื่นบัง   บิต 128 ของ stencil = จุดที่เห็นตัวเองอยู่แล้ว
  xray(on, color) {
    if (!this.ray) { if (!on) return; const S = { stencilRef: 128, stencilFuncMask: 128, stencilWriteMask: 128 }; this.parts.slice(1).forEach(p => Object.assign(p.material, S, { stencilFunc: T.AlwaysStencilFunc, stencilZPass: T.ReplaceStencilOp }));
      const m = this.ray = new T.Mesh(this.parts[2].geometry, new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: `precision highp float; uniform float uInk; uniform vec2 uRes; uniform vec3 uTint; varying vec3 vN, vC, vW; void main(){ if (abs(uInk) > .5 || abs(vW.y) < .06) discard; if (fract((gl_FragCoord.x + gl_FragCoord.y) / uRes.y * 46.) < .42) discard; gl_FragColor = vec4(uTint, .85); }`, uniforms: { ...this.u, uTint: { value: new T.Color(color) } }, transparent: true, depthWrite: false, depthFunc: T.GreaterDepth, stencilWrite: true, ...S, stencilFunc: T.NotEqualStencilFunc })); m.frustumCulled = false; m.renderOrder = 7; this.parts[0].parent.add(m); }
    this.ray.visible = on; this.ray.geometry = this.parts[0].geometry; this.parts[1].material.stencilWrite = this.parts[2].material.stencilWrite = on; this.parts[1].renderOrder = this.parts[2].renderOrder = on ? 1 : 0; // ต้องวาดทีหลังคนที่มาบัง ไม่งั้นนับว่าเห็นอยู่
  }
  // แรงสะบัดของหัวและตัวหลังโดนตี
  jolt(x, y) { this.wobV.x += x; this.wobV.y += y; }

  update(f, pos, face, t, time, dt) {
    if (f.serial !== this.serial) { this.from.set(this.pose); this.serial = f.serial; }
    this.become(f); const P = this.wild ? this.pose : poseFor(this.pose, f, t, time, this.from, f.item === this.kind ? this.dressed : f.item);
    const s = Math.min(dt, .033); this.dt = s; this.k = f.k; this.time = time;
    this.wobV.x += (-190 * this.wob.x - 13 * this.wobV.x) * s; this.wobV.y += (-190 * this.wob.y - 13 * this.wobV.y) * s;
    this.wob.x += this.wobV.x * s; this.wob.y += this.wobV.y * s;
    this.flash = Math.max(0, this.flash - dt * 9); this.squash *= 1 - damp(14, dt);
    this.u.uFlash.value = this.flash > .45 ? 1 : this.flash > .15 ? .45 : 0;
    if (LOOK) this.alive(f, pos, face, t, time, s);
    this.at.copy(pos); this.face = face + (this.turn || 0);
    if (this.wild) this.wild.solve(this, f, t, time, s); else this.solve(P);
  }
  // หน้าตาใหม่: สีหน้าตามสถานะ หันหน้าหากล้องนิดหนึ่ง ผมกับชายผ้าลู่ตามแรง
  alive(f, pos, face, t, time, s) {
    express(this.u.uE.value, moodOf(f, t, MOVES), time, f.id || 0);
    const w = this.u.uSway.value, v = this.swayV, far = v1.subVectors(pos, this.was); this.was.copy(pos); if (far.lengthSq() > 1 || !s) far.set(0, 0, 0); else far.multiplyScalar(-.055 / s).clampLength(0, .42);
    v.addScaledVector(far.sub(w), 210 * s).multiplyScalar(Math.exp(-11 * s)); w.addScaledVector(v, s).clampLength(0, .5);
    let to = 0; const k = { atk: .7, hurt: .9, stun: .9, win: 0, guard: .7, air: 0, down: 0, fall: 0, spawn: 0, climb: 0, ledge: 0 }[f.st] ?? 1;
    if (this.eye && k) { const P = this.pose, d = Math.atan2(this.eye.x - pos.x, this.eye.z - pos.z) - face - P[4] - P[7] - P[10] - P[29], a = Math.atan2(Math.sin(d), Math.cos(d)); to = Math.sign(a) * Math.min(.85, Math.abs(a) * .62) * k * Math.min(1, Math.max(0, (2.9 - Math.abs(a)) / .7)); }
    this.gaze += (to - this.gaze) * damp(14, s);
    const back = f.st === 'win' && this.eye ? Math.atan2(this.eye.x - pos.x, this.eye.z - pos.z) - face : 0; this.turn = back ? (this.turn || 0) + Math.atan2(Math.sin(back - (this.turn || 0)), Math.cos(back - (this.turn || 0))) * damp(9, s) : 0; // ชนะแล้วหันมาหากล้อง (เฉพาะภาพ)
  }

  rootAt(P, out = this.root) {
    // หมุนทั้งตัวรอบกลางลำตัว (ใช้ตอนลอยและตอนนอน)
    const q0 = q.setFromEuler(e.set(0, this.face, 0)), sq = this.squash;
    out.compose(v1.copy(this.at).add(v2.set(0, .8 + P[31], 0)), q0.multiply(q2.setFromEuler(e.set(P[28], P[29], P[30]))), v3.set(1 + sq * .5, 1 - sq, 1 + sq * .5));
    return out.multiply(new T.Matrix4().makeTranslation(0, -.8, 0));
  }

  solve(P) {
    const R = this.rootAt(P), M = this.m, w = this.wob;
    const rel = (out, parent, x, y, z, rx, ry, rz) => out.compose(v1.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz, 'YXZ')), one).premultiply(parent);
    rel(this.hip, R, P[0], P[1], P[2], P[3], P[4], P[5]);
    rel(this.chest, this.hip, 0, .10, 0, P[6] + w.x * .5, P[7] + w.y * .4, P[8]);
    rel(this.head, this.chest, 0, .42, 0, P[9] + w.x, P[10] + w.y + (this.gaze || 0), P[11] + w.y * .4);
    this.weapon(P, R, M);
    M[0].copy(this.hip); M[1].copy(this.chest); M[2].copy(this.head);
    for (const s of [-1, 1]) {
      const R_ = s < 0, a = R_ ? 3 : 6, l = R_ ? 9 : 12, hi = R_ ? 12 : 15, fi = R_ ? 18 : 21, sc = P[R_ ? 26 : 27];
      const sh = new T.Vector3(s * .255, .30, 0).applyMatrix4(this.chest), hand = new T.Vector3(P[hi], P[hi + 1], P[hi + 2]).applyMatrix4(R);
      pole.set(s * .75, -.85, -.35).transformDirection(this.chest);
      const el = this.limb(sh, hand, UA, FA, pole, M[a], M[a + 1]);
      this.along(M[a + 2], hand, v1.subVectors(hand, el), X.clone().transformDirection(R), sc);
      const hp = new T.Vector3(s * .115, -.02, 0).applyMatrix4(this.hip), foot = new T.Vector3(P[fi], P[fi + 1], P[fi + 2]).applyMatrix4(R);
      pole.set(s * .28, 0, 1).transformDirection(this.hip);
      this.limb(hp, foot, TH, SH, pole, M[l], M[l + 1]);
      M[l + 2].compose(v1.set(P[fi], P[fi + 1], P[fi + 2]), q.setFromEuler(e.set(P[R_ ? 24 : 25], s * .22 + P[4] * .25, 0, 'YXZ')), one).premultiply(R);
    }
    SKINS[this.dressed]?.wrists?.(this, M, T); // ของที่สวมอยู่กับมือทั้งสองข้าง ต้องรอให้รู้ก่อนว่ามืออยู่ไหน
  }
  weapon(P, R, M) {
    const view = SKINS[this.dressed]; if (view) { this.hand(P, R, M, view); return; }
    if (this.kind === 'cam') { this.hold(P, R, M); return; }
    if (this.box) { // ลำโพงอยู่ในสนาม ไม่ได้อยู่ในมือ: หงายดอกขึ้นฟ้า และหมุนตอนลอย
      const b = this.box, c = Math.cos(b.a), s = Math.sin(b.a), k = 1.25, q = 1 + this.thump * .22; v1.set(0, 1, 0); if (b.tilt) v1.set(Math.sin(b.tilt) * s, Math.cos(b.tilt), Math.sin(b.tilt) * c);
      by.copy(v1); bx.set(c, 0, -s); bz.crossVectors(bx, by).normalize(); M[15].makeBasis(bx.clone().multiplyScalar(k * (2 - q)), by.clone().multiplyScalar(k * q), bz.clone().multiplyScalar(k * (2 - q))).setPosition(b.x, b.y - .16, b.z); this.cone(M, k); return; }
    const g = new T.Vector3(P[12], P[13], P[14]).applyMatrix4(R), d = new T.Vector3(P[32], P[33], P[34]).normalize().transformDirection(R), o = Math.max(0, P[35]);
    by.copy(d); bz.crossVectors(X.clone().transformDirection(R), by); if (bz.lengthSq() < .01) bz.set(0, 0, 1).cross(by); bz.normalize(); bx.crossVectors(by, bz);
    M[15].makeBasis(bx, by, bz).setPosition(g); if (this.kind === 'amp') { this.cone(M, 1); this.tip = (this.tip || new T.Vector3()).copy(g).addScaledVector(d, .55); return; }
    const r = .075 + .72 * o, h = .68 - .36 * Math.min(1, o); this.spinA = (this.spinA || 0) + (this.twirl || 0) * this.dt * 60;
    const c = Math.cos(this.spinA), s = Math.sin(this.spinA), ax = bx.clone().multiplyScalar(c).addScaledVector(bz, s), az = bz.clone().multiplyScalar(c).addScaledVector(bx, -s);
    M[16].makeBasis(ax.multiplyScalar(r), by.clone().multiplyScalar(h), az.multiplyScalar(r)).setPosition(v1.copy(g).addScaledVector(d, .94));
    if (this.odd) M[16].makeBasis(ax, by.clone().multiplyScalar(-h), az.negate()).setPosition(v1.copy(g).addScaledVector(d, .94 - h)); // ร่มเพี้ยนพลิกกลับด้าน บานออกเหมือนถ้วย
    this.tip = (this.tip || new T.Vector3()).copy(g).addScaledVector(d, .9);
  }
  // ของรุ่นใหม่: กระดูก 15 อยู่ที่มือขวา แกน y ชี้ตาม W กระดูก 16 ให้ไฟล์ของชิ้นนั้นวางเอง
  hand(P, R, M, view) {
    const g = new T.Vector3(P[12], P[13], P[14]).applyMatrix4(R), d = new T.Vector3(P[32], P[33], P[34]).normalize().transformDirection(R);
    by.copy(d); bz.crossVectors(X.clone().transformDirection(R), by); if (bz.lengthSq() < .01) bz.set(0, 0, 1).cross(by); bz.normalize(); bx.crossVectors(by, bz);
    M[15].makeBasis(bx, by, bz).setPosition(g); M[16].copy(M[15]); this.tip = (this.tip || new T.Vector3()).copy(g).addScaledVector(d, view.reach ?? .72);
    view.weapon?.(this, { T, P, R, M, g, d, bx, by, bz, k: this.k, dt: this.dt });
  }
  hold(P, R, M) {
    const g = new T.Vector3((P[12] + P[15]) / 2, (P[13] + P[16]) / 2, (P[14] + P[17]) / 2), two = Math.hypot(P[12] - P[15], P[13] - P[16], P[14] - P[17]) < .5; if (!two) g.set(P[12] + .12, P[13], P[14]); g.applyMatrix4(R);
    const d = new T.Vector3(P[32], P[33], P[34]).normalize().transformDirection(R), t = 1 + this.thump * .5; by.copy(d); bz.set(0, -1, 0).addScaledVector(by, by.y); if (bz.lengthSq() < .02) bz.set(0, 0, -1).transformDirection(R); bz.normalize(); bx.crossVectors(by, bz);
    M[15].makeBasis(bx, by, bz).setPosition(g.addScaledVector(d, -.03)); M[16].copy(M[15]).multiply(new T.Matrix4().makeTranslation(-.15, .10, -.35)).multiply(new T.Matrix4().makeScale(t, t, t)); this.tip = (this.tip || new T.Vector3()).copy(g).addScaledVector(d, .42);
  }
  // เงาค้างหรือป้ายหลอก: ท่าแข็งค้างไว้ คำนวณครั้งเดียว   kind 2 = แบนเป็นป้ายตั้งหันหากล้อง
  freeze(src, x, z, face, kind, yaw = 0) {
    if (LOOK) { this.gaze = src.gaze; this.u.uE.value.forEach((q, i) => q.copy(src.u.uE.value[i])); }
    this.pose.set(src.pose); this.kind = src.kind; this.skin = src.skin; this.box = null; this.thump = 0; this.wob.set(0, 0); this.squash = 0; this.at.set(x, 0, z); this.face = face; this.u.uGhost.value = kind; this.solve(this.pose);
    if (kind < 2) return; const S = new T.Matrix4().makeRotationY(yaw).multiply(new T.Matrix4().makeScale(1, 1, .10)).multiply(new T.Matrix4().makeRotationY(-yaw)); S.premultiply(new T.Matrix4().makeTranslation(x, 0, z)).multiply(new T.Matrix4().makeTranslation(-x, 0, -z)); for (const m of this.m) m.premultiply(S);
  }
  // ดอกลำโพงเด้งเข้าออกตามจังหวะ
  cone(M, k) { const t = this.thump, w = 1 + t * .35; M[16].copy(M[15]).multiply(new T.Matrix4().makeTranslation(0, .53 + t * .07, 0)).multiply(new T.Matrix4().makeScale(w, 1 + t, w)); }
  // หาข้อกลาง (ศอก/เข่า) จากปลายสองข้าง ถ้าเอื้อมไม่ถึงให้แขนยืด ซึ่งช่วยให้หมัดดูพุ่ง
  limb(a, b, l1, l2, pl, m1, m2) {
    const d = v2.subVectors(b, a), len = Math.max(.001, d.length()), k = Math.max(1, len / (l1 + l2 - .004)), A = l1 * k, B = l2 * k;
    d.divideScalar(len);
    const x = (A * A - B * B + len * len) / (2 * len), h = Math.sqrt(Math.max(0, A * A - x * x));
    const n = v3.copy(pl).addScaledVector(d, -pl.dot(d)).normalize();
    const j = mid.copy(a).addScaledVector(d, x).addScaledVector(n, h).clone();
    this.bone(m1, a, j, l1, n); this.bone(m2, j, b, l2, n); return j;
  }
  bone(m, a, b, l, n) {
    by.subVectors(b, a); const s = by.length() / l; by.normalize();
    bx.crossVectors(by, n).normalize(); bz.crossVectors(bx, by); const w = 1 / Math.sqrt(Math.max(1, s));
    m.makeBasis(bx.multiplyScalar(w), by.multiplyScalar(s), bz.multiplyScalar(w)).setPosition(a);
  }
  along(m, at, dir, side, s) {
    by.copy(dir).normalize(); bz.crossVectors(side, by).normalize(); bx.crossVectors(by, bz);
    m.makeBasis(bx.multiplyScalar(s), by.multiplyScalar(s), bz.multiplyScalar(s)).setPosition(at);
  }
  // ตำแหน่งกำปั้น (หรือปลายร่ม) ย้อนหลัง ใช้วาดเส้นตามหมัดให้โค้งเรียบแม้หมัดเร็วแค่ 2-3 เฟรม
  fistAt(out, move, t, back, id = -1) {
    const kit = MOVES[move].kit, skin = !kit ? SKINS[this.dressed]?.of ? this.dressed : '' : kit === this.kind ? this.dressed : skinOf(kit, id), P = attackPose(this.scratch, move, Math.max(0, t), this.from, skin), k = trailSide(move, skin), h = k === 'L' ? 15 : k === 'F' ? 18 : 12;
    out.set(P[h], P[h + 1], P[h + 2]); if (k === 'W') { v2.set(P[32], P[33], P[34]).normalize(); out.addScaledVector(v2, kit ? SKINS[skin].reach ?? .72 : move[0] === 's' ? .42 : .72); }
    out.applyMatrix4(this.rootAt(P, new T.Matrix4())); if (back) out.add(back); return out;
  }
}
