// มือใหม่กดรัวสู้บอต ชนะกี่ตา   node tools/masher.mjs <easy|mid|hard> [ตา] [ของ,ของ] [แบบ,แบบ] [บอตถือ,บอตถือ]
// มือใหม่ = เดินเข้าหา เห็นช้า 15 tick กดประมาณ 5 ครั้งต่อวินาทีไม่สม่ำเสมอ ไม่กัน ไม่หลบ เดินกลับเข้ากลางตอนใกล้ขอบ
import { step, nextRound, matchOver, NONE, ITEMS } from '../js/sim.js'; import { arena } from './world.mjs'; import { think, newBrain } from '../js/bot.js';
export const STYLE = { atk: x => x < 1 ? 'atk' : '', mix: x => x < .5 ? 'atk' : 'skill', most: x => x < .7 ? 'atk' : x < .9 ? 'skill' : 'jump', run: x => x < 1 ? 'atk' : '', skill: x => x < 1 ? 'skill' : '' };
export function beginner(style, seed) { // สุ่มของตัวเอง ไม่ยุ่งกับเลขสุ่มของเกม
  let s = seed * 7919 % 2147483647 || 1, next = 0; const R = () => (s = s * 48271 % 2147483647) / 2147483647, log = [];
  return w => { const f = w.f[0], o = w.f[1]; log.push([o.x, o.z]); if (log.length > 16) log.shift(); const [ox, oz] = log[0], dx = ox - f.x, dz = oz - f.z, d = Math.hypot(dx, dz) || 1, r = Math.hypot(f.x, f.z), q = { ...NONE };
    if (f.st === 'ledge') { q.jump = R() < .1; return q; } if (r > w.R - 1.1 && d > 1.2) { q.x = -f.x / r; q.z = -f.z / r; } else if (d > 1) { q.x = dx / d; q.z = dz / d; q.run = style === 'run' && d > 2; }
    if (w.tick >= next && d < 3.2) { next = w.tick + 7 + Math.floor(R() * 10); q[STYLE[style](R())] = true; } return q; };
}
if (process.argv[1].endsWith('masher.mjs')) {
  const [,, lv = 'easy', n = 100, items = '', styles = '', foes = ''] = process.argv, I = items ? items.split(',') : Object.keys(ITEMS), F = foes ? foes.split(',') : Object.keys(ITEMS), all = {};
  for (const st of styles ? styles.split(',') : Object.keys(STYLE)) { let out = []; for (const it of I) { let a = 0, t = 0; for (let s = 1; s <= +n; s++) { const foe = F[s % F.length], w = arena({ items: [it, foe], seed: s * 613 }), p = beginner(st, s); let b = newBrain(); for (let i = 0; i < 30000; i++) { step(w, [p(w), think(w, 1, b, lv)]); if (w.phase === 'over' && w.pt > 30) { if (matchOver(w)) break; nextRound(w, [it, foe]); b = newBrain(); } } a += w.wins[0] > w.wins[1]; t++; } out.push(`${it} ${Math.round(a / t * 100)}`); (all[st] ||= []).push(a / t * 100); } console.log(lv, st.padEnd(4), out.join('  '), ' เฉลี่ย', Math.round(all[st].reduce((x, y) => x + y) / I.length) + '%'); }
}
