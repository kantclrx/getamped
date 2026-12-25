// บอต: เห็นคู่ต่อสู้ช้ากว่าความจริงเหมือนคน และกดปุ่มผ่านช่องทางเดียวกับผู้เล่น ไม่โกง
import { eyes, inland, isRound, mapOf } from './maps.js'; import { tread } from './tread.js'; import { minds, notice, rushed, steady } from './walkin.bot.js';
import { NONE, MOVES, nearest, rng, busy, PULSE, HZ, BODY } from './sim.js';
import { BEAT, slotsOf } from './moves.js'; import { KITS } from './kits/index.js'; import { dropBot } from './drops.bot.js'; import { thrift } from './mana.bot.js'; import { mind } from './odd.bot.js';
const SLOW = { amp: { hard: 2 } }; // เหมือน bot.slow ของชิ้นเสริม แต่ของสี่ชิ้นแรก
// learn = จับทางคนกดท่าเดิมซ้ำได้เร็วแค่ไหน บอตง่ายแทบไม่จับ มือใหม่จะได้รัวปุ่มสนุก
// wise = ต้องเห็นคนรัวกี่ท่าถึงจะดูออก (walkin.bot.js) ปกติดูออกช้ากว่าเก่ง เพื่อนที่เพิ่งเล่นยังพอชนะได้
export const LEVELS = {
  easy: { name: 'ง่าย', see: 24, block: .22, parry: .08, rate: .035, combo: .55, spice: .35, learn: .35, kind: .87 }, // kind = คนเล่นหมดขีดแล้ว ยอมไม่บุกบ่อยแค่ไหน
  mid:  { name: 'ปกติ', see: 17, block: .45, parry: .24, rate: .06, combo: .85, spice: .6, learn: 1, wise: 44 },
  hard: { name: 'เก่ง', see: 12, block: .68, parry: .46, rate: .10, combo: .97, spice: .8, learn: 1 },
};
export const newBrain = () => ({ log: [], plan: '', until: 0, strafe: 1, held: 0, seen: -1, react: '', jumpAt: 0, seq: 0, shot: 0, load: false, hp: 0, mad: 0, hab: null });

