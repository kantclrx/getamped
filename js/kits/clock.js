// นาฬิกาย้อนเวลา: ตัวเราเมื่อ 1.5 วินาทีก่อนเดินตามหลังมาตลอด เห็นได้ทั้งสองฝ่าย
// - ท่าหนักทุกท่าจะเกิดซ้ำที่เดิมอีกครั้ง เมื่อ "ตัวอดีต" เดินมาถึงจุดนั้น
// - ลานเต็มแล้วย้อนได้: พุ่งถอยหลังตามรอยเท้าตัวเอง ชนทุกคนที่ยืนทับรอย แล้วไปโผล่ที่ตัวอดีต
// - โดนขัดตอนง้างตวัดแรก: อดีตฟันต่อให้จบตรงที่เดิม เสียลานหนึ่งในสี่ คนขัดกันไว้หรือออกข้างก็พ้น
// - ย้อนแล้วคืนแต่ที่ยืน ไม่คืนพลัง และขาไปถึงมีช่วงโล่งให้คนที่ไปดักรอตีได้
import { DMath as Math_ } from '../dmath.js';
export const PAST = 90, STEP = 6, SEG = PAST / STEP, FULL = 360, PINNED = 180, RUSH = 240, MAXP = 32, CUT = 90, SLIP = 90, LATE = 32; // SLIP = ลานที่เสียตอนอดีตฟันต่อ LATE = กี่ tick หลังโดนขัด
const HANG = .4; // แรงพยุงตอนหยุดกลางฟ้า
const lerp = (a, b, u) => a + (b - a) * u;
// จุดบนรอยเท้าเมื่อ ago tick ก่อน (px pz เก็บทุก STEP tick ตัวท้ายสุดใหม่สุด)
export function past(f, ago) {
  const k = f.k, n = k.px.length; if (!n) return [f.x, f.z];
  const u = (ago - k.n) / STEP; if (u <= 0) { const v = k.n ? ago / k.n : 0; return [lerp(f.x, k.px[n - 1], v), lerp(f.z, k.pz[n - 1], v)]; }
  let i = n - 1; let r = u; while (r > 1 && i > 0) { r--; i--; } if (i === 0) return [k.px[0], k.pz[0]];
  return [lerp(k.px[i], k.px[i - 1], r), lerp(k.pz[i], k.pz[i - 1], r)];
}
// ตัวอดีตยืนอยู่ตรงไหน (ถ้าปักเวลาไว้จะอยู่กับที่)
export const ghost = f => f.k.pin > 0 || f.k.px.length > SEG + 2 ? [f.k.px[0] ?? f.x, f.k.pz[0] ?? f.z] : past(f, PAST);
export const ready = f => f.k.s >= FULL;
const LANE = { reach: 2.35, side: .7 }, RING = 1.75, SMALL = { reach: 1.75, side: .95 };
export const zoneOf = e => e[4] === 0 ? LANE : e[4] === 1 ? { r: RING } : SMALL;
const inZone = (S, e, o) => { const z = zoneOf(e), dx = o.x - e[1], dz = o.z - e[2]; if (z.r) return S.hyp(dx, dz) < z.r + S.BODY; const s = S.Math.sin(e[3]), c = S.Math.cos(e[3]), a = dx * s + dz * c; return a > -.2 && a < z.reach + S.BODY && S.Math.abs(dx * c - dz * s) < z.side + .1; };
// อีกฝ่ายยืนทับรอยเท้าเราอยู่ไหม (ใช้โดยบอต)
function onTrail(f, o) { const { px, pz } = f.k, n = px.length; if (n < 5 || Math_.hypot(f.x - px[0], f.z - pz[0]) < 1.2) return false; for (let i = 0; i < n; i++) if (Math_.hypot(px[i] - o.x, pz[i] - o.z) < .75) return true; return false; }

