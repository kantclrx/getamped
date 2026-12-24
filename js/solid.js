// ของแข็งในฉาก: กำแพงกับเสาที่ชนได้ บังได้ และพังได้   ฉากไหนอยากมีใส่ solidMap({ ..., solid: [wall(...), pillar(...)] }) ฉากอื่นไม่ผ่านไฟล์นี้เลย
// สถานะทั้งหมดอยู่ใน w.mem.s (ย้อนเวลาและเทียบลายนิ้วมือได้เอง)   หนึ่งชิ้น = { n: พังไปกี่ขั้น, t: กี่ tick ตั้งแต่เปลี่ยนขั้น, c: พักก่อนรับแรงครั้งต่อไป, x z: ทิศของแรงล่าสุด, v: แรงแค่ไหน }
//   n 0-2 = ยังตั้งอยู่ (รอยร้าวบอกเลขนี้)   3 = พังแล้ว / เสากำลังล้ม   4 = เสาล้มถึงพื้นแล้ว   5 = พื้นใต้หายไป ร่วงตาม
// กฎข้อเดียวของทุกชิ้น: แรงหนักสามครั้งพัง   คนที่ปลิวมาแรงเกินขีดของขั้นนั้นทะลุกำแพงทันที ยิ่งร้าวขีดยิ่งต่ำ
import { DMath as M } from './dmath.js'; import { slab, edge, mapOf } from './maps.js';
const { max, min, abs, sin, cos, hypot } = M;
export const SOLID = {
  H: 2.2, body: .42, out: .2,                    // สูงเท่าไรถึงข้ามได้ (กระโดดปกติ 1.5 ไม่พ้น)   ดันคนออกไม่เกินกี่เมตรต่อ tick
  smash: [5.4, 3.9, 2.6], crack: 2.2,              // ปลิวเข้ากำแพงกี่เมตรต่อวินาทีถึงทะลุ ตามขั้นรอยร้าว 0 1 2   ต่ำกว่านั้นแต่เกิน crack = เด้งกลับและร้าวขึ้นหนึ่งขั้น
  keep: .95, least: 6.5, lift: 5.5, hurt: 6, stop: 6, // ทะลุแล้วเหลือแรงกี่ส่วน (ไม่ต่ำกว่า least) ลอยขึ้น เจ็บ ค้างกี่ tick
  back: .45, hop: 3.6, bump: 2, pause: 4, rest: 14, // เด้งกลับกี่ส่วน ลอย เจ็บ ค้าง   ชิ้นเดียวกันรับแรงได้อีกในกี่ tick
  aim: .4,                                       // บอตตั้งใจซัดเข้ากำแพงบ่อยแค่ไหน
  warn: 54, len: 4.3, wide: .85, dmg: 14, over: 1.7, // เสา: เตือนกี่ tick ล้มยาวเท่าไร กว้างข้างละเท่าไร เจ็บ กระโดดพ้นที่สูงเท่าไร
};
// hard = แข็งกว่ากำแพงปกติกี่เท่า (กำแพงหนาที่ขอบ ต้องปลิวแรงกว่าจึงทะลุ)
export const wall = (ang, r, w = 1.5, h = .28, hard = 1) => ({ kind: 'wall', hard, ...slab(sin(ang) * r, cos(ang) * r, w, h, 0, ang) });
export const pillar = (x, z, r = .5) => ({ kind: 'pillar', ...slab(x, z, r, r, r) });
const up = p => p.n < 3, NOT = ['fall', 'ledge', 'climb', 'spawn'], fresh = defs => ({ s: defs.map(() => ({ n: 0, t: 0, c: 0, x: 0, z: 0, v: 0 })) });
export const defsOf = w => mapOf(w).solid || null, standing = w => { const D = defsOf(w); return D && w.mem ? D.filter((d, i) => up(w.mem.s[i])) : []; };

