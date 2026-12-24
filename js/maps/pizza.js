// พิซซ่ายักษ์: อยู่คนเดียวบนชิ้นไหนนานพอ มือยักษ์ดึงชิ้นนั้นไปกินพร้อมคนที่ยืนอยู่   กลางชีสไม่มีวันโดนกิน
// ไฟล์กติกา: ห้ามใช้ Math ของเบราว์เซอร์ ใช้ S.Math   ภาพอยู่ใน pizza.view.js
export const SLICES = 8, BIG = 12, MID = 2.4, FREE = 8 * 60, PULL = 84, GRIP = 24, FAR = 4.2, PAL = 2.6; // กี่ชิ้น / รัศมี / กลางชีส / เวลาวิ่งหาเพื่อนตอนเริ่ม / มือดึงนานแค่ไหน / จับแน่นก่อนดึงกี่ tick / ดึงออกไปไกลแค่ไหน / ใกล้กันแค่นี้นับว่ามีเพื่อน แม้อยู่คนละชิ้น
export const CLOSE = [53 * 60, 1600], EARLY = [18 * 60, 30 * 60, 42 * 60], EACH = CLOSE[1] / (SLICES - EARLY.length), BACK = 240; // ยักษ์หิวเป็นพักๆ หยิบชิ้นที่คนน้อยสุด (มักว่าง) ตอนวิที่ 18 30 42 แล้วถี่ขึ้นตั้งแต่ 53 จนเหลือแต่กลางราวๆ 75   ห้องซ้อม: ชิ้นใหม่มาแทนหลังกี่ tick
export const KNOB = { mode: 'self', chase: true }; // self = นับที่ตัวคน ย้ายชิ้นไม่ช่วย   slice = นับที่ชิ้น ออกแล้วนับใหม่   off = ไม่นับ   chase = กำลังวิ่งเข้าหาคนใกล้สุดแล้วหยุดนับ คนไล่จึงไม่โดนแทนคนหนี
export const need = time => time > 40 * 60 ? 120 : 240; // อยู่คนเดียวได้กี่ tick
export const turn = k => EARLY[k] ?? CLOSE[0] + (k - EARLY.length) * EACH; // หยิบครั้งที่ k ตอน tick ไหน
export const gone = s => s.up > PULL;
export const pulled = up => { const u = (up - GRIP) / (PULL - GRIP); return u <= 0 ? 0 : FAR * u * u; }; // ชิ้นที่โดนดึงเลื่อนออกไปกี่เมตรแล้ว
// อยู่บนชิ้นไหน   -1 = กลางชีสหรือนอกแผ่น
export const sliceAt = (M, x, z) => { const r = M.sqrt(x * x + z * z); return r <= MID || r > BIG + 1 ? -1 : M.floor((M.atan2(x, z) + 2 * M.PI) % (2 * M.PI) / (2 * M.PI / SLICES)) % SLICES; };
const int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;

