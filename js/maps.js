// พื้นสนาม: ที่เดียวที่ตอบได้ว่าตรงไหนเหยียบได้ ขอบอยู่ทางไหน และพื้นเปลี่ยนไปยังไง   ไม่มีภาพในไฟล์นี้ ภาพ (ground.view.js) วาดจากคำบอกเดียวกัน
// เกมออนไลน์เดินกติกาเองทุกเครื่องและย้อนเวลาได้: พื้นต้องคำนวณจากโลก w เท่านั้น ห้ามจำอะไรข้าม tick และห้ามใช้ Math ของเบราว์เซอร์ในกติกา
//
// พื้น = แผ่นหลายแผ่นเรียงกัน วางทับหรือเจาะทิ้งทีละแผ่นตามลำดับ   แผ่นมีสองทรง: สี่เหลี่ยมมุมมน (วงกลมคือแผ่นที่มุมมนเท่าครึ่งกว้าง) กับลิ่ม
// ของทุกชิ้นคิดแบบเดิมได้: r = rad(w, x, z) เทียบกับ w.R   r > w.R = ไม่มีพื้น   r > w.R - 2 = ห่างขอบไม่ถึงสองเมตร   ในลานกลม rad คือระยะจากกลางสนามเหมือนเดิมทุกบิต
import { DMath } from './dmath.js'; import { CLOSE, ROOM } from './pace.js'; import { cat } from './maps/cat.js'; import { pizza } from './maps/pizza.js';
const { sin, cos, min, max, abs, floor, PI } = DMath, HZ = 60, hyp = DMath.hypot, mix = (a, b, u) => a + (b - a) * u;
/* ---------- แผ่น ----------
   more: cut = เจาะทิ้ง   flow [x, z] = สายพาน พาคนไปกี่เมตรต่อวินาที   hot 0-1 = กำลังจะหาย (ภาพใช้)   tone = สีที่ภาพใช้   w <= 0 = ตอนนี้ไม่มีแผ่นนี้ */
export const slab = (x, z, w, h, c = 0, a = 0, more) => ({ x, z, w, h, c: max(0, min(c, w, h)), a, s: a ? sin(a) : 0, k: a ? cos(a) : 1, m: min(w, h), pie: 0, hot: 0, ...more }); // กลาง x z   ครึ่งกว้าง w   ครึ่งลึก h   มุมมน c   หมุน a
export const disc = (x, z, r, more) => slab(x, z, r, r, r, 0, more);
export const wedge = (x, z, r, a, half, more) => ({ x, z, w: r, h: cos(half), c: sin(half), a, s: sin(a), k: cos(a), m: r * sin(half) / (1 + sin(half)), pie: 1, hot: 0, ...more }); // ปลายแหลมที่ x z   ชี้ไปทาง a   กางข้างละ half
export const cut = b => ({ ...b, cut: 1 });

/* ---------- ฉากทั้งหมด (วิธีเพิ่มฉากอยู่ใน docs/maps.md) ----------
   q = { t: tick ของสนาม เป็นเศษได้เพราะภาพถาม, u: แคบไปแล้ว 0-1, n: กี่คน, mem: ความจำของฉาก, dice(i): เลขสุ่ม 0-1 ที่ทุกเครื่องได้ตรงกัน }
   close [เริ่มแคบ tick ที่, แคบอยู่กี่ tick]   rest [พักตั้งแต่ tick ที่, ถึง tick ที่, แคบไปแล้วกี่ส่วน] = แคบสองช่วง มีช่วงนิ่งคั่น (ไม่ใส่ = แคบรวดเดียว)   R(q) = จากขอบถึงกลางแผ่นที่หนาที่สุดกี่เมตร   land(q) = แผ่นเรียงจากล่างขึ้นบน ลำดับต้องคงเดิมทั้งยก   round = วงกลมวงเดียวรัศมี R
   spawn(i, n) = จุดเกิด (ไม่ใส่ = วงกลมกลางสนาม)   seats = เหมาะกับกี่คน   open = มีให้เลือกในเมนู   gifts = บางยกมีของวางอยู่ตั้งแต่เริ่ม (drops.js)
   ฉากที่มีกติกาของตัวเอง: start(q) = ความจำตอนเริ่มยก   tick(S, w, mem, strikes) -> ความจำใหม่ (ห้ามแก้ก้อนเดิม)   fits(mem) = หน้าตาถูกไหม (ข้อมูลจากเน็ต)   bot(c) -> true ถ้าตัดสินใจแทนแล้ว   taste(w, me, o, L) = บอตอยากสู้กับใคร เลขน้อย = น่าสู้
   hot(w, x, z) = ฉากกำลังเล็งจุดนี้อยู่ไหม รวมขนาดวงเตือนของของตก (ไม่ใส่ = ไม่)
   key = ข้อความหรือฟังก์ชันที่เปลี่ยนเมื่อกติกาของฉากเปลี่ยน ใช้จับคู่เครื่อง (ไม่ใส่ = ตัวหนังสือของ tick)   say = บอกกติกาหนึ่งบรรทัดก่อนเริ่มยก   ภาพของฉาก: js/maps/views.js */