/* ---------- คำถามที่กติกาอื่นถาม ---------- */
// เส้นตรงจาก a ถึง b ไม่มีอะไรขวางไหม
export function crosses(d, ax, az, bx, bz, pad = 0) {
  const f = (x, z) => { const X = x - d.x, Z = z - d.z; return [X * d.k - Z * d.s, X * d.s + Z * d.k]; }, [px, pz] = f(ax, az), [qx, qz] = f(bx, bz); let a = 0, b = 1;
  for (const [p, q, h] of [[px, qx, d.w + pad], [pz, qz, d.h + pad]]) { const v = q - p; if (abs(v) < 1e-9) { if (abs(p) > h) return false; continue; } const t = (-h - p) / v, u = (h - p) / v; a = max(a, min(t, u)); b = min(b, max(t, u)); if (a > b) return false; } return true;
}
export const open = (w, ax, az, bx, bz) => !defsOf(w) || !standing(w).some(d => crosses(d, ax, az, bx, bz));
// จุดนี้อยู่ในของแข็งชิ้นไหน (-1 = ไม่มี)
export const at = (w, x, z, pad = .15) => { const D = defsOf(w); return D && w.mem ? D.findIndex((d, i) => up(w.mem.s[i]) && edge(d, x, z)[0] < pad) : -1; };
// ของที่พุ่งมาชน: แรงหนักนับเป็นหนึ่งครั้ง   ใช้ระหว่าง tick จึงสร้างก้อนใหม่ให้ w.mem
export function pelt(S, w, i, dx, dz, heavy) { S.emit(w, 'wall.fizz', { x: defsOf(w)[i].x, z: defsOf(w)[i].z, i }); if (heavy) { const s = w.mem.s.map(p => ({ ...p })); knock(S, w, s, i, dx, dz, 8); w.mem = { ...w.mem, s }; } }