// จำท่าที่คู่ต่อสู้ออกและห่างกันกี่ tick   ออกท่าเดิม (หรือสลับสองท่าเดิม) ซ้ำจนครบ จึงเดาครั้งถัดไปได้
// ใช้แต่สิ่งที่เห็นช้าแล้ว (s) กับนาฬิกาในหัว ไม่แอบดูของจริง
function watch(w, b, s, L, o) {
  const h = b.hab ||= { mv: [], seq: -1, at: 0, old: 0, keep: 0, gap: 0, rep: 0, key: 0, use: false, par: false, dk: -1, dx: 0, dz: 0, gx: 0, gz: 0 };
  if (s.st === 'atk' && s.seq !== h.seq) {
    h.seq = s.seq; const m = MOVES[s.move], S = slotsOf(o); h.slow = [S.atk, S.dash, S.jatk, S.gatk].includes(s.move) || m.sub && m.from < 12 ? 0 : (h.slow || 0) + 1; if (m.sub && !(h.mv.length > 1 && h.mv.at(-2) === s.move)) return h; // ท่าต่อชุดไม่นับ
    const at = w.tick - L.see - s.t, up = h.mv.length && MOVES[h.mv.at(-1)].hold === s.move && at - h.at < 24; if (up) { h.mv.pop(); h.at = h.old; } const last = h.mv.at(-1), two = h.mv.at(-2); const g = at - h.at; if (g < 130) h.gap = g; h.old = h.at; h.at = at; if (up && last === s.move) h.rep = h.keep; h.keep = h.rep;
    h.rep = s.move === last || s.move === two ? h.rep + 1 : Math.max(0, h.rep - 2); h.mv.push(s.move); h.mash = !!m.chain; if (h.mv.length > 3) h.mv.shift();
  }
  if (w.tick - h.at > 480) h.rep = 0; return h;
}
const again = (b, s) => b.hab?.mv.slice(0, -1).includes(s.move); // ท่าที่เห็นอยู่เพิ่งใช้ไปในสองท่าก่อนหน้า
function habit({ w, me, o, q, b, L, s, d, r, nx, nz, R, go, ux, uz, hx, hz }) {
  const h = b.hab, n = h.mv.length;
  if (!n || h.rep < (MOVES[h.mv[n - 1]].chain ? 3 : 2) || b.held > 0 || (o.cut && Math.hypot(me.x - o.cut.x, me.z - o.cut.z) < 1.9)) return false; // มีป้ายหลอกอยู่ใกล้ อย่าเพิ่งตี
  // T = ท่านั้นเดินมากี่ tick แล้ว   ใกล้ครบรอบก็นับถอยหลังรอท่าถัดไป (ติดลบ)
  let T = w.tick - h.at, id = h.mv[n - 1]; const lost = T > h.gap + 24, next = !lost && T > h.gap - 16; if (lost && w.tick - h.at > MOVES[id].len + 6 && s.st === 'atk') return false; if (next) { T -= h.gap; id = h.mv[n - 1] === h.mv[n - 2] || n < 2 ? id : h.mv[n - 2]; }
  const key = h.at + (next ? 1 : 0) + (lost ? 2 + Math.floor(w.tick / 50) : 0), m = MOVES[id]; if (h.key !== key) { h.key = key; h.use = R() < Math.min(.97, L.block + .5, L.block * .8 + .15 * h.rep) * L.learn; h.par = R() < Math.min(.35, L.parry + .1) + (L.learn === 1 && m.reach && h.rep > 3 ? Math.min(.4, (h.rep - 3) * .15) : 0); } if (!h.use || me.st === 'guard') return false;
  const my = MOVES[slotsOf(me).atk], safeR = r > w.R - 2.2, side = ux * nz - uz * nx > 0 ? -1 : 1; // หลบไปทางกลางสนาม
  const dodge = run => { const v = Math.hypot(me.vx, me.vz); if (m.drop && me.st === 'run' && v > 1 && r < w.R - 2) { go(me.vx / v, me.vz / v, true); return true; } // วิ่งหนีของหล่นอยู่แล้ว อย่าหันกลับ
    if (h.dk !== h.at) { h.dk = h.at; const a = KITS[o.item]?.bot?.from?.(o, id); let ax = nx, az = nz, sd = side; // อันตรายไม่ได้มาจากตัวเขาเสมอไป (ว่าว)
    if (a) { const l = Math.hypot(a.x - me.x, a.z - me.z); if (l > .3) { ax = (a.x - me.x) / l; az = (a.z - me.z) / l; sd = ux * az - uz * ax > 0 ? -1 : 1; } } h.dx = az * sd; h.dz = -ax * sd; if (!a && !m.air && m.reach >= 1.8 && r < w.R - 2) { h.dx = h.dx * .25 - nx; h.dz = h.dz * .25 - nz; } else if (!a && !m.air && m.reach && m.to - m.from < 8 && r < w.R - 3) { h.dx = h.dx * .6 - nx * .8; h.dz = h.dz * .6 - nz * .8; } } const e = safeR ? .9 : 0; go(h.dx + hx * e, h.dz + hz * e, run); return true; }; // เลือกทางแล้วไปให้สุด   ท่ากว้างไกลให้ถอยพ้นระยะ ท่าต่อยกว้างให้เฉียงถอย ท่าพุ่งยาวให้หลบข้างอย่างเดียว
  const wide = !m.air && m.reach >= 1.8 && m.reach < 3 && m.kind === 'skill' && d < m.reach + 2.4, keep = () => { if (r > w.R - 3.2 && ux * nx + uz * nz < 0) return strike(); go(-nx + nz * side * .35, -nz - nx * side * .35, s.st === 'run' || s.st === 'atk'); return true; }; // ท่ากว้างไกล: ถอยให้พ้นระยะไว้ก่อน   หลังชนขอบแล้วถอยไม่ได้ ชิงตีก่อนตอนเขาง้าง
  const strike = () => { if (d < my.reach + .75) { q.atk = true; go(nx, nz); } else { go(nx, nz, true); if (me.st === 'run' && d < 3) q.atk = true; } return true; };
  const walk = Math.max(0, d - my.reach - .4) * 9.5 + (d > my.reach + .75 ? 9 : 0); // กี่ tick กว่าจะเข้าถึงตัว รวมช่วงออกตัววิ่ง
  if (m.chain && L.learn === 1 && !['down', 'stun', 'hurt', 'air'].includes(s.st)) { // รัวชุดตีเบา: กันค้างจนมันมาถึง แล้วสวนทันที ไม่ต้องเดาจังหวะ
    if (d < m.reach + 1) { b.held = 20; q.guard = true; return true; } if (d < m.reach + 2) { go(nx * .8, nz * .8); return true; } return false;
  }
  if (m.air && !m.drop && !m.float && !m.reach && m.dmg && m.kind === 'light') { // พ่นจากบนฟ้า: อย่ายืนกันอยู่ข้างใต้ เดินออก แล้วเข้าตีตอนลงพื้น
    if (s.st === 'atk' && s.move === id && s.y < .25 && s.t > m.to && d < my.reach + 2) return strike();
    if (s.y > .25 && d < 2.4) { const c = r > w.R - 3 ? 1.1 : .3; go(-nx + nz * side * .7 + hx * c, -nz - nx * side * .7 + hz * c, true); return true; } return false;
  }
  if (m.float) { // ลอยเป่าอยู่: วิ่งออกนอกวง แล้วเข้าตีตอนใกล้ถึงพื้น
    const up = s.st === 'atk' && s.move === id, low = up ? s.t + L.see + my.from + walk > m.to - 5 || s.y < .1 && s.t > 30 : !['jump', 'down', 'rise', 'air'].includes(s.st), wake = ['down', 'rise'].includes(s.st);
    if (low && d < my.reach + 2.2) return strike(); if (s.st === 'jump' && my.from < 6 && d < my.reach + .6) return strike();
    if ((up || s.st === 'jump' || wake) && d < m.reach + (wake ? 1 : 1.8)) { const c = r > w.R - 3 ? 1.1 : .3; go(-nx + nz * side * .7 + hx * c, -nz - nx * side * .7 + hz * c, true); return true; }
    if (d < 5.2 && !['atk', 'hurt', 'stun', 'air'].includes(s.st)) { const c = r > w.R - 3 ? 1.1 : .3; go(-nx + nz * side * .8 + hx * c, -nz - nx * side * .8 + hz * c, d < 3.6); return true; }
    return false;
  }
  if (lost && m.parry && T < 170 && d < 4 && s.st !== 'atk') { const e = d < 2 ? .5 : 0; go((nz * side - nx * e) * .7, (-nx * side - nz * e) * .7); return true; } // คนชอบปัด: รอดูก่อนว่าจะปัดอีกไหม
  if (lost) { // เขาเพิ่งลุกหรือกำลังตั้งหลัก ยังไม่รู้จังหวะ แต่รู้ว่าท่าไหนจะมา: ท่าไวต้องตั้งรับไว้ก่อน
    if (m.kind === 'skill' && !m.parry && !m.ult && !m.air && !m.shot && m.dmg && m.from > 20 && ['down', 'rise'].includes(s.st) && d < 4) { // ลุกแล้วจะง้างท่าช้าแน่: ยืนรอชิดตัว พอหมดช่วงอมตะค่อยแทรก
      const up = s.st === 'rise' ? s.t + L.see - 25 : -99; if (up + my.from > 13 && d < my.reach + .75) { q.atk = true; go(nx, nz); return true; } if (d > 1.2 + .3) go(nx, nz, d > 2.4); else if (d < 1.2 - .3) go(-nx * .5, -nz * .5); return true;
    }
    const rush = m.kind === 'skill' && !m.parry && !m.ult && m.dmg && (m.from <= L.see + 14 || m.drop); if ((['down', 'rise'].includes(s.st) || (s.st === 'air' && d > 1.9)) && rush && d < 5) { if (wide) return keep(); const e = d < 3 ? .45 : 0, c = safeR ? .7 : 0; go(nz * side - nx * e + hx * c, -nx * side - nz * e + hz * c, s.st === 'rise' && s.t + L.see > 19); return true; } // เขากำลังลุก: เดินวนข้าง ไม่ถอยตรงๆ และอย่าเพิ่งง้างของช้า
    if (['down', 'air', 'hurt', 'lower', 'stun'].includes(s.st) || (s.st === 'rise' && id !== slotsOf(o).dash) || m.parry || m.ult || m.air || m.from > L.see + 2 || (d > 4.4 && !wide) || !m.reach) return false; if (wide) return keep();
    if (m.kind === 'light') { const lunge = id === slotsOf(o).dash; if (lunge && d < 4.4 && (s.st !== 'rise' || s.t + L.see > 23)) { b.held = 24; q.guard = true; return true; } if (d < 3.4 && R() < .12) { b.held = 22; q.guard = true; return true; } return false; } // ลุกมาแล้วคงพุ่งใส่อีก: ตั้งการ์ดรอ
    return dodge(true);
  }
  if (m.parry) { // รอให้หมดช่วงปัดก่อนค่อยตี
    const hit = T + my.from + walk; if (T > 0 && hit > m.parry.win + 2 && hit < m.len) return strike();
    if (d < 1.5) go(-nx * .7, -nz * .7); else if (d > 2.4) go(nx, nz); else go(nz * side * .5, -nx * side * .5); return true;
  }
  const shot = w.shots.find(x => x.by === o.id && (me.x - x.x) * x.dx + (me.z - x.z) * x.dz > 0);
  if (shot) { // ของพุ่งมา: เฉียงหลบไปข้างหน้า ถ้าไม่ทันก็กัน
    const v = MOVES[shot.move], c = (me.x - shot.x) * shot.dz - (me.z - shot.z) * shot.dx, far = Math.hypot(me.x - shot.x, me.z - shot.z);
    if (Math.abs(c) < v.shot.r + v.shot.grow + .5) { if (v.kind === 'light' && far < 2.2) { b.held = 10; q.guard = true; return true; } const k = c >= 0 ? 1 : -1; go(shot.dz * k + nx * .35, -shot.dx * k + nz * .35, true); return true; }
  }
  if (m.ult || (!m.reach && !m.shot && !m.dmg)) return false;
  const drop = m.air && m.drop, hits = drop ? m.from + 8 : m.from, end = drop ? hits + (m.land || 6) : m.len, last = Math.max(m.to, KITS[o.item]?.bot?.till?.[id] || 0), after = drop ? hits + 1 : last + 1;
  const fly = m.reach || m.air || m.flash ? 0 : d * (m.shot ? 60 / m.shot.v : 4) + 3; // ของขว้างใช้เวลาบิน
  if (fly && m.kind === 'light' && d < 7 && T > -4 && T < m.from + fly) { // ไกล: เฉียงเข้าหาให้พ้นแนว   ใกล้: กันค้างจนของมาถึง
    const fat = m.shot && m.shot.r + m.shot.grow > .7; // คลื่นกว้างหลบข้างไม่พ้น: กันแล้วค่อยเดินเข้าช่วงว่าง
    if (d > 2.8 && !(fat && T > m.from - 5)) { if (T > m.from - 6) { const c = safeR ? .7 : 0; go(nz * side + nx * .5 + hx * c, -nx * side + nz * .5 + hz * c, true); } else go(nx, nz); return true; }
    if (m.from - T < (fat ? 5 : 12)) { b.held = Math.ceil(Math.max(6, m.from - T + fly)); q.guard = true; return true; }
  }
  const far = !m.air && !m.shot && m.reach && d > m.reach + (id === slotsOf(o).dash ? 3 : 1.7); if (far && m.kind === 'light') return false; // ฟาดลมอยู่ไกลๆ ไม่ต้องกลัว แต่ท่าวิ่งตีพุ่งมาถึง
  if (!m.shot && !m.toss && !m.recall && T >= after - (drop ? 1 : my.from) && (T > last || drop || d > m.reach + 1.7)) { // ท่าจบแล้ว ลงโทษ   ไม่ทันแล้วก็คุมระยะรอ ไม่รีบปัดเก้อ
    if (T + my.from + walk < end - 1 + (m.kind === 'skill' && !drop ? m.from * .8 : 0)) return strike(); if (wide && s.st !== 'atk') return keep(); if (m.kind === 'skill' && d < my.reach + .7 && m.from > my.from + 3 && !m.parry) return strike(); if (m.kind !== 'skill' || d > 4.5 || d < 1.7) return false; const e = d < 3 ? .6 : 0, c = safeR ? .7 : 0; go(nz * side - nx * e + hx * c, -nx * side - nz * e + hz * c); return true;
  }
  if (!m.air && T > 0 && m.from - T > my.from + walk + (m.kind === 'light' ? 6 : 2)) return strike(); // ง้างนาน เข้าไปตีก่อน
  const soon = hits - T;
  if (m.recall || m.toss || m.shot) { if (soon > 0 && soon < 8) return dodge(true); return strike(); } // ช่วงว่างระหว่างนัด รีบเข้าหา
  if (d > 6.5) return false;
  if (m.kind === 'light') { if (soon < 12 && (T > -4)) { b.held = Math.max(6, soon + (m.to - m.from) + 3); q.guard = true; return true; } return false; }
  if (!drop && !m.shot && !m.toss && soon < 10 && soon > 3 && d < 4.2 && h.par && !KITS[o.item]?.bot?.from?.(o, id)) { q.guard = q.skill = true; return true; } // เดาจังหวะแล้วสวนหนัก
  if (soon < (drop ? 40 : 14) && T <= last) return dodge(true);
  if (T <= hits && d < 5) { if (d < 1.6 && my.from < soon - 2) return strike(); return dodge(false); } // รู้ว่าจะมา ไม่เริ่มท่าช้า
  return false;
}

