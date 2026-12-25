// ภาพของธนูรอบโลก (ตัวลอง)   ของในสนามมีแค่นี้: ลูกดาวหนึ่งดวง เส้นเตือนหนึ่งเส้น ดวงตะวันที่ขอบหนึ่งดวง   อ่านจาก f.k ทั้งหมด ไม่จำจากเหตุการณ์
// ลำดับที่ต้องอ่านออก: ลูกออกขอบ -> ตะวันตกดินตรงนั้น -> ตะวันขึ้นที่ขอบตรงข้ามพร้อมเส้นบนพื้น -> ลูกวิ่งตามเส้น
import { WHO } from '../crew.js'; import { FAT, BIG, RUN, V as SPEED } from './bow.js';
const NO = { toArray() {} }, GOLD = '#ffcb3d', CORAL = '#ff5d52', NIGHT = '#1c2f6e', SKY = '#7fdcff', CREAM = '#fff4d9', sat = v => Math.max(0, Math.min(1, v)), rnd = (a, b) => a + Math.random() * (b - a);
/* ---------- ท่าทาง: L = มือซ้ายถือคันธนู  R = มือขวาจับสาย  W = ทางที่ลูกชี้  wo = เอียงคันธนู (เรเดียน) ---------- */
const base = { h: [0, .70, 0], hr: [0, -.80, 0], c: [.06, -.20, 0], n: [0, .95, 0], L: [.18, .98, .50], R: [.05, 1.06, .27], W: [.42, -.42, .80], wo: .55, r: [-.20, .09, -.24], l: [.16, .09, .26] }, P = o => ({ ...base, ...o });
const NOCK = P({ h: [0, .64, -.04], hr: [0, -1.05, 0], c: [.10, -.25, 0], n: [.05, 1.25, 0], L: [.12, 1.12, .66], R: [-.02, 1.16, .34], W: [0, -.12, 1], wo: .35, r: [-.20, .09, -.34], l: [.12, .09, .36] });
const FULL = P({ h: [0, .62, -.10], hr: [0, -1.25, 0], c: [-.04, -.30, 0], n: [0, 1.50, 0], L: [.06, 1.36, .88], R: [-.12, 1.40, -.16], W: [0, 0, 1], wo: .12, r: [-.20, .09, -.44], l: [.10, .09, .42] });
const LOOSE = { ...FULL, h: [0, .64, .02], c: [-.12, -.55, 0], n: [0, 1.75, 0], R: [-.42, 1.42, -.62], L: [.06, 1.34, .92], wo: -.30 };
// ยิงหนี: เงยลูกขึ้นเหนือขอบฟ้า แล้วหันกลับมามองเขาข้ามไหล่
const FULL_A = { ...FULL, h: [0, .58, -.12], c: [-.22, -.30, 0], n: [-.05, -.30, 0], L: [.06, 1.52, .82], R: [-.12, 1.34, -.18], W: [0, .20, 1], wo: -.45 }, LOOSE_A = { ...FULL_A, h: [0, .70, -.02], n: [.05, -1.35, 0], R: [-.34, .98, -.30], L: [.10, 1.60, .78], wo: -.7 };
const LIPS = P({ h: [0, .72, -.02], hr: [0, -.35, 0], c: [-.16, -.1, 0], n: [-.22, .4, 0], R: [.00, 1.50, .24], L: [.52, .98, .16], W: [.6, -.3, .7], wo: .5 });
const H1A = P({ h: [0, .66, -.06], hr: [0, .75, 0], c: [0, .5, 0], n: [0, -1.1, 0], L: [.74, 1.16, -.06], R: [-.20, 1.10, .30], W: [.9, .1, .2], wo: -.2, l: [.24, .09, .1] }), H1B = P({ h: [0, .62, .16], hr: [.08, -.8, 0], c: [.16, -.5, 0], n: [-.1, 1.2, 0], L: [-.22, 1.06, .98], R: [-.46, 1.04, -.24], W: [-.75, 0, .66], wo: .2, l: [.18, .09, .46], r: [-.2, .09, -.36] });
const H2A = { ...H1B, h: [0, .62, .04] }, H2B = P({ h: [0, .64, .16], hr: [.04, .55, 0], c: [.05, .45, 0], n: [0, -.9, 0], L: [.72, 1.24, .74], R: [-.40, 1.06, .20], W: [.85, .1, .5], wo: -.6, l: [.22, .09, .40], r: [-.2, .09, -.40] });
const TWA = P({ h: [0, .60, -.02], hr: [0, -1.0, 0], c: [.1, -.2, 0], n: [0, 1.15, 0], L: [.12, 1.10, .74], R: [-.10, 1.12, -.10], W: [0, 0, 1], wo: 1.35, l: [.12, .09, .42], r: [-.2, .09, -.36] }), TWB = { ...TWA, h: [0, .60, .16], c: [.16, -.45, 0], L: [.10, 1.14, 1.02], R: [-.46, 1.24, -.40] };
const DASH0 = P({ h: [0, .46, -.10], hr: [.5, 0, 0], c: [.45, 0, 0], n: [-.7, 0, 0], L: [.38, .52, .10], R: [-.30, .30, .34], W: [.3, -.2, 1], wo: 1, r: [-.18, .09, -.46], l: [.18, .09, .30] }), DASH = P({ h: [0, .60, .16], hr: [.80, 0, 0], c: [.25, 0, 0], n: [-.85, 0, 0], L: [.44, .98, -.60], R: [-.44, .98, -.60], W: [.2, .1, -1], wo: 1.2, r: [-.14, .34, -.62], l: [.14, .20, .44] });
const KICK = P({ h: [0, .86, .02], hr: [-.42, -1.25, 0], c: [-.10, -.2, 0], n: [.1, 1.35, 0], L: [.34, 1.52, .30], R: [-.44, 1.30, -.52], W: [.3, .8, .5], wo: .4, l: [.02, .92, 1.10], r: [-.12, .62, -.14], lp: -.9, rp: .6 }), SKID = P({ h: [0, .42, -.06], hr: [.2, -.7, 0], c: [.35, 0, 0], n: [-.3, .6, 0], L: [.56, .92, .30], R: [-.36, .16, .30], W: [.6, .2, .7], wo: .8, l: [.34, .09, .56], r: [-.24, .09, -.26] });
const HOLD = P({ h: [0, .58, -.08], hr: [0, -.4, 0], c: [.05, 0, 0], n: [0, .4, 0], L: [.34, 1.36, .50], R: [-.34, 1.34, .46], W: [0, .1, 1], wo: 1.5 }), SHOVE = { ...HOLD, h: [0, .58, .22], c: [.25, 0, 0], L: [.30, 1.20, .92], R: [-.30, 1.18, .88], l: [.18, .09, .50], r: [-.2, .09, -.40] };
const SKYW = { ...FULL, h: [0, .50, -.10], hr: [-.12, -1.2, 0], c: [-.50, -.25, 0], n: [-.55, 1.2, 0], L: [.06, 1.80, .50], R: [-.10, 1.16, -.22], W: [0, .86, .50], wo: .1, r: [-.24, .09, -.46], l: [.14, .09, .46] }, SKYB = { ...SKYW, h: [0, .72, 0], n: [-.30, -.9, 0], R: [-.60, 1.16, -.20], L: [.10, 1.90, .36] };
const poses = {
  rest: base, guard: P({ h: [0, .60, -.06], c: [.16, -.1, 0], L: [.10, 1.20, .54], R: [-.18, 1.10, .40], W: [.25, .1, 1], wo: .15 }),
  adjust(o, f, t, time) { if (f.st === 'win') { const s = Math.sin(t * .1); o.set([-.36, 1.02, .16, .30, 1.86 + s * .03, .16], 12); o.set([.2, .7, .7], 32); o[35] = .3; o[9] = -.35; } },
  side: { bow_1: 'L', bow_2: 'L', bow_3: 'L', bow_g2: 'L', bow_k: 'F' },
  moves: {
    bow_1: [[4, H1A, 'out'], [6, H1B, 'in'], [16, H1B, 'out']], bow_2: [[4, H2A, 'out'], [7, H2B, 'in'], [18, H2B, 'out']], bow_3: [[6, NOCK, 'out'], [10, TWA, 'io'], [12, TWB, 'in'], [24, TWB, 'out']],
    bow_s: [[5, NOCK, 'out'], [11, FULL, 'out'], [16, { ...FULL, R: [-.13, 1.41, -.20] }, 'io'], [18, LOOSE, 'in'], [30, LOOSE, 'out']], bow_a: [[5, NOCK, 'out'], [11, FULL_A, 'out'], [16, FULL_A, 'io'], [18, { ...LOOSE_A, n: FULL_A.n }, 'in'], [23, LOOSE_A, 'out'], [32, LOOSE_A, 'io']],
    bow_w: [[5, LIPS, 'out'], [16, { ...LIPS, h: [0, .75, -.02] }, 'io']], bow_r: [[6, DASH0, 'out'], [9, DASH, 'in'], [36, DASH, 'out'], [44, SKID, 'out'], [56, SKID, 'io']], bow_k: [[2, KICK, 'out'], [36, KICK, 'io'], [42, SKID, 'out'], [54, SKID, 'io']],
    bow_g: [[4, HOLD, 'out'], [20, HOLD, 'io']], bow_g2: [[4, HOLD, 'out'], [6, SHOVE, 'in'], [18, SHOVE, 'out']], bow_u: [[8, NOCK, 'out'], [18, SKYW, 'out'], [31, { ...SKYW, h: [0, .47, -.12] }, 'io'], [33, SKYB, 'in'], [52, SKYB, 'io']],
  },
};
/* ---------- คันธนูโค้งปลายงอนทรงปีก   แกน y = ตามคันธนู  z = ทางที่ลูกชี้   ลูกดาวอยู่กระดูก 16 (จุดเริ่ม = รอยบากหลังลูก แกน y = ทางลูก) ---------- */
const TIP = .70, REST = -.20, bend = y => { const u = Math.abs(y) / TIP; return .05 - .42 * u * u + .30 * Math.pow(u, 6); }; // คันธนูอยู่หน้าหลังแค่ไหนที่ความสูง y
function starGeo(T, r, d) { const s = new T.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, q = i % 2 ? r * .50 : r; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * q, Math.cos(a) * q); } s.closePath(); return new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2); }
function gear(b, { T, ball, cone, tube, sweep, sheet }) {
  const limb = s => Array.from({ length: 9 }, (_, i) => { const y = .06 + i / 8 * (TIP - .06); return [0, s * y, bend(y)]; }), put = (g, c, at, scale, rot = [0, 0, 0], o) => b.add(g, c, { bone: 15, at, scale, rot, ...o });
  for (const s of [-1, 1]) {
    b.add(sweep(limb(s), [[.034, .050], [.034, .046], [.030, .040], [.024, .032], [.014, .020]], { seg: 20, n: 8, up: [1, 0, 0] }), NIGHT, { bone: 15 });
    b.add(sweep(limb(s).slice(2, 8).map(([x, y, z]) => [x, y, z + .034]), [[.010, .008], [.020, .014], [.010, .008]], { seg: 14, n: 6, up: [1, 0, 0] }), GOLD, { bone: 15, line: .5 }); // เส้นทองด้านหน้า
    put(cone, CORAL, [0, s * (TIP + .035), bend(TIP) + .045], [.030, .17, .042], [s > 0 ? .85 : Math.PI - .85, 0, 0]); // ปลายงอนสีรุ่งอรุณ
    for (const [y, l, c] of [[.24, .22, CREAM], [.36, .17, SKY]]) put(cone, c, [0, s * (y + .05), bend(y) + .10], [.018, l, .052], [s > 0 ? .62 : Math.PI - .62, 0, 0]); // ขนปีก
  }
  put(tube, CORAL, [0, 0, .045], [.040, .17, .040]); put(starGeo(T, .105, .05), GOLD, [0, 0, .105], [1, 1, 1], [0, 0, 0]); put(ball, CREAM, [0, 0, .135], [.030, .030, .022], [0, 0, 0], { line: 0 });
  // สาย: ปลายหนึ่งติดคันธนู (15) อีกปลายติดรอยบากลูก (16) จึงงอตามมือที่ดึง
  const pts = [], nor = [], where = []; for (const s of [-1, 1]) { const ring = (k, i) => { const a = i / 3 * Math.PI * 2, r = .0085; return k ? [Math.cos(a) * r, 0, Math.sin(a) * r] : [Math.cos(a) * r, s * TIP, bend(TIP) + Math.sin(a) * r]; }; for (let i = 0; i < 3; i++) for (const [k, j] of s > 0 ? [[0, i], [0, i + 1], [1, i], [1, i], [0, i + 1], [1, i + 1]] : [[0, i], [1, i], [0, i + 1], [1, i], [1, i + 1], [0, i + 1]]) { pts.push(...ring(k, j)); const a = j / 3 * Math.PI * 2; nor.push(Math.cos(a), 0, Math.sin(a)); where.push(k); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pts, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); const o = b.b.length; b.add(g, CREAM, { bone: 15, line: .5 }); where.forEach((k, i) => { if (k) b.b[o + i] = 16; });
  // ลูกดาว "เจ้าแวะ" ตอนอยู่ในมือ
  b.add(tube, CREAM, { bone: 16, at: [0, .42, 0], scale: [.016, .84, .016] }); b.add(starGeo(T, .135, .05), GOLD, { bone: 16, at: [0, .92, 0] }); for (const a of [0, 1, 2]) b.add(cone, CORAL, { bone: 16, at: [Math.sin(a * 2.09) * .035, .11, Math.cos(a * 2.09) * .035], rot: [0, a * 2.09, 0], scale: [.010, .20, .040] });
  // ซองลูกศรกลางหลัง สายสะพาย และปลอกแขน
  b.add(tube, NIGHT, { bone: 1, at: [-.06, .20, -.215], rot: [.10, 0, -.50], scale: [.070, .42, .070] }).add(tube, GOLD, { bone: 1, at: [.045, .385, -.225], rot: [.10, 0, -.50], scale: [.080, .045, .080] }).add(starGeo(T, .062, .03), CORAL, { bone: 1, at: [-.07, .18, -.292], rot: [.1, Math.PI, .5] });
  for (const [x, c] of [[-.012, SKY], [.030, CREAM]]) b.add(cone, c, { bone: 1, at: [.085 + x, .475, -.235 + x], rot: [.10, 0, -.50], scale: [.034, .13, .014] });
  sheet(b, (u, v) => { const a = -2.2 + u * 3.5, r = .196; return [Math.sin(a) * r + (v - .5) * .02, .24 - Math.sin(a) * .15 + (v - .5) * .060, Math.cos(a) * r * .86]; }, [14, 1], CORAL, CORAL, { bone: 1, line: .5 });
}
// วางคันธนูที่มือซ้าย และรอยบากลูกที่มือขวาตอนง้าง
function weapon(a, { T, P, R, M, d, k }) {
  const q = a.archer ||= { v: Array.from({ length: 7 }, () => new T.Vector3()), pull: 0, out: false, mv: '', t: 0, st: 'idle', twang: 0 }, [L, H, up, x, z, n, y] = q.v, mv = q.mv, t = q.t;
  L.set(P[15], P[16], P[17]).applyMatrix4(R); H.set(P[12], P[13], P[14]).applyMatrix4(R); z.copy(d); up.set(0, 1, 0).transformDirection(R); up.addScaledVector(z, -up.dot(z)); if (up.lengthSq() < .02) up.set(0, 0, -1).transformDirection(R).addScaledVector(z, 0); up.normalize(); x.crossVectors(up, z).normalize();
  const c = Math.cos(P[35]), s = Math.sin(P[35]); y.copy(up).multiplyScalar(c).addScaledVector(x, s); x.crossVectors(y, z); M[15].makeBasis(x, y, z).setPosition(L);
  const shot = mv === 'bow_s' || mv === 'bow_a' ? 17 : mv === 'bow_u' ? 32 : 0, held = !q.out && (shot ? t > 2 && t < shot : ['idle', 'walk'].includes(q.st)), draw = held || mv === 'bow_3' && t > 4 && t < 11, was = q.pull; q.pull = draw ? Math.min(1, q.pull + .16) : 0; if (was > .5 && !draw) q.twang = 1; q.twang *= .82;
  n.copy(L).addScaledVector(z, REST + bend(0) + Math.sin(a.time * 90) * q.twang * .05); n.lerp(H, q.pull); const S = held ? Math.min(1, q.pull * 1.6) : .001;
  up.copy(L).addScaledVector(z, .05).sub(n).normalize(); x.set(1, 0, 0).transformDirection(R); x.addScaledVector(up, -x.dot(up)).normalize(); z.crossVectors(x, up); M[16].makeBasis(x.multiplyScalar(S), up.multiplyScalar(S), z.multiplyScalar(S)).setPosition(n);
}
const snd = (V, f) => { if (V.snd.ready()) f(V.snd); }, tag = (V, x, z, t, good, y = 2.2) => V.tag({ x, y, z }, t, good ? 1 : 0);
const chime = (s, k, v = .2, at = 0) => { s.tone(880 * k, 884 * k, .30, v, { at, type: 'sine', dirty: false, wet: .7 }); s.tone(1320 * k, 1326 * k, .24, v * .5, { at: at + .03, type: 'sine', dirty: false, wet: .7 }); }, whoosh = (s, v = .4) => s.noise(700, 2600, .14, v, { q: 1.1, a: .02 });
const GIFTS = ['', 'ซื้อหมวกมาฝาก', 'แวะเล่นหิมะมา', 'แวะทะเลมา'], P3 = (V, x, y, z) => new V.T.Vector3(x, y, z), put = (V, k, p, o) => V.fx.add({ k, ca: NO, cb: NO, p, z: 5, ...o });

export default {
  id: 'bow', colors: [GOLD, NIGHT, CORAL], dark: '#1a2550', portrait: .55, poses, gear, weapon, reach: .5, trail: { width: .22, kind: 0 },
  hidden: f => f.k?.go === 2, // อยู่นอกโลก
  glide: f => f.k?.go === 2 || f.st === 'atk' && f.move === 'bow_k', // กล้องเลื่อนเสมอกันไปรอตรงที่จะโผล่ ไม่พุ่งตามคนที่หายไป
  cel: { a: CREAM, b: CORAL, g: GOLD, trail: CORAL, wide: .4, draw(fx, e, p, d, S, lv) { // ครึ่งตะวันโผล่ตามทางที่โดน หลังคนโดน
    const c = fx.cam.position, back = new p.constructor(p.x - c.x, 0, p.z - c.z).normalize().multiplyScalar(.7); fx.add({ k: 'bow_dawn', ca: NO, cb: NO, p: p.clone().add(back).addScaledVector(d, -S * .10), mode: 'cone', dir: d.clone(), w: S * .72, h: S * .72, life: [0, 0, .26, .34, .46][lv], z: 6, fps: 24 });
  } },
  particles: {
    // ครึ่งตะวันกับแฉก หันไปทาง +x
    bow_dawn: `float r = length(p), an = atan(p.y, p.x), q = abs(fract(an * 1.9099 + .5) - .5) * 2.; float core = r - .40, ray = max(max(abs(r - .70) - .22, (q - .42) * r * .55), -p.x + .02); float d = min(max(core, -p.x), ray) + max(0., t - .4) * .9; a = sm(d - .045); c = mix(vec3(.11, .18, .43), mix(vec3(1., .36, .32), vec3(1., .80, .24), sm(r - .40)), sm(d)); c = mix(c, vec3(1., .96, .85), sm(r - .22));`,
    // แหวนลมตอนปล่อยสาย
    bow_snap: `float r = length(p * vec2(1., 1.)), d = abs(r - .55 - t * .30) - .12 * (1. - t); d = max(d, -(abs(p.y) - .10)); a = sm(d); c = mix(vec3(.11, .18, .43), vec3(1., .96, .85), sm(d + .05));`,
    // โน้ตเพลงผิวปาก
    bow_note: `float d = min(length((p - vec2(-.22, -.46)) * vec2(.85, 1.1)) - .24, max(abs(p.x - .0) - .07, abs(p.y - .06) - .54)); d = min(d, max(abs(p.y - .46 + p.x * .5) - .13, abs(p.x - .22) - .24)); a = sm(d - .09); c = mix(vec3(.11, .18, .43), vec3(1., .80, .24), sm(d));`,
  },
  tick(V, f, a) { const q = a.archer; if (q) { q.out = !!f.k.ar; q.mv = f.st === 'atk' ? f.move : ''; q.t = f.t; q.st = f.st; } },
  move(V, f, a, t) {
    const id = f.move, F = f.face, dx = Math.sin(F), dz = Math.cos(F), at = (d, y) => P3(V, f.x + dx * d, f.y + y, f.z + dz * d), shot = id === 'bow_s' || id === 'bow_a';
    if (shot && t === 4 || id === 'bow_u' && t === 8 || id === 'bow_3' && t === 5) snd(V, s => { s.noise(260, 700, .16, .28, { q: 3, a: .05 }); s.tone(150, 235, .18, .14, { type: 'triangle', dirty: false, a: .04 }); }); // สายลั่นเอี๊ยด
    if (shot && t === 17 || id === 'bow_u' && t === 32 || id === 'bow_3' && t === 11) { snd(V, s => { s.tone(330, 180, .12, .6, { type: 'triangle' }); s.tone(990, 660, .09, .2, { type: 'triangle', dirty: false }); whoosh(s, .5); }); put(V, 'bow_snap', at(.75, id === 'bow_u' ? 1.9 : 1.30), { w: .34, h: .34, w1: .62, h1: .62, life: .18 }); }
    if (id === 'bow_1' && t === 4 || id === 'bow_2' && t === 5) V.snd.swing(1);
    if (id === 'bow_w' && t === 7) { snd(V, s => { s.tone(1500, 2350, .12, .22, { type: 'sine', dirty: false, wet: .5 }); s.tone(2350, 1750, .16, .22, { at: .13, type: 'sine', dirty: false, wet: .5 }); }); put(V, 'bow_note', at(.35, 1.85), { w: .20, h: .20, v: P3(V, dx * .8, 1.2, dz * .8), life: .45 }); }
    if (id === 'bow_r' && t === 7) { V.snd.swing(2); V.fx.dust(f.x, f.z, 6, 4, .24); } if (id === 'bow_r' && t > 7 && t < 34 && t % 5 === 0 && !f.k.go) V.fx.dust(f.x, f.z, 1, 2, .18); if (id === 'bow_k' && t === 2) { V.snd.swing(3); snd(V, s => whoosh(s, .8)); } if (id === 'bow_k' && t === 38) V.fx.dust(f.x, f.z, 6, 3.4, .26);
  },
  ev: {
    away(V, e) { snd(V, s => { s.tone(1250, 300, .30, .20, { type: 'sine', dirty: false, wet: .6 }); chime(s, .75, .20, .16); chime(s, 1, .20, .34); }); put(V, 'bow_dawn', P3(V, e.cx, .10, e.cz), { mode: 'cone', dir: P3(V, 0, 1, 0), w: .75, h: .75, w1: .2, h1: .2, life: .32, keep: 1 }); },
    in(V, e) { snd(V, s => { chime(s, 1.5, .26); whoosh(s, .6); }); }, dawn(V, e) { snd(V, s => { for (let i = 0; i < 4; i++) chime(s, .5 + i * .17, .24, i * .16); }); tag(V, e.x, e.z, 'รุ่งอรุณผิดทิศ', !e.id, 2.5); },
    self(V, e) { if (e.ok) { snd(V, s => s.tone(700, 900, .08, .3, { type: 'triangle', dirty: false })); tag(V, e.cx, e.cz, 'รับลูกตัวเองทัน', !e.to); return; } snd(V, s => { s.tone(520, 150, .16, .6, { type: 'square' }); s.noise(1800, 500, .10, .8, { q: .6 }); }); put(V, 'bow_dawn', P3(V, e.cx, 1.05, e.cz), { mode: 'cone', dir: P3(V, e.dx, 0, e.dz), w: .62, h: .62, life: .30 }); V.shake(.3); if (!e.to) V.buzz(40); tag(V, e.cx, e.cz, 'โดนลูกตัวเอง!', !!e.to, 2.3); },
    end(V, e) { if (e.how === 0 && e.gift) { tag(V, e.x, e.z, GIFTS[e.gift], !e.id, 2.3); snd(V, s => chime(s, 1.25, .14)); } },
    call(V, e) { snd(V, s => chime(s, 1.12, .16, .16)); }, deaf(V, e) { tag(V, e.x, e.z, 'ไม่ได้ยิน~', !!e.id); }, turn(V, e) { snd(V, s => { chime(s, .6, .24); whoosh(s, .5); }); tag(V, e.cx, e.cz, 'อ้อมกลับ!', !e.to); },
    off(V, e) { snd(V, s => { s.tone(900, 180, .34, .3, { type: 'sine', dirty: false, wet: .6 }); chime(s, .75, .2, .2); chime(s, 1, .2, .36); }); put(V, 'bow_dawn', P3(V, e.cx, .2, e.cz), { mode: 'cone', dir: P3(V, 0, 1, 0), w: 1, h: 1, w1: .25, h1: .25, life: .34, keep: 1 }); tag(V, e.cx, e.cz, 'ตกโลก~', !e.id, 1.2); },
    back(V, e) { snd(V, s => chime(s, 1.5, .26)); V.fx.dust(e.x, e.z, 7, 4, .28); V.shake(.2); }, skid(V, e) { V.fx.dust(e.x, e.z, 5, 3, .24); tag(V, e.x, e.z, 'เบรกหัวทิ่ม', !!e.id); },
  },
  photo: { idle: [2.4, {}, [2, 30]], atk: [1.4, { 0: 'atk', 11: 'atk', 26: 'atk' }, [6, 18, 36, 46]], skill: [4, { 0: 'skill' }, [8, 15, 18, 26]], ult: [5, { 0: 'ult' }, [16, 30, 60, 110]] },
  field({ T, add, PLAIN, cam, i }) {
    const own = new T.Color(WHO[i % WHO.length].color), H = 'varying vec2 vU; uniform vec3 uA, uB; ', flat = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, .5), quad = new T.PlaneGeometry(1, 1);
    // เส้นเตือนบนพื้น   กว้างเท่าที่โดนจริง: เท้าอยู่ในเส้น = โดน   uA: ยาวกี่เมตร, เริ่มเห็นจากเมตรที่, โผล่มาถึงเมตรที่   uB: ลูกศรเลื่อนไปกี่เมตร, ครึ่งกว้าง, สว่าง (ลูกเข้ามาแล้ว)
    const strip = () => { const m = add(flat, PLAIN, `${H}void main(){ if (abs(uInk) > .5) discard; float u = (1. - vU.y) * uA.x, w = uB.y, x = abs(vU.x - .5) * (w * 2. + .3), e = fwidth(x) * 1.2; if (u < uA.y || u > uA.z) discard; float side = smoothstep(.045 + e, .045, abs(x - w + .045)), rim = smoothstep(.10 + e, .10, abs(x - w + .045)); float g = fract((u - uB.x + x * .75) / 1.25), v = step(g, .20) * step(x, w - .15), vr = step(abs(g - .10), .15) * step(x, w - .12);
      vec3 c = vec3(1., .36, .32); float k = step(x, w) * mix(.30, .44, uB.z); if (vr > .5) { c = vec3(.72, .16, .22); k = .62; } if (v > .5) { c = vec3(1., .96, .85); k = .95; } if (rim > .02) { c = mix(c, vec3(.11, .18, .43), rim); k = max(k, rim * .9); } if (side > .02) { c = mix(c, vec3(1., .36, .32), side); k = max(k, side); } k *= smoothstep(uA.z, uA.z - .5, u); if (k < .02) discard; gl_FragColor = vec4(c, k); }`); m.renderOrder = 1; return m; };
    // ตะวันที่ขอบ: ค่อยๆ ขึ้นจากพื้น แฉกสว่างครบ = ลูกมา   ขอบนอกสีเจ้าของ
    const sun = () => { const m = add(quad, PLAIN, `${H}void main(){ if (abs(uInk) > .5) discard; vec2 p = vec2(vU.x * 2. - 1., vU.y * 1.06 - .06); float r = length(p), a = atan(p.x, p.y), e = fwidth(r) * 1.2, up = mix(-.40, .0, min(1., uK * 1.4)), R = length(p - vec2(0., up)); float disc = max(R - .44, -p.y), n = floor((a + 1.5708) / 3.1416 * 7.), q = abs(fract((a + 1.5708) / 3.1416 * 7.) - .5) * 2., ray = max(abs(r - .72) - .17, (q - .55) * r * .22); if (p.y < 0.) ray = 9.; float on = step(n + .5, uK * 7.5), d = min(disc, ray), k = smoothstep(e, -e, d - .055); if (k < .02) discard;
      vec3 c = vec3(.11, .18, .43); if (d < .0) c = disc < ray ? mix(vec3(1., .36, .32), vec3(1., .80, .24), smoothstep(.0, .42, p.y)) : mix(vec3(.42, .50, .80), vec3(1., .80, .24), on); if (disc < 0. && R < .26) c = vec3(1., .96, .85); if (abs(d - .035) < .02) c = uC; gl_FragColor = vec4(c, k); }`); m.renderOrder = 3; return m; };
    // ลูกดาวมีหน้า หันหากล้องเสมอ   uA.x = ของฝาก  y = เอียงกี่เรเดียน  z = ดวงใหญ่
    const star = add(quad, PLAIN, `${H}float st(vec2 p, float r, float f){ const vec2 a = vec2(.809017, -.587785), b = vec2(-.809017, -.587785); p.x = abs(p.x); p -= 2. * max(dot(a, p), 0.) * a; p -= 2. * max(dot(b, p), 0.) * b; p.x = abs(p.x); p.y -= r; vec2 q = f * vec2(-a.y, a.x) - vec2(0., 1.); float h = clamp(dot(p, q) / dot(q, q), 0., r); return length(p - q * h) * sign(p.y * q.x - p.x * q.y); }
      void main(){ if (abs(uInk) > .5) discard; vec2 p = (vU * 2. - 1.) * 1.05; float cs = cos(uA.y), sn = sin(uA.y); p = vec2(p.x * cs + p.y * sn, p.y * cs - p.x * sn); float d = st(p, .66, .50) - .10, e = fwidth(p.x) * 1.4, o = d; vec3 c = mix(vec3(1., .80, .24), vec3(1., .93, .58), step(p.x * .4 + .12, p.y)); vec3 ink = vec3(.11, .18, .43); vec2 q = vec2(abs(p.x), p.y);
      if (length((q - vec2(.17, .04)) * vec2(1.25, 1.)) < .085) c = ink; if (abs(length(p - vec2(0., -.06)) - .13) < .028 && p.y < -.10) c = ink; if (length((q - vec2(.30, -.09)) * vec2(1., 1.5)) < .075) c = vec3(1., .52, .48);
      float g = 9.; vec3 G = c; if (uA.x > .5 && uA.x < 1.5) { float brim = length((p - vec2(0., .36)) * vec2(1., 3.6)) - .56, top = max(length((p - vec2(0., .38)) * vec2(1., .82)) - .32, .36 - p.y); g = min(brim * .5, top); G = top < brim && p.y < .48 ? vec3(1., .36, .32) : vec3(.96, .80, .46); } else if (uA.x > 1.5 && uA.x < 2.5) { g = min(min(length(p - vec2(0., .62)) - .23, length(p - vec2(-.22, .44)) - .19), min(length(p - vec2(.22, .44)) - .19, max(abs(p.x) - .32, abs(p.y - .37) - .10))); G = p.y < .36 ? vec3(.72, .88, 1.) : vec3(1.); } else if (uA.x > 2.5) { g = min(length((q - vec2(.18, .05)) * vec2(.9, 1.1)) - .155, max(abs(p.y - .09) - .03, q.x - .42)); G = p.y - p.x * .5 > .08 && p.y - p.x * .5 < .16 ? vec3(.50, .86, 1.) : ink; }
      if (g < 0.) c = G; o = min(d, g); float k = smoothstep(.10 + e, .10, o); if (k < .02) discard; if (o > .0) c = o > .06 ? uC : ink; else if (abs(g) < .035) c = ink; gl_FragColor = vec4(c, k); }`); star.renderOrder = 6;
    // ตัวลูกกับหางแสง   แผ่นยาวตามทางวิ่ง หันหากล้อง   v = 0 ที่ดาว 1 ที่ปลายหาง
    const tail = add(quad, PLAIN, `${H}void main(){ if (abs(uInk) > .5) discard; float v = (1. - vU.y) * uA.x, x = (vU.x - .5) * uA.y, y = abs(x), e = fwidth(x) * 1.3; vec3 ink = vec3(.11, .18, .43), c = vec3(1., .96, .85); float sh = max(y - .030, v - 1.15), f = max(y - .15 * smoothstep(.72, 1.0, v), max(.72 - v, v - 1.15 + y * .8)); float d = min(sh, f); if (f < sh) c = vec3(1., .36, .32); float L = uA.x, s1 = max(y - .13 * (1. - v / L), 1.15 - v), w = max(abs(y - .24) - .045 * (1. - v / L), .25 - v); float s = min(s1, w); if (s < d) { d = s; c = s1 < w ? vec3(1., .80, .24) : vec3(.50, .86, 1.); } float k = smoothstep(.040 + e, .040, d); if (d > .0) c = ink; if (k < .02) discard; gl_FragColor = vec4(c, k); }`); tail.renderOrder = 5;
    const lane = strip(), lane2 = strip(), sunA = sun(), sunB = sun(), all = [lane, lane2, sunA, sunB, star, tail], hide = () => { for (const m of all) m.visible = false; }, ndc = new T.Vector3(), dir = new T.Vector3(), eye = new T.Vector3(), up = new T.Vector3(), m4 = new T.Matrix4(), one = new T.Vector3();
    for (const m of all) m.u.uC.value.copy(own);
    const seenAt = (x, z) => { ndc.set(x, .5, z).project(cam); return ndc.z < 1 && Math.abs(ndc.x) < (cam.aspect > 1 ? .82 : .74) && ndc.y < .80 && ndc.y > -.62; };
    // ตะวันอยู่นอกจอ: เลื่อนเข้ามาตามเส้นจนเห็น จะได้รู้ว่ามาจากทางไหนเสมอ
    const rise = (m, x, z, dx, dz, k, size, far) => { let u = 0; while (u < far && !seenAt(x + dx * u, z + dz * u)) u += .5; if (u >= far) u = 0; if (u) size *= .8; m.visible = true; let y = .04 + size * .47; if (cam.aspect > 1 && document.body.classList.contains('touch')) for (let n = 0; n < 12; n++) { ndc.set(x + dx * u, y, z + dz * u).project(cam); if (ndc.x < .15 && ndc.x > -.55 || ndc.y > .34) break; y += .25; } /* อย่าให้ปุ่มบนจอบังตะวัน */ m.position.set(x + dx * u, y, z + dz * u); m.rotation.y = Math.atan2(cam.position.x - m.position.x, cam.position.z - m.position.z); m.scale.set(size * 2, size * 1.06, 1); m.u.uK.value = k; };
    const draw = (m, x, z, dx, dz, l, from, to, slide, w, lit) => { m.visible = true; m.position.set(x, .045 + i * .002, z); m.rotation.y = Math.atan2(dx, dz); m.scale.set(w * 2 + .3, 1, l); m.u.uA.value.set(l, from, to); m.u.uB.value.set(slide, w, lit); };
    return { hide, update(f, seen, { time, calm }) {
      hide(); const k = f.k; if (!k || f.out) return; const A = k.ar;
      if (A) {
        const w = A.big ? BIG.fat : FAT, v = (A.big ? BIG.v : SPEED) / 60, slide = calm ? 0 : time * 2.6;
        if (A.st === 1) { const u = A.t / A.g; draw(lane, A.ox, A.oz, A.dx, A.dz, A.l, .3, .3 + A.l * sat(A.t / 9), slide, w, 0); rise(sunA, A.ox + A.dx * .3, A.oz + A.dz * .3, A.dx, A.dz, u, A.big ? 1.7 : 1.05, A.l * .95); }
        else {
          if (A.st === 2 && A.l - A.u > .4) draw(lane, A.ox, A.oz, A.dx, A.dz, A.l, Math.max(.3, A.u), A.l, slide, w, 1); if (A.st === 2 && A.t < 10) rise(sunA, A.ox + A.dx * .3, A.oz + A.dz * .3, A.dx, A.dz, 1, (A.big ? 1.7 : 1.05) * (1 - A.t / 10), .1);
          const y = A.big ? 1.25 : 1.05, S = A.big ? 2.6 : .92, L = Math.min(2.6, A.u + .4) * (A.big ? 1.9 : 1); star.visible = true; star.position.set(A.x, y, A.z); star.quaternion.copy(cam.quaternion); star.scale.setScalar(S); star.u.uA.value.set(A.st ? A.gift : 0, calm ? 0 : Math.sin(time * 9) * .16, A.big);
          dir.set(A.dx, 0, A.dz); eye.set(cam.position.x - A.x, cam.position.y - y, cam.position.z - A.z).normalize(); up.crossVectors(dir, eye); if (up.lengthSq() > .03) { up.normalize(); eye.crossVectors(up, dir); const W = A.big ? 1.9 : .72; tail.visible = true; m4.makeBasis(up, dir, eye); tail.quaternion.setFromRotationMatrix(m4); tail.position.set(A.x - A.dx * L / 2, y, A.z - A.dz * L / 2); tail.scale.set(W, L, 1); tail.u.uA.value.set(A.big ? 2.6 : L, .72, 0); }
        }
      }
      if (k.go === 2) { const u = k.v / RUN.gap; draw(lane2, f.x, f.z, k.wx, k.wz, 9, 0, 9 * sat(k.v / 8), calm ? 0 : time * 2.6, .5, 0); rise(sunB, f.x, f.z, k.wx, k.wz, u, 1.25, 16); }
    } };
  },
};