export const MAPS = {
  ring: { name: 'ลานกลม', seats: [2, 4], open: 1, round: 1, close: CLOSE, R: q => 8.6 + (2.4 - 8.6) * q.u },
  // ตลาดดาดฟ้า (เดิมชื่อลานกว้าง ไอดีเดิม): พื้นเรียบ กว้าง 22 เมตร ลึก 18 ใหญ่กว่าลานกลมแต่เล็กกว่าพิซซ่า   แคบสองช่วง: วินาทีที่ 30-45 เหลือกว้างเท่าลานกลม แล้วนิ่ง วินาทีที่ 60-95 แคบจนสุดพร้อมลานกลม   แคบรวดเดียวแบบเดิมทำให้เกือบทุกยกจบด้วยการตกขอบ ของที่เป่าไกลจึงได้เปรียบ (ตัวเลขใน docs/maps.md)
  wide: { name: 'ตลาดดาดฟ้า', seats: [2, 4], open: 1, gifts: 1, close: [30 * HZ, 65 * HZ], rest: [45 * HZ, 60 * HZ, 3 / 8], R: q => mix(9, 2.4, q.u), land: q => [slab(0, 0, mix(11, 2.4, q.u), mix(9, 2.4, q.u), mix(6, 2.4, q.u))],
    spawn: (i, n) => { const a = 2 * PI * i / n; if (n < 5) return [sin(a) * 3.4, cos(a) * 3.4]; return [sin(a) * max(2.97, n * 1.25 - 1), cos(a) * max(2.97, 1.4 + n * .42)]; } },
  // ลำดับมีผล: ห้องที่ฉากเดิมเล่นไม่ได้ (เช่น 5-8 คน) เริ่มที่ฉากแรกในรายการที่รับคนได้ พิซซ่าจึงอยู่ก่อนแมว
  pizza: pizza({ disc, wedge, cut, M: DMath }),
  cat,
};
export const HOME = 'ring', isMap = v => typeof v === 'string' && Object.hasOwn(MAPS, v), isSalt = v => Number.isInteger(v) && v >= 0 && v < 2 ** 31;
export const mapOf = w => MAPS[w.map] || MAPS[HOME], isRound = w => !!mapOf(w).round, fitsMem = (map, v) => MAPS[map].start ? !!v && typeof v === 'object' && !!MAPS[map].fits(v) : v === null;

// ฉากที่เหมาะกับคนเท่านี้: ใช้อันที่เลือกถ้าเหมาะ ไม่งั้นอันแรกที่เปิดให้เลือกและเหมาะ ไม่มีเลยก็ลานเดิม   ฉากลองที่เปิดด้วยลิงก์ไม่ถูกเปลี่ยน
export const suited = n => Object.keys(MAPS).filter(k => MAPS[k].open && n >= MAPS[k].seats[0] && n <= MAPS[k].seats[1]), suits = (map, n) => { const l = suited(n); return l.includes(map) || isMap(map) && !MAPS[map].open ? map : l[0] || HOME; };

