// ฉากแมวยักษ์กับจุดแดง: ใครถือจุดแดงโดนแมวตบ ตีโดนใครจุดย้ายไปเขา   ไฟล์นี้มีแต่กติกา ภาพอยู่ใน cat.view.js
// สองข้อที่กันคนวิ่งหนีอย่างเดียว: แมวตบไม่โดนคนถือ วงใหญ่ขึ้นเรื่อยๆ จนกว่าจะโดน (คนอื่นโดนแทนไม่นับ)   จุดที่ไม่มีเจ้าของ (เริ่มยก คนถือโดนตบ หรือตกรอบ) วิ่งไปหาคนที่อยู่ไกลจากมันที่สุด
// ความจำของฉาก: dots = จุดแดงหนึ่งจุด (หกคนขึ้นไปสองจุด)   by = ใครถือ (-1 = วางอยู่บนพื้น)   x z = จุดอยู่ไหน   t = ผ่านมากี่ tick ในรอบนี้   len = รอบนี้ยาวเท่าไร   k = อีกกี่ tick ถึงส่งต่อได้   n = คนถือรอดมากี่ครั้งติดกัน   f = จุดไม่มีเจ้าของมากี่ tick
import { bot, taste } from './cat.bot.js';
import { DMath as Math_ } from '../dmath.js';
export const CAT = {
  R: 8.6, close: [35 * 60, 30 * 60], shrink: .6, // เท่าลานปกติทุกจำนวนคน (ลองกว้าง 10 ตอนหกคนแล้ว คนวิ่งหนีอย่างเดียวชนะเกินครึ่ง)
  pace: [[42 * 60, 240], [24 * 60, 360], [0, 480]],    // วินาทีที่เท่านี้ขึ้นไป รอบยาวเท่าไร
  wig: 60, aim: 33,                                     // ส่ายก้น (ยังส่งต่อได้) แล้วจุดหยุดนิ่ง อุ้งเท้าอยู่กลางอากาศ
  r: 2.2, mad: 1.1, big: 5, over: 1.6, dmg: 12, few: 4, touch: 3, keep: 30, fast: .1, lone: 50,
};
const TOUCH = ['hit', 'dropbong', 'dropboing', 'dropburst', 'dropcover'], WARN = 1.3; // ตีโดนคนในระฆังหรือคนพองลมก็นับ ไม่งั้นใส่ของแล้วไม่มีวันได้จุด   WARN = วงเตือนของของตก บวกที่คนถือขยับได้ในหนึ่ง tick
const ON = ['by', 'x', 'z', 't', 'len', 'k', 'n', 'f'], isNum = v => typeof v === 'number' && Number.isFinite(v) && v > -1e4 && v < 1e4, paceAt = time => CAT.pace.find(p => time >= p[0])[1];
const crowdOf = n => n > 5 ? 2 : 1, FLAT = ['down', 'rise'], GONE = ['fall', 'ledge', 'climb', 'spawn'];
// ช่วงของรอบ: 0 = ส่งต่อกันได้  1 = แมวส่ายก้น ยังส่งต่อได้  2 = จุดหยุดนิ่ง
export const phaseOf = d => d.t >= d.len - CAT.aim ? 2 : d.t >= d.len - CAT.aim - CAT.wig ? 1 : 0;
// วงตบกว้างเท่าไร: ใหญ่ขึ้นทุกครั้งที่คนถือรอด แต่ไม่เกินสองในสามของสนามตอนนั้น
export const reach = (d, R) => Math_.min(CAT.r + CAT.mad * d.n, CAT.big, Math_.max(CAT.r, R * .66));
export const dotOf = (w, id) => w.mem?.dots?.find(d => d.by === id) || null;