export const pizza = ({ disc, wedge, cut, M }) => {
  const HALF = M.PI / SLICES, mid = i => (i + .5) * 2 * HALF;
  // รูของชิ้นที่หายไป: ถ้าชิ้นข้างๆ หายด้วย รูกินเลยเข้าไปในรูข้างๆ ไม่อย่างนั้นรอยต่อระหว่างสองรูจะเหลือเป็นเส้นพื้นบางๆ ให้เกาะ
  const hole = (s, i) => { const l = s[(i + SLICES - 1) % SLICES].up ? HALF * .9 : 0, r = s[(i + 1) % SLICES].up ? HALF * .9 : 0; return { ...cut(wedge(0, 0, BIG * 4, mid(i) + (r - l) / 2, HALF + (l + r) / 2)), ...(s[i].up ? {} : { m: 0 }) }; };
  return {
    name: 'พิซซ่ายักษ์', seats: [3, 8], open: 1, gifts: 1, close: CLOSE, say: 'อยู่คนเดียวนาน มือยักษ์จะหยิบชิ้นนั้นไปกิน วิ่งเข้าหาคนอื่นไว้', key: () => JSON.stringify([3, KNOB, FREE, PULL, GRIP, FAR, EACH, EARLY, String(tick), String(closest), PAL, String(need), String(pulled)]),
    // เลขตัวแรกใน key: เพิ่มเมื่อกติกาขอบหรือการตกของฉากที่ไม่กลมใน sim.js / maps.js เปลี่ยน
    R: () => BIG,
    land: q => [disc(0, 0, BIG), ...q.mem.s.map((s, i) => hole(q.mem.s, i)),
      ...q.mem.s.map((s, i) => { const a = mid(i), d = pulled(s.up), p = wedge(M.sin(a) * d, M.cos(a) * d, BIG, a, HALF, { hot: s.up ? .9 : s.t * .34 }); return s.up > PULL || !s.up && !s.t ? { ...p, m: 0 } : p; }), disc(0, 0, MID, { tone: 3 })],
    spawn: (i, n) => { const a = mid(M.floor(i * SLICES / n) % SLICES); return [M.sin(a) * 5.4, M.cos(a) * 5.4]; },
    start: q => ({ s: Array.from({ length: SLICES }, () => ({ t: 0, up: 0 })), p: Array.from({ length: q.n }, (_, by) => ({ by, t: 0, on: -1 })), next: 0 }),
    fits: m => Array.isArray(m.s) && m.s.length === SLICES && m.s.every(s => s && Number.isFinite(s.t) && s.t >= 0 && s.t <= 1 && int(s.up, 0, PULL + BACK + 1)) && Array.isArray(m.p) && m.p.length >= 2 && m.p.length <= 8 && m.p.every((p, i) => p && int(p.by, 0, m.p.length - 1) && int(p.t, 0, 999) && int(p.on, -1, SLICES - 1) && m.p.findIndex(q => q && q.by === p.by) === i) && int(m.next, 0, SLICES * 2),
    tick,
    // ชิ้นที่มือกำลังดึงอยู่: ของตกไม่เปิดรอยแยกตรงนั้น ที่เปิดไว้แล้วก็ย้ายหนี
    hot(w, x, z) { const i = sliceAt(M, x, z); return i >= 0 && w.mem.s[i].up > 0; },
    // บอต: เหงาเกินครึ่งก็เลิกยืนไกล วิ่งไปหาคนใกล้สุด   ศัตรูเหงาใกล้ครบแล้ว บอตเก่งปล่อยให้มือยักษ์จัดการ
    bot({ w, me, o, b, L, d, nx, nz, R, go }) {
      const m = w.mem, at = sliceAt(Math, me.x, me.z), mine = m.p.find(p => p.by === me.id), his = m.p.find(p => p.by === o.id); if (KNOB.mode === 'off' || at < 0 || m.s[at].up || w.practice) return false;
      if (mine.t / need(w.time) > .45 + me.id % 3 * .1 && d > 2.6) { go(nx, nz, true); return true; }
      if (his.on !== at && his.t / need(w.time) > .6 && mine.t < 40 && d > 2.4 && d < 7 && L.block > .5 && !m.s[his.on < 0 ? at : his.on].up) { if (b.shun !== his.on) { b.shun = his.on; b.shunning = R() < L.block; } if (b.shunning) { go(-nx, -nz, d < 4); return true; } } else if (his.t < 20) b.shun = -9;
      return false;
    },
    taste(w, me, o) { const m = w.mem, a = sliceAt(Math, me.x, me.z), i = sliceAt(Math, o.x, o.z); return (i >= 0 && m.s[i].up ? 4 : 0) - (i === a ? .8 : 0); },
  };
};
// คนใกล้สุด: [ห่างกี่เมตร, เรากำลังเข้าหาเขาเมตรต่อวินาทีเท่าไร]
const closest = (S, w, f) => { let d = 1e9, v = 0; for (const o of w.f) if (o !== f && !o.out && o.st !== 'fall') { const x = o.x - f.x, z = o.z - f.z, l = S.hyp(x, z); if (l < d) { d = l; v = l > .01 ? (x * f.vx + z * f.vz) / l : 0; } } return [d, v]; };
function tick(S, w, m) {
  const M = S.Math, N = need(w.time), on = w.f.map(f => f.out || f.st === 'fall' ? -1 : sliceAt(M, f.x, f.z)), heads = Array(SLICES).fill(0); for (const i of on) if (i >= 0) heads[i]++;
  // นับคนเดียว: ใครอยู่กับเพื่อน (ชิ้นเดียวกัน หรือใกล้กันข้ามรอยตัด) หรือยืนกลางชีส ความเหงาหายเร็วกว่าตอนมาสี่เท่า
  const p = m.p.map(c => { const i = on[c.by], [d, v] = closest(S, w, w.f[c.by]), alone = (d > PAL || !KNOB.chase) && i >= 0 && heads[i] === 1 && !m.s[i].up && w.time > FREE && KNOB.mode !== 'off'; const keep = KNOB.mode === 'self' || c.on === i ? c.t : 0; return { by: c.by, on: i, t: w.f[c.by]?.out ? 0 : alone ? M.min(N, keep + (KNOB.chase && v > 1.5 ? 0 : 1)) : KNOB.mode === 'self' ? M.max(0, keep - 4) : 0 }; });
  // มือมีข้างเดียว: ดึงทีละชิ้น คนที่เหงานานสุดก่อน สองคนสุดท้ายจึงไม่โดนกินพร้อมกัน
  const busy = m.s.some(c => c.up && c.up <= PULL), lonely = p.filter(c => c.on >= 0 && c.t > 0 && heads[c.on] === 1), first = lonely.reduce((a, c) => c.t >= N && (!a || c.t > a.t) ? c : a, null); let next = m.next, take = !busy && first ? first.on : -1;
  const s = m.s.map((c, i) => c.up ? { t: 0, up: c.up <= PULL ? c.up + 1 : !w.practice ? c.up : c.up > PULL + BACK ? 0 : c.up + 1 } : { t: M.min(1, (lonely.find(q => q.on === i)?.t || 0) / N), up: 0 });
  // ยักษ์หิว: หยิบชิ้นที่คนน้อยสุด
  if (!busy && take < 0 && !w.practice && next < SLICES && w.time >= turn(next)) { next++; s.forEach((c, i) => { if (!c.up && (take < 0 || heads[i] < heads[take])) take = i; }); }
  if (take >= 0) { s[take] = { t: 1, up: 1 }; for (const c of p) if (c.on === take) c.t = 0; }
  s.forEach((c, i) => { if (c.up === 1) S.emit(w, 'slice', { n: i }); if (c.up === PULL + 1 && m.s[i].up === PULL) S.emit(w, 'gulp', { n: i, k: heads[i] }); });
  return { s, p, next };
}