/* ---------- เวลา ---------- */
export const clock = w => w.practice ? w.phase === 'fight' ? w.pt : 0 : w.time; // ในห้องซ้อม พื้นขยับได้แต่ไม่แคบลง
export const closing = w => w.law ? ROOM.close : mapOf(w).close;
const pause = w => w.law ? null : mapOf(w).rest, shut = (w, time) => {
  const [from, long] = closing(w), r = pause(w); if (time <= from) return 0; if (!r) return min(1, (time - from) / long);
  const [a, b, k] = r; return time < a ? k * (time - from) / (a - from) : time <= b ? k : min(1, k + (1 - k) * (time - b) / (from + long - b));
};
// พื้นจะเริ่มแคบอีกที tick ไหน   0 = กำลังแคบอยู่ หรือแคบสุดแล้ว
export const nextClose = (w, r = pause(w)) => w.time < closing(w)[0] ? closing(w)[0] : r && w.time >= r[0] && w.time < r[1] ? r[1] : 0;
const diceOf = (salt, round) => i => { let h = abs((salt * 31 + round * 977 + i * 7919) % 2147483647); for (let k = 0; k < 4; k++) h = (h * 48271 + 11) % 2147483647; return h / 2147483647; };
const ask = (w, t = clock(w), time = w.time) => ({ t, u: shut(w, time), n: w.f.length, mem: w.mem, dice: diceOf(w.salt, w.round) });
export const radius = w => mapOf(w).R(ask(w)), memory = w => mapOf(w).start?.(ask(w, 0, 0)) ?? null;
// พื้นตอน tick ที่ t (เป็นเศษได้)   time = เวลาที่ใช้คิดว่าแคบแค่ไหน
export function groundAt(w, t, time) { const m = mapOf(w), q = ask(w, t, time); return m.round ? [disc(0, 0, m.R(q))] : m.land(q); }
let memo = []; // จำสองคำตอบล่าสุดไว้เพื่อความเร็วเท่านั้น คำถามเดิมได้คำตอบเดิมเสมอ   ความจำของฉากเทียบว่าเป็นก้อนเดียวกันไหม จึงห้ามแก้ก้อนเดิม
export function ground(w) {
  const t = clock(w), def = mapOf(w), n = w.f.length; for (const q of memo) if (q.def === def && q.t === t && q.time === w.time && q.mem === w.mem && q.n === n && q.salt === w.salt && q.round === w.round && q.law === !w.law) return q.g;
  const g = groundAt(w, t, w.time); memo = [{ def, t, time: w.time, mem: w.mem, n, salt: w.salt, round: w.round, law: !w.law, g }, ...memo.slice(0, 1)]; return g;
}

/* ---------- ระยะถึงขอบ ---------- */
// ระยะจากจุดถึงขอบแผ่น (ลบ = อยู่บนแผ่น) กับทิศตั้งฉากที่ชี้ออก
export function edge(b, x, z) {
  const dx = x - b.x, dz = z - b.z, X = dx * b.k - dz * b.s, Z = dx * b.s + dz * b.k, sx = X < 0 ? -1 : 1; let d, nx = 0, nz = 0;
  if (b.pie) {
    const px = abs(X), l = hyp(px, Z), t = max(0, min(b.w, px * b.c + Z * b.h)), vx = px - b.c * t, vz = Z - b.h * t, v = hyp(vx, vz), s = b.h * px - b.c * Z < 0 ? -1 : 1;
    if (l - b.w > v * s) { d = l - b.w; nx = px / l * sx; nz = Z / l; } else { d = v * s; if (v > 1e-9) { nx = vx / v * s * sx; nz = vz / v * s; } else { nx = b.h * sx; nz = -b.c; } }
  } else {
    const sz = Z < 0 ? -1 : 1, qx = abs(X) - (b.w - b.c), qz = abs(Z) - (b.h - b.c);
    if (qx > 0 && qz > 0) { const l = hyp(qx, qz); d = l - b.c; nx = qx / l * sx; nz = qz / l * sz; } else if (qx > qz) { d = qx - b.c; nx = sx; } else { d = qz - b.c; nz = sz; }
  }
  return [d, nx * b.k + nz * b.s, nz * b.k - nx * b.s];
}
// d = ห่างขอบเท่าไร (ลบ = มีพื้น)   nx nz = ทางออกนอกพื้น   i = แผ่นที่ตัดสินคำตอบ
export function probe(g, x, z) {
  let d = 1e9, nx = 0, nz = 1, i = -1; g.forEach((b, j) => { if (b.m <= 0) return; const e = edge(b, x, z); if (b.cut) { if (-e[0] > d) { d = -e[0]; nx = -e[1]; nz = -e[2]; i = j; } } else if (e[0] < d) { [d, nx, nz] = e; i = j; } }); return { d, nx, nz, i };
}
// ยืนอยู่บนแผ่นไหน: แผ่นบนสุดที่รองเท้าอยู่ (-1 = ไม่มี)
export function under(g, x, z, slack = .05) { if (probe(g, x, z).d > slack) return -1; for (let i = g.length - 1; i >= 0; i--) if (!g[i].cut && g[i].m > 0 && edge(g[i], x, z)[0] <= slack) return i; return -1; }
// ดันจุดเข้าไปให้ห่างขอบอย่างน้อย pad   ตรงที่แคบกว่านั้นก็ได้เท่าที่มี   pad ลบ = ยอมให้เลยขอบได้เท่านั้น
function tuck(g, x, z, pad) {
  let best = [x, z], bd = 1e9; for (let n = 0; n < 8; n++) { const p = probe(g, x, z); if (p.i < 0) return [x, z]; if (p.d < bd) { bd = p.d; best = [x, z]; } const k = p.d + pad; if (k <= 1e-9) return [x, z]; x -= p.nx * k; z -= p.nz * k; } return best;
}