// เขาใช้แต่ปุ่มสกิล ท่าง้างช้าทั้งนั้น: ยืนติดกันก็ตีไวแทรกก่อนเลย ไม่ต้องรอเดาว่าท่าไหน
function poke({ w, me, o, q, b, L, s, d, nx, nz, R, go }) {
  if (L.learn < 1 || !(b.hab?.slow > 2) || b.held > 0 || me.guardT < 9 || !['idle', 'walk', 'atk', 'lower', 'stun'].includes(s.st)) return false;
  const my = MOVES[slotsOf(me).atk]; if (d > my.reach + .55 || my.from > 12) return false;
  const h = b.hab, next = h.at + h.gap + (MOVES[h.mv.at(-1)]?.from || 0) - w.tick; if (h.rep > 1 && next > 0 && next <= my.from + 2) return false; // ท่าเดิมกำลังจะมาถึงก่อนหมัดเรา แทรกไม่ทัน
  if (b.nudge !== s.seq) { b.nudge = s.seq; b.eager = R() < L.block * .8 + .3; } if (!b.eager) return false;
  if (s.st === 'atk') { const m = MOVES[s.move], left = (m.from || 0) - s.t - L.see; if (m.parry || m.air || m.ult || left < my.from && left > (m.from || 0) - (m.to || 0) - 4) return false; }
  q.atk = true; go(nx, nz); return true;
}

