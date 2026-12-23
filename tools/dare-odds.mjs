// ปลุกพลัง: ดวลจอมโจรตัวจริง หนึ่งยก ไม่มีกฎห้อง   node tools/dare-odds.mjs [ตาต่อคู่] [ของ,ของ] [all หรือรายชื่อ = ลองโจรถือชิ้นพวกนี้] [เลขสุ่ม] (- = ชิ้นที่ตั้งไว้)
// คนเล่นปกติ = บอตระดับ mid   คนเก่ง = บอตระดับ hard   มือใหม่ = แบบจำลองเดียวกับ chase-odds   ทั้งหมดเป็นแบบจำลอง ไม่ใช่คนจริง   เป้า: ปกติ 25-30% เก่ง 45-55%
import { createWorld, step, ITEMS } from '../js/sim.js'; import { think, newBrain } from '../js/bot.js'; import { KITS } from '../js/kits/index.js'; import { boss, HEAD } from '../js/chase.js'; import { novice, KINDS } from './chase-odds.mjs';
const [,, n = 60, items = '', md = '', sd = 0] = process.argv, mode = md === '-' ? '' : md, ALL = Object.keys(ITEMS), pc = (a, b) => String(Math.round(a / b * 100)).padStart(3);
for (const it of items ? items.split(',') : ALL) {
  const base = boss(it, KITS), foes = mode === 'all' ? ALL.filter(k => k !== it) : mode ? mode.split(',').filter(k => k !== it) : base.foes, sum = { mid: 0, hard: 0, new: 0 }, by = []; let sec = 0;
  for (const foe of foes) { const got = { mid: 0, hard: 0, new: 0 }; for (const me of mode ? ['mid', 'hard'] : ['mid', 'hard', 'new']) for (let i = 0; i < +n; i++) {
    const w = createWorld({ items: [it, foe], law: [], seed: i * 613 + 77 + sd * 99991 }), a = newBrain(), b = newBrain(), p = me === 'new' && novice(KINDS[i % 3], i + 1 + sd * 7001); w.f[1].hp = base.hp; w.time = HEAD; while (w.phase !== 'over') step(w, [p ? p(w) : think(w, 0, a, me), think(w, 1, b, base.level)]); if (w.winner === 0) { got[me]++; sum[me]++; } sec += (w.time - HEAD) / 60; } by.push(`${foe} ${pc(got.mid, n)}/${pc(got.hard, n)}`); }
  const N = foes.length * n; console.log(it.padEnd(5), 'พลังโจร', base.hp, 'ปกติ', pc(sum.mid, N) + '%', 'เก่ง', pc(sum.hard, N) + '%', mode ? '' : 'มือใหม่ ' + pc(sum.new, N) + '%', 'จากระดับละ', N, 'ยาว', (sec / N / (mode ? 2 : 3)).toFixed(0), 'วิ |', by.join(' '));
}
