// พิซซ่ายักษ์: อยู่คนเดียวบนชิ้นไหนนานพอ มือยักษ์ดึงชิ้นนั้นไปกินพร้อมคนที่ยืนอยู่   กลางชีสไม่มีวันโดนกิน
// ไฟล์กติกา: ห้ามใช้ Math ของเบราว์เซอร์ ใช้ S.Math   ภาพอยู่ใน pizza.view.js
export const SLICES = 8, BIG = 12, MID = 2.4, FREE = 8 * 60, PULL = 84, GRIP = 24, FAR = 4.2; // กี่ชิ้น / รัศมี / กลางชีส / เวลาวิ่งหาเพื่อนตอนเริ่ม / มือดึงนานแค่ไหน / จับแน่นก่อนดึงกี่ tick / ดึงออกไปไกลแค่ไหน
export const CLOSE = [40 * 60, 20 * 60], EACH = CLOSE[1] / SLICES, BACK = 240; // หลัง 40 วิ ชิ้นที่คนน้อยสุดโดนหยิบทุก 2.5 วิ   ห้องซ้อม: ชิ้นใหม่มาแทนหลังกี่ tick
export const KNOB = { mode: 'self' }; // self = นับที่ตัวคน ย้ายชิ้นไม่ช่วย   slice = นับที่ชิ้น ออกแล้วนับใหม่   off = ไม่นับ
export const need = time => time > 30 * 60 ? 120 : 240; // อยู่คนเดียวได้กี่ tick
export const gone = s => s.up > PULL;
export const pulled = up => { const u = (up - GRIP) / (PULL - GRIP); return u <= 0 ? 0 : FAR * u * u; }; // ชิ้นที่โดนดึงเลื่อนออกไปกี่เมตรแล้ว
// อยู่บนชิ้นไหน   -1 = กลางชีสหรือนอกแผ่น
export const sliceAt = (M, x, z) => { const r = M.sqrt(x * x + z * z); return r <= MID || r > BIG + 1 ? -1 : M.floor((M.atan2(x, z) + 2 * M.PI) % (2 * M.PI) / (2 * M.PI / SLICES)) % SLICES; };
const int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;

export const pizza = ({ disc, wedge, cut, M }) => {
  const HALF = M.PI / SLICES, mid = i => (i + .5) * 2 * HALF;
  return {
    name: 'พิซซ่ายักษ์', seats: [3, 8], close: CLOSE, say: 'อย่าอยู่ชิ้นไหนคนเดียว มือยักษ์จะหยิบไปกิน', key: () => JSON.stringify([KNOB, FREE, PULL, GRIP, FAR, EACH, String(tick), String(need), String(pulled)]),
    R: () => BIG,
    land: q => [disc(0, 0, BIG), ...q.mem.s.map((s, i) => ({ ...cut(wedge(0, 0, BIG + 1, mid(i), HALF)), ...(s.up ? {} : { m: 0 }) })),
      ...q.mem.s.map((s, i) => { const a = mid(i), d = pulled(s.up), p = wedge(M.sin(a) * d, M.cos(a) * d, BIG, a, HALF, { hot: s.up ? .9 : s.t * .34 }); return s.up > PULL || !s.up && !s.t ? { ...p, m: 0 } : p; }), disc(0, 0, MID, { tone: 3 })],
    spawn: (i, n) => { const a = mid(M.floor(i * SLICES / n) % SLICES); return [M.sin(a) * 5.4, M.cos(a) * 5.4]; },
    start: q => ({ s: Array.from({ length: SLICES }, () => ({ t: 0, up: 0 })), p: Array.from({ length: q.n }, (_, by) => ({ by, t: 0, on: -1 })), next: 0 }),
    fits: m => Array.isArray(m.s) && m.s.length === SLICES && m.s.every(s => s && Number.isFinite(s.t) && s.t >= 0 && s.t <= 1 && int(s.up, 0, PULL + BACK + 1)) && Array.isArray(m.p) && m.p.length >= 2 && m.p.length <= 8 && m.p.every((p, i) => p && int(p.by, 0, m.p.length - 1) && int(p.t, 0, 999) && int(p.on, -1, SLICES - 1) && m.p.findIndex(q => q && q.by === p.by) === i) && int(m.next, 0, SLICES * 2),
    tick,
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
function tick(S, w, m) {
  const M = S.Math, N = need(w.time), on = w.f.map(f => f.out || f.st === 'fall' ? -1 : sliceAt(M, f.x, f.z)), heads = Array(SLICES).fill(0); for (const i of on) if (i >= 0) heads[i]++;
  // นับคนเดียว: ใครอยู่กับเพื่อนหรือยืนกลางชีส ความเหงาหายเร็วกว่าตอนมาสี่เท่า
  const p = m.p.map(c => { const i = on[c.by], alone = i >= 0 && heads[i] === 1 && !m.s[i].up && w.time > FREE && KNOB.mode !== 'off'; const keep = KNOB.mode === 'self' || c.on === i ? c.t : 0; return { by: c.by, on: i, t: w.f[c.by]?.out ? 0 : alone ? M.min(N, keep + 1) : KNOB.mode === 'self' ? M.max(0, keep - 4) : 0 }; });
  // มือมีข้างเดียว: ดึงทีละชิ้น คนที่เหงานานสุดก่อน สองคนสุดท้ายจึงไม่โดนกินพร้อมกัน
  const busy = m.s.some(c => c.up && c.up <= PULL), lonely = p.filter(c => c.on >= 0 && c.t > 0 && heads[c.on] === 1), first = lonely.reduce((a, c) => c.t >= N && (!a || c.t > a.t) ? c : a, null); let next = m.next, take = !busy && first ? first.on : -1;
  const s = m.s.map((c, i) => c.up ? { t: 0, up: c.up <= PULL ? c.up + 1 : !w.practice ? c.up : c.up > PULL + BACK ? 0 : c.up + 1 } : { t: M.min(1, (lonely.find(q => q.on === i)?.t || 0) / N), up: 0 });
  // ช่วงท้าย: หยิบชิ้นที่คนน้อยสุด
  if (!busy && take < 0 && !w.practice && next < SLICES && w.time >= CLOSE[0] + next * EACH) { next++; s.forEach((c, i) => { if (!c.up && (take < 0 || heads[i] < heads[take])) take = i; }); }
  if (take >= 0) { s[take] = { t: 1, up: 1 }; for (const c of p) if (c.on === take) c.t = 0; }
  s.forEach((c, i) => { if (c.up === 1) S.emit(w, 'slice', { n: i }); if (c.up === PULL + 1 && m.s[i].up === PULL) S.emit(w, 'gulp', { n: i, k: heads[i] }); });
  return { s, p, next };
}