/* ---------- แรง ---------- */
function knock(S, w, s, i, dx, dz, v) {
  const p = s[i], d = defsOf(w)[i]; if (!up(p) || p.c > 0) return; Object.assign(p, { n: p.n + 1, t: 0, c: SOLID.rest, x: dx, z: dz, v });
  S.emit(w, p.n < 3 ? 'wall.crack' : d.kind === 'pillar' ? 'wall.tip' : 'wall.break', { i, n: p.n, x: d.x, z: d.z, dx, dz });
}
function bodies(S, w, s) {
  const D = defsOf(w);
  for (const f of w.f) {
    if (f.out || f.stop > 0 || f.y > SOLID.H || NOT.includes(f.st)) continue;
    for (let i = 0; i < D.length; i++) {
      const p = s[i], d = D[i]; if (!up(p)) continue; const [e, nx, nz] = edge(d, f.x, f.z); if (e >= SOLID.body) continue;
      const vn = -(f.vx * nx + f.vz * nz), v = hypot(f.vx, f.vz);
      if (f.st === 'air' && vn > SOLID.crack) {
        const x = f.vx / v, z = f.vz / v, at = { id: f.id, i, n: p.n, x: f.x, y: f.y, z: f.z, dx: x, dz: z, v: vn, vx: f.vx, vy: f.vy, vz: f.vz };
        if (d.kind === 'wall' && vn >= SOLID.smash[p.n] * d.hard) {
          Object.assign(p, { n: 3, t: 0, c: 0, x, z, v }); const k = max(SOLID.least, v * SOLID.keep); f.vx = x * k; f.vz = z * k; f.vy = max(f.vy, SOLID.lift); f.stop = SOLID.stop; S.cost(w, f, SOLID.hurt); S.emit(w, 'wall.smash', at); continue;
        }
        knock(S, w, s, i, x, z, vn); const k = vn * (1 + SOLID.back); f.vx += nx * k; f.vz += nz * k; f.vy = max(f.vy, SOLID.hop); f.stop = SOLID.pause; S.cost(w, f, SOLID.bump); S.emit(w, 'wall.bump', at);
      } else if (vn > 0) { f.vx += nx * vn; f.vz += nz * vn; } // เดินหรือโดนดันเบาๆ: ไถลไปตามผิว
      const o = min(SOLID.out, SOLID.body - e); f.x += nx * o; f.z += nz * o;
    }
  }
}
// จุดนี้อยู่ใต้เสาที่กำลังล้มไหม (ไกลจากโคนเท่าไร ห่างแกนเท่าไร)
export const under = (d, p, x, z, pad = 0) => { const X = x - d.x, Z = z - d.z, a = X * p.x + Z * p.z; return a > -.3 - pad && a < SOLID.len + pad && abs(X * p.z - Z * p.x) < SOLID.wide + pad; };
function topple(S, w, s, i) {
  const D = defsOf(w), d = D[i], p = s[i]; p.n = 4; p.t = 0; let hit = 0;
  for (const f of w.f) if (!f.out && f.y < SOLID.over && !S.safe(f) && under(d, p, f.x, f.z, .2)) { const side = (f.x - d.x) * p.z - (f.z - d.z) * p.x < 0 ? -1 : 1; f.combo = 0; hit++; S.zap(w, f, SOLID.dmg, p.z * side, -p.x * side); } // ปลิวออกด้านข้างของเสา
  D.forEach((o, j) => { if (j !== i && up(s[j]) && crosses(o, d.x, d.z, d.x + p.x * SOLID.len, d.z + p.z * SOLID.len, .5)) { s[j].c = 0; Object.assign(s[j], { n: 2 }); knock(S, w, s, j, p.x, p.z, 8); } }); // ทับกำแพงไหน กำแพงนั้นพัง
  S.emit(w, 'wall.fall', { i, hit, x: d.x, z: d.z, dx: p.x, dz: p.z });
}
function tick(S, w, mem, strikes) {
  const D = defsOf(w), s = mem.s.map(p => ({ ...p, t: min(9999, p.t + 1), c: max(0, p.c - 1) }));
  for (const f of strikes) { const m = S.MOVES[f.move]; if (m.lv < 2 && m.kind === 'light') continue; D.forEach((d, i) => { if (!up(s[i])) return; const [e, nx, nz] = edge(d, f.x, f.z); if (S.struck([f], f.x - nx * max(0, e), f.z - nz * max(0, e), .1)) knock(S, w, s, i, sin(f.face), cos(f.face), 7); }); }
  bodies(S, w, s);
  s.forEach((p, i) => { if (D[i].kind === 'pillar' && p.n === 3 && p.t >= SOLID.warn) topple(S, w, s, i); if (up(p) && S.rad(w, D[i].x, D[i].z) > w.R + .1) { Object.assign(p, { n: 5, t: 0 }); S.emit(w, 'wall.sink', { i, x: D[i].x, z: D[i].z }); } });
  return { ...mem, s };
}
const num = v => typeof v === 'number' && Number.isFinite(v) && abs(v) < 1e5;
export const solidMap = m => ({ ...m, start: () => fresh(m.solid), tick, fits: v => Array.isArray(v.s) && v.s.length === m.solid.length && v.s.every(p => !!p && typeof p === 'object' && ['n', 't', 'c', 'x', 'z', 'v'].every(k => num(p[k])) && [0, 1, 2, 3, 4, 5].includes(p.n)), key: () => JSON.stringify([SOLID, m.solid]) + tick + bodies + knock + topple });