// รู้แล้วว่าเขารัวชุดตี: อย่าง้างของช้าใส่หน้า ตั้งการ์ดรอ แล้วค่อยสวน   บอตง่ายไม่มีข้อนี้
function cool(w, id, b, level, q) {
  const h = b.hab, me = w.f[id], L = LEVELS[level]; if (!L || L.learn < 1 || !h?.mash || h.rep < 3 || !(q.ult || q.skill) || q.guard && !q.ult || busy(me) || me.st === 'jump') return q;
  const o = w.f[b.eye] || nearest(w, me), s = b.log[Math.max(0, b.log.length - 1 - L.see)]; if (!o || !['atk', 'rise', 'idle'].includes(s?.st) || s.st === 'atk' && !MOVES[s.move].chain && !MOVES[s.move].sub) return q;
  const S = slotsOf(me), m = MOVES[q.ult ? S.ult : me.st === 'run' && S.rskill || S.skill]; if (!m || !m.ult && (m.from || 0) < 14 && m.hold === undefined || Math.hypot(o.x - me.x, o.z - me.z) > 3.6) return q;
  q.ult = q.skill = q.skillHeld = false; q.x = q.z = 0; q.guard = true; b.held = 14; return q;
}
// ท่าสวนหลังกันถึงไกลแค่ไหน (ระยะหมัด + ตัวเขา + พุ่งได้ก่อนหมัดออก)   ชิ้นที่ตัวเลขในตารางไม่บอก ให้ไฟล์ของชิ้นนั้นบอกเองใน bot.swing
export function swing(me, key) {
  const S = slotsOf(me), g = MOVES[key === 'skill' ? S.gskill : S.gatk], id = g?.parry?.to, m = MOVES[id]; if (!m) return 99;
  return KITS[me.item]?.bot?.swing?.[id] ?? (m.reach ? m.reach + BODY + (m.far || 0) + (m.step ? (m.lv === 1 ? 11 : 16) * (m.from + 1) / HZ : 0) - .2 : 2.5);
}
// ร่างลวงและภาพเซลฟี่: ของที่ตัวเองทิ้งค้างไว้กลางอากาศ แล้วกดสกิลอีกครั้งเพื่อไปหา   คืน true = ตัดสินใจแล้ว
const live = f => f.fake && !f.fake.used ? f.fake : f.snap;
function hang({ w, me, o, q, b, L, s, d, r, nx, nz, R, go, hx, hz }) {
  const h = live(me), glove = me.item === 'glove', hd = h ? eyes.rad(w, h.x, h.z) : 0, home = h && hd < w.R - .4, od = h ? Math.hypot(o.x - h.x, o.z - h.z) : 9, down = ['down', 'rise', 'hurt', 'stun', 'air'].includes(s.st);
  const pre = s.st === 'atk' && s.t < (MOVES[s.move].from || 0), floor = ['down', 'rise'].includes(s.st), threat = s.st === 'atk' && s.t < (MOVES[s.move].to || 0) && d < (MOVES[s.move].reach || 1.5) + 1.1;
  if (r > w.R) { if (me.st !== 'fall' && !(glove && me.st === 'air')) return false; if (me.st !== b.off) { b.off = me.st; b.calm = R() < L.block + .3; } if (home && b.calm && me.t > L.see * .5 && h.t >= 10) { q.skill = true; return true; } return false; }
  b.off = '';
  if (me.st === 'jump') {
    if (!h && me.once) { if (d < 1.7 && !down && R() < .3) q.atk = true; if (r > w.R - 1.6) go(hx, hz); else go(nx, nz); return true; } // เพิ่งสลับหรือเพิ่งกลับเข้าภาพ: เตะลงมา
    if (!h) { if (!b.dec || r > w.R - .7 || (!glove && !me.film)) return false; const k = b.dec === 'in' ? 1 : -1; if (r > w.R - 2.4) go(hx, hz); else go(nx * k + nz * b.strafe * .6, nz * k - nx * b.strafe * .6); if (me.t > 6) { q.skill = true; } return true; }
    b.dec = ''; const back = r > w.R - 2 ? 1 : 0; go(back ? hx : -nx, back ? hz : -nz);
    if (h.t >= 10 && home && (b.ret || (threat && glove && R() < L.parry * .5) || (glove ? od > 1.3 && od < 2.6 && R() < .05 * L.spice : od < 1.3 && !floor && R() < .15 * L.spice))) { b.ret = false; q.skill = true; } return true;
  }
  if (busy(me) || me.st === 'guard') return false; if (me.st !== 'jump') { b.dec = ''; if (!h) b.ret = false; }
  if (h && h.t >= 10 && home) { // กดครั้งที่สองคุ้มเมื่อเขาอยู่ห่างของหนึ่งช่วงเตะ หรือใช้หนีตอนเขากำลังง้างใส่
    const near = glove ? od > 1.3 && od < 2.6 : od < 1.2, dodge = glove && pre && d < 2.6 && s.seq !== b.dodge; let use = false;
    if (dodge) { b.dodge = s.seq; use = R() < L.parry + .2; } else if (near && d > 1.2) use = R() < (glove ? floor ? .10 : .05 : .16) * L.spice;
    if (use) { if (glove) q.skill = true; else { b.ret = true; q.jump = true; } return true; }
  }
  if (h || me.fake || pre || (!glove && !me.film)) return false;
  // กดครั้งแรกคุ้มเมื่อเขายังเอาคืนไม่ได้: ล้มอยู่ หรือยกการ์ดรอ   ใช้ตอนเขากำลังง้างแล้วขาดทุน (วัดแบบสุ่มใช้กับไม่ใช้ในจังหวะเดียวกัน)
  const k = !glove ? (d > 3 && me.film > 1 && !down ? (r > w.R - 3.6 ? .02 : .008) : floor && d > 1.6 ? .012 : d < 2.4 && !down && L.spice > .7 ? .010 : 0) : d < 1.2 || d > 4.4 ? 0 : floor ? L.spice > .7 ? .018 : .030 : s.st === 'guard' ? .035 : d < 2.6 && !down ? L.rate * .03 : 0;
  if (k && R() < k * L.spice) { b.dec = R() < .55 ? 'out' : 'in'; q.jump = true; return true; }
  return false;
}
// ของเขาค้างอยู่: คนที่ดูออกไม่ตีร่างลวง และเดินไปฉีกภาพก่อนเขาได้ใช้
const smart = (b, q, L, R, w) => { const key = w.tick - q.t; if (b.hung !== key) { b.hung = key; b.wise = R() < L.block + .15; } return b.wise; };
function wary({ w, me, o, q, b, L, s, d, R, go }) {
  const p = o.snap; if (!p || p.t < L.see || !smart(b, p, L, R, w)) return false; const x = p.x - me.x, z = p.z - me.z, l = Math.hypot(x, z) || .01, my = MOVES[slotsOf(me).atk];
  if (l < 1.5 && ['fall', 'jump'].includes(s.st) && s.y < 1.2) { b.held = 8; q.guard = true; return true; } // เขากำลังจะกลับมา ยกการ์ดรับ
  if (l > 2.3 || d < l * 1.2 || p.y > 1.5 || eyes.rad(w, p.x, p.z) > w.R - .3) return false;
  go(x / l, z / l, l > 2.4); if (l < my.reach + .2) q.atk = true; return true;
}
// ยกการ์ดอยู่หรือเพิ่งลด: ปุ่มตีกับสกิลจะกลายเป็นท่ารับ   เขาอยู่ไกลและไม่ได้กำลังพุ่งมาตี ท่ารับก็ไม่ถึงใคร อย่าเพิ่งกด
// ยกเว้นร่ม (หมุนส่งของคืนได้) กับแตะ (กัน+สกิลใช้เรียกแตะกลับ)   bot.close = ชิ้นที่ตั้งใจตั้งท่ารับจากไกลก็ไม่คุ้ม
function settle(w, me, b, level, q) {
  if (LEVELS[level]?.learn < 1 || !(q.atk || q.skill) || !(b.held > 0 || me.guardT < 9 || q.guard && KITS[me.item]?.bot?.close) || me.ctr > 0 || ['umb', 'flip'].includes(me.item) || !['idle', 'walk', 'run', 'lower', 'guard'].includes(me.st)) return q;
  const o = w.f[b.eye] || nearest(w, me), s = b.log[Math.max(0, b.log.length - 1 - (LEVELS[level] || LEVELS.mid).see)]; if (!o || Math.hypot(o.x - me.x, o.z - me.z) <= 2.4 || s?.st === 'atk' && MOVES[s.move].reach) return q;
  q.atk = q.skill = false; return q;
}
// หันหลังถอยอยู่แล้วเขามายืนติด: ต่อยต้องต่อยไปทางเขา ไม่ใช่ทางที่หันอยู่   บอตง่ายยังหันผิดได้
function turn(w, me, b, level, q) {
  if (!me || !q.atk || q.guard || q.jump || !(LEVELS[level]?.learn === 1) || !['idle', 'walk', 'run'].includes(me.st)) return q; const o = w.f[b.eye] || nearest(w, me); if (!o || o.out) return q;
  const x = o.x - me.x, z = o.z - me.z, d = Math.hypot(x, z) || 1, l = Math.hypot(q.x, q.z), X = l > .1 ? q.x / l : Math.sin(me.face), Z = l > .1 ? q.z / l : Math.cos(me.face);
  if (d < 1.9 && X * x + Z * z < d * .35) { q.x = x / d * .3; q.z = z / d * .3; q.run = false; } return q;
}

