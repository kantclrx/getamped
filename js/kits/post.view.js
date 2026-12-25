// ภาพของค้อนไปรษณีย์ข้ามภพ (ตัวลองเล่น): หมึกแดงบนกระดาษครีม ตรากลมไปรษณีย์กับลูกศรใต้เท้า
// อ่านจากรูปก่อนสี: ลูกศรทึบแดง = คนนี้จะปลิวไปทางนั้น ยาวเท่าที่จะปลิวจริง   วงที่เท้าหดหมด = ตีกลับ   ลูกศรขาวขอบแดง = ตีกลับผู้ส่ง
import { WHO } from '../crew.js'; import { FULL, LATE, BLOW, SLIDE, WARN, size, reachOf } from './post.js';
const RED = '#d42a35', DEEP = '#8e1626', CREAM = '#fff3da', WOOD = '#b9763c', DARK = '#2a1a22', MINT = '#9ad8a4', SHELL = '#ffcf73', BAG = '#8a5a34', GOLD = '#ffc93c', rnd = (a, b) => a + Math.random() * (b - a), TAU = Math.PI * 2;

/* ---------- ท่าทาง: ง้างสูง ประทับลงข้างหน้า แล้วค้างกดหมึก ---------- */
const base = { h: [0, .70, 0], hr: [0, .18, 0], c: [.04, .1, 0], n: [0, -.28, 0], R: [-.38, 1.00, .10], L: [.36, .92, .28], W: [-.18, .68, -.72], r: [-.23, .09, -.12], l: [.23, .09, .16] }, P = o => ({ ...base, ...o });
const UP1 = P({ h: [0, .74, -.10], hr: [-.06, -.45, 0], c: [-.16, -.4, 0], n: [.05, .6, 0], R: [-.46, 1.56, -.10], L: [.38, 1.16, .40], W: [-.18, .72, -.68], r: [-.24, .09, -.26], l: [.22, .09, .30] });
const HIT1 = P({ h: [0, .56, .20], hr: [.14, .45, 0], c: [.38, .4, 0], n: [-.3, -.7, 0], R: [-.10, .84, .50], L: [.50, .94, -.22], W: [.08, .50, .86], r: [-.24, .09, -.46], l: [.24, .09, .46], rp: .7 });
const UP2 = P({ h: [0, .74, -.04], hr: [-.04, .6, 0], c: [-.12, .55, 0], n: [.05, -.9, 0], R: [.26, 1.50, .10], L: [.54, 1.0, .06], W: [.66, .66, -.36], r: [-.24, .09, .24], l: [.24, .09, -.20] });
const HIT2 = P({ h: [0, .56, .20], hr: [.14, -.4, 0], c: [.36, -.35, 0], n: [-.28, .6, 0], R: [-.06, .84, .50], L: [.46, 1.02, .10], W: [-.16, .48, .86], r: [-.24, .09, .46], l: [.24, .09, -.42], lp: .7 });
const UP3 = P({ h: [0, .90, -.10], hr: [-.18, 0, 0], c: [-.34, 0, 0], n: [.10, 0, 0], R: [-.16, 1.78, -.06], L: [.10, 1.72, -.02], W: [0, .45, -.89], r: [-.20, .16, -.10], l: [.20, .22, .14] });
const HIT3 = P({ h: [0, .42, .26], hr: [.30, 0, 0], c: [.56, 0, 0], n: [-.5, 0, 0], R: [-.08, .86, .52], L: [.08, .92, .46], W: [0, .30, .95], r: [-.30, .09, -.42], l: [.30, .09, .40], rp: .8 });
// เป่า: ยืดอก เท้าชิด มือซ้ายจ่อนกหวีด ชูค้อนสูงเหมือนให้สัญญาณรถไฟ
const AIR = P({ h: [0, .72, 0], hr: [.06, -.1, 0], c: [.16, -.1, 0], n: [.10, 0, 0], R: [-.44, .92, .20], L: [.08, 1.28, .34], W: [-.30, .90, .30], r: [-.14, .09, .02], l: [.14, .09, .02] });
const TOOT = P({ h: [0, .80, 0], hr: [-.12, -.1, 0], c: [-.28, -.1, 0], n: [-.12, 0, 0], R: [-.40, 1.72, .10], L: [.06, 1.38, .32], W: [-.10, .99, .06], r: [-.13, .09, 0], l: [.13, .09, .02] });
const SENT = P({ h: [0, .66, .10], hr: [.05, .5, 0], c: [.10, .5, 0], n: [-.05, -.7, 0], R: [.02, 1.26, .74], L: [.40, 1.06, -.20], W: [.10, .40, .91], r: [-.22, .09, -.28], l: [.22, .09, .30] });
const SLIDEP = P({ h: [0, .30, -.10], hr: [-.55, .5, 0], c: [-.30, .3, 0], n: [.5, -.5, 0], R: [-.48, .98, -.30], L: [.46, .40, -.40], W: [-.36, .66, -.66], r: [-.10, .13, .92], l: [.26, .16, .10] });
const hitAt = (a, b, c, u, v) => [[a, u, 'out'], [b, v, 'in'], [c, { ...v, h: [0, v.h[1] + .03, v.h[2]] }, 'io']];
const poses = {
  rest: base, guard: P({ h: [0, .58, -.06], c: [.18, 0, 0], R: [-.34, .86, .42], L: [.22, 1.14, .44], W: [.80, .58, .10], r: [-.30, .09, -.2], l: [.28, .09, .24] }),
  adjust(o, f, t, time) { if (f.st === 'win') { o[13] += .10 + Math.sin(t * .16) * .08; } if (f.st === 'atk' && f.move === 'post_w' && t > 4 && t < BLOW) o[1] += Math.sin(time * 34) * .006; },
  kneel: {}, side: {},
  moves: {
    post_1: hitAt(5, 7, 15, UP1, HIT1), post_2: hitAt(5, 7, 16, UP2, HIT2), post_3: hitAt(7, 9, 20, UP3, HIT3),
    post_w: [[6, AIR, 'out'], [11, TOOT, 'out'], [19, { ...TOOT, h: [0, .84, 0] }, 'io'], [22, SENT, 'in'], [29, SENT, 'out']], post_0: [[1, base, 'io']],
    post_f: [[9, P({ h: [0, .52, -.10], hr: [.1, -.5, 0], c: [.2, -.4, 0], W: [-.4, .8, -.4], R: [-.5, 1.1, -.2] }), 'out'], [16, SLIDEP, 'in'], [28, SLIDEP, 'out'], [38, P({ h: [0, .46, 0] }), 'io']],
  },
};