/* ---------- เท้าของบอต (เรียกจาก tread.js) ---------- */
const dice = (w, me, k, every) => ((Math.floor(w.tick / every) * 7 + me.id * 13 + k * 31 + w.salt * 3 + w.round * 101) * 2654435761 >>> 0) / 2 ** 32;
export function around(w, me, q) {
  if (!w.mem || !me || me.out || !['idle', 'walk', 'run'].includes(me.st)) return q; const D = defsOf(w), S = standing(w), go = (x, z, run) => { const l = Math.hypot(x, z) || 1; q.x = x / l; q.z = z / l; q.run = run; return q; };
  // เสากำลังล้มใส่: เห็นช้าเท่าคน แล้ววิ่งออกข้าง
  for (let i = 0; i < D.length; i++) { const p = w.mem.s[i], d = D[i]; if (d.kind === 'pillar' && p.n === 3 && p.t > 16 && under(d, p, me.x, me.z, .5)) { const s = (me.x - d.x) * p.z - (me.z - d.z) * p.x < 0 ? -1 : 1; q.atk = q.skill = q.ult = q.guard = false; return go(p.z * s, -p.x * s, true); } }
  if (!S.length || q.guard) return q; const o = w.f[me.tg] && !w.f[me.tg].out ? w.f[me.tg] : w.f.find(f => f !== me && !f.out); if (!o) return q;
  const ox = o.x - me.x, oz = o.z - me.z, d = Math.hypot(ox, oz) || .01, seen = open(w, me.x, me.z, o.x, o.z); if (!seen && (q.atk || q.skill) && dice(w, me, 1, 60) > .15) q.atk = q.skill = false; // ตีไปก็โดนกำแพง
  // จงใจซัดเข้ากำแพง: ยืนฝั่งตรงข้ามกำแพงโดยมีเขาอยู่ตรงกลาง แล้ววิ่งพุ่งใส่
  if (seen && d < 4.5 && !q.skill && !q.ult && !['down', 'rise', 'ledge', 'fall'].includes(o.st) && dice(w, me, 2, 110) < SOLID.aim) {
    let W = null, bd = 3.4; for (const s of S) if (s.kind === 'wall') { const e = edge(s, o.x, o.z); if (e[0] < bd) { bd = e[0]; W = e; } }
    if (W) { const sx = o.x + W[1] * 2.1, sz = o.z + W[2] * 2.1, line = -(ox * W[1] + oz * W[2]) / d; if (line > .86) { if (d < 3.2) { go(ox, oz, true); if (me.st === 'run' && d < 2.6) q.atk = true; } } else if (Math.hypot(sx, sz) < w.R - 1 && open(w, me.x, me.z, sx, sz)) { q.atk = false; go(sx - me.x, sz - me.z, true); } }
  }
  const l = Math.hypot(q.x, q.z); if (l < .12) return q; const x = q.x / l, z = q.z / l, to = !seen && (x * ox + z * oz) / d > .35, gx = to ? o.x : me.x + x * 1.5, gz = to ? o.z : me.z + z * 1.5; let block = null, bd = 1e9; for (const s of S) if (crosses(s, me.x, me.z, gx, gz, .4)) { const e = edge(s, me.x, me.z)[0]; if (e < bd) { bd = e; block = s; } }
  if (!block) return q; let best = null, bv = 1e9; const L = (x, z) => { const X = x - block.x, Z = z - block.z; return [X * block.k - Z * block.s, X * block.s + Z * block.k]; }, [mx, mz] = L(me.x, me.z), [tx, tz] = L(gx, gz); // อ้อมมุมที่ใกล้กว่า   มุมที่ไปถึงแล้วยังมองไม่เห็นเป้าได้แต้มลบ ไม่งั้นเดินไปมาระหว่างสองมุม
  for (const u of [-1, 1]) for (const v of [-1, 1]) { const X = u * (block.w + .75), Z = v * (block.h + .75), wx = block.x + X * block.k + Z * block.s, wz = block.z - X * block.s + Z * block.k; if (Math.hypot(wx, wz) > w.R - .5 || crosses(block, me.x, me.z, wx, wz, .3)) continue; const c = Math.hypot(X - mx, Z - mz), t = c + Math.hypot(tx - X, tz - Z) + (crosses(block, wx, wz, gx, gz, .3) ? 4 : 0); if (c > .25 && t < bv) { bv = t; best = [wx, wz]; } }
  if (best) return go(best[0] - me.x, best[1] - me.z, q.run || to); const e = edge(block, me.x, me.z), s = x * -e[2] + z * e[1] > 0 ? 1 : -1; return go(-e[2] * s + e[1] * .3, e[1] * s + e[2] * .3, q.run);
}
