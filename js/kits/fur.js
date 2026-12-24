// ผ้าคลุมขนจันทร์ (ตัวลองขั้นที่ 1: ลองเล่นสองร่างสัตว์ก่อน ยังไม่มีดวง ไม่มีจันทร์)   ปุ่มไม้ตาย = แปลงร่าง สลับหมาป่ากับพุดเดิ้ลไปเรื่อยๆ
// - หมาป่า: ใหญ่ หนัก หันช้า กัดแรง กระโจนทะลุกัน ตีเบาทีเดียวไม่ชะงัก   ยกการ์ดไม่ได้
// - พุดเดิ้ล: เล็ก เร็ว หันทันใจ งับแล้วเด้งหนี ลอดขาไปโผล่ข้างหลัง   ปุ่มกัน = นั่งสวย ใครตีจังหวะนั้นตีวืด
// ร่างหลุดเมื่อหมดเวลา เจ็บครบ หรือตกขอบ
export const WOLF = 1, POODLE = 2, STAY = 600, TOUGH = 22, FRAIL = 2, SHRUG = 50; // อยู่ได้กี่ tick / หมาป่าทนได้กี่แต้ม / พุดเดิ้ลโดนได้กี่ที / สะบัดแล้วอีกนานแค่ไหนถึงสะบัดได้อีก
const light = o => ({ light: 1, ...o }), heavy = o => ({ skill: 1, ...o });
export const LEAP = [22, 40], DIVE = [8, 22], HOP = 8; // กระโจนตอนไหนถึงไหน / ลอดขาตอนไหนถึงไหน / งับแล้วเด้งถอยกี่ tick
const WS = { atk: 'fur_w1', skill: 'fur_w2', hold: 'fur_w2', dash: 'fur_wd', rskill: 'fur_w2', jatk: 'fur_wj', jskill: 'fur_wj', gatk: 'fur_w1', gskill: 'fur_w2', ult: 'fur_u' }, PS = { atk: 'fur_p1', skill: 'fur_p2', hold: 'fur_p2', dash: 'fur_p1', rskill: 'fur_p2', jatk: 'fur_pj', jskill: 'fur_pj', gatk: 'fur_ps', gskill: 'fur_ps', ult: 'fur_u' };
const FORM = [null, { r: .60, run: 6.5, walk: .85, grip: .42, turn: .12, guard: '' }, { r: .28, run: 8.5, walk: 1.2, grip: 1.7, turn: .6, guard: 'fur_ps' }], SAT = { ...FORM[2], guard: '' };
const ev = (S, w, type, f, more) => S.emit(w, 'fur.' + type, { id: f.id, x: f.x, z: f.z, ...more });
const OFF = ['fall', 'ledge', 'climb', 'spawn', 'win'], FREE = ['idle', 'walk', 'run', 'guard', 'lower'];
function off(S, w, f, why) { const k = f.k, was = k.b; if (!was) return; k.b = k.t = k.d = k.sh = k.gd = 0; ev(S, w, 'off', f, { was, y: f.y, why }); }

