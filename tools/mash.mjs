// รัวปุ่มตีอย่างเดียวสู้บอต ทุกชิ้นกับทุกชิ้น: ชนะกี่ % และบอตโดนตอนทำอะไรอยู่
// node tools/mash.mjs <mid|hard|easy> [ตา] [คนรัว,..|all] [บอต,..|all] [ส่วนที่/ทั้งหมด]   พิมพ์คู่ละบรรทัดเป็น JSON
// node tools/mash.mjs show ไฟล์...   รวมทุกส่วนเป็นตาราง (แถว = คนรัว  ช่อง = บอตถืออะไร  ! = เกิน 25)
import { readFileSync } from 'node:fs';
import { step, nextRound, matchOver, NONE, ITEMS } from '../js/sim.js'; import { arena } from './world.mjs'; import { think, newBrain } from '../js/bot.js';
const ALL = Object.keys(ITEMS), [,, lv = 'mid', ...rest] = process.argv;
if (lv === 'show') {
  const P = rest.flatMap(f => readFileSync(f, 'utf8').split('\n').filter(l => l[0] === '{').map(l => JSON.parse(l))), A = ALL.filter(i => P.some(p => p.a === i)), D = ALL.filter(i => P.some(p => p.d === i)), get = (a, d) => P.find(p => p.a === a && p.d === d), avg = v => v.length ? Math.round(v.reduce((x, y) => x + y, 0) / v.length) : 0;
  console.log('รัว\\บอต'.padEnd(8), D.map(d => d.padStart(6)).join(''), '   เฉลี่ย'); for (const a of A) console.log(a.padEnd(8), D.map(d => { const p = get(a, d); return p ? (p.win + (p.win > 25 ? '!' : ' ')).padStart(6) : '     -'; }).join(''), String(avg(P.filter(p => p.a === a).map(p => p.win))).padStart(6));
  console.log('เฉลี่ย'.padEnd(8), D.map(d => (avg(P.filter(p => p.d === d).map(p => p.win)) + ' ').padStart(6)).join('')); console.log('คู่ที่เกิน 25:', P.filter(p => p.win > 25).length, 'จาก', P.length);
  console.log('\nบอตต่อหนึ่งยก: โดน / กันได้ / สวนหลังกัน / สวนโดน   แล้วโดนตอนทำอะไรบ่อยสุด'); for (const d of D) { const L = P.filter(p => p.d === d), sum = k => L.reduce((n, p) => n + p[k], 0) / L.reduce((n, p) => n + p.rounds, 0), at = {}; for (const p of L) for (const [k, v] of Object.entries(p.at)) at[k] = (at[k] || 0) + v; const all = Object.values(at).reduce((x, y) => x + y, 0) || 1; console.log(d.padEnd(8), ['hurt', 'block', 'ctr', 'ctrHit'].map(k => sum(k).toFixed(1).padStart(6)).join(''), '  ', Object.entries(at).sort((x, y) => y[1] - x[1]).slice(0, 6).map(([k, v]) => `${k} ${(v / all * 100).toFixed(0)}%`).join('  ')); }
} else {
  const [n = 30, as = 'all', ds = 'all', part = '1/1'] = rest, [i, m] = part.split('/').map(Number), pick = t => t === 'all' ? ALL : t.split(',');
  const pairs = pick(as).flatMap(a => pick(ds).map(d => [a, d])).filter((_, k) => k % m === i - 1);
  for (const [a, d] of pairs) {
    const o = { a, d, win: 0, rounds: 0, hurt: 0, block: 0, ctr: 0, ctrHit: 0, at: {} };
    for (let s = 1; s <= +n; s++) {
      const w = arena({ items: [a, d], seed: s * 77 }); let b = newBrain(), was = 'idle', free = -99; o.rounds++;
      for (let t = 0; t < 30000; t++) {
        const me = w.f[1]; was = me.st === 'atk' ? me.move : me.st; const combo = ['hurt', 'air', 'down'].includes(me.st);
        for (const e of step(w, [{ ...NONE, atk: true }, think(w, 1, b, lv)])) {
          if (e.type === 'hit' && e.to === 1 && !combo) { o.hurt++; o.at[was] = (o.at[was] || 0) + 1; } if (e.type === 'block' && e.to === 1) { o.block++; free = t; }
          if (e.type === 'swing' && e.id === 1 && t - free < 40) { o.ctr++; } if (e.type === 'hit' && e.id === 1 && t - free < 60) { o.ctrHit++; free = -99; }
        }
        if (w.phase === 'over' && w.pt > 30) { if (matchOver(w)) break; nextRound(w, [a, d]); o.rounds++; b = newBrain(); }
      }
      if (w.wins[0] > w.wins[1]) o.win++;
    }
    o.win = Math.round(o.win / n * 100); console.log(JSON.stringify(o));
  }
}
