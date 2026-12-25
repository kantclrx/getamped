// ของเพี้ยน (ตัวลอง ?try=odd): ชิ้นเดิม แต่มีกติกาแปลกหนึ่งข้อที่เปลี่ยนวิธีเล่น พร้อมข้อเสียในตัว   ที่มาและทางต่อกับเดิมพันอยู่ใน docs/odd.md
// เกมปกติไม่มี f.odd จึงไม่มีบรรทัดไหนในนี้ทำงาน   sim.js ถามไฟล์นี้แค่: KIT(f) (ช่องเสียบเดิมของของทุกชิ้น), bend (ก่อนโดน), turn (คลื่นสุดทาง)
// แรงและเลขของท่ายังมาจากตารางเดิมทุกตัว ไฟล์นี้เปลี่ยนแค่ทิศและเงื่อนไข
import kite, { bolt, launch } from './kits/kite.js';
/* ---------- ร่มดูดข้ามหัว: ลมกลับทาง คนโดนลอยข้ามหัวเราไปตกข้างหลัง ---------- */
export const TOSS = 9.5, PAST = 2.5, DRAG = 3, JAM = 56; // ลอยสูงแค่ไหน / ตอนพลังเต็มตกเลยหลังเรากี่เมตร / ลอยอยู่บนร่มแล้วดูดคนข้างล่างแรงแค่ไหน / ดูดโดนแล้วร่มพลิกค้าง ขยับช้าไปกี่ tick
const umb = {
  name: 'ร่มดูดข้ามหัว', say: 'ลมกลับทาง ดูดเขาข้ามหัวเราไปตกข้างหลัง', bad: 'บนพื้นเขาตกมายืนได้เลย ส่วนเราร่มพลิกค้าง', use: 'หันหลังให้ขอบไว้ เขาจะลอยออกไปเอง', foe: 'ลมดูด! อย่ายืนตรงหน้าร่ม',
  tick(S, w, f) {
    const o = w.f[f.toss]; if (o && o.st === 'down' && o.hp > 0) { o.vx = o.vz = 0; o.face = S.dirTo(o, f); S.set(o, 'idle'); } if (o && o.st !== 'air') f.toss = -1; else if (o) o.bounce = 1; // ลอยข้ามมาแล้วยืนได้ ไม่ล้ม
    if (f.st !== 'atk' || !S.MOVES[f.move].wind) f.jam = 0; else if (f.jam > 0 && f.t > S.MOVES[f.move].to + 4) { f.jam--; f.t--; }
  },
  bend(S, w, f, o, m) {
    if (f.move === 'uf') return { ...m, push: -DRAG }; if (!m.wind) return null;
    f.jam = JAM; f.toss = o.id; const T = TOSS / (S.GRAV / 2), d = S.hyp(o.x - f.x, o.z - f.z); return { ...m, up: TOSS, push: -(d + PAST) / T * 2, react: 'blast' }; // 2 = ตอนพลังเต็มแรงผลักโดนหารครึ่ง (pace.js) ยิ่งเจ็บยิ่งไปไกลเหมือนลมเดิม
  },
};
/* ---------- ลำโพงสะท้อน: คลื่นไปสุดทางแล้วย้อนกลับมาหาเรา ฟาดส่งคืนได้ ไม่ฟาดก็โดนเอง ---------- */
export const RALLY = 1.12, TOP = 1.6; // ฟาดคืนแต่ละครั้งเร็วขึ้นกี่เท่า / เร็วสุด
const amp = {
  name: 'ลำโพงสะท้อน', say: 'คลื่นสุดทางแล้วย้อนกลับมา ฟาดส่งคืนได้', bad: 'ไม่ฟาดไม่หลบ โดนเสียงตัวเอง', use: 'คลื่นย้อนกลับมา กดตีฟาดคืนได้', foe: 'คลื่นย้อนกลับมาได้ ดูข้างหลังด้วย',
  tick(S, w, f) {
    w.shots = w.shots.filter(s => {
      if (s.by !== f.id || !s.echo) return true; const M = S.MOVES[s.move], r = M.shot.r + .25, dx = f.x - s.x, dz = f.z - s.z, d = S.hyp(dx, dz), a = S.wrap(S.Math.atan2(-dx, -dz) - f.face), front = S.Math.abs(a) < 1.75, m = f.st === 'atk' && S.MOVES[f.move];
      if (m && m.reach && !f.landed && f.t >= m.from - 3 && f.t <= m.to + 1 && front && d < m.reach + .9) { // ฟาดทัน: ส่งคืนไปหาเขา
        const o = S.nearest(w, f), to = o && !o.out ? S.dirTo(f, o) : f.face; Object.assign(s, { echo: 0, t: 0, hits: [], n: ++w.shotN, k: S.Math.min(TOP, s.k * RALLY), dx: S.Math.sin(to), dz: S.Math.cos(to) }); f.stop = S.Math.max(f.stop, 4); S.emit(w, 'odd.rally', { id: f.id, x: s.x, z: s.z, dx: s.dx, dz: s.dz }); return true;
      }
      if (d > r + .2 || f.y > M.shot.over || S.safe(f)) return true;
      if (front && (f.st === 'guard' && f.t >= 2 && M.kind === 'light' || m && m.parry && f.t <= m.parry.win)) { if (m) S.set(f, 'idle'); f.stop = 4; S.emit(w, 'block', { x: s.x, y: 1, z: s.z, dx: s.dx, dz: s.dz, id: -1, to: f.id, move: s.move }); return false; }
      S.cost(w, f, M.shot.pierce ? 12 : 7); f.landed = false; f.vx = s.dx * 4; f.vz = s.dz * 4; f.y = 0; f.vy = 0; S.set(f, 'hurt'); f.stun = 30; f.react = 'spin'; f.stop = 5; S.emit(w, 'odd.self', { id: f.id, x: f.x, z: f.z, dx: s.dx, dz: s.dz }); return false;
    });
  },
};
// คลื่นหมดระยะหรือเลยขอบ: ย้อนกลับครั้งเดียว วิ่งไปตรงที่เจ้าของยืนอยู่ตอนนั้น ไม่เลี้ยวตาม   คืนจริง = ยังไม่ดับ
export function turn(S, w, s) {
  const f = w.f[s.by]; if (!f.odd || f.item !== 'amp' || f.out) return false; if (s.echo) return s.t < 6;
  const dx = f.x - s.x, dz = f.z - s.z, d = S.hyp(dx, dz) || 1; Object.assign(s, { echo: 1, t: 0, hits: [], dx: dx / d, dz: dz / d }); S.emit(w, 'odd.echo', { id: f.id, x: s.x, z: s.z, dx: s.dx, dz: s.dz }); return true;
}
/* ---------- ว่าวติดคน: เงาว่าวเกาะคนที่โดนตีล่าสุด ครบเวลาแล้วฟ้าผ่าเอง ---------- */
export const CYCLE = 210, LOCK = 42, RIPE = 48, LEFT = 74, TAG = 95; // ผ่าทุกกี่ tick / หยุดนิ่งเตือนก่อนผ่ากี่ tick / กดสกิลใน tick ท้ายเท่านี้ผ่าใหญ่ (เผื่อก่อนวงหยุดนิดเดียว รวมจังหวะเขาเพิ่งลุก) / เพิ่งเปลี่ยนคนแล้วอย่างน้อยต้องเหลือเท่านี้ จะได้หนีทัน / เราตีโดนเขาแล้วเหลือเท่านี้ ตีซ้ำก็เริ่มใหม่ที่ตรงนี้
const strike = (S, w, f, x, z, m) => { bolt(S, w, f, m, x, z, false); if (S.hyp(f.x - x, f.z - z) < m.r && !S.safe(f) && f.y < .5) { S.cost(w, f, 4); f.landed = false; f.vx = f.vz = 0; S.set(f, 'hurt'); f.stun = 12; f.react = 'spin'; f.stop = 5; S.emit(w, 'kite.self', { id: f.id, x: f.x, z: f.z }); } }; // เจ้าของชินกับไฟ ชาสั้นกว่าว่าวปกติ
export const holder = (w, f) => w.f[f.k.by ?? -1] || f; // by = -1 คือเจ้าของว่าวเอง
export const ripe = k => k.ct >= CYCLE - RIPE, late = k => k.ct >= CYCLE - LOCK, hold = (f, k) => f.st === 'atk' && ['kite_r', 'kite_k', 'kite_s'].includes(f.move) || f.st === 'atk' && f.move === 'kite_zap'; // กดสกิลปุ๊บเงาหยุดตรงนั้นเลย เขามีเวลาเต็มที่จะเดินออก
function pass(S, w, f, by) { const k = f.k; k.go = 1; if ((k.by ?? -1) === by) { if (by >= 0) k.ct = S.Math.min(k.ct, CYCLE - TAG); return; } /* ตีซ้ำคนเดิม = นับใหม่ รัวไม่ช่วย ต้องแตะแล้วถอย */ k.by = by; k.ct = by < 0 ? S.Math.min(k.ct, CYCLE - LEFT) : S.Math.max(k.ct, CYCLE - TAG); S.emit(w, 'odd.pass', { id: f.id, to: by < 0 ? f.id : by }); }
const okite = {
  ...kite, name: 'ว่าวติดคน', say: 'เงาว่าวเกาะคนที่โดนตีล่าสุด แล้วผ่าเอง', bad: 'เริ่มยกเงาอยู่บนหัวเรา และลากเองไม่ได้', use: 'ตีเขาหนึ่งที เงาจะย้ายไปหาเขา', use2: 'วงหยุดแล้วกดสกิล ผ่าแรงขึ้น', foe: 'เงาอยู่บนหัวใคร ฟ้าผ่าคนนั้น',
  state: () => ({ ...kite.state(), by: -1, ct: 0, d: -1, go: 0 }), // go = มีใครโดนตีแล้ว เริ่มนับ  by = เงาอยู่กับใคร  ct = นับไปผ่า  d = ยอดที่เราตีได้ ใช้ดูว่าเพิ่งตีโดนใคร
  hold: () => false,
  act(S, w, f, q, m, u) {
    if (f.move !== 'kite_zap') return kite.act(S, w, f, q, m, u); const k = f.k; if (k.st !== 'up') { if (f.t < m.from) { S.set(f, 'idle'); return true; } return; }
    if (f.t === m.from) { const big = ripe(k); k.ct = 0; strike(S, w, f, k.x, k.z, S.MOVES[big ? 'kite_big' : 'kite_zap']); if (f.st !== 'atk') return true; } // กดเร่งได้ทุกเมื่อ แต่ถ้ากดตอนวงหยุดแล้วจะผ่าใหญ่
  },
  tick(S, w, f) {
    const k = f.k; if (k.by === undefined) Object.assign(k, { by: -1, ct: 0, d: -1, go: 0 });
    if (k.d >= 0 && f.dealt > k.d) { const o = S.foes(w, f).filter(o => o.stop > 0 || o.combo > 0).sort((a, b) => S.hyp(a.x - f.x, a.z - f.z) - S.hyp(b.x - f.x, b.z - f.z))[0]; if (o) pass(S, w, f, o.id); } k.d = f.dealt; // ใครโดนเราตี เงาไปหาคนนั้น
    if (w.f[k.by]?.out) pass(S, w, f, -1);
    if (k.st === 'hand' && w.phase === 'fight') launch(S, w, f, .3);
    if (k.st !== 'up') return kite.tick(S, w, f); const o = holder(w, f), [ux, uz] = S.inside(w, o.x, o.z, .1);
    if (!hold(f, k) && !late(k)) { const e = k.t < 20 ? .1 : .22; k.x += (ux - k.x) * e; k.z += (uz - k.z) * e; } k.vx = k.vz = 0;
    if (w.phase === 'fight' && k.go && !(f.st === 'atk' && f.move === 'kite_zap') && !(k.ct === CYCLE - LOCK - 1 && (S.safe(o) || o.st === 'air' || S.hyp(ux - k.x, uz - k.z) > .6)) && (k.ct += o === f && !late(k) ? w.tick % 2 : 1) >= CYCLE) { k.ct = 0; strike(S, w, f, k.x, k.z, S.MOVES.kite_zap); } // ผ่าเอง = เล็ก คนที่รัวตีอย่างเดียวได้แค่นี้   เขาล้มหรือลอยอยู่ รอให้ลุกก่อน
    // อัลติ: ผ่าไล่คนที่ถือเงาอยู่ ถ้าโดนตีคืนมันจะหันมาไล่เรา
    k.t++; if (k.n > 0 && ++k.ut % 30 === 0) { k.n--; if (o !== f || !['hurt', 'air', 'down', 'rise'].includes(f.st)) { const l = k.n % 2 ? .5 : 0, [x, z] = S.inside(w, o.x + o.vx * l, o.z + o.vz * l, .3); k.m.push([x, z, 0]); S.emit(w, 'kite.mark', { id: f.id, x, z }); } }
    for (const p of k.m) if (++p[2] === 32) bolt(S, w, f, S.MOVES.kite_ub, p[0], p[1]); if (k.m.length) k.m = k.m.filter(p => p[2] < 32);
  },
  hurt(S, w, f, by, m, r) { kite.hurt(S, w, f, by, m, r); if (by !== f) pass(S, w, f, -1); },
};
export const ODDS = { umb, amp, kite: okite };
// w.odd = ที่นั่งไหนถือของเพี้ยน   เรียกทุกครั้งที่ขึ้นยก   ของที่ยังไม่มีแบบเพี้ยนไม่เปลี่ยนอะไร
export function wear(w) { w.f.forEach((f, i) => { f.odd = w.odd[i] && ODDS[f.item] ? 1 : 0; if (f.odd && ODDS[f.item].state) f.k = ODDS[f.item].state(); }); }
