// พู่กันมังกรยังไม่มีตา: ตวัดหมึกทีละขีดลงพื้น แล้วแต้มตาให้มันตื่นวิ่งไปตามเส้นที่วาด   หนึ่งขีดได้จิ้งจก สองได้จระเข้ สามได้มังกร
// - เส้นที่หลับอยู่ก็เฝ้าทางให้: เดินเหยียบมันละเมองับ   วิ่งผ่านเส้นขาด แต่ลื่นไถล   ฟาดเส้นขาดสะอาด   กระโดดข้ามไม่มีอะไรเกิดขึ้น
// - ปลายเส้นคือหัวรบ: วิ่งสุดเส้นแล้วกระโจนต่ออีกช่วงหนึ่ง เลี้ยวหาเป้าได้นิดเดียวจากทางของขีดสุดท้าย   ขีดเยอะ = เร็วกว่า ไกลกว่า แรงกว่า
// - หมึกไม่ได้หายไปไหน มันนอนอยู่บนพื้น: จระเข้กับมังกรโดนเขา ขีดกลับมาครบ (จิ้งจกตัวเล็ก หอบกลับไม่ไหว)   พลาด ตกเป็นลูกหมึกให้ใครก็ได้เก็บ   เส้นโดนตัด คนตัดได้ขีดไป   (หมึก = ขีดแรงท่า ดู js/mana.js)
// - เส้นที่นอนอยู่ดูดของที่ยิงผ่านมันหมด วาดขวางไว้ = กำแพงกันของยิง   หมึกเพิ่งลงยังเปียกอยู่ DAMP tick ตัดไม่ขาด วาดต่อก็เปียกใหม่ เส้นที่โดนตัดคือเส้นที่ทิ้งไว้นาน
// - สัตว์ในหมึกไม่สนว่าใครวาด เจ้าของยืนขวางเส้นตัวเองก็โดนหางตบ
import { PIP } from '../mana.js'; import { eyes } from '../maps.js';
export const SEG = 3, GROW = 8, LIFE = 660, WET = .34, LEAP = [0, 1.7, 2.5, 3.3], SPEED = [0, 9.5, 13.5, 19], RISE = [0, 9, 7, 5], TURN = .9, LOCK = 1.1, FAT = [0, .55, .65, .8], BALL = 330, NEARBY = .85, COIL = 2.3, UNROLL = 13, RINGS = 24, RUSH = 17, DAMP = 110; // หนึ่งขีดยาว / วาดกี่ tick / เส้นแห้ง / เส้นกว้าง / กระโจนต่อ / เร็ว / ลุกจากพื้น / เลี้ยวได้แค่ไหน / ล็อกทางก่อนถึงปลายกี่เมตร / ตัวหนา / ลูกหมึกอยู่นาน / เก็บได้ใกล้แค่ไหน / ขดกว้าง / คลายกี่ tick / จุดบนวงไพ่ตาย / ไพ่ตายเร็ว / หมึกเปียกอยู่กี่ tick
const light = o => ({ light: 1, sub: 1, ...o }), heavy = o => ({ skill: 1, sub: 1, ...o });
const FLAT = ['idle', 'walk', 'run', 'guard', 'lower', 'atk', 'hurt', 'stun'], BITES = ['idle', 'walk', 'guard', 'lower'];
export const BEAST = ['', 'loong_a', 'loong_b', 'loong_c'], CALL = ['', 'จิ้งจก', 'จระเข้', 'มังกร'];

/* ---------- เส้นหนึ่งเส้น = จุดหักต่อกัน { x: [], z: [] }   ใช้ได้ทั้งกติกา บอต และภาพ ---------- */
export const segs = p => p ? p.x.length - 1 : 0;
export const long = (M, p) => { let l = 0; for (let i = 1; i < p.x.length; i++) l += M.hypot(p.x[i] - p.x[i - 1], p.z[i] - p.z[i - 1]); return l; };
export function spot(M, p, u) { for (let i = 1; i < p.x.length; i++) { const dx = p.x[i] - p.x[i - 1], dz = p.z[i] - p.z[i - 1], l = M.hypot(dx, dz) || .001; if (u <= l || i === p.x.length - 1) { const k = M.max(0, M.min(1, u / l)); return { x: p.x[i - 1] + dx * k, z: p.z[i - 1] + dz * k, dx: dx / l, dz: dz / l, i }; } u -= l; } return { x: p.x[0], z: p.z[0], dx: 0, dz: 1, i: 1 }; }
// จุดบนเส้นที่ใกล้ที่สุด: d ห่างเท่าไร  u ไกลจากต้นเส้น   max = นับแค่ช่วงที่วาดเสร็จแล้ว
export function near(M, p, x, z, from = 0, max = 1e9) { let b = { d: 1e9, u: 0, x: 0, z: 0 }, u = 0; for (let i = 1; i < p.x.length; i++) { const ax = p.x[i - 1], az = p.z[i - 1], dx = p.x[i] - ax, dz = p.z[i] - az, l = M.hypot(dx, dz) || .001, lo = M.max(0, M.min(1, (from - u) / l)), hi = M.max(0, M.min(1, (max - u) / l)); if (u < max && u + l >= from) { const k = M.max(lo, M.min(hi, ((x - ax) * dx + (z - az) * dz) / (l * l))), px = ax + dx * k, pz = az + dz * k, d = M.hypot(x - px, z - pz); if (d < b.d) b = { d, u: u + l * k, x: px, z: pz }; } u += l; } return b; }
export const drawn = (M, n) => { const l = long(M, n), i = n.x.length - 1, s = M.hypot(n.x[i] - n.x[i - 1], n.z[i] - n.z[i - 1]); return l - s * (1 - M.min(1, n.g / GROW)); }; // วาดไปถึงไหนแล้ว
export const tip = n => ({ x: n.x.at(-1), z: n.z.at(-1) });
// ปลายเส้นเล็งใครได้ไหม: เลี้ยวจากทางของขีดสุดท้ายได้ไม่เกิน TURN   คืนทิศที่จะกระโจน กับโดนไหมถ้าเขายืนเฉยๆ
export function aimed(M, n, o) { const e = spot(M, n, 1e9), was = M.atan2(e.dx, e.dz), x = o.x - e.x, z = o.z - e.z, d = M.hypot(x, z), to = M.atan2(x, z), r = M.atan2(M.sin(to - was), M.cos(to - was)), t = M.max(-TURN, M.min(TURN, r)), b = M.min(3, segs(n)); return { a: was + t, d, off: M.abs(r - t), hit: d < .5 || d < LEAP[b] + FAT[b] * .5 && d * M.sin(M.min(1.57, M.abs(r - t))) < FAT[b] }; }

