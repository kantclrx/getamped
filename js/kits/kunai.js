// มีดตราวาร์ป: ปักมีดติดยันต์ไว้ในสนาม แล้ววาร์ปไปหามีดเล่มที่ชี้ เส้นที่วาร์ปผ่านคมเหมือนใบมีด วางจุดดีๆ ก็ฟันได้โดยไม่ต้องเข้าใกล้
// มีดมี 3 เล่ม m = [x, z, dx, dz, สถานะ, เวลา]   สถานะ 0 กำลังบิน 1 ปักอยู่ 2 โดนเตะไถลไป 3 หลุดขอบ ลอยอยู่เหนือเหว
export const KNIVES = 3, TAG = 200, LOCK = 8, HOLD_POSE = 28, STEP = 8, FLY = 22, BACK_T = 100; // แปะหลังอยู่นานเท่านี้ / ล็อกจุดหมายก่อนวาร์ปกี่ tick / อัลติ: ค้างท่ากี่ tick เวลาต่อหนึ่งเส้น / มีดบินนานสุด / กระดาษที่จุดเดิมอยู่นานเท่านี้
const V = 15, BASE = { atk: 'kunai_1', skill: 'kunai_t', hold: 'kunai_w', dash: 'kunai_d', rskill: 'kunai_r', jatk: 'kunai_j', jskill: 'kunai_v', gatk: 'kunai_g', gskill: 'bq', ult: 'kunai_u' };
const WARPS = ['kunai_w', 'kunai_h', 'kunai_v'], T_TAG = 8, T_HOME = 9; // เลขปลายทางพิเศษ: หลังคนโดนแปะ / จุดที่เพิ่งจากมา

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
  const k = f.k, ax = f.x, az = f.z, dx = x - ax, dz = z - az, d = S.hyp(dx, dz) || .01; k.ox = ax; k.oz = az; k.o = BACK_T; if (S.hyp(ax, az) > w.R) k.o = 0;
  f.x = x; f.z = z; f.vx = f.vz = 0; f.serial++; S.emit(w, 'kunai.blink', { id: f.id, ax, az, x, z, jump: 1, cut: cut ? 1 : 0 });
  if (cut && d > 1.2) for (const o of S.foes(w, f)) if (!S.safe(o) && o.y < 1.6 && segDist(S, ax, az, x, z, o.x, o.z) < .85) { S.touchHit(w, f, o, m, o.x, o.z, dx / d, dz / d); f.hits.push(o.id); }
  const o = S.nearest(w, f); if (o) f.face = S.dirTo(f, o);
}
function use(S, w, f, i) { const k = f.k; if (i === T_TAG) { k.tag = 0; k.by = -1; } else if (i === T_HOME) k.o = 0; else k.m.splice(i, 1); }
function throwOne(S, w, f, face, t = 0) { const x = S.Math.sin(face), z = S.Math.cos(face); f.k.m.push([f.x + x * .6, f.z + z * .6, x, z, 0, t]); S.emit(w, 'kunai.throw', { id: f.id, x: f.x + x * .6, z: f.z + z * .6, dx: x, dz: z }); }
function stick(S, w, f, o) { const k = f.k; if (k.tag > 0) { k.tag = TAG; return; } k.tag = TAG; k.by = o.id; S.emit(w, 'kunai.stick', { id: f.id, to: o.id, x: o.x, z: o.z }); }
// ลำดับเส้นอัลติ: จากตัวเรา ไปเล่มใกล้สุดเรื่อยๆ แล้ววนกลับจุดเริ่ม   ไม่มีมีดเลย = เส้นเดียวพุ่งผ่านคู่ต่อสู้
function route(S, w, f) {
  const pts = f.k.m.filter(p => p[4] === 1).map(p => [p[0], p[1]]), L = [[f.x, f.z]]; let c = L[0];
  while (pts.length) { let b = 0; for (let i = 1; i < pts.length; i++) if (S.hyp(pts[i][0] - c[0], pts[i][1] - c[1]) < S.hyp(pts[b][0] - c[0], pts[b][1] - c[1])) b = i; c = pts.splice(b, 1)[0]; L.push(c); }
  if (L.length > 1) L.push([f.x, f.z]); else { const o = S.nearest(w, f), a = o ? S.dirTo(f, o) : f.face, d = o ? S.Math.min(7, S.hyp(o.x - f.x, o.z - f.z) + 2) : 4; L.push(S.inside(w, f.x + S.Math.sin(a) * d, f.z + S.Math.cos(a) * d, .4)); }
  return L;
}
function within(L, x, z) { let c = false; for (let i = 0, j = L.length - 1; i < L.length; j = i++) if ((L[i][1] > z) !== (L[j][1] > z) && x < (L[j][0] - L[i][0]) * (z - L[i][1]) / (L[j][1] - L[i][1]) + L[i][0]) c = !c; return c; }