function rewind(S, w, f) {
  const out = f.st === 'fall', y = f.y; S.start(w, f, 'clock_r', S.NONE); const k = f.k;
  k.v = out ? 1 : 0; f.vx = f.vy = f.vz = 0; f.landed = false; if (out) { f.y = .06; f.stop = 0; } else f.y = y > .05 ? y : 0;
  k.s = out ? -FULL / 2 : 0; k.y0 = f.y; S.emit(w, 'clock.back', { id: f.id, x: f.x, y, z: f.z, jump: out ? 1 : 0 });
}
function strike(S, w, f, e) {
  const m = S.MOVES[e[4] === 3 ? 'clock_f' : e[4] > 1 ? 'clock_m' : 'clock_e'], s = S.Math.sin(e[3]), c = S.Math.cos(e[3]);
  S.emit(w, 'clock.echo', { id: f.id, x: e[1], z: e[2], dx: s, dz: c, kind: e[4] });
  for (const o of S.foes(w, f)) {
    if (o.y > 1.5 || !inZone(S, e, o)) continue; const dx = o.x - e[1], dz = o.z - e[2], d = S.hyp(dx, dz) || 1, r = e[4] === 1;
    S.touchHit(w, f, o, m, o.x - s * .3, o.z - c * .3, r ? dx / d : s, r ? dz / d : c);
  }
}