// ลานกลม: กำลังวิ่งจะเลยขอบเองให้เลี้ยวกลับ และอยู่กลางอากาศอย่ากดท่าที่พาตัวเองออกนอกลาน   บอตง่ายยังพลาดได้เหมือนเดิม
function brink(w, me, level, q) {
  if (!me || me.out || !isRound(w) || !(LEVELS[level]?.learn === 1)) return q;
  if (me.st === 'atk' && q.atk && MOVES[me.move].next === 99 && !MOVES[me.move].chain && eyes.rad(w, me.x, me.z) > w.R - 2.6) q.atk = false; // จบชุดแล้วริมขอบ: อย่ากดเผื่อไว้ โดนดีดตอนนั้นจะกลายเป็นเตะพุ่งออกนอกลาน
  if (me.st === 'jump') { KITS[me.item]?.bot?.mend?.({ w, me, q });
    const T = (me.vy + Math.sqrt(Math.max(0, me.vy * me.vy + 48 * Math.max(0, me.y)))) / 24; if (eyes.rad(w, me.x, me.z) < w.R && eyes.rad(w, me.x + me.vx * T, me.z + me.vz * T) > w.R - .3) { q.atk = false; [q.x, q.z] = inland(w, me.x, me.z); q.run = true; } return q; } // โดนดีดหรือโดดไปทางขอบ: เอนกลับ อย่าเตะพุ่งออกไป
  if (!['idle', 'walk', 'run'].includes(me.st) || q.jump) return q;
  const r = eyes.rad(w, me.x, me.z), [hx, hz] = inland(w, me.x, me.z), x = -hx, z = -hz, out = q.x * x + q.z * z, v = me.vx * x + me.vz * z; if (out <= 0 || r + Math.max(0, v) * .2 < w.R - .45) return q;
  q.x -= x * (out + .5); q.z -= z * (out + .5); const l = Math.hypot(q.x, q.z) || 1; q.x /= l; q.z /= l; return q;
}

