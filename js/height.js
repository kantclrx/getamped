// ความสูงของสนาม กับการเคลื่อนไหวที่มากับมัน   ฉากไหนไม่มีช่อง tall ทุกฟังก์ชันในนี้ตอบ 0 หรือไม่ทำอะไร ผลของฉากอื่นจึงเท่าเดิมทุกบิต
// หลักข้อเดียว: f.y = สูงจากพื้นที่อยู่ใต้เท้าตอนนี้ (กติกาเดิมทั้งหมดใช้ต่อได้) ส่วน f.h = พื้นตรงนั้นสูงเท่าไร   สองคนอยู่คนละชั้นต้องเทียบกันด้วย rise()
// กล่องยกพื้นตันทั้งก้อน ข้างกล่องเป็นกำแพง ไม่มีที่ให้ลอดใต้   ต่างกันไม่เกิน STEP วิ่งขึ้นลงได้เลย
// การเคลื่อนไหวใช้ปุ่มกระโดดปุ่มเดียว: โดดซ้ำกลางอากาศ (ดันก้านด้วย = พุ่ง) / โดดตอนแตะกำแพง = ถีบขึ้น / โดดหลังตีใครลอย = พุ่งตามไปตีซ้ำ / เกาะขอบแล้วปีนเอง
import { DMath as Math } from './dmath.js'; import { mapOf } from './maps.js';
const hyp = Math.hypot, HZ = 60, GRAV = 24, WIDE = .3, REACH = 1.3, HANG = 1.18, STAND = ['idle', 'walk', 'run', 'guard', 'lower'], ALOFT = ['jump', 'air', 'fall', 'spawn', 'ledge', 'climb'];
export const CHASE = 52, LEAP = 17, KICKS = 3; // ตีใครลอยแล้วกดโดดตามได้อีกกี่ tick   พุ่งตามเร็วเท่าไร   ถีบกำแพงได้กี่ครั้งก่อนเท้าแตะพื้น
export const POP = 6.5; // พุ่งตามเมื่อไร เขาลอยขึ้นอีกหน่อย จะได้ขึ้นไปตีกันกลางอากาศจริงๆ และกดช้าก็ยังทัน
export const LEAP_MOVE = { id: 'lp', kind: 'skill', lv: 2, y: 1.15, side: .85, name: 'พุ่งตามไปตีซ้ำ', air: 1, from: 4, to: 30, next: 99, len: 34, dmg: 5, reach: 0, push: 5, up: 5, react: 'blast', land: 8, leap: 1 };
export const isTall = w => !!mapOf(w).tall;
export const base = (w, x, z) => { const T = mapOf(w).tall; return T ? T.high(x, z, w.time) : 0; };
const stand = (w, q) => q.h ?? base(w, q.x, q.z);
export const rise = (w, a, b) => isTall(w) ? stand(w, a) - stand(w, b) : 0; // พื้นใต้ a สูงกว่าพื้นใต้ b เท่าไร
export const put = (w, f) => { if (isTall(w)) f.h = base(w, f.x, f.z); }; // ย้ายที่ทันที (สลับร่าง ประตู) = ไปยืนบนพื้นของที่ใหม่
// มองเห็นกันไหม: ระหว่างทางไม่มียกพื้นสูงกว่าระดับอก
export function see(w, a, b) { if (!isTall(w)) return true; const n = Math.ceil(hyp(b.x - a.x, b.z - a.z) / .4), top = Math.max(stand(w, a) + a.y, stand(w, b) + b.y) + 1.1; for (let i = 1; i < n; i++) if (base(w, a.x + (b.x - a.x) * i / n, a.z + (b.z - a.z) * i / n) > top) return false; return true; }
export const setUp = f => Object.assign(f, { dj: 0, kicks: 0, wx: 0, wz: 0, wt: 0, wy: 0, bt: 0, lc: -1, lt: 0, mv: '', mt: 0, hold: null, sx: 0, sz: 0, by: -1, aim: -1, sm: 0, up: 0, lr: 0 });
const show = (f, k, n = 18) => { f.mv = k; f.mt = n; };