/* ---------- หมึก = แรงท่า: ที่เดียวที่จ่าย คืน และขโมย   ปิดแรงท่าอยู่ (w.mana ไม่มี) = วาดได้ไม่จำกัด เหมือนสกิลของชิ้นอื่น ---------- */
export const ink = { has: (S, w, f) => S.pips(w, f) !== 0, spend: (S, w, f) => !w.mana || S.pips(w, f) > 0 && S.pip(w, f, -1) < 0, give: (S, w, f, n) => S.pip(w, f, n), steal(S, w, thief, n) { S.pip(w, thief, n); S.gain(thief, 7 * n); } };
const ev = (S, w, type, f, more) => S.emit(w, 'loong.' + type, { id: f.id, x: f.x, z: f.z, ...more });

/* ---------- วาด ---------- */
const reach = (S, w, x, z, a, l) => S.inside(w, x + S.Math.sin(a) * l, z + S.Math.cos(a) * l, .3); // ข้ามช่องว่างได้ แต่ปลายต้องมีพื้น
function stroke(S, w, f, o = {}) {
  const k = f.k, M = S.Math, T = S.prey(w, f) || S.nearest(w, f); let n = k.ln; if (n && segs(n) >= 3) return false;
  let x = o.x ?? (n ? n.x.at(-1) : f.x + M.sin(f.face) * .7), z = o.z ?? (n ? n.z.at(-1) : f.z + M.cos(f.face) * .7); if (!n) [x, z] = S.inside(w, x, z, .3);
  let a = o.a, l = o.l || SEG; if (a === undefined) { a = f.face; if (T && !T.out) { a = M.atan2(T.x - x, T.z - z); l = M.max(1.5, M.min(SEG, S.hyp(T.x - x, T.z - z) - .2)); } }
  let [X, Z] = reach(S, w, x, z, a, l); if (S.hyp(X - x, Z - z) < .7) { [X, Z] = S.inside(w, x - M.sin(a) * l, z - M.cos(a) * l, .3); if (S.hyp(X - x, Z - z) < .7) return false; } // ปลายจนมุมที่ขอบ หักกลับ
  if (!n) n = k.ln = { x: [x], z: [z], g: 0, t: 0 }; n.x = [...n.x, X]; n.z = [...n.z, Z]; n.g = 0; n.t = 0; k.hits = w.f.filter(p => p !== f && near(M, n, p.x, p.z, 0, long(M, n) - S.hyp(X - x, Z - z)).d < .7 && segs(n) > 1).map(p => p.id); ev(S, w, 'draw', f, { cx: x, cz: z, dir: a, l, n: segs(n) }); return true;
}
function wake(S, w, f) {
  const k = f.k, n = k.ln; if (!n) return; if (k.w) drop(S, w, f); const b = S.Math.min(3, segs(n));
  k.w = { x: n.x, z: n.z, px: n.x[0], pz: n.z[0], u: 0, t: 0, b, n: b, by: f.id, hits: [], lk: 0, ok: 0, big: 0 }; k.ln = null; ev(S, w, 'wake', f, { cx: n.x[0], cz: n.z[0], n: b });
}
// จบทาง: ไม่โดนใคร หมึกกลิ้งย้อนกลับมาเกือบถึงต้นเส้น เป็นลูกให้ใครก็ได้เก็บ   ลอยอยู่เหนือช่องว่าง = หมึกหายไปเลย
function drop(S, w, f, x, z) {
  const k = f.k, W = k.w; k.w = null; if (!W || W.big) return; const p = spot(S.Math, W, S.Math.min(W.u, (W.c ?? W.u) * .15)); x ??= p.x; z ??= p.z; if (W.ok) { ev(S, w, 'sleep', f, { cx: x, cz: z, n: W.b }); return; }
  if (S.rad(w, x, z) > w.R - .1) { ev(S, w, 'lost', f, { cx: x, cz: z, n: W.n }); return; } k.pr = [...k.pr.slice(-1), { x, z, n: W.n, t: 0 }]; ev(S, w, 'pearl', f, { cx: x, cz: z, n: W.n, x2: W.px, z2: W.pz });
}
// ตัดเส้นที่หลับอยู่: เหลือแค่ฝั่งต้นเส้น คนตัดได้หมึกของขีดที่ขาดไป
export function cut(S, w, f, o, u, how) {
  const k = f.k, M = S.Math, n = k.ln; if (!n) return; const at = spot(M, n, u), i = at.i, lost = segs(n) - i + 1; // ขีดที่โดนตัดกับทุกขีดหลังจากนั้นหายไป
  k.ln = i > 1 ? { ...n, x: n.x.slice(0, i), z: n.z.slice(0, i), g: GROW } : null; ink.steal(S, w, o, lost); ev(S, w, 'cut', f, { to: o.id, cx: at.x, cz: at.z, n: lost, how, dx: at.dx, dz: at.dz, x2: n.x.at(-1), z2: n.z.at(-1) });
}