// คำถามที่กติกา บอต และภาพใช้ร่วมกัน   ลานกลมใช้สูตรเดิมทุกตัวอักษร ผลจึงตรงของเดิมทุกบิต
const lens = H => ({
  // ห่างกลางเท่าไร ถ้านับแบบลานกลม: เทียบกับ w.R ได้เสมอ
  rad: (w, x, z) => isRound(w) ? H(x, z) : w.R + probe(ground(w), x, z).d,
  // ทิศออกนอกพื้น (ความยาวไม่แน่นอน ใช้ดูเครื่องหมายกับมุม)   กับทิศกลับเข้าพื้นยาวหนึ่ง
  out: (w, x, z) => { if (isRound(w)) return [x, z]; const p = probe(ground(w), x, z); return [p.nx, p.nz]; },
  home: (w, x, z) => { if (isRound(w)) { const r = H(x, z) || 1; return [-x / r, -z / r]; } const p = probe(ground(w), x, z); return [-p.nx, -p.nz]; },
  inside: (w, x, z, pad = .4) => { if (isRound(w)) { const r = H(x, z), l = min(1, (w.R - pad) / (r || 1)); return [x * l, z * l]; } return tuck(ground(w), x, z, pad); },
  // ย้ายไปอยู่ตรงขอบ เลยออกไป a - b เมตร (ลบ = เข้ามาข้างใน)
  rim: (w, x, z, a = 0, b = 0) => { if (isRound(w)) { const l = (w.R + a - b) / (H(x, z) || 1); return [x * l, z * l]; } const g = ground(w); for (let n = 0; n < 6; n++) { const p = probe(g, x, z), k = a - b - p.d; if (abs(k) < 1e-6) break; x += p.nx * k; z += p.nz * k; } return [x, z]; }, // มุมที่ขอบสองเส้นชนกันต้องขยับหลายรอบ รอบเดียวได้จุดลอยในอากาศ
});
// ฉากกำลังเล็งตรงนี้อยู่ไหม (อุ้งเท้าแมว ฯลฯ): ของตกถามก่อนเลือกที่ จะได้ไม่เตือนสองอย่างซ้อนกัน   ฉากไหนไม่มีช่อง hot = ไม่เคยเล็ง
const hot = (w, x, z) => !!w.mem && !!mapOf(w).hot?.(w, x, z);
export const rules = { ...lens(hyp), hot }, eyes = lens(Math.hypot); // eyes = ของบอตกับภาพเท่านั้น

// เดินชิดขอบแล้วไม่ตก: เลยขอบไม่ถึงช่วงตัวก็ดึงกลับ
export function hug(w, f) {
  if (isRound(w)) { const r = hyp(f.x, f.z), l = w.R - .1; if (r > l && r < l + .8) { f.x *= l / r; f.z *= l / r; } return; }
  const p = probe(ground(w), f.x, f.z); if (p.d > -.1 && p.d < .7) [f.x, f.z] = tuck(ground(w), f.x, f.z, .1);
}
// จุดเกิดของคนที่ i จาก n คน   null = ใช้วงเดิมใน sim.js
export function spawn(w, i, n) { const m = mapOf(w); if (m.round && !m.spawn) return null; const R = n > 2 ? 2.1 / sin(PI / n) : 2.1, a = 2 * PI * i / n - (n > 2 ? 0 : PI / 2), [x, z] = m.spawn && n > 2 ? m.spawn(i, n) : [sin(a) * R, cos(a) * R]; return tuck(ground(w), x, z, 1); }