/* ---------- ค้อน: ด้ามไม้ หัวเป็นตรายางกลม หน้าตราหมึกแดงหัน +z   แกน y = ทางปลาย   ช่อง 16 = ตัวหอยทาก ---------- */
const HY = .58, TOP = HY + .20; // กลางหัวค้อน กับที่หอยทากเกาะ
function gear(b, { T, ball, cone, tube }) {
  const put = (g, c, at, scale, rot = [0, 0, 0], bone = 15) => b.add(g, c, { bone, at, scale, rot }), box = new T.BoxGeometry(1, 1, 1), tor = new T.TorusGeometry(1, .22, 8, 20), F = [Math.PI / 2, 0, 0];
  put(tube, WOOD, [0, .10, 0], [.042, .86, .042]); put(ball, RED, [0, -.36, 0], [.066, .066, .066]); put(tube, GOLD, [0, .36, 0], [.062, .06, .062]);
  put(tube, WOOD, [0, HY, -.02], [.165, .34, .165], F); put(tube, CREAM, [0, HY, .06], [.180, .10, .180], F); put(tube, WOOD, [0, HY, .15], [.150, .10, .150], F); put(tube, GOLD, [0, HY, -.20], [.185, .06, .185], F); put(ball, WOOD, [0, HY, -.24], [.120, .120, .070]);
  put(tube, RED, [0, HY, .235], [.225, .085, .225], F); put(tor, CREAM, [0, HY, .278], [.165, .165, .05]); put(box, CREAM, [0, HY - .03, .282], [.045, .16, .02]); put(cone, CREAM, [0, HY + .085, .282], [.085, .10, .02]); // หน้าตรา: วงกับลูกศร
  // เปลือกเกาะแน่นกับหัวค้อน ตัวหดเข้าออกได้
  put(ball, SHELL, [0, TOP + .15, -.10], [.125, .185, .185]); for (const s of [-1, 1]) { put(tor, RED, [s * .100, TOP + .15, -.10], [.105, .105, .06], [0, Math.PI / 2, 0]); put(ball, RED, [s * .116, TOP + .15, -.10], [.022, .045, .045]); }
  const m = (g, c, at, sc, rot) => put(g, c, at, sc, rot, 16);
  m(ball, MINT, [0, .045, .02], [.088, .055, .27]); m(ball, MINT, [0, .13, .20], [.078, .125, .085], [.35, 0, 0]);
  for (const s of [-1, 1]) { m(tube, MINT, [s * .062, .28, .235], [.020, .15, .020], [.1, 0, s * -.22]); m(ball, '#ffffff', [s * .082, .375, .245], [.066, .070, .062]); m(ball, DARK, [s * .078, .378, .295], [.030, .040, .022]); m(ball, '#ffffff', [s * .070, .395, .314], [.010, .010, .008]); }
  m(tube, RED, [0, .285, .175], [.088, .070, .088], [.12, 0, 0]); m(ball, RED, [0, .325, .165], [.105, .040, .105], [.12, 0, 0]); m(ball, DARK, [0, .258, .255], [.080, .016, .062], [.2, 0, 0]); m(ball, GOLD, [0, .305, .262], [.024, .024, .014]);
  // กระเป๋าจดหมายข้างเอว ซองโผล่ กับนกหวีดในมือซ้าย
  put(box, BAG, [.235, .02, -.03], [.10, .20, .26], [0, 0, .08], 0); put(box, RED, [.262, .075, -.03], [.075, .09, .27], [0, 0, .08], 0); put(ball, GOLD, [.302, .045, -.03], [.018, .026, .026], [0, 0, 0], 0); put(box, CREAM, [.235, .145, .01], [.02, .12, .15], [.2, 0, .08], 0);
  put(ball, GOLD, [0, -.10, .055], [.040, .052, .052], [0, 0, 0], 8); put(box, GOLD, [0, -.075, .115], [.040, .034, .085], [0, 0, 0], 8);
}
// อารมณ์หอยทาก: 1 ปกติ  1.4 ยืดอก  .1 มุดเปลือก
function mood(a, F) { const T = a.postT ?? 9; if (a.postM === 'proud' && T < 1.3) return 1.34 + Math.sin(T * 9) * .05; if (a.postM === 'hide' && T < 2.2) return T < 1.7 ? .08 : .08 + (T - 1.7) * 1.6; if (F.st === 'win') return 1.25 + Math.sin(a.time * 6) * .1; if (['hurt', 'air', 'down', 'fall', 'stun'].includes(F.st)) return .15; return F.st === 'atk' && F.move === 'post_w' ? 1.2 : 1 + Math.sin((a.time || 0) * 2.1) * .05; }
function weapon(a, { T, R, M, g, d, dt }) {
  const v = a.postV ||= [new T.Vector3(), new T.Vector3(), new T.Vector3(), new T.Vector3()], q = a.postQ ||= new T.Matrix4(), [x, y, z, u] = v, F = a.postF || {}, k = 1.14;
  u.set(0, 1, 0).transformDirection(R); z.set(0, 0, 1).transformDirection(R); const dy = d.dot(u), dz = d.dot(z); z.multiplyScalar(dy).addScaledVector(u, -dz); z.addScaledVector(d, -z.dot(d)); if (z.lengthSq() < .02) { z.set(0, 0, 1).transformDirection(R); z.addScaledVector(d, -z.dot(d)); } z.normalize(); x.crossVectors(d, z).normalize(); // หน้าตรานำหน้าทางที่ฟาดเสมอ
  M[15].makeBasis(x.multiplyScalar(k), y.copy(d).multiplyScalar(k), z.multiplyScalar(k)).setPosition(g); a.postT = (a.postT ?? 9) + (dt || .016); const want = mood(a, F); a.postS = (a.postS ?? 1) + (want - (a.postS ?? 1)) * Math.min(1, (dt || .016) * (want < .5 ? 26 : 12)); const s = Math.max(.02, a.postS);
  M[16].copy(M[15]).multiply(q.makeTranslation(0, TOP, -.08 * (1 - Math.min(1, s)))).multiply(q.makeRotationX(s > 1.15 ? -.22 : 0)).multiply(q.makeScale(Math.min(1, s * 1.1), s, Math.min(1.05, s)));
}