export const cat = {
  name: 'แมวยักษ์กับจุดแดง', seats: [2, 8], open: 1, round: 1, say: 'ถือจุดแดง = โดนแมวตบ ตีเขาให้จุดไปอยู่ที่เขา', close: CAT.close, key: () => JSON.stringify(CAT) + cat.tick + cat.start + paceAt + phaseOf + reach + crowdOf + FLAT + GONE + TOUCH + WARN + cat.hot,
  R: q => CAT.R * (1 - CAT.shrink * q.u),
  start: q => ({ dots: Array.from({ length: crowdOf(q.n) }, (_, i) => ({ by: -1, x: i ? 1.5 : crowdOf(q.n) > 1 ? -1.5 : 0, z: 0, t: i * -240, len: 480, k: 0, n: 0, f: 0 })) }),
  fits: m => Array.isArray(m.dots) && m.dots.length > 0 && m.dots.length < 3 && m.dots.every(d => !!d && typeof d === 'object' && ON.every(k => isNum(d[k])) && Number.isInteger(d.by) && d.by >= -1 && d.by < 8 && d.len >= 200 && d.len <= 480 && d.n >= 0 && d.f >= 0),
  bot, taste,
  hot: (w, x, z) => w.mem.dots.some(d => d.t >= d.len - CAT.aim - CAT.wig - 1 && Math_.hypot(x - d.x, z - d.z) < reach(d, w.R) + WARN), // ตั้งแต่ส่ายก้นจนตบ
  tick(S, w, m) {
    const hits = w.events.filter(e => TOUCH.includes(e.type) && e.id >= 0 && e.id !== e.to && e.to >= 0), dots = m.dots.map(d => ({ ...d })), taken = id => dots.some(d => d.by === id);
    if (dots[1]?.t === 0 && w.f.filter(f => !f.out).length <= CAT.few) { S.emit(w, 'cat.drop', { n: 1 }); dots.pop(); } // เหลือไม่กี่คน เหลือจุดเดียว ไม่งั้นสองคนสุดท้ายถือคนละจุด ส่งกันไม่ได้
    dots.forEach((d, i) => {
      if (d.by >= 0 && (!w.f[d.by] || w.f[d.by].out)) { d.by = -1; d.x = d.z = d.f = 0; S.emit(w, 'cat.drop', { n: i }); } // คนถือตกรอบ จุดกลับไปกลางสนาม
      d.t++; if (d.k > 0) d.k--; const ph = phaseOf(d);
      if (ph < 2) {
        // ท่าเดียวโดนหลายคน: คนใกล้สุดได้ไป   ยังไม่มีใครถือแล้วแลกหมัดกันพอดี: ยังไม่มีใครได้
        let to = -1; if (d.by < 0) { const got = [...new Set(hits.map(e => e.to))].filter(id => !w.f[id].out && !taken(id)); if (got.length === 1) to = got[0]; }
        else if (!d.k) { const f = w.f[d.by]; let best = CAT.touch; for (const e of hits) if (e.id === d.by && !w.f[e.to].out && !taken(e.to)) { const o = w.f[e.to], l = S.hyp(o.x - f.x, o.z - f.z); if (l < best) { best = l; to = e.to; } } }
        if (d.by < 0 && to < 0 && ++d.f > CAT.lone) { let far = -1; for (let j = 0; j < w.f.length; j++) { const f = w.f[(j + w.round + i) % w.f.length]; if (f.out || taken(f.id) || GONE.includes(f.st)) continue; const l = S.hyp(f.x - d.x, f.z - d.z); if (l > far + .05) { far = l; to = f.id; } } } // ไม่มีเจ้าของนานไป   ไกลเท่ากันพอดี: สลับกันทุกยก
        if (to >= 0) { S.emit(w, 'cat.pass', { id: d.by, to, n: i, x: d.x, z: d.z }); d.by = to; d.k = CAT.keep; d.f = 0; }
        const f = w.f[d.by]; if (f) { if (f.st === 'run' && !f.stop && d.t > 0 && w.f.some(o => o !== f && !o.out && (o.x - f.x) * f.vx + (o.z - f.z) * f.vz > .7 * S.hyp(f.vx, f.vz) * S.hyp(o.x - f.x, o.z - f.z))) { f.x += f.vx * CAT.fast / S.HZ; f.z += f.vz * CAT.fast / S.HZ; } d.x = f.x; d.z = f.z; } // คนถือวิ่งเข้าหาใครไวกว่านิดหนึ่ง ไม่งั้นไล่ไม่ทัน แต่วิ่งหนีไม่ได้ไวขึ้น
      }
      if (ph && d.t === d.len - CAT.aim - CAT.wig) S.emit(w, 'cat.wig', { n: i }); if (d.t === d.len - CAT.aim) S.emit(w, 'cat.aim', { n: i, x: d.x, z: d.z });
      if (d.t < d.len) return;
      let n = 0; const R = reach(d, w.R), own = d.by; for (const f of w.f) { const x = f.x - d.x, z = f.z - d.z, l = S.hyp(x, z); if (f.out || l > R || f.y > CAT.over || f.hp <= 0 || GONE.includes(f.st) || S.safe(f) && !FLAT.includes(f.st)) continue; n++; if (f.id === own) { d.by = -1; d.f = 0; } f.combo = 0; S.zap(w, f, CAT.dmg, l > .05 ? x / l : S.Math.sin(f.face), l > .05 ? z / l : S.Math.cos(f.face), 1); } // ล้มอยู่ก็โดน   1 = กินหลอดเต็มเลข ไม่ลดตาม js/pace.js แมวต้องน่ากลัวกว่าหมัด
      S.emit(w, 'cat.paw', { n: i, x: d.x, z: d.z, r: R, hit: n, own: own >= 0 && d.by < 0 ? 1 : 0 }); const got = own < 0 ? n : d.by < 0; d.n = got ? 0 : S.Math.min(9, d.n + 1); d.t = 0; d.len = paceAt(w.time);
    });
    return { dots };
  },
};