/* ---------- พื้นพาคนไป ---------- */
// จากพื้น a เป็นพื้น b   null = ไม่มีอะไรพาไปไหน   ไม่งั้นได้ฟังก์ชัน: จุดที่ยืนบน a -> [จุดใหม่ x, z, หมุนไปเท่าไร] หรือ null ถ้าไม่ได้ยืนบนแผ่นที่ขยับ
export function ride(a, b, flow) {
  if (a === b && !flow) return null; const go = b.map((p, i) => { const q = a[i]; return q && !p.cut && (p.x !== q.x || p.z !== q.z || p.a !== q.a || flow && p.flow) ? 1 : 0; }); if (!go.some(Boolean)) return null;
  return (x, z, slack = .05) => { const i = under(a, x, z, slack); if (i < 0 || !go[i]) return null; const q = a[i], p = b[i], dx = x - q.x, dz = z - q.z, X = dx * q.k - dz * q.s, Z = dx * q.s + dz * q.k, f = flow && p.flow || [0, 0]; return [p.x + X * p.k + Z * p.s + f[0] / HZ, p.z + Z * p.k - X * p.s + f[1] / HZ, p.a - q.a]; };
}

/* ---------- ให้บอต ---------- */
// จุดยืนดีๆ ใกล้ตัว: ลึกเข้าไปในแผ่นที่กว้างพอ
export function haven(w, x, z) {
  if (isRound(w)) return [0, 0]; const g = ground(w), bad = (x, z) => { const i = under(g, x, z); return i < 0 || g[i].hot > .35 || probe(g, x, z).d > -.8; };
  // แผ่นที่ยืนอยู่กำลังจะหาย: ไปจุดใกล้สุดที่ยังอยู่ดี
  { const i = under(g, x, z); if (i >= 0 && g[i].hot > .35) for (let r = 1.5; r < 14; r += 1.5) for (let k = 0; k < 16; k++) { const X = x + sin(k * PI / 8) * r, Z = z + cos(k * PI / 8) * r; if (!bad(X, Z)) return [X, Z]; } }
  let b = null, bd = 1e9; for (const p of g) if (!p.cut && p.m > 0) { const d = edge(p, x, z)[0] + (p.m < 2 ? 6 : 0) + p.hot * 8; if (d < bd) { bd = d; b = p; } } if (!b) return [0, 0];
  if (b.pie) return tuck(g, b.x + b.s * b.w * .6, b.z + b.k * b.w * .6, 1.5);
  const dx = x - b.x, dz = z - b.z, q = min(b.m * .6, 5), X = max(-(b.w - q), min(b.w - q, dx * b.k - dz * b.s)), Z = max(-(b.h - q), min(b.h - q, dx * b.s + dz * b.k)); return tuck(g, b.x + X * b.k + Z * b.s, b.z + Z * b.k - X * b.s, min(1.5, b.m * .6));
}
// ทิศที่บอตควรเดินเมื่ออยากกลับเข้าที่ปลอดภัย ยาวหนึ่ง
export function inland(w, x, z) { if (isRound(w)) return eyes.home(w, x, z); const [a, b] = haven(w, x, z), l = Math.hypot(a - x, b - z); return l > .3 ? [(a - x) / l, (b - z) / l] : eyes.home(w, x, z); }
// ลายเซ็นของทุกฉาก: สองเครื่องที่ฉากไม่เหมือนกันจะไม่จับคู่กัน
export const mapsKey = () => JSON.stringify(Object.keys(MAPS).flatMap(k => [2, 6].map(n => { const w = { map: k, salt: 5, round: 1, mem: null, f: { length: n } }; w.mem = memory({ ...w, time: 0 }); return [k, MAPS[k].close, MAPS[k].rest || 0, MAPS[k].gifts || 0, String(MAPS[k].spawn || ''), String((typeof MAPS[k].key === 'function' ? MAPS[k].key() : MAPS[k].key) ?? MAPS[k].tick ?? ''), [0, 100, 1800, 2400, 3000, 5400].map(t => groundAt(w, t, t).map(b => [b.x, b.z, b.w, b.h, b.c, b.a].map(v => floor(v * 1e4))))]; })));
