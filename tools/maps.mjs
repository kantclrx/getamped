// ให้บอตเล่นฉากต่างๆ แล้วดูว่ายกจบกี่วินาที ใครตกเอง   node tools/maps.mjs <ฉาก> <คน> [กี่ยก] [ระดับ] [ของ = ชิ้นนี้ทุกคนเจอชิ้นอื่น]   ฉากทดลอง l_... ก็ได้
import '../test/lib/labmaps.mjs'; import { createWorld, step, ITEMS } from '../js/sim.js'; import { brawl, newCrowd } from '../js/crowd.js';
const [map = 'ring', N = 4, rounds = 40, level = 'mid', only = ''] = process.argv.slice(2), K = Object.keys(ITEMS), len = [], S = {}; let late = 0, draw = 0, first = [];
for (let r = 0; r < rounds; r++) {
  let s = (r + 1) * 7919 % 2147483647; const pool = [...K], items = Array.from({ length: +N }, (_, i) => { if (!i && only) return pool.splice(pool.indexOf(only), 1)[0]; if (!pool.length) pool.push(...K); return pool.splice((s = s * 48271 % 2147483647) % pool.length, 1)[0]; }), w = createWorld({ items, seed: r * 31 + 7, map, salt: r }), B = items.map(newCrowd), touch = items.map(() => -999), by = items.map(() => -1); let t = 0;
  for (; t < 12000 && w.phase !== 'over'; t++) { const ev = step(w, w.f.map((f, i) => brawl(w, i, B[i], level))); for (const e of ev) { if (e.type === 'hit' && e.id !== e.to) { touch[e.to] = w.time; by[e.to] = e.id; } if (e.type === 'out') { const q = S[items[e.id]] ||= { n: 0, fall: 0, self: 0 }; if (first.length <= r) first.push(w.time / 60); if (e.how === 'fall') { q.fall++; if (w.time - touch[e.id] > 150) q.self++; } } } }
  items.forEach(k => { (S[k] ||= { n: 0, fall: 0, self: 0 }).n++; }); if (w.phase !== 'over') late++; if (w.winner < 0) draw++; len.push(w.time / 60);
}
const q = (a, k) => [...a].sort((x, y) => x - y)[Math.floor(a.length * k)]?.toFixed(0), sum = k => Object.values(S).reduce((a, b) => a + b[k], 0);
console.log(`${map} ${N} คน ${level} ${rounds} ยก  จบวินาทีที่ กลาง ${q(len, .5)} (10% ${q(len, .1)}  90% ${q(len, .9)}  ช้าสุด ${q(len, .999)})  คนแรกตกรอบกลาง ${q(first, .5)}  ไม่จบ ${late} เสมอ ${draw}  ตกฉาก ${(sum('fall') / sum('n') * 100).toFixed(0)}%  ตกเองโดยไม่มีใครตีใน 2.5 วิ ${(sum('self') / sum('n') * 100).toFixed(1)}%`);
console.log('  ตกเอง: ' + Object.entries(S).sort((a, b) => b[1].self / b[1].n - a[1].self / a[1].n).map(([k, v]) => `${k} ${v.self}/${v.n}`).join('  '));
