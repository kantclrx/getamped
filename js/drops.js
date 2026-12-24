// ของโจรที่ร่วงจากรอยแยกลงมากลางสนาม: ปาใส่คน กิน หรือใช้   ทั้งไฟล์เป็นกติกาล้วน อยู่ใน w.drop จึงถูกนับในลายนิ้วมือ ย้อนเวลา และส่งให้เพื่อนได้เอง
// w.drop ไม่มี = ปิด ทุกอย่างเดินเหมือนเดิมทุก tick
// ปุ่มตีปุ่มเดียว: ใกล้ของ = เก็บ / ถืออยู่ = กิน ใช้ หรือปา ตามคำบนปุ่ม / โดดแล้วตี = ปาทิ้งได้ทุกชิ้น   สกิล กัน กระโดด ท่าไม้ตาย ยังเป็นของเรา
// กฎข้อเดียวกับของทุกชิ้น: นอนอยู่ = ไม่มีท่าไหนแตะได้ / ถืออยู่หรือออกฤทธิ์อยู่ = ไปกับตัวคน โดนตีแล้วหลุดมือ / ปาแล้ว = ลูกยิงธรรมดาใน w.shots ใครปัด หลบ หยุดเวลาลูกยิงได้ ก็ทำกับของนี้ได้
// กฎข้อเดียวของคนที่ออกฤทธิ์อยู่: ท่าเบาเด้งออก ท่าหนักจบฤทธิ์ทันที
import { DMath as Math } from './dmath.js'; import { mapOf } from './maps.js'; const hyp = Math.hypot, HZ = 60;
const H = { kind: 'skill', lv: 2, y: 1.15, side: .85, thing: 1, notrail: 1 }, L = { ...H, kind: 'light' }, UP = { air: 1, len: 60, land: 8 };
/* ---------- ท่าของคนที่ถือของ และผลของของแต่ละชิ้น ---------- */
const THROW = { ...L, name: 'ปาของ', from: 13, to: 13, next: 99, len: 32, dmg: 0, act: 'throw', aim: 1 };
export const DROP_MOVES = {
  dr_g: { ...L, name: 'เก็บของ', from: 5, to: 5, next: 99, len: 13, dmg: 0, act: 'grab' },
  dr_t: THROW, dr_ta: { ...THROW, ...UP, from: 8, to: 8 },
  dr_e: { ...L, name: 'กินของ', from: 42, to: 42, next: 99, len: 50, dmg: 0, act: 'eat' },
  dr_m: { ...L, name: 'เปิดกล่องเพลง', from: 22, to: 22, next: 99, len: 36, dmg: 0, act: 'song' },
  dr_s: { ...L, name: 'ของปลิว', sub: 1, lv: 1, dmg: 4, push: 4, stun: 24, react: 'headL', shot: { v: 13, len: 40, r: .38, grow: 0, over: 1.1, own: 1 } },
  // ระฆัง: ลูกที่ครอบ แรงชนตอนคนข้างในวิ่ง และคลื่นตอนตีจากข้างใน
  dr_b: { ...L, name: 'ระฆังครอบ', sub: 1, dmg: 3, push: 0, stun: 14, react: 'gut', shot: { v: 10.5, len: 44, r: .55, grow: 0, over: 1.4, own: 1 } },
  dr_bn: { ...L, name: 'ระฆังชน', sub: 1, lv: 1, dmg: 1, push: 4, stun: 14, react: 'gut' },
  dr_k: { ...L, name: 'ตีระฆังจากข้างใน', from: 12, to: 12, next: 99, len: 26, dmg: 0, act: 'ring' },
  dr_kw: { ...L, name: 'เสียงระฆัง', sub: 1, dmg: 4, push: 11, stun: 26, react: 'headR' },
  // ซาลาเปา: พุงเด้ง และลมออก
  dr_bm: { ...L, name: 'พุงเด้ง', sub: 1, lv: 1, dmg: 2, push: 8, stun: 20, react: 'gut' },
  dr_p: { ...L, name: 'ลมออก', sub: 1, from: 1, to: 30, next: 99, len: 42, dmg: 0, act: 'puff' },
  dr_pb: { ...L, name: 'ลมออกชน', sub: 1, dmg: 6, push: 6, up: 5, react: 'launch' },
  // เก้าอี้: พื้นดีดคนที่ไม่มีที่นั่ง
  dr_c: { ...H, name: 'พื้นดีด', sub: 1, dmg: 5, push: 0, up: 6.2, react: 'launch' },
};
/* ---------- รายการของ: เพิ่มชิ้นใหม่ที่นี่กับรูปใน drops.view.js ---------- */
// word = คำบนปุ่มตี   use = ท่าตอนยืน   fly = ปาแล้วเป็นลูกยิงท่าไหน   keep = ปาพลาดแล้วยังเก็บขึ้นมาปาต่อได้กี่ครั้ง   min = ตกเมื่อยังเหลืออย่างน้อยกี่คน
export const THINGS = {
  bell: { name: 'ระฆังเดินได้', type: 'throw', word: 'ปา', use: 'dr_t', fly: 'dr_b', keep: 3 },
  bun: { name: 'ซาลาเปาพองลม', type: 'eat', word: 'กิน', use: 'dr_e', fly: 'dr_s' },
  chairs: { name: 'เก้าอี้ดนตรี', type: 'use', word: 'เปิด', use: 'dr_m', fly: 'dr_s', min: 3 },
};
const KEYS = Object.keys(THINGS), alive = w => w.f.filter(f => !f.out);
// tick: เตือนก่อนตก นอนได้ ถือได้ พักก่อนหยิบใหม่   เมตร: ระยะหยิบ ระยะหมัด
export const FALL = 180, LIE = 480, HOLD = 300, REST = 20, REACH = 1.1, FIST = 1.7;
export const PUFF = 270, LEAK = 60, FAT = 1.2, COVER = 150, SHAKE = 30, SPARE = 360, WAVE = 2.3, SONG = 240, SEAT = .8; // ซาลาเปา ระฆัง เก้าอี้
const FIRST = 540, EVERY = 840, JIT = 120, SLIM = 5.4; // ชิ้นแรก ห่างกัน บวกอีกไม่เกิน และสนามแคบกว่านี้ไม่มีของใหม่
/* ---------- พื้น: ถามจาก maps.js ผ่าน S ที่เดียว ---------- */
export const floor = (S, w, x, z, pad = 0) => S.rad(w, x, z) <= w.R - pad, near = (S, w, x, z, pad) => floor(S, w, x, z, pad) ? [x, z] : floor(S, w, 0, 0, pad) ? [0, 0] : S.inside(w, x, z, pad); // ไม่มีพื้นแล้ว = ลงกลางแทน กลางก็ไม่มี = ที่ใกล้สุด
const calm = (S, w, x, z) => floor(S, w, x, z, 1.1) && !S.hot?.(w, x, z); // hot = ฉากกำลังเล็งจุดนี้อยู่ ไม่เตือนสองอย่างซ้อนกัน
/* ---------- ของที่วางอยู่ตั้งแต่เริ่มยก: เฉพาะฉากกว้างที่มีช่อง gifts ใน maps.js ---------- */
// ไม่ใช่ทุกยก แต่ไม่ว่างสองยกติด   ทุกคนห่างชิ้นใกล้สุดของตัวเองเท่ากัน (ต่างได้ไม่เกิน EVEN เมตร ห้าคนขึ้นไป LOOSE) และไม่ใกล้กว่า FAR   นอนอยู่จนมีคนเก็บหรือพื้นหาย
export const OLD = 900, FAR = 3, EVEN = .6, LOOSE = .9, LOT = n => n < 3 ? 1 : n < 5 ? 2 : 3; const TRY = 60, ODDS = .5, APART = 2.6, SEEN = 3.6; // SEEN = ฝั่งใกล้กล้องวางได้ลึกแค่นี้ เกินนี้หลุดจอมือถือแนวนอน   OLD = เลขของชิ้นที่วางไว้ก่อน เก็บครั้งแรกแล้วเลขลด 100 กลับไปใช้อายุปกติ
const most = w => mapOf(w).gifts ? LOT(alive(w).length) : alive(w).length > 5 ? 2 : 1; // บนพื้นพร้อมกันได้กี่ชิ้น
const roll = (w, i) => { const v = (dice(w, i) + .37) * (dice(w, i + 5000) + .61) * 997; return v - Math.floor(v); }; // dice สองเลขติดกันสัมพันธ์กันเป็นเส้นตรง มุมกับระยะต้องไม่ผูกกัน
const luck = (w, round) => roll({ ...w, round }, 8000) < ODDS || round > 1 && roll({ ...w, round: round - 1 }, 8000) >= ODDS;
function pile(S, w, k) {
  const two = w.f.length < 3; // สองคน: บนเส้นแบ่งครึ่งฝั่งไกลกล้องเสมอ (ฝั่งใกล้หลุดจอมือถือแนวนอน) ใกล้ไกลแล้วแต่ยก
  for (let i = 0; i < TRY; i++) {
    const a = two ? 3.141592654 : Math.floor(roll(w, 8100 + i * 2) * 32) * .19634954, r = (two ? 5.2 : k < 2 ? .4 : w.R * .75) * roll(w, 8101 + i * 2), at = Array.from({ length: k }, (_, j) => { const b = a + j / k * 6.283185307; return [Math.sin(b) * r, Math.cos(b) * r]; });
    if (at.some(([x, z], j) => z > SEEN || !calm(S, w, x, z) || at.some(([X, Z], l) => l < j && hyp(X - x, Z - z) < APART))) continue;
    const d = w.f.map(f => Math.min(...at.map(([x, z]) => hyp(f.x - x, f.z - z)))), lo = Math.min(...d); if (lo >= FAR && Math.max(...d) - lo <= (w.f.length < 5 ? EVEN : LOOSE)) return at;
  }
  return null;
}
export function stock(S, w) {
  // ฉากที่บอกเองว่าของวางตรงไหน: ทุกยกมี ทุกชิ้นอยู่ที่สูง
  if (mapOf(w).laid) { const T = KEYS.filter(k => (THINGS[k].min || 2) <= w.f.length), a = Math.floor(roll(w, 8002) * T.length); mapOf(w).laid(w.f.length, Math.floor(roll(w, 8001) * 2)).forEach(([x, z], i) => w.drop.on.push({ n: OLD + i, k: T[(a + i) % T.length], st: 'lie', x, z, t: 0, by: -1, rest: 0, u: 0, sh: 0 })); return; }
  if (!mapOf(w).gifts || !luck(w, w.round)) return; const n = w.f.length; let at = null;
  for (let k = Math.min(LOT(n), 1 + Math.floor(roll(w, 8001) * LOT(n))); k > 0 && !at; k--) at = pile(S, w, k);
  const T = KEYS.filter(k => (THINGS[k].min || 2) <= n), a = Math.floor(roll(w, 8002) * T.length); (at || []).forEach(([x, z], i) => w.drop.on.push({ n: OLD + i, k: T[(a + i) % T.length], st: 'lie', x, z, t: 0, by: -1, rest: 0, u: 0, sh: 0 }));
}
// เลขสุ่มที่ทุกเครื่องได้ตรงกัน มาจากเลขประจำตา ยก และลำดับชิ้นเท่านั้น
const dice = (w, i) => { let h = (w.drop.s * 31 + w.round * 977 + i * 7919) % 2147483647; for (let k = 0; k < 4; k++) h = (h * 48271 + 11) % 2147483647; return h / 2147483647; };
export const freshDrop = s => ({ s: s % 2147483647, n: 0, on: [], fx: [], song: null });
export const when = (w, n) => FIRST + n * EVERY + Math.floor(dice(w, n * 20) * JIT); // ชิ้นที่ n เริ่มเตือนตอนไหนของยก
// วนแบบ ปา กิน ใช้ ให้ครบก่อนซ้ำ เริ่มที่แบบไหนแล้วแต่ยก
const kindOf = (w, n) => { const all = KEYS.filter(k => (THINGS[k].min || 2) <= Math.max(2, alive(w).length)), T = [...new Set(all.map(k => THINGS[k].type))], a = Math.floor(dice(w, 9001) * T.length), c = all.filter(k => THINGS[k].type === T[(a + n) % T.length]); return c[Math.floor(dice(w, n * 20 + 1) * c.length)]; };
// จุดตก: แปดจุดจากเลขสุ่ม เลือกจุดที่ทุกคนไกลเท่ากันที่สุด เอนไปทางคนที่พลังน้อยกว่านิดเดียว แล้วล็อก
function spot(S, w, n) {
  const all = alive(w), avg = all.reduce((a, f) => a + f.hp, 0) / all.length; let best = null, bs = 1e9;
  for (let i = 0; i < 8; i++) {
    const a = dice(w, n * 20 + 2 + i * 2) * 6.283185307, r = w.R * (.28 + .42 * Math.sqrt(dice(w, n * 20 + 3 + i * 2))), x = Math.sin(a) * r, z = Math.cos(a) * r; if (!calm(S, w, x, z)) continue;
    let lo = 1e9, hi = -1e9; for (const f of all) { const d = hyp(f.x - x, f.z - z) - Math.max(-.6, Math.min(.6, (f.hp - avg) * .02)); lo = Math.min(lo, d); hi = Math.max(hi, d); } const s = hi - lo + i * .001; if (s < bs) { bs = s; best = [x, z]; }
  }
  return best;
}
export const held = (w, f) => w.drop?.on.find(o => o.st === 'held' && o.by === f.id);
const has = (w, f, k) => w.drop?.fx.find(e => e.k === k && e.by === f.id);
export const puffed = (w, f) => has(w, f, 'bun'), belled = (w, f) => has(w, f, 'bell');
const LOSE = ['hurt', 'air', 'stun', 'down', 'fall', 'ledge', 'climb', 'spawn'], OFF = ['air', 'stun', 'down', 'fall', 'ledge', 'climb', 'spawn'];
const lay = (S, w, o, x, z) => { o.by = -1; o.t = 0; if (floor(S, w, x, z, .1)) Object.assign(o, { st: 'lie', x, z, rest: REST }); else o.st = 'gone'; };
// หลุดมือ = กระเด้งเข้าหากลางสนาม ใครหนีไปถือริมขอบแล้วโดนตี ของกลับไปหาคนอื่น
const spill = (S, w, o, f) => { const [x, z] = S.inside(w, f.x, f.z, .4), [a, b] = S.home(w, x, z), k = Math.min(1.5, S.rad(w, x, z)); lay(S, w, o, x + a * k, z + b * k); };
const drop = (w, e) => { w.drop.fx = w.drop.fx.filter(x => x !== e); };
const unbell = (S, w, e) => { drop(w, e); w.drop.fx.push({ k: 'spare', by: e.by, t: SPARE, s: 0, hits: [] }); const f = w.f[e.by]; S.emit(w, 'dropoff', { id: e.by, x: f.x, z: f.z, y: f.y }); };
const rocket = (S, w, f) => { const a = f.face; S.start(w, f, 'dr_p', { ...S.NONE }); f.face = a; f.vx = f.vz = 0; f.y = 0; f.vy = 0; S.emit(w, 'dropleak', { id: f.id, x: f.x, z: f.z, dx: -Math.sin(a), dz: -Math.cos(a) }); };