const see0 = L => Math.round(L.see * .8);
const lay = (f, o, n = 2) => { const a = Math.atan2(o.x - f.x, o.z - f.z), P = { x: [], z: [], g: GROW, t: 40 }, d = Math.hypot(o.x - f.x, o.z - f.z); for (let i = 0; i <= n; i++) { const l = .7 + (d - .7 - 1.3) * i / n, s = i && i < n ? .5 : 0; P.x.push(f.x + Math.sin(a) * l + Math.cos(a) * s); P.z.push(f.z + Math.cos(a) * l - Math.sin(a) * s); } f.k.ln = P; }; // ฉากสาธิต
const LOONG = {
  id: 'loong',
  item: { name: 'พู่กันมังกรยังไม่มีตา', style: 'สายวาดทาง', range: 'ไกล', quirk: 'แตะสกิลวาดเส้นได้สามขีด กดค้างแต้มตา แล้วตัวในหมึกวิ่งไปตามเส้น ขีดเดียวได้แค่จิ้งจกนะ',
    slots: { atk: 'loong_1', skill: 'loong_s', hold: 'loong_e', dash: 'loong_d', rskill: 'loong_r', jatk: 'loong_j', jskill: 'loong_v', gatk: 'loong_g', gskill: 'loong_k', ult: 'loong_u' } },
  weak: [
    { text: 'รอหมึกหมดเงาวาวแล้วตีเส้นให้ขาด ได้ขีดเขามาด้วย   วิ่งผ่านก็ขาดแต่ลื่น', on: ['loong_s'], cue: 'ตัดเส้น!' },
    { text: 'พอเขาชูพู่กันแต้มตา ออกข้างปลายเส้น ยกการ์ดกันมังกรไม่อยู่', on: ['loong_e'], cue: 'ออกข้าง!' },
    { text: 'พลาดแล้วมีลูกหมึกตก รีบเก็บก่อนเขา', on: [] },
  ],
  moves: {
    loong_1: { light: 1, name: 'จิ้ม', from: 7, to: 9, next: 15, len: 31, dmg: 3, reach: 1.5, side: .7, step: 2.4, push: 1.6, stun: 24, react: 'headL', chain: 'loong_2' },
    loong_2: light({ name: 'ตวัดกลับ', from: 9, to: 11, next: 18, len: 35, dmg: 3, reach: 1.6, side: .95, step: 2.6, push: 1.8, stun: 28, react: 'headR', chain: 'loong_3' }),
    loong_3: light({ name: 'ปัดไล่', from: 13, to: 16, next: 99, len: 46, dmg: 5, lv: 2, reach: 1.8, side: 1, step: 2.6, push: 8, up: 4.4, react: 'launch' }),
    loong_s: { skill: 1, aim: 1, name: 'หนึ่งขีด', from: 13, to: 13, next: 99, len: 24, dmg: 0, hold: 'loong_e', quiet: 1 },
    loong_dry: { skill: 1, name: 'หมึกแห้ง', from: 9, to: 9, next: 99, len: 16, dmg: 0, quiet: 1 }, // ไม่มีวันออก ดู pick
    loong_t: light({ name: 'ปลายพู่กันเฉี่ยว', dmg: 3, push: 2.8, stun: 22, react: 'gut' }),
    loong_t1: light({ name: 'หมึกซ้ำรอย', dmg: 1, push: 3, stun: 9, react: 'gut' }),
    loong_z: light({ name: 'ละเมองับ', dmg: 3, push: 4.5, stun: 24, react: 'headL' }),
    loong_e: { skill: 1, name: 'แต้มตา', from: 14, to: 14, next: 99, len: 30, dmg: 0 },
    loong_a: light({ name: 'จิ้งจกหมึก', dmg: 8, lv: 1, push: 4, stun: 30, react: 'spin' }),
    loong_b: light({ name: 'จระเข้หมึก', dmg: 14, lv: 2, push: 5, up: 5, react: 'launch' }),
    loong_c: heavy({ name: 'มังกรหมึก', dmg: 21, lv: 3, push: 6, up: 6.4, react: 'blast' }),
    loong_d: { light: 1, name: 'ลากพู่กัน', from: 11, to: 21, next: 99, len: 44, dmg: 6, lv: 2, reach: 1.15, side: .8, push: 4.6, up: 4.6, react: 'launch' },
    loong_r: { skill: 1, name: 'ไถลไปบนเส้น', from: 10, to: 70, next: 199, len: 90, dmg: 7, lv: 2, push: 4.6, up: 5, react: 'launch', quiet: 1 },
    loong_j: { light: 1, name: 'หมึกหยดใหญ่', air: 1, lv: 2, from: 12, to: 60, next: 99, len: 90, dmg: 7, shape: 'round', reach: 1.3, push: 4, up: 4.6, react: 'launch', drop: 1, land: 22 },
    loong_v: { skill: 1, name: 'ขดก้นหอย', air: 1, lv: 2, from: 17, to: 70, next: 99, len: 96, dmg: 4, shape: 'round', reach: .8, push: 3, up: 4.6, react: 'launch', drop: 1, land: 24, quiet: 1 },
    loong_o: heavy({ name: 'ขดคลาย', dmg: 8, lv: 2, push: 5, up: 5, react: 'launch' }),
    loong_g: { light: 1, name: 'ขีดฆ่า', parry: { win: 14, to: 'loong_g2' }, len: 44 },
    loong_g2: light({ name: 'กากบาทคืน', lv: 2, from: 11, to: 14, next: 99, len: 36, dmg: 7, reach: 2.2, shape: 'cone', ang: 1.2, step: 4, push: 5.4, up: 4.8, react: 'launch' }),
    loong_k: { skill: 1, name: 'ม้วนเก็บ', parry: { win: 14, heavy: 1, to: 'loong_k2' }, len: 44, quiet: 1 },
    loong_k2: heavy({ name: 'ม้วนดีดหน้า', lv: 3, from: 15, to: 18, next: 99, len: 44, dmg: 7, shape: 'round', reach: 1.9, push: 5, up: 6, react: 'blast', quiet: 1 }),
    loong_u: { skill: 1, aim: 1, name: 'มังกรมีตาแล้ว', lv: 3, from: 30, to: 30, next: 199, len: 66, dmg: 0, ult: 1, quiet: 1 },
    loong_uc: heavy({ name: 'มังกรลืมตา', dmg: 13, lv: 3, push: 5.4, up: 6, react: 'blast' }),
  },
  // ln = เส้นที่หลับ { x z จุดหัก  g วาดไปกี่ tick  t อายุ }   w = ตัวที่ตื่น { x z ทาง  u ไปถึงไหน  b ขนาด  n หมึกในท้อง  by ของใคร  lk ล็อกทางกระโจนแล้ว  ok โดนใครแล้ว }
  // ik = คนที่เพิ่งโดนหมึกสาด { by t } สาดซ้ำด้วยเส้นใหม่แทบไม่สะดุ้ง (กันกดวาดกับแต้มตาวนรัวๆ)   pr = ลูกหมึก   hits = คนที่กำลังเหยียบเส้น (งับไปแล้ว)   cut = คนที่เพิ่งตัด กับท่าของเขา   co = ขดใต้ตัว   sf = เส้นที่กำลังไถล   to = คนที่จะสวน   dry = เส้นหมดอายุ
  state: () => ({ ik: [], ln: null, w: null, pr: [], hits: [], cut: null, co: null, cv: 0, sf: null, to: null }),
  gone(S, w, f) { Object.assign(f.k, { ln: null, w: null, pr: [], hits: [], co: null, sf: null }); },
  // วาดจ่ายขีดตอนหมึกลงพื้น (โดนตีก่อนไม่เสีย) แต้มตาฟรี   ไถลกับม้วนเก็บจ่ายถูกกว่าสกิลวิ่งกับกันทั่วไป เพราะเสียเส้นหรือแค่เก็บของเดิม
  mana: { cost: { loong_s: 0, loong_e: 0, loong_dry: 1, loong_r: 1, loong_k: 1 } },
  // แตะสกิลอย่างเดียวก็เล่นได้ครบ: มีขีดก็วาด เส้นเต็มหรือขีดหมดก็แต้มตาให้เลย   ไม่มีทั้งขีดทั้งเส้น = loong_dry ราคาหนึ่งขีด จึงไม่มีวันออก ปุ่มเป็นสีเทาเหมือนชิ้นอื่น
  pick(S, w, f, id) { const k = f.k; if (id === 'loong_r' && !k.ln) id = 'loong_s'; if (id !== 'loong_s') return id; const has = ink.has(S, w, f); return k.ln && (segs(k.ln) >= 3 || !has) ? 'loong_e' : has ? id : 'loong_dry'; },
  hold: (S, w, f) => !!f.k.ln,
  act(S, w, f, q, m, u) {
    const k = f.k, M = S.Math, id = f.move, t = f.t, o = S.nearest(w, f), end = () => { if (t >= m.len) S.set(f, 'idle'); return true; }, still = () => { u.drag(.76); u.move(); u.clampEdge(); }, aim = () => { if (o) f.face = S.dirTo(f, o); };
    if (id === 'loong_s') { still(); if (t < 11 && !u.mag) aim(); if (t === m.from) { const way = u.mag > .3 ? { a: M.atan2(u.ix, u.iz) } : {}; if (ink.has(S, w, f) && stroke(S, w, f, way)) ink.spend(S, w, f); else ev(S, w, 'dry', f); } if (t > 18 && f.buf.skill > 0) { S.set(f, 'idle'); return true; } return end(); }
    if (id === 'loong_e') { still(); if (t === m.from) k.ln ? wake(S, w, f) : ev(S, w, 'dry', f); return end(); }
    if (id === 'loong_d') { // ลากพู่กันไปกับพื้น ได้เส้นใต้เท้า
      if (t < 6) aim(); if (t === m.from && !k.ln && ink.has(S, w, f) && stroke(S, w, f, { x: f.x, z: f.z, a: f.face, l: SEG })) ink.spend(S, w, f);
      if (t >= m.from && t < m.to) { const d = o ? S.hyp(o.x - f.x, o.z - f.z) : 9, v = d < .95 ? 1 : 11; f.vx = M.sin(f.face) * v; f.vz = M.cos(f.face) * v; u.move(); u.clampEdge(); } else still(); return end();
    }
    if (id === 'loong_r') {
      if (t < m.from) { still(); return true; } if (t === m.from) { if (!k.ln) { S.set(f, 'idle'); return true; } const p = near(M, k.ln, f.x, f.z); k.sf = { x: k.ln.x, z: k.ln.z, u: p.u, on: 0, hits: [] }; k.ln = null; ev(S, w, 'surf', f); }
      const s = k.sf; if (!s) return end(); const L = long(M, s), p = spot(M, s, s.u), dx = p.x - f.x, dz = p.z - f.z, d = S.hyp(dx, dz); f.y = .1; f.vx = f.vz = 0;
      if (!s.on && d > .4) { const v = M.min(d, 13 / S.HZ); f.x += dx / d * v; f.z += dz / d * v; f.face = M.atan2(dx, dz); if (t > 34) s.on = 1; } else { s.on = 1; s.u = M.min(L, s.u + 15 / S.HZ); const e = spot(M, s, s.u); f.x = e.x; f.z = e.z; f.face = M.atan2(e.dx, e.dz); }
      for (const v of w.f) if (v !== f && !v.out && !s.hits.includes(v.id) && v.y < 1.2 && S.hyp(v.x - f.x, v.z - f.z) < 1) { s.hits.push(v.id); S.touchHit(w, f, v, m, v.x, v.z, M.sin(f.face), M.cos(f.face)); }
      if (s.u >= L - .01 || t >= m.len) { k.sf = null; f.y = 0; f.vx = M.sin(f.face) * 3; f.vz = M.cos(f.face) * 3; f.t = m.len - 20; f.move = 'loong_r'; k.rs = 1; } return true;
    }
    if (id === 'loong_v' && t === 12) { k.cv = 1; ev(S, w, 'coil', f, { n: 1 }); }
    if (id === 'loong_g2') { const v = k.to && w.f.find(p => p.id === k.to.by && !p.out); if (v && t === m.from) { const a = S.dirTo(f, v); if (!k.ln) stroke(S, w, f, { x: v.x, z: v.z, a, l: SEG }); } return false; }
    if (id === 'loong_k' && t === 20 && k.ln) { ink.give(S, w, f, segs(k.ln)); ev(S, w, 'roll', f, { n: segs(k.ln), cx: k.ln.x.at(-1), cz: k.ln.z.at(-1) }); k.ln = null; }
    if (id === 'loong_u') { still(); if (t < 22) aim(); if (t === m.from) LOONG.cast(S, w, f); return end(); }
  },
  // ไพ่ตาย: วงเดียวรอบสนาม แล้วผ่ากลาง
  cast(S, w, f) {
    const M = S.Math, k = f.k, a0 = M.atan2(f.x, f.z), R = w.R * .66, x = [], z = []; for (let i = 0; i <= RINGS; i++) { const a = a0 + i / RINGS * M.PI * 2, p = S.inside(w, M.sin(a) * R, M.cos(a) * R, .6); x.push(p[0]); z.push(p[1]); }
    if (k.w) drop(S, w, f); k.w = { x, z, px: x[0], pz: z[0], u: 0, t: -34, b: 3, n: 0, by: f.id, hits: [], lk: 0, ok: 0, big: 1 }; ev(S, w, 'ring', f, { cx: x[0], cz: z[0] });
  },
  hurt(S, w, o) { if (o.k.sf) { o.k.sf = null; if (o.y < .2 && o.st !== 'air') o.y = 0; } o.k.cv = 0; },
  parried(S, w, o, f) { o.k.to = { by: f.id }; },
  touch(S, w, o, f, m, arc) { // ต้องฟาดลงไปที่เส้นตรงหน้าจริงๆ   หมัดที่กำลังไปโดนคนไม่นับ   หมึกเพิ่งลงยังเปียก ตัดไม่ขาด
    const k = o.k, n = k.ln; if (!n || n.t < DAMP || m.parry || !m.reach || k.cut && k.cut.by === f.id && k.cut.q === f.seq || S.foes(w, f).some(v => !v.out && arc(v.x, v.z, S.BODY))) return; const M = S.Math, p = near(M, n, f.x + M.sin(f.face) * .7, f.z + M.cos(f.face) * .7);
    if (p.d < .6) { k.cut = { by: f.id, q: f.seq }; f.stop = M.max(f.stop, 3); cut(S, w, o, f, p.u, 1); }
  },
  bait(S, w, o, f) { const n = o.k.ln; if (!n) return null; const p = near(S.Math, n, f.x, f.z, 0, drawn(S.Math, n)); return p.d > .15 && p.d < 1.5 ? p : null; },
  flying(f) { const W = f.k?.w; return W && !W.big && W.t > 0 ? [{ x: W.px, z: W.pz, back }] : []; },
  carry(S, w, f, move) { const k = f.k, all = p => { if (!p) return; const x = [], z = []; for (let i = 0; i < p.x.length; i++) { const q = { x: p.x[i], z: p.z[i] }; move(q, .3); x.push(q.x); z.push(q.z); } p.x = x; p.z = z; }; all(k.ln); if (!k.w?.big) all(k.w); for (const p of k.pr) move(p, .3); if (k.co) move(k.co); },
  tick(S, w, f) {
    const k = f.k, M = S.Math; if (k.rs && f.st !== 'atk') k.rs = 0;
    if (k.ik.length) k.ik = k.ik.map(i => ({ by: i.by, t: i.t - 1 })).filter(i => i.t > 0);
    asleep(S, w, f); if (k.w) run(S, w, f);
    for (const p of [...k.pr]) { p.t++; let b = null, bd = NEARBY; for (const o of w.f) if (!o.out && o.y < .5 && !['fall', 'ledge', 'climb', 'air', 'down', 'spawn'].includes(o.st)) { const d = S.hyp(o.x - p.x, o.z - p.z); if (d < bd && (o !== f || p.t > 12)) { bd = d; b = o; } } if (b) { k.pr = k.pr.filter(x => x !== p); if (b === f) ink.give(S, w, f, p.n); else ink.steal(S, w, b, p.n); ev(S, w, 'take', f, { to: b.id, cx: p.x, cz: p.z, n: p.n }); } else if (p.t > BALL || S.rad(w, p.x, p.z) > w.R) { k.pr = k.pr.filter(x => x !== p); ev(S, w, 'lost', f, { cx: p.x, cz: p.z, n: p.n }); } }
    if (k.cv && f.st === 'atk' && f.move === 'loong_v' && f.landed) { k.cv = 0; k.co = { x: f.x, z: f.z, t: 0, hits: [] }; ev(S, w, 'unroll', f); } else if (k.cv && f.st !== 'atk') k.cv = 0;
    const c = k.co; if (c) { if (!S.still(w, f, c.x, c.z)) c.t++; const r = .4 + (COIL - .4) * M.min(1, M.max(0, c.t - 5) / UNROLL); for (const o of w.f) if (o !== f && !o.out && !c.hits.includes(o.id) && o.y < .7 && c.t > 5) { const dx = o.x - c.x, dz = o.z - c.z, d = S.hyp(dx, dz) || .01; if (d < r + .3 && d > r - .9) { c.hits.push(o.id); S.touchHit(w, f, o, S.MOVES.loong_o, o.x, o.z, dx / d, dz / d); } } if (c.t > 5 + UNROLL + 3) k.co = null; }
  },
  guide: {
    late: { loong_s: 1 }, // จ่ายตอนหมึกลงพื้น ไม่ใช่ตอนกด
    rule: 'แตะสกิลวาดทีละขีด กดค้างให้มันตื่น ขีดยิ่งเยอะตัวยิ่งใหญ่ พลาดแล้วหมึกตกให้เก็บ',
    tips: {
      loong_1: ['จิ้ม ตวัด แล้วปัดเขากระเด็นไปไกล', 'ใช้ไล่คนที่เข้ามาใกล้ จะได้มีที่วาด'],
      loong_s: ['วาดหนึ่งขีดไปหาเขา ต่อได้สามขีด เส้นกินกระสุนด้วย', 'ดันทิศไว้ตอนกด เส้นจะหักไปทางนั้น'],
      loong_e: ['ตัวในหมึกวิ่งตามเส้น โดนแล้วได้ขีดคืน จิ้งจกไม่คืน', 'ใช้ตอนปลายเส้นชี้ใกล้เขา อย่ายืนขวางเส้นเอง'],
      loong_d: ['ไถพู่กันไปกับพื้น ชนเขาแล้วได้เส้นด้วย', 'ใช้วิ่งเข้าหา แล้วกดสกิลค้างต่อได้เลย'],
      loong_r: ['ไถลไปบนเส้นตัวเองจนสุดปลาย ชนคนที่ขวาง', 'ใช้หนีหรือพุ่งเข้าไป เส้นจะหมดไปเลย'],
      loong_j: ['ทิ้งหมึกหยดใหญ่ลงใต้ตัว', 'ใช้ตอนโดดอยู่เหนือหัวเขา'],
      loong_v: ['วาดขดไว้ใต้เท้า พอลงพื้นมันคลายออกรอบตัว', 'ใช้ตอนโดนรุม'],
      loong_g: ['ขีดฆ่าหมัดเขา แล้วได้เส้นฟรีหนึ่งขีด', 'ใช้ตอนเขาเข้ามาตี รับท่าหนักไม่ได้'],
      loong_k: ['รับท่าหนักแล้วดีดกลับ ไม่มีใครตีก็ม้วนเส้นเก็บ', 'ใช้ตอนเขาง้างสกิล หรือเอาหมึกคืนก่อนโดนตัด'],
      loong_u: ['วงเดียวรอบสนาม มังกรวิ่งครบวงแล้วผ่ากลาง', 'ใช้ตอนเขายืนใกล้ขอบวง'],
    },
    more: [['สกิลค้าง ตอนเส้นมีสามขีด', 'loong_e', { gap: 7, me: '10-40 skill', len: 110, set: (f, o) => lay(f, o, 3) }], ['สกิลค้าง ตอนเส้นมีขีดเดียว', 'loong_e', { gap: 3.4, me: '10-40 skill', len: 90, set: (f, o) => lay(f, o, 1) }]],
    show: { loong_s: { gap: 2.9, me: '10 skill', len: 70 }, loong_e: { gap: 5, me: '10-40 skill', len: 110, set: (f, o) => lay(f, o, 2) }, loong_d: { gap: 3 }, loong_r: { gap: 3.6, me: '0-20 run fwd, 12 skill', len: 110, set: (f, o) => { lay(f, o, 1); f.k.ln.x[1] = o.x + .2; f.k.ln.z[1] = o.z; } }, loong_v: { gap: 1.7, len: 130 }, loong_u: { gap: 4, len: 260, set: (f, o) => { o.x = 5.6; o.z = 0; } } },
  },
  chase: { foes: ['glove', 'umb', 'cam', 'hook', 'pan'], laws: ['ice', 'moon', 'wind', 'glass'], hp: [50, 42], back: 'จิ้งจกหมึกย่องออกจากกระเป๋าโจร วิ่งตามเส้นที่คุณวาดไว้กลับมาถึงบ้าน',
    say: [[(f, o, d) => segs(f.k.ln) > 1 && d < 7, ['loong_e'], 'วาดซะสวย มันยังหลับอยู่เลย กดค้างแต้มตาไม่เป็นเหรอ'], [(f, o, d) => !f.k.ln && d > 2.5, ['loong_s'], 'พู่กันแห้งแล้วมั้ง วาดสักขีดสิ']] },
};
function back(S, w, f, by) { const W = f.k.w; if (!W || W.big) return; const L = long(S.Math, W); Object.assign(W, { x: [...W.x].reverse(), z: [...W.z].reverse(), u: L - W.u, by: by.id, hits: [by.id], lk: 0, ok: 0 }); if (long(S.Math, W) - W.u < LOCK) W.lk = 0; ev(S, w, 'turn', f, { to: by.id }); }