const FUR = {
  id: 'fur',
  item: { name: 'ผ้าคลุมขนจันทร์', style: 'สายแปลงร่าง', range: 'ใกล้', quirk: 'กดไม้ตายแปลงเป็นหมาป่าตัวโต หรือพุดเดิ้ลตัวจิ๋วที่ใครก็จับไม่ทัน',
    slots: { atk: 'fur_1', skill: 'fur_s', rskill: 'fur_s', gatk: 'bq', ult: 'fur_u' } },
  weak: [
    { text: 'หมาป่าหันช้า เฉหลบตอนมันหมอบ แล้วตีจากข้างหลัง', on: ['fur_w2'], cue: 'เฉออก!' },
    { text: 'ยกการ์ดรับพุดเดิ้ล งับโดนการ์ดแล้วมันมึนเอง', on: ['fur_p1'], cue: 'ยกการ์ด!' },
    { text: 'ตีให้โดนสองทีพุดเดิ้ลก็คืนร่าง หมาป่าต้องตีหลายทีหน่อย', on: [] },
  ],
  moves: {
    fur_1: light({ name: 'สะบัดผ้าคลุม', from: 6, to: 8, next: 13, len: 28, dmg: 4, reach: 1.4, side: .8, step: 3, push: 1.8, stun: 24, react: 'headL', chain: 'fur_2' }),
    fur_2: light({ name: 'สะบัดกลับ', sub: 1, from: 7, to: 9, next: 15, len: 31, dmg: 4, reach: 1.45, side: .9, step: 3, push: 1.8, stun: 27, react: 'headR', chain: 'fur_3' }),
    fur_3: light({ name: 'หมุนผ้าฟาด', sub: 1, from: 11, to: 14, next: 99, len: 42, dmg: 7, lv: 2, reach: 1.6, side: 1, step: 3, push: 7, up: 4.4, react: 'launch' }),
    fur_s: heavy({ name: 'เสี้ยวจันทร์', from: 20, to: 24, next: 99, len: 50, dmg: 12, lv: 2, shape: 'cone', ang: 1, reach: 2.2, step: 4, push: 7, up: 4.6, react: 'launch' }),
    fur_u: heavy({ name: 'แปลงร่าง', aim: 1, lv: 3, from: 20, to: 20, next: 99, len: 38, dmg: 0, ult: 1, inv: [14, 36], quiet: 1, notrail: 1 }),
    fur_e: heavy({ name: 'คืนร่าง', sub: 1, from: 1, to: 1, next: 99, len: 22, dmg: 0, quiet: 1, notrail: 1 }),
    // หมาป่า
    fur_w1: light({ name: 'งับใหญ่', from: 14, to: 18, next: 30, len: 42, dmg: 9, lv: 2, shape: 'cone', ang: .95, reach: 1.65, step: 4.5, push: 6, stun: 30, react: 'spin', quiet: 1, notrail: 1 }),
    fur_wd: light({ name: 'วิ่งงับ', from: 11, to: 16, next: 99, len: 42, dmg: 9, lv: 2, shape: 'cone', ang: .8, reach: 1.65, step: 9, push: 8, up: 4.4, react: 'launch', quiet: 1, notrail: 1 }),
    fur_w2: heavy({ name: 'กระโจนตะครุบ', aim: 1, from: LEAP[0], to: LEAP[1], next: 99, len: 74, dmg: 14, lv: 3, reach: 1.05, side: .85, push: 9, up: 5.6, react: 'blast', quiet: 1, notrail: 1 }),
    fur_wj: light({ name: 'ทิ้งตัวกระแทก', air: 1, drop: 1, lv: 2, from: 9, to: 60, next: 99, len: 90, dmg: 8, shape: 'round', reach: 1.7, push: 6, up: 4.8, react: 'launch', land: 18, quiet: 1, notrail: 1 }),
    // พุดเดิ้ล
    fur_p1: light({ name: 'งับข้อเท้า', from: 5, to: 8, next: 99, len: 24, dmg: 3, reach: .85, side: .6, step: 8, push: 1, stun: 17, react: 'gut', quiet: 1, notrail: 1 }),
    fur_p2: light({ name: 'ลอดขา', aim: 1, from: DIVE[0], to: DIVE[1], next: 99, len: 34, dmg: 2, reach: .35, side: .6, push: 0, stun: 24, react: 'spin', inv: [DIVE[0], DIVE[1]], quiet: 1, notrail: 1 }),
    fur_pj: light({ name: 'เด้งหัว', air: 1, from: 3, to: 90, next: 99, len: 120, dmg: 3, push: 1.5, stun: 24, react: 'gut', land: 5, quiet: 1, notrail: 1 }),
    fur_ps: light({ name: 'นั่งสวย', parry: { win: 16, to: 'fur_pt' }, len: 44, quiet: 1 }),
    fur_pt: light({ name: 'แผล็บไปข้างหลัง', sub: 1, from: 1, to: 1, next: 99, len: 22, dmg: 0, inv: [0, 12], quiet: 1, notrail: 1 }),
  },
  guide: {
    also: { fur_e: 'fur_u' },
    rule: 'กดไม้ตายเมื่อไรก็แปลงร่าง ครั้งนี้หมาป่า ครั้งหน้าพุดเดิ้ล หมดเวลาหรือเจ็บครบก็กลับเป็นคน',
    tips: {
      fur_1: ['กดรัวสะบัดผ้าคลุมสามที', 'ใช้ตอนยืนใกล้กัน'], fur_s: ['ฟาดผ้าเป็นเสี้ยวจันทร์ ทะลุกัน', 'ใช้ตอนเขายกการ์ด หรือเพิ่งออกท่าพลาด'], fur_u: ['แปลงร่างสลับหมาป่ากับพุดเดิ้ล', 'ใช้ได้ตลอด เพราะนี่คือตัวลอง'],
      fur_w1: ['หมาป่างับแรงๆ ทีเดียว', 'ใช้ตอนเขาอยู่ตรงหน้า หมาป่าหันช้า'], fur_wd: ['วิ่งแล้วงับจนกระเด็น', 'ใช้ตอนวิ่งไล่ทัน'], fur_w2: ['หมอบแล้วกระโจนตะครุบ ทะลุกัน', 'ใช้ตอนเขาอยู่ห่างราวสี่ก้าว พลาดแล้วไถลยาว'], fur_wj: ['โดดแล้วทิ้งตัวกระแทกพื้น', 'ใช้ตอนเขายืนอยู่ใต้ตัว'],
      fur_p1: ['งับข้อเท้าแล้วเด้งถอยเอง', 'ใช้แหย่ได้เรื่อยๆ แต่ถ้าเขากันได้ เราจะมึน'], fur_p2: ['ลอดขาไปโผล่ข้างหลัง เขาหันผิดทาง', 'ใช้ตอนเขากำลังง้าง'], fur_pj: ['เหยียบหัวเขาแล้วเด้งขึ้นไปใหม่', 'ใช้ตอนโดดอยู่เหนือหัวเขา'], fur_ps: ['นั่งสวยรอ เขาตีมาเราหลบไปข้างหลัง', 'ใช้ตอนเขาเข้ามาตี รับท่าหนักไม่ได้'],
    },
    forms: [{ name: 'ตอนเป็นหมาป่า', how: 'กดไม้ตาย', gap: 2.4, set(f) { Object.assign(f.k, { b: WOLF, t: STAY, d: 0 }); } }, { name: 'ตอนเป็นพุดเดิ้ล', how: 'กดไม้ตายอีกครั้ง', gap: 2, set(f) { Object.assign(f.k, { b: POODLE, t: STAY, d: 0 }); } }],
    show: { fur_u: { gap: 3 } },
  },
  // b = ร่างตอนนี้ (0 คน)  t = เหลือกี่ tick  n = ครั้งหน้าเป็นอะไร  d = เจ็บไปเท่าไร  sh = รอสะบัดได้อีก  gd = กดนั่งค้างไว้  tx tz = จุดที่จะไปโผล่
  state: () => ({ b: 0, t: 0, n: WOLF, d: 0, sh: 0, gd: 0, tx: 0, tz: 0 }),
  slots: f => f.k?.b === WOLF ? WS : f.k?.b === POODLE ? PS : null,
  body: f => f.k?.gd && f.k.b === POODLE ? SAT : FORM[f.k?.b || 0],
  shrug(S, w, f, o, m) { const k = o.k; if (k.b !== WOLF || k.sh || m.kind !== 'light' || o.st === 'air' || o.y > .1 || k.d + m.dmg >= TOUGH) return false; k.sh = SHRUG; return true; },
  hurt(S, w, o, f, m, { ko, dmg }) { const k = o.k; if (!k.b) return; k.d += k.b === WOLF ? dmg : m.kind === 'light' && (m.lv || 1) < 3 ? 1 : 2; if (ko || k.d >= (k.b === WOLF ? TOUGH : FRAIL)) off(S, w, o, 'hurt'); },
  cast(S, w, f) { const k = f.k; k.b = k.n; k.n = 3 - k.n; k.t = STAY; k.d = k.sh = 0; k.gd = 1; ev(S, w, 'on', f, { was: k.b }); },
  hit(S, w, f, o, m, { ko }) {
    if (m.id === 'fur_p2') { f.stop = 0; if (!ko) ev(S, w, 'under', f, { to: o.id }); }
  },
  parried(S, w, o, f) { const k = o.k, M = S.Math, dx = f.x - o.x, dz = f.z - o.z, d = M.hypot(dx, dz) || 1, [x, z] = S.inside(w, f.x + dx / d * 1.25, f.z + dz / d * 1.25, .5); k.tx = x; k.tz = z; ev(S, w, 'slip', o, { to: f.id }); },
  act(S, w, f, q, m, u) {
    const k = f.k, M = S.Math, t = f.t, fx = M.sin(f.face), fz = M.cos(f.face), end = () => { if (f.t >= m.len) S.set(f, 'idle'); return true; };
    const track = (rate, o = S.nearest(w, f)) => { if (o) f.face = S.wrap(f.face + M.max(-rate, M.min(rate, S.wrap(S.dirTo(f, o) - f.face)))); };
    if (m.id === 'fur_w2') {
      if (t < 16) track(.07);
      if (t < LEAP[0]) { u.drag(.8); if (t > 8) { f.vx = -fx * .7; f.vz = -fz * .7; } }
      else if (t <= LEAP[1]) { if (t === LEAP[0]) ev(S, w, 'leap', f, { dx: fx, dz: fz }); const v = f.hits.length ? 4 : 15; f.vx = fx * v; f.vz = fz * v; if (t === LEAP[1]) ev(S, w, 'thud', f, { ok: f.hits.length ? 1 : 0 }); }
      else u.drag(f.hits.length ? .8 : .93);
      u.move(); u.clampEdge(); if (f.hits.length && t > 56) { S.set(f, 'idle'); return true; } return end();
    }
    if (m.id === 'fur_p1' && t > m.to) {
      if (f.blocked) { ev(S, w, 'dizzy', f); S.set(f, 'stun'); f.stun = 30; f.vx = -fx * 4; f.vz = -fz * 4; return true; }
      if (t <= m.to + HOP) { f.vx = -fx * 7.5; f.vz = -fz * 7.5; } else u.drag(.7); u.move(); u.clampEdge(); return end();
    }
    if (m.id === 'fur_p2') {
      if (t < DIVE[0]) { u.drag(.7); if (t < 5) track(.3); } else if (t <= DIVE[1]) { f.vx = fx * 13; f.vz = fz * 13; }
      else { u.drag(.74); track(.42); }
      u.move(); u.clampEdge(); return end();
    }
    if (m.id === 'fur_pj') {
      f.vx += u.ix * u.mag * .5; f.vz += u.iz * u.mag * .5; const s = M.hypot(f.vx, f.vz); if (s > 7) { f.vx *= 7 / s; f.vz *= 7 / s; } f.vy -= S.GRAV / S.HZ; f.y += f.vy / S.HZ; u.move();
      if (f.vy < 2) for (const o of S.foes(w, f)) { const dx = o.x - f.x, dz = o.z - f.z, d = M.hypot(dx, dz) || 1, up = f.y - o.y; if (d > .45 + S.size(o) || up < .7 || up > 1.9 || S.safe(o)) continue; S.touchHit(w, f, o, m, f.x, f.z, dx / d, dz / d); if (f.k.b !== POODLE) return true; f.vy = 9.4; f.y = M.max(f.y, 1); S.set(f, 'jump'); ev(S, w, 'boing', f, { y: f.y, to: o.id }); return true; }
      if (f.y <= 0 && !u.edge()) { f.y = f.vy = 0; S.set(f, 'idle'); S.emit(w, 'land', { x: f.x, z: f.z, f: 3 }); } return true;
    }
    if (m.id === 'fur_ps') { k.gd = 1; u.drag(.6); u.move(); u.clampEdge(); return end(); }
    if (m.id === 'fur_pt') { if (t <= 10) { f.vx = (k.tx - f.x) * S.HZ / (11 - t); f.vz = (k.tz - f.z) * S.HZ / (11 - t); u.move(); f.vx = f.vz = 0; } else { u.drag(.7); track(.5); u.move(); } u.clampEdge(); return end(); }
    if (m.id === 'fur_e') { u.drag(.7); u.move(); u.clampEdge(); return end(); }
  },
  tick(S, w, f) {
    const k = f.k; f.ult = 100; // ตัวลอง: ไม้ตายเต็มตลอด
    if (f.guardT > 0) k.gd = 0; if (k.sh > 0) k.sh--; if (!k.b) return;
    if (OFF.includes(f.st) || f.hp <= 0) { off(S, w, f, 'fall'); return; }
    if (w.phase === 'fight' && k.t > 0) k.t--; if (!k.t && FREE.includes(f.st) && f.y <= 0) { off(S, w, f, 'time'); S.start(w, f, 'fur_e', S.NONE); }
  },
  gone(S, w, f) { f.k.b = 0; },
  bot: {
    near: 1.2,
    think(c) {
      const { me, s, d, q, R, L, go, nx, nz, r, w } = c, b = me.k.b, open = !['down', 'rise', 'air'].includes(s.st), t = Math.atan2(nx, nz) - me.face, off = Math.abs(Math.atan2(Math.sin(t), Math.cos(t))); if (S_busy.has(me.st)) return false;
      if (!b) { if (d > 2.4 && R() < .03) { q.ult = true; return true; } return false; }
      if (b === WOLF) { if (open && off < .5 && d > 2.2 && d < 4.4 && R() < L.rate * 1.2) { q.skill = true; return true; } if (open && off < .7 && d < 2 && R() < L.rate * 3) { q.atk = true; go(nx, nz); return true; } if (d > 1.4 && r < w.R - .6) { go(nx, nz, true); return true; } go(nx * .7, nz * .7); return true; }
      const mad = s.st === 'atk' && s.t < 20; if (mad && d < 2.4 && R() < L.parry * .4) { if (R() < .5) q.guard = true; else q.skill = true; return true; }
      if (open && d < 1.1 && R() < L.rate * 4) { q.atk = true; go(nx, nz); return true; } if (open && d < 3 && d > 1.2 && R() < L.rate * .7) { q.skill = true; go(nx, nz); return true; }
      if (d > 1) { go(nx, nz, d > 1.8); return true; } go(nz * .8, -nx * .8); return true;
    },
  },
};
const S_busy = new Set(['atk', 'hurt', 'stun', 'air', 'down', 'rise', 'fall', 'ledge', 'climb', 'jump', 'guard', 'lower']);
export default FUR;