// ปุ่มตีทำอะไรตอนนี้   ตัวหนังสือบนปุ่มถามจากที่นี่ เห็นคำไหนกดแล้วได้อย่างนั้น   null = ท่าตีของเราตามปกติ
export function verb(S, w, f, air = f.st === 'jump') {
  const e = belled(w, f); if (e) return { id: 'dr_k', word: 'เหง่ง', k: 'bell' };
  const o = held(w, f); if (o) return air ? { id: 'dr_ta', word: 'ปา', k: o.k } : { id: THINGS[o.k].use, word: THINGS[o.k].word, k: o.k };
  if (air || puffed(w, f)) return null; const g = w.drop.on.find(o => o.st === 'lie' && o.rest < 1 && hyp(o.x - f.x, o.z - f.z) < REACH && Math.abs(S.rise(w, o, f)) < 1);
  return g && S.foes(w, f).every(q => q.y > 1.5 || Math.abs(S.rise(w, q, f)) > 1 || S.safe(q) || hyp(q.x - f.x, q.z - f.z) >= FIST) ? { id: 'dr_g', word: 'เก็บ', k: g.k } : null; // มีคนยืนในระยะหมัด = ต่อยก่อน
}
// ของที่ออกฤทธิ์เปลี่ยนสิ่งที่ปุ่มสั่ง: พองอยู่วิ่งไม่ได้ อยู่ในระฆังเดินกับตีได้อย่างเดียว
export function steer(S, w, f, q) {
  const b = belled(w, f); if (b) { const m = hyp(q.x, q.z) || 1, k = b.s > 0 ? 0 : Math.min(1, m) / m; f.buf.skill = f.buf.jump = f.buf.ult = 0; if (b.s > 0) f.buf.atk = 0; return { ...S.NONE, x: q.x * k, z: q.z * k, atk: q.atk && !(b.s > 0) }; }
  if (puffed(w, f)) { const m = Math.max(1, hyp(q.x, q.z)); return { ...q, x: q.x / m * .8, z: q.z / m * .8, run: false }; } return q;
}
// จังหวะที่ท่าออกผล   คืน true = ท่านี้เคลื่อนตัวเอง
export function act(S, w, f, m) {
  const x = Math.sin(f.face), z = Math.cos(f.face);
  if (m.act === 'puff') { // ลมออก: พุ่งถอยหลังราวสามเมตร เลยขอบได้
    const v = f.t <= m.to ? 12.4 * (1 - f.t / (m.to + 1)) : 0; f.vx = -x * v; f.vz = -z * v; f.x += f.vx / HZ; f.z += f.vz / HZ; if (v > 3) for (const q of S.foes(w, f)) if (!f.hits.includes(q.id) && q.y < 1.2 && Math.abs(S.rise(w, q, f)) < 1 && !S.safe(q) && hyp(q.x - f.x, q.z - f.z) < 1.05) { f.hits.push(q.id); S.touchHit(w, f, q, S.MOVES.dr_pb, q.x, q.z, -x, -z); }
    if (f.t >= m.len) S.set(f, 'idle'); return true;
  }
  if (f.t !== m.from || m.act === 'grab') return false;
  if (m.act === 'ring') { const e = belled(w, f); if (!e) return false; unbell(S, w, e); S.emit(w, 'dropring', { id: f.id, x: f.x, z: f.z }); for (const q of S.foes(w, f)) { const dx = q.x - f.x, dz = q.z - f.z, d = hyp(dx, dz) || .01; if (d < WAVE && q.y < 1.2 && Math.abs(S.rise(w, q, f)) < 1) S.touchHit(w, f, q, S.MOVES.dr_kw, q.x, q.z, dx / d, dz / d); } return false; }
  const o = held(w, f); if (!o) return false; const D = w.drop;
  if (m.act === 'throw') { const n = ++w.shotN; w.shots.push({ n, by: f.id, move: THINGS[o.k].fly, x: f.x + x * .7, z: f.z + z * .7, dx: x, dz: z, t: 0, k: 1, port: 0, hits: [] }); Object.assign(o, { st: 'fly', by: -1, t: 0, sh: n, u: o.u + 1, x: f.x + x * .7, z: f.z + z * .7 }); S.emit(w, 'dropthrow', { id: f.id, x: f.x, z: f.z, dx: x, dz: z, what: o.k }); return false; }
  o.st = 'gone';
  if (m.act === 'eat') { D.fx.push({ k: 'bun', by: f.id, t: PUFF, s: 0, hits: [] }); S.emit(w, 'dropeat', { id: f.id, x: f.x, z: f.z, what: o.k }); }
  else if (m.act === 'song') { // เก้าอี้น้อยกว่าคนหนึ่งตัว ห่างกลางเท่ากันหมด ไม่มีตัวไหนเป็นของคนเปิด
    const n = Math.max(1, alive(w).length - 1), r = n < 2 ? 0 : Math.min(3, w.R * .6), a0 = dice(w, 7000 + D.n) * 6.283185307, c = [], [cx, cz] = near(S, w, 0, 0, .6);
    for (let i = 0; i < n; i++) { const a = a0 + i / n * 6.283185307, at = [r, r * .5, 0].find(r => floor(S, w, cx + Math.sin(a) * r, cz + Math.cos(a) * r, .5)); if (at !== undefined && (at || !i)) c.push({ x: cx + Math.sin(a) * at, z: cz + Math.cos(a) * at, by: -1 }); }
    if (c.length) { D.song = { by: f.id, t: SONG, c }; S.emit(w, 'dropsong', { id: f.id, x: f.x, z: f.z, n: c.length }); }
  }
  return false;
}
// มีหมัดกำลังจะโดน o   คืน true = ของที่ออกฤทธิ์อยู่รับไว้แล้ว
export function meet(S, w, f, o, m, dx, dz, far) {
  const at = { x: o.x - dx * .3, y: o.y + 1.1, z: o.z - dz * .3, dx, dz, id: f.id, to: o.id, move: m.id }, hurt = d => { if (!w.practice) o.hp -= d * S.bite(w); o.comboDmg += d; f.dealt += d; }, back = v => { if (!far) { f.vx = -dx * v; f.vz = -dz * v; f.stop = Math.max(f.stop, 4); } };
  if (m.id === 'dr_b' && !has(w, o, 'bell') && !has(w, o, 'spare')) { // ระฆังครอบ: ตัวลงพื้น ของในมือหลุด
    if (o.y > .3) return false; hurt(Math.min(m.dmg, S.spare(w, o))); const g = held(w, o); if (g) spill(S, w, g, o); const p = puffed(w, o); if (p) drop(w, p); const b = w.drop.on.find(x => x.st === 'fly' && x.k === 'bell' && hyp(x.x - o.x, x.z - o.z) < 1.6); if (b) b.st = 'gone';
    o.y = 0; o.vx = o.vz = o.vy = 0; S.set(o, 'hurt'); o.stun = m.stun; o.react = m.react; w.drop.fx.push({ k: 'bell', by: o.id, t: COVER, s: 0, hits: [] }); S.emit(w, 'dropcover', at); return true;
  }
  const b = belled(w, o); if (b) { if (m.kind !== 'light' || m.pop) { unbell(S, w, b); return false; } const d = Math.min(3, S.spare(w, o)); hurt(d); if (b.s < 1 && b.s > -45) b.s = b.s < 0 ? b.s : SHAKE; back(11); S.emit(w, 'dropbong', { ...at, dmg: d }); return true; }
  const p = puffed(w, o); if (!p) return false; const light = m.kind === 'light' && !m.pop, d = Math.max(1, Math.round(m.dmg * (light ? .5 : 1))); if (o.hp - d * S.bite(w) <= 0) { drop(w, p); return false; }
  hurt(d); S.gain(f, d * 1.7 * S.bite(w)); S.gain(o, d * 1.2 * S.bite(w)); if (light) { back(5); o.vx += dx * 1.5; o.vz += dz * 1.5; S.emit(w, 'dropboing', { ...at, dmg: d }); return true; }
  drop(w, p); if (o.y > .3) return false; o.stop = 7; if (!far) f.stop = Math.max(f.stop, 7); S.emit(w, 'dropburst', { ...at, dmg: d }); rocket(S, w, o); return true;
}
export const carry = (w, move) => { for (const o of w.drop.on) if (o.st === 'warn' || o.st === 'lie') move(o); for (const c of w.drop.song?.c || []) move(c); }; // พื้นขยับ ของที่อยู่บนพื้นไปด้วย
export function tickDrops(S, w) {
  const D = w.drop; if (w.phase === 'ready') return; if (w.phase !== 'fight') { D.on = []; D.fx = []; D.song = null; return; }
  // ประกาศชิ้นใหม่   สนามแคบแล้วไม่มีของใหม่ ช่วงตัดสินจึงไม่มีดวง
  if (w.time === when(w, D.n) && !mapOf(w).laid) { const n = D.n++, p = w.R > SLIM && D.on.length < most(w) && spot(S, w, n); if (p) { const k = kindOf(w, n); D.on.push({ n, k, st: 'warn', x: p[0], z: p[1], t: 0, by: -1, rest: 0, u: 0, sh: 0 }); S.emit(w, 'dropsoon', { x: p[0], z: p[1], what: k, n }); } }
  for (const o of D.on) {
    o.t++; if (o.rest > 0) o.rest--; const bye = (x, z, y = .3) => { o.st = 'gone'; S.emit(w, 'dropgone', { x, y, z, what: o.k, n: o.n }); };
    if (o.st === 'warn' && !floor(S, w, o.x, o.z)) [o.x, o.z] = near(S, w, o.x, o.z, .3); // พื้นตรงนั้นหายไปแล้ว = ย้ายวงเตือนไปกลางทันที ไม่ให้วงลอยอยู่บนอากาศ
    if (o.st === 'warn' && S.hot?.(w, o.x, o.z)) { const p = spot(S, w, o.n); if (!p) { bye(o.x, o.z, 2.4); continue; } o.x = p[0]; o.z = p[1]; o.t = 0; S.emit(w, 'dropsoon', { x: o.x, z: o.z, what: o.k, n: o.n }); } // ฉากเพิ่งมาเล็งตรงนี้: รอยแยกหนีไปเปิดที่อื่น นับเตือนใหม่
    if (o.st === 'warn') { if (o.t >= FALL) { lay(S, w, o, ...near(S, w, o.x, o.z, .3)); o.rest = 0; if (o.st === 'lie') S.emit(w, 'dropland', { x: o.x, z: o.z, what: o.k, n: o.n }); } }
    else if (o.st === 'held') { const f = w.f[o.by]; o.x = f.x; o.z = f.z; if (f.out || o.t > HOLD) bye(f.x, f.z, f.y + 1); else if (LOSE.includes(f.st)) { S.emit(w, 'droplost', { x: f.x, y: f.y + 1, z: f.z, what: o.k, n: o.n }); spill(S, w, o, f); } }
    else if (o.st === 'fly') { const s = w.shots.find(s => s.n === o.sh); if (s) { o.x = s.x; o.z = s.z; } else if (o.u < (THINGS[o.k].keep || 0) && floor(S, w, o.x, o.z, .1)) { lay(S, w, o, o.x, o.z); S.emit(w, 'dropland', { x: o.x, z: o.z, what: o.k, n: o.n }); } else bye(o.x, o.z); }
    else if (o.st === 'lie') {
      if (o.n >= OLD && o.t > LIE - 120) o.t = LIE - 120; // ชิ้นที่วางไว้ก่อนไม่หมดอายุ
      if (o.t > LIE || !floor(S, w, o.x, o.z)) { bye(o.x, o.z); continue; }
      let b = null, bd = REACH + .4, tie = false; // เอื้อมถึงพร้อมกัน คนใกล้กว่าได้ ใกล้เท่ากันเป๊ะ = คว้าลมทั้งคู่
      for (const f of w.f) if (!f.out && f.st === 'atk' && f.move === 'dr_g' && f.t === DROP_MOVES.dr_g.from && f.stop === 0 && !held(w, f) && Math.abs(S.rise(w, o, f)) < 1) { const d = hyp(f.x - o.x, f.z - o.z); if (b && Math.abs(d - bd) < 1e-6) tie = true; else if (d < bd) { bd = d; b = f; tie = false; } }
      if (b && !tie) { if (o.n >= OLD) o.n -= 100; o.st = 'held'; o.by = b.id; o.t = 0; S.emit(w, 'dropget', { id: b.id, x: b.x, y: 1, z: b.z, what: o.k, n: o.n }); }
    }
  }
  D.on = D.on.filter(o => o.st !== 'gone');
  for (const e of [...D.fx]) {
    const f = w.f[e.by]; e.t--; if (e.k === 'spare') { if (e.t < 1 || f.out) drop(w, e); continue; } if (e.s > 0 && --e.s === 0) e.s = -60; else if (e.s < 0) e.s++;
    if (f.out || (e.k === 'bell' ? OFF : LOSE).includes(f.st)) { if (e.k === 'bell' && !f.out) unbell(S, w, e); else drop(w, e); continue; }
    if (e.k === 'bell') { if (f.y < .1 && !floor(S, w, f.x, f.z, .35)) [f.x, f.z] = S.inside(w, f.x, f.z, .35); if (e.t < 1 && f.st !== 'atk') { unbell(S, w, e); continue; } if (e.t < 1) e.t = 1; }
    else if (e.t === LEAK) S.emit(w, 'dropsoft', { id: f.id, x: f.x, z: f.z }); else if (e.t < 1) { if (f.y > .05 || f.stop > 0) { e.t = 1; continue; } drop(w, e); rocket(S, w, f); continue; } // หมดเวลากลางอากาศ รอเท้าแตะพื้นก่อน
    if (e.t % 45 === 0) e.hits = []; if (!['walk', 'run'].includes(f.st) || f.stop > 0) continue; const bun = e.k === 'bun', R = bun ? FAT : 1.05;
    for (const q of S.foes(w, f)) { const dx = q.x - f.x, dz = q.z - f.z, d = hyp(dx, dz) || .01; if (e.hits.includes(q.id) || d >= R || q.y > 1.1 || Math.abs(S.rise(w, q, f)) > 1 || S.safe(q) || f.vx * dx + f.vz * dz <= 0) continue; e.hits.push(q.id); if (S.touchHit(w, f, q, S.MOVES[bun ? 'dr_bm' : 'dr_bn'], q.x, q.z, dx / d, dz / d) !== 'hit') { f.vx = -dx / d * 6; f.vz = -dz / d * 6; } }
  }
  const G = D.song; if (!G) return; G.c = G.c.filter(c => floor(S, w, c.x, c.z)); if (!G.c.length) { D.song = null; return; }
  // คนที่ยืนบนเก้าอี้อยู่แล้วได้นั่งต่อจนกว่าจะโดนตีหรือเดินออก   ถึงพร้อมกันเป๊ะ = ยังไม่มีใครได้
  for (const c of G.c) {
    const on = f => !f.out && f.y < .05 && !LOSE.includes(f.st) && hyp(f.x - c.x, f.z - c.z) < SEAT && !G.c.some(k => k !== c && k.by === f.id); if (c.by >= 0 && on(w.f[c.by])) continue;
    let b = -1, bd = SEAT, tie = false; for (const f of w.f) if (on(f)) { const d = hyp(f.x - c.x, f.z - c.z); if (b >= 0 && Math.abs(d - bd) < 1e-6) tie = true; else if (d < bd) { bd = d; b = f.id; tie = false; } } if (tie) b = -1; if (b >= 0 && b !== c.by) S.emit(w, 'dropseat', { id: b, x: c.x, z: c.z }); c.by = b;
  }
  if (--G.t > 0) { if (G.t % 60 === 0) S.emit(w, 'dropcount', { n: G.t / 60 }); return; }
  D.song = null; S.emit(w, 'dropstop', {}); const sat = G.c.map(c => c.by), up = alive(w).filter(f => !sat.includes(f.id) && !S.safe(f));
  for (const o of up) { let f = null, bd = 1e9; for (const q of S.foes(w, o)) { const d = hyp(q.x - o.x, q.z - o.z) - (sat.includes(q.id) ? 50 : 0); if (d < bd) { bd = d; f = q; } } if (!f) continue; const dx = o.x - f.x, dz = o.z - f.z, d = hyp(dx, dz) || 1; S.land(w, f, o, S.MOVES.dr_c, dx / d, dz / d, true); } // นับเป็นฝีมือคนที่ได้นั่ง
}
/* ---------- ข้อมูลที่มาจากเน็ต: ตรวจรูปร่างก่อนใช้ ---------- */
const int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b, num = v => Number.isFinite(v) && Math.abs(v) < 100, keys = (o, n) => !!o && typeof o === 'object' && !Array.isArray(o) && Object.keys(o).length === n, once = a => new Set(a).size === a.length, list = (a, n) => Array.isArray(a) && a.length <= n;
export const fitsDrop = (d, n) => d === undefined || keys(d, 5) && int(d.s, 0, 2147483646) && int(d.n, 0, 999) && list(d.on, 4) && list(d.fx, n * 2) &&
  d.on.every(o => keys(o, 10) && Object.hasOwn(THINGS, o.k) && ['warn', 'lie', 'held', 'fly'].includes(o.st) && int(o.n, 0, 999) && int(o.t, 0, 1e4) && int(o.rest, 0, 99) && int(o.u, 0, 9) && int(o.sh, 0, 1e9) && int(o.by, -1, n - 1) && (o.st === 'held') === (o.by >= 0) && num(o.x) && num(o.z)) && once(d.on.filter(o => o.by >= 0).map(o => o.by)) &&
  d.fx.every(e => keys(e, 5) && ['bun', 'bell', 'spare'].includes(e.k) && int(e.by, 0, n - 1) && int(e.t, 0, { bun: PUFF, bell: COVER, spare: SPARE }[e.k]) && int(e.s, -60, SHAKE) && list(e.hits, n) && e.hits.every(h => int(h, 0, n - 1))) && once(d.fx.map(e => e.k + e.by)) &&
  (d.song === null || keys(d.song, 3) && int(d.song.by, 0, n - 1) && int(d.song.t, 1, SONG) && list(d.song.c, 7) && d.song.c.length > 0 && d.song.c.every(c => keys(c, 3) && num(c.x) && num(c.z) && int(c.by, -1, n - 1)));
// ลายนิ้วมือของกติกาในไฟล์นี้: เครื่องคนละรุ่นจะได้ไม่จับคู่กัน
export const dropsKey = () => [THINGS, FALL, LIE, HOLD, REST, REACH, FIST, PUFF, LEAK, FAT, COVER, SHAKE, SPARE, WAVE, SONG, SEAT, FIRST, EVERY, JIT, SLIM, OLD, FAR, EVEN, LOOSE, TRY, ODDS, APART, SEEN].map(v => JSON.stringify(v)).join() + [floor, near, calm, dice, kindOf, spot, lay, spill, unbell, rocket, verb, steer, act, meet, carry, tickDrops, LOT, most, roll, luck, pile, stock].map(String).join('');