export const think = (w, id, b, level) => tread(w, w.f[id], brink(w, w.f[id], level, turn(w, w.f[id], b, level, settle(w, w.f[id], b, level, thrift(w, w.f[id], b, LEVELS[level], mind(w, w.f[id], b, LEVELS[level], choose(w, id, b, level)))))));
function choose(w, id, b, level) {
  const q = cool(w, id, b, level, plan(w, id, b, level)), me = w.f[id], k = w.f[b.eye]?.fake || nearest(w, me)?.fake; if (!k || !(q.atk || q.skill) || !LEVELS[level] || busy(me)) return q; const L = LEVELS[level], o = nearest(w, me); if (k.t < L.see || Math.abs(k.y - me.y) > 1.5) return q;
  const x = k.x - me.x, z = k.z - me.z, l = Math.hypot(x, z) || .01; if (l < 2 && l < Math.hypot(o.x - me.x, o.z - me.z) && smart(b, k, L, () => rng(w), w)) { q.atk = q.skill = false; q.x = -x / l * .6 - z / l * .5; q.z = -z / l * .6 + x / l * .5; } return q;
}
function plan(w, id, b, level) {
  const me = w.f[id], o = w.f[b.eye] || nearest(w, me), q = { ...NONE }; if (!o || me.out) return q;
  if (level === 'still') return q;
  // ยิงอยู่แล้วโดนสวน: จำไว้ พักหนึ่งจะยิงเฉพาะตอนไกลพอหรือเขาเสียจังหวะ
  if (me.st === 'atk' && me.move === 'cs') b.fired = w.tick; else if (b.fired > w.tick - 4 && ['hurt', 'air'].includes(me.st)) { b.fired = 0; b.wary = w.tick + 420; }
  if (o.st === 'atk' && o.move === 'bq2' && ['hurt', 'air'].includes(me.st)) b.careful = w.tick + 420; // เพิ่งโดนสวนหนัก: ใช้ท่าหนักน้อยลงพักหนึ่ง
  b.log.push({ st: o.st, move: o.move, t: o.t, seq: o.seq, x: o.x, z: o.z, y: o.y, land: o.landed }); if (b.log.length > 30) b.log.shift();
  const lv = LEVELS[level] || LEVELS.mid, slow = (KITS[me.item]?.bot?.slow || SLOW[me.item])?.[level], L = slow ? { ...lv, see: lv.see + slow } : lv, s = b.log[Math.max(0, b.log.length - 1 - L.see)];
  if (s && minds(w, L)) notice(w, me, b, s); if (s && (L.learn === 1 || !busy(me))) watch(w, b, s, L, o); // ดูอยู่ตลอด แม้ตอนตัวเองล้มหรือกำลังตี
  const dx = o.x - me.x, dz = o.z - me.z, d = Math.hypot(dx, dz) || .01, r = eyes.rad(w, me.x, me.z), R = () => rng(w), nx = dx / d, nz = dz / d, [hx, hz] = inland(w, me.x, me.z), [ux, uz] = isRound(w) ? [me.x, me.z] : [-hx, -hz]; // r = ห่างกลาง (เทียบกับ w.R)  h = ทางกลับเข้าพื้น  u = ทางออก
  const go = (x, z, run) => { q.x = x; q.z = z; q.run = !!run; };

  // ฝึกสวนท่าหนัก: เดินเข้ามาออกสกิลอย่างเดียว
  if (level === 'heavy') { if (busy(me)) return q; if (w.tick > b.until && d < 2.0) { q.skill = true; b.until = w.tick + 95 + Math.floor(R() * 70); } else if (d > 1.7) go(nx * .7, nz * .7); return q; }

  // โดนยิงจากไกล: เลิกแลกระยะ แล้ววิ่งเข้าหา
  if (me.hp < b.hp && d > 2.2 && R() < L.block + .4) b.mad = w.tick + 110; b.hp = me.hp; const mad = w.tick < b.mad;

  if ((me.item === 'glove' || me.item === 'cam') && hang({ w, me, o, q, b, L, s, d, r, nx, nz, hx, hz, ux, uz, R, go })) return q;
  if (me.st === 'air') { if (r > 3) go(hx, hz); return q; }
  if (me.st === 'ledge') { q.jump = me.t > 20; return q; }
  if (b.held > 0 && s.st === 'atk') { const m = MOVES[s.move]; if (m.kind === 'skill' && m.hold === undefined && !m.parry && !m.ult && m.from - s.t - L.see > 10 && R() < L.block * .4) b.held = 0; } // กันค้างอยู่แล้วเห็นว่าเขาง้างสกิล: กันไม่อยู่ รีบเลิกกัน
  if (KITS[o.item]?.bot?.pierce?.({ w, b, L, s, R })) b.held = 0; // ท่าทะลุกันที่ชิ้นนั้นใช้ซ้ำๆ: จำได้แล้วไม่ยืนกัน
  if (b.held === 1 && me.st === 'guard' && !me.ctr && me.t < 70 && b.hab?.use && b.hab.rep > 2) { const m = MOVES[b.hab.mv.at(-1)]; if (m.chain && s.st === 'atk' && d < m.reach + .8) b.held = 8; } // เขายังรัวอยู่ อย่าเพิ่งลดการ์ด
  if (b.held > 0) { b.held--; q.guard = true; if (me.ctr > 10 && !(L.learn === 1 && o.inv > 5 && d < 3) && R() < .4) { const k = R() < .3 ? 'skill' : 'atk'; if (d > swing(me, k) && (L.learn === 1 || R() < L.learn)) { b.held = 0; b.mad = w.tick + 80; q.guard = false; return q; } q[k] = true; b.held = 0; if (L.learn === 1 && d < 3) { go(nx, nz); return q; } } } // กันของที่ยิงมาจากไกลได้: สวนไปก็ไม่ถึง เลิกกันแล้ววิ่งเข้าหาแทน (บอตง่ายยังพลาดบ่อย)
  // ต่อคอมโบเมื่อหมัดโดน
  if (me.st === 'atk') { if (me.move === 'ch' && me.hits.length && R() < L.combo * .3) q.atk = true; if (me.hits.length && !me.blocked && me.t > 6 && R() < L.combo * .3 && !['down', 'rise'].includes(s.st)) q.atk = true; if (me.item === 'glove' && me.move === 'gs') q.skillHeld = o.mark > 0 || b.ball; if (['ss', 'cs', 'cl'].includes(me.move) && b.load) q.skillHeld = true; KITS[me.item]?.bot?.atk?.({ w, me, o, q, b, L, s, d, r, nx, nz, hx, hz, ux, uz, R, go }); return q; }
  if (me.st === 'jump' && KITS[me.item]?.bot?.air?.({ w, me, o, q, b, L, s, d, r, nx, nz, hx, hz, ux, uz, R, go })) return q;
  if (me.st === 'jump' && L.learn === 1 && d < 1.7 && s.y > .3 && me.t > 1 && me.t <= 12 && R() < L.rate * 3) { q.atk = true; return q; } // ลอยอยู่ด้วยกันใกล้ๆ: ชิงตีก่อน
  if (me.st === 'jump') { if (me.t > 12) q[R() < .5 ? 'atk' : 'skill'] = R() < .12; go(nx, nz); return q; }
  if (me.st === 'hurt') for (const by of w.f) KITS[by.item]?.bot?.caught?.({ me, by, q, L, R }); // โดนของใครพาไปอยู่ ดิ้นออกได้ไหม
  if (busy(me)) { KITS[me.item]?.bot?.busy?.({ w, me, o, q, b, L, s, d, r, nx, nz, hx, hz, ux, uz, R, go }); return q; }
  if (rushed(w, b, L)) { const kit = { S: { HZ: 60, MOVES }, w, me, o, q, b, L, s, d, r, nx, nz, hx, hz, ux, uz, R, go, mad, rush: .08 }; if (KITS[o.item]?.bot?.fear?.(kit) || steady(kit)) return q; } // เขารัวเข้ามาไม่ยั้ง: หลบของเฉพาะชิ้นก่อน แล้วใจเย็น
  // กดท่าเดิมซ้ำๆ เป็นจังหวะเดิม: จับทางได้เหมือนคน
  if (habit({ w, me, o, q, b, L, s, d, r, nx, nz, hx, hz, ux, uz, R, go })) return q;
  if (poke({ w, me, o, q, b, L, s, d, nx, nz, R, go })) return q;
  // ของรุ่นใหม่ของคู่ต่อสู้: ไฟล์ของชิ้นนั้นบอกเองว่าคนถูกโจมตีควรหลบยังไง คืน true = ตัดสินใจแล้ว
  const kit = { S: { HZ: 60, MOVES }, w, me, o, q, b, L, s, d, r, nx, nz, hx, hz, ux, uz, R, go, mad, rush: b.careful > w.tick ? .08 : KITS[me.item]?.bot?.rush }; if (mapOf(w).bot?.(kit)) return q; if (KITS[o.item]?.bot?.fear?.(kit)) return q;

  if (wary({ w, me, o, q, b, L, s, d, R, go })) return q;

  // หินกำลังตกใส่: เห็นเงาช้าเท่าคน แล้วเดินออก
  const rock = w.rocks?.find(k => k.t > L.see + 8 && Math.hypot(k.x - me.x, k.z - me.z) < 1.9);
  if (rock) { let ax = me.x - rock.x, az = me.z - rock.z, l = Math.hypot(ax, az); if (l < .2) { ax = hz; az = -hx; l = 1; } go(ax / l, az / l, true); return q; }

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
    if (m.cut && again(b, s)) { b.held = 0; b.plan = ''; } // ทิ้งป้ายซ้ำอีกแล้ว: ท่านี้ไม่มีอะไรให้ปัดหรือกัน อย่ามัวรอ
    else if (m.parry) { b.plan = 'wait'; b.until = w.tick + 16; }
    else if (m.kind === 'light') { if (x < L.block) b.held = 20 + Math.floor(R() * 14); }
    else if (x < L.parry && !(b.hab?.rep >= 2 && m.hold && b.hab.mv.includes(m.hold))) { q.guard = true; q.skill = true; return q; } // คนที่ชอบง้างหลอกแล้วเปลี่ยนท่า ไม่ปัดตาม
    else if (x < L.parry + .35) { b.plan = 'back'; b.until = w.tick + 20; }
  }
  if (b.held > 0) { q.guard = true; return q; }
  if (w.drop && dropBot({ w, me, o, q, b, L, s, d, r, nx, nz, hx, hz, ux, uz, R, go })) return q;

  // ใกล้ขอบ กลับเข้ากลางก่อน
  if (r > w.R - 1.7 && ux * nx + uz * nz < 0 && R() < .8) { const sx = nz * b.strafe, sz = -nx * b.strafe; go(hx * .8 + sx * .6, hz * .8 + sz * .6); if (d < 2 && R() < L.rate) q.atk = true; return q; }
  if (w.storm) { const x = me.x - w.storm.x, z = me.z - w.storm.z, l = Math.hypot(x, z) || .01; if (l < 5) { go(x / l, z / l, l < 3.4); return q; } }
  if (me.ult >= 100 && d < 5 && R() < .03 * L.spice) { q.ult = true; return q; }
  // ลงโทษคนที่กันลมหรือพลาด
  const open = s.st === 'lower' || s.st === 'stun' || (s.st === 'atk' && s.t > (MOVES[s.move].to || MOVES[s.move].parry?.win || 0) + 2);
  if (s.st === 'atk' && MOVES[s.move].cut && again(b, s) && d < 3 && !(o.cut && o.cut.t > 8 && Math.hypot(o.cut.x - me.x, o.cut.z - me.z) < d)) { if (d < MOVES[slotsOf(me).atk].reach + .4) { if (R() < L.rate * 4) q.atk = true; } go(nx, nz, d > 2); return q; } // ป้ายไม่ได้ขวางอยู่: เข้าไปตีตอนเขายังไถลไม่จบ
  if (b.plan === 'wait' && w.tick < b.until) { if (d < 1.6) go(-nx * .6, -nz * .6); return q; }
  if (b.plan === 'back' && w.tick < b.until) { go(-nx, -nz); return q; }
  if (me.item === 'glove' && !live(me)) {
    // ลูกวาร์ป: ปล่อยตอนห่าง แล้วสลับไปหาลูกเมื่อมันเลยหลังคู่ต่อสู้และยังอยู่ในสนาม
    const s = w.shots.find(s => s.by === id && s.move === 'gb');
    if (s) { if (s.t > 14 && eyes.rad(w, s.x, s.z) < w.R - .4 && Math.hypot(s.x - o.x, s.z - o.z) < 1.7 && (s.x - o.x) * s.dx + (s.z - o.z) * s.dz > .4 && R() < .25 * L.spice) { q.skill = true; return q; } }
    else if (d > 3 && d < 7 && !(o.mark > 0) && R() < .022 * L.spice) { b.ball = true; q.skill = q.skillHeld = true; return q; }
    b.ball = false;
  }
  if (o.mark > 140 && o.markBy === id && s.st === 'hurt' && d < 4) { go(nx, nz, true); if (me.st === 'run' && d < 2.8) q.atk = true; return q; } // เพิ่งตีร่างลวงแล้วหน้าติดตรา วิ่งเข้าไปซ้ำ
  if (o.mark > 0 && o.markBy === id && !live(me) && d > 3 && R() < .03 * L.spice) { q.skill = true; q.skillHeld = true; return q; }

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
    else if (!me.film) { if (d > 2.9 && R() < L.rate * 2.5) { q.skill = true; b.load = false; return q; } if (d < 4 && r < w.R - 3.4) { go(-nx, -nz, true); return q; } }
    else if (d > 2.2 && d < 6.4 && R() < L.rate * 1.5 && (!(b.wary > w.tick) || open || d > 4.7)) { q.skill = true; b.load = false; return q; }
  }
  if (me.item === 'amp') {
    if (me.box) { // มือเปล่า: รอให้ลำโพงอยู่คนละฝั่งกับคู่ต่อสู้ แล้วเรียกกลับมาชนหลัง
      const B = me.box, bx = B.x - me.x, bz = B.z - me.z, l = Math.hypot(bx, bz) || 1, a = (dx * bx + dz * bz) / l, side = Math.abs(dx * bz - dz * bx) / l;
      if (B.st === 'set' && B.t > BEAT && a > 0 && a < l && side < .8 && R() < L.rate * 1.6) { q.skill = true; return q; }
    } else if (d < 2.4 && r < w.R - 3 && R() < .07 && !s.st.startsWith('hurt')) { go(-nx, -nz, true); return q; } // สายไกล: ถอยออกมายิง
    else if (d > 2.4 && d < 6.5 && !(s.st === 'run' && d < 4 && b.hab?.rep > 1) && R() < L.rate * .9) { q.skill = true; b.load = d > 3.6 && R() < .3; return q; }
  }
  if (KITS[me.item]?.bot?.think?.({ ...kit, open })) return q;
  const near = KITS[me.item]?.bot?.near ?? (me.item === 'umb' ? 2.3 : 1.7);
  if (d < near) {
    if (open && R() < .5) { q[s.st === 'stun' ? 'skill' : 'atk'] = true; return q; }
    if (R() < L.rate * 1.3) { const x = R(); if (s.st === 'guard' && x < .75) q.skill = true; else if (x < .62) q.atk = true; else if (x < .80) { if (me.item === 'umb' ? eyes.rad(w, o.x + nx * 3.4, o.z + nz * 3.4) > w.R || s.st === 'guard' : open) q.skill = true; else b.held = 18; } else if (x < .9) q.jump = true; else b.held = 24; return q; }
    if (w.tick > b.until) { b.strafe = R() < .5 ? -1 : 1; b.until = w.tick + 30 + R() * 40; b.plan = ''; }
    go((nz * b.strafe - nx * .25) * .6, (-nx * b.strafe - nz * .25) * .6); return q;
  }
  if (w.tick > b.until) { const x = R(); b.plan = (me.item === 'amp' && !me.box) || me.item === 'cam' || KITS[me.item]?.bot?.range ? (x < .72 ? 'range' : 'rush') : x < .45 ? 'walk' : x < .45 + .4 * L.spice ? 'rush' : 'circle'; b.strafe = R() < .5 ? -1 : 1; b.until = w.tick + 35 + R() * 45; }
  if (b.plan === 'range' && d < 5.2) { const k = d < 3.6 && r < w.R - 2.2 ? -.7 : .1; go(nz * b.strafe * .7 + nx * k, -nx * b.strafe * .7 + nz * k); }
  else if (b.plan === 'rush') { go(nx, nz, true); if (me.st === 'run' && d < 3.8 && R() < .12) { q[R() < .55 || r > w.R - 3 ? 'atk' : 'skill'] = true; } else if (me.st === 'run' && d < 3.4 && R() < .02) q.jump = true; }
  else if (b.plan === 'circle' && d < 4.5) go(nz * b.strafe * .7 + nx * .2, -nx * b.strafe * .7 + nz * .2);
  else go(nx * .9, nz * .9);
  if (me.item === 'umb' && d < 3.6 && (eyes.rad(w, o.x + nx * 3.4, o.z + nz * 3.4) > w.R || s.st === 'guard') && !['down', 'rise', 'air'].includes(s.st) && R() < L.rate * 2) q.skill = true; // ลมมีไว้เป่าตกขอบกับเปิดการ์ด
  return q;
}
