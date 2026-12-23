// ย้ายของ: คลังอยู่ในเครื่องตามที่อยู่เว็บ ย้ายเว็บหรือย้ายเครื่องแล้วไม่ตามไป จึงทำเป็นรหัสให้คัดลอกไปวาง
// วางแล้วรวมกันเสมอ ไม่ทับ ของที่มีอยู่ไม่มีทางหาย   รหัสไม่ได้กันโกง กันแค่คัดลอกมาไม่ครบ
const HEAD = 'GA1-', sum = t => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619) >>> 0; return h.toString(36).padStart(7, '0'); };
const whole = (v, max) => Number.isInteger(v) && v >= 0 && v <= max, key = k => typeof k === 'string' && /^[a-z]\w{0,15}$/.test(k);
// bet = ของที่ค้างอยู่กับโจร (ดู receive ใน bet.js)   woke = ของที่ตื่นแล้ว   เกมรุ่นเก่าอ่านรหัสนี้ได้ แค่ไม่รู้จักสองส่วนนี้
export function pack(s, bet, woke) { const t = btoa(JSON.stringify({ o: s.own, c: s.clues, r: s.runs, w: s.wins, b: bet, k: woke?.length ? woke : undefined })).replace(/=+$/, '').replaceAll('+', '-').replaceAll('/', '_'); return HEAD + t + '-' + sum(t); }
// คืน { own, clues, runs, wins, strange } หรือ { error }
export function unpack(text, all) {
  if (typeof text !== 'string' || text.length > 4000) return { error: 'รหัสยาวผิดปกติ' }; const m = text.replace(/\s+/g, '').match(/GA1-([\w-]+)-([a-z0-9]{7})/); if (!m) return { error: text.includes(HEAD) ? 'รหัสมาไม่ครบ ลองคัดลอกใหม่ทั้งบรรทัด' : 'ไม่ใช่รหัสย้ายของ ต้องขึ้นต้นด้วย GA1-' }; if (sum(m[1]) !== m[2]) return { error: 'รหัสมาไม่ครบ ลองคัดลอกใหม่ทั้งบรรทัด' };
  let o; try { o = JSON.parse(atob(m[1].replaceAll('-', '+').replaceAll('_', '/'))); } catch { return { error: 'อ่านรหัสไม่ออก' }; } if (!o || !Array.isArray(o.o) || o.o.length > 500) return { error: 'อ่านรหัสไม่ออก' };
  const own = [...new Set(o.o.filter(key))], clues = {}; for (const k of all) if (o.c && Object.hasOwn(o.c, k) && whole(o.c[k], 3)) clues[k] = o.c[k];
  return { own: own.filter(k => all.includes(k)), clues, runs: whole(o.r, 1e6) ? o.r : 0, wins: whole(o.w, 1e6) ? o.w : 0, strange: own.filter(k => !all.includes(k)).length, bet: o.b, woke: Array.isArray(o.k) ? [...new Set(o.k.filter(k => all.includes(k)))] : [] };
}
// รวมเข้ากับคลังที่มีอยู่ คืนรายชื่อของที่เพิ่งได้   เบาะแสรายสัปดาห์ไม่ย้าย วางซ้ำจึงไม่ได้เพิ่มและไม่โดนหัก
export function merge(s, got) {
  const news = got.own.filter(k => !s.own.includes(k)); s.own.push(...news); for (const k in got.clues) s.clues[k] = Math.max(s.clues[k] || 0, got.clues[k]); s.runs = Math.max(s.runs, got.runs); s.wins = Math.max(s.wins, got.wins); return news;
}
