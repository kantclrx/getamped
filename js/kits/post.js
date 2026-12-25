// ค้อนไปรษณีย์ข้ามภพ (ตัวลองเล่น สามท่า): ตีแล้วเขายังไม่ปลิว แรงไปรวมเป็นลูกศรใต้เท้าเขา เป่านกหวีดเมื่อไรค่อยปลิวตามลูกศรรวดเดียว
// - ตีจากทางไหน ลูกศรยาวไปทางนั้น ดวงละหนึ่งช่อง ไม่เกินสี่   ตีสองฝั่งตรงข้ามหักกันหมด จึงต้องเดินเลือกมุมก่อนตี
// - ลูกศรติดตัวเขาแต่ชี้ทางเดิมเสมอ เขาจึงเดินไปยืนให้มันชี้เข้ากลางสนามได้
// - ครบหกวินาทีจากดวงแรกยังไม่ส่ง (นับเฉพาะตอนเราขยับเองได้) หรือโดนตีตอนกำลังเป่า = ตีกลับผู้ส่ง: ลูกศรย้ายมาใต้เท้าเรา แล้วเราปลิวแทนครึ่งแรง
// - ใครยกกันอยู่ตอนลูกศรออกแรง ไปแค่ครึ่งทาง ใช้กับทั้งเขาและเรา
// - นกหวีดส่งทุกคนที่มีลูกศรพร้อมกัน   คนที่ล้มอยู่หรืออมตะอยู่ยังไม่ไป ลูกศรรอเป่ารอบหน้า
import { eyes } from '../maps.js';
export const FULL = 4, LATE = 360, BLOW = 20, SLIDE = 12, WARN = 34, LEAST = .4; // ยาวสุดกี่ช่อง / รอส่งนานสุด / เป่านานเท่าไร / ลูกศรวิ่งกลับมาหาเรากี่ tick / แล้วปลิวเมื่อไร / สั้นกว่านี้ถือว่าหักกันหมด
export const FLINCH = [16, 19, 18]; // เขาชะงักกี่ tick ต่อดวง   พอให้ชุดต่อกันติดพอดี แต่เป่าต่อทันทีเขายังมีเวลา 9-15 tick ยกกันหรือตีสวน   ห้ามเพิ่มโดยไม่ดูเทสต์ "ไม่ใช่คอมโบตายตัว"
export const THUMP = [5, 5, 8]; // หยุดภาพตอนตราประทับ ยาวกว่าท่าเบาปกติ (2-4) ให้รู้สึกว่าค้อนหนัก
export const FREED = [22, 25, 25]; // ตีโดนแล้วเราขยับได้ที่ tick ไหนของท่า
const light = o => ({ light: 1, sub: 1, ...o }), heavy = o => ({ skill: 1, sub: 1, ...o }), STAMP = { post_1: 0, post_2: 1, post_3: 2 };
export const size = (M, p) => M.sqrt(p.x * p.x + p.z * p.z);
// แรงส่งตามความยาวลูกศร: ยาวสุดเท่าท่าหนักปกติหนึ่งที (เจ็บ 14 ดีด 10.5 ลอย 5.6)
export const force = n => ({ dmg: 2 + 3 * n, push: 2.9 + 1.9 * n, up: 4 + .4 * n, lv: n > 2.5 ? 3 : 2 });
export const reachOf = (n, hp = 100) => (.5 + .65 * n) * (1 + 1.1 * (1 - hp / 100) * (1 - hp / 100)); // จะปลิวกี่เมตรจริง ยิ่งเจ็บยิ่งไกล (วัดจากสนาม) ภาพกับบอตใช้เลขนี้
const ev = (S, w, type, f, more) => S.emit(w, 'post.' + type, { id: f.id, x: f.x, z: f.z, ...more });
const clamp = (M, p) => { const n = size(M, p); if (n > FULL) { p.x *= FULL / n; p.z *= FULL / n; } return p; };
export const parcel = (f, id) => f.k?.ps?.find(p => p.by === id) || null;
// ลูกศรออกแรงกับ o   by = คนที่ได้ดาเมจ   half = ครึ่งแรง (ของตีกลับ)
function go(S, w, by, o, p, move, half) {
  const M = S.Math, n = size(M, p), held = o.st === 'guard' && o.t >= 2, L = n * (half ? .5 : 1) * (held ? .5 : 1), d = n || 1; if (held) S.set(o, 'idle');
  const F = force(L), r = S.touchHit(w, by, o, { ...S.MOVES[move], ...F, dmg: S.Math.round(F.dmg) }, o.x, o.z, p.x / d, p.z / d);
  if (r === 'hit') ev(S, w, half ? 'home' : 'go', by, { to: o.id, x: o.x, z: o.z, dx: p.x / d, dz: p.z / d, n: L, held: held ? 1 : 0 }); return r;
}
// ตีกลับผู้ส่ง   why 0 = ช้าเกิน 1 = โดนขัดตอนเป่า   from = ลูกศรวิ่งมาจากใคร
function back(S, w, f, ps, why, from) { // by = คนที่ได้ดาเมจจากของตีกลับ เราตีตัวเองไม่ได้
  const k = f.k, r = k.r || { x: 0, z: 0, t: 0, by: from.id, why, ox: from.x, oz: from.z }; for (const p of ps) { r.x += p.x; r.z += p.z; } clamp(S.Math, r); k.ps = k.ps.filter(p => !ps.includes(p));
  if (size(S.Math, r) < LEAST) { k.r = null; return; } if (!k.r) ev(S, w, 'back', f, { why, cx: from.x, cz: from.z }); k.r = r;
}
const HELD = ['hurt', 'stun', 'air', 'down', 'rise', 'fall', 'ledge', 'climb', 'spawn']; // เราล้มหรือกระเด็นอยู่ เวลาส่งหยุดรอ ไม่งั้นโดนตีชุดเดียวแล้วของตีกลับซ้ำอีกที
const thriftless = (w, f) => w.mana && f.mp < 600; // ขีดไม่พอเป่า
const FREE = ['idle', 'walk', 'run'], see = p => p.t;