export default {
  id: 'kunai',
  item: {
    name: 'มีดตราวาร์ป', style: 'สายวางเส้น', range: 'ผสม', quirk: 'สกิล=ปักมีด กดค้าง=วาร์ปไปเล่มที่ชี้ ใครขวางเส้นโดนฟัน แต่ระวังโดนเตะมีดตกขอบ',
    slots: { ...BASE },
  },
  weak: [
    { text: 'เส้นแดงโผล่เมื่อไรให้ก้าวออกข้าง แล้วไปตีตรงมีดที่สว่าง', on: ['kunai_w', 'kunai_h'], cue: 'หลบเส้น!' },
    { text: 'ตีมีดที่ปักอยู่ให้ไถลตกขอบ เขาวาร์ปตามไปก็ร่วงเอง' },
    { text: 'ตอนเขาค้างท่าเก็บมีด ตีให้โดนตัวก่อน เส้นทั้งหมดจะหายไป', on: ['kunai_u'], cue: 'ตีเขาเลย!' },
  ],
  moves: {
    kunai_1: { light: 1, name: 'กรีดไว', from: 4, to: 6, next: 9, len: 23, dmg: 4, reach: 1.18, step: 3.6, push: 2.2, stun: 24, react: 'headL', chain: 'kunai_2' },
    kunai_2: { light: 1, sub: 1, name: 'กรีดกลับ', from: 5, to: 7, next: 11, len: 24, dmg: 5, reach: 1.2, step: 3.6, push: 2.4, stun: 26, react: 'headR', chain: 'kunai_3' },
    kunai_3: { light: 1, sub: 1, name: 'หมุนตัวแทง', from: 8, to: 11, next: 99, len: 38, dmg: 7, lv: 2, reach: 1.4, step: 5, push: 9, up: 3.6, react: 'blast' },
    kunai_t: { light: 1, name: 'ปักมีดตรา', from: 15, to: 15, next: 99, len: 37, dmg: 6, push: 2.5, stun: 22, react: 'gut', aim: 1, hold: 'kunai_w' },
    kunai_c: { skill: 1, name: 'แปะยันต์ใส่หน้า', lv: 2, from: 20, to: 23, next: 99, len: 52, dmg: 9, reach: 1.3, step: 3, push: 7, up: 3, react: 'headL', hold: 'kunai_w' },
    kunai_w: { light: 1, name: 'วาร์ปไปหามีด', lv: 2, from: 18, to: 18, next: 99, len: 36, dmg: 12, push: 5, up: 4.4, react: 'launch' },
    kunai_h: { light: 1, sub: 1, name: 'วาร์ปต่อ', lv: 2, from: 12, to: 12, next: 99, len: 32, dmg: 9, push: 4, up: 4.4, react: 'launch' },
    kunai_x: { light: 1, sub: 1, name: 'ฟันตอนโผล่', lv: 2, from: 9, to: 12, next: 99, len: 32, dmg: 10, reach: 1.55, step: 6, push: 8, up: 3.8, react: 'blast' },
    kunai_p: { light: 1, sub: 1, name: 'สะกิดไหล่', from: 12, to: 14, next: 18, len: 36, dmg: 1, reach: 1.1, step: 2, push: .2, stun: 34, react: 'gut', chain: 'kunai_1' },
    kunai_d: { light: 1, name: 'วิ่งแปะตรา', from: 7, to: 13, next: 99, len: 32, dmg: 7, reach: 1.25, step: 9.5, push: 5, stun: 24, react: 'spin' },
    kunai_r: { light: 1, name: 'ขว้างแล้วตามไป', lv: 2, from: 17, to: 17, next: 99, len: 62, dmg: 7, push: 5, up: 4.2, react: 'launch', aim: 1 },
    kunai_j: { light: 1, air: 1, name: 'ปามีดลงพื้น', from: 8, to: 8, next: 99, len: 60, dmg: 5, push: 3, stun: 24, react: 'gut', land: 8 },
    kunai_v: { light: 1, air: 1, name: 'วาร์ปกลางอากาศ', lv: 2, from: 12, to: 12, next: 99, len: 60, dmg: 7, push: 4, up: 4.4, react: 'launch', land: 14 },
    kunai_g: { light: 1, name: 'ตุ๊กตากระดาษ', parry: { win: 13, to: 'kunai_g2' }, len: 50 },
    kunai_g2: { light: 1, sub: 1, name: 'ตุ๊กตากระดาษ', lv: 2, from: 10, to: 14, next: 99, len: 32, dmg: 10, reach: 1.6, step: 5, push: 8, up: 4, react: 'blast' },
    kunai_u: { skill: 1, name: 'ตัดเส้นตรา', lv: 4, from: 24, to: 24, next: 99, len: 170, dmg: 14, push: 9, up: 7, react: 'launch', ult: 1, inv: [24, 32] },
  },
  state: () => ({ m: [], by: -1, tag: 0, ox: 0, oz: 0, o: 0, to: -1, tx: 0, tz: 0, c: 0, at: 0, fc: 0, l: [], u: 0 }), // by tag = คนที่โดนแปะหลัง  o = กระดาษที่จุดเดิม  to = ปลายทางที่เล็งอยู่  c = วาร์ปต่อกันกี่ครั้ง  at = โผล่หลังคนโดนแปะ  fc = ยันต์แปะอยู่ที่หน้า  l u = เส้นอัลติ
  pick(S, w, f, id) {
    if (id === 'kunai_t' && left(f) > 0) { const o = S.nearest(w, f); if (o && !S.safe(o) && o.y < .4 && S.hyp(o.x - f.x, o.z - f.z) < 1.65) return 'kunai_c'; } // ประชิดตัว ขว้างไม่ทัน แปะใส่หน้าเลย
    if (id === 'kunai_t' && left(f) < 1) return spots(S, w, f).length ? 'kunai_w' : id;
    if (id === 'kunai_v' && !spots(S, w, f).length) return 'kunai_j';
    if (id === 'kunai_r' && left(f) < 1) return 'kunai_w';
    if (id === 'kunai_j' && left(f) < 1) return 'kick';
  },
  hold: (S, w, f, m) => (m.id === 'kunai_t' || m.id === 'kunai_c') && spots(S, w, f).length > 0,
  act(S, w, f, q, m, u) {
    const k = f.k, id = f.move, t = f.t;
    if (id === 'kunai_t' && t === m.from && left(f) > 0) throwOne(S, w, f, f.face);
    if (WARPS.includes(id)) {
      const air = id === 'kunai_v'; if (t <= 5 && id !== 'kunai_h') k.c = 0; if (t < 6) k.at = 0;
      if (t < m.from - LOCK || k.to < 0) { const p = choose(S, w, f, u, id === 'kunai_h'); k.to = p ? p[0] : -1; }
      const p = k.to < 0 ? null : spots(S, w, f, true).find(p => p[0] === k.to); if (t < m.from) { if (p) { k.tx = p[1]; k.tz = p[2]; } else k.to = -1; if (air) { u.drag(.8); f.vy = .2 + S.GRAV / S.HZ; } }
      if (t === m.from) {
        if (!p) { k.to = -1; S.emit(w, 'fizz', { x: f.x, z: f.z }); }
        else { const tag = k.to === T_TAG, void_ = k.to < T_TAG && k.m[k.to][4] === 3, to = k.to; use(S, w, f, to); k.to = -1; k.c++; k.at = tag ? 1 : 0; blink(S, w, f, m, p[1], p[2], !tag); if (tag) { const o = S.nearest(w, f); if (o) f.face = S.dirTo(f, o); } if (void_) { S.emit(w, 'kunai.oops', { id: f.id, x: f.x, z: f.z }); f.y = 0; f.vy = 0; S.set(f, 'fall'); return true; } if (air) { f.y = S.Math.min(f.y, 1); f.vy = -2; } if (f.st !== 'atk') return true; }
      }
      // โผล่แล้ว: ตีต่อ สะกิดไหล่ หรือวาร์ปต่ออีกจุด
      if (!air && t >= m.from + 5) {
        if (f.buf.atk > 0) { S.start(w, f, k.at ? 'kunai_p' : 'kunai_x', S.NONE); k.at = 0; return true; }
        if (f.buf.skill > 0 && k.c < 4 && t >= m.from + 7 && spots(S, w, f, true).length) { S.start(w, f, 'kunai_h', S.NONE); k.to = -1; return true; }
      }
    }
    if (id === 'kunai_r') { // ขว้างแล้วตัวตามไปทันที แปะโดนใครก็โผล่หลังคนนั้น
      if (t === m.from && left(f) > 0) throwOne(S, w, f, f.face);
      if (t === m.from + 16) { const i = k.m.length - 1, p = k.m[i]; if (p && p[4] < 2 && p[5] < 20) { k.m.splice(i, 1); const [x, z] = S.inside(w, p[0], p[1], .3); k.c = 1; blink(S, w, f, m, x, z, true); if (f.st !== 'atk') return true; } else if (k.tag > TAG - 18) { const p2 = spots(S, w, f).find(p => p[0] === T_TAG); if (p2) { use(S, w, f, T_TAG); k.at = 1; k.c = 1; blink(S, w, f, m, p2[1], p2[2], false); } } }
      if (t >= m.from + 22 && f.buf.atk > 0) { S.start(w, f, k.at ? 'kunai_p' : 'kunai_x', S.NONE); k.at = 0; return true; }
      if (t < 5) k.at = 0;
    }
    if (id === 'kunai_j' && t === m.from && left(f) > 0) { throwOne(S, w, f, f.face, 11); f.vx = -S.Math.sin(f.face) * 3; f.vz = -S.Math.cos(f.face) * 3; f.vy = 4.5; }
    if (id === 'kunai_g2' && t === 1) { const o = S.nearest(w, f); if (o) { const ax = f.x, az = f.z, [x, z] = S.inside(w, o.x - S.Math.sin(o.face) * 1.2, o.z - S.Math.cos(o.face) * 1.2, .3); S.emit(w, 'kunai.doll', { id: f.id, x: ax, z: az, face: f.face }); f.x = x; f.z = z; f.serial++; f.face = S.dirTo(f, o); S.emit(w, 'kunai.blink', { id: f.id, ax, az, x, z, jump: 1, cut: 0 }); } }
    if (id === 'kunai_u' && t > m.from) {
      const n = k.l.length - 1, i = t - m.from, end = n * STEP; f.vx = f.vz = 0; if (n < 1) { S.set(f, 'idle'); return true; } if (i <= end + 2) f.inv = 2;
      if (i % STEP === 0 && i / STEP <= n) { const p = k.l[i / STEP], a = k.l[i / STEP - 1]; f.x = p[0]; f.z = p[1]; f.serial++; f.face = S.Math.atan2(p[0] - a[0], p[1] - a[1]); k.u = i / STEP; S.emit(w, 'kunai.line', { id: f.id, ax: a[0], az: a[1], x: p[0], z: p[1], jump: 1, n: k.u, last: k.u === n ? 1 : 0 }); }
      if (i === end + HOLD_POSE) { // เก็บมีดเข้าฝัก ทุกเส้นตัดพร้อมกัน
        const L = k.l; S.emit(w, 'kunai.cut', { id: f.id, x: f.x, z: f.z, n }); k.l = []; k.u = 0;
        for (const o of S.foes(w, f)) { if (S.safe(o) || o.y > 2.2) continue; let c = 0; for (let j = 1; j <= n; j++) if (segDist(S, L[j - 1][0], L[j - 1][1], L[j][0], L[j][1], o.x, o.z) < 1.1) c++; if (!c && n > 2 && within(L, o.x, o.z)) c = 1; if (c) { const a = S.dirTo(f, o); S.touchHit(w, f, o, { ...m, dmg: m.dmg + 3 * (n - 1) }, o.x, o.z, S.Math.sin(a), S.Math.cos(a)); } }
        f.t = m.len - 24; return true;
      }
      if (t >= m.len) S.set(f, 'idle'); return true;
    }
  },
  tick(S, w, f) {
    const k = f.k; if (k.o > 0) k.o--;
    if (k.l.length && !(f.st === 'atk' && f.move === 'kunai_u')) { k.l = []; k.u = 0; S.emit(w, 'kunai.snap', { id: f.id, x: f.x, z: f.z }); }
    if (!(f.st === 'atk' && WARPS.includes(f.move))) k.to = -1;
    if (k.tag > 0) { const o = w.f[k.by]; if (--k.tag === 0 || !o || o.out) { k.tag = 0; k.by = -1; S.emit(w, 'kunai.peel', { id: f.id, x: o ? o.x : f.x, z: o ? o.z : f.z }); } }
    for (const p of k.m) {
      p[5]++;
      if (p[4] === 0) {
        p[0] += p[2] * V / S.HZ; p[1] += p[3] * V / S.HZ;
        for (const e of S.foes(w, f)) {
          if (p[4] || e.y > 1.4 || S.hyp(e.x - p[0], e.z - p[1]) > .62 || S.safe(e)) continue;
          const steep = f.st === 'atk' && f.move === 'kunai_j', r = S.touchHit(w, f, e, S.MOVES[steep ? 'kunai_j' : 'kunai_t'], p[0], p[1], p[2], p[3]);
          if (r === 'hit') { p[4] = 9; stick(S, w, f, e); k.fc = 0; } else if (r === 'reflect') { p[4] = 2; p[2] *= -12; p[3] *= -12; p[5] = 0; } else { p[4] = 1; p[5] = 0; S.emit(w, 'kunai.plant', { id: f.id, x: p[0], z: p[1] }); }
        }
        const r = S.hyp(p[0], p[1]); if (p[4] === 0 && (p[5] >= FLY || r > w.R - .25)) { [p[0], p[1]] = S.inside(w, p[0], p[1], .25); p[4] = 1; p[5] = 0; S.emit(w, 'kunai.plant', { id: f.id, x: p[0], z: p[1] }); }
      } else if (p[4] === 2) {
        p[0] += p[2] / S.HZ; p[1] += p[3] / S.HZ; p[2] *= .94; p[3] *= .94;
        if (S.hyp(p[0], p[1]) > w.R + .15) { const r = S.hyp(p[0], p[1]); p[2] = p[0] / r * 1.4; p[3] = p[1] / r * 1.4; p[4] = 3; p[5] = 0; S.emit(w, 'kunai.void', { id: f.id, x: p[0], z: p[1] }); }
        else if (p[5] > 40) { p[4] = 1; p[5] = 0; }
      } else if (p[4] === 3) { if (p[5] < 40) { p[0] += p[2] / S.HZ; p[1] += p[3] / S.HZ; } if (p[5] > 200) p[4] = 9; }
      else if (p[4] === 1) {
        const wave = w.shots.find(q => q.by !== f.id && S.hyp(q.x - p[0], q.z - p[1]) < .9); if (wave) { p[2] = wave.dx * 11.5; p[3] = wave.dz * 11.5; p[4] = 2; p[5] = 0; S.emit(w, 'kunai.kick', { id: f.id, to: wave.by, x: p[0], z: p[1], dx: p[2], dz: p[3] }); continue; } // คลื่นเสียงปัดมีดปลิวได้
        if (S.hyp(p[0], p[1]) > w.R - .05) [p[0], p[1]] = S.inside(w, p[0], p[1], .1); // สนามหด มีดขยับตาม
        if (p[5] > 30 && S.hyp(p[0] - f.x, p[1] - f.z) < .5 && ['idle', 'walk', 'run'].includes(f.st)) { p[4] = 9; S.emit(w, 'kunai.pick', { id: f.id, x: p[0], z: p[1] }); }
      }
    }
    if (k.m.some(p => p[4] === 9)) { if (k.to >= 0 && k.to < T_TAG) { const me = k.m[k.to]; k.to = !me || me[4] === 9 ? -1 : k.to - k.m.slice(0, k.to).filter(p => p[4] === 9).length; } k.m = k.m.filter(p => p[4] !== 9); }
    // ตกขอบอยู่แต่ยังมีมีดปักในสนาม: กดสกิลวาร์ปกลับ ใช้แทนการคว้าขอบ จึงได้ครั้งเดียวเท่ากัน
    if (f.buf.skill > 0 && f.hp > 0 && ((f.st === 'fall' && !f.ledge) || (f.st === 'ledge' && f.t > 6))) {
      const i = k.m.findIndex(p => p[4] === 1); if (i >= 0) { const p = k.m[i]; k.m.splice(i, 1); f.ledge = 1; f.y = 0; f.vy = 0; S.start(w, f, 'kunai_h', S.NONE); f.t = 13; k.c = 9; k.to = -1; blink(S, w, f, S.MOVES.kunai_h, p[0], p[1], false); k.o = 0; S.emit(w, 'kunai.save', { id: f.id, x: f.x, z: f.z }); }
    }
  },
  cast(S, w, f) { const k = f.k; k.l = route(S, w, f); k.u = 0; k.m = k.m.filter(p => p[4] !== 1); S.emit(w, 'kunai.seal', { id: f.id, x: f.x, z: f.z, n: k.l.length - 1 }); },
  hit(S, w, f, o, m) {
    if ((m.id === 'kunai_d' || m.id === 'kunai_c') && left(f) > 0) { stick(S, w, f, o); f.k.fc = m.id === 'kunai_c' ? 1 : 0; }
    if (m.id === 'kunai_p') { o.face = S.wrap(o.face + S.Math.PI); S.emit(w, 'kunai.tap', { id: f.id, to: o.id, x: o.x, z: o.z }); } // หันไปดูผิดทาง
  },
  // มีดที่ปักอยู่โดนเตะกระเด็นไปทางที่คนเตะหันหน้า
  touch(S, w, f, by, m, arc) { for (const p of f.k.m) if ((p[4] === 1 || (p[4] === 2 && p[5] > 12)) && by.y < .8 && arc(p[0], p[1], .35)) { p[2] = S.Math.sin(by.face) * 11.5; p[3] = S.Math.cos(by.face) * 11.5; p[4] = 2; p[5] = 0; by.stop = S.Math.max(by.stop, 3); S.emit(w, 'kunai.kick', { id: f.id, to: by.id, x: p[0], z: p[1], dx: p[2], dz: p[3] }); } },
  bait(S, w, f, by) { let b = null, d = 1.8; for (const p of f.k.m) { const l = S.hyp(p[0] - by.x, p[1] - by.z); if (p[4] === 1 && l < d) { d = l; b = p; } } return b ? { x: b[0], z: b[1] } : null; },
  drill(f, o) { f.k.m = [[(f.x + o.x) / 2 + (o.x - f.x), (f.z + o.z) / 2 + (o.z - f.z), 0, 1, 1, 60]]; },
  bot: {
    near: 1.75,
    think(c) {
      const { w, me, o, q, L, d, nx, nz, R, go, b, r, s } = c, k = me.k, n = left(me), up = !['down', 'rise', 'ledge', 'climb', 'air', 'fall'].includes(o.st), A = k.m.filter(p => p[4] === 1);
      if (me.st === 'ledge' || me.st === 'fall') return false;
      // เส้นจากเราไปมีดเล่มไหนพาดผ่านตัวเขา
      const line = A.map(p => { const dx = p[0] - me.x, dz = p[1] - me.z, l = Math.hypot(dx, dz) || 1, a = ((o.x - me.x) * dx + (o.z - me.z) * dz) / l, side = Math.abs((o.x - me.x) * dz - (o.z - me.z) * dx) / l; return { p, l, ok: a > .3 && a < l + .4 && side < .55 && l > 1.6 }; }).filter(x => x.ok)[0];
      const warp = p => { b.load = true; b.aim = p ? [p[0], p[1]] : null; q.skill = true; return true; };
      // เขากำลังจะยิงจากไกล: อย่าเพิ่งปามีด วาร์ปหนีหรือกันไว้ก่อน
      if (s.st === 'atk' && d > 2.4 && b.duck !== s.seq) { b.duck = s.seq; const x = R(); if (x < (L.block - .3) * 1.5 && A.length) return warp(null); if (x < (L.block - .2) * 1.8) { b.held = 18; q.guard = true; return true; } }
      if (up && line && d > 1.2 && R() < L.rate * 2.2) return warp(line.p);
      if (up && k.tag > 0 && d > 1.8 && R() < (L.rate - .03) * 1.8) return warp(null);
      if (d < 1.7 && s.st === 'guard') { if (n > 0 && R() < L.rate * 1.6) { b.load = false; q.skill = true; return true; } go(nz * b.strafe * .5 - nx * .3, -nx * b.strafe * .5 - nz * .3); return true; } // เขากันอยู่: แปะใส่หน้า ไม่ตีใส่โล่
      if (d < 1.9 && s.st === 'atk' && b.doll !== s.seq) { b.doll = s.seq; if (R() < L.block * .3) { q.guard = q.atk = true; return true; } }
      if (d < 1.6 && A.length && c.r > w.R - 2 && R() < .10) { const p = A.reduce((a, p) => Math.hypot(...p.slice(0, 2)) < Math.hypot(...a.slice(0, 2)) ? p : a); return warp(p); } // โดนต้อนริมขอบ หนีไปมีดกลางสนาม
      if (r > w.R - 3.2 && d > 2 && R() < L.block * 1.2) { const x = -me.x / r + nz * b.strafe * .5, z = -me.z / r - nx * b.strafe * .5, l = Math.hypot(x, z) || 1; go(x / l, z / l, r < w.R - 1); return true; } // กลับเข้ากลางก่อน
      if (me.st === 'run' && d > 2.6 && d < 5 && n > 0 && R() < L.rate * .6) { q.skill = true; return true; }
      if (d > 2.3 && d < 6.2 && n > 0 && R() < L.rate * (A.length < 2 ? 1.5 : .7)) { b.load = false; q.skill = true; go(nx * .5, nz * .5); return true; }
      if (d > 2 && A.length && R() < .02 && me.st === 'walk') { q.jump = true; return true; }
      // เดินอ้อมให้มีดอยู่อีกฝั่งของเขา
      if (A.length && d > 1.9 && d < 5) { const p = A[0], ox = o.x - p[0], oz = o.z - p[1], l = Math.hypot(ox, oz); if (l > .6 && l < 5) { const tx = o.x + ox / l * 2.4 - me.x, tz = o.z + oz / l * 2.4 - me.z, tl = Math.hypot(tx, tz) || 1; if (tl > .5 && Math.hypot(me.x + tx, me.z + tz) < w.R - 1 && R() < .8) { go(tx / tl, tz / tl, tl > 2.5); return true; } } }
      return false;
    },
    atk(c) {
      const { me, o, q, b, L, R, d } = c, k = me.k, m = me.move;
      if (m === 'kunai_t' || m === 'kunai_c') q.skillHeld = !!b.load;
      if (WARPS.includes(m)) { q.atk = false; if (b.aim) { const dx = b.aim[0] - me.x, dz = b.aim[1] - me.z, l = Math.hypot(dx, dz) || 1; q.x = dx / l; q.z = dz / l; } if (me.t > (m === 'kunai_h' ? 12 : 18) + 4) { b.aim = null; if (d < 2.3 && s_ok(o) && R() < (L.combo - .62) * .85) q.atk = true; else if (d < 2.3 && o.st === 'atk' && R() < L.block * .2) { q.guard = true; b.held = 14; } else if (d > 2.4 && k.m.length && R() < .05) q.skill = true; else if (d < 1.8 && o.st === 'atk' && R() < .12) q.skill = true; } }
      if (m === 'kunai_r' && me.t > 38 && d < 2.2 && R() < L.combo * .2) q.atk = true;
    },
    // คนที่สู้กับมีดวาร์ป: หลบเส้น ไปดักตีตรงมีดที่สว่าง เตะมีดทิ้ง
    fear(c) {
      const { w, me, o, q, b, L, s, d, nx, nz, R, go, r } = c, k = o.k;
      if (k.l.length) { // อัลติ: รีบไปตีตอนค้างท่า หรือหนีออกจากเส้น
        if (b.ultKey !== o.seq) { b.ultKey = o.seq; b.rush = R() < .35 + L.block * .3; } if (o.t < 24 + L.see + 4) return false; const x = d < 3.4 && b.rush; if (x) { go(nx, nz, true); if (d < 1.5) q.atk = true; } else { const l = r || 1; go(-nz * b.strafe - me.x / l * .3, nx * b.strafe - me.z / l * .3, true); } return true;
      }
      if (s.st === 'atk' && (s.move === 'kunai_w' || s.move === 'kunai_h') && s.seq === o.seq && o.st === 'atk') {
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
const S_FROM = { kunai_w: 18, kunai_h: 12 };