/* ---------- หมึกกระเด็น กับเสียง ---------- */
const NO = { toArray() {} }, drops = (V, x, z, n, dx, dz, y = .8, sp = 1) => { for (let i = 0; i < n * V.fx.q; i++) { const s = rnd(.08, .17); V.fx.add({ k: 'post_ink', ca: NO, cb: NO, p: new V.T.Vector3(x, y, z), v: new V.T.Vector3((dx * rnd(1, 5) + rnd(-1.6, 1.6)) * sp, rnd(1.5, 4.5), (dz * rnd(1, 5) + rnd(-1.6, 1.6)) * sp), g: 15, drag: .8, w: s, h: s, w1: s * .6, h1: s * .6, life: rnd(.25, .42), s: rnd(0, 1), z: 5 }); } };
const tag = (V, x, z, t, e, y = 1.6) => V.tag({ x, y, z }, t, e.to === undefined ? (e.id ? 0 : 1) : e.to), snd = (V, f) => { if (V.snd.ready()) f(V.snd); };
// ตราประทับ: ตุ้บทุ้ม + ไม้กระทบ + หมึกแฉะ   k = หนักแค่ไหน
const thump = (s, k = 1) => { s.tone(150 - k * 18, 42, .13 + k * .05, .62 + k * .12, { type: 'sine' }); s.noise(1500, 260, .05, .5 + k * .12, { q: .8 }); s.noise(700, 1700, .07, .16, { at: .07, q: 1.6 }); s.land(3 + k * 2); };
const NAMES = ['ปั๊ก!', 'ปั๊ก!', 'ปัง!'], act = (V, id, m) => { const a = V.acts?.[id]; if (a) { a.postM = m; a.postT = 0; } };

