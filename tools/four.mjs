// บอตสู้กันเอง 3-4 ตัว: พังไหม ยกยาวแค่ไหน ของชิ้นไหนชนะบ่อย ใครโดนรุม   node tools/four.mjs <3|4> [ตา] [ระดับ] [เริ่มตาที่]
import { step, nextRound, matchOver, ITEMS } from '../js/sim.js'; import { arena } from './world.mjs'; import { brawl, newCrowd } from '../js/crowd.js';
const K = Object.keys(ITEMS), N = +process.argv[2] || 3, G = +process.argv[3] || 60, LV = process.argv[4] || 'mid', G0 = +process.argv[5] || 0;
let sec = 0, rounds = 0, hits = 0, stuck = 0; const err = {}, S = Object.fromEntries(K.map(k => [k, { app: 0, win: 0, r: 0, rw: 0, dealt: 0, aimed: 0, aimT: 0, first: 0 }])), fall = { ko: 0, fall: 0 };
let seed = 1; const R = n => (seed = seed * 48271 % 2147483647) % n;
for (let g = G0 + 1; g <= G0 + G; g++) {
  seed = g * 7919; for (let i = 0; i < 5; i++) R(9); const pool = [...K], it = Array.from({ length: N }, () => pool.splice(R(pool.length), 1)[0]); // ของไม่ซ้ำกันในตาเดียว
  try {
    const w = arena({ items: it, seed: g * 991 }), b = it.map(newCrowd); let t = 0, out = 0; const float = it.map(() => 0);
    for (; t < 40000; t++) {
      step(w, w.f.map((f, i) => brawl(w, i, b[i], LV)));
      for (const e of w.events) { if (e.type === 'hit') { hits++; if (e.id >= 0) S[it[e.id]].dealt += e.dmg; if (e.id === e.to && e.move !== 'uu') throw Error('ตีตัวเอง ' + e.move); } if (e.type === 'out') { fall[e.how]++; if (!out++) S[it[e.id]].first++; } }
      if (w.phase === 'fight' && !w.f.some(f => f.out)) for (const f of w.f) { S[f.item].aimT++; for (const o of w.f) if (o !== f && o.tg === f.id) S[f.item].aimed++; }
      for (const f of w.f) { if (!Number.isFinite(f.x + f.z + f.y)) throw Error('NaN ' + f.item); float[f.id] = !f.out && f.y > .1 && !['jump', 'air', 'atk', 'fall', 'spawn', 'climb'].includes(f.st) ? float[f.id] + 1 : 0; if (float[f.id] > 130) throw Error('ลอยค้าง ' + f.item + ' ' + f.st); if (f.tg === f.id) throw Error('เล็งตัวเอง'); }
      if (w.phase === 'over' && w.pt > 30) { rounds++; sec += w.time / 60; out = 0; it.forEach((x, i) => { S[x].r++; if (w.winner === i) S[x].rw++; }); if (matchOver(w)) break; nextRound(w, it); }
    }
    if (t >= 40000) stuck++; it.forEach((x, i) => { S[x].app++; if (w.wins[i] > 1) S[x].win++; });
  } catch (e) { const k = e.stack.split('\n').slice(0, 2).join(' | ').slice(0, 190); err[k] = (err[k] || 0) + 1; }
}
console.log(`${N} คน ${G} ตา ${LV} | ${rounds} ยก ยกละ ${(sec / rounds).toFixed(1)} วิ | โดนตีต่อยก ${(hits / rounds).toFixed(1)} | ตกฉาก ${Math.round(fall.fall / (fall.fall + fall.ko) * 100)}% | ค้าง ${stuck} พัง`, err);
console.log('ของ    ลงเล่น ชนะตา% ชนะยก% ตกคนแรก% โดนเล็งเฉลี่ย(คน) ดาเมจต่อยก'); for (const k of K) { const s = S[k], p = (a, b) => String(Math.round(a / (b || 1) * 100)).padStart(5); console.log(k.padEnd(7), String(s.app).padStart(4), p(s.win, s.app), p(s.rw, s.r), p(s.first, s.r), (s.aimed / (s.aimT || 1)).toFixed(2).padStart(8), (s.dealt / (s.r || 1)).toFixed(0).padStart(8)); }
