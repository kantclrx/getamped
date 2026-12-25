// มีดตราวาร์ป: ปักมีดติดยันต์ไว้ในสนาม แล้ววาร์ปไปหามีดเล่มที่ชี้ เส้นที่วาร์ปผ่านคมเหมือนใบมีด วางจุดดีๆ ก็ฟันได้โดยไม่ต้องเข้าใกล้
// มีดมี 3 เล่ม m = [x, z, dx, dz, สถานะ, เวลา]   สถานะ 0 กำลังบิน 1 ปักอยู่ 2 โดนเตะไถลไป 3 หลุดขอบ ลอยอยู่เหนือเหว
import { eyes } from '../maps.js';
export const KNIVES = 3, TAG = 200, LOCK = 8, HOLD_POSE = 28, POSE = 110, STEP = 8, FLY = 22, BACK_T = 100; // แปะหลังอยู่นานเท่านี้ / ล็อกจุดหมายก่อนวาร์ปกี่ tick / อัลติ: ค้างท่ากี่ tick เวลาที่เริ่มค้าง เวลาต่อหนึ่งเส้น / มีดบินนานสุด / กระดาษที่จุดเดิมอยู่นานเท่านี้
const V = 15, BASE = { atk: 'seal_1', skill: 'seal_t', hold: 'seal_w', dash: 'seal_d', rskill: 'seal_r', jatk: 'seal_j', jskill: 'seal_v', gatk: 'seal_g', gskill: 'bq', ult: 'seal_u' };
const WARPS = ['seal_w', 'seal_h', 'seal_v'], T_TAG = 8, T_HOME = 9; // เลขปลายทางพิเศษ: หลังคนโดนแปะ / จุดที่เพิ่งจากมา

const out = f => f.k.m.length + (f.k.tag > 0 ? 1 : 0), left = f => KNIVES - out(f); // มีดที่เหลือในมือ
const owner = f => f.k.by;
const taken = (S, w, f) => f.k.tag > 0 ? w.f[owner(f)] : null;
// จุดที่วาร์ปไปได้ทั้งหมด [เลข, x, z]
function spots(S, w, f, home) {
  const k = f.k, r = []; k.m.forEach((p, i) => { if (p[4] > 0) r.push([i, p[0], p[1]]); });
  const o = taken(S, w, f); if (o && !o.out && !['fall', 'ledge', 'climb'].includes(o.st)) { const [x, z] = S.inside(w, o.x - S.Math.sin(o.face) * 1.15, o.z - S.Math.cos(o.face) * 1.15, .15); r.push([T_TAG, x, z]); }
  if (home && k.o > 0) r.push([T_HOME, k.ox, k.oz]); return r;
}
// ชี้จอยไปทางไหน ไปเล่มนั้น ไม่ชี้ = คนที่แปะไว้ก่อน แล้วจึงมีดเล่มที่ใกล้คู่ต่อสู้ที่สุด
function choose(S, w, f, u, home) {
  const L = spots(S, w, f, home); if (!L.length) return null; const o = S.nearest(w, f); let best = null, bs = -1e9;
  for (const p of L) {
    const dx = p[1] - f.x, dz = p[2] - f.z, d = S.hyp(dx, dz) || .01, s = u.mag > .3 ? (dx * u.ix + dz * u.iz) / d * 4 - d * .02 : p[0] === T_TAG ? 50 : p[0] === T_HOME ? -50 : -(o ? S.hyp(p[1] - o.x, p[2] - o.z) : d);
    if (s > bs) { bs = s; best = p; }
  }
  return best;
}
const segDist = (S, ax, az, bx, bz, x, z) => { const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz || 1, t = S.Math.max(0, S.Math.min(1, ((x - ax) * dx + (z - az) * dz) / l)); return S.hyp(ax + dx * t - x, az + dz * t - z); };
// วาร์ป: ตัวหายไปโผล่ที่จุดหมาย ใครขวางเส้นโดนกรีด (ไปหลังคนโดนแปะไม่กรีด เพราะได้ตำแหน่งไปแล้ว)
function blink(S, w, f, m, x, z, cut) {
  const k = f.k, ax = f.x, az = f.z, dx = x - ax, dz = z - az, d = S.hyp(dx, dz) || .01; k.ox = ax; k.oz = az; k.o = BACK_T; if (S.rad(w, ax, az) > w.R) k.o = 0;
  f.x = x; f.z = z; f.vx = f.vz = 0; f.serial++; S.emit(w, 'seal.blink', { id: f.id, ax, az, x, z, jump: 1, cut: cut ? 1 : 0 });
  if (cut && d > 1.2) for (const o of S.foes(w, f)) if (!S.safe(o) && o.y < 1.6 && segDist(S, ax, az, x, z, o.x, o.z) < .85) { S.touchHit(w, f, o, m, o.x, o.z, dx / d, dz / d); f.hits.push(o.id); }
  const o = S.nearest(w, f); if (o) f.face = S.dirTo(f, o);
}
function use(S, w, f, i) { const k = f.k; if (i === T_TAG) { S.look(w, f, w.f[k.by]); k.tag = 0; k.by = -1; } else if (i === T_HOME) k.o = 0; else k.m.splice(i, 1); }
function throwOne(S, w, f, face, t = 0) { const x = S.Math.sin(face), z = S.Math.cos(face); f.k.m.push([f.x + x * .6, f.z + z * .6, x, z, 0, t]); S.emit(w, 'seal.throw', { id: f.id, x: f.x + x * .6, z: f.z + z * .6, dx: x, dz: z }); }
function stick(S, w, f, o) { const k = f.k; if (k.tag > 0 && (k.by === o.id || !S.many(w))) { k.tag = TAG; return; } k.tag = TAG; k.by = o.id; S.emit(w, 'seal.stick', { id: f.id, to: o.id, x: o.x, z: o.z }); }
// ลำดับเส้นอัลติ: จากตัวเรา ไปเล่มใกล้สุดเรื่อยๆ แล้ววนกลับจุดเริ่ม   ไม่มีมีดเลย = เส้นเดียวพุ่งผ่านคู่ต่อสู้
function route(S, w, f) {
  const pts = f.k.m.filter(p => p[4] === 1).map(p => [p[0], p[1]]), L = [[f.x, f.z]]; let c = L[0];
  while (pts.length) { let b = 0; for (let i = 1; i < pts.length; i++) if (S.hyp(pts[i][0] - c[0], pts[i][1] - c[1]) < S.hyp(pts[b][0] - c[0], pts[b][1] - c[1])) b = i; c = pts.splice(b, 1)[0]; L.push(c); }
  if (L.length > 1) L.push([f.x, f.z]); else { const o = S.nearest(w, f), a = o ? S.dirTo(f, o) : f.face, d = o ? S.Math.min(7, S.hyp(o.x - f.x, o.z - f.z) + 2) : 4; L.push(S.inside(w, f.x + S.Math.sin(a) * d, f.z + S.Math.cos(a) * d, .4)); }
  return L;
}
function within(L, x, z) { let c = false; for (let i = 0, j = L.length - 1; i < L.length; j = i++) if ((L[i][1] > z) !== (L[j][1] > z) && x < (L[j][0] - L[i][0]) * (z - L[i][1]) / (L[j][1] - L[i][1]) + L[i][0]) c = !c; return c; }

