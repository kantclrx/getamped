// เทียบการเดินของเกมก่อนและหลังแก้ ครบทุกชิ้น ทั้งสู้สองคนและตะลุมบอน   node tools/same-all.mjs <โฟลเดอร์> [ส่วนที่] [แบ่งกี่ส่วน]
// พิมพ์ลายนิ้วมือทีละส่วน เทียบกับโฟลเดอร์ก่อนแก้ ต้องตรงกันทุกบรรทัด
import { resolve } from 'node:path'; import { createHash } from 'node:crypto';
const d = resolve(process.argv[2] || '.'), P = +process.argv[3] || 0, OF = +process.argv[4] || 1;
const { createWorld, step, nextRound, matchOver, ITEMS } = await import(d + '/js/sim.js'), { think, newBrain } = await import(d + '/js/bot.js'), { brawl, newCrowd } = await import(d + '/js/crowd.js');
const K = Object.keys(ITEMS), jobs = []; for (const a of K) for (const b of K) jobs.push([a, b]);
for (let i = 0; i < K.length * 4; i++) { const n = 3 + i % 2; jobs.push(Array.from({ length: n }, (_, j) => K[(i * 7 + j * (1 + i % 5 * 2)) % K.length])); }
const all = createHash('sha1'); let ticks = 0, falls = 0, shrunk = 0, n = 0;
jobs.forEach((items, j) => {
  if (j % OF !== P) return; const h = createHash('sha1'), two = items.length === 2, w = createWorld({ items, seed: j * 97 + 13 }), B = items.map(two ? newBrain : newCrowd), lv = i => ['hard', 'mid', 'easy', 'hard'][(i + j) % 4]; n++;
  for (let t = 0; t < 14000; t++) {
    const e = step(w, w.f.map((f, i) => (two ? think : brawl)(w, i, B[i], lv(i)))); ticks++; for (const q of e) if (q.type === 'grab' || q.type === 'out' && q.how === 'fall') falls++; if (w.R < 8) shrunk++;
    if (t % 3 === 0 || e.length) h.update(JSON.stringify([e, w.f, w.shots, w.R, w.phase, w.wins, w.seed, w.gates]));
    if (w.phase === 'over' && w.pt > 30) { if (matchOver(w)) break; nextRound(w, items); }
  }
  const x = h.digest('hex'); all.update(x); if (process.env.EACH) console.log(items.join(' '), x);
});
console.log(`ส่วน ${P + 1}/${OF}  ${all.digest('hex')}  ${n} ตา ${ticks} tick  เกาะขอบหรือตกฉาก ${falls}  tick ที่สนามแคบ ${shrunk}`);