export default {
  id: 'post', colors: [RED, CREAM, GOLD], dark: DARK, portrait: .45, poses, gear, weapon, reach: 1.1, trail: { width: .22, kind: 1 },
  cel: { main: 'post_mark', a: CREAM, b: RED, g: GOLD, up: 1, trail: RED, wide: .55 }, // ลุคใหม่ ดู ../cel.js
  particles: {
    // ตราประทับวันที่: วงกลมสองชั้นมีลูกศรตรงกลาง กับเส้นคลื่นสามเส้นที่ลากออกข้าง
    post_mark: `float k2 = max(0., (t - .36) / .64), sg = floor((an + 3.2) * 1.4), h = hash(sg + s); vec2 q = p - vec2(cos(an), sin(an)) * k2 * (.12 + .36 * h) + vec2(.24, 0.); float l = length(q), e = l - .70, wv = 9.; for (int i = 0; i < 3; i++) { float y = q.y - (float(i) - 1.) * .34 + sin(q.x * 11.) * .055; wv = min(wv, max(abs(y) - .062, max(.60 - q.x, q.x - 1.18))); } float E = min(e, wv); a = sm(E - .02) * step(k2, .45 + .5 * h); float ar = min(max(abs(q.y) - .09, max(-.34 - q.x, q.x - .08)), max(abs(q.y) + (q.x - .38) * .95, .04 - q.x)); c = mix(ink, vB, sm(E + .025)); c = mix(c, vA, sm(max(l - .54, -(l - .47)))); c = mix(c, vA, sm(ar));`,
    post_ink: `float d = length(p * vec2(1., .8 + s * .3)) - .66; a = sm(d); c = d > -.22 ? vec3(1., .95, .85) : vec3(.83, .165, .21);`,
    post_line: `float w = .5 * (1. - abs(p.x)), e = abs(p.y) - w; a = sm(e) * (1. - t); c = mix(vec3(1., .95, .85), vec3(.83, .165, .21), sm(e + .20));`,
  },
  tick(V, f, a) { a.postF = { st: f.st, move: f.move, t: f.t }; },
  move(V, f, m, t) {
    if (t === 2 && f.move in { post_1: 1, post_2: 1, post_3: 1 }) V.snd.swing(f.move === 'post_3' ? 2 : 1);
    if (f.move === 'post_w') { if (t === 2) { snd(V, s => { s.tone(1900, 2250, .30, .20, { type: 'square', dirty: false, a: .03 }); for (let i = 0; i < 7; i++) s.tone(2350, 2050, .035, .10, { at: .03 + i * .042, type: 'triangle', dirty: false }); }); tag(V, f.x, f.z, 'ปี๊ดดด', { id: f.id }, 2.5); } }
    if (f.move === 'post_f' && t === 11) snd(V, s => s.noise(500, 1500, .26, .3, { q: .9 }));
  },
  ev: {
    stamp(V, e) { snd(V, s => { if (e.less || e.gone) { s.tone(300, 110, .12, .4, { type: 'triangle' }); s.noise(2400, 700, .08, .3); } else thump(s, e.i === 2 ? 2 : 1); }); V.shake([.14, .16, .34][e.i]); drops(V, e.x, e.z, [3, 3, 6][e.i], e.dx, e.dz); tag(V, e.x, e.z, e.gone ? 'หักกันหมด!' : e.less ? 'หักกัน' : NAMES[e.i], e, 1.9); },
    flip(V, e) { snd(V, s => { s.noise(500, 2600, .14, .4, { q: 1 }); s.tone(240, 720, .16, .35, { type: 'triangle' }); s.tone(110, 50, .10, .5, { at: .12 }); }); V.shake(.2); drops(V, e.x, e.z, 5, e.dx, e.dz, .15); tag(V, e.x, e.z, 'กลับหัว!', e, 1.9); },
    none(V, e) { if (V.w.tick - (V.postNo ?? -99) < 50) return; V.postNo = V.w.tick; snd(V, s => s.tone(330, 250, .10, .16, { type: 'triangle', dirty: false })); tag(V, e.x, e.z, 'ยังไม่มีพัสดุ', { id: e.id }, 2.2); act(V, e.id, 'hide'); },
    blow(V, e) { snd(V, s => { s.tone(2300, 2500, .16, .24, { type: 'square', dirty: false }); }); if (e.n) act(V, e.id, 'proud'); },
    go(V, e) { snd(V, s => { thump(s, e.n > 2 ? 3 : 1.5); s.noise(300, 2200, .28, .45, { q: .8, a: .02 }); }); V.shake(.2 + e.n * .09); V.buzz?.(20); drops(V, e.x, e.z, 4 + e.n * 2, e.dx, e.dz, .6, 1.3); tag(V, e.x, e.z, e.held ? 'กันไว้ ครึ่งทาง' : 'ส่งแล้ว!', e, 2.1); for (const k of [-.35, 0, .35]) V.fx.add({ k: 'post_line', ca: NO, cb: NO, p: new V.T.Vector3(e.x + e.dx * 1.1 - e.dz * k, .7 + Math.abs(k), e.z + e.dz * 1.1 + e.dx * k), dir: new V.T.Vector3(e.dx, 0, e.dz), mode: 'cone', w: 1.1 + e.n * .4, h: .16, life: .24, s: rnd(0, 1), z: 4 }); },
    back(V, e) { snd(V, s => { s.tone(660, 220, .30, .34, { type: 'square', dirty: false }); s.tone(520, 160, .30, .30, { at: .16, type: 'square', dirty: false }); }); V.shake(.2); act(V, e.id, 'hide'); tag(V, e.x, e.z, e.why ? 'โดนขัด! ตีกลับผู้ส่ง' : 'ส่งช้า! ตีกลับผู้ส่ง', { to: e.id }, 2.1); },
    home(V, e) { snd(V, s => { thump(s, 2); s.tone(700, 180, .3, .25, { type: 'triangle', dirty: false }); }); V.shake(.35); V.buzz?.(30); act(V, e.to, 'hide'); drops(V, e.x, e.z, 6, e.dx, e.dz, .5, 1.2); },
  },
  pips: f => { const k = f.k; let n = 0; if (k?.ps) for (const p of k.ps) n = Math.max(n, size(Math, p)); return Math.min(3, Math.round(n * 3 / FULL)); },
  photo: { idle: [2.4, {}, [2, 30]], run: [6, { 0: 'run' }, [18, 26]], guard: [2.4, { 0: 'guard' }, [8]], atk: [1.4, { 0: 'atk', 12: 'atk', 26: 'atk' }, [5, 9, 20, 24, 36, 41]], send: [1.4, { 0: 'atk', 12: 'atk', 26: 'atk', 54: 'skill' }, [66, 74, 80, 88]], none: [2.4, { 0: 'skill' }, [3]], rskill: [4.5, { 0: 'run', 14: 'run,skill' }, [22, 32, 38, 50]] },
  field({ T, add, PLAIN, i }) {
    const flat = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), own = new T.Color(WHO[i % WHO.length].color), BACK = 1.05, W = 1.9;
    // หน่วยในแผ่น = เมตร จุดศูนย์ที่เท้า +y ทางที่จะปลิว
    // uA: x ลูกศรยาวกี่เมตร y กี่ช่อง z วงเวลาเหลือกี่ส่วน   uB: x 1 = ตีกลับ y แผ่นยาวรวม z จางแค่ไหน   uK = เติมหมึกขาวไปกี่ส่วนตอนเป่า
    const FS = `varying vec2 vU; uniform vec3 uA, uB; void main(){ if (abs(uInk) > .5) discard; vec2 p = vec2((vU.x - .5) * ${W.toFixed(2)}, vU.y * uB.y - ${BACK.toFixed(2)}); float x = abs(p.x), r = length(p), L = uA.x, e = fwidth(p.y) * 1.1 + fwidth(p.x) * .5;
      float sh = max(x - .23, max(.40 - p.y, p.y - L + .50)), hd = max((x + (p.y - L) * .86) * .76, L - .70 - p.y), ar = min(sh, hd);
      float an = atan(p.x, -p.y) / 6.28318 + .5, on = step(an, uA.z), rg = abs(r - .60) - (on > .5 ? .075 : .022);
      float wv = 9.; for (int i = 0; i < 3; i++) { float X = p.x - (float(i) - 1.) * .27 + sin(p.y * 13.) * .045; wv = min(wv, max(abs(X) - .040, max(p.y + .70, -p.y - .98))); }
      float d = min(min(ar, rg), wv), k = smoothstep(.115 + e, .115, d); if (k < .02) discard;
      bool rt = uB.x > .5; vec3 R = vec3(.83, .165, .21), C = vec3(1., .953, .855), K = vec3(.13, .06, .10), c = d > .065 ? K : d > .0 ? (rt ? R : C) : (rt ? C : R);
      if (ar < -.02 && p.y < L - .74) { float u = fract((L - p.y - x * .62) / .85); if (u < .16) c = rt ? R : C; }
      if (rt && ar < -.04 && abs(x - .0) < .05 && p.y > .45 && p.y < L - .8) c = R;
      if (ar < 0. && uK > 0. && p.y < .40 + (L - .40) * uK) c = vec3(1., .86, .34);
      if (rg < 0. && on > .5 && d == rg) c = rt ? R : mix(uC, R, step(r, .62));
      gl_FragColor = vec4(c, k * uB.z); }`;
    const pool = [], get = j => pool[j] ||= (() => { const m = add(flat, PLAIN, FS); m.renderOrder = 3; m.u.uC.value.copy(own); return m; })(); let n = 0;
    const put = (x, z, dx, dz, L, cells, left, back, fill, fade, pop) => { const m = get(n++), H = BACK + L + .16; m.visible = true; const S = pop; m.position.set(x + dx * (H / 2 - BACK) * S, .045 + n * .002, z + dz * (H / 2 - BACK) * S); m.rotation.y = Math.atan2(dx, dz) + Math.PI; m.scale.set(W * S, 1, H * S); m.u.uA.value.set(L, cells, left); m.u.uB.value.set(back, H, fade); m.u.uK.value = fill; };
    return { hide() { for (const m of pool) m.visible = false; }, update(f, _, { w, seen }) {
      this.hide(); n = 0; const k = f.k; if (f.out || !k?.ps) return; const at = id => { const j = w.f.findIndex(o => o.id === id); return [seen[j] || w.f[j], j]; }, me = w.f.indexOf(f), blow = f.st === 'atk' && f.move === 'post_w' && f.t <= BLOW ? Math.max(0, (f.t - 2) / (BLOW - 2)) : 0;
      for (const p of k.ps) { const [o, j] = at(p.by), s = size(Math, p) || 1; if (!o || w.f[j].out) continue; const mine = w.f.length < 3 || !me || !j; put(o.x, o.z, p.x / s, p.z / s, Math.max(1.6, reachOf(s, w.f[j].hp)), s, 1 - p.t / LATE, 0, blow, mine ? 1 : .55, p.n < 7 ? 1 + (7 - p.n) * .035 : 1); }
      const r = k.r; if (r) { const s = size(Math, r) || 1, u = Math.min(1, r.t / SLIDE), v = u * u * (3 - 2 * u), [o] = at(f.id); put(r.ox + (o.x - r.ox) * v, r.oz + (o.z - r.oz) * v, r.x / s, r.z / s, Math.max(1.95, reachOf(s / 2, f.hp)), s, 1, 1, r.t > SLIDE ? Math.min(1, (r.t - SLIDE) / (WARN - SLIDE)) : 0, 1, 1); }
    } };
  },
};