export default {
  mana: { cost: { seal_w: 0, seal_v: 1, seal_r: 1 } }, // จ่ายตอนปามีดแล้ว วาร์ปไปเก็บไม่คิดซ้ำ
  id: 'seal',
  item: {
    name: 'มีดตราวาร์ป', style: 'สายวางเส้น', range: 'ผสม', quirk: 'สกิล=ปักมีด กดค้าง=วาร์ปไปเล่มที่ชี้ ใครขวางเส้นโดนฟัน แต่ระวังโดนเตะมีดตกขอบ',
    slots: { ...BASE },
  },
  weak: [
    { text: 'เส้นแดงโผล่เมื่อไรให้ก้าวออกข้าง แล้วไปตีตรงมีดที่สว่าง', on: ['seal_w', 'seal_h'], cue: 'หลบเส้น!' },
    { text: 'เขามีมีดแค่สามเล่ม ปักหมดมือแล้วปาไม่ได้อีก รีบเข้าไปตีตอนนั้น' },
    { text: 'ตอนเขาคุกเข่าง้างตรา ตีให้โดนตัวก่อน เส้นทั้งหมดจะหายไป', on: ['seal_u'], cue: 'ตีเขาเลย!' },
  ],
  moves: {
    seal_1: { light: 1, name: 'กรีดไว', from: 4, to: 6, next: 9, len: 23, dmg: 4, reach: 1.18, step: 3.6, push: 2.2, stun: 24, react: 'headL', chain: 'seal_2' },
    seal_2: { light: 1, sub: 1, name: 'กรีดกลับ', from: 5, to: 7, next: 11, len: 24, dmg: 6, reach: 1.2, step: 3.6, push: 2.4, stun: 26, react: 'headR', chain: 'seal_3' },
    seal_3: { light: 1, sub: 1, name: 'หมุนตัวแทง', from: 8, to: 11, next: 99, len: 38, dmg: 9, lv: 2, reach: 1.4, step: 5, push: 9, up: 3.6, react: 'blast' },
    seal_t: { light: 1, name: 'ปักมีดตรา', from: 15, to: 15, next: 99, len: 39, dmg: 8, push: 2.5, stun: 22, react: 'gut', aim: 1, hold: 'seal_w' },
    seal_c: { skill: 1, name: 'แปะยันต์ใส่หน้า', lv: 2, from: 20, to: 23, next: 99, len: 52, dmg: 9, reach: 1.3, step: 3, push: 7, up: 3, react: 'headL', hold: 'seal_w' },
    seal_w: { light: 1, name: 'วาร์ปไปหามีด', lv: 2, from: 18, to: 18, next: 99, len: 36, dmg: 13, push: 5, up: 4.4, react: 'launch' },
    seal_h: { light: 1, sub: 1, name: 'วาร์ปต่อ', lv: 2, from: 12, to: 12, next: 99, len: 32, dmg: 9, push: 4, up: 4.4, react: 'launch' },
    seal_x: { light: 1, sub: 1, name: 'ฟันตอนโผล่', lv: 2, from: 9, to: 12, next: 99, len: 32, dmg: 12, reach: 1.55, step: 6, push: 8, up: 3.8, react: 'blast' },
    seal_p: { light: 1, sub: 1, name: 'สะกิดไหล่', from: 12, to: 14, next: 18, len: 36, dmg: 1, reach: 1.1, step: 2, push: .2, stun: 34, react: 'gut', chain: 'seal_1' },
    seal_d: { light: 1, name: 'วิ่งแปะตรา', from: 7, to: 13, next: 99, len: 32, dmg: 8, reach: 1.25, step: 9.5, push: 5, stun: 24, react: 'spin' },
    seal_r: { light: 1, name: 'ขว้างแล้วตามไป', lv: 2, from: 17, to: 17, next: 99, len: 62, dmg: 7, push: 5, up: 4.2, react: 'launch', aim: 1 },
    seal_j: { light: 1, air: 1, name: 'ปามีดลงพื้น', from: 8, to: 8, next: 99, len: 60, dmg: 5, push: 3, stun: 24, react: 'gut', land: 8 },
    seal_v: { light: 1, air: 1, name: 'วาร์ปกลางอากาศ', lv: 2, from: 12, to: 12, next: 99, len: 60, dmg: 7, push: 4, up: 4.4, react: 'launch', land: 14 },
    seal_g: { light: 1, name: 'ตุ๊กตากระดาษ', parry: { win: 13, to: 'seal_g2' }, len: 50 },
    seal_g2: { light: 1, sub: 1, name: 'ตุ๊กตากระดาษ', lv: 2, from: 10, to: 14, next: 99, len: 32, dmg: 10, reach: 1.6, step: 5, push: 8, up: 4, react: 'blast' },
    seal_u: { skill: 1, name: 'ตัดเส้นตรา', lv: 4, from: 24, to: 24, next: 99, len: 156, dmg: 14, push: 9, up: 7, react: 'launch', ult: 1, inv: [24, 32] },
  },
  // คำอธิบายให้คนเล่น กับฉากสาธิต (วิธีเขียนอยู่ใน docs/kits.md)
  guide: {
    rule: 'ปามีดไปปักไว้ก่อน แล้ววาร์ปไปหามีด ใครยืนขวางระหว่างเรากับมีดโดนฟัน',
    tips: {
      seal_1: ['กดรัวฟันสามที เร็วมาก ทีสุดท้ายเขากระเด็น', 'ใช้ตอนยืนใกล้กัน'],
      seal_t: ['ปามีดไปปักพื้น มีสามเล่ม โดนตัวเขาจะติดตราที่หลัง', 'ใช้ปักไว้เป็นจุดวาร์ป เดินทับมีดเพื่อเก็บคืน'],
      seal_c: ['แปะยันต์ใส่หน้า ทะลุกัน แล้วเขาติดตราที่หลัง', 'ใช้ตอนเขายืนกันอยู่ติดตัวเรา'],
      seal_w: ['วาร์ปไปหามีดหรือไปหลังคนติดตรา ฟันคนที่ขวางทาง', 'ใช้ตอนเขายืนคั่นระหว่างเรากับมีด กดทิศเพื่อเลือกเล่ม'],
      seal_x: ['โผล่แล้วฟันซ้ำทันที เขากระเด็น', 'ใช้ทุกครั้งที่วาร์ปไปโผล่ใกล้เขา'],
      seal_p: ['สะกิดไหล่ให้เขาหันมา แล้วกดตีรัวต่อได้เลย', 'ใช้ตอนวาร์ปไปหลังคนที่ติดตรา'],
      seal_h: ['วาร์ปต่อไปหามีดเล่มถัดไป ฟันระหว่างทางอีก', 'ใช้ตอนมีมีดปักไว้หลายเล่ม'],
      seal_d: ['วิ่งเฉียดเอาตราไปแปะหลังเขา เขาหมุนติ้ว', 'ใช้เปิดก่อน แล้วกดสกิลค้างเพื่อวาร์ปไปหลังเขา'],
      seal_r: ['ปามีดแล้ววาร์ปตามไปทันที', 'ใช้ตอนเขาอยู่ไกล อยากเข้าถึงตัวเลย'],
      seal_j: ['ปามีดเฉียงลงพื้น แล้วเราเด้งถอยหลัง', 'ใช้ตอนเขาอยู่ข้างล่าง ถ้ามีดหมดจะเป็นเตะแทน'],
      seal_v: ['วาร์ปกลางอากาศไปหามีดที่ปักไว้', 'ใช้หนีหรือพุ่งเข้าหา ถ้ายังไม่ปักมีด จะปาลงพื้นแทน'],
      seal_g: ['ตั้งท่ารอ เขาตีโดนตุ๊กตากระดาษ เราไปแทงข้างหลัง', 'ใช้ตอนเขาเข้ามาตี รับท่าหนักไม่ได้'],
      seal_u: ['ฟันตามเส้นที่ลากผ่านมีดทุกเล่ม คนในวงก็โดน', 'ใช้ตอนปักมีดครบสามเล่มล้อมเขา ยิ่งเยอะยิ่งแรง'],
    },
    more: [
      ['สกิล ตอนอยู่ติดตัวเขา', 'seal_c', { gap: 1.2, foe: '0-80 guard' }],
      ['วาร์ปแล้วกดตี', 'seal_x', { gap: 1.6, me: '10-40 skill, 45 atk', set(f, o) { f.k.m = [[o.x + 1.2, 0, 0, 1, 1, 60]]; } }],
      ['วาร์ปไปหลังเขาแล้วกดตี', 'seal_p', { gap: 3, me: '10-40 skill, 46 atk, 60-90 mash', set(f, o) { f.k.tag = 200; f.k.by = o.id; } }],
      ['วาร์ปแล้วกดสกิล', 'seal_h', { gap: 2, me: '10-40 skill, 48 skill', set(f, o) { f.k.m = [[o.x + 1.2, 0, 0, 1, 1, 60], [-1.5, 1.6, 0, 1, 1, 60]]; } }],
    ],
    show: {
      seal_t: { gap: 3.6 }, seal_w: { gap: 2, set(f, o) { f.k.m = [[o.x + 1.4, 0, 0, 1, 1, 60]]; } }, seal_r: { gap: 3.8 }, seal_v: { gap: 1.8, set(f, o) { f.k.m = [[o.x + 1.4, 0, 0, 1, 1, 60]]; } },
      seal_u: { gap: 2.4, set(f, o) { f.k.m = [[o.x - 1, -1.5, 0, 1, 1, 60], [o.x + 1.4, 0, 0, 1, 1, 60], [o.x - 1, 1.5, 0, 1, 1, 60]]; } },
    },
  },
  state: () => ({ m: [], by: -1, tag: 0, ox: 0, oz: 0, o: 0, to: -1, tx: 0, tz: 0, c: 0, at: 0, fc: 0, l: [], u: 0 }), // by tag = คนที่โดนแปะหลัง  o = กระดาษที่จุดเดิม  to = ปลายทางที่เล็งอยู่  c = วาร์ปต่อกันกี่ครั้ง  at = โผล่หลังคนโดนแปะ  fc = ยันต์แปะอยู่ที่หน้า  l u = เส้นอัลติ
  pick(S, w, f, id) {
    if (id === 'seal_t' && left(f) > 0) { const o = S.nearest(w, f); if (o && !S.safe(o) && o.y < .4 && S.hyp(o.x - f.x, o.z - f.z) < 1.65) return 'seal_c'; } // ประชิดตัว ขว้างไม่ทัน แปะใส่หน้าเลย
    if (id === 'seal_t' && left(f) < 1) return spots(S, w, f).length ? 'seal_w' : id;
    if (id === 'seal_r' && left(f) < 1) return 'seal_w';
    if (id === 'seal_j' && left(f) < 1) return 'kick';
  },
  hold: (S, w, f, m) => (m.id === 'seal_t' || m.id === 'seal_c') && spots(S, w, f).length > 0,
  act(S, w, f, q, m, u) {
    const k = f.k, id = f.move, t = f.t;
    if (id === 'seal_t' && t === m.from && left(f) > 0) throwOne(S, w, f, f.face);
    if (WARPS.includes(id)) {
      const air = id === 'seal_v'; if (t <= 5 && id !== 'seal_h') k.c = 0; if (t < 6) k.at = 0;
      if (t < m.from - LOCK || k.to < 0) { const p = choose(S, w, f, u, id === 'seal_h'); k.to = p ? p[0] : -1; }
      const p = k.to < 0 ? null : spots(S, w, f, true).find(p => p[0] === k.to); if (t < m.from) { if (p) { k.tx = p[1]; k.tz = p[2]; } else k.to = -1; if (air) { u.drag(.8); f.vy = .2 + S.GRAV / S.HZ; } }
      if (t === m.from) {
        if (!p && air && left(f) > 0) { k.to = -1; throwOne(S, w, f, f.face, 11); f.vy = 3; } // ยังไม่มีที่ให้ไป ปามีดลงพื้นไว้ก่อน
        else if (!p) { k.to = -1; S.emit(w, 'fizz', { x: f.x, z: f.z }); }
        else { const tag = k.to === T_TAG, void_ = k.to < T_TAG && k.m[k.to][4] === 3, to = k.to; use(S, w, f, to); k.to = -1; k.c++; k.at = tag ? 1 : 0; blink(S, w, f, m, p[1], p[2], !tag); if (tag) { const o = S.nearest(w, f); if (o) f.face = S.dirTo(f, o); } if (void_) { S.emit(w, 'seal.oops', { id: f.id, x: f.x, z: f.z }); f.y = 0; f.vy = 0; S.set(f, 'fall'); return true; } if (air) { f.y = S.Math.min(f.y, 1); f.vy = -2; } if (f.st !== 'atk') return true; }
      }
      // โผล่แล้ว: ตีต่อ สะกิดไหล่ หรือวาร์ปต่ออีกจุด
      if (!air && t >= m.from + 5) {
        if (f.buf.atk > 0) { S.start(w, f, k.at ? 'seal_p' : 'seal_x', S.NONE); k.at = 0; return true; }
        if (f.buf.skill > 0 && k.c < 4 && t >= m.from + 7 && spots(S, w, f, true).length) { S.start(w, f, 'seal_h', S.NONE); k.to = -1; return true; }
      }
    }
    if (id === 'seal_r') { // ขว้างแล้วตัวตามไปทันที แปะโดนใครก็โผล่หลังคนนั้น
      if (t === m.from && left(f) > 0) throwOne(S, w, f, f.face);
      if (t === m.from + 16) { const i = k.m.length - 1, p = k.m[i]; if (p && p[4] < 2 && p[5] < 20) { k.m.splice(i, 1); const [x, z] = S.inside(w, p[0], p[1], .3); k.c = 1; blink(S, w, f, m, x, z, true); if (f.st !== 'atk') return true; } else if (k.tag > TAG - 18) { const p2 = spots(S, w, f).find(p => p[0] === T_TAG); if (p2) { use(S, w, f, T_TAG); k.at = 1; k.c = 1; blink(S, w, f, m, p2[1], p2[2], false); } } }
      if (t >= m.from + 22 && f.buf.atk > 0) { S.start(w, f, k.at ? 'seal_p' : 'seal_x', S.NONE); k.at = 0; return true; }
      if (t < 5) k.at = 0;
    }
    if (id === 'seal_j' && t === m.from && left(f) > 0) { throwOne(S, w, f, f.face, 11); f.vx = -S.Math.sin(f.face) * 3; f.vz = -S.Math.cos(f.face) * 3; f.vy = 4.5; }
    if (id === 'seal_g2' && t === 1) { const o = S.nearest(w, f); if (o) { const ax = f.x, az = f.z, [x, z] = S.inside(w, o.x - S.Math.sin(o.face) * 1.2, o.z - S.Math.cos(o.face) * 1.2, .3); S.emit(w, 'seal.doll', { id: f.id, x: ax, z: az, face: f.face }); f.x = x; f.z = z; f.serial++; f.face = S.dirTo(f, o); S.emit(w, 'seal.blink', { id: f.id, ax, az, x, z, jump: 1, cut: 0 }); } }
    if (id === 'seal_u' && t > m.from) {
      const n = k.l.length - 1, i = t - m.from, end = n * STEP; f.vx = f.vz = 0; if (n < 1) { if (t < POSE + HOLD_POSE || t >= m.len) S.set(f, 'idle'); return true; } if (i <= end + 2) f.inv = 2;
      if (i === end + 1) { f.t = POSE; return true; } // ท่าค้างเริ่มที่เวลาเดียวกันเสมอ ไม่ว่าเดินกี่เส้น
      if (t < POSE && i % STEP === 0 && i / STEP <= n) { const p = k.l[i / STEP], a = k.l[i / STEP - 1]; f.x = p[0]; f.z = p[1]; f.serial++; f.face = S.Math.atan2(p[0] - a[0], p[1] - a[1]); k.u = i / STEP; S.emit(w, 'seal.line', { id: f.id, ax: a[0], az: a[1], x: p[0], z: p[1], jump: 1, n: k.u, last: k.u === n ? 1 : 0 }); }
      if (t === POSE + HOLD_POSE) { // กระแทกตราลงพื้น ทุกเส้นตัดพร้อมกัน
        const L = k.l; S.emit(w, 'seal.cut', { id: f.id, x: f.x, z: f.z, n }); k.l = []; k.u = 0;
        for (const o of S.foes(w, f)) { if (S.safe(o) || o.y > 2.2) continue; let c = 0; for (let j = 1; j <= n; j++) if (segDist(S, L[j - 1][0], L[j - 1][1], L[j][0], L[j][1], o.x, o.z) < 1.1) c++; if (!c && n > 2 && within(L, o.x, o.z)) c = 1; if (c) { const a = S.dirTo(f, o); S.touchHit(w, f, o, { ...m, dmg: m.dmg + 3 * (n - 1) }, o.x, o.z, S.Math.sin(a), S.Math.cos(a)); } }
        return true;
      }
      if (t >= m.len) S.set(f, 'idle'); return true;
    }
  },
  flying: f => f.k.m.filter(p => p[4] === 0).map(p => ({ x: p[0], z: p[1], back() { p[4] = 2; p[2] *= -12; p[3] *= -12; p[5] = 0; } })),
  tick(S, w, f) {
    const k = f.k; if (k.o > 0) k.o--;
    if (k.l.length && !(f.st === 'atk' && f.move === 'seal_u')) { k.l = []; k.u = 0; S.emit(w, 'seal.snap', { id: f.id, x: f.x, z: f.z }); }
    if (!(f.st === 'atk' && WARPS.includes(f.move))) k.to = -1;
    if (k.tag > 0) { const o = w.f[k.by]; if (--k.tag === 0 || !o || o.out) { k.tag = 0; k.by = -1; S.emit(w, 'seal.peel', { id: f.id, x: o ? o.x : f.x, z: o ? o.z : f.z }); } }
    for (const p of k.m) {
      if (p[4] === 0 && S.still(w, f, p[0], p[1])) continue; p[5]++;
      if (p[4] === 0) {
        p[0] += p[2] * V / S.HZ; p[1] += p[3] * V / S.HZ;
        for (const e of S.foes(w, f)) {
          if (p[4] || e.y > 1.4 || S.hyp(e.x - p[0], e.z - p[1]) > .62 || S.safe(e)) continue;
          const steep = f.st === 'atk' && ['seal_j', 'seal_v'].includes(f.move), r = S.touchHit(w, f, e, S.MOVES[steep ? 'seal_j' : 'seal_t'], p[0], p[1], p[2], p[3]);
          if (r === 'hit') { p[4] = 9; stick(S, w, f, e); k.fc = 0; } else if (r === 'reflect') { p[4] = 2; p[2] *= -12; p[3] *= -12; p[5] = 0; } else { p[4] = 1; p[5] = 0; S.emit(w, 'seal.plant', { id: f.id, x: p[0], z: p[1] }); }
        }
        const r = S.rad(w, p[0], p[1]); if (p[4] === 0 && (p[5] >= FLY || r > w.R - .25)) { [p[0], p[1]] = S.inside(w, p[0], p[1], .25); p[4] = 1; p[5] = 0; S.emit(w, 'seal.plant', { id: f.id, x: p[0], z: p[1] }); }
      } else if (p[4] === 2) {
        p[0] += p[2] / S.HZ; p[1] += p[3] / S.HZ; p[2] *= .94; p[3] *= .94;
        if (S.rad(w, p[0], p[1]) > w.R + .15) { const [hx, hz] = S.home(w, p[0], p[1]); p[2] = -hx * 1.4; p[3] = -hz * 1.4; p[4] = 3; p[5] = 0; S.emit(w, 'seal.void', { id: f.id, x: p[0], z: p[1] }); }
        else if (p[5] > 40) { p[4] = 1; p[5] = 0; }
      } else if (p[4] === 3) { if (p[5] < 40) { p[0] += p[2] / S.HZ; p[1] += p[3] / S.HZ; } if (p[5] > 200) p[4] = 9; }
      else if (p[4] === 1) {
        const wave = w.shots.find(q => q.by !== f.id && S.hyp(q.x - p[0], q.z - p[1]) < 1.15); if (wave) { p[2] = wave.dx * 11.5; p[3] = wave.dz * 11.5; p[4] = 2; p[5] = 0; S.emit(w, 'seal.kick', { id: f.id, to: wave.by, x: p[0], z: p[1], dx: p[2], dz: p[3] }); continue; } // คลื่นเสียงปัดมีดปลิวได้
        if (S.rad(w, p[0], p[1]) > w.R - .05) [p[0], p[1]] = S.inside(w, p[0], p[1], .1); // สนามหด มีดขยับตาม
        if (p[5] > 30 && S.hyp(p[0] - f.x, p[1] - f.z) < .5 && ['idle', 'walk', 'run'].includes(f.st)) { p[4] = 9; S.emit(w, 'seal.pick', { id: f.id, x: p[0], z: p[1] }); }
      }
    }
    if (k.m.some(p => p[4] === 9)) { if (k.to >= 0 && k.to < T_TAG) { const me = k.m[k.to]; k.to = !me || me[4] === 9 ? -1 : k.to - k.m.slice(0, k.to).filter(p => p[4] === 9).length; } k.m = k.m.filter(p => p[4] !== 9); }
    // ตกขอบอยู่แต่ยังมีมีดปักในสนาม: กดสกิลวาร์ปกลับ ใช้แทนการคว้าขอบ จึงได้ครั้งเดียวเท่ากัน
    if (f.buf.skill > 0 && f.hp > 0 && ((f.st === 'fall' && !f.ledge) || (f.st === 'ledge' && f.t > 6))) {
      const i = k.m.findIndex(p => p[4] === 1); if (i >= 0) { const p = k.m[i]; k.m.splice(i, 1); f.ledge = 1; f.y = 0; f.vy = 0; S.start(w, f, 'seal_h', S.NONE); f.t = 13; k.c = 9; k.to = -1; blink(S, w, f, S.MOVES.seal_h, p[0], p[1], false); k.o = 0; S.emit(w, 'seal.save', { id: f.id, x: f.x, z: f.z }); }
    }
  },
  cast(S, w, f) { const k = f.k; k.l = route(S, w, f); k.u = 0; k.m = k.m.filter(p => p[4] !== 1); S.emit(w, 'seal.seal', { id: f.id, x: f.x, z: f.z, n: k.l.length - 1 }); },
  hit(S, w, f, o, m) {
    if ((m.id === 'seal_d' || m.id === 'seal_c') && left(f) > 0) { stick(S, w, f, o); f.k.fc = m.id === 'seal_c' ? 1 : 0; }
    if (m.id === 'seal_p') { o.face = S.wrap(o.face + S.Math.PI); S.emit(w, 'seal.tap', { id: f.id, to: o.id, x: o.x, z: o.z }); } // หันไปดูผิดทาง
  },
  // มีดที่ปักอยู่โดนเตะกระเด็นไปทางที่คนเตะหันหน้า
  touch(S, w, f, by, m, arc) { for (const p of f.k.m) if ((p[4] === 1 || (p[4] === 2 && p[5] > 12)) && by.y < .8 && arc(p[0], p[1], .35)) { p[2] = S.Math.sin(by.face) * 11.5; p[3] = S.Math.cos(by.face) * 11.5; p[4] = 2; p[5] = 0; by.stop = S.Math.max(by.stop, 3); S.emit(w, 'seal.kick', { id: f.id, to: by.id, x: p[0], z: p[1], dx: p[2], dz: p[3] }); } },
  bait(S, w, f, by) { let b = null, d = 1.8; for (const p of f.k.m) { const l = S.hyp(p[0] - by.x, p[1] - by.z); if (p[4] === 1 && l < d) { d = l; b = p; } } return b ? { x: b[0], z: b[1] } : null; },
  drill(f, o) { f.k.m = [[(f.x + o.x) / 2 + (o.x - f.x), (f.z + o.z) / 2 + (o.z - f.z), 0, 1, 1, 60]]; },
  bot: {
    near: 1.75,
    think(c) {
      const { w, me, o, q, L, d, nx, nz, R, go, b, r, s, hx, hz } = c, k = me.k, n = left(me), up = !['down', 'rise', 'ledge', 'climb', 'air', 'fall'].includes(o.st), A = k.m.filter(p => p[4] === 1);
      if (me.st === 'ledge' || me.st === 'fall') return false;
      // อัลติเต็มแล้ว: ปักให้ได้สองเล่มก่อน แล้วปล่อยตอนเขาอยู่ในวงหรือใกล้เส้น
      if (me.ult >= 100 && A.length > 1 && d > 1.4 && d < 6.5) { const P = [[me.x, me.z], ...A], mx = P.reduce((a, p) => a + p[0], 0) / P.length, mz = P.reduce((a, p) => a + p[1], 0) / P.length; if (Math.hypot(o.x - mx, o.z - mz) < 2.4 && R() < L.rate * 2.5) { q.ult = true; return true; } }
      // เส้นจากเราไปมีดเล่มไหนพาดผ่านตัวเขา
      const line = A.map(p => { const dx = p[0] - me.x, dz = p[1] - me.z, l = Math.hypot(dx, dz) || 1, a = ((o.x - me.x) * dx + (o.z - me.z) * dz) / l, side = Math.abs((o.x - me.x) * dz - (o.z - me.z) * dx) / l; return { p, l, ok: a > .3 && a < l + .4 && side < .55 && l > 1.6 }; }).filter(x => x.ok)[0];
      const warp = p => { b.load = true; b.aim = p ? [p[0], p[1]] : null; q.skill = true; return true; };
      // เขากำลังจะยิงจากไกล: อย่าเพิ่งปามีด วาร์ปหนีหรือกันไว้ก่อน
      if (s.st === 'atk' && d > 2.4 && b.duck !== s.seq) { b.duck = s.seq; const x = R(); if (x < (L.block - .3) * 1.5 && A.length) return warp(null); if (x < (L.block - .3) * 2.9) { b.held = 18; q.guard = true; return true; } }
      if (up && line && d > 1.2 && R() < L.rate * 2.2) return warp(line.p);
      if (up && k.tag > 0 && d > 1.8 && R() < (L.rate - .03) * 1.8) return warp(null);
      if (d < 1.7 && s.st === 'guard') { if (n > 0 && R() < L.rate * 1.6) { b.load = false; q.skill = true; return true; } go(nz * b.strafe * .5 - nx * .3, -nx * b.strafe * .5 - nz * .3); return true; } // เขากันอยู่: แปะใส่หน้า ไม่ตีใส่โล่
      if (d < 1.9 && s.st === 'atk' && b.doll !== s.seq) { b.doll = s.seq; if (R() < L.block * .3) { q.guard = q.atk = true; return true; } }
      if (d < 1.6 && A.length && c.r > w.R - 2 && R() < .10) { const p = A.reduce((a, p) => eyes.rad(w, p[0], p[1]) < eyes.rad(w, a[0], a[1]) ? p : a); return warp(p); } // โดนต้อนริมขอบ หนีไปมีดกลางสนาม
      if (r > w.R - 3.2 && d > 2 && R() < L.block * L.block * 2.4) { const x = hx + nz * b.strafe * .5, z = hz - nx * b.strafe * .5, l = Math.hypot(x, z) || 1; go(x / l, z / l, r < w.R - 1); return true; } // กลับเข้ากลางก่อน
      if (me.st === 'run' && d > 2.6 && d < 5 && n > 0 && R() < L.rate * .6) { q.skill = true; return true; }
      if (d > 2.3 && d < 6.2 && n > 0 && R() < L.rate * (A.length < 2 ? 1.5 : .7)) { b.load = false; q.skill = true; go(nx * .5, nz * .5); return true; }
      if (d > 2 && A.length && R() < .02 && me.st === 'walk') { q.jump = true; return true; }
      // เดินอ้อมให้มีดอยู่อีกฝั่งของเขา
      if (A.length && d > 1.9 && d < 5) { const p = A[0], ox = o.x - p[0], oz = o.z - p[1], l = Math.hypot(ox, oz); if (l > .6 && l < 5) { const tx = o.x + ox / l * 2.4 - me.x, tz = o.z + oz / l * 2.4 - me.z, tl = Math.hypot(tx, tz) || 1; if (tl > .5 && eyes.rad(w, me.x + tx, me.z + tz) < w.R - 1 && R() < .8) { go(tx / tl, tz / tl, tl > 2.5); return true; } } }
      return false;
    },
    atk(c) {
      const { me, o, q, b, L, R, d } = c, k = me.k, m = me.move;
      if (m === 'seal_t' || m === 'seal_c') q.skillHeld = !!b.load;
      if (WARPS.includes(m)) { q.atk = false; if (b.aim) { const dx = b.aim[0] - me.x, dz = b.aim[1] - me.z, l = Math.hypot(dx, dz) || 1; q.x = dx / l; q.z = dz / l; } if (me.t > (m === 'seal_h' ? 12 : 18) + 4) { b.aim = null; if (d < 2.3 && s_ok(o) && R() < (L.combo - .62) * .85) q.atk = true; else if (d < 2.3 && o.st === 'atk' && R() < L.block * .2) { q.guard = true; b.held = 14; } else if (d > 2.4 && k.m.length && R() < .05) q.skill = true; else if (d < 1.8 && o.st === 'atk' && R() < .12) q.skill = true; } }
      if (m === 'seal_r' && me.t > 38 && d < 2.2 && R() < L.combo * .2) q.atk = true;
    },
    // โดนแปะยันต์ใส่หน้าซ้ำๆ: ท่านั้นทะลุกันและง้างนาน เลิกยืนกันรอ ชิงตีก่อนหรือถอยให้พ้น   จำจากที่เห็นช้าแล้วเท่านั้น   คืน true = ลดการ์ด
    pierce({ w, b, L, s, R }) {
      if (s.st === 'atk' && s.move === 'seal_c' && s.seq !== b.slap) { b.slap = s.seq; b.slaps = Math.min(5, (slapping(w, b) ? b.slaps : 0) + 1); b.slapT = w.tick; }
      if (!slapping(w, b)) return b.bold = false; const key = Math.floor(w.tick / 40); if (b.nerve !== key) { b.nerve = key; b.bold = R() < Math.min(.95, L.block + .12 * b.slaps) * L.learn; } return b.bold;
    },
    // คนที่สู้กับมีดวาร์ป: หลบเส้น ไปดักตีตรงมีดที่สว่าง เตะมีดทิ้ง
    fear(c) {
      const { w, me, o, q, b, L, s, d, nx, nz, hx, hz, R, go, r } = c, k = o.k;
      if (k.l.length) { // อัลติ: รีบไปตีตอนค้างท่า หรือหนีออกจากเส้น
        if (b.ultKey !== o.seq) { b.ultKey = o.seq; b.rush = R() < .35 + L.block * .3; } if (o.t < 24 + L.see + 4) return false; const x = d < 3.4 && b.rush; if (x) { go(nx, nz, true); if (d < 1.5) q.atk = true; } else { const l = r || 1; go(-nz * b.strafe - me.x / l * .3, nx * b.strafe - me.z / l * .3, true); } return true;
      }
      if (b.bold && slapping(w, b) && d < 2.3 && !['down', 'rise', 'air', 'hurt', 'stun', 'jump'].includes(s.st) && !(s.st === 'atk' && ['seal_1', 'seal_2', 'seal_3', 'seal_d'].includes(s.move))) { if (me.guardT < 10) go(-nx + hx * .3, -nz + hz * .3); else { if (d < 1.7) q.atk = true; go(nx, nz); } return true; }
      if (s.st === 'atk' && (s.move === 'seal_w' || s.move === 'seal_h') && s.seq === o.seq && o.st === 'atk') {
        if (b.wKey !== s.seq) { b.wKey = s.seq; const x = R(); b.wDo = x < L.block * .48 ? 1 : x < L.block * .48 + .15 ? 2 : 0; }
        const gone = o.t > S_FROM[o.move], tx = k.tx - me.x, tz = k.tz - me.z, l = Math.hypot(tx, tz) || 1;
        if (!gone && b.wDo === 1) { if (l < 1.6) { q.guard = true; return true; } go(nz * b.strafe, -nx * b.strafe, r < w.R - 1.6); return true; }
        if (!gone && b.wDo === 2) { q.guard = true; return true; }
        if (gone && s.t > S_FROM[s.move] && d < 1.9 && b.wHit !== s.seq) { b.wHit = s.seq; const x = R(); if (x < L.block * .5) { q.atk = true; return true; } if (x < .55) { b.held = 16; q.guard = true; return true; } }
      }
      const p = k.m.find(p => p[4] === 1 && Math.hypot(p[0] - me.x, p[1] - me.z) < 2.4); if (p && d > 2.4 && R() < L.rate * .5) { const x = p[0] - me.x, z = p[1] - me.z, l = Math.hypot(x, z) || 1; go(x / l, z / l); if (l < 1.3) q.atk = true; return true; }
      return false;
    },
  },
};
const s_ok = o => !['atk', 'guard'].includes(o.st);
const slapping = (w, b) => b.slaps > 0 && w.tick - b.slapT < 720;
const S_FROM = { seal_w: 18, seal_h: 12 };