function swallow(S, w, f, by, p, r) { const eat = w.shots.filter(q => q.by !== by && S.hyp(q.x - p.x, q.z - p.z) < r); if (!eat.length) return; w.shots = w.shots.filter(q => !eat.includes(q)); ev(S, w, 'gulp', f, { cx: p.x, cz: p.z, n: 1 }); }
// เส้นที่กำลังวาดหรือหลับอยู่
function asleep(S, w, f) {
  const k = f.k, M = S.Math, n = k.ln; if (!n) { k.hits = []; return; } const mid = spot(M, n, long(M, n) * .5); if (S.still(w, f, mid.x, mid.z)) return;
  const grow = n.g < GROW, a = drawn(M, n); if (grow) n.g++; const b = drawn(M, n); if (n.t++ > LIFE) { ev(S, w, 'dried', f, { cx: mid.x, cz: mid.z, n: segs(n) }); k.ln = null; return; }
  if (grow) swallow(S, w, f, f.id, spot(M, n, b), 1); // ปาดทับคลื่นที่ยิงมา ลบหายไปด้วย
  for (const q of w.shots) if (q.by !== f.id) { const p = near(M, n, q.x, q.z, 0, b); if (p.d < .4) { swallow(S, w, f, f.id, p, .5); break; } }
  for (const o of w.f) {
    if (o === f || o.out) continue; const p = near(M, n, o.x, o.z, 0, b), on = k.hits.includes(o.id); if (p.d > .75) { if (on) k.hits = k.hits.filter(i => i !== o.id); continue; } if (on || o.y > .25) continue;
    if (grow && p.d < .55 && p.u > a - .35) { k.hits.push(o.id); const e = spot(M, n, p.u); const again = segs(n) < 2 && k.ik.some(i => i.by === o.id); k.ik = [...k.ik.filter(i => i.by !== o.id), { by: o.id, t: 150 }]; S.touchHit(w, f, o, S.MOVES[again ? 'loong_t1' : 'loong_t'], o.x, o.z, e.dx, e.dz); continue; }
    if (p.d > WET || S.safe(o)) continue;
    if (o.st === 'run') { const v = S.hyp(o.vx, o.vz) || 1; cut(S, w, f, o, p.u, 0); S.set(o, 'hurt'); o.stun = 17; o.react = 'spin'; o.vx *= 7.5 / v; o.vz *= 7.5 / v; if (k.ln) k.hits.push(o.id); ev(S, w, 'slip', f, { to: o.id, cx: o.x, cz: o.z }); if (!k.ln) return; } // วิ่งเหยียบ: เส้นขาด คนลื่น
    else if (BITES.includes(o.st)) { k.hits.push(o.id); const v = S.hyp(o.vx, o.vz), dx = v > .4 ? -o.vx / v : (o.x - p.x) / (p.d || 1), dz = v > .4 ? -o.vz / v : (o.z - p.z) / (p.d || 1), l = S.hyp(dx, dz) || 1; ev(S, w, 'nip', f, { to: o.id, cx: p.x, cz: p.z }); S.touchHit(w, f, o, S.MOVES.loong_z, o.x, o.z, dx / l, dz / l); } // เดินเหยียบ: ละเมองับ ดันกลับทางเดิม
  }
}
// เกินสองคน: ตัวในหมึกจางลง โดนแล้วเจ็บน้อยลง (กระเด็นเท่าเดิม)   ตะลุมบอนไม่มีใครตามเล่นงานคนวาดตลอด เขาจึงได้วาดสบายกว่าตอนสู้สองคน   สู้สองคนไม่เปลี่ยน
const THIN = .4, beast = (S, w, b) => { const m = S.MOVES[BEAST[b]]; return S.many(w) ? { ...m, dmg: m.dmg * THIN } : m; };
// ตัวที่ตื่นแล้ว
function run(S, w, f) {
  const k = f.k, M = S.Math, W = k.w, at = spot(M, W, W.u); if (S.still(w, f, at.x, at.z)) return; W.t++; if (W.t <= RISE[W.b] || W.t <= 0) { if (W.t === 0 && W.big) ev(S, w, 'open', f, { cx: W.x[0], cz: W.z[0] }); return; }
  const own = w.f.find(o => o.id === W.by) || f, T = S.prey(w, own); let L = long(M, W);
  if (!W.lk && L - W.u < (W.big ? 5 : LOCK)) { // ล็อกทางช่วงสุดท้าย   ไพ่ตาย: ผ่ากลางวงผ่านตัวเขา
    W.lk = 1; const e = spot(M, W, 1e9); let a, l; if (W.big) { a = M.atan2(T && !T.out ? T.x - e.x : -e.x, T && !T.out ? T.z - e.z : -e.z); const c = M.atan2(-e.x, -e.z), r = S.wrap(a - c); a = c + M.max(-.6, M.min(.6, r)); l = S.hyp(e.x, e.z) * 2 * M.cos(a - c) + 1; } else { a = T && !T.out ? aimed(M, W.b < 3 ? { x: W.x, z: W.z } : W, T).a : M.atan2(e.dx, e.dz); l = LEAP[W.b]; }
    W.x = [...W.x, e.x + M.sin(a) * l]; W.z = [...W.z, e.z + M.cos(a) * l]; W.c = L; ev(S, w, 'leap', f, { cx: e.x, cz: e.z, dir: a, l, n: W.b }); L += l;
  }
  const u0 = W.u; W.u = M.min(L, W.u + (W.big ? RUSH : SPEED[W.b]) / S.HZ); const p = spot(M, W, W.u); W.px = p.x; W.pz = p.z; const fat = W.big ? .95 : FAT[W.b]; if (W.big && W.lk === 1 && W.u > W.c) { W.lk = 2; W.hits = []; ev(S, w, 'cross', f, { cx: p.x, cz: p.z, dx: p.dx, dz: p.dz }); }
  swallow(S, w, f, W.by, p, fat + .5); // กินของที่ยิงสวนมา
  for (const o of w.f) {
    if (o.out || W.hits.includes(o.id) || o.y > (W.big ? 1.5 : W.b > 2 ? 1.1 : .75) || near(M, W, o.x, o.z, M.max(0, u0 - .35), W.u).d > fat || S.safe(o)) continue; W.hits.push(o.id);
    if (o === own) { if (W.big || W.u < 1 || !FLAT.includes(o.st) || o.st === 'atk' && o.move === 'loong_r') continue; S.cost(w, o, 3); S.set(o, 'hurt'); o.stun = 26; o.react = 'spin'; o.vx = p.dx * 4; o.vz = p.dz * 4; o.y = 0; ev(S, w, 'self', f, { to: o.id, cx: o.x, cz: o.z, n: W.b }); continue; } // ไม่สนว่าใครวาด
    const r = S.touchHit(w, own, o, W.big ? S.MOVES.loong_uc : beast(S, w, W.b), p.x, p.z, p.dx, p.dz);
    if (W.big) continue; if (r === 'reflect') { back(S, w, f, o); return; } if (r === 'absorb') { ink.steal(S, w, o, W.n); ev(S, w, 'take', f, { to: o.id, cx: p.x, cz: p.z, n: W.n }); k.w = null; return; } if (r === 'block') { drop(S, w, f, p.x - p.dx * .9, p.z - p.dz * .9); return; }
    if (r === 'hit' && !W.ok) { W.ok = 1; if (own === f && W.b > 1) ink.give(S, w, f, W.n); W.n = 0; ev(S, w, 'home', f, { to: o.id, cx: p.x, cz: p.z, n: W.b }); }
  }
  if (W.u >= L) W.big ? (k.w = null, ev(S, w, 'done', f)) : drop(S, w, f);
}
for (const m of Object.values(LOONG.moves)) if (!/_(1|2|3|d|g2)$/.test('' + Object.keys(LOONG.moves).find(k => LOONG.moves[k] === m))) m.notrail = 1;
// บอตวาดขีดนี้ไปทางไหน: ปกติวาดตรงไปหาเขา (เขาขยับตลอด เส้นจึงหักเอง)   ถ้าปลายจะตกขอบ ข้ามช่องว่าง หรือเส้นผ่านตัวเอง หักหามุมใกล้สุดที่ไม่เป็น   คืนมุม หรือ null = วาดตรง
// เคยลองให้คิดล่วงหน้า วาดอ้อมแล้วหักเข้าหา: ดูฉลาดกว่าแต่แพ้บ่อยขึ้น เพราะปลายพู่กันไม่สาดโดนเขา
const TRY_ = [0, .35, -.35, .7, -.7, 1.05, -1.05, 1.4, -1.4];
export function plan(w, me, s) {
  const M = Math, n = me.k.ln, x = n ? n.x.at(-1) : me.x + M.sin(me.face) * .7, z = n ? n.z.at(-1) : me.z + M.cos(me.face) * .7, base = M.atan2(s.x - x, s.z - z), d = M.hypot(s.x - x, s.z - z);
  for (const off of TRY_) {
    const a = base + off, l = off ? SEG : M.max(1.5, M.min(SEG, d - .2)), X = x + M.sin(a) * l, Z = z + M.cos(a) * l, own = n && near(M, { x: [x, X], z: [z, Z] }, me.x, me.z).d < .8;
    if (!own && eyes.rad(w, X, Z) < w.R - .4 && eyes.rad(w, (x + X) / 2, (z + Z) / 2) < w.R) return off ? a : null;
  }
  return null;
}
LOONG.bot = {
  near: 1.6, range: true, rush: .12, three: .42, one: .14, flee: 3.1, // three/one = อยากวาดสามขีด/ขีดเดียวบ่อยแค่ไหน   flee = ใกล้กว่านี้ถอยไปหาที่วาด
  think(c) {
    const { w, me, q, b, L, s, d, r, nx, nz, hx, hz, R, go } = c, k = me.k, n = k.ln, pips = w.mana ? Math.floor(me.mp / PIP) : 9, down = ['down', 'air', 'rise'].includes(s.st), hot = s.st === 'atk' && s.t < (c.S.MOVES[s.move].to || 0) + 2;
    if (d < 1.9 && s.st === 'atk' && b.gk !== s.seq) { b.gk = s.seq; const x = R(); if (x < L.block * .16) { q.guard = q.atk = true; return true; } if (x < L.block * .24) { q.guard = q.skill = true; return true; } }
    if (me.ult >= 100 && d > 2 && !hot && R() < L.rate) { q.ult = true; return true; }
    if (!['idle', 'walk', 'run'].includes(me.st)) return false;
    if (!n) { b.lk = 0; if (b.want === undefined || b.did) { const x = R(); b.want = x < LOONG.bot.one ? 1 : x > 1 - LOONG.bot.three ? 3 : 2; b.did = 0; } } else b.did = 1;
    const calm = d > 2.45 && !(hot && d < 3.2), side = b.os ||= R() < .5 ? 1 : -1;
    if (n && calm) {
      const a = aimed(Math, n, s), z = segs(n), full = z >= 3 || !pips, ready = z >= b.want || full, on = near(Math, n, s.x, s.z), lies = on.d < FAT[Math.min(3, z)] - .1 && on.u > .8; // เห็นเขาช้ากว่าจริง จึงเล็งพลาดได้เหมือนคน
      if ((a.hit || lies) && ready && !down && R() < L.rate * 2.6) { q.skill = true; b.dot = 1; return true; }
      if (!full && !a.hit && R() < L.rate * 1.7 || !full && z < b.want && R() < L.rate * 1.7) { q.skill = true; b.dot = 0; return true; }
      if (full && !a.hit && a.d > 4 && R() < L.rate * .35) { q.guard = q.skill = true; return true; } // เขาไปไกลจากปลายเส้นแล้ว ม้วนเก็บ
      if (full && !a.hit && a.d < 3.4 && s.st !== 'guard' && R() < L.rate * .25) { q.skill = true; b.dot = 1; return true; }
    }
    if (!n && calm && pips > 1 && d < 9 && R() < L.rate * 1.8) { q.skill = true; b.dot = 0; return true; }
    const p = k.pr.find(p => Math.hypot(p.x - me.x, p.z - me.z) < Math.hypot(p.x - s.x, p.z - s.z) + .4); if (p && d > 1.7) { const x = p.x - me.x, z = p.z - me.z, l = Math.hypot(x, z) || 1; go(x / l, z / l, l > 2); return true; }
    if (d < 2.2 && d > 1.2 && me.st === 'run' && R() < L.rate * .5) { q.atk = true; go(nx, nz, true); return true; }
    if (d < 1.9 && !down) return false; // ชิดตัว: ปัดให้กระเด็นก่อน
    if (d < LOONG.bot.flee || down && d < 4) { if (r > w.R - 2 && R() < .1) b.os = -side; const e = r > w.R - 2.6 ? .9 : .15; go(-nx * .8 + nz * side * .6 + hx * e, -nz * .8 - nx * side * .6 + hz * e, d < 2.6); return true; }
    if (d < 6.5) { if (R() < .012) b.os = -side; const e = r > w.R - 2.4 ? .8 : 0, a = d > 5 ? .5 : 0; go(nz * side * .6 + nx * a + hx * e, -nx * side * .6 + nz * a + hz * e); return true; } // เดินวนรอ
    return false;
  },
  atk({ w, me, s, q, b, go }) {
    if (me.move !== 'loong_s') return; q.skillHeld = !!b.dot; if (b.dot) return; if (b.ps !== me.seq && me.t > 8) { b.ps = me.seq; b.pa = plan(w, me, s); } if (b.ps === me.seq && b.pa !== null && me.t > 8) go(Math.sin(b.pa), Math.cos(b.pa));
  },
  air({ w, me, q, d, L, R }) { if (me.t > 6 && d < 2.6 && R() < .3 * L.spice) { q[(!w.mana || me.mp >= 2 * PIP) && R() < .5 ? 'skill' : 'atk'] = true; return true; } return false; },
  // คนที่สู้กับพู่กัน: ฟาดเส้นให้ขาด โดดข้าม หรืออ้อมเข้าไป   b.force = บังคับคำตอบ (ใช้วัดผล)
  fear(c) {
    const { w, me, o, q, b, L, s, d, r, nx, nz, hx, hz, R, go } = c, k = o.k, free = ['idle', 'walk', 'run'].includes(me.st); if (!k) return false; const see = Math.round(L.see * .7), W = k.w, e = r > w.R - 1.8 ? .8 : 0;
    if (W && W.by !== me.id && (W.t > (W.big ? -34 + see : 2) || b.wk === W.x[0])) {
      const m = near(Math, W, me.x, me.z, Math.max(0, W.u - .3)), end = spot(Math, W, 1e9), t = Math.max(0, m.u - W.u) / (W.big ? RUSH : SPEED[W.b]) * 60; let x = me.x - m.x, z = me.z - m.z, dist = m.d; if (!W.lk && !W.big) { const A = aimed(Math, W, me); if (A.hit) { dist = 0; x = Math.cos(A.a) * (b.os || 1); z = -Math.sin(A.a) * (b.os || 1); } }
      if (dist < (W.big ? 1.6 : FAT[W.b] + .5) && t < 60) {
        if (b.wa !== W.x[1] + W.b) { b.wa = W.x[1] + W.b; const v = R(); b.wc = v < L.block * .5 ? 'guard' : v < L.block * .5 + .45 * L.spice + .15 ? 'step' : 'none'; }
        if (b.wc === 'guard' && !W.big && W.b < 3 && free) { if (t < 22) { if (me.item === 'umb' && R() < .4) q.atk = true; q.guard = true; b.held = 12; return true; } }
        if (b.wc !== 'none') { const l = Math.hypot(x, z); if (l < .1) { x = end.dz * (b.os || 1); z = -end.dx * (b.os || 1); } const h = Math.hypot(x, z) || 1; go(x / h + hx * e, z / h + hz * e, true); return true; }
      }
    }
    if (!free) return false;
    const p = k.pr.find(p => Math.hypot(p.x - me.x, p.z - me.z) < 3 && p.t > see); if (p && d > 1.6) { const x = p.x - me.x, z = p.z - me.z, l = Math.hypot(x, z) || 1; go(x / l, z / l, l > 1.6); return true; }
    const n = k.ln; if (!n || n.g < GROW && n.t < see) return false;
    if (s.st === 'atk' && s.move === 'loong_e' || o.st === 'atk' && o.move === 'loong_s' && segs(n) > 1 && o.t > see) { if (b.dq !== o.seq) { b.dq = o.seq; b.dd = R() < L.block + .2; b.ds = R() < .5 ? 1 : -1; } const a = aimed(Math, n, me); if (b.dd && a.hit) { go(Math.cos(a.a) * b.ds + hx * e, -Math.sin(a.a) * b.ds + hz * e, true); return true; } } // เขาชูพู่กัน: ออกข้างปลายเส้น
    const key = n.x[0] + segs(n) * 97; if (b.lq !== key) { b.lq = key; const v = R(); if (b.lk0 !== n.x[0]) { b.lk0 = n.x[0]; b.la = b.force || (v < .1 + L.spice * .3 ? 'cut' : v < .75 ? 'jump' : v < .85 ? 'dash' : 'round'); } }
    if (n.t < see) return false; const m = near(Math, n, me.x, me.z), x = m.x - me.x, z = m.z - me.z, l = Math.hypot(x, z) || .01, toward = (x * nx + z * nz) / l;
    if (b.la === 'cut' && m.d < 3.4 && d > 1.4) { if (m.d < 1.4 && me.st !== 'run') { if (m.d < .5) { go(-x / l * .5, -z / l * .5); if (R() < .3) q.atk = true; return true; } q.atk = R() < L.rate * 5; go(x / l * .4, z / l * .4); return true; } go(x / l, z / l, m.d > 2.2); return true; }
    if (m.d < 1 && toward > .3 && d > 1.4) { if (b.la === 'jump' && m.d > .35) { if (R() < .3) { q.jump = true; go(nx, nz, me.st === 'run'); return true; } go(nx * .3, nz * .3); return true; } if (b.la === 'dash') { go(nx, nz, true); return true; } const t = m.u < long(Math, n) * .5 ? -1 : 1, g = spot(Math, n, m.u); go(g.dx * t - x / l * .4 + hx * e, g.dz * t - z / l * .4 + hz * e); return true; }
    return false;
  },
};
export default LOONG;