/* ---------- ก่อนขยับ ---------- */
// คืน true = tick นี้จัดการให้หมดแล้ว
export function pre(S, w, f, q) {
  if (!isTall(w)) return false; for (const k of ['wt', 'bt', 'lt', 'mt']) if (f[k] > 0) f[k]--;
  f.sx = q.x; f.sz = q.z; if (f.y <= 0 && STAND.includes(f.st)) f.dj = f.kicks = 0;
  if (f.hold) { if (f.st === 'ledge') { hang(S, w, f, q); return true; } if (f.st === 'climb') { haul(S, w, f); return true; } f.hold = null; }
  if (f.st === 'atk' && f.move === 'lp') { leap(S, w, f); return true; }
  if (f.lt > 0 && f.buf.jump > 0 && chase(S, w, f, q)) return true;
  // พื้นหายไปจากใต้เท้า: ยืนอยู่ = เริ่มร่วงแบบโดด   ท่าอื่นทำต่อไปพลางร่วงพลาง
  if (f.y > 0 && !ALOFT.includes(f.st) && !(f.st === 'atk' && S.MOVES[f.move].air && !f.landed)) {
    if (STAND.includes(f.st)) { S.set(f, 'jump'); f.vy = 0; } else { f.vy = Math.min(f.vy, 0) - GRAV / HZ; f.y += f.vy / HZ; if (f.y <= 0) f.y = f.vy = 0; }
  }
  return false;
}
/* ---------- กลางอากาศ ---------- */
export function air(S, w, f, ix, iz, mag) {
  if (!isTall(w) || f.t < 0) return false; const into = mag > .3 ? -(ix * f.wx + iz * f.wz) : 0;
  // เกาะขอบยกพื้น: แตะข้างอยู่ ดันก้านเข้าหา และขอบบนอยู่ในระยะเอื้อม
  if (f.wt > 6 && f.wy > 0 && into > .3 && f.vy < 4) { const top = f.wy - f.h - f.y; const s = top > 0 && top < REACH ? [0, .35, -.35].find(d => base(w, f.x + d * f.wz - f.wx * (WIDE + .3), f.z + d * f.wx - f.wz * (WIDE + .3)) >= f.wy - .1) : undefined; if (s !== undefined) { f.x += s * f.wz; f.z += s * f.wx; f.hold = [f.x, f.z, f.wx, f.wz, f.wy]; f.vx = f.vy = f.vz = 0; f.y = Math.max(0, f.wy - HANG - f.h); f.face = Math.atan2(-f.wx, -f.wz); f.buf.jump = 0; S.set(f, 'ledge'); show(f, 'grab'); S.emit(w, 'grab', { id: f.id, x: f.x, z: f.z, up: 1 }); return true; } }
  if (f.buf.jump > 0 && f.t > 3) {
    if (f.wt > 0 && f.kicks < KICKS) { // ดันเข้ากำแพง = ถีบขึ้นตรงๆ แล้วเอนกลับไปหาขอบ   ไม่ดันหรือดันออก = ดีดออกไกล
      const near = into > .3; f.buf.jump = 0; f.kicks++; f.dj = 0; f.vy = near ? 8.8 : 8; f.vx = f.wx * (near ? 2.4 : 7) + (near ? 0 : ix * mag * 2.5); f.vz = f.wz * (near ? 2.4 : 7) + (near ? 0 : iz * mag * 2.5); f.bt = near ? 0 : 12; f.wt = 0; f.t = 0; f.serial++; if (!near) f.face = Math.atan2(f.vx, f.vz);
      show(f, 'kick'); S.emit(w, 'wallkick', { id: f.id, x: f.x - f.wx * WIDE, y: f.y + .5, z: f.z - f.wz * WIDE, dx: f.wx, dz: f.wz });
    } else if (!f.dj) { // ดันก้าน = พุ่ง ได้ระยะ   ไม่ดัน = ได้ความสูง
      const go = mag > .3; f.buf.jump = 0; f.dj = 1; f.vy = go ? 6.4 : 8; if (go) { f.vx = ix * 11; f.vz = iz * 11; f.bt = 14; f.face = Math.atan2(ix, iz); } f.t = 0; f.serial++; show(f, go ? 'burst' : 'jump2'); S.emit(w, 'jump2', { id: f.id, x: f.x, y: f.y, z: f.z, dx: go ? ix : 0, dz: go ? iz : 0 });
    }
  }
  return false;
}
export const swift = (f, top = 7) => f.bt > 0 ? top + f.bt * .3 : top; // เพดานความเร็วกลางอากาศ
/* ---------- เกาะขอบยกพื้น ---------- */
function hang(S, w, f, q) {
  const [x, z, nx, nz, top] = f.hold; if (base(w, x - nx * (WIDE + .3), z - nz * (WIDE + .3)) < top - .1) { f.hold = null; S.set(f, 'jump'); f.vy = 0; return; } // ยกพื้นร่วงไปแล้ว
  const out = q.x * nx + q.z * nz; f.x = x; f.z = z; if (f.t < 5) return;
  if (out > .4 || f.t > 60) { f.hold = null; f.wt = 0; S.set(f, 'jump'); f.vy = 0; } else if (out < -.3 || f.buf.jump > 0 || f.buf.atk > 0) { f.buf.jump = f.buf.atk = 0; S.set(f, 'climb'); }
}
function haul(S, w, f) {
  const [x, z, nx, nz, top] = f.hold, u = Math.min(1, f.t / 12), k = Math.max(0, u - .4) / .6 * (WIDE + .4), a = top - HANG + Math.min(1, u * 1.5) * HANG; f.x = x - nx * k; f.z = z - nz * k; f.h = base(w, f.x, f.z); f.y = Math.max(0, a - f.h);
  if (f.t >= 12) { f.hold = null; f.y = 0; f.inv = 6; f.dj = f.kicks = 0; S.set(f, 'idle'); }
}
/* ---------- พุ่งตาม ---------- */
// พักก่อนพุ่งตามครั้งใหม่ (tick)   หมัดปิดชุดของนวมไม่ซัดลอย ฉากนี้จึงให้ลอยเตี้ยๆ ไม่งั้นมีชิ้นเดียวที่แทบไม่ได้พุ่งตาม
// วัดแล้ว: เดิมร่มได้พุ่งตาม 6 ครั้งต่อยก นวม 2 ครั้ง และตบส่งตกขอบด้วย ร่มจึงชนะ 75% (ตอนนี้ 60%)   ตอนนี้ตบลงตรงๆ ไม่ส่งใครตกฉาก
export const REST = 180, THIRD = 4, SLAM = 1.5;
export const lift = (w, o, m) => m.up || (isTall(w) && m.id === 'g3' ? THIRD : 0);
export function launched(w, f, o, m) { if (isTall(w) && f.id !== o.id && !m.leap && w.time >= f.lr) { f.lc = o.id; f.lt = CHASE; } }
const open = (S, w, f) => { const o = w.f[f.lc]; return o && !o.out && o.st === 'air' && !S.safe(o) && (STAND.includes(f.st) || f.st === 'jump' || f.st === 'atk' && f.hits.length > 0) ? o : null; };
export const canChase = (S, w, f) => isTall(w) && f.lt > 0 && !!open(S, w, f);
function chase(S, w, f, q) {
  const o = open(S, w, f); if (!o || hyp(o.x - f.x, o.z - f.z) > 9) return false; const a = S.dirTo(f, o); if (hyp(q.x, q.z) > .3 && Math.abs(S.wrap(Math.atan2(q.x, q.z) - a)) > 1.9) return false; // ดันก้านหนีจากเขาชัดๆ เท่านั้นที่ไม่นับว่าจะตาม
  f.buf.jump = 0; f.lt = 0; f.lr = w.time + REST; f.landed = false; o.vy = Math.max(o.vy, POP); S.start(w, f, 'lp', S.NONE); f.face = a; f.vx = f.vz = f.vy = 0; if (f.y <= 0) f.y = .06; show(f, 'leap', 30); S.emit(w, 'leap', { id: f.id, to: o.id, x: f.x, y: f.y, z: f.z, dx: Math.sin(a), dz: Math.cos(a) }); return true;
}
function leap(S, w, f) {
  if (f.t < 4) return; const o = w.f[f.lc], m = S.MOVES.lp, done = v => { S.set(f, 'jump'); f.vy = v; f.vx *= .3; f.vz *= .3; f.dj = 0; f.mt = 0; };
  if (!o || S.safe(o) || o.st !== 'air' || f.t > 28) return done(2);
  const dx = o.x - f.x, dz = o.z - f.z, dy = o.y - f.y + rise(w, o, f), r = hyp(dx, dz), d = Math.max(.01, hyp(r, dy)), n = Math.min(d, LEAP / HZ) / d; f.face = r > .05 ? Math.atan2(dx, dz) : f.face;
  if (r < 1.05 && Math.abs(dy) < 1.2) { const fx = Math.sin(f.face), fz = Math.cos(f.face); f.hits.push(o.id); o.combo = Math.max(o.combo, 3); S.land(w, f, o, m, fx, fz); f.vx = fx * 3; f.vz = fz * 3; if (f.st === 'atk') { S.set(f, 'jump'); f.vy = 5; f.dj = 0; } return; } // ตีซ้ำได้ครั้งเดียว แล้วคอมโบเต็มเหมือนเดิม
  f.vx = dx * n * HZ; f.vz = dz * n * HZ; f.vy = 0; f.x += dx * n; f.z += dz * n; f.y = Math.max(.06, f.y + dy * n);
}
/* ---------- เล็งแล้วซัดใส่ของที่พังได้ ---------- */
export const AIM = .61, FAST = 2.4, SPAN = 6.5; // ดันก้านตอนหมัดซัดโดน เบนทางที่ปลิวได้กี่เรเดียน (35 องศา)   ชนเร็วกว่านี้ถึงนับ   ชิ้นที่ไกลกว่านี้ไม่นับว่าอยู่ในทาง
const part = (w, i) => w.mem?.s?.[i] < 2 && mapOf(w).tall.there(mapOf(w).tall.pieces[i], w.time); // ยังไม่พัง และปีกของมันยังไม่ร่วง
// ปลิวจาก (x, z) ไปทาง (dx, dz) จะถึงชิ้นไหนก่อน   คืน [ชิ้น, ระยะ]
export function ahead(w, x, z, h, dx, dz) {
  const P = mapOf(w).tall?.pieces || []; let b = -1, bd = SPAN; P.forEach((p, i) => { if (!part(w, i) || h > p.y1 - .8 || h < p.y0 - .5) return; const v = -(dx * p.nx + dz * p.nz), at = p.nz ? p.z1 : p.nx < 0 ? p.x0 : p.x1; if (v < .25) return; const d = ((p.nz ? z : x) - at) * (p.nz || p.nx) / v; if (d < -.1 || d >= bd) return; const X = x + dx * d, Z = z + dz * d; if (X > p.x0 - .2 && X < p.x1 + .2 && Z > p.z0 - .2 && Z < p.z1 + .2 && see(w, { x, y: .3, z, h }, { x: x + dx * Math.max(0, d - .5), y: .3, z: z + dz * Math.max(0, d - .5), h })) { b = i; bd = d; } }); return [b, bd];
}
// ทางที่เขาจะปลิวถ้าเราดันก้านไปทาง (sx, sz)   มีชิ้นอยู่ใกล้ทางนั้นก็เข้าหาชิ้นนั้นพอดี
export function steerHit(w, f, o, dx, dz) {
  const m = hyp(f.sx, f.sz); if (m < .3) return [dx, dz, -1, 0]; const a = Math.atan2(dx, dz), wrap = v => Math.atan2(Math.sin(v), Math.cos(v)), want = wrap(Math.atan2(f.sx, f.sz) - a), h = stand(w, o) + o.y; if (Math.abs(want) > 2.2) return [dx, dz, -1, 0]; const t = Math.max(-AIM, Math.min(AIM, want));
  for (const k of [0, .09, -.09, .18, -.18, .27, -.27]) { const u = t + k; if (Math.abs(u) > AIM + .001) continue; const X = Math.sin(a + u), Z = Math.cos(a + u), [i, d] = ahead(w, o.x, o.z, h, X, Z); if (i >= 0) return [X, Z, i, d]; } return [Math.sin(a + t), Math.cos(a + t), -1, 0];
}
// หมัดซัดโดนแล้ว: คืนทิศใหม่กับแรงที่พอไปถึง
export function aimed(w, f, o, m, dx, dz, push, up) {
  if (!isTall(w) || !up || m.leap || o.id === f.id) return [dx, dz, push]; o.by = f.id; const [x, z, i, d] = steerHit(w, f, o, dx, dz); o.aim = i; return [x, z, i < 0 ? push : Math.max(push, Math.min(push * 1.6 + 2, d / (up / GRAV * 2) * 1.15 + 1.5))];
}
export const CRACK = 4, BREAK = 12; // ชนแล้วเจ็บเพิ่ม: ร้าว พัง
function smash(S, w, f) {
  if (f.st !== 'air' || f.sm > w.time) return; const P = mapOf(w).tall.pieces || [], A = f.h + f.y;
  for (let i = 0; i < P.length; i++) {
    const p = P[i]; if (!part(w, i) || A > p.y1 || A + 1.5 < p.y0) continue; const v = -(f.vx * p.nx + f.vz * p.nz); if (v < FAST || f.x < p.x0 - .3 || f.x > p.x1 + .3 || f.z < p.z0 - .3 || f.z > p.z1 + WIDE + .14) continue;
    const s = [...w.mem.s], n = ++s[i], by = w.f[f.by] && f.by !== f.id ? w.f[f.by] : null, dmg = n > 1 ? BREAK : CRACK, own = f.aim === i ? 1 : 0; w.mem = { ...w.mem, s, t: n > 1 && p.kind === 'tank' ? 75 : w.mem.t };
    if (!w.practice) f.hp = Math.max(0, f.hp - dmg * S.bite(w)); if (by) { by.dealt += dmg; by.lc = f.id; by.lt = CHASE + 14; } const ko = f.hp <= 0; f.sm = w.time + 24; f.aim = -1; f.combo = Math.min(f.combo, 3); f.bounce = 0; f.vx = p.nx * 1.6; f.vz = p.nz * 1.6; f.vy = 8; f.y = Math.max(f.y, .05); f.stop = n > 1 ? 8 : 5; if (by) by.stop = Math.max(by.stop, n > 1 ? 6 : 3); // ชนแล้วเด้งขึ้นตรงๆ คนซัดมีเวลาพุ่งตาม
    S.emit(w, 'smash', { i, n, id: by ? by.id : -1, to: f.id, x: f.x, y: f.y + .9, z: f.z, nx: p.nx, nz: p.nz, dmg, ko, own }); return;
  }
}
// ประตูม้วนพังแล้ว: ดันเข้าไป = ขึ้นบันไดในตึกไปโผล่ชั้นบนสุด
function doorway(S, w, f) {
  if (f.up > 0) { f.up--; return; } const i = mapOf(w).tall.pieces?.findIndex(p => p.kind === 'door') ?? -1, p = i < 0 ? null : mapOf(w).tall.pieces[i]; if (!p || w.mem?.s?.[i] !== 2 || !mapOf(w).tall.there(p, w.time) || !STAND.includes(f.st) && f.st !== 'jump' || f.h > .1 || f.y > 1 || f.x < p.x0 + .4 || f.x > p.x1 - .4 || f.z > p.z1 + WIDE + .06 || f.sz > -.3) return;
  S.emit(w, 'stairs', { id: f.id, x: f.x, z: f.z, x2: f.x, z2: p.z1 - 1 }); f.z = p.z1 - 1; put(w, f); f.y = 0; f.vx = f.vz = f.vy = 0; f.up = 60; f.inv = 10; S.set(f, 'idle'); f.serial++;
}
/* ---------- หลังขยับ: กำแพง ขั้น และพื้นใหม่ใต้เท้า ---------- */
// หลังเป็นกำแพง หน้าเป็นราว ออกไม่ได้
export function fence(w, f) {
  const T = mapOf(w).tall; if (!T || f.st === 'fall') return; const [z0, z1] = T.deep;
  if (f.z < z0 + WIDE) { f.z = z0 + WIDE; f.vz = f.st === 'air' ? Math.abs(f.vz) * .4 : Math.max(0, f.vz); if (f.y > 0) Object.assign(f, { wx: 0, wz: 1, wt: 8, wy: 0 }); } else if (f.z > z1 - WIDE) { f.z = z1 - WIDE; f.vz = f.st === 'air' ? -Math.abs(f.vz) * .4 : Math.min(0, f.vz); }
}
export function level(S, w) {
  const T = mapOf(w).tall; if (!T) return; const list = T.blocks(w.time);
  for (const f of w.f) {
    if (f.out || f.hold) continue; if (!f.stop) smash(S, w, f); doorway(S, w, f); fence(w, f); if (f.st === 'fall') { f.y += f.h; f.h = 0; continue; }
    const A = f.h + f.y, up = f.y > .01, lim = A + (up ? .3 : T.step);
    if (!(f.st === 'atk' && S.MOVES[f.move].reel)) for (let k = 0; k < 3; k++) for (const b of list) {
      if (b.y <= lim) continue; const l = f.x - b.x0 + WIDE, r = b.x1 + WIDE - f.x, n = b.z0 <= T.deep[0] ? 1e9 : f.z - b.z0 + WIDE, s = b.z1 + WIDE - f.z, p = Math.min(l, r, n, s); if (p <= 1e-9) continue;
      const nx = p === l ? -1 : p === r ? 1 : 0, nz = nx ? 0 : p === n ? -1 : 1, go = Math.min(p, Math.max(.1, p - WIDE + .1)), v = f.vx * nx + f.vz * nz; f.x += nx * go; f.z += nz * go;
      if (v < 0) { const c = f.st === 'air' ? 1.4 : 1; f.vx -= nx * v * c; f.vz -= nz * v * c; } if (up) Object.assign(f, { wx: nx, wz: nz, wt: 8, wy: b.y });
    }
    const n = base(w, f.x, f.z); if (n === f.h) continue; let y = Math.max(0, A - n); if (!up && y <= T.step + 1e-9 && !['jump', 'air', 'spawn'].includes(f.st)) y = 0; f.h = n; f.y = y;
  }
}
/* ---------- ของที่ปล่อยออกไป ---------- */
// คลื่นกับของที่ปา: วิ่งบนพื้นชั้นที่ปล่อย ขึ้นขั้นเล็กได้ ออกจากขอบแล้วไหลลงไปชั้นล่าง ชนข้างยกพื้นแล้วหยุด   คืน true = ชน
export function flow(w, s) {
  if (!isTall(w)) return false; const n = base(w, s.x, s.z); s.h ??= stand(w, w.f[s.by]) + w.f[s.by].y; if (n > s.h + mapOf(w).tall.step + .05) return true;
  s.h = n > s.h ? n : Math.max(n, s.h - 7 / HZ); return false;
}
export const over = (w, o, s) => isTall(w) ? stand(w, o) + o.y - s.h : o.y; // o อยู่สูงกว่าคลื่นเท่าไร
export const under = (w, o, s) => isTall(w) && over(w, o, s) < -1.2; // คลื่นผ่านเหนือหัว
// ลำโพงที่ปาไป   คืน true = ชนข้างยกพื้น
export function toss(w, b, free) { if (!isTall(w)) return false; const n = base(w, b.x, b.z); b.h ??= n; const A = b.h + b.y; if (!free && n > A + .1) return true; b.h = n; b.y = free ? Math.max(.3, A - n) : Math.max(0, A - n); return false; }
