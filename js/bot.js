// บอต: เห็นคู่ต่อสู้ช้ากว่าความจริงเหมือนคน และกดปุ่มผ่านช่องทางเดียวกับผู้เล่น ไม่โกง
import { NONE, MOVES, nearest, rng, busy, PULSE } from './sim.js';
import { BEAT } from './moves.js'; import { KITS } from './kits/index.js';
export const LEVELS = {
  easy: { name: 'ง่าย', see: 24, block: .22, parry: .08, rate: .035, combo: .55, spice: .35 },
  mid:  { name: 'ปกติ', see: 17, block: .45, parry: .24, rate: .06, combo: .85, spice: .6 },
  hard: { name: 'เก่ง', see: 12, block: .68, parry: .46, rate: .10, combo: .97, spice: .8 },
};
export const newBrain = () => ({ log: [], plan: '', until: 0, strafe: 1, held: 0, seen: -1, react: '', jumpAt: 0, seq: 0, shot: 0, load: false, hp: 0, mad: 0 });

export function think(w, id, b, level) {
  const me = w.f[id], o = nearest(w, me), q = { ...NONE }; if (!o || me.out) return q;
  if (level === 'still') return q;
  b.log.push({ st: o.st, move: o.move, t: o.t, seq: o.seq, x: o.x, z: o.z, y: o.y }); if (b.log.length > 30) b.log.shift();
  const L = LEVELS[level] || LEVELS.mid, s = b.log[Math.max(0, b.log.length - 1 - L.see)];
  const dx = o.x - me.x, dz = o.z - me.z, d = Math.hypot(dx, dz) || .01, r = Math.hypot(me.x, me.z), R = () => rng(w), nx = dx / d, nz = dz / d;
  const go = (x, z, run) => { q.x = x; q.z = z; q.run = !!run; };

  // ฝึกสวนท่าหนัก: เดินเข้ามาออกสกิลอย่างเดียว
  if (level === 'heavy') { if (busy(me)) return q; if (w.tick > b.until && d < 2.0) { q.skill = true; b.until = w.tick + 95 + Math.floor(R() * 70); } else if (d > 1.7) go(nx * .7, nz * .7); return q; }

  // โดนยิงจากไกล: เลิกแลกระยะ แล้ววิ่งเข้าหา
  if (me.hp < b.hp && d > 2.2 && R() < L.block + .4) b.mad = w.tick + 110; b.hp = me.hp; const mad = w.tick < b.mad;

  if (me.st === 'air') { if (r > 3) go(-me.x / r, -me.z / r); return q; }
  if (me.st === 'ledge') { q.jump = me.t > 20; return q; }
  if (b.held > 0) { b.held--; q.guard = true; if (me.ctr > 10 && R() < .4) { q[R() < .3 ? 'skill' : 'atk'] = true; b.held = 0; } }
  // ต่อคอมโบเมื่อหมัดโดน
  if (me.st === 'atk') { if (me.move === 'ch' && me.hits.length && R() < L.combo * .3) q.atk = true; if (me.hits.length && !me.blocked && me.t > 6 && R() < L.combo * .3) q.atk = true; if (me.item === 'glove' && me.move === 'gs') q.skillHeld = o.mark > 0 || b.ball; if (['ss', 'cs', 'cl'].includes(me.move) && b.load) q.skillHeld = true; KITS[me.item]?.bot?.atk?.({ w, me, o, q, b, L, s, d, r, nx, nz, R, go }); return q; }
  if (me.st === 'jump') { if (me.t > 12) q[R() < .5 ? 'atk' : 'skill'] = R() < .12; go(nx, nz); return q; }
  if (busy(me)) { KITS[me.item]?.bot?.busy?.({ w, me, o, q, b, L, s, d, r, nx, nz, R, go }); return q; }
  // ของรุ่นใหม่ของคู่ต่อสู้: ไฟล์ของชิ้นนั้นบอกเองว่าคนถูกโจมตีควรหลบยังไง คืน true = ตัดสินใจแล้ว
  const kit = { S: { HZ: 60 }, w, me, o, q, b, L, s, d, r, nx, nz, R, go, mad }; if (KITS[o.item]?.bot?.fear?.(kit)) return q;

  // หินกำลังตกใส่: เห็นเงาช้าเท่าคน แล้วเดินออก
  const rock = w.rocks?.find(k => k.t > L.see + 8 && Math.hypot(k.x - me.x, k.z - me.z) < 1.9);
  if (rock) { let ax = me.x - rock.x, az = me.z - rock.z, l = Math.hypot(ax, az); if (l < .2) { ax = -me.z / r; az = me.x / r; l = 1; } go(ax / l, az / l, true); return q; }

  // คลื่นเสียงที่พุ่งมา: ตัดสินใจครั้งเดียวต่อลูก
  const inc = w.shots.find(s => s.by !== id && s.t > L.see * .5 && (me.x - s.x) * s.dx + (me.z - s.z) * s.dz > 0 && Math.hypot(me.x - s.x, me.z - s.z) < 2.4);
  if (inc && b.shot !== inc.n) { b.shot = inc.n; if (R() < L.block * 1.1) { if (me.item === 'umb' && R() < .5) { q.guard = q.atk = true; return q; } if (MOVES[inc.move].kind === 'light' && R() < .5) b.held = 22; else { q.jump = true; return q; } } }
  // จังหวะจากพื้น: กระโดดให้ทัน หรือเดินไปตีลำโพงทิ้ง
  const box = o.box?.st === 'set' ? o.box : null, bd = box ? Math.hypot(box.x - me.x, box.z - me.z) : 99;
  const beat = w.beat && w.beat.by !== id ? BEAT - w.beat.t % BEAT : bd < PULSE + .3 ? BEAT - box.t % BEAT : 99;
  if (beat === 9 && R() < L.block + .25) { q.jump = true; return q; }
  if (bd < 1.5 && R() < L.rate) { go((box.x - me.x) / bd * .5, (box.z - me.z) / bd * .5); q.atk = true; return q; }

  // อ่านท่าที่เห็น (ช้ากว่าจริง) แล้วตัดสินใจครั้งเดียวต่อท่า
  if (s.st === 'atk' && s.seq !== b.seen && d < (MOVES[s.move].flash ? 7.4 : 3.4)) {
    b.seen = s.seq; const m = MOVES[s.move], x = R();
    if (m.parry) { b.plan = 'wait'; b.until = w.tick + 16; }
    else if (m.kind === 'light') { if (x < L.block) b.held = 20 + Math.floor(R() * 14); }
    else if (x < L.parry) { q.guard = true; q.skill = true; return q; }
    else if (x < L.parry + .35) { b.plan = 'back'; b.until = w.tick + 20; }
  }
  if (b.held > 0) { q.guard = true; return q; }

  // ใกล้ขอบ กลับเข้ากลางก่อน
  if (r > w.R - 1.7 && me.x * nx + me.z * nz < 0 && R() < .8) { const sx = nz * b.strafe, sz = -nx * b.strafe; go(-me.x / r * .8 + sx * .6, -me.z / r * .8 + sz * .6); if (d < 2 && R() < L.rate) q.atk = true; return q; }
  if (w.storm && r < 5) { go(me.x / r, me.z / r, r < 3.4); return q; }
  if (me.ult >= 100 && d < 5 && R() < .03 * L.spice) { q.ult = true; return q; }
  // ลงโทษคนที่กันลมหรือพลาด
  const open = s.st === 'lower' || s.st === 'stun' || (s.st === 'atk' && s.t > (MOVES[s.move].to || MOVES[s.move].parry?.win || 0) + 2);
  if (b.plan === 'wait' && w.tick < b.until) { if (d < 1.6) go(-nx * .6, -nz * .6); return q; }
  if (b.plan === 'back' && w.tick < b.until) { go(-nx, -nz); return q; }
  if (me.item === 'glove') {
    // ลูกวาร์ป: ปล่อยตอนห่าง แล้วสลับไปหาลูกเมื่อมันเลยหลังคู่ต่อสู้และยังอยู่ในสนาม
    const s = w.shots.find(s => s.by === id && s.move === 'gb');
    if (s) { if (s.t > 14 && Math.hypot(s.x, s.z) < w.R - .4 && Math.hypot(s.x - o.x, s.z - o.z) < 1.7 && (s.x - o.x) * s.dx + (s.z - o.z) * s.dz > .4 && R() < .25 * L.spice) { q.skill = true; return q; } }
    else if (d > 3 && d < 7 && !(o.mark > 0) && R() < .022 * L.spice) { b.ball = true; q.skill = q.skillHeld = true; return q; }
    b.ball = false;
  }
  if (o.mark > 0 && o.markBy === id && d > 3 && R() < .03 * L.spice) { q.skill = true; q.skillHeld = true; return q; }

  // ป้ายหลอก: อ้อมไป ไม่เดินชน
  if (o.cut) { const cx = me.x - o.cut.x, cz = me.z - o.cut.z, l = Math.hypot(cx, cz) || 1; if (l < 1.5 && R() < L.spice) { go(cx / l * .5 + nz * b.strafe, cz / l * .5 - nx * b.strafe); return q; } }
  // เงาของเราค้างอยู่: ตัดสินใจครั้งเดียวว่าจะกลับไปล้างไหม
  const S = me.shade; if (S && S.t < 3) b.wash = R() < L.block + (S.hot ? .35 : .1);
  if (S && S.t > L.see && b.wash && d > 1.5) { const sx = S.x - me.x, sz = S.z - me.z, l = Math.hypot(sx, sz) || 1; if (S.arm) { go(sx / l, sz / l, l > 2); return q; } if (S.hot) { go(nz * b.strafe, -nx * b.strafe, true); return q; } }
  if (mad && d > 2.2) { b.strafe = Math.floor(w.tick / 24) % 2 ? 1 : -1; go(nx + nz * b.strafe * .5, nz - nx * b.strafe * .5, true); if (me.st === 'run' && d < 3.6 && R() < .12) q.atk = true; return q; }
  if (me.item === 'cam') {
    const sh = o.shade && o.shade.by === id && !o.shade.hot ? o.shade : null, run = me.st === 'run';
    if (sh && o.shade.t > 20) { // ไปดักที่เงา แล้วค่อยดึงกลับมา
      const sx = sh.x - me.x, sz = sh.z - me.z, l = Math.hypot(sx, sz) || 1, od = Math.hypot(sh.x - o.x, sh.z - o.z);
      if (l < 2 && od > 1 && R() < L.rate * 4) { q.skill = true; b.load = true; return q; }
      if (l > 1.2 && d > 1.5) { go(sx / l, sz / l, l > 3); return q; }
    } else if (d < 2.5 && r < w.R - 3.4 && R() < .08) { if (run && me.film && R() < .5) q.skill = true; go(-nx, -nz, true); return q; }
    else if (d < 2.3 && me.film && R() < L.rate * .4) { q.jump = true; return q; }
    else if (!me.film) { if (d > 2.9 && R() < L.rate * 2.5) { q.skill = true; b.load = false; return q; } if (d < 4 && r < w.R - 3.4) { go(-nx, -nz, true); return q; } }
    else if (d > 2.2 && d < 6.4 && R() < L.rate * 1.5) { q.skill = true; b.load = false; return q; }
  }
  if (me.item === 'amp') {
    if (me.box) { // มือเปล่า: รอให้ลำโพงอยู่คนละฝั่งกับคู่ต่อสู้ แล้วเรียกกลับมาชนหลัง
      const B = me.box, bx = B.x - me.x, bz = B.z - me.z, l = Math.hypot(bx, bz) || 1, a = (dx * bx + dz * bz) / l, side = Math.abs(dx * bz - dz * bx) / l;
      if (B.st === 'set' && B.t > BEAT && a > 0 && a < l && side < .8 && R() < L.rate * 1.6) { q.skill = true; return q; }
    } else if (d < 2.4 && r < w.R - 3 && R() < .07 && !s.st.startsWith('hurt')) { go(-nx, -nz, true); return q; } // สายไกล: ถอยออกมายิง
    else if (d > 2.4 && d < 6.5 && R() < L.rate * .9) { q.skill = true; b.load = d > 3.6 && R() < .3; return q; }
  }
  if (KITS[me.item]?.bot?.think?.({ ...kit, open })) return q;
  const near = KITS[me.item]?.bot?.near ?? (me.item === 'umb' ? 2.3 : 1.7);
  if (d < near) {
    if (open && R() < .5) { q[s.st === 'stun' ? 'skill' : 'atk'] = true; return q; }
    if (R() < L.rate * 1.3) { const x = R(); if (s.st === 'guard' && x < .75) q.skill = true; else if (x < .62) q.atk = true; else if (x < .80) { if (me.item === 'umb' || open) q.skill = true; else b.held = 18; } else if (x < .9) q.jump = true; else b.held = 24; return q; }
    if (w.tick > b.until) { b.strafe = R() < .5 ? -1 : 1; b.until = w.tick + 30 + R() * 40; b.plan = ''; }
    go((nz * b.strafe - nx * .25) * .6, (-nx * b.strafe - nz * .25) * .6); return q;
  }
  if (w.tick > b.until) { const x = R(); b.plan = (me.item === 'amp' && !me.box) || me.item === 'cam' || KITS[me.item]?.bot?.range ? (x < .72 ? 'range' : 'rush') : x < .45 ? 'walk' : x < .45 + .4 * L.spice ? 'rush' : 'circle'; b.strafe = R() < .5 ? -1 : 1; b.until = w.tick + 35 + R() * 45; }
  if (b.plan === 'range' && d < 5.2) { const k = d < 3.6 && r < w.R - 2.2 ? -.7 : .1; go(nz * b.strafe * .7 + nx * k, -nx * b.strafe * .7 + nz * k); }
  else if (b.plan === 'rush') { go(nx, nz, true); if (me.st === 'run' && d < 3.8 && R() < .12) { q[R() < .55 || r > w.R - 3 ? 'atk' : 'skill'] = true; } else if (me.st === 'run' && d < 3.4 && R() < .02) q.jump = true; }
  else if (b.plan === 'circle' && d < 4.5) go(nz * b.strafe * .7 + nx * .2, -nx * b.strafe * .7 + nz * .2);
  else go(nx * .9, nz * .9);
  if (me.item === 'umb' && d < 3.6 && R() < L.rate * .35) q.skill = true;
  return q;
}