const POST = {
  id: 'post',
  item: { name: 'ค้อนไปรษณีย์ข้ามภพ', style: 'สายจ่าหน้าคน', range: 'ใกล้', quirk: 'ตีแล้วเขายังไม่ปลิว แต่มีลูกศรใต้เท้า กดสกิลเป่านกหวีดส่งเขาไปทางนั้น',
    slots: { atk: 'post_1', skill: 'post_w', rskill: 'post_f', gatk: 'post_1', gskill: 'post_w', ult: null } }, // ตัวลองยังไม่มีท่ากันสวนกับอัลติ
  weak: [
    { text: 'ลูกศรชี้ทางเดิมเสมอ เดินไปยืนให้มันชี้เข้ากลางสนาม', on: ['post_1'] },
    { text: 'เขายืนเป่านกหวีด ต่อยเลย ของตีกลับใส่เขาเอง', on: ['post_w'], cue: 'ต่อยเลย!' },
    { text: 'ยกกันตอนนกหวีดดัง ไปแค่ครึ่งทาง', on: ['post_w'], cue: 'ยกกัน!' },
  ],
  moves: {
    post_1: { light: 1, name: 'ปั๊ก', from: 7, to: 9, next: 14, len: 29, dmg: 6, reach: 1.5, side: .7, step: 3, push: 1.2, stun: FLINCH[0], react: 'headL', chain: 'post_2' },
    post_2: light({ name: 'ปั๊ก', from: 7, to: 9, next: 15, len: 31, dmg: 6, reach: 1.5, side: .7, step: 3.4, push: 1.2, stun: FLINCH[1], react: 'headR', chain: 'post_3' }),
    post_3: light({ name: 'ปัง', lv: 2, from: 9, to: 12, next: 19, len: 40, dmg: 9, reach: 1.6, side: .8, step: 3.4, push: 1.8, stun: FLINCH[2], react: 'gut' }),
    post_w: { skill: 1, aim: 1, name: 'เป่านกหวีดส่ง', from: BLOW, to: BLOW, next: 99, len: BLOW + 14, dmg: 0, quiet: 1 },
    post_0: { skill: 1, sub: 1, name: 'ไม่มีพัสดุ', from: 1, to: 1, next: 1, len: 2, dmg: 0, quiet: 1 }, // กดส่งตอนไม่มีใครมีลูกศร: ไม่ออกท่า ไม่เสียขีด
    post_go: heavy({ name: 'ถูกส่งไปแล้ว', dmg: 14, lv: 3, push: 10, up: 5.6, react: 'blast' }),
    post_b: heavy({ name: 'ตีกลับผู้ส่ง', dmg: 7, lv: 2, push: 6, up: 4.8, react: 'blast', own: 1 }), // own = ภาพตอนโดนเป็นของคนโดน
    post_f: { skill: 1, name: 'กลับหัวป้าย', from: 17, to: 27, next: 99, len: 46, dmg: 8, lv: 2, reach: 1.15, side: .65, push: 4.8, up: 4.8, react: 'launch' },
    post_f2: heavy({ name: 'ป้ายกลับหัว', dmg: 3, lv: 2, push: 1, stun: 20, react: 'spin' }),
  },
  // ps = พัสดุ: by คนที่มีลูกศรใต้เท้า  x z ลูกศร (หน่วยเป็นช่อง)  t กี่ tick จากดวงแรก  n ประทับล่าสุดกี่ tick แล้ว   r = ลูกศรที่ตีกลับมาหาเรา (ox oz มาจากตรงไหน)   wh = กำลังเป่าอยู่   go = เป่าจบ tick นี้
  state: () => ({ ps: [], r: null, wh: 0, go: 0 }),
  pick: (S, w, f, id) => !id || id === 'post_w' && !f.k.ps.length ? 'post_0' : id,
  mana: { cost: { post_0: 0 } },
  act(S, w, f, q, m, u) {
    const k = f.k, id = f.move, t = f.t, o = S.nearest(w, f);
    if (id in STAMP) { if (f.hits.length && !f.blocked && t >= FREED[STAMP[id]]) { S.set(f, 'idle'); return true; } return false; } // ประทับโดนแล้วตั้งตัวได้พร้อมเขา เพราะเขาไม่ปลิวและชะงักสั้น   ตีลมยังค้างเต็มท่า
    if (id === 'post_0') { ev(S, w, 'none', f); S.set(f, 'idle'); return true; }
    if (id === 'post_w') { u.drag(.7); u.move(); u.clampEdge(); if (o && t < m.from) f.face = S.dirTo(f, o); k.wh = t <= m.from ? 1 : 0; if (t === m.from) k.go = 1; if (t >= m.len) S.set(f, 'idle'); return true; }
    if (id === 'post_f') {
      if (t < 9 && o) f.face = S.dirTo(f, o); if (t < 11) u.drag(.86); else if (t <= m.to && !f.hits.length) { f.vx = S.Math.sin(f.face) * 10.5; f.vz = S.Math.cos(f.face) * 10.5; } else u.drag(.84);
      u.move(); u.clampEdge(); if (t >= m.len) S.set(f, 'idle'); return true;
    }
  },
  tune(S, w, f, o, m) { return m.id === 'post_f' && f.item === 'post' && parcel(f, o.id) ? { ...S.MOVES.post_f2, kit: 'post' } : m; },
  hit(S, w, f, o, m, r) {
    if (f.item !== 'post' || !f.k || r.ko) return; const k = f.k, M = S.Math, i = STAMP[m.id];
    if (i !== undefined) {
      f.stop = o.stop = THUMP[i]; let p = parcel(f, o.id); if (!p) k.ps.push(p = { by: o.id, x: 0, z: 0, t: 0, n: 0 }); const was = size(M, p); p.x += M.sin(f.face); p.z += M.cos(f.face); p.n = 0; clamp(M, p); const n = size(M, p);
      ev(S, w, 'stamp', f, { to: o.id, x: o.x, z: o.z, dx: M.sin(f.face), dz: M.cos(f.face), n, i, less: n < was - .2 ? 1 : 0, gone: n < LEAST ? 1 : 0 }); if (n < LEAST) k.ps = k.ps.filter(q => q !== p);
    } else if (m.id === 'post_f2') { const p = parcel(f, o.id); if (!p) return; p.x = -p.x; p.z = -p.z; p.n = 0; if (o.st === 'stun') o.stun = 26; const n = size(M, p) || 1; ev(S, w, 'flip', f, { to: o.id, x: o.x, z: o.z, dx: p.x / n, dz: p.z / n }); }
  },
  hurt(S, w, o, f) { const k = o.k; if (!k?.wh) return; k.wh = k.go = 0; if (k.ps.length) { const s = w.f.find(p => p.id === k.ps[0].by) || f; back(S, w, o, k.ps, 1, s); } },
  // คิดทุกค้อนพร้อมกันหลังทุกหมัดของ tick นี้ลงแล้ว ใครนั่งเก้าอี้ไหนจึงไม่มีผล
  tick(S, w, f) { const L = w.f.filter(o => !o.out && o.item === 'post' && o.k?.ps); if (L[0] === f) mail(S, w, L); },
  gone(S, w, f) { if (f.k) Object.assign(f.k, POST.state()); },
  guide: {
    rule: 'ตีแล้วมีลูกศรใต้เท้าเขา กดสกิลส่งเขาปลิวตามลูกศร ไม่ส่งใน 6 วิ เราปลิวแทน',
    tips: {
      post_1: ['ประทับตราทีละดวง ลูกศรยาวไปทางที่เราตี', 'ใช้ตอนยืนฝั่งกลางสนาม ลูกศรจะชี้ออกขอบ'],
      post_w: ['ยืนเป่านกหวีด ทุกคนที่มีลูกศรปลิวไปทางนั้น', 'ใช้ตอนลูกศรชี้ออกขอบ และเขาอยู่ไม่ติดเรา'],
      post_f: ['สไลด์เตะลูกศรให้ชี้กลับทาง ไม่มีลูกศรก็เตะล้ม', 'ใช้ตอนลูกศรชี้เข้ากลาง หรือหลังชนขอบ'],
    },
    also: { post_0: 'post_w' },
    show: { post_1: { gap: 1.4, me: '10 atk, 25 atk, 41 atk', len: 110 }, post_w: { gap: 3, me: '20 skill', len: 120, set: (f, o) => { const a = Math.atan2(o.x - f.x, o.z - f.z); f.k.ps = [{ by: o.id, x: Math.sin(a) * 3, z: Math.cos(a) * 3, t: 0, n: 9 }]; } },
      post_f: { gap: 3.2, me: '0-20 run fwd, 16 skill', len: 130, set: (f, o) => { const a = Math.atan2(o.x - f.x, o.z - f.z); f.k.ps = [{ by: o.id, x: -Math.sin(a) * 3, z: -Math.cos(a) * 3, t: 0, n: 9 }]; } } },
  },
  chase: { foes: ['glove', 'umb', 'pan', 'mag', 'hook'], laws: ['ice', 'glass', 'wind', 'moon'], hp: [50, 42], back: 'ด่วนพิเศษปิดตราตีกลับบนกระเป๋าโจร พัสดุชิ้นนี้ส่งถึงเจ้าของแล้ว',
    say: [[(f, o, d) => f.k.ps.length > 0 && d > 1.8, ['post_w'], 'จ่าหน้าไว้แล้วไม่ส่งสักที ไปรษณีย์หยุดเหรอ'], [(f, o, d) => !f.k.ps.length && d < 2.5, ['post_1'], 'ไม่ประทับตรา ใครจะรู้ว่าต้องส่งไปไหน']] },
  bot: {
    rush: .3, near: 1.5, walk: .8, // walk = อยากเดินอ้อมไปฝั่งในแค่ไหน
    think(c) {
      const { w, me, o, q, b, L, s, d, r, nx, nz, ux, uz, R, go } = c, k = me.k, free = FREE.includes(me.st); if (!free) return false; if (k.r && k.r.t > L.see) { q.guard = true; b.held = 6; return true; } // ของตีกลับมาอยู่ใต้เท้าเรา ยกกันรอ ไปแค่ครึ่งทาง
      const p = parcel(me, o.id), n = p ? size(Math, p) : 0, open = ['down', 'rise', 'air', 'ledge', 'fall', 'climb'].includes(s.st), or = eyes.rad(w, o.x, o.z), left = LATE - (p?.t || 0), my = 1.5;
      const D = n ? reachOf(n, o.hp) : 0, lx = p ? o.x + p.x / n * D : 0, lz = p ? o.z + p.z / n * D : 0, out = p && eyes.rad(w, lx, lz) > w.R - .2, safe = d > 2 || ['hurt', 'stun', 'lower'].includes(s.st);
      const blow = () => { if (me.st === 'run' || me.ran > 0) { q.x = q.z = 0; q.run = false; b.hush = w.tick + 9; return true; } q.skill = true; q.run = false; b.load = 0; b.hush = 0; return true; }; // วิ่งอยู่ต้องหยุดก่อน ไม่งั้นปุ่มเดียวกันกลายเป็นเตะป้าย
      if (b.hush > w.tick && p) return true; // หยุดวิ่งรอเป่า
      if (p && !open && s.st !== 'atk' && !thriftless(w, me)) {
        const inn = eyes.rad(w, o.x - p.x / n * D, o.z - p.z / n * D) > w.R - .2;
        if (!out && inn && n > 1.4 && left > 110 && d > 1.8 && d < 4 && me.mp >= 1200) { go(nx, nz, true); if (me.st === 'run' && R() < L.rate * 4) q.skill = true; return true; } // ชี้เข้าใน แต่กลับหัวแล้วจะออกขอบ
        const want = out && n > .8 ? 3 : n > 2.4 ? 1 : left < 230 ? 2 : 0; if (b.wantN !== p.n - p.n % 30 + want) { b.wantN = p.n - p.n % 30 + want; b.want = R() < [0, .45, .9, .95][want] * (.6 + L.spice * .5); }
        if (left < 160) b.want = true; if (want && b.want) { if (safe && R() < L.rate * 6) return blow(); if (!safe && r < w.R - 1.8) { go(-nx + c.hx * .4, -nz + c.hz * .4, true); return true; } }
      }
      if (s.st === 'guard' && !p && d < 3.6 && me.mp >= 1800 && R() < L.rate) b.kick = w.tick + 40; if (b.kick > w.tick && d > 1 && d < 4) { if (d < 2 && me.st !== 'run') go(-nx, -nz, true); else { go(nx, nz, true); if (me.st === 'run') { q.skill = true; b.kick = 0; } } return true; } // เขายืนกัน สไลด์เตะทะลุกัน
      if (open || d > 4.5) return false;
      // เดินอ้อมไปยืนฝั่งกลางสนาม ลูกศรที่ตีจะได้ชี้ออกขอบ
      if (or > 2.2) {
        const l = Math.hypot(o.x, o.z) || 1, lim = eyes.rad(w, o.x + nx * 3, o.z + nz * 3) > eyes.rad(w, o.x, o.z) + 1.6; if (b.arc === undefined || w.tick > b.arcT) { b.arcT = w.tick + 50; b.arc = R() < POST.bot.walk * (.5 + L.block * .6); }
        if (b.arc && !lim && s.st !== 'atk' && s.st !== 'hurt' && d < 3.4) { const hx = c.hx, hz = c.hz, side = hx * nz - hz * nx > 0 ? 1 : -1, e = d < 1.9 ? -.45 : d > 2.7 ? .4 : 0; go(nz * side + nx * e, -nx * side + nz * e, true); return true; }
      }
      return false;
    },
    // ระหว่างตี: ลูกศรยาวพอและชี้ออกขอบแล้ว เป่าต่อเลย
    atk(c) {
      const { w, me, o, q, b, L, R } = c, p = parcel(me, o.id); if (!p || thriftless(w, me) || !me.hits.length || me.t < 8 || !(me.move in STAMP)) return; const n = size(Math, p), D = reachOf(n, o.hp), out = eyes.rad(w, o.x + p.x / n * D, o.z + p.z / n * D) > w.R - .2;
      if (b.cx !== me.seq) { b.cx = me.seq; b.cut = R() < L.combo * (out ? .5 : .22); } if ((out && n > 1.6 || me.move === 'post_3' && n > 2.4) && b.cut) { q.atk = false; q.skill = true; }
    },
    // คนที่มีลูกศร: เดินให้มันชี้เข้ากลาง   ได้ยินนกหวีด: ใกล้ก็ต่อย ไม่ทันก็ยกกัน
    fear(c) {
      const { w, me, o, q, b, L, s, d, r, nx, nz, hx, hz, R, go } = c, p = parcel(o, me.id), free = FREE.includes(me.st) || me.st === 'guard'; if (!free) return false;
      if (s.st === 'atk' && s.move === 'post_w' && s.t < BLOW) {
        if (b.pw !== s.seq) { b.pw = s.seq; if (d < 2.3) b.pn = (b.pn || 0) + 1; b.pd = R() < .15 + L.block * .6; } if (!b.pd) return false; const left = BLOW - s.t - L.see;
        if (d < 1.8 && left > 7 || !p) { go(nx, nz, d > 1.7); if (d < 1.9) q.atk = true; return d < 4; } q.guard = true; b.held = Math.max(4, left + 3); return true;
      }
      // จับทางได้แล้วว่าเขาตีเสร็จชอบเป่าต่อทั้งที่ยังยืนติดกัน: ชะงักหายเมื่อไรต่อยสวนเลย ไม่รอเสียงนกหวีด
      if (b.pn > 1 && p && L.learn === 1 && d < 2 && s.st === 'atk' && s.move in STAMP) { if (!(w.tick - b.pjT < 30)) { b.pjT = w.tick; b.pjU = R() < .25 + L.block * .7; } if (b.pjU) { go(nx, nz); q.atk = true; return true; } }
      if (!p || see(p) < L.see || s.st === 'atk' || d < 1.6) return false; const n = size(Math, p), D = reachOf(n, me.hp); if (n < .8) return false;
      if (eyes.rad(w, me.x + p.x / n * D, me.z + p.z / n * D) < w.R - .5) return false; if (b.pk !== p.t - p.t % 40) { b.pk = p.t - p.t % 40; b.pg = R() < .3 + L.block * .7; } if (!b.pg) return false;
      const side = nz * hx - nx * hz > 0 ? 1 : -1, e = d < 2.6 ? .7 : 0; go(-p.x / n + hx * .5 + nz * side * e, -p.z / n + hz * .5 - nx * side * e, true); return true;
    },
    till: { post_w: BLOW },
  },
};
function mail(S, w, L) {
  const M = S.Math, jobs = [];
  for (const f of L) {
    const k = f.k; if (k.wh && (f.st !== 'atk' || f.move !== 'post_w')) k.wh = 0; k.ps = k.ps.filter(p => !w.f.find(o => o.id === p.by)?.out);
    for (const p of k.ps) { const o = w.f.find(q => q.id === p.by); p.n = M.min(99, p.n + 1); if (!k.wh && !HELD.includes(f.st) && !S.still(w, f, o.x, o.z)) p.t++; }
    if (k.go) { k.go = 0; if (f.st === 'atk' && f.move === 'post_w') { k.wh = 0; const off = k.ps.map(p => [w.f.find(q => q.id === p.by), p]).filter(([o]) => !S.safe(o)); for (const [o, p] of off) jobs.push([f, o, p, 0]); k.ps = k.ps.filter(p => !off.some(q => q[1] === p)); ev(S, w, 'blow', f, { n: off.length }); } } // หยิบออกจากมือก่อนส่ง สองค้อนเป่าพร้อมกันจึงไปทั้งคู่
    const r = k.r; if (r && (r.t < WARN || !S.safe(f)) && ++r.t > WARN) { k.r = null; const by = w.f.find(o => o.id === r.by && !o.out) || S.nearest(w, f); if (by) jobs.push([by, f, r, 1]); }
    else if (!r) { const late = k.ps.filter(p => p.t >= LATE); if (late.length) back(S, w, f, late, 0, w.f.find(o => o.id === late[0].by)); }
  }
  for (const [by, o, p, home] of jobs) { if (!home) { const r = go(S, w, by, o, p, 'post_go'); if (r === 'reflect') back(S, w, by, [p], 1, o); } else go(S, w, by, o, p, 'post_b', 1); }
}
export default POST;