const CLOCK = {
  id: 'clock',
  item: { name: 'นาฬิกาย้อนเวลา', style: 'สายล่อให้พลาด', range: 'ใกล้', quirk: 'ตัวเราเมื่อครู่เดินตามมาเสมอ ตีท่าหนักซ้ำ และฟันต่อให้ตอนโดนขัด ลานเต็มแล้วกดสกิลค้างเพื่อย้อนไปหา',
    slots: { atk: 'clock_1', skill: 'clock_s', hold: 'clock_r', dash: 'clock_d', rskill: 'clock_a', jatk: 'clock_j', jskill: 'clock_v', gatk: 'clock_p', gskill: 'clock_k', ult: 'clock_u' } },
  moves: {
    clock_1: { light: 1, name: 'เข็มสั้นปัด', from: 8, to: 10, next: 15, len: 31, dmg: 3, reach: 1.42, side: .9, step: 3, push: 3, stun: 22, react: 'headR', chain: 'clock_2' },
    clock_2: { light: 1, name: 'เข็มยาวกวาด', sub: 1, from: 8, to: 11, next: 16, len: 34, dmg: 5, reach: 1.55, side: 1.0, step: 3.2, push: 3, stun: 31, react: 'headL', chain: 'clock_3' },
    clock_3: { light: 1, name: 'ตีบอกเวลา', sub: 1, from: 12, to: 15, next: 99, len: 42, dmg: 5, lv: 2, reach: 1.5, step: 3.6, push: 5, up: 4.4, react: 'launch' },
    // ท่าหนัก: ช้า เห็นง่าย แต่ตัวอดีตจะฟันซ้ำที่เดิมให้อีกครั้ง
    clock_s: { skill: 1, name: 'ฟันเที่ยงตรง', from: 23, to: 26, next: 40, len: 60, dmg: 8, reach: 2.2, side: .72, step: 5, push: 4, up: 6.5, react: 'launch', hold: 'clock_r' },
    // อดีตยังฟันไม่ถึงคิว แล้วฟันซ้อนอีก: เข็มฝืด ช้ามากและไม่มีครั้งที่สอง
    clock_o: { skill: 1, name: 'เข็มฝืด', sub: 1, from: 36, to: 39, next: 99, len: 72, dmg: 7, reach: 1.9, side: .72, step: 3, push: 6, up: 5, react: 'launch' },
    clock_e: { light: 1, name: 'อดีตฟันซ้ำ', sub: 1, lv: 2, dmg: 7, push: 5, up: 5.4, react: 'launch' },
    clock_m: { light: 1, name: 'อดีตฟันซ้ำ', sub: 1, dmg: 3, push: 3, stun: 22, react: 'gut' },
    clock_f: { light: 1, name: 'อดีตฟันต่อ', sub: 1, dmg: 3, push: 3, stun: 26, react: 'gut' },
    clock_r: { light: 1, name: 'ย้อนรอยเดิม', from: 6, to: 19, next: 99, len: 33, dmg: 7, lv: 2, push: 6, up: 4.6, react: 'launch', inv: [1, 19], quiet: 1, notrail: 1 },
    clock_d: { light: 1, name: 'ฟันผ่านวินาที', snip: 1, from: 11, to: 20, next: 99, len: 42, dmg: 5, reach: .95, side: .85, push: 8, up: 4, react: 'launch', inv: [14, 18] },
    clock_a: { skill: 1, name: 'ปักเวลาไว้', snip: 1, from: 11, to: 22, next: 99, len: 40, dmg: 6, reach: 1.0, side: .8, push: 4, up: 5, react: 'launch' },
    clock_j: { light: 1, name: 'ลูกตุ้มติ๊กต็อก', air: 1, from: 7, to: 32, next: 99, len: 70, dmg: 4, shape: 'round', reach: 1.35, push: 3, stun: 25, react: 'headR', land: 10 },
    clock_v: { skill: 1, name: 'หยุดกลางฟ้าแล้วปัก', air: 1, from: 20, to: 70, next: 99, len: 96, dmg: 10, shape: 'round', reach: 1.5, push: 5, up: 6, react: 'launch', drop: 1, land: 36 },
    clock_p: { light: 1, name: 'ระฆังสวน', parry: { win: 14, to: 'clock_q' }, len: 46 },
    clock_q: { light: 1, name: 'ระฆังสวน', sub: 1, lv: 2, from: 6, to: 10, next: 99, len: 32, dmg: 5, shape: 'round', reach: 1.9, push: 7, up: 4.5, react: 'blast' },
    // รับท่าหนักได้: ตีสวนเบาๆ แล้วแรงของเขาเองย้อนกลับมาฟันซ้ำใส่ตัวเขา
    clock_k: { skill: 1, name: 'คืนเวลาให้', parry: { win: 14, heavy: 1, to: 'clock_l' }, len: 45 },
    clock_l: { skill: 1, name: 'คืนเวลาให้', sub: 1, from: 7, to: 10, next: 99, len: 36, dmg: 8, reach: 1.6, step: 6, push: 1.5, stun: 34, react: 'gut' },
    clock_u: { skill: 1, name: 'ชั่วโมงเร่งด่วน', lv: 3, from: 28, to: 28, next: 99, len: 46, dmg: 0, ult: 1 },
  },
  weak: [
    { text: 'เห็นเข็มเงื้อขึ้นให้กดกันแล้วสกิล ถ้าเขาสับพลาดเข็มจะค้าง รีบเข้าไปตี', on: ['clock_s', 'clock_o'], cue: 'กัน+สกิล!' },
    { text: 'เขาย้อนไปโผล่ที่ตัวอดีตแล้วจะยืนโล่งครู่หนึ่ง รีบวิ่งตามไปตี', on: ['clock_r'], cue: 'ตามไปตี!' },
    { text: 'เห็นเขาปักหมุดเวลา รีบไปตีหมุดทิ้ง ลานจะหายไปครึ่ง', on: ['clock_a'], cue: 'ตีหมุด!' },
  ],
  // s = ลาน, n = กี่ tick แล้วตั้งแต่เก็บรอยล่าสุด, px pz = รอยเท้า, pin = ปักเวลาอยู่อีกกี่ tick, e = ท่าที่รอเกิดซ้ำ [อีกกี่ tick, x, z, ทิศ, ชนิด], u = อัลติเหลือกี่ tick
  // คำอธิบายให้คนเล่น กับฉากสาธิต (วิธีเขียนอยู่ใน docs/kits.md)
  guide: {
    rule: 'ตัวเราเมื่อ 1.5 วินาทีก่อนเดินตามหลังเสมอ มันตีท่าหนักซ้ำให้ และเราย้อนกลับไปหามันได้',
    tips: {
      clock_1: ['กดรัวตีสามที ทีสุดท้ายเขาล้ม', 'ใช้ตอนยืนใกล้กัน'],
      clock_s: ['สับหนักไปข้างหน้า แล้วตัวเราในอดีตสับซ้ำที่เดิม', 'ใช้ตอนเขาอยู่ตรงหน้า อดีตสับซ้ำหลังจากนั้น 1.5 วินาที'],
      clock_o: ['สับช้าลง และไม่มีตัวอดีตมาสับซ้ำ', 'ไม่ควรกด รอให้ตัวอดีตสับเสร็จก่อนค่อยกดสกิลใหม่'],
      clock_r: ['วิ่งย้อนรอยเท้าตัวเอง ชนทุกคนที่ขวาง ไม่มีใครตีโดน', 'ใช้ตอนตีพลาดหรือกำลังร่วงขอบ รอเข็มเต็มราว 6 วินาที'],
      clock_d: ['พุ่งฟันผ่านตัวเขาไปโผล่ข้างหลัง', 'ใช้ตอนเขาอยู่ห่าง หรือยิงของมา ฟันของทิ้งได้'],
      clock_a: ['ปักจุดไว้แล้วพุ่งชน ใน 3 วินาที ย้อนกลับมาจุดนี้ได้', 'ใช้ก่อนเสี่ยงเข้าไปตี แล้วกดสกิลค้างเพื่อกลับมา'],
      clock_j: ['แกว่งลูกตุ้มกลางอากาศ โดนได้สองที', 'ใช้ตอนโดดเข้าหาเขา'],
      clock_v: ['หยุดค้างกลางอากาศแล้วปักลง อดีตปักซ้ำอีกที', 'ใช้ตอนเขารีบออกท่ารอรับ แล้วเราค่อยลงทีหลัง'],
      clock_p: ['ตั้งท่ารอ เขาตีมา เราเอาระฆังกระแทกสวน', 'ใช้ตอนเขาเข้ามาตี รับท่าหนักไม่ได้'],
      clock_k: ['ตั้งท่ารอ รับได้แม้ท่าหนัก แล้วสวนสองจังหวะ', 'ใช้ตอนเห็นเขาง้างสกิลใส่ใกล้ๆ'],
      clock_u: ['4 วินาทีนี้ ทุกท่าที่เราตี ตัวอดีตจะตีซ้ำให้อีกสามที', 'ใช้ตอนเขาอยู่ใกล้ แล้วรีบตีให้เยอะที่สุด'],
    },
    more: [['สกิลซ้ำ ก่อนตัวอดีตสับ', 'clock_o', { gap: 2, me: '10 skill, 74 skill' }]],
    show: { clock_s: { len: 150 }, clock_r: { gap: 1.2, me: '0-60 back, 90-120 skill', foe: '20-50 back' }, clock_a: { len: 150 }, clock_j: { gap: 1.9 }, clock_v: { gap: 1.6, len: 170 }, clock_u: { gap: 1.2, me: '10 ult, 62-110 mash', len: 220 } },
  },
  state() { return { s: FULL, n: 0, px: [], pz: [], pin: 0, e: [], u: 0, v: 0, y0: 0, q: -1, j: -1, jf: 0 }; }, // j jf = กำลังง้างตวัดแรกอยู่ ท่าที่เท่าไร หันไปทางไหน
  pick(S, w, f, id) { return id === 'clock_s' && !f.k.u && f.k.e.some(e => e[4] === 0) ? 'clock_o' : id; },
  hold(S, w, f) { return ready(f); },
  act(S, w, f, q, m, u) {
    const k = f.k, M = S.Math, s = M.sin(f.face), c = M.cos(f.face), id = m.id;
    if (id === 'clock_1') { k.j = f.t < m.from ? f.seq : -1; k.jf = f.face; }
    if (id === 'clock_r') {
      if (ready(f)) { k.s = 0; k.v = 0; k.y0 = f.y; S.emit(w, 'clock.back', { id: f.id, x: f.x, y: f.y, z: f.z, jump: 0 }); } if (k.v) f.y = M.max(f.y, .06);
      if (f.t > 5 && f.t <= m.to) { // วิ่งถอยตามรอยเท้า ใช้เวลาเท่ากันไม่ว่ารอยจะยาวแค่ไหน
        const n = k.px.length, U = (f.t - 5) / (m.to - 5), a = M.max(0, (1 - U) * (n - 1)), i = M.min(n - 2, M.floor(a)), v = a - i, x0 = f.x, z0 = f.z;
        const x = n > 1 ? lerp(k.px[i], k.px[i + 1], v) : f.x, z = n > 1 ? lerp(k.pz[i], k.pz[i + 1], v) : f.z, L = S.inside(w, x, z, U === 1 ? .7 : -9); f.x = L[0]; f.z = L[1]; f.y = U === 1 ? 0 : .06 + k.y0 * (1 - U);
        const mx = f.x - x0, mz = f.z - z0, d = S.hyp(mx, mz); if (d > .02) f.face = M.atan2(-mx, -mz);
        for (const o of S.foes(w, f)) { // แตะช่วงที่เพิ่งผ่าน ไม่ใช่แค่จุดปลาย
          if (f.hits.includes(o.id) || o.y > 1.4 || d < .05 || f.t < 7 || (o.x - x0) * mx + (o.z - z0) * mz <= 0) continue; const t = M.min(1, ((o.x - x0) * mx + (o.z - z0) * mz) / (d * d)), g = S.hyp(o.x - x0 - mx * t, o.z - z0 - mz * t);
          if (g < .85) { const r = S.touchHit(w, f, o, m, x0 + mx * t, z0 + mz * t, mx / d, mz / d); if (r) f.hits.push(o.id); }
        }
        if (U === 1) { k.px = [f.x]; k.pz = [f.z]; k.n = 0; k.pin = 0; k.e = []; const o = S.nearest(w, f); if (o) f.face = S.dirTo(f, o); S.emit(w, 'clock.home', { id: f.id, x: f.x, z: f.z }); }
        return true;
      }
      f.vx = f.vz = 0; if (f.t > m.to) { f.y = 0; k.v = 0; } if (f.t >= m.len) S.set(f, 'idle'); return true;
    }
    if (id === 'clock_d') { // พุ่งผ่านตัวไปโผล่ข้างหลัง รอยเท้าจึงลากทับตัวเขาพอดี
      if (f.t < 11) u.drag(.72); else if (f.t <= 20 && !f.blocked) { f.vx = s * 15.5; f.vz = c * 15.5; } else u.drag(.55);
      u.move(); u.clampEdge(); if (f.t === 20) { const o = S.nearest(w, f); if (o && S.hyp(o.x - f.x, o.z - f.z) < 3) f.face = S.dirTo(f, o); }
      if (f.t >= m.len || (f.hits.length && !f.blocked && f.t > 21 && (f.buf.atk > 0 || f.buf.jump > 0))) S.set(f, 'idle'); return true;
    }
    if (id === 'clock_a') {
      if (f.t === 6) { k.px = [f.x]; k.pz = [f.z]; k.n = 0; k.pin = PINNED; S.emit(w, 'clock.pin', { id: f.id, x: f.x, z: f.z }); }
      if (f.t < 9) u.drag(.75); else if (f.t <= 22) { const a = u.mag > .3 ? M.atan2(u.ix, u.iz) : f.face; f.vx = M.sin(a) * 9.5; f.vz = M.cos(a) * 9.5; f.face = S.wrap(f.face + S.wrap(a - f.face) * .15); } else u.drag(.78);
      u.move(); u.clampEdge(); if (f.t >= m.len) S.set(f, 'idle'); return true;
    }
    if (id === 'clock_v' && f.t < 18) { f.vx = u.ix * u.mag * 4.5; f.vz = u.iz * u.mag * 4.5; if (f.t > 6) f.vy = HANG; }
    if (id === 'clock_j' && f.t === 20) f.hits = []; // เหวี่ยงกลับ โดนได้อีกครั้ง
  },
  tick(S, w, f) {
    const k = f.k, m = f.st === 'atk' ? S.MOVES[f.move] : null, back = f.move === 'clock_r' && f.st === 'atk';
    if (!k.px.length) { k.px = [f.x]; k.pz = [f.z]; }
    if (w.phase !== 'fight') return;
    // ท่าหนักจองการเกิดซ้ำไว้ (ระหว่างอัลติ ทุกท่าเกิดซ้ำสามครั้ง)
    const heavy = f.move === 'clock_s' ? 0 : f.move === 'clock_v' ? 1 : -1, now = m && !f.stop && (heavy === 1 ? f.landed && f.t === m.len - f.stun : !f.landed && f.t === m.from);
    if (now && m.kit === 'clock' && k.q !== f.seq) { k.q = f.seq; const kind = heavy >= 0 ? heavy : 2; if (m.reach && (heavy >= 0 || k.u > 0)) for (const d of k.u > 0 ? [PAST / 3, PAST * 2 / 3, PAST] : [PAST]) if (k.e.length < 12) k.e.push([d, f.x, f.z, f.face, d < PAST && kind === 0 ? 2 : kind]); }
    // คมเข็มตัดของที่ยิงมาให้ขาดกลางทาง แล้วลานเดินขึ้น (ท่าพุ่งตัดได้ตั้งแต่ตอนง้าง จึงเป็นทางเข้าหาสายยิง)
    if (m && m.kit === 'clock' && m.reach && !f.stop && !f.landed && f.t >= (m.id === 'clock_d' ? 2 : m.from) && f.t <= m.to) {
      const c = w.shots.filter(x => x.by !== f.id && S.hyp(x.x - f.x, x.z - f.z) < m.reach + 1.1 && (m.shape === 'round' || (x.x - f.x) * S.Math.sin(f.face) + (x.z - f.z) * S.Math.cos(f.face) > -.2));
      if (c.length) { w.shots = w.shots.filter(x => !c.includes(x)); k.s = S.Math.min(FULL, k.s + CUT * c.length); for (const x of c) S.emit(w, 'clock.cut', { id: f.id, x: x.x, z: x.z, dx: x.dx, dz: x.dz }); }
    }
    if (k.u > 0) k.u--;
    for (const e of k.e) e[0]--; const due = k.e.filter(e => e[0] <= 0); if (due.length) { k.e = k.e.filter(e => e[0] > 0); for (const e of due) strike(S, w, f, e); }
    if (f.stop > 0) return;
    // เก็บรอยเท้า
    if (!back) {
      if (k.pin > 0 && --k.pin === 0) S.emit(w, 'clock.free', { id: f.id, x: k.px[0], z: k.pz[0] });
      if (++k.n >= STEP) { k.n = 0; k.px.push(f.x); k.pz.push(f.z); let cut = k.px.length > MAXP ? 1 : 0; if (!k.pin) cut = k.px.length > SEG + 3 ? 2 : k.px.length > SEG + 1 ? 1 : 0; if (cut) { k.px = k.px.slice(cut); k.pz = k.pz.slice(cut); } }
      const was = k.s; if (!f.shade) k.s = S.Math.min(FULL, k.s + (k.u > 0 ? 3 : 1)); // เงาโดนกล้องตรึงไว้ ลานก็หยุดเดิน
      if (was < FULL && k.s >= FULL) S.emit(w, 'clock.wound', { id: f.id, x: f.x, z: f.z });
    }
    // ย้อนได้ตอนตีพลาด ตอนโดนกัน ตอนลงพื้นผิดจังหวะ และตอนกำลังร่วง
    if (f.buf.skill > 0 && ready(f) && !back) {
      const miss = m && m.kit === 'clock' && !m.parry && !m.ult && (f.landed || f.t > m.to) && (!f.hits.length || f.blocked);
      if (miss || (f.st === 'fall' && f.hp > 0 && f.y > -4)) { f.buf.skill = 0; rewind(S, w, f); }
    }
  },
  hit(S, w, f, o, m, r) { if (m.id === 'clock_l' && !r.ko) f.k.e.push([26, f.x, f.z, f.face, 0]); if (f.k.s < FULL && m.id !== 'clock_r') f.k.s = S.Math.min(FULL, f.k.s + 14 * r.lv); },
  // โดนขัดก่อนเข็มถึง: เวลาของตวัดนั้นยังเดินต่อ
  hurt(S, w, f, o, m, r) {
    const k = f.k; if (k.j !== f.seq) return; k.j = -1; if (r.ko || k.s < SLIP || S.hyp(o.x - f.x, o.z - f.z) > 2.6) return;
    k.s -= SLIP; k.e.push([LATE, f.x, f.z, k.jf, 3]); S.emit(w, 'clock.slip', { id: f.id, x: f.x, z: f.z });
  },
  parried(S, w, f, o, m) { f.k.s = S.Math.min(FULL, f.k.s + 150); },
  // หมุดเวลาที่ปักไว้ตีให้หลุดได้ ลานหายไปครึ่งหนึ่ง
  touch(S, w, f, o, m, arc) { const k = f.k; if (k.pin > 0 && arc(k.px[0], k.pz[0], .4)) { S.emit(w, 'clock.snap', { id: f.id, to: o.id, x: k.px[0], z: k.pz[0] }); k.pin = 0; k.px = [f.x]; k.pz = [f.z]; k.n = 0; k.s = S.Math.max(0, S.Math.min(k.s, FULL) - FULL / 2); o.stop = S.Math.max(o.stop, 4); } },
  bait(S, w, f) { return f.k.pin > 0 && f.k.px.length ? { x: f.k.px[0], z: f.k.pz[0] } : null; },
  cast(S, w, f) { f.k.u = RUSH; f.k.s = FULL; S.emit(w, 'clock.rush', { id: f.id, x: f.x, z: f.z }); },
  drill(f) { f.k.s = FULL; },
  bot: {
    near: 1.75, slow: { hard: 3 }, rush: .4, // วิ่งเข้าหา: ชอบปักเวลา (ทะลุกัน) มากกว่าฟันผ่าน
    think({ w, me, o, q, b, L, s, d, nx, nz, R, go }) {
      const k = me.k, full = k.s >= FULL, on = full && onTrail(me, o), rate = .05 + L.rate * .2; b.load = false; // ความถี่ใช้ท่าต่างกันตามระดับแค่นิดเดียว
      // ของที่ยิงมากำลังจะถึง: ฟันให้ขาด (ตัดสินใจครั้งเดียวต่อลูก)
      const far = x => Math_.hypot(me.x - x.x, me.z - x.z), shot = w.shots.find(x => x.by !== me.id && x.t > L.see * .4 && (me.x - x.x) * x.dx + (me.z - x.z) * x.dz > 0 && far(x) < 3.9);
      if (shot && b.cut !== shot.n) { if (far(shot) > (me.st === 'run' ? 1.5 : 3.1)) { b.cut = shot.n; if (R() < L.block * .4 + .42) { b.shot = shot.n; q.atk = true; return true; } } else return false; }
      if (on && R() < rate * 2.3) { q.skill = true; b.load = true; return true; }
      if (k.pin > 40 && full) { // ปักเวลาไว้แล้ว: อ้อมไปให้เขาอยู่ระหว่างเรากับหมุด
        const px = o.x - k.px[0], pz = o.z - k.pz[0], l = Math_.hypot(px, pz) || 1, tx = o.x + px / l * 1.7 - me.x, tz = o.z + pz / l * 1.7 - me.z, t = Math_.hypot(tx, tz) || 1;
        if (t > .8 && l > .9) { go(tx / t + nz * .35, tz / t - nx * .35, t > 1.5); return true; }
      }
      if (d > 3 && w.shots.some(x => x.by !== me.id)) { go(nx, nz, true); return true; } // มีของพุ่งมา: วิ่งสวนเข้าไปฟัน
      // เขากำลังง้างของหนักอยู่ไกลๆ: พุ่งเข้าไปขัด
      if (s.st === 'atk' && s.t > 24 && s.t < 48 && d > 2.2 && d < 6.5) { if (b.rush !== s.seq) { b.rush = s.seq; b.dodge = R(); } if (b.dodge < L.spice) { go(nx, nz, true); if (me.st === 'run' && d < 3.7 && R() < .3) q.atk = true; return true; } }
      if (me.st === 'run' && !k.pin && full && d < 4.2 && d > 1.8 && R() < (b.careful > w.tick ? .01 : .05) * L.spice) { q.skill = true; return true; }
      if (d < 3 && d > 2.15 && R() < rate * (b.careful > w.tick ? .25 : .8)) { q.skill = true; return true; } // ประชิดแล้วไม่ง้าง โดนหมัดขัดก่อน
      return false;
    },
    atk({ me, o, q, b, L, d, R }) {
      if (me.move === 'clock_s' && me.t < 13) { q.skillHeld = !!b.load; return; }
      const m = CLOCK.moves[me.move]; if (!m || me.k.s < FULL || m.parry || m.ult || (me.hits.length && !me.blocked)) return;
      if ((me.landed || me.t > m.to) && d < 3.2 && R() < (.05 + L.rate * .2) * (onTrail(me, o) ? 2.6 : 1)) q.skill = true;
    },
    busy({ me, q, L, R }) { if (me.st === 'fall' && me.k.s >= FULL && me.t > 6 && R() < L.spice * .12) q.skill = true; },
    fear({ me, o, q, b, L, s, d, nx, nz, R, go }) {
      // ท่าสับเป็นช่องแคบ: เบี่ยงออกข้างแล้วค่อยเข้าไปตีตอนเขาค้าง
      if (s.st === 'atk' && ['clock_s', 'clock_o', 'clock_v'].includes(s.move) && d < 3.8) {
        const dive = s.move === 'clock_v'; if (b.chop !== s.seq) { b.same = b.last === s.move[6] || !dive && 'so'.includes(b.last || '-') ? (b.same || 0) + 1 : 0; b.last = s.move[6]; b.chop = s.seq; b.side = R() < L.block * .8 + b.same * .2 ? (R() < .5 ? 1 : -1) : 0; } // เจอท่าเดิมซ้ำๆ ยิ่งอ่านออก
        if (b.side && !o.hits.length) {
          if (o.move === s.move && (dive ? o.landed : o.t > CLOCK.moves[s.move].to - 4)) { if (d < 2.4) { q.atk = R() < .7; go(nx, nz); } else go(nx, nz, true); return true; }
          const k = b.same > 1 ? -.8 : dive ? -.4 : .3; go(nz * b.side + nx * k, -nx * b.side + nz * k, dive || d > 2.4 || b.same > 1); return true;
        }
      } else if (s.st !== 'atk' && s.move !== undefined && b.last && o.move && !'sov'.includes(o.move[6] || '-')) b.last = '';
      const k = o.k; // เห็นท่าซ้ำกำลังจะลง: กันไว้ หรือเดินออกจากช่อง
      const e = k.e.find(e => e[0] < 26 && e[0] > 4 && Math_.hypot(me.x - e[1], me.z - e[2]) < 2.9 && inZone({ Math: Math_, hyp: Math_.hypot, BODY: .42 }, e, me));
      if (e) { if (b.echo !== e[1]) { b.echo = e[1]; b.dodge = R(); } if (b.dodge < L.block * .7) { if (e[0] < 14) q.guard = true; else return false; return true; } if (b.dodge < L.block + .25) { const c = Math_.cos(e[3]), s = Math_.sin(e[3]), side = (me.x - e[1]) * c - (me.z - e[2]) * s >= 0 ? 1 : -1; go(c * side, -s * side); return true; } }
      if (o.st === 'atk' && o.move === 'clock_r' && o.t < 15 && o.t > 3) { if (b.back !== o.seq) { b.back = o.seq; b.dodge = R(); } if (b.dodge < L.block * .8) { q.guard = true; return true; } }
      // หมุดเวลา: เดินไปตีทิ้ง
      if (k.pin > 30) { const x = k.px[0] - me.x, z = k.pz[0] - me.z, l = Math_.hypot(x, z) || 1; if (l < 1.4 && R() < L.rate * 1.5) { go(x / l * .4, z / l * .4); q.atk = true; return true; } if (l < d && l < 3.2 && R() < L.spice * .5) { go(x / l, z / l); return true; } }
      return false;
    },
  },
};
for (const m of Object.values(CLOCK.moves)) m.notrail = 1; // ชิ้นนี้วาดรอยฟันเอง
export default CLOCK;
